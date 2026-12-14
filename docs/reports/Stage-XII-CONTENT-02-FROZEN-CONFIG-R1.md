# Stage XII-CONTENT-02-FROZEN-CONFIG-R1｜三条主通道最终候选冻结配置规格书（完整自包含版）

> **定位**：整合 `DESIGN-02`、`BALANCE-01` 与 `BALANCE-01-R1` 全部已批准参数与勘误的**单一自包含候选配置规格**，供 GPT 最终冻结后交由 Codex 在 `IMPL-0 / A / B / C` 批次直接实施，无需拼接多份文档。
> **基线**：正式源码 `test/xii-content-01-verify-01` @ `d75c18c37bfea6ca071676e7a2ace07f96566efb`；零业务源码、测试源码及正式配置改动。

---

## 1. 全局红线与 GPT 结构裁决冻结清单

1. **硬红线不变**：`REALMS.length === 30`、R29 内部十三阶、Schema 9 与六槽位、`WDCS1`、`24 主线 + 4 古地府` 地图数、`P0–P10` 权限机、`72` 条道痕（总额 `150`）、三研究 `100%` 上限、抗蚀上限 `0.85`、`M_gear <= 12.5`、`M_panel <= 6075`、既有环境乘区封底、古地府可选支线、`C01–C11` 真结局与坏结局只读锁、既有怪物基础三围均零改动。
2. **机关与道痕裁决**：完整保留既有 `puz_v12_soul_counterflow_array`、`puz_v12_four_poles_chains`、`dao_puz_m03`、`dao_puz_m09`；新增 `puz_v12_m02_jiuqu_return_array`（3 阶）、`puz_v12_m05_three_coffin_seal`（3 阶）、`puz_v12_m08_four_poles_coord_array`（4 阶），前三篇共 **5 套机关、12 个解谜阶段**；新增内容零道痕、零研究%。
3. **补充冻结规则 D01–D04**：
   - **D01**：葬坑守棺仙帝首次降至 `1%` 锁血后，在 `1%` 基础上**增加** `35% × reviveMult` 最大生命（完成机关+枢纽后增加 `18.2%`），`invulnerableSec = 0`，高额溢出伤害绝不跳过复苏或提前发奖。
   - **D02**：`state.volume12.xiiRelics` 为 9 件遗物唯一权威账本，零背包格位占用、不可售弃、严禁双份奖励。
   - **D03**：所有新增公共字段均设为可选，未配置时 100% 向后兼容，零影响前十一卷。
   - **D04**：V11 收藏成就漏发仅登记工程锚点，不在本轮修复。

---

## 2. 公共引擎最小扩展接口规格（`IMPL-0`）

| 文件 | 类型 / 函数 | 新增可选字段 / 签名 | 默认值与行为 |
| --- | --- | --- | --- |
| `src/game/types.ts` | `BossPhaseDefinition` | `playerOutputDebuff?: { cycleSec: number; durationSec: number; baseDropRatio: number; activeWhileShieldOnly?: boolean; startImmediately?: boolean; label: string }` | 未配置时 `outputMult = 1.0` |
| `src/game/types.ts` | `BossPhaseDefinition` | `periodicHeal?: { cycleSec: number; hpRatio: number; label: string }` | 未配置时不回血；经过完整 `cycleSec` 后首次触发 |
| `src/game/types.ts` | `BossPhaseRuntimeState` | `mechElapsedSec?: number; periodicHealTimerSec?: number` | 默认 `0`；退战/切图/战败清零 |
| `src/game/types.ts` | `ExplorationNodeDefinition` | `repeatRewards?: ExplorationReward; cooldownSec?: number` | 未配置时走既有逻辑 |
| `src/game/types.ts` | `ExplorationState` | `repeatableCooldowns?: Record<string, number>` | 默认 `{}`；完成发奖时刻写入 `now + cooldownSec * 1000` |
| `src/game/types.ts` | `PuzzleStageDefinition` | `stageFlag?: string; wrongFeedback?: string` | 未配置时走既有逻辑 |
| `src/game/types.ts` | `Volume12State` | `xiiRelics?: Record<string, { itemId: string; code: string; channel: 'soul_river' \| 'emperor_tomb' \| 'four_poles'; acquiredAt: number; sourceId: string }>` | 默认 `{}`（唯一权威，D02） |
| `src/game/types.ts` | `Volume12State` | `xiiCollectionAchievements?: Record<string, { unlockedAt: number; rewarded: boolean }>` | 默认 `{}`（原子发奖，幂等防复领） |
| `src/game/systems/volume12System.ts` | `evaluateV12ChannelBossAttenuation` | `(state: GameState, monster: MonsterDefinition) => { shieldMult: number; debuffMult: number; reviveMult: number; periodicHealMult: number; dmgReductionMult: number; debuffDurationMult: number }` | 非三守关仙帝恒返全 `1.0` |

