# Stage 18.3-B-1 第一步交付 1：当前源码复核与调用链验证报告 (`SOURCE_REVALIDATION`)

- **复核日期**：2026-11-30
- **复核性质**：100% 只读源码复核 + 运行时调用链追踪（未改动任何业务代码、数值配置、测试断言或存档结构）
- **核查文件范围**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`globalBalanceAuditSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)、[`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)、[`bossPhaseEngine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts)、[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts)、[`standardGearData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/standardGearData.ts)、[`techniques.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts)、[`skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts)、[`globalBalance.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/globalBalance.test.ts)、[`stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts)、[`stage18_3a.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3a.test.ts)。

---

## 一、Boss 数值真实调用链追踪（Raw → Mod → 在线 / 离线 / 多阶段）

源码核查确认，全游戏只有**唯一一条运行期怪物读取主链**，不存在双倍校准风险：

1. **原始注册（Raw Data，不可变只读基线）**：
   - [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L22-L29) 定义 `TIER_BASE`（`xianzun / xianwang / quasidi / xiandi / jidao / beyond_jidao`）及 `buildSequentialTierBosses`（[`#L542-L773`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L542-L773)），并定义 12 尊 `MOD_SPECIAL_BOSSES`（[`#L778-L1168`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L778-L1168)），最终合并至 `MONSTERS`（[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)）。
2. **Mod 运行时出口（[`getDisplayMonster`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L380-L387)）**：
   - **Mod 关闭**：直接返回原始 `MONSTERS[monsterId]`，100% 保护原版数值。
   - **Mod 开启**：先浅合并 `PERFECT_ZHETIAN_MONSTER_OVERRIDES[monsterId]`（如将 `beyond_dao_2` 名称由 `玄初` 覆写为 `无始`），再调用 [`applyModGlobalMonsterCalibration(merged, MAPS)`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L196-L276)，返回全新浅拷贝对象（**不修改 `MONSTERS` 原对象**）。
3. **全局校准分支（[`globalBalanceData.ts#L200-L208`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L200-L208)）**：
   - `monster.isV11WeirdEntity` → 立即原样返回（100% 隔离 V11 15 只诡异实体与 1000T / 5000T 双核心首领）；
   - `monster.isSpecialBoss` → 立即原样返回（12 尊 Mod 特殊首领直接保留 [`SPECIAL_BOSS_CALIBRATION_TABLE`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L86-L101) 的入库中值）；
   - **`monster.bossCategory === 'jidao' || monster.bossCategory === 'beyond_jidao'`** → **立即原样返回**（**这就是 B1-1 断层的直接源码根因**！）；
   - 其余 `end_quasidi_1..10` 与 `end_xiandi_1..10` 进入 `getSequentialEndgameBossFactor`（`0.55 → 1.00` 线性斜坡），乘以 `REALM_BALANCE_BENCHMARKS[28/29].boss`。
4. **战斗与 UI 消费端（100% 统一走 `getDisplayMonster`）**：
   - **在线战斗**：[`combatSystem.ts#L203`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L203)（`startCombatActivity`）、`#L246`（`spawnMonster`）、`#L368`（`tickCombat`）；
   - **离线战斗（常规 + 多阶段）**：[`offlineSystem.ts#L307`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L307) 先调用 `getDisplayMonster(state, combatActivity.monsterId)`，再统一送入常规离线分支或 [`simulateOfflineMultiPhaseBossEncounter`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L340-L430)；
   - **界面列表**：[`modSystem.ts#L346`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L346)（`getVisibleMonsters`）。

---

## 二、52 尊后期首领全量 Raw vs Mod 属性复核表

> [!NOTE]
> 所有 52 尊后期首领均无 `element`、无 `specialSkills`、无 `phases` 多阶段机制；除 `三世铜棺之主` 为 `360 分钟` 重生外，其余均为 `60 分钟` 重生。

| 序列 / 首领 ID | 显示名称 | 所属阶段 | Raw HP → Mod HP | Raw ATK → Mod ATK | Raw DEF → Mod DEF | 攻速 | 无视防 | 无视闪 | 暴伤减 | 闪避 | 关键掉落 / 材料 / 突破作用 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `end_quasidi_1` | 诡异道祖·墟羲 | 准仙帝 | `1.35e20` → **`1.16e26`** | `1.25e19` → **`1.95e23`** | `8.20e18` → **`1.82e23`** | 1.67 | 0.49 | 0.68 | 0.57 | 0.160 | `mat_xiandi_eternal_seed`(0.9,3-6), `eq_quasidi_domain_cloak`(0.22); 计入 R29 99,999 `quasidi` |
| `end_quasidi_2..9` | 诡异道祖·妄曌..晦朔 | 准仙帝 | `1.50e21..1.20e22` → **`1.26e26..2.00e26`** | `1.39e20..1.11e21` → **`2.13e23..3.37e23`** | `9.10e19..7.28e20` → **`1.98e23..3.13e23`** | 1.67 | 0.49 | 0.68 | 0.57 | 0.173–0.267 | 同上，逐席前置解锁 |
| `end_quasidi_10` | 诡异道祖·蛊荒 | 准仙帝 | `1.35e22` → **`2.10e26`** | `1.25e21` → **`3.55e23`** | `8.19e20` → **`3.30e23`** | 1.67 | 0.49 | 0.68 | 0.57 | 0.280 | 同上；解锁黑暗四帝 + 尸骸仙帝前置 |
| `special_boss_cangdi` | 黑暗四帝·苍帝 | 准仙帝特殊 | `1.76e26` = `1.76e26` | `2.97e23` = `2.97e23` | `2.76e23` = `2.76e23` | 1.67 | 0.49 | 0.68 | 0.57 | 0.250 | `eq_mod_bone_seal_ring`(0.1 noPity), `mat_xiandi_eternal_seed`(1.0,10-20) |
| `special_boss_hongdi` | 黑暗四帝·鸿帝 | 准仙帝特殊 | `1.88e26` = `1.88e26` | `3.18e23` = `3.18e23` | `2.95e23` = `2.95e23` | 1.67 | 0.49 | 0.68 | 0.57 | 0.270 | `eq_mod_bone_ruler_ring`(0.1 noPity), `mat_xiandi_eternal_seed`(1.0,12-22) |
| `special_boss_yudi` | 黑暗四帝·羽帝 | 准仙帝特殊 | `2.00e26` = `2.00e26` | `3.37e23` = `3.37e23` | `3.13e23` = `3.13e23` | 1.67 | 0.49 | 0.68 | 0.57 | 0.300 | `eq_mod_emperor_slayer_spear`(0.08 noPity), `mat_xiandi_eternal_seed`(1.0,14-25) |
| `special_boss_mieshi` | 黑暗四帝·灭世老人 | 准仙帝特殊 | `2.10e26` = `2.10e26` | `3.55e23` = `3.55e23` | `3.30e23` = `3.30e23` | 1.67 | 0.49 | 0.68 | 0.57 | 0.300 | `eq_mod_violet_thunder_hammer`(0.07 noPity), `mat_xiandi_eternal_seed`(1.0,18-30) |
| `special_boss_corpse_emperor` | 尸骸仙帝·仙帝 | 仙帝特殊 | `1.26e32` = `1.26e32` | `3.43e29` = `3.43e29` | `1.58e29` = `1.58e29` | 1.70 | 0.50 | 0.70 | 0.60 | 0.320 | `eq_mod_daluo_sword_embryo`(0.05 noPity), `mat_jidao_ash`(1.0,8-15)；居于 R28 域 |
| `end_xiandi_1` | 诡异仙帝·幽旸 | 仙帝 | `1.35e24` → **`1.73e32`** | `1.25e23` → **`4.71e29`** | `8.20e22` → **`2.17e29`** | 1.70 | 0.50 | 0.70 | 0.60 | 0.160 | `mat_jidao_ash`(0.9,2-5), `eq_xiandi_eternal_robe`(0.2) |
| `end_xiandi_2..9` | 诡异仙帝·殁垣..寂淮 | 仙帝 | `4.50e24..5.40e25` → **`1.88e32..2.98e32`** | `4.16e23..5.00e24` → **`5.14e29..8.14e29`** | `2.73e23..3.28e24` → **`2.37e29..3.75e29`** | 1.70 | 0.50 | 0.70 | 0.60 | 0.173–0.267 | 同上，逐席前置解锁 |
| `end_xiandi_10` | 诡异仙帝·厄临 | 仙帝 | `6.75e25` → **`3.14e32`** | `6.25e24` → **`8.57e29`** | `4.10e24` → **`3.95e29`** | 1.70 | 0.50 | 0.70 | 0.60 | 0.280 | 同上；解锁 `endgame_jidao_domain` 门票 |
| `special_boss_butcher..pollen` (6 尊) | 屠夫 / 葬主 / 狠人 / 无始 / 曹雨生 / 花粉帝 | 仙帝特殊 | `1.72e32..3.14e32`（同 Raw） | `4.69e29..8.57e29`（同 Raw） | `2.16e29..3.95e29`（同 Raw） | 1.70 | 0.50 | 0.70 | 0.60 | 0.32–0.40 | `mat_jidao_ash`(1.0,10-40) + 8 项 EX+++/UEX 神通掉落(noPity) |
| **`end_jidao_1`** | **诡异始祖·高阳** | **祭道** | **`1.35e27` = `1.35e27`（未校准）** | **`1.25e26` = `1.25e26`** | **`8.20e25` = `8.20e25`** | 1.15 | 0.65 | 0.62 | 0.55 | 0.160 | `mat_beyond_jidao_spark`(0.9,2-4), `eq_jidao_origin_armor`(0.2) |
| `end_jidao_2..9` | 诡异始祖·沧渊..晁寂 | 祭道 | `2.70e27..5.40e28`（未校准） | `2.50e26..5.00e27` | `1.64e26..3.28e27` | 1.18–1.37 | 0.66–0.76 | 0.63–0.73 | 0.56–0.66 | 0.173–0.267 | 同上 |
| **`end_jidao_10`** | **诡异始祖·夔荒** | **祭道** | **`6.75e28` = `6.75e28`（未校准）** | **`6.25e27` = `6.25e27`** | **`4.10e27` = `4.10e27`** | 1.40 | 0.77 | 0.74 | 0.67 | 0.280 | 同上；解锁 `endgame_beyond_jidao_domain` 门票 |
| **`beyond_dao_1`** | **诡异源主·太溟** | **祭道之上** | **`1.35e32` = `1.35e32`（未校准）** | **`1.25e31` = `1.25e31`** | **`8.20e30` = `8.20e30`** | 1.15 | 0.75 | 0.72 | 0.65 | 0.160 | 2 种超界丹(0.45/0.22), `mat_beyond_jidao_spark`(0.85,3-6) |
| `beyond_dao_2..8` | 诡异源主·无始 *(Mod)*..寂冥 | 祭道之上 | `1.35e33..1.35e39`（未校准） | `1.25e32..1.25e38` | `8.20e31..8.20e37` | 1.18–1.34 | 0.76–0.84 | 0.73–0.81 | 0.66–0.74 | 0.173–0.253 | 同上（轮换 7 种超界丹）；`beyond_dao_2` Mod 下改名 `无始` |
| `beyond_dao_9` | 诡异源主·浊元 | 祭道之上 | `1.35e40` = `1.35e40` | `1.25e39` = `1.25e39` | `8.20e38` = `8.20e38` | 1.37 | 0.85 | 0.83 | 0.76 | 0.267 | 同上（与第 10 席同倍率 `1e11×`） |
| **`beyond_dao_10`** | **诡异源主·归虚** | **祭道之上** | **`1.35e40` = `1.35e40`（未校准）** | **`1.25e39` = `1.25e39`** | **`8.20e38` = `8.20e38`** | 1.40 | 0.85 | 0.84 | 0.77 | 0.280 | 同上；解锁 `三世铜棺之主` 前置 |
| `special_boss_copper_coffin_lord` | 三世铜棺之主 | 祭道之上特殊 | `3.14e39` = `3.14e39` | `8.57e36` = `8.57e36` | `3.95e36` = `3.95e36` | 1.70 | 0.50 | 0.70 | 0.60 | 0.450 | `eq_mod_three_era_copper_coffin`(0.02 noPity) + 全 7 超界丹(各 0.35)；360m CD |

---

## 三、与 Stage 18.3-B-0 审计报告的核对差异与新发现

| 核查项目 | B0 报告结论 | 本次 B1-1/B1-2 复核结果 | 差异等级与工程意义 |
| :--- | :--- | :--- | :--- |
| `end_xiandi_10` → `end_jidao_1/10` 倒挂 | `3.14e32` 暴跌至 `1.35e27` / `6.75e28`（`4,652×`） | **100% 复现成立**；另确认 `beyond_dao_1` (`1.35e32`) 也仍低于 `end_xiandi_10` (`3.14e32`) | 无差异，确认 P0 |
| R28 `T1_开荒` `0.60s` 全灭 | 12/12 组在 `0.60s` 撤退 | **100% 复现成立**（单发 Boss 伤害高达 **`427% MaxHP`**，原报告测算在不含 V5–V11 卷轴时更极端） | **新发现加深严重度**：在不叠加满额 V5–V11 卷轴加成时，甚至连已拿到星氅+双骨戒的 **R28 `T2_正常毕业` (`7.63e22 HP`)** 都会被 `end_quasidi_1` 打出 **`139.5% MaxHP`** 于 `0.60s` 秒杀！ |
| 已有 247 项自动化测试的隐藏耦合 | B0 未逐条映射断言 | **重大新发现**：`stage18Audit.test.ts`（Test 7 `#L478-L496`、Test 10 `#L726-L734`）与 `stage18_3a.test.ts`（Test 3 `#L213-L254`、Test 4A `#L319-L330`）曾**显式断言 R28 穿 `buildBenchmarkPlayerStateForRealm(28)` 会在 `0.60s` 撤退（注明 `"until Stage 18.3-B R28 survival tuning"`）**；同时 `stage18Audit.test.ts#L422-L427, L760, L771` 锁死了 **Raw `MONSTERS`** 数值 | **直接决定 B1 架构**：(1) B1-1 必须在 `applyModGlobalMonsterCalibration` 运行时生效而**绝不修改 Raw `MONSTERS`**；(2) B1-2 实施后，原 4 条“临时记录 R28 必死漏洞”的测试断言将与 B1-2 目标直接冲突，需在《设计推荐》中**单列待用户明确批准** |
| 防御型功法实测机制 | B0 侧重攻防面板 | 复核 [`techniques.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts#L221-L315)：游戏内最高防御/回复手段为 `六道轮回天功`（主动 `28%` 气血回复, 6.5s CD）、`吞天魔功·不灭天功`（`25%`, 6.2s CD）、`柳神法`（`22%`, 6.0s CD），但均为**攻击触发式回血**，只要玩家扛不住首击（单伤 > 100% MaxHP），防御回血功法**完全来不及生效** | 印证必须先把 Boss 单伤压到 `< 35%–55% MaxHP` 以下，防御回血技能才能发挥真实战术价值 |

---

## 四、证据可信度分层

1. **直接源码读数 + 确定性引擎实测**：上述 52 尊 Boss 的 Raw/Mod 数值、调用链、12 套 R28 构筑面板与在线/离线战斗仿真均直接调用当前仓库源码实测，无人工手算臆测。
2. **公式推演**：仅用于辅助标定 B1-1/B1-2 候选方案初始锚点，且所有候选方案均已通过真实 `tickCombat` 与 `calculateAndApplyOfflineProgress` 实测校验。
