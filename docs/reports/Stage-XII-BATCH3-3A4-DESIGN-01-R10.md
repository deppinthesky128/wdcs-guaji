# Stage XII-BATCH3-3A4-DESIGN-01-R10｜第十次只读设计修订报告（双坏结局标记冲突边界）

> 文档性质：**R9 之最小只读设计补充报告**（不推翻、不重构 R9 既有主体设计，不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序 `DESIGN-01` / `R1`–`R9` 历史报告）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 固定父提交（R9）：`89d1d6f11afac1e7791f951040f7d5ed3e29c0bb`
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> 历史参照基线：`test/volume-12-map-01 @ 1b90966bba0d437da8e809c1d12a69077bf712b7`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、`R6`、`R7`、`R8`、`R9`

---

## 1. 任务定位与三项修订总览（`R10-FIX-01` ~ `R10-FIX-03`）

在 [`Stage-XII-BATCH3-3A4-DESIGN-01-R9.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R9.md#L30-L54) 中，`R9-FIX-01` 已把“普通孤立冗余坏结局 flag”与“坏结局核心字段”拆开，但未明确**现行 `flag_v12_ending_corruption` 与旧版 `flag_v12_ending_fall_ominous` 两个坏结局 flag 同时存在于 `lore.plotFlags`** 时 Priority 1 的准入边界。

本次最小补充仅冻结并落地以下三项规则：

| 修订编号 | 主题 | 核心冻结裁决 |
| --- | --- | --- |
| **`R10-FIX-01`** | 区分单个孤立坏 `flag` 与双坏 `flag` 冲突 | 定义 `HasCorruptionFlag`、`HasFallOminousFlag`、`HasDualBadFlags = HasCorruptionFlag && HasFallOminousFlag`：仅单一坏 flag 且无核心坏字段/坏历史/`badEndingEvidence` 时允许完整 Priority 1 胜出并剥离该单 flag；**双坏 flag 并存属于互相冲突标记组合，绝不归类为普通孤立冗余 flag，禁止因 11 项实证完整而静默清理**。 |
| **`R10-FIX-02`** | 更新 Priority 1 准入公式与冲突优先级 | 在 R9 `Admit_P1` 公式中显式追加 `&& !HasDualBadFlags`；同步确保在 `!P1_World` 下无强证据支撑的 `HasDualBadFlags` 于 Step 5C 同样确定性进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`；同时完整保留 Priority 2 / Priority 4A / Priority 4B 既有合法迁移规则及 R9 `seal_darkness`/`shatter_origin`/`R1-B-05` 兼容规则。 |
| **`R10-FIX-03`** | 新增规划测试矩阵 | 定义 **`T-R10-01` ~ `T-R10-06`** 六项自动化验收测试规划（仅作后续 `3A4-1` 实施输入，本阶段未编写也未执行）。 |

---

## 2. `R10-FIX-01`：单个孤立坏 `flag` vs 双坏 `flag` 冲突裁决规则

### 2.1 精确标记定义

基于 `state.lore.plotFlags`（字符串数组去重后检查）：

```ts
const HasCorruptionFlag = plotFlags.includes('flag_v12_ending_corruption');
const HasFallOminousFlag = plotFlags.includes('flag_v12_ending_fall_ominous');
const HasDualBadFlags = HasCorruptionFlag && HasFallOminousFlag;
```

### 2.2 冻结裁决条款

1. **单个孤立坏结局 `flag`（允许 Priority 1 剥离）**：
   - 当 `(HasCorruptionFlag !== HasFallOminousFlag)`（即二者**仅存在其中 1 枚**），且不存在坏结局核心字段（`rawEndingReached !== 'corruption_ending' && rawEndingReached !== 'fall_ominous'`）、不存在坏结局历史（`rawEndingHistory` 不含 `'corruption_ending'` 或 `'fall_ominous'`）、且无任意 `badEndingEvidence` 时：
     - 若满足完整 `P1_World` 且其余一致性条件全通 → **允许 Priority 1 胜出为 `'shatter_origin'`** 并剥离这枚孤立的坏结局 `flag`。
2. **双坏结局 `flag` 并存（`HasDualBadFlags === true`）**：
   - 在全部合法生产历史（包含 `1b90966bba` 的 `fall_ominous` 与 `3a176966` 的 `corruption_ending`，以及 Priority 4A 规范迁移结果）中，**从不同时将 `flag_v12_ending_corruption` 与 `flag_v12_ending_fall_ominous` 成对留在活跃状态**（Priority 4A 迁移即会保留前者并清理后者）。
   - 因此，二者同时出现属于**互相冲突的跨代坏结局标记组合**，**绝不得归类为“普通孤立冗余 `flag`”**。
3. **`P1_World === true && HasDualBadFlags === true` 强制隔离**：
   - **必须直接进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）**。
   - **严禁**仅凭 11 项真结局世界实证与 `flag_v12_ending_shatter_origin` 完整就静默删除这两枚冲突的坏结局 `flag`。
4. **对 `!P1_World` 与 Priority 2 / 4A / 4B 的边界保护**：
   - 不改变 Priority 2（合法 `badEndingEvidence`）、Priority 4A（合法 `fall_ominous` 迁移）与 Priority 4B（合法 `3A3-2-R1` 迁移）的既有规则：
     - 当 `P1_World === false` 且 **无** 有效 `badEndingEvidence` 时：因 `flag_v12_ending_corruption` 阻断 Priority 4A（`has4AConflictMarker === true`）且 `flag_v12_ending_fall_ominous` 阻断 Priority 4B（`H3_noConflict === false`），`HasDualBadFlags` 直接由 **Step 5C 捕获进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（`T-R10-04`）。
     - 当 `P1_World === false` 且 **存在** 有效 `badEndingEvidence`（无 `shatter_origin`/`seal_darkness` 冲突时）：Priority 2 仍遵循既有认证逻辑收敛规范 `'corruption_ending'` 并保持全局只读。
5. **不改变 R9 已冻结常规/兼容边界**：
   - R9 冻结的 `seal_darkness`（第 4 节）、`shatter_origin`（第 2–3 节）及 `R1-B-05`（`endingHistory = []` 剥离归 `'none'`）全部原样保留。

### 2.3 双坏 `flag` 完整真值表（共 16 组完备覆盖）

*(假设均通过 Step 0 时间、合法 `endingHistory` 结构检查，且无坏结局核心字段 `endingReached` / 坏历史覆写)*

| `P1_World` | `HasCorruptionFlag` | `HasFallOminousFlag` | `badEndingEvidence` | `HasDualBadFlags` | 命中判定步骤 | 唯一裁决结果 |
| :---: | :---: | :---: | --- | :---: | --- | --- |
| `true` | `false` | `false` | `undefined` | `false` | `Step 1F (Admit_P1)` | **`'shatter_origin'`**（含合法 `seal_darkness` 前置升级，`T-R10-06`） |
| `true` | `true` | `false` | `undefined` | `false` | `Step 1F (Admit_P1)` | **`'shatter_origin'`**，剥离单个孤立 `flag_v12_ending_corruption`（`T-R10-01`） |
| `true` | `false` | `true` | `undefined` | `false` | `Step 1F (Admit_P1)` | **`'shatter_origin'`**，剥离单个孤立 `flag_v12_ending_fall_ominous`（`T-R10-02`） |
| `true` | `true` | `true` | `undefined` | **`true`** | **`Step 1D_Dual`** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（禁止静默清理双坏 flag，`T-R10-03`） |
| `true` | `false` | `false` | **存在（有效或残损）** | `false` | `Step 1A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（双强实证冲突 / 证据损坏） |
| `true` | `true` | `false` | **存在（有效或残损）** | `false` | `Step 1A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `true` | `false` | `true` | **存在（有效或残损）** | `false` | `Step 1A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `true` | `true` | `true` | **存在（有效或残损）** | **`true`** | **`Step 1A` / `Step 1D_Dual`** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（`T-R10-05`） |
| `false` | `false` | `false` | `undefined` | `false` | `Step 6` / `Step 7` | 若合法 `'seal_darkness'` → **`'seal_darkness'`**；否则 **`'none'`**（含 `R1-B-05`） |
| `false` | `true` | `false` | `undefined` | `false` | `Step 4` / `Step 5` / `Step 6B` | 若完整 4B → `'corruption_ending'`；无历史核心孤立 single flag → 剥离归 `'none'`；有冲突则隔离 |
| `false` | `false` | `true` | `undefined` | `false` | `Step 3` / `Step 5` / `Step 6B` | 若完整 4A → `'corruption_ending'`；无历史核心孤立 single flag → 剥离归 `'none'`；有冲突则隔离 |
| `false` | `true` | `true` | `undefined` | **`true`** | **`Step 5C` (`HasDualBadFlags`)** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（`T-R10-04`） |
| `false` | `false` | `false` | **有效** | `false` | `Step 2B` | 种类与历史一致时 **`'corruption_ending'`**（Priority 2）；若证据无效/历史冲突则隔离 |
| `false` | `true` | `false` | **有效** | `false` | `Step 2B` | 种类与历史一致时 **`'corruption_ending'`**（Priority 2） |
| `false` | `false` | `true` | **有效** | `false` | `Step 2B` | 若证据有效且无冲突，Priority 2 维持 `'corruption_ending'` 并清理遗留旧 flag（`Step 2A` 若残损则隔离） |
| `false` | `true` | `true` | **有效** | **`true`** | `Step 2B`（无 11 项实证且证据自身合法） | 保持既有 Priority 2 认证坏结局 `'corruption_ending'` 并收敛唯一规范 `flag`（不改变 P2 既有规则） |

---

## 3. `R10-FIX-02`：更新后的 Priority 1 准入公式

在 [`Stage-XII-BATCH3-3A4-DESIGN-01-R9.md` §2.2](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R9.md#L35-L48) 原 `Admit_P1` 公式基础上，新增否定项 **`!HasDualBadFlags`**，完整定义如下：

令：
- `P1_World` $= \text{shatterWorld11Complete} \land \text{hasShatterFlag}$
- `HasCorruptionFlag` $= \text{plotFlags.includes}('\text{flag\_v12\_ending\_corruption}')$
- `HasFallOminousFlag` $= \text{plotFlags.includes}('\text{flag\_v12\_ending\_fall\_ominous}')$
- `HasDualBadFlags` $= \text{HasCorruptionFlag} \land \text{HasFallOminousFlag}$
- `HasAnyBadEvidence` $= (\text{rawV12.badEndingEvidence} \neq \text{null} \land \text{rawV12.badEndingEvidence} \neq \text{undefined})$
- `HasBadHistory` $= \text{Array.isArray}(\text{rawEndingHistory}) \land (\text{rawEndingHistory.includes}('\text{corruption\_ending}') \lor \text{rawEndingHistory.includes}('\text{fall\_ominous}'))$
- `HasBadCoreReached` $= (\text{rawEndingReached} === '\text{corruption\_ending}' \lor \text{rawEndingReached} === '\text{fall\_ominous}')$
- `IsNoneVsSealHistory` $= (\text{rawEndingReached} === '\text{none}' \land \text{isExactArray}(\text{rawEndingHistory}, ['\text{seal\_darkness}']))$
- `IsSealVsShatterHistoryOnly` $= (\text{rawEndingReached} === '\text{seal\_darkness}' \land \text{isExactArray}(\text{rawEndingHistory}, ['\text{shatter\_origin}']))$
- `HasMalformedHistory` $= (\text{Step 0 结构/专属枚举检查不通过})$

**更新后的 Priority 1（`shatter_origin`）唯一充要准入公式：**

$$\text{Admit}_{P1} \iff P1_{\text{World}} \land \neg\text{HasMalformedHistory} \land \neg\text{HasAnyBadEvidence} \land \neg\text{HasBadHistory} \land \neg\text{HasBadCoreReached} \land \neg\text{HasDualBadFlags} \land \neg\text{IsNoneVsSealHistory} \land \neg\text{IsSealVsShatterHistoryOnly} \land \text{SealConsistentUnderP1}$$

**三类对象边界的明确对比：**
1. **单个孤立坏结局 `flag`**：`HasDualBadFlags === false`（且仅 `HasCorruptionFlag` 或仅 `HasFallOminousFlag`）→ 在其余条件均满足时 **`Admit_P1 === true`**，Priority 1 胜出并剥离该单 flag。
2. **双坏结局 `flag`**：`HasDualBadFlags === true` → **`Admit_P1 === false`**，直接进入 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（无论 11 项完整与否在无有效证据时一律隔离）。
3. **坏结局核心字段或结构化历史**：`HasAnyBadEvidence`、`HasBadHistory`、`HasBadCoreReached` → 继续完全遵循 R9 原有证据判定链（`R9-FIX-01`）。

---

## 4. 更新后的 Mermaid 判定树（增量集成 `HasDualBadFlags` 门禁）

```mermaid
flowchart TD
    START["Step 0: 输入 (rawV12, rawPlotFlags, saveId, hasExternalEvidence, now)"] --> CHK_NOW{"isValidNowTimestamp(now) 且 saveId 非空?"}
    CHK_NOW -- "否" --> ISO["EVIDENCE_CONFLICT_OR_UNVERIFIABLE<br/>(全局只读隔离 · 绝不覆盖核心字段 · 绝不洗白)"]
    CHK_NOW -- "是" --> EV_CHK["若 rawV12.badEndingEvidence != null<br/>evCheck = validateV12BadEndingEvidence(...)"]
    EV_CHK --> S0_HIST{"Step 0: rawEndingHistory 结构与专属枚举检验<br/>1) 非数组 / 未知 / 'none' / 重复 / 倒序 / 互斥混杂?<br/>2) 为 ['fall_ominous','corruption_ending'] 却无有效 legacy_fall_ominous_migrated?"}
    S0_HIST -- "是" --> ISO

    S0_HIST -- "否" --> S1_WORLD{"Step 1: P1_World 成立?<br/>(shatterWorld11Complete && hasShatterFlag)"}

    S1_WORLD -- "是" --> S1A{"Step 1A: evCheck.present === true?<br/>(有效或残损 badEndingEvidence 并存)"}
    S1A -- "是 (含 T-R10-05)" --> ISO
    S1A -- "否" --> S1B{"Step 1B: rawEndingHistory 含<br/>'corruption_ending' 或 'fall_ominous'?"}
    S1B -- "是" --> ISO
    S1B -- "否" --> S1C{"Step 1C (R9-FIX-01): HasBadCoreReached?<br/>rawEndingReached === 'corruption_ending' 或 'fall_ominous'"}
    S1C -- "是 (绝不覆盖! 下交 P2/4A/5A)" --> S2_EV
    S1C -- "否" --> S1D_DUAL{"Step 1D_Dual (R10-FIX-01/02):<br/>HasDualBadFlags?<br/>(HasCorruptionFlag && HasFallOminousFlag)"}
    S1D_DUAL -- "是 (含 T-R10-03)" --> ISO
    S1D_DUAL -- "否" --> S1E{"Step 1E (R9-FIX-02):<br/>• rawEndingReached==='none' && history===['seal_darkness']?<br/>• rawEndingReached==='seal_darkness' && history===['shatter_origin']?<br/>• rawEndingReached==='seal_darkness' && history=[]/undefined && !hasSealFlag?"}
    S1E -- "是" --> ISO
    S1E -- "否" --> WIN_P1["Step 1F【Priority 1 胜出: 'shatter_origin'】<br/>endingLocked=true, copperCoffin=true<br/>允许剥离单个孤立坏flag (T-R10-01 / T-R10-02 / T-R10-06)"]

    S1_WORLD -- "否" --> S2_EV{"Step 2: evCheck.present === true?"}
    S2_EV -- "是" --> S2A{"Step 2A: evCheck.valid === true?"}
    S2A -- "否" --> ISO
    S2A -- "是" --> S2B{"Step 2B: 证据与历史跨字段一致?<br/>• rawEndingHistory 含 'shatter_origin'?<br/>• rawEndingReached === 'seal_darkness'?<br/>• rawEndingHistory === ['seal_darkness']?<br/>• kind 与 history ('fall_ominous' vs 'seal_darkness') 冲突?"}
    S2B -- "是" --> ISO
    S2B -- "否" --> WIN_P2["【Priority 2 胜出: 'corruption_ending'】<br/>幂等保留既有 badEndingEvidence, 全局只读=true"]

    S2_EV -- "否 (无 badEndingEvidence)" --> S3_4A{"Step 3 (Priority 4A): enteredAt > 0 && !has4AConflictMarker 且<br/>(4A-Dual: M1 && M2) 或 (4A-Corroborated: M1/M2单真 && (S_hist || S_backup))?"}
    S3_4A -- "是" --> WIN_4A["【Priority 4A 胜出: 'corruption_ending'】<br/>kind='legacy_fall_ominous_migrated', triggerEnding='corruption_ending'<br/>endingHistory=['fall_ominous','corruption_ending']"]

    S3_4A -- "否" --> S4_4B{"Step 4 (Priority 4B): A(>=95) && count(B,C,D)>=3<br/>&& H2 && H3_template && H3_noConflict && settleTs>=enteredAt?"}
    S4_4B -- "是" --> WIN_4B["【Priority 4B 胜出: 'corruption_ending'】<br/>historicalCorruptionAtMigration = sanitizedCorruption (非95)"]

    S4_4B -- "否" --> S5A{"Step 5A (坏结局核心/历史门禁):<br/>• rawEndingReached 为 'corruption_ending' 或 'fall_ominous'?<br/>• rawEndingHistory 含 'corruption_ending' 或 'fall_ominous'?"}
    S5A -- "是" --> ISO

    S5A -- "否" --> S5B{"Step 5B (R9-FIX-03: shatter_origin 门禁):<br/>• Array.isArray(rawEndingHistory) && rawEndingHistory.includes('shatter_origin')?<br/>• rawEndingReached==='shatter_origin' && (非空history || 坏flag || hasSealFlag)?"}
    S5B -- "是" --> ISO

    S5B -- "否" --> S5C{"Step 5C (R9-FIX-02 + R10-FIX-01 门禁):<br/>• HasDualBadFlags (双坏flag冲突, 含 T-R10-04)?<br/>• history===['seal_darkness'] && rawEndingReached!=='seal_darkness'?<br/>• rawEndingReached==='seal_darkness' && ((history为[]/undefined && !hasSealFlag) || 坏/真flag || locked)?<br/>• rawEndingReached==='none' && (互冲多flag || locked)?"}
    S5C -- "是" --> ISO

    S5C -- "否" --> S6{"Step 6 (Priority 5): 仅存在纯净孤立单冗余?<br/>• 6A: R1-B-05 (reached='shatter_origin', history=[]/undefined, 无冲突flag)<br/>• 6B: reached='none', history=[]/undefined, !locked, 仅单个孤立flag"}
    S6 -- "是" --> CLEAN_NONE["Fail-Closed 剥离单个孤立伪造标记 → 'none'<br/>(endingLocked=false, copperCoffin=false)"]
    S6 -- "否" --> S7{"Step 7 (Priority 6): rawEndingReached === 'seal_darkness'?"}
    S7 -- "是" --> WIN_SEAL["合法保留: 'seal_darkness'<br/>endingHistory=['seal_darkness'], endingLocked=false (可游玩)"]
    S7 -- "否" --> WIN_NONE["合法基准: 'none'<br/>endingHistory=[], endingLocked=false (可游玩)"]
```

---

## 5. `R10-FIX-03`：新增规划测试矩阵（`T-R10-01` ~ `T-R10-06`，未实施未执行）

> 以下全部用例均属后续 **`3A4-1` 阶段待编码实施的规划测试**，本阶段**未编写或修改任何测试文件，也未运行任何测试**。

| 用例 ID | 输入条件摘要（均设合法确定性 `now = 1_750_000_000_000`） | 判定树路径 | 预期裁决结果与断言 |
| --- | --- | --- | --- |
| **`T-R10-01`** | `P1_World = true`，`endingReached='shatter_origin'`（或 `'none'`/`'seal_darkness'` 带前置），**仅含 `flag_v12_ending_corruption`**（`HasFallOminousFlag = false`），无坏结局核心字段/历史/`badEndingEvidence` | `Step 0..1C(过)` → `Step 1D_Dual(否)` → `Step 1E(否)` → **`Step 1F`** | **`'shatter_origin'` 胜出**，自动剥离孤立 `flag_v12_ending_corruption`（`endingLocked=true, copperCoffin=true`）。 |
| **`T-R10-02`** | `P1_World = true`，`endingReached='shatter_origin'`（或 `'none'`/`'seal_darkness'` 带前置），**仅含 `flag_v12_ending_fall_ominous`**（`HasCorruptionFlag = false`），无坏结局核心字段/历史/`badEndingEvidence` | `Step 0..1C(过)` → `Step 1D_Dual(否)` → `Step 1E(否)` → **`Step 1F`** | **`'shatter_origin'` 胜出**，自动剥离孤立 `flag_v12_ending_fall_ominous`（`endingLocked=true, copperCoffin=true`）。 |
| **`T-R10-03`** | `P1_World = true`，**`flag_v12_ending_corruption` 与 `flag_v12_ending_fall_ominous` 同时存在**（`HasDualBadFlags = true`），无 `badEndingEvidence` | `Step 0..1C(过)` → **`Step 1D_Dual(是)`** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离；严禁因 11 项完整就静默剥离双坏 flag）。 |
| **`T-R10-04`** | `P1_World = false`（11 项不完整），**`flag_v12_ending_corruption` 与 `flag_v12_ending_fall_ominous` 同时存在**（`HasDualBadFlags = true`），无 `badEndingEvidence` | `Step 0..4(未过)` → `Step 5A/5B(否)` → **`Step 5C(是)`** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离；不得降为普通孤立清洗回 `'none'`）。 |
| **`T-R10-05`** | `P1_World = true`，**两个坏 flag 同时存在** + **有效 `badEndingEvidence`** | `Step 0(过)` → **`Step 1A(是)`** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离）。 |
| **`T-R10-06`** | `P1_World = true`，仅合法 `seal_darkness` 前置标记（`endingReached='seal_darkness'`, `endingHistory=['seal_darkness']`, `flag_v12_ending_seal_darkness=true`），**无坏 flag** | `Step 0..1E(过)` → **`Step 1F`** | **`'shatter_origin'` 胜出**（`endingHistory=['seal_darkness','shatter_origin'], copperCoffin=true`）。 |

---

## 6. R1–R9 规则及历史基线测试兼容性核验

| 检查对象 | 核验结论 | 说明 |
| --- | --- | --- |
| **R9（`R9-FIX-01` ~ `R9-FIX-03`）** | **100% 全部保留** | R10 仅在 R9 `Admit_P1` 与 Step 5C 增补 `!HasDualBadFlags` / `HasDualBadFlags` 拦截，R9 全部三条修订未作任何改动或削弱。 |
| **Priority 2 / 4A / 4B 合法迁移** | **100% 不受影响** | 合法 Priority 2（有效证据）、Priority 4A（`1b90966bba` 双标记及交叉证）、Priority 4B（`3A3-2-R1`）规则原样保留，未增加额外阻止条件。 |
| **合法 `seal_darkness` & `R1-B-05`** | **100% 不受影响** | 合法 `seal_darkness`（无坏 flag）在 `!P1_World` 下走 Step 7 正常可游玩，在 `P1_World` 下走 Step 1F 正常升级（`T-R10-06`）；`R1-B-05`（无坏 flag、`endingHistory=[]`）仍走 Step 6A 剥离归 `'none'`。 |
| **`R1-B-01` & `R1-B-03`** | **100% 兼容** | `R1-B-01`（单 `flag_v12_ending_corruption`）继续走 Step 1F 胜出（同 `T-R10-01`）；`R1-B-03`（按 D03 同步后）不受双坏 flag 影响。 |
| **`R1-B-07..12`（[`stage_xii_batch3_3a3_2_r1.test.ts:749-752`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2_r1.test.ts#L749-L752)）** | **需在 `3A4-1` 同步拆分夹具（兼容性说明）** | 核查固定源码基线发现：原 `R1-B-07..12`（L750–751）在同一对象上同时注入了 `flag_v12_ending_corruption` 与 `flag_v12_ending_fall_ominous`。按本 R10 冻结裁决（`R10-FIX-01` 第 2–4 条），双坏 flag 同现必进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`；因此后续 `3A4-1` 实施时，须将 `R1-B-07..12` 同步拆分为分别注入单枚孤立坏 flag（对应 `T-R10-01`、`T-R10-02`）以验证真结局抗单冗余 flag 往返保存，并将双坏 flag 场景作为 `T-R10-03` 断言隔离态，绝不破坏 `R10-FIX-01`。 |
| **R1–R8 其余冻结规则（D01–D04、R6/R7 时钟与非伪造 `95`）** | **100% 兼容** | 未改动 `REALMS.length === 30`、R29 13 阶、D01/D02/D04、`options: { now }` 合法 TS 签名、`advanceGame` 单次 `now` 及 R6 不伪造 `95` 原则。 |

---

## 7. 只读声明与 Git 差异统计说明

1. **严格只读声明**：本次修订**仅新增**设计补充文档 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R10.md`；**未修改**任何 `src/**` 生产源码、任何测试源码、配置文件、依赖、存档、CSV 或前序 `DESIGN-01` / `R1`–`R9` 报告。
2. **未实施未运行声明**：未进入 `3A4-1` 源码实施，未合并 `main`，未改变 `origin/main`；第 5 节 `T-R10-01` ~ `T-R10-06` 均为后续阶段规划用例，尚未编写与运行。
3. **Git 交付基线与差异范围**：
   - 分支：`test/xii-batch3-3a4-design-01`
   - 固定父提交（R9）：`89d1d6f11afac1e7791f951040f7d5ed3e29c0bb`
   - 固定源码基线：`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
   - 相对父提交差异统计：`1 file changed`（仅新增 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R10.md`，准确行数与新提交 SHA 在提交推送输出中实测报告）。
4. 推送至 `test/xii-batch3-3a4-design-01` 后即刻停止，**不自行宣布 R10 PASS**，等待 GPT 独立 GitHub 复审。
