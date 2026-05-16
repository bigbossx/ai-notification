# AI 日报设计

## 目标

构建一个基于 TypeScript 的 AI 日报系统，可以部署在 Vercel Hobby 免费账户上，并在每天 Asia/Shanghai 时间 09:00 左右发送一封偏学习导向的邮件。

日报的核心目标是帮助用户持续关注和学习 AI 动态，内容包括：

- 3 条近期 AI 新闻/文章。
- 3 个热门或值得关注的 GitHub AI 项目。
- 对每条内容做简短解释：它是什么、为什么值得关注、可以从中学到什么。

项目也应该适合作为可复用模板：其他人 fork 仓库后，只需要配置自己的 API keys、邮件 token 和收件信息，就可以部署到 Vercel，得到一套属于自己的 AI notification 服务。

## MVP 范围

第一版 MVP 实现完整的邮件推送链路：

1. Vercel Cron 每天触发一个 API route。
2. Source collectors 拉取 AI 相关文章和 GitHub 项目。
3. Summarizer 默认使用 Claude 生成简洁、偏学习导向的日报内容。
4. 将日报渲染成 text 和 HTML email。
5. Resend 将邮件发送到配置的收件人。

Slack 和 WeChat 在 MVP 阶段不实现真实发送。Notification 层会保留接口和占位实现，方便后续扩展这两个渠道，而不需要改动 digest workflow 的主流程。

## 非目标

- MVP 阶段不做 web dashboard。
- 不做用户账号系统。
- 不引入数据库，也不保存历史日报。
- 不保证秒级准点送达，因为 Vercel Hobby Cron 可能存在延迟。
- 不实现真实的 Slack 或 WeChat 推送。

## 平台

使用 Next.js App Router，并部署到 Vercel。

Vercel Cron 调用：

```txt
GET /api/cron/daily-digest
```

Cron schedule 配置为：

```txt
0 1 * * *
```

这是 UTC 01:00，对应 Asia/Shanghai 09:00。

## 架构

```txt
Vercel Cron
  -> app/api/cron/daily-digest/route.ts
  -> daily digest workflow
  -> source collectors
  -> LLM summarizer
  -> email renderer
  -> notification dispatcher
  -> Resend email notifier
```

Route handler 保持轻量，只负责校验 cron 请求、调用 workflow，并返回简洁的 JSON 结果。

核心代码放在 `src/server` 下：

```txt
src/server/config
src/server/digest
src/server/sources
src/server/llm
src/server/notifications
src/server/templates
```

## 模块

### Config

集中读取和校验所有环境变量。任何 API key、邮件 token、cron secret、收件人配置，都必须通过 `src/server/config` 读取，业务代码不能直接散落访问 `process.env`。

Config 层需要提供：

- 类型安全的 `env` 对象，供其他模块读取配置。
- 启动时校验，缺少必要配置时直接失败并给出清晰错误。
- `.env.example`，列出所有需要用户自己填写的变量。
- 部署文档，说明每个变量在 Vercel Project Settings 中如何配置。

MVP 需要的环境变量：

```txt
ANTHROPIC_API_KEY
RESEND_API_KEY
DIGEST_EMAIL_FROM
DIGEST_EMAIL_TO
CRON_SECRET
GITHUB_TOKEN
LLM_PROVIDER
```

`GITHUB_TOKEN` 是可选项，但推荐配置，避免 GitHub 匿名 API 的低频率限制。

`LLM_PROVIDER` 默认值为 `anthropic`。

Slack 和 WeChat 的真实 token 不进入 MVP 必填项。后续实现对应 notifier 时，再通过 config 层新增可选配置，例如 `SLACK_WEBHOOK_URL` 或选定 WeChat provider 所需的 token。

### Digest Workflow

负责编排每日任务：

1. 拉取文章候选数据。
2. 拉取 GitHub repository 候选数据。
3. 将所有 source data 规范化为内部 item 类型。
4. 选择 3 条文章和 3 个 repository。
5. 调用配置的 LLM provider 生成解释。
6. 渲染 email。
7. 通过配置的 notifiers 发送。

Workflow 返回结构化结果，包括候选数量、最终选中的 item 标题，以及 notification 状态。

### Sources

每个 source 实现一个小的 collector interface。

初始 collectors：

- GitHub Search API：用于 AI 相关 repositories。
- Hacker News Algolia API：用于 AI 相关文章。
- DEV.to API：用于 AI tag 相关文章。

Collectors 返回规范化 records，并把 source-specific API response 的细节封装在各自模块内部。

### LLM

LLM 层使用 provider interface，让模型供应商可以替换。

初始 providers：

- `AnthropicProvider`：默认生产 provider，使用 Claude。
- `MockProvider`：用于测试和本地开发的确定性 fallback。

未来可以通过实现同一个 interface 来加入 OpenAI、Gemini、DeepSeek 或其他 provider。

### Notifications

Notification 层使用统一的 notifier interface。

初始 implementations：

- `ResendEmailNotifier`：MVP 的真实发送渠道。
- `SlackNotifier`：占位实现，返回 unsupported。
- `WeChatNotifier`：占位实现，返回 unsupported。

Digest workflow 只依赖 notifier interface，不直接依赖具体渠道。

### Templates

Email templates 同时生成 HTML 和 plain text。

MVP template 需要在普通邮件客户端中保持可读，并突出：

- Item title 和 source。
- 一句话 summary。
- 对 repository 解释 "What it does"。
- 当信息足够时，对 repository 解释 "How it roughly works"。
- 对所有 item 解释 "Why it matters"。
- 原始链接。

## 错误处理

配置错误应该直接失败，因为错误配置的部署不应该静默跳过发送。

Source 失败需要在合理范围内隔离：

- 如果某一个 article source 失败，继续使用其他 article sources。
- 如果 GitHub 失败，只有在文章内容足够有价值时，才发送 article-only digest。
- 如果收集到的内容太少，返回 failed job result，不发送低质量邮件。

Notification 失败需要在 route response 和 logs 中体现。

## 测试策略

MVP tests 聚焦那些容易静默出错的行为：

- Config validation。
- Source normalization。
- Digest item selection。
- Mock LLM summary generation。
- Email template rendering。
- 某个 source 失败时的 workflow 行为。

Network clients 需要可注入或被 wrapper 包起来，这样 tests 可以使用 fixtures，而不是依赖 live APIs。

## 里程碑

### Milestone 1: Project Foundation

创建 Next.js TypeScript 项目、lint/test tooling、environment schema、`.env.example`、`.gitignore` 和 Vercel cron route。

### Milestone 2: Data Collection

实现 GitHub、Hacker News、DEV.to collectors，并提供规范化内部类型和 tests。

### Milestone 3: Digest Generation

实现 item selection、Claude summarization、mock summarization 和 email rendering。

### Milestone 4: Email Delivery

实现 Resend delivery、cron authorization 和 end-to-end dry-run 行为。

### Milestone 5: Deployment Readiness

补充 deployment docs、Vercel environment variables 配置说明、fork 后部署说明、manual trigger instructions 和最终验证。

## 后续扩展点

后续迭代可以加入：

- Slack webhook delivery。
- 通过选定 provider 实现 WeChat delivery。
- Digest archive pages。
- Topic preferences。
- Per-source scoring 和 deduplication。
- RSS source configuration。
- Database-backed run history。
- Multiple recipients。
