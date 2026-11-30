# Stage 18：全局数值一致性复核与成长曲线审计报告

- **审计日期**：2026-11-30
- **审计范围**：专项一（特殊 Boss 名单与数值映射）、专项二（R00–R29 真实玩家成长曲线）、专项三（称号图鉴 1/4 常驻属性）、专项四（全局怪物基准与真实战斗 TTK / 在线离线一致性）、专项五（V11 独立数值保护）。
- **最终审计结论**：**CONDITIONAL PASS**（有条件通过：所有已发现的可安全修复 P0/P1 代码缺陷已修复并验证通过 236/236 测试；R17 真实可达面板与基准 DEF 倒挂、R28/R29 稀有 Boss 武器闭环依赖及 `三世铜棺之主` 无境界丹时单次物理击穿不足等属于已验收数值基准层面的设计权衡，严格遵循 Stage 18 红线不擅自修改，单独列为**待决策事项**提请验收确认）。

---

## 一、专项一：特殊 Boss 名单与数值映射审计

### 1.1 全项目 20 个候选 ID 搜索与实际注册清单

经全仓库检索预审 12 尊与 `docs/reports/stage15-global-balance-implementation-report.md` 第 4 节所列 12 尊全部 20 个 ID：

1. **实际注册的 12 尊 Mod 特殊首领（全部位于 `src/game/data/endgameBossData.ts` 的 `MOD_SPECIAL_BOSSES` → `ENDGAME_MONSTERS` → `MONSTERS`）**：就是“预审 12 尊名单”本身；`src/game/data/globalBalanceData.ts`（`SPECIAL_BOSS_CALIBRATION_TABLE`）、`talentChainsData.ts`、`talentsCatalogExpanded.ts`、`engine.test.ts`、`globalBalance.test.ts` 均引用这 12 个 ID。
2. **报告幻觉/错表核实**：`stage15-global-balance-implementation-report.md` 第 4 节出现的 8 个 ID（`special_boss_mie_shilaoren`、`special_boss_anlan`、`special_boss_yutuo`、`special_boss_shihai_xiandi`、`special_boss_gaoyuan_shizu`、`special_boss_ye_tiandi`、`special_boss_henren`、`special_boss_wushi`）以及 `7.12e25 / 1.36e26 / 2.65e26 / 5.10e26 / 4.70e33` **在源码中零存在**，仅为上一阶段实施报告的误写；源码中的实际值严格等于交接基准表 `wdcs_agent_handoff_report_eec3db59.md` 的几何中值目标。
3. **原著保护核查**：`IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable === false`、`yutuo.challengeable === false`；不存在 `special_boss_anlan` / `special_boss_yutuo` 挑战实体；`aboveHeavensSealed: true`、`ultimateCoreDeepSealed: true`、`playerReplacesShiHaoFinalBattle: false`、`canonUltimateTrueBodiesUntouched: true` 全部保持完好。

