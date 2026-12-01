# Stage 18.3-B-2.1 专项一：petScale 属性成长收敛设计报告

> **阶段定位**：Stage 18.3-B-2.1 专项设计（仅做只读审计、数学建模与模拟，**零生产代码修改**）  
> **配套全量模拟数据**：[STAGE18_3B2_1_PET_ATTRIBUTE_SIMULATION.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_PET_ATTRIBUTE_SIMULATION.csv)（4 种模型 × 3 只灵兽 × 3 阶 stageTier × 12 档境界/等级 = **432 行**）

---

## 一、源码实查审计结论

1. **现行 `petScale` 公式与位置**（[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L285-L296)）：
   ```ts
   const petScale = 1 + (petInst.level - 1) * 0.15 + (petInst.stageTier - 1) * 0.4;
   bonusAtk += Math.round(petDef.baseBonuses.atk * petScale);
   bonusDef += Math.round(petDef.baseBonuses.def * petScale);
   bonusHp  += Math.round(petDef.baseBonuses.maxHp * petScale);
   cultivationMult *= 1 + petDef.baseBonuses.cultivationPct * petScale;
   ```
2. **受放大项 vs 不受放大项**：
   - 受 `petScale` 等比放大的 4 项：`atk`、`def`、`maxHp`（三者以**固定平坦值**加进 `bonusAtk / bonusDef / bonusHp`）及 `cultivationPct`（以**全面板连乘因子** `1 + baseBonuses.cultivationPct * petScale` 乘入 `cultivationMult`）。
   - 不受 `petScale` 放大项：`dropRatePct` 仅在在线击杀结算（[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L873-L877)）直接加读取 `petDef.baseBonuses.dropRatePct`（`0.08 / 0.12 / 0.20`）；离线掉落统计结算（[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L855-L858)）目前不加 `dropRatePct`。
3. **宠物属性对人物总面板的实际参与方式**：
   - 仅当前出战宠物（`state.pets.activePetId`）生效，替补宠物 **不叠加属性**。
   - **战斗属性（ATK / DEF / MaxHP）**：宠物加值在 `statsSystem.ts` 第 4 步（L291–293）注入 `bonusAtk / bonusDef / bonusHp`，位于第 5 步基础换算（L300–302）及后续所有百分比乘区（宗门、战斗流派、丹药、鲲鹏、上界协同、V5–V11、神通、称号、祭道之上神丹）之前，因此会被人物总放大倍率 $M$ 放大；但在 R27–R29 中，由于人物境界和装备基础 `bonusAtk` 已达 `1.35e11 ~ 1e23`，固定平坦增量几乎不可见（`R28 Lv.3.35M` 时相对 `5.304e22` 面板不足 $10^{-10}\%$，在 IEEE-754 加法中直接小于 `1 ULP`）。
   - **修为加成（`cultivationMult`）**：在 L294 以连乘进入全局 `cultivationMult`，最终于 L461–463 乘入 `stats.cultivationRate`（再经神通/称号修正）。当放开 `Lv.99` 上限且维持线性 `petScale` 时：`pet_flame_qilin` 在 R28（`Lv.3,349,515`）将把 `cultivationRate` 放大 **`125,608×`**，在 R29（`Lv.41,700,000`）放大 **`1,563,751×`**，彻底架空人物境界（R23–R29 每次破境修为倍率跨度仅 `4.7× ~ 138.9×`）与修炼系统！
