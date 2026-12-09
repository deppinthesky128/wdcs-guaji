# Stage XII-BATCH3-3A4-DESIGN-01-R15｜Step 2B 权威伪代码与跨字段门禁一致性修订

## 1. 固定基线与修订范围

| 项目 | 值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 设计分支 | `test/xii-batch3-3a4-design-01` |
| 固定父提交（R14） | `a43e52e43a8230542785c7d5bd35e1bdf0ebb01d` |
| 固定源码基线 | `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`（`test/xii-batch3-3a3-2-r1`） |
| 修订性质 | 第十五次只读设计修订（仅新增本报告，不修改源码、测试及历史报告） |
| 目标交付文件 | `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R15.md` |

### 1.1 GPT 对 R14 独立复审问题响应总览

| 编号 | 级别 | R14 问题根因定位 | R15 修订方案 |
|---|---|---|---|
| `P1-01` | P1 | R14 §4.1 伪代码（`L162-170`）对 `endingHistory === ['fall_ominous', 'corruption_ending']` 无条件 `return { allowed: true }`，未把 §3.2 文字要求的 `rawEndingReached` 合法值集合与独立外锚门槛 `externalAnchorCount >= 3` 写入权威伪代码 | 在 `checkStep2BCrossFieldConsistency` 通用前置门禁中加入 `rawEndingReached` 白名单（仅 `'corruption_ending' \| 'fall_ominous' \| 'none'`），并在 Case A 分支强制要求 `externalAnchorCount >= 3` |
| `P1-02` | P1 | R14 §4.1 分支 II（`online_corruption_100` / `legacy_corruption_100_normalized`，`L194-203`）未检查 `hasSealFlag`，也未拦截 `hasSealFlag && hasDualBadFlags` 冲突 | 将 `rawEndingReached` 冲突、`hasShatterFlag`、`hist.includes('shatter_origin')`、`hasSealFlag && hasDualBadFlags` 提升至 kind 分支之前的通用门禁；非 legacy 分支补齐 `hasSealFlag && !isSealThenCorruptionHistory` 门禁，统一全部 3 种 kind 的 10 项 `seal/shatter` 矩阵 |
| `P2-01` | P2 | Step 2A `corroborationCount`（含 `endingHistory` 作为锚点 4）与 Step 2B `externalAnchorCount`（严格不含 `endingHistory` 与 `preservedOriginMarkers`）的职责隔离与禁复用边界缺少专用约束表与反例测试 | 明确两阶段锚点集合与计算契约，禁止跨阶段复用/反向证明/重复计数，并新增 `T-R15-ANCHOR-01` 至 `T-R15-ANCHOR-06` |

---

## 2. Step 0 → Step 7 执行顺序与唯一分流契约

为避免同一输入在多个步骤产生不同裁决，所有进入权威结局判定函数的输入必须严格按以下单向流水线依次执行，命中即返回，不得回退或跨步覆盖：

1. **Step 0｜结构与枚举前置校验**：检查 `rawEndingHistory` 类型与元素合法性（仅允许 `undefined`、合法数组且成员属于 `'seal_darkness' | 'shatter_origin' | 'corruption_ending' | 'fall_ominous'`，去重/顺序合法性及 `legacy_fall_ominous_migrated` 迁移专属历史 `['fall_ominous', 'corruption_ending']` 仅在合法结构下放行）；结构非法、未知枚举或非法顺序直接返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
2. **Step 1｜Priority 1 真结局准入判定**：计算 `P1_World`（11 项世界实证）、`hasShatterFlag`、`HasDualBadFlags` 与坏结局核心/结构化/历史字段；
   - 若 `P1_World && hasShatterFlag` 成立：只有同时满足不存在有效或残损 `badEndingEvidence`、不存在坏结局核心字段/历史、不存在 `HasDualBadFlags`、且不存在互斥 `seal` 冲突（遵循 R9/R10 `Admit_P1`），才返回真结局 `shatter_origin`（同时可剥离单个孤立坏 flag）；否则只要存在双坏 flag、有效/残损 `badEndingEvidence` 或坏结局历史/核心字段 conflict，立即在 Step 1 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
   - 若 `P1_World` 不成立（或无 `hasShatterFlag`），继续进入 Step 2。
