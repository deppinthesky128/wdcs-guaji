# Stage XII-CONTENT-02-IMPL-C｜第三篇·四极浮土三图正式内容实施及三通道闭环

## 1. 最终工程结论

**CONDITIONAL PASS**。四极三图 18 节点（3 复用 + 15 新增）、3 项主线深化、3 项独立支线、3 个隐藏事件、3 个重复节点、四极坐标阵 4 阶、四极镇狱仙帝三阶段、XII-C07~C09、四极区域成就与三通道总收藏及【三道溯源者】称号均已接入正式生产注册；全三通道 58 项生产奖励与冻结总额逐项一致；三通道 8 组合门禁与 XII-10 闭环、K1–K9 跨版本存档及六槽位隔离、合法成长首通与 30 种子实测全部通过。保留事项：G0 低成长对照在四极精英处安全撤回（不构成主线阻断，G1/G2/G3 均可通关）；浏览器交互验收 `DEFERRED_TO_CONTENT_02_FINAL`；28 项既有历史失败与 B34 波动（单测验证版均低于 250ms）继续登记。未修改公共引擎、冻结数值、Schema、权限规则或前两篇内容。

## 2. Git 固定基线

- 仓库 `deppinthesky128/wdcs-guaji`；父分支 `test/xii-content-02-impl-b-verify-01`，父提交 `56712f46f7bcfa76513bae7780487bdc25750e95`，父 Tree `c28f6542c96bf6e3850733a08e4bf82001487c14`（远端 `ls-remote` 与本地 `rev-parse` 一致）。
- `main` 实施前后 `c795116671eca35e4986c8c38813f89dac7d8079`；未改 main、未建 PR、未强推、未启动 FINAL/外围。
- 独立工作区 `R:/wdcs/xii-impl-c`，分支 `test/xii-content-02-impl-c`，初始工作区干净。另以父提交工作树 `R:/wdcs/xii-verify-01`（56712f4）生成 K1–K9 存档。

## 3. 实际工具链及依赖

Windows 10.0.22631；Node v22.23.4；npm 10.9.9；git 2.55.0.windows.3；TypeScript 7.0.2；Vite 8.4.3；tsx 4.23.16；esbuild 0.25.12。依赖通过目录联接复用父版 `node_modules`，未改 `package.json`/锁文件；`core.autocrlf=false`（克隆时曾把换行转为 CRLF，已统一回 LF 并核对 `git diff` 仅业务改动）。

## 4. 变更文件清单

| 文件 | 说明 |
|---|---|
| `src/game/data/fourPolesData.ts`（新增） | 15 节点、3 支线、4 阶机关、3 阶段 Boss 定义 |
| `src/game/data/volume12WorldData.ts` | 注册节点/任务/机关/Boss、ch3_02/ch3_03 追加目标、旧节点文本对齐 FINAL |
| `src/components/ExplorationView.tsx`、`CombatView.tsx` | 四极支线/遗物面板、四极镇压/护界/间歇 UI |
| `tools/audit-xii-channels.mjs` | 扩展至全三通道 58 来源与四极断言 |
| `src/game/stage_xii_content_02_impl_c.test.ts`（新增） | IMPL-C 4 项专项 |
| `src/game/testHelpers/fourPolesVerifySamples.ts`（新增） | G0–G3 驱动、四极战斗 |
| `tools/verify-xii-impl-c.mjs`、`verify-xii-impl-c-saves.mjs`（新增） | 可复现证据脚本 |
| 既有测试适配 | 节点 79/任务 39/机关 6 计数、零H路线补两节点、C6 反例改为合成未注册来源 |
| `docs/reports/Stage-XII-CONTENT-02-IMPL-C-data/` | 11 份机器可读结果 |
| 本报告 | — |

业务引擎 `systems/*` 零改动；未改 Boss 三围/冻结机制参数/道痕研究权威来源/P0–P10/Schema 9/真结局条件。

## 5. 四极 18 节点正式注册

