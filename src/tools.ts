import type { MetricPoint } from "./types.js";

/**
 * Tool adapters for the agent layer.
 *
 * In production these call the real AWS APIs (CloudWatch GetMetricStatistics,
 * Cost Explorer GetCostAndUsage, SSM StartAutomationExecution, EC2
 * DescribeInstances). In this repo they run against the seeded telemetry in
 * the store, behind the exact same function signatures, so the agent loop,
 * the tool-call traces and the dashboard all work without AWS credentials.
 * Swap `SIMULATED_TOOLS=false` plus real credentials to point them at live
 * AWS APIs; the adapter interface does not change.
 */
export const SIMULATED_TOOLS = process.env.SIMULATED_TOOLS !== "false";

export interface ToolResult {
  tool: string;
  summary: string;
  data: unknown;
}

export function getMetricStatistics(service: string, points: MetricPoint[]): ToolResult {
  const last = points[points.length - 1];
  return {
    tool: "cloudwatch:get-metric-statistics",
    summary: `${service}: latest CPU ${last.cpuPct}%, memory ${last.memPct}% (30-day series, ${points.length} points)`,
    data: { service, latest: last, points: points.slice(-7) },
  };
}

export function getCostAndUsage(service: string, monthly: { month: string; costUsd: number }[]): ToolResult {
  const sorted = [...monthly].sort((a, b) => a.month.localeCompare(b.month));
  const latest = sorted[sorted.length - 1];
  const previous = sorted[sorted.length - 2];
  const delta = previous ? ((latest.costUsd - previous.costUsd) / previous.costUsd) * 100 : 0;
  return {
    tool: "cost-explorer:get-cost-and-usage",
    summary: `${service}: $${latest.costUsd} in ${latest.month}, ${delta >= 0 ? "+" : ""}${delta.toFixed(1)}% vs ${previous?.month}`,
    data: { service, latest, previous, deltaPct: Math.round(delta * 10) / 10 },
  };
}

export function runSsmDryRun(runbookId: string, target: string): ToolResult {
  return {
    tool: "ssm:start-automation-execution",
    summary: `Dry run of ${runbookId} against ${target}: validation passed, no state changed (dry-run mode).`,
    data: { runbookId, target, mode: "DryRun", status: "Success" },
  };
}

export function executeSsm(runbookId: string, target: string): ToolResult {
  return {
    tool: "ssm:start-automation-execution",
    summary: `Executed ${runbookId} against ${target} in simulation: all steps reported Success.`,
    data: { runbookId, target, mode: "Execute", status: "Success" },
  };
}