3. **Step 2｜结构化坏结局证据路径（仅当 `rawBadEndingEvidence !== undefined` 时进入）**：
   - **Step 2A（证据前因与自洽性校验）**：调用 `validateV12BadEndingEvidence(evidence, context, now)`，按 R1 §2.3 与 R3 5 锚点规则验证证据自身结构、数值/时间边界、同档绑定及前因充足性（例如 legacy 证据的 `corroborationCount >= 3`）。若证据本身残损或未通过 Step 2A，**直接返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**，禁止落入 Step 4/5/6/7。
   - **Step 2B（跨字段一致性门禁）**：Step 2A 通过后，调用 `checkStep2BCrossFieldConsistency(...)`。仅当返回 `{ allowed: true }` 时才由 **Priority 2 胜出**（规范为 `corruption_ending` + 全局只读锁；若同时存在双坏 flag 且为合法 Priority 2 例外，按 R11/R12/R13 保留 `flag_v12_ending_corruption` 并清理 `flag_v12_ending_fall_ominous`）；返回 `{ allowed: false }` 时**直接返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**。
4. **Step 3｜（保留位 / 已合并入历史 100 在线归一化前置于写入入口，见 R1 §2.1 & R2/R4）**。
5. **Step 4｜无结构化证据时的历史兼容迁移（仅当 `rawBadEndingEvidence == null` 且 `!P1_World` 时进入）**：
   - **Step 4A**：旧版 `fall_ominous` 多源交叉验证迁移；规范化为 `endingReached = 'corruption_ending'`、`kind = 'legacy_fall_ominous_migrated'`。
   - **Step 4B**：旧版 `3A3-2-R1` 合法坏结局兼容验证（R5 统一 `A && B && C && D && H2 && H3` 规则，禁止伪造 95）。
6. **Step 5｜无有效结构化证据时的冲突兜底拦截**：
   - **Step 5A**：存在孤立坏结局核心字段/历史（如 `endingReached === 'corruption_ending' | 'fall_ominous'` 或 `endingHistory` 含坏结局）但 Step 2/4 均未认证 → 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
   - **Step 5B**：存在未认证 `shatter_origin` 标记/历史且 `!P1_World` → 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
   - **Step 5C**：存在无法解释的 `seal_darkness` 与 `'none'` / 矛盾 flag 历史冲突 → 按 R9 矩阵返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
7. **Step 6｜良性残留清理与正常未终局状态**：
   - **Step 6A**：`endingReached === 'none'` 且 `endingHistory` 为空/缺失时的单个孤立坏结局 flag（无核心字段、无结构化证据、无坏历史），按既定规则不单独锁定为坏结局（或进入普通/待清理路径）。
   - **Step 6B**：单个孤立 `flag_v12_ending_seal_darkness`（无证据、无历史）不升级为坏结局。
8. **Step 7｜合法普通 `seal_darkness` 或 `none`**：合法 `seal_darkness` 存档保持普通封印结局；其余合法状态保持 `none`。

---

## 3. P1-01：Case A 权威伪代码准入修复与 6 组裁决冻结

### 3.1 根因说明

在 R14 §4.1 伪代码 `L162-170` 中，`legacy_fall_ominous_migrated` 分支在检测到 `hist` 为 `['fall_ominous', 'corruption_ending']` 后直接 `return { allowed: true }`，导致两处漏洞：
1. 未把 §3.2 规定的 `ExternalAnchorCount >= 3` 写入代码，当 Step 2A 因包含锚点 4（`endingHistory`）凑满 `corroborationCount >= 3` 时，即使外层独立锚点 `< 3` 也会被 Step 2B 错误放行；
2. R14 `L122-129` 仅黑名单拦截 `'seal_darkness'` 与 `'shatter_origin'`，未拦截未知字符串或非法类型的 `rawEndingReached`。

### 3.2 Case A 六种指定输入裁决冻结表

以下全部用例共用前提：`evidence.kind === 'legacy_fall_ominous_migrated'`（已通过 Step 2A），`endingHistory === ['fall_ominous', 'corruption_ending']`，`!P1_World`。

