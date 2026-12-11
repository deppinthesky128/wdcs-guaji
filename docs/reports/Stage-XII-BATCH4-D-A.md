# Stage XII-BATCH4-D-A｜道痕封顶与单向溢出账本实施报告

> 实施分支：`test/xii-batch4-d-a`  
> 父提交（设计修订基线）：`56852827de79216d14f1dae43714b4434173522a`  
> 前置代码基线（Batch4-C-FIX-02）：`d7ca793ca28d4c45113c914414631ed94942a00f`  
> `main` 基线（未修改、未合并）：`c795116671eca35e4986c8c38813f89dac7d8079`  
> 历史报告保护：`Stage-XII-BATCH4-C*.md`、`Stage-XII-BATCH4-D-DESIGN-01.md`、`Stage-XII-BATCH4-D-DESIGN-01-R1.md` 及历史 CSV 均完整保留未改动  
> 最终提交：`feat(v12): implement Batch4-D-A Dao Trace cap and one-way overflow ledger`（最终 SHA 见交付回执及 `git rev-parse HEAD`）

---

## 1. 文件变更统计

| 类型 | 文件路径 | 实际 diff 统计（相对 `5685282`） | 变更职责 |
|---|---|---:|---|
| 修改 | `src/game/types.ts` | `+9 / -0` | 新增 `Volume12DaoTraceOverflowRecord` 接口及 `Volume12State.daoTraceOverflowSourcesRecorded` 可选字段 |
| 修改 | `src/game/data/volume12WorldData.ts` | `+21 / -0` | 独立导出 `VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID` 与 `VOLUME12_DAO_TRACE_OVERFLOW_ITEMS`（`mat_v12_dao_trace_residue`，余痕精魄，保持 `VOLUME12_ITEMS` 19 项基线零改动） |
| 修改 | `src/game/data/items.ts` | `+2 / -1` | 将 `VOLUME12_DAO_TRACE_OVERFLOW_ITEMS` 混入全局 `ITEMS` 注册表 |
| 修改 | `src/game/systems/volume12System.ts` | `+395 / -58` | 实现核心纯状态原子事务 `settleV12DaoTraceCoreTransaction`、账本归一化 `sanitizeV12DaoTraceOverflowRecords`、`cloneVolume12State` / `reconcileV12AuthorityProgress` 收敛接入、在线/离线 `settledVia` 透传，以及隔离的测试专用受控注入接口 `testOnlySettleControlledV12DaoTraceSource` |
| 新增 | `src/game/stage_xii_batch4_d_a.test.ts` | `+712 / -0` | 新增 `D-A-01` ~ `D-A-14` 共 14 项专项验证测试 |
| 新增 | `docs/reports/Stage-XII-BATCH4-D-A.md` | 本文件 | Batch4-D-A 实施与验收独立报告 |

---

## 2. 新增字段、材料与归一化规则

### 2.1 新增物品 `mat_v12_dao_trace_residue`

- 导出常量：`VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID = 'mat_v12_dao_trace_residue'`（位于 `VOLUME12_DAO_TRACE_OVERFLOW_ITEMS`，混入全局 `ITEMS`）。
- 关键属性：
  - `name`: `'余痕精魄'`
  - `category`: `'material'`
  - `rarity`: `'primordial'`
  - `sellPrice`: `0`
  - `stackable`: `true`
  - `consumeEffect`: `undefined`（无直接使用效果）
  - 独立导出以维持历史 `Object.keys(VOLUME12_ITEMS).length === 19` 不变。
- 严格单向性：不存在任何配方、研究动作、商店或消耗效果可将 `mat_v12_dao_trace_residue` 反向兑换为道痕，亦不作为五件关键装备的必需锻造材料。

### 2.2 新增存档字段 `volume12.daoTraceOverflowSourcesRecorded`

- 类型定义（`src/game/types.ts`）：
  ```ts
  export interface Volume12DaoTraceOverflowRecord {
    sourceId: string;
    overflowAmount: number;
    recordedAt: number;
    settledVia: 'online' | 'offline';
  }
  ```
