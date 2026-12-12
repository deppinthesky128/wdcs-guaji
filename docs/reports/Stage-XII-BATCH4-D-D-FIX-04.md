# Stage XII-BATCH4-D-D-FIX-04｜在线与离线采集执行边界封闭报告

> 状态说明：本报告记录 Stage XII-BATCH4-D-D-FIX-04 的工程实施与自测构建结果；**随后停止并等待 GPT 独立审计，不代表已通过独立审计，不自行启动 D-E UI，不合并或修改 `main`**。

---

## 1. 基线与 Git 信息

- **目标仓库**：`deppinthesky128/wdcs-guaji`
- **隔离 worktree**：`/home/antigravity/wdcs-batch4-d-d-fix-04`（主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 干净未改）
- **起始父分支**：`origin/test/xii-batch4-d-d-fix-03`
- **固定父提交 SHA**：`9e8fdbec7846eb06866fe98656d750cfec2f7d22`
- **本轮实施分支**：`test/xii-batch4-d-d-fix-04`
- **受保护主分支 `main` SHA**：`c795116671eca35e4986c8c38813f89dac7d8079`（本地与 `origin/main` 均严格保持不变）
- **Node.js / npm 运行环境**：`Node.js v22.23.5` / `npm 12.2.2`（依赖经 `npm install --legacy-peer-deps` 安装后已删除未跟踪 `package-lock.json`，未改动 `package.json`）

---

## 2. FIX-03 两个 P1 问题的根因

1. **P1-01 根因（`executeOnlineGatheringStep` 公开导出绕过引擎步进边界）**：
   - FIX-03 虽然将 `issueV12GatherCompletionCredentialInternal` 私有化，但将其上层的原子管线 `executeOnlineGatheringStep(state, dt, options)` 公开导出于 `src/game/systems/volume12System.ts`。
   - 由于 `executeOnlineGatheringStep` 未校验调用是否来自 `engine.ts` 的 `advanceGame` 真实步进，普通外部模块可以直接 `import` 该函数并传入超大 `dt`，从而绕过 `advanceGame` 的 `0.5s` 帧限制、`<0.2s` 子步进及 wall-clock 时钟约束并触发内部凭证签发与副产结算。
2. **P1-02 根因（`executeOfflineGatheringBatch` 公开导出绕过正式离线结算入口）**：
   - FIX-03 将 `executeOfflineGatheringBatch(state, options)` 公开导出于 `src/game/systems/volume12System.ts`，并允许调用方直接传入 `{ now, windowStartAt, elapsedSecondsRaw, maxGatherSec }`。
   - 任意外部调用方无需经过 `offlineSystem.ts` 的 `calculateAndApplyOfflineProgress`（及 `offlineMeta.lastSettledAt` 推进、侵蚀结算、V11 危险区截断、日志与系统同步）即可直接制造离线窗口并完成主产物与 V12 副产凭证结算。

---

## 3. 在线模块边界调整前后对比

| 维度 | FIX-03 调整前状态 | FIX-04 调整后状态 |
| --- | --- | --- |
| **执行函数位置与导出性** | `volume12System.ts` 公开导出 `executeOnlineGatheringStep` 与 `OnlineGatherStepResult` | `volume12System.ts` **完全移除导出**；仅在 `engine.ts` 内部存在未导出的 `executeOnlineGatheringStepInternal` |
| **引擎步进身份约束** | 无调用链验证；`tickGame` 直接调用亦可无限推进 | `engine.ts` 使用模块私有 `WeakMap` `advanceGameOnlineGatherContextByState`；正式 V12 官方采集仅允许在 `advanceGame` 步进上下文中执行，直接调用 `tickGame` 触发 V12 官方采集被拒绝 |
| **帧步长与时间防护** | 仅 `advanceGame` 截断 `0.5s` / 子步 `<= 0.2s`，`executeOnlineGatheringStep` 可直传任意 `dt`；在线采集无同时间戳防重与 `<= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` 拦截 | `advanceGame` 严格截断 `rawDt <= 0.5`、子步 `<= 0.2`；强制校验 `options.now <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS`；wall-clock 模式经 `v12GatherOnlineLastTickAt` 与既有水位线共同约束，同一时间戳重复调用增量 `0s` |
| **凭证与副产提交** | `volume12System.ts` 内 `issueV12GatherCompletionCredentialInternal` | `volume12System.ts` 仅导出纯只读规划器 `prepareV12GatherResonancePlan`（零存档读写）；真实凭证创建与消耗由 `engine.ts` 内部未导出 `commitOnlineV12GatherPlanAtomic` + 私有 `issuedOnlineV12GatherCredentials` (`WeakMap`) 原子完成，失败则 `rollbackFullCycle()` 整帧回滚 |

