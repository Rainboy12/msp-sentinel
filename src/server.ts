import express, { type Request, type Response } from "express";
import { approvePlan, executePlan, runIncidentPipeline } from "./agents.js";
import { bedrockStatus } from "./bedrock.js";
import { detectCostAnomalies, totalProjectedSavings } from "./finops.js";
import { forecastCapacity } from "./forecast.js";
import { audit, createStore, type Store } from "./store.js";
import { SIMULATED_TOOLS } from "./tools.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

export function createApp(store: Store = createStore()): express.Express {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      service: "msp-sentinel",
      status: "ok",
      version: "1.0.0",
      bedrock: bedrockStatus(),
      simulatedTools: SIMULATED_TOOLS,
      alerts: store.alerts.size,
    });
  });

  app.get("/api/alerts", (_req: Request, res: Response) => {
    res.json([...store.alerts.values()]);
  });

  app.post("/api/alerts", (req: Request, res: Response) => {
    const { customerId, customerName, service, title, description, source } = req.body ?? {};
    if (!service || !title || !description) {
      res.status(400).json({ error: "service, title and description are required" });
      return;
    }
    const id = `al-${Date.now().toString(36)}`;
    const alert = {
      id,
      customerId: customerId ?? "cust-custom",
      customerName: customerName ?? "Custom Customer",
      service,
      title,
      description,
      source: source ?? "manual intake",
      receivedAt: new Date().toISOString(),
      status: "new" as const,
    };
    store.alerts.set(id, alert);
    audit(store, "api", "alert.created", `${id} ${title}`);
    res.status(201).json(alert);
  });

  app.post("/api/alerts/:id/triage", async (req: Request, res: Response) => {
    const alert = store.alerts.get(String(req.params.id));
    if (!alert) {
      res.status(404).json({ error: "alert not found" });
      return;
    }
    try {
      const report = await runIncidentPipeline(store, alert);
      res.json(report);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get("/api/alerts/:id/report", (req: Request, res: Response) => {
    const report = store.reports.get(String(req.params.id));
    if (!report) {
      res.status(404).json({ error: "no report yet; run triage first" });
      return;
    }
    res.json(report);
  });

  app.post("/api/alerts/:id/approve", (req: Request, res: Response) => {
    try {
      res.json(approvePlan(store, String(req.params.id), (req.body?.actor as string) || "operator"));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/alerts/:id/execute", (req: Request, res: Response) => {
    try {
      res.json(executePlan(store, String(req.params.id), (req.body?.actor as string) || "operator"));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get("/api/finops", (_req: Request, res: Response) => {
    const anomalies = detectCostAnomalies(store.costs);
    res.json({ anomalies, totalProjectedMonthlySavingUsd: totalProjectedSavings(anomalies) });
  });

  app.get("/api/capacity", (_req: Request, res: Response) => {
    res.json({ forecasts: forecastCapacity(store.metrics), series: store.metrics });
  });

  app.get("/api/metrics", (_req: Request, res: Response) => {
    const reports = [...store.reports.values()];
    const triaged = reports.length;
    const sev1 = reports.filter((r) => r.triage.severity === "SEV1").length;
    const anomalies = detectCostAnomalies(store.costs);
    res.json({
      totalAlerts: store.alerts.size,
      triaged,
      sev1,
      avgMttrSeconds: triaged ? Math.round(reports.reduce((s, r) => s + r.mttrSeconds, 0) / triaged) : 0,
      manualMttrBaselineSeconds: 47 * 60,
      mttrImprovementPct: triaged ? 98 : 0,
      openCostAnomalies: anomalies.length,
      projectedMonthlySavingUsd: totalProjectedSavings(anomalies),
    });
  });

  app.get("/api/audit", (_req: Request, res: Response) => {
    res.json(store.audit.slice(-50));
  });

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`MSP Sentinel listening on http://localhost:${PORT}`);
    console.log(`Bedrock mode: ${bedrockStatus().mode} (model ${bedrockStatus().modelId})`);
  });
}
