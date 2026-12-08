# Stage XII-BATCH3-3A4-DESIGN-01-R6｜第六次独立审核问题修订报告

> 文档性质：**只读源码核查与设计修订报告**（不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序设计/审计报告）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 父提交（R5）：`f69c919eea571a8538a1c5b465bd15344116f5fd`
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`（40 位完整 SHA；详见第 8 节纠偏说明）
> 历史参照基线：`test/volume-12-map-01 @ 1b90966bba0d437da8e809c1d12a69077bf712b7`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`

---

## 1. R5 审核结论与本次修订总览

GPT 对 `Stage-XII-BATCH3-3A4-DESIGN-01-R5.md`（提交 `f69c919eea571a8538a1c5b465bd15344116f5fd`）的独立复审结论为：

`FAIL｜P0=0，P1=1，P2=3，P3=0`

本次 R6 对齐以下全部问题并逐条给出无歧义、可直接用于 `3A4-1` 实施的设计契约：

| 问题编号 | 严重级别 | 审核指向 | R6 修订章节 | 核心修复结论 |
| --- | --- | --- | --- | --- |
| `R6-FIX-01` | P1 | R5 §3.3 Priority 4B 在字段 `A`（`v12Corruption >= 95`）损坏时自动写入 `historicalCorruptionAtMigration: 95` | 第 2 节 | **严禁伪造 `95` 或使用事后当前值冒充原始触发侵蚀值**；明确区分「已验证坏结局历史 / 原始触发侵蚀值可恢复 / 原始触发侵蚀值不可恢复」；当 `A` 损坏且无同源可信历史侵蚀数值记录（如未损坏备份）时，**禁止自愈**，统一转入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）；仅当 `A >= 95 && H2 && H3` 成立且 `{B, C, D}` 至多 1 项损坏，或可通过同 `saveId` 未损坏备份恢复真实 `>= 95` 实测值时才允许收敛为 `corruption_ending`。 |
| `R6-FIX-02` (3.1) | P2 | Priority 4A 仍把 `(hasValidHighCorr && hasRealV12SettleTs)` 视为单字段自愈佐证 | 第 3.1 节 | 移除普通结算时间戳 `v12CorruptionLastSettledAt >= enteredAt` 作为 `fall_ominous` 单字段自愈前因；明确它只证明“发生过任意时刻结算”，绝不证明“达到 `>= 95` 触发阈值”；重定 Priority 4A 仅接受真正独立多源佐证。 |
| `R6-FIX-02` (3.2) | P2 | `hasConflictEndingField` 对 `endingHistory` 内部及跨字段冲突覆盖不完整 | 第 3.2 节 | 给出 `endingHistory` 合法枚举全集与完整冲突矩阵：覆盖 `fall_ominous` 混入真/常规结局、真坏混杂、`endingReached`/`plotFlags` 与 `endingHistory` 矛盾、孤立矛盾 `endingHistory` 等情形；保留 Priority 1 合法 11 条件 `shatter_origin` 优先权与合法 `seal_darkness`，其余冲突一律进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（不洗白、不自动升级）。 |
| `R6-FIX-03` | P2 | 27 个核心函数链 `now: number` 签名、间接 `Date.now()` 残留与历史测试同步基线 | 第 5 节 | 对照 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 逐一核实全部 27 个函数与下游调用点（`parsePlainSaveJsonDetailed` 内部 `createInitialGameState`、`saveSystem.ts` L901/2062/2246/2278/3175、`volume12System.ts` L1793/3449、`engine.ts` L232、`offlineSystem.ts` L967/1077/1167、`modSaveMigration.ts`、`characterAppearanceSystem.ts`、`leaderboardSystem.ts`、`cdkAndDiagnosticsSystem.ts`、`App.tsx`、`ProgressionViews.tsx` 等），明确 `now: number` 强传递链、非时序纯工具函数边界及 56 个需同步测试文件清单。 |
| 基线 SHA 笔误 | — | R5 中固定源码基线 SHA 写成 39 位 `3a176966bff04eaffcbbc0aebf3c9d947c6d66e`（漏字符 `2`） | 第 8 节 | 通过 `git rev-parse origin/test/xii-batch3-3a3-2-r1` 核实真实 40 位 SHA 为 **`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`**，R6 全文统一使用 40 位精确 SHA。 |

---

## 2. R6-FIX-01（P1）：禁止 Priority 4B 伪造历史侵蚀值

### 2.1 R5 缺陷根因

在 R5 §3.3 中，Priority 4B 对旧版 `3A3-2-R1` 无 `badEndingEvidence` 存档采用 4 项核心证据 `{A, B, C, D}` 至少满足 3 项的规则：

- `A`: `rawWasFinite && sanitizedCorruption >= 95`
- `B`: `rawEndingLocked === true`
- `C`: `rawEndingReached === 'corruption_ending'`
- `D`: `plotFlags.flag_v12_ending_corruption === true`

同时要求 `H2`（`v12CorruptionLastSettledAt >= enteredAt`）与 `H3`（无结局互斥冲突）。当 `{B, C, D}` 全真、仅 `A` 损坏（例如 `v12Corruption` 被改为 `0`、`NaN` 或 `< 95`）时，R5 输出模型构造：

```ts
historicalCorruptionAtMigration: coreA ? sanitizedCorruption : 95
```

该设计存在两项实质漏洞：
1. **伪造不可证实的历史实测值**：若 `A` 已损坏为 `0` 或非有限数，系统无从证明旧版触发坏结局时的真实侵蚀值恰好是 `95`（也可能是 `96.4`、`100` 等，甚至是 `{B, C, D}` 在没有达到 `95` 时因缺陷/篡改而被错误写入）。把阈值常数 `95` 当作实测值写入 `badEndingEvidence.historicalCorruptionAtMigration`，会导致迁移凭证与事实不符。
2. **模糊“历史可信”与“数值可恢复”边界**：即使 `B && C && D && H2 && H3` 能证明历史上存在坏结局记录，它也无法凭空还原“原始触发侵蚀值”。若伪造 `95` 放行自愈，就相当于跳过 `A` 校验；而若改用当前 `v12Corruption`（例如已变成 `0` 或事后修改值）更会破坏数值语义与单向不变式。

### 2.2 必须严格区分的三种语义状态

当系统检测到历史坏结局迹象（如满足 Priority 4B 前提或缺失现代 `badEndingEvidence`）但遇到 `A` 状态差异时，设计上必须严格区分以下三种互不混淆的状态：

| 状态分类 | 语义定义 | 是否允许自动迁移成 `corruption_ending` | 允许写入的侵蚀值来源 |
| --- | --- | --- | --- |
| **1. 已验证坏结局历史 (`verifiedHistoricalBadEnding`)** | 通过交叉证据可确认存档确实处于坏结局历史语境（例如 Priority 4B 中 `B && C && D && H2 && H3` 成立，或 Priority 4A 双重 `fall_ominous` 证据成立），但这**只代表结局身份/锁历史可信，不自动等价于“知道触发瞬间侵蚀值”**。 | 仅在同时满足下方“可恢复”或属于 Priority 4A 多源历史规则时才可收敛；否则进入只读隔离。 | 不单独决定侵蚀数值。 |
| **2. 原始触发侵蚀值可恢复 (`recoverableOriginalTriggerCorruption`)** | 虽未携带完整的现代 `online_or_real_settlement` 实时证据，但存在可验证的历史实测侵蚀值来源（`N1` 或 `N2` 或 `N3`）。 | **允许**迁移/收敛为已认证 `corruption_ending`，写入真实恢复得到的历史侵蚀值。 | 严格限定为真实观测源（见下 §2.3）。 |
| **3. 原始触发侵蚀值不可恢复 (`unrecoverableOriginalTriggerCorruption`)** | 仅见坏结局痕迹（如 `B && C && D && H2 && H3`），但 `A` 已损坏（缺失 / 非有限数 / `< 95`）且不存在任何同源独立历史侵蚀值记录（`N1`/`N2`/`N3` 皆无）。 | **严格禁止自动自愈**；不得写入 `95`、不得写入当前损坏值、不得洗白为 `'none'`。 | 无合法来源；转入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 全局只读隔离态。 |

