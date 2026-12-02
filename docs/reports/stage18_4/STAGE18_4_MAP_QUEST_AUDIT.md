# Stage 18.4｜地图开放、任务闭环与内容进程审计报告（Map & Quest Audit）

- **权威数据源**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)、[`volume2Data.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume2Data.ts)、[`eightRegionsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/eightRegionsData.ts)、[`aboveHeavensWorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts)、[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)
- **证据等级**：静态全量盘点 `E1` + 集成/联动校验 `E3`

---

## 一、全地图盘点总览（123 张地图）

经全量扫描 [`MAPS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L22-L351)，当前版本共注册 **123 张地图**，分布如下：

| 所属卷/类别 | 地图数量 | 类型分布 | `minRealmIndex` 区间 | `recommendedRealmIndex` 区间 | 异常情况 |
|---|---:|---|---|---|---|
| 基础原版图（含共享图） | 12 | 2 安全 + 10 冒险/秘境/禁区 | 0 – 24 | 0 – 24 | **`spirit_mist_peaks` 未设 `minRealmIndex`（默认 0，实际 R13 图，P0）**；**`kunpeng_nest` 设 17 但校准 18（P1）** |
| 第一卷 Mod 安全区（石村） | 1 | 1 安全 | 13 | 13 | 无 |
| 第二卷《北海鲲鹏巢》 | 5 | 5 冒险/秘境/试炼 | 18 – 18 | 18 – 18 | 全部顺利提前至 R18 |
| 第三卷《下界八域》 | 8 | 8 冒险/历史试炼 | 18 – 19 | 18 – 20 | 前 4 域 R18、后 4 域 R19（需如实记录） |
| 第四卷《三千道州·仙古》 | 9 | 9 冒险/秘境 | 19 – 20 | 19 – 20 | 无 |
| 第五卷《九天十地·边荒》 | 8 | 8 冒险/试炼 | 20 – 21 | 20 – 22 | 无 |
| 第六卷《异域·天渊》 | 8 | 8 冒险/试炼 | 21 – 21 | 21 – 22 | 无 |
| 第七卷《边荒战争》 | 7 | 7 冒险/战区 | 22 – 22 | 22 – 22 | `8e3fea4` 已将后 4 图从 R23 降至 R22，消除了前置倒挂 |
| 第八卷《仙域·葬土》 | 12 | 12 冒险/秘境 | 22 – 23 | 22 – 24 | `8e3fea4` 已将 6 张 V8 后期图从 R24 降至 R23 |
| 第九卷《界海·黑暗侵蚀》 | 12 | 12 冒险/秘境 | 23 – 26 | 23 – 26 | 无 |
| 第十卷《堤坝彼岸·终极古地》 | 24 | 24 冒险/秘境 | 27 – 27 | 27 – 27 | **2 张观测图（`v10_ual_dark_barrier`, `v10_ual_above_heavens_overlook`）标为 `adventure` 却无怪物（P3）** |
| 第十一卷《上苍之上》 | 11 | 1 安全 + 9 主线 + 1 隐藏 | 27 – 27 | 27 – 29 | 主线 10+1 结构完整，R27 即可进入并有独立 5T–1000T/5000T 曲线 |
| 终局纯首领禁域（`ENDGAME_MAPS`） | 6 | 6 禁区纯首领图 | 26 – 29 | 26 – 29 | 无小怪，按序解锁且固定 60m（有效 90m）刷新 |

- **前置依赖图完整度**：123 张地图 **0 个不存在的前置地图 ID**，**0 个前置地图境界倒挂**（`prereqMap.minRealmIndex > map.minRealmIndex` 为 0），**0 个 `recommendedRealmIndex < minRealmIndex` 倒挂**。

---

## 二、百断山专项审计（R16 元婴期）

按任务书要求逐项核对 `baiduan_mountain`（万断古山 / Mod 覆写名：百断山·太古秘境）全链路：