| 用例编号 | `rawEndingReached` | 独立外锚 `ExternalAnchorCount`（A1,A2,A3,A5） | seal/shatter 状态 | Step 2B 命中分支 | 最终裁决 |
|---|---|---|---|---|---|
| `T-R15-A-01` | `'corruption_ending'` | `>= 3`（如 A1+A2+A3 均成立） | 无 | Case A（分支 I） | **Priority 2 胜出**：规范 `'corruption_ending'`，全局只读 |
| `T-R15-A-02` | `'none'` | `>= 3`（A1=0，须 A2 && A3 && A5 全成立） | 无 | Case A（分支 I） | **Priority 2 胜出**：自愈恢复 `endingReached = 'corruption_ending'`，全局只读 |
| `T-R15-A-03` | `'seal_darkness'` | 任意（即使 `>= 3`） | 顶层冲突 | 通用门禁 1.1 | **Step 2B 拒绝** → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离） |
| `T-R15-A-04` | `'shatter_origin'` | 任意（即使 `>= 3`） | 顶层冲突 | 通用门禁 1.1 | **Step 2B 拒绝** → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离） |
| `T-R15-A-05` | `'none'` | `< 3`（如仅 A2+A3=2，即便 Step 2A 靠 `endingHistory` 凑满 3） | 无 | Case A 锚点门槛 | **Step 2B 拒绝** → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离） |
| `T-R15-A-06` | 未知值（如 `'invalid_ending'` / `''` / `null`） | 任意 | 无 | 通用门禁 1.1 | **Step 2B 拒绝** → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`（全局只读隔离） |

---

## 4. P1-02：三种 kind 统一的 `seal_darkness` / `shatter_origin` 冲突矩阵

### 4.1 根因说明

R14 §4.1 分支 II（`L194-203`）仅拦截了 `hist.includes('fall_ominous')` 与 `hist` 仅含 `'seal_darkness'`，遗漏了以下情况：
1. 仅存在活跃标记 `flag_v12_ending_seal_darkness`（而 `endingHistory` 为 `[]`、`undefined` 或 `['corruption_ending']`）时，非 legacy 证据未被拦截；
2. `flag_v12_ending_seal_darkness` 与 `HasDualBadFlags` 同时存在时未在 Step 2B 统一拦截（注意：不含 `seal/shatter` 的普通双坏 flag + 有效同档 Priority 2 证据 `T-R11-01` 继续保留允许）。

### 4.2 三种合法 `kind` 全量冲突判定矩阵（`rawBadEndingEvidence` 存在且已通过 Step 2A）

说明：下表区分顶层 `rawEndingReached`、活跃 `plotFlags` 与 `endingHistory` 三个层面，并同时标出“若无 `badEndingEvidence` 时的既有 Step 分流”以防混淆。前提为 `!P1_World`（若 `P1_World === true` 且同时存在已认证或残损 `badEndingEvidence` / 坏历史 / 双坏 flag，Step 1 已按 R9/R10 先行返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`）。

