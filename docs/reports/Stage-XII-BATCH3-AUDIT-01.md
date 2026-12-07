# Stage XII-BATCH3-AUDIT-01｜世界状态、权限、研究与侵蚀系统只读实施前审计报告

## 一、固定基线与工作区状态

- **项目仓库**: `https://github.com/deppinthesky128/wdcs-guaji`
- **固定源码分支**: `test/xii-realm-harden-02`
- **固定源码 SHA**: `e137d22abc8e8a9a003f39a863284190605d782d`
- **本阶段只读审计分支**: `test/xii-batch3-audit-01`（由 `e137d22abc8e8a9a003f39a863284190605d782d` 直接切出）
- **审计性质**: 100% 只读实施前工程审计（未修改 `src/`、测试、配置、Schema、`main`、历史报告或历史 CSV；所有构建、测试与对抗探针均在隔离沙盒 `/tmp/batch3-audit01` 运行）
- **上游设计与审计依据**: `Stage XII-REALM-AUDIT-01`、`AUDIT-02`、`HARDEN-01`、`AUDIT-03`、`HARDEN-02`、`AUDIT-04`
- **工作区核查结果**:
  - 检出分支与基线 SHA 严格一致（`e137d22abc8e8a9a003f39a863284190605d782d`）。
  - 工作区预存既有 Stage 18.x `docs/reports/*.csv` 与未追踪报告目录未做任何改动或暂存。
  - 本审计分支提交仅包含新增报告 `docs/reports/Stage-XII-BATCH3-AUDIT-01.md`（`src/` 零变更）。

---

## 二、最终审计结论总览：**`FAIL`**（现网处于 Batch 2 基线，Batch 3 核心系统未实施/断链）

> **结论说明**：按本阶段验收原则（“没有证据的实现不得标记 PASS；只有数据结构、没有自然产出入口不算功能完成；只有 UI/数据占位没有权威校验不算权限闭环；公式一致不代表在线/离线结算一致；不得为追求 PASS 降低冻结设计要求”），当前源码基线 `e137d22a` 在 Batch 3 四大核心域均存在 **P1 阻断性缺失或逻辑偏差**，判定为 **`FAIL`**。
> 同时在**工程可实施性**上确认：Batch 1/2 与 HARDEN-01/02 已打牢 Schema 9、`cloneVolume12State`、28 图 `VOLUME12_NODES`/`PUZZLES`/`QUESTS`、L1/L2 材料体系与 `M_panel`/`η_mech` 管线，**可按第九节拆分路径有序落地 Batch 3，无需推倒重来或破坏 R00–R28 基线**。

---

## 三、Scope A｜P0–P10 权限与世界状态闭环矩阵

### 1. 现状源码锚点

