"use client";
import dynamic from "next/dynamic";
import { SocialLinks } from "./social-links";
import { useFootballData } from "@/components/data-provider";
import { honoursNavigation } from "@/lib/awards";
import { toolLinks } from "@/lib/tools";
import Link from "@/components/public-link";
import { AppImage } from "@/components/app-image";
import { NavigationIcon } from "./ui/navigation-icon";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUp, CalendarDays, ChartNoAxesColumn, Check, ChevronDown, Globe2, Menu, Search, Shield, Swords, X } from "lucide-react";
const SiteSearch = dynamic(() => import("./site-search").then(mod => mod.SiteSearch), { ssr: false });

const comparisonItems = [
    { href: "/", label: "Overview" },
    { href: "/compare", label: "Compare stats" },
    { href: "/2026", label: "2026 stats" },
    { href: "/seasons", label: "Years & seasons" },
    { href: "/honours", label: "Trophies & awards" },
];
const competitionItems = [
    { href: "/clubs", label: "Club by club" },
    { href: "/champions-league", label: "Champions League" },
    { href: "/la-liga", label: "La Liga" },
    { href: "/world-cup", label: "World Cup" },
    { href: "/international", label: "International" },
];
const scoringItems = [
    { href: "/scoring-calculator", label: "Scoring calculator" },
    { href: "/goals", label: "Career goals" },
    { href: "/assists", label: "Assists" },
    { href: "/penalties", label: "Penalties" },
    { href: "/free-kicks", label: "Free kicks" },
    { href: "/hat-tricks", label: "Hat-tricks" },
    { href: "/head-to-head", label: "Head-to-head" },
    { href: "/records", label: "Career milestones" },
];
const honoursItems = honoursNavigation;
const editorialItems = [
    { href: "/glossary", label: "Football statistics glossary" },
    { href: "/answers", label: "Quick answers" },
    { href: "/tools", label: "Tools & games" },
    ...toolLinks.filter(tool => tool.href !== "/scoring-calculator").map(tool => ({ href: tool.href, label: tool.label })),
    { href: "/insights", label: "The reading room" },
    { href: "/methodology", label: "Methodology" },
];
const clubSeasonLink = { href: "/club-stats", label: "Club seasons" };
const navItems = [...comparisonItems, ...competitionItems, ...honoursItems.slice(1), clubSeasonLink];
function isActivePath(pathname: string, href: string) {
    return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}
