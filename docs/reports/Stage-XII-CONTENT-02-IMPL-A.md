# Stage XII-CONTENT-02-IMPL-A｜第一篇·魂河三图正式内容实施

**CONDITIONAL PASS**。魂河已接入正式游戏数据和界面。两类角色在不做新增支线、隐藏或重复活动时都能经 XI 终章进入 XII，完成魂河、正常晋升 P1。保留条件为全量测试的既有失败与性能波动。用户附件要求逐字节保留，差异检查单列原文的 Markdown 硬换行。未调整任何 Boss 基础属性、倍率或成长系统。

## 1. 基线与交付链

- 仓库 `deppinthesky128/wdcs-guaji`，独立 clone，分支 `test/xii-content-02-impl-a`。开始时本地干净、无同名远端分支。
- 远端父分支 `test/xii-content-02-impl-0`，HEAD `66a45303867af5d9da26c1871f84647946e3fc82`，Tree `a7945dcd0e5d3a64f338f9f67c7c4df2112a6524`，上一提交 `cdc600c05c2b7acc9721e6f6e0d6e8562765cf7b`。
- 保护分支 main 在实施前与源码发布核验时均为 `c795116671eca35e4986c8c38813f89dac7d8079`。未合并、强推、重写或建 PR。

- `34a254c194a32d5661b5d1d005cb3f0f67d7e6a5` docs(v12): preserve the supplied growth audit verbatim
- `5d2aa35c2fa470ca2a127d39977d1b9038bb6300` feat(v12): register soul river quests, investigations, array and guardian
- `1e8f2b723ac41b403ebeda3d4d97a53557fb5554` feat(ui): expose soul river encounters, collection and battle feedback
- `80f2ace7e424ae192988fc6fae64405669096222` test(v12): verify registered content, player routes and historical coverage
- `af4a9d8b7b987a9de02fe558caa1a3d6a691790c` test(v12): exercise new interaction types in the all-node regression

已测源码 Tree `aa9739defc38ce26f93d893ce3a92806770914be`。用 GitHub Git 对象接口逐文件核验 Blob 和 Tree，发布后以 Git 取回核对。第六提交仅为本报告，包含报告的最终 SHA 与 Tree 见发布回执。

## 2. 变更清单与统计

报告前 27 个文件，+1,076 / −136。含报告共 28 文件。完整逐文件增删见附表，报告本身另计。未提交依赖、构建、日志或临时存档。

- [FINAL](Stage-XII-CONTENT-02-FROZEN-CONFIG-FINAL.md) 与机器清单未改动。[GROWTH-AUDIT-01](Stage-XII-CONTENT-02-GROWTH-AUDIT-01.md) 按用户原件收入，SHA-256 为 `411e45d9a52f6b518f1dee39fccdfa59c533f02fa61a3300b36bc25f79caedec`。
- 生产数据由 soulRiverData.ts 定义，volume12WorldData.ts 注册。types.ts、explorationSystem.ts、appActionTransaction.ts、questSystem.ts、volume12System.ts 负责前置、现场交互、活动、发奖及审计读取。App 与 ExplorationView 提供支线接取领取、隐藏回应、首奖与复探预览、冷却与取消。CombatView 沿用阶段和盾条，补上万魂归流窗口提示。
- 审计与测试适配按第 13–15 节执行。未改旧门槛、经济数值、装备、宗门、道树、神通、称号或灵兽实现。

## 3. 18 个正式节点

XII-01 沿用正式地图名万魂渡口（任务书称魂河渡口），XII-02 九曲沉魂河，XII-03 逆流古阵渊。共 5 主线、7 支线、3 隐藏、3 重复。3 个 old 保留原 ID、1% 随机属性及权威来源，15 个新增无永久属性。

