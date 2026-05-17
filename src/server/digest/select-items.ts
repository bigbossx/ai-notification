import type { SelectedDigestItems } from "@/src/server/digest/types";
import type {
  ArticleCandidate,
  RepositoryCandidate,
} from "@/src/server/sources/types";

type SelectDigestItemsInput = {
  articles: ArticleCandidate[];
  repositories: RepositoryCandidate[];
};

function byScoreDesc<T extends { score: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.score - a.score);
}

export function selectDigestItems(
  input: SelectDigestItemsInput,
): SelectedDigestItems {
  return {
    articles: byScoreDesc(input.articles).slice(0, 3),
    repositories: byScoreDesc(input.repositories).slice(0, 3),
  };
}
