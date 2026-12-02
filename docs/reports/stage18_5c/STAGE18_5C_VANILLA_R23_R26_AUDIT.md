# Stage 18.5-C｜Vanilla OFF（R23–R26）高阶地图隔离与战斗体验专项审计报告

- **审计数据源**：[`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L633-L640)、[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L1455-L1838)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)

---

## 一、B1：Mod OFF 数据隔离与无污染审计（5 项全通过）

| 隔离检查项 | 源码证据与实测结论 | 状态 |
|---|---|---|
| 1. 绕过全局校准器 | [`getDisplayMonster`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L636) 在 `!isModEnabled(state, 'perfect_zhetian')` 时直接 `return base`（跳过 `applyModGlobalMonsterCalibration`） | **PASS** |
| 2. 严格读取原版数据 | 返回 [`MONSTERS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L1833) 原版表（经 `applyStage7RegularMonsterBalance` 处理后的独立原版数据，不含任何 `modId: 'perfect_zhetian'` 覆盖或基准改写） | **PASS** |
| 3. 共享缓存与状态污染 | `getIntraRealmMapGradient` 的缓存仅服务于 Mod ON 全局校准分支；Mod OFF 不读取也不写入该缓存 | **PASS** |
| 4. 往返切换零残留 | 实测同一档案依次执行 `OFF -> Mod ON -> Mod OFF` 读取 `purple_mountain_ancient_king`：`JSON.stringify(beforeOff) === JSON.stringify(afterOff)`（`OFF HP = 4.50e11` vs `ON HP = 1.854e12`） | **PASS** |
| 5. 在线/离线双端遵循状态 | [`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L400) 与 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 统一通过 `getDisplayMonster` 取数，R23+ 冻结状态持久化一致 | **PASS** |

---

## 二、B2：Vanilla OFF R21–R26 地图与怪物原始数据梯度审计

经读取 [`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L1455-L1828) 与 [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L22-L29) 实测 Vanilla（Mod OFF）原版数值：

| 境界 / 地图 | 怪物 ID (`tier` / 定位) | Vanilla HP | Vanilla ATK | Vanilla DEF | 相对前境正常怪跨度 & 解锁关联 |
|---|---|---:|---:|---:|---|
| **R21 `imperial_pass`** | `trial_imperial_pass` (`normal`) | `4.625e7` | `1.35e6` | `7.75e5` | 基准点 |
| **R21 `imperial_pass`** | `exotic_warlord` (`elite`) | `9.25e7` | `2.70e6` | `1.55e6` | `2×` 普通怪 |
| **R21 `imperial_pass`** | `anlan_projection` (`boss` / **R24 突破试炼**) | `2.60e10` | `6.20e8` | `3.40e8` | 供 R23→R24 突破挑战 |
| **R23 `zhetian_forbidden_zones`** | `trial_zhetian_forbidden_zones` (`normal`) | **`2.25e11`** | **`5.50e9`** | **`3.00e9`** | 相对 R21 普通怪突跃 **`4,865× HP / 4,074× ATK`**！ |
| **R23 `zhetian_forbidden_zones`** | `purple_mountain_ancient_king` (`elite`) | `4.50e11` | `1.10e10` | `6.00e9` | 掉落 R23/R24 头盔/耳环（面板仅 `9.8e5~1.25e6`） |
| **R23 `zhetian_forbidden_zones`** | `forbidden_zone_shadow` (`boss` / **R26 突破试炼**) | `4.50e12` | `1.10e11` | `6.00e10` | **R25→R26 突破 Boss**（实为 R25 末期目标，非 R23 初入目标） |
| **R24 `sea_of_realms`** | `trial_sea_of_realms` (`normal`) | `3.00e12` | `7.00e10` | `3.75e10` | 相对 R23 普通怪 `13.3×` |
| **R24 `sea_of_realms`** | `sea_dark_creature` (`elite`) | `6.00e12` | `1.40e11` | `7.50e10` | 掉落 R24/R26 刀/护手/腰带（`6.8e6~4.5e7`） |
| **R26 `endgame_xianzun_domain`** | `end_xianzun_1` (`boss`) | `6.75e14` | `6.25e13` | `4.10e13` | 掉落 `eq_xianwang_crown_armor`（`4.5e11 DEF / 6.8e12 HP`） |

**核心静态结构异常发现**：
1. **R21 → R23 单步 `4,865×` 原版跃升**：因为原版（Mod OFF）不包含 V5–V8 扩展地图，R22（真仙）仅有 R21 `imperial_pass` 而无新图，直接于 R23 接入 `zhetian_forbidden_zones`（`4.5e11` 精英 / `2.25e11` 试炼怪），对比 R23 `realm.bonuses`（`2.60e8 HP / 2.35e7 ATK`）高出近 **千倍**。
2. **R23–R25 原版掉落装过小**：[`eq_golden_immortal_crown`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)（`9.8e5 DEF`）与 [`eq_emperor_dao_blade`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)（`4.5e7 ATK`）与同境 R23–R25 `realm.bonuses`（`2.35e7 → 1.25e9 ATK`）及怪物（`10^9–10^11 ATK`）严重不匹配，实际输出与生存几乎全由“境界面板 × 非Mod天赋（235–266 门）× 道树”支撑，直到 R26 `end_xianzun_1` 掉落 `eq_xianwang_crown_armor` 才恢复高额防具占比。

