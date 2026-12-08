# Stage XII-BATCH3-3A4-DESIGN-01-R4｜第四次独立审核问题修订报告

> **文档性质**：第四次设计审核修订报告（只读源码核查 + 设计文档修订，**未修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序设计/历史报告；尚未实施任何源码，未进入 `3A4-1`，未合并至 `main`**）。
> **设计分支**：`test/xii-batch3-3a4-design-01`
> **父提交基线**：`8930073a7a5261a9fdba7072806376cf66d3eb1e`
> **固定源码基线**：`test/xii-batch3-3a3-2-r1` @ `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> **前序设计文档**：[`Stage-XII-BATCH3-3A4-DESIGN-01.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md)、[`Stage-XII-BATCH3-3A4-DESIGN-01-R1.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md)、[`Stage-XII-BATCH3-3A4-DESIGN-01-R2.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R2.md)、[`Stage-XII-BATCH3-3A4-DESIGN-01-R3.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md)（均保持原文零改动）
> **修订日期**：2026-12-08

---

## 一、R3 三项 P1 与四项 P2 逐项修订对照表

| 修订编号 | 等级 | R3 原设计缺口 | R4 修正方案核心 |
| :--- | :---: | :--- | :--- |
| **`R4-FIX-01`** | **P1** | R3 分支 4B 允许 `enteredAt > 0 && sanitizedCorruption >= 95 && endingLocked === true && flag_v12_ending_corruption` 三字段组合直接通过（缺少 `endingReached`、`endingHistory` 与 `badEndingLockedReason` 历史来源验证）；且未说明 Priority 3（历史 `100` 缺标记归一化）与“拒绝无历史来源的 `100 + endingLocked + flag`”之间的作用域界限。 | 经核查固定基线 `3a176966` 与早期 `1b90966b`，确认历史上不存在“仅有三字段而缺 `endingReached`/`endingHistory`/`badEndingLockedReason`”的合法旧版；彻底取消无条件三字段标准路径，4B 必须优先验证真实历史来源（`endingReached` + `endingHistory` + `badEndingLockedReason`），仅在强历史来源下保留单字段损坏自愈；同时将 Priority 3 严格限定于真正缺少坏结局标记且无矛盾伪造锁的旧档，拒绝无历史来源的 `95/100 + endingLocked + flag`。 |
| **`R4-FIX-02`** | **P1** | 基线 `engine.ts:266-280` 中 `totalPlaySeconds += dt` 与 `tickExplorationTimers`（可调用 `finalizeNodeCompletion` 发放探索奖励）位于 V12 侵蚀结算之前；R3 未将该顺序倒置彻底重排到 `tickGame` 最前，且未定义 `advanceGame` 子步中止的明确返回信号。 | 将全局只读前检与 V12 在线侵蚀终局检查挪至 `tickGame` 所有进度操作最前方（在 `totalPlaySeconds`、`tickExplorationTimers`、V11、`computeDerivedStats`、`syncLeaderboardPeakCombatPower`、被动回复与四类活动之前）；扩展 `TickEvents` 增加 `terminalTriggered` 与 `terminalTransitionedThisTick`，`advanceGame` 每子步后检查并 `break` 跳过 `bossRespawns`；同步处理 10X 倍速子步时间预算与 10Hz 主循环原子提交。 |
| **`R4-FIX-03`** | **P1** | R3 虽然设计了 `inspectSlotBadEndingProtection`，但未将其接入正常加载入口 `loadSaveSlot` 与 App 启动/切槽链路；当 `primary` 正常而 `backup` / `preRecovery` / `resetBackupArchive` / `terminalLock` 存在坏结局时，正常读档会直接返回可游玩状态。 | 将 `inspectSlotBadEndingProtection(slotId, now)` 提升为**全部读取、加载、启动、切槽、恢复、重置与写入操作共用的统一前置门禁**（覆盖 `loadSaveSlot`、`inspectAndLoadSaveFromStorage`、`App.tsx` 启动 `autostartPlaying` 与 `handleContinueSlot`、`recoverSaveSlotFromBackup`、`performProtectedSlotResetTransaction`、`importEncryptedSaveIntoSlot`、`createNewSaveInSlot`、`restoreSlotSandboxBackup`）；任一副本命中有效坏结局即先提升为全局只读锁态再返回。 |
| **`P2-01`** | **P2** | 纯验证函数内曾混用 `Date.now()`；未来时钟偏差容差未固定。 | `validateV12BadEndingEvidence`、`resolveV12AuthoritativeEndingState`、`ensureV12BadEndingAuthorityNormalized`、`inspectSlotBadEndingProtection` 全部采用显式注入参数 `now`（纯逻辑零 `Date.now()`）；固定未来时钟偏差容差 `V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS = 300_000`（5 分钟），同一输入+同一 `now` 严格确定性。 |
| **`P2-02`** | **P2** | `terminalLock` 键名在 `slotId` 与 `namespaceId` 间映射未统一至单一函数接口。 | 在 `saveSystem.ts` `SaveKeyNamespace` 统一定义 `terminalLock` 字段，并提供 `getTerminalLockStorageKey`、`readV12TerminalLockRecord`、`validateV12TerminalLockRecord`、`writeV12TerminalLockRecord`、`clearInvalidV12TerminalLockMarker` 五个唯一接口，禁止其他模块手动拼键。 |
| **`P2-03`** | **P2** | `advanceGame` 终局中断缺少明确事件字段与子步跳出/后置逻辑拦截规约。 | 与 `R4-FIX-02` 合并定稿 `TickEvents.terminalTriggered` / `terminalTransitionedThisTick` 信号、子步 `break` 及 `bossRespawns` 跳过逻辑。 |
| **`P2-04`** | **P2** | `primary`、`backup`、`terminal lock` 在非事务 `localStorage` 下部分写入成功/失败的恢复语义未成表。 | 建立完整 6 组合部分写入恢复矩阵，明确单 key 写入原子性 vs 跨 key 部分写入识别（OR 语义提升有效坏结局）、防旧正常档回写覆盖及完全不可写能力边界。 |

---

## 二、固定源码基线真实依据核查（`3a176966` 与历史演化）

依据任务要求，逐一核实固定源码基线 [`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`](https://github.com/deppinthesky128/wdcs-guaji/commit/3a176966bff04eaffc2bbc0aebf3c9d947c6d66e)（及前序演化提交 `1b90966bba`）中真实存在的代码锚点：

1. **旧版坏结局字段真实产生逻辑**：
   - **`Stage XII-MAP-01` 早期版本**（`test/volume-12-map-01 @ 1b90966bba`）：[`resolveVolume12Ending`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) 在 Ch7 且 `v12Corruption >= 95` 时写入 `v12.endingReached = 'fall_ominous'` 与 `grantPlotFlag(state, 'flag_v12_ending_fall_ominous')`；当时不存在 `endingHistory`、`endingLocked`、`badEndingLockedReason` 与 `flag_v12_ending_corruption`。
   - **`Stage XII-BATCH3-3A3-2` / `3A3-2-R1` 版本**（`3a176966`）：
     - 在线手动触发路径 [`resolveVolume12Ending`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4134-L4150)：同时原子写入 `v12.endingReached = 'corruption_ending'`、`v12.endingHistory`（去重包含 `'corruption_ending'`）、`v12.endingLocked = true`、`v12.badEndingLockedReason = '在第七篇黑暗祭坛承受高浓度原初侵蚀同化（>=95），坠入不可逆侵蚀坏结局。'` 与 `grantPlotFlag(state, 'flag_v12_ending_corruption')`。
     - 读档/对账迁徙路径 [`convergeV12EndingsFromContext`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1538-L1557)：在检测到 `flag_v12_ending_corruption` 或 `flag_v12_ending_fall_ominous` 时，同样**成套写入** `endingReached: 'corruption_ending'`、`endingHistory`（包含 `'corruption_ending'`）、`endingLocked: true` 与默认 `badEndingLockedReason`（上述同一字符串模板）。
   - **关键源码结论**：在基线所有历史生产版本中，**不存在**会“只生成 `v12Corruption >= 95 + endingLocked = true + flag_v12_ending_corruption` 却同时缺少 `endingReached = 'corruption_ending'`、`endingHistory` 含 `'corruption_ending'` 和 `badEndingLockedReason`”的合法生产存档格式（仅 [`stage_xii_realm_implement_01_b1.test.ts:285-287`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_realm_implement_01_b1.test.ts#L285-L287) 中存在过删除测试字段的夹具测试）。因此，`95/100 + endingLocked + flag` 若没有历史来源，不具备合法历史格式依据，必须拒绝！
2. **`tickGame` 与 `advanceGame` 真实源码调用链**（[`src/game/systems/engine.ts:200-350`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L200-L350)）：
   - `tickGame` 在 `L266` 先执行 `state.statsTracker.totalPlaySeconds += dt`，`L267` 调用 [`tickExplorationTimers`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L1248-L1268)（其内部 `L1264` 调用 `finalizeNodeCompletion` 完成节点并发放探索奖励），`L270-275` 结算 V11，直到 `L278-280` 才调用 `settleV12CorruptionExposure`；随后 `L282-283` 调用 `computeDerivedStats` 与 `syncLeaderboardPeakCombatPower`，`L286-289` 回血回蓝，`L291-475` 执行 `combat`/`cultivating`/`gathering`/`crafting`；
   - `advanceGame`（`L200-245`）拆分 `<= 0.2s` 子步循环调用 `tickGame`，并在循环结束后于 `L225-238` 执行 `bossRespawns` 加速扣减。
3. **六槽位加载与恢复真实源码调用链**（[`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) 与 [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx)）：
   - `loadSaveSlot(slotId, now)`（`saveSystem.ts:2873-2912`）仅调用 `inspectSaveSlot(slotId, now)` → `inspectAndLoadSaveWithKeys`；当 `keys.primary` 为 `VALID` 时直接返回 `inspection.state`，**未检验** `keys.backup`、`keys.preRecovery`、`keys.resetBackupArchive`、`keys.devSandboxBackup`、`keys.resetTx` 或独立终端锁；
   - `App.tsx:444-465` 在 `?autostart=1` 时甚至直接读取 `slot1Inspection.state` 而不经过统一槽位保护门禁；
   - `inspectSaveBackupWithKeys`（`saveSystem.ts:1051-1097`）仅在存在 `interruptedResetTx` 时读取 `resetBackupArchive` / `preRecovery`，平时仅看 `keys.backup`；`cdkAndDiagnosticsSystem.ts:603-613` 的 `restoreSlotSandboxBackup` 亦未检验坏结局锁。

