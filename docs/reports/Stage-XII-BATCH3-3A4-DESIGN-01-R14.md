# Stage XII-BATCH3-3A4-DESIGN-01-R14｜Legacy 迁移历史匹配规则最终闭合

> 文档性质：**只读设计闭合补充报告**（处理 GPT 对 R13 独立复审提出的唯一 `P2-01` 与 1 处文档数字勘误；不重新设计 Priority 1/2/4A/4B 优先级，不修改 R10 16 组真值表，不修改 `DESIGN-01` / `R1`–`R13`、任何 `src/**` 生产源码、测试源码、配置、依赖、存档或 CSV；不进入 `3A4-1` 源码实施）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 固定父提交（R13）：`28e4d311e6edf702557813c6f7c0559ce918dd99`
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`–`R13`

---

## 1. 任务定位与勘误说明

1. **核心任务（`P2-01`）**：在 [`Stage-XII-BATCH3-3A4-DESIGN-01-R13.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R13.md#L144-L197) 将 `legacy_fall_ominous_migrated` 测试拆分为 Step 2A 与 Step 2B 后，正式闭合 **Step 2B 对 `kind === 'legacy_fall_ominous_migrated'` 在各类 `endingHistory`（合法迁移历史、显式历史起源冲突、显式空历史 `[]`、缺失历史 `undefined` 及其他混合冲突）与所有 R1 `kind` 间的完整跨字段匹配规则**。
2. **文档准确性勘误（仅在本 R14 记录，原文保持零修改）**：
   - R13 §2.2 第 2 条对标准 `online_corruption_100` 夹具字符串 `'在第十二卷【原初祭坛】在线侵蚀达到 100，触发不可逆侵蚀坏结局。'` 的长度描述曾误写为 `34`；
   - 经 Node.js JavaScript UTF-16 `string.length` 实测确认，其实际长度为 **`33`**（仍严格满足 `<= 240` 与 R1 前缀/语义约束）。

---

## 2. Step 2A 与 Step 2B 的严格职责边界

在进入本规则前（前提：已通过 Step 0 的 `now` / `endingHistory` 结构合法性与专属迁移历史门禁，且未进入/未命中 Step 1 Priority 1 胜出条件）：

| 检查阶段 | 职责定位 | 允许读取的信息 | 失败语义 |
| --- | --- | :--- | --- |
| **Step 2A** | **`badEndingEvidence` 证据结构与前因有效性检验**（`validateV12BadEndingEvidence`） | 证据自身 5 项 R1 必需字段（`kind`、`corruptionAtTrigger`、`triggerMapId`、`triggeredAt`、`reason`）、`legacy_fall_ominous_migrated` 之 `legacyMigrationProvenance`、通用前因（`enteredAt > 0`、`now` 边界）、以及 R3 §3.2 协同锚点门槛。 | **证据结构或前因自身非法** → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。 |
| **Step 2B** | **跨字段历史起源与外层状态一致性匹配**（`checkStep2BCrossFieldConsistency`） | **仅在 Step 2A 已返回 `valid: true` 之后执行**；比对 `evidence.kind`、`state.volume12.endingHistory`（区分 `'populated'` / `'empty'` `[]` / `'absent'` `undefined`）、`state.volume12.endingReached`、与不依赖 `endingHistory`/`preservedOriginMarkers` 的外层独立状态锚点（`A1`/`A2`/`A3`/`A5`）。 | **证据自身合法，但与历史轨迹/外层状态跨字段不自洽或起源矛盾** → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。 |

---

## 3. Step 2B 对 `legacy_fall_ominous_migrated` 与全部 `kind` 的完整冻结规则

### 3.1 外层独立状态锚点定义（严格独立于 `endingHistory` 与 `preservedOriginMarkers`）

