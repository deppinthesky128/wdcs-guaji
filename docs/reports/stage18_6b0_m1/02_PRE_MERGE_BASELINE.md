# Stage 18.6-B0-M1｜合并前基线与工作区保护核验

## 1. 仓库与分支基线（执行前只读核查）

| 检查项目 | 实测结果 |
|---|---|
| 当前分支（`git branch --show-current`） | `main` |
| 本地 `HEAD`（`git rev-parse HEAD`） | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` |
| 远端 `origin/main`（`git rev-parse origin/main`） | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` |
| 暂存区（`git diff --cached --stat`） | 空（`0` 暂存文件） |
| 审计分支 `test/stage18-6b0-audit` 最新 SHA | `15bea1c4d8928b83893656d42b5690b7f31b6e01` |
| 源码分支 `feature/stage18-6b0-save-safety` 预检 | 本地与远端均不存在，可干净新建 |
| 合并/变基冲突状态 | 无任何未完成合并、变基或冲突 |

---

## 2. 工作区改动分类识别

执行 `git status --short`、`git diff --stat` 与 `git ls-files --others --exclude-standard` 识别结果：

1. **5 个已修改跟踪源码文件（B0+R2 授权范围内）**：
   - `src/App.tsx`
   - `src/components/ProgressionViews.tsx`
   - `src/components/TitleScreen.tsx`
   - `src/game/systems/cdkAndDiagnosticsSystem.ts`
   - `src/game/systems/saveSystem.ts`
2. **1 个未跟踪测试文件（B0+R2 授权范围内）**：
   - `src/game/stage18_6b0_save_safety.test.ts`
3. **23 个历史上已修改的遥测 CSV 文件（受保护历史资产）**：
   - `docs/reports/STAGE18_3*.csv` 中共 23 项（时间戳 `2026-12-02 06:48–06:49 +0000`，即 B0 之前 Stage 18.3/18.4 遗留基线文件；与另外 22 项未改动 CSV 共同构成 45 份受保护 CSV 资产）。
4. **9 个历史未跟踪报告目录（受保护历史/审计报告）**：
   - `docs/reports/stage18_4/`、`stage18_5a/`、`stage18_5b/`、`stage18_5c/`、`stage18_6/`、`stage18_6b0/`、`stage18_6b0_r1/`、`stage18_6b0_r2/`、`stage18_6b0_r3/`。

---

## 3. 工作区隔离与保护策略

为严格遵守“不得执行 `git reset / clean / checkout / restore / stash / add . / add -A`”且不污染 `main` 工作区既有 23 项 CSV 与历史报告目录：
1. 在独立 Git worktree `/tmp/wt-stage18-6b0-source` 从基线 `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` 创建 `feature/stage18-6b0-save-safety`，仅复制并精确 `git add` 上述 6 个授权文件提交并推送。
2. 在独立分离头指针 worktree `/tmp/wt-stage18-6b0-merge` 基于 `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` 执行 `--no-ff` 合并 `feature/stage18-6b0-save-safety`，生成合并提交 `1b8d234ba2595c2e5082911b03821595ec3003a8` 并推送至 `origin/main`。
3. 通过 `git update-ref refs/heads/main 1b8d234ba2595c2e5082911b03821595ec3003a8` 与对已一致的 6 个文件刷新暂存索引同步本地 `main`，全程 0 磁盘文件重写或清理，23 项历史 CSV 及历史报告目录毫发无损。
