# Stage XII-BATCH3-3A4-DESIGN-01-R11｜源码基线与 Priority 2 例外测试补充报告

> 文档性质：**R10 最小只读补充报告**（不修改任何生产源码、测试源码、配置、依赖、存档、CSV 或前序 `DESIGN-01` / `R1`–`R10` 历史报告；不改变 R10 既有裁决与 16 组真值表；不进入 `3A4-1` 源码实施）。
>
> 仓库：`deppinthesky128/wdcs-guaji`
> 设计分支：`test/xii-batch3-3a4-design-01`
> 固定父提交（R10）：`5a2bf4207fcb47860d41a8b2205231f795942868`
> 正确固定源码基线：`test/xii-batch3-3a3-2-r1 @ 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`（40 位完整 SHA）
> 前序设计文档：`Stage-XII-BATCH3-3A4-DESIGN-01.md`、`R1`、`R2`、`R3`、`R4`、`R5`、`R6`、`R7`、`R8`、`R9`、`R10`

---

## 1. 任务定位与修订概览

本报告为 [`Stage-XII-BATCH3-3A4-DESIGN-01-R10.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R10.md)（提交 `5a2bf4207fcb47860d41a8b2205231f795942868`）的最小只读补充，仅覆盖以下两项补充项：

| 修订编号 | 主题 | 核心内容 |
| --- | --- | --- |
| **`R11-FIX-01`** | 固定源码基线 40 位 SHA 核验与澄清 | 明确固定源码基线 `test/xii-batch3-3a3-2-r1` 真实可读 40 位 SHA 为 **`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`**（纠偏 39 位缺 `2` 错写 `3a176966bff04eaffcbbc0aebf3c9d947c6d66e`）；核验相对 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 至 R10 仅新增 `DESIGN-01` 与 `R1`–`R10` 共 11 份设计文档，零源码/测试/配置/存档/CSV 变更，且不改动 R10 任何设计裁决。 |
| **`R11-FIX-02`** | 补充 Priority 2 双坏 `flag` 合法例外测试 **`T-R11-01`** | 补充针对 R10 真值表第 16 行（`P1_World = false && HasDualBadFlags = true && badEndingEvidence = valid` 且无 `shatter_origin`/`seal_darkness` 冲突）的规划测试 `T-R11-01`，并与 `T-R10-03`、`T-R10-04`、`T-R10-05` 作出严格边界对照。 |

---

## 2. `R11-FIX-01`：固定源码基线 SHA 核验说明

1. **正确固定源码基线 SHA 实测核验**：
   - 错误引用形式（39 位，在 `eaffc2bbc` 中缺失字符 `2`）：`3a176966bff04eaffcbbc0aebf3c9d947c6d66e`
   - 正确 40 位完整 SHA：**`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`**
   - 经对仓内分支及 Git 对象库核验（`git rev-parse origin/test/xii-batch3-3a3-2-r1` 与 `git cat-file -t 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 返回 `commit`），该 40 位 SHA 指向可由 GitHub 正常读取的 `test/xii-batch3-3a3-2-r1` 基线提交；由于任务禁止修改 R1–R10 既有文本，以本 R11 作为正式统一引用记录。
2. **相对正确固定源码基线（`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e..5a2bf4207fcb47860d41a8b2205231f795942868`）实测变更集**：
   - `git diff --stat 3a176966bff04eaffc2bbc0aebf3c9d947c6d66e..5a2bf4207fcb47860d41a8b2205231f795942868` 共 **`11 files changed, 3471 insertions(+)`**，全部为以下 11 份设计文档：
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md`（499 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md`（263 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R2.md`（193 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md`（299 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R4.md`（311 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R5.md`（375 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R6.md`（382 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R7.md`（422 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R8.md`（283 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R9.md`（242 行）
     - `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R10.md`（202 行）
   - **不存在任何生产源码、测试源码、配置、依赖、存档或 CSV 变更**。
3. **规则零改动声明**：`R11-FIX-01` 仅修正/确认固定源码基线 SHA 引用，**不改变 R10 的任何设计裁决、16 组真值表或判定树逻辑**。

---

## 3. `R11-FIX-02`：Priority 2 双坏 `flag` 合法认证例外测试（`T-R11-01`）

### 3.1 规则定位（不改变 R10 既有规则）

R10 第 2.2 节第 4 条与第 2.3 节真值表第 16 行已冻结以下合法例外：

```ts
P1_World = false;
HasCorruptionFlag = true;   // flag_v12_ending_corruption = true
HasFallOminousFlag = true;  // flag_v12_ending_fall_ominous = true
badEndingEvidence = valid;  // 完整、同档、同种兼容且通过 validateV12BadEndingEvidence
```

当且仅当 **不存在 Priority 1 完整真结局实证（`P1_World = false`）**、**`badEndingEvidence` 完整通过 Step 2A 验证**、且 **不存在 `shatter_origin`、`seal_darkness` 或其他跨字段冲突（Step 2B 通过）** 时：
- 系统**不得因 `HasDualBadFlags === true` 而提前将该已认证坏结局打入隔离**；
- **Priority 2 正常胜出**：保持 `'corruption_ending'` 规范终局、保留既有合法 `badEndingEvidence`、保留 `flag_v12_ending_corruption`、将遗留旧版 `flag_v12_ending_fall_ominous` 清理收口为唯一规范状态、`endingLocked = true`，并维持全存档全局只读锁定（符合 `D01` 与 [`volume12System.ts:2423-2429`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2423-L2429) 规范清洗规则）。

### 3.2 新增规划测试用例：`T-R11-01`（未编码、未运行）

> 本用例仅列入 **`3A4-1` 阶段设计测试规划**，本阶段**不编写或运行测试源码**。

| 用例 ID | 输入前置条件（`now = 1_750_000_000_000`） | 沿 R10 判定树执行路径 | 预期规范输出与全量断言 |
| --- | --- | --- | --- |
| **`T-R11-01`**<br>*Priority 2 双坏 `flag` 合法认证例外* | • `P1_World = false`（无 11 项完整真结局实证，无 `flag_v12_ending_shatter_origin`）<br>• `flag_v12_ending_corruption = true` 且 `flag_v12_ending_fall_ominous = true`（`HasDualBadFlags = true`）<br>• 持有有效、同 `saveId`、时间合法的 `badEndingEvidence`（如 `kind: 'online_or_real_settlement'` 或 `'legacy_3a3_2_r1_migrated'` 配 `endingHistory: ['corruption_ending']` / `[]`；或 `'legacy_fall_ominous_migrated'` 配 `['fall_ominous','corruption_ending']`）<br>• `endingReached` 为 `'corruption_ending'`（或单核心字段被擦为 `'none'`）<br>• 无 `'shatter_origin'`、无 `'seal_darkness'` 顶层/历史冲突 | `Step 0(结构与now通过)` → `Step 1(P1_World=false跳过)` → `Step 2(evCheck.present=true)` → **`Step 2A(证据校验通过)`** → **`Step 2B(无shatter/seal/kind冲突，通过)`** → **`WIN_P2 (Priority 2 胜出)`** | 1. 权威裁决状态：规范坏结局认证通过（**绝不进入 `EVIDENCE_CONFLICT_OR_UNVERIFIABLE`**）；<br>2. `volume12.endingReached === 'corruption_ending'`；<br>3. 保留既有有效 `badEndingEvidence`（零篡改、零重复写时标）；<br>4. `lore.plotFlags` **保留 `flag_v12_ending_corruption`**；<br>5. `lore.plotFlags` **清理移除 `flag_v12_ending_fall_ominous`**；<br>6. `volume12.endingLocked === true`；<br>7. `checkGlobalSaveWriteAccess(state, ..., now).allowed === false`（存档进入全局只读状态）。 |

### 3.3 与 `T-R10-03`、`T-R10-04`、`T-R10-05` 精确边界对照表

| 测试用例 | `P1_World` | `HasDualBadFlags` | `badEndingEvidence` | 其他跨字段冲突 | 判定树落点 | 预期结论 | 核心边界语义 |
| --- | :---: | :---: | --- | :---: | --- | --- | --- |
| **`T-R10-03`** | `true` | `true` | `undefined`（无证据） | 无额外冲突 | `Step 1D_Dual` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | 11 项完整真结局 **禁止静默剥离** 互相冲突的双坏 `flag`。 |
| **`T-R10-04`** | `false` | `true` | `undefined`（无证据） | 无其他强证 | `Step 5C` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | **双坏 `flag` + 无有效证据 → 强制隔离**（禁止当作普通孤立 flag 洗白回 `'none'`，亦禁止无证自愈）。 |
| **`T-R10-05`** | `true` | `true` | **有效** | 11 项完整实证与坏结局实证并存 | `Step 1A` | **`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`** | **真结局完整实证与有效坏结局实证双强直接碰撞**，禁止互相洗白覆盖，强制隔离。 |
| **`T-R11-01`** | `false` | `true` | **有效** | **无 `shatter_origin`/`seal_darkness` 冲突** | `Step 2A` → `Step 2B` → `WIN_P2` | **Priority 2 胜出：`'corruption_ending'`**（清理 `flag_fall_ominous`，保留 `flag_corruption`，全局只读） | **双坏 `flag` + 有效 Priority 2 证据且无其他冲突 → 合法认证收口为唯一规范坏结局状态**（不得提前被 `HasDualBadFlags` 误隔离）。 |

---

## 4. 与 R1–R10 兼容性核查

- **Priority 1 / Priority 2 / Priority 4A / Priority 4B 规则**：`R11` 零改动上述四条优先级判定逻辑。
- **R10 16 组真值表**：`T-R11-01` 直接将 R10 第 2.3 节真值表第 16 行具象化为可验证测试条目，与第 1–15 行完全相容、无一冲突。
- **R1–R9 既有冻结规则**：`D01`–`D04`、`R6-FIX-01`~`03`、`R7-FIX-01`~`04`、`R8-FIX-01`、`R9-FIX-01`~`03`（含 `R1-B-03`、`R1-B-05`、合法 `seal_darkness`、`3A3-2-27` Case 2 策略收紧）全部原样保留。

---

## 5. 只读声明与 Git 差异统计

1. **严格只读声明**：本次任务**仅新增** `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R11.md`；**未覆盖或修改** `DESIGN-01`、`R1`–`R10`、任何 `src/**` 生产源码、测试源码、配置、依赖、存档、CSV 或历史审计报告。
2. **未实施未运行声明**：未进入 `3A4-1` 源码实施，未合并 `main`，未修改 `origin/main`；`T-R11-01` 仅作后续阶段规划用例，未编写也未运行。
3. **Git 交付与差异统计边界**：
   - 分支：`test/xii-batch3-3a4-design-01`
   - 固定父提交（R10）：`5a2bf4207fcb47860d41a8b2205231f795942868`
   - 正确固定源码基线：`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
   - 相对 R10 父提交变更：`1 file changed`（仅新增 `docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R11.md`，准确行数、`git diff --stat` 与新提交 SHA 于提交推送后实测输出）；相对正确源码基线 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 累计为 `12 files changed`（全部为 `DESIGN-01` + `R1`–`R11` 设计文档）。
4. 推送至 `test/xii-batch3-3a4-design-01` 后即刻停止，**不自行宣布 R11 PASS**，等待 GPT 独立 GitHub 复审结果。
