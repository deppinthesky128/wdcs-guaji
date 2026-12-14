# Stage XII-CONTENT-02-DESIGN-02｜三条主通道详细策划、配置规格冻结与工程可行性预审

## 1. 任务定位、固定 Git 基线与不可修改红线

本报告为《武道长生录》第十二卷前三篇（魂河、天帝葬坑、四极浮土）的完整可实施详细策划规格与只读源码可行性预审结论，**未修改任何业务源码、测试源码、游戏配置、存档结构或历史报告**。

### 1.1 固定 Git 基线核验
- **目标仓库**：`deppinthesky128/wdcs-guaji`
- **当前正式开发基线**：`test/xii-content-01-verify-01` @ `d75c18c37bfea6ca071676e7a2ace07f96566efb`（已通过 `git ls-remote` 与 `git rev-parse` 逐字核验一致）
- **生产主干保护**：`main` @ `c795116671eca35e4986c8c38813f89dac7d8079`（未改动）
- **古地府解耦实施基线**：`test/xii-content-01-impl-01` @ `31e2f6c08ca08a6e871cb2a5717c8fd3bfbe2433`（未改动，根目录 6 个既有转运附件未触碰）
- **古地府冻结设计基线**：`test/xii-content-01-design-r1` @ `5087a9dda8bc7b448e7fa15590d295ca7d95283f`（未改动）
- **本阶段独立设计分支**：`test/xii-content-02-design-02`（直接基于 `d75c18c37bfea6ca071676e7a2ace07f96566efb` 在独立工作区建立）

### 1.2 全局不可修改红线（冻结声明）
1. `REALMS.length === 30`，不新增 R30/R31，保持 R29 内部十三阶结构，不开放祭道之上突破。
2. 保持 Schema 9、六槽位独立存档与 `WDCS1` 存档保护不变。
3. 保持 24 张正式主线地图与 4 张古地府隐藏地图总数不变；保持三条通道入口（`XII-01 / XII-04 / XII-07`）同时开放、无强制顺序、三通道全部贯通后经既有 `P2` 权限与三通道完成旗标进入 `XII-10`，不新增第四条强制通道。
4. 保持 `P0–P10` 权限状态机、`VOLUME12_DAO_TRACE_REWARD_SOURCES.length === 72`（总上限 `150`）、三项权威研究 100% 来源与古地府可选支线定位不变。**本阶段所有新增节点、支线、机关、遗物、成就均不增加权威道痕、不增加权威研究百分比、不成为 P0–P10 或 C01–C11 前置。**
5. 保持抗蚀总上限 `0.85`、既有环境乘区封底与 `M_gear <= 12.5`、`M_panel <= 6075` 封顶不变；保持 `XII-24` 主动触发终局战斗、十大始祖分类与三态复活账本、真结局/坏结局不可逆与只读锁规则不变。
6. **原创世界观声明**：三条通道的分工职能（魂河：神魂汇聚与转运；天帝葬坑：帝级遗骸收容与转化；四极浮土：空间锚定与法则维系）均属于本游戏原创剧情演绎，不宣称为原著明确设定；前三篇仅揭示黑暗大祭的外围运转现象，不提前揭露高原意识、原初物质或十大始祖完整复活真相，亦不将原著重要人物设为可击杀帝尸。

---

## 2. 内容规模冻结与现有注册表映射核算

### 2.1 目标规模与复用/新增精确对账
经只读扫描 `src/game/data/volume12WorldData.ts`，`XII-01..XII-09` 现有正式内容为：**9 个主线探索节点**（每图 1 个，全部绑定既有 9 项主线任务与 72 条道痕来源）、**2 套单阶段谜题**（`puz_v12_soul_counterflow_array` 位于 `XII-03`，`puz_v12_four_poles_chains` 位于 `XII-09`，绑定既有 `dao_puz_m03` 与 `dao_puz_m09`）、**9 项主线任务**、**3 个守关仙帝 Boss**。

为在不删除、不破坏任何既有正式内容的前提下精确达成 54 节点目标：
- **9 个既有主线节点 100% 保留复用**，并作为 15 个主线探索节点的骨架；每条通道补充 2 个主线探索节点（其中 1 个为中段多阶段机关节点，1 个为守关图控制/法则枢纽节点），实现每通道 `3 复用 + 2 新增 = 5 主线节点`（三通道合计 **15**）。
- **既有 2 套单阶段机关**（`puz_v12_soul_counterflow_array`、`puz_v12_four_poles_chains`）**完整保留**以保障 `dao_puz_m03 / dao_puz_m09` 与旧档 100% 兼容；**新增 3 套多阶段主线机关**分别挂载于三通道中段地图（`XII-02` 九曲回流阵 3 阶段、`XII-05` 三棺封印阵 3 阶段、`XII-08` 四极坐标阵 4 阶段）。

| 内容类型 | 每条通道 | 三通道合计 | 既有复用 | 本阶段新增 | 备注 |
| --- | :---: | :---: | :---: | :---: | --- |
| 正式地图 | 3 | **9** | 9 | 0 | `XII-01..XII-09` 原址深化 |
| 主线探索节点 | 5 | **15** | 9 | 6 | 复用全部 9 个既有主线节点，每通道新增 2 个 |
| 支线探索节点 | 7 | **21** | 0 | 21 | 含 12 个基础支线节点 + 9 个每图 1 个补充支线节点 |
| 隐藏探索节点 | 3 | **9** | 0 | 9 | 每图 1 个隐藏事件（允许后期补做，不错失遗物） |
| 可重复探索节点 | 3 | **9** | 0 | 9 | 每图 1 个周期采集/观测节点，仅产既有材料与铜币 |
| **探索节点总计** | **18** | **54** | **9** | **45** | `VOLUME12_NODES`: `34 -> 79`（全卷） |
| 主线任务 | 3 | **9** | 9 | 0 | 保留原 ID，深化目标与剧情文本 |
| 独立支线任务 | 3 | **9** | 0 | 9 | 非主线/非权限前置，含 9 件遗物与战前收益 |
| 多阶段机关（新） | 1 | **3** | 0（另保留既有 2 套单阶） | 3 | `XII-02` 3 阶、`XII-05` 3 阶、`XII-08` 4 阶 |
| 守关 Boss 专属机制 | 1 | **3** | 3 个 Boss 实体复用 | 3 套差异化阶段机制 | 接入真实 `bossPhaseEngine` 在线/离线结算 |
| 收藏遗物 | 3 | **9** | 0 | 9 | `XII-C01..XII-C09`，零背包占用、不可售弃 |
| 收藏成就 | 1 (+1 综合) | **4** | 0 | 4 | 3 区域成就 + 1 三通道综合成就，真实发奖 |

---

## 3. DESIGN-A / B / C｜三篇九张地图详细剧情与玩法总览

### 3.1 第一篇《魂河·万魂逆流》（神魂汇聚与转运）
- **XII-01 万魂渡口**（入门与辨识）：主线观测渡口黑雾倒吸残魂（复用 `node_v12_m01_ferry_anomaly`）；独立支线《无人归来的渡口》串联无主古渡船、失落引魂灯与渡者遗留魂印，揭示部分亡魂并非自然归墟，而是被未知外力强行牵引；隐藏事件《仍记得故乡的人》提供“安抚 / 询问 / 静观”三选一分支，均产出剧情记录与铜币/材料，且不锁死核心遗物【残缺引魂灯】；可重复节点“沉魂砂浅滩”稳定采集 `mat_v12_soul_sand`。
- **XII-02 九曲沉魂河**（方向校准与纪元记忆）：主线观测九曲魂流（复用 `node_v12_m02_wushi_sword_trace`）并破解 3 阶段主线机关【九曲回流阵】；独立支线《被遗忘的纪元》借纪元残响石与三纪元魂流对照，证实神魂异常消失已在多个纪元周期重演，获遗物【九曲魂纹石】；隐藏事件“逆流孤岛”记录试图以阵法自救的残魂遗刻；可重复节点“残魂凝聚区”产出 `mat_v12_soul_sand` 与低概率 `mat_v12_primordial_l1_fragment`。
- **XII-03 逆流古阵渊**（古阵解析与守关战）：主线完成逆流古阵观测（复用 `node_v12_m03_counterflow_array` + 既有 `puz_v12_soul_counterflow_array`）与新增“古阵控制枢纽”压制节点；独立支线《逆流而上的人》通过镇魂碑残片与逆行者的最终记录还原古代修士逆溯魂河的轨迹，获遗物【逆流镇魂碑】并解锁守关战前“镇魂稳神”收益；隐藏事件“深渊中的逆行者”记录其最后警示；守关 Boss **魂河守御仙帝**（`v12_boss_soul_river_emperor`）实装三阶段机制【万魂归流】。

### 3.2 第二篇《天帝葬坑·万帝沉眠》（帝级遗骸收容与转化）
- **XII-04 葬帝荒原**（帝尸调查与鉴别）：主线调查帝尸异常（复用 `node_v12_m04_tomb_survey`）；独立支线《没有名字的帝者》借无名葬碑、帝骨沉积区与古代帝战残痕，拼合一名原创古代无名仙帝守护界域、拒绝堕化的生平，获遗物【无名帝碑拓片】；隐藏事件“未被侵染的遗骸”提供纯粹帝道共鸣（不涉及原著人物）；可重复节点“葬土沉积层”采集 `mat_v12_burial_iron`。
- **XII-05 万帝沉眠陵**（古棺鉴别与封印）：主线调查沉眠古棺（复用 `node_v12_m05_illusion_guard`）并破解 3 阶段主线机关【三棺封印阵】（寂灭之棺保持封存、回生之棺阻断回流、黑祭之棺切断祭祀连接）；独立支线《棺中最后的声音》借古棺祭文与沉眠陵封棺记录倾听沉眠古帝临终嘱托，获遗物【沉眠古棺祭文】；隐藏事件“被封存的帝念”留存镇压黑祭之棺的古法提示；可重复节点“沉眠棺群外围”采集 `mat_v12_burial_iron` 与低概率 `mat_v12_primordial_l1_fragment`。
- **XII-06 黑棺献祭窟**（祭阵阻断与复苏战）：主线完成黑棺献祭阵调查（复用 `node_v12_m06_duande_counsel`）与新增“回生祭阵枢纽”断流节点；独立支线《黑棺之外》调查帝尸封禁遗迹与祭阵力量去向，确认部分帝级精华被持续外输至未知深处，获遗物【黑棺封禁残印】并解锁守关战前“断流压制”收益；隐藏事件“祭阵之外的空棺”揭示已有古棺提前迁离；守关 Boss **葬坑守棺仙帝**（`v12_boss_tomb_coffin_emperor`）实装三阶段机制【帝尸回生】。

