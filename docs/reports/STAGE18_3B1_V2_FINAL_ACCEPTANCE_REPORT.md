# Stage 18.3-B-1-V2 终验总报告（Final Acceptance Report）

- **项目**：《武道长生录》（Mod：`perfect_zhetian`）
- **阶段**：Stage 18.3-B-1-V2（Real Progression Verification）
- **验收结论**：**CONDITIONAL PASS**
- **核心结论**：从一个经严格审计的合法 R27 毕业角色 `P0` 出发，在不修改任何生产代码、不注入未来资源、不绕过系统入口的前提下，通过游戏正式系统接口逐阶段推进至 R28 准仙帝（`P1` -> `P2`），锻造并装备 B1-2 准仙帝三件套后按严格前置顺序依次击败 **Q1–Q10 全 10 尊准仙帝首领**（在线 TTK `0.35s–1.40s`、零阵亡、零吃药，离线模拟 `10/10 MATCH`）。之所以评为 **CONDITIONAL PASS**（而非无条件 PASS），是因为本轮真实路径审计同步暴露了两项生产体系中客观存在的真实限制（未擅自修改生产代码掩盖，完整留档）：
  1. **开局即启用 Mod 时 R2->R3 数值墙阻塞**：`applyModGlobalMonsterCalibration` 对早期首领（如 R2->R3 `bandit_chief`：`7,325,500 HP / 3,507 ATK / 12,650 DEF`）执行了高倍率全局校准，导致从 R00 直接开启 Mod 的常规开局会在 `R2->R3` 合法停滞（负向探针测试 Test 257 已实证）；因此合法 `P0` 基线严格遵循“原版推进至 R27 毕业 -> 于 P0 启用 `perfect_zhetian` Mod”。
  2. **离线过程遥测粒度缺失（`OUTCOME_ONLY`）**：`offlineSystem` 仅返回聚合结果（击杀数、时长 `30s`、最终 HP、安全撤退布尔值），未输出逐帧命中次数、技能释放次数与伤害累计明细，故 Q1–Q10 过程一致性全部诚实定级为 `OUTCOME_ONLY`（不将其混同于 `EXACT_MATCH`）。

---

## 一、核心保护约束核查

| 保护项 | 核查结果 | 证据来源 |
|---|---|---|
| 生产代码零修改（`systems/*`、`data/*`、`engine.ts` 等） | **PASS** | 仅新增测试运行器 `stage18_3b1_v2_runner.ts` 与测试 `stage18_3b1_v2.test.ts`，零修改正式战斗/数值/装备/Boss 文件 |
| 历史 256 项回归测试 100% 保留并通过 | **PASS** | `npm test` 输出 `1..256` 全部 `ok` |
| R27 `P0` 零未来泄漏（零 R28+ 装备/Boss/天赋） | **PASS** | `r27Legal=true`、`leakedR28Items=[]`、`leakedR28Bosses=[]`、`leakedR28Talents=[]` |
| 属性点预算约束（初始 + `3*(lv-1)` + 境界突破奖励） | **PASS** | 全阶段 `P0..P7` 已分配 + 未分配点数均严格小于等于合法上限 |
| 鲲鹏第五阶原著封印保护锁完好 | **PASS** | `P2` 阶段 `kunpeng.stage === 4` 且 `checkKunpengNextStage(p2).canAdvance === false` |
| R29 装备穿戴门禁（R28 不可强穿 R29+ 装备） | **PASS** | `R29_WEAR_GATE_CHECK` 事件在 `realmIndex=28` 时被 `inventorySystem.equipInventoryItem` 拒绝 |
| `0HP` 禁止吃药复活不变式 | **PASS** | 在线与离线均零阵亡、零 0HP 回血复活 |
| Git 零操作约束（未执行 `add`/`commit`/`push`） | **PASS** | 全程未执行任何写 Git 命令，且未覆盖任何历史报告 |

---

## 二、阶段快照演进总览（P0 -> P7）

