# Stage XII-CONTENT-02-IMPL-0｜三条主通道公共玩法引擎与冻结配置

## 1. 工程结论

**CONDITIONAL PASS**。配置与 58 项奖励逐项吻合，公共引擎专项、XII、XI-17、存档与构建通过。项目 `npm test` 仍有 27 项失败，父提交与交付代码的失败位置、名称及首条错误一致。没有观察到本轮新增的稳定回归。

**独立验收需要裁决 T1.5。** 实仓可以在不进入 XII-10 的情况下通魂河、取得 P1、突破 refined、采齐三种材料并锻造镇魂渡渊剑。该角色的实际面板大幅低于 R1 候选。隔离测试中的四极 S3 为 1/30 胜，合成 T1.5 为 100/100 胜。当前证据不足以确认候选面板的合法取得与稳定首通，也不足以判定所有合法配装都无法通关。未改冻结参数、强化或地图门槛。

本批交付公共能力与测试模板。未在正式世界注册新地图内容、任务、机关、守关阶段或遗物来源。后续内容的验收状态见第 18 节。

## 2. Git 固定基线

GitHub 比较与本地 Git 核验一致。由旧到新均为单父提交。R1 相对正式源码 ahead 3 / behind 0，六项均为新增报告，分别是 DESIGN-02、BALANCE-01-TASK、BALANCE-01、FROZEN-CONFIG-CANDIDATE、BALANCE-01-R1、FROZEN-CONFIG-R1。无业务文件变更。已按任务书、FROZEN-CONFIG-R1、DESIGN-02、历史说明的优先级核对。

|节点|完整 SHA|
|---|---|
|main 实施前与源码发布后|`c795116671eca35e4986c8c38813f89dac7d8079`|
|test/xii-content-01-verify-01|`d75c18c37bfea6ca071676e7a2ace07f96566efb`|
|DESIGN-02|`c88dfd10979ba573d5f3c826d1220a44b8c544e3`|
|BALANCE-01|`a7267b0fbafcaa837b04fb336824ecf9a2fa79ea`|
|test/xii-content-02-balance-01-r1，实施父提交|`af43cbd2c30169155594cd7d5ab2b245e09adb1c`|
|父树|`db5b95c6b6ef0330d209267728047fd04f67f18b`|

## 3. IMPL-0A 配置整合

[FINAL 实施规格](Stage-XII-CONTENT-02-FROZEN-CONFIG-FINAL.md) 与 [机器清单](../../tools/xii-channels.json) 一并冻结。执行 `node --import tsx tools/audit-xii-channels.mjs` 得到 **IMPL-0A PASS** 后才进入引擎实施。该命令默认核验产物，显式传 `--write` 才重新生成。参考输入与旧报告均保留。

9 张现有地图共 54 节点，9 个权威旧节点复用，45 个新增。9 项主线深化、9 项独立支线、9 个隐藏事件、9 个重复点。机关按 1+1+3+3+4 计 5 套 12 阶。三名守关仙帝与准备旗标、9 件收藏、4 项成就、1 项纯荣誉称号均收录。核查 ID 与引用、地图归属、依赖环、奖励来源以及可达性，198 个图条目可达，含全部隐藏事件。剔除可选内容后主线仍可达，无新增古地府或权限硬锁。此处为配置图验证，正式交互路线另验。

## 4. 一次性奖励逐项对账

FINAL 列明每个原始 ID 和奖励。以下按互斥来源归集，三材依次为沉魂砂、葬土玄铁、沉星地脉金，丹与露分别为清源稳神丹、净世莲心露。既有主线和旧机关、守关掉落及重复产出不计入本表。

|来源|条目|铜钱|砂|铁|金|L1|丹|露|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|A 机关|3|6,700,000|3|3|3|0|0|0|
|B 枢纽|3|6,000,000|3|3|3|0|0|0|
|C 支线探索|21|25,200,000|8|8|8|6|0|0|
|D 隐藏|9|15,600,000|6|6|6|0|3|0|
|E 重复点首奖|9|9,000,000|9|9|9|0|0|0|
|F 支线任务|9|36,000,000|8|8|8|3|3|0|
|G 收藏成就|4|67,000,000|10|10|10|10|6|2|
|逐项合计|58|165,500,000|47|47|47|19|12|2|
|与 R1 差额|0|0|0|0|0|0|0|0|

独有遗物 9、准备旗标 3、零属性称号 1。新增权威道痕、研究百分比、永久属性点均为 0。不存在需倒推填补的缺额。

## 5. 公共能力与边界

