# WhatsApp Business Cloud API

1. business.facebook.com: create/verify the Business Portfolio (Meta asks for real business documents).
2. developers.facebook.com → create app → add WhatsApp. Add a phone number not used on the WhatsApp app, verify it.
3. Create a permanent System User token with `whatsapp_business_messaging` → `WHATSAPP_ACCESS_TOKEN`. Phone number id → `WHATSAPP_PHONE_NUMBER_ID`. App secret → `WHATSAPP_APP_SECRET`. Make up a random `WHATSAPP_VERIFY_TOKEN`.
4. Webhook URL: `https://www.bellix.us/api/marketing/webhooks/whatsapp`, verify token as above, subscribe to `messages`.
5. Templates to submit (Marketing category unless noted), each in en, es, fr, de, pt_BR, ar, ja, ko:
   - opt-in confirmation (Utility): "Reply YES to get Bellix updates on WhatsApp (max one a week). Reply STOP anytime." → name in `WHATSAPP_OPTIN_TEMPLATE`
   - one per campaign (e.g. `bellix_image_weekly`, `bellix_video_weekly`) with a URL button to /image or /video.
6. Enter the approved template name on the WhatsApp campaign in admin. Meta charges per marketing conversation and may limit marketing messages to some countries.
