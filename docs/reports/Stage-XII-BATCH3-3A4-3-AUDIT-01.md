# Stage XII-BATCH3-3A4-3-AUDIT-01｜R29 十三阶境界被动抗蚀与抗蚀上限只读可行性审计报告

---

## 1. 固定基线 SHA 与工作区状态

| 核验项 | 实际确认值 |
|---|---|
| 当前审计分支 | `test/xii-batch3-3a4-3-audit-01` |
| 固定源码基线 / 分支起点 `HEAD` | `eff2a6a6d9359a4e6f7e02d06b2db21de5e4cc6c` |
| 固定父分支（`test/xii-batch3-3a4-2-r1`） | `eff2a6a6d9359a4e6f7e02d06b2db21de5e4cc6c` |
| 设计冻结基线（`test/xii-batch3-3a4-design-01` R16） | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` |
| 本地 / 远端 `main`（未修改、未合并） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 源码 / 测试 / 配置 / CSV / 历史报告变动 | **0 处修改**（严格只读审计，仅新增本审计报告） |

---

## 2. 全部相关源码文件与关键函数位置

| 模块文件 | 关键符号 / 行号 | 在当前体系中的职责 |
|---|---|---|
| [`src/game/data/volume12WorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts) | `VOLUME12_R29_INTERNAL_TIERS`（L142–154）<br>`VOLUME12_XIANDI_INTERNAL_SUBSTAGES`（L197–228）<br>`VOLUME12_JIDAO_SUB_STAGES`（L241–269）<br>`VOLUME12_R29_CANONICAL_STAGES`（L286–300）<br>`VOLUME12_MAPS`（L702–1580） | 定义 11 阶占位旧表（不可用）、仙帝三子阶（`entry`/`refined`/`peak`）、祭道三子阶（`initial`/`steady`/`deep`）、**13 阶权威规范表（`order: 0..12`）**及 28 张第十二卷地图的 `v12CorruptionRatePerMin` 与 `v12CorruptionEnvMult`。 |
| [`src/game/systems/volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) | `V12_CORRUPTION_RESIST_CAP = 0.75`（L96）<br>`resolveCanonicalStageDef`（L1182–1210）<br>`cloneVolume12State`（L3086–3375）<br>`enterVolume12`（L3492–3545）<br>`getCanonicalV12R29StageInfo`（L3625–3636）<br>`resolveV12R29StageFromStructuredInput`（L3639–3651）<br>`attemptV12R29InternalBreakthrough`（L4880–4975）<br>`getV12CorruptionResistance`（L4981–5000）<br>`settleV12CorruptionExposure`（L5002–5130）<br>`purifyV12CorruptionSafely`（L5132–5155）<br>`useV12PurificationPill`（L5157–5180） | 持有旧上限常量 `0.75`；负责 R29 规范阶段解析、统一抗蚀率计算、唯一在线/离线侵蚀暴露结算入口，以及净蚀扣减与坏结局上锁调用。 |
| [`src/game/systems/v12ScalingSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v12ScalingSystem.ts) | `resolveV12CanonicalStageDef`（L140–186）<br>`evaluateV12RealmMultiplier`（L192–206）<br>`evaluateV12PanelMultipliers`（L352–389） | 存在第二套同构 R29 阶段解析函数 `resolveV12CanonicalStageDef`，用于 `M_realm` / `M_panel` 缩放计算（未参与抗蚀计算）。 |
| [`src/game/systems/engine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts) | `advanceGame`（L265–346）<br>`tickGame`（L352–405） | 在线 10Hz 与确定性模拟步进入口；在 `'wall_clock'` 去重或 `'simulated'` 模式下仅经由 `settleV12CorruptionExposure` 结算 V12 侵蚀。 |
| [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) | `calculateAndApplyOfflineProgress`（L101–1286，V12 挂接于 L1202–1225） | 按起始活动捕获 `v12ExposureMapId` 与 `v12ExposureSec` 并经由 `settleV12CorruptionExposure(..., { isOffline: true, now: settlementNow })` 结算离线侵蚀。 |
| [`src/game/systems/characterAppearanceSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts) | `snapshotModSaveBucket`（L135–185）<br>`toggleModPack`（L440–485） | Mod OFF/ON 切换时统一经由 `cloneVolume12State` 迁移并还原 `volume12` 字段（含 `r29InternalTier` / `r29StageId` / `jidaoSubStage` / `xiandiInternalSubStage`）。 |
| [`src/components/Volume12View.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx) | `resistPct`（L81）<br>R29 子阶与 13 阶网格（L281–329）<br>侵蚀监测显示（L381） | 唯一渲染 V12 抗蚀率的 UI 视图；目前仅显示汇总整数百分比 `抗性 {resistPct}%`。 |
| [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx) | 10Hz 主循环（L882–965）<br>登录/切回离线入口（L822–880, L1020–1065） | 驱动在线与离线引擎并刷新 `gameState` 状态触发 UI 重渲染。 |

---

## 3. R29 十三阶字段映射表

结合 [`VOLUME12_R29_CANONICAL_STAGES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L286-L300) 与 [`VOLUME12_XIANDI_INTERNAL_SUBSTAGES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L197-L228) 核对 D02 冻结数值：

| 正式阶段名称 | `r29StageId` | `r29InternalTier` | `xiandiInternalSubStage` / `jidaoSubStage` | 规范 `order` | D02 境界被动抗蚀 | 当前代码现状 |
|---|---|---:|---|---:|---:|---|
| 仙帝锚点：初踏高原 | `r29_xiandi_internal` | `0` | `entry` / `'none'` | `0` | `0.10` | 尚未写入（当前无境界被动） |
| 仙帝锚点：三道沉淀 | `r29_xiandi_internal` | `0` | `refined` / `'none'` | `0` | `0.10` | 尚未写入 |
| 仙帝锚点：极巅临界 | `r29_xiandi_internal` | `0` | `peak` / `'none'` | `0` | `0.10` | 尚未写入 |
| 半步祭道一重 | `r29_half_jidao_1` | `1` | `jidaoSubStage: 'none'` | `1` | `0.15` | 尚未写入 |
| 半步祭道二重 | `r29_half_jidao_2` | `2` | `'none'` | `2` | `0.20` | 尚未写入 |
| 半步祭道三重 | `r29_half_jidao_3` | `3` | `'none'` | `3` | `0.25` | 尚未写入 |
| 半步祭道四重 | `r29_half_jidao_4` | `4` | `'none'` | `4` | `0.30` | 尚未写入 |
| 半步祭道五重 | `r29_half_jidao_5` | `5` | `'none'` | `5` | `0.35` | 尚未写入 |
| 半步祭道六重 | `r29_half_jidao_6` | `6` | `'none'` | `6` | `0.40` | 尚未写入 |
| 半步祭道七重 | `r29_half_jidao_7` | `7` | `'none'` | `7` | `0.45` | 尚未写入 |
| 半步祭道八重 | `r29_half_jidao_8` | `8` | `'none'` | `8` | `0.50` | 尚未写入 |
| 半步祭道九重 | `r29_half_jidao_9` | `9` | `'none'` | `9` | `0.55` | 尚未写入 |
| 祭道初成 | `r29_jidao_initial` | `10` | `jidaoSubStage: 'initial'` | `10` | `0.60` | 尚未写入 |
| 祭道稳固 | `r29_jidao_steady` | `10` | `jidaoSubStage: 'steady'` | `11` | `0.65` | 尚未写入 |
| 祭道深耕 | `r29_jidao_deep` | `10` | `jidaoSubStage: 'deep'` | `12` | `0.70` | 尚未写入 |

> **核验说明**：在 `VOLUME12_R29_CANONICAL_STAGES` 中，`r29_xiandi_internal` 的 `tier === 0` 且 `order === 0`；无论 `xiandiInternalSubStage` 为 `entry` / `refined` / `peak`，均统一映射到 `order = 0`，天然共用 `0.10`，不会错误裂变成三个不同 order。`half_step_jidao` 1–9 依次映射到 `order = 1..9`（`0.15..0.55`），`jidao` 三个独立子阶段（`initial` / `steady` / `deep`）依次映射到 `order = 10..12`（`0.60 / 0.65 / 0.70`）。

---

## 4. 境界抗蚀数据权威来源判断与缺失冲突审计

### 4.1 数据定义与代码路径对照

1. **禁止来源**：[`VOLUME12_R29_INTERNAL_TIERS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L142-L154) 仅 11 项且将祭道三阶合并为单个 `tier: 10`；显示文案 `label` / `getEffectiveRealmDisplay` 同样不可用于数值推导。
2. **唯一数据权威来源**：[`VOLUME12_R29_CANONICAL_STAGES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L286-L300)（`order: 0..12` 连续一一对应 `0.10 + 0.05 * order`）。
3. **当前阶段解析入口存在两份重复实现**：
   - `volume12System.ts` 的 [`resolveCanonicalStageDef`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1182-L1210)（通过导出 [`getCanonicalV12R29StageInfo`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3625-L3636) 与 [`resolveV12R29StageFromStructuredInput`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3639-L3651) 对外提供）。
   - `v12ScalingSystem.ts` 的 [`resolveV12CanonicalStageDef`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v12ScalingSystem.ts#L140-L186)。
   - 两者均忽略显示名称和 UI 字符串，但均只以 `r29InternalTier` 为第一优先级，存在如下两项边界缺口：
     - **缺口 A（缺少 R29 前置门禁）**：`getCanonicalV12R29StageInfo(state)` 对未满 R29（`realmIndex < 29`）或尚未正式开启第十二卷（`enteredAt == null`）的状态也会返回 `order = 0` 条目；若 `getV12CorruptionResistance` 直接按 `order = 0` 给 `0.10`，则非 R29 / 未开启 V12 的角色也会获得 `0.10` 被动抗蚀。
     - **缺口 B（`r29InternalTier` 缺失或非整数但 `r29StageId` 合法时降级丢阶）**：两份解析器在 `Number(v12.r29InternalTier)` 非 `0..10` 整数时均静默回退 `tier = 0` 并直接走 `if (tier < 10)`，未尝试用合法 `v12.r29StageId`（或 `jidaoSubStage`）恢复对应阶级。

### 4.2 建议的统一纯函数权威入口（本阶段未实现）

后续 `3A4-3` 应将 [`VOLUME12_R29_CANONICAL_STAGES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L286-L300) 扩充权威字段 `passiveCorruptionResist`（严格等于 `Number((0.10 + 0.05 * order).toFixed(2))`），并在 `volume12System.ts` 中提供单一导出纯函数 `getV12PassiveRealmResistance(state: GameState): number`：
- 当 `!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || state.stage !== 'immortal' || !state.volume12?.enteredAt` 时返回 `0`；
- 经由结构化规范阶段解析（优先 `r29InternalTier` 合法整数 + `jidaoSubStage`/`r29StageId` 回退，当 `r29InternalTier` 缺失/非法时允许合法 `r29StageId` 兜底识别，绝不读 `label`/显示名称），读取 `stageDef.passiveCorruptionResist`。

