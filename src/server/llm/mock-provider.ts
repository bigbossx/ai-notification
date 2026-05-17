import type { SelectedDigestItems } from "@/src/server/digest/types";
import type { DailyDigestSummary, LlmProvider } from "@/src/server/llm/types";

export class MockProvider implements LlmProvider {
  async summarizeDailyDigest(
    items: SelectedDigestItems,
  ): Promise<DailyDigestSummary> {
    const date = new Date().toISOString().slice(0, 10);

    return {
      title: `AI Daily Digest - ${date}`,
      date,
      articles: items.articles.map((article) => ({
        title: article.title,
        url: article.url,
        source: article.source,
        summary: `Mock summary for ${article.title}.`,
        whyItMatters: "This item is useful for tracking recent AI discussions.",
      })),
      repositories: items.repositories.map((repository) => ({
        title: repository.fullName,
        url: repository.url,
        source: "github",
        summary: repository.description || `Mock summary for ${repository.fullName}.`,
        whyItMatters: "This repository may reveal practical AI implementation patterns.",
        howItWorks:
          "Inspect the README, source layout, dependencies, and examples to understand the implementation approach.",
      })),
    };
  }
}
