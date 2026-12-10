# Stage XII-BATCH3-3A4-4-R2｜全局只读门禁残余入口专项只读审计报告

## 1. 固定 Git 基线与审计 SHA 核验

| 项目 | 固定要求 | 实际核验结果 | 状态 |
|---|---|---|---|
| 仓库 | `https://github.com/deppinthesky128/wdcs-guaji` | `https://github.com/deppinthesky128/wdcs-guaji` | PASS |
| 固定源码分支 | `test/xii-batch3-3a4-4-r1` | `origin/test/xii-batch3-3a4-4-r1` | PASS |
| 固定远端 HEAD（实际审计 SHA） | `0e6c30203470c7cdc4c0d13d775868a353878291` | `0e6c30203470c7cdc4c0d13d775868a353878291` | PASS |
| 固定审计父提交 | `7d13f5c69fd1727291a465d6dcd330a5b48495e9` | `git merge-base --is-ancestor` 验证通过 | PASS |
| 固定设计冻结（R16） | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` | 仓库对象验证存在（`commit`） | PASS |
| `main` 基线 | `c795116671eca35e4986c8c38813f89dac7d8079` | `origin/main` = `c795116671eca35e4986c8c38813f89dac7d8079`（未改动） | PASS |
| 独立审计分支 | `test/xii-batch3-3a4-4-r2-audit-01` | 基于 `0e6c30203470c7cdc4c0d13d775868a353878291` 创建 | PASS |

## 2. Git 差异与只读约束核验

- 本次审计严格遵守只读约束：未修改任何源码、测试、配置、存档夹具、CSV 或历史报告。
- 唯一新增交付文件：`docs/reports/Stage-XII-BATCH3-3A4-4-R2-AUDIT-01.md`。
- 工作区原有的历史未追踪文件 `docs/reports/Stage-XII-BATCH3-3A3-AUDIT-01.md` 未被修改、暂存或提交。
- `main` 分支未修改、未合并。

## 3. AUDIT-A：`appendLog()` 真实绕过风险与完整调用链裁决

### 3.1 源码核查（`src/game/systems/questSystem.ts:105-131`）
`appendLog(state, category, message, highlight?, now?)` 直接对传入的 `state.logs` 执行 `state.logs.unshift(...)`，并在长度超过 80 时截断 `state.logs.length = 80`。函数内部**未调用** `checkGlobalStateMutationAllowed()`。

### 3.2 全仓调用者分类统计（生产代码共 24 个文件、231 处调用）

| 调用者类别 | 文件与代表函数（源码位置） | 调用数 | 门禁覆盖情况 |
|---|---|---|---|
| **UI 回调** | `src/App.tsx`：`handleEquip` (L1465)、`handleAutoEquipBest` (L1515)、`handleDismantleItem` (L1532)、`handleBatchDismantleEquipment` (L1549)、`handleBatchSellEquipment` (L1564) | 5 | 全部包裹在 `mutateGame` → `applyStateAction`（`App.tsx:741` `checkGlobalSaveWriteAccess` 前置拦截） |
| **在线循环** | `src/game/systems/engine.ts` (`startGatheringActivity` L133、`startCraftingActivity` L184、`startCultivatingActivity` L201、`startImmortalBranchTraining` L230、`tickGame` L443-627)；`src/game/systems/combatSystem.ts` (`startCombatActivity` L398/405、`tryAutoHeal` L443、`tickCombat` L599-1360、`handleMonsterDefeated` L1423-1565) | 41 | 全部受 `App.tsx:915` 主循环门禁及 `engine.ts`/`combatSystem.ts` 领域入口门禁双重保护 |
| **离线结算** | `src/game/systems/offlineSystem.ts`：`calculateAndApplyOfflineProgress` (L1018, L1106, L1124, L1261) | 4 | 受 `App.tsx:853, 1083` 及 `calculateAndApplyOfflineProgress` 领域入口门禁保护 |
| **公开导出业务 API（已有领域门禁）** | `questSystem.ts` (15)、`explorationSystem.ts` (23 导出 + 2 内部)、`borderWarSystem.ts` (14)、`exoticRealmSystem.ts` (13)、`nineHeavensSystem.ts` (13)、`ultimateAncientLandSystem.ts` (13)、`upperRealmSystem.ts` (15)、`immortalDomainSystem.ts` (12)、`seaVoyageSystem.ts` (11)、`virtualGodRealmSystem.ts` (8 导出 + 1 内部)、`realmSystem.ts` (7)、`worldLawAnomalySystem.ts` (6)、`cdkAndDiagnosticsSystem.ts` (4)、`darkErosionSystem.ts` (3)、`historicalClueSystem.ts` (2)、`v11CorruptionSystem.ts` (2)、`volume12System.ts` (`attemptV12R29InternalBreakthrough` L4942) | 164 | 全部在领域函数入口及 `App.tsx` `applyStateAction`/`mutateGame` 受全局只读门禁保护 |
| **公开导出业务 API（缺少领域门禁、但 UI 受控）** | `characterAppearanceSystem.ts`：`interactWithCharacter` (L616/640/657)、`completeCharacterProjection` (L700)、`claimCharacterInheritance` (L765)、`startCharacterVisitQuest` (L901)、`recordCharacterSideQuestKill` (L924)、`claimCharacterVisitQuest` (L966) | 8 | `App.tsx`（L1798-1848、L2005-2033）均经 `applyStateAction` 拦截；`recordCharacterSideQuestKill` 仅被已门禁的 `combatSystem.ts:1546` 和 `offlineSystem.ts:1149` 调用 |
| **模块内部私有函数** | `aboveHeavensSystem.ts`：`pushV11Log` (L86)；`volume12System.ts`：`pushV12Log` (L3413)；`explorationSystem.ts`：`finalizeNodeCompletion` (L965/974)；`virtualGodRealmSystem.ts`：`checkAndRewardBrokenBaselineRecords` (L579) | 5 | 除 `volume12System.ts:3017`（终局锁成立瞬间的必写日志）和 `volume12System.ts:3944`（权威和解日志）外，均由已门禁入口触发 |
| **存档初始化 / 读档归一化** | `saveSystem.ts`：`createInitialGameState` (L690)；`characterRevealSystem.ts`：`syncCharacterReveals` (L90，由 `saveSystem.ts:1105` `syncAllWorldLore` 触发)；`timelineUnlockSystem.ts`：`syncUnlockedEras` (L27，由 `syncAllWorldLore` 触发) | 3 | `createInitialGameState` 仅创建新档；`syncCharacterReveals`/`syncUnlockedEras` 在 `loadSaveSlot` 读档归一化阶段会在内存中追加异闻日志（见 `P2-02`），但不会写回锁定槽位 |
| **历史规则适配器 / 测试代码** | `src/game/stage18_3_historical_rule_adapter.ts`：`attemptHistoricalStage18_3Breakthrough` (L89) | 1 | 仅由离线历史回归 runner `stage18_3b1_v2_runner.ts:1533` 调用，非生产 UI 路径 |

### 3.3 AUDIT-A 七项核心问题逐一裁决
1. **是否直接修改传入的 `GameState`**：**是**，直接执行 `state.logs.unshift(...)` 并截断至 80 条。
2. **全仓调用者**：共 24 个非测试文件、231 处调用（详见上表）。
3. **调用者分类**：覆盖全部 7 类，生产 UI 与后台循环路径 100% 位于 `applyStateAction` / `checkGlobalSaveWriteAccess` 门禁之后。
4. **外部直接调用是否可修改锁定态内存 `logs`**：**是**（见 AUDIT-E 实测：`appendLog(lockedState, ...)` 使内存 `logs` 发生变化）。
5. **是否可能被后续正常保存、自动保存、离线结算或其他状态事务持久化**：**否**。经核查 `src/game/systems/saveSystem.ts:3235-3244`，当存档已进入 `TERMINAL_LOCKED_WITH_STATE` 且已落盘时，`guardedSaveGameToSlot` 会直接返回 `guard_blocked_terminal_locked_read_only` 并拒绝任何写入；自动保存、手动保存、切页/卸载保存、离线结算与状态事务均无法将其持久化到槽位。
6. **是否被用于坏结局锁定后的错误提示、只读提示或终局展示**：**否**。锁定态被拦截时的提示全部通过 `App.tsx` 的纯 UI 临时状态 `showToast(reason)` 展示，不写入 `state.logs`。
7. **若给 `appendLog()` 机械增加门禁是否会破坏终局流程**：**会破坏！** 关键源码证据：`src/game/systems/volume12System.ts:2993-3018` 中，`commitV12OnlineCorruption100Lock` 先在 L2993-2998 写入 `v12Corruption = 100`、`endingReached = 'corruption_ending'`、`endingLocked = true`、`badEndingEvidence = { ...validEv }`，随后才在 L3009 调用 `grantPlotFlag(state, 'flag_v12_ending_corruption')` 并在 **L3017** 调用 `pushV12Log(state, msg, proof.now)` → `appendLog(...)`。若对 `appendLog()` 机械添加 `checkGlobalStateMutationAllowed(state)` 门禁，坏结局成立时的必记终局日志（`【结局③ · 侵蚀堕化】...`）将被静默丢弃！

**AUDIT-A 裁决**：`appendLog()` **不构成 P0/P1 真实绕过**；其作为未门禁底层导出原语归类为 **P2**（`P2-03`），若后续加固必须保留终局成立瞬间的特例或调整 `commitV12OnlineCorruption100Lock` 写入顺序。

## 4. AUDIT-B：`questSystem.ts` 全部公开导出函数逐项扫描表

| 函数名 | 是否修改 GameState | 是否有全局只读门禁 | 门禁位置 | 是否可能被外部直接调用 | 是否存在间接绕过 | 最终风险 |
|---|---|---|---|---|---|---|
| `appendLog` | 是 | **否** | 无 | 是 | 否（持久化已被 `guardedSaveGameToSlot` 阻断；正常流程无未门禁入口） | **P2**（见 `P2-03`） |
| `grantPlayerXp` | 是 | 是 | `questSystem.ts:134` | 是 | 否 | 无 |
| `diagnoseMapQuestUnlockCondition` | 否（纯查询） | 否 | — | 是 | 否 | 无 |
| `auditMapCompleteQuestReferences` | 否（纯审计） | 否 | — | 是 | 否 | 无 |
| `syncUnlockedMaps` | 是 | 是 | `questSystem.ts:328` | 是 | 否 | 无 |
| `checkAndGrantAchievements` | 是 | 是 | `questSystem.ts:412` | 是 | 否 | 无 |
| `checkAndGrantPets` | 是 | 是 | `questSystem.ts:439` | 是 | 否 | 无 |
| `getPlayerPetMaxLevel` | 否（纯计算） | 否 | — | 是 | 否 | 无 |
| `xpForPetLevel` | 否（纯计算） | 否 | — | 是 | 否 | 无 |
| `catchUpOwnedPetsToPlayerLevel` | 是 | 是 | `questSystem.ts:512` | 是 | 否 | 无 |
| `normalizePetsState` | 是（读档结构规范化） | 否 | — | 是（仅 `saveSystem.ts:1096` 与 `setActivePet` 门禁后调用） | 否（读档规范化不触发写盘） | 无 |
| `setActivePet` | 是 | 是 | `questSystem.ts:777` | 是 | 否 | 无 |
| `grantActivePetXpFromKill` | 是 | 是 | `questSystem.ts:822` | 是 | 否 | 无 |
| `grantActivePetXp` | 是 | 是 | `questSystem.ts:967` | 是 | 否 | 无 |
| `isValidXiCivTierRequirement` | 否（纯查询） | 否 | — | 是 | 否 | 无 |
| `formatXiCivTierRequirementHint` | 否（纯格式化） | 否 | — | 是 | 否 | 无 |
| `getQuestAcceptLockHint` | 否（纯查询） | 否 | — | 是 | 否 | 无 |
| `canAcceptQuest` | 否（纯查询） | 否 | — | 是 | 否 | 无 |
| `getAvailableQuests` | 否（纯查询） | 否 | — | 是 | 否 | 无 |
| `autoOfferMainQuests` | 是 | 是 | `questSystem.ts:1186` | 是 | 否 | 无 |
| `acceptQuest` | 是 | 是 | `questSystem.ts:1206` | 是 | 否 | 无 |
| `getNpcQuestTalkActions` | 否（纯查询） | 否 | — | 是 | 否 | 无 |
| `interactNpcForQuest` | 是 | 是 | `questSystem.ts:1266` | 是 | 否 | 无 |
| `notifyQuestEvent` | 是 | 是 | `questSystem.ts:1379` | 是 | 否 | 无 |
| `syncQuestProgress` | 是 | 是 | `questSystem.ts:1445` | 是 | 否 | 无 |
| `claimQuestReward` | 是 | 是 | `questSystem.ts:1490` | 是 | 否 | 无 |
| `resolveQuestDestination` / `resolveQuestNavigation` | 否（纯查询） | 否 | — | 是 | 否 | 无 |
| `buyFromNpcShop` | 是 | 是 | `questSystem.ts:1763` | 是 | 否 | 无 |
| `restAtSafeZone` | 是 | 是 | `questSystem.ts:1794` | 是 | 否 | 无 |
| `joinSect` | 是 | 是 | `questSystem.ts:1804` | 是 | 否 | 无 |
| `doSectContributionTask` | 是 | 是 | `questSystem.ts:1827` | 是 | 否 | 无 |
| `buyFromSectShop` | 是 | 是 | `questSystem.ts:1856` | 是 | 否 | 无 |

## 5. AUDIT-C：全仓公开状态修改入口扫描汇总

对 `src/game/`（54 个系统模块）及 `src/App.tsx`、`src/components/` 进行静态全量扫描：
- **已携带领域全局只读门禁的 `GameState` 导出函数**：**223 个**。
- **门禁前发生状态修改（Pre-Gate Mutation）**：检出 **2 处**（归类为 `P2-04`）：
  1. `src/game/systems/darkErosionSystem.ts:323` `applyDarkErosion`：先调用 `ensureSeaOfRealmsState(state)`（L324），再调用 `checkGlobalStateMutationAllowed`（L325）。
  2. `src/game/systems/volume12System.ts:4029` `advanceV12AuthorityLevel`：先调用 `ensureVolume12State(state)`（L4030），再调用 `checkGlobalSaveWriteAccess`（L4046）。
- **未携带领域门禁的导出状态修改函数分类**：

| 模块 | 未门禁导出修改函数 | 生产调用链与 UI/持久化保护现状 | 风险分级 |
|---|---|---|---|
| `characterAppearanceSystem.ts` | `interactWithCharacter` (L577)、`completeCharacterProjection` (L674)、`claimCharacterInheritance` (L714)、`startCharacterVisitQuest` (L779)、`claimCharacterVisitQuest` (L935)、`recordCharacterSideQuestKill` (L905)、`syncAllWorldLore` (L192) | 前 5 个仅由 `App.tsx`（L1798-1848、L2005-2033）经 `applyStateAction` 调用；`recordCharacterSideQuestKill` 仅由已门禁的 `combatSystem.ts:1546`/`offlineSystem.ts:1149` 调用；`syncAllWorldLore` 见 `P2-02` | **P2**（`P2-01` / `P2-02`） |
| `inventorySystem.ts` | `addItemToInventory` (L116)、`removeItemFromInventory` (L176)、`consumeCraftingIngredients` (L288)、`placeCraftedEquipmentInSlot` (L332) | 全部作为底层库存原语，仅被已门禁的上层领域函数或沙盒动作调用；持久化由 `guardedSaveGameToSlot` 拦截 | **P2**（`P2-03`） |
| `questSystem.ts` | `appendLog` (L105) | 见 AUDIT-A；不可机械加门禁，否则破坏 `commitV12OnlineCorruption100Lock` L3017 | **P2**（`P2-03`） |
| `statsSystem.ts` / `plotProgressSystem.ts` / `combatSystem.ts` / `aboveHeavensSystem.ts` | `grantUnspentAttrPoints` (L89)、`grantPlotFlag` (L3)、`syncPlotMilestones` (L16)、`stopActivityIfLeavingCombatMap` (L292)、`compareXiHistoricalClues` (L524) | 均为底层原语或被已门禁上层函数调用（注：`grantPlotFlag` 同在 `commitV12OnlineCorruption100Lock` L3009 调用，不可机械拦截） | **P2**（`P2-03`） |
| `characterRevealSystem.ts` / `timelineUnlockSystem.ts` / `tenFiendsSystem.ts` / `upperRealmSystem.ts` / `leaderboardSystem.ts` | `syncCharacterReveals` (L63)、`syncUnlockedEras` (L15)、`syncTenFiendsProgress` (L79)、`syncUpperRealmProgress` (L306)、`syncLeaderboardPeakCombatPower` (L94) | `saveSystem.ts:1105-1160` 在 `ensureV12BadEndingAuthorityNormalized` (L1135) 之前调用 `syncAllWorldLore` 等同步函数，导致读档内存追加 4 条异闻日志；`QianlongLeaderboardView.tsx:156` 已正确克隆副本再调用 `syncLeaderboardPeakCombatPower` | **P2**（`P2-02`） |
| `src/App.tsx` | 全部 `setGameState` / `latestStateRef.current =` / `persistIfFormal` 位点 | 全部游戏进度写入口均经 `applyStateAction` / `checkGlobalSaveWriteAccess` 前置门禁；沙盒入口 `handleEnterSandbox` (L2388) 已门禁；`activateSlotSession` 与终局落盘重试按钮符合 R16 规范 | 无 |
| `src/components/*.tsx` | 无直接 `state.xxx =` 赋值；部分只读视图渲染期调用 `ensure*State(state)` | 若锁定档尚未初始化某卷子对象，切换至该只读页签时会在内存中惰性挂载默认子对象，但不会写盘 | **P3**（`P3-01`） |

## 6. AUDIT-D：全局只读规则一致性核验（对照 R16 设计冻结）

| 状态域 | 正常游戏 UI / 后台循环可否修改 | 持久化层 (`guardedSaveGameToSlot`) 可否写回锁定槽位 | 结论 |
|---|---|---|---|
| 角色等级、经验、属性、铜钱/灵石 | 不可（`applyStateAction` + `realmSystem` / `questSystem` 门禁） | 不可（`guard_blocked_terminal_locked_read_only`） | 一致 |
| 灵兽经验、等级、出战与拥有状态 | 不可（`questSystem` 全套灵兽 API 门禁） | 不可 | 一致 |
| 任务状态、进度、奖励与 NPC 交谈 | 不可（`appActionTransaction` + `questSystem` 门禁） | 不可 | 一致 |
| 探索进度、NPC 探索、计时器、谜题 | 不可（`appActionTransaction` + `explorationSystem` 门禁） | 不可 | 一致 |
| 地图解锁与切图 | 不可（`handleTravelMap` → `mutateGame` + `syncUnlockedMaps` 门禁） | 不可 | 一致 |
| 成就与称号 | 不可（`checkAndGrantAchievements` + `titlesSystem` + `applyStateAction`） | 不可 | 一致 |
| 装备、背包、分解、出售、锻造 | 不可（`mutateGame` + `inventorySystem`/`engine` 门禁） | 不可 | 一致 |
| 功法、技能、修炼、道树、天赋 | 不可（`applyStateAction` + 各领域系统门禁） | 不可 | 一致 |
| 宗门、战斗、Boss 击杀、V11/V12 系统 | 不可（主循环 `App.tsx:915` + 离线 `App.tsx:853/1083` + 领域门禁） | 不可 | 一致 |
| 日志与统计字段 | 正常操作不可；仅读档归一化 `syncAllWorldLore` 在内存中追加未收录古史传闻（`P2-02`） | 不可写回锁定槽位 | 持久化一致，内存存在 `P2-02` |
| 查看、导出、切槽、新建其他槽位 | 允许（`TitleScreen` / 导出 / 只读浏览均保留） | 不影响锁定槽位 | 一致 |

## 7. AUDIT-E：真实坏结局存档夹具实测验证

使用独立临时只读脚本（执行后删除，未写入仓库）构造真实 `corruption_ending` 存档：
- **构造链路**：`createInitialGameState` → `toggleModPack('perfect_zhetian', true)` → `enterVolume12` → `guardedSaveGameToSlot`（初始有效落盘）→ `settleV12CorruptionExposure(state, 3600, VOLUME12_ALL_MAP_IDS[0], { now, isOffline: false })`（真实在线侵蚀 95→100 触发 `terminalTriggered: true, terminalTransitioned: true`，`logs[0]` 正确写入 `【结局③ · 侵蚀堕化】...`）→ 首次终局锁落盘成功 → `loadSaveSlot('slot_1')` 以 `TERMINAL_LOCKED_WITH_STATE` 重新载入。

| 调用函数 | 内存 `GameState` 是否变化 | `guardedSaveGameToSlot` 持久化结果 | 拦截原因 | 能否通过普通游戏流程触发 |
|---|---|---|---|---|
| `questSystem.appendLog` | **是**（`logs` +1） | `ok: false` | `guard_blocked_terminal_locked_read_only` | 否 |
| `questSystem.grantPlayerXp` / `syncUnlockedMaps` / `checkAndGrantAchievements` / `checkAndGrantPets` / `catchUpOwnedPetsToPlayerLevel` / `setActivePet` / `grantActivePetXpFromKill` / `grantActivePetXp` / `autoOfferMainQuests` / `acceptQuest` / `interactNpcForQuest` / `notifyQuestEvent` / `syncQuestProgress` / `claimQuestReward` / `buyFromNpcShop` / `restAtSafeZone` / `joinSect` / `doSectContributionTask` / `buyFromSectShop`（19 项） | **否**（整对象深度相等） | `ok: false` | `guard_blocked_terminal_locked_read_only` | 否 |
| `explorationSystem.interactNpcForExploration` / `tickExplorationTimers` | **否**（整对象深度相等） | `ok: false` | `guard_blocked_terminal_locked_read_only` | 否 |
| `engine.advanceGame` / `offlineSystem.calculateAndApplyOfflineProgress` | **否**（整对象深度相等） | `ok: false` | `guard_blocked_terminal_locked_read_only` | 否 |
| `characterAppearanceSystem.interactWithCharacter(s, 'char_lin_chief')` | **是**（写入对话日志与交互态） | `ok: false` | `guard_blocked_terminal_locked_read_only` | 否（`App.tsx:1798` 经 `applyStateAction` 拦截） |
| `inventorySystem.addItemToInventory` / `statsSystem.grantUnspentAttrPoints` / `plotProgressSystem.grantPlotFlag` | **是**（底层原语无门禁） | `ok: false` | `guard_blocked_terminal_locked_read_only` | 否 |
| `darkErosionSystem.applyDarkErosion`（`seaOfRealms` 未定义时） | **是**（门禁前 `ensureSeaOfRealmsState` 初始化子对象） | `ok: false` | `guard_blocked_terminal_locked_read_only` | 否 |
| `saveSystem.loadSaveSlot`（重新载入锁定槽位） | **是**（`logs.length` 由 21 增至 25，新增 4 条 `古史异闻收录`） | 未触发写盘 | — | 读档即触发（仅内存态，见 `P2-02`） |

## 8. AUDIT-F：测试执行记录与回归检查

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `npm run lint` (`tsc --noEmit`) | `0` | 0 TypeScript 错误 |
| `node --import tsx --test src/game/stage_xii_batch3_3a4_4_r1.test.ts` | `0` | 1 suite，**6/6 PASS**（均含 `assert.deepEqual` 完整 `GameState` 深度相等校验与正常档正例） |
| `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | `0` | 4 suites，**26/26 PASS** |
| `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | `0` | 33 suites，**292/292 PASS** |

副作用核验结论：
1. R1 为 `questSystem.ts` / `explorationSystem.ts` 增加的门禁未影响任何正常存档功能（292/292 V11/V12 测试全部通过）。
2. `commitV12OnlineCorruption100Lock` 触发坏结局时，`【结局③ · 侵蚀堕化】...` 终局日志仍正确写入 `state.logs[0]` 并随首次终局落盘持久化。
3. `stage_xii_batch3_3a4_4_r1.test.ts` 不仅校验门禁返回值，也通过 `assert.deepEqual(locked, snap)` 校验了完整 `GameState` 深度相等。

## 9. 问题分级清单

- **P0**：0 项。
- **P1**：0 项。
- **P2（4 项，均不构成普通游戏流程可利用的持久化绕过）**：
  - **P2-01**：`src/game/systems/characterAppearanceSystem.ts` 中 5 个面向 UI 的导出业务函数（`interactWithCharacter:577`、`completeCharacterProjection:674`、`claimCharacterInheritance:714`、`startCharacterVisitQuest:779`、`claimCharacterVisitQuest:935`）缺少领域层 `checkGlobalStateMutationAllowed()` 纵深防御（当前由 `App.tsx` `applyStateAction` 与 `guardedSaveGameToSlot` 拦截）。
  - **P2-02**：`src/game/systems/saveSystem.ts:1104-1135` 在 `migrateAndNormalizeSave` 中先调用 `syncAllWorldLore(merged)`，后调用 `ensureV12BadEndingAuthorityNormalized(merged, now)`，导致 `TERMINAL_LOCKED_WITH_STATE` 存档在读档时被未门禁的 `syncCharacterReveals` (`characterRevealSystem.ts:63`) 写入内存异闻日志（`logs.length` 21→25，虽不写回锁定槽位，但若用户立即导出会带出新增内存日志）。
  - **P2-03**：`questSystem.ts:105` `appendLog` 及 `inventorySystem.ts` / `statsSystem.ts` / `plotProgressSystem.ts` 等底层导出原语缺少领域层门禁；其中 `appendLog` 与 `grantPlotFlag` 在 `commitV12OnlineCorruption100Lock`（`volume12System.ts:3009, 3017`）中被用于锁定后立即记录终局旗标与终局日志，不可机械加门禁。
  - **P2-04**：`darkErosionSystem.ts:323` `applyDarkErosion` 与 `volume12System.ts:4029` `advanceV12AuthorityLevel` 在全局只读门禁检查前先调用了 `ensureSeaOfRealmsState` / `ensureVolume12State`，存在门禁前惰性初始化副作用。
- **P3（1 项）**：
  - **P3-01**：部分只读 View 组件在 React 渲染期调用 `ensure*State(state)`，查看未初始化卷页签时可能在内存挂载默认子对象（不写盘）。

## 10. 最终结论与下一步建议

**最终裁决：`CONDITIONAL PASS`**（`P0 = 0`，`P1 = 0`，`P2 = 4`，`P3 = 1`）。

- `appendLog()` **不构成**真实可利用的全局只读绕过路径；R1 已可靠封堵所有可通过正常游戏流程触达的持久化修改入口，且 `guardedSaveGameToSlot` 持久化层对已落盘的 `TERMINAL_LOCKED_WITH_STATE` 槽位执行硬拦截。
- **下一步建议（供后续独立维护或验收参考，本阶段不实施）**：
  1. 可按当前 `CONDITIONAL PASS` 结论进入后续独立验收。
  2. 若后续安排 P2 纵深加固（可选最小修复边界）：① 在 `characterAppearanceSystem.ts` 5 个业务导出函数入口补齐 `checkGlobalStateMutationAllowed`；② 在 `saveSystem.ts` `migrateAndNormalizeSave` 中将 `ensureV12BadEndingAuthorityNormalized` 提前至 `syncAllWorldLore` 之前，对已锁定存档跳过 `syncAllWorldLore` 的日志追加；③ 调整 `applyDarkErosion` / `advanceV12AuthorityLevel` 的门禁执行顺序；④ 若需加固 `appendLog`，先将 `commitV12OnlineCorruption100Lock` 的终局日志改为内部无门禁原语或在锁证落位前记录。
