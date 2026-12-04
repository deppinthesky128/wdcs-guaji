# Stage XI-17-P2-F2｜第三、第四篇支线与隐藏事件源码实施与工程验收报告

**实施基线**：`test/volume-11-xi17-p1` @ `9ad6684a6ad8d61d9a9fd9999adaf22e5cb50a20`（`origin/main` 隔离于 `a178d377a2097bb984e7f3641578e3f2fe5ff76b`）  
**输入基线**：`p2_f2_export_bundle_(3).zip`（《Stage XI-17-P2-F2｜第三、第四篇支线与隐藏事件完整设计报告（最终修订版）》，设计结论 `PASS`）  
**交付边界**：严格未执行 `git commit`、`git push` 或合并 `main`；未改写 `package.json`（仅 `node_modules` 使用既有 `firebase@13.4.0`）；未修改任何既有 `docs/` 与 Stage 18.3 CSV；未越界触发 P2-F3。

---

## 1. 实施结论

**最终实施验收结论：`PASS`**

在 `test/volume-11-xi17-p1` 上已完整实现第三篇与第四篇 **13 条支线**、**31 项独立隐藏事件**、**57 个探索节点**、**44 条四段结构化线索**、**`XI-DV31..DV34` 确定性唯一发放**及 **`XI-S22`/`XI-S23` 结构化探索门槛**；全部工程门禁、专项测试、全量回归与历史 SHA-256 核验均以退出码 `0`、`0 failed`、`0 skipped` 通过。

---

## 2. 实际修改与新增文件清单（12 处修改 + 2 新增）

