# Stage 18.3-B-3-2 旧存档兼容、总经验守恒与异常调平报告

## 一、归一化调平策略（`normalizePetsState`）

在 [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L317-L470) 中，加载或序列化校验旧存档时对每只合法宠物执行以下闭环流程：

1. **大整数与旧字段解析**：通过 `deserializePetXpDetailed(rawXp)` 迁移 Legacy Number / 科学计数法 / 十进制字符串至 `BigInt`，完整保留 B-3-1（R1）的 `legacyPrecisionLost` 与 `precisionProvenance` 审计语义。
2. **越界异常档案保守降级（`rawLevel > playerCap`）**：
   - 计算差额总经验 `refundXp = xpBetweenPetLevelsBigInt(playerCap, rawLevel)` 并加回 `xp`；
   - 强制将宠物等级调平至 `playerCap`，通过 [recordPetXpAnomaly](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L198-L216) 记入 `'level_cap_reconciled'`（`warning: 'pet_level_exceeded_player_level_reconciled'`），同时保持 `migrRec.migratedDecimal` 与 `xp + cum(cap)` 严格守恒（仅在超出 `10^40` 上限时钳位记录）。
3. **低于上限历史溢出结算（`finalLevel < playerCap`）**：
   - 使用 `solvePetLevelUpBigInt(finalLevel, finalXp, 0n, playerCap)` 一次性推平所有可用经验直至追平人物等级或经验不足；
   - 不篡改原有格式迁移记录中的原始反序列化值 `migratedDecimal`，确保格式审计与等级结算语义正交解耦。
4. **达到上限时（`finalLevel === playerCap`）**：原封不动保留剩余全部溢出 `BigInt` 经验（含历史 `Lv.99` 溢出）。

---

## 二、12 组兼容与异常场景实测验证（`B32-LEGACY-01..12`）

| 场景编号 | 输入档状态摘要 | 预期处理行为 | 实测校验结论 |
|---|---|---|---|
| **Case 1** | 初始新档：`player=1, pet.level=1, xp=0` | 维持 `Lv.1 / 0n` | **PASS** |
| **Case 2** | 经典封顶档：`player=99, pet.level=99, xp=0` | 维持 `Lv.99 / 0n` | **PASS** |
| **Case 3** | 旧版未达升级线：`player=100, pet.level=99, xp=115015 (req99-1)` | 维持 `Lv.99`，精确留存 `115,015n` | **PASS** |
| **Case 4** | 旧版 `Lv.99` 刚好有溢出：`player=100, pet.level=99, xp=req99+500` | 自动追赶升至 `Lv.100`，余 `500n` | **PASS** |
| **Case 5** | 高等级玩家读取旧封顶档：`player=150, pet.level=99, xp=1e9` | 自动突破 `Lv.99`（`99 < final <= 150`），总累计 `cum(final)+rem === cum(99)+1e9` 严格守恒 | **PASS** |
| **Case 6** | 异常倒挂档：`player=10, pet.level=50, xp=5000` | 保守调平至 `Lv.10`，记入 `level_cap_reconciled` 异常日志，`cum(10)+rem === cum(50)+5000` | **PASS** |
| **Case 7** | 大整数越界异常：`player=99, pet.level=120, xp="5000000"` | 调平至 `Lv.99`，总累计经验 `cum(120)+5000000` 一点不差 | **PASS** |
| **Case 8** | 等级经验极度不匹配：`player=500, pet.level=5, xp="999999999999"` | 批量升至 `Lv.500` 且余数与总累计经验严格守恒 | **PASS** |
| **Case 9** | 历史大数字符串：`player=3,500,000, pet.level=99, xp="1e20字符串"` (`format=2`) | 一键跨分段追平至 `Lv.3,500,000`，零浮点精度丢失，总经验零损耗 | **PASS** |
| **Case 10** | 非法 `activePetId`（数组）+ key/id 错配损坏宠物 + 有效 `Lv.99` 宠物 | `activePetId` 清为 `null`、清除错配项、保留且追平 `pet_bamboo_hound -> Lv.100 (1n)` | **PASS** |
| **Case 11** | 多宠混合存档：`player=200`, 三只独立处于 `Lv.1 / Lv.50 / Lv.99` | 各宠物互不干扰独立按自有经验结算至对应合理等级 | **PASS** |
| **Case 12** | 重复归一化与 `WDCS1` 加密导出导入闭环 | 两次 `normalizePetsState` 字节级幂等；`exportSaveJson -> importEncryptedSave` 后 `pets`、`petXpFormatVersion` 与 `level` 完全一致 | **PASS** |
