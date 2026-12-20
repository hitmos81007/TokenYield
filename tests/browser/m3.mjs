import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath, URL } from "node:url";
import { chromium } from "playwright-core";

const port = process.env.TOKENYIELD_M3_PORT ?? "3173";
const local = `http://127.0.0.1:${port}`;
const shots = process.env.TOKENYIELD_SCREENSHOTS;
const encodedClaims = Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url");
const testKey = `headersegment.${encodedClaims}.fixture-only-signature`;
const fixturePath = new URL("./m3-postgres-fixture.mjs", import.meta.url).href;
const nextPath = fileURLToPath(new URL("../../node_modules/next/dist/bin/next", import.meta.url));
let log = "";
const child = spawn(process.execPath, ["--import", fixturePath, nextPath, "start", "--hostname", "127.0.0.1", "--port", port], {
  env: { ...process.env, TOKENYIELD_M3_FIXTURE: "postgres", APP_BASE_URL: "https://tokenyield.example", VERCEL: "1",
    SUPABASE_URL: "https://tokenyieldfixture.supabase.co", SUPABASE_SERVICE_ROLE_KEY: testKey, IP_HASH_SECRET: "local fixture hash secret for unit use only",
    REPORTS_ENABLED: "true", REPORTS_INGRESS_VERIFIED: "true", EMAIL_ENABLED: "true", EMAIL_SENDER_VERIFIED: "true", EMAIL_PROVIDER: "brevo",
    EMAIL_API_KEY: "fixture-api-key-unused-outside-test", EMAIL_FROM: "report@example.org", AI_INTAKE_ENABLED: "false" },
  stdio: ["ignore", "pipe", "pipe"],
});
child.on("error", error => { log += error.message; });
child.stdout.on("data", chunk => { log += chunk; });
child.stderr.on("data", chunk => { log += chunk; });

async function screenshot(page, label) {
  if (!shots) return;
  await mkdir(shots, { recursive: true });
  await page.screenshot({ path: join(shots, `tokenyield-m3-${label}.png`), fullPage: true });
}

async function waitForLocalServer() {
  for (let count = 0; count < 80; count += 1) {
    if (child.exitCode !== null) throw new Error(log);
    const ready = await globalThis.fetch(`${local}/api/health`).catch(() => null);
    if (ready?.ok && log.includes("Ready")) return;
    await setTimeout(250);
  }
  throw new Error(`No local fixture server. ${log}`);
}

async function draft(page, efficient) {
  await page.goto(`${local}/optimize`);
  await page.getByRole("button", { name: "Load example" }).click();
  await page.getByRole("button", { name: "Replace with example" }).click();
  await page.getByLabel("Workload name", { exact: true }).first().fill("Private customer name");
  if (efficient) {
    const requests = page.getByLabel("Requests per month", { exact: true });
    for (let index = 0; index < await requests.count(); index += 1) await requests.nth(index).fill("1");
  }
  await page.getByRole("button", { name: "Calculate optimization" }).click();
  await page.getByRole("heading", { name: "Current monthly", exact: true }).waitFor();
}

async function publish(page) {
  await page.getByRole("button", { name: "Preview public report" }).click();
  await page.getByRole("heading", { name: "What the link will show" }).waitFor();
  assert.equal(await page.locator(".public-preview").getByText("Private customer name", { exact: true }).count(), 0);
  const response = page.waitForResponse(value => value.url().endsWith("/api/reports") && value.request().method() === "POST");
  await page.getByRole("checkbox", { name: /agree to publish/ }).check();
  await page.getByRole("button", { name: "Publish and create link" }).click();
  const published = await response;
  assert.equal(published.status(), 200, await published.text());
  assert.ok(!published.request().postData().includes("Private customer name"));
  const field = page.getByRole("textbox", { name: "Public report link" });
  await field.waitFor();
  return field.inputValue();
}

function guard(context, failures, ip) {
  context.on("page", page => {
    page.on("pageerror", error => failures.push(error.message));
    page.on("console", entry => { if (entry.type() === "error") failures.push(entry.text()); });
  });
  return context.route("**/api/{reports,leads}", async route => {
    const request = route.request();
    if (request.method() !== "POST") return route.continue();
    const headers = { ...await request.allHeaders(), origin: "https://tokenyield.example", "x-vercel-forwarded-for": ip };
    // The local browser cannot set Origin. This is the test boundary simulating the HTTPS gateway.
    const response = await route.fetch({ headers, maxRedirects: 0 });
    return route.fulfill({ response });
  });
}