### 2.3 允许恢复历史侵蚀值的真实来源（`N1` / `N2` / `N3`）与绝对禁令

1. **`N1`（当前存档自身完好的历史高位侵蚀值）**：当前待迁移存档的原始字段 `rawV12Corruption` 为有限数字且 `sanitizeV12CorruptionValue(rawV12Corruption) >= 95`（即 `A === true`）。在 `3A3-2-R1` 中 `v12Corruption` 于坏结局锁定后不再继续上涨（`resolveVolume12Ending` 在 Ch7 且 `>= 95` 触发即锁死），因此当 `A && H2 && H3` 成立且 `{B, C, D}` 至多 1 项损坏时，该值就是迁移时真实保存的原始高侵蚀值，记为 `historicalCorruptionAtMigration: sanitizedCorruption`（区间 `[95, 100]`），并在 `kind: 'legacy_3a3_2_r1_migrated'` 中明确区分其与现代 `online_or_real_settlement` 实时捕获的不同 provenance。
2. **`N2`（同 `saveId` 未损坏备份 / 事务快照中的独立实测值）**：当主档 `A` 损坏，但同一槽位的 `backup` / `preRecovery` / `resetBackupArchive` 中存在通过解密与结构校验、与当前主档同 `saveId`、且本身未冲突的同源副本（保有有效 `badEndingEvidence` 或满足 `A >= 95 && B && C && D && H2 && H3`）时，**允许且仅允许通过同源备份恢复流程**提取该副本中的真实数值作为 `historicalCorruptionAtMigration`（或直接采用副本的完整 `badEndingEvidence`）。
3. **`N3`（已持久化且校验通过的 `badEndingEvidence`）**：归属 Priority 2 / Priority 3 直接校验分支，使用其自身记录的 `corruptionAtTrigger` / `historicalCorruptionAtMigration`。

**绝对禁令（R6-FIX-01 刚性要求）：**
- 禁止在任何迁移、自愈或规范化路径中写死 `95`（默认阈值 `95`、保底值 `95`、或任意推断常量）作为 `historicalCorruptionAtMigration` 或 `corruptionAtTrigger`。
- 禁止将迁移时的当前损坏值（例如被篡改为 `0`、`50`、`94.9` 或 `NaN` 后再算术抬升的值）冒充原始触发侵蚀值。
- 禁止新增“不需要任何数值字段即可自动转正为 `corruption_ending`”的弱证据类型。对于无法恢复原始触发侵蚀值的 `A` 损坏档案，系统维持现有 `Volume12BadEndingEvidence` 强数值契约（要求有限且在 `[95, 100]` 内的实测值），通过**进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 全局只读隔离态**来兼顾“不放行未证实自愈”与“不放过可疑坏结局洗白回正常游玩的存档”。

> 用户交互说明：进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 后，存档保持全局只读隔离（禁止任何 V1–V12 进度推进与写回覆盖）；若用户同槽位仍存在未损坏备份，可在槽位恢复面板按既有 `recoverSaveSlotFromBackup` 流程显式从 `N2` 同源备份恢复真实坏结局（或确认历史损坏后启动受保护的 `abandon_corrupted` 重开事务）。

### 2.4 修订后的 Priority 4B 完整判别公式与自愈边界

在 Priority 1（合法 `shatter_origin`）、Priority 2/3（已有 `badEndingEvidence` 验证/冲突）及 Priority 4A（`fall_ominous` 迁移）均未命中后，进入 Priority 4B（旧版 `3A3-2-R1` 坏结局历史迁移，前提：目标规范态无 `badEndingEvidence` 字段或该字段为空）：

定义 4 项核心特征与 2 项结构底线：
- `A`: `typeof rawV12Corruption === 'number' && Number.isFinite(rawV12Corruption) && sanitizeV12CorruptionValue(rawV12Corruption) >= 95`
- `B`: `rawEndingLocked === true`
- `C`: `rawEndingReached === 'corruption_ending'`
- `D`: `rawPlotFlags?.flag_v12_ending_corruption === true`
- `H2`: `isValidNowTimestamp(rawEnteredAt) && isValidNowTimestamp(rawV12CorruptionLastSettledAt) && rawV12CorruptionLastSettledAt >= rawEnteredAt`
- `H3`: `!hasConflictEndingField(rawV12, rawPlotFlags)`

**分支判定（彻底取代 R5 §3.3 的 `3 of 4` 对称公式）：**

1. **允许自动自愈迁入 `corruption_ending`（当且仅当）：**
   $$\text{4B-SelfHeal} \iff A \land ((\text{countTrue}(B, C, D) \ge 2)) \land H_2 \land H_3$$
   - 含义：**`A` 必须完好（实测 `>= 95`）**，`{B, C, D}` 最多允许损坏 1 项（即 4 项总计最多损坏 1 项且损坏项不能是 `A`），同时 `H2 && H3` 必须成立。
   - 生成的持久化凭证中：
     - `historicalCorruptionAtMigration: sanitizeV12CorruptionValue(rawV12Corruption)`（100% 取自完好的真实 `A`，绝不硬编码 `95`）。
     - `corroborationCount`: `1 + countTrue(B, C, D)`（3 或 4）。
     - `recoveredMarkers`: 明确记录 `[ 'v12Corruption>=95', ...(B?['endingLocked']:[]), ...(C?['endingReached']:[]), ...(D?['flag_v12_ending_corruption']:[]) ]`。
2. **`A` 损坏但有坏结局迹象（不可恢复原始侵蚀值）：**
   $$\text{4B-A-Damaged} \iff \neg A \land (B \lor C \lor D)$$
   - 若同时存在同 `saveId` 未损坏备份可提供 `N2` 真实数值，**不在 `parsePlainSaveJsonDetailed` 内越权造数**，而是由读档侧报告损坏/差异后允许经 `recoverSaveSlotFromBackup` 从 `N2` 恢复（或在仅检测加载路径时返回冲突隔离，防止静默自愈篡改原数值）。
   - 若无 `N2` 可恢复（尤其是常见篡改：`B && C && D && H2 && H3` 全在但攻击者/坏块把 `v12Corruption` 改成了 `0` 或 `< 95` 或 `NaN`）：**严格禁止自愈，不得写 `95`，必须返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）**。