---

## 三、`R4-FIX-01`：4B 旧版兼容判定树与完整证据模型

### 3.1 4B 合法历史来源定义与有限兜底边界
1. **历史来源特征集合（核验 `3A3-2` / `3A3-2-R1` 真实写入字段）**：
   - **源 H1**：`rawEndingReached === 'corruption_ending'`
   - **源 H2**：`Array.isArray(rawEndingHistory) && rawEndingHistory.includes('corruption_ending')`
   - **源 H3**：`typeof rawBadEndingLockedReason === 'string' && matchesLegacy3A3_2_R1ReasonTemplate(rawBadEndingLockedReason)`（精确白名单前缀：`'在第七篇黑暗祭坛承受高浓度原初侵蚀同化（>=95），坠入不可逆侵蚀坏结局'`）
2. **明确废除无条件三字段兜底**：
   - 对于**无历史来源**（即 `H1`、`H2`、`H3` 均不成立）的 `A+B+C` 组合（无论 `v12Corruption` 为 `95` 还是 `100`）：**不存在会产生该格式的合法旧生产版本，因此无条件禁止通过**！
   - **关于 Priority 3（历史 `100` 缺坏结局标记旧档归一化）的作用域边界澄清**：
     - 唯一需要 Priority 3 兜底的历史场景是：`3a176966` 及之前尚未实现在线 100 自动锁的版本中，玩家在线挂机达到 `v12Corruption === 100` 但尚未主动触发结局、导致**既没有 `endingLocked` 也没有 `flag_v12_ending_corruption`** 的旧档（即：`enteredAt > 0 && rawWasFinite && sanitizedCorruption >= 100 && !src.endingLocked && !hasCorruptionFlag && !H1 && !H2 && !H3`）。
     - 反之，若某存档**同时出现 `endingLocked === true` 与 `flag_v12_ending_corruption`**，却**完全缺失 `H1`/`H2`/`H3`（以及无有效 `badEndingEvidence`）**——说明它既不是缺少坏结局标记的 `3a176966` 普通 `100` 旧档，也不符合任何旧版坏结局生产写入格式，属于**矛盾伪造状态（含 `95 + endingLocked + flag` 与 `100 + endingLocked + flag`）** → **严禁由 Priority 3 洗白，必须落入 Priority 5 剥离伪造锁与 flag 并拒绝！**
