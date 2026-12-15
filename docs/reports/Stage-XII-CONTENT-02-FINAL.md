# Stage XII-CONTENT-02-FINAL｜三通道生产内容最终整体验收报告

生成时间：2026-12-15（Asia/Shanghai）
验收分支：`test/xii-content-02-final`
执行角色：WorkBuddy DeepSeek-V4-Flash（只读业务审计 + 新增验证驱动/专项/机器可读结果）
报告性质：第十二卷 CONTENT-02 三通道内容深化工程最终整体验收

---

## 1. 最终结论

**CONDITIONAL PASS（条件通过，无 P0 缺陷）**

- 三通道 54 个节点（9 复用 + 45 净新增）、9 项独立支线、9 个隐藏事件、9 个重复节点、3 套多阶机关、3 个机制 Boss、9 件唯一遗物、4 项收藏成就、58 个一次性奖励来源均已接入生产注册表，配置审计（IMPL-0/A/B/C 全 PASS）通过。
- **FINAL-01 离线结算权威**：三个守关仙帝均完成“在线击杀 / 离线模拟 / 真实离线结算 / 10 秒不足窗口 / 中途退出恢复 / 重复结算与重复导入 / 低战力撤回 / 在线专属限制”验证；真实离线结算层正确写入击败记录、Boss 旗标、任务击杀进度、掉落、铜钱与道痕，且只结算一次；XII-24 终局 Boss 的在线专属限制正确拦截离线。
- **FINAL-03 合法成长溯源**：15 件样本装备全部为已注册、目标 Boss 前可取得、无 XII-10/祭坛后置依赖；修正后的门控干净样本 G2（soul P1+refined+锻造镇魂渡渊剑，无任何绕过门控的神通/称号）以 S2 仍能击杀四极镇狱仙帝（8.8s，阶段 1>2>3，护盾 1 次）。**不存在合法成长循环依赖**。
- **FINAL-04 58 项逐来源对账**：生产中实际领取 58/58，铜钱 165,500,000，三类材料各 47，L1 19，稳神丹 12，莲心露 2，遗物 9，准备旗标 3，零属性称号 1，新增道痕/研究/永久属性 0；注册表对账、首次发放、二次领取拒绝、WDCS1 往返幂等、坏结局只读全部 PASS。
- **FINAL-05 三 Boss 连续生产 tick**：魂河（60%/25% 锁血、P2 护盾、盾期压制、P3 压制解除、12 秒周期）、葬坑（24% 减伤、10 秒周期回血 5 次、1% 单次复苏至 36%、15% 锁血、S2 复苏 19.2% / 周期回血 1.375%）、四极（65%/25% 锁血、护盾生成与击破、P1 压制 24%/6s、P3 压制减半 12%、S3 持续时间实测 4.2s）全部通过，重开计时/复苏归零，无提前奖励。
- **FINAL-07/08**：六种通道顺序均可完成并真实进入 XII-10；零可选内容最小主线路线真实进入 XII-10（P2）；8 组合门禁仅 `(1,1,1)` 允许；真实历史真结局存档可合法补齐 9 遗物 + 4 成就 + 称号且原结局不变、零属性变化、无重复发奖；坏结局严格只读；六槽位零串档。
- **零新增稳定回归**：最终版全量 `npm test` 主运行 377/405，28 项失败与固定父版逐项一致（27 项历史功能失败 + B34-PERF 全量并发墙钟失败）；XII 专项 371/371（父版 368/368，+3 为 FINAL 新专项）；lint/build/审计/`git diff --check` 全 0。
- **业务源码零改动**：`7708218..116550a` 期间 `src/game/systems`、`src/game/data`、`src/components`、`App.tsx`、`package.json` 均无任何变更；仅新增测试、验证驱动、报告与机器可读数据。

非阻断遗留项（详见 §25）：

1. **P1**：`三道溯源者` 仅由派生函数 `getV12CollectionTitle` 返回，未写入称号图鉴/解锁列表，也无任何 UI 组件消费该函数；称号奖励不显示、不可佩戴（零属性正确）。
2. **P1**：IMPL-B/IMPL-C 合法成长样本中的神通经 `grantTalentFromDrop` 授予，绕过了 `canUnlockTalent` 解锁门控（XI-17 夹具上 10 项全部 `canUnlock=false`）；G3 的 12 个称号被直接写入 `combatBuild.unlockedTitles`。来源本身前十一卷可达、无目标 Boss 循环依赖，且修正后的 G2 仍可合法通关，故非 P0。
3. **P2**：浏览器实际交互验收因环境无任何浏览器二进制/自动化驱动，标记 `BLOCKED_BY_BROWSER_ENVIRONMENT`（14 项 NOT RUN，仅 SSR 辅助证据）。
4. **P2**：27 项历史功能失败、B34 全量并发墙钟失败、B33 边界墙钟抖动、Windows 下历史 CSV 换行顺序脆性（均属既有事项，非本阶段引入）。

---

## 2. 固定 Git 基线

| 项目 | 值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 固定父分支 | `test/xii-content-02-impl-c` |
| 固定父提交 | `77082180741ac27bc61e06f868d0370d0034847a` |
| 固定父 Tree | `8053d9afa7432455b0841175ca7631b397e03fd6` |
| 已测试业务源码提交（父内容同源） | `77082180741ac27bc61e06f868d0370d0034847a`（Tree `8053d9afa7432455b0841175ca7631b397e03fd6`） |
| 验证资产提交（已测验收代码） | `116550a547698710fc038d46285d09ce09b9e338`（Tree `b0d3ff312144350d4d220ce6ea6d47fe5715d550`） |
| 目标验收分支 | `test/xii-content-02-final` |
| main 保护基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（实施前后一致，未改动） |
| 父提交核验 | 远端 `refs/heads/test/xii-content-02-impl-c` = `77082180741ac27bc61e06f868d0370d0034847a`，本地父工作区 Tree = `8053d9afa7432455b0841175ca7631b397e03fd6`，一致 |
| 父工作区 | `R:/wdcs/xii-impl-c`（保留用于父版基线对照）；验收工作区 `R:/wdcs/xii-final` |

历史阶段提交链（父链）：`ef64ba9 → 608c4f2 → 671e889 → d32e94a → 7c527cd → 9caa8ee → c4b7ab3 → 56712f4 → be0b80c → 7708218`。未修改 main、未创建 PR、未强制推送、未重写历史、未启动 CONTENT-03。

---

## 3. 实际工具链及依赖

| 项 | 实际值 |
|---|---|
| OS / Shell | win32 (Windows) / Git Bash 5.x（PowerShell 仅用于目录联接） |
| Node | v22.23.4 |
| npm | 10.9.9 |
| git | 2.55.0.windows.3 |
| TypeScript | 7.0.2（`npm run lint` = tsc --noEmit） |
| Vite | 8.4.3（Rolldown，build 约 1.9s） |
| tsx | 4.23.16 |
| esbuild | 0.25.12 |
| 依赖方式 | 未执行 npm install、未改 package.json/lockfile；验收工作区以 NTFS Junction 复用 `xii-content-02-impl-b/node_modules`（与父版同一依赖实体） |
| 初始工作区状态 | 从本地 `xii-impl-c` 克隆至 `xii-final`，`git checkout -f HEAD -- .` 统一 LF 后 `git status --short` 为空；后续仅新增验证资产 |

