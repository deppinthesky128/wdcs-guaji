# Stage 18.3-B-1 验收补证：R28 四档构筑真实可达性审计报告

> 审计基准提交：`1f0b0c9ef8554164c930244c528ebcda24a2de21`（仓库 `wdcs-guaji` 分支 `main`）  
> 审计对象：`src/game/stage18_3b1.test.ts` 中 `buildLegalR28State()`（T1 `opening` / T2 `graduated` / T3 `high_invest` / T4 `legal_cap`）及底层 `buildBenchmarkPlayerStateForRealm(28)`  
> 审计原则：源码级只读核验，严格区分**游戏内真实可达构筑（`REAL_REACHABLE`）**与**人工模拟压力构筑（`SIMULATED_STRESS_PROFILE`）**。

---

## 一、总览结论：四档测试构筑的真实可达性分类

经逐项对照生产代码验证，`src/game/stage18_3b1.test.ts` 现有 `buildLegalR28State()` 构造的 **T1–T4 全部四档均存在不同程度的人工注入、越权越阶或非真实 ID 问题**，因此均不得归类为纯 `REAL_REACHABLE`，应全部归类为 **`SIMULATED_STRESS_PROFILE`**。同时，本审计另行构造并实测了一套**严格遵守全部游戏正式规则的双轨纯真实可达构筑（`Pure Real-Reachable R28`）**，证明 B1-2 新防具在真实游玩条件下确实成立，但前提必须依赖真实的 R28 前既有成长系统（宗门 + 鲲鹏 4 阶 + 合法称号 + 合法丹药 Buff），而非 bare 0-title 裸号。

| 档位 | 原测试定位 | 审计最终分类 | 关键不合规项（源码证据） |
|---|---|---|---|
| **R28-T1 (`opening`)** | R28 准仙帝开荒（Lv.281，565×5，0 称号） | **`SIMULATED_STRESS_PROFILE`** | 等级/基础属性/三件装备本身合法，但底层 `buildBenchmarkPlayerStateForRealm(28)` **泄漏解锁了 29 个需击败 R28 首领（`end_quasidi_1..10`、黑暗四巨头）乃至 R29 级 `special_boss_corpse_emperor` 才能解锁的天赋**（含 `tal_mod_tahua_eternal` +1000% 全属性），使 HP/ATK/DEF 虚高近 2 倍。 |
| **R28-T2 (`graduated`)** | R28 毕业（Lv.5,000，5,000×5，20 称号） | **`SIMULATED_STRESS_PROFILE`** | ① 基础属性点超支 **`+4,094` 点**（24,975 vs 法定上限 20,881）；② `sect_taixu`、`pet_crimson_qilin` 均非真实 ID；③ 宠物 `level=100, stageTier=5` 无任何升级代码；④ 强行设置 **鲲鹏第 5 阶**，绕过 `tenFiendsSystem.ts:227-233` 的五阶封印锁；⑤ 泄漏 R29 尸骸仙帝天赋 `tal_mod_tahua_eternal`。 |
| **R28-T3 (`high_invest`)** | R28 高投入（Lv.20,000，20,000×5，28 称号） | **`SIMULATED_STRESS_PROFILE`** | 含 T2 全部缺陷，且：① 基础属性点超支 **`+34,094` 点**（99,975 vs 65,881）；② `equipSlot(..., true)` 人工注入 **`baseStats * 8%` 词条**（约 `1e18~1e19` 量级），超出真实 `generateEquipmentAffixes()`（`inventorySystem.ts:84-110`，R28 上限 `+76 ATK / +533 HP`）达 **16–17 个数量级**。 |
| **R28-T4 (`legal_cap`)** | R28 合法上限（Lv.50,000，50,000×5，32 称号） | **`SIMULATED_STRESS_PROFILE`** | 含 T2/T3 全部缺陷，且：① 基础属性点超支 **`+94,094` 点**（249,975 vs 155,881）；② 注入不存在的 Buff ID **`buff_v9_sea_elixir`**（全代码库无定义）。 |

---

## 二、4.1 等级与基础属性点真实可达性审计

### 2.1 游戏正式属性点来源核实

逐一扫描 `src/game/` 全部源码（`rg -n "rewardAttrPoints|unspentAttrPoints|baseAttributes" src/game/`）：

