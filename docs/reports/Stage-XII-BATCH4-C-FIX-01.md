# Stage XII-BATCH4-C-FIX-01｜归流节点计时完成前置复核修复报告

> 实施分支：`test/xii-batch4-c-fix-01`  
> 父分支 / 父提交：`test/xii-batch4-c` / `8bed64a3c7d39eeb1065588a7a121e4cf19090cb`  
> `main` 基线（未修改、未合并）：`c795116671eca35e4986c8c38813f89dac7d8079`  
> 原报告保护：`docs/reports/Stage-XII-BATCH4-C.md` 完整保留未修改  
> 最终提交：单次提交 `fix(v12): preserve boss prerequisites during timed exploration settlement`（最终 SHA 见交付回执及 `git rev-parse HEAD`）

---

## 1. Git 基线与真实 diff 统计

| 类型 | 文件路径 | 真实 diff 统计（相对 `8bed64a3`） | 变更说明 |
|---|---|---:|---|
| 修改 | `src/game/systems/explorationSystem.ts` | `+13 / -3`（16 行） | 将 `isNodePrereqMet` 的 `ignoreItemsAndKills` 拆分为 `ignoreItems` / `ignoreKills`（保留旧 `ignoreItemsAndKills` 向后兼容），并将 `tickExplorationTimers` 对 `xii_` 节点的前置复核从 `ignoreItemsAndKills: true` 收紧为 `ignoreItems: true` |
| 新增 | `src/game/stage_xii_batch4_c_fix01.test.ts` | `+476 / -0`（476 行） | 新增 `FIX-C-01` ~ `FIX-C-04` 定向验收与回归测试 |
| 新增 | `docs/reports/Stage-XII-BATCH4-C-FIX-01.md` | 本文件 | 本次定向修复与验收独立报告 |

---

## 2. 缺陷根因与复现路径

### 2.1 根因定位
- 在父提交 `8bed64a3` 的 `src/game/systems/explorationSystem.ts` 中：
  1. `isNodePrereqMet(state, node, options)`（第 438–548 行）仅接收 `{ ignoreItemsAndKills?: boolean; ignoreOnMap?: boolean }`，并将 `node.requiredDefeatedBossId`、`node.requiredKills` 与 `node.requiredItems` 三类前置合并置于 `if (!options?.ignoreItemsAndKills)` 分支内部。
  2. `tickExplorationTimers(state, dt)`（第 1279–1289 行）在推进或完成 `node.mapId.startsWith('xii_')` 的计时观摩节点前，原设计意在避免重复校验“计时开始时已消耗的道具 (`requiredItems`)”，于是传入 `{ ignoreItemsAndKills: true, ignoreOnMap: true }`。
  3. 该传参连带跳过了 `requiredDefeatedBossId` 与 `requiredKills` 校验。对于归流节点 `node_v12_h04_netherworld_core_conduit`（明确定义 `requiredDefeatedBossId: 'v12_boss_netherworld_sovereign'`），一旦未击败轮回镇魂帝的状态下 `exploration.activeTimers['node_v12_h04_netherworld_core_conduit']` 被直接注入或篡改，到达完成时刻后 `tickExplorationTimers` 会跳过 Boss 击败检查，继续执行 `finalizeNodeCompletion`，导致违规写入 `completedNodes`、授予 `flag_v12_netherworld_returned_to_core`、生成 `ev_netherworld_core_return_sync` 并推进暗线至 `returned_to_core`。

### 2.2 复现路径
1. 准备合法 `P6` 状态：L1 外围四节点已完成、取得 `P6`、古地府 `H01`–`H04` 节点及谜题完成且 `flag_v12_netherworld_evidence_verified` 存在，但 `state.defeatedBosses` 中不包含 `v12_boss_netherworld_sovereign`。
2. 此时正常启动入口 `startTimedExploration(state, 'node_v12_h04_netherworld_core_conduit')` 会因为调用完整 `isNodePrereqMet(state, node)` 而正确拒绝。
3. 但若 `state.exploration.activeTimers.node_v12_h04_netherworld_core_conduit` 已存在临近完成的计时器记录（例如存档篡改注入），经在线 `advanceGame` 或离线 `calculateAndApplyOfflineProgress` 调用 `tickExplorationTimers` 时，原 `{ ignoreItemsAndKills: true }` 绕过了 `requiredDefeatedBossId` 检查并完成节点。

---

## 3. 修复前后计时完成校验差异

