# Stage XII-CONTENT-02-FROZEN-CONFIG-CANDIDATE｜三条主通道候选配置规格书（Codex 直读版）

> **定位**：供 GPT 终审冻结后，Codex 在 `XII-CONTENT-02-IMPL-0 / A / B / C` 批次直接照表落码的精确配置规格。本文件为候选冻结稿，**未修改任何业务源码或正式配置文件**。
> **基线**：`test/xii-content-01-verify-01` @ `d75c18c37bfea6ca071676e7a2ace07f96566efb` + `test/xii-content-02-design-02` @ `c88dfd10979ba573d5f3c826d1220a44b8c544e3`。

---

## 1. 公共引擎向后兼容扩展规格（`IMPL-0`，严守 D03）

所有新增字段均设为**可选（optional）**；未配置时行为 100% 回退既有逻辑，零影响前十一卷与非三通道内容。

| 目标文件 | 类型 / 函数 | 新增字段 / 签名 | 默认值 | 适用范围 |
| --- | --- | --- | :-: | --- |
| `src/game/types.ts` | `BossPhaseDefinition` | `playerOutputDebuff?: { cycleSec: number; durationSec: number; baseDropRatio: number; activeWhileShieldOnly?: boolean; label: string }` | `undefined` | 仅配置该字段的 Boss |
| `src/game/types.ts` | `BossPhaseDefinition` | `periodicHeal?: { cycleSec: number; hpRatio: number; label: string }` | `undefined` | 仅配置该字段的 Boss |
| `src/game/types.ts` | `BossPhaseRuntimeState` | `mechElapsedSec?: number; periodicHealTimerSec?: number` | `0` | 仅多阶段 Boss 战时态 |
| `src/game/types.ts` | `ExplorationNodeDefinition` | `repeatRewards?: ExplorationReward; cooldownSec?: number` | `undefined` | 仅 `repeatable: true` 节点 |
| `src/game/types.ts` | `ExplorationState` | `repeatableCooldowns?: Record<string, number>` | `{}` | 仅可重复探索节点 |
| `src/game/types.ts` | `PuzzleStageDefinition` | `stageFlag?: string; wrongFeedback?: string` | `undefined` | 仅配置该字段的谜题阶段 |
| `src/game/types.ts` | `Volume12State` | `xiiRelics?: Record<string, { itemId: string; code: string; channel: 'soul_river' \| 'emperor_tomb' \| 'four_poles'; acquiredAt: number; sourceId: string }>` | `{}` | V12 三通道收藏唯一权威（D02） |
| `src/game/types.ts` | `Volume12State` | `xiiCollectionAchievements?: Record<string, { unlockedAt: number; rewarded: boolean }>` | `{}` | V12 四项收藏成就真实发奖 |
| `src/game/systems/volume12System.ts` | `evaluateV12ChannelBossAttenuation` | `(state: GameState, monster: MonsterDefinition) => { shieldMult: number; debuffMult: number; reviveMult: number; periodicHealMult: number; dmgReductionMult: number; debuffDurationMult: number }` | 全 `1.0` | 严格限定 3 个守关仙帝 ID |

---

## 2. 三个守关仙帝机制候选冻结参数表

### 2.1 魂河守御仙帝（`v12_boss_soul_river_emperor`，`v12MechanismTag: 'v12_mech_soul_river_convergence'`）

