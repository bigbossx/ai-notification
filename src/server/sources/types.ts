export type ArticleCandidate = {
  kind: "article";
  id: string;
  title: string;
  url: string;
  source: "hn" | "devto";
  publishedAt: string;
  score: number;
};

export type RepositoryCandidate = {
  kind: "repository";
  id: string;
  name: string;
  fullName: string;
  url: string;
  description: string;
  stars: number;
  forks: number;
  language?: string;
  updatedAt: string;
  score: number;
};
