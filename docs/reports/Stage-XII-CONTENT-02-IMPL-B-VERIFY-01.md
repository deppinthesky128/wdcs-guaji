# Stage XII-CONTENT-02-IMPL-B-VERIFY-01｜天帝葬坑生产引擎、合法成长与工程证据补充验收

## 1. 最终工程结论

**CONDITIONAL PASS**。IMPL-B 葬坑正式内容未做任何业务源码修改；本阶段补齐的强制证据中，合法成长通关、正式生产入口 P0 安全、主线前置、跨版本存档、葬坑奖励独立对账、完整回归均已实测通过。保留条件为三项非阻断事项：① 葬坑新增 19 个一次性来源的实际铜钱合计为 **44,800,000**，与 GPT 参考值 44,000,000 相差 **+800,000**（生产配置与 FINAL 逐项一致，差异应为参考合计口径，待 GPT 裁决，不改配置）；② A/B 低成长样本在正式入口只能安全撤回，C/D 合法成长样本可稳定通关，符合 GPT「A 类撤回不构成主线阻断」的裁决；③ 浏览器交互验收因当前环境无浏览器自动化能力标记 `DEFERRED_TO_CONTENT_02_FINAL`，SSR 检查已覆盖。

## 2. Git 固定基线

- 仓库 `deppinthesky128/wdcs-guaji`，父分支 `test/xii-content-02-impl-b`，父提交 `9caa8eee6a88cd82f5276bc312acc032fe21825a`，父 Tree `1e17d4aa8ecc17a2c5b6287790d2eceb650e0ad9`，实施前经远端 `git ls-remote` 与本地 `git rev-parse` 双向核验一致。
- IMPL-A 历史基线 `401f924f24b67c2059fadd81a82e146582b9a2da` / Tree `c0dbd9f5098d50da7673bc2677a8843f28ed4eb5`；IMPL-A→IMPL-B 提交链 6 个提交已核验（`ef64ba9`→`608c4f2`→`671e889`→`d32e94a`→`7c527cd`→`9caa8ee`）。
- `main` 实施前后均为 `c795116671eca35e4986c8c38813f89dac7d8079`。
- 独立工作区 `R:/wdcs/xii-verify-01`，从父提交快照新建分支 `test/xii-content-02-impl-b-verify-01`，初始 `git status` 为空；另建 `R:/wdcs/xii-impl-a-base` 工作树（父提交 `401f924`）用于生成跨版本存档。
- 未修改 main、未强推、未创建 PR、未启动 IMPL-C。

## 3. 实际运行环境与依赖

| 项目 | 值 |
|---|---|
| OS | Windows 10.0.22631 |
| Node / npm | v22.23.4 / 10.9.9 |
| git | 2.55.0.windows.3 |
| TypeScript | 7.0.2（`@typescript/typescript-win32-x64`，本地目录联接） |
| Vite | 8.4.3 |
| tsx | 4.23.16 |
| esbuild | 0.25.12 |
| 依赖安装 | 复用父版已安装 `node_modules`（目录联接），未改 `package.json`/锁文件；`core.autocrlf=false`（与父版一致） |
| 测试命令 | `node --import tsx --test <files>` / `npm test` / `npm run test:save-safety` |

## 4. 变更文件清单

本阶段**无业务源码修改**（`git diff HEAD` 无 `src/game/data`、`src/game/systems`、`src/components` 改动）。新增：

| 类型 | 文件 | 行数 |
|---|---|---|
| 验证专项 | `src/game/stage_xii_content_02_impl_b_verify.test.ts` | 6 tests |
| 验证驱动 | `src/game/testHelpers/tombVerifySamples.ts` | 合法成长/战斗/路由封装 |
| 生成脚本 | `tools/verify-xii-impl-b.mjs` | 成长、30 种子、P0、奖励对账 |
| 生成脚本 | `tools/verify-xii-saves.mjs` | K1–K8 跨版本与六槽位 |
| 机器可读 | `docs/reports/Stage-XII-CONTENT-02-IMPL-B-VERIFY-01-data/` | 7 份 JSON/CSV |
| 报告 | 本文件 | — |

父提交工作树中的临时插桩（仅用于生成 K1–K8）已 `git checkout` 还原，未提交。

## 5. A 类低成长对照

