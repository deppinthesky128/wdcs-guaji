# Stage XII-CONTENT-05-FROZEN-CONFIG-01 — 《十祖寂灭·原初终祭》正式配置冻结报告

- 签发：GPT 总策划
- 执行：DeepSeek V4（WorkBuddy）
- 任务性质：正式设计配置生成、候选数值修正、生产ID核对、只读工程验证
- 固定生产基线：`audit/xii-content-04-final` @ `8c6f3dbfb2fce7630e9c4d106bd7858893512bbb`（Tree `51745dab7679e53eb378de5859c368b8aab82d5d`）
- 审计分支基线：`audit/xii-content-05-baseline-01` @ `1682a568270eabd68918074196b265d4ddc2528a`（Tree `2d50cd1c7c1aa2795b10d7ad3b2d347aba38f063`）
- 冻结分支：`test/xii-content-05-frozen-config-01`（独立 worktree `R:/wdcs/xii-content-05-frozen-config-01`，以审计 HEAD 为直接父提交）
- 候选归档：`docs/design/volume12/content05/candidate/`（18 文件，原样保留）
- 正式配置：`docs/design/volume12/content05/frozen/`（28 份正式配置 + `runtime-verification-report.json`）
- 生成/校验脚本：`tools/xii-content05-frozen/{data_nodes,data_puzzles,build_configs,validate_configs,verify_runtime}.mjs`
- 日期：2026-12-18

---

## 一、最终裁决

**配置冻结完成（CONFIG_FROZEN_WITH_ANCHORS）**：40 项自检 **38 PASS / 0 FAIL / 2 DEFERRED_TO_IMPL**；全部正式配置文件可解析、无 NaN/Infinity、无超安全整数计数；业务源码、测试、package、前序冻结配置、历史报告零改动；未启动 IMPL。

需要 GPT 明确裁决的正式锚点（不阻断配置冻结，但阻断 IMPL 具体实现口径）：

1. **P0（既有生产漏洞，配置已给修复方案，源码留待 IMPL-A）**：`seal_darkness` 生产路径仍可直接结算。正式配置已新增「六先贤·诸世镇封」`op_v12_c05_world_seal`（SEAL_R1–R6）；IMPL-A 必须以后端 Fail-Closed 落地，UI 隐藏不算修复。**修复前不得启用 CONTENT-05 新属性奖励**。
2. **P1 装备强化可达性缺口（新发现，实测）**：12 位 Boss 候选三围按「装备强化 +10~+20」面板校准，但当前生产**没有任何提升 `enhanceLevel` 的功能入口与资源成本**（`inventorySystem` 新建装备恒为 0；强化等级只被 `statsSystem.ts:474` / `v12ScalingMath.ts:251` 读取）。本轮实跑 `computeDerivedStats` 实测：同一 G6 配置下，`enhanceLevel=20 → 0` 使 ATK/DEF/MaxHP 同时损失 **73.92%**（保留 26.08%）。即当前生产合法面板仅为校准面板的 0.26×，若 IMPL-B 不补齐强化入口及成本，需按合法面板重校准 12 位 Boss（本阶段未擅自改动 GPT 批准数值）。
3. **P1 阶段激活**：IMPL-A~D 期间新增属性奖励在 IMPL-E 账本上线前只能以「待领取权益（pendingC05AttrEntitlements）」挂账，禁止以铜钱/旧字段代发，不得丢失或重复（`implementation-test-matrix.json` 已冻结激活策略）。
4. **P1 候选战斗模拟**：108 基础场景（108/108 WIN）与 16 极端场景（WIN 13 / LOSS 1 / TIMEOUT 1 / BLOCKED 1）全为 `CANDIDATE_FORMULA_ESTIMATE`，12 套专属机制与 12 位 Boss 新数值均未在生产实现，未做生产引擎实跑；`IMPL-B/D` 必须实测（含首次挑战护法恢复来源证明：候选 200.11% 累计承伤 / 159.36% 恢复需求）。
5. **P2/P3 锚点**：候选文本与 JSON 的 4 处数字不一致已统一或披露（见 §五）；十祖重复理论值 345/230（候选报告写 336/224）；L2 新增一次性 3 与静态缺口 168；真结局后成长衔接目标；旧档兼容四态；`ach_v12_true_ending_shatter_origin` 奖励漏发属 CONTENT-06。

---

## 二、Git 基线及分支

| 项 | 值 |
| --- | --- |
| 固定生产父提交 | `8c6f3dbfb2fce7630e9c4d106bd7858893512bbb` |
| 固定生产父 Tree | `51745dab7679e53eb378de5859c368b8aab82d5d` |
| 审计基线 HEAD | `1682a568270eabd68918074196b265d4ddc2528a`（Tree `2d50cd1c7c1aa2795b10d7ad3b2d347aba38f063`） |
| 新建分支 | `test/xii-content-05-frozen-config-01`（父提交 = 审计 HEAD） |
| main 基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（未修改，未合并） |
| 远端重名分支 | 不存在（`ls-remote` 为 0 条） |
| 核验 | `git merge-base HEAD main` = `c795116…`；审计 HEAD 是固定生产基线后代 |

最终 HEAD/Tree/新增文件数见报告末节与交付汇报；提交信息：`docs(v12): freeze content05 terminal gameplay and primordial attribute economy`。

---

## 三、Gemini 候选文件核验

- 归档 18 文件（17 JSON + 1 MD 报告），与源目录逐字节 SHA-256 一致（自检 #36 PASS）。
- 关键候选统计：`exploration-reward` 66 节点（3 legacy + 63 new），`side-quest-reward` 10 支线 + 10 遗物，`combat-preparation` 10 机关 41 阶段（汇总 246 点），`attribute-reward-ledger` 126 行（106 一次性 + 20 重复，2585 点），`boss-balance` 12 Boss，`ancestor-mechanics` 10 套，`altar-protector-mechanics` 1 套，`altar-source` 4 节点 6.6e30，`plateau-consciousness` 4 阶段 3.6e31，`combat-simulation-matrix` 108+16，`long-term-growth-simulation` 49 行。
- 缺失项（候选自述）：未读取审计 15 份 baseline JSON、强化逐级成本为空、全部战斗为 FORMULA_ESTIMATE。

