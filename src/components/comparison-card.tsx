"use client";

import { useState, type ReactNode, type Ref } from "react";
import { ChevronDown, ChevronRight, Info, Lightbulb } from "lucide-react";
import {
  comparisonInsight,
  comparisonMetrics,
  coverageLabel,
  displayModes,
  formatStat,
  hasFullCoverage,
} from "@/lib/comparison-display";
import { players, type GoalMode, type Metric, type Pair, type PlayerId, type ScopeId } from "@/lib/football";
import type { StatImage } from "@/lib/stat-image";
import { StatImageButton } from "./admin-stat-export";
import { AppImage } from "./app-image";
import { useFootballData } from "./data-provider";
import Link from "./public-link";
import styles from "./comparison-card.module.css";

const titles: Record<ScopeId, [string, string]> = {
  career: ["All-time career", "Club friendlies excluded"],
  club: ["Club career", "Competitive matches only"],
  international: ["International career", "Senior national teams"],
  "head-to-head": ["Head to head", "Matches featuring both players"],
  "champions-league": ["Champions League", "Main tournament only"],
  "world-cup": ["World Cup", "Final tournaments only"],
  "career-europe": ["Excluding Miami & Al Nassr", "European clubs and national teams"],
  "european-clubs": ["European clubs", "Competitive club matches only"],
  "current-clubs": ["Inter Miami vs Al Nassr", "Competitive matches since 2023"],
  "la-liga": ["La Liga", "Barcelona and Real Madrid"],
  league: ["Domestic leagues", "Top-flight matches"],
  "copa-euros": ["Copa América vs Euros", "Final tournaments only"],
  "2026": ["2026 so far", "Club and country"],
};
const sides = ["messi", "ronaldo"] as const;

function StatLine({ metric, label, incomplete }: { metric: Metric; label: string; incomplete: boolean }) {
  const { messi, ronaldo } = metric.values;
  const max = Math.max(messi, ronaldo);
  const bar = (player: PlayerId) => (
    <span className={`${styles.bar} ${styles[player]}`} aria-hidden="true">
      <i style={{ width: max ? `${(metric.values[player] * 100) / max}%` : "0%" }} />
    </span>
  );
  return (
    <div className={styles.metric}>
      <strong>
        <span className="sr-only">Messi </span>
        {formatStat(messi, metric.decimals)}
      </strong>
      {bar("messi")}
      <span className={styles.metricName}>
        {label}
        {incomplete && <span title={coverageLabel(metric.coverage) ?? "Partial coverage"}> *</span>}
      </span>
      {bar("ronaldo")}
      <strong>
        <span className="sr-only">Ronaldo </span>
        {formatStat(ronaldo, metric.decimals)}
      </strong>
    </div>
  );
}

export function MetricCoverage({ metric }: { metric: Metric }) {
  const label = coverageLabel(metric.coverage);
  return label ? <small className="metric-coverage">{label}</small> : null;
}

