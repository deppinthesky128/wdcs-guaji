# Stage 18.3-B-3-5-R1.1｜战斗测试 HP/Qi 资源夹具与真实结算边界审计报告

- 审计范围：
  - 测试夹具 1：[`executeGenuineOnlineKill()`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L216-L312)
  - 测试夹具 2：[`evaluateCombatProbe()`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L361-L445)
  - 生产系统：[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L196-L1000)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L480-L835)
- 复核测试：[`stage18_3b3_5_r1_1_evidence_audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts)（`B35-R1.1-03`）

---

## 1. 两套 R1 测试夹具的精确资源行为拆解

| 审计项目 | `executeGenuineOnlineKill()`（主流程 443 杀使用） | `evaluateCombatProbe()`（57 行对比矩阵 TTK 探针使用） | 生产 `tickCombat()` / `startCombatActivity()` 本身 |
|---|---|---|---|
| **战前 HP 重置** | **是**（[`L241`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L241)：`state.currentHp = stPre.maxHp`） | **是**（[`L397`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L397)：`fightState.currentHp = dsFight.maxHp`） | **否**（`startCombatActivity` 与 `tickCombat` 均不主动回满 HP） |
| **战前 Qi 重置** | **是**（[`L242`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L242)：`state.currentQi = stPre.maxQi`） | **是**（[`L398`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L398)：`fightState.currentQi = dsFight.maxQi`） | **否**（进入战斗保持进入时当前 `currentQi`） |
| **战中每帧（0.05s）HP 重置** | **无**（完整承受伤害、`tryAutoHeal` 及致死撤退判定） | **无**（完整承受伤害且禁用了喝药：`healThreshold = 0`） | **无**（[`L805-L822`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L805-L822) 归零则触发 `35% maxHp` 安全撤退） |
| **战中每帧（0.05s）Qi 重置** | **无**（自然通过 `stats.qiRegen * dt` 回复并在施放主动技时扣减 `qiCost`） | **有！每帧强制置满**（[`L413`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L413)：`fightState.currentQi = dsFight.maxQi`） | **无**（仅通过 [`L332`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L332) 按 `qiRegen * dt` 恢复并在 [`L477`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L477) 扣减） |
| **自动吃药配置** | 保留测试状态原生配置 | **显式关闭**（[`L374-L375`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L374-L375)：`autoEatThreshold = 0`, `healThreshold = 0`） | 由 `combatBuild.strategy.healThreshold` / `settings.autoEatThreshold` 驱动 `tryAutoHeal` |
| **Boss 冷却重置** | **无**（若未冷却就绪则通过 `advanceClockMs` 推进模拟时钟等待自然刷新） | **有**（[`L399`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L399)：`fightState.bossRespawns = {}`；在隔离克隆体上进行对照基准） | 严格检查 [`checkBossAvailability`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L88-L127) 冷却时间戳 |
| **击杀结算与宠物经验** | 官方 `tickCombat -> handleMonsterDefeated -> grantActivePetXpFromKill(state, monster, monster.xpReward, 1)` | 同左（运行在 `structuredClone` 上） | 在线经 [`L951`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L951) 结算，离线经 [`offlineSystem.ts:811`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L811) 同一入口结算 |

---

## 2. 边界声明：已充分证明 vs 未证明事项

### 2.1 R1 / R1.1 已充分证明的事项

1. **单场真实击杀引擎结算与宠物经验守恒（`443 / 443`）**：
   - 在单场满血满蓝起始、战中完全按照生产规则承伤耗蓝的 `tickCombat()` 驱动下，`443` 笔击杀全部自然击败目标并触发 `handleMonsterDefeated -> grantActivePetXpFromKill`；
   - 宠物经验 BigInt 累计、动态等级上限约束（`pet.level <= state.level`）与人物升级后宠物追赶触发（`404` 次）**100% 在官方结算路径上获得实证**。
2. **受控变量下的宠物 TTK 扰动基准（`<= 5%`）**：
   - 在同一固定属性/装备/功法/起手状态下，`evaluateCombatProbe()` 通过固定 `Qi = maxQi`、禁用吃药与统一 RNG 种子消除了施法断点抖动与随机波动，**严格测得宠物 `Model B` 本身对三流派与全阶段 Boss TTK 的边际影响为 `0.00%`（远低于 `<= 5%` 红线）**。
3. **在线与离线 R29 同源一致性**：
   - 在 `beyond_dao_10` 与 `special_boss_copper_coffin_lord` 对比中，离线模拟使用生产 [`calculateAndApplyOfflineProgress()`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L489-L811) 自带离散资源消耗状态机与丹药消耗，与在线 `tickCombat` 均达成 `1` 杀并产出了完全一致的 `pet_flame_qilin` 等级与 `bigint` 经验余量。

### 2.2 本测试套件**尚未证明**的事项（严禁越界宣称）

1. **连续无休整多轮在线战斗的持久续航（Continuous Unassisted Idle Resource Endurance）**：
   - 由于 `executeGenuineOnlineKill()` 在每次独立 Boss/怪物挑战前将玩家重置为战前满血满蓝（模拟“战前休整回满再开战”场景），本测试**不构成**“玩家在残血残蓝、连续不回城补给/跨数十场连战条件下靠自动回复硬抗到底”的证明。
2. **高压战中无外置回蓝下的流派真气续航与丹药经济盈亏**：
   - `evaluateCombatProbe()` 在每 0.05s 循环步内执行了 `fightState.currentQi = dsFight.maxQi` 且关闭了回血丹药（`healThreshold = 0`），旨在单变量隔离测量宠物属性与流派伤害公式对 TTK 的贡献，**不证明**该流派在纯自然 `qiRegen` 下能每一拍不缺蓝地循环释放高耗蓝主动技，也不证明长期挂机中的丹药产消平衡。
3. **未涵盖全量溢出场景下的“仅靠实战杀怪触发超额溢出”**：
   - 在 `R1_CHRONO_R00_R27` 与 `R1_CHRONO_R28/R29` 账本跑次中，出战宠物等级始终追随或低于高速升级的人物等级（`overflow_xp_after = 0`），因此“宠物先撞人物等级天花板、积累海量溢出经验再一次性追赶”的行为以专门构建的 B-3-2 / B-3-5 闭环回归测试作为主要依据。
