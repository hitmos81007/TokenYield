import { createHash, timingSafeEqual } from "node:crypto";

export function isOperator(request: Request, secret: string | undefined) {
  const match = /^Bearer ([\x21-\x7e]{32,256})$/.exec(request.headers.get("authorization") ?? "");
  if (!match || !secret || secret.length < 32) return false;
  const digest = (input: string) => createHash("sha256").update(input).digest();
  return timingSafeEqual(digest(match[1]), digest(secret));
}
