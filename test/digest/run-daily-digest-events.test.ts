import { describe, expect, it } from "vitest";
import { runDailyDigest } from "@/src/server/digest/run-daily-digest";
import type { LlmProvider } from "@/src/server/llm/types";
import type { Notifier } from "@/src/server/notifications/types";
import { InMemoryRunStore } from "@/src/server/runs/in-memory-run-store";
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
  publishedAt: "2026-05-17T00:00:00Z",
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
  updatedAt: "2026-05-17T00:00:00Z",
  score: 120,
};

const llmProvider: LlmProvider = {
  async summarizeDailyDigest(items) {
    return {
      title: "AI Daily Digest",
      date: "2026-05-17",
      articles: items.articles.map((item) => ({
        title: item.title,
        url: item.url,
        source: item.source,
        summary: "summary",
        whyItMatters: "matters",
      })),
      repositories: items.repositories.map((item) => ({
        title: item.fullName,
        url: item.url,
        source: "github",
        summary: item.description,
        whyItMatters: "matters",
        howItWorks: "works",
      })),
      usage: {
        inputTokens: 100,
        outputTokens: 80,
        totalTokens: 180,
      },
    };
  },
};

const notifier: Notifier = {
  async send() {
    return {
      channel: "email",
      status: "sent",
      id: "email-id",
    };
  },
};

describe("runDailyDigest events", () => {
  it("records workflow events and marks run success", async () => {
    const runStore = new InMemoryRunStore();
    await runStore.createRun({
      runId: "run_1",
      runKey: "manual",
      trigger: "manual",
      createdAt: "2026-05-17T01:00:00.000Z",
      message: "Accepted",
    });

    const result = await runDailyDigest({
      runId: "run_1",
      runStore,
      articleCollectors: [async () => [article]],
      repositoryCollectors: [async () => [repository]],
      llmProvider,
      notifiers: [notifier],
    });
    const stored = await runStore.getRun("run_1");

    expect(result.ok).toBe(true);
    expect(stored?.run.status).toBe("success");
    expect(stored?.run.summary).toEqual({
      selectedArticles: 1,
      selectedRepositories: 1,
      notificationStatus: "sent",
      digest: {
        title: "AI Daily Digest",
        date: "2026-05-17",
        articles: [
          {
            title: "AI article",
            url: "https://example.com/article",
            source: "hn",
            summary: "summary",
            whyItMatters: "matters",
          },
        ],
        repositories: [
          {
            title: "acme/agent",
            url: "https://github.com/acme/agent",
            source: "github",
            summary: "AI agent framework",
            whyItMatters: "matters",
            howItWorks: "works",
          },
        ],
        usage: {
          inputTokens: 100,
          outputTokens: 80,
          totalTokens: 180,
        },
      },
      llmUsage: {
        inputTokens: 100,
        outputTokens: 80,
        totalTokens: 180,
      },
    });
    expect(stored?.events.map((event) => event.type)).toEqual(
      expect.arrayContaining([
        "run.started",
        "source.started",
        "source.succeeded",
        "llm.started",
        "llm.succeeded",
        "render.started",
        "render.succeeded",
        "notify.started",
        "notify.succeeded",
        "run.succeeded",
      ]),
    );
  });

  it("records structured source errors and partial success", async () => {
    const runStore = new InMemoryRunStore();
    await runStore.createRun({
      runId: "run_1",
      runKey: "manual",
      trigger: "manual",
      createdAt: "2026-05-17T01:00:00.000Z",
      message: "Accepted",
    });

    const result = await runDailyDigest({
      runId: "run_1",
      runStore,
      articleCollectors: [
        async () => {
          throw new Error("HN failed");
        },
        async () => [article],
      ],
      repositoryCollectors: [async () => [repository]],
      llmProvider,
      notifiers: [notifier],
    });
    const stored = await runStore.getRun("run_1");

    expect(result.ok).toBe(true);
    expect(result.errors[0]).toMatchObject({
      stage: "sources",
      message: "HN failed",
    });
    expect(stored?.run.status).toBe("partial_success");
    expect(stored?.events.some((event) => event.type === "source.failed")).toBe(
      true,
    );
  });
});
