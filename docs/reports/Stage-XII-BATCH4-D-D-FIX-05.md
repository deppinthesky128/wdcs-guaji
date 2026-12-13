# Stage XII-BATCH4-D-D-FIX-05｜模拟时间模式与在线采集权限隔离报告

> 状态说明：本报告记录 Stage XII-BATCH4-D-D-FIX-05 的源码安全修复、全仓库 `timeMode` 审查、Node 20/22 双环境生产构建及全量回归结果。完成推送 `origin/test/xii-batch4-d-d-fix-05` 后**停止并等待 GPT 独立审计，不启动 D-E UI，不合并或修改 `main`，不创建 PR**。

---

## 1. 基线与 Git 信息

- **目标仓库**：`deppinthesky128/wdcs-guaji`
- **隔离 worktree**：`/home/antigravity/wdcs-batch4-d-d-fix-05`（主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 干净未改）
- **起始父分支**：`origin/test/xii-batch4-d-d-fix-04`
- **固定父提交 SHA**：`3b827019b70c1c9ca7c9fc22dda0031cc1277038`
- **本轮实施分支**：`test/xii-batch4-d-d-fix-05`
- **源码与专项测试提交 SHA**：`a1b6fea894fcf609433372e5a4632b2ce7cea243`（本报告作为后续文档提交落盘于同一分支顶端 `HEAD`）
- **受保护主分支 `main` SHA**：`c795116671eca35e4986c8c38813f89dac7d8079`（本地与 `origin/main` 均严格保持不变）
- **运行环境与依赖**：Node `v20.20.2` 与 Node `v22.23.5`（`npm 12.2.2`）；依赖经 `npm install --legacy-peer-deps` 安装，已清理未跟踪 `package-lock.json`，未修改 `package.json`。

---

## 2. 修改文件与变更摘要

| 文件 | 变更性质 | 变更规模 | 说明 |
| --- | --- | --- | --- |
| `src/game/systems/engine.ts` | 修改 | `+69 / -69` | 将 V12 官方在线采集从 `options.timeMode` 与公开帧预算字段彻底隔离，建立独立可信时间预算与同帧消耗上下文 |
| `src/game/stage_xii_batch4_d_d_fix05.test.ts` | 新增 | `478 行` | 覆写复现 FIX-04 模拟时间攻击序列及全部边界/兼容性/安全边界测试（FIX05-A/B/C/D） |
| `docs/reports/Stage-XII-BATCH4-D-D-FIX-05.md` | 新增 | 本文档 | Stage XII-BATCH4-D-D-FIX-05 工程实施与验证报告 |

---

## 3. FIX-04 漏洞攻击调用序列及修复前后差异（FIX05-P1-01）

### 3.1 原始漏洞攻击调用序列

在 FIX-04 (`3b827019b70c1c9ca7c9fc22dda0031cc1277038`) 中，任意调用方可以按如下序列无限推进 V12 官方在线采集并获取主产物与共鸣副产：

1. 玩家进入 V12，装备共鸣印刻并启动任意 `VOLUME12_GATHERING_ACTIONS` 采集动作。
2. 调用方在固定时间戳 `now = T0` 下反复执行：
   ```ts
   advanceGame(state, 0.5, {
     now: T0,
     speedMultiplier: 10,
     timeMode: 'simulated',
   });
   ```
3. FIX-04 下的漏洞成因：
   - `advanceGame` 仅在 `options.timeMode !== 'simulated'` 时计算 `remainingV12GatherBudgetSec`，传入 `'simulated'` 时保留完整 `remaining = 0.5 * 10 = 5.0s`。
   - `tickGame` 公开入参保留 `_v12GatherFrameBudgetSec`，允许内部或伪造调用结构传递帧预算。
   - `executeOnlineGatheringStepInternal` 仅在 `options.timeMode !== 'simulated'` 时校验 `frameBudgetSec` 与 `v12GatherOnlineLastTickAt`，导致 `'simulated'` 每次同 `now` 调用均可推进最多 `5.0s` 并成功完成 V12 官方采集、写入主产物并触发 `commitOnlineV12GatherPlanAtomic` 结算副产奖励。

### 3.2 修复前后安全边界对比

