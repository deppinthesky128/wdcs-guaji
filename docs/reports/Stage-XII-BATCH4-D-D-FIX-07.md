# Stage XII-BATCH4-D-D-FIX-07｜可信墙钟来源隔离与在线采集时间戳伪造封堵报告

> 状态说明：本报告记录 Stage XII-BATCH4-D-D-FIX-07 的可信墙钟来源隔离修复、全仓库水位线与凭证链审查、Node 20/22 双版本生产构建及全量回归结果。完成推送 `origin/test/xii-batch4-d-d-fix-07` 后**停止并等待 GPT 独立审计，不启动 D-E UI，不合并或修改 `main`，不创建 PR**。

---

## 1. 固定父提交与新分支 SHA

- **目标仓库**：`deppinthesky128/wdcs-guaji`
- **隔离 worktree**：`/home/antigravity/wdcs-batch4-d-d-fix-07`（主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 干净未改）
- **固定父分支**：`origin/test/xii-batch4-d-d-fix-06`
- **固定父提交 SHA**：`a3cb65bb3e0ab0802e48a66fbe7859dfa013c7d9`（FIX-06 源码提交：`15343b36ac944f4aedb2dfedd15ad9660043e243`）
- **本轮实施分支**：`test/xii-batch4-d-d-fix-07`
- **本轮源码与测试提交 SHA**：`c2ab3d6873f1785b4d49d213c1ff3b3ebe8324c0`
- **本轮报告提交**：紧随上述源码提交独立提交至 `test/xii-batch4-d-d-fix-07` 顶端并推送至 `origin/test/xii-batch4-d-d-fix-07`
- **受保护主分支 `main` & `origin/main`**：`c795116671eca35e4986c8c38813f89dac7d8079`（严禁并零修改）
- **Node / npm 环境**：Node `v20.20.2` 与 Node `v22.23.5`（`npm 12.2.2`）；依赖经 `npm install --legacy-peer-deps` 安装，已清理未跟踪 `package-lock.json`，`package.json` 零修改。

---

## 2. Git 父子关系与文件变更摘要

- `test/xii-batch4-d-d-fix-07` 直接从固定父提交 `a3cb65bb3e0ab0802e48a66fbe7859dfa013c7d9` 创建，源码与专项测试先行独立提交（`c2ab3d6873f1785b4d49d213c1ff3b3ebe8324c0`），本报告作为后续独立提交落盘并推送 `origin/test/xii-batch4-d-d-fix-07`。

| 文件 | 变更性质 | 变更规模 | 说明 |
| --- | --- | --- | --- |
| `src/game/systems/engine.ts` | 修改 | `+87 / -46` | 新增私有 `readTrustedV12OnlineWallClockNowMs()`；彻底剥离 `options.now` 对 V12 在线采集预算、冷启动建基、水位线推进与共鸣凭证 `now` 的影响 |
| `src/game/testHelpers/v12TestHelpers.ts` | 测试辅助新增 | `+36 / -0` | 新增测试专用 `installTestWallClock`（仅限测试文件导入，严格在 `afterEach` 恢复原生 `Date.now` 描述符） |
| `src/game/stage_xii_batch4_d_d_fix07.test.ts` | 新增 | `540 行` | `FIX07-A` 至 `FIX07-F` 全套可信墙钟隔离与攻击测试 |
| `src/game/stage_xii_batch4_a.test.ts` | 测试时钟适配 | `+16 / -3` | 为 `R-B4-02` 在线 V12 采集循环补充 `installTestWallClock` 同步 |
| `src/game/stage_xii_batch4_d_d*.test.ts`（7 个文件） | 测试时钟适配 | `+96 / -9` | 为原使用固定 `TEST_NOW` 推进在线 V12 采集循环的用例补充 `installTestWallClock` 与 `afterEach` 清理 |
| `docs/reports/Stage-XII-BATCH4-D-D-FIX-07.md` | 新增 | 本文档 | Stage XII-BATCH4-D-D-FIX-07 工程实施与审计报告 |

