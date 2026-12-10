type EventName = "signup" | "login" | "item";
export async function notifyAdmin(
  event: EventName,
  payload: {
    name?: string;
    email?: string;
    countryCode?: string;
    avatar?: string;
    itemName?: string;
  },
) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  const from = process.env.NOTIFY_FROM;
  if (!apiKey || !to || !from) return;
  const region =
    payload.countryCode?.toUpperCase() === "IN"
      ? "India"
      : `International${payload.countryCode ? ` · ${payload.countryCode.toUpperCase()}` : ""}`;
  const title =
    event === "signup"
      ? "New Bellix signup"
      : event === "login"
        ? "Bellix login"
        : "New item created";
  const details = [payload.name, payload.email, region, payload.itemName]
    .filter(Boolean)
    .map((value) => `<p style="margin:8px 0;color:#22352c">${escapeHtml(value!)}</p>`)
    .join("");
  const image = payload.avatar
    ? `<img src="${escapeHtml(payload.avatar)}" alt="" width="48" height="48" style="border-radius:50%;object-fit:cover">`
    : "";
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        subject: title,
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:2px solid #101812;border-radius:14px;background:#f8f7f0"><div style="display:flex;align-items:center;gap:14px">${image}<h1 style="font-size:22px;margin:0">${title}</h1></div><div style="margin-top:20px">${details}</div><small>${new Date().toISOString()}</small></div>`,
      }),
    });
  } catch (error) {
    console.error(
      "Admin notification failed",
      error instanceof Error ? error.message : "unknown error",
    );
  }
}
function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/gu,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
  );
}