---

## 5. 在线/离线抗蚀完整调用链与一致性核验

经全仓检索，除 `getV12CorruptionResistance(state)` 外，生产代码内**不存在**任何第二处读取功法主动抗蚀、直接读取 `0.75` 旧上限或使用不同侵蚀公式的入口（`combatSystem.ts` 与 `statsSystem.ts` 均不直接扣减或结算 `v12Corruption`）。

### 5.1 完整生产调用链

1. **在线逐帧 / 在线地图与在线战斗暴露**：
   - `App.tsx` 10Hz 主循环（`L918`） -> `advanceGame(next, dt, { now, speedMultiplier })`（`engine.ts:265`）
   - -> 拆分子步调用 `tickGame(state, step, { now, timeMode, _v12FrameBudgetSec })`（`engine.ts:352`）
   - -> `'wall_clock'` 模式下依据 `v12CorruptionLastSettledAt` 裁剪本帧 V12 时长预算 `v12Dt`（`engine.ts:378–389`）
   - -> `settleV12CorruptionExposure(state, v12Dt, state.currentMapId, { isOffline: false, now, timeMode })`（`volume12System.ts:5002`）
   - -> 读取 `const resist = getV12CorruptionResistance(state)`（`volume12System.ts:5066`）
   - -> 计算 `rawDelta = (elapsedSec / 60) * ratePerMin * (1 - resist) * envMult`（`volume12System.ts:5068`）
   - -> 单调更新 `v12CorruptionLastSettledAt` 与 `'online'` 来源标记；若 `nextVal >= 100` 且非 `shatter_origin` 则原子触发 `commitV12OnlineCorruption100Lock` 并中止该帧后续战斗/修炼/采集/产出（`engine.ts:396–399`）。

