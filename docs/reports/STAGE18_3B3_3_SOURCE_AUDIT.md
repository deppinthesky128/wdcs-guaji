# Stage 18.3-B-3-3｜宠物属性成长模型 B 实施前源码审计报告

**仓库**: `deppinthesky128/wdcs-guaji`  
**分支**: `test/stage18-3b1-v2-real-progression`  
**基线提交**: `d631fa489fec3a8648acf95bda6f3ad1e3f6ef98`（含 B-3-1、B-3-2、R1、R1.1）  
**冻结主干**: `origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`  

---

## 一、`petScale` 定义与全库调用链审计

### 1.1 当前唯一定义位置

| 模块 / 函数 | 位置 | 现行定义 |
|---|---|---|
| [`computeDerivedStats`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L285-L296) | `src/game/systems/statsSystem.ts` L285–296 | `const petScale = 1 + (petInst.level - 1) * 0.15 + (petInst.stageTier - 1) * 0.4;`<br>`bonusAtk += Math.round(petDef.baseBonuses.atk * petScale);`<br>`bonusDef += Math.round(petDef.baseBonuses.def * petScale);`<br>`bonusHp += Math.round(petDef.baseBonuses.maxHp * petScale);`<br>`cultivationMult *= 1 + petDef.baseBonuses.cultivationPct * petScale;` |
| [`PETS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts#L654-L685) | `src/game/data/techniques.ts` L654–685 | 定义 3 只灵兽基础加成（`pet_bamboo_hound`、`pet_iron_ape`、`pet_flame_qilin`） |
| [`ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L480-L483) | `src/components/ProgressionViews.tsx` L480–483 | 仅静态显示 `pet.baseBonuses.atk` / `maxHp` / `dropRatePct`，尚未展示按当前 `level` 与 `stageTier` 缩放后的实际加成 |
| [`resolveCombatLoot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L872-L877) | `src/game/systems/combatSystem.ts` L872–877 | 仅读取不受 `petScale` 放大的固定掉率 `petDef.baseBonuses.dropRatePct` |

### 1.2 完整调用链

1. **角色属性计算统一入口**：[`computeDerivedStats(state)`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L99)
   - 仅当前出战灵兽（`state.pets.activePetId && state.pets.owned[state.pets.activePetId]`）参与计算；未出战灵兽**不叠加**属性。
2. **在线与离线共用链路**：
   - 在线战斗：[`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L324) 调用 `computeDerivedStats(state)`；
   - 在线打坐：[`advanceGame`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L261) 调用 `computeDerivedStats(state)`；
   - 离线战斗与离线打坐：[`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L82) 调用 `computeDerivedStats(state)`；
   - 角色属性总览 UI：[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L589) `useMemo(() => computeDerivedStats(gameState), [gameState])`。
3. **重复计算核查**：全库除 `statsSystem.ts` L290 外，**不存在**第二处 `petScale` 或宠物战力缩放计算；唯一展示不一致隐患位于 `ProgressionViews.tsx` 灵兽卡片仅显示静态 `baseBonuses`。

---

## 二、属性参与顺序与乘区污染核查

1. **四维属性如何进入 `computeDerivedStats`**：
   - `bonusAtk`、`bonusDef`、`bonusHp` 在第 4 步（L291–293）作为**平坦增量**注入基础加值池，与第 1 步装备基础、`realm.bonuses.atk/def/hp`、第 2 步技能、第 3 步功法相加后进入第 5 步（L300–302）基础换算；
   - `cultivationMult` 在第 4 步（L294）以因子 `(1 + baseBonuses.cultivationPct * scaleCult)` 乘入全局修炼速度乘区；
   - `dropRatePct` 不经 `petScale` 缩放，保持原值。
2. **顺序与相互关系**：
   - 灵兽自身倍率顺序：`基础值 baseBonuses × 等级软上限倍率 levelScale_d(L) × 阶位独立倍率 tierMult_d(T)`；
   - **未加入 `baseAttributes`**：经查 `attrs.strength / constitution / agility / boneRoot / comprehension` 未混入任何宠物属性；
   - **未新增百分比战斗乘区**：模型 B 维持平坦加值语义，不引入 `atkPct / defPct / hpPct` 光环乘区；
   - **境界与阶位不互扰**：`realm.bonuses` 与宠物平坦值仅相加不互相乘算；`stageTier` 加成仅作用于宠物自身单次计算，不被突破或其他系统重复叠加。

---

## 三、旧存档兼容性与缓存状态审计

- [`PetInstance`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L832-L837) 仅包含 `{ id, level, xp, stageTier }`，**无任何缓存的战斗属性字段**。
- 读档链路（[`parseSaveJson`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L503-L515) → [`normalizePetsState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L394-L488)）：
  - 对缺失/非法 `stageTier` 统一归一化为 `Math.max(1, Math.floor(rawTier))`（非有限或 `< 1` 回退为 `1`）；
  - 对 `Lv.99`、`Lv.100`、`Lv > 100` 旧宠按当前 `level` 与 `xp` 结算追赶后，下一次 `computeDerivedStats(state)` 自动以模型 B 实时派生四维加成，无需迁移旧缓存字段或重置宠物等级/经验。

---

## 四、现行公式 vs 模型 B 目标公式完整对照（来源：B-2.1 已批准文档）

