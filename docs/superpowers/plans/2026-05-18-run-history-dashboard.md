# Run History Dashboard 实施计划

> **给执行 agent 的要求：** 按任务顺序推进，每个任务完成后运行验证命令，并使用清晰的 conventional commit。

**目标：** 实现一个最小可用首页 dashboard，通过现有 runs API 查看日报任务历史和事件流。

**架构：** 首页作为 client component 通过 `/api/runs` 和 `/api/runs/:runId` 拉取数据，不直接读取 `RunStore`。样式使用普通 CSS，保持轻量。

**技术栈：** Next.js App Router、React、TypeScript、Vitest。

---

## Task 1: 首页基础结构和样式

**文件：**

- 新建：`app/page.tsx`
- 新建：`app/globals.css`
- 修改：`app/layout.tsx` 如需要

**步骤：**

1. 创建全局 CSS。
2. 创建首页 UI 骨架：
   - header
   - refresh button
   - runs list region
   - detail region
3. 首页先显示静态空状态。

验证：

```bash
pnpm build
```

提交：

```bash
git commit -m "feat: add dashboard page shell"
```

---

## Task 2: Dashboard 数据读取

**文件：**

- 新建：`src/app/runs/types.ts`
- 新建：`src/app/runs/api.ts`
- 修改：`app/page.tsx`

**步骤：**

1. 定义前端使用的 `RunRecord`、`RunEvent`、`RunDetail` 类型。
2. 实现：
   - `fetchRuns()`
   - `fetchRunDetail(runId)`
3. 首页加载后请求 `/api/runs`。
4. 点击 run 后请求 `/api/runs/:runId`。
5. 增加 loading/error/empty 状态。

验证：

```bash
pnpm build
```

提交：

```bash
git commit -m "feat: load run history on dashboard"
```

---

## Task 3: 展示运行状态和事件流

**文件：**

- 新建：`src/app/runs/format.ts`
- 新建：`test/app/runs-format.test.ts`
- 修改：`app/page.tsx`
- 修改：`app/globals.css`

**步骤：**

1. 实现格式化函数：
   - status label
   - status tone
   - duration
   - timestamp
2. runs list 展示：
   - status badge
   - runKey
   - trigger
   - createdAt
   - summary
3. detail 展示：
   - run metadata
   - errors
   - events timeline
4. 测试格式化函数。

验证：

```bash
pnpm test -- test/app/runs-format.test.ts
pnpm build
```

提交：

```bash
git commit -m "feat: render run status timeline"
```

---

## Task 4: 文档和最终验证

**文件：**

- 修改：`README.md`

**步骤：**

1. README 补充首页 dashboard 使用方式。
2. 说明当前 dashboard 使用内存 run history。
3. 完整验证：

```bash
pnpm test
pnpm build
git status --short
```

提交：

```bash
git commit -m "docs: document run dashboard"
```

---

## 自检

- 不引入数据库。
- 不改变现有 cron workflow。
- 页面通过 HTTP API 读取数据，后续数据库替换不影响页面调用方式。
- UI 以运维 dashboard 为目标，不做 landing page。
