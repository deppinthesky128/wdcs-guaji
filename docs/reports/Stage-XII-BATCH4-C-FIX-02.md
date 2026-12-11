# Stage XII-BATCH4-C-FIX-02｜离线探索证据来源标记修复报告

> 实施分支：`test/xii-batch4-c-fix-02`  
> 父分支 / 父提交：`test/xii-batch4-c-fix-01` / `acf1299d730745ac0c2e30047b42584d950b5820`  
> `main` 基线（未修改、未合并）：`c795116671eca35e4986c8c38813f89dac7d8079`  
> 历史报告保护：`docs/reports/Stage-XII-BATCH4-C.md` 与 `docs/reports/Stage-XII-BATCH4-C-FIX-01.md` 均完整保留未修改  
> 最终提交：单次提交 `fix(v12): preserve offline provenance for exploration evidence`（最终 SHA 见交付回执及 `git rev-parse HEAD`）

---

## 1. Git 基线与实际修改文件统计

| 类型 | 文件路径 | 实际 diff 统计（相对 `acf1299d`） | 变更职责 |
|---|---|---:|---|
| 修改 | `src/game/systems/engine.ts` | `+1 / -1` | 在线帧进 `advanceGame` 显式传递 `tickExplorationTimers(state, dt, { settledVia: 'online', now: options.now })` |
| 修改 | `src/game/systems/offlineSystem.ts` | `+1 / -1` | 离线结算 `calculateAndApplyOfflineProgress` 显式传递 `tickExplorationTimers(state, durationSec, { settledVia: 'offline', now: settlementNow })` |
| 修改 | `src/game/systems/explorationSystem.ts` | `+27 / -5` | `tickExplorationTimers` 与 `finalizeNodeCompletion` 新增可选 `{ settledVia?: 'online' | 'offline'; now?: number }`（未传时默认 `'online'`）并透传至 `settleV12ExplorationRewards` 与 `syncVolume12Progress`；完全保留 FIX-01 收紧后的 `ignoreItems: true` Boss/击杀前置校验 |
| 修改 | `src/game/systems/volume12System.ts` | `+12 / -3` | `settleV12ExplorationRewards(state, targetId, nowOrOptions?)` 支持 `number | { now?: number; settledVia?: 'online' | 'offline' }`（数字/缺省均按 `'online'` 兼容），并将解析得到的 `settledVia` 作为 `defaultSettledVia` 写入 `resolveVerifiedBatch4CCoreAndNetherworld` |
| 新增 | `src/game/stage_xii_batch4_c_fix02.test.ts` | `+279 / -0` | 新增 `FIX-C2-01` ~ `FIX-C2-05` 专项验收测试（5 项全通过） |
| 新增 | `docs/reports/Stage-XII-BATCH4-C-FIX-02.md` | 本文件 | Batch4-C-FIX-02 实施与验收独立报告 |

---

## 2. 缺陷根因与在线/离线调用链

### 2.1 修复前的问题
修复前，离线计时结算在 `calculateAndApplyOfflineProgress` 中触发 `tickExplorationTimers(state, durationSec)`，继而经过 `finalizeNodeCompletion` -> `settleV12ExplorationRewards(state, node.id)`。由于链路未携带结算来源参数，`settleV12ExplorationRewards` 硬编码 `defaultSettledVia: 'online'`，先生成 `settledVia: 'online'` 的 `Volume12CoreEvidenceRecord` 写入 `coreProgression.evidenceRecords`；随后 `offlineSystem` 再调用 `syncVolume12Progress(state, { now: settlementNow, settledVia: 'offline' })` 时，因幂等保留首次记录导致该离线生成的证据错误保留 `'online'` 来源标记。

### 2.2 修复后真实调用链

1. **在线路径**：
   `advanceGame(state, dt, options)`  
   → `tickExplorationTimers(state, dt, { settledVia: 'online', now: options.now })`  
   → `finalizeNodeCompletion(state, node, { skipItemConsume: true, settledVia: 'online', now })`  
   → `settleV12ExplorationRewards(state, node.id, { settledVia: 'online', now })`  
   → `resolveVerifiedBatch4CCoreAndNetherworld({ ..., defaultSettledVia: 'online' })`  
   → `syncVolume12Progress(state, { settledVia: 'online', now })`