3. **2 项及以上损坏（不含合法全空白/正常存档）：**
   - 当存在孤立坏结局残留字段（如仅有 `flag_v12_ending_corruption: true` 且 `endingReached === 'none'`、`endingHistory === []`、`endingLocked !== true`、无 `A`）或 `A` 与其他单个标记互相矛盾：按第 3.2 节冲突表分别处理（单点无冲突孤立伪造 `flag` 按 R5 Fail-Closed 剥离回 `'none'`；凡涉及 `endingLocked: true`、`endingReached: 'corruption_ending'` 或矛盾 `endingHistory` 而证据不足以自愈的，一律进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`）。

### 2.5 `Volume12BadEndingEvidence` 全字段与运行时反制边界（含负向测试契约）

为确保运行时绝不接受伪造或缺失来源的 `badEndingEvidence`（覆盖 Priority 2 / 3 / 4A / 4B）：

```ts
export interface Volume12BadEndingEvidence {
  kind: 'online_or_real_settlement' | 'legacy_fall_ominous_migrated' | 'legacy_3a3_2_r1_migrated';
  schemaVersion: 1;
  saveId: string;                     // 必须严格等于 state.saveId（非空字符串）
  triggerEnding: 'corruption_ending' | 'fall_ominous';
  triggeredAt: number;                // > 0 有限整数，<= now + MAX_CLOCK_SKEW_MS(300_000)（允许合理迁移时标）
  capturedInMapId?: string;           // kind === 'online_or_real_settlement' 时必填且须为 Ch7 地图（'v12_map_7' 等，见现有 Ch7 判定）
  corruptionAtTrigger?: number;       // kind === 'online_or_real_settlement' 时必填：有限数且 95 <= v <= 100
  historicalCorruptionAtMigration?: number; // 仅迁移类型允许；对于 'legacy_3a3_2_r1_migrated' 必填且 95 <= v <= 100（实测值，禁止缺省或默认写死）
  migratedAt?: number;                // 迁移类型必填：> 0 有限整数，>= enteredAt
  corroborationCount: number;         // 整数；legacy_fall_ominous_migrated >= 2；legacy_3a3_2_r1_migrated >= 3；online >= 1
  sourceMarkers: string[];            // 非空去重字符串数组；元素不得全为同一来源，且须与 kind 对应合法来源匹配
}
```

> 注：对于 `legacy_fall_ominous_migrated`，旧版 `1b90966bba` 可能在迁移时已失去原始精确侵蚀值或保留 `>= 95` 值：若旧档带有合法有限 `v12Corruption >= 95`，可记入 `historicalCorruptionAtMigration`；若旧版 `fall_ominous` 存档本身无 `>= 95` 数值而由双原始 `fall_ominous` 凭证进入迁移，则 `historicalCorruptionAtMigration` 保持 **`undefined`（省略不写）**，**绝不为了凑字段而写入 `95`**。在运行时校验函数 `validateV12BadEndingEvidence` 中：
> - `kind === 'online_or_real_settlement'`：必须具有 `triggerEnding === 'corruption_ending'`、Ch7 `capturedInMapId`、有限且 `[95, 100]` 的 `corruptionAtTrigger`、且不得声明 `historicalCorruptionAtMigration`。
> - `kind === 'legacy_3a3_2_r1_migrated'`：必须具有 `triggerEnding === 'corruption_ending'`、`migratedAt`、`corroborationCount >= 3`、`sourceMarkers` 至少包含 `'v12Corruption>=95'` 与至少 2 项 `{endingLocked, endingReached, flag_v12_ending_corruption}`、且 `historicalCorruptionAtMigration` **必填**（有限数 `[95, 100]`），不得凭空缺失或写成无效数字。
> - `kind === 'legacy_fall_ominous_migrated'`：必须具有 `triggerEnding === 'fall_ominous'`、`migratedAt`、`corroborationCount >= 2`、`sourceMarkers` 至少包含 `'endingReached:fall_ominous'` 与 `'flag_v12_ending_fall_ominous'`（或当单标记自愈自已验证 `endingHistory` / 同源未损备份时记录对应独立源），且 `historicalCorruptionAtMigration` 若存在则须为 `[95, 100]` 有限数，若不存在则必须为 `undefined`（严禁填 `0`/`95` 假值）。
> - 所有 `kind` 均严格验证 `evidence.saveId === state.saveId`（防跨档复制粘贴证据）、字段类型、非重复 `sourceMarkers`、非负数/合法时间戳上限与 `enteredAt` 时序关系；任何负向篡改（`saveId` 不匹配、缺字段、范围越界、`sourceMarkers` 伪造重复、`corroborationCount` 与 `sourceMarkers.length` 矛盾、`historicalCorruptionAtMigration` 被改成 `< 95` 或 `NaN`）均导致 `validateV12BadEndingEvidence` 返回 `valid: false`，立即转入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。

---

## 3. R6-FIX-02（P2）：收紧 Priority 4A 佐证并补全 `endingHistory` 冲突检测

### 3.1 消除普通结算时间戳 `v12CorruptionLastSettledAt` 对 Priority 4A 的掩护

#### 3.1.1 为什么 `v12CorruptionLastSettledAt >= enteredAt` 不能充当阈值佐证

在固定源码基线 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`（`volume12System.ts` L3449）及在线/离线结算逻辑中，角色进入十二卷任一区域后**每 1 秒 tick 结算都会把 `v12CorruptionLastSettledAt` 更新为当前时间戳**（即便当时 `v12Corruption === 0` 且从未接近 `>= 95`）。
因此，`hasRealV12SettleTs`（`v12CorruptionLastSettledAt >= enteredAt`）**仅代表“曾经结算过侵蚀曝光”，绝不代表“历史上触发过 `>= 95` 坏结局”**。

如果保留 R5 的 `(hasValidHighCorr && hasRealV12SettleTs)` 作为 Priority 4A 单字段自愈佐证，攻击者或局部损坏存档只要具备当前 `v12Corruption: 95`、任意一个过往 `v12CorruptionLastSettledAt >= enteredAt` 以及单个孤立 `fall_ominous` 标记（甚至只是当前临时拉高的侵蚀值 + 正常游玩留下的结算时间戳），就会被错误判定为“满足 1 个原始标记 + 1 个独立佐证”并直接自愈成不可逆全局只读坏结局——这与 R5 要消除的“单标记配合易伪造常规字段”问题等价。

#### 3.1.2 修订后的 Priority 4A 规则（完全移除 `lastSettledAt` 辅助判定）

设两组历史 `fall_ominous` 原始主标记（对照历史基线 `1b90966bba0d437da8e809c1d12a69077bf712b7` L678–685 同时写入的双字段）：
- `M1`: `rawEndingReached === 'fall_ominous'`
- `M2`: `rawPlotFlags?.flag_v12_ending_fall_ominous === true`

设结构前提（与冲突否定前提）：
- `H_fo_base`: `isValidNowTimestamp(rawEnteredAt) && !hasConflictEndingField(rawV12, rawPlotFlags)`

设**真正独立的第三方 `fall_ominous` 佐证**（严格禁止使用 `v12Corruption >= 95 + v12CorruptionLastSettledAt`）：
- `S_backup`: 存在与当前 `state.saveId` 一致且自身通过完整性校验的同槽位备份/事务快照副本（`backup` / `preRecovery` / `resetBackupArchive`），该副本内部保有完整双标记 `M1 && M2`（或有效 `legacy_fall_ominous_migrated` 凭证）；
- `S_persisted_hist`: `Array.isArray(rawEndingHistory) && rawEndingHistory.includes('fall_ominous') && isValidNonConflictingEndingHistory(rawEndingHistory)`（注意：单独 `endingHistory` 不得自己单推迁移，它只能作为**配合剩余 1 个主标记 `M1` 或 `M2`**、且自身无任何内部/跨字段冲突时的结构历史交叉印证；一旦缺失 `M1` 和 `M2` 变成孤立 `endingHistory: ['fall_ominous']`，按第 3.2 节进入冲突校验）。

**Priority 4A 唯一合法通道：**
1. **双主标记原配通道（历史原生 `1b90966bba` 路径）：**
   $$\text{4A-Dual} \iff M_1 \land M_2 \land H_{\text{fo\_base}}$$
   无需额外第三方字段即可认证旧版 `fall_ominous`，写入 `badEndingEvidence(kind: 'legacy_fall_ominous_migrated', sourceMarkers: ['endingReached:fall_ominous', 'flag_v12_ending_fall_ominous'], corroborationCount: 2)`（若 `rawV12Corruption >= 95` 且有限，可附带实测值作为 `historicalCorruptionAtMigration`；否则省略该可选字段，严禁伪造 `95`）。
2. **单主标记损坏下的真独立交叉印证通道：**
   $$\text{4A-Corroborated} \iff ((M_1 \land \neg M_2) \lor (\neg M_1 \land M_2)) \land (S_{\text{backup}} \lor S_{\text{persisted\_hist}}) \land H_{\text{fo\_base}}$$
   - 必须有 `(M1 仅一真)` **且** `(S_backup || S_persisted_hist)` **且** 无冲突，才允许单标记自愈并迁移。
   - **明确排除项**：即使同时存在 `M1`（或 `M2`）+ `v12Corruption >= 95` + `v12CorruptionLastSettledAt >= enteredAt`，**只要既无另一个主标记，又无 `S_backup` / `S_persisted_hist`，均严禁 Priority 4A 自动迁移成坏结局**！
     - 若仅为孤立 `M2`（`flag_v12_ending_fall_ominous: true` 而 `endingReached === 'none'`、`endingHistory === []`、`endingLocked !== true`）：按 R5 Fail-Closed 策略剥离孤立 flag 并收敛回 `'none'`（不受 `v12CorruptionLastSettledAt` 干扰）。
     - 若为 `M1`（`endingReached === 'fall_ominous'` 但缺 `flag` 且缺 `S_backup`/`S_persisted_hist`）：因 `endingReached` 属核心结局字段而非仅冗余 flag，按冲突/无法验证处理，转入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（绝不洗白、也不凭 `lastSettledAt` 自愈放行）。

