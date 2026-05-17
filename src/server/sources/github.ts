import type { RepositoryCandidate } from "@/src/server/sources/types";
import { daysAgoIso } from "@/src/server/utils/date";
import type { FetchJson } from "@/src/server/utils/http";

type GithubSearchResponse = {
  items?: Array<{
    id: number;
    name: string;
    full_name: string;
    html_url: string;
    description: string | null;
    stargazers_count: number;
    forks_count: number;
    language: string | null;
    updated_at: string;
  }>;
};

type GetGithubRepositoriesInput = {
  fetchJson: FetchJson;
  githubToken?: string;
  now?: Date;
};

export async function getGithubRepositories({
  fetchJson,
  githubToken,
  now,
}: GetGithubRepositoriesInput): Promise<RepositoryCandidate[]> {
  const pushedAfter = daysAgoIso(14, now).slice(0, 10);
  const query = [
    "topic:ai",
    "topic:artificial-intelligence",
    "topic:machine-learning",
    `pushed:>${pushedAfter}`,
  ].join(" ");
  const params = new URLSearchParams({
    q: query,
    sort: "stars",
    order: "desc",
    per_page: "10",
  });
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (githubToken) {
    headers.Authorization = `Bearer ${githubToken}`;
  }

  const response = await fetchJson<GithubSearchResponse>(
    `https://api.github.com/search/repositories?${params.toString()}`,
    { headers },
  );

  return (response.items ?? []).map((item) => ({
    kind: "repository",
    id: String(item.id),
    name: item.name,
    fullName: item.full_name,
    url: item.html_url,
    description: item.description ?? "",
    stars: item.stargazers_count,
    forks: item.forks_count,
    language: item.language ?? undefined,
    updatedAt: item.updated_at,
    score: item.stargazers_count + item.forks_count * 2,
  }));
}
