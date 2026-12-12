# Stage XII-BATCH4-D-D-FIX-03｜可信采集签发与离线结算水位线修复报告

> 状态说明：本报告为 FIX-03 实施与验证记录，所有测试及构建均于本分支隔离 worktree 中真实执行完成；**随后等待 GPT 独立审计，不得将本报告自测结果直接描述为独立审计通过**。

---

## 1. 基线与 Git 分支信息

- **目标仓库**：`deppinthesky128/wdcs-guaji`
- **隔离 worktree**：`/home/antigravity/wdcs-batch4-d-d-fix-03`（原始主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 保持干净未修改）
- **起始父分支**：`origin/test/xii-batch4-d-d-fix-02`
- **固定父提交 SHA**：`c08f5fcb68d31f6d2a64450d583b4f09af84ccbb`
- **本轮实施分支**：`test/xii-batch4-d-d-fix-03`
- **受保护主分支 `main` SHA**：`c795116671eca35e4986c8c38813f89dac7d8079`（本地与 `origin/main` 均严格保持不变）
- **Node.js / npm 运行环境**：`Node.js v22.23.5` / `npm 12.2.2`（执行 `npm install --legacy-peer-deps` 后已清理未跟踪的 `package-lock.json`，未修改 `package.json` 或依赖配置）

---

## 2. FIX-02 审计问题逐项处理结果

| 编号 | 问题摘要 | 处理状态 | 核心改动位置 | 验证结论 |
| --- | --- | --- | --- | --- |
| **P1-01** | 取消可公开调用的凭证铸造能力（`runWithV12OnlineGatherContext`、`issueV12GatherCompletionCredential`、`runWithV12OfflineSettlementContext` 任意签发与外部伪造 `verifiedCompletions`/`offlineBatchId`） | **已修复** | `src/game/systems/volume12System.ts`, `src/game/systems/engine.ts`, `src/game/systems/offlineSystem.ts` | 公开导出已移除；仅内部原子管线可签发/核销凭证 |
| **P1-02** | 统一离线结算水位线（未传 `windowStartAt` 路径及 `App.tsx` `handleSimulateOfflineDemo` 曾绕过 `offlineMeta.lastSettledAt`） | **已修复** | `src/game/systems/volume12System.ts` (`resolveUnifiedOfflineWindow`), `src/game/systems/offlineSystem.ts`, `src/App.tsx` | 显式与无显式窗口共享 `effectiveStart = max(requestedStart, previousGlobalWatermark)` |
| **P2-01** | `addItemToInventory` 在数量/安全整数溢出校验前提前写入 `state.codex.items` | **已修复** | `src/game/systems/inventorySystem.ts` (`addItemToInventory`) | 所有数量及 `MAX_SAFE_INTEGER` 校验通过后再提交库存与图鉴 |
| **防重放边界** | 仅靠 200 条有界 `v12GatherResonanceSettledIds` 淘汰后无法防止旧批次/旧凭证重放 | **已加固** | `src/game/types.ts`, `src/game/systems/volume12System.ts` | 新增单调水位线 `v12GatherResonanceLastSettledSeq` 与 `v12GatherResonanceLastSettledAt` + 序列号安全整数上限 |

---

## 3. 在线采集真实凭证签发调用链

在线采集主产与共鸣副产严格绑定于单一原子调用链：

```text
App UI / 引擎主循环
  └─> advanceGame (src/game/systems/engine.ts)
        └─> tickGame (src/game/systems/engine.ts)
              └─> executeOnlineGatheringStep(state, dt, { now, rng }) (src/game/systems/volume12System.ts)
                    ├─ 1. 校验 activity.type === 'gathering'、官方 GATHERING_ACTIONS、地图与采集权限、有效周期时长
                    ├─ 2. 推进 progressSec 并在到达 effectiveDuration 时，建立 inventory / codex / volume12 回滚快照
                    ├─ 3. 计算正式主产物数量 finalQty，调用 addItemToInventory 入库并校验 afterMainQty === beforeMainQty + finalQty
                    ├─ 4. 主产物入库失败 -> rollbackFullCycle() 回滚进度/库存/图鉴，不签发凭证、不产生副产
                    └─ 5. 主产物成功后，若 validateV12GatherSettlePermissions 通过：
                           ├─> issueV12GatherCompletionCredentialInternal(state, action, { source: 'online', verifiedCompletions: 1, batchEndAt: null, now })
                           ├─> consumeV12GatherCredentialAtomic(state, action, cred, now)
                           └─ 若任一步失败或溢出 -> rollbackFullCycle() 整体回滚，维持主副产绝对一致
```

