# Stage 18.6-A｜R27 战斗难度、装备贡献率与在线离线一致性分析（Combat & Equipment Analysis）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：量化分析 `R27` 核心战场（`endgame_xianwang_domain`、`v10_dam_corpse_belt`、`v11_*`）与相邻阶段（`end_xianzun_1`、`sea_of_realms`、`R28` 过渡）的攻防数值比、武器贡献率分解、战斗时长与失败机理，并逐行比对 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)、[`engine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts) 与 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 的在线/离线掉落及收益一致性。
- **核心源码文件路径**：
  - [`src/game/systems/statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L463-L621)
  - [`src/game/systems/combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L539-L1264)
  - [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L376-L1005)
  - [`src/game/systems/pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L79-L136)
  - [`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)
- **关键函数与数据结构**：`computeDerivedStats`、`tickCombat`、`handleMonsterDefeated`、`calculateAndApplyOfflineProgress`、`rollDropWithPity`、`getEffectiveDropChance`。
- **历史 CSV 基线核验**：23 份受保护历史 CSV 保持 `checked=23, mismatched=0`。

---

## 一、R27 关键敌人属性与玩家攻防对照矩阵

| 目标怪物（所在地图） | 模式 | HP | ATK | DEF | 攻速 / 隐含穿透 | 等效战力与威胁特征 |
|---|---|---|---|---|---|---|
| `end_xianzun_1`（`endgame_xianzun_domain`） | Mod ON | `1.03e16` | `4.91e14` | `8.64e11` | `1.62` / `ignDef 0.46, ignDod 0.65, critRed 0.55` | R26 入门首领；玩家 R27 空手即可瞬秒 |
| `end_xianzun_1`（同上） | Vanilla OFF | `6.75e14` | `6.25e13` | `4.10e13` | `1.15` / `0` | 原版 R26 首领，R27 可轻松碾压 |
| `dark_quasi_emperor_echo`（`sea_of_realms`） | Mod ON | `3.11e14` | `1.31e11` | `5.97e10` | `1.57` / `ignDef 0.43, ignDod 0.61, critRed 0.51` | **R28 突破试炼 Boss，弱于 R27 主怪达 3,000+ 倍** |
| `dark_quasi_emperor_echo`（同上） | Vanilla OFF | `1.00e15` | `1.15e13` | `2.80e12` | `1.22` / `0` | 同上，玩家可零阻碍直接突破 R28 |
| `mob_v10_cb_ash_wisp`（`v10_dam_corpse_belt`） | Mod ON | `1.83e19` | `3.99e16` | `3.58e17` | `1.35` / `0` | R27 V10 首个普通怪，高防（`3.58e17`）压制除刀开天外所有无专武流派 |
| **`end_xianwang_1`**（`endgame_xianwang_domain`） | **Mod ON** | **`1.21e20`** | **`2.48e16`** | **`2.56e17`** | `1.65` / `ignDef 0.47, ignDod 0.66, critRed 0.56` | **R27 主境第一只 Boss，防御高出常规 R27 入场攻击力 `~6,300×`–`9,000×`** |
| **`end_xianwang_1`**（同上） | **Vanilla OFF** | **`6.75e17`** | **`6.25e16`** | **`4.10e16`** | `1.15` / `0` | **原版防御同样高出常规 R27 入场攻击力 `~5,200×`–`7,400×`** |
| `end_xianwang_10`（`endgame_xianwang_domain`） | Mod ON / OFF | `2.20e20` / `1.35e19` | `4.50e16` / `1.25e18` | `4.66e17` / `8.19e17` | `1.65` / `1.40` | R27 守关 Boss |
| `v11_boss_source_reflection`（`v11_reflection_seal_domain`） | Mod ON | `1.00e15` | `1.70e12` | `1.75e12` | `1.18` / `ignDef 0.18, ignDod 0.24, critRed 0.42` | 独立 V11 锚定曲线，弱于 R27 `end_xianwang_1` 约 `10^5` 倍 |
| `end_quasidi_1`（`endgame_quasidi_domain`，R28） | Mod ON / OFF | `1.16e26` / `1.35e20` | `1.95e23` / `1.25e19` | `1.82e23` / `8.20e18` | `1.67` / `1.15` | R28 首领，靠 R28 可锻造装（`4.50e22 ATK`）可稳步推进 |

---

## 二、武器贡献率精确分解（`computeDerivedStats` 实测）