| 维度 | FIX-04 修复前 | FIX-05 修复后 |
| --- | --- | --- |
| **V12 在线采集时间预算来源** | 当 `timeMode === 'simulated'` 时直接信任调用方 `dt * speedMultiplier` | `advanceGame` 内无条件计算 `trustedV12GatherBudgetSec`，**完全忽略 `options.timeMode`** |
| **预算消耗追踪与 WeakMap 上下文** | `TrustedV12OnlineGatherContext` 携带 `timeMode`；不记录帧预算消耗 | `TrustedV12OnlineGatherContext` 仅包含 `{ now, totalBudgetSec, remainingBudgetSec, consumedBudgetSec, gatherFloorMs }`（只读 `now`/`totalBudgetSec`/`gatherFloorMs`） |
| **公开 `tickGame` 入口** | 入参包含 `_v12GatherFrameBudgetSec`；支持通过 `timeMode: 'simulated'` 跳过水位线 | 完全移除 `_v12GatherFrameBudgetSec`；`executeOnlineGatheringStepInternal` 移除 `timeMode` / `frameBudgetSec` 参数；直接调用 `tickGame` 缺失 `advanceGame` WeakMap 上下文一律拒绝 V12 官方采集 |
| **原语绑定与原子提交** | `commitOnlineV12GatherPlanAtomic` 仅校验 `ctx && ctx.now === now` | 追加强校验 `ctx.totalBudgetSec > 0 && ctx.consumedBudgetSec > 0`，要求必须在当帧真实扣减了可信 wall-clock 预算后才可生成与消耗在线凭证 |
| **非有限数值防御** | `rawDt` / `speedMultiplier` 依赖 `Math.min`/`Math.max` | `safeRawDt` 与 `speedMultiplier` 显式校验 `Number.isFinite(...)`，对 `NaN` / `Infinity` fail-closed 归零或默认 |

---

## 4. `timeMode` 全仓库调用方审查表

经 `rg -n "timeMode" src/` 与 `rg -n "advanceGame\(|tickGame\(" src/` 全仓库扫描，所有涉及或省略 `timeMode` 的真实路径汇总如下：

| 文件与位置 | 角色 / 用途 | FIX-05 处理与兼容性 |
| --- | --- | --- |
| `src/App.tsx:933` | React 主帧循环调用 `advanceGame(next, dt, { now: frameWallNow, speedMultiplier: speed })`（省略 `timeMode`，默认按 `wall_clock`） | 原有真实墙钟推进与挂机表现完全保持不变 |
| `src/game/systems/engine.ts:713, 740, 756, 802` | `advanceGame` 公开参数与 V12 侵蚀预算分支；向 `tickGame` 透传 `options.timeMode` | V12 侵蚀模拟保留原有 `timeMode === 'simulated'` 行为；V12 官方在线采集预算 (`trustedV12GatherBudgetSec`) 强制脱钩，仅认墙钟与水位线 |
| `src/game/systems/engine.ts:850, 877, 890` | `tickGame` 公开参数与 `v12CorruptionLastSettledAt` 校验分支 | V12 侵蚀等其他模拟系统继续尊重 `timeMode`；`executeOnlineGatheringStepInternal` 不再接收 `timeMode` |
| `src/game/systems/volume12System.ts:6164, 6245` | `settleV12CorruptionExposure` 在 `!options.isOffline && options.timeMode === 'simulated'` 时单调递进 `v12CorruptionLastSettledAt` | 原样保留，未触动 |
| `src/game/stage_xii_batch3_3a4.test.ts:1446` | 20×0.5s `timeMode: 'simulated'` V12 在线侵蚀模拟累积测试 | 完全兼容，在 V12 全套测试 (`307/307`) 中正常通过 |
| `src/game/stage_xii_batch4_b.test.ts:393, 415, 950` | XII-24 祭坛破源窗口倒计时与战斗 `timeMode: 'simulated'` 推进及一致性测试 | 完全兼容，在 V12 全套测试 (`307/307`) 中正常通过 |
| `src/game/stage18_3b1_v2_runner.ts:1006` | Stage 18.3 V2 跑批步进 `advanceGame`（未传入 `timeMode`） | 无影响 |
| `src/game/stage_xii_batch4_d_d_fix05.test.ts` | FIX-05 专项安全与回归测试（显式构造 `'simulated'` / `'wall_clock'` 攻击与兼容性场景） | 4/4 通过 |

---

## 5. 可信时间预算与水位线设计

1. **三类时间域清晰分离**：
   - **游戏模拟时间**：服务于战斗计时、技能冷却、探索、XII-24 破源窗口与受控 V12 侵蚀模拟，受 `advanceGame` 单帧 `0.5s`、`speedMultiplier <= 10` 与 `<= 0.2s` 子步切分约束。
   - **V12 在线采集可信时间预算 (`trustedV12GatherBudgetSec`)**：每次进入 `advanceGame` 时独立计算，完全不受 `options.timeMode` 影响：
     - 取持久化的权威水位线最大值：`gatherFloor = Math.max(v12GatherOnlineLastTickAt, v12GatherResonanceLastSettledAt, offlineMeta.lastSettledAt)`（均经过安全区间校验，过滤 `<= 0` / 非有限 / `> V12_WINDOW_MAX_CREDIBLE_CLOCK_MS`）。
     - 若 `gatherFloor > 0` 且 `options.now <= gatherFloor`：预算严格为 `0`（同时间戳重复调用、时间回退均 fail-closed）。
     - 若 `gatherFloor > 0` 且 `options.now > gatherFloor`：`trustedV12GatherBudgetSec = Math.min(remaining, ((options.now - gatherFloor) / 1000) * safeSpeed)`。
     - 若仅在有效消耗后（`effectiveDt > 0`），按子步实时扣减 `authCtx.remainingBudgetSec` 并累加 `authCtx.consumedBudgetSec`，同时单调更新 `state.volume12.v12GatherOnlineLastTickAt`。
   - **离线结算时间窗口 (`resolveUnifiedOfflineWindow`)**：保持 `offlineSystem.ts` 内 `calculateAndApplyOfflineProgress` 唯一正式离线入口及原子快照回滚不变。
