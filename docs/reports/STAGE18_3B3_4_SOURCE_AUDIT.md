# Stage 18.3-B-3-4｜R29 特殊宠物经验奖励与结算链路实施前源码审计报告

**仓库**: `deppinthesky128/wdcs-guaji`  
**分支**: `test/stage18-3b1-v2-real-progression`  
**基线提交**: `612ca2c950ed64e187412bf4976f30c87c43bcee`（Stage 18.3-B-3-3）  
**冻结主干**: `origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`  

---

## 一、现有宠物经验与怪物经验奖励路径审计

| 模块 / 函数 | 位置 | 现行逻辑 | 发现问题与风险 |
|---|---|---|---|
| [`MonsterDefinition`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L519-L566) | `src/game/types.ts` L519–566 | 仅含 `xpReward: number`，无独立 `petXpReward` 字段 | R29 首领无独立宠物经验表达机制；且强依赖浮点 `Number` |
| [`buildSequentialTierBosses`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L568-L620) & `special_boss_copper_coffin_lord` | `src/game/data/endgameBossData.ts` L610, L1177 | `beyond_dao_1..10`: `1.6777216e19 .. 1.6777216e22` (`Number`)<br>`special_boss_copper_coffin_lord`: `1e20` (`Number`) | 全部超过 `Number.MAX_SAFE_INTEGER (9.007e15)`；默认 50% 下 `beyond_dao_4..10` 单杀 `8.388608e21` 直接把 Lv.1 宠推至 `Lv.41.7M` |
| [`getDisplayMonster`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L633-L640) & [`calibrateBeyondR29SequentialBoss`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L260-L278) | `modSystem.ts` L633 / `globalBalanceData.ts` L260 | 通过 `{ ...base, ...ov }` 合并覆盖并校验数值属性 | 当前透传所有扩展字段；只要 `petXpReward?: string` 定义于基础 `MonsterDefinition`，覆盖和校准后均会完整保留 |
| [`handleMonsterDefeated`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L824-L993) | `src/game/systems/combatSystem.ts` L939–940 | `grantPlayerXp(state, monster.xpReward);`<br>`grantActivePetXp(state, monster.xpReward, 1);` | 仅传入 `monster.xpReward` 数值，无法感知独立 `petXpReward`；另外在异常重入下缺乏显式击杀冷却/状态重入守卫 |
| [`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L802-L813) | `src/game/systems/offlineSystem.ts` L805, L810–811 | `xpGained = kills * monster.xpReward;`<br>`grantPlayerXp(state, xpGained);`<br>`grantActivePetXp(state, monster.xpReward, kills);` | 同样仅传 `monster.xpReward`；且 `kills * monster.xpReward` 若大数超 `MAX_SAFE_INTEGER` 已有浮点截断风险 |
| [`grantActivePetXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L554-L642) | `src/game/systems/questSystem.ts` L608–612 | `perKillXp = Math.max(1, Math.floor(monsterXpPerKill * 0.5));`<br>`perKillBigInt = deserializePetXp(perKillXp);` | **在 Number 域执行 `floor(* 0.5)` 后才转 `BigInt`**，且无统一奖励解析审计入口，无从区分安全整数、字符串、`BigInt` 与已损浮点来源 |

---

## 二、`Number` 精度风险与边界梳理

1. **上游人物经验 `MonsterDefinition.xpReward`**：
   - 在基础区间（凡俗至仙界中前段 `<= 9,007,199,254,740,991`），`xpReward` 属于 IEEE-754 安全整数，可无损转换为 `BigInt` 后整除 `2n`（奇数精确向下取整）。
   - 自高阶仙王至祭道之上（例如 `end_xianwang_10` = `5.505e16`、`beyond_dao_1..10` = `1.68e19..1.68e22`、`special_boss_copper_coffin_lord` = `1e20`），`xpReward` 已超过 `Number.MAX_SAFE_INTEGER`，其低位比特在数据源字面量或 `Math.round(...)` 时已永久丢失，**不可伪装为精确可恢复值**。
2. **宠物经验求解内层**：
   - 先前 `Math.floor(monsterXpPerKill * 0.5)` 即便面对 `Number.MAX_SAFE_INTEGER`（奇数 `9,007,199,254,740,991`），先乘以 `0.5` 再 `Math.floor` 与直接 `BigInt(n) / 2n`（对于 `<= MAX_SAFE_INTEGER` 安全整型）虽结果均为 `4503599627370495n`，但如果调用方持有 `BigInt` 或十进制整数字符串（如 R29 特殊 `petXpReward` 或未来任意字符串源），转成 `Number` 再 `* 0.5` 会直接丢光超过 53 位的全部低位！
3. **本阶段修复策略（零触碰人物经验体系）**：
   - 为 `MonsterDefinition` 增加可选字段 `petXpReward?: string`，为 `beyond_dao_1..10` 与 `special_boss_copper_coffin_lord` 直接配置批准的**精确十进制整数字符串**（完全绕过 `Number` 浮点构造）；
   - 在 `petXpSystem.ts` 建立统一解析入口 `resolvePetXpReward(monster, playerXpReward)`，优先精确解析 `monster.petXpReward`，无独立字段时按来源类型（`bigint` / 十进制字符串 / 安全整数 `Number` / 非安全整数 `Number`）精确整除 `2n`（或明确标注 `legacyPrecisionLost` / `precisionRisk` 审计标签），且不修改人物 `grantPlayerXp` 及其既有收益值。

---

## 三、修改前调用关系图

```mermaid
flowchart LR
  Combat["combatSystem.ts: handleMonsterDefeated()"] -->|"grantActivePetXp(state, monster.xpReward, 1)"| OldGrant["questSystem.ts: grantActivePetXp()"]
  Offline["offlineSystem.ts: calculateAndApplyOfflineProgress()"] -->|"grantActivePetXp(state, monster.xpReward, kills)"| OldGrant
  OldGrant -->|"Math.floor(xpReward * 0.5) (Number!)"| Deser["petXpSystem.ts: deserializePetXp()"]
  Deser --> Solve["petXpSystem.ts: solvePetLevelUpBigInt()"]
  Combat -->|"grantPlayerXp(state, monster.xpReward)"| PlayerXp["questSystem.ts: grantPlayerXp()"]
  Offline -->|"grantPlayerXp(state, kills * monster.xpReward)"| PlayerXp
```

**核心改造目标（下一步实施）**：
- 新增统一奖励解析入口 `resolvePetXpReward`（置于 `petXpSystem.ts`，并从 `questSystem.ts` 导出）；
- 新增统一击杀宠物经验发放入口 `grantActivePetXpFromKill(state, monster, playerXpReward, killCount)`（保留 `grantActivePetXp(state, xpNumber, kills)` 作为向后兼容历史单测薄包装，内部同样路由至 `grantActivePetXpFromKill(state, null, xpNumber, kills)`）；
- 在线 `combatSystem.ts` 与离线 `offlineSystem.ts` 均强制改用 `grantActivePetXpFromKill(state, monster, monster.xpReward, kills)`，绝不在战斗/离线模块分散写 `0.5` 或特判逻辑。
