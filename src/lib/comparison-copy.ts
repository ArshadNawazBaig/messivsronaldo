import { snapshotLabel, type Pair, type ScopeId } from "./data";
import { coverageLabel } from "./comparison-display";
import type { PublishedData } from "./published-data";

export const comparisonContentUpdated = "2026-10-06";
export const refreshedComparisons = new Set(["goals", "free-kicks", "la-liga", "honours", "assists", "penalties", "hat-tricks", "compare"]);
export const internationalAnswerUpdated = "2026-10-15";
export const comparisonContentRevisions: Record<string, string> = {
  about: "2026-12-13",
  "2026": "2026-10-26",
  goals: "2026-12-13", compare: "2026-12-13", records: "2026-12-13", methodology: "2026-12-13",
  "head-to-head": "2026-12-13", "world-cup": "2026-12-13", "champions-league": "2026-12-13",
  "la-liga": "2026-12-13", league: "2026-12-13",
};

// Match imports must not replace distinct page topics with a shared generic
// description. Goal-type pages retain their own verified classification cutoff.
export function comparisonDescription(page: { description: string; scope?: ScopeId; scoring?: boolean; focusMetric?: string }, data: PublishedData) {
  if (!page.scope) return page.description;
  const scope = data.scopes[page.scope];
  const metric = scope.metrics.find(item => item.id === page.focusMetric);
  const cutoff = page.scoring ? metric?.updatedThrough ?? data.baselineDate : scope.updatedThrough;
  return `${page.description} ${"Data cutoff: "}${cutoff}.`;
}

// Metadata and the visible introduction use the same published values. A new
// match must not make an older goal-type breakdown appear to be up to date.
export function comparisonIntro(slug: string, data: PublishedData, trophies?: Pair, target: "page" | "metadata" = "page") {
  if (slug === "about" && target === "page") {
    return "The Rivalry is an independent football database for anyone who’s heard a claim about Lionel Messi or Cristiano Ronaldo and asked, “Which matches are you counting?”";
  }
  const cutoff = (period: string) => target === "metadata" ? ` ${period}.` : "";
  const career = data.scopes.career;
  if (slug === "international") {
    const scope = data.scopes.international;
    const assists = scope.metrics.find(metric => metric.id === "assists");
    if (!assists) return undefined;
    return `International records: Messi ${scope.goals.messi} goals and ${assists.values.messi} assists; Ronaldo ${scope.goals.ronaldo} goals and ${assists.values.ronaldo} assists.${cutoff(scope.period)} Explore the match history and counting rules.`;
  }
  if (slug === "2026") {
    const year = data.scopes["2026"];
    return `2026 goals so far: Messi ${year.goals.messi}, Ronaldo ${year.goals.ronaldo}. Club and country, from 1 January.${cutoff(year.period)} Compare assists, appearances and minutes.`;
  }
  if (slug === "goals") return `Messi has ${career.goals.messi} career goals and Ronaldo has ${career.goals.ronaldo}. Compare club and international totals, appearances and scoring rates.${cutoff(career.period)}`;
  if (slug === "free-kicks") {
    const metric = career.metrics.find(item => item.id === "freeKicks");
    if (!metric) return undefined;
    return `Direct free-kick goals: Messi ${metric.values.messi}, Ronaldo ${metric.values.ronaldo}. Compare their totals and see what counts as a free-kick goal.${cutoff(metric.coverage ?? `Through ${snapshotLabel}`)}`;
  }
  if (slug === "la-liga") {
    const liga = data.scopes["la-liga"];
    return `Messi scored ${liga.goals.messi} La Liga goals in ${liga.appearances.messi} appearances; Ronaldo scored ${liga.goals.ronaldo} in ${liga.appearances.ronaldo}. Compare career totals and goals per game.`;
  }
  if (slug === "honours" && trophies) return `Messi: ${trophies.messi} team trophies. Ronaldo: ${trophies.ronaldo}. Compare the trophy list, counting rules and individual awards separately.${cutoff(`Through ${snapshotLabel}`)}`;
}

