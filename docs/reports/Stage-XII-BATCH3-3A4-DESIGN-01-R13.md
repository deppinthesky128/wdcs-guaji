# Stage XII-BATCH3-3A4-DESIGN-01-R13｜R1 证据结构兼容性修正与最终测试夹具冻结

> 文档性质：**只读证据结构兼容与测试夹具冻结补充报告**（处理 GPT 对 R12 独立复审提出的 `P1-01` 与 `P2-01`；不重新设计 Priority 1/2/4A/4B 判定树，不修改 R10 16 组真值表，不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或 `DESIGN-01` / `R1`–`R12` 历史报告；不进入 `3A4-1` 源码实施）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 固定父提交（R12）：`6787cf834efeba03551d003416f5dee2ca8e071e`
> 固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> 历史参照基线：`test/volume-12-map-01 @ 1b90966bba0d437da8e809c1d12a69077bf712b7`
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`–`R12`

---

## 1. 任务定位与问题总览

GPT 对 [`Stage-XII-BATCH3-3A4-DESIGN-01-R12.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R12.md)（提交 `6787cf834efeba03551d003416f5dee2ca8e071e`）独立复审指出以下两项问题：

| 问题编号 | 级别 | R12 原文问题定位 | R13 修订章节与结论 |
| --- | :---: | :--- | --- |
| **`R13-FIX-01`** | **P1** | R12 §2.1 `TEST_BAD_ENDING_EVIDENCE` 误用了 `online_or_real_settlement`、`legacy_3a3_2_r1_migrated`、`capturedInMapId` 与未定义的 `corroborationCount` / `sourceMarkers` 字段，不兼容 [`R1 §2.3`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md#L105-L139) 与 [`DESIGN-01 §4.1`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md#L120-L131) 冻结的 `Volume12BadEndingEvidence` 结构 | 第 2 节：完全回归 **R1 §2.3 唯一规范结构**（仅使用 `'online_corruption_100'` / `'legacy_fall_ominous_migrated'` / `'legacy_corruption_100_normalized'`、`triggerMapId`、`corruptionAtTrigger`、`triggeredAt`、`reason` 及 `legacy_fall_ominous_migrated` 专用之 `legacyMigrationProvenance`），移除一切非 R1 枚举与非权威字段。 |
| **`R13-FIX-02`** | — | `T-R11-01`、`T-R12-01`、`T-R12-02` 需按 R1 冻结结构重新固化 | 第 3 节：使用 `online_corruption_100` 完整标准夹具重新冻结上述 3 个 Priority 2 用例，保留既有全部裁决与方案 A。 |
| **`R13-FIX-03`** | **P2** | R12 §4/§5（`T-R12-03` Case ②）直接切换 `kind = 'legacy_fall_ominous_migrated'` 但未按 R1/R3 补齐合法迁移前因，混杂了 Step 2A 证据结构检验与 Step 2B 跨字段冲突拒绝 | 第 4 节：将 `legacy_fall_ominous_migrated` 测试严格拆分为 **子用例 A（仅验证 Step 2A 结构与迁移前因通过：`T-R13-STEP2A-LEGACY-FO`）** 与 **子用例 B（在通过 Step 2A 的有效证据上叠加 `endingReached='none'` + `endingHistory=['corruption_ending']` 触发 Step 2B 跨字段冲突隔离：`T-R13-STEP2B-LEGACY-FO-CONFLICT`）**，不再混为一谈。 |

---

## 2. `R13-FIX-01`（P1）：唯一规范 `Volume12BadEndingEvidence` 结构与在线 100 标准夹具

### 2.1 R1 冻结类型与严格禁止项

严格以 [`Stage-XII-BATCH3-3A4-DESIGN-01-R1.md` §2.3](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md#L110-L139) 与 [`Stage-XII-BATCH3-3A4-DESIGN-01-R3.md` §3.1](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md#L38-L72) 为唯一证据结构规范：

```ts
export type Volume12BadEndingEvidenceKind =
  | 'online_corruption_100'
  | 'legacy_fall_ominous_migrated'
  | 'legacy_corruption_100_normalized';

export interface Volume12BadEndingEvidence {
  kind: Volume12BadEndingEvidenceKind;
  /** online_corruption_100 / legacy_corruption_100_normalized 必为 100；legacy_fall_ominous_migrated 为真实有限值 (0..100) */
  corruptionAtTrigger: number;
  /** online_corruption_100 必填合法 V12 地图 ID (isV12Map)；迁移/归一化种类允许 null 或合法 V12 地图 ID */
  triggerMapId: string | null;
  /** 有限正时间戳：enteredAt <= triggeredAt <= 时钟容差上界 */
  triggeredAt: number;
  /** 长度 <= 240 且严格匹配 V12_BAD_ENDING_REASON_PREFIXES[kind] */
  reason: string;
  /** 仅 kind === 'legacy_fall_ominous_migrated' 时必填，其余 kind 不得要求 */
  legacyMigrationProvenance?: Volume12LegacyMigrationProvenance;
}
```

**明确禁令（修正 R12 §2.1 越界写法）：**
1. 禁止使用 `online_or_real_settlement`、`legacy_3a3_2_r1_migrated` 等未在 R1 冻结的 `kind`；
2. 禁止使用 `capturedInMapId` 替代 `triggerMapId`；
3. 禁止使用 `schemaVersion`、`triggerEnding`、`corroborationCount`、`sourceMarkers` 等未在 R1 类型定义中的字段充当 `Volume12BadEndingEvidence` 必需字段或权威校验条件（`TEST_BAD_ENDING_EVIDENCE` 中彻底删除上述额外字段，不参与合法性判定）。

### 2.2 标准在线 100 证据夹具与 8 项约束核验

`T-R11-01`、`T-R12-01`、`T-R12-02` 统一采用以下标准 `online_corruption_100` 证据对象与完整同档上下文：

```ts
// 确定性时间锚点与身份绑定（配合 R4/R5 纯函数注入 now，禁止校验内直调 Date.now()）
const TEST_NOW = 1_750_000_000_000;
const TEST_ENTERED_AT = 1_700_000_000_000;
const TEST_TRIGGERED_AT = 1_749_999_990_000;
const TEST_SAVE_ID = 'save_r13_priority2_fixture_01';

// 唯一标准在线证据夹具（严格匹配 R1 §2.3）
const TEST_BAD_ENDING_EVIDENCE: Volume12BadEndingEvidence = {
  kind: 'online_corruption_100',
  corruptionAtTrigger: 100,
  triggeredAt: 1_749_999_990_000,
  triggerMapId: 'xii_m24_primordial_ultimate_altar',
  reason: '在第十二卷【原初祭坛】在线侵蚀达到 100，触发不可逆侵蚀坏结局。',
};
```

**逐条核对任务书全部 8 项约束：**
1. **R1 必需字段完备**：仅包含 R1 冻结之全部 5 个必需字段（`kind`、`corruptionAtTrigger`、`triggerMapId`、`triggeredAt`、`reason`），`legacyMigrationProvenance` 为 `undefined`（仅 `legacy_fall_ominous_migrated` 必填）。
2. **`reason` 前缀与语义**：以 `'在第十二卷【'` 开头（命中 R1 `V12_BAD_ENDING_REASON_PREFIXES.online_corruption_100`），且包含 `'在线侵蚀达到 100'`，非空、长度 34（`<= 240`）。
3. **`triggerMapId` 真实合法**：`'xii_m24_primordial_ultimate_altar'`（[`volume12WorldData.ts:79,110`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L77-L110) 真实 V12 地图 ID，满足 `isV12Map(triggerMapId) === true` 且非 `null`）。
4. **`triggeredAt` 时间边界**：`1_700_000_000_000 (enteredAt) <= 1_749_999_990_000 <= 1_750_000_000_000 (now)`，同时满足 R1 上界 `<= Math.max(now, Date.now()) + 86_400_000` 与 R4/R5 纯注入时钟上界 `<= now + 300_000`（纯验证函数不直调 `Date.now()`）。
5. **`corruptionAtTrigger`**：有限数值且严格等于 **`100`**。
6. **同档上下文绑定（绝不只靠字符串匹配伪造同档关系）**：
   - 嵌入在完整 `GameState`（`saveId: TEST_SAVE_ID`）内部的 `volume12.badEndingEvidence`，由真实存档上下文（`hasExternalEvidence = true`、已解锁并校验通过的槽位载荷 / `WDCS1` 载体）及第十二卷在档因果状态联合约束，**不靠在 `badEndingEvidence` 上虚设一个可复制粘贴的 `saveId` 字符串来宣称同档**；
   - 跨槽/副本扫描时，由 `SaveKeyNamespace`（`primary`/`backup`/`preRecovery`/`resetBackupArchive`）与 `V12TerminalLockRecord`（同时校验槽位键映射 `namespaceId` 与所属存档 `saveId` 及内部嵌套 `badEndingEvidence` 一致性）共同保证同档强绑定。
7. **具备在线 100 触发前因与端到端边界声明**：
   - `inputState` 必须同时具备真实的在线 100 因果前提：`isModEnabled(state, 'perfect_zhetian') === true`、`realmIndex === 29`、`stage === 'immortal'`、`lore.plotFlags` 含 `'flag_v11_volume_completed'`、`volume12.enteredAt = TEST_ENTERED_AT (> 0)`、`volume12.v12Corruption = 100`、`volume12.v12CorruptionLastSettledAt = TEST_TRIGGERED_AT`、`unlockedMaps` 包含 `'xii_m24_primordial_ultimate_altar'`；
   - **明确验证范围声明**：本节与第 3 节构造的静态夹具仅用于验证 **Priority 2 读档/归一化权威恢复语义**（`parseSaveJson` / `loadSaveSlot` / `reconcileV12AuthorityProgress`），**不能**仅凭手工构造一个静态 `TEST_BAD_ENDING_EVIDENCE` 对象就宣称已验证真实在线生产触发链；真实在线触发链须由独立端到端测试（经 `advanceGame` → `tickGame` → `settleV12CorruptionExposure` 从 `99 → 100` 自动生成 `online_corruption_100` 凭证并持久化，如 R2 `E01` / R4 §4）另行验证。
8. **非 R1 定义字段处理**：不将 `corroborationCount`、`sourceMarkers`（R6 草案）作为权威验证字段，本规范夹具直接彻底移除。

---

## 3. `R13-FIX-02`：重新冻结三个 Priority 2 测试用例（`T-R11-01`、`T-R12-01`、`T-R12-02`）

*(以下全部用例仍属 `3A4-1` 阶段规划测试，本阶段未编写也未运行；共同前置上下文：无 `flag_v12_ending_shatter_origin` / `flag_v12_ending_seal_darkness`，`P1_World = false`，同档上下文 `saveId = TEST_SAVE_ID`，开启 `perfect_zhetian`，`realmIndex = 29`，`stage = 'immortal'`，`enteredAt = TEST_ENTERED_AT`，`v12Corruption = 100`，`v12CorruptionLastSettledAt = TEST_TRIGGERED_AT`，`now = TEST_NOW`，`badEndingEvidence = TEST_BAD_ENDING_EVIDENCE`)*

### 3.1 `T-R11-01`（Priority 2 双坏 `flag` 标准认证例外）

- **冻结输入**：
  - `P1_World = false`
  - `HasDualBadFlags = true`（`lore.plotFlags` 含 `'flag_v11_volume_completed'`、`'flag_v12_ending_corruption'`、`'flag_v12_ending_fall_ominous'`）
  - `volume12.endingReached = 'corruption_ending'`
  - `volume12.endingHistory = ['corruption_ending']`
  - `volume12.endingLocked = true`
  - `volume12.badEndingEvidence = TEST_BAD_ENDING_EVIDENCE`（同档在线 100 因果上下文）
  - 无 `shatter_origin` / `seal_darkness` 冲突
- **预期结果**：
  - Step 2A 通过 → Step 2B 通过 → **Priority 2 胜出**；
  - `endingReached === 'corruption_ending'`、`endingHistory === ['corruption_ending']`；
  - 保留 `'flag_v12_ending_corruption'`、清理 `'flag_v12_ending_fall_ominous'`；
  - 保留有效 `TEST_BAD_ENDING_EVIDENCE`、`endingLocked === true`、全存档全局只读。

### 3.2 `T-R12-01`（方案 A：单/双核心状态擦除恢复）

- **冻结输入**：
  - `P1_World = false`
  - `HasDualBadFlags = true`（以及仅单/无坏 `flag` 对照变体）
  - `volume12.endingReached = 'none'`
  - `volume12.endingHistory = []`
  - `volume12.endingLocked = false`
  - `volume12.badEndingEvidence = TEST_BAD_ENDING_EVIDENCE`（同档在线 100 因果上下文）
  - 无 `shatter_origin` / `seal_darkness` 冲突
- **预期结果**：
  - Step 2A 通过 → Step 2B 通过 → **Priority 2 胜出**（保持方案 A 裁决）；
  - 恢复 `endingReached === 'corruption_ending'`、规范 `endingHistory = ['corruption_ending']`、`endingLocked === true`；
  - 保留 `'flag_v12_ending_corruption'`（并清理 `'flag_v12_ending_fall_ominous'`）、全局只读。

### 3.3 `T-R12-02`（`endingReached = 'none'` + `['corruption_ending']` + 有效在线证据恢复）

- **冻结输入**：
  - `P1_World = false`
  - `volume12.endingReached = 'none'`
  - `volume12.endingHistory = ['corruption_ending']`
  - `volume12.badEndingEvidence = TEST_BAD_ENDING_EVIDENCE`（同档在线 100 因果上下文）
  - 无 `shatter_origin` / `seal_darkness` 冲突
- **预期结果**：
  - Step 2A 通过 → Step 2B 通过 → **Priority 2 胜出**；
  - 恢复规范 `endingReached === 'corruption_ending'`、保持规范 `endingHistory === ['corruption_ending']`、`endingLocked === true`、全局只读。

---

## 4. `R13-FIX-03`（P2）：拆分 `legacy_fall_ominous_migrated` 测试为 Step 2A 与 Step 2B 两层

为彻底消除 R12 中“未先构造完备合法 `legacy_fall_ominous_migrated` 前因，就在同一条结果里声称 `Step 2B` 冲突拒绝”的层次混淆，正式将迁移证据验证拆为以下两个**严格分离的独立子用例**（同时继续保留 `T-R12-03` 中 **`badEndingEvidence = undefined` 命中 Step 5A 隔离**的独立反例）：

### 4.1 标准合法迁移证据对象（供子用例 A 与子用例 B 共同前置使用）

依据 [`R1 §2.3`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md#L117-L139) 与 [`R3 §3.1/3.2`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md#L43-L100)：

```ts
const VALID_LEGACY_FO_EVIDENCE: Volume12BadEndingEvidence = {
  kind: 'legacy_fall_ominous_migrated',
  corruptionAtTrigger: 97, // R1 §2.3: 0..100 有限历史实测值；R3: 不人为伪造 95
  triggerMapId: 'xii_m24_primordial_ultimate_altar', // R1 允许 null 或合法 V12 地图
  triggeredAt: 1_740_000_000_000, // enteredAt (1_700_000_000_000) <= triggeredAt <= now (1_750_000_000_000)
  reason: '由旧版 fall_ominous 坏结局存档迁移为不可逆侵蚀坏结局。', // 精确匹配 R1 V12_BAD_ENDING_REASON_PREFIXES
  legacyMigrationProvenance: {
    sourceType: 'flag_v12_ending_fall_ominous',
    historicalCorruptionAtMigration: 97, // 与 corruptionAtTrigger 真实一致
    preservedOriginMarkers: [
      'flag_v12_ending_fall_ominous',
      'ending_reached_fall_ominous',
    ], // 严格不含迁移产物 flag_v12_ending_corruption
    migratedAt: 1_745_000_000_000, // enteredAt <= migratedAt <= now + skew
  },
};
```

### 4.2 子用例 A：`T-R13-STEP2A-LEGACY-FO`（仅验证 Step 2A 证据有效性）

- **输入前置**：
  - 使用上述 `VALID_LEGACY_FO_EVIDENCE` 置于同档上下文（`saveId = TEST_SAVE_ID`、`perfect_zhetian` 开启、`realmIndex = 29`、`enteredAt = 1_700_000_000_000`、`v12Corruption = 97`、`now = 1_750_000_000_000`）；
  - 配备与之匹配的合法迁移后历史上下文：`endingReached = 'corruption_ending'`、`endingHistory = ['fall_ominous', 'corruption_ending']`、`endingLocked = true`、`plotFlags` 含 `'flag_v12_ending_corruption'`。
- **预期与断言范围**：
  - **`validateV12BadEndingEvidence` / Step 2A 严格通过**（证明该迁移证据的 `kind`、`reason` 前缀、`triggerMapId`、`corruptionAtTrigger`、所有时间边界、`legacyMigrationProvenance` 前因及同档上下文绑定全部合法有效）；
  - 且在匹配的兼容历史下，Step 2B 亦可通过并幂等保留 `'corruption_ending'` 全局只读。

### 4.3 子用例 B：`T-R13-STEP2B-LEGACY-FO-CONFLICT`（仅验证 Step 2B 跨字段冲突拒绝）

- **输入前置**：
  - **原封不动复用子用例 A 中已证明可通过 Step 2A 的 `VALID_LEGACY_FO_EVIDENCE` 与同档合法前因时间上下文**；
  - 唯一改动外层结局历史组合为：
    ```ts
    P1_World = false;
    endingReached = 'none';
    endingHistory = ['corruption_ending']; // 不包含 'fall_ominous'，且无任何相容迁移历史声明
    ```
- **预期与断言范围**：
  1. **Step 2A 必须首先判定通过**（明确排除了“证据本身字段/前因非法导致的失败”）；
  2. **Step 2B 跨字段一致性检查拒绝**：因 `kind === 'legacy_fall_ominous_migrated'`（声称起源于 `'fall_ominous'`）与显式非空却完全不含 `'fall_ominous'` 的纯 `endingHistory = ['corruption_ending']` + `endingReached = 'none'` 历史轨迹矛盾；
  3. 最终返回 **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**；
  4. 存档进入**全局只读隔离态**（绝不洗白回 `'none'`，亦不放行 Priority 2 收敛）。

*(另：无证据对照用例 **`T-R12-03-NO-EVIDENCE`** 仍保持：`endingReached = 'none'` + `endingHistory = ['corruption_ending']` + `badEndingEvidence = undefined` → `Step 5A` 拦截为 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`，与上述两子用例职责完全正交。)*

---

## 5. 严格不变项与历史兼容性核查

1. **R10 16 组真值表**：完全不变（第 4/8/13–16 行等全部裁决不变）。
2. **Priority 1、Priority 2、Priority 4A、Priority 4B 优先级**：完全不变。
3. **关键不变裁决全部保留**：
   - 双坏 flag + 无有效证据（`T-R10-04`）→ `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`；
   - `P1_World = true` + 双坏 flag（`T-R10-03`）→ `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`；
   - `P1_World = true` + 有效坏结局证据（`T-R10-05`）→ `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`；
   - `P1_World = false` + 双坏 flag + 有效同档 Priority 2 证据（`T-R11-01`）→ Priority 2 胜出；
   - `endingReached='none' + endingHistory=[] + 有效证据` 方案 A（`T-R12-01`）→ Priority 2 胜出；
   - `endingReached='none' + endingHistory=['corruption_ending']` 边界裁决（`T-R12-02` / `T-R13-STEP2B-LEGACY-FO-CONFLICT` / `T-R12-03-NO-EVIDENCE`）→ 完全保留，并消除 `R12` 与 `R1 §2.3` 之间的证据结构断裂。
4. **`R1`–`R12` 历史报告**：保持全文原文零修改。

---

## 6. 只读声明与 Git 交付范围

1. **严格只读声明**：本次任务**仅新增** `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R13.md`；**未修改**任何 `src/**` 生产源码、测试源码、配置、依赖、存档、CSV 或 `DESIGN-01` / `R1`–`R12` 历史报告。
2. **未实施未运行声明**：未进入 `3A4-1` 源码实施，未合并 `main`，未修改 `origin/main`；第 3–4 节规划用例均为后续实施清单，尚未编写与执行。
3. **分支与基线**：
   - 分支：`test/xii-batch3-3a4-design-01`
   - 固定父提交（R12）：`6787cf834efeba03551d003416f5dee2ca8e071e`
   - 固定源码基线：`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
   - 相对固定源码基线累计文档清单：仅包含 `Stage-XII-BATCH3-3A4-DESIGN-01.md` 与 `R1`–`R13` 共 **14** 份设计文档（提交推送后实测核验 `git diff --stat`）。
4. 推送至 `test/xii-batch3-3a4-design-01` 后立即停止，**不自行宣布整体设计 PASS**，等待 GPT 独立复审。
