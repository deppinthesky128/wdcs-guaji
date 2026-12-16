# Stage XII-CONTENT-03-IMPL-0 实施与验证交付报告

> 阶段代号：`Stage XII-CONTENT-03-IMPL-0`（诡异高原外围内容实施基础与正式数据注册）
> 目标仓库：`deppinthesky128/wdcs-guaji`
> 实施分支：`test/xii-content-03-impl-0`
> 权威依据：`Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1` 冻结配置及 GPT R1 最终裁决

---

## 1. 固定 Git 基线与变更索引

| 项 | 值 |
| --- | --- |
| 目标仓库 | `deppinthesky128/wdcs-guaji` |
| 父分支 | `test/xii-content-03-frozen-config-01-r1` |
| 固定父提交（HEAD） | `29c2e2aa263fc177d973f9033dc7c59284a3a48b` |
| 固定父 Tree | `475daa5989dce70b19239e5fb59532dc949c3fcb` |
| 保护基线分支 `main` | `c795116671eca35e4986c8c38813f89dac7d8079`（未修改、未合并、未创建 PR、未覆盖历史报告） |
| 实施分支 | `test/xii-content-03-impl-0` |
| 源码/数据/测试提交 SHA | `8f58f434390a9609c33deffcc86c1035d0444538` |
| 源码/数据/测试 Tree | `33c66e1e2885e8c07c0de2837b3aa5fb53bb45ab` |
| 本报告提交 | 紧随源码提交追加至 `test/xii-content-03-impl-0` 并推送至 `origin/test/xii-content-03-impl-0` |

> 说明：`docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/` 全部 18 份 R1 冻结资产文件、`docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01.md` 及 `docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-R1.md` 均保持原样未修改。

---

## 2. 正式配置接入路径

遵循“正式配置进入生产可读取的类型安全数据层，禁止运行时读取 `docs/reports/` 目录”的原则：

1. **强类型生产数据层**：新建 `src/game/data/volume12Content03Data.ts`（只读 `as const` / `readonly` 类型定义与字面量数据，从 `Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/` 18 份冻结配置无遗漏收敛生成）。
2. **统一世界数据出口**：在 `src/game/data/volume12WorldData.ts` 末尾 `export * from './volume12Content03Data'`，并正式向 `VOLUME12_MONSTERS` 与 `VOLUME12_BOSS_MIN_AUTHORITY` 注册 `v12_boss_ancestor_remnant_shadow`。
3. **称号注册出口**：在 `src/game/data/titlesData.ts` 向 `TITLE_CATALOG` 注册两个零属性纪念称号 `万古见证者`（`title_v12_c03_eternal_witness`）与 `断界问道者`（`title_v12_c03_severing_seeker`），紧随 `三道溯源者` 之后且标记 `pendingActivationStage: 'IMPL-C'`。
4. **公共运行与隔离层**：新建 `src/game/systems/volume12Content03System.ts` 提供 E1–E5 公共运行能力；同时在 `volume12System.ts`、`combatSystem.ts`、`titlesSystem.ts` 建立 Schema 9 存档归一化与未激活资产阶段边界。
5. **未改动既有活跃集合**：`VOLUME12_NODES`（79 项）、`VOLUME12_QUESTS`（39 项）、`EXPLORATION_NODES` 与 `QUESTS` 均未在 IMPL-0 提前注入 83 个新节点、14 条新支线或 9 个新机关。

---

## 3. 全部新增及修改文件清单

### 新增文件（4 个）

1. `src/game/data/volume12Content03Data.ts` — CONTENT-03 全量强类型生产配置注册（含 O(1) ID 查找映射表与预算/怪物规格常量）。
2. `src/game/systems/volume12Content03System.ts` — IMPL-0-E 最小公共运行能力（E1–E5 查询与守卫接口）。
3. `src/game/stage_xii_content_03_impl_0.test.ts` — 覆盖 T01–T20 的 20 项专项验收测试套件。
4. `docs/reports/Stage-XII-CONTENT-03-IMPL-0.md` — 本阶段正式交付报告。

