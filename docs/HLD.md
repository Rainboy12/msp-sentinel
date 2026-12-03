# MSP Sentinel: High Level Design (HLD)

## 1. Purpose
MSP Sentinel is an AI-first operations copilot for managed service providers.
It turns raw alerts into triaged, diagnosed, planned, and (after human
approval) executed incidents, while continuously watching spend and capacity.
Track 1 of the AWS MSP AI Hackathon: Run Your MSP Better.

## 2. Users and actors
- **MSP operator / NOC engineer:** runs the dashboard, approves plans.
- **Customer:** receives the comms draft; approves high-risk remediation.
- **Agents (software):** triage, diagnosis, remediation, FinOps, comms.

## 3. System overview
Single Node.js/TypeScript service (Express) serving a dashboard and a REST
API. The orchestrator runs five specialist agents in sequence. Reasoning goes
through Amazon Bedrock (Converse API) when credentials exist, otherwise
through a local deterministic engine with the identical contract. Tools are
adapters with the real AWS API signatures; in this repo they read seeded
telemetry, and in production they call CloudWatch, Cost Explorer, and SSM.

## 4. Component diagram
See `architecture.png`. Components:
- Dashboard (static HTML/JS) and REST API (`src/server.ts`).
- Orchestrator (`src/agents.ts`): five-agent pipeline, approval, execution.
- Reasoning layer (`src/bedrock.ts` + `src/brain.ts`): Bedrock Converse
  with local fallback; the `model` field always records which path answered.
- Tool adapters (`src/tools.ts`): CloudWatch metrics, Cost Explorer, SSM.
- Evidence engines (`src/finops.ts`, `src/forecast.ts`): anomaly detection
  (>15% over baseline) and linear-regression capacity forecasting.
- Store (`src/store.ts`): in-memory state, seeded alerts, audit log.

## 5. Data flow (one incident)
1. Alert arrives (seeded, manual POST, or CloudWatch alarm in production).
2. Triage agent classifies severity/category, estimates probable cause and
   business impact, picks a runbook.
3. Diagnosis agent pulls CloudWatch metrics and writes the diagnosis.
4. Remediation agent builds a step plan and runs it in dry-run mode only.
5. FinOps agent checks cost anomalies and attaches the saving.
6. Comms agent drafts the customer update.
7. Operator approves the plan, then executes it. Both steps are audited.
8. Metrics endpoint aggregates MTTR, severity mix, and savings.

## 6. AWS AI services and how each is used
- Amazon Bedrock: reasoning for triage, diagnosis, comms (Converse API).
- Bedrock AgentCore: runtime pattern (sessions, memory, tool gateway,
  guardrails); target deployment is AgentCore Runtime.
- Kiro: spec-driven development (requirements, design, tasks in `.kiro/`).
- Strands Agents: multi-agent orchestration pattern with tool-use traces.

## 7. Security and guardrails
- No change executes without human approval (approval gate enforced in
  code: `executePlan` throws until `approvePlan` has run).
- Dry-run is the default for every remediation plan.
- Every plan carries a rollback step; every action is written to the audit log.
- No secrets in the repo. AWS credentials come only from the environment or
  the standard AWS credential chain, never from files or chat.
- Simulated tools are labelled in the API (`simulatedTools: true`) and on the
  dashboard, so a judge never mistakes seeded telemetry for live AWS data.

## 8. Scalability
- Stateless request handling; the store is the only in-memory piece and is
  swappable for DynamoDB (alerts, reports, audit) with no API change.
- Agents are independent functions; the orchestrator can fan them out or run
  them as separate AgentCore Runtime deployments per customer.
- Bedrock model is configurable by env var; Nova Lite can take low-complexity
  triage calls to cut inference cost (see the FinOps recommendation).

## 9. Reliability and failure modes
- Bedrock unreachable or unconfigured: local engine answers, result is
  labelled, pipeline continues.
- Bedrock returns malformed JSON: caught, local engine answers.
- Execution without approval: rejected with an error, nothing runs.
- Partial plan failure: execution log records per-step results; rollback is
  documented on the plan.

## 10. Testing
8 tests (`npm test`, node:test): triage classification incl. fallback,
FinOps anomaly math, capacity regression, full five-agent pipeline, and the
approval gate (execution blocked until approval, then succeeds and audits).

## 11. Deployment
- Local: `npm install && npm run dev` (port 3000).
- Production target: container on ECS/Fargate behind an ALB, or Bedrock
  AgentCore Runtime for the agent layer; dashboard as a static site.
  The deployed URL for the Devpost submission is still to be provisioned
  (see SUBMISSION.md checklist).
