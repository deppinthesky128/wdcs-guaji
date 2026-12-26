# Stage XIII-FINAL-01-R2-RESUME 验收与缺陷上报报告

## 0. 执行裁决与权限边界

- **阶段编号**：`Stage XIII-FINAL-01-R2-RESUME`（`AuthorizedScope = XIII_FINAL_01_R2_RESUME_ONLY`）
- **前置准入**：`GPTVerdict = PASS_WITH_ANCHORS_LONG_TERM_RUNTIME_ADMISSION_GRANTED`（`D161ProductionConflictClosed = true`，`D162_D164ResumeAuthorized = true`）
- **本阶段验收结论**：**`BLOCKED_BY_DETERMINISTIC_PRODUCTION_DEFECTS`**
  - 真实 365 天全生产服务长跑（3 档玩家画像）已完成，全链路零负余额、零 NaN、零重复扣费、全部 WDCS1 检查点往返校验通过，且第二独立洁净工作区确定性复现 `0` 偏差（`deterministicParityVerified = true`）。
  - 但真实生产链路实测触发 **3 项确定性生产缺陷**（`DEFECT-RESUME-01` P0、`DEFECT-RESUME-02` P1、`DEFECT-RESUME-03` P0），按任务书红线要求 **未修改任何生产 `src/` 源码**，已完整留存最小复现、合法 WDCS1 检查点、影响范围与最小修复建议，上报 GPT 裁决。
- **后置授权标记（全部保持 `false`）**：
  - `v13RuntimeVerified = false`
  - `fourLayerClosedLoopPassed = false`
  - `FINAL02Authorized = false`
  - `ReleaseAuthorized = false`
  - `MainModificationAuthorized = false`

## 1. 固定 Git 基线与权威边界

| 项目 | 值 |
| :--- | :--- |
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 工作区 | `R:\wdcs\xiii-final-01-r2-resume` |
| 实施分支 | `test/xiii-final-01-r2-resume` |
| 固定父分支 | `origin/test/xiii-economy-reconciliation-01-r2-ui-fix` |
| 固定父 Commit | `f9dea71ff5c1235b035be26cb3d3fef8badf476c` |
| 固定父 Tree | `1dc78dd1b18765ec1d0e80274d9923e3d071ef9b` |
| 受保护 `main` | `cdd3e45d1823ddfdbcb846e757aca241f2489aa6`（未触碰） |
| 冻结权威 | `XIII-ECONOMY-AUTHORITY-02`、`XIII-COMBAT-PROGRESSION-AUTHORITY-01 + D198-B-R1`、`D209 / D210`（均未改动） |
| 生产 `src/` 变更 | **0 项**（`src/` 下仅新增专项门禁测试 `src/game/stage_xiii_final_01_r2_resume.test.ts`） |

## 2. WP-00～WP-03｜真实长期玩家运行与核心指标（D211 / D162 / D163 / D164）

- **真实驱动器**：`scripts/lib/v13LongTermPlayerDriver.ts` + `scripts/run_xiii_final_01_r2_resume.ts`
- **真实起始存档**：`docs/audits/volume13/final-01/checkpoints/desktop_entry_wdcs1.txt`（8 种 V13 专属资源均为 `0`，起始铜钱 `2,500,000`，零余额注入、零 `testFixtureSeal`）。
- **生产路径覆盖**：全部成长、支付、离线/挂机时间结算（24h/72h 截断）、章节/Boss/世界重建与 D209/D210 批量修炼均走正式生产服务与宿主动作分发器。

### 2.1 三档玩家画像 × 365 天实测总览

