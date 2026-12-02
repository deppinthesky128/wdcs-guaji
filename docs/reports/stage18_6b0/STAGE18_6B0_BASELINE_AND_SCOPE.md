# Stage 18.6-B0｜仓库基线与改造范围声明（Baseline & Scope）

## 1. 仓库基线核验

| 检查项 | 实测结果 |
| --- | --- |
| 目标仓库 | `deppinthesky128/wdcs-guaji` |
| 当前分支 | `main` |
| 本地 `HEAD` SHA | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` |
| 远端 `origin/main` SHA | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（完全同步） |
| 历史报告归档提交 | `origin/test/stage18-6-audit`（`d65d5db9d8e1135ea4f6baa685fc0e6fba374c19`） |
| CSV 基线保护 | 工作区原有的 23 个 Stage 18.4 已修改 `STAGE18_3*.csv`（mtime `2026-12-02 06:48–06:49 UTC`）在本阶段全程零改写、零重置 |

## 2. 本阶段修改范围清单

仅修改单存档安全加固与数据保护直接相关的 5 个源码文件，并新增 1 个隔离专项测试与 1 套验收报告目录：

| 文件路径 | 变更性质 | 核心职责 |
| --- | --- | --- |
| `src/game/systems/saveSystem.ts` | 修改 | 只读检测状态机 `inspectAndLoadSaveFromStorage`、`SaveLoadStatus`、异常区分、`guardedSaveGameToStorage` 熔断器、滚动主备安全写入顺序与 `recoverSaveFromBackup` 恢复能力 |
| `src/game/systems/cdkAndDiagnosticsSystem.ts` | 修改 | `DEV_BACKUP_STORAGE_KEY` 结构化加密信封与 `sourceSaveId` 绑定隔离、废除不安全 `JSON.parse` 裸强转 |
| `src/App.tsx` | 修改 | 启动改用 `inspectAndLoadSaveFromStorage`、统一经 `guardedSaveGameToStorage` 持久化的 `persistIfFormal`、新增 `pagehide` 监听、`?autostart=1` 异常阻断、沙盒与恢复接线 |
| `src/components/TitleScreen.tsx` | 修改 | 异常存档保护横幅、本地备份一键恢复、原始数据诊断片段复制、二次确认重开、`Enter`/`Space` 快捷键锁定 |
| `src/components/ProgressionViews.tsx` | 修改 | 「立即保存」按钮改为真实读取 `onManualSave()` 返回值，避免拦截或失败时误报成功 |
| `src/game/stage18_6b0_save_safety.test.ts` | 新增 | Stage 18.6-B0 独立 `mock localStorage` 安全性与回归测试套件 |
| `docs/reports/stage18_6b0/*` | 新增 | 本阶段 7 份正式工程验收报告 |

## 3. 范围禁区与边界遵循确认

- **未实现六槽位架构或 UI**：未引入 `wudao_changshenglu_slots_index_v1`、`slot_v1_*` 或多角色槽位选择弹窗，仅以内部 `saveLoadStatus` / `SAVE_BACKUP_STORAGE_KEY` 为后续 Stage 18.6-B1 保留无缝兼容性。
- **未改动密文格式与数值系统**：未改动 `WDCS1.` ChaCha20+HMAC-SHA256 协议，未改动离线结算数值公式、战斗/境界/装备/宠物/V11 规则，未改动 23 份历史 CSV 及 `docs/reports/stage18_4..18_6/` 目录。
- **未执行任何 Git 写操作**：全程未执行 `git commit`、`push`、`merge`、`reset`、`checkout`、`clean`、`stash` 或 `restore`。
