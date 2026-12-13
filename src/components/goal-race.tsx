"use client";

import { useRef, useState } from "react";
import { ChevronRight, Target, X } from "lucide-react";
import { milestoneGames } from "@/lib/engagement";
import { players } from "@/lib/football";
import { useFootballData } from "./data-provider";
import Link from "./public-link";
import styles from "./comparison-card.module.css";

const target = 1000;
const playerIds = ["messi", "ronaldo"] as const;

export function GoalRace() {
  const { scopes } = useFootballData();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pace, setPace] = useState("0.80");
  const rate = Number(pace);
  const valid = rate >= 0.01 && rate <= 10 && rate === Number(rate.toFixed(2));
  const goals = scopes.career.goals;
  return (
    <>
      <button
        type="button"
        className={styles.countdown}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <span className={styles.raceTitle}>
          <span className={styles.target}>
            <Target size={25} aria-hidden="true" />
          </span>
          <b data-heading>
            Race to 1,000 <span>goals</span>
          </b>
        </span>
        <span className={styles.duel}>
          {playerIds.map((id) => (
            <span key={id} className={styles[id]}>
              <span className={styles.trackText}>
                <b>{players[id].short}</b>
                <span>{goals[id] >= target ? "Reached" : `${target - goals[id]} to go`}</span>
              </span>
              <span className={styles.track}>
                <i style={{ width: `${Math.min(100, (goals[id] / target) * 100)}%` }} />
              </span>
            </span>
          ))}
        </span>
        <ChevronRight size={20} aria-hidden="true" />
      </button>
      <dialog
        className={styles.planner}
        ref={dialog}
        aria-labelledby="race-heading"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className={styles.heading}>
            <h2 id="race-heading">Race to 1,000 goals</h2>
            <button aria-label="Close" onClick={() => dialog.current?.close()}>
              <X size={21} />
            </button>
          </div>
          <p>How many more matches would each player need at the same scoring pace?</p>
          <label>
            Goals per appearance
            <input
              type="number"
              value={pace}
              onChange={(event) => setPace(event.target.value)}
              step="0.01"
              min="0.01"
              max="10"
              inputMode="decimal"
            />
          </label>
          <div aria-live="polite">
            {valid ? (
              playerIds.map((id) => {
                const count = milestoneGames(goals[id], target, rate);
                return (
                  <p key={id} className={styles[id]}>
                    {players[id].short} · {goals[id]} goals{" "}
                    <strong>
                      {count === 0 ? "Target reached" : `${count} more ${count === 1 ? "match" : "matches"}`}
                    </strong>
                  </p>
                );
              })
            ) : (
              <p>Enter a rate from 0.01 to 10 with up to two decimal places.</p>
            )}
          </div>
          <p className={styles.note}>
            Estimates use published career totals and round up to a whole match.
          </p>
          <Link href="/records#goal-progress" onClick={() => dialog.current?.close()}>
            Follow match-by-match progress <ChevronRight size={17} />
          </Link>
          <Link href="/milestone-planner" onClick={() => dialog.current?.close()}>
            Set separate rates and targets <ChevronRight size={17} />
          </Link>
        </div>
      </dialog>
    </>
  );
}