| 指标 | `high_active`（120m/天，4 次/天） | `standard`（45m/天，2 次/天） | `casual`（15m/天，1 次/天） |
| :--- | :--- | :--- | :--- |
| 终态境界 / 任务 | `T12 / Q12` | `T12 / Q12` | `T12 / Q12` |
| 实付动作数 / 冻结总数 | `954 / 972`（缺 9×D9 + 9×D10） | `954 / 972`（缺 9×D9 + 9×D10） | `954 / 972`（缺 9×D9 + 9×D10） |
| 生产支付流水 / 批量交易数 | `946` / `1` | `928` / `3` | `576` / `61` |
| `RW06` 付费解锁日 | Day 11 | Day 28 | Day 83 |
| `RW06` WS5 完成日 | Day 13 | Day 34 | Day 102 |
| `RW06` 正式产出生效日 | Day 14 | Day 35 | Day 104 |
| 里程碑 `M00`～`M07` 达成日 | `1, 2, 4, 8, 10, 10, 11, 11` | `1, 3, 10, 20, 26, 27, 27, 28` | `1, 9, 29, 60, 77, 81, 82, 85` |
| 里程碑 `M08`～`M13` | `BLOCKED`（`DEFECT-RESUME-01`） | `BLOCKED`（`DEFECT-RESUME-01`） | `BLOCKED`（`DEFECT-RESUME-01`） |
| 峰值 V13 存档字节 | `586,481 B`（`223.72%`，首破 Day 16） | `446,936 B`（`170.49%`） | `384,557 B`（`146.70%`） |
| 峰值 WDCS1 密文字节 | `1,023,685 B` | `837,625 B` | `754,453 B` |
| 不变量校验 | 全通过（零负余额 / 零 NaN / 零重扣 / 全部检查点往返通过） | 全通过 | 全通过 |

### 2.2 365 天 9 资源实测总产出 vs 实际总支付

| 资源 | 冻结 972 动作总额 | 实际总支付（3 档一致） | `high_active` 总产出 | `standard` 总产出 | `casual` 总产出 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `dao_origin` | `280,370` | `260,860` | `2,402,012` | `1,359,578` | `647,595` |
| `primal_source` | `4,678` | `4,411` | `52,560` | `29,924` | `15,683` |
| `time_crystal` | `1,287` | `1,209` | `5,047` | `3,488` | `2,102` |
| `karma_shard` | `1,407` | `1,329` | `23,037` | `6,684` | `3,766` |
| `void_essence` | `2,528` | `2,411` | `65,633` | `30,648` | `13,851` |
| `true_self_mark` | `493` | `439` | `2,114` | `1,729` | `892` |
| `world_heart` | `76` | `74` | `723` | `664` | `491` |
| `transcend_mark` | `145` | `145` | `759` | `704` | `531` |
| `copper` | `1,849,500` | `1,718,500` | `0`（承接主线初始 `2,500,000`） | `0` | `0` |

### 2.3 D124 `RW06` 储备保护实时探针（WP-02 / D163）

- **真实基线检查点**：`docs/audits/volume13/final-01-r2-resume/checkpoints/high_active_m07_fb01_q12_true_wdcs1.txt`（`T12 / Q12`，边界余额 `world_heart = 4`，`transcend_mark = 8`）。
- **实测结果**：
  - `reserveActiveBeforeRw06Paid = true`
  - `nonRw06SpendRejectedOk = true`（尝试消费 `RW05` 被正式拒绝，错误码 `ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE`）
  - `rw06SelfSpendAllowedOk = true`
  - `reserveReleasedAfterRw06Paid = true`

## 3. WP-04 / D212｜六档冻结预算对账与铜钱零误差核对

### 3.1 六档正式预算基线（`XIII-ECONOMY-AUTHORITY-02`）

| 档位 | 动作数 | `dao_origin` | `primal_source` | `time_crystal` | `karma_shard` | `void_essence` | `true_self_mark` | `world_heart` | `transcend_mark` | `copper` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `MAINLINE` | `120` | `26,680` | `738` | `208` | `238` | `420` | `63` | `12` | `34` | `185,000` |
| `HIDDEN` | `175` | `35,260` | `866` | `268` | `298` | `510` | `75` | `15` | `38` | `268,000` |
| `DEEP` | `232` | `73,590` | `1,486` | `398` | `428` | `890` | `154` | `38` | `93` | `620,000` |
| `STANDARD_FULL` | `934` | `269,350` | `4,431` | `1,087` | `1,197` | `2,292` | `427` | `73` | `139` | `1,742,000` |
| `OPTIONAL_EXTRA` | `38` | `11,020` | `247` | `200` | `210` | `236` | `66` | `3` | `6` | `107,500` |
| `STANDARD_FULL_PLUS_EXTRA` | `972` | `280,370` | `4,678` | `1,287` | `1,407` | `2,528` | `493` | `76` | `145` | `1,849,500` |

