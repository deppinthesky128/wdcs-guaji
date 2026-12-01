# Stage 18.3-B-3-2 动态等级上限与批量追赶机制验证报告

## 一、核心规则实现与源码位置

1. **动态宠物等级上限**：[getPlayerPetMaxLevel](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L220-L224)
   - 移除固定 `MAX_PET_LEVEL = 99` 硬上限；现仅保留 `LEGACY_FROZEN_PET_LEVEL_CAP = 99` 用于兼容标识；
   - 运行时一律受 `Math.max(1, Math.min(MAX_COMPUTABLE_PET_LEVEL, Math.floor(state.level)))` 约束（`petLevel <= playerLevel`）。
2. **所有已拥有宠物统一批量追赶**：[catchUpOwnedPetsToPlayerLevel](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L253-L299)
   - 通过 [solvePetLevelUpBigInt](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L1230-L1273) 的指数探测 + 二分反解，一次性结算 `state.pets.owned` 中的所有合法宠物（涵盖当前出战宠物与待命/未出战宠物）；
   - 由 [grantPlayerXp](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L82-L108) 在人物批量升级（`computeBatchPlayerLevelUp`）完成**之后统一执行一次**，彻底避免“人物连升 N 万级期间逐级循环检查宠物”。
3. **溢出经验永久保留与严格出战隔离**：[grantActivePetXp](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L502-L547)
   - 只有 `state.pets.activePetId` 校验合法时，才将击杀经验 `BigInt(Math.max(1, Math.floor(monsterXpPerKill * 0.5))) * BigInt(kills)` 注入出战宠物；
   - 到达人物等级上限后停止升级，**所有未消耗溢出经验全部以精确 `BigInt`（持久化十进制字符串）原样留存**，不清零不舍弃；待人物后续升级立即自动参与追赶。
4. **前端 UI 动态上限展示与 Chrome E2E 实证**：[ProgressionViews.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L447-L513)
   - 通过 `getPetXpProgressBigInt(owned.level, xp, state.level)` 计算动态上限、进度百分比、当前段内累计与溢出提示；
   - Google Chrome 无头实测（玩家 `Lv.150`）：成功渲染 `当前宠物等级上限：Lv.150（跟随人物等级）`、`Lv.120 / 150`（`还差 ...` / `总累计 ...`）、`Lv.150 / 150`（`已达上限 · 溢出保留 ...`），且存档内历史 `Lv.99 + 1,000,000 XP` 宠物开局自动追赶突破至 **`Lv.107`（剩余 `29,313 XP`）**，页面无 `NaN`/`Infinity`，控制台与异常计数均为 `0`。

---

## 二、测试与边界核验清单（`stage18_3b3_2_pet_curve_catchup.test.ts`）

| 用例编号 | 验证场景 | 实测断言与结果 |
|---|---|---|
| `B32-CATCHUP-01` | 人物 `Lv.1` 动态上限拦截 | 出战青竹灵犬获 `+1,000 XP` 后维持 `Lv.1`、完整保留 `1,000n`；待命铁猿保留 `500n`（击杀零渗漏）| **PASS** |
| `B32-CATCHUP-02` | `Lv.99 -> Lv.100` 临界解除封顶 | 原受困 `Lv.99` 且囤积 `req(99)+877` 经验的灵犬，人物通过 `grantPlayerXp` 破 `100` 后立即自动追赶突破 `Lv.99` | **PASS** |
| `B32-CATCHUP-03` | 阈值精确边界（`-1 / == / +1`） | 铁猿处于 `Lv.99` 持有 `req(99)-1` 时仍留 `Lv.99`；补足 `+1n` 并触发追赶后精准升至 `Lv.100` 且余 `0n` | **PASS** |
| `B32-CATCHUP-04` | 百万至四千万级大跳追赶 | 人物从 `Lv.1` 跳 `41,700,000`，一次 `catchUpOwnedPetsToPlayerLevel` 同时结算 3 只不同阶位宠物：<br/>• `cum(10k)-1n` -> `Lv.9,999` (余 `xpForLevel(9999)-1n`)<br/>• `cum(3.5M)+12345n` -> `Lv.3,500,000` (余 `12345n`)<br/>• `cum(41.7M)+1e18-1` -> `Lv.41,700,000` (余 `999,999,999,999,999,999n`) | **PASS** |
| `B32-CATCHUP-05` | 追赶幂等性 | 对已结算存档连续第二次调用 `catchUpOwnedPetsToPlayerLevel`，`petsUpdated = 0`、`totalLevelsGained = 0`，序列化 JSON 全字节一致 | **PASS** |
| `B32-CATCHUP-06` | R1.1.1 召回/非法 `activePetId` 防护 | 召回后 `activePetId = null` 期间调用 `grantActivePetXp(1e6, 10)`，所有宠物经验保持 `0` 增量 | **PASS** |
| `B32-CATCHUP-07` | `claimQuestReward` 联动隔离 | 交付 `>=450 XP` 主线任务使人物 `Lv.1 -> Lv.2+` 时，即使待命宠物未出战也凭借历史 `1,000n` 升级，且宠物总累计经验严格维持 `1,000n`（人物任务经验零泄露至宠物）| **PASS** |
| `B32-CATCHUP-08` | V2.1 / R1.1 / B-3-1 回归兼容 | 全部 315 个测试（含原有 309 项 + B-3-2 新增 6 项）全部通过 | **PASS** |
