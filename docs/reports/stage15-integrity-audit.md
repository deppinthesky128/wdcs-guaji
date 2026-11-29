# 《武道长生录》全项目内部审查与遗留流程修复报告（第十五阶段 · 开发冻结验收）

- **审查基线**：GitHub `main` (`5f5b3c6`) / Mod `perfect_zhetian` `v10.0.0` / Save Schema `v8`
- **审查日期**：2026-11-29
- **审查范围**：前十卷全部地图、NPC 商铺、怪物掉落、任务闭环、探索节点、多阶段谜题、采集与配方、各卷系统状态机、Mod 热切换分桶及真实浏览器全流程
- **审查结论**：共定位并修复 **7 类真实数据与流程缺陷**（涵盖外部初审报告中的 3 类问题 + 本次深度内部审查额外检出的 4 类隐藏流程 Bug），全部技术验收门槛 **100% 通过**，已具备解除开发冻结并进入后续卷开发的条件。

---

## 一、发现并修复的全部问题清单

### 1. 第十卷 5 个探索节点引用不存在的怪物 ID（阻断型 Bug）

- **文件**：`src/game/data/ultimateAncientLandWorldData.ts`
- **根因**：5 个主线战斗探索节点的 `requiredKills.monsterId` 与第十卷怪物注册表不一致，导致玩家即使达成境界与剧情条件也无法通过正常战斗完成节点。

| 探索节点 ID | 节点名称 | 原错误怪物 ID | 修复后实际怪物 ID |
|---|---|---|---|
| `node_v10_storm_altar` | 蚀纹古坛暗潮样本 | `mob_v10_se_tide_stalker` | `mob_v10_se_dark_moth` |
| `node_v10_carving_wall` | 万古刻痕壁断代考证 | `mob_v10_cr_echo_shade` | `mob_v10_cr_ink_shade` |
| `node_v10_dark_outskirts` | 灰暗荒原净暗灯阵 | `mob_v10_do_dusk_hound` | `mob_v10_do_ash_stalker` |
| `node_v10_dark_battlefield` | 熄灭古烽台稳固阵 | `mob_v10_db_ash_spearman` | `mob_v10_db_fallen_footman` |
| `node_v10_ual_mountains` | 终极石山初入界碑 | `mob_v10_om_stone_walker` | `mob_v10_om_silent_rock` |

### 2. 第三卷八域 8 位向导 NPC 商店引用未注册物品（阻断型 Bug）

- **文件**：`src/game/data/eightRegionsData.ts`
- **根因**：八域全部 8 位区域向导 NPC（`npc_r3_huang_guide` ~ `npc_r3_xuan_guide`）的商店均引用了未注册物品 ID `potion_immortal_spirit`。
- **修复**：统一修正为已注册高阶恢复丹药 `potion_major_heal`，并新增覆盖全部 8 位向导商铺的实际购买回归测试。

### 3. 地图解锁引擎忽略 `prereqMapIds` 及单次遍历顺序漏洞（流程控制级 Bug）

- **文件**：`src/game/systems/questSystem.ts`
- **根因**：
  1. `syncUnlockedMaps()` 原先未检查地图定义中的 `prereqMapIds`，导致高境界可直接绕过石村、帝关等前置地图链。
  2. **深度审查额外检出**：`MAPS` 对象中 `stone_village`（索引 2）排在前置地图 `crimson_mountain`（索引 7）之前，若仅做单趟循环，在同一次同步中满足条件时会出现传递解锁遗漏。
- **修复**：
  - 正式将 `prereqMapIds` 纳入 `syncUnlockedMaps()` 解锁判定。
  - Mod 关闭时，Mod 专属前置地图不阻断原版地图路线。
  - 引入不动点循环（`do { ... } while (unlockedAny)`），确保任意多跳地图链无论在 `MAPS` 中的声明顺序如何都能一次性稳定传递解锁。
  - 保留对老玩家已有 `unlockedMaps` 存档的无损兼容（绝不回退已解锁地图）。

### 4. 【深度审查新发现】第九卷第六章主线任务自动派发 ID 拼写错误（流程遗漏 Bug）

- **文件**：`src/game/systems/seaVoyageSystem.ts`
- **根因**：推进第九卷第六章《堤坝远征》时，代码调用 `acceptQuest(state, 'q_v9_main_3_dam_frontier')`，但实际注册在 `QUESTS` 中的任务 ID 为 `'q_v9_main_3_dam_overlook'`，导致 `acceptQuest` 静默返回 `false`，玩家推进第六章后无法自动接到终章主线任务。
- **修复**：修正为 `acceptQuest(state, 'q_v9_main_3_dam_overlook')`，并新增回归测试验证第六章推进自动激活任务。

### 5. 【深度审查新发现】高卷任务越级接取与过早自动派发漏洞（流程控制 Bug）

