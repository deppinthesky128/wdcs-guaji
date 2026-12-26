# Stage XIII-RELEASE-MAIN — 第十三卷·超脱诸世 v13.0.0 正式发布与生产上线审计报告

## 1. 最终发布结论与正式授权状态

- **发布版本**：`v13.0.0`（`package.json` / `src/game/version.ts` / 生产页面徽标一致）
- **最终发布提交（`origin/main` 与 `v13.0.0` 指向）**：`2f5d0d161cd26d621434cf475aceaa0523bdb67c`
- **最终发布树哈希（Tree SHA）**：`dfb9c87fb2dc4c081d61e3514711526b8dfbe38b`
- **正式附注标签对象（`v13.0.0` Tag Object SHA）**：`a33554e9ab665e8cd3e341368552998f2b6272d8`
- **发布前受保护 `main` 基线**：`cdd3e45d1823ddfdbcb846e757aca241f2489aa6`
- **发布前备份分支**：`backup/main-before-volume13-release`（`cdd3e45d1823ddfdbcb846e757aca241f2489aa6`）
- **发布前备份标签**：`backup-main-pre-v13-release`（Tag Object `5017613fc4c5ba5073545e1a1ade9c7fe50e07c5`，指向 `cdd3e45d1823ddfdbcb846e757aca241f2489aa6`）
- **条件授权门禁（D240）**：全部 PRE-PUSH-GATES 通过，正式激活 `v13RuntimeVerified = true`、`fourLayerClosedLoopPassed = true`、`FINAL02Authorized = true`、`ReleaseAuthorized = true`、`MainModificationAuthorized = true`
- **生产部署状态**：GitHub Actions 同步流水线（Run `51987820950`）与 GitHub Pages 部署流水线（Run `51987914841`）均 `completed/success`，线上生产地址 `https://deppinthesky128.github.io/` 桌面端与移动端实测全部通过

## 2. 推送前强制门禁（PRE-PUSH-GATES）核验汇总

| 门禁 | 交付件 | 结果 | 关键验证证据 |
| :--- | :--- | :--- | :--- |
| WP-00 / D235 | `d235_release_baseline_and_immutability.json` | PASS | 远端基线 100% 匹配，Fast-Forward 可行，`v13.0.0` 标签可用，FINAL-02 20 项及前序 25 项历史资产 SHA-256 全量不可变 |
| WP-01 / D236 | `d236_desktop/mobile/six_viewport/timeline.json` | PASS | 真实 `dist/` + 真实 WDCS1 存档经 UI 导入；桌面端 `1440×900`、移动端 `390×844` 及 6 视口全部真实进入 V13（桌面 `bodyTextLen=6585, buttonCount=72`，移动 `bodyTextLen=1852, buttonCount=43`），0 横向溢出，0 控制台/页面报错 |
| WP-02 / D237 | `d237_final_performance_and_regression.json` | PASS | V13 专项测试 **2,400/2,400 PASS**（`test:v13-gates` 2384 + `test:v13-closure` 13 + `stage_xiii_final_02` 3），`test:save-safety` 与 `test:historical-baselines` 全通过，`vite build` 成功，`tsc --noEmit` 0 新增诊断（351 项与父提交完全一致），B33/B34 性能热路径零改动，复用三基线 10 轮数据（中位数均优于旧 `main`） |
| WP-03 / D238 | `d238_legacy_migration_release_safety.json` | PASS | 全新 V1 隔离不解锁 V13；V12 毕业存档与 4 个 V13 检查点往返均在 262,144 B 硬上限内；3 个超限 365 日旧档（1,023,685 / 837,625 / 754,453 B）迁移后分别为 **254,776 B（97.19%，818 项永久证明）**、**248,020 B（94.61%，825 项）**、**241,886 B（92.27%，790 项）**，幂等通过；4 项损坏 WDCS1 安全拒绝；6 独立槽位全部通过 |
| WP-04 / D239 | `d239_final_release_candidate_manifest.json` | PASS | 仅更新版本元数据（`package.json`、`src/game/version.ts`、`TitleScreen.tsx`、`App.tsx`）与 `CHANGELOG.md`，构建产物零 `docs/` 运行时拉取，`REALMS.length === 30` |
| WP-05..08 / D240–D244 | `d240..d244_*.json` | PASS | 备份分支与标签推送核验通过；`main` 严格非强推 Fast-Forward；`v13.0.0` 附注标签推送核验通过；GitHub Pages 双流水线成功且线上实机桌面/移动验收全部通过 |

## 3. 持续保留观测锚点

- **`ANCHOR-XIII-SAVE-CAPACITY-01`**：软目标 196,608 B / 关注 235,930 B / 告警 256,902 B / 硬上限 262,144 B；365 日重度旧档迁移后 254,776 B（低于告警线与硬上限）。
- **`ANCHOR-XIII-PERF-B34`**：B33 中位数 1,241.58 ms（较旧 `main` -23.1%），B34 中位数 229.74 ms（较旧 `main` -23.6%），零性能回退。
- **`ANCHOR-HISTORICAL-BASELINE`**：历史既有测试 `stage18_7_r4_current_realm_breakthrough.test.ts :: R4-GATE-06` 与发布前基线一致，本次发布零新增确定性回退。

## 4. 独立审计归档原则

本报告与 `docs/audits/volume13/release-main/` 全部原始证据（含 `sha256_manifest.json` 与截图）归档于独立分支 `audit/xiii-release-main`，绝不修改已发布的 `main` 分支或 `v13.0.0` 标签。
