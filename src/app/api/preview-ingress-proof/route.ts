import { createHmac } from "node:crypto";
import { platformIp } from "../../../server/intake/service";

const page = `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Protected ingress verification</title>
<h1>Protected ingress verification</h1>
<button type="button">Run header verification</button>
<p role="status">Ready</p>
<script>
const result = document.querySelector('[role=status]');
const button = document.querySelector('button');
button.onclick = async () => {
  button.disabled = true;
  result.textContent = 'Running';
  const sample = crypto.randomUUID();
  const read = async (sampleId, headers) => {
    const reply = await fetch('?sample=' + sampleId, {headers, cache:'no-store'});
    if (!reply.ok) throw Error('Ingress proof did not return a valid result');
    return (await reply.json()).sample;
  };
  try {
    const normal = await read(sample);
    const forward = await read(sample, {'x-forwarded-for':'192.0.2.21','x-real-ip':'192.0.2.22','forwarded':'for=192.0.2.23'});
    const platform = await read(sample, {'x-vercel-forwarded-for':'198.51.100.24'});
    const conflicting = await read(sample, {'x-forwarded-for':'203.0.113.25','x-vercel-forwarded-for':'198.51.100.26'});
    const control = await read(crypto.randomUUID());
    result.textContent = JSON.stringify({
      trustedValuePresent: typeof normal === 'string' && normal.length === 64,
      arbitraryHeadersIgnored: normal === forward,
      platformHeaderOverrideIgnored: normal === platform,
      conflictingHeadersIgnored: normal === conflicting,
      nonceControl: normal !== control,
    });
  } catch (error) {
    result.textContent = error.message;
  } finally { button.disabled = false; }
};
</script></html>`;

export function GET(request: Request) {
  const secret = process.env.IP_HASH_SECRET;
  if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== "codex/m3-verification" ||
    !secret || secret.length < 32) return new Response(null, { status: 404 });

  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  const sample = new URL(request.url).searchParams.get("sample");
  if (sample === null) return new Response(page, { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
  if (!/^[\da-f-]{36}$/.test(sample)) return new Response(null, { status: 400, headers });
  const ip = platformIp(request, process.env.VERCEL === "1");
  if (!ip) return new Response(null, { status: 422, headers });
  return Response.json({ sample: createHmac("sha256", secret).update(`m3b-ingress:${sample}:${ip}`).digest("hex") }, { headers });
}
