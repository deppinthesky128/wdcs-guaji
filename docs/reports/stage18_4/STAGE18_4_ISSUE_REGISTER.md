# Stage 18.4｜分级问题总台账（Issue Register）

本次 Stage 18.4 只读专项审计共定位 **15 项实质性问题**：**`P0: 2`、`P1: 5`、`P2: 5`、`P3: 3`**。所有问题均附带精确代码定位、量化复现数据与后续 Stage 18.5 修复指引。

---

## 一、P0 级阻断性问题（2 项）

### ISSUE-01｜[P0] Mod 开启后 R00–R06 怪物按合成满配 D 类样本 100×–1000× 校准，真实新手推图卡死
- **涉及系统**：全局数值平衡、前期地图与突破试炼（R00–R06）
- **代码位置**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`globalBalanceAuditSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts)
- **证据等级**：`E1` + `E3`
- **量化证据与复现**：
  - `bamboo_forest` 同图割裂：`wild_rabbit`（55 HP）免于高倍膨胀，而隔壁 `mountain_pheasant` Mod ON 下飙升至 `39,199 HP / 964 ATK / 1,221 DEF`；
  - `blackwind_camp`（R01）：`bandit_scout` 从 `420 HP` 暴涨至 `277,950 HP`（Sample B 打普通怪 `3,485s L / 3.92s 阵亡`，Sample C `2,868s L / 6.05s 阵亡`），`bandit_chief`（R03 试炼首领）高达 `7,325,500 HP`（C 样本 `1.67s 阵亡`）；
  - `mountain_mine`（R02）：`mine_rat` 高达 `591,600 HP`（Sample C `119.42s L / 6.58s 阵亡`），`mine_guardian` 高达 `15,872,000 HP`。
- **根因**：`REALM_BALANCE_BENCHMARKS[0..6]` 按包含高阶内功/强化叠满的 `D_synthetic`（R00 ATK `1,123`）而非正常前期玩家（Sample B/C ATK `143–216`）锚定。
- **跨系统影响**：迫使玩家与自动化测试退回新手村无限刷 `55 HP` 野兔来跨过 R01–R04，严重破坏前期探索与地图进度节奏。
- **修复建议（Stage 18.5）**：重标 `REALM_BALANCE_BENCHMARKS[0..6]` 锚定至合理 Normal/Full 成长基线，使 R01–R04 正常玩家可在 `3s–12s` 击杀同境普通怪、Boss 战 `15s–45s` 有策略可胜。

### ISSUE-02｜[P0] R13 首图 `spirit_mist_peaks` 因未显式配置 `minRealmIndex` 被全局校准器误降为 R00
- **涉及系统**：地图开放、Mod 怪物校准、V1–V4 衔接（R12–R14）
- **代码位置**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L182)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L131)
- **证据等级**：`E1` + `E3`
- **量化证据与复现**：
  - `spirit_mist_peaks` 仅声明 `unlockCondition: { requireImmortal: true }`，缺少 `minRealmIndex: 13`（也无 `recommendedRealmIndex: 13`）；
  - `getMapCalibrationRealmIndex` 回退读取 `map.minRealmIndex ?? 0`，将其按 **R00** 进行全局校准：首领 `mist_jade_dragon` 原版 `950,000 HP`，校准后 Mod ON 仅为 `2,438,600 HP / 6,871 ATK`，比前一境 **R12 `crimson_demon_lord`（`120,000,000 HP`）倒挂弱了约 50 倍**，比后一境 **R14 `great_wilderness` 首领（`656,000,000 HP`）弱 270 倍**。
- **修复建议（Stage 18.5）**：在 `spirit_mist_peaks` 补全 `minRealmIndex: 13`、`recommendedRealmIndex: 13`（`unlockCondition` 保持 `requireImmortal: true` 联动）并重跑全局校准校验。

---

## 二、P1 级高优先级问题（5 项）

### ISSUE-03｜[P1] `kunpeng_nest` 入口降至 R17 但校准基准仍锁 R18，产生 36× 战力断崖
- **涉及系统**：第一/二卷过渡、R17–R18 推图体验
- **代码位置**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L128)
- **证据等级**：`E1` + `E3`
- **量化证据与复现**：`8e3fea4` 将 `kunpeng_nest.minRealmIndex` 下调为 `17`（化神期），但 `globalBalanceData.ts` 保留至少按 `R18` 校准（R18 普通怪 HP 为 R17 的 **`36.39×`**）。结果 R17 满配 Sample C 进图后打普通怪需 `74,807s` 并在 `13.3s` 阵亡，Boss 更在 `1.72s` 被秒杀。
- **修复建议（Stage 18.5）**：明确策划定位——要么将 `kunpeng_nest` 怪物平滑至 R17.5（可让 R17 成熟 BD 打过小怪、Boss 略有压力），要么补齐 R17 过渡装备（见 `ISSUE-09`）。

### ISSUE-04｜[P1] R29 破境 `999×3` 首领击杀门槛无法自动连刷，需 2,997 次手动挑战且极耗时
- **涉及系统**：R28→R29 终局突破、挂机与离线循环
- **代码位置**：[`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L823-L827)、[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1244)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L326)
- **证据等级**：`E1` + `E3` + `ESTIMATED`
- **量化证据与复现**：`requiredBossCategoryKills` 需要仙尊、仙王、准仙帝各 `999` 次（共 `2,997` 次）。终局首领重生 `3,600s`（有效冷却 `5,400s`），在线与离线在击杀 `respawnSec >= 60` 目标后立即切为 `idle`，导致离线一夜也仅拿 **1 杀**；完整达标即使 30 位首领轮转仍至少耗时 `148.5h @ 1×`（`14.85h @ 10×`）并需 `2,997` 次人工点击。
- **修复建议（Stage 18.5）**：在保留 `999×3` 门槛不变的前提下，为终局首领图增加「跨区轮巡自动挑战 / 冷却就绪自动开战」队列机制并开放离线多轮模拟结算。