| 矩阵编号 | 状态组合（含顶层 / flag / history 细分） | `online_corruption_100` | `legacy_fall_ominous_migrated` | `legacy_corruption_100_normalized` | 命中规则说明 |
|---|---|---|---|---|---|
| `SEAL-01` | `rawEndingReached === 'seal_darkness'`（即使 history 为 `['seal_darkness', 'corruption_ending']`） | **隔离**（Step 2B 1.1） | **隔离**（Step 2B 1.1） | **隔离**（Step 2B 1.1） | 顶层正式结局仍为封印黑暗，与已激活不可逆坏结局证据直接矛盾 |
| `SEAL-02` | `rawEndingReached === 'shatter_origin'`（`!P1_World`） | **隔离**（Step 2B 1.1） | **隔离**（Step 2B 1.1） | **隔离**（Step 2B 1.1） | 顶层真结局与坏结局证据互斥且 11 项实证不足 |
| `SEAL-03` | 仅有活跃 `flag_v12_ending_seal_darkness`（`reached='corruption_ending' \| 'none'`，`history=[] \| undefined \| ['corruption_ending']`） | **隔离**（Step 2B 分支 II） | **隔离**（Step 2B 分支 I） | **隔离**（Step 2B 分支 II） | 非 legacy 缺少 `['seal_darkness', 'corruption_ending']` 演化轨迹支撑；legacy 绝不可携带 seal 标记 |
| `SEAL-04` | 仅有活跃 `flag_v12_ending_shatter_origin`（`!P1_World`） | **隔离**（Step 2B 1.2） | **隔离**（Step 2B 1.2） | **隔离**（Step 2B 1.2） | 无 11 项世界实证的孤立真结局 flag 与坏结局证据冲突 |
| `SEAL-05` | `endingHistory === ['seal_darkness']`（`reached='corruption_ending' \| 'none'`，无论是否带 `flag_v12_ending_seal_darkness`） | **隔离**（Step 2B 分支 II） | **隔离**（Step 2B 分支 I） | **隔离**（Step 2B 分支 II） | 历史数组仅含普通封印而无坏结局条目，与结构化坏结局证据不匹配 |
| `SEAL-06` | `endingHistory === ['seal_darkness', 'corruption_ending']`（`reached='corruption_ending'`，允许带或不带单一 `flag_v12_ending_seal_darkness`；无 `shatter`、无 `HasDualBadFlags`） | **允许（Priority 2 胜出）** | **隔离**（Step 2B 分支 I） | **允许（Priority 2 胜出）** | R8/R13 允许先达成普通 `seal_darkness` 后在线/历史 100 堕落；但 `fall_ominous` 历史绝不可能先经历 `seal_darkness` |
| `SEAL-07` | `endingHistory === ['shatter_origin']`（`!P1_World`） | **隔离**（Step 2B 1.2） | **隔离**（Step 2B 1.2） | **隔离**（Step 2B 1.2） | 真结局历史与坏结局证据互斥 |
| `SEAL-08` | `endingHistory` 同时含 `'shatter_origin'` 与坏结局历史（如 `['shatter_origin', 'corruption_ending']` 或反序） | **隔离**（Step 0 / 1.2） | **隔离**（Step 0 / 1.2） | **隔离**（Step 0 / 1.2） | 互斥终局历史；Step 0 非法多终局组合或 Step 2B 1.2 拦截 |
| `SEAL-09` | 顶层、flag、history 三者互相矛盾（如 `reached='none'` + `hasSealFlag` + `history=['corruption_ending']`；或 `reached='corruption_ending'` + `hasShatterFlag` + `history=['seal_darkness']`） | **隔离**（Step 2B） | **隔离**（Step 2B） | **隔离**（Step 2B） | 跨层三向矛盾，禁止静默洗白，统一进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `SEAL-10` | `flag_v12_ending_seal_darkness` 或 `flag_v12_ending_shatter_origin` 与 `HasDualBadFlags` 同时存在（即便 `history=['seal_darkness','corruption_ending']`） | **隔离**（Step 2B 1.2 / 1.3） | **隔离**（Step 2B 1.2 / 1.3） | **隔离**（Step 2B 1.2 / 1.3） | 仅不含 `seal`/`shatter` 冲突的双坏 flag 享受 R11 Priority 2 例外；混入 `seal`/`shatter` flag 即构成三向标记冲突并隔离 |

注：当 `rawBadEndingEvidence == null` 时，合法 `endingReached='seal_darkness' + endingHistory=['seal_darkness']`（无坏结局字段/flag）由 **Step 7** 保留为 `seal_darkness`；若 `P1_World && hasShatterFlag` 且仅有正常前置 `seal_darkness`（无坏结局、无冲突），由 **Step 1** 返回 `shatter_origin`；两种既定合法行为均不受上述 Step 2B 门禁影响。

---

## 5. P2-01：Step 2A 与 Step 2B 锚点职责边界冻结

### 5.1 两阶段锚点定义与计数隔离

