# Stage 18.3-A P1：在线/离线战斗一致性重构与实证报告

- **日期**：2026-11-30
- **状态**：**PASS（已完成算法修复并经用户审批同步更新 Stage 18.1/18.2 受影响测试断言；R28 生存数值微调留待 Stage 18.3-B 评估）**
- **改动文件**：
  - [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)
  - [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)
  - [`stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts)（仅更新受 `0 HP 复活漏洞` 移除影响的 R28 历史断言）

---

## 一、调查揭示的真实双侧根因

在 Stage 18.2 中观测到 `R28_开荒`（`eq_quasidi_abyss_halberd`，`maxHp = 4.06e22`、`def = 2.83e21–3.00e21`）对阵 `end_quasidi_1`（`HP = 1.16e26`、`ATK = 1.95e23`）时“在线击杀（`1.40s`）而离线撤退（`retreatedSafely = true`）”。进一步逐帧追溯后发现两项核心问题：

### 1. 在线侧真实 Bug：`0 HP` 死后吃药复活（Zombie-Heal）
- **根因位置**：[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) 的多阶段技能伤害段（第 406 → 419 → 420 行）与普攻伤害段（第 749 → 793 → 796 行）。
- **机制**：Boss 单击造成 `1.07e23–1.95e23` 伤害（玩家 `maxHp` 的 `2.6×–4.8×`），在 `t = 0.60s` 已将 `state.currentHp` 扣至 `0`；但由于 `tryAutoHeal(...)` 调用在 `if (state.currentHp <= 0)` 撤退检查之前，且默认 `autoEatThreshold = 0`（`0 / maxHp <= 0` 恒成立），玩家自动消耗初始背包的 **`金疮回血散 (+75 HP)`** 在 **`0 HP` 状态下复活两次**（`t = 0.60s` 与 `t = 1.20s`），继而依托主动技 `healRatio: 0.25` 于 `t = 1.40s` 击杀 Boss。清空初始小血药后，在线也在 `t = 0.60s` 阵亡。
- **修复**：在 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) 两处伤害段均严格约束 `if (state.currentHp > 0) { tryAutoHeal(...); }`，死亡（`0 HP`）后立即触发安全撤退，不再允许死后复活。
- **V11-R1 兼容说明**：多阶段离线模块 [`bossPhaseEngine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts) 第 349/418 行保留了 Stage 17 已验收口径——经验证，`Stage 17 V11-R1 Test 215` 第 3 步使用未穿 V11 装备的 `prepareVolume11ReadyState` 对阵 `v11_boss_ashen_ferryman`，需存活至 `t >= 3s` 让 Boss 技能推高侵蚀至 `80`。依据保护历史基线原则未改动 V11 已验收行为，并在报告中透明登记供后续 Stage 18.3-B/V11 评估。