---

## 4. 验收范围与限制

范围（三通道）：XII-01～03 魂河、XII-04～06 天帝葬坑、XII-07～09 四极浮土、三通道完成后 XII-10 入口、公共战斗/探索/机关/收藏/离线引擎、合法成长、跨版本存档、六槽位、历史测试与性能。

限制遵守情况：

- 本阶段 **未修改任何业务源码、冻结配置、Boss 数值、全局公式、Schema、权限规则、前十一卷数值、真结局条件、古地府定位**。
- 未删除/跳过测试、未放宽阈值、未做性能重构、未开发高原外围、未启动 CONTENT-03、未合并 main。
- 浏览器真实交互因环境能力缺失未执行（如实标注 `BLOCKED_BY_BROWSER_ENVIRONMENT`，不虚构截图/点击）。
- 仅新增：1 个专项测试文件、8 个可复现验证脚本（含 1 个 Python 静态审计生成器）、17 份机器可读结果、本报告。

---

## 5. 业务源码零改动证明

```
$ git diff --name-only 7708218..116550a -- src/game/systems src/game/data src/components src/App.tsx package.json
（空输出）
```

`7708218..116550a` 变更集中于：

- `src/game/stage_xii_content_02_final.test.ts`（新增测试，非生产源码）
- `tools/final-verify-*.mjs`（8 个验证驱动）+ `tools/final-verify-historical-tests.py`
- `docs/reports/Stage-XII-CONTENT-02-FINAL-data/`（17 份数据结果）

父版与验收版使用同一 `node_modules` 实体，因此全量失败集合与性能对照具有同环境可比性。

---

## 6. 历史测试修改完整性（FINAL-02）

审计范围：四份指定既有测试文件 + IMPL-A 触碰的全部既有测试文件，区间为 `69892c7..66a4530`（IMPL-0 新增专用测试，不改既有断言）、`66a4530..401f924`（IMPL-A）、`401f924..56712f4`（IMPL-B+VERIFY-01）、`56712f4..be0b80c`（IMPL-C）。明细见 `historical-test-integrity.json`（结构化原始/修改后片段、原因、强度判定）。

| 文件 | IMPL-A | IMPL-B | IMPL-C | 结论 |
|---|---|---|---|---|
| `stage_xii_batch4_c_fix01.test.ts` | 旧地图 id 修正；节点计数 34→34+15 | 计数 +15 | 计数 +15 | 等价/计数适配 |
| `stage_xii_content_01_impl.test.ts` | 零古地府驱动补前置节点；计数 | 自动接取 requiredQuestStarted；补三棺/枢纽节点；计数 | 先设地图后接任务；补四极阵/枢纽；计数 | 驱动适配 + 新增真实目标，未删除断言 |
| `stage_xii_content_02_play.test.ts` | 未注册来源索引 0→3；前置任务夹具 | 3→6 | 9 源全注册后改为“合成未注册任务”同型反例 | 同一非法行为覆盖保持 |
| `stage_xii_map_01.test.ts` | 机关/节点/任务计数 3+1 / 34+15 / 30+3 | +1 / +15 / +3 | +1 / +15 / +3 | 计数匹配生产 |
| `engine.test.ts`（IMPL-A） | 全节点遍历新增 3 类节点交互分支 | — | — | 覆盖增强 |
| `stage_xii_content_02_growth.test.ts`（IMPL-A） | -82 行：夹具辅助函数原样移入 `stage_xii_content_02_player.ts`；等待循环由 6 tick 改为 `2*observationDurationSec` | — | — | 断言保留且等待更严格 |
| `stage_xi17_explore_stat_reward.test.ts`（IMPL-A） | 新增 V12 新节点禁止 randomStatBonusPct 断言 | — | — | 安全不变量增强 |
| batch3_3a1/3a2/3a3_2/3a3_2_r1、realm_harden_01（IMPL-A） | 前置节点/地图上下文夹具 | — | — | 无断言削弱 |

核查结果：

- 删除的断言 = 0（所有 `-assert` 均为计数推进、等价索引移动或辅助函数搬移，搬移后的断言仍在共享夹具内执行）。
- 恒真替代/`it.skip`/`describe.only`/注释断言 = 0；覆盖缩小 = 无；阈值放宽 = 无。
- 说明：IMPL-B `makeRunner` 在测试驱动内对新增节点 `requiredQuestStarted` 使用 `acceptQuest(..., { bypassPrereqs: true })` 仅属测试夹具初始化，生产门禁与奖励拒绝另由 VERIFY-01（11 项）与 IMPL-B/C 专项独立断言；未发现生产路径绕过。
- 结论：**历史测试完整性 PASS**。

---

## 7. 三通道正式内容清点

| 冻结项 | 期望 | 生产实测 | 来源 |
|---|---:|---:|---|
| 渠道地图 | 9 | 9 | FINAL-F1 |
| 三通道节点 | 54 | 54（旧 main 9 + 新 main 6 + side 21 + hidden 9 + repeatable 9） | FINAL-F1 |
| 复用旧节点 | 9 | 9 | FINAL-F1 |
| 净新增节点 | 45 | 45 | FINAL-F1 |
| 主线深化任务 | 9 | 9（ch1_03/2_02/2_03/3_03 等追加必需目标；ch2_01/ch3_01 按 FINAL 只深化文本） | 审计 + IMPL-B/C |
| 独立支线任务 | 9 | 9 | FINAL-F1 |
| 隐藏事件 | 9 | 9 | FINAL-F1 |
| 重复探索节点 | 9 | 9 | FINAL-F1 |
| 三通道多阶机关 | 3 套（3+3+4 阶） | 3 套 / 10 阶（另 3 个历史/古地府单阶机关不计入冻结新阵） | FINAL-F1 |
| FINAL 冻结口径机关/阶段 | 5 套 / 12 阶段 | `audit-xii-channels.mjs` 断言 PASS | 配置审计 |
| 机制 Boss | 3 | 3（Lv315/320/325，数值冻结一致） | FINAL-F1 |
| 唯一遗物 | 9 | 9 | FINAL-F1 |
| 区域收藏成就 | 3 | 3 | FINAL-F1 |
| 总收藏成就 | 1 | 1 | FINAL-F1 |
| 零属性纪念称号 | 1 | 访问器返回 1（未写入称号系统，见 FINAL-ISSUE-01） | FINAL-F1/F3 |
| 一次性奖励来源 | 58 | 58 | FINAL-04 |

校验：所有正式 ID 唯一、引用有效、地图归属正确、无未注册候选、无不可领取支线、无不可达隐藏、无无来源遗物、无重复成就；新增节点 `skipV12StatSnapshotBonus=true` 且 `randomStatBonusPct` 不存在；新增机关无道痕/研究奖励；不改动旧节点既有奖励/道痕/随机属性。

---

