"use client";
import { StatImageButton } from "@/components/admin-stat-export";
import { useFootballData } from "@/components/data-provider";
import { GoalRace } from "./goal-race";
import { comparisonFocus, type FocusMetric } from "@/lib/comparison-focus";
import { AdditionalCard, ComparisonCard, FeaturedStat } from "./comparison-card";
import { comparisonMetrics, displayModes, formatStat } from "@/lib/comparison-display";

import { ComparisonChart } from "@/components/record-charts";
import { PenaltyCoverage } from "@/components/penalty-coverage";
import { Select } from "@/components/ui/select";
import { ComparisonOptions } from "@/components/comparison-options";
import Link from "@/components/public-link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Globe2,
  Info,
  Link2,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  getGoalValues,
  isScope,
  players,
  scopeIds,
  sources,
  type GoalMode,
  type MetricGroup,
  type Metric,
  type PlayerId,
  type ScopeId,
} from "@/lib/football";
export function Comparison({
  initialScope = "career",
  compact = false,
  initialGroup = "overview",
  focusMetric,
  homepage = false,
  children,
}: {
  children?: ReactNode;
  homepage?: boolean;
  focusMetric?: FocusMetric;
  initialScope?: ScopeId;
  compact?: boolean;
  initialGroup?: MetricGroup | "all";
}) {
  const { scopes, coverageNote, snapshotDate, baselineDate } = useFootballData();
  const [scopeId, setScopeId] = useState<ScopeId>(initialScope);
  const [mode, setMode] = useState<GoalMode>("total");
  const [group, setGroup] = useState<MetricGroup | "all">(initialGroup);
  const [copied, setCopied] = useState(false);
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const scope = scopes[scopeId];
  const tableFirst = initialScope === "international" || focusMetric === "penalties";
  const conversion = scope.metrics.find((metric) => metric.id === "penalty-conversion");
  const goals = getGoalValues(scope, mode);
  const focus = focusMetric ? comparisonFocus(scope, focusMetric, baselineDate, snapshotDate) : undefined;
  const summarySources = (focus?.source ?? scope.source).filter(
    (id) => !homepage || !sources[id].url.includes("messivsronaldo.app")
  );
  // Keep breakdown-specific coverage; the general update date lives in the footer.
  const coveragePeriod = focus && focus.period !== scope.period ? focus.period : undefined;
  const details = useRef<HTMLDetailsElement>(null);
  const shareTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const requestedScope = params.get("scope");
      const selected = isScope(requestedScope) ? requestedScope : initialScope;
      setScopeId(selected);
      setMode(
        focusMetric
          ? "total"
          : params.get("mode") === "per-90"
          ? "per-90"
          : params.get("mode") === "per-game"
          ? "per-game"
          : "total"
      );
      setGroup(
        params.get("view") === "overview"
          ? "overview"
          : params.get("view") === "scoring"
          ? "scoring"
          : params.get("view") === "all"
          ? "all"
          : initialGroup
      );
      setOnlyDifferences(params.get("different") === "1");
      // Shared filters that only appear in All stats should be visible on arrival.
      if (
        details.current &&
        (params.get("mode") === "per-game" ||
          params.has("different") ||
          (params.has("view") && params.get("view") !== initialGroup))
      ) {
        details.current.open = true;
      }
    };
    restore();
    window.addEventListener("hashchange", restore);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("popstate", restore);
      if (shareTimer.current) clearTimeout(shareTimer.current);
    };
  }, [initialScope, initialGroup, focusMetric]);
  function update(nextScope: ScopeId, nextMode = mode, differences = onlyDifferences, nextGroup = group) {
    const safeMode = focusMetric ? "total" : nextMode;
    setScopeId(nextScope);
    setMode(safeMode);
    setOnlyDifferences(differences);
    setGroup(nextGroup);
    const params = new URLSearchParams({ scope: nextScope, mode: safeMode, view: nextGroup });
    if (differences) params.set("different", "1");
    window.history.pushState(null, "", `#${params.toString()}`);
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      if (shareTimer.current) clearTimeout(shareTimer.current);
      shareTimer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this comparison link:", window.location.href);
    }
  }

  const goalExport = (
    <StatImageButton
      placement="toolbar"
      stat={{
        title:
          mode === "per-90"
            ? "Goals per 90 minutes"
            : mode === "per-game"
            ? "Goals per appearance"
            : scopeId === "career"
            ? "Career goals"
            : "Goals",
        values: goals,
        context: scope.label,
        date: scope.updatedThrough,
        note: scope.period,
        decimals: mode === "total" ? 0 : 2,
      }}
    />
  );
  const controls = (
    <div className="comparison-filters">
      <div className="comparison-toolbar">
        <div className="scope-tabs" role="group" aria-label="Competition scope">
          {(["career", "2026", "club", "international", "champions-league"] as ScopeId[]).map((id) => (
            <button
              key={id}
              className={scopeId === id ? "selected" : ""}
              aria-pressed={scopeId === id}
              onClick={() => update(id)}
            >
              {scopes[id].shortLabel}
            </button>
          ))}
        </div>
        <div className="extra-scope">
          <Select
            label="More comparisons"
            menuLabel="Compare by competition"
            value={scopeId}
            onValueChange={(value) => update(value as ScopeId)}
            icon={Globe2}
            options={(["career", ...scopeIds.filter((id) => id !== "career")] as ScopeId[]).map((id) => ({
              value: id,
              label: scopes[id].shortLabel,
            }))}
          />
        </div>
        <ComparisonOptions
          totalLabel={focus?.label}
          mode={mode}
          onlyDifferences={onlyDifferences}
          onChange={(nextMode, differences) => update(scopeId, nextMode, differences)}
        />
      </div>
    </div>
  );
  const tableMetrics = comparisonMetrics(scope, mode, baselineDate)
    .filter(
      (m) =>
        (group === "all" || m.group === group) && (!onlyDifferences || m.values.messi !== m.values.ronaldo)
    )
    .sort((a, b) => Number(b.id === focusMetric) - Number(a.id === focusMetric));
  const primaryStats = (
    <div className="numbers-panel panel" id="statistics" tabIndex={-1}>
      <div className="panel-heading">
        <div>
          <span className="section-kicker">STATISTICAL COMPARISON</span>
          <h2>{focus ? focus.label : `${scope.shortLabel} statistics`}</h2>
        </div>
        <div className="panel-actions">
          <button className="small-button" onClick={share}>
            {copied ? <Check size={14} /> : <Link2 size={14} />}
            <span aria-live="polite">{copied ? "Link copied" : "Share comparison"}</span>
          </button>
        </div>
      </div>
      <div className="metric-tabs" role="group" aria-label="Statistic category">
        {(
          [
            ["overview", "Overview"],
            ["scoring", "Goal types & set pieces"],
            ["all", "All statistics"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={group === id ? "selected" : ""}
            aria-pressed={group === id}
            onClick={() => update(scopeId, mode, onlyDifferences, id)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode !== "total" && (
        <p className="rate-explanation">
          {displayModes[mode]} rates use the full sample. Categories with incomplete match coverage are
          omitted.
        </p>
      )}
      <div className="comparison-legend">
        <span>
          <Star size={13} fill="currentColor" aria-hidden="true" />
          Leads this stat
        </span>
        <span>Both starred = tied</span>
        {mode === "total" && <span>Lower minutes per goal is better</span>}
      </div>
      <div className="stats-table-wrap">
        <table className="stats-table">
          <caption className="sr-only">{`${scope.label}: Messi versus Ronaldo. ${scope.period}. Counting rules and sources are available on the methodology page.`}</caption>
          <thead>
            <tr>
              <th className="messi-text" scope="col">
                <span className="legend-dot messi-dot" />
                LIONEL MESSI
              </th>
              <th scope="col">{mode !== "total" ? displayModes[mode] : scope.shortLabel.toUpperCase()}</th>
              <th className="ronaldo-text" scope="col">
                CRISTIANO RONALDO
                <span className="legend-dot ronaldo-dot" />
              </th>
            </tr>
          </thead>
          <tbody>
            {!tableMetrics.length && (
              <tr>
                <td colSpan={3}>
                  {onlyDifferences
                    ? "No differences to show. Try including tied statistics."
                    : mode !== "total"
                    ? "There is no complete sample for these rates. Select Totals to see the available records."
                    : "No records are available for this category."}
                </td>
              </tr>
            )}
            {tableMetrics.map((m) => {
              const max = Math.max(m.values.messi, m.values.ronaldo) || 1;
              return (
                <tr key={m.id}>
                  <td>
                    <div className="metric-number messi-text">
                      {formatStat(m.values.messi, m.decimals)}
                      {m.unit}
                      <StatLeader metric={m} player="messi" />
                    </div>
                    <div className="stat-track">
                      <span className="messi-bar" style={{ width: `${(m.values.messi / max) * 100}%` }} />
                    </div>
                  </td>
                  <th scope="row">
                    <span className="metric-label">
                      {m.label}
                      {m.coverage && <small className="metric-coverage">{m.coverage}</small>}
                    </span>
                    <StatImageButton
                      stat={{
                        title: mode !== "total" ? m.label + " · " + displayModes[mode] : m.label,
                        context: scope.label,
                        values: m.values,
                        decimals: m.decimals,
                        unit: m.unit,
                        lowerIsBetter: m.lowerIsBetter,
                        date:
                          m.updatedThrough ?? (m.group === "scoring" ? baselineDate : scope.updatedThrough),
                        note: m.coverage ?? scope.period,
                      }}
                    />
                  </th>
                  <td>
                    <div className="metric-number ronaldo-text">
                      <StatLeader metric={m} player="ronaldo" />
                      {formatStat(m.values.ronaldo, m.decimals)}
                      {m.unit}
                    </div>
                    <div className="stat-track">
                      <span className="ronaldo-bar" style={{ width: `${(m.values.ronaldo / max) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="stats-footnote">
        <span>
          <ShieldCheck size={14} />
          Definitions and sources are in our methodology.
        </span>
        <Link href={focusMetric ? `/glossary#${focusMetric}` : "/glossary"}>
          Football statistics glossary
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
  const reading = (
    <div className="answer-card">
      <span className="section-kicker">READING THE DATA</span>
      <p>{focus ? focus.explanation ?? "Not available" : scope.answer}</p>
      {summarySources.length > 0 && (
        <div>
          {summarySources.map((id) => (
            <a key={id} href={sources[id].url} target="_blank" rel="noreferrer">
              {sources[id].name}
              <ArrowUpRight size={12} />
            </a>
          ))}
        </div>
      )}
    </div>
  );
  const overview = (
    [
      "career",
      "club",
      "international",
      "head-to-head",
      "champions-league",
      "world-cup",
      "career-europe",
      "european-clubs",
    ] as ScopeId[]
  ).filter((id) => id !== scopeId);
  return (
    <section
      className={`comparison ${compact ? "comparison-compact" : ""}`}
      id="comparison"
      aria-label="Interactive player comparison"
    >
      {homepage ? (
        <>
          <div className="comparison-feed">
            <ComparisonCard
              scopeId={scopeId}
              mode={mode}
              onModeChange={(next) => update(scopeId, next)}
              detailsRef={details}
            >
              {controls}
              {primaryStats}
              {reading}
            </ComparisonCard>
            {goalExport}
            <GoalRace />
            {overview.map((id) => (
              <AdditionalCard key={id} scopeId={id} />
            ))}
          </div>
          <details className="comparison-timeline">
            <summary>
              <ChartNoAxesCombined size={22} aria-hidden="true" />
              <span>
                <strong data-heading>Explore the comparison</strong>
                <span>
                  {scope.id === "career" ||
                  scope.id === "club" ||
                  scope.id === "international" ||
                  scope.id === "league"
                    ? "Calendar-year statistics"
                    : "STATISTICAL COMPARISON"}
                </span>
              </span>
              <ChevronDown size={20} aria-hidden="true" />
            </summary>
            <ComparisonChart scope={scope} metric={focusMetric} />
          </details>
        </>
      ) : (
        <>
          {focus ? (
            <FeaturedStat
              scopeId={scopeId}
              stat={{
                title: focus.label,
                values: focus.values,
                context: scope.label,
                date: focus.date,
                note: focus.period,
              }}
            />
          ) : (
            <>
              <ComparisonCard
                scopeId={scopeId}
                mode={mode}
                onModeChange={(next) => update(scopeId, next)}
                linkToTable
              />
              {goalExport}
            </>
          )}
          {controls}
          {coverageNote && (
            <p className="data-update-note">
              {coverageNote} <Link href="/updates">View update log ↗</Link>
            </p>
          )}
          <div className="snapshot-line">
            {coveragePeriod && <span>{coveragePeriod}</span>}
            <Link href="/methodology">
              Sources &amp; definitions <Info size={12} />
            </Link>
          </div>
          {focusMetric === "penalties" && conversion && (
            <PenaltyCoverage metric={conversion} baselineDate={baselineDate} />
          )}
          {!tableFirst && <ComparisonChart scope={scope} metric={focusMetric} />}
          {primaryStats}
          {children}
          {tableFirst && <ComparisonChart scope={scope} metric={focusMetric} />}
          <div className="context-note">
            <Info size={16} />
            <p>
              {scope.description}{" "}
              <span>
                Statistics cover the stated period. Some categories overlap and should be counted separately.
              </span>
            </p>
          </div>
          {reading}
        </>
      )}
    </section>
  );
}
function StatLeader({ metric, player }: { metric: Metric; player: PlayerId }) {
  const other = player === "messi" ? "ronaldo" : "messi";
  const value = metric.values[player];
  const otherValue = metric.values[other];
  const tied = value === otherValue;
  const leads = metric.lowerIsBetter ? value < otherValue : value > otherValue;
  if (!tied && !leads) return null;
  const description = `${players[player].short} ${
    tied ? "is tied for" : "leads"
  } ${metric.label.toLowerCase()}${
    tied ? "" : metric.lowerIsBetter ? " (lower is better)" : " (higher value)"
  }`;
  return (
    <span className="leader-mark" role="img" aria-label={description} title={description}>
      <Star size={14} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
    </span>
  );
}
export function ExploreCards() {
  const comparisons = [
    {
      href: "/champions-league",
      number: "01",
      title: "Champions League",
      detail: "Goals, assists and appearances in Europe’s top club competition.",
    },
    {
      href: "/la-liga",
      number: "02",
      title: "La Liga",
      detail: "Their complete Spanish league careers, compared.",
    },
    {
      href: "/seasons",
      number: "03",
      title: "Year by year",
      detail: "Career statistics from 2002 to 2026. Club and country.",
    },
  ];
  return (
    <section className="explore-section">
      <div className="section-title-row">
        <h2>Compare by competition</h2>
        <Link href="/compare" className="text-link">
          All comparisons <ArrowRight size={15} />
        </Link>
      </div>
      <div className="explore-grid">
        {comparisons.map((item) => (
          <Link href={item.href} className="explore-card" key={item.href}>
            <span className="explore-number">{item.number}</span>
            <div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </div>
            <ArrowUpRight size={20} />
          </Link>
        ))}
      </div>
    </section>
  );
}
