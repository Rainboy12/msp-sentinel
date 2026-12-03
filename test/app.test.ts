import assert from "node:assert/strict";
import test from "node:test";
import { triageLocal } from "../src/brain.js";
import { detectCostAnomalies, totalProjectedSavings } from "../src/finops.js";
import { forecastCapacity, linearSlope } from "../src/forecast.js";
import { createStore, SEED_ALERTS, SEED_COSTS, seedMetrics } from "../src/store.js";
import { approvePlan, executePlan, runIncidentPipeline } from "../src/agents.js";

test("triage classifies a checkout 5xx alert as SEV1 availability", () => {
  const t = triageLocal(SEED_ALERTS[0]);
  assert.equal(t.severity, "SEV1");
  assert.equal(t.category, "availability");
  assert.ok(t.confidence > 0.8);
  assert.match(t.suggestedRunbook, /RB-/);
});

test("triage classifies a cost anomaly alert as SEV3 finops", () => {
  const t = triageLocal(SEED_ALERTS[2]);
  assert.equal(t.severity, "SEV3");
  assert.equal(t.category, "finops");
});

test("triage of an unknown signal falls back to SEV4 with low confidence", () => {
  const t = triageLocal({
    id: "al-x",
    customerId: "c",
    customerName: "Test",
    service: "mystery",
    title: "Something odd happened",
    description: "No recognizable pattern in this text at all.",
    source: "manual",
    receivedAt: new Date().toISOString(),
    status: "new",
  });
  assert.equal(t.severity, "SEV4");
  assert.ok(t.confidence <= 0.5);
});

test("finops flags EC2 anomaly and projects real savings", () => {
  const anomalies = detectCostAnomalies(SEED_COSTS);
  const ec2 = anomalies.find((a) => a.service === "EC2");
  assert.ok(ec2, "EC2 anomaly expected");
  assert.ok(ec2.deltaPct > 15);
  assert.ok(ec2.projectedMonthlySavingUsd > 1000);
  assert.ok(totalProjectedSavings(anomalies) >= ec2.projectedMonthlySavingUsd);
});

test("capacity forecast predicts a breach date for rising CPU", () => {
  const forecasts = forecastCapacity(seedMetrics(30));
  const cpu = forecasts.find((f) => f.metric === "cpuPct");
  assert.ok(cpu);
  assert.equal(cpu.trend, "rising");
  assert.ok(cpu.daysUntilBreach !== null && cpu.daysUntilBreach > 0);
  assert.match(cpu.projectedBreachDate ?? "", /^\d{4}-\d{2}-\d{2}$/);
});

test("linear slope is positive on a rising series and zero on a flat one", () => {
  assert.ok(linearSlope([0, 1, 2, 3], [10, 12, 14, 16]) > 0);
  assert.equal(linearSlope([0, 1, 2, 3], [5, 5, 5, 5]), 0);
});

test("full incident pipeline runs all five agents and produces a plan", async () => {
  const store = createStore();
  const alert = store.alerts.get("al-1001");
  assert.ok(alert);
  const report = await runIncidentPipeline(store, alert);
  assert.equal(report.traces.length, 5);
  assert.deepEqual(report.traces.map((t) => t.agent), ["triage", "diagnosis", "remediation", "finops", "comms"]);
  assert.ok(report.plan.steps.length >= 2);
  assert.equal(report.plan.requiresApproval, true);
  assert.equal(report.plan.executed, false);
  assert.equal(alert.status, "triaged");
});

test("execution is blocked until a human approves the plan", async () => {
  const store = createStore();
  const alert = store.alerts.get("al-1002");
  assert.ok(alert);
  await runIncidentPipeline(store, alert);
  assert.throws(() => executePlan(store, alert.id), /approval/);
  const approved = approvePlan(store, alert.id, "tester");
  assert.equal(approved.approved, true);
  const executed = executePlan(store, alert.id, "tester");
  assert.equal(executed.executed, true);
  assert.equal(store.alerts.get(alert.id)?.status, "remediated");
  assert.ok(store.audit.some((e) => e.action === "plan.executed"));
});