| 维度 | Step 2A：`corroborationCount`（沿用 R3） | Step 2B：`externalAnchorCount`（沿用 R14） |
|---|---|---|
| 核心职责 | 证明 `badEndingEvidence` 的产生前因、时间/数值约束与迁移凭证自身可信 | 证明已通过 Step 2A 的结构化证据与当前外层存档状态跨字段一致 |
| 计入的锚点集合 | **5 锚点**：<br>1. `endingReached` 核心结局<br>2. `endingLocked === true`<br>3. 坏结局 `plotFlag`<br>4. `endingHistory` 中坏结局历史<br>5. 合法旧版原因模板 | **4 个独立外层锚点**：<br>`A1`：`rawEndingReached` 为 `'corruption_ending'` 或 `'fall_ominous'`<br>`A2`：`rawEndingLocked === true`<br>`A3`：存在坏结局 `plotFlag`（`corruption` 或 `fall_ominous`）<br>`A5`：`rawBadEndingLockedReason` 匹配合法坏结局锁定原因模板 |
| 明确排除项 | 不排除旧档内部历史佐证（含锚点 4） | **严格禁止计入**：<br>• `endingHistory`（原锚点 4）<br>• `evidence.legacyMigrationProvenance.preservedOriginMarkers` |
| 单字段重复计数规则 | 同一锚点位置只记 0 或 1（例如 `HasDualBadFlags` 时锚点 3 仍只记 `1`，不得按 flag 个数记 `2`） | 同理，`A1`、`A2`、`A3`、`A5` 各为布尔转 `0 \| 1`，`HasDualBadFlags` 时 `A3` 仍严格只记 `1`，上限为 `4` |

### 5.2 三项严格禁令（防绕过不变量）

1. **禁止 Step 2A 正向穿透 Step 2B**：`Step 2A` 满足 `corroborationCount >= 3`（例如依赖锚点 4 `endingHistory` + `A2` + `A3` 凑满 3），若 Step 2B 的 `externalAnchorCount < 3`（仅 `A2 + A3 = 2`），Step 2B **必须拒绝**（对应 `T-R15-A-05` / `T-R15-ANCHOR-01`）。
2. **禁止 Step 2B 反向证明 Step 2A**：即使外层 `externalAnchorCount === 4`（`A1, A2, A3, A5` 全成立），若 `badEndingEvidence` 缺失必需字段、同档绑定失败、时间戳非法或 legacy 前因不足导致 Step 2A 失败，**必须直接返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**，不得借 Step 2B `externalAnchorCount >= 3` 跳过或反向洗白 Step 2A（对应 `T-R15-ANCHOR-02`）。
3. **禁止 provenance 变相充当外锚**：`preservedOriginMarkers` 仅用于 Step 2A 证明迁移前因来源，在 Step 2B 中不得作为独立外锚或代替缺失的 `A1/A2/A3/A5`（对应 `T-R15-ANCHOR-03`）。

---

## 6. 唯一权威 `checkStep2BCrossFieldConsistency` 伪代码