- 默认值：`createDefaultVolume12State()` 中初始化为空数组 `[]`。
- 合法取值范围：
  - `sourceId`：非空字符串，必须同时存在于正式白名单 `VOLUME12_DAO_TRACE_SOURCE_MAP` 与权威核验后的 `daoTraceSourcesRecorded` 集合中，且同一 `sourceId` 仅允许出现 1 条。
  - `overflowAmount`：必须为有限正整数，且 `1 <= overflowAmount <= spec.amount` 及 `overflowAmount <= 150`。
  - `recordedAt`：正有限整数时间戳（非法值归一化为 `1`）。
  - `settledVia`：`'online' | 'offline'`（其余非法枚举归一化为 `'online'`）。
- 读取与归一化入口：`cloneVolume12State` 与 `reconcileV12AuthorityProgress` 均调用 `sanitizeV12DaoTraceOverflowRecords`。归一化严格 Fail-Closed 且只做筛选清理，绝不写入库存、绝不追溯历史来源凭证补发余痕、绝不覆盖已存在合法账本的 `settledVia` 或数量。

---

## 3. 核心数学模型与原子性路径

### 3.1 封顶溢出数学关系

在 `settleV12DaoTraceCoreTransaction(state, spec, options)` 中统一计算：

```ts
const before = normalizeV12DaoTraceInsight(v12.daoTraceInsight); // [0, 150]
const rawAfter = before + spec.amount;
const after = normalizeV12DaoTraceInsight(rawAfter);
const delta = Math.max(0, after - before);
const overflow = Math.max(0, rawAfter - VOLUME12_DAO_TRACE_MAX);
const residueGranted = overflow;
```

实测数值校验结果：
- `before=140, sourceAmount=3` → `gainDao=3, after=143, overflow=0, residueGranted=0`（不写溢出账本，不加材料）。
- `before=149, sourceAmount=3` → `gainDao=1, after=150, overflow=2, residueGranted=2`（写溢出账本 `+2`，库存 `+2`）。
- `before=150, sourceAmount=4` → `gainDao=0, after=150, overflow=4, residueGranted=4`（写溢出账本 `+4`，库存 `+4`）。
- 同源再次调用 → 命中幂等检查，`ok=false, granted=false, delta=0, overflowAmount=0, residueGranted=0`。

### 3.2 纯状态事务原子性与回滚路径

`settleV12DaoTraceCoreTransaction` 在任何写入前先执行只读前置校验：
1. `checkGlobalSaveWriteAccess` 全局只读写门校验；
2. `isModEnabled(state, 'perfect_zhetian') && state.volume12?.enteredAt` 校验；
3. 来源 `id` 与正整数 `amount` 范围校验；
4. 双重幂等校验（既不可已存在于 `daoTraceSourcesRecorded`，也不可已存在于 `daoTraceOverflowSourcesRecorded`）；
5. `verifyV12TriggerEvidence` 权威触发证据校验（node / puzzle / quest / plot_flag / boss）。

进入提交阶段前，事务快照以下五项状态：
- `prevDaoTraceInsight`
- `prevSources`（`daoTraceSourcesRecorded` 深拷贝）
- `prevOverflow`（`daoTraceOverflowSourcesRecorded` 深拷贝）
- `prevInventory`（`state.inventory` 及词缀拷贝）
- `prevCodexItems`（`state.codex.items` 拷贝）

事务在 `try { ... } catch { rollback(); }` 内顺序执行：
1. 写入 `daoTraceSourcesRecorded` 与 `daoTraceInsight = after`；
2. 若 `overflow > 0`，写入 `daoTraceOverflowSourcesRecorded`，调用材料入库逻辑（默认 `addItemToInventory(state, 'mat_v12_dao_trace_residue', overflow)`），并立即二次校验 `afterResidue - beforeResidue === overflow`；
3. 若任一步（`Object.freeze` 导致的来源/溢出账本写入异常、`itemAdder` 返回 `null` 或抛错、背包冻结、入库增量不匹配）失败，立即完整回滚上述 5 项快照，并返回 `{ ok: false, granted: false, delta: 0, overflowAmount: 0, residueGranted: 0 }`，确保无任何半完成状态残留。

### 3.3 在线/离线来源透传路径