|图|ID|名称|分类|交互|首次铜钱|
|---|---|---|---|---|---:|
|XII-01|`node_v12_m01_ferry_anomaly`|渡口魂流观测|old 主线|timed_observation / 2s|1500000|
|XII-01|`node_v12_m01_abandoned_ferry`|无主古渡船|C 支线|timed_observation / 4s|800000|
|XII-01|`node_v12_m01_lost_soul_lantern`|失落的引魂灯|C 支线|timed_observation / 5s|1000000|
|XII-01|`node_v12_m01_ferryman_soul_imprint`|渡者遗留的魂印|C 支线(补)|investigate / 即时|1200000|
|XII-01|`node_v12_m01_nameless_remnant`|无名残魂|D 隐藏|npc_dialogue（3分支） / 即时|1500000|
|XII-01|`node_v12_m01_soul_sand_shoal`|沉魂砂浅滩|E 可重复|timed_observation / 15s (CD 60s)|800000|
|XII-02|`node_v12_m02_wushi_sword_trace`|九曲魂流观测（无始剑痕）|old 主线|timed_observation / 2s|1500000|
|XII-02|`node_v12_m02_jiuqu_return_array`|沉魂回流阵|A 主线(机)|puzzle_trial / 多阶在线|2000000|
|XII-02|`node_v12_m02_epoch_echo_stone`|纪元残响石|C 支线|timed_observation / 5s|1000000|
|XII-02|`node_v12_m02_three_epoch_flow_compare`|三纪元魂流对照|C 支线(补)|timed_observation / 6s|1200000|
|XII-02|`node_v12_m02_counterflow_islet`|逆流孤岛|D 隐藏|investigate / 即时|1600000|
|XII-02|`node_v12_m02_remnant_cluster`|残魂凝聚区|E 可重复|timed_observation / 18s (CD 75s)|900000|
|XII-03|`node_v12_m03_counterflow_array`|逆流古阵观测|old 主线|puzzle_trial（既有单阶） / 在线|1500000|
|XII-03|`node_v12_m03_array_control_hub`|古阵控制枢纽|B 主线|timed_observation / 6s|1800000|
|XII-03|`node_v12_m03_soul_stele_shard`|镇魂碑残片|C 支线|timed_observation / 5s|1100000|
|XII-03|`node_v12_m03_walker_final_record`|逆行者的最终记录|C 支线(补)|investigate / 即时|1400000|
|XII-03|`node_v12_m03_abyss_upstream_walker`|深渊中的逆行者|D 隐藏|npc_dialogue / 即时|1800000|
|XII-03|`node_v12_m03_array_rune_residue`|魂河阵纹残留|E 可重复|timed_observation / 20s (CD 90s)|1000000|

## 4. 主线、支线与权限

- `q_v12_ch1_01_wan_hun_ferry` 观测魂流、击败两名残魂兵，保留古地府分岔线索。该线索不要求进入 H 图。
- `q_v12_ch1_02_jiu_qu_river` 观测剑痕、击败摆渡使并破九曲阵。未破阵领奖被拒。
- `q_v12_ch1_03_counterflow_abyss` 保留旧阵与击杀目标，追加枢纽。先击杀后未切断枢纽不能领主线奖励。两个新目标均追加在原目标索引之后。
- `q_v12_side_m01_unreturned_ferry` 渡口观测后可接，渡船、引魂灯、魂印。后两图分别由残响石、碑片触发 `q_v12_side_m02_forgotten_epoch` 与 `q_v12_side_m03_upstream_walker`，对应对照、遗录。触发点可先调查再接，按既有完成记录追认。主线没有支线旗标依赖。

## 5. 隐藏事件

三个发现条件分别为 `flag_v12_m01_ferry_checked`、`flag_v12_puz_m02_jiuqu_cleared`、`flag_v12_m03_hub_suppressed`。入口按各自旗标显示。无名残魂的安抚、询问、静观分别在独立副本走现场交互，第一次结算后再次回应被拒。逆流孤岛即时调查，深渊逆行者现场对话。对话通过探索调查事务携带选项，无额外 NPC 注册。原表规定分支与结果，具体短回应为本次补写。支线线索仅辅助解题。

## 6. 新旧机关

