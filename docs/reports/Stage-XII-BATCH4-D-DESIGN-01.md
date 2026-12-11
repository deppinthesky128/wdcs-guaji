# Stage XII-BATCH4-D-DESIGN-01｜第十二卷关键装备体系与道痕印刻共鸣只读设计审计报告

> **任务性质**：只读设计审计与实施方案编制（零源码、配置、测试、存档或历史报告改动；不创建 Git 提交；不推送分支；不合并 `main`）  
> **审计基线**：`test/xii-batch4-c-fix-02`（`d7ca793ca28d4c45113c914414631ed94942a00f`）  
> **父基线**：`test/xii-batch4-c-fix-01`（`acf1299d730745ac0c2e30047b42584d950b5820`）  
> **`main` 基线**：`c795116671eca35e4986c8c38813f89dac7d8079`（完全未修改）  
> **规则标注约定**：本报告所有设计条款均严格区分 **`[已冻结规则]`**、**`[当前源码事实]`**、**`[本次新增设计建议]`** 与 **`[仍待决策事项]`**。

---

## 1. Git 基线与实际审计范围

### 1.1 Git 远端与本地状态核查 `[当前源码事实]`
经执行 `git status --short`、`git log -n 5` 与 `git ls-remote origin` 核查：
- `origin/refs/heads/test/xii-batch4-c-fix-02` = `d7ca793ca28d4c45113c914414631ed94942a00f`（与当前本地 `HEAD` 一致）
- `origin/refs/heads/test/xii-batch4-c-fix-01` = `acf1299d730745ac0c2e30047b42584d950b5820`
- `origin/refs/heads/test/xii-batch4-c` = `8bed64a3c7d39eeb1065588a7a121e4cf19090cb`
- `origin/refs/heads/test/xii-batch4-b-fix-01` = `2ca4dc98a5b45e6c8e0dddcd043b562eb57ad0bf`
- `origin/refs/heads/main` = `c795116671eca35e4986c8c38813f89dac7d8079`
- 工作区在执行本次写入报告前完全干净，未改任何现有文件。

### 1.2 实际源码与数据审计范围 `[当前源码事实]`
本报告结论全部来自直接读取并运行脚本检验以下真实源码文件：
- **第十二卷世界与配置**：`src/game/data/volume12WorldData.ts`（道痕来源、R29 阶段与倍率上限、7 件 V12 装备、12 种材料、6 条配方、Boss 掉落）
- **通用装备与采集数据**：`src/game/data/items.ts`（15+4 槽位常量、`RARITY_META`、R28/R29 及 Ascension 装备）、`src/game/data/skills.ts`（`GATHERING_ACTIONS` 之 `gather_v12_*`）、`src/game/data/aboveHeavensWorldData.ts`（`v11Bonuses` 旧饰品）
- **第十二卷核心权威系统**：`src/game/systems/volume12System.ts`（道痕录入与验证、`P0`–`P10`、抗蚀率与 `settleV12CorruptionExposure`、Batch4-C 核心进度与 XII-24 破源窗口）
- **数值倍率与面板推导**：`src/game/systems/v12ScalingSystem.ts`（`evaluateV12RealmMultiplier`、`evaluateV12GearMultiplier`、`evaluateV12SysMultiplier`、`evaluateV12PanelMultipliers`、`evaluateV12CombatMechFactor`）与 `src/game/systems/statsSystem.ts`（全属性汇总、`computeV11UnamplifiedStatsForExplore`、`computeDerivedStats`）
- **装备、采集、战斗与离线**：`src/game/systems/inventorySystem.ts`（19 槽顺序、穿戴、拆解、`enhanceLevel`）、`src/game/systems/skillSystem.ts`、`src/game/systems/combatSystem.ts`、`src/game/systems/bossPhaseEngine.ts`、`src/game/systems/offlineSystem.ts`
- **Mod 隔离与 UI**：`src/game/systems/characterAppearanceSystem.ts`（`toggleModPack`）、`src/game/systems/modSaveMigration.ts`、`src/components/Volume12View.tsx`、`src/components/EquipmentInventoryView.tsx`、`src/components/SkillsCraftingView.tsx`、`src/game/types.ts`

---

## 2. 当前道痕系统源码事实 `[当前源码事实]`

### 2.1 权威常量与数据结构
- 常量定义于 `src/game/data/volume12WorldData.ts`（L160–L161）：
  - `VOLUME12_DAO_TRACE_MIN = 0`
  - `VOLUME12_DAO_TRACE_MAX = 150`
- 存档字段（`src/game/types.ts`、`createDefaultVolume12State` 于 `volume12System.ts` L219–L220）：
  - `volume12.daoTraceInsight: number`（权威范围为 `[0, 150]`，经 `normalizeV12DaoTraceInsight` clamp 到合法闭区间）
  - `volume12.daoTraceSourcesRecorded: string[]`（记录已发放的一次性来源 ID）

### 2.2 现有 72 条道痕来源分解
`VOLUME12_DAO_TRACE_REWARD_SOURCES`（`volume12WorldData.ts` L5373–L5464）共 **72 条**一次性静态定义，总量精确为 **`150`**：

| 来源分类 (`category`) | 数量（条数） | 合计点数 | 触发机制 (`triggerType`) | 覆盖范围 |
|---|---:|---:|---|---|
| `exploration_node` | 28 条 | **61** | `'node'` | 第一至七篇（`m01`–`m24`）及 `h01`–`h04` |
| `boss_victory` | 29 条 | **56** | `'boss'` | 魂河/葬坑/四极/外围/十凶 10 席/双阶段安澜/核心仙帝/护法安澜/十祖 10 席/古地府镇魂帝 |
| `quest` | 9 条 | **23** | `'quest'` | Ch4 (`01/04`)、Ch5 (`03/04`)、Ch6 (`03/04`)、Ch7 (`01/02`)、H04 支线 |
| `main_channel` | 3 条 | **6** | `'plot_flag'` | Ch1/Ch2/Ch3 完结旗标 |
| `puzzle` | 3 条 | **4** | `'puzzle'` | `puz_v12_soul_counterflow_array` / `puz_v12_four_poles_chains` / `puz_v12_netherworld_archive_decode` |
| **总计** | **72 条** | **150** | 全为 `oneTime: true` | **主线 140 + 古地府 H01–H04 10 = 150** |

### 2.3 发放入口、校验、幂等与消费审计
1. **唯一授权发放路径**：内部 `recordV12DaoTraceSourceInternal` 与公开包裹 `recordV12DaoTraceSource`（`volume12System.ts` L7170–L7254），分别在 `settleV12ExplorationRewards`、`settleV12QuestRewards`、`settleV12BossVictoryRewards` 中被自动调用；另存在受权能/校验限制的诊断校验 setter `setV12DaoTraceInsight`（L4158）。
2. **防重复与伪造校验**：
   - `v12.daoTraceSourcesRecorded.includes(sourceId)` 阻断同 `sourceId` 二次发放；
   - `verifyV12TriggerEvidence` 验证对应节点已完成 / 谜题已解 / Boss 已击败 / 任务已领奖 / 旗标存在（离线或普通刷怪绝不会重复发）；
   - `resolveVerifiedV12AuthorityEvidence`（`volume12System.ts` L829–L850）在每次权限评估和 `cloneVolume12State` 读档归一化时反向重算可解释的 `verifiedDaoTraceInsight = min(150, explainableDaoTotal)`，彻底清洗未达条件却伪造的数字与来源记录。
