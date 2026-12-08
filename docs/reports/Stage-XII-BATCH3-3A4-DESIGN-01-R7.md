# Stage XII-BATCH3-3A4-DESIGN-01-R7｜第七次设计审核意见修订报告

> 文档性质：**只读源码核查与设计修订报告**（不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序设计/审计报告）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 父提交（R6）：`ba66f1dc6da0cb8de0e02bf58c5942bd2d3be227`（前序 R5 提交：`f69c919eea571a8538a1c5b465bd15344116f5fd`）
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> 历史参照基线：`test/volume-12-map-01 @ 1b90966bba0d437da8e809c1d12a69077bf712b7`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、`R6`

---

## 1. R6 四项审核问题逐项响应

GPT 对 `Stage-XII-BATCH3-3A4-DESIGN-01-R6.md`（提交 `ba66f1dc6da0cb8de0e02bf58c5942bd2d3be227`）的独立复审结论为：

`FAIL｜P0=0，P1=1，P2=3，P3=0`

本次 R7 对 R6 的 1 项 P1 与 3 项 P2 问题逐项彻底修订，定稿如下：

| 问题编号 | 级别 | R6 原设计缺陷位置 | R7 修订章节 | 核心修复结论 |
| --- | --- | --- | --- | --- |
| `R7-FIX-01` | **P1** | R6 §5.1 第 1、20、21、22 项将必填 `now: number` 放在带默认值参数之后，触发 TypeScript 编译错误 `TS1016` | 第 2 节、第 3 节 | 全部 4 个函数统一改为合法、可编译的 `options: { now: number; ... }` 对象风格；`now` 必填且不允许缺省或 `Date.now()` 回退；同步修正 27 函数总表及全部上层/测试调用示例，并明确非法 `now` 的 Fail-Closed 行为。 |
| `R7-FIX-02` | **P2** | R6 §3.2.2 与 §4 对 Priority 1 `shatter_origin` 11 项硬条件与 `endingHistory`/有效 `badEndingEvidence` 冲突之间存在先后界定模糊 | 第 4 节 | 给出无歧义的 Priority 1 完整准入判定树，清晰划分全部 8 种情形（孤立坏 flag、有效坏结局证据、互斥 `endingHistory`、11 项不完整假 `endingReached`/`endingHistory`、缺失 `endingHistory` 旧档、显式空数组 `[]`、未知/重复/倒序非法历史），100% 保留 5 项冻结原则。 |
| `R7-FIX-03` | **P2** | R6 §5.1 第 21 项对 `advanceGame` 多子步的时间注释存在歧义 | 第 5 节 | 正式冻结：`advanceGame` 外层只传入一次 `now`，全部 `tickGame` 子步及 `bossRespawns` 后置扣减共享完全相同的 `options.now`，严禁子步内重读系统时钟或按子步递增 `now`，并与离线结算时间源严格隔离。 |
| `R7-FIX-04` | **P2** | R6 §3.1 与 `T-R6-08` 中对 `fall_ominous` 与 `corruption_ending` 迁移后的规范结局及溯源关系表述不统一 | 第 6 节 | 正式定稿 Priority 4A 唯一规范终局契约：`fall_ominous` 仅为历史来源标识；迁移后 `endingReached === 'corruption_ending'`、`badEndingEvidence.triggerEnding === 'corruption_ending'`、`badEndingEvidence.kind === 'legacy_fall_ominous_migrated'`、`endingHistory === ['fall_ominous', 'corruption_ending']`、保留 `flag_v12_ending_corruption`、移除并记录 `flag_v12_ending_fall_ominous` 至 `sourceMarkers`，二次读档直接命中 Priority 2 幂等透传、零重复迁移。 |

---

## 2. `R7-FIX-01`（P1）：合法 TypeScript 目标签名与非法 `now` 失败契约

### 2.1 R6 缺陷定位

在 TypeScript（`tsconfig` 语法检查阶段）中，**必选参数绝对不能出现在带默认值或 `?` 可选参数之后**（否则直接报 `TS1016: A required parameter cannot follow an optional parameter`）。R6 §5.1 第 1、20、21、22 项误写了 `(argWithDefault = ..., now: number)`，无法通过 `tsc` 编译。

### 2.2 四项修复后合法目标签名（统一 `options` 对象风格）

对照固定源码基线 [`src/game/systems/saveSystem.ts:373`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L373)、[`src/game/systems/offlineSystem.ts:99`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L99)、[`src/game/systems/engine.ts:200-256`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L200-L256)，修订后的合法、零 `TS1016` 错误签名如下：

```ts
// 1. saveSystem.ts:373
// playerName 必填（不再设参数默认值）；若传入空串或全空白字符串，函数体内部归约显示名为 '无名少侠'
export function createInitialGameState(
  playerName: string,
  options: {
    now: number;
  }
): GameState;

// 2. offlineSystem.ts:99
export function calculateAndApplyOfflineProgress(
  state: GameState,
  elapsedSecondsRaw: number,
  options: {
    now: number;
    rng?: () => number;
  }
): OfflineReport | null;

// 3. engine.ts:200
export function advanceGame(
  state: GameState,
  rawDt: number,
  options: {
    now: number;
    speedMultiplier?: number;
    rng?: () => number;
  }
): TickEvents;

// 4. engine.ts:252
export function tickGame(
  state: GameState,
  rawDt: number,
  options: {
    now: number;
    rng?: () => number;
    _v12FrameBudgetSec?: number;
  }
): TickEvents;
```

> 核验说明：同时复核 R6 §5.1 其余 23 个函数签名，全部为无前置默认参数的合法 TypeScript 参数列表（`options` 中的可选字段均位于 `options` 接口内部，而 `options` 本身因含必填 `now: number` 故不可省略）。

### 2.3 四项函数的内部处理与非法 `now` 安全失败行为

在所有 4 个函数第一行先检验 `isValidNowTimestamp(options?.now)`（即 `typeof now === 'number' && Number.isFinite(now) && now > 0`，绝不调用 `Date.now()` 兜底）：