---

### 3.2 补全 `hasConflictEndingField` 对 `endingHistory` 的完整冲突校验

#### 3.2.1 合法 `endingHistory` 序列全集

对照 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 源码中 `resolveVolume12Ending` 与 R1–R5 结局单向演化规则，十二卷全局**唯一合法的去重有序 `endingHistory` 枚举全集**共有 7 种：

1. `[]`
2. `['seal_darkness']`
3. `['shatter_origin']`
4. `['seal_darkness', 'shatter_origin']`
5. `['corruption_ending']`
6. `['seal_darkness', 'corruption_ending']`
7. `['fall_ominous']`

任何不在上述 7 种合法序列之内的数据——例如：
- 包含未知结局字面量（如 `'unknown'`、`123`、`null`）；
- 包含重复项（如 `['seal_darkness', 'seal_darkness']`）；
- 顺序倒置（如 `['shatter_origin', 'seal_darkness']`、`['corruption_ending', 'seal_darkness']`）；
- 混入互斥结局（如 `['fall_ominous', 'seal_darkness']`、`['seal_darkness', 'fall_ominous']`、`['fall_ominous', 'shatter_origin']`、`['fall_ominous', 'corruption_ending']`、`['shatter_origin', 'corruption_ending']`、`['corruption_ending', 'shatter_origin']`）；

均属于 `endingHistory` **内部结构/互斥冲突**。

#### 3.2.2 优先权界定与扩展冲突判定函数（`hasConflictEndingField`）

首先维持明确优先级顺序：**Priority 1（`shatter_origin` 完整 11 项硬条件满足且处于第十二卷合法权威进度的真实玩家正统终局）优先评估并直接收敛**。但在 Priority 1 未胜出后（即不构成合法完整 `shatter_origin` 证明时），`hasConflictEndingField(rawV12, rawPlotFlags)` 必须完整检查以下四类冲突：

1. **Class C1：正统/真结局 vs 坏结局顶层互冲（继承 R4/R5）**
   - `rawEndingReached` 为 `'seal_darkness'` 或 `'shatter_origin'`，但同时出现任一坏结局强信号：`flag_v12_ending_corruption === true`、`flag_v12_ending_fall_ominous === true`、`badEndingEvidence` 非空、`rawEndingReached` 与 flag 跨界冲突。
   - `rawEndingReached` 为 `'corruption_ending'` 或 `'fall_ominous'`，但同时出现 `flag_v12_ending_seal_darkness === true`（注意：单有历史 `seal_darkness` 升级到 `corruption_ending` 须由合法的 `['seal_darkness', 'corruption_ending']` + 完整坏结局证据支撑；在未持有有效坏结局凭证的情况下，`fall_ominous` 与 `seal_darkness` 同存直接冲突，`shatter_origin` flag 与任何坏结局直接冲突）、或 `flag_v12_ending_shatter_origin === true`。
   - `rawEndingReached === 'none'` 且存在不可调和的互冲 flags（如同时有 `flag_v12_ending_shatter_origin` 与 `flag_v12_ending_corruption`）。

2. **Class C2：`endingHistory` 内部非法或不自洽**
   - `rawV12.endingHistory !== undefined` 时：若其不是数组，或序列化结果不属于 §3.2.1 的 7 种合法序列之一 → 判定冲突。

3. **Class C3：`endingReached` 与 `endingHistory` 跨字段不一致**
   - `endingHistory` 包含 `'shatter_origin'`，但 `rawEndingReached !== 'shatter_origin'`（真结局不可降级/回退）。
   - `endingHistory` 包含 `'corruption_ending'`，但 `rawEndingReached !== 'corruption_ending'`。
   - `endingHistory` 包含 `'fall_ominous'`，但 `rawEndingReached !== 'fall_ominous'`（仅 Priority 4A 自身允许检查 `S_persisted_hist` 是否配合另一主标记进行旧档补全；但如 `endingHistory: ['fall_ominous']` 搭配 `endingReached: 'seal_darkness'` / `'shatter_origin'` / `'corruption_ending'` 直接构成不可调和冲突）。
   - `endingHistory` 非空（如 `['seal_darkness']`、`['fall_ominous']`、`['corruption_ending']`、`['shatter_origin']`）而 `rawEndingReached === 'none'`（注意：若 `endingHistory` 仅含 `'seal_darkness'` 而 `endingReached === 'none'`、无坏结局任何字段，至少说明核心历史与主结局字段已不一致，不应放任 `'none'` 绕过异常检查；尤其当 `endingHistory` 含 `'fall_ominous'` 或 `'corruption_ending'` 而 `endingReached === 'none'` 时，**绝不允许洗白成 `'none'`**，必须直接进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`）。
   - 反向矛盾：`rawEndingReached === 'shatter_origin'` 而 `endingHistory` 为 `['seal_darkness']` 或 `['corruption_ending']` 等与已记录 `endingReached` 冲突的非兼容非空历史（注：仅对确缺失 `endingHistory` 字段的古老无历史存档允许正常初始化，但一旦 `endingHistory` 字段显式存在且记录了另一不同结局，即判冲突）。

4. **Class C4：`plotFlags` 与 `endingHistory` 跨字段不一致**
   - `endingHistory` 含有 `'shatter_origin'` 与 `flag_v12_ending_corruption` / `flag_v12_ending_fall_ominous` 并存 → 冲突。
   - `endingHistory` 含有 `'fall_ominous'` 与 `flag_v12_ending_seal_darkness` / `flag_v12_ending_shatter_origin` / `flag_v12_ending_corruption` 并存 → 冲突。
   - `endingHistory` 含有 `'corruption_ending'` 与 `flag_v12_ending_shatter_origin` / `flag_v12_ending_fall_ominous` 并存 → 冲突。
   - `endingHistory` 为 `['seal_darkness']` 而 `flag_v12_ending_corruption === true` 或 `flag_v12_ending_fall_ominous === true` → 冲突（`seal_darkness` 与孤立坏结局 flag 互冲）。

#### 3.2.3 冲突处理与合法正常/孤立 flag 边界对照表

| 场景示例（Priority 1 `shatter_origin` 未成立） | 分类判定 | 最终状态与处理动作 |
| --- | --- | --- |
| `endingReached='seal_darkness'`, `endingHistory=['seal_darkness']`, `flag_v12_ending_seal_darkness=true`, 无坏结局任何字段 | 合法已通关待破局状态 | 保持正常 `seal_darkness`（可继续游戏推进/升级 `shatter_origin`）。 |
| `endingReached='none'`, `endingHistory=[]`, `endingLocked=false`, 仅 `flag_v12_ending_corruption=true`（孤立伪造 flag，无 `badEndingEvidence`、无 `>=95`） | R5 孤立单冗余 flag 篡改 | Fail-Closed 剥离伪造的 `flag_v12_ending_corruption` 并收敛回 `'none'`（防单 flag 锁死正常档）。 |
| `endingReached='none'`, `endingHistory=['corruption_ending']` 或 `['fall_ominous']`, 无其他有效证据 | **C3 跨字段矛盾（孤立坏结局 history）** | **不洗白为 `'none'`、不自动升级为 `corruption_ending`**，直接返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离）。 |
| `endingHistory=['fall_ominous', 'seal_darkness']` 或 `['seal_darkness', 'shatter_origin', 'corruption_ending']` | **C2 内部互斥冲突** | 即使 `endingReached` 写成其中之一，一律直接返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**。 |
| `endingHistory=['seal_darkness', 'shatter_origin']` + `endingReached='corruption_ending'` 或 `flag_v12_ending_corruption=true` | **C1/C3/C4 跨字段互冲** | 一律返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**。 |
| `endingHistory=['seal_darkness', 'corruption_ending']` + `endingReached='corruption_ending'` + 完整有效 `badEndingEvidence`（`online_or_real_settlement` / `legacy_3a3_2_r1_migrated`） | 合法“先封暗后堕落”单向演化 | 若 Priority 2 `badEndingEvidence` 通过全字段与 `saveId` 验证，合法收敛为已认证 `corruption_ending`（全局只读）；`seal_darkness` 历史保留，不误判冲突。 |

---

## 4. 历史证据与信任边界汇总

汇总 R1–R6 的统一信任边界（配合 D01–D04 正式批准决策）：

1. **客户端同进程可篡改前提与防误伤底线**：浏览器单机环境无法阻止用户从外部替换更早整份未坏结局备份或利用 DevTools 修改内存，但设计必须保障**正常读取、保存、迁移、导入、离线与在线 tick 不能撤销已合法持久化的坏结局，也不能允许单字段/弱相关常规字段被伪造成不可逆只读坏结局**。
2. **认证坏结局 (`corruption_ending` / `fall_ominous`) 与冲突隔离 (`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`) 分离**：
   - 二者在运行期同样触发 **D01 全存档全局只读门禁**（V1–V12 全部进度修改停摆、禁止在线/离线奖励结算与自动覆盖保存；允许查看、导出快照、切槽、新建或受保护 `abandon_corrupted` 事务）。
   - 区别在于**不可逆证据归档语义**：只有通过 Priority 2 或 Priority 4A/4B 真实独立证据验证的存档才带有权威 `badEndingEvidence`；任何证据断裂（如 `A` 损坏且无真实历史数值备份）、时间戳未来篡改、跨档窃取 `saveId`、或 `endingHistory`/`endingReached`/`plotFlags` 相互冲突的存档，均诚实停留在 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，绝不虚构 `historicalCorruptionAtMigration: 95` 伪造“已认证坏结局”。
3. **Priority 1 权威真结局优先（`shatter_origin` 11 项硬条件）**：保持 R4/R5 中基于独立实体/章节完成度的 11 项硬条件检查，不因冗余单标记误判坏结局；但若其 `endingHistory` 本身存在互冲或不足 11 条件却混入坏结局字段，则不通过 Priority 1 并交由 C1–C4 冲突检验裁决。

---

## 5. R6-FIX-03（P2）：完整 `now: number` 调用链、隐藏 `Date.now()` 根除与测试基线

对照固定源码基线 `test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 对全部 27 个指定函数及上下游调用链完成逐行核查，结果如下。

