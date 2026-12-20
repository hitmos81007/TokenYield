import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { chromium } from "playwright-core";

const base = process.env.TOKENYIELD_URL ?? "http://127.0.0.1:3000";
const screenshots = process.env.TOKENYIELD_SCREENSHOTS;
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];
const widths = [360, 390, 768, 1440];
const results = [];

async function pageAt(width, height = 960) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: "dark", reducedMotion: "reduce" });
  page.on("pageerror", error => failures.push(error.message));
  page.on("console", message => { if (message.type() === "error") failures.push(message.text()); });
  return page;
}

async function goto(page, route) {
  const response = await page.goto(base + route);
  assert.equal(response.status(), 200, route);
}

async function layout(page, width) {
  const actual = await page.evaluate(async () => {
    await globalThis.document.fonts.ready;
    return {
      scroll: globalThis.document.documentElement.scrollWidth,
      mode: globalThis.getComputedStyle(globalThis.document.documentElement).colorScheme,
      font: [...globalThis.document.fonts].some(font => font.family.includes("Inter Variable") && font.status === "loaded"),
    };
  });
  assert.deepEqual(actual, { scroll: width, mode: "light", font: true });
}

async function save(page, name) {
  if (!screenshots) return;
  await mkdir(screenshots, { recursive: true });
  await page.screenshot({ path: join(screenshots, `tokenyield-m1-${name}.png`), fullPage: true });
}

async function fill(page, label, value) {
  await page.getByLabel(label, { exact: true }).fill(value);
}

async function pick(page, label, value) {
  await page.getByLabel(label, { exact: true }).selectOption(value);
}

async function calculate(page) {
  await page.getByRole("button", { name: "Calculate optimization" }).click();
  await page.waitForURL("**/optimize/results");
  await page.getByRole("heading", { name: "Current monthly", exact: true }).waitFor();
}

async function metric(page, name) {
  return page.getByRole("heading", { name, exact: true }).locator("..").locator("p").innerText();
}

try {
  for (const width of widths) {
    const page = await pageAt(width, width < 500 ? 844 : 1000);
    await goto(page, "/");
    await page.getByRole("link", { name: "Analyze my workloads" }).click();
    await page.waitForURL("**/optimize");
    await page.getByRole("heading", { name: "Your workloads" }).waitFor();
    await layout(page, width);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(":focus").evaluate(element => globalThis.getComputedStyle(element).outlineStyle), "solid");
    await page.getByRole("button", { name: "Calculate optimization" }).click();
    await page.getByText("Review the highlighted workload fields.", { exact: true }).waitFor();
    await page.waitForFunction(() => globalThis.document.activeElement?.getAttribute("aria-invalid") === "true");
    assert.equal(await page.locator(":focus").getAttribute("aria-invalid"), "true");
    await page.getByRole("button", { name: "Load example" }).click();
    await page.getByRole("button", { name: "Replace with example" }).click();
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$9,448.50");
    await page.getByRole("button", { name: "Duplicate workload 1", exact: true }).click();
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$15,748.50");
    await page.getByRole("button", { name: "Remove workload 2", exact: true }).click();
    await page.getByRole("button", { name: "Add workload", exact: true }).click();
    assert.equal(await page.getByRole("button", { name: "Remove workload 4", exact: true }).count(), 1);
    await page.getByRole("button", { name: "Remove workload 4", exact: true }).click();
    await page.reload();
    await page.getByTestId("live-estimate").waitFor();
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$9,448.50");
    assert.equal(await page.getByRole("heading", { name: "Ticket classification" }).count(), 1);
    if ([390, 1440].includes(width)) await save(page, `builder-${width}`);
    await calculate(page);
    assert.equal(await metric(page, "Current monthly"), "$9,448.50");
    await page.getByRole("tab", { name: "Workloads", exact: true }).click();
    assert.equal(await page.locator(".workload-result").count(), 3);
    assert.equal(await page.locator(".alternate-models").first().locator("li").count(), 3);
    assert.match(await page.locator(".workload-result").nth(1).locator(":scope > summary").innerText(), /Claude Opus 5.5/);
    await page.getByRole("tab", { name: "Scenario lab", exact: true }).click();
    assert.equal(await page.getByRole("heading", { name: "Current vs. optimized" }).count(), 1);
    assert.equal(await page.getByRole("heading", { name: "Savings waterfall" }).count(), 1);
    await page.getByLabel("Show hypothetical discount").check();
    await page.getByRole("tab", { name: "Overview", exact: true }).click();
    await page.getByText("Additional savings / month").waitFor();
    await layout(page, width);
    if ([390, 1440].includes(width)) await save(page, `results-${width}`);
    results.push(`${width}px: landing CTA, keyboard focus, invalid input, mixed workloads, duplicates, removal, reload, frontier preservation, charts and Meterline switch`);
    await page.close();
  }

  const page = await pageAt(1440);
  await goto(page, "/optimize");
  await pick(page, "Current provider", "anthropic");
  await fill(page, "Filter provider models", "Opus");
  assert.equal(await page.getByLabel("Current model", { exact: true }).locator("option").count(), 2);
  await pick(page, "Current model", "anthropic-opus");
  await pick(page, "Task type", "code");
  await pick(page, "Quality requirement", "frontier");
  await fill(page, "Requests per month", "1000");
  await fill(page, "Input tokens per request", "2000");
  await fill(page, "Output tokens per request", "1000");
  await fill(page, "Repeated input prefix (%)", "50");
  await calculate(page);
  assert.equal(await metric(page, "Optimized monthly"), "$28.00");
  await page.getByRole("link", { name: "Edit workloads" }).click();
  await page.getByText("Advanced assumptions", { exact: true }).click();
  await fill(page, "Expected cache-hit rate (%)", "100");
  await calculate(page);
  assert.equal(await metric(page, "Optimized monthly"), "$24.20");
  results.push("Cache sensitivity: independently checked $28.00 without hits and $24.20 with full eligible reuse");

  await page.getByRole("link", { name: "Edit workloads" }).click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Clear draft" }).click();
  await pick(page, "Current provider", "mistral");
  await pick(page, "Current model", "mistral-ministral");
  await pick(page, "Task type", "classification");
  await pick(page, "Quality requirement", "economy");
  await fill(page, "Requests per month", "100000");
  await fill(page, "Input tokens per request", "500");
  await fill(page, "Output tokens per request", "20");
  await calculate(page);
  assert.equal(await metric(page, "Optimized monthly"), "$5.20");
  assert.equal(await metric(page, "Monthly savings"), "$0.00");
  await page.getByText("No evaluated plan improves your baseline.", { exact: false }).waitFor();
  results.push("Already-efficient workload: $5.20/month retained and $0.00 savings");

  await page.evaluate(() => globalThis.localStorage.setItem("tokenyield.workloads", "{broken"));
  await goto(page, "/optimize");
  await page.getByText("This saved draft was unreadable", { exact: false }).waitFor();
  assert.equal(await page.getByTestId("live-estimate").innerText(), "—");
  results.push("Corrupt draft: recovered to an empty form with an explanation");
  assert.deepEqual(failures, []);
  for (const result of results) process.stdout.write(`PASS ${result}\n`);
} finally {
  await browser.close();
}
