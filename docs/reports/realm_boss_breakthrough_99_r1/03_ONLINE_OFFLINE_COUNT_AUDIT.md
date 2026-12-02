# Stage 18.7-R1｜在线与离线击杀计数一致性审查

## 1. 在线战斗与离线挂机统一入口核查

- **证据等级**：`[已通过源码证据确认]` + `[已通过测试确认]`
- **核心文件**：
  - [bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L151-L169)
  - [combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1115-L1117)
  - [offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L860-L864)

### 实现核查

1. 两端已删除各自维护的 6 键零散逻辑，统一调用 [`recordBossCategoryKill(state, monster, count)`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L151-L169)。
2. `recordBossCategoryKill` 执行链路：
   - 对 `count` 调用 `sanitizeBossKillCount`（非有限数字或 `<= 0` 直接归 0 并提前返回，正数向下取整）。
   - 调用 `resolveBossCategory(monster)`，未映射或非 Boss 直接提前返回，**不产生副作用**。
   - 调用 `ensureBossCategoryKills(state)` 确保 10 键全部合法后执行累加。

---

## 2. 防重复计数与异常场景审查

| 风险场景 | 源码验证结果 | 状态 |
|---|---|---|
| 在线单次击败 Boss 后同一波次多余 tick / 冷却期空转 | 仅在 `handleMonsterDefeated` 内触发 1 次，多余 `tickCombat` 不再重复计数 | `[已通过测试确认]` |
| 在线挑战 Boss 失败（玩家阵亡撤退） | 不进入 `handleMonsterDefeated`，计数保持 0 | `[已通过测试确认]` |
| 离线连续调用 `calculateAndApplyOfflineProgress`（未重启战斗活动） | 首领退场后活动切换或进入冷却，第二次立即结算 `kills = 0`，不重加 | `[已通过测试确认]` |
| 离线非战斗模式（如修炼/采集） | `recordBossCategoryKill` 仅在离线战斗分支 `kills > 0` 路径执行 | `[已通过源码证据确认]` |
| 非 Boss 怪物（`normal` / `elite` / `treasure`） | `resolveBossCategory` 返回 `undefined`，零污染 | `[已通过测试确认]` |
| 数值边界（如极小数 / NaN / 负数） | `sanitizeBossKillCount` 拦截至 0；注：若外部传入极端超大有限值（> `MAX_SAFE_INTEGER`）仅靠 `Number.isFinite` 未设上限截断，正常游戏流程无影响（`P3` 可忽略） | `[已通过源码证据确认]` |

---

## 3. [App.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx) 离线结算落盘与状态回滚审查

核查路径：[App.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L595-L699)、[App.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L1204-L1222)

- 页面启动离线补偿与标签页重新激活（`visibilitychange`）均对状态执行 `structuredClone` 后计算 `calculateAndApplyOfflineProgress`，随后立即经 `persistIfFormal(next, { syncReactState: false })` 走 `guardedSaveGameToStorage` 写盘，并根据持久化结果同步更新或回滚 `lastSavedAt`、`latestStateRef` 与 React 状态。
- 未见 Stage 18.6-B0-R1 曾出现过的“先更新内存后写盘失败导致 `lastSavedAt` 前移或重复结算”风险。
- 实际浏览器真机切后台 / 强杀标签页并发时序属于 `[尚未验证]` 边界（静态路径逻辑完备）。

**结论**：在线与离线计数逻辑同源等价、无重复计数路径，亦无突破/切图/Mod 开关清零风险。
