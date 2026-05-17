import type { ArticleCandidate } from "@/src/server/sources/types";
import { daysAgoIso } from "@/src/server/utils/date";
import type { FetchJson } from "@/src/server/utils/http";

type HackerNewsResponse = {
  hits?: Array<{
    objectID: string;
    title: string | null;
    url: string | null;
    created_at: string;
    points: number | null;
  }>;
};

type GetHackerNewsArticlesInput = {
  fetchJson: FetchJson;
  now?: Date;
};

export async function getHackerNewsArticles({
  fetchJson,
  now,
}: GetHackerNewsArticlesInput): Promise<ArticleCandidate[]> {
  const createdAfter = Math.floor(new Date(daysAgoIso(7, now)).getTime() / 1000);
  const params = new URLSearchParams({
    query: "AI OR artificial intelligence OR LLM",
    tags: "story",
    numericFilters: `created_at_i>${createdAfter}`,
  });
  const response = await fetchJson<HackerNewsResponse>(
    `https://hn.algolia.com/api/v1/search_by_date?${params.toString()}`,
  );

  return (response.hits ?? [])
    .filter((hit) => hit.title && hit.url)
    .map((hit) => ({
      kind: "article",
      id: hit.objectID,
      title: hit.title as string,
      url: hit.url as string,
      source: "hn",
      publishedAt: hit.created_at,
      score: hit.points ?? 0,
    }));
}
