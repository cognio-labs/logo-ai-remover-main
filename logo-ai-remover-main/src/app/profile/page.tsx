"use client";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/auth/client";
type Profile = {
  email: string;
  name: string | null;
  phone: string | null;
  phone_country_code: string | null;
};
const countryOptions: [[string, string], ...Array<[string, string]>] = [
  ["IN", "India (+91)"],
  ["US", "United States (+1)"],
  ["GB", "United Kingdom (+44)"],
  ["CA", "Canada (+1)"],
  ["AU", "Australia (+61)"],
  ["DE", "Germany (+49)"],
  ["FR", "France (+33)"],
  ["AE", "UAE (+971)"],
  ["SG", "Singapore (+65)"],
  ["JP", "Japan (+81)"],
  ["BR", "Brazil (+55)"],
];
export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("IN");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.profile) {
          setProfile(d.profile);
          setName(d.profile.name || "");
          setPhone(d.profile.phone || "");
          setCode(d.profile.phone_country_code || "IN");
        } else setError(d.error || "Could not load your profile.");
      })
      .catch(() => setError("Could not load your profile."));
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      const {
        data: { session },
      } = await getSupabaseBrowserClient().auth.getSession();
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session?.access_token || ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, phone, phone_country_code: code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNotice("Profile saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save profile.");
    }
  }
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-xl border-[3px] border-[#0b0f0d] bg-white p-6 shadow-[6px_6px_0_#0b0f0d] sm:p-9">
        <p className="font-mono text-xs font-bold uppercase tracking-widest">Your account</p>
        <h1 className="mt-2 text-4xl font-black">My profile</h1>
        {profile && (
          <form onSubmit={save} className="mt-8 grid gap-5">
            <div>
              <label htmlFor="email" className="text-sm font-extrabold">
                Email
              </label>
              <input
                id="email"
                value={profile.email || ""}
                readOnly
                className="mt-2 h-12 w-full rounded border-2 border-[#d4d8d1] bg-[#f7f5ee] px-3"
              />
            </div>
            <div>
              <label htmlFor="name" className="text-sm font-extrabold">
                Name
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-2 h-12 w-full rounded border-2 border-[#0b0f0d] px-3"
              />
            </div>
            <div>
              <label htmlFor="phone-country" className="text-sm font-extrabold">
                Phone country code
              </label>
              <select
                id="phone-country"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-2 h-12 w-full rounded border-2 border-[#0b0f0d] px-3"
              >
                {countryOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <label htmlFor="phone" className="mt-4 block text-sm font-extrabold">
                Phone (not verified)
              </label>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="mt-2 h-12 w-full rounded border-2 border-[#0b0f0d] px-3"
              />
            </div>
            <button className="h-12 rounded border-[3px] border-[#0b0f0d] bg-[#d0f471] font-black shadow-[3px_3px_0_#0b0f0d]">
              Save changes
            </button>
          </form>
        )}
        {notice && (
          <p role="status" className="mt-4 font-bold text-green-800">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 font-bold text-red-700">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