| 文件 | 变更内容与职责 |
| --- | --- |
| [types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L778-L3682) | `QuestDefinition` 新增 `requiredMapId` 与 `requiredMapExploration`；`ExplorationNodeDefinition` 新增 `requiredQuestsClaimed` 与 `requiredMapExploration`；`AboveHeavensState` 新增 `xiNormalExplorationRounds`（维持 Schema `9`） |
| [aboveHeavensSystemsData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L2619-L2628) | 将 `XI-DV34`（`relic_xi_dv34_pollen_era_chronicle`）的 `activeInBatch` 由 `'P2-F3'` 修正为 `'P2-F2'`，其余 53 件器物元数据不变 |
| [aboveHeavensWorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts) | 新增 57 个探索节点（26 支线 + 31 隐藏，`requireMapABComplete: false`）、44 条线索、13 条支线任务（`XI-S14..XI-S26`）；全游达 `549` 节点、`109` 任务 |
| [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L941-L959) | 在 `canAcceptQuest` 中强制校验 `requiredMapId`、`minMapExplorationPct`（严守无四舍五入）与 `minNormalExplorationRounds`（仅限 Mod ON） |
| [explorationSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L178-L1578) | `isNodePrereqMet` 校验 `requiredQuestsClaimed` 与 `requiredMapExploration`；新增 `recordValidXiNormalExplorationRound` 仅于真实轮次结算（`claimRepeatablePatrol` 非隐藏巡查、`triggerSecretRealmEncounter` V11 地图）递增；修正零主线可选分支图（`M04`/`M11`/`M12`）`side` 节点 20% 探索步长以免稀释既有 60% 里程碑 |
| [modSaveMigration.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts#L77-L433) | 初始化并深拷贝 `xiNormalExplorationRounds`；在 `backfillV11CollectionsFromLegacyData` 仅当迁移缺失该字段且携带明确探索记录时执行保守、幂等回填（绝不把单节点完成伪造为轮次，亦不在实时玩法同步时二次加一） |
| [ProgressionViews.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L195-L225) | 任务锁定提示 `lockHint` 同步覆盖 `prereqQuestIds`、`requiredMapId`、`requiredPlotFlags` 及探索度/轮次门槛 |
| [engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L9147-L9258) | 同步 `Stage 15 Test 193` 至 `549` 节点并注入 `requiredQuestsClaimed` / `requiredMapExploration` 构造；同步 `Stage 15 Test 194` 至 `109` 任务 |
| [stage_xi17_p2c_ch3_mainline.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2c_ch3_mainline.test.ts#L176-L381) | 将 Ch3 主线遍历筛选明确限定为 `q.type === 'main'` |
| [stage_xi17_p2d_ch4_mainline.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2d_ch4_mainline.test.ts#L209-L334) | Ch4 主线遍历明确限定 `q.type === 'main'`，线索与节点总计下限保持 `>= 10` / `>= 19` |
| [stage_xi17_p2e_ch5_mainline.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2e_ch5_mainline.test.ts#L158) | Ch1-4 主线前置推进筛选明确限定 `q.type === 'main'` |
| [stage_xi17_p2f1_relics_chains.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2f1_relics_chains.test.ts#L145-L163) | 将 F1 测试中"未开放预留器物"校验列表精确收敛为仍未开放的 8 件（`DV25..30`、`DV35..36`） |
| [stage_xi17_p2f2_sidequests_hidden.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2f2_sidequests_hidden.test.ts#L1-L553) | 新增 P2-F2 专项回归套组（4 大测试分组） |
| [stage_xi_17_p2_f2_implementation_report.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage_xi_17_p2_f2_implementation_report.md) | 本 P2-F2 独立验收报告（不覆盖 P2-F1 或历史文档） |

`git diff --stat -- src/`：`12 files changed, 3616 insertions(+), 25 deletions(-)` + 1 个未追踪测试文件。

---

## 3. 13 条支线逐项实现结果（均严守 `claimed` 前置、在线显式 `talk`、不阻断主线）

| 编号 | 任务 ID | 所属地图 | 前置条件（严格 `claimed`） | 显式交互 NPC | 关联节点 / 线索 / 旗标 | 结果 |
|---|---|---|---|---|---|---|
| `XI-S14` | `q_v11_s14_broken_frontline_chronicle` | `xi_m10_broken_heaven_battlefield` | `q_v11_ch3_02_war_records` | `npc_v11_ning_wei` | `node_xi_s14_frontline_stone_a/b` · `clue_xi_s14_prewar_frontline` · `flag_xi_s14_completed` | PASS |
| `XI-S15` | `q_v11_s15_black_mist_boundary_watch` | `xi_m11_black_mist_border` | `q_v11_ch3_03_dark_erosion` | `npc_v11_shen_yan` | `node_xi_s15_mist_post_north/south` · `clue_xi_s15_mist_separation` · `flag_xi_s15_completed` | PASS |
| `XI-S16` | `q_v11_s16_bone_plain_relic_sorting` | `xi_m12_myriad_bones_plain` | `q_v11_ch3_04_war_remains` | `npc_v11_gongshu_shuo` | `node_xi_s16_bone_weapon_pit/nonwar_alloy_cache` · `clue_xi_s16_alloy_chronology` · `flag_xi_s16_completed` | PASS |
| `XI-S17` | `q_v11_s17_sea_triad_old_footsteps` | `xi_m10_broken_heaven_battlefield` | `q_v11_ch3_05_history_confusion` + `flag_xi_e07_sea_triad_witness` | `npc_v11_ning_wei` | `node_xi_s17_triad_note_tablet` · `clue_xi_s17_triad_collateral` · `flag_xi_s17_completed` | PASS |
| `XI-S18` | `q_v11_s18_dark_war_misattribution` | `xi_m12_myriad_bones_plain` | `q_v11_ch3_05_history_confusion` | `npc_v11_ning_wei` | `node_xi_s18_misfiled_ledger_1/2` · `clue_xi_s18_misattribution_audit` · `flag_xi_s18_completed` | PASS |
| `XI-S19` | `q_v11_s19_silence_valley_echo_probe` | `xi_m13_eternal_silence_valley` | `q_v11_ch3_06_eternal_silence` | `npc_v11_gongshu_shuo` | `node_xi_s19_silence_probe_west/east` · `clue_xi_s19_silence_frequency` · `flag_xi_s19_completed` | PASS |
| `XI-S20` | `q_v11_s20_scar_cult_war_loot_cleanup` | `xi_m13_eternal_silence_valley` | `q_v11_ch3_06_eternal_silence` | `npc_v11_shen_yan` | `node_xi_s20_scar_loot_camp/recovered_stele_box` · `clue_xi_s20_scar_loot_ledger` · `flag_xi_s20_completed` | PASS |
| `XI-S21` | `q_v11_s21_beyond_ruins_survey` | `xi_m14_beyond_shore_wilds` | `q_v11_ch4_02_beyond_relics` + `flag_xi_e10_beyond_observation_relics` | `npc_v11_gongshu_shuo` | `node_xi_s21_obs_base_1/2/3` · `clue_xi_s21_beyond_survey_map` · `flag_xi_s21_completed` | PASS |
| `XI-S22` | `q_v11_s22_ferry_beacon_restart` | `xi_m15_endless_ferry` | `q_v11_ch4_03_similar_echoes` + `M15 >= 15%` | `npc_v11_gongshu_shuo` | `node_xi_s22_broken_bridge_beacon/crystal_wedges` · `clue_xi_s22_ferry_beacon_log` · `flag_xi_s22_completed` | PASS |
| `XI-S23` | `q_v11_s23_lost_observer_notes` | `xi_m14_beyond_shore_wilds` | `q_v11_ch4_02_beyond_relics` + `flag_xi_e10_*` + `M14 >= 3` 轮 | `npc_v11_ning_wei` | `node_xi_s23_observer_scroll_1/2` · `clue_xi_s23_lost_observer_notes` · `flag_xi_s23_completed` | PASS |
| `XI-S24` | `q_v11_s24_pollen_remnant_outside_plateau` | `xi_m14_beyond_shore_wilds` | `q_v11_ch4_06_beyond_observation` + `flag_xi_e12_pollen_empress_legacy` | `npc_v11_ning_wei` | `node_xi_s24_pollen_sample_1/2` · `clue_xi_s24_pollen_outer_remnant` · `flag_xi_s24_completed` | PASS |
| `XI-S25` | `q_v11_s25_ferry_sealed_manifest` | `xi_m15_endless_ferry` | `q_v11_ch4_04_endless_ferry` | `npc_v11_shen_yan` | `node_xi_s25_ferry_warehouse_list/storage_array_rescue` · `clue_xi_s25_ferry_manifest_rescue` · `flag_xi_s25_completed` | PASS |
| `XI-S26` | `q_v11_s26_cross_boundary_echo_tuning` | `xi_m15_endless_ferry` | `q_v11_ch4_05_divided_history` + `q_v11_s22` (`claimed`) + `flag_xi_e11_*` + `flag_xi_s22_completed` | `npc_v11_ning_wei` | `node_xi_s26_phase_tuning_m14/m15` · `clue_xi_s26_cross_boundary_tuning` · `flag_xi_s26_completed` | PASS |

---

## 4. 31 项独立隐藏事件逐项实现结果（全部 `requireMapABComplete: false`，严格独立且零阻塞）

- **原著人物与历史事件（14 项：`XI-H11..H24`）**：
  - `XI-H11`（屠夫 · `M10`）、`XI-H12`（养鸡的 · `M11`）、`XI-H13`（卖假药的 · `M12`）：3 项完全独立，互不自动解锁/完成；
  - `XI-H14`（柳神 · `M10` → **`XI-DV31`**）、`XI-H15`（小塔 · `M10` → **`XI-DV32`**）：仅作战场与器物历史留影，独立呈现；
  - `XI-H16`（灭世老人 · `M12`）、`XI-H17`（苍帝 · `M11`）、`XI-H18`（鸿帝 · `M12`）、`XI-H19`（羽帝 · `M10`）、`XI-H20`（尸骸仙帝 · `M13` → **`XI-DV33`**）：按修订版外围证据与待考证口径独立实现；
  - `XI-H21`（叶凡 · `M14`）、`XI-H22`（狠人大帝 · `M14`）、`XI-H23`（无始大帝 · `M15`）、`XI-H24`（花粉帝 · `M15` → **`XI-DV34`**）：三帝独立，花粉帝独立于高原之外。
- **诡异仙帝外围记录（10 项：`XI-H29..H38`）**：分驻 `M10/M11/M12/M13`，各自拥有独立入口、旗标 `flag_xi_h29..h38_completed` 与四段观测线索，零真身/零新增 Boss。
- **诡异始祖相关外围折射记录（7 项：`XI-H39..H45`）**：分驻 `M14/M15`，统一采用「与诡异始祖相关的外围异常折射记录」及「第 1 至第 7 席仅为档案编号」口径，零境界层级、零具体身份、零本体、零高原坐标。
- 全 31 项已在 [stage_xi17_p2f2_sidequests_hidden.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2f2_sidequests_hidden.test.ts#L349-L410) 逐一实跑验证，旗标 31/31 唯一且重触发拒绝重复奖品。

---

## 5. `DV31–DV34` 唯一发放验证

- `XI-DV31`（`relic_xi_dv31_willow_branch_shadow` ← `XI-H14`）、`XI-DV32`（`relic_xi_dv32_small_pagoda_echo` ← `XI-H15`）、`XI-DV33`（`relic_xi_dv33_dark_history_mirror` ← `XI-H20`）、`XI-DV34`（`relic_xi_dv34_pollen_era_chronicle` ← `XI-H24`，批次修正为 `P2-F2`）。
- 均复用 `grantUniqueV11EraRelic` 经 `grantExplorationRewards` 唯一发放入库，`sellPrice === 0`，永久记录于 `state.aboveHeavens.xiEraRelics`，重触发绝不双发。
- `XI-DV25..DV30`、`XI-DV35..DV36`（8 件）零掉落入口，严格保持未开放状态。

---

## 6. `XI-S22` 探索度门槛验证

- 绑定 `state.exploration.secretRealmProgress['xi_m15_endless_ferry'] >= 15`，双层守卫（[`canAcceptQuest`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L944-L959) + [`isNodePrereqMet`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L183-L202)）。
- 实测：`14.99%` 时任务接取与节点执行均被拒绝（`false`），UI 正确提示 15% 门槛；达到 `15%` 后顺利接取并完成两处信标节点；`Mod OFF` 时不可接取；`XI-S26` 亦受 `XI-S22` `claimed` 约束。

---

## 7. `XI-S23` 探索轮次计数与旧档回填验证（含边界披露）

- **真实轮次生命周期实现**：仅当 Mod 开启时，[`claimRepeatablePatrol`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L1077-L1080)（非隐藏可重复巡查完成击杀指标且进入冷却前结算）与 [`triggerSecretRealmEncounter`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L1576-L1577)（V11 地图秘境遭遇结算）调用 `recordValidXiNormalExplorationRound` 使 `xiNormalExplorationRounds[mapId] += 1`。
- **防刷/防伪隔离**：M14 单次普通节点、M14 隐藏节点、离线结算（`calculateAndApplyOfflineProgress`）、未达击杀指标/冷却中的重复点击、Mod OFF 与非 M14 地图（`M15`）巡查均实测不增加 M14 轮次；同轮重领返回 `false` 不重复计数；`0/1/2` 轮均阻止接取与节点执行，第 `3` 轮完成即刻开放。
- **保守旧档回填与边界披露**：
  - 现有旧档结构中并未保存 `claimRepeatablePatrol` 的历史重复完成次数，因此 [`backfillV11CollectionsFromLegacyData`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts#L323-L351) **严禁**将 `completedNodes` 中的普通/隐藏单节点个数伪造为探索轮数（M14 仅完成数个单节点时保守回填为 `0` 轮）；
  - 仅在迁入旧档且原先缺失 `xiNormalExplorationRounds` 时，读取可客观佐证整轮完成的既有字段：`max(secretRealmEncounters[mapId], repeatablePatrolConfirmed ? 1 : 0)`，且实测多次迁移严格幂等，实时游玩过程不会二次触发旧档回填。

---

## 8. 跨图链与典藏成就复用

- 100% 复用 F1 `XI_CROSS_MAP_CHAINS`（`chain_xi_x04..x07`）与 `VOLUME11_COLLECTION_ACHIEVEMENTS`（6 项典藏成就）。
- 实测完成 P2-F2 全部 13 条支线与 4 项器物隐藏事件后，未重复触发 `XI-DV20..DV23` 跨图链奖励，亦未修改 vanilla `state.achievements` 与属性点预算。

---

## 9. Schema、六槽位、Mod 隔离与 WDCS1 验证

- `CURRENT_MOD_SCHEMA_VERSION === 9`（未升级 Schema）；
- 六槽位（`slot_1` vs `slot_2`）数据严格隔离；Mod OFF 自动剥离 `xiNormalExplorationRounds`、支线任务及线索至 `modSaves.perfect_zhetian`，Mod ON 无损恢复；
- `exportEncryptedSave` / `importEncryptedSave`（`WDCS1`）往返完整保留 `xiNormalExplorationRounds` 与 `xiEraRelics`。

---

## 10. 原著保护不变量验证

- `REALMS.length === 30`、`aboveHeavensSealed === true`、`ultimateCoreDeepSealed === true`、`playerReplacesShiHaoFinalBattle === false`、`canonUltimateTrueBodiesUntouched === true`；
- `xi_m17_ultimate_forbidden_periphery.restrictedReference === true`、`xi_m18_weird_plateau_endgame === undefined`；
- `XI_CH5_PROJECTION_NUMERICAL_ANCHOR` 保持 `0.985` / `0.035`；无任何真身战或终极核心解锁入口。

---

## 11. 全部测试的真实执行结果（`firebase@13.4.0` 环境）

| 验证项 | 命令 | 退出码 | 耗时 | 实测结果 | 结论 |
| --- | --- | :---: | ---: | --- | :---: |
| TypeScript 检查 | `npm run lint`（`tsc --noEmit`） | `0` | — | 全仓零报错 | **PASS** |
| Vite 生产构建 | `npm run build`（`vite build`） | `0` | `3.31 s` | `1794 modules` 转换成功 | **PASS** |
| P2-F2 专项回归 | `node --import tsx --test src/game/stage_xi17_p2f2_sidequests_hidden.test.ts` | `0` | `2,206.81 ms` | `4/4` 通过（`0` 失败、`0` 跳过） | **PASS** |
| XI-17 全套专项（12 suites） | `node --import tsx --test src/game/stage_xi17_*.test.ts` | `0` | `21,949.86 ms` | `81/81` 通过（`0` 失败、`0` 跳过） | **PASS** |
| 当前规则门禁 | `npm run test:current-gates` | `0` | `133,427.69 ms` | `300/300` 通过（`0` 失败、`0` 跳过） | **PASS** |
| 存档安全专测 | `npm run test:save-safety` | `0` | `4,792.40 ms` | `17/17` 通过（`0` 失败、`0` 跳过） | **PASS** |
| 历史基准守护 | `npm run test:historical-baselines` | `0` | `285.16 ms` | `1/1` 通过（`0` 失败、`0` 跳过） | **PASS** |
| 全量 26 文件回归 | `npm test` | `0` | `294,441.98 ms` | `405/405` 通过（`0` 失败、`0` 跳过） | **PASS** |

---

## 12. 历史资产 SHA-256 核验

- 已追踪 `docs/` 文件快照 `/tmp/xi17_p2_f2_docs_before.sha256`（`214` 项）实施后核验：**`214 / 214 OK`**（零篡改、零覆盖）。
- `docs/reports/STAGE18*.csv` 快照 `/tmp/xi17_p2_f2_csv_before.sha256`（`51` 项）实施后核验：**`51 / 51 OK`**（注：工作区原有历史 `STAGE18_3B1...csv` 工作区修改保留未动）。

---

## 13. Git 分支、`HEAD`、工作区及未提交变更状态

- 当前分支：`test/volume-11-xi17-p1`
- 本地 `HEAD` 与 `origin/test/volume-11-xi17-p1`：`9ad6684a6ad8d61d9a9fd9999adaf22e5cb50a20`
- `origin/main`：`a178d377a2097bb984e7f3641578e3f2fe5ff76b`（完全隔离）
- 暂存区 `git diff --cached --stat`：空（0 暂存）
- 未提交变更：12 个已修改 `src/` 文件 + 1 个新增测试 [stage_xi17_p2f2_sidequests_hidden.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2f2_sidequests_hidden.test.ts) + 本报告，严守未提交/未推送边界；`package.json` 零改动。

---

## 14. 未解决问题、风险与不在本阶段范围内的事项

- **未决 P0/P1 阻断项**：无（0 项）。
- **已披露边界**：针对 `XI-S23`（M14 ≥ 3 轮），由于旧档未记录可重复巡查的历史累次，旧档仅完成 1 次以上 M14 可重复巡查时保守回填为 1 轮（需玩家在新版再完成至多 2 轮即可达标），不伪造历史次数。
- **不在本阶段范围内**：`XI-S01..S13`、`XI-S27..S32`、`XI-H01..H10`（`DV25..30`）、`XI-H25..H28`（`DV35..36`）、`XI-H46..H48` 及第五篇/一二篇支线隐藏内容（留待 P2-F3）。
