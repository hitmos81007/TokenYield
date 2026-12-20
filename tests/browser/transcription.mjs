import assert from "node:assert/strict";
import process from "node:process";
import { chromium } from "playwright-core";

const base = process.env.TOKENYIELD_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "chrome", args: ["--use-fake-device-for-media-stream"] });
const transcript = "Synthetic workload transcript";
try {
  const context = await browser.newContext({ permissions: ["microphone"], viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let uploads = 0;
  let intake = 0;
  await page.route("**/api/transcription", async route => {
    if (route.request().method() === "GET") return route.fulfill({ json: { enabled: true } });
    uploads++;
    const body = route.request().postDataBuffer();
    assert.equal(body.toString("ascii", 0, 4), "RIFF");
    assert.equal(body.toString("ascii", 8, 16), "WAVEfmt ");
    assert.equal(body.readUInt32LE(24), 16_000);
    assert.ok(body.length > 44 && body.length <= 960_044);
    assert.equal(route.request().headers()["x-tokenyield-audio-consent"], "yes");
    return route.fulfill({ json: { code: "ok", text: transcript } });
  });
  await page.route("**/api/intake", route => {
    intake++;
    return route.fulfill({ status: 503, json: { status: "fallback", code: "disabled", message: "AI fixture unavailable." } });
  });
  await page.goto(base + "/optimize");
  await page.getByRole("button", { name: "Describe your workload", exact: true }).click();
  await page.getByText("Microphone recording alternative", { exact: true }).click();
  await page.getByRole("button", { name: "Start microphone recording" }).click();
  await page.getByText("Recording…", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Discard recording or transcript" }).click();
  assert.equal(uploads, 0);
  await page.getByRole("button", { name: "Start microphone recording" }).click();
  await page.getByText("Recording…", { exact: true }).waitFor();
  // A real AudioWorklet captures from Chrome's synthetic media device.
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Stop recording" }).click();
  const upload = page.getByRole("button", { name: "Send audio to Groq" });
  await upload.waitFor();
  assert.equal(await upload.isEnabled(), false);
  await page.getByRole("checkbox", { name: /authorize sending this recording/ }).check();
  await upload.click();
  const review = page.getByLabel("Review Groq transcript");
  assert.equal(await review.inputValue(), transcript);
  await review.fill("Edited synthetic transcript");
  await page.getByRole("button", { name: "Add Groq transcript to description" }).click();
  assert.equal(await page.getByLabel("Workload description").inputValue(), "Edited synthetic transcript");
  assert.equal(uploads, 1);
  assert.equal(intake, 0);
  assert.equal(await page.locator("html").evaluate(el => el.scrollWidth), 390);
  assert.deepEqual(errors, []);
  process.stdout.write("PASS Chrome synthetic microphone, explicit upload consent, editable transcript, and isolated intake.\n");
} finally {
  await browser.close();
}