### 5.1 27 个指定函数的 `now: number` 签名与内部 `Date.now()` 清理全表

> 设计原则：读档、解析、迁移、新建、存档、重置、导入、导出、引擎推进、离线结算与 V12 权威/侵蚀结算链路**统一采用显式必传或上游严格透传 `now: number`**；**核心引擎/存档服务内部严禁出现 `= Date.now()` 隐式回退或内部 `Date.now()` 直调**，时间源只允许在最外层 UI / 浏览器入口（如 `App.tsx`、`ProgressionViews.tsx`）读取并作为 `now` 参数注入。所有进入时间验证的函数入口必须检查 `isValidNowTimestamp(now)`（有限正整数）。

| # | 函数名 | 源码位置（`3a176966`） | 现行签名问题 | R6 目标签名（`3A4-1` 实施契约） | 内部隐藏 `Date.now()` 与漏传修正点 |
| --- | --- | --- | --- | --- | --- |
| 1 | `createInitialGameState` | `saveSystem.ts:373` | `now = Date.now()` 默认回退 | `(playerName: string = '无名少侠', now: number)` | 去掉 `= Date.now()` 默认参数；校验 `isValidNowTimestamp(now)`。 |
| 2 | `parseSaveJson` | `saveSystem.ts:3223` | 无 `now` 参数 | `(raw: string, now: number): GameState \| null` | 透传 `now` 至 `parsePlainSaveJsonDetailed(dec.plainJson, now)` 和 L3233 `parsePlainSaveJsonDetailed(trimmed, now)`。 |
| 3 | `parsePlainSaveJson` | `saveSystem.ts:3237` | 无 `now` 参数 | `(raw: string, now: number): GameState \| null` | 透传 `now` 至 `parsePlainSaveJsonDetailed(raw, now)`。 |
| 4 | `parsePlainSaveJsonDetailed` | `saveSystem.ts:601` | 无 `now` 参数；内部 4 处漏传或直调 `Date.now()` | `(raw: string, now: number): ParsedSaveDetailed \| ParsedSaveError` | ① L671 `createInitialGameState(data.playerName)` → 传 `now`；<br>② L809 `cloneVolume12State(data.volume12, evidence)` → `evidence` 附带 `now`；<br>③ L901 `rawModConfig?.installedMods?.perfect_zhetian?.lastToggledAt ?? Date.now()` → 禁止 `Date.now()`，改用 `now`（或缺失时 `null`/已验证时间戳）；<br>④ L925 `syncLeaderboardPeakCombatPower(merged)` → 传 `now`。 |
| 5 | `inspectSaveSlot` | `saveSystem.ts:1279` | `now = Date.now()` 默认回退 | `(slotId: SaveSlotId, now: number): SaveLoadInspectionResult` | 去掉 `= Date.now()`，透传 `now` 至 `inspectAndLoadSaveWithKeys(keys, now)`。 |
| 6 | `inspectAndLoadSaveWithKeys` | `saveSystem.ts:1142` | 须确认必传 `now: number` 并向 `inspectRawSavePayload` 透传 | `(keys: Readonly<SaveKeyNamespace>, now: number): SaveLoadInspectionResult` | 内部调用 `inspectRawSavePayload(raw, now)`（L940/L974 同步增补 `now: number`），禁止使用默认 `Date.now()`。 |
| 7 | `loadSaveSlot` | `saveSystem.ts:2872` | `now = Date.now()` 默认回退 | `(slotId: SaveSlotId, now: number)` | 去掉 `= Date.now()`，透传 `now` 到 `inspectAndLoadSaveWithKeys` 与 `syncSingleSlotInIndex(slotId, now)`。 |
| 8 | `listSaveSlots` | `saveSystem.ts:2842` | `now = Date.now()` 默认回退 | `(now: number): SaveSlotInspectionEntry[]` | 去掉 `= Date.now()`，透传 `now` 至 `buildReconciledIndexFromStorage(now)` 与槽位检查。 |
| 9 | `initializeSaveSlotSystem` | `saveSystem.ts:2857` | `now = Date.now()` 默认回退 | `(now: number): SaveSlotSystemInitResult` | 去掉 `= Date.now()`，透传 `now` 至 `migrateLegacySingleSaveToSlot1(now)` 与 `listSaveSlots(now)`。 |
| 10 | `migrateLegacySingleSaveToSlot1` | `saveSystem.ts:2367` | `now = Date.now()` 默认回退 | `(now: number)` | 去掉 `= Date.now()`，内部解析（`parsePlainSaveJsonDetailed` 等）与保存全部使用 `now`。 |
| 11 | `recoverSaveSlotFromBackup` | `saveSystem.ts:3016` | `now = Date.now()` 默认回退 | `(slotId: SaveSlotId, now: number)` | 去掉 `= Date.now()`，透传 `now` 至 `recoverSaveFromBackupWithKeys` 与 `syncSingleSlotInIndex`。 |
| 12 | `recoverSaveFromBackupWithKeys` | `saveSystem.ts:1283` | `now = Date.now()`；L1292/L1327 漏传 `now` | `(keys: Readonly<SaveKeyNamespace>, now: number): RecoverBackupResult` | 去掉 `= Date.now()`；L1292 `inspectSaveBackupWithKeys(keys, now)`、L1327 `inspectRawSavePayload(readback, now)` 均必传 `now`。 |
| 13 | `createNewSaveInSlot` | `saveSystem.ts:2914` | `options.now` 可选且回退 `Date.now()` | `(slotId: SaveSlotId, options: { playerName: string; now: number })` | `options.now` 改为必填 `number`，内部透传给 `createInitialGameState`、`trySaveGameWithKeys`、`syncSingleSlotInIndex`。 |
| 14 | `performProtectedSlotResetTransaction` | `saveSystem.ts:3041` | `options.now` 可选且回退 `Date.now()` | `(slotId: SaveSlotId, options: { newPlayerName: string; mode: ResetTransactionMode; now: number })` | `options.now` 改为必填 `number`，透传给 `performProtectedResetTransactionWithKeys` 与 `syncSingleSlotInIndex`。 |
| 15 | `performProtectedResetTransactionWithKeys` | `saveSystem.ts:1544` | L1577 `options.now ?? Date.now()` | `(keys: Readonly<SaveKeyNamespace>, options: { ...; now: number })` | 去掉 `?? Date.now()`，内部 `inspectAndLoadSaveWithKeys`、`createInitialGameState`、备份归档时间戳均显式使用 `options.now`。 |
| 16 | `importEncryptedSave` | `saveSystem.ts:3204` | 无 `now` 参数；L3217 漏传 | `(raw: string, now: number)` | 增加必填 `now: number`，并传给 `parsePlainSaveJsonDetailed(dec.plainJson, now)`。 |
| 17 | `importEncryptedSaveIntoSlot` | `saveSystem.ts:3071` | L3085 `importEncryptedSave(raw)` 无 `now`；L3090/L3118 `?? Date.now()` | `(slotId: SaveSlotId, raw: string, options: { confirmOverwrite?: boolean; expectedExistingSaveId?: string \| null; now: number })` | `options.now` 改为必填 `number`，透传至 `importEncryptedSave(raw, options.now)`、`inspectSaveSlot(slotId, options.now)`、`listSaveSlots(options.now)`、`trySaveGameToSlot(..., { now: options.now })`。 |
| 18 | `trySaveGameToSlot` | `saveSystem.ts:2962` | `options?.now` 可选且 L1419 `?? Date.now()` | `(slotId: SaveSlotId, state: GameState, options: { allowOverwriteAbnormal?: boolean; now: number })` | `trySaveGameToSlot` 与 `trySaveGameWithKeys`（L1419）均将 `now` 设为必填，清除 `?? Date.now()`。 |
| 19 | `guardedSaveGameToSlot` | `saveSystem.ts:2989` | `context` 未强制传 `now`；`guardedSaveGameWithKeys` L2062 调用 `trySaveGameWithKeys` 未传 `now` | `(slotId: SaveSlotId, state: GameState, context: SaveWriteGuardContext & { now: number })` | `SaveWriteGuardContext` 增加必填 `now: number`（或于签名强制传入）；`guardedSaveGameWithKeys` L2062 显式传递 `now: context.now`。 |
| 20 | `calculateAndApplyOfflineProgress` | `offlineSystem.ts:99` | 无 `now` 参数；L967、L1077、L1139、L1167 内部共 4 处直调或间接触发 `Date.now()` | `(state: GameState, elapsedSecondsRaw: number, rng: () => number = Math.random, now: number): OfflineReport \| null` | ① 入口校验 `isValidNowTimestamp(now)` 与终局全局只读门禁；<br>② L967 `now + effRespawnSec * 1000` 取代 `Date.now()`；<br>③ L1077 `const offTs = now` 取代 `Date.now()`；<br>④ L1139 `settleV12CorruptionExposure(..., { isOffline: true, now })`；<br>⑤ L1167 `lastSettledAt: now` 取代 `Date.now()`。 |
| 21 | `advanceGame` | `engine.ts:200` | 无 `now` 参数；L232 `const nowMs = Date.now()` | `(state: GameState, rawDt: number, speedMultiplier = 1, rng: () => number = Math.random, now: number): TickEvents` | 去掉 L232 `Date.now()`，改用 `now`；向 L222 `tickGame(state, step, rng, now)` 透传 `now`（若单次多步步进可保持同一事务时间戳或按确定性增量推进并封顶 `now`）。 |
| 22 | `tickGame` | `engine.ts:252` | 无 `now` 参数；L279 未向 `settleV12CorruptionExposure` 传 `now` | `(state: GameState, rawDt: number, rng: () => number = Math.random, now: number): TickEvents` | ① 入口只读终局门禁；<br>② L279 `settleV12CorruptionExposure(state, dt, state.currentMapId, { isOffline: false, now })`；<br>③ 结局判定与权威收敛逻辑透传 `now`。 |
| 23 | `settleV12CorruptionExposure` | `volume12System.ts:3417` | L3449 `options?.now ?? Date.now()` 隐式回退 | `(state: GameState, elapsedSec: number, mapId: string, options: { isOffline?: boolean; now: number })` | `options.now` 设为必填，删除 L3449 `?? Date.now()`；在达成 Ch7 `>= 95` 时将该 `now` 写入 `resolveVolume12Ending` 与 `badEndingEvidence.triggeredAt`。 |
| 24 | `cloneVolume12State` | `volume12System.ts:1586` | 无 `now` 直传保证；L1793 内含 `const now = Date.now()` | `(src: Partial<Volume12State> \| undefined, evidence: Volume12AnlanEvidenceContext & { now: number }): Volume12State` | **彻底清除 L1793 `const now = Date.now()`**：`now: number` 作为 `evidence` 必填字段从 `parsePlainSaveJsonDetailed` / `modSaveMigration` / `characterAppearanceSystem` 显式透传，内部调用 `resolveV12AuthoritativeEndingState` 与 `ensureV12BadEndingAuthorityNormalized` 均传 `evidence.now`。 |
| 25 | `resolveV12AuthoritativeEndingState` *(3A4 新增权威解析)* | 规划位于 `volume12System.ts` | 设计新增函数，须严禁默认时钟 | `(rawV12: unknown, rawPlotFlags: unknown, context: { saveId: string; now: number; siblingSources?: ... }): AuthoritativeV12EndingResolution` | 全程只消费 `context.now`；`validateV12BadEndingEvidence`、4A/4B 时序判定 `H2` 均使用 `context.now`；内部零 `Date.now()`。 |
| 26 | `ensureV12BadEndingAuthorityNormalized` *(3A4 新增规范化)* | 规划位于 `volume12System.ts` | 设计新增函数，须严禁默认时钟 | `(state: GameState, now: number): Volume12AuthorityNormalizationResult` | 仅接收并使用显式 `now: number`（用于比对与填写规范化迁移时间戳 `migratedAt = now`）；内部零 `Date.now()`。 |
| 27 | `validateV12BadEndingEvidence` *(3A4 新增证据校验)* | 规划位于 `volume12System.ts` | 设计新增函数，须校验 `triggeredAt`/`migratedAt` 对 `now` 合法性 | `(evidence: unknown, expectedSaveId: string, now: number): V12BadEndingEvidenceValidationResult` | 严禁读取系统时钟；校验 `triggeredAt <= now + MAX_CLOCK_SKEW_MS` 与 `migratedAt <= now + MAX_CLOCK_SKEW_MS` 均只依据入参 `now`。 |