XI-17 正常结局直入葬坑，装备为既有 6 件 `+0`，无宗门/道树/神通/额外槽位。真实面板：ATK `9.057e22`、DEF `2.602e23`、MaxHP `3.264e24`、攻速/暴击/破甲取生产结算值。正式 `startCombatActivity` + `tickCombat` S2 首通：**安全撤回，23.8s，仅进入阶段一**，未获得任何击败奖励。原因：P1 24% 减伤 + 每 10s 2.5% 周期回血使净输出转负，生命触及安全撤回阈值。该样本不作为“所有玩家不可通关”的依据。

## 6. B 类基础合法成长

在 A 类基础上通过正式接口加入：太虚仙宗（`sect_taixu_immortal`）、道树 `body+sword tier<=3`（生产 `unlockDaoNode`，实消费点数从 465 池中扣除）、真实注册装备，未完成魂河。面板：ATK `1.128e23`、DEF `3.456e23`、MaxHP `4.331e24`。S2 结果：**安全撤回，33.9s，仅阶段一**。相对 A 类生存时间 +53%，仍无法克服周期回血。

## 7. C 类正常完整成长

在 B 类基础上通过正式接口补充：8 件前十一卷已注册装备（`eq_v11_beginningless_ring`、`eq_mod_bone_seal_ring`、`eq_mod_bone_ruler_ring`、`eq_v11_jade_source_crown`、`eq_v11_weird_bane_belt`、`eq_sky_tread_immortal_pants`、`eq_immortal_king_gauntlets`、`eq_eternal_mirror_eyewear`，均 `+0`、`addItemToInventory`→`equipInventoryItem`）、道树 `body+sword tier<=4`（96 节点 / 203→238 点消费）、6 项前十一卷合法神通（`tal_td_02`、`tal_td_03`、`tal_td_04`、`tal_hr_02`、`tal_hr_03`、`tal_hr_04`，经生产 `grantTalentFromDrop` 授予）。面板：ATK `6.879e23`、DEF `6.592e23`、MaxHP `1.064e25`。S2 首通：**击杀 1.8s，阶段 1→2→3，复苏 1 次**。

## 8. D 类魂河后成长

通过正式流程完成魂河：XI-17 → XII-01/02/03 主线（生产探索、机关、击杀、领奖）→ 守御仙帝 → `P1`；`attemptV12R29InternalBreakthrough` 合法进入 `refined`；获得 `tech_immortal_sutra`；在三图正式采集各 6 份材料，`craft_v12_t1_soul_river_blade` 锻造并以 `equipInventoryItem` 穿戴（`enhanceLevel=0`）；再叠加 C 类合法成长。面板：ATK `3.080e24`、DEF `1.083e24`、MaxHP `1.651e25`。S2 首通：**击杀 0.9s，阶段 1→2→3，复苏 1 次**，随后 `claim q_v12_ch2_03`、通道完成、`P0→P1`。

未写入 P1/refined/任务/Boss 凭证；P1 由真实三条魂河任务领奖晋升，refined 由生产突破函数达成。

## 9. 合法成长来源与依赖图

机器可读：`legal-growth-sources.json`（逐项 ID、类型、操作入口、消费/槽位）。依赖顺序：

`XI-17 合法存档 → [D: 魂河主线→P1→refined→锻造渡渊剑] → 宗门 → 道树(body+sword) → 8 件注册装备 → 6 项前十一卷神通 → XII-04→05→06 主线 → S2 守棺战`

- 无 `beyondDaoBonuses`、无 peak、无 `tech_eternal_immortality`、无 XII-10 后置装备、无装备强化入口、无最终属性注入、无古地府依赖。
- 测试输入与生产取得严格区分：装备/神通为“前十一卷已取得”的测试输入（通过生产入包/掉落接口写入），道树点、P1、refined、渡渊剑、魂河任务均为真实生产操作；报告不以测试输入冒充新号刷取。

## 10. 30 种子生产战斗结果

D 类 S2，同初始合法快照克隆，独立随机种子 `20261214+i`，`tickCombat dt=0.1`，上限 300s：

- **30/30 胜**，耗时 0.9–1.1s（中位数 0.9s），阶段序列全部 `1>2>3`，复苏全部 1 次，击杀结算各 1 次。
- 消耗品消耗 0，周期回血累计均为 0（击杀前未跨过 10s 周期）。
- 明细：`legal-growth-battles-30seeds.csv`（种子、面板、胜负、耗时、最低生命、复苏、阶段、结算次数）。