3. **当前消费逻辑**：**零消耗入口**。道痕在现有代码里只增不减。
4. **当前上限与溢出处理缺口**：
   - 现状（L7230–L7231）：`const after = normalizeV12DaoTraceInsight(before + spec.amount); const delta = after - before;`。一旦 `before === 150`，任何新道痕来源均只返回 `delta = 0`，没有独立溢出转换。
   - 同时需关注：**现有 72 条静态总和恰好为 `150`**。若 Batch4-D 不改写原有 72 条、而新增高阶内容（例如可选挑战或支线新增道痕来源），或先清非主线 `H04`（10点）再去收束 Ch7 时，必然在最后 10 点触顶产生 `> 150` 溢出量；相反，若 Batch4-D 全程不新增任何新道痕来源，则溢出机制仅在存在超出 150 的新增来源后才被真正触发（详见第 5 节与第 11 节分析）。
5. **在 `M_sys` 中的权重**：`v12ScalingSystem.ts` L325–L326 将 `safeTrace = clamp(daoTraceInsight, 0, 150)` 线性换算为 `(safeTrace / 150) * 0.12`（最高 `+0.12`），构成 `M_sys <= 1.62` 的 5 大分项之一。

---

## 3. 当前装备系统源码事实 `[当前源码事实]`

### 3.1 品质、属性计算与强化机制现实
1. **品质梯级 (`RARITY_META`, `items.ts`)**：共 9 档：`common(1.0)` 到最高 `primordial(先天灵宝, statMult = 5.2, affixCount = 6)`。当前全部 7 件 V12 装备默认稀有度均为 `primordial`。
2. **面板计算链路 (`statsSystem.ts`)**：
   - Step 1（L467–L542）：遍历 `Object.values(state.equipment)`，对所有合法且 `def.modId` 已启用的装备累加：
     - `mult = (RARITY_META[eq.rarity]?.statMult ?? 1) * (1 + (eq.enhanceLevel ?? 0) * 0.1)`；
     - 基础 `atk/def/maxHp/maxQi/attributes/elementDmg/swordQiDmg` 乘 `mult`（`moveSpeed` 按 `1 + enhanceLevel * 0.04`）；百分比类副属性（`critRate/armorPen/dmgReduction/comboRate/attackSpeed/dodgeRate`）及随机词缀 `eq.affixes` 直接累加。
   - **关键断层发现 — `enhanceLevel` 入口缺失**：全库扫描 `enhance` / `enhanceLevel`（见第 1.2 节）确认，除 `inventorySystem.ts:160` 创建装备固定写入 `enhanceLevel: 0`、`v12ScalingSystem.ts:253` 以 `[0, 20]` 范围读取、以及 `statsSystem.ts:474` 消费外，**全源码当前不存在任何在线或离线升级 `enhanceLevel` 的系统函数或 UI 按钮！**
3. **V12 面板乘区与机制系数 (`v12ScalingSystem.ts` & `statsSystem.ts`)**：
   - `computeDerivedStats` 在进入 R29 + V12 后执行：`finalPanel = round(basePanel * M_panel) + v11FixedDelta + v12ExploreStatBonuses`（其中 `M_panel = min(6075.0, M_realm * M_gear * M_sys)`，`M_realm <= 300`, `M_gear <= 12.5`, `M_sys <= 1.62`）。
   - `evaluateV12GearMultiplier(state)`（L217–L282）逐槽校验 `isV12GearSlotCompatible(def.slot, slotKey)`（`ring` 兼容 `ring1`–`ring6`）与 `def.modId` 启用态，按以下权重求和：
     - 槽位权重：`v12GearResonanceTier === 3 -> 2.8`；`2 -> 1.7`；`1 -> 0.95`；非 V12 `reqRealm >= 28 -> 0.25`；`reqRealm >= 25 -> 0.12`；
     - 单槽成熟度系数：`enhMaturity = min(1.0, 0.35 + enhLevel * 0.0435)` × `rarityMaturity = clamp(statMult / 2.8, 0.25, 1.0)` × `affixMaturity = 0.65 + (validAffixCount / 4) * 0.35`；
     - `balancedRoleBonus`：持有武器 + 核心护甲(`top/cloak/bottom/helmet`) `+0.65`、武器 + 饰/靴 `+0.45`、核心甲 + 饰/靴 `+0.40`（最高 `+1.50`）；
     - 最终 `M_gear = min(12.5, max(1.0, 1.0 + totalWeightedScore + balancedRoleBonus))`。
   - **独立战斗机制系数 `η_mech` (`evaluateV12CombatMechFactor`)**：不写入静态 `computeDerivedStats` 面板，仅在 `combatSystem.ts`（L685/L834/L1264）、`offlineSystem.ts`（L547）与 `bossPhaseEngine.ts`（L285）实际对战 `isV12PlateauEntity` 时动态生效（输出限制 `[0.55, 1.20]`、承伤限制 `[0.80, 1.15]`）。
4. **现行 V12 采集、打造与掉落现状 (`volume12WorldData.ts`, `skills.ts`)**：
   - **V12 材料（12 种）**：7 种地图采集产材（`mat_v12_soul_sand` 魂河钓鱼 Lv90、`mat_v12_burial_iron` 葬坑挖矿 Lv92、`mat_v12_star_vein_gold` 四极挖矿 Lv95、`mat_v12_grey_fog_wood` 灰雾伐木 Lv98、`herb_v12_soul_calming_grass` 轮回海采药 Lv100、`mat_v12_fiend_bone_shard` 感染原狩猎 Lv105、`mat_v12_core_black_gold` 镇守城挖矿 Lv112）+ L1 碎片（采集副产/小怪/首领）+ L2 样本（安澜/护法/终极祭坛/狂信徒专属，只作研究用不进生产循环）+ 轮回破妄印 + 两种净蚀丹药。
   - **V12 配方（仅 6 条）**：2 条炼丹（`clear_origin_elixir` P0 / `pure_lotus_dew` P2）+ 4 条炼器（`eq_v12_t1_soul_river_blade` P1 Lv95、`eq_v12_t2_ten_fiends_halberd` P3 Lv97、`eq_v12_t3_jidao_origin_sword` P5 Lv99、`eq_v12_t3_void_step_greaves` P5 Lv99），受 `checkV12RecipeAuthority` + `MAX_SKILL_LEVEL = 99`（Batch4-A 验证）约束。
   - **其余 3 件现存 V12 装备仅靠 Boss 概率掉落**：`eq_v12_t1_grey_mist_armor`（复生诡异仙王 8% / 万古祭战诡帝 25%）、`eq_v12_t2_fiends_guard_cloak`（诡异天凤 25%）、`eq_v12_t3_ancestor_crown_armor`（十祖夔荒 35%）。当前没有任何配方可兜底打造防具，亦无任何保底/兑换途径；且没有任何一件 V12 装备挂载探索、抗蚀、印刻协同或战斗机制词条（仅纯属性模板）。
5. **穿戴、替换与 Mod 关闭隔离**：
   - `equipInventoryItem`（`inventorySystem.ts` L363）检查 `reqRealmIndex <= state.realmIndex`，`resolveEquipmentTargetSlot` 将 `ring` 自动填入已解锁空位或覆盖 `ring1`；`toggleModPack(..., false)` 时，未从 `state.equipment` 删除 Mod 装备，而是依靠 `statsSystem.ts:471` 与 UI 过滤在原版状态下自动隐去其全部加成，重新开启 Mod 后完整保留。

---