| Boss名称 | 实际ID | 原ID/旧ID | 注册状态 | 是否进入校准 | 原始HP | 最终HP | 是否存在引用问题 |
|---|---|---|---|---|---:|---:|---|
| 黑暗四帝·苍帝 | `special_boss_cangdi` | `special_boss_cangdi` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `9.45e22` | `1.76e26` | 无（报告误写旧数值 `7.12e25`） |
| 黑暗四帝·鸿帝 | `special_boss_hongdi` | `special_boss_hongdi` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `1.08e23` | `1.88e26` | 无（报告误写旧数值 `1.36e26`） |
| 黑暗四帝·羽帝 | `special_boss_yudi` | `special_boss_yudi` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `1.21e23` | `2.00e26` | 无（报告误写旧数值 `2.65e26`） |
| 黑暗四帝·灭世老人 | `special_boss_mieshi` | `special_boss_mieshi` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `1.35e23` | `2.10e26` | 无（报告误写 `special_boss_mie_shilaoren` / `5.10e26`） |
| 尸骸仙帝·仙帝 | `special_boss_corpse_emperor` | `special_boss_corpse_emperor` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `2.16e26` | `1.26e32` | 无（报告误写 `special_boss_shihai_xiandi`） |
| 屠夫 | `special_boss_butcher` | `special_boss_butcher` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `4.05e26` | `1.72e32` | 无 |
| 葬主 | `special_boss_burial_lord` | `special_boss_burial_lord` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `5.40e26` | `1.99e32` | 无 |
| 狠人大帝 | `special_boss_ruthless_empress` | `special_boss_ruthless_empress` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `6.75e26` | `2.22e32` | 无（报告误写 `special_boss_henren`） |
| 无始大帝 | `special_boss_wushi_emperor` | `special_boss_wushi_emperor` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `6.75e26` | `2.22e32` | 无（报告误写 `special_boss_wushi`） |
| 曹雨生 | `special_boss_cao_yusheng` | `special_boss_cao_yusheng` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `6.75e26` | `2.22e32` | 无 |
| 花粉帝 | `special_boss_pollen_empress` | `special_boss_pollen_empress` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `1.35e27` | `3.14e32` | 无 |
| 三世铜棺之主 | `special_boss_copper_coffin_lord` | `special_boss_copper_coffin_lord` | 已注册 (`endgameBossData.ts`) | 是 (`applied`) | `1.35e41` | `3.14e39` | 无（报告误写 `4.70e33`） |
| 源头映照之灵 | `v11_boss_source_reflection` | `v11_boss_source_reflection` | 已注册 (`aboveHeavensWorldData.ts`) | 保留 V11-R2 原值 | `1.00e15` | `1.00e15` | 无（受 `isV11WeirdEntity` 保护） |
| 无始无终·源隙古影 | `v11_boss_beginningless_shadow` | `v11_boss_beginningless_shadow` | 已注册 (`aboveHeavensWorldData.ts`) | 保留 V11-R2 原值 | `5.00e15` | `5.00e15` | 无（受 `isV11WeirdEntity` 保护） |

> 注：`special_boss_anlan`、`special_boss_yutuo`、`special_boss_gaoyuan_shizu`、`special_boss_ye_tiandi` 均未在任何代码文件注册，仅在 `stage15-global-balance-implementation-report.md` 文本中误出现。

### 1.2 特殊 Boss 数值差异核查与实测 TTK

