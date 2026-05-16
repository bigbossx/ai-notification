# AI Daily Digest MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first deployable MVP of a reusable TypeScript AI daily digest that runs on Vercel Cron and sends a learning-focused email through Resend.

**Architecture:** Use a thin Next.js App Router cron route and keep all business logic under `src/server`. All secrets and user-specific settings flow through `src/server/config`, so another user can fork the repository, fill their own Vercel environment variables, and deploy their own AI notification service.

**Tech Stack:** Next.js App Router, TypeScript, Vitest, Zod, Resend, Anthropic SDK, Vercel Cron.

---

## File Structure

Create this project structure:

```txt
app/api/cron/daily-digest/route.ts
src/server/config/env.ts
src/server/digest/types.ts
src/server/digest/select-items.ts
src/server/digest/run-daily-digest.ts
src/server/sources/types.ts
src/server/sources/github.ts
src/server/sources/hacker-news.ts
src/server/sources/dev-to.ts
src/server/llm/types.ts
src/server/llm/anthropic-provider.ts
src/server/llm/mock-provider.ts
src/server/llm/create-provider.ts
src/server/notifications/types.ts
src/server/notifications/resend-email-notifier.ts
src/server/notifications/unsupported-notifier.ts
src/server/templates/daily-digest-email.ts
src/server/utils/date.ts
src/server/utils/http.ts
test/**/*.test.ts
.env.example
README.md
vercel.json
```

Responsibilities:

- `app/api/cron/daily-digest/route.ts`: authorize the cron call and invoke the workflow.
- `src/server/config/env.ts`: the only module that reads `process.env`.
- `src/server/sources/*`: fetch and normalize external source data.
- `src/server/digest/*`: select items and orchestrate the daily workflow.
- `src/server/llm/*`: summarize selected content using a pluggable provider.
- `src/server/notifications/*`: send rendered digest through pluggable channels.
- `src/server/templates/*`: render text and HTML email content.

---

## Task 1: Project Foundation

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `vitest.config.ts`
- Create: `app/api/cron/daily-digest/route.ts`
- Create: `vercel.json`
- Modify: `.gitignore`

- [ ] **Step 1: Create the Next.js TypeScript project files**

Create `package.json`:

```json
{
  "name": "ai-notification",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@anthropic-ai/sdk": "^0.39.0",
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "resend": "^4.0.0",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "^5.7.0",
    "vitest": "^2.1.0"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "es2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

Create `next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
```

- [ ] **Step 2: Add a temporary cron route**

Create `app/api/cron/daily-digest/route.ts`:

```ts
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: "daily digest route is ready",
  });
}
```

- [ ] **Step 3: Add Vercel Cron config**

Create `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/daily-digest",
      "schedule": "0 1 * * *"
    }
  ]
}
```

- [ ] **Step 4: Update `.gitignore`**

Ensure `.gitignore` contains:

```txt
.DS_Store
node_modules
.next
out
dist
coverage
.env
.env.local
.env.*.local
```

- [ ] **Step 5: Install dependencies**

Run:

```bash
npm install
```

Expected: `package-lock.json` is created and dependencies install successfully.

- [ ] **Step 6: Verify foundation**

Run:

```bash
npm run test
npm run build
```

Expected: tests pass with no test files or zero failures, and Next.js build succeeds.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.ts vitest.config.ts app/api/cron/daily-digest/route.ts vercel.json .gitignore
git commit -m "chore: scaffold nextjs project"
```

---

## Task 2: Centralized Config

**Files:**
- Create: `src/server/config/env.ts`
- Create: `.env.example`
- Create: `test/config/env.test.ts`

- [ ] **Step 1: Write config tests**

Create `test/config/env.test.ts`:

```ts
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
    expect(env.githubToken).toBeUndefined();
    expect(env.email.to).toBe("me@example.com");
  });

  it("rejects missing required values", () => {
    expect(() => parseEnv({})).toThrow("Invalid environment configuration");
  });
});
```

- [ ] **Step 2: Run failing test**

Run:

```bash
npm run test -- test/config/env.test.ts
```