`puz_v12_m02_jiuqu_return_array` 按 B、B、C 分三阶，测试错误反馈、错序、错图、离线拒答、每阶旗标、跨图切回和 WDCS1 恢复。最后只由节点支付 200 万铜钱、沉魂砂 3 和削弱旗标，重复提交拒绝。旧 `puz_v12_soul_counterflow_array` 仍为原单阶，`dao_puz_m03` 在正式首通后只记录一次。新阵无道痕来源。

## 7. 守御仙帝实战

使用生产 MONSTERS、startCombatActivity 与 tickCombat，固定种子 20261214，0.1 秒步长。每个样本均观察到魂河侵袭、万魂护体、逆流反噬各一次，始祖账本未改变。表中盾量取战斗运行时，降效系数取正式削弱计算器。单种子结果不推断总体胜率。

|样本|准备|盾量|输出压制系数|击杀秒|
|---|---|---:|---:|---:|
|无准备兼容副本|S0|2.400e24|1|34.8|
|A 九曲阵|S1|1.680e24|0.55|30.7|
|A 机关与枢纽|S2|1.428e24|0.55|29.5|
|A 完整支线|S3|1.428e24|0.385|28.9|
|B 机关与枢纽|S2|1.428e24|0.55|17.6|

新档到达第三图前必须解开九曲阵。S0 明确为移除新增机关证据的隔离兼容副本，使用生产战斗定义。S1–S3 由正式交互形成。界面用 React 服务端渲染验证实际战斗中的阶段名、护盾及机制提示，未进行浏览器人工点击验收。

## 8. 可重复探索

|节点|耗时/独立冷却，秒|首铜/再铜|首砂/再砂|再探 L1|
|---|---|---|---|---|
|沉魂砂浅滩|15/60|80万/35万|3/2–3|0|
|残魂凝聚区|18/75|90万/45万|3/2–3|12%|
|魂河阵纹残留|20/90|100万/55万|3/3|18%|

各点实测中断、切图、首奖、存读截止时间、伪未来参数、边界开启、在线复探、180 秒离线与未启动对照，均只结算应有的一次。道痕、研究、击败证据、遗物记录不变。白名单无 L2。加速不缩短冷却、回拨与更广泛的九点分离由 IMPL-0 独立模板回归补证。

## 9. 收藏到账

三条正式支线依次支付 300/350/400 万铜钱，分别配沉魂砂 4、沉魂砂 4 加 L1 一份、稳神丹一枚加战前准备旗标。实测三次领奖后按支线来源取得残缺引魂灯、九曲魂纹石、逆流镇魂碑，唯一账本 3 件，普通背包 0 件，拒售、拒重复。末次铜钱净增 1,400 万，其中 1,000 万来自 `ach_v12_soul_river_seeker`，另验成就沉魂砂 10 和清源稳神丹 2。导入后重复同步零支付，其他三成就和三道溯源者均未授予。

## 10. 成长证据

A 沿用 IMPL-0 低成长对照。B 在 XI 终章后、进入 XII 前以 joinSect 加入 `sect_taixu_immortal`（太虚仙门，仙道、境界索引至少 13），通过 unlockDaoNode 逐点验证前置与点数。R29 可用 465，实际消费 67。节点 ID 如下。

`dao_root`、`dao_sword_core_t1_0`、`dao_sword_core_t1_1`、`dao_sword_core_t1_2`、`dao_sword_core_t1_3`、`dao_sword_core_t1_4`、`dao_sword_core_t1_5`、`dao_sword_core_t1_6`、`dao_sword_core_t1_7`、`dao_sword_core_t2_0`、`dao_sword_core_t2_1`、`dao_sword_core_t2_2`、`dao_sword_core_t2_3`、`dao_sword_core_t2_4`、`dao_sword_core_t2_5`、`dao_sword_core_t2_6`、`dao_sword_core_t3_0`、`dao_sword_core_t3_1`、`dao_sword_core_t3_2`、`dao_sword_core_t3_3`、`dao_sword_core_t3_4`、`dao_sword_core_t3_5`、`dao_sword_base_t1_0`、`dao_sword_base_t1_1`、`dao_sword_base_t1_2`、`dao_sword_base_t1_3`、`dao_sword_base_t1_4`、`dao_sword_base_t2_0`、`dao_sword_base_t2_1`、`dao_sword_base_t2_2`、`dao_sword_base_t2_3`、`dao_sword_base_t2_4`、`dao_sword_base_t3_0`、`dao_sword_base_t3_1`、`dao_sword_base_t3_2`、`dao_sword_base_t3_3`

