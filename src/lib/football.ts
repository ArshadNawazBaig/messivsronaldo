import { playerPortraits } from "./player-artwork";

export type PlayerId = "messi" | "ronaldo";
export type Pair = { messi: number; ronaldo: number };
export type GoalMode = "total" | "per-game" | "per-90";
export type MetricGroup = "overview" | "scoring";
export type ScopeId = "career" | "2026" | "club" | "international" | "champions-league" | "la-liga" | "world-cup" | "copa-euros" | "current-clubs" | "league" | "european-clubs" | "career-europe" | "head-to-head";
export type SourceId = keyof typeof import("./stat-references").sources;
export interface Metric { id: string; label: string; values: Pair; unit?: string; decimals?: number; source: SourceId[]; explanation: string; derived?: boolean; group: MetricGroup; lowerIsBetter?: boolean; coverage?: string; updatedThrough?: string; ratioInputs?: { numerator: Pair; denominator: Pair } }
export interface Scope { id: string; label: string; shortLabel: string; description: string; period: string; updatedThrough: string; goals: Pair; appearances: Pair; minutes: Pair; metrics: Metric[]; source: SourceId[]; answer: string }
export interface Stats { goals: Pair; assists: Pair; appearances: Pair; minutes: Pair; hatTricks?: Pair; freeKicks?: Pair; outsideBox?: Pair; insideBox?: Pair; leftFoot?: Pair; rightFoot?: Pair; headers?: Pair; otherBody?: Pair; penalties?: Pair; penaltyAttempts?: Pair }
export const players = {
  messi: { name: "Lionel Messi", short: "Messi", number: "10", country: "Argentina", countryCode: "ARG", born: "1987-06-24", birthplace: "Rosario, Argentina", image: playerPortraits.messi.src, imageWidth: playerPortraits.messi.width, imageHeight: playerPortraits.messi.height, imageAlt: playerPortraits.messi.alt, tagline: "Argentina · Born in Rosario, 24 June 1987", awards: [2009, 2010, 2011, 2012, 2015, 2019, 2021, 2023] },
  ronaldo: { name: "Cristiano Ronaldo", short: "Ronaldo", number: "7", country: "Portugal", countryCode: "POR", born: "1985-02-05", birthplace: "Funchal, Portugal", image: playerPortraits.ronaldo.src, imageWidth: playerPortraits.ronaldo.width, imageHeight: playerPortraits.ronaldo.height, imageAlt: playerPortraits.ronaldo.alt, tagline: "Portugal · Born in Funchal, 5 February 1985", awards: [2008, 2013, 2014, 2016, 2017] },
} as const;

export function ratio(numerator: number | null, denominator: number | null): number | null {
  return numerator === null || denominator === null || denominator <= 0 ? null : numerator / denominator;
}
const combine = (a: Pair, b: Pair, operation: (a: number, b: number) => number): Pair => ({ messi: operation(a.messi, b.messi), ronaldo: operation(a.ronaldo, b.ronaldo) });
// Keep browser helpers independent of the historical snapshot and scope building.
export const scopeIds: ScopeId[] = ["2026", "career", "club", "international", "champions-league", "la-liga", "world-cup", "copa-euros", "current-clubs", "league", "european-clubs", "career-europe", "head-to-head"];
export function isScope(value: string | null): value is ScopeId { return value !== null && scopeIds.includes(value as ScopeId); }
export function getGoalValues(scope: Scope, mode: GoalMode): Pair {
  if (mode === "per-game") return combine(scope.goals, scope.appearances, (a, b) => a / b);
  if (mode === "per-90") return combine(scope.goals, scope.minutes, (a, b) => a * 90 / b);
  return scope.goals;
}
export const awardHistory = Array.from({ length: 19 }, (_, i) => { const year = 2008 + i; return { year, messi: players.messi.awards.filter(y => y <= year).length, ronaldo: players.ronaldo.awards.filter(y => y <= year).length }; });
