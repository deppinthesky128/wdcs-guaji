# Stage 18.3-B-1-V2.1 最终验收报告

> **阶段名称**：Stage 18.3-B-1-V2.1（真实成长路径证据闭环修正 + 宠物出战成长缺陷修复）  
> **目标分支**：`test/stage18-3b1-v2-real-progression`（`main` 未合并，严格保持在 `43960a3`）  
> **阶段状态**：**全部目标已完成，待人工验收（已停止推进至 B1-3）**

---

## 一、核心目标达成核查表

| 验收条目 | 目标要求 | 交付证据与实测结论 | 结论 |
|---|---|---|---|
| 1. 宠物出战升级缺陷修复 | 出战宠物在线战斗与离线挂机均能正确获得经验并升级；未出战获 0 XP；收回/重出战/存档兼容无损 | `questSystem.ts` (`xpForPetLevel` / `grantActivePetXp` / `setActivePet` / `normalizePetsState`) + `combatSystem.ts` + `offlineSystem.ts` + `saveSystem.ts` + `App.tsx`；`PET-01..10` 10/10 PASS + Chrome E2E 实测 PASS | **PASS** |
| 2. V2 Runner 正式入口闭环 | 清除直接写 `state.activity` 专修与 `activePetId` 绕过；补强地图移动清理与 `P0/P2` 宠物归因 | 已替换为 `startImmortalBranchTraining`、`setActivePet`、`startCombatActivity` 与 `stopActivityIfLeavingCombatMap` + `unlockedMaps` 校验；`PET-07` 独立证明干净从零解锁->出战->升级 | **PASS** |
| 3. 资源台账与 `hashState` 完整性 | 补齐 NPC 商店、货币、灵兽、失败 fail-fast 与全状态规范 SHA-256 | `acquireItemReal` 增加 `NPC_SHOP_BUY` 与 `RESOURCE_ACQUIRE_FAIL` 阻塞；`hashState` 覆盖 25+ 子系统并通过 17/17 敏感度及排序不变性校验 | **PASS** |
| 4. 在线/离线独立同种子 RNG 实证 | 同初始随机种子构建两个独立 RNG 实例，不复用游标，诚实区分过程与结果一致性 | 5 组随机种子 × 2 目标 + R28 `Q1..Q10` 共 20/20 `outcomeMatch=true`、20/20 单杀灵兽成长 1:1 匹配，诚实标注 `OUTCOME_ONLY` | **PASS** |
| 5. R00 Mod 校准墙与边界登记 | 不改数值与校准表，诚实登记已知问题 | `KI-01`、`KI-02`、`KI-03` 全部登记于 `STAGE18_3B1_V2_1_KNOWN_ISSUES.md` | **PASS** |
| 6. 历史成果零破坏与零扩权 | 保留 263 项历史测试、保留 V2 既有报告及 CSV、不改动非宠物游戏数值、不合并 `main` | `npm test` **273 / 273 PASS**（263 历史 + 10 V2.1）；`npm run lint` PASS；`npm run build` PASS；9 份 `STAGE18_3B1_V2_1_*` 交付物齐全 | **PASS** |

---

## 二、九份阶段交付物清单

1. `docs/reports/STAGE18_3B1_V2_1_PET_GROWTH_FIX_REPORT.md`
2. `docs/reports/STAGE18_3B1_V2_1_PROGRESSION_AUDIT.md`
3. `docs/reports/STAGE18_3B1_V2_1_FAILURE_ANALYSIS.md`
4. `docs/reports/STAGE18_3B1_V2_1_KNOWN_ISSUES.md`
5. `docs/reports/STAGE18_3B1_V2_1_TEST_REPORT.md`
6. `docs/reports/STAGE18_3B1_V2_1_FINAL_ACCEPTANCE_REPORT.md`
7. `docs/reports/STAGE18_3B1_V2_1_PET_GROWTH_RESULTS.csv`
8. `docs/reports/STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv`
9. `docs/reports/STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv`

---

## 三、阶段停止声明

Stage 18.3-B-1-V2.1 所有修复、验证与报告交付均已收口在测试分支 `test/stage18-3b1-v2-real-progression`，`main` 分支未被改动，未触发任何部署或双仓同步，未进入 B1-3。等待人工验收指令。
