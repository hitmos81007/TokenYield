import type { KeyboardEvent, ReactNode } from "react";

export const reportViews = [
  ["overview", "Overview"], ["workloads", "Workloads"], ["scenario", "Scenario lab"],
  ["validation", "Model validation"], ["actions", "Action plan"], ["evidence", "Evidence and methodology"],
] as const;
export type ReportView = typeof reportViews[number][0];

export function ReportTabs({ view, select }: { view: ReportView; select: (view: ReportView) => void }) {
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = reportViews.length - 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? last :
      event.key === "ArrowRight" ? (index + 1) % reportViews.length :
      event.key === "ArrowLeft" ? (index + last) % reportViews.length : null;
    if (next === null) return;
    event.preventDefault();
    const id = reportViews[next][0];
    select(id);
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`#report-tab-${id}`)?.focus();
  }
  return <div className="workspace-tabs" role="tablist" aria-label="Report views">
    {reportViews.map(([id, label], index) => <button key={id} type="button" role="tab"
      id={`report-tab-${id}`} aria-controls={`report-panel-${id}`} aria-selected={view === id}
      tabIndex={view === id ? 0 : -1} onClick={() => select(id)} onKeyDown={event => navigate(event, index)}>{label}</button>)}
  </div>;
}

export function ReportPanel({ id, active, children }: { id: ReportView; active: ReportView; children: ReactNode }) {
  return <section id={`report-panel-${id}`} role="tabpanel" aria-labelledby={`report-tab-${id}`}
    className="workspace-panel report-stack" hidden={active !== id} tabIndex={0}>{children}</section>;
}
