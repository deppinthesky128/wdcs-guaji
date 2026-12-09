# Stage XII-BATCH3-3A4-DESIGN-01-R12｜Priority 2 例外测试输入冻结补充报告

> 文档性质：**R11 最小只读测试输入冻结补充报告**（处理 GPT 独立复审提出的唯一 `P2-01`；不重新设计 R10 Priority 规则，不修改 R10 16 组真值表，不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或 `DESIGN-01` / `R1`–`R11` 历史报告；不进入 `3A4-1` 源码实施）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 固定父提交（R11）：`23ecf0013a32fbf556328f7b25745b2231ee10c5`
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`–`R11`

---

## 1. 任务定位与问题总览

GPT 对 [`Stage-XII-BATCH3-3A4-DESIGN-01-R11.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R11.md)（提交 `23ecf0013a32fbf556328f7b25745b2231ee10c5`）独立复审仅提出一项 **`P2-01`**：`T-R11-01` 中将 `endingReached`、`endingHistory` 与多种候选 `badEndingEvidence.kind` 并列混写，输入组合未完全冻结。

本报告通过以下三项精准定稿彻底消除歧义，**对 R10 优先级链路及 16 组真值表保持零改动**：

| 修订编号 | 解决目标 | 核心冻结结论 |
| --- | --- | --- |
| **`R12-FIX-01`** | 冻结 `T-R11-01` 标准认证输入 | 将 `T-R11-01` 唯一固定为 `endingReached = 'corruption_ending'`、`endingHistory = ['corruption_ending']`、唯一确定 `kind: 'online_or_real_settlement'` 完整 `badEndingEvidence` 对象、`saveId`、`enteredAt`、`triggeredAt` 与 `now`；不再混用多种候选 `kind` 或擦除态。 |
| **`R12-FIX-02`** | 裁决 `endingReached='none'` + `endingHistory=[]` + 有效 `badEndingEvidence` | **明确选择方案 A**：独立拆出规划用例 **`T-R12-01`**，在 `P1_World = false` 且无 `'shatter_origin'`/`'seal_darkness'` 冲突时，完整有效同档 `badEndingEvidence` **足以恢复被擦除的 `endingReached` 与空历史，Priority 2 胜出**（`corruption_ending` 全局只读）。绝不在同一用例内混用 `[]` 与 `['corruption_ending']`。 |
| **`R12-FIX-03`** | 明确 `endingReached='none'` + `endingHistory=['corruption_ending']` 的完整边界 | 显式消除 `badEndingEvidence` 存在性与 `P1_World` 的隐含假设：① **无有效 `badEndingEvidence`（`undefined`/校验失败）** 一律在 `Step 1A/1B` / `Step 2A` / **`Step 5A`（R6/R8 C3 跨字段门禁）** **拒绝并隔离**（`T-R12-03` / `T-R8-A1`）；② `P1_World = true` + 有效证据在 `Step 1A/1B` 隔离；③ `P1_World = false` + 有效且种类匹配 `'corruption_ending'` 之 `badEndingEvidence`（`'online_or_real_settlement'` / `'legacy_3a3_2_r1_migrated'`）按 `R1-FIX-01` 在 Step 2B 允许 Priority 2 恢复被擦 `endingReached`（`T-R12-02`）。 |

---

## 2. `R12-FIX-01`：`T-R11-01` 唯一冻结标准认证输入与预期

*(以下为 `T-R11-01` 的唯一规范输入定义，彻底取代 R11 §3.2 表中的括号多选/候选写法；仅作 `3A4-1` 测试规划，本阶段未编写也未运行)*

### 2.1 唯一确定输入夹具

```ts
// 确定性时间与身份锚点
const TEST_NOW = 1_750_000_000_000;
const TEST_ENTERED_AT = 1_700_000_000_000;
const TEST_TRIGGERED_AT = 1_749_999_990_000; // <= TEST_NOW + 300_000，且 >= TEST_ENTERED_AT
const TEST_SAVE_ID = 'save_r11_priority2_exception_01';

// 完整、确定、同档且可通过 validateV12BadEndingEvidence 校验的单一证据对象
const TEST_BAD_ENDING_EVIDENCE: Volume12BadEndingEvidence = {
  kind: 'online_or_real_settlement',
  schemaVersion: 1,
  saveId: 'save_r11_priority2_exception_01',
  triggerEnding: 'corruption_ending',
  triggeredAt: 1_749_999_990_000,
  capturedInMapId: 'xii_m24_primordial_ultimate_altar', // Ch7 权威地图 ID (VOLUME12_ALTAR_FINAL_MAP_ID)
  corruptionAtTrigger: 100,
  corroborationCount: 2,
  sourceMarkers: [
    'online_exposure_100',
    'map:xii_m24_primordial_ultimate_altar',
  ],
};

// 状态核心输入切片
const inputState = {
  saveId: TEST_SAVE_ID,
  realmIndex: 29,
  stage: 'immortal',
  lore: {
    plotFlags: [
      'flag_v11_volume_completed',
      'flag_v12_ending_corruption',    // HasCorruptionFlag = true
      'flag_v12_ending_fall_ominous',  // HasFallOminousFlag = true (HasDualBadFlags = true)
    ], // 不含 flag_v12_ending_shatter_origin / flag_v12_ending_seal_darkness
  },
  volume12: {
    enteredAt: TEST_ENTERED_AT,
    v12Corruption: 100,
    v12CorruptionLastSettledAt: TEST_TRIGGERED_AT,
    endingReached: 'corruption_ending',
    endingHistory: ['corruption_ending'],
    endingLocked: true,
    badEndingLockedReason:
      '在第七篇黑暗祭坛承受高浓度原初侵蚀同化（>=95），坠入不可逆侵蚀坏结局。',
    badEndingEvidence: TEST_BAD_ENDING_EVIDENCE,
    // 不满足 11 项完整真结局条件 -> P1_World = false
  },
};
```