### 3.3 第三篇《四极浮土·天地镇锁》（空间锚定与法则维系）
- **XII-07 东极沉星土**（法则稳定度观测）：主线观测东极法则（复用 `node_v12_m07_east_pole_flow`）；独立支线《永不坠落的星辰》借沉星遗迹、古代定界碑与沉星阵纹复原，查明浮土星辰并非坠落而是被改写为空间锚点，获遗物【东极定界石】；隐藏事件“不动之星”观测唯一未受牵引的古星核；可重复节点“沉星矿层”采集 `mat_v12_star_vein_gold`。
- **XII-08 四极断界原**（空间断层与坐标校准）：主线调查断界坐标（复用 `node_v12_m08_epoch_warning`）并破解 4 阶段主线机关【四极坐标阵】（东极定位、南极维系、西极阻隔、北极归流，支持分次完成与持久化）；独立支线《断界之外》借破碎界碑与失落界域坐标证实断界彼端曾有独立古界，获遗物【断界古碑残片】；隐藏事件“夹层中的遗迹”记录空间缝隙内的残缺星图；可重复节点“界域裂隙”采集 `mat_v12_star_vein_gold` 与低概率 `mat_v12_primordial_l1_fragment`。
- **XII-09 镇狱天柱渊**（镇锁解析与三通道合流）：主线完成天柱镇锁调查（复用 `node_v12_m09_sever_four_chains` + 既有 `puz_v12_four_poles_chains`）与新增“四极法则枢纽”拆解节点；独立支线《天柱尽头的坐标》借天柱阵纹遗刻与天柱镇锁历史记录定位四极合流指向，获遗物【四极天柱阵图】并解锁守关战前“定界稳阵”收益；隐藏事件“四极之外的坐标”留存指向高原外围边界的异常读数；守关 Boss **四极镇狱仙帝**（`v12_boss_four_poles_emperor`）实装三阶段机制【四极镇狱】。

---

## 4. DESIGN-D｜54 个探索节点完整注册规格总表

### 4.1 公共约束说明（适用于下表全部 54 行）
为保证 54 行总表紧凑可读且 22 项字段无一遗漏，先冻结 5 项公共底层契约并在逐行表中标注特例：
- **持久化方式（字段 19）**：非重复节点写入 `state.exploration.completedNodes[]` 与 `state.lore.plotFlags[]`；可重复节点写入 `completedNodes[]`（首次）+ `state.exploration.repeatableCooldowns[nodeId]`（冷却时间戳）；机关节点同步写入 `state.exploration.puzzles[puzzleId]`。
- **防重复领奖保护（字段 20）**：非重复节点在 `completeExplorationNode` 严格执行 `if (alreadyDone && !node.repeatable) return { ok: false }`；可重复节点在 `alreadyDone === true` 时仅发放 `repeatRewards`（严禁包含 `plotFlags`、`randomStatBonusPct`、遗物或道痕）并校验 `now >= cooldownUntil`。
- **旧档兼容策略（字段 21）**：9 个复用节点保留原 ID 与已完成状态；6 个新增主线节点对已完成对应通道（`flag_v12_ch1/2/3_channel_complete`）或已解锁 `XII-10` 的旧档不构成回溯锁图（详见第 11 节）；45 个新增节点均允许旧档自由补做。
- **在线与离线支持（字段 18）**：`timed_observation` 支持在线读条与离线单次收尾（`offlineSystem.ts` 既有定时探索结算）；`puzzle_trial` 与 `npc_dialogue` 仅限在线交互（严禁离线自动破机关）；`repeatable` 节点支持在线手动/单次定时结算，不支持离线无限循环挂机（详见第 10 节）。
- **权威权限/研究/道痕影响（字段 22）**：9 个复用主线节点保持既有道痕/研究归属（总计 9 点道痕，已在 72 条正式表内）；**45 个新增节点全部为 `道痕+0 / 研究+0% / 权限前置=无`**（仅新增机关与枢纽节点提供对应守关 Boss 战前机制削弱）。

### 4.2 第一篇·魂河 18 节点注册规格表（XII-01 ~ XII-03）

| # | 建议注册 ID (1) | 显示名称 (2) | 地图 (3) | 类型 (4) | 复用/新增 (5) | 解锁/前置任务/前置旗标 (6-8) | 行为与耗时 (9-10) | 完成条件 (11) | 首次奖励 / 重复奖励 (12-13) | 剧情摘要 (14) | 关联任务/机关/Boss (15-17) | 在离线与权威影响 (18,22) |
| :-: | --- | --- | :-: | :-: | :-: | --- | --- | --- | --- | --- | --- | --- |
| 1 | `node_v12_m01_ferry_anomaly` | 渡口魂流观测 | XII-01 | 主线 | **复用** | `XII-01`解锁 / `q_v12_ch1_01` / 无 | `timed_observation` / 2s | 观测完毕 | 150万铜+沉魂砂×2+`flag_v12_m01_ferry_checked` / 无 | 黑雾倒吸渡口残魂，流向直指河底深处。 | `q_v12_ch1_01` / 无 / 无 | 在离线单次；既有道痕+1 |
| 2 | `node_v12_m01_abandoned_ferry` | 无主古渡船 | XII-01 | 支线 | 新增 | `XII-01`解锁 / 无 / `flag_v12_m01_ferry_checked` | `timed_observation` / 4s | 勘查渡船 | 80万铜+沉魂砂×2+`flag_v12_m01_ferry_boat_inspected` / 无 | 船舷刻满失踪摆渡人的焦急记号。 | `q_v12_side_m01_unreturned_ferry` / 无 / 无 | 在离线单次；零权威增量 |
| 3 | `node_v12_m01_lost_soul_lantern` | 失落的引魂灯 | XII-01 | 支线 | 新增 | `XII-01`解锁 / `q_v12_side_m01` / `flag_v12_m01_ferry_boat_inspected` | `timed_observation` / 5s | 修复灯芯 | 100万铜+沉魂砂×2+`flag_v12_m01_lantern_repaired` / 无 | 灯火重燃，照出被强行牵引的亡魂轨迹。 | `q_v12_side_m01_unreturned_ferry` / 无 / 无 | 在离线单次；零权威增量 |
| 4 | `node_v12_m01_ferryman_soul_imprint` | 渡者遗留的魂印 | XII-01 | 支线(补) | 新增 | `XII-01`解锁 / `q_v12_side_m01` / `flag_v12_m01_lantern_repaired` | `investigate` / 即时 | 读取遗言 | 120万铜+`flag_v12_m01_ferryman_testament` / 无 | 渡者临终留印：魂河并非归墟，而是转运通道。 | `q_v12_side_m01_unreturned_ferry` / 机关线索A / 无 | 仅在线；零权威增量 |
| 5 | `node_v12_m01_nameless_remnant` | 无名残魂 | XII-01 | 隐藏 | 新增 | `XII-01`解锁 / 无 / `flag_v12_m01_ferry_checked` | `npc_dialogue`（3分支） / 即时 | 任选安抚/询问/静观 | 150万铜+沉魂砂×3+`flag_v12_hid_m01_homeland_done` / 无 | 隐藏事件《仍记得故乡的人》，三分支均不锁遗物。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 6 | `node_v12_m01_soul_sand_shoal` | 沉魂砂浅滩 | XII-01 | 可重复 | 新增 | `XII-01`解锁 / 无 / `flag_v12_m01_ferry_checked` | `timed_observation` / 15s (CD 60s) | 完成采集 | 首:80万铜+沉魂砂×3 / 复:35万铜+沉魂砂×2~3(候) | 潮汐退去后显露的沉魂砂沉积浅滩。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |
| 7 | `node_v12_m02_wushi_sword_trace` | 九曲魂流观测（无始剑痕） | XII-02 | 主线 | **复用** | `XII-02`解锁 / `q_v12_ch1_02` / 无 | `timed_observation` / 2s | 观测完毕 | 150万铜+`flag_v12_sage_wushi_mark`+`flag_v12_m02_flow_verified` / 无 | 河道九折处残存古帝剑痕，勉强挡住部分逆流。 | `q_v12_ch1_02` / 机关线索B / 无 | 在离线单次；既有道痕+1 |
| 8 | `node_v12_m02_jiuqu_return_array` | 沉魂回流阵 | XII-02 | 主线(机) | 新增 | `XII-02`解锁 / `q_v12_ch1_02` / `flag_v12_m02_flow_verified` | `puzzle_trial` / 多阶在线 | 破3阶段机关 | 200万铜+沉魂砂×3+`flag_v12_puz_m02_jiuqu_cleared` / 无 | 校准引魂/沉魂/逆流三阵眼，削弱守关护盾。 | `q_v12_ch1_02`(深化) / `puz_v12_m02_jiuqu_return_array` / 魂河Boss削弱 | 仅在线；零权威增量 |
| 9 | `node_v12_m02_epoch_echo_stone` | 纪元残响石 | XII-02 | 支线 | 新增 | `XII-02`解锁 / 无 / `flag_v12_m02_flow_verified` | `timed_observation` / 5s | 录存残响 | 100万铜+沉魂砂×2+`flag_v12_m02_epoch_echo_logged` / 无 | 残响石内封存着三个不同纪元的失魂呼救。 | `q_v12_side_m02_forgotten_epoch` / 机关线索C / 无 | 在离线单次；零权威增量 |
| 10 | `node_v12_m02_three_epoch_flow_compare` | 三纪元魂流对照 | XII-02 | 支线(补) | 新增 | `XII-02`解锁 / `q_v12_side_m02` / `flag_v12_m02_epoch_echo_logged` | `timed_observation` / 6s | 完成对照 | 120万铜+L1碎片×1+`flag_v12_m02_epoch_flow_compared` / 无 | 对比三纪元流向，证实收割周期高度一致。 | `q_v12_side_m02_forgotten_epoch` / 无 / 无 | 在离线单次；零权威增量 |
| 11 | `node_v12_m02_counterflow_islet` | 逆流孤岛 | XII-02 | 隐藏 | 新增 | `XII-02`解锁 / 无 / `flag_v12_puz_m02_jiuqu_cleared` | `investigate` / 即时 | 登岛探查 | 160万铜+沉魂砂×3+`flag_v12_hid_m02_islet_done` / 无 | 孤岛阵碑刻着前代修士抵御魂流消解的短诗。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 12 | `node_v12_m02_remnant_cluster` | 残魂凝聚区 | XII-02 | 可重复 | 新增 | `XII-02`解锁 / 无 / `flag_v12_m02_flow_verified` | `timed_observation` / 18s (CD 75s) | 采集残砂 | 首:90万铜+沉魂砂×3 / 复:45万铜+沉魂砂×2~3+L1概率(候) | 九曲回旋处积聚的浓密魂砂与微弱污染碎屑。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |
| 13 | `node_v12_m03_counterflow_array` | 逆流古阵观测 | XII-03 | 主线 | **复用** | `XII-03`解锁 / `q_v12_ch1_03` / 无 | `puzzle_trial`（既有单阶） / 在线 | 破既有单阶阵 | 150万铜+`flag_v12_m03_array_cleared` / 无 | 既有逆流古阵渊主阵眼观测与破解。 | `q_v12_ch1_03` / `puz_v12_soul_counterflow_array` / 无 | 仅在线；既有道痕+1(+1谜题) |
| 14 | `node_v12_m03_array_control_hub` | 古阵控制枢纽 | XII-03 | 主线 | 新增 | `XII-03`解锁 / `q_v12_ch1_03` / `flag_v12_m03_array_cleared` | `timed_observation` / 6s | 切断分流枢纽 | 180万铜+沉魂砂×3+`flag_v12_m03_hub_suppressed` / 无 | 强行压制古阵渊中枢，削弱守御仙帝万魂护盾。 | `q_v12_ch1_03`(深化) / 无 / 魂河Boss削弱 | 在离线单次；零权威增量 |
| 15 | `node_v12_m03_soul_stele_shard` | 镇魂碑残片 | XII-03 | 支线 | 新增 | `XII-03`解锁 / 无 / `flag_v12_m03_array_cleared` | `timed_observation` / 5s | 收集碑片 | 110万铜+沉魂砂×2+`flag_v12_m03_stele_shard_found` / 无 | 残碑铭文记载了稳固神魂抵抗侵袭的法门。 | `q_v12_side_m03_upstream_walker` / 无 / 战前准备前置 | 在离线单次；零权威增量 |
| 16 | `node_v12_m03_walker_final_record` | 逆行者的最终记录 | XII-03 | 支线(补) | 新增 | `XII-03`解锁 / `q_v12_side_m03` / `flag_v12_m03_stele_shard_found` | `investigate` / 即时 | 破译遗录 | 140万铜+L1碎片×1+`flag_v12_m03_walker_record_read` / 无 | 古代逆行者止步于古阵渊前，留下破盾要点。 | `q_v12_side_m03_upstream_walker` / 无 / 魂河Boss支线削弱 | 仅在线；零权威增量 |
| 17 | `node_v12_m03_abyss_upstream_walker` | 深渊中的逆行者 | XII-03 | 隐藏 | 新增 | `XII-03`解锁 / 无 / `flag_v12_m03_hub_suppressed` | `npc_dialogue` / 即时 | 与残影对话 | 180万铜+清源稳神丹×1+`flag_v12_hid_m03_walker_done` / 无 | 深渊边沿一缕不灭残影向后来者致意。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 18 | `node_v12_m03_array_rune_residue` | 魂河阵纹残留 | XII-03 | 可重复 | 新增 | `XII-03`解锁 / 无 / `flag_v12_m03_array_cleared` | `timed_observation` / 20s (CD 90s) | 收集阵屑 | 首:100万铜+沉魂砂×3 / 复:55万铜+沉魂砂×3+L1概率(候) | 古阵溃散后不断析出的沉魂砂与阵纹微屑。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |

### 4.3 第二篇·天帝葬坑 18 节点注册规格表（XII-04 ~ XII-06）

| # | 建议注册 ID (1) | 显示名称 (2) | 地图 (3) | 类型 (4) | 复用/新增 (5) | 解锁/前置任务/前置旗标 (6-8) | 行为与耗时 (9-10) | 完成条件 (11) | 首次奖励 / 重复奖励 (12-13) | 剧情摘要 (14) | 关联任务/机关/Boss (15-17) | 在离线与权威影响 (18,22) |
| :-: | --- | --- | :-: | :-: | :-: | --- | --- | --- | --- | --- | --- | --- |
| 19 | `node_v12_m04_tomb_survey` | 帝尸异常调查 | XII-04 | 主线 | **复用** | `XII-04`解锁 / `q_v12_ch2_01` / 无 | `timed_observation` / 2s | 调查完毕 | 150万铜+葬土玄铁×2+`flag_v12_m04_tomb_surveyed` / 无 | 荒原帝尸并未自然腐朽，反而呈现被收容转化迹象。 | `q_v12_ch2_01` / 无 / 无 | 在离线单次；既有道痕+1 |
| 20 | `node_v12_m04_nameless_tomb_stele` | 无名葬碑 | XII-04 | 支线 | 新增 | `XII-04`解锁 / 无 / `flag_v12_m04_tomb_surveyed` | `timed_observation` / 4s | 拓印残碑 | 90万铜+葬土玄铁×2+`flag_v12_m04_stele_rubbed` / 无 | 残碑刻意抹去了帝号，仅留守土不退四字。 | `q_v12_side_m04_nameless_emperor` / 无 / 无 | 在离线单次；零权威增量 |
| 21 | `node_v12_m04_emperor_bone_deposit` | 帝骨沉积区 | XII-04 | 支线 | 新增 | `XII-04`解锁 / `q_v12_side_m04` / `flag_v12_m04_stele_rubbed` | `timed_observation` / 5s | 鉴别遗骨 | 110万铜+葬土玄铁×2+`flag_v12_m04_bones_identified` / 无 | 辨识原创古帝战甲与断戟，确认为自封防堕者。 | `q_v12_side_m04_nameless_emperor` / 机关线索A / 无 | 在离线单次；零权威增量 |
| 22 | `node_v12_m04_ancient_war_scars` | 古代帝战残痕 | XII-04 | 支线(补) | 新增 | `XII-04`解锁 / `q_v12_side_m04` / `flag_v12_m04_bones_identified` | `investigate` / 即时 | 还原生平 | 130万铜+`flag_v12_m04_emperor_life_restored` / 无 | 拼合无名古帝生平，明确葬坑实为收容转化场。 | `q_v12_side_m04_nameless_emperor` / 无 / 无 | 仅在线；零权威增量 |
| 23 | `node_v12_m04_untainted_remains` | 未被侵染的遗骸 | XII-04 | 隐藏 | 新增 | `XII-04`解锁 / 无 / `flag_v12_m04_tomb_surveyed` | `npc_dialogue` / 即时 | 礼敬遗骸 | 160万铜+葬土玄铁×3+`flag_v12_hid_m04_untainted_done` / 无 | 一具以纯粹道火自焚防侵染的原创无名古帝遗骸。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 24 | `node_v12_m04_burial_soil_stratum` | 葬土沉积层 | XII-04 | 可重复 | 新增 | `XII-04`解锁 / 无 / `flag_v12_m04_tomb_surveyed` | `timed_observation` / 15s (CD 60s) | 采集玄铁 | 首:90万铜+葬土玄铁×3 / 复:40万铜+葬土玄铁×2~3(候) | 帝血浸染亿万年而成的葬土玄铁浅层矿脉。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |
| 25 | `node_v12_m05_illusion_guard` | 沉眠古棺调查 | XII-05 | 主线 | **复用** | `XII-05`解锁 / `q_v12_ch2_02` / 无 | `timed_observation` / 2s | 调查完毕 | 150万铜+`flag_v12_m05_illusion_resisted` / 无 | 探查万帝沉眠陵棺群，辨别三类截然不同的古棺状态。 | `q_v12_ch2_02` / 机关线索B / 无 | 在离线单次；既有道痕+1 |
| 26 | `node_v12_m05_three_coffin_seal` | 三棺封印阵 | XII-05 | 主线(机) | 新增 | `XII-05`解锁 / `q_v12_ch2_02` / `flag_v12_m05_illusion_resisted` | `puzzle_trial` / 多阶在线 | 破3阶段机关 | 220万铜+葬土玄铁×3+`flag_v12_puz_m05_coffins_sealed` / 无 | 依证据分别处置寂灭/回生/黑祭三棺，削弱守棺复苏。 | `q_v12_ch2_02`(深化) / `puz_v12_m05_three_coffin_seal` / 葬坑Boss削弱 | 仅在线；零权威增量 |
| 27 | `node_v12_m05_coffin_eulogy` | 古棺祭文 | XII-05 | 支线 | 新增 | `XII-05`解锁 / 无 / `flag_v12_m05_illusion_resisted` | `timed_observation` / 5s | 译读祭文 | 110万铜+葬土玄铁×2+`flag_v12_m05_eulogy_decoded` / 无 | 祭文揭露部分古棺并非自然入殓，而是被外力封存。 | `q_v12_side_m05_last_voice_in_coffin` / 机关线索C / 无 | 在离线单次；零权威增量 |
| 28 | `node_v12_m05_mausoleum_seal_log` | 沉眠陵封棺记录 | XII-05 | 支线(补) | 新增 | `XII-05`解锁 / `q_v12_side_m05` / `flag_v12_m05_eulogy_decoded` | `timed_observation` / 6s | 核对封棺录 | 130万铜+L1碎片×1+`flag_v12_m05_seal_log_checked` / 无 | 封棺录标明了三类古棺的正确压制与断流手法。 | `q_v12_side_m05_last_voice_in_coffin` / 无 / 无 | 在离线单次；零权威增量 |
| 29 | `node_v12_m05_sealed_emperor_will` | 被封存的帝念 | XII-05 | 隐藏 | 新增 | `XII-05`解锁 / 无 / `flag_v12_puz_m05_coffins_sealed` | `npc_dialogue` / 即时 | 承接帝念 | 170万铜+葬土玄铁×3+`flag_v12_hid_m05_will_done` / 无 | 一缕清醒帝念警示黑棺窟的回生祭阵尚未停歇。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 30 | `node_v12_m05_coffin_periphery` | 沉眠棺群外围 | XII-05 | 可重复 | 新增 | `XII-05`解锁 / 无 / `flag_v12_m05_illusion_resisted` | `timed_observation` / 18s (CD 75s) | 采集外围材 | 首:100万铜+葬土玄铁×3 / 复:50万铜+葬土玄铁×2~3+L1概率(候) | 棺群外围剥落的封棺铁屑与微弱污染尘埃。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |
| 31 | `node_v12_m06_duande_counsel` | 黑棺献祭阵（段德示警） | XII-06 | 主线 | **复用** | `XII-06`解锁 / `q_v12_ch2_03` / 无 | `npc_dialogue` / 即时 | 与段德残影对话 | 150万铜+`flag_v12_sage_duande_mark`+`flag_v12_m06_altar_broken` / 无 | 段德残影点破黑棺献祭窟正在抽取帝尸余温。 | `q_v12_ch2_03` / 无 / 无 | 仅在线；既有道痕+1 |
| 32 | `node_v12_m06_revival_altar_hub` | 回生祭阵枢纽 | XII-06 | 主线 | 新增 | `XII-06`解锁 / `q_v12_ch2_03` / `flag_v12_m06_altar_broken` | `timed_observation` / 6s | 阻断回生脉 | 200万铜+葬土玄铁×3+`flag_v12_m06_revival_hub_cut` / 无 | 斩断祭阵外围输液支脉，削弱守棺仙帝回生比例。 | `q_v12_ch2_03`(深化) / 无 / 葬坑Boss削弱 | 在离线单次；零权威增量 |
| 33 | `node_v12_m06_emperor_seal_ruins` | 帝尸封禁遗迹 | XII-06 | 支线 | 新增 | `XII-06`解锁 / 无 / `flag_v12_m06_altar_broken` | `timed_observation` / 5s | 查勘封禁阵 | 120万铜+葬土玄铁×2+`flag_v12_m06_seal_ruins_checked` / 无 | 封禁遗迹显示多具古棺的能量被定向抽离。 | `q_v12_side_m06_beyond_black_coffin` / 无 / 战前准备前置 | 在离线单次；零权威增量 |
| 34 | `node_v12_m06_altar_power_outflow` | 祭阵力量去向 | XII-06 | 支线(补) | 新增 | `XII-06`解锁 / `q_v12_side_m06` / `flag_v12_m06_seal_ruins_checked` | `investigate` / 即时 | 追踪去向 | 150万铜+L1碎片×1+`flag_v12_m06_outflow_traced` / 无 | 确认力量流向未知深处，并掌握压制局部回生的诀窍。 | `q_v12_side_m06_beyond_black_coffin` / 无 / 葬坑Boss支线削弱 | 仅在线；零权威增量 |
| 35 | `node_v12_m06_empty_coffin_outside` | 祭阵之外的空棺 | XII-06 | 隐藏 | 新增 | `XII-06`解锁 / 无 / `flag_v12_m06_revival_hub_cut` | `investigate` / 即时 | 查验空棺 | 190万铜+清源稳神丹×1+`flag_v12_hid_m06_empty_coffin_done` / 无 | 一口完好无损却早已空置的古棺，内壁刻有外移坐标。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 36 | `node_v12_m06_black_coffin_residue` | 黑棺残留物 | XII-06 | 可重复 | 新增 | `XII-06`解锁 / 无 / `flag_v12_m06_altar_broken` | `timed_observation` / 20s (CD 90s) | 收集残铁 | 首:110万铜+葬土玄铁×3 / 复:60万铜+葬土玄铁×3+L1概率(候) | 献祭窟边缘凝结的葬土玄铁块与黑雾碎屑。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |

