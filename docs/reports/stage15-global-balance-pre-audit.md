# 《武道长生录》全 30 境界全局数值体系实施前源码审计报告（Stage A）

> 生成时间：2026-11-30  
> 审计范围：项目现状、R00–R29 境界与怪物覆盖、玩家面板与战斗公式、14 尊特殊首领、在线/离线/多阶段首领一致性、Vanilla / Mod / V11-R2 模块隔离与冲突审查。

---

## 一、项目目录与版本状态审查

- **Git 状态**：当前工作区未初始化 Git 仓库（`git status --short` 返回 `fatal: not a git repository`）。遵循任务约束，不初始化 Git，不删除或重置任何现有文件。
- **基线测试**：实施前执行 `npm test`（`node --import tsx --test src/game/engine.test.ts`），结果 **221 / 221 全部通过（0 失败）**。
- **关键构建脚本**：
  - `npm test`：`node --import tsx --test src/game/engine.test.ts`
  - `npm run lint`：`tsc --noEmit`
  - `npm run build`：`vite build`（保留 `vite.config.ts` 中的 `copy-unbundled-src-assets`）

---

## 二、真实源码核心入口盘点

| 模块 | 真实文件路径 | 核心职责 / 导出 |
| --- | --- | --- |
| R00–R29 境界数据 | `src/game/data/realms.ts` | `REALMS`（共 30 阶，`index` 0–29，从 R00 淬体境·一重 至 R29 仙帝） |
| 玩家属性聚合 | `src/game/systems/statsSystem.ts` | `computeDerivedStats(state)`、`getUnlockedTechniqueSlots`、`getEquipmentEffectiveStats` |
| 装备与物品注册 | `src/game/data/items.ts`、`standardGearData.ts` 及 V2–V11 数据文件 | `ITEMS` 统一汇总原版、6 槽标准装备与 Mod 专属装备 |
| 技能与功法 | `src/game/data/skills.ts`、`src/game/data/techniques.ts`、`src/game/systems/skillSystem.ts` | `SKILLS`、`GATHERING_ACTIONS`、`TECHNIQUES`、`xpForSkillLevel` |
| 天赋系统 | `src/game/data/talentsData.ts`、`talentsCatalogExpanded.ts`、`src/game/systems/talentsSystem.ts` | `TALENTS`、`TALENT_LIST`、`getTalentStatBonuses`、`unlockTalent` |
| 地图与怪物总表 | `src/game/data/maps.ts` | `MAPS`（123 张地图）、`MONSTERS`（381 只怪物），内部对常规怪执行 `applyStage7RegularMonsterBalance` |
| 终局与特殊首领 | `src/game/data/endgameBossData.ts` | `ENDGAME_MAPS`（6 张）、60 尊序贯终局首领 + 12 尊 Mod 特殊首领（`MOD_SPECIAL_BOSSES`） |
| V11 诡异实体与平衡 | `src/game/data/aboveHeavensWorldData.ts`、`src/game/systems/v11CombatBalance.ts`、`src/game/systems/v11PowerAuditSystem.ts` | 15 只 V11 诡异实体（含 `v11_boss_source_reflection`、`v11_boss_beginningless_shadow`）、软/硬上限、分阶段对数压缩 |
| 在线战斗 | `src/game/systems/combatSystem.ts` | `startCombatActivity`、`tickCombat`、`checkBossAvailability` |
| 离线战斗 | `src/game/systems/offlineSystem.ts` | `calculateAndApplyOfflineProgress` |
| 多阶段首领引擎 | `src/game/systems/bossPhaseEngine.ts` | `initBossPhaseState`、`evaluateBossPhaseTransitions`、`simulateOfflineMultiPhaseBossEncounter` |
| Mod 隔离入口 | `src/game/systems/modSystem.ts` | `isModEnabled`、`getDisplayMonster`、`getDisplayItem`、`getDisplayMap`、`getVisibleMonsters` |

---

## 三、R00–R29 全 30 境界地图与怪物覆盖审计

按 `MAPS[mob.mapId].unlockCondition.minRealmIndex` 统计当前 `MAPS`（123 张）与 `MONSTERS`（381 只）的分布：