| 检查项 | 文件位置 | 实际配置/行为 | 是否符合要求 | 证据等级 |
|---|---|---|---|---|
| 地图解锁条件 | [`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L223-L224) | `minRealmIndex: 16`, `requireImmortal: true`, `prereqMapIds: ['great_wilderness']`, `requiredExplorationMapId: 'great_wilderness'` | 符合（R16） | E1 |
| 境界解锁配置 | [`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L499) | R16 元婴期 `bonuses.unlockMaps: ['baiduan_mountain']`（R17 已移除） | 符合（R16） | E1 |
| 实际解锁判定 | [`syncUnlockedMaps`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L132-L188) | R15 保持锁定（`false`），突破至 R16 且完成大荒探索后立即解锁（`true`） | 符合 | E2 / E3 |
| 怪物数值校准基准 | [`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L125-L127) | 保留 `Math.max(17, map.recommendedRealmIndex ?? 17)` -> 使用 R17 基准 | 符合（保留 R17） | E1 / E2 |
| 世界线索与探索门控 | [`worldLore.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/worldLore.ts#L214), [`realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L98) | `clue_baiduan_ten_vicious.minRealmIndex = 16`；`MOD_REALM_EXPLORATION_GATES[17] = 'baiduan_mountain'`（R16->R17 破境前完成） | 符合 | E1 |
| 战斗难度（R16 实测） | 本次审计 `special_zones.json` | R16 Sample C 打普通怪 `1.08s/W`；打 Boss `baiduan_stone_ape` 需 `55.94s` 且 `13.95s` 阵亡（R17 Sample C 亦 `29.31s` vs `26.45s`） | **可进图刷小怪，单挑首领需靠高药/道树/战前 Buff** | E1 / E3 |

---

## 三、下界八域与鲲鹏巢完整链路专项审计（R18 炼虚期）

核对整条链路 `R18 炼虚期 → 鲲鹏巢系列 → 第二卷终章任务 → 下界八域入口 → 八域各区`：

| 节点 ID | 名称 | `minRealmIndex` | `recommendedRealmIndex` | 前置地图/剧情旗标 | 核查结论 |
|---|---|---:|---:|---|---|
| `kunpeng_nest` | 北海·鲲鹏巢（V1尾图） | **17** (注意!) | 18 | `baiduan_mountain` + `flag_v1_northsea_chart` | **瑕疵（P1）**：`8e3fea4` 将 `minRealm` 降至 17，但 `globalBalanceData.ts:128` 仍按 R18（36× 强度）校准 |
| `beihai_outer` | 北海外围·沧溟海域 | **18** | 18 | `kunpeng_nest` + `flag_v1_kunpeng_qualified` | 无隐藏 R19 |
| `kunpeng_outer_nest` | 鲲鹏巢外围·羽纹秘境 | **18** | 18 | `beihai_outer` + `flag_v2_beihai_outer_cleared` | 无隐藏 R19 |
| `kunpeng_outer_hall` | 鲲鹏巢外殿·阴阳古殿 | **18** | 18 | `kunpeng_outer_nest` + `flag_v2_outer_nest_cleared` | 无隐藏 R19 |
| `kunpeng_core_zone` | 鲲鹏巢核心区域·太古圣坛 | **18** | 18 | `kunpeng_outer_hall` + `flag_v2_outer_hall_cleared` | **已提前至 R18**，无隐藏 R19 |
| `kunpeng_trial_sanctum` | 鲲鹏传承试炼·九万里道台 | **18** | 18 | `kunpeng_core_zone` + `flag_v2_core_qualified` | **已提前至 R18**，无隐藏 R19 |
| `q_mod_v2_1` ~ `q_mod_v2_3` | 第二卷三条主线（含终章） | **18** (`reqRealmIndex`) | - | 依次前置 + 相应古坛/神将 | **全部为 R18**，无隐藏 R19 |
| `region_huang` | 下界八域·荒域古境 | **18** | **18** | `kunpeng_trial_sanctum` + `flag_v2_kunpeng_trial_cleared` | **入口为 R18 / 推荐 R18**，无 R19 阻断 |
| `region_huo` | 下界八域·火域焚桑 | **18** | **18** | `region_huang` + `flag_r3_huang_cleared` | **最低与推荐均为 R18** |
| `region_shi` / `region_cang` | 石域 / 沧域 | **18** | **19** | 依次前置 + 通关旗标 | 最低进入 R18，推荐 R19（`8e3fea4` 从 R20 降至 R19 基准） |
| `region_qing` / `region_lei` / `region_mo` / `region_xuan` | 青域 / 雷域 / 魔域 / 玄域 | **19** | **20** | 依次前置 + 通关旗标 | 需突破至 R19 合体期进入，推荐 R20（如实记录，非全部 R18） |

- **UI 文本一致性核验**：[`ExplorationView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ExplorationView.tsx#L1091) 明确展示「需先通关第一卷获取初步探索资格并达炼虚期」，无残留 R19 误导提示。

---

## 四、任务进程闭环与状态同步审计

1. **全量任务盘点**：`QUESTS` 共 **63 条任务**，主线无断链，无缺失 NPC、缺失道具或缺失怪物 ID。
2. **元数据一致性瑕疵（P3 / ISSUE-13）**：有 7 条早中期主线/Mod 主线任务（`q_main_4_bandit_chief`, `q_main_5_immortal_path`, `q_mod_v1_0_relic` 至 `q_mod_v1_4_kunpeng`）未显式设置 `reqRealmIndex`（默认 `0`），尽管在运行时受 `prereqQuestId` 与 `giverNpcId` 所在地图解锁保护，不会错误提前触发，但会导致静态检索工具误报跨境界接取风险。
3. **状态同步审查**：[`canAcceptQuest`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L732-L748)、[`autoOfferMainQuests`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L754-L765)、[`syncQuestProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L854-L891)、[`syncUnlockedMaps`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L132-L193) 在突破、离线结算、读取存档及领取任务奖励时均成对同步调用；`gather_handin` 与 `plotFlags` 均写入存档持久化字段，重登不会丢失或倒退。

---

## 五、第十一卷内容完整性盘点与历史策划对比

| 内容模块 | 历史策划目标 | 当前代码实测数量 | 实现状态 | 差异与说明 |
|---|---|---:|---|---|
| 主线地图 + 隐藏地图 | 10 主图 + 1 隐藏图 | **10 主图 + 1 隐藏图** | 已实现 | 完整实现（含白玉锚界台、9 域、无始无终之隙），所有图可正常解锁与进出 |
| NPC 角色 | 14 位 NPC | **2 位 NPC** | 部分实现 | 仅安全枢纽 `npc_v11_lantern_keeper`、`npc_v11_seal_artisan`，缺 12 位野外/先驱/古史 NPC |
| 主线任务 | 15 条主线 | **2 条主线** | 部分实现 | 仅 `q_v11_main_1_above_heavens_entry`、`q_v11_main_2_seal_domain_frontline` |
| 支线任务 | 若干支线任务 | **0 条支线** | 未实现 | 需后续补充区域事件支线 |
| 古史线索（`worldLore.ts`） | 20 条古史线索 | **0 条**（另有 9 个源质节点叙事） | 未实现（替代） | `HISTORICAL_CLUES` 中 0 条 `v11` 条目；仅 `V11_SOURCE_NODES` 含 9 条探索文本 |
| 探索节点 | 13 个探索节点 | **5 个探索节点 + 9 个源质节点** | 部分实现（口径拆分） | `VOLUME11_NODES` 5 个（4 主 + 1 隐藏）+ `V11_SOURCE_NODES` 9 个 + 1 谜题 |
| 核心材料/消耗品 | 12 种核心材料 | **6 种材料/草药 + 1 种净露丹** | 部分实现 | 缺 5–6 种细分材料以支撑双套装与支线 |
| 两套装备路线（各 6 件） | 12 件装备（2×6） | **5 件装备** | 部分实现 | 仅冠/袍/带/剑/隐藏戒 5 部位，未形成双 6 件流派分化路线 |
| 源初淬炼 | 5 阶段 × 5 级 | **5 条路线 × 10 级** | 超额/变体实现 | `V11_SOURCE_REFINEMENT_PATHS` 已完整上线且受 50% 抗蚀硬上限保护 |
| 终章封印 | 3 阶段终章封印 | **5 阶段局部封源** | 变体完整实现 | `V11_SEAL_STAGES` 5 阶段严谨闭环并守住原著红线 |

**结论**：第十一卷的 **系统玩法框架（侵蚀引擎、9 域净化、5 路线淬炼、5 重局部封印、多阶段 Boss 引擎、Mod 热切换隔离）已 100% 落地**，但 **叙事与装备内容体量（NPC、主支线、线索、双套装）约完成 20%–35%**，暂不宜跳过 Stage 18.5 数值整备而直接大批扩写。
