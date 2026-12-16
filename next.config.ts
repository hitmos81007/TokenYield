import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path((?!widget$|widget\\.js$).*)", headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
      ] },
      { source: "/widget", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors https: http:" }] },
      { source: "/_next/static/media/:font(inter-.*\\.woff2)", headers: [
        { key: "Access-Control-Allow-Origin", value: "*" },
      ] },
    ];
  },
};

export default config;
