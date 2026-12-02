# Stage 18.6-B0-R2｜仓库基线与受控整改范围说明（Baseline & Scope）

## 1. 仓库与基线核验

| 检查项 | 预期值 | 实测结果 |
| --- | --- | --- |
| 当前分支 | `main` | `main` |
| 当前 `HEAD` SHA | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` |
| `origin/main` SHA | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` |
| R1 报告归档分支及最新提交 | `test/stage18-6b0-audit` (`dfae102b0924b5b29ecbbb960535139ed0e40a25`) | 完全一致 |
| 暂存区状态（`git diff --cached --stat`） | 空 | 空（0 个暂存文件） |
| 历史保护资产基线 | 103 项（CSV + `stage18_4..stage18_6b0_r1`） | `/tmp/b0_r2_baseline_sha256.txt` 验证 `mismatched=0` |

## 2. 本阶段修改文件与函数清单（保留并增强全部 B0 工作）

| 文件路径 | R2 后 SHA-256 | 关键函数与变更规模 |
| --- | --- | --- |
| `src/game/systems/saveSystem.ts` | `25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5` | `performProtectedResetTransaction`、`guardedSaveGameToStorage`、`trySaveGameToStorage`、`inspectSaveBackup`、`inspectAndLoadSaveFromStorage`、`recoverSaveFromBackup`、`getFullPreRecoveryRawPayload`（`1473` 变更行 vs HEAD） |
| `src/game/systems/cdkAndDiagnosticsSystem.ts` | `9e4528e73efb6df601929aceed596d59cb52b93c6da08a21158bf5a1fdd5a960` | `inspectSandboxBackupRaw`、`saveSandboxBackup`、`restoreSandboxBackup`、`hasSandboxBackup`（`236` 变更行 vs HEAD） |
| `src/App.tsx` | `9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4` | `executeProtectedReset`、`persistIfFormal`、`applyStateAction`、`mutateGame`、离线与 10Hz 定时 Effect、`handleImportJson`、`handleSandboxAction`、`onResetSave`（`940` 变更行 vs HEAD） |
| `src/components/TitleScreen.tsx` | `02f494ad2a834dc2516ac16745642725d44269ceb39c8213f0a3b1a65b5db7dd` | `resolveTitleScreenKeyAction`、`buildDiagnosticRawInfo`、完整异常原始载荷导出、二次确认失败提示（`325` 变更行 vs HEAD） |
| `src/components/ProgressionViews.tsx` | `b90fc44d50a7a758829c11bcafeb24a3e0523ebc3096270f80c79337c55f5699` | 手动保存按 `onManualSave()` 实际返回值渲染提示（保持 B0 变更 `13` 行） |
| `src/game/stage18_6b0_save_safety.test.ts` | `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed` | 9 个专项测试与故障注入组（新增 `R2-01`、`R2-02`/`R2-05`、`R2-04`、`corruptReadbackOnKeys`、`WDCS1` 高版本信封） |

## 3. 安全范围遵守情况

- 未修改任何与单存档保护无关的游戏规则、战斗公式、境界突破条件、掉落率、宠物成长公式、Mod 原著隔离边界或六槽位结构。
- 未执行 `git reset`、`clean`、`checkout`、`restore`、`stash`、`add`、`commit`、`push` 或 `merge`，所有工作区源码/测试保持在未提交状态，等待 **Stage 18.6-B0-R3** 独立终审与人工授权。
- 本报告不把 R2 自测等同于 R3 独立终审通过。