## 8. 合法成长逐来源溯源（FINAL-03）

方法与证据层次：运行时枚举生产注册表（`ITEMS/MONSTERS/MAPS/CRAFTING_RECIPES/QUESTS/TALENTS/DAO_TREE_NODES/SECTS/TITLE_CATALOG`），逐件追踪真实来源与解锁链；仅注册或经 `addItemToInventory` 入包**不**认定为可取得。明细见 `legal-growth-provenance.json` 与 `legal-growth-dependency-graph.json`。

### 8.1 装备（15 件）

- 全部 15 件均已注册、存在目标 Boss 前可取得路径、无 XII-10/祭坛依赖。
- `eq_v12_t1_soul_river_blade`：**存在两条来源**——四极镇狱仙帝 0.3 掉落（目标后，不计）与 `craft_v12_t1_soul_river_blade`（P1 权限、锻造 Lv95、沉魂砂×6 + 葬土玄铁×6 + 沉星地脉金×6）；三材料分别来自三条通道首图采集/掉落，结果已在 G2 中用 `startGatheringActivity` + `startCraftingActivity` + `equipInventoryItem` 实产实装（强化等级 0）。
- `eq_xiandi_dawn_halberd`：锻造配方（永劫镇帝戟，artifactForging Lv50，永恒帝道真种 + 准仙帝源石）。
- `eq_xiandi_eternal_robe`：`end_xiandi_1..10` 掉落（endgame_xiandi_domain，unlock: minRealmIndex 29 + requireImmortal；无 XII 后置）。
- `eq_jidao_origin_armor`：`end_jidao_1..10` 掉落（endgame_jidao_domain，unlock: minRealmIndex 29 + defeat `end_xiandi_10`；属 R29 终局链，**不**依赖四极 Boss 或 XII-10）。
- `eq_beyond_origin_warcloak/greaves/talisman`：锻造 Lv60/62/65，材料 `mat_beyond_jidao_spark`（jidao 层掉落）与 `mat_jidao_ash`（仙帝层掉落）；同属 R29 终局链，无 XII 后置。
- `eq_v11_beginningless_ring`（v11_boss_beginningless_shadow 掉落）、`eq_v11_jade_source_crown`（v11 Boss 掉落/锻造/上苍商店）、`eq_v11_weird_bane_belt`（v11 Boss 掉落/锻造）、`eq_mod_bone_seal_ring`（`special_boss_cangdi`，需先击杀 10 诡异道祖）、`eq_mod_bone_ruler_ring`（`special_boss_hongdi` 同前置）、`eq_sky_tread_immortal_pants`/`eq_immortal_king_gauntlets`/`eq_eternal_mirror_eyewear`（常规地图 Boss 掉落或标准锻造）均为前十一卷/常规来源。
- 样本取得方式披露：上述装备中除镇魂渡渊剑外，均由 XI-17 夹具 `previousVolume()` 或 `applyGrowth()` 以 `addItemToInventory + equipInventoryItem` 入包/穿戴，强化 +0；属 §11.3 允许的“明确披露测试输入”，**非本次生产掉落/锻造取得**。

### 8.2 神通（10 项）

`tal_td_02/03/04`、`tal_hr_02/03/04`（G1/G2/G3）与 `tal_ws_02/03/04/06`（G3）：均为 `obtainMode=exploration_unlock`，真实来源为前十一卷早期地图全探索 + 解谜/技能等级/前置神通感悟（如石村、大荒深处、百断山、鲲鹏巢），前置最高 Lv45～Lv70 技能，均在四极镇狱仙帝之前可达、无目标 Boss 依赖。

**取证缺陷**：XI-17 夹具未实际完成这些前置（石村探索 0/7、技能 Lv1、无前置神通），10 项 `canUnlockTalent` 全部为 false；样本通过 `grantTalentFromDrop` 直接授予，该函数**不校验** `unlockGate`/前置感悟。此路径绕过了生产解锁门控。由于来源本身不构成循环且修正后仍有合法通关路径（见 §9），定为样本取证 P1，而非 P0。

### 8.3 道树

G1/G2/G3 均以 `syncDaoTreePointsForRealm` 后逐个 `unlockDaoNode` 解锁（无数组注入）：309 总节点、解锁 97 个、总点数 465、已消费 238、剩余 227；跨 body/sword 分支，按前置节点/层级/境界约束通过生产接口实扣。

### 8.4 宗门、功法、称号

- 宗门：`sect_taixu_immortal`（太虚仙门），`joinSect` 仅校验 `realmIndex>=13` 与 `immortal` 阶段；G1/G2/G3 合法加入，无卷章依赖。
- 功法：G2/G3 的 `tech_immortal_sutra` 来自魂河主线任务 `q_v12_ch1_03_counterflow_abyss` 领奖（`rewards.techniqueId`）并经生产流程装备；G1 未使用；**所有样本均未使用 `tech_eternal_immortality`**（`tech_eternal_immortality_used=false`）。
- 称号：G3 助手将 `Object.keys(TITLE_CATALOG).slice(0,12)` 直接写入 `combatBuild.unlockedTitles` 并设 `activeTitle='北海踏浪·鲲鹏传人'`，无生产解锁/佩戴流程；该 12 项均为前十一卷来源但样本属直接注入，导致面板显著虚高（ATK 5.06e24 vs 门控干净 8.20e23）。

### 8.5 循环依赖判定与图

依赖图 `legal-growth-dependency-graph.json` 中未发现“成长来源必须先击败四极镇狱仙帝”的真实循环：唯一指向目标 Boss 的边为 `v12_boss_four_poles_emperor → eq_v12_t1_soul_river_blade`（掉落），但该物品存在 P1 锻造替代路径，且三材料在首图采集，`cycles[].mitigatedBy = alternative pre-target production source exists`。

---

## 9. 修正后的成长样本（如有）

按 FINAL-03 第 7.5 条生成 `corrected-growth-samples.csv`（去除门控绕过神通与直接注入称号后经生产系统重算面板并重打）：

| 样本/版本 | ATK | DEF | MaxHP | S2 结果 | 阶段 | 护盾 | 备注 |
|---|---:|---:|---:|---|---|---:|---|
| G1 原样 | 6.826e23 | 6.650e23 | 1.065e25 | 胜 3.5s | 1>2>3 | 1 | 含绕过门控神通 |
| G1 门控干净 | 1.431e23 | 4.246e23 | 5.810e24 | 败 19.7s 安全撤回 | 1>2 | 1 | 仅到达阶段二 |
| G2 原样 | 3.661e24 | 1.231e24 | 1.889e25 | 胜 1.1s | 1>2>3 | 1 | 含绕过门控神通 |
| **G2 门控干净** | **7.652e23** | **7.429e23** | **9.389e24** | **胜 8.8s** | **1>2>3** | **1** | **无任何绕过门控神通/称号；本次流程生产取得：魂河 P1+refined+镇魂渡渊剑（+0）+太虚仙门+道树 97 节点（装备为披露的 +0 测试输入）** |
| G3 原样 | 5.108e24 | 4.454e24 | 3.870e25 | 胜 1.1s | 1>2>3 | 1 | 含注入 12 称号 |
| G3 门控干净 | 8.198e23 | 7.266e23 | 9.443e24 | 胜 8.1s | 1>2>3 | 1 | 同上，另含 G2 魂河+葬坑流程 |

