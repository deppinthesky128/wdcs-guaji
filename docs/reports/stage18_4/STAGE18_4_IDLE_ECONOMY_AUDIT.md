# Stage 18.4｜在线/离线挂机、资源经济与长期进程审计报告（Idle, Economy & Long-Term Audit）

- **权威数据源**：[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)、[`pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts)、[`skillSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)
- **证据等级**：实机同场景在线/离线对比 `E3` + 静态供应链扫描 `E1` + 公式推演 `ESTIMATED`

---

## 一、在线 vs 离线挂机收益一致性审计（Module I）

在同一初始/基准存档与同等物理时长（`<= MAX_OFFLINE_SECONDS`）下对比 [`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L290) 与 [`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)：

### 1.1 实测同条件对比结果（E3）

| 对照场景 | 时长 | 在线结算 (`tickCombat`) | 离线结算 (`offlineSystem`) | 差异率与诊断 |
|---|---:|---|---|---|
| R00 新手村外 `wild_rabbit`（快杀小怪） | 600s | `333` 击杀 · Lv.7 (340 XP) · 修为 `2,997` · 宠 Lv.5 (`363`) | `379` 击杀 · Lv.7 (984 XP) · 修为 `3,411` · 宠 Lv.5 (`685`) | **离线击杀多 +13.81%**（在线单帧截断残余时间） |
| R16 百断山 `baiduan_ancient_beast`（长CD首领） | 600s | `1` 击杀 · Lv.162 (104,468) · 修为 `1.85M` · 宠 Lv.26 (`12,409`) | `1` 击杀 · Lv.162 (104,468) · 修为 `1.85M` · 宠 Lv.26 (`12,409`) | **100% 一致**（单杀后均设置 `idle` + CD） |
| R26 `end_xianzun_1`（无专武防破败战） | 3600s | `0` 击杀 · CD 未触发 | `0` 击杀 · `retreated: true` | **一致性良好**（在线阵亡 / 离线撤退保底安全） |

### 1.2 在线与离线结算逻辑分歧（P2 / ISSUE-08）
1. **亚步长截断导致的快杀收益倒挂（离线 +13.8%）**：[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L365-L397) 击杀怪物后直接提前 `return`，导致单帧步长内多出的 `dt` 与重生残余毫秒被丢弃；而 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 在连续周期除算（稳态推演）中完整累计时间，导致高攻速快杀期 **离线刷野比在线更赚**。
2. **离线掉落遗漏宠物掉率加成（`dropRatePct`）与自动出售**：[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L886) 在计算离线掉落率时仅应用人物与全局加成，遗漏激活宠物（如赤焰幼麟 `+20%`、玄铁通臂猿 `+12%`、青竹灵犬 `+8%`）的 `dropRatePct`，也未同步执行 `autoSellCommon` 自动清包。
3. **离线漏算轻功（`footwork`）经验**：[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L961) 仅向主动输出相关武学发放熟练度，遗漏了在线闪避/交战结算中的轻功经验分支。
4. **已确认一致的正向设计**：宠物大额 BigInt 经验奖励（[`grantActivePetXpFromKill`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)）、多阶段首领稳态模拟、V11 侵蚀增减与 68% 留底阈值、首领保底掉落与死亡自动撤退，在线/离线行为保持一致。

---

## 二、资源供应链与经济生态审计（Module J）

通过 [`auditMaterialSupplyChain`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L242) 对全游戏 `162` 项消耗品/材料需求链与 `350` 项 `ITEMS` 注册条目执行全量有向图扫描：

### 2.1 供应链健壮性指标（E1）
- **不可达材料（`unreachable_error`）**：**0 项**（所有突破、配方、任务与古迹机关需要的所有道具均有合法来源）。
- **已验证闭环（`ok` / 多渠道获取）**：**139 项**。
- **单源供给风险材料（`single_source`，P2 / ISSUE-10）**：**23 项**，完整清单如下：
  - 采集单源（14 项）：`mat_river_fish`、`mat_void_star_sand`、`mat_spirit_ironwood_core`、`mat_mahayana_dew_lotus`、`mat_tribulation_beast_marrow`、`mat_immortal_spirit_koi`、`mat_golden_immortal_ore`、`mat_taiyi_ancient_timber`、`mat_daluo_immortal_herb`、`mat_xianzun_soul_pearl`、`wood_bamboo`、`wood_pine`、`wood_ironwood`、`mat_ironheart_wood`、`mat_obsidian_edge`（共 15 项野外采集点唯一产出）
  - 掉落单源（1 项）：`mat_venom_sac`（碧磷竹王蛇，含保底）
  - 解谜/探索/剧情单源（7 项）：`item_stele_rubbing`、`item_willow_incense`、`item_willow_twig`、`item_willow_dew_crystal`、`item_ancient_fiend_shard`、`item_bone_mirror_shard`、`item_kunpeng_inheritance_mark`