Expected: FAIL because `src/server/config/env.ts` does not exist yet.

- [ ] **Step 3: Implement config parser**

Create `src/server/config/env.ts`:

```ts
import { z } from "zod";

const envSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  DIGEST_EMAIL_FROM: z.string().min(1),
  DIGEST_EMAIL_TO: z.string().email(),
  CRON_SECRET: z.string().min(1),
  GITHUB_TOKEN: z.string().min(1).optional(),
  LLM_PROVIDER: z.enum(["anthropic", "mock"]).default("anthropic"),
});

export type Env = {
  anthropicApiKey: string;
  resendApiKey: string;
  cronSecret: string;
  githubToken?: string;
  llmProvider: "anthropic" | "mock";
  email: {
    from: string;
    to: string;
  };
};

export function parseEnv(rawEnv: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(rawEnv);

  if (!result.success) {
    throw new Error(
      `Invalid environment configuration: ${result.error.issues
        .map((issue) => issue.path.join("."))
        .join(", ")}`,
    );
  }

  return {
    anthropicApiKey: result.data.ANTHROPIC_API_KEY,
    resendApiKey: result.data.RESEND_API_KEY,
    cronSecret: result.data.CRON_SECRET,
    githubToken: result.data.GITHUB_TOKEN,
    llmProvider: result.data.LLM_PROVIDER,
    email: {
      from: result.data.DIGEST_EMAIL_FROM,
      to: result.data.DIGEST_EMAIL_TO,
    },
  };
}

export const env = parseEnv(process.env);
```

- [ ] **Step 4: Add `.env.example`**

Create `.env.example`:

```txt
ANTHROPIC_API_KEY=
RESEND_API_KEY=
DIGEST_EMAIL_FROM="AI Digest <digest@example.com>"
DIGEST_EMAIL_TO="your-email@example.com"
CRON_SECRET="replace-with-a-long-random-secret"
GITHUB_TOKEN=
LLM_PROVIDER=anthropic
```

- [ ] **Step 5: Verify config**

Run:

```bash
npm run test -- test/config/env.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/server/config/env.ts test/config/env.test.ts .env.example
git commit -m "feat: add centralized environment config"
```

---

## Task 3: Shared Types and Item Selection

**Files:**
- Create: `src/server/sources/types.ts`
- Create: `src/server/digest/types.ts`
- Create: `src/server/digest/select-items.ts`
- Create: `test/digest/select-items.test.ts`

- [ ] **Step 1: Write item selection tests**

Create `test/digest/select-items.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { selectDigestItems } from "@/src/server/digest/select-items";
import type { ArticleCandidate, RepositoryCandidate } from "@/src/server/sources/types";

describe("selectDigestItems", () => {
  it("selects top articles and repositories by score", () => {
    const articles: ArticleCandidate[] = [
      { kind: "article", id: "a1", title: "A1", url: "https://a1.com", source: "hn", publishedAt: "2026-05-16T00:00:00.000Z", score: 1 },
      { kind: "article", id: "a2", title: "A2", url: "https://a2.com", source: "devto", publishedAt: "2026-05-16T00:00:00.000Z", score: 10 },
      { kind: "article", id: "a3", title: "A3", url: "https://a3.com", source: "hn", publishedAt: "2026-05-16T00:00:00.000Z", score: 5 },
      { kind: "article", id: "a4", title: "A4", url: "https://a4.com", source: "devto", publishedAt: "2026-05-16T00:00:00.000Z", score: 3 },
    ];

    const repositories: RepositoryCandidate[] = [
      { kind: "repository", id: "r1", name: "r1", fullName: "org/r1", url: "https://github.com/org/r1", description: "one", stars: 1, forks: 1, language: "TypeScript", updatedAt: "2026-05-16T00:00:00.000Z", score: 1 },
      { kind: "repository", id: "r2", name: "r2", fullName: "org/r2", url: "https://github.com/org/r2", description: "two", stars: 99, forks: 10, language: "Python", updatedAt: "2026-05-16T00:00:00.000Z", score: 99 },
    ];

    const result = selectDigestItems({ articles, repositories });

    expect(result.articles.map((item) => item.id)).toEqual(["a2", "a3", "a4"]);
    expect(result.repositories.map((item) => item.id)).toEqual(["r2", "r1"]);
  });
});
```