### 2.2 判定树逐级推导与唯一预期断言

1. **Step 0**：`isValidNowTimestamp(1_750_000_000_000)` 为真、`saveId` 非空；`rawEndingHistory = ['corruption_ending']` 属基础 7 种合法序列之一。
2. **Step 1**：`P1_World = false` → 跳过 Priority 1。
3. **Step 2A**：调用 `validateV12BadEndingEvidence(TEST_BAD_ENDING_EVIDENCE, TEST_SAVE_ID, TEST_NOW)` → 校验 `kind`、`schemaVersion === 1`、`saveId === TEST_SAVE_ID`、`triggerEnding === 'corruption_ending'`、`capturedInMapId === 'xii_m24_primordial_ultimate_altar'`（Ch7 合法地图）、`corruptionAtTrigger === 100`（`[95, 100]`）、`historicalCorruptionAtMigration === undefined`、`TEST_ENTERED_AT <= triggeredAt <= TEST_NOW + 300_000`、`corroborationCount === 2 === sourceMarkers.length` 全部通过 → **`valid: true`**。
4. **Step 2B**：`rawEndingHistory` 为 `['corruption_ending']`（无 `'shatter_origin'`、无 `'fall_ominous'`、非 `['seal_darkness']`），`rawEndingReached` 为 `'corruption_ending'`（非 `'seal_darkness'`），与 `kind: 'online_or_real_settlement'` 完全自洽 → **通过**。
5. **落点 `WIN_P2`（Priority 2 胜出）**：
   - `endingReached === 'corruption_ending'`
   - `endingHistory === ['corruption_ending']`
   - `badEndingEvidence` 原样保留（`kind === 'online_or_real_settlement'`, `triggeredAt === 1_749_999_990_000`）
   - `lore.plotFlags` **保留 `flag_v12_ending_corruption`**，**清理移除 `flag_v12_ending_fall_ominous`**
   - `endingLocked === true`
   - `checkGlobalSaveWriteAccess(normalizedState, 'tick', TEST_NOW).allowed === false`（全局只读锁定）

---

## 3. `R12-FIX-02`：单字段/双状态擦除恢复场景唯一裁决（选择方案 A）

### 3.1 待裁决输入

```ts
P1_World = false;
endingReached = 'none';
endingHistory = [];
// 同时持有完整有效、同 saveId 的 badEndingEvidence（采用与 §2.1 同结构之 TEST_BAD_ENDING_EVIDENCE，无 shatter_origin / seal_darkness 冲突）
```

### 3.2 唯一裁决：**方案 A — Priority 2 胜出，有效结构化证据足以恢复被擦除的 `endingReached` 与空历史**

### 3.3 规则与历史模型依据（不改动 R10 Priority 规则与 16 组真值表）

1. **`R1-FIX-01` 权威核心不变量**：`badEndingEvidence` 的设计初衷正是为了建立防单/双常规字段篡改的结构化锁定证据（明确要求：“已成立的坏结局不能因 `endingReached` 被异常清空而解锁”）。
2. **`endingHistory = []` 不构成异质结局冲突**：与 `['seal_darkness']` 或 `['shatter_origin']` 不同，空数组 `[]` **未声称任何相互冲突的结局**，它仅表示常规历史容器被清空或未写入；此时同时存在的 `TEST_BAD_ENDING_EVIDENCE` 带有 `saveId` 绑定、Ch7 实证地图、触发侵蚀值 `100` 与合法触发时间戳，属于权威高可信凭证。
3. **与 R9 / R10 既有文档 100% 吻合**：
   - 依据 R9 §3（第 81 行）与 R10 §4 判定树 `Step 2B`，当 `P1_World = false`、`badEndingEvidence` 通过 Step 2A，且 `endingHistory = []`（不含 `'shatter_origin'`、`'fall_ominous'`、非 `['seal_darkness']`）且 `endingReached !== 'seal_darkness'` 时，**Step 2B 放行，落入 Priority 2（`WIN_P2`）**；
   - 若同时存在 `HasDualBadFlags = true`（如 R10 真值表第 16 行），Priority 2 一并清理 `flag_v12_ending_fall_ominous` 并保留 `flag_v12_ending_corruption`。