| Boss | 原始HP | 预审目标 | 最终HP | 校准公式 | 目标TTK | 实测TTK | 差异解释 |
|---|---:|---:|---:|---|---:|---:|---|
| 黑暗四帝·苍帝 | `9.45e22` | `1.76e26` | `1.76e26` | `√(旧版×R28 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持大罗剑胎） | 实际代码严格等于预审目标 `1.76e26`，无重复乘区；几何中值低于持 `eq_mod_daluo_sword_embryo` 的满配 R28 面板（ATK `1.22e25`），导致持剑胎可一击斩杀；但若**未刷出大罗剑胎**（ATK `4.20e17` < DEF `2.76e23`），物理部分钳位为 1（见待决策事项）。 |
| 黑暗四帝·鸿帝 | `1.08e23` | `1.88e26` | `1.88e26` | `√(旧版×R28 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持大罗剑胎） | 同上，源码为 `1.88e26`（非报告误写的 `1.36e26`）。 |
| 黑暗四帝·羽帝 | `1.21e23` | `2.00e26` | `2.00e26` | `√(旧版×R28 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持大罗剑胎） | 同上，源码为 `2.00e26`（非报告误写的 `2.65e26`）。 |
| 黑暗四帝·灭世老人 | `1.35e23` | `2.10e26` | `2.10e26` | `√(旧版×R28 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持大罗剑胎） | 同上，源码为 `2.10e26`（非报告误写的 `5.10e26`）。 |
| 尸骸仙帝·仙帝 | `2.16e26` | `1.26e32` | `1.26e32` | `√(旧版×R29 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持铜棺） | 源码严格为 `1.26e32`；但 R29 **无铜棺仅持大罗剑胎**时 ATK `4.04e26` < DEF `1.58e29`，物理部分钳位为 1（靠剑气伤害 TTK `1.70e7s`）。 |
| 屠夫 | `4.05e26` | `1.72e32` | `1.72e32` | `√(旧版×R29 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持铜棺） | 同上。 |
| 葬主 | `5.40e26` | `1.99e32` | `1.99e32` | `√(旧版×R29 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持铜棺） | 同上。 |
| 狠人大帝 | `6.75e26` | `2.22e32` | `2.22e32` | `√(旧版×R29 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持铜棺） | 同上。 |
| 无始大帝 | `6.75e26` | `2.22e32` | `2.22e32` | `√(旧版×R29 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持铜棺） | 同上。 |
| 曹雨生 | `6.75e26` | `2.22e32` | `2.22e32` | `√(旧版×R29 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持铜棺） | 同上。 |
| 花粉帝 | `1.35e27` | `3.14e32` | `3.14e32` | `√(旧版×R29 50X)` 几何中值 | 50s（几何中值） | `0.35s`（持铜棺） | 同上。 |
| 三世铜棺之主 | `1.35e41` | `3.14e39` | `3.14e39` | `√(旧版×祭道之上)` 几何中值 | 终极长线 | `1.72e35s`（无边界丹） | 属于超 R29「祭道之上」终极 Boss（DEF `3.95e36`），在 `beyondDaoBonuses = 0` 的 R29 面板下（ATK `2.03e33`）物理部分钳位为 1，需依靠祭道之上永久 `+1%` 神丹叠加或重新评估其 DEF。 |
| 源头映照之灵 | `1.00e15` | `2.70e26` | `1.00e15` | 保留 V11-R2 验收值 | `35~95s` | `35~95s` (A+) | 受 V11-R2 冲突保护，不套用 R29 基准。 |
| 无始无终·源隙古影 | `5.00e15` | `6.05e26` | `5.00e15` | 保留 V11-R2 验收值 | `>= 38s` | `>= 38s` (C+) | 受 V11-R2 冲突保护，不套用 R29 基准。 |

---

## 二、专项二：R00–R29 真实玩家成长曲线审计

### 2.1 R12 → R13 五个数量级跃升根因查明（P1 审计器口径错误）

检查 `src/game/systems/globalBalanceAuditSystem.ts`（`buildBenchmarkPlayerStateForRealm`）原实现后，确认存在 **3 处审计器口径失真**：
1. **功法完全忽略解锁境界（最主要原因）**：原第 148 行仅判断 `(t.stage === 'mortal' || state.stage === 'immortal')`，一旦到达 `R13`（炼气期·一层，`stage === 'immortal'`），立即将 `tech_six_reincarnation`（真实游戏需 R26 `char_duan_de` 传承）、`tech_swallow_heaven` / `tech_wushi_scripture`（真实需 R27）、`tech_willow_method`（真实需 R24）、以及第四至十卷的全部高阶功法按 Lv.100 装配，导致 **R12 → R13 ATK 暴涨 175,588×（`9.34e5 → 1.64e11`）、HP 暴涨 185,065×（`4.62e6 → 8.55e11`）**。
2. **天赋忽略 `unlockGate` 与 `boss_drop` 门槛**：原第 169 行仅校验 `(t.minRealmIndex ?? 0) <= r`，完全忽略 `obtainMode === 'boss_drop'` 和 `unlockGate`（379 项带门槛天赋的 `minRealmIndex` 为 `undefined`，包含 `UEX`/`EX+++` R26–R29 终极神通），导致 **R00 即解锁 379 项天赋**（原版 HP `7.83e5` / Mod HP `1.47e6`）。
3. **装备忽略掉落地图来源门槛**：如 `eq_hawk_eyewear`（`reqRealmIndex: 0`，但唯一掉落源 `mine_rat` 位于 R02 `mine_cave`）。

**真实游戏解锁验证**：在真实游戏中，`canUnlockTalent`（`talentsSystem.ts`）与 `claimCharacterInheritance`（`characterAppearanceSystem.ts`）均严格执行前置门禁（新生 R00 档可解锁天赋实测为 **0 项**），不存在低境提前生效漏洞。因此**属于审计器口径错误，按 Stage 18 纪律仅修复 `globalBalanceAuditSystem.ts` 审计器，不修改真实战斗数值。**

### 2.2 修复后 理论极限（旧审计口径）vs 真实可达（门禁修正后）关键境界对比

| 境界 | 理论极限HP(旧) | 理论极限ATK(旧) | 真实可达HP(新) | 真实可达ATK(新) | HP 跨境倍率 | ATK 跨境倍率 | 主要装备来源 | 主要功法来源 | 说明 / 主要异常 |
|---|---:|---:|---:|---:|---:|---:|---|---|---|
| R00 淬体境·一重 | `1.47e+6` | `3.15e+5` | `6.03e+3` | `1.12e+3` | — | — | 青竹剑/皮拳套等凡俗初阶 | `吐纳养生功` / `长拳十路` | 修复前误解锁 379 天赋；修复后 24 项 R00 可达天赋 |
| R12 武道天人·极境 | `4.62e+6` | `9.34e+5` | `3.14e+5` | `6.53e+4` | `1.15×` | `1.16×` | `eq_crimson_spirit_sword` 等凡人顶装 | `赤阳吐纳经` 等凡人顶功 | 凡俗满配平滑收官 |
| R13 炼气期·一层 | `8.55e+11` | `1.64e+11` | `7.02e+5` | `1.75e+5` | **`2.23×`** | **`2.69×`** | `eq_five_element_spirit_sword` | `太虚五行诀` | **5 个数量级畸变已彻底消除** |
| R17 化神期·初期 | `8.66e+11` | `1.69e+11` | `4.52e+6` | `6.46e+5` | `1.73×` | `1.71×` | `eq_wilderness_bone_blade` | `太虚五行诀` | 真实可达 ATK `6.46e5` < R17 基准 Boss DEF `5.89e6`（见待决策） |
| R18 炼虚期·初期 | `8.94e+11` | `1.74e+11` | `2.17e+7` | `6.55e+6` | `4.81×` | `10.14×` | `eq_beihai_shark_blade` / 鲲鹏外殿装 | `鲲鹏扶摇步` / `太阴太阳化翼诀` | 鲲鹏宝术三阶解锁带来的合理跃升 |
| R22 真仙 | `1.04e+12` | `1.97e+11` | `5.81e+9` | `1.81e+9` | `1.95×` | `1.46×` | `eq_v4_xiangu_war_blade` | V4–V7 仙道/边荒功法 | 平滑成长 |
| R27 仙王 | `6.87e+15` | `5.06e+17` | `3.07e+15` | `2.31e+17` | `1.11×` | `142,546×` | `eq_xianwang_void_halberd` | `无始经` / `吞天魔功` | `ENDGAME_ITEMS` 自 R26→R27 跃升 `10^5×`（固有装备梯度） |
| R28 准仙帝 | `7.74e+25` | `1.82e+25` | `5.07e+25` | `1.22e+25` | `1.65e10×` | `5.28e7×` | `eq_mod_daluo_sword_embryo` / `eq_quasidi_domain_cloak` | 同上 | 真实进度下大罗剑胎需击败 R29 `尸骸仙帝` 概率掉落 |
| R29 仙帝 | `1.86e+34` | `2.03e+33` | `1.86e+34` | `2.03e+33` | `3.66e8×` | `1.67e8×` | `eq_mod_three_era_copper_coffin` / `eq_jidao_origin_armor` | 同上 | 真实进度下铜棺需击败 `三世铜棺之主` 概率掉落 |

> 全 30 境界逐阶完整数据与倍率已输出至 `docs/reports/STAGE18_GLOBAL_BALANCE_DATA.csv`。

---

## 三、专项三：称号图鉴 1/4 常驻属性核查

- **计算公式与数据流**：
  1. `titlesData.ts`：`TITLE_PASSIVE_RATIO = 0.25`，每个称号被动加成为 `def.equippedBonuses × 0.25`（基于基础佩戴属性，非强化倍率）。
  2. `titlesSystem.ts`：`computeTitleStatBonuses(state)` 遍历去重后的 `ownedTitles`，先累加所有已入库称号的 `1/4` 被动属性至 `passive`，若存在 `activeTitle` 再将其完整 `equippedBonuses` 累加至 `equipped`，`total = passive + equipped`。
  3. 确认预期设计：**当前佩戴称号同时提供 100% 佩戴属性与 25% 图鉴常驻属性**（已在 `OverviewCharacterView.tsx` 与 `globalBalance.test.ts` Test 5 明确约定）。
  4. **统一口径与修复**：`statsSystem.ts`、`combatSystem.ts`、`offlineSystem.ts`、`OverviewCharacterView.tsx` 均统一调用 `computeDerivedStats` / `computeTitleStatBonuses`；本次审计发现旧存档（含 `activeTitle` 但缺失 `unlockedTitles`）在 `parseSaveJson` 时未同步填充 `unlockedTitles` 数组，已在 `saveSystem.ts` 补齐 `syncUnlockedTitles(merged)`。
- **8 场景实测验证（全部通过）**：

| 场景 | 入库数 | 当前佩戴 | 佩戴 ATK% | 图鉴1/4 ATK% | 合计 ATK% | 最终 ATK | 最终 HP | 暴击率 | 闪避率 |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1. 无称号 | 0 | 无 | 0.00% | 0.00% | 0.00% | 32 | 204 | 14.75% | 5.75% |
| 2. 获得 1 个未佩戴（鲲鹏传人） | 1 | 无 | 0.00% | 2.00% | 2.00% | 33 | 204 | 15.25% | 6.50% |
| 3. 获得 2 个未佩戴（+奇童论道友） | 2 | 无 | 0.00% | 3.50% | 3.50% | 33 | 204 | 15.25% | 6.50% |
| 4. 佩戴 1 个已入库（鲲鹏传人） | 1 | 鲲鹏传人 | 8.00% | 2.00% | 10.00% | 35 | 204 | 17.25% | 9.50% |
| 5. 更换佩戴（切换奇童论道友） | 2 | 奇童论道友 | 6.00% | 3.50% | 9.50% | 35 | 204 | 15.25% | 6.50% |
| 6. 卸下称号 | 2 | 无 | 0.00% | 3.50% | 3.50% | 33 | 204 | 15.25% | 6.50% |
| 7. 重复获得同一称号 | 1（去重） | 鲲鹏传人 | 8.00% | 2.00% | 10.00% | 35 | 204 | 17.25% | 9.50% |
| 8. 旧存档迁移（无 `unlockedTitles`） | 1（自动入库） | 鲲鹏传人 | 8.00% | 2.00% | 10.00% | 35 | 204 | 17.25% | 9.50% |

---

## 四、专项四：全局怪物基准、真实战斗 TTK 与在线/离线一致性

### 4.1 真实战斗 TTK 抽检（R00, R05, R10, R15, R20, R25, R27, R28, R29）

使用门禁修正后的 `buildBenchmarkPlayerStateForRealm(r, { modEnabled: true })` 在实战模型与 `tickCombat` 下实测（含真实技能冷却、破防 `0.15` 保底、暴伤减免、闪避/破闪、五行相克）：

| 境界 | 怪物类型 | 目标倍率 | 实际玩家DPS | 怪物有效HP | 实测TTK（仿真/在线） | 玩家承伤/s | 预期结果 | 是否通过 |
|---|---|---:|---:|---:|---:|---:|---|---|
| R00 | 普通怪 (`mountain_pheasant`) | 2X×0.7 | `2.63e+3` | `3.84e+4` | `14.59s` / `14.8s` | `6.7e+1` | 1–20s | 通过 |
| R00 | 精英怪 (`wild_boar`) | 5X×0.7 | `9.20e+2` | `9.59e+4` | `104.2s` / `102s` | `2.8e+2` | 破防偏紧（R00 刚入门未满装） | 条件通过 |
| R00 | Boss (`venom_snake_boss`) | 50X×0.7 | `1.60e+4` | `9.59e+5` | `60.03s`（无技能） | `9.16e+2` | ~50s | 通过 |
| R05 | 普通 / 精英 / Boss（基准） | 2X / 5X / 50X | `1.39e6 / 1.15e6 / 9.59e5` | `1.25e6 / 3.13e6 / 3.13e7` | `0.91s / 2.65s / 32.65s` | `3.8e2 / 1.3e3 / 5.1e3` | ~2s / ~5s / ~30–50s | 通过 |
| R10 | 普通 / 精英 / Boss（基准） | 2X / 5X / 50X | `4.63e6 / 3.78e6 / 2.86e6` | `3.61e6 / 9.03e6 / 9.03e7` | `0.78s / 2.39s / 31.54s` | `1.6e3 / 5.8e3 / 2.4e4` | ~1–2s / ~3–5s / ~30–50s | 通过 |
| R15 | 普通 / 精英 / Boss（基准） | 2X / 5X / 50X | `6.82e7 / 5.34e7 / 3.86e7` | `3.72e7 / 9.29e7 / 9.29e8` | `0.55s / 1.74s / 24.09s` | `2.5e4 / 7.0e4 / 2.5e5` | ~1–2s / ~3–5s / ~25–50s | 通过 |
| R20 | 普通 / 精英 / Boss (`region_qing` 0.4) | 2X / 5X / 50X | `1.21e12 / 9.43e11 / 6.80e11` | `6.48e10 / 1.62e11 / 1.62e12` | `0.05s / 0.17s / 2.38s` (`on: 1.64s`) | `0.07 / 6.2e6 / 3.8e7` | 主动技使 Boss TTK ~6s(1.0图) | 通过（主动技加速） |
| R25 | 普通 / 精英 / Boss (`mob_v9_ob_*` 0.7) | 2X / 5X / 50X | `5.32e14 / 3.89e14 / 2.48e14` | `5.24e13 / 1.31e14 / 1.31e15` | `0.10s / 0.34s / 5.28s` (`on: 3.88s`) | `7.1e9 / 2.5e10 / 8.9e10` | 主动技加速至 ~5–8s | 通过 |
| R27 | 普通 / 精英 / Boss (`mob_v9_df_*` 0.4) | 2X / 5X / 50X | `1.08e21 / 7.81e20 / 4.79e20` | `3.52e18 / 8.80e18 / 8.80e19` | `0.003s / 0.01s / 0.18s` (`on: 0.52s`) | `5.6e14 / 1.6e15 / 5.0e15` | 几何中值偏低 | 见待决策事项 |
| R28 | Boss (`end_quasidi_1`) | 50X×0.55 | `6.02e28` | `1.16e26` | `0.002s` (`on: 0.40s`) | `0.71` | 几何中值偏低 | 见待决策事项 |
| R29 | Boss (`end_xiandi_1`) | 50X×0.55 | `1.44e37` | `1.73e32` | `0.00001s` (`on: 0.40s`) | `0.61` | 几何中值偏低 | 见待决策事项 |

### 4.2 在线/离线一致性审计与修复

- **发现并修复的 P0 缺陷**：
  1. `offlineSystem.ts` 原单阶段离线公式完全漏掉 **五行元素伤害 (`elementalPart`)、五行相克倍率 (`getElementCombatMultiplier`: `1.22×` 克制 / `0.88×` 被克)、五行流派相克连携 `1.18×` 与 `spellCrit`**。在 `dryrun_test9` 中直接导致 `R19 boss_v4_fire_sovereign`（火属性）面对 `大罗仙金剑胎`（金属性，被火克 `0.88×`）时离线比在线快 **13.6%**（超出 ≤ 5% 红线）。修复后全项 ≤ 5% 误差通过。
  2. `v11CombatBalance.ts`（`computeExpectedActiveSkillMult`）未校验 `isTechniqueActive(state, tp.id)`，导致停用 Mod 后若 `state.techniques` 中仍存已装备的 Mod 功法，离线战斗仍错误享受其主动技能倍率（P0 跨 Mod 隔离漏洞）。已添加 `isTechniqueActive` 校验并新增回归测试。
- **其余 11 项一致性检查结果**：
  - 普通/精英/Boss/多阶段 Boss、主动技能冷却期望、自动切怪与全部 93 精英/177 Boss 重生 (`respawnSec >= 60` 且按 `getEffectiveRespawnSec` 统一)、破防下限 `0.15`、命中/闪避公式、反震 `counterDmg` 均已对齐。
  - 仅发现 2 项 **P2 展示/边缘流派细节**（不改战斗引擎）：① `combatSystem.ts:977` 击杀日志打印了原始 `monster.respawnSec` 而非 `getEffectiveRespawnSec(monster)`；② `agility` 身法流闪避反击与 `body` 低血 50% 韧性在离线固定期望模型中未折算。

---

## 五、专项五：V11 独立数值保护复核

全部 7 项红线逐一核查 **100% 通过**：
1. `v11_boss_source_reflection` 保持 `1000T (1_000_000_000_000_000)` HP、`v11_boss_beginningless_shadow` 保持 `5000T (5_000_000_000_000_000)` HP。
2. `checkAboveHeavensEntryEligibility` 严格要求 `perfect_zhetian` 开启 + `realmIndex >= 27`（仙王境）+ `flag_v11_above_heavens_coords`。
3. V11 诡异实体防御系数保留 `0.72`（`combatSystem.ts:738`、`offlineSystem.ts`、`bossPhaseEngine.ts:412`），非 V11 统一为 `0.65`。
4. V11 独立 `v11Corruption` 系统与 V9–V10 `darkErosion` 完全隔离。
5. `VOLUME11_MONSTERS` 全部 15 只诡异实体在 `applyModGlobalMonsterCalibration` 中按 `isV11WeirdEntity` 直接透传，零缩放覆盖。
6. 原著保护角色与封印标志（`canonUltimateTrueBodiesUntouched: true`、`aboveHeavensSealed: true` 等）不可挑战、未遭破坏。
7. V11-R2 既有测试 218–221 全部原样通过。

---

## 六、问题分级清单与修改记录

### 6.1 问题分级清单

| 级别 | 编号 | 问题简述 | 处理状态 |
| :-: | :--- | :--- | :--- |
| **P0** | P0-1 | `offlineSystem.ts` 漏算五行元素伤害、相克倍率（`1.22× / 0.88×`）及五行连携，导致离线/在线偏差达 13.6% | **已最小化修复**（`offlineSystem.ts`） |
| **P0** | P0-2 | `v11CombatBalance.ts` 的 `computeExpectedActiveSkillMult` 未调用 `isTechniqueActive`，Mod 关闭后可能残留离线主动技倍率 | **已最小化修复**（`v11CombatBalance.ts`） |
| **P1** | P1-1 | `globalBalanceAuditSystem.ts` 忽略功法/天赋真实解锁门槛，引发 R12→R13 175,588× 跃升及 R00 379 天赋失真 | **已最小化修复**（`globalBalanceAuditSystem.ts`） |
| **P1** | P1-2 | `saveSystem.ts` 解析含 `activeTitle` 但缺 `unlockedTitles` 的旧存档时未调用 `syncUnlockedTitles` 补齐入库列表 | **已最小化修复**（`saveSystem.ts`） |
| **P1** | **待决策-1** | `stage15-global-balance-implementation-report.md` 第 4 节存在错写名单与数值（源码实际正确）；建议确认是否归档订正 | **保留事实披露，待决策** |
| **P1** | **待决策-2** | **R17（化神期）** 真实可达 ATK `6.46e5` 低于 R17 基准 Boss DEF `5.89e6`，且 **R28/R29** 存在大罗剑胎/三世铜棺前置依赖闭环与几何中值两极分化 | **严禁擅改基准，待决策** |
| **P2** | P2-1 | `combatSystem.ts:977` 首领/精英击杀日志打印原始 `respawnSec` 而非 `getEffectiveRespawnSec` | **仅记录观察** |
| **P2** | P2-2 | 离线期望公式未单独折算 `agility` 闪避反击与 `body` 半血增伤条件增益 | **仅记录观察** |

### 6.2 修改文件清单

| 文件路径 | 修改原因 | 修改内容 | 是否影响全局 | 是否影响旧存档 | 对应测试 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `src/game/systems/v11CombatBalance.ts` | P0-2 跨 Mod 隔离 | `computeExpectedActiveSkillMult` 增加 `isTechniqueActive(state, tp.id)` 过滤 | 仅修补离线 Mod 隔离 | 否 | `stage18Audit.test.ts` Test 4 |
| `src/game/systems/offlineSystem.ts` | P0-1 在线/离线一致性 | 单阶段离线 DPS 补齐 `elementalPart`、`getElementCombatMultiplier`、`five_elements` 连携与 `spellCrit` | 仅非多阶段离线战斗 | 否 | `globalBalance.test.ts` Test 9、`stage18Audit.test.ts` Test 4 |
| `src/game/systems/globalBalanceAuditSystem.ts` | P1-1 审计器口径 | 默认启用 `mode: 'reachable'`，严格校验证书功法、天赋 `unlockGate`/`boss_drop`/技能等级与装备掉落来源门槛；保留 `mode: 'theoretical'` 供对比 | 仅只读审计系统 | 否 | `globalBalance.test.ts` Test 6/9、`stage18Audit.test.ts` Test 2 |
| `src/game/systems/saveSystem.ts` | P1-2 旧存档称号迁移 | `parsePlainSaveJson` 末尾调用 `syncUnlockedTitles(merged)` | 仅存档加载解析 | 向上兼容修复 | `stage18Audit.test.ts` Test 3 |
| `src/game/stage18Audit.test.ts` | Stage 18 专项回归 | 新增 5 项专项回归测试（不改动、不削弱任何历史测试） | 仅测试 | 否 | `npm test` (Tests 232–236) |
| `package.json` | 纳入专项测试 | `test` 脚本追加 `src/game/stage18Audit.test.ts` | 仅测试脚本 | 否 | `npm test` (236/236) |
| `docs/reports/STAGE18_*` | Stage 18 交付物 | 新增审计报告、测试报告与 2 份全量 CSV 数据文件 | 仅文档 | 否 | — |