## 4. 当前 19 个装备槽使用情况与 V12/历史装备分布 `[当前源码事实]` + `[本次新增设计建议]`

由 `ALL_EQUIPMENT_SLOTS_ORDER`（`INITIAL_15_SLOTS` + `EXTRA_RING_SLOTS`）实测盘点全部 19 槽位现状与 Batch4-D 规划定位：

| 槽位 ID | 类别 | 当前 V12 既有装备 | R28/V11 与 R29 历史关键装备（代表） | Batch4-D 规划定位 `[建议]` |
|---|---|---|---|---|
| `weapon` | 武器 | `eq_v12_t1_soul_river_blade` / `t2_ten_fiends_halberd` / `t3_jidao_origin_sword` | `eq_xiandi_dawn_halberd` / `eq_jidao_ash_spear` / `eq_mod_three_era_copper_coffin` / `eq_asc_t7..t9` | **维持现状**（已有 T1/T2/T3，不重叠增加纯数值武器） |
| `top` | 胸甲 | `eq_v12_t1_grey_mist_armor` / `t3_ancestor_crown_armor` | `eq_xiandi_eternal_robe` / `eq_asc_t7..t9_top` | **维持本体，补充 T1 配方兜底（可选）或保留现状** |
| `cloak` | 披风 | `eq_v12_t2_fiends_guard_cloak` | `eq_beyond_origin_warcloak` / `eq_asc_t7..t9_cloak` | **新增 1 件 T3 抗蚀/环境向升级披风**（或与原有 T2 分工） |
| `shoes` | 战靴 | `eq_v12_t3_void_step_greaves` | `eq_beyond_origin_greaves` / `eq_asc_t7..t9_shoes` | **维持现状**（已有 T3 平坦移速靴） |
| `helmet` | 头冠 | *无* | `eq_asc_t7..t9_helmet` | **新增 1 件探索/神识向 V12 关键头饰（T2）** |
| `necklace` | 项链 | *无* | `eq_beyond_origin_talisman`(R29) / `eq_asc_t7..t9_necklace` | **新增 1 件高阶共鸣向 V12 核心佩饰（T3）**（衔接共鸣槽协同） |
| `shoulder` | 护肩 | *无* | `eq_jidao_origin_armor`(R29) / `eq_xiandi_warden_pauldrons` | **保留给 R29 祭道源甲与 Ascension T8/T9 过渡使用** |
| `gloves` | 护腕 | *无* | `eq_asc_t7..t9_gloves` | **新增 1 件战斗窗口/Boss 破势向 V12 护手（T3）** |
| `belt` | 腰带 | *无* | `eq_asc_t7..t9_belt` | **新增 1 件古地府/抗蚀清源向 V12 束带（T2）** |
| `bottom` | 下装 | *无* | `eq_asc_t7..t9_bottom` | **不新增**（保留旧/Ascension T8-T9 防御基底） |
| `earring` | 耳饰 | *无* | `eq_asc_t7..t9_earring` | **不新增**（保留旧/Ascension 词缀容器位） |
| `eyewear` | 灵眸 | *无* | `eq_asc_t7..t9_eyewear` | **不新增**（保留旧/Ascension 面板容器位） |
| `medal` | 徽记 | *无* | `eq_asc_t7..t9_medal` | **不新增**（保留历史功勋/Ascension 容器位） |
| `ring1` | 灵戒 1 | *无* | `eq_v11_beginningless_ring`(R28, `v11Bonuses`) / `eq_asc_t7..t9` | **不新增特定独占，保留 V11 无始之环前中期过渡地位** |
| `ring2` | 灵戒 2 | *无* | 通用/高阶词缀戒指 | **新增 1 枚古地府暗线专属 V12 机制戒（T2，非独占可入 `ring1..6`）** |
| `ring3` | 灵戒 3 | *无* | `eq_mod_bone_seal_ring`(R28, 骨印戒) | **不新增，长期保留 R28 骨印戒价值** |
| `ring4` | 灵戒 4 | *无* | `eq_mod_bone_ruler_ring`(R28, 骨尺戒) | **不新增，长期保留 R28 骨尺戒价值** |
| `ring5`–`6` | 灵戒 5–6 | *无* | 自由词缀与 Ascension 戒指位 | **不新增**（留作多词缀配装与旧戒混搭自由度） |

> 结论：V12 关键装备最终总覆盖 **9 个槽位**（原有 4 槽 + 建议新增 5 件机制装备覆盖 `helmet`/`necklace`/`gloves`/`belt`/`ring`），保留 **10 个槽位**完全由 R28 旧饰品、R29 常规装及 Ascension T7–T9 承担，严格遵守 `D-B4-04 #1/#2`。

---

## 5. 道痕 150 上限与溢出转化设计

### 5.1 已冻结规则 vs 源码现状
- **`[已冻结规则]`（D-B4-03 #1/#2/#7）**：道痕只能永久增加（0–150），不可扣除/洗点；到达 150 后数值锁定在 150，新增道痕来源必须转换为有明确用途且非无限循环的材料/资源。
- **`[当前源码事实]`**：目前 `VOLUME12_DAO_TRACE_REWARD_SOURCES`（72 条）总和刚好是 **`150`**；因此只有在将来（或 Batch4-D）存在任何可令累计超过 150 的新增一次性来源（例如新增探索/挑战事件额外给予的少量一次性道痕奖励）时，溢出分流才会在运行时实际产生点数；若仍严格维持这 72 条总和 150 不变，则溢出转换逻辑作为防超限与未来扩展的工程护栏存在。

### 5.2 两种溢出资源方案评估与对比 `[本次新增设计建议]`

| 对比维度 | 方案 A（推荐）：限定非面板共鸣/锻造触媒「余痕精魄 (`mat_v12_dao_trace_residue`)」 | 方案 B：溢出自动转为普通 V12 基础矿材/铜钱（如 `mat_v12_core_black_gold`） |
|---|---|---|
| **兑换规则** | 每溢出 `1` 点道痕 = `1` 份 `mat_v12_dao_trace_residue`（随真实溢出事件一次性发放，写入独立幂等台账 `daoTraceOverflowRecorded`） | 每溢出 `1` 点道痕 = `N` 份通用矿材或大量铜钱 |
| **明确用途** | 专用于① Batch4-D 高阶关键装备的重铸/微调前置消耗（不提升装备上限）；② 换取有限配额的「清源稳神丹 / 净世莲心露」备药包或共鸣槽解锁仪式一次性消耗（非无限） | 与已有常规挖矿、打怪掉落直接混同 |
| **无限循环风险** | **极低（可控闭环）**：产出严格绑定**真实触发过的新增一次性 `sourceId`**，消耗为单向耗尽（丹药/一次性锻造/重铸），且**严格禁止任何道具反兑道痕** | **高污染风险**：普通材料已有无限采集和刷怪来源，溢出变成“可有可无的边角料”或加剧高阶成品材料通胀 |
| **实现复杂度** | 中等（仅需在 `recordV12DaoTraceSourceInternal` 增加当 `before + spec.amount > 150` 且 `overflowSourceIds` 未记录时发 1 次余痕并落账） | 低，但缺乏设计价值与仪式感 |
| **幂等与防重放** | 与 `daoTraceSourcesRecorded` 使用完全一致的来源白名单 + 独立去重凭证数组 `daoTraceOverflowSourcesRecorded`；重算 `cloneVolume12State` / `syncVolume12Progress` 仅从权威记录集合核对，绝不按当前时间重发 | 若不建独立台账易与普通掉落混淆，难以审计 |

