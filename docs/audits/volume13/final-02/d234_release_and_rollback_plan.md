# Stage XIII-FINAL-02 (WP-B05 / D234)：v13.0.0 发布与回滚预案（仅草拟，未执行）

状态：`DRAFT_ONLY_NOT_EXECUTED`  
授权约束：`ReleaseAuthorized = false`，`MainModificationAuthorized = false`。本预案仅用于发布前审查，须在获得 GPT 正式发布授权（`RELEASE-MAIN`）后方可执行。

## 1. 发布前强制门禁核对
1. 核验候选分支 `origin/test/xiii-final-02` 最新提交与 `docs/audits/volume13/final-02/sha256_manifest.json` 全部文件哈希一致。
2. 核验受保护主干 `main` 仍精确停留在 `cdd3e45d1823ddfdbcb846e757aca241f2489aa6`，无未授权提交。
3. 核验 `package.json` 版本号更新为 `13.0.0`（仅在正式获批的发布提交中执行，不在本审计分支提前篡改主干）。
4. 核验 `vite build` 产物 `dist/` 无静态资源断链、无 `docs/` 运行时依赖、无 `testFixtureSeal` 生产暴露。

## 2. 正式合并与发布步骤（获批后执行）
1. 在独立洁净工作区从 `origin/main` 拉起发布整合分支，按 `fast-forward` 或审定合并策略合入 `origin/test/xiii-final-02`。
2. 运行发布前最终冒烟：`npm run test:v13-gates`、`npm run test:v13-closure`、`node --import tsx --test src/game/stage_xiii_final_02.test.ts`、`npm run test:save-safety`、`npm run build`。
3. 推送 `main`，创建附注标签 `v13.0.0` 并推送标签，触发既定 GitHub Pages / 静态构建流水线。
4. 线上冒烟验证（桌面 `1440×900` 与移动 `390×844`）：首屏加载、6 槽位读写、V12 既有存档无损迁移、V13 正式入口与大道殿界面、WDCS1 导出导入往返。

## 3. 回滚触发条件与即时回滚步骤
触发条件：线上出现 P0 存档损坏/无法加载、存档体积突破 262,144 B 硬上限、V1–V12 老玩家境界/数值异常、或首屏崩溃。

1. **代码与部署回滚**：在 `main` 上执行非破坏性 `git revert`（或将 Pages 发布源回切至上一个已验证构建 `cdd3e45d1823ddfdbcb846e757aca241f2489aa6`），严禁 `git push --force`。
2. **玩家存档保护**：V13 命名空间位于 `GameState.volume13` 独立字段且具备进入前 WDCS1 自动备份；回滚后 V1–V12 既有字段完全不受影响，已备份玩家可通过 6 槽位备份或 WDCS1 恢复。
3. **标签处置**：若 `v13.0.0` 已对外发布，不覆盖既有标签，后续修复以 `v13.0.1` 递增发布并附事后复盘报告。