---

## 3. 三个守关仙帝完整候选冻结参数

### 3.1 魂河守御仙帝（`v12_boss_soul_river_emperor`，`v12MechanismTag: 'v12_mech_soul_river_convergence'`）
- **基础属性（保持原值）**：Lv315，`HP 6.0e24 / ATK 2.5e23 / DEF 1.5e23 / Spd 1.15 / ignoreDef 0.50 / critDmgRed 0.55`。
- **周期窗口口径**：`startImmediately = true`（`t = 0` 开启首窗），跨 P1→P2 保持 `mechElapsedSec` 连续不重置；P2 护盾破除后或进入 P3 后侵袭解除。

| 参数键 | 单位 | 推荐冻结值 | 允许范围 | 公式与说明 |
| --- | :-: | :-: | :-: | --- |
| `p1.hpThresholdPct` | 比例 | `1.00` | 固定 `1.00` | 开战进入【魂河侵袭】 |
| `p1/p2.playerOutputDebuff` | 秒/比例 | `cycle=10.0, dur=5.0, drop=0.24` | `10~14 / 4~6 / 0.18~0.28` | `outputMult = 1 - 0.24 * debuffMult`；P2 设 `activeWhileShieldOnly: true` |
| `p2.hpThresholdPct` | 比例 | `0.60` | `0.55 ~ 0.65` | `lockHpAtThreshold: true` 进入【万魂护体】 |
| `p2.shieldHpRatio` | 比例 | `0.40` | `0.30 ~ 0.45` | `shieldHp = round(6.0e24 * 0.40 * shieldMult)` |
| `p2.atkMult` | 倍率 | `1.10` | `1.05 ~ 1.12` | — |
| `p3.hpThresholdPct` / `atkMult` | 比例/倍率 | `0.25` / `1.22` | `0.20~0.30` / `1.18~1.26` | 破盾后进入【逆流反噬】，`dmgReductionBonus = 0` |

### 3.2 葬坑守棺仙帝（`v12_boss_tomb_coffin_emperor`，`v12MechanismTag: 'v12_mech_tomb_coffin_revival'`）
- **基础属性（保持原值）**：Lv320，`HP 1.3e25 / ATK 4.4e23 / DEF 2.6e23 / Spd 1.18 / ignoreDef 0.52 / critDmgRed 0.56`。
- **周期回血与单次复苏口径**：周期回血经完整 `10.0s` 后首次触发（`t = 10s, 20s...`），进 P2 即止；首次触底 `1%` 锁血后**增加** `maxHp * min(0.35, 0.35 * reviveMult)`（S0 增加 `35%` 至 `36%`，S2 增加 `18.2%` 至 `19.2%`），限 1 次、`invulnerableSec = 0`。

