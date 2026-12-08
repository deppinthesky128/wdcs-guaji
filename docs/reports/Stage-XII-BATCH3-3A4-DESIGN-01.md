# Stage XII-BATCH3-3A4-DESIGN-01｜侵蚀系统整改规则冻结与实施方案设计

> **文档性质**：整改设计与实施方案编制（只读设计交付物，**不涉及任何源码/测试/配置/存档/历史报告修改，未进入实施**）。
> **固定基线**：`test/xii-batch3-3a3-2-r1` @ `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> **审计依据**：`test/xii-batch3-3a4-audit-01` @ `f944d382a2879286b52af8c3783083cfced1feba`（[`docs/reports/Stage-XII-BATCH3-3A4-AUDIT-01.md`](https://github.com/deppinthesky128/wdcs-guaji/blob/f944d382a2879286b52af8c3783083cfced1feba/docs/reports/Stage-XII-BATCH3-3A4-AUDIT-01.md)，结论 `FAIL`，`P0=0 / P1=5 / P2=3 / P3=2`）
> **编写日期**：2026-12-07

---

## 一、审计问题复核结果

基于固定基线 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 对 `Stage-XII-BATCH3-3A4-AUDIT-01.md` 全部 10 项问题及生产调用链进行独立逐行核验，结果如下：

### 1.1 问题复核总表（P0=0, P1=5, P2=3, P3=2）

| 问题编号 | 等级 | 复核结论 | 基线源码与生产调用链核实 | 补充发现（基线实查增量） |
| :--- | :--- | :--- | :--- | :--- |
| **`3A4-AUD-P1-01`** | **P1** | **CONFIRMED** | `engine.ts:tickGame` (`L278-280`) → `settleV12CorruptionExposure(..., { isOffline: false })` (`volume12System.ts:3417-3451`) 仅将 `v12Corruption` 钳制至 `100`，未写 `endingReached='corruption_ending'`、`endingLocked=true`、`flag_v12_ending_corruption`，亦未中止战斗/活动；`purifyV12CorruptionSafely` (`L3453-3464`)、`useV12PurificationPill` (`L3466-3482`)、`combatSystem.ts`、`offlineSystem.ts`、`checkV12OperationAuthority` (`L2701-2747`) 均未拦截已锁坏结局。 | 需同步核查 `attemptV12R29InternalBreakthrough`、`performV12ResearchAction`、`enterVolume12`、`canTravelVolume12Map`、`explorationSystem.ts` 与 `questSystem.ts` 的 `endingLocked` 阻断链。 |
| **`3A4-AUD-P1-02`** | **P1** | **CONFIRMED** | `V12_CORRUPTION_RESIST_CAP = 0.75` (`volume12System.ts:91`)；`getV12CorruptionResistance` (`L3396-3415`) 仅累加 3 组功法/印记槽位（`0.25 + 0.25 + 0.20`）与 `plateauConsciousnessStudied` (`0.05`)，完全未读取 `r29InternalTier` / `r29StageId`。 | 经全仓 `src/game/data/` 与 `src/game/systems/` 核查，当前不存在遗漏的其他静态抗蚀装备/宝物字段；历史 `XII-REALM-AUDIT-01.md:127, 187` 明确境界被动抗蚀范围为 `0.10..0.70`（但 13 阶中间逐阶梯度尚未在数据表定稿，见第 11 节未决项）。 |
| **`3A4-AUD-P1-03`** | **P1** | **CONFIRMED** | `v12CorruptionLastSettledAt` 仅在 `enterVolume12` (`L1971`) 与 `settleV12CorruptionExposure` (`L3449`) 写入，全仓 **0 处读取**；`offlineSystem.ts:1139` 不传 `now` 且不校验窗口重叠；`App.tsx:785-814` 的 10Hz `setInterval` 在 `document.hidden` 时未暂停却与 `App.tsx:862-888` `visibilitychange` 叠算；`App.tsx:752-765` 先改内存再异步调 `persistIfFormal`。 | **补充核查缺陷**：`offlineSystem.ts:1098-1104` 在战败撤退分支先改写了 `state.currentMapId = retreatTarget.mapId`，随后 `L1139` 用撤退后的 `state.currentMapId` 与全量 `durationSec` 结算 V12 侵蚀（若撤出 V12 则漏算，若从 `xii_m24` 撤回 `xii_m22` 则错率）；离线采集亦未优先按 `action.reqMapId` 结算 V12 侵蚀。此外，`enterVolume12` 预写 `v12CorruptionLastSettledAt = now` 会影响纯相对秒数调用的兼容性，必须拆清语义。 |
| **`3A4-AUD-P1-04`** | **P1** | **CONFIRMED** | `convergeV12EndingsFromContext` (`volume12System.ts:1482-1493`) 在 `!hasExternalEvidence` 时直接归零所有结局，导致无上下文 `cloneVolume12State(v12)` 清零 `corruption_ending`；`L1518` 仅凭 `hasCorruptionFlag` 判坏结局，删 flag 可解锁、单伪造 flag 在 `v12Corruption=0` 可造坏结局、历史 `v12Corruption=100` 缺 flag 不补锁。 | **关键回归关联核查**：`stage_xii_batch3_3a3_2.test.ts:843` (`3A3-2-25`) 要求无上下文 `cloneVolume12State` 必须 fail-closed 清除未证实的 `shatter_origin` / `P10` / `copperCoffinLordPrereqUnlocked`；而 `stage_xii_batch3_3a3_2_r1.test.ts:661-679` (`R1-B-03`) 仅授予 `flag_v12_ending_corruption`（`v12Corruption=0`）即断言收敛为 `corruption_ending`。整改方案必须显式处理这两条既有测试契约（见第 4、8、11 节）。 |
| **`3A4-AUD-P1-05`** | **P1** | **CONFIRMED** | `V12_CORRUPTION_BAD_ENDING_THRESHOLD = 95` (`L90`)；`resolveVolume12Ending` (`L4129-4151`) 仅在 `inCh7`（`xii_m22/23/24`）且 `>= 95` 时触发 `corruption_ending`；非 Ch7 地图即使 `v12Corruption === 100` 也可结算 `seal_darkness`。 | 须统一全第十二卷 28 张地图的坏结局阈值为 `100`，消除地图与入口分裂。 |
| **`3A4-AUD-P2-01`** | **P2** | **CONFIRMED** | `cloneVolume12State` (`L1840`) 执行 `Number(src.v12Corruption) || 0`，使 `Infinity` 变成 `Math.min(100, Infinity) = 100`；`settleV12CorruptionExposure` (`L3438-3448`) 未清洗 `start` 的 `NaN`/`Infinity`/`<0`；`purifyV12CorruptionSafely` (`L3460`) 未校验 `amount` 的有限性。 | 若 `3A4-1` 先行引入“历史 `v12Corruption=100` 读档归一化为坏结局”而未同步封堵 `Infinity → 100`，则 `Infinity` 损坏存档会被误判为坏结局！因此 `Number.isFinite` 清洗必须在 `3A4-1` 读档入口同步前置防线。 |
| **`3A4-AUD-P2-02`** | **P2** | **CONFIRMED** | `convergeV12EndingsFromContext` (`L1501-1503, 1518`) 仅检查 `flag_v12_ending_fall_ominous`，对仅含 `volume12.endingReached === 'fall_ominous'` 或 `endingHistory` 含 `'fall_ominous'` 的极早期无 flag 旧档清零为 `'none'`。 | 需在 `shatterOriginVerified === false` 且 `enteredAt !== null` 条件下保守迁为 `corruption_ending`。 |
| **`3A4-AUD-P2-03`** | **P2** | **CONFIRMED** | 全仓缺乏 E01–E05、E08–E09、E16（无上下文/缺 flag）、E19、E20 专项覆盖；`src/game/stage_xii_map_01.test.ts:480, 488` 固化了 `<= 0.75` 与 `Ch7 96 -> corruption_ending` 旧断言。 | 需新增 `src/game/stage_xii_batch3_3a4.test.ts` 并在对应实施批次同步旧测试夹具。 |
| **`3A4-AUD-P3-01`** | **P3** | **CONFIRMED** | `Volume12View.tsx:367` 与 `types.ts:3903` 仍描述“仅第七篇主动临界态 ≥95 触发”；`OfflineReport` (`types.ts:1063`, `offlineSystem.ts:1192`, `Modals.tsx:39-47`) 已有 `v11CorruptionSummary` 但缺 `v12CorruptionSummary`。 | `Volume12View.tsx` 文案与按钮锁定状态在 `3A4-3`/`3A4-1` 同步更新；`OfflineReport` V12 摘要作为不扩 scope 的可选只读展示评估安排。 |
| **`3A4-AUD-P3-02`** | **P3** | **CONFIRMED (环境事实)** | 审计报告记录其运行环境 Node `v18.20.4` 缺少 `node:util.styleText` 导致 `rolldown` (`vite build`) 退出；当前设计容器 `node -v` 为 `v22.23.5`。 | 仅记录环境事实，严禁修改 `package.json`、`vite.config.ts` 或项目依赖。 |

### 1.2 当前生产调用链全图

```text
[增加侵蚀仅1个权威函数] settleV12CorruptionExposure (volume12System.ts:3417)
  ├── 在线入口: App.tsx:807 (100ms interval) -> engine.ts:200 advanceGame -> engine.ts:222 tickGame -> engine.ts:279 (isOffline: false)
  └── 离线入口: App.tsx:752 (登录) / App.tsx:868 (visibilitychange) / App.tsx:1467 (离线演示)
                 -> offlineSystem.ts:99 calculateAndApplyOfflineProgress -> offlineSystem.ts:1139 (isOffline: true)

[减少/重置/归一化侵蚀]
  ├── purifyV12CorruptionSafely (volume12System.ts:3453) <- App.tsx:4045 <- Volume12View.tsx:372
  ├── useV12PurificationPill (volume12System.ts:3466)    <- App.tsx:4053 <- Volume12View.tsx:379,386
  └── cloneVolume12State (volume12System.ts:1586)        <- saveSystem.ts:809 / modSaveMigration.ts:423,489 / characterAppearanceSystem.ts:145,438

