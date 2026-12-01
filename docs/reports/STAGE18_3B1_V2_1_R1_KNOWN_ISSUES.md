# Stage 18.3-B-1-V2.1-R1 已知问题与诚实边界登记册

> **阶段**：Stage 18.3-B-1-V2.1-R1  
> **原则**：冻结期不顺手越权修复范围外问题，所有边界与无法全量追踪项实名登记并附源码依据。

---

## 一、既有问题追踪与 R1 边界说明

| 编号 | 问题名称 | 状态 | 源码位置 | 详细描述与影响范围（R1 更新） |
|---|---|---|---|---|
| `KI-01` | R00 全程开启 `perfect_zhetian` Mod 的全局校准壁垒 | 维持原登记（未修改） | `src/game/data/globalBalanceData.ts`；`src/game/systems/modSystem.ts`；`src/game/stage18_3b1_v2.test.ts` L38–49；`src/game/stage18_3b1_v2_1.test.ts` L675–681 | 玩家若从 R00（凡人初期）即开启 `perfect_zhetian`，在 R2->R3 会遭遇全局校准强化后的 `bandit_chief`（攻击与血量大幅高于原版）形成开荒阻断。**影响范围**：仅限从低境界全程带 Mod 开荒的路径，不影响中后期（如 R27 之后）开启 Mod 及 R28 开荒防具与 Q1–Q10 验收。本轮严格未修改低境怪/Boss 数值与全局校准表。 |
| `KI-02` | 在线与离线战斗过程遥测及 RNG 消耗差异 | 维持 `OUTCOME_ONLY` | `src/game/systems/combatSystem.ts`；`src/game/systems/offlineSystem.ts`；`STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv` | 在线 `tickCombat` 按 0.05s 步进消费 RNG（`8..86` 次），离线单杀仅消费统计掉落/暴击 RNG（`3..9` 次）且无逐击日志；胜负与单杀宠物经验 `20/20` 一致，继续诚实维持 `OUTCOME_ONLY`。 |
| `KI-03` | 跨地图移动缺乏统一引擎级 `travelToMap` 包装函数 | 维持未改动（非宠物 scope） | `src/App.tsx` L644–652、L1165；`src/game/stage18_3b1_v2_runner.ts` L954–957 | 当前由 UI/Runner 各自执行 `unlockedMaps.includes` + `stopActivityIfLeavingCombatMap` + `currentMapId = mapId`；建议后续非冻结重构专题抽离统一引擎方法。 |
| `KI-04` | 高境界 Boss 经验造成宠物快速到达 `Lv.99` | **R1 冻结期登记（待后续策划）** | `src/game/systems/questSystem.ts` (`MAX_PET_LEVEL = 99`, `grantActivePetXp`)；`PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md` 议题 2 | R28 等高境界击杀（`xpReward >= 1e14`）按 `50% monsterXpReward` 给予出战灵兽会使宠物直接从 `Lv.1` 一步达到 `Lv.99`。遵照 R1 宠物系统冻结决策，本轮不改经验比例/公式/上限，已完整登记至锚点文档议题 D.2。 |
| `KI-05` | 离线/全链路事件中部分次要非目标物品与内部计数未逐一拆行 | **R1 台账透明披露** | `src/game/stage18_3b1_v2_1_r1.test.ts` (`R1-LEDGER-01`) | `STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv` 对 B1-2 三件套材料与装备、矿石、药剂、任务/宗门物品、`spiritStones`（13 个关注物品 + 灵石）及 `copper` 实现了 **100% 期初+获取-消耗=期末守恒**。下列次要伴随变动未作为独立 `resource_id` 拆行，需单独明示：<br>1. `sect.contribution`（宗门贡献点增加与兑换消耗，未列入 `WATCHED_ITEMS`，仅在事件动作成败与状态哈希中反映）；<br>2. `skills.*.xp` / `player.xp` / `player.cultivationXp` / `pets.owned.*.xp`（纯数值成长槽位，通过状态哈希变化追溯，未拆为物品台账行）；<br>3. 非 B1-2 随机次要伴随掉落物品（例如 `crimson_demon_lord` 或 `sea_dark_creature` 概率掉落的非目标散件/草药，如 `herb_immortal_medicine`、`mat_demon_core`、`ore_immortal_gold` 等）及技能离线训练时可能产生的非目标副产物；<br>4. 测前通过 `TEST_FIXTURE_INIT` 构造 R28 入口档案时清除的旧有未来装备/材料属于基线剥离动作（`R1_EV_0001` 前完成基线冻结并明确标注为 `TEST_FIXTURE_INIT`，不伪装为正式获取）。 |