| 参数键 | 单位 | 推荐冻结值 | 允许范围 | 公式与说明 |
| --- | :-: | :-: | :-: | --- |
| `p1.hpThresholdPct` | 比例 | `1.00` | 固定 `1.00` | 开战进入【葬灭帝躯】 |
| `p1.dmgReductionBonus` | 比例 | `0.24` | `0.18 ~ 0.28` | `effDmg = raw * (1 - 0.24 * dmgReductionMult)` |
| `p1.periodicHeal` | 秒/比例 | `cycle=10.0, hpRatio=0.025` | `8~12 / 0.015~0.030` | `heal = round(1.3e25 * 0.025 * periodicHealMult)` |
| `p2.hpThresholdPct` | 比例 | `0.01` | 固定 `0.01` | 首次触底 `1%` 锁血（D01 高伤不可跳过、不提前发奖） |
| `p2.onEnterHealRatio` | 比例 | `0.35` | `0.25 ~ 0.35` | 贴合 `bossPhaseEngine.ts:190` `0.35` 上限；`invulnerableSec = 0` |
| `p2.atkMult` | 倍率 | `1.14` | `1.08 ~ 1.18` | 复苏期正常受伤，零污染 `tenAncestors` |
| `p3.hpThresholdPct` / `atkMult` | 比例/倍率 | `0.15` / `1.20` | `0.10~0.20` / `1.15~1.24` | 复苏后二次降至 `15%` 进【回生断绝】，`HP = 0` 唯一发奖 |

### 3.3 四极镇狱仙帝（`v12_boss_four_poles_emperor`，`v12MechanismTag: 'v12_mech_four_poles_suppression'`）
- **基础属性（保持原值）**：Lv325，`HP 2.8e25 / ATK 7.8e23 / DEF 4.5e23 / Spd 1.22 / ignoreDef 0.54 / critDmgRed 0.57`（保持原生 `targetOrder = 2`）。
- **周期窗口口径**：`startImmediately = true`（`t = 0` 首窗），跨阶段连续计时，P3 降幅减半，零永久静态属性乘区。

| 参数键 | 单位 | 推荐冻结值 | 允许范围 | 公式与说明 |
| --- | :-: | :-: | :-: | --- |
| `p1/p2.playerOutputDebuff` | 秒/比例 | `cycle=12.0, dur=6.0, drop=0.24` | `10~16 / 4~7 / 0.18~0.28` | `effDur = max(3.0, 6.0 * debuffDurationMult)` |
| `p2.hpThresholdPct` | 比例 | `0.65` | `0.60 ~ 0.70` | 锁血进【天柱护界】 |
| `p2.dmgReductionBonus` | 比例 | `0.38` | `0.28 ~ 0.42` | `effDmg = raw * (1 - 0.38 * dmgReductionMult)` |
| `p2.shieldHpRatio` / `atkMult` | 比例/倍率 | `0.16` / `1.12` | `0.12~0.20` / `1.08~1.16` | 薄层护盾 `4.48e24` |
| `p3.hpThresholdPct` / `atkMult` | 比例/倍率 | `0.25` / `1.24` | `0.20~0.30` / `1.18~1.28` | 进【法则崩解】：`dmgReductionBonus = 0`，镇压 `drop = 0.12` |

---

## 4. 机制削弱旗标映射与叠加封底（`evaluateV12ChannelBossAttenuation`）

