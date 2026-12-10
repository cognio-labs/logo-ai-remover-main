"use client";
import { useEffect, useState } from "react";
type UserItem = { id: string; name: string; item_type: string; created_at: string };
export default function MyItemsPage() {
  const [items, setItems] = useState<UserItem[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/items/mine", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setItems((d.items || []) as UserItem[]);
      })
      .catch((e) => setError(e.message || "Could not load your items."));
  }, []);
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <p className="font-mono text-xs font-bold uppercase tracking-widest">Private workspace</p>
      <h1 className="mt-2 text-4xl font-black">My items</h1>
      {error && (
        <p
          role="alert"
          className="mt-6 rounded border-2 border-red-700 bg-red-50 p-4 text-sm font-bold text-red-800"
        >
          {error}
        </p>
      )}
      {!error && !items.length && (
        <div className="mt-8 rounded-xl border-[3px] border-[#0b0f0d] bg-white p-8 shadow-[5px_5px_0_#0b0f0d]">
          <p className="font-bold">Your workspace is ready.</p>
          <p className="mt-1 text-sm text-[#586158]">Items you save will appear here.</p>
        </div>
      )}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-lg border-2 border-[#0b0f0d] bg-white p-5 shadow-[3px_3px_0_#0b0f0d]"
          >
            <p className="font-black">{item.name}</p>
            <p className="mt-2 text-xs text-[#687068]">
              {item.item_type} · {new Date(item.created_at).toLocaleDateString()}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
