import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { chromium } from "playwright-core";

const base = process.env.TOKENYIELD_URL ?? "http://127.0.0.1:3000";
const shots = process.env.TOKENYIELD_SCREENSHOTS;
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const csv = "start_time,model,num_model_requests,input_tokens,output_tokens\r\n1730419200,gpt-6.2-sol,10000,7500000,2500000\r\n";

function watch(page) {
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
}

async function picture(page, name) {
  if (!shots) return;
  await page.evaluate(() => globalThis.scrollTo(0, 0));
  await page.screenshot({ path: join(shots, `m4-after-${name}.png`) });
}

async function measure(page, width) {
  assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth), width);
}

try {
  for (const width of [360, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width < 650 ? 844 : 950 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    watch(page);
    let intakeRequests = 0;
    page.on("request", request => { if (request.url().endsWith("/api/intake")) intakeRequests++; });
    await page.goto(base);
    const modelNav = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Model pricing" });
    assert.ok(await modelNav.isVisible());
    if (width === 390) await picture(page, "landing-390");
    await page.getByRole("link", { name: "Analyze my workloads" }).click();
    await page.getByRole("button", { name: "Import CSV", exact: true }).click();
    await page.getByLabel("Choose a usage CSV", { exact: true }).setInputFiles({
      name: "synthetic-openai.csv", mimeType: "text/csv", buffer: Buffer.from(csv),
    });
    await page.getByRole("button", { name: "Review imported workloads" }).click();
    await page.getByRole("heading", { name: "Review imported workloads" }).waitFor();
    await measure(page, width);
    assert.equal(await page.getByLabel("Requests per month", { exact: true }).inputValue(), "10000");
    assert.equal(await page.getByLabel("Current model", { exact: true }).inputValue(), "openai-sol");
    if (width === 390 || width === 1440) await picture(page, `csv-review-${width}`);
    await page.getByLabel("Task type", { exact: true }).selectOption("chat");
    await page.getByLabel("Quality requirement", { exact: true }).selectOption("capable");
    await page.getByRole("checkbox", { name: /one representative month/ }).check();
    await page.getByRole("button", { name: "Use reviewed workloads" }).click();
    await page.getByTestId("live-estimate").waitFor();
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$40.00");
    assert.equal(await page.getByLabel("Expected cache-hit rate (%)", { exact: true }).count(), 0);
    await page.locator("details.opt-advanced > summary").first().click();
    await page.getByLabel("Expected cache-hit rate (%)", { exact: true }).waitFor();
    await page.locator("details.opt-advanced > summary").first().click();
    assert.equal(intakeRequests, 0);
    const stored = await page.evaluate(() => Object.values(globalThis.localStorage).join("|"));
    assert.ok(!stored.includes("synthetic-openai.csv") && !stored.includes("1730419200"));
    await page.getByRole("button", { name: "Calculate optimization" }).click();
    const stats = page.getByRole("region", { name: "Estimated expenditure" });
    await stats.waitFor();
    assert.equal(await stats.getByText("$40.00", { exact: true }).count(), 1);
    await page.getByRole("tab", { name: "Scenario lab", exact: true }).click();
    await page.getByText("Advanced scenario settings", { exact: true }).click();
    await page.getByRole("textbox", { name: /Replacement token volume/ }).fill("120");
    await page.getByRole("textbox", { name: /Replacement token volume/ }).press("Tab");
    await page.getByRole("tab", { name: "Overview", exact: true }).click();
    const expected = await stats.getByRole("heading", { name: "Monthly savings", exact: true }).locator("..").locator("p").innerText();
    if (width === 390) await picture(page, "results-390");
    await page.getByRole("button", { name: "Print or save PDF" }).click();
    const print = page.getByRole("article", { name: "Printable optimization report" });
    await print.waitFor();
    assert.equal(await print.locator(".print-metrics").getByText(expected, { exact: true }).count(), 1);
    assert.ok(!(await print.innerText()).includes("Imported workload 1"));
    await measure(page, width);
    if (width === 1440 && shots) {
      await picture(page, "print-1440");
      await page.emulateMedia({ media: "print" });
      assert.equal(await stats.isVisible(), false);
      assert.equal(await print.isVisible(), true);
      const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
      await writeFile(join(shots, "m4-print-verification.pdf"), pdf);
      await page.emulateMedia({ media: "screen" });
    }
    await page.getByRole("button", { name: "Close preview" }).click();
    assert.equal(await page.getByRole("button", { name: "Print or save PDF" }).evaluate(el => el.matches(":focus")), true);
    await modelNav.click();
    await page.getByRole("heading", { name: "Model pricing explorer" }).waitFor();
    await measure(page, width);
    assert.equal(await page.getByRole("article").count(), 6);
    await page.getByRole("button", { name: "Show more endpoints", exact: true }).click();
    assert.equal(await page.getByRole("article").count(), 12);
    await page.getByLabel("Search models and providers").fill("openai sol");
    await page.getByRole("button", { name: "Compare GPT-6.2 Sol" }).click();
    await page.getByLabel("Search models and providers").fill("Mistral Small 4");
    await page.getByRole("button", { name: "Compare Mistral Small 4" }).click();
    const compare = page.getByRole("list", { name: "Monthly list-price comparison" });
    assert.equal(await compare.getByRole("listitem").count(), 2);
    await compare.getByText("$50.00/mo", { exact: true }).waitFor();
    if (width === 390 || width === 1440) await picture(page, `explorer-${width}`);
    await page.getByLabel("Task evidence").selectOption("classification");
    await page.getByRole("button", { name: "Use in builder", exact: true }).click();
    const transfer = page.getByRole("complementary", { name: "Model explorer selection" });
    await transfer.getByRole("button", { name: "Add model to draft" }).click();
    assert.equal(await page.getByLabel("Current model", { exact: true }).nth(1).inputValue(), "mistral-small");
    await measure(page, width);
    assert.equal(await page.getByLabel("Current model", { exact: true }).first().inputValue(), "openai-sol");
    if (width === 1440 && shots) {
      await page.getByRole("button", { name: "Load example" }).click();
      await page.getByRole("button", { name: "Replace with example" }).click();
      await page.getByRole("button", { name: "Calculate optimization" }).click();
      await page.getByRole("heading", { name: "Current monthly", exact: true }).waitFor();
      await page.getByRole("button", { name: "Print or save PDF" }).click();
      const detailed = page.getByRole("article", { name: "Printable optimization report" });
      await detailed.getByRole("heading", { name: "Implementation roadmap" }).waitFor();
      assert.equal(await detailed.locator(".print-spend-bars").count(), 1);
      assert.equal(await detailed.locator("#print-workloads + table tbody tr").count(), 3);
      await page.emulateMedia({ media: "print" });
      await page.pdf({ preferCSSPageSize: true, printBackground: true, path: join(shots, "m4-print-multiline-verification.pdf") });
    }
    await context.close();
    process.stdout.write(`PASS M4 ${width}px: CSV review and calculation, print parity, model simulation and draft transfer\n`);
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