| 阶段 | 触发节点 | 境界 | 等级 | 宗门（贡献） | 宠物（出战） | 鲲鹏 | 称号数 | 天赋数 | 核心装备变化 |
|---|---|---|---:|---|---|---:|---:|---:|---|
| `P0` | R27 合法毕业 | `R27:仙王` | 34,682 | `none(0)` | `pet_flame_qilin:Lv1/T1`（待出战） | 0 | 0 | 176 | `eq_emperor_dao_blade` 等原版前27境顶配 |
| `P1` | V1–V10 渡坝 + R28 突破 | `R28:准仙帝` | 35,496 | `none(0)` | `pet_flame_qilin:Lv1/T1`（待出战） | 2 | 17 | 293 | 新增 `eq_r3_mo_abyss_cloak`、完成 `v10_dam_landing_anchor` |
| `P2` | Q1 前正式养成 + B1-2 锻造 | `R28:准仙帝` | 1,972,296 | `sect_taixu_immortal(3155)` | `pet_flame_qilin:Lv1/T1`（已激活） | 4 | 23 | 340 | 在线锻造并穿戴 `eq_quasidi_abyss_halberd` / `eq_quasidi_astral_armor` / `eq_quasidi_void_greaves` + `eq_eternal_mirror_eyewear` |
| `P3` | `Q1` 击杀后 | `R28:准仙帝` | 1,976,707 | `sect_taixu_immortal(3155)` | `pet_flame_qilin:Lv1/T1`（已激活） | 4 | 23 | 342 | 解锁 `tal_exp_base_ex2_1`、`tal_exp_base_ex2_11` |
| `P4` | `Q3` 击杀后 | `R28:准仙帝` | 2,115,675 | `sect_taixu_immortal(3155)` | `pet_flame_qilin:Lv1/T1`（已激活） | 4 | 23 | 344 | 解锁 `tal_base_ex3_blood_ocean_body`、`tal_exp_base_ex2_3` |
| `P5` | `Q6` 击杀后 | `R28:准仙帝` | 2,566,356 | `sect_taixu_immortal(3155)` | `pet_flame_qilin:Lv1/T1`（已激活） | 4 | 23 | 345 | 解锁 `tal_exp_base_ex2_5` |
| `P6` | `Q9` 击杀后 | `R28:准仙帝` | 3,145,766 | `sect_taixu_immortal(3155)` | `pet_flame_qilin:Lv1/T1`（已激活） | 4 | 23 | 348 | 解锁 `tal_base_ex3_time_sands`、`tal_exp_base_ex2_7`、`tal_exp_base_ex2_9` |
| `P7` | `Q10` 通关收官 | `R28:准仙帝` | 3,349,515 | `sect_taixu_immortal(3155)` | `pet_flame_qilin:Lv1/T1`（已激活） | 4 | 23 | 349 | 解锁 `tal_base_ex3_myriad_dao_blade`，全 10 尊 Q1–Q10 首领通缉清零 |

---

## 三、Q1–Q10 实战结果与在线/离线一致性摘要

- **Q1–Q10 严格顺序前置检验（`PREREQ_GATE_CHECK`）**：每一步均满足 `curAvail=true` 且 `nextBlocked=true`，10/10 严格通过。
- **在线击杀结果**：10/10 全部胜利，TTK 区间 `0.35s–1.40s`，战前 HP `5.41e23–5.78e23`、ATK `2.12e23–2.25e23`、DEF `5.09e23–5.46e23`，在线耗药 `0`，全部存活保留满血态结束战斗。
- **离线结果一致性（Outcome Parity）**：10/10 均为 `MATCH`（在线胜利 = 离线 `kills >= 1`，均未撤退）。
- **战斗过程一致性（Combat Process Parity）**：10/10 诚实定级为 `OUTCOME_ONLY`（`OfflineReport` 缺少逐次出手与伤害轨迹，见 `STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv`）。

---

## 四、自动构建与测试验证摘要

| 检查命令 | 结果 | 关键统计 |
|---|---|---|
| `npm test` | **PASS**（退出码 0） | **263/263** 通过（256 项历史测试 + 7 项 V2 测试），耗时 `64,216.45 ms` |
| `npm run lint` | **PASS**（退出码 0） | `tsc --noEmit` 零错误 |
| `npx tsc --noEmit` | **PASS**（退出码 0） | 全仓类型检查零错误 |
| `npm run build` | **PASS**（退出码 0） | `vite build` 1766 modules，耗时 `2.26s` |

---

## 五、交付物索引

- **测试代码**：[`src/game/stage18_3b1_v2_runner.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts)、[`src/game/stage18_3b1_v2.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2.test.ts)
- ** companion 审计报告**：
  - [`STAGE18_3B1_V2_PROGRESSION_AUDIT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_PROGRESSION_AUDIT.md)
  - [`STAGE18_3B1_V2_FAILURE_ANALYSIS.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_FAILURE_ANALYSIS.md)
  - [`STAGE18_3B1_V2_TEST_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_TEST_REPORT.md)
- **自动导出的 7 份 CSV 数据集**（共 `30,849` 行）：
  - [`STAGE18_3B1_V2_PROGRESSION_EVENTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_PROGRESSION_EVENTS.csv)（9,656 行）
  - [`STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv)（9 行）
  - [`STAGE18_3B1_V2_RESOURCE_LEDGER.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_RESOURCE_LEDGER.csv)（21,147 行）
  - [`STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv)（4 行）
  - [`STAGE18_3B1_V2_BOSS_RESULTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_BOSS_RESULTS.csv)（11 行）
  - [`STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv)（11 行）
  - [`STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv)（11 行）
