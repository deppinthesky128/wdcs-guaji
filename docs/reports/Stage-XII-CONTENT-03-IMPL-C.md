# Stage XII-CONTENT-03-IMPL-C 交付报告
## 外围资源供需、奖励权益、静心调息、收藏体系及完整玩法闭环

---

## 1. 固定 Git 基线、代码提交及报告交付信息

| 项目 | 值 |
| --- | --- |
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 父分支 | `test/xii-content-03-impl-b` |
| 固定父提交（HEAD） | `969238fc128d055c75c50a415289a66a75c6a70d` |
| 固定父 Tree | `e74c3512f2fc1721b4680152823aa838326ca768` |
| 正式配置冻结提交（R1） | `29c2e2aa263fc177d973f9033dc7c59284a3a48b` |
| 保护基线 `main`（未合并/未修改） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 实施分支 | `test/xii-content-03-impl-c` |
| 代码/UI/测试提交 SHA | `ed2799cb2fc1a59634fa3be163bbcab8e783709e` |
| 代码/UI/测试提交 Tree | `5476da0408e4278ed31c836a90efcf267fe9e5c1` |
| 报告提交（本次后续追加） | 仅新增 `docs/reports/Stage-XII-CONTENT-03-IMPL-C.md` |

> 说明：严禁修改 `main`、创建 PR、强推或覆盖任何历史报告及 R1 冻结 JSON 配置。所有业务代码、UI 与测试先于本报告提交（`ed2799cb2fc1a59634fa3be163bbcab8e783709e`）。

---

## 2. 全部新增及修改文件

| 文件 | 变更类型 | 作用摘要 | 状态分级 |
| --- | --- | --- | --- |
| [`volume12Content03System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12Content03System.ts) | 修改 | 启用 `CURRENT_ACTIVE_STAGES` 中 `'IMPL-C'`；解锁 14 处新 L2 节点与 3 处连续 L2 重复节点；实现 `isV12C03SourceLegallyCompleted`、`grantUniqueV12C03Relic`、`syncV12C03CollectionAchievements`、`syncV12C03CollectionTitles`、`claimPendingV12C03Rewards`（含原子回滚与幂等总结）、`executeV12CalmBreath`、`getV12C03CalmBreathStatus`、`getV12C03PendingEntitlementsOverview`、`getV12C03CollectionOverview` | 已激活·已实际运行验证 |
| [`titlesData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/titlesData.ts) | 修改 | 解除 `万古见证者` 与 `断界问道者` 的 `pendingActivationStage: 'IMPL-C'` 隔离，保持零属性纪念设定与其余 36 项称号不变 | 已激活·已实际运行验证 |
| [`titlesSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/titlesSystem.ts) | 修改 | 在 `syncUnlockedTitles` 内接入 `syncV12C03CollectionTitles(state)` | 已激活·已实际运行验证 |
| [`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) | 修改 | 永久禁用历史无限净蚀函数 `purifyV12CorruptionSafely`（直接返回 `ok: false` 且零副作用），保留净蚀丹药、装备/功法/研究抗蚀及 `0.85`/`60`/`100` 权威规则 | 已激活·已实际运行验证 |
| [`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) | 修改 | 支线领奖时在写入合法完成态与 `c03SideQuests` 后调用 `grantUniqueV12C03Relic` 自动结算遗物、成就与称号 | 已激活·已实际运行验证 |
| [`explorationSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts) | 修改 | 在 `isNodePrereqMet`、`finalizeNodeCompletion`、`settleTimedRepeat`、`startTimedExploration`、`tickExplorationTimers`、`investigateExplorationNode` 激活 `IMPL-C` 一次性/连续 L2 结算与 `l2HighDensitySamples` 同步，维持 `completedAt + cooldownSec * 1000` 冷却与坏结局拦截 | 已激活·已实际运行验证 |
| [`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx) | 修改 | 移除 `purifyV12CorruptionSafely` 调用，改接 `executeV12CalmBreath` 与 `claimPendingV12C03Rewards` 回调并传给 `ExplorationView` / `Volume12View` | 已接线·已验证源码替换 |
| [`ExplorationView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ExplorationView.tsx) | 修改 | 展示当前 `L2 样本持有：X / 199`、待补领提示与一键补领按钮、支线实时遗物收录状态；解锁连续 L2 探索操作入口 | 已接线·已静态渲染验证 |
| [`ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx) | 修改 | 将支线遗物标签从 IMPL-C 待激活提示升级为实时收藏状态反馈 | 已接线·已静态渲染验证 |
| [`Volume12View.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx) | 修改 | 将旧「免费静心净蚀 (-40)」彻底替换为 `v12-calm-breath-button`（`静心调息 (-15)` + 600s 冷却与禁用意图说明）；新增 `v12-c03-overview-panel`（L2 `/ 199` 持有量、待结算权益补领、3 处连续 L2 采样卡、外围 7 章主线/可选完成度区分、14 件遗物图鉴、3 项收藏成就与 2 个纪念称号展示） | 已接线·已静态渲染验证 |
| [`stage_xii_content_03_impl_c.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_content_03_impl_c.test.ts) | 新增 | 覆盖 `C01–C56`、工作包 `IMPL-C-9` 场景 A–H 模拟与始祖残力道影经济观察的新增专项测试 | 已实际运行验证（5/5 通过） |
| `stage_xii_content_03_impl_0.test.ts` / `_impl_a.test.ts` / `_impl_b.test.ts` | 修改 | 对齐原断言 `IMPL-C` 休眠与 L2/遗物/称号延迟的测试用例至 IMPL-C 激活后真实行为 | 已实际运行验证 |
| `stage_xii_map_01.test.ts` / `stage_xii_batch3_3a4.test.ts` / `stage_xii_batch3_polish_01.test.ts` / `stage_xii_content_01_route_verify.test.ts` / `stage_xii_content_02_final_fix_01_title.test.ts` | 修改 | 对齐 `purifyV12CorruptionSafely` 禁用及 `静心调息 (-15)` 文案替换，以及激活称号目录由 36→38 的库容更新 | 已实际运行验证 |
| [`Stage-XII-CONTENT-03-IMPL-C.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-CONTENT-03-IMPL-C.md) | 新增 | 本阶段交付报告（含全部 22 项审计交付内容） | 文档交付 |

---

## 3. 14 份一次性 L2 奖励来源实际结算矩阵

全卷 `mat_v12_primordial_l2_sample` 总需求保持 **199 份**（内部突破 `177` + 科研 `22`，配方消耗 `0`）；`14-02` 旧奖励保留 **2 份**（+150 万铜钱 + `flag_v12_m14_l2_sampled`）；本次正式激活新增 **14 份**（主线 6 + 支线 4 + 隐藏 4），含 `14-02` 总计 **16 份**。