## 11. 高伤锁血及复苏事件序列

**(A) 完整生产战斗入口**（隔离高属性样本，ATK `4.807e25`，受 `M_panel<=6075` 上限约束，非正常玩家结论）：

| 帧 | 攻击前 HP | 攻击后 HP | 有效事件 | 阶段 | 复苏 | 击败/旗标 |
|---|---|---|---|---|---|---|
| 6 | 1.30e25 | 4.68e24 | 锁 1% + 回生 4.55e24 | P2 黑棺回生 | 1 | 0 / false |
| 8 | 4.68e24 | 1.95e24 | 锁 15% | P3 回生断绝 | 1 | 0 / false |
| 16 | 1.95e24 | 0 | 真实归零 | 结束 | 1 | 1 / true |

三帧为三个独立伤害事件（帧间存在攻击间隔帧），P2 真实进入并执行复苏回血；无提前奖励。明细：`p0-production-event-sequence.json`。

**(B) 1e27 单事件**：`M_panel` 上限使完整入口单手伤害无法达到 1e27；因此另用生产导出函数 `applyDamageWithPhaseLocks`（正式注册 Boss 数据、正式阶段运行时）注入 `rawDamage=1e27`，事件序列为 HP `1.30e25 → 4.68e24（P2，36%）→ 1.95e24（P3，15%）→ 0`，`revivals=1`、`invulnerableSec=0`；全程未写入击败记录/旗标/任务/铜钱/道痕/遗物/始祖账本。

**阶段穿透解释**：IMPL-B 报告中“高伤单帧跨过 P2 显示窗口”指两帧而非一个伤害事件——第 6 帧进入 P2 并显示，第 8 帧即从 36% 锁到 15%。P2 的锁血、加算复苏、0 秒无敌、攻击倍率 1.14 全部真实执行；不存在单事件跳过复苏。

## 12. 击杀及奖励唯一性

| 检查点 | defeatedBosses | `flag_v12_ch2_boss_defeated` | 任务 | 铜钱/掉落 | 道痕 | 遗物 | 始祖账本 |
|---|---|---|---|---|---|---|---|
| 首次触底 | 0 | false | 未结算 | 不变 | 不变 | 不变 | 不变 |
| 复苏后 | 0 | false | 未结算 | 不变 | 不变 | 不变 | 不变 |
| 二次锁血 | 0 | false | 未结算 | 不变 | 不变 | 不变 | 不变 |
| 真实死亡 | 1 | true | 可领取 | 1 次 | 1 条 `dao_boss_tomb_coffin` | 不变 | 不变 |

同一场战斗击杀结算 1 次；重复结算被拒。场次重开阶段/`channelTotals` 重置，可再次触发单次复苏。

## 13. 在线离线对照

同 D 类 S2 快照、同 RNG（20261214）：在线 `won=true`、0.9s、阶段 3、复苏 1、击杀 1、奖励 1；离线 `simulateOfflineMultiPhaseBossEncounter` `won=true`、0.9s、`phasesTriggered=3`、`revivals=1`、`killDelta=0`，双方均无遗物写入。胜负、阶段数、复苏数、奖励一致；TTK 相同（离散误差 0.0s）。

## 14. 主线与节点前置对照

| 任务 | 原目标 | FINAL 目标 | 实际目标 | 追加 | 结论 |
|---|---|---|---|---|---|
| `q_v12_ch2_01_burial_waste` | m04 勘测 + 击杀尸傀×2 | 保留旧目标、仅深化剧情 | 同原目标 | 无 | 与 FINAL 一致，未强行追加目标 |
| `q_v12_ch2_02_emperor_mausoleum` | 幻梦 + 仙王 | 追加三棺封印阵 | 原目标 + 三棺阵 | 1 | 一致 |
| `q_v12_ch2_03_coffin_cavern` | 段德 + 守棺仙帝 | 追加回生枢纽 | 原目标 + 枢纽 | 1 | 一致 |

