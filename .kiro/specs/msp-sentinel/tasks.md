# Tasks

- [x] Research Devpost page, FAQ, rules, resources; record tracks, judging, submission format, credit claim steps
- [x] Concept and architecture (CONCEPT.md, docs/HLD.md, architecture.png)
- [x] Types, store, seeded alerts/costs/metrics
- [x] Local deterministic reasoning engine (brain.ts)
- [x] Amazon Bedrock Converse layer with fallback (bedrock.ts)
- [x] Tool adapters: CloudWatch, Cost Explorer, SSM (tools.ts)
- [x] FinOps anomaly detection (finops.ts)
- [x] Capacity forecast by linear regression (forecast.ts)
- [x] Five-agent orchestrator with approval gate (agents.ts)
- [x] REST API and dashboard (server.ts, public/)
- [x] Tests: triage, FinOps, forecast, pipeline, approval gate (8 tests)
- [x] CLI demo run (cli.ts)
- [ ] Live Bedrock run on claimed $200 credits; capture real traces
- [ ] Swap simulated tools for live CloudWatch/Cost Explorer in a sandbox account
- [ ] Public deployment (deployed URL for the Devpost submission)
- [ ] Demo video upload to YouTube (public) and link in submission
- [ ] Devpost submission (needs live browser; see SUBMISSION.md)
