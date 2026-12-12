import { players, sources, type ScopeId } from "./football";
import type { PublishedData } from "./published-data";
import { playerEntity } from "./page-semantics";

export function comparisonDataset(data: PublishedData, scopeId: ScopeId, path: string, origin: string, scoring = false) {
  const scope = data.scopes[scopeId];
  const metrics = scope.metrics.filter(metric => metric.group === (scoring ? "scoring" : "overview"));
  const cutoff = scoring ? metrics.map(metric => metric.updatedThrough ?? data.baselineDate).sort().at(-1) ?? data.baselineDate : scope.updatedThrough;
  const url = new URL(path, origin).href;
  return {
    "@context": "https://schema.org", "@type": "Dataset", "@id": `${url}#comparison-dataset`,
    name: `${"Messi vs Ronaldo"} · ${scope.label}`,
    description: `${scope.description} ${scoring ? "Each scoring statistic lists its own coverage." : `${"Data cutoff: "} ${cutoff}.`}`,
    url: `${url}#comparison`, inLanguage: "en", version: data.datasetVersion,
    dateModified: cutoff, creator: { "@id": `${origin}/#publisher` }, isAccessibleForFree: true,
    // Reference the site's existing reuse terms, including third-party rights.
    license: new URL("/terms#using-the-content", origin).href,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    about: (["messi", "ronaldo"] as const).map(id => playerEntity(id, origin)),
    measurementTechnique: new URL("/methodology", origin).href,
    citation: [...new Set(metrics.flatMap(metric => metric.source))].map(id => new URL(sources[id].url, origin).href),
    variableMeasured: metrics.flatMap(metric => (["messi", "ronaldo"] as const).map(player => ({
      "@type": "PropertyValue", name: `${players[player].name} · ${metric.label}`,
      propertyID: `${new URL("/glossary", origin).href}#${metric.id}`,
      value: Number(metric.values[player].toFixed(metric.decimals ?? 0)), ...(metric.unit ? { unitText: metric.unit } : {}),
      description: `${metric.explanation} ${metric.coverage ?? scope.period}${metric.ratioInputs ? ` (${metric.ratioInputs.numerator[player]} ÷ ${metric.ratioInputs.denominator[player]} × 100).` : ""}`,
    }))),
  };
}