2. **离线路径**：
   `calculateAndApplyOfflineProgress(state, offlineSec, options)`  
   → `tickExplorationTimers(state, durationSec, { settledVia: 'offline', now: settlementNow })`  
   → `finalizeNodeCompletion(state, node, { skipItemConsume: true, settledVia: 'offline', now: settlementNow })`  
   → `settleV12ExplorationRewards(state, node.id, { settledVia: 'offline', now: settlementNow })`  
   → `resolveVerifiedBatch4CCoreAndNetherworld({ ..., defaultSettledVia: 'offline' })`  
   → `syncVolume12Progress(state, { settledVia: 'offline', now: settlementNow })`

3. **旧调用方兼容**：
   未传递 `options` 的既有调用（`tickExplorationTimers(state, dt)`、`settleV12ExplorationRewards(state, id)`、`settleV12ExplorationRewards(state, id, numericNow)`、`investigateExplorationNode`）均继续按默认 `'online'` 结算，零破坏性变更。

---

## 3. 证据来源写入与幂等保护规则

- **仅对新生成的实证按当前结算路径落盘来源**：`resolveVerifiedBatch4CCoreAndNetherworld` 预先扫描既有的 `existingCoreProgression.evidenceRecords`；当某条 `ev_*` 记录首次产生时，记录当下透传的 `settledVia`（在线为 `'online'`，离线为 `'offline'`）与 `recordedAt`。
- **绝不批量覆盖历史来源**：一旦一条证据已存在合法 `evidenceRecords` 记录，后续无论执行多少次离线 `calculateAndApplyOfflineProgress` 还是调用 `syncVolume12Progress(..., { settledVia: 'offline' | 'online' })` / `settleV12ExplorationRewards(...)`，均优先保留原有首条记录的 `settledVia` 与 `recordedAt` 且保持数组去重长度不变。
- **在线/离线混合完成互不干扰**：在线完成节点 1（记 `'online'`）、离线完成节点 2（记 `'offline'`）时，两条证据精确保留各自产生路径的 `settledVia`；研究进度与 `P5/P6/P7` 权能状态与纯在线流程完全一致。

---

## 4. FIX-C2-01 至 FIX-C2-05 专项测试结果

测试文件：`src/game/stage_xii_batch4_c_fix02.test.ts`（`1 suite / 5 tests / 5 pass / 0 fail`）

| 用例 | 测试范围与实证断言 | 状态 |
|---|---|---|
| `FIX-C2-01` | 通过真实 `advanceGame` 完成 `node_v12_m18_perimeter_seal_telemetry`：验证 `ev_core_l1_seal_matrix` 只生成 1 条、`settledVia === 'online'`，随后多次离线 `syncVolume12Progress`、`settleV12ExplorationRewards` 与 `advanceGame` 均不复制记录、不改写 `'online'` 来源 | PASS |
| `FIX-C2-02` | 通过真实 `calculateAndApplyOfflineProgress` 离线完成同一节点 `node_v12_m18_perimeter_seal_telemetry`：验证 `ev_core_l1_seal_matrix` 只生成 1 条、`settledVia === 'offline'`，后续离线与在线同步均不重复生成或改写为 `'online'` | PASS |
| `FIX-C2-03` | 构造真实在线完成的 `ev_core_l1_seal_matrix`（`settledVia === 'online'`），之后执行真实离线结算 `calculateAndApplyOfflineProgress` 与 `syncVolume12Progress(..., { settledVia: 'offline' })`：验证不重发且历史 `'online'` 来源与原 `recordedAt` 完好保留，未被批量篡改 | PASS |
| `FIX-C2-04` | 在同一存档交替推进：在线完成 `node_v12_m18_perimeter_seal_telemetry`（`'online'`）、离线完成 `node_v12_m19_palace_anomaly_array`（`'offline'`）并连续交叉在线/离线同步；对照纯在线对照组，证明证据分别为 `'online'` / `'offline'`、数量为 2、研究进度及权能结果完全一致 | PASS |
| `FIX-C2-05` | 验证省略参数的 `tickExplorationTimers(state, dt)` 与 `settleV12ExplorationRewards(state, nodeId, ts)` 仍默认 `'online'`，同时确认旧卷大荒计时节点（`node_gw_side_hunter_signal`）与常规探索行为未受影响 | PASS |

