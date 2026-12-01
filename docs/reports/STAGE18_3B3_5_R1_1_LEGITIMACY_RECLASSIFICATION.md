# Stage 18.3-B-3-5-R1.1｜证据等级、独立路径、里程碑快照与流派对照重分类报告

- 审计基线：[`STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv)、[`STAGE18_3B3_5_R1_BUILD_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_BUILD_MATRIX.csv)、[`STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv)
- 修订产物：[`STAGE18_3B3_5_R1_1_LEGITIMACY_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_1_LEGITIMACY_MATRIX.csv)（保持全部 `15` 列 Schema，共 `89` 条数据行 + `1` 行表头）
- 复核测试：[`stage18_3b3_5_r1_1_evidence_audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts)（`B35-R1.1-02`）

---

## 1. R1 原报告统计口径偏差清单

只读审查发现原 R1 报告在统计“组数”与“行数”时存在以下 **4 处口径混用问题**，本次 R1.1 全部予以明确纠偏：

1. **同一路径的多个境界快照被重复计为多个独立组（`5` → `1`）**：
   - `R1_REAL_R23`、`R1_REAL_R24`、`R1_REAL_R25`、`R1_REAL_R26`、`R1_REAL_R27` 系 **`B35-R1-02` 单条连续时序存档（`Lv.1 → R27`）上的 5 个境界里程碑检查点**，并非 5 条独立运行的养成链路；
   - 其中前 `4` 条（`R23..R26`）重标为 **`REAL_GAMEPLAY_MILESTONE`**，仅终点 `R1_REAL_R27` 代表 Path 1 的独立成长链路记入 `REAL_GAMEPLAY_PROGRESSION`。
2. **R28 流派对照探针被混入 `REAL_GAMEPLAY_PROGRESSION`（`3` → `GAMEPLAY_DERIVED_BUILD_PROBE`）**：
   - `R1_STYLE_R28_QUASIDI_10_{blade,sword,five_elements}` 是从真实 R28 Q10 毕业状态克隆后切换 `combatBuild.activeStyleId` 并固定满真气循环打靶（`evaluateCombatProbe`）的受控流派对照探针，并非 3 条独立的从零成长路线。
   - 因此原 R1 宣称的 “`REAL_GAMEPLAY_PROGRESSION (9 组)`” 实际结构为：`5`（Path 1 快照）+ `1`（Path 2）+ `3`（R28 流派探针）= `9` 行；**真正独立的零注入时序成长路径严格为 `2` 条**（`R00→R27` 与 `R00→R28 Q1..Q10`）。
3. **R29 流派对照探针与 R29 终局主链被合并计为 `7` 组**：
   - 原 R1 “`PARTIALLY_GAMEPLAY_DERIVED (7 组)`” 实际是 `1` 条桥接后终局推图主链（`R1_PARTIAL_R29_FULL_CHAIN`）加上从该状态派生的 `6` 条受控流派对照探针（`R1_STYLE_R29_BEYOND_DAO_10_*` 与 `R1_STYLE_R29_COPPER_COFFIN_*`）。
   - 本次将所有 `9` 条受控流派切换对照行（`3` 条源自真实 R28 状态 + `6` 条源自部分派生 R29 状态）统一清晰归类为 **`GAMEPLAY_DERIVED_BUILD_PROBE`**（并在 `notes` 与 `injected_fields` 明确区分各自基础链路）。
4. **合成基准条数与总行数笔误更正**：
   - [`STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv) 共有 **`89` 条数据行**（`72` 条原 B-3-5 + `17` 条 R1 新增行 + `1` 行 CSV 表头 = `90` 非空行；原 R1 文本误写为 `72 + 18`）。
   - [`STAGE18_3B3_5_R1_BUILD_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_BUILD_MATRIX.csv) 中实测共有 **`57` 条数据行**（含 `15` 条 R23..R27 宠物对照行、`6` 条 R28 Q1/Q10 对照行、`27` 条三流派 `no_pet/low_pet_lv1/real_grown_pet` 对照行，以及 **`9` 条 `synthetic_cap_t3` 合成满级对照行**；原 R1 报告简写为 `72 + 3` 系按 3 组场景口算而非 `9` 行明细）。

---

## 2. R1 vs R1.1 证据等级重分类精确对照表（89 条合法性矩阵明细）

| 证据等级 (`evidence_tier`) | R1 原计数 | R1.1 修订计数 | 包含 `group_id` 与准确工程定性 |
|---|---:|---:|---|
| **`REAL_GAMEPLAY_PROGRESSION`**（独立时序真实成长主链） | 9 | **2** | `R1_REAL_R27`（Path 1：`Lv.1 → R27`，311 笔真杀账本）与 `R1_REAL_R28_Q1_Q10`（Path 2：`Lv.1 → R28 Q1..Q10`，10 笔真杀账本）。注：单场在线击杀沿用战前 HP/Qi 重置夹具，详述见资源夹具审计报告。 |
| **`REAL_GAMEPLAY_MILESTONE`**（同链中间境界里程碑快照） | 0 | **4** | `R1_REAL_R23`、`R1_REAL_R24`、`R1_REAL_R25`、`R1_REAL_R26`（均为 Path 1 `Lv.1 → R27` 连续运行中的中间突破检查点，`pet_bamboo_hound` 实测分别成长至 Lv.733 / 1,146 / 2,167 / 2,907）。 |
| **`GAMEPLAY_DERIVED_BUILD_PROBE`**（派生受控流派比较探针） | 0 | **9** | • **源自真实 R28 状态（3 条）**：`R1_STYLE_R28_QUASIDI_10_{blade,sword,five_elements}`<br>• **源自部分派生 R29 状态（6 条）**：`R1_STYLE_R29_BEYOND_DAO_10_{blade,sword,five_elements}` 与 `R1_STYLE_R29_COPPER_COFFIN_{blade,sword,five_elements}`<br>均克隆自真实/派生毕业态并切换 `activeStyleId`，运行固定每帧满 Qi 的 `evaluateCombatProbe` 测算 TTK（非独立推进，亦非自然资源管理实测）。 |
| **`PARTIALLY_GAMEPLAY_DERIVED`**（单点桥接 R29 终局验证链） | 7 | **1** | `R1_PARTIAL_R29_FULL_CHAIN`：克隆自真实 `P7(Q10)` 状态，仅对 `bossCategoryKills.{xianzun,xianwang,quasidi}` 从 `10 → 99,999` 实施显式单点桥接（`L1175` 技能循环实改 `0 / 18` 项），继而经官方 `unlockTalent` 解锁 `tal_base_uex_primordial_origin` 与 `attemptRealmBreakthrough`、`tickCombat` 击败 31+ 名 R29 终局首领，Qilin 升至 `Lv.29,515,683`。 |
| **`NOT_VERIFIED`**（纯零注入真实阻断边界） | 1 | **1** | `R1_REAL_R29_ZERO_INJ_PROBE`：纯零注入停在 `R28 → R29` 门槛：`bossCategoryKills` 仅 `10 / 99,999`（xianzun/xianwang/quasidi 三系）及 `tal_base_uex_primordial_origin` 因缺 `quasidi: 100` 击杀而停在 `UEX (0 / 1 门)`。 |
| **`SYNTHETIC_PRESEEDED_BENCHMARK`**（预置压力测试矩阵） | 72 | **72** | `ORIG_B35_01..72`（另需合并披露 [`STAGE18_3B3_5_R1_BUILD_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_BUILD_MATRIX.csv) 中另附的 **`9` 条 `synthetic_cap_t3` 合成满级对照行**，合计合成对照 `72 + 9 = 81` 行）。 |
| **合法性矩阵总计 (`LEGITIMACY_MATRIX`)** | **89** | **89** | 与原 CSV 89 条数据行逐一对应，零遗漏、零删改历史文件。 |

---

## 3. 真实击杀账本（`443` 笔 `tickCombat` 事件）按路径分布核实

[`STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv) 共记录 `443` 笔连续 `tickCombat` 击杀事件，均处于**战前满血满蓝夹具 + 战中无额外重置**条件下经由正式 `handleMonsterDefeated -> grantActivePetXpFromKill` 结算：

- `R1_CHRONO_R00_R27`（Path 1）：`311` 笔
- `R1_CHRONO_R28_Q1_Q10`（Path 2）：`10` 笔
- `R1_CHRONO_R28_R29_PROBE`（R29 零注入试炼击杀）：`6` 笔
- `R1_PARTIAL_R29`（R29 桥接后终局连战）：`116` 笔
- **闭环指标核实**：`bigint_conserved === 'true'` 严格为 **`443 / 443`**；`triggered_catchup === 'true'` 为 **`404`** 次；在这 2 条未出现宠物经验反超人物等级的真实流程跑次中，`overflow_xp_after !== '0'` 为 `0` 笔（历史溢出累计与追平机制由独立单元/回归套件 B-3-2 / B-3-5 专测覆盖）。
