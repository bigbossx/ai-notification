import type { SelectedDigestItems } from "@/src/server/digest/types";

export type DigestSummaryItem = {
  title: string;
  url: string;
  source: string;
  summary: string;
  whyItMatters: string;
  howItWorks?: string;
};

export type DailyDigestSummary = {
  title: string;
  date: string;
  articles: DigestSummaryItem[];
  repositories: DigestSummaryItem[];
};

export interface LlmProvider {
  summarizeDailyDigest(
    items: SelectedDigestItems,
  ): Promise<DailyDigestSummary>;
}