3. **4B 单字段损坏自愈条件（仅当有独立历史来源支撑时才允许恢复）**：
   记常规四项指标为：
   - `A`：`rawWasFinite && sanitizedCorruption >= 95`
   - `B`：`src.endingLocked === true`
   - `C`：`plotFlags.includes('flag_v12_ending_corruption')`
   - `D`：`H1`（`rawEndingReached === 'corruption_ending'`）
   并记强历史源为 `H2`（`endingHistory` 含 `'corruption_ending'`）与 `H3`（`badEndingLockedReason` 命中旧版合法模板）。
   **4B 通过的唯一充分必要条件**（需 `enteredAt > 0`）：
   - **完整合法旧档**：`(A && B && C && D && H2 && H3)`（或 `(A && B && C && D && (H2 || H3))`）；
   - **单个普通字段损坏自愈**：
     - 仅 `A`（`v12Corruption`）损坏：`(B && C && D && H2 && H3)` 成立 → **允许恢复**；
     - 仅 `B`（`endingLocked`）损坏：`(A && C && D && H2 && H3)` 成立 → **允许恢复**；
     - 仅 `C`（`flag_v12_ending_corruption`）损坏：`(A && B && D && H2 && H3)` 成立 → **允许恢复**；
     - 仅 `D`（`endingReached`）损坏：`(A && B && C && H2 && H3)` 成立 → **允许恢复**！
   - *严密性验证*：在以上全部 4 种单字段损坏中，**至少保留 2 项独立历史来源（`H2` + `H3`，且正常场景另有 `D`）与 3 项其余核心字段**；而对于伪造档（`95 + endingLocked + flag` 无历史源、`100 + endingLocked + flag` 无历史源、孤立 `flag`、孤立 `endingLocked`、`v12Corruption < 95` 无历史源），因 `H2`/`H3` 缺失，**全部 100% 拒绝！**

### 3.2 4B 旧版兼容迁移判定树

```mermaid
flowchart TD
    IN["输入上下文 (enteredAt, v12Corruption, endingReached, endingHistory, endingLocked, badEndingLockedReason, plotFlags, badEndingEvidence, now)"] --> S0["Step 0: sanitizeV12CorruptionValue(v12Corruption)<br/>NaN/±Infinity -> 0 (rawWasFinite=false); 有限值钳制 [0,100]"]
    S0 --> P1{"Priority 1: hasExternalEvidence 且<br/>shatter_origin 11项连续世界实证 + flag 全通?"}
    P1 -- "是" --> O1["胜出: shatter_origin (真结局优先)<br/>剥离一切坏结局证据与 flag"]
    P1 -- "否" --> P2{"Priority 2: validateV12BadEndingEvidence(evidence, ctx, now) === true?"}
    P2 -- "是" --> O2["胜出: corruption_ending<br/>依证据恢复锁定态 (不篡改 4A 真实历史侵蚀值)"]
    P2 -- "否" --> P4A{"Priority 4A: enteredAt > 0 且存在原始 fall_ominous<br/>(flag_v12_ending_fall_ominous / rawEndingReached==='fall_ominous' / history 含之)?"}
    P4A -- "是" --> O4A["迁移 4A -> corruption_ending<br/>保留真实 sanitizedCorruption (绝不写入假95)<br/>生成 badEndingEvidence + legacyMigrationProvenance"]
    P4A -- "否" --> P4B{"Priority 4B: enteredAt > 0 且强历史来源 H2+H3 成立?<br/>(H2: history含corruption_ending; H3: reason命中旧版合法模板)"}
    P4B -- "是" --> C4B{"检查 {A:>=95, B:locked, C:flag, D:reached} 完整或仅单项损坏?<br/>即: count(A,B,C,D) >= 3"}
    C4B -- "是" --> O4B["4B 兼容/自愈 -> corruption_ending<br/>补全锁定字段与 badEndingEvidence (sourceType='3a3_2_r1_legacy_triad')"]
    C4B -- "否" --> P5
    P4B -- "否" --> P3{"Priority 3: 确属缺少坏结局标记的 3a176966 历史100旧档?<br/>enteredAt > 0 && rawWasFinite && sanitizedCorruption >= 100<br/>&& !endingLocked && !hasCorruptionFlag && !H1 && !H2 && !H3<br/>&& !(!hasExternalEvidence && rawEndingReached==='shatter_origin')"}
    P3 -- "是" --> O3["历史 100 缺标记旧档归一化 -> corruption_ending<br/>生成 legacy_corruption_100_normalized 证据"]
    P3 -- "否" --> P5{"Priority 5: 存在无历史源伪造组合?<br/>(95/100+locked+flag无H2/H3, 孤立flag, 孤立locked, 空壳evidence)"}
    P5 -- "是" --> O5["Fail-Closed 拦截!<br/>剥离 flag_v12_ending_corruption / 伪造 evidence / 伪造 endingLocked<br/>若无 seal_darkness 则归 endingReached='none'"]
    P5 -- "否" --> O6["Priority 6: seal_darkness (有外部 flag) 或 none"]
```

