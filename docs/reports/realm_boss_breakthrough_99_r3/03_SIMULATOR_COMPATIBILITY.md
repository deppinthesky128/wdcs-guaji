# Stage 18.7-R3｜历史顺序推演器能力与新规则兼容性审计

> 审计对象：[stage18_3b1_v2_runner.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts)（`runStage18_3b1_V2RealProgression`）及 [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L850-L920) 推进循环。

---

## 1. 推演器真实系统支持能力矩阵

| 系统能力 | 状态 | 源码事实与位置（[stage18_3b1_v2_runner.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts)） |
|---|---|---|
| 地图进入与同步解锁 | **已支持** | 调官方 `syncUnlockedMaps(state)` 与 `state.unlockedMaps.includes(mob.mapId)` 门控（`L664`, `L1057`） |
| 怪物刷新与 Boss 冷却 | **已支持** | 战前调 `checkBossAvailability(state, mob, Date.now())`；若未冷却完成，利用 `advanceClockMs((respawnRemainingSec + 2) * 1000)` 显式推进虚拟时钟等待复活（`L666-669`） |
| Boss 挑战与真打实算 | **已支持** | `fightMonsterOnce` 真实调用 `startCombatActivity` + `tickCombat(state, 0.05, rng)` 逐帧结算战斗，绝不用公式伪造胜负（`L657-755`） |
| 离线战斗挂机模拟 | **已支持** | `grindUnlockedMobsOffline` 调用 `startCombatActivity(..., true)` + `calculateAndApplyOfflineProgress`（`L1160-1182`），`isQBoss` 对离线并行对照（`L691-705`） |
| Boss 击杀分类统计 | **通过生产调用间接支持** | 因直接运行真实 `tickCombat` 和 `calculateAndApplyOfflineProgress`，`combatSystem` 与 `offlineSystem` 内部**确实触发**了 `recordBossCategoryKill`（实测到 R22 时已真实记录 `zhenxian: 43`）；**但推演器自身不知道存在 99 杀阶段门槛，未主动规划刷满 99 次** |
| 突破条件校验与执行 | **已支持** | 显式调用官方 [`checkBreakthroughRequirements`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L1515) 与 [`attemptRealmBreakthrough`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L1517) |
| 多境界按规则刷够首领再破境（R22–R28） | **未支持** | 第 `1379-1404` / `1483-1503` 行仅在 `req.trialBossId && !defeatedBosses.includes(req.trialBossId)` 时击杀试炼 Boss 1 次；对 `req.requiredBossCategoryKills` 完全没有刷榜循环（`R23`, `R25` 更连 `trialBossId` 都没有） |
| 多境界连续推进到 P7 (R28) | **部分支持** | `R00 -> R22` 畅通无阻；卡死在 `R22 -> R23`（缺 `99 - 43 = 56` 次真仙首领击杀），因此后续 `R23 -> R28` 亦中断 |

---

## 2. 七项关键兼容性问题专项回答

1. **是否绕过真实战斗系统直接推进境界？—— 否**。全程走 `startCombatActivity` + `tickCombat` + `attemptRealmBreakthrough`。
2. **是否直接修改 `realmIndex`？—— 否**。`state.realmIndex` 严格由 `attemptRealmBreakthrough` 递增。
3. **是否使用模拟数据预置击杀次数？—— 否**。`runStage18_3b1_V2RealProgression` 全程零注入（甚至未预置 `bossCategoryKills`，`43` 次纯粹来自获取材料/试炼时的真杀实算）。
4. **是否通过简化公式生成击杀结果？—— 否**。逐 0.05s `tickCombat` 真打实算，离线对照走生产 `offlineSystem`。
5. **是否遗漏 Boss 冷却时间？—— 否**。`fightMonsterOnce` 检查 `checkBossAvailability` 并如实通过虚拟时钟推进等待 `respawnRemainingSec + 2` 秒；正因尊重冷却，若仅补刷 56 次或从头补 6×99 次，虚拟时钟需配合跨越多轮冷却周期。
6. **是否遗漏在线与离线计数差异？—— 否**。两者在生产均统一经过 `recordBossCategoryKill`，推演器若在 R22–R27 刷首领同样可真实累加。
7. **是否把普通怪或不可挑战 Boss 当作有效来源？—— 否**。`grindUnlockedMobsOffline` 仅刷普通怪（提升经验等级），且生产 `resolveBossCategory` 严格屏蔽普通怪，故不会虚增 `bossCategoryKills`。

---

## 3. 核心结论

历史推演器的**真实性与规范性设计完全合格**；它唯一缺失的只是对 Stage 18.7 新增字段 `nextRealm.breakthroughReq.requiredBossCategoryKills` 的“阶段循环补刷”逻辑：当 `R22 -> R28` 目标境界存在 `requiredBossCategoryKills` 门槛时，它目前只在缺乏丹药或首通 `trialBossId` 时打 BOSS，打完 1 次/集齐丹药后便立刻尝试 `attemptRealmBreakthrough`，从而合理地被新机制阻断。
