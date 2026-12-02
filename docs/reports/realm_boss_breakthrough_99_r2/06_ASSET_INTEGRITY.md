# Stage 18.7-R2｜历史资产完整性与工作区保护验证

## 1. 动态清点与保护校验结果

- **动态清点结果**：R2 开始前于 `docs/reports/` 下动态检索全部受保护历史资产，合计 **143 项**：
  - 45 份 `STAGE18_3*.csv`
  - 82 份历史阶段报告（`stage18_4` 至 `stage18_6b0_m1`）
  - 8 份 `realm_boss_breakthrough_99` 前置报告
  - 8 份 `realm_boss_breakthrough_99_r1` R1 审查报告
- **哈希完整性校验**：R2 整改并运行全部验证完毕后，再次执行 `sha256sum -c /tmp/r2_protected_assets_sha256.txt --quiet`：
  - **143/143 全部通过，零文件被覆盖、修改或删除**。

---

## 2. 隔离工作区测试资产隔离实录

- 在隔离副本 `/tmp/r2-isolated-after` 运行全量 `npm test` 期间，历史测试确实改写了隔离副本中的 **17 份 `STAGE18_3*.csv`**，验证了 R1/R2 禁止直接在主工作区执行写盘 CSV 测试的必要性。
- **主工作区清理状态**：未对主工作区执行任何 `git reset`、`git clean`、`git checkout`、`git restore` 或 `git stash`；临时 `/tmp/r2-isolated-*` 测试目录在采集统计后已清理，未回拷任何测试生成的 CSV 至主工作区。

---

## 3. 工作区 git 状态核验

- 主工作区保留原有 13 项待审文件（仅按计划进一步更新了 [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)），新增本阶段交付目录 `docs/reports/realm_boss_breakthrough_99_r2/`。
- `git diff --cached --stat` 为空；未发生源码提交、合并或推送 `main`。