| 参数键 | 单位 | 推荐冻结值 | 允许范围 | 触发条件与公式 | 叠加与测试预期 |
| --- | :-: | :-: | :-: | --- | --- |
| `phase1.hpThresholdPct` | 比例 | `1.00` | 固定 `1.00` | 开战即进入【魂河侵袭】 | 在离线一致 |
| `phase1.playerOutputDebuff.cycleSec` | 秒 | `10.0` | `10.0 ~ 14.0` | `(mechElapsedSec % cycleSec) < durationSec` | 与 `phase2` 共享计时 |
| `phase1.playerOutputDebuff.durationSec` | 秒 | `5.0` | `4.0 ~ 6.0` | 同上 | 覆盖率 `50%` |
| `phase1.playerOutputDebuff.baseDropRatio` | 比例 | `0.24` | `0.18 ~ 0.28` | `outputMult = 1 - baseDropRatio * debuffMult` | S0=`0.76`, S3=`0.9076` |
| `phase2.hpThresholdPct` | 比例 | `0.60` | `0.55 ~ 0.65` | 锁血 `lockHpAtThreshold: true` 进入【万魂护体】 | 高爆发不可跳过 |
| `phase2.shieldHpRatio` | 比例 | `0.40` | `0.30 ~ 0.45` | `shieldHp = round(monster.hp * 0.40 * shieldMult)` | S0=`2.40e24`, S2=`1.43e24` |
| `phase2.atkMult` | 倍率 | `1.10` | `1.05 ~ 1.12` | `effAtk = monster.atk * 1.10` | 护盾存续期间侵袭继续生效 |
| `phase3.hpThresholdPct` | 比例 | `0.25` | `0.20 ~ 0.30` | 破盾且 HP `<= 25%` 进入【逆流反噬】 | `dmgReductionBonus = 0`，侵袭解除 |
| `phase3.atkMult` | 倍率 | `1.22` | `1.18 ~ 1.26` | `effAtk = monster.atk * 1.22` | 收尾高压但不秒杀 T1 |

### 2.2 葬坑守棺仙帝（`v12_boss_tomb_coffin_emperor`，`v12MechanismTag: 'v12_mech_tomb_coffin_revival'`）

| 参数键 | 单位 | 推荐冻结值 | 允许范围 | 触发条件与公式 | 叠加与测试预期 |
| --- | :-: | :-: | :-: | --- | --- |
| `phase1.hpThresholdPct` | 比例 | `1.00` | 固定 `1.00` | 开战进入【葬灭帝躯】 | — |
| `phase1.dmgReductionBonus` | 比例 | `0.24` | `0.18 ~ 0.28` | `effDmg = raw * (1 - 0.24 * dmgReductionMult)` | S0=`24%`, S3=`15.6%` |
| `phase1.periodicHeal.cycleSec` | 秒 | `10.0` | `8.0 ~ 12.0` | `periodicHealTimerSec >= 10.0` 触发一次 | 仅阶段 1 生效，阶段 2 停止 |
| `phase1.periodicHeal.hpRatio` | 比例 | `0.025` | `0.015 ~ 0.030` | `heal = round(monster.hp * 0.025 * periodicHealMult)` | S0 秒回 `3.25e22` << T1 DPS |
| `phase2.hpThresholdPct` | 比例 | `0.01` | 固定 `0.01` | 首次触底 `1%` 锁血触发【黑棺回生】（限 1 次） | **D01：1e27 单击亦不可跳过** |
| `phase2.onEnterHealRatio` | 比例 | `0.35` | `0.25 ~ 0.35` | `heal = round(monster.hp * min(0.35, 0.35 * reviveMult))` | 严守 `bossPhaseEngine.ts:190` 上限 |
| `phase2.invulnerableSec` | 秒 | `0` | 固定 `0` | 复苏期允许继续受玩家正常伤害 | 零无敌拖延，零污染始祖账本 |
| `phase2.atkMult` | 倍率 | `1.14` | `1.08 ~ 1.18` | `effAtk = monster.atk * 1.14` | — |
| `phase3.hpThresholdPct` | 比例 | `0.15` | `0.10 ~ 0.20` | 复苏后 HP 再次降至 `15%` 进入【回生断绝】 | `dmgReductionBonus = 0`，直至 `HP = 0` 唯一发奖 |
| `phase3.atkMult` | 倍率 | `1.20` | `1.15 ~ 1.24` | `effAtk = monster.atk * 1.20` | — |

### 2.3 四极镇狱仙帝（`v12_boss_four_poles_emperor`，`v12MechanismTag: 'v12_mech_four_poles_suppression'`）

