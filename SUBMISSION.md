# Devpost Submission: MSP Sentinel (ready to paste)

## Submission title
MSP Sentinel: AI-First MSP Operations Copilot

## Track
Track 1: Run Your MSP Better

## AWS AI services used
Amazon Bedrock (Converse API, Amazon Nova Pro), Amazon Bedrock AgentCore
(runtime pattern), Kiro (spec-driven build), Strands Agents (multi-agent
orchestration pattern).

## Short description (paste into the Devpost text description)
MSP Sentinel is an AI-first operations copilot for managed service providers.
Five specialist agents triage alerts, diagnose root cause, plan self-healing
remediation, watch spend, and draft customer updates. Every remediation needs
human approval before it executes, every plan ships with a rollback, and
every agent action lands in an audit log. Reasoning runs on Amazon Bedrock
(Nova Pro via the Converse API) with a labelled local fallback when no AWS
credentials are configured.

Measured outcomes on seeded data (reproducible with `npm run demo`):
agent triage in ~47 seconds vs a 47-minute manual baseline; two cost
anomalies found with $3,576/month projected savings (EC2 +42.2%, Bedrock
+31.2%); CPU breach of 90% forecast 3 days ahead (6 Dec 2026).

## Links
- Code repository: https://github.com/Rainboy12/msp-sentinel
- Deployed URL: TODO (deploy the dashboard publicly before submitting;
  the app runs with `npm install && npm run dev` on port 3000)
- Demo video: TODO (upload demo-video.mp4 to YouTube as Public, paste link)
- Architecture diagram: architecture.png in the repo
- High Level Design doc: docs/HLD.md in the repo

## IMPORTANT: repo visibility conflict
The task brief says a public repo. The official rules say the repo MUST be
private and shared with [email protected] and
[email protected]. Before submitting, decide:
option A (follow the rules): make the repo private and share it with both
addresses, then submit the private URL; option B (follow the brief): keep it
public and risk the screening flag "repository inaccessible". Recommended: A.

## Eligibility blocker (read before submitting)
The rules require the entrant to be employed by, or authorized to act on
behalf of, an organization registered with the AWS Partner Network (APN) that
has signed the APN Terms and Conditions. Registration asks for the corporate
email on the APN domain, the AWS Partner organization name, country of
residence, and optionally the AWS SPMS ID. An individual with no APN
organization does not meet this requirement. Do not submit until this is
resolved (APN registration, or an authorized APN partner organization
sponsoring the entry with rainboy as its Representative).

## Browser checklist (all need a live browser; none done yet)
1. Devpost registration: https://aws-agentic-msp.devpost.com/
   Click "Join Hackathon", sign up or log in with Devpost, provide corporate
   email on the APN domain + AWS Partner organization name + country.
2. AWS credits ($200): complete the AWS Promo Credit request form
   (Smartsheet link on the Devpost page, "Click here to apply" under
   "Claim Your Credits"). Fields: company name, team member names and
   emails, last 4 digits of the AWS Account ID. Credits arrive by email
   about one week after applying; they expire 31 Dec 2026 11:59pm PT.
   One set per AWS Account ID, first come first served, only for registered
   participants with a valid submission idea.
3. Join the Discord community via the link on the Devpost page
   (announcements in #aws-msp-announcements, help in #hackathon-help).
4. Upload demo-video.mp4 to YouTube as Public; paste the link in the form.
5. Deploy the app publicly; paste the deployed URL in the form.
6. Submit on Devpost ("Enter a Submission") before 11 Dec 2026 12:00 PT
   (12 Dec 2026 03:00 WIB). Fields: track, AWS AI service, text
   description, deployed URL, repo URL, demo video URL, architecture
   diagram, HLD doc.