- B1–B3 复用阶段锁血和战斗帧。阶段上可选配置 `playerOutputDebuff`、`periodicHeal`，战斗内维护连续时钟、回血余时、生命与护盾伤害及两类治疗。仅使用权威旗标计算六项系数，每次由 1 重新计算，未命中三名守关者一律为 1。
- B4 定时探索复用独立冷却和首次完成记录，新增 `repeatRewards` 与单活动槽。B5 在已有阶段定义上扩展 `stageFlag`、`wrongFeedback`。
- B6 仅允许注册并已领取的指定支线签发遗物，按真实来源验证成就。D01 加算复苏，D02 唯一收藏，D03 可选字段，D04 历史问题仅登记。
- 未接入新权限、道痕和研究来源。30 大境界、R29 内部十三阶、24+4 地图、三通道汇合后进入 XII-10、P0–P10、C01–C11、始祖账本、祭道之上限制、环境封底与装备进阶规则沿用父版本。三名守关者取原怪物三围与四极 targetOrder=2。没有修改世界数据、依赖、旧测试或前十一卷数值表。

## 6. 文件变更清单

|路径（源码相对 src/game）|用途|
|---|---|
|docs/reports/Stage-XII-CONTENT-02-FROZEN-CONFIG-FINAL.md|自包含正式实施规格|
|tools/audit-xii-channels.mjs|解析、对账、图验证与产物核对|
|tools/xii-channels.json|逐项机器清单|
|types.ts|可选阶段、探索、活动、收藏及统计类型|
|systems/bossPhaseEngine.ts|压制、回血、锁血、复苏与离线分派|
|systems/combatSystem.ts|共享战斗帧，传递权威状态，切图清理|
|systems/offlineSystem.ts|传递离线时刻与随机源|
|systems/engine.ts|停止及活动替换清理|
|systems/explorationSystem.ts|定时重复、阶段前置与绑定发奖|
|systems/inventorySystem.ts|拒绝遗物入包与出售|
|systems/saveSystem.ts|过滤背包副本，刷新周期首领战斗|
|systems/volume12System.ts|战前削弱、收藏归一化和成就结算|
|stage_xii_content_02_fixtures.ts|隔离的冻结模板与合成样本|
|stage_xii_content_02_combat.test.ts|真实战斗入口与伤害分支|
|stage_xii_content_02_matrix.test.ts|确定性、随机与经济统计|
|stage_xii_content_02_growth.test.ts|实际成长与隔离复测|
|stage_xii_content_02_play.test.ts|探索、机关、收藏、终局与六槽位|
|docs/reports/Stage-XII-CONTENT-02-IMPL-0.md|本报告与核验附表|

## 7. 在线与离线一致性

未配置新机制的 Boss 保留原模拟分支。新模板由在线 `tickCombat` 与离线 `simulateOfflineMultiPhaseBossEncounter` 复用 `combatFrame`。离线在隔离副本中以 0.5 秒为批、0.1 秒为帧，回传 HP、气与背包，留给 `calculateAndApplyOfflineProgress` 执行击杀结算。压制不进入面板。机制累计时间跨相位，护盾限定在破盾时解除。周期回血按完整周期计数并保留余时，上限为最大生命，离开阶段即停止。

C2-A 用测试进程注册模板，借 Node 模块钩子替换战斗与离线读取的合成面板。启动、伤害、阶段、结算和击杀统计使用生产入口。相同随机流下逐组核对在线与离线模拟耗时和阶段分账，再比对正式离线结算的图鉴、总击杀与击败凭证。没有将合成面板作为成长证据。相同帧序解释了测得的零误差，未对任意帧率、设备或全量离线时长作等价承诺。

## 8. C1 高伤锁血与复苏

- 魂河首窗立即压制 24%，5 秒结束、10 秒再开。60% 锁血、40% 护盾、破盾解除、25% 转阶段。四极 S3 窗口 4.2 秒，65% 锁血，阶段减伤后 10,000 伤害实际扣盾 7,872，P3 压制后输出比例 0.928。
- 葬坑 9.99 秒不回，补 0.01 秒首次回复。40 秒分段与 400 个 0.1 秒推进结果一致。封顶、离开阶段、非法周期均有反例。单击 `1e27` 扣去初始生命 99%，1% 处加算实际复苏，S0/S1/S2/S3 分别到 36%/23.75%/19.2%/19.2%。无敌时间为 0 秒，第二次高伤至 15%，第三次归零，全程仅一次复苏。
- 普攻、自动技能、连击、敏捷反击、闪避三击、反震及受击反伤均跑过真实战斗入口。首次触底没有铜钱、背包、任务、道痕、图鉴、击败凭证或始祖账本变化。未找到独立绕过阶段函数的持续扣血入口。取消、切图、战败、读档和重开均检验阶段重置。

## 9. C2-A 确定性矩阵

三名 Boss × T1、T1.5、T2、T3 × S0–S3 共 48 组。S0 无准备，S1 机关，S2 机关与枢纽，S3 再加准备支线。固定种子 20261214。43 胜、5 败。T1 葬坑 S0 在 98.4 秒败退，T1 四极四档均于 28.7 秒败退。在线和离线的胜负、阶段数、复苏、击杀计数均一致。38 场至少 4 秒的胜局最大相对 TTK 误差 0%，另列的 5 场不足 4 秒的胜局绝对误差也为 0 秒。4 秒仅作本表统计分界。逐组原始结果见附表 A。