[坏结局/结局流转]
  ├── resolveVolume12Ending (volume12System.ts:4098)     <- App.tsx:4082 <- Volume12View.tsx
  ├── convergeV12EndingsFromContext (volume12System.ts:1452) <- cloneVolume12State & reconcileV12AuthorityProgress
  └── reconcileV12AuthorityProgress (volume12System.ts:2345) <- resolveVolume12Ending / triggerAltarFinalBattle / attemptV12R29InternalBreakthrough
```

---

## 二、正式冻结规则

### 2.1 在线坏结局冻结规则
1. 在线第十二卷侵蚀达到 `100`（含精确等于 `100` 或溢出 `> 100`）时，**必须在同一权威结算链（`settleV12CorruptionExposure` 在线分支与 `tickGame`）中立即原子触发 `corruption_ending`**，全第十二卷 28 张地图统一适用（取消“仅 Ch7 且 ≥ 95”口径）。
2. **禁止任何逃避与撤销**：
   - 严禁侵蚀已达 `100` 后继续正常游玩或拖延至点击按钮才判负。
   - 严禁达到 `100` 后通过 `purifyV12CorruptionSafely`、`useV12PurificationPill` 回退至 `99` 以下逃避坏结局。
   - 严禁达到 `100` 后通过 `resolveVolume12Ending('seal_darkness')`、挑战 Boss、探索、突破或切图绕过坏结局。
   - `corruption_ending` 成立后，严禁通过任何普通操作（净蚀、Mod 切换、状态克隆、读档重载、重新触发祭坛）撤销锁定。

### 2.2 离线侵蚀冻结规则
1. 离线最终值上限硬冻结为 **`V12_CORRUPTION_OFFLINE_CAP = 60`**（仅指离线结算后侵蚀值的最终上限，**不得重新解释为单次增量上限或在线侵蚀上限**）。
2. 离线前合法起点 `< 60` 时，离线结算后最终值 `<= 60`（`min(60, start + rawDelta)`）。
3. 离线前合法起点 `>= 60` 时，**保持原值不变**（不继续增加、不向下回退至 60）。
4. **离线永不触发坏结局**（即使离线前起点为 `99`，离线后仍保持 `99`，`endingReached` 保持原非坏结局状态，不得触发 `corruption_ending`）。

### 2.3 抗蚀冻结规则
1. **总抗蚀上限硬冻结为 `V12_CORRUPTION_RESIST_CAP = 0.85`**。
2. 由 **境界被动抗蚀**（随 `r29StageId` / `r29InternalTier` 递增）与 **主动抗蚀**（现有合法功法、先贤印记、研究条目）直接叠加，在总和处统一封顶 `0.85`。
3. 在线与离线**必须共用同一个 `getV12CorruptionResistance(state)` 定义与完全相同的计算公式**。
4. 既有合法抗蚀来源（3 组功法/印记槽位 + 高原意识研究）必须全部保留且互斥槽位不得重复计算。

### 2.4 结局权威性与兼容性冻结规则
1. 严格兼容 `Stage XII-BATCH3-3A3-2-R1`：
   - `seal_darkness` 可按既定 11 项实证条件单向升级为 `shatter_origin`。
   - `corruption_ending` 与 `shatter_origin` 一旦成立即**不可逆锁定**，互不覆写。
   - 已成立且经 11 项连续世界实证校验的 `shatter_origin` 具有最高优先级，优先于任何冲突的坏结局标记，且即使之后 `v12Corruption` 在线升至 `100` 也绝不被覆写为 `corruption_ending`。
2. 无外部上下文的 `cloneVolume12State(src)` **不得清除已经成立的权威坏结局证据**（同时仍对未提供外部世界实证的伪造 `shatter_origin` / `P10` 保持 fail-closed，兼容 `3A3-2-25`）。
3. 存档迁移与对账**不得仅依赖单个可伪造 `plotFlag`** 判断终局状态，必须结合结构化坏结局锁证、侵蚀阈值与历史迁徙规则交叉核验。
4. 历史侵蚀值已达 `100` 但缺少坏结局标记的旧档（非 `shatter_origin` 且非 `Infinity` 损坏值），读档迁移时必须归一化为 `corruption_ending` 并补齐锁定证据。

### 2.5 必须保留的回归基线（红线清单）
- `3A3-2-R1` 结局单向升级规则与有效 `shatter_origin` 最高优先级；
- 铜棺之主 OR 挑战前置（`BEYOND_JIDAO_TIER` 或 `shatter_origin`）；
- `P0–P10` 权限单向推进与防越权状态机；
- 离线永不触发坏结局 & 离线最终值 `60` 规则；
- 抗蚀总上限 `0.85`；
- `WDCS1` 加密导出导入、Schema 9、六槽位存档兼容、Mod OFF↔ON 隔离及 `modSaveMigration` 兼容；
- V9/V10（`aboveHeavensSealed`）与 V11（`v11Corruption`）严格物理隔离；
- R29 内部 13 阶结构（1 仙帝 + 9 半步 + 3 祭道）与 `REALMS.length === 30`、`realmIndex === 29`。

---

## 三、结局状态转换矩阵

| # | 场景 / 转换路径 | 是否允许转换 | 权威证据来源 | 存档迁移行为 | 无上下文 `cloneVolume12State(src)` 行为 | 在线行为（`tickGame` / 主动调用） | 离线行为（`calculateAndApplyOfflineProgress`） |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `none → corruption_ending` | **允许（达到 100 强制原子触发）** | 在线 `v12Corruption >= 100`（有限数）+ `enteredAt !== null` + 生成 `badEndingEvidence` + `flag_v12_ending_corruption` | 仅当历史有限值 `v12Corruption >= 100` 或合法历史坏结局证据时收敛为 `corruption_ending` | 若 `src` 含合法 `badEndingEvidence` 或有效锁态/合法 `100`，保留 `corruption_ending` | 达 `100` 当帧立即锁定 `corruption_ending`，中止活动，禁净蚀/推进 | **永不触发**（起点 `<60` 封顶 `60`；起点 `>=60` 维持原值） |
| 2 | `none → seal_darkness` | **允许** | `resolveVolume12Ending(state, 'seal_darkness')` 且 `v12Corruption < 100` + `flag_v12_ending_seal_darkness` | 需 `flag_v12_ending_seal_darkness` 且无坏结局/破源证据（注：无该 flag 且仅写内存时 fail-closed） | 若无外部 `plotFlags`，为防伪造不主动授予 `seal_darkness`（维持既有上下文传递契约，生产均传 `evidence`） | `v12Corruption < 100` 时可达成，不锁死 `endingLocked=false`，可继续游玩 | 离线不主动结算新结局 |
| 3 | `seal_darkness → shatter_origin` | **允许（唯一可升级路径）** | `evaluateV12ShatterOriginReadiness` 11 项连续世界实证全通 + `v12Corruption < 100`（结算瞬间校验）+ `flag_v12_ending_shatter_origin` | 若 `shatterOriginVerified` 全通，保留 `endingHistory: ['seal_darkness', 'shatter_origin']`，`endingLocked=true` | 保持 `3A3-2-25` 约束：无外部 `evidence` 时 fail-closed 清除未验证 `shatter_origin`（生产路径必传 `evidence`） | 玩家主动结算且 11 项全通时单向锁定；若途中侵蚀先达 100 则先转入 `corruption_ending` | 离线封禁 `XII-24` 与终局结算 |
| 4 | `none → shatter_origin` | **允许** | `evaluateV12ShatterOriginReadiness` 11 项实证全通 + `v12Corruption < 100` + `flag_v12_ending_shatter_origin` | 有完备 11 项世界实证 + flag 则保留 `['shatter_origin']` | 同上（无外部 `evidence` 无法证明 11 项世界实证，fail-closed） | 玩家在 `XII-24` 击碎 4 节点并在线击败【高原意识】后结算达成 | 离线严格禁入 `XII-24` 战斗与结算 |
| 5 | `corruption_ending → 任意其他结局` | **严格禁止** | `endingReached='corruption_ending'` + `endingLocked=true` + `badEndingEvidence` | 始终保持 `corruption_ending`，剥离任何残余/伪造 `shatter_origin` 与 `copperCoffinLordPrereqUnlocked` | **必须保留** `corruption_ending` 与 `endingLocked=true`，禁止洗白为 `'none'` | `resolveVolume12Ending` / `triggerAltarFinalBattle` / `purify*` 全部拒绝 | 保持 `corruption_ending` 锁死，跳过 V12 活动与侵蚀改写 |
| 6 | `shatter_origin → corruption_ending` | **严格禁止** | 11 项连续世界实证 + `flag_v12_ending_shatter_origin` | `shatterOriginVerified=true` 绝对优先，保持 `shatter_origin` | 仅当外部传入 `evidence` 验证真结局；无上下文 `clone` 不得将其误转化为 `corruption_ending` | 即使在线侵蚀升至 `100`，`settleV12CorruptionExposure` 与 `resolveVolume12Ending` **绝不**触发 `corruption_ending` | 保持 `shatter_origin`，离线 `<=60` 或维持原值 |
| 7 | `corruption_ending` 与 `shatter_origin` 历史证据冲突 | **按实证裁决（不可双存）** | 先验 11 项 `shatterOriginVerified`；不成立再验 `corruptionEvidenceValid` | `shatterOriginVerified=true` → 胜出并剥离 `flag_v12_ending_corruption` / `fall_ominous` / `badEndingEvidence`；否则若有合法坏结局证据 → 收敛为 `corruption_ending` 并剥离 `shatter_origin` | 有 `evidence` 的生产迁移必先裁决；无 `evidence` 时仅在存在 `badEndingEvidence` 且非有效真结局时保坏结局 | `reconcileV12AuthorityProgress` 先行对账并清理冲突标记 | 不改变既有裁决结果，离线后保留胜出结局 |
| 8 | 历史侵蚀值 `100` 但缺少结局证据 | **允许归一化为 `corruption_ending`（除真结局外）** | 经 `Number.isFinite` 验证 `v12Corruption >= 100`（排除 `Infinity`）+ `enteredAt !== null` + `!shatterOriginVerified` | 自动归一化为 `corruption_ending`，`endingLocked=true`，补写 `badEndingEvidence (kind: 'legacy_corruption_100_normalized')` 与 `flag_v12_ending_corruption` | 若 `src.enteredAt !== null && Number.isFinite(src.v12Corruption) && src.v12Corruption >= 100 && src.endingReached !== 'shatter_origin'`，归一为 `corruption_ending` | 若未真结局，任何在线结算/对账即时触发/补锁 `corruption_ending` | 离线读档前已由 `parseSaveJson` 归一化为 `corruption_ending`；若纯内存起点 `100` 离线不触发新坏结局 |
| 9 | 已有有效结局但侵蚀值被异常修改 | **禁止改变既定结局；先清洗数值** | 结局权威证据优先于孤立数值字段 | ① `shatter_origin` 改侵蚀为 `100/Infinity/NaN` → 清洗数值（`Infinity/NaN→0`），**保持 `shatter_origin`**；② `corruption_ending` 改侵蚀为 `0/50/NaN` → 因 `badEndingEvidence` 存在，**保持 `corruption_ending`** 并恢复 `v12Corruption=100`（若为坏结局锁态）；③ `seal_darkness` 在线升至 `100` → 触发 `corruption_ending` | 先执行 `sanitizeV12CorruptionValue`，再按 `badEndingEvidence` 与 `endingReached` 守恒保护，不因孤立数值篡改清除坏结局 | 在线前先清洗非有限值；真结局免疫 `100`；坏结局锁态拒绝 `purify*` 并维持 `100` | 离线清洗非有限值（归 `0`），既定 `shatter_origin`/`corruption_ending` 锁绝不被清除或降级 |

---

## 四、坏结局权威证据设计

### 4.1 持久化数据结构设计
在 `Volume12State`（[`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts)）新增可选权威证据字段（默认 `null`）：

