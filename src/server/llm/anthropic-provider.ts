import Anthropic from "@anthropic-ai/sdk";
import type { SelectedDigestItems } from "@/src/server/digest/types";
import { parseDigestSummaryJson } from "@/src/server/llm/json";
import type { DailyDigestSummary, LlmProvider } from "@/src/server/llm/types";

type AnthropicProviderInput = {
  apiKey: string;
  model: string;
};

export class AnthropicProvider implements LlmProvider {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor({ apiKey, model }: AnthropicProviderInput) {
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }

  async summarizeDailyDigest(
    items: SelectedDigestItems,
  ): Promise<DailyDigestSummary> {
    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: 2400,
      temperature: 0.3,
      system:
        "You write concise Chinese AI learning digests for a frontend engineer. Return only valid JSON.",
      messages: [
        {
          role: "user",
          content: buildPrompt(items),
        },
      ],
    });
    const text = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return {
      ...parseDigestSummaryJson(text, "Anthropic"),
      usage: {
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
        totalTokens: message.usage.input_tokens + message.usage.output_tokens,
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