### 3.3 统一时间注入验证契约（`P2-01`）
- `validateV12BadEndingEvidence(evidence, ctx, now)`、`resolveV12AuthoritativeEndingState(ctx, now)`、`ensureV12BadEndingAuthorityNormalized(state, now)` **全部显式接收调用方注入的 `now: number` 参数**，纯验证函数内部**禁止调用 `Date.now()`**。
- 固定时钟偏差常量：`export const V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS = 5 * 60 * 1000;`（5 分钟）。
  - 合法时间窗口：`Number.isFinite(triggeredAt) && triggeredAt >= enteredAt && triggeredAt <= now + V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS`（且对 `legacyMigrationProvenance.migratedAt` 采用完全相同的 `[enteredAt, now + V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS]` 约束）。
  - **原因说明**：仅用于容忍跨设备导出 `WDCS1` 导入或客户端本地时钟微调引起的轻度超前，同时阻断远未来伪造时间戳；相同输入与相同 `now` 必得 100% 确定性结果。

---

## 四、`R4-FIX-02` & `P2-03`：`tickGame`、`advanceGame` 与 10Hz 主循环

### 4.1 `tickGame` 完整进度操作顺序图（`src/game/systems/engine.ts`）

```mermaid
flowchart TD
    T0["tickGame(state, rawDt, rng, options?: { now?: number; _v12FrameBudgetSec?: number })"] --> T1["dt = clamp(rawDt, 0, 1.0); dt <= 0 则返回空 TickEvents"]
    T1 --> T2["【门禁 1】preLocked = ensureV12BadEndingAuthorityNormalized(state, options?.now)"]
    T2 -- "true (已锁坏结局)" --> R_LOCK["置 events.terminalTriggered = true<br/>立即 return events (零修改、零进度)"]
    T2 -- "false" --> T3{"【门禁 2 - 最优先】isModEnabled('perfect_zhetian') && isV12Map(currentMapId)?"}
    T3 -- "是" --> T3A["v12Res = settleV12CorruptionExposure(state, v12Dt, currentMapId, { isOffline: false, now })"]
    T3A --> T3B{"v12Res.triggeredBadEnding || ensureV12BadEndingAuthorityNormalized(state, options?.now)?"}
    T3B -- "是 (本帧首次达到 100!)" --> R_TRIG["settle 已原子写入 badEndingEvidence + endingReached + endingLocked + flag + 清 idle/combat<br/>置 events.terminalTriggered = true, events.terminalTransitionedThisTick = true<br/>立即 return events! (禁止执行后续所有步骤!)"]
    T3B -- "否" --> T4
    T3 -- "否" --> T4["state.statsTracker.totalPlaySeconds += dt"]
    T4 --> T5["tickExplorationTimers(state, dt) (可能完成节点并调用 finalizeNodeCompletion)"]
    T5 --> T6["V11 settleV11CorruptionExposure (若 triggeredCriticalRetreat 则 return events)"]
    T6 --> T7["stats = computeDerivedStats(state); syncLeaderboardPeakCombatPower(state, stats.combatPower)"]
    T7 --> T8["非战斗被动回血回蓝 (currentHp / currentQi)"]
    T8 --> T9["分支活动结算: combat (tickCombat) / cultivating / gathering / crafting"]
    T9 --> R_END["return events"]
```

### 4.2 `advanceGame` 终局中止机制与 `TickEvents` 信号定义（`P2-03`）
1. **信号类型定义**（[`src/game/systems/engine.ts:29`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L29)）：
   ```ts
   export interface TickEvents {
     playerHit: boolean;
     monsterHit: boolean;
     killed: boolean;
     gathered: boolean;
     crafted: boolean;
     terminalTriggered: boolean;
     terminalTransitionedThisTick: boolean;
   }
   ```
   - **产生位置**：`tickGame` 在门禁 1（`ensureV12BadEndingAuthorityNormalized`）命中时置 `terminalTriggered = true`；在门禁 2（`settleV12CorruptionExposure` 返回 `triggeredBadEnding === true`）命中时置 `terminalTriggered = true, terminalTransitionedThisTick = true`。
   - **消费位置**：`advanceGame` 子步循环及 `App.tsx` 10Hz 主循环（与测试断言）。
