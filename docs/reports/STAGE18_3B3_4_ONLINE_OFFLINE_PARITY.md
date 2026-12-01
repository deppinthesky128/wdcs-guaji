# Stage 18.3-B-3-4｜在线与离线结算一致性报告（Online / Offline Parity）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 基线提交：`612ca2c950ed64e187412bf4976f30c87c43bcee`
- 测试套：`src/game/stage18_3b3_4_pet_special_rewards.test.ts`（`B34-T4`、`B34-T5`、`B34-T6`）

## 1. 统一发放架构收敛

本阶段将原先分散在在线战斗与离线结算中的局部宠物经验计算，统一收敛至 [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 的唯一核心击杀入口：

- **统一核心入口**：[`grantActivePetXpFromKill`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) `(state, monster, playerXpReward?, killCount?, auditSink?)`
  - 首先调用 [`resolvePetXpReward`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) 获取单杀精确 `BigInt` 奖励；
  - 仅当前存在有效 `state.pets.activePetId`（且存在于 `state.pets.owned`）时，按 `perKillBigInt * BigInt(killCount)` 一次性交由 B-3-2 的动态等级上限 + BigInt 批量二分追赶逻辑执行增长与溢出留存。
- **在线击杀入口**：[`handleMonsterDefeated`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) 直接调用 `grantActivePetXpFromKill(state, monster, monster.xpReward, 1)`；同时补充击杀防重入/零血防重触发保护（`tickCombat` 与 `handleMonsterDefeated`）。
- **离线结算入口**：[`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 在逐条怪物结算中直接调用 `grantActivePetXpFromKill(state, monster, monster.xpReward, kills)`。
- **历史兼容包装**：旧接口 [`grantActivePetXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 保留签名兼容，内部直接委托给 `grantActivePetXpFromKill(state, null, monsterXpPerKill, kills)`，保证历史单测与外部调用行为完全受同一套逻辑管控。

---

## 2. 11 个 R29 特殊 Boss 在线 vs 离线全量实测一致性

测试前置条件：`playerLevel = 41,700,000`，出战宠物 `pet_flame_qilin`（初始 `level = 1, xp = '0'`），分别执行在线 `tickCombat` 单杀 1 次与离线 `calculateAndApplyOfflineProgress(60s)` 单杀 1 次。

以下逐项结果摘自 `B34_PARITY_SUMMARY` 与 [STAGE18_3B3_4_TEST_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_TEST_MATRIX.csv)：

| boss_id | kills | 在线 petLevel | 离线 petLevel | 在线 petRemXp | 离线 petRemXp | 在线/离线总累计 BigInt | 溢出留存 | 在线 vs 离线人物单杀 xpReward | 状态 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `beyond_dao_1` | 1 | `4,877,266` | `4,877,266` | `877918766315` | `877918766315` | `8388608000000000000` | `0` | `46622918021120` | PASS |
| `beyond_dao_2` | 1 | `6,958,642` | `6,958,642` | `4720288960161` | `4720288960161` | `20971520000000000000` | `0` | `19173185323008` | PASS |
| `beyond_dao_3` | 1 | `9,125,568` | `9,125,568` | `3414015647453` | `3414015647453` | `41943040000000000000` | `0` | `46469231149056` | PASS |
| `beyond_dao_4` | 1 | `11,978,004` | `11,978,004` | `14457919748072` | `14457919748072` | `83886080000000000000` | `0` | `130460703260672` | PASS |
| `beyond_dao_5` | 1 | `11,978,004` | `11,978,004` | `14457919748072` | `14457919748072` | `83886080000000000000` | `0` | `130460703260672` | PASS |
| `beyond_dao_6` | 1 | `11,978,004` | `11,978,004` | `14457919748072` | `14457919748072` | `83886080000000000000` | `0` | `130460703260672` | PASS |
| `beyond_dao_7` | 1 | `11,978,004` | `11,978,004` | `14457919748072` | `14457919748072` | `83886080000000000000` | `0` | `130460703260672` | PASS |
| `beyond_dao_8` | 1 | `11,978,004` | `11,978,004` | `14457919748072` | `14457919748072` | `83886080000000000000` | `0` | `130460703260672` | PASS |
| `beyond_dao_9` | 1 | `11,978,004` | `11,978,004` | `14457919748072` | `14457919748072` | `83886080000000000000` | `0` | `130460703260672` | PASS |
| `beyond_dao_10` | 1 | `11,978,004` | `11,978,004` | `14457919748072` | `14457919748072` | `83886080000000000000` | `0` | `130460703260672` | PASS |
| `special_boss_copper_coffin_lord` | 1 | `14,010,468` | `14,010,468` | `16310060630288` | `16310060630288` | `125000000000000000000` | `0` | `28692612349952` | PASS |

**结论**：11 个 R29 特殊 Boss 在线与离线结算后，宠物最终等级、剩余经验 `BigInt`、累计总经验 `BigInt` 与溢出经验 100% 比特级一致（差异为 0）。

---

## 3. 多连击批量与守卫保护边界验证

1. **普通怪离线批量结算（`B34-T5`）**：针对可连续刷新普通怪 `wild_rabbit`（`xpReward = 14`，无独立 `petXpReward`，按 50% 得 `7n/kill`），离线 60 秒产生 `kills >= 20` 批量击杀，单次调用 `grantActivePetXpFromKill` 后累计总经验精确等于 `7n * BigInt(rep.kills)`。
2. **离线满级上限溢出留存（`B34-T5`）**：当 `playerLevel = 100,000`、宠物已达 `level = 100,000` 时离线连续击杀 `wild_rabbit`，宠物等级被动态锁死在 `100,000`，溢出经验精确留存 `7n * BigInt(repCap.kills)` 而不丢弃。
3. **在线边界与防重复触发（`B34-T4`）**：
   - 无出战宠物（`activePetId = null`）时击杀获得 `0n` 经验；
   - 无效 `activePetId` 时击杀获得 `0n` 经验且不异常抛出；
   - 同一怪物残血/零血连续调用 `handleMonsterDefeated` 或重复 `tickCombat` 时，防重入守卫严格拦截二次经验发放。
