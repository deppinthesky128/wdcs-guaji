# Stage XII-BATCH3-3A4-DESIGN-01-R16｜非 legacy 坏结局证据的顶层起源一致性修订

## 1. 固定基线与修订边界

| 项目 | 值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 设计分支 | `test/xii-batch3-3a4-design-01` |
| 固定父提交（R15） | `dbbacb4f115f056aff545588f661fd65cb62334f` |
| 固定源码基线 | `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`（注：任务书原文所写 `3a176966bff04eaffcbbc0aebf3c9d947c6d66e` 沿用 R11 已勘误的 1 位漏字；实际仓库可校验基线 SHA 为 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`） |
| `origin/main` SHA | `c795116671eca35e4986c8c38813f89dac7d8079`（全程保持不变） |
| 修订性质 | 第十六次只读设计修订（仅修 `P1-01`，不得进入 `3A4-1` 源码实施） |
| 目标新增文件 | `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R16.md` |

### 1.1 明确边界声明

- 本轮仅针对 GPT 对 R15 复审指出的唯一问题 **`P1-01`** 进行只读设计修订，**不得据此自行宣布整体设计已 PASS**。
- 本报告所列全部测试（`T-R16-KIND-01` 至 `T-R16-KIND-08` 等）均为后续 `3A4-1` 阶段的设计规划，**尚未编码、尚未执行**。
- 不覆盖、不修改 `DESIGN-01` 及 `R1`–`R15` 任何历史报告，不修改任何源码、测试、配置、依赖、存档或 CSV，不合并 `main`，不以 Git 交付合规代替设计规则 PASS。

---

## 2. P1-01 根因定位

在 R15 §6 [`checkStep2BCrossFieldConsistency`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R15.md#L126-L308)（第 150–159 行及第 277–308 行）中：

1. 通用白名单（R15 第 150–154 行）统一允许 `rawEndingReached` 为 `'corruption_ending'`、`'fall_ominous'` 或 `'none'`；
2. 通用门禁未按 `evidence.kind` 区分 `'fall_ominous'` 的合法性；
3. 当进入非 legacy 分支（分支 II，R15 第 277–308 行，适用于 `online_corruption_100` 与 `legacy_corruption_100_normalized`）时，仅校验了 `hist.includes('fall_ominous')`、`['seal_darkness']` 与 `hasSealFlag`，**未校验顶层 `rawEndingReached === 'fall_ominous'`**。

因此，对于以下输入：
- `evidence.kind` 为 `'online_corruption_100'` 或 `'legacy_corruption_100_normalized'`（已通过 Step 2A）
- `rawEndingReached === 'fall_ominous'`
- `endingHistory` 为 `[]`、`undefined`（或 `['corruption_ending']`、`['seal_darkness', 'corruption_ending']`）
- 无 `seal`/`shatter` 冲突

会在 R15 伪代码中同时穿透通用门禁与分支 II，最终错误命中 `return { allowed: true }`，违反 R14 §3.2 D-5 冻结的“非 legacy 类型不得接受 `fall_ominous` 起源”原则。

---

## 3. 正式修订规则：两层顶层结局校验与执行顺序

### 3.1 第一层：通用枚举合法性（All Kinds）

所有合法 `evidence.kind` 在进入 Step 2B 时，对 `rawEndingReached` 一律执行严格枚举白名单检查：

- 仅允许 `'corruption_ending' | 'fall_ominous' | 'none'`；
- 其他任意字符串（包括 `''`）、`null`、`undefined` 及非字符串类型一律拒绝；
- `'seal_darkness'`、`'shatter_origin'` 仍由本层（及 `seal`/`shatter` 冲突检查）拒绝，保持既有 Fail-Closed 隔离语义（`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`）；
- **严禁将 `'fall_ominous'` 从本层通用枚举中删除**，因为 `legacy_fall_ominous_migrated` 分支仍需处理顶层未归一化为 `'corruption_ending'` 的合法旧档（见 `T-R16-KIND-05`）。

### 3.2 第二层：`evidence.kind` 与顶层结局起源匹配

紧随第一层之后，必须执行明确的 `kind`-specific 顶层起源一致性门禁：

**核心不变量：只有 `evidence.kind === 'legacy_fall_ominous_migrated'` 可以接受 `rawEndingReached === 'fall_ominous'`；其余任何 `kind` 配 `rawEndingReached === 'fall_ominous'` 必须一律隔离。**

| `evidence.kind` | `rawEndingReached` | Layer 1 + Layer 2 判定 | 后续路径与最终预期 |
|---|---|---|---|
| `legacy_fall_ominous_migrated` | `'fall_ominous'` | 允许继续 | 进入分支 I（legacy 历史匹配与独立外锚门槛校验） |
| `legacy_fall_ominous_migrated` | `'corruption_ending'` | 允许继续 | 进入分支 I（legacy 历史匹配与独立外锚门槛校验） |
| `legacy_fall_ominous_migrated` | `'none'` | 允许继续 | 进入分支 I（legacy 恢复门槛校验：Case A/C1 须 `externalAnchorCount >= 3`，Case C2 须 `A1 && A2 && A3` 而拒绝） |
| `online_corruption_100` | `'fall_ominous'` | **拒绝（Fail-Closed 隔离）** | 立即返回 `{ allowed: false }` → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `legacy_corruption_100_normalized` | `'fall_ominous'` | **拒绝（Fail-Closed 隔离）** | 立即返回 `{ allowed: false }` → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `online_corruption_100` | `'corruption_ending'` | 允许继续 | 进入分支 II 校验，无冲突时 Priority 2 胜出 |
| `online_corruption_100` | `'none'` | 允许继续 | 进入分支 II 校验，保留 R12 方案 A 恢复能力 |
| `legacy_corruption_100_normalized` | `'corruption_ending'` | 允许继续 | 进入分支 II 校验，无冲突时 Priority 2 胜出 |
| `legacy_corruption_100_normalized` | `'none'` | 允许继续 | 进入分支 II 校验，遵守原有证据（Step 2A）与跨字段门槛 |

### 3.3 权威门禁执行顺序

`resolveV12AuthoritativeEndingState` 与 `checkStep2BCrossFieldConsistency` 必须严格满足以下执行顺序：

1. **Step 0**：`endingHistory` 结构与枚举前置合法性校验；
2. **Step 1**：Priority 1 真结局准入检查（`!Admit_P1` 后方进入 Step 2，且冲突时隔离）；
3. **Step 2A**：`validateV12BadEndingEvidence`（合法性、数值/时间边界、同档绑定、R3 前因五锚点校验）；
4. **Step 2B · 第一层**：通用顶层 `rawEndingReached` 枚举合法性检查（仅 `'corruption_ending' | 'fall_ominous' | 'none'`）；
5. **Step 2B · 第二层**：`kind`-specific 顶层起源一致性检查（`rawEndingReached === 'fall_ominous' && evidence.kind !== 'legacy_fall_ominous_migrated'` 立即隔离）；
6. **Step 2B · 第三层**：`seal`/`shatter` 通用冲突检查（`hasShatterFlag || hist.includes('shatter_origin')`、`hasSealFlag && hasDualBadFlags`）；
7. **Step 2B · 第四层**：`legacy`（分支 I）或 `non-legacy`（分支 II）专属历史与独立外锚分支；
8. **最终裁决**：返回 `{ allowed: true }` → Priority 2 胜出（规范 `'corruption_ending'` + 全局只读）；任意门禁返回 `{ allowed: false }` → Fail-Closed 收敛为 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离）。

说明：上述第 4–6 步（`checkStep2BCrossFieldConsistency` 前置三层通用门禁）均严格位于任何历史兼容分支与 `return { allowed: true }` 之前，绝不可能被空历史、`undefined` 历史或任何兼容路径绕过。

---

## 4. 修订后的权威 `checkStep2BCrossFieldConsistency` 伪代码

本函数仅在 R15 §6 伪代码基础上于 `1.1` 之后显式新增 `1.2`（`kind`-specific 顶层 `fall_ominous` 起源门禁），其余分支保持与 R15 完全一致：

```ts
function checkStep2BCrossFieldConsistency(params: {
  evidence: Volume12BadEndingEvidence; // 前置条件：已于 Step 2A 通过 validateV12BadEndingEvidence
  rawEndingReached: unknown;
  rawEndingHistory: unknown;           // 前置条件：已通过 Step 0 结构与枚举检验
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

  // =========================================================================
  // 1. Step 2B 通用前置门禁（严格先于 legacy / non-legacy 分支与任何放行路径）
  // =========================================================================

  // 1.1 第一层：通用顶层 rawEndingReached 枚举合法性门禁
  // 仅允许坏结局核心值或等待恢复的 'none'；
  // 明确拒绝 'seal_darkness'、'shatter_origin' 及全部未知字符串/非字符串值。
  // 不得从此集合移除 'fall_ominous'，legacy_fall_ominous_migrated 分支仍须使用。
  if (
    rawEndingReached !== 'corruption_ending' &&
    rawEndingReached !== 'fall_ominous' &&
    rawEndingReached !== 'none'
  ) {
    return {
      allowed: false,
      isolationReason: 'step2b_invalid_or_conflicting_ending_reached',
    };
  }

  // 1.2 第二层（R16 P1-01 新增）：kind-specific 顶层结局起源一致性门禁
  // 核心不变量：只有 legacy_fall_ominous_migrated 可接受 rawEndingReached === 'fall_ominous'。
  if (
    rawEndingReached === 'fall_ominous' &&
    evidence.kind !== 'legacy_fall_ominous_migrated'
  ) {
    return {
      allowed: false,
      isolationReason: 'step2b_non_legacy_kind_with_fall_ominous_ending_reached',
    };
  }

  const hasSealFlag = plotFlags.includes('flag_v12_ending_seal_darkness');
  const hasShatterFlag = plotFlags.includes('flag_v12_ending_shatter_origin');
  const hasCorruptionFlag = plotFlags.includes('flag_v12_ending_corruption');
  const hasFallFlag = plotFlags.includes('flag_v12_ending_fall_ominous');
  const hasDualBadFlags = hasCorruptionFlag && hasFallFlag;

  const historyState: 'absent' | 'empty' | 'populated' =
    rawEndingHistory === undefined
      ? 'absent'
      : Array.isArray(rawEndingHistory) && rawEndingHistory.length === 0
      ? 'empty'
      : 'populated';
  const hist: readonly string[] = Array.isArray(rawEndingHistory) ? rawEndingHistory : [];

  // 1.3 第三层：seal / shatter 通用跨字段冲突门禁（!P1_World 已确认）
  if (hasShatterFlag || hist.includes('shatter_origin')) {
    return {
      allowed: false,
      isolationReason: 'step2b_conflicting_shatter_origin_flag_or_history',
    };
  }

  if (hasSealFlag && hasDualBadFlags) {
    return {
      allowed: false,
      isolationReason: 'step2b_seal_flag_with_dual_bad_flags_conflict',
    };
  }

  // =========================================================================
  // 2. 按 evidence.kind 进入专属历史起源与独立外层锚点分支
  // =========================================================================

  // -------------------------------------------------------------------------
  // 分支 I：legacy_fall_ominous_migrated
  // -------------------------------------------------------------------------
  if (evidence.kind === 'legacy_fall_ominous_migrated') {
    if (hasSealFlag || hist.includes('seal_darkness')) {
      return {
        allowed: false,
        isolationReason: 'step2b_legacy_fo_seal_darkness_conflict',
      };
    }

    // 独立外锚仅统计 A1, A2, A3, A5；绝不计入 endingHistory 与 preservedOriginMarkers
    const a1CoreReached =
      rawEndingReached === 'corruption_ending' || rawEndingReached === 'fall_ominous';
    const a2Locked = rawEndingLocked === true;
    const a3BadFlag = hasCorruptionFlag || hasFallFlag;
    const a5Reason =
      typeof rawBadEndingLockedReason === 'string' &&
      matchesLegacyReasonTemplate(rawBadEndingLockedReason);

    const externalAnchorCount =
      Number(a1CoreReached) +
      Number(a2Locked) +
      Number(a3BadFlag) +
      Number(a5Reason);

    if (historyState === 'populated') {
      // Case A：['fall_ominous', 'corruption_ending'] 必须同时满足 externalAnchorCount >= 3
      if (
        hist.length === 2 &&
        hist[0] === 'fall_ominous' &&
        hist[1] === 'corruption_ending'
      ) {
        return externalAnchorCount >= 3
          ? { allowed: true }
          : {
              allowed: false,
              isolationReason: 'step2b_case_a_insufficient_external_anchors',
            };
      }

      if (
        hist.length === 1 &&
        hist[0] === 'fall_ominous' &&
        a1CoreReached &&
        a2Locked &&
        a3BadFlag
      ) {
        return { allowed: true };
      }

      // Case B 等与 fall_ominous 起源不匹配的历史：Step 2B 拒绝
      return {
        allowed: false,
        isolationReason: 'step2b_legacy_fo_history_origin_mismatch',
      };
    }

    if (historyState === 'empty') {
      // Case C2：显式 [] —— 严格要求 A1 && A2 && A3
      return a1CoreReached && a2Locked && a3BadFlag
        ? { allowed: true }
        : {
            allowed: false,
            isolationReason: 'step2b_legacy_fo_empty_history_insufficient_anchors',
          };
    }

    // Case C1：undefined —— 须 externalAnchorCount >= 3
    return externalAnchorCount >= 3
      ? { allowed: true }
      : {
          allowed: false,
          isolationReason: 'step2b_legacy_fo_missing_history_insufficient_anchors',
        };
  }

  // -------------------------------------------------------------------------
  // 分支 II：online_corruption_100 或 legacy_corruption_100_normalized
  // （已由 1.2 保证 rawEndingReached !== 'fall_ominous'）
  // -------------------------------------------------------------------------
  if (hist.includes('fall_ominous')) {
    return {
      allowed: false,
      isolationReason: 'step2b_non_legacy_fo_has_fall_ominous_history',
    };
  }

  if (hist.length === 1 && hist[0] === 'seal_darkness') {
    return {
      allowed: false,
      isolationReason: 'step2b_history_only_seal_darkness_without_corruption',
    };
  }

  const isSealThenCorruptionHistory =
    historyState === 'populated' &&
    hist.length === 2 &&
    hist[0] === 'seal_darkness' &&
    hist[1] === 'corruption_ending';

  if (hasSealFlag && !isSealThenCorruptionHistory) {
    return {
      allowed: false,
      isolationReason: 'step2b_seal_flag_without_seal_to_corruption_history',
    };
  }

  return { allowed: true };
}
```

---

## 5. 新增规划测试矩阵（设计规划，未编码、未执行）

以下用例仅为后续 `3A4-1` 测试规划，本阶段未写入任何测试文件，也未运行任何测试。

| 用例编号 | `evidence.kind` | `rawEndingReached` | `endingHistory` | 其他关键前置（`!P1_World`，Step 2A 有效，无 seal/shatter 冲突） | 命中分支与预期结果 |
|---|---|---|---|---|---|
| `T-R16-KIND-01` | `'online_corruption_100'` | `'fall_ominous'` | `[]` | 常规外锚 | 命中 **1.2**：Step 2B 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R16-KIND-02` | `'online_corruption_100'` | `'fall_ominous'` | `undefined` | 常规外锚 | 命中 **1.2**：Step 2B 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R16-KIND-03` | `'legacy_corruption_100_normalized'` | `'fall_ominous'` | `[]` | 常规外锚 | 命中 **1.2**：Step 2B 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R16-KIND-04` | `'legacy_corruption_100_normalized'` | `'fall_ominous'` | `undefined` | 常规外锚 | 命中 **1.2**：Step 2B 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R16-KIND-05` | `'legacy_fall_ominous_migrated'` | `'fall_ominous'` | `['fall_ominous', 'corruption_ending']` | `externalAnchorCount >= 3` | 通过 1.1/1.2/1.3 与分支 I Case A → **Step 2B 允许，Priority 2 胜出**（规范化为 `'corruption_ending'`，全局只读） |
| `T-R16-KIND-06` | `'legacy_fall_ominous_migrated'` | `'none'` | `['fall_ominous', 'corruption_ending']` | `externalAnchorCount >= 3` | 通过 1.1/1.2/1.3 与分支 I Case A → **Step 2B 允许，恢复为 `'corruption_ending'`**（全局只读） |
| `T-R16-KIND-07` | `'online_corruption_100'` | `'corruption_ending'` | `['corruption_ending']` | 无冲突 | 通过 1.1/1.2/1.3 与分支 II → **Step 2B 允许，Priority 2 胜出** |
| `T-R16-KIND-08` | `'online_corruption_100'` | `'none'` | `[]` | 无冲突 | 通过 1.1/1.2/1.3 与分支 II → **Step 2B 允许，保留 R12 方案 A**（恢复为 `'corruption_ending'` 与 `['corruption_ending']`） |

---

## 6. 对 R10–R15 既有冻结约束的逐项兼容性说明

1. **R10 16 组真值表与双坏 flag 规则**：完全不变。Step 1 `Admit_P1` 与真值表入口先于 Step 2 执行，且 R10 真值表未涉及“非 legacy 证据 + `rawEndingReached = 'fall_ominous'`”错误放行路径。
2. **R11 / R12 Priority 2 双坏 flag 例外（`T-R11-01`）**：完全不变。`T-R11-01` 使用 `online_corruption_100`、`rawEndingReached = 'corruption_ending'`、`endingHistory = ['corruption_ending']`，不触发 1.2，继续在 Step 2B 放行并由 Priority 2 胜出。
3. **R12 方案 A（`none + []` 由有效同档证据恢复）**：完全不变。`rawEndingReached === 'none'` 被 1.1 明确保留且不触发 1.2（见 `T-R16-KIND-08` 与 `T-R12-01`）。
4. **R13 Step 2A / Step 2B 分离**：完全不变。本次仅在 Step 2B 增加 1.2 顶层起源检查，Step 2A 证据验证契约与 `T-R13-STEP2A-LEGACY-FO` / `T-R13-STEP2B-LEGACY-FO-CONFLICT` 两段结构均不变。
5. **R14 Case A/B/C1/C2/D 历史兼容矩阵**：完全不变。`legacy_fall_ominous_migrated` 在 1.2 放行 `'fall_ominous' | 'corruption_ending' | 'none'`，因此分支 I 的 Case A/B/C1/C2/D 条件零改动；且将 R14 §3.2 D-5“非 legacy 不得接受 `fall_ominous` 起源”从历史数组延伸闭合到顶层 `rawEndingReached`。
6. **R15 Case A 外锚 `externalAnchorCount >= 3`**：完全不变。分支 I Case A 判定条件一字未改。
7. **R15 三种 `kind` `seal`/`shatter` 冲突矩阵（`SEAL-01` 至 `SEAL-10`）**：完全不变。`SEAL-01..10` 全数使用 `corruption_ending`、`none`、`seal_darkness` 或 `shatter_origin` 作为顶层状态，无一命中 1.2，全部预期裁决 100% 保持。
8. **R15 Step 2A 五锚点与 Step 2B 四外锚独立计数规则**：完全不变。`externalAnchorCount` 计算集合（仅 `A1, A2, A3, A5`）与三项禁止复用规则均原样保留。
9. **R15 `T-R15-A-*`、`T-R15-SEAL-*`、`T-R15-ANCHOR-*` 全部预期结果**：经逐项复核，全部 22 组编号测试输入中均无“非 legacy + `rawEndingReached = 'fall_ominous'`”情形，因此 100% 保持原预期结果不变。

---

## 7. 只读声明与实施前置条件

- **只读合规**：本次仅新增 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R16.md`；`DESIGN-01` 与 `R1`–`R15`、`src/**`、测试源码、配置、依赖、存档及 CSV 均保持未修改；未合并 `main`；未开始 `3A4-1`。
- **实施门槛**：本报告推送后立即停止，等待 GPT 对 R16 进行独立复审；在正式审核 PASS 前，严禁进入 `3A4-1` 源码或测试编码阶段。
