# Web push (OneSignal)

1. onesignal.com → new app → Web. Site URL `https://www.bellix.us`, "Typical site", service worker path `/OneSignalSDKWorker.js` (already in `public/`).
2. Copy the App ID → `NEXT_PUBLIC_ONESIGNAL_APP_ID`, REST API key → `ONESIGNAL_REST_API_KEY`.
3. The prompt never shows automatically. Visitors click "Get browser notifications" in the sign-up band. Works in Chrome/Edge/Firefox desktop and Android; on iPhone only when the site is added to the Home Screen (iOS 16.4+).
4. Analytics: OneSignal dashboard → Delivery. Bellix records sent/failed per subscriber.