### 3.2 铜钱零误差精确对账

- 冻结 972 动作铜钱总额：**`1,849,500`**
- 减去 `DEFECT-RESUME-01` 阻断的 18 项大道 D9/D10 升级（`18 × 5,000`）：**`-90,000`**
- 减去 `DEFECT-RESUME-02` 丢弃的 `T05`～`T10` 6 次境界突破扣款（`6 × 6,000`）：**`-36,000`**
- 减去第 2/3/5/8 章主线剧情直接授予的 4 个时空锚点 L1 解锁（`ANCHOR-01/02/03/04 L1`：`1,000 + 1,000 + 1,500 + 1,500`）：**`-5,000`**
- 实付铜钱核算结果：`1,849,500 - 90,000 - 36,000 - 5,000` = **`1,718,500`**（与 3 档画像实付铜钱完全一致，**偏差 `0`**）。
- 8 种 V13 资源 365 天实测总产出对 `STANDARD_FULL_PLUS_EXTRA` 覆盖率均超过 `100%`，无结构性资源死锁；唯一未达 972/972 的原因为 `DEFECT-RESUME-01` 阻断大道 D9/D10。

## 4. WP-05 / D213｜存档容量硬上限（`ANCHOR-XIII-SAVE-CAPACITY-01`）与 `RISK-03`

- **硬上限**：`262,144 B`（V13 序列化字节）。
- **结论**：**`FAIL` / `RISK-03 = OPEN`**。三档画像在 365 天真实运行中全部突破硬上限：
  - `high_active`：`586,481 B`（`223.72%`，Day 16 首次突破）
  - `standard`：`446,936 B`（`170.49%`）
  - `casual`：`384,557 B`（`146.70%`）
- **Day 365 `high_active` 头部占用字段拆解**：
  1. `repeatableReplayGuard`：`205,131 B`（按周期/日键无限追加，无窗口裁剪）
  2. `economicPaymentProofIndex`：`143,724 B`（每笔支付凭证完整持久化无压缩/归档）
  3. `txReplayLog`：`68,403 B`
  4. `completionRecords`：`31,302 B`
  5. `economicPaymentLedger`：`28,784 B`
  6. `reconstructedWorlds`：`24,262 B`
  7. `permanentClaims`：`21,200 B`

## 5. WP-06 / D214｜四层闭环证据矩阵与确定性生产缺陷上报

### 5.1 四层闭环验收矩阵

| 层级 | 验收范围 | 当前状态 | 关键证据 |
| :--- | :--- | :--- | :--- |
| L1 静态权威与注册表层 | 冻结经济/战斗/批量权威、成本注册表、零生产源码越界 | `PASS` | `d211_baseline.json`、`d212_six_tier_budget_variance.json` |
| L2 真实经济与支付执行层 | 零注入、零负余额/NaN/重扣、D124 储备保护、D209/D210 批量修炼 | `PASS`（含 `DEFECT-RESUME-02` 漏扣记录） | `d162_growth_actions_and_payments.json`、`d163_resource_outputs_and_rw06.json` |
| L3 长期存档容量与稳定性层 | 365 天全检查点往返可读，但突破 `262,144 B` 硬上限 | `PARTIAL_BLOCKED_BY_DEFECTS` | `d213_save_capacity_and_stability.json`（`DEFECT-RESUME-03`） |
| L4 终局里程碑全通层 | `M00`～`M07` 全通，`M08`（`E06`）与 `M09`～`M13` 被大道 D9/D10 阻断 | `BLOCKED_BY_DEFECT_RESUME_01` | `d164_three_archetypes_365d.json`、`d214_four_layer_closed_loop_matrix.json` |