### 5.2 非上述 27 函数但处于同一依赖链的隐藏 `Date.now()` 清理清单

源码核查确认以下辅助函数与外部调用方同样涉及 `now` 注入或隐式 `Date.now()`，必须在 `3A4-1` 中一并收口：

1. **`saveSystem.ts` 内部辅助调用链：**
   - `inspectRawSavePayload`（L940）：增补 `now: number`，透传至 L974 `parsePlainSaveJsonDetailed(raw, now)`。
   - `inspectSaveBackupWithKeys`（L1045+）：增补 `now: number`，供 `recoverSaveFromBackupWithKeys` L1292 透传。
   - `inspectAndLoadSaveFromStorage`（L1275） / `recoverSaveFromBackup`（L1375 附近）：去掉 `= Date.now()` 改强制 `now: number`。
   - `buildReconciledIndexFromStorage`（L2246 `const now = Date.now()`）：改为 `(now: number)` 参数传入，不再自行调用 `Date.now()`。
   - `syncSingleSlotInIndex`（L2278 调用 `inspectAndLoadSaveWithKeys(getSlotStorageKeys(slotId))` 漏传 `now`）：改为 `(slotId: SaveSlotId, now: number)` 并透传至 `inspectAndLoadSaveWithKeys(..., now)` 与 `buildReconciledIndexFromStorage(now)`。
   - `exportEncryptedSave`（L3160/L3175 `lastSavedAt: Date.now()`）及其 L3184/L3197 同文件包装函数：改为 `(state: GameState, now: number)`，把 `lastSavedAt: now` 写入导出的加密镜像中，彻底消除 L3175 `Date.now()`。
