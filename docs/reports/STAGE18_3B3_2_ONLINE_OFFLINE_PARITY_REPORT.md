# Stage 18.3-B-3-2 在线与离线结算一致性验证报告

## 一、共同结算通道审计

代码审计及运行时调用链核验表明，在线战斗与离线挂机共同使用完全同一套人物升级与宠物成长核心逻辑，无第二套经验公式或硬编码残留：

1. **在线战斗**：[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L938-L942)
   - `grantPlayerXp(state, monster.xpReward)` -> 触发 [catchUpOwnedPetsToPlayerLevel](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L253-L299)
   - `grantActivePetXp(state, monster.xpReward, 1)`
2. **离线挂机**：[offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L807-L815)
   - `grantPlayerXp(state, xpGained)` -> 同一 `catchUpOwnedPetsToPlayerLevel`
   - `grantActivePetXp(state, monster.xpReward, kills)`
3. **人物升级主入口**：[questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L82-L108) 中 `grantPlayerXp` 在 `computeBatchPlayerLevelUp` 计算出最终 `state.level` 后统一执行一次宠物追赶；主线/支线任务奖励发放（`claimQuestReward`）复用同一 `grantPlayerXp` 路径。

---

## 二、同击杀数在线 vs 离线一致率实测（源自 `STAGE18_3B3_2_ONLINE_OFFLINE_PARITY.csv`）

测试脚本 `B32-PARITY-01` 在相同随机种子（`18332`）、相同初始存档、相同激活与待命宠物配置的条件下，对比实时 `startCombatActivity + advanceGame` 在线击杀与 `calculateAndApplyOfflineProgress` 离线计算结果：

| 场景 ID | 地图 / 怪物 | 击杀数 | 人物等级（前 -> 在线 / 离线） | 出战宠 (`pet_flame_qilin`) 等级与 XP（在线 vs 离线） | 待命宠 (`pet_bamboo_hound`) 追赶等级与 XP（在线 vs 离线） | 严格一致 |
|---|---|---:|---|---|---|---:|
| `PARITY-EARLY-BAMBOO` | `bamboo_forest` / `bamboo_wolf` | `1` | `10 -> 10 / 10` | `Lv.1 (16n)` vs `Lv.1 (16n)` | `Lv.10 (0n)` vs `Lv.10 (0n)` | **true** |
| `PARITY-LV99-TO-100-CATCHUP` | `crimson_mountain` / `crimson_beast` | `1` | `99 -> 13,139 / 13,139` | `Lv.3 (167n)` vs `Lv.3 (167n)` | `Lv.101 (113,352n)` vs `Lv.101 (113,352n)` | **true** |
| `PARITY-R28-QUASIDI-BOSS` | `endgame_quasidi_domain` / `end_quasidi_1` | `1` | `3,349,515 -> 3,351,458 / 3,351,458` | `Lv.167,203 (7,924,566,464n)` vs `Lv.167,203 (7,924,566,464n)` | `Lv.834 (1,429,512n)` vs `Lv.834 (1,429,512n)` | **true** |

- 在 `PARITY-LV99-TO-100-CATCHUP` 与 `PARITY-R28-QUASIDI-BOSS` 中，在线击杀与离线结算**同时跨越人物升级阈值**并**同时将待命宠物从 `Lv.99`（携带溢出 XP）批量追赶至 `Lv.101` 与 `Lv.834`**，出战宠与待命宠的最终等级和 `BigInt` 经验尾数**零误差完全一致**。