本伪代码为 Step 2B 唯一权威规范：所有通用跨字段冲突门禁均置于 `kind` 分支之前，3 种 `kind` 均经受完整 `seal`/`shatter` 门禁，无重复、无无效分支、无矛盾短路，第 3–4 节所有矩阵用例均可在此函数内命中唯一确定分支。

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
  // 1. 通用跨字段冲突门禁（全部 3 种 kind 强制执行，严格先于 kind 分支）
  // =========================================================================

  // 1.1 顶层 endingReached 白名单门禁：
  // 仅允许坏结局核心值，或单字段擦除等待自愈的 'none'；
  // 明确拦截 'seal_darkness'、'shatter_origin' 及一切未知字符串/非字符串值。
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

  // 1.2 全 kind 共用真结局矛盾拦截（!P1_World 已确认，任何 shatter flag 或历史条目均互斥隔离）
  if (hasShatterFlag || hist.includes('shatter_origin')) {
    return {
      allowed: false,
      isolationReason: 'step2b_conflicting_shatter_origin_flag_or_history',
    };
  }

  // 1.3 全 kind 共用：seal_darkness 与双坏 flag 三向冲突拦截
  // 注：不拦截无 seal 冲突的纯双坏 flag（保留 T-R11-01 合法 Priority 2 例外）
  if (hasSealFlag && hasDualBadFlags) {
    return {
      allowed: false,
      isolationReason: 'step2b_seal_flag_with_dual_bad_flags_conflict',
    };
  }

  // =========================================================================
  // 2. 按 evidence.kind 细分历史起源与独立外层锚点校验
  // =========================================================================

  // -------------------------------------------------------------------------
  // 分支 I：legacy_fall_ominous_migrated
  // -------------------------------------------------------------------------
  if (evidence.kind === 'legacy_fall_ominous_migrated') {
    // 2.I.1 旧版 fall_ominous 绝不可能先达成 seal_darkness 后迁移为腐化坏结局
    if (hasSealFlag || hist.includes('seal_darkness')) {
      return {
        allowed: false,
        isolationReason: 'step2b_legacy_fo_seal_darkness_conflict',
      };
    }

    // 2.I.2 计算 Step 2B 独立外层锚点（仅 A1, A2, A3, A5；绝不计入 endingHistory 与 preservedOriginMarkers）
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
      // Case A：合法迁移历史 ['fall_ominous', 'corruption_ending']
      // 必须同时满足 independent externalAnchorCount >= 3，不得无条件放行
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

      // 合法旧历史仅保留 ['fall_ominous'] 尚未补写 'corruption_ending'：须外层核心锁三要素齐全
      if (
        hist.length === 1 &&
        hist[0] === 'fall_ominous' &&
        a1CoreReached &&
        a2Locked &&
        a3BadFlag
      ) {
        return { allowed: true };
      }

      // Case B（如 ['corruption_ending']）及其他与 fall_ominous 起源不匹配的历史：Step 2B 拒绝
      return {
        allowed: false,
        isolationReason: 'step2b_legacy_fo_history_origin_mismatch',
      };
    }

    if (historyState === 'empty') {
      // Case C2：显式 [] —— 严格要求 A1 && A2 && A3 同时成立（拒绝 none + []）
      return a1CoreReached && a2Locked && a3BadFlag
        ? { allowed: true }
        : {
            allowed: false,
            isolationReason: 'step2b_legacy_fo_empty_history_insufficient_anchors',
          };
    }

    // Case C1：history === undefined —— 须 ExternalAnchorCount >= 3
    return externalAnchorCount >= 3
      ? { allowed: true }
      : {
          allowed: false,
          isolationReason: 'step2b_legacy_fo_missing_history_insufficient_anchors',
        };
  }

  // -------------------------------------------------------------------------
  // 分支 II：online_corruption_100 或 legacy_corruption_100_normalized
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

  // 若存在活跃 flag_v12_ending_seal_darkness，必须有 ['seal_darkness', 'corruption_ending'] 演化历史支撑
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

## 7. 新增规划测试矩阵（设计规划，未编码且未执行）

声明：以下测试仅为后续 `3A4-1` 源码与测试实施的规划用例，本阶段未修改任何测试文件，也未运行任何测试。

### 7.1 Case A 裁决规划测试（`T-R15-A-01` 至 `T-R15-A-06`）

统一公共前置：`!P1_World`、`evidence = VALID_LEGACY_FO_EVIDENCE`（通过 Step 2A）、`endingHistory = ['fall_ominous', 'corruption_ending']`。

