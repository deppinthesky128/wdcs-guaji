# Stage XII-BATCH4-D-D-FIX-02｜采集副产完成凭证与数量边界加固实施报告

## 1. 任务定位与基线核验
- **任务性质**：Batch4-D-D-FIX-01 的定向安全修复（只修复采集副产结算凭证真实性、数量边界、幂等性与原子性；不启动 D-E UI，不重构其他系统，不修改或合并 `main`）。
- **Git 基线核验**：
  - 仓库：`deppinthesky128/wdcs-guaji`
  - 父分支：`test/xii-batch4-d-d-fix-01`
  - 父提交：`5d9e3613c1c2faa9f49bf7372e5107a02cc70ce1`
  - 新建分支：`test/xii-batch4-d-d-fix-02`（独立 worktree 隔离实施，主工作区未修改）
  - 保护基线：`main` = `c795116671eca35e4986c8c38813f89dac7d8079`（未修改、未合并、未创建 PR）

---

## 2. 调用链调查表（FIX-01 遗留入口与生产路径盘点）

| 调用位置 | 完成次数来源 | 是否真实完成 | 是否可伪造 | 是否可重复消费 | 是否持久化 | 处置结果 |
| --- | --- | --- | --- | --- | --- | --- |
| `src/game/systems/engine.ts` (`advanceGame`) | 固定 `1`（`progressSec >= effectiveDuration` 且主产出 `addItemToInventory` 成功） | 是 | 修复前直接传数字 `1`；修复后需在 `runWithV12OnlineGatherContext` 内签发在线凭证 | 否（单次触发 + WeakMap 消耗标记 + `v12GatherResonanceSettledIds`） | 是（`v12GatherResonanceProgress`、`v12GatherResonanceSettledIds`、`v12GatherResonanceNextSeq`） | 已接入 `runWithV12OnlineGatherContext` + `issueV12GatherCompletionCredential` |
| `src/game/systems/offlineSystem.ts` (`calculateAndApplyOfflineProgressInternal`) | `Math.min(MAX_V12_OFFLINE_GATHER_COMPLETIONS, Math.floor(effectiveGatherSec / effectiveDur))`（上限 24h / 0.6s = `144000`） | 是（主产出 `addItemToInventory` 成功且窗口受 `offlineMeta.lastSettledAt` 约束） | 修复前直接传 `completions`；修复后需在 `runWithV12OfflineSettlementContext` 内绑定 `offlineBatchId` 签发离线凭证 | 否（`batch:${offlineBatchId}` 持久化入 `v12GatherResonanceSettledIds` + `offlineMeta.lastSettledAt` 水位线） | 是 | 已接入 `offlineBatchId` + `issueV12GatherCompletionCredential` |
| `src/game/systems/volume12System.ts` (`settleV12GatherResonanceBonus`) | 修复前为公开入参 `completionsCount: number` | **否**（任意调用方可传 `500000` / `1e20`） | **是**（修复前可直接调用） | **是**（修复前无凭证/批次去重） | 仅保存 `0..4` 余数 | **已关闭旧纯数字直传入口**；强制要求可信 `V12GatherCompletionCredential` |
| `src/game/systems/inventorySystem.ts` (`addItemToInventory`) | 入参 `quantity` | 视调用方而定 | 修复前 `NaN <= 0` 为 `false`，且未拦截超出 `Number.MAX_SAFE_INTEGER` 叠加 | — | `state.inventory` | 已拦截非有限值、`<= 0` 及超出 `Number.MAX_SAFE_INTEGER` 溢出 |
| `GATHERING_ACTIONS` 注册表 / UI (`SkillsCraftingView.tsx`, `RightSidebar.tsx`) | 只读读取展示与校验 `checkV12GatheringAccess` | — | 无直接调用 `settleV12GatherResonanceBonus` 路径 | — | — | 已确认无绕过入口 |
| 既有测试 (`stage_xii_batch4_d_d.test.ts` DD-07、`stage_xii_batch4_d_d_fix01.test.ts` FIX01-D) | 原先直接传数字 `1` / `5` 测试计数器与权限 | 单元测试模拟 | 已迁移为通过 `issueV12GatherCompletionCredential` 签发可信凭证，并保留纯数字直传拒绝断言 | — | — | 已同步更新测试传参 |

---

## 3. 核心修复方案

