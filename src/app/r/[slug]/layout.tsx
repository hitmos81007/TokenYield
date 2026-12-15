import type { ReactNode } from "react";
import OptimizeLayout from "@/app/optimize/layout";

export default function PublicReportLayout({ children }: { children: ReactNode }) {
  return <OptimizeLayout>{children}</OptimizeLayout>;
}