| 序号 | 编号 | settlementSourceId | 类别 | 地图 | 名称 | 新 L2 数量 | 状态 |
| --- | --- | --- | --- | --- | --- | ---: | --- |
| 1 | 14-03 | `node_v12_m14_nine_nether_kill_zone` | 主线（main） | `XII-14` | 九幽杀域 | 1 | 已激活·已运行时实测结算 |
| 2 | 14-04 | `node_v12_m14_myriad_seal_platform` | 主线（main） | `XII-14` | 万法镇封台 | 1 | 已激活·已运行时实测结算 |
| 3 | 15-02 | `node_v12_m15_extreme_star_collapse_altar` | 主线（main） | `XII-15` | 极力崩星道坛 | 1 | 已激活·已运行时实测结算 |
| 4 | 15-05 | `node_v12_m15_black_flame_nirvana_altar` | 主线（main） | `XII-15` | 黑炎涅槃道坛 | 1 | 已激活·已运行时实测结算 |
| 5 | 16-04 | `node_v12_m16_crimson_spear_immortal_platform` | 主线（main） | `XII-16` | 赤锋不朽战台 | 1 | 已激活·已运行时实测结算 |
| 6 | 16-05 | `node_v12_m16_jidao_severing_peak` | 主线（main） | `XII-16` | 祭道断界之巅 | 1 | 已激活·已运行时实测结算 |
| 7 | 14-06 | `node_v12_m14_runaway_primordial_sample` | 支线（side） | `XII-14` | 失控的原初样本 | 1 | 已激活·已运行时实测结算 |
| 8 | 15-09 | `node_v12_m15_nirvana_ancient_nest` | 支线（side） | `XII-15` | 涅槃古巢 | 1 | 已激活·已运行时实测结算 |
| 9 | 16-06 | `node_v12_m16_source_of_auspice_reversal` | 支线（side） | `XII-16` | 祥瑞逆转之源 | 1 | 已激活·已运行时实测结算 |
| 10 | 16-09 | `node_v12_m16_nine_leaf_sword_stele` | 支线（side） | `XII-16` | 九叶剑意遗碑 | 1 | 已激活·已运行时实测结算 |
| 11 | 14-08 | `node_v12_m14_untainted_crystal_core` | 隐藏（hidden） | `XII-14` | 未被污染的晶核 | 1 | 已激活·已运行时实测结算 |
| 12 | 15-10 | `node_v12_m15_untainted_bloodline_mark` | 隐藏（hidden） | `XII-15` | 未被侵染的血脉印记 | 1 | 已激活·已运行时实测结算 |
| 13 | 16-10 | `node_v12_m16_crack_in_undying_shield` | 隐藏（hidden） | `XII-16` | 不朽盾的裂痕 | 1 | 已激活·已运行时实测结算 |
| 14 | 16-11 | `node_v12_m16_price_of_jidao_path` | 隐藏（hidden） | `XII-16` | 祭道之路的代价 | 1 | 已激活·已运行时实测结算 |
| 保留 | 14-02 | `node_v12_m14_isolation_sampling` | 原主线旧节点 | `XII-14` | 高浓原初碎片隔离采样 | 保留 2 | 原样保留（不计入新增 14 预算） |

> 分类统计：`XII-14`（4 新 + 2 旧 = 6）、`XII-15`（4 新）、`XII-16`（6 新）；按类型：新增 6 主线 + 4 支线 + 4 隐藏 = 14 份（含旧 14-02 共 16 份），全部由 `startTimedExploration` → `tickExplorationTimers` 与 `C01-C10` 实测到账。

---

## 4. 三个持续 L2 节点实际运行矩阵

全部遵循冷却起算规则 `completedAt + cooldownSec * 1000`；首次完成结算 `firstReward`（计入 236M 一次性预算，不含 L2），二次及以上合法探索按冻结配置结算 `repeatReward` 产出 `mat_v12_primordial_l2_sample` 并同步 `primordialResearch.l2HighDensitySamples`。

| 编号 | nodeId | 地图 | 探索耗时 | 冷却 | 周期 | 单次 L2（重复） | 理论串行效率（仅作测算） | 前置门槛 | 验证结果 |
| --- | --- | --- | ---: | ---: | ---: | --- | ---: | --- | --- |
| 14-10 | `node_v12_m14_isolation_sampling_station` | `XII-14` | 40s | 180s | 220s | `1` 份 | 16.36 份/h | P3 + `14-02` + `flag_v12_c03_puz_p05_cleared` | 跨图/未满前置/伪造时间/取消/冷却内/重结算均拒绝；期满成功产 L2 |
| 15-12 | `node_v12_m15_ten_fiends_dao_residue` | `XII-15` | 45s | 240s | 285s | `1–2` 份（均 1.5） | 18.95 份/h | P3 + `15-05` | 取消零奖、冷却跨存档与切图保持、完成与再产 L2 正常 |
| 16-12 | `node_v12_m16_jidao_severing_primordial_source` | `XII-16` | 50s | 300s | 350s | `2` 份 | 20.57 份/h | P3 + `16-05` | 坏结局态封禁、1ms 未满冷却拒入、精确期满产 2 份 L2 |

> 三处理论串行效率合计为 **55.88 份/h**（`16.36 + 18.95 + 20.57`），UI 已明确标注单次 formal 产量、耗时与冷却，不将理论时薪写成保底产出。

---

## 5. 延迟权益补全及防重复结算验证

1. **老档分项补全逻辑（`claimPendingV12C03Rewards`）**：
   - 对 IMPL-A/B 阶段已合法完成（`isV12C03SourceLegallyCompleted === true`）但处于 `normalSettled: true, l2Settled: false, pendingL2Qty > 0` 的来源，仅补发缺失的 `mat_v12_primordial_l2_sample`，**严禁**重复发放铜钱、L1 或丹药。
   - 对 IMPL-A/B 阶段已合法领奖的支线（`status === 'claimed'` + `pendingRelicId`），补全 `state.volume12.c03Relics` 并联动触发 `syncV12C03CollectionAchievements` 与 `syncV12C03CollectionTitles`。
2. **伪造字段拦截（`C14`）**：仅在存档中手动写入 `pendingL2Qty: 1`、`pendingRelicId` 或虚假 `c03CollectionAchievements`，但缺少对应节点完成标记 `c03CompletedNodes`/`completedNodes` + `completionFlags` 或对应支线 `claimed` + 目标节点完成证据时，补领严格拒绝。
3. **原子回滚验证（`C16`）**：通过 `Number.MAX_SAFE_INTEGER` 背包上限注入，在 `draftState` 阶段提前失败并返回 `ok: false`；原始库存、铜钱、`c03Relics` 及全部 14 项 `pendingL2Sources` 零损坏、零丢失，释放空间后一次补领全部成功（14 L2 + 14 遗物 + 3 成就 +30M 铜钱 + 2 称号）。
4. **严格幂等（`C15`）**：补领完成后再次调用 `claimPendingV12C03Rewards` 返回 `ok: false`（`l2Granted: 0, relicsGranted: [], achievementCopper: 0`）。

---

## 6. 108 条奖励来源完整账本

按类别分布：`legacy_existing_node` 7 条 + `main_node` 27 条 + `side_node` 26 条 + `hidden_node` 16 条 + `repeat_node` 14 条 + `side_quest` 14 条 + `puzzle`（独立 P05）1 条 + `collection_achievement` 3 条 = **108 条唯一来源**（8 座其余机关与宿主节点合并结算，无二次独立发奖）。