---

## 4. 离线模块边界调整前后对比

| 维度 | FIX-03 调整前状态 | FIX-04 调整后状态 |
| --- | --- | --- |
| **批处理函数位置与导出性** | `volume12System.ts` 公开导出 `executeOfflineGatheringBatch` 与 `OfflineGatherBatchResult` | `volume12System.ts` **完全移除导出**；仅在 `offlineSystem.ts` 内部存在未导出的 `executeOfflineGatheringBatchInternal`（仅由 `calculateAndApplyOfflineProgressInternal` 调用） |
| **离线窗口计算与未来时钟** | `resolveUnifiedOfflineWindow` 未拦截 `options.now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` | `resolveUnifiedOfflineWindow` 与 `calculateAndApplyOfflineProgressInternal` 均严格拒绝 `now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` 及 `windowStartAt > now` |
| **外部参数防注入** | 调用方可直接调用 `executeOfflineGatheringBatch` 构造窗口参数 | 外部唯一正式入口为 `calculateAndApplyOfflineProgress`；`completions`（受 `MAX_V12_OFFLINE_GATHER_COMPLETIONS` 上限保护）、`offlineBatchId` 全部在内部根据真实 `win` 生成，外部注入字段一律无效 |
| **V11 危险区顺序与回滚** | `offlineSystem.ts` 先批处理再触发 V11 危急撤退 | 完整保留该修复：先按 `timeToRetreat` 截断并执行 `executeOfflineGatheringBatchInternal`，再执行 `settleV11CorruptionExposure` 安全撤回；主副产任一失败 `rollbackFullBatch()` 整体回滚 |

---

## 5. 完整可信调用图

```text
[1] UI / 外部调用入口
     ├─ React 帧循环 / handleAdvance (App.tsx:933)
     │    └─> [2] advanceGame (src/game/systems/engine.ts:705)
     │         ├─ 校验 now <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS & checkGlobalSaveWriteAccess
     │         ├─ clampedRealDt = min(rawDt, 0.5) * safeSpeed (<= 10x)
     │         ├─ 挂载私有 WeakMap: advanceGameOnlineGatherContextByState.set(state, ...)
     │         └─ 拆分为 step <= 0.2s 子步 -> [3] tickGame (src/game/systems/engine.ts:840)
     │              └─> [4] 在线采集执行位置: executeOnlineGatheringStepInternal (未导出, engine.ts:415)
     │                   ├─ 若为 V12 官方动作：强校验 advanceGameOnlineGatherContextByState.has(state)（直调 tickGame 被拒绝）
     │                   ├─ wall_clock 校验 v12GatherOnlineLastTickAt（同时间戳增量为 0），推进真实进度
     │                   ├─ [7] 主产物入库：addItemToInventory(state, outputItemId, finalQty) + 校验前后精确差值
     │                   └─> [8] 私有凭证签发与 [9] 副产结算：commitOnlineV12GatherPlanAtomic (未导出, engine.ts:295)
     │                        ├─ 调用纯只读 prepareV12GatherResonancePlan (volume12System.ts:9813)
     │                        ├─ 注册私有 WeakMap issuedOnlineV12GatherCredentials，提交 bonusItem + 余数 + 序列/水位线
     │                        └─ 任一步失败 -> rollbackFullCycle() 整帧回滚（含 inventory / codex / progressSec / volume12）
     │
     └─ 登录离线 / 页面恢复 / App.tsx handleSimulateOfflineDemo
          └─> [5] calculateAndApplyOfflineProgress (src/game/systems/offlineSystem.ts:496)
               ├─ 包裹 runWithV12OfflineSettlementContext（仅禁用锁，无铸造权限）
               ├─ 校验 now <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS & checkGlobalSaveWriteAccess
               ├─> [6] 离线有效窗口计算：resolveUnifiedOfflineWindow (volume12System.ts:10008, 纯只读)
               │    └─ effectiveStart = max(requestedStart, state.offlineMeta.lastSettledAt), <= 24h
               ├─ 若在 V11 危险区：先以 computeTimeToCriticalRetreat 截断 effectiveGatherSec
               ├─ 内部调用未导出 executeOfflineGatheringBatchInternal (offlineSystem.ts:251)
               │    ├─ 若为 V12 官方动作：再取 max(win.effectiveStart, v12GatherResonanceLastSettledAt)
               │    ├─ [7] 主产物入库：addItemToInventory(state, outputItemId, totalOut) + 校验前后精确差值
               │    └─> [8] 私有凭证签发与 [9] 副产结算：commitOfflineV12GatherPlanAtomic (未导出, offlineSystem.ts:143)
               │         ├─ 内部生成 offlineBatchId，调用纯只读 prepareV12GatherResonancePlan
               │         ├─ 注册私有 WeakMap issuedOfflineV12GatherCredentials，提交 bonusItem + 余数 + 序列/水位线
               │         └─ 任一步失败 -> rollbackFullBatch() 完整回滚
               ├─ 若在 V11 危险区：随后执行 settleV11CorruptionExposure（若触发危急撤退则回安全区并置 idle）
               └─> [10] 水位线推进：state.offlineMeta.lastSettledAt = max(prevMetaAt, settlementNow) (offlineSystem.ts:1703)
```

