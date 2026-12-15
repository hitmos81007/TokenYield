import "@fontsource-variable/inter/wght.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "TokenYield | LLM Cost Optimizer",
  description: "Explore the foundation for transparent, evidence-backed LLM cost optimization.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
