# Stage XII-BATCH4-D-D-FIX-06｜冷启动采集预算与旧存档重放封堵报告

> 状态说明：本报告记录 Stage XII-BATCH4-D-D-FIX-06 的冷启动 P1 安全修复、旧存档重复恢复攻击回归验证、Node 20/22 双环境生产构建及全量基线对比。推送 `origin/test/xii-batch4-d-d-fix-06` 后**停止并等待 GPT 独立审计，不启动 D-E UI，不合并或修改 `main`，不创建 PR**。

---

## 1. 基线与 Git 信息

- **目标仓库**：`deppinthesky128/wdcs-guaji`
- **隔离 worktree**：`/home/antigravity/wdcs-batch4-d-d-fix-06`（主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 干净未改）
- **起始父分支**：`origin/test/xii-batch4-d-d-fix-05`
- **固定父提交 SHA**：`a117c632d88acace6a5de2bfca51ab015e6169c8`（源码基线：`a1b6fea894fcf609433372e5a4632b2ce7cea243`）
- **本轮实施分支**：`test/xii-batch4-d-d-fix-06`
- **源码与专项测试提交 SHA**：`15343b36ac944f4aedb2dfedd15ad9660043e243`
- **报告文档提交**：紧随上述源码提交落盘为同一分支最新 `HEAD`
- **受保护主分支 `main` & `origin/main` SHA**：`c795116671eca35e4986c8c38813f89dac7d8079`（严禁并零修改）
- **运行环境与依赖**：Node `v20.20.2` 与 Node `v22.23.5`（`npm 12.2.2`）；依赖经 `npm install --legacy-peer-deps` 安装，已清理未跟踪 `package-lock.json`，未改动 `package.json`。

---

## 2. 修改文件清单与变更规模

| 文件 | 变更性质 | 变更规模 | 说明 |
| --- | --- | --- | --- |
| `src/game/systems/engine.ts` | 修改 | `+16 / -10` | 在 `advanceGame` 中将冷启动默认预算改为严格 `0` 并仅初始化 `v12GatherOnlineLastTickAt`；在 `commitOnlineV12GatherPlanAtomic` 追加 `gatherFloorMs > 0` 防线 |
| `src/game/stage_xii_batch4_d_d_fix06.test.ts` | 新增 | `433 行` | 冷启动零预算、原始 JSON/WDCS1 20 次恢复攻击重放及 FIX06-A/B/C/D 验证套件 |
| `src/game/stage_xii_batch4_d_d_fix04.test.ts` | 最小基线适配 | `+7 / -2` | 为 `FIX04-A` 单帧 `0.5s` 截断测试补充冷启动首帧建基（原依赖 FIX-05 前冷启动赠送首帧时间） |
| `src/game/stage_xii_batch4_d_d_fix05.test.ts` | 最小基线适配 | `+10 / -0` | 为 `FIX05-A` 已建基态测试补充 `TEST_NOW + 3_400` 前置建基步，保持原断言语义不变 |
| `docs/reports/Stage-XII-BATCH4-D-D-FIX-06.md` | 新增 | 本文档 | Stage XII-BATCH4-D-D-FIX-06 工程实施与验证报告 |

---

## 3. 冷启动漏洞成因与攻击序列

### 3.1 漏洞成因

在 FIX-05 (`a1b6fea894fcf609433372e5a4632b2ce7cea243`) 的 `advanceGame` 中：

```ts
let trustedV12GatherBudgetSec = remaining;

if (gatherFloor > 0) {
  // 根据可信水位线计算预算
}
```

当三个权威水位线（`v12GatherOnlineLastTickAt`、`v12GatherResonanceLastSettledAt`、`offlineMeta.lastSettledAt`）均不存在或为无效/非法值时，`gatherFloor === 0` 分支未进入限流判断，导致 `trustedV12GatherBudgetSec` 直接保留了 `remaining = clampedRealDt * safeSpeed`（最高 `0.5s × 10 = 5.0s`）。

### 3.2 原始存档重复恢复攻击序列