在相同 R27 合法底座（含 R26 胸甲 `eq_xianwang_crown_armor`、R24–R27 可锻造防具饰品、全可达天赋/功法/技能/神兽，**无武器对照组 vs 装上不同武器**）下的面板总 ATK 与武器真实贡献占比如下：

| 模式 | 武器配置（品质倍率） | 面板总 `ATK` | 武器贡献增量 `ΔATK` | 武器占总 `ATK` 比例 | 相对 R24 武器总攻倍率 |
|---|---|---:|---:|---:|---:|
| **Mod ON** | **空手（无武器）** | `2.8273e13` | `0` | `0.00%` | `1.00×` |
| **Mod ON** | `eq_emperor_dao_blade`（R24，`4.5e7 × 5.2`） | `2.8322e13` | `+4.864e10` | **`0.1717%`** | `1.00×` |
| **Mod ON** | `eq_v10_dam_warden_sword`（V10，`1.58e6 × 4.0`） | `4.015e13`（含剑道树） | 剑器基础 `< 1e9` | **`< 0.01%`** | `~1.00×` |
| **Mod ON** | `eq_v11_seal_origin_sword`（V11，`5.2e9 × 5.2`） | `3.3894e13` | `+5.621e12` | `16.5838%` | `1.20×` |
| **Mod ON** | **`eq_xianwang_void_halberd`**（R27，`3.8e14 × 4.0`） | **`3.1600e17`**（剑道树 `4.487e17`） | **`+3.160e17`** | **`99.9911%`** | **`11,157.4×`** |
| **Vanilla OFF** | **空手（无武器）** | `5.5165e12` | `0` | `0.00%` | `1.00×` |
| **Vanilla OFF** | `eq_emperor_dao_blade`（R24，`4.5e7 × 5.2`） | `5.5261e12` | `+9.558e9` | **`0.1730%`** | `1.00×` |
| **Vanilla OFF** | **`eq_xianwang_void_halberd`**（R27，`3.8e14 × 4.0`） | **`6.2092e16`**（剑道树 `8.817e16`） | **`+6.209e16`** | **`99.9911%`** | **`11,236.3×`** |

**核心数学因果解释**：
1. 伤害公式（[`combatSystem.ts:560-563`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L560-L563)）核心项为：
   $$\text{physicalPart} = \max\left(1,\; \text{ATK} \times \text{skillMult} - \text{DEF}_{\text{mon}} \times 0.65 \times \max(0.15, 1 - \text{armorPen})\right)$$
2. 在无 `eq_xianwang_void_halberd` 时，玩家仅凭境界底座 `realm.bonuses.atk = 1.35e11` 加成后 `ATK ≈ 2.8e13–1.3e14`；而 `end_xianwang_1` 的减防后门槛为：
   - **Mod ON**（`DEF = 2.56e17`，假设 `armorPen = 0.50`）：`2.56e17 × 0.65 × 0.50 = 8.32e16`（即便满破甲上限 `0.85` 也需 `2.50e16` ATK 才能刚刚破防 1 点以外的伤害）。
   - **Vanilla OFF**（`DEF = 4.10e16`）：`4.10e16 × 0.65 × 0.50 = 1.33e16` 破防门槛。
3. 未达到破防门槛时，`physicalPart` 强制钳位为 **`1`**（即使加上技能倍率、暴击、剑气附加和五行伤害，单次命中仅数千万至百亿，面对 `1.21e20` 血量耗时需要上万小时），同时玩家身板（`maxHp ≈ 3.5e15–1.5e16`，`def ≈ 2e14`）被 Boss `2.48e16–6.25e16` ATK 在 **0.85s–6.0s** 内击穿归零。
4. 装备上 `eq_xianwang_void_halberd` 后，面板 ATK 直接跨越 `6.2e16–4.49e17`，瞬间超出 `end_xianwang_1` 破防门槛数倍并实现 **`0.40s–0.43s` 稳定一击击杀**。

---

## 三、失败类型定性（对照任务书第 3.5 节五类分类）

