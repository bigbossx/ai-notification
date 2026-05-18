# AI Notification

一个可 fork、可部署到 Vercel Hobby 免费账户的 AI 日报项目。

项目每天通过 Vercel Cron 触发，聚合 AI 相关文章和 GitHub AI 项目，用可配置的 LLM 生成学习导向摘要，并通过 Resend 发送邮件。

## 当前 MVP

MVP 已实现：

- 每天北京时间 09:00 左右触发的 Vercel Cron。
- GitHub AI repository 数据源。
- Hacker News AI 文章数据源。
- DEV.to AI 文章数据源。
- LiteLLM/OpenAI-compatible LLM provider。
- Claude/Anthropic LLM provider。
- Mock LLM provider，方便本地测试。
- Resend 邮件发送。
- SMTP 邮件发送。
- Slack 和 WeChat notifier 的架构预留。
- 集中式环境变量配置。
- 异步 cron 接收：接口快速返回 `accepted`，后台继续处理。
- 内存版 run history API：为后续首页历史记录和数据库存储预留边界。
- 首页 AI Intelligence Terminal：查看 run radar、AI 内容摘要、系统事件、错误和 LLM token 用量。

MVP 暂不包含：

- 用户账号系统。
- 数据库或历史日报归档。
- 持久化运行日志。当前 run history 存在内存中，部署重启或多实例切换后会丢失。
- 真实 Slack 推送。
- 真实 WeChat 推送。
- 秒级准点发送保证。Vercel Hobby Cron 可能会有延迟。

## 技术栈

- Next.js App Router
- TypeScript
- pnpm
- Vitest
- Zod
- Resend
- Nodemailer
- Vercel Cron
- shadcn/ui 风格的本地 UI components

## Fork 后部署

### 1. Fork 仓库

Fork 本仓库到你的 GitHub 账号。

### 2. 准备 API keys

你需要准备：

- `EMAIL_PROVIDER`：`smtp` 或 `resend`。没有域名时推荐 `smtp`。
- `DIGEST_EMAIL_FROM`：发件人，例如 `AI Digest <digest@your-domain.com>`。
- `DIGEST_EMAIL_TO`：收件人邮箱。
- `CRON_SECRET`：自定义长随机字符串，用于保护 cron route。
- `LLM_PROVIDER`：推荐使用 `litellm`，也可以使用 `anthropic` 或 `mock`。

如果使用 `EMAIL_PROVIDER=smtp`，需要配置：

- `SMTP_HOST`：SMTP 服务器，例如 Gmail 是 `smtp.gmail.com`。
- `SMTP_PORT`：SMTP 端口，常用 `465`。
- `SMTP_SECURE`：端口 `465` 通常是 `true`。
- `SMTP_USER`：邮箱账号。
- `SMTP_PASS`：SMTP 授权码或 app password，不一定是登录密码。

Gmail 示例：

```txt
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=你的 Google App Password
DIGEST_EMAIL_FROM="AI Digest <your-gmail@gmail.com>"
```

如果使用 `EMAIL_PROVIDER=resend`，需要配置：

- `RESEND_API_KEY`：Resend API key。
- `DIGEST_EMAIL_FROM`：必须是 Resend 允许使用的发件地址。

如果使用 `LLM_PROVIDER=litellm`，需要配置：

- `LLM_API_KEY`：兼容服务的 API key，例如千问/DashScope key。
- `LLM_BASE_URL`：兼容 OpenAI Chat Completions 的 base URL。
- `LLM_MODEL`：模型名，例如 `qwen-plus`。

千问/DashScope 示例：

```txt
LLM_PROVIDER=litellm
LLM_API_KEY=你的千问 API key
LLM_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
LLM_MODEL=qwen-plus
```

如果使用 `LLM_PROVIDER=anthropic`，需要配置：

- `ANTHROPIC_API_KEY`：Anthropic API key。
- `ANTHROPIC_MODEL`：Claude model，默认 `claude-sonnet-4-20250514`。

推荐准备：

- `GITHUB_TOKEN`：GitHub personal access token。没有也能运行，但匿名 GitHub API 限额较低。

可选配置：

- `DIGEST_DRY_RUN`：`true` 时不真实发送邮件，只返回 dry-run notification。生产环境默认 `false`。

### 3. 在 Vercel 导入项目

在 Vercel 中选择：

```txt
Add New Project -> Import Git Repository
```

导入你 fork 后的仓库。

### 4. 配置 Vercel Environment Variables

参考 `.env.example`，在 Vercel Project Settings 中配置：

