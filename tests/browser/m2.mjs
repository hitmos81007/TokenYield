import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { URL } from "node:url";
import { chromium } from "playwright-core";

const base = process.env.TOKENYIELD_URL ?? "http://127.0.0.1:3000";
const shots = process.env.TOKENYIELD_SCREENSHOTS;
const fixture = JSON.parse(await readFile(new URL("../intake/sample.json", import.meta.url), "utf8"));
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];
const reports = [];

async function screenshot(page, name, target) {
  if (!shots) return;
  await mkdir(shots, { recursive: true });
  const path = join(shots, `tokenyield-m2-${name}.png`);
  if (target) await target.screenshot({ path });
  else await page.screenshot({ path, fullPage: true });
}

async function checkLayout(page, width) {
  assert.deepEqual(await page.evaluate(() => ({
    width: globalThis.document.documentElement.scrollWidth,
    theme: globalThis.getComputedStyle(globalThis.document.documentElement).colorScheme,
    reduced: globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches,
  })), { width, theme: "light", reduced: true });
}

async function metric(page, name) {
  return (await page.locator("#report-panel-overview").getByRole("heading", {
    name, exact: true, includeHidden: true,
  }).locator("..").locator("p").textContent()).trim();
}

try {
  for (const width of [360, 390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 1000 }, colorScheme: "dark", reducedMotion: "reduce" });
    page.on("pageerror", error => failures.push(error.message));
    page.on("console", message => {
      // Chromium logs the intentionally disabled 503 as a network error.
      if (message.type() === "error" && !message.location().url.endsWith("/api/intake")) failures.push(message.text());
    });
    await page.goto(base);
    if (width === 1440) await screenshot(page, "landing-1440");
    await page.getByRole("link", { name: "Analyze my workloads" }).click();
    await page.getByRole("heading", { name: "Your workloads", exact: true }).waitFor();
    await page.getByRole("button", { name: "Load example" }).click();
    await page.getByRole("button", { name: "Replace with example" }).click();
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$9,448.50");
    if (width === 1440) await screenshot(page, "builder-1440", page.locator(".opt-layout").first());
    const accepted = await page.evaluate(() => globalThis.localStorage.getItem("tokenyield.workloads"));
    await page.getByRole("button", { name: "Describe your workload", exact: true }).click();
    await page.getByRole("button", { name: "Try example description" }).click();
    if (width === 1440) await screenshot(page, "intake-1440");
    await page.getByRole("button", { name: "Extract workloads", exact: true }).click();
    await page.getByText("AI intake is unavailable here.", { exact: false }).waitFor();
    assert.equal(await page.evaluate(() => globalThis.localStorage.getItem("tokenyield.workloads")), accepted);

    if ([390, 1440].includes(width)) {
      const description = page.getByLabel("Workload description");
      await description.fill("A changed synthetic description");
      await page.getByText("AI intake is unavailable here.", { exact: false }).waitFor({ state: "hidden" });
      await page.route("**/api/intake", route => route.fulfill({ json: { status: "ok", lines: [{ unexpected: true }] } }));
      await page.getByRole("button", { name: "Extract workloads", exact: true }).click();
      await page.getByText("The intake service returned an incomplete response.", { exact: false }).waitFor();
      await page.getByRole("button", { name: "Continue manually", exact: true }).click();
      assert.equal(await page.evaluate(() => globalThis.localStorage.getItem("tokenyield.workloads")), accepted);
      await page.getByRole("button", { name: "Describe your workload", exact: true }).click();
      await page.getByRole("button", { name: "Try example description" }).click();
      await page.unroute("**/api/intake");
      await page.route("**/api/intake", route => route.fulfill({ json: { status: "ok", lines: [fixture] } }));
      await page.getByRole("button", { name: "Extract workloads", exact: true }).click();
      await page.getByRole("heading", { name: "Review extracted workloads" }).waitFor();
      await page.getByText("Daily volume × 30 days per month.", { exact: true }).waitFor();
      await checkLayout(page, width);
      if (width === 1440) await screenshot(page, "review-controlled-fixture-1440");
      await page.getByRole("button", { name: "Add reviewed workloads" }).click();
      await page.getByText("Complete or correct the highlighted fields before confirming.", { exact: true }).waitFor();
      assert.equal(await page.getByLabel("Input tokens per request", { exact: true }).inputValue(), "");
      await page.getByLabel("Input tokens per request", { exact: true }).fill("2000");
      await page.getByLabel("Repeated input prefix (%)", { exact: true }).fill("0");
      await page.getByLabel("Requests per month", { exact: true }).fill("35000");
      await page.getByRole("button", { name: "Add reviewed workloads" }).click();
      await page.getByRole("heading", { name: "Your workloads", exact: true }).waitFor();
      assert.equal(await page.getByRole("heading", { name: "Support assistant", exact: true }).count(), 1);
      const persisted = await page.evaluate(() => globalThis.localStorage.getItem("tokenyield.workloads"));
      assert.equal(JSON.parse(persisted).lines.length, 4);
      assert.ok(!persisted.includes("each night") && !persisted.includes("untrustedDescription"));
      await page.getByRole("button", { name: "Remove workload 4", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "Continue manually", exact: true }).click();
    }
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$9,448.50");
    await page.getByRole("button", { name: "Calculate optimization" }).click();
    await page.getByRole("tab", { name: "Scenario lab", exact: true }).click();
    await checkLayout(page, width);
    const baseline = await metric(page, "Current monthly");
    const savings = await metric(page, "Monthly savings");
    const optimized = await metric(page, "Optimized monthly");
    await page.getByRole("heading", { name: "Annual cost trajectory" }).waitFor();
    assert.equal(await page.getByTestId("frozen-baseline").innerText(), `${baseline}/mo`);
    const composition = page.locator("figure").filter({ has: page.getByRole("heading", { name: "Cost composition" }) });
    await composition.getByRole("button", { name: "Optimized", exact: true }).click();
    assert.equal(await composition.locator(".finance-composition-total dd").innerText(), optimized);
    await page.getByRole("button", { name: "Conservative", exact: true }).click();
    assert.notEqual(await metric(page, "Monthly savings"), savings);
    assert.equal(await metric(page, "Current monthly"), baseline);
    assert.equal(await composition.locator(".finance-composition-total dd").innerText(), await metric(page, "Optimized monthly"));
    const scenarios = page.getByRole("region", { name: "Scenario laboratory" });
    await scenarios.locator("#scenario-hit").fill("50");
    await scenarios.getByRole("button", { name: "Custom", exact: true, pressed: true }).waitFor();
    await scenarios.getByLabel("Proposed quality requirement").selectOption("frontier");
    await page.getByText("This scenario strengthens the selected workload’s original quality requirement.", { exact: true }).waitFor();
    assert.equal(await metric(page, "Current monthly"), baseline);
    await page.getByRole("button", { name: "Optimistic", exact: true }).click();
    assert.equal(await metric(page, "Current monthly"), baseline);
    await page.getByRole("button", { name: "Reset assumptions", exact: true }).click();
    assert.equal(await metric(page, "Monthly savings"), savings);
    await page.getByLabel("Show hypothetical discount").check();
    await page.getByText("Illustrative Meterline spend", { exact: false }).waitFor();
    await page.getByRole("tab", { name: "Overview", exact: true }).click();
    assert.equal(await metric(page, "Monthly savings"), savings);
    if ([390, 1440].includes(width)) await screenshot(page, `results-${width}`);
    if (width === 1440) {
      await page.getByRole("tab", { name: "Scenario lab", exact: true }).click();
      await screenshot(page, "scenario-1440", scenarios);
    }
    await page.getByRole("tab", { name: "Action plan", exact: true }).click();
    assert.ok(await page.locator(".playbook-step").count() > 0);
    if (width === 1440) {
      await screenshot(page, "playbook-1440", page.getByRole("region", { name: "Implementation playbook" }));
      const jsKiB = await page.evaluate(() => Math.round(globalThis.performance.getEntriesByType("resource")
        .filter(item => item.name.includes("/_next/static/") && item.name.split("?")[0].endsWith(".js"))
        .reduce((total, item) => total + item.encodedBodySize, 0) / 1024));
      reports.push(`Production Chromium journey observed ${jsKiB} KiB of encoded Next.js JavaScript responses, including navigation and prefetch.`);
      await page.getByRole("link", { name: "Edit workloads" }).click();
      await page.getByLabel("Requests per month", { exact: true }).first().fill("251000");
      await page.getByRole("button", { name: "Calculate optimization" }).click();
      await page.getByText("New baseline calculated", { exact: false }).waitFor();
      assert.equal(await metric(page, "Current monthly"), "$9,473.70");
      const wideDraft = JSON.parse(accepted);
      const seeds = wideDraft.lines;
      wideDraft.lines = Array.from({ length: 20 }, (_, index) => ({
        ...seeds[index % seeds.length], id: `volume-${index}`, name: `Scale test ${index + 1}`,
      }));
      await page.evaluate(value => globalThis.localStorage.setItem("tokenyield.workloads", value), JSON.stringify(wideDraft));
      await page.goto(base + "/optimize");
      await page.getByText("20 of 20 workloads", { exact: true }).waitFor();
      const started = Date.now();
      await page.getByRole("button", { name: "Calculate optimization" }).click();
      await page.getByRole("tab", { name: "Scenario lab", exact: true }).click();
      await page.getByRole("button", { name: "Conservative", exact: true }).click();
      assert.equal(await page.locator(".workload-result").count(), 20);
      reports.push(`Production Chromium rendered and adjusted a 20-workload report in ${Date.now() - started} ms in this run.`);
    }
    reports.push(`PASS ${width}px: disabled intake, manual draft, financial views, preset/custom/reset, frozen baseline, Meterline and playbook.`);
    await page.close();
  }
  assert.deepEqual(failures, []);
  for (const report of reports) process.stdout.write(report + "\n");
} finally {
  await browser.close();
}