| 情形分类 | 在 R27 实际对应判定 | 源码证据 |
|---|---|---|
| 1. **打不过第一只 R27 Boss** | **命中（完全成立）** | 所有 A–G 与 Vanilla V_A–V_E 在 `end_xianwang_1` 胜率均为 **`0%`**（无解，0.85s–6.0s 暴毙） |
| 2. **能击败第一只 Boss，但无法持续推进** | 不适用 | 第一只 `end_xianwang_1` 即完全无法击败 |
| 3. **可以依靠普通怪掉落逐步成长** | **不成立（断路）** | ① `endgame_xianwang_domain` 为纯首领图，**无任何普通怪**；② `v10_dam_corpse_belt` 有普通怪但常规构筑胜率 `0%`（仅 `刀开天` 35% 偶胜），且 V10 地图与锻造武器最高仅 `1.58e6 ATK`，根本不掉落或不生产 `R27` 级主战武器 |
| 4. **必须借助 R28 后回头刷装备** | **命中（现状唯一通路）** | 经 R24 `sea_of_realms/dark_quasi_emperor_echo`（`0.40s` 100%胜）突破 R28 后锻造 `eq_quasidi_abyss_halberd`（`3.0e19`），`0.4s` 反手回刷 R27 |
| 5. **装备攻低但其他合法成长系统足以成型** | **不成立** | 即使拉满 R27 可达天赋、神兽、`406` 点道树（含体修反震与刀修开天无视防御），仍 0% 击败 `end_xianwang_1` |

---

## 四、在线与离线一致性专项核查（第 3.6 节）

通过逐行比对 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1142-L1182) 与 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L881-L924)，核验结果如下：

| 机制维度 | 在线实现 (`combatSystem.ts` / `engine.ts`) | 离线实现 (`offlineSystem.ts`) | 是否存在 R27 武器获取渠道差异？ |
|---|---|---|---|
| **装备掉落表与保底计数器** | 遍历 `monster.drops`，调用 `rollDropWithPity`（20×/50×缩减 + 4/6/8 杀保底，`pityCounters` 共享持久化） | 遍历 `monster.drops`，使用同一 `getEffectiveDropChance` 与 `getDropPityThreshold` 共享 `pityCounters` | **无来源差异**（仅当击杀数 `>=1` 时均同步触发） |
| **宠物掉落率加成 (`dropRatePct`)** | L1144–1151 计算 `dropRateBonus = 1 + petDef.baseBonuses.dropRatePct` 并传入 `rollDropWithPity` | **L886 缺失**：`getEffectiveDropChance(d, def)` 未乘以 `dropRateBonus` | **存在概率期望微差**（不产生独占来源，6 杀保底兜底仍一致） |
| **掉落装备品质升阶 (`upgradeChance`)** | L1168 传入 Boss `0.35` / 精英 `0.20` / 普通 `0.08` | **L916 缺失**：未传 `upgradeChance`，回落到 `inventorySystem.ts:148` 默认值 **`0.08`** | **存在品质概率差**（不影响能不能获得武器） |
| **自动出售与批量上限 (`autoSellCommon`)** | L1158 检查 `settings.autoSellCommon` 自动卖白装 | 无 `autoSellCommon`，但每批非堆叠掉落保留最多 **6** 件（制作 **12** 件），超出部分按 `def.sellPrice` 自动折现 | **不影响仙器/灵宝**（`eq_xianwang_void_halberd` 为 `immortal`） |
| **锻造材料与收集** | 单次触发消耗材料与精通省料判定 | 按时间与 `preserveResourceChance` 批量结算，超 12 件装备自动折算铜钱 | **一致，无离线独有材料或武器** |
| **防卡死安全撤退** | 打不过直接阵亡安全回城（`currentHp * 0.35`），无掉落 | 离散模拟阵亡立即触发 `retreatedSafely = true`，`kills = 0`，无掉落 | **一致**（`end_xianwang_1` 线上线下均 `0` 收益撤退） |

---

## 五、结论与未确认事项

- **结论**：R27 主战武器贡献率高达 **`99.9911%`**，导致在未拿到 `eq_xianwang_void_halberd` 前玩家攻击力滞留在破防线（`2.5e16–8.3e16`）之下达 3 个数量级；在线与离线在 `eq_xianwang_void_halberd` 获取上完全一致（均因胜率为 `0%` 而双端不可得），仅离线侧存在宠物掉落加权与 Boss 品质升阶率偏低两项常规一致性瑕疵（只记不改）。
- **未确认事项**：`offlineSystem.ts` L379 中 `daoOff.defFactorMult` 对不同道树流派的离散/稳态映射是否完全等价于 `combatSystem.ts` L553 `hasAbsArmorPen ? 0 : ...`（实测 `D2_BladeKaitian` 在线打 `mob_v10_cb_ash_wisp` `35%`、离线 `0 kills`，已在现象中观察到在线开天暴击期望更具优势，但未改动或重平衡离线模块）。
