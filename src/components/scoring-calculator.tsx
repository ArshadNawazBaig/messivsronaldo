"use client";
import { StatImageButton } from "@/components/admin-stat-export";
import { useEffect, useId, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, RotateCcw, Share2 } from "lucide-react";
import { useFootballData } from "./data-provider";
import Link from "./public-link";
import { Select } from "./ui/select";
import { RangeSlider } from "./ui/range-slider";
import { ChartBarTooltip } from "./chart-tooltip";
import { useToolUrl } from "./use-tool-url";
import { players, type PlayerId } from "@/lib/football";
import { calculatorHash, calculatorPresets, calculatorRecords, normalizeCalculator, parseCalculator, scoringProjection, type CalculatorPreset, type CalculatorState } from "@/lib/calculator";
import styles from "./scoring-calculator.module.css";

export function ScoringCalculator({ preset = "career" }: { preset?: CalculatorPreset }) {
  const data = useFootballData();

  const records = useMemo(() => calculatorRecords(data), [data]);
  const initial = calculatorPresets[preset].state;
  const [state, setState] = useState<CalculatorState>(initial);
  const [share, setShare] = useState({ url: "", message: "" });
  const uid = useId();
  const updateUrl = useToolUrl();
  useEffect(() => {
    function restore() { setState(parseCalculator(window.location.hash, records, initial)); setShare({ url: "", message: "" }); }
    restore();
    window.addEventListener("hashchange", restore);
    window.addEventListener("popstate", restore);
    return () => { window.removeEventListener("hashchange", restore); window.removeEventListener("popstate", restore); };
  }, [records, initial]);
  const selected = { messi: records.find(record => record.id === state.messi)!, ronaldo: records.find(record => record.id === state.ronaldo)! };
  const minutesAvailable = selected.messi.players.messi.minutes !== null && selected.ronaldo.players.ronaldo.minutes !== null;
  const results = { messi: scoringProjection(selected.messi.players.messi, state.basis, state.amount), ronaldo: scoringProjection(selected.ronaldo.players.ronaldo, state.basis, state.amount) };
  const max = Math.max(1, results.messi ?? 0, results.ronaldo ?? 0) * 1.1;
  const fmt = (number: number | null, decimals = 0) => number === null ? "—" : number.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  function update(next: CalculatorState) {
    const normalized = normalizeCalculator(next, records);
    setState(normalized); setShare({ url: "", message: "" });
    updateUrl(calculatorHash(normalized));
  }
  async function copy() {
    const url = new URL(window.location.href); url.hash = calculatorHash(state);
    setShare({ url: url.href, message: "Copy this link to share your settings." });
    try { await navigator.clipboard.writeText(url.href); setShare({ url: url.href, message: "Comparison link copied." }); } catch { /* The visible link remains selectable. */ }
  }
  return <section className={styles.calculator} aria-label="Scoring calculator" data-testid="scoring-calculator">
    <div className={styles.heading}><div><span className="section-kicker">TRY THE NUMBERS</span><h2>Scoring calculator</h2></div><button type="button" className="text-link" onClick={() => update(initial)}><RotateCcw size={14}/>Reset options</button></div>
    <div className={`action-row ${styles.presets}`} aria-label="Suggested comparisons">{Object.entries(calculatorPresets).map(([key, value]) => <button type="button" key={key} onClick={() => update(value.state)} aria-pressed={JSON.stringify(state) === JSON.stringify(value.state)}>{value.label}</button>)}</div>
    <div className={styles.records}>{(["messi", "ronaldo"] as const).map(player => <section key={player} className={styles.record} data-player={player}>
      <div className={styles.identity}><Image src={players[player].image} width={players[player].imageWidth} height={players[player].imageHeight} sizes="52px" loading="lazy" alt=""/><h3>{players[player].name}</h3></div>
      <label htmlFor={`${uid}-${player}`}>Choose a record</label><Select id={`${uid}-${player}`} label={player === "messi" ? "Messi record" : "Ronaldo record"} value={state[player]} onValueChange={value => update({ ...state, [player]: value })} options={records.map(record => ({ value: record.id, label: record.label }))}/>
      <dl className={styles.facts}><div><dt>Goals</dt><dd>{fmt(selected[player].players[player].goals)}</dd></div><div><dt>Appearances</dt><dd>{fmt(selected[player].players[player].appearances)}</dd></div><div><dt>Minutes played</dt><dd>{fmt(selected[player].players[player].minutes)}</dd></div></dl>
      {selected[player].coverage && <p className={styles.note}>{selected[player].coverage}</p>}<Link className="text-link" href={selected[player].href}>View original record<ArrowUpRight size={13}/></Link>
    </section>)}</div>
    <div className={styles.controls}>
      <div className={`action-row ${styles.basis}`} role="group" aria-label="Equal opportunity basis"><button type="button" aria-pressed={state.basis === "minutes"} disabled={!minutesAvailable} onClick={() => update({ ...state, basis: "minutes", amount: 900 })}>Equal minutes</button><button type="button" aria-pressed={state.basis === "appearances"} onClick={() => update({ ...state, basis: "appearances", amount: 10 })}>Equal appearances</button></div>
      {!minutesAvailable && <p className={styles.note}>Minutes are unavailable for this season archive. Compare appearances instead.</p>}
      <RangeSlider id={`${uid}-amount`} label={state.basis === "minutes" ? "Minutes for each player" : "Appearances for each player"} min={state.basis === "minutes" ? 90 : 1} max={state.basis === "minutes" ? 9000 : 100} value={state.amount} formatValue={value => fmt(value)} onValueChange={amount => update({ ...state, amount })}/>
    </div>
    <figure className={styles.chart}>
      <figcaption><strong data-heading>Goals at the selected rate</strong><span>A calculation, not a prediction or an actual goal total.</span></figcaption>
      <div aria-live="polite" aria-atomic="true"><ChartBarTooltip className={styles.results} title="Goals at the selected rate" metric={`${state.basis === "minutes" ? "Minutes for each player" : "Appearances for each player"}: ${fmt(state.amount)}`} entries={(["messi", "ronaldo"] as const).map(player => ({ player, value: fmt(results[player], 2) }))} note="A calculation, not a prediction or an actual goal total.">{(["messi", "ronaldo"] as const).map((player: PlayerId) => <div key={player} className={styles.barRow} data-player={player}><div><span>{players[player].short}</span><strong data-testid={`${player}-projection`}>{fmt(results[player], 2)}</strong></div><div className={styles.track} aria-hidden="true"><span style={{ width: `${(results[player] ?? 0) / max * 100}%` }}/></div><small>{selected[player].label} · {`${fmt(scoringProjection(selected[player].players[player], state.basis, state.basis === "minutes" ? 90 : 1), 3)} ${state.basis === "minutes" ? "goals per 90 minutes" : "goals per appearance"}`}</small></div>)}</ChartBarTooltip></div>
      {(results.messi === null || results.ronaldo === null) && <p className={styles.note}>No rate is available without recorded playing time or appearances.</p>}
    </figure><StatImageButton placement="toolbar" stat={{ title: "Goals at the selected rate", context: `Scenario · ${state.amount} ${state.basis} each`, values: results, decimals: 2, date: data.snapshotDate, note: `A calculation, not a prediction or actual goal total. Messi: ${selected.messi.label}. Ronaldo: ${selected.ronaldo.label}.` }}/>
    <div className={styles.method}><p>{state.basis === "minutes" ? "Formula: recorded goals ÷ recorded minutes × selected minutes." : "Formula: recorded goals ÷ recorded appearances × selected appearances."}</p><p>Equal playing time does not adjust for opponents, team strength, age or competition. A substitute appearance still counts as one match.</p><div className={styles.actions}><Link className="text-link" href="/methodology">Sources &amp; counting rules<ArrowUpRight size={13}/></Link><button type="button" className="text-link" onClick={copy}><Share2 size={14}/>Share comparison</button></div>
      {share.url && <div className={styles.share}><p role="status">{share.message}</p><input aria-label="Comparison link" value={share.url} readOnly onFocus={event => event.currentTarget.select()}/></div>}
    </div>
  </section>;
}
