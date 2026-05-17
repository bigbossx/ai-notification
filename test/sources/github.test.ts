import { describe, expect, it } from "vitest";
import { getGithubRepositories } from "@/src/server/sources/github";
import type { FetchJson } from "@/src/server/utils/http";

describe("getGithubRepositories", () => {
  it("normalizes GitHub search results", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fakeFetchJson: FetchJson = async (url, init) => {
      calls.push({ url, init });
      return {
        items: [
          {
            id: 123,
            name: "agent",
            full_name: "acme/agent",
            html_url: "https://github.com/acme/agent",
            description: "AI agent framework",
            stargazers_count: 100,
            forks_count: 10,
            language: "TypeScript",
            updated_at: "2026-05-16T00:00:00Z",
          },
        ],
      };
    };

    const repositories = await getGithubRepositories({
      fetchJson: fakeFetchJson,
      githubToken: "token",
      now: new Date("2026-05-16T00:00:00Z"),
    });

    expect(calls[0]?.url).toContain("https://api.github.com/search/repositories");
    expect(calls[0]?.url).toContain("pushed%3A%3E2026-05-02");
    expect(calls[0]?.init?.headers).toMatchObject({
      Authorization: "Bearer token",
    });
    expect(repositories).toEqual([
      {
        kind: "repository",
        id: "123",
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
    ]);
  });
});