| 函数 | `options` 默认值与逻辑修正 | 当 `options` 缺失或 `options.now` 非法（`undefined` / `NaN` / `±Infinity` / `<= 0` / 非数值）时的安全失败行为 |
| --- | --- | --- |
| `createInitialGameState` | 若 `typeof playerName !== 'string' \|\| !playerName.trim()` 则使用 `'无名少侠'`；`createdAt = options.now`、`lastSavedAt = options.now`。 | **抛出 `new TypeError('createInitialGameState: invalid_now_timestamp')`**（因返回类型为非空 `GameState`，绝不静默生成 `lastSavedAt: 0` 或调用 `Date.now()` 的畸形存档；外层调用方如 `App.tsx` / `saveSystem.ts` 在调用前均持有已校验 `now`）。 |
| `calculateAndApplyOfflineProgress` | `const rng = options.rng ?? Math.random;`；`elapsedSecondsRaw` 照旧检查 `< 10`；V12/Boss 复活/水印/日志全部消费 `options.now`。 | **零状态修改并立即返回 `null`**（不推进任何离线进度、不修改 `offlineMeta.lastSettledAt` 或 `v12CorruptionLastSettledAt`、不触发坏结局结算）。 |
| `advanceGame` | `const speedMultiplier = options.speedMultiplier ?? 1;`、`const rng = options.rng ?? Math.random;`；子步循环及后置 `bossRespawns` 均传/用同一个 `options.now`。 | **零状态修改并立即返回惰性 `TickEvents`**：`{ playerHit: false, monsterHit: false, killed: false, gathered: false, crafted: false, terminalTriggered: Boolean(state.volume12?.endingLocked), terminalTransitionedThisTick: false }`；绝不推进子步、绝不扣减 `bossRespawns`。 |
| `tickGame` | `const rng = options.rng ?? Math.random;`；在全局只读门禁与 V12 结算中消费 `options.now` 与 `options._v12FrameBudgetSec`。 | **零状态修改并立即返回同上惰性 `TickEvents`**；绝不递增 `totalPlaySeconds`、`tickExplorationTimers` 或结算任何系统。 |

### 2.4 同步更新的上层调用示例与历史测试约束

1. **生产入口调用更新（唯一允许最外层读 `Date.now()` 后注入）**：
   - `src/App.tsx`（L473）：`createInitialGameState('无名少侠', { now: Date.now() })`
   - `src/App.tsx`（L752 / L868 / L1467）：`calculateAndApplyOfflineProgress(next, elapsed, { now: frameNow })`
   - `src/App.tsx`（L807）：`advanceGame(next, dt, { now: frameNow, speedMultiplier: speed })`
   - `src/game/systems/saveSystem.ts`（L671 / L1580）：`createInitialGameState(typeof data.playerName === 'string' && data.playerName.trim() ? data.playerName : '无名少侠', { now })` / `createInitialGameState(options.newPlayerName, { now })`
   - `src/game/systems/engine.ts`（L222 内部子步）：`tickGame(state, step, { now: options.now, rng, _v12FrameBudgetSec: stepV12Budget })`
   - 非测试工具脚本（`stage18_3b1_v2_runner.ts`、`idleSimulatorSystem.ts`、`globalBalanceAuditSystem.ts`）：同步改为 `{ now: ..., rng }` 对象写法。
2. **历史测试同步要求（不弱化任何断言）**：
   - `src/game/*.test.ts` 中涉及这 4 个接口的测试文件（`createInitialGameState` 56 个、`calculateAndApplyOfflineProgress` 39 个、`advanceGame` 14 个、`tickGame` 2 个），在 `3A4-1`/`3A4-2` 实施时统一按新 `options` 签名传入显式固定 `now`（及 `rng` / `speedMultiplier`），**严禁删除、放宽或绕过任何原有测试断言**。

---

## 3. 修订后的完整合法 TypeScript 核心签名表（`27` 函数更新摘要）

下表更新 R6 §5.1 中第 1、20、21、22 项，并确认其余 23 项签名全为合法 TypeScript：

| 序号 | 函数名 | 修订后合法 TypeScript 目标签名 | 必填 `now` 校验失败行为 |
| --- | --- | --- | --- |
| **1** *(R7 修正)* | `createInitialGameState` | `(playerName: string, options: { now: number }): GameState` | 抛出 `TypeError('createInitialGameState: invalid_now_timestamp')` |
| 2 | `parseSaveJson` | `(raw: string, now: number): GameState \| null` | 返回 `null` |
| 3 | `parsePlainSaveJson` | `(raw: string, now: number): GameState \| null` | 返回 `null` |
| 4 | `parsePlainSaveJsonDetailed` | `(raw: string, now: number): ParsedSaveDetailed \| ParsedSaveError` | 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` / 解析失败错误 |
| 5 | `inspectSaveSlot` | `(slotId: SaveSlotId, now: number): SaveLoadInspectionResult` | 返回 `status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'` |
| 6 | `inspectAndLoadSaveWithKeys` | `(keys: Readonly<SaveKeyNamespace>, now: number): SaveLoadInspectionResult` | 返回 `status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'` |
| 7 | `loadSaveSlot` | `(slotId: SaveSlotId, now: number): LoadSaveSlotResult` | 返回 `ok: false, status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'` |
| 8 | `listSaveSlots` | `(now: number): SaveSlotInspectionEntry[]` | 各槽位按不可校验安全态报告 |
| 9 | `initializeSaveSlotSystem` | `(now: number): SaveSlotSystemInitResult` | 拒绝不安全初始化，返回安全错误诊断 |
| 10 | `migrateLegacySingleSaveToSlot1` | `(now: number): LegacySlotMigrationResult` | `{ migrated: false, reason: 'invalid_now_timestamp' }` |
| 11 | `recoverSaveSlotFromBackup` | `(slotId: SaveSlotId, now: number): RecoverBackupResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 12 | `recoverSaveFromBackupWithKeys` | `(keys: Readonly<SaveKeyNamespace>, now: number): RecoverBackupResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 13 | `createNewSaveInSlot` | `(slotId: SaveSlotId, options: { playerName: string; now: number }): CreateNewSlotResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 14 | `performProtectedSlotResetTransaction` | `(slotId: SaveSlotId, options: { newPlayerName: string; mode: ResetTransactionMode; now: number }): ProtectedResetResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 15 | `performProtectedResetTransactionWithKeys` | `(keys: Readonly<SaveKeyNamespace>, options: { newPlayerName: string; mode: ResetTransactionMode; now: number }): ProtectedResetResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 16 | `importEncryptedSave` | `(raw: string, now: number): EncryptedImportResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 17 | `importEncryptedSaveIntoSlot` | `(slotId: SaveSlotId, raw: string, options: { now: number; confirmOverwrite?: boolean; expectedExistingSaveId?: string \| null }): SlotImportResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 18 | `trySaveGameToSlot` | `(slotId: SaveSlotId, state: GameState, options: { now: number; allowOverwriteAbnormal?: boolean }): SaveSlotWriteResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| 19 | `guardedSaveGameToSlot` | `(slotId: SaveSlotId, state: GameState, context: SaveWriteGuardContext & { now: number }): GuardedSaveResult` | `{ ok: false, reason: 'invalid_now_timestamp' }` |
| **20** *(R7 修正)* | `calculateAndApplyOfflineProgress` | `(state: GameState, elapsedSecondsRaw: number, options: { now: number; rng?: () => number }): OfflineReport \| null` | 零修改返回 `null` |
| **21** *(R7 修正)* | `advanceGame` | `(state: GameState, rawDt: number, options: { now: number; speedMultiplier?: number; rng?: () => number }): TickEvents` | 零修改返回惰性 `TickEvents` |
| **22** *(R7 修正)* | `tickGame` | `(state: GameState, rawDt: number, options: { now: number; rng?: () => number; _v12FrameBudgetSec?: number }): TickEvents` | 零修改返回惰性 `TickEvents` |
| 23 | `settleV12CorruptionExposure` | `(state: GameState, elapsedSec: number, mapId: string, options: { now: number; isOffline?: boolean }): V12CorruptionSettlementResult` | 零修改返回未结算安全失败结果 |
| 24 | `cloneVolume12State` | `(src: Partial<Volume12State> \| undefined, evidence: Volume12AnlanEvidenceContext & { now: number }): Volume12State` | 进入冲突/不可验证安全隔离元数据（不可继续修改） |
| 25 | `resolveV12AuthoritativeEndingState` | `(rawV12: unknown, rawPlotFlags: unknown, context: { saveId: string; now: number; siblingSources?: ... }): AuthoritativeV12EndingResolution` | 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| 26 | `ensureV12BadEndingAuthorityNormalized` | `(state: GameState, now: number): Volume12AuthorityNormalizationResult` | 标为冲突只读隔离态并返回锁闭信号（绝不当成可游玩） |
| 27 | `validateV12BadEndingEvidence` | `(evidence: unknown, expectedSaveId: string, now: number): V12BadEndingEvidenceValidationResult` | `{ valid: false, reason: 'invalid_now_timestamp' }` |

