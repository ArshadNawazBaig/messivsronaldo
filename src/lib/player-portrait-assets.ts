import { join } from "node:path";
import sharp from "sharp";
import { playerPortraits } from "./player-artwork";

type Player = keyof typeof playerPortraits;
const portraits: Partial<Record<Player, Promise<Buffer>>> = {};

// Single-player pages and image exports use the same two frames as RivalryHero.
// Keep the source path literal for Next's server asset tracing.
export function loadPlayerPortrait(player: Player) {
  const { left, width, height } = playerPortraits[player];
  return (portraits[player] ??= sharp(join(process.cwd(), "public/images/brand/rivalry-duo.png"))
    .extract({ left, top: 0, width, height })
    .png()
    .toBuffer()
    .catch((error) => {
      delete portraits[player];
      throw error;
    }));
}