XII-07/08/09 各 6 节点：主线 5、支线 7、隐藏 3、重复 3（净新增 15）。分类/ID/耗时/奖励/旗标/前置与 FINAL 逐项一致，审计 `IMPL-C PASS · 18 four-poles nodes`；旧节点保留原 ID、奖励与道痕来源，文本按 FINAL 对齐。

## 6. 三项主线深化对照

| 任务 | 原目标 | FINAL/生产目标 | 追加 | 结论 |
|---|---|---|---|---|
| `q_v12_ch3_01_east_pole` | m07 观测 + 尸傀×2 | 同左 | 无 | 与 FINAL 一致，仅保留原目标 |
| `q_v12_ch3_02_four_poles_plain` | m08 观测 + 不祥道祖 | 原目标 + 四极坐标阵 | 1 | 追加在原索引后 |
| `q_v12_ch3_03_prison_pillar` | m09 古锁 + 镇狱仙帝 | 原目标 + 四极法则枢纽 | 1 | 追加在原索引后 |

原奖励与道痕来源未变；未破阵/未泄压不能领奖（测试与脚本验证）；旧档已 claimed 不回滚。

## 7. 三项独立支线

`q_v12_side_m07_unfalling_star`（4,000,000 + 星金×4 → XII-C07）、`q_v12_side_m08_beyond_broken_plain`（4,500,000 + 星金×4 + L1×1 → XII-C08）、`q_v12_side_m09_pillar_end_coords`（5,000,000 + 稳神丹×1 + `flag_v12_prep_four_poles_ready` → XII-C09）。先探后接/追认/不可重复领取有效。

## 8. 三个隐藏事件

`node_v12_m07_immovable_star`、`node_v12_m08_rift_interlayer_ruins`、`node_v12_m09_coords_beyond_poles`：发现旗标、即时调查、唯一奖励与完成旗标按 FINAL；不锁主线/遗物。

## 9. 三个重复节点

`node_v12_m07_sunken_star_ore`（15/60s，100 万/首，45 万重复）、`node_v12_m08_domain_rift`（18/75s，110 万/55 万，L1 12%）、`node_v12_m09_pillar_law_residue`（20/90s，120 万/65 万，L1 18%）。复用公共冷却引擎；首奖唯一、独立冷却、取消/切图不结算、离线只结算已启动一次、不产生道痕/研究/属性/遗物/凭证/L2。

## 10. 新旧机关

新 `puz_v12_m08_four_poles_coord_array` 4 阶（东 A/南 B/西 B/北 A，阶段旗标 `s1..s4`），奖励为空，节点唯一支付 250 万 + 星金×3 + `flag_v12_puz_m08_coords_calibrated`。实测错答反馈、重试、跨图拒绝、离线拒绝、WDCS1 往返保留阶段、完成后幂等。旧 `puz_v12_four_poles_chains` 与 `dao_puz_m09` 独立保留。

## 11. Boss 冻结参数及 S0–S3

Lv325 / HP 2.8e25 / ATK 7.8e23 / DEF 4.5e23 / 攻速 1.22 / 无视防御 0.54 / 暴伤减免 0.57 未改。三阶段：P1【四极镇压】周期 12s/6s/24%（t=0 首窗）；P2【天柱护界】65% 锁血、护盾 16%、增伤 12%、减伤 38%；P3【法则崩解】25% 锁血、增伤 24%、减伤 0、压制降幅 12%。

| 准备度 | 压制强度 | P2 额外减伤 | 压制持续 | 生产实测 active/gap 比值 |
|---|---:|---:|---:|---:|
| S0 | 24% | 38% | 6s | 0.7600（P3 0.8800） |
| S1 | 14.4% | 26.6% | 6s | 0.8560（P3 0.9280） |
| S2 | 14.4% | 21.28% | 6s | 0.8560（P3 0.9280） |
| S3 | 14.4% | 21.28% | 4.2s | 0.8560（P3 0.9280） |

