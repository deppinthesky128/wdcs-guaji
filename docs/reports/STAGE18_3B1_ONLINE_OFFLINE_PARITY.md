# Stage 18.3-B-1 第二步交付 5：在线与离线一致性验收报告 (`ONLINE_OFFLINE_PARITY`)

- **验证日期**：2026-11-30
- **一致性架构保证**：在线 [`combatSystem.ts#L203, L246, L368`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L203) 与离线 [`offlineSystem.ts#L307`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L307) 均通过同一出口 [`getDisplayMonster`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L380-L387) 读取 Boss 属性，因此 B1-1 新增的 `jidao` 与 `beyond_jidao` 校准值在在线、离线与 UI 界面三端 100% 比特级一致。

---

## 一、全场景在线 vs 离线胜负对照汇总

| 校验组别 | 覆盖样本 | 在线结果 (`tickCombat`) | 离线结果 (`calculateAndApplyOfflineProgress`) | 一致率 | 所属测试 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **R28 裸甲对照（无新防具）** | `end_quasidi_1 / 5 / 10`, `special_boss_mieshi`（含 0HP 药水校验） | `RETREAT @ 0.60s`（0 消耗药水） | `retreatedSafely = true, kills = 0`（0 消耗药水） | **100%** | `stage18_3a.test.ts` Test 3 & 4A、`stage18Audit.test.ts` Test 10 |
| **R28 B1-2 12 套合法构筑** | `4 档 × 3 流派 × (Q1 / Q10 / 灭世老人) = 36` 组 | `36 / 36 WIN`（T1 开荒 Q10 `0.70s` 硬吃 1 击反杀） | `36 / 36 WIN` (`kills = 1`, `retreatedSafely = false`) | **100%** | `stage18_3b1.test.ts` Test 5 & 6、`stage18_3a.test.ts` Test 4A |
| **R29 仙帝域回归** | `special_boss_corpse_emperor`, `end_xiandi_10` | `WIN` | `WIN` (`kills = 1`) | **100%** | `stage18Audit.test.ts` Test 10、`stage18_3a.test.ts` Test 4B |
| **祭道毕业 3 流派（B1-1 方案 B）** | `blade / sword / five_elements` vs `end_jidao_10` (`4.80e37 HP`) | `3 / 3 WIN`（多回合 `> 1.0s`） | `3 / 3 WIN` (`kills = 1`) | **100%** | `stage18_3b1.test.ts` Test 3 |
| **祭道之上开荒 3 流派（B1-1 方案 B）** | `blade / sword / five_elements` vs `beyond_dao_1 / beyond_dao_10` (`8.00e41 HP`) | `WIN`（`B10 >= 5.0s, >= 15p, >= 3` 次功法回血） | `WIN` (`kills = 1`) | **100%** | `stage18_3b1.test.ts` Test 3、`stage18_3a.test.ts` Test 4C |
| **R00–R27 非 V11 既有 ≤5% 误差带** | 5 个跨境界代表性首领（`R00 / R17 / R19 / R22 / R27`） | 实测在线 DPS | 实测离线 `0.94× / 1.06×` 击杀边界 | **100%** | `globalBalance.test.ts` Test 9、`stage18Audit.test.ts` Test 4 & 8 |
| **V11 多阶段首领隔离** | 全部 15 只诡异实体与双核心多阶段首领 | 与 V11-R2 验收基线零漂移 | 与 V11-R2 验收基线零漂移 | **100%** | `engine.test.ts` Test 221、`stage18_3b1.test.ts` Test 2 |

---

## 二、结论

1. Stage 18.3-A 离线主步进与在线战斗时序未作任何代码修改，所有新增的 B1-1 首领校准与 B1-2 R28 防具在在线与离线引擎下均保持 **100% 胜负一致**。
2. 既有 V11 `bossPhaseEngine.ts#L349, L418` 多阶段 0HP 吃药例外按红线要求保留未动，仅登记于风险表。