### ISSUE-05｜[P1] R26–R29 单境数值跨度 `10^4×–10^6×`，形成极端的专武门槛二极化
- **涉及系统**：R26–R29 战斗数值、终局装备体系
- **代码位置**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)
- **证据等级**：`E1` + `E3`
- **量化证据**：普通怪 HP 从 R26（`7.48e14`）→ R27（`8.80e18`，`11,765×`）→ R28（`8.40e24`，`954,545×`）→ R29（`1.26e31`，`1.50×10^6×`）。Sample B 在 R27/R28 全败（`0.02s–0.31s` 暴毙），而拿到 `eq_mod_daluo_sword_embryo` / 铜棺后的 Sample C 在 R29 直接 `0s` 秒杀。
- **修复建议（Stage 18.5）**：收敛终局武器与怪物单境指数跳跃，让基础等级、功法与多件常规 15 槽套装共同分摊战力权值。

### ISSUE-06｜[P1] 原版（Mod OFF）R23–R26 高阶图未对齐校准，普通构筑卡在旧白字数值下
- **涉及系统**：Vanilla（Mod OFF）R23–R26 进程
- **代码位置**：[`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)
- **证据等级**：`E1` + `E3`
- **量化证据**：Mod OFF 下 R23 `zhetian_forbidden_zones` 普通怪 `Sample C` 需 `28.47s L (die 4.96s)`、首领需 `4.18e8s L (die 0.16s)`；R24/R26 原版首领亦达 `6.69e9s L` 与 `1.62e10s L`。
- **修复建议（Stage 18.5）**：排查并微调原版 R23–R26 原始怪物/掉落白字与同境原版装备匹配度，保障不开 Mod 亦能平滑通向 R29。

### ISSUE-07｜[P1] 第十一卷内容体量尚处早期框架阶段（NPC 2/14、主线 2/15、线索 0/20、套装 5/12）
- **涉及系统**：第十一卷《上苍之上》内容完备度
- **代码位置**：[`aboveHeavensWorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts)
- **证据等级**：`E1`
- **量化证据**：核心 10+1 图、五路淬炼（5×10 级）、9 域净化、5 阶段封印与多阶段首领框架已全，但 NPC 仅 2 位、主线仅 2 条、支线 0 条、`worldLore` 古史线索 0 条、装备 5 件（尚缺成套双 6 件路线）。
- **修复建议**：先经 Stage 18.5 稳定全游戏数值基座后，再在下一大阶段系统性补全 V11 内容体量。

---

## 三、P2 级中优先级体验与数值问题（5 项）

### ISSUE-08｜[P2] 在线与离线挂机存在收益与结算漏项（快杀离线多 +13.8%、遗漏宠物掉率与轻功经验）
- **代码位置**：[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L365-L397)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L886,L961)
- **证据等级**：`E1` + `E3`
- **量化证据**：600s 新手野兔实测在线 `333` 杀 vs 离线 `379` 杀（`+13.81%`）；离线结算遗漏激活宠物 `dropRatePct`（`+8%~+20%`）、`autoSellCommon` 与轻功 `footwork` XP。
- **修复建议**：让在线战斗击杀后保留亚步长残余时间并补齐离线宠物掉率、自动清包与轻功熟练度。

