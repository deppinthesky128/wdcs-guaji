# Stage 18.7-R1｜原版 / Mod 双模式可达性与原著保护边界审查

## 1. R22–R27 双模式首领获取可达性审查

- **证据等级**：`[已通过源码证据确认]` + `[已通过测试确认]`
- **核查路径**：[bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L215-L256)、[engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L12959-L13009)

核查结论：
`R22-R28 10.3` 逐层构造合法推进态，实测在 **Vanilla（Mod 关闭）** 与 **Mod（完美遮天开启）** 两种模式下，R22 (`zhenxian`)、R23 (`jinxian`)、R24 (`taiyi`)、R25 (`daluo`)、R26 (`xianzun`)、R27 (`xianwang`) **每一档均至少存在 1 个 `mapUnlocked === true`、`checkBossAvailability().available === true` 且可合法重复挑战的对应分类首领来源**，未出现死锁或必须强行切换 Mod 才能突破的情形。

同时检查同分类多首领叠加路径：`30 * exotic_supreme_projection + 40 * anlan_projection + 29 * boss_v5_ab_remnant_commander = 99` 可直接满足真仙破金仙门槛，符合“同分类共享累加、不要求单只刷满 99 次”需求。

### 轻微观察项：`R1-OBS-02`（`P3` 非阻塞）

[`getBreakthroughBossSourcesForCategory`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L215-L256) 在过滤候选首领时，校验了 `tier === 'boss'`、`challengeable !== false`、Mod 启用态、`prereqBossId`/`prereqBossIds` 与 `map.unlockCondition.minRealmIndex <= state.realmIndex`；当玩家**所有匹配地图均未解锁**时（[`realmSystem.ts:395`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L394-L398) 退回显示 `allSources`），该函数未再单独过滤 `map.unlockCondition.prereqMapIds` 或隐藏探索揭露状态。其结果仅影响 UI 提示列表中的“需解锁【地图】挑战【首领】”按钮展示；点击该按钮仍会被 [`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L1132-L1150) 的 `unlockedMaps.includes(targetMapId)` 安全拦截至地图总览与提示 Toast，不构成越权挑战或死锁风险。

---

## 2. 原著保护边界与既有不变式核查

- **证据等级**：`[已通过源码证据确认]` + `[已通过测试确认]`

| 保护红线 | 源码实测位置与状态 | 结论 |
|---|---|---|
| 安澜 / 俞陀真实本尊 (`char_anlan` / `char_yutuo`) 不可挑战 | [warCampaignData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/warCampaignData.ts#L983-L1027)：`challengeable: false`, `attackable: false`, `farmable: false`, `showCombatPanel: false` | **无回归** |
| 异域显化真实本尊层不可挑战 | [exoticRealmSystemsData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/exoticRealmSystemsData.ts#L163-L205)：仅 `ordinary_descendant` 为 `true`，`true_sovereign` 为 `false` | **无回归** |
| 终极古地不替代石昊最终战 | [ultimateAncientLandSystemsData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/ultimateAncientLandSystemsData.ts#L977-L980)：`replacesShiHaoFinalBattle: false`，`playerReplacesShiHaoFinalBattle = false` | **无回归** |
| V9/V10 `aboveHeavensSealed`、`ultimateCoreDeepSealed` 与 V11 `canonUltimateTrueBodiesUntouched` 封印 | [seaVoyageSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/seaVoyageSystem.ts#L879-L1402)、[ultimateAncientLandSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/ultimateAncientLandSystem.ts#L1010-L1539)、[aboveHeavensSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L370-L641) 均为 `true` 且经既有测试验证 | **无回归** |
| `anlan_projection`（真仙级投影，Level 260，R24 试炼首领）定位与数值 | [maps.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L1506-L1525) 属性、掉落、名称均未修改，兜底归类 `'zhenxian'` 与既有真仙试炼身份匹配 | **无回归** |
| 鲲鹏巢五阶段与既有 `Mod` 冻结锁边界 | [stage18_5b.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_5b.test.ts) 与 [stage18_3b1_mod_realm_lock.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_mod_realm_lock.test.ts) 均实际运行通过 | **无回归** |
