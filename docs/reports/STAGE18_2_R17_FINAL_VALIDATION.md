# Stage 18.2：R17 方案 B 完整实战可行性复核报告

- **验收日期**：2026-11-30
- **审核依据**：[`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L52)、[`src/game/systems/globalBalanceAuditSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts)、[`src/game/stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts) Test 6 & Test 8
- **结论**：**PASS（完全通过）**。R17 方案 B 在严格排除 R18 装备、功法、天赋、称号及丹药越级注入后，使 R17 正常毕业、高投入与极限合法三种配置均能稳定击败同境界普通怪、精英怪与区域 Boss，且在线 `tickCombat` 与离线 `calculateAndApplyOfflineProgress` 完全对齐。

---

## 一、`globalBalanceData.ts` 源码实装参数核对

直接核对 [`REALM_BALANCE_BENCHMARKS[17]`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L52) 源码注册值：

| 参数字段 | 源码实装值 | 文档目标值 | 是否完全一致 | 说明 |
| :--- | ---: | ---: | :---: | :--- |
| `realmIndex` / `realmName` | `17` / `化神期·初期` | `17` / `化神期·初期` | 是 | 无新增境界 |
| `unit1X` | `3.60e7` | `3.60e7` | 是 | 相比 R16 (`2.53e7`) 平滑增长 `1.42×`（原 Stage 15 为 `2.99e8`） |
| `normal` (`2X`) | `HP 7.20e7 / ATK 1.55e5 / DEF 1.60e5` | `DEF 1.60e5` | 是 | 2× 基准小怪 |
| `elite` (`5X`) | `HP 1.80e8 / ATK 2.30e5 / DEF 2.68e5` | `DEF 2.68e5` | 是 | 5× 基准精英 |
| `boss` (`50X`) | `HP 1.80e9 / ATK 3.20e5 / DEF 4.40e5` | `HP 1.80e9 / ATK 3.20e5 / DEF 4.40e5` | 是 | 50× 区域 Boss（`百断古猿王`、`玄冥妖皇残魂`） |
| `subStats` | `aspd 1.39 / ignDef 0.34 / ignDodge 0.48 / critRed 0.39` | — | 是 | 维持标准副属性曲线 |
| `isMidpointCalibrated` | `false` | — | 是 | 采用真实可达上限独立重估口径 |

### 为何采用 `unit1X = 3.60e7`（`Boss HP 1.80e9 / ATK 3.20e5`）而非草案 `5.0e7`（`ATK 6.5e5`）？

对照 Stage 18.1 草案（[`STAGE18_1_DECISION_PROPOSALS.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_1_DECISION_PROPOSALS.md#L12)）与实装数据：
1. 若采用草案 `unit1X = 5.0e7 / HP = 2.5e9 / ATK = 6.5e5`，虽然 `blade` 能在 `13.4s` 击杀，但 **`CfgA` 正常毕业剑修/五行（`DEF = 2.39e5`, `HP = 4.52e6`）面对 `6.5e5 ATK` 时承伤接近 `~3.8e5/s`，理论死亡时间仅为 `~11.9s`**, 而五行流（`TTK ~26s`）仍会在击杀前因不吃瞬回丹而阵亡。
2. 实装值 `unit1X = 3.60e7`（`1.42×` R16 `2.53e7`，完全消除了 `11.8×` 虚高跃迁）将 `boss.atk` 同步收敛至 `3.20e5`、`boss.hp` 收敛至 `1.80e9`，使 `CfgA` 三个主流流派（刀、剑、五行）承伤均降至 `~9.5e4/s`，**存活时间稳定 `46.4s–47.7s`，大幅高于 TTK（`11.36s–19.94s`）**，在 **零丹药介入、无 R18 装备与 0 称号** 下达成全流派无痛通关。

---

## 二、三种真实玩家配置明细（严格 `realmIndex <= 17`）

所有配置均通过 `buildBenchmarkPlayerStateForRealm(17, { modEnabled: true, mode: 'reachable' })` 构造，称号固定 **`0` 个**（虚神界与鲲鹏巢均需 `R18`），绝不提前装配 R18 装备或天赋：

| 维度 | A. R17 正常毕业配置 (`CfgA`) | B. R17 高投入毕业配置 (`CfgB`) | C. R17 极限合法配置 (`CfgC`) |
| :--- | :--- | :--- | :--- |
| **装备来源** | R13–R15 真实掉落顶装（核心武器 `eq_wilderness_bone_blade` 原品阶 `+0`） | 全身品阶 `+1` + R17 级 `atk/armorPen/earthDmg` 三词条 | 全身品阶 `+2` + 4 词条满额 + 基础五维属性全 `200`（仍保持 `enhanceLevel: 0`） |
| **功法来源** | 凡俗 6 门 + `tech_five_elements`（太虚五行诀 Lv.100，`15.376×`） | 同左（全部 `<= R17` 合法获取） | 同左（排除鲲鹏/六道/无始等 `>= R18` 功法） |
| **天赋 / 称号** | `285` 门 `getTalentEffectiveMinRealm <= 17` 天赋（`100%` 悟透）/ `0` 称号 | 同左 / `0` 称号 | 同左 / `0` 称号 |
| **临时丹药 Buff** | `0` 丹药 | `凝锋剑心` (`+18% ATK/+8% 暴率`) + `玄铁护体` (`+22% DEF`) | `凝锋剑心` + `玄铁护体` + `镇关护道丹` (`+12% ATK/+14% DEF/+4% 暴率`) |
| **HP (`maxHp`)** | `4,518,371` (`4.52e6`) | `4,683,239` (`4.68e6`) | `4,887,551` (`4.89e6`) |
| **ATK (`blade/sword/five`)** | `819,245` / `646,391` / `598,506` | `1,017,146` / `802,543` / `743,085` | `1,196,818` / `944,329` / `874,385` |
| **DEF (`blade/sword/five`)** | `253,855` / `239,486` / `239,486` | `329,325` / `310,683` / `310,683` | `403,765` / `380,910` / `380,910` |
| **命中 / 闪避 / 攻速** | `hit 1.66` / `dodge 0.92` / `aspd 3.20/s` | 同左 | 同左 |
| **暴率 / 暴伤 / 破甲** | `90.0%` / `24.96×` (`22.59×` 五行) / `0.48` (`0.12` 剑/五行) | `90.0%` / 同左 / **`0.65`**（全流派达上限） | `90.0%` / 同左 / **`0.65`** |

---

## 三、全配置 × 全怪物层级 × 三流派实战验收结果

测试目标：`baiduan_silver_roc`（普通 `7.20e7 / DEF 1.60e5`）、`baiduan_ancient_beast`（精英 `1.80e8 / DEF 2.68e5`）、`baiduan_stone_ape`（区域 Boss `1.80e9 / DEF 4.40e5 / ATK 3.20e5`）。

| 配置 | 目标怪物 (`tier`) | 战斗流派 | 普攻 DPS | 技能增量 DPS | 合计实战 DPS | 理论 TTK | 承伤 /s | 死亡时间 | 在线 `tickCombat` | 离线 (`25s` 内) | 一致性判定 |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **CfgA 正常毕业** | `silver_roc` (普通) | `blade/sword/five` | `~0.8~1.5e8` | — | `1.5e8 ~ 2.6e8` | `0.28 ~ 0.47s` | `<2.5e4` | `>180s` | **`0.35s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgA 正常毕业** | `ancient_beast` (精英) | `blade/sword/five` | `~0.7~1.2e8` | — | `1.2e8 ~ 2.1e8` | `0.86 ~ 1.48s` | `~2.4e4` | `>180s` | **`0.35~0.70s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgA 正常毕业** | **`baiduan_stone_ape` (Boss)** | **`blade`** | `3.11e7` | `1.27e8` | **`1.58e8`** | **`11.36s`** | `94,667` | **`47.7s`** | **`9.80s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgA 正常毕业** | **`baiduan_stone_ape` (Boss)** | **`sword`** | `1.78e7` | `9.78e7` | **`1.16e8`** | **`15.57s`** | `97,432` | **`46.4s`** | **`14.35s`** 击杀 | **`14s=0杀 / 15s=1杀`** | 完全一致 (`<5%` 误差) |
| **CfgA 正常毕业** | **`baiduan_stone_ape` (Boss)** | **`five_elements`** | `1.33e7` | `7.70e7` | **`9.03e7`** | **`19.94s`** | `97,432` | **`46.4s`** | **`17.15s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgB 高投入** | `baiduan_stone_ape` (Boss) | `blade` | `4.23e7` | `1.59e8` | **`2.01e8`** | **`8.97s`** | — | **`58.4s`** | **`6.65s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgB 高投入** | `baiduan_stone_ape` (Boss) | `sword` | — | — | `1.53e8` | **`11.76s`** | — | **`55.9s`** | **`10.85s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgB 高投入** | `baiduan_stone_ape` (Boss) | `five_elements` | — | — | `1.20e8` | **`14.97s`** | — | **`55.9s`** | **`12.25s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgC 极限合法** | `baiduan_stone_ape` (Boss) | `blade` | — | — | `2.37e8` | **`7.60s`** | — | **`74.2s`** | **`5.95s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgC 极限合法** | `baiduan_stone_ape` (Boss) | `sword` | — | — | `1.81e8` | **`9.95s`** | — | **`69.6s`** | **`8.05s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |
| **CfgC 极限合法** | `baiduan_stone_ape` (Boss) | `five_elements` | — | — | `1.42e8` | **`12.66s`** | — | **`69.6s`** | **`10.15s`** 击杀 | **`1` 杀 (`ret=false`)** | 完全通过 |

---

## 四、验收核查点回答

1. **普通怪、精英怪、区域 Boss 层次是否清晰？**
   - **极其清晰**（`0.35s` 秒普怪 → `0.35–0.70s` 清精英 → `6–17s` 稳杀区域 Boss），兼顾刷材料爽快感与 Boss 阶段战感。
2. **破防下限是否不再扭曲真实输出？**
   - **已彻底消除**。Boss DEF 从 `5.89e6` 下调为 `4.40e5`，即便在几乎无破甲的剑修/五行路线（`effDef = 2.52e5`）下，`ATK 5.99e5 ~ 6.46e5` 也拥有 `3.46e5 ~ 3.94e5` 净物理普攻穿透空间，普攻不再触底为 `1`。
3. **高投入与极限配置表现是否合情合理？**
   - 从 `CfgA` 到 `CfgB` 再到 `CfgC`，Boss TTK 按 `11.36s → 8.97s → 7.60s`（在线 `9.80s → 6.65s → 5.95s`）梯度递减，存活余量从 `47.7s → 58.4s → 74.2s` 稳步扩大，没有一刀秒杀碾压，也无卡关。
4. **R17 与相邻境界衔接**：R16 突破进入 R17 无断点，R17 刷满即可自然积攒虚空炼化丹/应对鲲鹏试炼跨入 R18。**R17 方案 B 验收彻底通过。**


---

## 五、追加变更记录：地区首领等级系数 `(1 + level%)` 接入后实测复核

依据用户拍板对全部 100 名地区首领（不含 6 大终局序列图、特殊/V11 首领）统一应用 `*(1 + level / 100)`：
- `baiduan_stone_ape`（`Lv.118` → `2.18×`）：`HP 3.924e9` / `ATK 6.976e5` / `DEF 9.592e5`；
- `kunpeng_remnant`（`Lv.125` → `2.25×`）：`HP 4.050e9` / `ATK 7.200e5` / `DEF 9.900e5`（成功与 `baiduan_stone_ape` 拉开等级差距）。
- **变难提示（0 瞬回丹条件）**：
  - `baiduan_silver_roc`（普通）与 `baiduan_ancient_beast`（精英）三配置 × 三流派仍全部稳定击破；
  - `baiduan_stone_ape`（`3.924e9`）在 **0 瞬回丹** 约束下，仅 **`CfgC`（极限合法 `blade`）** 可于 `14.35s` 在线击杀及离线 `1` 杀；`CfgA` / `CfgB` 在 0 丹药时会在 `13.70s–16.55s` 阵亡/离线撤退，常规通关需配合恢复丹药或先借炼药突破至 R18。
