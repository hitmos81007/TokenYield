import { ImageResponse } from "next/og";
import type { PublicSnapshot } from "../../domain/reports/contracts";
import { socialFigures } from "../../domain/reports/social";

export function reportImage(snapshot: PublicSnapshot | null) {
  const figures = snapshot ? socialFigures(snapshot) : null;
  return new ImageResponse(<div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: 62,
    background: "#F8FAF9", color: "#18181B", borderTop: "12px solid #047857" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16, fontWeight: 700, fontSize: 36 }}>
      <span style={{ background: "#047857", color: "white", borderRadius: 14, padding: "8px 14px", fontSize: 28 }}>TY</span> TokenYield
    </div>
    <div style={{ display: "flex", flexDirection: "column", background: "white", border: "2px solid #E4E4E7", borderRadius: 30, padding: "36px 46px", marginTop: 36 }}>
      <div style={{ color: "#52525B", fontSize: 30 }}>Estimated annual public-rate savings</div>
      <div style={{ color: "#047857", fontWeight: 700, fontSize: figures && figures.annual.length > 14 ? 66 : 94, margin: "8px 0 12px" }}>{figures?.annual ?? "Report unavailable"}</div>
      <div style={{ color: "#52525B", fontSize: 29 }}>{figures ? `${figures.monthly} monthly savings across ${figures.count} ${figures.count === 1 ? "workload" : "workloads"}` : "Run a new estimate at TokenYield."}</div>
    </div>
    <div style={{ color: "#52525B", fontSize: 23, marginTop: 34 }}>LLM cost optimization · Based on the report’s assumptions and dated prices</div>
  </div>, { width: 1200, height: 630, status: figures ? 200 : 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
