# Stage 18.5-C｜基线状态、工作区快照与安全合规审计报告

- **阶段**：Stage 18.5-C｜只读专项审计
- **审计时间基线**：2026-12-02

---

## 一、仓库与 Git 基线核验快照

| 核验维度 | 实测结果 | 状态 |
|---|---|---|
| 仓库路径 | `/home/antigravity/deppinthesky128/wdcs-guaji`（`deppinthesky128/wdcs-guaji`） | 确认一致 |
| 当前分支 | `main` | 确认一致 |
| 本地 `HEAD` SHA | `8e3fea429de8bb6566b57e1b87ad4168dd4dc119` | 已实测记录 |
| 远程 `origin/main` SHA | `8e3fea429de8bb6566b57e1b87ad4168dd4dc119` | 与 HEAD 同步 |
| 暂存区状态（`git diff --cached --stat`） | 空（无已暂存改动） | 干净 |
| 工作区是否干净 | 否（保留已验收的 Stage 18.5-B 改动及 23 份历史 CSV） | 合法预期状态 |

### 1.1 工作区未提交文件完整清单与 Stage 18.5-B 完整性确认

经启动前 `git status --short` 与 `git diff --stat src/` 核验：
1. **Stage 18.5-B 已验收生产改动（2 个，`51 insertions(+), 4 deletions(-)`）**：
   - `M src/game/data/maps.ts`（`2 lines changed: +1 / -1`：`spirit_mist_peaks` 补充 `minRealmIndex: 13`，保留 `requireImmortal: true`）。
   - `M src/game/data/globalBalanceData.ts`（`53 lines changed: +50 / -3`：导出并修正 `getMapCalibrationRealmIndex`、`KUNPENG_NEST_TRANSITION_FRACTION = 0.35`、`getIntraRealmMapGradient` 保守锁定及 `getKunpengNestTransitionBenchmark()`）。
2. **Stage 18.5-B 新增专项测试**：
   - `?? src/game/stage18_5b.test.ts`（完整存在，本阶段只读未修改）。
3. **历史审计报告目录（完整存在，0 改动）**：
   - `?? docs/reports/stage18_4/`（10 份）
   - `?? docs/reports/stage18_5a/`（8 份）
   - `?? docs/reports/stage18_5b/`（8 份）
4. **历史遥测文件（23 个 `tracked, M`）**：
   - `M docs/reports/STAGE18_3*.csv`（全部 23 个文件原封未动）。
5. **审计逻辑基线声明**：本阶段全部计算与实机仿真均严格以 **`HEAD (8e3fea42) + 工作区 Stage 18.5-B 改动后的完整代码状态`** 为唯一基准，未做任何回退或清理。

---

## 二、23 份历史 `STAGE18_3*.csv` 安全核验记录

