# Stage XII-BATCH3-3A4-4-R1｜全局只读门禁遗漏定向修复实施报告

> 任务性质：**P1 定向源码修复（TARGETED IMPLEMENTATION）**  
> 修复目标：关闭 `3A4-4-AUDIT-01` 确认的 **`P1-01`**（`corruption_ending` 全局只读终局存档下 V1–V11 NPC 探索、任务交互及公开领域 API 绕过全局只读门禁），并完成全仓相邻入口扫描与双层门禁闭环。  
> 本阶段不自行宣布 3A4 全部 PASS，提交报告后等待独立复审。

---

## 一、Git 基线与交付范围核验

| 项目 | 数值 | 说明 |
|---|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` | — |
| 实施分支 | `test/xii-batch3-3a4-4-r1` | 基于审计分支 `7d13f5c` 创建 |
| 实际父提交（审计报告提交） | `7d13f5c69fd1727291a465d6dcd330a5b48495e9` | 完整保留 `docs/reports/Stage-XII-BATCH3-3A4-4-AUDIT-01.md` |
| 固定源码基线（`test/xii-batch3-3a4-3-r1`） | `3230355f7f92cec8b5285bc70e9273d104fcccf7` | 仅与 `7d13f5c` 相差 1 份只读审计报告，源码完全一致 |
| 固定设计冻结（R16） | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` | 零改动 |
| 远端 `main` 基线 | `c795116671eca35e4986c8c38813f89dac7d8079` | 未修改、未合并、未推送 |

### 严格禁区合规声明
- 未修改 `resolveV12AuthoritativeEndingState`、`checkStep2BCrossFieldConsistency`、`commitV12OnlineCorruption100Lock` 的 R16 权威规则；
- 未修改在线/离线侵蚀公式、时间水位线、离线 60 上限、生命周期时间锚点、`R29` 13 阶被动抗蚀及 `0.85` 上限；
- 未修改六槽位存档格式、Schema 9、WDCS1 加密格式、`terminalLock`/primary/backup 持久化协议；
- 未修改 `REALMS.length === 30`、D04 `OfflineReport`、V11/V12 剧情/NPC/数值配置；
- 未顺手实施 `P2-01`（UI 视觉禁用态单独保留）；
- 未覆盖、删除或修改任何历史报告与 CSV。

---

## 二、源码与测试文件变更清单

| 文件路径 | 变更类型 | 变更摘要 |
|---|---|---|
| `src/game/systems/appActionTransaction.ts` | 新增 | 提取最小可测试事务辅助模块：提供 `createGuardedStateActionExecutor`（与 `App.tsx` `applyStateAction` 等价的 Stage A/Stage B 门禁契约）及 `executeNpcExplorationTransaction`、`executeTalkQuestNpcTransaction`、`executeInvestigateNodeTransaction`、`executeStartTimedExplorationTransaction`（零 `Date.now()` 硬编码） |
| `src/App.tsx` | 修改 | 1) 为 `applyStateAction` 扩展向后兼容的可选参数 `operationLabel` 与 `onBlocked`；2) 新增 `runGuardedActionResult` 复用 `applyStateAction(..., { persist: true })`；3) 将 `handleNpcExplorationAction`、`handleTalkQuestNpc`、`handleInvestigateNode`、`handleStartTimedExploration` 以及同区块其余 14 个直接克隆 `latestStateRef.current` 的事件处理器全部收敛至 `applyStateAction` 统一门禁 |
| `src/game/systems/explorationSystem.ts` | 修改 | 在 `interactNpcForExploration` 与 `tickExplorationTimers` 入口首行接入 `checkGlobalStateMutationAllowed`（覆盖 V1–V12 全部节点，保留 V12 `checkV12OperationAuthority` 权限检查） |
| `src/game/systems/questSystem.ts` | 修改 | 在 `interactNpcForQuest`、`acceptQuest`、`autoOfferMainQuests`、`notifyQuestEvent`、`grantPlayerXp`、`grantActivePetXp`、`syncUnlockedMaps`、`syncQuestProgress`、`checkAndGrantAchievements`、`checkAndGrantPets`、`catchUpOwnedPetsToPlayerLevel` 入口首行接入 `checkGlobalStateMutationAllowed` |
| `src/game/stage_xii_batch3_3a4_4_r1.test.ts` | 新增 | 6 组专项回归测试（A–F），基于 `enterVolume12` + `settleV12CorruptionExposure` 真实在线侵蚀 100 锁定夹具，覆盖 NPC 探索、NPC 任务、任务事件与经验、App UI 提交事务、`terminalPersisted === false` 持久化失败边界与全状态深度零变更断言 |
| `docs/reports/Stage-XII-BATCH3-3A4-4-R1.md` | 新增 | 本阶段实施报告 |

