import { Buffer } from "node:buffer";
import { describe, expect, it, vi } from "vitest";
import { reportRuntime } from "../../src/server/reports/config";

vi.mock("server-only", () => ({}));

const claims = Buffer.from('{"role":"service_role"}').toString("base64url");
const config: NodeJS.ProcessEnv = {
  NODE_ENV: "test",
  APP_BASE_URL: "https://tokenyield.example.org",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: `dummy-header.${claims}.dummy-signature`,
  REPORTS_ENABLED: "true",
  REPORTS_INGRESS_VERIFIED: "true",
  VERCEL: "1",
  IP_HASH_SECRET: "test-hmac-secret-that-is-at-least-32-characters",
  EMAIL_PROVIDER: "brevo",
  EMAIL_ENABLED: "true",
  EMAIL_SENDER_VERIFIED: "true",
  EMAIL_FROM: "reports@example.org",
  EMAIL_API_KEY: "test-brevo-key-never-used-on-network",
};

describe("Brevo environment gates", () => {
  it("selects the adapter only for an enabled, verified Brevo sender", () => {
    expect(reportRuntime(config)?.mail).toBeTypeOf("function");
  });

  it.each([
    { EMAIL_PROVIDER: undefined }, { EMAIL_PROVIDER: "resend" }, { EMAIL_ENABLED: "false" },
    { EMAIL_SENDER_VERIFIED: "false" }, { EMAIL_API_KEY: undefined }, { EMAIL_FROM: "invalid" },
  ])("keeps publishing available and email disabled with a missing or invalid setting", overrides => {
    expect(reportRuntime({ ...config, ...overrides })?.mail).toBeNull();
  });

  it("prevents all writes when trusted deployment ingress is unverified", () => {
    expect(reportRuntime({ ...config, REPORTS_INGRESS_VERIFIED: "false" })).toBeNull();
  });
});