2. **离线修炼 / 离线采集 / 离线战斗与撤退暴露**：
   - `App.tsx` 登录离线 `useEffect`（`L849`）或 `visibilitychange` 切回分支（`L1044`） -> `calculateAndApplyOfflineProgress(next, elapsedSec, { now, windowStartAt })`（`offlineSystem.ts:101`）
   - -> 前置 `checkGlobalSaveWriteAccess` 放行后，按活动源预捕获 `v12ExposureMapId` 与实际暴露秒数 `v12ExposureSec`（修炼/空闲取 `initialMapId` 与 `durationSec`；采集取 `action.reqMapId ?? initialMapId` 与 `effectiveGatherSec`；战斗取 `combatActivity.mapId` 与战败撤退截断的 `combatActualExposureSec`）
   - -> 按 `v12CorruptionLastSettledAt` 裁剪未消费秒数 `v12UnconsumedSec`（`offlineSystem.ts:1208–1214`）
   - -> 仅当 `isV12Map(v12ExposureMapId) && v12UnconsumedSec > 0` 时调用 `settleV12CorruptionExposure(state, v12UnconsumedSec, v12ExposureMapId, { isOffline: true, now: settlementNow })`（`offlineSystem.ts:1221`）
   - -> 共享 `getV12CorruptionResistance(state)`（`volume12System.ts:5066`）与同套 `(elapsedSec / 60) * ratePerMin * (1 - resist) * envMult` 公式
   - -> 执行离线 60 硬规则（`start < 60 ? Math.min(60, nextVal) : start`，`volume12System.ts:5074`）并更新水位线与 `'offline'` 来源标记。