export function comparisonQuestions(slug: string, data: PublishedData) {
  const { career, club, international } = data.scopes;
  const year = data.scopes["2026"];
  const yearQuestion = {
    question: "How many goals have Messi and Ronaldo scored in 2026?",
    answer: `In the 2026 calendar year, Messi has ${year.goals.messi} goals and Ronaldo has ${year.goals.ronaldo}. These are senior club and international goals from 1 January, not all-time career totals. The match update log documents later additions.`,
    href: slug === "2026" ? "/updates" : "/2026",
    link: slug === "2026" ? "Published match updates" : "Messi vs Ronaldo 2026 Goals, Assists & Stats",
  };
  if (slug === "2026") return [
    yearQuestion,
    { question: "Are 2026 goals the same as career totals?", answer: `No. The 2026 comparison counts matches from 1 January 2026. Career totals cover all included senior seasons: Messi ${career.goals.messi} goals and Ronaldo ${career.goals.ronaldo}. A goal scored in 2026 belongs to both views, so the two totals must not be added together.`, href: "/goals", link: "Messi vs Ronaldo career goals" },
    { question: "Which matches count in 2026?", answer: "Choose 2026 in the archive to review each senior appearance, opponent, score and running goal total.", href: "/match-history#year=2026", link: "2026 match history" },
  ];
  if (slug === "international") {
    const assists = international.metrics.find(metric => metric.id === "assists");
    if (!assists) return [];
    return [
      { question: "How many international assists does Ronaldo have?", answer: `Ronaldo has ${assists.values.ronaldo} international assists in this dataset. Assist totals depend on how the final pass is classified.`, href: "/methodology", link: "Counting rules" },
      { question: "Why can international assist totals differ?", answer: "Assist totals depend on the matches covered and the provider’s definition of the final action before a goal. Compare definitions and cutoff dates. You can check recent additions in the update log.", href: "/insights/why-assist-totals-differ", link: "Why assist totals differ" },
      { question: "Do international friendlies and club friendlies count?", answer: "Career totals include senior competitive club games and recognized senior A internationals, including international friendlies." + " " + "Club friendlies, exhibitions, youth/reserve games and shootout kicks are excluded.", href: "/insights/what-counts-as-a-career-goal", link: "How we count" },
    ];
  }
  if (slug === "goals" || slug === "compare") return [
    { question: "How many matches have Messi and Ronaldo played?", answer: `Messi has ${career.appearances.messi} career appearances and Ronaldo has ${career.appearances.ronaldo}. A substitute appearance counts as one match.`, href: "/compare", link: "Messi vs Ronaldo Comparison Explorer" },
    { question: "How many goals have Messi and Ronaldo scored for club and country?", answer: `Messi: ${club.goals.messi} club goals and ${international.goals.messi} international goals. Ronaldo: ${club.goals.ronaldo} club goals and ${international.goals.ronaldo} international goals.`, href: "/international", link: "Messi vs Ronaldo International Goals & Assists — 2026" },
    { question: "Do international friendlies and club friendlies count?", answer: "Career totals include senior competitive club games and recognized senior A internationals, including international friendlies." + " " + "Club friendlies, exhibitions, youth/reserve games and shootout kicks are excluded.", href: "/insights/what-counts-as-a-career-goal", link: "How we count" },
    yearQuestion,
  ];
  if (slug === "free-kicks") return [
    { question: "What counts as a direct free-kick goal?", answer: "A direct free-kick goal is scored from the kick itself. A goal after a pass from a free kick is not a direct free-kick goal. Penalty goals are counted separately.", href: "/penalties", link: "Messi vs Ronaldo Penalties: Scored, Missed & Conversion" },
    { question: "How current are the free-kick totals?", answer: "We add a free kick to the total once we verify how the goal was scored. The match log lists the evidence and any gaps in coverage.", href: "/updates", link: "Published match updates" },
  ];
  if (slug === "la-liga") return [
    { question: "Who has more La Liga goals: Messi or Ronaldo?", answer: comparisonIntro(slug, data)!, href: "/scoring-calculator", link: "Messi vs Ronaldo Scoring Calculator: Compare Seasons & Rates" },
    { question: "Does this comparison cover only the years they both played in Spain?", answer: "These are their complete La Liga careers, including Messi’s seasons before Ronaldo arrived and after he left. Use the season archive for the shared 2009/10–2017/18 period.", href: "/seasons/2017-18", link: "Messi vs Ronaldo, 2017/18" },
  ];
  if (slug === "honours") return [
    { question: "Are Ballon d’Or awards included in the trophy total?", answer: "Overall trophy totals sum the team honours listed in the table, including youth and Olympic titles and the MLS conference championship. Ballon d’Or and other individual awards are separate. The table identifies youth and Olympic awards, conference championships and senior titles. The Supporters’ Shield and MLS Cup are different achievements. Participation exceptions for super cups are stated next to the category.", href: "/ballon-dor", link: "Ballon d’Or" },
  ];
  const scopeByPage: Record<string, ScopeId> = {
    "champions-league": "champions-league", international: "international", assists: "career", "2026": "2026",
    "world-cup": "world-cup", "copa-america-vs-euros": "copa-euros", "head-to-head": "head-to-head",
    clubs: "club", penalties: "career", "hat-tricks": "career", league: "league", "european-clubs": "european-clubs", records: "career",
  };
  const id = scopeByPage[slug];
  if (!id) return [];
  const scope = data.scopes[id];
  const metricId = slug === "assists" ? "assists" : slug === "penalties" ? "penalty-conversion" : slug === "hat-tricks" ? "hatTricks" : "goals-per-90";
  const metric = scope.metrics.find(item => item.id === metricId);
  const coverage = coverageLabel(metric?.coverage);
  return [
    ...(slug === "assists" ? [{ question: "International goals and assists", answer: comparisonIntro("international", data)!, href: "/international", link: "International goals and assists" }] : []),
    { question: "The comparison boundaries", answer: scope.description, href: "/methodology", link: "Methodology" },
    ...(metric ? [{ question: metric.label, answer: `${metric.explanation}${coverage ? ` ${coverage}.` : ""}`, href: `/glossary#${metric.id}`, link: "Football statistics glossary" }] : []),
    { question: "Which matches are included?", answer: "Filter the match archive by player, year and competition to see individual appearances and goals.", href: "/match-history", link: "Explore match history" },
  ];
}
