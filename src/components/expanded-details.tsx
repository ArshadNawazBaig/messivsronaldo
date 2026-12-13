export { teamTrophyTotals, trophyRows } from "@/lib/team-honours";
import { StatImageButton } from "@/components/admin-stat-export";
import Link from "@/components/public-link";
import { getPublishedData } from "@/lib/server-data";
import { players } from "@/lib/football";
export async function CurrentHighlights() {
    const { scopes } = await getPublishedData();
    const highlights = [
        { href: "/2026", title: "2026 goals", values: scopes["2026"].goals, detail: "Club & country this calendar year" },
        { href: "/clubs#scope=current-clubs", title: "Current club goals", values: scopes["current-clubs"].goals, detail: "Inter Miami / Al Nassr" },
        { href: "/records", title: "Goals to reach 1,000", values: { messi: Math.max(0, 1000 - scopes.career.goals.messi), ronaldo: Math.max(0, 1000 - scopes.career.goals.ronaldo) }, detail: "Career totals" },
    ];
    return <section className="current-strip" aria-label="2026 highlights">{highlights.map(item => <article className="current-tile" key={item.href}><Link href={item.href}><span className="current-title" data-heading>{item.title}</span><strong><span className="messi-text"><small>Messi</small>{item.values.messi}</span><span className="ronaldo-text"><small>Ronaldo</small>{item.values.ronaldo}</span></strong><p>{item.detail}</p></Link><StatImageButton stat={{ title: item.title, context: item.detail, values: item.values, lowerIsBetter: item.href === "/records" }}/></article>)}</section>;
}
export async function ClubBreakdown({ only }: {
    only?: "messi" | "ronaldo";
}) {
    const { clubs } = await getPublishedData();
    return <section aria-label="Club-by-club statistics"><div className="section-title-row"><div><span className="section-kicker">CLUB RECORDS</span><h2>Club by club<span className="heading-dot">.</span></h2></div></div><div className="club-columns">{(["messi", "ronaldo"] as const).filter(p => !only || p === only).map(player => <div className="club-column" key={player}><h2 className={`${player}-text`}>{players[player].name}</h2>{clubs.filter(c => c.player === player).toReversed().map(club => <article className="panel club-card" key={club.id}><span className="section-kicker">{club.period}</span><StatImageButton player={player} stats={[...["goals", "assists", "appearances", "minutes", "hatTricks"].map(field => ({ title: field === "hatTricks" ? "Hat-tricks" : field === "minutes" ? "Minutes played" : field[0].toUpperCase() + field.slice(1), context: `${club.name} · ${club.period}`, values: { messi: null, ronaldo: null, [player]: club[field as "goals" | "assists" | "appearances" | "minutes" | "hatTricks"] }, note: "Competitive first-team matches" })), { title: "Goals per 90 minutes", context: `${club.name} · ${club.period}`, values: { messi: null, ronaldo: null, [player]: club.minutes ? club.goals * 90 / club.minutes : null }, decimals: 2, note: "Competitive first-team matches" }]} /><h3>{club.name}</h3><div className="club-stat-grid"><div><strong className={`${player}-text`}>{club.goals}</strong><span>GOALS</span></div><div><strong>{club.assists}</strong><span>ASSISTS</span></div><div><strong>{club.appearances}</strong><span>APPEARANCES</span></div></div><p>{`${club.minutes.toLocaleString("en-US")} minutes · ${(club.goals * 90 / club.minutes).toFixed(2)} goals per 90 · ${club.hatTricks} hat-tricks`}</p><Link href="/methodology">Club counting rules</Link></article>)}</div>)}</div><p className="freshness-note">{`Competitive first-team matches only. Manchester United combines both spells. Ronaldo’s Real Madrid total uses the standard 450-goal convention; the club’s own 451 count assigns a disputed goal differently.`}</p></section>;
}