---

## 四、GPT 裁决落实情况

| 裁决 | 落实 |
| --- | --- |
| 铜钱收益替换为本源属性点（允许永久属性） | 157 行账本：全部 CONTENT-05 一次性/重复铜钱来源改为 `c05_source_attr_point`；旧铜钱仅引用不兑换 |
| 单位值 1.6e24 / 5.2e24 / 5.2e25 | 冻结于 `primordial-attribute-config.json`；运行验证加法通道精确传输（相对误差 ≤1.3e-13） |
| 不冻结 2585，重校准一次性预算（20–40% G6 有效成长） | 重设计为 **34,730 点**（G6 均衡 +20.81%，全攻击 +21.39%/全防 +20.52%/全血 +20.33%）；分阶段 414 / 7,674 / 13,642 / 13,000 |
| 12 Boss 数值以候选为起点 | 全部按 GPT D01 数值冻结，旧值→新值逐位记录；未擅自更改（强化缺口单列为锚点） |
| 保留夔荒 4% 单击上限、不扩散 | `monster-config` 仅夔荒带 `hardMaxHitPct:0.04`；机制配置严格限 ID |
| 四柱 1.6/1.7/1.7/1.6e30、总 6.6e30、自由序、已毁不复活 | `altar-source-config` 完整冻结，窗口常量零改动 |
| 窗口常量保持 | 20/35/6/55/18×2/冷却 12/下限 5/0.001/1.18/0.08→0.06/0.85 等全一致（自检 #18 PASS） |
| G01 新增「六先贤·诸世镇封」 | `ending-authority-config.json` SEAL_R1–R6；不强制 P10/祭道深耕/三研究 100%/四柱全毁/高原意识；不发永久寂灭奖励、不解锁铜棺 |
| G02 C01–C11 保持、永久寂灭属性与真结局同事务 | 11 项原样；`tx_v12_c05_true_ending` 原子事务，13,000 点与 `permanentlyTerminated` 同步、幂等、失败回滚 |
| 历史存档兼容 | 四态与六条规则冻结；3 既有节点/3 既有主线旧档不补发 |
| L2 保留 199 与 3 候选新增 | 199=177+22；一次性 28+3=31；静态缺口 168；不新增第四采样站 |
| 真结局后经济 | 交接配置：现有渠道上限 ≈118.4 点/h，真结局前单槽最优 ≈332.2 点/h（缺口 2.81×）；CONTENT-06 目标 ≥230（建议 332），不新增地图/怪物 |
| 机关题库完整化 | 41/41 完整题干/4 选项/唯一答案/线索/正误反馈；正确项分布 B17/C13/A9/D2；奖励 486 点统一账本 |

---

## 五、生产 ID 冲突及修正

`production-id-reconciliation.json`：

| 编号 | 冲突 | 处理 |
| --- | --- | --- |
| ID-01 | 候选 `altar_source_flesh/primordial/consciousness/restoration` 生产无独立 ID | 仅作配置层 `candidateId`，生产索引 0..3 保持；IMPL-D 如需节点 ID 必须注册并迁移 |
| ID-02 | 机关奖励报告 258 vs 候选 JSON 246 vs 正式 486 | 以权威账本 `puzzle_stage` 41 行为唯一来源（合计 486） |
| ID-03 | 十祖重复报告 336/224 vs 候选 JSON 345/230 | 采用 JSON 逐祖值 28/29/30/32/33/34/36/38/40/45合计 **345/轮、230 点/h 理论**，报告写 336/224 属报告错误，已披露 |
| ID-04 | 强化 +10~+20 无生产入口 | 标记 DEFERRED_TO_IMPL-B/D；实测 enh0→面板保留 26.08%（损失 73.92%） |
| ID-05 | 始祖冠甲由 `q_v12_ch7_02`/夔荒产出 | 首次挑战（q7_01/护法）不产出不依赖（自检 #30 PASS）；候选 A 类已剔除（配置层要求） |
| ID-06 | 候选 summary 称 108/108 WIN；extreme 16 实为 WIN13/LOSS1/TIMEOUT1/BLOCKED1 | 如实记录，不合并陈述 |
| ID-07 | 2585 偏低 | 重校准为 34,730 点 |

生产 ID 核验（`production-id-reconciliation.json` rows）：3 地图、3 既有节点、3 既有任务、12 Boss、1 普通怪、34 点道痕 16 行、权限 P7–P10 均与审计一致；`confirmedProductionIds` 见文件。

---

## 六、三图 66 节点完整配置

`exploration-node-config.json`（全部节点均含 nodeId、displayIndex、中文名、剧情描述、耗时、冷却、前置权限、奖励来源 ID、首赏/重复赏、完成条件、所属地图、关联机关/Boss）：

| 地图 | 总数 | 主线 | 支线 | 隐藏 | 重复 | 属性点首赏 | 道痕保留 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| XII-22 万祖祭坛外围 | 18 | 7 | 5 | 3 | 3 | 4/4/6/8（main/side/hidden/repeat） | 4 |
| XII-23 十祖寂灭殿 | 28 | 14 | 6 | 5 | 3 | 12/8/12/14 | 5 |
| XII-24 原初终极祭坛 | 20 | 9 | 5 | 4 | 2 | 20/10/16/20 | 2 |
| 合计 | **66** | **30** | **16** | **12** | **8** | 节点合计 1,248 | 11 |

- 3 个既有生产节点 ID 原样保留（`node_v12_m22_sage_assembly_altar` 4 道痕、`node_v12_m23_revival_trace_verify` 5、`node_v12_m24_coffin_ash_probe` 2；道痕合计 11 保持不变）；新增 63 节点零道痕。
- 12 隐藏节点全部写入 `hidden-event-config.json`（12 事件、142 点、3 份 L2 分布于 22-13/23-21/24-15）；8 重复节点写入 `repeatable-node-config.json`（冷却 `completedAt + cooldownSec*1000`，零道痕零 L2）。