let browser;
try {
  await waitForLocalServer();
  browser = await chromium.launch({ channel: "chrome" });
  const errors = [];
  let previousPreview;
  for (const width of [360, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width <= 390 ? 844 : 1000 }, colorScheme: "dark", reducedMotion: "reduce" });
    await guard(context, errors, `192.0.2.${width % 200 + 1}`);
    const page = await context.newPage();
    const efficient = width === 390;
    await draft(page, efficient);
    const path = await publish(page);
    assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth), width);
    await page.getByRole("button", { name: "Copy link" }).click();
    await page.getByText(/Link copied|link is selected/i).waitFor();
    if (width === 1440) await screenshot(page, "publication-and-email-test-desktop");

    if (efficient || width === 1440) {
      const select = page.getByLabel("I’d like to");
      assert.equal(await select.inputValue(), efficient ? "price_drop_interest" : "call_interest");
      await page.getByLabel("Email address", { exact: true }).fill(`fixture-${width}@example.org`);
      await page.getByRole("checkbox", { name: /agree to use these private contact/ }).check();
      await page.getByRole("button", { name: efficient ? "Record price-drop interest" : "Record Meterline call interest" }).click();
      await page.getByText("Interest recorded for the assignment demonstration.", { exact: true }).waitFor();
      if (efficient) await screenshot(page, "price-drop-interest-test-mobile");
      if (width === 1440) {
        await select.selectOption("report_email");
        await page.getByRole("button", { name: "Email me this report" }).click();
        await page.getByText(/email provider accepted your report email/i).waitFor();
      }
    }

    const fresh = await browser.newContext({ viewport: { width, height: 900 } });
    const report = await fresh.newPage();
    const response = await report.goto(path);
    assert.equal(response.status(), 200);
    assert.equal(await report.evaluate(() => globalThis.document.documentElement.scrollWidth), width);
    assert.equal(await report.getByText("Private customer name", { exact: true }).count(), 0);
    await report.getByRole("heading", { name: "Savings waterfall" }).waitFor();
    await report.getByRole("heading", { name: "Workload 1", exact: true }).waitFor();
    assert.match(await report.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    assert.equal(await report.locator('meta[name="twitter:card"]').getAttribute("content"), "summary_large_image");
    const metadataImage = new URL(await report.locator('meta[property="og:image"]').getAttribute("content"));
    const image = await fresh.request.get(`${local}${metadataImage.pathname}`);
    assert.equal(image.status(), 200);
    assert.match(image.headers()["content-type"], /image\/png/);
    const preview = await image.body();
    assert.equal(preview.readUInt32BE(16), 1200);
    assert.equal(preview.readUInt32BE(20), 630);
    if (efficient) assert.ok(!previousPreview.equals(preview));
    previousPreview = preview;
    if (shots && width === 1440) await writeFile(join(shots, "tokenyield-m3-social-preview.png"), preview);
    if (width === 390 || width === 1440) await screenshot(report, `shared-report-${width}`);
    if (width === 1440) {
      const metric = (tab, name) => tab.getByRole("heading", { name, exact: true }).locator("..").locator("p").innerText();
      const current = await metric(report, "Current monthly");
      const savings = await metric(report, "Monthly savings");
      await page.getByRole("tab", { name: "Scenario lab", exact: true }).click();
      await page.getByRole("button", { name: "Conservative", exact: true }).click();
      await page.getByRole("tab", { name: "Overview", exact: true }).click();
      const revised = await publish(page);
      assert.notEqual(path, revised);
      const scenario = await fresh.newPage();
      await scenario.goto(revised);
      assert.equal(await metric(scenario, "Current monthly"), current);
      assert.notEqual(await metric(scenario, "Monthly savings"), savings);
      await report.reload();
      assert.equal(await metric(report, "Monthly savings"), savings);
    }
    await fresh.close();
    await context.close();
    process.stdout.write(`PASS M3 ${width}px: publication, share controls, fresh report, privacy, metadata and dynamic PNG\n`);
  }
  const missing = await browser.newPage();
  assert.equal((await missing.goto(`${local}/r/invalid`)).status(), 404);
  assert.equal((await missing.request.get(`${local}/r/invalid/opengraph-image`)).status(), 404);
  const denied = await browser.newContext();
  await denied.addInitScript(() => {
    Object.defineProperty(globalThis, "sessionStorage", { get() { throw new Error("Session storage denied by test"); } });
  });
  const offline = await denied.newPage();
  await draft(offline, false);
  assert.equal(new URL(offline.url()).pathname, "/optimize");
  await offline.getByRole("button", { name: "Edit workloads" }).click();
  await offline.getByRole("heading", { name: "Your workloads", exact: true }).waitFor();
  await denied.close();
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  child.kill();
}
