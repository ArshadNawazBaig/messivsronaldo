"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { PlayerImage } from "@/components/player-image";
import { ArrowDown, ArrowUp, ArrowUpRight, CornerDownLeft, Search, SearchX, X } from "lucide-react";
import Link from "./public-link";
import { NavigationIcon } from "./ui/navigation-icon";
import styles from "./site-search.module.css";

type SearchItem = { href: string; label: string };

const shortcuts = [
  { href: "/compare", label: "Compare stats" },
  { href: "/head-to-head", label: "Head to head" },
  { href: "/goals", label: "Career goals" },
  { href: "/seasons", label: "Years & seasons" },
  { href: "/champions-league", label: "Champions League" },
  { href: "/honours", label: "Trophies & awards" },
];
const profiles = [
  { id: "messi", first: "Lionel", last: "Messi", country: "Argentina" },
  { id: "ronaldo", first: "Cristiano", last: "Ronaldo", country: "Portugal" },
] as const;

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export function SiteSearch({ items, onClose }: { items: SearchItem[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [browse, setBrowse] = useState(false);
  const term = normalize(query);
  const words = term.split(" ");
  const suggestions = !term && !browse;
  const index = useMemo(() => items.map(item => ({
    ...item, text: normalize(item.label + " " + item.href),
  })), [items]);
  const matches = suggestions ? shortcuts : index.filter(({ text }) => words.every(word => text.includes(word)));

  useEffect(() => {
    dialog.current?.showModal();
    input.current?.focus();
  }, []);

  function close() {
    dialog.current?.close();
  }

  function reset(showAll = false) {
    setQuery("");
    setBrowse(showAll);
    input.current?.focus();
    results.current?.scrollTo(0, 0);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.nativeEvent.isComposing || event.shiftKey || event.altKey) return;
    if ((event.metaKey || event.ctrlKey) && event.key === "k") {
      event.preventDefault();
      input.current?.select();
      return;
    }
    if (event.ctrlKey || event.metaKey || !results.current) return;
    const links = Array.from(results.current.querySelectorAll("a"));
    if (event.key === "Enter" && event.target === input.current && term) {
      event.preventDefault();
      links[0]?.click();
    }
    if (!links.length || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    const index = links.findIndex(link => link === event.target);
    const next = event.key === "ArrowDown" ? index + 1 : index === -1 ? links.length - 1 : index - 1;
    (links[next] ?? input.current)?.focus();
  }

  return (
    <dialog ref={dialog} className={`search-dialog ${styles.dialog}`} aria-label="Search The Rivalry"
      onClose={onClose} onKeyDown={onKeyDown} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className={styles.content}>
        <div className={styles.top}>
          <div className={styles.field}>
            <Search size={20} aria-hidden="true" />
            <input ref={input} autoComplete="off" autoCapitalize="none" enterKeyHint="search"
              placeholder="Search players, stats, articles…" aria-label="Search pages"
              value={query} onChange={event => {
                setQuery(event.target.value);
                setBrowse(false);
                results.current?.scrollTo(0, 0);
              }} />
            {query && <button className={styles.clear} onClick={() => reset()}>Clear</button>}
          </div>
          <button className={styles.close} aria-label="Close search" onClick={close}><X size={19} aria-hidden="true" /></button>
        </div>
        <div className={`search-results ${styles.results}`} ref={results}>
          {suggestions && <div className={styles.profiles}>
            {profiles.map(({ id, first, last, country }) => (
              <Link key={id} href={`/players/${id}`} data-player={id} className={styles.profile}
                aria-label={`${first} ${last} profile`} onClick={close}>
                <PlayerImage artwork={id} sizes="78px" alt="" width={78} height={104} loading="eager" />
                <strong data-heading><span>{first}</span> {last}</strong>
                <span className={styles.country}><i className={`country-flag ${id}`} aria-hidden="true" />{country}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </div>}
          <div className={styles.section}>
            <span role="status">{term ? `${matches.length} ${matches.length === 1 ? "result" : "results"}` : browse ? "All pages" : "Quick links"}</span>
            {!term && <button onClick={() => reset(!browse)}>{browse ? "Show quick links" : "Browse all"}</button>}
          </div>
          <div className={suggestions ? styles.shortcuts : styles.list}>
            {matches.map(({ href, label }) => (
              <Link key={href} className={styles.item} href={href} onClick={close}>
                <NavigationIcon href={href} size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            ))}
          </div>
          {!matches.length && <div className={styles.empty}>
            <SearchX size={28} aria-hidden="true" />
            <h2>No matches found</h2>
            <p>Try a player, a competition or a stat like “goals”.</p>
            <button className="action-button" onClick={() => reset()}>Back to quick links</button>
          </div>}
        </div>
        <div className={styles.footer} aria-hidden="true">
          <span><kbd><ArrowUp size={12}/></kbd><kbd><ArrowDown size={12}/></kbd> Navigate</span>
          <span><kbd><CornerDownLeft size={12}/></kbd> Open</span>
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </div>
    </dialog>
  );
}
