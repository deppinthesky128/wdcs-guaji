# 《武道长生录》第十一阶段（第七卷：《异域·边荒烽火与不朽王影》）版本检查点与测试报告

- **开发分支**：`feature/volume-7-border-war`
- **第六卷基线提交**：`9aaf16b`（`feature/volume-6-exotic`）
- **基础游戏 `main` 分支**：`19ec59e`（未被修改、合并或强制推送，保持洁净基线）
- **独立 Mod 标识**：`modId: 'perfect_zhetian'`（未改动既有 ID）
- **Mod Manifest 版本**：`7.0.0` · `saveSchemaVersion: 5` · `minBaseGameVersion: '2.0.0'`

---

## 一、核心新增模块与改动总览

### 新增模块（100% 严格归属独立 Mod `perfect_zhetian`）
1. `src/game/data/warCampaignData.ts`
   - 6 档动态战场状态元数据（`WAR_STATUS_META`：`calm` 平静 / `alert` 警戒 / `skirmish` 冲突 / `fierce` 激战 / `critical` 危急 / `stabilized` 暂时稳定）
   - 3 类叙事来源标注元数据（`WAR_STORY_TAG_META`：`[原著确认事件]` / `[游戏补充视角]` / `[游戏原创扩展]`）
   - 6 大战役章节（`WAR_CHAPTERS`：边荒警讯 → 前线交锋 → 边荒防线危机 → 罪州烽火与火灵儿 → 不朽王影 → 战役终章，结章开启第八卷界海前奏 `flag_v8_sea_of_realms_prelude`）
   - 9 项边荒战争任务（`WAR_MISSIONS`，完整覆盖侦察、护粮、修阵、清剿、救援、守垒、破营、战后调查全部 8 大类别，每项均配备 A 正面突破 / B 潜入敌后 / C 阵法协同 / D 联手 NPC 四重战术路线）
   - 5 座前线防御大阵（`WAR_FRONT_FORMATIONS`）、3 场第三章多线并发危机急报（`WAR_CRISIS_EVENTS`，支持自由抉择，不强迫同时完成全部危机）
   - 第四章罪州烽火与火灵儿 4 步历史事件链（`SIN_PROVINCE_EVENTS`）与 5 位历史强者战史档案（`WAR_LEGEND_ARCS`：石昊、火灵儿、曹雨生含段德伏笔、孟天正、`[游戏原创扩展]` 沈铁衣与断戟营）
   - 安澜（`char_anlan`）与俞陀（`char_yutuo`）真实本尊资料（`IMMORTAL_KING_TRUE_PROFILES`，严格 `challengeable: false, attackable: false, farmable: false, showCombatPanel: false`）与彻底分离的独立历史投影试炼（`IMMORTAL_KING_WAR_IMPRINT_TRIALS`：`anlan_war_imprint` / `yutuo_war_imprint`，涵盖威压生存、阵法抵抗、有序撤退、限时坚守、护送 NPC、维持防线全部 6 种非击杀模式，且 `dropsCompleteKingArtifact: false`）
   - 10 项战功/守军贡献兑换条目（`WAR_EXCHANGE_SHOP`，100% 常规物资、主动武学与称号，严禁出售安澜之矛、不朽盾或炼仙壶）
2. `src/game/data/battlefieldData.ts`
   - 8 张独立边荒战场地图（`VOLUME7_MAP_CHAIN`，全部独立 ID、归属 `regionGroup: 'border_war'`，含安全指挥大营 `v7_imperial_frontline_camp` 及 7 大主题战区）
   - 12 件第七卷物品（6 种核心战备材料 + 6 件修阵印/战旗/振军丹/常规高阶装备与纪事符，核心材料全部 ≥ 2 条获取来源）
   - 6 项采集（Lv.50–56）、6 项制作配方（Lv.40–46，温和门槛不卡关）、2 门常规主动武学（独立于被动天赋神通）
   - 21 只第七卷战斗怪物（平滑衔接第六卷，0 安澜/俞陀战斗怪）、10 位 `[游戏原创扩展]` 前线 NPC、3 条主线任务、4 项三阶提示公平解谜、16 个探索节点、7 条古史线索与 3 位 `[游戏原创扩展]` 战史图鉴人物
3. `src/game/systems/warResourceSystems.ts`
   - 动态 6 档战场状态计算（`computeBattlefieldStatus`）、战线稳固度计算（`computeFrontlineStability`）
   - 有界军心士气引擎（`MIN_WAR_MORALE = 15..100`、`getMoraleModifiers`，永不软锁主线）
   - 战功与守军贡献 10 分钟防刷收益递减算法（`grantWarMeritAndContribution`，一次性里程碑维持 100% 且防重复领取）
   - 五大战斗流派战术协同评估（`evaluateWarStyleSynergy`，剑/刀/体/身法/五行全流派均可顺畅通关）
4. `src/game/systems/borderWarSystem.ts`
   - 完整实现第七卷准入校验（需 Mod 开启、境界 ≥ 22、第六卷天渊跨界完成且具备 `flag_v7_exotic_war_prelude`）、6 章推进、8 类任务多路线结算与安全战败恢复（撤回前线大营、保留 ≥ 60% 气血、退还半数补给、永不扣除唯一主线道具）、3 项零卡关恢复行动、5 座大阵修复、并发危机抉择、罪州历史链、安澜/俞陀本尊正式定尊威压（Tier 6 `AuraPressureEncounter`）与独立历史投影试炼、10 项通关清单及 10 项开发者战争专项诊断（7.1–7.10）