---

## 6. 所有相关导出接口审计

| 模块 | 导出符号 | 类型 / 权限属性 | 安全结论 |
| --- | --- | --- | --- |
| `volume12System.ts` | `executeOnlineGatheringStep` | **已删除** | `'executeOnlineGatheringStep' in volume12System === false` |
| `volume12System.ts` | `executeOfflineGatheringBatch` | **已删除** | `'executeOfflineGatheringBatch' in volume12System === false` |
| `volume12System.ts` | `issueV12GatherCompletionCredential` / `runWithV12OnlineGatherContext` | **保持未导出/不存在** | 无公开铸造或在线上下文入口 |
| `volume12System.ts` | `isOfficialV12GatheringAction` | 纯只读谓词 | 无副作用 |
| `volume12System.ts` | `validateV12GatherSettlePermissions` | 纯只读权限校验 | 无副作用 |
| `volume12System.ts` | `prepareV12GatherResonancePlan` | 纯只读规划计算 | 不修改存档、库存、图鉴或任何 WeakMap；产物不可用于 `settleV12GatherResonanceBonus` |
| `volume12System.ts` | `resolveUnifiedOfflineWindow` | 纯只读窗口计算 | 无副作用；新增 `now <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` 保护 |
| `volume12System.ts` | `sanitizeV12GatherOnlineLastTickAt` 等 6 个 sanitizer | 纯输入清洗函数 | 无副作用 |
| `volume12System.ts` | `settleV12GatherResonanceBonus` | fail-closed 兼容检验口 | 仅查询未填充私有 `WeakMap`，对所有外部/伪造/数字入参恒返回零收益 `noop` |
| `volume12System.ts` | `runWithV12OfflineSettlementContext` / `isV12OfflineSettlementInProgress` | 仅离线禁用锁 | 仅在离线回调期间禁止在线丹药/破源/结局等操作，无凭证签发或采集结算能力 |
| `engine.ts` | `advanceGame` | 正式引擎步进入口 | 截断 `dt <= 0.5s`、子步 `<= 0.2s`、校验 `now <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS`、注入私有在线采集 WeakMap 上下文及同时间戳预算限制 |
| `engine.ts` | `tickGame` | 单帧步进入口（兼容既有单测） | 校验 `now` 与全局写权限、`dt <= 1.0s`；未处于 `advanceGame` 上下文时**禁止 V12 官方采集推进与凭证签发** |
| `engine.ts` | `startGatheringActivity` | 切换采集状态入口 | 仅设置 `state.activity`，不发放物品、经验或凭证 |
| `offlineSystem.ts` | `calculateAndApplyOfflineProgress` | 唯一正式离线结算入口 | 统一水位线 + 24h 上限 + 全局写权限 + 内部私有批处理与回滚 + V11/V12 侵蚀收敛 |
| `offlineSystem.ts` | `MAX_OFFLINE_SECONDS` / `formatDuration` | 常量与格式化工具 | 无状态副作用 |

---

## 7. 所有生产调用方审计