1. **初始创建**：`src/game/systems/saveSystem.ts:94` 赋予初始五维各 `5` 点（合计 25）+ `unspentAttrPoints = 5`。
2. **等级升级**：`src/game/systems/questSystem.ts:41` 每升 1 级固定给予 **`+3` 点可分配属性点**（而非 test 中隐含的 `5` 点/级）。
3. **境界突破（R00–R28）**：累加 `src/game/data/realms.ts` 中索引 `0..28` 全部 `attrPointsReward`，合计 **`5,846` 点**。
4. **成就与支线奖励**：全 `src/game/data/` 中仅 `src/game/data/techniques.ts:695-740` 的 6 项成就配置了 `rewardAttrPoints`，合计 **`33` 点**；其余支线/卷章系统均无额外 `rewardAttrPoints` 产出。

因此，R28 玩家在等级 $L$ 下的**法定最大可分配属性点预算**为：

$$\text{LegalBudget}(L) = 5 + 5846 + 33 + 3 \times (L - 1) = 5884 + 3 \times (L - 1)$$

### 2.2 T1–T4 逐档核算表

| 档位 | 目标等级 $L$ | 升至该级累计经验 `cumXp` | 经验时间可达性 | 测试已分配点数 $5 \times (a - 5)$ | 法定上限 $\text{LegalBudget}(L)$ | 差额（正=超支） | 结论 |
|---|---:|---:|---|---:|---:|---:|---|
| **T1 (`opening`)** | 281 | `5.598e7` | R27/R28 首领单次击杀即可远超 | `2,800`（565×5） | `6,724` | `-3,924`（盈余） | 等级与属性点**合法** |
| **T2 (`graduated`)** | 5,000 | `8.526e10` | 击败 R28 首领（单次 `~2.02e15` XP）1 次即超 | `24,975`（5,000×5） | `20,881` | **`+4,094`（超支）** | **非法超预算** |
| **T3 (`high_invest`)** | 20,000 | `2.918e12` | 击败 R28 首领 1 次即可覆盖 | `99,975`（20,000×5） | `65,881` | **`+34,094`（超支）** | **非法超预算** |
| **T4 (`legal_cap`)** | 50,000 | `3.016e13` | 击败 R28 首领 1 次即可覆盖 | `249,975`（50,000×5） | `155,881` | **`+94,094`（超支）** | **非法超预算** |

> **说明**：由于 R28 首领单次击杀即可提供 `~2.02e15` 经验，`Lv.5,000 / 20,000 / 50,000` 在**经验维度**均可达到（实际上击杀 1 次 `end_quasidi_1` 就会从 Lv.281 直接跳至 Lv.260,165）；但 `buildLegalR28State()` 将五维直接设为与等级相等（相当于 `5 pts/lv`），违背了游戏正式的 `3 pts/lv` 规则，导致 T2/T3/T4 属性点分别超支 `4,094 / 34,094 / 94,094` 点。

---

## 三、4.2 全部 35 个称号真实获取路径审计

`src/game/data/titlesData.ts` 共登记 **`35` 个称号**。逐一核对全部 35 个称号在 `src/game/systems/` 中的真实授予代码路径、前置卷章境界门槛（`minRealmIndex`）与 R28 前可达性如下：

