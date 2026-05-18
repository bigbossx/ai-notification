import type { SelectedDigestItems } from "@/src/server/digest/types";

export type DigestSummaryItem = {
  title: string;
  url: string;
  source: string;
  summary: string;
  whyItMatters: string;
  howItWorks?: string;
};

export type LlmUsage = {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
};

export type DailyDigestSummary = {
  title: string;
  date: string;
  articles: DigestSummaryItem[];
  repositories: DigestSummaryItem[];
  usage?: LlmUsage;
};

export interface LlmProvider {
  summarizeDailyDigest(
    items: SelectedDigestItems,
  ): Promise<DailyDigestSummary>;
}
