"use client";

import dynamic from "next/dynamic";

// Several tools share one route. Keep the HTML server-rendered, and load
// only the interactive code for the tool selected by that page.
export const Comparison = dynamic(() => import("./comparison").then(mod => mod.Comparison));
export const ScoringCalculator = dynamic(() => import("./scoring-calculator").then(mod => mod.ScoringCalculator));
export const FootballQuiz = dynamic(() => import("./football-quiz").then(mod => mod.FootballQuiz));
export const FanVote = dynamic(() => import("./fan-vote").then(mod => mod.FanVote));
export const SeasonComparison = dynamic(() => import("./season-comparison").then(mod => mod.SeasonComparison));
export const MilestonePlanner = dynamic(() => import("./milestone-planner").then(mod => mod.MilestonePlanner));
export const CorrectionForm = dynamic(() => import("./correction-form").then(mod => mod.CorrectionForm));
export const CareerTimeline = dynamic(() => import("./career-timeline").then(mod => mod.CareerTimeline));
export const MatchExplorer = dynamic(() => import("./match-explorer").then(mod => mod.MatchExplorer));
