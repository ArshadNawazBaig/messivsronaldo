// Shared by comparison cards, profiles, admin exports, and Open Graph artwork.
export const playerArtworkColors = {
  canvas: "#0a0d12",
  ink: "#f6f8fc",
  muted: "#9ca9be",
  messi: "#15e0dc",
  ronaldo: "#ff4b89",
  messiTint: "#09383b",
  messiCenter: "#0c161c",
  ronaldoTint: "#3f1226",
  ronaldoCenter: "#191019",
  veil: "linear-gradient(#080e14 0%,transparent 44%,transparent 75%,#0a0d12 100%)",
  badge: "#141921",
  badgeBorder: "#ffffff22",
  badgeText: "#b8c0d1",
  border: "#ffffff20",
} as const;

// Each player occupies one half of the approved 1536 × 1024 illustration.
export const playerPortraits = {
  messi: {
    src: "/images/illustrations/messi.png",
    width: 768,
    height: 1024,
    left: 0,
    alt: "Lionel Messi illustrated in teal",
  },
  ronaldo: {
    src: "/images/illustrations/ronaldo.png",
    width: 768,
    height: 1024,
    left: 768,
    alt: "Cristiano Ronaldo illustrated in pink",
  },
} as const;
