# 老存档兼容性与历史图鉴击杀回填设计证明

## 1. 图鉴历史数据真实统计口径审计结论

经审查真实写盘点：
- `combatSystem.ts`：`state.codex.monsters[monster.id] += 1` 与 `recordBossCategoryKill(state, monster, 1)` 在同一次真实击杀中同步累加；
- `offlineSystem.ts`：`state.codex.monsters[monster.id] += kills` 与 `recordBossCategoryKill(state, monster, kills)` 在同一次离线结算中同步累加；
- `App.tsx` 沙盒跳转仅写入普通野生怪测试图鉴次数，不干扰真 Boss 累计。

**审计结论**：`state.codex.monsters[bossId]` 与 `state.bossCategoryKills[cat]` **同属永久累计击杀总数口径**，且两者可能记录了同一批历史击杀事件，**严禁直接相加**。

---

## 2. 幂等回填迁移算法（`migrateBossCategoryKillsFromCodex`）

实现于 `src/game/systems/bossCategorySystem.ts` 并接入 `src/game/systems/saveSystem.ts` 读档规范化管线：

1. **10 分类消毒初始化**：
   - 将既有 `data.bossCategoryKills` 补全全部 10 个分类键；
   - 对 `null`、`undefined`、`NaN`、负数、`Infinity` 或非数字类型统一安全归零；合法正整数执行 `Math.floor` 向下取整保留（不截断、不降低已有计数）。
2. **图鉴真 Boss 历史汇总**：
   - 遍历 `sanitizedCodexMonsters`（安全抵御非对象/数组异常字段）每一项 `[monsterId, rawCount]`；
   - 通过统一 `resolveBossCategory(MONSTERS[monsterId])` 解析分类（严格过滤 `tier !== 'boss'` 普通/精英怪及未归类原版怪）；
   - 将同类 Boss 历史击杀数累加至 `codexTotals[cat]`。
3. **幂等最大值校准**：
   ```ts
   migrated[cat] = Math.max(baseKills[cat], codexTotals[cat]);
   ```
   - **幂等证明**：设第 1 次读取后得到 $M_1 = \max(B_0, C)$。由于读取不改变 `codex.monsters`（故 $C$ 保持不变），第 2 次及第 $n$ 次重新保存/加载得到 $M_2 = \max(M_1, C) = \max(\max(B_0, C), C) = \max(B_0, C) = M_1$，严格恒等；
   - **高计数保真证明**：若已有 `bossCategoryKills[cat] > codexTotals[cat]`（例如历史清理图鉴前或高计数 R29 `999` 存档），$\max$ 确保结果永不退化回退；
   - **缺键自动回填证明**：若旧存档缺失 `zhenxian` 等 4 个新键或整个 `bossCategoryKills`，而 `codex.monsters` 中存在 45 只 `exotic_supreme_projection` + 54 只 `anlan_projection`，迁移一次即直接回填 `zhenxian = 99`。

---

## 3. Stage 18.6-B0 安全不变量保持确认

- 未改动 `inspectAndLoadSaveFromStorage` 只读保证、`guardedSaveGameToStorage` 熔断器、`performProtectedResetTransaction` 重置事务及 `WDCS1.` 加密/校验流程；
- 迁移仅修正 `bossCategoryKills` 统计，绝不越权修改玩家 `realmIndex` 或直接跳过其余突破门限；
- 宠物超大整数 BigInt 经验序列化与反序列化经测试 `10.5` 验证完好无损。
