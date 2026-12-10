"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Check, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/auth/client";

export function GoogleAuthPage({ mode = "login" }: { mode?: "login" | "signup" }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function signIn() {
    setError("");
    setLoading(true);
    try {
      const client = getSupabaseBrowserClient();
      const from = new URLSearchParams(window.location.search).get("from");
      const redirect = new URL("/auth/callback", window.location.origin);
      if (from?.startsWith("/") && !from.startsWith("//")) redirect.searchParams.set("from", from);
      const { error: authError } = await client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: redirect.toString(), queryParams: { prompt: "select_account" } },
      });
      if (authError) throw authError;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google sign-in could not start. Try again.");
      setLoading(false);
    }
  }
  return (
    <main className="min-h-[75vh] bg-[#f7f5ee] px-4 py-8 sm:px-8 sm:py-14">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-2xl border-[3px] border-[#0b0f0d] bg-white shadow-[10px_10px_0_#0b0f0d] lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative flex min-h-[430px] flex-col justify-between overflow-hidden bg-[#d0f471] p-7 sm:p-12">
          <div className="absolute -right-16 -top-16 size-64 rounded-full border-[3px] border-[#0b0f0d]/15" />
          <div className="absolute -right-5 -top-5 size-44 rounded-full border-[3px] border-[#0b0f0d]/20" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#0b0f0d] bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest">
              <span className="size-2 rounded-full bg-[#0b0f0d]" /> Your creative workspace
            </span>
            <h1 className="mt-12 max-w-xl text-5xl font-black leading-[.98] tracking-[-.055em] sm:text-6xl">
              Make space
              <br />
              for your best
              <br />
              <span className="underline decoration-[5px] underline-offset-8">work.</span>
            </h1>
            <p className="mt-7 max-w-md text-base font-semibold leading-relaxed">
              Sign in to keep your projects, credits, and creative history together.
            </p>
          </div>
          <div className="relative grid gap-3 pt-12 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-lg border-2 border-[#0b0f0d] bg-white p-3 text-sm font-extrabold">
              <LockKeyhole size={17} /> Private by default
            </div>
            <div className="flex items-center gap-2 rounded-lg border-2 border-[#0b0f0d] bg-white p-3 text-sm font-extrabold">
              <ShieldCheck size={17} /> No spam, ever
            </div>
          </div>
        </section>
        <section className="flex flex-col justify-center p-7 sm:p-12">
          <span className="font-mono text-xs font-bold uppercase tracking-[.2em] text-[#527161]">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </span>
          <h2 className="mt-3 text-3xl font-black tracking-tight">
            {mode === "signup" ? "Start creating." : "Pick up where you left off."}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#516159]">
            One secure Google sign-in. Your account is yours to control.
          </p>
          <button
            onClick={signIn}
            disabled={loading}
            className="mt-9 flex min-h-14 w-full items-center justify-center gap-3 rounded-lg border-[3px] border-[#0b0f0d] bg-white px-5 font-extrabold shadow-[4px_4px_0_#0b0f0d] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:bg-[#ffe500] hover:shadow-[2px_2px_0_#0b0f0d] disabled:cursor-wait disabled:opacity-65"
          >
            {loading ? <LoaderCircle className="animate-spin" size={19} /> : <GoogleMark />}
            {loading ? "Connecting to Google…" : "Continue with Google"}
            <ArrowUpRight size={17} />
          </button>
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-md border-2 border-red-700 bg-red-50 p-3 text-sm font-semibold text-red-800"
            >
              {error}
            </p>
          )}
          <div className="mt-8 space-y-3 border-t-2 border-dashed border-[#d6dcd4] pt-6 text-sm text-[#516159]">
            <p className="flex items-center gap-2">
              <Check size={15} className="text-green-700" /> Your files stay in your private
              workspace.
            </p>
            <p className="flex items-center gap-2">
              <Check size={15} className="text-green-700" /> We never sell your personal
              information.
            </p>
          </div>
          <p className="mt-8 text-center text-xs leading-relaxed text-[#69746d]">
            By continuing, you agree to our{" "}
            <Link className="font-bold underline" href="/terms-and-conditions">
              Terms
            </Link>{" "}
            and{" "}
            <Link className="font-bold underline" href="/privacy-policy">
              Privacy Policy
            </Link>
            .
          </p>
          <p className="mt-5 text-center text-sm">
            {mode === "signup" ? "Already have an account?" : "New to Bellix?"}{" "}
            <Link
              className="font-extrabold underline underline-offset-4"
              href={mode === "signup" ? "/login" : "/signup"}
            >
              {mode === "signup" ? "Log in" : "Sign up"}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
function GoogleMark() {
  return (
    <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 32 15.1l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.4-.4-3.5Z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8A12 12 0 0 1 32 15.1l5.7-5.7A20 20 0 0 0 6.3 14.7Z"
      />
      <path
        fill="#4CAF50"
        d="M24 44a20 20 0 0 0 13.5-5.2l-6.2-5.2A12 12 0 0 1 12.9 28l-6.5 5A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4 5.6l6.2 5.2A20 20 0 0 0 44 24c0-1.2-.1-2.4-.4-3.5Z"
      />
    </svg>
  );
}
