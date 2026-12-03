export type Severity = "SEV1" | "SEV2" | "SEV3" | "SEV4";
export type AlertStatus = "new" | "triaged" | "approved" | "remediated" | "closed";
export type AgentName = "triage" | "diagnosis" | "remediation" | "finops" | "comms";

export interface Alert {
  id: string;
  customerId: string;
  customerName: string;
  service: string;
  title: string;
  description: string;
  source: string;
  receivedAt: string;
  severity?: Severity;
  category?: string;
  status: AlertStatus;
}

export interface TriageResult {
  alertId: string;
  severity: Severity;
  category: string;
  probableCause: string;
  confidence: number;
  businessImpact: string;
  suggestedRunbook: string;
  reasoning: string;
  model: string;
}

export interface RemediationStep {
  action: string;
  tool: string;
  target: string;
  risk: "low" | "medium" | "high";
  dryRunOutput: string;
}

export interface RemediationPlan {
  alertId: string;
  steps: RemediationStep[];
  rollback: string;
  requiresApproval: boolean;
  approved: boolean;
  executed: boolean;
  executionLog: string[];
}

export interface AgentTrace {
  agent: AgentName;
  startedAt: string;
  finishedAt: string;
  input: string;
  output: string;
  toolCalls: string[];
  model: string;
}

export interface IncidentReport {
  alert: Alert;
  triage: TriageResult;
  diagnosis: string;
  plan: RemediationPlan;
  finopsNote: string;
  commsDraft: string;
  traces: AgentTrace[];
  mttrSeconds: number;
}

export interface CostRecord {
  service: string;
  month: string;
  costUsd: number;
}

export interface CostAnomaly {
  service: string;
  currentUsd: number;
  baselineUsd: number;
  deltaPct: number;
  recommendation: string;
  projectedMonthlySavingUsd: number;
}

export interface MetricPoint {
  t: string;
  cpuPct: number;
  memPct: number;
}

export interface AuditEntry {
  at: string;
  actor: string;
  action: string;
  detail: string;
}
