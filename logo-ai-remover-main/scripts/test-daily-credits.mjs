import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const sqlPath = fileURLToPath(new URL("../supabase/daily-credits.sql", import.meta.url));
const oldSql = new URL(
  "../supabase/migrations/202612010001_daily_free_removals.sql",
  import.meta.url,
);
const db = new PGlite();
let checks = 0;
function assert(condition, message) {
  if (!condition) throw new Error(`FAILED: ${message}`);
  checks += 1;
}
async function rpc(name, args) {
  const result = await db.query(
    `select public.${name}(${Object.keys(args)
      .map((key) => `\$${Object.keys(args).indexOf(key) + 1}`)
      .join(",")}) as value`,
    Object.values(args),
  );
  return result.rows[0].value;
}

try {
  await db.exec("create role anon; create role authenticated; create role service_role;");
  await db.exec(await readFile(oldSql, "utf8"));
  await db.exec(await readFile(sqlPath, "utf8"));

  const userA = "10000000-0000-4000-8000-000000000001";
  const userB = "10000000-0000-4000-8000-000000000002";
  const [sessionA, sessionAgain, sessionB] = await Promise.all([
    rpc("bellix_resolve_anonymous_session", {
      p_ip_hash: "a".repeat(64),
      p_proposed_user_id: userA,
    }),
    rpc("bellix_resolve_anonymous_session", {
      p_ip_hash: "a".repeat(64),
      p_proposed_user_id: userB,
    }),
    rpc("bellix_resolve_anonymous_session", {
      p_ip_hash: "b".repeat(64),
      p_proposed_user_id: userB,
    }),
  ]);
  assert(sessionA === sessionAgain, "repeated anonymous sessions keep the server-mapped ID");
  assert(sessionA !== sessionB, "separate anonymous identities remain independent");

  const background = "background-remover";
  const image = "image-watermark";
  const video = "video-processing";
  const status = (user, feature) => rpc("bellix_daily_credit_status", { user, feature });
  const reserve = (user, feature, id) => rpc("bellix_reserve_daily_credit", { user, feature, id });
  const settle = (id, success, cancelled = false) =>
    rpc("bellix_settle_daily_credit", { id, success, cancelled });
  const ids = Array.from(
    { length: 20 },
    (_, i) => `20000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
  );

  assert((await status(userA, background)).total_remaining === 4, "shared pool starts at four");
  assert((await status(userA, background)).remaining === 3, "background cap is three");
  assert((await status(userA, image)).remaining === 3, "image cap is three");
  assert((await status(userA, video)).remaining === 2, "video cap is two");

  await reserve(userA, background, ids[0]);
  await settle(ids[0], false);
  assert((await status(userA, background)).total_remaining === 4, "failure returns shared credit");
  await reserve(userA, video, ids[1]);
  await settle(ids[1], true, true);
  assert((await status(userA, video)).remaining === 2, "cancellation consumes no credit");

  for (const id of ids.slice(2, 5)) {
    assert((await reserve(userA, background, id)).allowed, "accepts up to three background jobs");
    await settle(id, true);
  }
  await settle(ids[4], true);
  assert((await status(userA, background)).used === 3, "duplicate settlement charges once");
  assert(
    (await reserve(userA, image, ids[4])).reason === "duplicate_request",
    "duplicate requests cannot switch tools",
  );
  assert(
    (await reserve(userA, background, ids[5])).reason === "tool_limit",
    "blocks fourth background job",
  );
  assert(
    (await reserve(userA, image, ids[6])).allowed,
    "remaining credit can be used for an image",
  );
  assert(
    (await reserve(userA, video, ids[7])).reason === "shared_limit",
    "blocks a fifth mixed job while last credit is reserved",
  );
  await settle(ids[6], true);
  assert((await status(userA, image)).total_remaining === 0, "shared total charged across tools");

  const userC = "10000000-0000-4000-8000-000000000003";
  for (const id of ids.slice(14, 17)) {
    assert((await reserve(userC, image, id)).allowed, "accepts up to three image jobs");
    await settle(id, true);
  }
  assert((await reserve(userC, image, ids[17])).reason === "tool_limit", "blocks fourth image job");

  assert(
    (await status(userB, background)).total_remaining === 4,
    "another user has separate credits",
  );
  await db.query(
    "insert into public.bellix_daily_removal_usage(user_id,usage_day,used) values ($1, (clock_timestamp() at time zone 'Asia/Kolkata')::date - 1, 99)",
    [userB],
  );
  assert((await status(userB, background)).remaining === 3, "prior IST day is excluded");

  const attempts = await Promise.all(
    [video, video, video, image, background, image].map((feature, index) =>
      reserve(userB, feature, ids[8 + index]),
    ),
  );
  assert(
    attempts.filter((result) => result.allowed).length === 4,
    "mixed reservations cannot exceed shared total",
  );
  assert(
    attempts.slice(0, 3).filter((result) => result.allowed).length === 2,
    "video reservations cannot exceed video cap",
  );

  await db.query("update public.bellix_admin_settings set total_daily_limit=6 where id=1");
  await db.exec(await readFile(sqlPath, "utf8"));
  assert((await status(userB, video)).total_limit === 6, "SQL reruns preserve admin edits");
  const expired = ids[18];
  await reserve(userB, image, expired);
  await db.query(
    "update public.bellix_daily_credit_reservations set created_at = now() - interval '16 minutes' where request_id = $1",
    [expired],
  );
  assert(
    (await settle(expired, true)).status === "failed",
    "expired reservations cannot use recycled credits",
  );
  const privileges = await db.query(`select
    has_function_privilege('anon', 'public.bellix_reserve_daily_credit(uuid,text,uuid)', 'execute') as anon_reserve,
    has_function_privilege('authenticated', 'public.bellix_settle_daily_credit(uuid,boolean,boolean)', 'execute') as user_settle,
    has_function_privilege('service_role', 'public.bellix_reserve_daily_credit(uuid,text,uuid)', 'execute') as service_reserve`);
  const roles = privileges.rows[0];
  assert(
    !roles.anon_reserve && !roles.user_settle && roles.service_reserve,
    "only trusted server role can reserve or settle",
  );

  process.stdout.write(`PASS: ${checks} daily-credit database checks (PGlite local simulation).\n`);
} finally {
  await db.close();
}