### 修改文件（6 个）

1. `src/game/types.ts` — `MonsterDefinition` 扩展 `v12BossCategory?: Volume12BossCategory | null` 与 `pendingMechanicStage?: 'IMPL-A' | 'IMPL-B' | 'IMPL-C'`；`Volume12State` 新增 10 个 Schema 9 CONTENT-03 可选持久化字段及对应接口类型。
2. `src/game/data/volume12WorldData.ts` — 正式注册 `v12_boss_ancestor_remnant_shadow`、`VOLUME12_BOSS_MIN_AUTHORITY['v12_boss_ancestor_remnant_shadow'] = 'P2'` 及再导出 `volume12Content03Data.ts`。
3. `src/game/data/titlesData.ts` — `TitleDefinition` 增加 `pendingActivationStage?: Volume12C03ActivationStage`；在 `TITLE_CATALOG` 注册 `万古见证者` 与 `断界问道者`（零属性，`pendingActivationStage: 'IMPL-C'`，不破坏 `三道溯源者` 索引与既有 0..31 称号顺序）。
4. `src/game/systems/titlesSystem.ts` — `getTitleLibraryEntries` 对带未激活 `pendingActivationStage` 的称号实施 UI 收录列表隔离（避免在 IMPL-C 前提前露出未开放称号并维持原有 36 项称号库计数一致）。
5. `src/game/systems/combatSystem.ts` — 在 `checkBossAvailability` 增加 `if (monster.pendingMechanicStage)` 硬拦截，禁止在 IMPL-B 前手动/随机/离线挑战 `v12_boss_ancestor_remnant_shadow`。
6. `src/game/systems/volume12System.ts` — 在 `createDefaultVolume12State` 与 `cloneVolume12State` 新增 `sanitizeVolume12C03StateFields`，完成 Schema 9 缺省字段归一化、伪造 ID 过滤、`calmBreathReadyAtMs` 合法上限钳制与零自动发奖/追认隔离。

---

## 4. 生产数据注册统计

全部资产均已进入 `volume12Content03Data.ts` 与既有注册表，经 `T01` / `T02` / `T17` 测试实证核对：

