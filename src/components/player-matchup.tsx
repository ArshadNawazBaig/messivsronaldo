import { StatImageButton } from "@/components/admin-stat-export";
import type { StatImage } from "@/lib/stat-image";
import Image from "next/image";
import Link from "@/components/public-link";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { players, type PlayerId } from "@/lib/football";
import { playerArtworkStyle, playerPortraits } from "@/lib/player-artwork";
import portraitStyles from "./player-portrait.module.css";
type PlayerMatchupProps = {
    values: Record<PlayerId, number | null>;
    label: string;
    accessibleLabel: string;
    context: string;
    details?: Record<PlayerId, string>;
    supportingStats?: { label: string; values: Record<PlayerId, number> }[];
    decimals?: number;
    exportData: Omit<StatImage, "values" | "decimals">;
};
export function PlayerMatchup({ values, label, accessibleLabel, context, details, supportingStats, decimals = 0, exportData }: PlayerMatchupProps) {
    return <><div className="player-matchup">
    {(["messi", "ronaldo"] as const).map(id => {
            const player = players[id];
            const portrait = playerPortraits[id];
            const colors = playerArtworkStyle(id) as CSSProperties;
            const value = values[id];
            const score = value === null ? "—" : value.toLocaleString("en-US", { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
            return <article className={`player-card ${id}`} style={colors} key={id} aria-label={`${player.name}: ${value === null ? "unavailable" : value.toFixed(decimals)} ${accessibleLabel}`}>
        <Link className="player-portrait" href={`/players/${id}`} aria-label={`View ${player.name}'s profile`}>
          <div className="player-card-copy">
            <div className="player-card-stage">
              {/* Match the 154%-height portrait crop, including the narrow-card layout. */}
              <div className={`player-photo ${portraitStyles.frame}`}><Image className={portraitStyles.image} src={portrait.src} alt={player.imageAlt} width={portrait.width} height={portrait.height} loading="eager" fetchPriority="high" quality={75} sizes="(max-width: 440px) 132px, (max-width: 700px) calc(35vw - 20px), (max-width: 925px) 220px, 253px"/></div>
              <div className="player-country"><span className={`country-flag ${id}`} aria-hidden="true"/><span>{player.countryCode}</span></div>
              <div className="player-identity"><h2><span>{id === "messi" ? "Lionel" : "Cristiano"}</span>{player.short}</h2></div>
            </div>
            <div className="player-score"><span className={`big-score${score.length > 4 ? " is-wide-score" : ""}`}>{score}</span><div><span>{label}</span><span>{context}</span>{details && <span>{details[id]}</span>}</div><span className="player-profile-link" aria-hidden="true"><ArrowUpRight size={20}/></span></div>
            {supportingStats && <dl className="player-supporting-stats">{supportingStats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.values[id].toLocaleString("en-US")}</dd></div>)}</dl>}
          </div>
        </Link>
      </article>;
        })}
  </div><StatImageButton placement="toolbar" stat={{ ...exportData, values, decimals }}/></>;
}
