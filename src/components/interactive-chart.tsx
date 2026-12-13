"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, BarChart3, ChartNoAxesCombined } from "lucide-react";
import { coverageLabel } from "@/lib/comparison-display";
import Link from "./public-link";
import { ChartDownload } from "./chart-download";
import { Select } from "./ui/select";
import { ChartBarTooltip, ChartTooltip, useChartTooltip } from "./chart-tooltip";
import { chartMaximum, chartPath, type ChartMetric, type ChartRecord } from "@/lib/chart-data";
import type { PlayerId } from "@/lib/football";
import styles from "./interactive-chart.module.css";

const bothPlayers: PlayerId[] = ["messi", "ronaldo"];
export function InteractiveChart({ title = "Explore the numbers", exportTitle, exportNote, records, metrics, initialMetric, initialRecord, players = bothPlayers, source = "/methodology", sourceLabel = "Counting rules" }: {
  title?: string; exportTitle?: string; exportNote?: string; records: ChartRecord[]; metrics: ChartMetric[]; initialMetric?: string; initialRecord?: string; players?: PlayerId[]; source?: "/methodology" | "/updates"; sourceLabel?: string;
}) {
  const id = useId();
  const [metricId, setMetricId] = useState(initialMetric ?? metrics[0]?.id);
  const [recordId, setRecordId] = useState(initialRecord ?? records.at(-1)?.id);
  const [view, setView] = useState<"line" | "bars">("line");
  const plot = useRef<HTMLDivElement>(null);
  const tooltip = useChartTooltip<SVGSVGElement>();
  const [{ width, height }, setPlotSize] = useState({ width: 640, height: 244 });
  const hasSeries = records.length > 1;
  useEffect(() => {
    if (!plot.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(100, Math.round(entry.contentRect.width));
      const height = Math.max(244, Math.round(entry.contentRect.height));
      setPlotSize(current => current.width === width && current.height === height ? current : { width, height });
    });
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, [hasSeries]);
  const metric = metrics.find(item => item.id === metricId) ?? metrics[0];
  const active = records.find(item => item.id === recordId) ?? records.at(-1);
  if (!metric || !active) return null;
  const activeIndex = records.indexOf(active);
  const coverage = coverageLabel(metric.coverage);
  const values = active.values[metric.id] ?? { messi: null, ronaldo: null };
  const maximum = chartMaximum(records.flatMap(record => players.map(player => record.values[metric.id]?.[player] ?? null)));
  const format = (value: number | null) => value === null ? "—" : value.toLocaleString("en-US", { minimumFractionDigits: metric.decimals ?? 0, maximumFractionDigits: metric.decimals ?? 0 }) + (metric.unit ?? "");
  const x = (index: number) => 12 + (index + .5) / records.length * (width - 24);
  const baseline = height - 20;
  const y = (value: number) => baseline - value / maximum * (height - 44);
  const gap = values.messi === null || values.ronaldo === null ? null : Math.abs(values.messi - values.ronaldo);
  const difference = `${"Difference"}: ${metric.unit === "%" && gap !== null ? `${gap.toLocaleString("en-US", { maximumFractionDigits: metric.decimals ?? 0 })} percentage points` : format(gap)}`;
  const tooltipEntries = players.map(player => ({ player, value: format(values[player]) }));
  function selectPoint(clientX: number, element: SVGSVGElement) {
    const bounds = element.getBoundingClientRect();
    const relative = (clientX - bounds.left) / bounds.width * width;
    const index = Math.max(0, Math.min(records.length - 1, Math.floor((relative - 12) / (width - 24) * records.length)));
    setRecordId(records[index].id);
  }

  const readoutValues = players.map(player => <div key={player} className={styles.value} data-player={player}><span>{player === "messi" ? "Lionel Messi" : "Cristiano Ronaldo"}</span><strong>{format(values[player])}</strong><div className={styles.track} aria-hidden="true"><span style={{ width: `${(values[player] ?? 0) / maximum * 100}%` }}/></div></div>);
  const readout = <div className={styles.readout} aria-live="polite" aria-atomic="true">
          <div className={styles.recordLabel}><strong>{active.label}</strong>{active.href && <Link href={active.href} prefetch={false}>View original record<ArrowUpRight size={14} aria-hidden="true"/></Link>}</div>
          {hasSeries ? <div className={styles.values}>{readoutValues}</div> : <ChartBarTooltip className={styles.values} title={active.label} metric={metric.label} entries={tooltipEntries} footer={players.length === 2 ? difference : undefined}>{readoutValues}</ChartBarTooltip>}
          {players.length === 2 && <p>Difference: <strong>{metric.unit === "%" && gap !== null ? `${gap.toLocaleString("en-US", { maximumFractionDigits: metric.decimals ?? 0 })} percentage points` : format(gap)}</strong>{metric.lowerIsBetter && <> · Lower minutes per goal is better</>}</p>}
        </div>;

  return <section className={styles.panel} aria-labelledby={`${id}-title`} data-interactive-chart>
    <header className={styles.header}>
      <div><span className="section-kicker">Interactive comparison</span><h2 id={`${id}-title`}>{title}</h2><p id={`${id}-instructions`}>{hasSeries ? "Hover or tap a point to explore. Use arrow keys when the chart is focused." : "Choose a statistic to see the comparison and its definition."}</p></div>
      <div className={styles.controls}>
        {metrics.length > 1 && <div className={styles.select}><label htmlFor={`${id}-metric`}>Chart statistic</label><Select id={`${id}-metric`} label="Chart statistic" value={metric.id} options={metrics.map(item => ({ value: item.id, label: item.label }))} onValueChange={setMetricId}/></div>}
        {hasSeries && <div className={`segment-control ${styles.switch}`} role="group" aria-label="Chart display">
          <button type="button" aria-pressed={view === "line"} onClick={() => setView("line")}><ChartNoAxesCombined size={16} aria-hidden="true"/>Trend line</button>
          <button type="button" aria-pressed={view === "bars"} onClick={() => setView("bars")}><BarChart3 size={16} aria-hidden="true"/>Bars</button>
        </div>}
      </div>
    </header>
    <div className={styles.body}>
      <div className={styles.visual}>
        <div className={styles.plotHeading}><span data-heading>{metric.label}{metric.unit && ` (${metric.unit})`}</span><div className={styles.legend}>{players.map(player => <span key={player} data-player={player}><i/>{player === "messi" ? "Messi" : "Ronaldo"}</span>)}</div></div>
        {hasSeries && <>
          <div className={styles.plotGrid} dir="ltr">
            <div className={styles.axis} aria-hidden="true">{[4,3,2,1,0].map(tick => <span key={tick} style={{ top: `${(4 - tick) * 25}%` }}>{(maximum * tick / 4).toLocaleString("en-US", { maximumFractionDigits: maximum < 10 ? 2 : 1 })}</span>)}</div>
            <div className={styles.plot}>
              <div ref={plot} className={styles.canvas}>
              <svg {...tooltip.triggerProps} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${metric.label} · ${records[0].label}–${records.at(-1)!.label}`} aria-describedby={`${id}-instructions${tooltip.tooltipProps.open ? ` ${tooltip.tooltipProps.id}` : ""}`} onKeyDown={event => {
                const index = event.key === "Home" ? 0 : event.key === "End" ? records.length - 1 : event.key === "ArrowLeft" ? activeIndex - 1 : event.key === "ArrowRight" ? activeIndex + 1 : null;
                if (index === null) return;
                event.preventDefault();
                setRecordId(records[Math.max(0, Math.min(records.length - 1, index))].id);
                tooltip.show();
              }} onPointerMove={event => { if (event.pointerType === "mouse") { selectPoint(event.clientX, event.currentTarget); tooltip.show(); } }} onPointerDown={event => { selectPoint(event.clientX, event.currentTarget); tooltip.show(); }}>
                {[0,1,2,3,4].map(tick => <line key={tick} x1="0" x2={width} y1={y(maximum * tick / 4)} y2={y(maximum * tick / 4)} stroke="var(--border-subtle)"/>)}
                <rect x={x(activeIndex) - (width - 24) / records.length / 2} y="16" width={(width - 24) / records.length} height={baseline - 16} fill="var(--accent)" opacity=".06"/>
                {players.map((player, playerIndex) => <g key={player}>
                  {view === "line" ? <path d={chartPath(records.map(record => record.values[metric.id]?.[player] ?? null), x, y)} fill="none" stroke={`var(--${player})`} strokeWidth="2.5" strokeDasharray={player === "ronaldo" ? "6 4" : undefined}/> : records.map((record, index) => {
                    const value = record.values[metric.id]?.[player];
                    const size = Math.min(22, (width - 24) / records.length / (players.length + 1));
                    return value === null || value === undefined ? null : <rect key={record.id} x={x(index) + (playerIndex - players.length / 2) * size} y={y(value)} width={Math.max(1, size - 1)} height={baseline - y(value)} rx="2" fill={`var(--${player})`} opacity={index === activeIndex ? 1 : .65}/>;
                  })}
                  {values[player] !== null && <circle cx={x(activeIndex)} cy={y(values[player])} r={view === "line" ? 5 : 0} fill={`var(--${player})`} stroke="var(--panel)" strokeWidth="2"/>}
                </g>)}
              </svg>
              <ChartTooltip {...tooltip.tooltipProps} x={x(activeIndex) / width} y={y(Math.max(...players.map(player => values[player] ?? 0))) / height} title={active.label} metric={metric.label} entries={tooltipEntries} footer={players.length === 2 ? difference : undefined} note={active.note ? active.note : undefined}/>
              </div>
              <div className={styles.xAxis} aria-hidden="true"><span>{records[0].label}</span><span>{records[Math.floor(records.length / 2)].label}</span><span>{records.at(-1)!.label}</span></div>
            </div>
          </div>
        </>}
        {!hasSeries && readout}
      </div>
      <aside className={styles.explanation}>
        {hasSeries && readout}
        <span className="section-kicker">READING THE DATA</span><h3>{metric.label}</h3>
        {metric.explanation && <p>{metric.explanation}</p>}
        {(metric.decimals ?? 0) > 0 && <p>Rates and differences are calculated before rounding.</p>}
        {coverage && <p className={styles.coverage}>{coverage}</p>}
        {active.note && <p>{active.note}</p>}
        {players.some(player => values[player] === null) && <p>A rate comparison is unavailable because at least one player has no recorded appearances or playing time in this sample.</p>}
        <Link href={source}>{sourceLabel}<ArrowUpRight size={14} aria-hidden="true"/></Link>
        <div className={styles.download}>
          <ChartDownload chart={{
            kind: "series", title: exportTitle ?? title, metric: metric.label,
            decimals: metric.decimals, unit: metric.unit, players, view, selected: activeIndex,
            points: records.map(record => ({ label: record.label, values: record.values[metric.id] ?? { messi: null, ronaldo: null } })),
            note: [coverage, exportNote ?? active.note].filter(Boolean).join(" · "),
          }} />
        </div>
      </aside>
    </div>
  </section>;
}