### 4.4 第三篇·四极浮土 18 节点注册规格表（XII-07 ~ XII-09）

| # | 建议注册 ID (1) | 显示名称 (2) | 地图 (3) | 类型 (4) | 复用/新增 (5) | 解锁/前置任务/前置旗标 (6-8) | 行为与耗时 (9-10) | 完成条件 (11) | 首次奖励 / 重复奖励 (12-13) | 剧情摘要 (14) | 关联任务/机关/Boss (15-17) | 在离线与权威影响 (18,22) |
| :-: | --- | --- | :-: | :-: | :-: | --- | --- | --- | --- | --- | --- | --- |
| 37 | `node_v12_m07_east_pole_flow` | 东极法则观测 | XII-07 | 主线 | **复用** | `XII-07`解锁 / `q_v12_ch3_01` / 无 | `timed_observation` / 2s | 观测完毕 | 150万铜+沉星地脉金×2+`flag_v12_m07_east_mapped` / 无 | 东极浮土星辰法则呈人工锚定特征，牵引周天坐标。 | `q_v12_ch3_01` / 无 / 无 | 在离线单次；既有道痕+1 |
| 38 | `node_v12_m07_sunken_star_ruins` | 沉星遗迹 | XII-07 | 支线 | 新增 | `XII-07`解锁 / 无 / `flag_v12_m07_east_mapped` | `timed_observation` / 4s | 勘测遗迹 | 100万铜+沉星地脉金×2+`flag_v12_m07_star_ruins_checked` / 无 | 遗迹星轨铭文记录着浮土被改作空间锚的始末。 | `q_v12_side_m07_unfalling_star` / 无 / 无 | 在离线单次；零权威增量 |
| 39 | `node_v12_m07_ancient_boundary_stele` | 古代定界碑 | XII-07 | 支线 | 新增 | `XII-07`解锁 / `q_v12_side_m07` / `flag_v12_m07_star_ruins_checked` | `timed_observation` / 5s | 校对碑文 | 120万铜+沉星地脉金×2+`flag_v12_m07_boundary_stele_read` / 无 | 定界碑标注了“东极定位”的原始基准方位。 | `q_v12_side_m07_unfalling_star` / 机关线索A / 无 | 在离线单次；零权威增量 |
| 40 | `node_v12_m07_star_rune_restore` | 沉星阵纹复原 | XII-07 | 支线(补) | 新增 | `XII-07`解锁 / `q_v12_side_m07` / `flag_v12_m07_boundary_stele_read` | `investigate` / 即时 | 复原阵纹 | 140万铜+`flag_v12_m07_star_rune_restored` / 无 | 复原沉星古纹，确认东极锚点曾用来抵御空间崩塌。 | `q_v12_side_m07_unfalling_star` / 无 / 无 | 仅在线；零权威增量 |
| 41 | `node_v12_m07_immovable_star` | 不动之星 | XII-07 | 隐藏 | 新增 | `XII-07`解锁 / 无 / `flag_v12_m07_east_mapped` | `investigate` / 即时 | 观测星核 | 170万铜+沉星地脉金×3+`flag_v12_hid_m07_star_done` / 无 | 唯一抗拒牵引的微光星核，记录着远古定界誓言。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 42 | `node_v12_m07_sunken_star_ore` | 沉星矿层 | XII-07 | 可重复 | 新增 | `XII-07`解锁 / 无 / `flag_v12_m07_east_mapped` | `timed_observation` / 15s (CD 60s) | 采集星金 | 首:100万铜+沉星地脉金×3 / 复:45万铜+沉星地脉金×2~3(候) | 沉星碎裂处析出的高纯度沉星地脉金矿层。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |
| 43 | `node_v12_m08_epoch_warning` | 断界坐标调查 | XII-08 | 主线 | **复用** | `XII-08`解锁 / `q_v12_ch3_02` / 无 | `timed_observation` / 2s | 调查完毕 | 150万铜+`flag_v12_m08_warning_seen` / 无 | 断界原空间裂谷密布，四极坐标呈系统性偏移。 | `q_v12_ch3_02` / 机关线索B / 无 | 在离线单次；既有道痕+1 |
| 44 | `node_v12_m08_four_poles_coord_array` | 四极坐标阵 | XII-08 | 主线(机) | 新增 | `XII-08`解锁 / `q_v12_ch3_02` / `flag_v12_m08_warning_seen` | `puzzle_trial` / 4阶在线 | 破4阶段机关 | 250万铜+沉星地脉金×3+`flag_v12_puz_m08_coords_calibrated` / 无 | 依次校准东/南/西/北四极阵位，削弱镇狱仙帝压制。 | `q_v12_ch3_02`(深化) / `puz_v12_m08_four_poles_coord_array` / 四极Boss削弱 | 仅在线；零权威增量 |
| 45 | `node_v12_m08_shattered_boundary_stele` | 破碎界碑 | XII-08 | 支线 | 新增 | `XII-08`解锁 / 无 / `flag_v12_m08_warning_seen` | `timed_observation` / 5s | 拼合界碑 | 120万铜+沉星地脉金×2+`flag_v12_m08_broken_stele_read` / 无 | 碎碑记载着南极维系与西极阻隔的古老刻度。 | `q_v12_side_m08_beyond_broken_plain` / 机关线索C / 无 | 在离线单次；零权威增量 |
| 46 | `node_v12_m08_lost_realm_coords` | 失落界域坐标 | XII-08 | 支线(补) | 新增 | `XII-08`解锁 / `q_v12_side_m08` / `flag_v12_m08_broken_stele_read` | `timed_observation` / 6s | 推演坐标 | 140万铜+L1碎片×1+`flag_v12_m08_lost_coords_mapped` / 无 | 还原断界彼端失落古界残存坐标，证实外围空间被重编。 | `q_v12_side_m08_beyond_broken_plain` / 无 / 无 | 在离线单次；零权威增量 |
| 47 | `node_v12_m08_rift_interlayer_ruins` | 夹层中的遗迹 | XII-08 | 隐藏 | 新增 | `XII-08`解锁 / 无 / `flag_v12_puz_m08_coords_calibrated` | `investigate` / 即时 | 探查夹层 | 180万铜+沉星地脉金×3+`flag_v12_hid_m08_interlayer_done` / 无 | 空间夹层封存着一块未受污染的古界星图碎片。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 48 | `node_v12_m08_domain_rift` | 界域裂隙 | XII-08 | 可重复 | 新增 | `XII-08`解锁 / 无 / `flag_v12_m08_warning_seen` | `timed_observation` / 18s (CD 75s) | 采集裂隙材 | 首:110万铜+沉星地脉金×3 / 复:55万铜+沉星地脉金×2~3+L1概率(候) | 裂隙边缘周期性喷吐的地脉金砂与空间碎屑。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |
| 49 | `node_v12_m09_sever_four_chains` | 天柱镇锁调查 | XII-09 | 主线 | **复用** | `XII-09`解锁 / `q_v12_ch3_03` / 无 | `puzzle_trial`（既有单阶） / 在线 | 破既有单阶锁 | 150万铜+`flag_v12_sage_four_poles_mark`+`flag_v12_m09_chains_cut` / 无 | 既有镇狱天柱渊主锁链解封与调查。 | `q_v12_ch3_03` / `puz_v12_four_poles_chains` / 无 | 仅在线；既有道痕+1(+1谜题) |
| 50 | `node_v12_m09_four_poles_law_hub` | 四极法则枢纽 | XII-09 | 主线 | 新增 | `XII-09`解锁 / `q_v12_ch3_03` / `flag_v12_m09_chains_cut` | `timed_observation` / 6s | 泄压法则枢纽 | 220万铜+沉星地脉金×3+`flag_v12_m09_law_hub_vented` / 无 | 卸载天柱核心法则压制，削弱守关Boss护界减伤。 | `q_v12_ch3_03`(深化) / 无 / 四极Boss削弱 | 在离线单次；零权威增量 |
| 51 | `node_v12_m09_pillar_rune_carving` | 天柱阵纹遗刻 | XII-09 | 支线 | 新增 | `XII-09`解锁 / 无 / `flag_v12_m09_chains_cut` | `timed_observation` / 5s | 临摹阵纹 | 130万铜+沉星地脉金×2+`flag_v12_m09_pillar_carving_read` / 无 | 天柱底部的古老遗刻记录着四极合流的几何法门。 | `q_v12_side_m09_pillar_end_coords` / 无 / 战前准备前置 | 在离线单次；零权威增量 |
| 52 | `node_v12_m09_pillar_seal_history` | 天柱镇锁历史记录 | XII-09 | 支线(补) | 新增 | `XII-09`解锁 / `q_v12_side_m09` / `flag_v12_m09_pillar_carving_read` | `investigate` / 即时 | 归档历史 | 160万铜+L1碎片×1+`flag_v12_m09_seal_history_logged` / 无 | 查明四极原本用于定界，后被外力改作三道门户。 | `q_v12_side_m09_pillar_end_coords` / 无 / 四极Boss支线削弱 | 仅在线；零权威增量 |
| 53 | `node_v12_m09_coords_beyond_poles` | 四极之外的坐标 | XII-09 | 隐藏 | 新增 | `XII-09`解锁 / 无 / `flag_v12_m09_law_hub_vented` | `investigate` / 即时 | 解析远方坐标 | 200万铜+清源稳神丹×1+`flag_v12_hid_m09_beyond_done` / 无 | 四极坐标之外出现一处灰雾边境的微弱共振点。 | 独立隐藏 / 无 / 无 | 仅在线；零权威增量 |
| 54 | `node_v12_m09_pillar_law_residue` | 天柱法则残片 | XII-09 | 可重复 | 新增 | `XII-09`解锁 / 无 / `flag_v12_m09_chains_cut` | `timed_observation` / 20s (CD 90s) | 采集法则屑 | 首:120万铜+沉星地脉金×3 / 复:65万铜+沉星地脉金×3+L1概率(候) | 天柱锁链松动后周期落下的地脉金与微弱污染碎屑。 | 无 / 无 / 无 | 在线单次+CD；零权威增量 |

**数量核对**：魂河 `5主+7支+3隐+3复=18`，天帝葬坑 `5主+7支+3隐+3复=18`，四极浮土 `5主+7支+3隐+3复=18`，合计 **54 个节点（9 复用 + 45 新增）**，完全匹配冻结目标。

---