| # | settlementSourceId | 类别 | 地图 | 名称 | 旧产保留 | 计入新预算 | 铜钱 | L1 | L2 | 丹药 | 遗物/称号 |
| --- | --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| 1 | `node_v12_m10_grey_fog_observation` | legacy_existing_node | xii_m10_grey_fog_border | 灰雾边境·初次原初物质观测 | true | false | 1500000 | 0 | 0 | 0 | - |
| 2 | `node_v12_m10_nameless_warden_camp` | main_node | xii_m10_grey_fog_border | 无名巡守遗营 | false | true | 2000000 | 1 | 0 | 0 | - |
| 3 | `node_v12_m10_grey_fog_rebirth_site` | main_node | xii_m10_grey_fog_border | 灰雾重生地 | false | true | 2000000 | 1 | 0 | 0 | - |
| 4 | `node_v12_m10_origin_sever_stele` | main_node | xii_m10_grey_fog_border | 断源观测碑 | false | true | 4000000 | 3 | 0 | 0 | - |
| 5 | `node_v12_m10_broken_warden_token` | side_node | xii_m10_grey_fog_border | 破损巡守令 | false | true | 1500000 | 1 | 0 | 0 | - |
| 6 | `node_v12_m10_abandoned_shelter` | side_node | xii_m10_grey_fog_border | 被遗弃的避难所 | false | true | 1500000 | 1 | 0 | 0 | - |
| 7 | `node_v12_m10_call_in_deep_fog` | side_node | xii_m10_grey_fog_border | 灰雾深处的呼唤 | false | true | 1500000 | 1 | 0 | 0 | - |
| 8 | `node_v12_m10_lingering_obsession` | hidden_node | xii_m10_grey_fog_border | 未曾消散的执念 | false | true | 2000000 | 2 | 0 | 0 | - |
| 9 | `node_v12_m10_nameless_last_sword` | hidden_node | xii_m10_grey_fog_border | 无名修士的最后一剑 | false | true | 2000000 | 3 | 0 | 1 | - |
| 10 | `node_v12_m10_fogwood_grove` | repeat_node | xii_m10_grey_fog_border | 驱雾古木林 | false | true | 1500000 | 0 | 0 | 0 | - |
| 11 | `node_v12_m10_grey_fog_deposit` | repeat_node | xii_m10_grey_fog_border | 灰雾凝结层 | false | true | 1500000 | 0 | 0 | 0 | - |
| 12 | `node_v12_m11_sacrifice_cycle_audit` | legacy_existing_node | xii_m11_eternal_sacrifice_war_plain | 万古祭战原·大祭周期战痕考证 | true | false | 1500000 | 0 | 0 | 0 | - |
| 13 | `node_v12_m11_ruined_civilization_city` | main_node | xii_m11_eternal_sacrifice_war_plain | 残破文明遗城 | false | true | 2000000 | 1 | 0 | 0 | - |
| 14 | `node_v12_m11_broken_sacrifice_array` | main_node | xii_m11_eternal_sacrifice_war_plain | 断裂祭祀古阵 | false | true | 2000000 | 1 | 0 | 0 | - |
| 15 | `node_v12_m11_great_sacrifice_chronicle_stele` | main_node | xii_m11_eternal_sacrifice_war_plain | 大祭纪年碑 | false | true | 4000000 | 3 | 0 | 0 | - |
| 16 | `node_v12_m11_undying_corpse_field` | main_node | xii_m11_eternal_sacrifice_war_plain | 不灭尸骸战场 | false | true | 2000000 | 1 | 0 | 0 | - |
| 17 | `node_v12_m11_buried_civilization_tome` | side_node | xii_m11_eternal_sacrifice_war_plain | 沉埋的文明典籍 | false | true | 1500000 | 1 | 0 | 0 | - |
| 18 | `node_v12_m11_last_sacrifice_city` | side_node | xii_m11_eternal_sacrifice_war_plain | 最后一座祭战城 | false | true | 1500000 | 1 | 0 | 0 | - |
| 19 | `node_v12_m11_myriad_altar_ruin` | side_node | xii_m11_eternal_sacrifice_war_plain | 万灵祭祀残坛 | false | true | 1500000 | 1 | 0 | 0 | - |
| 20 | `node_v12_m11_broken_halberd_ancient_armor` | side_node | xii_m11_eternal_sacrifice_war_plain | 断戟与古甲 | false | true | 1500000 | 1 | 0 | 0 | - |
| 21 | `node_v12_m11_unrecorded_epoch` | hidden_node | xii_m11_eternal_sacrifice_war_plain | 未被记录的纪元 | false | true | 2000000 | 2 | 0 | 0 | - |
| 22 | `node_v12_m11_no_return_banner` | hidden_node | xii_m11_eternal_sacrifice_war_plain | 无人归来的战旗 | false | true | 2000000 | 2 | 0 | 0 | - |
| 23 | `node_v12_m11_epoch_bone_stratum` | repeat_node | xii_m11_eternal_sacrifice_war_plain | 纪元埋骨层 | false | true | 1500000 | 0 | 0 | 0 | - |
| 24 | `node_v12_m11_sacrifice_power_stratum` | repeat_node | xii_m11_eternal_sacrifice_war_plain | 祭力沉积带 | false | true | 1500000 | 0 | 0 | 0 | - |
| 25 | `node_v12_m12_samsara_ferry` | main_node | xii_m12_era_samsara_sea | 纪元轮回渡口 | false | true | 2000000 | 1 | 0 | 0 | - |
| 26 | `node_v12_m12_yefan_henren_and_diguan` | legacy_existing_node | xii_m12_era_samsara_sea | 逆乱时空残影·帝关石昊跨时空支线 | true | false | 1500000 | 0 | 0 | 0 | - |
| 27 | `node_v12_m12_myriad_emperor_echo` | main_node | xii_m12_era_samsara_sea | 天帝残响 | false | true | 2000000 | 1 | 0 | 0 | - |
| 28 | `node_v12_m12_epoch_reconstruction_array` | main_node | xii_m12_era_samsara_sea | 纪元重构古阵 | false | true | 4000000 | 3 | 0 | 0 | - |
| 29 | `node_v12_m12_war_emperor_shadow` | main_node | xii_m12_era_samsara_sea | 万古祭战帝影 | false | true | 2000000 | 1 | 0 | 0 | - |
| 30 | `node_v12_m12_nameless_epoch_dawn` | side_node | xii_m12_era_samsara_sea | 无名纪元的黎明 | false | true | 1500000 | 1 | 0 | 0 | - |
| 31 | `node_v12_m12_ancient_boat_in_samsara` | side_node | xii_m12_era_samsara_sea | 轮回海中的古舟 | false | true | 1500000 | 1 | 0 | 0 | - |
| 32 | `node_v12_m12_truncated_history` | side_node | xii_m12_era_samsara_sea | 被截断的历史 | false | true | 1500000 | 1 | 0 | 0 | - |
| 33 | `node_v12_m12_sage_scripture_legacy` | side_node | xii_m12_era_samsara_sea | 先贤遗留道卷 | false | true | 1500000 | 1 | 0 | 0 | - |
| 34 | `node_v12_m12_undying_lantern` | hidden_node | xii_m12_era_samsara_sea | 不曾熄灭的灯火 | false | true | 2000000 | 2 | 0 | 0 | - |
| 35 | `node_v12_m12_stele_beyond_time` | hidden_node | xii_m12_era_samsara_sea | 时间之外的碑文 | false | true | 2000000 | 2 | 0 | 0 | - |
| 36 | `node_v12_m12_echo_at_samsara_end` | hidden_node | xii_m12_era_samsara_sea | 轮回尽头的回声 | false | true | 2000000 | 3 | 0 | 1 | - |
| 37 | `node_v12_m12_echo_confluence` | repeat_node | xii_m12_era_samsara_sea | 纪元残响汇流处 | false | true | 1500000 | 0 | 0 | 0 | - |
| 38 | `node_v12_m12_samsara_law_stratum` | repeat_node | xii_m12_era_samsara_sea | 轮回法则沉积层 | false | true | 1500000 | 0 | 0 | 0 | - |
| 39 | `node_v12_m13_huang_solitary_projection` | legacy_existing_node | xii_m13_huang_solitary_battle_ruins | 史诗投影·荒天帝独战八大始祖 | true | false | 1500000 | 0 | 0 | 0 | - |
| 40 | `node_v12_m13_eternal_sword_marks` | main_node | xii_m13_huang_solitary_battle_ruins | 万古剑痕 | false | true | 2000000 | 1 | 0 | 0 | - |
| 41 | `node_v12_m13_ancestor_force_infection_zone` | main_node | xii_m13_huang_solitary_battle_ruins | 始祖残力侵染区 | false | true | 2000000 | 1 | 0 | 0 | - |
| 42 | `node_v12_m13_tahua_dao_shadow_terrace` | main_node | xii_m13_huang_solitary_battle_ruins | 他化道影台 | false | true | 2000000 | 1 | 0 | 0 | - |
| 43 | `node_v12_m13_origin_sever_deduction_array` | main_node | xii_m13_huang_solitary_battle_ruins | 断源推演古阵 | false | true | 4000000 | 3 | 0 | 0 | - |
| 44 | `node_v12_m13_huang_emperor_final_echo` | main_node | xii_m13_huang_solitary_battle_ruins | 荒帝遗音 | false | true | 2000000 | 1 | 0 | 0 | - |
| 45 | `node_v12_m13_broken_time_river` | side_node | xii_m13_huang_solitary_battle_ruins | 断裂的岁月长河 | false | true | 1500000 | 1 | 0 | 0 | - |
| 46 | `node_v12_m13_infinite_sword_intent_depths` | side_node | xii_m13_huang_solitary_battle_ruins | 无尽剑意深处 | false | true | 1500000 | 1 | 0 | 0 | - |
| 47 | `node_v12_m13_unfinished_origin_deduction` | side_node | xii_m13_huang_solitary_battle_ruins | 未完成的断源推演 | false | true | 1500000 | 1 | 0 | 0 | - |
| 48 | `node_v12_m13_eternity_watching_stele` | side_node | xii_m13_huang_solitary_battle_ruins | 守望万古的石碑 | false | true | 1500000 | 1 | 0 | 0 | - |
| 49 | `node_v12_m13_tahua_eternity_afterimage` | hidden_node | xii_m13_huang_solitary_battle_ruins | 他化万古残影 | false | true | 2000000 | 3 | 0 | 1 | - |
| 50 | `node_v12_m13_ancestor_retreat_mark` | hidden_node | xii_m13_huang_solitary_battle_ruins | 始祖退却之痕 | false | true | 2000000 | 2 | 0 | 0 | - |
| 51 | `node_v12_m13_silent_solitary_walker` | hidden_node | xii_m13_huang_solitary_battle_ruins | 无声的独行者 | false | true | 2000000 | 3 | 0 | 1 | - |
| 52 | `node_v12_m13_huang_battle_mark_aftermath` | repeat_node | xii_m13_huang_solitary_battle_ruins | 荒帝战痕余韵 | false | true | 1500000 | 0 | 0 | 0 | - |
| 53 | `node_v12_m14_ominous_infection_border` | main_node | xii_m14_ominous_infection_plain | 不祥侵染边界 | false | true | 2000000 | 1 | 0 | 0 | - |
| 54 | `node_v12_m14_isolation_sampling` | legacy_existing_node | xii_m14_ominous_infection_plain | 高浓原初碎片隔离采样 | true | false | 1500000 | 0 | 2 | 0 | - |
| 55 | `node_v12_m14_nine_nether_kill_zone` | main_node | xii_m14_ominous_infection_plain | 九幽杀域 | false | true | 2000000 | 1 | 1 | 0 | - |
| 56 | `node_v12_m14_myriad_seal_platform` | main_node | xii_m14_ominous_infection_plain | 万法镇封台 | false | true | 2000000 | 1 | 1 | 0 | - |
| 57 | `node_v12_m14_deserted_purify_camp` | side_node | xii_m14_ominous_infection_plain | 废弃净蚀营地 | false | true | 1500000 | 1 | 0 | 0 | - |
| 58 | `node_v12_m14_runaway_primordial_sample` | side_node | xii_m14_ominous_infection_plain | 失控的原初样本 | false | true | 1500000 | 1 | 1 | 0 | - |
| 59 | `node_v12_m14_dao_pattern_in_depths` | side_node | xii_m14_ominous_infection_plain | 侵染深处的道纹 | false | true | 1500000 | 1 | 0 | 0 | - |
| 60 | `node_v12_m14_untainted_crystal_core` | hidden_node | xii_m14_ominous_infection_plain | 未被污染的晶核 | false | true | 2000000 | 2 | 1 | 1 | - |
| 61 | `node_v12_m14_primordial_anomaly_record` | hidden_node | xii_m14_ominous_infection_plain | 原初物质异常记录 | false | true | 2000000 | 2 | 0 | 1 | - |
| 62 | `node_v12_m14_isolation_sampling_station` | repeat_node | xii_m14_ominous_infection_plain | 隔离采样区 | false | true | 1500000 | 0 | 0 | 0 | - |
| 63 | `node_v12_m14_purify_spirit_herb_patch` | repeat_node | xii_m14_ominous_infection_plain | 净蚀灵植群 | false | true | 1500000 | 0 | 0 | 0 | - |
| 64 | `node_v12_m14_ominous_crystal_stratum` | repeat_node | xii_m14_ominous_infection_plain | 不祥结晶沉积层 | false | true | 1500000 | 0 | 0 | 0 | - |
| 65 | `node_v12_m15_fiend_dao_analysis` | legacy_existing_node | xii_m15_ten_fiends_corruption_domain | 十凶堕化道坛解析 | true | false | 1500000 | 0 | 0 | 0 | - |
| 66 | `node_v12_m15_extreme_star_collapse_altar` | main_node | xii_m15_ten_fiends_corruption_domain | 极力崩星道坛 | false | true | 2000000 | 1 | 1 | 0 | - |
| 67 | `node_v12_m15_yin_yang_rotation_altar` | main_node | xii_m15_ten_fiends_corruption_domain | 阴阳轮转道坛 | false | true | 2000000 | 1 | 0 | 0 | - |
| 68 | `node_v12_m15_decaying_dragon_might_altar` | main_node | xii_m15_ten_fiends_corruption_domain | 腐朽龙威道坛 | false | true | 2000000 | 1 | 0 | 0 | - |
| 69 | `node_v12_m15_black_flame_nirvana_altar` | main_node | xii_m15_ten_fiends_corruption_domain | 黑炎涅槃道坛 | false | true | 2000000 | 1 | 1 | 0 | - |
| 70 | `node_v12_m15_ultimate_strength_stele` | side_node | xii_m15_ten_fiends_corruption_domain | 力之极境残碑 | false | true | 1500000 | 1 | 0 | 0 | - |
| 71 | `node_v12_m15_yin_yang_reversal_array` | side_node | xii_m15_ten_fiends_corruption_domain | 阴阳逆转古阵 | false | true | 3500000 | 3 | 0 | 0 | - |
| 72 | `node_v12_m15_true_dragon_undying_scale` | side_node | xii_m15_ten_fiends_corruption_domain | 真龙不灭鳞 | false | true | 1500000 | 1 | 0 | 0 | - |
| 73 | `node_v12_m15_nirvana_ancient_nest` | side_node | xii_m15_ten_fiends_corruption_domain | 涅槃古巢 | false | true | 3500000 | 3 | 1 | 0 | - |
| 74 | `node_v12_m15_untainted_bloodline_mark` | hidden_node | xii_m15_ten_fiends_corruption_domain | 未被侵染的血脉印记 | false | true | 2000000 | 2 | 1 | 1 | - |
| 75 | `node_v12_m15_true_purpose_of_altars` | hidden_node | xii_m15_ten_fiends_corruption_domain | 堕化道坛的真正用途 | false | true | 2000000 | 2 | 0 | 1 | - |
| 76 | `node_v12_m15_ten_fiends_dao_residue` | repeat_node | xii_m15_ten_fiends_corruption_domain | 十凶道则残力 | false | true | 1500000 | 0 | 0 | 0 | - |
| 77 | `node_v12_m15_corrupted_bloodline_stratum` | repeat_node | xii_m15_ten_fiends_corruption_domain | 堕化血脉沉积层 | false | true | 1500000 | 0 | 0 | 0 | - |
| 78 | `node_v12_m16_anlan_mist_record` | legacy_existing_node | xii_m16_jidao_severed_mountain | 封存安澜投雾转化档案 | true | false | 1500000 | 0 | 0 | 0 | - |
| 79 | `node_v12_m16_reverse_auspice_thunder_altar` | main_node | xii_m16_jidao_severed_mountain | 逆瑞寂雷双坛 | false | true | 2000000 | 1 | 0 | 0 | - |
| 80 | `node_v12_m16_time_severing_dao_altar` | main_node | xii_m16_jidao_severed_mountain | 光阴斩道双坛 | false | true | 4000000 | 3 | 0 | 0 | - |
| 81 | `node_v12_m16_crimson_spear_immortal_platform` | main_node | xii_m16_jidao_severed_mountain | 赤锋不朽战台 | false | true | 2000000 | 1 | 1 | 0 | - |
| 82 | `node_v12_m16_jidao_severing_peak` | main_node | xii_m16_jidao_severed_mountain | 祭道断界之巅 | false | true | 4000000 | 3 | 1 | 0 | - |
| 83 | `node_v12_m16_source_of_auspice_reversal` | side_node | xii_m16_jidao_severed_mountain | 祥瑞逆转之源 | false | true | 1500000 | 1 | 1 | 0 | - |
| 84 | `node_v12_m16_silent_lightning_ruin_array` | side_node | xii_m16_jidao_severed_mountain | 寂灭雷劫残阵 | false | true | 1500000 | 1 | 0 | 0 | - |
| 85 | `node_v12_m16_broken_time_marks` | side_node | xii_m16_jidao_severed_mountain | 破碎的光阴刻痕 | false | true | 1500000 | 1 | 0 | 0 | - |
| 86 | `node_v12_m16_nine_leaf_sword_stele` | side_node | xii_m16_jidao_severed_mountain | 九叶剑意遗碑 | false | true | 1500000 | 1 | 1 | 0 | - |
| 87 | `node_v12_m16_crack_in_undying_shield` | hidden_node | xii_m16_jidao_severed_mountain | 不朽盾的裂痕 | false | true | 2000000 | 2 | 1 | 1 | - |
| 88 | `node_v12_m16_price_of_jidao_path` | hidden_node | xii_m16_jidao_severed_mountain | 祭道之路的代价 | false | true | 2000000 | 2 | 1 | 1 | - |
| 89 | `node_v12_m16_jidao_severing_primordial_source` | repeat_node | xii_m16_jidao_severed_mountain | 断界原初残源 | false | true | 1500000 | 0 | 0 | 0 | - |
| 90 | `node_v12_m16_jidao_law_stratum` | repeat_node | xii_m16_jidao_severed_mountain | 祭道法则沉积层 | false | true | 1500000 | 0 | 0 | 0 | - |
| 91 | `q_v12_side_m10_unreturned_warden` | side_quest | xii_m10_grey_fog_border | 未归的巡守者 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_01_nameless_warden_token` |
| 92 | `q_v12_side_m10_fog_obsession` | side_quest | xii_m10_grey_fog_border | 灰雾中的旧日执念 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_02_fog_memory_crystal` |
| 93 | `q_v12_side_m11_forgotten_civilization` | side_quest | xii_m11_eternal_sacrifice_war_plain | 被遗忘的文明 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_03_eternal_civ_scroll` |
| 94 | `q_v12_side_m11_last_banner` | side_quest | xii_m11_eternal_sacrifice_war_plain | 最后一面战旗 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_04_undying_war_banner` |
| 95 | `q_v12_side_m12_samsara_traveler` | side_quest | xii_m12_era_samsara_sea | 轮回海中的旅人 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_05_epoch_boat_shard` |
| 96 | `q_v12_side_m12_undying_epoch_lamp` | side_quest | xii_m12_era_samsara_sea | 不曾熄灭的纪元 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_06_eternal_lantern_wick` |
| 97 | `q_v12_side_m13_eternal_sole_walker` | side_quest | xii_m13_huang_solitary_battle_ruins | 独战万古 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_07_huang_battle_mark_rubbing` |
| 98 | `q_v12_side_m13_unfinished_origin_way` | side_quest | xii_m13_huang_solitary_battle_ruins | 未完成的断源之路 | false | true | 3000000 | 2 | 0 | 1 | `relic_xii_c03_08_origin_sever_deduction_scroll` |
| 99 | `q_v12_side_m14_purifier_last_wish` | side_quest | xii_m14_ominous_infection_plain | 净蚀者的遗愿 | false | true | 3000000 | 3 | 0 | 1 | `relic_xii_c03_09_clear_origin_jade` |
| 100 | `q_v12_side_m14_primordial_mystery` | side_quest | xii_m14_ominous_infection_plain | 原初物质之谜 | false | true | 3000000 | 3 | 0 | 1 | `relic_xii_c03_10_sealed_primordial_crystal` |
| 101 | `q_v12_side_m15_extreme_yin_yang` | side_quest | xii_m15_ten_fiends_corruption_domain | 极力与阴阳 | false | true | 3000000 | 3 | 0 | 1 | `relic_xii_c03_11_extreme_dual_dao_seal` |
| 102 | `q_v12_side_m15_dragon_phoenix_secret` | side_quest | xii_m15_ten_fiends_corruption_domain | 龙凤不灭之秘 | false | true | 3000000 | 3 | 0 | 1 | `relic_xii_c03_12_dragon_phoenix_nirvana_mark` |
| 103 | `q_v12_side_m16_time_silence` | side_quest | xii_m16_jidao_severed_mountain | 光阴与寂灭 | false | true | 3000000 | 3 | 0 | 1 | `relic_xii_c03_13_eternal_time_engraving` |
| 104 | `q_v12_side_m16_jidao_severing_proof` | side_quest | xii_m16_jidao_severed_mountain | 祭道断界之证 | false | true | 3000000 | 3 | 0 | 1 | `relic_xii_c03_14_undying_severing_stele` |
| 105 | `puz_v12_m14_primordial_isolation_array` | puzzle | xii_m14_ominous_infection_plain | 原初物质隔离阵 | false | true | 2000000 | 2 | 0 | 0 | - |
| 106 | `ach_v12_c03_epoch_all_sacrificed` | collection_achievement | - | 万古皆祭 | false | true | 8000000 | 0 | 0 | 0 | `title_v12_c03_eternal_witness` |
| 107 | `ach_v12_c03_dao_unyielding` | collection_achievement | - | 大道不屈 | false | true | 10000000 | 0 | 0 | 0 | `title_v12_c03_severing_seeker` |
| 108 | `ach_v12_c03_eternal_severing_record` | collection_achievement | - | 万古断界录 | false | true | 12000000 | 0 | 0 | 0 | - |

---

## 7. 一次性铜钱、材料及丹药预算核验

已在 `C17–C20` 针对 `VOLUME12_C03_REWARD_LEDGER` 108 条来源逐行聚合校验，所有口径严守 R1 冻结预算：

| 分项 | R1 冻结预算 | 运行实测聚合 | 差异 | 备注 |
| --- | ---: | ---: | ---: | --- |
| 新增节点铜钱桶（`bucketNodeCopper`） | 146,000,000 | 146,000,000 | 0 | 含 83 新增节点一次性/首赏铜钱 |
| 新增机关铜钱桶（`bucketPuzzleCopper`） | 18,000,000 | 18,000,000 | 0 | 8 合并机关 16M + 独立 P05 2M |
| 新增支线铜钱桶（`bucketQuestCopper`） | 42,000,000 | 42,000,000 | 0 | 14 条支线 × 3,000,000 |
| 新增成就铜钱桶（`bucketAchievementCopper`） | 30,000,000 | 30,000,000 | 0 | 8M + 10M + 12M |
| **新增一次性铜钱总计** | **236,000,000** | **236,000,000** | **0** | 不含 7 旧节点 10.5M、重复次赏、Boss 战收益 |
| 新增 L1 碎片（`mat_v12_primordial_l1_fragment`） | 141 份 | 141 份 | 0 | - |
| 新增一次性 L2 样本（`mat_v12_primordial_l2_sample`） | 14 份 | 14 份 | 0 | 保留旧 14-02 的 2 份，合计 16 份；全卷总需 199 不变 |
| 新增净蚀丹药（`pill_v12_*`） | 24 份 | 24 份 | 0 | - |

---

## 8. 静心调息实际运行及旧入口替换证明

1. **字段与正式规则**：
   - 持久化字段：`state.volume12.calmBreathReadyAtMs`。
   - 单次效果：降低 **15 点** 侵蚀（下限封底 `0`），写入 `Math.floor(effectiveNow) + 600_000`（冷却 **600 秒**）。
   - 零侵蚀拒绝：侵蚀 `<= 0` 直接拒绝且不消耗冷却（`calmBreathReadyAtMs` 保持不变）。
   - 状态隔离：仅在线非战斗态且处于合法已解锁的第十二卷地图内可用；离线结算（`runWithV12OfflineSettlementContext`、`calculateAndApplyOfflineProgress`）、战斗态（`activity.type === 'combat'`）、坏结局只读锁定（`endingReached === 'corruption_ending'` / `endingLocked`）、终局独立战斗态（`altarFinalBattle.active`）与未入卷/越权地图一律拒绝。
2. **旧入口彻底下线证明**：
   - `volume12System.ts`：`purifyV12CorruptionSafely` 函数体已改为强制返回 `{ ok: false, value: before, message: '无限静心净蚀入口已由【静心调息】替换废弃...' }` 且不修改任何状态或写入冷却。
   - `App.tsx`：全文件检索确认零 `purifyV12CorruptionSafely` 调用，净蚀操作唯一由 `executeV12CalmBreath` 处理。
   - `Volume12View.tsx`：旧「免费静心净蚀 (-40)」按钮已删除，替换为 `data-testid="v12-calm-breath-button"` 的 `静心调息 (-15)` 按钮及 600s 倒计时/禁用说明。
   - 既有合法净蚀与规则保持不变：`pill_v12_clear_origin_elixir`（-40）、`pill_v12_pure_lotus_dew`（-65）、功法/装备/研究抗蚀（总上限 `0.85`）、离线封顶 `60`、在线坏结局阈值 `100` 均经 `C30–C31` 与 `stage_xii_batch3_3a4` 验证正常。

---

## 9. 14 件遗物实施矩阵

全部注册于 `VOLUME12_C03_RELICS`，由 `questSystem.ts` 支线领奖实时授予并写入 `state.volume12.c03Relics`，零永久属性且重复领取不叠加数量；旧档未领遗物可通过 `claimPendingV12C03Rewards` 合法补全。

| 序号 | relicId | 名称 | 系列 | 地图 | 唯一来源支线（`sourceQuestId`） | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `relic_xii_c03_01_nameless_warden_token` | 无名巡守令 | 外围纪元 | XII-10 | `q_v12_side_m10_unreturned_warden` | 已激活·已实测收录 |
| 2 | `relic_xii_c03_02_fog_memory_crystal` | 灰雾残忆晶 | 外围纪元 | XII-10 | `q_v12_side_m10_fog_obsession` | 已激活·已实测收录 |
| 3 | `relic_xii_c03_03_eternal_civ_scroll` | 万古文明残卷 | 外围纪元 | XII-11 | `q_v12_side_m11_forgotten_civilization` | 已激活·已实测收录 |
| 4 | `relic_xii_c03_04_undying_war_banner` | 不灭祭战旗 | 外围纪元 | XII-11 | `q_v12_side_m11_last_banner` | 已激活·已实测收录 |
| 5 | `relic_xii_c03_05_epoch_boat_shard` | 纪元古舟残片 | 外围纪元 | XII-12 | `q_v12_side_m12_samsara_traveler` | 已激活·已实测收录 |
| 6 | `relic_xii_c03_06_eternal_lantern_wick` | 万古长明灯芯 | 外围纪元 | XII-12 | `q_v12_side_m12_undying_epoch_lamp` | 已激活·已实测收录 |
| 7 | `relic_xii_c03_07_huang_battle_mark_rubbing` | 荒帝战痕拓印 | 外围纪元 | XII-13 | `q_v12_side_m13_eternal_sole_walker` | 已激活·已实测收录 |
| 8 | `relic_xii_c03_08_origin_sever_deduction_scroll` | 断源推演残卷 | 外围纪元 | XII-13 | `q_v12_side_m13_unfinished_origin_way` | 已激活·已实测收录 |
| 9 | `relic_xii_c03_09_clear_origin_jade` | 清源古玉 | 缓冲法则 | XII-14 | `q_v12_side_m14_purifier_last_wish` | 已激活·已实测收录 |
| 10 | `relic_xii_c03_10_sealed_primordial_crystal` | 封存原初晶核 | 缓冲法则 | XII-14 | `q_v12_side_m14_primordial_mystery` | 已激活·已实测收录 |
| 11 | `relic_xii_c03_11_extreme_dual_dao_seal` | 极境双道印 | 缓冲法则 | XII-15 | `q_v12_side_m15_extreme_yin_yang` | 已激活·已实测收录 |
| 12 | `relic_xii_c03_12_dragon_phoenix_nirvana_mark` | 龙凤涅槃残纹 | 缓冲法则 | XII-15 | `q_v12_side_m15_dragon_phoenix_secret` | 已激活·已实测收录 |
| 13 | `relic_xii_c03_13_eternal_time_engraving` | 万古光阴刻印 | 缓冲法则 | XII-16 | `q_v12_side_m16_time_silence` | 已激活·已实测收录 |
| 14 | `relic_xii_c03_14_undying_severing_stele` | 不朽断界残碑 | 缓冲法则 | XII-16 | `q_v12_side_m16_jidao_severing_proof` | 已激活·已实测收录 |

---

## 10. 3 项收藏成就及奖励实施矩阵

持久化字段：`state.volume12.c03CollectionAchievements`；仅校验对应遗物及其合法支线完成证明，伪造数量无效；奖励严格发放一次（总计 `30,000,000` 铜钱，零属性点）。

| achievementId | 名称 | 解锁条件 | 铜钱奖励 | 联动称号 | 验证结果 |
| --- | --- | --- | ---: | --- | --- |
| `ach_v12_c03_epoch_all_sacrificed` | 万古皆祭 | 集齐外围 8 件纪元遗物（`relic_xii_c03_01..08`） | 8,000,000 | 万古见证者 | 实测一次发奖 + 幂等防重发 |
| `ach_v12_c03_dao_unyielding` | 大道不屈 | 集齐缓冲 6 件道则遗物（`relic_xii_c03_09..14`） | 10,000,000 | 断界问道者 | 实测一次发奖 + 幂等防重发 |
| `ach_v12_c03_eternal_severing_record` | 万古断界录 | 集齐全部 14 件外围遗物 | 12,000,000 | - | 实测一次发奖 + 幂等防重发 |

---

## 11. 两个纪念称号实际激活证明

1. 已从 `titlesData.ts` 正式移除 `万古见证者` 与 `断界问道者` 的 `pendingActivationStage: 'IMPL-C'` 隔离标记；`TITLE_CATALOG` 与 `getTitleLibraryEntries(state)` 库容由原 36 项扩展至 **38 项**（原有 36 项属性、来源、解锁条件及 `OverviewCharacterView` / `stage_xii_content_02_final_fix_01_title.test.ts` 测试保持不变）。
2. 两项称号 `equippedBonuses: {}`、`passiveBonuses: {}` 严格零属性；`C36–C37` 实测佩戴与卸下前后的 `computeDerivedStats(state)` 全面板完全一致，且 WDCS1 与六槽位存档往返保留正常。

---

## 12. 外围 UI 接线及实际操作路径

- **静心调息（`Volume12View.tsx` + `App.tsx`）**：点击 `v12-calm-breath-button` 触发 `executeV12CalmBreath` 回调，按钮文案与禁用原因直接绑定 `getV12C03CalmBreathStatus`（侵蚀为 0、冷却中、战斗中、终局锁定、非合法地图均禁用且展示清晰原因）。
- **L2 资源持有与 3 处持续采样点（`Volume12View.tsx` + `ExplorationView.tsx`）**：展示 `L2 样本持有：X / 199`；在 `v12-c03-overview-panel` 列出 `14-10`、`15-12`、`16-12` 单次产量、耗时、冷却及剩余冷却/前置缺口；待补领权益不为空时开放 `v12-c03-claim-pending-btn` 一键调用 `claimPendingV12C03Rewards`。
- **收藏图鉴与七章分类完成度（`Volume12View.tsx` + `ProgressionViews.tsx`）**：列出 14 件遗物（未发现保留隐私防剧透）、3 项成就进度、2 个纪念称号状态及七章「[主线必要]」与「[可选] 支线 / 隐藏 / 重复」分类进度，未做全局 UI 重构。

---

## 13. 90 节点、51 主线目标及完整内容激活统计

| 内容资产分类 | 注册数量 | 接线与激活数 | 说明与验证级 |
| --- | ---: | ---: | --- |
| 探索节点（XII-10 ~ XII-16） | 90 | **90 / 90 已激活** | 主线 34（含 7 旧节点）+ 支线 26 + 隐藏 16 + 重复 14 |
| 主线任务及扩展目标 | 7 任务 / 51 目标 | **7 / 51 已激活** | 保留 22 原目标与原奖励 + 29 新增目标；旧档不回锁 |
| 独立支线任务 | 14 | **14 / 14 已激活** | 接取→探索→领奖→遗物收录全链路贯通，不锁主线 |
| 机关与阶段题库 | 9 机关 / 32 阶段 | **9 / 32 已激活** | P05 独立 2M；其余 8 座合并宿主节点，P08/P09 可选 |
| 隐藏事件 | 16 | **16 / 16 已激活** | 含 4 份一次性 L2 奖励节点 |
| 重复探索节点 | 14 | **14 / 14 已激活** | 11 普通重复 + 3 连续 L2 采样点（`completedAt + cooldownSec * 1000`） |
| 有限复生机制 | 5 类（R0–R4） | **5 / 5 已激活** | 由 IMPL-B 延续运行（最高已解锁档、重凝停攻继续侵蚀） |
| 始祖残力道影 | 1 Boss | **1 / 1 已激活** | `v12_boss_ancestor_remnant_shadow`，XII-13，3600s 有效刷新 |
| 十凶 & 安澜双战 | 10 + 2 Boss | **12 / 12 已激活** | 各自独立冻结机制与 P08/P09 条件生效 |
| 静心调息 & 收藏称号 | 1 动作 + 14 遗物 + 3 成就 + 2 称号 | **全激活** | IMPL-C 正式上线 |

---

## 14. XII-17 真实入口验证

通过 `Scenario A` 与全量 `stage_xii*` 回归实测：进入 `XII-17 始祖沉眠门庭`（`xii_m17_ancestor_slumber_gate`）有且仅需四项条件：
1. 十凶全清（`flag_v12_ten_fiends_all_cleared`）
2. 祭道·安澜击败（`flag_v12_jidao_anlan_defeated`）
3. `q_v12_ch5_03_anlan_severed_mt` 已领奖
4. 权限 `P4` 及前置图 `xii_m16_jidao_severed_mountain` 解锁

未额外要求：古地府（`XII-H01..H04`）、14 条支线、16 隐藏事件、14 遗物、3 成就、P08/P09 准备或连续 L2 采样。

---

## 15. 代表性玩家推进模拟结果（工作包 IMPL-C-9）

实测输出摘要（`[IMPL-C9-SCENARIOS]`）：
`{"scenA_xii17Open":true,"scenA_relics":0,"scenB_relics":1,"scenC_l2Held":14,"scenC_relics":14,"scenC_achievements":3,"scenC_titles":2,"scenD_mainClaimedCount":7,"scenE_backfillL2":1,"scenF_continuous2CycleEachL2":4,"scenG_calmDrop":15,"scenH_badEndBlocked":true}`

| 场景 | 覆盖内容 | 实测结果 |
| --- | --- | --- |
| 场景 A | 仅完成必要主线 | `canTravelVolume12Map(XII-17).ok === true`，遗物 0，成就 0，未解锁古地府 |
| 场景 B | 主线 + 部分支线 + P08/P09 准备 | 成功完成 S01 支线并取得第 1 件遗物，准备旗标正确隔离持久化 |
| 场景 C | 完整外围探索 + 全收藏 | 实获一次性 L2 **14 份**，遗物 **14 件**，成就 **3 项**，解锁 **2 个零属性称号** |
| 场景 D | 旧档已完成外围 7 条主线 | 全部 7 条主线保持 `claimed` 不回锁，未自动偷渡新增 L2 或遗物（L2=0） |
| 场景 E | IMPL-A/B 产生延迟权益的老档 | `claimPendingV12C03Rewards` 精准补发 `L2×1`，铜钱/L1 零重复 |
| 场景 F | L2 不足时持续采样 14-10 / 15-12 / 16-12 | 每节点经过 1 次首赏 + 冷却后 1 次重复采样实获 **4 份 L2**（14-10:1 + 15-12:1..2 + 16-12:2） |
| 场景 G | 高侵蚀（82）使用静心调息 | 实降 **15 点** 至 67，正确写入 +600s 冷却 |
| 场景 H | 坏结局及终局独立战斗态 | 静心调息及连续采样均被严格拒绝 |

---

## 16. C01–C56 测试覆盖矩阵

所有 `C01–C56` 均位于 [`stage_xii_content_03_impl_c.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_content_03_impl_c.test.ts) 且基于真实运行时入口执行（5 个综合分组，5/5 通过）：