| 资产类别 | 注册数量 / 规格 | 导出符号 | 当前阶段状态 |
| --- | --- | --- | --- |
| 章节元数据（XII-10~XII-16） | 7 章 | `VOLUME12_C03_CHAPTER_META` | 仅数据注册 |
| 探索节点配置 | 90 个（7 旧留存 + 83 新增；按 type 分 34 主线 / 26 支线 / 16 隐藏 / 14 重复） | `VOLUME12_C03_NODES` | 7 旧已活跃，83 休眠待 `IMPL-A/B/C` |
| 主线任务深化 | 7 条主线（22 原目标 + 29 追加目标 = 51；含 `ch4_04` 击杀始祖残力道影 1 次） | `VOLUME12_C03_MAIN_QUESTS` | 旧主线保留；追加目标待 `IMPL-A/B/C` |
| 独立支线任务 | 14 条（S01–S14） | `VOLUME12_C03_SIDE_QUESTS` | 休眠待 `IMPL-A/B/C` |
| 机关解谜与题库 | 9 个机关 / 32 阶段（P01–P09） | `VOLUME12_C03_PUZZLES` | 休眠待 `IMPL-A/B/C` |
| 隐藏事件 | 16 项（确定性触发，`randomGateProbability = 0`） | `VOLUME12_C03_HIDDEN_EVENTS` | 休眠待 `IMPL-A/B/C` |
| 重复探索节点 | 14 项（含 14-10 / 15-12 / 16-12 三处持续 L2 节点） | `VOLUME12_C03_REPEAT_NODES` | 休眠待 `IMPL-A/B/C` |
| 有限复生与准备档位 | 5 类对象 + R0–R4 最高已解锁档（不叠乘） | `VOLUME12_C03_REVIVAL_CLASSES` / `VOLUME12_C03_REVIVAL_PREP_TIERS` | 仅配置读取；实战待 `IMPL-A/B` |
| 堕化十凶正式机制 | 10 位十凶 + 统一有效攻击定义 + P08 叠加规则 | `VOLUME12_C03_TEN_FIENDS_MECHANISMS` | 仅配置读取；实战待 `IMPL-B/C` |
| 安澜双战正式机制 | 2 位（`anlan_xiandi` / `anlan_jidao`）+ P09 削弱与圣坛护法隔离 | `VOLUME12_C03_ANLAN_MECHANISMS` | 仅配置读取；实战待 `IMPL-C` |
| L2 资源经济总账 | 新增 14（4/4/6）+ XII-14 旧 2 = 16（6/4/6）；全卷需求 199 不变 | `VOLUME12_C03_L2_RESOURCE_CONFIG` | 仅账本校验；发奖待 `IMPL-B/C` |
| 静心调息配置 | `state.volume12.calmBreathReadyAtMs`、净蚀 -15、冷却 600s | `VOLUME12_C03_CALM_BREATH_CONFIG` | 未替换原净蚀入口（待 `IMPL-C`） |
| 收藏遗物 / 成就 / 称号 | 14 件遗物 / 3 成就 / 2 零属性称号 | `VOLUME12_C03_RELICS` / `ACHIEVEMENTS` / `TITLES` / `TITLE_CATALOG` | 休眠待 `IMPL-A/B/C` |
| 奖励来源账本 | 108 行（101 新增预算 + 7 旧节点）；预算 236M / L1=141 / L2=14 / 丹药=24 | `VOLUME12_C03_REWARD_LEDGER` | E3 禁止 IMPL-0 发奖 |

---

## 5. 新增怪物正式注册核验（`v12_boss_ancestor_remnant_shadow`）

经 `T04` / `T05` / `T06` 实证核验，已在 `VOLUME12_MONSTERS`（`src/game/data/volume12WorldData.ts`）正式注册：

| 字段 | 生产实际注册值 | R1 冻结基线核对 |
| --- | --- | --- |
| `id` / `name` | `v12_boss_ancestor_remnant_shadow` / `始祖残力道影` | 一致 |
| `mapId` | `xii_m13_huang_solitary_battle_ruins`（XII-13 荒帝遗址） | 一致 |
| `level` / `tier` | `337` / `boss` | 一致 |
| `hp` / `atk` / `def` / `attackSpeed` | `2.1e26` / `7.4e24` / `4.4e24` / `1.25` | 一致 |
| `hitRate` / `dodgeRate` / `ignoreDefRate` / `ignoreDodgeRate` / `critDmgReduction` | `0.99` / `0.26` / `0.56` / `0.52` / `0.58` | 一致 |
| `xpReward` / `cultivationReward` / `copperReward` | `4.5e20` / `9e21` / `[38000000, 58000000]` | 一致 |
| `respawnSec` / `getEffectiveRespawnSec()` | `2400` / **`3600`**（通过 `bossCategory: 'xiandi'` 保留 3600s 有效刷新） | 一致（未因 `v12BossCategory: null` 绕过） |
| 普通掉落 `drops` | `mat_v12_grey_fog_wood` (100%, 5–9)、`mat_v12_primordial_l1_fragment` (100%, 2–4)、`pill_v12_clear_origin_elixir` (75%, 1) | 一致（0 份 L2，0 新增专属材料） |
| `v12BossCategory` / `resolveVolume12BossCategory()` | `null` / `undefined` | 与十大始祖本体、十祖击杀账本、永久破源、终局权限严格隔离 |
| `pendingMechanicStage` / `excludeFromRandomMapPool` | `'IMPL-B'` / `true` | `checkBossAvailability` 返回 `available: false`（`IMPL-B` 前禁止挑战，不作为白板 Boss 开放） |
| 有限复生配置（`revival_class_04_ancestor_shadow`） | 第 4 类：最多 1 次、恢复 35% 最大 HP、重凝 1.5 秒 | 已在 `VOLUME12_C03_REVIVAL_CLASSES` 注册；实战执行留待 `IMPL-B` |

