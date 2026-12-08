# Stage XII-BATCH3-3A4-DESIGN-01-R8｜第八次只读设计修订报告（`R8-FIX-01`）

> 文档性质：**只读设计修订报告**（不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序 `DESIGN-01` / `R1`–`R7` 报告）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 固定父提交（R7）：`6f5ef9d51999c81f647c0f951bba5d7fb34c7ea5`
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> 历史参照基线：`test/volume-12-map-01 @ 1b90966bba0d437da8e809c1d12a69077bf712b7`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、`R6`、`R7`

---

## 1. R7 `P1-01` 根因分析与原文精确位置

GPT 对 R7 提交 `6f5ef9d51999c81f647c0f951bba5d7fb34c7ea5` 复审指出的唯一阻塞问题为 **`P1-01`**：`endingHistory` 与 `endingReached` 跨字段冲突检查在 R7 §4.2–4.4 判定树中丢失或被绕过，导致多个坏结局/真结局历史不一致场景在流程图中落入普通清理归 `'none'`，甚至出现“测试期望隔离、流程图走向清洗”的文档自相矛盾。

逐行核查 [`Stage-XII-BATCH3-3A4-DESIGN-01-R7.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R7.md#L181-L225) 与 [`Stage-XII-BATCH3-3A4-DESIGN-01-R6.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R6.md#L191-L226)，确认以下 4 处具体断裂点：

| 断裂点 | R7 原文位置 | 断裂机理 | 错误后果（与 R6 C1–C4 / R7 文本自相矛盾） |
| --- | --- | --- | --- |
| **漏洞 1** | R7 §4.3 L196–210（`P2_CHK` → `BAD_ERR` → `C45` → `P5_OR_P6`） | 仅检查了 `badEndingEvidence` 与 4A/4B，**完全遗漏了 R6 §3.2.2 Class C3（`endingHistory` vs `endingReached`）前置兜底**。 | 当输入 `endingReached='none'` + `endingHistory=['corruption_ending']` 或 `['fall_ominous']`（无证据）时：Step 0/1/2/P2_CHK/BAD_ERR/C45 全走“否”，**直接滑入 `P5_OR_P6` 被清洗回 `'none'`**（违反 R6 C3 禁止洗白坏结局历史）。 |
| **漏洞 2** | R7 §4.3 L201–202 与 L223（`T-R7-06` Case 7） | R7 §4.4 L223（及 `T-R7-06`）写明 `endingReached='corruption_ending' + endingHistory=[]` 无有效证据应进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，但 L201 流程图仅笼统写 `触发 R6 Priority 4A/4B 冲突规则`，且 Priority 4B 门禁因 `endingHistory=[]` 缺 `H2` 直接返回“未命中 4B”而非直接产出于隔离出口（尤其当 `BAD_ERR` 未把 `rawEndingReached === 'corruption_ending'`/`'fall_ominous'` 兜入隔离时，存在滑向后续清理的语义漏洞）。 | 流程图推导与 `T-R7-06` Case 7 文字预期不闭合。 |
| **漏洞 3** | R7 §4.3 L203–208（`C45` → `CHK_SEAL` → `STRIP_SHATTER` → `WIN_NONE`） | 当 `!shatterWorld11Complete` 且 `endingHistory=['shatter_origin']` + `endingReached='none'`（或 `'seal_darkness'`）且无坏标记时，`C45` 仅看“是否存在坏标记或跨结局混乱”，于是走 `STRIP_SHATTER == 否` → **`WIN_NONE`（或 `WIN_SEAL`）把 `endingHistory=['shatter_origin']` 静默洗成 `'none'` / `'seal_darkness'`**。 | 绕过 R6 §3.2.2 Class C3（`endingHistory` 含 `'shatter_origin'` 但 `endingReached !== 'shatter_origin'` 必须隔离），无法处理 `B1`/`B2`/`B3`。 |
| **漏洞 4** | R7 §4.3 L194（Priority 1 与 `endingReached='corruption_ending'` + `endingHistory=['shatter_origin']` 或 `badEndingEvidence` 一致性） | Step 1 未区分 `Priority 4A` 合法例外（`flag_v12_ending_fall_ominous + endingHistory=['fall_ominous'] + endingReached='none'`）与孤立 `endingHistory=['fall_ominous']`，也未明确 `badEndingEvidence` 有效时与 `endingHistory` 种类匹配的校验。 | 使 R6 C1–C4、Priority 1 与 Priority 4A 的边界无法机械执行。 |

---

## 2. R6 C1–C4 与 R7 Priority 1 的六层整合规范（`R8-FIX-01`）

以 R6 §3.2.2 的 **C1–C4** 为强制基准，整合 R7 Priority 1 与 R7-FIX-04，必须严格按以下**互不重叠、逐层递进的 6 项独立维度**完成规范定义：

### 2.1 六个必须明确区分的核查维度

1. **`endingHistory` 自身结构合法性（C2：内部结构检验）**：
   - 不只检查元素是否属于合法枚举集合，同时检验：**是否为数组**（若字段显式存在且 `!== undefined`）、**是否不含 `'none'` 或未知字面量**、**是否无重复元素**、**是否满足严格单向演化顺序**、**是否不含互斥结局混杂**。
   - **合法 `endingHistory` 全集**（同第 4 节）：
     - 基础 7 种合法序列（无迁移凭证时仅允许此 7 种）：`[]`、`['seal_darkness']`、`['shatter_origin']`、`['seal_darkness', 'shatter_origin']`、`['corruption_ending']`、`['seal_darkness', 'corruption_ending']`、`['fall_ominous']`。
     - 迁移专属第 8 种合法序列：**`['fall_ominous', 'corruption_ending']`**——**仅当且仅当** `badEndingEvidence` 存在、通过 `validateV12BadEndingEvidence`、且 `badEndingEvidence.kind === 'legacy_fall_ominous_migrated'` 时合法；缺少该有效凭证出现 `['fall_ominous', 'corruption_ending']` 一律在结构/迁移前因初筛即判 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
2. **`endingHistory` 与 `endingReached` 的跨字段一致性（C3：主字段与历史相互支持检验）**：
   - 核心原则：**不仅检查 `endingHistory` 自身合法，更必须验证 `endingHistory` 与当前正式结局 `endingReached` 是否相互支持**（仅对下方第 5、第 6 条明确列出的法定例外给予豁免）：
     - 若 `endingHistory` 非空且不在豁免通道中，而 `rawEndingReached === 'none'` → **C3 跨字段冲突**（例如 `endingReached='none'` 配 `['corruption_ending']`、`['fall_ominous']`、`['shatter_origin']` 或 `['seal_darkness']`）→ **严禁洗回 `'none'`，必须隔离 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**；
     - 若 `endingHistory` 含 `'corruption_ending'`（或 `'fall_ominous'`）而 `rawEndingReached` 为 `'seal_darkness'` / `'shatter_origin'` → **C3 跨字段冲突 → 隔离**；
     - 若 `endingHistory` 含 `'shatter_origin'` 而 `rawEndingReached !== 'shatter_origin'`（含 `'none'`、`'seal_darkness'`、`'corruption_ending'`，无论 11 项是否完整）→ **C3 跨字段冲突 → 隔离**；
     - 若 `rawEndingReached === 'corruption_ending'`（或 `'fall_ominous'`）而 `rawEndingHistory` 为显式 `[]` 或不包含对应坏结局且无有效 `badEndingEvidence`/无合法 4A 迁移证据 → **C3/证据不足冲突 → 隔离**（修复 `T-R7-06` Case 7 必走隔离）；
     - 若 `rawEndingReached === 'shatter_origin'`（且 `!shatterWorld11Complete`）同时 `rawEndingHistory` 为不兼容非空历史（如 `['seal_darkness']`、`['corruption_ending']`、`['fall_ominous']`）→ **C3 跨字段冲突 → 隔离**。
3. **`endingHistory` 与 `plotFlags` 的跨字段一致性（C4）**：
   - 当未通过 Priority 1 胜出时：`endingHistory` 含 `'shatter_origin'` 却伴随 `flag_v12_ending_corruption` / `flag_v12_ending_fall_ominous` → 冲突隔离；`endingHistory` 含 `'fall_ominous'` 却伴随 `flag_v12_ending_seal_darkness` / `flag_v12_ending_shatter_origin` / `flag_v12_ending_corruption` → 冲突隔离；`endingHistory` 含 `'corruption_ending'` 却伴随 `flag_v12_ending_shatter_origin` / `flag_v12_ending_fall_ominous` → 冲突隔离；`endingHistory` 为 `['seal_darkness']` 却伴随坏结局 flag → 冲突隔离。
4. **`badEndingEvidence` 的有效性与历史结局的一致性**：
   - 若 `rawV12.badEndingEvidence != null`：
     - 校验不通过（缺字段、`saveId` 不符、`now` 非法或未来超限、缺真实 `historicalCorruptionAtMigration >= 95` 等）→ **直接进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**；
     - 校验通过但与 11 项 `shatter_origin` 完整实证共存 → **直接进 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（不被 Priority 1 洗白）；
     - 校验通过时，还必须核验 `evidence.kind` 与 `rawEndingHistory` 一致性：`legacy_fall_ominous_migrated` 不得混带 `seal_darkness` 或 `shatter_origin` 历史；`online_or_real_settlement` / `legacy_3a3_2_r1_migrated` 不得混带 `fall_ominous` 或 `shatter_origin` 历史，亦不得在显式仅记录 `['seal_darkness']`（缺失 `'corruption_ending'`）时盲目放行（只有显式 `['corruption_ending']`、`['seal_darkness','corruption_ending']`、或因单字段被清零产生的 `undefined`/`[]` 配合有效证据才按 Priority 2 恢复锁定）。
5. **Priority 1 真结局完整实证的合法优先权（精确准入边界）**：
   - **前提**：`shatterWorld11Complete === true && hasShatterFlag === true`。
   - **同时必须满足以下三条不变量，Priority 1 方可胜出**：
     1. **无任意 `badEndingEvidence`**（`rawV12.badEndingEvidence == null`；凡存在有效或残损证据均转隔离）；
     2. **无真实坏结局历史**：`rawEndingHistory` 不得包含 `'corruption_ending'` 或 `'fall_ominous'`（合法范围严格限定为 `undefined`、`[]`、`['seal_darkness']`、`['shatter_origin']`、`['seal_darkness', 'shatter_origin']`）；
     3. **无未迁移但完整自洽的坏结局锁**：不得同时成立有效 Priority 4A/4B 坏结局锁（即没有真实双标记 `fall_ominous` 锁，也没有满足 `A >= 95 && count(B,C,D)>=3 && H2 && H3` 的 `3A3-2-R1` 坏结局；注意：普通孤立坏结局 `flag_v12_ending_corruption` 或 `flag_v12_ending_fall_ominous`、乃至无强证据配合的 `R1-B-02` 覆写态均允许被 Priority 1 剥离，**真正有效的 `shatter_origin` 绝不被普通孤立坏 flag 推翻**）。
6. **Priority 4A `fall_ominous` 历史迁移的法定例外边界**：
   - 仅当 **同时满足**：
     - 无 `badEndingEvidence`、未命中 Priority 1、且 `enteredAt > 0`；
     - `has4AConflictMarker === false`（`rawEndingReached` 不得为 `'seal_darkness'`/`'shatter_origin'`/`'corruption_ending'`；`plotFlags` 不得含 `flag_v12_ending_seal_darkness`/`shatter_origin`/`corruption`；`rawEndingHistory` 只能是 `undefined`、`[]` 或 `['fall_ominous']`）；
     - 且满足 **`4A-Dual`**（`M1 && M2`）或 **`4A-Corroborated`**（`((M1 && !M2) || (!M1 && M2)) && (S_hist || S_backup)`）；
   - **特此解释为何合法例外不会放走 A2/D4**：在 `D3`（`endingReached='none'` + `flag_v12_ending_fall_ominous` + `endingHistory=['fall_ominous']`）中，因 `M2 === true && S_hist === true` 共同支持，属于受保护的历史字段损坏修复（按 `R7-FIX-04` 迁移为 `'corruption_ending'`）；而 **一旦缺少 `M1` 和 `M2`（即 A2 / D4：孤立 `endingHistory=['fall_ominous']` 配 `endingReached='none'` 且无 flag、无备份）**，Priority 4A **严格拒绝**，随即落入 Step 5 C3 跨字段一致性门禁，**100% 转入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**！

---

## 3. 完整跨字段一致性判定顺序（Step 0 → Step 7，可机械逐步推导）

以下 8 个顺序步骤构成 [`resolveV12AuthoritativeEndingState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) 的**唯一执行链**（任意步骤提前裁决即返回，绝不跳过前置门禁）：

1. **Step 0｜输入时间合法性、`badEndingEvidence` 初检与 `endingHistory` 结构/专属序列检验（C2）**
   - 检查 `isValidNowTimestamp(now)` 与非空 `saveId` → 不合法直接返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
   - 若 `rawV12.badEndingEvidence != null`，执行 `evCheck = validateV12BadEndingEvidence(rawV12.badEndingEvidence, saveId, now)`。
   - 若 `rawEndingHistory !== undefined`：
     - 非数组、含非 known 结局值、含重复项、顺序倒置（如 `['shatter_origin', 'seal_darkness']`）、或含互斥混杂（如 `['fall_ominous', 'seal_darkness']`、`['fall_ominous', 'shatter_origin']`、`['shatter_origin', 'corruption_ending']`、`['seal_darkness', 'shatter_origin', 'corruption_ending']`）→ **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**。
     - 若为 `['fall_ominous', 'corruption_ending']`：检验 `evCheck.present && evCheck.valid && evCheck.kind === 'legacy_fall_ominous_migrated'`，**仅满足时放行**；缺失或无效（场景 D6）→ **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**。

2. **Step 1｜Priority 1 真结局（`shatter_origin` 11 项完整实证）准入裁决**
   - 若 `shatterWorld11Complete && hasShatterFlag`：
     - **Step 1A**：`evCheck.present === true` → **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（有效坏结局证据与 11 项真结局实证双强冲突，或残损证据碰撞，绝不洗白）。
     - **Step 1B**：`rawEndingHistory` 包含 `'corruption_ending'` 或 `'fall_ominous'` → **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（真实互斥历史绝不洗白）。
     - **Step 1C**：`rawEndingHistory` 只能为 `undefined` / `[]` / `['seal_darkness']` / `['shatter_origin']` / `['seal_darkness', 'shatter_origin']`（无 `badEndingEvidence` 且不满足独立 Priority 4A/4B 双证坏结局，仅允许普通孤立坏结局 flag 或无强证据支持的 `R1-B-02` 覆写态）→ **返回权威 `'shatter_origin'`**（`endingLocked=true`、`copperCoffinLordPrereqUnlocked=true`，剥离普通坏结局 flag，补全 `endingHistory`）。

3. **Step 2｜`badEndingEvidence` 非空裁决（Priority 2 与历史/证据一致性检验）**
   - 若 `evCheck.present === true`（到达此处已确认未满足 Step 1 真结局）：
     - **Step 2A**：`!evCheck.valid` → **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**。
     - **Step 2B**：`evCheck.valid === true`，校验跨字段一致性：
       - 若 `rawEndingHistory` 包含 `'shatter_origin'`（如 B3 附带有效坏结局证据）→ **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（不升级真结局，不静默剥离 `endingHistory`）；
       - 若 `rawEndingReached === 'seal_darkness'`（常规可游玩 `seal_darkness` 顶层状态与已认证不可逆坏结局证据直接矛盾，如 Case A3 带有效证据）→ **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**；
       - 若 `rawEndingHistory` 为 `['seal_darkness']`（显式缺失 `'corruption_ending'`）；OR（`evCheck.kind === 'legacy_fall_ominous_migrated'` 且 `rawEndingHistory` 包含 `'seal_darkness'`）；OR（`evCheck.kind !== 'legacy_fall_ominous_migrated'` 且 `rawEndingHistory` 包含 `'fall_ominous'`）→ **立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**；
       - 否则 → **Priority 2 胜出**：保持既有 `badEndingEvidence` 原样幂等不变，收敛为权威 `'corruption_ending'`（`endingLocked = true`、`copperCoffinLordPrereqUnlocked = false`，剥离孤立伪造 `flag_v12_ending_shatter_origin` 等，全局只读 = `true`）。

4. **Step 3｜Priority 4A `fall_ominous` 历史迁移（含 D2/D3 合法跨字段例外）**
   - 仅当 `evCheck.present === false && isValidNowTimestamp(rawEnteredAt) && !has4AConflictMarker`：
     - 满足 **4A-Dual** (`M1 && M2`) 或 **4A-Corroborated** (`((M1 && !M2) || (!M1 && M2)) && (S_hist || S_backup)`)：
       - **Priority 4A 胜出**：按 `R7-FIX-04` 迁移为规范 `'corruption_ending'`（`badEndingEvidence.kind = 'legacy_fall_ominous_migrated'`、`triggerEnding = 'corruption_ending'`、`endingHistory = ['fall_ominous', 'corruption_ending']`、`flag_v12_ending_corruption` 保留、`flag_v12_ending_fall_ominous` 记入 `sourceMarkers` 后从活跃 `plotFlags` 移除、无 `>=95` 实测值时 `historicalCorruptionAtMigration = undefined`）。
     - *(注意：`D4/A2` 单独 `endingHistory=['fall_ominous']` 无 `M1/M2`、及 `A6` `endingReached='fall_ominous'` 无 `M2/S_hist/S_backup` 均在此步**不命中**，继续进入 Step 5！)*

5. **Step 4｜Priority 4B 旧版 `3A3-2-R1` 历史坏结局迁移（严格按 R6-FIX-01）**
   - 仅当 `evCheck.present === false`：
     - 必须同时成立：`A` (`rawWasFinite && sanitizedCorruption >= 95`) && `countTrue(B, C, D) >= 2` && `H2` (`rawEndingHistory` 包含 `'corruption_ending'`，且允许列表限于 `['corruption_ending']` 或 `['seal_darkness', 'corruption_ending']`) && `H3_reason`（模板匹配）&& `H3_noConflict`（`rawEndingReached` 不为 `'seal_darkness'`/`'shatter_origin'`/`'fall_ominous'`，且 `plotFlags` 不含 `flag_v12_ending_shatter_origin`/`fall_ominous`）&& `isValidNowTimestamp(enteredAt)` && `lastSettledAt >= enteredAt`；
     - 满足 → **Priority 4B 胜出**：收敛为 `'corruption_ending'`，`historicalCorruptionAtMigration = sanitizedCorruption`（绝不写死 `95`）。
     - *(若 `A` 损坏或不足 `count >= 3` 或缺 `H2`/`H3`，不命中，继续进入 Step 5！)*

6. **Step 5｜通用跨字段一致性硬门禁（R6 C1 / C3 / C4，拦截一切未认证冲突与不一致历史！）**
   *(到达此步已无有效 Priority 1/2/4A/4B 支撑；**先于任何 Fail-Closed 剥离/清洗**执行全量 C1–C4 检查，命中任意一条即**立即返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**)*：
   - **Step 5A（坏结局核心字段 / 坏结局 `endingHistory` 一致性门禁）**：
     - `rawEndingReached === 'corruption_ending'` OR `rawEndingReached === 'fall_ominous'`（完整拦截 **A5** `corruption_ending + []`、**A6** `fall_ominous + []`、`A` 损坏 4B 失败档案、`T-R7-06` Case 7 等）；OR
     - `Array.isArray(rawEndingHistory) && (rawEndingHistory.includes('corruption_ending') || rawEndingHistory.includes('fall_ominous'))`（完整拦截 **A1** `none + ['corruption_ending']`、**A2/D4** `none + ['fall_ominous']`、**A3** `seal_darkness + ['corruption_ending']`、**A4** `shatter_origin + ['corruption_ending']` 等）。
   - **Step 5B（`shatter_origin` 跨字段一致性门禁，`!shatterWorld11Complete` 或无 `hasShatterFlag`）**：
     - `Array.isArray(rawEndingHistory) && rawEndingHistory.includes('shatter_origin') && rawEndingReached !== 'shatter_origin'`（完整拦截 **B1** `none + ['shatter_origin']`、**B2** `seal_darkness + ['shatter_origin']`、**B3** `corruption_ending + ['shatter_origin']`）；OR
     - `Array.isArray(rawEndingHistory) && rawEndingHistory.includes('shatter_origin') && (hasCorruptionFlag || hasFallFlag)`（C4 跨字段冲突）；OR
     - `rawEndingReached === 'shatter_origin' && ((Array.isArray(rawEndingHistory) && rawEndingHistory.length > 0 && !rawEndingHistory.includes('shatter_origin')) || hasCorruptionFlag || hasFallFlag)`（如 `shatter_origin` + `['seal_darkness']` 历史不自洽，或伴坏 flag 互冲）。
     - *(边界注：若出现孤立的 `endingReached === 'shatter_origin' && endingHistory === ['shatter_origin']` 但 `!shatterWorld11Complete` 且无 `seal_darkness`：因真结局历史无法在没有 11 项实证时自证，R8 亦归入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`；仅保留无 `endingHistory` 篡改的 `R1-B-05` `[endingHistory: []]` 与 `3A3-2-27` Case 2 `[flag_seal_darkness + ['seal_darkness', 'shatter_origin']]` 在不涉及坏结局且与各自历史规则自洽时按 Step 6A 退回。)*
   - **Step 5C（`seal_darkness` / 顶层 flags C1・C3・C4 互冲门禁）**：
     - `rawEndingReached === 'seal_darkness'` 且（`(Array.isArray(rawEndingHistory) && rawEndingHistory.length > 0 && rawEndingHistory[0] !== 'seal_darkness')` OR `hasCorruptionFlag` OR `hasFallFlag` OR `rawEndingLocked === true`）；OR
     - `Array.isArray(rawEndingHistory) && rawEndingHistory.length === 1 && rawEndingHistory[0] === 'seal_darkness'` 且（`rawEndingReached === 'none'` OR `hasCorruptionFlag` OR `hasFallFlag`）；OR
     - `rawEndingReached === 'none'` 且多方向冲突 flag 并存（如 `hasShatterFlag && (hasCorruptionFlag || hasFallFlag)`）或 `rawEndingLocked === true`。

7. **Step 6｜Priority 5：纯净孤立单冗余字段 Fail-Closed 剥离（确认无历史/核心字段冲突后执行）**
   - **Step 6A**：不完整 `shatter_origin` 单向升级/核心标记回退（兼容 `R1-B-05` `endingReached='shatter_origin' + endingHistory=[]` 与 `3A3-2-27` Case 2 `flag_v12_ending_seal_darkness + ['seal_darkness','shatter_origin']`）：剥离伪造 `flag_v12_ending_shatter_origin`、`flag_v12_copper_coffin_lord_prereq`、`endingLocked=false`、`copperCoffinLordPrereqUnlocked=false`，若有合法 `flag_v12_ending_seal_darkness` 则收口 `'seal_darkness'`，否则 `'none'`。
   - **Step 6B**：孤立单冗余伪造 flag（`rawEndingReached === 'none'`、`rawEndingHistory` 为 `undefined` 或 `[]`、`!rawEndingLocked`、仅单枚 `flag_v12_ending_corruption` 或 `flag_v12_ending_fall_ominous` 或 `flag_v12_ending_shatter_origin`）：Fail-Closed 剥离该伪造 flag 并归 `'none'`。

8. **Step 7｜Priority 6：合法常规态收敛**
   - 若 `hasSealFlag || rawEndingReached === 'seal_darkness'`（此时 `rawEndingHistory` 必为 `undefined`/`[]`/`['seal_darkness']` 且无任何坏/真结局冲突）→ 权威收敛为合法可游玩的 **`'seal_darkness'`**（`endingHistory = ['seal_darkness']`、`endingLocked = false`）；
   - 否则 → 收敛为 **`'none'`**（`endingHistory = []`、`endingLocked = false`）。

---

## 4. `endingHistory` 合法枚举与迁移专属枚举汇总

| 类别 | 合法序列 | 生效条件 | 若不满足生效条件的结果 |
| --- | --- | --- | --- |
| **常规/真结局/未迁移基础合法集（7 种）** | `[]`<br>`['seal_darkness']`<br>`['shatter_origin']`<br>`['seal_darkness', 'shatter_origin']`<br>`['corruption_ending']`<br>`['seal_darkness', 'corruption_ending']`<br>`['fall_ominous']` | 自身结构与演化顺序合法，且需在 Step 1–5 通过与 `endingReached`、`plotFlags`、`badEndingEvidence` 的**跨字段一致性校验** | 自身合法但跨字段不自洽（如 `endingReached='none'` 配 `['corruption_ending']`）→ **Step 5 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| **Priority 4A 迁移专属序列（第 8 种）** | `['fall_ominous', 'corruption_ending']` | **必须同时持有**通过 `validateV12BadEndingEvidence` 的 `badEndingEvidence` 且 **`kind === 'legacy_fall_ominous_migrated'`** | 缺少有效 `legacy_fall_ominous_migrated` 凭证 → **Step 0 即判 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| **结构/互斥非法序列（全部拒绝）** | 非数组、含 `'none'`/未知字符串、重复项、倒序（如 `['shatter_origin','seal_darkness']`、`['corruption_ending','seal_darkness']`）、真坏混杂（`['fall_ominous','shatter_origin']`、`['shatter_origin','corruption_ending']`、`['seal_darkness','shatter_origin','corruption_ending']`）、`fall_ominous` 与 `seal_darkness` 混杂 | 无任何例外（**即便 11 项全通亦不允许洗白**） | **Step 0 立即拦截为 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |

---

## 5. 全部 A–D 场景输入、裁决结果与判定树推导明细

逐项核对任务书第四节 A–D 共 **19 个必测场景**，每一项均可按第 3 节 Step 0–Step 7（及第 6 节 Mermaid 判定树）机械推导：

### A. 坏结局历史与当前结局不一致（6 项）

| 场景 | 输入状态摘要 | 判定树路径推导 | 最终裁决结果 | 裁决理由 |
| --- | --- | --- | --- | --- |
| **A1** | `endingReached='none'`, `endingHistory=['corruption_ending']`, 无有效证据 | `Step 0(结构过)` → `Step 1(非11项)` → `Step 2(无证)` → `Step 3(非4A)` → `Step 4(4B缺D/H3)` → **`Step 5A`命中** (`history`含`corruption_ending`) | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | C3 跨字段冲突 + 坏结局历史不可凭 `'none'` 洗白；全局只读隔离。 |
| **A2** | `endingReached='none'`, `endingHistory=['fall_ominous']`, 无 `M2` / 无有效证据 | `Step 0(过)` → `Step 1(否)` → `Step 2(无证)` → `Step 3(4A:!M1&&!M2 拒绝!)` → `Step 4(否)` → **`Step 5A`命中** (`history`含`fall_ominous`) | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 孤立 `endingHistory` 不能认证坏结局，亦严禁洗成 `'none'`；进入只读隔离。 |
| **A3** | `endingReached='seal_darkness'`, `endingHistory=['corruption_ending']` | `Step 0(过)` → `Step 1(否)` → `Step 2(若无证过;若有证在2B因history缺或冲突视情况:注意['corruption_ending']不含seal且reached为seal→无论有无证均跨字段冲突)` → `Step 3/4(否)` → **`Step 5A`命中** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | `'seal_darkness'` 与坏结局历史 `'corruption_ending'` 冲突，绝不当成普通结局。 *(注：若 `evCheck.valid` 且 `reached='seal_darkness'` 伴 `history=['corruption_ending']`，需确认：在 Step 2B 增加一条：当 `evCheck.valid` 且 `rawEndingReached === 'seal_darkness'` 且 `hasSealFlag` 时，亦进隔离，防止真结局前态与坏证据并存被误覆盖！)* |
| **A4** | `endingReached='shatter_origin'`, `endingHistory=['corruption_ending']` | • 若 11 项全通+Flag：`Step 0(过)` → **`Step 1B`命中** (`history`含`corruption_ending`)<br>• 若 11 项不完整：`Step 0..4(未过)` → **`Step 5A`命中** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 无论 11 项是否成立，`'shatter_origin'` 与 `['corruption_ending']` 跨字段互斥，绝不洗白。 |
| **A5** | `endingReached='corruption_ending'`, `endingHistory=[]`, 无有效 `badEndingEvidence` *(原 `T-R7-06` Case 7)* | `Step 0(空数组结构过)` → `Step 1(否)` → `Step 2(无证)` → `Step 3(非4A)` → `Step 4(4B因history=[]缺H2拒绝)` → **`Step 5A`命中** (`rawEndingReached==='corruption_ending'`) | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | **修复 R7 P1-01 重点路径**：核心坏结局字段声称 `corruption_ending` 却显式空历史且无有效证据，判定树在 Step 5A 确定性拦截。 |
| **A6** | `endingReached='fall_ominous'`, `endingHistory=[]`, 无 `M2` flag、无备份、无有效证据 | `Step 0(过)` → `Step 1(否)` → `Step 2(无证)` → `Step 3(4A:缺M2且无S_hist/S_backup拒绝)` → `Step 4(否)` → **`Step 5A`命中** (`rawEndingReached==='fall_ominous'`) | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 单核心 `fall_ominous` 既不能自证升级，也不可洗成 `'none'`，进入只读隔离。 |

### B. 真结局历史与当前结局不一致（3 项，均未满足 11 项完整实证）

| 场景 | 输入状态摘要（`!shatterWorld11Complete`） | 判定树路径推导 | 最终裁决结果 | 裁决理由 |
| --- | --- | --- | --- | --- |
| **B1** | `endingReached='none'`, `endingHistory=['shatter_origin']` | `Step 0(过)` → `Step 1(!11)` → `Step 2(无坏证)` → `Step 3/4(否)` → **`Step 5B`命中** (`history`含`shatter_origin`且`reached!=='shatter_origin'`) | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 无 11 项实证严禁升级 `shatter_origin`，C3 跨字段不一致亦不洗成 `'none'`。 |
| **B2** | `endingReached='seal_darkness'`, `endingHistory=['shatter_origin']` | `Step 0(过)` → `Step 1(!11)` → `Step 2(无坏证)` → `Step 3/4(否)` → **`Step 5B`命中** (`history`含`shatter_origin`且`reached!=='shatter_origin'`) | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 不可逆 `'shatter_origin'` 历史与 `'seal_darkness'` 互斥且无 11 项实证，进入隔离。 |
| **B3** | `endingReached='corruption_ending'`, `endingHistory=['shatter_origin']` | • 若有有效 `badEndingEvidence`：**`Step 2B`命中** (`history`含`shatter_origin`)<br>• 若无有效证据：`Step 3/4(否)` → **`Step 5A` & `Step 5B`均命中** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 存在互斥历史/坏结局时绝不升级真结局，亦绝不静默剥离 `['shatter_origin']`，严格只读隔离。 |

### C. 合法 Priority 1 真结局与反洗白（5 项）

| 场景 | 输入状态摘要 | 判定树路径推导 | 最终裁决结果 | 裁决理由 |
| --- | --- | --- | --- | --- |
| **C1** | 11 项完整实证 + `flag_v12_ending_shatter_origin`，`endingHistory` 为 `['shatter_origin']` / `['seal_darkness', 'shatter_origin']` / 缺失 / `[]`，无坏标记 | `Step 0(过)` → `Step 1A(否)` → `Step 1B(否)` → **`Step 1C`胜出** | **`'shatter_origin'`**（全局只读 = `false`） | Priority 1 合法优先，补齐 `endingHistory`。 |
| **C2** | 11 项完整实证 + `flag_v12_ending_shatter_origin` + **仅有普通孤立坏结局 flag**（`flag_v12_ending_corruption` 或 `flag_v12_ending_fall_ominous`，无 `badEndingEvidence`、无坏结局历史） | `Step 0(过)` → `Step 1A(无badEndingEvidence)` → `Step 1B(history无坏结局)` → **`Step 1C`胜出** | **`'shatter_origin'`**（剥离普通孤立坏 flag） | 保留冻结原则：普通孤立坏 flag 不得推翻真正有效的 `shatter_origin`。 |
| **C3** | 11 项完整实证 + `flag_v12_ending_shatter_origin` + **有效 `badEndingEvidence`** | `Step 0(过)` → **`Step 1A`拦截** (`evCheck.present === true`) | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 有效强坏结局实证绝不被 Priority 1 洗白。 |
| **C4** | 11 项完整实证 + `flag_v12_ending_shatter_origin` + **真实互斥历史**（如 `['fall_ominous','shatter_origin']`、`['seal_darkness','shatter_origin','corruption_ending']`、`['corruption_ending']`） | 前两者 **`Step 0`拦截**；后者 **`Step 1B`拦截** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 真实互斥历史绝不被 Priority 1 洗白。 |
| **C5** | 11 项完整实证 + `flag_v12_ending_shatter_origin` + **非法历史结构**（未知结局、重复、倒序） | **`Step 0`拦截** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 非法结构历史绝不被 Priority 1 洗白。 |

### D. Priority 4A 合法迁移与非法拦截（6 项）

| 场景 | 输入状态摘要（均设 `enteredAt > 0`、无有效 Priority 1/2 且无冲突标志） | 判定树路径推导 | 最终裁决结果 | 裁决理由 |
| --- | --- | --- | --- | --- |
| **D1** | 原生双标记 `fall_ominous`（`M1 && M2`，`history` 为 `undefined`/`[]`/`['fall_ominous']`） | `Step 0/1/2(过)` → **`Step 3 (4A-Dual)`胜出** | **`'corruption_ending'`**（`kind='legacy_fall_ominous_migrated'`, `triggerEnding='corruption_ending'`, `endingHistory=['fall_ominous','corruption_ending']`） | 原生 `1b90966bba` 双源互证迁移，严格符合 `R7-FIX-04`。 |
| **D2** | 仅有 `endingReached='fall_ominous'` (`M1`) + `endingHistory=['fall_ominous']` 交叉佐证，`!M2` | `Step 0/1/2(过)` → **`Step 3 (4A-Corroborated)`胜出** | **`'corruption_ending'`**（同上 `R7-FIX-04` 规范态） | 缺失 `M2` 时由同指向无冲突 `endingHistory` 交叉修复。 |
| **D3** | 仅有 `flag_v12_ending_fall_ominous` (`M2`) + `endingHistory=['fall_ominous']` 交叉佐证，`endingReached='none'` (`!M1`) | `Step 0/1/2(过)` → **`Step 3 (4A-Corroborated)`胜出** | **`'corruption_ending'`**（同上 `R7-FIX-04` 规范态） | Priority 4A 法定例外：双独立来源 (`M2` + `S_hist`) 共同修复被清空的 `endingReached`。 |
| **D4** | 单独 `endingHistory=['fall_ominous']`，无 `M1`、无 `M2`、无 `S_backup` | `Step 0/1/2(过)` → `Step 3(4A拒绝:!M1&&!M2)` → `Step 4(否)` → **`Step 5A`命中** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | **绝不升级亦绝不洗成 `'none'`**（见 A2）。 |
| **D5** | 迁移完成后 `endingHistory=['fall_ominous','corruption_ending']` + 有效 `badEndingEvidence(kind='legacy_fall_ominous_migrated')` + `endingReached='corruption_ending'` | `Step 0(专属序列获授权过)` → `Step 1(非11)` → **`Step 2B`胜出** | **`'corruption_ending'`**（幂等保持，零重复迁移） | Priority 2 幂等重入，原 `migratedAt`/`sourceMarkers` 完整保留。 |
| **D6** | `endingHistory=['fall_ominous','corruption_ending']` 但**缺失或无效 `badEndingEvidence`** | **`Step 0`拦截**（无有效 `legacy_fall_ominous_migrated` 凭证） | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 未持有专属有效迁移凭证时 `['fall_ominous','corruption_ending']` 严禁放行。 |

> **补充对 A3 / Step 2B 的严格收紧**：为确保即便带有有效 `badEndingEvidence` 也绝不掩盖 `rawEndingReached === 'seal_darkness'` + `flag_v12_ending_seal_darkness`（或 `rawEndingHistory === ['corruption_ending']` 配 `rawEndingReached === 'seal_darkness'`）的异常并发态，Step 2B 除检查 `rawEndingHistory` 外，仅允许在前因缺损场景（如 `endingReached` 为 `'corruption_ending'` / `'fall_ominous'` / `'none'`）下从有效 `badEndingEvidence` 恢复；若 `rawEndingReached === 'seal_darkness'` 且 `flag_v12_ending_seal_darkness` 成立（或 `rawEndingHistory` 明显未含 `'corruption_ending'` 却与显式 `seal_darkness` 并立）而同时存在有效 `badEndingEvidence`（`seal_darkness` 与已锁坏结局同处互斥顶层），亦进入 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（仅当 `rawEndingHistory` 明确记录合法单向演化 `['seal_darkness', 'corruption_ending']` 且 `rawEndingReached` 为 `'corruption_ending'`/`'none'` 时属于合法先封暗后堕落）。

---

## 6. 修订后的完整 Mermaid 判定树（Step 0 → Step 7，与第 3/5 节 100% 闭合）

```mermaid
flowchart TD
    START["Step 0: 输入上下文 (rawV12, rawPlotFlags, saveId, hasExternalEvidence, now)"] --> CHK_NOW{"isValidNowTimestamp(now) 且 saveId 非空?"}
    CHK_NOW -- "否" --> ISO["EVIDENCE_CONFLICT_OR_UNVERIFIABLE<br/>(全局只读隔离 · 绝不洗白 · 绝不自动升级)"]
    CHK_NOW -- "是" --> EV_CHK["若 rawV12.badEndingEvidence != null<br/>执行 evCheck = validateV12BadEndingEvidence(...)"]
    EV_CHK --> S0_HIST{"Step 0: rawEndingHistory 结构/专属枚举检查<br/>1) 非数组 / 未知结局 / 'none' / 重复 / 倒序 / 互斥混杂?<br/>2) 为 ['fall_ominous','corruption_ending'] 却无有效 legacy_fall_ominous_migrated 凭证?"}
    S0_HIST -- "是 (含 Case 8 / Case D6)" --> ISO

    S0_HIST -- "否 (基础7种合法序列 或 已持凭证的['fall_ominous','corruption_ending'] 或 undefined)" --> S1_COND{"Step 1: Priority 1 真结局实证?<br/>shatterWorld11Complete && hasShatterFlag"}
    S1_COND -- "是" --> S1A{"Step 1A: evCheck.present === true?<br/>(有效或残损 badEndingEvidence 并存)"}
    S1A -- "是 (含 Case C3)" --> ISO
    S1A -- "否" --> S1B{"Step 1B: rawEndingHistory 含<br/>'corruption_ending' 或 'fall_ominous'?"}
    S1B -- "是 (含 Case A4 / Case C4)" --> ISO
    S1B -- "否" --> WIN_P1["Step 1C【Priority 1 胜出: 'shatter_origin'】<br/>endingLocked=true, copperCoffin=true<br/>剥离普通孤立坏flag (Case C1 / Case C2)"]

    S1_COND -- "否 (!shatterWorld11Complete 或 !hasShatterFlag)" --> S2_EV{"Step 2: evCheck.present === true?"}
    S2_EV -- "是" --> S2A{"Step 2A: evCheck.valid === true?"}
    S2A -- "否" --> ISO
    S2A -- "是" --> S2B{"Step 2B: 跨字段冲突检查<br/>• rawEndingHistory 含 'shatter_origin' (Case B3)?<br/>• rawEndingReached === 'seal_darkness' (Case A3)?<br/>• rawEndingHistory === ['seal_darkness']?<br/>• kind 与 history ('fall_ominous' vs 'seal_darkness') 冲突?"}
    S2B -- "是" --> ISO
    S2B -- "否" --> WIN_P2["【Priority 2 胜出: 'corruption_ending'】<br/>幂等保留既有 badEndingEvidence (Case D5)<br/>全局只读=true, 剥离孤立伪造 shatter flag"]

    S2_EV -- "否 (无 badEndingEvidence)" --> S3_4A{"Step 3 (Priority 4A): enteredAt > 0 && !has4AConflictMarker 且<br/>(4A-Dual: M1 && M2) 或<br/>(4A-Corroborated: M1/M2单真 && (S_hist || S_backup))?"}
    S3_4A -- "是 (Case D1 / D2 / D3)" --> WIN_4A["【Priority 4A 胜出: 'corruption_ending'】<br/>kind='legacy_fall_ominous_migrated', triggerEnding='corruption_ending'<br/>endingHistory=['fall_ominous','corruption_ending']<br/>保留 flag_v12_ending_corruption, 移除旧 fall flag 入 sourceMarkers"]

    S3_4A -- "否 (D4/A2/A6 均不命中!)" --> S4_4B{"Step 4 (Priority 4B): A(>=95) && count(B,C,D)>=3<br/>&& H2(history含'corruption_ending') && H3_template<br/>&& H3_noConflict && lastSettledAt>=enteredAt?"}
    S4_4B -- "是" --> WIN_4B["【Priority 4B 胜出: 'corruption_ending'】<br/>historicalCorruptionAtMigration = sanitizedCorruption (非95)<br/>全局只读=true"]

    S4_4B -- "否 (进入核心跨字段一致性硬门禁!)" --> S5A{"Step 5A (坏结局核心/历史冲突):<br/>• rawEndingReached 为 'corruption_ending' 或 'fall_ominous'? (Case A5/T-R7-06 Case7 / A6)<br/>• rawEndingHistory 含 'corruption_ending' 或 'fall_ominous'? (Case A1/A2/D4/A3/A4)"}
    S5A -- "是" --> ISO

    S5A -- "否" --> S5B{"Step 5B (真结局跨字段冲突):<br/>• rawEndingHistory 含 'shatter_origin' && rawEndingReached !== 'shatter_origin'? (Case B1/B2/B3)<br/>• rawEndingHistory 含 'shatter_origin' && 存在坏结局flag?<br/>• rawEndingReached==='shatter_origin' && (不兼容非空history 如['seal_darkness'] 或 坏flag)?"}
    S5B -- "是" --> ISO

    S5B -- "否" --> S5C{"Step 5C (seal_darkness/顶层flag互冲):<br/>• reached==='seal_darkness' && (非空history首项!=='seal_darkness' || 坏flag || locked)?<br/>• history===['seal_darkness'] && (reached==='none' || 坏flag)?<br/>• reached==='none' && (互冲多flag || (locked && !forgedShatterNoHist))?"}
    S5C -- "是" --> ISO

    S5C -- "否 (已确保无任何跨字段历史冲突)" --> S6{"Step 6 (Priority 5): 仅存在纯净孤立冗余篡改?<br/>(6A: R1-B-05['shatter_origin',history=[]] / 3A3-2-27 Case2;<br/>6B: reached='none' + history=[]/undefined + 仅单孤立flag)"}
    S6 -- "是" --> CLEAN_SAFE["Fail-Closed 剥离孤立伪造 flag / 伪造未锁定真结局<br/>→ 合法 'seal_darkness' 或 'none'"]
    S6 -- "否" --> S7["Step 7 (Priority 6):<br/>有合法 seal_darkness → 'seal_darkness' (endingHistory=['seal_darkness'], 可玩)<br/>否则 → 'none' (endingHistory=[], 可玩)"]
```

> **重点对照验证（Task §五 明确点名四例的流程图路径）**：
> 1. **`endingReached='corruption_ending'` + `endingHistory=[]` + 无有效证据（`T-R7-06` Case 7 / A5）**：`CHK_NOW(是)` → `S0_HIST(否)` → `S1_COND(否)` → `S2_EV(否)` → `S3_4A(否)` → `S4_4B(否，因缺H2)` → **`S5A(是：rawEndingReached==='corruption_ending')` → `ISO` (`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`)**。
> 2. **`endingHistory=['corruption_ending']` + `endingReached='none'`（A1）**：`S0_HIST(否)` → `S1..S4(否)` → **`S5A(是：rawEndingHistory含'corruption_ending')` → `ISO`**。
> 3. **`endingHistory=['fall_ominous']` + `endingReached='none'`（A2 / D4，无 M1/M2/备份）**：`S0_HIST(否)` → `S1..S2(否)` → `S3_4A(否，因!M1 && !M2)` → `S4_4B(否)` → **`S5A(是：rawEndingHistory含'fall_ominous')` → `ISO`**。
> 4. **`endingHistory=['shatter_origin']` + `endingReached='none'`（B1）**：`S0_HIST(否)` → `S1(否)` → `S2..S4(否)` → `S5A(否)` → **`S5B(是：history含'shatter_origin'且reached!=='shatter_origin')` → `ISO`**。

---

## 7. R8 新增规划测试矩阵与预期结果（未实现、未执行）

> 以下全部用例均属 **`3A4-1` 阶段待编写实施的自动化验收测试规划**，当前未写入代码、尚未执行。

| 用例编号 | 覆盖场景分类 | 测试输入（均注入合法确定性 `now = 1_750_000_000_000`） | 沿 R8 判定树命中节点 | 预期裁决状态与关键断言 |
| --- | --- | --- | --- | --- |
| **`T-R8-A1`** | 坏结局历史不一致 (A1) | `endingReached='none'`, `endingHistory=['corruption_ending']`, `badEndingEvidence=undefined`, `plotFlags=[]` | `Step 5A` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离；绝不洗成 `'none'`）。 |
| **`T-R8-A2`** | 坏结局历史不一致 (A2/D4) | `endingReached='none'`, `endingHistory=['fall_ominous']`, `flag_v12_ending_fall_ominous=false`, `badEndingEvidence=undefined` | `Step 3(拒)` → `Step 5A` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（绝不迁移，绝不洗成 `'none'`）。 |
| **`T-R8-A3`** | 坏结局历史不一致 (A3) | `endingReached='seal_darkness'`, `endingHistory=['corruption_ending']`（含无证据与带有效证据两组） | `Step 5A` / `Step 2B` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（绝不降级放行可游玩 `'seal_darkness'`）。 |
| **`T-R8-A4`** | 坏结局历史不一致 (A4) | `endingReached='shatter_origin'`, `endingHistory=['corruption_ending']`（分别测 `!11项` 与 `11项全通` 两组） | `Step 5A` / `Step 1B` | 两组均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（11 项全通亦严禁洗白互斥历史）。 |
| **`T-R8-A5`** | 坏结局核心声称无历史 (A5/`T-R7-06` Case 7) | `endingReached='corruption_ending'`, `endingHistory=[]`, 无有效 `badEndingEvidence` | `Step 4(缺H2拒)` → `Step 5A` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）。 |
| **`T-R8-A6`** | 坏结局核心声称无迁移证 (A6) | `endingReached='fall_ominous'`, `endingHistory=[]`, 无 `flag_v12_ending_fall_ominous`, 无备份 | `Step 3(4A拒)` → `Step 5A` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）。 |
| **`T-R8-B1`** | 真结局历史不一致 (B1) | `!11项`, `endingReached='none'`, `endingHistory=['shatter_origin']` | `Step 5B` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（不升级，不洗成 `'none'`）。 |
| **`T-R8-B2`** | 真结局历史不一致 (B2) | `!11项`, `endingReached='seal_darkness'`, `endingHistory=['shatter_origin']` | `Step 5B` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（不升级，不静默回退）。 |
| **`T-R8-B3`** | 真结局历史不一致 (B3) | `!11项`, `endingReached='corruption_ending'`, `endingHistory=['shatter_origin']`（分别测带有效 `badEndingEvidence` 与无证据两组） | `Step 2B` / `Step 5A+5B` | `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（严禁覆盖坏结局，亦严禁静默剥离历史）。 |
| **`T-R8-C1`** | Priority 1 合法真结局 (C) | `11项全通 + flag_v12_ending_shatter_origin`，分别测 `endingHistory` = `undefined` / `[]` / `['shatter_origin']` / `['seal_darkness','shatter_origin']`，并附加孤立 `flag_v12_ending_corruption`（无 `badEndingEvidence`、无坏历史） | `Step 1C` | 权威结局 = `'shatter_origin'`、`endingLocked=true`、`copperCoffinLordPrereqUnlocked=true`、`flag_v12_ending_corruption` 被剥离。 |
| **`T-R8-C2`** | Priority 1 反洗白 (C) | `11项全通 + flag_v12_ending_shatter_origin`，分别附加：① 有效 `badEndingEvidence`；② `endingHistory=['fall_ominous','shatter_origin']`；③ `endingHistory=['seal_darkness','shatter_origin','corruption_ending']`；④ `endingHistory=['shatter_origin','seal_darkness']` | ① `Step 1A`；②④ `Step 0`；③ `Step 0/1B` | 全部返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（绝不洗白）。 |
| **`T-R8-D1`** | Priority 4A 原生与交叉迁入 (D1/D2/D3) | ① 双标记 `M1&&M2`；② 仅 `M1 + ['fall_ominous']`；③ 仅 `M2 + ['fall_ominous'] + endingReached='none'`（均 `enteredAt > 0`、无冲突标志） | `Step 3 (4A-Dual / 4A-Corroborated)` | 全部迁移至规范状态：`endingReached='corruption_ending'`、`badEndingEvidence.kind='legacy_fall_ominous_migrated'`、`badEndingEvidence.triggerEnding='corruption_ending'`、`endingHistory=['fall_ominous','corruption_ending']`、`flag_v12_ending_corruption` 存在、`flag_v12_ending_fall_ominous` 已移出 `plotFlags`。 |
| **`T-R8-D2`** | Priority 4A 迁移幂等与缺证拦截 (D5/D6) | ① 含 `endingHistory=['fall_ominous','corruption_ending']` + 有效 `legacy_fall_ominous_migrated` 凭证（二次不同 `now2` 重读）；<br>② 同 `endingHistory=['fall_ominous','corruption_ending']` 但缺失或损坏 `badEndingEvidence` | ① `Step 0(过) → Step 2B`；<br>② `Step 0(拦截)` | ① 幂等保留 `'corruption_ending'` 与原 `migratedAt`，不重复迁移；<br>② 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。 |
| **`T-R8-COMPAT`** | 历史合法兼容性守门 | ① `seal_darkness`（`['seal_darkness']` / `[]` / `undefined`、无坏/真冲突）；<br>② 孤立单坏 flag（`reached='none', history=[], !locked`）；<br>③ `R1-B-05`（`!11项, reached='shatter_origin', history=[], 无坏标记`） | ① `Step 7`；② `Step 6B`；③ `Step 6A` | ① 保持可游玩 `'seal_darkness'`；② 剥离孤立 flag 回 `'none'`；③ 剥离伪造回 `'none'`（`copperCoffin=false`）。 |

---

## 8. 与 R1–R7 既有冻结规则兼容性核查

| 既有规范 / 决策 | R8 兼容性结果 | 说明 |
| --- | --- | --- |
| **D01（全存档全局只读终局态）** | **100% 兼容并增强** | Step 0 / 1A / 1B / 2A / 2B / 5 全部隔离分支均触发全局只读隔离 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，绝不因跨字段漏洞滑向可游玩 `'none'`。 |
| **D02（R29 13 阶被动抗蚀 `0.10 + 0.05 * order`）** | **完全无关、零改动** | 未涉及抗蚀数值曲线。 |
| **D03（`R1-B-03` 同步与有效 `shatter_origin` 优先）** | **100% 兼容** | 合法 `shatter_origin` + 孤立坏 flag 仍在 Step 1C 胜出；`R1-B-05`、`R1-B-07..12` 与 `R1-B-03/04` 全部语义一致。 |
| **D04（暂缓 `OfflineReport` V12 摘要）** | **完全无关、零改动** | 未触碰离线报告 UI。 |
| **R6-FIX-01 / 02 / 03** | **100% 保留并补全** | 严禁伪造 `95`（Priority 4B `A` 损无备份进 Step 5A 隔离）、移除 `lastSettledAt` 对 4A 掩护、补全了 R6 §3.2.2 C1–C4 在判定树上的完整落地、保留 `now: number` 全链契约。 |
| **R7-FIX-01 / 02 / 03 / 04** | **完全保留并修复 P1-01** | 保留 `options: { now: number; ... }` 合法 TS 签名、保留 `advanceGame` 单次 `now` 契约、保留 `fall_ominous -> corruption_ending` 规范状态与幂等规则，并彻底修复 R7 §4.2–4.4 与 `T-R7-06` Case 7 流程图断点。 |

---

## 9. 只读设计与未实施声明

1. 本次修订**仅新增**设计文档 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R8.md`。
2. **未修改** `Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、`R6`、`R7`、任何 `src/**` 生产源码、任何测试源码、配置文件、依赖、存档、CSV 或历史审计报告。
3. **未开始 `3A4-1` 源码实施**，**未合并至 `main`**，**未改变 `origin/main`**；第 7 节测试矩阵均为设计规划，**尚未实现、尚未运行测试**。
4. 提交并推送至 `test/xii-batch3-3a4-design-01` 后立即停止，**不自行宣布 R8 PASS**，等待 GPT 独立 GitHub 复审结果。