```txt
EMAIL_PROVIDER=smtp
DIGEST_EMAIL_FROM="AI Digest <digest@example.com>"
DIGEST_EMAIL_TO="your-email@example.com"
CRON_SECRET="replace-with-a-long-random-secret"
GITHUB_TOKEN=
RESEND_API_KEY=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
LLM_PROVIDER=litellm
LLM_API_KEY=
LLM_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
LLM_MODEL=qwen-plus
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-sonnet-4-20250514
DIGEST_DRY_RUN=false
```

不要把真实 `.env` 或 `.env.local` 提交到 Git。

### 5. 部署

Vercel 会自动安装依赖并构建项目。

Cron 配置在 `vercel.json`：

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

`0 1 * * *` 是 UTC 01:00，对应北京时间 09:00。

## 本地开发

安装依赖：

```bash
pnpm install
```

创建 `.env.local`：

```txt
EMAIL_PROVIDER=smtp
RESEND_API_KEY=
DIGEST_EMAIL_FROM="AI Digest <digest@example.com>"
DIGEST_EMAIL_TO="your-email@example.com"
CRON_SECRET="local-secret"
GITHUB_TOKEN=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
LLM_PROVIDER=mock
LLM_API_KEY=
LLM_BASE_URL=
LLM_MODEL=
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-sonnet-4-20250514
DIGEST_DRY_RUN=true
```

启动：

```bash
pnpm dev
```

手动触发：

```bash
curl -H "Authorization: Bearer local-secret" http://localhost:3000/api/cron/daily-digest
```

接口会先返回 `202 Accepted`：

```json
{
  "ok": true,
  "status": "accepted",
  "runId": "run_20260518_xxxxxxxx",
  "runKey": "daily-digest:2026-05-18",
  "duplicate": false,
  "message": "Daily digest job accepted. Processing will continue in the background.",
  "links": {
    "run": "/api/runs/run_20260518_xxxxxxxx"
  }
}
```

后台任务完成后，可以查询最近 runs：

```bash
curl http://localhost:3000/api/runs
```

也可以查询单次 run 详情和事件：

```bash
curl http://localhost:3000/api/runs/<runId>
```

本地建议设置 `LLM_PROVIDER=mock` 和 `DIGEST_DRY_RUN=true`。这样可以验证完整 route 和数据流，但不会真实调用 Claude/千问，也不会真实发送邮件。

### 首页 AI Intelligence Terminal

启动本地服务后，打开：

```txt
http://localhost:3000
```

首页是一个个人 AI 情报终端，分为：

- `AI Pulse Strip`：展示当前 run 状态、信号数量、LLM token、耗时和通知状态。
- `Run Radar`：展示最近 run 列表，包括状态、触发方式、创建时间、摘要和 delivery。
- `Intelligence Feed`：展示本次 LLM 生成的文章和 GitHub 项目摘要，包括 `summary`、`whyItMatters` 和 `howItWorks`。
- `System Monitor`：展示 timeline、errors 和 metadata，用于理解日报任务如何执行。
- 点击 `刷新` 可以重新读取 `/api/runs` 和当前 run 的详情。

当前首页使用 `src/components/dashboard/*` 组织业务组件，并使用本地 `src/components/ui/*` 作为 shadcn/ui 风格的基础组件层。后续如果正式接入 Tailwind/shadcn CLI，可以继续沿用这层组件边界。

### Token 用量

`LLM_PROVIDER=litellm` 时，项目会读取 OpenAI-compatible response 中的 `usage.prompt_tokens`、`usage.completion_tokens` 和 `usage.total_tokens`。

`LLM_PROVIDER=anthropic` 时，项目会读取 Anthropic message usage 中的 input/output tokens，并计算 total tokens。

如果 provider 没有返回 usage，首页会显示 `未记录`，不影响日报生成和邮件发送。

### Run history 限制

当前 run history 使用 `InMemoryRunStore`：

- 适合本地调试和 MVP 阶段查看任务状态。
- 数据只存在当前 Node.js 进程内。
- Vercel 函数冷启动、部署重启、多实例切换后，历史记录可能丢失。
- 后续接数据库时，会用 `PostgresRunStore` 或类似实现替换当前 store，`RunStore` 接口和 workflow 事件不用重写。

## 测试和构建

```bash
pnpm test
pnpm build
```

## 配置原则

所有 API key、token、secret、邮箱配置都必须通过 `src/server/config/env.ts` 统一读取。

业务代码不要直接读取 `process.env`。这样可以让项目更适合作为模板：其他人 fork 后，只需要配置自己的环境变量即可部署出自己的 AI notification 服务。

## 后续扩展

后续可以继续加入：

- Slack webhook 推送。
- WeChat 推送 provider。
- 日报历史页面。
- 多收件人。
- 主题偏好。
- RSS 数据源。
- 更精细的去重和排序策略。
