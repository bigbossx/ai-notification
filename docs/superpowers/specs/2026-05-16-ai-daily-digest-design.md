# AI Daily Digest Design

## Goal

Build a TypeScript-based AI daily digest that runs on a Vercel Hobby account and sends a learning-focused email every day around 09:00 Asia/Shanghai time.

The digest helps the user keep up with AI by combining:

- 3 recent AI news/articles.
- 3 trending or notable GitHub AI projects.
- Short explanations of what each item is, why it matters, and what can be learned from it.

## MVP Scope

The first MVP implements the complete email delivery path:

1. Vercel Cron triggers a daily API route.
2. Source collectors fetch AI-related articles and GitHub repositories.
3. A summarizer generates a concise learning-oriented digest using Claude by default.
4. The digest is rendered into text and HTML email.
5. Resend sends the email to the configured recipient.

Slack and WeChat are intentionally not implemented in the MVP. The notification layer will include interfaces and placeholder classes so those channels can be added later without changing the digest workflow.

## Non-Goals

- No web dashboard in the MVP.
- No user account system.
- No database or digest history storage.
- No precise second-level delivery guarantee, because Vercel Hobby Cron can run with delay.
- No real Slack or WeChat delivery in the MVP.

## Platform

Use Next.js App Router deployed to Vercel.

Vercel Cron will call:

```txt
GET /api/cron/daily-digest
```

The cron schedule will be:

```txt
0 1 * * *
```

This is 01:00 UTC, which corresponds to 09:00 Asia/Shanghai.

## Architecture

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

The route handler stays thin. It validates the cron request, calls the workflow, and returns a compact JSON result.

Core code is organized under `src/server`:

```txt
src/server/config
src/server/digest
src/server/sources
src/server/llm
src/server/notifications
src/server/templates
```

## Modules

### Config

Reads and validates environment variables in one place.

Expected MVP variables:

```txt
ANTHROPIC_API_KEY
RESEND_API_KEY
DIGEST_EMAIL_FROM
DIGEST_EMAIL_TO
CRON_SECRET
GITHUB_TOKEN
LLM_PROVIDER
```

`GITHUB_TOKEN` is optional but recommended to avoid low anonymous GitHub API limits.

`LLM_PROVIDER` defaults to `anthropic`.

### Digest Workflow

Coordinates the daily job:

1. Fetch article candidates.
2. Fetch GitHub repository candidates.
3. Normalize all source data into internal item types.
4. Select the top 3 articles and top 3 repositories.
5. Ask the configured LLM provider for explanations.
6. Render the email.
7. Send through configured notifiers.

The workflow returns a structured result containing counts, selected item titles, and notification status.

### Sources

Each source implements a small collector interface.

Initial collectors:

- GitHub Search API for AI-related repositories.
- Hacker News Algolia API for AI-related articles.
- DEV.to API for AI-tagged articles.

Collectors should return normalized records and keep source-specific API response details private.

### LLM

The LLM layer uses a provider interface so model vendors are replaceable.

Initial providers:

- `AnthropicProvider`: default production provider using Claude.
- `MockProvider`: deterministic fallback for tests and local development.

OpenAI, Gemini, DeepSeek, or other providers can be added later by implementing the same interface.

### Notifications

The notification layer uses a common notifier interface.

Initial implementations:

- `ResendEmailNotifier`: real MVP delivery channel.
- `SlackNotifier`: placeholder that reports unsupported.
- `WeChatNotifier`: placeholder that reports unsupported.

The digest workflow talks only to the notifier interface.

### Templates

Email templates generate both HTML and plain text.

The MVP template should be readable in ordinary email clients and emphasize:

- Item title and source.
- One-sentence summary.
- "What it does" for repositories.
- "How it roughly works" for repositories when enough information is available.
- "Why it matters" for all items.
- Original link.

## Error Handling

The daily job should fail loudly for configuration errors, because a misconfigured deployment should not silently skip delivery.

Source failures should be isolated where reasonable:

- If one article source fails, continue with the other article sources.
- If GitHub fails, still send an article-only digest only when there is enough useful content.
- If too little content is collected, return a failed job result and do not send a low-quality email.

Notification failures should be reported in the route response and logs.

## Testing Strategy

MVP tests should focus on behavior that can break silently:

- Config validation.
- Source normalization.
- Digest item selection.
- Mock LLM summary generation.
- Email template rendering.
- Workflow behavior when one source fails.

Network clients should be injected or wrapped so tests can use fixtures instead of live APIs.

## Milestones

### Milestone 1: Project Foundation

Create the Next.js TypeScript project, lint/test tooling, environment schema, and Vercel cron route.

### Milestone 2: Data Collection

Implement GitHub, Hacker News, and DEV.to collectors with normalized internal types and tests.

### Milestone 3: Digest Generation

Implement item selection, Claude summarization, mock summarization, and email rendering.

### Milestone 4: Email Delivery

Implement Resend delivery, cron authorization, and end-to-end dry-run behavior.

### Milestone 5: Deployment Readiness

Add deployment docs, sample environment variables, manual trigger instructions, and final verification.

## Open Extension Points

Future iterations can add:

- Slack webhook delivery.
- WeChat delivery through a selected provider.
- Digest archive pages.
- Topic preferences.
- Per-source scoring and deduplication.
- RSS source configuration.
- Database-backed run history.
- Multiple recipients.
