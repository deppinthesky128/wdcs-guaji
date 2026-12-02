# Stage 18.4｜全境界战斗平衡与难度体验审计报告（Combat Balance Audit）

- **权威数据源**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)、[`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[`aboveHeavensWorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts)
- **证据等级**：全地图动态战斗模型仿真 `E3` + 基准表静态审计 `E1`

---

## 一、`REALM_BALANCE_BENCHMARKS` 数值阶梯与跨境跳跃分析

逐境检查 R00–R29 全局校准基准表（[`REALM_BALANCE_BENCHMARKS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)）：

1. **Mod ON 校准核心公式问题（P0 / ISSUE-01）**：
   - 在 Mod 开启下，[`applyModGlobalMonsterCalibration`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts) 依据校准表对怪物进行重算；但前 7 境基准表锚定的是 **D 类合成满配样本**（例如 R00 普通怪校准至 `54,900 HP / 1,350 ATK / 1,710 DEF`，Boss 校准至 `1,370,000 HP / 3,860 ATK / 4,660 DEF`），较正常 R00 新手属性（Sample B `143 ATK / 764 HP`）直接拔高了 **两个数量级**。
   - **例外豁免**：`wild_rabbit`（55 HP）与 `sparring_young_shihao` 未受或规避该倍数放大，客观上制造了“同图一只野兔 55 HP、隔壁山鸡 39,199 HP”的割裂世界观。
2. **两次基准非单调下探（P3 / ISSUE-15）**：
   - **R06 → R07**：普通怪 HP 从 `2,900,000` **下降**至 `2,510,000`（`0.87×`），R07 反而比 R06 略脆；
   - **R16 → R17**：普通怪 ATK 从 `229,000` **下降**至 `155,000`（`0.68×`）、DEF 从 `215,000` 降至 `160,000`（`0.74×`）。
3. **四段剧烈阶梯断崖**：
   - **R12 → R13（破武入仙）**：普通怪 HP 暴涨 `3.90×`（`4.79M → 18.70M`），ATK 暴涨 `3.72×`。
   - **R17 → R18（化神入炼虚 / 鲲鹏巢锚点）**：普通怪 HP 暴涨 **`36.39×`**（`72.00M → 2.62B`）、ATK 暴涨 **`23.48×`**（`155k → 3.64M`）、DEF 暴涨 **`46.06×`**。
   - **R23 → R26（金仙入仙尊）**：连续 3 境分别暴涨 `13.25×`（R24）、`11.54×`（R25）、`10.00×`（R26 HP）与 **`1,679×`（R26 ATK）**。
   - **R26 → R29（仙尊至仙帝）**：单境普通怪 HP 跃升 **`11,765×`（R27）→ `954,545×`（R28）→ `1.50×10^6` 倍（R29）**，3 境累计放大 `1.68×10^16` 倍！

---

## 二、R00–R29 全境界代表地图实战 TTK 与存活率矩阵

仿真条件：采用代表地图在 `minRealmIndex` 下的普通怪与首领，分别在 **Mod ON** 与 **Mod OFF（Vanilla）** 下计算 Sample B（常规）、Sample C（满配）、Sample D（合成锚点）的击杀耗时（TTK）与玩家阵亡时间（Die）。`W` = 玩家胜，`L` = 玩家先阵亡。

| 境界 | 代表地图 | Mod ON 普通怪 (B / C) | Mod ON 首领 (B / C / D) | Mod OFF 普通怪 (B / C) | Mod OFF 首领 (B / C) | 体验评级 |
|---|---|---|---|---|---|---|
| R00 | `bamboo_forest` | `0.17s W` / `0.11s W` (野兔) | `16803s L (0.29s)` / `15673s L (0.43s)` / `9766s L` | `0.17s W` / `0.11s W` | `13.15s L` / `6.94s L` | 仅能刷野兔 |
| R01 | `blackwind_camp` | `3485s L (3.92s)` / `2868s L (6.05s)` | `97044s L (1.13s)` / `80747s L (1.67s)` / `158s L` | `0.19s W` / `0.08s W` | `4.18s W` / `1.60s W` | **P0 卡死（Mod ON）** |
| R02 | `mountain_mine` | `5889s L (3.64s)` / `119s L (6.58s)` | `1.70e5s L (0.96s)` / `1.35e5s L (1.67s)` / `73.55s L` | `0.16s W` / `0.05s W` | `3.87s W` / `1.17s W` | **P0 卡死（Mod ON）** |
| R03 | `mountain_mine` | `662s L (6.62s)` / `27.73s L (12.26s)` | `19284s L (1.62s)` / `13857s L (2.8s)` / `60.13s L` | `0.07s W` / `0.03s W` | `1.67s W` / `0.56s W` | **P0 卡死（Mod ON）** |
| R04 | `stone_valley` | `790s L (5.98s)` / `14.87s L (11.51s)` | `23746s L (1.33s)` / `16472s L (2.32s)` / `55.28s L` | `0.10s W` / `0.03s W` | `1.95s W` / `0.60s W` | **P0 卡死（Mod ON）** |
| R05 | `stone_valley` | `33.15s L (19.77s)` / **`6.11s W`** | `21548s L (3.56s)` / `608s L (6.1s)` / `33.03s L` | `0.05s W` / `0.02s W` | `0.99s W` / `0.31s W` | 小怪渐通、Boss仍卡 |
| R06 | `crimson_mountain` | `147.6s L (14.58s)` / **`11.32s W`** | `62123s L (2.09s)` / `37194s L (3.87s)` / `110s L` | `0.06s W` / `0.02s W` | `1.61s W` / `0.46s W` | Mod 试炼 Boss 难破 |
| R07 | `crimson_mountain` | `43.07s L (19.91s)` / **`7.36s W`** | `48510s L (2.54s)` / `1694s L (4.87s)` | `0.04s W` / `0.01s W` | `0.96s W` / `0.33s W` | B 仍亏药挂机 |
| R08 | `crimson_mountain` | **`23.42s W`** / `4.52s W` | `43445s L (4.45s)` / `405.8s L (7.75s)` | `0.03s W` / `0.01s W` | `0.70s W` / `0.22s W` | B 开始正挂小怪 |
| R09–R11 | `crimson_mountain` | `13.18s–8.38s W` / `2.61–1.41s W` | B全败 / C需 `148s→65.9s` (`L`) | `0.02–0.01s W` | `0.49–0.08s W` | 纯打旧图小怪 |
| R12 | `crimson_mountain` | `4.02s W` / `0.67s W` | B败(`278s L`) / **C首胜(`26.11s W`)** | `0.01s W` / `0s W` | `0.20s W` / `0.04s W` | C 开始单挑 Boss |
| R13 | `spirit_mist_peaks` | **`0.02s W`** / **`0s W`** | **`0.53s W`** / **`0.10s W`** (全秒) | `0.03s W` / `0s W` | `0.38s W` / `0.06s W` | **P0 基准误校准 R00** |
| R14–R15 | `great_wilderness` | `9.51→6.82s W` / `1.11→0.82s W` | B败(`2.7e5s L`) / C `65s→44s L` | - | B `1.07→0.87s W` / C `0.16→0.12s W` | Boss 需跨境或配药 |
| R16 | `baiduan_mountain` | `7.01s W` / `1.08s W` | B败(`796s L`) / C `55.94s L (13.95s)` | 仅 Mod 有差值 | - | 小怪稳刷，Boss需道树 |
| R17 | `kunpeng_nest` | `1.87e5s L (5.72s)` / `74807s L` | `7.97e6s L` / `3.25e6s L (1.72s)` | - | - | **P1 入口 R17 vs R18 校准** |
| R18 | `region_huang` | `28.23s L` / `1.08s W` | `1.90e7s L` / `59.3s L (9.81s)` | - | - | B 小怪仍难，C 可刷 |
| R19 | `three_thousand_prov.` | **`4.06s W`** / `0.17s W` | `269.4s L` / **`8.34s W`** | `0.07s W` / `0.01s W` | `0.84s W` / `0.07s W` | 体验显著回暖 |
| R20–R21 | `region_qing` / `imperial` | `1.29→4.09s W` / `0.03→0.08s W` | B败 / **C `1.37s→4.09s W`** | `0.16s W` / `0.01s W` | `1.49s W` / `0.11s W` | 黄金顺畅区间 |
| R23 | `zhetian_forbidden` | `3.64s W` / `0.05s W` | `253.6s L` / **`2.92s W`** | **`5.74e7s L`** / **`28.47s L`** | **`1.54e9s L`** / **`4.18e8s L`** | **P1 原版 R23 卡死** |
| R24 | `sea_of_realms` | `5.61s W` / `0.06s W` | `474s L` / **`3.37s W`** | **`6.92e8s L`** / `2.51s W` | **`2.81e10s L`** / **`6.69e9s L`** | **P1 原版 Boss 无解** |
| R26 | `endgame_xianzun_1` | - | `313.1s L (0.8s)` / **`1.35s W`** | - | **`1.45e11s L`** / **`1.62e10s L`** | 专武/高阶面板分水岭 |
| R27 | `endgame_xianwang_1` | - | `34.35s L (0.02s)` / **`0.07s W`** | - | `3.08s L (0.01s)` / `0.01s W` | 秒杀或 0.02s 暴毙 |
| R28 | `endgame_quasidi_1` | - | `1.71e23s L (0.31s)` / **`0.17s W`** | - | `0s W` / `0s W` | 无大罗剑胎等即破防失败 |
| R29 | `endgame_xiandi_1` | - | **`0s W`** / **`0s W`** / **`0s W`** | - | `0s W` / `0s W` | 终局专武数值反超溢出 |

---

## 三、全 123 图边缘异常与特殊区域补充审计

1. **Mod ON 下 `recRealm` 依然无法单挑 Boss 的高压图**：
   - `baiduan_mountain`（R17：`29.31s` vs `26.45s`）、`kunpeng_nest`（R18：`23.67s` vs `20.03s`）、`beihai_outer` / `kunpeng_outer_*` / `kunpeng_core_zone` / `kunpeng_trial_sanctum`（R18：`24.65s–59.81s` 均高于自身生存 `8.78s–19.21s`）。
   - `v9_sea_initial_channel` 到 `v9_dark_tide_waters`（共 7 张 V9 界海图，Boss TTK `7.83s–17.35s` > 生存 `2.27s–5.55s`）。
   - `v10_*` 共 8 张堤坝彼岸/黑暗古地/终极古地图在 R27 初入无高配道树与专武时，`die = 0.11s–0.29s` < `ttk = 0.29s–0.77s`（小怪均可在 `0.01s` 秒杀，但 Boss 须防秒杀配置）。
   - 注：上述检验采用**无 309 道树节点、无临时战前 Buff 药**的孤立 Sample C 基准；接入道树关键基石与战前丹后胜率将大幅抬升，但依然印证了纯靠常规主线装备在 Boss 战上容错偏窄。
2. **第十一卷（V11）5T–5000T 独立多阶段战斗曲线验证（E3）**：
   - 普通怪从 `v11_mob_mist_puppet`（`5T HP`）递进至 `v11_mob_reflection_echo`（`280T HP`），R27 Sample C 可在 `0s` 清场；
   - 四位主线多阶段首领 + 一位隐藏极境首领通过 [`simulateOfflineMultiPhaseBossEncounter`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 验证：
     - `v11_boss_ashen_ferryman`（85T）：R27 下 `3.5s W`
     - `v11_boss_mirror_warden`（220T）：R27 下 `6.5s W`
     - `v11_boss_corridor_herald`（460T）：R27 下 `8.5s W` / R28 下 `7.0s W`
     - `v11_boss_source_reflection`（1000T 终章锚点）：R27 下 `13.5s W` / R28 下 `11.0s W`
     - `v11_boss_beginningless_shadow`（5000T 隐藏挑战）：R27 下 `18.5s W` / R29 下 `13.0s W`
   - **异常提示（P2 / ISSUE-12）**：[`V11_SAMPLE_A_ANCHOR`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts) 标称常规仙王为 `2.65e12 ATK / 1.89e13 HP`，而当前版本真实 R27 仙王满配已达到 `6.42e17 ATK`（常规 B 类亦达 `2.62e16 ATK`），锚点比现行数值低 **`5 个数量级`**。

---

## 四、难度分层定级汇总

| 难度等级 | 适用地图与境界区间 | 核心特征 |
|---|---|---|
| **过度顺滑（异常偏低）** | `spirit_mist_peaks` (R13 Mod ON)、R29 `end_xiandi_*` | 因缺失 `minRealmIndex` 误校准为 R00（秒杀），或因专武 `10^29+` 导致终局首领被 `0s` 秒杀 |
| **黄金甜点区（体验最佳）** | Vanilla R01–R22、Mod ON `R19–R25`（小怪与大部分主图） | TTK 稳定在 `0.05s–8.3s`，防破损可控，挂机与突破反馈良性循环 |
| **高难压力区（须道树/补给）** | Mod ON `R16 baiduan` Boss、`R18 八域/鲲鹏` Boss、V9 界海 Boss、V10–V11 Boss | 小怪顺滑但 Boss 战 `ttk > 基础站桩存活`，逼迫玩家配置道树 BD、高重功法与回复策略 |
| **极端断层/失衡区（P0/P1）** | **Mod ON R01–R04**、**R17 `kunpeng_nest`**、**Vanilla R23–R26**、**R26–R28 无专武档** | 小怪/Boss 出现几万秒 TTK + `1s–6s` 暴毙，直接阻断正常路径推进 |