```ts
export type Volume12BadEndingEvidenceKind =
  | 'online_corruption_100'
  | 'legacy_fall_ominous_migrated'
  | 'legacy_corruption_100_normalized';

export interface Volume12BadEndingEvidence {
  kind: Volume12BadEndingEvidenceKind;
  /** 触发时刻经过有限性校验的侵蚀值；online/legacy_100 必 >= 100；legacy_fall_ominous 允许 >= 95 或历史记录 */
  corruptionAtTrigger: number;
  triggerMapId: string | null;
  triggeredAt: number; // finite epoch ms > 0
  reason: string;
}
```

挂载字段：
- `Volume12State.badEndingEvidence?: Volume12BadEndingEvidence | null`

### 4.2 多源交叉验证规则（拒绝单一可伪造 `plotFlag`）
在 `convergeV12EndingsFromContext` 与 `cloneVolume12State` 中按以下严格顺序裁决：

1. **第一优先级：`shatterOriginVerified`（真结局不可侵犯，继承 `3A3-2-R1`）**
   - 仅当 `hasExternalEvidence && verifiedEvidence` 存在且 `flag_v12_ending_shatter_origin` + `isV12ShatterOriginWorldEvidenceComplete` 全部成立时为 `true`。
   - 一旦成立，立即收敛为 `shatter_origin`，置 `badEndingEvidence = null`、`badEndingLockedReason = null`、`copperCoffinLordPrereqUnlocked = true`，剥离 `flag_v12_ending_corruption` 与 `flag_v12_ending_fall_ominous`。

2. **第二优先级：`corruptionEvidenceValid`（多源互证，不依赖单 flag）**
   设清洗后的有限侵蚀值为 `sanitizedCorruption`（其中 `NaN`/`±Infinity` 已归一化为 `0`，**绝不可能因 `Infinity` 误变为 `100`**）。坏结局成立当且仅当满足下列 **四类权威组合之一**：
   - **证据链 A（现网在线 100 结构化锁证）**：`isValidBadEndingEvidence(src.badEndingEvidence)` 为真（`corruptionAtTrigger >= 100 && triggeredAt > 0`），**且**满足任意辅助一致条件（`endingLocked === true` 或 `rawEndingReached === 'corruption_ending'` 或 `sanitizedCorruption >= 100` 或 `hasCorruptionFlag`）。即便有人手工删除了 `flag_v12_ending_corruption` 或将 `v12Corruption` 篡改回 `0`，锁证仍有效且对账时重新补回 `flag_v12_ending_corruption` 与 `v12Corruption = 100`！
   - **证据链 B（历史侵蚀 100 缺标记旧档归一化）**：`src.enteredAt !== null` **且** `rawWasFinite && sanitizedCorruption >= 100`（排除了 `Infinity` 损坏值），即使缺少 `flag_v12_ending_corruption` 与 `badEndingEvidence`，保守归一化为 `corruption_ending`，自动补建 `badEndingEvidence (kind: 'legacy_corruption_100_normalized')` 与 `flag_v12_ending_corruption`。
   - **证据链 C（历史 `fall_ominous` 兼容，含 `P2-02` 无 flag 旧档）**：`src.enteredAt !== null` **且**（`plotFlags.includes('flag_v12_ending_fall_ominous')` **或** `rawEndingReached === 'fall_ominous'` **或** `rawEndingHistory.includes('fall_ominous')`），迁移为 `corruption_ending` 并补建 `badEndingEvidence (kind: 'legacy_fall_ominous_migrated')` 与 `flag_v12_ending_corruption`，移除旧 `flag_v12_ending_fall_ominous`。
   - **证据链 D（前序 3A3-2-R1 旧版已锁存档过渡兼容）**：`rawEndingReached === 'corruption_ending' && src.endingLocked === true && typeof src.badEndingLockedReason === 'string' && src.badEndingLockedReason.trim().length > 0`（或同时伴随 `hasCorruptionFlag && sanitizedCorruption >= 95`）。
   - **单 flag 伪造拦截**：若仅有孤立 `flag_v12_ending_corruption`，既无结构化 `badEndingEvidence`、又无 `fall_ominous` 历史、`sanitizedCorruption < 95` 且未处于 `endingLocked === true` 锁态 → **判定为单 `plotFlag` 伪造或脏标记，Fail-Closed 剥离 `flag_v12_ending_corruption`，绝不误锁坏结局！**
     > **⚠️ 回归夹具关联说明**：基线 `src/game/stage_xii_batch3_3a3_2_r1.test.ts:661-679` (`R1-B-03`) 当前直接调用 `grantPlotFlag(sCorr, 'flag_v12_ending_corruption')`（此时 `v12Corruption=0`、`endingLocked=false`）来构造坏结局冲突夹具。实施 `3A4-1` 时必须在明确授权下同步更新 `R1-B-03` 夹具（为其补充真实坏结局前因如 `v12Corruption = 100` 或 `badEndingEvidence`），并新增反伪造测试验证单 flag 被剥离（详见第 8.1 节与第 11 节）。

3. **无上下文 `cloneVolume12State(src)` 行为（解决 `P1-04` 且兼容 `3A3-2-25`）**
   - 当 `!hasExternalEvidence` 时：
     - **对 `shatter_origin` / `P10` / `copperCoffinLordPrereqUnlocked` / `ancestorsTracker`**：仍严格执行 `3A3-2-25` 的 Fail-Closed 清除（置回 `'none'` / `'P0'` / `false` / `{}`）。
     - **对已成立坏结局**：若满足证据链 A、D，或满足证据链 C（`rawEndingReached === 'fall_ominous'` / 历史含 `'fall_ominous'`），或满足证据链 B（`enteredAt !== null && rawWasFinite && sanitizedCorruption >= 100 && rawEndingReached !== 'shatter_origin'`），**必须完整保留 `endingReached = 'corruption_ending'`、`endingLocked = true`、`badEndingEvidence`、`badEndingLockedReason` 与 `copperCoffinLordPrereqUnlocked = false`**，绝不因缺 `evidence` 而清洗成 `'none'`！

---

## 五、离线时间区间与幂等设计

### 5.1 现网 `v12CorruptionLastSettledAt` 与时间边界核查
1. **现状核查**：`v12CorruptionLastSettledAt` 仅在 `enterVolume12` (`L1971`) 与 `settleV12CorruptionExposure` (`L3449`) 写入，全仓无任何读取。
2. **语义重构**：
   - `enterVolume12` **不再预写** `v12CorruptionLastSettledAt = now`（保持 `null` 直到首次真正执行侵蚀结算），仅设置 `enteredAt = now`。此举确保旧单测模式 `enterVolume12(s); settleV12CorruptionExposure(s, 7200, map, { isOffline: true })`（两者在同 1ms 内以 `Date.now()` 调用）不会被误判定为“已消费 0ms 窗口”。
   - `v12CorruptionLastSettledAt` 严格作为**单调不减的已结算时间水位线**（仅由 `settleV12CorruptionExposure` 推进：`nextWatermark = Math.max(prevWatermark ?? 0, settledEndAt)`）。
   - 新增可选诊断字段 `v12CorruptionLastSettledSource?: 'online' | 'offline' | null`，用于精准区分首帧在线与离线交接点。

### 5.2 统一时间窗口与离线-在线接管模型