依据已提交并获批准的 [STAGE18_3B2_1_PET_SCALE_DESIGN.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_PET_SCALE_DESIGN.md#L44-L57) 与本次任务书第三节，所有参数唯一确定如下（无需猜值）：

### 4.1 现行公式（待替换）

$$\text{petScale}(L, T) = 1 + 0.15(L - 1) + 0.40(T - 1)$$

四维（ATK、DEF、HP、Cultivation）共用同一线性公式；放开 `Lv.99` 上限后在 R28（Lv.3.35M）导致 `pet_flame_qilin` `T1` 修为倍率暴涨至 **`125,608×`**、在 R29（Lv.41.7M）暴涨至 **`1,563,751×`**，且高等级下 `0.40(T - 1)` 阶位加法被百万级线性项稀释殆尽。

### 4.2 模型 B 目标公式（`Model_B_SoftCap`）

记合法安全整数等级 $L \in [1, 9{,}007{,}199{,}254{,}740{,}991]$、合法阶位 $T \ge 1$（默认非有限或 $< 1$ 回退 `1` 并发出异常审计）：

**阶位独立乘法加成**（与等级成长解耦，仅乘算一次）：
- $M_{\text{atk}}(T) = 1 + 0.30(T - 1)$
- $M_{\text{def}}(T) = 1 + 0.35(T - 1)$
- $M_{\text{hp}}(T) = 1 + 0.42(T - 1)$
- $M_{\text{cult}}(T) = 1 + 0.10(T - 1)$

**第 1 段（$1 \le L \le 100$，严格连续衔接点 $L = 100$）**：
- $S_{\text{atk}}(L, T) = (1 + 0.15(L - 1)) \cdot M_{\text{atk}}(T)$（$L=100, T=1 \Rightarrow 15.85$）
- $S_{\text{def}}(L, T) = (1 + 0.16(L - 1)) \cdot M_{\text{def}}(T)$（$L=100, T=1 \Rightarrow 16.84$）
- $S_{\text{hp}}(L, T) = (1 + 0.18(L - 1)) \cdot M_{\text{hp}}(T)$（$L=100, T=1 \Rightarrow 18.82$）
- $S_{\text{cult}}(L, T) = (1 + 0.08(L - 1)) \cdot M_{\text{cult}}(T)$（$L=100, T=1 \Rightarrow 8.92$）

**第 2 段（$L > 100$，令 $u = L - 100 > 0$，采用有理幂次渐近软上限）**：
- $S_{\text{atk}}(L, T) = \left(15.85 + 220 \cdot \dfrac{u^{0.45}}{u^{0.45} + 180}\right) \cdot M_{\text{atk}}(T)$（`T1` 渐近 `235.85`，`T3` 渐近 `377.36`）
- $S_{\text{def}}(L, T) = \left(16.84 + 260 \cdot \dfrac{u^{0.45}}{u^{0.45} + 160}\right) \cdot M_{\text{def}}(T)$（`T1` 渐近 `276.84`，`T3` 渐近 `470.628`）
- $S_{\text{hp}}(L, T) = \left(18.82 + 320 \cdot \dfrac{u^{0.48}}{u^{0.48} + 150}\right) \cdot M_{\text{hp}}(T)$（`T1` 渐近 `338.82`，`T3` 渐近 `623.4288`）
- $S_{\text{cult}}(L, T) = \left(8.92 + 5.08 \cdot \dfrac{u^{0.35}}{u^{0.35} + 60}\right) \cdot M_{\text{cult}}(T)$（`T1` 渐近 `14.00` $\Rightarrow$ 赤焰幼麟修为倍率 `4.50×`；`T3` 渐近 `16.80` $\Rightarrow$ `5.20×`）

### 4.3 现行与目标在既有基线测试中的差异与风险评估

1. **Lv.1 T1 不变性**：$L=1, T=1$ 时四维倍率均为 `1.0`，现有初始态及 Stage 18.3-B-1 固定 Lv.1 宠物基准用例数值完全不变。
2. **Lv.2–100 四维分化影响**：旧版全属性用 `0.15`，模型 B 下 `DEF(0.16)` / `HP(0.18)` 略增、`Cult(0.08)` 温和收敛，`T > 1` 由独立乘区生效。经全库搜索，`engine.test.ts` / `globalBalance.test.ts` / `stage18Audit.test.ts` 中无硬编码依赖旧线性斜率 `0.15` 的面板数值断言。
3. **Lv > 100 高等级极值稳定性与浮点安全**：
   - 将有理分式以数学等价的 $\frac{1}{1 + K / u^p}$ 实现，规避 IEEE-754 高位段 `up + K` 舍入导致的 1 ULP 非单调抖动，并确保直到 `Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）仍保持有限、严格正增（或浮点下非递减）且 `< 渐近极限`；
   - 对非安全整数、越界等级（`> MAX_COMPUTABLE_PET_LEVEL`）、`NaN`/`Infinity`/`< 1` 等级或阶位以及潜在乘法溢出实施 fail-closed 防护，通过 `recordPetXpAnomaly` 审计并回退至安全基值，绝不静默返回 `NaN`/`Infinity` 或负值。
4. **面板显示统一风险消除**：抽取统一导出函数 `computePetScaleModelB` 与 `computePetBonuses`，由 `computeDerivedStats` 与 `ProgressionViews.tsx` 灵兽卡片共同调用，确保 UI 面板、角色面板、在线战斗、离线结算 100% 同源。
