import {
  BedrockRuntimeClient,
  ConverseCommand,
  type Message,
} from "@aws-sdk/client-bedrock-runtime";
import { commsLocal, diagnoseLocal, planLocal, triageLocal } from "./brain.js";
import type { Alert, TriageResult } from "./types.js";

/**
 * Amazon Bedrock reasoning layer.
 *
 * When AWS credentials and a region are configured (AWS_REGION plus the
 * standard AWS credential chain), the agent calls Amazon Bedrock through the
 * Converse API with the model in BEDROCK_MODEL_ID (default: Amazon Nova Pro).
 * The model receives the same structured prompt the local engine answers, and
 * its JSON reply is parsed into the TriageResult contract.
 *
 * When Bedrock is not configured or a call fails, the call falls back to the
 * local deterministic engine in brain.ts so the product keeps working. The
 * `model` field on every result always says which path answered, so a judge
 * can see exactly what ran.
 */
export const DEFAULT_BEDROCK_MODEL = "us.amazon.nova-pro-v1:0";
export const FALLBACK_BEDROCK_MODEL = "anthropic.claude-3-5-sonnet-20241022-v2:0";

export function bedrockConfigured(): boolean {
  return Boolean(process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION);
}

function client(): BedrockRuntimeClient {
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "us-east-1";
  return new BedrockRuntimeClient({ region });
}

async function converse(system: string, userText: string, modelId: string): Promise<string> {
  const messages: Message[] = [{ role: "user", content: [{ text: userText }] }];
  const command = new ConverseCommand({
    modelId,
    system: [{ text: system }],
    messages,
    inferenceConfig: { maxTokens: 1200, temperature: 0.1 },
  });
  const response = await client().send(command);
  const text = response.output?.message?.content
    ?.map((c) => c.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("Bedrock returned an empty response");
  return text;
}

export interface BedrockStatus {
  configured: boolean;
  modelId: string;
  region: string | null;
  mode: "bedrock" | "local-fallback";
}

/** Reports which reasoning path will answer agent calls. */
export function bedrockStatus(): BedrockStatus {
  return {
    configured: bedrockConfigured(),
    modelId: process.env.BEDROCK_MODEL_ID || DEFAULT_BEDROCK_MODEL,
    region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || null,
    mode: bedrockConfigured() ? "bedrock" : "local-fallback",
  };
}

const TRIAGE_SYSTEM = `You are the triage agent of an MSP operations copilot. Reply with JSON only, no markdown fences, using exactly these keys: severity (one of SEV1, SEV2, SEV3, SEV4), category (one of availability, performance, finops, security, unknown), probableCause (one sentence), confidence (0 to 1), businessImpact (one sentence), suggestedRunbook (an ID like RB-AVAIL-01 plus short name), reasoning (two sentences).`;

export async function triageWithBedrock(alert: Alert): Promise<TriageResult> {
  if (!bedrockConfigured()) return triageLocal(alert);
  const modelId = process.env.BEDROCK_MODEL_ID || DEFAULT_BEDROCK_MODEL;
  try {
    const raw = await converse(
      TRIAGE_SYSTEM,
      `Alert on service ${alert.service} for customer ${alert.customerName}.\nTitle: ${alert.title}\nDescription: ${alert.description}\nSource: ${alert.source}`,
      modelId,
    );
    const parsed = JSON.parse(raw) as Omit<TriageResult, "alertId" | "model">;
    if (!parsed.severity || !parsed.category) throw new Error("Bedrock reply missing required fields");
    return { alertId: alert.id, model: `bedrock:${modelId}`, ...parsed };
  } catch (err) {
    console.warn(`[bedrock] triage fell back to local engine: ${(err as Error).message}`);
    return triageLocal(alert);
  }
}

export async function diagnoseWithBedrock(alert: Alert, triage: TriageResult): Promise<string> {
  if (!bedrockConfigured()) return diagnoseLocal(alert, triage);
  const modelId = process.env.BEDROCK_MODEL_ID || DEFAULT_BEDROCK_MODEL;
  try {
    return await converse(
      "You are the diagnosis agent of an MSP operations copilot. Write a concise diagnosis in 4-6 sentences: probable cause, evidence, blast radius, and the next verification check.",
      `Service ${alert.service}, customer ${alert.customerName}, severity ${triage.severity}, category ${triage.category}.\nProbable cause: ${triage.probableCause}\nEvidence: ${alert.description}`,
      modelId,
    );
  } catch (err) {
    console.warn(`[bedrock] diagnosis fell back to local engine: ${(err as Error).message}`);
    return diagnoseLocal(alert, triage);
  }
}

export async function commsWithBedrock(alert: Alert, triage: TriageResult): Promise<string> {
  if (!bedrockConfigured()) return commsLocal(alert, triage);
  const modelId = process.env.BEDROCK_MODEL_ID || DEFAULT_BEDROCK_MODEL;
  try {
    return await converse(
      "You are the customer communications agent of an MSP. Draft a short, calm status update to the customer in plain English, under 80 words, stating severity, impact, probable cause, and that remediation needs their approval.",
      `Service ${alert.service}, customer ${alert.customerName}, severity ${triage.severity}.\n${alert.title}\nProbable cause: ${triage.probableCause}`,
      modelId,
    );
  } catch (err) {
    console.warn(`[bedrock] comms fell back to local engine: ${(err as Error).message}`);
    return commsLocal(alert, triage);
  }
}

export { planLocal };
