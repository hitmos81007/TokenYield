import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { createSnapshot } from "../../src/domain/reports/snapshot";
import { reportSlug } from "../../src/server/reports/service";
import { publishInput } from "./fixture";

const paths = ["202612150001_intake_budget_tables", "202612150002_intake_budget_rpc", "202612150003_report_tables", "202612150004_report_rpc"];
let db: PGlite;
const hash = "a".repeat(64);
const ip = "b".repeat(64);
const recipient = "c".repeat(64);
const actualSnapshot = createSnapshot(publishInput());

beforeAll(async () => {
  db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  for (const path of paths) await db.exec(await readFile(new URL(`../../supabase/migrations/${path}.sql`, import.meta.url), "utf8"));
}, 45_000);
beforeEach(async () => { await db.exec("reset role; truncate public.reports, public.leads, public.email_deliveries, public.conversion_rate_windows;"); });
afterAll(async () => { await db?.close(); });

async function publish({ key = randomUUID(), digest = hash, slug = reportSlug(), savings = actualSnapshot.savings, subject = ip } = {}) {
  return (await db.query<{ value: { status: string; slug?: string } }>("select public.publish_report($1,$2,$3,$4,$5) as value",
    [key, digest, slug, JSON.stringify({ ...actualSnapshot, savings }), subject])).rows[0].value;
}

async function lead(slug: string, { key = randomUUID(), digest = hash, email = "test@example.org", intent = "report_email", subject = ip, target = recipient } = {}) {
  return (await db.query<{ value: { status: string; deliveryId?: string; state?: string } }>(
    "select public.create_report_lead($1,$2,$3,$4,'Private company','Private role','100-999',$5,$6,$7,$8) as value",
    [key, digest, slug, email, intent, subject, target, intent === "report_email"])).rows[0].value;
}

async function read(slug: string) {
  return (await db.query<{ value: { snapshot: typeof actualSnapshot } | null }>("select public.read_public_report($1) as value", [slug])).rows[0].value;
}

it("publishes exactly once, rejects idempotency conflicts and stores the sanitized immutable snapshot", async () => {
  const key = randomUUID();
  const slug = reportSlug();
  expect(await publish({ key, slug })).toMatchObject({ status: "ok", slug });
  expect(await publish({ key })).toMatchObject({ status: "ok", slug });
  expect(await publish({ key, digest: "d".repeat(64) })).toEqual({ status: "conflict" });
  expect((await read(slug))?.snapshot).toEqual(actualSnapshot);
  await expect(db.exec("update public.reports set snapshot = snapshot || '{\"annual\":\"0\"}';")).rejects.toThrow("immutable");
  await db.exec("update public.reports set revoked_at = now();");
  expect(await read(slug)).toBeNull();
  expect(await read(reportSlug())).toBeNull();
  expect(await publish({ key })).toEqual({ status: "conflict" });
  await expect(db.exec("update public.reports set revoked_at = null;")).rejects.toThrow("immutable");
});

it("atomically caps the 21st publication from one subject and allows an independent subject", async () => {
  const results = await Promise.all(Array.from({ length: 21 }, () => publish()));
  expect(results.filter(result => result.status === "ok")).toHaveLength(20);
  expect(results.filter(result => result.status === "limited")).toHaveLength(1);
  expect(await publish({ subject: "d".repeat(64) })).toMatchObject({ status: "ok" });
});

it("creates one durable delivery, makes settlement idempotent, and keeps contact data out of reads", async () => {
  const { slug } = await publish();
  const key = randomUUID();
  const [first, second] = await Promise.all([lead(slug!, { key }), lead(slug!, { key })]);
  expect([first.status, second.status].sort()).toEqual(["recorded", "send"]);
  const delivery = first.deliveryId ?? second.deliveryId;
  const finish = (state: string, message: string | null) => db.query<{ ok: boolean }>("select public.finish_report_delivery($1,$2,$3) as ok", [delivery, state, message]);
  expect((await finish("accepted", "provider-id")).rows[0].ok).toBe(true);
  expect((await finish("accepted", "provider-id")).rows[0].ok).toBe(true);
  expect((await finish("delivered", "provider-id")).rows[0].ok).toBe(false);
  expect(await lead(slug!, { key })).toEqual({ status: "recorded", state: "accepted" });
  expect(await lead(slug!, { key, digest: "d".repeat(64) })).toEqual({ status: "conflict" });
  expect(await lead(slug!)).toEqual({ status: "duplicate" });
  expect(JSON.stringify(await read(slug!))).not.toMatch(/Private company|test@example|provider-id/i);
});

it("limits 3 lead submissions per IP and 2 daily emails per recipient across reports", async () => {
  const slugs = await Promise.all(Array.from({ length: 5 }, async () => (await publish({ savings: "1" })).slug!));
  const submissions = await Promise.all(slugs.slice(0, 4).map(slug => lead(slug, { intent: "price_drop_interest" })));
  expect(submissions.filter(result => result.status === "recorded")).toHaveLength(3);
  expect(submissions.filter(result => result.status === "limited")).toHaveLength(1);
  const emailAttempts = await Promise.all(slugs.slice(0, 3).map((slug, i) => lead(slug, { subject: String(i).repeat(64) })));
  expect(emailAttempts.filter(result => result.status === "send")).toHaveLength(2);
  expect(emailAttempts.filter(result => result.status === "limited")).toHaveLength(1);
});

it("keeps the global email quota at 25 claims even with different recipients and IPs", async () => {
  const { slug } = await publish();
  const outcomes = await Promise.all(Array.from({ length: 26 }, (_, index) => {
    const subject = index.toString(16).padStart(64, "0");
    return lead(slug!, { email: `test-${index}@example.org`, subject, target: subject });
  }));
  expect(outcomes.filter(result => result.status === "send")).toHaveLength(25);
  expect(outcomes.filter(result => result.status === "limited")).toHaveLength(1);
});

it("classifies conversion thresholds from the stored public-rate amount", async () => {
  for (const [savings, intent, status] of [["49.99", "price_drop_interest", "recorded"], ["50", "price_drop_interest", "invalid"],
    ["1000", "call_interest", "invalid"], ["1000.01", "call_interest", "recorded"]]) {
    const { slug } = await publish({ savings });
    expect(await lead(slug!, { intent })).toMatchObject({ status });
  }
});

it("denies direct access and limits RPC execution to the service role", async () => {
  const { slug } = await publish();
  for (const role of ["anon", "authenticated", "service_role"]) {
    await db.exec(`set role ${role}`);
    try {
      for (const table of ["reports", "leads", "email_deliveries", "conversion_rate_windows"]) {
        await expect(db.exec(`select * from public.${table}`)).rejects.toThrow("permission denied");
      }
      if (role === "service_role") expect((await read(slug!))?.snapshot).toEqual(actualSnapshot);
      else await expect(read(slug!)).rejects.toThrow("permission denied");
    } finally { await db.exec("reset role"); }
  }
});
