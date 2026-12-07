# Stage XII-BATCH3-3A2-R2｜主动研究操作次数实证与最终防伪整改交付报告

## 一、固定基线与分支保护说明

- **项目仓库**：`https://github.com/deppinthesky128/wdcs-guaji`
- **固定上游源码基线**：`test/xii-batch3-3a2-r1 @ 321e275935394a3bcdaea2acebce7b6aa7cd3b5e`
- **本阶段整改分支**：`test/xii-batch3-3a2-r2`（直接自 `321e275935394a3bcdaea2acebce7b6aa7cd3b5e` 创建）
- **保护与范围约束**：
  - 未修改、未合并 `main`；
  - 未覆盖或修改历史报告 [Stage-XII-BATCH3-3A2.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A2.md) 与 [Stage-XII-BATCH3-3A2-R1.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A2-R1.md)；
  - 未触碰、未暂存工作区既有脏 CSV（`STAGE18_*.csv`）或无关未跟踪报告目录；
  - 全部第十二卷既定冻结规则保持不变：`P0–P10` 权限规格、`+1` 单向状态机、`setV12AuthorityLevel` 生产封锁、`M_realm(300) × M_gear(12.5) × M_sys(1.62) <= 6075.0`、`V11` 固定基准快照、`η_mech` 机制隔离、`v12ScalingSystem` 兼容、`REALMS.length === 30` / `realmIndex === 29`、Schema 9 / WDCS1 / 6 槽位及 Mod 默认关闭与冻结机制。

---

## 二、实际变更文件清单

### 2.1 生产代码（6 个文件）

| 文件路径 | 变更内容 |
|---|---|
| [types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) | 新增顶层交易凭证接口 `Volume12ResearchActionTransaction`；在 `GameState` 与 `ModPackSaveBucket` 顶层新增 `v12ResearchTransactions?: Volume12ResearchActionTransaction[]`（独立于 `Volume12State` 存储）。 |
| [volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts) | 导入 `Volume12ResearchActionTransaction` 并扩展 `Volume12AnlanEvidenceContext`，补充 `codexItems`、`researchTransactions` 与 `hasExplicitResearchTransactions` 实证上下文。 |
| [volume12System.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) | 新增 `sanitizeV12ResearchTransactions`；扩展 `V12AuthorityEvidenceInput` / `V12VerifiedAuthorityEvidence` 承载 `verifiedActionCounts` 与 `verifiedResearchTransactions`；彻底移除 `resolveVerifiedV12AuthorityEvidence` 对原始 `researchActionCounts` 的直接信任，改为严格校验证明链；升级 `advanceV12ResearchTrack` 为全量快照 + 原子扣除校验 + 失败全回滚 + 事务后置一致性自检的唯一发证入口；在 `cloneVolume12State`、`extractV12AuthorityEvidenceFromState`、`reconcileV12AuthorityProgress` 与 `getV12ResearchActionStatus` 全线对齐实证交易台账。 |
| [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) | 在 `createInitialGameState` 初始化 `v12ResearchTransactions: []`，并在 `parseSaveJson` 反序列化及校准入口清洗并透传 `codexItems`、`v12ResearchTransactions` 与 `hasExplicitResearchTransactions`。 |
| [modSaveMigration.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts) | 在 `migrateModSaveBucket` 与 `migrateGameStateModSchema` 完整迁移和透传 `v12ResearchTransactions`、`hasExplicitResearchTransactions` 与 `modCodexItems`。 |
| [characterAppearanceSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts) | 在 `snapshotModSaveBucket` 归档及 `toggleModPack` 停用（清理顶层 `state.v12ResearchTransactions`）/ 启用（还原并按当前实证校准）链路同步透传交易凭证与图鉴物品列表。 |

### 2.2 测试与交付文档（3 个文件）

| 文件路径 | 变更类型 | 变更内容 |
|---|---|---|
| [v12TestHelpers.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/testHelpers/v12TestHelpers.ts) | 修改（仅测试夹具） | 移除绕过交易的 `setMinActionRuns`，改为 `addResSrc` 同步自然研究点数并使用 `runMissingResearchAction` 先推进 `P8`/`P9` 前置权能再授材调用真实 `advanceV12ResearchTrack`（仅测试夹具使用，零生产引用）。 |
| [stage_xii_batch3_3a2_r2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a2_r2.test.ts) | 新增 | 覆盖 3A2-R2 全部 12 项主动研究交易防伪、回滚原子性、去重截断、全介质持久化与旧档兼容测试（`3A2-R2-01` 至 `3A2-R2-12`）。 |
| [Stage-XII-BATCH3-3A2-R2.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A2-R2.md) | 新增 | 本整改交付报告。 |