- 关键保障：外部模块无法单独构造在线采集上下文或指定完成次数；在线凭证固定 `verifiedCompletions === 1`、`offlineBatchId === null`，且先入库主产物并校验通过后再于同一同步帧内内部签发并消费。

---

## 4. 离线采集真实凭证签发调用链

离线采集主产与共鸣副产严格绑定于 `calculateAndApplyOfflineProgress` 内部管线：

```text
登录离线触发 / 页面恢复 / App.tsx handleSimulateOfflineDemo
  └─> calculateAndApplyOfflineProgress(state, elapsedSecondsRaw, { now, windowStartAt?, rng }) (src/game/systems/offlineSystem.ts)
        ├─ 1. runWithV12OfflineSettlementContext 标记离线禁用锁（仅用于禁止在离线路径内直接调用在线/非法的自由写入口，无凭证铸造权限）
        ├─ 2. checkGlobalSaveWriteAccess(state, settlementNow, '离线历练结算') 校验终局只读冻结等写权限
        ├─ 3. resolveUnifiedOfflineWindow(state, elapsedSecondsRaw, { now, windowStartAt }) 统一计算 effectiveStart 与 durationSec（无新有效区间则直接返回 null）
        └─ 4. 若当前活动为采集：
               ├─ 先依据 V11 危险区计算出 timeToRetreat 上限 effectiveGatherSec（在 settleV11CorruptionExposure 将活动重置为 idle 之前）
               └─> executeOfflineGatheringBatch(state, { now, windowStartAt, elapsedSecondsRaw, maxGatherSec }) (src/game/systems/volume12System.ts)
                     ├─ 4.1 内部校验窗口、动作、地图权限与单次上限 MAX_V12_OFFLINE_GATHER_COMPLETIONS (144000)
                     ├─ 4.2 计算真实 completions = floor(effectiveGatherSec / effectiveDur) 与主产物总量 totalOut
                     ├─ 4.3 建立 inventory / codex / volume12 回滚快照，调用 addItemToInventory 入库主产物并校验总量一致性
                     ├─ 4.4 内部生成绑定上下文的 offlineBatchId = `v12_off_gather_${saveId}_${effectiveBatchStart}_${floor(now)}_${action.id}`
                     └─ 4.5 issueV12GatherCompletionCredentialInternal(..., source: 'offline') -> consumeV12GatherCredentialAtomic(...)；失败即 rollbackFullBatch()
               ├─ 随后执行 settleV11CorruptionExposure（若触及危急撤退则安全撤回安全区）
               └─ 结算末尾统一推进 state.offlineMeta.lastSettledAt = Math.max(prevMetaAt, settlementNow)
```

- 说明：测试回归中同时修复了一个在顺序重组期间暴露的耦合缺陷——在 V11 危险区离线采集触及危急撤退时，旧顺序会先调用 `settleV11CorruptionExposure` 将 `state.activity` 重置为 `'idle'`，导致紧随其后的 `executeOfflineGatheringBatch` 无法识别采集活动（造成原 `#212`/`#216` 失败）。现已调整为先计算 `effectiveGatherSec` 并执行 `executeOfflineGatheringBatch`，再执行 `settleV11CorruptionExposure` 撤离，保留“危险区只收获撤退前合法时长主产物后安全撤离”的既定语义，且保留离线禁用净蚀丹、离线侵蚀 60 封顶与在线 100 坏结局全部冻结规则。

---

## 5. 公开铸造接口移除后的模块边界说明