- [ ] **Step 2: Run failing test**

Run:

```bash
npm run test -- test/digest/select-items.test.ts
```

Expected: FAIL because the types and selector do not exist yet.

- [ ] **Step 3: Add shared source types**

Create `src/server/sources/types.ts`:

```ts
export type ArticleCandidate = {
  kind: "article";
  id: string;
  title: string;
  url: string;
  source: "hn" | "devto";
  publishedAt: string;
  score: number;
};

export type RepositoryCandidate = {
  kind: "repository";
  id: string;
  name: string;
  fullName: string;
  url: string;
  description: string;
  stars: number;
  forks: number;
  language?: string;
  updatedAt: string;
  score: number;
};
```

- [ ] **Step 4: Add digest types and selection**

Create `src/server/digest/types.ts`:

```ts
import type { ArticleCandidate, RepositoryCandidate } from "@/src/server/sources/types";

export type SelectedDigestItems = {
  articles: ArticleCandidate[];
  repositories: RepositoryCandidate[];
};
```

Create `src/server/digest/select-items.ts`:

```ts
import type { SelectedDigestItems } from "@/src/server/digest/types";
import type { ArticleCandidate, RepositoryCandidate } from "@/src/server/sources/types";

type SelectDigestItemsInput = {
  articles: ArticleCandidate[];
  repositories: RepositoryCandidate[];
};

function byScoreDesc<T extends { score: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.score - a.score);
}

export function selectDigestItems(input: SelectDigestItemsInput): SelectedDigestItems {
  return {
    articles: byScoreDesc(input.articles).slice(0, 3),
    repositories: byScoreDesc(input.repositories).slice(0, 3),
  };
}
```

- [ ] **Step 5: Verify selector**

Run:

```bash
npm run test -- test/digest/select-items.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/server/sources/types.ts src/server/digest/types.ts src/server/digest/select-items.ts test/digest/select-items.test.ts
git commit -m "feat: add digest item selection"
```

---

## Task 4: Source Collectors

**Files:**
- Create: `src/server/utils/http.ts`
- Create: `src/server/utils/date.ts`
- Create: `src/server/sources/github.ts`
- Create: `src/server/sources/hacker-news.ts`
- Create: `src/server/sources/dev-to.ts`
- Create: `test/sources/*.test.ts`

- [ ] **Step 1: Add tiny HTTP and date utilities**

Create `src/server/utils/http.ts`:

```ts
export type FetchJson = <T>(url: string, init?: RequestInit) => Promise<T>;

export const fetchJson: FetchJson = async <T>(url: string, init?: RequestInit) => {
  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
};
```

Create `src/server/utils/date.ts`:

```ts
export function daysAgoIso(days: number, now = new Date()): string {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}
```

- [ ] **Step 2: Implement collectors with injected fetch**

Implement:

- `getGithubRepositories({ fetchJson, githubToken })`
- `getHackerNewsArticles({ fetchJson })`
- `getDevToArticles({ fetchJson })`

Each collector should:

- Build its source URL internally.
- Normalize raw API responses into `ArticleCandidate[]` or `RepositoryCandidate[]`.
- Assign a numeric `score`.
- Return an empty array when the source returns no items.
- Throw only for real request failures.

- [ ] **Step 3: Add collector tests**

Each test should pass fixture JSON through an injected fake `fetchJson` and assert normalized output. Do not call live APIs in tests.

Run:

```bash
npm run test -- test/sources
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/server/utils src/server/sources test/sources
git commit -m "feat: add ai content source collectors"
```

---

## Task 5: LLM Providers

**Files:**
- Create: `src/server/llm/types.ts`
- Create: `src/server/llm/mock-provider.ts`
- Create: `src/server/llm/anthropic-provider.ts`
- Create: `src/server/llm/create-provider.ts`
- Create: `test/llm/mock-provider.test.ts`

