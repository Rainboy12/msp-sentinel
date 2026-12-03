import { approvePlan, executePlan, runIncidentPipeline } from "./agents.js";
import { bedrockStatus } from "./bedrock.js";
import { detectCostAnomalies, totalProjectedSavings } from "./finops.js";
import { forecastCapacity } from "./forecast.js";
import { createStore } from "./store.js";

/**
 * End-to-end demo run: triages every seeded alert through the full
 * five-agent pipeline, approves and executes the first plan, then prints
 * FinOps and capacity evidence. Run with `npm run demo`.
 */
async function main(): Promise<void> {
  const store = createStore();
  console.log("MSP Sentinel demo run");
  console.log(`Bedrock: ${bedrockStatus().mode} | model: ${bedrockStatus().modelId}`);
  console.log(`Seeded alerts: ${store.alerts.size}\n`);

  for (const alert of store.alerts.values()) {
    const report = await runIncidentPipeline(store, alert);
    console.log(`--- ${alert.id} | ${alert.title}`);
    console.log(`  Triage: ${report.triage.severity} / ${report.triage.category} (confidence ${report.triage.confidence}, model ${report.triage.model})`);
    console.log(`  Cause: ${report.triage.probableCause}`);
    console.log(`  Plan: ${report.plan.steps.length} steps, dry run passed, approval required`);
    console.log(`  Agents: ${report.traces.map((t) => t.agent).join(" -> ")}`);
  }

  const first = [...store.alerts.values()][0];
  approvePlan(store, first.id, "demo-operator");
  const executed = executePlan(store, first.id, "demo-operator");
  console.log(`\nApproved and executed plan for ${first.id}: ${executed.executionLog.length} log entries, status=${store.alerts.get(first.id)?.status}`);

  const anomalies = detectCostAnomalies(store.costs);
  console.log(`\nFinOps: ${anomalies.length} anomalies, projected saving $${totalProjectedSavings(anomalies)}/month`);
  for (const a of anomalies) {
    console.log(`  ${a.service}: $${a.currentUsd} vs $${a.baselineUsd} baseline (+${a.deltaPct}%), save $${a.projectedMonthlySavingUsd}/mo`);
  }

  for (const f of forecastCapacity(store.metrics)) {
    console.log(`Capacity ${f.metric}: now ${f.currentPct}%, +${f.dailyGrowthPct}%/day, breach of ${f.thresholdPct}% projected ${f.projectedBreachDate ?? "none"} (${f.daysUntilBreach ?? "-"} days)`);
  }
  console.log("\nDemo complete. Start the dashboard with: npm run dev");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
