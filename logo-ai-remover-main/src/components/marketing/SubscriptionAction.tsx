"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";

type Mode = { kind: "confirm" | "unsubscribe"; token: string } | null;

export function SubscriptionAction() {
  const [mode, setMode] = useState<Mode>(null);
  const [state, setState] = useState<"ready" | "busy" | "done" | "error">("ready");
  const [text, setText] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const confirm = params.get("confirm");
    const unsubscribe = params.get("unsubscribe");
    if (confirm) setMode({ kind: "confirm", token: confirm });
    else if (unsubscribe) setMode({ kind: "unsubscribe", token: unsubscribe });
    // Keep the token out of the address bar, history and analytics.
    if (confirm || unsubscribe) window.history.replaceState(null, "", "/subscription");
  }, []);

  async function run() {
    if (!mode) return;
    setState("busy");
    const response = await fetch(`/api/marketing/${mode.kind}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: mode.token }),
    }).catch(() => null);
    const body = await response?.json().catch(() => ({}));
    if (response?.ok) {
      setState("done");
      setText(
        mode.kind === "confirm"
          ? "You're subscribed. You'll get at most one promotional message a week, and every message has an unsubscribe link."
          : "You're unsubscribed. You will not receive further marketing messages on this channel.",
      );
    } else {
      setState("error");
      setText(body?.error || "Something went wrong. Please try again.");
    }
  }

  const card = "rounded-xl border-2 border-[#111411] bg-white p-6 shadow-[5px_5px_0_#111411]";
  if (!mode)
    return (
      <div className={card}>
        <h1 className="text-2xl font-black">Email preferences</h1>
        <p className="mt-2 text-sm text-[#596158]">
          Open this page from the link in a Bellix message to confirm or cancel a subscription.
          Every Bellix email also has an unsubscribe link.
        </p>
      </div>
    );
  return (
    <div className={card}>
      <h1 className="text-2xl font-black">
        {mode.kind === "confirm" ? "Confirm your subscription" : "Unsubscribe"}
      </h1>
      {state === "done" || state === "error" ? (
        <p role="status" className="mt-3 text-sm">
          {text}
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-[#596158]">
            {mode.kind === "confirm"
              ? "Confirm that you want Bellix product news and tutorials. At most one promotional message a week."
              : "Stop receiving Bellix marketing messages on this channel."}
          </p>
          <button
            onClick={run}
            disabled={state === "busy"}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border-2 border-[#111411] bg-[#d0f471] px-5 py-2.5 font-black shadow-[3px_3px_0_#111411] disabled:opacity-50"
          >
            {state === "busy" && <LoaderCircle className="size-4 animate-spin" />}
            {mode.kind === "confirm" ? "Confirm subscription" : "Unsubscribe"}
          </button>
        </>
      )}
    </div>
  );
}
