# AI 日报 MVP 实施计划

> **给执行 agent 的要求：** 实施本计划时，优先使用 `superpowers:executing-plans` 按任务顺序推进。每个任务完成后运行对应验证命令，并使用清晰的 conventional commit，例如 `chore:`、`feat:`、`fix:`、`docs:`。

**目标：** 实现第一版可部署的 AI 日报 MVP：每天由 Vercel Cron 触发，聚合 AI 文章和 GitHub 项目，用 Claude 生成学习导向摘要，并通过 Resend 发送邮件。

**架构：** 使用 Next.js App Router 提供一个轻量 cron route，业务逻辑集中在 `src/server`。所有 API key、邮件 token、cron secret、收件人等用户私有配置都必须通过 `src/server/config` 统一读取和校验，方便其他人 fork 后只配置自己的环境变量即可部署。

**技术栈：** Next.js App Router、TypeScript、Vitest、Zod、Resend、Anthropic SDK、Vercel Cron。

---

## 文件结构

MVP 需要逐步创建这些文件：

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

职责边界：

- `app/api/cron/daily-digest/route.ts`：校验 cron 请求并调用 workflow。
- `src/server/config/env.ts`：唯一允许读取 `process.env` 的模块。
- `src/server/sources/*`：负责请求外部数据源并规范化数据。
- `src/server/digest/*`：负责 item selection 和每日任务编排。
- `src/server/llm/*`：负责 LLM provider 抽象和摘要生成。
- `src/server/notifications/*`：负责通知渠道抽象和邮件发送。
- `src/server/templates/*`：负责生成 HTML 和 plain text 邮件内容。

---

## Task 1: 项目基础骨架

**目标：** 创建 Next.js + TypeScript + Vitest 项目骨架，并配置 Vercel Cron route。

**文件：**

- 新建：`package.json`
- 新建：`tsconfig.json`
- 新建：`next.config.ts`
- 新建：`vitest.config.ts`
- 新建：`app/api/cron/daily-digest/route.ts`
- 新建：`vercel.json`
- 修改：`.gitignore`

### 步骤

1. 创建 `package.json`，包含这些 scripts：

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

依赖选择：

- dependencies：`next`、`react`、`react-dom`、`zod`、`resend`、`@anthropic-ai/sdk`
- devDependencies：`typescript`、`vitest`、`@types/node`、`@types/react`、`@types/react-dom`

2. 创建严格模式 `tsconfig.json`，配置 `@/*` 指向仓库根目录。

3. 创建 `next.config.ts` 和 `vitest.config.ts`。

4. 创建临时 route：

```ts
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: "daily digest route is ready",
  });
}
```

5. 创建 `vercel.json`：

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

6. 确保 `.gitignore` 至少包含：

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

7. 安装依赖：

```bash
npm install
```

8. 验证：

```bash
npm run test
npm run build
```

9. 提交：

```bash
git add package.json package-lock.json tsconfig.json next.config.ts vitest.config.ts app/api/cron/daily-digest/route.ts vercel.json .gitignore
git commit -m "chore: scaffold nextjs project"
```

---

## Task 2: 集中配置层

**目标：** 所有 secrets 和用户私有配置都集中在 `src/server/config/env.ts`，并提供 `.env.example`。

**文件：**

- 新建：`src/server/config/env.ts`
- 新建：`.env.example`
- 新建：`test/config/env.test.ts`

### 步骤

1. 先写 `parseEnv` 测试，覆盖：

- 必填配置齐全时返回类型化 config。
- `LLM_PROVIDER` 默认是 `anthropic`。
- `GITHUB_TOKEN` 可选。
- 缺少必填配置时抛出 `Invalid environment configuration`。

2. 实现 `src/server/config/env.ts`：

- 使用 `zod` 定义 env schema。
- 导出 `parseEnv(rawEnv)`。
- 导出 `env = parseEnv(process.env)`。
- 只在这个文件中读取 `process.env`。

MVP 环境变量：