- [ ] **Step 1: Define provider interface**

Create `src/server/llm/types.ts`:

```ts
import type { SelectedDigestItems } from "@/src/server/digest/types";

export type DigestSummaryItem = {
  title: string;
  url: string;
  source: string;
  summary: string;
  whyItMatters: string;
  howItWorks?: string;
};

export type DailyDigestSummary = {
  title: string;
  date: string;
  articles: DigestSummaryItem[];
  repositories: DigestSummaryItem[];
};

export interface LlmProvider {
  summarizeDailyDigest(items: SelectedDigestItems): Promise<DailyDigestSummary>;
}
```

- [ ] **Step 2: Implement and test `MockProvider`**

`MockProvider` should produce deterministic summaries from selected items. This keeps local tests and dry runs useful without spending LLM tokens.

Run:

```bash
npm run test -- test/llm/mock-provider.test.ts
```

Expected: PASS.

- [ ] **Step 3: Implement `AnthropicProvider`**

`AnthropicProvider` should:

- Accept `apiKey`.
- Build one concise prompt from selected items.
- Ask Claude for JSON.
- Parse JSON into `DailyDigestSummary`.
- Throw a clear error if the model returns invalid JSON.

- [ ] **Step 4: Implement provider factory**

`create-provider.ts` should return `MockProvider` when `LLM_PROVIDER=mock`, otherwise `AnthropicProvider`.

- [ ] **Step 5: Commit**

```bash
git add src/server/llm test/llm
git commit -m "feat: add llm summarization providers"
```

---

## Task 6: Email Template and Notifiers

**Files:**
- Create: `src/server/templates/daily-digest-email.ts`
- Create: `src/server/notifications/types.ts`
- Create: `src/server/notifications/resend-email-notifier.ts`
- Create: `src/server/notifications/unsupported-notifier.ts`
- Create: `test/templates/daily-digest-email.test.ts`
- Create: `test/notifications/unsupported-notifier.test.ts`

- [ ] **Step 1: Render HTML and text email**

`renderDailyDigestEmail(summary)` should return:

```ts
{
  subject: string;
  html: string;
  text: string;
}
```

The subject format should be:

```txt
AI Daily Digest - YYYY-MM-DD
```

- [ ] **Step 2: Add template tests**

Test that the rendered email includes:

- Digest title.
- Article titles and links.
- Repository titles and links.
- `Why it matters`.
- Plain text fallback.

- [ ] **Step 3: Add notifier interface**

Create a `Notifier` interface with:

```ts
send(message: NotificationMessage): Promise<NotificationResult>;
```

- [ ] **Step 4: Implement Resend and unsupported notifiers**

`ResendEmailNotifier` sends real email through Resend.

`UnsupportedNotifier` returns:

```ts
{ channel: "slack", status: "unsupported" }
```

or:

```ts
{ channel: "wechat", status: "unsupported" }
```

- [ ] **Step 5: Verify**

Run:

```bash
npm run test -- test/templates test/notifications
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/server/templates src/server/notifications test/templates test/notifications
git commit -m "feat: add email rendering and notifiers"
```

---

## Task 7: Daily Digest Workflow

**Files:**
- Create: `src/server/digest/run-daily-digest.ts`
- Create: `test/digest/run-daily-digest.test.ts`

- [ ] **Step 1: Write workflow tests**

Tests should cover:

- Happy path sends one email notification.
- One article source failure still allows a digest when enough content remains.
- Too little content returns a failed result and does not send email.

- [ ] **Step 2: Implement workflow**

`runDailyDigest` should accept dependencies:

```ts
{
  articleCollectors: Array<() => Promise<ArticleCandidate[]>>;
  repositoryCollectors: Array<() => Promise<RepositoryCandidate[]>>;
  llmProvider: LlmProvider;
  notifiers: Notifier[];
}
```

It should return:

```ts
{
  ok: boolean;
  selectedArticles: number;
  selectedRepositories: number;
  notifications: NotificationResult[];
  errors: string[];
}
```