### 3.1 不可伪造采集完成凭证 (`V12GatherCompletionCredential`)
- **类型与字段绑定（`src/game/types.ts`）**：
  - 定义只读凭证接口 `V12GatherCompletionCredential`，绑定：`credentialId`、`saveId`、`saveVersion`、`modId` (`'perfect_zhetian'`)、`modEnabled` (`true`)、`actionId`、`actionModId`、`mapId`、`outputItemId`、`source` (`'online' | 'offline'`)、`offlineBatchId`、`verifiedCompletions`、`issuedAt`、`consumed`。
- **运行时不可伪造注册表 + 上下文门禁（`src/game/systems/volume12System.ts`）**：
  - 使用模块私有 `WeakMap<V12GatherCompletionCredential, IssuedV12GatherCredentialRecord>`（`issuedV12GatherCredentials`）登记每次真实签发，并对返回凭证执行 `Object.freeze`。外部手工构造、克隆或篡改任意字段的对象均不在 `WeakMap` 中或字段校验不匹配，直接被拒绝。
  - **在线上下文隔离**：新增 `runWithV12OnlineGatherContext(state, fn)`（`WeakMap` 深度计数）。`source === 'online'` 仅允许在 `isV12OnlineGatherInProgress(state)` 内、且 `state.activity.type === 'gathering'`、`state.activity.actionId === action.id`、`verifiedCompletions === 1`、`offlineBatchId == null` 时签发。
  - **离线上下文隔离**：`source === 'offline'` 仅允许在 `offlineResonanceLockDepthByState.get(state) > 0`（`calculateAndApplyOfflineProgress` 包裹的 `runWithV12OfflineSettlementContext`）内、且 `offlineBatchId` 非空时签发。
- **关闭旧纯数字直传入口**：
  - `settleV12GatherResonanceBonus(state, action, credential, now?)` 第 3 参数严格要求合法 `V12GatherCompletionCredential`；传入数字（如 `1`、`5`、`500000`）、`null`、`undefined`、字符串或伪造对象一律安全拒绝并返回 `noop`（零状态变更）。

### 3.2 严格数量边界与安全整数防溢出
- 定义离线单次最大完成次数上限 `MAX_V12_OFFLINE_GATHER_COMPLETIONS = Math.floor(86400 / 0.6)`（即 `144000`）。
- 签发期与核销期双重校验：
  - `Number.isSafeInteger(verifiedCompletions)` 且 `1 <= verifiedCompletions <= MAX_V12_OFFLINE_GATHER_COMPLETIONS`；在线强制 `verifiedCompletions === 1`。
  - 拒绝 `0`、负数、小数、`NaN`、`Infinity`、`1e20`、`Number.MAX_SAFE_INTEGER` 及任何超上限整数。
  - 校验 `totalTicks = prevProgress + verifiedCompletions` 与 `bonusCount = Math.floor(totalTicks / 5)` 为安全整数，且 `beforeQty + bonusCount <= Number.MAX_SAFE_INTEGER`（防 JS float64 精度丢失与库存溢出）。
- `inventorySystem.ts` 的 `addItemToInventory` 增加 `!Number.isFinite(quantity) || quantity <= 0` 与堆叠上限 `existing.quantity + quantity > Number.MAX_SAFE_INTEGER` 拦截。

### 3.3 幂等消费、持久化防重放与原子回滚
- **持久化防重放字段（`Volume12State`）**：
  - `v12GatherResonanceSettledIds?: string[]`（有界保留最近 200 条 `credentialId` 与 `batch:${offlineBatchId}`，经 `sanitizeV12GatherResonanceSettledIds` 清洗，在 `createInitialVolume12State`、`cloneVolume12State`、`normalizeVolume12State` 中同步维护）。
  - `v12GatherResonanceNextSeq?: number`（单调递增安全整数序列号，确保跨保存/读档 `credentialId` 永不冲突）。
- **原子执行顺序**：
  1. 校验凭证（`WeakMap`、未消耗、全字段一致性、`saveId`/`saveVersion`、`action`、未在 `v12GatherResonanceSettledIds` 中重放）及全部 FIX-01 权限（`V12_OFFICIAL_GATHERING_ACTION_MAP`、Mod 启用、R29、`enteredAt`、`checkGlobalSaveWriteAccess`、`checkV12GatheringAccess`、`checkV12OperationAuthority`、`unlockedMaps`、`insc_exp_abyss_miner`）。
  2. 计算 `bonusItemId`、`bonusCount`、`nextProgress` 并校验安全整数边界。
  3. 预先保存 `inventory`、`codex.items`、`v12GatherResonanceProgress`、`v12GatherResonanceSettledIds`、`v12GatherResonanceNextSeq` 快照。
  4. 执行 `addItemToInventory` 并校验 `afterQty === beforeQty + bonusCount`；若失败或抛异常，立即完整回滚快照并保持 `record.consumed = false`。
  5. 更新 `v12GatherResonanceProgress = nextProgress`，标记 `record.consumed = true` 并写入 `v12GatherResonanceSettledIds`。

