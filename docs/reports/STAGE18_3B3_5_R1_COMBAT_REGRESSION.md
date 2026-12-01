# Stage 18.3-B-3-5-R1｜受控三流派与宠物战力回归分析报告

- 数据来源：[`STAGE18_3B3_5_R1_BUILD_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_BUILD_MATRIX.csv)（57 行实测战斗探针）
- 对照口径：**全部基于真实推进态 (`R1_REAL_R23..R28`) 与部分派生终局态 (`R29_BEYOND_DAO_10` / `R29_COPPER_COFFIN`) 原位克隆**，在相同人物属性/装备/功法/神通下切换 `combatBuild.activeStyleId`（`blade` / `sword` / `five_elements`）与宠物状态（`no_pet` / `low_pet_lv1` / `real_grown_pet` / `synthetic_cap_pet`）执行真实 `tickCombat`。

---

## 1. 原 B-3-5 72 组构筑重标结论

原 [STAGE18_3B3_5_REALM_BUILD_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_REALM_BUILD_MATRIX.csv) 的 72 组数据**未修改原文件**，经 R1 源码核查统一重标为 **`SYNTHETIC_PRESEEDED_BENCHMARK`**：其主要验证高阶预置角色在 Model B 宠物加成下全流派均可穿防与 TTK 波动收敛（`<= 5%`），不可代替从 Lv.1 出发的真实养成证明。

---

## 2. R23–R27 真实养成路径四维对比（`REAL_GAMEPLAY_PROGRESSION` · 刀道主修）

| 境界与靶标 | 人物等级 & 面板 ATK | 无宠 (`no_pet`) 面板/TTK | 低级宠 Lv.1 面板加成 | 真实养成宠 (`pet_bamboo_hound`) 等级/加成 | `pet_cult_pct` | TTK 变化 vs 无宠 |
|---|---|---|---|---|---|---|
| R23 (`exotic_supreme_projection`) | Lv.1,009 / `2.120e+8` | `0.35s` | `+12 / +6 / +60` (`0.35s`) | **Lv.733**：`+433 / +261 / +3,596` | `48.09%` | **`0.00%`** (`PASS`) |
| R24 (`anlan_projection`) | Lv.1,576 / `1.488e+9` | `0.70s` | `+12 / +6 / +60` (`0.70s`) | **Lv.1,146**：`+488 / +296 / +4,162` | `48.65%` | **`0.00%`** (`PASS`) |
| R25 (`purple_mountain_ancient_king`) | Lv.2,979 / `1.189e+10` | `2.10s` | `+12 / +6 / +60` (`2.10s`) | **Lv.2,167**：`+578 / +354 / +5,093` | `49.53%` | **`0.00%`** (`PASS`) |
| R26 (`forbidden_zone_shadow`) | Lv.3,997 / `1.592e+11` | `1.40s` | `+12 / +6 / +60` (`1.40s`) | **Lv.2,907**：`+626 / +385 / +5,575` | `49.97%` | **`0.00%`** (`PASS`) |
| R27 (`sea_king_remnant`) | Lv.6,916 / `2.042e+12` | `0.35s` | `+12 / +6 / +60` (`0.35s`) | **Lv.5,031**：`+727 / +449 / +6,565` | `50.86%` | **`0.00%`** (`PASS`) |

---

## 3. R28 Q10 与 R29 `beyond_dao_10` / 三世铜棺之主受控三流派对比

| 节点 & 证据等级 | 流派 (`style`) | 人物等级 & ATK（无宠基准） | 真实宠 `pet_flame_qilin` 等级 / 属性 | 真实宠 TTK vs 无宠 TTK | TTK 偏移 | 合成满级对照 (`synthetic_cap_t3`) TTK 偏移 |
|---|---|---|---|---|---|---|
| `R28_QUASIDI_10` (`REAL_GAMEPLAY_PROGRESSION`) | `blade` | Lv.3,349,507 / `2.117e+23` | `Lv.1,700,399` (`+33,722 / +24,707 / +281,479`, 修炼 `+313.99%`) | `2.45s` vs `2.45s` | **`0.00%`** | `Lv.3,349,507` T3：`0.00%` |
| `R28_QUASIDI_10` (`REAL_GAMEPLAY_PROGRESSION`) | `sword` | Lv.3,349,507 / `1.926e+23` | 同上 | `2.45s` vs `2.45s` | **`0.00%`** | `0.00%` |
| `R28_QUASIDI_10` (`REAL_GAMEPLAY_PROGRESSION`) | `five_elements` | Lv.3,349,507 / `1.763e+23` | 同上 | `2.80s` vs `2.80s` | **`0.00%`** | `0.00%` |
| `R29_BEYOND_DAO_10` (`PARTIALLY_GAMEPLAY_DERIVED`) | `blade` | Lv.290,442,694 / `9.768e+37` | `Lv.29,515,683` (`+39,578 / +28,591 / +310,483`, 修炼 `+333.84%`) | `2.10s` vs `2.10s` | **`0.00%`** | `Lv.290,442,694` T3 (`+66,200 / +50,589 / +585,081`, `+410.63%`)：`0.00%` |
| `R29_BEYOND_DAO_10` (`PARTIALLY_GAMEPLAY_DERIVED`) | `sword` | Lv.290,442,694 / `8.887e+37` | 同上 | `2.10s` vs `2.10s` | **`0.00%`** | `0.00%` |
| `R29_BEYOND_DAO_10` (`PARTIALLY_GAMEPLAY_DERIVED`) | `five_elements` | Lv.290,442,694 / `8.132e+37` | 同上 | `2.45s` vs `2.45s` | **`0.00%`** | `0.00%` |
| `R29_COPPER_COFFIN` (`PARTIALLY_GAMEPLAY_DERIVED`) | `blade / sword / five_elements` | Lv.290,442,694 / `8.132e+37 .. 9.768e+37` | 同上 | 均 `0.35s` vs `0.35s` | **`0.00%`** | `0.00%` |

---

## 4. 在线/离线一致性 & V11/Mod 隔离验证

1. **R29 双端击杀一致性**：在相同 RNG 种子与前置状态的克隆体上，分别以 `startCombatActivity + tickCombat`（在线）与 `calculateAndApplyOfflineProgress(..., 120s)`（离线）挑战 `beyond_dao_10` 与 `special_boss_copper_coffin_lord`：
   - 双端均精确完成 `1` 杀；
   - `pet_flame_qilin.level` 与剩余 BigInt XP **逐比特一致**（`onlineOfflineR29Parity = true`）。
2. **V11 特殊首领与 Mod OFF 隔离**：`v11_boss_source_reflection` 严格维持 `hp = 1e15`，`v11_boss_beginningless_shadow` 严格维持 `hp = 5e15`，Mod OFF (`perfect_zhetian = false`) 与正常游戏机制完好隔离（`v11ModIsolationOk = true`）。
3. **结论**：Model B 有理幂次渐近软上限在真实养成与派生终局下表现出极佳的数值收敛性：在数千万级宠物等级下仍持续提供有效修炼加速（`+48.09% .. +333.84%`）与平滑四维增长（未产生数值爆炸），同时将高阶 Boss TTK 扰动严格控制在 **`0.00%`（远低于 `<= 5%` 容差上限）**，且未破坏任何原流派强度排序或双端同构性。