> **`[本次新增设计建议]`**：采用 **方案 A（`mat_v12_dao_trace_residue`，余痕精魄）**，明确定义唯一单向流：`[超 150 的真实一次性道痕源] -> [余痕精魄] -> [有限次关键装备精铸 / 一次性仪式 / 定额净蚀备药]`，严禁任何材料返还 `daoTraceInsight`，且不允许 `syncVolume12Progress` 或读档重复发放溢出。

> **`[仍待决策事项]`**：当前静态 72 条总和恰好 150，D-A 实施前需确认：**是否在 Batch4-D 新增 10–15 点额外一次性道痕来源（例如 Batch4-C 新增的 `L1/L2/L3` 与新装备/新挑战首通），让全通 150 后真能产生余痕溢出？** 若禁止增加任何新道痕来源，则本阶段溢出系统仅作为安全护栏及未来扩展预留（D-A 测试需用可审计的测试/扩展注册项验证溢出流）。

---

## 6. 印刻共鸣槽位、解锁、切换与效果分类设计 `[本次新增设计建议]`

### 6.1 槽位架构、解锁门槛与构筑意义（非单纯数值阈值）

严格遵循 `D-B4-03 #3/#4/#5/#8/#9/#10`：印刻不消耗道痕，只读道痕与权威游戏成就；印刻仅调整**构筑机制**，绝不写入基础面板或越权放行。建议配置 **3 个异构专用槽位**，各自拥有互斥候选池：

| 槽位索引 / 键名 | 槽位定位与玩法取舍 | 解锁条件（双维门槛：道痕 + 实质进度） | 候选池规模 | 同时激活上限 |
|---|---|---|---:|---:|
| **`slot_explore`（行道巡域槽）** | **高原与古地府探索节奏 vs 采集收益取舍**：在探索耗时/环境适应与特殊产出间二选一，不存在全能唯一解 | `daoTraceInsight >= 30` **且** `authorityLevel >= P2`（踏足灰雾外围） | 3 枚可选印刻 | 1 枚 |
| **`slot_corruption`（澄源抗蚀槽）** | **侵蚀防护方式取舍**：高高压环境抑蚀 vs 清源稳神续航 vs 抗压折转（均受 `0.85` 硬上限隔离，绝不越顶） | `daoTraceInsight >= 70` **且** `authorityLevel >= P5` **且** L1 核心外围抑蚀已激活 (`coreProgression.layer1Completed`) | 3 枚可选印刻 | 1 枚 |
| **`slot_combat`（破源祭道槽）** | **高阶 Boss 与祭坛窗口战术取舍**：在十祖持久压制、祭道护盾破防、或 XII-24 破源窗口节拍间取舍 | `daoTraceInsight >= 103` **且** `authorityLevel >= P7` **且** 古地府归流与 L2 互证已闭环 (`coreProgression.layer2Completed && netherworldDarkLine.coreReturnVerified`) | 3 枚可选印刻 | 1 枚 |

*(总计 9 枚独立设计印刻分布于 3 个互斥槽位；任意时刻至多激活 **3 枚（每槽 1 枚）**，不存在一个印刻通吃全图，不存在同槽/跨槽重复叠加同类效果。)*

### 6.2 切换限制、成本与持久化规则
1. **切换成本**：**`0` 道痕 / `0` 材料消耗**（严格遵守 `D-B4-03 #1/#4`：“不允许消耗、扣除道痕”）。
2. **禁止切换场景（Fail-Closed）**：
   - `state.activity.type === 'combat'`（战斗期间严禁切换）；
   - `state.volume12?.altarFinalBattle?.active === true`（XII-24 终局祭坛战斗开启期间严禁切换）；
   - `Object.keys(state.exploration?.activeTimers ?? {}).length > 0`（任何探索/观摩计时进行中严禁切换，彻底杜绝“计时启动用A、临完成切B吃双头红利”）；
   - 处于离线结算 (`calculateAndApplyOfflineProgress`) 或全球只读锁定态（`checkGlobalSaveWriteAccess` 为 `false`）禁止切换；
   - 未启用 `perfect_zhetian` Mod 或未进入第十二卷禁止切换。
3. **存储结构与归一化规则（挂载于 `Volume12State.resonance`）**：
   ```ts
   export type V12ResonanceSlotId = 'slot_explore' | 'slot_corruption' | 'slot_combat';
   export interface Volume12ResonanceState {
     equipped: Partial<Record<V12ResonanceSlotId, string | null>>;
     lastSwitchedAt: number | null;
   }
   ```
   - `cloneVolume12State` 读档/导入/迁移时：严格核查每个槽键在白名单 `{ slot_explore, slot_corruption, slot_combat }` 内；核查印刻 ID 存在且其 `targetSlot === slotId`；**重算当前状态是否仍满足解锁条件**；跨槽强制去重（尽管池本互斥，双保险仍保唯一）；任何非法、越权或无效 ID 直接清洗置 `null`，绝不崩溃、绝不注入属性到 `v12ExploreStatBonuses` 或 `statsSystem` 基础面板。

### 6.3 九枚候选印刻详细审计表 `[本次新增设计建议]`

*(全部覆盖题目要求的 6 大分类：探索效率、侵蚀结算、Boss 战斗、关键战斗窗口、资源转化、特定区域/敌人定向机制)*