---

## 4. 变更文件清单
- `src/game/types.ts`：新增 `V12GatherCompletionSource`、`V12GatherCompletionCredential`、`Volume12State.v12GatherResonanceSettledIds`、`Volume12State.v12GatherResonanceNextSeq`。
- `src/game/systems/volume12System.ts`：新增 `MAX_V12_OFFLINE_GATHER_COMPLETIONS`、`MAX_V12_GATHER_SETTLED_IDS`、清洗/克隆/归一化逻辑、`runWithV12OnlineGatherContext`、`issueV12GatherCompletionCredential`、加固 `settleV12GatherResonanceBonus`。
- `src/game/systems/engine.ts`：在线采集主产出入库成功后，在 `runWithV12OnlineGatherContext` 内签发并核销在线凭证。
- `src/game/systems/offlineSystem.ts`：离线采集主产出入库成功后，绑定 `offlineBatchId` 签发并核销离线凭证（上限 `MAX_V12_OFFLINE_GATHER_COMPLETIONS`）。
- `src/game/systems/inventorySystem.ts`：`addItemToInventory` 加固非有限值与 `Number.MAX_SAFE_INTEGER` 溢出拦截。
- `src/game/stage_xii_batch4_d_d.test.ts`（DD-07）与 `src/game/stage_xii_batch4_d_d_fix01.test.ts`（FIX01-D）：更新直接调用 `settleV12GatherResonanceBonus` 的传参为可信凭证，并保留纯数字直传拒绝校验。
- `src/game/stage_xii_batch4_d_d_fix02.test.ts`：新增 FIX-02 专项安全测试（`FIX02-A` 至 `FIX02-E`）。

---

## 5. 验证与回归结果

| 验证项 | 命令 | 结果 | 说明 |
| --- | --- | --- | --- |
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **通过** (0 errors) | 全量源码与测试类型通过 |
| Vite 构建 (`npm run build`) | `npm run build` | 环境受限退出 1 | 当前沙盒 Node 为 `v18.20.4`，`rolldown` 依赖 Node 20+ 的 `node:util` `styleText`；与代码改动无关 |
| FIX-02 安全测试 | `npx tsx --test src/game/stage_xii_batch4_d_d_fix02.test.ts` | **5/5 通过** | 覆盖凭证伪造/篡改/跨档、数量边界/防溢出、幂等/防重放/导出导入、失败回滚、FIX-01 全权限 |
| Batch4 全套测试 | `node --import tsx --test src/game/stage_xii_batch4_*.test.ts` | **96/96 通过** (13 suites) | D-A/D-B/D-C/D-D/FIX-01/FIX-02/Batch4-A/B/C 全部通过 |
| V12 十二卷全套 | `node --import tsx --test src/game/stage_xii_*.test.ts` | **296/296 通过** (33 suites) | 含 R3/R3-R1 只读存档与全部 V12 回归 |
| XI.17 第十一卷全套 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | **111/111 通过** (16 suites) | 无回归 |
| 存档安全与历史基线 | `npm run test:save-safety && npm run test:historical-baselines` | **17/17 + 1/1 通过** | 6 槽存档、WDCS1、45 份历史 CSV 完整无损 |
| `npm test`（对比父提交 `5d9e361`） | `npm test` | **377 通过 / 28 失败**（与父提交 `5d9e361` 逐项完全一致，0 新增失败） | 28 项历史 Stage 18.x 失败编号：`243, 262, 264, 265, 266, 271, 275, 276, 277, 278, 279, 293, 294, 296, 297, 306, 311, 339, 353, 358, 359, 365, 366, 369, 373, 374, 378, 388` |

---

## 6. 结论
已完成 Stage XII-BATCH4-D-D-FIX-02 采集副产完成凭证与数量边界加固，所有新增安全测试、Batch4、V12、XI.17、存档安全与历史基线均通过，且相对父提交 `5d9e3613c1c2faa9f49bf7372e5107a02cc70ce1` 实现 `npm test` 零新增失败。待独立审计确认。
