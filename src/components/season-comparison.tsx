"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { players } from "@/lib/football";
import {
  comparisonRows, defaults, formatStat, parseSelection, seasonPeriods,
  selectionHash, yearPeriods, type Selection,
} from "@/lib/season-comparison";
import { ChartDownload } from "./chart-download";
import { ComparisonShare } from "./comparison-share";
import { useFootballData } from "./data-provider";
import Link from "./public-link";
import { Select } from "./ui/select";
import { useToolUrl } from "./use-tool-url";
import styles from "./season-comparison.module.css";

const sides = ["messi", "ronaldo"] as const;
const presets = {
  club: [defaults.club, { ...defaults.club, messi: "2008-2009", ronaldo: "2007-2008" }, { ...defaults.club, messi: "2017-2018", ronaldo: "2017-2018" }],
  year: [defaults.year, { ...defaults.year, messi: "2016", ronaldo: "2016" }, { ...defaults.year, messi: "2018", ronaldo: "2020" }],
};

export function SeasonComparison() {
  const { calendarYears, snapshotDate } = useFootballData();
  const years = useMemo(() => yearPeriods(calendarYears, Number(snapshotDate.slice(0, 4))), [calendarYears, snapshotDate]);
  const [state, setState] = useState(defaults.club);
  const updateUrl = useToolUrl();
  useEffect(() => {
    function restore() { setState(parseSelection(window.location.hash, years)); }
    restore();
    window.addEventListener("hashchange", restore);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("popstate", restore);
    };
  }, [years]);
  function update(next: Selection) {
    setState(next);
    updateUrl(selectionHash(next));
  }
  const club = state.mode === "club";
  const periods = club ? seasonPeriods : years;
  const period = (id: string) => periods.find(item => item.id === id)!;
  const selected = { messi: period(state.messi), ronaldo: period(state.ronaldo) };
  const options = [...periods].reverse().map(item => ({
    value: item.id, label: item.label, badge: item.incomplete ? "In progress" : undefined,
  }));
  const rows = comparisonRows(selected.messi.stats, selected.ronaldo.stats, state.rate);
  const scope = club ? "All club competitions" : "Calendar years · Club + country";
  const notes = [
    ...sides.filter(p => selected[p].incomplete).map(p => `${players[p].short}’s ${selected[p].label} is in progress.`),
    selected.messi.aligned ? "Messi’s figures use the aligned club season, which differs from a full MLS year." : "",
    sides.some(p => !selected[p].stats.appearances[p]) ? "No appearances in a selected period. A dash means the rate is unavailable." : "",
  ].filter(Boolean);
  const labels = { messi: selected.messi.label, ronaldo: selected.ronaldo.label };
  return <section className={styles.panel} aria-label="Season comparison">
    <div className={styles.toolbar}>
      <div className="segment-control" role="group" aria-label="Period type">
        {(["club", "year"] as const).map(mode => <button type="button" key={mode} aria-pressed={state.mode === mode}
          onClick={() => { if (state.mode !== mode) update({ ...defaults[mode], rate: state.rate }); }}>
          {mode === "club" ? "Club seasons" : "Calendar years"}
        </button>)}
      </div>
      <div className="segment-control" role="group" aria-label="Scoring basis">
        {[false, true].map(rate => <button type="button" key={String(rate)} aria-pressed={state.rate === rate}
          onClick={() => update({ ...state, rate })}>{rate ? "Per 90" : "Totals"}</button>)}
      </div>
    </div>
    <div className={styles.matchup}>
      {sides.map(p => <div key={p} data-player={p}>
        <h2>{players[p].name}</h2>
        <Select label={`${players[p].short} ${club ? "season" : "year"}`} icon={CalendarDays} value={state[p]} options={options}
          onValueChange={id => update({ ...state, [p]: id })} />
      </div>)}
      <span aria-hidden="true">VS</span>
    </div>
    <div className={styles.presets} role="group" aria-label="Suggested comparisons">
      {presets[state.mode].map(option => <button type="button" key={option.messi}
        aria-pressed={option.messi === state.messi && option.ronaldo === state.ronaldo}
        onClick={() => update({ ...option, rate: state.rate })}>
        {period(option.messi).label} vs {period(option.ronaldo).label}
      </button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      <table className={styles.chart}>
        <caption>{scope}</caption>
        <thead className="sr-only"><tr><th>Messi {labels.messi}</th><th>Statistic</th><th>Ronaldo {labels.ronaldo}</th></tr></thead>
        <tbody>{rows.map(row => {
          const max = Math.max(row.values.messi ?? 0, row.values.ronaldo ?? 0);
          const cell = (p: typeof sides[number]) => {
            const value = row.values[p];
            return <td data-player={p}><div>
              <b>{formatStat(value, row.decimals)}</b>
              <span aria-hidden="true">{value !== null && <i style={{ width: `${max ? value / max * 100 : 0}%` }}/>}</span>
            </div></td>;
          };
          return <tr key={row.label}>{cell("messi")}<th scope="row">{row.label}</th>{cell("ronaldo")}</tr>;
        })}</tbody>
      </table>
      {notes.length > 0 && <p className={styles.note}>{notes.join(" ")}</p>}
    </div>
    <div className={styles.footer}>
      <ChartDownload chart={{ kind: "comparison", title: scope, rows, labels, note: notes.join(" ") }} />
      <ComparisonShare hash={selectionHash(state)} context={`${labels.messi} vs ${labels.ronaldo} · ${scope}${state.rate ? " · Per 90" : ""}`} />
    </div>
    <div className={styles.sources}>
      <p>{club ? "Club totals exclude friendlies and international matches." : "Calendar years include competitive club matches and senior internationals."} Per 90 divides each scoring total by minutes played and multiplies by 90. Appearances and minutes stay as totals.</p>
      {sides.map(p => <Link key={p} href={selected[p].href}>{players[p].short} {labels[p]} stats <ArrowUpRight size={14} aria-hidden="true" /></Link>)}
      <Link href="/methodology">Counting rules <ArrowUpRight size={14} aria-hidden="true" /></Link>
    </div>
  </section>;
}
