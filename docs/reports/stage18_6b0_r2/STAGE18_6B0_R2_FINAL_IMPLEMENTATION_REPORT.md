# Stage 18.6-B0-R2｜单存档安全整改最终实施总结报告（Final Implementation Report）

## 1. 阶段完成状态与审查准入说明

- **R2 实施自测状态：`PASS`（已满足进入 Stage 18.6-B0-R3 独立最终源码审查的准入条件）**
- **重要声明**：**不得**将 R2 自测与工程报告视为已通过独立审查；依据阶段纪律，**R2 完成后必须经 Stage 18.6-B0-R3 独立源码审查确认后方具备提交或合入 `main` 的资格**。当前所有源码及测试改动继续保留于未提交工作区，未执行 Git 提交、推送、合并或开启 B1 / A。

---

## 2. R1 审查问题逐项映射与整改闭环（R1-ISSUE-01 ~ R1-ISSUE-07）

| R1 编号 | 风险 | R2 对应项 | 整改实施摘要 | 验证用例与结果 |
| --- | --- | --- | --- | --- |
| `R1-ISSUE-01` | P1 | `R2-01` | 废除先删后写；新增 `performProtectedResetTransaction` 实现先保护后替换（内存验校 -> 完整旧主/旧备快照写+回读 -> `SAVE_RESET_TX_KEY` 事务日志 -> 新主写+回读+身份验校+失败回滚 -> 事后备份切换），`abandon_corrupted` 永久保留完整损坏原载荷；启动检测未完成中断事务并支持 `recoverSaveFromBackup` 还原 | `R2-01`（快照失败、回读破坏、主写失败、并发重开/自动保存竞争、2500+ 字符完整性、崩溃日志恢复）**PASS** |
| `R1-ISSUE-02` | P1 | `R2-02` | 新增 `lastConfirmedSaveRef`；确保离线结算、`handleImportJson`、`handleImportDaoPreset`、`executeProtectedReset` 与 `applyStateAction` 将最新 `updatedLastSavedAt` 同步合并入提交至 React State 的对象，消灭渲染期回滚 | `9.2`, `R2-02 & R2-05`（导入 72h 旧密文后保持新时间戳，无二次离线结算）**PASS** |
| `R1-ISSUE-03` | P2 | `R2-02` | 新增纯粹事件态更新函数 `applyStateAction` 改造 `mutateGame`、离线结算 Effect、10Hz 主循环、`visibilitychange` 与全文件 20+ 处 Handler；经 `rg` 验证 `setGameState((prev) =>` 仅保留第 522 行纯三元时间戳同步表达 | `rg` 零副作用检查 + `npm run lint` + 299 回归测试 **PASS** |
| `R1-ISSUE-04` | P2 | `R2-03` | `guardedSaveGameToStorage` 在 `!allowSaveIdChange` 下强制要求 `expectedSaveId` 为非空字符串且严格等于 `state.saveId`，封堵 `null`/`undefined`/空白串旁路 | `9.4` 新增 3 组 `expectedSaveId`（`null`, `undefined`, `'   '`）fail-closed 断言 **PASS** |
| `R1-ISSUE-05` | P2 | `R2-04` | `cdkAndDiagnosticsSystem.ts` 引入统一全检器 `inspectSandboxBackupRaw`，`saveSandboxBackup` 复用同 `saveId` 备份前完整校验版本、`WDCS1.`、HMAC 解密、`parseSaveJson` 与内层 `saveId`；对损坏或冲突键均 fail-closed 拒复用且拒覆盖 | `9.6`（共 10 项校验含错版本 `99`、篡改 MAC、有效 MAC 包裹非法 JSON、内层 `saveId` 冲突）**PASS** |
| `R1-ISSUE-06` | P2 | `R2-05` | 抽离 `resolveTitleScreenKeyAction` 与 `buildDiagnosticRawInfo`：`Space` 在 `hasSave && confirmNew` 对齐至 `reset_and_start`，在 `confirmCorruptedReset` 对齐至 `overwrite_corrupted`；完整原始异常载荷走「导出完整异常原始载荷」全量导出并与 240 字符「诊断截断预览」严格分离 | `R2-02 & R2-05`（键盘分发矩阵 + 1806 字符完整性 + SSR HTML 渲染）**PASS** |
| `R1-ISSUE-07` | 缺口 | `R2-06` | 新增 `TitleScreen` / `ProgressionViews` SSR 与控制层测试、4 处 `corruptReadbackOnKeys` 回读破坏注入、`WDCS1.` 密文信封 byte=9 高版本测试、全量事务与并发竞争测试 | `stage18_6b0_save_safety.test.ts` **9 / 9 PASS**；非 CSV 9 套件 **299 / 299 PASS** |