| 唯一 ID & 名称 | 归属槽位 | 解锁条件 | 作用范围 | 数值 / 机制效果 | 在线 / 离线 | 静态面板影响 | 去重与风险审计 |
|---|---|---|---|---|---|---|---|
| `insc_exp_veil_step` **影步溯源印** | `slot_explore` | `dao >= 30`, `P2` | 高原与古地府所有地图 | 提升 V12 计时观摩推进速率 `+15%`（在 `tickExplorationTimers` 乘 `1.15` 对 `dt`，仅影响耗时不改变完成前后任何前置校验；`FIX-01` 仍完整执行） | 完全一致（在线 `dt` 与离线 `durationSec` 同比例缩短） | **无** | 不与任何技能/装备加探索加速重复；绝不绕过前置与权能 |
| `insc_exp_abyss_miner` **玄渊析矿印** | `slot_explore` | `dao >= 45`, `P4`, `node_v12_m14_isolation_sampling` | V12 采集动作 (`gather_v12_*`) | 当使用 `mining/woodcutting/herbalism/hunting/fishing` 于 `xii_` 图采集时，以 `20%` 固定独立概率副产 `+1` L1 原初碎片或本图材料（不产 L2 样本与道痕） | 完全一致（基于既有 `gatheringSystem` 在/离线同公式） | **无** | 不与 `gatherSkill` `yieldBonusPct` 相加为无穷循环；严禁产出研究/Boss材料 |
| `insc_exp_nether_compass` **幽冥定盘印** | `slot_explore` | `dao >= 60`, `P5`, `flag_v12_netherworld_chain_complete` | `xii_h01`–`xii_h04`、`xii_m18`–`xii_m21` | 在古地府及高原核心区域战斗/探查时，获得相当于 `+10%` 针对**非 Boss/普通与精英怪**的先手机制破防（纳入 `η_mech`，仅限上述 8 图非首领） | 完全一致（在线与离线同查地图与 `η_mech`） | **无** | 不叠 `v11WeirdDmgBonus`；不作用于十祖、护法、镇魂帝等首领 |
| `insc_cor_amber_seal` **镇渊滤雾印** | `slot_corruption` | `dao >= 70`, `P5`, L1 完成 | 高原核心及以后全区 (`xii_m18`–`xii_m24`, `xii_h04`) | 改写区域环境乘法项 `envMult` 额外 `×0.82`（**与 L1 `0.75` 乘算后设物理底线 `>= 0.55`**）；**不增加 `resist` 数值，完全独立于 `0.85` 抗蚀硬上限** | 完全一致（统一作用于 `settleV12CorruptionExposure`） | **无** | **绝不触及 `V12_CORRUPTION_RESIST_CAP = 0.85`**；防止被动抗蚀浪费 |
| `insc_cor_elixir_echo` **清源回甘印** | `slot_corruption` | `dao >= 82`, `P5`, 曾炼制清源丹 | 主动消耗清源类丹药 & 在线恢复 | 服用 `pill_v12_clear_origin_elixir` / `pill_v12_pure_lotus_dew` 时额外清降 `8` 点侵蚀并附加 `12s` 环境侵蚀减半缓冲（限在线，不改离线硬顶 60 逻辑） | 在线丹药专精；离线保持 60 硬封顶不动 | **无** | 依赖真实库存丹药消耗，零无耗刷清源闭环；与功法无任何同项相加 |
| `insc_cor_adversity_ward` **厄境淬体印** | `slot_corruption` | `dao >= 90`, `P6`, `coreProgression.layer1Completed` | V12 高压污染状态 (`v12Corruption ∈ [35, 75]`) | 当侵蚀度在 `35–75` 危险区段时，将 `η_mech.defenseTakenMult` 压降 `0.06`（最低仍严格封顶 `>= 0.80`），鼓励控蚀博弈 | 完全一致（在线/离线同读 `v12Corruption` 与 `η_mech`） | **无** | 不写入静态面板；到达 `>=100` 在线腐化死线仍立即触发既有坏结局 |
| `insc_cmb_ancestor_counter` **镇祖定岳印** | `slot_combat` | `dao >= 103`, `P7`, `coreReturnVerified` | 十祖寂灭殿 (`v12_boss_ancestor_01..10`) | 对战十祖触发狂暴/多阶段反击或复生回复试探时，压低十祖阶段减伤/回血效率 `15%`（经 `η_mech` / 阶段引擎钩子，非通用面板暴击/破甲） | 仅限于合法十祖战斗（遵循十祖本身在线/离线规则） | **无** | 不改十祖 `v12BossCategory` 和四阶段定义；仅战术特化对十祖，打普通图零收益 |
| `insc_cmb_window_anchor` **刹那锚源印** | `slot_combat` | `dao >= 120`, `P8` | **仅限 `XII-24 原初终极祭坛`** (`altarFinalBattle`) | 在破源窗口 (`sourceBreakWindowSec > 0`) 开启期内，对骨灰本源节点伤害放大 `+18%` 且窗口关闭时的震荡反伤减免 `25%`；**绝不延长 35s/20s 秒数、绝不缩短重开冷却、绝不代打最后一击** | 仅在线（因 XII-24 终局本就严禁离线代战） | **无** | 严格保留 35s/20s、5s 反制与在线最后一击硬限制；非 XII-24 完全无效 |
| `insc_cmb_jidao_pierce` **断脉裂穹印** | `slot_combat` | `dao >= 103`, `P7`, `flag_v12_core_l3_severed_vein_mapped` | 护法安澜 / 镇殿仙帝 / 常规高难首领（非 XII-24） | 当敌方处于高护甲或护盾阶段时，在战斗伤害结算内叠加 `8%` 机制穿透效率（纳入 `η_mech.offenseMult`，受 `1.20` 硬封顶保护） | 完全一致（在线 `combatSystem` & 离线 `offlineSystem` 同走 `η_mech`） | **无** | 不改动 `statsSystem` 的 `armorPen`（避免叠道树 `blade_overflow_pen_to_dmg` 面板溢出公式） |

---

## 7. V12 关键装备规划与候选清单 `[本次新增设计建议]`

### 7.1 新增 5 件关键 V12 机制装备规划（补齐 19 槽核心机制短板，共达 12 件 V12 装备、覆盖 9 槽）

严守 `D-B4-04 #4/#5/#6/#7/#8`：严禁纯数值复制品；每件必须绑定明确机制方向，且**不授予任何研究进度、道痕、权能或破封效果**：

| 建议 ID & 名称 | 槽位 / Tier | 获取来源（生产/探索/Boss协同） | 机制分类 | 核心效果设计与边界说明 |
|---|---|---|---|---|
| `eq_v12_t2_abyss_gaze_crown` **V12-T2·深渊洞微冠** | `helmet` / T2 (`reqRealm: 29`, `P5` 配方) | 炼器 Lv.97 配方（`mat_v12_core_black_gold` + `mat_v12_grey_fog_wood`） | **探索型 + 轻共鸣协同** | 适度提供 T2 头冠防血（不碾压 R29/T9）；**专属机制**：装备时若激活 `slot_explore` 任意印刻，V12 探索计时速度再微增 `+8%`（封顶联动）；不赋予额外掉率、不加道痕 |
| `eq_v12_t2_nether_account_ring` **V12-T2·幽冥归流戒** | `ring`（自动适配空戒槽，定位补位 `ring2/5/6`） / T2 (`P6` 解锁) | **古地府暗线专属**：H04 归流后解锁专属打造配方（耗 `mat_v12_soul_sand` + `mat_v12_burial_iron` + 一次性图纸旗标 `flag_v12_netherworld_returned_to_core`） | **探索型 + 古地府/抗蚀** | 保留 `ring1`(V11 无始) 与 `ring3/4`(R28 骨印/骨尺) 位置；在 `xii_h01`–`h04` 及 `xii_m20`–`m21` 获得 `+10%` 机制抗压（并入 `η_mech` 承伤因子）及轻微清源减缓（`envMult ×0.92`） |
| `eq_v12_t2_samsara_purify_belt` **V12-T2·净世束心带** | `belt` / T2 (`reqRealm: 29`, `P4` 配方) | 炼器 Lv.96 配方（`mat_v12_grey_fog_wood` + `herb_v12_soul_calming_grass`） | **抗蚀型** | 主攻侵蚀适应：提高清源丹药单次回复稳定度 + `envMult ×0.90`（走环境乘区，绝不突破 `0.85` 抗蚀硬上限）；穿戴下在线/离线使用统一环境减免倍率 |
| `eq_v12_t3_primal_shatter_gauntlets` **V12-T3·震源裂岳腕** | `gloves` / T3 (`reqRealm: 29`, `P7` 配方 / Boss) | 炼器 Lv.99 配方（`mat_v12_core_black_gold` + `mat_v12_fiend_bone_shard` + `mat_v12_dao_trace_residue` 精铸可选前置） | **战斗型 + 共鸣协同** | 专注高难 Boss 对局：**机制词条**：若装备在手且激活 `slot_combat` 印刻，`combatSystem`/`offlineSystem` 对多阶段首领护盾期伤害机制放大 `+6%`（纳入 `η_mech` 且严格遵守 `[0.55, 1.20]` 硬封顶） |
| `eq_v12_t3_celestial_origin_pendant` **V12-T3·源初共鸣珏** | `necklace` / T3 (`reqRealm: 29`, `P8` 配方 / 护法首杀图纸) | 炼器 Lv.99（耗 `mat_v12_core_black_gold` + `mat_v12_star_vein_gold` + `mat_v12_dao_trace_residue`） | **共鸣型 + 终局窗口合规适配** | 衔接共鸣体系：**在已解锁全部 3 个共鸣槽且至少装备 2 枚不重复印刻时**，赋予 `M_sys` 外部正交之战斗稳固项（`η_mech.defenseTakenMult -0.04`，不修改 `M_sys <= 1.62`）；在 XII-24 中允许保留一次撤出后的稳态恢复（不改 35s/20s、不自动破节点/触发最后一击） |