| Boss ID | 旗标 ID | 来源 | 修正项与系数（允许范围） | 乘算封底 |
| --- | --- | :-: | --- | :-: |
| `v12_boss_soul_river_emperor` | `flag_v12_puz_m02_jiuqu_cleared` | 主线机关 | `shieldMult ×0.70 (0.60~0.80)`, `debuffMult ×0.55 (0.45~0.65)` | `shield>=0.45, debuff>=0.30` |
| `v12_boss_soul_river_emperor` | `flag_v12_m03_hub_suppressed` | 主线枢纽 | `shieldMult ×0.85 (0.80~0.90)` | 同上 |
| `v12_boss_soul_river_emperor` | `flag_v12_prep_soul_river_ready` | 可选支线 | `debuffMult ×0.70 (0.65~0.80)` | 同上 |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_puz_m05_coffins_sealed` | 主线机关 | `reviveMult ×0.65 (0.55~0.75)`, `periodicHealMult ×0.55 (0.45~0.65)` | `revive>=0.45, periodic>=0.40` |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_m06_revival_hub_cut` | 主线枢纽 | `reviveMult ×0.80 (0.75~0.85)`（叠加 `0.52`，复苏 `+18.2%`） | 同上 |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_prep_tomb_coffin_ready` | 可选支线 | `dmgReductionMult ×0.65 (0.60~0.75)` | `dmgRed>=0.50` |
| `v12_boss_four_poles_emperor` | `flag_v12_puz_m08_coords_calibrated` | 主线机关 | `debuffMult ×0.60 (0.50~0.70)`, `dmgReductionMult ×0.70 (0.60~0.80)` | `debuff>=0.35, dmgRed>=0.45` |
| `v12_boss_four_poles_emperor` | `flag_v12_m09_law_hub_vented` | 主线枢纽 | `dmgReductionMult ×0.80 (0.75~0.85)` | 同上 |
| `v12_boss_four_poles_emperor` | `flag_v12_prep_four_poles_ready` | 可选支线 | `debuffDurationMult ×0.70 (0.65~0.80)` | `duration >= 3.0s` |

---

## 5. 九个可重复探索节点候选配置（含冷却语义冻结）

- **冷却语义**：探索成功完成发奖时刻写入独立 `repeatableCooldowns[nodeId] = now + cooldownSec * 1000`；取消/切图不发奖不刷冷却；`getV12ExplorationSpeedMultiplier` 仅缩 `durationSec` 不缩 `cooldownSec`；支持离线自然冷却但不支持离线自动循环；严禁产出道痕/研究/遗物/Boss 凭证/成就/L2 消耗。

| 节点 ID | 地图 | `durationSec` | `cooldownSec` | 首次奖励 `rewards` | 重复奖励 `repeatRewards`（含 L1 概率） |
| --- | :-: | :-: | :-: | --- | --- |
| `node_v12_m01_soul_sand_shoal` | XII-01 | `15` | `60` | `80万` 铜 + `mat_v12_soul_sand ×3` | `35万` 铜 + `mat_v12_soul_sand ×[2,3]` |
| `node_v12_m02_remnant_cluster` | XII-02 | `18` | `75` | `90万` 铜 + `mat_v12_soul_sand ×3` | `45万` 铜 + `mat_v12_soul_sand ×[2,3]` + `L1 (12%)` |
| `node_v12_m03_array_rune_residue` | XII-03 | `20` | `90` | `100万` 铜 + `mat_v12_soul_sand ×3` | `55万` 铜 + `mat_v12_soul_sand ×3` + `L1 (18%)` |
| `node_v12_m04_burial_soil_stratum` | XII-04 | `15` | `60` | `90万` 铜 + `mat_v12_burial_iron ×3` | `40万` 铜 + `mat_v12_burial_iron ×[2,3]` |
| `node_v12_m05_coffin_periphery` | XII-05 | `18` | `75` | `100万` 铜 + `mat_v12_burial_iron ×3` | `50万` 铜 + `mat_v12_burial_iron ×[2,3]` + `L1 (12%)` |
| `node_v12_m06_black_coffin_residue` | XII-06 | `20` | `90` | `110万` 铜 + `mat_v12_burial_iron ×3` | `60万` 铜 + `mat_v12_burial_iron ×3` + `L1 (18%)` |
| `node_v12_m07_sunken_star_ore` | XII-07 | `15` | `60` | `100万` 铜 + `mat_v12_star_vein_gold ×3` | `45万` 铜 + `mat_v12_star_vein_gold ×[2,3]` |
| `node_v12_m08_domain_rift` | XII-08 | `18` | `75` | `110万` 铜 + `mat_v12_star_vein_gold ×3` | `55万` 铜 + `mat_v12_star_vein_gold ×[2,3]` + `L1 (12%)` |
| `node_v12_m09_pillar_law_residue` | XII-09 | `20` | `90` | `120万` 铜 + `mat_v12_star_vein_gold ×3` | `65万` 铜 + `mat_v12_star_vein_gold ×3` + `L1 (18%)` |

---

## 6. 全部一次性新增奖励配置汇总（精确核对总计 `165,500,000` 铜）

- **45 个新增探索节点**：逐项 ID、地图、前置与首次奖励完整见 `Stage-XII-CONTENT-02-DESIGN-02.md` 第 4 节（合计 `62,500,000` 铜、沉魂砂/葬土玄铁/沉星地脉金各 `29` 枚、L1 碎片 `6` 枚、清源稳神丹 `3` 枚）。
- **9 项独立支线任务**（合计 `36,000,000` 铜、各通道材 `8` 枚、L1 `3` 枚、清源稳神丹 `3` 枚 + 9 件 `xiiRelics` 唯一遗物 + 3 个战前准备旗标）：
  - `q_v12_side_m01_unreturned_ferry`: `3.0M` + 沉魂砂×4 + `relic_xii_c01_broken_soul_lantern`
  - `q_v12_side_m02_forgotten_epoch`: `3.5M` + 沉魂砂×4 + L1×1 + `relic_xii_c02_jiuqu_soul_stone`
  - `q_v12_side_m03_upstream_walker`: `4.0M` + 清源稳神丹×1 + `flag_v12_prep_soul_river_ready` + `relic_xii_c03_counterflow_stele`
  - `q_v12_side_m04_nameless_emperor`: `3.5M` + 葬土玄铁×4 + `relic_xii_c04_nameless_emperor_rubbing`
  - `q_v12_side_m05_last_voice_in_coffin`: `4.0M` + 葬土玄铁×4 + L1×1 + `relic_xii_c05_slumber_coffin_eulogy`
  - `q_v12_side_m06_beyond_black_coffin`: `4.5M` + 清源稳神丹×1 + `flag_v12_prep_tomb_coffin_ready` + `relic_xii_c06_black_coffin_seal_shard`
  - `q_v12_side_m07_unfalling_star`: `4.0M` + 沉星地脉金×4 + `relic_xii_c07_east_pole_boundary_stone`
  - `q_v12_side_m08_beyond_broken_plain`: `4.5M` + 沉星地脉金×4 + L1×1 + `relic_xii_c08_broken_plain_stele_shard`
  - `q_v12_side_m09_pillar_end_coords`: `5.0M` + 清源稳神丹×1 + `flag_v12_prep_four_poles_ready` + `relic_xii_c09_four_poles_pillar_chart`
- **4 项收藏成就**（合计 `67,000,000` 铜、各通道材 `10` 枚、L1 `10` 枚、清源稳神丹 `6` 枚、净世莲心露 `2` 枚 + 零属性称号【三道溯源者】）：
  - `ach_v12_soul_river_seeker`（`C01~C03`）：`10.0M` + 沉魂砂×10 + 清源稳神丹×2
  - `ach_v12_tomb_guardian`（`C04~C06`）：`12.0M` + 葬土玄铁×10 + 清源稳神丹×2
  - `ach_v12_four_poles_anchor`（`C07~C09`）：`15.0M` + 沉星地脉金×10 + 清源稳神丹×2
  - `ach_v12_three_channels_origin`（全 9 件）：`30.0M` + L1×10 + 净世莲心露×2 + 称号【三道溯源者】（严格零属性/零乘区）

---

## 7. Codex 生产引擎验收测试硬性断言清单

1. **在离线一致性**：48 组配置在 `combatSystem.ts` 与 `simulateOfflineMultiPhaseBossEncounter` 下胜负完全一致、正常战 TTK 误差 `<= 12%`（绝对误差 `<= 0.6s`）、失败样本耗药与触发阶段数一致。
2. **D01 高伤锁血与唯一发奖**：`v12_boss_tomb_coffin_emperor` 承受 `1e27` 单击后精确停在 `1% + 35% × reviveMult`，不触发 `handleMonsterDefeated`、不提前发掉落/任务/道痕、与 `tenAncestors` 零耦合。
3. **D02 收藏唯一权威**：9 件遗物仅存 `xiiRelics`，不占普通背包，`sellInventoryItem` 拦截，4 项成就重复同步零复发。
4. **D03 零回归**：前十一卷、`test:save-safety`、`stage_xii_content_01_route_verify.test.ts` 与 `72` 道痕 / `150` 总量全绿。
