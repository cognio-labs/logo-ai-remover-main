"use client";

import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LogOut,
  MailPlus,
  ShieldCheck,
  WandSparkles,
} from "lucide-react";

import { MarketingCenter } from "@/components/admin/MarketingCenter";

type AdminData = { allowlist: { email: string; created_at: string }[] };
type CanvaStatus = { connected: boolean; hasBackgroundRemovalCapability: boolean };
const card = "rounded-xl border-2 border-[#111411] bg-white p-5 shadow-[5px_5px_0_#111411]";
const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#111411] bg-[#d0f471] px-4 py-2.5 text-sm font-black text-[#111411] shadow-[3px_3px_0_#111411] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#111411] disabled:opacity-50";

export const Route = createFileRoute("/admin")({ component: AdminPage });

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);
  const [allowlistNotice, setAllowlistNotice] = useState("");
  const [canvaStatus, setCanvaStatus] = useState<CanvaStatus | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/dashboard", { cache: "no-store" });
    if (response.status === 401) {
      setAuthenticated(false);
      return;
    }
    const body = await response.json();
    if (response.status === 503) {
      setAuthenticated(true);
      setData(null);
      setAllowlistNotice(body.error || "Team allowlist table is not initialized yet.");
      return;
    }
    if (!response.ok) throw new Error(body.error || "Could not load admin dashboard.");
    setAllowlistNotice("");
    setData(body);
    setAuthenticated(true);
  }, []);

  useEffect(() => {
    void load().catch((err) => setError(err.message));
  }, [load]);

  useEffect(() => {
    if (!authenticated) {
      setCanvaStatus(null);
      return;
    }
    fetch("/api/canva/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((status) => {
        if (status) setCanvaStatus(status);
      })
      .catch(() => {});
  }, [authenticated]);

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Sign-in failed.");
      setPassword("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function mutate(body: object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save changes.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  }

  async function removeEmail(value: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/dashboard?email=${encodeURIComponent(value)}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not remove email.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove email.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setData(null);
    setUsername("");
    setPassword("");
  }

  if (!authenticated)
    return (
      <main className="min-h-screen bg-[#f7f5ee] px-5 pt-28 pb-16 sm:pt-32 text-[#111411]">
        <div className="mx-auto max-w-md">
          <header className="mb-8 flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-xl border-2 border-black bg-[#d0f471] shadow-[3px_3px_0_#111411]">
              <ShieldCheck />
            </span>
            <div>
              <p className="font-mono text-xs font-black uppercase tracking-[.2em]">
                Bellix private
              </p>
              <h1 className="text-2xl font-black">Admin sign in</h1>
            </div>
          </header>
          <form className={`${card} space-y-5`} onSubmit={login}>
            <div>
              <label className="mb-1 block text-sm font-black" htmlFor="admin-user">
                Username
              </label>
              <input
                id="admin-user"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border-2 border-[#111411] bg-[#fbfaf6] px-3 py-3 outline-none focus:ring-2 focus:ring-[#9acb39]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-black" htmlFor="admin-pass">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-pass"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#111411] bg-[#fbfaf6] px-3 py-3 pr-11 outline-none focus:ring-2 focus:ring-[#9acb39]"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#586158] hover:text-[#111411]"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-lg border-2 border-[#111411] bg-[#ffe1db] p-3 text-sm font-bold"
              >
                {error}
              </p>
            )}
            <button className={`${btn} w-full`} disabled={busy}>
              {busy ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <KeyRound className="size-4" />
              )}{" "}
              Sign in privately
            </button>
            <p className="text-xs leading-relaxed text-[#586158]">
              Credentials are configured by the site owner on the server. No Google sign-in is used.
            </p>
          </form>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-[#f7f5ee] px-4 pt-28 pb-10 text-[#111411] sm:px-8 sm:pt-32 sm:pb-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-xl border-2 border-black bg-[#d0f471] shadow-[3px_3px_0_#111411]">
              <WandSparkles />
            </span>
            <div>
              <p className="font-mono text-xs font-black uppercase tracking-[.2em]">
                Bellix control room
              </p>
              <h1 className="text-3xl font-black tracking-tight">Admin dashboard</h1>
            </div>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-lg border-2 border-[#111411] bg-white px-4 py-2.5 font-black shadow-[3px_3px_0_#111411]"
            onClick={logout}
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </header>
        {error && (
          <p
            role="alert"
            className="mb-5 rounded-lg border-2 border-[#111411] bg-[#ffe1db] p-3 text-sm font-bold"
          >
            {error}
          </p>
        )}
        <section className={`${card} mb-6`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black">Bellix Admin Panel</h2>
              <p className="mt-1 text-sm text-[#596158]">
                Signed in privately. Canva Background Removal:{" "}
                <span className="font-bold text-[#111411]">
                  {canvaStatus === null
                    ? "Checking..."
                    : canvaStatus.connected && canvaStatus.hasBackgroundRemovalCapability
                      ? "Connected & Ready"
                      : canvaStatus.connected
                        ? "Connected (capability unavailable)"
                        : "Not connected"}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="/background-remover" className={btn}>
                Open Background Remover
              </a>
              <a
                href="/api/canva/oauth/start"
                className="inline-flex items-center justify-center rounded-lg border-2 border-[#111411] bg-white px-4 py-2.5 text-sm font-black shadow-[3px_3px_0_#111411] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#111411]"
              >
                {canvaStatus?.connected ? "Reconnect Canva" : "Connect Canva"}
              </a>
            </div>
          </div>
        </section>
        {allowlistNotice && !data && (
          <section className={card}>
            <h2 className="text-xl font-black">Future admin email allowlist</h2>
            <p className="mt-1 text-sm text-[#596158]">{allowlistNotice}</p>
          </section>
        )}
        {data && (
          <section className={card}>
            <div className="mb-5">
              <h2 className="text-xl font-black">Future admin email allowlist</h2>
              <p className="mt-1 text-sm text-[#596158]">
                Store team emails for a later account-based admin rollout. Entries do not grant
                access yet.
              </p>
            </div>
            <form
              className="mb-5 flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void mutate({ email }).then(() => setEmail(""));
              }}
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@bellix.us"
                className="min-w-0 flex-1 rounded-lg border-2 border-black bg-[#fbfaf6] px-3 py-2.5"
                required
              />
              <button className={btn} disabled={busy}>
                <MailPlus className="size-4" /> Add email
              </button>
            </form>
            <div className="divide-y divide-[#d8ddd4]">
              {(data?.allowlist || []).map((entry) => (
                <div
                  key={entry.email}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-bold">{entry.email}</p>
                    <p className="text-xs text-[#687068]">
                      Added {new Date(entry.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    className="rounded-md border-2 border-black bg-white px-3 py-1.5 text-xs font-black"
                    onClick={() => void removeEmail(entry.email)}
                    disabled={busy}
                  >
                    Remove
                  </button>
                </div>
              ))}
              {!data?.allowlist.length && (
                <p className="py-5 text-sm text-[#687068]">No team emails added.</p>
              )}
            </div>
          </section>
        )}
        <MarketingCenter />
        <p className="mt-7 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-[#737a70]">
          Private · server authenticated · database keys never sent to this page
        </p>
      </div>
    </main>
  );
}