```text
时间轴 (ms) ──────────────────────────────────────────────────────────────────────▶
               [离线区间: W_start ─────────────▶ W_end = settlementNow]
                 ▲                                      ▲
                 │                                      │
  1. 登录读档: lastSavedAt                       offlineSystem 使用 unifiedNow
  2. 后台切回: hiddenAtRef.current               同步写入:
                                                   - v12CorruptionLastSettledAt = unifiedNow
                                                   - offlineMeta.lastSettledAt  = unifiedNow
                                                   - lastSavedAt (persistIfFormal 成功后提交)

  3. 重复调用 / 中断重放:
     若 W_end <= offlineMeta.lastSettledAt 或有效未消费窗口 (W_end - max(W_start, offlineMeta.lastSettledAt)) < 10_000ms:
     ──▶ 幂等返回 null (0 增量, 不重复扣/加侵蚀与收益)

  4. 切入在线首帧 tickGame (nowMs):
     - App.tsx 在执行离线结算后立即重置主循环 lastTime = performance.now()
     - 若 document.hidden === true，10Hz setInterval 直接跳过不调 advanceGame
     - tickGame 若接收 wallClockNow 且 wallClockNow <= v12CorruptionLastSettledAt (如 E08 紧接首帧):
       ──▶ 本帧 V12 侵蚀增量为 0 (仅推进后续 wallClockNow > v12CorruptionLastSettledAt 的新增量)
```

### 5.3 幂等与跨状态机转换图

```mermaid
stateDiagram-v2
    [*] --> Ready: "读取 state (含 lastSavedAt / offlineMeta.lastSettledAt / v12CorruptionLastSettledAt)"
    Ready --> RejectedIdempotent: "elapsed < 10s 或 windowEnd <= offlineMeta.lastSettledAt"
    Ready --> CheckEndingLock: "存在未消费离线窗口 [effStart, windowEnd]"
    CheckEndingLock --> SettledBadLocked: "已锁 corruption_ending (跳过 V12 活动与侵蚀改写, 仅推进时间戳)"
    CheckEndingLock --> ComputeActivity: "未锁 corruption_ending (含 none / seal_darkness / shatter_origin)"
    ComputeActivity --> CaptureExposureMap: "记录实际暴露地图与时长 (战败撤退前原图 / action.reqMapId / currentMapId)"
    CaptureExposureMap --> ApplyV12OfflineCap: "取 v12Window = [max(effStart, v12LastSettledAt), windowEnd]; 应用 offline 60 封顶且永不触坏结局"
    ApplyV12OfflineCap --> AtomicMemoryCommit: "同事务写入 v12Corruption, v12CorruptionLastSettledAt=windowEnd, offlineMeta.lastSettledAt=windowEnd"
    AtomicMemoryCommit --> PersistStorage: "App.tsx 调用 persistIfFormal(next)"
    PersistStorage --> PersistedSuccess: "写入成功 -> 同步 lastSavedAt=windowEnd; 重置主循环 lastTimeRef"
    PersistStorage --> PersistFailedFallback: "写入失败 -> localStorage 保留旧完整快照; 内存态保留 lastSettledAt 防本会话重算"
```

### 5.4 关键竞态与边界处理细则
1. **重复调用 `calculateAndApplyOfflineProgress`（E09 / E20）**：
   - 增加第 4 可选参数 `options?: { now?: number; windowStartAt?: number }`。
   - 当未传 `now` 时取 `settlementNow = Date.now()`；推导窗口起点 `windowStart = options?.windowStartAt ?? (settlementNow - durationSec * 1000)`。
   - 若 `state.offlineMeta?.lastSettledAt` 存在：
     - `effectiveStart = Math.max(windowStart, state.offlineMeta.lastSettledAt)`
     - `unconsumedMs = settlementNow - effectiveStart`
     - 若 `unconsumedMs < 10_000`（含连续两次同毫秒/1ms 内重放 `calculateAndApplyOfflineProgress(s, 600)`）：**直接幂等返回 `null`**，不改变 `v12Corruption`、经验、击杀或任何时间戳。
     - 若部分重叠（`unconsumedMs >= 10_000` 且小于 `durationSec * 1000`）：`durationSec` 截断为 `Math.min(MAX_OFFLINE_SECONDS, Math.floor(unconsumedMs / 1000))`，实现严格不重算重叠区。
2. **后台 10Hz 循环与 `visibilitychange` 切回（`App.tsx:785-888`）**：
   - 在 10Hz `window.setInterval` 回调顶部增加 `if (document.hidden) return;`。
   - `document.hidden` 变为 `false` 时，`onVisibilityChange` 先结算离线 `calculateAndApplyOfflineProgress(next, elapsedSec, Math.random, { now: visNow, windowStartAt: hiddenAt })`，随后更新主循环共享时间戳基准 `mainLoopLastTimeRef.current = performance.now()`（将 `lastTime` 从 `let` 局部提升为 ref 或随离线/切回同步重置），防止切回后第一帧 `dt` 被 `Math.min((now - lastTime)/1000, 0.5)` 再算 `0.5s`。
3. **在线主循环 `engine.ts:tickGame` 与离线首帧边界（E08）**：
   - `advanceGame(state, rawDt, speedMultiplier, rng, options?: { now?: number })` 与 `tickGame(state, rawDt, rng, options?: { now?: number })` 支持可选真实时钟 `options?.now`：
     - 当显式传入 `options?.now`（由 `App.tsx` 实时循环及 E08 边界测试传入）：若 `v12CorruptionLastSettledAt !== null && options.now <= v12CorruptionLastSettledAt`，则本帧 V12 暴露秒数 `v12Dt = 0`（跳过首帧重算）；否则 `v12Dt = Math.min(dt, (options.now - v12CorruptionLastSettledAt) / 1000)` 并以 `options.now` 更新 `v12CorruptionLastSettledAt`。
     - 当未传 `options?.now`（兼容现有同步快速测试循环 `for (let t = 0; t < 400; t++) tickGame(s, 0.5)`）：按模拟时间单调推进 `nextTs = (v12CorruptionLastSettledAt ?? state.lastSavedAt ?? Date.now()) + Math.round(dt * 1000)`，不因宿主机 `Date.now()` 未跨越 1ms 而吞掉同步单测步长。
4. **战败撤退与离线采集的暴露地图纠偏（基线实查补充）**：
   - 在 `calculateAndApplyOfflineProgress` 进入活动结算前捕获 `v12ExposureMapId` 与 `v12ExposureSec`：
     - 战斗：若提前战败/撤退，使用实际交战时长 `actualExposureSec` 与原战斗地图 `combatActivity.mapId`（而非撤退后被改写的 `state.currentMapId`）；
     - 采集：使用 `action.reqMapId ?? state.currentMapId`；
     - 修炼/闲暇：使用 `state.currentMapId`。
   - 对接 V12 离线侵蚀时取 `v12UnconsumedSec = v12LastSettledAt ? Math.min(v12ExposureSec, Math.max(0, (settlementNow - Math.max(effectiveStart, v12LastSettledAt)) / 1000)) : v12ExposureSec`，且显式传入 `{ isOffline: true, now: settlementNow }`。
5. **中断与持久化失败保护**：
   - 若 `persistIfFormal` 在持久化阶段失败（如 `localStorage` 配额满或写入前页面崩溃）：磁盘仍保持旧完整存档（旧 `lastSavedAt`、旧 `v12Corruption`），下次加载从磁盘旧状态精确补算一次；同会话内存保留已推进的 `offlineMeta.lastSettledAt` 与 `v12CorruptionLastSettledAt`，防止同一会话内触发 `visibilitychange` 二次结算。

---

## 六、抗蚀完整公式

### 6.1 抗蚀总上限与两类核心来源
- **全局总上限常量**：`export const V12_CORRUPTION_RESIST_CAP = 0.85;`
- **前置门禁**：仅当 `isModEnabled(state, 'perfect_zhetian') && state.realmIndex >= 29 && Boolean(state.volume12?.enteredAt)` 时生效，否则总抗蚀返回 `0`。

#### 来源 1：境界被动抗蚀 $R_{\text{passive}}$
根据 `VOLUME12_R29_CANONICAL_STAGES`（13 阶：`r29_xiandi_internal` 至 `r29_jidao_deep`）查询。
> **设计透明度声明**：历史审计文档 `XII-REALM-AUDIT-01.md:127, 187` 冻结了区间 **`0.10 .. 0.70`（10%–70%）**，但未在既有文档中逐一列出 13 阶的中间分档值。以下采用按 13 阶均匀递增 `+0.05` 的精确步长方案（恰好 `0.10 + 12 × 0.05 = 0.70`），并在第 11 节列为实施前需确认的数值表定稿项：

| `order` | `r29StageId` | `r29InternalTier` | `jidaoSubStage` | 阶段名称 | 推荐 `passiveCorruptionResist` |
| :---: | :--- | :---: | :--- | :--- | :---: |
| 0 | `r29_xiandi_internal` | 0 | `none` | 仙帝境（含初踏/沉淀/极巅） | `0.10` |
| 1 | `r29_half_jidao_1` | 1 | `none` | 半步祭道一重 | `0.15` |
| 2 | `r29_half_jidao_2` | 2 | `none` | 半步祭道二重 | `0.20` |
| 3 | `r29_half_jidao_3` | 3 | `none` | 半步祭道三重 | `0.25` |
| 4 | `r29_half_jidao_4` | 4 | `none` | 半步祭道四重 | `0.30` |
| 5 | `r29_half_jidao_5` | 5 | `none` | 半步祭道五重 | `0.35` |
| 6 | `r29_half_jidao_6` | 6 | `none` | 半步祭道六重 | `0.40` |
| 7 | `r29_half_jidao_7` | 7 | `none` | 半步祭道七重 | `0.45` |
| 8 | `r29_half_jidao_8` | 8 | `none` | 半步祭道八重 | `0.50` |
| 9 | `r29_half_jidao_9` | 9 | `none` | 半步祭道九重 | `0.55` |
| 10 | `r29_jidao_initial` | 10 | `initial` | 祭道初成 | `0.60` |
| 11 | `r29_jidao_steady` | 10 | `steady` | 祭道稳固 | `0.65` |
| 12 | `r29_jidao_deep` | 10 | `deep` | 祭道深耕 | `0.70` |

*注：`getV12PassiveRealmResistance(state)` 必须通过 `getCanonicalV12R29StageInfo(state)` 解析 `r29InternalTier` + `jidaoSubStage` + `r29StageId`，确保 `r29InternalTier === 10` 的初成/稳固/深耕三段与 `r29InternalTier: 0..9` 全部准确命中，且不修改现有 `M_realm` 与 13 阶结构。*

