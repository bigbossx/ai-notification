import { describe, expect, it } from "vitest";
import { getDevToArticles } from "@/src/server/sources/dev-to";
import type { FetchJson } from "@/src/server/utils/http";

describe("getDevToArticles", () => {
  it("normalizes DEV.to articles", async () => {
    const calls: string[] = [];
    const fakeFetchJson: FetchJson = async (url) => {
      calls.push(url);
      return [
        {
          id: 7,
          title: "Build with AI",
          url: "https://dev.to/acme/build-with-ai",
          published_at: "2026-05-16T00:00:00Z",
          positive_reactions_count: 9,
          comments_count: 3,
        },
      ];
    };

    const articles = await getDevToArticles({ fetchJson: fakeFetchJson });

    expect(calls[0]).toBe("https://dev.to/api/articles?tag=ai&top=7&per_page=10");
    expect(articles).toEqual([
      {
        kind: "article",
        id: "7",
        title: "Build with AI",
        url: "https://dev.to/acme/build-with-ai",
        source: "devto",
        publishedAt: "2026-05-16T00:00:00Z",
        score: 15,
      },
    ]);
  });
});