| 编号范围 | 测试分组名称 | 验证覆盖核心项 | 结果 |
| --- | --- | --- | --- |
| `C01–C10` | `C01-C10 · Activates 14 one-time L2 rewards ...` | 14 新增一次性 L2（6+4+4）+ 旧 `14-02`（2）=16、199 总需、3 处连续 L2 节点的激活/耗时/冷却起算/取消零奖/伪造墙钟拒绝/跨图拒绝/防重结算 | PASS |
| `C11–C20` | `C11-C20 · Delayed L2/relic backfill ...` | 14 L2 + 14 遗物老档延迟补全、零重复发普通奖、伪造待领字段拦截、严格幂等、`Number.MAX_SAFE_INTEGER` 溢出原子回滚、108 来源去重与 236M/141/14/24 预算、P05 2M 独立 vs 8 机关合并 | PASS |
| `C21–C31` | `C21-C31 · Calm Breath enforces -15 drop ...` | 40→25、8→0 封底、0 侵蚀拒执行且不耗冷却、600s 跨切图/重载冷却保持、战斗/离线/坏结局/XII-24 终局独立战拒绝、`purifyV12CorruptionSafely` 永久禁用、丹药(-40/-65)与 `0.85`/`60`/`100` 保持 | PASS |
| `C32–C39` | `C32-C39 · 14 unique relics, 3 achievements ...` | 14 遗物真实支线取得与去重、3 成就仅合法解锁且 30M 只发一次、伪造遗物/成就数拦截、2 个新称号激活（目录 38）、佩戴/卸下零属性波动、原 36 称号与主线无阻断 | PASS |
| `C40–C56` | `C40-C56 & IMPL-C-9 · Full 90-node/51-objective closure ...` | 90 节点与 51 目标全激活、旧档不回锁、14 支线/9 机关 32 阶段/16 隐藏/14 重复闭环、XII-17 真实门户、UI 静态渲染与 `App.tsx` 替换证明、6 槽位与 WDCS1 往返、Schema 9、`REALMS.length===30`、跨卷零回归及场景 A–H | PASS |