| 参数键 | 单位 | 推荐冻结值 | 允许范围 | 触发条件与公式 | 叠加与测试预期 |
| --- | :-: | :-: | :-: | --- | --- |
| `phase1.hpThresholdPct` | 比例 | `1.00` | 固定 `1.00` | 开战进入【四极镇压】 | 原生 `targetOrder=2` 保持不变 |
| `phase1.playerOutputDebuff.cycleSec` | 秒 | `12.0` | `10.0 ~ 16.0` | `(mechElapsedSec % 12.0) < max(3.0, 6.0 * debuffDurationMult)` | 三阶段均按阶段系数生效 |
| `phase1.playerOutputDebuff.durationSec` | 秒 | `6.0` | `4.0 ~ 7.0` | 同上 | S3 缩短至 `4.2s` |
| `phase1.playerOutputDebuff.baseDropRatio` | 比例 | `0.24` | `0.18 ~ 0.28` | `outputMult = 1 - 0.24 * debuffMult` | S0=`0.76`, S1+=`0.856` |
| `phase2.hpThresholdPct` | 比例 | `0.65` | `0.60 ~ 0.70` | 锁血 `65%` 进入【天柱护界】 | 高爆发不可跳过 |
| `phase2.dmgReductionBonus` | 比例 | `0.38` | `0.28 ~ 0.42` | `effDmg = raw * (1 - 0.38 * dmgReductionMult)` | S0=`38%`, S2=`21.28%` |
| `phase2.shieldHpRatio` | 比例 | `0.16` | `0.12 ~ 0.20` | `shieldHp = round(monster.hp * 0.16)`（`4.48e24`） | 薄层护盾，弱于魂河定位 |
| `phase2.atkMult` | 倍率 | `1.12` | `1.08 ~ 1.16` | `effAtk = monster.atk * 1.12` | — |
| `phase3.hpThresholdPct` | 比例 | `0.25` | `0.20 ~ 0.30` | 破盾且 HP `<= 25%` 进入【法则崩解】 | `dmgReductionBonus = 0`；镇压 `baseDropRatio × 0.50` |
| `phase3.atkMult` | 倍率 | `1.24` | `1.18 ~ 1.28` | `effAtk = monster.atk * 1.24` | 零永久静态属性乘区 |

---

## 3. 机制削弱旗标映射与叠加封底表（`evaluateV12ChannelBossAttenuation`）