---

## 三、每个修复入口的门禁位置与调用边界

### 3.1 `src/App.tsx`（UI 提交层）
- **统一门禁入口**：`applyStateAction`（`src/App.tsx` Stage A 前置调用 `checkGlobalSaveWriteAccess(latestStateRef.current, actionNow, operationLabel)`，拒绝时零克隆、零领域调用、零 `latestStateRef.current` / `setGameState` 更新、零 `persistIfFormal` 写入；Stage B 保持既有首次在线 100 终局锁定与强制落盘逻辑）。
- **核心 NPC 与探索回调**：
  - `handleNpcExplorationAction` -> `executeNpcExplorationTransaction(applyStateAction, ...)`：门禁位于自动切图、中止战斗与 `interactNpcForExploration` 之前；
  - `handleTalkQuestNpc` -> `executeTalkQuestNpcTransaction(applyStateAction, ...)`：门禁位于自动切图、中止战斗与 `interactNpcForQuest` 之前；
  - `handleInvestigateNode` -> `executeInvestigateNodeTransaction(applyStateAction, ...)`：门禁位于自动切图、中止战斗与 `investigateExplorationNode` 之前；
  - `handleStartTimedExploration` -> `executeStartTimedExplorationTransaction(applyStateAction, ...)`：门禁位于自动切图、中止战斗与 `startTimedExploration` 之前。
- **同区块其余 14 个原绕过 `applyStateAction` 的处理器**：全部通过 `runGuardedActionResult` 收敛至 `applyStateAction(..., { persist: true })`，彻底消除 `App.tsx` 中无门禁的 `structuredClone(latestStateRef.current)` 提交路径。

### 3.2 `src/game/systems/explorationSystem.ts`（探索领域层）
- `interactNpcForExploration`：入口首行接入 `checkGlobalStateMutationAllowed(state, 'NPC探索交互')`，位于 `isModEnabled`、`checkV12OperationAuthority`、`ensureExplorationState` 及 `grant_item` / `complete_dialogue` / `handin_items` / `finalizeNodeCompletion` 之前；通过后仍保留 `node.mapId.startsWith('xii_')` 的 `checkV12OperationAuthority` 校验。
- `tickExplorationTimers`：入口首行接入 `checkGlobalStateMutationAllowed(state, '推进探索计时')`，位于 `ensureExplorationState` 与计时器自增 / `finalizeNodeCompletion` 之前。

### 3.3 `src/game/systems/questSystem.ts`（任务与经验领域层）
- `interactNpcForQuest`：入口首行接入 `checkGlobalStateMutationAllowed(state, 'NPC任务交谈')`，位于 `notifyQuestEvent`、`discoveredClues`、`grantPlotFlag`、`xiCivilizationProgress` 与 `appendLog` 之前；通过后仍保留 `def.id.startsWith('q_v12_')` 的 `checkV12OperationAuthority` 校验。
- `acceptQuest`：入口首行接入 `checkGlobalStateMutationAllowed(state, '接取任务')`，位于 `state.quests[questId]` 写入、`syncQuestProgress` 与 `appendLog` 之前。
- `autoOfferMainQuests`：入口首行接入 `checkGlobalStateMutationAllowed(state, '自动接取主线任务')`，在批量遍历接取前直接返回 `0`。
- `notifyQuestEvent`：入口首行接入 `checkGlobalStateMutationAllowed(state, '推进任务事件')`，防止锁定态进度、状态与日志变化；正常存档内部结算（战斗、采集、炼制、穿戴、突破、探索、解谜、交谈）均正常放行。
- `grantPlayerXp`：入口首行接入 `checkGlobalStateMutationAllowed(state, '发放角色经验')`，防止锁定态等级、经验、属性点、气血真气、日志与宠物追赶变化。
- `grantActivePetXp`：入口首行显式接入 `checkGlobalStateMutationAllowed(state, '发放灵兽经验')`，其底层委托函数 `grantActivePetXpFromKill` 首行亦保持既有 `checkGlobalStateMutationAllowed(state, '结算灵兽经验')` 双重防护。
- `syncUnlockedMaps` / `syncQuestProgress` / `checkAndGrantAchievements` / `checkAndGrantPets` / `catchUpOwnedPetsToPlayerLevel`：入口首行均接入 `checkGlobalStateMutationAllowed`，封闭直接公开 API 调用的旁路写入；正常存档与开档初始化流程（`createInitialGameState`）不受影响。
- **保留为无门禁低层/读档归一化工具的清晰边界**：
  - `appendLog`：纯低层日志写入工具，由受保护上层与 `volume12System.ts` 终局锁定日志本身调用；
  - `normalizePetsState`：存档加载与 Schema 迁移必需的数据结构归一化函数（`saveSystem.ts` 读档期需对锁定档执行 BigInt/字段规范化）。

