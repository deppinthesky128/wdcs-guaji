# Stage XII-BATCH3-3A4-DESIGN-01-R5｜第五次设计审核意见修订报告

> **文档性质**：第五次只读设计修订报告（**未修改原 `DESIGN-01`、R1、R2、R3、R4、生产源码、测试源码、配置、依赖、存档或任何历史报告/CSV；尚未进入 `3A4-1` 源码实施，未合并至 `main`，不自行宣布整体设计审核 PASS**）。
> **固定源码基线**：`test/xii-batch3-3a3-2-r1` @ `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`（含历史参照提交 `1b90966bba0d437da8e809c1d12a69077bf712b7`）
> **固定设计分支**：`test/xii-batch3-3a4-design-01`
> **父提交基线**：`42825acbc31157d771689158b5cc46157fa656a5`（前序提交 `8930073a7a5261a9fdba7072806376cf66d3eb1e`）
> **修订日期**：2026-12-08

---

## 一、R4 审核五项问题逐项响应总表

R4 经 GPT 独立复审定级为 **`FAIL｜P0=0，P1=1，P2=4，P3=0`**。以下五项修正全部在本报告给出无歧义、可执行的设计契约：

| 修正编号 | 级别 | R4 复审指出的缺陷 | R5 彻底修订契约 |
| :--- | :---: | :--- | :--- |
| **`R5-FIX-01`** | **P1** | R4 Priority 4A 仍允许 `flag_v12_ending_fall_ominous`、`rawEndingReached === 'fall_ominous'`、`endingHistory` 含 `fall_ominous` 三者以 `OR` 关系单独通过，使孤立单字段伪造即可触发全局只读。 | 彻底废除孤立单字段 `OR` 判定。依据历史基线 `1b90966bba` 真实双字段写入逻辑，要求标准 4A 必须双源互证；对单字段损坏自愈仅允许在存在独立可信历史证据时成立；双字段直接冲突（且无有效 `shatter_origin`）严禁直接升级为坏结局，转入安全隔离/人工可诊断态；仅 `seal_darkness` 绝不误升为 `corruption_ending`。 |
| **`R5-FIX-02`** | **P2** | R4 Priority 4B 内部表述冲突（部分文字写 `H2 \|\| H3`，其他部分与判定树写 `H2 && H3`）。 | 全局统一为 **`(A && B && C && D && H2 && H3)`（或最多允许 `{A,B,C,D}` 中 1 项损坏且 `H2 && H3` 同时成立）**；彻底移除一切 `H2 \|\| H3` 文本、伪代码与分支；同步修改规则正文、判定树、伪代码、I/O 模型、测试矩阵与旧夹具说明。 |
| **`R5-FIX-03`** | **P2** | R4 中部分签名仍允许 `options?: { now?: number }` 缺省或隐式 `Date.now()` 回退。 | 全部坏结局证据验证、槽位保护、迁移、加载、切槽、离线结算与终局锁接口**强制显式传入合法 `now: number`**（非有限、`<=0` 或缺省一律拒绝/返回安全失败，绝不静默调用 `Date.now()`）；`App.tsx` 10Hz 单帧共享 `frameNow`，`advanceGame` 全子步共享同调用 `now`（含 `bossRespawns`）。 |
| **`R5-FIX-04`** | **P2** | R4 未完全厘清 `SaveSlotMeta` 仅含槽位元数据的角色，易被误读为元数据可单独证明坏结局或证明安全。 | 核查 `saveSystem.ts:206-220` 明确：`SaveSlotMeta` 仅含 `slotId/saveId/realmIndex/playerLevel/storageHealth/migrationStatus`，无任何结局/证据字段；**既不能单独证明坏结局，也不能单独证明安全**，仅作辅助 V12 风险标记；提供 7 场景完整决策矩阵。 |
| **`R5-FIX-05`** | **P2** | R4 未明确定义 `primary` 与 `backup` 均不可恢复、但 `terminalLock` 仍有效时的加载返回类型与界面状态。 | 正式新增 `SaveLoadStatus = 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE'`（及 `'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'`），明确拒绝合成可玩 `GameState`、禁入 `playing`、禁启 10Hz 循环，进入专用只读终局/安全诊断状态并给出 6 态加载状态机。 |

---

## 二、`R5-FIX-01`｜Priority 4A `fall_ominous` 迁移严格互证契约

