"use client";

import { ArrowDown, ArrowUp, ChartNoAxesCombined, ChevronDown, List } from "lucide-react";
import { comparisonRows, type ComparisonPoster } from "@/lib/comparison-poster";
import styles from "./stat-image-dialog.module.css";

export function ComparisonPosterControls({ poster, metrics, showBars, onMetricsChange, onBarsChange }: {
  poster: ComparisonPoster;
  metrics?: string[];
  showBars: boolean;
  onMetricsChange: (metrics: string[] | undefined) => void;
  onBarsChange: (show: boolean) => void;
}) {
  const selected = comparisonRows(poster, metrics);
  const ids = selected.map(row => row.id);
  const available = comparisonRows(poster);
  const essentials = available.filter(row => ["goals", "appearances", "contributions", "assists", "hatTricks", "freeKicks"].includes(row.id)).map(row => row.id);
  const ordered = [...selected, ...available.filter(row => !ids.includes(row.id))];
  function move(index: number, offset: number) {
    const next = [...ids];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onMetricsChange(next);
  }
  return <div className={styles.posterControls}>
    <fieldset className={styles.fieldset}>
      <legend>Comparison style</legend>
      <div className={styles.barModes}>
        <button type="button" aria-pressed={showBars} onClick={() => onBarsChange(true)}><ChartNoAxesCombined size={16} aria-hidden="true" />Visual bars</button>
        <button type="button" aria-pressed={!showBars} onClick={() => onBarsChange(false)}><List size={16} aria-hidden="true" />Clean table</button>
      </div>
    </fieldset>
    <details className={styles.statistics}>
      <summary><span>Choose statistics <span className={styles.statCount}>{selected.length}</span></span><ChevronDown size={15} aria-hidden="true" /></summary>
      <div className={styles.metricPresets}>
        <button type="button" aria-pressed={!metrics} onClick={() => onMetricsChange(undefined)}>All stats</button>
        <button type="button" aria-pressed={ids.join() === essentials.join()} onClick={() => onMetricsChange(essentials)}>Essentials</button>
      </div>
      <p className={styles.help}>Choose at least four stats. Use the arrows to change their order.</p>
      <div className={styles.metricChoices}>
        {ordered.map(row => {
          const index = ids.indexOf(row.id);
          const included = index !== -1;
          return <div className={styles.metricChoice} key={row.id}>
            <label><input type="checkbox" checked={included} disabled={included && ids.length === 4} onChange={() => onMetricsChange(included ? ids.filter(id => id !== row.id) : [...ids, row.id])} /><span>{row.label}</span></label>
            {included && <div className={styles.metricMove}>
              <button type="button" aria-label={`Move ${row.label} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={14} /></button>
              <button type="button" aria-label={`Move ${row.label} down`} disabled={index === ids.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14} /></button>
            </div>}
          </div>;
        })}
      </div>
    </details>
  </div>;
}
