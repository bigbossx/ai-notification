# RunStore 与异步日报设计

## 背景

当前 `/api/cron/daily-digest` 是同步接口：鉴权通过后，接口会等待 source collectors、LLM summary、email render、notifier 全部完成后才返回。

这个实现适合验证 MVP，但有三个问题：

- 系统提示不够清晰。成功、失败、部分成功、错误阶段和下一步建议没有结构化表达。
- 后续要做首页历史记录时，缺少稳定的 run/event 边界。
- 接口响应慢，所有外部调用都占用同一次 HTTP 请求。

## 目标

这一阶段先做“日志系统地基”，不引入真实数据库。

目标包括：

- 让 cron route 快速返回 `accepted`。
- 后台继续执行 digest job。
- 给每次执行生成稳定的 `runId` 和 `runKey`。
- 定义 `RunStore`、`RunRecord`、`RunEvent`，作为后续数据库实现的接口。
- 使用 `InMemoryRunStore` 作为当前实现，方便本地调试和测试。
- 改善 API response，让成功/失败状态有清晰、可读、可扩展的结构。
- 给后续首页历史记录预留数据模型。

## 非目标

- 不引入数据库。
- 不做首页 UI。
- 不做完整任务队列。
- 不做跨实例永久幂等。没有数据库前，无法保证 Vercel 多实例之间共享运行状态。
- 不做复杂重试系统。

## 核心概念

### runId

一次具体执行的唯一 ID。

示例：

```txt
run_20260517_abc123
```

用途：

- 返回给调用方。
- 关联所有 `RunEvent`。
- 后续页面详情页可以使用。

### runKey

一次业务语义上的幂等 key。

默认格式：

```txt
daily-digest:2026-05-17
```

用途：

- 同一天的自动日报默认使用同一个 `runKey`。
- 后续数据库实现可以给 `runKey` 加 unique constraint，防止重复执行。
- 手动调试时可以通过 query param 覆盖，例如 `?runKey=manual-xxx`。

### RunRecord

代表一次任务执行。

字段：

```ts
type RunRecord = {
  runId: string;
  runKey: string;
  status: "accepted" | "running" | "success" | "partial_success" | "failed";
  trigger: "cron" | "manual";
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
  message: string;
  summary?: {
    selectedArticles: number;
    selectedRepositories: number;
    notificationStatus: "sent" | "failed" | "unsupported" | "dry_run" | "none";
  };
  errors: RunError[];
};
```

### RunEvent

代表任务过程中的一个事件。

字段：

```ts
type RunEvent = {
  eventId: string;
  runId: string;
  type:
    | "run.accepted"
    | "run.started"
    | "source.started"
    | "source.succeeded"
    | "source.failed"
    | "llm.started"
    | "llm.succeeded"
    | "llm.failed"
    | "render.started"
    | "render.succeeded"
    | "notify.started"
    | "notify.succeeded"
    | "notify.failed"
    | "run.succeeded"
    | "run.partial_succeeded"
    | "run.failed";
  stage: "route" | "sources" | "llm" | "render" | "notify" | "workflow";
  status: "info" | "success" | "warning" | "error";
  message: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
};
```

### RunStore

后续数据库替换点。

接口：

```ts
interface RunStore {
  createRun(input): Promise<RunRecord>;
  markRunning(runId): Promise<void>;
  appendEvent(event): Promise<void>;
  markSucceeded(runId, result): Promise<void>;
  markFailed(runId, errors): Promise<void>;
  findByRunKey(runKey): Promise<RunRecord | null>;
  getRun(runId): Promise<RunRecord | null>;
  listRecentRuns(limit): Promise<RunRecord[]>;
}
```

当前实现：

- `InMemoryRunStore`
- 模块级 singleton
- 只适合本地和单实例临时观察

后续数据库实现：

- `PostgresRunStore`
- `Vercel Postgres` / `Neon` / `Supabase` 都可以实现同一个接口
- workflow 和 route 不需要重写

## 异步执行方式

使用 Next.js `after()`。

Route 收到合法请求后：

1. 校验 `Authorization: Bearer <CRON_SECRET>`。
2. 生成 `runId` 和 `runKey`。
3. 写入 `RunStore.createRun`。
4. 返回 `202 Accepted`。
5. 用 `after()` 在后台执行 `runDailyDigest`。

返回示例：

```json
{
  "ok": true,
  "status": "accepted",
  "runId": "run_20260517_abc123",
  "runKey": "daily-digest:2026-05-17",
  "message": "Daily digest job accepted. Processing will continue in the background.",
  "links": {
    "run": "/api/runs/run_20260517_abc123"
  }
}
```

## 重放和幂等

当前阶段：

- 保留 `Authorization: Bearer <CRON_SECRET>`。
- 用 `runKey` 在 `RunStore` 中检查是否已经存在。
- 如果同一个 `runKey` 已存在，返回已有 run，避免单实例内重复触发。

限制：

- `InMemoryRunStore` 不能跨 Vercel 实例共享状态。
- 没有数据库前，不能提供强幂等。

后续数据库阶段：

- 给 `runKey` 加 unique constraint。
- `createRun` 使用 atomic insert。
- 可增加 `X-Request-Timestamp` 和 `X-Request-Signature` 做时间窗签名，降低重放风险。

## 系统提示

API response 需要面向人可读，也需要机器可解析。

统一包含：

- `ok`
- `status`
- `runId`
- `runKey`
- `message`
- `errors`
- `hints`

错误示例：

```json
{
  "ok": false,
  "status": "failed",
  "message": "Daily digest failed during notification delivery.",
  "errors": [
    {
      "stage": "notify",
      "message": "connect ETIMEDOUT smtp.gmail.com:465",
      "hint": "Check SMTP host, port, network access, and app password."
    }
  ]
}
```

## 首页历史记录预留

后续首页可以基于 `RunStore` 读取：

- 最近 runs 列表。
- 每次 run 的状态。
- 每次 run 的事件流。
- 邮件发送结果。
- selected item 数量。
- 错误原因和建议。

需要新增的 API：

```txt
GET /api/runs
GET /api/runs/:runId
```

当前阶段可以先不实现页面，但 `RunStore` 必须包含 `getRun` 和 `listRecentRuns`，避免后续接口重构。