---

## 17. 专项与全量回归实际结果

| 测试集 | 执行命令 | 实际结果 | 与历史基线对照 |
| --- | --- | --- | --- |
| IMPL-C 新增专项 | `node --import tsx --test src/game/stage_xii_content_03_impl_c.test.ts` | **5/5 通过（0 失败）** | 全绿 |
| IMPL-0/A/B/C 串联全套 | `node --import tsx --test --test-concurrency=1 src/game/stage_xii_content_03_impl_{0,a,b,c}.test.ts` | **58/58 通过（4 套件，0 失败）** | 全绿 |
| 第十二卷全量串行回归 | `node --import tsx --test --test-concurrency=1 src/game/stage_xii*.test.ts` | **439/439 通过（44 套件，0 失败）** | 新增 5 项 IMPL-C 测试全部通过（较 IMPL-B 434→439），0 失败 |
| 第十一卷全量串行回归 | `node --import tsx --test --test-concurrency=1 src/game/stage_xi17*.test.ts` | **110/111 通过（16 套件，1 失败）** | 仅既有的 `V11 Explore Stat Reward Scope` 历史失败，零新增失败 |
| 全量 `npm test`（单独运行） | `npm test` | **378/405 通过（27 失败）** | 失败 ID 与历史基线 100% 一致：`#243, #262, #264, #265, #266, #271, #275, #276, #277, #278, #279, #293, #294, #296, #297, #306, #311, #339, #353, #358, #359, #365, #366, #369, #374, #378, #388`，零新增 |
| `npm run lint` | `npm run lint`（`tsc --noEmit`） | **0 错误通过** | 全绿 |
| `git diff --check` | `git diff --check` | **退出码 0（无空白符问题）** | 全绿 |

