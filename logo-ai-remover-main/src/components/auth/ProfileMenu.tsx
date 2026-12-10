"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, LogOut, UserRound, FolderHeart, Coins } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/auth/client";
type Profile = { name: string | null; email: string; avatar_url: string | null };
export function ProfileMenu() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.profile) {
          setProfile(d.profile);
          fetch("/api/profile/credits", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((c) => {
              if (active && c) setCredits(c.remaining);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  async function logout() {
    try {
      await getSupabaseBrowserClient().auth.signOut();
    } catch {
      setOpen(false);
    }
    await fetch("/api/auth/signout", { method: "POST" });
    setProfile(null);
    location.assign("/");
  }
  const initial = (profile?.name || profile?.email || "B").trim().slice(0, 1).toUpperCase();
  return (
    <div className="relative">
      {profile ? (
        <>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 rounded-md border-2 border-[#0b0f0d] bg-white p-1 pr-2 shadow-[2px_2px_0_#0b0f0d]"
            aria-expanded={open}
            aria-label="Open profile menu"
          >
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="size-8 rounded object-cover" />
            ) : (
              <span className="grid size-8 place-items-center rounded bg-[#d0f471] font-black">
                {initial}
              </span>
            )}
            <ChevronDown size={15} />
          </button>
          {open && (
            <div className="absolute right-0 z-[70] mt-2 w-64 rounded-lg border-[3px] border-[#0b0f0d] bg-white p-2 shadow-[4px_4px_0_#0b0f0d]">
              <div className="border-b-2 border-dashed p-3">
                <p className="truncate font-extrabold">{profile.name || "Bellix member"}</p>
                <p className="truncate text-xs text-gray-600">{profile.email}</p>
              </div>
              <Link
                onClick={() => setOpen(false)}
                href="/profile"
                className="flex items-center gap-3 rounded p-3 text-sm font-bold hover:bg-[#d0f471]"
              >
                <UserRound size={16} />
                My Profile
              </Link>
              <Link
                onClick={() => setOpen(false)}
                href="/my-items"
                className="flex items-center gap-3 rounded p-3 text-sm font-bold hover:bg-[#d0f471]"
              >
                <FolderHeart size={16} />
                My Items
              </Link>
              <Link
                onClick={() => setOpen(false)}
                href="/profile#credits"
                className="flex items-center gap-3 rounded p-3 text-sm font-bold hover:bg-[#d0f471]"
              >
                <Coins size={16} />
                Credits left today{credits !== null ? ` · ${credits}` : ""}
              </Link>
              <button
                onClick={logout}
                className="flex w-full items-center gap-3 rounded p-3 text-sm font-bold text-red-700 hover:bg-red-50"
              >
                <LogOut size={16} />
                Sign out
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/login"
            className="rounded-md border-2 border-[#0b0f0d] bg-white px-3 py-2 text-xs font-extrabold shadow-[2px_2px_0_#0b0f0d]"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-3 py-2 text-xs font-black shadow-[2px_2px_0_#0b0f0d]"
          >
            Sign up
          </Link>
        </div>
      )}
    </div>
  );
}
