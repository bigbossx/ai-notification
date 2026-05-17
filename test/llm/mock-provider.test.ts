import { describe, expect, it } from "vitest";
import { MockProvider } from "@/src/server/llm/mock-provider";
import type { SelectedDigestItems } from "@/src/server/digest/types";

describe("MockProvider", () => {
  it("creates deterministic digest summaries from selected items", async () => {
    const provider = new MockProvider();
    const items: SelectedDigestItems = {
      articles: [
        {
          kind: "article",
          id: "a1",
          title: "AI article",
          url: "https://example.com/article",
          source: "hn",
          publishedAt: "2026-05-16T00:00:00Z",
          score: 10,
        },
      ],
      repositories: [
        {
          kind: "repository",
          id: "r1",
          name: "agent",
          fullName: "acme/agent",
          url: "https://github.com/acme/agent",
          description: "AI agent framework",
          stars: 100,
          forks: 10,
          language: "TypeScript",
          updatedAt: "2026-05-16T00:00:00Z",
          score: 120,
        },
      ],
    };

    const summary = await provider.summarizeDailyDigest(items);

    expect(summary.articles[0]).toMatchObject({
      title: "AI article",
      url: "https://example.com/article",
      source: "hn",
    });
    expect(summary.repositories[0]).toMatchObject({
      title: "acme/agent",
      source: "github",
      howItWorks: expect.any(String),
    });
  });
});
