import { describe, expect, it } from "vitest";
import { parseEnv } from "@/src/server/config/env";

describe("parseEnv", () => {
  it("returns typed config with defaults", () => {
    const env = parseEnv({
      ANTHROPIC_API_KEY: "anthropic-key",
      RESEND_API_KEY: "resend-key",
      DIGEST_EMAIL_FROM: "AI Digest <digest@example.com>",
      DIGEST_EMAIL_TO: "me@example.com",
      CRON_SECRET: "secret",
    });

    expect(env.llmProvider).toBe("anthropic");
    expect(env.anthropicModel).toBe("claude-sonnet-4-20250514");
    expect(env.dryRun).toBe(false);
    expect(env.githubToken).toBeUndefined();
    expect(env.email.provider).toBe("resend");
    expect(env.email.to).toBe("me@example.com");
  });

  it("accepts SMTP email provider without Resend key", () => {
    const env = parseEnv({
      ANTHROPIC_API_KEY: "anthropic-key",
      EMAIL_PROVIDER: "smtp",
      DIGEST_EMAIL_FROM: "AI Digest <me@gmail.com>",
      DIGEST_EMAIL_TO: "me@example.com",
      CRON_SECRET: "secret",
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "465",
      SMTP_SECURE: "true",
      SMTP_USER: "me@gmail.com",
      SMTP_PASS: "app-password",
    });

    expect(env.resendApiKey).toBeUndefined();
    expect(env.email.provider).toBe("smtp");
    expect(env.smtp).toEqual({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: "me@gmail.com",
      pass: "app-password",
    });
  });

  it("requires SMTP settings when email provider is smtp", () => {
    expect(() =>
      parseEnv({
        ANTHROPIC_API_KEY: "anthropic-key",
        EMAIL_PROVIDER: "smtp",
        DIGEST_EMAIL_FROM: "AI Digest <me@gmail.com>",
        DIGEST_EMAIL_TO: "me@example.com",
        CRON_SECRET: "secret",
      }),
    ).toThrow("Invalid environment configuration");
  });

  it("accepts LiteLLM-compatible configuration without Anthropic key", () => {
    const env = parseEnv({
      RESEND_API_KEY: "resend-key",
      DIGEST_EMAIL_FROM: "AI Digest <digest@example.com>",
      DIGEST_EMAIL_TO: "me@example.com",
      CRON_SECRET: "secret",
      LLM_PROVIDER: "litellm",
      LLM_API_KEY: "llm-key",
      LLM_BASE_URL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
      LLM_MODEL: "qwen-plus",
    });

    expect(env.anthropicApiKey).toBeUndefined();
    expect(env.llmProvider).toBe("litellm");
    expect(env.litellm).toEqual({
      apiKey: "llm-key",
      baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
      model: "qwen-plus",
    });
  });

  it("requires LiteLLM settings when provider is litellm", () => {
    expect(() =>
      parseEnv({
        RESEND_API_KEY: "resend-key",
        DIGEST_EMAIL_FROM: "AI Digest <digest@example.com>",
        DIGEST_EMAIL_TO: "me@example.com",
        CRON_SECRET: "secret",
        LLM_PROVIDER: "litellm",
      }),
    ).toThrow("Invalid environment configuration");
  });

  it("accepts optional GitHub token and mock provider", () => {
    const env = parseEnv({
      ANTHROPIC_API_KEY: "anthropic-key",
      RESEND_API_KEY: "resend-key",
      DIGEST_EMAIL_FROM: "AI Digest <digest@example.com>",
      DIGEST_EMAIL_TO: "me@example.com",
      CRON_SECRET: "secret",
      GITHUB_TOKEN: "github-token",
      LLM_PROVIDER: "mock",
      DIGEST_DRY_RUN: "true",
    });

    expect(env.llmProvider).toBe("mock");
    expect(env.githubToken).toBe("github-token");
    expect(env.dryRun).toBe(true);
  });

  it("treats an empty GitHub token as undefined", () => {
    const env = parseEnv({
      ANTHROPIC_API_KEY: "anthropic-key",
      RESEND_API_KEY: "resend-key",
      DIGEST_EMAIL_FROM: "AI Digest <digest@example.com>",
      DIGEST_EMAIL_TO: "me@example.com",
      CRON_SECRET: "secret",
      GITHUB_TOKEN: "",
    });

    expect(env.githubToken).toBeUndefined();
  });

  it("rejects missing required values", () => {
    expect(() => parseEnv({})).toThrow("Invalid environment configuration");
  });
});