---

## 七、41 阶段正式题库

`puzzle-question-bank.json`（10 机关 41 阶段，全部可选，`optionalOnly:true`，全部完整题干 + 4 选项 + 唯一答案 + 线索 + 正确/错误反馈 + 完成条件 + 奖励来源 ID）：

| 机关 | 名称 | 地图 | 阶段 | 合计属性点 |
| --- | --- | --- | -: | -: |
| K01 | 六先贤共鸣阵 | XII-22 | 4 | 40 |
| K02 | 黑暗祭阵逆演 | XII-22 | 4 | 48 |
| K03 | 诸世破源推演 | XII-22 | 3 | 30 |
| K04 | 十祖道统辨识 | XII-23 | 5 | 60 |
| K05 | 黑暗法则解构 | XII-23 | 5 | 60 |
| K06 | 高原复生逆演 | XII-23 | 4 | 40 |
| K07 | 始祖意识交叉验证 | XII-23 | 4 | 40 |
| K08 | 四源结构解构 | XII-24 | 4 | 56 |
| K09 | 高原修复逆演 | XII-24 | 4 | 56 |
| K10 | 原初破源推演 | XII-24 | 4 | 56 |
| 合计 | — | — | **41** | **486** |

- 正确选项分布 A=9 / B=17 / C=13 / D=2（禁用「同一位置」与「第N阶段推演」模板）。
- 每阶段奖励 10–14 点，逐阶段账本行 41 行，与 `combat-preparation-config.json` 及 `attribute-reward-ledger.json` 三方一致（自检 #33 PASS）。
- 题库所有题干/线索与冻结机制一致（例如窗口 20/35/18/12/6/55/5、十祖机制数值/上限、四柱与高原阶段数值）。

---

## 八、十二位 Boss 最终候选数值

`monster-config.json`（生产 ID 全部保留；旧值→冻结值）：

| Boss | 生产 ID | HP（旧→新） | ATK（旧→新） | DEF（旧→新） | 攻速 | 权限 | 刷新(有效) |
| --- | --- | --- | --- | --- | -: | :---: | -: |
| 祭道·安澜（护法） | `v12_boss_anlan_altar_protector` | 2.1e27→**3.6e29** | 2.85e25→**3.2e27** | 1.6e25→**1.1e28** | 1.55 | P7 | 3600s |
| 高阳 | `v12_boss_ancestor_01_gaoyang` | 5.5e28→**7.0e30** | 6.8e26→**1.55e28** | 3.8e26→**3.1e28** | 1.56 | P8 | 5400s |
| 沧渊 | `v12_boss_ancestor_02_cangyuan` | 7.2e28→**7.6e30** | 8.4e26→**1.68e28** | 4.7e26→**3.4e28** | 1.56 | P8 | 5400s |
| 墨殊 | `v12_boss_ancestor_03_moshu` | 9.2e28→**8.2e30** | 1.02e27→**1.82e28** | 5.7e26→**3.7e28** | 1.58 | P8 | 5400s |
| 祁烬 | `v12_boss_ancestor_04_qijin` | 1.15e29→**9.8e30** | 1.22e27→**2.15e28** | 6.9e26→**4.4e28** | 1.60 | P8 | 5400s |
| 桓幽 | `v12_boss_ancestor_05_huanyou` | 1.4e29→**1.05e31** | 1.45e27→**1.95e28** | 8.2e26→**4.7e28** | 1.60 | P8 | 5400s |
| 娄殇 | `v12_boss_ancestor_06_loushang` | 1.7e29→**1.12e31** | 1.7e27→**2.45e28** | 9.5e26→**5.0e28** | 1.62 | P8 | 5400s |
| 冥衍 | `v12_boss_ancestor_07_mingyan` | 2.05e29→**1.1e31** | 1.95e27→**2.58e28** | 1.1e27→**5.2e28** | 1.62 | P8 | 5400s |
| 胥厄 | `v12_boss_ancestor_08_xue` | 2.4e29→**1.55e31** | 2.22e27→**2.95e28** | 1.25e27→**6.0e28** | 1.64 | P8 | 5400s |
| 晁寂 | `v12_boss_ancestor_09_chaoji` | 2.8e29→**1.68e31** | 2.5e27→**3.15e28** | 1.4e27→**6.4e28** | 1.66 | P8 | 5400s |
| 夔荒 | `v12_boss_ancestor_10_kuihuang` | 3.2e29→**1.85e31** | 2.8e27→**3.45e28** | 1.55e27→**7.0e28** | 1.68 | P8 | 5400s |
| 高原意识 | `v12_boss_plateau_consciousness` | 3.6e29→**3.6e31** | 2.2e27→**4.4e28** | 1.8e27→**1.0e29** | 1.65 | P10 | 5400s(online-only) |

配套冻结：各 Boss 阶段阈值/无敌/护盾/回血、准备折减后的上限（`monster-config.json` + 三个机制配置）；普通怪 `v12_mob_altar_zealot_emperor` 数值保持（2.5e27/2e26/1.2e26），重复 0.6 点 = 6 单位。

---

## 九、十二套机制

- `ancestor-mechanics-config.json`：10 套（高阳血源重构、沧渊沉渊压制、墨殊道则侵染、祁烬劫火余烬、桓幽生机封禁、娄殇葬世蓄势、冥衍逆命回溯、胥厄不祥共振、晁寂虚实交替、夔荒万祖归源），均含触发、周期、上限、清空、HUD、堆叠顺序、准备削弱；沿用 C03/C04 有效攻击定义；**不修改 `bossPhaseEngine` 通用语义**；夔荒 4% 单击上限仅夔荒。
- `altar-protector-mechanics-config.json`：护法三阶段（不朽战意 12 层 +36% ATK→K02 上限 8 层；祭道黑暗印 14% 盾+6.0*(1-res) 侵蚀→K02 9%/3.5；万祖护法 +18% ATK+12% 终盾→K02 +10%/7%）。
- `plateau-consciousness-config.json`：4 阶段（万古意识凝聚/原初物质共振/诸世意识压制/高原最后意志），护盾/回血/凝缩/压制/有限反击，online-only，隔离 XII-21 回声。
- 状态：`PLANNED_FOR_IMPL_B_NOT_RUNTIME_IMPLEMENTED`（自检 #8 通过 = 配置完整；运行验证在 IMPL-B/D）。

