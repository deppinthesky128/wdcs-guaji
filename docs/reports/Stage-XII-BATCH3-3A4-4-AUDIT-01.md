# Stage XII-BATCH3-3A4-4｜坏结局与侵蚀终局全链路最终验收审计报告

> 审计性质：**严格只读最终验收审计（READ-ONLY FINAL ACCEPTANCE AUDIT）**  
> 审计结论：**`FAIL`（`P0 = 0`、`P1 = 1`、`P2 = 1`、`P3 = 2`）**

---

## 一、Git 基线与历史交付物核验

### 1.1 基线核对

| 核验项 | 预期值 | 实测值 | 状态 |
|---|---|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` | `deppinthesky128/wdcs-guaji` | 一致 |
| 审计分支 | `test/xii-batch3-3a4-4-audit-01` | `test/xii-batch3-3a4-4-audit-01` | 一致 |
| 固定源码基线 (`test/xii-batch3-3a4-3-r1`) | `3230355f7f92cec8b5285bc70e9273d104fcccf7` | `3230355f7f92cec8b5285bc70e9273d104fcccf7` | 一致 |
| 固定设计冻结 (`test/xii-batch3-3a4-design-01` R16) | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` | 一致 |
| 远端 `origin/main` | `c795116671eca35e4986c8c38813f89dac7d8079` | `c795116671eca35e4986c8c38813f89dac7d8079` | 未变更 |
| 前序实施提交链 | `3A4-1` -> `3A4-1-R1` -> `3A4-2` -> `3A4-2-R1` -> `3A4-3` -> `3A4-3-R1` | `03dd44a` -> `ac5687d` -> `f4c0994` -> `eff2a6a` -> `6446f12` -> `3230355` | 连续可溯 |

### 1.2 历史报告与设计基线完整性

- 设计文档 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md` 及 `R1`–`R16` 共 17 份文档全部完整在库，经 `git diff --stat d2bdec3087c11b54e559e91be7cb7d9e3514ff00..HEAD -- docs/reports/Stage-XII-BATCH3-3A4-DESIGN*` 核验为零差异。
- 前序 6 份实施/修复报告全部完整在库：
  - `docs/reports/Stage-XII-BATCH3-3A4-1.md`
  - `docs/reports/Stage-XII-BATCH3-3A4-1-R1.md`
  - `docs/reports/Stage-XII-BATCH3-3A4-2.md`
  - `docs/reports/Stage-XII-BATCH3-3A4-2-R1.md`
  - `docs/reports/Stage-XII-BATCH3-3A4-3.md`
  - `docs/reports/Stage-XII-BATCH3-3A4-3-R1.md`
- 基础系统不变量保持不变：
  - [`REALMS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L55) 仍维持 `length === 30`；
  - [`OfflineReport`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L1047-L1071) 遵守 `D04` 决策，未新增第十二卷离线侵蚀摘要字段；
  - Schema 9、`WDCS1.` ChaCha20+HMAC-SHA256 加密格式与六槽位存储结构保持兼容；
  - 本次审计严格只读，未修改任何源码、测试、配置、依赖、存档、CSV 或历史报告。

---

## 二、R16 设计冻结逐项合规对照表

