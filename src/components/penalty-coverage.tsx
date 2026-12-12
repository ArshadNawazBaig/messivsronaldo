import Link from "@/components/public-link";
import { coverageLabel } from "@/lib/comparison-display";
import type { Metric } from "@/lib/football";

export function PenaltyCoverage({ metric }: { metric: Metric }) {
  if (!metric.ratioInputs) return null;
  const coverage = coverageLabel(metric.coverage);
  const { numerator, denominator } = metric.ratioInputs;
  const rows = [
    { label: "Penalty goals in this sample", values: numerator },
    { label: "Penalties taken", values: denominator },
    { label: "Unsuccessful attempts", values: { messi: denominator.messi - numerator.messi, ronaldo: denominator.ronaldo - numerator.ronaldo } },
    { label: "Penalty conversion", values: metric.values, percent: true },
  ];
  return <section className="panel penalty-coverage" aria-labelledby="penalty-sample-title" id="penalty-sample">
    <h2 id="penalty-sample-title">Conversion for the verified sample</h2>
    <p>Only penalties with both scored and attempted counts verified enter this calculation. Newer penalty goals may appear above without entering this sample. Shootouts are excluded.</p>
    <div className="stats-table-wrap"><table className="penalty-sample-table">
      <caption>Penalty attempts and conversion{coverage && ` · ${coverage}`}</caption>
      <thead><tr><th scope="col">Statistic</th><th scope="col">Messi</th><th scope="col">Ronaldo</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th>{(["messi", "ronaldo"] as const).map(player => <td key={player}>{row.values[player].toLocaleString("en-US", { minimumFractionDigits: row.percent ? 2 : 0, maximumFractionDigits: row.percent ? 2 : 0 })}{row.percent ? "%" : ""}</td>)}</tr>)}</tbody>
    </table></div>
    <p>Successful in-match penalties ÷ attempts × 100. Shootout kicks excluded.</p>
    <p className="penalty-inputs">{(["messi", "ronaldo"] as const).map(player => <span key={player}>{player === "messi" ? "Messi" : "Ronaldo"}: {numerator[player].toLocaleString("en-US")} ÷ {denominator[player].toLocaleString("en-US")} × 100 = {metric.values[player].toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>)}</p>
    <p><Link href="/updates">Published match updates</Link>{" · "}<Link href="/methodology">Sources &amp; counting rules</Link></p>
  </section>;
}
