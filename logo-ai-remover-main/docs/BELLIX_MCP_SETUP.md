# Bellix MCP server and ChatGPT app

Background and design: [BELLIX_MCP_ARCHITECTURE.md](BELLIX_MCP_ARCHITECTURE.md). Nothing here is deployed yet.

## Endpoints

| URL | Purpose |
| --- | --- |
| `https://www.bellix.us/api/mcp` | MCP, Streamable HTTP, stateless, `POST` only |
| `https://www.bellix.us/api/mcp/health` | Configuration check, no secrets |
| `https://www.bellix.us/.well-known/oauth-protected-resource` | OAuth discovery |
| `https://www.bellix.us/oauth/consent` | Approve an app; without parameters, list and disconnect apps |

Use `www`. `bellix.us` redirects, which breaks MCP requests.

## Tools

| Tool | Writes | Depends on |
| --- | --- | --- |
| `bellix_get_status` | no | nothing |
| `bellix_get_user_profile` | no | Supabase Auth |
| `bellix_get_projects` | no | `public.user_items` |
| `bellix_create_project` | yes | `public.user_items`, `public.profiles` |
| `bellix_get_billing` | no | `bellix` schema, exposed in the API settings |
| `bellix_open_studio` | no | UI panel with links to `/image` and `/video` |

Image and video watermark removal run in the visitor's browser, so the app links to `/image` and `/video` and does not process files in chat. Background removal is left out: it was removed from the website. Image generation, video generation, token usage and analytics have no backend.

## Installation and local development

```bash
cd logo-ai-remover-main
npm install
npm run dev:web                       # http://localhost:5678
node scripts/test-mcp.mjs --build     # end-to-end tests with stand-ins
npm run build                         # rebuild afterwards: the test build points at stand-ins
```

For local calls set `MCP_RESOURCE_URL=http://localhost:5678/api/mcp` in `.env.local`.

## Environment variables

| Name | Needed | Note |
| --- | --- | --- |
| `SUPABASE_URL` | yes | On Vercel already |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | On Vercel already. Server only |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | **Missing on Vercel.** Used by the consent page |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | **Missing on Vercel.** Public (publishable) key |
| `MCP_OAUTH_CLIENT_IDS` | yes | Allowed OAuth client IDs |
| `MCP_RESOURCE_URL` | no | Default `https://www.bellix.us/api/mcp` |
| `MCP_OAUTH_ALLOW_ANY_CLIENT` | no | `true` accepts every OAuth client of the project |
| `MCP_ALLOWED_ORIGINS` | no | See `.env.example` |

`NEXT_PUBLIC_*` values are fixed at build time, so redeploy after adding them.

## Database setup

1. Supabase → SQL Editor: run `supabase/SETUP_BELLIX_MCP.sql` once.
2. Project Settings → API (Data API) → Exposed schemas: add `bellix`.
3. Optional, to make your account superadmin:
   `select bellix.bootstrap_superadmin((select id from auth.users where email = 'YOUR_EMAIL'), 'Initial owner setup');`

## OAuth setup (Supabase dashboard)

1. **Authentication → URL Configuration.** Site URL `https://www.bellix.us`. Add redirect URL `https://www.bellix.us/oauth/consent**`.
2. **Authentication → Providers → Google** must be enabled.
3. **Authentication → OAuth Server.** Enable it (beta) and set the authorization path to `/oauth/consent`.
4. **Authentication → OAuth Apps → Add client.** Type *Public*. Redirect URI: the exact one ChatGPT shows when you add the connector.
5. Put the client ID in `MCP_OAUTH_CLIENT_IDS` on Vercel and redeploy.
6. JWT signing keys must be asymmetric. The project checked on 2026-12-12 publishes ES256.

### Security notes

