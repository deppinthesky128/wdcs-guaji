# Stage 18.6-A｜R27 装备数据与来源全量审计（Equipment Source Audit）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：`R24（太乙金仙）– R28（准仙帝）`（及 `R18–R23` 前置延续与 `R29` 对照）全量武器/防具/饰品定义、工坊锻造配方、全地图采集点、普通怪/精英/Boss 掉落表、NPC/宗门/各卷系统商店、任务奖励、古迹探索节点与谜题、装备品质倍率/强化与词条生成规则、在线/离线掉落结算路径。
- **核心源码文件路径**：
  - [`src/game/data/items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)
  - [`src/game/data/standardGearData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/standardGearData.ts)
  - [`src/game/data/endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)
  - [`src/game/data/ultimateAncientLandWorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/ultimateAncientLandWorldData.ts)
  - [`src/game/data/aboveHeavensWorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts)
  - [`src/game/data/skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts)
  - [`src/game/data/maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)
  - [`src/game/data/realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts)
  - [`src/game/systems/inventorySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/inventorySystem.ts)
  - [`src/game/systems/pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts)
  - [`src/game/systems/statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts)
  - [`src/game/systems/modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)
- **关键函数与数据结构**：`ITEMS`、`CRAFTING_RECIPES`、`GATHERING_ACTIONS`、`MONSTERS`、`RARITY_META`、`addItemToInventory`、`equipInventoryItem`、`rollDropWithPity`、`getEffectiveDropChance`、`getDropPityThreshold`、`computeDerivedStats`、`getDisplayItem`。
- **历史 CSV 基线核验**：本报告生成前已确认 23 份受保护历史 CSV `checked=23, mismatched=0`（只读未修改）。

---

## 一、装备系统全局机制核查（品质、强化、词条、穿戴限制）