两者使用 XI-17 前置测试档，等级 315、炼器/采矿/钓鱼 95，装备走注册表入包与穿戴，固定词缀种子。前置库存六件均为 +0，依次为 `eq_xiandi_dawn_halberd`、`eq_xiandi_eternal_robe`、`eq_jidao_origin_armor`、`eq_beyond_origin_warcloak`、`eq_beyond_origin_greaves`、`eq_beyond_origin_talisman`。没有从新号刷取这些前置库存。没有写入最终战斗面板或 beyondDaoBonuses，没有用 +10、XII-10 装备、XII-12 功法、peak、后两通道凭证或未获得的先贤印记。无始印记来自第二图正式观测。

|战前实际计算|ATK|DEF|MaxHP|
|---|---:|---:|---:|
|A|8.53361e22|2.68655e23|3.36477e24|
|B|1.11331e23|2.93870e23|3.36477e24|

## 11. 首通流程

XI-17 终章实际击败无名投影、完成前卷、存读后 enterVolume12。三入口均已开放。调用 App 传送逻辑依次前往 XII-01/02/03，按主线完成观测、战斗、两套机关和枢纽，击杀守御仙帝后领任务奖励，P0 到 P1。A 与 B 各完成 5 个主线节点、道痕 7、无新增支线接取或遗物。没有提前进入 XII-10。G0–G3 四极模型及附件中的 30/30 属于候选数学模拟，本次不据此下生产结论。


## 12. 旧档与六槽位

使用父提交的零 H 路线驱动在工作区外临时截取 JSON 存档，保持业务源码不变。父版路线包含隔离的高属性装备，仅用于构造历史进度。实施版 parseSaveJson 读取后核对原 claimed、解锁地图、权限和道痕。K2–K5 均确认没有伪造新机关、支线与遗物，随后回第二图手动完成九曲阵、到第一图完成支线取得遗物，再经 WDCS1 导入核对。

|任务书样本|结果|
|---|---|
|K1 未入卷|可正常进入，P0 / 0|
|K2 已交第二图旧任务|P0 / 2，不回滚，允许补阵|
|K3 已通魂河|P1 / 7，原通道资格保留|
|K4 高原外围|P3 / 43，旧地图不回锁|
|K5 真结局|P10 / 150，补做后仍为 shatter_origin|
|K6 坏结局和古地府|以生产在线侵蚀结算进入 corruption_ending，接取、隐藏及重复入口拒绝且状态不变。原 B-04 历史 H 账本回放通过|

将 K2–K5 交错放入六个独立存档槽，每槽各有首件遗物，奇数槽启动并完成浅滩采集。六槽读回的独立截止时间依次为 1761000084001、无、1761000117005、无、1761000150009、无。此项与五份旧档为临时跨版本验证，未提交玩家档或临时脚本。常驻测试另有六槽位、WDCS1、Schema 9、REALMS 30、坏结局与零 H 真结局回归。

## 13. 配置自动对账

执行 `node --import tsx tools/audit-xii-channels.mjs`。原审计 198 条可达、58 项 165,500,000 铜及其他资源目标全吻合。保留 FINAL 原目标和追加目标的独立展示，额外加载生产探索、任务、怪物、机关、遗物和成就注册表逐项断言。魂河 15 个新节点、3 支线和 1 成就合计 19 个一次性来源，39,600,000 铜、沉魂砂 47、L1 3、清源稳神丹 4、遗物 3 和准备旗标 1。旧主线、旧节点、原机关、Boss 掉落和重复收益不计入新增总额。未增加权威道痕、研究或永久属性点。