**结论**：即使严格移除所有门控绕过项，**存在合法可通关路径（校正 G2）**；无 P0。建议 GPT 裁决是否要求用校正 G2 重跑正式 30 种子（当前 IMPL-C 的 30/30 为 G1 原样，含披露的测试输入神通，见 §25 FINAL-ISSUE-02）。

---

## 10. 三 Boss 连续生产机制验证（FINAL-05）

方法：隔离低输出/高生存样本（测试专用注册武器/护甲 + 清空神通/道树/称号/装备；不改生产注册数值与引擎），通过正式 `startCombatActivity + tickCombat(dt=0.1s)` 连续推进并逐帧记录，`three-boss-runtime-events.json` 含全部帧事件（帧号/时间/Boss HP/玩家 HP/阶段/护盾/压制/回血/复苏/伤害/击败/结算）。直接阶段引擎 `applyDamageWithPhaseLocks(1e27)` 作为 B 层证据单独标注。

| Boss | 样本 ATK | 关键实测 |
|---|---:|---|
| 魂河守御仙帝 | 3e22 | 84.2s 击杀；P2 @25.8s（HP 60%，护盾 2.4e24）→ P2 护盾期压制生效、52.5s 护盾耗尽 → P3 @74.3s（HP 25%）；P1 压制 24% 于 t=0 立即生效、每 10s 周期持续 5s（0–5,10–15,20–25）；P2 压制仅护盾存在期间；P3 无压制；单次结算 1 次、击杀时任务进度 [1,1,1]；无提前奖励 |
| 葬坑守棺仙帝 | 8e22 | 64.4s 击杀；P1 减伤 24%；周期回血于 10/20/30/40/50s 各 +3.25e23（=2.5% 最大生命，首次满 10s，共 5 个完整周期）；52.5s 触底 1% 锁血并**单次复苏**：+4.55e24（=35%）→ HP 36%，revivals=1，无敌 0s；57.5s 进入 P3（15%）；P3 atkMult 1.20；无护盾；击杀时任务 completed；无提前奖励 |
| 四极镇狱仙帝 | 8e22 | 109.1s 击杀；P1 压制 t=0 生效 24%，6s 持续/12s 周期（0–6、12–18 两个完整周期）；22.8s 进入 P2（65%，HP 1.82e25，护盾 4.48e24=16%，减伤 38%），43.4s 护盾击破；87.6s 进入 P3（25%）；P3 压制减半 12%（P1 24% → P3 12%）、减伤解除；P3 仍按 12s/6s 周期压制；单次结算 1 次 |

S0–S3 生产削弱表（`evaluateV12ChannelBossAttenuation` 实测与冻结一致）：

| 准备度 | 魂河：压制强度 / P2 护盾% | 葬坑：复苏后 HP% / P1 减伤% / 10s 回血% | 四极：压制强度% / P2 减伤% / 压制持续 s / P3 压制% |
|---|---|---|---|
| S0 | 24% / 40% | 36% / 24% / 2.5% | 24% / 38% / 6s / 12% |
| S1 | 13.2% / 28% | 23.75% / 24% / 1.375% | 14.4% / 26.6% / 6s / 7.2% |
| S2 | 13.2% / 23.8% | 19.2% / 24% / 1.375% | 14.4% / 21.28% / 6s / 7.2% |
| S3 | 9.24% / 23.8% | 19.2% / 15.6% / 1.375% | 14.4% / 21.28% / 4.2s / 7.2% |

- **S3 四极持续时间运行时实测**：P1 压制窗口 `0.1→4.2`、`12→16.2`，P3 `84→88.2`，均为 4.2s；P3 压制强度 7.2% = 14.4%/2。
- **S2 葬坑运行时实测**：复苏后 HP 24.96e24（19.2%），复苏回血 2.366e24，周期回血 1.7875e23（1.375%）。
- **重开归零**：三 Boss 新开战斗初始 `mechElapsedSec=0 / periodicHealTimerSec=0 / revivals=0 / shieldMaxHp=0 / HP满`，首 tick 计时从 0.1 开始。
- **1e27 直接阶段函数单事件序列（B 层）**：魂河 `6e24→3.6e24(P2)→1.5e24(P3)→0`；葬坑 `1.3e25→4.68e24(1 次复苏 36%)→1.95e24(P3)→0`；四极 `2.8e25→1.82e25(P2+护盾 4.48e24)→7e24(P3)→0`；均不跳阶段、不同事件提前发奖。

---

## 11. 实际离线结算权威（FINAL-01）

源码核验：`VOLUME12_ONLINE_ONLY_ENDGAME_BOSS_IDS = ['v12_boss_plateau_consciousness']`；`isV12OnlineOnlyEndgameTarget` 仅对 `xii_m24_primordial_ultimate_altar` 或终局 Boss 返回 true；三守关仙帝均为 false。调用链：在线 `startCombatActivity → tickCombat` 保存战斗态 → 回归 `calculateAndApplyOfflineProgress` → 多阶段分支 `simulateOfflineMultiPhaseBossEncounter`（周期 Boss 走 `simulatePeriodicEncounter(..., 'offline')` 延迟掉落，**仅战斗模拟层，不发任何奖励/击败记录**）→ 结算层统一写 `defeatedBosses`、`onDefeatPlotFlags`、铜钱、掉落、图鉴、`recordV12CombatVictory(offline_combat)`（一次性道痕/研究）、`notifyQuestEvent(kill)`；主线领奖仍由 `claimQuestReward`。

逐 Boss 结果（明细 `offline-authority-reconciliation.json`）：

| 场景 | 魂河 | 葬坑 | 四极 |
|---|---|---|---|
| 在线击杀 | 胜 1.1s，阶段 1>2>3 | 胜 1.8s | 胜 1.1s |
| 离线模拟层 | won=true 1.1s / phases 3 / **killDelta=0** / 状态奖励零变化 | won=true 1.8s / killDelta=0 | won=true 1.1s / killDelta=0 |
| 真实离线结算 | kills=1，铜钱 +16,000,000，L1×3+仙帝髓×1，defeated+1、Boss 旗标、道痕 +1、图鉴+1、任务完成；领奖后通道旗标 + P1 | kills=1，铜钱 +23,000,000，玄铁×5+仙帝髓×1，defeated+1、Boss 旗标、道痕 +1、任务 completed；领奖后通道旗标（P1） | kills=1，铜钱 +32,500,000，defeated+1、Boss 旗标、道痕 +1、任务 completed；领奖后 ch3 旗标、P2 |
| 10s 不足窗口（隔离慢速样本） | kills=0，无击败/奖励，安全处理 | 同左 | 同左 |
| 中途退出后离线恢复 | 1.5s 在线后离线 600s：won、kills=1、奖励/旗标/任务均写入 | 同左 | 同左 |
| 已结算后重复结算 | kills=0，铜钱/掉落/击败零变化（仅离线调息修为/气血） | 同左 | 同左 |
| 结算后 WDCS1 导出再导入并结算 | kills=0，零重复；defeated 记录仍为 1 | 同左 | 同左 |
| 低战力离线失败/撤回 | kills=0、retreatedSafely=true、无击败/无奖励 | 同左 | 同左 |
| 在线专属限制 | 三仙帝 false（允许离线）；XII-24 高原意识 true：模拟 won=false/0s/0 阶段，结算自动转静坐调息 kills=0、无写入 | 同左 | 同左 |

