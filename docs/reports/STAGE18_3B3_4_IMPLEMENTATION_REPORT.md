# Stage 18.3-B-3-4｜R29 特殊宠物经验奖励配置与在线/离线统一结算 实施报告

- 执行分支：`test/stage18-3b1-v2-real-progression`
- 起始基线：`612ca2c950ed64e187412bf4976f30c87c43bcee`（Stage 18.3-B-3-3）
- 冻结主干：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`
- 交付日期：2026-12-01

---

## 1. 阶段目标达成摘要

1. **R29 特殊 Boss 独立宠物经验精确配置**：为 `beyond_dao_1..10` 与 `special_boss_copper_coffin_lord` 全面配置经审定的纯十进制整数字符串 `petXpReward`，彻底规避原生 `xpReward`（JS `number`）超出 `Number.MAX_SAFE_INTEGER` 后的精度损失，也不叠加默认 50%。
2. **统一 O(1) 奖励解析器**：在 [petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) 实现 [`resolvePetXpReward`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts)，优先解析合法 `monster.petXpReward`，无配置时在纯 `BigInt` 域计算 `floor(playerXpReward / 2)`；对超安全范围上游 `number` 诚实标注 `legacyPrecisionLost: true`，对超 `MAX_PET_XP_BIGINT`（`10n ** 60n`）输入按 `'pet_xp_reward_overflow_rejected'` 执行 fail-closed 拒收。
3. **唯一统一击杀结算入口**：在 [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 实现 [`grantActivePetXpFromKill`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)，并使在线战斗 [combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) 与离线结算 [offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 调用同一个宠物经验发放入口；同时保留旧接口 [`grantActivePetXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 作为纯向后兼容包装并委托至同一核心实现。
4. **严格冻结非目标系统**：零修改人物经验（`grantPlayerXp`）、怪物原始 `xpReward`、Boss 战斗属性、掉落、B-3-1 存储底座、B-3-2 经验曲线与二分追赶、B-3-3 `petScale` 模型 B、V11 典籍及 Mod 境界锁；不合并 `main`，不部署 Pages，不提前进入 B-3-5。

---

## 2. 修改文件与职责清单

| 文件路径 | 修改摘要 |
|---|---|
| [src/game/types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) | 为 `MonsterDefinition` 新增 `petXpReward?: string`；为 `PetXpMigrationStrategy` 新增 `'pet_xp_reward_overflow_rejected'` |
| [src/game/data/endgameBossData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts) | 导出 `SPECIAL_PET_XP_REWARDS`，并在 `beyond_dao_1..10` 与 `special_boss_copper_coffin_lord` 挂载精确十进制 `petXpReward` |
| [src/game/systems/petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) | 导出 `PetXpRewardRuleType`、`PetXpRewardSourceType`、`PetXpRewardResolution` 与 O(1) `resolvePetXpReward` |
| [src/game/systems/questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) | 实现 `grantActivePetXpFromKill`，并将 `grantActivePetXp` 收敛为兼容委托包装 |
| [src/game/systems/combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) | 在 `handleMonsterDefeated` 接入 `grantActivePetXpFromKill`，并在 `tickCombat` 与击杀结算处补充零血/重复击杀防重入守卫 |
| [src/game/systems/offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) | 在 `calculateAndApplyOfflineProgress` 接入 `grantActivePetXpFromKill` |
| [src/game/stage18_3b3_4_pet_special_rewards.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_4_pet_special_rewards.test.ts) | 新增 B-3-4 全量验收测试套（`B34-T1..T10` + `B34-PERF`）及证据 CSV/JSON 输出 |
| [package.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/package.json) | 在 `"test"` 脚本注册 `stage18_3b3_4_pet_special_rewards.test.ts` |

---

## 3. 全量验证实测结果

| 验证项 | 命令 / 场景 | 实测结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS**（exit 0） |
| B-3-4 专项测试套 | `node --import tsx --test src/game/stage18_3b3_4_pet_special_rewards.test.ts` | **7/7 PASS**（0 fail） |
| 生产构建 | `npm run build` | **PASS**（exit 0） |
| 全仓库回归测试 | `npm test` | **336/336 PASS**（0 fail, 0 skipped, 0 cancelled） |
| Chrome 无头 E2E | CDP E2E (`e2e_chrome_b32.mts`) | **PASS**（`Lv.150`, `ironApe=107`, `exceptions=0`, `consoleErrors=0`） |

---

## 4. 交付产出文档汇总

1. [STAGE18_3B3_4_SOURCE_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_SOURCE_AUDIT.md)
2. [STAGE18_3B3_4_IMPLEMENTATION_REPORT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_IMPLEMENTATION_REPORT.md)
3. [STAGE18_3B3_4_REWARD_PRECISION_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_REWARD_PRECISION_AUDIT.md)
4. [STAGE18_3B3_4_ONLINE_OFFLINE_PARITY.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_ONLINE_OFFLINE_PARITY.md)
5. [STAGE18_3B3_4_PERFORMANCE_REPORT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_PERFORMANCE_REPORT.md)
6. [STAGE18_3B3_4_TEST_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_TEST_MATRIX.csv)
7. [STAGE18_3B3_4_SPECIAL_PET_XP_REWARDS.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_SPECIAL_PET_XP_REWARDS.csv)
8. [STAGE18_3B3_4_KNOWN_ISSUES.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_KNOWN_ISSUES.md)
