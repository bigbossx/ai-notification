import type { DailyDigestSummary } from "@/src/server/llm/types";

export function parseDigestSummaryJson(text: string, providerName: string): DailyDigestSummary {
  const normalized = stripJsonFence(text);

  try {
    return JSON.parse(normalized) as DailyDigestSummary;
  } catch {
    throw new Error(`${providerName} returned invalid digest JSON`);
  }
}

function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);

  return match ? match[1].trim() : trimmed;
}