### 5.2 确定性生产缺陷明细（均附最小复现与合法 WDCS1 检查点）

#### `DEFECT-RESUME-01`（`P0_BLOCKER`）— 大道试炼记录在无 `testFixtureSeal` 时永久拒绝
- **源码定位**：`src/game/volume13/domain/dao/daoService.ts:76-100,156-166`、`src/game/volume13/domain/endings/endingService.ts:117`
- **精确复现**：从真实运行终态合法检查点 `docs/audits/volume13/final-01-r2-resume/checkpoints/repro_defect_resume_01_high_active_day365_wdcs1.txt` 加载后，调用 `recordV13DaoTrialClear`（不带 `testFixtureSeal`）返回 `ERR_V13_DAO_TRIAL_PENDING_CONTENT`；且无任何生产章节引擎或宿主动作写入 `clearedDaoTrials`。随后尝试升级任意大道至 D9 返回 `ERR_V13_DAO_D9_REQUIRES_TRIAL`。
- **影响范围**：永久阻断全部 9 条大道 D9/D10 升级（18 项动作）、`E06` 结局（`M08`）以及 `M09`～`M13` 全毕业里程碑。
- **建议最小修复方案**：接入正式生产大道试炼结算入口（或章节完成后合法写入 `clearedDaoTrials` 的生产路径），解除生产态对 `testFixtureSeal` 的硬依赖，同时保持测试夹具隔离语义。

#### `DEFECT-RESUME-02`（`P1_HIGH`）— Ch5–Ch7 境界突破封装丢弃 `T05`～`T10` 铜钱扣款
- **源码定位**：
  - `src/game/volume13/content/ch5/ch5Engine.ts:749-791`（`performCh5T05Breakthrough`）、`1857-1925`（`performCh5T06Breakthrough`）
  - `src/game/volume13/content/ch6/ch6Engine.ts:1405-1435`（`performCh6T07Breakthrough`）、`1715-1745`（`performCh6T08Breakthrough`）
  - `src/game/volume13/content/ch7/ch7Engine.ts:1688-1727`（`performCh7T09Breakthrough`）、`1953-1991`（`performCh7T10Breakthrough`）
  - `src/game/volume13/host/v13HostActionDispatcher.ts:2649-2653`（CH5–CH7 突破分支）
- **精确复现**：从 `CH5_BOSS_RB13` 刚通关后抓取的真实合法检查点 `docs/audits/volume13/final-01-r2-resume/checkpoints/repro_defect_resume_02_pre_t05_wdcs1.txt`（`sha256: e2a424b23be0ceee21bbb2206cb358867c1e55ff28481c4db89ffad35905a401`，初始铜钱 `2,474,610`）对比三种调用：
  - `ch5WrapperCall`：`2,474,610 -> 2,474,610`（`deducted = 0`）
  - `hostDispatcherCall`：`2,474,610 -> 2,474,610`（`deducted = 0`）
  - `directDomainBreakthroughCall`：`2,474,610 -> 2,468,610`（`deducted = 6,000`）
- **根因与影响范围**：上述 6 个章节封装均构造浅拷贝 `{ ...hostState, volume13 }` 传给 `executeV13Breakthrough`，后者在浅拷贝上原地扣减 `6,000` 铜钱后被丢弃，未回写宿主状态，导致 `T05`～`T10` 累计漏扣 `6 × 6,000 = 36,000` 铜钱。
- **建议最小修复方案**：在 6 个章节突破封装中将 `executeV13Breakthrough` 变更后的宿主铜钱（或直接透传真实 `hostState` / 返回更新后 `hostCopper` 并在 `v13HostActionDispatcher` 同步写回）正确持久化。

