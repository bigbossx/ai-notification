import type { Env } from "@/src/server/config/env";
import { AnthropicProvider } from "@/src/server/llm/anthropic-provider";
import type { LlmProvider } from "@/src/server/llm/types";
import { MockProvider } from "@/src/server/llm/mock-provider";

export function createProvider(env: Env): LlmProvider {
  if (env.llmProvider === "mock") {
    return new MockProvider();
  }

  return new AnthropicProvider({
    apiKey: env.anthropicApiKey,
    model: env.anthropicModel,
  });
}
