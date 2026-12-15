import "server-only";
import { cache } from "react";
import { slugSchema } from "../../domain/reports/contracts";
import { reportStorage } from "./config";

export const findPublicReport = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success) return null;
  const runtime = reportStorage();
  if (!runtime) return null;
  try {
    const report = await runtime.repository.read(slug);
    return report ? { ...report, url: new URL(`/r/${slug}`, runtime.base).href } : null;
  } catch {
    return null;
  }
});