1. **品质倍率（[`RARITY_META`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts#L16-L29)）与产出**：
   - `common (1.0x)` / `uncommon (1.18x)` / `fine (1.38x)` / `rare (1.65x)` / `epic (2.0x)` / `legendary (2.45x)` / `artifact (3.1x)` / `immortal (4.0x)` / `primordial (5.2x)`。
   - 由 [`rollEquipmentRarity`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/inventorySystem.ts#L68-L82) 在入包时判定升阶：普通怪 `0.08`、精英 `0.20`、Boss `0.35`（在线掉落）；工坊制作传入熟练度 `mBonus.rarityUpgradeChance`；离线掉落未传覆盖值，回落为 `0.08`。
2. **强化与精炼规则（`enhanceLevel`）**：
   - 经全仓库扫描（`rg enhanceLevel src/`）：[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L470) 按 `1 + (eq.enhanceLevel ?? 0) * 0.1` 放大装备基础属性，但全游戏 UI 与系统逻辑中**不存在任何玩家可操作的装备强化或精炼升级入口**。所有正常获取装备 `enhanceLevel` 恒为 `0`（非 `0` 仅存在于自动化测试手工构造状态）。
3. **随机词条（[`generateEquipmentAffixes`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/inventorySystem.ts#L84-L111)）**：
   - 随 `reqRealmIndex` 线性缩放：`scale = 1 + reqRealmIndex * 0.45`，在 `R27` 仅约为 `base * 13.15`（对固定攻击词条约 `+50~+75` 实数，在 `10^13–10^17` 仙王量级下相对贡献 `< 10^-11`）。
4. **境界穿戴拦截（[`equipInventoryItem`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/inventorySystem.ts#L210-L236)）**：
   - 第 222 行严格执行 `if ((def.reqRealmIndex ?? 0) > state.realmIndex) return { ok: false }`。即使 R27 玩家通过采集提前锻造出 R28 武器 `eq_quasidi_abyss_halberd`，也无法在 R27 穿戴。
5. **全量渠道排查（商店、兑换、任务、探索、继承）**：
   - **NPC 商店（`NPCS`）与宗门商店（`SECTS`）**：无任何 `reqRealmIndex >= 18` 武器出售。
   - **V8/V9/V10 系统商店**：仅兑换材料或功法残页，无 R24–R28 武器。
   - **装备继承或转换机制**：源码中不存在武器传承/品阶转换/升阶继承功能。
   - **唯一武器类任务奖励与 V11 系统节点**：仅 `q_v11_main_2_seal_domain_frontline` 与 V11 封印奖励包含 `eq_v11_seal_origin_sword`（`5.2e9` baseATK），需要求进入 V11 并击败 `v11_boss_source_reflection`。

---

## 二、R24–R28 关键武器与防具来源闭环总表

以下严格按照当前 `main`（`49fb920`）源码定义整理 R24–R28（并附 R23 前序参考与 R29 对照）核心武器及关键护甲闭环链路：

| 装备ID | 显示名称 | 境界要求 `reqRealmIndex` | 基础攻击力 `baseStats.atk` | 品质（有效倍率） | 强化空间 | 锻造配方 | 材料来源（含前置门槛） | 掉落来源 | 任务来源 | 最早合法获取境界 | R27前可得 | R27内部可得 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `eq_immortal_gold_sword` | 九天仙金神剑 | `20`（合体） | `9,200` | `immortal` (4.0x) | `enhanceLevel=0`（无升级系统） | 是（`artifactForging` Lv.22） | `ore_immortal_gold×8`、`mat_xiangu_essence×3` | 无 | 无 | R16/R18（百断山采仙金+仙古掉落） | **是** | 是 |
| `eq_emperor_dao_blade` | 太初帝道战戟 | `24`（太乙金仙） | `4.50e7`（实装 5.2x=`2.34e8`） | `primordial` (5.2x) | `enhanceLevel=0`（无升级系统） | 是（`forge_emperor_dao_blade`，`artifactForging` Lv.28） | `ore_immortal_gold×14`、`mat_dark_origin×6`（R24 界海/禁区）、`mat_exotic_blood×4`（R21 帝关） | `sea_dark_creature`（`sea_of_realms`，8% / 50x=`0.16%`，4 杀保底） | 无 | R24（需入 R24 打通界海精英/禁区） | **是** | 是 |
| `eq_v8_immortal_cloud_sword` | [原创扩展] 青云流金仙剑 | `24`（Mod ON） | `7.65e5`（4.0x=`3.06e6`） | `immortal` (4.0x) | `enhanceLevel=0` | 是（`rec_v8_immortal_cloud_sword`，`forging` Lv.52） | 仙域采集/怪物掉落（V8） | 无 | 无 | R23/R24 | **是（仅Mod）** | 是（仅Mod） |
| `eq_v9_sea_navigator_blade` | [原创扩展] 渡海破浪战刀 | `25`（Mod ON） | `1.12e6`（4.0x=`4.48e6`） | `immortal` (4.0x) | `enhanceLevel=0` | 是（`rec_v9_sea_navigator_blade`，`forging` Lv.56） | 界海采集/怪物掉落（V9） | 无 | 无 | R24/R25 | **是（仅Mod）** | 是（仅Mod） |
| `eq_v10_dam_warden_sword` | [原创扩展] 镇坝青金古剑 | `27`（Mod ON） | `1.58e6`（4.0x=`6.32e6`） | `immortal` (4.0x) | `enhanceLevel=0` | 是（`rec_v10_dam_warden_sword`，`forging` Lv.64） | `mat_v10_ultimate_gold×3`、`mat_v10_origin_bone_shard×3`、`mat_v10_emperor_rune_crystal×2`（V10 采集Lv.71–78可得） | 无 | 无 | R27（穿戴需 R27） | **否** | **是（仅Mod，但数值低于R24武器）** |
| `eq_v11_seal_origin_sword` | 封源镇界神剑 | `27`（Mod ON） | `5.20e9`（5.2x=`2.704e10`） | `primordial` (5.2x) | `enhanceLevel=0` | 是（`craft_v11_seal_origin_sword`，`artifactForging` Lv.96） | `mat_v11_origin_rune_plate×5`、`mat_v11_seal_core_shard×6`（V11 后段地图采集/掉落，需 `flag_v11_purified_mirror_rift` / `pale_fire`） | `v11_boss_source_reflection`（V11 末段图，45% / 50x=`0.9%`，6 杀保底） | `q_v11_main_2_seal_domain_frontline` 与 V11 封印阶段奖励 | R27（需 `flag_v11_above_heavens_coords` 并推通 V11 前序 7 张净化图） | **否** | **是（仅Mod，需先解 V10 坐标+V11 7图净化）** |
| **`eq_xianwang_void_halberd`** | **镇渊仙王神戟** | **`27`（仙王）** | **`3.80e14`（4.0x=`1.52e15`）** | `immortal` (4.0x) | `enhanceLevel=0` | **否（无任何配方）** | 无 | **仅 `end_xianwang_1..10`（`endgame_xianwang_domain`，`22%` / 50x=`0.44%`，6 杀保底）** | **无** | **R27（必须先击败 R27 `end_xianwang_1..10` 至少 1 只且多至 6 次触发保底）** | **否** | **理论可掉，但入场阶段自举不可达** |
| `eq_quasidi_abyss_halberd` | 渊海劫光战戟 | `28`（准仙帝） | `3.00e19`（4.0x=`1.20e20`） | `immortal` (4.0x) | `enhanceLevel=0` | 是（`forge_quasidi_abyss_halberd`，`artifactForging` Lv.42） | `mat_quasidi_origin_stone×8`（**无地图限制狩猎 Lv.95 `hunt_quasidi_origin_beast`** 或 `end_xianwang_1..10` 掉）、`mat_xianwang_crown_jade×6`（**无地图限制采矿 Lv.92** 或 R26 `end_xianzun_1..10`）、`mat_dark_origin×4`（R24 界海） | 无 | 无 | 材料 R24/Lv.95 可得；**穿戴严格锁定 R28** | 否（不可穿） | 否（不可穿） |
| `eq_mod_daluo_sword_embryo` | 大罗剑胎（仙帝器） | `28`（Mod ON） | `8.50e21` | `primordial` (5.2x) | `enhanceLevel=0` | 否 | 无 | `special_boss_corpse_emperor`（5%，`noPity: true`） | 无 | R28 末期 | 否 | 否 |
| `eq_xiandi_dawn_halberd` | 永劫镇帝戟 | `29`（仙帝） | `6.50e25` | `immortal` (4.0x) | `enhanceLevel=0` | 是（`forge_xiandi_dawn_halberd`，`artifactForging` Lv.50） | `mat_xiandi_eternal_seed×10`、`mat_quasidi_origin_stone×8`（无地图限制采集 Lv.98/95 或 Boss 掉） | 无 | 无 | R29 | 否 | 否 |

> **关键防具补充核查（R26–R28）**：
> - `eq_xianwang_crown_armor`（上衣，R26，`immortal`，`def=4.5e11, maxHp=6.8e12, dmgReduction=0.18`）：由 R26 `end_xianzun_1..10` 25% 掉落（保底 6 杀），R27 前合法可得。
> - `eq_sky_tread_immortal_pants`（裤子，R27，`primordial`，`def=9.2e6, maxHp=8.8e7`）：可通过无地图限制采矿 Lv.92 `mine_xianwang_crown_jade` + R24 `mat_dark_origin` 在 `artifactForging` Lv.40 锻造，但其数值（`10^7`）比 R26 `eq_xianwang_crown_armor`（`10^12`）低 5 个数量级。
> - `eq_quasidi_astral_armor`（上衣，R28，`def=1.4e20, maxHp=2.4e20`）与 `eq_quasidi_void_greaves`（战靴，R28，`atk=1.4e19, def=8.0e19`）：与 `eq_quasidi_abyss_halberd` 一样在 `artifactForging` Lv.43/44 使用无地图限制采集材料直接锻造，**穿戴锁定 R28**。

---

## 三、核心问题解答与 `eq_xianwang_void_halberd` 渠道核实

1. **R27 入口前，玩家理论上可以获得哪些武器？**
   - **Vanilla（Mod OFF）**：最高仅 **`eq_emperor_dao_blade`**（`R24`，基础 `4.5e7 ATK`，先天灵宝 `5.2×` 后 `2.34e8 ATK`）。`R25` 与 `R26` 在全库中 **0 把武器**。
   - **Mod ON**：除 `eq_emperor_dao_blade` 外，仅多了 `eq_v8_immortal_cloud_sword`（`7.65e5`）与 `eq_v9_sea_navigator_blade`（`1.12e6`），两把原创扩展武器攻击力均低于 R24 `eq_emperor_dao_blade` 近两个数量级。
2. **R27 进入时，合法可用武器的攻击力范围是多少？**
   - 不含 R27 自身后续掉落时，入场可用武器基础攻击力上限仅为 **`7.65e5 – 4.50e7`**（品质倍率后 **`3.06e6 – 2.34e8`**），而 R27 境界自带 `realm.bonuses.atk = 1.35e11`，经天赋加成后角色空手面板已达 **`5.52e12`（Vanilla） / `2.83e13`（Mod ON）**。即：**R27 入口前的合法武器对角色总 ATK 仅贡献 `0.17%`！**
3. **R27 专属武器 `eq_xianwang_void_halberd` 是否存在任何其他来源？**
   - 经全仓库代码、配方、NPC/宗门/各卷系统商店、探索节点、谜题与任务奖励全扫描：**不存在任何第二来源**。它唯一出现在 [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L196-L209) 的装备定义与第 691 行的 `end_xianwang_1..10` 掉落列表中（`chance: 0.22`，无 `noPity`，经 Stage 7 `immortal` `50×` 稀有缩放后单次实际概率为 `0.44%`，6 杀保底）。
4. **R27 内部是否可获取其他有效过渡武器绕过断层？**
   - **V10 `eq_v10_dam_warden_sword`（Mod ON）**：虽可由 V10 采集锻造，但 `baseStats.atk` 仅 `1.58e6`（`6.32e6`），远不如 R24 `eq_emperor_dao_blade`，无法填补差距。
   - **V11 `eq_v11_seal_origin_sword`（Mod ON）**：`baseStats.atk = 5.20e9`（`2.704e10`），即便耗费步骤先拿 `flag_v11_above_heavens_coords` 并推完 V11 前 7 个净化图解锁锻造/任务奖励，装上它后在 `Mod ON` 剑修面板也仅升至 `3.39e13 ATK`（武器占比 `16.6%`），距离 `end_xianwang_1` 防御 `2.56e17` 仍差 **`~7,550×`**，仍无法击穿。
   - **R28 `eq_quasidi_abyss_halberd` 能否提前穿戴？**：不能。材料虽在 R27/Lv.95 即可采齐并预先炼成，但 `reqRealmIndex: 28` 硬锁导致 R27 无法装备。
   - **绕行通道**：玩家唯一可行绕路并非留在 R27 获取武器，而是直接前往 R24 `sea_of_realms` 击杀较弱的 `dark_quasi_emperor_echo`（Mod ON `def=5.97e10` / Vanilla `2.80e12`）直接突破 **R28 准仙帝**，再穿上可锻造的 `eq_quasidi_abyss_halberd`（`3.0e19 ATK`）反手回刷 R27。

---

## 四、结论与未确认事项

- **结论**：`R24–R27` 的武器数据源头存在真实的**“梯队真空 + 单点自锁掉落”**结构：`R25–R26` 无任何武器供给，`R27` 唯一同级武器 `eq_xianwang_void_halberd` 无配方且自锁于需用它才能击杀的 `end_xianwang_1..10` 自身掉落表。该事实在 **Mod ON 与 Vanilla（Mod OFF）** 中同时成立。
- **未确认事项**：`enhanceLevel` 的 UI 强化入口缺失是有意暂缓设计还是后续版本预留，在现有只读源码中未见设计文档说明（不影响当前闭环结论，因现有实战一律按 `enhanceLevel = 0` 运作）。
