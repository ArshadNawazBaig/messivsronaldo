"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { ChartImage } from "@/lib/chart-image";
import styles from "./chart-download.module.css";

export function ChartDownload({ chart }: { chart: ChartImage }) {
  const [state, setState] = useState<"ready" | "saving" | "error">("ready");
  async function save() {
    setState("saving");
    try {
      const { downloadChart } = await import("@/lib/chart-image");
      await downloadChart(chart);
      setState("ready");
    } catch {
      setState("error");
    }
  }
  return <div className={styles.action}>
    <button type="button" onClick={save} disabled={state === "saving"} className={styles.button}>
      <Download size={16} aria-hidden="true" />
      {state === "saving" ? "Preparing PNG…" : "Download chart"}
      <span aria-hidden="true">PNG</span>
    </button>
    {state === "error" && <span role="alert">Couldn’t save the chart. Please try again.</span>}
  </div>;
}