全部由 `evaluateV12ChannelBossAttenuation` 与生产 `applyDamageWithPhaseLocks` 计算；封底满足。数据：`suppression-cycle-results.json`。

## 12. 生产入口 P0 事件序列

隔离高属性样本（ATK 3.734e26，非正常玩家结论）经 `startCombatActivity`+`tickCombat`：帧 3 锁 65% 进入 P2、生成护盾 `4.48e24`、击败=0/旗标 false；帧 6 护盾清零、锁 25% 进入 P3；帧 8 真实归零，击败=1/旗标 true。补充生产阶段函数 `rawDamage=1e27`：`2.8e25 → 1.82e25（P2，护盾 4.48e24）→ 7e24（P3，护盾 0）→ 0`；事件间无跳过，无提前奖励，未污染始祖账本。战斗重开运行时归零。数据：`p0-production-event-sequence.json`。

## 13. 周期压制专用验证

以 `mechElapsedSec` 在生产伤害函数中采样：t=0/12 首轮与第二轮压制生效、t=6.2 为间歇；S3 在 t=4.0 生效、t=4.3 停止；P3 降幅 12%（S0 实测 0.88；削弱后 0.928）；护盾/减伤在 P2 生效并在 P3 解除。与冻结推导值一致（见 §11 表）。

## 14. 在线、离线模拟及实际结算对照

同 G1 S2 快照与种子 20261214：在线 `won=true`、TTK 3.5s、阶段 3、护盾 1、击杀结算 1；`simulateOfflineMultiPhaseBossEncounter` `won=true`、3.5s、`phasesTriggered=3`、`killDelta=0`。实测模拟层不发放任何奖励：`rewardsPaidBySimulation` 铜钱/击败/背包/道痕均为 0；本阶段不将其描述为“奖励一致”，击杀奖励与凭证由在线/正式结算入口写入（生产规则 `isV12OnlineOnlyEndgameTarget` 与击杀记录路径未修改）。数据：`online-offline-reconciliation.json`。

## 15. G0–G3 合法成长来源

- **G0**：XI-17 档 + 基础装备（ATK 8.892e22/DEF 2.564e23/HP 3.159e24），无额外成长；在 `v12_elite_pole_ominous_dao` 处安全撤回（未到 Boss）。
- **G1**：+太虚仙宗、道树 body+sword、8 件前十一卷装备（+0）、6 项前十一卷神通（生产 `grantTalentFromDrop`）；ATK 6.973e23/DEF 6.505e23/HP 1.060e25。
- **G2**：G1 + 正式魂河/葬坑主线、P1、refined、渡渊剑（+0）+ 三图收集；ATK 3.647e24/DEF 1.207e24/HP 1.923e25。
- **G3**：G2 + 12 项前十一卷称号 + 4 项追加前十一卷神通（G3 仅作高投入上限观察）。
来源与操作入口：`legal-growth-sources.json`。无 +10、无 XII-10 后置装备、无 `tech_eternal_immortality`、无 peak、无 `beyondDaoBonuses`、无最终面板注入、无古地府依赖。

## 16. 正常首通结果

G1 S2：**击杀 3.5s**，阶段 `1>2>3`，护盾 1 次，结算 1 次；G2 S2 击杀 1.1s；G3 击杀 1.1s。G1 经正式路线完成 XII-07→08→09 主线、守棺/道祖/镇狱仙帝（G2 含前两通道），领取 `q_v12_ch3_03_prison_pillar` 后获得 `flag_v12_ch3_channel_complete`。

## 17. 30 种子生产战斗结果

G1 S2、独立克隆快照、种子 `20261214+i`、`tickCombat dt=0.1`：**30/30 胜**，TTK 3.2s 中位（范围 3.2–3.5s），阶段全部 `1>2>3`，护盾各 1 次，击杀结算各 1 次。明细：`legal-growth-battles-30seeds.csv`。

## 18. 四极遗物及区域成就

