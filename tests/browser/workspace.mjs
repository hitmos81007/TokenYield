import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { URL } from "node:url";
import { chromium } from "playwright-core";

const base = process.env.TOKENYIELD_URL ?? "http://127.0.0.1:3000";
const shots = process.env.TOKENYIELD_SCREENSHOTS;
const template = JSON.parse(await readFile(new URL("../intake/sample.json", import.meta.url), "utf8"));
const views = ["Overview", "Workloads", "Scenario lab", "Model validation", "Action plan", "Evidence and methodology"];
const sample = (values) => ({
  ...template,
  fields: Object.fromEntries(Object.keys(template.fields).map((key, index) => [
    key, { value: values[index], status: "provided", basis: null },
  ])),
});
const student = [
  sample(["Student chat assistant", "openai", "openai-sol", 2000, 2200, 350, "chat", "capable", 50, 0]),
  sample(["Student investigation summaries", "anthropic", "anthropic-opus", 600, 6000, 800, "summarisation", "frontier", 25, 80]),
  sample(["Student transcript summaries", "google", "google-flash-lite", 2500, 1200, 250, "summarisation", "economy", 15, 100]),
];
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];

async function capture(page, name) {
  if (!shots) return;
  await mkdir(shots, { recursive: true });
  await page.screenshot({ path: join(shots, `workspace-${name}.png`) });
}

try {
  for (const width of [360, 390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 1000 }, reducedMotion: "reduce" });
    page.on("pageerror", error => failures.push(error.message));
    page.on("console", message => { if (message.type() === "error") failures.push(message.text()); });
    await page.addInitScript(() => {
      class ControlledRecognition {
        start() {
          if (globalThis.denyVoiceTest) {
            this.onerror({ error: "not-allowed" });
            return;
          }
          this.onstart();
          this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: "Synthetic student workload notes" }], { isFinal: true })] });
        }
        stop() { this.onend(); }
        abort() { this.onend(); }
      }
      globalThis.SpeechRecognition = ControlledRecognition;
    });
    let requests = 0;
    await page.route("**/api/intake", route => {
      requests++;
      return route.fulfill({ json: { status: "ok", lines: student } });
    });
    await page.goto(base + "/optimize");
    await page.getByRole("button", { name: "Describe your workload", exact: true }).click();
    const description = page.getByLabel("Workload description");
    await description.fill("Original typed notes.");
    const start = page.getByRole("button", { name: "Start browser dictation", exact: true });
    await start.click();
    await page.getByText("Listening…", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Cancel dictation", exact: true }).click();
    assert.equal(await description.inputValue(), "Original typed notes.");
    await page.evaluate(() => { globalThis.denyVoiceTest = true; });
    await start.click();
    await page.getByRole("alert").getByText(/Browser dictation was denied/).waitFor();
    await page.evaluate(() => { globalThis.denyVoiceTest = false; });
    await start.click();
    await page.getByRole("button", { name: "Stop dictation", exact: true }).click();
    const transcript = page.getByLabel("Review browser transcript");
    assert.equal(await transcript.inputValue(), "Synthetic student workload notes");
    await transcript.fill("Edited student workload notes.");
    if (width === 1440) await capture(page, "dictation-fixture");
    await page.getByRole("button", { name: "Add transcript to description" }).click();
    assert.match(await description.inputValue(), /^Original typed notes\.\s+Edited student workload notes\.$/);
    assert.equal(requests, 0);
    await page.getByRole("button", { name: "Extract workloads" }).click();
    await page.getByRole("heading", { name: "Review extracted workloads" }).waitFor();
    assert.equal(requests, 1);
    await page.getByRole("button", { name: "Use reviewed workloads" }).click();
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$42.26");
    await page.getByRole("button", { name: "Load example", exact: true }).click();
    await page.getByRole("button", { name: "Add examples to draft" }).click();
    await page.getByText("6 of 20 workloads", { exact: true }).waitFor();
    assert.equal(await page.getByTestId("live-estimate").innerText(), "$9,490.76");
    await page.getByRole("button", { name: "Calculate optimization" }).click();
    const tab = name => page.getByRole("tab", { name, exact: true });
    await tab("Overview").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await tab("Workloads").getAttribute("aria-selected"), "true");
    assert.equal(await tab("Workloads").evaluate(element => element === globalThis.document.activeElement), true);
    assert.equal(await page.locator(".workload-result[open]").count(), 0);
    assert.equal(await page.locator(".workload-result").count(), 6);
    await page.locator(".workload-result > summary").first().click();
    await page.keyboard.press("Escape");
    await tab("Workloads").focus();
    await page.keyboard.press("End");
    assert.equal(await tab("Evidence and methodology").getAttribute("aria-selected"), "true");
    await page.keyboard.press("Home");
    assert.equal(await tab("Overview").getAttribute("aria-selected"), "true");
    for (const title of views) {
      await tab(title).click();
      assert.equal(await page.getByRole("tabpanel").count(), 1);
      assert.equal(await page.locator("html").evaluate(element => element.scrollWidth), width);
      if (title === "Workloads") assert.equal(await page.locator(".workload-result[open]").count(), 1);
      if (title === "Scenario lab") {
        await page.getByRole("button", { name: "Conservative", exact: true }).click();
        assert.equal(await page.getByTestId("frozen-baseline").innerText(), "$9,490.76/mo");
        await page.getByLabel("Chart scale").selectOption("individual");
      }
      if (title === "Model validation") {
        await page.getByRole("button", { name: "Open validation lab" }).click();
        const workload = page.getByRole("tabpanel").getByRole("combobox").first();
        await workload.selectOption({ label: "Student investigation summaries" });
        await page.getByText(/Both endpoints are identical/).waitFor();
        await workload.selectOption({ label: "Ticket classification" });
        await page.getByText("Compare answers manually", { exact: true }).click();
        const current = page.getByRole("textbox", { name: /Current answer/ });
        await current.fill("User test note");
        await tab("Workloads").click();
        await tab(title).click();
        assert.equal(await current.inputValue(), "User test note");
        await current.clear();
      }
      if (width === 1440 || (width === 390 && title === "Overview")) {
        await page.evaluate(() => globalThis.scrollTo(0, 0));
        await capture(page, `${title.toLowerCase().replaceAll(" ", "-")}-${width}`);
      }
    }
    await tab("Scenario lab").click();
    assert.equal(await page.getByRole("button", { name: "Conservative", exact: true }).getAttribute("aria-pressed"), "true");
    await page.getByRole("button", { name: "Print or save PDF" }).click();
    const print = page.getByRole("article", { name: "Printable optimization report" });
    await print.waitFor();
    assert.equal(await print.locator("#print-workloads + table tbody tr").count(), 6);
    assert.match(await print.locator(".print-metrics").innerText(), /\$9,490\.76/);
    process.stdout.write(`PASS ${width}px: intake review, six workloads, keyboard views, fixed baseline, manual validation and print parity\n`);
    await page.close();
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
