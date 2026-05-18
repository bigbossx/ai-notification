import type { SelectedDigestItems } from "@/src/server/digest/types";
import { parseDigestSummaryJson } from "@/src/server/llm/json";
import type { DailyDigestSummary, LlmProvider } from "@/src/server/llm/types";

type LiteLlmProviderInput = {
  apiKey: string;
  baseUrl: string;
  model: string;
  fetchImpl?: typeof fetch;
};

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
};

export class LiteLlmProvider implements LlmProvider {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;

  constructor({ apiKey, baseUrl, model, fetchImpl = fetch }: LiteLlmProviderInput) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
    this.fetchImpl = fetchImpl;
  }

  async summarizeDailyDigest(
    items: SelectedDigestItems,
  ): Promise<DailyDigestSummary> {
    const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You write concise Chinese AI learning digests for a frontend engineer. Return only valid JSON.",
          },
          {
            role: "user",
            content: buildPrompt(items),
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(
        `LiteLLM request failed: ${response.status} ${response.statusText}`,
      );
    }

    const data = (await response.json()) as ChatCompletionResponse;
    const text = data.choices?.[0]?.message?.content?.trim();

    if (!text) {
      throw new Error("LiteLLM returned empty digest content");
    }

    return {
      ...parseDigestSummaryJson(text, "LiteLLM"),
      usage: {
        inputTokens: data.usage?.prompt_tokens,
        outputTokens: data.usage?.completion_tokens,
        totalTokens: data.usage?.total_tokens,
      },
    };
  }
}

function buildPrompt(items: SelectedDigestItems): string {
  return `请基于下面的 AI 内容生成一份日报摘要。

要求：
- 返回 JSON，不要 Markdown。
- JSON 字段必须是 title, date, articles, repositories。
- articles/repositories 每个 item 必须包含 title, url, source, summary, whyItMatters。
- repository item 尽量额外包含 howItWorks。
- summary, whyItMatters, howItWorks 使用中文，简洁但有学习价值。

输入：
${JSON.stringify(items, null, 2)}`;
}