## 14. 测试与构建

Windows 10.0.22631，Node 24.24.0、npm 11.6.2、tsx 4.23.16，TypeScript 7.0.2、Vite 8.4.2。独立 clone 通过目录联接共享父版已安装依赖。未变更依赖或锁文件。

|实跑项目|结果|
|---|---|
|tsc --noEmit / npm run lint / npm run build|均退出 0，构建保留大块及 Vite 未来配置警告|
|IMPL-A 生产入口与 SSR|2/2，A/B 两个端到端用例|
|IMPL-0 原四个专项文件|13/13|
|所有 stage_xii_*.test.ts|349/349|
|所有 stage_xi17*.test.ts|111/111|
|npm run test:save-safety|17/17，含六槽|
|stage_xii_content_01_route_verify.test.ts|2/2|
|Stage 15 Test 193 全节点|单独复跑通过，最终全量通过|
|父 npm test 两轮|376/405、378/405|
|交付版 npm test 两轮|377/405、377/405，均无跳过或取消|

专项采用 `node --import tsx --test`，批量文件使用 `--test-concurrency=3`，存在交叉，未累加。IMPL-0 模板回归与本次生产测试分开。新增生产测试不向全局注册表注入模板。React 服务端渲染检查按钮与 HUD，未声明完成浏览器全交互或跨端视觉验收。

适配说明：旧测试中的固定注册数量按 34+15 节点、30+3 任务、3+1 机关精确核对。旧 1% 属性断言仍覆盖旧节点，新增节点单独断言零属性。旧探索驱动补任务前置、九曲阵、枢纽、正确地图和足额计时。单元驱动以击杀通知准备前置，真实首通则逐场战斗。IMPL-0 的未注册来源反例改用仍未接入的葬坑。全节点遍历初轮未提供已接任务、把采集按巡查处理；扩展测试准备与分派后仍逐项断言 completedNodes。新增坏结局测试初版手写不完整结局触发了安全归一化，改为生产侵蚀触发并同步测试时钟后，完整不变性断言通过。无阈值调整或删测。

## 15. 失败集合比较

按文件、完整名称及第一错误行核对，27 项历史功能失败在两侧完全匹配。engine.test.ts 因 Test 193 追加 12 行，后续 Ascension Gear Chain 4 的 tsx 转换列由 519788 移至 520321，名称与错误未变。详见附表。两轮交付版均另有 B34-PERF。未发现仅实施版稳定出现的功能失败。

- 父版首轮 B33-PERF、B34-PERF 超阈，第二轮均通过。B34 三宠追赶分别为 262.9038、224.5563 ms。
- 实施初轮除 Test 193 适配外也出现 B33 波动。修正后两轮 B34 三宠追赶分别为 270.9591、268.5533 ms，高于 250 ms 阈值。
- 单独执行整个 B34 文件，父版 107.4801 ms、实施版 133.7414 ms，性能项均通过。两侧均 5/7，余下相同 T4 和 T5/T6 功能失败。性能差异继续观察，尚不能排除实施版的额外开销。

## 16. 风险和差异检查

- 整批 `git diff --check 66a45303..HEAD` 报告原样附件第 3、4、5、121、128、145 行的双空格硬换行。为保留原件未清洗。单独排除该附件后的业务源码、测试及本报告通过差异格式检查。
- 正常流程证据始于 XI-17 测试档。未做全新账号前十一卷耗时验证，未做四极候选模型验收。首次开放的分支短回应与操作提示按冻结含义补写，未提供额外属性或来源。
- 既有全量失败与性能风险见第 15 节。未扩展历史修复。

## 17. IMPL-B 依赖说明

后续可继续使用现有阶段引擎、战前削弱、定时采集、阶段旗标和权威收藏接口。接入葬坑后须独立核对注册、领奖、D01 复苏和旧档，未在本次注册任何葬坑或四极新内容。

## 18. 裁决

