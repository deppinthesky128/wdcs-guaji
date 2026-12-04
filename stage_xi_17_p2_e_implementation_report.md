# Stage XI-17-P2-E｜第五篇《源头的回响》主线任务链深化及源码实施报告

**分支**：`test/volume-11-xi17-p1`  
**基线提交（P2-D）**：`ee9f14c086cdfcb1339e07a4dcb2d8813eb8bb8b`  
**实施日期**：2026-12-04  
**实施范围**：严格限定为《武道长生录》Mod `perfect_zhetian` 第十一卷第五篇《源头的回响》（`Ch5-01`–`Ch5-08`）、`XI-M16` 探索与三系内容、四项独立终局前置、`boss_xi_plateau_nameless_projection`（XI-15 固定数值投影挑战与 3.5% MaxHP 实机拦截）、`XI-E16` 诡异高原坐标单次幂等显现，以及六槽位 / WDCS1 / Mod 隔离与 UI 接入。未开启全卷支线扩展，未开放诡异高原或 M17 深层核心，未篡改原著终极真身封印。

---

## 一、改动文件清单

### 1.1 生产代码与组件（13 个文件）

| 文件 | 核心变更 |
| --- | --- |
| [src/game/types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) | `MonsterDefinition` 新增 [`isProjectionOnly` / `excludeFromRandomMapPool` / `excludeFromTrueBodyCodex`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L586-L591)；`ExplorationNodeDefinition` 新增 [`requiredDefeatedBossId`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L1251)；`AboveHeavensState` 新增 [`xiEndgamePrerequisites` / `xiNamelessProjectionDefeated` / `xiCoordinateManifestation`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3624-L3639)。 |
| [src/game/data/aboveHeavensSystemsData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts) | 新增 [`XI_PROJECTION_BOSS_ID`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L23) 与 [`XI_COORDINATE_RESULT_ID`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L24)（保留 [`V11_FINAL_BOSS_ID`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L21) 不变）；扩展 `chapter` 联合类型至 `1\|2\|3\|4\|5`；新增 `XI_CH5_ANOMALIES`（3 项）、`XI_CH5_FACILITIES`（4 项）、`XI_CH5_CLUE_COMPARES`（2 项）、[`XI_CH5_ENDGAME_PREREQUISITES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L1913-L1976)、[`XI_CH5_PROJECTION_NUMERICAL_ANCHOR`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L1978-L1989) 与 `XI_CH5_WORLD_EVENTS`（4 项）。 |
| [src/game/data/aboveHeavensWorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts) | 独立导出 [`XI_CH5_ENDGAME_BOSSES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts#L2262)（`VOLUME11_MONSTERS` 保持 15 尊原怪不变）；新增 13 个 M16 探索节点（总探索节点 451 → 464）与 8 条不可变 4 栏 M16 历史线索；就地深化第五篇 8 个主线任务（`q_v11_ch5_01_reach_echo_land`–`q_v11_ch5_08_source_coordinates`），落实 ALIGN-02（`flag_xi_prep_source_conclusion` 迁回 Ch5-06，Ch5-05 产出 `flag_xi_ch5_interrupted_investigation`）与 ALIGN-03（Ch5-08 绑定 `XI_PROJECTION_BOSS_ID`）。 |
| [src/game/data/maps.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts) | 在总怪物表 [`MONSTERS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L1843) 中并入 `...XI_CH5_ENDGAME_BOSSES`。 |
| [src/game/systems/modSaveMigration.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts) | 更新 `createDefaultAboveHeavensState` 与 [`cloneAboveHeavensState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts#L160-L169)，安全初始化与迁移老档缺失的 P2-E 字段。 |
| [src/game/systems/aboveHeavensSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts) | 新增 M16 探索副作用（设施恢复 / 三类异常 / 坐标节点单次封存）、[`syncXiCh5EndgamePrerequisites`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L1162)、[`getXiEndgamePrerequisiteStatuses`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L1174)、[`canChallengeXiNamelessProjection`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L1188) 及 [`recordV11CombatVictory`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L1365-L1375) 投影击退记录。 |
| [src/game/systems/explorationSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts) | 在 [`isNodePrereqMet`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L176-L185) 强制校检 `requiredDefeatedBossId`。 |
| [src/game/systems/questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) | 领取第五篇任务同步 `xiEndgamePrerequisites`、[`q_v11_ch5_08_source_coordinates`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1306-L1318) 领取时单次幂等写入 `xiCoordinateManifestation`，并将 [`XI_PROJECTION_BOSS_ID`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1397) 任务追踪导向 `aboveHeavens` 视图。 |
| [src/game/systems/combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) | `isProjectionOnly` 冷却归零以支持战败立即重试；[`checkBossAvailability`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L102-L107) 调用 `canChallengeXiNamelessProjection`；随机刷怪池排除 `excludeFromRandomMapPool`；闪避反击 / 荆棘反伤 / 受击反震等二次伤害分支全部接入 `applyV11HardMaxHitCap`；[`excludeFromTrueBodyCodex`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1187) 屏蔽本体图鉴计数。 |
| [src/game/systems/offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) | [离线挂机战斗结算](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L381-L382) 严格禁止自动讨伐 `isProjectionOnly` / `XI_PROJECTION_BOSS_ID`，且同步保护 `excludeFromTrueBodyCodex` 不入图鉴。 |
| [src/components/AboveHeavensView.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/AboveHeavensView.tsx) | 接入 Ch5 四项独立终局前置面板、独立投影挑战按钮 [`v11-challenge-nameless-projection-btn`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/AboveHeavensView.tsx#L842) 与 `XI-E16` 坐标封存状态提示。 |
| [src/components/CombatView.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/CombatView.tsx)、[WorldMapView.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/WorldMapView.tsx)、[ProgressionViews.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx) | 过滤 `excludeFromRandomMapPool` 远离常规怪表与地图池，过滤 `excludeFromTrueBodyCodex` 不计入真身怪物图鉴。 |

### 1.2 测试代码（3 个文件）

- [src/game/stage_xi17_p2e_ch5_mainline.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2e_ch5_mainline.test.ts)：新增 28 项 Ch5 专项验证用例。
- [src/game/stage_xi17_p1_topology_quests.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p1_topology_quests.test.ts)：对齐 P2-E 材料供给、Ch5 线索比对、M16 异常推进与 `XI_PROJECTION_BOSS_ID` 终局目标。
- [src/game/stage_xi17_p2d_ch4_mainline.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2d_ch4_mainline.test.ts)：将总探索节点断言更新为 `EXPLORATION_NODES.length === 464`。

---

## 二、核心设计与验收映射（E-01 – E-15）

### 2.1 第五篇八阶段主线与 M16 实体映射

- **阶段序列（复用 P1 既有 ID，保持 `[6,7,7,7,8] = 35` 条主线不变）**：
  1. `q_v11_ch5_01_reach_echo_land`（Ch5-01 · 初抵 M16，建联合营地 `node_xi_m16_outer_arrival_camp`）
  2. `q_v11_ch5_02_gather_history`（Ch5-02 · 《上苍外围历史总考》`XI-E13` → 前置一 `flag_xi_prep_history_audit`）
  3. `q_v11_ch5_03_anomaly_comparison`（Ch5-03 · 五区段跨区异常对照 → 前置二 `flag_xi_prep_anomaly_matrix`）
  4. `q_v11_ch5_04_observation_system`（Ch5-04 · 恢复 4 座 M16 外围设施 `XI-E14` → 前置三 `flag_xi_prep_facility_restored`）
  5. `q_v11_ch5_05_interrupted_survey`（Ch5-05 · 中断调查与蚀痕会收束 → **`flag_xi_ch5_interrupted_investigation`**，落实 ALIGN-02）
  6. `q_v11_ch5_06_unpassable_boundary`（Ch5-06 · 不可越过边界检验 → 迁回 **`flag_xi_prep_source_conclusion`** 与 `flag_xi_m17_boundary_confirmed`，M17 仍保持 `restricted_reference`）
  7. `q_v11_ch5_07_plateau_echo`（Ch5-07 · 四前置全齐后在线手动启动外围观测体系，`flag_xi_e15_projection_descended`）
  8. `q_v11_ch5_08_source_coordinates`（Ch5-08 · 击败 `XI_PROJECTION_BOSS_ID`，完成 `node_xi_m16_manifest_plateau_coords` 并触发 `XI-E16` 坐标单次显现）
- **M16 三系内容清单**：
  - **13 个 M16 探索节点**：`node_xi_m16_outer_arrival_camp`、`node_xi_m16_outer_obs_ruins`、`node_xi_m16_history_convergence_desk`、`node_xi_m16_five_band_anomaly_matrix`（已移除 `repeatable` 以保证调查完成态收敛）、`node_xi_m16_restore_main_array`、`node_xi_m16_restore_history_core`、`node_xi_m16_restore_echo_calibrator`、`node_xi_m16_restore_archive_aggregator`、`node_xi_m16_interrupted_logs`、`node_xi_m16_scar_cult_remnant_clash`、`node_xi_m16_boundary_audit_pillar`、`node_xi_m16_activate_obs_system`、`node_xi_m16_manifest_plateau_coords`（含 `requiredDefeatedBossId: XI_PROJECTION_BOSS_ID`）。
  - **8 条不可变 4 栏线索**：`clue_xi_m16_echo_land_initial`、`clue_xi_m16_grand_history_audit`、`clue_xi_m16_five_band_anomalies`、`clue_xi_m16_obs_system_restored`、`clue_xi_m16_interrupted_investigation`、`clue_xi_m16_unpassable_boundary`、`clue_xi_m16_nameless_projection_event`、`clue_xi_m16_plateau_coordinates_record`。
  - **2 条线索比对**：`compare_xi_ch5_grand_history`、`compare_xi_ch5_anomaly_matrix`；**3 类异常**：`anom_xi_m16_source_resonance`（spatial）、`anom_xi_m16_broken_record_gap`（historical）、`anom_xi_m16_boundary_interference`（sealing）；**4 座外围设施**：`xi_fac_m16_obs_main_array`、`xi_fac_m16_history_record_core`、`xi_fac_m16_echo_calibrator`、`xi_fac_m16_archive_aggregator`。

### 2.2 四项独立终局前置与 XI-15 无名投影实机机制

1. **独立可追踪四前置**（Missing ANY 1 均阻断 Ch5-07 接取与 `canChallengeXiNamelessProjection`）：
   - 前置一：`history_total_review`（`flag_xi_prep_history_audit`，Ch5-02）
   - 前置二：`cross_region_anomaly_comparison`（`flag_xi_prep_anomaly_matrix`，Ch5-03）
   - 前置三：`ancient_observation_system_restored`（`flag_xi_prep_facility_restored`，Ch5-04）
   - 前置四：`source_investigation_conclusion`（`flag_xi_prep_source_conclusion`，Ch5-06）
2. **独立投影隔离与 XI-15 数值锚点**：
   - 保留 `v11_boss_source_reflection`（HP `1e15`）及 `VOLUME11_MONSTERS`（15 尊基准怪物）毫发无伤，避免破坏 Stage 18.5-B 回归。
   - 新增 `boss_xi_plateau_nameless_projection` 独立锁定 `hp: 5e23`、`atk: 1.2e22`、`def: 4.5e22`、`critDmgReduction: 0.985`、`v11HardMaxHitPct: 0.035`、`respawnSec: 0`、`isProjectionOnly: true`、`excludeFromRandomMapPool: true`、`excludeFromTrueBodyCodex: true`、`excludeFromBossCategory: true`。
   - **实机战斗验证**：在 [`stage_xi17_p2e_ch5_mainline.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2e_ch5_mainline.test.ts#L259-L281) 子测试 16（0.01s 步进 `tickCombat`）实测中，主攻、闪避突刺、反击与反伤等所有伤害分支单次命中严格 `≤ 1.75e22`（3.5% MaxHP），击退投影至少需 29 次有效受击；战败后四项前置、线索与设施完整保留且支持即刻重试；离线结算绝不自动启动投影挑战。
3. **`XI-E16` 坐标显现与原著红线**：
   - `node_xi_m16_manifest_plateau_coords` 在未击退投影前严格锁定，击退后开放，领取 `q_v11_ch5_08_source_coordinates` 时一次性幂等写入 `result_xi_e16_weird_plateau_coordinates` 与 `flag_xi_e16_plateau_coords_manifested`。
   - 全程不解锁诡异高原地图、不开放 M17 深层核心、严格保留 `canonUltimateTrueBodiesUntouched = true` 及前卷核心封印字段（`V9/V10 aboveHeavensSealed`、`ultimateCoreDeepSealed`、`playerReplacesShiHaoFinalBattle === false`）。

---

## 三、测试、构建、类型与资产完整性核验

### 3.1 自动化测试汇总

| 检查项 | 命令 | 结果 | 说明 |
| --- | --- | --- | --- |
| 第五篇专项测试 | `node --import tsx --test src/game/stage_xi17_p2e_ch5_mainline.test.ts` | **28/28 通过（0 失败）** | 覆盖 Ch5 主线、四前置、XI-15 实机 3.5% 上限、怪池/图鉴/离线隔离、Mod OFF/ON、六槽位、WDCS1、老档迁移与 SSR |
| XI-17 全套 + 18.5-B | `node --import tsx --test src/game/stage_xi17_*.test.ts src/game/stage18_5b.test.ts` | **75/75 通过（10 suite，0 失败）** | `P0`/`P0-R1`/`P1`/`P2-A..E` 与 Stage 18.5-B 全绿 |
| 存档安全专测 | `npm run test:save-safety` | **17/17 通过（2 suite，0 失败）** | `stage18_6b0_save_safety` + `stage18_8_six_slot_saves` |
| 历史基准守护 | `npm run test:historical-baselines` | **1/1 通过（0 失败）** | 45 份 Stage 18.3 CSV 结构与只读隔离校验 |
| 当前规则门禁 | `npm run test:current-gates` | **55/56 通过，1 项环境依赖失败** | `src/game/engine.test.ts` 因容器 `node_modules/` 缺少 `firebase` 包报 `ERR_MODULE_NOT_FOUND`；其余 7 份门禁测试 55 项全数通过 |
| 全量回归测试 | `npm test` | **160/161 通过，1 项环境依赖失败（0 skipped）** | `src/game/engine.test.ts` 因容器缺少 `firebase` 包在加载 `src/services/leaderboardService.ts` 时报 `ERR_MODULE_NOT_FOUND`；其余 25 个测试文件共 160 项全部通过（含历史基准、宠物 BigInt、B35-R1/R2、18.5-B、18.7-R4、18.6-B0、18.8 六槽位） |

### 3.2 TypeScript / Lint / Build 环境说明

- 本离线容器 `node_modules/` 中未安装 `firebase` 包：
  - `npm run lint`（即 `tsc --noEmit`）仅在 `src/services/firebase.ts`（L1–3）与 `src/services/leaderboardService.ts`（L1/12/134/135/151/152）报 9 条 `Cannot find module 'firebase/*'` / 衍生隐式 `any` 错误；**全部 `src/game/` 与 `src/components/` 修改及现有业务代码零 TS 错误**。
  - `npm run build`（即 `vite build`）在 Rollup 打包阶段同样仅因 `src/services/leaderboardService.ts` 导入 `"firebase/auth"` 未解析而终止（前序 1776 模块转译完成）。
- 上述 `firebase` 缺失为容器依赖既定环境差异，非本次 Stage XI-17-P2-E 引入问题。

### 3.3 只读资产 SHA-256 与工作区核验

- `sha256sum -c --quiet /tmp/xi17_p2e_docs211_sha256.txt`：**211 / 211 OK**（P2-D 既有 211 份 `docs/` 文件无一修改）。
- `sha256sum -c --quiet /tmp/xi17_p2e_csv45_before.txt`：**45 / 45 OK**（45 份历史基准 CSV 文件无一修改或测试污染）。
- 当前仅改动工作区，**未执行任何 `git commit`、`git merge main` 或 `git push`**。
