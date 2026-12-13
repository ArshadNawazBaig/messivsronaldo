"use client";

import { useEffect, useRef, useState } from "react";
import { PlayerImage } from "@/components/player-image";
import { Check, Vote } from "lucide-react";
import Link from "./public-link";
import { players } from "@/lib/football";
import { startingVotes } from "@/lib/voting/totals";
import type { VotePlayer, VoteState } from "@/lib/voting/model";
import styles from "./fan-vote.module.css";

async function requestVote(player?: VotePlayer): Promise<VoteState> {
  const send = async () => {
    const response = await fetch("/api/vote", {
      method: player ? "POST" : "GET", credentials: "same-origin", cache: "no-store",
      ...(player ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ player }) } : {}),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "unavailable");
    return result as VoteState;
  };
  // Serialize initialization and voting across tabs before a browser has a cookie.
  return navigator.locks ? navigator.locks.request("rivalry-fan-vote", send) : send();
}

export function FanVote() {
  const [state, setState] = useState<VoteState | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const submitting = useRef(false);
  const number = (value: number) => value.toLocaleString("en-US");
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (submitting.current) return;
      try {
        const result = await requestVote();
        if (active) { setState(result); setError(""); }
      } catch { if (active) setError("Voting is temporarily unavailable. Please try again."); }
      finally { if (active) setLoading(false); }
    };
    void refresh();
    window.addEventListener("focus", refresh);
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("rivalry-fan-vote");
    if (channel) channel.onmessage = refresh;
    return () => { active = false; window.removeEventListener("focus", refresh); channel?.close(); };
  }, [reload]);

  async function vote(player: VotePlayer) {
    if (submitting.current || !state || state.choice) return;
    submitting.current = true; setSaving(true); setError("");
    try {
      setState(await requestVote(player));
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("rivalry-fan-vote"); channel.postMessage("voted"); channel.close();
      }
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : "";
      setError(code === "cookies" ? "Allow this site’s voting cookie, then reload to vote."
        : code === "rate-limit" ? "Too many votes from this network. Please try again in an hour."
        : "Could not confirm your vote. Retry to check; your vote will not be counted twice.");
    } finally { submitting.current = false; setSaving(false); }
  }

  const total = state ? state.totals.messi + state.totals.ronaldo : 0;
  const messiShare = state ? state.totals.messi / total * 100 : 50;
  const share = (player: VotePlayer) => new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }).format((player === "messi" ? messiShare : 100 - messiShare) / 100);
  return <section className={styles.poll} aria-label="Fan vote" data-fan-vote>
    <p className={styles.disclosure}>{`Starting totals set by the publisher: Messi ${number(startingVotes.messi)}, Ronaldo ${number(startingVotes.ronaldo)}. These are not visitor votes; new votes are added separately.`}</p>
    <div className={styles.cards}>
      {(["messi", "ronaldo"] as const).map(player => <article className={`${styles.card} ${styles[player]}`} key={player} data-vote-player={player}>
        <div className={styles.identity}><PlayerImage artwork={player} alt="" width={players[player].imageWidth} height={players[player].imageHeight} sizes="100px" loading="lazy"/><div><span className="section-kicker">{player === "messi" ? "ARGENTINA" : "PORTUGAL"}</span><h2>{players[player].name}</h2></div></div>
        <strong className={styles.count} data-vote-total={player}>{state ? number(state.totals[player]) : "—"}</strong>
        <span className={styles.totalLabel}>Total including starting votes</span>
        <p className={styles.breakdown}>{`Starting: ${number(startingVotes[player])} · Visitor votes: ${state ? number(state.visitors[player]) : "—"}`}</p>
        <button type="button" className={styles.voteButton} disabled={loading || saving || !state || !!state.choice} onClick={() => void vote(player)} data-vote-button={player}>
          {state?.choice === player ? <Check size={18} aria-hidden="true"/> : <Vote size={18} aria-hidden="true"/>}
          {state?.choice === player ? "Your vote" : player === "messi" ? "Vote for Messi" : "Vote for Ronaldo"}
        </button>
      </article>)}
    </div>
    <div className={styles.feedback} role="status" aria-live="polite" aria-atomic="true">
      {saving ? "Saving your vote…" : state?.choice ? `Your vote for ${players[state.choice].name} is saved. This browser has already voted.` : loading ? "Loading voting results…" : "Choose one player. Your vote is final for this browser."}
    </div>
    {error && <div className={styles.error} role="alert"><p>{error}</p><button type="button" className="action-button" onClick={() => { setLoading(true); setReload(value => value + 1); }} disabled={saving || loading}>Try again</button></div>}
    {state && <section className={styles.results} aria-labelledby="vote-results-title">
      <div className={styles.resultHeading}><h2 id="vote-results-title">Poll results</h2><span>{`${number(state.visitors.messi + state.visitors.ronaldo)} visitor votes added`}</span></div>
      <div className={styles.shares}><span>Messi <strong>{share("messi")}</strong></span><span>Ronaldo <strong>{share("ronaldo")}</strong></span></div>
      <div className={styles.bar} aria-hidden="true"><span style={{ width: `${messiShare}%` }}/><span style={{ width: `${100 - messiShare}%` }}/></div>
      <p>Percentages include the publisher’s starting totals. Results update when you vote or return to this page.</p>
    </section>}
    <div className={styles.notes}><h2>How voting works</h2><p>One vote per browser while its voting cookie is kept. Clearing site data or using another browser can allow another vote. No account is required.</p><p>This is an informal fan poll, not a representative survey or a measure of either player’s ability.</p><Link href="/cookies#fan-voting">Voting cookie and privacy</Link><noscript><p>Enable JavaScript to load the results and cast your vote.</p></noscript></div>
  </section>;
}