## 5. DESIGN-E｜主线任务深化与 9 项独立支线任务规格

### 5.1 既有 9 项主线任务深化方案（保留全部原 ID）
不新增主线任务 ID，仅在不破坏旧档已领奖记录的前提下，深化中后段 6 项主线任务的探索目标与剧情文本（前段 3 项 `ch1_01 / ch2_01 / ch3_01` 保持原目标并丰富引导文案）：
- `q_v12_ch1_02_jiu_qu_river`：在既有 `node_v12_m02_wushi_sword_trace` + 击杀诡异摆渡使基础上，增加目标“破译【九曲回流阵】（`node_v12_m02_jiuqu_return_array`）”。
- `q_v12_ch1_03_counterflow_abyss`：在既有 `node_v12_m03_counterflow_array` + 击败魂河守御仙帝基础上，增加目标“压制【古阵控制枢纽】（`node_v12_m03_array_control_hub`）”。
- `q_v12_ch2_02_emperor_mausoleum`：增加目标“完成【三棺封印阵】（`node_v12_m05_three_coffin_seal`）”。
- `q_v12_ch2_03_coffin_cavern`：增加目标“切断【回生祭阵枢纽】（`node_v12_m06_revival_altar_hub`）”。
- `q_v12_ch3_02_four_poles_plain`：增加目标“校准【四极坐标阵】（`node_v12_m08_four_poles_coord_array`）”。
- `q_v12_ch3_03_prison_pillar`：增加目标“泄压【四极法则枢纽】（`node_v12_m09_four_poles_law_hub`）”。
- **旧档保护**：已处于 `status === 'claimed'` 的旧主线任务绝不回退状态，详见第 11 节。

### 5.2 9 项新增独立支线任务详细规格表
**硬性边界**：9 项支线全部为 `type: 'side'`，**均不作为主线前置、P0–P10 前置、三通道合流条件、道痕 150 来源、三研究 100% 来源或真结局条件**；全部支持后期（含 P10 与真结局后）随时返回补做；全部受 `state.quests[questId].status === 'claimed'` 唯一领奖保护与 `checkGlobalSaveWriteAccess` 坏结局只读锁保护。

| 建议正式 ID | 任务名 & 地图 | 接取方式 & 前置 | 分阶段目标与判定 | 奖励建议（候选） | 唯一收藏遗物 | 隐藏关联 / Boss战前收益 |
| --- | --- | --- | --- | --- | --- | --- |
| `q_v12_side_m01_unreturned_ferry` | 《无人归来的渡口》（XII-01） | 地图面板/调查 `node_v12_m01_abandoned_ferry` 触发；前置 `flag_v12_m01_ferry_checked` | 1. 勘查无主古渡船 → 2. 修复失落引魂灯 → 3. 读取渡者遗留魂印 | 300万铜 + 沉魂砂×4 | `XII-C01` 【残缺引魂灯】 | 独立于隐藏事件（互不锁死） / 无 |
| `q_v12_side_m02_forgotten_epoch` | 《被遗忘的纪元》（XII-02） | 调查 `node_v12_m02_epoch_echo_stone` 触发；前置 `flag_v12_m02_flow_verified` | 1. 录存纪元残响石 → 2. 完成三纪元魂流对照 | 350万铜 + 沉魂砂×4 + L1×1 | `XII-C02` 【九曲魂纹石】 | 独立 / 提供九曲机关线索 |
| `q_v12_side_m03_upstream_walker` | 《逆流而上的人》（XII-03） | 调查 `node_v12_m03_soul_stele_shard` 触发；前置 `flag_v12_m03_array_cleared` | 1. 收集镇魂碑残片 → 2. 破译逆行者的最终记录 | 400万铜 + 清源稳神丹×1 + `flag_v12_prep_soul_river_ready` | `XII-C03` 【逆流镇魂碑】 | 剧情呼应隐藏事件 / **魂河Boss战前减压** |
| `q_v12_side_m04_nameless_emperor` | 《没有名字的帝者》（XII-04） | 调查 `node_v12_m04_nameless_tomb_stele` 触发；前置 `flag_v12_m04_tomb_surveyed` | 1. 拓印无名葬碑 → 2. 鉴别帝骨沉积区 → 3. 还原古代帝战残痕 | 350万铜 + 葬土玄铁×4 | `XII-C04` 【无名帝碑拓片】 | 独立 / 无 |
| `q_v12_side_m05_last_voice_in_coffin` | 《棺中最后的声音》（XII-05） | 调查 `node_v12_m05_coffin_eulogy` 触发；前置 `flag_v12_m05_illusion_resisted` | 1. 译读古棺祭文 → 2. 核对沉眠陵封棺记录 | 400万铜 + 葬土玄铁×4 + L1×1 | `XII-C05` 【沉眠古棺祭文】 | 独立 / 提供三棺机关线索 |
| `q_v12_side_m06_beyond_black_coffin` | 《黑棺之外》（XII-06） | 调查 `node_v12_m06_emperor_seal_ruins` 触发；前置 `flag_v12_m06_altar_broken` | 1. 查勘帝尸封禁遗迹 → 2. 追踪祭阵力量去向 | 450万铜 + 清源稳神丹×1 + `flag_v12_prep_tomb_coffin_ready` | `XII-C06` 【黑棺封禁残印】 | 剧情呼应空棺隐藏 / **葬坑Boss战前减压** |
| `q_v12_side_m07_unfalling_star` | 《永不坠落的星辰》（XII-07） | 调查 `node_v12_m07_sunken_star_ruins` 触发；前置 `flag_v12_m07_east_mapped` | 1. 勘测沉星遗迹 → 2. 校对古代定界碑 → 3. 复原沉星阵纹 | 400万铜 + 沉星地脉金×4 | `XII-C07` 【东极定界石】 | 独立 / 提供东极坐标线索 |
| `q_v12_side_m08_beyond_broken_plain` | 《断界之外》（XII-08） | 调查 `node_v12_m08_shattered_boundary_stele` 触发；前置 `flag_v12_m08_warning_seen` | 1. 拼合破碎界碑 → 2. 推演失落界域坐标 | 450万铜 + 沉星地脉金×4 + L1×1 | `XII-C08` 【断界古碑残片】 | 独立 / 提供南西极坐标线索 |
| `q_v12_side_m09_pillar_end_coords` | 《天柱尽头的坐标》（XII-09） | 调查 `node_v12_m09_pillar_rune_carving` 触发；前置 `flag_v12_m09_chains_cut` | 1. 临摹天柱阵纹遗刻 → 2. 归档天柱镇锁历史记录 | 500万铜 + 清源稳神丹×1 + `flag_v12_prep_four_poles_ready` | `XII-C09` 【四极天柱阵图】 | 剧情呼应隐藏坐标 / **四极Boss战前减压** |

---

## 6. DESIGN-F｜三套多阶段机关完整规格（复用 `VOLUME12_PUZZLES`）

**底层复用验证**：`src/game/systems/explorationSystem.ts` 的 `submitPuzzleAttempt` 已原生支持多阶段 `stages[]`、`prog.currentStage` 跨切图/读档持久化、错误不重置且无限重试、`prog.solved` 幂等保护，且绝不会被离线自动破解。最小扩展仅需在 `PuzzleStageDefinition` 增加可选 `stageFlag?: string` 与 `wrongFeedback?: string`（便于阶段级提示与细粒度追踪）。

### 6.1 机关一：【九曲回流阵】（`puz_v12_m02_jiuqu_return_array`，XII-02，3 阶段）
- **绑定节点**：`node_v12_m02_jiuqu_return_array`
- **全部完成奖励**：200 万铜 + 沉魂砂×3 + `flag_v12_puz_m02_jiuqu_cleared`（联动：魂河守御仙帝万魂护体护盾系数与魂河侵袭降效显著削弱）。
- **重试与持久化**：答错仅返提示不扣血、不重置当前阶段；切图/重登保持 `currentStage`；`solved === true` 后幂等拦截。

| 阶段 ID | 阵眼 | 线索来源 | 题面与可选项 | 正确答案与推导依据 | 错误反馈 | 阶段旗标 |
| --- | --- | --- | --- | --- | --- | --- |
| `stg_jiuqu_1_guide` | 引魂阵眼 | `node_v12_m01_ferry_anomaly` + `node_v12_m02_wushi_sword_trace` | 判定神魂进入魂河的主牵引方向：A.顺流东归 / B.河底倒吸聚拢 / C.散逸虚空 / D.直冲天穹 | **B（河底倒吸聚拢）**；由渡口黑雾倒吸观测与无始剑痕阻截方向直接推导 | “阵纹轻震：渡口观测显示残魂并非顺流散逸，请重审渡口记录。” | `flag_v12_puz_m02_s1` |
| `stg_jiuqu_2_sink` | 沉魂阵眼 | `node_v12_m02_wushi_sword_trace` + `node_v12_m02_epoch_echo_stone` | 判定亡魂记忆开始消解的关键河段：A.渡口浅滩 / B.九曲回旋暗涡 / C.上游清泉 / D.岸边荒碑 | **B（九曲回旋暗涡）**；九曲剑痕处与残响石均指明记忆在九曲暗涡处被剥离 | “魂雾未散：记忆并非在渡口即刻消亡，请留意九曲回旋处的线索。” | `flag_v12_puz_m02_s2` |
| `stg_jiuqu_3_reverse` | 逆流阵眼 | `node_v12_m01_ferryman_soul_imprint` + 前两阶线索 | 判定经消解后的纯净神魂最终转运方向：A.原地消散 / B.返还诸天 / C.沿逆流古阵渊向深处输送 / D.沉入渡口砂层 | **C（沿逆流古阵渊向深处输送）**；三纪元失魂流向与渡者遗言共同指向古阵渊深处 | “阵眼反震：魂河并非终点，请结合逆流方向确认最终输送通道。” | `flag_v12_puz_m02_s3` |

### 6.2 机关二：【三棺封印阵】（`puz_v12_m05_three_coffin_seal`，XII-05，3 阶段）
- **绑定节点**：`node_v12_m05_three_coffin_seal`
- **全部完成奖励**：220 万铜 + 葬土玄铁×3 + `flag_v12_puz_m05_coffins_sealed`（联动：葬坑守棺仙帝黑棺回生回复比例与一阶段回复效率显著削弱）。
- **错误与安全保护**：答错仅返针对性提示并允许原阶段重试（**不触发强制不可退出战斗，绝不触发不可逆坏结局**，避免重复刷取额外掉落）。