---

## 十、合法玩家面板

权威来源：审计 `08-player-growth-panel-baseline.json`（真实 `computeDerivedStats`，6 档）：

| 档位 | 阶段 | 权限 | 道痕 | 强化 | M_panel | HP | ATK | DEF | 攻速 |
| --- | --- | :---: | -: | -: | -: | ---: | ---: | ---: | -: |
| G1 | 半步祭道五重 | P7 | 103 | +12 | 337.82 | 1.2077e29 | 3.531e27 | 1.196e28 | 3.04 |
| G2 | 半步祭道八重 | P7 | 110 | +14 | 1428 | 5.569e29 | 1.628e28 | 5.516e28 | 3.20 |
| G3 | 半步祭道九重 | P8 | 125 | +15 | 2560 | 1.040e30 | 3.041e28 | 1.030e29 | 3.20 |
| G4 | 祭道初成 | P9 | 135 | +16 | 3819 | 1.614e30 | 4.718e28 | 1.598e29 | 3.20 |
| G5 | 祭道稳固 | P10 | 150 | +20 | 4961.25 | 2.419e30 | 7.071e28 | 2.395e29 | 3.20 |
| G6 | 祭道深耕 | P10 | 150 | +20 | 6075 | 2.962e30 | 8.659e28 | 2.933e29 | 3.20 |

本轮实测（`runtime-verification-report.json`，G6 同构 state，真实 `computeDerivedStats`）：

- G6 原值复现：ATK `8.658945360170589e28` / DEF `2.9331315000106316e29` / HP `2.96156250001701e30`（与审计 G6 完全一致）。
- 同配置 `enhanceLevel=20→0`：ATK `2.258252950021467e28` / DEF `7.649606952083178e28` / HP `7.723755000133086e29`，**各项保留 26.08%（损失 73.92%）**。
- 结论：候选 A/B/C 面板 +10~+20 强化为「配置假设」而非当前生产可达面板；列为 P1 锚点（ID-04）。
- 溯源：9 件装备与词缀沿用 CONTENT-04 FINAL 同构模板；`eq_v12_t3_ancestor_crown_armor` 由 `q_v12_ch7_02` 与夔荒 35% 掉落产出，首次挑战（q7_01/护法）不使用（自检 #30）。
- 强化逐级资源成本：生产无实现 → `UNVERIFIED / DEFERRED_TO_IMPL-B`（非本阶段伪造）。

---

## 十一、真实恢复能力

- 候选首次挑战护法（无准备）记录：战斗 133.6s、累计承伤 200.11% MaxHP、最低生命 59.25%、恢复需求 159.36% MaxHP、`HIGH_RISK / WIN`。
- 本阶段**未验证**该恢复是否可由真实丹药/功法/装备/生产回复公式提供（自检 #31 `DEFERRED_TO_IMPL`）；未修改任何恢复数值；未把候选估算标为已验证。
- 必须在 IMPL-B 用生产 `simulatePeriodicEncounter`（在线）对真实物品/回复逻辑重跑并出证据。

---

## 十二、四源祭坛及窗口时间线

`altar-source-config.json` + `ending-authority-config.json` + `puzzle-question-bank.json`（K08–K10）：

| 索引 | 配置 ID（非生产 ID） | 名称 | HP | 首破属性点 | 削弱效果（对高原意识） |
| -: | --- | --- | ---: | -: | --- |
| 0 | `altar_source_flesh` | 血肉本源祭柱 | 1.6e30 | 1,600 | 阶段回血 -25%、护盾 -10% |
| 1 | `altar_source_primordial` | 原初物质祭柱 | 1.7e30 | 1,600 | DEF -15%、原初共振伤害 -15% |
| 2 | `altar_source_consciousness` | 意识锚定祭柱 | 1.7e30 | 1,600 | 压制 debuff -30%、脉冲侵蚀 -25% |
| 3 | `altar_source_restoration` | 高原修复祭柱 | 1.6e30 | 1,600 | 窗口闭合修复率 10%→5%、反击 -20% |

总 HP 6.6e30；自由顺序；已毁永不复活；单一权威状态 `v12.altarFinalBattle`。

实际时间线（冻结语义，配置级）：进入 XII-24（P9）→ 1 个主线调查节点 → 主动触发终局战（P10 + C01–C10 + 十祖全压；force 窗口 20s / sages 35s，需研究 flag 否则 0s）→ 每柱首次摧毁 +6s（每柱一次，上限 55s）→ 窗口归零：未毁柱 +10% HP、高原意识 +15% 护盾（≤35%）、`interferenceBlocked=false`、8%/6% 震荡反击、冷却 ≥5s → 先贤共鸣重开 18s×2（冷却 12s，需 6 印+三研究 flag）→ 4 柱全毁（`flag_v12_altar_origin_shattered`）→ `readyForFinalBoss` → 在线击败高原意识 → 终局结算。

- 窗口常量保持零改动；「不得简单把窗口时间相加」「2.5 次/s 非生产事实」：候选 `27.25s @2.5 次/s` 仅为估算，正式文档不据此宣称可完成性；四柱可破坏性与本体可击败性列为 IMPL-D 实测项（DEFERRED）。

---

## 十三、十祖复生

`ancestor-revival-config.json`：五态「存世 / 已压制 / 复生中 / 已重聚 / 永久寂灭」逐态映射到 `ancestorsTracker` 字段与 `bossRespawns`；有效刷新 **5400s**；单一计时器（禁止第二套）；首次压制证据与道痕 1 点永久保留、不重复；`不要求等待复生才能推进主线`。