对照 [`STAGE18_5A_FINAL_ACCEPTANCE_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5a/STAGE18_5A_FINAL_ACCEPTANCE_REPORT.md) 登记表，在审计启动前对全部 23 份文件执行逐文件字节大小与 SHA-256 校验：

| 文件路径 | 字节数 | SHA-256 | 启动前核验 |
|---|---:|---|---|
| `docs/reports/STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv` | `2977` | `5e64c033b1790fb6aa19bea62f75e4131b94c37ce97f08aadb684373f8cafcb0` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_1_PET_GROWTH_RESULTS.csv` | `1002` | `47c9d76038cf8f8c66be5e4985ff1f4d4cb49822557cce7fe3a95a8dc9de4c77` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv` | `344` | `dd8fa88b7b4d9eca3370b4724a17a4049621622b29b1c1061addbc5736f9034c` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv` | `11103` | `e385246ebb11e5b11c2f514c9b97933e15c325a6735165f67b0768223d8efc40` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv` | `1687` | `aefa301049175f3caf3cad9ba773f9c3f377b162df42f184144e53e3f4d04b9b` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_BOSS_RESULTS.csv` | `7638` | `d64f46684b007936bb93e7d6febe9b3b9b003e5d1eaa20f0e15d3dbd0152218a` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv` | `4562` | `d82b0cdd766d4e3729c0dd16e1da773d11f018a4cc17173bb4fea69bd4463ef2` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv` | `2021` | `ac55c92eb22734ffc7fb17790f5ca429ce1233e5e7f03ee48a5a5bfccfbcdb3d` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_PROGRESSION_EVENTS.csv` | `645759` | `663e7873504abaa23847cea912a20a090bdde9313cd3ccff849e67efe4208338` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_RESOURCE_LEDGER.csv` | `1178225` | `e6869bc3acd4cfc09fb5ab8835c535f63b134f339b278210311293a5b072575e` | `PASS` |
| `docs/reports/STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv` | `8691` | `0d47702cc111891f37dfba1bef1441043440033eaedce0d9e11b1f49c5318815` | `PASS` |
| `docs/reports/STAGE18_3B3_1_MIGRATION_RESULTS.csv` | `5531` | `1bf54841c00c591a9e6f2be43b0080e2cb180e5d2e4590667c72b3dbe00c2f99` | `PASS` |
| `docs/reports/STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv` | `1303` | `66cda08ff6c0dc5645500fecc55fc45fbf9d4e3821e66949a8e7dd6bd3bfad75` | `PASS` |
| `docs/reports/STAGE18_3B3_2_CATCHUP_PERF_RESULTS.csv` | `967` | `d48b8bead84a5e9bc101566ba78c0da8f135f06555609fd38943ce01f6d0cbe8` | `PASS` |
| `docs/reports/STAGE18_3B3_2_CURVE_MILESTONES.csv` | `2392` | `80747b46223b86319eee796c04016a246b2d35a39cfdda30cfb1689125c25100` | `PASS` |
| `docs/reports/STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv` | `2121` | `e63f4ef90f4f60b6b0574fc89d99f1294e26ec95bfa873e6f9bcebf4ca20d170` | `PASS` |
| `docs/reports/STAGE18_3B3_2_R1_ALGO_FEASIBILITY_BENCH.csv` | `1203` | `3ba894e54585678289f5e09bdd0e2d96d2281321c7ed9bbcaefe529eea1ead07` | `PASS` |
| `docs/reports/STAGE18_3B3_3_REALM_BENCHMARK.csv` | `1553` | `afb665025fac4784c269dfa9d793184b9150186910050df23e0d10314a826cfe` | `PASS` |
| `docs/reports/STAGE18_3B3_3_TEST_MATRIX.csv` | `2790` | `c96da2dadd17f20019ddda6e207ae68000269a40cce2cb306dc234101147833e` | `PASS` |
| `docs/reports/STAGE18_3B3_5_R1_BUILD_MATRIX.csv` | `16441` | `faa3d44a920f5684d04e963c9fed04ab124f1c860239b6ebadb532c76df2cb58` | `PASS` |
| `docs/reports/STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv` | `39914` | `991c40226ffc7d5277d2382f07aff01957a1336cde1ff84ca6ff8626395700b4` | `PASS` |
| `docs/reports/STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv` | `72916` | `46fae12f093cb2a656849a82deebdfb92b46ba7b55dd3d4ab137012e677f686b` | `PASS` |
| `docs/reports/STAGE18_3B3_5_REALM_BUILD_MATRIX.csv` | `15778` | `efe7983cbc424cca137b4238f750e5dfd3a6fe7ba3484d2060a598d90094f142` | `PASS` |

- **汇总**：`checked = 23, mismatched = 0`（审计前后一致性亦将在第 8 份报告完成最终复检）。

---

## 三、只读执行与 Git 安全约束核验

1. **禁止 Git 操作核验**：全程未执行 `reset`、`checkout`、`clean`、`stash`、`restore`、`commit`、`push`、`merge`、`rebase`、`cherry-pick`。
2. **代码零修改核验**：`src/` 与全部既有测试文件保持本阶段前状态，零写入；临时分析脚本仅在 `/tmp` 下短暂执行并当场清理（`rm -f`）。
3. **测试隔离策略**：直接复用 Stage 18.5-B 完全相同的当前工作区通过结果（`tsc --noEmit` 0 错误、`vite build` 通过、8 个零 CSV 污染测试套件 `290/290` 全通过），严格跳过会写覆盖 `STAGE18_3*.csv` 的 14 个历史测试套件。