依据 [`R3 §3.2`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md#L100-L110) 的 5 个锚点中，剔除与 `endingHistory` 重叠的锚点 4 后，定义 **4 项完全独立于 `endingHistory` 与 `legacyMigrationProvenance.preservedOriginMarkers` 的外层状态锚点**：

- `A1`（核心结局达标状态）：`rawEndingReached === 'corruption_ending' || rawEndingReached === 'fall_ominous'`
- `A2`（不可逆锁状态）：`rawEndingLocked === true`
- `A3`（坏结局活跃/历史 flag）：`plotFlags.includes('flag_v12_ending_corruption') || plotFlags.includes('flag_v12_ending_fall_ominous')`
- `A5`（合法坏结局锁定原因文案）：`typeof rawBadEndingLockedReason === 'string' && matchesLegacyReasonTemplate(rawBadEndingLockedReason)`

令 $\text{ExternalAnchorCount} = \text{Number}(A_1) + \text{Number}(A_2) + \text{Number}(A_3) + \text{Number}(A_5)$（取值 `0..4`）。

### 3.2 四类历史场景的唯一冻结裁决（`kind === 'legacy_fall_ominous_migrated'`，已通过 Step 2A）

#### A. 合法迁移历史：`endingHistory === ['fall_ominous', 'corruption_ending']`
- **判定条件**：无 `'seal_darkness'` / `'shatter_origin'` 顶层或 `plotFlags` 冲突（`rawEndingReached` 为 `'corruption_ending'`，或因单字段被擦除为 `'none'` 且外层锚点符合 Step 2A `>= 3` 要求，绝不为 `'seal_darkness'`/`'shatter_origin'`）。
- **结论**：Step 2A 通过 → **Step 2B 通过** → **Priority 2 胜出**（规范结局 `'corruption_ending'`、`endingHistory` 保持 `['fall_ominous', 'corruption_ending']`、保留 `flag_v12_ending_corruption` 并清理 `flag_v12_ending_fall_ominous`、全局只读）。

#### B. 显式历史起源冲突：`endingHistory === ['corruption_ending']`
- **判定条件**：`endingHistory` 为显式非空数组 `['corruption_ending']`，完全不含 `'fall_ominous'` 起源。
- **结论**：即使 `VALID_LEGACY_FO_EVIDENCE` 自身结构与 provenance 在 **Step 2A 通过**，在 **Step 2B 必须严格拒绝**，返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离）。
- **定性说明**：此处属于**跨字段历史起源不匹配**（`legacy_fall_ominous_migrated` 声称源于 `fall_ominous` 迁移，而显式历史仅记 `['corruption_ending']`），**不是** Step 2A 证据结构非法；亦包含未含 `'fall_ominous'` 的 `['seal_darkness', 'corruption_ending']`。

#### C. 空历史（`endingHistory === []`）与缺失历史（`endingHistory === undefined`）的差异化冻结规则

**绝不把 `[]` 或 `undefined` 直接并入 Case B，也绝不仅凭 `evidence.legacyMigrationProvenance.preservedOriginMarkers` 无条件接受所有空/缺失历史，亦不无差别全部判为冲突：**

1. **子情形 C1：`endingHistory === undefined`（字段缺失 — 兼容旧格式/单字段丢失恢复）**：
   - **语义**：旧版 `1b90966bba` 存档原无 `endingHistory` 字段，或序列化迁移前 `endingHistory` 属性被删除丢失（**并未声明“历史为空”**）。
   - **恢复前提**：**不可仅凭 `preservedOriginMarkers`**；必须同时满足：
     - ① 无 `'seal_darkness'` / `'shatter_origin'` 顶层或 `plotFlags` 冲突（`rawEndingReached` 不为 `'seal_darkness'` / `'shatter_origin'`）；
     - ② 外层独立非历史锚点 **$\text{ExternalAnchorCount}(A_1, A_2, A_3, A_5) \ge 3$**（例如：若仅 `endingHistory` 缺失而 `A1+A2+A3+A5` 全存则为 `4 >= 3`；若 `endingHistory` 缺失且仅被同时擦除了 `A1` 或 `A2` 之一，仍保有其余 `3/4` 独立实证）。
   - **结果**：
     - 满足 → Step 2B 允许损坏恢复，Priority 2 胜出：补全 `endingHistory = ['fall_ominous', 'corruption_ending']`、`endingReached = 'corruption_ending'`、`endingLocked = true`、规范 `flag_v12_ending_corruption`、全局只读。
     - $\text{ExternalAnchorCount} < 3$（例如孤立将 `VALID_LEGACY_FO_EVIDENCE` 贴入无锁定/无核心/无 flag 空白存档）→ **Step 2B 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（禁止仅凭 `preservedOriginMarkers` 放行）。

2. **子情形 C2：`endingHistory === []`（显式空历史数组 — 受 R8 C3 约束的高门槛单字段损坏恢复）**：
   - **语义**：`endingHistory` 显式存在且为 `[]`。依据 R8 C3 一致性规则，若同时出现 `endingReached === 'none'` 与 `endingHistory === []`，对于允许低侵蚀值和可空地图的 `legacy_fall_ominous_migrated` 已构成**双核心空洞**（既无当前坏结局、显式历史又为空），必须与 `endingReached = 'corruption_ending'` 仅单字段 `endingHistory` 被清零为 `[]` 严格区分！
   - **恢复前提（比 `undefined` 更严格，绝不仅凭 `preservedOriginMarkers`）**：必须同时满足：
     - ① 无 `'seal_darkness'` / `'shatter_origin'` 顶层或 `plotFlags` 冲突；
     - ② **强核心状态锚点 $A_1$ 必须成立**（`rawEndingReached === 'corruption_ending' || rawEndingReached === 'fall_ominous'`，**显式拒绝 `rawEndingReached === 'none' && endingHistory === []`** 组合）；
     - ③ 至少还具备 $A_2 \land A_3$（`endingLocked === true` 且含坏结局 flag，使得 $\text{ExternalAnchorCount} \ge 3$ 且强制包含 $A_1$），证明确系“已完整锁定的迁徙坏结局仅 `endingHistory` 被清零为 `[]`”。
   - **结果**：
     - 满足（即仅 `endingHistory` 被置为 `[]`，而核心 `endingReached`、`endingLocked`、`flag` 均完好）→ Step 2B 允许损坏恢复，Priority 2 胜出：恢复 `endingHistory = ['fall_ominous', 'corruption_ending']`、`endingReached = 'corruption_ending'`、`endingLocked = true`，全局只读。
     - 不满足（包括 **`endingReached = 'none' && endingHistory = []`**，或 `endingLocked = false`，或缺 flag 导致无法满足 `A1 && A2 && A3`）→ **Step 2B 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**。

#### D. 其他历史冲突（全部保持 Fail-Closed 隔离）
当已通过 Step 2A，以下任一情况出现时均返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**：
1. **`endingHistory` 含 `'seal_darkness'`**（如 `['seal_darkness']`、`['seal_darkness', 'corruption_ending']`、`['seal_darkness', 'fall_ominous']`）：Step 0 或 Step 2B 拦截。
2. **`endingHistory` 含 `'shatter_origin'`**（如 `['shatter_origin']`、`['seal_darkness', 'shatter_origin']`、`['fall_ominous', 'shatter_origin']`）：Step 0 或 Step 2B 拦截。
3. **`endingHistory` 含未知结局、`'none'`、重复结局、非数组或非法倒序**（如 `['corruption_ending', 'fall_ominous']`、`['unknown']`、`['corruption_ending', 'corruption_ending']`）：**Step 0** 即刻拦截。
4. **`endingReached` 与历史或证据不一致**：
   - `rawEndingReached === 'seal_darkness'` 或 `'shatter_origin'`（或存在互斥 `flag_v12_ending_seal_darkness` / `flag_v12_ending_shatter_origin`）→ Step 2B 拦截；
   - `rawEndingReached === 'none'` 配 `endingHistory === []`（且 `kind === 'legacy_fall_ominous_migrated'`）→ Step 2B 子情形 C2 拦截；
   - 仅有历史 `endingHistory === ['fall_ominous']` 而 `rawEndingReached === 'seal_darkness'` / `'shatter_origin'` → Step 2B 拦截（注：若 `endingHistory === ['fall_ominous']` 且与 `VALID_LEGACY_FO_EVIDENCE` 同存、`rawEndingReached` 为 `'fall_ominous'` 或 `'corruption_ending'` 且无 `seal`/`shatter` 冲突，说明归档尚在补全最后一项 `'corruption_ending'` 轨迹，在 `ExternalAnchorCount >= 3` 下可视同旧历史补全至 `['fall_ominous', 'corruption_ending']`；若 `rawEndingReached === 'none'` 且 `ExternalAnchorCount < 3` 则拦截隔离）。
5. **`evidence.kind` 与 `endingHistory` 起源跨类别矛盾**：
   - `kind === 'legacy_fall_ominous_migrated'` 配 `['corruption_ending']` / `['seal_darkness', 'corruption_ending']` → Step 2B 拦截；
   - `kind === 'online_corruption_100'` 或 `'legacy_corruption_100_normalized'` 配含 `'fall_ominous'` 之 `endingHistory`（如 `['fall_ominous']` 或 `['fall_ominous', 'corruption_ending']`）→ Step 0 / Step 2B 拦截。

---

## 4. Step 2B 权威判定伪代码与 A/B/C/D 全场景决策表

### 4.1 权威判定伪代码（紧接 Step 2A `valid: true` 之后执行）

```ts
// 前置条件：Step 0 已过滤畸形/非法顺序/未授权 ['fall_ominous','corruption_ending']；
// Step 1 已跳过或否决（!Admit_P1）；Step 2A 已返回 valid === true。
function checkStep2BCrossFieldConsistency(params: {
  evidence: Volume12BadEndingEvidence; // 已过 Step 2A
  rawEndingReached: Volume12EndingType | string;
  rawEndingHistory: unknown; // undefined | unknown[]
  rawEndingLocked: unknown;
  rawBadEndingLockedReason: unknown;
  plotFlags: readonly string[];
}): { allowed: boolean; isolationReason?: string } {
  const {
    evidence,
    rawEndingReached,
    rawEndingHistory,
    rawEndingLocked,
    rawBadEndingLockedReason,
    plotFlags,
  } = params;

  const hasSealFlag = plotFlags.includes('flag_v12_ending_seal_darkness');
  const hasShatterFlag = plotFlags.includes('flag_v12_ending_shatter_origin');

  // 1. 通用异质互斥拦截（D1 / D2 / D4 顶层冲突）
  if (
    rawEndingReached === 'seal_darkness' ||
    rawEndingReached === 'shatter_origin' ||
    hasShatterFlag
  ) {
    return { allowed: false, isolationReason: 'step2b_conflicting_true_or_seal_state' };
  }

  const historyState =
    rawEndingHistory === undefined
      ? 'absent'
      : Array.isArray(rawEndingHistory) && rawEndingHistory.length === 0
      ? 'empty'
      : 'populated';

  const hist = Array.isArray(rawEndingHistory) ? rawEndingHistory : [];
  if (hist.includes('shatter_origin')) {
    return { allowed: false, isolationReason: 'step2b_history_contains_shatter_origin' };
  }

  // 2. 分支 I：evidence.kind === 'legacy_fall_ominous_migrated'
  if (evidence.kind === 'legacy_fall_ominous_migrated') {
    if (hasSealFlag || hist.includes('seal_darkness')) {
      return { allowed: false, isolationReason: 'step2b_legacy_fo_seal_darkness_conflict' };
    }

    // 计算独立于 endingHistory 与 preservedOriginMarkers 的 4 项外层锚点
    const a1CoreReached =
      rawEndingReached === 'corruption_ending' || rawEndingReached === 'fall_ominous';
    const a2Locked = rawEndingLocked === true;
    const a3BadFlag =
      plotFlags.includes('flag_v12_ending_corruption') ||
      plotFlags.includes('flag_v12_ending_fall_ominous');
    const a5Reason =
      typeof rawBadEndingLockedReason === 'string' &&
      matchesLegacyReasonTemplate(rawBadEndingLockedReason);
    const externalAnchorCount =
      Number(a1CoreReached) + Number(a2Locked) + Number(a3BadFlag) + Number(a5Reason);

    if (historyState === 'populated') {
      // Case A: 合法迁移历史 ['fall_ominous', 'corruption_ending']
      if (
        hist.length === 2 &&
        hist[0] === 'fall_ominous' &&
        hist[1] === 'corruption_ending'
      ) {
        return { allowed: true };
      }
      // 尚未补齐结尾的单一 ['fall_ominous'] 仅当外层指向未冲突且锚点充足时允许补全
      if (hist.length === 1 && hist[0] === 'fall_ominous' && a1CoreReached && a2Locked && a3BadFlag) {
        return { allowed: true };
      }
      // Case B: ['corruption_ending'] 等显式不含 'fall_ominous' 起源的历史 -> Step 2B 拒绝
      return { allowed: false, isolationReason: 'step2b_legacy_fo_history_origin_mismatch' };
    }

    if (historyState === 'empty') {
      // Case C2: 显式 [] —— 必须由完整核心状态 A1 && A2 && A3 证明仅 history 被擦空（拒绝 none + []）
      if (a1CoreReached && a2Locked && a3BadFlag) {
        return { allowed: true };
      }
      return { allowed: false, isolationReason: 'step2b_legacy_fo_empty_history_insufficient_anchors' };
    }

    // Case C1: historyState === 'absent' (undefined) —— 须 >= 3 项独立非历史外层锚点，绝不仅凭 preservedOriginMarkers
    if (externalAnchorCount >= 3) {
      return { allowed: true };
    }
    return { allowed: false, isolationReason: 'step2b_legacy_fo_missing_history_insufficient_anchors' };
  }

  // 3. 分支 II：online_corruption_100 或 legacy_corruption_100_normalized（保持 R12/R13 原有裁决不变）
  if (hist.includes('fall_ominous')) {
    return { allowed: false, isolationReason: 'step2b_non_legacy_fo_has_fall_ominous_history' };
  }
  if (hist.length === 1 && hist[0] === 'seal_darkness') {
    return { allowed: false, isolationReason: 'step2b_history_only_seal_darkness_without_corruption' };
  }
  // 合法通过：[] / undefined / ['corruption_ending'] / ['seal_darkness', 'corruption_ending']（含 T-R11-01, T-R12-01, T-R12-02）
  return { allowed: true };
}
```

### 4.2 A / B / C / D 全场景决策矩阵（规划验证表，未运行）

| 分类 | 场景标识 | `kind` | `endingHistory` | `endingReached` | 外层独立锚点 / 冲突条件 | Step 2A | Step 2B | 最终裁决结果 |
| :---: | --- | --- | --- | --- | --- | :---: | :---: | --- |
| **A** | **`T-R13-STEP2A-LEGACY-FO`** | `legacy_fall_ominous_migrated` | `['fall_ominous', 'corruption_ending']` | `'corruption_ending'` | `A2, A3` 完好，无 `seal`/`shatter` 冲突 | 通过 | **通过** | **Priority 2 胜出（`'corruption_ending'` 全局只读）** |
| **B** | **`T-R13-STEP2B-LEGACY-FO-CONFLICT`** | `legacy_fall_ominous_migrated` | `['corruption_ending']` | `'none'`（或 `'corruption_ending'`） | 证据本身合法，无 `seal`/`shatter` | 通过 | **拒绝（历史起源不匹配）** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **C1** | **`T-R14-C1-ABSENT-HEAL`** | `legacy_fall_ominous_migrated` | `undefined` | `'none'`（或 `'corruption_ending'`） | `ExternalAnchorCount >= 3`（如 `A2+A3+A5` 或 `A1+A2+A3`），无异质冲突 | 通过 | **通过（允许缺省恢复）** | **Priority 2 胜出，补全 `['fall_ominous','corruption_ending']`** |
| **C1** | **`T-R14-C1-ABSENT-REJECT`** | `legacy_fall_ominous_migrated` | `undefined` | `'none'` | `ExternalAnchorCount < 3`（仅靠 `preservedOriginMarkers`） | 通过/拒 | **拒绝（外锚不足 `<3`）** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **C2** | **`T-R14-C2-EMPTY-HEAL`** | `legacy_fall_ominous_migrated` | `[]` | `'corruption_ending'`（或 `'fall_ominous'`） | `A1 && A2 && A3` 全真（仅 `history` 被置空 `[]`） | 通过 | **通过（允许单 `[]` 擦除恢复）** | **Priority 2 胜出，恢复 `['fall_ominous','corruption_ending']`** |
| **C2** | **`T-R14-C2-EMPTY-REJECT`** | `legacy_fall_ominous_migrated` | `[]` | `'none'`（或 `endingLocked=false`） | 缺 `A1` 或缺 `A2`/`A3`（显式空历史 + `'none'` 双空洞） | 通过/拒 | **拒绝（R8 C3 与锚点不足）** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **D1** | **`T-R14-D-SEAL`** | `legacy_fall_ominous_migrated` | `['seal_darkness']` / `['seal_darkness','corruption_ending']` | 任意 | `history` 或 `flag` 含 `seal_darkness` | 通过 | **拒绝** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **D2** | **`T-R14-D-SHATTER`** | `legacy_fall_ominous_migrated` | `['shatter_origin']` / `['fall_ominous','shatter_origin']` | 任意 | `P1_World = false`，`history` 含 `shatter_origin` | 通过/Step 0 | **Step 0/2B 拒绝** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **D3** | **`T-R14-D-MALFORMED`** | `legacy_fall_ominous_migrated` | `['unknown']` / `['corruption_ending','fall_ominous']` / 重复 / 非数组 | 任意 | 非法顺序、重复或未知结局 | **Step 0 拦截** | — | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **D4** | **`T-R14-D-REACHED-CONFLICT`** | `legacy_fall_ominous_migrated` | `['fall_ominous','corruption_ending']` | `'seal_darkness'` / `'shatter_origin'` | 顶层核心状态与迁移历史互冲 | 通过 | **拒绝** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **D5** | **`T-R14-D-KIND-REVERSE`** | `online_corruption_100` / `legacy_corruption_100_normalized` | `['fall_ominous']` / `['fall_ominous','corruption_ending']` | 任意 | 非 `legacy_fo` 证据混入 `fall_ominous` 历史 | 通过/Step 0 | **Step 0/2B 拒绝** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（隔离） |
| **兼容** | **`T-R11-01` / `T-R12-01` / `T-R12-02`** | `online_corruption_100` | `['corruption_ending']` / `[]` | `'corruption_ending'` / `'none'` | `P1_World=false`, R13 在线 100 标准上下文 | 通过 | **通过（分支 II）** | **Priority 2 胜出，完全不变** |

---

## 5. 与 R3、R8、R10、R13 一致性说明及兼容保护核验

1. **与 R3 的一致性**：子情形 C1/C2 复用 [`R3 §3.2`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md#L100-L110) 的独立多通道锚点思想，并且明确将其剔除 `endingHistory` 与 `preservedOriginMarkers` 后作为 `ExternalAnchorCount`，彻底防止迁移凭证自证循环或无锚点空壳通过。
2. **与 R8 的一致性**：严格维持 [`R8 §2.1`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R8.md#L35-L53) C1–C4；显式 `endingHistory === []` 时若 `rawEndingReached === 'none'`（且非高强度的在线 100 `online_corruption_100`），遵循 R8 C3 一致性拦截，不让无实时地图/无 100 阈值保证的旧迁移凭证绕过；而对 `['corruption_ending']` 与 `legacy_fall_ominous_migrated` 的起源冲突（Case B）明确在 Step 2B 拦截。
3. **与 R10 / R13 的一致性**：
   - `T-R11-01`、`T-R12-01`（方案 A）、`T-R12-02`（`online_corruption_100`）：走 Step 2B 分支 II，全部裁决 100% 不变；
   - R10 16 组真值表、R10 双坏 flag 规则、Priority 1/2/4A/4B 优先级：100% 不变；
   - `T-R13-STEP2A-LEGACY-FO`（Case A）保持 Step 2A/2B 通过；`T-R13-STEP2B-LEGACY-FO-CONFLICT`（Case B）保持 Step 2A 通过、Step 2B 拒绝；`T-R12-03-NO-EVIDENCE` 仍由 Step 5A 拦截。
   - **未实施、未运行项清单（诚实声明）**：本 R14 涉及之全部函数改造（`checkStep2BCrossFieldConsistency` 等）与 `T-R14-*` / `T-R13-*` / `T-R11-01` / `T-R12-*` 测试均处于纯设计阶段，**尚未编码进入 `3A4-1`，也尚未运行测试**；`Stage-XII-BATCH3-3A4-DESIGN-01` 至 `R14` 整体尚待 GPT 独立复审结论，绝不将未实现规则宣称为已验证通过。

---

## 6. 只读声明与 Git 交付范围核验

1. **严格只读声明**：本次任务**仅新增** `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R14.md`；**未修改** `DESIGN-01`、`R1`–`R13` 历史报告、任何 `src/**` 生产源码、测试源码、配置、依赖、存档或 CSV。
2. **Git 基线**：
   - 分支：`test/xii-batch3-3a4-design-01`
   - 固定父提交（R13）：`28e4d311e6edf702557813c6f7c0559ce918dd99`
   - 固定源码基线：`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
   - 预期差异：`R13 → R14` 仅新增本 R14 报告（`1 file changed`）；`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e → R14` 仅包含 `DESIGN-01` 与 `R1`–`R14` 共 **15** 份设计报告；`origin/main` 保持不变。
3. 推送至 `test/xii-batch3-3a4-design-01` 后即刻停止，**不进入 `3A4-1` 源码实施，不自行宣布整体设计 PASS**，等待 GPT 独立 GitHub 复审。
