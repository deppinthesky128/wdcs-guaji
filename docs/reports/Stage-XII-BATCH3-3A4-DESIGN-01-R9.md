# Stage XII-BATCH3-3A4-DESIGN-01-R9｜第九次只读设计修订报告

> 文档性质：**只读设计修订报告**（不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序 `DESIGN-01` / `R1`–`R8` 报告）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 直接父提交（R8）：`ff1885e4fb6f699a369a9fb8bf8bf1f88c827662`
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> 历史参照基线：`test/volume-12-map-01 @ 1b90966bba0d437da8e809c1d12a69077bf712b7`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、`R6`、`R7`、`R8`

---

## 1. R8 三项审核问题的根因与原文精确位置

GPT 对 [`Stage-XII-BATCH3-3A4-DESIGN-01-R8.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R8.md)（提交 `ff1885e4fb6f699a369a9fb8bf8bf1f88c827662`）独立复审发现以下 1 项 P1 与 2 项 P2 问题：

| 问题编号 | 严重级别 | R8 原文精确位置 | 根因说明 | R9 修订方案 |
| --- | :---: | --- | --- | --- |
| **`R9-FIX-01`** | **P1** | R8 §2.1 L54–59、§3 L80–84（`Step 1C`）及 §6 Mermaid L200–205（`S1A`/`S1B` → `WIN_P1`） | Priority 1 仅校验了 `badEndingEvidence == null`（Step 1A）与 `rawEndingHistory` 不含坏结局（Step 1B），**完全未检验顶层核心字段 `rawEndingReached` 是否为 `'corruption_ending'` 或 `'fall_ominous'`**。当 `11项 + hasShatterFlag` 成立且 `endingReached='corruption_ending'`（或 `'fall_ominous'`）、`endingHistory=[]`、`badEndingEvidence=undefined` 时，Priority 1（Step 1C）直接胜出，**绕过 Step 5A 把未认证坏结局核心字段静默覆盖为 `'shatter_origin'`**，把核心结局字段混同于普通孤立 flag。 | 第 2 节、第 3 节：明确 Priority 1 严禁直接覆盖 `endingReached === 'corruption_ending'` / `'fall_ominous'`；区分普通孤立坏结局 flag（可剥离）与坏结局核心字段（需经 Priority 2 / 4A 认证，否则进隔离）。 |
| **`R9-FIX-02`** | **P2** | R8 §2.1 L42（C3 称 `none + ['seal_darkness']` 隔离）、§3 L84（`Step 1C` 允许 `['seal_darkness']` 在 Priority 1 下胜出）、§3 L119（`Step 5C` 仅在非 11 项时拦截） | 不同章节对 `endingReached='none'` + `endingHistory=['seal_darkness']` 给出相互矛盾的结果：R8 L42/L119 判隔离，而 L84/L205 允许 Priority 1 在 11 项完整时静默覆盖它。 | 第 2 节、第 4 节：统一在 Priority 1 准入检查阶段与 Step 5C 一并拦截 `endingReached='none' && endingHistory=['seal_darkness']` 为 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（无论 11 项是否完整）；同时补全 `seal_darkness` 全组合兼容规则（基于 `1b90966bba` / `3a176966` 双字段实证）。 |
| **`R9-FIX-03`** | **P2** | R8 §3 L116、§3 L123（`Step 6A`）、§7 L261（`T-R8-COMPAT`）与 §6 L223–230（`S5B`/`S6`） | 对于 `3A3-2-27` Case 2（`shatterWorld11Complete=false`, `endingHistory=['seal_darkness','shatter_origin']`, `flag_v12_ending_seal_darkness=true`），R8 `Step 5B` 已将其拦截为隔离（当 `endingReached='seal_darkness'`），但 `Step 6A` 又承诺可静默回退到可游玩 `'seal_darkness'`，且仅凭可篡改的单枚 `flag_v12_ending_seal_darkness` 即洗白互斥历史。 | 第 5 节：正式选择**统一隔离策略（策略收紧）**，彻底删除 R8 对 `3A3-2-27` Case 2 可静默回退 `'seal_darkness'` 的承诺；任何 `endingHistory` 含 `'shatter_origin'` 且 `!shatterWorld11Complete` 均由 Step 5B 统一拦截进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（并明确 `3A4-1` 兼容影响）。 |

---

## 2. `R9-FIX-01`（P1）：Priority 1 修订后的完整准入公式

### 2.1 区分普通孤立坏结局 `flag` 与坏结局核心字段

- **普通孤立冗余 `flag`**：仅指 `lore.plotFlags` 中孤立存在的 `flag_v12_ending_corruption` 或 `flag_v12_ending_fall_ominous`（在 `badEndingEvidence == null`、无坏结局 `endingHistory`、且顶层 `endingReached` 非坏结局的前提下）。**允许且必须由合法 Priority 1 剥离**，真正有效的 `shatter_origin` 绝不被普通孤立 flag 推翻。
- **坏结局核心字段**：指 `v12.endingReached === 'corruption_ending'` 或 `v12.endingReached === 'fall_ominous'`、`v12.endingHistory` 包含 `'corruption_ending'`/`'fall_ominous'`、以及 `v12.badEndingEvidence != null`。**绝不等同于普通孤立 flag**——Priority 1 对上述任意核心字段**无直接覆盖权**！

### 2.2 Priority 1 唯一准入公式（替代 R8 §2.1.5 与 §3 Step 1）

令：
- `P1_World` $= \text{shatterWorld11Complete} \land \text{hasShatterFlag}$
- `HasAnyBadEvidence` $= (\text{rawV12.badEndingEvidence} \neq \text{null} \land \text{rawV12.badEndingEvidence} \neq \text{undefined})$
- `HasBadHistory` $= \text{Array.isArray}(\text{rawEndingHistory}) \land (\text{rawEndingHistory.includes}('\text{corruption\_ending}') \lor \text{rawEndingHistory.includes}('\text{fall\_ominous}'))$
- `HasBadCoreReached` $= (\text{rawEndingReached} === '\text{corruption\_ending}' \lor \text{rawEndingReached} === '\text{fall\_ominous}')$
- `IsNoneVsSealHistory` $= (\text{rawEndingReached} === '\text{none}' \land \text{isExactArray}(\text{rawEndingHistory}, ['\text{seal\_darkness}']))$
- `IsSealVsShatterHistoryOnly` $= (\text{rawEndingReached} === '\text{seal\_darkness}' \land \text{isExactArray}(\text{rawEndingHistory}, ['\text{shatter\_origin}']))$
- `HasMalformedHistory` $= (\text{Step 0 结构/专属枚举检查不通过})$

**Priority 1（`shatter_origin`）唯一充要准入式：**

$$\text{Admit}_{P1} \iff P1_{\text{World}} \land \neg\text{HasMalformedHistory} \land \neg\text{HasAnyBadEvidence} \land \neg\text{HasBadHistory} \land \neg\text{HasBadCoreReached} \land \neg\text{IsNoneVsSealHistory} \land \neg\text{IsSealVsShatterHistoryOnly} \land \text{SealConsistentUnderP1}$$

其中 $\text{SealConsistentUnderP1}$ 含义为：当 `rawEndingReached === 'seal_darkness'` 且 `rawEndingHistory` 为 `undefined` 或 `[]` 时，须同时具有历史真实双证另一半 `flag_v12_ending_seal_darkness === true`（见第 4 节）；当 `rawEndingHistory` 为 `['seal_darkness']` 或 `['seal_darkness', 'shatter_origin']` 且 `rawEndingReached === 'seal_darkness'` 时，合法准入升级为 `'shatter_origin'`。

**当 `P1_World === true` 但 $\text{Admit}_{P1} === \text{false}$ 时：**
1. 若 `HasMalformedHistory`、`HasAnyBadEvidence`、`HasBadHistory`、`IsNoneVsSealHistory`、`IsSealVsShatterHistoryOnly` 或缺双证的 `('seal_darkness', []/undefined)` 成立 → **直接拦截为 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**；
2. 若因 `HasBadCoreReached`（`rawEndingReached === 'corruption_ending'` 或 `'fall_ominous'`）被拒绝进入 Priority 1 → **绝不覆盖坏结局核心字段**，按顺序下传至 Step 2（Priority 2）、Step 3（Priority 4A）、Step 5A：
   - **当 `HasBadCoreReached` 与 `P1_World` 共存且无 `badEndingEvidence`（特别验证 1 & 2）**：因不存在合法 Priority 2 证据，且 `hasShatterFlag === true` 阻断 Priority 4A/4B 冲突门禁，最终确定性落入 **Step 5A → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**；
   - **当 `!(shatterWorld11Complete && hasShatterFlag)` 时**：`endingReached='corruption_ending'` 仅在通过 Priority 2 有效 `badEndingEvidence`（或完整无冲突 4B）才保留坏结局，无有效证据进 Step 5A 隔离；`endingReached='fall_ominous'` 仅在通过 Priority 4A 双证/交叉验证且无冲突标志才迁移 `'corruption_ending'`，无合法 4A 证据进 Step 5A 隔离。

### 2.3 三组特别验证用例路径（直接对应任务书第三节）

| 特别验证场景（均设 `shatterWorld11Complete = true && flag_v12_ending_shatter_origin = true`） | 判定树路径推导 | 裁决结果 |
| --- | --- | --- |
| **验证 1**：`endingReached='corruption_ending'`, `endingHistory=[]`, `badEndingEvidence=undefined` | `Step 0(过)` → `Step 1(P1因 HasBadCoreReached 拒绝覆盖!)` → `Step 2(无证)` → `Step 3(非4A)` → `Step 4(缺H2且与hasShatterFlag冲突)` → **`Step 5A` 拦截 (`rawEndingReached==='corruption_ending'`)** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（绝不被 Priority 1 覆盖） |
| **验证 2**：`endingReached='fall_ominous'`, `endingHistory=[]`, `badEndingEvidence=undefined`（无论是否附加孤立 flag） | `Step 0(过)` → `Step 1(P1因 HasBadCoreReached 拒绝覆盖!)` → `Step 2(无证)` → `Step 3(has4AConflictMarker因 hasShatterFlag 为真拒绝4A; 若无flag亦缺M2/S_hist)` → `Step 4(否)` → **`Step 5A` 拦截 (`rawEndingReached==='fall_ominous'`)** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（绝不被 Priority 1 覆盖） |
| **验证 3**：`endingReached='none'`, `endingHistory=[]`, `badEndingEvidence=undefined`, `flag_v12_ending_corruption=true` | `Step 0(过)` → **`Step 1`: `P1_World && Admit_P1` 全真 (`HasAnyBadEvidence=false, HasBadHistory=false, HasBadCoreReached=false, IsNoneVsSealHistory=false`)** | **Priority 1 胜出 → `'shatter_origin'`**（剥离普通孤立 `flag_v12_ending_corruption`，`endingLocked=true, copperCoffin=true`） |

---

## 3. `endingReached` × `endingHistory` × 11 项实证 × `badEndingEvidence` 全景裁决矩阵

*(下表预设 `now` 合法、`saveId` 非空、且排除已由 Step 0 立即拦截的未知/重复/倒序/真坏混杂畸形 `endingHistory`)*

| `endingReached` | `endingHistory` | `11项+Flag` (`P1_World`) | `badEndingEvidence` | 额外前提 / 冲突说明 | 命中步骤 | 唯一裁决结果 |
| --- | --- | :---: | --- | --- | --- | --- |
| `'none'` | `[]` / `undefined` | `true` | `undefined` | 无坏结局核心；允许普通孤立 `flag_v12_ending_corruption` / `fall_ominous` | `Step 1C` | **`'shatter_origin'`**（剥离普通孤立坏 flag） |
| `'none'` | `['shatter_origin']` / `['seal_darkness','shatter_origin']` | `true` | `undefined` | `3A3-2-27` Case 3（真结局顶层被降为 `'none'`） | `Step 1C` | **`'shatter_origin'`** |
| `'none'` | `['seal_darkness']` | `true` | `undefined` | `R9-FIX-02`：非空 `['seal_darkness']` 与 `'none'` 跨字段不一致 | `Step 1D` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'none'` | `['corruption_ending']` / `['fall_ominous']` | `true` | 任意 | 真实坏结局历史互斥 | `Step 1B` / `1A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'none'` | `[]` / `undefined` | `false` | `undefined` | 无坏锁；仅允许单个孤立冗余坏/真 `flag`（经 Step 6B 剥离） | `Step 6B` / `Step 7` | **`'none'`**（可游玩） |
| `'none'` | `['seal_darkness']` | `false` | `undefined` | `R9-FIX-02`：非空历史与 `'none'` 不一致 | `Step 5C` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'none'` | `['shatter_origin']` | `false` | `undefined` | R8 B1：无 11 项实证 + 跨字段不一致 | `Step 5B` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'none'` | `['corruption_ending']` | `false` | `undefined` | R8 A1 | `Step 5A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'none'` | `['fall_ominous']` | `false` | `undefined` | • 有 `flag_v12_ending_fall_ominous` 且 `enteredAt>0`（D3）→ 4A<br>• 无 flag/无备份（A2/D4）→ Step 5A | `Step 3` / `Step 5A` | • D3：**`'corruption_ending'`**（4A）<br>• A2/D4：**`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'none'` | `['corruption_ending']` / `['seal_darkness','corruption_ending']` / `['fall_ominous','corruption_ending']` / `[]` | `false` | **有效** | 种类匹配时 Priority 2 恢复被清 `'none'` 的坏结局锁（排除 `shatter_origin` 历史冲突） | `Step 2B` | **`'corruption_ending'`**（全局只读） |
| `'seal_darkness'` | `['seal_darkness']` / `['seal_darkness','shatter_origin']` | `true` | `undefined` | 暂封升级破源（含合法 `seal_darkness` 前序历史） | `Step 1C` | **`'shatter_origin'`** |
| `'seal_darkness'` | `[]` / `undefined` | `true` | `undefined` | • 伴 `flag_v12_ending_seal_darkness=true` → 升级 `shatter_origin`<br>• 无 `flag_seal_darkness` → 冲突隔离 | `Step 1C` / `Step 1E` | • 有 seal flag：**`'shatter_origin'`**<br>• 无 seal flag：**`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'seal_darkness'` | `['shatter_origin']` | `true` | `undefined` | `seal_darkness` 顶层与缺 `seal_darkness` 的 `['shatter_origin']` 历史不匹配 | `Step 1E` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'seal_darkness'` | `['seal_darkness']` | `false` | `undefined` | 合法 `seal_darkness`（无坏/真冲突标志，`!endingLocked`） | `Step 7` | **`'seal_darkness'`**（可游玩） |
| `'seal_darkness'` | `[]` / `undefined` | `false` | `undefined` | 见第 4 节：`flag_v12_ending_seal_darkness=true` 兼容保留；无该 flag 则隔离 | `Step 7` / `Step 5C` | • 有 seal flag：**`'seal_darkness'`**（补 `['seal_darkness']`）<br>• 无 seal flag：**`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'seal_darkness'` | `['seal_darkness','shatter_origin']` / `['shatter_origin']` | `false` | `undefined` | **`R9-FIX-03` & R8 B2**：`!11项` 下 `endingHistory` 含 `'shatter_origin'` | `Step 5B` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（删除回退承诺） |
| `'seal_darkness'` | `['corruption_ending']` / `any`（伴有效证据） | `false` | 任意 | R8 A3：常规结局与坏结局历史/证据冲突 | `Step 2B` / `Step 5A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'shatter_origin'` | `['shatter_origin']` / `['seal_darkness','shatter_origin']` / `[]` / `undefined` | `true` | `undefined` | 合法完整真结局（允许孤立普通坏 flag） | `Step 1C` | **`'shatter_origin'`** |
| `'shatter_origin'` | `['corruption_ending']` / `['fall_ominous']` | `true` | 任意 | R8 A4 | `Step 1B` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'shatter_origin'` | `[]` / `undefined` | `false` | `undefined` | • 无任何坏/封暗冲突（`R1-B-05`）→ Step 6A 剥离归 `'none'`<br>• 含坏/封暗 flag 冲突 → Step 5B 隔离 | `Step 6A` / `Step 5B` | • `R1-B-05`：**`'none'`**（`copperCoffin=false`）<br>• 伴冲突 flag：**`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'shatter_origin'` | `['seal_darkness','shatter_origin']` / `['shatter_origin']` / `['seal_darkness']` | `false` | `undefined` | **`R9-FIX-03` 统一策略**：含未认证 `shatter_origin` 历史或历史不匹配 | `Step 5B` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'shatter_origin'` | `['corruption_ending']` / `['fall_ominous']` | `false` | `undefined` | R8 A4（不完整真结局与坏历史冲突） | `Step 5A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'corruption_ending'` | 任意 | `true` | 有效或残损（非空） | **Point 1**：有效/残损 `badEndingEvidence` 与 11 项实证双强冲突 | `Step 1A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'corruption_ending'` | `[]` / `undefined` / 任意 | `true` | `undefined` | **Point 3 (`R9-FIX-01`)**：Priority 1 禁止直接覆盖 `corruption_ending`，无有效证据进隔离 | `Step 1(拒)` → `Step 5A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'corruption_ending'` | `['corruption_ending']` / `['seal_darkness','corruption_ending']` / `['fall_ominous','corruption_ending']` / `[]` / `undefined` | `false` | **有效** | Priority 2 合法坏结局（含 D5 幂等重读） | `Step 2B` | **`'corruption_ending'`**（全局只读） |
| `'corruption_ending'` | `['corruption_ending']` / `['seal_darkness','corruption_ending']` | `false` | `undefined` | 若 `A >= 95 && count(B,C,D)>=3 && H2 && H3 && settleTs>=enteredAt` 走 4B 合法自愈；`A` 损无备份则进 Step 5A 隔离 | `Step 4` / `Step 5A` | • 4B全通：**`'corruption_ending'`**<br>• 否则：**`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'corruption_ending'` | `[]` / `undefined` | `false` | `undefined` | `T-R7-06` Case 7 / R8 A5：无有效证据、无 4B `H2` | `Step 5A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'corruption_ending'` | `['shatter_origin']` | `false` | 任意 | R8 B3 | `Step 2B` / `Step 5A+5B` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'fall_ominous'` | 任意 | `true` | 任意 | **Point 4 (`R9-FIX-01`)**：Priority 1 禁止直接覆盖 `fall_ominous`；因 `hasShatterFlag` 阻断 4A，统一隔离 | `Step 1(拒)` → `Step 5A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `'fall_ominous'` | `undefined` / `[]` / `['fall_ominous']` | `false` | `undefined` | • 有 `M2` 或 `S_hist`/`S_backup`（`enteredAt>0`, 无冲突）→ 4A<br>• 仅有孤立 `fall_ominous` 无 `M2`/无历史/无备份（A6）→ Step 5A | `Step 3` / `Step 5A` | • D1/D2：**`'corruption_ending'`**（4A）<br>• A6：**`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| 任意 | 任意 | 任意 | **存在但校验失败** | `evCheck.present && !evCheck.valid`（损坏/过期/跨档/缺 `historicalCorruptionAtMigration`） | `Step 0` / `1A` / `2A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |

---

## 4. `R9-FIX-02`（P2）：`seal_darkness` 与 `'none'` 完整历史一致性矩阵

### 4.1 核心原则（全文档唯一口径，无例外绕过）

1. **禁止未经证明把非空历史洗白成 `'none'`**：`endingReached === 'none'` 且 `endingHistory === ['seal_darkness']` 属于 R6 C3 明确定义的跨字段不一致——无论 `11项` 真结局实证是否完整，均不得被 Priority 1 静默覆盖，也不得被清洗为 `'none'`。
2. **禁止仅用不完整真结局标记覆盖合法 `seal_darkness`**。
3. **合法 `seal_darkness` 兼容依据**：对照 [`1b90966bba` L709–711](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) 与 `3a176966` L4215 源码，真实生产逻辑达成 `'seal_darkness'` 时**必定成对写入 `endingReached = 'seal_darkness'` 与 `flag_v12_ending_seal_darkness`**（而在 `endingHistory` 引入前的极早期版本仅缺 `endingHistory` 字段 `undefined`，或部分容器初始化为 `[]`）。因此，**当且仅当同时持有 `endingReached === 'seal_darkness'` 与 `flag_v12_ending_seal_darkness === true`（双原始来源互证）且无任何坏/真冲突时**，才允许 `endingHistory` 为 `undefined` 或 `[]` 的旧/空容器状态兼容保留可游玩 `'seal_darkness'` 并自动补全 `endingHistory = ['seal_darkness']`。

### 4.2 六项必覆盖输入裁决表

| 编号 | `endingReached` | `endingHistory` | 11 项完整实证 (`+hasShatterFlag`) | 其他标志假设（无坏结局字段） | 命中位置与唯一裁决 | 说明 |
| :---: | --- | --- | :---: | --- | --- | --- |
| **S1** | `'none'` | `['seal_darkness']` | **完整 (`true`)** | 无坏结局证据 | **Step 1D → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | **统一 R8 口径**：不因 Priority 1 完整就静默覆盖 `none + ['seal_darkness']`。 |
| **S2** | `'none'` | `['seal_darkness']` | **不完整 (`false`)** | 无坏结局证据 | **Step 5C → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 遵循 R6 C3，绝不洗白为 `'none'`，绝不误判为坏结局。 |
| **S3** | `'seal_darkness'` | `['seal_darkness']` | 不完整（若完整+Flag 合法升 `'shatter_origin'`） | `!endingLocked`，无坏/伪真互斥标记 | **Step 7 → `'seal_darkness'`**（可游玩、`endingLocked=false`） | 正常已达暂封黑暗状态，绝不误判为坏结局或隔离态。 |
| **S4** | `'seal_darkness'` | `[]` | 不完整 | • **Sub-A**：`flag_v12_ending_seal_darkness === true`（双证）<br>• **Sub-B**：`flag_v12_ending_seal_darkness === false`（孤立） | • Sub-A：**Step 7 → `'seal_darkness'`**（补齐 `['seal_darkness']`）<br>• Sub-B：**Step 5C → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 仅凭双原始来源才兼容容器空历史；拒绝单孤立字段自证。 |
| **S5** | `'seal_darkness'` | `undefined` | 不完整 | • **Sub-A**：`flag_v12_ending_seal_darkness === true`（`1b90966bba` 双证旧档）<br>• **Sub-B**：`flag_v12_ending_seal_darkness === false` | • Sub-A：**Step 7 → `'seal_darkness'`**（补齐 `['seal_darkness']`）<br>• Sub-B：**Step 5C → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 兼容无 `endingHistory` 字段的历史真实 `seal_darkness` 旧档，绝不误判坏结局。 |
| **S6** | `'seal_darkness'` | `['seal_darkness','shatter_origin']` | • **不完整 (`false`)**：`R9-FIX-03` 场景<br>• **完整 (`true` + `hasShatterFlag`)** | `flag_v12_ending_seal_darkness=true` | • 不完整：**Step 5B → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**<br>• 完整 + `hasShatterFlag`：**Step 1C → `'shatter_origin'`** | 绝不用不完整真结局证据覆盖 `seal_darkness`，也不允许把不完整互斥历史洗回 `'seal_darkness'`。 |

> 另注：若出现 `endingReached === 'none'` + `endingHistory === []` + 仅有孤立冗余 `flag_v12_ending_seal_darkness = true`（无 `endingReached='seal_darkness'`、无坏锁），在 Step 6B 按普通孤立单 flag Fail-Closed 剥离回 `'none'`，确保 `seal_darkness` 亦不能靠单 flag 伪造。

---

## 5. `R9-FIX-03`（P2）：`3A3-2-27` Case 2 唯一裁决与兼容性影响

### 5.1 问题输入与策略选择

针对任务书第五节输入（及原 [`stage_xii_batch3_3a3_2.test.ts:930-942`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2.test.ts#L930-L942) `3A3-2-27` Case 2）：

```ts
endingReached = 'seal_darkness'; // 原夹具亦曾写 'shatter_origin'
endingHistory = ['seal_darkness', 'shatter_origin'];
shatterWorld11Complete = false;
flag_v12_ending_seal_darkness = true;
```

**权威历史依据核查**：在 `test/xii-batch3-3a3-2` 与 `test/xii-batch3-3a3-2-r1` 的全部真实生产路径中，**`endingHistory` 只有在完成 11 项完整世界实证通过 `resolveVolume12Ending('shatter_origin')` 时才可能写入 `'shatter_origin'`**。不存在会合法产生“`endingHistory = ['seal_darkness', 'shatter_origin']` 但 `shatterWorld11Complete === false`”的历史正常版本；而单枚 `flag_v12_ending_seal_darkness` 属于极易伪造的普通 `plotFlag`，绝不足以成为合法性证明。

因此 R9 正式选择 **方案 B（统一隔离、收紧兼容策略）**：

1. **唯一权威裁决结果**：对于上述输入（无论顶层 `endingReached` 是 `'seal_darkness'` 还是 `'shatter_origin'`，也无论是否带有 `flag_v12_ending_seal_darkness` 或 `flag_v12_ending_shatter_origin`），只要 `!(shatterWorld11Complete && hasShatterFlag)` 且 **`endingHistory` 包含 `'shatter_origin'`** → **在 Step 5B 无条件统一拦截为 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）**。
2. **正式删除过时兼容承诺**：彻底删除 R8 §3 L116、§3 L123（`Step 6A`）与 §7 L261 中关于“可静默剥离 `['seal_darkness', 'shatter_origin']` 回退至可游玩 `'seal_darkness'`”的一切表述；**不再宣称保留 `3A3-2-27` Case 2 原有回退行为**。
3. **对 `3A4-1` 实施与既有测试的影响清单**：
   - [`stage_xii_batch3_3a3_2.test.ts:930-942`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2.test.ts#L930-L942)（`3A3-2-27` Case 2）：在 `3A4-1` 阶段须与同测试内的 Case 1（见 `D03`）一并同步更新为断言隔离态 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读、`copperCoffinLordPrereqUnlocked === false`），不再期望把伪造/损坏后的 `['seal_darkness', 'shatter_origin']` 洗白回可游玩 `'seal_darkness'`；
   - [`stage_xii_batch3_3a3_2_r1.test.ts:712-732`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2_r1.test.ts#L712-L732)（`R1-B-05` & `R1-B-06`）：原 `f1`（`endingReached='shatter_origin', endingHistory=[], endingLocked=true`，无 `seal_darkness`、无坏结局）与 `f2`（孤立 `flag_v12_ending_shatter_origin`）因不涉及互相矛盾的非空 `endingHistory`，**100% 保持原断言兼容**（Step 6A / 6B Fail-Closed 剥离归 `'none'`）。

---

## 6. 修订后的完整 Mermaid 判定树（与 R9 全矩阵 100% 一致）

```mermaid
flowchart TD
    START["Step 0: 输入 (rawV12, rawPlotFlags, saveId, hasExternalEvidence, now)"] --> CHK_NOW{"isValidNowTimestamp(now) 且 saveId 非空?"}
    CHK_NOW -- "否" --> ISO["EVIDENCE_CONFLICT_OR_UNVERIFIABLE<br/>(全局只读隔离 · 绝不覆盖核心字段 · 绝不洗白)"]
    CHK_NOW -- "是" --> EV_CHK["若 rawV12.badEndingEvidence != null<br/>evCheck = validateV12BadEndingEvidence(...)"]
    EV_CHK --> S0_HIST{"Step 0: rawEndingHistory 结构与专属枚举检验<br/>1) 非数组 / 未知 / 'none' / 重复 / 倒序 / 互斥混杂?<br/>2) 为 ['fall_ominous','corruption_ending'] 却无有效 legacy_fall_ominous_migrated?"}
    S0_HIST -- "是" --> ISO

    S0_HIST -- "否" --> S1_WORLD{"Step 1: P1_World 成立?<br/>(shatterWorld11Complete && hasShatterFlag)"}

    S1_WORLD -- "是" --> S1A{"Step 1A: evCheck.present === true?<br/>(有效或残损 badEndingEvidence 并存)"}
    S1A -- "是" --> ISO
    S1A -- "否" --> S1B{"Step 1B: rawEndingHistory 含<br/>'corruption_ending' 或 'fall_ominous'?"}
    S1B -- "是" --> ISO
    S1B -- "否" --> S1C{"Step 1C (R9-FIX-01): HasBadCoreReached?<br/>rawEndingReached === 'corruption_ending' 或 'fall_ominous'"}
    S1C -- "是 (绝不覆盖! 下交 P2/4A/5A)" --> S2_EV
    S1C -- "否" --> S1D{"Step 1D (R9-FIX-02):<br/>• rawEndingReached==='none' && history===['seal_darkness']?<br/>• rawEndingReached==='seal_darkness' && history===['shatter_origin']?<br/>• rawEndingReached==='seal_darkness' && history=[]/undefined && !hasSealFlag?"}
    S1D -- "是" --> ISO
    S1D -- "否" --> WIN_P1["Step 1E【Priority 1 胜出: 'shatter_origin'】<br/>endingLocked=true, copperCoffin=true<br/>剥离普通孤立坏flag (R9验证#3 / R1-B-01)"]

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
    S5A -- "是 (含 R9验证#1,#2 / A1-A6)" --> ISO

    S5A -- "否" --> S5B{"Step 5B (R9-FIX-03: shatter_origin 门禁):<br/>• Array.isArray(rawEndingHistory) && rawEndingHistory.includes('shatter_origin')?<br/>• rawEndingReached==='shatter_origin' && (非空history || 坏flag || hasSealFlag)?"}
    S5B -- "是 (含 B1-B3 & 3A3-2-27 Case 2)" --> ISO

    S5B -- "否" --> S5C{"Step 5C (R9-FIX-02: seal_darkness / none 门禁):<br/>• history===['seal_darkness'] && rawEndingReached!=='seal_darkness'?<br/>• rawEndingReached==='seal_darkness' && ((history为[]/undefined && !hasSealFlag) || 坏/真flag || locked)?<br/>• rawEndingReached==='none' && (互冲多flag || locked)?"}
    S5C -- "是 (含 S2 / S4-B / S5-B)" --> ISO

    S5C -- "否" --> S6{"Step 6 (Priority 5): 仅存在纯净孤立冗余?<br/>• 6A: R1-B-05 (reached='shatter_origin', history=[]/undefined, 无冲突flag)<br/>• 6B: reached='none', history=[]/undefined, !locked, 仅单个孤立flag"}
    S6 -- "是" --> CLEAN_NONE["Fail-Closed 剥离伪造标记 → 'none'<br/>(endingLocked=false, copperCoffin=false)"]
    S6 -- "否" --> S7{"Step 7 (Priority 6): rawEndingReached === 'seal_darkness'?"}
    S7 -- "是 (S3 / S4-A / S5-A)" --> WIN_SEAL["合法保留: 'seal_darkness'<br/>endingHistory=['seal_darkness'], endingLocked=false (可游玩)"]
    S7 -- "否" --> WIN_NONE["合法基准: 'none'<br/>endingHistory=[], endingLocked=false (可游玩)"]
```

---

## 7. 与 R1–R8 既有冻结规则兼容性核查

| 既有规范 / 决策 | R9 兼容性 | 说明 |
| --- | --- | --- |
| **D01（坏结局与隔离态全局只读门禁）** | **100% 保留** | 全部新增/收紧隔离出口均维持 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` 全存档只读。 |
| **D02（R29 13 阶被动抗蚀 `0.10 + 0.05 * order`）** | **100% 保留** | 未触及抗蚀数值体系。 |
| **D03（`R1-B-03` 同步与真正 `shatter_origin` 优先）** | **精确界定与同步** | 合法 `shatter_origin` + 孤立坏 flag 仍胜出（`R1-B-01`、`R1-B-07..12`、`R9` 验证 #3）；仅对误把核心字段 `endingReached='fall_ominous'` 当普通孤立 flag 的旧夹具 `R1-B-02` 及 `3A3-2-27` Case 2 明确收紧策略并计划于 `3A4-1` 同步更新。 |
| **D04（暂缓 `OfflineReport` V12 摘要）** | **100% 保留** | 无涉离线报告 UI。 |
| **R6-FIX-01 / 02 / 03** | **100% 保留** | 严禁伪造 `95`、禁止 `lastSettledAt` 掩护 4A、保留 `now: number` 全链契约。 |
| **R7-FIX-01 / 03 / 04** | **100% 保留** | 保留 `options: { now: number; ... }` 合法 TS 签名、`advanceGame` 单次 `now`、`fall_ominous -> corruption_ending` 唯一规范态与幂等规则。 |
| **R8-FIX-01（Step 5 跨字段硬门禁）** | **保留并修复漏洞** | 保留 R8 A1–A6、B1–B3、C1–C5、D1–D6 主体架构，并彻底封堵 Priority 1 绕过 Step 5A、消除 `none + ['seal_darkness']` 双口径、统一 `3A3-2-27` Case 2 策略。 |

---

## 8. R9 新增规划测试用例与预期结果（未实现、未执行）

> 以下全部用例为 **`3A4-1` 阶段待实施的自动化测试规划**，当前未修改代码或测试文件、尚未执行。

| 测试 ID | 对应问题 | 构造输入（`now = 1_750_000_000_000`, `enteredAt = 1_700_000_000_000`） | 判定树命中 | 预期结果与断言 |
| --- | --- | --- | --- | --- |
| **`T-R9-01`** | `R9-FIX-01` | `11项全通 + flag_v12_ending_shatter_origin`，`endingReached='corruption_ending'`, `endingHistory=[]`, `badEndingEvidence=undefined` | `Step 1C(拒)` → `Step 5A` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（严禁 Priority 1 覆盖）。 |
| **`T-R9-02`** | `R9-FIX-01` | `11项全通 + flag_v12_ending_shatter_origin`，`endingReached='fall_ominous'`, `endingHistory=[]`, `badEndingEvidence=undefined`（含无 flag 与有 `flag_fall_ominous` 两组） | `Step 1C(拒)` → `Step 3(拒)` → `Step 5A` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（严禁 Priority 1 覆盖，亦不绕过 `hasShatterFlag` 偷渡 4A）。 |
| **`T-R9-03`** | `R9-FIX-01` | `11项全通 + flag_v12_ending_shatter_origin`，`endingReached='none'`, `endingHistory=[]`, `badEndingEvidence=undefined`, `flag_v12_ending_corruption=true`（及单独 `flag_v12_ending_fall_ominous=true` 组） | `Step 1E` | **Priority 1 胜出 `'shatter_origin'`**，剥离普通孤立坏 flag（`endingLocked=true, copperCoffin=true`）。 |
| **`T-R9-04`** | `R9-FIX-02` | `endingReached='none'`, `endingHistory=['seal_darkness']`：① `11项全通 + flag_shatter`；② `11项不完整` | ① `Step 1D`；② `Step 5C` | ① ② **均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（统一口径，不洗白 `'none'`，不静默覆盖）。 |
| **`T-R9-05`** | `R9-FIX-02` | `endingReached='seal_darkness'`（无坏/真冲突）：① `['seal_darkness']`；② `[] + flag_v12_ending_seal_darkness`；③ `undefined + flag_v12_ending_seal_darkness`；④ `[]` 无 flag | ①②③ `Step 7`；④ `Step 5C` | ①②③ **合法保留可游玩 `'seal_darkness'`**（补齐 `['seal_darkness']`, `endingLocked=false`）；④ 进入隔离态（均不误判坏结局）。 |
| **`T-R9-06`** | `R9-FIX-02` & `R9-FIX-03` | `endingReached='seal_darkness'`, `endingHistory=['seal_darkness','shatter_origin']`, `flag_v12_ending_seal_darkness=true`：① `!11项`；② `11项全通 + flag_shatter` | ① `Step 5B`；② `Step 1E` | ① **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（拒绝凭单 flag 退回 `'seal_darkness'` 或升级真结局）；② 合法升级 `'shatter_origin'`。 |
| **`T-R9-07`** | `R9-FIX-03` | `3A3-2-27` Case 2 原格式：`!11项`, `flag_v12_ending_seal_darkness=true`, `flag_v12_ending_shatter_origin=true`, `endingReached='shatter_origin'`, `endingHistory=['seal_darkness','shatter_origin']`, `endingLocked=true` | `Step 5B` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离，`copperCoffin=false`，确认兼容策略收紧）；对照 `R1-B-05` (`history=[]`) 仍走 `Step 6A` 剥离回 `'none'`。 |

---

## 9. 明确只读声明（未实施源码、未运行测试）

1. 本次任务**仅新增**设计文档 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R9.md`。
2. **未修改** `Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`–`R8`、任何 `src/**` 生产源码、任何测试源码、配置文件、依赖、存档、CSV 或历史审计报告。
3. **未开始 `3A4-1` 源码实施**，**未合并 `main`**，**未修改 `origin/main`**；报告中全部接口/公式与 `T-R9-01` ~ `T-R9-07` 测试用例均属设计规划，**尚未实现、尚未运行测试**。
4. 推送至 `test/xii-batch3-3a4-design-01` 后立即停止，**不自行宣布 R9 PASS**，等待 GPT 独立 GitHub 复审结果。