---

## 四、全仓相邻入口扫描结果

### 4.1 `src/game/systems/explorationSystem.ts` 导出函数全量扫描

| 导出函数名 | 是否直接修改 GameState | 全局只读门禁 | 门禁位置 | 统一事务保护 | 最终处理结论 |
|---|---|---|---|---|---|
| `interactNpcForExploration` | 是 | **本次补齐** | 首次写入前（首行） | `App.tsx` `applyStateAction` | **已修复（双层门禁）** |
| `tickExplorationTimers` | 是 | **本次补齐** | 首次写入前（首行） | `engine.ts` / `offlineSystem.ts` | **已修复（双层门禁）** |
| `startTimedExploration` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `applyStateAction`（本次补齐） | **已闭环（补齐 UI 门禁）** |
| `investigateExplorationNode` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `applyStateAction`（本次补齐） | **已闭环（补齐 UI 门禁）** |
| `revealPuzzleHint` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `applyStateAction`（本次补齐） | **已闭环（补齐 UI 门禁）** |
| `submitPuzzleAttempt` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `applyStateAction`（本次补齐） | **已闭环（补齐 UI 门禁）** |
| `triggerSecretRealmEncounter` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `applyStateAction`（本次补齐） | **已闭环（补齐 UI 门禁）** |
| `startKunpengAgilityTrial` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `applyStateAction`（本次补齐） | **已闭环（补齐 UI 门禁）** |
| `submitKunpengAgilityWave` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `applyStateAction`（本次补齐） | **已闭环（补齐 UI 门禁）** |
| `startRepeatablePatrol` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `mutateGame` | 已有双层门禁，无需修改 |
| `claimRepeatablePatrol` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `mutateGame` | 已有双层门禁，无需修改 |
| `ensureExplorationState` | 惰性补齐空容器 | 否（只读查询共用） | — | 不单独推进进度 | 保持为结构补齐助手 |
| `resolvePlotFlagInfo` / `describePlotFlagRequirement` / `resolvePlotFlagDestination` / `resolveNodeFirstPrereqDestination` / `createInitialExplorationState` / `formatCountdownMmSs` / `formatObservationDuration` / `getPuzzleProgress` / `isMapABComplete` / `isHiddenNodeRevealed` / `isNodePrereqMet` / `isMapMainExplorationComplete` / `getMapExplorationStatus` / `getNpcExplorationActions` / `getRepeatableNodeStatus` | 否（纯查询/格式化） | 不适用 | — | — | 只读查询函数，无需门禁 |

### 4.2 `src/game/systems/questSystem.ts` 导出函数全量扫描

