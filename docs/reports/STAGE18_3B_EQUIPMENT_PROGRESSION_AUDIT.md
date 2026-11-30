# Stage 18.3-B-0 工作包 B0-2：七件后期新增装备与终局装备递进审计

- **审计日期**：2026-11-30
- **源码依据**：
  - [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L183-L450)（7 件 Stage 18.1 新增装备及 6 件终局 Boss 掉落神兵真实定义）
  - [`skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L1427-L1547)（全部 7 条 `artifactForging` 炼器配方）
  - [`items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts#L16-L29)（品质倍率：`immortal = 4.0×` 5 词条，`primordial = 5.2×` 6 词条）
  - [`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L151-L165)（`rarityMult * (1 + enhanceLevel * 0.1)`；另核实全库无玩家强化入口，游戏内 `enhanceLevel` 恒为 `0`）

---

## 一、七件后期新增装备 + 两件终局掉落神兵逐件源码核查表

> [!NOTE]
> **中文名称纠偏**：历史策划文档曾将 `beyond_origin` 系列写作“超界源初”，源码 [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L306-L344) 与 [`skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L1498-L1547) 的唯一正式中文名称分别为 **`超脱源海战氅`**、**`超脱源海战靴`**、**`超脱因果佩`**。

| ID | 源码中文名称 | 部位 | 品质 (`mult`) | 境界限制 | 基础属性 (`baseStats`) | 原生生效值 (`4.0×` / `5.2×`) | 炼器等级 / 配方 | 最早合法获取时机 | 核心评估 / 倒挂风险 |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| `eq_quasidi_abyss_halberd` | **渊海劫光战戟** | `weapon` | `immortal` (`4.0×`) | R28 | `atk: 1.2e19, def: 3.5e18, maxHp: 4.5e19, critRate: 0.20, armorPen: 0.28` | `atk: 4.80e19, def: 1.40e19, maxHp: 1.80e20` | `artifactForging Lv.42`: `quasidi_stone×8 + xianwang_jade×6 + dark_origin×4` | **R28 踏入前即可合成**（全前置可采/可打） | **武器攻击合格但全身孤立**：99.99% 准帝开荒 HP/DEF 全靠这把武器撑着，防具断档导致开荒仍于 0.60s 被 Boss 秒杀 |
| `eq_xiandi_warden_pauldrons` | **映照巡天护肩** | `shoulder` | `immortal` (`4.0×`) | R29 | `atk: 4.5e22, def: 9.0e22, maxHp: 1.2e24, dmgReduction: 0.26` | `atk: 1.80e23, def: 3.60e23, maxHp: 4.80e24` | `artifactForging Lv.48`: `xiandi_seed×6 + quasidi_stone×6` | **R29 踏入前即可合成**（全可采/可刷） | **补上了 Lv.6→R29 的空白**（此前最强护肩竟是 Lv.6 `eq_crimson_shoulder` `def=52`）；属性均衡实用 |
| `eq_xiandi_dawn_halberd` | **永劫镇帝戟** | `weapon` | `immortal` (`4.0×`) | R29 | `atk: 6.5e25, def: 1.8e25, maxHp: 2.5e26, critRate: 0.28, armorPen: 0.36` | `atk: 2.60e26, def: 7.20e25, maxHp: 1.00e27` | `artifactForging Lv.50`: `xiandi_seed×10 + quasidi_stone×8` | **R29 踏入前即可合成** | **严重倒挂**：基础 ATK 比同需击败仙帝才能掉落的 R28 神兵 **`大罗剑胎` (`8.5e21`) 高出 7,647 倍**！ |
| `eq_jidao_ash_spear` | **祭道焚渊神矛** | `weapon` | `immortal` (`4.0×`) | R29 | `atk: 5.0e29, def: 1.5e29, maxHp: 2.0e30, critRate: 0.34, armorPen: 0.42` | `atk: 2.00e30, def: 6.00e29, maxHp: 8.00e30` | `artifactForging Lv.55`: `jidao_ash×10 + xiandi_seed×10` | **击败 R29 `end_xiandi` / 仙帝特殊首领后**（祭道开门前） | 数值直逼终极掉落 **`三世铜棺`**（有效 ATK `2.00e30` vs `4.94e30`，**仅差 2.47 倍**！），且自身 ATK 远低于随后可锻造的防具三件套 |
| `eq_beyond_origin_warcloak` | **超脱源海战氅** | `cloak` | `immortal` (`4.0×`) | R29 | `atk: 2.0e33, def: 3.5e35, maxHp: 6.0e37, dmgReduction: 0.32, dodgeRate: 0.22` | `atk: 8.00e33, def: 1.40e36, maxHp: 2.40e38` | `artifactForging Lv.60`: `beyond_spark×8 + jidao_ash×8` | **击败 `end_jidao_1..10` 后**（祭道之上开门前） | **严重越位（P1）**：单件披风 ATK 就是终极武器三世铜棺的 **1,619 倍**！ |
| `eq_beyond_origin_greaves` | **超脱源海战靴** | `shoes` | `immortal` (`4.0×`) | R29 | `atk: 2.0e33, def: 2.5e35, maxHp: 4.0e37, attackSpeed: 0.35, armorPen: 0.32, moveSpeed: 120` | `atk: 8.00e33, def: 1.00e36, maxHp: 1.60e38` | `artifactForging Lv.62`: `beyond_spark×10 + jidao_ash×10` | **击败 `end_jidao_1..10` 后** | **严重越位（P1）**：前代鞋子是 Lv.6 `def=42`，一双靴子直跳 `1e36 DEF + 8e33 ATK` |
| `eq_beyond_origin_talisman` | **超脱因果佩** | `necklace` | `immortal` (`4.0×`) | R29 | `atk: 4.0e33, maxQi: 1.5e34, critRate: 0.28, armorPen: 0.36, comboRate: 0.20` | `atk: 1.60e34` | `artifactForging Lv.65`: `beyond_spark×12 + jidao_ash×12` | **击败 `end_jidao_1..10` 后** | **严重越位（P1）**：单件项链 ATK = 三世铜棺 **3,239 倍**；且本件已给的 `critRate/armorPen` 全被 65%/95% 上限吞掉 |
| `eq_mod_daluo_sword_embryo`（对照） | 大罗剑胎（仙帝器） | `weapon` | `primordial` (`5.2×`) | R28 | `atk: 8.5e21, def: 3.2e21, maxHp: 5.0e22, critRate: 0.30, swordQiDmg: 2.5e21, comboRate: 0.28` | `atk: 4.42e22, def: 1.66e22, maxHp: 2.60e23` | 无配方（`尸骸仙帝` 0.1% 有效掉率 noPity） | **实质 R29 击败 `尸骸仙帝` 后** | **完全丧失价值（P2）**：入手时玩家早已持有有效 ATK 高 5,882 倍的 `永劫镇帝戟` |
| `eq_mod_three_era_copper_coffin`（对照） | 三世铜棺【祭道之上武器】 | `weapon` | `primordial` (`5.2×`) | R29 | `atk: 9.5e29, def: 6.5e29, maxHp: 1.2e31, maxQi: 8.0e29, critRate: 0.45, armorPen: 0.55, dmgReduction: 0.45` | `atk: 4.94e30, def: 3.38e30, maxHp: 6.24e31` | 无配方（`三世铜棺之主` 0.04% 有效掉率 noPity，6h CD） | 击杀全游终极 Boss 后 | **核心掉落彻底贬值（P1）**：在穿了超脱源海三件套后，换上三世铜棺总 ATK 仅涨 **+0.011%**！ |

> [!CAUTION]
> **附加异常记录**：
> 1. 7 件新增装备全部是 `immortal` (`4.0×`)，但制作精通 `rarityUpgradeChance` 有概率直接升品为 `primordial` (`5.2×`, `+30%` 基础三维 + 第 6 条随机词条)，进一步拉大“可锻造防具”对“不可锻造终局武器”的碾压。
> 2. `globalBalanceAuditSystem.ts` 目前没有把 `end_xiandi_10` / `end_jidao_10` 地图前置锁纳入 `getItemEffectiveMinRealm`，导致算法将 `eq_beyond_origin_*` 误标为初始 R29 可达。

---

## 二、逐件与完整穿戴方案实测对照（祭道之上 `B_毕业` 基线：`blade`、0 颗超界丹）

下表在完全相同的等级、天赋、称号、V4–V11 环境下（[`b0_audit_sim.ts` 实测结果](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_TTK_MATRIX.csv)），对比 5 种完整配装方案：

| 完整穿戴方案 | 最终 ATK | 最终 DEF | 最终 MaxHP | 暴击 / 破甲 / 减伤 | `beyond_dao_1` 理论 TTK | `beyond_dao_10` 理论 TTK | `三世铜棺之主` 理论 TTK | `三世铜棺之主` 实战结果 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. 仅祭道焚渊神矛**（无超脱三件套） | `5.597e33` | `9.004e32` | `8.309e33` | 95% / 65% / 55% | `3.37e-6 s` | `4.77e37 s`（完全不破防） | `6.42e36 s`（完全不破防） | **`t = 0.60s` 阵亡撤退** |
| **2. 仅三世铜棺**（无超脱三件套） | `1.382e34` | `5.072e33` | `6.481e34` | 95% / 65% / 55% | `1.36e-6 s` | `4.77e37 s`（完全不破防） | `6.42e36 s`（完全不破防） | **`t = 0.60s` 阵亡撤退** |
| **3. 祭道焚渊神矛 + 超脱源海三件套** | **`8.955e37`** | **`3.602e39`** | **`4.154e41`** | 95% / 65% / 55% | `1.99e-10 s` | `3.45e-2 s`（单刀必杀） | `4.06e-3 s`（单刀必杀） | **`0.35s` 秒杀通关** |
| **4. 三世铜棺 + 超脱源海三件套** | **`8.956e37`** | **`3.602e39`** | **`4.154e41`** | 95% / 65% / 55% | `1.99e-10 s` | `3.45e-2 s`（单刀必杀） | `4.06e-3 s`（单刀必杀） | **`0.35s` 秒杀通关** |
| **5. R29 永劫镇帝戟 + 超脱源海三件套** | **`8.955e37`** | **`3.602e39`** | **`4.154e41`** | 95% / 65% / 55% | `1.99e-10 s` | `3.45e-2 s`（单刀必杀） | `4.06e-3 s`（单刀必杀） | **`0.35s` 秒杀通关** |

### 核心结论

1. **“三件套越位武器”完全成立，且程度比历史记录更严重**：仅带 **0.04% 无保底掉落的至高武器《三世铜棺》** 竟然在 `t = 0.60s` 被 `三世铜棺之主` 自己一巴掌拍死；而换上开荒可锻造的 **《超脱源海》三件套** 后，就算主手拿着低了两整个大阶段的 `永劫镇帝戟`，角色面板 ATK 也反超裸装三世铜棺 **6,478 倍**、HP 反超 **641 万倍**。
2. **三世铜棺装备提升接近零**：在方案 3 基础上换上三世铜棺（方案 4），最终 ATK 仅由 `8.955e37` 升至 `8.956e37`（**+0.011%**），DEF 和 MaxHP **+0.000%**，Crit/ArmorPen/DmgReduction 全部在 `95%/65%/55%` 上限内零变化。
3. **跨大阶防具沙漠导致的畸形集中**：`shoes`（Lv.6→R29）、`shoulder`（Lv.6→R29）、`ring5/ring6`（全库空槽）缺乏中间梯队，导致策划不得不把百亿兆级攻血集中塞进最后几件成品里，直接压毁武器本该有的成长主轴。