| 检查项 | 修复前（`8bed64a3`） | 修复后（`test/xii-batch4-c-fix-01`） |
|---|---|---|
| `isNodePrereqMet` 选项模型 | `{ ignoreItemsAndKills?: boolean; ignoreOnMap?: boolean }` | `{ ignoreItemsAndKills?: boolean; ignoreItems?: boolean; ignoreKills?: boolean; ignoreOnMap?: boolean }`（完全保留旧选项兼容） |
| `tickExplorationTimers` 对 `xii_` 传入选项 | `{ ignoreItemsAndKills: true, ignoreOnMap: true }` | `{ ignoreItems: true, ignoreOnMap: true }` |
| `requiredItems`（计时开始已消耗道具） | 忽略（不要求再次持有） | 忽略（不要求再次持有） |
| `requiredDefeatedBossId`（如 `v12_boss_netherworld_sovereign`） | **误跳过** | **严格复核（Fail-Closed）** |
| `requiredKills`（非可重复击杀前置） | **误跳过** | **严格复核（Fail-Closed）** |
| `requiredNodes` / `requiredFlags` / `requiredQuestsClaimed` / V12 权能 | 严格复核 | 严格复核 |
| 非法条件触发处理 | 计时继续并在到期时完成发奖 | 立即 `delete timers[nodeId]` 清理计时器，不写 `completedNodes`、不发奖、不授旗标/证据、不推进 `returned_to_core`、不触发 P6→P7 |
| 其他 `ignoreItemsAndKills: true` 辅助/UI/可重复调用方与旧卷门禁 | 保持原行为 | 零改动，门槛与原语义完全一致 |

---

## 4. FIX-C-01 至 FIX-C-04 专项测试与在线/离线实证

测试文件：`src/game/stage_xii_batch4_c_fix01.test.ts`（`1 suite / 4 tests / 4 pass / 0 fail`）

| 用例 | 测试入口与实证结论 | 状态 |
|---|---|---|
| `FIX-C-01` | 合法 P6、L1 四项与 H01–H04 前置及 `flag_v12_netherworld_evidence_verified` 齐全但缺失 `v12_boss_netherworld_sovereign`：向 `activeTimers` 注入濒临完成 `node_v12_h04_netherworld_core_conduit` 并经在线 `advanceGame` 推进后，计时器被立即清理；`completedNodes` 无该节点、`flag_v12_netherworld_returned_to_core` 未写入、未生成 `ev_netherworld_core_return_sync`、`coreReturnVerified === false`、`netherworldDarkLine.stage !== 'returned_to_core'`、`authorityLevel` 保持 `P6` 且不能晋升 `P7` | PASS |
| `FIX-C-02` | 同款 P6 状态补齐 `v12_boss_netherworld_sovereign` 合法击败记录后，经 `startTimedExploration` + `advanceGame` 推进 22s 正常完成归流节点，写入 `flag_v12_netherworld_returned_to_core`，生成唯一 `ev_netherworld_core_return_sync`（1 条），`stage === 'returned_to_core'`；再次调用 `tickExplorationTimers` / `settleV12ExplorationRewards` / `syncVolume12Progress` 均不重复生成证据 | PASS |
| `FIX-C-03` | 分别走真实在线入口 `advanceGame` 与真实离线入口 `calculateAndApplyOfflineProgress`：① 缺失 Boss 时两条路径均清除注入计时器、零 `completedNodes`/旗标/证据、不推进至 `returned_to_core`；② 合法击败 Boss 后两条路径经真实 `startTimedExploration` + 在线/离线结算均正常完成并生成等价唯一 `ev_netherworld_core_return_sync`；③ 两条路径重复推进/重复结算均不重复发放证据 | PASS |
| `FIX-C-04` | ① 验证大荒 `node_gw_side_hunter_signal` 在开始消耗 `requiredItems` 至库存归 `0` 后完成计时不再要求持有；② 验证 `isNodePrereqMet(..., { ignoreItems: true, ignoreOnMap: true })` 精确忽略道具但阻断缺 Boss；③ 验证 V12 普通计时节点 `node_v12_m01_ferry_anomaly` 与 Batch4-C L1/L2/L3 链路不变，且 L3 `node_v12_m21_severed_vein_topology` 在 P6 下即便注入 `activeTimers` 仍被阻断清理，合法升至 P7 后正常完成且不自动授予 P8 | PASS |

---

## 5. 本次全部执行测试汇总与全量失败集合对比

所有检查在最终代码定稿后单通道顺序实测完成：

