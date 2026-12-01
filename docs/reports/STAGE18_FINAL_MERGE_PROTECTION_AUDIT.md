# Stage 18.3-FINAL｜合并后业务边界、Mod 隔离、原著与 V11 保护专项审计报告

本报告基于合并入 `main`（Merge Commit `8ee1bb52fb014f7fade871429e4e3a6b9fca2677`）后的真实主干代码进行静态核对与自动化回归验证。

---

## 1. R29 突破门槛与境界体系审计（第 三.C / 五.2 节）

- **权威配置核实**（[`src/game/data/realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L816-L830)）：
  - `REALMS[29].id === 'ascend_immortal_emperor'`
  - `requiredBossCategoryKills = { xianzun: 999, xianwang: 999, quasidi: 999 }`
  - `cultivationXp = 1000000000000000000`（`1e18`）、`pill_immortal_emperor ×1`（炼丹配方仍保持三项 `99,999` 专属材料未动）、`requireAllGatheringMax = true`、`requireAllCombatAndImmortalSkillsMax = true`、`minEx3Talents = 10`、`minUexTalents = 1`、`trialBossId = 'corpse_emperor_remnant'` 全部保持不变。
- **其他境界零波及**：`REALMS[0..28]` 的 `requiredBossCategoryKills` 均为 `undefined`，R00–R28 突破条件零变化。
- **独立 AND 逻辑**：[`realmSystem.ts:checkBreakthroughRequirements`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L379-L395) 逐项判断 `cur >= reqCnt`，三项必须各自达到 `999`，不存在三项合计漏洞，亦不存在任何覆盖回 `99,999` 的残留逻辑。

---

## 2. 宠物经验与属性成长保护审计（第 三.A / 五.3 节）

| 核查项 | `main` 主干实装位置 | 状态 |
|---|---|---|
| 运行时 `PetInstance.xp: bigint` & 十进制持久化 | [`types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L838)、[`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L274-L292) | **保持一致** |
| 旧 Number / 科学计数法迁移与精度溯源 | [`petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) | **保持一致** |
| 超上限（`> 10^60 - 1` / `> MAX_SAFE_INTEGER` 等级）fail-closed | [`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L294-L310)、[`petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) | **保持一致** |
| 动态宠物等级上限（`<= state.level`）& 溢出保留 + 批量追赶 | [`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L245-L315) | **保持一致** |
| 经验曲线方案 B + `<=500` 精确求和 + `>500` EM + 16 步有界修正 | [`petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) | **保持一致** |
| Model B 四维渐近成长（面板/在线/离线同源 `computePetBonuses`） | [`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L315-L600) | **保持一致** |
| R29 11 名特殊首领 `petXpReward` & 普通怪默认 50% & 在线/离线同入口 | [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L568-L580)、[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L951)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L811) | **保持一致** |

---

## 3. Mod 境界冻结、原著边界与 V11 保护审计（第 三.B / 三.D / 五.4 节）

| 保护项 | 规则要求 | `main` 核查结果 |
|---|---|---|
| **Mod 境界冻结（方案 B）** | `realmIndex <= 22` 自由切换；突破入 `23`（金仙）永久冻结 `frozen_enabled` / `frozen_disabled`；历史存档优先保留既有冻结记录 | [`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts) `lockAfterRealmIndex === 22`，单测与 Chrome E2E 双重验证 **PASS** |
| **原版隔离（Mod OFF）** | 未开启 `perfect_zhetian` 时零跨界文本/装备/地图/怪物泄露 | 全套隔离单测 **PASS** |
| **鲲鹏五阶封印** | 最高开放至 4 阶，第 5 阶封印不可突破 | `checkKunpengNextStage().canAdvance === false` **PASS** |
| **安澜 / 俞陀 / 仙王真身 / 尸骸仙帝真身保护** | 严禁挑战真身，仅保留投影试炼或古史远观考证 | 全怪表无安澜真身与俞陀，`corpseEmperorTrueFormChallengeable === false`，V8/V9/V10 诊断全 `pass` |
| **四大原著封印布尔常量** | `aboveHeavensSealed: true`、`ultimateCoreDeepSealed: true`、`playerReplacesShiHaoFinalBattle: false`、`canonUltimateTrueBodiesUntouched: true` | 在 V9 `seaOfRealms`、V10 `ultimateAncientLand`、V11 `aboveHeavens` 及迁移器 [`modSaveMigration.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts) 中强制锁定 **PASS** |
| **V11 双首领与独立侵蚀机制** | 源头映照之灵 `1000T`（`1e15`）HP、无始无终·源隙古影 `5000T`（`5e15`）HP；V11 侵蚀与 V9–V10 完全解耦 | [`aboveHeavensWorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts) 0 字节改动，运行时复核精确等于 `1e15` / `5e15` **PASS** |