| 适用 Boss ID | 触发旗标 ID | 类型 | 修正项 | 推荐系数 | 允许范围 | 乘算封底 |
| --- | --- | :-: | --- | :-: | :-: | :-: |
| `v12_boss_soul_river_emperor` | `flag_v12_puz_m02_jiuqu_cleared` | 主线机关 | `shieldMult` / `debuffMult` | `0.70` / `0.55` | `0.60~0.80` / `0.45~0.65` | `shield >= 0.45`<br>`debuff >= 0.30` |
| `v12_boss_soul_river_emperor` | `flag_v12_m03_hub_suppressed` | 主线枢纽 | `shieldMult` | `0.85` | `0.80~0.90` | 同上 |
| `v12_boss_soul_river_emperor` | `flag_v12_prep_soul_river_ready` | 可选支线 | `debuffMult` | `0.70` | `0.65~0.80` | 同上 |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_puz_m05_coffins_sealed` | 主线机关 | `reviveMult` / `periodicHealMult` | `0.65` / `0.55` | `0.55~0.75` / `0.45~0.65` | `revive >= 0.45`<br>`periodic >= 0.40` |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_m06_revival_hub_cut` | 主线枢纽 | `reviveMult` | `0.80` | `0.75~0.85` | 同上 |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_prep_tomb_coffin_ready` | 可选支线 | `dmgReductionMult` | `0.65` | `0.60~0.75` | `dmgRed >= 0.50` |
| `v12_boss_four_poles_emperor` | `flag_v12_puz_m08_coords_calibrated` | 主线机关 | `debuffMult` / `dmgReductionMult` | `0.60` / `0.70` | `0.50~0.70` / `0.60~0.80` | `debuff >= 0.35`<br>`dmgRed >= 0.45` |
| `v12_boss_four_poles_emperor` | `flag_v12_m09_law_hub_vented` | 主线枢纽 | `dmgReductionMult` | `0.80` | `0.75~0.85` | 同上 |
| `v12_boss_four_poles_emperor` | `flag_v12_prep_four_poles_ready` | 可选支线 | `debuffDurationMult` | `0.70` | `0.65~0.80` | `duration >= 3.0s` |

---

## 4. 九个可重复探索节点候选配置表

| 节点 ID | 地图 | `durationSec` | `cooldownSec` | 首次奖励 `rewards` | 重复奖励 `repeatRewards` | L1 概率(范围) |
| --- | :-: | :-: | :-: | --- | --- | :-: |
| `node_v12_m01_soul_sand_shoal` | XII-01 | `15` (`12~20`) | `60` (`45~90`) | `80万` 铜 + `mat_v12_soul_sand ×3` | `35万` 铜 + `mat_v12_soul_sand ×[2,3]` | `0` |
| `node_v12_m02_remnant_cluster` | XII-02 | `18` (`15~25`) | `75` (`60~120`) | `90万` 铜 + `mat_v12_soul_sand ×3` | `45万` 铜 + `mat_v12_soul_sand ×[2,3]` + L1 | `0.12` (`0.08~0.16`) |
| `node_v12_m03_array_rune_residue` | XII-03 | `20` (`15~30`) | `90` (`75~150`) | `100万` 铜 + `mat_v12_soul_sand ×3` | `55万` 铜 + `mat_v12_soul_sand ×3` + L1 | `0.18` (`0.12~0.22`) |
| `node_v12_m04_burial_soil_stratum` | XII-04 | `15` (`12~20`) | `60` (`45~90`) | `90万` 铜 + `mat_v12_burial_iron ×3` | `40万` 铜 + `mat_v12_burial_iron ×[2,3]` | `0` |
| `node_v12_m05_coffin_periphery` | XII-05 | `18` (`15~25`) | `75` (`60~120`) | `100万` 铜 + `mat_v12_burial_iron ×3` | `50万` 铜 + `mat_v12_burial_iron ×[2,3]` + L1 | `0.12` (`0.08~0.16`) |
| `node_v12_m06_black_coffin_residue` | XII-06 | `20` (`15~30`) | `90` (`75~150`) | `110万` 铜 + `mat_v12_burial_iron ×3` | `60万` 铜 + `mat_v12_burial_iron ×3` + L1 | `0.18` (`0.12~0.22`) |
| `node_v12_m07_sunken_star_ore` | XII-07 | `15` (`12~20`) | `60` (`45~90`) | `100万` 铜 + `mat_v12_star_vein_gold ×3` | `45万` 铜 + `mat_v12_star_vein_gold ×[2,3]` | `0` |
| `node_v12_m08_domain_rift` | XII-08 | `18` (`15~25`) | `75` (`60~120`) | `110万` 铜 + `mat_v12_star_vein_gold ×3` | `55万` 铜 + `mat_v12_star_vein_gold ×[2,3]` + L1 | `0.12` (`0.08~0.16`) |
| `node_v12_m09_pillar_law_residue` | XII-09 | `20` (`15~30`) | `90` (`75~150`) | `120万` 铜 + `mat_v12_star_vein_gold ×3` | `65万` 铜 + `mat_v12_star_vein_gold ×3` + L1 | `0.18` (`0.12~0.22`) |

---

## 5. 九项独立支线、九个隐藏事件与四项成就候选配置表

### 5.1 9 项独立支线任务（均 `type: 'side'`，唯一来源发放 `xiiRelics`）

| 任务 ID | 铜币(允许区间) | 物品奖励 | 唯一遗物 ID (`xiiRelics`) | 附加旗标 |
| --- | :-: | --- | --- | --- |
| `q_v12_side_m01_unreturned_ferry` | `3,000,000` (`2M~4M`) | `mat_v12_soul_sand ×4` | `relic_xii_c01_broken_soul_lantern` | 无 |
| `q_v12_side_m02_forgotten_epoch` | `3,500,000` (`2.5M~5M`) | `mat_v12_soul_sand ×4` + `L1 ×1` | `relic_xii_c02_jiuqu_soul_stone` | 无 |
| `q_v12_side_m03_upstream_walker` | `4,000,000` (`3M~5.5M`) | `pill_v12_clear_origin_elixir ×1` | `relic_xii_c03_counterflow_stele` | `flag_v12_prep_soul_river_ready` |
| `q_v12_side_m04_nameless_emperor` | `3,500,000` (`2.5M~4.5M`) | `mat_v12_burial_iron ×4` | `relic_xii_c04_nameless_emperor_rubbing` | 无 |
| `q_v12_side_m05_last_voice_in_coffin` | `4,000,000` (`3M~5.5M`) | `mat_v12_burial_iron ×4` + `L1 ×1` | `relic_xii_c05_slumber_coffin_eulogy` | 无 |
| `q_v12_side_m06_beyond_black_coffin` | `4,500,000` (`3.5M~6M`) | `pill_v12_clear_origin_elixir ×1` | `relic_xii_c06_black_coffin_seal_shard` | `flag_v12_prep_tomb_coffin_ready` |
| `q_v12_side_m07_unfalling_star` | `4,000,000` (`3M~5M`) | `mat_v12_star_vein_gold ×4` | `relic_xii_c07_east_pole_boundary_stone` | 无 |
| `q_v12_side_m08_beyond_broken_plain` | `4,500,000` (`3.5M~6M`) | `mat_v12_star_vein_gold ×4` + `L1 ×1` | `relic_xii_c08_broken_plain_stele_shard` | 无 |
| `q_v12_side_m09_pillar_end_coords` | `5,000,000` (`4M~6.5M`) | `pill_v12_clear_origin_elixir ×1` | `relic_xii_c09_four_poles_pillar_chart` | `flag_v12_prep_four_poles_ready` |

### 5.2 9 个隐藏事件与 4 项收藏成就

| 类别 & ID | 触发条件 | 铜币(允许区间) | 物品 / 丹药 / 称号 | 幂等与边界 |
| --- | --- | :-: | --- | --- |
| 隐藏 `m01 / m04 / m07` | 完成本图隐藏节点 | `1.5M / 1.6M / 1.7M` (`1M~2.2M`) | 对应通道材 `×3` | `completedNodes` 唯一，零遗物锁死 |
| 隐藏 `m02 / m05 / m08` | 完成本图隐藏节点 | `1.6M / 1.7M / 1.8M` (`1.2M~2.4M`) | 对应通道材 `×3` | 同上 |
| 隐藏 `m03 / m06 / m09` | 完成本图隐藏节点 | `1.8M / 1.9M / 2.0M` (`1.5M~2.6M`) | `pill_v12_clear_origin_elixir ×1` | 同上 |
| `ach_v12_soul_river_seeker` | `xiiRelics` 集齐 `C01~C03` | `10,000,000` (`8M~15M`) | `mat_v12_soul_sand ×10` + `clear_origin ×2` | `rewarded: true` 唯一实发 |
| `ach_v12_tomb_guardian` | `xiiRelics` 集齐 `C04~C06` | `12,000,000` (`10M~18M`) | `mat_v12_burial_iron ×10` + `clear_origin ×2` | 同上 |
| `ach_v12_four_poles_anchor` | `xiiRelics` 集齐 `C07~C09` | `15,000,000` (`12M~22M`) | `mat_v12_star_vein_gold ×10` + `clear_origin ×2` | 同上 |
| `ach_v12_three_channels_origin` | `xiiRelics` 集齐全 9 件 | `30,000,000` (`25M~40M`) | `L1 ×10` + `pure_lotus_dew ×2` + 称号【三道溯源者】 | 称号**零属性/零乘区** |

---

## 6. Codex 实施阶段自动化测试硬性验收标准

1. **在离线误差**：三守关 Boss 在 `T1/T2/T3` 正常样本下，在线 `tickCombat` 与离线 `simulateOfflineMultiPhaseBossEncounter` 胜负趋势一致、TTK 误差 `<= 12%`。
2. **D01 高伤锁血**：对 `v12_boss_tomb_coffin_emperor` 单次施加 `1e27` 伤害，断言 `nextMonsterHp > 0`、`currentPhaseIndex === 2`、不触发击杀掉落与任务完成；二次击杀仅发放 1 份奖励且 `tenAncestors` 账本零变化。
3. **D02 收藏唯一权威**：获取全部 9 件遗物后 `Object.keys(state.volume12.xiiRelics).length === 9`，普通背包零占用，重复授予与出售均返回 `ok: false`；`syncV12CollectionAchievements` 重复调用 3 次仅发奖 1 次。
4. **D03 前十一卷零回归**：全套既有回归测试（含 `test:save-safety`、`stage_xii_content_01_route_verify.test.ts`）100% 通过。
