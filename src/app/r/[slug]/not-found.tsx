import Link from "next/link";

export default function MissingReport() {
  return <section className="opt-card opt-placeholder">
    <h1>This shared report is unavailable</h1><p>The link may be incorrect or the report may have been removed.</p>
    <Link href="/optimize" className="action action--primary">Analyze my workloads</Link>
  </section>;
}
