import { chartMaximum, chartPath, type ChartValues } from "./chart-data";
import type { PlayerId } from "./football";
import type { DuelRow } from "./season-comparison";
import { productionOrigin } from "./site-config";

type Series = {
  kind: "series";
  metric: string;
  decimals?: number;
  unit?: string;
  players: PlayerId[];
  view: "bars" | "line";
  points: { label: string; values: ChartValues }[];
  selected: number;
};
type Comparison = { kind: "comparison"; filename?: string; labels: Record<PlayerId, string>; rows: DuelRow[] };
export type ChartImage = (Comparison | Series) & { title: string; note?: string };

const names = { messi: "Lionel Messi", ronaldo: "Cristiano Ronaldo" };
const colors = { messi: "#15e0dc", ronaldo: "#ff4b89" };
const white = "#f6f8fc";
const muted = "#acbbd0";
const track = "#2b3646";
const lime = "#d1fe17";
const number = (value: number | null, digits = 0, unit = "") => value === null ? "—" :
  value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + unit;

// Draw from the displayed data rather than taking a screenshot of a mobile layout.
// Only the download action imports this module. The image never leaves the browser.
export async function downloadChart(chart: ChartImage) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1000;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const ctx = context;
  const styles = getComputedStyle(document.body);
  const body = styles.getPropertyValue("--font-body").trim() || "sans-serif";
  const headline = styles.getPropertyValue("--font-headline").trim() || "sans-serif";
  const font = (size: number, kind: "headline" | "body" | "number") => kind === "headline"
    ? `italic 800 ${size}px ${headline}, sans-serif`
    : kind === "number" ? `800 ${size}px "Exo 2", "Exo 2 Symbols", ${body}, sans-serif`
    : `600 ${size}px ${body}, sans-serif`;
  await Promise.all([document.fonts.load(font(40, "headline"), "RIVALRY"), document.fonts.load(font(24, "body")), document.fonts.load(font(52, "number"), "07.1")]);

  function text(value: string, x: number, y: number, size: number, color = white, align: CanvasTextAlign = "left",
    kind: "headline" | "body" | "number" = "body", maxWidth = 1430) {
    ctx.font = font(size, kind);
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, maxWidth);
  }
  function rect(x: number, y: number, width: number, height: number, color: string, radius = 0) {
    if (width <= 0 || height <= 0) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  }
  rect(0, 0, 1600, 1000, "#0a0d12");
  rect(0, 0, 800, 9, colors.messi);
  rect(800, 0, 800, 9, colors.ronaldo);
  text("THE RIVALRY", 80, 73, 42, lime, "left", "headline");
  text(chart.title, 1520, 73, 28, muted, "right", "body", 1100);
  rect(80, 116, 1440, 2, track);

  if (chart.kind === "comparison") {
    for (const player of ["messi", "ronaldo"] as const) {
      const x = player === "messi" ? 80 : 1520;
      const align = player === "messi" ? "left" : "right";
      text(names[player].toUpperCase(), x, 194, 68, colors[player], align, "headline");
      text(chart.labels[player], x, 267, 44, white, align, "number");
    }
    text("VS", 800, 220, 56, muted, "center", "headline");
    chart.rows.forEach(({ label, values, decimals }, i) => {
      const y = 385 + i * 105;
      const max = Math.max(values.messi ?? 0, values.ronaldo ?? 0);
      text(label, 800, y, 31, white, "center", "body", 368);
      for (const player of ["messi", "ronaldo"] as const) {
        const left = player === "messi";
        const value = values[player];
        text(number(value, decimals), left ? 80 : 1520, y, 51, colors[player], left ? "left" : "right", "number", 159);
        rect(left ? 265 : 1015, y - 8, 320, 16, track, 8);
        const width = max && value !== null ? value / max * 320 : 0;
        rect(left ? 585 - width : 1015, y - 8, width, 16, colors[player], 8);
      }
    });
  } else {
    const { points, selected, players } = chart;
    const active = points[selected];
    const max = chartMaximum(points.flatMap(point => players.map(p => point.values[p])));
    const step = 1320 / points.length;
    const x = (i: number) => 170 + (i + 0.5) * step;
    const y = (v: number) => 752 - v / max * 400;
    text(chart.metric.toUpperCase(), 80, 186, 63, white, "left", "headline", 970);
    text(active.label, 1520, 186, 40, lime, "right", "body", 436);
    players.forEach((player, index) => {
      const start = 80 + index * 760;
      text(names[player].toUpperCase(), start, 275, 41, colors[player], "left", "headline");
      text(number(active.values[player], chart.decimals, chart.unit), start + 675, 275, 52, colors[player], "right", "number", 325);
    });
    if (points.length === 1) {
      players.forEach((player, i) => {
        const value = active.values[player];
        const top = 422 + i * 178;
        text(names[player], 80, top, 32, white);
        rect(80, top + 42, 1440, 40, track, 12);
        rect(80, top + 42, (value ?? 0) / max * 1440, 40, colors[player], 12);
      });
    } else {
      for (let i = 0; i <= 4; i++) {
        const tick = max * i / 4;
        rect(170, y(tick), 1320, 2, track);
        text(tick.toLocaleString("en-US", { maximumFractionDigits: 3 }), 148, y(tick), 23, muted, "right", "body", 115);
      }
      rect(x(selected) - step / 2, 334, step, 418, "#d1fe1712");
      rect(x(selected) - 1, 334, 2, 418, "#d1fe1755");
      const labelCount = Math.min(points.length, points[0].label.length > 5 ? 5 : 7);
      for (let i = 0; i < labelCount; i++) {
        const index = Math.round(i * (points.length - 1) / (labelCount - 1));
        text(points[index].label, x(index), 804, 24, muted, "center");
      }
      players.forEach((player, playerIndex) => {
        const values = points.map(point => point.values[player]);
        if (chart.view === "line") {
          ctx.strokeStyle = colors[player];
          ctx.lineWidth = 6;
          ctx.setLineDash(player === "ronaldo" ? [16, 10] : []);
          ctx.stroke(new Path2D(chartPath(values, x, y)));
          ctx.setLineDash([]);
        }
        values.forEach((value, i) => {
          if (value === null) return;
          if (chart.view === "bars") {
            const width = Math.min(58, step / (players.length + 1));
            rect(x(i) + (playerIndex - players.length / 2) * width, y(value), width - 2, 752 - y(value), colors[player], 4);
          } else {
            const radius = i === selected ? 11 : 4;
            rect(x(i) - radius, y(value) - radius, 2 * radius, 2 * radius, colors[player], radius);
          }
        });
      });
    }
  }

  const note = chart.note || "See our methodology for counting rules.";
  ctx.font = font(22, "body");
  const split = ctx.measureText(note).width > 1430 ? note.lastIndexOf(" ", Math.ceil(note.length / 2)) : -1;
  if (split > 0) text(note.slice(0, split), 80, 858, 22, muted);
  text(note.slice(split + 1), 80, 888, 22, muted);
  rect(80, 922, 1440, 2, track);
  text(new URL(productionOrigin).hostname, 80, 962, 25, white);
  text(window.location.pathname, 1520, 962, 23, muted, "right", "body", 940);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG unavailable");
  const slug = chart.kind === "comparison"
    ? chart.filename ?? `${chart.labels.messi}-vs-${chart.labels.ronaldo}-${chart.rows[0].label}`
    : `${chart.title}-${chart.metric}-${chart.points[chart.selected].label}-${chart.view}`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `messi-vs-ronaldo-${slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
}
