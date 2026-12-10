"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/auth/client";
export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const client = getSupabaseBrowserClient();
        const code = params.get("code");
        if (code) {
          const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }
        const { data, error: sessionError } = await client.auth.getSession();
        if (sessionError || !data.session)
          throw sessionError || new Error("Google did not return a session.");
        const response = await fetch("/api/auth/session", {
          method: "POST",
          headers: { Authorization: `Bearer ${data.session.access_token}` },
        });
        const result = await response.json();
        if (result.blocked) {
          router.replace("/blocked");
          return;
        }
        if (!response.ok) throw new Error(result.error || "Could not finish signing in.");
        const from = params.get("from");
        router.replace(
          result.profileCompleted
            ? from?.startsWith("/") && !from.startsWith("//")
              ? from
              : "/"
            : "/onboarding",
        );
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "Sign-in could not be completed.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [router]);
  return (
    <main className="grid min-h-[65vh] place-items-center bg-[#f7f5ee] p-6">
      <div className="w-full max-w-lg rounded-xl border-[3px] border-[#0b0f0d] bg-white p-8 text-center shadow-[6px_6px_0_#0b0f0d]">
        <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-4 border-[#d0f471] border-t-[#0b0f0d]" />
        <h1 className="text-2xl font-black">Finishing your sign-in</h1>
        {error && (
          <p role="alert" className="mt-4 text-sm font-semibold text-red-700">
            {error}{" "}
            <a href="/" className="underline">
              Return home
            </a>
          </p>
        )}
      </div>
    </main>
  );
}
