# Stage XI-17-P2-E-R2｜完整 Firebase 环境工程门禁与全量回归复核报告

**核验对象**：《武道长生录》（`deppinthesky128/wdcs-guaji`）Stage XI-17-P2-E（第五篇《源头的回响》）  
**执行分支**：`test/volume-11-xi17-p1`  
**操作边界**：严格遵循只读业务核验原则——未修改任何业务源码与数值、未修改 `package.json`、未删改任何测试、未覆盖任何历史 `docs/` 与 CSV、未执行 `git commit` / `git push` / 合并 `main`。

---

## 一、最终结论与合入建议

- **最终工程验收结论**：**`BLOCKED`**（暂不建议直接合入 `main`）
- **核心依据**：
  1. **环境依赖、类型检查与生产构建已全面打通**：在不改动 `package.json` 的前提下补齐 `node_modules` 中的 `firebase@13.4.0` 后，`npm run lint`（`tsc --noEmit`）与 `npm run build`（`vite build`）均以 **退出码 `0`** 一次通过；`src/services/firebase.ts` 与 `src/services/leaderboardService.ts` 零报错。
  2. **P2-E 业务实现、专项测试与历史资产全部健康**：Ch5 专项（`28/28`）、XI-17 + Stage 18.5-B（`75/75`）、存档安全（`17/17`）、历史基准（`1/1`）、`docs/`（`211/211`）与 Stage 18.3 CSV（`45/45`）全部通过/无损；`engine.test.ts` 中新增的 `244` 项门禁断言（含 `Qianlong Leaderboard`）亦全部通过。
  3. **唯一阻断点（属 P2-E 测试同步遗漏）**：此前因缺失 `firebase` 依赖未能加载的 `src/game/engine.test.ts` 在完整环境中暴露出 **1 项门禁失败**——[`Stage 15 Test 193`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L9147-L9225) 仍硬编码 `EXPLORATION_NODES.length === 451`，而 P2-E（`99f60f9`）新增了 13 个 M16 探索节点使总数增至 `464`，导致 `npm run test:current-gates`（`299/300`，exit `1`）与 `npm test`（`404/405`，exit `1`）无法全绿通过。