### ISSUE-09｜[P2] 装备体系存在 4 个空白境界桶（R11/R12/R16/R17）及 16 件获取门槛错位
- **代码位置**：[`items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)、[`standardGearData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/standardGearData.ts)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)
- **证据等级**：`E1`
- **量化证据**：133 件装备中，R11、R12、R16、R17 本境掉落/制作数量均为 `0`；共 `16` 件装备的实际获得最低境界（`effectiveMinRealm`）比其 `reqRealmIndex` 高 1 境（含 `eq_mod_daluo_sword_embryo` 标 28 实 29、`eq_immortal_gold_sword` 标 18 实 19）。
- **修复建议**：为 R16 百断山、R17 鲲鹏外探及 R11/R12 武道巅峰各补充 2–4 件对应掉落或锻造过渡装，并将 16 件错位装备的 `reqRealmIndex` 或掉落来源对齐。

### ISSUE-10｜[P2] 资源供应链存在 23 项单源风险材料、14 项零消耗遗物道具与终局丹方经济倒挂
- **代码位置**：[`skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L633)、[`pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L242)
- **证据等级**：`E1`
- **量化证据**：162 项实用材料中 23 项仅单一来源；14 项 `category: 'material'` 剧情/令牌类道具获后永久滞留背包无回收 sink；R26–R29 破境丹药合成需 `22k/45k/75k/99,999` 单位素材，远逊于直接挑战 Boss 掉丹。
- **修复建议**：增加单源素材的宗门/商店或高阶地图保底分流途径；为剧情令牌类加设「古史陈列架转化 / 回收」消耗途径；调优终局丹方与 Boss 直掉经济比。

### ISSUE-11｜[P2] R19+ 宠物固定攻防血面板稀释至 `<0.01%`；仙道内功 240 小时单档门控偏生硬
- **代码位置**：[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L101-L139)、[`skillSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts#L6)
- **证据等级**：`E1` + `E3`
- **量化证据**：赤焰幼麟在 Model B 下即便随境界升至千万级倍率（~619×），面板依旧是固定十万量级，相对 R19+ `10^8–10^37` 人物属性已缩水至 `0.00%`；同时仙道分支 Lv.99 固定 `240h`（1× 速）耗时较长且缺乏中段加速说明。
- **修复建议**：后续评估按角色境界百分比与宠物等阶共同赋能的模式，保持“宠物 BigInt 成长→实际战力反馈”的感官联系。

### ISSUE-12｜[P2] `V11_SAMPLE_A_ANCHOR`（`2.65e12 ATK`）落后当前 R27 真实仙王战力 5 个数量级
- **代码位置**：[`aboveHeavensSystemsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts)
- **证据等级**：`E1` + `E3`
- **量化证据**：`V11_SAMPLE_A_ANCHOR` 标称 `2.65e12 ATK / 1.89e13 HP`，而真实 R27 常规（B 类）已达 `2.62e16 ATK`、满配（C 类）达 `6.42e17 ATK`，直接导致 C 类在 V11 地图用 `0s` 清完所有小怪并 `3.5s–18.5s` 速杀 `85T–5000T` 多阶段首领。
- **修复建议**：在 Stage 18.5 收敛 R26–R29 曲线后，同步重新对齐 V11 的基准锚点或小怪数值。

---

## 四、P3 级低优先级规范与小瑕疵（3 项）

### ISSUE-13｜[P3] `TechniqueDefinition` 缺失 `reqRealmIndex` 字段及 7 条主线任务未显式标注需求境界
- **代码位置**：`techniques.ts`（需通过 `TECHNIQUE_REAL_MIN_REALM` 外部映射辅助）、`q_main_4_bandit_chief` 等 7 条任务。
- **影响**：运行期由前置地图/任务链保驾不会错放，但给静态体检与自动化工具带来冗余维护成本。

### ISSUE-14｜[P3] 2 张 V10 观测/壁垒地图标注 `type: 'adventure'` 却含 0 只怪物
- **代码位置**：`v10_ual_dark_barrier`、`v10_ual_above_heavens_overlook`。
- **影响**：纯叙事观测节点标成 `adventure` 易使玩家误以为可进入挂机刷怪，建议改为 `safe` / `event` 标注或明示纯探索功能。

### ISSUE-15｜[P3] `REALM_BALANCE_BENCHMARKS` 在 R07/R17 出现非单调微降，八域按 R18/R19 卷内切分
- **代码位置**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`eightRegionsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/eightRegionsData.ts)
- **影响**：`R07` 怪血量 `0.87×`、`R17` 怪攻 `0.68×`；八域前四域 `R18` 进入、后四域 `R19` 进入属渐进设计但建议在 UI 明示划分，避免混淆为整体统一 R18。
