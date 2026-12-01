# E2B image check

Bellix has an opt-in, admin-only diagnostic endpoint: `POST /api/admin/e2b-image-check`.
Send a PNG, JPEG, or WebP body with the matching `Content-Type`, the authenticated admin cookie, and a same-origin request. The response is a checked PNG. The route is not connected to the public background remover and does not remove backgrounds.

The route uses the installed `e2b` SDK. It creates one sandbox only for an authorized request, disables outbound internet, uploads a converted PNG and a fixed Python standard-library script, runs that script with a 10-second command timeout, reads the output, verifies its SHA-256 digest and dimensions, and kills the sandbox in `finally`. It writes the output to a private random temporary path and removes the directory after reading it back. No user-provided commands, file paths, or scripts are executed. A 30-second sandbox lifetime also limits failed cleanup.

Configure `E2B_API_KEY` only on the server, including local `.env.local` and the deployment's server secret store. Never use a `NEXT_PUBLIC_` prefix. The key is not returned to clients. Existing image processing remains on Canva/worker/Sharp.

Limits: 8 MB request, 12 MB converted PNG, 8 megapixels, 4096 pixels on either side, one concurrent check and three checks per minute **per Node process**. The in-memory rate limit is not global across deployments. Production use needs a shared rate limiter and a durable private output store if downloads must persist beyond the request. The endpoint currently returns the output synchronously, with no persistent job or download URL. E2B uses its default sandbox CPU and memory allocation; use a custom template if stricter resource allocation is required.

Run a live smoke check only after configuring a real key and approving metered usage. Authenticate as admin, send a small test image, inspect PNG dimensions and bytes, then confirm no sandbox remains in the E2B console. A command timeout test needs a separate controlled diagnostic script; the production route cannot accept arbitrary commands. The existing Sharp validation and background-removal regression checks should be run before enabling this for users.

E2B charges for sandbox compute time while it runs. Each authorized diagnostic request creates one sandbox and kills it after use. Check the [E2B usage page](https://console.e2b.dev/?tab=usage) and [billing documentation](https://docs.e2b.dev/billing.md) for current costs and project spending limits.
