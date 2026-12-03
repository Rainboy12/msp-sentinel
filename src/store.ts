import type { Alert, AuditEntry, CostRecord, MetricPoint } from "./types.js";

export const CUSTOMERS = [
  { id: "cust-acme", name: "Acme Retail Group" },
  { id: "cust-north", name: "Northwind Logistics" },
  { id: "cust-helio", name: "Helio Health" },
];

export const SEED_ALERTS: Alert[] = [
  {
    id: "al-1001",
    customerId: "cust-acme",
    customerName: "Acme Retail Group",
    service: "checkout-api",
    title: "Elevated 5xx errors on checkout-api",
    description:
      "HTTP 5xx rate on checkout-api rose from 0.2% to 8.4% in 10 minutes. p99 latency 2.8s. Errors correlate with the 14:00 deploy of build 1.42.7 and a spike in database connection timeouts.",
    source: "CloudWatch Alarm: checkout-5xx-rate",
    receivedAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    status: "new",
  },
  {
    id: "al-1002",
    customerId: "cust-north",
    customerName: "Northwind Logistics",
    service: "rds-fleet-db",
    title: "RDS CPU sustained above 92%",
    description:
      "Primary RDS instance db.m6g.large CPU has been above 92% for 25 minutes. Slow query log shows a full table scan on shipments table after a missing index. Read replica lag 42s.",
    source: "CloudWatch Alarm: rds-cpu-high",
    receivedAt: new Date(Date.now() - 1000 * 60 * 31).toISOString(),
    status: "new",
  },
  {
    id: "al-1003",
    customerId: "cust-helio",
    customerName: "Helio Health",
    service: "ec2-web-fleet",
    title: "EC2 fleet cost anomaly: +38% vs 30-day baseline",
    description:
      "Daily EC2 spend for the web fleet is $412 vs a $298 baseline. Three c6i.2xlarge instances launched outside the approved change window are running at 6% CPU. No matching ticket found.",
    source: "Cost Explorer Anomaly Detection",
    receivedAt: new Date(Date.now() - 1000 * 60 * 64).toISOString(),
    status: "new",
  },
  {
    id: "al-1004",
    customerId: "cust-acme",
    customerName: "Acme Retail Group",
    service: "s3-media-bucket",
    title: "S3 request latency p99 above 900ms",
    description:
      "GET latency p99 on the media bucket is 940ms (baseline 120ms). Traffic is normal. The bucket is in us-east-1 but 70% of requests now come from ap-southeast-1 after the regional failover test.",
    source: "CloudWatch Alarm: s3-latency-p99",
    receivedAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    status: "new",
  },
];

export const SEED_COSTS: CostRecord[] = [
  { service: "EC2", month: "2026-09", costUsd: 8210 },
  { service: "EC2", month: "2026-10", costUsd: 8490 },
  { service: "EC2", month: "2026-11", costUsd: 11870 },
  { service: "RDS", month: "2026-09", costUsd: 3120 },
  { service: "RDS", month: "2026-10", costUsd: 3290 },
  { service: "RDS", month: "2026-11", costUsd: 3410 },
  { service: "S3", month: "2026-09", costUsd: 940 },
  { service: "S3", month: "2026-10", costUsd: 1010 },
  { service: "S3", month: "2026-11", costUsd: 1060 },
  { service: "Bedrock", month: "2026-09", costUsd: 410 },
  { service: "Bedrock", month: "2026-10", costUsd: 520 },
  { service: "Bedrock", month: "2026-11", costUsd: 610 },
  { service: "Lambda", month: "2026-09", costUsd: 180 },
  { service: "Lambda", month: "2026-10", costUsd: 195 },
  { service: "Lambda", month: "2026-11", costUsd: 210 },
];

export function seedMetrics(days = 30): MetricPoint[] {
  const points: MetricPoint[] = [];
  const now = Date.now();
  for (let i = days; i >= 0; i--) {
    const t = new Date(now - i * 86400_000);
    const growth = (days - i) * 1.15;
    points.push({
      t: t.toISOString().slice(0, 10),
      cpuPct: Math.round((52 + growth + Math.sin(i) * 3) * 10) / 10,
      memPct: Math.round((48 + growth * 0.8 + Math.cos(i) * 2) * 10) / 10,
    });
  }
  return points;
}

export interface Store {
  alerts: Map<string, Alert>;
  triages: Map<string, import("./types.js").TriageResult>;
  plans: Map<string, import("./types.js").RemediationPlan>;
  reports: Map<string, import("./types.js").IncidentReport>;
  audit: AuditEntry[];
  metrics: MetricPoint[];
  costs: CostRecord[];
}

export function createStore(): Store {
  return {
    alerts: new Map(SEED_ALERTS.map((a) => [a.id, { ...a }])),
    triages: new Map(),
    plans: new Map(),
    reports: new Map(),
    audit: [
      {
        at: new Date().toISOString(),
        actor: "system",
        action: "store.init",
        detail: `${SEED_ALERTS.length} seeded alerts loaded`,
      },
    ],
    metrics: seedMetrics(30),
    costs: [...SEED_COSTS],
  };
}

export function audit(store: Store, actor: string, action: string, detail: string): void {
  store.audit.push({ at: new Date().toISOString(), actor, action, detail });
}
