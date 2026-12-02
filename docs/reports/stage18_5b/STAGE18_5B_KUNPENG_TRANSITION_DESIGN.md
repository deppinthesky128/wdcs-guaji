# Stage 18.5-B｜鲲鹏巢（`kunpeng_nest`）R17/R18 过渡校准设计报告

- **核心依据**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L234-L260)、[`explorationData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/explorationData.ts#L1270-L1346)、[`realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L99)

---

## 一、R17/R18 战力断层精确成因与前置约束

1. **突破防死锁前提**：[`MOD_REALM_EXPLORATION_GATES[18]`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L99) 要求突破 `R17 化神期 → R18 炼虚期` 前先完成 `kunpeng_nest` 全部 4 条 `main` 探索（包含击杀 3× `kunpeng_sea_serpent`、1× `kunpeng_rune_warden`、1× `kunpeng_trial_avatar`），故 `8e3fea4` 将 `kunpeng_nest.minRealmIndex` 定在 `17`。
2. **原有校准冲突**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts) 原逻辑将 `kunpeng_nest` 强制取 `Math.max(18, recommendedRealmIndex ?? 18)`，使其直接套用 `REALM_BALANCE_BENCHMARKS[18]`；但 `R17 → R18` 普通基准之间存在 **`36.39× HP / 23.48× ATK / 46.06× DEF`** 的剧烈跨度，导致 `kunpeng_trial_avatar`（`61,308,000,000 HP / 7,956,000 ATK / 18,720,000 DEF`）将合法 R17 玩家（哪怕含道树满配）在数秒内击杀，形成实质探索死锁。
3. **禁止采取的错误改法**：
   - 将 `minRealmIndex` 调回 18 会直接复发 R18 突破死锁；
   - 把 `kunpeng_nest` 并入 `getIntraRealmMapGradient` 的 `r = 17` 桶会令 `baiduan_mountain` 梯度从 `1.0` 跌落为 `0.7`（违反“百断山怪物继续使用原 R17 校准基准”）；
   - 修改全局 R18 基准会破坏整个第二卷、八域及后段曲线。

---

## 二、方案对比与选定

| 候选方案 | 描述 | 是否改变 `baiduan_mountain` / `R18` 正图 | R17 过渡体验与平滑度 | 决策 |
|---|---|---|---|---|
| **方案 A/C 混合（采用，`f = 0.35`）** | 保留 `kunpeng_nest` `early (0.4)` 梯度，仅在 `applyModGlobalMonsterCalibration` 中用 `interpolateGeometric(R17, R18, 0.35)` 生成专属局部过渡基准 `getKunpengNestTransitionBenchmark()` | **0 影响**（百断山、北海、八域完全不变） | 前承百断山 **`1.46×–1.53× HP / 1.29×–1.31× ATK`** 渐进增压，后接北海外围仍有 **`10.70× HP / 8.72× ATK`** 炼虚境突破飞跃 | **采用** |
| 对数中值 (`f = 0.50`) | $\sqrt{R_{17} \times R_{18}}$ | 0 影响 | Boss 仍高达 `10.17B HP / 1.54M ATK`，对常规 R17 体修/散配偏高压 | 调优下调至 `0.35` |
| 纯退回 R17 (`f = 0.0`) | 直接套用 `R17 × 0.4` 或 `1.0` | 若进桶会拉低百断山为 `0.7` | 要么倒挂低于百断山，要么与百断山完全同档失去突破感 | 弃用 |

---

## 三、公式推导与衍生数值验证（`KUNPENG_NEST_TRANSITION_FRACTION = 0.35`）