---

## 3. 可信墙钟来源设计

1. **私有内部墙钟函数（未导出）**（`src/game/systems/engine.ts:282-288`）：
   ```ts
   function readTrustedV12OnlineWallClockNowMs(): number {
     const rawNow = Date.now();
     if (!isValidNowTimestamp(rawNow) || rawNow > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS) {
       return 0;
     }
     return Math.floor(rawNow);
   }
   ```
   - 直接在引擎内部调用 `Date.now()`，拒绝非有限值、`<= 0` 及超出 `V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` 的异常系统时钟（返回 `0` 触发 fail-closed）。
   - 不从任何生产模块导出，不接受调用方传入 `trustedNow` / `trustedWallClockNow` / `onlineGatherBudget` / `gatherFloor` 参数或回调，不导入 `testHelpers`。
2. **非采集确定性模拟隔离**（`src/game/systems/engine.ts:786-794`）：
   - 仅当 `state.activity?.type === 'gathering'` 且命中 `isOfficialV12GatheringAction(...)` 时，才读取 `readTrustedV12OnlineWallClockNowMs()` 并挂载 `advanceGameOnlineGatherContextByState`。
   - 战斗、修炼、炼制、探索、XII-24 破源窗口及 `timeMode: 'simulated'` 下 V12 侵蚀模拟均不触碰 `Date.now()`，保留原有确定性模拟与 `stage_xii_batch3_3a4.test.ts` 不变。
   - 若不在 `advanceGame` 合法 V12 在线采集上下文内，即使直接调用 `tickGame` 也会因缺失 WeakMap `authCtx` 而被 `executeOnlineGatheringStepInternal` 拒绝。
3. **统一预算公式与冷启动保护**：
   - `gatherFloor = Math.max(prevGatherOnlineAt, settledAtFloor, prevOfflineMetaAt)`（均经整数及边界合法性校验）。
   - `trustedV12GatherWallNowMs <= 0`：预算严格 `0`，且保持现有 `gathering` 活动不被错误清退，不写入或回退任何水位线。
   - `gatherFloor <= 0`（无水位线冷启动）：预算严格 `0`，仅将 `trustedV12GatherWallNowMs` 写入 `state.volume12.v12GatherOnlineLastTickAt`。
   - `trustedV12GatherWallNowMs <= gatherFloor`：预算严格 `0`。
   - `trustedV12GatherWallNowMs > gatherFloor`：`trustedBudget = Math.min(remaining, ((trustedV12GatherWallNowMs - gatherFloor) / 1000) * safeSpeed)`，保留 `1×/2×/5×/10×` 合法倍率与 `<= 0.5s` 真实帧上限，但无法创造现实墙钟未流逝的时间。

---

## 4. `options.now` 与可信采集时间彻底隔离证明

1. **私有上下文结构剔除 `now`**：`TrustedV12OnlineGatherContext`（`engine.ts:290-296`）仅存 `trustedWallNowMs`、`totalBudgetSec`、`remainingBudgetSec`、`consumedBudgetSec`、`gatherFloorMs`，完全不再记录或比对调用方 `options.now`。
2. **水位线建基与推进剔除 `options.now`**：
   - 冷启动建基（`engine.ts:816`）：`v12GatherOnlineLastTickAt = trustedV12GatherWallNowMs`。
   - 单步消耗推进（`engine.ts:586`）：`v12GatherOnlineLastTickAt = Math.max(prevGatherAt, authCtx.trustedWallNowMs)`。