*(可选补充评估：为解决此前 `eq_v12_t1_grey_mist_armor` 仅掉率 8%/25% 无打造兜底的问题，可在 D-C 附带评估是否补充其 `P3` 保底制造配方，但不新增冗余顶阶甲。)*

---

## 8. 装备数值模型与 R28 旧装备兼容分析

### 8.1 面板公式与乘区归属 `[已冻结规则]` + `[当前源码事实]`
1. **静态面板公式（不可变更）**：
   $$\text{finalPanel} = \text{round}\big(\text{basePanel} \times M_{\text{panel}}\big) + \Delta_{\text{V11\_fixed}} + \Delta_{\text{V12\_explore}}$$
   $$M_{\text{panel}} = \min\!\big(6075.0,\; M_{\text{realm}} \times M_{\text{gear}} \times M_{\text{sys}}\big)$$
   其中 $M_{\text{realm}} \le 300$、$M_{\text{gear}} \le 12.5$、$M_{\text{sys}} \le 1.62$。
2. **新机制归属严格分类 `[本次新增设计建议]`**：
   - **静态面板属性 (`basePanel`)**：仅限新增 5 件装备自身的标准同 Tier 基础数值（如 T2 约同级披风/战甲量级、T3 严格按武器副攻 `<= 25%` 约束）；**印刻共鸣 100% 不写 `basePanel` 和 `M_gear`/`M_sys`**。
   - **独立战斗机制系数 (`η_mech`)**：`insc_exp_nether_compass`、`insc_cor_adversity_ward`、`insc_cmb_jidao_pierce`、`eq_v12_t2_nether_account_ring`、`eq_v12_t3_primal_shatter_gauntlets`、`eq_v12_t3_celestial_origin_pendant` 全部经 `evaluateV12CombatMechFactor` 统一计算并受 **`offenseMult ∈ [0.55, 1.20]` 与 `defenseTakenMult ∈ [0.80, 1.15]`** 硬封顶截断！
   - **环境机制**：`insc_cor_amber_seal`、`eq_v12_t2_samsara_purify_belt` 等只作用于 `settleV12CorruptionExposure` 的 `envMult`（设下限 `>= 0.50`）与探索耗时倍率，不修改 `0.85` 抗蚀硬上限。

### 8.2 当前及设计后 `M_gear` 实测模拟矩阵 `[当前源码事实]` + `[数值推导]`

基于第 1.2 节直接调用生产函数 `evaluateV12GearMultiplier` 的实测结果与推演：

| 装备搭配情景 | 成熟度 (`enhanceLevel`, `affixes`) | `contributingSlots` | `balancedRoleBonus` | 实测 / 推算 `M_gear` | 合规判定 (`<=12.5`) |
|---|---|---:|---:|---:|---|
| 仅 R28/R29 过渡满装（无任何 V12） | `(0, 0)` | 9 | 1.50 | **`3.0119x`**（实测） | 合规（稳健前中期底座） |
| 现有 4 件 V12 (`3×T3 + 1×T2`) | `(0, 0)` | 4 | 1.50 | **`4.7977x`**（实测） | 合规（但受 `enh=0` 仅 0.35x 拖累较低） |
| 现有 4 件 V12 + 5 件 R28/29 过渡 | `(0, 0)` | 9 | 1.50 | **`5.0821x`**（实测） | 合规（旧装补了 `+0.284x` 过渡贡献） |
| 现有 4 件 V12 + 5 件 R28/29 过渡 | `(15, 4)` | 9 | 1.50 | **`12.5000x`**（实测触顶） | 合规（完美触达 `M_GEAR_MAX`） |
| **规划后 9 件 V12（含 3 T3新增 + 2 T2新增 + 现4件）+ 旧装** | `(0, 0)` | 12 | 1.50 | 约 **`7.25x`**（推算） | **合规**（改善无强化入口下的中后期断档，留足词缀/成长余量） |
| **规划后全 9 件 V12 + 10 槽 R28/R29 旧装** | `(20, 4)` | 19 | 1.50 | Raw ≈ `20.8 ->`**`12.5000x`**（封顶） | **合规**（由 `Math.min(12.5, raw)` 硬性锁定，绝对不可突破 `6075x`） |

### 8.3 R28 旧饰品与 Ascension 装备的价值保留证明 `[当前源码事实]`
1. **`eq_v11_beginningless_ring`（`ring1`, R28）**：在进入 V12 时锚定了 `v11FixedDelta`，且不设计专用 V12 `ring1` 独占装，玩家在前中期与后续均可安稳将此环留存于 `ring1` 或余戒位获取稳定 `0.25` 权能评分及原生暴击闪避词条。
2. **`eq_mod_bone_seal_ring`（`ring3`, R28）与 `eq_mod_bone_ruler_ring`（`ring4`, R28）**：分别提供珍贵的暴击（14%）与极高额的双穿透词缀（`armorPen: 0.22, elementPen: 0.24`），在未计划推出 V12 多孔戒指全覆盖（仅增 1 枚非独占古地府特化戒）的规划下，R28 两枚骨戒在双穿与高阶词缀配置中长期无可替代。
3. **`eq_asc_t7..t9_*`（十余处剩余部位）与 `eq_beyond_origin_talisman` / `eq_jidao_origin_armor`**：在 `helmet/gloves/belt` 前中期及未替换的 `shoulder/bottom/earring/eyewear/medal` 等 **10 处槽位**中，持续通过 Step 1 累加百分比副属性、词缀和 `0.25` 基础权重，确保玩家不强迫“全身一夜清零换 V12”。

---

## 9. 跨系统联动矩阵 `[本次新增设计建议]`