**口径修正**：不再使用“模拟函数未发奖 = 奖励一致”的含混表述。模拟层职责明确为纯战斗推演；实际结算层已验证真实入账、唯一性与幂等。

---

## 12. 58项逐来源奖励对账（FINAL-04）

- 对账方法：冻结值读取 `tools/xii-channels.json`（FINAL 机器清单）；生产值读取 `VOLUME12_NODES / VOLUME12_QUESTS / channelCollections`；按 45 净新节点 + 9 独立支线 + 4 成就 = 58 来源；隐藏事件互斥分支按冻结唯一来源统计（每节点仅 1 条）。
- 运行实测方法：从 XI-17 夹具 + C 成长起，仅通过生产探索/任务/领奖/收藏接口完成三通道主线与全部支线/隐藏/重复节点；逐来源记录领取前后铜钱/道具/遗物/旗标/成就变化，并对每个来源发起二次领取。
- 结果（`reward-source-reconciliation-58.json/.csv`，CSV 表头 + 58 行、19 列、58/58 PASS）：

| 指标 | 冻结/期望 | 生产实测 |
|---|---:|---:|
| 来源数 | 58 | 58（缺失 0，注册对账 58/58，首次发放匹配 58/58） |
| 铜钱 | 165,500,000 | 165,500,000 |
| 沉魂砂 / 葬土玄铁 / 沉星地脉金 | 47 / 47 / 47 | 47 / 47 / 47 |
| L1 残片 | 19 | 19 |
| 清源稳神丹 / 净世莲心露 | 12 / 2 | 12 / 2 |
| 唯一遗物 | 9 | 9 |
| 战前准备旗标 | 3 | 3 |
| 零属性称号 | 1 | 1（访问器口径，见 ISSUE-01） |
| 新增权威道痕 / 研究 / 永久属性 | 0 / 0 / 0 | 0 / 0 / 0 |

分类 A–G 汇总与冻结一致：A 3 源 / 670 万；B 3 源 / 600 万；C 21 源 / 2520 万；D 9 源 / 1560 万；E 9 源 / 900 万；F 9 源 / 3600 万；G 4 源 / 6700 万；合计 58 / 165,500,000；准备旗标 3 个（F 分类 3 条支线各 1）。

---

## 13. 奖励幂等验证（`reward-runtime-idempotency.json`）

- 非重复节点二次调用对应生产 API（解谜/定时/对话/调查）全部被拒绝，铜钱/道具零变化（51/51）。
- 重复节点（9 个）：冷却期内再次开始被拒绝；冷却结束后再次探索仅发放 `repeatRewards`（铜钱 350k/400k/450k/500k/550k/600k/650k 与材料 2–3 份/L1 概率），**从不重复发放首次奖励**，且不产生道痕/研究/遗物/永久属性。
- 9 条支线二次领奖全部 `ok=false` 且零增量；4 个成就二次 `syncV12CollectionAchievements` 返回 `[]` 且零增量。
- 完整存档 WDCS1 导出→导入后再执行全部二次领奖/同步/节点重开：全部拒绝/返回空，状态零增量（`idempotentDelta` 各字段为 0/空）。
- 坏结局只读：通过生产 API 尝试探索/领奖/同步/离线结算/导入重算全部被拒（`checkGlobalSaveWriteAccess=false`），账本零变化。

---

## 14. 六种通道顺序（FINAL-07）

使用披露测试输入的 G1 级成长样本，每条顺序从新快照出发，经生产任务/探索/战斗接口独立完成三通道。结果（`three-channel-final-route-matrix.json`）：

| 顺序 | 三 Boss 均击败 | 通道旗标 | 终态权限 | XII-10 解锁 | 真实进入 XII-10 |
|---|---|---|---|---|---|
| 魂河→葬坑→四极 | 是 | 3/3 | P2 | 是 | 是 |
| 魂河→四极→葬坑 | 是 | 3/3 | P2 | 是 | 是 |
| 葬坑→魂河→四极 | 是 | 3/3 | P2 | 是 | 是 |
| 葬坑→四极→魂河 | 是 | 3/3 | P2 | 是 | 是 |
| 四极→魂河→葬坑 | 是 | 3/3 | P2 | 是 | 是 |
| 四极→葬坑→魂河 | 是 | 3/3 | P2 | 是 | 是 |

未发现任何跨通道强制顺序锁；入口保持独立开放，无额外成长/权限门槛阻挡任何顺序。

---

## 15. 零可选内容完整主线路线

- 起点：XI-17 前置测试档 → 进入第十二卷；只完成 9 条主线任务与三守关仙帝，不接支线、不做隐藏、不重复探索、不领收藏、不接触古地府支线。
- 可选内容计数：sideQuestsAccepted=0、relics=0、collectionAchievements=0、hiddenNodesCompleted=0、repeatableNodesCompleted=0；`flag_v12_netherworld_clue_found` 1 条为历史旧主线节点固有线索旗标（非古地府支线入口，不构成前置）。
- 权限演进：初始 P0 → 魂河完成 **P1** → 葬坑完成 **P1** → 四极完成 **P2**（按 `syncVolume12Progress` 实际推进；实测阶段权限序列 `soul:P1 / tomb:P1 / four:P2`）；不直接授予 P10/祭道，`p3Unlocked=false`。
- 三通道旗标 3/3，Boss 击败凭证 3/3，实际通过正式旅行处理器 `handleTravelMap` 进入 `xii_m10_grey_fog_border`（`currentMapId` 实测等于 XII-10）。

---

## 16. 实际进入及返回 XII-10

- 进入：上述最小路线实际进入 XII-10 成功（`canTravel=true` 且真实切换地图成功）。
- 门禁矩阵 8 组合：`(0,0,0)`、`(1,0,0)`、`(0,1,0)`、`(0,0,1)`、`(1,1,0)`、`(1,0,1)`、`(0,1,1)` 均 `m10Unlocked=false / canTravel=false / actualTravel=false`；仅 `(1,1,1)` 为 true/true/true。
- 非法路径探针（`illegalPathProbes`）：
  - 单旗标伪造（仅魂河）：m10 不解锁，BLOCKED，有效校验权限 P1；
  - 三旗标全移除：BLOCKED（P0）；
  - 三通道旗标保留但移除 3 个 Boss 击败旗标与 `defeatedBosses` 记录：`unlockedMaps` 布尔会因旗标而置位，但 `canTravel=false`（有效验证权限 P0）、实际旅行 **BLOCKED**；
  - 9 件遗物但零通道旗标：BLOCKED（遗物不能替代通道）；
  - 古地府完成旗标但零主通道旗标：BLOCKED；
  - 保留通道旗标/Boss 记录而仅把主线任务状态改回 active：旅行允许（权威证据为通道旗标+Boss 记录；仅作为观察记录，见 ISSUE-08，非正常流程绕过）。