2. **冷启动首帧处理**：当存档从未记录任何 V12 采集/共鸣/离线水位线（`gatherFloor === 0`）时，允许按首帧 `clampedRealDt * safeSpeed`（最大 `5.0s`）推进，同时**立即写入 `v12GatherOnlineLastTickAt = Math.floor(now)`**；此后同一 `now` 或更早 `now` 的任何后续调用（即使切换为 `simulated` 或克隆 `state` 对象）预算均为 `0`。

---

## 6. 专项测试覆盖矩阵与执行结果

测试文件：`src/game/stage_xii_batch4_d_d_fix05.test.ts`（`4/4 PASS`）

| 测试分组 | 覆盖场景 | 结果 |
| --- | --- | --- |
| **FIX05-A** | 1. 已有水位线 `T0` 下同时间戳连续 25 次调用 `timeMode='simulated', dt=0.5, speedMultiplier=10`：0 次完成、0 主产物、0 副产、水位线不变。<br>2. 冷启动首帧分别以 `'wall_clock'` / `'simulated'` 在同时间戳连续轰炸：均仅落盘首帧水位线，后续 20 次推进均 0 完成。<br>3. `dt=2.0` 单步完成窗口内，`progressSec` 仍严格封顶在单次预算上。 | PASS |
| **FIX05-B** | 未来时钟 (`> V12_WINDOW_MAX_CREDIBLE_CLOCK_MS`)、时间回退、同毫秒重复调用、20 轮 `'wall_clock'` / `'simulated'` 来回切换、`1000s` 超大 `dt` 截断、`speedMultiplier=99` 上限、`NaN` / 负 `dt` / 非有限 `speedMultiplier`、浅/深克隆切换对象、本地 `trySaveGameToSlot` + `loadSaveSlot`、WDCS1 密文 `exportEncryptedSave` + `importEncryptedSave` 恢复后同 `now` 重放。 | PASS |
| **FIX05-C** | 1. `wall_clock` 在线采集完成 3 次后（`v12GatherResonanceProgress === 3`），接入真实 `calculateAndApplyOfflineProgress` 再结算 2 次离线完成，共鸣余数连续推进至触发并清零（`v12GatherResonanceProgress === 0`），无溢出残留或意外副产泄漏。<br>2. `timeMode: 'simulated'` 下 V12 侵蚀模拟积累与 XII-24 破源窗口 `0.5s` 精确倒计时均正常运行。<br>3. V11 危险区离线采集触及危急撤退时，先收获撤退前合法主产物再退为 `idle`，未发生回退。 | PASS |
| **FIX05-D** | 校验 9 项内部高权限符号均未导出于 `volume12System` / `engine` / `offlineSystem`；源码扫描确认 `engine.ts` 无 `_v12GatherFrameBudgetSec`；直调 `tickGame` 传入 `timeMode='simulated'` + 伪造 `_v12GatherFrameBudgetSec` 无法推进 V12 官方采集；手工篡改 `prepareV12GatherResonancePlan` 返回值传入 `settleV12GatherResonanceBonus` 被 WeakMap 注册表拒绝。 | PASS |

---

## 7. 构建、Lint 与专项回归执行记录