---

## 5. 全量验证与父提交 `acf1299d` 失败集合逐项对比

所有验证命令在最终代码定稿后单通道顺序执行完成：

| 验证项 | 命令 | 父基线（`acf1299d`） | 本次结果 | 状态对比 |
|---|---|---:|---:|---|
| TypeScript 检查 | `npm run lint` | PASS | **PASS**（0 error） | 0 新增错误 |
| Vite 生产构建 | `npm run build` | PASS | **PASS**（`3.53s`，`dist/assets/index-CmjOlAd7.js`） | 0 新增错误 |
| FIX-02 专项测试（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_batch4_c_fix02.test.ts` | —（新增） | **5 pass / 0 fail**（`2.43s`） | +5 新增 PASS |
| FIX-01 专项测试（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_batch4_c_fix01.test.ts` | 4 pass / 0 fail | **4 pass / 0 fail**（`3.35s`） | 0 回归 |
| Batch4-C 专项测试（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_batch4_c.test.ts` | 8 pass / 0 fail | **8 pass / 0 fail**（`4.68s`） | 0 回归 |
| V12 全量专项（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_*.test.ts` | 231 pass / 0 fail（24 suites） | **236 pass / 0 fail**（25 suites，`122.00s`） | +5 新增 PASS，0 失败 |
| XI.17 回归全集（未进 `npm test`） | `node --import tsx --test src/game/stage_xi17*.test.ts` | 111 pass / 0 fail（16 suites） | **111 pass / 0 fail**（16 suites，`38.45s`） | 0 回归 |
| 存档安全校验 | `npm run test:save-safety` | 17 pass / 0 fail（2 suites） | **17 pass / 0 fail**（2 suites，`6.75s`） | 0 回归 |
| 历史 CSV 基线完整性 | `npm run test:historical-baselines` | 1 pass / 0 fail | **1 pass / 0 fail**（`0.25s`） | 0 回归 |
| 全量测试入口 | `npm test` | 405 tests / 378 pass / **27 fail** | 405 tests / 378 pass / **27 fail**（`188.62s`，0 skipped） | **0 新增失败** |

### 与父提交 `acf1299d` 全量失败集合逐项对比
- **父基线（`acf1299d`）失败数**：27  
- **本次（`test/xii-batch4-c-fix-02`）失败数**：27  
- **新增失败（CURR − BASE）**：`[]`（0 条）  
- **消失/跳过失败（BASE − CURR）**：`[]`（0 条）  
- **逐项一致校验**：`IDENTICAL_ORDERED: True`、`IDENTICAL_SET: True`（与父基线 27 条 Stage 18.1–18.3 R28/R29 Ledger/Combat 历史已知失败完全逐项相同）。

---

## 6. P0 / P1 / P2 / P3 最终分级与隔离声明

| 级别 | 数量 | 说明 |
|---|---:|---|
| **P0** | 0 | 无越权、无重复发证、无在线/离线权能或进度偏离 |
| **P1** | 0 | 无关键路径功能与数据损坏缺陷 |
| **P2** | 0 | 原离线探索证据 `settledVia` 错标问题已彻底闭合；FIX-01 的 Boss/击杀前置检查语义完整保留未动 |
| **P3** | 2 | 沿用父基线既有留存：① 原 Batch4-C 遗留 `randomStatBonusPct: 0.01` + `skipV12StatSnapshotBonus: true` 元数据维护性债务（运行时 0 属性增量）；② `npm test` 中由 `2ca4dc98` 继承的 27 条早期 Stage 18.1–18.3 既有失败。 |

**边界隔离声明**：本次修复仅透传探索计时结算的 `settledVia` 来源标记，未改动 P5/P6/P7 门禁条件、古地府或高原核心剧情与条件、研究门槛及交易账本、侵蚀折减规则、FIX-01 Boss 前置复核语义、Batch4-D、XII-24 祭坛终局、十祖、P8–P10、结局状态机或任何封印。
