# Stage 18.6-B0｜编译、构建与专项测试验证结果报告（Test Results）

## 1. 全量校验执行记录

> 所有测试均在严禁触发 14 个 CSV 覆写回归测试套件的前提下执行，全程采用 `mock localStorage` 进行存储层故障、篡改与生命周期隔离验证。

### 1.1 TypeScript 类型检查与生产构建

- 命令：`npm run lint && npm run build`
- `tsc --noEmit`：退出码 `0`，零错误、零类型告警。
- `vite build`：1770 modules 转换成功，退出码 `0`（产出 `dist/index.html` 与打包资源）。

### 1.2 非 CSV 覆写测试套件全量运行

命令：
```bash
node --import tsx --test \
  src/game/stage18_6b0_save_safety.test.ts \
  src/game/stage18_5b.test.ts \
  src/game/engine.test.ts \
  src/game/globalBalance.test.ts \
  src/game/stage18Audit.test.ts \
  src/game/stage18_3a.test.ts \
  src/game/stage18_3b1.test.ts \
  src/game/stage18_3b1_mod_realm_lock.test.ts \
  src/game/stage18_3b1_v2_1_r1_1_1.test.ts
```

汇总实测输出：

| 汇总指标 | 实测结果 |
| --- | --- |
| 顶层用例/测试总数 | 291 项顶层（含 B0 子测试共 **297** 项实测断言体，1 个 suites 分组） |
| 通过数（`pass`） | **297 / 297** |
| 失败数（`fail`） | **0** |
| 跳过 / 取消（`skipped` / `cancelled`） | **0 / 0** |
| 耗时 | 19,127.59 ms |

## 2. Stage 18.6-B0 专项测试矩阵明细（`src/game/stage18_6b0_save_safety.test.ts`）

单独运行 `node --import tsx --test src/game/stage18_6b0_save_safety.test.ts`：`7 / 7` 全部通过（`pass 7`, `fail 0`）。

| 用例编号 | 测试内容 | 实测结论 |
| --- | --- | --- |
| `9.1` | 正常读写闭环、首次保存键插入序（兼容既有 `stage18_3b3_5` 断言）与字段保留 | PASS |
| `9.2` | 读档/检测零写入保护、`lastSavedAt` 不变量、24h 离线收益防蒸发及防重复结算 | PASS |
| `9.3` | 空串 / 截断 JSON / 非存档对象 / `WDCS1.` 篡改 / 高版本 `999` / 旧版 `v1` 迁移失败 / 越界 `realmIndex` 拦截 | PASS |
| `9.4` | `NOT_CHECKED`、`LOADING`、`CORRUPTED`、`DECRYPT_FAILED`、`RECOVERY_REQUIRED`、沙盒、未初始化、`saveId` 不一致、无效骨架与底层直写熔断 | PASS |
| `9.5` | 先备后写、备份失败中止主覆写、主档写入失败备份保底、主档丢失/损坏恢复、预恢复快照、幂等重复恢复与损坏备份拒写 | PASS |
| `9.6` | `DEV_BACKUP_STORAGE_KEY` 加密信封、`sourceSaveId` 绑定防串档、恶意畸形结构拒绝、正式存档零干扰与旧明文安全迁移 | PASS |
| 回归 | 灵兽大整数 `BigInt`（`1234567890123456789n`）、Mod 境界冻结锁、Boss 冷却、道树与任务经备份恢复无损保持 | PASS |

## 3. 未触及禁区核查

- `git diff --stat -- src/`：仅 `src/App.tsx`、`src/components/ProgressionViews.tsx`、`src/components/TitleScreen.tsx`、`src/game/systems/cdkAndDiagnosticsSystem.ts`、`src/game/systems/saveSystem.ts` 被修改，外加新增测试 `src/game/stage18_6b0_save_safety.test.ts`。
- 历史 23 份已修改 CSV（`docs/reports/STAGE18_3*.csv`）：本阶段测试执行前后文件修改时间（`06:48–06:49 UTC`）及内容完全一致，零新增覆写或重置。
