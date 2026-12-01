# Stage 18.3-B-1-V2.1 真实成长路径与测试运行器证据闭环审计报告

> **阶段**：Stage 18.3-B-1-V2.1（承接 V2 提交 `811447e`，不覆盖 V2 历史 `.md`/`.csv`）  
> **范围**：Runner 绕过入口清理、宠物前置归属纠偏、`hashState` 完整性补全、在线/离线独立 RNG 对比及 R28 Q1–Q10 非回归补证

---

## 一、V2 Runner 绕过正式入口与证据缺口清单及修正结果

| 问题编号 | V2 发现问题 | V2.1 修正措施 | 源码证据位置 | 验证结果 |
|---|---|---|---|---|
| `V2G-01` | `stage18_3b1_v2_runner.ts` 中 `P0` 已因 `PRE_P0` R14 击杀 `crimson_demon_lord` 预先拥有 `pet_flame_qilin`，导致 `P2` 测试未完整覆盖"从零获得->正式出战" | 1) 在 Runner 中显式注明 `PRE_P0` 归属来源，并在 P2 练技后通过正式 `setActivePet(state, 'pet_flame_qilin')` 部署出战，使 `PRE_P0..P2` 先训练 `pet_bamboo_hound`，`Q1..Q10` 正式携带 `pet_flame_qilin` 参战升级；<br>2) 在 `stage18_3b1_v2_1.test.ts` 新增 `PET-07` 独立隔离切片，从未拥有 `pet_flame_qilin` 且尚未击败 `crimson_demon_lord` 的档案出发，验证 `owned=false -> 击败赤焰妖王 -> owned=true(Lv.1) -> setActivePet -> 战斗升至 Lv.55` | `stage18_3b1_v2_runner.ts` L1994-1998, L2281-2295；`stage18_3b1_v2_1.test.ts` (`PET-07`) | PASS |
| `V2G-02` | Runner 在 `PRE_P0` 和 `P2` 直接赋值 `state.activity = { type: 'cultivating', mode: 'qiBreathingTrain' \| 'fiveElementsTrain' }` | 4 处全部替换为调用正式生产入口 `startImmortalBranchTraining(state, mode)`，并新增静态断言检查禁止回归直接赋值；`fightMonsterOnce` 离线对照克隆同步改用 `startCombatActivity(...)` | `stage18_3b1_v2_runner.ts` L595, L1230, L1237, L2198, L2205；`engine.ts` L142 | PASS |
| `V2G-03` | Runner 直接写 `state.pets.activePetId = 'pet_flame_qilin'` | 全面替换为正式 API `setActivePet(state, 'pet_flame_qilin')` | `stage18_3b1_v2_runner.ts` L2287；`questSystem.ts` L227 | PASS |
| `V2G-04` | `ensureExplorationMapMain` 直接赋值 `state.currentMapId = node.mapId` | 增加 `state.unlockedMaps.includes(node.mapId)` 强前置校验，并在切换地图前先调用正式 `stopActivityIfLeavingCombatMap(state, node.mapId)`（与 `App.tsx` L646-648 / L1165 正式 UI 切换行为一致；见 `KNOWN_ISSUES.md` KI-03） | `stage18_3b1_v2_runner.ts` L955-957 | PASS |
| `V2G-05` | `hashState()` 仅采样 13 项摘要字段，忽略背包数量、任务、探索、灵兽等级经验、技能、功法、当前地图、称号、天赋熟练度等 | 升级为全状态规范排序 SHA-256（前 12 位 hex），覆盖 25+ 关键状态块，无序集合按字典序排序 | `stage18_3b1_v2_runner.ts` L304-359；`STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv` | 17/17 PASS |
| `V2G-06` | `acquireItemReal` / NPC 商店存在未记入台账或失败静默跳过风险 | 1) 为 `acquireItemReal` 内商店采购补录 `NPC_SHOP_BUY` 事件，并在 `depth=0` 未达成目标数量时记录 `RESOURCE_ACQUIRE_FAIL` 并写入 `blockedOrNotes` 立即失败；<br>2) `recordAction` 补全 `copper`、`spiritStones`（`currency` 类型）和 `pets.owned`（`pet` 类型）自动台账；<br>3) V2.1 专项微链路覆盖商店、采集、锻造(`forge_copper_ring`)、称号、天赋、灵兽全流程 | `stage18_3b1_v2_runner.ts` L449-540, L1584-1629；`stage18_3b1_v2_1.test.ts` | PASS |
| `V2G-07` | 在线与离线对照测试共享同一个可变 `rng` 闭包 | 为每场对照生成同一 `pairSeed`，构造两个完全独立的 `createSeededRng(pairSeed)` 实例分别传入在线与离线引擎；在 V2.1 中针对 5 组随机种子 × 2 早期/中期敌人 + R28 `end_quasidi_1..10` 实测并记录 `onlineRngCalls` 与 `offlineRngCalls` | `stage18_3b1_v2_runner.ts` L584-644；`STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv` | 20/20 MATCH |

---

## 二、R28 Q1–Q10 在线 / 离线非回归与灵兽携战实测

在携带 `setActivePet(r28, 'pet_flame_qilin')` 的合法 R28 毕业推进配置下（B1-2 三件套 + `end_quasidi_1..10` 严格顺序通关验证，详见 `STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv`）：

- **通关与胜负一致性**：Q1–Q10 连续 10 场均严格校验 `checkBossAvailability === true`，在线 TTK `0.4s`（Q1/Q2）至 `2.6s`（Q7）全部获胜，离线 `60s` 窗均 `kills >= 1` 获胜，`outcomeMatch = 10/10` (`true`)。
- **独立 RNG 消耗记录**：因为在线 `tickCombat` 按 0.05s 步进计算每一次普攻/技能/暴击/闪避，而离线 `offlineSystem` 在单杀中仅消费掉落判定等随机数（`offlineRngCalls = 3`），所以同初始种子下两边消费次数天然不同（如 `Q7` 在线 `30` 次 vs 离线 `3` 次），二者**不适用逐帧过程一致（`EXACT_MATCH`）**，本报告诚实分类为 **`OUTCOME_ONLY`**（见 `STAGE18_3B1_V2_1_KNOWN_ISSUES.md` KI-02）。
- **单杀灵兽经验 1:1 一致性**：无论是早中期 `bamboo_wolf`（`Lv.1 / xp=16`）、`crimson_demon_lord`（`Lv.5 / xp=588`），还是 Q1–Q10 首领（`Lv.99 / xp=0`），在单次击杀后**在线与离线最终灵兽等级与剩余经验完全 1:1 相等**（20/20 `petGrowthExactMatch = true`）。
