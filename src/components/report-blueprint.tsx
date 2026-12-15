import { ArrowDown, FileText, Layers, ListChecks, ShieldCheck, Tags } from "lucide-react";
import { Card } from "./ui";

const reportInputs = [
  { icon: Layers, label: "Workload", detail: "Request volume & token usage" },
  { icon: Tags, label: "Pricing", detail: "Published model rates" },
  { icon: ShieldCheck, label: "Quality", detail: "Task fit & evidence" },
];

export function ReportBlueprint() {
  return (
    <section id="blueprint" className="blueprint" aria-labelledby="blueprint-heading" tabIndex={-1}>
      <Card className="blueprint-card">
        <div className="blueprint-header">
          <span className="icon-tile icon-tile--brand"><FileText size={19} aria-hidden="true" /></span>
          <div>
            <h2 id="blueprint-heading">Optimization report</h2>
            <p>Design preview</p>
          </div>
        </div>
        <div className="blueprint-body">
          <ul className="blueprint-inputs" aria-label="Planned report inputs">
            {reportInputs.map(({ icon: Icon, label, detail }) => (
              <li key={label}>
                <span className="icon-tile"><Icon size={17} aria-hidden="true" /></span>
                <strong>{label}</strong>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
          <div className="blueprint-connector" aria-hidden="true"><ArrowDown size={15} /></div>
          <div className="blueprint-output">
            <span className="icon-tile icon-tile--brand"><ListChecks size={20} aria-hidden="true" /></span>
            <div>
              <strong>Prioritized action plan</strong>
              <p>Savings, trade-offs and what to test first</p>
            </div>
          </div>
        </div>
        <p className="blueprint-note">This preview contains no financial data.</p>
      </Card>
    </section>
  );
}