2. **其他核心系统直调 `Date.now()` / 调 `cloneVolume12State` 点位：**
   - `volume12System.ts`：`reconcileV12AuthorityProgress`（L2336 `now = Date.now()`）、`resolveVolume12Ending`（L4101 `now = Date.now()`）及相关 V12 日志/收敛路径：当由 `cloneVolume12State` / `settleV12CorruptionExposure` / `tickGame` 调用时，全部显式传 `now`；`resolveVolume12Ending` 自身建议收紧或要求由带 `now` 的权威流程传入。
   - `modSaveMigration.ts`：L301（`now = Date.now()` 改为必传或从外层透传）、L423 & L489（`cloneVolume12State(..., { ..., now })`）、L453 & L517（`backfillV11CollectionsFromLegacyData(..., Date.now())` 改为传 `now`）。
   - `characterAppearanceSystem.ts`：核查发现 L130, 131, 242, 267, 279, 296, 370, 384, 502 共 9 处直调 `Date.now()`，且 L145 & L438 调用 `cloneVolume12State`；`3A4-1` 中须为对应操作函数增加 `now: number` 参数并向 `cloneVolume12State` 显式透传 `now`。
   - `leaderboardSystem.ts`：L313 `syncLeaderboardPeakCombatPower(..., now = Date.now())` 须改由 `parsePlainSaveJsonDetailed` / 上层透传 `now`。
   - `cdkAndDiagnosticsSystem.ts`：L357、L388 两处调用 `parseSaveJson`，须随诊断/沙盒恢复函数签名透传 `now: number`。
3. **最外层 UI 与非测试工具入口（唯一允许采样 `Date.now()` 的边界层）：**
   - `src/App.tsx`：L447 (`initializeSaveSlotSystem`), L473 (`createInitialGameState`), L574 (`listSaveSlots`), L622/L662 (`guardedSaveGameToSlot` + `persistIfFormal`), L752/L868/L1467 (`calculateAndApplyOfflineProgress`), L807 (`advanceGame`), L1005/1006 (`createNewSaveInSlot` / `performProtectedSlotResetTransaction`), L1041 (`loadSaveSlot`), L1061 (`recoverSaveSlotFromBackup`), L1419/1438 (`importEncryptedSave` / `importEncryptedSaveIntoSlot`) — 统一在 `App.tsx` 入口采样一次 `const now = Date.now()` 后向核心层传递。
   - `src/components/ProgressionViews.tsx`：L638 `exportEncryptedSave(state)` → 改为 `exportEncryptedSave(state, Date.now())`。
   - 非测试 Runner/Audit 脚本（`src/game/stage18_3b1_v2_runner.ts`、`src/game/systems/idleSimulatorSystem.ts`、`src/game/systems/globalBalanceAuditSystem.ts`）：在 `3A4-1` 签名收紧时同步显式传入模拟时钟/确定性 `now`。

### 5.3 不纳入 `now` 传递链的纯非时序工具函数说明

以下辅助函数纯粹进行数值清洗、格式判定、字面量映射或模板字符串匹配，**不读取当前时刻、不含副作用、也不作为 `now` 传递链节点**：
- `sanitizeV12CorruptionValue(v: unknown): number`（仅对输入做有限数字判定与 `[0, 100]` 钳位，不依赖 `now`）。
- `isValidNowTimestamp(ts: unknown): ts is number`（仅作为时间守卫验证输入是否为 `> 0` 的有限合理时间戳，不生成时钟）。
- `normalizeV12EndingType(raw: unknown): Volume12EndingType`（仅合法枚举归约）。
- `matchesLegacyReasonTemplate(reason: unknown): boolean`（仅正则/集合比对旧版锁定文案）。

### 5.4 历史测试同步清单（`3A4-1` / `3A4-2` 实施前瞻）

因为 `createInitialGameState`、`parseSaveJson`、`calculateAndApplyOfflineProgress`、`exportEncryptedSave`、`advanceGame`、`loadSaveSlot`、`trySaveGameToSlot` 等签名将把 `now: number` 改为显式传递，在固定基线 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 上经 `git grep` 核查：**`src/game/*.test.ts` 中共有 56 个历史测试文件直接调用了上述函数**。各主要 API 涉及的历史测试文件数统计如下：

- `createInitialGameState`：56 个文件（全部受影响文件）
- `importEncryptedSave`：39 个文件；`calculateAndApplyOfflineProgress`：39 个文件；`exportEncryptedSave`：37 个文件
- `parseSaveJson`：34 个文件；`trySaveGameToSlot`：24 个文件；`loadSaveSlot`：23 个文件
- `advanceGame`：14 个文件；`cloneVolume12State`：8 个文件
- `createNewSaveInSlot`：7 个文件；`guardedSaveGameToSlot`：7 个文件
- `settleV12CorruptionExposure`：3 个文件
- `listSaveSlots` / `recoverSaveSlotFromBackup` / `tickGame`：各 2 个文件
- `inspectSaveSlot` / `initializeSaveSlotSystem` / `performProtectedSlotResetTransaction` / `importEncryptedSaveIntoSlot`：各 1 个文件

涉及的关键文件涵盖：`engine.test.ts`、`stage18_6b0_save_safety.test.ts`、`stage18_8_six_slot_saves.test.ts`、`stage_xii_batch3_3a1.test.ts`、`stage_xii_batch3_3a2.test.ts`、`stage_xii_batch3_3a2_r1.test.ts`、`stage_xii_batch3_3a2_r2.test.ts`、`stage_xii_batch3_3a3_1.test.ts`、`stage_xii_batch3_3a3_2.test.ts`、`stage_xii_batch3_3a3_2_r1.test.ts`、`stage_xii_map_01.test.ts`、`stage_xii_realm_harden_01.test.ts`、`stage_xii_realm_harden_02.test.ts`、`stage_xii_realm_implement_01_b1.test.ts`、`stage_xii_realm_implement_01_b2.test.ts`、`stage18_3b3_5_*.test.ts`、`stage_xi17_*.test.ts` 等全部 56 个测试文件。

**`3A4-1`/`3A4-2` 严格约束：**
- 对上述 56 个历史测试文件，**仅允许显式传入固定/单调推进的测试 `now` 常量使其通过类型检查并保持原测试断言语义**，严禁削弱或删除原有断言，也严禁在生产代码中为了图省事而重新把 `= Date.now()` 回退参数塞回上述核心接口。

---

## 6. 更新后的 R6 核心判定矩阵与规划测试矩阵（未实现、未执行）

> 以下用例均为 `3A4-1` / `3A4-2` 阶段的**设计规划验收用例**，当前处于纯设计阶段，**尚未编码也尚未执行**。