- 返回能力：进入 XII-10 后可合法返回 XII-01/04/07，再返回 XII-10 均成功；P2 未回退，XII-10 未重锁。返回后补做四极独立支线（m07）成功领取遗物（+1）、补做隐藏节点成功、补做重复探索成功并写入独立冷却；权限仍 P2，可再次回到 XII-10。

---

## 17. 旧档补探（FINAL-08 第一阶段）

使用四类真实版本导出（`legacy-save-final-matrix.json`）：

- **CONTENT-02 前（66a4530，IMPL-0 完成点）**：`K0_pre_content02.txt` 在该工作树内由该版本 `exportEncryptedSave` 实际导出（WDCS1）；导入稳定：未进入第十二卷、无 XII 地图/权限/遗物，roundtrip 稳定，无后期内容自动伪造。
- **IMPL-A（401f924）**真实导出 K1–K8：从未进入→三通道/古地府历史档；全部导入 OK、无后期四极遗物/成就/四阶机关自动伪造、roundtrip 稳定。
- **IMPL-B/VERIFY-01（56712f4）**真实导出 K1–K9：K4 含魂河+葬坑 6 遗物与 2 收藏；K5 三通道完成；K6 核心 P7；K7 真结局；K8 坏结局；K9 古地府历史记录。全部稳定，无 C07–C09/四极成就/四极机关自动伪造。
- **IMPL-C 当前完整档**：由现版本生产流程生成并导出/导入，9 遗物、4 收藏、称号访问器、四阶机关、独立冷却均保持。

全部 18 份历史档（1 + 8 + 9）均通过：任务状态不回滚、地图不回锁、道痕不重复、研究不污染、Boss 凭证不丢失、不伪造新内容。

---

## 18. 真结局完整收藏补齐（`collection-backfill-runtime.json`）

对象：真实历史真结局存档 `B_K7`（56712f4 导出，`endingReached=shatter_origin`、`endingLocked=true`、P10、三通道已完成、0 遗物）。

生产流程实测：

1. `checkGlobalSaveWriteAccess=true`（允许真结局后补探）；
2. 返回三条通道地图并接取/完成 9 条独立支线（含 m02/m03 等的触发节点前置），逐条 `claimQuestReward` 成功，共取得 9 件遗物（XII-C01…C09）；
3. 自动触发 3 个区域成就 + 总和 9 遗物触发 `ach_v12_three_channels_origin`（铜钱 30,000,000 + L1×10 + 净世莲心露×2）；
4. `getV12CollectionTitle` 返回 `三道溯源者`；
5. 补探前后 `computeDerivedStats`（ATK/DEF/MaxHP/暴击/减伤）逐字段完全相同（零属性称号/遗物无隐藏数值）；
6. 原真结局状态 `endingReached/endingLocked/endingChosenAt` 完全不变；
7. 保存导出→重新导入后再次 `syncV12CollectionAchievements` 返回空、9 条支线二次领奖全部 false，铜钱/遗物/成就/旗标零增量。

---

## 19. 坏结局只读

对象：真实历史坏结局档 `B_K8`（`corruption_ending`）。逐项生产 API 检查全部符合预期：

- `checkGlobalSaveWriteAccess=false`；
- `acceptQuest` false；`claimQuestReward` false；
- `startTimedExploration` false；`investigateExplorationNode` false；`submitPuzzleAttempt` false；
- `syncV12CollectionAchievements` 返回 `[]`；`calculateAndApplyOfflineProgress` 返回 null；
- 导出再导入后重算访问仍为 false；
- 铜钱/背包/旗标数量/遗物/道痕/研究 JSON 与完整快照前后完全不变（`allIllegalWritesBlocked=true`）。

---

## 20. 六槽位隔离

使用生产六槽位 API（localStorage 内存 mock，不落盘仓库），写入 6 个不同来源/进度并在逆序+穿插顺序（`5,4,3,2,1,0,5,0`）读回：

| 槽位 | 来源 | 遗物 | 成就数 | 结局 | 权限 | 关键内容 | saveId 匹配 | 状态匹配 |
|---|---|---:|---:|---|---|---|---|---|
| slot_1 | PRE_K0（未入卷） | 0 | 0 | 无 | 无 | 无 XII 进度 | 是 | 是 |
| slot_2 | A_K4（IMPL-A 阶段） | 0 | 0 | 无 | P2 | 旧三通道档案 | 是 | 是 |
| slot_3 | B_K4（IMPL-B 阶段） | 6 | 2 | 无 | P1 | 魂河+葬坑遗物 | 是 | 是 |
| slot_4 | B_K7（真实真结局） | 0 | 0 | shatter_origin | P10 | 真结局只读边界 | 是 | 是 |
| slot_5 | B_K8（真实坏结局） | 0 | 0 | corruption_ending | P7 | 坏结局只读 | 是 | 是 |
| slot_6 | FINAL 满收藏补探（真结局后补齐） | 9 | 4 | shatter_origin | P10 | 9 遗物/4 成就/三道溯源者/四阶机关/重复冷却 | 是 | 是 |

无串档；八次读取结果均与写入期望一致；独立冷却、机关进度、道痕、研究、权限、结局互不污染。未提交任何真实/临时存档文件入仓库。

---

## 21. 浏览器实际交互（FINAL-06）

**状态：`BLOCKED_BY_BROWSER_ENVIRONMENT`**。环境核查：Chrome/Edge/Firefox 常见安装路径均不存在、注册表 App Paths 无记录、PATH 无浏览器命令；`node_modules` 无 playwright/puppeteer/selenium/electron；本 CLI 会话无内置浏览器/桌面自动化工具；按约束不得擅自安装浏览器或改动依赖/锁文件。

- 14 项 UI01–UI14 全部 `NOT RUN / BLOCKED_BY_BROWSER_ENVIRONMENT`，无截图、无点击结果，不伪造（`browser-ui-matrix.json`）。
- 已尽范围提供 **SSR 辅助证据**（不替代浏览器验收）：
  - `ExplorationView` SSR：魂河/葬坑/四极地图面板均出现对应“XX支线”“遗物”文本；四极坐标阵地图显示“四极坐标阵”标题；三张地图 SSR 无异常；
  - `CombatView` SSR：魂河（“魂河侵袭/输出受压制/阶段”）、葬坑（“帝尸回生/复苏次数/阶段”）、四极（“四极镇压/法则压制生效/阶段”）HUD 全部渲染；
  - **称号检查（SSR + 静态）**：在 9 遗物/4 成就状态下 `getV12CollectionTitle` 返回“三道溯源者”，但 `ExplorationView` SSR HTML **不包含**该称号，`TITLE_CATALOG['三道溯源者']` 不存在，`combatBuild.unlockedTitles` 未包含；全仓库无组件引用 `getV12CollectionTitle` → 确认为真实缺口（见 §25 FINAL-ISSUE-01，P1）。

