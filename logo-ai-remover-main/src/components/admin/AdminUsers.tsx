"use client";
import { useCallback, useEffect, useState } from "react";
import { Download, Search, Users, UserPlus, X, Shield, Mail, Clock3 } from "lucide-react";
type User = {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  country_code: string | null;
  status: string;
  avatar_url: string | null;
  created_at: string;
  last_login_at: string | null;
  login_count: number;
  credits_used_today?: number;
};
type Details = {
  profile: User;
  activity: { id: number; event: string; country_code: string | null; created_at: string }[];
  itemCount: number;
};
type UserStats = {
  total: number;
  newToday: number;
  india: number;
  international: number;
  activeToday: number;
};
type TeamMember = {
  id: string;
  email: string;
  user_id: string | null;
  role: string;
  status: string;
};
type NotificationSettings = { signup_alerts: boolean; login_alerts: boolean; item_alerts: boolean };
const roles = ["owner", "admin", "editor", "viewer"];
const card = "rounded-xl border-2 border-[#0b0f0d] bg-white p-5 shadow-[4px_4px_0_#0b0f0d]";
const button =
  "inline-flex items-center justify-center gap-2 rounded-md border-2 border-[#0b0f0d] bg-[#d0f471] px-3 py-2 text-xs font-black shadow-[2px_2px_0_#0b0f0d] disabled:opacity-50";