**CONDITIONAL PASS**。交付限于第一篇魂河。保留历史失败、B34 性能及原件差异检查说明，等待 GPT 独立验收。

### 附表 A　源码提交相对固定父版逐文件差异

|新增行|移除行|文件|
|---:|---:|---|
|161|0|docs/reports/Stage-XII-CONTENT-02-GROWTH-AUDIT-01.md|
|5|2|src/App.tsx|
|10|0|src/components/CombatView.tsx|
|63|8|src/components/ExplorationView.tsx|
|265|0|src/game/data/soulRiverData.ts|
|11|34|src/game/data/volume12WorldData.ts|
|12|0|src/game/engine.test.ts|
|2|0|src/game/stage_xi17_explore_stat_reward.test.ts|
|3|0|src/game/stage_xii_batch3_3a1.test.ts|
|2|0|src/game/stage_xii_batch3_3a2.test.ts|
|2|0|src/game/stage_xii_batch3_3a3_2.test.ts|
|2|0|src/game/stage_xii_batch3_3a3_2_r1.test.ts|
|2|2|src/game/stage_xii_batch4_c_fix01.test.ts|
|6|1|src/game/stage_xii_content_01_impl.test.ts|
|8|74|src/game/stage_xii_content_02_growth.test.ts|
|270|0|src/game/stage_xii_content_02_impl_a.test.ts|
|3|1|src/game/stage_xii_content_02_play.test.ts|
|83|0|src/game/stage_xii_content_02_player.ts|
|3|3|src/game/stage_xii_map_01.test.ts|
|1|0|src/game/stage_xii_realm_harden_01.test.ts|
|3|2|src/game/systems/appActionTransaction.ts|
|37|4|src/game/systems/explorationSystem.ts|
|4|0|src/game/systems/questSystem.ts|
|3|3|src/game/systems/volume12System.ts|
|27|0|src/game/testHelpers/soulRiverPrereqs.ts|
|3|0|src/game/types.ts|
|85|2|tools/audit-xii-channels.mjs|

### 附表 B　两侧共同的 27 项历史功能失败

|序号|文件|完整测试名|
|---|---|---|
|1|src/game/engine.test.ts|Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla|
|2|src/game/stage18Audit.test.ts|Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched|
|3|src/game/stage18Audit.test.ts|Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility|
|4|src/game/stage18Audit.test.ts|Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording|
|5|src/game/stage18Audit.test.ts|Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit|
|6|src/game/stage18_3a.test.ts|Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity|
|7|src/game/stage18_3b1.test.ts|Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B|
|8|src/game/stage18_3b1.test.ts|Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak|
|9|src/game/stage18_3b1.test.ts|Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal|
|10|src/game/stage18_3b1.test.ts|Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility|
|11|src/game/stage18_3b1.test.ts|Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom|
|12|src/game/stage18_3b1_v2.test.ts|Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately|
|13|src/game/stage18_3b1_v2.test.ts|Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries|
|14|src/game/stage18_3b1_v2.test.ts|Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately|
|15|src/game/stage18_3b1_v2.test.ts|Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly|
|16|src/game/stage18_3b1_v2_1.test.ts|V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall|
|17|src/game/stage18_3b1_v2_1_r1.test.ts|R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation|
|18|src/game/stage18_3b3_2_pet_curve_catchup.test.ts|B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity|
|19|src/game/stage18_3b3_3_pet_scale_model_b.test.ts|B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants|
|20|src/game/stage18_3b3_4_pet_special_rewards.test.ts|B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)|
|21|src/game/stage18_3b3_4_pet_special_rewards.test.ts|B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses|
|22|src/game/stage18_3b3_5_final_acceptance.test.ts|B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries|
|23|src/game/stage18_3b3_5_final_acceptance.test.ts|B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)|
|24|src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts|B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)|
|25|src/game/stage18_3b3_5_r1_real_progression.test.ts|B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles|
|26|src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts|B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11|
|27|src/game/stage18_7_r4_current_realm_breakthrough.test.ts|R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability|