#### 来源 2：功法、印记与研究主动抗蚀 $R_{\text{active}}$（保持现有全部合法来源且防重算）
经核查全仓源码，保留并统一收敛为以下 4 个互斥独立槽位（上限合计 `0.75`，内部不做独立封顶）：

| 槽位 | 判定条件（槽内 `\|\|` 互斥，绝不重复叠加） | 抗蚀加成 | 与既有基线关系 |
| :--- | :--- | :---: | :--- |
| $S_A$ 仙经共振 | `Boolean(state.techniques['tech_immortal_sutra'] \|\| state.techniques['tech_v10_origin_stele_sutra'])` | `+0.25` | 与现网一致 |
| $S_B$ 不灭/石昊印记 | `Boolean(state.techniques['tech_eternal_immortality'] \|\| hasSageMarkOrFlag(state, '帝关石昊印记', 'flag_v12_sage_diguan_shihao_mark'))` | `+0.25` | 保留功法/印记互替不重算 |
| $S_C$ 他化/荒天帝印记 | `Boolean(state.techniques['tech_tahua_free_method'] \|\| hasSageMarkOrFlag(state, '荒天帝印记', 'flag_v12_sage_huang_mark'))` | `+0.20` | 保留功法/印记互替不重算 |
| $S_D$ 高原意识研究 | `Boolean(state.volume12?.primordialResearch?.plateauConsciousnessStudied \|\| (state.volume12?.researchProgress?.consciousnessPct ?? 0) >= 100)` | `+0.05` | 收敛布尔与新进度条双源，不重算 |

*说明：其余 4 枚先贤印记（无始、段德、四极地脉、叶凡·狠人）仅参与 `M_sys` 与 `η_mech`，不提供静态抗蚀；净蚀丹药/调息属于主动扣减侵蚀值，不计入静态抗蚀。*

### 6.2 叠加顺序、统一封顶与暴露公式
1. **计算顺序（只在最终和处封顶 `0.85`）**：
   $$R_{\text{passive}} = \text{getV12PassiveRealmResistance}(\text{state}) \in [0.10,\; 0.70]$$
   $$R_{\text{active}} = S_A + S_B + S_C + S_D \in [0,\; 0.75]$$
   $$R_{\text{total}} = \min\!\Big(0.85,\; \max\!\big(0,\; \text{round}_4(R_{\text{passive}} + R_{\text{active}})\big)\Big)$$
2. **在线与离线统一暴露公式**：
   $$\Delta C_{\text{raw}} = \frac{\Delta t_{\text{sec}}}{60} \times \text{ratePerMin} \times (1 - R_{\text{total}}) \times \text{envMult}$$
   - **在线（`!isOffline`）**：$C_{\text{next}} = \text{round}_4(\min(100, C_{\text{start}} + \Delta C_{\text{raw}}))$；若 $C_{\text{next}} \ge 100$ 且非 `shatter_origin`，立即触发 `corruption_ending`。
   - **离线（`isOffline`）**：若 $C_{\text{start}} < 60$ 则 $C_{\text{next}} = \text{round}_4(\min(60, C_{\text{start}} + \Delta C_{\text{raw}}))$；若 $C_{\text{start}} \ge 60$ 则 $C_{\text{next}} = C_{\text{start}}$。

### 6.3 输入边界表与计算示例

| 示例场景 | `r29StageId` (`R_passive`) | 功法/印记/研究 (`R_active`) | 叠加原始和 | 最终 `R_total`（封顶 0.85） | 地图/耗时 (`ratePerMin`, `envMult=1.0`, `600s` = 10min) | 起点 `C_start` | 模式下结算终点 `C_next` |
| :--- | :---: | :---: | :---: | :---: | :--- | :---: | :--- |
| **Ex1**：初入仙帝裸功法（在线） | `r29_xiandi_internal` (`0.10`) | 无 (`0.00`) | `0.10` | **`0.10`** | `xii_m01` (`0.8/min`, 10min) | `0` | $0 + 10 \times 0.8 \times 0.90 = \mathbf{7.2}$ |
| **Ex2**：仙帝+三功法+研究（E04 达 0.85） | `r29_xiandi_internal` (`0.10`) | 全满 (`0.75`) | `0.85` | **`0.85`** | `xii_m24` (`8.0/min`, 10min) | `0` | $0 + 10 \times 8.0 \times 0.15 = \mathbf{12.0}$ |
| **Ex3**：祭道深耕+满主动（超 0.85 截断） | `r29_jidao_deep` (`0.70`) | 全满 (`0.75`) | `1.45` | **`0.85`** | `xii_m24` (`8.0/min`, 10min) | `0` | $0 + 10 \times 8.0 \times 0.15 = \mathbf{12.0}$ |
| **Ex4**：祭道深耕裸功法（E05 被动生效） | `r29_jidao_deep` (`0.70`) | 无 (`0.00`) | `0.70` | **`0.70`** | `xii_m24` (`8.0/min`, 10min) | `0` | $0 + 10 \times 8.0 \times 0.30 = \mathbf{24.0}$ |
| **Ex5**：半步五重+单功法（E07 在线=离线） | `r29_half_jidao_5` (`0.35`) | `tech_immortal_sutra` (`0.25`) | `0.60` | **`0.60`** | `xii_m15` (`4.0/min`, 10min) | `0` | 在线与离线均得 $10 \times 4.0 \times 0.40 = \mathbf{16.0}$ |
| **Ex6**：离线 24h 从 50 起步 | `r29_xiandi_internal` (`0.10`) | 无 (`0.00`) | `0.10` | **`0.10`** | `xii_m24` (`8.0/min`, 1440min) | `50` | $\min(60, 50 + 10368) = \mathbf{60}$（不触坏结局） |
| **Ex7**：离线 24h 从 75 起步 | `r29_xiandi_internal` (`0.10`) | 无 (`0.00`) | `0.10` | **`0.10`** | `xii_m24` (`8.0/min`, 1440min) | `75` | 维持 **`75`**（`delta = 0`，不回退也不上浮） |

---

## 七、异常数值处理策略

新增统一纯函数 `sanitizeV12CorruptionValue(raw: unknown): { value: number; wasInvalid: boolean; rawWasFinite: boolean }`，并明确定义“**拒绝结算** / **安全归零归一化** / **锁态保底恢复**”三类确定性策略（严禁随意切换）：

| 异常类型 | 示例输入 | 处理策略分类 | 读档 / `cloneVolume12State` 行为 | 运行时 `settleV12CorruptionExposure` 行为 | `purifyV12CorruptionSafely` / `useV12PurificationPill` 行为 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **非有限正溢出** | `v12Corruption = Infinity` | **安全归零归一化**（绝不拉满 100） | `!Number.isFinite` 拦截后归 **`0`**（`rawWasFinite=false`），**严禁**进入 `>= 100` 坏结局归一化（除非存档另持有效 `badEndingEvidence`） | 先清洗起点为 `0`（若已锁 `corruption_ending` 则恢复 `100`），再按正常速率结算并记录诊断日志 | 先清洗当前值后才扣除；若已锁坏结局则直接拒绝 |
| **非有限 `NaN` / `-Infinity` / 非数字** | `NaN`, `-Infinity`, `'abc'`, `undefined` | **安全归零归一化** | 统一归一化为 **`0`**（若已持有效 `badEndingEvidence` 则保持锁态并对齐 `100`） | 同上，绝不让 `NaN` 传播至 `nextVal` 或写入状态 | 先清洗当前状态；净蚀丹药扣减前若当前值非有限则归 `0` |
| **有限负数** | `v12Corruption = -50` | **安全钳制归零归一化** | 钳制为 **`0`**（`wasInvalid=true`） | 先清洗起点 `start` 为 `0` 再加 `rawDelta`（`E19` 不再输出 `-49.2`） | 先钳制为 `0` 再执行（或已是 `0`） |
| **有限超上限** | `v12Corruption = 120` | **钳制 `[0, 100]` + 按锁规则裁决** | 钳制为 `100`（`rawWasFinite=true`）；若非 `shatter_origin` 且已入 V12，按历史 100 规则收敛为 `corruption_ending` | 先钳制起点为 `100`：在线且非 `shatter_origin` 立即触发 `corruption_ending`；离线钳制为 `100`（按 `>=60` 保持且永不触坏结局） | 若已锁坏结局 → 拒绝；未锁（如 `shatter_origin`）则按 `100` 扣减 |
| **非法时长 / 地图倍率** | `elapsedSec = NaN / Infinity / <= 0`, `ratePerMin = NaN`, `envMult = -1` | **拒绝本次结算** | — | 立即返回 `{ delta: 0, endCorruption: sanitizedStart, triggeredBadEnding: false }`，**不修改 `v12Corruption` 与 `v12CorruptionLastSettledAt`** | — |
| **非法净蚀参数** | `purifyV12CorruptionSafely(s, NaN / Infinity / -10)` | **拒绝本次操作** | — | — | 校验 `Number.isFinite(amount) && amount > 0`；不满足则返回 `{ ok: false, value: sanitizedCurrent, message: '净蚀参数非法。' }`，绝不产生 `NaN` |

---

## 八、三个实施批次的详细任务书

> **实施纪律**：必须严格按 **`3A4-1` → `3A4-2` → `3A4-3`** 顺序分批落地、逐批验证。

### 8.1 Batch `3A4-1`：终局触发与权威锁定（解决 `P1-01`, `P1-04`, `P1-05`, `P2-02`）

