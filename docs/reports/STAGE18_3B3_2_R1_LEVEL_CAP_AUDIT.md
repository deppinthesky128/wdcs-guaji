# Stage 18.3-B-3-2-R1 动态等级上限与全仓可计算等级域修复审计报告（已落地）

> **最终状态**：依据人类批复的 **决策 ②**，已在 [petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts)、[questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)、[saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) 及 [types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) 完成 **统一 `Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）等级域** 改造与超界 Fail-Closed / `level_domain_overflow` 审计落地。

---

## 一、全仓人物与宠物等级域一致性排查结论

| 模块与符号 | 现状域定义 | 一致性状态 |
|---|---|---|
| [skillSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts#L116) `MAX_SAFE_COMPUTABLE_PLAYER_LEVEL` | `1e100`（JS `number` 无 `1e9` 限制） | 人物无 `1e9` 硬上限；真精确整型上限为 IEEE-754 `Number.MAX_SAFE_INTEGER` |
| [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L302-L306) `trySaveGameToStorage` | 新增 `validatePetOwnedLevelsPersistence()` | **Fail-Closed**：未清洗的 `pet.level > MAX_SAFE_INTEGER` 或非有限值直接拒绝保存 (`pet_level_exceeds_max_safe_domain`) |
| [petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L869-L975) `MAX_COMPUTABLE_PET_LEVEL` | **`Number.MAX_SAFE_INTEGER` (`9,007,199,254,740,991`)** | 移除未经批准的 `1e9` 上限；`getPetCumulativeXpBigInt`、`xpForPetLevelBigInt`、`xpBetweenPetLevelsBigInt`、`getPetLevelFromTotalXpBigInt`、`solvePetLevelUpBigInt` 全部对齐同一域 |
| [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L232-L247) `getPlayerPetMaxLevel` | 返回 `Math.floor(state.level)`；若 `> MAX_SAFE_INTEGER` 记 `'level_domain_overflow'` 并钳于 `MAX_SAFE_INTEGER` | 完全跟随人物十亿/百亿/千万亿级成长，不再截断 `beyond_dao_10` 玩家 |
| [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L353-L450) `normalizePetsState` | 通过 `getPetCumulativeXpBigIntByBigIntLevel(rawLevelBig)` 按 BigInt 算足超安全域退还差额 + 记 `'level_domain_overflow'` | 超 `Number.MAX_SAFE_INTEGER` 异常档 **绝不静默丢经验** |
| [petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L10) `MAX_PET_XP_BIGINT` | `10n ** 60n` | 方案 B 在 `Number.MAX_SAFE_INTEGER` 处累计经验约 `2.34e42 << 10^60`，持久化域充裕 |

---

## 二、已修复边界实测验证（`stage18_3b3_2_r1_audit.test.ts` `R1-02 & R1-03`）

| 测试情形 | 输入条件 | 修复后实际表现（实测 PASS） |
|---|---|---|
| 终局玩家突破 `1e9` | 击杀 `beyond_dao_10` × `200` 次 (`1.6777e22 * 200`) -> 人物 `Lv.1,074,132,800` | `getPlayerPetMaxLevel(state) === 1,074,132,800`（无 `1e9` 锁死） |
| `> 1e9` 合法宠物读档与追赶 | `player=2,000,000,000`，`pet=1,500,000,000, xp='12345'` | `normalizePetsState` 完整保留 `Lv.1,500,000,000` 与 `'12345'`，不误记 `level_cap_reconciled`；批量求解 `1.5e9 -> 1.6e9` 正常运行且 `0 <= nextXp < req` |
| `> 1e9` 宠物超过人物调平 | `player=500,000,000`，`pet=1,500,000,000, xp='999'` | 准确调平至 `500,000,000`，全额退还 `[5e8 .. 1.5e9)` 累计经验（`0` 截断损失） |
| 超安全整型异常档（`> 9.007e15`） | `player=1e18`，`pet=1e18, xp='888'` | 触发 `'level_domain_overflow'`（写入异常日志与 `petXpMigrationSummary`），并通过 `getPetCumulativeXpBigIntByBigIntLevel(10^18)` 全额算回差额保留于 `Number.MAX_SAFE_INTEGER` 上界 |
| 未清洗超限内存状态持久化拦截 | 强行注入 `pet.level = 1e18` 后调用 `trySaveGameToStorage` | **Fail-Closed 拒绝落盘**：返回 `{ ok: false, reason: 'pet_level_exceeds_max_safe_domain' }` |
| `pet == player` / `pet > player` 与幂等性 | `player=250, pet=250`；`player=120, pet=250` | 相等时 `petsUpdated=0`；超越时调平至 `120` 严格守恒 `xpBetweenPetLevelsBigInt(120, 250) + 4242n`，二次归一化字节一致 |

---

## 三、对原 `STAGE18_3B3_2_LEVEL_CATCHUP_REPORT.md` 的 R1 勘误（R1-05）

原历史报告 [`STAGE18_3B3_2_LEVEL_CATCHUP_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_LEVEL_CATCHUP_REPORT.md) 保持不覆盖；原第 6 行所写 `1_000_000_000` 钳位已在生产代码移除，正式以本报告确立的 **`Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）+ 超界 `level_domain_overflow` / Fail-Closed 防护** 为准。
