# Stage XII-BATCH4-D-A-FIX-01｜道痕受控测试入口生产隔离修复报告

> 实施分支：`test/xii-batch4-d-a-fix-01`  
> 父分支 / 父提交：`test/xii-batch4-d-a` / `ac3afefe22a22e9ebcea23e30aaeb894aaf8c30e`  
> `main` 基线（未修改、未合并）：`c795116671eca35e4986c8c38813f89dac7d8079`  
> 历史报告保护：`Stage-XII-BATCH4-D-A.md`、`Stage-XII-BATCH4-D-DESIGN-01.md`、`Stage-XII-BATCH4-D-DESIGN-01-R1.md`、`Stage-XII-BATCH4-C*.md` 及历史 CSV 均完整保留未改动  
> 最终提交：`fix(v12): remove production controlled Dao Trace test injector and isolate via whitelist tests`（最终 SHA 见交付回执及 `git rev-parse HEAD`）

---

## 1. Git 基线与实际修改文件统计

| 类型 | 文件路径 | 实际 diff 统计（相对 `ac3afefe`） | 变更职责 |
|---|---|---:|---|
| 修改 | `src/game/systems/volume12System.ts` | `+50 / -136` | 删除 `testOnlySettleControlledV12DaoTraceSource`、`Volume12ControlledDaoTraceTestOptions`、`Volume12DaoTraceRewardSource` 导入及 `itemAdder` 注入能力；将原子溢出结算逻辑内敛至模块私有 `recordV12DaoTraceSourceInternal`；公开入口 `recordV12DaoTraceSource` 严格白名单与参数白化 |
| 修改 | `src/game/stage_xii_batch4_d_a.test.ts` | `+186 / -211` | 将原 14 项 D-A 测试全部重构为直接经真实生产 `recordV12DaoTraceSource` 与 `startTimedExploration` + `advanceGame` / `calculateAndApplyOfflineProgress` 验证；使用独立测试模块 `testHelpers/v12TestHelpers.ts` 的 `testSetV12DaoTraceInsight` 预置 149/150 边界水位，并通过冻结真实库存/账本验证原子回滚 |
| 新增 | `src/game/stage_xii_batch4_d_a_fix01.test.ts` | `+258 / -0` | 新增 `FIX-D1-01` ~ `FIX-D1-07` 共 7 项生产隔离、白名单防伪、归一化剥离、构建产物扫描与写锁安全专项测试 |
| 新增 | `docs/reports/Stage-XII-BATCH4-D-A-FIX-01.md` | 本文件 | Batch4-D-A-FIX-01 修复与验收独立报告 |

---

## 2. 原测试注入入口的移除方式

在修复前的 `ac3afefe` 提交中，`src/game/systems/volume12System.ts` 导出了 `testOnlySettleControlledV12DaoTraceSource` 与 `Volume12ControlledDaoTraceTestOptions`，并通过内部 `settleV12DaoTraceCoreTransaction` 接受外部 `Volume12DaoTraceRewardSource`、`itemAdder` 与 `internalCombatVictoryMonsterId`。

本次修复将其从生产模块中**彻底移除**：

1. 删除公开导出函数 `testOnlySettleControlledV12DaoTraceSource` 及公开类型 `Volume12ControlledDaoTraceTestOptions`。
2. 删除 `volume12System.ts` 对 `Volume12DaoTraceRewardSource` 的类型导入，删除独立的外部规格入参入口及 `itemAdder` 回调注入参数，直接调用 `addItemToInventory(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, overflow)`。
3. 将 `0–150` 封顶计算、单向溢出账本写入与五项状态快照回滚直接收敛至模块私有函数 `recordV12DaoTraceSourceInternal(state, sourceId, internalCombatVictoryMonsterId?, options?)`，仅接受来自 `VOLUME12_DAO_TRACE_SOURCE_MAP[normalizedId]` 的正式白名单规格。
4. 唯一公开导出接口 `recordV12DaoTraceSource(state, sourceId, options?)` 在入口处白化过滤 `options`（仅透传合法 `'online' | 'offline'` 的 `settledVia` 与有限数字 `now`），不将 `internalCombatVictoryMonsterId`、外部 `amount` 或外部回调传给内部实现。

