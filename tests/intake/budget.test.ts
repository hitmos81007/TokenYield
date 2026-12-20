import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const migrations = await Promise.all([
  readFile(new URL("../../supabase/migrations/202612150001_intake_budget_tables.sql", import.meta.url), "utf8"),
  readFile(new URL("../../supabase/migrations/202612150002_intake_budget_rpc.sql", import.meta.url), "utf8"),
]);
let db: PGlite;
const subject = "a".repeat(64);

beforeAll(async () => {
  db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;");
  for (const migration of migrations) await db.exec(migration);
}, 45_000);
beforeEach(async () => {
  await db.exec("truncate public.llm_reservations, public.llm_budget_days, public.rate_windows;");
});
afterAll(async () => { await db?.close(); });

async function reserve(id = randomUUID(), key = subject, max = 400, cap = 1000, requests = 20, ip = 5) {
  const { rows } = await db.query<{ decision: string }>(
    "select public.reserve_llm_intake($1,$2,$3,$4,$5,$6) as decision", [id, key, max, cap, requests, ip],
  );
  return rows[0].decision;
}

async function settle(id: string, actual: number | null) {
  const { rows } = await db.query<{ ok: boolean }>("select public.settle_llm_intake($1,$2) as ok", [id, actual]);
  return rows[0].ok;
}

async function counters() {
  const { rows } = await db.query("select reserved_microusd::int as held, settled_microusd::int as paid, request_count as requests from public.llm_budget_days");
  return rows;
}

describe("PostgreSQL intake budget migrations", () => {
  it("admits only two of eight racing reservation attempts under the cap", async () => {
    const outcomes = await Promise.all(Array.from({ length: 8 }, (_, i) => reserve(randomUUID(), String(i).repeat(64))));
    expect(outcomes.filter(result => result === "reserved")).toHaveLength(2);
    expect(outcomes.filter(result => result === "budget_exhausted")).toHaveLength(6);
    expect(await counters()).toEqual([{ held: 800, paid: 0, requests: 2 }]);
  });

  it("enforces separate hourly IP and global daily request limits", async () => {
    expect(await reserve(randomUUID(), subject, 100, 1000, 2, 1)).toBe("reserved");
    expect(await reserve(randomUUID(), subject, 100, 1000, 2, 1)).toBe("rate_limit");
    expect(await reserve(randomUUID(), "b".repeat(64), 100, 1000, 2, 1)).toBe("reserved");
    expect(await reserve(randomUUID(), "c".repeat(64), 100, 1000, 2, 1)).toBe("budget_exhausted");
  });

  it("admits 30 hourly requests per subject and 100 daily requests globally under the $1 cap", async () => {
    const attempt = (key: string) => reserve(randomUUID(), key, 1, 1_000_000, 100, 30);
    for (let i = 0; i < 30; i++) expect(await attempt(subject)).toBe("reserved");
    expect(await attempt(subject)).toBe("rate_limit");
    for (let i = 0; i < 70; i++) expect(await attempt(i.toString(16).padStart(64, "0"))).toBe("reserved");
    expect(await attempt("b".repeat(64))).toBe("budget_exhausted");
    expect(await counters()).toEqual([{ held: 100, paid: 0, requests: 100 }]);
  });

  it("settles exactly once, retains unknown reservations and rejects excess actual charges", async () => {
    const id = randomUUID();
    expect(await reserve(id)).toBe("reserved");
    expect(await settle(id, null)).toBe(true);
    expect(await settle(id, 401)).toBe(false);
    expect(await counters()).toEqual([{ held: 400, paid: 0, requests: 1 }]);
    const { rows } = await db.query("select state from public.llm_reservations where id = $1", [id]);
    expect(rows).toEqual([{ state: "unknown" }]);
    expect(await Promise.all([settle(id, 125), settle(id, 125)])).toEqual([true, true]);
    expect(await settle(id, 126)).toBe(false);
    expect(await counters()).toEqual([{ held: 0, paid: 125, requests: 1 }]);
  });

  it("buckets requests in UTC and settles a prior-day reservation against its original day", async () => {
    const prior = randomUUID();
    await db.exec("set timezone = 'Pacific/Kiritimati';");
    await db.query("insert into public.llm_budget_days(day, cap_microusd, reserved_microusd, request_count) values ((statement_timestamp() at time zone 'UTC')::date - 1, 1000, 400, 1)");
    await db.query("insert into public.llm_reservations(id, day, reserved_microusd) values ($1, (statement_timestamp() at time zone 'UTC')::date - 1, 400)", [prior]);
    expect(await reserve()).toBe("reserved");
    expect(await settle(prior, 50)).toBe(true);
    const { rows } = await db.query("select day = (statement_timestamp() at time zone 'UTC')::date as today, reserved_microusd::int as held, settled_microusd::int as paid from public.llm_budget_days order by day");
    expect(rows).toEqual([{ today: false, held: 0, paid: 50 }, { today: true, held: 400, paid: 0 }]);
  });

  it("rejects unsafe configuration, keeps the day's original cap and denies anonymous access", async () => {
    await expect(reserve(randomUUID(), subject, 400, 5_000_001)).rejects.toThrow("Invalid reservation settings");
    expect(await reserve()).toBe("reserved");
    expect(await reserve(randomUUID(), subject, 700, 5000)).toBe("budget_exhausted");
    const { rows } = await db.query("select has_table_privilege('anon', 'public.llm_budget_days', 'select') as anon_read, has_function_privilege('anon', 'public.reserve_llm_intake(uuid,text,bigint,bigint,integer,integer)', 'execute') as anon_call, has_function_privilege('service_role','public.reserve_llm_intake(uuid,text,bigint,bigint,integer,integer)','execute') as service_call");
    expect(rows).toEqual([{ anon_read: false, anon_call: false, service_call: true }]);
  });
});