| 阶段 ID | 对应古棺 | 线索来源 | 题面与可选项 | 正确答案与推导依据 | 错误反馈 | 阶段旗标 |
| --- | --- | --- | --- | --- | --- | --- |
| `stg_coffin_1_silent` | 寂灭之棺 | `node_v12_m05_illusion_guard` + `node_v12_m04_emperor_bone_deposit` | 面对毫无生机、完全沉寂的寂灭之棺应如何处置：A.强行开棺 / B.保持原状加固封存 / C.引流灌注 / D.焚毁棺椁 | **B（保持原状加固封存）**；沉眠陵调查表明寂灭之棺处于安全沉寂态，扰动反生异变 | “棺盖微颤：完全沉寂的古棺不宜强行破坏或扰动，请重审沉眠陵调查。” | `flag_v12_puz_m05_s1` |
| `stg_coffin_2_revive` | 回生之棺 | `node_v12_m05_illusion_guard` + `node_v12_m05_coffin_eulogy` | 面对周期性搏动、吸纳地脉生机的回生之棺应如何处置：A.置之不理 / B.加速供能 / C.阻断生命回流脉络 / D.移至荒原 | **C（阻断生命回流脉络）**；古棺祭文指出周期复苏依赖外部生命回流，断流即可止息 | “脉动未止：仅靠静观无法阻止周期性复苏，须针对其生命回流下手。” | `flag_v12_puz_m05_s2` |
| `stg_coffin_3_sacrifice` | 黑祭之棺 | `node_v12_m05_coffin_eulogy` + `node_v12_m05_mausoleum_seal_log` | 面对持续向外输送黑暗波动的黑祭之棺应如何处置：A.切断对外祭祀连接 / B.封入寂灭之棺 / C.保留外输通道 / D.转移至渡口 | **A（切断对外祭祀连接）**；封棺录与祭文确认黑祭之棺正充当外部献祭节点，必须断链 | “黑雾反涌：该棺正向外部持续输送力量，请切断其祭祀连接。” | `flag_v12_puz_m05_s3` |

### 6.3 机关三：【四极坐标阵】（`puz_v12_m08_four_poles_coord_array`，XII-08，4 阶段）
- **绑定节点**：`node_v12_m08_four_poles_coord_array`
- **全部完成奖励**：250 万铜 + 沉星地脉金×3 + `flag_v12_puz_m08_coords_calibrated`（联动：四极镇狱仙帝四极镇压降效幅度与天柱护界减伤显著削弱）。
- **分次持久化**：每完成 1 极即刻推进 `prog.currentStage` 并写盘，允许玩家分 4 次离线/切图后继续校准，绝不要求连续高频点击。

| 阶段 ID | 阵位 | 线索来源 | 题面与可选项 | 正确答案与推导依据 | 错误反馈 | 阶段旗标 |
| --- | --- | --- | --- | --- | --- | --- |
| `stg_poles_1_east` | 东极阵位 | `node_v12_m07_east_pole_flow` + `node_v12_m07_ancient_boundary_stele` | 校准东极阵位的核心职能：A.定位空间基准 / B.切断通道 / C.吸收神魂 / D.引爆裂隙 | **A（定位空间基准）**；东极法则观测与定界碑明确东极司职空间定位 | “星轨偏移：东极沉星土的核心在于确立空间基准，请重审东极线索。” | `flag_v12_puz_m08_s1` |
| `stg_poles_2_south` | 南极阵位 | `node_v12_m08_epoch_warning` + `node_v12_m08_shattered_boundary_stele` | 校准南极阵位的核心职能：A.空间坍缩 / B.维系界域稳定 / C.反转方向 / D.封存帝尸 | **B（维系界域稳定）**；破碎界碑记载南极负责维系断界两侧的法则平衡 | “南极失衡：请依据破碎界碑中关于南极维系职能的刻度重新校准。” | `flag_v12_puz_m08_s2` |
| `stg_poles_3_west` | 西极阵位 | `node_v12_m08_shattered_boundary_stele` + `node_v12_m08_lost_realm_coords` | 校准西极阵位的核心职能：A.完全敞开 / B.阻隔外部空间乱流 / C.指引残魂 / D.加速侵蚀 | **B（阻隔外部空间乱流）**；碎碑与失落坐标证实西极用于阻隔断层乱流侵入 | “乱流倒灌：西极阵位应承担阻隔职能，请重审界碑残片。” | `flag_v12_puz_m08_s3` |
| `stg_poles_4_north` | 北极阵位 | 前三阶汇总 + `node_v12_m08_epoch_warning` | 校准北极阵位的核心职能：A.归流汇总三道坐标 / B.彻底毁灭浮土 / C.封锁渡口 / D.断开东极 | **A（归流汇总三道坐标）**；四极联动最终由北极完成归流指向天柱渊 | “坐标未合：北极须承担归流汇总之责，方可与天柱渊共振。” | `flag_v12_puz_m08_s4` |

---

## 7. DESIGN-G｜三个守关仙帝差异化战斗机制规格

### 7.1 源码现状审计结论
1. `v12MechanismTag` 在全仓仅作为说明字符串存在，**未参与任何战斗结算**，且三个守关仙帝目前连 `v12MechanismTag` 和 `phases` 均未配置。
2. 现有 `src/game/systems/bossPhaseEngine.ts` 已完整实现多阶段状态机（`phases`、`hpThreshold`、`shieldHpRatio`、`healRatio`、`dmgReductionBonus`、`atkMult`、`invulnerableSec`）及**在线/离线共享模拟器 `simulateOfflineMultiPhaseBossEncounter`**；`src/components/CombatView.tsx:277–325` 已内置 `data-testid="boss-phase-hud"` 渲染阶段、护盾条、无敌倒计时与机制横幅。
3. **所需最小公共扩展**（仅作用于配置了对应字段的 Boss，零污染其他卷与其他 Boss 类别）：
   - `BossPhaseDefinition.playerOutputDebuff?: { cycleSec: number; durationSec: number; outputMult: number; label: string }`（周期性影响玩家输出效率，在线 `tickBossPhaseTimers` 与离线 `simulateOfflineMultiPhaseBossEncounter` 同步结算）。
   - `BossPhaseDefinition.periodicHeal?: { cycleSec: number; hpRatio: number; label: string }`（周期性生命回复，受削弱系数缩放，在线/离线同步结算）。
   - `evaluateV12ChannelBossAttenuation(state, monster)`（仅对三守关仙帝生效，依据主线机关旗标、主线枢纽旗标与可选支线旗标返回 `{ shieldMult, debuffStrengthMult, healMult, dmgReductionMult }`，与 `evaluateV12AncestorCounterAttenuation` 完全隔离）。

### 7.2 三个守关仙帝差异化机制总表（20 项规格完整覆盖）

| 规格项 | 魂河守御仙帝 (`v12_boss_soul_river_emperor`) | 葬坑守棺仙帝 (`v12_boss_tomb_coffin_emperor`) | 四极镇狱仙帝 (`v12_boss_four_poles_emperor`) |
| --- | --- | --- | --- |
| **既有基础数值** | Lv315 仙帝初期：`HP 6e24 / ATK 2.5e23 / DEF 1.5e23 / Spd 1.15` | Lv320 仙帝中期：`HP 1.3e25 / ATK 4.4e23 / DEF 2.6e23 / Spd 1.18` | Lv325 仙帝后期：`HP 2.8e25 / ATK 7.8e23 / DEF 4.5e23 / Spd 1.22` |
| **新机制 ID** | `v12_mech_soul_river_convergence`（万魂归流） | `v12_mech_tomb_coffin_revival`（帝尸回生） | `v12_mech_four_poles_suppression`（四极镇狱） |
| **阶段 1（进入/效果）** | **魂河侵袭**（`100% -> 60%` HP）：每 `12s` 触发 `5s` 魂流侵袭，玩家输出效率乘以 `0.82`（候选 `0.78~0.88`） | **葬灭帝躯**（`100% -> 1%` HP）：高防减伤 `dmgReductionBonus=0.22` + 每 `10s` 回复最大生命 `2.5%`（候选 `1.5%~3.5%`） | **四极镇压**（`100% -> 65%` HP）：每 `14s` 触发 `6s` 空间镇压，玩家输出效率乘以 `0.80`（候选 `0.75~0.86`） |
| **阶段 2（进入/效果）** | **万魂护体**（`60%` HP 锁血触发）：立即生成 `shieldHp = maxHp × 0.35 × shieldMult`（候选 `0.25~0.45`）实际战斗护盾，期间 `atkMult = 1.08`；护盾归零或 HP 降至 `25%` 转入阶段 3 | **黑棺回生**（首次降至 `1%` HP 锁血触发，**限 1 次有限复苏**）：立刻按 `healRatio = 0.35 × healMult`（候选 `0.25~0.45`）回血并进入回生形态，`invulnerableSec = 0`（复苏过程**继续受玩家正常伤害**）；期间 `atkMult = 1.12`、周期回血停止 | **天柱护界**（`65%` HP 锁血触发）：开启空间护界，`dmgReductionBonus = 0.35 × dmgReductionMult`（候选 `0.25~0.45`）+ 薄层空间护盾 `0.15 × maxHp`；击破护盾或 HP 降至 `25%` 转入阶段 3 |
| **阶段 3（进入/效果）** | **逆流反噬**（`25% -> 0%` HP）：护盾破除后反噬狂暴，`atkMult = 1.20`、`dmgReductionBonus = 0`（玩家输出全额生效，鼓励收尾） | **回生断绝**（复苏后 HP 再次降至 `15% -> 0%` HP）：祭阵耗尽彻底断绝复苏，`atkMult = 1.18`、`dmgReductionBonus = 0`，直至 `HP = 0` 正式击杀 | **法则崩解**（`25% -> 0%` HP）：镇锁失效，`dmgReductionBonus = 0`、镇压周期拉长且强度减半，`atkMult = 1.22` 进入高压终局 |
| **核心结算公式** | `dmg_eff = raw × (debuffActive ? outputMult : 1)` -> 先扣 `shieldHp`，溢出扣 `monsterHp` | `dmg_eff = raw × (1 - dmgRed)`；每 `cycleSec` 执行 `hp = min(maxHp, hp + maxHp × hpRatio × healMult)`；首次触底 `1%` 锁血转 P2 回血 | `dmg_eff = raw × (1 - dmgRed) × (suppressionActive ? outputMult : 1)` -> 先扣护界盾再扣 `monsterHp` |
| **削弱来源与叠加** | ①主线机关 `flag_v12_puz_m02_jiuqu_cleared`：护盾×0.70、侵袭减半；②主线枢纽 `flag_v12_m03_hub_suppressed`：护盾再×0.85；③可选支线 `flag_v12_prep_soul_river_ready`：侵袭再减 30%（乘算封底 ≥ 0.40） | ①主线机关 `flag_v12_puz_m05_coffins_sealed`：复苏回血×0.65、周期回复×0.60；②主线枢纽 `flag_v12_m06_revival_hub_cut`：复苏回血再×0.80；③可选支线 `flag_v12_prep_tomb_coffin_ready`：一阶减伤×0.70 | ①主线机关 `flag_v12_puz_m08_coords_calibrated`：镇压强度×0.60、护界减伤×0.70；②主线枢纽 `flag_v12_m09_law_hub_vented`：护界减伤再×0.80；③可选支线 `flag_v12_prep_four_poles_ready`：镇压持续时间×0.70 |
| **高战力速杀行为** | 经 `applyDamageWithPhaseLocks` 强制停在 `60%` 生成护盾、再停在 `25%` 转 P3，不可一击跳过护盾阶段 | 强制停在 `1%` 触发 1 次黑棺回生，**绝不提前触发死亡、掉落、任务或道痕**；仅当回生后真正降至 `0` 才结算唯一击杀 | 强制停在 `65%` 开启天柱护界、再停在 `25%` 转法则崩解，单击不可跳过护界 |
| **低战力挂机 & 离线** | 全自动挂机无需点击；离线经 `simulateOfflineMultiPhaseBossEncounter` 完整跑完 3 阶段与护盾，败北安全撤回 | 全自动挂机；离线同引擎模拟 1 次回生与回复，严禁重复发奖；若 DPS 低于回复则超时安全撤回 | 全自动挂机；离线同引擎模拟周期镇压与减伤，与既有环境乘区独立乘算且不突破红线 |
| **退出/失败/重开/读档** | 退出/死亡/切图均清空 `bossPhaseState`，重开从阶段 1 满血开始；读档恢复当前在战 `bossPhaseState` 或安全重置 | 退出/死亡/切图清空 `bossPhaseState`，重开恢复 1 次完整复苏；**零污染十大始祖三态账本** | 退出/死亡/切图清空 `bossPhaseState`，重开归零镇压计时器 |
| **HUD 展示需求** | 复用 `boss-phase-hud` 展示阶段名 + 万魂护体护盾条 + 新增“魂河侵袭(-X%)”状态徽标 | 复用 `boss-phase-hud` 展示阶段名 + 新增“剩余回生: 1/0”与周期回血提示徽标 | 复用 `boss-phase-hud` 展示阶段名 + 护界盾条 + 新增“四极镇压(-X%)”倒计时徽标 |