- 首次压制：每位 **700 点**（10 位合计 7,000）。
- 再次压制：逐祖 28/29/30/32/33/34/36/38/40/45 = **345 点/轮**（理论上限 **230 点/h**；修正候选报告 336/224 的文本误差）。
- 战斗内「逆命回溯」「回响」等严格隔离：不写 `ancestorsTracker`、不重置刷新、不触发世界复生。
- 永久寂灭与 `shatter_origin` 原子事务绑定；离线/导入/退出重开不可恢复（配置冻结，运行态待 IMPL-C）。

---

## 十四、本源属性点单位值

- 中文：本源属性点 / 英文：Primordial Attribute Points / 账本类型 `c05_source_attr_point`。
- 1 点（=10 内部记账单位）可分配至一项：**攻击 +1.6e24 / 防御 +5.2e24 / 生命 +5.2e25**。
- 独立性：与普通属性点、铜钱、道痕**禁止互换**；不与 `v12ExploreStatBonuses` 历史探索属性共用账本。
- 注入：复用生产 `statsSystem.ts:1156-1174` 的 **post-M_panel 加法项**（与 `v12ExploreStatBonuses` 并列但不写回），由合法分配记录确定性计算；不修改全局公式。
- 运行验证（`runtime-verification-report.json`）：对 100/1,000/10,000/100,000/1,000,000 点均衡分配及 10,000 点四种极端分配共 9 组实测，`actualDelta` 与 `expected` 均在 float64 ULP 内一致（相对误差 ≤1.4e-13），无 NaN/Infinity；差值来自 1e28–1e30 量级浮点精度（非安全整数值，属 IEEE-754 正常行为）。
- 0.6 点 = 6 单位整数入账，不取整、不浮点累计（自检 #23）。

---

## 十五、属性点独立账本

`primordial-attribute-config.json`：

- 字段：`c05AttributeGrowth.totalEarnedUnits / unallocatedUnits / allocated.attack / allocated.defense / allocated.health`。
- 不变量：`totalEarnedUnits === unallocatedUnits + (allocated.attack + allocated.defense + allocated.health) × 10`；非负安全整数；totalEarned 只增；分配仅消耗整点（`floor(unallocatedUnits/10)`）。
- 分配操作：原子、`allocationId` 幂等、追加审计日志；禁止自动分配、本阶段不开放免费重置。
- 面板预览公式与输入校验见 `attribute-allocation-config.json`（单次 1、批量 10/100/1000、自定义、全部分配；显示未分配/累计/已分配/预览）。
- 账本一致性：157 行（137 一次性 + 20 重复），一次性合计 34,730 点 = 347,300 单位（自检 #21）。

---

## 十六、一次性属性奖励最终预算

设计口径：GPT「优先提升三条主线/十祖首压/高价值隐藏/四柱首破/高原意识/永久寂灭；普通探索与支线有实际价值但不喧宾夺主；完整终局一次性 ≈20–40% 有效面板成长（非硬阈值）」。

| 类别 | 行数 | 属性点 |
| --- | ---: | ---: |
| 主线任务（20/60/120） | 3 | 200 |
| 主线节点（4×7 + 12×14 + 20×9） | 30 | 376 |
| 支线节点（4×5 + 8×6 + 10×5） | 16 | 118 |
| 隐藏节点（6×3 + 12×5 + 16×4） | 12 | 142 |
| 重复节点首赏（8×3 + 14×3 + 20×2） | 8 | 106 |
| 机关 41 阶段 | 41 | 486 |
| 支线任务（12×3 + 24×4 + 40×3） | 10 | 252 |
| 护法安澜首杀 | 1 | 150 |
| 十祖首次压制（10×700） | 10 | 7,000 |
| 四源祭柱首破（4×1,600） | 4 | 6,400 |
| 高原意识首次合法击败 | 1 | 6,500 |
| 十祖永久寂灭（真结局事务） | 1 | 13,000 |
| **合计** | **137** | **34,730** |

分图小计：XII-22 **414**；XII-23 **7,674**；XII-24 **13,642**；真结局事务 **13,000**。

路线累计与真实面板成长（对比当前档面板，均衡 40/30/30）：

| 路线 | 点数 | 占全额 | 均衡平均成长 | 全攻（攻） | 全防（防） | 全血（血） |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 最低主线 | 33,626 | 96.82% | +20.15% | +21.39% | +20.52% | +20.33% |
| 正常探索 | 34,624 | 99.69% | +20.75% | — | — | — |
| 100% 完成 | 34,730 | 100% | **+20.81%** | +21.39% | +20.52% | +20.33% |

- 阶段里程碑（以各自对应面板）：XII-22 后 414 点 → G1 均衡 **+6.08%**（可感知）；XII-23 后累计 8,088 点 → G3 均衡 **+13.80%**（显著）；真结局前 21,730 点 → G6 均衡 **+13.02%**；真结局后 34,730 点 → G6 **+20.81%**。
- 防循环：最低主线不含永久寂灭（13,000）仍可完成首次高原意识挑战的预算口径（其累计 20,730 点，不含 13,000）；永久寂灭点仅在 shatter 事务后到账，不用于证明首杀可完成。
- 2585 未机械乘倍率：采用「按来源重定价 + 高价值终局倾斜」的逐行重设计（自检 #9/#21/#34）。

---

## 十七、重复属性收益

初始基线来自候选（未改单值，除披露差异），按真实单槽调度复算（`balance-estimation-report.json#repeatScheduling`）：

| 渠道 | 单次/单杀 | 周期/条件 | 理论上限 |
| --- | ---: | --- | ---: |
| 祭坛狂信诡帝 | 0.6 点（6 单位） | 假定 25s/杀 | 86.4 点/h |
| 护法安澜（重复） | 18 点 | 3600s 有效刷新 | 18.0 点/h |
| 十祖（再次压制，仅真结局前） | 345 点/轮（28…45） | 5400s 刷新；10 位串行 | 230.0 点/h（理论上限，非实测时薪） |
| 8 处重复探索（单槽串行） | 78 点/全环 | 全环 2,625s（290+355+345+295+345+350+290+355） | 106.97 点/h |
| 真结局前单槽最优调度（5400s 窗口） | 十祖 816s→345 + 护法 30s→18 + 探索填充 4,554s→135.32 | 见假设 | **332.21 点/h** |
| 真结局后既有渠道最优 | 护法 18 + 探索 5,370s→159.56 | 十祖永久禁入 | **118.38 点/h** |