---

## 4. `R7-FIX-02`（P2）：Priority 1 真结局完整冲突优先级与判定树

### 4.1 设计目标：彻底消除 Priority 1 与冲突检测的优先级模糊

R6 同时存在“Priority 1 11 项硬条件优先收敛”与“互斥 `endingHistory` 进隔离”两段表述，未写清前置硬门禁顺序。R7 正式定稿以下**严格分层的先行检查 → Priority 1 准入 → 坏结局/常规/隔离裁决顺序**，100% 保证：
- 真正有效的 `shatter_origin` 不被**普通坏结局孤立 flag**（如 `R1-B-01`、`R1-B-02`）推翻；
- 不完整的 `shatter_origin` 标记（缺少 11 项世界实证）**绝不能**自动升级为真结局，也**绝不能**覆盖已验证的坏结局历史；
- 无法解释的真实互斥（如“11 项全通 + 有效 `badEndingEvidence`”、“11 项全通 + 互斥 `endingHistory`”、或“未知/重复/倒序 `endingHistory`”）**绝不**被 Priority 1 自动洗白；
- 普通 `seal_darkness` **绝不**被误判为坏结局或隔离态。

### 4.2 合法 `endingHistory` 集合修订（与 R7-FIX-04 对齐）

定义已知 V12 结局枚举：`'seal_darkness' | 'shatter_origin' | 'corruption_ending' | 'fall_ominous'`（不包括 `'none'`）。在 R6 §3.2.1 基础上，结合 R7-FIX-04 对 `['fall_ominous', 'corruption_ending']` 迁移历史的规定，全局合法 `endingHistory` 规则如下：

1. **常规/真实结局/未迁移合法枚举（7 种）**：
   - `[]`、`['seal_darkness']`、`['shatter_origin']`、`['seal_darkness', 'shatter_origin']`、`['corruption_ending']`、`['seal_darkness', 'corruption_ending']`、`['fall_ominous']`。
2. **Priority 4A 已迁移存档专属合法演化枚举（仅当持有有效 `badEndingEvidence` 且 `kind === 'legacy_fall_ominous_migrated'` 时授权合法）**：
   - `['fall_ominous', 'corruption_ending']`。
   - *约束*：若存档**并未持有**合法有效的 `legacy_fall_ominous_migrated` `badEndingEvidence`，出现 `['fall_ominous', 'corruption_ending']` 仍判结构/前因冲突（`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`）。
3. **绝对非法（`hasMalformedEndingHistory === true`）**：
   - `rawEndingHistory !== undefined` 时，若非数组、含任意非字符串或非上述 4 枚举成员的未知值、含 `'none'`、含重复元素、或出现倒序/互斥混杂（如 `['shatter_origin', 'seal_darkness']`、`['corruption_ending', 'seal_darkness']`、`['fall_ominous', 'seal_darkness']`、`['seal_darkness', 'fall_ominous']`、`['fall_ominous', 'shatter_origin']`、`['shatter_origin', 'corruption_ending']`、`['seal_darkness', 'shatter_origin', 'corruption_ending']` 等）。

### 4.3 Priority 1 完整准入规则与优先级判定树

令：
- `shatterWorld11Complete` = `hasExternalEvidence && isV12ShatterOriginWorldEvidenceComplete(...)`（校验 R29 深耕 `r29_jidao_deep`、P10、道痕满额、三条研究 100%、祭坛认知与复活机制、十凶、安澜四阶段、六圣印、七祖击破、四源柱摧毁、终战灭祖与高原意识 boss 等完整 11 项世界实证）；
- `hasShatterFlag` = `plotFlags.includes('flag_v12_ending_shatter_origin')`；
- `rawHistoryState` 严格区分三态：
  - `'absent'`：`rawV12.endingHistory === undefined`（旧档缺失字段）；
  - `'empty'`：`Array.isArray(rawEndingHistory) && rawEndingHistory.length === 0`（显式空数组 `[]`）；
  - `'populated'`：`Array.isArray(rawEndingHistory) && rawEndingHistory.length > 0`；
- `badEvidenceCheck` = `rawV12.badEndingEvidence != null ? validateV12BadEndingEvidence(rawV12.badEndingEvidence, saveId, now) : { present: false, valid: false }`；
- `hasLegacy4ATrueDual` = `rawEndingReached === 'fall_ominous' && plotFlags.includes('flag_v12_ending_fall_ominous')`（或存在独立 backup 双证）。