#### `DEFECT-RESUME-03`（`P0_BLOCKER`，`ANCHOR-XIII-SAVE-CAPACITY-01` / `RISK-03`）— 365 天真实运行突破 `262,144 B` 存档硬上限
- **源码定位**：V13 持久化字段增长路径（主要为 `repeatableReplayGuard`、`economicPaymentProofIndex`、`txReplayLog`）。
- **精确复现**：3 档画像真实 365 天运行均稳定复现超限，`high_active` 于 Day 16 首次突破 `262,144 B`，Day 365 达 `586,481 B`（`223.72%`），详见 `d213_save_capacity_and_stability.json`。
- **影响范围**：违反 `ANCHOR-XIII-SAVE-CAPACITY-01` 硬约束，`RISK-03` 持续处于 `OPEN` 状态，长期玩家存档面临序列化膨胀与存储溢出风险。
- **建议最小修复方案**：为 `repeatableReplayGuard` 引入按周期滚动窗口/高水位裁剪机制，并对 `economicPaymentProofIndex` / `txReplayLog` 实施定界压缩或摘要索引化，确保 365 天稳态体积严格低于 `262,144 B`。

## 6. WP-07｜全量回归与第二独立洁净工作区确定性复验

### 6.1 全量回归结果（`d214_full_regression_report.json`）

| 套件 / 命令 | 结果 | 耗时 | 说明 |
| :--- | :--- | :--- | :--- |
| `npx vitest run src/game/stage_xiii_final_01_r2_resume.test.ts` | **7 / 7 PASS** | `3,942 ms` | 含 3 项缺陷实时确定性复现、D124 实时探针与 SHA-256 清单校验 |
| `npx vitest run src/game/stage_xiii_economy_reconciliation_01_r2_ui_fix.test.ts` | **5 / 5 PASS** | `4,049 ms` | D209 / D210 批量修炼门禁 |
| `npm run test:v13-gates` | **2,384 / 2,384 PASS** | `56,029 ms` | 全量 Volume 13 门禁零回归 |
| `npm run test:save-safety` | **17 / 17 PASS** | `7,899 ms` | 存档安全门禁 |
| `npm run test:historical-baselines` | **1 / 1 PASS** | `924 ms` | 历史基线不可变校验 |
| `node node_modules/vite/bin/vite.js build` | **PASS（exit=0）** | `9,509 ms` | 生产构建通过 |
| `npm run test:current-gates` | `281 / 300` | — | `19` 项为父提交 `f9dea71f` 既有 V12 Stage 18 历史失败 |
| `npm test` | `368 / 405` | — | `37` 项为父提交 `f9dea71f` 既有 V12 Stage 18 历史失败 |
| `tsc --noEmit` | 既有错误未增 | — | 新增 `scripts/lib/v13LongTermPlayerDriver.ts` 与 `scripts/run_xiii_final_01_r2_resume.ts` **0 错误** |

### 6.2 第二独立洁净工作区确定性复验（`d214_second_clean_worktree_verification.json`）

- 在独立临时洁净工作区（自 `f9dea71ff5c1235b035be26cb3d3fef8badf476c` 检出，复验完成后已清理）独立重跑 `scripts/run_xiii_final_01_r2_resume.ts`（`exit=0`，`251,626 ms`）及专项门禁测试（`exit=0`，`7/7 PASS`）：
  - `exactSha256MatchCount = 22`
  - `semanticParityCount = 35`（32 个含随机 IV 的 WDCS1 密文文件 + 1 个 detached HEAD 基线文件 + 2 个剔除随机密文哈希后逐字节一致的 JSON）
  - `mismatchCount = 0`
  - `graduationComparisonExactMatch = true`
  - `deterministicParityVerified = true`

## 7. 交付清单

- 真实长跑驱动器：`scripts/lib/v13LongTermPlayerDriver.ts`
- 执行与审计编排脚本：`scripts/run_xiii_final_01_r2_resume.ts`
- 专项验收门禁测试：`src/game/stage_xiii_final_01_r2_resume.test.ts`
- 本阶段验收报告：`docs/reports/XIII-FINAL-01-R2-RESUME-REPORT.md`
- 审计与检查点资产目录：`docs/audits/volume13/final-01-r2-resume/`（含 `sha256_manifest.json` 校验清单、`d214_full_regression_report.json`、`d214_second_clean_worktree_verification.json` 及全部合法 WDCS1 检查点与缺陷复现存档）