- **文件**：`src/game/systems/questSystem.ts`、`src/components/ProgressionViews.tsx`
- **根因**：
  1. `getAvailableQuests()` 未校验 Mod 专属发任务 NPC 所在地图是否已解锁，在玩家领取主线奖励并提升境界后，可能将尚未到达的第三至第十卷主线任务一并提前自动接取。
  2. `ProgressionViews.tsx` 任务面板在渲染未接取任务时仅校验 `prereqQuestId`，未校验 `reqRealmIndex` 与前置 Mod 地图是否解锁，导致 Lv.1 玩家在面板上就能直接点击接取无前置任务的高卷任务并卡在无法完成的状态。
  3. `syncQuestProgress()` 对 `equip` 类型目标仅硬编码检测 `weapon` 槽位。
- **修复**：
  - `getAvailableQuests()` 增加 Mod 专属发任务 NPC 所在地图已解锁校验。
  - `ProgressionViews.tsx` 同时校验前置任务、境界要求与前置区域解锁状态，未满足时展示明确解锁提示（如 `需境界达到【...】` / `需先解锁区域【...】`）。
  - `syncQuestProgress()` 将 `equip` 槽位同步泛化为支持全部装备槽位。

### 6. 【深度审查新发现】Mod 热切换停用再启用时已解锁 Mod 地图丢失（存档连续性 Bug）

- **文件**：`src/game/types.ts`、`src/game/systems/characterAppearanceSystem.ts`
- **根因**：`toggleModPack(state, 'perfect_zhetian', false)` 会快照分桶并从 `state.unlockedMaps` 中移除全部 Mod 地图，但 `ModPackSaveBucket` 原先未记录 `unlockedModMaps`。在严格启用 `prereqMapIds` 门禁后，跨卷进入并停用再启用 Mod 时，部分依赖事件解锁的 Mod 地图无法自动复原。
- **修复**：在 `ModPackSaveBucket` 新增向后兼容的可选字段 `unlockedModMaps?: string[]`；停用 Mod 时完整快照全部已解锁 Mod 地图，重新启用时自动恢复，确保 Mod 关/开热切换 100% 无损。

### 7. 工程脚本与包名规范化

- **文件**：`package.json`
- **修复**：项目名由 `react-example` 修正为 `wdcs-guaji`，并新增标准命令 `npm test`（`node --import tsx --test src/game/engine.test.ts`）。

### 8. 【UI 交互阻塞】15 个无指定交付 NPC 的 `gather_handin` 采集交付探索节点无法完成

- **用户实机反馈示例**：百断山 `支线：分神药园遗株`（`node_bd_side_medicine_garden`）显示 `材料已齐 · 前往交付给【】`，点击后跳转地图却无任何 NPC 可交付。
- **全库排查发现同类节点共 15 个**：
  - 第一卷：`node_bd_side_medicine_garden`（`baiduan_mountain`）
  - 第四卷：13 个道州/仙古支线采集交付节点（`node_v4_upper_ascension_gate_s2` ~ `node_v4_xiangu_layer4_core_s2`）
  - 第八卷：`node_v8_id_elixir_gather`（`v8_id_elixir_mountains`）
- **根因**：`src/components/ExplorationView.tsx` 原先对所有 `gather_handin` 在材料齐备后一律渲染 `前往交付给【targetNpcName}】` 并跳转世界地图；但上述 15 个节点未配置 `targetNpcId`（属于原地祭献/呈献型探索点），在世界地图中找不到对应 NPC。此外，第二卷 `node_v2_bh_side_ocean_harvest`（`src/game/data/volume2Data.ts`）的 `suggestedSkillId` 误填为 `'mining'`，实际材料源于 `'fishing'`。
- **修复**：
  - `ExplorationView.tsx` 区分有无 `targetNpcId`：无 `targetNpcId` 时渲染 `材料已齐 · 交付材料并完成探索`（前置地图已解锁时可直接点击完成，扣除材料并发放奖励）；有 `targetNpcId` 时仍跳转至对应地图人物交付，并补全 `!isMapUnlocked` 按钮禁用保护。
  - 修复 `node_v2_bh_side_ocean_harvest` 的 `suggestedSkillId` 为 `'fishing'`。
  - 修复 `App.tsx` 中第二卷沙盒预设补齐第一卷前置地图，确保从百断山可直接在 UI 验证。

### 9. 短时观摩探索时长显示与非 NPC `requireOnMap` 节点切图流程修复

- **文件**：`src/game/systems/explorationSystem.ts`、`src/components/ExplorationView.tsx`、`src/App.tsx`
- **根因**：
  1. 21 个无 `targetNpcId` 且带 `requireOnMap: true` 的静心观摩节点（第三卷 8 域隐藏观摩 + 第四卷 13 处隐藏观摩），以及已完成击杀但尚未切图的 `combat_clear` 节点，若玩家身处其他地图，在 `古迹探索` 点击按钮会触发错误提示或被重新拉回战斗。
  2. 第四至第七卷 4~5 秒短时观摩因按分钟取整显示为 `0分钟`。
