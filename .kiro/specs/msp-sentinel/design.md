# Design

## Stack
Node.js 20+ with TypeScript, Express 5, `@aws-sdk/client-bedrock-runtime`.
No build step for development (`tsx`); `tsc` builds `dist/` for production.

## Modules
- `src/server.ts`: Express app, REST API, static dashboard.
- `src/agents.ts`: orchestrator, five-agent pipeline, approve/execute gates.
- `src/bedrock.ts`: Bedrock Converse calls, JSON parsing, fallback on error.
- `src/brain.ts`: local deterministic engine, same contract as Bedrock.
- `src/tools.ts`: CloudWatch / Cost Explorer / SSM adapters (simulated).
- `src/finops.ts`: anomaly detection over Cost Explorer shaped records.
- `src/forecast.ts`: least-squares regression, breach-date projection.
- `src/store.ts`: in-memory store, seeded alerts/costs/metrics, audit log.
- `public/`: dashboard.

## Key decisions
- One reasoning contract (`TriageResult`) shared by Bedrock and local engine,
  so the fallback is a one-line branch, not a parallel implementation.
- Approval gate enforced in the domain function (`executePlan` throws until
  approved), not only in the UI, so the API cannot bypass it.
- Seeded telemetry behind real AWS API signatures, so swapping in live AWS
  calls changes adapters only.
- In-memory store for the hackathon; DynamoDB is the named production swap.