全仓扫描 `src/` 确认除测试外仅有以下生产调用路径：
- `src/App.tsx:933`：主循环调用 `advanceGame(next, dt, { now: frameWallNow, speedMultiplier: speed })`。
- `src/App.tsx:1077..1095`、`src/App.tsx:1744..1765`：离线结算及 `handleSimulateOfflineDemo` 均调用 `calculateAndApplyOfflineProgress`（并受 `!report` 返回拦截）。
- `src/game/systems/engine.ts:840` (`tickGame`)：仅内部调用未导出的 `executeOnlineGatheringStepInternal`。
- `src/game/systems/offlineSystem.ts:662` (`calculateAndApplyOfflineProgressInternal`)：仅内部调用未导出的 `executeOfflineGatheringBatchInternal`。
- 全仓库不存在任何生产文件再引用 `executeOnlineGatheringStep`、`executeOfflineGatheringBatch`、`issueV12GatherCompletionCredential` 或 `runWithV12OnlineGatherContext`。

---

## 8. 所有测试直接调用调整情况

- `src/game/stage_xii_batch4_d_d_fix03.test.ts`：
  - **调整原因**：FIX-03 测试原先导入已删除公开导出的 `executeOnlineGatheringStep`（2 处）和 `executeOfflineGatheringBatch`（3 处）执行负向边界校验。
  - **如何保持原断言强度**：
    1. 在 `FIX03-A` 明确新增静态断言 `'executeOnlineGatheringStep' in volume12System === false` 与 `'executeOfflineGatheringBatch' in volume12System === false`。
    2. 将在线负向用例（`progressSec=0`、活动 `skillId` 不匹配）迁移为直接通过正式入口 `advanceGame` 验证返回 `gathered === false` 且异常活动被重置为 `idle`、库存与共鸣进度零变更。
    3. 将离线负向用例（`<10s` 与非法篡改参数、`>200` 淘汰后 `offlineMeta.lastSettledAt = 0` 重放旧批次、`Number.MAX_SAFE_INTEGER` 序列号触顶回滚）迁移为直接通过正式入口 `calculateAndApplyOfflineProgress` 验证，反而额外覆盖了真实离线端到端事务回滚强度。
- `src/game/stage_xii_batch4_d_d_fix04.test.ts`（新增 491 行，3 个综合用例）：
  - 全程不调用任何已封闭执行器，仅通过 `advanceGame`、`tickGame`、`calculateAndApplyOfflineProgress` 及模块导出/源码正则扫描完成验证。

---

## 9. FIX-03 其他有效机制保留证明

1. **私有 `WeakMap` 凭证身份与防伪造**：`engine.ts` (`issuedOnlineV12GatherCredentials`) 与 `offlineSystem.ts` (`issuedOfflineV12GatherCredentials`) 均使用模块私有 `WeakMap` + `Object.freeze`，外部自造凭证经 `settleV12GatherResonanceBonus` 一律拒绝（已在 `FIX04-A`、`FIX04-C` 与 `FIX01..03` 全量验证）。
2. **统一离线水位线 (`resolveUnifiedOfflineWindow`)**：显式 `windowStartAt` 与无显式窗口继续统一遵循 `effectiveStart = max(requestedStart, previousGlobalWatermark)`，重复窗口返回 `null`，部分重叠窗口仅结算未消费增量（已在 `FIX04-B` 与 `FIX03-B` 验证）。
3. **200 条淘汰后的单向防重放与安全整数封顶**：205 次连续离线结算淘汰最早批次后，即使强行归零 `offlineMeta.lastSettledAt`，重放最早期批次仍被 `v12GatherResonanceLastSettledAt` 拦截；`v12GatherResonanceNextSeq = Number.MAX_SAFE_INTEGER` 通过真实 `calculateAndApplyOfflineProgress` 触发 fail-closed 与原子回滚（已在 `FIX04-C` 与 `FIX03-C` 验证）。
4. **库存原子性与 `P2-01` 延迟图鉴登记**：`inventorySystem.ts` 未做退让修改，溢出或入库失败时库存、`codex.items` 与共鸣余数计数器零污染（已在 `FIX03-D` 验证）。
5. **V11 危险区离线采集排序**：已在 `FIX04-B` 第 5 步专项回归，证实 V11 危险区采集触发危急撤退时仍先收取撤退前合法时长主产物再撤回安全区。

---

## 10. 专项和全量测试结果（`Node.js v22.23.5` / `npm 12.2.2`）