| # | 称号名称 | 品质 | 所属卷章/来源 | 真实授予代码路径（文件:行号） | 卷章最低境界门槛 | R28 前可达 (`reachableAtR28`) |
|---:|---|---|---|---|---|---|
| 1 | `北海踏浪·鲲鹏传人` | epic | V2 · 北海鲲鹏巢 | `tenFiendsSystem.ts:126`（完成鲲鹏传承解锁） | `R18`（`kunpeng_nest`, `minRealmIndex: 18`） | **是**（需 V1 北海海图 + 百断山探索） |
| 2 | `虚神界·奇童论道友` | rare | V3 · 虚神界天骄 | `virtualGodRealmSystem.ts:953`（首胜对应天骄） | `<= R18`（虚神界试炼区 `minRealmIndex`） | **是** |
| 3 | `破妄·重瞳切磋者` | epic | V3 · 虚神界天骄 | `virtualGodRealmSystem.ts:953` | `<= R18` | **是** |
| 4 | `虚神猎鹏者` | rare | V3 · 虚神界天骄 | `virtualGodRealmSystem.ts:953` | `<= R18` | **是** |
| 5 | `虚空裂隙·古影破壁者` | epic | V3 · 虚神界隐藏裂隙 | `virtualGodRealmSystem.ts:812`（试炼奖励） | `<= R18` | **是** |
| 6 | `虚神界破极新星` | rare | V3 · 虚神兑换殿 | `virtualGodRealmSystem.ts:1291`（功勋兑换） | `<= R18` | **是** |
| 7 | `八域天骄榜首` | epic | V3 · 虚神兑换殿 | `virtualGodRealmSystem.ts:1291` | `<= R18` | **是** |
| 8 | `虚神界·同境破阵者` | rare | V3 · 虚神界试炼 | `virtualGodRealmSystem.ts:812` | `<= R18` | **是** |
| 9 | `虚神极速·双翼掠影` | rare | V3 · 虚神界身法试炼 | `virtualGodRealmSystem.ts:812` | `<= R18` | **是** |
| 10 | `虚神深殿·全维破壁者` | epic | V3 · 虚神界深殿 | `virtualGodRealmSystem.ts:812` | `<= R18` | **是** |
| 11 | `虚神破极·万古留名` | legendary | V3 · 虚神界终极试炼 | `virtualGodRealmSystem.ts:812` | `<= R18` | **是** |
| 12 | `天神书院学子` | rare | V4 · 三千道州 | `upperRealmSystem.ts:425`（入学天神书院） | `R19`（`three_thousand_provinces`, `minRealmIndex: 19`） | **是** |
| 13 | `天神书院十强天骄` | epic | V4 · 三千道州 | `upperRealmSystem.ts:642`（书院十强达成） | `R19` | **是** |
| 14 | `十凶力道同袍` | epic | V4 · 仙古遗地 | `upperRealmSystem.ts:1116`（仙古同袍事件） | `R19` | **是** |
| 15 | `火州论剑新锐` | rare | V4 · 三千道州奇遇 | `upperRealmSystem.ts:915`（奇遇事件奖励） | `R19` | **是** |
| 16 | `残剑流光行者` | rare | V4 · 三千道州奇遇 | `upperRealmSystem.ts:915` | `R19` | **是** |
| 17 | `万州寻珍宗师` | rare | V4 · 三千道州奇遇 | `upperRealmSystem.ts:915` | `R19` | **是** |
| 18 | `三千州破阵奇才` | rare | V4 · 三千道州奇遇 | `upperRealmSystem.ts:915` | `R19` | **是** |
| 19 | `万兽潮中不动尊` | epic | V4 · 仙古兽潮 | `upperRealmSystem.ts:915` | `R19` | **是** |
| 20 | `仙古门前讨伐使` | epic | V4 · 仙古遗地 | `upperRealmSystem.ts:915` | `R19` | **是** |
| 21 | `三千道州十杰` | legendary | V4 · 三千道州 | `upperRealmSystem.ts:915` | `R19` | **是** |
| 22 | `帝关阵纹师` | epic | V5 · 九天帝关 | `nineHeavensSystem.ts:579`（修缮防御古阵） | `R20`（`nineHeavensSystem.ts:220`） | **是** |
| 23 | `七王古史考据者` | epic | V5 · 九天帝关 | `nineHeavensSystem.ts:1028`（考据七王古史） | `R20` | **是** |
| 24 | `边荒巡夜使` | epic | V5 · 帝关军需兑换 | `nineHeavensSystem.ts:770`（军需兑换） | `R20` | **是** |
| 25 | `跨渊考史者` | epic | V6 · 异域王族 | `exoticRealmSystem.ts:1102`（异域考史完成） | `R21`（`exoticRealmSystem.ts:176`） | **是** |
| 26 | `跨渊探秘者` | epic | V6 · 异域秘藏兑换 | `exoticRealmSystem.ts:1153`（秘藏兑换） | `R21` | **是** |
| 27 | `边荒烽火见证者` | legendary | V7 · 边荒战局 | `borderWarSystem.ts:317`（边荒主线进度） | `R22`（`borderWarSystem.ts:189`） | **是** |
| 28 | `长生古路探道者` | legendary | V8 · 仙域葬土 | `immortalDomainSystem.ts:175`（踏足长生古路） | `R22`（`immortalDomainSystem.ts:201`） | **是** |
| 29 | `接引古殿修复者` | legendary | V9 · 界海沉浮 | `seaVoyageSystem.ts:725`（修复接引古殿） | `R23`（`seaVoyageSystem.ts:189`，终章需 `R26`） | **是** |
| 30 | `堤坝远眺见证者` | legendary | V9 · 界海堤坝 | `seaVoyageSystem.ts:986`（界海堤坝事件） | `R23–R26` | **是** |
| 31 | `界海远航探索者` | legendary | V9 · 界海补给兑换 | `seaVoyageSystem.ts:1080`（补给兑换） | `R23` | **是** |
| 32 | `堤坝跨越先行者` | mythic | V10 · 终极古地 | `ultimateAncientLandSystem.ts:432`（跨越七重堤坝） | `R27`（`ultimateAncientLandSystem.ts:269`） | **是**（需先达 R27 仙王境） |
| 33 | `深层古殿贯通者` | mythic | V10 · 终极古地 | `ultimateAncientLandSystem.ts:669`（贯通深层古殿） | `R27` | **是** |
| 34 | `上苍通道远眺者` | mythic | V10 · 终极古地终章 | `ultimateAncientLandSystem.ts:1041`（V10 终章观测） | `R27` | **是** |
| 35 | `终极古地观史者` | mythic | V10 · 古地兑换 | `ultimateAncientLandSystem.ts:1234`（古地兑换） | `R27` | **是** |