```txt
ANTHROPIC_API_KEY
RESEND_API_KEY
DIGEST_EMAIL_FROM
DIGEST_EMAIL_TO
CRON_SECRET
GITHUB_TOKEN
LLM_PROVIDER
```

3. 创建 `.env.example`：

```txt
ANTHROPIC_API_KEY=
RESEND_API_KEY=
DIGEST_EMAIL_FROM="AI Digest <digest@example.com>"
DIGEST_EMAIL_TO="your-email@example.com"
CRON_SECRET="replace-with-a-long-random-secret"
GITHUB_TOKEN=
LLM_PROVIDER=anthropic
```

4. 验证：

```bash
npm run test -- test/config/env.test.ts
```

5. 提交：

```bash
git add src/server/config/env.ts test/config/env.test.ts .env.example
git commit -m "feat: add centralized environment config"
```

---

## Task 3: 共享类型和内容选择

**目标：** 定义文章、GitHub 项目和 digest selection 的核心类型，并实现简单明确的排序选择逻辑。

**文件：**

- 新建：`src/server/sources/types.ts`
- 新建：`src/server/digest/types.ts`
- 新建：`src/server/digest/select-items.ts`
- 新建：`test/digest/select-items.test.ts`

### 步骤

1. 定义 `ArticleCandidate`：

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
```

2. 定义 `RepositoryCandidate`：

```ts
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

3. 定义 `SelectedDigestItems`：

```ts
export type SelectedDigestItems = {
  articles: ArticleCandidate[];
  repositories: RepositoryCandidate[];
};
```

4. 实现 `selectDigestItems(input)`：

- articles 按 `score` 降序取前 3。
- repositories 按 `score` 降序取前 3。
- 不修改输入数组。

5. 验证：

```bash
npm run test -- test/digest/select-items.test.ts
```

6. 提交：

```bash
git add src/server/sources/types.ts src/server/digest/types.ts src/server/digest/select-items.ts test/digest/select-items.test.ts
git commit -m "feat: add digest item selection"
```

---

## Task 4: 数据源 collectors

**目标：** 实现 GitHub、Hacker News、DEV.to 三个 source collectors，并用注入的 fetch client 做测试。

**文件：**

- 新建：`src/server/utils/http.ts`
- 新建：`src/server/utils/date.ts`
- 新建：`src/server/sources/github.ts`
- 新建：`src/server/sources/hacker-news.ts`
- 新建：`src/server/sources/dev-to.ts`
- 新建：`test/sources/*.test.ts`

### 步骤

1. 创建 `fetchJson`：

```ts
export type FetchJson = <T>(url: string, init?: RequestInit) => Promise<T>;
```

实现要求：

- `response.ok === false` 时抛出包含 status 的错误。
- 返回 typed JSON。

2. 创建 `daysAgoIso(days, now)`，用于构造最近时间窗口。

3. 实现 `getGithubRepositories({ fetchJson, githubToken })`：

- 使用 GitHub Search API。
- 查询 AI 相关 repository。
- 可选传入 `Authorization: Bearer <GITHUB_TOKEN>`。
- 规范化为 `RepositoryCandidate[]`。

4. 实现 `getHackerNewsArticles({ fetchJson })`：

- 使用 Hacker News Algolia API。
- 查询 AI 相关文章。
- 规范化为 `ArticleCandidate[]`。

5. 实现 `getDevToArticles({ fetchJson })`：

- 使用 DEV.to API。
- 查询 AI tag 文章。
- 规范化为 `ArticleCandidate[]`。

6. 测试要求：

- 每个 collector 都使用 fake `fetchJson` 和 fixture 数据。
- 不访问真实网络。
- 校验 URL、headers、规范化结果和 score。

7. 验证：

```bash
npm run test -- test/sources
```

8. 提交：

```bash
git add src/server/utils src/server/sources test/sources
git commit -m "feat: add ai content source collectors"
```

---

## Task 5: LLM providers

**目标：** 抽象 LLM provider，默认支持 Claude，并提供 mock provider 用于测试和本地 dry run。

**文件：**