| 境界区间 | 有专属地图境界 | 无专属地图境界（跨境共用相邻地图） | 多地图同境（需 40%/70%/100% 梯度） |
| --- | --- | --- | --- |
| 凡人武道 R00–R12 | R00(2), R01(1), R02(1), R04(1), R06(1) | R03, R05, R07, R08, R09, R10, R11, R12 | R00（2 图：`bamboo_forest`、`spirit_mist_peaks`） |
| 修仙下界 R13–R18 | R13(1), R14(1), R17(1), R18(6) | R15, R16 | R18（6 图：鲲鹏巢外围/外殿、北海、荒域、火域等） |
| 上界至渡劫 R19–R21 | R19(9), R20(10), R21(14) | 无 | R19(9)、R20(10)、R21(14) |
| 仙道大境 R22–R26 | R22(9), R23(15), R24(10), R25(2), R26(2) | 无 | R22(9)、R23(15)、R24(10)、R25(2)、R26(2) |
| 仙王至仙帝 R27–R29 | R27(22，含 10 张 V11 图), R28(1), R29(3) | 无 | R27（11 张 V9/V10 图 + 1 张仙王终局图；10 张 V11 图独立隔离）、R29（3 张终局图，其中 `jidao` / `beyond_jidao` 为超 R29 终局图） |

**结论**：
1. 当前共有 10 个过渡境界（R03/R05/R07–R12/R15–R16）在 `MAPS` 中无专属地图，但在 `globalBalanceData.ts` 中必须建立完整的 **R00–R29 全 30 境界基准表**，确保任何绑定至任意境界的怪物与审计函数都能覆盖 30 阶无缺失。
2. 多个大境界（R00、R18–R27、R29）包含多张同境地图，必须按同境地图进度顺序落地 **40% / 70% / 100%** 难度梯度（不含 V11 独立实体及超 R29 终局图）。

---

## 四、当前 14 尊特殊首领源码现状审计

| # | 首领 ID | 名称 | 归属文件 / 版本 | 当前 HP | 当前 ATK | 当前 DEF | 当前攻速 / 穿防 / 破闪 / 减暴伤 | 与交接基准表差异 |
| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| 1 | `special_boss_cangdi` | 黑暗四帝·苍帝 | `endgameBossData.ts` (Mod) | `9.45e22` | `8.75e21` | `5.74e21` | `1.32 / 58% / 55% / 50%` | 需中值校准至 `1.76e26 / 2.97e23 / 2.76e23` |
| 2 | `special_boss_hongdi` | 黑暗四帝·鸿帝 | `endgameBossData.ts` (Mod) | `1.08e23` | `1.00e22` | `6.56e21` | `1.34 / 60% / 56% / 52%` | 需中值校准至 `1.88e26 / 3.18e23 / 2.95e23` |
| 3 | `special_boss_yudi` | 黑暗四帝·羽帝 | `endgameBossData.ts` (Mod) | `1.21e23` | `1.12e22` | `7.38e21` | `1.38 / 62% / 58% / 54%` | 需中值校准至 `2.00e26 / 3.37e23 / 3.13e23` |
| 4 | `special_boss_mieshi` | 黑暗四帝·灭世老人 | `endgameBossData.ts` (Mod) | `1.35e23` | `1.25e22` | `8.20e21` | `1.40 / 64% / 60% / 56%` | 需中值校准至 `2.10e26 / 3.55e23 / 3.30e23` |
| 5 | `special_boss_corpse_emperor` | 尸骸仙帝·仙帝 | `endgameBossData.ts` (Mod) | `2.16e26` | `2.00e25` | `1.31e25` | `1.42 / 68% / 65% / 60%` | 需中值校准至 `1.26e32 / 3.43e29 / 1.58e29` |
| 6 | `special_boss_butcher` | 屠夫 | `endgameBossData.ts` (Mod) | `4.05e26` | `3.75e25` | `2.46e25` | `1.45 / 72% / 68% / 62%` | 需中值校准至 `1.72e32 / 4.69e29 / 2.16e29` |
| 7 | `special_boss_burial_lord` | 葬主 | `endgameBossData.ts` (Mod) | `5.40e26` | `5.00e25` | `3.28e25` | `1.42 / 74% / 70% / 64%` | 需中值校准至 `1.99e32 / 5.42e29 / 2.50e29` |
| 8 | `special_boss_ruthless_empress` | 狠人大帝 | `endgameBossData.ts` (Mod) | `6.75e26` | `6.25e25` | `4.10e25` | `1.48 / 76% / 72% / 66%` | 需中值校准至 `2.22e32 / 6.06e29 / 2.79e29` |
| 9 | `special_boss_wushi_emperor` | 无始大帝 | `endgameBossData.ts` (Mod) | `6.75e26` | `6.25e25` | `4.10e25` | `1.46 / 76% / 74% / 68%` | 需中值校准至 `2.22e32 / 6.06e29 / 2.79e29` |
| 10 | `special_boss_cao_yusheng` | 曹雨生 | `endgameBossData.ts` (Mod) | `6.75e26` | `6.25e25` | `4.10e25` | `1.44 / 75% / 72% / 66%` | 需中值校准至 `2.22e32 / 6.06e29 / 2.79e29` |
| 11 | `special_boss_pollen_empress` | 花粉帝 | `endgameBossData.ts` (Mod) | `1.35e27` | `1.25e26` | `8.20e25` | `1.52 / 80% / 78% / 72%` | 需中值校准至 `3.14e32 / 8.57e29 / 3.95e29` |
| 12 | `special_boss_copper_coffin_lord` | 三世铜棺之主 | `endgameBossData.ts` (Mod) | `1.35e41` | `1.25e40` | `8.20e39` | `1.60 / 88% / 85% / 80%` | 需中值校准至 `3.14e39 / 8.57e36 / 3.95e36` |
| 13 | `v11_boss_source_reflection` | 源头映照之灵 | `aboveHeavensWorldData.ts` (V11-R2) | `1.00e15` (`1000T`) | `1.70e12` | `1.75e12` | `1.18 / 18% / 24% / 42%` | **与交接表存在 11 个数量级架构冲突（见第六节）** |
| 14 | `v11_boss_beginningless_shadow` | 无始无终·源隙古影 | `aboveHeavensWorldData.ts` (V11-R2) | `5.00e15` (`5000T`) | `9.80e12` | `5.80e12` | `1.24 / 28% / 30% / 48%` | **与交接表存在 11 个数量级架构冲突（见第六节）** |