## 10. C2-B 与 C4 随机稳定性、统计勘误

每组再跑 100 个不同种子，按矩阵从 0 开始编号，种子为 20261214 + 组号 × 100 + 1 至 100。生产战斗帧隔离运行 4,800 次，4,305 胜、495 败，异常 0。异常检查包括胜局未全过三阶段、阶段越界、复苏次数错误、击杀数不符及 300 秒超时。T1 葬坑胜率 11%、95%、99%、100%，T1 四极全为 0%。合成 T1.5 四极全为 100%。该总胜率只描述这套等权矩阵。

未取得用户原 Python 或 CSV，未改写或假定其内容可执行。独立 TypeScript 工具输出到标准输出。触底那一击的生命伤害计入 HP 分账，周期治疗与复苏分列。有效 HP 为初始 HP 加实际吸收盾量、实际周期回血与复苏回血。有效 DPS 为实际 HP 伤害加盾伤后除以耗时。胜局逐项断言 DPS × TTK 等于有效 HP，败局按已打出的伤害计算。最低生命按战斗帧记录，败退取 0。耗药按背包数量差计，测试备 12 枚 `pill_wilderness_blood`，单枚 3,500 HP 相对 e24 量级作用有限。没有假设候选模型的百分比药效。

合成 T1.5 四极固定种子耗时依次 23.8、22.6、21.9、21.3 秒，R1 数学模型在线 18.8、15.7、15.1、14.4 秒。生产引擎包含离散攻击、命中、暴击、闪避与阶段锁血，未给定的面板项沿用实仓默认值。两者输入与伤害结算口径存在差别，缺少原脚本时无法精确分解每项偏差。12% 指标比较同一生产样本的在离线结果。没有以候选 0.6 秒误差反调参数。

**经济场景复算**。这是单活动槽的期望产出，未模拟真实挂机收益。轮长取总忙时和各点探索加冷却的最大值。C4 余时按每整 6 秒一次采集、期望 1.5 材和 0.18 L1 估算。C5 使用 1.23 倍探索速度和每点 2 秒转场。

|场景|轮长秒|铜钱/小时|三材合计/小时|L1/小时|
|---|---:|---:|---:|---:|
|C1 第九点|110|21,272,727.27|98.18|5.89|
|C2 魂河三点|110|44,181,818.18|261.82|9.82|
|C3 九点|159|101,886,792.45|543.40|20.38|
|C4 魂河三点加采集|110|44,181,818.18|703.64|62.84|
|C5 加速九点加转场|147.2683|110,003,312.36|586.68|22.00|

## 11. C3 合法成长路径与待裁决差异

**输入边界**。从 XI-17 前置测试档起跑，角色等级 315，炼器、采矿、钓鱼等级 95，按固定种子使用正式注册表生成并穿戴六件前置装备。等级、技能与前置库存均为测试输入，未从新号刷取或证明前十一卷每件装备的完整产出。测试复用 XI 任务驱动与 App 传送回调，限制直接写入 XI/XII 完成旗标，实际击杀 XI 投影后领取终章奖励。未注入 XII 权限、任务完成、Boss 凭证或战斗属性。

正式进入 XII 后按前置传送并完成魂河前三项主线，使用正式探索、旧阵解谜、战斗和领奖。基线魂河守关战 22.7 秒。完成首通道后经权限流程取得 P1，调用内部突破到 refined。分别在 XII-01/04/07 采集，逐种核对净增至少 6 份，再通过 `craft_v12_t1_soul_river_blade` 锻造、穿戴。此时未通四极，未解锁 XII-10，未用隔雾战甲或 peak。无始印记贡献 0.02，首通道 0.04，道痕 7 点贡献 0.0056，合计 M_sys 1.0656。

|指标|R1 T1.5 候选|实际存档计算|
|---|---:|---:|
|M_realm / M_gear / M_sys|1.25 / 4.2270 / 1.0600|1.25 / 3.27 / 1.0656|
|M_panel|5.6008|4.3556|
|ATK / DEF / MaxHP|1.220e24 / 1.454e24 / 1.778e25|3.57969e23 / 4.20949e23 / 5.09045e24|
|暴击率 / 暴伤 / 攻速|71% / 2.40 / 1.60|85% / 1.68 / 1.63|
|破甲 / 减伤 / 抗蚀|75% / 65% / 0.60|65% / 55% / 0.35|

实测六件依次为 `eq_v12_t1_soul_river_blade`、`eq_xiandi_eternal_robe`、`eq_jidao_origin_armor`、`eq_beyond_origin_warcloak`、`eq_beyond_origin_greaves`、`eq_beyond_origin_talisman`。品质 primordial，均 +0，每件 6 条生成词缀。R1 假设 +10 与 4 有效词条，生成数不等于有效数。入包路径 `inventorySystem.ts` 初始化强化为 0，面板与 `v12ScalingMath.ts` 读取强化，未找到可支持该假设的正式 +10 操作。魂河取得 `tech_immortal_sutra`，但 `tech_eternal_immortality` 的注册奖励在 `volume12WorldData.ts:5181` 的 XII-12 任务 `q_v12_ch4_03_samsara_sea`，不能用于战前举证。实际抗蚀为被动 0.10 加 0.25。