- 在线探索节点/解谜：`explorationSystem.ts` → `settleV12ExplorationRewards(..., { settledVia: 'online' })` → `recordV12DaoTraceSource(..., { settledVia: 'online' })`。
- 离线探索节点完成：`offlineSystem.ts` → `tickExplorationTimers(..., { settledVia: 'offline' })` → `finalizeNodeCompletion(..., { settledVia: 'offline' })` → `settleV12ExplorationRewards(..., { settledVia: 'offline' })` → `recordV12DaoTraceSource(..., { settledVia: 'offline' })`。
- 任务完成：`questSystem.ts` → `settleV12QuestRewards(state, def.id)`（默认 `'online'`）。
- Boss 首胜（在线/离线）：`recordV12CombatVictory` 根据 `options?.victorySource === 'offline_combat'` 区分 `'offline' | 'online'` 并传给 `settleV12BossVictoryRewards` → `recordV12DaoTraceSourceInternal`。
- 进度同步：`syncVolume12Progress` 透传 `settledVia` 至三通道完成来源结算；`offlineSystem.ts` 显式传 `settledVia: 'offline'`。

---

## 4. 正式 72 条来源零变化与受控测试隔离证据

### 4.1 正式 72 条来源表零变化

- `VOLUME12_DAO_TRACE_REWARD_SOURCES.length === 72`，`totalAmount === 150`，唯一 ID 数为 `72`。
- `git diff src/game/data/volume12WorldData.ts` 仅在行 2041 后追加 `VOLUME12_DAO_TRACE_OVERFLOW_ITEMS`，行 5370–5470 的 `VOLUME12_DAO_TRACE_REWARD_SOURCES` 全表零增删改。
- `stage_xii_map_01.test.ts`（`Object.keys(VOLUME12_ITEMS).length === 19`）与 `stage_xii_batch3_3a1.test.ts`、`stage_xii_batch3_3a2_r1.test.ts` 全部通过。

### 4.2 测试受控注入与生产路径物理隔离

- 生产接口 `recordV12DaoTraceSource(state, sourceId, options)` 仅查 `VOLUME12_DAO_TRACE_SOURCE_MAP[sourceId]`，拒绝一切未在 72 条正式表中的 ID（包括受控测试 ID），且不提供外部 `spec` 或 `itemAdder` 参数。
- 测试专用受控接口 `testOnlySettleControlledV12DaoTraceSource(state, controlledSpec, options)` 显式拒绝任何已存在于 `VOLUME12_DAO_TRACE_SOURCE_MAP` 的正式 ID，且底层复用同一核心纯状态事务 `settleV12DaoTraceCoreTransaction`。
- `sanitizeV12DaoTraceOverflowRecords` 与 `resolveVerifiedV12AuthorityEvidence` 在持久化加载/收敛边界继续严格执行 72 条正式白名单检查，不给任何非白名单测试 ID 留下存档后门。

---

## 5. 测试与回归验收结果

### 5.1 Batch4-D-A 专项测试（`src/game/stage_xii_batch4_d_a.test.ts`，14/14 PASS）

| 编号 | 测试内容 | 结果 |
|---|---|---|
| D-A-01 | 未达 150 点（140+3→143）及正式源正常累加，溢出为 0、不写溢出账本 | PASS |
| D-A-02 | 149 点触发 +3 来源精确拆分：道痕 +1 至 150、余痕 +2、写入账本 `overflowAmount=2` | PASS |
| D-A-03 | 150 点触发 +4 来源：道痕 +0 维持 150、余痕 +4、写入账本 `overflowAmount=4` | PASS |
| D-A-04 | 同一溢出源重复调用拒绝发放，余痕与账本保持唯一 | PASS |
| D-A-05 | 生产接口拒绝非白名单/测试源；受控测试注入器拒绝正式 ID 且不污染注册表 | PASS |
| D-A-06 | 缺少 node 等权威触发证据时拒绝道痕与溢出发放 | PASS |
| D-A-07 | 材料入库失败（`null`/抛错/真实 `Object.freeze(inventory)`）触发整笔状态原子回滚 | PASS |
| D-A-08 | `daoTraceSourcesRecorded` 或 `daoTraceOverflowSourcesRecorded` 冻结写失败时余痕零增长并完整回滚 | PASS |
| D-A-09 | 全 72 源无溢出旧档 `clone`/`parseSaveJson`、WDCS1 加解密及 6 槽存取款均不追溯补发且保留已有合法账本 | PASS |
| D-A-10 | 相同来源经 `'online'` 与 `'offline'` 结算得到完全一致的道痕/余痕数量及对应来源标签 | PASS |
| D-A-11 | 连续多次 `calculateAndApplyOfflineProgress`、`syncVolume12Progress` 及同源重调均保持严格幂等与来源保留 | PASS |
| D-A-12 | 非法、重复、0/负/小数/NaN/超限 `overflowAmount`、`daoTraceInsight=9999` 经归一化与 `reconcileV12AuthorityProgress` 安全剥离与收敛 | PASS |
| D-A-13 | 72 条正式来源 ID/金额/总额（150）与 `VOLUME12_ITEMS`（19 项）零变动，余痕物 `sellPrice=0, stackable=true` | PASS |
| D-A-14 | 全量配方/研究/消耗零反向兑换、`setV12DaoTraceInsight` 封闭、在线探索实证与离线 Boss 胜利结算正常且不波及 P0–P10/终局 | PASS |