| 用例 ID | 对应问题 | 构造输入场景（`now = 1_750_000_000_000`） | 预期裁决状态 | 关键验证断言 |
| --- | --- | --- | --- | --- |
| `T-R6-01` | `R6-FIX-01` | 旧档 `B(endingLocked=true) && C('corruption_ending') && D(flag=true) && H2 && H3` 皆真，但 **`A` 损坏（`v12Corruption = 0`）**，且无同 `saveId` 未损备份，无 `badEndingEvidence` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离） | **严禁自愈**；`badEndingEvidence` 不得生成；绝对不得出现 `historicalCorruptionAtMigration: 95`；V1–V12 全局只读。 |
| `T-R6-02` | `R6-FIX-01` | 同上 `A` 被改为 `NaN` / 缺失 / `94.9`，其余 `B && C && D && H2 && H3` 成立，无备份 | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离） | `rawWasFinite` 或 `>= 95` 不满足，绝不自愈伪造 `95`。 |
| `T-R6-03` | `R6-FIX-01` | 同上主档 `A = 0` 损坏，但同槽位 `backup` 持有同 `saveId` 且真实实测 `v12Corruption = 97.5` 的未损坏结局副本 | 读档报隔离后，经 `recoverSaveSlotFromBackup(slotId, now)` 恢复 | 恢复后 `badEndingEvidence.historicalCorruptionAtMigration === 97.5`（源自备份真值，非 `95`），状态进入认证 `corruption_ending` 全局只读。 |
| `T-R6-04` | `R6-FIX-01` | `A(v12Corruption = 98.2) && H2 && H3` 成立，`{B, C, D}` 中仅缺 1 项（如 `B=false, C='corruption_ending', D=true`） | Priority 4B 合法自愈收敛为 `corruption_ending` | 迁移后 `historicalCorruptionAtMigration === 98.2`、`corroborationCount === 3`、`endingLocked === true`；绝不写死 `95`。 |
| `T-R6-05` | `R6-FIX-01` | 负向 `badEndingEvidence`：`historicalCorruptionAtMigration` 缺失 / `< 95` / `saveId` 不匹配 / `corroborationCount` 与 `sourceMarkers.length` 矛盾 / `triggeredAt > now + MAX_CLOCK_SKEW_MS` | `validateV12BadEndingEvidence` 返回 `false` → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` | 拒绝非自洽证据，进入只读隔离。 |
| `T-R6-06` | `R6-FIX-02` (3.1) | 攻击构造：`flag_v12_ending_fall_ominous = true` + `v12Corruption = 96` + `v12CorruptionLastSettledAt = enteredAt + 5000`，但 `endingReached = 'none'`、`endingHistory = []`、无 `backup` | Fail-Closed 剥离孤立 `flag` 并回 `'none'` | **`lastSettledAt` 不再掩护单标记自愈**；不得触发 `fall_ominous` 迁移与永久只读。 |
| `T-R6-07` | `R6-FIX-02` (3.1) | 历史破坏：`endingReached = 'fall_ominous'` + `v12Corruption = 96` + `v12CorruptionLastSettledAt = enteredAt + 5000`，但缺失 `flag_v12_ending_fall_ominous`、缺失 `endingHistory`、无同 `saveId` 备份 | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（只读隔离） | 不可凭 `lastSettledAt` 自愈，也不可洗白 `endingReached = 'fall_ominous'` 回 `'none'`。 |
| `T-R6-08` | `R6-FIX-02` (3.1) | 真实 `1b90966bba` 双标记旧档：`endingReached = 'fall_ominous' && flag_v12_ending_fall_ominous === true && H_fo_base`（`v12Corruption` 缺失或真实值） | Priority 4A 合法迁移为 `corruption_ending` / `fall_ominous` 只读 | 若无实测 `>= 95` 数值则 `historicalCorruptionAtMigration === undefined`（不写 `95`）；`corroborationCount === 2`。 |
| `T-R6-09` | `R6-FIX-02` (3.2) | `endingHistory = ['fall_ominous', 'seal_darkness']` 或 `['seal_darkness', 'shatter_origin', 'corruption_ending']` 或 `['shatter_origin', 'seal_darkness']` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` | 即使某个顶层字段看起来像常规结局，也立即被 C2 捕获为只读隔离。 |
| `T-R6-10` | `R6-FIX-02` (3.2) | 孤立矛盾历史：`endingReached = 'none'` + `endingHistory = ['corruption_ending']`（或 `['fall_ominous']`），无其他字段 | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` | 不洗白为 `'none'`，不自动升级为完整认证 `corruption_ending`。 |
| `T-R6-11` | `R6-FIX-02` (3.2) | 合法 Priority 1 11 条件齐全且未含互斥历史的 `shatter_origin`；以及合法 `'seal_darkness' -> 'corruption_ending'` 带有效 `badEndingEvidence` 存档 | Priority 1 保留真结局；合法堕落演进保留认证坏结局 | 两者均不被误伤为冲突。 |
| `T-R6-12` | `R6-FIX-03` | 全链路注入固定时钟 `now = 1_750_000_000_000` 并监控全局 `Date.now`（spy throw）：覆盖 `createInitialGameState` → `parseSaveJson` → `advanceGame` → `calculateAndApplyOfflineProgress` → `settleV12CorruptionExposure` → `exportEncryptedSave` → `cloneVolume12State` | 零次 `Date.now()` 系统调用 | 全部 27 个函数与附属系统均消费入参 `now`，时间戳结果 100% 可复现。 |

---

## 7. 与 D01–D04 及 R1–R5 一致性核查

- **D01（全存档全局只读终局态）**：完全保留；R6 进一步杜绝“通过伪造 `95` 误把不可证实档案升级为已认证 `corruption_ending`”以及“放行普通结算时间戳掩护单字段误锁”的副作用，同时保证不可恢复与冲突档案严格留在只读隔离态 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
- **D02（R29 13 阶抗蚀 `0.10 + 0.05 * order`）**：无改动、无冲突。
- **D03（`shatter_origin` 优先权与独立 11 项硬条件）**：完整保留 Priority 1 地位，并与 R6-FIX-02 的 `endingHistory` 合法全集一致。
- **D04（`v12Corruption` 与 `v11Corruption` 彻底隔离）**：无改动、无冲突。
- **R1–R5 既有修正项**：D01 全局入口门禁矩阵（覆盖在线 tick、离线结算、动作结算、导出/切槽、导入防护）、R3-FIX-02 `cloneVolume12State` 只读隔离返回值边界、R4-FIX-03 静态检查边界均继续有效，未被 R6 削弱。

---

## 8. 固定源码基线 40 位 SHA 核验与纠偏说明

经对仓内远端分支执行 `git rev-parse origin/test/xii-batch3-3a3-2-r1` 实测确认：

- 真实 40 位完整提交 SHA 为：**`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`**
- R5 报告中部分段落出现的 `3a176966bff04eaffcbbc0aebf3c9d947c6d66e` 仅有 39 位（`eaffc2bbc` 中漏写了字符 `2`），属于排版笔误。本 R6 全文已统一纠正为完整 40 位 SHA `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`；鉴于任务约束禁止修改 R5 历史提交正文，以此正式勘误记录为准。

---

## 9. 遗留风险与后续依赖说明

1. **`3A4-1` 测试签名大面积同步成本**：第 5.4 节已核实全仓共有 56 个 `src/game/*.test.ts` 文件调用相关时间接口；在 `3A4-1` 取消生产默认 `= Date.now()` 后，须一次性完成这 56 个测试及 `App.tsx`/`ProgressionViews.tsx`/非测试 runner 的显式 `now` 传参更新，切忌以回退“临时可选默认值”规避编译报错。
2. **仅凭 `backup` 恢复的场景需在 UI 层保持显式引导**：按 R6-FIX-01，若主档 `A` 损坏而同槽位 `backup` 完好，`parsePlainSaveJsonDetailed` 不越权跨 key 自愈，而是由槽位隔离与备份恢复入口提供用户可见的可信恢复路径（`recoverSaveSlotFromBackup(slotId, now)`）。
3. **本阶段仍等待独立复审结论**：本 R6 仅为设计修订文档，尚未经 GPT 复审给出 `PASS` 结论。

---

## 10. 只读设计与未实施声明

1. 本次任务**仅新增**设计修订报告 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R6.md`。
2. **未修改** `Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、任何生产源码、任何测试源码、配置文件、依赖、存档、CSV 或历史审计报告。
3. **未开始 `3A4-1` 源码实施**，也**未合并 `main`**；报告中全部接口契约、类型字段、公式与 `T-R6-01` ~ `T-R6-12` 验证用例均属设计规划，**尚未实现、尚未运行测试**。
4. 提交并推送至 `test/xii-batch3-3a4-design-01` 后即停止，等待 GPT 独立设计复审结果。