```mermaid
flowchart TD
    IN["输入上下文 (rawV12, rawPlotFlags, saveId, hasExternalEvidence, now)"] --> S0{"Step 0: endingHistory 格式检查<br/>是否非数组 / 含未知值 / 重复 / 倒序?"}
    S0 -- "是 (Case 8)" --> ISO["结果: EVIDENCE_CONFLICT_OR_UNVERIFIABLE<br/>全局只读隔离 (绝不洗白)"]
    S0 -- "否" --> S1{"Step 1: endingHistory 是否含<br/>shatter_origin 与 bad ending 互斥混杂?<br/>(如 ['fall_ominous','shatter_origin'] / ['shatter_origin','corruption_ending'])"}
    S1 -- "是 (Case 3/互斥)" --> ISO

    S1 -- "否" --> S2{"Step 2: 11项真结局世界实证完备?<br/>(shatterWorld11Complete && hasShatterFlag)"}

    S2 -- "是 (11项全通+Flag)" --> P1A{"是否存在 non-null badEndingEvidence?<br/>(含 Case 2: 有效坏结局证据 并存)"}
    P1A -- "是" --> ISO
    P1A -- "否" --> P1B{"endingHistory 是否记录了<br/>bad ending ('corruption_ending' 或 'fall_ominous')?<br/>(Case 3: 11项全通 + 互斥坏结局历史)"}
    P1B -- "是" --> ISO
    P1B -- "否 (允许: 缺失/[]/['seal_darkness']/['shatter_origin']/['seal_darkness','shatter_origin'])" --> WIN_P1["【Priority 1 胜出: shatter_origin】<br/>权威结局='shatter_origin', endingLocked=true<br/>copperCoffinLordPrereqUnlocked=true<br/>剥离孤立普通坏flag (Case 1 / Case 6 / Case 7)"]

    S2 -- "否 (11项不完整 或 无shatterFlag)" --> P2_CHK{"Priority 2: 有效 badEndingEvidence 存在?<br/>或 Priority 4A / 4B 合法成立?"}
    P2_CHK -- "是 (已验证坏结局历史)" --> CHK_FORGED_SHATTER{"此时 endingHistory 是否含 'shatter_origin'?"}
    CHK_FORGED_SHATTER -- "是 (Case 5+已验证坏结局)" --> ISO
    CHK_FORGED_SHATTER -- "否 (仅残缺 flag 或 forged endingReached='shatter_origin')" --> WIN_BAD["【坏结局胜出: corruption_ending】<br/>绝不被伪造 shatter_origin 覆盖!<br/>剥离伪造 shatter_origin 标记并保持全局只读"]

    P2_CHK -- "否 (无已验证坏结局)" --> BAD_ERR{"badEndingEvidence 非空但校验失败<br/>或触发 R6 Priority 4A/4B 冲突规则?"}
    BAD_ERR -- "是" --> ISO
    BAD_ERR -- "否" --> C45{"是否存在残缺 shatter_origin 核心伪造?<br/>(Case 4: endingReached==='shatter_origin' 或 Case 5: history含'shatter_origin')"}
    C45 -- "是" --> CHK_SEAL{"仅含合法 seal_darkness (flag/history) 且无坏冲突?"}
    CHK_SEAL -- "是 (兼容 3A3-2-27 Case 2)" --> WIN_SEAL["Fail-Closed 退回合法 'seal_darkness'<br/>清 endingLocked=false, copperCoffin=false, 剥 shatter 标记"]
    CHK_SEAL -- "否 (兼容 R1-B-05; 若无互斥矛盾则洗净伪造核心字段)" --> STRIP_SHATTER{"同时存在孤立坏标记或跨结局历史混乱?"}
    STRIP_SHATTER -- "是" --> ISO
    STRIP_SHATTER -- "否" --> WIN_NONE["Fail-Closed 剥离伪造 shatter_origin -> 'none'<br/>endingLocked=false, copperCoffin=false"]

    C45 -- "否" --> P5_OR_P6["进入 Priority 5 (剥离孤立单坏/真flag -> 'none')<br/>及 Priority 6 ('seal_darkness' 合法保留 / 'none')"]
```

### 4.4 全部 8 种情形逐一裁决对照表