4. **独立用例隔离原则**：本场景单独编号为 **`T-R12-01`**，与 **`T-R11-01`**（`endingReached = 'corruption_ending'`, `endingHistory = ['corruption_ending']`）彻底分立，绝不在同一测试用例中混用 `[]` 与 `['corruption_ending']`。

---

## 4. `R12-FIX-03`：边界说明（`endingReached = 'none'` + `endingHistory = ['corruption_ending']`）

针对以下输入，必须显式消除 **`badEndingEvidence` 是否存在/有效** 以及 **`P1_World` 是否成立** 两项前置条件，禁止依赖未声明的隐含假设：

```ts
endingReached = 'none';
endingHistory = ['corruption_ending'];
```

| 子情形 | 显式前置假设 | 命中判定树具体门禁 | 唯一裁决结果 | 规则依据与与 R8/R9/R10 兼容性 |
| :---: | :--- | :--- | :---: | :--- |
| **3A** | **`badEndingEvidence = undefined`**（无有效证据），`P1_World = false` | `Step 0(过)` → `Step 1(否)` → `Step 2(无证跳过)` → `Step 3(非4A)` → `Step 4(4B缺D/H3/核心印证跳过)` → **`Step 5A`（R6/R8 C3 坏结局历史与 `'none'` 跨字段一致性硬门禁：`rawEndingHistory` 含 `'corruption_ending'` 且未获认证）** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（**拒绝通过**，全局只读隔离） | 严格遵循 R8 A1（`T-R8-A1`）与 R6 §3.2.2 C3：没有有效强证据时，孤立 `['corruption_ending']` 历史与 `'none'` 矛盾，绝不允许洗白回 `'none'` 或无证升级。 |
| **3B** | **`badEndingEvidence = undefined`**（或校验失败），`P1_World = true` | **`Step 1B`**（`rawEndingHistory` 含 `'corruption_ending'`，且若有损坏证据亦命中 **`Step 1A`**） | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（**拒绝通过**，全局只读隔离） | 与 R8 A4/C4 及 R9 §2.2 一致：真实坏历史互斥，Priority 1 绝不洗白。 |
| **3C** | **`badEndingEvidence` 存在但校验失败**（`saveId` 不符 / 过期 / 缺必填值），`P1_World = false` | **`Step 2A`**（`validateV12BadEndingEvidence === false`） | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（**拒绝通过**，全局只读隔离） | 无效证据绝不放行。 |
| **3D** | **`badEndingEvidence` 有效**，但 **`P1_World = true`** | **`Step 1A` & `Step 1B`** | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（**拒绝通过**，全局只读隔离） | 与 R10 第 3 节不变项（`T-R10-05`）及 R7 Case 2/3 完全一致：双强实证碰撞不可互相洗白。 |
| **3E** | **`badEndingEvidence` 有效，但 `kind === 'legacy_fall_ominous_migrated'`**（与 `endingHistory = ['corruption_ending']` 缺失 `'fall_ominous'` 起源矛盾），`P1_World = false` | **`Step 2B`**（`kind` 与历史起源不匹配：`legacy_fall_ominous_migrated` 迁移存档历史必须包含 `'fall_ominous'` 而非纯净 `['corruption_ending']`） | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（**拒绝通过**，全局只读隔离） | 消除 `Step 2B` 对 `kind` 的隐含假设，保证证据种类与历史演化轨迹严格同源。 |
| **3F** | **`P1_World = false`**，无 `shatter_origin` / `seal_darkness` 冲突，且**明确持有同 `saveId`、有效且种类匹配之 `badEndingEvidence`（`kind === 'online_or_real_settlement'` 或 `'legacy_3a3_2_r1_migrated'`）** | `Step 0(过)` → `Step 1(否)` → `Step 2A(过)` → **`Step 2B(过：历史含 `'corruption_ending'` 与 `evidence` 同指唯一终局，`endingReached='none'` 为被擦除普通字段)` → `WIN_P2`** | **允许 Priority 2 胜出（收敛 `'corruption_ending'`，恢复锁定、`endingLocked = true`、全局只读）** | 1. **历史真实性依据**：有效 `online_or_real_settlement` / `legacy_3a3_2_r1_migrated` 凭证与 `endingHistory = ['corruption_ending']` **双方一致指向同一 `corruption_ending` 历史**，仅 `endingReached` 单字段异常退回 `'none'`；<br>2. **R1/R8/R9/R10 兼容性**：完全兑现 `R1-FIX-01` 第 2 条（不允许清零 `endingReached` 导致已认证坏结局解锁），且与 R8 §2.1.4 L53、R9 §3 L81 及 R10 Step 2B 100% 一致。 |