XII-C07 `relic_xii_c07_east_pole_boundary_stone`、XII-C08 `relic_xii_c08_broken_plain_stele_shard`、XII-C09 `relic_xii_c09_four_poles_pillar_chart` 仅经对应支线领奖进入 `xiiRelics`；不占背包、拒售/拒重复。集齐触发 `ach_v12_four_poles_anchor`（1,500 万 + 星金×10 + 稳神丹×2），`rewarded=true`，重复同步/往返零重发。数据由 `stage_xii_content_02_impl_c.test.ts` 与 `save-compatibility.json` 验证。

## 19. 三通道总收藏及称号

9/9 遗物触发 `ach_v12_three_channels_origin`（3,000 万 + L1×10 + 净世莲心露×2）与零属性称号【三道溯源者】；8/9 不发总成就（测试 `sync` 返回空）；重复同步不重复发奖；称号无任何隐藏数值/乘区（沿用既有零属性实现，未改）。

## 20. 三通道入口和 XII-10 闭环

- 入口独立：G1 未完成魂河/葬坑即可进入四极；G0/断点样本未完成魂河可进入葬坑（VERIFY-01 已证）；古地府/支线/收藏非前置。
- 8 组合门禁实测：仅 `(1,1,1)` 允许进入 XII-10，其余 7 种全部拒绝（`three-channel-route-results.json`）。
- 正常完整路线（G2）：完成前两通道时权限 `P1`、`m10` 未解锁；击败镇狱仙帝并领取 ch3_03 后权限 **`P2`**、`flag_v12_ch3_channel_complete=true`、`xii_m10_grey_fog_border` 解锁且 `canTravelVolume12Map=true`。未将三通道完成描述为 P10/祭道。
- 非权威路径（伪造单旗标/缺一通道/仅遗物/仅古地府）均不能解锁 XII-10。

## 21. 58 项实际生产奖励对账

从生产注册表统计：45 个新节点 + 9 支线 + 4 成就 = **58 来源**；铜钱 **165,500,000**；沉魂砂/葬土玄铁/沉星地脉金各 **47**；L1 **19**；清源稳神丹 **12**；净世莲心露 **2**；遗物 9；准备旗标 3；零属性称号 1；新增道痕/研究/永久属性 0。分通道：魂河 19/39.6M；葬坑 19/44.8M；四极区域 19/51.1M + 总收藏 1/30M = 四极及总收藏 20/81.1M。与 FINAL 冻结总额逐项一致。数据：`reward-reconciliation.json/.csv`。

## 22. 跨版本存档矩阵

K1–K9 由父提交 56712f4 在独立工作树以正式 saveSystem 导出，验证分支导入：

| 样本 | 场景 | 导入结果 | 遗物/收藏 |
|---|---|---|---|
| K1 | 未入卷 | 未入卷 | 0/0 |
| K2 | 四极部分完成 | P0，ch3_01 active，m08 未解锁 | 0/0 |
| K3 | 四极旧主线完成 | P1，ch3_01/02/03 均 claimed，无新机关旗标 | 0/0 |
| K4 | 魂河+葬坑收藏完成 | P1，遗物 6，收藏 2 | 6/2 |
| K5 | 三通道完成入外围 | P2，m10 解锁，通道旗标齐全 | 0/0 |
| K6 | 核心进度 | P7 | 0/0 |
| K7 | 真结局 | P10，`shatter_origin`，`endingLocked=true` | 0/0 |
| K8 | 坏结局 | P7，`corruption_ending`，写入门禁拒绝 | 0/0 |
| K9 | 古地府历史 | P7，H04 claimed、证据旗标保留 | 0/0 |

所有旧档未自动获得 C07–C09、四极/总收藏成就或四极坐标阵进度；旧地图/任务/道痕/研究/凭证稳定；坏结局只读有效；真结局可补探。数据：`save-compatibility.json`。

## 23. 六槽位隔离