async function api(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function date(value: string | null) {
  return value
    ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "—";
}
function flag(code: string | null) {
  return code && /^[A-Z]{2}$/u.test(code)
    ? String.fromCodePoint(...[...code].map((c) => c.charCodeAt(0) + 127397))
    : "🌐";
}
function countryName(code: string | null) {
  if (!code || !/^[A-Z]{2}$/u.test(code)) return "Unknown country";
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code;
}
export function AdminUsers() {
  const [tab, setTab] = useState<"users" | "team">("users");
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats>({
    total: 0,
    newToday: 0,
    india: 0,
    international: 0,
    activeToday: 0,
  });
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("created_at");
  const [role, setRole] = useState("viewer");
  const [detail, setDetail] = useState<Details | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [settings, setSettings] = useState<NotificationSettings>({
    signup_alerts: true,
    login_alerts: true,
    item_alerts: true,
  });
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("viewer");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const loadUsers = useCallback(async () => {
    const d = await api(
      `/api/admin/users?page=${page}&size=20&filter=${filter}&sort=${sort}&search=${encodeURIComponent(search)}`,
    );
    setUsers(d.users);
    setCount(d.count);
    setStats(d.stats);
    setRole(d.role);
  }, [page, filter, sort, search]);
  const loadTeam = useCallback(async () => {
    const d = await api("/api/admin/team");
    setTeam((d.members || []) as TeamMember[]);
    setSettings((current) => (d.settings as NotificationSettings | null) || current);
    setRole(d.role);
  }, []);
  useEffect(() => {
    setError("");
    const load = tab === "users" ? loadUsers : loadTeam;
    void load().catch((e) => setError(e.message));
  }, [tab, loadUsers, loadTeam]);
  async function perform(action: string, userId: string, values: Record<string, unknown> = {}) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({ action, userId, ...values }),
      });
      setNotice("User updated.");
      await loadUsers();
      if (detail) {
        const d = await api(`/api/admin/user-detail?id=${detail.profile.id}`);
        setDetail(d);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function teamMutation(method: string, url = "/api/admin/team", body?: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(url, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      setNotice("Team changes saved.");
      await loadTeam();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function openDetail(user: User) {
    try {
      setDetail(await api(`/api/admin/user-detail?id=${user.id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function exportCsv() {
    setBusy(true);
    try {
      const d = await api(
        `/api/admin/users?page=1&size=1000&filter=${filter}&sort=${sort}&search=${encodeURIComponent(search)}`,
      );
      const cols: (keyof User)[] = [
        "name",
        "email",
        "phone",
        "country_code",
        "created_at",
        "last_login_at",
        "login_count",
        "status",
      ];
      const rows = [
        cols.join(","),
        ...(d.users as User[]).map((u) =>
          cols.map((k) => `"${String(u[k] ?? "").replace(/"/gu, '""')}"`).join(","),
        ),
      ];
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
      a.download = "bellix-users.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const statsCards = [
    ["Total users", stats.total ?? 0],
    ["New today", stats.newToday ?? 0],
    ["India / International", `${stats.india ?? 0} / ${stats.international ?? 0}`],
    ["Active today", stats.activeToday ?? 0],
  ];
  return (
    <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-8">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[.18em]">
            Bellix control room · {role}
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">People & team</h1>
          <p className="mt-2 text-sm text-[#596158]">
            Account activity, access, and notification controls.
          </p>
        </div>
        <a href="/admin" className="text-sm font-extrabold underline">
          Back to admin overview
        </a>
      </header>
      {tab === "users" && (
        <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {statsCards.map(([label, value]) => (
            <div key={String(label)} className={`${card} !p-4`}>
              <p className="text-xs font-bold uppercase tracking-wider text-[#67736a]">{label}</p>
              <p className="mt-2 text-2xl font-black">{value}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mb-5 flex gap-2">
        <button
          onClick={() => setTab("users")}
          className={`${button} ${tab === "users" ? "bg-[#d0f471]" : "bg-white"}`}
        >
          <Users size={15} />
          Users
        </button>
        <button
          onClick={() => setTab("team")}
          className={`${button} ${tab === "team" ? "bg-[#d0f471]" : "bg-white"}`}
        >
          <Shield size={15} />
          Team & settings
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border-2 border-red-700 bg-red-50 p-3 text-sm font-bold text-red-800"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-lg border-2 border-green-800 bg-green-50 p-3 text-sm font-bold text-green-900"
        >
          {notice}
        </p>
      )}
      {tab === "users" ? (
        <section className={card}>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name or email"
                className="h-10 w-full rounded border-2 border-[#0b0f0d] pl-9 pr-3 text-sm"
              />
            </label>
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded border-2 border-[#0b0f0d] px-3 text-sm font-bold"
            >
              <option value="all">All users</option>
              <option value="india">India</option>
              <option value="international">International</option>
              <option value="blocked">Blocked</option>
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-10 rounded border-2 border-[#0b0f0d] px-3 text-sm font-bold"
            >
              <option value="created_at">Newest signup</option>
              <option value="name">Name</option>
              <option value="email">Email</option>
              <option value="last_login_at">Last login</option>
              <option value="login_count">Login count</option>
            </select>
            <button className={button} onClick={() => void exportCsv()} disabled={busy}>
              <Download size={15} />
              CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-y-2 border-[#0b0f0d] bg-[#f4f5ec]">
                  {[
                    "User",
                    "Phone",
                    "Country",
                    "Signup",
                    "Last login",
                    "Logins",
                    "Credits used today",
                    "Status",
                  ].map((h) => (
                    <th key={h} className="px-3 py-3 font-black uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => void openDetail(user)}
                    className="cursor-pointer border-b border-[#d9ded5] hover:bg-[#f7f9f1]"
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt=""
                            className="size-9 rounded-full border border-black object-cover"
                          />
                        ) : (
                          <span className="grid size-9 place-items-center rounded-full border border-black bg-[#d0f471] font-black">
                            {(user.name || user.email || "B")[0].toUpperCase()}
                          </span>
                        )}
                        <span>
                          <b className="block text-sm">{user.name || "Unnamed"}</b>
                          <span className="text-[#687068]">{user.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">{user.phone || "—"}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full border border-black px-2 py-1 font-black ${user.country_code === "IN" ? "bg-[#d0f471]" : "bg-[#ffe680]"}`}
                      >
                        {flag(user.country_code)}{" "}
                        {user.country_code === "IN"
                          ? "India"
                          : `International · ${countryName(user.country_code)}`}
                      </span>
                    </td>
                    <td className="px-3 py-3">{date(user.created_at)}</td>
                    <td className="px-3 py-3">{date(user.last_login_at)}</td>
                    <td className="px-3 py-3 text-center font-black">{user.login_count || 0}</td>
                    <td className="px-3 py-3 text-center font-bold">
                      {user.credits_used_today ?? 0}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2 py-1 font-black ${user.status === "blocked" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}
                      >
                        {user.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!users.length && (
              <p className="py-10 text-center text-sm font-bold text-[#687068]">
                No users match these filters.
              </p>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span>{count} accounts</span>
            <div className="flex gap-2">
              <button className={button} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span className="px-2 py-2 font-bold">
                {page} / {Math.max(1, Math.ceil(count / 20))}
              </span>
              <button
                className={button}
                disabled={page >= Math.ceil(count / 20)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
          <div className={card}>
            <h2 className="text-xl font-black">Team access</h2>
            <p className="mt-1 text-sm text-[#596158]">
              Invited emails get their assigned role when they sign in with Google.
            </p>
            <form
              className="mt-5 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void teamMutation("POST", "/api/admin/team", { email, role: inviteRole }).then(() =>
                  setEmail(""),
                );
              }}
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-10 min-w-[180px] flex-1 rounded border-2 border-[#0b0f0d] px-3 text-sm"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="h-10 rounded border-2 border-[#0b0f0d] px-2 text-sm"
              >
                {roles.slice(1).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <button className={button} disabled={busy}>
                <UserPlus size={15} />
                Add member
              </button>
            </form>
            <div className="mt-5 divide-y divide-[#d9ded5]">
              {team.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-bold">{m.email}</p>
                    <p className="text-xs text-[#687068]">
                      {m.status} · {m.user_id ? "Signed in" : "Awaiting Google sign-in"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-black bg-[#ffe680] px-2 py-1 text-[10px] font-black uppercase">
                      {m.role}
                    </span>
                    {m.role !== "owner" && (
                      <>
                        <select
                          aria-label={`Role for ${m.email}`}
                          value={m.role}
                          disabled={role !== "owner" && role !== "admin"}
                          onChange={(e) =>
                            void teamMutation("PATCH", "/api/admin/team", {
                              id: m.id,
                              role: e.target.value,
                            })
                          }
                          className="h-8 rounded border border-black px-2 text-xs"
                        >
                          {roles.slice(1).map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                        <button
                          onClick={() =>
                            void teamMutation("POST", "/api/admin/team", {
                              action: "resend",
                              id: m.id,
                            })
                          }
                          className="rounded border border-black bg-white p-2"
                          title="Resend invite"
                        >
                          <Mail size={14} />
                        </button>
                        <button
                          onClick={() => void teamMutation("DELETE", `/api/admin/team?id=${m.id}`)}
                          className="rounded border border-black bg-white px-2 py-1 text-xs font-bold"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className={card}>
            <h2 className="text-xl font-black">Owner email alerts</h2>
            <p className="mt-1 text-sm text-[#596158]">
              Choose which account events email the owner.
            </p>
            <div className="mt-5 space-y-3">
              {[
                ["signup_alerts", "New signups"],
                ["login_alerts", "Logins (max once per user each hour)"],
                ["item_alerts", "New items"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 rounded border-2 border-[#0b0f0d] p-3 text-sm font-bold"
                >
                  {label}
                  <input
                    type="checkbox"
                    checked={!!settings[key]}
                    disabled={role !== "owner" && role !== "admin"}
                    onChange={(e) => {
                      const next = { ...settings, [key]: e.target.checked };
                      setSettings(next);
                      void teamMutation("PATCH", "/api/admin/team", {
                        action: "settings",
                        ...next,
                      });
                    }}
                    className="size-5 accent-[#0b0f0d]"
                  />
                </label>
              ))}
            </div>
            <div className="mt-6 rounded border-2 border-dashed border-[#9ba79d] p-4 text-xs leading-relaxed text-[#596158]">
              Roles: viewer reads data; editor can grant and reset credits; admin manages users and
              team; owner has full control and cannot be removed.
            </div>
          </div>
        </section>
      )}
      {detail && (
        <div
          className="fixed inset-0 z-[90] flex justify-end bg-black/35"
          onClick={() => setDetail(null)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-xl overflow-y-auto border-l-[3px] border-[#0b0f0d] bg-[#f7f5ee] p-5 shadow-[-6px_0_0_#0b0f0d] sm:p-7"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {detail.profile.avatar_url ? (
                  <img
                    src={detail.profile.avatar_url}
                    alt=""
                    className="size-12 rounded-full border-2 border-black object-cover"
                  />
                ) : (
                  <span className="grid size-12 place-items-center rounded-full border-2 border-black bg-[#d0f471] text-xl font-black">
                    {(detail.profile.name || detail.profile.email)[0]}
                  </span>
                )}
                <div>
                  <h2 className="text-xl font-black">{detail.profile.name || "Unnamed user"}</h2>
                  <p className="text-sm">{detail.profile.email}</p>
                </div>
              </div>
              <button onClick={() => setDetail(null)} aria-label="Close details">
                <X />
              </button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2 text-xs">
              {[
                ["Phone", detail.profile.phone || "—"],
                ["Country", detail.profile.country_code || "Unknown"],
                ["Signed up", date(detail.profile.created_at)],
                ["Last login", date(detail.profile.last_login_at)],
                ["Login count", detail.profile.login_count],
                ["Items", detail.itemCount],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded border-2 border-black bg-white p-3">
                  <p className="text-[#687068]">{k}</p>
                  <p className="mt-1 break-words font-black">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                className={button}
                disabled={busy || role === "viewer"}
                onClick={() =>
                  void perform(
                    detail.profile.status === "blocked" ? "unblock" : "block",
                    detail.profile.id,
                  )
                }
              >
                {detail.profile.status === "blocked" ? "Unblock user" : "Block user"}
              </button>
              <button
                className={button}
                disabled={busy || role === "viewer"}
                onClick={() => {
                  const units = Number(prompt("Bonus credits to grant", "1"));
                  if (units > 0)
                    void perform("grant", detail.profile.id, {
                      units,
                      days: 30,
                      tool: "background-remover",
                    });
                }}
              >
                Grant bonus credits
              </button>
              <button
                className={button}
                disabled={busy || role === "viewer"}
                onClick={() => void perform("reset", detail.profile.id)}
              >
                Reset today’s credits
              </button>
            </div>
            <h3 className="mt-7 flex items-center gap-2 font-black">
              <Clock3 size={17} />
              Recent activity
            </h3>
            <div className="mt-3 divide-y-2 divide-dashed divide-[#b8c1b8] rounded border-2 border-black bg-white px-3">
              {detail.activity.map((a) => (
                <div key={a.id} className="py-3">
                  <p className="font-bold">
                    {a.event.replaceAll("_", " ")} {a.country_code ? `· ${a.country_code}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-[#687068]">{date(a.created_at)}</p>
                </div>
              ))}
              {!detail.activity.length && (
                <p className="py-4 text-sm text-[#687068]">No activity recorded.</p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