---

## 5. 新增规划测试用例汇总（`T-R11-01` 冻结版 + `T-R12-01` ~ `T-R12-03`，未实施未执行）

| 用例 ID | 固定核心输入（`now = 1_750_000_000_000`, `saveId = TEST_SAVE_ID`, `enteredAt = 1_700_000_000_000`） | 命中门禁 | 唯一预期输出 |
| --- | --- | --- | --- |
| **`T-R11-01`** *(冻结唯一版)* | `P1_World=false`, `HasDualBadFlags=true`, `endingReached='corruption_ending'`, `endingHistory=['corruption_ending']`, `badEndingEvidence = TEST_BAD_ENDING_EVIDENCE ('online_or_real_settlement', triggeredAt=1_749_999_990_000, capturedInMapId='xii_m24_primordial_ultimate_altar', corruptionAtTrigger=100, corroborationCount=2)` | `Step 2A` → `Step 2B` → `WIN_P2` | **Priority 2 胜出**：`endingReached='corruption_ending'`, `endingHistory=['corruption_ending']`, 保留 `TEST_BAD_ENDING_EVIDENCE`, 保留 `flag_v12_ending_corruption`, 清理 `flag_v12_ending_fall_ominous`, `endingLocked=true`, 全局只读。 |
| **`T-R12-01`** *(`R12-FIX-02` 方案 A)* | `P1_World=false`, `HasDualBadFlags=true`（以及无双 flag 单组变体）, **`endingReached='none'`**, **`endingHistory=[]`**, **`badEndingEvidence = TEST_BAD_ENDING_EVIDENCE`** | `Step 2A` → `Step 2B` → `WIN_P2` | **Priority 2 胜出**：恢复 `endingReached='corruption_ending'`, `endingHistory=['corruption_ending']`, `endingLocked=true`, 保留 `flag_v12_ending_corruption`, 清理 `flag_v12_ending_fall_ominous`, 全局只读。 |
| **`T-R12-02`** *(`R12-FIX-03` 3F)* | `P1_World=false`, `HasDualBadFlags=true`, **`endingReached='none'`**, **`endingHistory=['corruption_ending']`**, **`badEndingEvidence = TEST_BAD_ENDING_EVIDENCE ('online_or_real_settlement')`** | `Step 2A` → `Step 2B` → `WIN_P2` | **Priority 2 胜出**：恢复 `endingReached='corruption_ending'`, `endingHistory=['corruption_ending']`, `endingLocked=true`, 清理旧 `fall_ominous` flag, 全局只读。 |
| **`T-R12-03`** *(`R12-FIX-03` 3A/3E)* | `endingReached='none'`, `endingHistory=['corruption_ending']`, 分别测：① `badEndingEvidence = undefined`；② `badEndingEvidence.kind = 'legacy_fall_ominous_migrated'`（`P1_World=false`） | ① **`Step 5A`（R8 C3 门禁）**；② **`Step 2B`（kind 冲突）** | **均返回 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**（全局只读隔离；绝不洗白回 `'none'`，亦不放行错配证据）。 |

---

## 6. 不变项核验与只读声明

1. **R10 不变项全量核验**：
   - Priority 1、Priority 2、Priority 4A、Priority 4B 优先级顺序：零改动。
   - R10 第 2.3 节 16 组真值表：零改动。
   - 双坏 flag + 无有效证据（`T-R10-04`）、`P1_World=true` + 双坏 flag（`T-R10-03`）、`P1_World=true` + 有效坏结局证据（`T-R10-05`）：全部继续进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`。
   - `P1_World=false` + 双坏 flag + 有效 Priority 2 证据 + 无跨字段冲突（`T-R11-01` / `T-R12-01` / `T-R12-02`）：正常 Priority 2 胜出并清理 `flag_v12_ending_fall_ominous`。
2. **严格只读声明**：本任务**仅新增** `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R12.md`；**未修改** `DESIGN-01`、`R1`–`R11` 历史报告、任何 `src/**` 生产源码、测试源码、配置、依赖、存档或 CSV。
3. **未实施未运行声明**：未进入 `3A4-1` 源码实施，未合并 `main`，未改动 `origin/main`；第 5 节规划用例尚未编写与运行。
4. 推送至 `test/xii-batch3-3a4-design-01` 后立即停止，**不自行宣布整体设计 PASS**，等待 GPT 独立复审。