---

## 18. 双 Node 生产构建结果

| Node 版本 | 命令 | 变换模块数 | 耗时 | 产物与大小 | 状态 |
| --- | --- | ---: | ---: | --- | --- |
| Node `v22.23.5` | `npm run build` | 1808 modules | 3.06s | `dist/index.html` 1.55 kB；`dist/assets/index-CiLsNJo6.css` 158.40 kB；`dist/assets/index-BkSfmfz8.js` 5,464.99 kB | PASS |
| Node `v20.20.2` | `PATH="/opt/nvm/versions/node/v20.20.2/bin:$PATH" npm run build` | 1808 modules | 2.66s | `dist/index.html` 1.55 kB；`dist/assets/index-CiLsNJo6.css` 158.40 kB；`dist/assets/index-BkSfmfz8.js` 5,464.99 kB | PASS |

---

## 19. 始祖残力道影经济观察

依据 `[IMPL-C9-METRICS]` 及同阶段 `3600s` 有效刷新 Boss 实测对照：

| 对比项 | `v12_boss_ancestor_remnant_shadow`（始祖残力道影，XII-13） | `v12_boss_periphery_war_emperor`（同阶段外围战帝，XII-12） | 说明 |
| --- | ---: | ---: | --- |
| 有效刷新间隔 | 3,600 秒 | 3,600 秒 | 均受 3600s 有效冷却严格限制 |
| 铜钱/小时均产（未计入 236M 预算） | 48,000,000（38M–58M 均值） | 41,000,000 | +17.07%，单次略高但受制于 3600s CD，未成无限制挂机刷钱洞 |
| 经验（XP）/小时（单杀/h） | `4.50e20` | `3.50e20` | +28.57% |
| 修为（Cultivation）/小时（单杀/h） | `9.00e21` | `7.00e21` | +28.57% |
| 普通材料/丹药掉落 | 灰雾神木 5–9 + L1 2–4 + 清源稳神丹(75%) | 原阶普通外围掉落（无 L2） | 严格禁止掉落 L2 样本 |