- 调度假设（估算，非实测）：十祖 Class B TTK 合计 795.8s + 10×2s 切换 = 816s（CANDIDATE_FORMULA_ESTIMATE）；护法再战动作 30s；探索按 8 节点循环；忽略死亡重试/补药/跨图耗时与人工延迟；**互斥活动不相加**，仅取窗口内串行可执行之和。
- 关键结论：真结局前单槽最优（332.2）显著高于候选「合理混合 115」；真结局后既有上限 118.4，缺口 **2.81×**；若仅按候选 75 点基准则更低估（见 §二十四）。

---

## 十八、1 小时至 365 天成长

`long-term-growth-config.json`（36 行 = 9 时间窗 × 4 方案；基准：真结局后 75 点/h，对比 G6，不含 34,730 一次性）：

| 时间窗 | 获得点数 | 均衡平均成长 | 全攻：ATK 成长 | 均衡：ATK / DEF / HP |
| --- | ---: | ---: | ---: | --- |
| 1 小时 | 75 | +0.04% | +0.14% | +0.06% / +0.04% / +0.04% |
| 8 小时 | 600 | +0.36% | +1.11% | +0.44% / +0.32% / +0.32% |
| 24 小时（1 天） | 1,800 | +1.08% | +3.33% | +1.33% / +0.96% / +0.95% |
| 3 天 | 5,400 | +3.24% | +9.98% | +3.99% / +2.87% / +2.84% |
| 7 天 | 12,600 | +7.55% | +23.28% | +9.31% / +6.70% / +6.64% |
| 30 天 | 54,000 | +32.36% | +99.78% | +39.91% / +28.72% / +28.44% |
| 90 天 | 162,000 | **+97.08%** | **+299.34%** | +119.74% / +86.16% / +85.32% |
| 180 天 | 324,000 | +194.15% | +598.69% | +239.48% / +172.32% / +170.63% |
| 365 天 | 657,000 | +393.70% | **+1,214.00%** | +485.60% / +349.24% / +345.90% |

- 安全性：最大 657,000 点、6,570,000 单位均为安全整数；全部增量有限；不设永久上限、不做动态 Boss 缩放；不因长期成长而削弱系统（与 GPT 复审表一致）。
- 说明：以 75/h 为「保守真结局后基准」；若按调度上限 118.38/h，则 90 天全攻更高（属条件性外推，不写入冻结基准行）。

---

## 十九、极端加点

`long-term-growth-config.json` 与 `balance-estimation-report.json#pointEffectMatrix` 覆盖：均衡 40/30/30、全攻、全防、全血、均等三分（5 方案 × 100/1,000/10,000/100,000/1,000,000 点 × G1–G6 = 150 行）与 9 时间窗 × 4 方案。

- 全攻示例（对比 G6，纯挂机）：10,000 点 → ATK +7.39%；90 天（162,000 点）→ ATK +299.34%；365 天（657,000 点）→ ATK +1,214.00%。
- 全血/全防不改变攻速/暴击/命中；极端加点下其余无增长，明确为流派代价。
- 全部行 `avgPct` / `geomMeanRatio` 与三项单值同时给出；有效战力以「三项增幅几何均值」注明为参考而非生产战斗公式。
- 单点效率（G6）：全攻 1 点 = +0.0001847% ATK；均衡 1 点 = 平均 +0.000599%。

---

## 二十、铜钱替换完整账本

`attribute-reward-ledger.json`：157 行（137 once + 20 repeat）。

- 替换：`main_quest` 旧铜钱 120M/200M/500M；护法旧 180–260M（中值 220M）；十祖旧 500M–999.999M/位（账本 `oldCopper` 记中值）；高原意识旧 900M–999.999M（中值 950M）；狂信诡帝旧 50–80M。全部 `copperReplaced:true`，行内只含 `attrPoints/attrUnits`，无任何 `newCopper` 字段（自检 #22）。
- 保留：经验/修为/装备/丹药/L1/黑金/L2/道痕字段全部不变（仅记录于对应配置，不在账本改变）。
- 157 行差异说明（候选 126 → 正式 157）：
  - 10 个 puzzle 汇总行 → 41 个 `puzzle_stage` 阶段行（+31），金额从 246/258 统一为新预算 486；
  - 各行按新预算重新定价（详见 §十六）；
  - 其余结构与候选 1:1（3 主线 + 30 主线节点 + 16 支线节点 + 12 隐藏 + 8 重复首赏 + 8 重复周期 + 10 支线 + 1 怪 + 2 护法 + 20 祖 + 4 祭柱 + 1 高原 + 1 真结局 = 157 校验一致）。
- 幂等：每行 `triggerRule` 明确；一次性 sourceId 全局唯一（157/157，自检 #24）。

---

## 二十一、历史存档兼容

`attribute-reward-ledger.json#legacySaveCompatibilityPolicy` + `exploration-node-config`：

- 四态：`not_claimed` / `claimed_legacy_copper` / `claimed_new_attr` / `legal_repeat`。
- 六条：不清除历史铜钱；不兑换历史铜钱；不追溯扣除历史已发；旧版已结算一次性铜钱来源不自动补发新版属性首赏；尚未领取的合法奖励按新版属性结算；重复活动自新版生效后按新规则发放；禁止铜钱+属性双发；禁止因属性未分配而重发。
- 3 个既有节点与 3 条既有主线：旧档已领旧铜钱 → 视为 legacy 已结算，不补发属性；未领取 → 按新配置一次。旧档道痕 4/5/2 与 34 点不变。
- 与 `ending-authority-config` 一致：旧 `seal`/`shatter` 存档不追溯补发；重复结算一律拒绝。

---

## 二十二、L2 供需

`resource-economy-config.json`：

