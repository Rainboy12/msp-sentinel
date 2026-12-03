# Requirements

## Overview
MSP Sentinel: an AI-first MSP operations copilot, Track 1 (Run Your MSP Better)
of the AWS MSP AI Hackathon.

## Functional requirements
1. The system ingests alerts (seeded, manual POST, and CloudWatch-shaped).
2. A triage agent classifies each alert by severity (SEV1-SEV4), category,
   probable cause, confidence, business impact, and runbook.
3. A diagnosis agent pulls metrics and writes a root-cause diagnosis.
4. A remediation agent builds a step plan with a rollback and runs it in
   dry-run mode.
5. A FinOps agent detects cost anomalies above 15% of baseline with a
   projected monthly saving.
6. A comms agent drafts a customer status update.
7. No remediation executes without human approval; approval and execution are
   both written to an audit log.
8. A dashboard shows alerts, metrics, FinOps, capacity forecast, and audit.
9. A capacity forecast predicts the date CPU/memory breach 90% using linear
   regression over 30 days of data.

## Non-functional requirements
1. Reasoning uses Amazon Bedrock (Converse API) when credentials exist, and a
   local deterministic engine with the identical contract otherwise. Every
   result records which model answered.
2. `npm install && npm run dev` starts the product with no other setup.
3. `npm test` passes with no network or AWS credentials.
4. No secrets in the repo; credentials only from the environment.
5. All user-facing text is in English.
