import { describe, expect, it, vi } from "vitest";
import { LiteLlmProvider } from "@/src/server/llm/litellm-provider";
import type { SelectedDigestItems } from "@/src/server/digest/types";

const selectedItems: SelectedDigestItems = {
  articles: [
    {
      kind: "article",
      id: "a1",
      title: "AI article",
      url: "https://example.com/article",
      source: "hn",
      publishedAt: "2026-05-16T00:00:00Z",
      score: 10,
    },
  ],
  repositories: [],
};

describe("LiteLlmProvider", () => {
  it("calls OpenAI-compatible chat completions endpoint", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  title: "AI Daily Digest",
                  date: "2026-05-16",
                  articles: [
                    {
                      title: "AI article",
                      url: "https://example.com/article",
                      source: "hn",
                      summary: "摘要",
                      whyItMatters: "值得关注",
                    },
                  ],
                  repositories: [],
                }),
              },
            },
          ],
          usage: {
            prompt_tokens: 321,
            completion_tokens: 123,
            total_tokens: 444,
          },
        }),
        { status: 200 },
      ),
    );
    const provider = new LiteLlmProvider({
      apiKey: "key",
      baseUrl: "https://llm.example.com/v1/",
      model: "qwen-plus",
      fetchImpl,
    });

    const summary = await provider.summarizeDailyDigest(selectedItems);

    expect(summary.title).toBe("AI Daily Digest");
    expect(summary.usage).toEqual({
      inputTokens: 321,
      outputTokens: 123,
      totalTokens: 444,
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://llm.example.com/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer key",
          "Content-Type": "application/json",
        }),
      }),
    );
    const body = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body));
    expect(body.model).toBe("qwen-plus");
  });

  it("throws when provider returns invalid JSON content", async () => {
    const provider = new LiteLlmProvider({
      apiKey: "key",
      baseUrl: "https://llm.example.com/v1",
      model: "model",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "not json" } }],
          }),
          { status: 200 },
        ),
    });

    await expect(provider.summarizeDailyDigest(selectedItems)).rejects.toThrow(
      "LiteLLM returned invalid digest JSON",
    );
  });
});
