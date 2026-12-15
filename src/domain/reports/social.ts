import type { Metadata } from "next";
import { CostDecimal as D } from "../engine/baseline";
import { usd } from "../../components/optimizer/format";
import type { PublicSnapshot } from "./contracts";

export function socialFigures(snapshot: PublicSnapshot) {
  return { annual: usd(new D(snapshot.annual)), monthly: usd(new D(snapshot.savings)), count: snapshot.workloads.length };
}

export function publicMetadata(snapshot: PublicSnapshot, url: string): Metadata {
  const figures = socialFigures(snapshot);
  const title = `${figures.annual} estimated annual savings · TokenYield`;
  const description = `Estimated ${figures.monthly} monthly public-rate savings across ${figures.count} ${figures.count === 1 ? "workload" : "workloads"}.`;
  const image = `${url}/opengraph-image`;
  return {
    title, description, robots: { index: false, follow: false }, referrer: "no-referrer", alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", images: [{ url: image, width: 1200, height: 630, alt: "TokenYield estimated annual and monthly savings" }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
