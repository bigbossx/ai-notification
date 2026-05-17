import { z } from "zod";

const optionalNonEmptyString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

const envSchema = z
  .object({
    ANTHROPIC_API_KEY: optionalNonEmptyString,
    RESEND_API_KEY: z.string().min(1),
    DIGEST_EMAIL_FROM: z.string().min(1),
    DIGEST_EMAIL_TO: z.string().email(),
    CRON_SECRET: z.string().min(1),
    GITHUB_TOKEN: optionalNonEmptyString,
    LLM_PROVIDER: z.enum(["anthropic", "litellm", "mock"]).default("anthropic"),
    ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-4-20250514"),
    LLM_API_KEY: optionalNonEmptyString,
    LLM_BASE_URL: optionalNonEmptyString,
    LLM_MODEL: optionalNonEmptyString,
    DIGEST_DRY_RUN: z.enum(["true", "false"]).default("false"),
  })
  .superRefine((env, ctx) => {
    if (env.LLM_PROVIDER === "anthropic" && !env.ANTHROPIC_API_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ANTHROPIC_API_KEY"],
        message: "ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic",
      });
    }

    if (env.LLM_PROVIDER === "litellm") {
      for (const key of ["LLM_API_KEY", "LLM_BASE_URL", "LLM_MODEL"] as const) {
        if (!env[key]) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [key],
            message: `${key} is required when LLM_PROVIDER=litellm`,
          });
        }
      }
    }
  });

export type Env = {
  anthropicApiKey?: string;
  resendApiKey: string;
  cronSecret: string;
  githubToken?: string;
  llmProvider: "anthropic" | "litellm" | "mock";
  anthropicModel: string;
  litellm?: {
    apiKey: string;
    baseUrl: string;
    model: string;
  };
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
    litellm:
      result.data.LLM_API_KEY && result.data.LLM_BASE_URL && result.data.LLM_MODEL
        ? {
            apiKey: result.data.LLM_API_KEY,
            baseUrl: result.data.LLM_BASE_URL,
            model: result.data.LLM_MODEL,
          }
        : undefined,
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