---

## 22. 全部测试统计（`test-matrix.json`）

| 命令 | 结果 |
|---|---|
| IMPL-0 全部公共引擎专项（combat 4 / growth 1 / matrix 2 / play 6，共 4 文件） | **13/13**，0 失败 0 跳过 0 取消 |
| IMPL-A 专项（`impl_a.test.ts`） | **2/2** |
| IMPL-B 专项（`impl_b.test.ts`） | **9/9** |
| VERIFY-01 专项（`impl_b_verify.test.ts`） | **6/6** |
| IMPL-C 专项（`impl_c.test.ts`） | **4/4** |
| **FINAL 新增专项**（`final.test.ts`） | **3/3** |
| **XII 全部专项** `stage_xii_*.test.ts` | **47 文件 / 371 测试 / 371 通过 / 0 失败 / 0 跳过 / 0 取消**（父版同命令：46 文件 / 368 / 368 通过） |
| XI-17 全部专项 `stage_xi17*.test.ts` | 111 测试 / **110 通过 / 1 失败**（`not ok 5: V11 Explore Stat Reward Scope...`，与父版同名同错） |
| 存档安全 + 六槽位 `npm run test:save-safety` | **17/17** |
| 零古地府完整路线 `stage_xii_content_01_impl.test.ts` | **9/9** |
| 全节点遍历 `--test-name-pattern "Stage 15 Test 193" engine.test.ts` | **1/1** |
| 配置审计 `node --import tsx tools/audit-xii-channels.mjs` | **exit 0**：IMPL-0A/IMPL-B/IMPL-C PASS，全 58 项 165,500,000 不变，魂河零回归 |
| TypeScript `npm run lint`（tsc --noEmit） | **exit 0** |
| 生产构建 `npm run build` | **exit 0**（Vite 8.4.3，约 1.9s） |
| 全量 `npm test`（最终版主运行 #3） | **377/405 通过，28 失败，0 跳过，0 取消**（父版同环境：377/405，28 失败） |
| `git diff --check HEAD` | **exit 0** |

统计口径说明：`node --test` 的 `# tests` 为顶层测试数；本会话未使用重叠专项累加冒充总数。`npm test` 的显式文件清单**不含**任何 `src/game/stage_xii_*.test.ts`，因此 405 全量不含 XII 专项（371 项单独以 glob 执行并单独报告）。父版实测 XII 368 → 最终 371，差值为新增 `stage_xii_content_02_final.test.ts`（+3），同命令同 glob 测得。所有命令实际文件清单见 `test-matrix.json`。

---

## 23. 历史及新增失败对比（`test-failure-sets.json`）

- 父版（`R:/wdcs/xii-impl-c`，HEAD 7708218）`npm test`：405 tests，377 pass，28 fail，0 skipped，0 cancelled。
- 最终版（`R:/wdcs/xii-final`）主运行 #3：405 tests，377 pass，28 fail，0 skipped，0 cancelled。
- **共同失败 28 项（28/28 完全一致名称）**：27 项历史功能失败（Ascension Gear Chain 4、B32-PARITY-01、B35-PHASE5/6、B35-R1-03、B35-R1.1-01、B35-R1.1-02、B35-R2-04、R1-LEDGER-01&02、R4-GATE-06、Stage 18.1 Test 7、18.2 Tests 9/10/11、18.3-A P1 Test 4、18.3-B-1 系列 Tests 3/4/5/6/7、18.3-B-1-V2 Tasks C/D/F&G/H&I、V2.1 Matrix；完整名称与错误见 JSON）+ 1 项 **B34-PERF** 全量并发墙钟失败。
- 仅父版失败：0；仅最终版失败：0。
- 首条错误文本变化：仅 `B34-PERF` 一处（父版“PERF-3PETS-CATCHUP-50X exceeded 250ms: 434.35ms” vs 最终版“exceeded 250ms: 316.12ms”），属同一定时断言的不同实测毫秒值；其余 27 项首条错误文本逐项相同。
- 非稳定运行记录（不掩盖）：
  - 最终版 `npm test` 运行 #1：376/405（29 失败），多出 `B35-R1.1-02`（`0 !== 443`），因同一次全量运行中早先前序历史用例在 Windows 重写了 `STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv` 为 CRLF；从 HEAD 还原本文件后运行 #2/#3 清除该项。属既有测试环境对换行的脆性（P2 ISSUE-06）。
  - 最终版 `npm test` 运行 #2：376/405（29 失败），多出 `B33-PERF`（`Added Model B per-tick overhead too large: 0.1501ms`，阈值 0.05ms）；后续单独 5/5 通过，运行 #3 全量通过该测试。属既有墙钟抖动（P2 ISSUE-05）。
- XI-17 专项：最终版 110/111，唯一失败 `V11 Explore Stat Reward Scope...` 与父版相同；父版在同会话重跑中出现过额外的 `Stage XI-17-P2-E ... 1 subtest failed` 瞬时子测试失败（重跑最终版 110/111 未复现），业务源码两侧完全相同，归为既有稳定性观察。
- 结论：**无新增稳定功能回归**。

---

## 24. B34 性能观察（`performance-results.json`）

阈值保持 250ms，未改断言、未删测试、未跳过。

| 指标 | 父版（7708218） | 最终版 |
|---|---|---|
| 单独 B34-PERF 三宠追赶 50×（3 轮原始 ms） | 138.7195 / 166.4229 / 219.1947 | 165.5221 / 166.5329 / 165.2424 |
| 中位数 | 166.4229ms（<250） | 165.5221ms（<250） |
| 全量 `npm test` 内同基准 | 434.3524ms（失败，已知波动） | 316.12ms（失败，同项） |

- 结论：单独运行两版均稳定低于阈值且中位数接近（~166ms）；全量并发下两版均超出阈值，属已登记 B34 波动；业务源码与父版完全一致，无本阶段引入的稳定退化，不启动性能重构。
- B33-PERF（阈值 0.05ms）边界抖动：父版 8/8 单跑通过；最终版单跑见 2 次失败（0.0884ms、0.0523ms）与后续 5/5 通过，全量运行 #2 失败 0.1501ms、#1/#3 通过；认定为墙钟边界波动，非稳定回归，继续观察。

---

## 25. P0/P1/P2 缺陷清单（`final-issue-register.json`）

**P0：0 项。未发现权限绕过、真实循环依赖、奖励复制、存档损坏/串档、阶段机制绕过、坏结局写入失效或主线不可推进。**