---

## 三、主动研究操作实证架构与防伪闭环

### 3.1 六类主动研究操作的独立顶层交易凭证

面向全部六类主动耗材研究操作（`act_res_pri_l1_analysis`、`act_res_pri_l2_analysis`、`act_res_pri_l2_deep_synthesis`、`act_res_rev_seal_analysis`、`act_res_rev_final_cut`、`act_res_con_final_synthesis`），在 `Volume12State` 之外的 `GameState.v12ResearchTransactions`（及 Mod 停用期档案桶 `ModPackSaveBucket.v12ResearchTransactions`）建立不可随意冒名顶替的交易凭证账本：

- 每笔 `Volume12ResearchActionTransaction` 完整记录：`txId`、`actionId`、`runIndex`（按动作从 `1` 起严格递增连号）、`track`、`beforePct`、`afterPct`、`pctDelta`、`deductedItems`（每项材料精确记录 `itemId`、`count`、`beforeQty`、`afterQty`）、`timestamp`、`authorityLevelAtExecution` 及 `executionSource === 'advanceV12ResearchTrack'`。

### 3.2 `advanceV12ResearchTrack` 唯一原子发证与回滚保证

- **拒绝外部预置完成声明**：`advanceV12ResearchTrack(state, actionId)` 仅接收 `(state, actionId)` 两个参数，不接收任何外部完成结果、次数增量或预置交易对象。
- **全量前置状态快照与回滚**：执行前对 `inventory`、`v12ResearchTransactions`、`researchProgress`、`researchActionCounts`、`primordialResearch` 与 `codex.items` 建立深度快照；进入后依次检查：
  1. 动作定义合法性与当前实证已完成次数 `< maxRuns`；
  2. 实时权能等级达到 `VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY[actionId]`（`P1`/`P3`/`P5`/`P7`）；
  3. 前置节点与前置研究百分比满足（含 L2/终局前置）；
  4. 材料持有总量充足。
- **精确扣除差额与防重校验**：调用 `removeItemFromInventory` 逐项扣减后，逐项核验 `afterQty === beforeQty - cost.count` 与正向整数扣除；如任一步骤失败或发现 `afterQty` 异常（含背包畸形负数量叠加）或发生重复 `(actionId, runIndex)` 碰撞，立即调用 `rollback()` 恢复全部库存与状态，确保**零材料丢失、零半截进度、零幻影交易凭证**。
- **后置实证自检与双真源收敛**：生成唯一 `txId`、推进研究轨道并写回校准后计数后，当场重跑 `resolveVerifiedV12AuthorityEvidence` 验证本笔交易已确认为有效且 `verifiedActionCounts[actionId] === nextRunIndex`（否则整笔回滚），最后执行 `tryAdvanceV12AuthorityStep` 与 `syncVolume12Progress` 收敛。

### 3.3 `resolveVerifiedV12AuthorityEvidence` 与 `reconcileV12AuthorityProgress` 裁决

- `resolveVerifiedV12AuthorityEvidence(input)` **完全忽略** `input.researchActionCounts`（不再将其作为次数来源或增益上限依据）。
- 对候选 `v12ResearchTransactions` 执行逐项校验与单向连号认证：
  1. 必须命中六类官方主动研究动作定义且 `executionSource === 'advanceV12ResearchTrack'`；
  2. 执行时记录的权能等级必须满足该动作的最低权能要求，且动作涉及的前置节点/当前已核验实证进度达到 `minTrackPct`；
  3. 对应动作每项耗材在 `deductedItems` 中 1:1 精确吻合 `costItems` 且 `beforeQty - afterQty === count`、`afterQty >= 0`，同时材料物品 ID 存在于可信 `codexItems` 归属佐证中；
  4. 按 `txId` 与 `(actionId, runIndex)` 严格去重，并要求同一动作 `runIndex` **从 `1` 起严格连续**（遇到断链 `gap`、倒退时间戳或非连续 `beforePct`，自断链位置起截断丢弃后续无效尾部），最高不得超过 `maxRuns`。
- `cloneVolume12State` 与 `reconcileV12AuthorityProgress` 均主动将裁剪后的有效集合覆盖回 `state.v12ResearchTransactions`，并用 `verifiedActionCounts` 校准覆盖 `v12.researchActionCounts`；`getV12ResearchActionStatus` 与 `P9`/`P10` 权限检查器亦统一仅读取 `verifiedActionCounts` 与 `verifiedResearchProgress`。

---

## 四、全链路持久化、旧档迁移影响披露与安全边界