---

## 6. 状态结构与存档兼容方案

在既有 `Schema 9`（`CURRENT_MOD_SCHEMA_VERSION === 9`）与 `Volume12State` 内新增 10 个可选字段，通过 `createDefaultVolume12State` 与 `sanitizeVolume12C03StateFields` 实现全链路归一化与安全防护：

| 字段 | 类型 | 归一化与兼容策略 |
| --- | --- | --- |
| `c03CompletedNodes` | `string[]` | 仅保留已注册在 `VOLUME12_C03_NODE_MAP` 的合法 ID，去重，默认 `[]` |
| `c03SideQuests` | `Record<string, Volume12C03SideQuestEntry>` | 仅保留合法支线 ID 与 `active \| completed \| claimed` 状态及合法时间戳，默认 `{}` |
| `c03HiddenEventsCompleted` | `string[]` | 仅保留合法隐藏事件 ID，去重，默认 `[]` |
| `c03PuzzleProgress` | `Record<string, Volume12C03PuzzleProgressEntry>` | 按机关 `stageCount` 清洗 `completedStages` 与 `cleared` 布尔条件，默认 `{}` |
| `c03RepeatCooldowns` | `Record<string, number>` | 仅保留合法重复节点 ID 与有限时间戳，默认 `{}` |
| `c03PrepFlags` | `string[]` | 仅保留 `VOLUME12_C03_PREP_FLAGS` 合法旗标，去重，不自动授予，默认 `[]` |
| `calmBreathReadyAtMs` | `number \| null` | 存在明确时间证据 `now` 时钳制不超过 `now + 600000`，其余置 `null` |
| `c03Relics` | `Record<string, Volume12C03RelicRecord>` | 强校验 `relicId` 与 `sourceQuestId` 与注册表严格一致及 `acquiredAt` 合法，默认 `{}` |
| `c03CollectionAchievements` | `Record<string, Volume12C03CollectionAchievementRecord>` | 仅保留合法成就 ID 及已解锁/发奖状态，默认 `{}` |
| `c03SettledSources` | `Record<string, Volume12C03SettledSourceRecord>` | 仅保留 `VOLUME12_C03_REWARD_LEDGER_MAP` 中存在的单次结算记录，默认 `{}` |

经 `T07`–`T14` 实证确认：
- Schema 9 保持不变（`CURRENT_MOD_SCHEMA_VERSION === 9`），`REALMS.length === 30` 与 R29 结构无变更，`P0–P10` 权限集合无扩展。
- 缺失新字段的旧档加载/解析自动安全归一化，已完成旧主线（`state.quests` 与 7 个旧探索节点）不回锁。
- 归一化过程不重复发奖，不自动授予未取得的准备旗标/称号，并剔除伪造 ID。
- 六存档槽位（`slot_1..slot_6`）与 `WDCS1` 加密导入/导出往返完全隔离与保真；坏结局（`endingReached === 'corruption_ending'`）只读锁定与 `Mod` 隔离保持有效。

---

## 7. 公共运行接口清单（`src/game/systems/volume12Content03System.ts`）