---

## 五、现有战斗公式与在线/离线口径差异审计

源码逐行核对发现 **4 处关键口径不一致**：

1. **怪物来源未统一经过 `getDisplayMonster(state, monsterId)`**：
   - `combatSystem.ts:346`（`tickCombat`）使用了 `getDisplayMonster(state, monsterId)`；
   - 但 `combatSystem.ts:181, 203-204`（`startCombatActivity`）与 `offlineSystem.ts:297`（`calculateAndApplyOfflineProgress`）直接读取原始 `MONSTERS[monsterId]`！
   - 若通过 `getDisplayMonster` 实施 Mod 专属 R00–R29 数值校准，必须将 `startCombatActivity` 与 `offlineSystem` 统一改为 `getDisplayMonster(state, monsterId)`，否则初始血量与离线结算会与实时战斗不一致。
2. **怪物对玩家伤害防御系数存在 `0.72` vs `0.65` 分歧**：
   - `combatSystem.ts:381`（Boss 主动技能）采用 `effectivePlayerDef * 0.65`（符合任务书口径）；
   - `combatSystem.ts:716`（怪物普攻）、`offlineSystem.ts:388`（离线怪物普攻）、`bossPhaseEngine.ts:414`（离线多阶段 Boss 普攻）目前均采用 `effectivePlayerDef * 0.72`。
   - **处理方案**：对非 V11 怪物统一对齐为任务书要求的 `0.65`；对已验收的 `isV11WeirdEntity` 保留 V11-R2 验收系数 `0.72`（防止破坏 Test 219 的 A+/B/C+ 精确生存窗口与 4 阶段节奏）。
3. **离线战斗对玩家破防与主动武学期望不一致**：
   - `combatSystem.ts:481` 采用 `Math.max(0.15, 1 - stats.armorPen)`；
   - `offlineSystem.ts:364` 采用 `Math.max(0, monster.def * (1 - stats.armorPen))`（缺失 `0.15` 保底），且非 V11 离线结算未计入已装备主动武学的期望技能倍率（`computeExpectedActiveSkillMult`），闪避上限也存在 `0.5` vs `0.6` 细微偏差。
   - **处理方案**：对齐离线与在线的 `armorPen` 下限（`0.15`）、闪避/破闪计算与非 V11 主动技能期望倍率，使非 V11 在线与离线 DPS/TTK 偏差收敛在 5% 以内，同时保持 V11-R2 Test 221 完整通过。