2. **`advanceGame` 精确子步中止与 10X 时间对齐**：
   - **循环前检查**：先调用 `ensureV12BadEndingAuthorityNormalized(state, options?.now)`，若为 `true` 则置 `agg.terminalTriggered = true` 并直接 `return agg`（不进入子步、不执行 `bossRespawns`）。
   - **倍速时间预算对齐**：若传入 `options?.now` 且 `v12CorruptionLastSettledAt !== null`：
     - 若 `options.now <= v12CorruptionLastSettledAt`（例如离线刚结束同刻首帧 E08），本帧设 `v12RemainingBudgetSec = 0`（不叠加 V12 侵蚀）；
     - 否则设 `v12RemainingBudgetSec = Math.min(clampedRealDt, (options.now - v12CorruptionLastSettledAt) / 1000) * safeSpeed`，每个子步从 `v12RemainingBudgetSec` 扣减实际消费秒数 `stepV12 = Math.min(step, v12RemainingBudgetSec)`（仅在未传 `options.now` 的纯同步测试模式下直接按 `step` 推进）。
   - **子步循环与 `break`**：
     ```ts
     while (remaining > 0.0001) {
       const step = Math.min(remaining, maxStep);
       remaining -= step;
       const ev = tickGame(state, step, rng, subStepOpts);
       // 聚合 playerHit/monsterHit/killed/gathered/crafted...
       if (ev.terminalTriggered) {
         agg.terminalTriggered = true;
         if (ev.terminalTransitionedThisTick) {
           agg.terminalTransitionedThisTick = true;
         }
         break; // 立即终止后续所有子步！
       }
     }
     ```
   - **后置逻辑禁止**：`if (!agg.terminalTriggered && safeSpeed > 1 && state.bossRespawns)` —— 一旦 `agg.terminalTriggered === true`，严禁执行 `bossRespawns` 减时、排行榜同步或任何后置推进；若 `!agg.terminalTriggered && options?.now` 且确实在 V12 地图执行过结算，把 `v12CorruptionLastSettledAt` 单调对齐至 `options.now`。

### 4.3 10Hz 主循环终局提交顺序（`App.tsx:785-814`）
1. 进入 `setInterval(..., 100)` 回调时：先检 `if (document.hidden) return;` 与会话守卫，再检 `const preLocked = ensureV12BadEndingAuthorityNormalized(latestStateRef.current, frameNow)`；若 `preLocked === true`，直接 `return`（后续 10Hz Tick 完全只读不推进）。
2. 执行 `const next = structuredClone(latestStateRef.current);` 与 `const ev = advanceGame(next, dt, speed, Math.random, { now: frameNow });`。
3. 检查结果：
   - 若 `ev.terminalTriggered`：
     - **内存立即切换**：置会话态 `terminalTriggered = true`、`latestStateRef.current = next`、`setGameState(next)`（绝不播放常规击杀/采集/锻造音效）；
     - **强制持久化（不受 `persist: false` 限制）**：立即调用 `const saveRes = persistIfFormal(next, { syncReactState: false, capturedSession })`（同时尝试写入 `terminalLock`）；
     - 若 `saveRes.ok === true`：`terminalPersisted = true`；
     - 若 `saveRes.ok === false`：`terminalPersisted = false`，内存态严格维持 `next` 全局只读（绝不回滚），激活界面警告横幅并提供【重试写入本地存档】与【立即导出加密存档 `WDCS1`】；10s 自动保存定时器在 `!terminalPersisted` 期间继续尝试以只读 `next` 落盘，始终零推进任何游戏数值。
   - 若 `!ev.terminalTriggered`：正常更新 `latestStateRef.current`、`setGameState(next)` 与音效。

---

## 五、`R4-FIX-03` & `P2-02` & `P2-04`：六槽位全副本保护与加载门禁

### 5.1 `terminal lock` 键名统一方案（`P2-02`）
在 [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L123-L190) 的 `SaveKeyNamespace` 中直接扩展 `terminalLock: string` 字段：
- `LEGACY_SINGLE_SAVE_KEYS.terminalLock = 'wdcs_v12_terminal_lock_legacy_single'`
- `buildSlotKeys(slotId).terminalLock = 'wdcs_v12_terminal_lock_' + slotId`（即 `wdcs_v12_terminal_lock_slot_1` .. `slot_6`）

全部模块**严禁**手动拼接字符串，必须统一调用 `saveSystem.ts` 导出的以下 5 个唯一接口：
1. `getTerminalLockStorageKey(slotId?: SaveSlotId): string`
2. `readV12TerminalLockRecord(slotIdOrUndefined, now): TerminalLockReadResult`（读取并校验 JSON 与 `validateV12BadEndingEvidence(..., now)`）
3. `validateV12TerminalLockRecord(raw, expectedNamespaceId, now): TerminalLockValidationResult`（核验 `schemaVersion === 1`、`namespaceId`、`saveId` 非空与证据合法性）
4. `writeV12TerminalLockRecord(slotIdOrUndefined, state, now): { ok: boolean; reason?: string }`（写入后执行 `storage.getItem(key) === payload` 回读校验）
5. `clearInvalidV12TerminalLockMarker(slotIdOrUndefined, now): void`（仅允许在 `validateV12TerminalLockRecord` 判定无效/损坏且同槽全部其他副本均无坏结局锁时清理畸形残留标记；**严禁清理有效锁记录**）

### 5.2 六槽位加载、切换、恢复与写入完整流程图（`R4-FIX-03`）

