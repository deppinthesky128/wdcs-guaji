# Stage 18.5-A｜真实玩家进程与地图数据一致性复核 — 执行摘要（Executive Summary）

- **审计阶段**：Stage 18.5-A｜Real Player Progression & Map Metadata Consistency Review
- **性质与铁律**：**严格只读复核**；**生产代码修改数 = 0**、**测试代码修改数 = 0**、**历史报告覆盖 = 0**、**Git 写入/提交/推送/部署 = 0**。
- **审计日期**：2026-12-02

---

## 一、仓库基线与遗留工作区状态

1. **Git 仓库与分支**：`deppinthesky128/wdcs-guaji`（`origin = https://github.com/deppinthesky128/wdcs-guaji.git`）@ `main`。
2. **基线 SHA 核验**：
   - 本地 `HEAD`：`8e3fea429de8bb6566b57e1b87ad4168dd4dc119`
   - 远程 `origin/main`：`8e3fea429de8bb6566b57e1b87ad4168dd4dc119`（完全一致，无落后或额外未合入提交；延续历史审计基准 `8e3fea4`）。
3. **既有工作区文件状态**：
   - `docs/reports/stage18_4/`：含 Stage 18.4 遗留的 10 份只读审计报告（未做修改）。
   - 23 个 `docs/reports/STAGE18_3*.csv` 遥测文件：由 Stage 18.4 执行 `npm test` 期间测试套件自动覆写而处于 `tracked, M` 状态；遵照最高铁律未清理/未 `checkout`，完整路径、大小及 SHA-256 已全部登记于 [STAGE18_5A_FINAL_ACCEPTANCE_REPORT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5a/STAGE18_5A_FINAL_ACCEPTANCE_REPORT.md)。
   - `src/`、`package.json`、`tsconfig.json` 及所有测试源码均保持完全干净。

---

## 二、审计范围与设计基准重申

本阶段以**「挂机放置 RPG：低操作压力、可挂机积累、渐进式突破」**为核心设计准绳，重点完成 5 项复核任务：
1. 重新审视 Stage 18.4 `ISSUE-01`（Mod ON R00–R06 模拟阵亡）；
2. 全量 123 张地图的境界解锁元数据与战力校准境界一致性审计；
3. 三大关键区专项复核：R13 灵雾山脉（`ISSUE-02`）、R16 百断山、R17/R18 鲲鹏巢与下界八域（`ISSUE-03`）；
4. R00–R18 真实合法成长路径依赖图检验；
5. Stage 18.4 问题重新分级与 Stage 18.5-B 分流决策建议。

---

## 三、核心发现与重分级总览

| 原 Stage 18.4 问题 | 本阶段复核判定 | 调整后等级 | 核心证据简述 | 后续处置建议 |
|---|---|---|---|---|
| **ISSUE-01** 前期 Mod ON R00–R06 模拟阵亡 | **`SIMULATION_ARTIFACT`** | **P2（降级为 `CONDITIONAL` 高压说明）** | 1. 游戏初始默认为 Vanilla（[`createDefaultEnabledMods`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts) -> `perfect_zhetian: false`），且 R22 前可随时切换；<br>2. `wild_rabbit`（55 HP）、采集/炼丹/打坐均为零门槛无损成长路径，死亡无经验/物品惩罚；<br>3. Stage 18.4 静力学公式漏掉主动技能与回血，误判 `D_reachable` 自己败战（实测 [`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) 27.2s 胜 `bandit_chief`）。 | **不修改前期数值**；若未来欲微调前期 Mod Pacing，需先采集 `E5` 真实玩家反馈 |
| **ISSUE-02** R13 灵雾山脉校准倒挂 | **`CONFIRMED`（类型 B：仅校准失误，解锁正常）** | **P1**（全游戏唯一） | [`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L182) 仅写 `{ requireImmortal: true }`，未显式设 `minRealmIndex: 13`。[`syncUnlockedMaps`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L156) 依 `stage === 'immortal'` 正常在 R13 解锁，但 [`getMapCalibrationRealmIndex`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L131) 回退取 `0`（R00），使 `mist_jade_dragon` 比 R12 弱 ~46×。 | **列入 Stage 18.5-B**（补 `minRealmIndex: 13`） |
| **ISSUE-03** 鲲鹏巢入口 R17 vs 校准 R18 | **`CONFIRMED`（抗死锁后的半衔接校准偏差）** | **P1** | `8e3fea4` 为解决 `MOD_REALM_EXPLORATION_GATES[18]` 突破死锁将 `kunpeng_nest` 入口合法提前至 R17，但 `globalBalanceData.ts:128` 强制至少用 R18（36.39× 血量暴涨）校准，且主线探索 `node_kp_guardian_clear` 要求 R17 击败 `kunpeng_trial_avatar`（61.31B HP），连带道树满配 `D17` 在 Mod ON 下亦在 0.8s–4.0s 被秒。 | **列入 Stage 18.5-B**（与 R17 入口平滑衔接） |
| **R16 百断山** | **规则 100% 合规，无缺陷** | **`PASS`** | R15 锁定、完成大荒 5 个主线探索后 R16 解锁，继续严守原 R17 校准基准，`worldLore` 与 UI 全部一致。 | 维持现状 |
| **下界八域 R18** | **链路畅通，前四/后四域分化合规** | **`INFO / PASS`** | `beihai_outer` → `kunpeng_core_zone` → `kunpeng_trial_sanctum` → 第二卷三主线 → `region_huang` / `region_huo` 全部稳定锚定 R18，无隐藏 R19 阻断；青/雷/魔/玄 4 域保持 R19。 | 维持现状 |
| **ISSUE-13** 3 图与功法/7 任务缺 `minRealmIndex` | **细分甄别** | **`P1` (`spirit_mist_peaks`) + `P3` (任务/功法) + `INFO` (`novice_village`, `bamboo_forest`)** | 123 图中仅 3 图缺 `minRealmIndex`，前两张属正当设计，仅 `spirit_mist_peaks` 造成实害；7 条任务和功法受前置图/前置任务保护，属静态元数据补全项。 | 任务/功法留待后续规范化（低优） |

---

## 四、总体结论：是否存在真实玩家成长路径阻断？

- **R00–R29 全路径畅通性判定**：在全游默认起步状态（Vanilla `perfect_zhetian: false`，直至 R22 可自由切换）及全游 123 张地图依赖图中（0 循环、0 缺失前置、0 前置境界倒挂）：
  - **不存在任何因材料缺失、循环依赖或成长机制断点造成的“无法推进死锁（P0）”**。
  - **前期成长循环健康**：挂机野兔（Exempt 55 HP）、五路采集、工坊炼丹锻造、静坐吐纳均可无门槛无伤累积等级/属性点/修为，死亡零惩罚撤回安全区，战力压力随时间单调消解。
  - **唯一必须优先在 Stage 18.5-B 修正的实质卡点/倒挂**：`spirit_mist_peaks`（R13 被校准为 R00）与 Mod ON 下 `kunpeng_nest`（R17 突破门控图却锁死 R18 36× 数值）。
