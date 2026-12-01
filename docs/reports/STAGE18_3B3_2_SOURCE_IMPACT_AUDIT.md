# Stage 18.3-B-3-2 源码审计与依赖影响分析报告 (`B32-01`)

> **工作分支**：`test/stage18-3b1-v2-real-progression`  
> **起始基线**：`791fb25a43e399b32206a1b8ba6ecc6efec8c5b2`（已验收的 B-3-1-R1）  
> **远端 `main` 基线**：`43960a33fd0d981082d1d0d5ad960439d499cccc`（冻结不动）

---

## 一、审计范围与冻结红线核对

1. **严禁改动确认**：
   - `statsSystem.ts` L286–296 的 `petScale` 与四维/修为加成公式、`PETS` 基础属性、战斗公式、装备/掉落、Mod 境界锁方案 B、V11 原著保护、`skillSystem.ts` 人物经验公式及 R29 特殊 Boss 经验数值（留待 B-3-4）均**保持冻结零改动**。
2. **集中修改边界**：
   - 所有方案 B 经验曲线常数、纯 `BigInt` 累积公式、批量二分反解及进度结构体集中定义于 [`petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts)。
   - 宠物发放、动态上限、`normalizePetsState` 兼容调和及 `grantPlayerXp` 批处理追赶钩子位于 [`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)。
   - UI 灵兽面板增强展示位于 [`ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L450-L495)。

---

## 二、全仓库受影响点清单

| 模块 / 文件 | 位置与现状 | B-3-2 影响与改造方案 |
|---|---|---|
| [`src/game/systems/petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) | 目前仅含 B-3-1 存取/序列化与异常保护，不含新经验曲线 | 新增唯一权威方案 B 常数表、纯 `10^40`/`10^25` 定点 `BigInt` 计算引擎、`xpForPetLevelBigInt`、`getPetCumulativeXpBigInt`、`getPetLevelFromTotalXpBigInt`、`getPetXpProgressBigInt` 及 `solvePetLevelUpBigInt` 批量二分求解 |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L196-L202) | 定义 `MAX_PET_LEVEL = 99` 与旧曲线 `xpForPetLevel(L) = floor(120*L^1.65 + 40*L)`，且强制截断于 99 级 | `xpForPetLevel` 委托给方案 B `xpForPetLevelBigInt`（无 99 级截断）；导出 `getPlayerPetMaxLevel(state)` 与 `catchUpOwnedPetsToPlayerLevel(state)`；移除 99 级硬上限与归零规则，改为追赶至 `state.level` 并永久保留溢出经验 |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L61-L83) | `grantPlayerXp` 调用 `computeBatchPlayerLevelUp` 更新 `state.level`/`state.xp` | 在批处理升级完成并恢复血/气、写入日志后（`levelsGained > 0`），**统一且仅调用一次** `catchUpOwnedPetsToPlayerLevel(state)`，以最终 `state.level` 作为追赶上限 |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L346-L416) | `grantActivePetXp` 仍使用 `while (pet.level < MAX_PET_LEVEL)` 并在 Lv.99 清空 `xp = 0n` | 改为仅向合法 `activePetId` 发放 `BigInt(Math.max(1, Math.floor(monsterXpPerKill * 0.5))) * BigInt(safeKills)`，使用 `solvePetLevelUpBigInt(pet.level, curXp, addXp, playerMaxLevel)` 一次性批量求解并保留溢出 `xp` |
| [`src/game/systems/combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L939-L940) | 先 `grantPlayerXp(state, monster.xpReward)`，再 `grantActivePetXp(state, monster.xpReward, 1)` | 顺序天然契合：先人物批升级并追赶全宠历史溢出，再给当前出战宠发击杀经验；未出战宠绝不误领新击杀经验 |
| [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L810-L811) | 先 `grantPlayerXp(state, xpGained)`，再 `grantActivePetXp(state, monster.xpReward, kills)` | 与在线严格一致的先后顺序与 `Math.max(1, Math.floor(monsterXpPerKill * 0.5)) * BigInt(safeKills)` 批量求解 |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L603) | `claimQuestReward` 中 `if (r.xp) grantPlayerXp(state, r.xp)` | 自动经由 `grantPlayerXp` 触发全已拥有宠历史溢出追赶，且不向宠物误发人物任务 XP |
| [`src/game/systems/skillSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts#L168-L238) | `computeBatchPlayerLevelUp` 为纯数值计算函数 | 保持原公式与逻辑**零改动** |
| [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L588-L606) | `parsePlainSaveJson` 调用 `normalizePetsState(merged)` | 随 `normalizePetsState` 自动应用动态上限与总经验守恒修复 |
| [`src/components/ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L450-L495) | 仅展示 `Lv.{owned.level}` 与 `经验 X / Y` | 升级展示当前等级、人物上限 `Lv.{cap}`、下级需求、已累计经验（本级 + 总计）、距下级剩余经验、达上限时溢出保留经验与纯 `BigInt` 进度条 |
| [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L832) | 迁移策略/溯源类型 | 增加 `level_cap_reconciled` 等可追溯策略码，记录旧版异常 `pet.level > player.level` 退阶退还经验详情 |

---

## 三、Lv99 与历史异常旧存档迁移方案说明 (`B32-08`)

在 B-3-2 中，`normalizePetsState(state)` 获取规范人物等级上限 `playerCap = getPlayerPetMaxLevel(state)`，遵循**「严格 `pet.level <= player.level` + 累计总经验 `totalXp = C(level) + xp` 零丢失守恒 + 全程可追溯幂等」**：

1. **旧版 Lv.99 存档且 `player.level == 99`（或 `> 99` 但剩余经验不足升 Lv.100）**：
   - `pet.level` 保持 `99`，原 `pet.xp` **绝不清空**，完整保留至后续积累升级。
2. **旧版 Lv.99 存档且 `player.level > 99` 且 `pet.xp >= xpForPetLevelBigInt(99)`**：
   - 立即通过 `solvePetLevelUpBigInt(99, rawXp, 0n, playerCap)` 批量追赶升级至对应等级（如 Lv.100+），余量经验保留于 `pet.xp`。
3. **异常存档：`pet.level > player.level`（如 `player.level = 50`，`pet.level = 99, xp = 1000n`）**：
   - 严禁简单丢弃等级或清零经验。先计算被下调等级对应的累计经验差 `refundXp = getPetCumulativeXpBigInt(rawLevel) - getPetCumulativeXpBigInt(playerCap)`，将 `pet.level` 调和至 `playerCap`，并将 `rawXp + refundXp` 完整并入 `pet.xp`（若超 `MAX_PET_XP_BIGINT` 则显式钳位告警）。
   - 同时以 `'pet_level_exceeded_player_level_reconciled'` 记录至 `getPetXpAnomalyLog()` 与 `petXpMigrationSummary`。此处理在总经验意义下**零经验丢失**，待人物重新升至原等级时将自动全额恢复，且重复执行严格幂等。
4. **等级与本级溢出不一致（如 `level = 1, xp = 10_000_000n` 且 `player.level >= 200`）**：
   - 当 `level < playerCap` 且 `xp >= xpForPetLevelBigInt(level)` 时，自动使用 `solvePetLevelUpBigInt` 批量结算成合法等级与规范余量 `0 <= pet.xp < xpForPetLevelBigInt(pet.level)`。

---

## 四、历史测试中旧 Lv99 假设盘点 (`B32-11`)

下列历史测试包含旧 `MAX_PET_LEVEL = 99` 或旧公式 `120 * L^1.65 + 40 * L` 的基线预期，将在保留原有验证语义与断言强度的前提下同步适配新规则：
1. [`stage18_3b1_v2_1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1.test.ts#L193-L231) (`PET-03`)：`makeEarlyFighterState` 中 `s.level = 80`，`1e22` 注入改为验证动态上限 `pet.level === s.level (80)` 且溢出经验完整保留 (`> 0n`)。
2. [`stage18_3b1_v2_1_r1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1_r1.test.ts#L118-L214)：原 `xpForPetLevel(1) === 160`、`xpForPetLevel(2) === 456` 与 `R1-PET-03-SPLIT` 改为对齐方案 B 与动态 `s.level` 上限及溢出保留。
3. [`stage18_3b1_v2_1_r1_1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1_r1_1.test.ts#L128-L148)：保留 `cumXp - 1` 差 1 XP 到阈值及 `+1` 精确跨越等级的临界验证，适配方案 B 精确累计经验与 `s.level = 99`。
4. [`stage18_3b3_1_pet_bigint.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_1_pet_bigint.test.ts)：`MIG-03`、`PERF-GRANT-10K`、`B31-PARITY-FREEZE` 对齐新曲线及动态人物上限，保留全部科学计数法/超限拒绝/精度压测。