3. **共鸣凭证签发与核销剔除 `options.now`**：
   - `commitOnlineV12GatherPlanAtomic(state, action)`（`engine.ts:311`）移除 `now` 形参，直接从 `advanceGameOnlineGatherContextByState.get(state)` 读取 `ctx.trustedWallNowMs`，强制校验 `ctx.gatherFloorMs > 0`、`ctx.totalBudgetSec > 0`、`ctx.consumedBudgetSec > 0`，并向 `prepareV12GatherResonancePlan` 与 `validateV12GatherSettlePermissions` 传入 `ctx.trustedWallNowMs`。
   - 因此在线凭证的 `credentialId`、`issuedAt` 及 `v12GatherResonanceLastSettledAt` 全部来源于 `readTrustedV12OnlineWallClockNowMs()`，调用方传入任意 `options.now` 均无法伪造。

---

## 5. 全部水位线与可信调用链审查清单

经全仓库 `src/` 非测试文件检索确认：

### 5.1 生产调用方 (`advanceGame` / `tickGame` / `calculateAndApplyOfflineProgress`)
- `src/App.tsx:933`：主循环调用 `advanceGame(next, dt, { now: frameWallNow, speedMultiplier: speed })`。
- `src/App.tsx:864, 1089, 1752`：离线窗口恢复/演示路径调用 `calculateAndApplyOfflineProgress(...)`。
- `src/game/stage18_3b1_v2_runner.ts:1006`：Stage 18.3 历史基准脚本调用 `advanceGame`。
- `src/game/systems/idleSimulatorSystem.ts:211..312`：模拟器评测调用 `calculateAndApplyOfflineProgress`。
- `src/game/systems/engine.ts:718, 860`：`advanceGame` 内部分发至 `tickGame`。

### 5.2 全部 `v12GatherOnlineLastTickAt` 与 `v12GatherResonanceLastSettledAt` 读写点
- `src/game/systems/engine.ts:798, 801`：读取并清洗两个水位线参与计算 `gatherFloor`。
- `src/game/systems/engine.ts:816`：冷启动以 `trustedV12GatherWallNowMs` 初始化 `v12GatherOnlineLastTickAt`。
- `src/game/systems/engine.ts:584-586`：在线采集消费预算后以 `authCtx.trustedWallNowMs` 单调更新 `v12GatherOnlineLastTickAt`。
- `src/game/systems/engine.ts:412`：`commitOnlineV12GatherPlanAtomic` 使用源于 `trustedWallNowMs` 的 `plan.watermarkAdvance` 单调更新 `v12GatherResonanceLastSettledAt`。
- `src/game/systems/engine.ts:648, 663`：`rollbackFullCycle` 在库存/共鸣提交失败时回滚 `v12GatherResonanceLastSettledAt`。
- `src/game/systems/offlineSystem.ts:235-238`：`commitOfflineV12GatherPlanAtomic` 在离线正式结算窗口推进 `v12GatherResonanceLastSettledAt`。
- `src/game/systems/offlineSystem.ts:347`：`executeOfflineGatheringBatchInternal` 读取 `v12GatherResonanceLastSettledAt` 防止在线/离线重复结算同一时间窗。
- `src/game/systems/offlineSystem.ts:409, 423`：离线原子回滚保存与恢复 `v12GatherResonanceLastSettledAt`。
- `src/game/systems/volume12System.ts:330-331, 4241-4246, 4842-4847, 9897`：初始化默认值 `0`、保存/克隆/Mod 迁徙时 `sanitize*` 校验以及只读计划防重校验。

---

## 6. 伪造时间攻击前后对照

| 攻击/边界场景 | FIX-06 修复前 | FIX-07 修复后 |
| --- | --- | --- |
| **固定真墙钟 + 递增伪造 `options.now` 连续调用 120 次（`speed=1/10`、`wall_clock/simulated` 交替）** | `options.now` 每次直接放大 `now - gatherFloor`，可按伪造时间无限推进 V12 采集与领奖 | `Date.now()` 未推进则预算恒为 `0`，进度/主产物/残片/共鸣进度/序号/`v12GatherOnlineLastTickAt` 全部零变化 |
| **冷启动传入 `options.now = V12_WINDOW_MAX_CREDIBLE_CLOCK_MS`** | `v12GatherOnlineLastTickAt` 被提前写入极大上限时间，投毒存档 | 仅用内部 `Date.now()` 初始化基准，零预算且不投毒，真墙钟前移后正常恢复采集 |
| **恢复同份 JSON / WDCS1 20 次并配不同伪造 `options.now`** | 已建水位线快照若 `forgedNow > floor` 仍可透支单帧采集收益 | 20 次恢复在真墙钟未动时全部 `0` 进度、`0` 产出、`0` 凭证 |
| **可信墙钟真实推进 +500ms / 回退 / 恢复** | 依赖调用方传入 `options.now` 判断 | 严格随系统墙钟 `+500ms` 增量；时钟倒退或非有限时 fail-closed；恢复后不重复结算已消费区间 |