- 全卷需求 **199** = 突破 177 + 研究 22（保持）。
- 一次性：C03 16 + C04 12 = 28；CONTENT-05 新增 **3**（隐藏节点 22-13 / 23-21 / 24-15 各 1，合法、无循环、不依赖 Boss 掉落）→ 一次性 31；静态剩余缺口 **168**。
- 持续/重复（合法）：C03 三处采样站保持（不新增第四高效站）；护法安澜 3–5 份 / 3600s（P7+）；狂信诡帝 0.4 份/杀（~57.6/h @25s 估算）；高原意识 5–8 份仅终局态，**不计入首次挑战前供给**。
- 5 条路线（最低主线 / 正常探索 / 挂机成长 / 高配快推 / 真结局前全闭环）：依赖 C03 三站 + 护法 + 狂信诡帝，估算 2.0–4.0h 或 1.5–2.5 天自然挂机（CANDIDATE_FORMULA_ESTIMATE；见 `resource-economy-config.json#l2.routes` 文本）。
- 道痕：终局 34 点分解 legacy 节点 11 + 主线任务 7 + 护法首杀 6 + 十祖首压 10；新增节点/机关/支线 0；全卷 116+34=150。

---

## 二十三、双结局权限

`ending-authority-config.json`：

**暂封黑暗（seal_darkness，非不可逆）**：新操作 `op_v12_c05_world_seal`「六先贤·诸世镇封」。

- 必须（SEAL_R1–R6）：P9 实证；合法处于 XII-24（已解锁并当前所在）；护法安澜已合法击败；十祖 10/10 已实证压制；6 枚先贤印记实证；合法完成封印操作（后端原子写入 `endingReached` + `flag_v12_ending_seal_darkness`）。
- 明确不强制：P10、祭道深耕、三研究 100%、四柱全毁、高原意识击败。
- 效果：`endingLocked=false`、`copperCoffinLordPrereqUnlocked=false`、无永久寂灭、无属性/铜钱/成就/称号；允许后续单向升级 shatter。
- 禁止绕过：直接 `resolveVolume12Ending(seal_darkness)`、注入真值、仅隐藏 UI；**IMPL-A 首个工作包必须完成 Fail-Closed 源码修复；修复前不得启用新增奖励**。

**重创本源（shatter_origin，不可逆）**：C01–C11 原样 11 项，无第 12 项；`tx_v12_c05_true_ending` 原子事务：校验 → 置结局/锁定 → 十祖 permanentlyTerminated → 铜棺前置 → 发放 13,000 点（once）→ 写成就记录（奖励仍缺，CONTENT-06）；失败全量回滚；不可普通击败/离线/导入提前触发。

---

## 二十四、真结局后成长衔接

`post-ending-growth-handoff.json`：

- 原则：真结局不得成为成长惩罚；永久寂灭禁止重开十祖；最优效率原则上不低于真结局前合理混合；CONTENT-06 负责新增玩法（占位名「诸世净化·黑暗本源残余」）。
- 现有渠道（配置层）:狂信诡帝 86.4/h（存在，账本待 IMPL-E）；8 处重复探索 106.97/h（计划 IMPL-A，结算待 IMPL-E）；护法 18/h（存在，真结局后是否可继续挑战需 CONTENT-06 核验可写/只读边界）；十祖 0（禁止）。
- 单槽调度：真结局前最优 **332.21 点/h**；真结局后既有上限 **118.38 点/h**（缺口 2.81×，较候选 115 vs 75 更准确地暴露问题）。
- CONTENT-06 交接要求：目标最优 ≥ 230 点/h（下限，十祖理论基准），建议 ≥ 332；不得是始祖复活；不得破坏真结局；本阶段不新增地图/怪物；成就漏发 200M/300 点一并留 CONTENT-06。

---

## 二十五、依赖图

`progression-dependency-graph.json`：节点 116（3 地图、3 主线、66 节点、10 机关、10 支线、10 遗物、4 祭柱索引、2 Boss/组、2 结局、4 权限、十祖组、六印、普通等按类型），边含 `HARD_REQUIREMENT` 与 `OPTIONAL_PREPARATION`。

- hard 子图 Kahn：`acyclic=true`，访问 116/116；全图同样无环（自检 #35）。
- 硬路径：P7→M22→Q7_01→护法；Q7_01→M23→十祖→Q7_02；Q7_02→M24（+P9）→Q7_03→(P10、4 祭柱→高原意识)→shatter/真结局；seal_darkness：P9+M24+护法+十祖+六印；**可选节点/机关/支线/遗物全部只连到 OPTIONAL_PREPARATION，不进入任何结局硬门槛**。
- 古地府：无任何边涉 `xii_h0*`（自检 #12）；旧 3 节点/3 主线 ID 保留。

---

## 二十六、正式配置文件清单

`docs/design/volume12/content05/frozen/`（共 29 JSON）：

| # | 文件 | 说明 |
| -: | --- | --- |
| 1 | `chapter-config.json` | 3 章元数据与节点计数（18/28/20） |
| 2 | `exploration-node-config.json` | 66 节点全字段（含 3 既有 ID） |
| 3 | `main-quest-config.json` | 3 主线（含 63 目标）与奖励 |
| 4 | `side-quest-config.json` | 10 支线 + 10 遗物 |
| 5 | `puzzle-question-bank.json` | 10 机关 41 阶段完整题库（486 点） |
| 6 | `hidden-event-config.json` | 12 隐藏事件（含 3 L2） |
| 7 | `repeatable-node-config.json` | 8 重复节点 |
| 8 | `monster-config.json` | 12 Boss 最终数值 + 狂信诡帝 |
| 9 | `ancestor-mechanics-config.json` | 10 祖独立机制 |
| 10 | `altar-protector-mechanics-config.json` | 护法三阶段机制 |
| 11 | `ancestor-revival-config.json` | 十祖复生五态/刷新/奖励 |
| 12 | `altar-source-config.json` | 4 源祭柱 + 窗口常量 |
| 13 | `plateau-consciousness-config.json` | 高原意识 4 阶段与 prep |
| 14 | `combat-preparation-config.json` | 10 机关准备效果映射 |
| 15 | `research-evidence-config.json` | 终局研究证据映射（0 新研究%） |
| 16 | `ending-authority-config.json` | 暂封新权限 + 真结局事务 |
| 17 | `primordial-attribute-config.json` | 单位值、账本、注入、精度 |
| 18 | `attribute-allocation-config.json` | 分配 UI 规范与校验 |
| 19 | `attribute-reward-ledger.json` | 157 行权威账本（34,730 点） |
| 20 | `collection-config.json` | 10 遗物（零属性、无新增称号/成就） |
| 21 | `resource-economy-config.json` | 道痕 150 / L2 199 / 调度 |
| 22 | `long-term-growth-config.json` | 9 窗口 × 4 方案（36 行） |
| 23 | `post-ending-growth-handoff.json` | CONTENT-06 交接 |
| 24 | `progression-dependency-graph.json` | 116 节点依赖图 |
| 25 | `production-id-reconciliation.json` | 生产 ID 对账与冲突 |
| 26 | `implementation-test-matrix.json` | IMPL-A~FINAL 与激活策略 |
| 27 | `balance-estimation-report.json` | 预算/矩阵/调度/长期 |
| 28 | `frozen-config-validation-report.json` | 40 项自检报告 + 全部 SHA-256 |
| 附 | `runtime-verification-report.json` | 生产 `computeDerivedStats` 通道/强化实测 |