- Supabase does not bind tokens to the MCP URL (`aud` is `authenticated`). The client allowlist stands in for that. Keep it narrow.
- A Supabase OAuth access token carries the user's full account rights, the same as a website session. Only register clients you trust.
- Custom scopes are not supported by Supabase, so permissions are per user, not per tool.
- Dynamic client registration lets anyone register a client. Leave it off unless required; it also forces `MCP_OAUTH_ALLOW_ANY_CLIENT=true`.
- Tokens are issued, stored, refreshed and revoked by Supabase. Bellix stores none.
- Rate limits are per server instance. Per user per minute: project creation 10, others 30.

## Deployment

1. Review and merge `feature/bellix-mcp` into `main`. Vercel deploys `main`, so merging is the deployment approval.
2. Add the variables above, then redeploy.
3. Check `/api/mcp/health` returns `"status":"ok"`.

`maxDuration` for `/api/mcp` is 150 s.

## Connecting from ChatGPT

1. Settings → enable developer mode (availability depends on plan and workspace policy).
2. Add a connector: URL `https://www.bellix.us/api/mcp`, authentication OAuth.
3. Choose a predefined OAuth client, enter the client ID, and register the redirect URI shown there (step 4 above).
4. Sign in with Google on the consent page and approve.
5. In a chat: "Show my Bellix status", "Open Bellix Studio".

Disconnect at `https://www.bellix.us/oauth/consent`.

## Connecting from Claude

1. Supabase → **Authentication → OAuth Apps → Add client**: name `Claude`, type *Public*, redirect URI `https://claude.ai/api/mcp/auth_callback`.
2. Add that client ID to `MCP_OAUTH_CLIENT_IDS` on Vercel (comma-separated with the ChatGPT one) and redeploy.
3. Claude → **Customize → Connectors → Add custom connector**, URL `https://www.bellix.us/api/mcp`.
4. Sign-in method **OAuth**, client **Your own OAuth client**, enter the client ID, leave the secret empty.
5. Sign in with Google, approve, then enable the connector in a chat from **+ → Connectors**.

See [Claude's connector authentication](https://claude.com/docs/connectors/building/authentication).

## Testing

`node scripts/test-mcp.mjs --build` also drives the consent page in a local browser (sign-in request, failed sign-in, approve, disconnect) against the stand-in. It covers initialize, tools/list, tools/call, rejected tokens, blocked accounts, user isolation, input validation, rate limits, the UI resource and existing pages. It does **not** cover a real Supabase OAuth flow, the panel inside ChatGPT.

For a manual check after deployment use `npx @modelcontextprotocol/inspector`.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `health` shows `not_configured` | Supabase variables or `MCP_OAUTH_CLIENT_IDS` missing |
| ChatGPT cannot start sign-in | OAuth server disabled: `https://<ref>.supabase.co/.well-known/oauth-authorization-server/auth/v1` returns `feature_disabled` |
| Consent page says sign-in is not configured | `NEXT_PUBLIC_SUPABASE_*` missing at build time |
| `403 access_denied` | Client ID not in `MCP_OAUTH_CLIENT_IDS`, or account blocked |
| `401 invalid_token` with a website token | Expected: only OAuth tokens are accepted |
| Request redirected (301) | Use the `www` URL |
| "Projects storage … missing" | Apply `supabase/migrations/202612080001_auth_team.sql` to the production database |

## Public app publishing checklist

Publishing is reviewed by OpenAI; nothing here implies approval.

- [ ] Fix the security findings in the architecture report
- [ ] Production OAuth flow tested end to end in ChatGPT, web and mobile
- [ ] Every advertised tool works in production
- [ ] Verified developer or business identity on the OpenAI platform
- [ ] Public privacy policy and terms (both `/privacy-policy` and `/terms-and-conditions` currently redirect to `/`)
- [ ] Support contact
- [ ] App name, description, icon and screenshots
- [ ] Demo account for reviewers without extra verification steps (Google-only sign-in may block this)
- [ ] Tool annotations and descriptions reviewed against current plugin guidelines
- [ ] Domain verification as requested during submission
- [ ] Read the current [submission guide](https://developers.openai.com/plugins/deploy/submission) before submitting