const searchItems = [{ href: "/goals-by-opponent", label: "Goals by opponent" }, { href: "/big-games", label: "Big games, finals & knockouts" }, { href: "/points-contribution", label: "Points won from goals" }, { href: "/glossary", label: "Football statistics glossary" }, { href: "/answers", label: "Quick answers" }, { href: "/tools", label: "Tools & games" }, ...toolLinks.filter(tool => tool.href !== "/scoring-calculator").map(tool => ({ href: tool.href, label: tool.label })), { href: "/scoring-calculator", label: "Scoring calculator" }, ...[["terms", "Terms of use"], ["privacy", "Privacy policy"], ["cookies", "Cookie policy"], ["disclaimer", "Editorial disclaimer"], ["accessibility", "Accessibility"], ["contact", "Contact & corrections"], ["sitemap", "Site map"]].map(([slug, label]) => ({ href: `/${slug}`, label })), ...navItems, { href: "/penalties", label: "Penalties & conversion" }, { href: "/free-kicks", label: "Free kicks & goal types" }, { href: "/hat-tricks", label: "Hat-tricks" }, { href: "/head-to-head", label: "Direct head-to-head meetings" }, { href: "/copa-america-vs-euros", label: "Copa América vs Euros" }, { href: "/european-clubs", label: "European club records" }, { href: "/league", label: "All domestic leagues" }, { href: "/records", label: "Records & race to 1,000" }, { href: "/goals", label: "Career goals" }, { href: "/assists", label: "Understanding assists" }, { href: "/methodology", label: "Methodology" }, { href: "/insights", label: "The reading room" }, { href: "/players/messi", label: "Lionel Messi profile" }, { href: "/players/ronaldo", label: "Cristiano Ronaldo profile" }];
const navigationGroups: {
    id: string;
    label: string;
    href?: string;
    items?: typeof navItems;
}[] = [
    { id: "career", label: "All-time stats", items: [...comparisonItems.slice(0, 2), { href: "/vote", label: "Fan vote" }] },
    { id: "years", label: "Years & seasons", items: [...comparisonItems.slice(2, 4), clubSeasonLink] },
    { id: "clubs", label: "Club stats", items: [...competitionItems.slice(0, 3), { href: "/league", label: "All domestic leagues" }, { href: "/european-clubs", label: "European club records" }] },
    { id: "international", label: "International", items: [competitionItems[4], competitionItems[3], { href: "/copa-america-vs-euros", label: "Copa América vs Euros" }] },
    { id: "scoring", label: "Scoring records", items: scoringItems },
    { id: "honours", label: "Trophies & awards", items: honoursItems },
    { id: "reading", label: "Read & research", items: [...editorialItems, { href: "/updates", label: "Update log" }, { href: "/about", label: "About the project" }] },
];
const shortcuts = [
    { href: "/", label: "All time", icon: ChartNoAxesColumn },
    { href: "/clubs", label: "Club", icon: Shield },
    { href: "/international", label: "International", mobile: "Country", icon: Globe2 },
    { href: "/head-to-head", label: "Head to head", mobile: "H2H", icon: Swords },
];
function SiteHeader({ pathname, onSearch }: {
    pathname: string;
    onSearch: () => void;
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [openGroup, setOpenGroup] = useState<string | null>(null);
    const header = useRef<HTMLElement>(null);
    const menuButton = useRef<HTMLButtonElement>(null);
    function closeNavigation() { setMenuOpen(false); setOpenGroup(null); }
    useEffect(() => {
        const dismissOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && !header.current?.contains(event.target)) {
                setMenuOpen(false);
                setOpenGroup(null);
            }
        };
        // A resize must not leave focus inside a menu that is becoming hidden.
        const media = window.matchMedia("(max-width: 760px)");
        const resetNavigation = () => {
            if (header.current?.contains(document.activeElement)) {
                if (media.matches)
                    menuButton.current?.focus();
                else
                    header.current?.querySelector<HTMLElement>("a")?.focus();
            }
            setMenuOpen(false);
            setOpenGroup(null);
        };
        document.addEventListener("pointerdown", dismissOutside);
        media.addEventListener("change", resetNavigation);
        return () => {
            document.removeEventListener("pointerdown", dismissOutside);
            media.removeEventListener("change", resetNavigation);
        };
    }, []);
    return <header ref={header} className="rivalry-header" onKeyDown={event => {
            if (event.key !== "Escape")
                return;
            if (openGroup) {
                header.current?.querySelector<HTMLButtonElement>(`#nav-trigger-${openGroup}`)?.focus();
                setOpenGroup(null);
                event.preventDefault();
                event.stopPropagation();
            }
            else if (menuOpen) {
                closeNavigation();
                menuButton.current?.focus();
                event.preventDefault();
            }
        }}>
    <div className="rivalry-bar">
      <Link href="/" className="rivalry-brand" aria-label="The Rivalry home" onClick={closeNavigation}>
        <AppImage src="/images/brand/the-rivalry-mark-lime.svg" width={32} height={32} alt=""/>The Rivalry
      </Link>
      <nav className="rivalry-shortcuts" aria-label="Comparisons">
        {shortcuts.map(({ href, label, mobile, icon: Icon }) =>
          <Link key={href} href={href} onClick={closeNavigation} aria-current={isActivePath(pathname, href) ? "page" : undefined}>
            <Icon size={20} aria-hidden="true"/>
            {mobile ? <><span className="desktop-label">{label}</span><span className="mobile-label">{mobile}</span></> : label}
          </Link>
        )}
        <Link className="archive-link" href="/seasons" aria-current={isActivePath(pathname, "/seasons") ? "page" : undefined} onClick={closeNavigation}>By year</Link>
        <Link className="archive-link" href="/honours" aria-current={pathname === "/honours" ? "page" : undefined} onClick={closeNavigation}>Honours</Link>
      </nav>
      <div className="rivalry-tools">
        <Link className="rivalry-blog football-hover" href="/insights" onClick={closeNavigation}
          aria-current={pathname === "/insights" ? "page" : isActivePath(pathname, "/insights") ? "location" : undefined}>
          <NavigationIcon href="/insights" size={17} aria-hidden="true"/>Blog
        </Link>
        <Link className="mobile-years" href="/seasons" aria-label="Stats by year" onClick={closeNavigation}><CalendarDays size={20}/></Link>
        <button onClick={() => { closeNavigation(); onSearch(); }} aria-label="Search the site"><Search size={20} aria-hidden="true"/></button>
        <button className="rivalry-menu" ref={menuButton} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-controls="main-navigation" aria-expanded={menuOpen} onClick={() => { setMenuOpen(!menuOpen); setOpenGroup(null); }}>
          {menuOpen ? <X size={20} aria-hidden="true"/> : <Menu size={20} aria-hidden="true"/>}
          <span className="desktop-label">Menu</span><span className="mobile-label">More</span>
        </button>
      </div>
    </div>
    <div className={`site-navigation ${menuOpen ? "is-open" : ""}`} id="main-navigation" hidden={!menuOpen}>
      <nav className="primary-navigation" aria-label="Main navigation">
        <div className="rivalry-menu-title" data-heading>Explore The Rivalry</div>
        <ul className="primary-nav-list">
          {navigationGroups.map(group => {
            const active = group.href ? isActivePath(pathname, group.href) : group.items?.some(item => isActivePath(pathname, item.href));
            const expanded = openGroup === group.id;
            return <li key={group.id} className={`primary-nav-group ${active ? "is-current" : ""}`} onBlur={event => {
                    // Safari can blur to no target when a menu link is tapped.
                    // Keep it mounted for the click; outside pointers already dismiss it.
                    const next = event.relatedTarget;
                    if (!next || event.currentTarget.contains(next)) return;
                    // Collapsing on pointer down moves the other button before click
                    // in a bottom-anchored menu. Its own click switches the group.
                    if (next.matches("#main-navigation :active")) return;
                    setOpenGroup(current => current === group.id ? null : current);
                }}>
              {group.href ? <Link className="primary-nav-trigger" href={group.href} aria-current={active ? "page" : undefined} onClick={closeNavigation}>{group.label}</Link> : <>
                <button id={`nav-trigger-${group.id}`} className="primary-nav-trigger" aria-expanded={expanded} aria-controls={`nav-panel-${group.id}`} onClick={() => setOpenGroup(expanded ? null : group.id)} onKeyDown={event => {
                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                            event.preventDefault();
                            setOpenGroup(group.id);
                            const fromEnd = event.key === "ArrowUp";
                            requestAnimationFrame(() => {
                                const links = header.current?.querySelectorAll<HTMLAnchorElement>(`#nav-panel-${group.id} a`);
                                links?.[fromEnd ? links.length - 1 : 0]?.focus();
                            });
                        }
                    }}>{group.label}<ChevronDown size={13} aria-hidden="true"/></button>
                <ul id={`nav-panel-${group.id}`} className="nav-dropdown" hidden={!expanded} aria-labelledby={`nav-trigger-${group.id}`} onKeyDown={event => {
                        if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
                            return;
                        const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("a"));
                        const index = links.indexOf(document.activeElement as HTMLAnchorElement);
                        if (index < 0) return;
                        event.preventDefault();
                        const next = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
                        links[next]?.focus();
                    }}>
                  {expanded && group.items?.map(({ href, label }) => {
                      const current = isActivePath(pathname, href);
                      return <li key={href}><Link href={href} aria-current={current ? "page" : undefined} onClick={closeNavigation}>
                        <NavigationIcon href={href} size={18} strokeWidth={1.7} aria-hidden="true"/>
                        <span>{label}</span>
                        {current ? <Check className="nav-link-current" size={14} aria-hidden="true"/> : <ArrowRight className="nav-link-arrow" size={14} aria-hidden="true"/>}
                      </Link></li>;
                  })}
                </ul>
              </>}
            </li>;
        })}
        </ul>
        <div className="mobile-profile-links"><Link data-heading href="/players/messi" onClick={closeNavigation}>Lionel Messi</Link><Link data-heading href="/players/ronaldo" onClick={closeNavigation}>Cristiano Ronaldo</Link></div>
      </nav>
    </div>
  </header>;
}
function BackToTop() {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const update = () => setVisible(window.scrollY > 200);
        update();
        window.addEventListener("scroll", update, { passive: true });
        return () => window.removeEventListener("scroll", update);
    }, []);

    if (!visible) return null;
    function backToTop() {
        document.getElementById("main-content")?.focus({ preventScroll: true });
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
    }
    return <button type="button" className="back-to-top action-button football-hover-compact"
        aria-label="Back to top" title="Back to top" onClick={backToTop}>
        <ArrowUp size={22} strokeWidth={2.25} aria-hidden="true" />
    </button>;
}

