# Stage 18.3-B-1-V2.1 已知问题与诚实边界登记册

> **阶段**：Stage 18.3-B-1-V2.1  
> **原则**：不擅自扩大修改范围或掩盖设计/体系边界；所有未在本阶段改动范围的问题一律实名登记、提供源码证据、等待后续专题决策。

---

## 一、已登记已知问题汇总

| 编号 | 问题名称 | 严重度 | 状态 | 源码位置 | 说明与后续建议 |
|---|---|---|---|---|---|
| `KI-01` | R00 全程开启 `perfect_zhetian` Mod 的全局校准开荒壁垒 | P1（专题数值规划） | 已核实未修改 | `src/game/data/globalBalanceData.ts`；`src/game/systems/modSystem.ts`；`src/game/stage18_3b1_v2.test.ts` L38–49；`src/game/stage18_3b1_v2_1.test.ts` L675–681 | 从 R00 起开启 `perfect_zhetian` 时，`bandit_chief` 经全局校准后 HP 与 ATK 远超原版（已于 `stage18_3b1_v2_1.test.ts` 复核 `modBandit.atk > vanBandit.atk * 2`）。严格遵守本阶段禁止改 `globalBalanceData` 约束，未做任何数值调整，需在后续专题阶段单独决策早期 Mod 校准曲线。 |
| `KI-02` | 在线与离线单场战斗过程遥测与 RNG 消耗结构性差异 | P2（契约边界） | 诚实标定为 `OUTCOME_ONLY` | `src/game/systems/combatSystem.ts`（0.05s 离散步进 `tickCombat`）；`src/game/systems/offlineSystem.ts`（`calculateAndApplyOfflineProgress` 聚合事件模拟） | 在使用同一种子的**两个独立 RNG 实例**时（`STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv`），在线每步打击/暴击/闪避消耗 `8..86` 次 RNG，而离线仅对掉落消费 `3..9` 次 RNG，且 `OfflineReport` 不输出逐击/逐帧伤害日志。两者在胜负判定、撤退保护与单杀灵兽经验（`Lv` 与 `xp` 20/20 完全一致）达成一致，但**不得虚假声称逐帧 `EXACT_MATCH`**，继续维持 `OUTCOME_ONLY` 诚实分类。 |
| `KI-03` | 地图跳转缺少统一 `engine/mapSystem` 封装函数 | P3（架构整洁） | 已登记未动非宠物代码 | `src/App.tsx` L644–652、L1165；`src/game/stage18_3b1_v2_runner.ts` L954–957 | UI 层通过校验 `unlockedMaps.includes(mapId)` -> `stopActivityIfLeavingCombatMap(state, mapId)` -> `currentMapId = mapId` 完成跨图移动。本阶段受“生产代码仅限宠物经验/升级/同步链路”约束，未新增生产 `travelToMap` 函数；Runner 内已严格复现相同的 `unlockedMaps` 门禁与 `stopActivityIfLeavingCombatMap` 清理，建议在后续架构整理阶段抽离共享 `travelToMap`。 |