| 导出函数名 | 是否直接修改 GameState | 全局只读门禁 | 门禁位置 | 统一事务保护 | 最终处理结论 |
|---|---|---|---|---|---|
| `interactNpcForQuest` | 是 | **本次补齐** | 首次写入前（首行） | `App.tsx` `applyStateAction` | **已修复（双层门禁）** |
| `acceptQuest` | 是 | **本次补齐** | 首次写入前（首行） | `App.tsx` `mutateGame` / 领域调用 | **已修复** |
| `autoOfferMainQuests` | 是 | **本次补齐** | 首次写入前（首行） | `realmSystem` / `offlineSystem` / `questSystem` | **已修复** |
| `notifyQuestEvent` | 是 | **本次补齐** | 首次写入前（首行） | 上层受保护系统 + 直接调用 | **已修复** |
| `grantPlayerXp` | 是 | **本次补齐** | 首次写入前（首行） | `combatSystem` / `offlineSystem` / `claimQuestReward` | **已修复** |
| `grantActivePetXp` | 是（经 `grantActivePetXpFromKill`） | **本次补齐（入口显式 + 底层已有）** | 首次写入前（首行） | 直接公开调用 | **已修复（双层门禁）** |
| `grantActivePetXpFromKill` | 是 | 已有 | 首次写入前（首行） | `combatSystem` / `offlineSystem` | 已有门禁，无需修改 |
| `syncUnlockedMaps` | 是 | **本次补齐** | 首次写入前（首行） | `saveSystem` / 领域系统 | **已修复** |
| `syncQuestProgress` | 是 | **本次补齐** | 首次写入前（首行） | 领域系统 | **已修复** |
| `checkAndGrantAchievements` | 是 | **本次补齐** | 首次写入前（首行） | `combatSystem` / `engine` / `realmSystem` / `volume12System` | **已修复** |
| `checkAndGrantPets` | 是 | **本次补齐** | 首次写入前（首行） | `combatSystem` / `offlineSystem` | **已修复** |
| `catchUpOwnedPetsToPlayerLevel` | 是 | **本次补齐** | 首次写入前（首行） | `grantPlayerXp` / 直接调用 | **已修复** |
| `setActivePet` / `claimQuestReward` / `buyFromNpcShop` / `restAtSafeZone` / `joinSect` / `doSectContributionTask` / `buyFromSectShop` | 是 | 已有 | 首次写入前（首行） | `App.tsx` `mutateGame` / `applyStateAction` | 已有双层门禁，无需修改 |
| `appendLog` | 仅写日志数组 | 否（低层可信工具） | — | 由受保护上层及终局锁定自身调用 | 明确保留为可信底层工具 |
| `normalizePetsState` | 仅做读档结构归一化 | 否（读档/迁移专用） | — | `saveSystem.ts` 读档链路 | 明确保留为读档归一化工具 |
| `diagnoseMapQuestUnlockCondition` / `auditMapCompleteQuestReferences` / `getPlayerPetMaxLevel` / `xpForPetLevel` / `isValidXiCivTierRequirement` / `formatXiCivTierRequirementHint` / `getQuestAcceptLockHint` / `canAcceptQuest` / `getAvailableQuests` / `getNpcQuestTalkActions` / `resolveQuestDestination` | 否（纯查询/诊断） | 不适用 | — | — | 只读查询函数，无需门禁 |

### 4.3 `src/App.tsx` 直接克隆 `latestStateRef.current` 处理器全量扫描

| 位置 / 处理器 | 原状态 | 本次处理结论 |
|---|---|---|
| `handleInvestigateNode` | 原绕过 `applyStateAction` 且先切图再调用领域函数 | **已收敛至 `executeInvestigateNodeTransaction(applyStateAction, ...)`** |
| `handleNpcExplorationAction` | 原绕过 `applyStateAction` 且先切图再调用领域函数 | **已收敛至 `executeNpcExplorationTransaction(applyStateAction, ...)`** |
| `handleTalkQuestNpc` | 原绕过 `applyStateAction` 且先切图再调用领域函数 | **已收敛至 `executeTalkQuestNpcTransaction(applyStateAction, ...)`** |
| `handleStartTimedExploration` | 原绕过 `applyStateAction` 且先切图再调用领域函数 | **已收敛至 `executeStartTimedExplorationTransaction(applyStateAction, ...)`** |
| `handleSubmitPuzzle` / `handleRevealPuzzleHint` / `handleSecretRealmEncounter` / `handleStartAgilityTrial` / `handleSubmitAgilityWave` / `handleAdvanceKunpengStage` / `handleEnterVirtualGodRealm` / `handleRestVirtualGodSpirit` / `handleRunVirtualGodTrial` / `handleChallengeGeniusRival` / `handleLeaveRealmRecord` / `handleChallengeRealmRecord` / `handleRunKunpengDrill` / `handlePurchaseVgrShopItem`（14 个） | 原均直接 `structuredClone(latestStateRef.current)` 并无条件更新 `latestStateRef` / `setGameState` / `persistIfFormal` | **全部收敛至 `runGuardedActionResult`（底层走 `applyStateAction(..., { persist: true })`）** |
| 登录离线结算（`useEffect`）、10Hz 主循环、`visibilitychange` 切回离线结算、`handleImportDaoPreset`、`handleRedeemCdk`、`handleEnterSandbox` | 均已前置调用 `checkGlobalSaveWriteAccess` | 已受保护，保持不变 |
| 初始读档（`useState`）、`handleImportJson`、`handleExitSandbox`、`persistIfFormal` | 读档/导入/沙盒退出/受保护持久化链路（受 `saveSystem.ts` 槽位保护与权威归一化约束） | 合法读档与持久化边界，保持不变 |

---

## 五、测试与交付验证结果

