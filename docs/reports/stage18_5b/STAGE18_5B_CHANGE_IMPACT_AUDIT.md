# Stage 18.5-B｜全局改动影响与不变量保护审计报告

---

## 一、允许与实际改动边界清单

- **修改的生产文件（仅 2 个）**：
  1. [`src/game/data/maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L182)：仅新增 `minRealmIndex: 13`。
  2. [`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)：导出/修复 `getMapCalibrationRealmIndex`、`getIntraRealmMapGradient` 保守锁定及 `kunpeng_nest` 局部过渡基准函数。
- **修改的测试文件（仅 1 个新增）**：
  1. [`src/game/stage18_5b.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_5b.test.ts)。
- **未涉及模块清单**：`realms.ts`、`questSystem.ts`、`combatSystem.ts`、`offlineSystem.ts`、`statsSystem.ts`、`petXpSystem.ts`、`talentsSystem.ts`、`modSystem.ts`、`skills.ts`、`aboveHeavensWorldData.ts`、`eightRegionsData.ts`、`volume2Data.ts`、`worldLore.ts`、全部 UI 组件与全部历史报告。

---

## 二、全域保护边界逐项核验结果

| 保护模块 | 核验规则 | 实测确认状态 |
|---|---|---|
| **R00–R12 前期体系** | 玩家成长、经验曲线、属性点、装备/品质/强化倍率、普通/Boss 数值与挂机收益完全未动 | **未涉及 / 数值 0 变动**（`bamboo_forest` 亦严格保留 0.7 因子） |
| **境界体系** | 未新增境界，R00–R29 顺序、材料、Skill/Attr/Boss 门槛（含 R29 `999×3` 与重生 CD）完全未动 | **100% 保留** |
| **宠物体系** | `BigInt` 经验、曲线方案 B、属性模型 B、`SPECIAL_PET_XP_REWARDS`、R29 升级轨迹未改 | **100% 保留** |
| **天赋神通** | 全部天赋保持永久被动（`auditTalentsIntegrity().ok === true`），未改为主动技能 | **100% 保留** |
| **Mod 冻结规则** | `realmIndex <= 22` 自由切换、`>= 23` 永久冻结规则及测试全部通过 | **100% 保留** |
| **原著红线保护** | 鲲鹏五阶封印、安澜/俞陀/尸骸仙帝真身 `challengeable: false`、`aboveHeavensSealed: true`、`ultimateCoreDeepSealed: true`、`canonUltimateTrueBodiesUntouched: true`、`playerReplacesShiHaoFinalBattle: false` | **全部断言通过** |
| **V11 特殊设定** | `v11_boss_source_reflection` (`1000T = 1e15`) 与 `v11_boss_beginningless_shadow` (`5000T = 5e15`) 与独立侵蚀体系均未触动 | **全部断言通过** |
| **全 123 图隔离性** | 除修复目标 `spirit_mist_peaks` 与 `kunpeng_nest` 外，其余 **121 张地图** 在 Vanilla 与 Mod ON 下的怪物数值与校准境界 **0 变更** | **程序对比验证通过** |