---

## 3. 新测试夹具位置与真实事务测试隔离方式

- **无任何生产模块测试入口**：所有生产文件（`src/components/**`、`src/game/systems/**`、`src/game/data/**`、`src/App.tsx`、`src/main.tsx`）不再存在任何受控注入函数、测试类型或 `testHelpers` 引用。
- **测试边界预置夹具**：继续复用独立测试目录 [src/game/testHelpers/v12TestHelpers.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/testHelpers/v12TestHelpers.ts)（仅由测试文件导入、被 `stage_xii_batch3_3a3_2.test.ts` 与 `FIX-D1-06` 强制检查与生产代码零连接）中的 `testSetV12DaoTraceInsight` 设置边界起始值（如 `149` 或 `150`），随后配对未领取的真实正式白名单来源（如 `dao_quest_ch4_04` 额度 `3`、`dao_node_m13` 额度 `4`、`dao_node_m18` 额度 `3`），直接经**真实生产接口**触发：
  - **140 + 3 → 143（溢出 0）**：真实 `recordV12DaoTraceSource(state, 'dao_quest_ch4_04')`。
  - **149 + 3 → 150（余痕 2）**：`testSetV12DaoTraceInsight(state, 149)` + 真实 `recordV12DaoTraceSource(state, 'dao_quest_ch4_04')`。
  - **150 + 4 → 150（余痕 4）**：`testSetV12DaoTraceInsight(state, 150)` + 真实 `recordV12DaoTraceSource(state, 'dao_node_m13')`。
  - **真实在线 vs 离线计时结算**：通过 `startTimedExploration(st, 'node_v12_m18_legion_orders_audit')` 分别经在线 `advanceGame` 与离线 `calculateAndApplyOfflineProgress` 完成结算，验证真实链路自动写入 `{ sourceId: 'dao_node_m18', overflowAmount: 2, settledVia: 'online' | 'offline' }` 且反复离线保持幂等。
  - **材料入库失败回滚**：直接 `Object.freeze(state.inventory)`（阻断真实 `addItemToInventory` 新建堆叠）与 `Object.freeze(existingStack)`（阻断真实堆叠增量），无需任何 `itemAdder` Hook 即验证完整原子回滚。
  - **账本写失败回滚**：直接 `Object.freeze(daoTraceSourcesRecorded)` 与 `Object.freeze(daoTraceOverflowSourcesRecorded)` 触发真实异常并验证完整回滚。

---

## 4. 生产构建产物与白名单保护证据

### 4.1 生产构建产物与静态依赖核查

执行 `npm run lint`（`tsc --noEmit`）与 `npm run build`（`vite build`，产出 `dist/assets/index-BAyZz_VB.js`）后检查：

- `Object.keys(volume12SystemModule)`：不包含 `testOnlySettleControlledV12DaoTraceSource` 或任何 `/controlled|inject|testOnly/i` 导出。
- 源码全局扫描（`src/components/**`、`src/game/systems/**`、`src/game/data/**`、`src/App.tsx`、`src/main.tsx`）：`testOnlySettleControlledV12DaoTraceSource`、`Volume12ControlledDaoTraceTestOptions`、`itemAdder`、`testHelpers` 均为 `0` 匹配。
- 打包产物 `dist/assets/index-BAyZz_VB.js` 关键特征检索：
  - `testOnlySettleControlledV12DaoTraceSource`：`False`
  - `Volume12ControlledDaoTraceTestOptions`：`False`
  - `testSetV12DaoTraceInsight`：`False`
  - `testPrepareV12AuthorityEvidenceUpTo`：`False`
  - `testHelpers` / `v12TestHelpers`：`False`
  - `受控测试`：`False`
  - `itemAdder`：`False`
  - `非法或未登记的道痕来源 ID`（正式 `recordV12DaoTraceSource` 逻辑提示）：`True`

