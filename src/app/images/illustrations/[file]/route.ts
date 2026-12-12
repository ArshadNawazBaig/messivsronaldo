import { playerPortraits } from "@/lib/player-artwork";
import { loadPlayerPortrait } from "@/lib/player-portrait-assets";

// Pre-render each frame once so profiles, thumbnails and search engines can
// request a single portrait while the homepage uses the combined artwork.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(playerPortraits).map((player) => ({ file: `${player}.png` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (file !== "messi.png" && file !== "ronaldo.png") return new Response(null, { status: 404 });
  const portrait = await loadPlayerPortrait(file === "messi.png" ? "messi" : "ronaldo");
  return new Response(new Uint8Array(portrait), { headers: { "Content-Type": "image/png" } });
}