| 接口 / 符号 | 原 FIX-02 导出状态 | FIX-03 处理结果 | 模块边界说明 |
| --- | --- | --- | --- |
| `runWithV12OnlineGatherContext` | 对外导出 | **完全删除** | 仅内部 `executeOnlineGatheringStep` 执行同步采集步进，不再存在可伪造的在线作用域包装器 |
| `issueV12GatherCompletionCredential` | 对外导出 | **降级为模块私有 `issueV12GatherCompletionCredentialInternal`（不导出）** | 外部任何 `import` 均不可见，`'issueV12GatherCompletionCredential' in volume12System === false` |
| `runWithV12OfflineSettlementContext` | 对外导出并配合签发 | **仅保留离线禁止锁语义，彻底断开凭证铸造能力** | 即使调用方手动包在 `runWithV12OfflineSettlementContext` 内，也无公开签发入口可用；真实离线副产仅由 `executeOfflineGatheringBatch` 在 `calculateAndApplyOfflineProgress` 内驱动 |
| `settleV12GatherResonanceBonus` | 对外导出 | **保留只读兼容导出但要求私有 `WeakMap` 登记的有效凭证** | 外部传入任何自造对象、数字或离线/在线上下文外伪造对象，均因不在私有 `issuedV12GatherCredentials` (`WeakMap`) 中而被直接拒绝（零状态变更） |

---

## 6. 水位线统一计算规则

1. **统一入口 `resolveUnifiedOfflineWindow(state, elapsedSecondsRaw, { now, windowStartAt })`**（`src/game/systems/volume12System.ts`）：
   - 读取持久化全局水位线：`prevGlobalWatermark = state.offlineMeta?.lastSettledAt`（仅在有限正数且不超过 `V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` 时采信）。
   - **显式窗口路径（传入 `windowStartAt`）**：校验 `0 <= windowStartAt <= settlementNow` 后，计算 `effectiveStart = Math.max(windowStartAt, prevGlobalWatermark)`。
   - **无显式窗口路径（`windowStartAt === undefined`）**：保留不足 10s 忽略规则（`elapsedSecondsRaw < 10` 返回 `null`），按请求结束时间回推候选起点 `requestedStart = Math.max(0, settlementNow - Math.floor(elapsedSecondsRaw) * 1000)`，再统一应用 `effectiveStart = Math.max(requestedStart, prevGlobalWatermark)`。
   - **未消费区间裁定**：仅当 `unconsumedMs = settlementNow - effectiveStart >= 10_000` 时允许结算，`durationSec = Math.min(86400, Math.floor(unconsumedMs / 1000))`；若全部或部分重叠已结算区间，仅结算尚未消费的增量或直接返回 `null`。
2. **演示路径收敛（`src/App.tsx` `handleSimulateOfflineDemo`）**：
   - 保持无显式 `windowStartAt` 的演示功能入口，通过统一水位线约束并检查返回值：`if (!report) return false;`，杜绝同一存档连续点击演示或仅存在微小时间漂移（`< 10s`）时的重复收益。
3. **非 V12 历史测试时间语义对齐披露**：
   - 因 `offlineSystem.ts` 现对所有（含无 `windowStartAt`）路径统一强制推进全局 `offlineMeta.lastSettledAt` 水位线，全仓原有 5 处在同一存档对象上连续多次调用 `calculateAndApplyOfflineProgress` 且传入未递进时钟（`Date.now()` 或固定 `simNow`）的历史测试出现时间停滞拦截；同时 Batch3/Batch4-D 原直接调用已移除公开接口的 6 份测试文件需适配新入口：
     - 生产相关测试适配（顺延模拟时钟/迁移至公开 `engine`/`offlineSystem` 入口）：`engine.test.ts`（3 处时钟顺延）、`stage18_3b1_v2_1.test.ts`（1 处时钟顺延）、`stage18_7_r4_current_realm_breakthrough.test.ts`（1 处 `simNow += 120 * 1000` 顺延）、`stage_xii_batch3_3a3_1.test.ts`、`stage_xii_batch3_3a3_2.test.ts`、`stage_xii_batch4_d_c.test.ts`、`stage_xii_batch4_d_d.test.ts`、`stage_xii_batch4_d_d_fix01.test.ts`、`stage_xii_batch4_d_d_fix02.test.ts`。未更改任何测试断言的原有业务强度或历史基线阈值。

---

## 7. 200 条记录淘汰后的防重放机制

