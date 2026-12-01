"""Exercise the local admin sign-in form without putting passwords on the command line."""
from getpass import getpass
from pathlib import Path
import sys
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright


origin = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5678"
if urlparse(origin).hostname not in {"localhost", "127.0.0.1", "::1"}:
    raise SystemExit("Use a local Bellix server.")
username = input("Admin username: ")
password = getpass("Admin password: ")

with sync_playwright() as playwright:
    options = {}
    if len(sys.argv) > 2:
        options["executable_path"] = str(Path(sys.argv[2]).resolve())
    with playwright.chromium.launch(headless=True, **options) as browser:
        context = browser.new_context()
        page = context.new_page()
        assert context.request.get(f"{origin}/api/admin/dashboard").status == 401
        page.goto(f"{origin}/admin")
        page.wait_for_load_state("networkidle")
        page.get_by_label("Username").fill(username)
        page.get_by_label("Password").fill("invalid-local-test-password")
        with page.expect_response("**/api/admin/login") as attempt:
            page.get_by_role("button", name="Sign in privately").click()
        assert attempt.value.status == 401
        expect(page.get_by_text("Username or password is incorrect.", exact=True)).to_be_visible()

        page.get_by_label("Password").fill(password)
        with page.expect_response("**/api/admin/login") as attempt:
            page.get_by_role("button", name="Sign in privately").click()
        assert attempt.value.status == 200, f"Sign-in HTTP {attempt.value.status}"
        assert attempt.value.json() == {"authenticated": True}
        expect(page.get_by_role("heading", name="Admin dashboard")).to_be_visible(timeout=30000)
        session = next(cookie for cookie in context.cookies() if cookie["name"] == "bellix_admin_session")
        assert session["httpOnly"] and session["sameSite"] == "Strict"
        dashboard = context.request.get(f"{origin}/api/admin/dashboard")
        assert dashboard.status in {200, 503}, f"Dashboard HTTP {dashboard.status}"
        print(f"Sign-in and session cookie verified. Dashboard data HTTP {dashboard.status}.")

        page.reload()
        expect(page.get_by_role("heading", name="Admin dashboard")).to_be_visible(timeout=30000)
        page.get_by_role("button", name="Sign out").click()
        expect(page.get_by_role("heading", name="Admin sign in")).to_be_visible()
        assert not any(cookie["name"] == "bellix_admin_session" for cookie in context.cookies())
        assert context.request.get(f"{origin}/api/admin/dashboard").status == 401
        print("Session survived reload and browser logout cleared it. Unauthenticated dashboard requests return 401.")