- **修复**：
  - 新增 `formatObservationDuration()`，低于 60 秒按 `X秒` 显示。
  - 对于无 `targetNpcId` 但带 `requireOnMap` 的节点，若目标地图已解锁且前置已齐，`handleInvestigateNode` 与 `handleStartTimedExploration` 自动切图并完成/开启观摩；`investigateExplorationNode` 不再对已达标击杀的节点重复重定向至战斗。

---

## 二、全量数据与流程完整性审计结果

| 审查维度 | 覆盖规模 | 发现问题 | 修复后剩余错误 |
|---|---:|---:|---:|
| 世界地图注册表与 `prereqMapIds` 可达性 | 112 张地图 | 1 类引擎缺陷 + 1 处顺序隐患 | **0** |
| 探索节点全流程运行时与 UI 按钮模拟 | 357 / 357 节点 | 5 处无效怪物 ID + 15 处无 NPC 采集交付阻塞 + 1 处技能引导错误 | **0** |
| 任务生命周期闭环（目标事件 → 完成 → 领奖 → 导航目标） | 61 / 61 任务 | 1 处 Vol 9 派发拼写 + 越级接取漏洞 | **0** |
| 多阶段谜题与选项/答案/奖励完整性 | 98 / 98 谜题 | 0 | **0** |
| NPC 归属地图与商店物品引用 | 118 位 NPC | 8 处八域商店无效物品 ID | **0** |
| 怪物归属地图与掉落表 | 362 种怪物 | 0 | **0** |
| 采集、配方、宗门商店、卷四至卷十专有系统表 | 全量扫描 | 0 | **0** |
| Mod 热切换分桶与老玩家存档兼容 | Vol 1–10 / Schema v8 | 1 处热切换 Mod 地图丢失 | **0** |

---

## 三、仍然保留的设计性封印（非 Bug）

以下内容属于原著世界观保护规则，本次审查确认全部保持生效：
- 尸骸仙帝真身 100% 不可挑战，不提供仙帝级战力替代。
- 仙帝级历史映照严格非战斗，不替代原著石昊终极决战。
- 上苍之上通道严格封印，仅归档坐标。
- 终极古地高层（第四、五层）不设普通刷怪区。

---

## 四、正式技术验证结果（全部实机执行通过）

| 验收项目 | 执行命令 / 环境 | 结果 |
|---|---|---|
| TypeScript 全量类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS（0 错误）** |
| Vite 生产构建 | `npm run build` (`vite build`) | **PASS（1,753 模块，2.03s）** |
| 自动化集成与回归测试 | `npm test`（含新增 8 项 Stage 15 回归测试 Tests 191–198） | **198 / 198 PASS（0 fail，0 skip）** |
| 第十五阶段全流程 Chrome E2E | 真实 Google Chrome + Playwright（生产 `dist/`，含 `支线：分神药园遗株` UI 实点完成、原版零泄漏、新手主线、Lv.1 任务门禁、WDCS1 加密存档、Vol 3–10 视图与热切换保图） | **15 / 15 PASS（0 console error，0 page error）** |
| 第十四阶段终极古地 Chrome E2E 回归 | 真实 Google Chrome + Playwright（生产 `dist/`，9 大子页签 + 15/15 诊断 + 沙盒隔离） | **20 / 20 PASS（0 console error，0 page error）** |
| 跨卷连续存档与老玩家存档兼容回归 | `Stage 15 Test 197`（老存档无损保留 + Vol 1–10 WDCS1 往返 + Mod 热切换） | **PASS** |

---

## 五、开发冻结最终验收清单

- [x] 修复第十卷 5 个探索节点错误怪物引用。
- [x] 修复第三卷八域 8 位向导 NPC 商店无效物品引用。
- [x] 修复地图解锁前置关系 `prereqMapIds` 与多跳传递解锁顺序。
- [x] 修复第九卷第六章主线任务派发 ID 错误。
- [x] 修复高卷任务越级接取与过早自动派发问题。
- [x] 修复 Mod 热切换停用再启用时的 Mod 地图丢失问题。
- [x] 修复 `支线：分神药园遗株` 等 15 个无指定 NPC `gather_handin` 节点 UI 无法交付的问题及短时观摩时长/切图流程。
- [x] 全部 357 个探索节点运行时与 UI 入口闭环验证通过。
- [x] 全部 61 条任务完成、领奖与导航目标验证通过。
- [x] 原有 190 项集成测试保留，新增 8 项 Stage 15 审查回归测试，总计 198 / 198 PASS。
- [x] 正式 TypeScript 检查（`npm run lint`）通过。
- [x] Vite 生产构建（`npm run build`）通过。
- [x] 真实 Chrome Playwright 全流程 E2E（15/15 + 20/20）全部通过。
- [x] 真实玩家跨卷存档与老存档兼容回归通过。
- [x] 修复检查点推送并合并至 GitHub `main`。