**称号系统审计结论**：
- 全部 **35/35** 个称号在 `src/game/systems/` 中均有真实、可触发的授予路径，且其卷章入口门槛最高为 **`R27`（仙王境，V10）**，因此在正式游戏中**全部 35 个称号均在 R28 前真实可达**。
- 需诚实指出：`stage18_3b1.test.ts:162,175,192` 直接通过 `Object.keys(TITLE_CATALOG).slice(0, 20/28/32)` 注入称号，跳过了对应卷章的前置探索/试炼/兑换步骤；虽然结论上这些称号在 R28 前本身是可达的，但测试夹具未验证前置卷章状态。

---

## 四、4.3 宗门、宠物、鲲鹏五阶、词条、Buff 与天赋泄漏审计

| 审计项 | `stage18_3b1.test.ts` 原写法 | 真实源码核验 | 判定 |
|---|---|---|---|
| **宗门 ID** | `s.sect.sectId = 'sect_taixu'`（L120） | `techniques.ts:565-652` 中**无 `sect_taixu`**！真实 ID 为 **`sect_taixu_immortal`**（`techniques.ts:631`，`reqRealmIndex: 13`，最高阶位 `太虚道尊` 需 `contribution >= 3000`）。由于 ID 不存在，原测试中宗门加成实际未生效。 | **错误 ID（已核实真实可用 ID）** |
| **宠物 ID 与养成** | `pet_crimson_qilin`, `level: 100, stageTier: 5`（L122-123） | ① `techniques.ts:654-693` 中**无 `pet_crimson_qilin`**（真实 ID 为 **`pet_flame_qilin`**，`techniques.ts:675`）；② 全 `src/` 仅在 `questSystem.ts:147` 以 `level: 1, stageTier: 1` 授予宠物，**全代码库不存在任何宠物升级或升阶系统**！`level=100, stageTier=5` 属于游戏内不可能状态。 | **错误 ID + 不存在的养成上限** |
| **鲲鹏第五阶封印** | `s.tenFiends.entries.kunpeng.stage = 5`（L126） | `tenFiendsSystem.ts:227-233` 明确对第五阶设置了 `spec.futureLocked === true` 硬封印（原因：`第五阶「完整传承」将在后续上界仙域篇章开放（需仙王境以上）`）。当前版本**法定最高仅为第 4 阶**！直接写 `stage = 5` 违背了原著/阶段保护锁。 | **违背鲲鹏五阶封印保护规则** |
| **装备词条** | `equipSlot(..., true)` 注入 `baseStats * 8%`（L40-45） | 真实词条生成函数 `generateEquipmentAffixes()`（`inventorySystem.ts:84-110`）采用线性公式 `base * (1 + reqRealmIndex * 0.45) * (0.8..1.4)`，R28 上限仅为 **`+76 ATK / +57 DEF / +533 HP`**；测试注入的 `8%` 高达 **`~2.4e18 ATK / ~1.9e19 HP`**，偏离真实机制 **16–17 个数量级**。 | **严重人工注入** |
| **丹药 Buff** | `buff_v9_sea_elixir`（L199） | `buff_sword_focus`（`volume2Data.ts:327`）、`buff_iron_skin`（`volume2Data.ts:348`）、`buff_v5_borderland_elixir`（`nineHeavensWorldData.ts:460`）为真实 Buff；**`buff_v9_sea_elixir` 在全代码库中完全不存在**。 | **虚构 Buff ID** |
| **29 个 R28/R29 首领天赋泄漏** | 继承 `buildBenchmarkPlayerStateForRealm(28)`（L131） | `buildBenchmarkPlayerStateForRealm(28)` 仅按 `minRealmIndex <= 28` 批量解锁了 `438` 个天赋，未过滤 `unlockGate.requiredDefeatedBosses`，导致 **29 个需击败 R28 首领（`end_quasidi_1..10`、苍/鸿/羽/灭世）甚至 R29 级 `special_boss_corpse_emperor`（`tal_mod_tahua_eternal`，+1000% 全属性！）的天赋被提前注入 R28 开荒构筑**。 | **严重前置依赖泄漏** |