1. 构造或持有一份“已开启 V12 官方采集活动，但三个水位线均缺失/为 0/无效”的明文 JSON 快照或 WDCS1 加密存档。
2. 每次重复恢复该同一原始快照或密文后，立即调用一次：
   ```ts
   advanceGame(restoredState, 0.5, {
     now,
     speedMultiplier: 10,
     timeMode: 'simulated',
   });
   ```
3. FIX-05 行为下，由于每次新恢复对象均命中 `gatherFloor === 0`，每次恢复均可白得最多 `5.0s` 首次在线采集预算，实现跨恢复反复刷取 V12 主产物与共鸣副产。

---

## 4. 修复前后预算行为对照

| 场景 / 条件 | FIX-05 修复前 | FIX-06 修复后 |
| --- | --- | --- |
| **冷启动无有效水位线 (`gatherFloor <= 0`)** | `trustedV12GatherBudgetSec = remaining`（最多可获 `5.0s` 预算并推进/完成 V12 官方采集与凭证提交） | `trustedV12GatherBudgetSec = 0`；仅使用已校验 `options.now` 持久化 `v12GatherOnlineLastTickAt = Math.floor(options.now)`，本次推进进度/完成数/共鸣凭证提交全部为 `0` |
| **同一无水位线 JSON / WDCS1 重复恢复 20 次** | 每次恢复均可再次获得首次预算（最多 `20 × 5s = 100s`） | 20 次恢复各自首帧均仅初始化基准，20 次合计进度增长 `0`、主产物 `0`、共鸣序号 `0` |
| **合法水位线已存在且 `now <= gatherFloor`** | 预算为 `0` | 预算为 `0`（不回退水位线） |
| **合法水位线已存在且 `now > gatherFloor`** | `min(remaining, ((now - gatherFloor) / 1000) * safeSpeed)` | 保持不变，`offlineMeta.lastSettledAt` 同样做 `Math.floor` 整数归一化 |
| **凭证原子提交双防线 (`commitOnlineV12GatherPlanAtomic`)** | 检查 `ctx.now === now`、`totalBudgetSec > 0`、`consumedBudgetSec > 0` | 额外强制要求 `Number.isFinite(ctx.gatherFloorMs) && ctx.gatherFloorMs > 0`，杜绝冷启动阶段产生任何在线共鸣凭证 |
| **非有限参数 / 未来时钟 / 异常水位线** | `now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` 与非有限 `rawDt`/`speedMultiplier` fail-closed | 保持不变；非法/越界水位线经 sanitizer 归零后按冷启动零预算处理且重写合法基准，不赠送时间 |

---

## 5. 新增测试覆盖矩阵

测试文件：`src/game/stage_xii_batch4_d_d_fix06.test.ts`（`4/4 PASS`）

| 测试分组 | 覆盖验证点与断言指标 | 结果 |
| --- | --- | --- |
| **FIX06-A** | 无水位线冷启动调用 `advanceGame(..., 0.5, { speedMultiplier: 10, timeMode: 'simulated' })` 后：验证 `gathered === false`、`progressSec === 0`、`totalGathered === 0`、主产物与残片库存为 `0`、`v12GatherResonanceProgress === 0`、`v12GatherResonanceNextSeq === 0`、`v12GatherResonanceLastSettledSeq === 0`、且 `v12GatherOnlineLastTickAt === coldNow`；随后同时间戳与时间回退重放同样全零。 | PASS |
| **FIX06-B** | 对同一无水位线原始 JSON 快照与同一 WDCS1 加密存档token（`isEncryptedSaveToken === true`）分别执行 **20 次**恢复与导出导入攻击重放，每次立即以 `dt=0.5, speedMultiplier=10, timeMode='simulated'` 调用 `advanceGame`：20 次全部仅初始化水位线，`progressSec`、`totalGathered`、主产物、`v12GatherResonanceProgress`、`v12GatherResonanceNextSeq` 均严格保持 `0`。 | PASS |
| **FIX06-C** | 1. 建基后正常推进 `wall_clock` 可完成 5 次采集并发放主产物 + 共鸣析出。<br>2. `wall_clock` 与 `simulated` 交替切换两条时间线状态完全一致。<br>3. 负值/`NaN`/超上限异常水位线归零后冷启动零收益；合法未来水位线 (`now < floor <= MAX`) 与未来时钟 (`> MAX`) fail-closed；存在有效 `offlineMeta.lastSettledAt` 按差值正常限流；直调 `tickGame` 拒绝推进 V12 官方采集。 | PASS |
| **FIX06-D** | 1. 在线 `wall_clock` 完成 3 次 + 离线 `calculateAndApplyOfflineProgress` 完成 2 次的共鸣余数连续推进并清零。<br>2. `timeMode: 'simulated'` 下 V12 侵蚀模拟积累与 XII-24 破源窗口 `0.5s` 精确倒计时均正常运行。<br>3. V11 危险区离线采集先获合法主产物再触发安全撤退。 | PASS |

