"use client";
import { StatImageButton } from "@/components/admin-stat-export";
import Link from "@/components/public-link";
import { PlayerMatchup } from "@/components/player-matchup";
import { Select } from "@/components/ui/select";
import { InteractiveChart } from "./interactive-chart";
import { ChartBarTooltip } from "./chart-tooltip";
import { useRouter } from "@/components/public-link";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, Info } from "lucide-react";
import { seasons, seasonTotals, type CompetitionId } from "@/lib/seasons";
import { sources } from "@/lib/football";
export function SeasonExplorer({ selected = "all" }: {
    selected?: string;
}) {
    const router = useRouter();
    const [competition, setCompetition] = useState<CompetitionId>("league");
    const [rate, setRate] = useState(false);
    useEffect(() => {
        function restore() { const p = new URLSearchParams(window.location.hash.slice(1)); setCompetition(p.get("competition") === "ucl" ? "ucl" : "league"); setRate(p.get("rate") === "1"); }
        restore();
        window.addEventListener("hashchange", restore);
        window.addEventListener("popstate", restore);
        return () => { window.removeEventListener("hashchange", restore); window.removeEventListener("popstate", restore); };
    }, []);
    function update(nextCompetition: CompetitionId, nextRate: boolean) {
        setCompetition(nextCompetition);
        setRate(nextRate);
        window.history.pushState(null, "", `#competition=${nextCompetition}&rate=${nextRate ? "1" : "0"}`);
    }
    const rows = selected === "all" ? seasons : seasons.filter(s => s.slug === selected);
    const total = seasonTotals(rows, competition);
    const name = competition === "league" ? "La Liga" : "Champions League";
    const max = Math.max(...rows.flatMap(row => (["messi", "ronaldo"] as const).map(p => rate ? row[competition][p].goals / row[competition][p].appearances : row[competition][p].goals)));
    return <section className="season-explorer"><div className="season-controls panel"><div className="scope-tabs" role="group" aria-label="Season competition"><button aria-pressed={competition === "league"} className={competition === "league" ? "selected" : ""} onClick={() => update("league", rate)}>La Liga</button><button aria-pressed={competition === "ucl"} className={competition === "ucl" ? "selected" : ""} onClick={() => update("ucl", rate)}>Champions League</button></div><div className="season-select"><Select id="season-picker" label="Season" menuLabel="Shared Spanish seasons" value={selected} icon={CalendarDays} onValueChange={value => router.push(`${value === "all" ? "/seasons" : `/seasons/${value}`}#competition=${competition}&rate=${rate ? "1" : "0"}`)} options={[{ value: "all", label: "All years & seasons" }, ...seasons.map(s => ({ value: s.slug, label: s.label }))]}/></div><label className="checkbox-label"><input type="checkbox" checked={rate} onChange={event => update(competition, event.target.checked)}/>Per appearance</label></div><div className="calendar-matchup"><PlayerMatchup values={{
            messi: rate ? (total.messi.appearances ? total.messi.goals / total.messi.appearances : null) : total.messi.goals,
            ronaldo: rate ? (total.ronaldo.appearances ? total.ronaldo.goals / total.ronaldo.appearances : null) : total.ronaldo.goals,
        }} label={rate ? "GOALS / APPEARANCE" : "TOTAL GOALS"} accessibleLabel={rate ? "goals per appearance" : "goals"} context={`${selected === "all" ? "2009/10–2017/18" : rows[0].label} · ${name}`} details={{ messi: `${total.messi.appearances} appearances`, ronaldo: `${total.ronaldo.appearances} appearances` }} decimals={rate ? 2 : 0} exportData={{ title: rate ? "Goals per appearance" : "Goals", context: `${selected === "all" ? "2009/10–2017/18" : rows[0].label} · ${name}`, note: "Historical season archive · Qualifying rounds excluded" }}/></div><InteractiveChart key={`${competition}-${rate}-${selected}`} title="Shared Spanish seasons" initialRecord={selected === "all" ? undefined : selected}
        metrics={[{ id: "goals", label: rate ? "Goals per appearance" : "Goals", decimals: rate ? 2 : 0 }]}
        records={seasons.map(season => ({ id: season.slug, label: season.label, values: { goals: { messi: rate ? (season[competition].messi.appearances ? season[competition].messi.goals / season[competition].messi.appearances : null) : season[competition].messi.goals, ronaldo: rate ? (season[competition].ronaldo.appearances ? season[competition].ronaldo.goals / season[competition].ronaldo.appearances : null) : season[competition].ronaldo.goals } }, href: `/seasons/${season.slug}#competition=${competition}&rate=${rate ? "1" : "0"}` }))}
        source={sources.liga.url} sourceLabel="TFF source table" /><div className="panel season-chart"><div className="panel-heading"><div><span className="section-kicker">THE SAME SEASONS. THE SAME COMPETITION.</span><h2>{selected === "all" ? "Nine seasons, side by side." : `${rows[0].label}, side by side.`}</h2></div><div className="chart-legend"><span><i className="legend-dot messi-dot"/>Messi</span><span><i className="legend-dot ronaldo-dot"/>Ronaldo</span></div></div><div className="season-bar-chart">{rows.map(row => <div className="season-bar-row" key={row.slug}><Link href={`/seasons/${row.slug}#competition=${competition}&rate=${rate ? "1" : "0"}`}>{row.label}</Link><div><StatImageButton stat={{ title: rate ? "Goals per appearance" : "Goals", context: `${row.label} · ${name}`, values: { messi: rate ? row[competition].messi.goals / row[competition].messi.appearances : row[competition].messi.goals, ronaldo: rate ? row[competition].ronaldo.goals / row[competition].ronaldo.appearances : row[competition].ronaldo.goals }, decimals: rate ? 2 : 0, note: "Historical season archive · Qualifying rounds excluded" }}/><ChartBarTooltip className="season-bar-pair" title={`${row.label} · ${name}`} metric={rate ? "Goals per appearance" : "Goals"} entries={(["messi", "ronaldo"] as const).map(player => { const value = rate ? row[competition][player].goals / row[competition][player].appearances : row[competition][player].goals; return { player, value: value.toLocaleString("en-US", { minimumFractionDigits: rate ? 2 : 0, maximumFractionDigits: rate ? 2 : 0 }) }; })}>{(["messi", "ronaldo"] as const).map(player => {
                const value = rate ? row[competition][player].goals / row[competition][player].appearances : row[competition][player].goals;
                return <div className="season-bar" key={player}><span className={player} style={{ width: `${value / max * 86}%` }}/><strong className={`${player}-text`}>{rate ? value.toFixed(2) : value}<span className="sr-only">{player} {rate ? "goals per appearance" : "goals"}</span></strong></div>;
            })}</ChartBarTooltip></div></div>)}</div><div className="stats-footnote"><span><Info size={14}/>League and Champions League figures are kept separate.</span><a href={sources.liga.url} target="_blank" rel="noreferrer">TFF source table <ArrowUpRight size={13}/></a></div></div><div className="prose panel"><h2>Read the shared era carefully</h2><p>{selected === "all" ? "From 2009/10 to 2017/18, both players competed in Spain: Messi with Barcelona, Ronaldo with Real Madrid." : `This page compares their ${rows[0].label} season in the selected competition.`}{` In this ${name} selection, Messi scored ${total.messi.goals} goals in ${total.messi.appearances} appearances and Ronaldo scored ${total.ronaldo.goals} in ${total.ronaldo.appearances}.`}</p><p>The per-appearance totals divide the combined goals by the combined appearances. They are not an average of rounded season rates. Domestic cups, national-team games and other competitions are excluded. Champions League figures exclude qualifying rounds.</p><p>Source: the Turkish Football Federation’s July 2020 TamSaha comparison table. <a href={sources.liga.url} target="_blank" rel="noreferrer">Read the publication <ArrowUpRight size={13}/></a></p></div></section>;
}