对照 [Stage-XII-BATCH3-3A4-DESIGN-01-R16.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R16.md) 与 [`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)：

| 冻结条目 | 实现位置与核验依据 | 实测结论 |
|---|---|---|
| Step 0 历史结构合法性（枚举/重复/互斥/顺序） | [`isStep0HistoryStructureValid`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1907) 与 [`resolveV12AuthoritativeEndingState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1972-L2685) | **PASS** |
| Priority 1 真结局 11 项硬条件 + `!HasDualBadFlags` + Step 5A 前置 | [`resolveV12AuthoritativeEndingState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1972-L2685) 在 11 项齐全且仅存在单个孤立坏结局 flag 时剥离并胜出；双坏 flag、有效/残损 `badEndingEvidence`、坏结局核心字段或历史均进入隔离 | **PASS** |
| Step 2A 五锚点与结构化坏结局证据校验 | [`validateV12BadEndingEvidence`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1488) 仅允许三种规范 `kind`，要求 `corroborationCount >= 3` 且校验时间戳、合法 V12 地图与前缀模板 | **PASS** |
| Step 2B 第一层顶层 `rawEndingReached` 枚举（`corruption_ending`/`fall_ominous`/`none`） | [`checkStep2BCrossFieldConsistency`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1707-L1960) 严格校验原始字符串非空且属于三值之一 | **PASS** |
| Step 2B 第二层 `kind`-specific 起源门禁 | [`checkStep2BCrossFieldConsistency`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1707-L1960) 仅允许 `legacy_fall_ominous_migrated` 接受 `rawEndingReached === 'fall_ominous'`；只读脚本复现 `online_corruption_100 + fall_ominous` 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（`step2b_non_legacy_kind_with_fall_ominous_ending_reached`） | **PASS** |
| Step 2B 第三层通用 `seal`/`shatter` 跨字段冲突与双分支（Branch I / II） | `checkStep2BCrossFieldConsistency` 覆盖 `seal`/`shatter` 顶层、flag、history 冲突检查，区分 `['fall_ominous','corruption_ending']`、`['corruption_ending']`、`[]` 与 `undefined`，且 `Case A` 使用独立 `externalAnchorCount` | **PASS** |
| Priority 4A 历史 `fall_ominous` 迁移 | [`resolveV12AuthoritativeEndingState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1972-L2685) 取消单标记 `OR` 放行，要求双原生前因互证且迁移后保留 `'fall_ominous'` 至 `['fall_ominous', 'corruption_ending']` | **PASS** |
| Priority 4B 旧版 `3A3-2-R1` 兼容（`H2 && H3`、禁止虚构 `95`） | `resolveV12AuthoritativeEndingState` 严格执行 `H2 && H3` 且当 `v12Corruption` 损坏而无真实独立历史数值来源时转入隔离，绝不虚构写入 `95` | **PASS** |
| `T-R16-KIND-01..08` 与 `R15`/`R11`/`R12`/`R10`/`R9` 测试规划落地 | [`stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts#L311-L759) 全部实跑通过 | **PASS** |

---

## 三、AUDIT-A｜坏结局权威判定与在线 100 终局证据闭环

1. **在线 100 证据生成权限收敛**：
   - [`commitV12OnlineCorruption100Lock`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2886) 已收归 `volume12System.ts` 模块私有，不再导出外部可直接传参伪造 `online_corruption_100` 证据对象的公共锁档函数。
   - 唯一生产调用来源为 [`settleV12CorruptionExposure`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L5000-L5129) 的在线分支（`!options.isOffline && nextVal >= 100`），且 `commitV12OnlineCorruption100Lock` 内部再次校验 `isValidNowTimestamp(proof.now)`、`proof.isOffline === false`、`settledEndCorruption >= 100`、`isV12Map(proof.mapId) && state.currentMapId === proof.mapId`、`isModEnabled`、`enteredAt`、`!norm.isGlobalReadOnly` 与 `shatter_origin` 真结局保护。
2. **决战与特殊入口防旁路**：
   - [`resolveVolume12Ending`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L5826-L5950) 前置调用 [`ensureV12BadEndingAuthorityNormalized`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2687-L2836) 拦截 `norm.isGlobalReadOnly`，且对 `currentCorr >= 100` 路径（L5872）直接拒绝并禁止绕过真实在线结算自行构造 `online_corruption_100` 证据。
3. **Mod 关闭态（`E15`）与同帧停机**：
   - [`ensureV12BadEndingAuthorityNormalized`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2687-L2836) 及 [`parsePlainSaveJsonDetailed`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L1104-L1137) 会在 Mod 关闭态评估休眠的 `modSaves.perfect_zhetian.volume12` 或残留 `data.volume12`，无法通过篡改关闭 Mod 解封坏结局。
   - [`tickGame`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L376-L401) 在帧首先结算 V12 在线侵蚀，触发 `terminalTriggered` 即刻返回并中止本帧战斗/采集/修炼/奖励及 `advanceGame` 后续子步。

---

## 四、AUDIT-B｜D01 全局只读门禁与全游戏进度冻结核查（发现 `P1-01`）

### 4.1 已覆盖的门禁与 UI 两阶段提交

- **核心门禁函数**：[`checkGlobalSaveWriteAccess`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2837-L2875) 与 [`checkGlobalStateMutationAllowed`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2876) 已接入 `engine.ts`、`combatSystem.ts`、`offlineSystem.ts`、`realmSystem.ts`、`daoTreeSystem.ts`、`combatBuildSystem.ts`、`talentsSystem.ts`、`tenFiendsSystem.ts`、`titlesSystem.ts`、`inventorySystem.ts`、`darkErosionSystem.ts`、`v11CorruptionSystem.ts`、`aboveHeavensSystem.ts`、`virtualGodRealmSystem.ts`、`upperRealmSystem.ts`、`nineHeavensSystem.ts`、`exoticRealmSystem.ts`、`borderWarSystem.ts`、`immortalDomainSystem.ts`、`seaVoyageSystem.ts`、`ultimateAncientLandSystem.ts`、`worldLawAnomalySystem.ts`、`characterAppearanceSystem.ts`、`cdkAndDiagnosticsSystem.ts`、`volume12System.ts` 以及 `explorationSystem.ts` / `questSystem.ts` 的大多数操作入口。
- **App 统一提交与主循环**：
  - [`applyStateAction`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L731-L814) 执行 D01 两阶段提交（操作前 `checkGlobalSaveWriteAccess` 阻断已锁定存档；首次在线 100 终局强制提交内存全局只读并强制尝试持久化，落盘失败时在顶部显示 `terminal-persist-failure-banner` 提供立即重试写入与紧急导出加密存档）。
  - 10Hz 主循环（[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L894-L967)）、登录离线结算（[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L844-L847)）、切回离线结算（[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L1074-L1076)）、`handleRedeemCdk`（[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L2370-L2379)）、`handleEnterSandbox`（[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L2397-L2405)）与 `handleImportDaoPreset`（[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L1933-L1942)）均前置调用 `checkGlobalSaveWriteAccess`。
  - 允许能力完整保留：查看角色/背包/地图/统计、导出加密存档（[`TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx#L530-L592)、[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L3474-L3488)）、切换其余独立槽位及在空槽位新建存档（[`TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx#L803-L997)）。

### 4.2 发现的 `P1-01` 全局只读门禁遗漏（源码 + 运行时复现）

核查发现 **V1–V11 NPC 探索与任务交互入口** 在 UI 回调与领域系统层同时遗漏全局只读门禁：

1. **UI 层旁路 `applyStateAction`**：
   - [`handleNpcExplorationAction`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L2073-L2097)（`src/App.tsx:2073-2097`）与 [`handleTalkQuestNpc`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L2099-L2119)（`src/App.tsx:2099-2119`）直接克隆 `latestStateRef.current`，调用领域函数后立即执行 `latestStateRef.current = next; setGameState(next); persistIfFormal(next);`，既未走 `applyStateAction` / `mutateGame`，也未前置调用 `checkGlobalSaveWriteAccess`。
   - 若目标 NPC 所在地图与 `next.currentMapId` 不同，L2084/L2106 的 `canTravelVolume12Map` 会拦截自动切图；但**当玩家当前地图本身即 `npc.mapId`**（如从旧档/迁移存档进入且位于非 V12 NPC 地图，或处于对应地图状态时），UI 入口会直接绕过只读检查修改运行中 React 状态与 `latestStateRef.current`。
2. **领域系统层仅检查 V12 前缀，遗漏 V1–V11 全局门禁**：
   - [`interactNpcForExploration`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L1120-L1189)（`src/game/systems/explorationSystem.ts:1120-1189`）仅在 `node.mapId.startsWith('xii_')`（L1132–1137）时调用 `checkV12OperationAuthority`；对于全部非 `xii_` 节点（V1–V11），完全未调用 `checkGlobalStateMutationAllowed` / `checkGlobalSaveWriteAccess`，可直接触发 `addItemToInventory` + `npcDialogueTokens`（`grant_item`，L1163–1171）或 [`finalizeNodeCompletion`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L811-L885)（`complete_dialogue` / `handin_items`，写入 `completedNodes`、发放探索奖励与 `plotFlags` 等）。
   - [`interactNpcForQuest`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1227-L1323)（`src/game/systems/questSystem.ts:1227-1323`）仅在 `def.id.startsWith('q_v12_')`（L1259–1268）时调用 `checkV12OperationAuthority`；对所有非 `q_v12_` 任务（V1–V11）完全未调用 `checkGlobalStateMutationAllowed` / `checkGlobalSaveWriteAccess`，可直接触发 `notifyQuestEvent(state, { type: 'talk', npcId, questId })`、`discoveredClues.push` 与 `grantPlotFlag`。
   - 同文件导出函数 [`acceptQuest`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1170-L1187)、[`autoOfferMainQuests`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1157-L1168)、[`notifyQuestEvent`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1325-L1397)、[`grantPlayerXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L133) 与 [`grantActivePetXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L942) 自身亦未内置 `checkGlobalStateMutationAllowed`（仅靠 `App.tsx` 其他按钮经过 `mutateGame` 间接保护）。
3. **只读脚本运行时复现实证**：
   - 在已由 `settleV12CorruptionExposure` 真实触发在线 100 `corruption_ending`、`checkGlobalSaveWriteAccess === false` 且 `checkGlobalStateMutationAllowed === false` 的存档上切换至对应 NPC 地图后直接调用：
     - `interactNpcForQuest(s, 'npc_v11_shen_yan', 'q_v11_ch1_01_enter_ember')` -> 返回 `{ ok: true, advanced: true, message: '已与【沈砚】完成任务交谈（第一篇·踏入余烬（Ch1-01））。' }`，`newProgress` 推进为 `[0, 0, 1, 0, 0]`；
     - `acceptQuest(s, 'q_main_1_first_weapon', { bypassPrereqs: true })` -> 返回 `true`，任务数由 `6` 变为 `7`；
     - `interactNpcForExploration(s, 'npc_shi_yunfeng', 'node_sv_willow_core', 'grant_item')` -> 未被全局只读拒绝，直接落入 `isNodePrereqMet` 校验分支。
4. **影响与严重度判定**：
   - 若磁盘已处于 `TERMINAL_LOCKED_WITH_STATE`，[`guardedSaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L3235-L3244) 会拦截 `persistIfFormal` 写入磁盘；
   - 但该缺陷违反 D01「V1–V12 全部停止游戏进度推进、禁止仅锁定 V12、禁止通过其他系统间接修改该存档进度」验收依据，且在（a）当前会话内存态、`latestStateRef.current`、（b）初始终局持久化失败（`terminalPersisted === false`、`saveLoadStatusRef.current` 仍为 `'VALID'` 且磁盘无 `badEndingDetected`）后用户再次点击补写时，以及（c）直接领域生产 API 调用中均可产生真实状态推进，故定级为 **P1**。

---

## 五、AUDIT-C｜六槽位多副本保护与持久化回退闭环

核查 [`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) 全套持久化与多副本保护链路，未发现 P0/P1 缺陷：

1. **优先 `terminalLock` 与 `primary` 受保护回退（`3A4-1-R1` R1-02）**：
   - [`trySaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2460-L2705) 对 `TERMINAL_LOCKED` 优先执行 [`writeTerminalLockWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L1365-L1470)；即使 `terminalLock` 写入失败也不提前返回，仍执行完整受保护 `primary` 写入（先写入并字节级回读核验 `backup`，写 `primary` 后进行字节回读 + `inspectRawSavePayload` 重解码 + `ensureV12BadEndingAuthorityNormalized` 二次权威核验），返回明确的四分支结果契约。
   - 双键均失败时不伪报跨重启持久化，[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L780-L790) 维持内存只读并弹出重试持久化 / 紧急导出加密存档横幅（L3423–3491）。
2. **六副本扫描与防洗白恢复边界**：
   - [`inspectBadEndingProtectionWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L1504-L1645) 扫描 `terminalLock`、`primary`、`backup`、`preRecovery`、`resetBackupArchive`、`devSandboxBackup` 与槽位索引；
   - 已确认坏结局或证据冲突槽位严格拦截 [`recoverSaveSlotFromBackup`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4546) 原地恢复、[`performProtectedResetTransactionWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2722-L2820) 重置、[`createNewSaveInSlot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4408) 覆盖、[`importEncryptedSaveIntoSlot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4695) 覆盖及 [`guardedSaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L3185-L3380) 常规保存。
   - 对非坏结局/无冲突的纯 V12 风险损坏槽位禁用原地覆盖恢复，保留 [`recoverSaveSlotBackupIntoEmptySlot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4579) 恢复至独立空槽位；其余无污染独立槽位与非 V12 洁净槽位恢复流程保持正常。

---

## 六、AUDIT-D｜在线/离线等价性、时间水位线与去重接管

核查 [`engine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 与 [`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L5000-L5129)：

1. **统一时间水位线与来源诊断**：
   - [`enterVolume12`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3470) 不预消费 `v12CorruptionLastSettledAt`；
   - `settleV12CorruptionExposure` 单调维护 `v12CorruptionLastSettledAt = Math.max(prevWatermark, settledAtTs)` 与诊断字段 `v12CorruptionLastSettledSource`（`'online' | 'offline' | null`），非 V12 地图离线结算不推进 V12 水位线。
2. **离线窗口真幂等与暴露纠偏**：
   - [`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L101-L190) 在显式 `windowStartAt` 下校验 `0 <= windowStart <= now`，按 `effectiveStart = Math.max(windowStart, offlineMeta.lastSettledAt)` 裁剪已消费部分，再独立检查 `< 10_000 ms` 最小门槛（不通过直接返回 `null` 且零状态变更），并预捕获 `v12ExposureMapId`（采集取 `action.reqMapId`、战斗取 `combatActivity.mapId`、战败撤退取 `combatActualExposureSec`）按 `v12PrevWatermark` 仅结算未消费段；离线硬封顶 `60`，`>= 60` 保持原值且永不离线触发坏结局。
3. **在线首帧去重与确定性时钟**：
   - [`advanceGame`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L262) / [`tickGame`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L355-L401) 显式接收必填 `now`，外层采样一次并透传给全部子步及 Boss 重生；默认 `timeMode = 'wall_clock'` 在 `options.now <= v12LastAt` 时令本帧 V12 暴露增量为 `0`（消除离线结算同毫秒在线首帧双算），`simulated` 模式支持无 `Date.now()` 依赖的多步仿真。
   - 经 `rg "Date\.now\(" src/game/systems/{volume12System,engine,offlineSystem,saveSystem,modSaveMigration,leaderboardSystem,combatSystem,characterAppearanceSystem,cdkAndDiagnosticsSystem}.ts` 扫描，**命中 0 处**。
4. **在线/离线抗蚀等价性**：
   - `3A4-3-R1-02` 实跑通过：同一 R29 阶、功法、研究与地图下，在线 `advanceGame` 与离线 `calculateAndApplyOfflineProgress` 共用 `getV12CorruptionResistance` 与 `settleV12CorruptionExposure` 公式，仅存在子步 `toFixed(4)` 微小累积舍入差异（`< 0.5%`）。

---

## 七、AUDIT-E｜页面生命周期、`hidden` 停表与卸载锚点保护

核查 [`appLifecycle.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L1-L150) 与 [`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L888-L1119)：

- **规则 A（`document.hidden === true`）**：`10Hz` 主循环首行（`App.tsx:895-897`）立即返回停表；10s 自动保存定时器通过 `decideAutoSaveLifecycle` 跳过推进 `lastSavedAt`。
- **规则 B/C（隐藏入场与卸载接管）**：`onVisibilityChange` 进入隐藏时由 `decideVisibilityHiddenEntry` 计算 `anchor = Math.max(visNow, stateLastSavedAt, confirmedLastSavedAt)` 并刷盘锚定 `lastSavedAt = anchor`；隐藏态触发 `pagehide` / `beforeunload` 由 `decideUnloadLifecycleSave` 保持 `anchor` 或仅以 `anchor` 补刷，绝不使用 `unloadNow` 吞掉隐藏时长；可见态卸载则按 `unloadNow` 正常保存。
- **规则 D/E（切回与终局只读）**：切回 `elapsedSec >= 10` 先查 `checkGlobalSaveWriteAccess`，调用 `calculateAndApplyOfflineProgress(..., { now: visNow, windowStartAt: hiddenAt })` 并刷新 `mainLoopLastTimeRef.current = performance.now()`；`< 10s` 不结算且不修改状态；已锁定 `corruption_ending` 在隐藏/卸载/重开路径均只读拒绝。
- **既知边界（`P3-01`）**：[`App.tsx:974`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L974) 将监听绑定于 `shellState === 'playing'`；若玩家按 `Esc` 切入 `'paused'` 后未点击返回主标题即隐藏/关闭标签页，将沿用暂停前最后一次有效保存 `lastSavedAt`（该边界已在 `3A4-2-R1` 报告第六节记录）。

---

## 八、AUDIT-F｜R29 13 阶被动抗蚀、0.85 上限与异常输入收敛

核查 [`volume12WorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L304-L448)、[`v12ScalingSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v12ScalingSystem.ts)、[`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4959-L5160) 与 [`Volume12View.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx#L84-L90,L393-L401)：

1. **13 阶规范表与公式**：`VOLUME12_R29_CANONICAL_STAGES` 为全部 13 阶配置必填只读 `passiveCorruptionResist`：`0.10 + 0.05 * order`（仙帝三子阶段共用 `order = 0 -> 0.10`，半步祭道一至九重 `0.15..0.55`，祭道初成/稳固/深耕 `0.60/0.65/0.70`），旧 11 阶占位表 `VOLUME12_R29_INTERNAL_TIERS` 隔离未接入，未在存档写入独立抗蚀字段。
2. **四项准入门禁与总上限 `0.85`**：`getV12PassiveRealmResistance` 严格校验 `perfect_zhetian` 开启、`realmIndex === 29`、`stage === 'immortal'`、`enteredAt > 0` 与 `resolutionOk === true`，否则返回 `0`（隔离 V11）；`getV12ActiveCorruptionResistance` 保持四互斥槽位（最高 `0.75`）；`getV12CorruptionResistance` 先相加再于 `V12_CORRUPTION_RESIST_CAP (0.85)` 封顶，不因 `clone` 或 Mod 迁移重复叠加；`Volume12View`（`data-testid="v12-resistance-breakdown"`）独立展示三项数值及封顶标识。
3. **非法非空 `r29StageId` 收敛与净蚀输入校验**：[`resolveStructuredV12R29Stage`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L318-L448) 明确返回 `'invalid_stage_id_fallback'`，即使 `r29InternalTier` 合法也不降级为 `tier_only`，`cloneVolume12State` 安全归一至基础态且被动抗蚀为 `0`；[`purifyV12CorruptionSafely`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L5130-L5160) 拒绝 `NaN`/`±Infinity`/负数且零副作用，`0` 仍合法返回。

---

## 九、AUDIT-G｜`3A3-2-R1` 历史夹具同步与不变量保真

核查 [`stage_xii_batch3_3a3_2_r1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2_r1.test.ts#L657-L760) 与第十二卷历次回归套件：

- `D03` 已精确落地：`R1-B-03`（L657–720）前半部分采用真实 `seal_darkness -> 侵蚀 100` 前因触发 `corruption_ending` 并验证无法通过篡改 `copperCoffinLordPrereqUnlocked` 解锁三世铜棺；新增 `sSingleFlagForge` 单 `plotFlag` + `v12Corruption = 0` + 无结构化证据 Fail-Closed 反例（L684–701）；旧版 `fall_ominous` 保留真实双原生证据并正常收敛迁移（L704–719）。
- `R1-B-05..06` 与 `R1-B-07..12` 真结局不可伪造、有效 `shatter_origin` 优先及 Mod 往返不变量全部保留并通过实测。

---

## 十、本次只读实测结果汇总（`HEAD = 3230355`）

| 检查项 | 命令 | 实测结果 | 备注 |
|---|---|---|---|
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | **PASS**（exit 0，0 errors） | — |
| 生产构建 | `npm run build`（`vite build`） | **PASS**（exit 0，1799 modules，9.26s） | — |
| 3A4 专项测试套 | `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | **PASS**（4 suites / 26 tests：26 pass, 0 fail） | 覆盖 3A4-1 / 3A4-2 / 3A4-2-R1 / 3A4-3 / 3A4-3-R1 |
| V11 & V12 全量回归套 | `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | **PASS**（32 suites / 286 tests：286 pass, 0 fail） | 零回退 |
| 全仓 `npm test` 对照基线 | `npm test` | **405 tests：378 pass, 27 fail**（exit 1） | 经日志比对，27 项失败与 `3230355` 前序各阶段（`3A4-1` 至 `3A4-3-R1`）既定历史失败清单逐项完全一致（`Ascension Gear Chain 4`、`Stage 18.1–18.3`、`B32/B33/B34/B35`、`R4-GATE-06`），**新增失败为 0** |
| 核心系统 `Date.now(` 扫描 | `rg "Date\.now\(" src/game/systems/{9 core files}.ts` | **PASS**（0 命中） | — |
| 审计外置只读复现脚本 | `node --import tsx .../scratch/audit_verify.ts` | **复现 P1-01 & 核验 R16-KIND-04** | `interactNpcForQuest` 与 `acceptQuest` 在锁定态成功推进；`online_corruption_100 + fall_ominous` 正确进入冲突隔离 |

---

## 十一、P0 / P1 / P2 / P3 问题清单

### P0（阻塞级）
- **0 项**。未发现可恢复已持久化坏结局至正常可玩或可导致真结局权限滥开的 P0 漏洞。

### P1（严重缺陷）
- **`P1-01`｜V1–V11 NPC 探索与任务交互入口绕过 D01 全局只读门禁**
  - **涉及位置**：
    - [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L2073-L2119)：`handleNpcExplorationAction`（L2073–2097）、`handleTalkQuestNpc`（L2099–2119）；
    - [`src/game/systems/explorationSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L1120-L1189)：`interactNpcForExploration`（仅检查 `node.mapId.startsWith('xii_')`）；
    - [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1227-L1323)：`interactNpcForQuest`（仅检查 `def.id.startsWith('q_v12_')`），连同导出的 `acceptQuest`（L1170）、`autoOfferMainQuests`（L1157）、`notifyQuestEvent`（L1325）、`grantPlayerXp`（L133）与 `grantActivePetXp`（L942）均缺少内置 `checkGlobalStateMutationAllowed` 门禁。
  - **实测依据**：在 `corruption_ending` 锁定存档处于对应非 V12 地图时，直接调用 `interactNpcForQuest` 与 `acceptQuest` 均成功推进任务进度与任务列表；UI 入口亦绕过 `applyStateAction` 直接更新 `latestStateRef.current` 与 `gameState`（若 `terminalPersisted === false`，甚至可在补写持久化前污染待落盘状态）。
  - **建议修复方向（本阶段仅记录，不实施）**：
    1. 在 `App.tsx` 中将 `handleNpcExplorationAction`、`handleTalkQuestNpc`（以及 `handleInvestigateNode`、`handleStartTimedExploration`、`handleSubmitPuzzle` 等未统一走 `applyStateAction` 的事件处理器）统一收敛至 `applyStateAction` / `checkGlobalSaveWriteAccess`；
    2. 在 `explorationSystem.ts` 的 `interactNpcForExploration` 与 `questSystem.ts` 的 `interactNpcForQuest`、`acceptQuest`、`autoOfferMainQuests`、`notifyQuestEvent`、`grantPlayerXp`、`grantActivePetXp` 入口首行统一接入 `checkGlobalStateMutationAllowed` 拦截 V1–V12 全部调用，并补充覆盖非 V12 地图坏结局存档的 UI/领域只读回归测试。

### P2（中等问题）
- **`P2-01`｜`Volume12View` 部分终局/净蚀按钮缺少只读视觉禁用态及 `TitleScreen` 旧版单槽分支残留按钮**
  - **涉及位置**：[`Volume12View.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx#L405-L426,L773-L826) 未基于 `writeAccess.allowed` 为净蚀、决战及结局按钮添加 `disabled` 属性（虽实际点击会被 `mutateGame` / `applyStateAction` 安全拦截）；[`TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx#L690-L716) 旧版单槽分支未像生产六槽位分支（L986）那样隐藏「重开江湖」按钮（虽受底层重置事务守卫保护）。
  - **建议修复方向**：为 `Volume12View` 在 `!writeAccess.allowed` 下补齐 `disabled` 状态，并在 `TitleScreen` 单槽兼容分支同步隐藏重置按钮。

### P3（低影响 / 已知边界）
- **`P3-01`｜`shellState === 'paused'` 状态下切后台/关闭页面边界**：如第七节所述，[`App.tsx:974`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L974) 仅在 `playing` 挂载页面隐藏与卸载监听；暂停态直接关页以进入暂停前最后一次有效保存点为准（已在 `3A4-2-R1` 报告登记）。
- **`P3-02`｜`D04` `OfflineReport` 第十二卷摘要**：依正式批准决策保持延后，不纳入本批次范围。

---

## 十二、未验证项与客观限制说明

1. 本次纯 CLI 终审未重新启动 Chromium Playwright 实机浏览器对 `3A4-2-R1` 7 组标签页隐藏/关闭场景与 `3A4-3` UI 实时刷新场景执行二次实时点击（相关场景逻辑与单测已通过 `appLifecycle.ts`、`App.tsx`、`Volume12View.tsx` 源码核查及 `stage_xii_batch3_3a4.test.ts` 26/26 实测确认，真机浏览器记录以 `3A4-2-R1` 及 `3A4-3` 报告为准）。
2. 只读脚本对 `interactNpcForExploration` 在 `node_sv_willow_core` 验证了入口绕过全局只读直达前置检查、`interactNpcForQuest` 与 `acceptQuest` 验证了实际状态推进突变；`finalizeNodeCompletion` 全奖励落盘分支系通过源码链路（`App.tsx:2073-2097` + `explorationSystem.ts:1120-1189,811-885`）直接核实。

---

## 十三、最终验收结论

**结论：`FAIL`（`P0 = 0`、`P1 = 1`、`P2 = 1`、`P3 = 2`）**

`Stage XII-BATCH3-3A4-1`、`3A4-2`、`3A4-3` 及其全部 `R1` 成果在**权威判定优先级与 R16 规范（AUDIT-A）、六槽位持久化与 `terminalLock` 回退（AUDIT-C）、在线/离线时间水位线与窗口幂等（AUDIT-D）、隐藏与卸载时间锚点保护（AUDIT-E）、R29 13 阶被动抗蚀与 0.85 上限收敛（AUDIT-F）、历史测试夹具保真（AUDIT-G）**方面均已实现并通过实测；但由于在全链路跨系统审计（**AUDIT-B**）中查明并复现了 **`P1-01`（`App.tsx` 与 `explorationSystem.ts` / `questSystem.ts` 的 V1–V11 NPC 探索/任务交互入口遗漏 D01 全局只读门禁）**，按只读终审准则裁定为 **`FAIL`**，建议在独立窄范围 `3A4-4-R1` 定向修复该 `P1-01`（及顺手评估 `P2-01`）后再提交复审，未合并或改动 `main`。
