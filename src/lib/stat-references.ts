// Verification records for editors and data checks. Keep URLs out of public
// tables, downloads and client bundles. Match-specific records live in match-records.ts.
import type { AwardSlug } from "./awards";
import type { ClubSeason } from "./club-seasons";

export const sources = {
  updates: { name: "Published match updates", title: "Dated match records and provider definitions", url: "/updates", note: "Records published by the administrator after the reviewed baseline. API-Football assists use that provider’s convention; manual corrections include evidence and an explanation. Historical goal-type figures keep their own cutoff." },
  reference: { name: "Messi vs Ronaldo App", title: "Published career, club and international statistics", url: "https://www.messivsronaldo.app/", note: "Secondary statistical reference. Career assists and minutes follow this source's definitions; the figures are not represented as an official live feed." },
  international: { name: "Messi vs Ronaldo App", title: "International football", url: "https://www.messivsronaldo.app/international-stats/", note: "Secondary statistical reference. Career assists and minutes follow this source's definitions; the figures are not represented as an official live feed." },
  calendar: { name: "Calendar-year records", title: "2026 goals, assists and appearances", url: "https://www.messivsronaldo.app/calendar-year-stats/2026/", note: "January–December comparisons for club and country. 2026 is a partial year through the snapshot date; every year in the explorer has its own source URL." },
  miami: { name: "Inter Miami statistics", title: "Messi's competitive Inter Miami record", url: "https://www.messivsronaldo.app/all-time-stats/messi-inter-miami-stats/", note: "Includes MLS regular season, playoffs and other competitive club tournaments; not just MLS goals." },
  nassr: { name: "Al Nassr statistics", title: "Ronaldo's competitive Al Nassr record", url: "https://www.messivsronaldo.app/all-time-stats/ronaldo-al-nassr-stats/", note: "Includes the Arab Club Champions Cup. Club friendlies are excluded." },
  headToHead: { name: "Head-to-head records", title: "Matches in which both players appeared", url: "https://www.messivsronaldo.app/all-time-stats/games-vs-each-other/", note: "36 meetings: senior competitive club games and two senior international friendlies. Excludes the 2023 Riyadh exhibition." },
  trophies: { name: "Trophy register", title: "Team honours with competition and participation notes", url: "https://www.messivsronaldo.app/honours-and-achievements/", note: "Published team honours. Youth titles and conference honours are shown separately. Some super cups were awarded without the player appearing." },
  uefa: { name: "UEFA", title: "Champions League goals, assists and appearances", url: "https://www.uefa.com/uefachampionsleague/news/0297-1d3e8b524832-5bf371ab86ce-1000--most-assists-in-the-champions-league-cristiano-ronaldo-lea/", note: "Main competition only. UEFA reports 42 Ronaldo assists and 40 Messi assists; our career reference reports 41 for Ronaldo in this competition. UEFA's definition is retained in the Champions League view." },
  barcelona: { name: "FC Barcelona", title: "Leo Messi, FC Barcelona's historic record breaker", url: "https://www.fcbarcelona.com/en/football/first-team/news/2070529/leo-messi-fc-barcelonas-historic-record-breaker", note: "Messi's completed La Liga record: 474 goals in 520 appearances." },
  barcelonaStats: { name: "Barcelona statistical record", title: "Messi at Barcelona, by competition", url: "https://www.messivsronaldo.app/all-time-stats/messi-barcelona-stats/", note: "Assists, minutes and scoring breakdowns for Barcelona and La Liga." },
  madridStats: { name: "Real Madrid statistical record", title: "Ronaldo at Real Madrid, by competition", url: "https://www.messivsronaldo.app/all-time-stats/ronaldo-real-madrid-stats/", note: "Uses the standard 450 competitive Madrid goals; the club's own 451 total assigns a disputed deflected goal differently." },
  liga: { name: "Turkish Football Federation", title: "TamSaha, July 2020 — the shared Spanish era", url: "https://www.tff.org/Resources/Tamsaha/188/files/assets/common/downloads/publication.pdf", note: "Historical season table used in the 2009/10–2017/18 archive. Ronaldo's completed La Liga career: 311 goals in 292 appearances." },
  ballon: { name: "UEFA / Ballon d'Or", title: "History of the Ballon d'Or: all the winners", url: "https://www.uefa.com/ballondor/news/0287-195e642735da-0594342b9554-1000--history-of-the-ballon-d-or-all-the-winners/", note: "Winners through 2026. No award was presented in 2020." },
  iffhs: { name: "IFFHS archive", title: "World's best goalscorers — end of 2024", url: "https://iffhs.com/en/news/the-worlds-best-goalscorers-of-xxi-century-4198", note: "Historical cross-check: 850 Messi goals and 916 Ronaldo goals at the end of 2024. The 2025 and 2026 yearly additions reconcile with the new career totals." },
  ronaldoLatest: { name: "AS · Ronaldo", title: "Ronaldo reaches 989 career goals against Al Shabab", url: "https://as.com/futbol/internacional/brillante-cristiano-y-989-goles-f202612-n/", note: "Match report confirming Ronaldo’s goal and assist for Al Nassr." },
  messiLatest: { name: "Inter Miami · Messi", title: "Inter Miami’s win over New England Revolution", url: "https://www.intermiamicf.com/news/match-recap-inter-miami-cf-secures-1-2-comeback-victory-on-the-road-over-new-england-revolution", note: "Club report confirming Messi’s goal and assist in the regular season." },
} as const;

export function clubSeasonSource(season: Pick<ClubSeason, "slug">) {
  return `https://www.messivsronaldo.app/club-stats/${season.slug}/`;
}

export const peakYearSources = {
  messi: "https://www.uefa.com/news/026c-12f331da0b70-64b0980c3700-1000--messi-leaves-barca-a-salute/",
  ronaldo: "https://www.uefa.com/uefachampionsleague/news/0211-0e8866833d94-86d200f75b0a-1000--cristiano-ronaldo-takes-2013-by-storm/",
};

export const awardSources: Record<AwardSlug, { name: string; url: string }[]> = {
  "ballon-dor": [
    { name: "UEFA · Ballon d’Or", url: sources.ballon.url },
    { name: "UEFA · 2026 winner", url: "https://www.uefa.com/uefachampionsleague/news/02aa-21ec47378e70-b29defb43769-1000--harry-kane-wins-2026-mens-ballon-d-or/" },
  ],
  "golden-boots": [
    { name: "FC Barcelona", url: "https://www.fcbarcelona.com/en/news/1475053/messis-6th-golden-shoe-on-display-in-musum" },
    { name: "LALIGA", url: "https://www.laliga.com/en-GB/news/cristiano-ronaldo-receives-his-fourth-golden-shoe" },
  ],
  "man-of-the-match": [{ name: "WhoScored · Messi vs Ronaldo App", url: "https://www.messivsronaldo.app/detailed-stats/man-of-the-match-awards/" }],
  "fifa-awards": [{ name: "FIFA", url: "https://www.fifa.com/en/the-best-fifa-football-awards/2025/articles/all-award-winners-history" }],
  "uefa-awards": [
    { name: "UEFA", url: "https://www.uefa.com/uefachampionsleague/news/0250-0c5117e92c89-63778ff646c0-1000/" },
    { name: "UEFA · 1998–2018", url: "https://www.uefa.com/uefachampionsleague/news/0254-0e99d68ce583-a9362a08b3eb-1000--who-has-won-the-uefa-men-s-player-of-the-year-award/" },
  ],
};
