# Steering: product

- Production-ready beats demo: approval gates, rollback, audit log, dry-run
  default. Never execute a change without human approval.
- Every agent result records which model answered (Bedrock model ID or the
  local engine ID). Never present simulated output as live AWS output.
- English only in all user-facing text, code, and docs.
- Free-only: no paid service is required to run this repo.
- No secrets in the repo or in chat. Credentials come from the environment.
