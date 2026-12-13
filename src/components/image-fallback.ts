// Inline the illustration so it still works when the image host is unavailable.
// The same little football fits a badge, a portrait, or a full article cover.
const football = `
  <defs>
    <radialGradient id="leather" cx=".35" cy=".27" r=".74">
      <stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#a4bdd3"/>
    </radialGradient>
  </defs>
  <g stroke="#0b1523" stroke-width="5" stroke-linejoin="round">
    <path fill="#a1dc0c" d="M163 78q16-25 33-23l-9 22 10 8-34 6-4 3 30 4-10 10 3 14-26-24z"/>
    <circle cx="98" cy="102" r="79" fill="url(#leather)"/>
    <g fill="#101d2e">
      <path d="M66 31Q93 16 125 28l-5 17-26 10-25-10zM22 83l19 17-1 28-11 11q-16-26-7-56ZM174 83l-19 17 1 28 11 11q16-26 7-56ZM68 175l8-16 22-7 23 7 7 16q-29 13-60 0Z"/>
      <path fill="none" stroke-width="3" d="m41 128 35 31m45 0 35-31M69 45 41 57m79-12 27 13"/>
    </g>
    <g transform="rotate(-7 98 77)">
      <path fill="#d1fe17" d="M19 63q77-23 158 0l4 28q-83-22-166 0z"/>
      <path stroke="none" fill="#10212b" d="M87 57h6l-5 15h-6zm10-4h6l-7 23h-6zm9 5h6l-4 13h-6z"/>
    </g>
    <path stroke="#ff6695" stroke-linecap="round" stroke-width="7" d="M50 124h9m78 0h9"/>
    <path d="M85 125q13 16 26 0" fill="none" stroke-linecap="round"/>
  </g>
  <g fill="#101d2e"><ellipse cx="69" cy="106" rx="7" ry="11"/><ellipse cx="127" cy="106" rx="7" ry="11"/></g>
  <path stroke="#fff" stroke-width="4" stroke-linecap="round" d="M67 102h.5m57.5 0h.5"/>`;

const stadium = `
  <defs>
    <linearGradient id="sky">
      <stop stop-color="#0c4248"/><stop offset=".48" stop-color="#101924"/><stop offset="1" stop-color="#43182d"/>
    </linearGradient>
    <linearGradient id="grass" x2="0" y2="1">
      <stop stop-color="#1d3041"/><stop offset="1" stop-color="#091019"/>
    </linearGradient>
    <pattern id="lights" width="13" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r="4" fill="white"/>
    </pattern>
    <g id="stand">
      <path d="M0 173 308 256H0Z" fill="currentColor" opacity=".16"/>
      <path d="M0 187 264 251H0Z" fill="currentColor" opacity=".29"/>
      <path d="M0 167 283 246" stroke="currentColor" stroke-width="4"/>
      <g transform="translate(67 75) rotate(15)">
        <path d="M53 35v80" stroke="#0d1724" stroke-width="10"/>
        <rect x="-6" y="-6" width="116" height="48" rx="6" fill="currentColor" opacity=".4"/>
        <rect width="104" height="36" fill="url(#lights)"/>
      </g>
    </g>
    <path id="star" d="M0-14Q1-1 11 0 1 1 0 14-1 1-11 0-1-1 0-14"/>
  </defs>
  <path fill="url(#sky)" d="M0 0h800v420H0z"/>
  <use href="#stand" color="#15e0dc"/><use href="#stand" color="#ff4b89" transform="translate(800) scale(-1 1)"/>
  <path fill="url(#grass)" d="M0 250h800v170H0z"/>
  <g stroke="#a2d1dc" fill="none" opacity=".22" stroke-width="2">
    <path d="M0 250h800M210 250 0 386m590-136 210 136M0 286h800"/>
    <ellipse cx="400" cy="286" rx="182" ry="26"/>
  </g>
  <ellipse cx="400" cy="283" rx="93" ry="12" fill="#08111c" opacity=".8"/>
  <g fill="#d1fe17"><use href="#star" x="269" y="104"/><use href="#star" x="542" y="182"/></g>
  <g fill="#fff"><use href="#star" x="512" y="66"/><use href="#star" x="248" y="208"/></g>
  <g transform="translate(272 30) scale(1.28)">${football}</g>
  <text x="400" y="368" fill="#f6f8fc" font-family="system-ui,sans-serif" font-size="22" font-weight="700" letter-spacing="3" text-anchor="middle">IMAGE UNAVAILABLE</text>`;

export type ImageFallback = "badge" | "portrait" | "pitch";

export function fallbackImage(kind: ImageFallback) {
  const viewBox = kind === "pitch" ? "0 0 800 420" : kind === "portrait" ? "1 -32 198 264" : "0 0 200 200";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${kind === "pitch" ? stadium : football}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
