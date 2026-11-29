# 《武道长生录》Mod 第十一卷《上苍之上·诡异源头》V11-0 工程兼容性评估报告

> **归档说明**：本报告为 V11-0 只读工程兼容性评估的正式落盘版本，已由项目负责人审核通过并作为 V11-1 至 V11-7 实施基线。

## 一、核心评估基线
- Mod：`perfect_zhetian`，评估时基准 Schema：`8`（V11 升级至 `9`）
- 实时实测基线：`npm run lint` (`tsc --noEmit`) PASS；`npm test` 207 / 207 PASS
- 严守红线：30 境界体系不变、V1–V10 战斗/掉落公式不变、V9/V10 `aboveHeavensSealed: true` 不变量不变、绝不挑战/击杀/改写原著终极本尊

## 二、五项核心兼容性结论汇总

| 评估维度 | 评估前状态 | 核心根因 | 已确认实施方案 |
| :--- | :--- | :--- | :--- |
| **1. 高数值精度与显示（`5T`–`5000T`）** | 部分兼容 | JS `number` 满足 `5T..5000T`；`maps.ts:1701` `applyStage7RegularMonsterBalance` 会对常规怪自动乘 `2x/5x/10x`；部分战斗日志与界面漏用 `formatCompactCn` | V11 怪物直接并入 `MONSTERS` 绕过倍率器；统一使用 `formatCompactCn` 并增加 `Number.isFinite` 防护 |
| **2. Boss 多阶段机制与战斗系统** | 不兼容 | `MonsterDefinition`、`CombatRuntimeState`、`tickCombat` 与 `offlineSystem` 均无多阶段/护盾/无敌/技能轮转 | 新建共享确定性 `bossPhaseEngine.ts`，在线与离线共用完整多阶段模拟逻辑 |
| **3. `pityAndSupplySystem` 审计与 V11 战力校验** | 部分兼容 | 全局掉落/保底可直接复用；`auditCombatPowerCurve` 硬编码 `ratio > 22` 易对 V11 误报 `'cliff'`；供应链审计未收录 V11 | 扩展分卷战力审计策略，新建纯只读 `v11PowerAuditSystem.ts`（Sample A 锚点），注册 V11 供应链闭环 |
| **4. Mod 存档 Schema `8 → 9` 迁移与热切换** | 部分兼容 | 缺少显式版本迁移管线；V9/V10 硬编码 `aboveHeavensSealed: true` | 新建幂等 `modSaveMigration.ts`（`v8 → v9`），新增独立 `aboveHeavens` 桶字段，保留 V9/V10 `aboveHeavensSealed: true` |
| **5. 在线与离线侵蚀值（`v11Corruption`）一致性** | 不兼容复用 `darkErosion` | `darkErosion` 仅离散事件触发，无在线 Tick 与离线结算 | 新建独立 `v11CorruptionSystem.ts`，单一纯函数 `ΔC = T × R × (1 - A) × M` 接入在线 Tick 与离线 `t_retreat` 临界截断 |

## 三、已拍板的 6 项产品边界决策
1. 在线 `v11Corruption` 暴露时间 `T` 采用 **模拟时间 `dt * gameSpeed`**，与离线 `1x` 保持“单位产出承受同等侵蚀”一致；
2. 大数单位全站统一沿用 `formatCompactCn` 中文单位体系（`兆 = 1e12 = T`）；
3. 多阶段 Boss 战撤出或冷启读档重开时重置回阶段 1 满血，防止半血无敌卡死；
4. `v11Corruption` 触达 `80` 临界安全撤回 V11 安全枢纽后保留较高侵蚀值（`68`），强化安全区静养与净化仪式循环；
5. 代码层永久保留 `seaOfRealms.aboveHeavensSealed === true` 与 `ultimateAncientLand.aboveHeavensSealed === true`，仅在 V10 UI 增加动态旁注；
6. 高冷却多阶段 Boss（`respawnSec >= 60`）在单次离线结算中沿用单场完整多阶段模拟（`isSingleClearTarget`）。