| 现有系统 | 装备与印刻真实玩法联动方案（非纯 UI 展示） | 防越权 / 防无限闭环底线 |
|---|---|---|
| **高原探索** | `eq_v12_t2_abyss_gaze_crown` + `insc_exp_veil_step` 联合缩短观测耗时；`insc_exp_nether_compass` 优化核心高频杂兵与精英清怪效率 | 仅缩时或清杂；**零修改** `isNodePrereqMet`、`checkV12OperationAuthority` 与 `FIX-01` Boss 前置检查 |
| **古地府暗线** | 完成后解锁 `eq_v12_t2_nether_account_ring` 专属打造资格与 `insc_exp_nether_compass`；戒/印反过来助力高阶深渊图容错与推进 | **绝不**凭装备/印刻跳过 `H01`–`H04`、解谜、镇魂帝击败与 `node_v12_h04_netherworld_core_conduit` 归流 |
| **三项原初研究** | 研究进度仍**仅通过**权威自然源及 `v12ResearchTransactions` 耗材账本推进；装备/印刻读取特定研究解锁状态作为协同门槛 | 印刻与装备**0%**直接写入 `consciousnessPct` / `primordialPct` / `revivalPct` |
| **侵蚀系统** | `insc_cor_amber_seal`、`eq_v12_t2_samsara_purify_belt` 通过降低地图环境倍率 `envMult` 及提升清源丹收益提供实质战术缓解 | 严格保持 `V12_CORRUPTION_RESIST_CAP = 0.85` 与离线 cap `60` 不变；在线满 100 仍封坏结局 |
| **十祖 Boss** | `insc_cmb_ancestor_counter` 削减十祖阶段反制/复生收益；`eq_v12_t3_primal_shatter_gauntlets` 针对多阶段破盾；可按十祖打法切换构筑 | 保留十祖 `v12_ancestor` 分类、四阶段血线、击败凭证与 `v12AncestorVictoryEvents` 原规则 |
| **XII-24 祭坛** | `insc_cmb_window_anchor` 优化 35s/20s 破源窗口内输出效率与窗口关闭反伤容错；`eq_v12_t3_celestial_origin_pendant` 提升战备容错 | 严格不延长窗口时长、不缩重开冷却、**不自动触发最后一击、不绕过 11 项准入条件** |
| **道树 (`DaoTree`)** | 印刻仅走独立 `η_mech` 与环境/探索机制层，不写入 `atkPct`/`armorPenFlat`/`executeDmgFlat` 等与道树 Keystone 重叠属性 | **彻底隔离**，绝不触发 `blade_overflow_pen_to_dmg` 等道树转化漏洞 |
| **功法** | 主动抗蚀三功法仍独享 `activeResistance (0.75)` 与被动属性；抗蚀装备/印刻改走 `envMult` 环境乘区及丹药增幅 | 零重复叠加被动/主动抗蚀百分比，防止触顶 `0.85` 后的属性溢出失效 |
| **旧装备 / R28** | V12 只扩充至 9 个槽位（增 5 关键装），留足 `ring1/3/4/5/6`、`shoulder`、`bottom` 等 10 槽给 V11 无始之环、R28 骨戒及 T7–T9 | 保留过渡平滑性，R28 旧饰品词缀与基础权重在全流程保持可用 |
| **锻造与采集** | 新增装备接入 `mat_v12_core_black_gold` 等既有 7 项 `gather_v12_*` 材料，精铸引入溢出 `mat_v12_dao_trace_residue`；`insc_exp_abyss_miner` 仅增 L1 碎片与普通矿产出 | 受 `checkV12RecipeAuthority` / `checkV12GatheringAccess` 权能保护；严禁分解循环产道痕或 L2 样本 |

---

## 10. 存档、在线离线、Mod 隔离与安全审计 `[当前源码事实]` + `[本次新增设计建议]`

逐项对应需求第七节全部 10 条核查项：

| 审查项 | 设计方案与安全边界 | 现有源码锚点 |
|---|---|---|
| **1. 道痕累计幂等** | 保持 `daoTraceSourcesRecorded` + `verifyV12TriggerEvidence` + `resolveVerifiedV12AuthorityEvidence` 只读重构验证 | `volume12System.ts` L7170, L829 |
| **2. 150 溢出资源幂等** | 新增 `daoTraceOverflowSourcesRecorded: string[]`（或结构体数组含 `settledVia`/`recordedAt`）；仅在对应 `sourceId` 首次通过验证且超 150 瞬间计入 1 次余痕，**禁止任何重同步或读档回补重复产出** | `volume12System.ts` L7230 改造靶点 |
| **3. 印刻配置持久化** | 挂于 `volume12.resonance`（由 `cloneVolume12State` -> JSON -> WDCS1 -> 6 槽全链路同步备份） | `types.ts`, `volume12System.ts` L3434 |
| **4. 非法印刻 ID 归一化** | `cloneVolume12State` 强校验所有印刻 ID 在静态注册表且匹配目标槽、且仍满足当下解锁状态；不匹配则安全回退 `null` | `volume12System.ts` L3434, `modSaveMigration.ts` L438 |
| **5. 跨槽重复装入防堵** | 数据层与切换 API `setV12ResonanceSlot(state, slotId, inscriptionId)` 均强制校验 `spec.slot === slotId` 且全局查重并自动互斥清理 | 新增校验函数（`volume12System`） |
| **6. 装备/印刻切换污染防堵** | 印刻绝不写 `state.volume12.v12ExploreStatBonuses` 或固定快照；每次切换即刻使下一次 `computeDerivedStats` / `evaluateV12CombatMechFactor` 实时无缓存重算；切出时原效果自动消失 | `statsSystem.ts` L1100 |
| **7. 在线与离线同效** | 探索计时器、采集产出、`settleV12CorruptionExposure` 与 `evaluateV12CombatMechFactor` 均被 `offlineSystem.ts` 与在线 `engine.ts`/`combatSystem.ts` 同源调用（仅在线专有如 XII-24 窗口印刻、主动吃药印刻在离线屏蔽，并保持离线侵蚀 60 封顶） | `offlineSystem.ts` L547, L1213; `combatSystem.ts` L834 |
| **8. 禁止离线完成最后一击** | 装备与印刻均不可触发祭坛节点击破或终局结算；`bossPhaseEngine.ts:257` & `combatSystem.ts` 保留 `isV12OnlineOnlyEndgameTarget` 离线硬拦截 | `bossPhaseEngine.ts` L257 |
| **9. Mod 关闭/重开行为** | **装备**：`statsSystem.ts:471` 跳过非启用 Mod 装备且 UI 隐藏；**印刻与溢出**：随 `volume12` 在 `toggleModPack(..., false)` 时移入 `modSaves.perfect_zhetian` 并于主存档删除 `state.volume12`，恢复时经 `migrateModSaveBucket -> cloneVolume12State` 无损复原 | `characterAppearanceSystem.ts` L308; `modSaveMigration.ts` L490 |
| **10. WDCS1 与六槽兼容** | Schema 9 缺省字段自动通过 `createDefault` 安全补齐，旧存档不报错、不丢失、不篡改已解锁节点和锁定态；全局只读锁定（坏结局/真结局锁定）下严禁修改印刻或溢出状态（复用 `checkGlobalSaveWriteAccess`） | `saveSystem.ts`, `volume12System.ts` L3203 |

---

## 11. 方案风险、冲突发现与未决决策事项 `[仍待决策事项]`

本轮深挖真实源码，识别出 **3 项关键事实冲突 / 设计摩擦**，均须在进入 Batch4-D 实施前明确决策（不自行修改规则）：

1. **【关键源码发现】全球缺乏 `enhanceLevel` 升级系统导致 `M_gear` 长期被 `enhMaturity = 0.35` 压制**：
   - `[当前源码事实]`：源码全库仅有读取 `eq.enhanceLevel`（`0..20`）的加成算式，**没有提供任何装备强化 UI 或 API**（生成件恒为 `enhanceLevel = 0`）。结果是在满穿当前 4 件 V12-T3 + 5 件 R28/29 且无词缀时，`M_gear` 仅能达到 **`5.0821x`**（甚至无法达到 `12.5x` 上限的一半）。
   - `[仍待决策事项 ①]`：在 `D-C` 引入 5 件新关键装备之后，正常零强化态可平滑到达 ~`7.25x`（满 4 词缀约 ~`8.8x`）。**是否需要（A）维持现状不加装备强化功能，在 Batch4-D 允许通过词缀和新增高阶关键装备把自然 `M_gear` 提升到 `9–12.5x` 区间；还是（B）由后续单独专项补充轻量强化/精炼（如消耗溢出余痕或基础材料）使成熟流派能稳定贴近 `12.5x`？**（建议：在正式 Batch4-D 内明确 `enhanceLevel` 默认不变前提下的权重系数，或限定轻精炼仅开放给 V12 关键装备，避免破坏现有 R00–R29 平衡基准）。
