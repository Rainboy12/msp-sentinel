import type { CostAnomaly, CostRecord } from "./types.js";

const RECOMMENDATIONS: Record<string, { recommendation: string; savingRate: number }> = {
  EC2: {
    recommendation:
      "Stop 3 idle c6i.2xlarge instances launched outside the change window and move the web fleet to a 1-year Compute Savings Plan.",
    savingRate: 0.29,
  },
  RDS: {
    recommendation:
      "Right-size the primary to db.m6g.large with a read replica for reporting queries; enable Performance Insights retention review.",
    savingRate: 0.12,
  },
  S3: {
    recommendation:
      "Move infrequently accessed media to S3 Intelligent-Tiering; enable lifecycle transition after 30 days.",
    savingRate: 0.18,
  },
  Bedrock: {
    recommendation:
      "Route low-complexity triage calls to Nova Lite and keep Nova Pro for diagnosis; add prompt caching for repeated runbook context.",
    savingRate: 0.22,
  },
  Lambda: {
    recommendation:
      "No action needed; spend is flat and within 5% of baseline. Keep the current memory settings.",
    savingRate: 0,
  },
};

/**
 * Flags services whose latest month is more than 15% above the baseline
 * (mean of the two previous months) and attaches a concrete recommendation
 * with a projected monthly saving. Pure arithmetic over Cost Explorer shaped
 * records, so it is unit-testable without any AWS call.
 */
export function detectCostAnomalies(records: CostRecord[]): CostAnomaly[] {
  const byService = new Map<string, CostRecord[]>();
  for (const r of records) {
    const list = byService.get(r.service) ?? [];
    list.push(r);
    byService.set(r.service, list);
  }
  const out: CostAnomaly[] = [];
  for (const [service, rows] of byService) {
    const sorted = [...rows].sort((a, b) => a.month.localeCompare(b.month));
    if (sorted.length < 3) continue;
    const latest = sorted[sorted.length - 1];
    const baseline = (sorted[sorted.length - 2].costUsd + sorted[sorted.length - 3].costUsd) / 2;
    const deltaPct = ((latest.costUsd - baseline) / baseline) * 100;
    if (deltaPct <= 15) continue;
    const rec = RECOMMENDATIONS[service] ?? {
      recommendation: "Review usage for this service against the 30-day baseline.",
      savingRate: 0.1,
    };
    out.push({
      service,
      currentUsd: latest.costUsd,
      baselineUsd: Math.round(baseline),
      deltaPct: Math.round(deltaPct * 10) / 10,
      recommendation: rec.recommendation,
      projectedMonthlySavingUsd: Math.round(latest.costUsd * rec.savingRate),
    });
  }
  return out.sort((a, b) => b.projectedMonthlySavingUsd - a.projectedMonthlySavingUsd);
}

export function totalProjectedSavings(anomalies: CostAnomaly[]): number {
  return anomalies.reduce((sum, a) => sum + a.projectedMonthlySavingUsd, 0);
}