| 测试 / 检查项 | 命令 | 父基线（`8bed64a3`） | 本次修复结果 | 变化说明 |
|---|---|---:|---:|---|
| TypeScript 检查 | `npm run lint` | PASS | **PASS**（0 error） | 无新增 |
| Vite 生产构建 | `npm run build` | PASS | **PASS**（`3.72s`，产物 `4,925.36 kB`） | 无新增 |
| FIX-01 专项测试（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_batch4_c_fix01.test.ts` | —（新增） | **4 pass / 0 fail**（1 suite，`3.14s`） | +4 新增 PASS |
| Batch4-C 专项测试（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_batch4_c.test.ts` | 8 pass / 0 fail | **8 pass / 0 fail**（1 suite，`4.67s`） | 0 回归 |
| V12 全量专项（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_*.test.ts` | 227 pass / 0 fail（23 suites） | **231 pass / 0 fail**（24 suites，`118.21s`） | +4 新增 PASS，0 失败 |
| XI.17 回归全集（未进 `npm test`） | `node --import tsx --test src/game/stage_xi17*.test.ts` | 111 pass / 0 fail（16 suites） | **111 pass / 0 fail**（16 suites，`38.94s`） | 0 回归 |
| 存档安全校验 | `npm run test:save-safety` | 17 pass / 0 fail（2 suites） | **17 pass / 0 fail**（2 suites，`6.83s`） | 0 回归 |
| 历史 CSV 基线完整性 | `npm run test:historical-baselines` | 1 pass / 0 fail | **1 pass / 0 fail**（`0.26s`） | 0 回归 |
| 全量测试入口 | `npm test` | 405 tests / 378 pass / **27 fail** | 405 tests / 378 pass / **27 fail**（`192.64s`，0 skipped） | **0 新增失败** |

### 与父提交 `8bed64a3` 全量失败集合逐项对比
- **父基线 `8bed64a3` 失败数量**：27
- **本次修复分支失败数量**：27
- **本次新增失败（CURR − BASE）**：`[]`（0 条）
- **缺失/跳过基线失败（BASE − CURR）**：`[]`（0 条）
- **逐项一致性**：`IDENTICAL_ORDERED: True` / `IDENTICAL_SET: True`（与父基线 27 条 Stage 18.1–18.3 R28/R29 Ledger/Combat 历史已知失败完全一致）。

---

## 6. 原报告 `Stage-XII-BATCH4-C.md` 两项记录核查与补充说明

遵循不可覆写历史报告的原则，`docs/reports/Stage-XII-BATCH4-C.md` 保持原样未修改，以下两项核查结论在本修复报告中正式留档：

1. **原报告 P2 兼容妥协留存状态（降级为 P3 维护性债务）**：
   - Batch4-C 新增的 5 个认知/归流探索节点保留了 `rewards.randomStatBonusPct: 0.01` 元数据以满足历史 `stage_xi17_explore_stat_reward.test.ts` 第 92 行对所有 `node_v12_*` 节点的静态元数据检查；同时携带 `skipV12StatSnapshotBonus: true` 使 `grantExplorationRewards` 跳过任何永久属性快照发放（实际属性增量严格为 `0`），并在 `ExplorationView.tsx` 隐藏对应属性增益预览。本修复未扩大修改该部分，暂以 P3 维护性债务留档。
2. **原报告测试文件行数统计偏差纠偏**：
   - 原报告第 2 节表格将新增文件 `src/game/stage_xii_batch4_c.test.ts` 的变更统计误记为 `+1070 / -0`；经 `git show --stat 8bed64a3 -- src/game/stage_xii_batch4_c.test.ts` 核对，真实 Git diff 统计为 **`+768` insertions（`768` 行）**。此处特予澄清记录，原报告不作覆盖修改。

---

## 7. P0 / P1 / P2 / P3 最终分级与隔离声明

| 级别 | 数量 | 说明 |
|---|---:|---|
| **P0** | 0 | 无越权完成归流节点、无越权授予 P7/P8、无在线/离线分裂 |
| **P1** | 0 | `tickExplorationTimers` 的 Boss/击杀前置漏检已完全闭合 |
| **P2** | 0 | 原计时器前置复核 P2 缺陷（`node_v12_h04_netherworld_core_conduit`）已在本次 FIX-01 修复关闭 |
| **P3** | 2 | ① 上述原报告记录的 `randomStatBonusPct: 0.01` + `skipV12StatSnapshotBonus: true` 共存维护性债务（运行时 0 属性增益）；② 父基线继承的 `npm test` 27 条 Stage 18.1–18.3 既有失败（非本次引入）。另注：`offlineSystem.ts` 先调用 `tickExplorationTimers` 完成计时奖励归档（`settleV12ExplorationRewards` 默认记 `settledVia: 'online'`），而后调用 `syncVolume12Progress(..., { settledVia: 'offline' })`，因属非本修范围既有细节且证据内容与幂等性完全一致，未扩大范围修改。 |

**范围隔离声明**：本次修复严格限定于修复 `tickExplorationTimers` 计时完成阶段的前置校验行为，未改动 P5/P6/P7 权能门禁条件、三研究门槛、`daoTraceInsight` 90/103 门槛、古地府或核心三层剧情与数值、侵蚀折减、Batch4-D、XII-24 祭坛终局、十祖、P8–P10、结局状态机或任何封印状态。