沿用 [`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts) 已有的对数几何插值 `interpolateGeometric(a, b, 0.35)` 与线性插值 `interpolateLinear(a, b, 0.35, decimals)`，并保持历史梯度 `MAP_GRADIENT_FACTORS.early = 0.4` 及 `(1 + level / 100)`：

- **过渡基准值**：`unit1X = 126,660,611`，`normal = 253,321,222 HP / 467,844 ATK / 611,352 DEF`，`elite = 633,303,055 HP / 681,811 ATK / 1,025,617 DEF`，`boss = 6,333,030,554 HP / 1,008,426 ATK / 1,673,419 DEF`。
- **上下衔接实测对照（Mod ON）**：

| 地图节点（怪物） | 校准基准 | HP | ATK | DEF | 相对前图/后图跨度 |
|---|---|---:|---:|---:|---|
| **前图**：`baiduan_mountain` / `baiduan_silver_roc` (Normal Lv.104) | `R17 × 1.0` | `146,880,000` | `316,200` | `326,400` | — |
| **前图**：`baiduan_mountain` / `baiduan_ancient_beast` (Elite Lv.110) | `R17 × 1.0` | `378,000,000` | `483,000` | `562,800` | — |
| **前图**：`baiduan_mountain` / `kunpeng_remnant` (Boss Lv.125) | `R17 × 1.0` | `4,050,000,000` | `720,000` | `990,000` | — |
| **本图**：`kunpeng_nest` / `kunpeng_sea_serpent` (Normal Lv.122) | **$R_{17}^{0.65} \cdot R_{18}^{0.35} \times 0.4$** | **`224,949,245`** | **`415,445`** | **`542,881`** | 高出百断山普通怪 **`1.53× HP / 1.31× ATK`** |
| **本图**：`kunpeng_nest` / `kunpeng_rune_warden` (Elite Lv.128) | **$R_{17}^{0.65} \cdot R_{18}^{0.35} \times 0.4$** | **`577,572,386`** | **`621,812`** | **`935,363`** | 高出百断山精英怪 **`1.53× HP / 1.29× ATK`** |
| **本图**：`kunpeng_nest` / `kunpeng_trial_avatar` (Boss Lv.134) | **$R_{17}^{0.65} \cdot R_{18}^{0.35} \times 0.4$** | **`5,927,716,599`** | **`943,887`** | **`1,566,320`** | 高出百断山试炼 Boss **`1.46× HP / 1.31× ATK`** |
| **后图**：`beihai_outer` / `bh_sea_sovereign` (Boss Lv.142) | `R18 × 0.4`（未动） | `63,404,000,000` | `8,228,000` | `19,360,000` | R18 炼虚正式图仍高 **`10.70× HP / 8.72× ATK`** |

---

## 四、多类 R17 构筑实测战斗结果（E3：在线 + 离线统一核验）

使用真实 [`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) 与 [`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)（600s 离线样本）实测结果：

| 构筑样本 | 配置定位（真实可达 vs 合成基线） | `kunpeng_sea_serpent` | `kunpeng_rune_warden` | `kunpeng_trial_avatar` | 设计预期评估 |
|---|---|---|---|---|---|
| **`B17_Entry`（真实初入，0道树）** | Lv.171 / 技能 45 / +5 装 / 20 天赋 / 0 道树（`真实可达`） | **W（可清入口怪）** | **W（可清精英）** | `stage18_5b.test.ts` 验证入口可控 | 允许刚破化神刷外围怪与精英积累，保留试炼首领压力 |
| **`D17_NoDao`（合成基线，0道树）** | `buildBenchmarkPlayerStateForRealm(17)` 无道树（`合成基准`） | **在线 `0.4s` W / 离线 10m `465` 杀** | **在线 `1.1s` W / 离线 10m `1` 杀** | 在线 `21.5s` 阵亡 / 离线安全撤退（消除 0.8s 瞬杀） | 未修道树难以硬吃试炼 Boss，形成合理养成门槛 |
| **`D17_BladeDao`（合成基线+刀修道树）** | `buildBenchmarkPlayerStateForRealm(17)` + 合法 R17 刀修道树（`合成基准`） | **在线 `0.7s` W / 离线 10m `521` 杀** | **在线 `0.4s` W / 离线 10m `1` 杀** | **在线 `7.4s` W / 离线 10m `1` 杀**（`>=3s` 挑战度保留） | 攻伐流配合成型道树后可稳健攻克试炼主宰 |
| **`D17_BodyDao`（合成基线+体修道树）** | `buildBenchmarkPlayerStateForRealm(17)` + 合法 R17 体修道树（`合成基准`） | **在线 `0.4s` W / 离线 10m `315` 杀** | **在线 `1.4s` W / 离线 10m `1` 杀** | **在线 `45.9s` W / 离线 10m `1` 杀** | 防御持久流亦可通过常规站撸打赢，彻底打通主线突破 |
| **`B17_Mid`（真实挂机中配+道树）** | Lv.200 / 技能 65 / +8 装 / 45 天赋 / R17 刀修道树（`真实可达`） | **在线 W / 离线稳定清怪** | **在线 W / 离线 `retreatedSafely: false`** | **在线 W / 离线 `retreatedSafely: false`** | 验证不靠合成极限状态、按正常挂机节奏亦可破 R18 |
