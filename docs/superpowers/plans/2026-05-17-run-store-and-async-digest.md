# RunStore 与异步日报实施计划

> **给执行 agent 的要求：** 按任务顺序推进，每个任务完成后运行验证命令，并使用清晰的 conventional commit。

**目标：** 在不引入数据库的前提下，为日报执行建立 `RunStore` / `RunEvent` 边界，改善系统提示，并让 cron route 快速返回 `202 Accepted` 后在后台继续处理。

**架构：** route 负责鉴权、生成 `runId/runKey`、创建 run record、返回 accepted；digest workflow 在后台执行，并通过 `RunStore` 写入阶段事件。当前使用 `InMemoryRunStore`，后续数据库只需要实现同一个接口。

**技术栈：** Next.js `after()`、TypeScript、Vitest、现有 digest workflow。

---

## Task 1: 定义 RunStore 类型和内存实现

**文件：**

- 新建：`src/server/runs/types.ts`
- 新建：`src/server/runs/in-memory-run-store.ts`
- 新建：`src/server/runs/create-run-context.ts`
- 新建：`test/runs/in-memory-run-store.test.ts`

**步骤：**

1. 定义 `RunStatus`、`RunStage`、`RunError`、`RunRecord`、`RunEvent`、`RunStore`。
2. 实现 `createRunContext({ now, runKey?, trigger })`，生成 `runId` 和默认 `runKey`。
3. 实现 `InMemoryRunStore`：
   - `createRun`
   - `markRunning`
   - `appendEvent`
   - `markSucceeded`
   - `markFailed`
   - `findByRunKey`
   - `getRun`
   - `listRecentRuns`
4. 测试：
   - 创建 run。
   - 同一个 runKey 可以被查到。
   - 事件能被 append。
   - run 可以标记 success/failed。

验证：

```bash
pnpm test -- test/runs
pnpm build
```

提交：

```bash
git commit -m "feat: add run store foundation"
```

---

## Task 2: 改善 workflow 系统提示和事件写入

**文件：**

- 修改：`src/server/digest/run-daily-digest.ts`
- 新建：`test/digest/run-daily-digest-events.test.ts`

**步骤：**

1. 给 `RunDailyDigestInput` 增加可选：
   - `runId`
   - `runStore`
2. 在 workflow 阶段写入事件：
   - source 成功/失败
   - llm started/succeeded/failed
   - render started/succeeded
   - notify started/succeeded/failed
   - run succeeded/partial_succeeded/failed
3. 将 `errors: string[]` 升级为结构化 `RunError[]`，包含：
   - `stage`
   - `message`
   - `hint`
4. 保持向后兼容 route 和 tests。

验证：

```bash
pnpm test -- test/digest
pnpm build
```

提交：

```bash
git commit -m "feat: record digest run events"
```

---

## Task 3: 异步 cron route

**文件：**

- 修改：`src/server/api/daily-digest-route.ts`
- 修改：`test/api/daily-digest-route.test.ts`

**步骤：**

1. 使用 Next.js `after()`。
2. 合法请求立即创建 run，并返回 `202 Accepted`。
3. 后台执行 `runDailyDigest`。
4. 对重复 `runKey` 返回已有 run，避免单实例内重复触发。
5. 失败时返回结构化错误 JSON。

accepted response 示例：

```json
{
  "ok": true,
  "status": "accepted",
  "runId": "...",
  "runKey": "daily-digest:2026-05-17",
  "message": "Daily digest job accepted. Processing will continue in the background."
}
```

验证：

```bash
pnpm test -- test/api/daily-digest-route.test.ts
pnpm build
```

提交：

```bash
git commit -m "feat: accept digest job asynchronously"
```

---

## Task 4: 查询 run 的 API 预留

**文件：**

- 新建：`app/api/runs/route.ts`
- 新建：`app/api/runs/[runId]/route.ts`
- 新建：`src/server/runs/run-store-singleton.ts`
- 新建：`test/api/runs-route.test.ts`

**步骤：**

1. 提供模块级 `getRunStore()`。
2. `GET /api/runs` 返回最近 runs。
3. `GET /api/runs/:runId` 返回单个 run 和 events。
4. 暂时使用同一个 `InMemoryRunStore`。

验证：

```bash
pnpm test -- test/api/runs-route.test.ts
pnpm build
```

提交：

```bash
git commit -m "feat: expose run history api"
```

---

## Task 5: 文档更新和最终验证

**文件：**

- 修改：`README.md`
- 修改：`.env.example` 如有需要

**步骤：**

1. README 说明：
   - cron route 返回 `accepted`。
   - 后台处理如何查看。
   - 当前 `InMemoryRunStore` 的限制。
   - 后续数据库替换点。
2. 完整验证：

```bash
pnpm test
pnpm build
git status --short
```

提交：

```bash
git commit -m "docs: document async run tracking"
```

---

## 自检

- 这个计划不引入数据库，但定义了后续数据库直接实现的 `RunStore` 接口。
- 异步化不是一次性 hack，而是建立 `runId/runKey/event` 的长期边界。
- 当前只能做到单实例内重复 runKey 检测，强幂等留给数据库阶段。