2. **【结构性数值确认】现存 72 条静态道痕来源总量恰好等于 `150`**：
   - `[当前源码事实]`：`VOLUME12_DAO_TRACE_REWARD_SOURCES` 合计精确为 `150`。若完全不新增任何一次性道痕来源，则正常满清正好 `150`，永远不会产生 `> 150` 的溢出余痕（即“余痕精魄”只是一层未激活的防御外壳）。
   - `[仍待决策事项 ②]`：**Batch4-D 是否允许补充少量（如 8–12 点）新一次性来源（例如给 Batch4-C 新增的无道痕探查节点或新十祖/核心深层精研里程碑配 1–2 点一次性道痕），使全程玩家必定能自然体验到“150 封顶 -> 溢出转化余痕精魄”的闭环？** 若禁止加新来源，则请确认 `D-A` 仅作防超限护栏与溢出接口验证。
3. **【机制覆盖确认】抗蚀硬顶 `0.85` 下的“纯数值抗蚀无效化”**：
   - `[当前源码事实]`：`passive(0.70) + active(0.75)` 已远超 `0.85` 封顶，因此任何只增加 `passive` 或 `active` 抗蚀率的装备/印刻在高阶都等同废词条。
   - `[仍待决策事项 ③]`：请最终拍板确认本设计建议——**所有抗蚀类装备与印刻均改写环境乘区 `envMult`（设下限 `>= 0.50`）或丹药净化倍率，而不改动 `V12_CORRUPTION_RESIST_CAP = 0.85`**；并确认建议槽位上限 **3 槽（探索/侵蚀/战斗各一）是否足够**，抑或希望拆为 4 槽。

---

## 12. 推荐实施批次与依赖规划 `[本次新增设计建议]`

建议按 **5 个解耦递增批次（D-A 至 D-E）** 分步落地（每批保持可单独验证、可回滚）：

1. **D-A｜道痕 150 封顶与溢出账本（前置基础）**
   - 内容：`Volume12State` 扩展 `daoTraceOverflowSourcesRecorded`、新增溢出物资 `mat_v12_dao_trace_residue`、升级 `recordV12DaoTraceSourceInternal` 与 `cloneVolume12State` 校验。
   - 测试边界：严格隔离无限循环，验证在线/离线与重复同步零重发。
   - 依赖：需先确认 `[仍待决策事项 ②]`。
2. **D-B｜印刻共鸣数据结构、3 槽位配置与安全切换规则**
   - 内容：`Volume12ResonanceState`、9 枚印刻定义与互斥验证、切槽权限/战斗与计时锁校验、Mod OFF/ON 与只读存档清洗。
   - 依赖：D-A（确认道痕读取与可选余痕用途）。
3. **D-C｜5 件 V12 关键装备与制造/掉落闭环**
   - 内容：新增 `eq_v12_t2_abyss_gaze_crown`、`eq_v12_t2_nether_account_ring`、`eq_v12_t2_samsara_purify_belt`、`eq_v12_t3_primal_shatter_gauntlets`、`eq_v12_t3_celestial_origin_pendant` 及对应受权能锁定的 `VOLUME12_RECIPES`（及 H04 归流解锁前提）；确认 `M_gear <= 12.5` 回归与 R28 保留值。
   - 依赖：Batch4-C 既有探索/H04 实证与 D-A。
4. **D-D｜装备、印刻与探索/侵蚀/战斗 (`η_mech`) 运行时联动**
   - 内容：按白名单将 9 印刻与 5 装备的非面板效果精准接入 `explorationSystem` 计时与采集、`settleV12CorruptionExposure`、`v12ScalingSystem.evaluateV12CombatMechFactor` 与祭坛安全辅助，严格守住 `η_mech` 与 `0.85` 抗蚀硬界。
   - 依赖：D-B、D-C。
5. **D-E｜UI 接入、在线/离线双通路、WDCS1 存档与全局回归**
   - 内容：在 `Volume12View.tsx` 接入共鸣槽面板与余痕计数器、在 `EquipmentInventoryView.tsx` / `SkillsCraftingView.tsx` 完善机制标签；跑通 D-01..D-10 与 `npm test` 零新增失败终验。
   - 依赖：D-A ~ D-D 全部完结。

---

## 13. 后续 Batch4-D 测试计划 `[本次新增设计建议]`

建议制定专属验收矩阵（`D-01` ~ `D-10`），确保真运行时路径覆盖：
- **D-01**：道痕 0–150 累计与不可逆规则（严禁扣除/重置）、溢出 `mat_v12_dao_trace_residue` 仅发一次与零逆向转换闭环。
- **D-02**：3 槽位解锁双门槛校验、非战斗/非计时/非祭坛期切换许可与违规切换拒绝。
- **D-03**：9 印刻防跨槽装入、非法 ID/未解锁强改存档回退 `null`、`M_panel <= 6075x` 静态隔离。
- **D-04**：5 件关键装备制造权能门禁、`M_gear <= 12.5` 全配装压测、`ring1/3/4` 等 10 处旧槽过渡保留实测。
- **D-05**：抗蚀装备/印刻与 `envMult` 协同测试，证明不突破 `V12_CORRUPTION_RESIST_CAP = 0.85` 且不产生浪费。
- **D-06**：`η_mech` 机制联动与边界测试，严守 `[0.55, 1.20]` / `[0.80, 1.15]`、不污染 `computeDerivedStats` 与道树不叠乘。
- **D-07**：在线 (`advanceGame` / `combatSystem`) 与离线 (`calculateAndApplyOfflineProgress`) 一致性及 XII-24 禁止离线最后一击测试。
- **D-08**：Mod 关闭 (`toggleModPack false`) 与重开还原、WDCS1 加密、6 槽隔离及 Schema 9 旧存档加载。
- **D-09**：UI 渲染（`Volume12View` / `EquipmentInventoryView` / `SkillsCraftingView`）无越权直写与终局锁定全禁对齐。
- **D-10**：XII-24 终局 11 条件、35s/20s 窗口、十祖 `v12_ancestor` 分类、P8–P10、三种结局及铜棺主挑战前置零变更守恒测试。

---

## 14. 不应实施或应继续封存的事项 `[已冻结规则]`

以下项目在 `Batch4-D` 设计与未来实施期间均**继续封存，严禁触碰**：
1. **R00–R29 基础境界底座与 13 阶内部境界**：维持 `REALMS.length === 30` 与既定倍率台阶，不重设阶段。
2. **核心数值天花板**：维持 `M_realm <= 300`、`M_gear <= 12.5`、`M_sys <= 1.62`、`M_panel <= 6075.0x` 及 `v11BaselineSnapshot` 单次固定锚定。
3. **权能状态机与原初研究位置**：不改动 P0–P10 跃迁条件与研究百分比成长的独立性；严禁以印刻或装备替代研究或自动授予权限。
4. **侵蚀物理边界与现有道痕原表**：保持 `V12_CORRUPTION_RESIST_CAP = 0.85`、离线 cap `60`、在线 `100` 坏结局死线；不削减/篡改既有的 72 条 `VOLUME12_DAO_TRACE_REWARD_SOURCES`。
5. **终局祭坛、十祖与结局隔离**：严禁调整十祖 `v12BossCategory` 与四阶段、XII-24 11 条件、35s/20s 窗口与冷却重开、离线禁止最后一击、`aboveHeavensSealed` / `ultimateCoreDeepSealed` / `playerReplacesShiHaoFinalBattle: false`、三种结局与三世铜棺之主挑战前置。