| 情形 | 输入条件摘要 | 权威裁决结果 | 满足的冻结原则验证 |
| --- | --- | --- | --- |
| **情形 1** | **11 项全通 + `flag_v12_ending_shatter_origin`**，仅附带普通坏结局孤立 `flag_v12_ending_corruption` 或 `flag_v12_ending_fall_ominous`（甚至 `endingReached` 被临时改成 `'fall_ominous'` 但无 `badEndingEvidence` 且 `endingHistory` 不含坏结局，兼容 `R1-B-01` & `R1-B-02`） | **Priority 1 胜出 → `'shatter_origin'`**（全局只读 = `false`，剥离普通孤立坏结局 `flag`） | **真正有效的 `shatter_origin` 不被普通坏结局 flag 推翻** |
| **情形 2** | **11 项全通 + `flag_v12_ending_shatter_origin`**，但同时**存在有效的 `badEndingEvidence`**（`validateV12BadEndingEvidence` 通过） | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离，保留双方证据不互删） | 无法解释的双重不可逆强实证冲突，**不被 Priority 1 自动洗白** |
| **情形 3** | **11 项全通 + `flag_v12_ending_shatter_origin`**，但 **`endingHistory` 同时记录互斥结局**（如 `['fall_ominous', 'shatter_origin']`、`['seal_darkness', 'shatter_origin', 'corruption_ending']` 或 `['corruption_ending']`） | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离） | **无法解释的真实互斥历史绝不被 Priority 1 自动洗白** |
| **情形 4** | **11 项不完整**，但 `rawEndingReached === 'shatter_origin'`（如 `R1-B-05` 篡改档，或叠加在已验证坏结局之上） | • 若存在已验证坏结局 → **保持坏结局胜出**并剥离伪造 `shatter_origin`<br>• 若伴合法 `seal_darkness` → 退回 `'seal_darkness'`（未锁定）<br>• 纯无坏结局篡改 → Fail-Closed 剥离归 `'none'`（严禁解锁铜棺之主） | **不完整真结局标记绝不升级为真结局**；**绝不允许伪造 `shatter_origin` 覆盖已验证坏结局** |
| **情形 5** | **11 项不完整**，且 **`endingHistory` 包含 `'shatter_origin'`**（含 `['shatter_origin']` 或 `['seal_darkness', 'shatter_origin']`） | • 若伴有效坏结局/坏历史混杂 → 绝不覆盖坏结局：坏历史互斥进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，单纯外部标记被坏结局覆盖剥离<br>• 纯净伴合法 `seal_darkness`（`3A3-2-27` Case 2）→ 剥离伪造 `'shatter_origin'` 退回 `'seal_darkness'`（`endingLocked=false`）<br>• 纯净无坏结局与无 `seal_darkness` → 剥离伪造 `'shatter_origin'` 归 `'none'`（`copperCoffin=false`） | **不完整 `endingHistory` 绝不升级为真结局**；**绝不允许覆盖已验证坏结局**；保留 `seal_darkness` 兼容性 |
| **情形 6** | **`endingHistory` 缺失的旧档（`undefined`）** | • 若 11 项全通 + `hasShatterFlag` 且无坏结局证据 → Priority 1 胜出并自动补齐 `['shatter_origin']` 或 `['seal_darkness', 'shatter_origin']`<br>• 若 11 项不完整 → 不因缺少该字段误判冲突，按 Priority 2 / 4A（合法 `fall_ominous` 旧档）/ 6（`seal_darkness` 补 `['seal_darkness']` 或 `'none'` 补 `[]`）处理 | 兼容历史上未引入 `endingHistory` 的旧存档；**不误判普通 `seal_darkness` 为坏结局** |
| **情形 7** | **`endingHistory` 存在但为空数组 `[]`** | • 无结局标记 → 正常 `'none'`<br>• 有合法 `seal_darkness` 标记且无坏冲突 → 合法 `'seal_darkness'` 并补齐 `['seal_darkness']`<br>• 11 项全通 + `hasShatterFlag` 且无坏强证据/冲突 → Priority 1 收敛 `'shatter_origin'` 并补齐历史<br>• `endingReached === 'corruption_ending'` 却无有效 `badEndingEvidence` 且显式 `endingHistory: []` → 缺 `H2` 与字段冲突，转入 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 严格区分“缺失历史旧字段 (`undefined`)”与“显式空历史数组 (`[]`)”对 4B 门禁与合法状态的差异 |
| **情形 8** | **`endingHistory` 存在未知结局、重复结局或倒序结局**（如 `['foo']`、`['seal_darkness', 'seal_darkness']`、`['shatter_origin', 'seal_darkness']`、`['corruption_ending', 'seal_darkness']`） | **无论 11 项是否成立，直接拦截为 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离） | **结构异常与倒序互斥历史绝不被任何优先级静默洗白** |

> 补充明确：**合法 `seal_darkness`（`endingReached === 'seal_darkness'`、`endingHistory` 为 `['seal_darkness']` / `undefined` / `[]`、`flag_v12_ending_seal_darkness === true`、无任何坏结局凭证或冲突字段）**，在全部链路中固定保持 `'seal_darkness'` 可游玩状态（`endingLocked = false`），**绝不被误判为坏结局或隔离态**。

---

## 5. `R7-FIX-03`（P2）：`advanceGame` 单次调用时间语义冻结契约

### 5.1 七项冻结时间契约（完全覆盖 `engine.ts`）

针对 R6 §5.1 第 21 项的歧义表述，正式冻结如下硬性规则：

1. **单次外层采样**：`App.tsx` 主循环在单帧回调首行（或测试方/调用方）**仅采样/提供一次 `options.now: number`**。
2. **全子步时间严格相等**：`advanceGame(state, rawDt, options)` 内部拆分 `step <= 0.2s` 执行 `while (remaining > 0.0001)` 时，**每一个 `tickGame` 子步必须传入完全相同的 `options.now`**。
3. **禁止子步重读系统时钟**：`tickGame` 及全部下属系统（`settleV12CorruptionExposure`、`resolveVolume12Ending`、`pushV12Log`、`syncLeaderboardPeakCombatPower` 等）**严禁任何直接或间接 `Date.now()` 调用**。
4. **禁止按子步递增 `now`**：严禁通过 `options.now + stepIndex * stepMs` 或类似方式为子步构造合成时间戳（即使 `speedMultiplier = 10` 触发 3–25 个子步，全部子步统一使用外层调用的同一点位事务时间戳 `options.now`）。
5. **`bossRespawns` 后置扣减共享同一 `now`**：原 [`engine.ts:232`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L232) 的 `const nowMs = Date.now();` **必须删除，统一改为 `const nowMs = options.now;`**（且当任意子步已置 `ev.terminalTriggered === true` 时，`break` 跳出子步循环后按 R4-FIX-02 跳过整个 `bossRespawns` 扣减块）。
6. **离线与在线时间源隔离**：离线结算（`calculateAndApplyOfflineProgress`）使用其独立结算边界的 `options.now`，在线推进（`advanceGame`）使用在线帧的 `options.now`；当在线帧紧接离线发生且 `options.now <= state.volume12.v12CorruptionLastSettledAt` 时，仅通过 `_v12FrameBudgetSec = 0`（按 `R4-FIX-02` 预算对齐）阻止同刻多扣侵蚀，绝不重采或伪改 `options.now`。
7. **调用内终局证据完全确定性与一致时间戳**：若同一次 `advanceGame` 在任意子步触发在线 100 坏结局，`badEndingEvidence.triggeredAt`、`v12CorruptionLastSettledAt`、`endingHistory` 与终止日志全部记录该次调用唯一 `options.now`；给定相同初始 `state`、相同 `rawDt`/`options`，跨次重放产出**逐毫秒一致**的时间戳结果。

### 5.2 `advanceGame` 权威调用链伪代码

