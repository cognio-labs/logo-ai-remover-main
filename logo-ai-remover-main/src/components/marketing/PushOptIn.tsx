"use client";

import { useEffect, useState } from "react";
import { BellRing, BellOff } from "lucide-react";

type OneSignalApi = {
  init: (options: Record<string, unknown>) => Promise<void>;
  Notifications: { requestPermission: () => Promise<boolean>; permission: boolean };
  User: {
    PushSubscription: {
      id?: string | null;
      optedIn?: boolean;
      optOut: () => Promise<void>;
      addEventListener: (
        event: "change",
        cb: (change: { current: { id?: string | null; optedIn?: boolean } }) => void,
      ) => void;
    };
  };
};
declare global {
  interface Window {
    OneSignalDeferred?: ((os: OneSignalApi) => void)[];
  }
}

const APP_ID = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID;
let loading: Promise<OneSignalApi> | null = null;

// The SDK loads only after the visitor clicks, so nobody gets a permission prompt they did not ask for.
function loadOneSignal(): Promise<OneSignalApi> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        await OneSignal.init({
          appId: APP_ID,
          serviceWorkerPath: "/OneSignalSDKWorker.js",
          autoResubscribe: false,
          notifyButton: { enable: false },
        });
        resolve(OneSignal);
      } catch (error) {
        reject(error);
      }
    });
    const script = document.createElement("script");
    script.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    script.defer = true;
    script.onerror = () => reject(new Error("Could not load notifications."));
    document.head.appendChild(script);
  });
  return loading;
}

async function save(subscriptionId: string, action: "subscribe" | "unsubscribe") {
  await fetch("/api/marketing/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      subscriptionId,
      language: ["en", "es", "fr", "de", "pt", "ar", "ja", "ko"].includes(
        navigator.language.slice(0, 2),
      )
        ? navigator.language.slice(0, 2)
        : "en",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
  });
}

export function PushOptIn() {
  const [state, setState] = useState<"unsupported" | "idle" | "on" | "busy" | "denied">("idle");

  useEffect(() => {
    if (!APP_ID || !("Notification" in window) || !("serviceWorker" in navigator))
      setState("unsupported");
    else if (Notification.permission === "denied") setState("denied");
    else if (Notification.permission === "granted" && localStorage.getItem("bellix-push") === "on")
      setState("on");
  }, []);

  if (state === "unsupported") return null;

  async function enable() {
    setState("busy");
    try {
      const OneSignal = await loadOneSignal();
      OneSignal.User.PushSubscription.addEventListener("change", (change) => {
        if (change.current.id && change.current.optedIn) void save(change.current.id, "subscribe");
      });
      const granted = await OneSignal.Notifications.requestPermission();
      if (!granted) {
        setState(Notification.permission === "denied" ? "denied" : "idle");
        return;
      }
      const id = OneSignal.User.PushSubscription.id;
      if (id) await save(id, "subscribe");
      localStorage.setItem("bellix-push", "on");
      setState("on");
    } catch {
      setState("idle");
    }
  }

  async function disable() {
    setState("busy");
    try {
      const OneSignal = await loadOneSignal();
      const id = OneSignal.User.PushSubscription.id;
      await OneSignal.User.PushSubscription.optOut();
      if (id) await save(id, "unsubscribe");
    } finally {
      localStorage.removeItem("bellix-push");
      setState("idle");
    }
  }

  if (state === "denied")
    return (
      <p className="text-xs text-white/60">
        Browser notifications are blocked for this site in your browser settings.
      </p>
    );
  return state === "on" ? (
    <button
      onClick={disable}
      className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-xs font-bold"
    >
      <BellOff className="size-4" /> Turn off browser notifications
    </button>
  ) : (
    <button
      onClick={enable}
      disabled={state === "busy"}
      className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-xs font-bold disabled:opacity-50"
    >
      <BellRing className="size-4" /> Get browser notifications (max 1 a week)
    </button>
  );
}