| 测试项 | 执行命令 | 退出码 | 结果详情 | 与父基线 (`9e8fdbe`) 对比 |
| --- | --- | ---: | --- | --- |
| FIX-04 专项 | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix04.test.ts` | `0` | `3/3 pass`, `0 fail` (1 suite) | 本轮新增 +3 测试全通过 |
| FIX-01..04 合集 | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix01.test.ts ...fix04.test.ts` | `0` | `17/17 pass`, `0 fail` (4 suites) | 原 14 + 新增 3 全通过 |
| Batch4-D 全系列 | `node --import tsx --test src/game/stage_xii_batch4_d_*.test.ts` | `0` | `67/67 pass`, `0 fail` (10 suites) | 无回归 |
| V12 十二卷全系列 | `node --import tsx --test src/game/stage_xii_*.test.ts` | `0` | `303/303 pass`, `0 fail` (35 suites) | 原 300 + 新增 3 全通过 |
| XI.17 跨卷专项 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | `0` | `111/111 pass`, `0 fail` (16 suites) | 与父基线一致 |
| 存档安全回归 | `npm run test:save-safety` | `0` | `17/17 pass`, `0 fail` (2 suites) | 与父基线一致 |
| 历史基线完整性 | `npm run test:historical-baselines` | `0` | `1/1 pass`, `0 fail`（45 份 Stage 18.3 CSV 完整只读未改） | 与父基线一致 |
| 全量测试 (`package.json` `test`) | `npm test` | `1` | `405 tests, 2 suites, 378 pass, 27 fail` | **与父提交 `9e8fdbe` 失败集合逐项完全相同（`EXACT SET EQUAL: True`），零新增失败** |

---

## 11. 父基线失败集合逐项比较（`9e8fdbe` vs FIX-04）

| 编号 | 测试文件 | 测试名称 | 父基线 (`9e8fdbe`) | FIX-04 结果 | 归属判断 |
| --- | --- | --- | --- | --- | --- |
| `#243` | `src/game/engine.test.ts` | `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla` | FAIL | FAIL | 已有失败（`Online kill failed for end_quasidi_1`） |
| `#262` | `src/game/stage18Audit.test.ts` | `Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched` | FAIL | FAIL | 已有失败（`ERR_ASSERTION`） |
| `#264` | `src/game/stage18Audit.test.ts` | `Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility` | FAIL | FAIL | 已有失败（`strictEqual`） |
| `#265` | `src/game/stage18Audit.test.ts` | `Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording` | FAIL | FAIL | 已有失败（`strictEqual`） |
| `#266` | `src/game/stage18Audit.test.ts` | `Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit` | FAIL | FAIL | 已有失败（`ERR_ASSERTION`） |
| `#271` | `src/game/stage18_3a.test.ts` | `Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity` | FAIL | FAIL | 已有失败（`B1-2 armored R28 opening online must survive & defeat end_quasidi_1`） |
| `#275` | `src/game/stage18_3b1.test.ts` | `Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B` | FAIL | FAIL | 已有失败（`Jidao graduated blade must beat calibrated end_jidao_10 online`） |
| `#276` | `src/game/stage18_3b1.test.ts` | `Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak` | FAIL | FAIL | 已有失败（`strictEqual`） |
| `#277` | `src/game/stage18_3b1.test.ts` | `Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal` | FAIL | FAIL | 已有失败（`ERR_ASSERTION`） |
| `#278` | `src/game/stage18_3b1.test.ts` | `Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility` | FAIL | FAIL | 已有失败（`ERR_ASSERTION`） |
| `#279` | `src/game/stage18_3b1.test.ts` | `Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom` | FAIL | FAIL | 已有失败（`REAL_REACHABLE opening_full_pre_r28/blade/end_quasidi_1 online must win`） |
| `#293` | `src/game/stage18_3b1_v2.test.ts` | `Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately` | FAIL | FAIL | 已有失败（`Q-Boss end_quasidi_1 FAILED in online combat at 0.6s`） |
| `#294` | `src/game/stage18_3b1_v2.test.ts` | `Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries` | FAIL | FAIL | 已有失败（`EV_7057[Q1] end_quasidi_1:failed@0.6s`） |
| `#296` | `src/game/stage18_3b1_v2.test.ts` | `Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately` | FAIL | FAIL | 已有失败（`strictEqual`） |
| `#297` | `src/game/stage18_3b1_v2.test.ts` | `Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly` | FAIL | FAIL | 已有失败（`strictEqual`） |
| `#306` | `src/game/stage18_3b1_v2_1.test.ts` | `V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall` | FAIL | FAIL | 已有失败（`end_quasidi_1 failed online in R28 non-regression`） |
| `#311` | `src/game/stage18_3b1_v2_1_r1.test.ts` | `R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation` | FAIL | FAIL | 已有失败（`ERR_ASSERTION`） |
| `#339` | `src/game/stage18_3b3_2_pet_curve_catchup.test.ts` | `B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity` | FAIL | FAIL | 已有失败（`ERR_ASSERTION`） |
| `#353` | `src/game/stage18_3b3_3_pet_scale_model_b.test.ts` | `B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants` | FAIL | FAIL | 已有失败（`R28_准仙帝_Sword_QilinT1 baseline failed to kill end_quasidi_1`） |
| `#358` | `src/game/stage18_3b3_4_pet_special_rewards.test.ts` | `B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)` | FAIL | FAIL | 已有失败（`Failed online kill for beyond_dao_1`） |
| `#359` | `src/game/stage18_3b3_4_pet_special_rewards.test.ts` | `B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses` | FAIL | FAIL | 已有失败（`Online kill failed for beyond_dao_1`） |
| `#365` | `src/game/stage18_3b3_5_final_acceptance.test.ts` | `B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries` | FAIL | FAIL | 已有失败（`strictEqual`） |
| `#366` | `src/game/stage18_3b3_5_final_acceptance.test.ts` | `B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)` | FAIL | FAIL | 已有失败（`ERR_ASSERTION`） |
| `#369` | `src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts` | `B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)` | FAIL | FAIL | 已有失败（`strictEqual`） |
| `#374` | `src/game/stage18_3b3_5_r1_real_progression.test.ts` | `B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles` | FAIL | FAIL | 已有失败（`Expected values to be strictly equal`） |
| `#378` | `src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts` | `B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11` | FAIL | FAIL | 已有失败（`Expected values to be strictly equal`） |
| `#388` | `src/game/stage18_7_r4_current_realm_breakthrough.test.ts` | `R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability` | FAIL | FAIL | 已有失败（`Mod ON R27 (boss_v9_df_outer_warden) should win cleanly`） |