**隔离复测**。复制上述角色后仅在副本赋予四档准备旗标并回满 HP 与气。用四极测试模板，各档同一组 30 个种子。S0/S1/S2/S3 胜场为 **0/0/0/1**，首个种子四档均在 20.5 秒败退。该试验不证明正式四极已接入。请 GPT 与 Gemini 复核强化来源、功法时序、可达配装与实际面板之间的差异。现阶段没有发现通魂河和锻剑的循环依赖，稳定首通仍待证明。


## 12. C5 重复探索安全

同一节点首次按 `rewards`，其后仅允许配置的铜钱、三材和 L1。成功结算才写首奖与截止时刻。九点独立，冷却前 1 毫秒拒绝，边界允许。验证重复无额外道痕、研究、遗物或 Boss 凭证。取消、切图和转修炼保留原冷却且无奖励。铭文加速只缩短探索。在线读取受现有时间上界约束的墙钟，外部未来 now 无效，回拨和超界墙钟拒绝。此保护依赖本机可接受时钟范围，没有引入服务器授时。

离线实测 120 秒窗口，15 秒完成、60 秒冷却，截止在第 75 秒，只发一次，余时不重开。旧档缺字段、Mod 禁用、地图未授权、只读坏结局与真结局补探均有覆盖。另以测试注册表及受控时钟调用 `advanceGame`，九点各首探、复探一次，18 次完成与冷却均符合预期。

## 13. C6 阶段机关

测试进程挂接九曲、三棺、坐标阵的 3/3/4 阶段。错误提示与重试、无前置、伪造末阶、直接完成、错图、阶段旗标、离线拒答、切图和 WDCS1 往返均有检查。新机关最终只走绑定节点奖励，重复提交零复发。原 `puz_v12_soul_counterflow_array`、`puz_v12_four_poles_chains` 与 `dao_puz_m03`、`dao_puz_m09` 保留。

## 14. C6 收藏与原子发奖

测试用已注册支线和 claimed 记录隔离验证接口，拒绝缺失来源、重复遗物与普通背包路径。唯一账本 `volume12.xiiRelics` 与 `xiiCollectionAchievements` 保留来源、时间和付款证据。物品先在草稿入包。用不可再叠加的物品强制失败时，铜钱、材料及 rewarded 保持原状，条件恢复后只结算一次。九件集齐发四项成就共 67,000,000 铜钱及清单物品，称号【三道溯源者】前后面板一致，V11 状态不变。重复同步与导入导出无重复收益。

## 15. 旧档与六槽位

- K1 新档保留原三入口。K2 部分完成档不重置旧任务、节点、权限和凭证。K3 已汇合档不追溯锁图，不伪造新增解谜状态。K1–K3 的新内容接入验证留待正式地图注册。
- K4 真结局兼容样本可补探与收藏，结局不回退。K5 坏结局新增写入口受只读保护。K6 零 H 主线与 7 条历史 H 来源继续沿用旧版，三轮归一化、溢出账本和读写回归通过。
- 不改 Schema 9 和 WDCS1。未提供可选字段的旧档保持缺失。使用六个实际槽位保存不同截止时刻、收藏数量、已领成就数并逐槽重载验证。原有存档安全与六槽位合计 17/17。

## 16. 环境与父基线对照

Windows NT 10.0.22631，Node v24.24.0，npm 11.6.2，pnpm 11.25.0，TypeScript 7.0.2，Vite 8.4.2，tsx 4.23.16。仓库没有依赖锁文件。npm 安装遇到 ERESOLVE/EPERM，改用同 package.json 的隔离目录运行 `pnpm install --ignore-scripts --store-dir ../pnpm-cache --registry=https://registry.npmjs.org --config.node-linker=hoisted`，复用安装所得 node_modules。父版与实施版使用同宿主、运行时和依赖，未提交依赖、构建或日志。

|执行项|结果|
|---|---|
|独立 tsc --noEmit 与 npm run lint（仓库同为 tsc --noEmit）|两次退出 0|
|npm run build|退出 0，1,802 模块|
|新增 stage_xii_content_02_*.test.ts|13/13|
|全部 stage_xii_*.test.ts|347/347，含 B4B 始祖在离线、探索门禁、旧谜题与新增专项|
|全部 stage_xi17*.test.ts|111/111，含探索、机关及界面|
|stage_xii_content_01_route_verify.test.ts|2/2|
|npm run test:save-safety|17/17|
|父 R1 npm test|378/405，失败 27|
|交付源码 npm test|378/405，失败 27，无新增、无消失|