1. **修改文件预估范围**
   - `src/game/types.ts`（新增 `Volume12BadEndingEvidence`、`Volume12State.badEndingEvidence`）
   - `src/game/systems/volume12System.ts`（`V12_CORRUPTION_BAD_ENDING_THRESHOLD = 100`、`sanitizeV12CorruptionValue` 有限性前置防线、`lockV12CorruptionBadEnding`、`settleV12CorruptionExposure` 在线 100 触发、全图统一 `resolveVolume12Ending`、`convergeV12EndingsFromContext` / `cloneVolume12State` 多源坏结局证据与无 `flag` `fall_ominous` / 历史 `100` 归一化、`purify*` / `checkV12OperationAuthority` / `attemptV12R29InternalBreakthrough` / `performV12ResearchAction` / `enterVolume12` / `canTravelVolume12Map` 坏结局锁校验）
   - `src/game/systems/engine.ts`（`tickGame` 接收 `settleV12CorruptionExposure` 的 `triggeredBadEnding` 返回值并立即中止本帧后续战斗/修炼）
   - `src/game/systems/combatSystem.ts`（`startCombatActivity`、`checkBossAvailability`、`tickCombat`、`handleMonsterDefeated` 拦截已锁 `corruption_ending`）
   - `src/game/systems/offlineSystem.ts`（已锁 `corruption_ending` 时禁止离线推进 V12 活动与修改锁状态）
   - `src/game/stage_xii_batch3_3a4.test.ts`（新建 E01–E03, E14–E18 核心用例）
   - 旧测试同步：`src/game/stage_xii_map_01.test.ts:485-492`（将 `96` 更新为 `100` 或补充 Ch7/非 Ch7 一致性）、`src/game/stage_xii_batch3_3a3_2.test.ts:680`（`3A3-2-18` `v12Corruption = 97` 升至 `100`）、`src/game/stage_xii_batch3_3a3_2_r1.test.ts:661-679`（`R1-B-03` 补充完整坏结局前因，视第 11 节确认结果）

2. **生产入口与调用链**
   - 在线结算：`App.tsx` → `engine.ts:advanceGame` → `tickGame` → `settleV12CorruptionExposure(..., { isOffline: false })` → `lockV12CorruptionBadEnding` → 清 `activity = idle` / `combat` 并返回 `triggeredBadEnding: true` → `tickGame` 立即 `return`。
   - 手动结局/活动：`Volume12View.tsx` / `App.tsx` → `resolveVolume12Ending` / `purifyV12CorruptionSafely` / `useV12PurificationPill` / `startCombatActivity` / `checkV12OperationAuthority` → 全部校验 `isV12CorruptionBadEndingLocked(state)`。
   - 迁移/克隆：`saveSystem.ts:parseSaveJson` / `modSaveMigration.ts` / `characterAppearanceSystem.ts` / 直接 `cloneVolume12State` → `convergeV12EndingsFromContext`。

3. **具体实现方案**
   - 将 `V12_CORRUPTION_BAD_ENDING_THRESHOLD` 改为 `100`（全第十二卷地图适用，不限于 Ch7）。
   - 在 `settleV12CorruptionExposure` 中：在写入 `nextVal` 前先以 `Number.isFinite` 清洗 `start`（防止 `Infinity` 误触发）；在线分支当 `nextVal >= 100` 且 `normalizeV12EndingType(v12.endingReached) !== 'shatter_origin'`（且先对账确认未达成实证真结局）时，调用 `lockV12CorruptionBadEnding(state, mapId, now, 'online_corruption_100')`。
   - 抽取 `isV12CorruptionBadEndingLocked(state)` 集中判断 `normalizeV12EndingType(v12?.endingReached) === 'corruption_ending' && Boolean(v12?.endingLocked)`，接入 `purifyV12CorruptionSafely`、`useV12PurificationPill`、`checkV12OperationAuthority`、`startCombatActivity`、`tickCombat`、`handleMonsterDefeated`、`offlineSystem`。
   - 升级 `convergeV12EndingsFromContext` 按第 4.2 节多源交叉校验逻辑实现坏结局证据守恒、历史 `100`（有限值）归一化、无 flag `fall_ominous` 迁移与单 flag 伪造剥离，同时保留 `3A3-2-25` 对无上下文 `shatter_origin` 的 fail-closed。

4. **测试文件与测试场景**
   - `stage_xii_batch3_3a4.test.ts`：覆盖 E01（99→100 原子锁+净蚀拒+战斗停）、E02（非 Ch7 `xii_m01` 达 100 不可 `seal_darkness`）、E03（>100 在线立即锁）、E14–E15（带 `badEndingEvidence` JSON/WDCS1/6 槽/Mod 迁移）、E16（无上下文 `cloneVolume12State` 与删 `flag_v12_ending_corruption` 仍保留锁）、E17（有/无 flag `fall_ominous` 迁移）、E18（`shatter_origin` 优先且升至 `100` 免疫）、历史 `v12Corruption=100` 无 flag 归一化、孤立 `flag_v12_ending_corruption`（`v12Corruption=0`）反伪造剥离、`Infinity` 旧档不误触发坏结局。

5. **数据迁移影响与存档兼容风险**
   - 新增可选字段 `badEndingEvidence?: Volume12BadEndingEvidence | null`，对既有 Schema 9 与 WDCS1 旧档完全向后兼容。
   - **兼容风险**：若 `3A4-1` 单独上线而未包含 `Infinity` 拦截，`Infinity` 会被原 `L1840` 变成 `100` 后触发坏结局归一化；故本批次**必须**内置 `Number.isFinite` 保护！此外，若旧测试依赖 `Ch7 >= 95` 或单 `flag` 构造坏结局，需同步更新夹具。

6. **回滚和失败保护方案**
   - `badEndingEvidence` 为可选只读结构字段，若需回滚 `3A4-1` 代码，旧字段 `endingReached`、`endingLocked`、`flag_v12_ending_corruption` 仍完整保留，不产生无法反序列化的脏结构。
   - 对账函数保持纯函数幂等，迁移阶段若真结局与坏结局冲突始终由 11 项连续世界实证裁决，绝不覆盖有效真结局。

7. **验收条件**
   - 在线任意 V12 地图 `tickGame` 侵蚀达 `100` 后当帧 `endingReached === 'corruption_ending'`、`endingLocked === true`、`activity.type === 'idle'`，随后调用 `purify*` 返回 `ok: false` 且值仍为 `100`。
   - 无上下文 `cloneVolume12State(v12)` 保留坏结局锁同时 `3A3-2-25`（伪造 `shatter_origin` 清除）通过。
   - `shatter_origin` 玩家在线侵蚀至 `100` 仍保持 `shatter_origin`。
   - `npx tsc --noEmit` 0 错误，全套 `stage_xii_*.test.ts` 通过。

8. **与前后批次的依赖**
   - 无前置批次依赖（直接基于 `3a176966` 切出）；为 `3A4-2` 提供不可逆坏结局状态锁前提，为 `3A4-3` 提供统一 `100` 坏结局触发目标。

---

### 8.2 Batch `3A4-2`：离线结算幂等与时间去重（解决 `P1-03`，可选低风险纳入 `P3-02`）

1. **修改文件预估范围**
   - `src/game/types.ts`（新增 `Volume12State.v12CorruptionLastSettledSource`；若纳入 `P3-02`，新增 `OfflineReport.v12CorruptionSummary`）
   - `src/game/systems/volume12System.ts`（`enterVolume12` 取消预写 `v12CorruptionLastSettledAt`；`settleV12CorruptionExposure` 支持单调水印提交与 `v12CorruptionLastSettledSource`）
   - `src/game/systems/offlineSystem.ts`（`calculateAndApplyOfflineProgress` 增加 `{ now, windowStartAt }` 参数、基于 `offlineMeta.lastSettledAt` 与 `v12CorruptionLastSettledAt` 的时间窗口去重、战败撤退前/采集目标图原址 V12 侵蚀结算、保留离线 `60` 规则与永不触发坏结局；可选生成 `v12CorruptionSummary`）
   - `src/game/systems/engine.ts`（`advanceGame` / `tickGame` 增加可选 `{ now }` 参数与首帧 `v12CorruptionLastSettledAt` 去重对齐）
   - `src/App.tsx`（10Hz 主循环在 `document.hidden` 时跳过；`lastTimeRef` 在离线结算与 `visibilitychange` 后重置；显式传 `{ now, windowStartAt }`）
   - `src/components/Modals.tsx`（仅当纳入 `P3-02` 时，增加只读 `v12CorruptionSummary` 展示条）
   - `src/game/stage_xii_batch3_3a4.test.ts`（补充 E08–E13, E20 及战败撤退/采集地图离线侵蚀用例）

2. **生产入口与调用链**
   - 登录读档：`inspectAndLoadSaveWithKeys` → `App.tsx:752` → `calculateAndApplyOfflineProgress(next, elapsed, rng, { now, windowStartAt: lastSavedAt })` → `settleV12CorruptionExposure(..., { isOffline: true, now })` → `persistIfFormal` → 重置主循环 `lastTimeRef`。
   - 后台切回：`onVisibilityChange` (`App.tsx:856`) → 暂停期间 10Hz `setInterval` 因 `document.hidden` 停摆 → 恢复可见后调 `calculateAndApplyOfflineProgress(..., { now, windowStartAt: hiddenAt })` → 重置 `lastTimeRef`。
   - 在线首帧：`App.tsx:807` → `advanceGame(next, dt, speed, Math.random, { now })` → `tickGame` 检查 `now > v12CorruptionLastSettledAt`。

3. **具体实现方案**
   - 严格按第 5.2–5.4 节实现时间窗口消费、`v12CorruptionLastSettledAt` 单调推进与首帧/重放去重。
   - 在 `offlineSystem.ts` 保留 `start < 60 → min(60, next)`、`start >= 60 → start` 规则，且在离线任何情况不触发坏结局、不修改已锁 `shatter_origin` / `corruption_ending`。
   - 修正战败撤退顺序BUG：在 `offlineSystem.ts` 战败改写 `state.currentMapId` 前，以原始 `combatActivity.mapId` 与 `actualExposureSec` 计算 V12 暴露（采集以 `action.reqMapId ?? state.currentMapId`），避免漏算/错率。

