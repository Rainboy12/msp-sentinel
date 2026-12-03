async function j(url, opts) {
  const r = await fetch(url, opts);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || r.statusText);
  return data;
}

let currentAlertId = null;

async function loadAll() {
  const health = await j("/api/health");
  document.getElementById("bedrock-badge").textContent =
    `Bedrock mode: ${health.bedrock.mode} | model: ${health.bedrock.model} | simulated tools: ${health.simulatedTools ? "on" : "off"}`;

  const m = await j("/api/metrics");
  document.getElementById("metrics").innerHTML = [
    ["Total alerts", m.totalAlerts],
    ["Triaged", m.triaged],
    ["SEV1", m.sev1],
    ["Avg agent MTTR", m.triaged ? `${m.avgMttrSeconds}s (manual baseline ${m.manualMttrBaselineSeconds / 60} min)` : "-"],
    ["Open cost anomalies", m.openCostAnomalies],
    ["Projected saving", `$${m.projectedMonthlySavingUsd}/month`],
  ].map(([k, v]) => `<div class="card"><strong>${v}</strong><span>${k}</span></div>`).join("");

  const alerts = await j("/api/alerts");
  document.querySelector("#alerts tbody").innerHTML = alerts.map((a) => `<tr>
    <td>${a.id}</td><td>${a.customerName}</td><td>${a.service}</td><td>${a.title}</td>
    <td>${a.severity || "-"}</td><td>${a.status}</td>
    <td><button data-triage="${a.id}">Run agents</button></td></tr>`).join("");
  document.querySelectorAll("[data-triage]").forEach((b) => b.addEventListener("click", () => runTriage(b.dataset.triage)));

  const fin = await j("/api/finops");
  document.getElementById("finops").innerHTML =
    `<p>Total projected saving: <strong>$${fin.totalProjectedMonthlySavingUsd}/month</strong></p>` +
    fin.anomalies.map((a) => `<div class="card wide"><strong>${a.service}: +${a.deltaPct}%</strong><span>$${a.currentUsd} vs $${a.baselineUsd} baseline. ${a.recommendation} Save $${a.projectedMonthlySavingUsd}/month.</span></div>`).join("");

  const cap = await j("/api/capacity");
  document.getElementById("capacity").innerHTML = cap.forecasts.map((f) => `<div class="card wide"><strong>${f.metric}: ${f.currentPct}% now, ${f.trend} +${f.dailyGrowthPct}%/day</strong><span>Projected breach of ${f.thresholdPct}%: ${f.projectedBreachDate || "none in forecast window"} (${f.daysUntilBreach ?? "-"} days).</span></div>`).join("");

  const audit = await j("/api/audit");
  document.getElementById("audit").textContent = audit.map((e) => `${e.at} ${e.actor} ${e.action} :: ${e.detail}`).join("\n");
}

async function runTriage(id) {
  currentAlertId = id;
  document.getElementById("action-msg").textContent = "Agents running...";
  const report = await j(`/api/alerts/${id}/triage`, { method: "POST" });
  document.getElementById("report").hidden = false;
  document.getElementById("report-id").textContent = id;
  document.getElementById("execute-btn").disabled = true;
  document.getElementById("report-body").innerHTML = `
    <p><strong>Triage:</strong> ${report.triage.severity} / ${report.triage.category} (confidence ${report.triage.confidence}, model ${report.triage.model})</p>
    <p><strong>Probable cause:</strong> ${report.triage.probableCause}</p>
    <p><strong>Business impact:</strong> ${report.triage.businessImpact}</p>
    <p><strong>Diagnosis:</strong> ${report.diagnosis}</p>
    <p><strong>Remediation plan (${report.plan.steps.length} steps, dry run passed):</strong></p>
    <ol>${report.plan.steps.map((s) => `<li>${s.action} <em>[${s.tool} on ${s.target}, risk ${s.risk}]</em><br>Dry run: ${s.dryRunOutput}</li>`).join("")}</ol>
    <p><strong>Rollback:</strong> ${report.plan.rollback}</p>
    <p><strong>FinOps:</strong> ${report.finopsNote}</p>
    <p><strong>Customer update draft:</strong> ${report.commsDraft}</p>
    <p><strong>Agent trace:</strong></p>
    <ol>${report.traces.map((t) => `<li><strong>${t.agent}</strong> (${t.model}) via ${t.toolCalls.join(", ") || "reasoning only"}: ${t.output}</li>`).join("")}</ol>`;
  document.getElementById("action-msg").textContent = "Plan ready. Approval required before execution.";
  loadAll();
}

document.getElementById("approve-btn").addEventListener("click", async () => {
  if (!currentAlertId) return;
  await j(`/api/alerts/${currentAlertId}/approve`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor: "operator" }) });
  document.getElementById("execute-btn").disabled = false;
  document.getElementById("action-msg").textContent = "Plan approved. You can now execute it.";
  loadAll();
});

document.getElementById("execute-btn").addEventListener("click", async () => {
  if (!currentAlertId) return;
  const plan = await j(`/api/alerts/${currentAlertId}/execute`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor: "operator" }) });
  document.getElementById("action-msg").textContent = `Executed ${plan.steps.length} steps. Log: ${plan.executionLog.join(" | ")}`;
  loadAll();
});

loadAll().catch((e) => { document.body.insertAdjacentHTML("beforeend", `<p class="error">${e.message}</p>`); });
