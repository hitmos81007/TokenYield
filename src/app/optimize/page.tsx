import type { Metadata } from "next";
import { Calculator } from "lucide-react";
import { WorkloadBuilder } from "@/components/optimizer/workload-builder";

export const metadata: Metadata = { title: "Workload builder · TokenYield" };

export default function OptimizePage() {
  return <>
    <header className="optimizer-title">
      <span className="opt-title-icon"><Calculator size={23} aria-hidden="true" /></span>
      <div><h1>Workload builder</h1><p>Add the models and request volumes you use today. Compare changes against your quality needs.</p></div>
    </header>
    <WorkloadBuilder />
  </>;
}
