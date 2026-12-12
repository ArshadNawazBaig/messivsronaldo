import Link from "./public-link";
import { ArrowUpRight } from "lucide-react";
import { toolLinks } from "@/lib/tools";
import styles from "./interactive-tools.module.css";

export function ToolCards({ compact = false }: { compact?: boolean } = {}) {
  return <section className={compact ? styles.compactTools : undefined} aria-label="Tools &amp; games"><div className="section-title-row"><h2>{compact ? "Tools & games" : "Explore. Play. Compare."}</h2>{!compact && <Link className="text-link" href="/tools">Tools &amp; games<ArrowUpRight size={14}/></Link>}</div><div className={styles.grid}>{toolLinks.map(tool => <Link className={styles.card} href={tool.href} key={tool.href}>{!compact && <span>{tool.number} / THE RIVALRY</span>}<h3>{tool.label}</h3><p>{tool.description}</p><ArrowUpRight size={compact ? 16 : 20} aria-hidden="true"/></Link>)}</div></section>;
}
export function ToolNavigation({ current }: { current: string }) {
  return <nav className={styles.navigation} aria-label="Tools &amp; games"><Link href="/tools" aria-current={current === "tools" ? "page" : undefined}>Tools &amp; games</Link>{toolLinks.map(tool => <Link key={tool.href} href={tool.href} aria-current={tool.href === `/${current}` ? "page" : undefined}>{tool.label}</Link>)}</nav>;
}
