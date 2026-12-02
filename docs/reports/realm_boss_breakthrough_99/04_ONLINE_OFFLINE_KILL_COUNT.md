# 在线战斗与离线挂机同源首领击杀计数审计

## 1. 共享计数调用链设计

在线战斗与离线挂机原先各自内联判断 `if (monster.bossCategory)` 并硬编码 6 键初始化对象。本次重构为共同调用 `src/game/systems/bossCategorySystem.ts` 的唯一共享链路：

```text
combatSystem.handleMonsterDefeated(state, monster, rng)
   └──► recordBossCategoryKill(state, monster, 1)
           ├── sanitizeBossKillCount(1) -> 1
           ├── resolveBossCategory(monster) -> BossCategory | undefined
           └── ensureBossCategoryKills(state)[category] += 1

offlineSystem.calculateAndApplyOfflineProgress(state, elapsedSec, rng)
   └──► recordBossCategoryKill(state, monster, kills)
           ├── sanitizeBossKillCount(kills) -> floor(kills)
           ├── resolveBossCategory(monster) -> BossCategory | undefined
           └── ensureBossCategoryKills(state)[category] += kills
```

---

## 2. 防重复、防误计与同源一致性保护

1. **在线战斗边界（`combatSystem.ts`）**：
   - `handleMonsterDefeated` 仅在真实胜出击杀时刻触发，入口强制校核 `state.activity.type === 'combat' && state.combat.respawnTimer <= 0 && state.combat.activeMonsterId === monster.id`；
   - 败北重伤撤回（`state.currentHp <= 0` 分支）直接安全退回且不进入 `handleMonsterDefeated`；
   - 进入重生冷却（`bossRespawns[monster.id]` 与 `respawnTimer` / `activity: idle`）后的后续帧 Tick 不会重复结算同一次死亡。
2. **离线挂机边界（`offlineSystem.ts`）**：
   - 只有满足 `mapUnlocked && bossCheck.available` 且真实计算出 `kills > 0`（对多阶段与高冷却 Boss 为单次通算或真实离散胜场）时才执行计数；
   - Boss 击败后 `offlineSystem.ts` 立即写入 `bossRespawns[monster.id]` 并将单次讨伐 `activity` 重置为 `{ type: 'idle' }`，后续重复调用 `calculateAndApplyOfflineProgress` 不会重复应用该批击杀；
   - 挑战失败或 V11 侵蚀临界撤离时 `kills = 0`，不触发计数。
3. **测试实证**：
   - 测试 `10.4` 验证了在线/离线击杀真仙首领各 10 次均精确 `+10`；同一真仙分类下跨多首领（`exotic_supreme_projection` 30 + `anlan_projection` 40 + `boss_v5_ab_remnant_commander` 29）精确累加至 `99` 并直接驱动 R22→R23 突破。