- 新建：`src/server/llm/types.ts`
- 新建：`src/server/llm/mock-provider.ts`
- 新建：`src/server/llm/anthropic-provider.ts`
- 新建：`src/server/llm/create-provider.ts`
- 新建：`test/llm/mock-provider.test.ts`

### 步骤

1. 定义 `DigestSummaryItem`、`DailyDigestSummary`、`LlmProvider`。

2. 实现 `MockProvider`：

- 根据 selected items 返回确定性摘要。
- 不访问网络。
- 适合测试和本地 dry run。

3. 实现 `AnthropicProvider`：

- 接收 `apiKey`。
- 将 selected items 组织成一个简洁 prompt。
- 要求 Claude 返回 JSON。
- 解析 JSON 为 `DailyDigestSummary`。
- 模型返回非法 JSON 时抛出清晰错误。

4. 实现 `createProvider(env)`：

- `LLM_PROVIDER=mock` 返回 `MockProvider`。
- `LLM_PROVIDER=anthropic` 返回 `AnthropicProvider`。

5. 验证：

```bash
npm run test -- test/llm
```

6. 提交：

```bash
git add src/server/llm test/llm
git commit -m "feat: add llm summarization providers"
```

---

## Task 6: 邮件模板和通知渠道

**目标：** 生成 HTML/plain text 邮件，并实现 Resend email notifier 与 Slack/WeChat unsupported notifier。

**文件：**

- 新建：`src/server/templates/daily-digest-email.ts`
- 新建：`src/server/notifications/types.ts`
- 新建：`src/server/notifications/resend-email-notifier.ts`
- 新建：`src/server/notifications/unsupported-notifier.ts`
- 新建：`test/templates/daily-digest-email.test.ts`
- 新建：`test/notifications/unsupported-notifier.test.ts`

### 步骤

1. 实现 `renderDailyDigestEmail(summary)`，返回：

```ts
{
  subject: string;
  html: string;
  text: string;
}
```

Subject 格式：

```txt
AI Daily Digest - YYYY-MM-DD
```

2. 模板内容要包含：

- digest title。
- article titles 和 links。
- repository titles 和 links。
- `Why it matters`。
- plain text fallback。

3. 定义 `Notifier` interface：

```ts
send(message: NotificationMessage): Promise<NotificationResult>;
```

4. 实现 `ResendEmailNotifier`：

- 使用 `resend` SDK。
- 从 config 传入 `apiKey`、`from`、`to`。

5. 实现 `UnsupportedNotifier`：

- `channel` 可为 `slack` 或 `wechat`。
- 返回 `status: "unsupported"`。

6. 验证：

```bash
npm run test -- test/templates test/notifications
```

7. 提交：

```bash
git add src/server/templates src/server/notifications test/templates test/notifications
git commit -m "feat: add email rendering and notifiers"
```

---

## Task 7: 每日 digest workflow

**目标：** 将 collectors、selector、LLM provider、email renderer、notifiers 串成完整 workflow。

**文件：**

- 新建：`src/server/digest/run-daily-digest.ts`
- 新建：`test/digest/run-daily-digest.test.ts`

### 步骤

1. `runDailyDigest` 接收依赖注入：

```ts
{
  articleCollectors: Array<() => Promise<ArticleCandidate[]>>;
  repositoryCollectors: Array<() => Promise<RepositoryCandidate[]>>;
  llmProvider: LlmProvider;
  notifiers: Notifier[];
}
```

2. 返回结构：

```ts
{
  ok: boolean;
  selectedArticles: number;
  selectedRepositories: number;
  notifications: NotificationResult[];
  errors: string[];
}
```

3. 行为要求：

- Happy path：发送一封邮件通知。
- 某一个 article source 失败时，只要剩余内容足够，继续生成日报。
- 内容太少时返回失败，不发送低质量邮件。
- config 错误不在 workflow 内吞掉。

4. 验证：

```bash
npm run test -- test/digest/run-daily-digest.test.ts
```

5. 提交：