```mermaid
flowchart TD
    OP["槽位入口: loadSaveSlot / App启动 / 切槽 / recoverSaveSlotFromBackup /<br/>performProtectedSlotResetTransaction / importEncryptedSaveIntoSlot / createNewSaveInSlot / restoreSlotSandboxBackup"] --> GATE["统一前置扫描: inspectSlotBadEndingProtection(slotId, now)<br/>(绝不复用上一槽位缓存!)"]
    GATE --> SCAN["逐一核验该槽位全部载体:<br/>primary · backup · preRecovery · resetBackupArchive ·<br/>devSandboxBackup · resetTx/interruptedResetTx · SaveSlotMeta · terminalLock"]
    SCAN --> DEC{"是否任一有效副本 / terminalLock / SaveSlotMeta<br/>命中 resolveV12AuthoritativeEndingState 坏结局锁?"}

    DEC -- "是 (badEndingDetected=true)" --> BRANCH_LOCK["【坏结局槽位保护生效】"]
    BRANCH_LOCK --> B1["1. 写操作类 (reset / importOverwrite / createNew / recoverFromBackup / restoreSandbox):<br/>直接拒绝! 保持原锁定槽位存储零破坏"]
    BRANCH_LOCK --> B2["2. 读取加载类 (loadSaveSlot / 切回该槽 / App autostartPlaying):<br/>无论 primary 当前是否看似正常, 在返回 GameState 前<br/>强制将状态提升并归一化为坏结局全局只读态 (清 activity/combat)"]
    B2 --> B3["尝试把归一化坏结局状态回写固化至 primary + terminalLock + SaveSlotMeta:<br/>• 可写 -> terminalPersisted=true<br/>• 不可写 -> 仍返回全局只读内存态, terminalPersisted=false 并提示重试/导出"]

    DEC -- "否 (badEndingDetected=false)" --> CHECK_CORRUPT{"操作为 recoverSaveSlotFromBackup<br/>且 primary 无法解析 (CORRUPTED/DECRYPT_FAILED)?"}
    CHECK_CORRUPT -- "是" --> RISK{"能严格证明安全?<br/>(全部副本无坏结局 && !hasV12RiskInArtifacts &&<br/>backup 与 slotMeta 未入 V12 && slotMeta 身份匹配)"}
    RISK -- "否 (涉 V12 或无法证明安全)" --> DENY_INPLACE["禁止同槽恢复! (防借旧正常 backup 擦除坏结局)<br/>仅允许引导恢复至独立空槽 recoverSaveSlotBackupIntoEmptySlot"]
    RISK -- "是 (早期非 V12 损坏档)" --> ALLOW_SAFE["允许同槽恢复 (兼容 stage18_6b0_save_safety 与 stage18_8_six_slot_saves)"]
    CHECK_CORRUPT -- "否" --> ALLOW_NORMAL["按普通槽位规则执行加载 / 建档 / 导入 / 重置 / 切换<br/>(六槽之间物理键完全隔离, 绝不跨槽传播锁)"]
```

*关键切槽与自启规范补充*：
- `App.tsx:444-465` 启动 `autostartPlaying` 必须经由 `loadSaveSlot('slot_1', now)`（或 `initializeSaveSlotSystem` 集成 `inspectSlotBadEndingProtection`）后再初始化 `gameState`；
- `handleContinueSlot(slotId)` 必须重新调用 `loadSaveSlot(slotId, Date.now())` 并重置会话级的 `terminalTriggeredRef` / `terminalPersistedRef`，**严禁复用上一个槽位的内存判定结果**；从坏结局槽位切至正常槽位时正常槽位正常游玩，切回坏结局槽位时重新触发全副本保护。

### 5.3 `primary`、`backup`、`terminal lock` 部分写入恢复矩阵（`P2-04`）

1. **原子性边界说明**：
   - **单 key 原子性**：浏览器 `localStorage.setItem(key, payload)` 配合同步 `getItem(key) === payload` 回读校验，属于单键级别可验证写入（失败时回滚该单键）。
   - **非原子跨 key 边界**：`primary`、`backup`、`terminalLock` 与 `SAVE_SLOTS_INDEX_KEY` 分属不同存储键，**不存在跨键两阶段事务提交**，在配额临界或进程中止时可能发生部分键成功、部分键失败。
2. **加载识别与防旧正常档覆盖规则（`inspectSlotBadEndingProtection` + `loadSaveSlot`）**：

| `primary` 写入 | `backup` 写入 | `terminal lock` 写入 | 加载识别与必须行为 |
| :---: | :---: | :---: | :--- |
| **成功** | **成功** | **成功** | 正常持久化终局；`loadSaveSlot` 返回全局只读终局态，`terminalPersisted = true`。 |
| **成功** | **失败** | **成功** | `primary` 与 `terminalLock` 均有效；`loadSaveSlot` 识别坏结局只读态（**绝不用旧的正常 `backup` 覆盖 `primary`**），并可在后台可写时补齐 `backup`。 |
| **失败** | **成功** | **成功** | `primary` 为旧正常档或损坏，但 `backup` + `terminalLock` 含有效坏结局；`loadSaveSlot` **通过全副本扫描立即将加载状态提升为坏结局全局只读态**，严禁继续以旧正常 `primary` 游玩，并在可写时将终局状态同步覆写固化至 `primary`。 |
| **成功** | **成功** | **失败** | 从有效 `primary` / `backup` 副本中的 `badEndingEvidence` 识别终局，加载返回全局只读态，并在可写时补写 `terminalLock`。 |
| **失败** | **失败** | **成功** | `primary` 与 `backup` 均为旧正常档或损坏，但有效 `terminalLock` 存在；`loadSaveSlot` 识别 `terminalLock` 携带的合法 `badEndingEvidence`，**将当前内存状态锁定提升为全局只读终局态**（若 `primary` 本身已损坏则保持只读终局提示并引导导出），同时提示持久化未全量完成，触发重试落盘与紧急导出。 |
| **失败** | **失败** | **失败** | 全部持久化载体均写入失败；内存保持 `terminalTriggered = true, terminalPersisted = false` 全局只读，提示重试写入与紧急导出 `WDCS1`；**诚实声明能力边界：若底层存储彻底不可写且进程重启/强刷，客户端无法保证跨重启持久性，将退回上次已落盘旧快照。** |

---

## 六、新增测试规划编号与 `E01–E20` 映射

> 以下全部 **31 项** 新增测试均为 **`3A4-1` 阶段待实施的自动化测试规划**（规划写入 [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts)，其中 `R4-FIX-01` 同步配合 `D03` 更新 `stage_xii_batch3_3a3_2_r1.test.ts` `R1-B-03` 与 `stage_xii_batch3_3a3_2.test.ts:921`）。**本阶段尚未创建或执行任何测试代码。**

### 6.1 `R4-FIX-01` 新增测试规划（12 项）