前三组通配专项命令使用 `node --import tsx --test --test-concurrency=3 "src/game/模式"`。单独路线使用 `node --import tsx --test src/game/stage_xii_content_01_route_verify.test.ts`。项目 npm test 使用 package.json 指定文件，含 engine.test.ts 的探索、谜题与战斗测试，未自动包含全部 XI/XII。各组有交叉，不累计总数。两轮全量均无跳过或取消，附表 B 逐条核对。

## 17. 遗留问题与工程锚点

1. **成长证据缺口**见第 11 节。候选首通承诺不成立于本次样本，不在本批调整装备、角色或 Boss。测试中未发现需要立即修复的新增存档损坏、复发奖励或权限穿透。
2. **历史功能失败**见附表 B。另有 B34-PERF 阈值波动。中间一次实施全量三宠追赶 252.74 ms 超过 250 ms，最终全量父/实施 225.6856/241.8145 ms。完整 B34 文件对跑 128.195/153.8355 ms 通过该性能项，另有两项既有功能失败。单独筛选冷启动的单结算父/实施为 142.5144/157.7379 ms，均超 50 ms。未改阈值。最终全量未见环境类新增失败。
3. **实施中已消除的回归**。初轮 XII 342/347，四项只读序列化差异来自物化空字段，另一项 FIX07-F 涉及可信时钟导出。恢复可选字段缺失语义与私有时钟后，定向 20/20，整组 347/347。
4. **D04**。`aboveHeavensSystem.ts:683 syncV11CollectionAchievements` 的记录与日志不等于奖励到账，保留原状。Vite 对 `vite.config.ts:22` 的 __dirname 未来加载方式及大于 500 kB 的包发出警告。Node 提示 stripTypeScriptTypes 为实验能力。测试复用 XI 驱动和 App 回调源码，后续若改名或重排应同步检查提取点。

## 18. TC-01 至 TC-30 覆盖矩阵

下表的“公共通过”仅指生产引擎在测试定义下的行为。所有依赖新地图内容、正式交互或真实发放来源的剩余部分均为 `DEFERRED_TO_IMPL_A/B/C/FINAL`。

|TC|范围|实测与待验|
|---|---|---|
|01|三入口与未开后继图|旧入口回归，正式深化 DEFERRED_TO_IMPL_A/B/C/FINAL|
|02|九图按序传送|原主线与静态图通过，深化 DEFERRED_TO_IMPL_A/B/C/FINAL|
|03|三种通道顺序|DEFERRED_TO_IMPL_A/B/C/FINAL|
|04|两通道拒入 XII-10|旧门控保留，深化 DEFERRED_TO_IMPL_A/B/C/FINAL|
|05|三通道与 P2|旧路线通过，深化 DEFERRED_TO_IMPL_A/B/C/FINAL|
|06|九支线接取与实领|仅模拟来源校验，DEFERRED_TO_IMPL_A/B/C/FINAL|
|07|零新增支线通关|图验证通过，正式 DEFERRED_TO_IMPL_A/B/C/FINAL|
|08|隐藏与分支补做|静态可达，正式 DEFERRED_TO_IMPL_A/B/C/FINAL|
|09|九点首奖、复探与冷却|公共通过，C5 与 advanceGame 复核|
|10|九曲三阶|公共通过，C6 顺序、离线拒绝|
|11|三棺三阶|公共通过，C6 错答重试|
|12|坐标四阶|公共通过，C6 切图、存读与唯一奖励|
|13|机关错答反馈|公共通过，C6 三阵|
|14|魂河压制与盾|模板通过，C1/C2|
|15|葬坑一次复苏|模板通过，C1/C2|
|16|四极压制与减伤|模板通过，C1/C2|
|17|非目标隔离|普通怪六项全 1，另以全部九旗复核十凶及始祖共 20 项全 1，原战斗回归通过|
|18|高伤锁血|模板通过，1e27 及生产伤害路径|
|19|自动战斗终止|模板通过，4,800 次无超时|
|20|在离线配对|模板通过，48 组一致|
|21|退出、战败、刷新与重开|模板通过，C1|
|22|遗物唯一、拒绝入包出售|公共通过，模拟已领取支线|
|23|四项原子发奖与幂等|公共通过，含失败重试|
|24|已汇合旧档保留通行|未追加门控，正式新机关共存 DEFERRED_TO_IMPL_A/B/C/FINAL|
|25|P10 与真结局补做|兼容样本补探与收藏通过，完整补做 DEFERRED_TO_IMPL_A/B/C/FINAL|
|26|坏结局只读|公共入口通过，正式支线 DEFERRED_TO_IMPL_A/B/C/FINAL|
|27|零古地府真结局|原路线通过，25 主线、P10、150、三研究满、shatter_origin|
|28|道痕与历史溢出|通过，72 条合计 150，B-04 回放幂等|
|29|研究|原权威来源保留，三项 100%，审计无新增|
|30|境界、抗蚀、乘区及存档|XII 与存档专项通过，30 大境界、0.85、12.5、6075、Schema 9 及六槽位|

## 19. 后续注册接口

