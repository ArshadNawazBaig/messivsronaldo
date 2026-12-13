import { join } from "node:path";
import sharp from "sharp";
import { playerPortraits } from "@/lib/player-artwork";
import { portraitSizes } from "@/lib/portrait-sizes";

export const dynamic = "force-static";
export const dynamicParams = false;

const variants = [...portraitSizes("duo"), ...portraitSizes("messi"), ...portraitSizes("ronaldo")];

export function generateStaticParams() {
  return variants.map(({ file }) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const variant = variants.find(item => item.file === file);
  if (!variant) return new Response(null, { status: 404 });

  const image = sharp(join(process.cwd(), "public/images/brand/rivalry-duo.png"));
  if (variant.artwork !== "duo") {
    const { left, width, height } = playerPortraits[variant.artwork];
    image.extract({ left, top: 0, width, height });
  }
  const result = await image.resize({ width: variant.width, withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  return new Response(new Uint8Array(result), { headers: { "Content-Type": "image/webp" } });
}
