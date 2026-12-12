"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/auth/client";

type Details = { clientName: string; redirectHost: string; scopes: string[]; email: string };
type Grant = { clientId: string; name: string; grantedAt: string };

/**
 * OAuth consent screen for Supabase's OAuth server, and the place to disconnect apps.
 * /oauth/consent?authorization_id=…  approve or deny
 * /oauth/consent                     list and revoke connected apps
 */
export default function ConsentPage() {
  const [view, setView] = useState<"loading" | "signin" | "consent" | "grants">("loading");
  const [details, setDetails] = useState<Details | null>(null);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [authorizationId, setAuthorizationId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadGrants() {
    const { data, error: listError } = await getSupabaseBrowserClient().auth.oauth.listGrants();
    if (listError) throw listError;
    setGrants(
      (data || []).map((grant) => ({
        clientId: grant.client.id,
        name: grant.client.name,
        grantedAt: grant.granted_at,
      })),
    );
    setView("grants");
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const id = new URLSearchParams(window.location.search).get("authorization_id") || "";
        setAuthorizationId(id);
        // Google and Supabase report a failed sign-in in the query or the fragment.
        const failure =
          new URLSearchParams(window.location.search).get("error_description") ||
          new URLSearchParams(window.location.hash.slice(1)).get("error_description");
        const client = getSupabaseBrowserClient();
        // Finishes a returning Google sign-in, if the address carries one.
        const { error: startError } = await client.auth.initialize();
        const { data } = await client.auth.getSession();
        if (!alive) return;
        if (!data.session) {
          if (failure || startError) {
            setError(`Sign-in did not complete: ${failure || startError?.message}`);
          }
          return setView("signin");
        }
        if (!id) return await loadGrants();
        const { data: info, error: infoError } =
          await client.auth.oauth.getAuthorizationDetails(id);
        if (infoError || !info) throw infoError || new Error("This request has expired.");
        // Already approved earlier: Supabase returns only where to go next.
        if (!("authorization_id" in info)) return window.location.assign(info.redirect_url);
        setDetails({
          clientName: info.client.name,
          redirectHost: new URL(info.redirect_uri).host,
          scopes: info.scope.split(" ").filter(Boolean),
          email: info.user.email,
        });
        setView("consent");
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "Something went wrong.");
        setView("consent");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const signIn = () =>
    attempt(async () => {
      const redirectTo = new URL("/oauth/consent", window.location.origin);
      if (authorizationId) redirectTo.searchParams.set("authorization_id", authorizationId);
      const { error: signInError } = await getSupabaseBrowserClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: redirectTo.toString() },
      });
      if (signInError) throw signInError;
    });

  const decide = (approve: boolean) =>
    attempt(async () => {
      const oauth = getSupabaseBrowserClient().auth.oauth;
      const { data, error: decisionError } = approve
        ? await oauth.approveAuthorization(authorizationId)
        : await oauth.denyAuthorization(authorizationId);
      if (decisionError || !data) throw decisionError || new Error("Could not record the choice.");
      window.location.assign(data.redirect_url);
    });

  const disconnect = (clientId: string) =>
    attempt(async () => {
      const { error: revokeError } = await getSupabaseBrowserClient().auth.oauth.revokeGrant({
        clientId,
      });
      if (revokeError) throw revokeError;
      await loadGrants();
      setBusy(false);
    });

  const button =
    "rounded-lg border-[3px] border-[#0b0f0d] px-5 py-2 font-bold disabled:opacity-50 focus-visible:outline focus-visible:outline-4 focus-visible:outline-blue-600";

  return (
    <main className="grid min-h-[70vh] place-items-center bg-[#f7f5ee] p-6 text-[#0b0f0d]">
      <div className="w-full max-w-lg rounded-xl border-[3px] border-[#0b0f0d] bg-white p-8 shadow-[6px_6px_0_#0b0f0d]">
        {view === "loading" && <p role="status">Loading…</p>}

        {view === "signin" && (
          <>
            <h1 className="text-2xl font-black">Sign in to Bellix</h1>
            <p className="mt-3">
              {authorizationId
                ? "Sign in to choose whether to connect this app to your account."
                : "Sign in to see the apps connected to your account."}
            </p>
            <button className={`${button} mt-6 bg-[#d0f471]`} disabled={busy} onClick={signIn}>
              Continue with Google
            </button>
          </>
        )}

        {view === "consent" && details && (
          <>
            <h1 className="text-2xl font-black">Connect {details.clientName} to Bellix?</h1>
            <p className="mt-3">
              Signed in as <strong>{details.email}</strong>.
            </p>
            <ul className="mt-4 list-disc space-y-1 pl-5">
              <li>See your name and email address</li>
              <li>View and create your Bellix projects</li>
              <li>View your billing status</li>
            </ul>
            <p className="mt-4 text-sm">
              The app receives an access token for your Bellix account. Only approve apps you trust.
              You will return to <strong>{details.redirectHost}</strong>
              {details.scopes.length ? ` (scopes: ${details.scopes.join(", ")})` : ""}.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className={`${button} bg-[#d0f471]`}
                disabled={busy}
                onClick={() => decide(true)}
              >
                Approve
              </button>
              <button className={button} disabled={busy} onClick={() => decide(false)}>
                Deny
              </button>
            </div>
          </>
        )}

        {view === "grants" && (
          <>
            <h1 className="text-2xl font-black">Connected apps</h1>
            {grants.length === 0 && <p className="mt-3">No apps are connected to your account.</p>}
            <ul className="mt-4 space-y-3">
              {grants.map((grant) => (
                <li key={grant.clientId} className="flex items-center justify-between gap-3">
                  <span>
                    <strong>{grant.name}</strong>
                    <span className="block text-sm">
                      Connected {new Date(grant.grantedAt).toLocaleDateString()}
                    </span>
                  </span>
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() => disconnect(grant.clientId)}
                  >
                    Disconnect
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 font-semibold text-red-700">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
