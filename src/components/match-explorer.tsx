"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import {
  defaultFilter, filterMatches, knockoutRounds, matchHash, matchPaths, matchViews, opponentTotals, pointsAdded,
  readFilters, type Appearance, type MatchFilter, type MatchView,
} from "@/lib/match-history";
import { type MatchPayload, unpackMatches } from "@/lib/match-payload";
import { ChartDownload } from "./chart-download";
import { ComparisonShare } from "./comparison-share";
import Link from "./public-link";
import { MatchList } from "./match-list";
import { Select } from "./ui/select";
import { useToolUrl } from "./use-tool-url";
import styles from "./match-history.module.css";

const pageSize = 12;
const views = Object.keys(matchViews) as MatchView[];
const sides = ["messi", "ronaldo"] as const;
const headings = {
  matches: "Match by match",
  opponents: "Goals by opponent",
  knockout: "Finals, semi-finals & knockout matches",
  points: "Points earned from goals",
};
const guidance = {
  matches: "Scores show the player’s team first. Each player has a separate row, even when they met. Shootout kicks are excluded.",
  opponents: "Ranked by combined goals. Choose an opponent to see the matches. A dash means we have no appearance on file for that player.",
  knockout: "Includes both legs of two-legged ties and play-offs. Third-place games are excluded. Finals count appearances on the pitch.",
  points: "Remove just the player’s goals and compare the result. A 2–1 win becomes a draw without one goal (+2 points), or a defeat without both (+3). Includes league, group and qualifying games with a known score and standard points rules.",
};

function totals(rows: Appearance[]) {
  return {
    games: rows.length,
    goals: rows.reduce((sum, row) => sum + row.goals, 0),
    scoring: rows.filter(row => row.goals > 0).length,
    hatTricks: rows.filter(row => row.goals >= 3).length,
    points: rows.reduce((sum, row) => sum + (pointsAdded(row) ?? 0), 0),
  };
}

