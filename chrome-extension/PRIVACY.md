# Bellix Chrome Extension: Privacy Policy

**Public URL (use this in the Chrome Web Store form): https://www.bellix.us/chrome-extension-privacy**

The page is implemented in `logo-ai-remover-main/src/app/chrome-extension-privacy/page.tsx` and is **not live until that change is deployed** (it renders locally; verified 2026-12-15). Confirm the URL returns 200 in production before submitting.

Summary of what the page states, and what the extension actually does (verified by a network-request test):
- Files are never uploaded; processing is entirely in the browser. The test run made zero external requests.
- Retention: in-memory only; one temporary IndexedDB copy for video hand-off, deleted on read and purged after 5 minutes; theme preference in localStorage.
- No accounts, credits, limits, analytics or permissions.
- Outbound bellix.us links carry UTM tags (button name only); the main site policy applies after that.
- If analytics or a server is ever added, the policy must be updated first.