| 分组 | 导出接口 | 职责与安全约束 |
| --- | --- | --- |
| **E1 内容配置查询** | `isV12C03StageActivatedInBuild`, `getV12C03NodeConfig`, `getV12C03MainQuestConfig`, `getV12C03SideQuestConfig`, `getV12C03PuzzleConfig`, `getV12C03HiddenEventConfig`, `getV12C03RepeatNodeConfig`, `getV12C03RelicConfig`, `getV12C03AchievementConfig`, `getV12C03TitleConfig`, `getV12C03RewardSourceConfig`, `isValidV12C03PrepFlag`, `getV12C03AssetActivationStatus` | `Object.prototype.hasOwnProperty` 安全查表，缺失/原型键统一返回 `null`/`false`，零 `docs/reports/` 运行时读取 |
| **E2 内容状态查询** | `isV12C03NodeCompleted`, `areV12C03NodePrereqsMet`, `getV12C03SideQuestStatus`, `getV12C03PuzzleProgressState`, `getV12C03RewardClaimStatus` | 复用既有 `checkV12OperationAuthority` 为唯一权限权威；未激活资产拒绝推进 |
| **E3 奖励来源身份** | `VOLUME12_C03_SETTLEMENT_SOURCE_IDS`, `isRegisteredV12C03SettlementSource`, `isV12C03SettlementSourceSettled`, `getV12C03MergedPuzzleHostNodeId`, `tryTriggerV12C03RewardSettlement` | `settlementSourceId` 类型安全查表与合并机关宿主映射；IMPL-0 阶段 `tryTriggerV12C03RewardSettlement` 一律拒绝发奖（`ok: false`） |
| **E4 战斗机制配置接口** | `getV12C03RevivalConfig`, `getV12C03TenFiendConfig`, `getV12C03AnlanConfig`, `getV12C03CombatMechanismConfig`, `evaluateV12C03RevivalEffectiveParams`, `evaluateV12C03TenFiendEffectiveParams`, `evaluateV12C03AnlanEffectiveParams` | 只读解析第十二卷专属配置（R0–R4 取最高档、P08 仅对已获取 XII-16 准备再乘 `0.80` 不自动授旗标、P09 精确落盘数值）；对非十二卷怪物返回 `null` |
| **E5 时间与冷却基础** | `computeV12C03RepeatCooldownReadyAt`, `getV12C03RepeatNodeCooldownState`, `getV12C03CalmBreathStatus` | 遵循 `completedAt + cooldownSec * 1000` 冷却起算规则；IMPL-0 阶段 `getV12C03CalmBreathStatus.eligibleToExecute` 恒为 `false`，不提前改变现有净蚀行为 |

---

## 8. 后续阶段（IMPL-A / IMPL-B / IMPL-C）接入位置与未完成边界

- **IMPL-A（XII-10 ~ XII-12，38 节点 / 3 主线 / S01–S06 / P01–P03 / 6 重复 / 7 隐藏 / 6 遗物 / 第 1–3 类复生）**：
  - 将 `activationStage === 'IMPL-A'` 资产逐步接入 `explorationSystem.ts`、`questSystem.ts` 与战斗有限复生状态机。
- **IMPL-B（XII-13 ~ XII-14，26 节点 / 2 主线 / S07–S10 / P04–P05 / 4 重复 / 5 隐藏 / 4 遗物 / 始祖残力道影 / 十凶 #01–#02）**：
  - 启用 `v12_boss_ancestor_remnant_shadow`（解除 `pendingMechanicStage: 'IMPL-B'` 并实装第 4 类有限复生）、开启 P05 独立结算 2M 与首个持续 L2 来源 14-10、实装九幽獓/打神石机制并更新对应 HUD/Tag。
- **IMPL-C（XII-15 ~ XII-16，26 节点 / 2 主线 / S11–S14 / P06–P09 / 4 重复 / 4 隐藏 / 4 遗物 / 十凶 #03–#10 / 安澜双战 / 静心调息 / 3 成就 / 2 称号）**：
  - 启用 P08/P09 可选削弱、安澜再生盾与裂界矛印记、十凶剩余 8 位正式机制、`purifyV12CorruptionSafely -> act_v12_c03_calm_breath` 统一替换、`TITLE_CATALOG` 两枚称号成就结算发奖与 UI 解锁。

---

## 9. 四类状态边界清晰区分声明（运行时隔离证明）

