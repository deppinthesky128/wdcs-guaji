# Stage 18.3-B-3-2-R1.1｜最终验收报告（独立等级偏差验证与大跨度反解有界性补证）

**仓库**: `deppinthesky128/wdcs-guaji`  
**工作分支**: `test/stage18-3b1-v2-real-progression`  
**起始基线**: `6c299382a1efff461b4aa2b573d92f18f8f3e01d`（Stage 18.3-B-3-2-R1）  
**冻结主干**: `origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`  

---

## 一、交付物清单与职责边界

本轮 strictly bounded 修订不修改策划数值、不重新设计经验曲线、不改动任何历史 B-3-1 / B-3-2 / R1 报告或 CSV、不合并 `main`、不进入 Stage 18.3-B-3-3：

| 类别 | 文件 | 职责说明 |
|---|---|---|
| 类型扩展 | [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L796) | 为 `PetXpMigrationStrategy` 新增 `'solver_repair_bound_exceeded'` 异常审计标记 |
| 核心求解器 | [`src/game/systems/petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L1275-L1620) | 新增 `MAX_SOLVER_LOCAL_REPAIR_STEPS = 16`、`PetSolverAuditOptions`，为 `getPetLevelFromTotalXpBigInt` 与 `solvePetLevelUpBigInt` 落地显式有界局部修复与安全失败回退（`verified` / `repairBoundExceeded` / `repairStepsUsed`），并强化 `Number.MAX_SAFE_INTEGER` 区间探针防溢出算数 |
| 调用点防护 | [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L309-L638) | `catchUpOwnedPetsToPlayerLevel`、`normalizePetsState`、`grantActivePetXp` 仅在 `solved.verified` 时应用等级推进，回退路径完整保留全部 `BigInt` 经验 |
| 独立审计测试 | [`src/game/stage18_3b3_2_r1_1_audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_1_audit.test.ts) | 独立 `10^40 BigInt` 前缀求和 Oracle (`1..100,000`)、R23–R29 真实独立对比与 `NOT_EXHAUSTIVELY_VERIFIED` 诚实标记、10 项有界局部修复测试（并在 [`package.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/package.json#L12) 注册进 `npm test`） |
| 数据证据 CSV | [STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv) | 37 条边界点、跨级偏移点与 R23–R29 真实独立 Oracle 对齐数据 |
| 数据证据 CSV | [STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv) | 10 组跨度、`MAX_SAFE_INTEGER`、1..3 步修复、命中 `16` 上限与超限失败安全实测数据 |
| 数学与边界审计 | [STAGE18_3B3_2_R1_1_SOLVER_BOUND_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_1_SOLVER_BOUND_AUDIT.md) | 数学误差界推导、`MAX_SAFE_INTEGER` 安全性论证及 6 类概念严格口径定义 |

---

## 二、R1.1-01：独立真值基准 Oracle 验证与 R23–R29 实测结果

在 [STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv) 中，独立 `10^40 BigInt` 单级下取整求和 Oracle（不调用任何生产求解函数）完成实测：

1. **六类概念严格分离（R1.1-03）**：报告与数据字段显式区分（1）原始单级 `floor` 公式、（2）`<= 500` 精确求和、（3）`L > 10,000` 大跨度 EM 连续近似、（4）独立 Oracle 真值反解（最高覆盖 `Lv.100,000`）、（5）生产 EM 求解结果、（6）两者实测等级差与剩余经验差。
2. **客观记录真实跨级边界偏移**：
   - `SHIFT_EM_AT_10001`（输入 `561,195,559,976` XP）：EM 累计位于精确和之下 `1 XP`，生产求解器给出 `Lv.10,001 (rem=0)`，独立 Oracle 给出 `Lv.10,000 (rem=142,990,386)`，`em_vs_oracle_level_diff = +1`、`cross_level_shift = true`。
   - `BOUND_50000_0`（`39,820,750,645,954`）与 `SHIFT_AT_100000_MIN_BOUNDARY`（`254,944,918,996,527`）：EM 累计高出精确和 `+34 XP` / `+32 XP`，对应精确门槛处产生 `-1` 级偏移（`cross_level_shift = true`）。
3. **R23–R29 诚实分级**：
   - **可穷举真值验证（`EXHAUSTIVE_ORACLE_VERIFIED`，8 组）**：`R23_金仙` (`boss_v9_ic_channel_warden` 1 / 24 杀，Lv.941 / Lv.3,279)、`R26_仙尊` (`end_xianzun_1`、`end_xianzun_10` 1 / 24 杀，封顶 Lv.25,000 / Lv.50,000)、`R27_仙王` (`end_xianwang_1` 1 / 24 杀，封顶 Lv.34,682)。8 组由独立 Oracle 实算均得 `em_vs_oracle_level_diff = 0`，其中 R26/R27 在玩家上限处体现真实的 `-69` / `-34` / `-56 XP` 累计残差。
   - **超越单测运行时全量求和上限（`NOT_EXHAUSTIVELY_VERIFIED`，9 组 R27–R29 + 5 组百万/千万级里程碑）**：包括 `end_xianwang_10`（Lv.1,878,511）、`end_quasidi_1` / `10`、`end_xiandi_1`、`end_jidao_1`、`beyond_dao_1` / `4` / `10`、`special_boss_copper_coffin_lord` 与 `1M..41.7M` 里程碑，均如实标记为 `NOT_EXHAUSTIVELY_VERIFIED`，绝不伪造 `0` 差值。

---

## 三、R1.1-02：有界局部修复 (`MAX_SOLVER_LOCAL_REPAIR_STEPS = 16`) 与安全回退

- 正常大跨度 EM 误差转化至等级定位误差 $\ll 1$ 级（$L \ge 10{,}000$ 时单级门槛 $\ge 1.429 \times 10^8\ \text{XP}$ 而 $|\varepsilon| \le 1{,}023\ \text{XP}$），且 `Number.MAX_SAFE_INTEGER` 区间探针与二分中点完全无整型溢出。
- 10 组有界性测试（含 `1->10k`、`1->41.7M`、`1.5e9->1.6e9`、近 `9,007,199,254,740,991` 安全上限、`3,500,000` `-1/0/+1` 断点、1..3 步前后修复、命中 `16` 步、以及超过 `16` 步含 `maxRepairSteps: 1_000_000` 绕过尝试）全部通过，超限时立即止步于 `16` 步、写入 `'solver_repair_bound_exceeded'` 审计并 `0 XP` 损失安全回退。

---

## 四、全量验证结果

| 检查项 | 命令 | 实测结果 |
|---|---|---|
| TypeScript 静态检查 | `npm run lint` (`tsc --noEmit`) | **PASS**（0 错误） |
| 全量自动化测试 | `npm test`（15 套测试文件） | **PASS**（**322 / 322** 通过，0 失败，0 跳过，59.33s） |
| 生产包构建 | `npm run build` (`vite build`) | **PASS**（1,767 modules，2.74s，`dist/` 产出正常） |
| 无头 Chrome 真机端到端 | `e2e_chrome_b32.mts` | **PASS**（`playerCapRendered: "Lv.150"`, `ironApeCatchupLevel: 107`, `ironApeRemainingXp: "29313"`, `flameQilinAtCapXp: "999999"`, `activePetAfterSwitch: "pet_bamboo_hound"`, `exceptions: 0`, `consoleErrors: 0`） |
| 历史报告完整性 | `git status --short` | **PASS**（所有 B-3-1 / B-3-2 / R1 历史报告与 CSV 均保持零改动） |

---

## 五、结论与状态

Stage 18.3-B-3-2-R1.1 两项最后审计修订与四份新文档与数据报告（2 份 CSV + 2 份 MD，加之 322 项全量回归）全部完成并验证通过。当前**已停止并等待项目方最终验收确认**；未合并 `main`，未部署 Pages，未进入 Stage 18.3-B-3-3。
