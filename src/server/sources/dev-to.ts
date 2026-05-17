import type { ArticleCandidate } from "@/src/server/sources/types";
import type { FetchJson } from "@/src/server/utils/http";

type DevToArticle = {
  id: number;
  title: string;
  url: string;
  published_at: string;
  positive_reactions_count: number;
  comments_count: number;
};

type GetDevToArticlesInput = {
  fetchJson: FetchJson;
};

export async function getDevToArticles({
  fetchJson,
}: GetDevToArticlesInput): Promise<ArticleCandidate[]> {
  const params = new URLSearchParams({
    tag: "ai",
    top: "7",
    per_page: "10",
  });
  const articles = await fetchJson<DevToArticle[]>(
    `https://dev.to/api/articles?${params.toString()}`,
  );

  return articles.map((article) => ({
    kind: "article",
    id: String(article.id),
    title: article.title,
    url: article.url,
    source: "devto",
    publishedAt: article.published_at,
    score: article.positive_reactions_count + article.comments_count * 2,
  }));
}