### 4.2 正式来源接口白名单与防伪验证

`FIX-D1-02` 与 `FIX-D1-03` 实测证明：
- 传入 `''`、`'   '`、`'test_ctrl_da02_cross150'`、`'custom_unregistered_source'`、`'dao_nonexistent_999'` 或伪造对象作 `sourceId`，均被 `recordV12DaoTraceSource` 拒绝（`ok=false, granted=false, delta=0, residueGranted=0`）。
- 即使调用方强行在第三个参数伪造 `verifiedCombatVictoryMonsterId`、`internalCombatVictoryMonsterId`、`amount: 99` 或 `itemAdder` 回调，`recordV12DaoTraceSource` 全部忽略，仍严格依世界证据校验与 72 条正式配置表结算（`customAdderInvoked === false`，Boss 未击败拒发，节点已达成仅发配表 `+1`）。

---

## 5. 测试回归与专项结果

### 5.1 Batch4-D-A 原 14 项测试（`src/game/stage_xii_batch4_d_a.test.ts`：14/14 PASS）

| 编号 | 验证重点（已全部切为真实生产入口） | 结果 |
|---|---|---|
| D-A-01 | `140 + 3 → 143`（`dao_quest_ch4_04` 真实结算，溢出 0、账本 0） | PASS |
| D-A-02 | `149 + 3 → 150`（`dao_quest_ch4_04` 真实结算，余痕 +2、账本写入 `'online'`） | PASS |
| D-A-03 | `150 + 4 → 150`（`dao_node_m13` 真实结算，余痕 +4、账本写入 `'online'`） | PASS |
| D-A-04 | 同源 `dao_node_m13` 二次调用拒绝，余痕保持 4、账本保持 1 条 | PASS |
| D-A-05 | 生产接口拒绝未登记/`test_ctrl_*`/空白源 ID | PASS |
| D-A-06 | 缺少真实 node 完成证据时 `dao_node_m13` 拒绝发放 | PASS |
| D-A-07 | 真实 `addItemToInventory` 因 `Object.freeze(inventory)` / `Object.freeze(item)` 失败均触发整笔回滚 | PASS |
| D-A-08 | `Object.freeze(daoTraceSourcesRecorded)` / `Object.freeze(daoTraceOverflowSourcesRecorded)` 失败零增余痕并完整回滚 | PASS |
| D-A-09 | 72 源全满旧档 `clone`/`parseSaveJson`/WDCS1/6 槽读档不追溯补发，且完整保留真实正式溢出记录 | PASS |
| D-A-10 | 真实 `startTimedExploration('node_v12_m18_legion_orders_audit')` 经在线 `advanceGame` vs 离线 `calculateAndApplyOfflineProgress` 均得 `150` 道痕 + `2` 余痕，来源分别标记 `'online'` / `'offline'` | PASS |
| D-A-11 | 连续多次离线推进 + `syncVolume12Progress`（offline/online）+ 重复直调均保持严格幂等（`residue=2`, `settledVia='offline'`） | PASS |
| D-A-12 | 非法/重复/负值/小数/NaN/超额账本记录与 `daoTraceInsight=9999` 经归一化与 `reconcileV12AuthorityProgress` 安全剥离收敛 | PASS |
| D-A-13 | 72 条正式道痕来源（总和 150）与 `VOLUME12_ITEMS`（19 项）零变动 | PASS |
| D-A-14 | 全配方/研究/消耗零反兑、`setV12DaoTraceInsight` 封闭、在线/离线真实链路正常 | PASS |

### 5.2 FIX-01 新增专项测试（`src/game/stage_xii_batch4_d_a_fix01.test.ts`：7/7 PASS）

