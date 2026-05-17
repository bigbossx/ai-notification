import { z } from "zod";

const optionalNonEmptyString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

const envSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  DIGEST_EMAIL_FROM: z.string().min(1),
  DIGEST_EMAIL_TO: z.string().email(),
  CRON_SECRET: z.string().min(1),
  GITHUB_TOKEN: optionalNonEmptyString,
  LLM_PROVIDER: z.enum(["anthropic", "mock"]).default("anthropic"),
  ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-4-20250514"),
  DIGEST_DRY_RUN: z.enum(["true", "false"]).default("false"),
});

export type Env = {
  anthropicApiKey: string;
  resendApiKey: string;
  cronSecret: string;
  githubToken?: string;
  llmProvider: "anthropic" | "mock";
  anthropicModel: string;
  dryRun: boolean;
  email: {
    from: string;
    to: string;
  };
};

export function parseEnv(rawEnv: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(rawEnv);

  if (!result.success) {
    const missingOrInvalidKeys = result.error.issues
      .map((issue) => issue.path.join("."))
      .join(", ");

    throw new Error(
      `Invalid environment configuration: ${missingOrInvalidKeys}`,
    );
  }

  return {
    anthropicApiKey: result.data.ANTHROPIC_API_KEY,
    resendApiKey: result.data.RESEND_API_KEY,
    cronSecret: result.data.CRON_SECRET,
    githubToken: result.data.GITHUB_TOKEN,
    llmProvider: result.data.LLM_PROVIDER,
    anthropicModel: result.data.ANTHROPIC_MODEL,
    dryRun: result.data.DIGEST_DRY_RUN === "true",
    email: {
      from: result.data.DIGEST_EMAIL_FROM,
      to: result.data.DIGEST_EMAIL_TO,
    },
  };
}

export function getEnv(): Env {
  return parseEnv(process.env);
}