| 编号 | 规划测试场景与预期断言 | E01–E20 映射 |
| :--- | :--- | :---: |
| **`R4-T01`** | 完整合法 `3A3-2-R1` 旧版坏结局（`enteredAt>0`, `v12Corruption>=95`, `endingReached='corruption_ending'`, `endingHistory` 含之, `endingLocked=true`, `badEndingLockedReason` 合法, `flag_v12_ending_corruption`）→ 迁移成功并生成 `badEndingEvidence` | **E17** |
| **`R4-T02`** | 合法旧版坏结局**仅 `v12Corruption` 损坏**（如改 `0`）→ 凭其余完整历史来源恢复 `corruption_ending` | **E17 / E16** |
| **`R4-T03`** | 合法旧版坏结局**仅 `endingLocked` 损坏**（改 `false`）→ 自动恢复 `endingLocked = true` | **E16 / E17** |
| **`R4-T04`** | 合法旧版坏结局**仅 `flag_v12_ending_corruption` 损坏**（删除）→ 自动恢复锁并补回 flag | **E16 / E17** |
| **`R4-T05`** | 合法旧版坏结局**仅 `endingReached` 损坏**（改 `'none'`/`'seal_darkness'`）→ 自动恢复 `'corruption_ending'` | **E16 / E17** |
| **`R4-T06`** | **`95 + endingLocked + corruption flag`** 且无 `endingReached`/`endingHistory`/`badEndingLockedReason` 历史来源的伪造档 → Fail-Closed 拒绝并剥离伪造锁与 flag | **E16** |
| **`R4-T07`** | **`100 + endingLocked + corruption flag`** 且无 `endingReached`/`endingHistory`/`badEndingLockedReason` 历史来源的伪造档 → Fail-Closed 拒绝（不被 Priority 3 洗白，剥离伪造锁与 flag）；同时独立验证“真正缺标记的 `3a176966` 历史 `100` 旧档（`!endingLocked && !flag`）”正常归一化 | **E16 / E17** |
| **`R4-T08`** | 孤立 `flag_v12_ending_corruption`（`v12Corruption=0`, `endingLocked=false`）→ Fail-Closed 剥离（同步 `D03`） | **E16** |
| **`R4-T09`** | 孤立 `endingLocked = true`（无有效证据、无历史源）→ Fail-Closed 重置 `endingLocked = false` | **E16** |
| **`R4-T10`** | 空壳 `legacy_fall_ominous_migrated`（缺合法 `legacyMigrationProvenance` / 任意字符串 `reason` / `corroboration < 3`）→ 拒认并剥离 | **E16** |
| **`R4-T11`** | 合法 4A 原始 `fall_ominous`（保留真实侵蚀值，不人工抬升 `95`）迁移成功，且迁移后单改 4 字段仍可恢复 | **E17 / E16** |
| **`R4-T12`** | 有效 11 项 `shatter_origin` 与上述 4A/4B 坏结局字段或伪造证据冲突时，真结局最高优先级**绝不降级** | **E18** |

### 6.2 `R4-FIX-02` 新增测试规划（9 项）

| 编号 | 规划测试场景与预期断言 | E01–E20 映射 |
| :--- | :--- | :---: |
| **`R4-T13`** | 探索计时（`activeTimers`）恰好在侵蚀达到 `100` 的同一 `tickGame` 到期：不得完成节点、不得触发 `finalizeNodeCompletion`、不得发放探索奖励 | **E01** |
| **`R4-T14`** | 终局触发当帧 `tickGame` 的 `statsTracker.totalPlaySeconds` 增量必须为 `0` | **E01** |
| **`R4-T15`** | 战斗击杀即将发生与侵蚀达 `100` 同帧冲突：当帧中止 `tickCombat`，0 击杀、0 铜钱、0 经验、0 掉落 | **E01 / E03** |
| **`R4-T16`** | `10X` 游戏速度下 `advanceGame` 第 1 个子步触发终局：后续全部子步不执行 | **E01 / E03** |
| **`R4-T17`** | 终局触发当帧及后续帧不再调用 `syncLeaderboardPeakCombatPower` 更新峰值战力 | **E01** (`D01`) |
| **`R4-T18`** | 终局触发当帧及后续帧采集、锻造、修炼均不推进进度或经验 | **E01** (`D01`) |
| **`R4-T19`** | 终局触发后 `advanceGame` 严禁执行 `bossRespawns` 倍速倒计时扣减 | **E01** (`P2-03`) |
| **`R4-T20`** | `tickGame` 返回 `{ terminalTriggered: true, terminalTransitionedThisTick: true }` 后，`advanceGame` 立即 `break` 循环并向上透传信号 | **E01** (`P2-03`) |
| **`R4-T21`** | 首次触发 `100` 且持久化失败后（`terminalPersisted=false`），下一次 10Hz `tick` 仍然只读不推进（同时覆盖 `applyStateAction` 中 `fn` 返回 `false` 与 `persist: false` 强制提交） | **E01** |

### 6.3 `R4-FIX-03` & `P2-01..04` 新增测试规划（10 项）

