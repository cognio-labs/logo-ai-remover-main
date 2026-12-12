# Bellix MCP: architecture report (Phase 1)

Inspected 2026-12-12 on branch `feature/bellix-mcp`. Statements marked "live" were checked against `https://www.bellix.us` without credentials.

## Stack

- Next.js 16.3 App Router (`src/app`), React 19, Zod 3, supabase-js 2. Vercel project `logo-ai-remover-main`; pushes to `main` deploy.
- `AGENTS.md` still describes TanStack Start. The deployed app is Next.js.
- `watermark-backend/` is a FastAPI worker. It is not deployed at a URL the site can use (live: `/api/video-worker` returns 503).
- `next.config.mjs` sends unmatched `/api/*` to the worker (`fallback` rewrite). App routes take precedence.
- `bellix.us` answers with a 301 to `www.bellix.us`, so the MCP URL must be `https://www.bellix.us/api/mcp`.

## What exists

| Capability | Where | State |
| --- | --- | --- |
| Image and video watermark removal | `/image`, `/video` | Run in the visitor's browser. The app links to these pages. |
| Background removal | `POST /api/remove-bg` | Removed from the website in commit `a4dbc32`, so the app leaves it out. |
| Image generation | none | No provider, route or key in the code. |
| Video generation | none | Same. Video code removes watermarks; it does not generate. |
| Projects | `POST /api/items`, `GET /api/items/mine` (`public.user_items`) | Code and migration exist. Table absent from the database named in the local `.env.local`. |
| Profile | `GET /api/profile` (`public.profiles`) | Table absent from that database. Supabase Auth itself works. |
| Billing | `/api/bellix/*` (`bellix` schema) | Schema is not exposed by that database (HTTP 406). |
| Token usage | `public.ai_usage` in a migration | No code writes it. Credits are hard-coded as unlimited (`src/lib/server/credits.ts`). |
| Analytics | `/api/bellix/admin/dashboard` | Admin only, returns fixed sample numbers when the database is missing. No per-user analytics. |

The only tables seen in that database were `canva_oauth_tokens` and `bellix_admin_settings`. The production Vercel environment may point elsewhere; this was not checked.

## Security findings in existing code (not changed)

1. `src/lib/server/bellix.ts`: any token equal to `bellix_admin_auth_token_2026` or starting `bellix_admin_` is treated as superadmin. This reaches every `/api/bellix/admin/*` route. Read from the code; not tried against production. **Fix this urgently.**
2. The same `viewer()` returns a placeholder user when no token is sent (live: `/api/bellix/me` returns that user with HTTP 200).
3. `GET /api/bellix/...` answers with invented rows when the database is unavailable.
4. `supabase/schema.sql` creates `"Admin full access ..." FOR ALL USING (true)` policies with no role restriction.

MCP code never calls `viewer()` or `/api/bellix/*`.

## Design

```
ChatGPT -> POST /api/mcp (Streamable HTTP, stateless)
             |- verify Supabase OAuth access token
             |- per-user rate limit
             |- tools -> existing route handlers (items) or user-filtered queries
ChatGPT -> /.well-known/oauth-protected-resource -> Supabase OAuth 2.1 server
Supabase -> /oauth/consent (new page) -> user approves
```

- **SDK:** `@modelcontextprotocol/sdk` 1.x, the line OpenAI's examples use. It works with Zod 3; the 2.x packages need Zod 4.
- **Authorization server:** Supabase Auth's OAuth 2.1 server (beta). It provides authorize, token, PKCE S256, refresh, client registration and grant revocation, so Bellix stores no tokens. It is currently disabled in the project.
- **Limitation:** Supabase ignores the RFC 8707 `resource` parameter and issues `aud: "authenticated"` ([supabase/auth#2610](https://github.com/supabase/auth/issues/2610)). Bellix instead requires the token's `client_id` to be on an allowlist (`MCP_OAUTH_CLIENT_IDS`).
- **UI:** one MCP Apps HTML resource (`text/html;profile=mcp-app`), no build step.
- **Unavailable features** get no tool. `bellix_get_status` names them and says why.