- **零消耗流程/收藏型材料（`14` 项，均属 `category: 'material'`）**：
  - `item_ancient_bronze_relic`、`item_baiduan_token`、`item_northsea_chart`、`item_kunpeng_jade_slip`、`item_vgr_stele_fragment`、`item_vgr_comprehension_scroll`、`item_vgr_kunpeng_wing_shard`、`item_vgr_hidden_void_clue`、`item_v8_longevity_relic_stele`、`item_v8_burial_lantern`、`item_v8_array_teleporter_core`、`item_v10_anchor_array_plate`、`item_v10_corpse_relic_analyzer`、`item_ancient_sea_chart_v2`。
  - 均为剧情通行证或古史遗物类标记物品，无炼丹/锻造回收途径，长期留在背包形成“僵尸占位格”。

### 2.2 高阶丹药配方与 Boss 直掉经济倒挂（P2 / ISSUE-10）
在 [`CRAFTING_RECIPES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L633) 中，高阶破境丹药的工坊炼制成本呈指数爆炸：
- `refine_immortal_venerable`（九天仙尊丹）：需 `mat_xianzun_soul_pearl` **×22,000** + `mat_dark_origin` ×800
- `refine_immortal_king`（万古仙王丹）：需 `mat_xianwang_crown_jade` **×45,000** + `mat_dark_origin` ×2,500
- `refine_quasi_emperor`（准仙帝道丹）：需 `mat_quasidi_origin_stone` **×75,000** + `mat_dark_origin` ×6,000
- `refine_immortal_emperor`（映照诸天仙帝丹）：需 `mat_xiandi_eternal_seed` **×99,999** + `ore_immortal_gold` **×99,999** + `herb_immortal_medicine` **×99,999**

与此同时，试炼首领（如 `corpse_emperor_remnant`）可直接掉落成品突破丹（见 `stage18_3b3_5_r2` 实测），使得 **“99,999 三连材”的炼丹配方在经济上几乎沦为形式主义冗余路径**（ESTIMATED：单靠 1.5× 采集上限集齐三类各 99,999 材料的耗时远超直接反复击杀 Boss 获取直掉）。

---

## 三、长期挂机（R20–R29）与可持续性审计（Module K）

### 3.1 R29 `999×3` 首领击杀门槛离线/在线挂机死区（P1 / ISSUE-04）
经直接读取 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1244) 与 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L326)：
- 所有终局禁区首领的 `respawnSec` 为 `3,600s`（经 [`getEffectiveRespawnSec`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) 计算有效冷却 **`5,400s` / 90 分钟**）。
- 两套战斗循环在击败 `respawnSec >= 60` 的怪物后，都会强制将玩家活动重置为 `{ type: 'idle' }`！
- **玩家真实成本估算（`ESTIMATED`）**：
  - 每次挂机仅能击杀 **1 只**首领即停止；要完成 `xianzun: 999` + `xianwang: 999` + `quasidi: 999` 共 **2,997 次击杀**，玩家无法“睡觉挂一晚连刷”，而必须 **亲手发起 2,997 次战斗点击**；
  - 即使按 3 大禁域共 30 个首领并行轮转（每个类别 10 位首领同时吃冷却 ≈ 100 轮冷却周期、`99` 次满冷却等待，`534,600s`），纯冷却等待总下限仍为 **`148.5 小时`（1× 速）** 或 **`14.85 小时`（10× 速活跃值守）**；若是逐个地图单刷，总时长甚至放大 10 倍。

### 3.2 240 小时仙道修炼与采集 Lv.999 时间墙（Module K）
- **仙道技能 `240h` 墙**：[`skillSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts#L6-L100) 硬编码 `IMMORTAL_BRANCH_TRAIN_HOURS = 240`（`864,000s` @ 1× 速）才可将灵气吐纳或五行修炼升至 `Lv.99`；在 `10×` 速或离线持续挂机下仍属可预期时间成本，但缺乏跨档加速提示。
- **采集 Lv.999 软上限**：采集 `Lv.99 → Lv.999` 累计需求 **`~2.79B XP`**，[`getEffectiveGatheringXpMult`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts#L66-L73) 强制将经验倍率压在 `1.5×` 上限以内，避免后期百亿级经验加成秒满采集；设计逻辑自洽，约需 `24 小时 @ 10× 速` 达成。
- **祭道之上无上限丹与数值通胀边界**：[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L479-L530) 提供 7 种永久 `+1%` `beyondDaoBonus` 丹药（无硬上限叠乘），配合宠物 BigInt 曲线（上限 `10^60n`），确保 R29 之后具备理论上无穷延伸的收集上限；但普通战力在 `Number` 浮点体系下已达 `10^41`，后续若突破 `10^308` 将触及 JS `Infinity`，这是进入第十一卷后更深远扩充必须纳入考量的工程边界。