| 编号 | 规划测试场景与预期断言 | E01–E20 映射 |
| :--- | :--- | :---: |
| **`R4-T22`** | `primary` 正常、`backup` 坏结局 → `loadSaveSlot` 返回全局只读坏结局态（不返回正常可游玩态），并补写持久化 | **E14** |
| **`R4-T23`** | `primary` 正常、`preRecovery` 坏结局 → `loadSaveSlot` / 重置 / 导入 / 恢复全部锁为全局只读 | **E14** |
| **`R4-T24`** | `primary` 正常、`resetBackupArchive` 坏结局 → `loadSaveSlot` / 重置 / 导入 / 恢复全部锁为全局只读 | **E14** |
| **`R4-T25`** | `primary` 正常、`interruptedResetTx` 涉及坏结局 → `loadSaveSlot` / 重置 / 恢复均强制锁定只读 | **E14** |
| **`R4-T26`** | `primary` 损坏、`backup` 为旧正常档但存在 V12 痕迹 → 禁止同槽 `recoverSaveSlotFromBackup`，仅允许引导至独立空槽（并对照验证早期非 V12 测试档兼容 `stage18_8_six_slot_saves`） | **E14** |
| **`R4-T27`** | 从坏结局槽位（`slot_1`）切换至正常槽位（`slot_2`）：`slot_2` 仍可正常游玩且 `slot_1` 字节不变 | **E14** (`D01`) |
| **`R4-T28`** | 从正常槽位（`slot_2`）切回坏结局槽位（`slot_1`）：不复用 `slot_2` 内存判定，重新执行全副本门禁并锁定 | **E14** (`D01`) |
| **`R4-T29`** | 六槽（`slot_1..slot_6`）混合正常、坏结局、真结局：读写、导入、恢复、重置与锁定状态完全隔离；任一槽位副本发现坏结局绝不返回可游玩 `GameState` | **E14 / E18** |
| **`R4-T30`** | `terminal lock` 统一接口（`getTerminalLockStorageKey` / `read` / `write` / `validate` / `clearInvalid`）键名一致性 + `P2-04` 6 种部分写入组合恢复验证 | **E14** (`P2-02`, `P2-04`) |
| **`R4-T31`** | 注入固定 `now` 验证 `validateV12BadEndingEvidence` 确定性及 5 分钟时钟容差边界（`P2-01`） | **E16 / E17** (`P2-01`) |

---

## 七、保留确认与未实施源码声明

1. **既定冻结决策 100% 保留**：`D01`（当前存档 V1–V12 全局只读）、`D02`（`0.10 + 0.05 * order`、`0.85` 总上限）、`D03`（`R1-B-03` 与 `3A3-2-27` 同步更新并增伪造反例）、`D04`（`OfflineReport` 延后独立 P3）、有效 `shatter_origin` 优先、在线 `100` 触发不可逆坏结局、离线 `60` 规则且永不触发坏结局、Schema 9 / `WDCS1` / 六槽位、`REALMS.length === 30`、R29 13 阶结构及 **`3A4-1 → 3A4-2 → 3A4-3`** 实施顺序全部保持不变。
2. **尚未实施源码的明确声明**：本阶段仅完成只读源码核查与 R4 设计修订报告编写，**绝对未修改任何生产源码、测试源码、配置、依赖、存档或历史报告；全部 R4 测试场景仅作实施前规划，尚未编写亦未执行；未进入 `3A4-1` 实施，未合并至 `main`**。

---

## 八、只读核查与文档修改清单 & 风险边界说明

### 8.1 核查与修改文件清单
- **只读核查基线文件**（零修改）：
  - `src/game/systems/volume12System.ts`（`3a176966` 与历史 `1b90966b`）
  - `src/game/systems/engine.ts`（`3a176966`）
  - `src/game/systems/explorationSystem.ts`（`3a176966`）
  - `src/game/systems/saveSystem.ts`（`3a176966`）
  - `src/game/systems/cdkAndDiagnosticsSystem.ts`（`3a176966`）
  - `src/App.tsx`（`3a176966`）
  - `src/game/stage_xii_batch3_3a3_2.test.ts`、`src/game/stage_xii_batch3_3a3_2_r1.test.ts`、`src/game/stage18_8_six_slot_saves.test.ts`、`src/game/stage18_6b0_save_safety.test.ts`（`3a176966`）
- **唯一新增文件**：[`docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R4.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R4.md)
- **Git diff 核验范围**：相对父提交 `8930073a7a5261a9fdba7072806376cf66d3eb1e`，仅新增 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R4.md` 单个文件（`0` 源码/测试/配置/历史报告变更）。

### 8.2 仍然存在的风险、假设与客户端能力边界
1. **旧版测试夹具假设边界**：`stage_xii_realm_implement_01_b1.test.ts:285-287` 等极早期单元测试曾手工删除 `endingHistory`/`badEndingLockedReason` 来验证极简快照；在 `3A4-1` 实施时须逐条回归验证 `test:current-gates` 与全部 `stage_xii_*.test.ts`，若受 `R4-FIX-01` 影响需核实其原始测试意图后再决定对齐方式。
2. **早期非 V12 损坏槽位恢复前提假设**：`R4-FIX-03` 在 `primary` 损坏时允许“确证从未涉足 V12 且无任何坏结局痕迹”的槽位执行同槽恢复以兼容 `stage18_8_six_slot_saves.test.ts`；该分支高度依赖 `SaveSlotMeta` 未损坏且 `backup` 自身准确反映未入 V12。若用户手工篡改降低了 `backup` 境界与 `SaveSlotMeta`，客户端无法识别。
3. **跨 key 存储非事务性与底层不可写能力边界**：浏览器 `localStorage` 无法提供跨 `primary`/`backup`/`terminalLock` 多键事务原子性；当底层存储空间完全耗尽或无痕模式全面拒绝写入（对应 `P2-04` 第 6 行“全失败”）时，客户端**无法保证**跨浏览器重启的不可逆持久性，只能维持本次会话内存只读并提供紧急导出 `WDCS1`。
4. **离线多字段全量伪造能力边界**：明文 JSON 与客户端内置密钥加密的 `WDCS1` 不具备服务端签名或硬件可信根，不能抵御用户在外部解包并同时伪造全套相关联字段（`enteredAt`、`v12Corruption`、`endingReached`、`endingHistory`、`badEndingLockedReason`、`plotFlags`、`badEndingEvidence`）的多字段全量伪造，也不阻止用户从外部导入更早备份至全新空槽或空白浏览器环境。