```ts
export function advanceGame(
  state: GameState,
  rawDt: number,
  options: {
    now: number;
    speedMultiplier?: number;
    rng?: () => number;
  }
): TickEvents {
  const inert = (): TickEvents => ({
    playerHit: false,
    monsterHit: false,
    killed: false,
    gathered: false,
    crafted: false,
    terminalTriggered: Boolean(state.volume12?.endingLocked),
    terminalTransitionedThisTick: false,
  });

  if (!options || !isValidNowTimestamp(options.now)) {
    return inert(); // 零状态变更 Fail-Closed
  }

  const frameNow = options.now;
  const speedMultiplier = options.speedMultiplier ?? 1;
  const rng = options.rng ?? Math.random;

  if (ensureV12BadEndingAuthorityNormalized(state, frameNow).locked) {
    return { ...inert(), terminalTriggered: true };
  }

  const clampedRealDt = Math.max(0, Math.min(rawDt, 0.5));
  const safeSpeed = Math.max(1, Math.min(10, speedMultiplier));
  let remaining = clampedRealDt * safeSpeed;
  const maxStep = 0.2;

  // V12 时间预算对齐：不伪造 now，仅约束侵蚀累积秒数不超过与上次水印差值
  let v12RemainingBudgetSec = remaining;
  const lastV12Ts = state.volume12?.v12CorruptionLastSettledAt;
  if (typeof lastV12Ts === 'number' && Number.isFinite(lastV12Ts)) {
    v12RemainingBudgetSec =
      frameNow <= lastV12Ts
        ? 0
        : Math.min(clampedRealDt, (frameNow - lastV12Ts) / 1000) * safeSpeed;
  }

  const agg: TickEvents = {
    playerHit: false,
    monsterHit: false,
    killed: false,
    gathered: false,
    crafted: false,
    terminalTriggered: false,
    terminalTransitionedThisTick: false,
  };

  while (remaining > 0.0001) {
    const step = Math.min(remaining, maxStep);
    remaining -= step;
    const stepV12Budget = Math.min(step, v12RemainingBudgetSec);
    v12RemainingBudgetSec = Math.max(0, v12RemainingBudgetSec - stepV12Budget);

    // 全部子步传入完全相同的 frameNow，绝不递增、绝不读 Date.now()
    const ev = tickGame(state, step, {
      now: frameNow,
      rng,
      _v12FrameBudgetSec: stepV12Budget,
    });

    if (ev.playerHit) agg.playerHit = true;
    if (ev.monsterHit) agg.monsterHit = true;
    if (ev.killed) agg.killed = true;
    if (ev.gathered) agg.gathered = true;
    if (ev.crafted) agg.crafted = true;
    if (ev.terminalTriggered) {
      agg.terminalTriggered = true;
      if (ev.terminalTransitionedThisTick) {
        agg.terminalTransitionedThisTick = true;
      }
      break;
    }
  }

  // 后置 Boss 重生扣减严格使用同一个 frameNow；终局已触发时绝不执行
  if (!agg.terminalTriggered && safeSpeed > 1 && state.bossRespawns) {
    const extraMs = (safeSpeed - 1) * clampedRealDt * 1000;
    const nowMs = frameNow;
    for (const [mid, untilMs] of Object.entries(state.bossRespawns)) {
      if (untilMs > nowMs) {
        const nextUntil = untilMs - extraMs;
        if (nextUntil <= nowMs) {
          delete state.bossRespawns[mid];
        } else {
          state.bossRespawns[mid] = nextUntil;
        }
      }
    }
  }

  return agg;
}
```

---

## 6. `R7-FIX-04`（P2）：Priority 4A 唯一规范结局状态与幂等迁移规则