5. `src/components/BorderWarView.tsx` 及主界面集成
   - 新增 Mod 专属主导航【边荒战局】与 8 大子页签（战争总览 / 战线地图 / 任务中心 / 战争物资 / 阵法修复 / 战场记录 / 历史强者 / 不朽王影）
   - 完整集成至 `WorldMapView`（第七卷独立战区分组图谱）、`ExplorationView`（`第七卷《边荒烽火》` 探索标签）、`DeveloperDiagnosticsView`（7.1–7.10 边荒战争专项诊断面板 + `3F. 模拟第七卷就绪` 隔离沙盒按钮）及 `App.tsx`（同步 `AuraPressureModal`、Mod 停用自动撤离与分桶 Schema v5 备份恢复）

---

## 二、自动化验证与真实浏览器测试结果

| 验证项目 | 执行命令 / 范围 | 实测结果 |
| --- | --- | --- |
| TypeScript 静态类型检查 | `npm run lint` (`tsc --noEmit`) | **通过（0 错误）** |
| Vite 生产环境打包 | `npm run build` (`vite build`) | **通过（1.76s，1739 模块，产物 `dist/`）** |
| 自动化集成测试全集 | `node --test --import tsx src/game/engine.test.ts` | **92 / 92 通过（0 失败，包含原 72 项 + 第七卷新增 20 项 Tests 73–92）** |
| 真实 Chrome 浏览器 E2E 测试 | Playwright + `vite preview` (`dist/`) | **16 / 16 全部通过，0 Console 错误，0 未捕获 Page 错误** |

---

## 三、全量结构、数值与 7.1–7.10 专项诊断实测数据

| 审计维度 | 实测指标 | 结论 |
| --- | --- | --- |
| 战力曲线审计（全七卷） | 共审计 **255** 只怪物，**0** 个战力断层（`cliff: 0`）；第七卷 **21 / 21** 只怪物全为 `ok`；第六卷末图 → 第七卷首图同阶过渡比 **1.10×**（普通怪 / 首领均为 1.10×） | 平滑无断层 |
| 材料供应链审计 | 共审计 **121** 项材料，**0** 项不可获取材料；第七卷 6 种核心战备材料均 ≥ 2 条稳定获取来源 | 无卡死瓶颈 |
| 探索依赖图审计 | `hasCycles: false`，共 **316** 探索节点与 **74** 座解谜，`unreachableMainNodes: 0`，`missingPuzzleRefs: 0` | 无循环 / 悬空引用 |
| 第七卷战争专项诊断（7.1–7.10） | `runVolume7WarDiagnostics` **10 / 10 PASS**（战场状态、资源闭环、士气下界、任务依赖无环、安澜/俞陀本尊与投影隔离、原著保护、五大流派兼容、防刷机制、地图/NPC 隔离、存档分桶 v5） | 全部通过 |
| 天赋神通体系守恒 | 共 **458** 门，100% 严格被动永久加成，0 门进入战斗技能栏或拥有冷却 | 严格合规 |
| 十凶与采集保底守恒 | 鲲鹏 1–4 阶保留、第五阶与其余九凶继续封存；生活采集上限维持 `Lv.999`；第七卷精英怪 4/6/8 保底机制实测触发正常 | 严格合规 |
| 存档安全、热切换与离线安全 | `WDCS1.` 加密导入导出与篡改拒绝正常；Mod 停用排除 Mod 装备属性但不删装备与进度、重新启用 100% 无损还原（`schemaVersion: 5`）；旧版第六卷存档（无 `borderWar` 字段）无损迁移；24h / 72h 离线挂机绝不自动推进战争章节、罪州事件或安澜/俞陀揭示；隔离沙盒零污染 | 全部通过 |

---

## 四、第七卷三十项边界检查清单（全部实测确认）

- [x] **100% 独立 Mod 隔离**：原版模式零泄露第七卷导航、地图、怪物、NPC、任务、物品、功法与属性加成；1–6 卷全部稳定 ID 保持不变。
- [x] **第六卷前置准入门槛**：未完成天渊跨界或缺少 `flag_v7_exotic_war_prelude` 严格拦截；达标后平滑开启第七卷前线大营与防御阵线。
- [x] **动态 6 档战场状态 & 有界军心士气**：实时响应敌军压力、士气与阵法完整度，士气下限锁定 15 且具备振军/应急调拨/伤兵救治 3 种零卡关恢复途径。
- [x] **8 张独立战场地图 & 8 类 × 4 路线任务**：全 8 张独立战区图、6 章递进解锁、10 位 `[游戏原创扩展]` NPC、8 大任务类别与 A/B/C/D 四路线全覆盖，五大战斗流派均顺畅通关，并发危机支持单选推进不强迫全清。
- [x] **安全战败防软锁**：战力不足战败自动安全撤回帝关前线大营、保留 ≥ 60% 气血、退还半数战术补给且绝不扣除唯一主线道具。
- [x] **罪州烽火与原著人物宿命保护**：第四章罪州 4 步事件与石昊、火灵儿、曹雨生（留段德跨纪元伏笔）、孟天正档案严格标注 `[原著确认事件]` / `[游戏补充视角]` / `[游戏原创扩展]`，绝不替代石昊或改写原著主线结局。
- [x] **安澜与俞陀本尊与历史投影严格分离**：真实本尊（`char_anlan` / `char_yutuo`）仅作正式身份揭示与 Tier 6 威压演出，零挑战/攻击/挂机按钮；独立投影（`anlan_war_imprint` / `yutuo_war_imprint`）明确标注不完整历史残影，涵盖 6 种生存/抵抗/撤退/护民/守线试炼，绝不掉落或出售完整安澜之矛、不朽盾或炼仙壶。
- [x] **防刷递减与一次性防重领**：可重复战功 10 分钟周期递减且保留底线收益，章节/定尊等一次性里程碑防重领（`claimedMilestoneIds`）。
