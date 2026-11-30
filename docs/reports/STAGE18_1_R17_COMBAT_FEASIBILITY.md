# Stage 18.1 专项 A：R17 化神期战斗可行性深度审计报告

- **审计日期**：2026-11-30
- **审计性质**：只读核查与方案设计（**未修改任何战斗数值、装备属性、Boss 属性或全局公式**）
- **核心结论**：**R17 化神期在真实游戏进程下无法通过正常成长击败同境界区域 Boss（`百断古猿王`、`玄冥妖皇残魂`）**。其根因并非单一公式错误，而是 **「Stage 15 基准 DEF 跃迁 10.05× + R16/R17 专属灵器断档 + 装备强化功能尚未实装」** 三重叠加所致。

---

## 一、R17 真实玩家配置重建（严格排除 R18 及后续内容）

经检索全仓 [`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts)、[`standardGearData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/standardGearData.ts)、[`items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)、[`techniques.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts)、[`talentsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/talentsData.ts) 与 [`virtualGodRealmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/virtualGodRealmSystem.ts)：

### 1.1 真实可用资源边界核查
1. **境界与基础点数**：`R00 → R17` 累计境界奖励属性点共 `476` 点，境界自身基础加成（`REALMS[17].bonuses`）：`HP 260,000`、`QI 105,000`、`ATK 23,000`、`DEF 15,800`。
2. **装备断档核实**：
   - [`standardGearData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/standardGearData.ts) Tier 3 灵器最高仅至 `reqRealmIndex: 15`（`eq_five_element_belt`、`eq_spirit_wind_pants`），Tier 4 仙器直接跳至 `reqRealmIndex: 18`（需炼虚期），**R16（元婴）与 R17（化神）没有任何专属新增装备**。
   - 披风（`eq_wolf_cloak` R01）、项链（`eq_qingfeng_jade_pendant` R03）、勋章（`eq_sect_medal` R04）、鞋履（`eq_gale_feather_boots` R06）、戒二（`eq_jade_ring` R01）均无 R07–R17 迭代装。
   - 全仓库检索证实 `enhanceLevel` 仅在生成时置 `0`（[`inventorySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/inventorySystem.ts#L157)），**游戏中尚无实际可用的装备强化功能入口**，实战 `enhanceLevel` 固定为 `0`。
3. **功法与主动技能**：R17 真实可达功法为凡俗 6 门 + `tech_five_elements`（`太虚五行诀`，主动技 `五行剑阵` Lv.100 倍率 `3.1 × 4.96 = 15.376×`，CD `5.5s`）。（`鲲鹏宝术` / `虚神界` 均卡控 `minRealmIndex: 18`）。
4. **天赋与称号**：
   - 天赋：通过 `getTalentEffectiveMinRealm(id) <= 17` 筛选，共 `285` 门合法可达（`R:104 / SR:83 / SSR:62 / UR:27 / EX:9`）；
   - 称号：经检查 [`virtualGodRealmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/virtualGodRealmSystem.ts#L113)（要求 `realmIndex >= 18`）与 `tenFiendsSystem.ts`（需 R18 鲲鹏巢），**R17 合法可达称号为 `0` 个**。
5. **破境前哨验证**：突破进入 R17 所需试炼首领为 R14 `洪荒灵原` 的 `void_spirit_sovereign`（校准后 `HP 6.56e8`、`ATK 2.68e5`、`DEF 3.95e5`），R16 可达面板（`ATK 3.79e5`、`HP 2.61e6`）配合主动技可顺利通关；但一进入 R17 `baiduan_mountain`（`万断古山`），基准 `unit1X` 骤跳 **11.8×**（`2.53e7 → 2.99e8`），Boss DEF 骤跳 **10.05×**（`5.86e5 → 5.89e6`），而 R17 玩家 ATK 仅成长 **1.71×**（`3.79e5 → 6.46e5`）。

### 1.2 三档真实配置明细（基于源码 `computeDerivedStats`）

| 维度 | 配置 B：R17 正常养成中位 | 配置 A：R17 普通毕业配置 | 配置 C：R17 理论极限（严格 ≤ R17） |
| :--- | :--- | :--- | :--- |
| 核心武器 / 防具 | `凶兽骨战刀` (史诗 +0) + R10–R14 散件混搭 | `凶兽骨战刀` (史诗 +0) + 全套 R13–R15 顶装 | 同左全套经重铸/掉落升 2 品阶（武器 `artifact` `3.1×`、防具升至 `primordial` `5.2×`）+ 满 R17 `atk/armorPen/elementDmg` 词条 |
| 功法 / 技能等级 | 技艺 Lv.55 / 功法 Lv.65（含 `太虚五行诀`） | 技艺 Lv.99 / 功法 Lv.100 | 技艺 Lv.99 / 功法 Lv.100 |
| 天赋 / 称号 / 丹药 | 前 50% R17 天赋 / 无称号 / 无药 | 全 285 门 R17 天赋 / 无称号 / 无药 | 全 285 门 R17 天赋 / 0 称号 / `凝锋剑心丹`+`玄铁护体丹` |
| **刀修面板 (Blade)** | ATK `185,215` · DEF `71,188` · HP `1,177,897` · 破甲 `48%` | ATK `819,245` · DEF `253,855` · HP `4,518,371` · 破甲 `48%` | ATK `1,068,585` · DEF `354,176` · HP `4,887,551` · 破甲 `65%`(上限) |
| **剑修面板 (Sword)** | ATK `146,137` · DEF `67,159` · HP `1,177,897` · 破甲 `12%` | ATK `646,391` · DEF `239,486` · HP `4,518,371` · 破甲 `12%` | ATK `843,155` · DEF `334,140` · HP `4,887,551` · 破甲 `65%` |
| **五行面板 (Five-El)** | ATK `135,312` · 木伤 `1,183` · 土伤 `1,355` | ATK `598,506` · 木伤 `1,812` · 土伤 `2,027` | ATK `780,694` · 破甲 `65%` |
| 暴击 / 暴伤 / 攻速 | `94.4%` / `5.36×` / `2.67~2.79/s` | `95.0%` / `22.59~24.96×` / `3.20/s` | `95.0%` / `22.59~24.96×` / `3.20/s` |

> 注：Stage 18 专项报告引用的 `ATK = 6.46e5` 为配置 A 的 `[sword]` 口径。特殊 Boss 全部分布于 `R27–R29`，R17 不存在合法可挑战的特殊 Boss 入口。

---

## 二、实际战斗验证结果（4 种输出方式 × R17 普怪/精英/Boss）

测试目标均取 `baiduan_mountain`（`minRealmIndex: 17`，梯度系数 `1.0`）：
- 普通怪 `baiduan_silver_roc`（百断银翼鸾）：`HP 5.98e8`、`ATK 8.74e5`、`DEF 2.17e6`（金行）
- 精英怪 `baiduan_ancient_beast`（古山紫金狻猊）：`HP 1.50e9`、`ATK 1.26e6`、`DEF 3.64e6`（火行）
- 区域 Boss `baiduan_stone_ape`（百断古猿王）：`HP 1.50e10`、`ATK 2.13e6`、`DEF 5.89e6`（土行，暴伤减免 `39%`）
- 破境 Boss `kunpeng_remnant`（玄冥妖皇残魂）：`HP 1.50e10`、`ATK 2.13e6`、`DEF 5.89e6`（水行，暴伤减免 `39%`）

| 玩家配置 | 目标怪物 | 输出模式 | 普攻物理净伤 (`physNorm`) | 普攻元素净伤 (`elemNorm`) | 实战期望 DPS | 期望 TTK | 玩家承伤/s | 理论死亡时间 (`Death`) | `tickCombat` 实测结果 |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| **CfgB 中位** | 普怪 `silver_roc` | 纯物理 (`blade`无技) | `1` | `0` | `16` | `3.81e7s` | `158,720` | `6.97s` | 超时未杀 |
| **CfgB 中位** | 普怪 `silver_roc` | 主动技 (`sword`) / 五行 (`five_el`) | `1` / `1` | `0` / `0` | `4.03e5` / `2.11e5` | `1484s` / `2830s` | `158,555` | `7.43s` | 阵亡/撤退前无法击杀 |
| **CfgB 中位** | 普怪 `silver_roc` | 物法混合 (`blade`+技) | `1` | `0` | `3.83e6` | `156.06s` | `158,055` | `7.45s` | 无限血 `144.5s` 击杀 |
| **CfgB 中位** | Boss `stone_ape` | 全 4 种模式 | **`1`** | **`0`** | `9 ~ 37,689` | `3.98e5s ~ 1.74e9s` | **`1,146,936`** | **`0.96 ~ 1.03s`** | **`7.20s` 内必然重伤败退** |
| **CfgA 毕业** | 普怪 `silver_roc` | 纯物理 (`blade`无技) | `1` | `0` | `78` | `7.68e6s` | `113,715` | `36.38s` | 普攻破不了防 (`8.19e5 < 1.18e6`? 注：`2.17e6×0.65×0.52 = 733,460`，`sword/five_el`无破甲均钳位 `1`) |
| **CfgA 毕业** | 普怪 `silver_roc` | 主动技能 (`sword`) / 五行 / 物法混合 | `1` / `1` / `85,785` | `0` | `1.09e8 ~ 2.09e8` | `2.86 ~ 5.50s` | `111,135 ~ 112,599` | `40.13 ~ 40.66s` | **`1.05s ~ 1.75s` 稳定击杀** |
| **CfgA 毕业** | 精英 `ancient_beast` | 纯物理 (`blade`无技) | `1` | `0` | `63` | `2.37e7s` | `281,960` | `14.67s` | 超时未杀 |
| **CfgA 毕业** | 精英 `ancient_beast` | 主动技能 / 五行 / 物法混合 | `1` | `0` | `7.41e7 ~ 1.57e8` | `9.58 ~ 20.24s` | `278,571 ~ 280,494` | `16.11 ~ 16.22s` | **`7.35s ~ 18.55s` 险胜击杀** |
| **CfgA 毕业** | **Boss `stone_ape`** | **纯物理 (`blade`无技)** | **`1`** | **`0`** | **`49`** | **`3.07e8s`** | **`911,243`** | **`4.54s`** | **`7.95s` 必败撤退** |
| **CfgA 毕业** | **Boss `stone_ape`** | **主动技能 (`sword`+技)** | **`1`** | **`0`** | **`5.52e7`** | **`271.78s`** | **`909,137`** | **`4.97s`** | **`8.65s` 必败撤退** |
| **CfgA 毕业** | **Boss `stone_ape`** | **五行输出 (`five_el`+技)** | **`1`** | **`0`** | **`4.01e7`** | **`373.86s`** | **`909,137`** | **`4.97s`** | **`8.65s` 必败撤退** |
| **CfgA 毕业** | **Boss `stone_ape`** | **物法混合 (`blade`+技)** | **`1`** | **`0`** | **`1.09e8`** | **`138.20s`** | **`906,372`** | **`4.99s`** | **`8.65s` 必败撤退**（开无敌锁血实测需 `129.15s`） |
| **CfgC 极限** | 普怪 `silver_roc` | 4 种模式 | `345,571 ~ 655,054` | `0` | `3.80e7 ~ 3.35e8` | `1.78 ~ 15.75s` | `100,913 ~ 104,060` | `43.95 ~ 49.16s` | `0.70s ~ 16.10s` 全线速杀 |
| **CfgC 极限** | 精英 `ancient_beast` | 4 种模式 | `11,146 ~ 320,629` | `0` | `9.57e6 ~ 2.52e8` | `5.94 ~ 156.76s` | `265,146 ~ 269,279` | `16.98 ~ 18.71s` | 技能流 `5.60s ~ 9.80s` 击杀 |
| **CfgC 极限** | **Boss `stone_ape`** | **纯物理 (`blade`无技)** | **`1`** | **`0`** | **`49`** | **`3.06e8s`** | **`893,013`** | **`5.12s`** | **`8.65s` 必败撤退** |
| **CfgC 极限** | **Boss `stone_ape`** | **主动 / 五行 / 物法混合** | **`1`** | **`0`** | `1.02e8 ~ 1.77e8` | **`84.96 ~ 147.20s`** | **`887,072 ~ 890,926`** | **`5.57 ~ 5.59s`** | **`8.65s` 必败撤退**（`kunpeng_remnant` 需 `69.64s`，仍于 `8.65s` 阵亡） |

---

## 三、R17 设计判断（四项核心问题回答）

1. **R17 玩家是否能够通过正常成长击败同境界 Boss？**
   - **不能**。无论是中位配置（`Death = 1.03s`, 技能也打不动）、普通毕业配置（`TTK = 138s`, `Death = 4.99s`, 实测 `8.65s` 必败），还是严格 ≤R17 极限满词条重铸配置（`TTK = 84.96s`, `Death = 5.59s`），Boss 攻防与血量均大幅超出 R17 玩家承受能力（Boss 秒伤约玩家气血的 18–20%/秒，且物理普攻全部被钳位为 1）。此外，`MOD_REALM_EXPLORATION_GATES` 对 `R17→R18` 仅校验 `kunpeng_nest`（不卡 `baiduan_stone_ape`），但进入 `R18` 需 `pill_void_refine`（由 `baiduan_stone_ape` 45% 掉落或采矿炼制替代），客观上会迫使玩家跳过 R17 Boss、靠炼药先突破 R18（合体/炼虚装使 ATK 跃升至 `6.55e6`）再回头打 R17 Boss。
2. **破防下限是否导致实际输出失真？**
   - **是的，严重失真**。公式 `Math.max(1, stats.atk * skillMult - mob.def * 0.65 * Math.max(0.15, 1 - armorPen))` 下：
     - 普通攻击阶段：`CfgA` 与 `CfgC` 的普攻全部触底为 `1`（输出降为理论期望的 `0.0001%`）；
     - 技能施放阶段：`tech_five_elements`（`15.376×`）可将等效 `ATK` 临时抬升至 `1.26e7 ~ 1.64e7`，短暂击穿 `5.89e6` DEF；但这使玩家 DPS **100% 寄托在每 5.5 秒一次的主动技能爆发上**，普通攻击、连击与元素直伤（`elemFlat` 仅 `1,812~3,187` 远低于 `5.89e6 × 0.15 = 883,500`）全部失效归零。
3. **Boss DEF 是否采用了不适合真实可达面板的基准？**
   - **完全确认**。对照 [`stage15-global-balance-implementation-report.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage15-global-balance-implementation-report.md#L73) 可见：Stage 15 确定 `REALM_BALANCE_BENCHMARKS[17]` 时，原版 R17 审计器误解锁了 379 项含 `UEX/EX+++` 的越级天赋（导致“原版 R17 极限 ATK 被虚算为 `3.49e6`”、Mod R17 误注入 `六道轮回天功` 被算为 `1.69e11`）。基准表据此将 R17 `unit1X` 从 R16 的 `2.53e7` 一口气抬高 `11.8×` 到 `2.99e8`，并将 R17 Boss DEF 设为 `5.89e6`、HP 设为 `1.50e10`、ATK 设为 `2.13e6`；而真实合法 R17 玩家 ATK 仅有 `6.46e5~8.19e5`（仅 R16 的 `1.71×`）。
4. **是否存在合理的装备、技能或流派解决路线？**
   - 在 **不突破 R17 边界** 的前提下，**目前游戏内不存在能 1v1 击败 `baiduan_stone_ape` / `kunpeng_remnant` 的合法流派**（即便是 `1.07e6 ATK + 65% armorPen + 全主动技能` 的 `CfgC` 仍需 `85s` 击杀而 `8.65s` 即暴毙）。仅靠极大量瞬回丹药强顶 90 秒在自动战斗间隔下亦不现实。

---

## 四、R17 解决备选方案（仅设计对比，未执行）

| 维度 | 方案 A：保留 Boss DEF (`5.89e6`)，补齐 R16–R17 正常成长路线 | 方案 B：保留当前玩家成长，重估 R17 Boss 基准 | 方案 C：保留基础数值，通过可获得流派/破防机制解决 |
| :--- | :--- | :--- | :--- |
| **方案构想** | 保持 `REALM_BALANCE_BENCHMARKS[17]` 不变，填补 `standardGearData.ts` R16–R17 装备断层（新增化神灵器套使毕业 ATK 达 `~5.5e6~6.0e6`、DEF 达 `~1.5e6`、HP 达 `~1.8e7`）或实装强化上限（+15）并补足化神功法。 | 保持当前真实 R16→R17 成长曲线与装备体系不变，按真实 R17 毕业面板（`ATK ~8.2e5`, `HP ~4.5e6`, `DEF ~2.5e5`）重估 `REALM_BALANCE_BENCHMARKS[17]`：`unit1X ≈ 5.0e7`、Boss `HP ≈ 2.5e9`、`ATK ≈ 6.5e5`、`DEF ≈ 4.4e5`。 | 保留 R17 基础装备与 Boss `5.89e6` DEF，但在 R17 开放【百断古法·破甲真解】（允许特定化神天赋/功法使对 Boss 破甲叠至 `0.90`，且附带 `40%` 化神境首领减伤 + 高频回血技）。 |
| **影响范围** | `standardGearData.ts` / `skills.ts` /（若开强化则涉 `inventorySystem`）；不影响其他境界测试基线。 | 仅调整 `globalBalanceData.ts` 第 17 行 `REALM_BALANCE_BENCHMARKS[17]`；需更新 R17 区间数值锚点。 | 需在 `combatSystem.ts` / `offlineSystem.ts` / `talentsData.ts` 新增阶段性机制规则。 |
| **优点** | 彻底修复 R16–R17 装备断档，玩家进入 R17 成长感强，符合原 `2.99e8` 基准预期。 | 改动量极小（仅 1 行基准数据），R16→R17 平滑衔接，零新机制风险。 | 不破坏原 R17 基准表，鼓励流派构筑配合与技能循环。 |
| **缺点** | 需新增 6–10 件 R16/R17 装备与配方，可能略抬高 R18 前段（炼虚期）碾压感。 | 需重算并同步调整 Stage 15 确立的 R17 全局基准参数。 | 容易产生“仅对 R17 有效的特例机制”，增加在线/离线公式维护复杂度；单调高 `armorPen=0.90` 仍无法解决 Boss `2.13e6 ATK` 5 秒秒杀玩家的问题，必须额外叠加减伤机制。 |
| **数值模拟 (`baiduan_stone_ape`)** | 玩家 `ATK=6.0e6`：`physNorm = 4.01e6`，期望 DPS `1.12e9`，**Boss TTK `13.41s`**，玩家存活时间提升至 `> 45s`，**可稳定通关**。 | Boss `HP=2.5e9 / ATK=6.5e5 / DEF=4.4e5`：`CfgA` 纯物理 `physNorm = 5.36e5`（TTK `95.55s`），开主动技 DPS `1.16e8`、**TTK `21.63s`**、玩家承受秒伤大幅下降，**全流派均可稳健击败**。 | 若 `armorPen=0.90`，`effDef` 降至 `3.83e5`，`CfgA` 普攻 `physNorm = 3.02e5`；但若无额外 `≥75%` 化神减伤与续航，Boss 仍于 `~5s` 击杀玩家，必须双修机制才可压至 TTK `< 30s` 且存活 `> 40s`。 |