仅依赖保留最近 200 条 ID 的有界列表 `v12GatherResonanceSettledIds` 会在超过 200 次结算淘汰后丧失旧批次校验依据。本轮在 `Volume12State`（`src/game/types.ts`）与 `volume12System.ts` 中建立四层持久化防线：

1. **`v12GatherResonanceSettledIds`（最近 200 条精确去重）**：继续拦截最近 200 条内任意 `credentialId` 与 `batch:${offlineBatchId}` 重放。
2. **单调序列号下界 `v12GatherResonanceLastSettledSeq`**：每次成功核销凭证后同步推进 `v12GatherResonanceLastSettledSeq = Math.max(prevLastSettledSeq, record.seq)`（同步写入 `normalizeVolume12State` / `cloneVolume12State`）。即使第 `1..200` 条记录被从 `v12GatherResonanceSettledIds` 淘汰，任何 `record.seq <= v12GatherResonanceLastSettledSeq` 的旧凭证或回放记录均永久失效。
3. **离线结算单调时间戳下界 `v12GatherResonanceLastSettledAt`**：每次离线凭证成功消费后推进 `v12GatherResonanceLastSettledAt = Math.max(prevLastSettledAt, watermarkAdvance)`。无论 200 条列表是否发生淘汰，任何 `batchEndAt <= v12GatherResonanceLastSettledAt` 的旧离线批次（或篡改时间戳制造的旧等价批次）在签发与核销双阶段均被拒绝，同时配合 `offlineMeta.lastSettledAt` 形成双重时间水位线保护。
4. **序列号安全整数上限防溢出**：签发阶段严格检查 `seqBase = Math.max(curNextSeq, settledSeqFloor)`，当 `seqBase >= Number.MAX_SAFE_INTEGER || !Number.isSafeInteger(seqBase + 1)` 时直接 fail-closed 返回 `null`，杜绝 `nextSeq` 达到安全整数边界后的回绕冲突。

---

## 8. 库存原子性修复说明（P2-01）

在 `src/game/systems/inventorySystem.ts` 的 `addItemToInventory` 中重排校验与状态提交顺序：

1. 前置校验 `state`、`state.inventory`、`ITEMS[itemId]` 合法性，以及 `Number.isSafeInteger(quantity) && quantity > 0`（拦截 `0`、负数、小数、`NaN`、`Infinity`）。
2. 定义延迟提交函数 `commitCodexRegistration()`，禁止在前置校验阶段直接向 `state.codex.items` 推入物品 ID。
3. **可堆叠物品分支**：先计算 `currentTotal = getItemCount(state, itemId)` 并校验 `!Number.isSafeInteger(currentTotal) || currentTotal < 0 || quantity > Number.MAX_SAFE_INTEGER - currentTotal`；若存在现有堆叠，额外校验 `existing.quantity` 为非负安全整数且 `quantity <= Number.MAX_SAFE_INTEGER - existing.quantity`。仅在全部校验通过后，才执行 `commitCodexRegistration()` 与库存数量/新条目提交。
4. **不可堆叠装备分支**：先校验单批上限 `quantity <= 10_000` 并完整预先生成 `batch` 装备列表，确认 `batch.length > 0` 后，再统一执行 `commitCodexRegistration()` 与 `state.inventory.push(...batch)`。
5. 若任何一步校验失败返回 `null`，`state.inventory`、`state.codex.items` 与调用方流水计数器（包括采集共鸣余数）均保持零变更。

---

## 9. 新增测试清单与覆盖目标

新增独立测试文件 `src/game/stage_xii_batch4_d_d_fix03.test.ts`（530 行，4 个主用例），完整保留 FIX-01 与 FIX-02 历史测试：