---

## 三、B3 & 历史 `ISSUE-06` 复核：Vanilla R23–R26 实机战斗验证

采用 10 种子真机 `tickCombat` 对多种合法 Vanilla 成长阶段与 4 类构筑进行对照实测：

| Vanilla 境界样本 | 代表对象 | `none` (无道树) 胜率 / TTK | `blade` (刀道树) 胜率 / TTK | `sword` (剑道树) 胜率 / TTK | `body` (体道树) 胜率 / TTK | 实际推进判定 |
|---|---|---:|---:|---:|---:|---|
| **R23 前置半天赋** (`HalfTal 120`, 无R23掉落, HP `1.28e9`) | `anlan_projection` (R24突破) | **100%** (`1.16s`) | **100%** (`2.00s`) | **100%** (`0.40s`) | **100%** (`6.50s`) | **破入 R24 无任何阻碍** |
| **R23 前置半天赋** (`HalfTal 120`, 无R23掉落) | `trial_zhetian_forbidden_zones` | **0%** (`4.41s L`) | **30%** (`2.80s`) | **40%** (`3.41s`) | **0%** (`60s T`) | 无道树与半天赋进星渊高压 |
| **R23 满可达天赋** (`239` 门, HP `4.11e9 / ATK 4.19e8`) | `trial_zhetian_forbidden_zones` | **100%** (`2.44s`) | **100%** (`2.00s`) | **100%** (`0.40s`) | **100%** (`26.86s`) | 离线同测：`sword 6杀 / body 21杀` |
| **R23 满可达天赋** (`239` 门) | `purple_mountain_ancient_king` | **0%** (`4.05s L`) | **70%** (`1.94s`) | **100%** (`0.55s`) | **0%** (`60s T`) | 需道树输出流或等 R24 再刷 |
| **R24 前置半天赋** (`HalfTal 140`, 无仙海掉落) | `trial_sea_of_realms` / 暗灵 | **0%** (`4.41s L`) | **30% / 10%** | **0%** (`4.41s L`) | **0%** (`60s T`) | 初入太乙未集齐天赋偏脆 |
| **R24 满可达天赋** (`243` 门, HP `5.30e10`) | `trial_sea_of_realms` / `forbidden_zone_shadow` | **100% / 20%** | **100% / 60%** | **100% / 100%** (`0.40s`) | **100% / 100%** (`36.9s`) | R24 已可跨斩 R26 试炼 Boss |
| **R25 满可达天赋** (`大罗金仙`, HP `2.18e11`) | `sea_dark_creature` / `forbidden_zone_shadow` | **100%** (`0.40s`) | **100%** (`2.00s`) | **100%** (`0.40s`) | **100%** (`9.86s / 6.85s`) | **全 4 构筑 100% 碾压破 R26** |
| **R26 仙尊 (未获仙王甲)** | `end_xianzun_1` | **0%** (`4.14s L`) | **60%** (`1.92s`) | **80%** (`1.46s`) | **0%** (`60s T`) | 可靠剑/刀道开荒获取仙王甲 |
| **R26 仙尊 (已获仙王甲)** | `end_xianzun_1` | **0%** (`60s T`, 不破防) | **100%** (`2.00s`) | **100%** (`0.40s`) | **100%** (`1.64s`) | 除纯无道树外三道树全稳通 |

---

## 四、对历史 `ISSUE-06` 的正式复核结论

1. **为什么 Stage 18.4 将其判为 P1？**
   - Stage 18.4 样本（[`STAGE18_4_PLAYER_GROWTH_AUDIT.md:10`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_4/STAGE18_4_PLAYER_GROWTH_AUDIT.md#L10)）测试时**完全剥离了 309 道树体系**，并且将 R26 试炼首领 `forbidden_zone_shadow`（4.5T HP）和 R27 试炼首领 `sea_king_remnant`（85T HP）**提前在 R23 和 R24 处跨境对比**；在“无道树 + 跨 3 境”双重苛刻条件下必然出现数亿秒 L 的伪死锁结论。
2. **真实可通行结论（定级降为 P2）**：
   - 在合法成长下，Vanilla 玩家在 **R23 可 `100%` 击败 `anlan_projection` 突破到 R24 太乙**；积攒天赋与启用道树后在 R24/R25 对 R23/R24 地图及 R26 试炼 Boss `forbidden_zone_shadow` 胜率均达 **100%**，R26 亦可凭剑/刀道在无仙王甲时开荒 `end_xianzun_1`；**不存在全局推进死锁**。
   - **唯一真实体验瑕疵（P2 / `SC-ISSUE-03` & `SC-ISSUE-04`）**：R21→R23 原版怪物跳升 **`4,865×`** 导致刚破金仙且未开荒道树/未集满天赋的玩家进 `zhetian_forbidden_zones` 体验陡峭（无道树 `none` 胜率 `0%`）；且 R23–R25 原版掉落装数值（`10^5–10^7`）与原版境界面板（`10^8–10^10`）长期脱节。
