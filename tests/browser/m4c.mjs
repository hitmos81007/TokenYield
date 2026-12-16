import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import console from "node:console";
import { once } from "node:events";
import { createServer } from "node:http";
import { join } from "node:path";
import process from "node:process";
import { chromium } from "playwright-core";

const base = process.env.TOKENYIELD_URL ?? "http://127.0.0.1:3000";
const shots = process.env.TOKENYIELD_SCREENSHOTS;
const browser = await chromium.launch({ channel: "chrome" });
const host = createServer((_request, response) => {
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  response.end('<!doctype html><html lang="en"><title>Independent calculator test</title><meta name="viewport" content="width=device-width,initial-scale=1"><h1>Independent test article</h1><script src="' + base + '/widget.js" defer></script></html>');
});
host.listen(0, "127.0.0.1");
await once(host, "listening");
const independent = "http://127.0.0.1:" + host.address().port;
try {
  for (const width of [360, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [];
    const widgetNetwork = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", log => { if (log.type() === "error") errors.push(log.text()); });
    page.on("request", request => {
      if (request.url().startsWith(base) && request.url().includes("/api/")) widgetNetwork.push(request.url());
    });
    await page.goto(independent);
    const iframe = page.locator('iframe[title="TokenYield monthly LLM cost calculator"]');
    const widget = iframe.contentFrame();
    await widget.getByRole("heading", { name: "What would this workload cost?" }).waitFor();
    await widget.getByLabel("Provider", { exact: true }).selectOption("openai");
    await widget.getByLabel("Model", { exact: true }).selectOption("openai-sol");
    await widget.getByLabel("Average input tokens").fill("750");
    await widget.getByLabel("Average output tokens").fill("250");
    await widget.getByText("$40.00", { exact: true }).waitFor();
    await widget.getByLabel("Average input tokens").fill("272001");
    await widget.getByText(/Documented rates differ/).waitFor();
    assert.deepEqual(widgetNetwork, []);
    assert.ok(!(await iframe.getAttribute("sandbox")).includes("allow-same-origin"));
    assert.equal(await widget.locator("html").evaluate(el => el.scrollWidth <= el.clientWidth), true);
    assert.equal(await widget.getByRole("link", { name: "Open the full optimizer" }).getAttribute("target"), "_blank");
    assert.equal((await context.request.get(base + "/widget")).headers()["x-frame-options"], undefined);
    for (const route of ["/", "/optimize", "/models", "/embed"]) {
      const response = await context.request.get(base + route);
      assert.equal(response.headers()["x-frame-options"], "DENY", route);
      assert.match(response.headers()["content-security-policy"], /frame-ancestors 'none'/, route);
    }

    await page.goto(base + "/embed");
    const embed = page.getByLabel("Embed code");
    assert.match(await embed.inputValue(), /https:\/\/credex-swart\.vercel\.app\/widget\.js/);
    await page.getByRole("button", { name: "Copy embed code" }).focus();
    assert.ok(await page.getByRole("button", { name: "Copy embed code" }).evaluate(el => el.matches(":focus-visible")));
    assert.equal(await page.locator("html").evaluate(el => el.scrollWidth), width);
    if (shots && width === 1440) await page.screenshot({ path: join(shots, "m4c-embed-desktop.png") });
    if (shots && width === 390) {
      await page.goto(independent);
      await widget.getByLabel("Model", { exact: true }).selectOption("openai-sol");
      await widget.getByText("$50.00", { exact: true }).waitFor();
      await page.screenshot({ path: join(shots, "m4c-widget-mobile.png") });
    }

    await page.goto(base + "/alerts/unsubscribe#test-fragment");
    let acted = false;
    await page.route("**/api/alerts/unsubscribe", async route => {
      acted = true;
      assert.deepEqual(route.request().postDataJSON(), { token: "test-fragment" });
      await route.fulfill({ json: { message: "You are unsubscribed from these price alerts." } });
    });
    assert.equal(acted, false);
    await page.getByRole("button", { name: "Unsubscribe", exact: true }).click();
    await page.getByRole("status").getByText("You are unsubscribed from these price alerts.").waitFor();
    assert.ok(acted && !page.url().includes("#"));

    await page.goto(base + "/optimize");
    await page.getByRole("button", { name: "Import CSV", exact: true }).click();
    await page.getByLabel("Choose a usage CSV", { exact: true }).setInputFiles({
      name: "synthetic.csv", mimeType: "text/csv",
      buffer: Buffer.from("provider,model,requests,input_tokens,output_tokens\r\nopenai,gpt-6.2-sol,1000,272001000,1000000\r\n"),
    });
    await page.getByRole("button", { name: "Review imported workloads" }).click();
    await page.getByLabel("Task type", { exact: true }).selectOption("chat");
    await page.getByLabel("Quality requirement", { exact: true }).selectOption("capable");
    await page.getByRole("checkbox", { name: /one representative month/ }).check();
    await page.getByRole("button", { name: "Use reviewed workloads" }).click();
    await page.getByRole("button", { name: "Calculate optimization" }).click();
    const warning = page.getByRole("complementary", { name: "Pricing uncertainty" });
    await warning.getByText("OpenAI long-context pricing is disputed.").waitFor();
    assert.match(await warning.innerText(), /\$1,103\.00–\$1,108\.00/);
    if (shots && width === 390) await page.screenshot({ path: join(shots, "m4c-pricing-mobile.png"), fullPage: false });
    await page.getByRole("button", { name: "Open validation lab" }).click();
    await page.getByText(/This exact pair is unavailable/).waitFor();
    assert.equal(await page.locator("html").evaluate(el => el.scrollWidth), width);
    if (shots && width === 1440) {
      await page.getByRole("heading", { name: "Validate model answers" }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(shots, "m4c-validation-desktop.png") });
    }
    assert.deepEqual(errors, []);
    console.log("M4C browser verification passed at " + width + "px");
    await context.close();
  }
} finally {
  host.close();
  await browser.close();
}