- **是否具备合入 `main` 条件**：**当前不具备（需先修复 `Stage 15 Test 193`）**。
  - 修复仅涉及测试文件 [`src/game/engine.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L9147-L9175)（1 处计数断言 `451 -> 464` + 在测试闭环初始化中补齐 `node.requiredDefeatedBossId` 至 `state.defeatedBosses`），不涉及任何生产源码或数值改动；待项目负责人授权修复并重跑 `npm run test:current-gates` 与 `npm test` 全绿（退出码 `0`）后，即可放行合入 `main`。

---

## 二、Git 基线与 `main` 隔离核验

| 核查项目 | 实测结果 | 状态 |
| --- | --- | --- |
| 当前分支（`git branch --show-current`） | `test/volume-11-xi17-p1` | PASS |
| 当前 `HEAD` | `8523047ec059736cb1b7d7c198a5842ac3f9e310` | PASS |
| P2-D 基线提交包含检查 | `ee9f14c086cdfcb1339e07a4dcb2d8813eb8bb8b` ∈ `HEAD` | PASS |
| P2-E 源码提交包含检查 | `99f60f9a057458664515fd17f6b90eb3680196bd` ∈ `HEAD` | PASS |
| P2-E-R1 报告提交包含检查 | `8523047ec059736cb1b7d7c198a5842ac3f9e310` ∈ `HEAD` | PASS |
| 本地 `main` 隔离检查 | `99f60f9` ∉ `main`、`8523047` ∉ `main`（`main` 位于 `fcf432c`） | PASS |
| 远程 `origin/main` 隔离检查 | `99f60f9` ∉ `origin/main`、`8523047` ∉ `origin/main`（`origin/main` 位于 `a178d37`） | PASS |
| 暂存区状态（`git diff --cached --stat`） | 空（0 暂存） | PASS |
| 工作区源码状态 | 无任何源码/配置修改；仅存在环境前置遗留的未跟踪技能目录（`.agents/`、`.claude/`、`agent/`、`skills-lock.json`）及本验收报告 | PASS |

---

## 三、Firebase 依赖检查与环境实测状态

- **Node.js / npm 版本**：`node v22.23.5` / `npm 12.2.2`
- **初始状态探测**：容器初始无 `node_modules/`，`firebase`、`firebase/app`、`firebase/auth`、`firebase/firestore` 均报 `MODULE_NOT_FOUND`。
- **无侵入依赖补齐**：在**不修改 `package.json`**（已声明 `"firebase": "^13.4.0"`）的前提下执行 `npm install --no-save`，安装后 `git diff package.json` 为空。
- **补齐后模块解析实测**：
  - `firebase`（v13.4.0）：package manifest 位于 `node_modules/firebase/package.json`（注：Firebase v13+ 使用 subpath exports，未在 `exports` 中暴露根入口 `.`，`require.resolve('firebase/package.json')` 正常解析，业务仅使用 subpath 导入）
  - `require.resolve('firebase/app')` → `.../node_modules/firebase/app/dist/index.cjs.js`（**PASS**）
  - `require.resolve('firebase/auth')` → `.../node_modules/firebase/auth/dist/index.cjs.js`（**PASS**）
  - `require.resolve('firebase/firestore')` → `.../node_modules/firebase/firestore/dist/index.cjs.js`（**PASS**）

---

## 四、完整工程门禁与全量回归实测结果

| 验证项 | 执行命令 | 退出码 | 耗时 | 精确统计（通过 / 失败 / 跳过） | 结论 |
| --- | --- | :---: | ---: | --- | :---: |
| 1. TypeScript 全仓类型检查 | `npm run lint`（`tsc --noEmit`） | `0` | `4,552 ms` | 全仓零报错（含 `src/services/firebase.ts` 与 `src/services/leaderboardService.ts`） | **PASS** |
| 2. Vite 生产构建 | `npm run build`（`vite build`） | `0` | `4,176 ms` | `1794 modules` 转换成功，产出 `dist/index.html`、`dist/assets/*`（Vite built in `3.30s`） | **PASS** |
| 3. 当前规则门禁 | `npm run test:current-gates` | `1` | `141,576 ms` | **300 项**：`299` 通过、`1` 失败、`0` 跳过、`0` 取消（harness `duration_ms: 141291.43`） | **FAIL** |
| 3a. 独立加载 `engine.test.ts` | `node --import tsx --test src/game/engine.test.ts` | `1` | — | **245 项**：`244` 通过、`1` 失败、`0` 跳过（`duration_ms: 8364.62`） | **FAIL** |
| 4. 全量回归测试（26 文件） | `npm test` | `1` | `288,667 ms` | **405 项**（`2` suites）：`404` 通过、`1` 失败、`0` 跳过、`0` 取消（harness `duration_ms: 288360.72`） | **FAIL** |
| 5. 第五篇专项测试 | `node --import tsx --test src/game/stage_xi17_p2e_ch5_mainline.test.ts` | `0` | — | **28 项**（`1` suite）：`28` 通过、`0` 失败、`0` 跳过（`duration_ms: 6077.62`） | **PASS** |
| 6. XI-17 全套 + Stage 18.5-B | `node --import tsx --test src/game/stage_xi17_*.test.ts src/game/stage18_5b.test.ts` | `0` | `29,710 ms` | **75 项**（`10` suites）：`75` 通过、`0` 失败、`0` 跳过（`duration_ms: 29567.38`） | **PASS** |
| 7. 存档安全专测 | `npm run test:save-safety` | `0` | `6,322 ms` | **17 项**（`2` suites）：`17` 通过、`0` 失败、`0` 跳过（`duration_ms: 6004.00`） | **PASS** |
| 8. 历史基准完整性守护 | `npm run test:historical-baselines` | `0` | `759 ms` | **1 项**：`1` 通过、`0` 失败、`0` 跳过（`duration_ms: 464.48`） | **PASS** |

---

## 五、失败原因归因与边界界定

`npm run test:current-gates`、`src/game/engine.test.ts` 与 `npm test` 中出现的唯一失败项完全相同，均为：

- **失败用例**：[`Stage 15 Test 193: All 451 Exploration Nodes Complete Cleanly Through Real Runtime Handlers (Including Vol 11 Ch1-Ch4 Nodes)`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L9147-L9225)
- **报错详情**：
  ```text
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  464 !== 451
  at src/game/engine.test.ts:9148
  ```
- **三类归因明确判定**：
  1. **是否属于 Firebase 或构建环境问题**：**否**。Firebase 依赖已完整接入，`firebase/app`、`firebase/auth`、`firebase/firestore` 均可正常加载，`tsc --noEmit` 与 `vite build` 均为退出码 `0`。
  2. **是否属于既有工程/旧测试历史问题**：**否**。P2-D 提交 `ee9f14c` 时曾将 `Stage 15 Test 193` 由 `432` 同步更新至 `451`（覆盖 Ch1–Ch4）；该测试本身在 P2-D 基线上是全绿的。
  3. **是否属于 P2-E 本次新增代码问题**：**是（属 P2-E 提交 `99f60f9` 遗漏同步更新门禁测试）**。
     - P2-E（`99f60f9`）在 M16 新增了 13 个探索节点，使 `EXPLORATION_NODES.length` 由 `451` 增至 `464`，并在 `stage_xi17_p2d_ch4_mainline.test.ts` 中同步更新了 `464`，但**遗漏更新 `src/game/engine.test.ts` 第 9148 行**。
     - 此前因容器缺少 `firebase` 包，`engine.test.ts` 在加载阶段即报 `ERR_MODULE_NOT_FOUND` 中断，从而掩盖了该测试遗漏；本次补齐 Firebase 后该遗漏被准确暴露。
- **只读深度探针补充发现（未改写任何文件）**：
  - 按 `Stage 15 Test 193` 的循环逻辑在内存中对全量 `464` 个探索节点执行只读探针测试后确认：
    - 其余 **`463/464`** 个节点（含 P2-E 新增的前 `12` 个 M16 节点）均可在该循环中正常完成并写入 `completedNodes`；
    - 仅 P2-E 新增的终局坐标显现节点 `node_xi_m16_manifest_plateau_coords` 因新增了前置条件 `requiredDefeatedBossId: "boss_xi_plateau_nameless_projection"`（[`explorationSystem.ts#L177-L178`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L177-L178) 检查 `state.defeatedBosses`），而 `Stage 15 Test 193` 的前置准备循环（[`engine.test.ts#L9160-L9175`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L9160-L9175)）尚未注入 `requiredDefeatedBossId` 至 `state.defeatedBosses`，若仅改 `451 -> 464` 而不补齐该字段初始化，会在该节点处触发 `"需先在授权战斗中击败【高原始祖·无名投影】"`。
    - 注：该节点本身与 13 个 M16 节点在 `stage_xi17_p2e_ch5_mainline.test.ts`（`28/28`）中均已完整验证通过，因此生产逻辑无缺陷，仅需同步补齐 `engine.test.ts` 中的测试构造与断言数。

---

## 六、历史资产保护前后 SHA-256 核验

- **测试前快照记录**：
  - `/tmp/docs_before.sha256`：Git 追踪的 `docs/` 共 **211** 项文件
  - `/tmp/stage18_3_csv_before.sha256`：Stage 18.3 历史基准 CSV 共 **45** 项文件
- **全量回归及报告生成后复核**：
  - `sha256sum -c --quiet /tmp/docs_before.sha256` → **211 / 211 OK（0 修改、0 污染）**
  - `sha256sum -c --quiet /tmp/stage18_3_csv_before.sha256` → **45 / 45 OK（0 修改、0 污染）**

---

## 七、待项目负责人授权的下一步建议

1. 授权在 `test/volume-11-xi17-p1` 分支仅更新 [`src/game/engine.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L9147-L9175) 中 `Stage 15 Test 193`：
   - 将断言与标题由 `451` 更新为 `464`（覆盖 Ch1–Ch5）；
   - 在节点前置准备块中补入 `if (node.requiredDefeatedBossId && !state.defeatedBosses.includes(node.requiredDefeatedBossId)) state.defeatedBosses.push(node.requiredDefeatedBossId);`。
2. 重跑 `npm run test:current-gates` 与 `npm test` 确认双双以退出码 `0` 全绿通过。
3. 提交本验收报告（及上述单测同步修复）后，再正式执行合入 `main`。