### 2.1 历史源码实证依据
核查历史基线 [`1b90966bba0d437da8e809c1d12a69077bf712b7`](https://github.com/deppinthesky128/wdcs-guaji/commit/1b90966bba0d437da8e809c1d12a69077bf712b7)（`src/game/systems/volume12System.ts:678-685`）：
旧版 `resolveVolume12Ending` 在第七篇且 `v12Corruption >= 95` 时在同一函数块内**成对写入**：
1. `v12.endingReached = 'fall_ominous'`
2. `grantPlotFlag(state, 'flag_v12_ending_fall_ominous')`

### 2.2 修订后的 Priority 4A 规则（严禁孤立单字段 `OR` 通过）
前置通用前提（缺一不可）：`enteredAt !== null && Number.isFinite(enteredAt) && enteredAt > 0`。
记以下观测条件：
- `hasFallFlag = plotFlags.includes('flag_v12_ending_fall_ominous')`
- `isFallReached = rawEndingReached === 'fall_ominous'`
- `hasFallHistory = Array.isArray(rawEndingHistory) && rawEndingHistory.includes('fall_ominous')`
- `hasValidHighCorr = rawWasFinite && sanitizedCorruption >= 95`
- `hasRealV12SettleTs = typeof v12CorruptionLastSettledAt === 'number' && Number.isFinite(v12CorruptionLastSettledAt) && v12CorruptionLastSettledAt >= enteredAt`
- `hasConflictEndingField = (rawEndingReached === 'seal_darkness' || rawEndingReached === 'shatter_origin' || rawEndingReached === 'corruption_ending' || plotFlags.includes('flag_v12_ending_seal_darkness') || plotFlags.includes('flag_v12_ending_shatter_origin'))`

**仅以下两类合法通道允许 Priority 4A 迁为 `corruption_ending`**（**且先于此执行的 Priority 1 有效 `shatter_origin` 永远最高优先**）：

1. **4A-标准双源完整记录（`!hasConflictEndingField`）**：
   - `hasFallFlag && (isFallReached || hasFallHistory)`（flag 与结局字段/历史相互印证，**100% 兼容 `3A3-2-26` 与 `R1-B-04`**）；
   - 且一致性检查通过：若 `rawEndingHistory` 非空数组，不得只含冲突结局而无 `'fall_ominous'`；`v12Corruption` 为有限合法值 `[0, 100]`（迁移时保留真实 `sanitizedCorruption`，**严禁**人为抬高成 `95`）。
2. **4A-单字段损坏自愈（仅当存在独立可信历史证据时，绝不凭孤立单字段自身！）**：
   - **情况 4A-Heal-A（缺 `flag_v12_ending_fall_ominous`）**：`!hasConflictEndingField && isFallReached && (hasFallHistory || (hasValidHighCorr && hasRealV12SettleTs))`（需 `rawEndingReached === 'fall_ominous'` **同时**由 `endingHistory` 含 `'fall_ominous'` 或真实结算过的高侵蚀 `>=95` 独立印证）；
   - **情况 4A-Heal-B（`rawEndingReached` 被清为 `'none'`）**：`!hasConflictEndingField && hasFallFlag && (hasFallHistory || (hasValidHighCorr && hasRealV12SettleTs))`；
   - **情况 4A-Heal-C（已迁移完成含合法 `badEndingEvidence`）**：由 Priority 2（`validateV12BadEndingEvidence` 验证 `legacyMigrationProvenance` + 协同锚点 `>= 3`，绝不以迁移产物自身单字段自证）。
   - **对极早期无 flag 孤立 `fall_ominous` 旧档（`P2-02`）的明确收敛**：若某极早期存档**仅有**孤立 `rawEndingReached === 'fall_ominous'`（既无 `flag_v12_ending_fall_ominous`、又无 `endingHistory` 含之、又无 `v12Corruption >= 95` 实证），按 `R5-FIX-01` **严格拒绝自动升级为不可逆坏结局**（避免单字段伪造风险；宁可 Fail-Closed 收敛为 `'none'` 或诊断标记，绝不误锁全档）。

3. **冲突处理与 `seal_darkness` 保护**：
   - **有效 `shatter_origin` + 旧 `fall_ominous`**：Priority 1 胜出，保留 `shatter_origin` 并剥离旧 `fall_ominous` 标记。
   - **仅有 `seal_darkness`（`flag_v12_ending_seal_darkness` / `rawEndingReached === 'seal_darkness'`, 无坏结局双证）**：保持 `seal_darkness`（可游玩），**严禁升级为 `corruption_ending`**。
   - **双字段互相冲突且无有效真结局实证**（例如 `rawEndingReached === 'seal_darkness'` + `flag_v12_ending_fall_ominous`；或 `rawEndingReached === 'fall_ominous'` + `flag_v12_ending_seal_darkness`；或 `flag_v12_ending_fall_ominous` + 伪造未过 11 项校验的 `flag_v12_ending_shatter_origin`）：**禁止直接升级为坏结局**！在加载层返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（安全隔离/人工可诊断态，附冲突诊断详情供导出排查；纯内存只读态不进 `playing`，亦不误写成不可逆 `corruption_ending`）。

### 2.3 `fall_ominous` 完整迁移判定表

| 输入组合（均设 `enteredAt > 0`；无有效 11 项 `shatter_origin` 实证除非特别说明） | `flag_fall_ominous` | `endingReached` | `endingHistory` 含 `'fall_ominous'` | `v12Corruption` & 结算时间戳 | 冲突结局字段 | 判定结果 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 1. 合法双字段完整记录（`3A3-2-26` / `R1-B-04`） | ✅ | `'fall_ominous'` | 可选（`[]` 或含之） | 合法有限 `[0,100]` | ❌ | **迁移为 `corruption_ending`**（写 `badEndingEvidence` + `legacyMigrationProvenance`，保真实侵蚀值） |
| 2. 只有 `flag_v12_ending_fall_ominous` | ✅ | `'none'` | ❌ | `0`（或无 `>=95` 实证） | ❌ | **拒绝坏结局**（Priority 5 剥离孤立 flag，归 `'none'`） |
| 3. 只有 `rawEndingReached === 'fall_ominous'` | ❌ | `'fall_ominous'` | ❌ | `0`（或无 `>=95` 实证） | ❌ | **拒绝坏结局**（Priority 5 归 `'none'`） |
| 4. 只有 `endingHistory` 中的 `fall_ominous` | ❌ | `'none'` | ✅ | `0` | ❌ | **拒绝坏结局**（Priority 5 清洗畸形历史，归 `'none'`） |
| 5. 缺 `flag` 但 `endingReached='fall_ominous'` + `endingHistory` 含之 | ❌ | `'fall_ominous'` | ✅ | 合法有限 | ❌ | **4A-Heal-A：恢复并迁移为 `corruption_ending`** |
| 6. 缺 `flag` 但 `endingReached='fall_ominous'` + 真实 `>=95`（`settleTs >= enteredAt`） | ❌ | `'fall_ominous'` | ❌ | `>=95` 且 `settleTs >= enteredAt` | ❌ | **4A-Heal-A：恢复并迁移为 `corruption_ending`** |
| 7. 双字段互相冲突（如 `endingReached='seal_darkness'` + `flag_fall_ominous`，或 `endingReached='fall_ominous'` + `flag_seal_darkness`） | ✅ / ❌ | 冲突 | 任意 | 任意 | ✅ | **拒绝直接升坏结局** → 返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** 安全隔离态 |
| 8. 有效 11 项 `shatter_origin` + 旧 `fall_ominous` 标记并存 | ✅ / ❌ | 任意 | 任意 | 任意 | `shatter_origin` 实证全通 | **Priority 1：真结局 `shatter_origin` 优先胜出**并剥离旧 `fall_ominous` |
| 9. 只有 `seal_darkness`（`flag_seal_darkness` / `endingReached='seal_darkness'`） | ❌ | `'seal_darkness'` | 可含 `'seal_darkness'` | `< 100` | ❌ | **保持 `seal_darkness`**（绝不升级 `corruption_ending`） |

---

## 三、`R5-FIX-02`｜统一 Priority 4B 契约（`H2 && H3` 必须同时成立）

### 3.1 统一规则正文（全报告零 `H2 || H3`）
针对未携带 `badEndingEvidence` 的旧版 `3A3-2-R1` 坏结局存档（要求 `enteredAt !== null && Number.isFinite(enteredAt) && enteredAt > 0`），定义：
- **四项普通核心状态字段**：
  - `A`: `rawWasFinite && sanitizedCorruption >= 95`
  - `B`: `src.endingLocked === true`
  - `C`: `plotFlags.includes('flag_v12_ending_corruption')`
  - `D`: `rawEndingReached === 'corruption_ending'`
- **两项独立历史来源交叉验证条件（必须同时成立）**：
  - `H2`: `Array.isArray(rawEndingHistory) && rawEndingHistory.includes('corruption_ending')`
  - `H3`: `typeof rawBadEndingLockedReason === 'string' && matchesLegacy3A3_2_R1ReasonTemplate(rawBadEndingLockedReason)`

**唯一裁决公式**：
$$\text{Pass}_{4B} \iff (\text{enteredAt} > 0) \land \mathbf{(H2 \land H3)} \land \big(\text{count}(A, B, C, D) \ge 3\big)$$
- 当 `count(A,B,C,D) === 4` 且 `H2 && H3`：标准 4B 迁移成功，生成 `badEndingEvidence`（`sourceType: '3a3_2_r1_legacy_triad'`，不以迁移产物自证）。
- 当 `count(A,B,C,D) === 3`（即 `A,B,C,D` **至多一项损坏**）且 `H2 && H3`：由独立历史来源 `H2 && H3` 与其余三项核心字段共同自愈补全损坏字段并迁移。
- **全部拒绝情形**：
  - `H2` 缺失（即使 `A && B && C && D && H3`）→ **拒绝**；
  - `H3` 缺失（即使 `A && B && C && D && H2`）→ **拒绝**；
  - `A,B,C,D` 两项及以上损坏（`count(A,B,C,D) <= 2`，即使 `H2 && H3`）→ **拒绝自动自愈**；
  - 仅 `v12Corruption >= 95 + endingLocked + flag_v12_ending_corruption`（缺 `D` 或缺 `H2 && H3`）→ **拒绝**（绝无任何三字段无历史来源兜底）。

### 3.2 统一 Priority 4B 判定树与伪代码

```mermaid
flowchart TD
    P4B_IN["进入 Priority 4B (enteredAt > 0, 无有效 shatter_origin, 无 valid badEndingEvidence, 非合法 4A)"] --> CHK_H{"H2 (endingHistory 含 corruption_ending)<br/>AND<br/>H3 (badEndingLockedReason 命中旧版模板)?"}
    CHK_H -- "否 (缺 H2 或缺 H3 或全缺)" --> REJ["拒绝 4B!<br/>(若符合 Priority 3 确属无任何锁/flag的旧 100 档则转 P3; 否则转 P5 Fail-Closed 剥离)"]
    CHK_H -- "是 (H2 && H3 同时成立)" --> CNT["计算 coreCount = (A?1:0) + (B?1:0) + (C?1:0) + (D?1:0)<br/>A: >=95, B: locked===true, C: flag_corruption, D: reached==='corruption_ending'"]
    CNT --> CHK_CNT{"coreCount >= 3?<br/>(全部成立=4 或 至多1项损坏=3)"}
    CHK_CNT -- "是" --> PASS4B["4B 通过 (标准/单字段自愈) -> corruption_ending<br/>补全损坏字段与 badEndingEvidence (sourceType='3a3_2_r1_legacy_triad')"]
    CHK_CNT -- "否 (2项及以上损坏: coreCount <= 2)" --> REJ2["拒绝自动自愈!<br/>转 Priority 5 Fail-Closed (若存在冲突则标 EVIDENCE_CONFLICT_OR_UNVERIFIABLE)"]
```

**权威伪代码（与判定树 100% 等价）**：
```ts
const hasH2 = Array.isArray(rawEndingHistory) && rawEndingHistory.includes('corruption_ending');
const hasH3 =
  typeof rawBadEndingLockedReason === 'string' &&
  matchesLegacy3A3_2_R1ReasonTemplate(rawBadEndingLockedReason);

if (enteredOk && hasH2 && hasH3) {
  const coreA = rawWasFinite && sanitizedCorruption >= 95;
  const coreB = rawEndingLocked === true;
  const coreC = plotFlags.includes('flag_v12_ending_corruption');
  const coreD = rawEndingReached === 'corruption_ending';
  const coreCount = Number(coreA) + Number(coreB) + Number(coreC) + Number(coreD);
  if (coreCount >= 3) {
    // 唯一合法 4B 通过出口（coreCount=4 为完整旧档，coreCount=3 为单字段损坏自愈）
    return migrateLegacy3A3_2_R1ToBadEnding(...);
  }
}
// 任何 H2 缺失、H3 缺失、coreCount <= 2 或仅 A+B+C 三字段组合均严禁进入 4B
```

### 3.3 迁移输入输出模型与旧夹具说明
- **4B 输入模型**：`{ enteredAt, sanitizedCorruption, rawWasFinite, rawEndingLocked, rawEndingReached, rawEndingHistory, rawBadEndingLockedReason, plotFlags }`
- **4B 输出模型**：
  - 成功时：`{ matched: true, selfHealedField: 'none' | 'v12Corruption' | 'endingLocked' | 'flag_v12_ending_corruption' | 'endingReached', normalizedState: { endingReached: 'corruption_ending', endingLocked: true, badEndingEvidence: { kind: 'legacy_fall_ominous_migrated', legacyMigrationProvenance: { sourceType: '3a3_2_r1_legacy_triad', historicalCorruptionAtMigration: coreA ? sanitizedCorruption : 95 /* 仅作 provenance 记录，绝不回写虚高 state.v12Corruption */ ... } } } }`
  - *注：若单字段损坏的是 `A` (`v12Corruption` 被改低)，保留真实 `sanitizedCorruption` 或恢复锁态而不把篡改值谎称为原触发值；若无法通过校验则 `matched: false` 落入 Priority 5。*
- **旧测试夹具同步清单（`D03` + `R5-FIX-02`）**：
  1. [`src/game/stage_xii_batch3_3a3_2_r1.test.ts:661-679`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2_r1.test.ts#L661-L679) (`R1-B-03`)：原仅调 `grantPlotFlag(sCorr, 'flag_v12_ending_corruption')`，同步补充完整 4B 合法字段（`A+B+C+D+H2+H3`）或合法 `badEndingEvidence`，并新增单 flag / `H2` 单独 / `H3` 单独 / 两字段损坏反例；
  2. [`src/game/stage_xii_batch3_3a3_2.test.ts:914-926`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2.test.ts#L914-L926) (`3A3-2-27` Case 1)：原仅调 `grantPlotFlag(c1, 'flag_v12_ending_corruption')`，同步补充完整 4B 合法字段保留原冲突验证意图；
  3. [`src/game/stage_xii_realm_implement_01_b1.test.ts:273-328`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_realm_implement_01_b1.test.ts#L273-L328) (`B1-TEST-04`)：已核实该夹具为 `endingReached: 'none'` 的正常档，不受 4B 收紧影响。

---

## 四、`R5-FIX-03`｜统一确定性 `now: number` 注入契约

### 4.1 强制时间注入与合法性守卫
1. **全局时间校验函数**（纯函数，**绝不调用 `Date.now()`**）：
   ```ts
   export function isValidNowTimestamp(now: unknown): now is number {
     return typeof now === 'number' && Number.isFinite(now) && now > 0;
   }
   ```
2. **严禁隐式回退**：凡涉及证据验证、槽位保护、迁移、加载、切槽、离线结算与终局锁定的生产函数，**全部移除 `now = Date.now()` 默认参数及 `options?.now` 可选缺省**；必须显式声明必填参数 `now: number`。
3. **非法 `now` 处置**：一旦收到 `undefined` / `NaN` / `±Infinity` / `<= 0` / 非数值：
   - 验证类返回 `{ valid: false, reason: 'invalid_now_timestamp' }`；
   - 加载/保护类返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（绝不判为“安全可玩”）；
   - 操作类返回 `{ ok: false, reason: 'invalid_now_timestamp' }`（不修改任何状态或存储）。
4. **5 分钟容差定位**：`V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS = 300_000` 仅用于合法证据的 `triggeredAt <= now + 300_000` 与 `migratedAt <= now + 300_000` 上界，**必须配合 `isValidNowTimestamp(now)` 且绝不豁免任何历史来源或结构检查**。

### 4.2 完整生产调用链 `now` 参数传递表

| 调用入口（真实函数与基线位置） | `now` 来源 | 是否必填 | 下游传递路径 | `now` 缺失或非法时处理 | 允许内部调用 `Date.now()`? |
| :--- | :--- | :---: | :--- | :--- | :---: |
| **`App.tsx` 10Hz 主循环** (`L785`) | `const frameNow = Date.now()`（每帧首行获取一次） | 入口采集 | `ensureV12BadEndingAuthorityNormalized(s, frameNow)` → `advanceGame(next, dt, speed, rng, frameNow)` → `persistIfFormal(..., frameNow)` | 若 `frameNow` 非法（防御守卫），跳过本帧并拒绝写盘 | **仅此最外层外壳采集 1 次** |
| **`App.tsx` 登录离线 & `visibilitychange`** (`L752, L856`) | `const loadNow = Date.now()` / `const visNow = Date.now()` | 入口采集 | `calculateAndApplyOfflineProgress(next, windowStartAt, visNow, rng)` → `settleV12CorruptionExposure(..., visNow)` → `persistIfFormal(..., visNow)` | 非法时钟拒绝结算并返回 `null` | **仅外壳采集 1 次** |
| **`App.tsx` 启动 `autostartPlaying` & `handleContinueSlot`** (`L447, L1041`) | `const bootNow = Date.now()` / `const clickNow = Date.now()` | 入口采集 | `initializeSaveSlotSystem(bootNow)` / `loadSaveSlot(slotId, clickNow)` → `inspectSlotBadEndingProtection(slotId, clickNow)` → `resolveV12AuthoritativeEndingState(..., clickNow)` | 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，禁止进 `playing` | **仅外壳采集 1 次** |
| **`advanceGame(state, rawDt, speed, rng, now)`** (`engine.ts:200`) | 调用方传入 `now: number` | **必填** | 每个子步 `tickGame(state, step, rng, now, ...)`；`bossRespawns` 减时直接用 `now`（修复 `engine.ts:232` 自行 `Date.now()`！） | 立即返回 `{ ..., terminalTriggered: false }`，不推进任何子步与 `bossRespawns` | **禁止** |
| **`tickGame(state, rawDt, rng, now)`** (`engine.ts:252`) | `advanceGame` 或调用方传入 `now: number` | **必填** | `ensureV12BadEndingAuthorityNormalized(state, now)` → `settleV12CorruptionExposure(state, v12Dt, mapId, { isOffline: false, now })` | 立即返回空 `TickEvents`，零推进 | **禁止** |
| **`calculateAndApplyOfflineProgress(state, windowStartAt, now, rng)`** (`offlineSystem.ts:99`) | 调用方传入 `windowStartAt: number, now: number` | **必填** | `ensureV12BadEndingAuthorityNormalized(state, now)` → `settleV12CorruptionExposure(..., { isOffline: true, now })` → `bossRespawns` (`now + sec*1000`) & `recordV12CombatVictory(..., now)` & `offlineMeta.lastSettledAt = now`（修复 `L967, L1077, L1167`！） | 非法 `now` 或 `windowStartAt` 返回 `null` | **禁止** |
| **`validateV12BadEndingEvidence(ev, ctx, now)`** / **`resolveV12AuthoritativeEndingState(ctx, now)`** / **`ensureV12BadEndingAuthorityNormalized(state, now)`** (`volume12System.ts`) | 调用方注入 `now: number` | **必填** | 纯校验逻辑比较 `triggeredAt <= now + 300_000` 与归档时间 | 返回无效 / `unverifiable` 安全拒绝状态 | **严禁（纯函数）** |
| **`settleV12CorruptionExposure`** / **`resolveVolume12Ending`** / **`cloneVolume12State`** / **`reconcileV12AuthorityProgress`** (`volume12System.ts`) | 调用方传入 `now: number` | **必填** | 透传给权威判定、证据生成、`pushV12Log(..., now)`、水印提交 | 返回 `{ ok: false, reason: 'invalid_now_timestamp' }` 或抛出/返回安全失败状态 | **禁止** |
| **`loadSaveSlot(slotId, now)`** / **`inspectSaveSlot(slotId, now)`** / **`listSaveSlots(now)`** / **`initializeSaveSlotSystem(now)`** / **`recoverSaveSlotFromBackup(slotId, now)`** / **`performProtectedSlotResetTransaction(slotId, opts /* now必填 */)`** / **`importEncryptedSaveIntoSlot(slotId, raw, opts /* now必填 */)`** / **`createNewSaveInSlot(slotId, opts /* now必填 */)`** (`saveSystem.ts`) | 调用方（`App.tsx` 或测试）传入 `now: number` | **必填** | `inspectSlotBadEndingProtection(slotId, now)` → `readV12TerminalLockRecord(slotId, now)` → `parseSaveJson(raw, now)` → `cloneVolume12State(src, ev, now)` | 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 或 `{ ok: false, reason: 'invalid_now_timestamp' }` | **禁止** |

---

## 五、`R5-FIX-04`｜`SaveSlotMeta` 角色定位与完整决策矩阵

### 5.1 基线字段核查与严格原则
基线 [`src/game/systems/saveSystem.ts:206-220`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L206-L220) 定义的 `SaveSlotMeta` 仅含：
`slotId, slotIndex, occupied, saveId, createdAt, lastSavedAt, lastPlayedAt, saveVersion, displayName, realmIndex, playerLevel, storageHealth, migrationStatus`。
**它完全不包含 `endingReached`、`endingHistory`、`badEndingEvidence` 或完整 `GameState`**，因此：
1. `SaveSlotMeta` **永远不能**单独证明 `corruption_ending`（R29 仅代表可能已进入 V12，不能认定坏结局）；
2. `SaveSlotMeta` **永远不能**单独证明槽位安全（`realmIndex < 29` 可能是过时/残缺元数据）；
3. `SaveSlotMeta` 只能与真实存档正文（`primary` / `backup` / `preRecovery` / `resetBackupArchive` / `devSandboxBackup` / `terminalLock`）配合，作为**同槽恢复风险辅助筛选信号**。

### 5.2 `SaveSlotMeta` 与真实载体联合决策矩阵（7 项必覆盖场景）

| 场景 | `SaveSlotMeta` 状态 | 真实载体 (`primary` / `backup` / `terminalLock` 等) | 加载结果 | 同槽恢复 (`recoverSaveSlotFromBackup`) 允许与否 |
| :--- | :--- | :--- | :--- | :---: |
| **1. 无 V12 风险标记 + `primary` 有效** | `realmIndex < 29` 且身份匹配 | `primary` 有效；若所有副本均无坏结局则正常 | • `primary` 无坏结局 → **`PLAYABLE`**<br>• 若 `backup`/`terminalLock` 实际含有效坏结局 → **`TERMINAL_LOCKED_WITH_STATE`**（不信 meta！） | 若坏结局在任一副本存在 → **拒绝**；否则不需恢复 |
| **2. 有 V12 风险标记 + `primary` 有效** | `realmIndex === 29` | `primary` 有效 | **绝不因 R29 直接判坏结局！** 完全以真实正文+全部副本 `resolveV12AuthoritativeEndingState` 为准（无坏结局即 **`PLAYABLE`**；有坏结局即 **`TERMINAL_LOCKED_WITH_STATE`**） | 同上（有坏结局则**拒绝**） |
| **3. 有 V12 风险标记 + `primary` 损坏 + `backup` 有效** | `realmIndex === 29` | `primary` 损坏、`backup` 有效 | • 若 `backup`/`terminalLock` 含有效坏结局 → **`TERMINAL_LOCKED_WITH_STATE`**（从 `backup` 升格只读）<br>• 若 `backup` 为 V12 正常档但因风险无法证明坏损前状态 → 报风险隔离/禁原位恢复 | **禁止同槽恢复！**（`meta` 显示 R29 或 `backup` 涉 V12，无法证明 `primary` 坏前未触 100；引导恢复至**独立空槽**） |
| **4. 有 V12 风险标记 + `primary`/`backup` 均损坏** | `realmIndex === 29` | `primary`/`backup` 均损坏 | • 若 `terminalLock` 有效 → **`TERMINAL_LOCKED_NO_RECOVERABLE_STATE`**<br>• 若无有效 `terminalLock` → **`CORRUPTED_UNRECOVERABLE`**（带高 V12 风险标记） | **绝对禁止不安全同槽恢复或清除锁定！** |
| **5. `terminalLock` 有效 + `primary`/`backup` 不完整** | 任意（含缺失或不一致） | `terminalLock` 经 `validateV12TerminalLockRecord` 有效；`primary`/`backup` 缺或损 | 依据可恢复情况：<br>• 若仍有可解析旧正本可叠加锁 → **`TERMINAL_LOCKED_WITH_STATE`**<br>• 若无任何可恢复 `GameState` 正文 → **`TERMINAL_LOCKED_NO_RECOVERABLE_STATE`** | **绝对禁止同槽恢复/重置/导入覆盖！** |
| **6. `metadata` 与存档正文互相矛盾** | 例如 `meta.realmIndex < 29` 或 `saveId` 不符，而正文为 `R29 + 坏结局` | 正文含有效坏结局（或正文进入 V12） | **以真实正文/有效 `terminalLock` 为准**（忽略过期 `meta`），刷新 `meta` 并执行对应只读锁 | 以真实正文与副本最严格风险为准（涉 V12/坏结局即**拒绝同槽恢复**） |
| **7. `metadata` 缺失或损坏** | `meta === null` 或字段损坏 | • `primary` 正常但涉/未涉 V12<br>• 或 `primary` 损坏 + `backup` 正常 | **绝不能因为缺 `meta` 就当成安全！**<br>• `primary` 有效按正文走；<br>• `primary` 损坏 + `backup` 正常时，因缺失 `meta` 无法完成全链身份与非 V12 证明 → 仅当无坏结局且 `backup` 明确未入 V12、或建议恢复到空槽；涉 V12 一律禁同槽 | **缺 `meta` + `primary` 损坏涉 V12 必禁同槽恢复**；非 V12 无 `meta` 损坏建议默认导至空槽（或仅在 `backup` 明确非 V12 且无坏结局痕迹时兼容单槽测试） |

---

## 六、`R5-FIX-05`｜`terminalLock-only` 加载结果与状态机定义

### 6.1 扩展 `SaveLoadStatus` 与 `loadSaveSlot` 返回类型定义

```ts
export type SaveLoadStatus =
  | 'NOT_CHECKED'
  | 'LOADING'
  | 'PLAYABLE'                    // 原 'VALID' 且已通过全副本安全校验
  | 'TERMINAL_LOCKED_WITH_STATE'  // 已锁坏结局且仍有可恢复的只读 GameState
  | 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE' // primary/backup均不可恢复但 terminalLock 有效
  | 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'   // 证据冲突、now非法或无法验证（绝不当成可玩）
  | 'NEW_INITIALIZED'
  | 'MISSING'
  | 'CORRUPTED'
  | 'DECRYPT_FAILED'
  | 'UNSUPPORTED_VERSION'
  | 'MIGRATION_FAILED'
  | 'RECOVERY_REQUIRED';

export type LoadSaveSlotResult =
  | {
      ok: true;
      kind: 'PLAYABLE';
      state: GameState;
      elapsedSec: number;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: true;
      kind: 'TERMINAL_LOCKED_WITH_STATE';
      state: GameState;
      elapsedSec: 0;
      terminalPersisted: boolean;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE';
      status: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE';
      reason: string;
      terminalLockRecord: V12TerminalLockRecord;
      canExportDiagnosticEvidence: true;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'RECOVERY_REQUIRED';
      status: 'RECOVERY_REQUIRED';
      reason: string;
      canInPlaceRecover: boolean;
      canRecoverToEmptySlot: boolean;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'CORRUPTED_UNRECOVERABLE';
      status: SaveLoadStatus;
      reason: string;
      hasV12Risk: boolean;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';
      reason: string;
      diagnosticPayload: string;
      inspection: SaveLoadInspectionResult;
    };
```

### 6.2 `TERMINAL_LOCKED_NO_RECOVERABLE_STATE` 行为刚性约束
当 `loadSaveSlot(slotId, now)` 返回 `kind === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE'` 时：
1. **严禁**合成任何虚拟可玩 `GameState`；
2. **严禁**将 `shellState` 切换为 `'playing'`（停留在标题页专用只读终局弹窗/安全诊断面板）；
3. **严禁**启动 `App.tsx` 10Hz `window.setInterval` 主循环；
4. UI 展示**专用只读终局状态面板**：展示 `terminalLockRecord` 中的 `triggeredAt`、`triggerMapId`、`reason` 与“原存档正文已损坏/不可恢复，但终局锁仍然有效”说明；
5. 提供**只读导出诊断证据**按钮（导出 `terminalLockRecord` JSON 供排查）；
6. 允许用户**切换至其他独立槽位**（`handleContinueSlot(otherSlotId)`）；
7. 允许用户在**其他完全空的槽位**新建存档（`createNewSaveInSlot(emptySlotId, ...)`）；
8. **绝对禁止**对当前锁定槽位执行任何解锁/清除/重置/覆盖/导入/同槽恢复；
9. **绝对禁止**将该槽位锁传播至其他槽位；
10. 其他槽位若自身存在有效坏结局证据，各自独立触发同一套加载门禁。

### 6.3 六态加载状态机图

```mermaid
stateDiagram-v2
    [*] --> CheckInput: "loadSaveSlot(slotId, now)"
    CheckInput --> ConflictOrUnverifiable: "!isValidSaveSlotId(slotId) || !isValidNowTimestamp(now)"
    CheckInput --> InspectAll: "调用 inspectSlotBadEndingProtection(slotId, now)"

    InspectAll --> ConflictOrUnverifiable: "存在不可安全收敛的证据冲突 (如 fall_ominous 与 seal_darkness 冲突)"
    InspectAll --> BadLockedCheck: "无冲突, 检查 badEndingDetected"

    BadLockedCheck --> LockedWithState: "badEndingDetected=true 且存在可解析完整 GameState (primary/backup/archive)"
    BadLockedCheck --> LockedNoState: "badEndingDetected=true (terminalLock有效) 且 primary/backup 均不可恢复<br/>[TERMINAL_LOCKED_NO_RECOVERABLE_STATE]"

    BadLockedCheck --> NormalCheck: "badEndingDetected=false"
    NormalCheck --> Playable: "primary VALID 且无坏结局 (elapsedSec >= 0)"
    NormalCheck --> RecoveryRequired: "primary 异常但 backup 有效 (附 canInPlaceRecover 安全证明标志)"
    NormalCheck --> CorruptedUnrecoverable: "primary/backup 均损坏且无有效 terminalLock"

    LockedWithState --> GlobalReadOnlyPlayView: "仅允许只读查看/导出/切槽 (0离线, 10Hz禁推)"
    LockedNoState --> DedicatedLockPanel: "严禁合成GameState / 禁入playing / 禁启10Hz;<br/>仅允许导出诊断证据 + 切槽/空槽建档"
    ConflictOrUnverifiable --> DedicatedDiagnosticPanel: "绝不判为安全可玩; 允许导出诊断载荷与切槽"
```

---

## 七、新增测试规划矩阵（仅作设计规划，未创建/未执行）

> 以下共 **33 项** R5 专项测试情景均规划追加至 [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts)（实施阶段按 `3A4-1` / `3A4-2` 分批落地），均标注预期结果。**当前尚未编写、尚未运行。**

| 测试编号 | 对应修正 | 规划测试场景 | 预期结果 |
| :--- | :---: | :--- | :--- |
| **`R5-T01`** | `R5-FIX-01` | 合法 `fall_ominous` 双字段完整记录（`flag_v12_ending_fall_ominous` + `endingReached='fall_ominous'` + `enteredAt > 0`） | 迁移为 `corruption_ending`，保留真实侵蚀值并写 `legacyMigrationProvenance` |
| **`R5-T02`** | `R5-FIX-01` | 只有 `flag_v12_ending_fall_ominous`（`endingReached='none'`，无历史/无 `>=95` 实证） | 拒绝认定坏结局，剥离孤立 flag 归 `'none'` |
| **`R5-T03`** | `R5-FIX-01` | 只有 `rawEndingReached === 'fall_ominous'`（无 flag、无历史、无 `>=95` 实证） | 拒绝认定坏结局，归 `'none'` |
| **`R5-T04`** | `R5-FIX-01` | 只有 `endingHistory` 含 `'fall_ominous'`（无 flag、无 `endingReached`） | 拒绝认定坏结局，清洗畸形历史归 `'none'` |
| **`R5-T05`** | `R5-FIX-01` | 双字段冲突（如 `endingReached='seal_darkness'` + `flag_v12_ending_fall_ominous`，无真结局 11 项实证） | 拒绝直接升级为 `corruption_ending`，加载返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| **`R5-T06`** | `R5-FIX-01` | 有效 11 项 `shatter_origin` + 旧 `fall_ominous` 标记并存 | `shatter_origin` 真结局最高优先胜出并剥离旧标记 |
| **`R5-T07`** | `R5-FIX-01` | 只有 `seal_darkness`（`flag_v12_ending_seal_darkness` / `endingReached='seal_darkness'`） | 保持 `seal_darkness`，绝不升级为 `corruption_ending` |
| **`R5-T08`** | `R5-FIX-01` | 合法旧档缺失单个普通字段（如缺 `flag_v12_ending_fall_ominous` 但同时具 `endingReached='fall_ominous'` + `endingHistory` 含之 / 或具 `>=95` 结算实证） | 按 `4A-Heal` 规则恢复并迁移为 `corruption_ending` |
| **`R5-T09`** | `R5-FIX-02` | 4B 中 `A/B/C/D` 完整，但只有 `H2`（缺 `H3`） | **拒绝** |
| **`R5-T10`** | `R5-FIX-02` | 4B 中 `A/B/C/D` 完整，但只有 `H3`（缺 `H2`） | **拒绝** |
| **`R5-T11`** | `R5-FIX-02` | `A/B/C/D` 完整且 `H2 && H3` 同时成立 | **通过**并生成 `badEndingEvidence` |
| **`R5-T12`** | `R5-FIX-02` | `A/B/C/D` 仅 1 项损坏（分别测 `A/B/C/D` 各自损坏），且 `H2 && H3` 同时成立 | **允许按规则自愈**为 `corruption_ending` |
| **`R5-T13`** | `R5-FIX-02` | `A/B/C/D` 中 2 项损坏（即使 `H2 && H3` 同时成立） | **拒绝自动自愈** |
| **`R5-T14`** | `R5-FIX-02` | 仅 `v12Corruption >= 95 + endingLocked + flag_v12_ending_corruption`（缺 `D` / `H2` / `H3`） | **拒绝** |
| **`R5-T15`** | `R5-FIX-03` | 纯验证函数 / `loadSaveSlot` / `advanceGame` / `tickGame` / `offline` 传入 `undefined`、`NaN`、`-1`、`Infinity` 作为 `now` | 明确拒绝并返回安全失败/`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，绝不回退 `Date.now()` |
| **`R5-T16`** | `R5-FIX-03` | `advanceGame` 在 10X 倍速拆 5 子步时传入固定 `now`，第 3 子步触发或完成推进 | 全子步与 `bossRespawns` 仅使用注入 `now`，零系统时钟读取 |
| **`R5-T17`** | `R5-FIX-03` | `App.tsx` 10Hz 帧内提取单一 `frameNow` 传递至全局门禁、`advanceGame`、`persistIfFormal` 与 `terminalLock` | 单帧全程一致使用 `frameNow` |
| **`R5-T18`** | `R5-FIX-03` | 固定相同 `now` 与输入多次调用 `validateV12BadEndingEvidence` 及 5 分钟时钟容差边界（`now + 300_000` vs `now + 300_001`） | 完全确定性；超出 300,000ms 拒绝，且 5 分钟容差不可绕过前因检查 |
| **`R5-T19`** | `R5-FIX-03` | 离线结算 `calculateAndApplyOfflineProgress(s, wStart, now, rng)` 在缺省或非法 `now`/`wStart` 时拒算 | 返回 `null`，零修改 |
| **`R5-T20`** | `R5-FIX-04` | `SaveSlotMeta.realmIndex < 29`（无 V12 风险标记）+ `primary` 有效（含正常与坏结局两例） | 以真实正文为准（无坏结局→`PLAYABLE`；有坏结局→`TERMINAL_LOCKED_WITH_STATE`） |
| **`R5-T21`** | `R5-FIX-04` | `SaveSlotMeta.realmIndex === 29`（有 V12 风险标记）+ `primary` 有效正常档 | 不因 R29 错判坏结局，返回 `PLAYABLE` |
| **`R5-T22`** | `R5-FIX-04` | 有 V12 风险标记 + `primary` 损坏 + `backup` 有效正常档 | 禁止同槽恢复，引导恢复至独立空槽 |
| **`R5-T23`** | `R5-FIX-04` | 有 V12 风险标记 + `primary`/`backup` 均损坏（无有效 `terminalLock`） | 返回 `CORRUPTED_UNRECOVERABLE`（`hasV12Risk=true`），禁止同槽覆盖/恢复 |
| **`R5-T24`** | `R5-FIX-04` | `terminalLock` 有效 + `primary`/`backup` 不完整 | 禁止忽略锁或同槽恢复，按正文可恢复性返回 `TERMINAL_LOCKED_WITH_STATE` 或 `TERMINAL_LOCKED_NO_RECOVERABLE_STATE` |
| **`R5-T25`** | `R5-FIX-04` | `metadata` 与存档正文互相矛盾（如 `meta` 称 `realmIndex=5` 而正文 `R29+坏结局`） | 正文与真实副本胜出，拒绝被虚假 `meta` 误导放行 |
| **`R5-T26`** | `R5-FIX-04` | `metadata` 缺失或损坏（分别测 `primary` 正常与 `primary` 损坏涉 V12） | 不把缺 `meta` 当安全；`primary` 损坏涉 V12 时禁止不安全同槽恢复 |
| **`R5-T27`** | `R5-FIX-05` | `primary` 不可恢复 + `backup` 不可恢复 + `terminalLock` 有效 | `loadSaveSlot` 返回 `kind: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE'`，不合成 `GameState`、不进 `playing`、不启 10Hz |
| **`R5-T28`** | `R5-FIX-05` | `TERMINAL_LOCKED_NO_RECOVERABLE_STATE` 状态下调用导出诊断证据 | 成功导出只读 `terminalLockRecord` 诊断 JSON |
| **`R5-T29`** | `R5-FIX-05` | `slot_1` 处于 `TERMINAL_LOCKED_NO_RECOVERABLE_STATE`，切换到正常 `slot_2` | `slot_2` 正常进入 `PLAYABLE`，`slot_1` 锁与存储保持不动 |
| **`R5-T30`** | `R5-FIX-05` | `slot_1` 处于 `TERMINAL_LOCKED_NO_RECOVERABLE_STATE`，在空槽 `slot_3` 创建新档 | `slot_3` 建档成功，`slot_1` 锁不变 |
| **`R5-T31`** | `R5-FIX-05` | 对处于 `TERMINAL_LOCKED_NO_RECOVERABLE_STATE` 的 `slot_1` 执行导入覆盖/重置/清理/同槽恢复 | 全部被拒绝，不能解除锁定 |
| **`R5-T32`** | `R5-FIX-05` | `slot_1` 与 `slot_4` 分别有独立坏结局锁，`slot_2` 正常 | 仅 `slot_1` 与 `slot_4` 各自独立锁定，`slot_2` 不受污染 |
| **`R5-T33`** | `R5-FIX-05` | `primary`/`backup` 均损坏且无有效 `terminalLock` vs 证据冲突态 | 分别返回 `CORRUPTED_UNRECOVERABLE` 与 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，绝不自动解释为 `PLAYABLE` |

---

## 八、冲突检查（与 D01、R1–R4 及 13 条冻结规则对照）

经逐条交叉比对，R5 与以下既定原则 **零冲突**：
1. **与 `D01`（全局只读）**：强化加载侧闭环，新增 `TERMINAL_LOCKED_NO_RECOVERABLE_STATE` 后即使正文全损也依然保持槽位级只读/不可解封。
2. **与 `D02`（R29 13 阶被动 `0.10 + 0.05 * order`，上限 `0.85`）**：完全保留，未触碰抗蚀公式与数值。
3. **与 `D03`（`R1-B-03` 与 `3A3-2-27` 夹具同步）**：继续保留，且在 `R5-FIX-02` 明确更新需补齐完整 `A+B+C+D+H2+H3`（或 `badEndingEvidence`）并增全套反例。
4. **与 `D04`（`OfflineReport` 延后独立 P3）**：继续延后，未扩大范围。
5. **与全部 13 条冻结规则**：`REALMS.length === 30`、R29 内部 13 阶、Schema 9 / `WDCS1` / 六槽位、在线 `100` 触发、离线 `60` 封顶且永不触发坏结局、`shatter_origin` 真结局优先、V1–V11 隔离、本地客户端防外篡改边界声明均 100% 保持一致。

---

## 九、未解决问题与实施前待对齐清单

严格诚实列出 R5 后仍然存在的实施前置依赖与外部约束（**绝不把未决事项伪装成 PASS**）：

1. **【未决/待对齐-01】强制必填 `now: number` 对既有非 V12 测试调用点的影响（`R5-FIX-03`）**：
   - 基线 [`stage18_8_six_slot_saves.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_8_six_slot_saves.test.ts)（如 `L701` `loadSaveSlot('slot_3')`）、[`stage18_6b0_save_safety.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_6b0_save_safety.test.ts) 与多个 `stage_xii_*.test.ts` 当前在调用 `loadSaveSlot` / `inspectSaveSlot` / `advanceGame` / `tickGame` / `calculateAndApplyOfflineProgress` 时未显式传 `now: number`。
   - **必须明确**：一旦 `3A4-1` / `3A4-2` 按 `R5-FIX-03` 将生产函数改为强制必填 `now: number`（无默认 `Date.now()`），就必须在实施时同步检查并补全上述既有测试文件中的 `now` 实参（或在实施准入评审时确认是否允许在 `stage18_*` 历史测试文件补充固定测试时间戳 `now`）。**在获得该测试传参同步许可前，不可擅自改动 `stage18_*` 测试。**
2. **【已明确定调-02】极早期无 flag 孤立 `fall_ominous` 存档（`P2-02`）的取舍结果**：
   - 为满足 `R5-FIX-01`“不得接受孤立 `rawEndingReached === 'fall_ominous'`”，无独立印证（既缺 `flag_v12_ending_fall_ominous`，又缺 `endingHistory` 与 `>=95` 结算实证）的孤立极早期存档将被拒绝认定为坏结局（收敛为 `'none'` 或诊断标记），优先守住防伪造红线。
3. **【环境事实-03】构建与回归运行环境**：
   - 打包工具 `rolldown` 需 Node `>= 20.12`；当前环境不可修改 `package.json` 或依赖绕过限制。
4. **【未实施声明】**：
   - 本次仅完成 R5 只读设计修订并停步，**未修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序设计/历史报告；未进入 `3A4-1` 源码实施；未合并 `main`；尚未经 GPT 独立复审，不宣布整体设计审核 PASS**。
