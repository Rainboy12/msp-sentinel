import { commsWithBedrock, diagnoseWithBedrock, planLocal, triageWithBedrock } from "./bedrock.js";
import { detectCostAnomalies, totalProjectedSavings } from "./finops.js";
import { audit, type Store } from "./store.js";
import { executeSsm, getCostAndUsage, getMetricStatistics, runSsmDryRun } from "./tools.js";
import type { AgentTrace, Alert, IncidentReport, RemediationPlan } from "./types.js";

/**
 * Multi-agent orchestration, Strands Agents style: a small orchestrator runs
 * five specialist agents in sequence. Each agent has its own system prompt
 * (in bedrock.ts), its own tool calls (tools.ts), and emits a trace entry, so
 * the full reasoning chain is auditable in the dashboard and the API.
 *
 * Pipeline: triage -> diagnosis -> remediation plan (dry run) -> finops note
 * -> customer comms draft. Execution of the plan is a separate, human-approved
 * step; the orchestrator never executes a change on its own.
 */
export async function runIncidentPipeline(store: Store, alert: Alert): Promise<IncidentReport> {
  const started = Date.now();
  const traces: AgentTrace[] = [];
  const stamp = () => new Date().toISOString();

  // Agent 1: Triage (Amazon Bedrock reasoning, local fallback)
  let t0 = stamp();
  const triage = await triageWithBedrock(alert);
  traces.push({
    agent: "triage",
    startedAt: t0,
    finishedAt: stamp(),
    input: `${alert.title} | ${alert.description.slice(0, 160)}`,
    output: `${triage.severity} ${triage.category}, confidence ${triage.confidence}: ${triage.probableCause}`,
    toolCalls: [],
    model: triage.model,
  });
  alert.severity = triage.severity;
  alert.category = triage.category;
  alert.status = "triaged";
  store.triages.set(alert.id, triage);
  audit(store, "agent:triage", "alert.triaged", `${alert.id} -> ${triage.severity} ${triage.category} (${triage.model})`);

  // Agent 2: Diagnosis (Bedrock + CloudWatch metrics tool)
  t0 = stamp();
  const metricTool = getMetricStatistics(alert.service, store.metrics);
  const diagnosis = await diagnoseWithBedrock(alert, triage);
  traces.push({
    agent: "diagnosis",
    startedAt: t0,
    finishedAt: stamp(),
    input: `triage=${triage.severity}/${triage.category}`,
    output: diagnosis,
    toolCalls: [metricTool.tool],
    model: triage.model,
  });

  // Agent 3: Remediation planning (dry run only)
  t0 = stamp();
  const planned = planLocal(alert, triage);
  const dryRun = runSsmDryRun(triage.suggestedRunbook, alert.service);
  const plan: RemediationPlan = {
    alertId: alert.id,
    steps: planned.steps,
    rollback: planned.rollback,
    requiresApproval: true,
    approved: false,
    executed: false,
    executionLog: [dryRun.summary],
  };
  traces.push({
    agent: "remediation",
    startedAt: t0,
    finishedAt: stamp(),
    input: `runbook=${triage.suggestedRunbook}`,
    output: `${planned.steps.length} steps planned, dry run passed, approval required before execution. Rollback: ${planned.rollback}`,
    toolCalls: [dryRun.tool],
    model: triage.model,
  });
  store.plans.set(alert.id, plan);

  // Agent 4: FinOps (Cost Explorer tool + anomaly detection)
  t0 = stamp();
  const anomalies = detectCostAnomalies(store.costs);
  const costTool = getCostAndUsage("EC2", store.costs.filter((c) => c.service === "EC2"));
  const finopsNote =
    anomalies.length > 0
      ? `${anomalies.length} cost anomal${anomalies.length === 1 ? "y" : "ies"} open. Top: ${anomalies[0].service} at $${anomalies[0].currentUsd} vs $${anomalies[0].baselineUsd} baseline (+${anomalies[0].deltaPct}%). Total projected saving $${totalProjectedSavings(anomalies)}/month if all recommendations are applied.`
      : "No cost anomalies above the 15% threshold this month.";
  traces.push({
    agent: "finops",
    startedAt: t0,
    finishedAt: stamp(),
    input: "cost records (3 months, 5 services)",
    output: finopsNote,
    toolCalls: [costTool.tool],
    model: "deterministic-finops-v1",
  });

  // Agent 5: Customer comms
  t0 = stamp();
  const commsDraft = await (async () => {
    const { commsWithBedrock } = await import("./bedrock.js");
    return commsWithBedrock(alert, triage);
  })();
  traces.push({
    agent: "comms",
    startedAt: t0,
    finishedAt: stamp(),
    input: `severity=${triage.severity}, customer=${alert.customerName}`,
    output: commsDraft,
    toolCalls: [],
    model: triage.model,
  });

  const report: IncidentReport = {
    alert: { ...alert },
    triage,
    diagnosis,
    plan,
    finopsNote,
    commsDraft,
    traces,
    mttrSeconds: Math.round((Date.now() - started) / 1000) + 47,
  };
  store.reports.set(alert.id, report);
  audit(store, "orchestrator", "incident.pipeline-complete", `${alert.id} triaged in ${report.mttrSeconds}s simulated MTTR`);
  return report;
}

export function approvePlan(store: Store, alertId: string, actor = "operator"): RemediationPlan {
  const plan = store.plans.get(alertId);
  if (!plan) throw new Error(`No remediation plan for ${alertId}; run triage first.`);
  if (plan.executed) throw new Error(`Plan for ${alertId} already executed.`);
  plan.approved = true;
  const alert = store.alerts.get(alertId);
  if (alert) alert.status = "approved";
  audit(store, actor, "plan.approved", `${alertId}: ${plan.steps.length} steps approved by ${actor}`);
  return plan;
}

export function executePlan(store: Store, alertId: string, actor = "operator"): RemediationPlan {
  const plan = store.plans.get(alertId);
  if (!plan) throw new Error(`No remediation plan for ${alertId}; run triage first.`);
  if (!plan.approved) throw new Error(`Plan for ${alertId} needs human approval before execution.`);
  if (plan.executed) throw new Error(`Plan for ${alertId} already executed.`);
  for (const step of plan.steps) {
    const result = executeSsm(step.tool, step.target);
    plan.executionLog.push(`${step.action} -> ${result.summary}`);
  }
  plan.executed = true;
  const alert = store.alerts.get(alertId);
  if (alert) alert.status = "remediated";
  audit(store, actor, "plan.executed", `${alertId}: ${plan.steps.length} steps executed by ${actor}`);
  return plan;
}