- 类型定义：`Volume12AuthorityLevel = 'P0' | 'P1' | ... | 'P10'`（[`src/game/types.ts`](../../src/game/types.ts)）、`Volume12State.authorityLevel`。
- 常量数组：`VOLUME12_AUTHORITY_LEVELS`（[`src/game/data/volume12WorldData.ts:142-154`](../../src/game/data/volume12WorldData.ts#L142-L154)）。
- 校验/赋值函数：`isValidV12AuthorityLevel`、`normalizeV12AuthorityLevel`、`validateV12AuthorityLevel`、`setV12AuthorityLevel`（[`src/game/systems/volume12System.ts:184-190, 767-793`](../../src/game/systems/volume12System.ts#L767-L793)）。
- 持久化链路：`cloneVolume12State`（L351）已接入 `saveSystem.ts`、`modSaveMigration.ts`、`characterAppearanceSystem.ts`（`B1-TEST-05` 验证 Schema 9 / WDCS1 / Mod 开关读盘保真）。

### 2. P0–P10 逐项权限闭环矩阵

| 权限等级 | 设计定位 | 权威数据来源与归一化 | 权限解锁条件与唯一入口 | 关键操作鉴权检查（地图/研究/突破/祭坛） | 越权/伪造/持久化闭环状态 | 分级判定 |
|---|---|---|---|---|---|---|
| **P0** | 初始基座 / 未获高层权能 | `volume12.authorityLevel` 默认 `'P0'`（`volume12System.ts:111, 351`） | 仅默认值；未与 `enterVolume12` / 三主通道绑定 | 无门控 | 读盘非法值回落 `'P0'`；但可被 `setV12AuthorityLevel` 反向降级 | **CONDITIONAL**（仅数据默认值存在） |
| **P1–P3** | 初阶高原探察与通道权能（对应三通道与外围初探 / 半步 1–3） | 同上（仅有字符值，无语义定义表） | ❌ **无条件表、无转换引擎** | ❌ `canTravelVolume12Map`、`attemptV12R29InternalBreakthrough`、探索节点均未检查 `authorityLevel` | ❌ `setV12AuthorityLevel` 无门槛直设；无权限配置表 | **NOT IMPLEMENTED** |
| **P4–P6** | 中阶缓冲与安澜蜕变权能（对应十凶/安澜二阶段 / 半步 4–6） | 同上 | ❌ **无条件表、无转换引擎** | ❌ `checkBossAvailability`（`combatSystem.ts:97-154`）、L2 隔离采集均未检查 `authorityLevel` | ❌ 可跳过前序直接修改或完全无作用 | **NOT IMPLEMENTED** |
| **P7–P8** | 高原核心与沉眠/深渊研究权能（对应核心腹地 / 半步 7–8） | 同上 | ❌ **无条件表、无转换引擎** | ❌ `xii_m18..m21` 进入、`node_v12_m20/m21` 研究均只看任务/plotFlags，不看 `authorityLevel` | ❌ 未参与任何世界状态约束 | **NOT IMPLEMENTED** |
| **P9** | 半步九重终极门槛 / 初入祭道前置（严禁靠刷小怪直跳 P10） | 同上 | ❌ **无 P9 晋升校验，无禁止直跳 P10 限制** | ❌ 祭道突破 `attemptV12R29InternalBreakthrough` 未校验/联动 `authorityLevel`，突破后也不会升 P9 | ❌ 可靠调用 `setV12AuthorityLevel(s, 'P10')` 直接跳过 P9 | **FAIL / NOT IMPLEMENTED** |
| **P10** | 终局破源专属最高权能（祭道 + 三研究 100% + 道痕 150 + 节点定位后授予） | 同上 | ❌ **无 P10 晋升条件门控** | ❌ `resolveVolume12Ending(state, 'shatter_origin')`（`volume12System.ts:1654-1659`）与 `triggerAltarFinalBattle` **完全不检查 `authorityLevel === 'P10'`** | ❌ 探针实测 `authorityLevel === 'P0'` 仍可通关真结局 `shatter_origin`；`Volume12View.tsx` 亦未展示权能徽章 | **FAIL** |

> **Scope A 总结论**：目前 P0–P10 仅完成了 Batch 1 的枚举存储与读写消毒（持久化数据结构存在），**没有任何权限定义表、唯一状态转换入口（前置校验+单向升阶）、运行期操作鉴权或 UI 展示**，且 `setV12AuthorityLevel` 允许从任意态无条件直跳 `'P10'` 或回退 `'P0'`。

---

## 四、Scope B｜道痕（0–150）与三条研究进度（0–100%）产出矩阵

### 1. 现有消费端与边界校验现状

- **边界校验（已就位）**：
  - 道痕：`VOLUME12_DAO_TRACE_MIN = 0`、`VOLUME12_DAO_TRACE_MAX = 150`；`normalizeV12DaoTraceInsight`（钳制整数 `[0, 150]`）、`validateV12DaoTraceInsight`、`setV12DaoTraceInsight`（`volume12System.ts:162-171, 684-716`）。`daoTraceSourcesRecorded: string[]` 已存在并持久化去重（L348-350）。
  - 三条研究：`researchProgress.{consciousnessPct, primordialPct, revivalPct}` + `lockedBeforeJidaoPctFloor`；`normalizeV12ResearchPct` / `validateV12ResearchPct` / `setV12ResearchTrackProgress`（L173-182, 258-269, 718-765）。
- **下游消费端（已接入且强依赖）**：
  - `evaluateV12SysMultiplier`（`v12ScalingSystem.ts:337-338`）：`daoTrace` 贡献最高 `+0.12`。
  - `checkV12R29InternalBreakthrough`（`volume12System.ts:1036-1046, 1193-1206` & `volume12WorldData.ts:305-438`）：
    - 仙帝稳固（`refined`）即要求 **`minDaoTraceInsight: 5`**，一路递增至祭道深耕（`r29_jidao_deep`）要求 **`minDaoTraceInsight: 150`**；
    - 祭道初成/稳固/深耕分别要求三条研究**全部达到 `75% / 85% / 90%`**；
    - 破入 `r29_jidao_initial`（`volume12System.ts:1302-1316`）正确快照 `lockedBeforeJidaoPctFloor` 且**不自动补满 100%**。

### 2. 自然产出链核查矩阵

| 成长项 | 合法范围 | 当前消耗要求 | 生产代码自然产出入口数 | 当前真实玩法产出链路分析（附源码路径） | 能否正常达上限 | 矩阵结论 |
|---|---|---|---:|---|---|---|
| `daoTraceInsight` | `0–150` 整数 | R29.0 稳固 `5` → 半步 1–9 `20..120` → 祭道初成/稳固/深耕 `130 / 140 / 150`；`M_sys +0.12` | **0** | 全仓检索确认 `setV12DaoTraceInsight` 与 `daoTraceSourcesRecorded` 在 `explorationSystem.ts`、`questSystem.ts`、`volume12System.ts`（`recordV12CombatVictory` / `syncVolume12Progress`）、`combatSystem.ts`、`offlineSystem.ts` 与 `volume12WorldData.ts` 中 **没有任何写入调用**。 | ❌ **否**（正常游玩恒为 `0`，连 `xiandi_refined` 都无法突破） | **FAIL / NOT IMPLEMENTED** |
| `researchProgress.consciousnessPct` | `0–100%` | 祭道突破 `75/85/90%`；XII-24 破源需 `100%` | **0** | `VOLUME12_NODES`（`node_v12_m18`, `node_v12_m21`, `node_v12_m24`）与 `q_v12_ch6_04` 仅授予 `flag_v12_plateau_consciousness_studied`（写入旧布尔 `primordialResearch.plateauConsciousnessStudied = true`），**完全未写入 `consciousnessPct`**。 | ❌ **否**（恒为 `0%`） | **FAIL / NOT IMPLEMENTED** |
| `researchProgress.primordialPct` | `0–100%` | 祭道突破 `75/85/90%`；XII-24 破源需 `100%` | **0** | 已有 `mat_v12_primordial_l1_fragment`（精英/采集掉落）与 `mat_v12_primordial_l2_sample`（`node_v12_m14`、安澜掉落），但**没有耗材研究或探索推进 `primordialPct` 的入口**。 | ❌ **否**（恒为 `0%`） | **FAIL / NOT IMPLEMENTED** |
| `researchProgress.revivalPct` | `0–100%` | 祭道突破 `75/85/90%`；XII-24 破源需 `100%` | **0** | `node_v12_m20`、`node_v12_m23`、`q_v12_ch6_03` 及古地府 `XII-H01..H04`（`item_v12_netherworld_broken_seal`）仅授予 `flag_v12_revival_mechanism_cracked` / `flag_v12_netherworld_evidence_found`，**完全未写入 `revivalPct`**。 | ❌ **否**（恒为 `0%`） | **FAIL / NOT IMPLEMENTED** |

> **关键发现（双真源脱节 + 断链卡死）**：当前游戏中只有在单测或开发代码里手动调用 `setV12DaoTraceInsight` / `setV12ResearchTrackProgress` 才能推进道痕和三条研究；且旧布尔 `primordialResearch.plateauConsciousnessStudied` / `revivalMechanismCracked` 与新进度条 `researchProgress.*Pct` **互相脱节**（完成 `node_v12_m21` 会置布尔 `true`，但 `consciousnessPct` 仍为 `0`）。同时，现有 28 个探索节点（`VOLUME12_NODES`）、3 个解谜（`VOLUME12_PUZZLES`）、23 个任务（`VOLUME12_QUESTS`）、`recordV12CombatVictory` 及 L1/L2 样本均已具备完整结构与防重机制，**只需接入产出映射并补充少量主动消耗样本推进研究的动作，无需另建独立玩法系统**。

---

## 五、Scope C｜侵蚀系统在线与离线一致性矩阵

按任务书强制拆分为四大独立维度核查，**严禁以公式一致掩盖抗性、结局或时间结算缺陷**：

| 一致性维度 | 冻结设计要求 | 现网实现（附源码路径与探针实测） | 结论 |
|---|---|---|---|
| **1. 侵蚀公式一致性** | 在线与离线采用同一计算公式 `ΔC = (elapsedSec / 60) * R * (1 - resist) * envMult` | `engine.ts:278-280` 与 `offlineSystem.ts:1098-1100` 均调用 [`settleV12CorruptionExposure`](../../src/game/systems/volume12System.ts#L1371-L1405)，28 张地图 `v12CorruptionRatePerMin`（`0.8..8.0`）与 `v12CorruptionEnvMult`（`1.0`）来源完全一致。 | **PASS**（公式共享） |
| **2. 侵蚀抗性与 0.85 上限一致性** | 总抗蚀拆分为「境界被动抗蚀 + 功法主动抗蚀」，总上限 **`0.85`** | 1. `V12_CORRUPTION_RESIST_CAP = 0.75`（`volume12System.ts:61`）而非 `0.85`（且 `stage_xii_map_01.test.ts:433` 硬编码断言 `<= 0.75`）。<br>2. `getV12CorruptionResistance`（L1350-1369）**完全缺失境界被动抗蚀**（R29 阶梯无贡献），仅靠 3 本功法/印记（`0.25+0.25+0.20`）+ 研究布尔（`0.05`）= 最高实测 **`0.75`**。 | **FAIL（P1/P2 偏差）** |
| **3. 结局触发与上限约束一致性** | 离线侵蚀受 **60** 封顶不触发坏结局；在线侵蚀达 **100** 时**立即触发不可逆坏结局**且不可洗白恢复 | 1. **离线封顶 60**：`volume12System.ts:1395-1397` 对 `isOffline` 且 `start < 60` 钳制于 `60`（24h 挂机 `XII-24` 实测 `60`；若离线前 `start >= 60` 保持 `start`）。<br>2. **在线 100 失灵（FAIL）**：`settleV12CorruptionExposure`（L1399）只把值钳到 `100`，**完全不触发坏结局**！坏结局只藏在手动 [`resolveVolume12Ending`](../../src/game/systems/volume12System.ts#L1643-L1651) 中，且使用过时条件 `inCh7 && v12Corruption >= 95` 并写入旧标识 `'fall_ominous'`（而非 `'corruption_ending'`）。<br>3. **可自由洗白**：探针实测非 Ch7 在线到达 `100` 后 `endingReached === 'none'`、`endingLocked === false`，紧接着调用 `purifyV12CorruptionSafely(state, 40)` 可直接清回 `60`。<br>4. **运行时无锁死守卫**：即便通过 Ch7 手动触发 `fall_ominous` / `corruption_ending`，`engine.ts`、`combatSystem.ts`、`offlineSystem.ts`、`purifyV12CorruptionSafely`、`useV12PurificationPill` 与 `App.tsx` **均未拦截后续操作**；且读档可依赖触发前的滚动 backup / 历史 `WDCS1` 令牌回退（post-ending 存档本身在 `cloneVolume12State:286-290` 会保留 `endingLocked = true`）。 | **FAIL（在线坏结局锁死机制缺失）** |
| **4. 时间结算一致性** | 离线结算与在线首帧不得重复计算同一时段；暂停/刷新/跨日/战败撤退/采集地图边界正确 | 1. **`v12CorruptionLastSettledAt` 未被读取（双算/覆写漏洞）**：`v12CorruptionLastSettledAt` 虽在 `volume12System.ts:514, 1403` 与 `recordV12CombatVictory` L1489（错误覆写！）写入，但 `engine.ts:279` 与 `offlineSystem.ts:1099` **均未传入 `{ now }` 也未校验单调时间差**。离线结算后进入首帧 `tickGame`，探针实测侵蚀立即额外跳涨 `60 -> 60.1333`。<br>2. **离线战斗撤退与采集地图脱节**：`offlineSystem.ts:1069` 在 `xii_m01..xii_m23` 战败会将 `state.currentMapId` 改写为 `'novice_village'`，导致 L1098 `isV12Map('novice_village') === false` 漏算整段战斗前侵蚀；在 `xii_m24` 战败先切回 `xii_m22`，随后 L1098 用 `xii_m22` 速率（`6.5`）替代 `xii_m24`（`8.0`）结算全时长！离线采集 V12 节点时 L1098 看 `state.currentMapId` 而非 `action.reqMapId`。<br>3. **暂停/时钟边界**：`App.tsx:783-812` 仅在 `playing` 调 `advanceGame(next, dt, speed)`（暂停正确停表，但在线侵蚀受 `1x–10x` 倍速放大而离线不受倍速）；`visibilitychange` 用 `Date.now() - hiddenAtRef` 钳 `>=0`，时钟回拨安全为 `0`，向前拨表仍会吃满 24h（上限 60）。 | **FAIL（时间单调消费与离线分支口径不一致）** |

---

## 六、Scope D｜XII-24 终局祭坛 11 项破源条件与五态隔离矩阵

### 1. XII-24「永久破源（`shatter_origin`）」11 项硬前置条件逐条核验

对照 [`resolveVolume12Ending`](../../src/game/systems/volume12System.ts#L1626-L1680) 与 [`attackAltarSourceNode`](../../src/game/systems/volume12System.ts#L1565-L1624)：

| # | 冻结硬前置条件 | 现网校验代码 | 实际状态 | 实测旁路 / 缺口证明 |
|---|---|---|---|---|
| 1 | 踏入祭道境（`r29InternalTier === 10`） | ❌ 无 | **NOT IMPLEMENTED** | 探针实测 `r29InternalTier === 0`（仙帝）直接通关 `shatter_origin`。 |
| 2 | 拥有 P10 终极权威（`authorityLevel === 'P10'`） | ❌ 无 | **NOT IMPLEMENTED** | 探针实测 `authorityLevel === 'P0'` 直接通关 `shatter_origin`。 |
| 3 | 高原意识研究 `consciousnessPct === 100` | ⚠️ 仅检查旧布尔 `plateauConsciousnessStudied`（L1658） | **FAIL** | 探针实测 `researchProgress.consciousnessPct === 0` 仍可通关。 |
| 4 | 原初本质研究 `primordialPct === 100` | ❌ 无 | **NOT IMPLEMENTED** | 探针实测 `researchProgress.primordialPct === 0` 仍可通关。 |
| 5 | 复活机制研究 `revivalPct === 100` | ⚠️ 仅检查旧布尔 `revivalMechanismCracked`（L1657） | **FAIL** | 探针实测 `researchProgress.revivalPct === 0` 仍可通关。 |
| 6 | 已定位祭坛 4 枚核心节点（`altarNodesLocated`） | ❌ 未检查 | **NOT IMPLEMENTED** | `altarNodesLocated === false` 亦可通关。 |
| 7 | 正处于 XII-24 终局战状态（`altarFinalBattle.active && currentMapId === xii_m24`） | ❌ 未检查 | **FAIL** | 退出战场或站在新手村调用 `resolveVolume12Ending(state, 'shatter_origin')` 仍可通过。 |
| 8 | 终局战中已击败十祖（`tenAncestorsDefeatedInFinal === true`） | ❌ **存在严重逻辑倒置** | **FAIL** | `tenAncestorsDefeatedInFinal` 从未被写入或校验；反而是 `attackAltarSourceNode` L1601-1611 在节点全毁后**自动把 10 尊始祖设为 `permanentlyTerminated = true`**。 |
| 9 | 祭坛 4 枚本源节点全部击碎（`nodesRemaining.every(n => !n)`） | ✅ 校验（L1653） | **CONDITIONAL / 半断链** | `resolveVolume12Ending` 检查了 `nodesRemaining`，但 `attackAltarSourceNode` 在 `Volume12View.tsx` 与 `src/App.tsx` 中 **全仓 0 个 UI 调用入口**，正常游玩无法打碎节点；且固定 `nodeHp = 9e28` 未接入玩家交互战斗。 |
| 10 | 已阻断高原意识修复 & 切断复活补给 | ⚠️ 仅在 `attackAltarSourceNode` L1589 决定是否触发 99.9% 减伤 | **FAIL** | `resolveVolume12Ending` 不检查 `consciousnessInterferenceBlocked` 或断供/窗口条件。 |
| 11 | **由玩家本人主动完成最后击杀**（`playerDeliveredFinalShatter === true`） | ❌ 无写入、无校验 | **FAIL** | 结算函数无 `actor: 'player'` 验证；离线也可替代击杀 `v12_boss_plateau_consciousness`。 |

### 2. 五项核心终局状态独立性核验（严禁互相替代）

| 独立状态 | 设计要求的独立语义与前置 | 现网实现是否混淆/可替代 | 实测结论 |
|---|---|---|---|
| **1. 破坏十祖/祭坛 4 枚节点** | 仅表示本源供应节点被击破 | ❌ **已混淆**：`attackAltarSourceNode` L1602-1611 摧毁 4 节点后直接把 `ancestorsTerminated` 与 `ancestorsTracker[1..10].permanentlyTerminated` 设为 `true`。 | **FAIL（倒置替代）** |
| **2. 击败十祖** | 在终局前/终局战实际击败高阳至夔荒（且破源前 `recordV12CombatVictory` L1483 应记录复生而非永灭） | ❌ **未区分常规压制与终局击溃**：`tenAncestorsDefeatedInFinal` 无写入点、不被检查；常规在 `XII-23` 击杀记入 `suppressedCount` + `revivalObservedCount`，未与终战绑定。 | **FAIL** |
| **3. 完成 11 项破源条件** | 11 项硬前置全部成立的只读汇总判定 | ❌ **缺失**：仅检查其中 2 个旧布尔 + `nodesRemaining`，缺少单一权威校验器 `evaluateShatterOriginReadiness`。 | **FAIL** |
| **4. 玩家主动完成最后击杀** | 玩家本人主动在线触发最终破源终结，**离线绝对不得代打** | ❌ **可被离线绕过**：<br>1. `offlineSystem.ts:384-386` 仅在 `altarFinalBattle.active === true` 时暂停 `xii_m24` 离线战斗；**当 `altarFinalBattle.active === false` 时，本轮探针实测离线可直杀 `v12_boss_plateau_consciousness`（`kills: 1, defeated: true`）**！<br>2. `v12_boss_plateau_consciousness` 文案称“常态自带 99.9% 减伤免疫直杀”，但 `combatSystem.ts` / `offlineSystem.ts` **全无 99.9% 护盾拦截**（该减伤仅写在 `attackAltarSourceNode` 内部）。<br>3. `playerDeliveredFinalShatter` 全仓无写入与校验。 | **FAIL（P1 离线/机制越界）** |
| **5. 终局结算完成** | 区分 `seal_darkness`（可单向升格 `shatter_origin`）、`shatter_origin`（真结局锁死并只开铜棺主前置）与 `corruption_ending`（坏结局锁死） | ❌ **部分冲突**：`canUpgradeV12Ending`（L800-821）虽已按冻结规则支持 `seal_darkness -> shatter_origin`，但 `resolveVolume12Ending` L1634 硬编码 `if (v12.endingReached !== 'none') return { ok: false }`，**未调用 `canUpgradeV12Ending`** 且未维护 `endingHistory`；另外 `special_boss_copper_coffin_lord` 与 `copperCoffinLordPrereqUnlocked` 属 `AUD-07` 后续门控。 | **FAIL** |

---

## 七、Scope E｜世界状态与系统依赖总图（权威源、读写路径与耦合风险）

```text
                       ┌───────────────────────────────────────────┐
                       │         基础权威层 (GameState 根层)        │
                       │ realmIndex===29 / modEnabled / plotFlags  │
                       │ defeatedBosses / unlockedMaps / quests    │
                       └────────┬───────────────────────┬──────────┘
                                │                       │
         ┌──────────────────────▼───────┐      ┌────────▼────────────────────────┐
         │  玩法产出层 (待 Batch 3 接通) │      │      时间与战斗结算入口          │
         │ - explorationSystem (28节点) │      │ - engine.tickGame (在线)         │
         │ - questSystem (23任务/地图锁) │      │ - combatSystem (在线战斗+VICTORY)│
         │ - recordV12CombatVictory     │      │ - offlineSystem (离线战斗+挂机)  │
         │ - L1/L2样本主动研究(待新增)   │      └────────┬───────────────┬────────┘
         └──────────────┬───────────────┘               │               │
                        ▼                               ▼               │
         ┌──────────────────────────────┐    ┌──────────────────┐       │
         │   道痕 daoTraceInsight(0-150) │    │ 侵蚀 v12Corruption│       │
         │  研究 researchProgress(0-100) │    │ (在线<=100锁坏结局 │       │
         │  【风险】旧布尔 primordialResearch │ │  离线<=60不堕化) │       │
         │  与浮点进度条存在双真源分歧！ │    └────────┬─────────┘       │
         └──────┬───────────────┬───────┘             │                 │
                │               │                     │                 │
                ▼               ▼                     │                 │
   ┌───────────────────┐  ┌──────────────────┐        │                 │
   │ 权限 P0–P10 状态机 │  │ R29 13阶突破引擎  │        │                 │
   │ (当前:仅有空壳字段) │  │ & M_panel / η_mech│        │                 │
   └────────────┬──────┘  └────────┬─────────┘        │                 │
                │                  │                  │                 │
                ▼                  ▼                  ▼                 ▼
         ┌─────────────────────────────────────────────────────────────────┐
         │       XII-24 终局祭坛 6状态机 & 11项破源条件 + 十祖 trackers     │
         │ - tenAncestorsDefeatedInFinal (终战击败十祖，不得由节点全破替代) │
         │ - nodesRemaining[4] (UI交互 attackAltarSourceNode，待接通)     │
         │ - playerDeliveredFinalShatter (仅玩家主动在线操作，禁离线模拟)    │
         └─────────────────────────────────┬───────────────────────────────┘
                                           ▼
         ┌─────────────────────────────────────────────────────────────────┐
         │ 终局结局状态 (endingReached / endingHistory / endingLocked)     │
         │ - seal_darkness --(canUpgradeV12Ending)--> shatter_origin       │
         │ - shatter_origin / corruption_ending (不可逆锁死)               │
         └─────────────────────────────────────────────────────────────────┘
```

### 跨系统耦合与状态双真源风险清单

| 领域 | 权威数据来源 | 当前写入入口 | 当前读取入口 | 识别到的循环依赖 / 双真源 / 耦合风险 |
|---|---|---|---|---|
| **研究状态** | `researchProgress.{consciousnessPct, primordialPct, revivalPct}`（目标权威） vs `primordialResearch.{plateauConsciousnessStudied, revivalMechanismCracked, altarNodesLocated, consciousnessInterferenceBlocked}`（旧布尔） | 旧布尔由 `syncVolume12Progress` 按 `plotFlags` 写入；新浮点仅由单测调用 `setV12ResearchTrackProgress` | `checkV12R29InternalBreakthrough` 读浮点；`evaluateV12CombatMechFactor`、`triggerAltarFinalBattle`、`resolveVolume12Ending` 读旧布尔 | **双真源不一致**：完成主线任务/节点只改旧布尔，浮点保持 `0%`；而测试写入浮点不会触发旧布尔或 `plotFlags`。必须规定“浮点 `>= 100` 同步/驱动布尔，旧布尔仅作 Schema 9 缺省旧档向后回填迁移”。 |
| **道痕与权限** | `daoTraceInsight` + `daoTraceSourcesRecorded`；`authorityLevel` | `setV12DaoTraceInsight` / `setV12AuthorityLevel`（仅工具函数） | `v12ScalingSystem.ts`（`M_sys`）、`checkV12R29InternalBreakthrough` | **零循环依赖，但缺少唯一状态机协调器**：权限 P1–P10 应由 `reconcileV12AuthorityLevel(state)` 依据权威进度单向推进，不得由 `setV12AuthorityLevel` 无门槛覆写，也不得与 `r29InternalTier` 形成互锁死循环（如 P9 卡死突破 -> 突破才给 P9）。 |
| **侵蚀与结局** | `v12Corruption`、`v12CorruptionLastSettledAt`、`endingReached`、`endingLocked` | `settleV12CorruptionExposure`、`purifyV12CorruptionSafely`、`useV12PurificationPill`、`resolveVolume12Ending`、`recordV12CombatVictory`(误写时间戳!) | `engine.ts`、`offlineSystem.ts`、`Volume12View.tsx` | **时间戳跨系统污染**：`recordV12CombatVictory`（`volume12System.ts:1489`）在击败十祖时误将 `v12CorruptionLastSettledAt = now`，若未来以该时间戳计算增量会吞掉战斗期间侵蚀；`v12CorruptionLastSettledAt` 必须仅归属侵蚀结算单调推进。 |
| **十祖与祭坛** | `ancestorsTracker`、`altarFinalBattle.tenAncestorsDefeatedInFinal`、`altarFinalBattle.nodesRemaining` | `recordV12CombatVictory`、`attackAltarSourceNode`（误改 `ancestorsTerminated`） | `checkV12R29InternalBreakthrough`、`Volume12View`、`resolveVolume12Ending` | **状态倒置耦合**：`attackAltarSourceNode` 直接写死十祖寂灭状态；`bossCategory: 'jidao'`（`AUD-07` 排除项）在当前仍会使十祖与旧 `JIDAO_TIER` 共享分类统计与掉落，Batch 3 可通过维护独立 `v12BossCategoryKills` 做辅助统计，避免改写排除项 `bossCategorySystem.ts`。 |

---

## 八、P0–P3 问题清单（含复现依据、影响范围与建议处理方式）

> 注：按任务书第四节明确排除：`AUD-05`、`AUD4-OBS-01`、`NEW-AUD3-02`、`NEW-AUD3-03` 及不扩大 `HARDEN-02` 范围的问题均保留既有边界，未列入本批整改范围。

| ID | 级别 | 所属域 | 问题描述与复现依据 | 影响范围 | 建议处理方式 |
|---|---|---|---|---|---|
| **`B3-P1-01`** | **P1** | **Scope B** | **道痕与三条研究无任何自然产出入口**：全仓仅存校验与消费端；正常游玩 entering V12 后 `daoTraceInsight === 0`、三条研究 `0%`，导致 `r29_xiandi_internal -> refined`（需道痕 `>= 5`）即卡死。 | R29 13 阶全线突破、`M_sys`（0.12）、P0–P10 与终局全被阻塞 | 复用 `VOLUME12_NODES` / `PUZZLES` / `QUESTS` / `recordV12CombatVictory` 接通一次性去重产出（`daoTraceSourcesRecorded`），并新增 L1/L2 样本主动研究动作补完三条 `0–100%`（含突破祭道不补满 100% 保护）。 |
| **`B3-P1-02`** | **P1** | **Scope A** | **P0–P10 权限系统空壳且无防越权**：无等级门槛表、`setV12AuthorityLevel` 可直跳 `'P10'` 或回降 `'P0'`；关键地图、研究、R29 突破与 `resolveVolume12Ending('shatter_origin')` 均不校验 `authorityLevel`。 | 权限体系完全失效，P9 无法阻断直跳 P10，P0 可破源通关 | 定义权威配置表与单向推进函数 `advanceV12AuthorityLevel`，移除任意跳转能力，在探索、地图、突破、研究、祭坛入口接入对应 P 级鉴权并上线 UI 权能徽章。 |
| **`B3-P1-03`** | **P1** | **Scope D** | **XII-24 11 项破源条件缺失 8 项且存在倒置/离线漏洞**：探针实测 `r29Tier=0, authority='P0', research=0%, tenAncestorsDefeatedInFinal=false, playerDeliveredFinalShatter=false` 直接破源成功；`attackAltarSourceNode` L1602 摧毁 4 节点反向终结十祖且 UI 0 入口；`offlineSystem.ts:384` 在 `altarFinalBattle.active=false` 时放行离线直杀 `v12_boss_plateau_consciousness`（实测 `kills=1`）。 | 真结局与十祖机制可被绕过、离线可代打终极环境 Boss、UI 玩家无法击碎节点 | 将 `altarFinalBattle` 演进为 6 状态机，实装 11 项严格校验器 `evaluateShatterOriginReadiness`；分离“击碎节点”与“击败十祖”；`offlineSystem.ts` 无条件封禁整个 `xii_m24` 离线战斗并校验 `actor === 'player'`；为 `v12_boss_plateau_consciousness` 接入 99.9% 机制盾（非破源窗口直杀拦截）与 UI 四节点攻击按钮；接通 `canUpgradeV12Ending` 支持 `seal_darkness -> shatter_origin`。 |
| **`B3-P1-04`** | **P1** | **Scope C** | **在线侵蚀达到 100 不触发不可逆坏结局且可被自由洗白**：`settleV12CorruptionExposure` 达到 `100` 后 `endingReached` 仍为 `'none'`；仅 `resolveVolume12Ending` 在 Ch7 `>= 95` 触发旧 `'fall_ominous'`；玩家到达 `100` 后仍可调 `purifyV12CorruptionSafely(40)` 清回 `60`；全仓运行时无人检查 `endingLocked`。 | 冻结的“在线侵蚀达 100 立即不可逆锁定坏结局”规则形同虚设 | 在 `settleV12CorruptionExposure`（仅 `!isOffline` 分支）达 `100` 时立即锁定 `endingReached = 'corruption_ending'`、`endingLocked = true` 与 `badEndingLockedReason`；在 `engine.ts`、`combatSystem.ts`、`offlineSystem.ts`、净化函数与 `App.tsx` 检查 `endingLocked` 阻断后续游玩与洗白，并同步更新或兼容 `'fall_ominous'` 历史测试。 |
| **`B3-P2-01`** | **P2** | **Scope C** | **抗蚀上限仍为 `0.75` 且缺失境界被动抗蚀**：`V12_CORRUPTION_RESIST_CAP = 0.75`（而非 `0.85`）；`getV12CorruptionResistance` 只有功法+研究布尔，没有 R29 内部阶梯被动抗蚀项。 | 玩家高阶抗蚀收益偏低 `10%`，与冻结公式不符 | 拆分为 `getV12PassiveRealmResistance(state)`（随 R29 内部阶段递增至被动封顶）+ 功法/印记主动抗蚀，总和 `Math.min(0.85, passive + active)`；同步调整 `stage_xii_map_01.test.ts:433` 旧断言。 |
| **`B3-P2-02`** | **P2** | **Scope C** | **在线/离线侵蚀时间戳双算与离线切图漏算/错率**：`v12CorruptionLastSettledAt` 未被消费且被 `recordV12CombatVictory` L1489 误覆写；离线结算后首帧 `tickGame` 继续累加 `60 -> 60.1333`；`offlineSystem.ts:1069` 战败切换 `currentMapId` 导致 L1098 漏算（撤回 `novice_village`）或用 `xii_m22` 速率结算 `xii_m24` 战斗时长；离线 V12 采集未读 `action.reqMapId`。 | 离线/在线衔接误差；战败后整段离线不计或错计侵蚀 | `recordV12CombatVictory` 停止修改 `v12CorruptionLastSettledAt`；效仿 V11 在 `offlineSystem` 改图前以原战斗/采集地图 + `actualExposureSec` 先结算离线侵蚀并更新单调时间戳，`engine.ts` 首帧与离线结算区间互斥（避免双算）。 |
| **`B3-P2-03`** | **P2** | **Scope B / E** | **研究进度双真源冲突风险**：`primordialResearch` 布尔（被战斗机制/祭坛读取）与 `researchProgress.*Pct`（被 R29 突破读取）各自独立且无联动同步。 | 探索给布尔不涨百分比，或研究涨百分比不解锁布尔机制 | 收敛单一真源：日常成长写入 `researchProgress.*Pct`，达到 `100%`（或旧存档回填迁移时布尔为 `true`）与 `primordialResearch` 布尔保持单向对齐（严禁突破祭道时反向凑满 100%）。 |
| **`B3-P3-01`** | **P3** | **Scope D** | **旧版坏结局触发与测试期望收敛**：`stage_xii_map_01.test.ts:436-472` 仍测试 `v12Corruption = 96 -> 'fall_ominous'` 与无 P10 调用 `resolveVolume12Ending('shatter_origin')`。 | 若直接收紧 Batch 3 校验将触发既有测试断言失败（须在 Batch 3 同步升级契约测试） | 保留 `'fall_ominous'` 于 `cloneVolume12State` 的旧存档兼容反序列化，在线 100 统一触发 `'corruption_ending'`，在对应子批次同步升级该契约测试。 |

---

## 九、Batch 3 可执行分批实施建议（含复用 vs 新增清单）

为降低回归风险并与现有 B1/B2 测试解耦，建议将 Batch 3（含与之强耦合的 XII-24 状态机收口，或拆为 Batch 3A/3B/3C + Batch 4）按依赖顺序拆为 **3 个独立可审计子批次**：

### Sub-Batch 3A｜道痕、三条研究自然产出与 P0–P10 权限闭环（核心进度地基）
- **目标**：打通正常游玩获取 `daoTraceInsight`（0–150）与三条 `researchProgress`（0–100%）的自然路径，收敛研究双真源，建立 P0–P10 权威状态机与单向防越权门控。
- **前置依赖**：固定基线 `e137d22a`；与 `AUD-05`/`AUD-07` 无交叉。
- **建议文件范围**：
  - `src/game/data/volume12WorldData.ts`（节点/解谜/任务/首杀道痕与研究配置表；`VOLUME12_AUTHORITY_SPEC` 权限定义表）
  - `src/game/systems/volume12System.ts`（道痕/研究去重产出函数、耗材推进研究动作 `advanceV12ResearchTrack`、P0–P10 权威迁移器与鉴权 `hasV12Authority`、`syncVolume12Progress` 单真源迁移收敛）
  - `src/game/systems/explorationSystem.ts`、`src/game/systems/questSystem.ts`（只读挂载节点/任务一次性 V12 道痕与研究结算）
  - `src/components/Volume12View.tsx`、`src/App.tsx`（展示道痕 0–150、三条 0–100% 进度条、研究样本按钮、P0–P10 权限徽章）
  - `src/game/stage_xii_batch3_a.test.ts`（新增验收测试）
- **验收标准**：玩家从 R29.0 零作弊启动仅通过正常探索/任务/击杀/耗材研究可自然积累至道痕 150、三研究 100% 与 P10；R29 突破祭道仍保留 `>= 75%` 不补满 100%；P9 及以下调用 P10 操作稳定被拒；`setV12AuthorityLevel` 无法绕过前置直跳或降级。

### Sub-Batch 3B｜侵蚀体系 0.85 抗蚀拆分、在线 100 坏结局锁与时间单调一致
- **目标**：实现抗蚀总上限 `0.85`（境界被动 + 功法主动），实现在线 `v12Corruption >= 100` 实时不可逆 `'corruption_ending'` 锁死（禁用净化与游玩推进），修复离线撤退/采集地图侵蚀口径与 `v12CorruptionLastSettledAt` 首帧双算隐患。
- **前置依赖**：Sub-Batch 3A（境界/研究与抗蚀字段对齐）。
- **建议文件范围**：
  - `src/game/systems/volume12System.ts`（`V12_CORRUPTION_RESIST_CAP = 0.85`、`getV12CorruptionResistance` 被动+主动拆算、`settleV12CorruptionExposure` 在线 100 锁定 `'corruption_ending'` + `endingLocked`、`purifyV12CorruptionSafely` / `useV12PurificationPill` 锁定拦截、移除 `recordV12CombatVictory` 对时间戳误写）
  - `src/game/systems/engine.ts`、`src/game/systems/combatSystem.ts`、`src/game/systems/offlineSystem.ts`（`endingLocked` 运行时阻断；离线战斗撤退前与采集地图原址侵蚀结算；时间戳单调互斥避免离线后首帧重算）
  - `src/components/Volume12View.tsx`、`src/App.tsx`（坏结局不可逆锁定态展示与动作禁用）
  - `src/game/stage_xii_map_01.test.ts`（更新 L433 `<= 0.85` 与坏结局兼容测试）、`src/game/stage_xii_batch3_b.test.ts`
- **验收标准**：被动+主动抗蚀精确封顶 `0.85`；30 天/24h 离线严格 `<= 60` 不触坏结局；离线紧接 `tickGame` 零重算漂移；离线 `xii_m01..m24` 战败均结算真实交战时段侵蚀；在线非 Ch7/Ch7 达 `100` 立即不可逆锁定 `'corruption_ending'` 且重开/Mod 切换/净化均无法解锁。

### Sub-Batch 3C（或归属 Batch 4）｜XII-24 六状态机、11 项破源条件与玩家手动破源闭环
- **目标**：落实 XII-24 原初终极祭坛 6 状态机与 11 项破源硬前置，解耦「击碎 4 节点」与「终战击败十祖」，实现 `v12_boss_plateau_consciousness` 常态 99.9% 机制防护，全禁 `xii_m24` 离线挂机代打，打通 UI 攻击 4 节点与 `seal_darkness -> shatter_origin` 升级。
- **前置依赖**：Sub-Batch 3A & 3B。
- **建议文件范围**：
  - `src/game/systems/volume12System.ts`（`evaluateShatterOriginReadiness`、6 状态机流转、移除 `attackAltarSourceNode` 自动灭十祖倒置逻辑、`recordV12CombatVictory` 记入 `tenAncestorsDefeatedInFinal`、`resolveVolume12Ending` 接通 `canUpgradeV12Ending` + `actor: 'player'` + 11 条件）
  - `src/game/systems/combatSystem.ts` & `src/game/systems/offlineSystem.ts`（全量封禁 `xii_m24` 离线战斗；为 `v12_boss_plateau_consciousness` 接入 99.9% 护盾免疫非交互直杀）
  - `src/components/Volume12View.tsx` & `src/App.tsx`（4 枚本源节点交互攻击按钮、11 项破源进度清单、显式玩家破源终结与 `seal_darkness -> shatter_origin` 二次升格入口）
  - `src/game/stage_xii_map_01.test.ts`（更新 test 12 为 11 条件前置版）、`src/game/stage_xii_batch3_c.test.ts`
- **验收标准**：11 项缺一不可（11 组单条件缺失负向全拒收）；击碎 4 节点不自动终止十祖；未击碎节点+击败十祖前无法破源；离线挂机无论 `altarFinalBattle.active` 真假均无法在 `xii_m24` 推进战斗/击败高原意识；`seal_darkness` 后补齐 11 条件可单向升格 `shatter_origin`，`shatter_origin` 与 `corruption_ending` 永久不可逆。

### 现有可复用能力 vs 必须新增能力清单

| 类别 | 可直接复用既有能力（无需重构） | 必须新增实现的能力 |
|---|---|---|
| **权限 P0–P10** | `Volume12AuthorityLevel`、`VOLUME12_AUTHORITY_LEVELS`、`cloneVolume12State` 读盘持久化（Schema 9 / WDCS1） | `VOLUME12_AUTHORITY_SPECS` 门槛表、唯一单向推进器 `reconcileV12AuthorityLevel`、跨模块鉴权守卫、UI 权限展示 |
| **道痕与研究** | `daoTraceInsight`/`daoTraceSourcesRecorded`、`researchProgress`、`lockedBeforeJidaoPctFloor`、`VOLUME12_NODES`（28 图）、`VOLUME12_PUZZLES`、`VOLUME12_QUESTS`、`mat_v12_primordial_l1_fragment`/`l2_sample`、`item_v12_netherworld_broken_seal`、`recordV12CombatVictory` | 探索/任务/首杀一次性道痕与研究发放映射、`advanceV12ResearchTrack` 耗材主动研究接口与 UI 操作条、`researchProgress <-> primordialResearch` 单向收敛 |
| **侵蚀系统** | `VOLUME12_MAPS` 28 图 `v12CorruptionRatePerMin` 阶梯、`settleV12CorruptionExposure` 核心公式、`V12_CORRUPTION_OFFLINE_CAP = 60`、`purifyV12CorruptionSafely`、`useV12PurificationPill`、`v11CorruptionSystem.ts` 战前暴露时长与安全点结算模式 | 抗蚀 cap `0.85` 与 R29 境界被动抗蚀计算、在线 `100` 即刻锁定 `corruption_ending` 与全操作锁、`v12CorruptionLastSettledAt` 单调消费去重、离线 `V12` 采集/撤退地图修正 |
| **XII-24 祭坛** | `VOLUME12_ENDING_RULES`、`canUpgradeV12Ending`、`tenAncestorsDefeatedInFinal` & `playerDeliveredFinalShatter` 类型字段、`triggerAltarFinalBattle`、`retreatAltarFinalBattle` | 11 条件纯校验器 `evaluateShatterOriginReadiness`、6 状态机、解除 `attackAltarSourceNode` 倒置逻辑并接入 UI、`v12_boss_plateau_consciousness` 99.9% 机制盾、`xii_m24` 离线全封禁、`actor: 'player'` 显式终结认证 |

---

## 十、测试基线与历史失败对照

1. **本轮在隔离沙盒 `/tmp/batch3-audit01`（固定 SHA `e137d22a`）实测执行**：
   - `npm run lint`（`tsc --noEmit`）：**`0` 错误**（PASS）。
   - `npx vite build --outDir /tmp/batch3-dist`：**✓ 1798 modules transformed，`0` 错误**（PASS）。
   - 第十二卷全部 `5` 组专项测试（`node --import tsx --test src/game/stage_xii_*.test.ts`）：**`44 / 44` PASS**（`0` fail、`0` cancelled、`0` skipped，包含 MAP-01 `22`、B1 `6`、B2 `6`、HARDEN-01 `6`、HARDEN-02 `4`）。
   - 独立对抗探针（`/tmp/batch3-audit-probe.ts`）验证：`maxResistObserved = 0.75`、在线 `100` 后 `endingReached === 'none'` 且 `purifyV12CorruptionSafely(40)` 降回 `60`、离线 `tickGame` 首帧 `60 -> 60.1333`、0 阶 P0 0% 研究绕过 `shatter_origin` 成功、`altarFinalBattle.active=false` 时离线可在 `xii_m24` 击杀 `v12_boss_plateau_consciousness`。
2. **全仓测试基线（`e137d22a`，`51` 文件 / `23` suites / `563` 用例）与历史失败对照**：
   - 基于固定基线 `e137d22abc8e8a9a003f39a863284190605d782d` 全仓实测（已在前序 AUDIT-04 双沙盒核验并与 `354c7ee8` 逐条对齐）：**`536` 通过、`27` 失败、`0` 取消、`0` 跳过**（退出码 `1`）。
   - **全部 `27` 项既有历史 Stage 18.x 失败明细**（均早于 Batch 3 存在，如实保留不隐藏）：
     1. `engine.test.ts` (1): `not ok 243` — `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
     2. `stage18Audit.test.ts` (4): `not ok 265, 267, 268, 269` — `Stage 18.1 Test 7`, `Stage 18.2 Test 9`, `Test 10`, `Test 11`
     3. `stage18_3a.test.ts` (1): `not ok 274` — `Stage 18.3-A P1 Test 4`
     4. `stage18_3b1.test.ts` (5): `not ok 278, 279, 280, 281, 282` — `B1-1 Test 3`, `B1-2 Test 4`, `Test 5`, `Test 6`, `Supplement Test 7`
     5. `stage18_3b1_v2.test.ts` (4): `not ok 296, 297, 299, 300` — `Task C`, `Task D`, `Tasks F & G`, `Tasks H & I`
     6. `stage18_3b1_v2_1.test.ts` (1): `not ok 309` — `V2.1 Independent Same-Seed Online vs Offline RNG Matrix`
     7. `stage18_3b1_v2_1_r1.test.ts` (1): `not ok 314` — `R1-LEDGER-01 & R1-LEDGER-02`
     8. `stage18_3b3_2_pet_curve_catchup.test.ts` (1): `not ok 342` — `B32-PARITY-01`
     9. `stage18_3b3_3_pet_scale_model_b.test.ts` (1): `not ok 356` — `B33-T8`
     10. `stage18_3b3_4_pet_special_rewards.test.ts` (2): `not ok 361, 362` — `B34-T4`, `B34-T5 & T6`
     11. `stage18_3b3_5_final_acceptance.test.ts` (2): `not ok 368, 369` — `B35-PHASE5`, `B35-PHASE6`
     12. `stage18_3b3_5_r1_1_evidence_audit.test.ts` (1): `not ok 372` — `B35-R1.1-01`
     13. `stage18_3b3_5_r1_real_progression.test.ts` (1): `not ok 377` — `B35-R1-03`
     14. `stage18_3b3_5_r2_realm_breakthrough.test.ts` (1): `not ok 381` — `B35-R2-04`
     15. `stage18_7_r4_current_realm_breakthrough.test.ts` (1): `not ok 391` — `R4-GATE-06`

---

## 十一、停工与等待决策声明

本阶段只读实施前审计已完成，未改动任何源码或开启 Batch 3 源码实施。请主控根据第九节拆分建议下达下一阶段实施授权。