| 验证项 | 执行命令 | 实测结果 | 备注 |
|---|---|---|---|
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | **PASS**（exit 0，0 errors） | — |
| 生产构建 | `npm run build`（`vite build`） | **环境受限（exit 1）** | 当前容器为 `Node.js v18.20.4`，`rolldown/dist/shared/validator-D_17ElVY.mjs` 导入 `node:util` 的 `styleText`（需 Node >= 20.12 / 22）导致构建工具链启动失败；已以 `tsc --noEmit`（0 errors）及全量 `tsx` 运行时测试替代验证类型与模块装载，未伪报 PASS |
| 本次新增专项测试 | `node --import tsx --test src/game/stage_xii_batch3_3a4_4_r1.test.ts` | **PASS**（1 suite / 6 tests：6 pass, 0 fail） | 覆盖场景 A–F，含 `terminalPersisted === false` 与全状态 `assert.deepEqual` 零变更断言 |
| 3A4 原专项测试套 | `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | **PASS**（4 suites / 26 tests：26 pass, 0 fail） | 3A4-1 / 3A4-2 / 3A4-2-R1 / 3A4-3 / 3A4-3-R1 零回归 |
| V11 & V12 全量回归套 | `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | **PASS**（33 suites / 292 tests：292 pass, 0 fail） | 相比 `3A4-4-AUDIT-01` 的 286 tests 新增 6 tests，全部通过 |
| 核心事务模块 `Date.now(` 扫描 | `grep -n "Date\.now(" src/game/systems/appActionTransaction.ts` | **PASS**（0 命中） | 保持确定性时间注入规范 |
| 全仓测试对照 | `npm test` | **405 tests：377 pass, 28 fail**（exit 1） | 详见第六节逐项对照：27 项与历史基线逐项完全一致；第 28 项 `B35-R1-02` 经在未修改的固定源码基线 `3230355` 独立 worktree 实测复现同样失败（`R25->R26 blocked: 突破灵材：九天仙尊丹: 0 / 1`），**本次改动引入的新增失败为 0** |

---

## 六、全仓 `npm test` 历史失败逐项对照（vs 基线 `3230355`）

1. **与既有 27 项历史失败清单逐项完全一致（27 / 27 命中）**：
   - `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
   - `Stage 18.1 Test 7`、`Stage 18.2 Test 9 / 10 / 11`、`Stage 18.3-A P1 Test 4`、`Stage 18.3-B-1`（B1-1 Test 3、B1-2 Test 4/5/6、Supplement Test 7）
   - `Stage 18.3-B-1-V2`（Task C、Task D、Tasks F & G、Tasks H & I）、`V2.1 Independent Same-Seed Online vs Offline RNG Matrix`、`R1-LEDGER-01 & R1-LEDGER-02`
   - `B32-PARITY-01`、`B33-T8`、`B34-T4`、`B34-T5 & T6`、`B35-PHASE5`、`B35-PHASE6`、`B35-R1.1-01`、`B35-R1-03`、`B35-R2-04`、`R4-GATE-06`
2. **第 28 项单独核查说明（`B35-R1-02`）**：
   - 失败测试名：`B35-R1-02: Genuine zero-injection progression R00 -> R23..R27 with active pet combat & BigInt ledger`
   - 失败原因：`Genuine breakthrough (historical-stage18.3) R25->R26 blocked: 突破灵材：九天仙尊丹: 0 / 1`
   - **独立基线对照实测**：在未包含本次任何改动的固定源码基线 `3230355f7f92cec8b5285bc70e9273d104fcccf7`（通过 `git worktree add --detach` 独立检出）上直接运行 `node --import tsx --test src/game/stage18_3b3_5_r1_real_progression.test.ts`，结果同样为 `1 pass, 2 fail`（`B35-R1-02` 与 `B35-R1-03` 失败，且报错完全一致）。确认该项并非 `3A4-4-R1` 改动引入，而是既定历史进度测试在当前环境中的既有失败。

---

## 七、未完成项与风险说明

1. **`npm run build` 工具链版本限制**：当前运行环境为 Node.js `v18.20.4`，无法执行依赖 `node:util.styleText` 的 `rolldown` / `vite build`；需在 Node >= 20.12 / 22 环境复核 `npm run build`。
2. **明确保留不在本阶段实施的事项**：
   - `P2-01`（`Volume12View` 部分终局/净蚀按钮视觉 `disabled` 态与 `TitleScreen` 旧版单槽分支按钮隐藏）按任务书要求留待独立处理；
   - `P3-01`（`shellState === 'paused'` 切后台/关页边界）与 `P3-02`（`D04` `OfflineReport` V12 摘要）保持延后。
3. **复审状态**：本报告仅记录 `3A4-4-R1` 定向修复实施与验证结果，不宣布 3A4 最终通过，等待独立复审。