---

## 12. `lint`、Node 20+ `build` 结果

- **`npm run lint` (`tsc --noEmit`)**：退出码 `0`，0 errors。
- **`npm run build` (`vite build`, Node `v22.23.5` / npm `12.2.2`)**：退出码 `0`，`✓ built in 3.98s`（transformed 1801 modules；产出 `dist/index.html` 1.55 kB、`dist/assets/index-CmVyELJQ.css` 154.90 kB、`dist/assets/index-CdsH-Nej.js` 4,973.77 kB）。

---

## 13. Git Diff 统计

相对于父提交 `9e8fdbec7846eb06866fe98656d750cfec2f7d22`：
- **已修改跟踪文件（5 个）**：`+1062 / -765`
  - `src/game/types.ts`: `+2 / -0`
  - `src/game/systems/volume12System.ts`: `+137 / -716`
  - `src/game/systems/engine.ts`: `+511 / -27`
  - `src/game/systems/offlineSystem.ts`: `+397 / -6`
  - `src/game/stage_xii_batch4_d_d_fix03.test.ts`: `+15 / -16`
- **新增文件（2 个）**：
  - `src/game/stage_xii_batch4_d_d_fix04.test.ts`（491 行）
  - `docs/reports/Stage-XII-BATCH4-D-D-FIX-04.md`（本报告）

---

## 14. 剩余风险与未解决问题

1. **普通非 V12 `tickGame` 兼容约束**：为了保持历史 Stage 1..17 单元测试（`engine.test.ts` 直接循环调用 `tickGame(state, 0.5, { now: Date.now() })` 采集 `mine_copper`）兼容，`tickGame` 对普通非 V12 动作仍按既有 `dt <= 1.0` 运行；而针对全部 V12 官方采集动作，已通过私有 `advanceGameOnlineGatherContextByState` 严格限制只允许从 `advanceGame` 合法步进推进并执行同时间戳预算防重。
2. **依赖锁文件与 27 项历史基线失败**：与父分支相同，仓库无 `package-lock.json`（Node 22 安装使用 `--legacy-peer-deps`），且 `npm test` 保留既有的 27 项 Stage 18 历史战斗基线失败（零新增失败）。
3. **待独立审计**：`main`（`c795116671eca35e4986c8c38813f89dac7d8079`）未修改、未合并、未创建 PR、未启动 D-E UI，现提交推送至 `origin/test/xii-batch4-d-d-fix-04` 并停止等待 GPT 独立审计。