- [ ] **Step 3: Verify workflow**

Run:

```bash
npm run test -- test/digest/run-daily-digest.test.ts
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/server/digest/run-daily-digest.ts test/digest/run-daily-digest.test.ts
git commit -m "feat: add daily digest workflow"
```

---

## Task 8: Cron Route Integration

**Files:**
- Modify: `app/api/cron/daily-digest/route.ts`
- Create: `test/api/daily-digest-route.test.ts`

- [ ] **Step 1: Add cron authorization**

The route should require:

```txt
Authorization: Bearer <CRON_SECRET>
```

Return `401` when the header is missing or invalid.

- [ ] **Step 2: Wire production dependencies**

The route should build:

- Source collectors.
- LLM provider from config.
- `ResendEmailNotifier`.

Then call `runDailyDigest`.

- [ ] **Step 3: Add route tests**

Test unauthorized and authorized behavior with dependency injection if needed. Avoid live API calls.

- [ ] **Step 4: Verify**

Run:

```bash
npm run test -- test/api/daily-digest-route.test.ts
npm run build
```

Expected: PASS and build succeeds.

- [ ] **Step 5: Commit**

```bash
git add app/api/cron/daily-digest/route.ts test/api/daily-digest-route.test.ts
git commit -m "feat: wire daily digest cron route"
```

---

## Task 9: Deployment Documentation

**Files:**
- Create or modify: `README.md`

- [ ] **Step 1: Document fork-and-deploy flow**

README should explain:

- Fork the repo.
- Create Resend API key.
- Create Anthropic API key.
- Optionally create GitHub token.
- Import project into Vercel.
- Configure environment variables from `.env.example`.
- Deploy.
- Manually test cron route with `Authorization: Bearer <CRON_SECRET>`.

- [ ] **Step 2: Document MVP limitations**

README should state:

- Vercel Hobby Cron may run with delay.
- Slack and WeChat are architecture placeholders only.
- No database or history in MVP.

- [ ] **Step 3: Verify docs and project**

Run:

```bash
npm run test
npm run build
```

Expected: PASS and build succeeds.

- [ ] **Step 4: Commit**

```bash
git add README.md .env.example
git commit -m "docs: add deployment guide"
```

---

## Task 10: MVP Final Verification

**Files:**
- Modify only if verification finds a real issue.

- [ ] **Step 1: Run full local checks**

Run:

```bash
npm run test
npm run build
git status --short
```

Expected:

- Tests pass.
- Build succeeds.
- Working tree is clean.

- [ ] **Step 2: Run a local dry run**

Set local `.env.local` with:

```txt
LLM_PROVIDER=mock
ANTHROPIC_API_KEY=local-placeholder
RESEND_API_KEY=local-placeholder
DIGEST_EMAIL_FROM="AI Digest <digest@example.com>"
DIGEST_EMAIL_TO="your-email@example.com"
CRON_SECRET="local-secret"
```

Start dev server:

```bash
npm run dev
```

Call:

```bash
curl -H "Authorization: Bearer local-secret" http://localhost:3000/api/cron/daily-digest
```

Expected: route returns JSON describing the digest run. For local no-send behavior, use mock or injected notifier if the implementation supports it.

- [ ] **Step 3: Commit any verification fixes**

If fixes were needed:

```bash
git add <changed-files>
git commit -m "fix: stabilize mvp verification"
```

If no fixes were needed, do not create an empty commit.

---

## Self-Review

- Spec coverage: The plan covers Next.js/Vercel Cron, centralized config, source collectors, Claude/mock LLM providers, Resend email, Slack/WeChat placeholders, email templates, tests, `.env.example`, and fork-and-deploy documentation.
- Placeholder scan: The plan intentionally uses Slack/WeChat placeholder notifiers because that is an approved MVP requirement. No unresolved product requirements remain.
- Type consistency: The planned core types are `ArticleCandidate`, `RepositoryCandidate`, `SelectedDigestItems`, `DailyDigestSummary`, `LlmProvider`, `Notifier`, `NotificationMessage`, and `NotificationResult`.