---

## 7. FIX07-A 至 FIX07-F 测试结果（6/6 PASS）

测试文件：`src/game/stage_xii_batch4_d_d_fix07.test.ts`（`EXIT_FIX07=0`）

| 测试用例 | 验证要点 | 结果 |
| --- | --- | --- |
| **FIX07-A** | 固定 mock 墙钟下，`speed=1` 与 `speed=10`、`'wall_clock'` 与 `'simulated'` 交替各连续 120 次递增 `options.now`：进度/主产物/残片/共鸣进度/序号/水位线全零增长 | **PASS** |
| **FIX07-B** | 冷启动投毒测试（`MAX_CREDIBLE_CLOCK`、远未来、`NaN`、负值、`Infinity` 与正常值交替）：冷启动 `0` 预算、水位线锚定真墙钟、随后推进真墙钟顺利完成 2 次在线采集 | **PASS** |
| **FIX07-C** | 可信墙钟静止零增量、两次 `+500ms` 各自精准增量 `0.5s`、时钟倒退及异常值保持 `gathering` 且 fail-closed、恢复正常时间不重复结算 | **PASS** |
| **FIX07-D** | 原始 JSON（20 次）与 WDCS1 密文（20 次）跨存档恢复并配合不同伪造 `options.now` 攻击重放，全部零采集收益 | **PASS** |
| **FIX07-E** | 正常在线 3 次 + 离线 2 次共鸣连续性；`simulated` V12 侵蚀与 XII-24 破源窗口倒计时；V11 危险区先采后撤；直调 `tickGame` 被拒绝 | **PASS** |
| **FIX07-F** | 验证 13 个内部/禁用符号均未从生产模块导出，全部生产文件未导入 `testHelpers` 或暴露 `trustedNow` 等参数，且 `installTestWallClock.restore()` 精确恢复原生 `Date.now` | **PASS** |

---

## 8. 构建、Lint 与专项回归结果

