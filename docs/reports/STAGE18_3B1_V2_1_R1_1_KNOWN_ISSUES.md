# Stage 18.3-B-1-V2.1-R1.1 已知问题与诚实边界登记册

> **阶段**：Stage 18.3-B-1-V2.1-R1.1  
> **原则**：严格遵守宠物冻结约束与最小改动范围；既有边界维持登记，R1.1 新发现或已修正项实名写清。

---

## 一、R1.1 已闭环修正项

| 编号 | 修正事项 | 对应文件 | 修正摘要 |
|---|---|---|---|
| `R1.1-FIX-01` | 报告铜钱净增加笔误 | `docs/reports/STAGE18_3B1_V2_1_R1_FINAL_ACCEPTANCE_REPORT.md` | 将 `+72376486086`（误把期末余额当作净增量）修正为与 CSV 55 行一致的 `+72376386086`（`100,000 + 72,376,386,086 = 72,376,486,086`），并追加 R1.1 修订记录。 |
| `R1.1-FIX-02` | 宠物 `Lv.1→Lv.99` 累计经验估算错误 | `docs/reports/PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md` | 将估算值 `约 7.63e6 XP` 替换为经源码 `xpForPetLevel` 逐级累加并通过 `grantActivePetXp` 实测验证的精确值 **`8,874,257 XP`**，明确单级函数与满级封顶差异。 |
| `R1.1-FIX-03` | 宠物 `owned` 键与内部 `id` 不一致缺少清理保护 | `src/game/systems/questSystem.ts`（`normalizePetsState` & `setActivePet`）；`src/game/stage18_3b1_v2_1_r1_1.test.ts` | 收紧归一化与出战校验，拒绝并清理 `rawPet.id !== key` 或非法/空串 `id` 记录，并在 `setActivePet` 入口即执行归一化清理坏 `activePetId`；配套 6 项专项边界测试（Test A–F）全部通过。 |

---

## 二、既有已知问题与冻结边界追踪（延续自 R1）

| 编号 | 问题名称 | 状态 | 源码位置 | 详细描述与影响范围 |
|---|---|---|---|---|
| `KI-01` | R00 全程开启 `perfect_zhetian` Mod 的全局校准壁垒 | 维持未改动（超出范围） | `src/game/data/globalBalanceData.ts`；`src/game/systems/modSystem.ts` | 从 R00 全程开 Mod 在 R2→R3 会遇到强化版 `bandit_chief`；不影响 R27 之后与 R28 开荒防具及 Q1–Q10 验收。 |
| `KI-02` | 在线与离线战斗过程遥测及 RNG 消耗差异 | 维持 `OUTCOME_ONLY` | `src/game/systems/combatSystem.ts`；`src/game/systems/offlineSystem.ts` | 在线按 0.05s 步进消费 RNG，离线按击杀模型消费统计 RNG；胜负与单杀宠物经验同种子矩阵一致，保持诚实区分。 |
| `KI-03` | 跨地图移动缺乏统一引擎级 `travelToMap` 包装函数 | 维持未改动（非本轮 scope） | `src/App.tsx`；`src/game/stage18_3b1_v2_runner.ts` | UI 与 Runner 各自串联地图解锁校验、离开战斗地图停挂与切换逻辑，留待非冻结期重构。 |
| `KI-04` | 高境界 Boss 经验造成宠物快速到达 `Lv.99` | **冻结期保留（待后续策划）** | `src/game/systems/questSystem.ts` (`MAX_PET_LEVEL = 99`, `grantActivePetXp`)；`PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md` | R28 击杀经验按 `0.5` 给予出战灵兽可直接从 `Lv.1` 突破 `8,874,257 XP` 直达 `Lv.99`；遵照冻结决定未修改公式/比例/上限。 |
| `KI-05` | 离线/全链路事件中部分次要非目标物品与内部计数未逐一拆行 | 维持台账透明披露 | `src/game/stage18_3b1_v2_1_r1.test.ts` (`R1-LEDGER-01`) | `STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv` 对 13 个目标物品、灵石及铜钱实现 **100% 守恒**；宗门贡献、成长 XP 槽位及随机副产物按原设计通过状态哈希或说明追踪。 |