4. **在线/离线修为收益共用情况**：
   - 在线打坐/仙道专修（[`engine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L280-L301)）与离线打坐/仙道专修（[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L117-L129)）**完全共用**同一派生属性 `stats.cultivationRate`（模式倍率 `1.35 / 0.65 / 0.45`）；战斗打怪直接给予固定 `monster.cultivationReward`（[`combatSystem.ts:833`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L833) / [`offlineSystem.ts:809`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L809)），不乘 `cultivationRate`。
5. **宠物阶段 `stageTier` 影响**：
   - 现有代码（[`questSystem.ts:147`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L147)）收服初始化均为 `stageTier = 1`，目前尚无进阶消耗/养成入口，但 `normalizePetsState` 与 `statsSystem.ts` 保留 `stageTier >= 1` 接口；现行仅加统一 `+0.4 * (stageTier - 1)`，在高阶百万级后相对 `150,000+` 的等级系数等于零效应。

---

## 二、三种候选收敛模型数学定义（禁止四项同乘同一缩放）

记等级 $L = \max(1, \lfloor \text{level} \rfloor)$，进阶 $T = \max(1, \lfloor \text{stageTier} \rfloor)$，图鉴基础值 $(B_{\text{atk}}, B_{\text{def}}, B_{\text{hp}}, B_{\text{cult}})$ 取自 [`PETS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts#L654-L685) 原生定义（**不改图鉴基础属性**）。

### 模型 A：全属性独立对数递减模型（`Model_A_Log`）
四项各自拥有独立对数膝点、增长斜率、`stageTier` 乘区与软封顶：
- **攻击缩放**：$S_{\text{atk}}(L, T) = \min\!\Big(180,\; \big(1 + 5.2\ln(1 + \frac{L-1}{40})\big)(1 + 0.28(T-1))\Big)$，$\Delta\text{atk} = \operatorname{round}(B_{\text{atk}} S_{\text{atk}})$
- **防御缩放**：$S_{\text{def}}(L, T) = \min\!\Big(220,\; \big(1 + 6.0\ln(1 + \frac{L-1}{35})\big)(1 + 0.35(T-1))\Big)$，$\Delta\text{def} = \operatorname{round}(B_{\text{def}} S_{\text{def}})$
- **生命缩放**：$S_{\text{hp}}(L, T) = \min\!\Big(260,\; \big(1 + 7.2\ln(1 + \frac{L-1}{30})\big)(1 + 0.40(T-1))\Big)$，$\Delta\text{hp} = \operatorname{round}(B_{\text{hp}} S_{\text{hp}})$
- **修为缩放**：$S_{\text{cult}}(L, T) = \min\!\Big(14.0,\; \big(1 + 0.72\ln(1 + \frac{L-1}{80})\big)(1 + 0.12(T-1))\Big)$，$M_{\text{cult}} = 1 + B_{\text{cult}} S_{\text{cult}}$
- **边际与软上限**：边际收益全程严格为 $\Theta(1/L)$ 递减；缺点是 `Lv.1..99` 凡俗期也同步被对数压缩（如 `Lv.99 T1` `pet_flame_qilin` 修为倍率由原版 `4.925×` 降至 `1.40×`）。

### 模型 B：分段平滑软上限模型（`Model_B_SoftCap` · ★ 推荐）
保留 `Lv <= 100` 传统体感并分化四维斜率，`L > 100` 起采用幂次有理渐近软上限：
- **第 1 段（$1 \le L \le 100$）**（在 `L=100` 处左右严格连续）：
  - $S_{\text{atk}} = (1 + 0.15(L-1))(1 + 0.30(T-1))$（$L=100,T=1$ 为 `15.85`）
  - $S_{\text{def}} = (1 + 0.16(L-1))(1 + 0.35(T-1))$（`16.84`）
  - $S_{\text{hp}}  = (1 + 0.18(L-1))(1 + 0.42(T-1))$（`18.82`）
  - $S_{\text{cult}} = (1 + 0.08(L-1))(1 + 0.10(T-1))$（`8.92` → 赤焰幼麟 `3.23×`）
- **第 2 段（$L > 100$，令 $u = L - 100$）**：
  - $S_{\text{atk}}(L, T) = \left(15.85 + 220 \cdot \dfrac{u^{0.45}}{u^{0.45} + 180}\right)(1 + 0.30(T-1))$（`T=1` 渐近上限 `235.85`，`T=3` `377.36`）
  - $S_{\text{def}}(L, T) = \left(16.84 + 260 \cdot \dfrac{u^{0.45}}{u^{0.45} + 160}\right)(1 + 0.35(T-1))$（`T=1` 渐近上限 `276.84`，`T=3` `470.63`）
  - $S_{\text{hp}}(L, T)  = \left(18.82 + 320 \cdot \dfrac{u^{0.48}}{u^{0.48} + 150}\right)(1 + 0.42(T-1))$（`T=1` 渐近上限 `338.82`，`T=3` `623.43`）
  - $S_{\text{cult}}(L, T) = \left(8.92 + 5.08 \cdot \dfrac{u^{0.35}}{u^{0.35} + 60}\right)(1 + 0.10(T-1))$（`T=1` 渐近上限 `14.00`，即赤焰幼麟修为倍率硬渐近封顶 **`4.50×`**；`T=3` 封顶 **`5.20×`**）
- **边际特征**：任意高阶等级增加仍带来微小正增长（永不卡死成零收益），且 R23 (`3.53×`) → R27 (`3.73×~4.17×`) → R28 (`4.20×`) → R29 (`4.27×~4.35×`) 严格收敛，对战斗面板零百分比扰动（**100% 兼容 Stage 18.3-B-1 全部 R28/R29 Boss TTK 验收线**）。

### 模型 C：战斗属性与修为属性完全解耦模型（`Model_C_Decoupled`）
- **战斗属性** = 独立幂次饱和平坦值 + 微量百分比战力光环（使宠物在 R28–R29 高数值环境下仍有可感知战斗存在感）：
  - 平坦值：$S_{\text{atk}} = \min(200, (1 + 2.4(L-1)^{0.32})(1+0.25(T-1)))$、$S_{\text{def}} = \min(240, (1 + 2.8(L-1)^{0.33})(1+0.35(T-1)))$、$S_{\text{hp}} = \min(300, (1 + 3.2(L-1)^{0.35})(1+0.45(T-1)))$。
  - 有界战斗光环百分比（权重 $w_p = \min(1, B_{\text{cult}}/0.25)$，对数进度 $g(L) = \min(1, \frac{\ln(1+(L-1)/500)}{\ln(1+41700000/500)})$）：
    - `atkPct = 3.0% * w_p * (0.2 + 0.8g(L)) * (1 + 0.15(T-1))`（`T=1` 最高 `+3.00%`，`T=3` 最高 `+3.90%`）
    - `defPct = 4.0% * w_p * (0.2 + 0.8g(L)) * (1 + 0.18(T-1))`（`T=1` 最高 `+4.00%`，`T=3` 最高 `+5.44%`）
    - `hpPct  = 5.0% * w_p * (0.2 + 0.8g(L)) * (1 + 0.20(T-1))`（`T=1` 最高 `+5.00%`，`T=3` 最高 `+7.00%`）
- **修为加成**：完全解耦，采用独立饱和上限 $\Delta\text{cultPct} = \min\!\big(1.0 + 0.25(T-1),\; B_{\text{cult}} (1 + 0.45\ln(1+\frac{L-1}{150})) (1+0.15(T-1))\big)$（`T=1` 最高 `+100%`，即 **`2.00×`**；`T=3` 最高 **`2.50×`**）。

---

## 三、R23–R29 实算对比矩阵（以核心终局主宠 `pet_flame_qilin` 赤焰幼麟 · `stageTier = 1 / 3` 为例）

下表数值全部取自 [`STAGE18_3B2_1_PET_ATTRIBUTE_SIMULATION.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_PET_ATTRIBUTE_SIMULATION.csv) 与源码实测无宠面板：

| 境界 / 等级 | 无宠基础面板 (ATK / DEF / HP) | 现行线性 `T1` 修为倍率 | 模型 A `T1` 修为倍率 (ATK/HP贡献%) | ★ 模型 B `T1` / `T3` 修为倍率 (ATK增量) | 模型 C `T1` / `T3` 修为倍率 (ATK%/HP%光环) |
|---|---:|---:|---:|---:|---:|
| **R23 金仙 Lv.4,277** | `3.34e9 / 1.29e9 / 1.80e10` | `161.60×` | `1.97×` (`0.009%`) | **`3.53× / 4.04×`** (`+10,431` / `+16,690`) | `1.63× / 1.82×` (`+1.09% / +1.82%`) |
| **R23 金仙 Lv.15,000** | `3.35e9 / 1.30e9 / 1.80e10` | `563.71×` | `2.19×` (`0.011%`) | **`3.64× / 4.17×`** (`+14,555` / `+23,287`) | `1.77× / 2.00×` (`+1.35% / +2.24%`) |
| **R27 仙王 Lv.34,682** | `2.31e17 / 1.77e14 / 3.07e15` | `1,301.79×` | `2.34×` (`≈0%`) | **`3.73× / 4.27×`** (`+17,897` / `+28,635`) | `1.86× / 2.12×` (`+1.50% / +2.50%`) |
| **R27 仙王 Lv.1,972,296** | `2.31e17 / 1.77e14 / 3.07e15` | `73,962.3×` | `3.07×` (`≈0%`) | **`4.15× / 4.78×`** (`+34,168` / `+54,669`) | `2.00× / 2.50×` (`+2.35% / +3.92%`) |
| **R28 准仙帝 Lv.35,496** | `5.30e22 / 2.94e23 / 6.37e23` | `1,332.31×` | `2.35×` (`≈0%`) | **`3.73× / 4.28×`** (`+17,995` / `+28,792`) | `1.87× / 2.12×` (`+1.51% / +2.51%`) |
| **R28 准仙帝 Lv.3,349,515** | `5.30e22 / 2.94e23 / 6.37e23` | **`125,608.0×`** | `3.17×` (`≈0%`) | **`4.20× / 4.84×`** (`+35,622` / `+56,995`) | `2.00× / 2.50×` (`+2.47% / +4.11%`) |
| **R28 准仙帝 Lv.5,500,000** | `5.30e22 / 2.94e23 / 6.37e23` | `206,251.2×` | `3.25×` (`≈0%`) | **`4.24× / 4.88×`** (`+36,793` / `+58,869`) | `2.00× / 2.50×` (`+2.57% / +4.29%`) |
| **R29 仙帝 Lv.8,420,124** | `1.32e37 / 6.72e38 / 1.19e41` | `315,755.9×` | `3.33×` (`≈0%`) | **`4.27× / 4.92×`** (`+37,661` / `+60,257`) | `2.00× / 2.50×` (`+2.66% / +4.44%`) |
| **R29 仙帝 Lv.15,990,818** | `1.32e37 / 6.72e38 / 1.19e41` | `599,656.9×` | `3.45×` (`≈0%`) | **`4.31× / 4.97×`** (`+38,750` / `+62,000`) | `2.00× / 2.50×` (`+2.80% / +4.66%`) |
| **R29 仙帝 Lv.41,700,000** | `1.32e37 / 6.72e38 / 1.19e41` | **`1,563,751.4×`** | `3.62×` (`≈0%`) | **`4.35× / 5.03×`** (`+39,966` / `+63,945`) | `2.00× / 2.50×` (`+3.00% / +5.00%`) |

*(完整 432 行含 `pet_bamboo_hound`、`pet_iron_ape`、`pet_flame_qilin` 与 `stageTier = 1, 2, 3` 见配套 CSV。)*

---

## 四、选型结论与风险评估

1. **首选推荐（★ 模型 B：分段平滑软上限模型）**：
   - 将 R28–R29 失控的 `125,608× ~ 1,563,751×` 修为倍率安全收敛至 **`3.53× ~ 4.35×`（T1）/ `4.04× ~ 5.03×`（T3）**，绝对不可能取代人物自身境界与功法修炼系统。
   - **战斗属性采用独立有界平坦增量**，不引入任何 `atkPct/defPct/hpPct` 乘区，保证不改变 Stage 18.3-B-1 已严密校准的 R28/R29 Boss TTK 战斗数值线（**0 战斗回归风险**），且为未来 `stageTier` 进阶系统预留清晰的四维区分（`+30% ATK / +35% DEF / +42% HP / +10% Cult` per tier）。
2. **备选推荐（模型 C：战修完全解耦模型）**：
   - 若未来策划希望灵兽在 R28–R29 也直接贡献 `2% ~ 5%` 可感知战斗属性光环，同时将修为加成压至极保守的 `<= 2.0× (T1) / 2.5× (T3)`，可选模型 C；但实施前必须对 Stage 18.3-B-1 R28/R29 全部 TTK 用例做回归验证（因会略微提升玩家面板 `+1%~+5%`）。