| 用例编号 | 测试名称 | 覆盖目标与关键断言 | 状态 |
| --- | --- | --- | --- |
| `FIX03-A` | 可信签发边界（移除公开铸造入口、拒绝伪造上下文/activity/参数、主副产原子绑定与全权限约束） | 验证 `issueV12GatherCompletionCredential` / `runWithV12OnlineGatherContext` 已从 `volume12System` 导出面移除；`runWithV12OfflineSettlementContext` 内无法铸造凭证；伪造对象/假 `activity`/非法动作/非 V12/Mod 关闭/未解锁地图均无法产出副产；主产溢出回滚时不给副产；真实在线（`advanceGame`）与真实离线（`calculateAndApplyOfflineProgress`）均正常结算副产 | **PASS** |
| `FIX03-B` | 统一离线水位线（显式/隐式共享、微漂移防重、部分重叠裁剪、异常/零负时长、演示调用与在线/离线连续余数） | 验证显式 `windowStartAt` 与无显式窗口路径共同遵守 `effectiveStart = max(requestedStart, prevGlobalWatermark)`；同一窗口与微小时间变化（`< 10s`）重复结算拦截；旧窗口晚到拒绝；部分重叠窗口仅结算增量；`0`/负/`NaN`/`Infinity` 拒绝；`App.tsx` 模拟演示调用链受统一水位线约束；在线与离线连续采集的 `0..4` 余数计数器严格连续一致 | **PASS** |
| `FIX03-C` | 持久化、6 槽/WDCS1 恢复与 200 条记录淘汰后的单向防重放及序列号防溢出 | 验证普通保存/读取及 WDCS1 加密导出/跨槽导入往返保留 `v12GatherResonanceLastSettledSeq` 与 `v12GatherResonanceLastSettledAt`；连续执行 >205 次有效结算使最早 200 条前记录淘汰后，重放旧批次时间戳/篡改参数仍被永久拒绝；版本降级与 `Number.MAX_SAFE_INTEGER` 序列号上限均 fail-closed 拦截 | **PASS** |
| `FIX03-D` | P2-01 库存原子性（溢出或非法入库时库存、图鉴 `codex.items`、余数计数器均零修改） | 验证未解锁图鉴物品在堆叠超 `Number.MAX_SAFE_INTEGER` 或非安全整数数量入库失败时，`inventory` 数量、`codex.items`、共鸣余数计数器全部维持原状；主副产多物品组合中副产达安全上限回滚时主产与图鉴同样完整回滚；合法入库与达上限前一次入库保持正常 | **PASS** |

---

## 10. 构建、Lint 与测试实测结果

所有命令均在隔离 worktree `/home/antigravity/wdcs-batch4-d-d-fix-03` 中于 `Node.js v22.23.5` / `npm 12.2.2` 下实际执行：

