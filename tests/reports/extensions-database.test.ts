import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createSnapshot } from "../../src/domain/reports/snapshot";
import { reportSlug } from "../../src/server/reports/service";
import { publishInput } from "./fixture";

let db: PGlite;
const alpha = "a".repeat(64);
const beta = "b".repeat(64);
const original = createSnapshot(publishInput());
const initial = { ...original, catalogVersion: "usd-2026-12-15.2", savings: "1" };

beforeAll(async () => {
  db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  const directory = new URL("../../supabase/migrations/", import.meta.url);
  for (const file of (await readdir(directory)).filter(path => path.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(file, directory), "utf8"));
  }
}, 45_000);
afterAll(async () => { await db?.close(); });

async function value<T>(sql: string, args: unknown[] = []) {
  return (await db.query<{ value: T }>("select (" + sql + ") as value", args)).rows[0].value;
}

it("shares the existing spend ledger, consumes two requests, and does not release an ambiguous pair", async () => {
  const id = randomUUID();
  expect(await value("public.reserve_model_comparison($1,$2,850000,60,5)", [id, alpha])).toBe("reserved");
  expect(await value("public.reserve_llm_intake($1,$2,200000,1000000,60,5)", [randomUUID(), beta])).toBe("budget_exhausted");
  expect(await value("public.settle_llm_intake($1,null)", [id])).toBe(true);
  expect(await value("select to_jsonb(d) from public.llm_budget_days d")).toMatchObject({ reserved_microusd: 850000, request_count: 2 });
  expect(await value("select state from public.llm_reservations where id=$1", [id])).toBe("unknown");
  expect(await value("public.reserve_model_comparison($1,$2,1000,60,5)", [randomUUID(), alpha])).toBe("rate_limit");
});

it("bounds transcription separately and preserves the shared cap, UTC quota, and unknown holds", async () => {
  const reserve = (subject: string, maximum = 334, id = randomUUID()) =>
    value("public.reserve_transcription($1,$2,$3,100,30)", [id, subject, maximum]);
  const id = randomUUID();
  expect(await reserve(beta, 335)).toBe("budget_exhausted");
  expect(await reserve(beta, 334, id)).toBe("reserved");
  expect(await value("public.settle_llm_intake($1,null)", [id])).toBe(true);
  expect(await value("select state from public.llm_reservations where id=$1", [id])).toBe("unknown");
  expect(await reserve(beta)).toBe("reserved");
  expect(await reserve(beta)).toBe("reserved");
  expect(await reserve(beta)).toBe("rate_limit");
  for (let i = 0; i < 22; i++) expect(await reserve(i.toString(16).padStart(64, "0"))).toBe("reserved");
  expect(await reserve("c".repeat(64))).toBe("rate_limit");
  expect(await value("select request_count from public.transcription_rate_days where subject='global'")).toBe(25);
  expect(await value("select reserved_microusd from public.llm_budget_days")).toBe(850_000 + 25 * 334);
  await db.exec("set role anon");
  await expect(db.exec("select public.reserve_transcription(gen_random_uuid(),'invalid',334,100,30)")).rejects.toThrow("permission denied");
  await db.exec("reset role");
});

it("requires confirmation, deduplicates claimed catalog notifications, and preserves both snapshots", async () => {
  const slug = reportSlug();
  const changed = reportSlug();
  await value("public.publish_report($1,$2,$3,$4,$5)", [randomUUID(), alpha, slug, initial, alpha]);
  const enrollment = await value<{ id: string; status: string }>("public.start_price_subscription($1,$2,$3,$4)", [slug, "fixture@example.org", alpha, beta]);
  expect(enrollment.status).toBe("send");
  expect(await value("public.start_price_subscription($1,$2,$3,$4)", [slug, "fixture@example.org", alpha, beta])).toEqual({ status: "recorded" });
  expect(await value("public.list_price_subscriptions($1,null)", [original.catalogVersion])).toEqual([]);
  expect(await value("public.manage_price_subscription($1,true)", [enrollment.id])).toEqual({ sample: false });
  expect(await value("public.list_price_subscriptions($1,null)", [original.catalogVersion])).toHaveLength(1);
  const claim = () => value("public.claim_price_notification($1,$2,$3,$4,$5,true)",
    [enrollment.id, original.catalogVersion, initial.catalogVersion, changed, original]);
  expect(await claim()).toMatchObject({ status: "send" });
  expect(await claim()).toEqual({ status: "skip" });
  expect(await value("public.read_public_report($1)", [slug])).toMatchObject({ snapshot: initial });
  expect(await value("public.read_public_report($1)", [changed])).toMatchObject({ snapshot: original });
  expect(await value("public.manage_price_subscription($1,false)", [enrollment.id])).toEqual({ sample: false });
  expect(await value("public.manage_price_subscription($1,true)", [enrollment.id])).toBeNull();
});

it("stores only bounded cohorts and approved events and blocks public and direct table access", async () => {
  expect(await value("public.record_product_event($1,'private prompt','unclassified')", [alpha])).toBe(false);
  expect(await value("public.record_product_event($1,'report_generated','sample')", [alpha])).toBe(true);
  expect(await value("public.read_product_totals()")).toEqual([{ cohort: "sample", event: "report_generated", total: 1, day: expect.any(String) }]);
  await db.exec("set role anon;");
  await expect(db.exec("select public.read_product_totals()")).rejects.toThrow("permission denied");
  await db.exec("set role service_role;");
  await expect(db.exec("select * from public.price_subscriptions")).rejects.toThrow("permission denied");
  await db.exec("reset role;");
});