对照基线 [`types.ts:3841-3846`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3841-L3846)、[`volume12WorldData.ts:481-493`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L481-L493)、[`volume12System.ts:1399-1403`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1399-L1403) 与 [`Volume12View.tsx:800`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx#L800)，正式回答 `R7-FIX-04` 全部 8 项问题，彻底消除 R6 §3.1 与 `T-R6-08` 中两套结局命名竞争的歧义：

### 6.1 八项规范裁决契约

| 规范维度 | R7 唯一权威定稿 |
| --- | --- |
| **1. `fall_ominous` 定位** | **仅作为旧版历史来源标识**（用于识别 `1b90966bba` 旧版坏结局与溯源展示），**严禁再作为迁移完成后的正式当前结局标识**。 |
| **2. 迁移后 `endingReached` 唯一规范值** | 强制固定为 **`'corruption_ending'`**（与 `normalizeV12EndingType('fall_ominous') === 'corruption_ending'` 及 `R1-B-04` 已有测试一致），`endingLocked = true`，`copperCoffinLordPrereqUnlocked = false`。 |
| **3. `badEndingEvidence.triggerEnding` 与 `kind` 值** | • **`triggerEnding` 统一固定为 `'corruption_ending'`**（全系统不存在两套竞争性终局枚举，修改 R6 §2.5 中 `'corruption_ending' \| 'fall_ominous'` 联合类型，统一收口为 `'corruption_ending'`）；<br>• **`kind` 固定为 `'legacy_fall_ominous_migrated'`**；<br>• 原始 `'fall_ominous'` 身份通过 `sourceMarkers`（包含 `'legacy_origin:fall_ominous'`、`'endingReached:fall_ominous'`、`'flag_v12_ending_fall_ominous'` 等）和 `migratedAt = now`、`triggeredAt = rawEnteredAt`（或合法观测时标，见 §2.5/R6）完整留证；<br>• `historicalCorruptionAtMigration` 仅在旧档真带有 `rawWasFinite && sanitizedCorruption >= 95` 时填入实测值，**无数值则必须保持 `undefined`（严禁伪造 `95`）**。 |
| **4. `endingHistory` 如何保留历史来源** | Priority 4A 迁移完成后，权威写入唯一迁移轨迹 **`['fall_ominous', 'corruption_ending']`**（同步授权至第 4.2 节合法历史集：仅在配套有效 `legacy_fall_ominous_migrated` `badEndingEvidence` 时合法）。<br>• 首项 `'fall_ominous'` **完整保留原始历史来源**（不丢失）；<br>• 末项 `'corruption_ending'` 与 `endingReached` 唯一规范值完全对齐。 |
| **5. `plotFlags` 保留与退位字段分工** | • **写入/保留为活跃状态 flag**：`'flag_v12_ending_corruption'`（唯一现行正式坏结局 flag）；<br>• **仅作迁移前因并从活跃 `plotFlags` 移除**：`'flag_v12_ending_fall_ominous'`（在迁入 Priority 4A 时将其作为 `M2` 写入 `badEndingEvidence.sourceMarkers`，随后按基线 `reconcileV12AuthorityProgress` L2428 与 `R1-B-04` L695 从活跃 `state.lore.plotFlags` 中过滤清理，并剥离任何冲突的 `flag_v12_ending_shatter_origin` / `flag_v12_copper_coffin_lord_prereq`）。 |
| **6. 全局只读门禁权威依据** | `checkGlobalSaveWriteAccess(state, now)` 与 `ensureV12BadEndingAuthorityNormalized(state, now)` **唯一依据规范化权威裁决结果（即 `endingReached === 'corruption_ending' && endingLocked === true` + 有效 `badEndingEvidence`，以及 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 隔离态）**，覆盖 V1–V12 全系统及 `App.tsx`，UI 与业务系统无需、也不得另写 `'fall_ominous'` 特判分支。 |
| **7. `corruption_ending` 与 `fall_ominous` 的 UI 展示关系** | • **当前主结局标题/终局状态卡**（含 [`Volume12View.tsx:800`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx#L800) 与槽位列表卡片）统一展示规范结局 **`corruption_ending`（侵蚀堕化·终极坏结局）**，禁止并列出现两个竞争的“当前结局”；<br>• **历史来源/履历副栏与锁定说明**：当检测到 `badEndingEvidence.kind === 'legacy_fall_ominous_migrated'` 或 `endingHistory` 首项为 `'fall_ominous'` 时，渲染历史溯源脚注：“历史起源：旧版『堕入不祥（`fall_ominous`）』坏结局已迁移收敛为当前『侵蚀堕化（`corruption_ending`）』终局”，配合 `badEndingLockedReason` 一并只读呈现。 |
| **8. 再次读取时的幂等性与零重复迁移** | 首次经 Priority 4A 迁移并落盘后，存档已具备有效的 `badEndingEvidence(kind: 'legacy_fall_ominous_migrated', triggerEnding: 'corruption_ending', ...)`、`endingReached === 'corruption_ending'`、`endingHistory === ['fall_ominous', 'corruption_ending']`、`endingLocked === true` 与 `flag_v12_ending_corruption`（且已无 `flag_v12_ending_fall_ominous`）。<br>**二次及后续任意 `now2` 读取（`parseSaveJson` / `loadSaveSlot` / `reconcileV12AuthorityProgress`）**：<br>1. 先于 Priority 4A 命中 **Priority 2（`validateV12BadEndingEvidence` 返回 `true`）**；<br>2. **原样保留**既有 `badEndingEvidence` 对象（包括首次的 `migratedAt`、`triggeredAt`、`sourceMarkers`、`historicalCorruptionAtMigration`、`corroborationCount`），**绝不再次进入 4A、绝不覆写 `migratedAt = now2`、绝不重复追加日志或 `authorityHistory`、绝不重铸历史数组**；<br>3. 多次重读结果字段级 100% 幂等不变。 |

### 6.2 对 R6 §3.1 与 `T-R6-08` 的正式修正映射

- 修正 R6 `T-R6-08` 中的模糊描述“迁移为 `corruption_ending / fall_ominous` 只读”为唯一规范结果：`endingReached === 'corruption_ending'`、`endingLocked === true`、`endingHistory === ['fall_ominous', 'corruption_ending']`、`badEndingEvidence.kind === 'legacy_fall_ominous_migrated'`、`badEndingEvidence.triggerEnding === 'corruption_ending'`、`plotFlags` 含 `'flag_v12_ending_corruption'` 且不含 `'flag_v12_ending_fall_ominous'`；并在二次重读时验证幂等不变。

---

## 7. 新增测试矩阵与预期结果（设计规划，未实施、未运行）

> 下表全部用例均属 **`3A4-1` / `3A4-2` 阶段待编写实施的自动化验收测试规划**，当前未改动代码，尚未执行。

| 测试 ID | 对应修订 | 输入构造与操作序列 | 预期结果与核心断言 |
| --- | --- | --- | --- |
| **`T-R7-01`** | `R7-FIX-01` | 使用合法对象签名调用 `createInitialGameState('测试', { now: T1 })`、`advanceGame(s, 0.2, { now: T1, speedMultiplier: 2, rng })`、`tickGame(s, 0.1, { now: T1, rng })`、`calculateAndApplyOfflineProgress(s, 600, { now: T1, rng })`；并分别传入非法 `now`（`NaN` / `0` / `-1` / `Infinity` / 缺省强制强转） | 合法调用通过 `tsc --noEmit` 与运行断言；非法 `now` 时 `createInitialGameState` 抛 `TypeError`，其余三者 **零状态变更** Fail-Closed 返回 `null` 或惰性 `TickEvents`，且全局 `Date.now` spy throw 下零触发。 |
| **`T-R7-02`** | `R7-FIX-02` (Case 1) | 构造 11 项 `shatter_origin` 条件全通 + `flag_v12_ending_shatter_origin`，注入普通坏结局孤立 `flag_v12_ending_corruption`（以及独立组 `flag_v12_ending_fall_ominous` + `endingReached='fall_ominous'`，无 `badEndingEvidence` 且 `endingHistory` 不含坏结局） | Priority 1 胜出：收敛为 `shatter_origin`（`endingLocked=true`、`copperCoffinLordPrereqUnlocked=true`、`globalReadOnly=false`），剥离普通坏 flag（兼容 `R1-B-01`/`R1-B-02`）。 |
| **`T-R7-03`** | `R7-FIX-02` (Case 2) | 构造 11 项 `shatter_origin` 条件全通 + `flag_v12_ending_shatter_origin`，同时注入**通过 `validateV12BadEndingEvidence` 的有效 `badEndingEvidence`** | **禁止 Priority 1 洗白！** 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离，保留双方证据）。 |
| **`T-R7-04`** | `R7-FIX-02` (Case 3) | 构造 11 项 `shatter_origin` 条件全通 + `flag_v12_ending_shatter_origin`，但 `endingHistory` 为 `['fall_ominous', 'shatter_origin']` 或 `['seal_darkness', 'shatter_origin', 'corruption_ending']` | **禁止 Priority 1 洗白！** 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）。 |
| **`T-R7-05`** | `R7-FIX-02` (Cases 4 & 5) | ① 11 项不完整，仅篡改 `endingReached='shatter_origin'` 或 `endingHistory=['shatter_origin']`（无坏结局；含伴随 `seal_darkness` 与无 `seal_darkness` 两组）；<br>② 11 项不完整 + 伪造 `shatter_origin` 叠加在已验证 `badEndingEvidence` 上 | ① 绝不升级真结局，退回 `'seal_darkness'`（或 `'none'`），`copperCoffinLordPrereqUnlocked === false`（兼容 `R1-B-05` & `3A3-2-27` Case 2）；<br>② **已验证坏结局绝不被伪造真结局覆盖**，保持坏结局只读锁定（若 `endingHistory` 混杂真坏则进只读隔离）。 |
| **`T-R7-06`** | `R7-FIX-02` (Cases 6, 7, 8) | ① Case 6：`endingHistory: undefined` 的 `1b90966bba` 双标记旧档 / `seal_darkness` 旧档 / 11 项真结局档；<br>② Case 7：`endingHistory: []` 的正常档 / `seal_darkness` 档 / 无 `badEndingEvidence` 却 `endingReached='corruption_ending'` 档；<br>③ Case 8：`endingHistory` 为 `['unknown']`、`['seal_darkness', 'seal_darkness']`、`['shatter_origin', 'seal_darkness']` | ① Case 6 按各自真实历史/证据正确迁移或保留，不误判冲突、不误判 `seal_darkness` 为坏结局；<br>② Case 7 中 `endingReached='corruption_ending'` + 显式 `[]` 无强证进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`；<br>③ Case 8 一律进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。 |
| **`T-R7-07`** | `R7-FIX-03` | Spy 拦截 `tickGame` 与 `Date.now`（throw）：单次调用 `advanceGame(s, 0.5, { now: T_SINGLE, speedMultiplier: 4, rng })`（触发 10 个 `0.2s` 子步）并包含 `bossRespawns > T_SINGLE` 项 | 10 个 `tickGame` 子步收到的 `options.now` **全数严格等于 `T_SINGLE`**（零递增、零重采）；`bossRespawns` 按 `T_SINGLE` 精确扣减；触发在线 100 时剩余子步立即 `break` 且 `triggeredAt === T_SINGLE`。 |
| **`T-R7-08`** | `R7-FIX-03` | 连续两次独立调用 `advanceGame(..., { now: T1 })` 与 `advanceGame(..., { now: T2 })`；以及相同初始状态与相同 `now` 的两份克隆平行执行 | 两次独立调用各自使用 `T1` 与 `T2`；相同输入 + 相同 `now` 产生的 `v12CorruptionLastSettledAt`、`triggeredAt`、`bossRespawns` 完全一致。 |
| **`T-R7-09`** | `R7-FIX-04` | 读取原生 `1b90966bba` 双标记 `fall_ominous` 旧档（无 `badEndingEvidence`、无 `>= 95` 数值），以 `now = T_MIGRATE_1` 执行 `parseSaveJson` → 写槽 → 以 `now = T_RELOAD_2`（`> T_MIGRATE_1`）二次 `loadSaveSlot` 与 `reconcileV12AuthorityProgress` | 首次迁移后：`endingReached === 'corruption_ending'`、`badEndingEvidence.kind === 'legacy_fall_ominous_migrated'`、`badEndingEvidence.triggerEnding === 'corruption_ending'`、`historicalCorruptionAtMigration === undefined`、`endingHistory === ['fall_ominous', 'corruption_ending']`、`plotFlags` 含 `flag_v12_ending_corruption` 且无 `flag_v12_ending_fall_ominous`、`globalReadOnly === true`；二次 `T_RELOAD_2` 读取命中 Priority 2，**`migratedAt` 仍为 `T_MIGRATE_1` 零重复迁移，全部字段幂等**。 |

---

## 8. 与 D01–D04、R1–R6 及全部冻结规则一致性核查

- **核心冻结不变量**：
  - `REALMS.length === 30`、第十二卷固定在 R29 内部成长、R29 内部 13 阶被动抗蚀结构（D02 `0.10 + 0.05 * order`）→ 零改动。
  - Schema 9、`WDCS1` 加密保存与六槽位隔离 → 零改动。
  - 在线侵蚀 100 触发不可逆坏结局；离线侵蚀最终值硬封顶 60 且永不触发坏结局 → 完全保留。
  - Priority 4B 当 `A` 损坏且无同源真实数值备份时严禁伪造 `95`（R6-FIX-01）→ 完全保留。
  - `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 全局只读隔离、D01 全存档全局只读门禁（禁普通操作解锁，允许查看、导出、切槽、新建）、不改 V1–V11 内容、D04 暂缓 `OfflineReport` V12 摘要 → 全部完全保留。
- **对前序设计文档的平滑增量修正**：
  - `R7-FIX-01` 仅修正 R6 §5.1 第 1、20、21、22 项的 TS 参数语法排序，未放宽 `now` 必填约束；
  - `R7-FIX-02` 清晰化 R6 §3.2.2 与 §4 的 Priority 1 冲突优先顺序，与 D03、`R1-B-01`/`02`/`05` 及 `3A3-2-27` Case 2 全部兼容；
  - `R7-FIX-03` 固化 `advanceGame` 时间冻结契约，与 `R4-FIX-02` / `R5-FIX-03` 协同；
  - `R7-FIX-04` 收口 R6 §2.5 / §3.1 / `T-R6-08` 中 `triggerEnding` 与 `endingHistory` 溯源双值问题，确保全系统仅有一个正式终局状态 `'corruption_ending'`。

---

## 9. 未解决问题与实施前依赖

1. **全仓 `56` 个测试文件与非测试调用点的签名批量对齐成本**：`R7-FIX-01` 将 `createInitialGameState`、`calculateAndApplyOfflineProgress`、`advanceGame`、`tickGame` 改为必选 `options: { now: number; ... }` 后，在 `3A4-1` 落地时需同步更新 `src/App.tsx`、`src/game/stage18_3b1_v2_runner.ts`、`src/game/systems/idleSimulatorSystem.ts`、`src/game/systems/globalBalanceAuditSystem.ts` 以及涉及上述接口的 56 个测试文件；必须保持全部原测试断言不变，先以 `npx tsc --noEmit` 检出全部调用点后逐一补齐确定性 `now`。
2. **仅余前序历史报告兼容说明**：任务约束禁止改写 R1–R6 既有文本，故后续 `3A4-1` 实施应以 R7 为针对 Priority 1 冲突优先权、4 个 `options` 对象签名、`advanceGame` 单次 `now` 语义与 Priority 4A 唯一规范结局状态的最终覆盖契约。
3. **当前处于独立设计复审等待状态**：尚待 GPT 对 R7 进行独立复审。

---

## 10. 明确只读声明（未实施源码修改）

1. 本次任务**仅新增**设计修订报告 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R7.md`。
2. **未修改** `Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、`R6`、任何 `src/**` 生产源码、任何测试源码、配置文件、依赖、存档、CSV 或历史审计报告。
3. **未开始 `3A4-1` 源码实施**，**未合并至 `main`**，也**未改变 `origin/main`**；报告中的全部类型签名、判定树与 `T-R7-01` ~ `T-R7-09` 测试矩阵均属于设计规划，**尚未编码执行**。
4. 完成提交并推送至 `test/xii-batch3-3a4-design-01` 后即刻停止，**不自行宣布整体设计审核 PASS**，等待 GPT 独立 GitHub 复审结果。
