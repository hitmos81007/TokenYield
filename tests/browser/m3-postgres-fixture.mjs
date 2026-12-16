// Loaded only by the M3 browser test child process. Production source has no fixture mode.
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import process from "node:process";
import { URL } from "node:url";

if (process.env.TOKENYIELD_M3_FIXTURE !== "postgres") throw new Error("This bridge is for local browser tests only.");
const db = new PGlite();
await db.exec("create role anon; create role authenticated; create role service_role;");
for (const file of ["202612150001_intake_budget_tables", "202612150002_intake_budget_rpc", "202612150003_report_tables", "202612150004_report_rpc"]) {
  const migration = new URL(`../../supabase/migrations/${file}.sql`, import.meta.url);
  await db.exec(await readFile(migration, "utf8"));
}
await db.exec("set role service_role");

const procedures = {
  publish_report: ["p_key", "p_hash", "p_slug", "p_snapshot", "p_subject"],
  read_public_report: ["p_slug"],
  create_report_lead: ["p_key", "p_hash", "p_slug", "p_email", "p_company", "p_role", "p_band", "p_intent", "p_ip", "p_recipient", "p_send"],
  finish_report_delivery: ["p_id", "p_state", "p_message"],
};

const actualFetch = globalThis.fetch;
globalThis.fetch = async (resource, options) => {
  const address = new URL(typeof resource === "string" || resource instanceof URL ? resource : resource.url);
  if (address.hostname === "tokenyieldfixture.supabase.co") {
    const name = address.pathname.split("/").at(-1);
    if (!Object.hasOwn(procedures, name)) return globalThis.Response.json({}, { status: 404 });
    const args = JSON.parse(options.body);
    const fields = procedures[name];
    const { rows } = await db.query(`select public.${name}(${fields.map((_, index) => `$${index + 1}`).join(",")}) as response`,
      fields.map(field => field === "p_snapshot" ? JSON.stringify(args[field]) : args[field]));
    return globalThis.Response.json(rows[0].response);
  }
  if (address.href === "https://api.brevo.com/v3/smtp/email") {
    const input = JSON.parse(options.body);
    const localRecipients = input.to.every(({ email }) => email.endsWith("@example.org"));
    if (localRecipients && input.headers.idempotencyKey.length === 36 && input.textContent.includes("https://tokenyield.example/r/")) {
      return globalThis.Response.json({ messageId: "<simulated-acceptance-for-browser@relay.example.org>" }, { status: 201 });
    }
    return globalThis.Response.json({}, { status: 403 });
  }
  if (address.hostname.endsWith("googleapis.com")) throw new Error("The browser check must not contact Gemini.");
  return actualFetch(resource, options);
};