### 2. 离线侧真实缺陷：流体连续估算 vs 离散回合时序/开局爆发
- **原缺陷**：[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 原单阶段挂机采用连续流体公式 `fightDuration = monster.hp / effectivePlayerDps` 与 `dmgPerKill = monsterDps * fightDuration`，并用长周期平均技能倍率 `computeExpectedActiveSkillMult` 稀释开局高倍率主动技：
  - 无法反映玩家 `playerInterval` 先手开局主动技满倍爆发（例如 `32.24×` 首刀）；
  - 玩家于 `t < monsterInterval` 秒杀敌人时，离线仍错误扣除按时间积分的“部分 Boss 伤害”；
  - 忽略主动技 `qiCost`、`qiRegen`、冷却顺序、同帧/同刻 `playerFirst` 裁决及 `healRatio` 战斗内回血；
  - 将 `maxHp * 0.04` 战后回血混入单次击杀存活池。
- **修复**：在 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 实装事件驱动离散回合模拟器：
  - 以 `nextPlayerAtk = playerInterval`、`nextMonsterAtk = monsterInterval` 推进时间，且同刻满足 `nextPlayerAtk <= nextMonsterAtk + 1e-9` 时玩家先手；
  - 敌方 `HP <= 0` 立即终止当场战斗并取消后续及同刻敌方攻击；
  - 逐次按 `getActiveSkillsForStrategy` 与真实冷却/真气/条件施放主动技并结算 `healRatio`；
  - 仅在 `simHp > 0 && simHp <= stats.maxHp * healThreshold` 时消耗回血丹药，禁止 `0 HP` 死后复活；
  - 前 30 次击杀全离散仿真，24 小时长挂机在稳态后用 `O(1)` 尾窗口投影保持 `< 10ms` 执行效率与有限输出。

---

## 二、修复后在线 vs 离线一致率实测对照

| 角色配置 | 挑战目标 | 在线结果 (`tickCombat`) | 离线结果 (`calculateAndApplyOfflineProgress`) | 结论 |
| :--- | :--- | :--- | :--- | :---: |
| **`R28_开荒` (含初始药水)** | `end_quasidi_1` | **`RETREAT @ 0.60s`**（不吃 `+75HP` 复活） | **`kills = 0, retreatedSafely = true`**（药水未误耗） | **100% 一致** |
| **`R28_开荒`** | `end_quasidi_5` | **`RETREAT @ 0.60s`** | **`kills = 0, retreatedSafely = true`** | **100% 一致** |
| **`R28_开荒`** | `end_quasidi_10` | **`RETREAT @ 0.60s`** | **`kills = 0, retreatedSafely = true`** | **100% 一致** |
| **`R28_开荒`** | `special_boss_mieshi` | **`RETREAT @ 0.60s`** | **`kills = 0, retreatedSafely = true`** | **100% 一致** |
| **`R29_开荒`** | `special_boss_corpse_emperor` | **`WIN @ 0.35s`** | **`kills = 1, retreatedSafely = false`** | **100% 一致** |
| **`R29_开荒`** | `end_xiandi_10` | **`WIN @ 0.35s`** | **`kills = 1, retreatedSafely = false`** | **100% 一致** |
| **`祭道之上_开荒`** | `beyond_dao_1` | **`WIN @ 0.35s`** | **`kills = 1, retreatedSafely = false`** | **100% 一致** |
| **`祭道之上_开荒`** | `special_boss_copper_coffin_lord` | **`WIN @ 0.35s`** | **`kills = 1, retreatedSafely = false`** | **100% 一致** |
| **玻璃大炮 (Lv.50, 1 HP)** | `venom_snake_boss` (`mInt = 1.11s`) | **`WIN @ 0.35s`（0 承伤）** | **`kills = 1, retreatedSafely = false`** | **100% 一致** |
| **R17 全 3 配置 × 3 流派** | 百断山众怪/首领 | 与原 Stage 18.2 通过分支全部匹配 | 与原 Stage 18.2 通过分支全部匹配 | **通过（Test 8）** |
| **R00–R27 多阶段代表首领** | Stage F (`<= 5%` TTK 误差) | 基准在线 DPS | 与在线误差 `<= 5%` | **通过（Test 9）** |

---

## 三、用户决策执行与 Stage 18.3-B 后续说明

依据您的明确选择（**严修 P1：修复 `0 HP` 死后吃药复活漏洞 + 离线升级为离散时序仿真**）：
1. Stage 18.3-A **未修改任何数值**（`R28` 装备、Boss 属性、境界成长均保持原样）。
2. 已如实更新 [`stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts) 中 **Stage 18.1 Test 7 (Step 1)** 与 **Stage 18.2 Test 10 (R28)**，改为主武器技能破防核查 + 验证在线/离线同为 `t = 0.60s` 如实撤退。
3. **遗留待 Stage 18.3-B 决策事项**：`R28_开荒`（`maxHp = 4.06e22`、`def = 2.83e21–3.00e21`）在面对 `end_quasidi_1`（`mATK = 1.95e23`）时会被 `t = 0.60s` 单击秒杀（需约 `2.5×–3×` 以上有效生存缓冲方能在无漏洞下抗住首刀并在第 2–4 刀击杀）。该数值调整将在下一阶段方案中专题评估。
