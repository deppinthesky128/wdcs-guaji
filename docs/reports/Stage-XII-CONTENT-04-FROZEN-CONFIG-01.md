# Stage XII-CONTENT-04-FROZEN-CONFIG-01

## 核心五图正式配置资产生成与一致性验证报告

---

## 一、Git 固定基线与交付分支状态

| 项目 | 值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 固定父分支 | `audit/xii-content-04-baseline-01` |
| 固定父提交 | `09018224fbd7d4f066199d219cfc94a52f22ab71` |
| 固定父 Tree | `656a0da216f43cb8e430aadaf7faad9e596b6a64` |
| 本阶段正式分支 | `test/xii-content-04-frozen-config-01` |
| 保护基线 `main` / `origin/main` | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 生成器与校验器目录 | [tools/xii-cont-04-frozen/](file:///home/antigravity/deppinthesky128/wdcs-guaji/tools/xii-cont-04-frozen/) |
| 原始 Gemini 候选无改保留目录 | [docs/design/volume12/content04/candidates/design-02/](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/candidates/design-02/) |
| 正式冻结配置目录（20 份） | [docs/design/volume12/content04/frozen/](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/) |

> **严格只读约束执行声明**：本阶段仅创建候选保留文件、配置生成器、20 份正式冻结 JSON 与本交付报告；**零修改** `src/` 业务源码、`src/` 测试、`package.json`、历史报告、CONTENT-02/03 已冻结资产与 `docs/design/volume12/content04/baseline/`，**未启动 IMPL-0/A/B/C，未合并 `main`，未创建 PR，未强推**。

---

## 二、权威实施输入与优先级

1. **GPT DESIGN-02 最终裁决（`CFG-A` .. `CFG-I`）** —— 最高权威。
2. **GPT DESIGN-01 核心五图规划框架**（未被 DESIGN-02 最终裁决覆盖部分）。
3. **固定生产基线与实时导出注册**（[volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts)、[titlesData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/titlesData.ts)、[docs/design/volume12/content04/baseline/](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/)）。
4. **Gemini DESIGN-02 候选包**（全部 9 份原文件完整无修改存档于 `docs/design/volume12/content04/candidates/design-02/`）。

---

## 三、20 份正式冻结配置产物清单

由确定性生成器 [build.mjs](file:///home/antigravity/deppinthesky128/wdcs-guaji/tools/xii-cont-04-frozen/build.mjs) 自动生成并经双次运行 SHA-256 校验，输出全部位于 [docs/design/volume12/content04/frozen/](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/)：

| 序号 | 文件名 | 核心内容 | SHA-256 前16位 |
|---:|---|---|---|
| 1 | `chapter-config.json` | 核心五图（XII-17..21）正式章节标题、权限与分布 | `2d974761b6645c21` |
| 2 | `exploration-node-config.json` | 86 个探索节点（10 生产保留 + 76 新增）完整配置 | `2adbd4a81b37d249` |
| 3 | `main-quest-config.json` | 6 条既有主线、8 原目标+追加目标、4 显性权限研究节点 | `2b879c58718e0f61` |
| 4 | `chapter-challenge-config.json` | 万帝镇守使（可选）、十殿亲随、深渊投影章节挑战与镇殿仙帝参照 | `cfdcb923a9bcd3c7` |
| 5 | `side-quest-config.json` | 12 条独立支线 `q_v12_c04_side_01..12`（2+2+3+2+3） | `6d725d78f0aa7b65` |
| 6 | `puzzle-question-bank.json` | K01–K10 共 10 座机关 36 阶段完整题库、答案与筹备输出 | `be918ada7a54c59c` |
| 7 | `hidden-event-config.json` | 16 项确定性隐藏事件（`ev_v12_c04_hidden_*`） | `0d71b73bbbcdee65` |
| 8 | `repeatable-node-config.json` | 12 项重复探索节点（35–55s / 180–300s / 0 L2 复刷） | `1301005c18c50664` |
| 9 | `monster-config.json` | 14 名核心怪物（2 生产保留 + 12 新增）属性、掉落与十祖隔离 | `5359cf629de3774e` |
| 10 | `ten-palace-mechanics-config.json` | 十殿亲随全部严格按 GPT `CFG-D` 裁决冻结之机制 | `d9c3cb60aaa06a43` |
| 11 | `core-boss-mechanics-config.json` | 万帝镇守使 / 镇殿仙帝 / 深渊投影正式机制（`phases: []` 保留） | `3e5d42af2d96e06c` |
| 12 | `combat-preparation-config.json` | K03 / side_03 / K05 / K06 / K09 / K10 战前准备旗标全量注册 | `1992ef7479695ee4` |
| 13 | `research-evidence-config.json` | 三系权威研究、`ev_core_*` 零新增百分比、150 道痕、199 L2 需求 | `f828ecd8c835fc74` |
| 14 | `reward-source-ledger.json` | 92 条唯一 `settlementSourceId` 新增一次性账本与预算核验 | `289ecd6cfe02928f` |
| 15 | `collection-config.json` | 12 件遗物 `relic_xii_c04_01..12`、3 成就（80M）、2 零属性称号 | `4a524aad303b7d6c` |
| 16 | `progression-dependency-graph.json` | 139 节点 / 336 硬边 / 38 可选边 Kahn 全图拓扑图（0 环路） | `3c8cb1e2ff59a0e0` |
| 17 | `production-id-reconciliation.json` | Gemini 候选 vs GPT 裁决与生产基线冲突解决总表（REC-01..06） | `b593d4f11b7fa05e` |
| 18 | `implementation-test-matrix.json` | IMPL-A / B / C 测试矩阵覆盖 `T-C04-01..09` | `ab58bb7aacdcd704` |
| 19 | `balance-estimation-report.json` | 按 GPT 正式机理重算之 117 常规 + 5 极限公式推算明细 | `ca3501c8af73572f` |
| 20 | `frozen-config-validation-report.json` | 13 项自动化配置验证报告（`PASS`）与前 19 份文件 SHA-256 清单 | 自动随前19份同步输出 |

---

## 四、Gemini 候选与 GPT 裁决 / 生产基线冲突解决总表

对应 [production-id-reconciliation.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/production-id-reconciliation.json)：

| 编号 | 冲突主题 | Gemini DESIGN-02 候选偏差 | 真实生产 / GPT `CFG` 权威 | 正式收敛方案 |
|---|---|---|---|---|
| **REC-01** | XII-20 深剖节点拼写冲突 | `Stage-XII-CONTENT-04-DESIGN-02.md` §2 误写为 `node_v12_m20_coffin_source_dissection` | 生产正式 ID 为 `node_v12_m20_coffin_reunion_dissection` | 统一强制使用生产 ID `node_v12_m20_coffin_reunion_dissection`（25s / +15% revival / K07 宿主） |
| **REC-02** | 展示编号冲突 (`17-01/17-05`、`18-03/18-05`、`20-01/20-04`、`21-01/21-03`) | Gemini 报告与 CSV 序号互相矛盾 | `CFG-A` 钦定展示序号：`17-05` 门庭启封、`18-03` 外围封锁测绘、`21-03` 意识波谱、`20-04/20-05` 回路与深剖 | `node_v12_m17_unseal_core_gate` 映射 `17-05`（保留 2s、无前置、`1.5M` 原奖、`dao_node_m17`）；`17-01..17-04` 由 4 个新主线节点顺排；同步对齐 K01/K03/K07 线索引用 |
| **REC-03** | 12 支线命名不一致 | 候选账本与收藏 JSON 使用 `q_v12_c04_sq_01..12` | `CFG-B` 强制统一为 `q_v12_c04_side_01..12` | `side-quest-config.json` 与 `reward-source-ledger.json` 全部重写为 `q_v12_c04_side_01..12` 与 `rew_q_v12_c04_side_01..12` |
| **REC-04** | 十殿亲随与 3 大核心 Boss 机制冲突 | Gemini 提出轮灭 `30%/20%`、血源按 40 次封顶、万秽 `3.0/2.1` 限 6 次、虚无实体降 `1.12`、镇守使三重阵、镇殿仙帝虚构 `60%/30%` 双盾 | `CFG-D` 全面以 GPT 裁决为准，且生产 `palace_emperor` 为 `phases: []` | 严格落盘 GPT `CFG-D` 全套数值（轮灭 `18%→10%` 无盾、血源 `0.8%/上限20% → 0.56%/上限14%`、虚无实体不变、万秽 `1.8→0.9` 进 `applyV12Corruption`、镇守使 `3→1` 层共振无半血脉冲/召唤/回层、镇殿仙帝 `phases: []` 仅 `1.20→1.10→1.00`、深渊投影 `8/6/6` 三态互斥） |
| **REC-05** | K04 错配与 K06 宿主反向准备（核心阻断隐患） | Gemini 报告误写 K04 解前3殿；且 `K06` 宿主 `19-13` 在 CSV 中写着 `requiredBosses = v12_boss_core_palace_emperor`（必须先打死镇殿仙帝才能解开削弱镇殿仙帝的 K06） | `CFG-E` 明确指令移除 K04 职能并解决 K06 宿主反向准备，确保 K05/K06/K09/K10 于战斗前取得 | K04 不承担十殿准备；`K05` 前 2 阶段解 1–3 殿、5 阶段解 4–7 殿；`K06` 宿主 `19-13` 移除 `requiredBosses` 前置（前 2 阶段降镇殿仙帝至 `1.10x`，4 阶段归 `1.00x` 并解 8–10 殿），将击杀后见证后置于隐藏节点 `19-22` |
| **REC-06** | 12 份 L2 分布文本不一致 | Gemini §16 文字曾提及 `19-21` 与 `21-13`，与其账本 CSV (`20-13` 与 `21-15`) 冲突 | `CFG-F` 指定 `18-04` / `19-05,19-11` / `20-02,20-03,20-06,20-10,20-13` / `21-04,21-06,21-11,21-15`（8 主+2 支+2 隐） | 100% 按 `CFG-F` 锁定 12 处唯一 L2 一次性来源 |

---

## 五、五章 86 探索节点与章节总览

| 地图 ID | 编号 | 正式章节标题 | 权限 | 原节点(保留) | 新增节点 | 主/支/隐/重 | 合计 |
|---|---|---|---|---:|---:|---|---:|
| `xii_m17_ancestor_slumber_gate` | XII-17 | **叩问高原** | P4 | 1 (`17-05`, 2s) | 11 | 5 / 3 / 2 / 2 | **12** |
| `xii_m18_myriad_emperor_bastion` | XII-18 | **万帝归寂** | P5 | 2 (`18-01`, `18-03`) | 14 | 6 / 5 / 3 / 2 | **16** |
| `xii_m19_dark_stone_palaces` | XII-19 | **十殿溯源** | P5 | 2 (`19-01`, `19-12`) | 22 | 13 / 5 / 4 / 2 | **24** |
| `xii_m20_ancestor_slumber_court` | XII-20 | **古棺不灭** | P6 | 2 (`20-04`, `20-05`) | 14 | 6 / 4 / 3 / 3 | **16** |
| `xii_m21_plateau_consciousness_abyss` | XII-21 | **高原有灵** | P6/P7 | 3 (`21-03`, `21-05`, `21-07`) | 15 | 7 / 4 / 4 / 3 | **18** |
| **合计** | — | — | P4–P7 | **10** | **76** | **37 / 21 / 16 / 12** | **86** |

- **探索耗时规则（`CFG-A`）**：10 个保留生产节点完全沿用生产原时长（2s / 15s / 18s / 20s / 25s）；新增普通主线节点 `3s`、关键机关/关键研究/枢纽主线节点 `4s`；全部 21 支线节点 `4s`；全部 16 隐藏节点 `3s`；12 重复节点 `35–55s`（冷却 `180–300s`）。

---

## 六、主线任务、显性权能节点与章节挑战

1. **6 条既有主线任务（保留 8 原目标与全部原奖励，旧档零回锁）**：
   - `q_v12_ch5_04_slumber_gate`（原目标 1 + 追加门庭探索 4）
   - `q_v12_ch6_01_bastion`（原目标 2 + 追加万帝城探索 5，显性追踪 `node_v12_m18_perimeter_seal_telemetry`）
   - `q_v12_ch6_02_stone_palaces`（原目标 2 含击杀镇殿仙帝 + 追加探索 2，显性追踪 `node_v12_m19_palace_anomaly_array`）
   - `q_v12_ch6_03_slumber_court`（原目标 1 + 追加古棺四层探索 5，显性追踪 `node_v12_m20_coffin_reunion_dissection`）
   - `q_v12_ch6_04_consciousness_abyss`（原目标 1 + 追加深渊探索 5，显性追踪 `node_v12_m21_deep_vein_cross_verify`）
   - `q_v12_ch6_05_severed_vein_survey`（原目标 1 保持不变，不阻塞 `XII-22` 入口）
2. **章节挑战配置（[chapter-challenge-config.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/chapter-challenge-config.json)）**：
   - `v12_boss_core_city_warden` → 可选挑战（绝不阻塞 P6 / 主线）；
   - 十殿亲随 10 位 → 章节挑战目标（不取代 `palace_emperor` 主线要求，不计入十祖）；
   - `v12_boss_core_consciousness_echo` → 章节挑战目标（不阻塞 `q_v12_ch6_04` / `P7` / `XII-22`）。

---

## 七、12 条独立支线与收藏体系

- **12 条独立支线**：统一 `q_v12_c04_side_01` .. `q_v12_c04_side_12`，地图分布 `2+2+3+2+3`，覆盖全部 21 支线节点，每条奖铜钱 `6,000,000`（合计 `72,000,000`）、`L1` 合计 `37`（`S01:4 + S02..12:3×11`），并与 `relic_xii_c04_01..12` 一对一独占绑定。严禁阻塞主线/权限/终局。
- **3 项收藏成就**：`ach_v12_c04_core_explorer`（4 件，15M）、`ach_v12_c04_eternal_tracer`（8 件，25M）、`ach_v12_c04_plateau_witness`（12 件，40M），合计铜钱 `80,000,000`。
- **2 个零属性纪念称号**：`title_v12_c04_emperor_tracer`（**万帝寻踪者**：8 件遗物 + 十殿挑战完成）、`title_v12_c04_plateau_knower`（**高原知命者**：12 件遗物），均 `equippedBonuses: {}, passiveBonuses: {}`。`TITLE_CATALOG` 将自既定 38 项扩至 40 项，38 项既有称号零回归。

---

## 八、14 名核心怪物正式属性与十祖隔离

详见 [monster-config.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/monster-config.json)：

- **生产保留（2 名）**：
  - `v12_mob_core_legion_xianwang`（Lv338 / HP `2.5e26` / ATK `2.2e25` / DEF `1.3e25` / targetOrder `2` / 无 `phases`）
  - `v12_boss_core_palace_emperor`（Lv352 / HP `8.0e27` / ATK `9.5e25` / DEF `5.2e25` / respawn `3600s` / effective `5400s` / **`phases: []`** / targetOrder `8`）
- **正式新增（12 名，全部 `respawnSec: 2400`, `effectiveRespawnSec: 3600`, `bossCategory: 'xiandi'`, `v12BossCategory: null`, `countsAsTenAncestor: false`, `writesAncestorsTracker: false`）**：
  - `v12_boss_core_city_warden`（Lv347 / HP `3.2e27` / ATK `6.8e25` / DEF `2.4e25` / targetOrder `6`）
  - 十殿亲随 10 位：`v12_boss_core_attendant_{blood,wither,erosion,cycle,void,burial,soul,reversal,defilement,origin}`（Lv348–351 / HP `3.8e27..6.0e27` / ATK `7.2e25..9.2e25` / DEF `2.6e25..3.95e25` / targetOrder `6`）
  - `v12_boss_core_consciousness_echo`（Lv354 / HP `1.4e28` / ATK `1.45e26` / DEF `8.2e25` / targetOrder `7`）
- **掉落物校验**：100% 解析至生产既有 ID（`mat_v12_core_black_gold`、`mat_v12_primordial_l1_fragment`、`pill_v12_clear_origin_elixir`、`pill_v12_pure_lotus_dew`、`eq_v12_t3_void_step_greaves`），零未注册新材料。

---

## 九、十殿亲随与三大核心 Boss 最终机制总表（`CFG-D`）

| 怪物 | 机制名 | 无准备正式参数 | 战前准备后参数 | 核心边界 / 禁止事项 |
|---|---|---|---|---|
| **血源帝侍** | 血肉汲取 | 有效攻击回 `0.8%` MaxHP，单场累计上限 **`20%`** | 回 **`0.56%`**，累计上限 **`14%`**（K05≥2） | 仅有效攻击计入，绝不超 MaxHP |
| **枯寂帝侍** | 生机枯竭 | `6s` 首触，每 `12s` 玩家恢复效率 `-35%`（持续 `6s`） | 降为 **`-25%`**（K05≥2） | 6s 窗口结束恢复 |
| **蚀道帝侍** | 道则蚀压 | 有效攻击叠层，6 层触发 `5s` 玩家输出 `-25%` | 降为 **`-18%`**（K05≥2） | 压制期间停止叠层，结束清零 |
| **轮灭帝侍** | 轮灭重凝 | 有限复生 **1 次**，恢复 **`18%`** HP，重凝 `2s` | 恢复 **`10%`** HP（K05=5） | **十殿唯一复生**，不进 C03 R0–R4，**无额外护盾** |
| **虚无帝侍** | 虚实交替 | 开战入虚，每 `8s` 互斥交替；虚化减伤 `30%`、实体攻 `+20%` | 虚化减伤 **`20%`**（K05=5） | 实体 `+20%` 不变；不受受击/攻击重置计时 |
| **葬世帝侍** | 葬世重击 | 有效攻击 8 层后下击替换普攻为 **`1.6x`** 并清零 | 倍率 **`1.35x`**（K05=5） | 仅替代普攻，不插额外攻击事件 |
| **魂寂帝侍** | 神魂寂压 | `7s` 首触，每 `14s` 玩家输出 `-30%`，持续 `6s` | 持续时间缩短为 **`4s`**（K05=5） | 窗口结束清除 |
| **逆命帝侍** | 逆命回溯 | `35%` HP 阈值单次回复 **`15%`** MaxHP | 回复降至 **`8%`** MaxHP（K06=4） | 禁止致死高伤跳过阈值，不清除减益与既有状态 |
| **万秽帝侍** | 万秽侵蚀 | `5s` 首触，每 `10s` 附加 **`1.8`** 基础侵蚀 | 降为 **`0.9`** 基础侵蚀（K06=4） | 必须进入 `applyV12Corruption` 权威入口，禁止双重减免 |
| **归源帝侍** | 本源护盾 | `6s` 首检，每 `12s` 检凝 **`10%`** HP 护盾，限 2 次 | 护盾降至 **`7%`** HP（K06=4） | 已有护盾时跳过且不耗次、不覆盖 |
| **万帝镇守使** | 城心共振 | 3 层共振（ATK `+36%`，额外减伤 `24%`） | K03: `1` 层（`+12%` / `8%`）；K03+side_03: `1` 层（`+12%` / **`4%`**） | 严禁 50% 半血脉冲、召唤、层数恢复 |
| **镇殿仙帝** | 意识增幅 | K06<2: ATK `×1.20`、承伤 `×1/1.20` | K06≥2: `×1.10`；K06=4: **`×1.00`** | 严格保留生产 **`phases: []`**，严禁 60%/30% 双盾 |
| **深渊投影** | 20s 三态互斥 | 0–8s 凝聚减伤 `35%`；8–14s 压制 `-25%` + 入窗 `2.5` 侵蚀；14–20s 失稳承伤 `+20%` | K09: 凝聚 `20%`/压制 `15%`/侵蚀 `1.5`；K10: 失稳 **`+30%`** | 三态互斥；K09 与 K10 独立；绝不写 XII-24/P8 |

---

## 十、10 座机关（36 阶段）、宿主结算与非反向准备

- **总数**：K01–K10 共 10 座机关、36 阶段（`3+3+4+3+5+4+4+3+4+3`），全部题库、4 选项、唯一答案、反馈与可达证据链详见 [puzzle-question-bank.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/puzzle-question-bank.json)。
- **结算归口**：
  - `K03` (`puz_v12_c04_k03_bastion_array`) → **独立结算** `rew_c04_puz_k03`（`5,000,000` 铜钱、`8` L1、`2` 清源丹、`2` 万帝黑金）。
  - 其余 9 座机关 → 与各自宿主节点合并结算；其中宿主为历史保留节点的 `K05` (`19-12`) 与 `K07` (`20-05`) **严格保留原节点历史奖励（0 新增预算侵入）**。
- **非反向依赖证明**：5 座涉及战斗准备的机关/支线（`K03`, `side_03`, `K05`, `K06`, `K09`, `K10`）宿主前置 `requiredBosses` 均为空 `[]`，全部可在迎战目标首领前合法解开。

---

## 十一、隐藏事件（16）与重复探索节点（12）

- **16 项隐藏事件**（[hidden-event-config.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/hidden-event-config.json)）：全确定性触发（零低概率随机门控），不阻塞主线；`19-22 始祖留下的空座` 合法绑定镇殿仙帝首杀旗标 `flag_v12_ch6_palace_guard_cleared`。
- **12 项重复节点**（[repeatable-node-config.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/repeatable-node-config.json)）：探索耗时 `35–55s`，冷却 `180–300s`，统一采用 `completedAt + cooldownSec * 1000` 墙钟冷却；首赏进入 92 条一次性账本，第 2 次及以上仅掉落铜钱、`L1`、万帝黑金与丹药，**严格禁止 L2 与道痕产出**。

---

## 十二、92 条奖励账本与一次性预算核验

详见 [reward-source-ledger.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/reward-source-ledger.json)：

| 类别 | 来源数量 | 铜钱 | L1 | L2 | 丹药 | 万帝黑金 | 道痕 / 永久属性 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 新增主线节点 (`node_main`) | 27 | 121,500,000 | 81 | 8 (`18-04,19-05,19-11,20-02,20-03,20-06,21-04,21-06`) | 6 | 22 | 0 / 0 |
| 支线节点 (`node_side`) | 21 | 84,000,000 | 42 | 2 (`20-10, 21-11`) | 0 | 0 | 0 / 0 |
| 隐藏节点 (`node_hidden`) | 16 | 88,000,000 | 48 | 2 (`20-13, 21-15`) | 16 | 0 | 0 / 0 |
| 重复节点首赏 (`node_repeat`) | 12 | 36,000,000 | 24 | 0 | 12 | 2 | 0 / 0 |
| 独立机关 K03 (`puzzle_independent`) | 1 | 5,000,000 | 8 | 0 | 2 | 2 | 0 / 0 |
| 独立支线 (`side_quest`) | 12 | 72,000,000 | 37 | 0 | 0 | 0 | 0 / 0 |
| 收藏成就 (`collection_achievement`) | 3 | 80,000,000 | 0 | 0 | 0 | 0 | 0 / 0 |
| **总计（唯一 `settlementSourceId`）** | **92** | **486,500,000** | **240** | **12** | **36** | **26** | **0 / 0** |

---

## 十三、三系研究、全卷 150 道痕与 199 份 L2 守恒

详见 [research-evidence-config.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/research-evidence-config.json)：

- **三系研究守恒**：仅保留 `consciousnessPct`、`primordialPct`、`revivalPct`，禁止第四百分比轨道。全部 23 条新增 `ev_core_*` 实证 `researchPctDelta === 0`。
- **道痕守恒**：全卷 `150` 点（核心五图既有 `35` 点），C04 新增 `0` 点。
- **L2 总需守恒**：全卷 `199` 份不变；核心五图仅提供一次性 `12` 份，持续采集仍以 C03 既定三处连续采样点为主。
- **边界守恒**：`P4–P10` 门槛、古地府独立副线、XII-22/23/24 终局与真结局均未提前解锁或破坏。

---

## 十四、全图依赖拓扑 DAG 验证结果

[progression-dependency-graph.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/progression-dependency-graph.json) 涵盖 **139 个图节点** 与 **336 条硬依赖边**（外加 **38 条可选筹备/加速边**）：

- **Kahn 拓扑排序结果**：`visitedInTopoSort = 139 === totalGraphNodes`，**`hasCycle: false`**，`cyclicNodeIds: []`。
- **非阻塞性确认**：古地府（`branch_netherworld_h01_h04`）、12 条支线、16 隐藏事件、K04/K08/K10 与万帝镇守使均不构成主线或 `XII-22` 进入前置硬锁。

---

## 十五、重算战斗平衡公式推算汇总（非实机运行时）

> **方法论真实性声明（`CFG-I`）**：下表基于 [balance-estimation-report.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/balance-estimation-report.json) 对 **GPT 最终裁决机理** 执行 `dt = 0.1s` 离散公式推算（共 117 组常规配置矩阵 + 5 组极限边界压测），仅作配置数值合理性参考；**并非运行生产 `combatSystem.ts` 引擎实测**，真实引擎模拟留待 `IMPL-B`。

| 代表对象 | Tier / Prep | TTK (s) | 玩家承伤% | Boss 治疗/盾/特殊效应 | 结果 |
|---|---|---:|---:|---|---|
| 万帝镇守使 | Low (none / partial / full) | 22.9 / 19.3 / 18.2 | 0.31% / 0.22% / 0.20% | K03(+side_03) 将减伤 24%→8%→4% | WIN |
| 镇殿仙帝 (`phases: []`) | Low (none / partial / full) | 68.2 / 61.9 / 56.2 | 1.22% / 1.02% / 0.84% | K06 分档剥离 `1.20→1.10→1.00` | WIN |
| 血源帝侍 | Low (none / full) | — | — | `0.5x Low` 封顶压测准确停在 **20.0% MaxHP 上限**（26 次触发终止） | WIN |
| 轮灭帝侍 | `3x High` 秒杀压测 (none) | 3.1 | 0.00% | 单次致死正常触发 1 次 **18% HP / 2s 重凝（无盾）** | WIN |
| 逆命帝侍 | `3x High` 跨阈值压测 (none) | 1.1 | 0.00% | 致死爆发仍严格触发一次 **35% 阈值 15% 回溯**（零跳过） | WIN |
| 万秽帝侍 | Low (none / full) | 38.5 / 38.5 | 0.54% / 0.54% | 经 0.85 抗蚀入口单战仅增 **1.08 / 0.54** 净侵蚀（0.5x Low 88.2s 仅 2.43） | WIN |
| 归源帝侍 | Low (none / full) | 47.9 / 45.8 | 0.69% / 0.66% | 限 2 盾正常止损（`0.5x Low` 110.4s 仍严守 2 盾上限） | WIN |
| 深渊投影 | Low (none / K09 / K09+K10) | 131.1 / 117.0 / 114.4 | 3.05% / 2.74% / 2.67% | 净侵蚀 **2.625 → 1.35**；Normal `31.5 → 27.8 → 26.9s` | WIN |

---

## 十六、自动化配置验证逐项结果（13 / 13 PASS）

详见 [frozen-config-validation-report.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/frozen/frozen-config-validation-report.json)：

| 验证项 | 结果 | 摘要事实 |
|---|---|---|
| `nodeCountsAndSplit` | PASS | 86 节点（12+16+24+16+18），37 主 / 21 支 / 16 隐 / 12 重，10 保留 + 76 新增 |
| `displayIndexAndIdUniqueness` | PASS | 86 个 `nodeId` 与 `displayIndex` 唯一，`17-05/18-03/20-04/20-05/21-03` 精确对齐 |
| `legacyProductionPreserved` | PASS | 10 旧节点耗时/前置/奖励未改，核心道痕 35（全卷 150），6 主线 8 原目标保留 |
| `nodeDurationsValid` | PASS | 新增普通主线 3s、关键主线 4s、支线 4s、隐藏 3s、重复 35–55s / 180–300s |
| `puzzlesAndReachableEvidence` | PASS | 10 机关 36 阶段 4 选项全有效，全部证据均落于宿主前置闭包内 |
| `prepAllocationAndNoReverseDependency` | PASS | K03/K05/K06/K09/K10 宿主均零 `requiredBosses`，K04 零十殿筹备 |
| `budgetAndLedgerConservation` | PASS | 92 唯一源：`486,500,000` 铜钱、`240` L1、`12` L2(8+2+2)、`36` 丹、`26` 黑金、`0` 道痕/属性 |
| `sideQuestsAndCollections` | PASS | `q_v12_c04_side_01..12`、12 遗物、3 成就 80M、2 零属性称号（`38→40`） |
| `gptFormalMechanicsAndIsolation` | PASS | 十祖完全隔离、仅轮灭具 1 次 18%/10% 无盾复生、镇殿仙帝 `phases: []` |
| `fullDagZeroCycles` | PASS | Kahn 拓扑遍历 `139/139` 节点、`336` 硬边，`hasCycle: false` |
| `researchAndL2DemandIntact` | PASS | 23 条新增 `ev_core_*` 增量为 `0`，`L2` 全卷总需 `199` 保持 |
| `balanceEstimationCoverage` | PASS | 117 常规估计 + 5 极限压测无 `NaN`/异常 |
| `unresolvedFieldScan` | PASS | 对 19 份冻结文件扫描零未决词条匹配（`hits: []`） |

---

## 十七、生成器重复执行一致性证明

连续执行两次 `node --import tsx tools/xii-cont-04-frozen/build.mjs`，并对 `docs/design/volume12/content04/frozen/*` 全量 20 个文件执行 `sha256sum` 比对：

- 第一次输出：`C04-FROZEN-BUILD-OK {"files":20,"nodes":86,"puzzles":10,"stages":36,"ledgerSources":92,"copper":486500000,"l1":240,"l2":12,"pills":36,"blackGold":26,"dagNodes":139,"dagEdges":336,"checksPassed":13}`
- 第二次输出：完全一致，且 `diff -u` 比对 20 份文件 SHA-256 清单返回 **`REPEATABILITY_EXACT_MATCH_20_FILES`**（零字节漂移）。

---

## 十八、`src/` 业务源码零改动证明

- `git diff 09018224fbd7d4f066199d219cfc94a52f22ab71 -- src/ package.json package-lock.json` 输出为空，确认未触及任何业务源码、单元测试或既有冻结资产。

---

## 十九、后续实施输入清单（供 GPT 启动 IMPL-0/A/B/C）

1. **IMPL-0 / IMPL-A（探索/任务/机关/隐藏/重复节点接线）**：读取 `chapter-config.json`、`exploration-node-config.json`、`main-quest-config.json`、`chapter-challenge-config.json`、`side-quest-config.json`、`puzzle-question-bank.json`、`hidden-event-config.json`、`repeatable-node-config.json`、`progression-dependency-graph.json`。
2. **IMPL-B（十殿及三大 Boss 战斗机制与准备联动）**：读取 `monster-config.json`、`ten-palace-mechanics-config.json`、`core-boss-mechanics-config.json`、`combat-preparation-config.json`、`balance-estimation-report.json`。
3. **IMPL-C（92 条经济账本与 12 遗物/3 成就/2 称号闭环）**：读取 `reward-source-ledger.json`、`collection-config.json`、`research-evidence-config.json`、`implementation-test-matrix.json`。

---

## 二十、尚存锚点与零阻断声明

- **无本阶段阻断项**：全部 `CFG-A` .. `CFG-I` 待裁决与冲突已 100% 转化为确定、唯一、自洽的正式冻结配置。
- **非阻塞后续验证锚点**：
  1. `balance-estimation-report.json` 中 117 组 TTK/承伤与 5 组极限压测属于公式推算，须在 `IMPL-B` 通过生产 `combatSystem.ts` 与 `simulatePeriodicEncounter` 实机回测验证。
  2. 原生 `12` 个重复节点与 `K05/K07` 对历史保留宿主节点的无侵入 UI/状态展示，须在 `IMPL-A/C` 验收旧档兼容时确保无奖池覆盖或回锁。
- **停止状态**：本阶段止步于 **Stage XII-CONTENT-04-FROZEN-CONFIG-01** 正式交付，等待 GPT 审查验收与 `IMPL` 实施授权。
