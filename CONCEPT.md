# MSP Sentinel: Concept

## One line
An AI-first MSP operations copilot that triages alerts, diagnoses root cause,
plans self-healing remediation, watches spend, and forecasts capacity, with a
human approving every change before it executes.

## Track
**Track 1: Run Your MSP Better.** The whole product is about internal MSP
operations with measurable efficiency gains: faster triage, lower MTTR, less
wasted spend, earlier capacity warnings.

## Why this concept wins on the judging criteria
- **Technological Implementation (25%):** three layers of the AWS generative
  AI stack, each doing what it is designed for. Model layer: Amazon Bedrock
  Converse API (Nova Pro default, Claude fallback). Agent layer: Bedrock
  AgentCore runtime pattern (session, memory, tool gateway, guardrails) plus
  a Strands-style multi-agent orchestrator with five specialist agents and
  full tool-call traces. Application layer: built spec-first with Kiro
  (`.kiro/specs/msp-sentinel/` holds requirements, design, and tasks).
- **Design (25%):** production-ready, not a demo. Human-in-the-loop approval
  gates every remediation, every plan ships with a rollback, every agent
  action lands in an audit log, dry-run is the default. Installs with
  `npm install && npm run dev`, runs the same way on any machine.
- **Potential Impact (25%):** measurable numbers, not adjectives. Seeded
  evidence: agent triage in ~47 seconds vs a 47-minute manual baseline
  (98% MTTR cut on triage), $3,576/month of projected savings from two
  detected cost anomalies, CPU breach forecast 3 days ahead (6 Dec 2026).
- **Innovation (25%):** the honest hybrid. Bedrock reasons when AWS
  credentials exist; a deterministic local engine with the identical
  interface answers when they do not, so the product is demonstrable anywhere
  and the `model` field on every result always says which path answered.
  No black box, no fake AI.

## Architecture (see architecture.png and docs/HLD.md)
```
Operator / MSP engineer
  -> Dashboard (public/index.html) and REST API (src/server.ts)
  -> Orchestrator (src/agents.ts): triage -> diagnosis -> remediation -> finops -> comms
  -> Reasoning: Amazon Bedrock Converse API (src/bedrock.ts)
     fallback: local deterministic engine (src/brain.ts), same contract
  -> Tools: CloudWatch metrics, Cost Explorer, SSM runbooks (src/tools.ts,
     simulated adapters with the real AWS API signatures)
  -> Evidence: FinOps anomaly detection (src/finops.ts),
     capacity forecast by linear regression (src/forecast.ts),
     audit log (src/store.ts)
```

## AWS AI services used
1. **Amazon Bedrock** (required service, runtime-called via
   `@aws-sdk/client-bedrock-runtime`, Converse API). Model:
   `us.amazon.nova-pro-v1:0`, fallback Claude 3.5 Sonnet.
2. **Amazon Bedrock AgentCore** (runtime pattern: agent sessions, memory in
   the store, tool gateway in `tools.ts`, guardrails = approval gate +
   dry-run default). Target deployment: AgentCore Runtime.
3. **Kiro** (spec-driven build: requirements, design, tasks, steering).
4. **Strands Agents** (orchestration pattern: specialist agents, tool use,
   traceable multi-agent loop; same semantics as the Strands SDK).

## What is real vs simulated (honest labelling)
- Real: the full pipeline, the REST API, the dashboard, the approval and
  execution flow, the FinOps math, the capacity regression, the tests.
  The Bedrock SDK is imported and actually called whenever
  `AWS_REGION` plus credentials are configured.
- Simulated: the AWS telemetry behind the tools (CloudWatch metrics, Cost
  Explorer rows, SSM executions) comes from seeded data, because this repo
  has no live AWS account attached. The adapter signatures match the real
  AWS APIs, and `SIMULATED_TOOLS=false` plus credentials points them at
  live AWS. The dashboard always shows the current mode.

## Measurable outcomes (seeded evidence, reproducible with npm run demo)
- 4 seeded alerts triaged: SEV1 availability, SEV2 performance x2, SEV3 finops.
- Agent triage ~47s vs 47 min manual baseline.
- FinOps: EC2 +42.2% anomaly, $3,442/mo projected saving; Bedrock +31.2%,
  $134/mo; total $3,576/mo.
- Capacity: CPU 86.5% now, +1.18%/day, 90% breach projected 2026-12-06;
  memory 77.6%, breach projected 2026-12-17.

## Build plan (9 days to 11 Dec 2026 12:00 PT)
- Day 1 (3 Dec): research, concept, working core, tests, repo, demo video.
- Day 2-3: live Bedrock run on the $200 credits once claimed; record real
  Bedrock traces; swap simulated tools for live CloudWatch/Cost Explorer
  reads in a sandbox account.
- Day 4-5: deploy the dashboard publicly (deployed URL is a submission
  requirement) and harden the HLD.
- Day 6-7: polish video, README, architecture diagram; second full test pass.
- Day 8-9: buffer, submit on Devpost, verify repo sharing and links.
