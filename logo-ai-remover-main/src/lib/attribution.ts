"use client";

export const ATTRIBUTION_PARAMS = [
  "ref",
  "source",
  "via",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

export type AttributionParamKey = (typeof ATTRIBUTION_PARAMS)[number];

export interface AttributionSnapshot {
  ref?: string;
  source?: string;
  via?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landing_path?: string;
  captured_at?: string;
}

const STORAGE_KEY = "bellix:attribution:v1";

function sanitizeValue(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().slice(0, 255);
  return cleaned.length > 0 ? cleaned : undefined;
}

const RESERVED_GOAL_NAMES = new Set([
  "identify",
  "payment",
  "free_trial",
  "trial_started",
  "trial_converted",
  "subscription_started",
  "subscription_upgraded",
  "subscription_downgraded",
  "subscription_renewed",
  "subscription_cancel_scheduled",
  "subscription_reactivated",
  "subscription_ended",
]);

function sanitizeGoalName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9_:-]/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  if (!cleaned || RESERVED_GOAL_NAMES.has(cleaned)) {
    return "custom_event";
  }
  return cleaned;
}

function sanitizePropKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .slice(0, 64);
}

export function readSearchAttribution(search: string): Partial<AttributionSnapshot> {
  if (!search) return {};
  const params = new URLSearchParams(search);
  const found: Partial<AttributionSnapshot> = {};

  for (const key of ATTRIBUTION_PARAMS) {
    const val = sanitizeValue(params.get(key));
    if (val) {
      found[key] = val;
    }
  }
  return found;
}

export function captureAttributionFromLocation(): AttributionSnapshot | null {
  if (typeof window === "undefined") return null;

  const incoming = readSearchAttribution(window.location.search);
  const hasIncoming = Object.keys(incoming).length > 0;
  const existing = getStoredAttribution();

  if (!hasIncoming) {
    return existing;
  }

  const merged: AttributionSnapshot = {
    ...(existing ?? {}),
    ...incoming,
    landing_path: sanitizeValue(window.location.pathname) ?? "/",
    captured_at: new Date().toISOString(),
  };

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota/privacy mode failures
  }

  return merged;
}

export function getStoredAttribution(): AttributionSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AttributionSnapshot;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function getCompactAttributionProps(): Record<string, string> {
  const stored = getStoredAttribution();
  if (!stored) return {};

  const result: Record<string, string> = {};
  for (const key of ATTRIBUTION_PARAMS) {
    const val = stored[key];
    if (val) {
      result[key] = val.slice(0, 255);
    }
  }
  return result;
}

declare global {
  interface Window {
    datafast?: ((goalName: string, params?: Record<string, string>) => void) & {
      q?: unknown[];
    };
  }
}

export function sendDataFastGoal(
  goalName: string,
  fields: Record<string, string | number | undefined> = {},
) {
  if (typeof window === "undefined") return;

  const safeGoal = sanitizeGoalName(goalName);
  const attribution = getCompactAttributionProps();

  const merged: Record<string, string> = {};
  const addPair = (rawKey: string, rawVal: string | number | undefined) => {
    if (rawVal === undefined || rawVal === null) return;
    if (Object.keys(merged).length >= 10) return;
    const key = sanitizePropKey(rawKey);
    const val = String(rawVal).trim().slice(0, 255);
    if (key && val) {
      merged[key] = val;
    }
  };

  for (const [k, v] of Object.entries(fields)) {
    addPair(k, v);
  }
  for (const [k, v] of Object.entries(attribution)) {
    if (!(k in merged)) {
      addPair(k, v);
    }
  }

  if (typeof window.datafast === "function") {
    try {
      window.datafast(safeGoal, Object.keys(merged).length > 0 ? merged : undefined);
    } catch {
      // Never let analytics throw into user flows
    }
    return;
  }

  // Fallback queue matching DataFast's standard queue stub if not yet initialized
  const stub = (window.datafast =
    window.datafast ||
    Object.assign(
      function (_goalName: string, _params?: Record<string, string>) {
        // eslint-disable-next-line prefer-rest-params
        (stub.q = stub.q || []).push(arguments);
      },
      { q: [] as unknown[] },
    ));
  stub(safeGoal, Object.keys(merged).length > 0 ? merged : undefined);
}