---

## 3. 未解决风险与明确未验证范围（诚实声明）

1. **真实浏览器 DOM 与多线程/强杀生命周期边界**：受 Node 测试环境限制，无法实跑 Chrome/Firefox 中的真实页面弹窗事件、`Blob` 文件下载框触发、`<StrictMode>` 开发模式实际双击并发 UI 点击、或用户物理强杀标签瞬间的 I/O 时序；以上行为已在架构纯函数层面与 Mock Storage 注入层面完成隔离等价验证，浏览器真实环境标注为待人工/QA 点验项。
2. **14 个 CSV 覆写测试套件未执行**：遵循第十节资产保护红线，严禁触碰会改写 `docs/reports/STAGE18_3*.csv` 的 14 个测试文件；仅执行了 9 个不触及 CSV 的套件且全部通过。
3. **沙盒残留异档备份冲突设计取舍**：当 `DEV_BACKUP_STORAGE_KEY` 中保留有另一 `saveId` 未消费的沙盒备份时，`saveSandboxBackup` 拒绝静默覆盖（保护另一份备份不丢），如需进入需先退出原档沙盒或执行诊断清空。

---

## 4. 文件变更与全部 R2 报告校验索引

- **基线提交 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`main`）
- **历史保护资产校验**（`/tmp/b0_r2_baseline_sha256.txt`）：`checked=103, mismatched=0`

### 4.1 源码与测试 SHA-256
- `src/game/systems/saveSystem.ts`: `25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5`
- `src/game/systems/cdkAndDiagnosticsSystem.ts`: `9e4528e73efb6df601929aceed596d59cb52b93c6da08a21158bf5a1fdd5a960`
- `src/App.tsx`: `9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4`
- `src/components/TitleScreen.tsx`: `02f494ad2a834dc2516ac16745642725d44269ceb39c8213f0a3b1a65b5db7dd`
- `src/components/ProgressionViews.tsx`: `b90fc44d50a7a758829c11bcafeb24a3e0523ebc3096270f80c79337c55f5699`
- `src/game/stage18_6b0_save_safety.test.ts`: `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed`

### 4.2 本阶段 8 份 R2 报告清单（前 7 份 SHA-256）
1. `STAGE18_6B0_R2_BASELINE_AND_SCOPE.md`: `413053888868f2153a578e053db201c8be5431d5d8b9b3e89c7876097953c12e`
2. `STAGE18_6B0_R2_RESET_TRANSACTION_REPAIR.md`: `e6e2de536cacb47162413e73e19b838e0f9373235e03efa877af00289fcfebca`
3. `STAGE18_6B0_R2_TIMESTAMP_STATE_REPAIR.md`: `b2cd27f5a88bcb6a776c0f01587d7f708558e9f56c76af784e9af750578e7f70`
4. `STAGE18_6B0_R2_SAVE_ID_AND_SANDBOX_HARDENING.md`: `1bc3cf83df88fe0d62e3e8bb602c1d180aabfc4a2ae0da49dcf01a0351cccd0d`
5. `STAGE18_6B0_R2_UI_AND_DIAGNOSTICS_REPAIR.md`: `62760d1b1dff30a2ea5d30f477923cfc96c9e4011d7a3ae123928cc8e0e8b11a`
6. `STAGE18_6B0_R2_TEST_COVERAGE_AND_FAILURE_INJECTION.md`: `43942e8f9f165a8ea0b9f8e1ba2d277e58b1139ef1e62db0ca66435a31183184`
7. `STAGE18_6B0_R2_REGRESSION_RESULTS.md`: `402c1e1b0c76654ad01bdc10cd86baaef0646dbb667431ad1af8bce8bf56b9eb`
8. `STAGE18_6B0_R2_FINAL_IMPLEMENTATION_REPORT.md`: 见交付汇总校验值。

**当前已按阶段约束停止执行，等待人工验收及下一步授权决定是否进入 Stage 18.6-B0-R3 独立最终源码审查。**
