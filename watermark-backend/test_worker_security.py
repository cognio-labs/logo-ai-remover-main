"""Worker security: authentication, guest spoofing, job isolation, rate limits, size limits.
Run: python -m unittest test_worker_security   (from watermark-backend/)"""
import io
import os
import unittest
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

import main
from billing_access import LOCAL_GUEST

SUPABASE = {"SUPABASE_URL": "https://project.invalid", "SUPABASE_SERVICE_ROLE_KEY": "server-test-only"}


def supabase_user(user_id="user-a", confirmed="2026-01-01T00:00:00Z"):
    return Mock(status_code=200, json=lambda: {"id": user_id, "email_confirmed_at": confirmed})


def png_bytes(size=(64, 64)):
    from PIL import Image
    buf = io.BytesIO()
    Image.new("RGB", size, (120, 130, 140)).save(buf, "PNG")
    return buf.getvalue()


class WorkerSecurity(unittest.TestCase):
    def setUp(self):
        main.ip_upload_timestamps.clear()
        main.video_jobs.clear()
        # a non-loopback peer, as a real remote caller would be
        self.client = TestClient(main.app, client=("203.0.113.9", 50000))

    def post_image(self, headers=None, data=None):
        return self.client.post("/api/gemini-image/clean", headers=headers or {},
                                files={"file": ("a.png", data or png_bytes(), "image/png")})

    # ---- authentication fails closed ----
    def test_health_is_public_but_everything_else_needs_auth(self):
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(self.client.get("/health").status_code, 200)
            self.assertEqual(self.post_image().status_code, 401)
            self.assertEqual(self.client.get("/api/video/status/abc").status_code, 401)

    def test_no_client_supplied_value_selects_the_guest(self):
        spoof = {"x-guest-id": LOCAL_GUEST, "x-forwarded-for": "127.0.0.1", "x-real-ip": "127.0.0.1",
                 "cookie": f"bellix-session=; guest={LOCAL_GUEST}"}
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(self.post_image(spoof).status_code, 401)
        with patch.dict(os.environ, {"BELLIX_ALLOW_LOCAL_GUEST": "1"}, clear=True):
            # even with the dev switch on, a non-loopback peer is refused
            self.assertEqual(self.post_image(spoof).status_code, 401)

    def test_local_guest_only_for_loopback_dev_without_proxy_headers(self):
        local = TestClient(main.app, client=("127.0.0.1", 50000))
        files = {"file": ("a.png", png_bytes(), "image/png")}
        with patch.dict(os.environ, {"BELLIX_ALLOW_LOCAL_GUEST": "1"}, clear=True):
            self.assertNotEqual(local.post("/api/gemini-image/clean", files=files).status_code, 401)
            files = {"file": ("a.png", png_bytes(), "image/png")}
            self.assertEqual(
                local.post("/api/gemini-image/clean", files=files, headers={"x-forwarded-for": "1.2.3.4"}).status_code, 401)
        with patch.dict(os.environ, {}, clear=True):  # switch off in production
            files = {"file": ("a.png", png_bytes(), "image/png")}
            self.assertEqual(local.post("/api/gemini-image/clean", files=files).status_code, 401)

    def test_forged_unconfirmed_and_unreachable_identity_are_refused(self):
        h = {"authorization": "Bearer forged"}
        with patch.dict(os.environ, SUPABASE, clear=True):
            with patch("billing_access.requests.get", return_value=Mock(status_code=401)):
                self.assertEqual(self.post_image(h).status_code, 401)
            with patch("billing_access.requests.get", return_value=supabase_user(confirmed=None)):
                self.assertEqual(self.post_image(h).status_code, 401)
            import requests
            with patch("billing_access.requests.get", side_effect=requests.ConnectionError()):
                self.assertEqual(self.post_image(h).status_code, 503)  # never downgraded to guest
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(self.post_image(h).status_code, 503)

    def test_verified_user_is_accepted(self):
        with patch.dict(os.environ, SUPABASE, clear=True):
            with patch("billing_access.requests.get", return_value=supabase_user()):
                self.assertEqual(self.post_image({"authorization": "Bearer good"}).status_code, 200)

    # ---- abuse protection ----
    def test_oversized_image_is_rejected(self):
        with patch.dict(os.environ, SUPABASE, clear=True), patch("billing_access.requests.get", return_value=supabase_user()):
            with patch.object(main, "MAX_GEMINI_IMAGE_BYTES", 1000):
                r = self.post_image({"authorization": "Bearer good"}, data=png_bytes((400, 400)))
                self.assertEqual(r.status_code, 413)

    def test_rate_limit_cannot_be_bypassed_by_spoofing_forwarded_for(self):
        with patch.dict(os.environ, SUPABASE, clear=True), patch("billing_access.requests.get", return_value=supabase_user()):
            with patch.object(main, "RATE_LIMIT_IMAGES_PER_HOUR", 3), patch.object(main, "TRUSTED_PROXY_HOPS", 0):
                codes = [self.post_image({"authorization": "Bearer good", "x-forwarded-for": f"10.0.0.{i}"}).status_code
                         for i in range(5)]
        self.assertEqual(codes, [200, 200, 200, 429, 429])

    def test_trusted_proxy_hop_uses_the_address_our_proxy_saw(self):
        req = Mock(); req.client.host = "10.9.9.9"; req.headers = {"x-forwarded-for": "6.6.6.6, 198.51.100.7"}
        with patch.object(main, "TRUSTED_PROXY_HOPS", 1):
            self.assertEqual(main.get_client_ip(req), "198.51.100.7")  # attacker's left entry ignored
        with patch.object(main, "TRUSTED_PROXY_HOPS", 0):
            self.assertEqual(main.get_client_ip(req), "10.9.9.9")

    def test_video_rejects_non_video_and_respects_busy_cap(self):
        with patch.dict(os.environ, SUPABASE, clear=True), patch("billing_access.requests.get", return_value=supabase_user()):
            h = {"authorization": "Bearer good"}
            r = self.client.post("/api/video/process", headers=h, files={"file": ("x.txt", b"hello", "text/plain")})
            self.assertEqual(r.status_code, 400)
            main.video_jobs.update({str(i): {"state": "processing"} for i in range(main.MAX_CONCURRENT_VIDEO_JOBS)})
            r = self.client.post("/api/video/process", headers=h, files={"file": ("x.mp4", b"x", "video/mp4")})
            self.assertEqual(r.status_code, 503)

    # ---- job isolation ----
    def test_other_users_cannot_read_a_job_without_its_token(self):
        main.video_jobs["job1"] = {"job_id": "job1", "owner_id": "user-a", "download_token": "secret-token",
                                   "state": "done", "progress": 100, "error": None, "log_tail": []}
        with patch.dict(os.environ, SUPABASE, clear=True):
            with patch("billing_access.requests.get", return_value=supabase_user("user-b")):
                self.assertEqual(self.client.get("/api/video/status/job1", headers={"authorization": "Bearer b"}).status_code, 404)
            with patch("billing_access.requests.get", return_value=supabase_user("user-a")):
                self.assertEqual(self.client.get("/api/video/status/job1", headers={"authorization": "Bearer a"}).status_code, 200)


if __name__ == "__main__":
    unittest.main()
