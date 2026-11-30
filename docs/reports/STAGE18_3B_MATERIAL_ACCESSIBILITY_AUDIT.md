# Stage 18.3-B-0 工作包 B0-3：六种核心材料产出、真实掉率与锻造闭环审计

- **审计日期**：2026-11-30
- **源码依据**：
  - [`items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts#L313-L322) / [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L141-L160) / [`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L226-L230)
  - [`skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L276-L513)（采集定义）与 [`skills.ts#L1038-L1547`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L1038-L1547)（炼丹/炼器消耗）
  - [`pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L79-L136)（**关键发现：稀有度 50× 掉率稀释与 Boss 6 杀保底机制**）
  - 逐行依赖明细表见 [`STAGE18_3B_MATERIAL_DEPENDENCY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_MATERIAL_DEPENDENCY.csv)

---

## 一、底层掉落与保底机制修正（重大发现）

源码 [`pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L79-L98) 对掉落有两条极容易在静态读表时被忽视的核心规则：
1. **全局 50× 掉率压缩**：所有 6 种核心材料品质均属于 `primordial`（`ULTRA_RARE_RARITIES`），[`getEffectiveDropChance`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L93-L98) 会将表内原始 `chance` **除以 50**！即表中 `chance: 1.0` 真实单次随机掉率仅为 **`2.0%`**，表中 `chance: 0.9` 仅为 **`1.8%`**，`0.85` 仅为 **`1.7%`**。
2. **高强保底防卡死补偿**：[`getDropPityThreshold`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L79-L84) 规定（凡无 `noPity: true` 的材料均受保护）：
   - `chance >= 0.999` → **`threshold = 1`**（每杀 1 次必保底触发 1 次，真实掉率 **100%**）；
   - Boss 级或 `chance <= 0.35` → **`threshold = 6`**（每 6 次击杀内必出 1 次，平均保底期掉率 **`>= 16.7%`（实际期望 ~18.2%）**）；
   - Elite 级 → **`threshold = 4`**（如 `海暗灵 sea_dark_creature` 产出 `mat_dark_origin`，平均保底期掉率 **>= 25%**）。

---

## 二、六种核心材料逐项深度审计

| 材料 ID | 源码名称 | 品质 | 采集途径（稳定全时） | 怪物/Boss 掉落来源（前置阶段与掉率） | 装备与突破炼丹全消耗 | 闭环判定与耗时估算 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `mat_xianwang_crown_jade` | **仙王道冠玄玉** | `primordial` | 采矿 Lv.92 `mine_xianwang_crown_jade`（8.0s 产 25–45 个，均产 35） | `end_xianzun_1..10`（10 席仙尊，raw 0.9 / eff 1.8% / **6 杀保底**，2–5 个/次） | `万古仙王丹` 45,000；`渊海劫光战戟` 6；`standardGearData` 16 | **零循环（双路径）**：采矿约 `2.86 小时` 集齐仙王丹；战戟仅需 `6` 个（1 次采集即可） |
| `mat_quasidi_origin_stone` | **准仙帝道源石** | `primordial` | 狩猎 Lv.95 `hunt_quasidi_origin_beast`（8.2s 产 30–60 个，均产 45） | `end_xianwang_1..10`（10 席仙王，raw 0.9 / eff 1.8% / **6 杀保底**，2–5 个/次） | `准仙帝道丹` 75,000；`渊海劫光战戟` 8；`映照巡天护肩` 6；`永劫镇帝戟` 8 | **零循环（双路径）**：狩猎约 `3.79 小时` 集齐准帝丹；三件新增装备共需 22 个（1 次采集满足） |
| `mat_dark_origin` | **界海本源道晶** *(Mod)* / 仙海本源道晶 *(原版)* | `primordial` | **无采集** | 上游小怪/首领：`purple_mountain_ancient_king` (4 杀保底 1–2)、`forbidden_zone_shadow` (必出 2–4)、`sea_dark_creature` (**4 杀保底 1–3，无长冷却**)、`sea_king_remnant` (必出 4–7)、`dark_quasi_emperor_echo` (必出 6–10)、`corpse_emperor_remnant` (必出 12–20) | `大罗丹` 300 + `仙尊丹` 800 + `仙王丹` 2,500 + `准帝丹` 6,000；`太初帝道战戟` 6；`渊海劫光战戟` 4；`standardGearData` 18 | **零循环（可刷精英怪）**：R28 前可无限刷 `sea_dark_creature` / `sea_king_remnant`，但 6,000 颗准帝丹耗材需较高挂机时间 |
| `mat_xiandi_eternal_seed` | **仙帝纪元道种** | `primordial` | 采药 Lv.98 `gather_xiandi_eternal_seed`（8.5s 产 40–80 个，均产 60） | `end_quasidi_1..10`（6 杀保底 3–6 个）+ `黑暗四帝`（raw 1.0 → **必出 10–30 个**） | `映照诸天仙帝丹` 99,999；`映照巡天护肩` 6；`永劫镇帝戟` 10；`祭道焚渊神矛` 10 | **零循环（双路径）**：采药约 `3.93 小时` 集齐 99,999 颗仙帝丹；装备仅需 26 个 |
| `mat_jidao_ash` | **祭道源灰** | `primordial` | **无采集** | **全量来自 R29 域**：`end_xiandi_1..10`（6 杀保底 2–5 个）；`尸骸仙帝/屠夫/葬主/狠人/无始/曹雨生/花粉帝`（raw 1.0 → **每杀必出 8–40 个**） | `祭道焚渊神矛` 10；`超脱源海战氅` 8；`战靴` 10；`因果佩` 12（**共 40 个**） | **零循环（上游产出）**：玩家在 R29 用 `永劫镇帝戟` 即可 `0.35s` 击杀 `end_xiandi_1..10` 与 7 尊 R29 特殊首领（仅花粉帝 1 次就掉 25–40 个） |
| `mat_beyond_jidao_spark` | **超脱原初之火** | `primordial` | **无采集** | **主源（前置）**：`end_jidao_1..10`（10 席祭道始祖，raw 0.9 / eff 1.8% / **6 杀保底**，2–4 个/次，均值 3）；**次源（同阶）**：`beyond_dao_1..10`（6 杀保底 3–6 个） | `超脱源海战氅` 8；`战靴` 10；`因果佩` 12（**共 30 个**） | **零死锁但获取周期极长（P2）**：前置 `end_jidao_1..10` 可用 `祭道焚渊神矛` 秒杀，但每席 `60 分钟` 重生且需 `6 杀保底`，靠 10 席轮刷约需 10 轮循环（`~10 小时` 等刷新）方凑足 30 份 |

> [!NOTE]
> **商店 / 探索 / 任务核查**：全局正则扫描全 `src/game/data/` 与 `src/game/systems/` 确认，上述 6 种材料在探索事件、主线任务一次性奖励及各卷声望商店中**均无额外产出点**（仅有 `skills.ts` 采集与 `maps.ts`/`endgameBossData.ts` 战斗掉落）。

---

## 三、循环依赖终极校验

- **是否仍存在 P0 级别“必须先拿该装备才能打过材料 Boss”的死循环？**：**否（0 个 P0 材料循环依赖）**。Stage 18.1 方案 A 的材料链在 `mat_*` 维度完全闭合：
  - R28 `渊海劫光战戟` → 前置采集/精英怪即可；
  - R29 `映照巡天护肩` / `永劫镇帝戟` → 前置 R27/R28 采集即可；
  - 祭道 `祭道焚渊神矛` → 由 R29 首领必掉的 `祭道源灰` 合成；
  - 祭道之上 `超脱源海三件套` → 由祭道首领 `end_jidao_1..10` 掉落的 `超脱原初之火` 合成。
- **真正阻塞推进的并非材料闭环，而是两项独立异常**：
  1. **R28 开荒自身数值防线过低**（拥有 `渊海劫光战戟` 后仍被 `end_quasidi_1` 在 0.60s 单击秒杀，从而使 R28 的掉落材料 `准仙帝法则星氅` / 黑暗四帝戒指 / `仙帝纪元道种` Boss 线在开荒态受阻，但仙帝道种还可通过采药 Lv.98 获取）；
  2. **`mat_beyond_jidao_spark` 与 0.04%/0.1% `noPity` 掉落受 60 分钟 / 360 分钟 Boss 重生冷却拖累**（若要锻造多件刷 `primordial` 升品或理想词条，材料获取时间将呈倍增）。