export function SiteShell({ children, articleLinks }: {
    children: ReactNode;
    articleLinks: { href: string; label: string }[];
}) {
    const { lastUpdatedLabel, lastUpdatedAt } = useFootballData();
    const pathname = usePathname();
    const [searchOpen, setSearchOpen] = useState(false);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "k") {
                event.preventDefault();
                setSearchOpen(true);
            }
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, []);
    return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <SiteHeader key={pathname} pathname={pathname} onSearch={() => setSearchOpen(true)}/>
    <div className="site-body">
      <main id="main-content" tabIndex={-1}>{children}<BackToTop /></main>
      <footer className="site-footer">
        <div className="footer-intro"><Link href="/" className="rivalry-brand"><AppImage src="/images/brand/the-rivalry-mark-lime.svg" width={32} height={32} alt=""/>The Rivalry</Link><p>An independent archive of Messi and Ronaldo’s careers.</p><SocialLinks /></div>
        <nav className="footer-navigation" aria-label="Footer navigation">
          <div><span className="section-kicker">THE PROJECT</span><div className="footer-links"><Link href="/about">About</Link><Link href="/methodology">Our data</Link><Link href="/glossary">Football statistics glossary</Link><Link href="/updates">Update log</Link><Link href="/credits">Artwork credits</Link></div></div>
          <div><span className="section-kicker">INFORMATION</span><div className="footer-links"><Link href="/terms">Terms of use</Link><Link href="/privacy">Privacy</Link><Link href="/cookies">Cookies</Link><Link href="/disclaimer">Disclaimer</Link></div></div>
          <div><span className="section-kicker">FIND YOUR WAY</span><div className="footer-links"><Link href="/contact">Contact &amp; corrections</Link><Link href="/accessibility">Accessibility</Link><Link href="/sitemap">Site map</Link></div></div>
        </nav>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} The Rivalry. An independent football project.</span><Link className="footer-update" href="/updates"><span>Last updated <time dateTime={lastUpdatedAt}>{lastUpdatedLabel}</time></span></Link></div>
      </footer>
    </div>
    {searchOpen && <SiteSearch items={[...searchItems, ...articleLinks]} onClose={() => setSearchOpen(false)} />}
  </>;
}