---

## 6. 完整构建与回归结果

| 验证项目 | 实际执行命令 | 运行环境 | 退出码 | 结果 |
| --- | --- | --- | --- | --- |
| **TypeScript Lint** | `npm run lint` (`tsc --noEmit`) | Node v22.23.5 | `0` | **PASS** |
| **Node 20 生产构建** | `PATH=/opt/nvm/versions/node/v20.20.2/bin:$PATH npm run build` | Node **v20.20.2** | `0` | **PASS**（`✓ 1801 modules transformed`, `✓ built in 5.73s`, `dist/assets/index-C1uTpt5Y.js 4,974.01 kB`） |
| **Node 22 生产构建** | `npm run build` | Node **v22.23.5** | `0` | **PASS**（`✓ 1801 modules transformed`, `✓ built in 4.63s`, `dist/assets/index-C1uTpt5Y.js 4,974.01 kB`） |
| **FIX-06 专项** | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix06.test.ts` | Node v22.23.5 | `0` | **4/4 PASS**（1 suite） |
| **FIX-01..06 全系列** | `node --import tsx --test src/game/stage_xii_batch4_d_d_fix0*.test.ts` | Node v22.23.5 | `0` | **25/25 PASS**（6 suites） |
| **Batch4-D 全系列** | `node --import tsx --test src/game/stage_xii_batch4_d_*.test.ts` | Node v22.23.5 | `0` | **75/75 PASS**（12 suites） |
| **第十二卷全系列** | `node --import tsx --test src/game/stage_xii_*.test.ts` | Node v22.23.5 | `0` | **311/311 PASS**（37 suites） |
| **XI.17 跨卷专项** | `node --import tsx --test src/game/stage_xi17_*.test.ts` | Node v22.23.5 | `0` | **111/111 PASS**（16 suites） |
| **存档安全套件** | `npm run test:save-safety` | Node v22.23.5 | `0` | **17/17 PASS**（2 suites） |
| **历史基线完整性** | `npm run test:historical-baselines` | Node v22.23.5 | `0` | **1/1 PASS**（45 份 Stage 18.3 CSV 零污染） |
| **全量测试套件** | `npm test` | Node v22.23.5 | `1` | **405 tests: 378 pass / 27 fail**（与父基线严格一致，见第 7 节） |

---

## 7. 全量 `npm test` 与父基线逐项失败集合对照

对比父提交 `a117c632d88acace6a5de2bfca51ab015e6169c8`（`FIX-05`）实跑日志与本轮 `FIX-06` 实跑日志：

- **父基线 `a117c63` (`FIX-05`)**：`405 tests, 2 suites, 378 pass, 27 fail, 0 skipped`
- **本轮 `FIX-06`**：`405 tests, 2 suites, 378 pass, 27 fail, 0 skipped`
- **失败集合对比结论**：
  - **新增失败数**：`0` (`[]`)
  - **消失失败数**：`0` (`[]`)
  - **有序列表完全一致 (`EXACT ORDERED LIST EQUAL`)**：`True`

既有历史基线 27 项失败清单（全部与父提交 `a117c63` 一一对应，非本轮新增）：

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

## 8. `main` 未变更与约束遵守证明

- 本地 `main` 与远端 `origin/main` 均为 `c795116671eca35e4986c8c38813f89dac7d8079`（未提交、未合并、未推送）。
- 未创建 Pull Request，未启动 D-E UI。
- 未修改 V12 装备、印刻、抗蚀、道痕、配方、境界、世界数据或 45 份 Stage 18.3 历史 CSV 及历史审计报告。
- 主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 与隔离 worktree 均保持干净。