---

## 8. DESIGN-H｜区域机制与放置挂机兼容设计

- **不新增独立永久成长系统、不新增独立永久侵蚀条**，完整复用第十二卷全局侵蚀与环境乘区体系。
- **区域机制生效范围与隔离**：
  - 三条通道的区域特征仅在对应 3 张地图的**战斗结算态**或**探索提示**生效，切离地图立即清零，**不影响静态角色面板（`computeDerivedStats` 不被污染）**，无需新增持久化字段。
  - 对普通怪/精英怪：仅保留轻度叙事与既有环境侵蚀乘区（不施加繁琐多阶段锁血，保障刷材挂机流畅度）。
  - 对守关仙帝：集中体现于第 7 节的三套差异化三阶段机制，全部战前减压均通过**探索、机关、可选支线与装备积累**完成，玩家无需在战斗中高频点击操作。

---

## 9. DESIGN-I｜9 件收藏遗物与 4 项收藏成就体系

### 9.1 9 件收藏遗物注册与防丢失方案
- **注册方式**：在 `VOLUME12_ITEMS` 注册 9 件 `category: 'quest'`、`rarity: 'primordial'`、`sellPrice: 0`、`cannotSell: true` 遗物词条（供图鉴 `codex.items` 与详情弹窗展示）：
  - `relic_xii_c01_broken_soul_lantern`（`XII-C01` 残缺引魂灯，来源 `q_v12_side_m01_unreturned_ferry`）
  - `relic_xii_c02_jiuqu_soul_stone`（`XII-C02` 九曲魂纹石，来源 `q_v12_side_m02_forgotten_epoch`）
  - `relic_xii_c03_counterflow_stele`（`XII-C03` 逆流镇魂碑，来源 `q_v12_side_m03_upstream_walker`）
  - `relic_xii_c04_nameless_emperor_rubbing`（`XII-C04` 无名帝碑拓片，来源 `q_v12_side_m04_nameless_emperor`）
  - `relic_xii_c05_slumber_coffin_eulogy`（`XII-C05` 沉眠古棺祭文，来源 `q_v12_side_m05_last_voice_in_coffin`）
  - `relic_xii_c06_black_coffin_seal_shard`（`XII-C06` 黑棺封禁残印，来源 `q_v12_side_m06_beyond_black_coffin`）
  - `relic_xii_c07_east_pole_boundary_stone`（`XII-C07` 东极定界石，来源 `q_v12_side_m07_unfalling_star`）
  - `relic_xii_c08_broken_plain_stele_shard`（`XII-C08` 断界古碑残片，来源 `q_v12_side_m08_beyond_broken_plain`）
  - `relic_xii_c09_four_poles_pillar_chart`（`XII-C09` 四极天柱阵图，来源 `q_v12_side_m09_pillar_end_coords`）
- **零背包占用 & 不可售弃设计**：
  - 权威拥有记录直接存入 `state.volume12.xiiRelics?: Record<string, { itemId: string; code: string; channel: 'soul_river' | 'emperor_tomb' | 'four_poles'; acquiredAt: number; sourceId: string }>`（同步录入 `state.codex.items`），**不占用普通背包格位**，从根源杜绝误售、误分解、误丢弃；同时在 `inventorySystem.ts` 的 `sellInventoryItem` 增加 `if (def.cannotSell || def.category === 'quest') return { ok: false, ... }` 兜底防御。
  - 重复触发 `grantUniqueV12Relic` 时按 `xiiRelics[itemId]` 幂等跳过，绝不重复发放。

### 9.2 4 项收藏成就与真实发奖闭环（杜绝 V11 空发奖缺陷）
在 `state.volume12` 新增 `xiiCollectionAchievements?: Record<string, { unlockedAt: number; rewarded: boolean }>`，由 `syncV12CollectionAchievements(state, now)`（受 `checkGlobalSaveWriteAccess` 保护）在每次获得遗物或 `syncVolume12Progress` 时执行**原子解锁 + 真实发奖**：

| 成就 ID | 成就名称 | 达成条件 | 真实发放奖励（候选，不增全局独立乘区） | 幂等与旧档补领 |
| --- | --- | --- | --- | --- |
| `ach_v12_soul_river_seeker` | 魂河寻迹者 | 集齐 `XII-C01 ~ XII-C03` | 1,000 万铜 + 沉魂砂×10 + 清源稳神丹×2 | `rewarded: true` 防复领；旧档补齐遗物自动触发 |
| `ach_v12_tomb_guardian` | 万帝守墓人 | 集齐 `XII-C04 ~ XII-C06` | 1,200 万铜 + 葬土玄铁×10 + 清源稳神丹×2 | 同上 |
| `ach_v12_four_poles_anchor` | 四极定界者 | 集齐 `XII-C07 ~ XII-C09` | 1,500 万铜 + 沉星地脉金×10 + 清源稳神丹×2 | 同上 |
| `ach_v12_three_channels_origin` | 三道溯源者 | 集齐 `XII-C01 ~ XII-C09`（全 9 件） | 3,000 万铜 + L1碎片×10 + 净世莲心露×2 + 专属称号【三道溯源者】（纯荣誉零乘区） | 同上 |

---

## 10. DESIGN-J｜9 个可重复探索节点与资源经济循环

- **源码核查结论**：`explorationSystem.ts:836` 已支持 `node.repeatable = true`，但缺少 `repeatRewards` 分离与 `repeatableCooldowns` 冷却校验。最小扩展为：在 `ExplorationNodeDefinition` 增加可选 `repeatRewards?: ExplorationReward` 与 `cooldownSec?: number`，在 `ExplorationState` 增加可选 `repeatableCooldowns?: Record<string, number>`。
- **活动槽与在离线规则**：执行可重复定时探索时占用既有 `activity.type === 'exploration'` 槽位，与刷怪/采集互斥；单次定时完成可在线或离线收尾，**不支持离线无限循环挂机**，避免冲击刷怪掉落循环。
- **绝对禁止产出清单**：严禁通过可重复探索产出权威道痕、一次性研究百分比、Boss 击败凭证、唯一收藏遗物、一次性成就奖励或主线完成凭证。
- **材料复用与经济影响**：全部 9 个节点仅产出既有材料（`mat_v12_soul_sand`、`mat_v12_burial_iron`、`mat_v12_star_vein_gold` 及中后段节点低概率 `mat_v12_primordial_l1_fragment`），**不新增无用途垃圾材料**，且不引入新的 `mat_v12_primordial_l2_sample` 消耗口，不会扩大后续 L2 供需断层（具体产率见 Gemini 数值校准任务书）。

---

## 11. DESIGN-K｜旧档兼容与主线保护（K1 ~ K6）

| 场景 | 兼容判定与保护策略 |
| --- | --- |
| **K1. 全新进入第十二卷** | 正常走完 9 地图、54 节点、3 套多阶段机关、3 套守关 Boss 机制与可选 9 支线/9 遗物/4 成就。 |
| **K2. 已完成部分三通道** | 完整保留已完成任务、节点、权限与 Boss 凭证；已 `claimed` 的旧主线不回退，仅对尚未完成的新目标/未击败守关 Boss 生效。 |
| **K3. 已完成三通道并入高原外围** | 既有 `flag_v12_ch1/2/3_channel_complete` 与 `XII-10` 解锁资格永久保留，**绝不因新增机关重新锁图或降权**；区分“历史主线通行资格（已获）”与“新机关实际完成/领奖状态（未完成，可随时回补）”。 |
| **K4. 已达 P10 或完成真结局** | 保持既有终局成果与不可逆状态；允许在可游玩规则下返回三通道补做 9 支线、9 隐藏、3 新机关与 9 遗物/4 成就，绝不重新要求重做前三篇主线。 |
| **K5. 已触发侵蚀坏结局** | 所有新增机关、支线、可重复节点、遗物授予与成就同步入口**全部强制经过 `checkGlobalSaveWriteAccess`**，严禁借新玩法绕过全局只读锁。 |
| **K6. 古地府历史兼容存档** | 完整保持 `XII-CONTENT-01` 已验收的 7 条历史 H 道痕兼容、单向溢出账本、研究进度与古地府可选支线定位，绝不恢复古地府强制主线依赖；绝不伪造新机关完成记录、遗物或成就账本。 |

---

## 12. 工程可行性预审与真实源码接入矩阵

| 功能 | 现有实现 | 真实接入点 | 是否可复用 | 所需最小扩展 | 风险等级 | 建议实施批次 |
| --- | --- | --- | :-: | --- | :-: | --- |
| 54 节点注册与探索 | `VOLUME12_NODES` + `EXPLORATION_NODE_MAP` + `explorationSystem.ts` | `src/game/data/volume12WorldData.ts`、`explorationSystem.ts` | 高 | 新增 `repeatRewards`、`cooldownSec` 与 `repeatableCooldowns` 冷却校验 | 低 | `IMPL-0` + `A/B/C` |
| 9 项独立支线任务 | `VOLUME12_QUESTS` + `questSystem.ts` (`acceptQuest` / `claimQuestReward`) | `src/game/data/volume12WorldData.ts`、`questSystem.ts` | 高 | 零底层重构；配置 `type: 'side'` 与任务完成钩子触发 `grantUniqueV12Relic` | 低 | `IMPL-A/B/C` |
| 3 套多阶段机关 | `VOLUME12_PUZZLES` + `submitPuzzleAttempt`（已支持多阶持久化与重试） | `src/game/data/volume12WorldData.ts`、`explorationSystem.ts` | 高 | 在 `PuzzleStageDefinition` 补可选 `stageFlag`、`wrongFeedback` | 低 | `IMPL-0` + `A/B/C` |
| 3 套守关 Boss 机制 | `bossPhaseEngine.ts` + `combatSystem.ts` + `offlineSystem.ts` + `CombatView.tsx` | `bossPhaseEngine.ts`、`volume12System.ts`、`CombatView.tsx` | 中高 | 扩展 `playerOutputDebuff`、`periodicHeal`、`evaluateV12ChannelBossAttenuation` 及 HUD 徽标 | 中 | `IMPL-0` + `A/B/C` |
| 9 件遗物与 4 项成就 | V11 `xiEraRelics` 可参考，但 `syncV11CollectionAchievements` **未发奖**，`sellInventoryItem` **未拦 quest** | `volume12System.ts`、`inventorySystem.ts`、`types.ts`、`Volume12View.tsx` | 中 | 新增 `xiiRelics`、`xiiCollectionAchievements`、`grantUniqueV12Relic`、`syncV12CollectionAchievements`（真实发奖）及 `cannotSell` 保护 | 中 | `IMPL-0` + `A/B/C` |
| 坏结局只读锁 | `checkGlobalSaveWriteAccess` / `checkGlobalStateMutationAllowed` | `volume12System.ts`、`explorationSystem.ts`、`questSystem.ts` | 高 | 全部新入口强制复用同一只读门禁 | 低 | `IMPL-0` |