| 类别 | 明确资产范围 | 运行时证实行为 |
| --- | --- | --- |
| **1. 已完成生产注册** | 90 节点、7 主线（51 目标）、14 支线、9 机关 32 阶段、16 隐藏、14 重复、5 类复生 + R0–R4、10 十凶、2 安澜、L2 账本、静心调息规格、14 遗物、3 成就、2 零属性称号、108 奖励来源账本、`v12_boss_ancestor_remnant_shadow`（`VOLUME12_MONSTERS`）、Schema 9 `Volume12State` 10 字段 | 全数可通过静态类型校验、`volume12Content03Data.ts` 导出及 `T01`–`T05` / `T17`–`T20` 核验 |
| **2. 已完成公共运行能力** | `volume12Content03System.ts`（E1–E5）、`sanitizeVolume12C03StateFields`（Schema 9 归一化/防伪造/六槽位/WDCS1）、`checkBossAvailability`（`pendingMechanicStage` 硬阻断）、`getTitleLibraryEntries`（未激活称号 UI 隐藏） | 全部经过 `T06`–`T16` / `T18`–`T19` 直接调用实测通过 |
| **3. 尚未激活的配置资产** | 83 个新探索节点、14 条新支线、9 个新机关、16 个隐藏事件、14 个重复探索节点、14 遗物/3 成就/2 称号的获取入口、101 条新增单次奖励账本 | `isV12C03StageActivatedInBuild('IMPL-A' \| 'IMPL-B' \| 'IMPL-C') === false`，不进入 `EXPLORATION_NODES`、`QUESTS` 与 UI 称号列表 |
| **4. 尚未实施的实际玩法** | 外围有限致死复生状态机执行、十凶与安澜新阶段战斗逻辑、P05–P09 交互流程、重复探索产出循环、静心调息替代旧净蚀入口、新外围探索与 BOSS 战斗 UI | 在当前版本均未接线触发，既无空按钮，也无伪完成/提前发奖路径 |

---

## 10. 专项测试与全量回归实测结果

### 10.1 IMPL-0 专项验收测试（`src/game/stage_xii_content_03_impl_0.test.ts`）

- 命令：`node --import tsx --test src/game/stage_xii_content_03_impl_0.test.ts`
- 结果：**20 / 20 PASS（`# pass 20, # fail 0, exit 0`）**，覆盖 `T01`–`T20` 全部验收场景。

### 10.2 既有第十二卷称号专项复核

- 命令：`node --import tsx --test src/game/stage_xii_content_03_impl_0.test.ts src/game/stage_xii_content_02_final_fix_01_title.test.ts`
- 结果：**25 / 25 PASS（`# pass 25, # fail 0, exit 0`）**（含 `T1–T5` `三道溯源者` 与 `已收录 1 / 36` UI 校验）。

### 10.3 第十一卷与第十二卷全量回归对比

- 命令：`node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts`
- 基线结果：`56 suites / 492 tests / 491 pass / 1 fail`（仅 `not ok 5 - V11 Explore Stat Reward Scope: 234 non-repeatable nodes + 1 puzzle have randomStatBonusPct=0.01 & incidental XP; 16 repeatables, V1-10, quests & clues untouched`）。
- 实施后结果：**`57 suites / 512 tests / 511 pass / 1 fail`**。
- 逐项比对结论：**新增 20 项（`T01–T20`）全部通过；唯一失败项与基线完全相同（`stage_xi17_explore_stat_reward.test.ts:94`），第十二卷与第十一卷零新增失败。**

### 10.4 全量 `npm test` 回归逐项对比

- 基线结果（单跑 `npm test`）：`405 tests / 377 pass / 28 fail`。
- 实施后最终结果（无并发单跑 `npm test`）：`405 tests / 378 pass / 27 fail`。
- 逐项比对结论：**`NEW_IN_AFTER: []`（零新增失败）**；原 28 项历史失败中的 `27` 项保持一致（`stage18*` 历史测试集合），基线中因波动超时的 `not ok 354 - B33-PERF: O(1) performance benchmarks (10,000x single pet, 3 pets, Lv.41.7M & MAX_SAFE_INTEGER)` 本次单跑恢复通过。
- （注：期间曾同时并发启动 V11/V12 回归与 `npm test`，导致并发争用下 `not ok 361 B34-PERF` 与 `not ok 368 B35-PERF` 两项计时基准超时；解除并发并单独重跑 `npm test` 后两者均恢复通过。）