### 4.4 29 个泄漏天赋完整清单

| 分类 | 数量 | 天赋 ID 列表 | 实际前置首领要求 |
|---|---:|---|---|
| **R29 级首领门控（全 R28 不可达）** | **1** | `tal_mod_tahua_eternal`（他化自在大法-独断万古版，**+1000% ATK/HP/DEF/CritDmg**） | `special_boss_corpse_emperor`（`1.26e32 HP`，R29 级首领） |
| **R28 黑暗四巨头门控（R28 开荒前不可达）** | **18** | `tal_mod_bell_of_time`, `tal_mod_willow_method`, `tal_mod_tahua_quasi`, `tal_mod_six_reincarnation_fist`, `tal_mod_phoenix_nirvana`, `tal_mod_xingtian_battle_soul`, `tal_exp_mod_ex2_1..6`, `tal_exp_mod_ex3_1..3`, `tal_ys_10_zhongjipian`, `tal_bm_10_huangdao_universe`, `tal_hw_09_baojiansha` | `special_boss_cangdi` / `hongdi` / `yudi` / `mieshi` |
| **R28 准仙帝主线首领门控（R28 开荒前不可达）** | **10** | `tal_base_ex3_blood_ocean_body`, `tal_base_ex3_time_sands`, `tal_base_ex3_myriad_dao_blade`, `tal_base_uex_primordial_origin`, `tal_exp_base_ex2_1/3/5/7/9/11` | `end_quasidi_1 / 3 / 5 / 7 / 9 / 10` |

---

## 五、双轨对比实测：剥离全部人工注入后的真实可达 R28 战斗力

为了诚实回答核心验收问题——**“不依赖任何人工注入或泄漏天赋，仅靠游戏内真实可达成长，R28 开荒与成长链路是否真正成立？”**——本审计严格构造了 5 组**零人工注入、零封印绕过、零预算超支、零虚构 ID、零泄漏天赋**的 `REAL_REACHABLE` 构筑，并对 `end_quasidi_1 (Q1)` 与 `end_quasidi_10 (Q10)` 进行在线/离线双模实测：