| ID | 级别 | 摘要 | 影响 | 建议 | 阻断 |
|---|---|---|---|---|---|
| FINAL-ISSUE-01 | P1 | 【三道溯源者】仅由 `getV12CollectionTitle` 派生返回，未加入称号图鉴/解锁列表，无 UI 组件消费；玩家看不到/不能佩戴该零属性纪念称号 | 冻结收藏奖励的称号呈现不完整；不影响战斗/属性/存档/铜钱道具奖励 | 授权最小修复：向 `TITLE_CATALOG` 增加零属性称号并在总收藏发奖时写入 `combatBuild.unlockedTitles`，或由收藏/角色界面渲染该派生称号，并补 SSR/UI 断言 | 否（但为 P1） |
| FINAL-ISSUE-02 | P1 | IMPL-B/C 样本神通 `grantTalentFromDrop` 绕过 `canUnlockTalent` 门控（XI-17 夹具 10 项全不可解锁）；G3 直接注入 12 称号 | 30 种子 G1 数据含披露测试输入但取证不严；已给出门控干净样本 G2 仍合法通关（8.8s） | 后续授权阶段：用门控干净 G2 重跑正式 30 种子；样本取得一律走 `canUnlockTalent/unlockTalent`；保留原结果并标注测试输入性质 | 否（无循环依赖） |
| FINAL-ISSUE-03 | P2 | 浏览器交互验收环境不可用（无浏览器二进制/自动化库） | 14 项 UI 实际交互未执行；SSR 辅助已补 | 转交具备真实浏览器能力的 Agent 执行 `browser-ui-matrix.json` 清单 | 否 |
| FINAL-ISSUE-04 | P2 | 27 项历史功能失败 + B34 全量并发墙钟失败 | 既有历史欠账 | 单独授权批次处理，本阶段未改 | 否 |
| FINAL-ISSUE-05 | P2 | B33-PERF 边界墙钟抖动 | 偶发单测失败 | 保持原阈值继续观察，不重构 | 否 |
| FINAL-ISSUE-06 | P2 | Windows 下历史 CSV 换行导致 `B35-R1.1-02` 在同一次全量运行中偶发失败（前序用例重写为 CRLF） | 本地重复运行时偶发额外失败 | 另立测试基础设施任务规范化 CSV 写入/读取换行，本阶段未改既有测试 | 否 |
| FINAL-ISSUE-07 | P2 | 旧渠道节点保留历史无节点级任务门（功能等价：地图解锁 + 任务目标追认 + 权限/领奖拒绝均已验证） | 形式与 FINAL 文字存在表述差异 | 不建议为形式回锁历史档；除非 GPT 要求冻结期正式化 | 否 |
| FINAL-ISSUE-08 | P2 | XII-10 地图解锁布尔仅看 3 通道完成旗标；缺失 Boss 凭证时虽 `unlockedMaps` 置位但 `checkV12OperationAuthority` 有效权限降为 P0 并拒绝实际旅行；保留权威旗标+Boss 记录而主线任务状态回退时允许旅行 | 观察项，无正常流程权限绕过 | 可选加固：将 Boss 击败证据并入地图解锁判定 | 否 |

---

## 26. CONTENT-02 最终冻结建议

1. 三通道内容、数值、权限、Schema 9、WDCS1、六槽位、前十一卷成长规则、真结局条件与古地府定位均可按当前 `7708218` / `test/xii-content-02-impl-c` **冻结**；本 FINAL 阶段未发现需回滚或重设计的内容项。
2. 冻结前建议 GPT 对两项 P1 给出裁决：
   - 是否为【三道溯源者】补最小称号系统/UI 接入（FINAL-ISSUE-01），并更新验收口径“称号已正式取得并可显示/佩戴（零属性）”；
   - 是否接受“来源前十一卷可达、门控干净 G2 可合法通关”作为合法成长结论，并以校正 G2 重跑 30 种子替换当前含绕过门控输入的 G1 30 种子（FINAL-ISSUE-02）。
3. 浏览器交互（14 项）与 SSR 的边界已明确；建议在 CONTENT-02 冻结前或 CONTENT-03 并行期间由具浏览器能力 Agent 补齐，不再阻断三通道生产内容本身。
4. 历史 27 功能失败、B34/B33 性能波动与 Windows CSV 换行脆性均转记长期观察清单，不纳入 CONTENT-03 的回归门槛增量。

---

## 27. CONTENT-03 启动前置建议

1. 以 `test/xii-content-02-final` 或经 GPT 合并后的冻结提交作为 CONTENT-03 基线；保持“三通道完成 → XII-10”门禁、旧档补探、六槽位与只读坏结局规则不变。
2. CONTENT-03 涉及高原外围（XII-10+）前，确认外围地图仅依赖三通道完成旗标与既有蓝图，避免引入任何对三通道支线/收藏/隐藏/重复的强制依赖。
3. 新内容沿用公共探索/机关/Boss/收藏/冷却引擎与“奖励一次性 + 幂等 + 逐来源对账”测试方法；新 Boss 机制必须使用正式生产入口连续 tick 证据（参考本阶段 `tools/final-verify-bosses.mjs`），不得仅用阶段引擎直接调用替代。
4. 扩充内容时同步扩展 `tools/audit-xii-channels.mjs` 的冻结总额与来源清单（当前 58 项基线不得回退）。
5. 如在本阶段修复 FINAL-ISSUE-01/02，应在 CONTENT-03 开始前完成并重新执行受影响测试（称号/UI、30 种子），避免与外围内容混合提交。

---

## 28. Git 交付及停机确认

- 分支：`test/xii-content-02-final`
- 固定父提交 / Tree：`77082180741ac27bc61e06f868d0370d0034847a` / `8053d9afa7432455b0841175ca7631b397e03fd6`
- 已测试验证资产提交（与业务源码同源）：`116550a547698710fc038d46285d09ce09b9e338` / Tree `b0d3ff312144350d4d220ce6ea6d47fe5715d550`
- 业务源码改动：**0 文件**（`git diff 7708218..116550a -- src/game/systems src/game/data src/components src/App.tsx package.json` 为空）
- 提交链：`7708218`（父）→ `116550a`（test/tools/17 数据文件）→ 本报告提交（最终 HEAD，SHA 见远端分支与最终交付回执）
- 变更规模（验证资产提交）：26 个新文件，+113,396 行（其中主要体积为 `three-boss-runtime-events.json` 逐帧事件与 58 行对账/溯源数据；无业务代码改动）
- 机器可读结果目录 `docs/reports/Stage-XII-CONTENT-02-FINAL-data/`（17 份）：`offline-authority-reconciliation.json`、`historical-test-integrity.json`、`legal-growth-provenance.json`、`legal-growth-dependency-graph.json`、`corrected-growth-samples.csv`、`reward-source-reconciliation-58.csv`、`reward-source-reconciliation-58.json`、`reward-runtime-idempotency.json`、`three-boss-runtime-events.json`、`browser-ui-matrix.json`、`three-channel-final-route-matrix.json`、`legacy-save-final-matrix.json`、`collection-backfill-runtime.json`、`test-matrix.json`、`test-failure-sets.json`、`performance-results.json`、`final-issue-register.json`
- 远端：`origin/test/xii-content-02-final`（本地 HEAD/Tree 与远端一致，工作区干净；`main` 保持 `c795116671eca35e4986c8c38813f89dac7d8079`；未合并 main、未创建 PR、未强推）。
- 停机确认：**已停止全部工作**。未启动修复批次、未启动 CONTENT-03、未开发高原外围、未合并 main。等待 GPT 最终验收与后续指令。
