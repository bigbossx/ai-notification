import type {
  ArticleCandidate,
  RepositoryCandidate,
} from "@/src/server/sources/types";

export type SelectedDigestItems = {
  articles: ArticleCandidate[];
  repositories: RepositoryCandidate[];
};
