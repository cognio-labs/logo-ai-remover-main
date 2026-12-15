"""Trusted account/credit bridge for the video worker.

Security contract (fails CLOSED):
  * A request is authenticated only by a Supabase session that the server verifies itself.
  * Missing configuration, a missing/forged/expired token, an unconfirmed account or an
    unreachable identity service all REFUSE the request. Nothing downgrades to a guest.
  * The single exception is local development: it requires BELLIX_ALLOW_LOCAL_GUEST=1 in the
    worker's own environment AND a real loopback socket peer AND no proxy headers. A client
    cannot assert it: no header, cookie, query string or form field can select the guest.
"""
import asyncio
import os

import requests
from fastapi import HTTPException, Request

LOCAL_GUEST = "local-guest-user"
_LOOPBACK = {"127.0.0.1", "::1"}
_PROXY_HEADERS = ("x-forwarded-for", "forwarded", "x-real-ip", "x-forwarded-host")


def local_guest_allowed(request: Request) -> bool:
    """True only for an explicitly-enabled local dev worker talking to a loopback client."""
    if os.environ.get("BELLIX_ALLOW_LOCAL_GUEST") != "1":
        return False
    peer = request.client.host if request.client else ""
    if peer not in _LOOPBACK:
        return False
    return not any(h in request.headers for h in _PROXY_HEADERS)


def _call(path, payload):
    origin = os.environ.get("BELLIX_INTERNAL_URL", "").rstrip("/")
    secret = os.environ.get("BELLIX_WORKER_SECRET", "")
    if not origin or len(secret) < 32:
        raise HTTPException(503, "Billing service is not configured")
    try:
        response = requests.post(
            origin + "/api/bellix/worker/" + path,
            json=payload,
            headers={"Authorization": "Bearer " + secret},
            timeout=20,
        )
    except requests.RequestException:
        raise HTTPException(503, "Billing service unavailable") from None
    if response.status_code >= 400:
        # Entitlement errors are passed through as refusals, never as "reserved".
        status = response.status_code if response.status_code in (401, 402, 403, 409, 429) else 503
        raise HTTPException(status, "Request refused by the billing service")
    try:
        return response.json()
    except ValueError:
        raise HTTPException(503, "Billing service returned an invalid response") from None


async def authenticated_user(request: Request):
    """Return the verified Supabase user id, or raise. Never returns a guest in production."""
    header = request.headers.get("authorization", "")
    cookie = request.cookies.get("bellix-session", "")
    token = header if header.startswith("Bearer ") else ("Bearer " + cookie if cookie else "")
    has_token = len(token) > len("Bearer ")

    if not has_token:
        if local_guest_allowed(request):
            return LOCAL_GUEST
        raise HTTPException(401, "Sign in required")

    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        if local_guest_allowed(request):
            return LOCAL_GUEST
        raise HTTPException(503, "Accounts are unavailable")

    def verify():
        try:
            response = requests.get(
                url + "/auth/v1/user",
                headers={"Authorization": token, "apikey": key},
                timeout=10,
            )
        except requests.RequestException:
            raise HTTPException(503, "Accounts are unavailable") from None
        if response.status_code in (400, 401, 403):
            raise HTTPException(401, "Sign in required")
        if response.status_code != 200:
            raise HTTPException(503, "Accounts are unavailable")
        user = response.json()
        if not user.get("id") or not user.get("email_confirmed_at"):
            raise HTTPException(401, "Sign in required")
        return user["id"]

    return await asyncio.to_thread(verify)


async def reserve_video(request: Request, request_key, metadata):
    token = (
        request.headers.get("authorization", "")[7:]
        or request.cookies.get("bellix-session", "")
    )
    return await asyncio.to_thread(
        _call,
        "reserve",
        {
            "token": token,
            "tool": "video-watermark-remover",
            "request_key": request_key,
            "metadata": metadata,
        },
    )


async def settle(job_id, success, error=None):
    """Settle a reservation. A success that the billing service did not accept is an error."""
    result = await asyncio.to_thread(
        _call, "settle", {"job_id": job_id, "success": success, "error": error}
    )
    if success and not (isinstance(result, dict) and result.get("success")):
        raise HTTPException(409, "The reservation expired and cannot be settled")
    return result


def require_owner(job, user_id):
    """The job must exist and belong to exactly this verified user. No guest exemptions."""
    if not job or not user_id or job.get("owner_id") != user_id:
        raise HTTPException(404, "Job not found")