slot1 K1、slot2 K3、slot3 K4、slot4 K5、slot5 K7、slot6 全成就样本：遗物数 `[0,0,6,0,0,9]`、收藏数 `[0,0,2,0,0,4]`；仅 slot6 有四极阵阶段 4 与重复冷却；slot5 保持 `shatter_origin`；`saveId` 全部匹配，无串档。临时存档未提交。

## 24. UI 验收及延期事项

已通过生产组件 SSR 检查：ExplorationView 四极支线/遗物面板、CombatView【四极镇压】阶段与压制提示、四极 4 阶题面由机关引擎渲染。当前 WorkBuddy 会话无浏览器自动化能力，14 项浏览器交互验收标记 `DEFERRED_TO_CONTENT_02_FINAL`，未虚构操作结果。

## 25. 全部测试及失败清单

| 项目 | 结果 |
|---|---|
| IMPL-0 公共引擎（play.test.ts） | 6/6 |
| IMPL-A | 2/2 |
| IMPL-B | 9/9 |
| VERIFY-01 | 6/6 |
| IMPL-C 新增 | 4/4 |
| XII 全部（46 文件，`stage_xii_*.test.ts`） | **368/368**（364 基线 + 4 新增，无遗漏） |
| XI-17 | 110/111（与父版同一 V11 统计断言失败） |
| 存档安全/六槽 | 17/17 |
| 零古地府主线 | 9/9 |
| Test 193 全节点 | 1/1 |
| 配置审计 | IMPL-0/IMPL-A/IMPL-B/IMPL-C PASS |
| lint / build | 0 / 0 |
| 全量 `npm test`（实施版 与 父版） | 均为 377/405、28 失败、0 跳过 |
| 失败集合对比 | **28/28 完全一致**，无新增/消失/首错变化 |
| `git diff --check` | 0 |

说明：`npm test` 脚本仅覆盖历史清单，不含全部 XII/IMPL 专项；本报告按命令分别统计，不把重叠专项累加为总数。数据：`test-matrix.json`、`test-failure-sets.json`。

## 26. 性能观察

B34 单独 3 轮（同宿主依赖）：父版 `276.30 / 235.19 / 211.68 ms`（中位 235.19，首轮超 250 属既有波动）；实施版 `232.14 / 206.96 / 230.96 ms`（中位 230.96，三轮均 <250）。未见新增稳定性能退化；未改阈值、未重构。

## 27. 遗留问题及 FINAL 建议

1. G0 低成长对照在四极精英处撤回、未到 Boss；G1/G2/G3 合法通关；建议 FINAL 记录四极首通最低成长档。
2. 离线模拟函数为纯战斗模拟（killDelta=0、不发奖励）；正式击杀奖励由在线/结算入口发放，建议 FINAL 文档明晰该职责边界，不将其当作数值错误。
3. 三个旧四极节点保留历史无节点级任务门（地图/任务追认等价）；如需严格节点级门禁另行立项。
4. 浏览器交互验收 DEFERRED；保留完整待验收清单。
5. 28 项历史失败与 B34 偶发波动继续登记；未删测、未改阈值。
6. 三通道闭环已齐备，FINAL 可直接扩展高原外围（本阶段未开发）。

## 28. Git 交付及停机确认

- 父提交 `56712f46f7bcfa76513bae7780487bdc25750e95` / Tree `c28f6542c96bf6e3850733a08e4bf82001487c14`
- 已测源码提交 `be0b80cd8d0e30a4c11a5109ec148b69caa99392` / Tree `8b69740060c50c010712a69480a58f5fba378866`（24 文件，+2556/−30）
- 报告提交及最终 HEAD/Tree、提交链、远端一致性见发布回执与聊天交付。
- `main` 前后均为 `c795116671eca35e4986c8c38813f89dac7d8079`；工作区干净；已推送 `origin/test/xii-content-02-impl-c`；未合并 main、未建 PR、未启动 FINAL/CONTENT-03。**实施完成，立即停止，等待 GPT 独立验收。**