function DetailTable({ metrics, mode }: { metrics: Metric[]; mode: GoalMode }) {
  return (
    <div className={styles.table}>
      <table>
        <thead>
          <tr>
            <th scope="col">Messi</th>
            <th scope="col">{displayModes[mode]}</th>
            <th scope="col">Ronaldo</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((metric) => (
            <tr key={metric.id}>
              <td className="metric-number">
                {formatStat(metric.values.messi, metric.decimals)}
                {metric.unit}
              </td>
              <th scope="row">
                {metric.label}
                <MetricCoverage metric={metric} />
              </th>
              <td className="metric-number">
                {formatStat(metric.values.ronaldo, metric.decimals)}
                {metric.unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Link href="/methodology">
        Counting rules <ChevronRight size={14} />
      </Link>
    </div>
  );
}

function PlayerNames() {
  return (
    <div className={styles.nameRow}>
      {sides.map((player) => (
        <Link key={player} href={`/players/${player}`} data-heading>
          <AppImage src={player === "messi" ? "/images/flags/ar.svg" : "/images/flags/pt.svg"} width={20} height={14} alt="" />
          {players[player].name}
        </Link>
      ))}
    </div>
  );
}

export function FeaturedStat({
  stat,
  heading,
  scopeId,
  details,
}: {
  stat: StatImage;
  heading?: ReactNode;
  scopeId?: ScopeId;
  details?: { appearances: Pair; minutes?: Pair };
}) {
  const title = heading ?? (scopeId ? titles[scopeId][0] : stat.context);
  return (
    <section className={`${styles.card} ${styles.focusCard}`} aria-label={stat.title}>
      <div className={styles.heading}>
        <h2>{title}</h2>
      </div>
      <PlayerNames />
      <div className={`${styles.figures} ${styles.focusScore}`} aria-live="polite">
        {sides.map((player) => (
          <div key={player}>
            <b data-focus-score={player}>{formatStat(stat.values[player], stat.decimals)}</b>
            <span>
              <span className="sr-only">{players[player].short} </span>
              {stat.title}
            </span>
          </div>
        ))}
      </div>
      {details && (
        <div className={styles.recordDetails}>
          {sides.map((player) => (
            <span key={player} data-player={player}>
              <span className="sr-only">{players[player].short} </span>
              {formatStat(details.appearances[player])}{" "}
              {details.appearances[player] === 1 ? "appearance" : "appearances"}
              {details.minutes && (
                <>
                  <span className={styles.detailSeparator}> · </span>
                  <span className={styles.minutes}>{formatStat(details.minutes[player])} minutes</span>
                </>
              )}
            </span>
          ))}
        </div>
      )}
      <StatImageButton placement="toolbar" stat={stat} />
    </section>
  );
}

type CardProps = {
  scopeId: ScopeId;
  mode: GoalMode;
  onModeChange: (mode: GoalMode) => void;
  children?: ReactNode;
  linkToTable?: boolean;
  detailsRef?: Ref<HTMLDetailsElement>;
};

export function ComparisonCard({
  scopeId,
  mode,
  onModeChange,
  children,
  linkToTable,
  detailsRef,
}: CardProps) {
  const { scopes, baselineDate } = useFootballData();
  const scope = scopes[scopeId];
  const metrics = comparisonMetrics(scope, mode, baselineDate);
  const [title, subtitle] = titles[scopeId];
  const [info, setInfo] = useState(false);
  const rate = mode !== "total";
  const suffix = mode === "per-90" ? "90" : "game";
  const compactLabels = [
    ["contributions", "Goals + assists"],
    ["non-penalty-goals", "Non-penalty goals"],
    ["hatTricks", "Hat-tricks"],
  ] as const;
  const breakdown = compactLabels.flatMap(([key, label]) => {
    const metric = metrics.find((item) => item.id === key);
    return metric ? [{ metric, label, incomplete: !hasFullCoverage(metric, scope, baselineDate) }] : [];
  });
  const insight = comparisonInsight(scope, mode, baselineDate);
  const block = (player: PlayerId, key: "goals" | "assists" | "appearances") => {
    const apps = key === "appearances";
    const label = apps ? "Apps" : key === "goals" ? "Goals" : "Assists";
    const value = apps
      ? scope.appearances[player]
      : metrics.find((metric) => metric.id === key)?.values[player];
    const units = rate && !apps;
    const compact = key === "assists" ? "Ast" : "Goals";
    return (
      <div key={player + key} className={styles[key]} data-stat={key} data-player={player}>
        <b className={key === "goals" && value != null && value >= 1000 ? styles.fourDigits : undefined}>
          {formatStat(value ?? null, units ? 2 : 0)}
        </b>
        <span className="sr-only">
          {players[player].short} {apps ? "appearances" : label}
          {units ? " per " + suffix : ""}
        </span>
        {units ? (
          <>
            <span className={styles.normalLabel} aria-hidden="true">
              {label} / {suffix}
            </span>
            <span className={styles.smallLabel} aria-hidden="true">
              {compact}/{suffix === "90" ? "90" : "G"}
            </span>
          </>
        ) : (
          <span aria-hidden="true">{label}</span>
        )}
      </div>
    );
  };
  const takeaway = (
    <span className={styles.insight}>
      <Lightbulb size={18} aria-hidden="true" />
      <span>
        {insight
          .split(/(\d+(?:\.\d+)?(?: goals?| minutes?| assists?)?)/)
          .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
      </span>
    </span>
  );
  return (
    <section className={styles.card} data-comparison-card={scopeId} aria-label={title}>
      <div className={styles.cardHead}>
        <div>
          <div className={styles.heading}>
            <h2>{title}</h2>
            <button
              className={styles.description}
              onClick={() => setInfo(!info)}
              aria-label={`Counting rules for ${title}`}
              aria-expanded={info}
            >
              <Info size={15} />
            </button>
          </div>
          <p className={styles.scopeNote}>{subtitle}</p>
        </div>
        <div className={`segment-control ${styles.tools}`} role="group" aria-label={`${title} units`}>
          {(["total", mode === "per-game" ? "per-game" : "per-90"] as const).map((unit) => (
            <button key={unit} aria-pressed={mode === unit} onClick={() => onModeChange(unit)}>
              {displayModes[unit]}
            </button>
          ))}
        </div>
      </div>
      {info && (
        <div className={styles.info}>
          {scope.description} <Link href="/methodology">Methodology</Link>
        </div>
      )}
      <PlayerNames />
      <div aria-live="polite" aria-atomic="true">
        <div className={styles.figures} data-rate={rate}>
          {block("messi", "appearances")}
          {block("messi", "assists")}
          {block("messi", "goals")}
          {block("ronaldo", "goals")}
          {block("ronaldo", "assists")}
          {block("ronaldo", "appearances")}
        </div>
        <div className={styles.breakdown}>
          {breakdown.map((line) => (
            <StatLine key={line.metric.id} {...line} />
          ))}
          {breakdown.some((row) => row.incomplete) && (
            <p className={styles.note}>* Some matches are missing from this breakdown.</p>
          )}
        </div>
      </div>
      {linkToTable ? (
        <div className={styles.tail}>
          {takeaway}
          <a
            className={`football-hover ${styles.detailButton}`}
            href="#statistics"
            onClick={(event) => {
              event.preventDefault();
              const table = document.getElementById("statistics");
              table?.focus({ preventScroll: true });
              table?.scrollIntoView({ block: "start" });
            }}
          >
            All stats <ChevronDown size={16} aria-hidden="true" />
          </a>
        </div>
      ) : (
        <details ref={detailsRef} className={styles.details}>
          <summary className={styles.tail} aria-label={`All stats for ${title}`} aria-description={insight}>
            {takeaway}
            <span className={`football-hover ${styles.detailButton}`}>
              All stats <ChevronDown size={16} aria-hidden="true" />
            </span>
          </summary>
          {children ?? <DetailTable metrics={metrics} mode={mode} />}
        </details>
      )}
    </section>
  );
}

export function AdditionalCard({ scopeId }: { scopeId: ScopeId }) {
  const [mode, setMode] = useState<GoalMode>("total");
  return <ComparisonCard scopeId={scopeId} mode={mode} onModeChange={setMode} />;
}
