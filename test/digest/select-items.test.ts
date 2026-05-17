import { describe, expect, it } from "vitest";
import { selectDigestItems } from "@/src/server/digest/select-items";
import type {
  ArticleCandidate,
  RepositoryCandidate,
} from "@/src/server/sources/types";

describe("selectDigestItems", () => {
  it("selects top articles and repositories by score", () => {
    const articles: ArticleCandidate[] = [
      {
        kind: "article",
        id: "a1",
        title: "A1",
        url: "https://a1.com",
        source: "hn",
        publishedAt: "2026-05-16T00:00:00.000Z",
        score: 1,
      },
      {
        kind: "article",
        id: "a2",
        title: "A2",
        url: "https://a2.com",
        source: "devto",
        publishedAt: "2026-05-16T00:00:00.000Z",
        score: 10,
      },
      {
        kind: "article",
        id: "a3",
        title: "A3",
        url: "https://a3.com",
        source: "hn",
        publishedAt: "2026-05-16T00:00:00.000Z",
        score: 5,
      },
      {
        kind: "article",
        id: "a4",
        title: "A4",
        url: "https://a4.com",
        source: "devto",
        publishedAt: "2026-05-16T00:00:00.000Z",
        score: 3,
      },
    ];

    const repositories: RepositoryCandidate[] = [
      {
        kind: "repository",
        id: "r1",
        name: "r1",
        fullName: "org/r1",
        url: "https://github.com/org/r1",
        description: "one",
        stars: 1,
        forks: 1,
        language: "TypeScript",
        updatedAt: "2026-05-16T00:00:00.000Z",
        score: 1,
      },
      {
        kind: "repository",
        id: "r2",
        name: "r2",
        fullName: "org/r2",
        url: "https://github.com/org/r2",
        description: "two",
        stars: 99,
        forks: 10,
        language: "Python",
        updatedAt: "2026-05-16T00:00:00.000Z",
        score: 99,
      },
    ];

    const result = selectDigestItems({ articles, repositories });

    expect(result.articles.map((item) => item.id)).toEqual(["a2", "a3", "a4"]);
    expect(result.repositories.map((item) => item.id)).toEqual(["r2", "r1"]);
    expect(articles.map((item) => item.id)).toEqual(["a1", "a2", "a3", "a4"]);
  });
});