IMPL-A/B/C 分别按 FINAL 为既有三个守关怪提供 phases 与 v12MechanismTag。只传权威状态计算削弱，不把准备旗标写成挑战条件。重复点注册 repeatable、timed_observation、observationDurationSec、cooldownSec 及两套奖励，走 startTimedExploration。逐阶段配置 stageFlag、wrongFeedback，由 submitPuzzleAttempt 核验，绑定节点承担一次性发奖。正式支线领奖成功后使用 grantUniqueV12Relic(state, sourceId, now)，由 syncV12CollectionAchievements 做幂等同步，getV12CollectionTitle 仅提供显示。注册内容时须另验旧通行资格、九图无旁路与战前可得配装。本次没有启动这些接入工作。

## 20. Git 交付记录

独立分支 [test/xii-content-02-impl-0](https://github.com/deppinthesky128/wdcs-guaji/tree/test/xii-content-02-impl-0)。以 GitHub Git 对象接口逐个比较本地索引的 blob 与 tree 后发布。远端此前无同名分支，创建后取回核验，已测源码 HEAD 为 `cdc600c05c2b7acc9721e6f6e0d6e8562765cf7b`，Tree 为 `c7fc42d16ca0c5b9d760a2422d6410fe32a07d9f`。本地工作区干净，远端差异 0/0。无合并、强推、历史改写或 PR。

- `69892c74874a52d905566bda29a7db7ccb21c95f` docs(v12): consolidate frozen channel configuration and reward ledger
- `71a0b4aa85c225c2b2d6aa1e2b8e56d94ac60de4` feat(v12): extend shared boss phase mechanics
- `0246ba38867811fe31bcc14071f38c805fe88ae2` feat(v12): add repeatable exploration cooldown support
- `ed73b314b81f407450536b016483c4b43b4930b2` feat(v12): extend staged puzzles and atomic relic collection
- `cdc600c05c2b7acc9721e6f6e0d6e8562765cf7b` test(v12): verify shared content engine and preserve read-only compatibility

第六个提交仅新增本报告，使用预期旧 SHA 非强制快进。提交和树哈希取决于本文件内容，无法在该文件内静态嵌入自身哈希。包含报告的最终值以[分支提交及其 commit.tree.sha](https://api.github.com/repos/deppinthesky128/wdcs-guaji/commits/test/xii-content-02-impl-0)及交付回执为准。独立复核命令如下。

```sh
git rev-parse HEAD 'HEAD^{tree}'
git status --porcelain
git rev-list --left-right --count HEAD...origin/test/xii-content-02-impl-0
git ls-remote origin refs/heads/main refs/heads/test/xii-content-02-impl-0
git diff --name-status cdc600c05c2b7acc9721e6f6e0d6e8562765cf7b..HEAD
```

## 附表 A　固定种子和多种子统计

通道 1、2、3 依次是魂河、葬坑、四极。在线、离线列为秒，败局为败退用时。前 14 列为单个配对样本，后 6 列为每组 100 次随机战斗。TTK 中位数与 P90 只统计胜局，无胜局标为 —。最低生命和耗药按全部样本 P10/P50/P90 列示。科学计数仅在输出时舍入。

|通道|档位|准备|结果|在线|离线|阶段|复苏|击杀|周期回血|复苏回血|HP 伤害|有效 HP|有效 DPS|胜率 %|TTK 中位|P90|最低 HP %|耗药|异常|
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|1|T1|S0|胜|35.3|35.3|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|8.4000e+24|2.3796e+23|100|32.7|35.3|98.711/98.908/99.064|0/0/0|0|
|1|T1|S1|胜|31.4|31.4|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.6800e+24|2.4459e+23|100|28.8|31.4|98.707/98.907/99.057|0/0/0|0|
|1|T1|S2|胜|29.5|29.5|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|2.5180e+23|100|28.8|32.1|98.714/98.88/99.04|0/0/0|0|
|1|T1|S3|胜|27.5|27.5|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|2.7011e+23|100|28.2|30.8|98.678/98.865/99.052|0/0/0|0|
|1|T1.5|S0|胜|5.7|5.7|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|8.4000e+24|1.4737e+24|100|5.1|6.3|100/100/100|0/0/0|0|
|1|T1.5|S1|胜|4.4|4.4|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.6800e+24|1.7455e+24|100|3.8|5.7|100/100/100|0/0/0|0|
|1|T1.5|S2|胜|4.4|4.4|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|1.6882e+24|100|4.4|5.7|100/100/100|0/0/0|0|
|1|T1.5|S3|胜|4.4|4.4|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|1.6882e+24|100|5.1|6.3|100/100/100|0/0/0|0|
|1|T2|S0|胜|8|8|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|8.4000e+24|1.0500e+24|100|6.8|8.6|100/100/100|0/0/0|0|
|1|T2|S1|胜|7.4|7.4|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.6800e+24|1.0378e+24|100|6.2|7.4|100/100/100|0/0/0|0|
|1|T2|S2|胜|7.4|7.4|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|1.0038e+24|100|6.8|8|100/100/100|0/0/0|0|
|1|T2|S3|胜|7.4|7.4|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|1.0038e+24|100|6.8|7.4|100/100/100|0/0/0|0|
|1|T3|S0|胜|3|3|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|8.4000e+24|2.8000e+24|100|2.4|3.6|100/100/100|0/0/0|0|
|1|T3|S1|胜|1.8|1.8|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.6800e+24|4.2667e+24|100|1.8|2.4|100/100/100|0/0/0|0|
|1|T3|S2|胜|1.8|1.8|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|4.1267e+24|100|1.8|2.4|100/100/100|0/0/0|0|
|1|T3|S3|胜|1.8|1.8|3|0|1|0.0000e+0|0.0000e+0|6.0000e+24|7.4280e+24|4.1267e+24|100|1.8|2.4|100/100/100|0/0/0|0|
|2|T1|S0|败|98.4|98.4|3|1|0|2.6000e+24|4.5500e+24|1.9005e+25|2.0150e+25|1.9314e+23|11|97.4|101.4|0/0/0.821|12/12/12|0|
|2|T1|S1|胜|90.9|90.9|3|1|1|1.2513e+24|2.9575e+24|1.7209e+25|1.7209e+25|1.8932e+23|95|89.6|92.9|1.784/8.845/13.379|12/12/12|0|
|2|T1|S2|胜|87|87|3|1|1|1.2513e+24|2.3660e+24|1.6617e+25|1.6617e+25|1.9100e+23|99|87.6|93.5|5.342/11.268/18.393|12/12/12|0|
|2|T1|S3|胜|80.4|80.4|3|1|1|1.2513e+24|2.3660e+24|1.6617e+25|1.6617e+25|2.0668e+23|100|79.1|84.4|13.247/19.675/24.427|12/12/12|0|
|2|T1.5|S0|胜|10.7|10.7|3|1|1|0.0000e+0|4.5500e+24|1.7550e+25|1.7550e+25|1.6402e+24|100|10.1|11.9|99.844/99.856/99.867|0/0/0|0|
|2|T1.5|S1|胜|10.1|10.1|3|1|1|0.0000e+0|2.9575e+24|1.5957e+25|1.5957e+25|1.5800e+24|100|8.8|10.7|99.843/99.856/99.9|0/0/0|0|
|2|T1.5|S2|胜|10.1|10.1|3|1|1|0.0000e+0|2.3660e+24|1.5366e+25|1.5366e+25|1.5214e+24|100|9.4|11.3|99.844/99.853/99.865|0/0/0|0|
|2|T1.5|S3|胜|8.8|8.8|3|1|1|0.0000e+0|2.3660e+24|1.5366e+25|1.5366e+25|1.7461e+24|100|8.2|10.7|99.845/99.856/99.904|0/0/0|0|
|2|T2|S0|胜|17.2|17.2|3|1|1|3.2500e+23|4.5500e+24|1.7875e+25|1.7875e+25|1.0392e+24|100|16|17.8|100/100/100|0/0/0|0|
|2|T2|S1|胜|15.4|15.4|3|1|1|1.7875e+23|2.9575e+24|1.6136e+25|1.6136e+25|1.0478e+24|100|15.4|16.6|100/100/100|0/0/0|0|
|2|T2|S2|胜|15.4|15.4|3|1|1|1.7875e+23|2.3660e+24|1.5545e+25|1.5545e+25|1.0094e+24|100|14.8|16|100/100/100|0/0/0|0|
|2|T2|S3|胜|13.5|13.5|3|1|1|1.7875e+23|2.3660e+24|1.5545e+25|1.5545e+25|1.1515e+24|100|12.9|14.8|100/100/100|0/0/0|0|
|2|T3|S0|胜|4.2|4.2|3|1|1|0.0000e+0|4.5500e+24|1.7550e+25|1.7550e+25|4.1786e+24|100|3.6|4.2|100/100/100|0/0/0|0|
|2|T3|S1|胜|4.2|4.2|3|1|1|0.0000e+0|2.9575e+24|1.5957e+25|1.5957e+25|3.7994e+24|100|3.6|4.2|100/100/100|0/0/0|0|
|2|T3|S2|胜|4.2|4.2|3|1|1|0.0000e+0|2.3660e+24|1.5366e+25|1.5366e+25|3.6586e+24|100|3.6|4.2|100/100/100|0/0/0|0|
|2|T3|S3|胜|3.6|3.6|3|1|1|0.0000e+0|2.3660e+24|1.5366e+25|1.5366e+25|4.2683e+24|100|3.6|4.2|100/100/100|0/0/0|0|
|3|T1|S0|败|28.7|28.7|1|0|0|0.0000e+0|0.0000e+0|3.5585e+24|2.8000e+25|1.2399e+23|0|—|—|0/0/0|12/12/12|0|
|3|T1|S1|败|28.7|28.7|1|0|0|0.0000e+0|0.0000e+0|3.7511e+24|2.8000e+25|1.3070e+23|0|—|—|0/0/0|12/12/12|0|
|3|T1|S2|败|28.7|28.7|1|0|0|0.0000e+0|0.0000e+0|3.7511e+24|2.8000e+25|1.3070e+23|0|—|—|0/0/0|12/12/12|0|
|3|T1|S3|败|28.7|28.7|1|0|0|0.0000e+0|0.0000e+0|3.8409e+24|2.8000e+25|1.3383e+23|0|—|—|0/0/0|12/12/12|0|
|3|T1.5|S0|胜|23.8|23.8|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|1.3647e+24|100|25.7|29.4|96.325/96.958/97.88|0/0/0|0|
|3|T1.5|S1|胜|22.6|22.6|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|1.4372e+24|100|22.6|25.7|96.534/97.255/97.853|0/0/0|0|
|3|T1.5|S2|胜|21.9|21.9|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|1.4831e+24|100|20.7|23.8|96.516/97.166/97.992|0/0/0|0|
|3|T1.5|S3|胜|21.3|21.3|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|1.5249e+24|100|20.7|23.2|96.518/97.131/97.932|0/0/0|0|
|3|T2|S0|胜|43|43|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|7.5535e+23|100|44.2|47.3|100/100/100|0/0/0|0|
|3|T2|S1|胜|39.3|39.3|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|8.2646e+23|100|38.1|40.5|100/100/100|0/0/0|0|
|3|T2|S2|胜|38.1|38.1|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|8.5249e+23|100|37.5|39.3|100/100/100|0/0/0|0|
|3|T2|S3|胜|37.5|37.5|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|8.6613e+23|100|35.6|38.7|100/100/100|0/0/0|0|
|3|T3|S0|胜|8.9|8.9|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|3.6494e+24|100|8.9|9.5|100/100/100|0/0/0|0|
|3|T3|S1|胜|7.7|7.7|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|4.2182e+24|100|7.1|8.3|100/100/100|0/0/0|0|
|3|T3|S2|胜|7.7|7.7|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|4.2182e+24|100|7.1|7.7|100/100/100|0/0/0|0|
|3|T3|S3|胜|7.7|7.7|3|0|1|0.0000e+0|0.0000e+0|2.8000e+25|3.2480e+25|4.2182e+24|100|7.1|7.7|100/100/100|0/0/0|0|

## 附表 B　父版与实施版共同失败清单

位置取自 Node 测试报告，行列对应 tsx 转换后的输出。逐项比较位置、去除耗时后的名称及首条错误行。共 27 组相同记录。

|序号|位置|测试名称|
|---|---|---|
|1|`src/game/engine.test.ts:1:519788`|Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla|
|2|`src/game/stage18Audit.test.ts:1:14141`|Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched|
|3|`src/game/stage18Audit.test.ts:1:23369`|Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility|
|4|`src/game/stage18Audit.test.ts:1:26333`|Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording|
|5|`src/game/stage18Audit.test.ts:1:30611`|Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit|
|6|`src/game/stage18_3a.test.ts:1:8649`|Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity|
|7|`src/game/stage18_3b1.test.ts:1:13562`|Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B|
|8|`src/game/stage18_3b1.test.ts:1:16554`|Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak|
|9|`src/game/stage18_3b1.test.ts:1:18368`|Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal|
|10|`src/game/stage18_3b1.test.ts:1:21077`|Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility|
|11|`src/game/stage18_3b1.test.ts:1:23306`|Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom|
|12|`src/game/stage18_3b1_v2.test.ts:1:2703`|Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately|
|13|`src/game/stage18_3b1_v2.test.ts:1:3771`|Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries|
|14|`src/game/stage18_3b1_v2.test.ts:1:6054`|Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately|
|15|`src/game/stage18_3b1_v2.test.ts:1:7160`|Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly|
|16|`src/game/stage18_3b1_v2_1.test.ts:1:18231`|V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall|
|17|`src/game/stage18_3b1_v2_1_r1.test.ts:1:7631`|R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation|
|18|`src/game/stage18_3b3_2_pet_curve_catchup.test.ts:1:20531`|B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity|
|19|`src/game/stage18_3b3_3_pet_scale_model_b.test.ts:1:17486`|B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants|
|20|`src/game/stage18_3b3_4_pet_special_rewards.test.ts:1:8761`|B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)|
|21|`src/game/stage18_3b3_4_pet_special_rewards.test.ts:1:11624`|B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses|
|22|`src/game/stage18_3b3_5_final_acceptance.test.ts:1:23135`|B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries|
|23|`src/game/stage18_3b3_5_final_acceptance.test.ts:1:32134`|B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)|
|24|`src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts:1:2182`|B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)|
|25|`src/game/stage18_3b3_5_r1_real_progression.test.ts:1:29145`|B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles|
|26|`src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts:1:19213`|B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11|
|27|`src/game/stage18_7_r4_current_realm_breakthrough.test.ts:1:18196`|R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability|