```bash
git add src/server/digest/run-daily-digest.ts test/digest/run-daily-digest.test.ts
git commit -m "feat: add daily digest workflow"
```

---

## Task 8: Cron route 集成

**目标：** 用真实依赖替换临时 route，让 Vercel Cron 可以触发完整日报流程。

**文件：**

- 修改：`app/api/cron/daily-digest/route.ts`
- 新建：`test/api/daily-digest-route.test.ts`

### 步骤

1. 添加 cron 鉴权：

```txt
Authorization: Bearer <CRON_SECRET>
```

Header 缺失或错误时返回 `401`。

2. 组装生产依赖：

- GitHub collector。
- Hacker News collector。
- DEV.to collector。
- LLM provider from config。
- `ResendEmailNotifier`。

3. 调用 `runDailyDigest` 并返回 JSON 结果。

4. 测试要求：

- unauthorized 返回 `401`。
- authorized 会调用 workflow。
- 不访问真实 API。

5. 验证：

```bash
npm run test -- test/api/daily-digest-route.test.ts
npm run build
```

6. 提交：

```bash
git add app/api/cron/daily-digest/route.ts test/api/daily-digest-route.test.ts
git commit -m "feat: wire daily digest cron route"
```

---

## Task 9: 部署文档

**目标：** 写清楚别人 fork 后如何配置自己的 key 并部署到 Vercel。

**文件：**

- 新建或修改：`README.md`

### 步骤

1. README 需要覆盖 fork-and-deploy 流程：

- Fork repo。
- 创建 Resend API key。
- 创建 Anthropic API key。
- 可选创建 GitHub token。
- 在 Vercel 导入项目。
- 根据 `.env.example` 配置 Vercel Environment Variables。
- Deploy。
- 用 `Authorization: Bearer <CRON_SECRET>` 手动测试 cron route。

2. README 需要说明 MVP 限制：

- Vercel Hobby Cron 可能延迟。
- Slack 和 WeChat 只是架构预留。
- MVP 不包含数据库和历史日报。

3. 验证：

```bash
npm run test
npm run build
```

4. 提交：

```bash
git add README.md .env.example
git commit -m "docs: add deployment guide"
```

---

## Task 10: MVP 最终验证

**目标：** 完整跑通本地检查，确认工作区干净，项目达到可部署状态。

**文件：**

- 只在发现真实问题时修改对应文件。

### 步骤

1. 运行完整检查：

```bash
npm run test
npm run build
git status --short
```

期望：

- Tests pass。
- Build succeeds。
- Working tree clean。

2. 本地 dry run：

创建本地 `.env.local`，使用 mock LLM：

```txt
LLM_PROVIDER=mock
ANTHROPIC_API_KEY=local-placeholder
RESEND_API_KEY=local-placeholder
DIGEST_EMAIL_FROM="AI Digest <digest@example.com>"
DIGEST_EMAIL_TO="your-email@example.com"
CRON_SECRET="local-secret"
```

启动：

```bash
npm run dev
```

调用：

```bash
curl -H "Authorization: Bearer local-secret" http://localhost:3000/api/cron/daily-digest
```

期望：route 返回描述 digest run 的 JSON。若本地不希望真实发送邮件，需要使用 mock provider 或实现中的 dry-run 行为。

3. 如果验证中发现问题，修复后提交：

```bash
git add <changed-files>
git commit -m "fix: stabilize mvp verification"
```

如果没有修复，不创建空提交。

---

## 自检

- 规格覆盖：计划覆盖 Next.js/Vercel Cron、集中 config、source collectors、Claude/mock LLM providers、Resend email、Slack/WeChat 占位、email templates、tests、`.env.example` 和 fork 后部署文档。
- 占位检查：Slack/WeChat 的 unsupported notifier 是已确认的 MVP 范围，不是未解决需求。
- 类型一致性：核心类型固定为 `ArticleCandidate`、`RepositoryCandidate`、`SelectedDigestItems`、`DailyDigestSummary`、`LlmProvider`、`Notifier`、`NotificationMessage`、`NotificationResult`。
