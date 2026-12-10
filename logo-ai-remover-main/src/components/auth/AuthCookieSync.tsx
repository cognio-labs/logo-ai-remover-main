"use client";
import { useEffect } from "react";
import { getSupabaseBrowserClient } from "@/lib/auth/client";
export function AuthCookieSync() {
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return;
    let alive = true;
    try {
      const client = getSupabaseBrowserClient();
      const sync = (token: string) =>
        fetch("/api/auth/cookie", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      client.auth.getSession().then(({ data }) => {
        if (alive && data.session) void sync(data.session.access_token);
      });
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        if (session) void sync(session.access_token);
        else void fetch("/api/auth/signout", { method: "POST" });
      });
      return () => {
        alive = false;
        data.subscription.unsubscribe();
      };
    } catch {
      return;
    }
  }, []);
  return null;
}