11 项前置实测：地图未解锁拒绝进入；未破阵/未切枢纽不能领奖；提前击败 Boss 不能完成 ch2_03（`progress[2]=0` 时仍 active）；旧档 claimed 不回滚、地图不回锁、允许补探；先探后接追认不重复发奖；古地府、魂河完成、支线/隐藏/收藏/重复均非 ch2 强制前置（`flag_v12_ch1_channel_complete=false`、权威仍 `P0`）。三个旧节点保留历史“无节点级任务门”，由地图解锁 + 任务目标追认形成功能等价，未发现可绕过的权限漏洞。

## 15. 跨版本存档矩阵

K1–K8 均由**父提交 `401f924` 的 saveSystem 正式导出 WDCS1**（父版工作树内生产路线驱动；临时插桩已还原），再由验证分支 `importEncryptedSave` 读取：

| 样本 | 场景 | 导入结果 | 遗物/收藏/机关 | 结论 |
|---|---|---|---|---|
| K1 | 未进入 XII | 未入卷 | 0/0/无 | 通过 |
| K2 | 葬坑部分完成 | P0，ch2_01 active，m05 未解锁 | 0/0/无 | 通过 |
| K3 | 葬坑旧主线完成 | P1，ch2_01/02/03 全 claimed | 0/0/无 | 通过，不回滚 |
| K4 | 三通道完成 | P2，`flag_v12_ch2_channel_complete` | 0/0/无 | 通过 |
| K5 | 核心 P7 | P7，dao 116 | 0/0/无 | 通过 |
| K6 | 真结局 | P10，`shatter_origin`，`endingLocked=true` | 0/0/无 | 通过，可补探 |
| K7 | 坏结局 | P7，`corruption_ending`，写入门禁拒绝 | 0/0/无 | 通过，只读 |
| K8 | 古地府历史 | P7，H04 已领奖、H 证据旗标保留 | 0/0/无 | 通过，未被污染 |

所有样本均未自动伪造三棺阵、遗物、收藏或葬坑完成旗标；原道痕/研究/权限/击败凭证/结局稳定；坏结局拒绝接取支线与重复探索。

## 16. 六槽位隔离

六槽交错写入/读取（`initializeSaveSlotSystem`→`createNewSaveInSlot`→`trySaveGameToSlot`→`loadSaveSlot`）：

| 槽位 | 来源 | 权限 | 结局 | 遗物 | 收藏 | 三棺阶段 | 冷却 |
|---|---|---|---|---|---|---|---|
| slot_1 | K1 | — | — | 0 | 0 | — | — |
| slot_2 | K3 | P1 | — | 0 | 0 | — | — |
| slot_3 | K4 | P2 | — | 0 | 0 | — | — |
| slot_4 | K5 | P7 | — | 0 | 0 | — | — |
| slot_5 | K6 | P10 | shatter_origin | 0 | 0 | — | — |
| slot_6 | C 类葬坑进度 | P0 | — | **3** | **1** | **3** | **有（m04 重复节点）** |

槽位间无串档：仅 slot_6 出现葬坑遗物/收藏/机关/冷却，其余槽位对应字段为 0/空；`saveId` 均与写入一致。明细：`save-compatibility.json`。

## 17. 葬坑区域奖励独立对账

从生产注册表（`VOLUME12_NODES`/`VOLUME12_QUESTS`/`channelCollections`）统计 15 个新节点 + 3 支线 + 1 成就 = 19 个一次性来源：

| 项目 | GPT 参考 | 生产实际 | 差异 |
|---|---:|---:|---:|
| 铜钱 | 44,000,000 | **44,800,000** | **+800,000** |
| 葬土玄铁 | 47 | 47 | 0 |
| L1 残片 | 3 | 3 | 0 |
| 清源稳神丹 | 4 | 4 | 0 |
| 遗物 | 3 | 3 | 0 |
| 战前准备旗标 | 1 | 1 | 0 |
| 道痕/研究/永久属性 | 0 | 0 | 0 |

分组：探索节点 20,800,000；支线任务 12,000,000；区域成就 12,000,000。逐项来源与 FINAL 完全一致（配置审计逐字节通过），故差异来自参考合计而非配置；按权限未改任何数值，提交 GPT 裁决。明细：`reward-reconciliation.json` / `.csv`。

全局口径区分：FINAL 全三通道冻结 58 项 / 165,500,000 不变；已接入生产为魂河（19 来源 / 39,600,000）+ 葬坑（19 / 44,800,000）；四极 20 个来源尚未接入，不得视为已实施。

