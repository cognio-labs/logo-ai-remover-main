"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/auth/client";
const countries = [
  ["IN", "India (+91)"],
  ["US", "United States (+1)"],
  ["GB", "United Kingdom (+44)"],
  ["CA", "Canada (+1)"],
  ["AU", "Australia (+61)"],
  ["DE", "Germany (+49)"],
  ["FR", "France (+33)"],
  ["AE", "UAE (+971)"],
  ["SG", "Singapore (+65)"],
];
export default function OnboardingPage() {
  const router = useRouter();
  const [country, setCountry] = useState("IN");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const {
        data: { session },
      } = await getSupabaseBrowserClient().auth.getSession();
      if (!session) throw new Error("Your sign-in expired. Please log in again.");
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone, phone_country_code: country, consent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.replace("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="grid min-h-[70vh] place-items-center bg-[#f7f5ee] p-4 sm:p-8">
      <form
        onSubmit={submit}
        className="w-full max-w-xl rounded-xl border-[3px] border-[#0b0f0d] bg-white p-6 shadow-[7px_7px_0_#0b0f0d] sm:p-10"
      >
        <span className="font-mono text-xs font-bold uppercase tracking-[.2em]">
          One last detail
        </span>
        <h1 className="mt-3 text-4xl font-black tracking-tight">Make your account yours.</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#526057]">
          Add a phone number with its country code. We use it for account support. It is not
          verified by Google or Bellix.
        </p>
        <label className="mt-8 block text-sm font-extrabold" htmlFor="phone-country">
          Country code
        </label>
        <select
          id="phone-country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="mt-2 h-12 w-full rounded-md border-2 border-[#0b0f0d] bg-white px-3 font-semibold"
        >
          {countries.map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        <label className="mt-5 block text-sm font-extrabold" htmlFor="phone">
          Phone number
        </label>
        <input
          id="phone"
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="98765 43210"
          className="mt-2 h-12 w-full rounded-md border-2 border-[#0b0f0d] px-3 font-semibold outline-none focus:ring-2 focus:ring-[#d0f471]"
        />
        <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 size-4 accent-[#0b0f0d]"
          />
          <span>
            I agree to Bellix storing this information as described in the{" "}
            <a className="font-bold underline" href="/privacy-policy">
              Privacy Policy
            </a>
            .
          </span>
        </label>
        {error && (
          <p role="alert" className="mt-4 text-sm font-bold text-red-700">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="mt-7 h-12 w-full rounded-md border-[3px] border-[#0b0f0d] bg-[#d0f471] font-black shadow-[3px_3px_0_#0b0f0d] disabled:opacity-60"
        >
          {busy ? "Saving…" : "Finish setup"}
        </button>
      </form>
    </main>
  );
}
