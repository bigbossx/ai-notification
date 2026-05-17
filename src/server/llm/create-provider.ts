import type { Env } from "@/src/server/config/env";
import { AnthropicProvider } from "@/src/server/llm/anthropic-provider";
import { LiteLlmProvider } from "@/src/server/llm/litellm-provider";
import type { LlmProvider } from "@/src/server/llm/types";
import { MockProvider } from "@/src/server/llm/mock-provider";

export function createProvider(env: Env): LlmProvider {
  if (env.llmProvider === "mock") {
    return new MockProvider();
  }

  if (env.llmProvider === "litellm") {
    if (!env.litellm) {
      throw new Error("LiteLLM configuration is missing");
    }

    return new LiteLlmProvider(env.litellm);
  }

  if (!env.anthropicApiKey) {
    throw new Error("Anthropic API key is missing");
  }

  return new AnthropicProvider({
    apiKey: env.anthropicApiKey,
    model: env.anthropicModel,
  });
}