4. **暴伤减免公式核对**：
   - `combatSystem.ts:518`：`1 + Math.max(0, stats.critDmg - 1) * (1 - critDmgReduction)`，与任务书公式完全一致。
   - `offlineSystem.ts:375` 与 `bossPhaseEngine.ts:392` 均已使用相同公式。

---

## 六、V11-R2 数值冲突审查（必须明确记录与隔离）

### 冲突详情
- `aboveHeavensWorldData.ts` 第 25 行定义 `const T = 1e12`（1 兆 = 1 万亿）：
  - `v11_boss_source_reflection`（源头映照之灵）：`hp = 1000 * T = 1.00e15`，`atk = 1.70e12`，`def = 1.75e12`。
  - `v11_boss_beginningless_shadow`（无始无终·源隙古影）：`hp = 5000 * T = 5.00e15`，`atk = 9.80e12`，`def = 5.80e12`。
- 交接基准表（`wdcs_agent_handoff_report_eec3db59.md`）中将这两尊首领列为 R29 仙帝，给出校准目标 `2.70e26` 与 `6.05e26`，差距高达 **11 个数量级（~10¹¹ 倍）**。

### 根因核查
1. **境界与装备基线完全不同**：V11 地图 `v11_reflection_seal_domain` 与 `v11_gap_beginningless` 的入口条件均为 `minRealmIndex: 27`（R27 仙王），V11-R2 验收样本 `A+`（常规 R27 仙王，ATK `4.78e12`）、`B`（满配 R27 仙王，ATK `3.70e13`）、`C+`（初入 R28 准仙帝，ATK `1.69e13`）穿着 V10/V11 装备（`eq_v11_*`，无 `eq_mod_three_era_copper_coffin`），叠加 V11 专属对诡异增伤软/硬上限与 4 阶段对数单击压伤（`1.8% / 1.2%`）。
2. **交接表的几何中值假设冲突**：交接表误将两尊 V11 首领归入 R29 仙帝，并以手持 `eq_mod_three_era_copper_coffin` 的 R29 极限面板（ATK `2.80e33`、HP `2.90e34`）做几何均值，得到 `10²⁶` 级数值。若直接覆盖，V11-R2 全部正常玩家（A0/A+/B/C+）及 `engine.test.ts` Test 218–221 将 100% 不可击杀并立即失效。

### 最终决策（遵循任务书第 7、11、15 节硬约束）
- **12 尊 Mod 终局特殊首领**（`special_boss_cangdi` 至 `special_boss_copper_coffin_lord`）：全面落实交接表的中值校准数值。
- **2 尊 V11-R2 特殊首领**（`v11_boss_source_reflection`、`v11_boss_beginningless_shadow`）及全部 15 只 `isV11WeirdEntity`：**完整保留 V11-R2 已验收数值**，不被全局 Mod 倍率重复缩放，并在最终实施报告中完整呈报 A+/B/C+ 模拟验证结果与后续二选一统一建议。

---

## 七、模块隔离与原版保护设计方案

- **原版隔离（`perfect_zhetian` 关闭时）**：`MONSTERS` 原版静态定义及 `applyStage7RegularMonsterBalance` 保持 100% 不变；所有 R00–R29 Mod 2X/5X/50X 校准与同境 40%/70%/100% 地图梯度均封装在独立校准模块 `globalBalanceData.ts` 中，仅在 `perfect_zhetian` 启用时经由 `getDisplayMonster(state, monsterId)` 生效。
- **V11 隔离**：`monster.isV11WeirdEntity === true` 的全部实体直接绕过全局校准叠加层。
- **超 R29 终局图隔离**：`endgame_jidao_domain` 与 `endgame_beyond_jidao_domain` 维持终局独立定位（其中 `special_boss_copper_coffin_lord` 直接采用交接表 `3.14e39` 中值校准）。
- **原著禁区锁保护**：`aboveHeavensSealed: true`、`ultimateCoreDeepSealed: true`、`playerReplacesShiHaoFinalBattle: false`、`canonUltimateTrueBodiesUntouched: true` 与鲲鹏五阶封印全程只读受保护。