---

## 11. 静态检查、构建与生成器验证结果

| 检查项 | 命令 / 工具 | 实际结果 |
| --- | --- | --- |
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | **Exit 0（零错误）** |
| Node 22 生产构建 | `node -v`（`v22.23.5`）+ `npm run build`（`vite v8.4.4`） | **Exit 0**（`1807 modules transformed`，耗时 `2.70s`） |
| Node 20 生产构建 | `v20.20.2` + `npm run build`（`vite v8.4.4`） | **Exit 0**（`1807 modules transformed`，耗时 `2.63s`） |
| R1 配置生成器与 33 项验证 | `node --import tsx tools/xii-cont-03-frozen/build.mjs` | **Exit 0**（`FROZEN-CONFIG-R1-BUILD-OK`，`checks: 33, failed: 0`）。重跑仅因源码现已注册 `v12_boss_ancestor_remnant_shadow` 而把 3 份报告元数据中的 `NEW_FORMAL_MONSTER_FOR_IMPL_0` 更新为 `EXISTING_PRODUCTION_MONSTER`；为严格保护 R1 历史冻结产物，已执行 `git checkout -- docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/` 恢复 18 份 R1 原件。 |
| 空白/冲突符检查 | `git diff --check` | **Exit 0（零异常）** |

---

## 12. 历史问题与后续工程锚点

### 12.1 已记录的后续工程锚点（本阶段按要求不调整）

- **始祖残力道影可重复战斗经济评估锚点（`IMPL-B / IMPL-C` 评估项）**：
  - 正式注册参数：`v12_boss_ancestor_remnant_shadow`，单次铜钱掉落 `[38,000,000, 58,000,000]`（不计入 `236,000,000` 一次性预算），`xpReward = 4.5e20`，`cultivationReward = 9e21`，普通掉落 `mat_v12_grey_fog_wood` (5–9)、`mat_v12_primordial_l1_fragment` (2–4)、`pill_v12_clear_origin_elixir` (75%, 1)，基础冷却 `2400s` + 有效刷新 `3600s`（因 `bossCategory: 'xiandi'` 与 `resolveVolume12BossCategory === undefined` 的现有 `getEffectiveRespawnSec` 路径在 `IMPL-0` 已验证返回 `3600`）。
  - 后续应在 `IMPL-B / IMPL-C` 实测并向 GPT 提交：
    1. 单位时间铜钱收益；
    2. 经验与修为效率；
    3. 普通材料与丹药产出效率；
    4. 与同阶段其他 Boss 的挂机收益对比；
    5. `3600s` 有效刷新在完整战斗/离线循环中的实际生效校验（若形成明显单一最优挂机路线，提交测算结果由 GPT 决定轻量调整）。

### 12.2 既有历史失败基线（非 IMPL-0 引入）

1. `src/game/stage_xi17_explore_stat_reward.test.ts`：`not ok 5 - V11 Explore Stat Reward Scope`（V12 旧节点 `node_v12_m04_nameless_tomb_stele` 既有基线差异）。
2. `npm test` 历史 `stage18*` 套件：27 项既有历史失败（相对父提交 28 项历史失败零新增，且 `B33-PERF` 本次恢复通过）。

---

## 13. 阻断项声明

**零阻断（ZERO BLOCKERS）**。

`Stage XII-CONTENT-03-IMPL-0` 已按授权范围完成生产数据注册、`v12_boss_ancestor_remnant_shadow` 正式落盘、Schema 9 兼容归一化、E1–E5 公共运行能力及 T01–T20 / 回归 / 双版本 Node 构建全部验证，未越权开启 `IMPL-A/B/C` 玩法入口，未触碰保护基线 `main`。等待 GPT 策划验收后进入 `IMPL-A`。
