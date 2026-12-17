// Runs the marketing migration in an in-memory Postgres (PGlite) and checks its guarantees.
// Usage: node scripts/test-marketing.mjs
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const migration = fileURLToPath(
  new URL("../supabase/migrations/202612170001_marketing.sql", import.meta.url),
);
const db = new PGlite();
let checks = 0;
function assert(condition, message) {
  if (!condition) throw new Error(`FAILED: ${message}`);
  checks += 1;
}
const one = async (sql, params = []) => (await db.query(sql, params)).rows[0];
const hash = (c) => c.repeat(64);

async function expectError(sql, params, message) {
  try {
    await db.query(sql, params);
  } catch {
    checks += 1;
    return;
  }
  throw new Error(`FAILED: ${message}`);
}

try {
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  const sql = await readFile(migration, "utf8");
  await db.exec(sql);
  await db.exec(sql); // must be re-runnable
  assert(true, "migration runs twice");

  // --- Validation constraints
  await expectError(
    "insert into bellix.marketing_subscribers (email) values ('Upper@Example.com')",
    [],
    "mixed-case email rejected",
  );
  await expectError(
    "insert into bellix.marketing_subscribers (phone_number) values ('98765')",
    [],
    "non-E.164 phone rejected",
  );
  await expectError(
    "insert into bellix.marketing_subscribers (email, subscription_channels) values ('a@b.co', '{fax}')",
    [],
    "unknown channel rejected",
  );

  // --- Subscribers: A (India, confirmed email), B (US, pending), C (UK, confirmed, unsubscribed later)
  const mk = async (email, country, tz, status) =>
    (
      await one(
        `insert into bellix.marketing_subscribers (email, country, timezone, consent_status, subscription_channels)
         values ($1, $2, $3, $4, '{email}') returning id`,
        [email, country, tz, status],
      )
    ).id;
  const a = await mk("a@example.com", "IN", "Asia/Kolkata", "confirmed");
  const b = await mk("b@example.com", "US", "America/New_York", "pending");
  const c = await mk("c@example.com", "GB", "Not/AZone", "confirmed");
  await expectError(
    "insert into bellix.marketing_subscribers (email) values ('a@example.com')",
    [],
    "duplicate email rejected",
  );
  for (const [id, status] of [
    [a, "confirmed"],
    [b, "pending"],
    [c, "confirmed"],
  ]) {
    await db.query("insert into bellix.email_subscribers (subscriber_id, status) values ($1, $2)", [
      id,
      status,
    ]);
  }

  // --- Campaign must be approved before it can send
  await expectError(
    "insert into bellix.marketing_campaigns (name, channel, status) values ('x', 'email', 'approved')",
    [],
    "approved campaign needs approved_at and starts_at",
  );
  const camp = async (name) =>
    (
      await one(
        `insert into bellix.marketing_campaigns (name, channel, status, approved_at, starts_at, send_window_start, send_window_end)
         values ($1, 'email', 'approved', now(), now() - interval '1 minute', 0, 24) returning id`,
        [name],
      )
    ).id;
  const draft = (
    await one(
      "insert into bellix.marketing_campaigns (name, channel) values ('draft', 'email') returning id",
    )
  ).id;
  assert(
    (await db.query("select * from bellix.marketing_due_recipients($1)", [draft])).rows.length ===
      0,
    "draft campaign has no recipients",
  );
  assert(
    (await one("select bellix.marketing_claim_delivery($1, $2) as id", [draft, a])).id === null,
    "draft campaign cannot be claimed",
  );

  const week1 = await camp("week 1");
  const due = (
    await db.query("select subscriber_id from bellix.marketing_due_recipients($1)", [week1])
  ).rows.map((r) => r.subscriber_id);
  assert(due.includes(a) && due.includes(c), "confirmed subscribers are due");
  assert(!due.includes(b), "pending subscriber is not due");
  assert(
    (await one("select bellix.marketing_local_hour('Not/AZone') as h")).h ===
      (await one("select extract(hour from now() at time zone 'UTC')::int as h")).h,
    "invalid timezone falls back to UTC",
  );

  // --- Duplicate prevention and weekly cap
  const first = await one("select bellix.marketing_claim_delivery($1, $2) as id", [week1, a]);
  assert(first.id !== null, "first claim succeeds");
  const again = await one("select bellix.marketing_claim_delivery($1, $2) as id", [week1, a]);
  assert(again.id === null, "same campaign cannot be claimed twice");
  const week1b = await camp("second campaign same week");
  const capped = await one("select bellix.marketing_claim_delivery($1, $2) as id", [week1b, a]);
  assert(capped.id === null, "second campaign in 7 days is blocked by weekly limit");
  await db.query("update bellix.campaign_deliveries set status = 'failed' where id = $1", [
    first.id,
  ]);
  const afterFail = await one("select bellix.marketing_claim_delivery($1, $2) as id", [week1b, a]);
  assert(afterFail.id !== null, "a failed delivery does not use up the weekly limit");
  await db.query(
    "update bellix.campaign_deliveries set created_at = now() - interval '8 days' where subscriber_id = $1",
    [a],
  );
  const week2 = await camp("week 2");
  assert(
    (await one("select bellix.marketing_claim_delivery($1, $2) as id", [week2, a])).id !== null,
    "next week the subscriber is eligible again",
  );
  assert(
    (await one("select bellix.marketing_claim_delivery($1, $2) as id", [week2, b])).id === null,
    "pending subscriber can never be claimed",
  );

  // --- Send window: a campaign whose window excludes every hour cannot send
  const closed = (
    await one(
      `insert into bellix.marketing_campaigns (name, channel, status, approved_at, starts_at, send_window_start, send_window_end)
       values ('closed', 'email', 'approved', now(), now(), ((extract(hour from now() at time zone 'Asia/Kolkata')::int + 2) % 22), ((extract(hour from now() at time zone 'Asia/Kolkata')::int + 2) % 22) + 1)
       returning id`,
    )
  ).id;
  assert(
    !(
      await db.query("select subscriber_id from bellix.marketing_due_recipients($1)", [closed])
    ).rows
      .map((r) => r.subscriber_id)
      .includes(a),
    "subscriber outside the local send window is not due",
  );

  // --- Unsubscribe stops delivery
  await db.query(
    "update bellix.email_subscribers set status = 'unsubscribed' where subscriber_id = $1",
    [c],
  );
  const week3 = await camp("week 3");
  assert(
    (await one("select bellix.marketing_claim_delivery($1, $2) as id", [week3, c])).id === null,
    "unsubscribed subscriber cannot be claimed",
  );

  // --- Paused / cancelled campaigns stop
  await db.query("update bellix.marketing_campaigns set status = 'paused' where id = $1", [week3]);
  assert(
    (await db.query("select * from bellix.marketing_due_recipients($1)", [week3])).rows.length ===
      0,
    "paused campaign has no recipients",
  );

  // --- Consent log is append-only, but survives deletion
  await db.query(
    `insert into bellix.marketing_consents (subscriber_id, identifier_hash, channel, action, source)
     values ($1, $2, 'email', 'confirmed', 'test')`,
    [a, hash("a")],
  );
  await expectError(
    "update bellix.marketing_consents set action = 'requested'",
    [],
    "consent rows cannot be edited",
  );
  await db.query("select bellix.marketing_delete_subscriber($1, $2, 'test')", [a, hash("a")]);
  assert(
    (await one("select count(*)::int as n from bellix.marketing_subscribers where id = $1", [a]))
      .n === 0,
    "subscriber erased",
  );
  assert(
    (
      await one(
        "select count(*)::int as n from bellix.campaign_deliveries where subscriber_id = $1",
        [a],
      )
    ).n === 0,
    "erased subscriber deliveries removed",
  );
  assert(
    (
      await one(
        "select count(*)::int as n from bellix.marketing_consents where identifier_hash = $1",
        [hash("a")],
      )
    ).n === 2,
    "hashed consent trail kept after erasure",
  );

  // --- Analytics and retention
  await db.query("select bellix.marketing_refresh_analytics($1)", [week1b]);
  assert(
    (await one("select count(*)::int as n from bellix.campaign_analytics")).n === 1,
    "analytics row written",
  );
  await db.query(
    "update bellix.marketing_subscribers set created_at = now() - interval '31 days' where id = $1",
    [b],
  );
  const purged = await one("select bellix.marketing_purge_expired() as r");
  assert(purged.r.pending_removed === 1, "stale unconfirmed sign-up purged");

  // --- No access for anon or authenticated
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`set role ${role}`);
    await expectError(
      "select * from bellix.marketing_subscribers",
      [],
      `${role} cannot read subscribers`,
    );
    await expectError(
      "select * from bellix.marketing_consents",
      [],
      `${role} cannot read consents`,
    );
    await expectError(
      "select bellix.marketing_claim_delivery(gen_random_uuid(), gen_random_uuid())",
      [],
      `${role} cannot claim deliveries`,
    );
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  assert(
    (await one("select count(*)::int as n from bellix.marketing_subscribers")).n >= 1,
    "service role can read",
  );
  await db.exec("reset role");

  console.log(`marketing migration: ${checks} checks passed`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.close();
}
