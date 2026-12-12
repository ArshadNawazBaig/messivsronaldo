// Shared by comparison cards, profiles, admin exports, and Open Graph artwork.
export const playerArtworkColors = {
  light: {
    canvas: "#ffffff",
    ink: "#141924",
    muted: "#4f6073",
    messi: "#007472",
    ronaldo: "#b01857",
    messiTint: "#d6f6f4",
    messiCenter: "#f7ffff",
    ronaldoTint: "#ffe6f0",
    ronaldoCenter: "#fffbfc",
    // Explicit white alpha avoids grey bands from transparent-black interpolation.
    veil: "linear-gradient(#ffffff 0%,rgba(255,255,255,0) 44%,rgba(255,255,255,0) 75%,#ffffff 100%)",
    badge: "#ffffff",
    badgeBorder: "#d6dde5",
    badgeText: "#4f6073",
    border: "#d6dde5",
    starOutline: "#9b761d",
  },
  dark: {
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
    starOutline: "#dbb367",
  },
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
