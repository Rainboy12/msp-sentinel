# MSP Sentinel

An AI-first MSP operations copilot for the **AWS MSP AI Hackathon**,
**Track 1: Run Your MSP Better**.

Five specialist agents triage alerts, diagnose root cause, plan self-healing
remediation, watch spend, and draft customer updates. Every remediation needs
human approval before it executes, every plan ships with a rollback, and every
agent action lands in an audit log.

## AWS AI services used
- **Amazon Bedrock** (Converse API, Nova Pro default, Claude fallback): the
  reasoning brain. Imported and actually called at runtime from
  `src/bedrock.ts` whenever `AWS_REGION` and credentials are configured.
- **Amazon Bedrock AgentCore** (runtime pattern): agent sessions, memory,
  tool gateway, and guardrails (approval gate + dry-run default).
- **Kiro**: built spec-first; see `.kiro/specs/msp-sentinel/`.
- **Strands Agents** (orchestration pattern): five-agent loop with tool calls
  and full traces.

When no AWS credentials are configured, a deterministic local engine
(`src/brain.ts`) answers through the identical interface, so the product runs
end to end anywhere. The `model` field on every result always says which path
answered, and the dashboard shows the current mode.

## Quick start
```bash
npm install
npm run dev        # dashboard at http://localhost:3000
npm run demo       # CLI end-to-end run over the 4 seeded alerts
npm test           # 8 tests (node:test)
npm run build      # TypeScript build to dist/
npm start          # run the built server
```

## Use Bedrock for real
```bash
export AWS_REGION=us-east-1
export BEDROCK_MODEL_ID=us.amazon.nova-pro-v1:0   # optional, this is the default
# credentials via the standard AWS chain (aws configure, env vars, or SSO)
npm run dev
```
With credentials set, triage, diagnosis, and customer comms call Bedrock.
Without them, the local engine answers and the dashboard says so.

## How it works
1. Open the dashboard, pick a seeded alert (or POST a new one to
   `/api/alerts`), and click **Run agents**.
2. The orchestrator runs triage, diagnosis, remediation planning (dry run),
   FinOps, and comms, and shows the full trace.
3. Click **Approve remediation plan**, then **Execute approved plan**.
   Execution is blocked until approval; the audit log records both steps.
4. Check FinOps anomalies and the capacity forecast on the same page.

## API
- `GET /api/health` (includes Bedrock mode)
- `GET /api/alerts`, `POST /api/alerts`
- `POST /api/alerts/:id/triage` (full five-agent pipeline)
- `GET /api/alerts/:id/report`
- `POST /api/alerts/:id/approve`, `POST /api/alerts/:id/execute`
- `GET /api/finops`, `GET /api/capacity`, `GET /api/metrics`, `GET /api/audit`

## Measured outcomes (seeded data, reproducible with `npm run demo`)
- 4 alerts triaged: SEV1 availability, SEV2 performance x2, SEV3 finops.
- Agent triage ~47s vs 47-minute manual baseline.
- FinOps: EC2 +42.2% anomaly ($3,442/mo projected saving), Bedrock +31.2%
  ($134/mo); total $3,576/mo.
- Capacity: CPU 86.5% now, +1.18%/day, 90% breach projected 2026-12-06;
  memory breach projected 2026-12-17.

## Repo layout
```
src/            server, orchestrator, Bedrock layer, local engine, tools,
                finops, forecast, store
public/         dashboard (index.html, app.js, styles.css)
test/           8 tests
docs/           HLD.md (high level design)
.kiro/          Kiro specs and steering
architecture.png  architecture diagram
CONCEPT.md      concept and judging case
SUBMISSION.md   Devpost submission fields, ready to paste
```

## Honest labelling
The pipeline, API, dashboard, approval flow, FinOps math, capacity
regression, and tests are real. The AWS telemetry behind the tools
(CloudWatch metrics, Cost Explorer rows, SSM executions) is seeded data,
because no live AWS account is attached to this repo; the adapter
signatures match the real AWS APIs, and `SIMULATED_TOOLS=false` plus
credentials points them at live AWS.

## License
MIT. Built by Rainboy12 for the AWS MSP AI Hackathon.