**观察结论**：由于受 `effectiveRespawnSec = 3600` 强制生效限制，始祖残力道影单小时只可完成 1 次合法击杀；相较同外围 Boss（如战帝）约 +17%–29% 的阶梯微增符合 XII-13 后置定位（且带有第 4 类有限复生战斗难度），未发现单一无限刷铜钱或越阶崩坏漏洞，本阶段严格不修改冻结数值，留待 `CONTENT-03 FINAL` 综合审阅。

---

## 20. 历史工程锚点与新增阻断项

1. **继续保留且本阶段不扩大修改的历史观察项**：
   - `V11 Explore Stat Reward Scope`（第十一卷 `110/111` 的既有单点失败）。
   - `npm test` 既有的 27 项历史 `stage18*` 失败集合。
   - `B33-PERF` 并发/高负载耗时波动性锚点（通过 `--test-concurrency=1` 串行稳定验证）。
2. **新增阻断项**：**零（无任何阻断项）**。

---

## 21. CONTENT-03 FINAL 剩余验收事项

1. 全局联合静态与运行一致性抽查（确认 `FROZEN-CONFIG-01-R1`、`IMPL-0`、`IMPL-A`、`IMPL-B`、`IMPL-C` 全部指标端到端吻合）。
2. 对始祖残力道影可重复 Boss 经济指标（`48M copper/h`, `4.5e20 xp/h`, `9e21 cult/h`）与三处持续 L2 节点总产出（`55.88/h` 理论串行上限 vs `199` 全卷需求）做最终策划拍板，决定是否微调或直接定版收口。
3. 本阶段 **不** 自行启动 `CONTENT-03 FINAL`、`CONTENT-04` 或合并 `main`，交由 GPT 统一验收后推进。

