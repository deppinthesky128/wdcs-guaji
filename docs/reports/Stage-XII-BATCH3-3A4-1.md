# Stage XII-BATCH3-3A4-1｜第十二卷坏结局权威判定、全局存档只读锁定与在线侵蚀终局实施报告

## 1. 基线与交付概览

| 项目 | 值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 实施分支 | `test/xii-batch3-3a4-1` |
| 设计冻结基线 SHA（分支起点） | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00`（`DESIGN-01` + `R1`–`R16`） |
| 固定源码基线 SHA（`test/xii-batch3-3a3-2-r1`） | `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` |
| `origin/main` SHA（全程未变更） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 交付报告 | `docs/reports/Stage-XII-BATCH3-3A4-1.md` |
| 新增专项测试 | `src/game/stage_xii_batch3_3a4.test.ts` |

本报告严格按 `Stage-XII-BATCH3-3A4-DESIGN-01` 及 `R1`–`R16`、`D01`–`D04` 已冻结契约完成 **3A4-1-A 至 3A4-1-F** 全部 6 个工作包落地：

- **未启动 `3A4-2`**：离线时间窗口 `windowStartAt` 幂等重放防重未纳入本批次。
- **未启动 `3A4-3`**：`D02` 境界被动抗蚀（`0.10 + 0.05 * order` 与 `0.85` 总上限）未提前改动，现有第十二卷被动抗蚀及 `0.75` 上限保持不变。
- **未修改 `D04`**：`OfflineReport` V12 侵蚀摘要继续延后，不扩大修改范围。
- **零修改历史报告与 CSV**：`DESIGN-01`、`R1`–`R16`、历史审计报告及历史 CSV 均保持零改动。

---

## 2. 六大工作包实施追踪

### 2.1 3A4-1-A：坏结局证据结构与权威判定（`R1`–`R16`）

- 核心实现位于 [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) 与 [`src/game/systems/volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)：
  - 冻结 `Volume12BadEndingEvidence`、`Volume12LegacyMigrationProvenance` 与三类合法枚举 `online_corruption_100` | `legacy_fall_ominous_migrated` | `legacy_corruption_100_normalized`。
  - [`validateV12BadEndingEvidence`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1505) 运行时严格校验枚举、触发侵蚀值、因果时间窗口（`enteredAt <= triggeredAt <= now + 300_000`）、地图 ID、`reason` 模板前缀及 Step 2A 五锚点（`corroborationCount >= 3`）。
  - [`checkStep2BCrossFieldConsistency`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1724) 实现 R16 两层 `kind`-specific 起源门禁（非 legacy 证据严禁接受顶层 `fall_ominous`）、全部 `seal`/`shatter` 通用冲突门禁、Case A（`externalAnchorCount >= 3` 且独立于 history 与 provenance markers）、Case B/C1/C2/D 分支。
  - [`resolveV12AuthoritativeEndingState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1989) 与 [`ensureV12BadEndingAuthorityNormalized`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2704) 统一 `Step 0 -> Step 7`（`Priority 1 -> Priority 2 -> Priority 4A/4B -> Step 5 -> Step 6/7`），收敛态严格限制为 `PLAYABLE` / `TERMINAL_LOCKED` / `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
  - 修复要点：
    1. `syncSingleSlotInIndex` 仅在 `endingReached === 'corruption_ending' && endingLocked` 时标记 `badEndingLocked`，避免把合法 `shatter_origin` 误判为跨副本冲突。
    2. `applyAuthoritativeResolutionToState` 与 `cloneVolume12State` 在 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 下统一剥离伪造 `shatter_origin` 状态与 `flag_v12_ending_shatter_origin` / `flag_v12_copper_coffin_lord_prereq`。
    3. `ensureV12BadEndingAuthorityNormalized` 在 Mod 关闭态下透传并合并 `modSaves.perfect_zhetian`（含 `modCodexItems`、`enabledMods.perfect_zhetian: true` 只读视图），保证合法 `shatter_origin` Mod OFF→ON 无回归的同时，阻止通过修改 JSON 关闭 Mod 解除坏结局全局只读锁（`E15`）。

### 2.2 3A4-1-B：旧存档迁移与历史证据恢复

- Priority 4A 取消单字段 `OR` 放行，要求双原生来源印证，迁移后统一规范为 `endingReached = 'corruption_ending'` 并保留 `'fall_ominous'` 至 `['fall_ominous', 'corruption_ending']`（`R7-FIX-04`），幂等重加载不重复迁移。
- Priority 4B 严格执行 `H2 && H3` 交叉核验；若普通字段损坏且无真实历史侵蚀数值来源，禁止虚构或回填 `95`（`R6-FIX-01`），直接隔离为 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
- 所有非有限数值（`NaN`、`Infinity`、`-Infinity`、负数）统一净蚀归 `0` 且绝不误触坏结局。

### 2.3 3A4-1-C：全局存档只读门禁（`D01`）与显式 `now` 注入（`R5`/`R6`/`R7`）

- [`checkGlobalSaveWriteAccess`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2813) 与 `checkGlobalStateMutationAllowed` 全面接入 V1–V12 状态变更入口：
  - `engine.ts`（`advanceGame` / `tickGame` / 采集 / 制作 / 修炼 / 仙道支线 / 停机）、`combatSystem.ts`、`offlineSystem.ts`、`darkErosionSystem.ts`、`v11CorruptionSystem.ts`、`aboveHeavensSystem.ts`、`virtualGodRealmSystem.ts`、`upperRealmSystem.ts`、`nineHeavensSystem.ts`、`exoticRealmSystem.ts`、`borderWarSystem.ts`、`immortalDomainSystem.ts`、`seaVoyageSystem.ts`、`ultimateAncientLandSystem.ts`、`explorationSystem.ts`、`inventorySystem.ts`、`questSystem.ts`、`realmSystem.ts`、`daoTreeSystem.ts`、`combatBuildSystem.ts`、`talentsSystem.ts`、`tenFiendsSystem.ts`、`titlesSystem.ts`、`historicalClueSystem.ts`、`worldLawAnomalySystem.ts`、`characterAppearanceSystem.ts`、`cdkAndDiagnosticsSystem.ts`。
- 明确保留查看、导出镜像（JSON / `WDCS1.`）、跨槽切换及在非锁定槽位新建独立存档。
- [`advanceGame`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L262) / `tickGame` / `calculateAndApplyOfflineProgress` / `createInitialGameState` 采用合法 TypeScript `options` 签名并强制传入有限合法 `now: number`；同一 `advanceGame` 帧内全部 `tickGame` 子步共享同一 `now`；`pushV12Log` / `appendLog` / `createUid` 支持确定性时间戳透传，`Date.now` spy 抛错时 `advanceGame` 全链路可完整执行。

### 2.4 3A4-1-D：全图在线侵蚀 100 终局触发与 UI 两阶段提交（`R2-FIX-02` / `R3-FIX-02`）

- [`settleV12CorruptionExposure`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4900) 在全部 28 张第十二卷地图在线侵蚀达到 `100` 时：
  - 先通过 [`lockV12CorruptionBadEnding`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2862) 校验并原子写入 `v12Corruption = 100`、`badEndingEvidence.kind = 'online_corruption_100'`、`endingReached = 'corruption_ending'`、`endingLocked = true`，避免先写 `100` 导致被预归一化误判为 `legacy_corruption_100_normalized`。
  - 触发终局后立即终止本帧战斗/活动与后续奖励结算（`tickGame` / `advanceGame` 中止剩余子步）。
- 离线侵蚀继续严格封顶 `V12_CORRUPTION_OFFLINE_CAP (60)`，`>= 60` 保持原值且离线永不触发坏结局。
- [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx)、[`src/components/TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx)、[`src/components/Volume12View.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx)、[`src/components/ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx)：
  - `applyStateAction` 实施两阶段提交：操作前检查已持久化读锁；首次在线 100 终局强制提交内存只读态并尝试持久化（不受 `persist: false` 跳过）；落盘失败时保留内存只读态并提供重试持久化与紧急导出入口。
  - `TitleScreen` 呈现终端锁定/冲突徽章、空槽位备份恢复按钮与可读备份预览（`slot-backup-preview-readonly`）。

### 2.5 3A4-1-E：六槽位多副本保护与持久化边界（`R2-FIX-03` / `R3-FIX-03`）

- [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) 统一扫描 `primary`、`backup`、`preRecovery`、`resetBackupArchive`、`resetTx`、`terminalLock` 与 `SaveSlotMeta`：
  - 确认坏结局或证据冲突槽位严格拒绝原地恢复（`recoverSaveSlotFromBackup`）、重置（`performProtectedSlotResetTransaction`）、原地覆盖新建（`createNewSaveInSlot`）、原地导入覆盖（`importEncryptedSaveIntoSlot`）与沙盒还原（`restoreSlotSandboxBackup`）。
  - 对非终局锁的纯损坏 V12 风险槽位（`hasV12Risk && !badEndingDetected && !conflictDetected`）禁止原地恢复，但允许 [`recoverSaveSlotBackupIntoEmptySlot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4459) 恢复至独立空槽位。
  - 对非 V12 洁净槽位（`!hasV12Risk && !badEndingDetected && !conflictDetected`）保留原有 `backup` / `preRecovery` 原地恢复兼容性（验证 `stage18_6b0_save_safety.test.ts` 与 `stage18_8_six_slot_saves.test.ts` 全部通过）。
  - `parsePlainSaveJsonDetailed` 即使在 JSON `enabledMods.perfect_zhetian` 被篡改为 `false` 且顶层残余 `data.volume12` 时仍保留已锁/冲突 V12 状态并交由权威判定处理。

### 2.6 3A4-1-F：历史测试夹具同步（`D03`）与专项回归测试

- 历史夹具严格按已批准决策与冻结规则同步（未削弱原有不变量）：
  - [`src/game/stage_xii_batch3_3a3_2_r1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2_r1.test.ts)（`D03`）：`R1-B-03` 改为真实坏结局前因并新增单 `plotFlag` + `v12Corruption=0` Fail-Closed 反例；`R1-B-07..12` 区分单坏 flag 剥离通过（`T-R10-01`）与无实证孤立双标记 bucket 隔离。
  - [`src/game/stage_xii_batch3_3a3_2.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2.test.ts) & [`src/game/stage_xii_map_01.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts)：同步在线 `100` 触发阈值（`3A3-2-15`/`16`/`18`、Map #12）、`R7-FIX-04` `'fall_ominous'` 历史保留、`R9-FIX-03` `3A3-2-27 Case 2` 冲突隔离及 `3A3-2-29` `endingLocked=true` 安全隔离断言。
  - 更新既有测试/runner 的显式 `now` 参数传递，保持原有测试断言语义与时钟口径一致。
- 新增专项套件 [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts) 覆盖 7 个完整测试组：
  - `R16-KIND-01..08`（两层 Step 2B kind 起源门禁）
  - `R15-A-01..06`、`R15-SEAL-01..10`、`R15-ANCHOR-01..06`、`T-R13-STEP2B-LEGACY-FO-CONFLICT`
  - `T-R11-01`、`T-R12-01..03`、`T-R10-01..06`、`R9-FIX-01..03`
  - `R5` Priority 4A/4B、`R6-FIX-01`（禁止虚构 95）、`R7-FIX-04`（旧版迁移与重载幂等）
  - `E01`–`E03` 全 28 张 V12 地图在线 100 触发 + `R7-FIX-03` `Date.now` spy 抛错确定性 `advanceGame` + V1–V12 全局只读门禁
  - `E14`–`E19`（篡改恢复、证据拒绝、`E15` Mod-OFF JSON 防绕过、非有限数值净蚀归 0、离线 `<=60` 与 `>=60` 保值）
  - `R3-FIX-03` / `3A4-1-E` 六槽位多副本保护与空槽位恢复边界

---

## 3. 全量验证实测结果

以下所有检查均在最终提交前基于最新工作树实际运行完成（零跳测、零屏蔽）：

| 验证项 | 命令 | 实测结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | **通过（exit 0，0 错误）** |
| 生产构建 | `npm run build`（`vite build`） | **通过（exit 0，1798 modules，4.34s）** |
| 核心系统零 `Date.now(` 扫描 | `rg "Date\.now\(" src/game/systems/{volume12System,engine,offlineSystem,saveSystem,modSaveMigration,leaderboardSystem,combatSystem,characterAppearanceSystem,cdkAndDiagnosticsSystem}.ts` | **通过（0 命中，`rg_exit=1`）** |
| V11 + V12 + 3A4-1 回归套 | `node --import tsx --test src/game/stage_xi17_*.test.ts src/game/stage_xii_*.test.ts` | **267 / 267 通过（29 suites，0 fail，0 skipped，exit 0）** |
| 全仓库回归测试对比基线 | `npm test` vs 源码基线 `3a176966`（`405` tests） | **378 通过 / 27 项既有基线失败（`diff` 验证 `EXACT_MATCH`，0 新增回归）** |
| 历史文档与 CSV 完整性 | `git status --short docs/` | **零修改（`DESIGN-01`/`R1`–`R16`、历史审计报告及历史 CSV 全数原样保留）** |

说明：`npm test` 中的 27 项失败与固定源码基线 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 跑测结果逐项完全一致（涉及 `Ascension Gear Chain 4`、`B32`/`B33`/`B34`/`B35` 既定数值对比与 `Stage 18.1`–`18.3`/`R4-GATE-06` 既有失败项，均非 `3A4-1` 改动引入）。

---

## 4. 下一步建议

- 本分支已完成 `3A4-1` 全部实现、全套验证与文档交付，等待独立审核；在确认通过前**不合并 `main`**、**不提前启动 `3A4-2` / `3A4-3`**。
