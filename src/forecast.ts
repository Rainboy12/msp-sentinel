import type { MetricPoint } from "./types.js";

export interface Forecast {
  metric: "cpuPct" | "memPct";
  currentPct: number;
  dailyGrowthPct: number;
  projectedBreachDate: string | null;
  daysUntilBreach: number | null;
  thresholdPct: number;
  trend: "rising" | "flat" | "falling";
}

/** Least-squares slope of y over x. */
export function linearSlope(xs: number[], ys: number[]): number {
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

export function forecastMetric(points: MetricPoint[], key: "cpuPct" | "memPct", thresholdPct = 90): Forecast {
  const xs = points.map((_, i) => i);
  const ys = points.map((p) => p[key]);
  const slope = linearSlope(xs, ys);
  const current = ys[ys.length - 1];
  const trend = slope > 0.05 ? "rising" : slope < -0.05 ? "falling" : "flat";
  let daysUntilBreach: number | null = null;
  let projectedBreachDate: string | null = null;
  if (slope > 0 && current < thresholdPct) {
    daysUntilBreach = Math.ceil((thresholdPct - current) / slope);
    const d = new Date();
    d.setDate(d.getDate() + daysUntilBreach);
    projectedBreachDate = d.toISOString().slice(0, 10);
  }
  return {
    metric: key,
    currentPct: current,
    dailyGrowthPct: Math.round(slope * 100) / 100,
    projectedBreachDate,
    daysUntilBreach,
    thresholdPct,
    trend,
  };
}

export function forecastCapacity(points: MetricPoint[]): Forecast[] {
  return [forecastMetric(points, "cpuPct"), forecastMetric(points, "memPct")];
}