| 检查项目 | 实际执行命令 | 退出码 | 结果详情 | 与历史基线差异 |
| --- | --- | ---: | --- | --- |
| TypeScript 检查 | `npm run lint` | `0` | 0 errors | 无新增异常 |
| 生产构建 | `npm run build` | `0` | `✓ built in 4.03s`（产出 `dist/index.html` 1.55 kB、`assets/index-CmVyELJQ.css` 154.90 kB、`assets/index-Bq5yNXp7.js` 4,971.47 kB） | Node 22 下完整通过 |
| FIX-03 专项 | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix03.test.ts` | `0` | `4/4 pass`, `0 fail` (1 suite) | 本轮新增 +4 测试全通过 |
| Batch4-D 全系列 | `node --import tsx --test src/game/stage_xii_batch4_d_*.test.ts` | `0` | `64/64 pass`, `0 fail` (9 suites) | 无回归，含新增 +4 测试 |
| V12 全系列 | `node --import tsx --test src/game/stage_xii_*.test.ts` | `0` | `300/300 pass`, `0 fail` (34 suites) | 原 296 + FIX-03 4 项全通过 |
| XI.17 跨卷专项 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | `0` | `111/111 pass`, `0 fail` (16 suites) | 与基线完全一致 |
| 存档安全回归 | `npm run test:save-safety` | `0` | `17/17 pass`, `0 fail` (2 suites) | 与基线完全一致 |
| 历史基线完整性 | `npm run test:historical-baselines` | `0` | `1/1 pass`, `0 fail`（45 份 Stage 18.3 CSV 只读完整未污染） | 与基线完全一致 |
| 全量测试 (`package.json` `test`) | `npm test` | `1` | `405 tests, 2 suites, 378 pass, 27 fail` | **与父提交 `c08f5fcb` 失败集合完全相同（`EXACT SET EQUAL: True`），零新增失败** |

> 说明：`package.json` 中的 `npm test` 脚本固定枚举了 Stage 18/engine 等 26 个主测试文件，未自动包含 `stage_xii_*.test.ts`；因此 V12 及 FIX-03 全部 300 项专项由上述显式命令独立覆盖验证。

---

## 11. 与父提交 `c08f5fcb` 全量测试逐项失败集合对比

在父提交 `c08f5fcb68d31f6d2a64450d583b4f09af84ccbb`（`/tmp/fix02_parent_npm_test.log`）与本分支 `test/xii-batch4-d-d-fix-03`（`/tmp/fix03_npm_test_final.log`）分别运行全量 `npm test`：
- **父提交基线**：`405 tests, 378 pass, 27 fail`
- **FIX-03 结果**：`405 tests, 378 pass, 27 fail`
- **逐项失败集合一致性比对**：`27/27` 完全重合（无新增失败，无隐藏/删减测试）：

| 编号 | 测试文件 | 测试名称 | 父提交结果 | FIX-03 结果 | 归属判断 |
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

## 12. Git Diff 统计

源码及测试变更统计（相对于父提交 `c08f5fcb68d31f6d2a64450d583b4f09af84ccbb`，不含本报告及新测试文件新增行）：

- **已修改跟踪文件（15 个）**：`+1050 / -610`
  - `src/App.tsx`: `+2 / -1`
  - `src/game/types.ts`: `+4 / -0`
  - `src/game/systems/inventorySystem.ts`: `+33 / -16`
  - `src/game/systems/engine.ts`: `+54 / -79`
  - `src/game/systems/offlineSystem.ts`: `+55 / -96`
  - `src/game/systems/volume12System.ts`: `+683 / -41`
  - `src/game/stage_xii_batch4_d_d_fix02.test.ts`: `+100 / -274`
  - `src/game/stage_xii_batch4_d_d_fix01.test.ts`: `+56 / -47`
  - `src/game/stage_xii_batch4_d_d.test.ts`: `+31 / -40`
  - `src/game/stage_xii_batch4_d_c.test.ts`: `+6 / -4`
  - `src/game/stage_xii_batch3_3a3_1.test.ts`: `+6 / -2`
  - `src/game/stage_xii_batch3_3a3_2.test.ts`: `+4 / -1`
  - `src/game/engine.test.ts`: `+12 / -7`
  - `src/game/stage18_3b1_v2_1.test.ts`: `+3 / -2`
  - `src/game/stage18_7_r4_current_realm_breakthrough.test.ts`: `+1 / -0`
- **新增文件（2 个）**：
  - `src/game/stage_xii_batch4_d_d_fix03.test.ts`（530 行）
  - `docs/reports/Stage-XII-BATCH4-D-D-FIX-03.md`（本报告）

---

## 13. 未解决问题与风险

1. **依赖锁文件历史工程风险**：本仓库未追踪 `package-lock.json`，在 Node 22 下执行 `npm install` 时因同行依赖版本约束仍需使用 `--legacy-peer-deps`（本轮按禁止事项未修改 `package.json` 亦未提交锁文件）。
2. **`npm test` 历史 27 项基线失败**：均源于既有 R28/R29 Stage 18 数值/战斗测试基线，与父提交 `c08f5fcb` 完全一致，本轮未触碰 Stage 18 历史数值规则，零新增失败。
3. **测试时钟顺延影响范围**：如第 6 节所披露，`offlineMeta.lastSettledAt` 统一拦截未显式提供 `windowStartAt` 的重放/同秒重复离线调用，任何未来测试若在同一个 `GameState` 上连续执行多段离线结算，均需按真实时间线递进 `options.now`。

---

## 14. 合规与分支保护声明

- 本阶段**未修改 `main` 分支**（`main` 与 `origin/main` 均为 `c795116671eca35e4986c8c38813f89dac7d8079`）。
- 本阶段**未合并任何分支**，**未创建任何 Pull Request**，**未启动 D-E UI 实施**。
- 本阶段**未修改任何历史报告或 45 份 Stage 18.3 CSV**，**未在生产导出面保留任何测试专用凭证铸造接口**。
- 所有改动仅提交至独立分支 `test/xii-batch4-d-d-fix-03` 并推送至 `origin/test/xii-batch4-d-d-fix-03`，等待 GPT 独立审计。
