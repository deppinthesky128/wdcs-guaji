# Stage XII-MAP-01｜第十二卷《诡异高原》28张地图架构与内容接入实施报告

## 一、实施基线与分支隔离

- 实施分支：`test/volume-12-map-01`
- 切出基线：`origin/main`（`c795116671eca35e4986c8c38813f89dac7d8079`）
- 历史基线保护：`docs/` 原有 43 项基线与 CSV 文档保持只读零改动。

## 二、第十二卷 28 张地图与区域拓扑实现

1. **完整 28 图注册**（`src/game/data/volume12WorldData.ts` → `src/game/data/maps.ts` & `src/game/data/explorationData.ts`）：
   - **第一篇·魂河**（3图）：`xii_m01_wan_hun_ferry`、`xii_m02_jiu_qu_soul_river`、`xii_m03_counterflow_abyss`
   - **第二篇·天帝葬坑**（3图）：`xii_m04_emperor_burial_waste`、`xii_m05_myriad_emperor_mausoleum`、`xii_m06_black_coffin_sacrifice_cavern`
   - **第三篇·四极浮土**（3图）：`xii_m07_east_pole_sunken_star`、`xii_m08_four_poles_broken_plain`、`xii_m09_prison_pillar_abyss`
   - **第四篇·高原外围**（4图）：`xii_m10_grey_fog_border`、`xii_m11_eternal_sacrifice_war_plain`、`xii_m12_era_samsara_sea`、`xii_m13_huang_solitary_battle_ruins`
   - **第五篇·高原缓冲地带**（4图）：`xii_m14_ominous_infection_plain`、`xii_m15_ten_fiends_corruption_domain`、`xii_m16_jidao_severed_mountain`、`xii_m17_ancestor_slumber_gate`
   - **第六篇·高原核心**（4图）：`xii_m18_myriad_emperor_bastion`、`xii_m19_dark_stone_palaces`、`xii_m20_ancestor_slumber_court`、`xii_m21_plateau_consciousness_abyss`
   - **第七篇·黑暗祭坛**（3图）：`xii_m22_myriad_ancestor_altar_periphery`、`xii_m23_ten_ancestor_oblivion_hall`、`xii_m24_primordial_ultimate_altar`
   - **古地府独立隐藏线**（4图）：`xii_h01_netherworld_ancient_gate`、`xii_h02_dead_heavenly_city`、`xii_h03_corpse_transport_passage`、`xii_h04_samsara_source_chamber`
2. **核心拓扑与解锁门控**（`src/game/systems/questSystem.ts`、`src/game/systems/volume12System.ts`）：
   - 开启条件：`perfect_zhetian` Mod 启用 + R29 仙帝境 + 第十一卷坐标完成（`flag_v11_volume_completed` 或显化坐标结果）。
   - 三主道并进 + 全部贯通合流：魂河/葬坑/四极同步开放且彼此独立；`xii_m10_grey_fog_border` 同时校验 `xii_m03` / `xii_m06` / `xii_m09` 地图前置与三条主通道完工标记（单通或双通均严格拦截）。
   - 古地府独立性：仅由发现线索 `flag_v12_netherworld_clue_found` 开启，不计入三条主通道，也不阻塞真结局。
   - 核心区往返与终局锁定：`XII-18~21` 支持自由返回外围/缓冲/已开古地府；`XII-22` 进入不锁图；仅在 `XII-24` 主动触发 `triggerAltarFinalBattle` 时锁定跨图切换，且支持 `retreatAltarFinalBattle` 安全退出并完整保留研究进度以供重试。

## 三、机制、数值、UI 与系统不变量落地

