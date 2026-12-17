# Email marketing

Templates (in `src/lib/server/marketing/content.ts`): confirmation (8 languages), welcome, image campaign (8 languages, links to /image), video campaign (8 languages, links to /video), tutorial, product update, newsletter (English; last two are placeholders to edit).
Claims are limited to visible-watermark cleanup on images/videos the user owns or may edit. No SynthID or provenance-removal claims.

Calendar (one promotional message per subscriber per week by default):
- Monday: image campaign (email/push) + image demo post (social, manual)
- Wednesday: video campaign
- Thursday: tutorial (educational)
- Friday: feature highlight post (social)
- Sunday: review the admin overview
Approve one campaign per week per channel; the weekly cap stops anyone getting more than one even if you approve several.

Deliverability: authenticate the domain first (see DEPLOYMENT-CHECKLIST), start with small sends, watch bounces and complaints in Resend.
