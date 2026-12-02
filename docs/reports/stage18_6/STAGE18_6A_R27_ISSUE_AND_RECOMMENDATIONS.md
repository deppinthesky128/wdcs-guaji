# Stage 18.6-A｜R27 武器闭环问题定性与最小修复研究建议（Issue & Recommendations）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：综合来源审计、六样本合法路径与战斗难度分析，给出关于 `SC-ISSUE-01` 是否成立、原因定性及后续独立阶段（`Stage 18.6-A`）的最小范围可实施建议（严格遵守第 2.4 节全部项目硬性红线）。
- **核心源码文件路径**：
  - [`src/game/data/endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L183-L265)
  - [`src/game/data/skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L1315-L1550)
  - [`src/game/data/items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)
  - [`src/game/data/realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L695-L755)
  - [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L881-L923)
- **关键函数与数据结构**：`ENDGAME_ITEMS`、`CRAFTING_RECIPES`、`GATHERING_ACTIONS`、`REALMS[27..28]`、`eq_xianwang_void_halberd`、`eq_quasidi_abyss_halberd`。
- **历史 CSV 基线核验**：23 份受保护历史 CSV 保持 `checked=23, mismatched=0`。

---

## 一、必须回答的 7 项核心研究问题

| 问题编号 | 审计核心问题 | 明确结论与源码证据 |
|---|---|---|
| **1** | **`SC-ISSUE-01` 是否仍然存在？** | **是，仍然完全存在。** 当前 `main`（`49fb920`）中仅合入了 Stage 18.5-B 的 R13 灵雾山脉与鲲鹏巢地图衔接修复，R24–R28 装备定义与配方未做任何改动。 |
| **2** | **是否属于真正的 R27 境界内部装备闭环断裂？** | **是，且同时存在于 Mod ON 与 Vanilla（Mod OFF）双模式。** R27 唯一具备 R27 战力级的主武器 `eq_xianwang_void_halberd`（`3.8e14 ATK`）仅由 `end_xianwang_1..10` 自身掉落且无任何配方/商店/任务来源；入场时合法前置武器攻击力比破防门槛低 `~5,200×–9,000×`，造成“必须先打赢 Boss 才能拿武器去打该 Boss”的经典自举死锁（Bootstrap Deadlock）。 |
| **3** | **是否属于数值差距大但仍可通过其他成长系统正常解决？** | **否。** 实测覆盖无流派、剑修、刀修（含一刀斩与开天无视防御）、体修（含不动明王与万劫不磨）、五行/身法混修及 V10/V11 武器对照组，在 `end_xianwang_1` 上的在线 20 种子胜率与离线 3600s 击杀全部为 **`0%` / `0 kills`**。 |
| **4** | **是否需要 R28 后回头获取 R27 装备？** | **现状下是的（唯一绕行出口）。** 因为 R28 突破试炼 `dark_quasi_emperor_echo` 在 R24 地图且极弱（`0.40s` 100%胜），R27 玩家被迫跳过 R27 本境核心图 `endgame_xianwang_domain` 与 `v10_dam_corpse_belt`，直接晋升 R28 锻造 `eq_quasidi_abyss_halberd` 后再回头补刷。 |
| **5** | **是否有任务、材料、商店等被遗漏的合法来源？** | **已全量排除。** 遍查 `NPCS`、`SECTS`、V8/V9/V10/V11 系统商店、全 `QUESTS`、全 `EXPLORATION_NODES`/`PUZZLES` 与全怪物掉落表：`eq_xianwang_void_halberd` 除 `end_xianwang_1..10` 掉落外零其他来源；唯一新增可获取途径是 V11 `eq_v11_seal_origin_sword`（`5.2e9`），但即便取得仍差 `7,550×`，无法破解 R27 禁域。 |
| **6** | **是否需要修复？** | **建议进入独立小规模实施阶段（Stage 18.6-A）修复**，以消除 R27 本境架空跳境体验（注：不阻塞 R00–R29 全通主线，仍属 **P2** 体验/结构断层）。 |
| **7** | **最小范围的修复方案是什么？** | **推荐优先打通“R26 材料 → R27 前置锻造获取闭环”，严禁篡改全局战斗公式、装备倍率或现有高阶 Boss 数值（见下节详细方案比较）。** |

---

## 二、可选最小范围修复方案对比（仅研究，未实施）

为严格保护第 2.4 节 13 条硬性红线（不动全局战斗公式、品质倍率 `RARITY_META`、强化倍率、V11 `1000T/5000T`、R29 `999×3`、原著封印等），对比以下研究方向：