export function MatchExplorer({ archive, view }: { archive: MatchPayload; view: MatchView }) {
  const rows = useMemo(() => unpackMatches(archive), [archive]);
  const [filters, setFilters] = useState({ ...defaultFilter, view });
  const [page, setPage] = useState(0);
  const results = useRef<HTMLDivElement>(null);
  const updateUrl = useToolUrl();
  const competitions = useMemo(() => [...new Set(rows.map(row => row.competition))].sort((a,b) => a.localeCompare(b, "en")), [rows]);
  const years = useMemo(() => [...new Set(rows.map(row => row.date.slice(0, 4)))], [rows]);
  useEffect(() => {
    function restore() {
      setFilters(readFilters(window.location.hash, competitions, years, view));
      setPage(0);
    }
    restore();
    window.addEventListener("hashchange", restore);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("popstate", restore);
    };
  }, [competitions, years, view]);

  function change(values: Partial<MatchFilter>) {
    const next = { ...filters, ...values };
    setFilters(next);
    setPage(0);
    updateUrl(matchHash(next) || "#");
  }
  function showPage(next: number) {
    setPage(next);
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start" });
  }
  function picker(field: "player" | "competition" | "year" | "stage", label: string, all: string, values: string[]) {
    return <div className={styles.picker}>
      <label htmlFor={`match-${field}`}>{label}</label>
      <Select id={`match-${field}`} label={label} value={filters[field] || "all"}
        options={[{ value: "all", label: all }, ...values.map(value => ({
          value, label: field === "player" ? value === "messi" ? "Messi" : "Ronaldo" : value,
        }))]}
        onValueChange={value => change({ [field]: value === "all" ? "" : value })}/>
    </div>;
  }

  const matches = useMemo(() => filterMatches(rows, filters), [rows, filters]);
  const grouped = view === "opponents" ? opponentTotals(matches) : null;
  const count = grouped?.length ?? matches.length;
  const offset = page * pageSize;
  const points = view === "points";
  const stats = {
    messi: totals(matches.filter(row => row.player === "messi")),
    ronaldo: totals(matches.filter(row => row.player === "ronaldo")),
  };
  const measures = [
    ["goals", "Goals"], ["games", "Recorded appearances"], ["scoring", "Scoring games"],
    ["hatTricks", "Hat-tricks"], ...(points ? [["points", "Points added"]] as const : []),
  ] as const;
  const opponents = [...new Set(matches.map(row => row.opponent))];
  const topic = [filters.competition, filters.stage || headings[view], filters.opponent && (opponents.length === 1 ? `vs ${opponents[0]}` : `vs ${opponents.length} opponents`), filters.year].filter(Boolean).join(" · ");

  const rate = (player: typeof sides[number]) => stats[player].games
    ? `${(stats[player].goals / stats[player].games).toFixed(2)} goals per game` : "No appearances";

  return <section className={styles.panel} aria-label="Match explorer">
    <nav className={styles.tabs} aria-label="Explore match history">
      {views.map(key => <Link key={key} aria-current={view === key ? "page" : undefined} scroll={false}
        href={matchPaths[key] + matchHash({ ...filters, stage: key === view ? filters.stage : "" })}>{matchViews[key]}</Link>)}
    </nav>
    <div className={styles.filters}>
      <div className={styles.picker}>
        <label htmlFor="opponent">Opponent</label>
        <div className={styles.search}><Search size={16} aria-hidden/>
          <input id="opponent" type="search" placeholder="Search teams" maxLength={80} value={filters.opponent}
            onChange={e => change({ opponent: e.target.value })}/></div>
      </div>
      {picker("competition", "Competition", "All competitions", competitions)}
      {picker("year", "Year", "All years", years)}
      {picker("player", "Player", "Both", [...sides])}
      {view === "knockout" && picker("stage", "Round", "All knockouts", knockoutRounds)}
    </div>
    <div className={styles.heading}>
      <h2>{headings[view]}</h2>
      <button type="button" onClick={() => change({ ...defaultFilter, view })}>Reset filters</button>
    </div>
    <p className={styles.note}>{guidance[view]}</p>
    <div className={styles.summary} aria-live="polite">
      {sides.filter(player => !filters.player || filters.player === player).map(player => {
        const stat = stats[player];
        return <div key={player} className={styles[player]}>
          <h3>{player === "messi" ? "Lionel Messi" : "Cristiano Ronaldo"}</h3>
          <strong>{stat.games ? (points ? stat.points : stat.goals) : "—"}</strong>
          <span>{points ? "points added" : "goals"}</span>
          <small>{stat.games.toLocaleString("en-US")} recorded {stat.games === 1 ? "appearance" : "appearances"}</small>
        </div>;
      })}
    </div>
    <p className={styles.note}><b>{matches.length.toLocaleString("en-US")} of {rows.length.toLocaleString("en-US")} appearances</b> in this view. <Link href="/methodology#match-sources">Counting rules</Link></p>
    {!count ? <p role="status" className={styles.empty}>No recorded matches fit these filters. Try another year or competition.</p> : <>
      <div className={styles.actions}>
        {!filters.player && <ChartDownload chart={{
          kind: "comparison", title: topic, filename: topic,
          labels: { messi: rate("messi"), ronaldo: rate("ronaldo") },
          rows: measures.map(([key, label]) => ({ label, decimals: 0, values: {
            messi: stats.messi.games ? stats.messi[key] : null, ronaldo: stats.ronaldo.games ? stats.ronaldo[key] : null,
          } })),
          note: "Senior appearances only. Shootout kicks are excluded. A dash means no recorded appearances for the selected filters.",
        }}/>}
        <ComparisonShare context={topic} hash={matchHash(filters)}/>
      </div>
      <div ref={results} className={styles.results} tabIndex={-1} role="group" aria-label="Filtered results">
        {grouped ? <div className={styles.opponents}>
        <div><span>Opponent</span><span>Messi</span><span>Ronaldo</span></div>
        {grouped.slice(offset, offset + pageSize).map(([opponent, goals]) =>
          <Link key={opponent} href={matchPaths.matches + matchHash({ ...filters, opponent })} scroll={false}>
            <span>{opponent}</span><b className={styles.messi}>{goals.messi ?? "—"}</b>
            <b className={styles.ronaldo}>{goals.ronaldo ?? "—"}</b><ChevronRight size={15} aria-hidden/>
          </Link>)}
        </div> : <MatchList rows={matches.slice(offset, offset + pageSize)} points={points}/>}
      </div>
      <div className={styles.pages}>
        <button type="button" disabled={page === 0} onClick={() => showPage(page - 1)} aria-label="Previous results"><ChevronLeft size={17}/></button>
        <span role="status">{offset + 1}–{Math.min(count, offset + pageSize)} of {count.toLocaleString("en-US")} {grouped ? "opponents" : "appearances"}</span>
        <button type="button" disabled={offset + pageSize >= count} onClick={() => showPage(page + 1)} aria-label="Next results"><ChevronRight size={17}/></button>
      </div>
    </>}
  </section>;
}