- **R29 内部层级骨架**：严格保持 `REALMS.length === 30`，通过只读配置 `VOLUME12_R29_INTERNAL_TIERS` 与 `getR29InternalTierAdvanceReadiness()` 提供半步祭道 1–9 重及祭道境只读骨架（具体突破条件暂未冻结，真结局不会自动突破至祭道之上）。
- **十大始祖 ID 隔离**：使用 `v12_boss_ancestor_01_gaoyang` ~ `v12_boss_ancestor_10_kuihuang` 独立 ID，完全避免与 `endgameBossData.ts` 的 `JIDAO_TIER` 发生冲突；引入 `isV12PlateauEntity: true` 跳过 `applyModGlobalMonsterCalibration` 重缩放。
- **V12-T1~T3 数值锚点**：三阶武器攻击力 `1.2e22 / 6.5e22 / 4.2e23`，护甲副攻严格不超过同阶武器 `25%`，`eq_v12_t3_void_step_greaves` 采用平坦身法值 `moveSpeed: 112`。
- **第十二卷独立侵蚀与结局判定**：离线挂机侵蚀硬上限 `V12_CORRUPTION_OFFLINE_CAP = 60`（且 `XII-24` 终局独立战局开启时离线自动暂停战斗）；三结局（暂封黑暗 / 真结局重创本源 / 第七篇侵蚀 ≥95 优先坠入堕入不祥）互斥不可覆写，真结局仅解锁【三世铜棺之主】挑战前置密钥。
- **UI 与存档兼容**：新增 `src/components/Volume12View.tsx`，接入 `src/App.tsx`、`src/components/WorldMapView.tsx`、`src/components/ExplorationView.tsx`（`vol12` 分卷页签与 `v12ExploreStatBonuses` 1% 随机三维属性固化显示）；保留 Schema v9、六槽位及 `WDCS1` 加密、Mod OFF 严格隔离（退出还原至 `modSaves` 桶）。

## 四、测试与基线范围变更说明（已获前置授权）

- 按前置授权完成 V11 固定全局计数断言向分卷/基准断言迁移（保持 V1–V11 607 节点 / 128 任务 / 198 伏笔 / 118 V11 伏笔严格核验，结合 `+ VOLUME12_*` 增量校验）：
  - `src/game/engine.test.ts`、`src/game/stage_xi17_p2f2_sidequests_hidden.test.ts`、`src/game/stage_xi17_p2f3_c1_civ_tier_relics.test.ts`、`src/game/stage_xi17_p2f3_c2_ch1_ch2_side_hidden.test.ts`、`src/game/stage_xi17_p2f3_c3_ch5_side_hidden.test.ts`、`src/game/stage_xi17_p2f3_c4_full_integration.test.ts`
- `src/game/equipmentNumericalFix.test.ts`：保留非 V12 的 R29 装备 `<= 1e22 ATK / <= 1e23 maxHp` 严控，同时对 `eq_v12_*` 适用已批准的 `V12-T1~T3` 上限。
- `src/game/stage_xi17_explore_stat_reward.test.ts`：保持 V1–V10 无属性快照约束，`V11` 与 `V12` 非重复探索节点均执行 `randomStatBonusPct = 0.01`。
- `src/game/stage18_7_r4_current_realm_breakthrough.test.ts`：将卷六/卷七原著安澜禁战判定限定为 `!m.isV12PlateauEntity`，与第十二卷高原安澜两阶段机制不冲突。

## 五、本地验证实测记录

- `npm run lint`（`tsc --noEmit`）：通过（0 错误）
- `npm run build`（Vite 8.4.1 生产构建）：通过
- `src/game/stage_xii_map_01.test.ts` + 全量 `src/game/stage_xi17*.test.ts` + `src/game/globalBalance.test.ts` + `src/game/equipmentNumericalFix.test.ts` + `src/game/stage18_5b.test.ts`：**149 / 149 通过（0 失败）**
- `npm run test:save-safety`：**17 / 17 通过（0 失败）**
- `npm run test:historical-baselines`：**1 / 1 通过（0 失败）**
- `npm run test:current-gates`：**287 / 300 通过（13 失败均为 `origin/main` 既有 `43b824b` R27–R29 装备降档历史遗留，零新增第十二卷相关失败）**