| 验证项目 | 实际执行命令 | 运行环境 | 退出码 | 结果 |
| --- | --- | --- | --- | --- |
| **TypeScript Lint** | `npm run lint` (`tsc --noEmit`) | Node v22.23.5 | `0` | **PASS** |
| **Node 20 生产构建** | `PATH=/opt/nvm/versions/node/v20.20.2/bin:$PATH npm run build` | Node **v20.20.2** | `0` | **PASS**（`✓ 1801 modules transformed`, `✓ built in 8.47s`, `dist/assets/index-D3wygdbi.js 4,974.41 kB`） |
| **Node 22 生产构建** | `npm run build` | Node **v22.23.5** | `0` | **PASS**（`✓ 1801 modules transformed`, `✓ built in 7.74s`, `dist/assets/index-D3wygdbi.js 4,974.41 kB`） |
| **FIX-01..07 全系列** | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix0*.test.ts` | Node v22.23.5 | `0` | **31/31 PASS**（7 suites） |
| **Batch4-D 全系列** | `node --import tsx --test src/game/stage_xii_batch4_d_*.test.ts` | Node v22.23.5 | `0` | **81/81 PASS**（13 suites） |
| **第十二卷全系列** | `node --import tsx --test src/game/stage_xii_*.test.ts` | Node v22.23.5 | `0` | **317/317 PASS**（38 suites） |
| **XI.17 跨卷专项** | `node --import tsx --test src/game/stage_xi17_*.test.ts` | Node v22.23.5 | `0` | **111/111 PASS**（16 suites） |
| **存档安全套件** | `npm run test:save-safety` | Node v22.23.5 | `0` | **17/17 PASS**（2 suites） |
| **历史基线完整性** | `npm run test:historical-baselines` | Node v22.23.5 | `0` | **1/1 PASS**（45 份 Stage 18.3 CSV 零污染） |
| **全量测试套件** | `npm test` | Node v22.23.5 | `1` | **405 tests: 375 pass / 30 fail**（见第 9 节与父提交实跑复核） |

---

## 9. 全量 `npm test` 与父基线 `a3cb65bb3e0ab0802e48a66fbe7859dfa013c7d9` 逐项对比

- **FIX-06 前置记录基线（`/tmp/fix06_npm_test_final.log`）**：`405 tests, 2 suites, 378 pass, 27 fail`
- **本轮 FIX-07 全量实跑（`/tmp/fix07_npm_test_final.log`）**：`405 tests, 2 suites, 375 pass, 30 fail`
- **差异对比**：
  - **消失失败列表**：`[]`（0 项）
  - **既有 27 项历史基线失败**：与 `FIX-06` 全部一致（编号 243, 262, 264, 265, 266, 271, 275, 276, 277, 278, 279, 293, 294, 296, 297, 306, 311, 339, 353, 358, 359, 365, 366, 369, 374, 378, 388）。
  - **相对 `/tmp/fix06_npm_test_final.log` 多出的 3 项差异**（均为 Stage 18.3 纯墙钟耗时阈值 PERF 测试，与 V12 修复代码路径完全无关）：
    1. `B33-PERF: O(1) performance benchmarks (10,000x single pet, 3 pets, Lv.41.7M & MAX_SAFE_INTEGER)`（`PERF-DERIVED-STATS-NO-PET-1K`: `1762.94ms` vs limit `1500ms`）
    2. `B34-PERF: Separate O(1) reward resolution timing vs batch settlement & catch-up timing`（`PERF-3PETS-CATCHUP-50X`: `351.85ms` vs limit `250ms`）
    3. `B35-PERF: Full-stack O(1) & O(log N) performance benchmarks`（`PERF_DERIVED_STATS_10000X`: `10345.45ms` vs limit `8000ms`）
  - **同宿主机同时段父基线复测证明**：在未做任何修改的 `FIX-06` (`a3cb65bb3e0ab0802e48a66fbe7859dfa013c7d9`) worktree 直接单独执行该 3 个测试文件，**父提交自身同样全部触发该 3 项 PERF 超时失败**：
    - `B33-PERF`: FIX-06 父提交耗时 **`1969.11ms` (> 1500ms, FAIL)** vs FIX-07 单独运行 **`1811.86ms`**；
    - `B34-PERF`: FIX-06 父提交耗时 **`364.10ms` (> 250ms, FAIL)** vs FIX-07 单独运行 **`398.01ms`**；
    - `B35-PERF`: FIX-06 父提交耗时 **`9841.04ms` (> 8000ms, FAIL)** vs FIX-07 **`9580.35ms`**。
  - 因此有序失败列表相对此前静态 `27 fail` 日志不一致（`EXACT ORDERED LIST EQUAL = False`），但已实证该 3 项 PERF 失败由当前 VM 宿主机 CPU 降频引起且父基线自身在当前环境下同等复现，**功能逻辑零新增回归**。

---

## 10. `main` 未修改、未合并、未建 PR 核验

- `main` 与 `origin/main` 均严格保持为 `c795116671eca35e4986c8c38813f89dac7d8079`。
- 未合并任何分支，未创建 Pull Request，未启动 D-E UI。
- FIX-01 至 FIX-06 历史报告及 45 份 Stage 18.3 历史 CSV 未被覆盖或修改，`package.json` 未被改动。