4. **测试文件与测试场景**
   - `stage_xii_batch3_3a4.test.ts`：E08（离线 300s 紧接同刻首帧 `tickGame` 零漂移，随后真实推进才累加）、E09（连续两次重放同区间幂等返回 `null`、`0 → 8` 不变 `16`）、E10（30 天截断 `86400s`、侵蚀 `<= 60`）、E11（`50 → 60` 与 `60 → 60`）、E12（`75 → 75` 不回退不上涨）、E13（`99 → 99` 且 `XII-24` 仍禁打）、E20（`<10s` 忽略 + `>=10s` 重登录不重算）、离线战败撤退后侵蚀按原战区及实际交战时长结算、离线采集按 `action.reqMapId` 结算。
   - 若纳入 `P3-02`：校验 `OfflineReport.v12CorruptionSummary` 数值准确性及非 V12 玩家为 `undefined`。

5. **数据迁移影响与存档兼容风险**
   - 旧档若 `v12CorruptionLastSettledAt === null` 或早于 `lastSavedAt`：取 `Math.max(lastSavedAt, offlineMeta?.lastSettledAt ?? 0, v12CorruptionLastSettledAt ?? 0)` 平滑过渡，不丢失正当离线区间，也不重算已落库区间。
   - **风险**：同步运行多个 `tickGame` 的旧测试不能因为 `Date.now()` 未变而被跳过。通过“仅当显式传入 `options.now` 时启用墙钟去重，未传时按模拟时间推进”彻底规避。

6. **回滚和失败保护方案**
   - `App.tsx` 持久化失败时不覆盖磁盘既有完整存档；同会话内存已标记 `offlineMeta.lastSettledAt` 防止再次结算；`document.hidden` 暂停仅加在 `setInterval` 入口，不影响 `beforeunload` / `pagehide` 正常存盘。

7. **验收条件**
   - E08、E09、E10、E11、E12、E13、E20 全部通过；
   - `stage_xii_map_01.test.ts`、`stage_xii_batch3_3a3_1.test.ts`、`engine.test.ts` 现有离线测试零回归；
   - `App.tsx` 静态审查确认 `document.hidden` 跳过在线主循环且离线后同步重置 `lastTimeRef`。

8. **与前后批次的依赖**
   - **前置依赖 `3A4-1`**：依赖 `3A4-1` 的不可逆坏结局锁来确保离线对已锁 `corruption_ending` 跳过处理且不误清锁。
   - **为 `3A4-3` 提供**：统一且幂等的时间消费框架，使 `3A4-3` 变更抗蚀计算公式时在线/离线一致无漂移。

---

### 8.3 Batch `3A4-3`：抗蚀规则与数值安全（解决 `P1-02`, `P2-01`, `P2-03`, `P3-01`）

1. **修改文件预估范围**
   - `src/game/data/volume12WorldData.ts`（为 `Volume12R29CanonicalStageDef` 与 `VOLUME12_R29_CANONICAL_STAGES` 增加 `passiveCorruptionResist` 13 阶配置表）
   - `src/game/systems/volume12System.ts`（`V12_CORRUPTION_RESIST_CAP = 0.85`、新增 `getV12PassiveRealmResistance`、重写 `getV12CorruptionResistance` 为 `min(0.85, passive + active)`、全链路接入 `sanitizeV12CorruptionValue` 覆盖 `cloneVolume12State` / `settleV12CorruptionExposure` / `purifyV12CorruptionSafely` / `useV12PurificationPill`）
   - `src/components/Volume12View.tsx`（更新 `L367` 侵蚀监测说明文案为“抗蚀上限 85% · 在线任意 V12 区域达到 100 立即不可逆触发坏结局”；在 `endingLocked && endingReached==='corruption_ending'` 时禁用净蚀按钮并提示不可逆锁定）
   - `src/game/types.ts`（更新 `L3903` 字段注释）
   - `src/game/stage_xii_batch3_3a4.test.ts`（补充 E04–E07, E19 及完整 E01–E20 参数化矩阵）
   - 旧测试同步：`src/game/stage_xii_map_01.test.ts:480`（将 `<= 0.75` 更新为 `<= 0.85`）

2. **生产入口与调用链**
   - 抗蚀查询：`Volume12View.tsx` 展示 + `settleV12CorruptionExposure`（同时服务在线 `tickGame` 与离线 `calculateAndApplyOfflineProgress`）→ `getV12CorruptionResistance` → `getV12PassiveRealmResistance` + 功法/印记/研究槽位 → `min(0.85, ...)`。
   - 异常清洗：`cloneVolume12State` / `settleV12CorruptionExposure` / `purifyV12CorruptionSafely` / `useV12PurificationPill` → `sanitizeV12CorruptionValue`。

3. **具体实现方案**
   - 严格按第 6 节实现 `0.85` 总上限与 `passive + active` 叠加（确保 `tech_*` 与对应 `flag_v12_sage_*` 槽位互斥不重复计算，且 `r29InternalTier` 0–10 及 `jidaoSubStage` 3 子阶均有对应被动抗蚀）。
   - 严格按第 7 节实现 `sanitizeV12CorruptionValue` 与各入口拒算/归一化策略。
   - 更新 `Volume12View.tsx:367` 文案与锁定 UI 状态；禁止修改 `package.json` 或 `vite.config.ts` 绕过 Node 18 限制。

4. **测试文件与测试场景**
   - `stage_xii_batch3_3a4.test.ts`：E04（叠加超 0.85 精确封顶 `0.85`）、E05（纯境界被动抗蚀在 `tier=0..10` 含 `initial/steady/deep` 阶梯递增验证）、E06（仅功法/印记主动抗蚀）、E07（在线与离线同态同耗时同抗蚀增量完全相等）、E19（`NaN`/`±Infinity`/`-50`/`120`/非数值/`purify(NaN)`/`elapsedSec=NaN` 全参数化覆盖）。

5. **数据迁移影响与存档兼容风险**
   - `passiveCorruptionResist` 放在静态只读配置表 `VOLUME12_R29_CANONICAL_STAGES` 中，**无需**在存档新增持久化字段即可自动生效于全部既有存档。
   - 损坏存档若原存有 `Infinity`，经本次彻底清洗归 `0`，比旧版 `clone → 100` 更安全。

6. **回滚和失败保护方案**
   - 所有抗蚀参数为只读配置，不修改存档结构与 `M_realm`/`M_sys`/`M_panel` 战斗乘区；若被动表数值微调仅改动静态表即可热调整。

7. **验收条件**
   - E01–E20 全部 20 项自动化用例 **20/20 PASS**；
   - `npx tsc --noEmit` 0 错误；
   - 全部 `src/game/stage_xii_*.test.ts` 通过（0 回归）；
   - （在 Node ≥ 20.12 环境）`npx vite build` 正常完成。

8. **与前后批次的依赖**
   - **前置依赖 `3A4-1` 与 `3A4-2`**：依赖 `3A4-1` 的坏结局锁定态来检验 `purify*` 与 `Infinity` 隔离，依赖 `3A4-2` 的一致时间窗来检验 E07 在线/离线严格等价。

---

## 九、E01–E20 回归矩阵

> 专项回归文件：`src/game/stage_xii_batch3_3a4.test.ts`（由 `3A4-1` 创建骨架并随 `3A4-2`、`3A4-3` 补全至 20/20）；浏览器真实交互项另设人工/Playwright 复验清单。

