export type FetchJson = <T>(url: string, init?: RequestInit) => Promise<T>;

export const fetchJson: FetchJson = async <T>(
  url: string,
  init?: RequestInit,
) => {
  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
};