---

## 13. 后续实施批次规划

建议采用 **1 个最小公共基础包 + 3 个按通道切分包 + 1 个终验包**（本阶段不启动任何实施）：
1. **`XII-CONTENT-02-IMPL-0`（最小公共基础扩展）**：仅实施 4 项最小共享能力——`repeatRewards + cooldownSec`、`PuzzleStageDefinition.stageFlag/wrongFeedback`、`bossPhaseEngine` 的 `playerOutputDebuff/periodicHeal` + `evaluateV12ChannelBossAttenuation`、`xiiRelics/xiiCollectionAchievements` 真实发奖与 `cannotSell` 防护。
2. **`XII-CONTENT-02-IMPL-A`（第一篇·魂河三图）**：18 节点（3 复用+15 新增）、3 支线、九曲回流阵（3 阶）、魂河守御仙帝【万魂归流】、3 遗物 + 【魂河寻迹者】成就。
3. **`XII-CONTENT-02-IMPL-B`（第二篇·天帝葬坑三图）**：18 节点（3 复用+15 新增）、3 支线、三棺封印阵（3 阶）、葬坑守棺仙帝【帝尸回生】、3 遗物 + 【万帝守墓人】成就。
4. **`XII-CONTENT-02-IMPL-C`（第三篇·四极浮土三图 + 综合成就）**：18 节点（3 复用+15 新增）、3 支线、四极坐标阵（4 阶）、四极镇狱仙帝【四极镇狱】、3 遗物 + 【四极定界者】 + 【三道溯源者】成就。
5. **`XII-CONTENT-02-FINAL`（合流与全量验收）**：零旁路正常路径、K1–K6 旧档兼容、在离线一致性、TC-01..TC-30 全覆盖与父基线回归。

---

## 14. 验收测试矩阵设计（TC-01 ~ TC-30，仅设计不写测试源码）

| 用例 | 测试前置与输入 | 正式业务入口 | 预期结果与反向断言 | 旧档/在离线 |
| --- | --- | --- | --- | :-: |
| TC-01 | 全新 R29 满足入卷条件 | `enterVolume12` | 同时解锁 `XII-01/04/07`；反向：`XII-02/05/08/10` 均未解锁 | 否 / 在线 |
| TC-02 | 零旁路依次完成各图主线 | `claimQuestReward` + `canTravelVolume12Map` | 9 张主线图按链逐一解锁；反向：未完成前置禁止传送 | 否 / 在线 |
| TC-03 | 3 组存档分别按 魂→葬→极 / 葬→极→魂 / 极→魂→葬 推进 | 正式探索+任务+战斗 | 三种顺序均正常贯通；反向：无隐藏顺序锁死 | 否 / 在线 |
| TC-04 | 仅完成 2 条通道 | `canTravelVolume12Map('xii_m10_grey_fog_border')` | 拒绝进入 `XII-10`；反向：`unlockedMaps` 不含 `XII-10` | 否 / 在线 |
| TC-05 | 3 条通道全部完成 | `advanceV12AuthorityLevel` + `canTravelVolume12Map('xii_m10')` | 晋升 `P2` 并正常进入 `XII-10` | 否 / 在线 |
| TC-06 | 9 项独立支线各自满足触发旗标 | `acceptQuest` + 探索 + `claimQuestReward` | 全部可接取、完成、领奖并获对应遗物；反向：不可重复接取/领奖 | 否 / 在线 |
| TC-07 | 全程 0 项新增支线 | 全主线推进至 `XII-10` | 正常完成三通道并晋升 `P2`；反向：主线不依赖任何支线旗标 | 否 / 在线 |
| TC-08 | 9 个隐藏事件（含 `XII-01` 三分支） | `interactNpcForExploration` / `investigateExplorationNode` | 全部可发现并允许后期补做；反向：任选分支均不锁核心遗物 | 否 / 在线 |
| TC-09 | 9 个可重复节点连续触发 2 次以上 | `startTimedExploration` + `advanceGame` | 首次发 `rewards`，冷却后重复发 `repeatRewards`；反向：冷却内拦截，零道痕/研究/遗物重复 | 否 / 在线 |
| TC-10 | `XII-02` 九曲回流阵 3 阶段 | `submitPuzzleAttempt` | 3 阶依次推进并授 `flag_v12_puz_m02_jiuqu_cleared`；反向：离线不自动破解 | 否 / 在线 |
| TC-11 | `XII-05` 三棺封印阵 3 阶段 | `submitPuzzleAttempt` | 3 阶依次推进并授 `flag_v12_puz_m05_coffins_sealed`；反向：错选不触发坏结局 | 否 / 在线 |
| TC-12 | `XII-08` 四极坐标阵 4 阶段（穿插切图+存读档） | `submitPuzzleAttempt` + `serialize/parseSaveJson` | 分次完成 4 阶持久化不丢失；反向：完成后再提交幂等不复发奖励 | 否 / 在线 |
| TC-13 | 3 套机关故意答错后重试 | `submitPuzzleAttempt` | 答错返回提示、不重置阶段、允许重试至通关 | 否 / 在线 |
| TC-14 | 魂河守御仙帝（无削弱 vs 全削弱） | `startCombatActivity` + `tickCombat` | 触发魂河侵袭、万魂护体护盾与逆流反噬；削弱后护盾/降效按公式降低 | 否 / 在离线 |
| TC-15 | 葬坑守棺仙帝完整击杀 | `startCombatActivity` + `tickCombat` | 仅复苏 1 次，复苏期可受伤；反向：首次 1% 锁血不发掉落/任务/道痕，零污染始祖账本 | 否 / 在离线 |
| TC-16 | 四极镇狱仙帝（无削弱 vs 全削弱） | `startCombatActivity` + `tickCombat` | 周期四极镇压与天柱护界减伤生效，削弱后数值下降 | 否 / 在离线 |
| TC-17 | 对比非守关怪、十凶与十大始祖战斗 | `startCombatActivity` + `tickCombat` | 3 套机制仅作用于对应守关仙帝；反向：零跨图/跨怪泄漏 | 否 / 在线 |
| TC-18 | 超高战力单次暴击超出 Boss 满血 | `tickCombat` | 仍停在阶段锁血阈值触发护盾/1 次复苏，不可跳过阶段 | 否 / 在线 |
| TC-19 | 校准后仙帝常驻战力样本自动挂机 | `tickCombat` / `simulateOfflineMultiPhaseBossEncounter` | 无手动点击可正常结束战斗（胜或安全撤回，无死循环） | 否 / 在离线 |
| TC-20 | 同存档分别跑在线与离线讨伐三守关 Boss | `tickCombat` vs `calculateAndApplyOfflineProgress` | 阶段数、护盾/复苏/减伤规则、胜负趋势与单次击杀结算一致 | 否 / **在离线** |
| TC-21 | 战斗中切图退出、战败、重开与刷新 | `stopActivityIfLeavingCombatMap` + `startCombatActivity` | `bossPhaseState` 彻底重置，重开从阶段 1 开始 | 否 / 在线 |
| TC-22 | 获取 9 件遗物并尝试出售/重复授予 | `grantUniqueV12Relic` + `sellInventoryItem` | `xiiRelics` 唯一记录、不占背包格；反向：重复授予无效、禁止售弃 | 否 / 在线 |
| TC-23 | 集齐各 3 件与全 9 件遗物 + 3 次重复同步 | `syncV12CollectionAchievements` | 4 项成就真实到账铜币/物品/称号；反向：重复同步零复发 | 否 / 在线 |
| TC-24 | 已通三通道且解锁 `XII-10` 的旧档（K3） | `parseSaveJson` + `syncVolume12Progress` | `XII-10` 与 `P2+` 保持解锁，不伪造新机关完成记录 | **旧档** / 在线 |
| TC-25 | P10 与 `shatter_origin` 真结局旧档（K4） | 补做支线/隐藏/机关/遗物 | 正常补齐收藏与成就；反向：终局保持锁定不降级 | **旧档** / 在线 |
| TC-26 | `corruption_ending` 坏结局旧档（K5） | 尝试新机关/支线/可重复探索/领成就 | 全部被 `checkGlobalSaveWriteAccess` 拦截，状态零变更 | **旧档** / 在线 |
| TC-27 | 零古地府主线全流程回归 | `stage_xii_content_01_route_verify.test.ts` | 仍可零 H 达 P10、150 道痕、100%×3 研究与真结局 | 否 / 在线 |
| TC-28 | 全卷道痕核验 | `VOLUME12_DAO_TRACE_REWARD_SOURCES` | 长度严格 `72`、总和严格 `150`、旧 H 迁移幂等不变 | **旧档** / 在线 |
| TC-29 | 全卷三研究来源核验 | `VOLUME12_RESEARCH_PROGRESS_SOURCES` | 权威来源与 100% 封顶不变，新内容零研究增量 | 否 / 在线 |
| TC-30 | 全局数值与存档结构回归 | `REALMS` / `V12_CORRUPTION_RESIST_CAP` / `test:save-safety` | `REALMS.length===30`、抗蚀 `<=0.85`、`M_gear<=12.5`、`M_panel<=6075`、Schema 9/六槽位全过 | **旧档** / 在离线 |

---

## 15. 关键风险、待核验项与需 GPT 裁决事项

1. **已冻结策划规则**：9 地图分工、54 节点结构（9 复用+45 新增）、9 主线保留原 ID、9 支线独立非强制、3 套多阶段机关 + 保留既有 2 套单阶段机关、3 套差异化 Boss 机制模型、9 遗物零背包占用与 4 成就真实发奖、K1–K6 旧档保护。
2. **尚待 Gemini 校准数值**：详见配套《`Stage-XII-CONTENT-02-BALANCE-01-TASK.md`》（护盾比例、复苏比例、周期回血/镇压参数、机关与支线削弱系数、可重复节点冷却与产率、支线与成就奖励额度）。
3. **需 GPT 最终裁决的 1 项结构衔接点**：`XII-03` 与 `XII-09` 既有 2 套单阶段谜题（`puz_v12_soul_counterflow_array` 与 `puz_v12_four_poles_chains`）分别绑定 `dao_puz_m03` 与 `dao_puz_m09`。本方案建议**完整保留该 2 套既有单阶段谜题不变**，并在 `XII-02 / XII-05 / XII-08` 新增 3 套多阶段主线机关（零破坏旧档与 72 道痕表）。请 GPT 最终确认是否采纳此零破坏保留方案。