### 5.2 在线/离线一致性数学推演结论

- **抗蚀只应用一次**：`tickGame` 的多子步循环（`sum(step) = elapsed`）与离线单次结算（`v12UnconsumedSec`）均为时间维度线性累加，`resist` 作为常数因子 `(1 - resist)` 仅在每次暴露结算乘一次，绝不因 `advanceGame` 子步拆分、首帧去重或离线窗口裁剪而复利或重复叠加被动抗蚀。
- **在线离线单位时间等价性**：同一 `state` 在未触及 `60` / `100` 边界前提下，同地图同功法同 R29 阶经过等价时间 $T$ 时，$\Delta C_{\text{online}} = \Delta C_{\text{offline}} = \frac{T}{60} \cdot r_{\text{map}} \cdot (1 - \min(0.85, R_{\text{passive}} + R_{\text{active}})) \cdot m_{\text{env}}$（保留 4 位小数截断）。
- **硬边界零污染**：离线 60 封顶、`>=60` 保持原值、离线永不触发 `corruption_ending`、在线 `100` 全局只读锁与水位线单调语义均位于 `getV12CorruptionResistance` 下游，完全不受抗蚀取值提升（0.75 → 0.85）影响（注意：高抗蚀会减缓低地图达到 100 的耗时，已在核验历史测试中无误）。

---

## 6. 面板与 UI 数据来源