| 用例编号 | 关键输入差异 | 预期结果 |
|---|---|---|
| `T-R15-A-01` | `rawEndingReached = 'corruption_ending'`，`rawEndingLocked = true`，`flag_v12_ending_corruption = true`，无 seal/shatter 冲突 | Step 2A 通过 → Step 2B 通过 → Priority 2 胜出，全局只读 |
| `T-R15-A-02` | `rawEndingReached = 'none'`，`rawEndingLocked = true`，`flag_v12_ending_corruption = true`，`badEndingLockedReason` 合法（`externalAnchorCount = 3`） | Step 2A 通过 → Step 2B 通过 → Priority 2 胜出，恢复 `endingReached = 'corruption_ending'`，全局只读 |
| `T-R15-A-03` | `rawEndingReached = 'seal_darkness'`，其余外锚充足 | Step 2A 通过 → Step 2B 通用门禁 1.1 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-A-04` | `rawEndingReached = 'shatter_origin'`，其余外锚充足 | Step 2A 通过 → Step 2B 通用门禁 1.1 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-A-05` | `rawEndingReached = 'none'`，`rawEndingLocked = true`，`flag_v12_ending_corruption = true`，`badEndingLockedReason = undefined`（`externalAnchorCount = 2 < 3`） | Step 2A（含锚点 4 达 3）通过 → Step 2B Case A 外锚不足拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-A-06` | `rawEndingReached = 'unknown_ending'`，其余外锚充足 | Step 2A 通过 → Step 2B 通用门禁 1.1 白名单拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |

### 7.2 三种 kind 的 `seal`/`shatter` 跨字段测试（`T-R15-SEAL-01` 至 `T-R15-SEAL-10`）

每个编号均按三种合法 `kind`（`online_corruption_100`、`legacy_fall_ominous_migrated`、`legacy_corruption_100_normalized`）分别实例化并断言（`!P1_World`，Step 2A 已通过）：

| 用例编号 | 关键输入状态 | 三种 kind 预期裁决 |
|---|---|---|
| `T-R15-SEAL-01` | `rawEndingReached = 'seal_darkness'` | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-02` | `rawEndingReached = 'shatter_origin'` | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-03` | 仅带活跃 `flag_v12_ending_seal_darkness`，`history = ['corruption_ending']` 或 `[]` | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-04` | 仅带活跃 `flag_v12_ending_shatter_origin` | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-05` | `endingHistory = ['seal_darkness']` | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-06` | `endingHistory = ['seal_darkness', 'corruption_ending']`，`rawEndingReached = 'corruption_ending'`（含带/不带单 `flag_v12_ending_seal_darkness` 子例） | `online_corruption_100` 与 `legacy_corruption_100_normalized` **Priority 2 胜出**；`legacy_fall_ominous_migrated` **返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** |
| `T-R15-SEAL-07` | `endingHistory = ['shatter_origin']` | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-08` | `endingHistory = ['shatter_origin', 'corruption_ending']` | 三种均在 Step 0 / Step 2B 返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-09` | 顶层、flag、history 三向矛盾（如 `reached = 'none'` + `hasSealFlag` + `history = ['corruption_ending']`） | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-SEAL-10` | `flag_v12_ending_seal_darkness`（或 `shatter` flag）+ `HasDualBadFlags`（含 `history = ['seal_darkness', 'corruption_ending']` 子例） | 三种均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |

### 7.3 Step 2A / Step 2B 锚点独立性测试（`T-R15-ANCHOR-01` 至 `T-R15-ANCHOR-06`）

| 用例编号 | 测试场景 | 预期断言 |
|---|---|---|
| `T-R15-ANCHOR-01` | `legacy_fall_ominous_migrated`，`corroborationCount = 3`（靠锚点 4 `endingHistory = ['fall_ominous', 'corruption_ending']` + `A2` + `A3`），`A1 = 0`（`'none'`），`A5 = 0`（`externalAnchorCount = 2`） | Step 2A 通过，Step 2B 因 `externalAnchorCount < 3` 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-ANCHOR-02` | 外层 `A1, A2, A3, A5` 全为 1（`externalAnchorCount = 4`），但 `badEndingEvidence` 时间戳非法或缺少同档绑定（Step 2A 失败） | Step 2A 直接拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，Step 2B 不得执行或反向放行 |
| `T-R15-ANCHOR-03` | `endingHistory = undefined`，`A1 = 0`、`A2 = 1`、`A3 = 1`、`A5 = 0`（`externalAnchorCount = 2`），但 `preservedOriginMarkers` 包含全部 3 个原始来源 | Step 2B 严格忽略 `preservedOriginMarkers`，因 `externalAnchorCount < 3` 拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |
| `T-R15-ANCHOR-04` | `HasDualBadFlags = true`（`corruption` + `fall_ominous` 两个 flag），`A1 = 0`、`A2 = 1`、`A5 = 0`（按单个 `A3` 计入应为 `externalAnchorCount = 2`） | 禁止 `A3` 重复计数为 2；`externalAnchorCount` 严格等于 `2 < 3`，Step 2B 拒绝 |
| `T-R15-ANCHOR-05` | `online_corruption_100` 合法证据 + `T-R11-01` 双坏 flag（无 `seal`/`shatter` 冲突，无 `fall_ominous` 历史） | Step 2A 与 Step 2B 均通过，Priority 2 胜出，保留 `corruption` flag，清理 `fall_ominous` flag |
| `T-R15-ANCHOR-06` | `T-R13-STEP2B-LEGACY-FO-CONFLICT`：`legacy_fall_ominous_migrated`（Step 2A 通过）+ `endingReached = 'none'` + `endingHistory = ['corruption_ending']` + `externalAnchorCount = 3` | Step 2A 通过 → Step 2B Case B 起源不匹配拒绝 → `EVIDENCE_CONFLICT_OR_UNVERIFIABLE` |