1. **全介质一致持久化与防绕过**
   - `JSON`（`serializeGameStateToJson` / `parseSaveJson`）、`WDCS1`（`exportEncryptedSave` / `importEncryptedSave`）、`6 槽位本地存储`（`trySaveGameToSlot` / `loadSaveSlot`）以及 `Mod 停用 -> 启用` 均完整携带、清洗与恢复 `v12ResearchTransactions`。
   - 单独删除 `v12ResearchTransactions` 而保留 `researchActionCounts`、或将 `researchActionCounts` 向上/向下篡改，在内存复核、`cloneVolume12State`、`reconcileV12AuthorityProgress` 与读档流程中均会立即以真实有效交易凭证计数为准并重新校准 `researchActionCounts`（无法超上限或额外白嫖次数）。

2. **旧档迁移策略与影响披露**
   - 对未携带 `v12ResearchTransactions` 的历史存档（含 Schema 9 与 `3A2-R2` 之前仅保存原始 `researchActionCounts` 的旧档）：
     - 系统**不再**将未实证的原始 `researchActionCounts` 视作可信主动研究次数或用来达成 `P9`/`P10`；在加载/校准后，其未附带交易凭证的 `researchActionCounts` 会被实证校准归零。
     - 通过探索节点、解密、任务与剧情获得的合法自然研究源（`researchSourcesRecorded`）与保守协同历史研究（`computeCorroboratedLegacyResearchSummary`）完整保留，且绝不自动补满 `100%`。
     - 若玩家历史旧档尚处 `P8`/`P9` 且此前未生成独立交易凭证，可持有对应消耗品通过正常研发操作入口 `advanceV12ResearchTrack` 重新完成研究并生成可验证交易凭证。

3. **数值基线与纯客户端安全边界**
   - 本阶段未变更 `M_realm`、`M_gear`、`M_sys`、`η_mech` 与 `H02-01` 白名单过滤逻辑，`REALMS.length === 30`、`realmIndex === 29` 保持严格成立。
   - **纯客户端安全边界诚实说明**：本次整改已彻底封死通过修改 `Volume12State.researchActionCounts`、伪造完成声明、重复注入交易、删凭证留计数、篡改计数值以及提交缺失材料/图鉴/权能前置交易来套取研究进度与 `P9`/`P10` 的问题；因本作为纯前端本地存档架构，不含服务端签名私钥，若攻击者在本地 JSON 中同时全量伪造完整世界真相、物品图鉴与连续合法交易字段，纯客户端无法实现密码学级防篡改。

---

## 五、历史测试夹具变更说明

- 除新增专项回归套件 [stage_xii_batch3_3a2_r2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a2_r2.test.ts)（`12` 项测试）外，本次仅更新测试辅助器 [v12TestHelpers.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/testHelpers/v12TestHelpers.ts)：
  - 移除旧的 `setMinActionRuns` 伪造计数器辅助，改为在 `addResSrc` 录入合法自然源时按官方自然源表累加对应研究进度，并在 `testPrepareV12AuthorityEvidenceUpTo` 的 `P9`/`P10` 阶梯先将权能推至对应前置阶位，再通过 `addItemToInventory` + `advanceV12ResearchTrack` 执行真实交易生成完整凭证；
  - 其余全部 8 个第十二卷历史测试文件**零修改直接通过**。

---

## 六、实测验证与基线对比

| 检查项目 | 执行命令 | 实测结果 |
|---|---|---|
| 生产代码隔离检查 | `! rg -n "testHelpers\|v12TestHelpers" src/components src/App.tsx src/game/systems src/game/data` | 退出码 `0`（生产源码零导入测试夹具） |
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | 退出码 `0`（零类型错误） |
| 前端生产构建 | `npx vite build` | 退出码 `0`（构建成功） |
| 3A2-R2 专项防伪套件 | `npx tsx --test src/game/stage_xii_batch3_3a2_r2.test.ts` | `1` 个套件、`12` 项测试：`12` 通过、`0` 失败 |
| 第十二卷全系列 9 个套件 | `npx tsx --test src/game/stage_xii_*.test.ts` | `9` 个套件、`80` 项测试：`80` 通过、`0` 失败 |
| 第十一卷专项回归组 | `npx tsx --test src/game/stage_xi17_*.test.ts` | `16` 个套件、`111` 项测试：`111` 通过、`0` 失败 |
| 全仓 `npm test` 基线对比 | `npm test` | 总计 `405` 项：`378` 通过、`27` 失败（全部 27 项均为上游 `321e2759` 既有 `engine.test.ts:243` 与 `stage18*.test.ts` Stage 18.x 数值/合成/平衡历史失败，**零新增回归**） |