- **当前唯一 UI 入口**：[`src/components/Volume12View.tsx:81,381`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx#L81-L382)。
- **计算来源**：直接调用 `getV12CorruptionResistance(state)` 计算 `resistPct = Math.round(getV12CorruptionResistance(state) * 100)`，当前在 UI 上仅渲染汇总文本 `抗性 {resistPct}%`。
- **更新机制**：`App.tsx` 在调用 `attemptV12R29InternalBreakthrough`、学习功法、获赠先贤印记或完成高原意识研究后通过 `applyStateAction` 调用 `setGameState(next)`，React 即时重新计算 `resistPct`；不存在缓存旧抗蚀值的独立 state。
- **当前展示缺口**：UI 暂未拆分展示 **“境界被动抗蚀”**、**“功法/印记/研究主动抗蚀”** 与 **“最终总上限 85%”**，玩家破境后无法直观分辨抗蚀提升来源。
- **其它界面检查**：`AboveHeavensView.tsx` 与 `CombatView.tsx` 中的 `50%` 上限显示均归属第十一卷上苍体系（`V11_CORRUPTION_RESIST_CAP`），`TitleScreen.tsx` / `OfflineReportModal`（`D04` 范围外）无 V12 抗蚀显示。

---

## 7. 旧存档与 Mod 迁移风险及字段审计

1. **是否需要新增存档字段**：**不需要，且禁止新增冗余持久字段。**
   - R29 被动抗蚀可 100% 由既有权威结构化字段（`realmIndex`、`stage`、`volume12.enteredAt`、`r29InternalTier`、`r29StageId`、`jidaoSubStage`）实时确定性推导，不增加任何 `Schema 9` / `WDCS1` 序列化负担或持久化回读偏差。
2. **Mod OFF → ON 迁移链路（`characterAppearanceSystem.ts` + `cloneVolume12State`）**：
   - `snapshotModSaveBucket` 与 `toggleModPack` 均通过 `cloneVolume12State(src, evidence)` 保存与恢复 `volume12`；
   - `cloneVolume12State` 会将 `r29InternalTier`、`r29StageId` 与 `jidaoSubStage` 按 `resolveCanonicalStageDef` 标准化输出，保证 Mod 开关往返后与内存状态一致。
3. **主动抗蚀 4 个互斥槽位核验（`volume12System.ts:4987–4998`）**：
   - 槽位 1（`0.25`）：`tech_immortal_sutra || tech_v10_origin_stele_sutra`（当前最多 `+0.25`，互斥不叠加）
   - 槽位 2（`0.25`）：`tech_eternal_immortality || flag_v12_sage_diguan_shihao_mark`（互斥不叠加）
   - 槽位 3（`0.20`）：`tech_tahua_free_method || flag_v12_sage_huang_mark`（互斥不叠加）
   - 槽位 4（`0.05`）：`plateauConsciousnessStudied`
   - 上述 4 槽位加和最大值为 `0.75`。必须保证在 `getV12CorruptionResistance` 中先将 `passive + active` 相加（最大 `0.70 + 0.75 = 1.45`），再执行单次 `Math.min(V12_CORRUPTION_RESIST_CAP, ...)`（`0.85`）；严禁对主动抗蚀先应用一次上限或用 `0.75` 旧常量截断。

---

## 8. 测试覆盖矩阵（现状与缺口）

| 验证场景 | 现有覆盖情况 | 测试位置 / 类型 | 后续 `3A4-3` 审计建议 |
|---|---|---|---|
| 13 阶被动抗蚀 `0.10 + 0.05 * order`（含仙帝三子阶同 `0.10`、半步 1–9 `0.15..0.55`、祭道 `0.60/0.65/0.70`） | **缺失（0 覆盖）** | 待补全 | 需新增参数化全覆盖测试（真实生产函数 `getV12PassiveRealmResistance` / `getV12CorruptionResistance`） |
| 主动 + 被动累加与 `0.85` 硬上限封顶（超 `0.85` 仍保持 `0.85`） | **冲突（存在旧上限断言）** | [`stage_xii_map_01.test.ts:480`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts#L480) 写死 `<= 0.75` | 按 `DESIGN-01 §8.2` 同步改用 `<= 0.85` 并补全 `E04`、`E06` 测试 |
| 在线 vs 离线单位时间侵蚀一致性（不同 R29 阶 + 功法组合） | **部分覆盖**（仅覆盖 `order=0` 单点速率匹配） | `stage_xii_batch3_3a4.test.ts` E08 / 3A4-2-E（均动态读取 `getV12CorruptionResistance`） | 需补 `E07` 多阶参数化 `advanceGame` vs `calculateAndApplyOfflineProgress` 等价测试 |
| 旧档迁移 / 缺失 `r29InternalTier` 但带合法 `r29StageId` 恢复、R00–R28 前置归零 | **缺失（存在降阶风险）** | 待补全 | 修复结构化解析兜底后补单测 |
| R29 内部突破后 UI（`Volume12View`）实时更新 | **结构已渲染但未测抗蚀值变化** | `stage_xii_realm_implement_01_b2.test.ts`（覆盖 `B2-TEST-06` UI） | 补 SSR/渲染断言验证破境前后 `抗性 XX%` 与明细实时刷新 |
| 异常侵蚀数值清洗（`purifyV12CorruptionSafely` 非法参数拒算） | **部分缺口** | `stage_xii_batch3_3a4.test.ts`（目前测 `clone` / `settle`） | 对齐 `DESIGN-01` `E19`：`NaN`/`Infinity`/负值调用 `purify` 返回 `ok: false` |
| 在线 `100` 坏结局锁定、离线 `60` 规则、全局只读与隐藏时间锚点 | **已完整覆盖（真实链路）** | `stage_xii_batch3_3a4.test.ts`（17/17 PASS） + Chromium 7 场景 | 在 `3A4-3` 实施后须全量回归，确认 `stage_xii_batch3_3a4.test.ts:1611` 等无回退 |

---

## 9. P0 / P1 / P2 / P3 问题列表

| 级别 | 编号 | 问题描述与源码依据 | 处置要求 |
|---|---|---|---|
| **P0** | — | **无 P0 阻塞项**（唯一计算入口 `getV12CorruptionResistance` 与统一暴露入口 `settleV12CorruptionExposure` 已存在于基线中，无绕过上限链路或坏结局结构破坏）。 | 允许进入规划实施阶段 |
| **P1** | **AUDIT-3A4-3-P1-01** | **缺少 R29 / V12 开启门禁导致非 R29 或未入卷存档可能错拿 `0.10` 被动抗蚀**：[`getV12CorruptionResistance`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4981-L5000) 当前未校验 `realmIndex === 29 && stage === 'immortal' && Boolean(volume12?.enteredAt)`，且 `getCanonicalV12R29StageInfo` 对空状态默认返回 `order=0`。 | 必须作为 `3A4-3` 第一前置条件在 `getV12PassiveRealmResistance` 中拦截非 R29 / 未开启态返回 `0`。 |
| **P1** | **AUDIT-3A4-3-P1-02** | **缺失 `r29InternalTier` 仅保留合法 `r29StageId` 的旧档会静默降级为 `order = 0`**：[`resolveCanonicalStageDef`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1182-L1210) 与 [`resolveV12CanonicalStageDef`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v12ScalingSystem.ts#L140-L186) 均仅因 `Number(undefined)` 回退 `tier = 0` 后即短路跳过 `r29StageId` 检查。 | 在 `3A4-3` 中为结构化解析补充“当 `r29InternalTier` 缺失或非 `0..10` 整数时按合法 `r29StageId` 反查规范阶”的统一兜底。 |
| **P2** | **AUDIT-3A4-3-P2-01** | **既有测试旧上限断言冲突**：[`src/game/stage_xii_map_01.test.ts:480`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts#L480) 断言 `<= 0.75`。 | 按 `DESIGN-01` 更新为 `<= 0.85` 并保留原测试意图。 |
| **P2** | **AUDIT-3A4-3-P2-02** | **UI 缺乏被动/主动/上限明细展示**：[`Volume12View.tsx:81,381`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx#L81-L382) 仅显示合计 `抗性 {resistPct}%`。 | `3A4-3` 建议补充境界被动、功法主动与 `85%` 总上限说明，保持原有展示结构不破坏既有 UI 测试。 |
| **P2** | **AUDIT-3A4-3-P2-03** | **净蚀接口 `NaN`/`Infinity`/负值处理偏松**：[`purifyV12CorruptionSafely`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L5132-L5155) 对非法 `amount` 归 `0` 后仍返回 `ok: true` 并写 `lastActionNote`。 | 对齐 `DESIGN-01` E19 改为 Fail-Closed 返回 `ok: false`。 |
| **P3** | **AUDIT-3A4-3-P3-01** | [`VOLUME12_R29_INTERNAL_TIERS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L142-L154) 为 Batch 1 遗留 11 项旧表，`V11_WEIRD_DMG_RESIST_CAP = 0.75` 为 V11 战斗减伤上限，二者命名接近但职责完全正交。 | 严禁修改或混淆复用；保留作为只读常识边界记录。 |

---

## 10. 后续 `3A4-3` 实施文件范围建议

1. `src/game/types.ts`（仅在 `Volume12R29CanonicalStageDef` 接口上增加 `passiveCorruptionResist?: number` 或只读必填数值字段；**严禁向 `Volume12State` 存档接口或 `OfflineReport` 加字段**）。
2. `src/game/data/volume12WorldData.ts`（为 `VOLUME12_R29_CANONICAL_STAGES` 13 阶逐条配置精确 `passiveCorruptionResist = 0.10 + 0.05 * order`）。
3. `src/game/systems/volume12System.ts`（`V12_CORRUPTION_RESIST_CAP = 0.85`、完善 `resolveCanonicalStageDef` 结构化兜底、导出纯函数 `getV12PassiveRealmResistance(state)`、更新 `getV12CorruptionResistance(state)` 为 `Math.min(V12_CORRUPTION_RESIST_CAP, passive + active)` 并保留 4 位精度、收紧 `purifyV12CorruptionSafely` 非法输入防护）。
4. `src/game/systems/v12ScalingSystem.ts`（同步 `resolveV12CanonicalStageDef` 对缺失 `r29InternalTier` 但具备合法 `r29StageId` 的结构化兜底，防止两侧阶段判定出现分支漂移）。
5. `src/components/Volume12View.tsx`（接入被动/主动/85% 上限明细展示，即时响应 `state` 变化）。
6. `src/game/stage_xii_map_01.test.ts`（仅第 480 行 `<= 0.75` 同步更新为 `<= 0.85`）与 `src/game/stage_xii_batch3_3a4.test.ts`（补齐 E04–E07、E19 及 13 阶全覆盖、R00–R28 前置隔离、旧档迁移与 UI SSR 断言）。

---

## 11. 实施顺序与风险控制建议

1. **先数据表后解析器**：先在 `volume12WorldData.ts` 固化 13 阶 `passiveCorruptionResist`，编写静态不变量校验（`length === 13`、单调步长 `0.05`、`xiandi` 共用 `0.10`、`jidao` `0.60/0.65/0.70`）。
2. **再纯函数与上限收敛**：升级 `resolveCanonicalStageDef` / `resolveV12CanonicalStageDef` 的缺失字段兜底，再实现 `getV12PassiveRealmResistance(state)`，最后更新 `V12_CORRUPTION_RESIST_CAP = 0.85` 与 `getV12CorruptionResistance(state)`（务必先求总和并 `toFixed(4)` 再单次 `Math.min(0.85, ...)`，且保留主动功法与先贤印记同槽互斥语义）。
3. **再对齐净蚀与 UI 展示**：补齐 `purifyV12CorruptionSafely` E19 非法参数拒绝，更新 `Volume12View.tsx` 抗蚀明细卡片。
4. **分层次回归风险控制**：
   - 运行 `stage_xii_batch3_3a4.test.ts` + `stage_xii_map_01.test.ts` + 全部 `stage_xi17_*.test.ts` / `stage_xii_*.test.ts`；
   - 运行 `engine.test.ts` 与全仓 `npm test`，继续与基线逐项比对确保零新增失败；
   - 运行浏览器真实环境构建预览核验 `Volume12View` 在 R29 突破与满抗蚀下的实时数字与坏结局行为。

---

## 12. 最终审计结论

**审计结论：`CONDITIONAL PASS`**

**判定依据**：
- 当前代码基线 `eff2a6a6d9359a4e6f7e02d06b2db21de5e4cc6c` 的第十二卷体系架构完整且调用链干净——`VOLUME12_R29_CANONICAL_STAGES` 13 阶结构明确、`getV12CorruptionResistance` 为全仓唯一抗蚀查询与结算入口、在线与离线共享同一 `settleV12CorruptionExposure` 公式、无任何绕过路径，无需扩展存档持久化 Schema。
- 在满足第 9 节所列 **2 项 P1 前置约束**（R29/V12 入卷门禁 + 缺失 `r29InternalTier` 时的结构化 `r29StageId` 兜底）及同步清理 **3 项 P2**（`stage_xii_map_01.test.ts:480` 上限断言、`Volume12View.tsx` 分解显示、`purifyV12CorruptionSafely` 非法参数拒绝）的前提下，`Stage XII-BATCH3-3A4-3` 具备最小安全范围落地实施的完全可行性。
