import { describe, expect, it } from "vitest";
import { runDailyDigest } from "@/src/server/digest/run-daily-digest";
import type { LlmProvider } from "@/src/server/llm/types";
import type { Notifier } from "@/src/server/notifications/types";
import type {
  ArticleCandidate,
  RepositoryCandidate,
} from "@/src/server/sources/types";

const article: ArticleCandidate = {
  kind: "article",
  id: "a1",
  title: "AI article",
  url: "https://example.com/article",
  source: "hn",
  publishedAt: "2026-05-16T00:00:00Z",
  score: 10,
};

const repository: RepositoryCandidate = {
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
};

function createLlmProvider(): LlmProvider {
  return {
    async summarizeDailyDigest(items) {
      return {
        title: "AI Daily Digest",
        date: "2026-05-16",
        articles: items.articles.map((item) => ({
          title: item.title,
          url: item.url,
          source: item.source,
          summary: "Article summary",
          whyItMatters: "Article matters",
        })),
        repositories: items.repositories.map((item) => ({
          title: item.fullName,
          url: item.url,
          source: "github",
          summary: item.description,
          whyItMatters: "Repository matters",
          howItWorks: "Repository works with code examples",
        })),
      };
    },
  };
}

function createNotifier(sent: string[]): Notifier {
  return {
    async send(message) {
      sent.push(message.subject);
      return {
        channel: "email",
        status: "sent",
        id: "email-id",
      };
    },
  };
}

describe("runDailyDigest", () => {
  it("sends one email notification on the happy path", async () => {
    const sent: string[] = [];

    const result = await runDailyDigest({
      articleCollectors: [async () => [article]],
      repositoryCollectors: [async () => [repository]],
      llmProvider: createLlmProvider(),
      notifiers: [createNotifier(sent)],
    });

    expect(result.ok).toBe(true);
    expect(result.selectedArticles).toBe(1);
    expect(result.selectedRepositories).toBe(1);
    expect(result.notifications).toEqual([
      { channel: "email", status: "sent", id: "email-id" },
    ]);
    expect(sent).toEqual(["AI Daily Digest - 2026-05-16"]);
  });

  it("continues when one article source fails but enough content remains", async () => {
    const sent: string[] = [];

    const result = await runDailyDigest({
      articleCollectors: [
        async () => {
          throw new Error("HN failed");
        },
        async () => [article],
      ],
      repositoryCollectors: [async () => [repository]],
      llmProvider: createLlmProvider(),
      notifiers: [createNotifier(sent)],
    });

    expect(result.ok).toBe(true);
    expect(result.errors[0]).toMatchObject({
      stage: "sources",
      message: "HN failed",
    });
    expect(sent).toHaveLength(1);
  });

  it("does not send email when too little content is available", async () => {
    const sent: string[] = [];

    const result = await runDailyDigest({
      articleCollectors: [async () => [article]],
      repositoryCollectors: [async () => []],
      llmProvider: createLlmProvider(),
      notifiers: [createNotifier(sent)],
    });

    expect(result.ok).toBe(false);
    expect(result.notifications).toEqual([]);
    expect(result.errors[0]).toMatchObject({
      stage: "sources",
      message: expect.stringContaining("Not enough content"),
    });
    expect(sent).toEqual([]);
  });
});
