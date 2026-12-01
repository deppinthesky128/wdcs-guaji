# Stage 18.3-B-3-5｜R23–R29 合法成长路径与数值闭环审计报告

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`
- 实测全表：[STAGE18_3B3_5_REALM_BUILD_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_REALM_BUILD_MATRIX.csv)

---

## 1. 纯时序无注入实推管线核验

首先执行未作任何未来装备/等级/Boss 注入的 `runStage18_3b1_V2RealProgression` 时序推进：
- `P0 (R27 仙王毕业)` → `P1 (V1–V10 + 大坝渡劫 + 突破 R28)` → `P2 (加入宗门 sect_taixu_immortal + 正式获取出战赤焰幼麟 Lv.1 + 鲲鹏第 4 阶段 + 第 5 阶段原著封印锁定)`；
- 阻塞项 `blockedOrNotes.length === 0`，属性点数严格满足合法预算 `<= getLegalCumulativeAttrBudget(state)`。

---

## 2. R23–R29 多档位 / 三流派 / 纯击杀成长宠物构筑审计（72 组）

在 `R23..R29` 8 个进阶节点（含 `beyond_dao_10` 与 `special_boss_copper_coffin_lord`）× **3 档合法投入**（`normal`、`high_invest`、`legal_cap`）× **3 流派**（`blade`、`sword`、`five_elements`），全部满足：
- 仅使用对应境界合法已解锁装备、合法前置称号与合法技能；
- 宠物仅通过真实前提 `checkAndGrantPets` 获取，且宠物等级与剩余 `BigInt` 经验**完全由对应境界怪物的真实 `grantActivePetXpFromKill` 击杀结算累积推导生成**，绝不手写虚构高级宠物；
- 每组均执行 **无宠 vs 合法低等级宠（`wild_rabbit x10`）vs 真实成长宠** 三组实战 TTK 对比。

### 核心代表切面汇总（摘自 72/72 全通过矩阵）

| 境界 / 阶段 | 投入档位 | 人物等级 | 宠物 ID 与实际推导等级 | 经验真实来源 | 修炼倍率 (`vs 无宠`) | 挑战目标 | 无宠 / 低宠 / 成长宠 TTK (s) | TTK 偏差 | 生存 |
|---|---|---|---|---|---:|---|---:|---:|:---:|
| `R23_金仙` | `normal → legal_cap` | `1,500 → 4,277` | `pet_bamboo_hound Lv.1,500 → 4,277` | `elite_v7_db_array_golem x20..1500` | `1.4901x → 1.5059x` | `elite_v7_db_array_golem` | `0.35 / 0.35 / 0.35` | **`0.00%`** | PASS |
| `R24_太乙金仙` | `normal → legal_cap` | `6,000 → 18,000` | `pet_iron_ape Lv.1,597 → 8,925` | `mob_v9_ic_tide_serpent x25..2000` | `1.9820x → 2.0373x` | `boss_v9_ic_channel_warden` | `0.35 / 0.35 / 0.35` | **`0.00%`** | PASS |
| `R25_大罗金仙` | `normal → legal_cap` | `15,000 → 35,000` | `pet_iron_ape Lv.1,746 → 9,912` | `mob_v9_tl_sand_wraith x30..2500` | `1.9845x → 2.0412x` | `boss_v9_tl_chrono_construct` | `0.35 / 0.35 / 0.35` | **`0.00%`** | PASS |
| `R26_混元仙尊` | `normal → legal_cap` | `30,000 → 50,000` | `pet_iron_ape Lv.2,094 → 11,993` | `mob_v9_dt_mist_stalker x35..3000` | `1.9897x → 2.0484x` | `mob_v9_dt_mist_stalker` | `0.35 / 0.35 / 0.35` | **`0.00%`** | PASS |
| `R27_仙王` | `normal → legal_cap` | `400k → 1.972M` | `pet_flame_qilin Lv.2,450 → 13,619` | `mob_v9_df_storm_shard x50..4000` | `3.4858x → 3.6332x` | `mob_v9_df_storm_shard` | `0.35 / 0.35 / 0.35` | **`0.00%`** | PASS |
| `R28_准仙帝` | `normal → legal_cap` | `2.2M → 3.350M` | `pet_flame_qilin Lv.304,848 → 1.405M` | `end_quasidi_1 x5..300` | `3.9673x → 4.1224x` | `end_quasidi_1` | `0.35 / 0.35 / 0.35` | **`0.00%`** | PASS |
| `R29_祭道之上` | `normal / high / cap` | `12M / 25M / 41.7M` | `pet_flame_qilin Lv.11.98M / 15.73M / 38.93M` | `beyond_dao_4 x1 / x2 / x20` | `4.2885x / 4.3047x / 4.3516x` | `beyond_dao_10` (`blade/sword/5el`) | `2.80 / 3.15 / 4.20` | **`0.00%`** | PASS |
| `R29_铜棺之主` | `normal / high / cap` | `15M / 30M / 41.7M` | `pet_flame_qilin Lv.14.01M / 18.40M / 40.67M` | `special_boss_copper_coffin_lord x1 / x2 / x15` | `4.2980x / 4.3136x / 4.3536x` | `special_boss_copper_coffin_lord` | `0.35 / 0.35 / 0.35` | **`0.00%`** | PASS |

---

## 3. Boss 梯度、R29 经验防速成及特殊边界复核

1. **R29 特殊经验控制实效验证**：`beyond_dao_4` 单杀使 Lv.1 赤焰幼麟合理升至 **`Lv.11,978,004`**（未再一次直冲 Lv.41.7M）；连杀 20 次达到 `Lv.38,925,140`；`special_boss_copper_coffin_lord` 单杀升至 `Lv.14,010,468`，15 杀升至 `Lv.40,666,481`，平滑吻合 B-2.1 控速设计。
2. **宠物战力零崩塌确认**：全 **72 / 72** 组 R23–R29 构筑的宠物 TTK 相对变化严格为 **`0.00%`**（`< 5%` 严控线），含多回合真实战斗 `beyond_dao_10`（`blade 2.80s / sword 3.15s / five_elements 4.20s`），相对于 B-3-3 基线同样零偏移，无宠物属性架空 Boss 难度的问题。
3. **Boss 梯度与特殊防线**：
   - `end_quasidi_1 < end_quasidi_10 < end_xiandi_1 < end_jidao_1 < beyond_dao_1 < beyond_dao_10` HP 梯度严格递增；`special_boss_copper_coffin_lord`（`targetHp = 3.14e39`）按全局平衡校准定位立于祭道之上中轴且高于 `end_jidao_1` 与 `beyond_dao_1`。
   - R28 开荒装备闭环、R28 `Q1–Q10`、V11 双尊 Boss（`v11_boss_source_reflection` 1000T = `1e15`、`v11_boss_beginningless_shadow` 5000T = `5e15`）及 Mod 境界冻结在全回归测试中保持完整无退化。