## 18. 完整测试及失败清单

| 项目 | 命令 | 结果 |
|---|---|---|
| IMPL-0 公共引擎 | `--test stage_xii_content_02_play.test.ts` | 6/6 |
| IMPL-A 魂河 | `stage_xii_content_02_impl_a.test.ts` | 2/2 |
| IMPL-B 葬坑 | `stage_xii_content_02_impl_b.test.ts` | 9/9 |
| VERIFY-01 | `stage_xii_content_02_impl_b_verify.test.ts` | 6/6 |
| XII 全部 | `stage_xii_*.test.ts` | **364/364** |
| XI-17 全部 | `stage_xi17*.test.ts` | 110/111（父版同名同错误 1 项） |
| 存档安全/六槽 | `npm run test:save-safety` | 17/17 |
| 零古地府主线 | `stage_xii_content_01_impl.test.ts` | 9/9 |
| 全节点遍历 | `Stage 15 Test 193` | 1/1 |
| 配置审计 | `tools/audit-xii-channels.mjs` | IMPL-0/IMPL-A/IMPL-B PASS |
| 类型检查 | `npm run lint` | 0 |
| 构建 | `npm run build` | 0 |
| 全量 `npm test`（验证版） | `npm test` | **377/405，28 失败，0 跳过** |
| 全量 `npm test`（父版） | `npm test` | 376/405，29 失败 |
| `git diff --check HEAD` | — | 0 |

**349→364 统计口径说明**：IMPL-A 的 349 是当时 `stage_xii_*.test.ts` 的实际总数；IMPL-B 报告中的 349 是在其新增 9 项测试文件尚未纳入同一 glob 运行前的旧数（其文件当时未被命令匹配执行）。本次同一命令 `stage_xii_*.test.ts` 实测 **364 = 349 + 9（IMPL-B）+ 6（VERIFY-01）**，未替换、未删改既有测试，无子测试/顶层统计差异。

失败集合（`test-failure-sets.json`）：共同 28 项历史失败；验证版无新增失败；父版独有 `B33-PERF`（wall-clock 波动，验证版该轮通过）；两侧全量运行均出现 `B34-PERF` 单项失败（父 732.9ms / 验证 330.1ms）。未见新增稳定功能回归。

## 19. B34 与 UI 验收边界

- B34 单独 3 轮（同宿主/依赖/参数）：父版 `229.82 / 235.55 / 249.62 ms`（中位 235.55）；验证版 `246.66 / 246.64 / 230.50 ms`（中位 246.64）。阈值 250ms 未改，两者单跑均通过；验证版中位 +4.7%，无稳定严重退化证据，保留观察。
- UI：当前 WorkBuddy 会话无浏览器自动化能力，浏览器交互 14 项（地图进入、支线接取、机关错答/进度、隐藏回应、首奖/冷却、回血/复苏/阶段提示、遗物/成就、旧档补探）标记 `DEFERRED_TO_CONTENT_02_FINAL`。SSR 已在 IMPL-A/B 测试中检查支线面板、机关进度、守棺阶段/复苏提示；未虚构浏览器结果，该项不阻塞 IMPL-C。

## 20. 遗留问题及 IMPL-C 建议

1. **铜钱参考差异 +800,000**：生产合计 44.8M 与 GPT 参考 44.0M 不符；生产配置与 FINAL 逐项一致，未改数值，请 GPT 确认参考口径。
2. A/B 低成长样本安全撤回（23.8s / 33.9s），C/D 合法成长 30/30 通关；符合裁决口径，但建议在正式平衡评审中记录守棺首通所需最低成长档。
3. 三个旧葬坑节点保留历史“无节点级任务门”（地图解锁 + 任务追认等价）；如需与文字前置严格一致，应单独立项，不在本阶段修改。
4. 浏览器交互验收 DEFERRED；建议在 FINAL 阶段用正式页面补齐 14 项交互与截图。
5. 历史失败 28 项与 B33/B34 性能波动继续观察；未修改阈值、未删测。
6. IMPL-C 可复用本阶段验证驱动（成长档、30 种子、P0 事件序列、K1–K8 生成与六槽位、奖励对账）；四极机关为 4 阶，需相应扩展 `tools/audit-xii-channels.mjs` 断言与 `p0` 事件模板。