### 5.2 全套专项、构建与全量 `npm test`

| 检查命令 / 集合 | 结果 | 详情 |
|---|---|---|
| `node --import tsx --test src/game/stage_xii_batch4_d_a.test.ts` | PASS | 14 tests, 14 pass, 0 fail |
| `node --import tsx --test src/game/stage_xii_*.test.ts`（V12 全量） | PASS | 26 suites, 250 tests, 250 pass, 0 fail |
| `node --import tsx --test src/game/stage_xi17*.test.ts`（XI.17 回归全集） | PASS | 16 suites, 111 tests, 111 pass, 0 fail |
| `npm run test:save-safety` | PASS | 2 suites, 17 tests, 17 pass, 0 fail |
| `npm run test:historical-baselines` | PASS | 1 test, 1 pass, 0 fail |
| `npm run lint` (`tsc --noEmit`) | PASS | exit code 0 |
| `npm run build` (`vite build`) | PASS | exit code 0（1800 modules built） |
| `npm test`（全量测试基线集合） | 与父基线一致 | 405 tests, 378 pass, 27 fail（与父提交 `5685282` / `d7ca793` 完全相同，**新增失败 = 0**） |

---

## 6. 与父基线 `5685282` 失败集合逐项对比

对比父基线 `npm test` 实测日志与本次 `da_npm_test.log`：
- 父基线失败数：`27`
- 本次失败数：`27`
- 新增失败：`0`（`set()`)
- 消失失败：`0`（`set()`)
- 逐项顺序与标题完全一致（`Exact list match: True`）：

1. `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
2. `Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched`
3. `Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility`
4. `Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording`
5. `Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit`
6. `Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity`
7. `Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B`
8. `Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak`
9. `Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal`
10. `Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility`
11. `Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom`
12. `Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately`
13. `Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries`
14. `Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately`
15. `Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly`
16. `V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall`
17. `R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation`
18. `B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity`
19. `B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants`
20. `B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)`
21. `B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses`
22. `B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries`
23. `B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)`
24. `B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)`
25. `B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles`
26. `B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11`
27. `R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability`

---

## 7. 已知边界与遗留说明

- **严格范围边界**：本批次未实施印刻共鸣（D-B）、未实施五件 V12 关键装备及戒指槽安全（D-C/D-D）、未修改环境侵蚀乘区、未修改 72 条正式道痕来源、未修改 P0–P10 / R00–R29 / 十祖 / XII-24 祭坛 / 结局状态机 / 数值上限 `M_realm` / `M_gear` / `M_sys` / `η_mech`。
- **余痕精魄当前定位**：依据冻结决策 `D-R1-02`，现阶段 72 条正式道痕来源合计仍严格为 150 点，正常游玩不会产生物理余痕；`mat_v12_dao_trace_residue` 作为未来合法新增来源的预留单向承接物，不强制在五件关键装备配方中消耗，后续若在独立版本正式新增道痕来源，再另行设计具体用途与配额。
- **P0 / P1 / P2 / P3 缺陷分级**：`P0 = 0`，`P1 = 0`，`P2 = 0`，`P3 = 0`（Batch4-D-A 范围内零阻塞与零遗留缺陷）。
