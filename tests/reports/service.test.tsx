import { describe, expect, it, vi } from "vitest";
import { CostDecimal } from "../../src/domain/engine/baseline";
import { savingsBand } from "../../src/domain/engine/report-view";
import { publicSnapshotSchema, slugSchema } from "../../src/domain/reports/contracts";
import { createSnapshot } from "../../src/domain/reports/snapshot";
import { publicMetadata } from "../../src/domain/reports/social";
import { brevoAdapter, reportEmail } from "../../src/server/reports/email";
import { reportRepository } from "../../src/server/reports/repository";
import { handleLead, handlePublish, reportSlug } from "../../src/server/reports/service";
import { reportImage } from "../../src/components/optimizer/report-image";
import { publishInput, workload } from "./fixture";

const base = "https://tokenyield.example";
const slug = "ABCDEFGHIJKLMNOPQRSTUVWX";
const url = new URL(`/r/${slug}`, base);
const now = "2026-12-15T00:00:00+00:00";
const lead = { slug, email: "Person@example.org", consent: true, intent: "report_email", idempotencyKey: "1e4d2f0b-d184-4fba-af15-767a0bc24299" };
const published = { status: "ok", createdAt: now, slug } as const;
const input = publishInput();
const snapshot = createSnapshot(input);

function request(body: unknown, origin = base) {
  return new Request(base, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
}

function configuration() {
  return {
    base, secret: "P".repeat(32), clientIp: vi.fn((): string | null => "192.0.2.20"),
    mail: vi.fn().mockResolvedValue({ state: "accepted", messageId: "provider-test" }),
    alertMail: null, alertTokenSecret: null,
    repository: { rpc: vi.fn(), publish: vi.fn().mockResolvedValue(published), read: vi.fn(), register: vi.fn(), finish: vi.fn().mockResolvedValue(true) },
  };
}

describe("server report publication", () => {
  it("recomputes known public-list cost, omits names and identifiers, and preserves the baseline with a changed scenario", async () => {
    expect(snapshot.current).toBe("240");
    const requestInput = { ...input, assumptions: { proposals: [{ ...input.assumptions.proposals[0], hit: 100, batch: 100, quality: "frontier" as const }], meterline: true } };
    const runtime = configuration();
    const response = await handlePublish(request(requestInput), runtime);
    expect(await response.json()).toMatchObject({ url: url.href });
    const uploaded = runtime.repository.publish.mock.calls[0][3];
    expect(uploaded.current).toBe(snapshot.current);
    expect(uploaded.workloads[0].original.quality).toBe("economy");
    expect(uploaded.workloads[0].proposal.quality).toBe("frontier");
    expect(uploaded.meterline.percent).toBe(20);
    expect(JSON.stringify(uploaded)).not.toMatch(/Confidential|private-identifier|email|subject/i);
    expect(publicSnapshotSchema.safeParse({ ...uploaded, lead: { email: "person@example.org" } }).success).toBe(false);
  });

  it.each([
    { ...input, current: 0 }, { ...input, publishConsent: false }, { ...input, rawDescription: "private" },
    { ...input, assumptions: { proposals: [], meterline: false } }, { ...input, lines: [{ ...workload, modelId: "unknown" }] },
  ])("rejects invalid or tampered publication before storage", async (body) => {
    const runtime = configuration();
    expect((await handlePublish(request(body), runtime)).status).toBe(400);
    expect(runtime.repository.publish).not.toHaveBeenCalled();
  });

  it("rejects stale evidence, an untrusted origin or IP, and an oversized body", async () => {
    const runtime = configuration();
    expect((await handlePublish(request({ ...input, qualityVersion: "stale" }), runtime)).status).toBe(409);
    expect((await handlePublish(request(input, "https://elsewhere.example"), runtime)).status).toBe(403);
    expect((await handlePublish(request({ a: "a".repeat(33_000) }), runtime)).status).toBe(413);
    runtime.clientIp.mockReturnValue(null);
    expect((await handlePublish(request(input), runtime)).status).toBe(503);
    expect(runtime.repository.publish).not.toHaveBeenCalled();
  });

  it("maps storage limits and conflicts and keeps public slugs independent of identity", async () => {
    const runtime = configuration();
    runtime.repository.publish.mockResolvedValueOnce({ status: "limited" }).mockResolvedValueOnce({ status: "conflict" });
    expect((await handlePublish(request(input), runtime)).status).toBe(429);
    expect((await handlePublish(request(input), runtime)).status).toBe(409);
    const slugs = Array.from({ length: 128 }, reportSlug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.every(value => slugSchema.safeParse(value).success && Buffer.from(value, "base64url").byteLength === 18)).toBe(true);
  });

  it("reads missing reports without inventing a snapshot and rejects unexpected private fields", async () => {
    const transport = vi.fn().mockResolvedValueOnce(Response.json(null)).mockResolvedValueOnce(Response.json({ snapshot, createdAt: now, private: true }));
    const repository = reportRepository({ base, key: "test-key" }, transport);
    expect(await repository.read(slug)).toBeNull();
    await expect(repository.read(slug)).rejects.toThrow();
    expect(transport.mock.calls[0][0].pathname).toBe("/rest/v1/rpc/read_public_report");
  });
});

describe("lead consent and transactional delivery", () => {
  it.each([{ consent: false }, { email: "not-an-address" }, { company: "x".repeat(101) }, { arbitrarySubject: "spam" }, { slug: "invalid" }])(
    "rejects invalid or unauthorized email fields", async fields => {
      const runtime = configuration();
      expect((await handleLead(request({ ...lead, ...fields }), runtime)).status).toBe(400);
      expect(runtime.repository.register).not.toHaveBeenCalled();
    },
  );

  it("gates email capability separately and preserves non-email interest", async () => {
    const runtime = configuration();
    runtime.repository.register.mockResolvedValue({ status: "recorded", state: "disabled" });
    expect((await handleLead(request(lead), { ...runtime, mail: null })).status).toBe(503);
    const response = await handleLead(request({ ...lead, intent: "call_interest" }), { ...runtime, mail: null });
    expect(await response.json()).toEqual({ status: "recorded", emailStatus: "disabled", reportUrl: url.href });
    expect(runtime.mail).not.toHaveBeenCalled();
  });

  it("sends once after a durable claim, normalizes addresses, and does not resend on an ambiguous retry", async () => {
    const runtime = configuration();
    const deliveryId = "db590b42-c75a-40c7-98ac-b2588c3371a2";
    runtime.repository.register.mockResolvedValueOnce({ status: "send", deliveryId, snapshot }).mockResolvedValueOnce({ status: "recorded", state: "unknown" });
    runtime.mail.mockRejectedValueOnce(new Error("Ambiguous transport timeout"));
    expect(await (await handleLead(request(lead), runtime)).json()).toMatchObject({ emailStatus: "unknown" });
    expect(runtime.repository.finish).toHaveBeenCalledWith(deliveryId, { state: "unknown", messageId: null });
    expect(await (await handleLead(request(lead), runtime)).json()).toMatchObject({ emailStatus: "unknown" });
    expect(runtime.mail).toHaveBeenCalledExactlyOnceWith(deliveryId, "person@example.org", snapshot, url);
    expect(runtime.repository.register.mock.calls[0][3]).toMatch(/^[a-f0-9]{64}$/);
  });

  it("does not send for a missing report, rate limit, duplicate or storage failure", async () => {
    const runtime = configuration();
    runtime.repository.register.mockResolvedValueOnce({ status: "missing" }).mockResolvedValueOnce({ status: "limited" })
      .mockResolvedValueOnce({ status: "duplicate" }).mockRejectedValueOnce(new Error("database"));
    expect((await handleLead(request(lead), runtime)).status).toBe(404);
    expect((await handleLead(request(lead), runtime)).status).toBe(429);
    expect(await (await handleLead(request(lead), runtime)).json()).toMatchObject({ emailStatus: "unchanged" });
    expect((await handleLead(request(lead), runtime)).status).toBe(503);
    expect(runtime.mail).not.toHaveBeenCalled();
  });

  it("uses a fixed sender and template with one provider idempotency key and records rejection and uncertainty", async () => {
    const delivery = "dab41208-a210-4c95-b780-8409fcbd92bc";
    const messageId = "<201798300811.5787683@relay.domain.com>";
    const transport = vi.fn().mockResolvedValueOnce(Response.json({ messageId }, { status: 201 }))
      .mockResolvedValueOnce(Response.json({}, { status: 403 })).mockResolvedValueOnce(Response.json({}, { status: 502 }))
      .mockResolvedValueOnce(Response.json({ unexpected: true }));
    const send = brevoAdapter({ key: "test-key", from: "reports@example.org" }, transport);
    expect(await send(delivery, "one@example.org", snapshot, url)).toEqual({ state: "accepted", messageId });
    expect(await send("delivery-2", "one@example.org", snapshot, url)).toMatchObject({ state: "failed" });
    expect(await send("delivery-3", "one@example.org", snapshot, url)).toMatchObject({ state: "unknown" });
    expect(await send("delivery-4", "one@example.org", snapshot, url)).toMatchObject({ state: "unknown" });
    const [endpoint, options] = transport.mock.calls[0];
    expect(endpoint).toBe("https://api.brevo.com/v3/smtp/email");
    expect(options.headers).toMatchObject({ "api-key": "test-key" });
    expect(options.headers).not.toHaveProperty("Authorization");
    expect(options.signal).toBeInstanceOf(AbortSignal);
    const template = reportEmail(snapshot, url);
    expect(JSON.parse(options.body)).toEqual({ sender: { email: "reports@example.org", name: "TokenYield" }, to: [{ email: "one@example.org" }],
      subject: template.subject, htmlContent: template.html, textContent: template.text, headers: { idempotencyKey: delivery } });
    expect(reportEmail(snapshot, url).text).toContain(url.href);
    expect(reportEmail(snapshot, url).html).not.toMatch(/Confidential|private-identifier|one@example/i);
  });

  it.each([
    [Response.json({ code: "duplicate_parameter" }, { status: 400 }), "unknown"],
    [Response.json({ code: "invalid_parameter" }, { status: 400 }), "failed"],
    [Response.json({ messageId: "<invalid id@relay.example>" }, { status: 201 }), "unknown"],
    [Response.json({ id: "legacy-provider-id" }, { status: 201 }), "unknown"],
  ])("keeps a single Brevo attempt and reports %s as %s", async (response, state) => {
    const transport = vi.fn().mockResolvedValue(response);
    const send = brevoAdapter({ key: "test-key", from: "reports@example.org" }, transport);
    expect(await send("dab41208-a210-4c95-b780-8409fcbd92bc", "one@example.org", snapshot, url)).toEqual({ state, messageId: null });
    expect(transport).toHaveBeenCalledOnce();
  });

  it("retains an ambiguous timeout without retrying a send", async () => {
    const transport = vi.fn().mockRejectedValue(new DOMException("Deadline elapsed", "TimeoutError"));
    const send = brevoAdapter({ key: "test-key", from: "reports@example.org" }, transport);
    expect(await send("dab41208-a210-4c95-b780-8409fcbd92bc", "one@example.org", snapshot, url)).toEqual({ state: "unknown", messageId: null });
    expect(transport).toHaveBeenCalledOnce();
  });

  it.each([[49.99, "efficient"], [50, "standard"], [1000, "standard"], [1000.01, "meterline"]])("classifies $%s of public savings", (n, band) => {
    expect(savingsBand(new CostDecimal(n))).toBe(band);
  });
});

it("uses stored results for social tags and different 1200×630 PNG images", async () => {
  const revised = createSnapshot(publishInput({ ...workload, requests: 50_000 }));
  const metadata = publicMetadata(snapshot, url.href);
  expect(metadata).toMatchObject({ robots: { index: false, follow: false }, twitter: { card: "summary_large_image" }, openGraph: { images: [{ url: `${url.href}/opengraph-image` }] } });
  expect(publicMetadata(revised, url.href).title).not.toBe(metadata.title);
  const image = reportImage(snapshot);
  const other = reportImage(revised);
  expect(image.headers.get("Content-Type")).toBe("image/png");
  const bytes = Buffer.from(await image.arrayBuffer());
  expect(bytes.readUInt32BE(16)).toBe(1200);
  expect(bytes.readUInt32BE(20)).toBe(630);
  expect(Buffer.from(await other.arrayBuffer()).equals(bytes)).toBe(false);
  const missing = reportImage(null);
  expect(missing.status).toBe(404);
  await missing.arrayBuffer();
}, 30_000);