| 验证项目 | 实际执行命令 | 运行环境 | 退出码 | 结果 |
| --- | --- | --- | --- | --- |
| **TypeScript Lint** | `npm run lint` (`tsc --noEmit`) | Node v22.23.5 | `0` | **PASS** |
| **Node 20 生产构建** | `PATH=/opt/nvm/versions/node/v20.20.2/bin:$PATH npm run build` | Node **v20.20.2** | `0` | **PASS**（`✓ 1801 modules transformed`, `✓ built in 5.25s`, `dist/assets/index-C8YLpsfh.js 4,973.87 kB`） |
| **Node 22 生产构建** | `npm run build` | Node **v22.23.5** | `0` | **PASS**（`✓ 1801 modules transformed`, `✓ built in 4.35s`, `dist/assets/index-C8YLpsfh.js 4,973.87 kB`） |
| **FIX-05 专项** | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix05.test.ts` | Node v22.23.5 | `0` | **4/4 PASS**（1 suite） |
| **FIX-01..05 全系列** | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix0*.test.ts` | Node v22.23.5 | `0` | **21/21 PASS**（5 suites） |
| **Batch4-D 全系列** | `node --import tsx --test src/game/stage_xii_batch4_d_*.test.ts` | Node v22.23.5 | `0` | **71/71 PASS**（11 suites） |
| **V12 全系列** | `node --import tsx --test src/game/stage_xii_*.test.ts` | Node v22.23.5 | `0` | **307/307 PASS**（36 suites） |
| **XI.17 跨卷专项** | `node --import tsx --test src/game/stage_xi17_*.test.ts` | Node v22.23.5 | `0` | **111/111 PASS**（16 suites） |
| **存档安全套件** | `npm run test:save-safety` | Node v22.23.5 | `0` | **17/17 PASS**（2 suites） |
| **历史基线完整性** | `npm run test:historical-baselines` | Node v22.23.5 | `0` | **1/1 PASS**（45 份 Stage 18.3 CSV 零污染） |
| **全量测试套件** | `npm test` | Node v22.23.5 | `1` | **405 tests: 378 pass / 27 fail**（与父基线严格一致，见第 8 节） |

---

## 8. 全量 `npm test` 与父基线逐项失败集合对照

对比父提交 `3b827019b70c1c9ca7c9fc22dda0031cc1277038`（`FIX-04`）实跑日志与本轮 `FIX-05` 实跑日志：

- **父基线 `3b82701` (`FIX-04`)**：`405 tests, 2 suites, 378 pass, 27 fail, 0 skipped`
- **本轮 `FIX-05`**：`405 tests, 2 suites, 378 pass, 27 fail, 0 skipped`
- **失败集合对比结论**：
  - **新增失败数**：`0` (`[]`)
  - **消失失败数**：`0` (`[]`)
  - **有序列表完全一致 (`EXACT ORDERED LIST EQUAL`)**：`True`

仍然存在的 27 项既有历史基线失败清单（全部与 FIX-04 父提交逐项完全一致）：

1. `not ok 243` - `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
2. `not ok 262` - `Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched`
3. `not ok 264` - `Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility`
4. `not ok 265` - `Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording`
5. `not ok 266` - `Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit`
6. `not ok 271` - `Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity`
7. `not ok 275` - `Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B`
8. `not ok 276` - `Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak`
9. `not ok 277` - `Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal`
10. `not ok 278` - `Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility`
11. `not ok 279` - `Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom`
12. `not ok 293` - `Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately`
13. `not ok 294` - `Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries`
14. `not ok 296` - `Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately`
15. `not ok 297` - `Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly`
16. `not ok 306` - `V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall`
17. `not ok 311` - `R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation`
18. `not ok 339` - `B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity`
19. `not ok 353` - `B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants`
20. `not ok 358` - `B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)`
21. `not ok 359` - `B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses`
22. `not ok 365` - `B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries`
23. `not ok 366` - `B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)`
24. `not ok 369` - `B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)`
25. `not ok 374` - `B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles`
26. `not ok 378` - `B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11`
27. `not ok 388` - `R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability`

---

## 9. `main` 未变更、无 PR、未启动 D-E 核验

- `main` 与 `origin/main` 均为 `c795116671eca35e4986c8c38813f89dac7d8079`（未提交、未合并、未推送）。
- 未创建任何 Pull Request。
- 未启动或修改 D-E UI，未改动 R29/装备/印刻/抗蚀/道痕/配方/世界数据或历史 CSV/报告。
- 主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 工作区干净。

---

## 10. 最终自检结论

- **建议裁定**：**READY FOR INDEPENDENT AUDIT (FIX-05 Self-Check PASS)**
  - 原始 `timeMode: 'simulated'` 攻击序列无法增加任何 V12 官方在线采集进度。
  - `'wall_clock'` / `'simulated'` 模式来回切换、时间戳回退/未来/同毫秒、克隆状态及存档恢复重放均被严格拦截。
  - 其余依赖 `timeMode: 'simulated'` 的合法模拟系统（V12 侵蚀模拟、XII-24 破源窗口倒计时）及 `offlineSystem.ts` 正式离线结算保持正常。
  - Node 20 (`v20.20.2`) 与 Node 22 (`v22.23.5`) 生产构建、`tsc --noEmit`、FIX-01..05 (21/21)、Batch4-D (71/71)、V12 (307/307)、XI.17 (111/111)、save-safety (17/17)、historical-baselines (1/1) 全部通过，全量测试相对父基线零新增失败。