---

## 22. 最终实施结论

Stage XII-CONTENT-03-IMPL-C 已严格依据 `FROZEN-CONFIG-01-R1` 完成全部工作包（`IMPL-C-1` 至 `IMPL-C-9`）之生产实现、UI 闭环与真实运行时验证：
- **L2 经济体系完整激活**：14 份一次性 L2 奖励（6 主线 + 4 支线 + 4 隐藏，保留旧 14-02 的 2 份，全卷总需 199 不变）与 3 处连续 L2 采样点（`14-10`, `15-12`, `16-12`）均通过完整探索与冷却生命周期验证。
- **延迟权益与 108 来源账本闭环**：老档缺失的 L2 与遗物可在不重发普通奖励、可幂等、背包溢出原子回滚的前提下精准补全；一次性铜钱严格守恒 **236,000,000**（146M + 18M + 42M + 30M），L1 **141** 份，新增 L2 **14** 份，丹药 **24** 份。
- **静心调息替换与收藏成就称号全面落地**：旧无限净蚀（`purifyV12CorruptionSafely` 与「免费静心净蚀 (-40)」）永久废止并替换为 `静心调息 (-15)`（600s 冷却、全非法态拒收）；14 件零属性遗物、3 项收藏成就与 2 个零属性纪念称号（目录扩至 38 项，原 36 项不变）已全部运行验收且零新增回归。
- **所有 90 个外围节点与 51 项主线目标正式生效**，`XII-17` 真实入口门户严格保持四项核心条件，未引入任何额外硬锁。

等待 GPT 策划验收 `test/xii-content-03-impl-c`。
