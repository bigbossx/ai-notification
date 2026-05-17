import { describe, expect, it } from "vitest";
import { getHackerNewsArticles } from "@/src/server/sources/hacker-news";
import type { FetchJson } from "@/src/server/utils/http";

describe("getHackerNewsArticles", () => {
  it("normalizes Hacker News hits and skips incomplete hits", async () => {
    const calls: string[] = [];
    const fakeFetchJson: FetchJson = async (url) => {
      calls.push(url);
      return {
        hits: [
          {
            objectID: "1",
            title: "New LLM paper",
            url: "https://example.com/llm",
            created_at: "2026-05-16T00:00:00Z",
            points: 42,
          },
          {
            objectID: "2",
            title: null,
            url: "https://example.com/missing-title",
            created_at: "2026-05-16T00:00:00Z",
            points: 1,
          },
        ],
      };
    };

    const articles = await getHackerNewsArticles({
      fetchJson: fakeFetchJson,
      now: new Date("2026-05-16T00:00:00Z"),
    });

    expect(calls[0]).toContain("https://hn.algolia.com/api/v1/search_by_date");
    expect(calls[0]).toContain("numericFilters=");
    expect(articles).toEqual([
      {
        kind: "article",
        id: "1",
        title: "New LLM paper",
        url: "https://example.com/llm",
        source: "hn",
        publishedAt: "2026-05-16T00:00:00Z",
        score: 42,
      },
    ]);
  });
});
