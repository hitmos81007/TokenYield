import { describe, expect, it, vi } from "vitest";
import { catalog } from "../../src/domain/pricing/catalog";
import { createSnapshot } from "../../src/domain/reports/snapshot";
import { alertToken, alertTokenId, hasMeaningfulChange, manageAlert, processPriceAlerts, subscribe } from "../../src/server/reports/price-alerts";
import { isOperator } from "../../src/server/reports/operator";
import { publishInput } from "./fixture";

const base = "https://tokenyield.example";
const slug = "abcdefghijklmnopqrstuvwx";
const id = "c0000000-0000-4000-8000-000000000001";
const delivery = "d0000000-0000-4000-8000-000000000001";
const secret = "fixture".repeat(8);
const snapshot = createSnapshot(publishInput());
function runtime() {
  return { base, secret, alertTokenSecret: secret, clientIp: () => "192.0.2.5", alertMail: vi.fn().mockResolvedValue({ state: "accepted", messageId: "test" }),
    mail: null, repository: { rpc: vi.fn(), publish: vi.fn(), read: vi.fn().mockResolvedValue({ snapshot }), register: vi.fn(), finish: vi.fn() } };
}
function request(payload: unknown) {
  return new Request(base, { method: "POST", headers: { "Content-Type": "application/json", Origin: base }, body: JSON.stringify(payload) });
}
describe("price-alert endpoints", () => {
  it("requires a separate opt-in, then sends a confirmation link once", async () => {
    const config = runtime();
    const input = { slug, email: "sample@example.org", consent: true };
    expect((await subscribe(request({ ...input, consent: false }), config)).status).toBe(400);
    expect(config.repository.rpc).not.toHaveBeenCalled();
    config.repository.rpc.mockResolvedValueOnce({ status: "send", id, delivery }).mockResolvedValueOnce(true).mockResolvedValueOnce(true);
    expect((await subscribe(request(input), config)).status).toBe(200);
    expect(config.alertMail).toHaveBeenCalledWith(delivery, input.email, expect.objectContaining({
      text: expect.stringContaining("/alerts/confirm#" + alertToken(secret, "confirm", id)),
    }));
    config.repository.rpc.mockResolvedValueOnce({ status: "recorded" });
    expect((await subscribe(request(input), config)).status).toBe(200);
    expect(config.alertMail).toHaveBeenCalledOnce();
  });

  it("scopes confirmation and unsubscribe tokens by action and blocks tampered tokens", async () => {
    const config = runtime();
    const token = alertToken(secret, "unsubscribe", id);
    expect(alertTokenId(secret, "confirm", token)).toBeNull();
    expect((await manageAlert(request({ token: token.slice(0, -1) + "x" }), config, "unsubscribe")).status).toBe(400);
    expect(config.repository.rpc).not.toHaveBeenCalled();
    config.repository.rpc.mockResolvedValueOnce({ sample: true });
    expect((await manageAlert(request({ token }), config, "unsubscribe")).status).toBe(200);
    expect(config.repository.rpc).toHaveBeenCalledWith("manage_price_subscription", { p_id: id, p_confirm: false });
  });

  it("only sends a granted notification, links the original and new reports, and settles unknown without retry", async () => {
    const config = runtime();
    const old = { ...snapshot, catalogVersion: "usd-2026-12-15.2", savings: "0" };
    config.repository.rpc.mockResolvedValueOnce([{ id, slug, last_version: old.catalogVersion, original: old, previous: old }])
      .mockResolvedValueOnce({ status: "send", delivery, email: "fixture@example.org" }).mockResolvedValueOnce(true).mockResolvedValueOnce(true);
    config.alertMail.mockResolvedValueOnce({ state: "unknown", messageId: null });
    const result = await processPriceAlerts(config, null);
    expect(result).toMatchObject({ unknown: 1, catalog: catalog.version, accepted: 0 });
    expect(config.alertMail).toHaveBeenCalledOnce();
    const claimed = config.repository.rpc.mock.calls[1][1];
    expect(claimed.p_notify).toBe(true);
    expect(config.alertMail.mock.calls[0][2].text).toContain("/r/" + claimed.p_slug);
    expect(config.alertMail.mock.calls[0][2].text).toContain("/r/" + slug);
    expect(config.repository.rpc).toHaveBeenLastCalledWith("finish_price_delivery", { p_id: delivery, p_state: "unknown", p_message: null });
  });

  it("uses the exact $1 threshold and authenticates operator requests without leaking the secret", () => {
    expect(hasMeaningfulChange({ ...snapshot, savings: "0" }, { ...snapshot, savings: "0.99" })).toBe(false);
    expect(hasMeaningfulChange({ ...snapshot, savings: "1" }, { ...snapshot, savings: "0" })).toBe(true);
    const authorized = new Request(base, { headers: { Authorization: "Bearer " + secret } });
    expect(isOperator(authorized, secret)).toBe(true);
    expect(isOperator(authorized, secret + "different")).toBe(false);
    expect(isOperator(new Request(base), secret)).toBe(false);
  });
});
