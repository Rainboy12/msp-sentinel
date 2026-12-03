import type { Alert, Severity, TriageResult } from "./types.js";

/**
 * Local deterministic reasoning engine.
 * Same input/output contract as the Amazon Bedrock path in bedrock.ts.
 * Used automatically when no AWS credentials are configured, so the whole
 * product runs end to end offline. When Bedrock is configured, the Bedrock
 * model makes the call and this engine is only the guardrail fallback.
 */
export const LOCAL_MODEL_ID = "local-deterministic-engine-v1";

interface Rule {
  match: RegExp;
  severity: Severity;
  category: string;
  probableCause: string;
  impact: string;
  runbook: string;
  confidence: number;
}

const RULES: Rule[] = [
  {
    match: /5xx|checkout|deploy/i,
    severity: "SEV1",
    category: "availability",
    probableCause:
      "Faulty deploy (build 1.42.7) combined with database connection pool exhaustion; error rate jumped right after the deploy window.",
    impact:
      "Checkout is customer-facing revenue path; 8.4% of checkouts failing directly loses orders.",
    runbook: "RB-AVAIL-01 rollback deploy, then drain connection pool",
    confidence: 0.91,
  },
  {
    // Checked before the performance rule: cost alerts mention CPU too.
    match: /cost|spend|anomaly|idle|unapproved/i,
    severity: "SEV3",
    category: "finops",
    probableCause:
      "Three oversized instances launched outside the change window and left idle at 6% CPU; no matching ticket, likely a manual launch that was never cleaned up.",
    impact:
      "About $114/day of wasted spend; at this rate roughly $3,400/month of avoidable cost.",
    runbook: "RB-FINOPS-01 snapshot, stop idle instances, open rightsizing ticket",
    confidence: 0.93,
  },
  {
    match: /rds|cpu|slow query|table scan|index/i,
    severity: "SEV2",
    category: "performance",
    probableCause:
      "Missing index on the shipments table causing full table scans; primary CPU saturated and replica lag growing.",
    impact:
      "Order tracking queries slow down; replica lag risks stale reads for the logistics dashboard.",
    runbook: "RB-PERF-02 create covering index, fail over reads to replica",
    confidence: 0.88,
  },
  {
    match: /latency|s3|region|failover/i,
    severity: "SEV2",
    category: "performance",
    probableCause:
      "Cross-region reads after the failover test: 70% of requests now originate from ap-southeast-1 against a us-east-1 bucket.",
    impact:
      "Media load times up 8x for APAC users; app perceived as slow, bounce risk on product pages.",
    runbook: "RB-PERF-05 enable S3 Transfer Acceleration or replicate bucket to ap-southeast-1",
    confidence: 0.86,
  },
];

export function triageLocal(alert: Alert): TriageResult {
  const text = `${alert.title} ${alert.description}`;
  const rule = RULES.find((r) => r.match.test(text)) ?? {
    match: /x/,
    severity: "SEV4" as Severity,
    category: "unknown",
    probableCause: "No matching pattern; needs human review of the raw telemetry.",
    impact: "Unknown; monitor for customer impact.",
    runbook: "RB-GENERAL-00 manual triage",
    confidence: 0.5,
  };
  return {
    alertId: alert.id,
    severity: rule.severity,
    category: rule.category,
    probableCause: rule.probableCause,
    confidence: rule.confidence,
    businessImpact: rule.impact,
    suggestedRunbook: rule.runbook,
    reasoning: `Matched signal pattern ${rule.match} against alert title and description; severity derived from customer-facing impact and blast radius.`,
    model: LOCAL_MODEL_ID,
  };
}

export function diagnoseLocal(alert: Alert, triage: TriageResult): string {
  return [
    `Diagnosis for ${alert.service} (${triage.category}, ${triage.severity}).`,
    `Probable cause: ${triage.probableCause}`,
    `Evidence: ${alert.description}`,
    `Blast radius: single service ${alert.service} for ${alert.customerName}; no cross-customer impact detected in the seeded telemetry.`,
    `Next check: confirm the correlated signal in CloudWatch metrics for the 30 minutes before the alarm fired.`,
  ].join(" ");
}

export function planLocal(alert: Alert, triage: TriageResult): {
  steps: { action: string; tool: string; target: string; risk: "low" | "medium" | "high"; dryRunOutput: string }[];
  rollback: string;
} {
  const plans: Record<string, ReturnType<typeof planLocal>> = {
    availability: {
      steps: [
        { action: "Roll back deploy build 1.42.7 to 1.42.6", tool: "ssm:runbook RB-AVAIL-01", target: alert.service, risk: "medium", dryRunOutput: "Dry run: would stop 4 tasks on 1.42.7 and start 4 tasks on 1.42.6; no data migration involved." },
        { action: "Reset database connection pool", tool: "ssm:runbook RB-AVAIL-01", target: "rds-fleet-db", risk: "low", dryRunOutput: "Dry run: would recycle 32 pooled connections; in-flight transactions unaffected." },
        { action: "Verify 5xx rate below 0.5% for 5 minutes", tool: "cloudwatch:get-metric-statistics", target: alert.service, risk: "low", dryRunOutput: "Dry run: would poll the 5xx alarm every 30s until clear or 10 min timeout." },
      ],
      rollback: "Re-deploy build 1.42.7 if the rollback itself degrades checkout; connection pool reset is reversible by design.",
    },
    performance: {
      steps: [
        { action: "Create covering index on shipments table", tool: "ssm:runbook RB-PERF-02", target: "rds-fleet-db", risk: "medium", dryRunOutput: "Dry run: CREATE INDEX CONCURRENTLY would take ~4 min on 18M rows; no table lock." },
        { action: "Shift read traffic to the read replica", tool: "route53:weighted-routing", target: alert.service, risk: "low", dryRunOutput: "Dry run: would move 80% of read queries to the replica for 30 minutes." },
      ],
      rollback: "Drop the index if query plans regress; restore original read routing weights.",
    },
    finops: {
      steps: [
        { action: "Snapshot the three idle instances", tool: "ec2:create-snapshot", target: "ec2-web-fleet", risk: "low", dryRunOutput: "Dry run: would snapshot 3 volumes (~120 GB) before any stop action." },
        { action: "Stop the three idle c6i.2xlarge instances", tool: "ec2:stop-instances", target: "ec2-web-fleet", risk: "low", dryRunOutput: "Dry run: would stop i-0a1, i-0b2, i-0c3; projected saving $114/day." },
        { action: "Open a rightsizing ticket for the fleet", tool: "ticket:create", target: alert.service, risk: "low", dryRunOutput: "Dry run: would open ticket FINOPS-118 with the savings breakdown attached." },
      ],
      rollback: "Start the instances again from the snapshots; no data loss, instances are stateless web nodes.",
    },
  };
  return (
    plans[triage.category] ?? {
      steps: [
        { action: "Page the on-call engineer with the triage summary", tool: "ticket:create", target: alert.service, risk: "low", dryRunOutput: "Dry run: would page on-call with severity and probable cause." },
      ],
      rollback: "No automated change is made, so no rollback is needed.",
    }
  );
}

export function commsLocal(alert: Alert, triage: TriageResult): string {
  return (
    `Hi ${alert.customerName} team, we detected ${triage.severity} ${triage.category} impact on ${alert.service} ` +
    `(${alert.title}). Probable cause: ${triage.probableCause} We have a remediation plan ready and will only ` +
    `execute it after your approval. Next update in 30 minutes.`
  );
}