### 方案 A（推荐）：参考 R28/R29 已成功验收范式，新增“R27 前置可锻造过渡武器”或赋予 `eq_xianwang_void_halberd` 合理前置工坊锻造闭环
1. **做法 1A（极小改动，新增 1 把 R27 仙王开荒锻造武器 + 1 条配方）**：
   - 保持 `eq_xianwang_void_halberd`（`3.8e14 ATK`）作为 `end_xianwang_1..10` 掉落的高配/毕业 R27 神戟定位不动（从而 100% 兼容既有所有针对 `eq_xianwang_void_halberd` 属性的测试与认知）；
   - 新增 1 把 Vanilla/Mod 通用的 **R27 过渡仙器武器**（如 `eq_xianwang_transitional_halberd` / 仙王开荒重戟，`reqRealmIndex: 27`，`rarity: 'immortal'` 4.0×，`baseStats: { atk: ~1.5e14 ~ 2.0e14, critRate: 0.14, armorPen: 0.22 }` —— 4.0× 后约 `6.0e14–8.0e14 ATK`，经 R27 合法天赋缩放后面板达 **`1.2e17–2.2e17`（Mod ON） / `2.4e16–4.5e16`（Vanilla）**，恰好处于“可稳定击破 `end_xianwang_1` 防线，但又明显弱于 R27 掉落版 `eq_xianwang_void_halberd`（`3.8e14`），更远低于 R28 `end_quasidi_1`”的黄金过渡区间）；
   - 工坊配方（`artifactForging` Lv.40，对齐 R27 `artifact_sky_tread_immortal_pants`）：消耗 **`mat_xianwang_crown_jade ×8`**（R26 `end_xianzun_1..10` 90% 掉落 + 通用采矿 Lv.92）+ **`mat_dark_origin ×6`**（R24 界海/禁区掉落）+ **`ore_immortal_gold ×12`**（百断山/界海/采矿）。**全部材料均 100% 可在进入 R27 前通过 R26 正常玩法集齐，无需动用任何 R27 Boss 掉落，也不提前透支 R28 `mat_quasidi_origin_stone`**！
2. **做法 1B（极简单配方，直接为 `eq_xianwang_void_halberd` 增加工坊配方）**：
   - 直接在 [`skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts) 为 `eq_xianwang_void_halberd` 添加 `artifactForging` Lv.40–41 配方（使用 `mat_xianwang_crown_jade` + `mat_dark_origin` + `ore_immortal_gold`）。
   - **优缺点**：改动文件最少（仅 1–2 个文件），**但缺点**是会让 `end_xianwang_1..10` 的核心装备掉落吸引力大幅下降（玩家打之前就已经直接做出满配神戟）。
3. **做法 2（联动优化点，可选评估）**：
   - 将 `offlineSystem.ts:886` 掉落概率与 `offlineSystem.ts:916` Boss 品质升阶与在线 `combatSystem.ts` 对齐（纳入 `dropRateBonus` 与 `0.35/0.20`）；若实施，需严格回归检查 14 份历史 CSV 测试的影响范围，故建议**不混入 R27 闭环首期改动，单独评估**。
4. **不推荐方案**：
   - 不建议直接暴力提高 R24 `eq_emperor_dao_blade` 或 V10 `eq_v10_dam_warden_sword` 到 `10^14`，因为那样会令 R24–R26 全部既有平衡（`anlan_projection`, `forbidden_zone_shadow`, `end_xianzun_1..10`）瞬间被数值碾压穿模，违背渐进成长原则。
   - 不建议调整全局怪物防御曲线或 `globalBalanceData.ts` 中已验收的 R27 基准。

---

## 三、结论与后续阶段准入建议

- **结论**：
  1. `SC-ISSUE-01` 确认属于**真实的 R27 本境内部武器自闭环断裂**，根因是 R25–R26 无武器且 R27 唯一达标武器 `eq_xianwang_void_halberd` 无前置获取途经（仅自身 `end_xianwang_1..10` 掉落）。
  2. 建议**批准开启独立实施阶段 `Stage 18.6-A`**，采用 **方案 1A（新增 1 把 R27 过渡锻造武器 + 使用 R26 `end_xianzun` 与通用采矿材料配方）**，使玩家刚晋升 R27 时能凭合法前置材料打造首把可用仙王兵器，进而正面攻克 `v10_dam_corpse_belt` 与 `end_xianwang_1..10` 并刷取毕业武器 `eq_xianwang_void_halberd`，彻底恢复 R27 本境正向闭环。
- **未确认事项**：`eq_xianwang_transitional_halberd` 的具体武器类型（例如同时兼容或对应 `spear`/`sword`，以配合剑修/刀修流派体验；注：`spear` 已为当前 `eq_xianwang_void_halberd`/`quasidi`/`xiandi` 通用制式武器，若需让剑修/刀修不吃武器类型错配，可在 Stage 18.6-A 立项时确定武器 `weaponType`）。
