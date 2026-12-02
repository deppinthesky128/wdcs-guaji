# Stage 18.5-B｜仓库基线、23 CSV 保护与变更审计报告

- **阶段**：Stage 18.5-B｜地图境界衔接与战力校准修复
- **审计基线**：
  - 仓库 / 分支：`deppinthesky128/wdcs-guaji` @ `main`
  - 本地 `HEAD`：`8e3fea429de8bb6566b57e1b87ad4168dd4dc119`
  - 远程 `origin/main`：`8e3fea429de8bb6566b57e1b87ad4168dd4dc119`（无新增远程提交）
- **历史报告保护**：
  - `docs/reports/stage18_4/`（10 份）与 `docs/reports/stage18_5a/`（8 份）保持完整原状，**0 覆盖 / 0 修改**。

---

## 一、23 个历史遗留 `STAGE18_3*.csv` 文件核验与保护状况

启动前与修改全部完成后两次核对工作区 23 个 `tracked, M` 遥测文件与 `STAGE18_5A_FINAL_ACCEPTANCE_REPORT.md` 登记的字节数及 SHA-256：

- **校验结果**：`checked = 23 / mismatched = 0`（**23 个文件字节数与 SHA-256 100% 保持原状**）。
- **测试隔离保障**：本阶段回归测试仅执行 7 个不写入任何 CSV 的既有测试套件与新增 `stage18_5b.test.ts`，未触发生成/覆盖任何 `STAGE18_3*.csv` 的测试脚本，也未执行 `git reset` / `git checkout` / `git clean`。

---

## 二、本阶段限定改动文件清单（严守最小范围）

| 文件路径 | 分类 | 修改原因 | 涉及行数/规模 |
|---|---|---|---|
| [`src/game/data/maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L182) | **生产代码** | 修复 `ISSUE-02`：为 `MAPS.spirit_mist_peaks.unlockCondition` 补充 `minRealmIndex: 13`，并严格保留 `requireImmortal: true` | `+1/-1` 行 |
| [`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L123-L190,L309-L364) | **生产代码** | 1. 导出并修正 `getMapCalibrationRealmIndex`（`kunpeng_nest` 归还 R17）；<br>2. 在 `getIntraRealmMapGradient` 中显式锁定 `bamboo_forest(0.7)` 与 `kunpeng_nest(0.4)`，避免移除错误分桶后波及 `R00` 青竹山林、`R17` 万断古山或 `R18` 八域/北海梯度；<br>3. 新增 `getKunpengNestTransitionBenchmark()`（`KUNPENG_NEST_TRANSITION_FRACTION = 0.35`）并在 `applyModGlobalMonsterCalibration` 中仅为 `kunpeng_nest` 启用 R17→R18 对数几何过渡校准 | 局部增量函数 + 特判 |
| [`src/game/stage18_5b.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_5b.test.ts) | **新增测试代码** | 覆盖 R13 `spirit_mist_peaks`、R17/R18 `kunpeng_nest`、双模式、在线/离线、R16 百断山、R18 八域及全局保护红线 | 全新文件 |
| `docs/reports/stage18_5b/*` | **阶段报告** | 按任务书交付 8 份 Stage 18.5-B 完整报告 | 8 份 |

- **Git 操作核验**：`commit = 0`、`push = 0`、`merge = 0`、`deploy = 0`、`reset = 0`、`checkout = 0`。所有源码改动保留在工作区等待审阅。