| 纯真实可达构筑（`REAL_REACHABLE`） | 关键约束（严格合法） | 三流派面板（HP / ATK / DEF） | `end_quasidi_1`（在线/离线） | `end_quasidi_10`（在线/离线） |
|---|---|---|---|---|
| **`real_open_bare`** | Lv.281, 565×5, **409 严格前 R28 天赋（剥离 29 泄漏）**, 0 称号, 0 宗门, 0 宠物, 0 鲲鹏, 0 Buff | HP `1.77e23`<br>ATK `2.46e22–2.93e22`<br>DEF `8.24e22–8.89e22` | blade: **W/W** (`1.05s`)<br>sword: **L/W** (`1.20s`, **在线/离线分裂!**)<br>five_el: **L/L** (`1.20s`) | **三流派全败 L/L** (`0.60s`, 单击 `130.4%–131.3%` 秒杀) |
| **`real_open_20titles`** | 同上 + 真实 `sect_taixu_immortal` + 真实 `pet_flame_qilin` Lv.1/T1 + **鲲鹏 4 阶** + 20 合法 V2–V4 称号 | HP `2.08e23`<br>ATK `6.04e22–7.23e22`<br>DEF `1.39e23–1.54e23` | **三流派全胜 W/W** (`0.70s`, `2p/1m`, 100% 一致) | blade/sword: **L/W** (`0.60s`, **在线/离线分裂!**)<br>five_el: **L/L** (`0.60s`) |
| **`real_open_35titles_3buffs`** | 同上 + 全部 35 个 R28 前合法称号 + 3 个真实丹药 Buff（`buff_sword_focus` / `buff_iron_skin` / `buff_v5_borderland_elixir`） | HP `3.16e23`<br>ATK `9.91e22–1.19e23`<br>DEF `2.99e23–3.31e23` | **三流派全胜 W/W** (`0.35s`, `1p/0m`, 100% 一致) | **三流派全胜 W/W** (`0.70s`, `2p/1m`, 100% 一致) |
| **`real_graduated_legal`** | Lv.5,000, **法定 `4,181×5`（20,880 ≤ 20,881）**, 剥离 R29 `tal_mod_tahua_eternal`, 真实宗门/宠物/鲲鹏 4 阶, 20 称号, R28 掉落披风+双戒, 0 假词条 | HP `7.48e23`<br>ATK `1.20e23–1.43e23`<br>DEF `4.96e23–5.49e23` | **三流派全胜 W/W** (`0.35s`, `1p/0m`) | **三流派全胜 W/W** (`0.35s`, `1p/0m`) |
| **`real_high_invest_legal`** | Lv.20,000, **法定 `13,181×5`（65,880 ≤ 65,881）**, 剥离 R29 `tal_mod_tahua_eternal`, 真实宗门/宠物/鲲鹏 4 阶, 35 称号, 3 真实 Buff, 鸿蒙品质, 0 假词条 | HP `1.30e24`<br>ATK `2.47e23–2.97e23`<br>DEF `1.23e24–1.36e24` | **三流派全胜 W/W** (`0.35s`, `1p/0m`) | **三流派全胜 W/W** (`0.35s`, `1p/0m`) |

### 关键结论
1. **B1-2 方案 C 的两件新防具（`eq_quasidi_astral_armor` + `eq_quasidi_void_greaves`）在真实可达路径下是成立的**：只要玩家正常使用游戏既有系统（太虚仙宗 + 炎麒麟 Lv.1 + 鲲鹏第 4 阶 + 合法称号），无需任何人工注入或越阶泄漏，即可 **100% 在线/离线稳定击杀 Q1（20 称号档）乃至 Q10（35 称号 + 3 真实 Buff 档）**，且 R28 毕业/高投入在严格遵守 `3 pts/lv` 预算与零假词条约束下依然 100% 稳定通关。
2. **但是，若完全不带前 28 境系统（裸号 `real_open_bare`）**：原 `stage18_3b1.test.ts` 中 T1 之所以能 0 称号通关 Q1/Q10，**实质上依赖了 `buildBenchmarkPlayerStateForRealm(28)` 泄漏的 29 个 R28/R29 首领天赋**；剥离后，裸号仅 `blade` 能过 Q1，`sword/five_elements` 均无法稳定通过 Q1，且三流派均被 Q10 一击秒杀。
3. **边缘生存区间暴露出在线/离线轻微判定差异**：在 `real_open_bare (sword vs Q1)` 与 `real_open_20titles (blade/sword vs Q10)` 等“贴着 100% 血线承伤”的边缘构筑中，出现了 **在线战败（`L`）但离线获胜（`W`）** 的分歧，建议后续作为低优先级一致性优化项登记，本补证阶段不擅自修改战斗/离线生产代码。