---

## 二十七、自检结果

`frozen-config-validation-report.json`：**40 项 → PASS 38 / FAIL 0 / DEFERRED_TO_IMPL 2**。

- 38 项 PASS 覆盖：节点分类守恒、ID 保留、支线/遗物、41 题库与答案唯一/分布、13 怪物 ID、12 套机制、道痕 34/150/新增 0、古地府、可选机关、无新增结局硬锁、C01–C11、seal 权限、四柱索引、窗口常量、复生五态、永久寂灭、账本守恒、无铜钱双发、整数记账、来源唯一、重复结算条件、长期有限、L2 199、无第四站、首次挑战无装备循环、终局后衔接、机关账本一致、总账一致、依赖无环、候选保持（18/18 sha256）、前序冻结保持、源码零改动、测试零改动、main 保护。
- DEFERRED_TO_IMPL 2 项：#26 属性分配不重复注入（IMPL-E 账本/API 端到端）；#31 真实恢复来源核验（IMPL-B/D 生产战斗实跑）。
- 另注：#8（12 套机制）与 #19（复生状态机）为配置层 PASS，运行接线在 IMPL-B/C 关闭。

---

## 二十八、尚未验证的运行时行为

1. 12 位 Boss 新数值 + 12 套机制 + 护法三阶段：`simulatePeriodicEncounter` 在线实跑（108+16 场景）未做，全为 `CANDIDATE_FORMULA_ESTIMATE`。
2. 首次挑战护法恢复来源（200.11%/159.36%）未被真实丹药/功法/装备验证（DEFERRED #31）。
3. 装备强化 +10~+20 不可达（P1）；强化逐级成本不存在。
4. 属性账本 `c05AttributeGrowth`、分配 API/UI、在线离线结算、旧档迁移：仅冻结配置与不变量（DEFERRED #26）。
5. `seal_darkness` 新权限后端修复：配置已冻结，源码仍为旧 P0 漏洞（IMPL-A 必须关闭）。
6. 四柱 6.6e30 在 20/35/18×2/6/55 窗口预算下的可破坏性与高原意识本体可击败性：未用生产引擎验证（候选 69 击 @2.5/s 仅公式估算）。
7. 真结局后护法/狂信/探索是否被生产只读锁定阻断：需 CONTENT-06 核验；未声称已可用。
8. 浏览器 UI 实机冒烟（未启动）。

---

## 二十九、IMPL-A 至 E 实施测试矩阵

`implementation-test-matrix.json` 已冻结 6 阶段（IMPL-A/B/C/D/E/FINAL）与激活策略「IMPL-A~D 期间新增属性奖励先挂 `pendingC05AttrEntitlements[]`（待领取），IMPL-E 账本上线后一次性补发且幂等，不得以铜钱/旧字段代发」。各阶段验收要点：

- **IMPL-A**：seal 新前置 Fail-Closed + op_v12_c05_world_seal；66 节点、主线/支线/隐藏/重复、41 阶段题库、10 遗物；新奖励阶段激活（未激活不得发、不得丢、不得重复）。
- **IMPL-B**：12 Boss 数值/阶段/12 套机制（不污染 `bossPhaseEngine`）；准备快照；**强化入口+成本或合法面板重校准**；108+16 场景实跑 + 首次护法恢复证明。
- **IMPL-C**：十祖五态接线、首压/复压结算、逆命隔离、离线/导入不可恢复永久寂灭。
- **IMPL-D**：4 祭柱/窗口时间线/高原意识 4 阶段、C01–C11、双结局事务、首战前无永久寂灭前置。
- **IMPL-E**：账本/分配/铜钱→属性替换（157 行）/在线离线/旧档四态/HUD；账本守恒、0.6 不取整、不重复注入、不双发、有限性。
- **FINAL**：最低主线/正常探索/100%/双结局/旧档/导入导出/72+ 场景/全部 DEFERRED 关闭。

---

## 三十、Git 交付

- 新增（允许）：`docs/design/volume12/content05/candidate/`（18）、`docs/design/volume12/content05/frozen/`（29）、`docs/reports/Stage-XII-CONTENT-05-FROZEN-CONFIG-01.md`（1）、`tools/xii-content05-frozen/`（5 脚本）。合计 53 新文件。
- 零改动：`src/`、既有测试、`package.json`/lock、历史报告、前序 CONTENT-03/04 冻结配置与 CONTENT-05 baseline。
- `git diff --check` 退出 0；分支 `test/xii-content-05-frozen-config-01` 以 `1682a568` 为直接父提交；main 保持 `c795116`；不创建 PR、不合并 main、不强制推送。
- 最终 HEAD / Tree / 远端一致性见交付汇报（推送后以 `git ls-remote`、本地/远端 `rev-parse`、working tree 状态实测核验）。
