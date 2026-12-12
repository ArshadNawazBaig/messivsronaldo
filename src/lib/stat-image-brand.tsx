/* eslint-disable @next/next/no-img-element -- Shared branding for server-rendered PNGs. */
import { artworkHeadline } from "./artwork-headline";

export const statImagePlayerNameStyle = {
  ...artworkHeadline,
  fontSize: 27,
  letterSpacing: -0.4,
  lineHeight: "28px",
} as const;

export function renderStatImageBrand(mark: string) {
  return <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
    <img src={mark} width={42} height={48} alt="" />
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: 11, letterSpacing: 3.6 }}>THE</span>
      <span style={{ ...artworkHeadline, fontSize: 33 }}>RIVALRY</span>
    </div>
  </div>;
}