### 7.4 既有历史兼容规划用例保留清单

R15 完整保留以下既有规划测试及其预期结论，不作任何削弱：
- `T-R11-01`（双坏 flag + 合法同档 `online_corruption_100` 证据 + `!P1_World` + 无 seal/shatter 冲突 → Priority 2 胜出）
- `T-R12-01`（`online_corruption_100` + `none` + `[]` → 方案 A 自愈为 `corruption_ending`）
- `T-R12-02`（`online_corruption_100` + `none` + `['corruption_ending']` → 恢复 `corruption_ending`）
- `T-R12-03-NO-EVIDENCE`（无有效证据 + `none` + `['corruption_ending']` → Step 5A 拦截）
- `T-R13-STEP2A-LEGACY-FO`（`legacy_fall_ominous_migrated` Step 2A 证据通过）
- `T-R13-STEP2B-LEGACY-FO-CONFLICT`（`legacy_fall_ominous_migrated` Step 2A 通过、Step 2B 因 `['corruption_ending']` 拒绝）
- `T-R14-*`（C1 `undefined` 须 `externalAnchorCount >= 3`，C2 `[]` 须 `A1 && A2 && A3`，D 类冲突全隔离）

---

## 8. 与既有设计基线（R3 / R8 / R10 / R13 / R14）的兼容性核验

| 基线文档 | 冻结约束 | R15 兼容性结论 |
|---|---|---|
| `R3` | `corroborationCount` 五锚点定义与 `legacyMigrationProvenance` 多源佐证 | **完全兼容**：Step 2A 原封不动沿用 R3 五锚点；R15 仅在 Step 2B 禁止将锚点 4 与 `preservedOriginMarkers` 复用为独立外锚 |
| `R8` | `C1`–`C4` 跨字段一致性原则与 `seal_darkness` / `shatter_origin` 冲突隔离 | **完全兼容**：Step 0/1/2B/5 将 `seal_darkness` 与 `shatter_origin` 跨层矛盾统一隔离，同时保留合法 `['seal_darkness', 'corruption_ending']` |
| `R10` | 16 组真值表、双坏 flag `HasDualBadFlags` 与 `!HasDualBadFlags` 准入 `Admit_P1` | **完全兼容**：Step 1 `Admit_P1` 与 16 组真值表零改动；仅对无端混入 `seal`/`shatter` flag 的双坏 flag 在 Step 2B 1.3 补充隔离 |
| `R13` | `online_corruption_100` 测试夹具与 Step 2A / Step 2B 拆分测试（`T-R11-01`、`T-R12-01..02`、`T-R13-*`） | **完全兼容**：`T-R11-01`、`T-R12-01`、`T-R12-02` 在分支 II 均满足所有门禁且不被 `hasSealFlag` 误伤；`T-R13-*` 两段语义保持不变 |
| `R14` | Case B（`['corruption_ending']` 起源冲突）、C1（`undefined`）与 C2（`[]`）差异化恢复门槛、JS `.length === 33` 勘误 | **完全兼容**：未发现 C1/C2 与 R3/R8 冲突；Case A 文字规则正式补全进权威伪代码，修复了 R14 §4.1 的两处伪代码缺口 |

---

## 9. 未解决项、只读声明与实施前依赖

1. **未解决 / 尚未实施项**：
   - `3A4-1`、`3A4-2`、`3A4-3` 全部生产源码修改与单元测试编写尚未开始（需待设计审核正式 PASS 后方可执行）；
   - 本文列出的 `T-R15-A-*`、`T-R15-SEAL-*`、`T-R15-ANCHOR-*` 均为设计规划测试，**尚未编码、尚未执行、不得视为已通过测试**。
2. **只读合规声明**：
   - 本次仅新增 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R15.md`；
   - 未修改 `DESIGN-01` 及 `R1`–`R14` 任何历史报告；
   - 未修改 `src/**` 生产源码、测试源码、配置、依赖、存档或 CSV；
   - 未合并 `main`，未改动 `origin/main`。