| 编号 | 检查项 | 结果 |
|---|---|---|
| FIX-D1-01 | `volume12System` 导出键与源码扫描不含受控测试注入入口、类型或 `itemAdder` | PASS |
| FIX-D1-02 | `recordV12DaoTraceSource` 拒绝空串、测试前缀、未登记 ID 与对象伪装 ID | PASS |
| FIX-D1-03 | `recordV12DaoTraceSource` 忽略外部 `itemAdder`、`amount` 覆写与虚假战斗凭证 | PASS |
| FIX-D1-04 | 72 条正式白名单与 150 总额保持纯净零测试来源 | PASS |
| FIX-D1-05 | 伪造/测试来源 ID 写入溢出账本后经归一化与收敛彻底清零，无余痕残留 | PASS |
| FIX-D1-06 | 生产目录源码与 `dist/assets/index-BAyZz_VB.js` 打包产物均不包含测试辅助与注入符号 | PASS |
| FIX-D1-07 | 全局只读终局写锁拒绝发放且 0 量添加不产生合法溢出账本或持久化余痕 | PASS |

### 5.3 全套回归与构建汇总

| 检查项目 | 结果 | 统计详情 |
|---|---|---|
| `src/game/stage_xii_batch4_d_a_fix01.test.ts` | PASS | 7 tests, 7 pass, 0 fail |
| `src/game/stage_xii_batch4_d_a.test.ts` | PASS | 14 tests, 14 pass, 0 fail |
| V12 全量专项（`src/game/stage_xii_*.test.ts`） | PASS | 27 suites, 257 tests, 257 pass, 0 fail |
| XI.17 回归全集（`src/game/stage_xi17*.test.ts`） | PASS | 16 suites, 111 tests, 111 pass, 0 fail |
| `npm run test:save-safety` | PASS | 2 suites, 17 tests, 17 pass, 0 fail |
| `npm run test:historical-baselines` | PASS | 1 test, 1 pass, 0 fail |
| `npm run lint` (`tsc --noEmit`) | PASS | exit code 0 |
| `npm run build` (`vite build`) | PASS | exit code 0（1800 modules，`dist/assets/index-BAyZz_VB.js` 已验证） |
| `npm test`（全量历史基线测试集） | 与父基线一致 | 405 tests, 378 pass, 27 fail |

---

## 6. 全量 `npm test` 与父提交 `ac3afefe` 失败集合逐项对比

- **父基线（`ac3afefe`）失败数**：`27`
- **本次（FIX-01）失败数**：`27`
- **新增失败**：`0`（空集 `set()`）
- **消失失败**：`0`（空集 `set()`）
- **逐项完全匹配**：**`True`**（全数 27 项为既有历史 R28/Stage18 基线失败，见 `Stage-XII-BATCH4-D-A.md` 第 6 节列表，无一新增或变化）。

---

## 7. P2-01 关闭说明与冻结范围遵守证据

1. **原 P2-01 正式关闭**：原报告审查发现的 `volume12System.ts` 公开导出 `testOnlySettleControlledV12DaoTraceSource` 问题已通过彻底移除生产模块测试导出与外部回调注入能力关闭；D-A 全 14 项核心行为测试全部改为直走真实 `recordV12DaoTraceSource` 与真实探索结算链路并全数通过，生产构建产物亦通过符号与字符串扫描证明无残留。当前缺陷统计：**P0 = 0、P1 = 0、P2 = 0**。
2. **严格边界确认**：本 FIX 未修改 `VOLUME12_DAO_TRACE_REWARD_SOURCES`（72 条/150 额）、`VOLUME12_ITEMS`（19 项）、`mat_v12_dao_trace_residue` 物品定义、道痕封顶公式与合法账本结构；未改动 P0–P10、三研究、高原核心、古地府、十祖、祭坛、结局、Batch4-D 后续装备/印刻/戒指槽、`M_realm`/`M_gear`/`M_sys`/`η_mech`、R00–R29 境界数据及任何历史报告与 CSV。