| 编号 | 场景 | 所属批次 | 测试层级归属 | 参数化输入与关键断言 | 旧夹具同步点 |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **E01** | 在线侵蚀从 99 增长至 100 | `3A4-1` | 集成测试 (`tickGame` + `volume12System` + `combatSystem`) | 任意 V12 图（如 `xii_m01` / `xii_m24`）战斗中 `99 → 100`：当帧 `endingReached='corruption_ending'`, `endingLocked=true`, `activity.type='idle'`, `badEndingEvidence!=null`，随后 `purify*` 返回 `ok:false` 且值仍 `100` | — |
| **E02** | 在线侵蚀恰好 100 | `3A4-1` | 单元测试 (`resolveVolume12Ending` / `settle`) | 遍历代表地图（Ch1 `xii_m01`, Ch4 `xii_m10`, Ch6 `xii_m18`, Ch7 `xii_m24`, 古地府 `xii_h01`），调用 `resolveVolume12Ending(s, 'seal_darkness')` 均不得落入 `seal_darkness`，强制锁 `corruption_ending` | `stage_xii_map_01.test.ts:488` (`96 → 100`) |
| **E03** | 在线侵蚀超过 100 | `3A4-1` | 单元测试 | 参数化 `start=120` 或单帧增量越过 `100`：钳制为 `100` 且立即锁定 `corruption_ending` | — |
| **E04** | 抗蚀叠加超过 0.85 | `3A4-3` | 单元测试 | 满级阶段 (`0.70`) + 满功法/印记/研究 (`0.75`) → `getV12CorruptionResistance === 0.85` | `stage_xii_map_01.test.ts:480` (`<= 0.75` → `<= 0.85`) |
| **E05** | 仅境界被动抗蚀 | `3A4-3` | 单元测试（参数化 13 阶） | 无功法/印记/研究下遍历全部 13 阶 `r29StageId` (`order 0..12`)：精准命中 `0.10..0.70` 且单调递增 | — |
| **E06** | 仅功法主动抗蚀 | `3A4-3` | 单元测试 | 仅启用各单功法/印记组合 + 同一 `stageId`：验证不遗漏、同槽功法与印记不重复叠加 | — |
| **E07** | 两类抗蚀同时存在（在线离线对比） | `3A4-3` | 集成测试 (`advanceGame` vs `calculateAndApplyOfflineProgress`) | 参数化不同阶+功法组合下，在线累计 `600s`（`start=0` 未触 60）与离线 `600s` 的 `resist` 与 `delta` 严格相等 | — |
| **E08** | 离线结算后立即登录首帧 | `3A4-2` | 集成测试 (`offlineSystem` + `engine`) | `offline(s, 300, rng, { now: T })` 紧接 `tickGame(s, 0.5, rng, { now: T })`：`delta_first_frame === 0`（`4.0` 不变 `4.0067`）；随后 `now: T+500` 才推进 `0.5s` 增量 | — |
| **E09** | 离线结算中断后恢复 | `3A4-2` | 集成测试 (`offlineSystem` + `saveSystem`) | 连续重放同区间 `calculateAndApplyOfflineProgress(s, 600)` 第 2 次返回 `null`；模拟持久化失败后从磁盘旧档重载重算仅计 `1` 次（`0 → 8`，非 `16`） | — |
| **E10** | 超长离线时间 (30 天) | `3A4-2` | 集成测试 | `30 * 86400s` 截断为 `86400s`，`cappedAt24h=true`，侵蚀 `<= 60`，`endingReached='none'` | — |
| **E11** | 离线侵蚀达到 60 | `3A4-2` | 单元测试 + 集成测试 | `start=50` 离线 1h → `60`；`start=60` 离线 1h → `60` (`delta=0`) | — |
| **E12** | 离线侵蚀超过 60 | `3A4-2` | 单元测试 + 集成测试 | 参数化 `start ∈ {65, 75, 90}` 离线 1h → 保持原值 (`delta=0`)，不上涨也不回退至 60 | — |
| **E13** | 离线侵蚀接近 100 (99) | `3A4-2` | 集成测试 | `start=99` 离线 1h → 保持 `99`，`endingReached='none'`，且 `XII-24` 仍严格封锁 (`kills=0`) | — |
| **E14** | 已锁坏结局后重新加载 | `3A4-1` | 迁移测试 (`saveSystem` JSON / WDCS1 / 6 槽) | 含合法坏结局存档经 JSON、WDCS1 加密与 6 槽位往返保持 `corruption_ending`、`endingLocked=true`、`badEndingEvidence!=null` | — |
| **E15** | 已锁坏结局后执行 Mod 迁移 | `3A4-1` | 迁移测试 (`modSaveMigration` / `toggleModPack`) | Schema 迁移与 Mod OFF→ON 切换保持 `corruption_ending`、`endingLocked=true`，且不污染 V9–V11 | — |
| **E16** | 已锁坏结局后执行状态克隆/重建 | `3A4-1` | 迁移/单元测试 (`cloneVolume12State`) | ① 无 `evidence` 调 `cloneVolume12State(v12)` 保留坏结局；② 删 `flag_v12_ending_corruption` 后重载保留坏结局并补回 flag；③ 伪造单 flag (`v12Corruption=0`, 无锁证) 被剥离；④ `3A3-2-25` 伪造 `shatter_origin` 无 `evidence` 仍清零 | `stage_xii_batch3_3a3_2_r1.test.ts` `R1-B-03` 同步 |
| **E17** | 旧 `fall_ominous` 存档迁移 | `3A4-1` | 迁移测试 | 参数化“有 flag”与“缺 flag（仅 `endingReached='fall_ominous'` 或 `endingHistory` 含之）”两类旧档均迁为 `corruption_ending` 并补齐证据 | — |
| **E18** | 真结局与坏结局标记冲突 | `3A4-1` | 迁移测试 + 集成测试 | ① 有效 `shatter_origin` + 坏结局标记 → `shatter_origin` 胜出；② 有效 `shatter_origin` 在线侵蚀升至 `100` → 仍为 `shatter_origin`；③ 无真结局实证 + 有效坏结局证据 → 收敛 `corruption_ending` | — |
| **E19** | 异常侵蚀值 `NaN`/`Infinity`/负数 | `3A4-3`（含 `3A4-1` 前置防线） | 单元测试（参数化矩阵） | `clone(Infinity/NaN/-50) → 0`（不触坏结局）；`settle(NaN/Infinity/-50)` 归 `0` 起算；`settle` 非法 `elapsedSec` 拒算不写时间戳；`purify(s, NaN/Infinity/-1)` 返回 `ok:false` 不污染 | — |
| **E20** | 快速登录、退出、重载 & 后台切回 | `3A4-2` | 集成测试 + **浏览器测试** | `<10s` 忽略；`>=10s` 重放幂等不双算；**浏览器测试**：验证真实 `document.hidden` 后台标签页期间 10Hz 停止累积、`visibilitychange` 切回单次结算、`Volume12View` 新文案与按钮锁定 UI | — |

---

## 十、存档迁移与兼容性方案

| 持久化 / 迁移场景 | 具体迁移策略 | 兼容性与隔离保障 |
| :--- | :--- | :--- |
| **JSON / WDCS1 / 六槽位读写** (`saveSystem.ts`) | 均经 `cloneVolume12State(..., evidence)` + `sanitizeV12CorruptionValue`：先清洗非有限值，再按“11 项 `shatter_origin` 实证 > 多源 `corruption_ending` 证据（含 `badEndingEvidence` / 有限历史 `100` / `fall_ominous`）> `seal_darkness` > `none`”收敛。 | `badEndingEvidence` 与 `v12CorruptionLastSettledSource` 为纯 JSON 可选字段，不改 Schema 版本号（保持 Schema 9），WDCS1 加密导出/导入与六槽位元数据检查 `inspectSaveSlot` 零破坏。 |
| **Mod OFF↔ON 与 Schema 9 迁移** (`modSaveMigration.ts`, `characterAppearanceSystem.ts`) | `snapshotModSaveBucket` 与 `toggleModPack` 已传递完整 `evidence`，迁移后自动同步补全 `badEndingEvidence` 或剥离单 flag 伪造；Mod 关闭时 V12 冻结于 `modSaves.perfect_zhetian`，不影响原版与 V9–V11。 | 严格保持 V9/V10 `aboveHeavensSealed` 与 V11 隔离不变量；保持 `REALMS.length === 30`、`realmIndex === 29` 与 R29 13 阶结构。 |
| **历史 `v12Corruption=100` 无坏结局标记旧档** | 当 `enteredAt !== null && rawWasFinite && sanitizedCorruption >= 100 && !shatterOriginVerified`：自动升级为 `corruption_ending`，`endingLocked = true`，生成 `badEndingEvidence (kind: 'legacy_corruption_100_normalized')`，授予 `flag_v12_ending_corruption`。 | 非有限值 `Infinity` 在清洗步已归 `0`，绝对不会被误升级为坏结局。 |
| **极早期无 flag `fall_ominous` 旧档** (`P2-02`) | 当 `enteredAt !== null && !shatterOriginVerified && (rawEndingReached === 'fall_ominous' || rawEndingHistory.includes('fall_ominous'))`：保守迁为 `corruption_ending`，生成 `badEndingEvidence (kind: 'legacy_fall_ominous_migrated')` 与 `flag_v12_ending_corruption`。 | 优先度严格低于 `shatterOriginVerified`（有真结局 11 项实证时仍由 `shatter_origin` 胜出）。 |

---

## 十一、风险与未决问题

以下问题在当前基线与既有设计文档中尚无最终拍板定稿，**严禁在实施中自行假设为既定规则**，须在对应批次启动前由项目负责人/策划确认：

1. **【未决-01｜影响 `3A4-1`】已锁 `corruption_ending` 后，第十二卷之外（V1–V11）的活动边界**
   - **现状歧义**：`corruption_ending` 不可逆锁死后，明确必须封禁第十二卷全部玩法（净蚀、V12 战斗/采集/探索/研究/突破/祭坛/铜棺主）；但玩家是否允许切回 V1–V11 地图打怪修炼（仅锁死 V12 终局），还是整张存档进入全全局只读终局态（仅能读其他槽位或重开）？
   - **建议**：推荐“**锁死全 V12 领域及所有带 V12 收益/侵蚀的在线/离线挂机推进，同时保留读取导出存档、切换六槽位与（可选）V1–V11 常规查看**”；若需整档全局停摆，需在 `tickGame` 顶部对全图拦截。实施 `3A4-1` 前请确认。
2. **【未决-02｜影响 `3A4-3`】R29 13 阶被动抗蚀 `0.10..0.70` 的中间步长曲线**
   - **现状歧义**：`XII-REALM-AUDIT-01.md` 仅冻结了首尾区间 `0.10..0.70`，未明确 13 阶各自具体取值。
   - **建议**：采用第 6.1 节均匀步长 `+0.05`（`0.10` 起步，每阶 `+0.05`，第 13 阶 `r29_jidao_deep` 恰为 `0.70`）。实施 `3A4-3` 前请主策划确认该数值表。
3. **【未决-03｜影响 `3A4-1`】`3A3-2-R1` 测试 `R1-B-03` 与“反单 `plotFlag` 伪造”的夹具同步授权**
   - **现状歧义**：`stage_xii_batch3_3a3_2_r1.test.ts:661-679` (`R1-B-03`) 仅写入 `flag_v12_ending_corruption`（此时 `v12Corruption=0`）即验证收敛坏结局；而本次整改要求“不得仅依赖单个可伪造 `plotFlag` 判断终局状态”。
   - **建议**：申请在 `3A4-1` 同步更新 `R1-B-03` 测试夹具（补充 `v12Corruption = 100` 或 `badEndingEvidence`），以同时落地反单 flag 伪造防线；若严禁改动 `R1-B-03` 一行代码，则无法对孤立 `flag_v12_ending_corruption` 做到 `v12Corruption=0` 拦截。
4. **【未决-04｜影响 `3A4-2`】`OfflineReport` V12 侵蚀摘要（`P3-02`）是否随本阶段落地**
   - **评估结论**：按 `v11CorruptionSummary` 模式在 `OfflineReport` 与 `Modals.tsx` 增加只读 `v12CorruptionSummary` 改动极小且零数值副作用，可在不扩 scope 前提下作为 `3A4-2` 末尾可选项或独立 P3 收尾项落地；需确认是否纳入本批验收。
5. **【环境事实记录｜`P3-02`】构建 Node 版本约束**
   - 本项目打包依赖 `rolldown` 需要 Node `>= 20.12`（`node:util.styleText`）；当前设计容器为 Node `v22.23.5` 可运行构建，而部分旧审计环境为 Node `v18.20.4`。本阶段及后续实施**严禁修改** `package.json` 或构建配置降级依赖，只需保证实施与复审在 Node `>= 20.12` 环境执行 `npx vite build`。
