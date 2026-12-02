# Stage 18.6-B0-R2｜安全回归测试、静态检查与历史资产验证报告

- **实际基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`

## 1. 静态检查与生产构建验证

| 检查命令 | 执行结果 | 细节说明 |
| --- | --- | --- |
| `npm run lint`（`tsc --noEmit`） | **PASS**（退出码 `0`） | 全仓库零类型与编译错误 |
| `npm run build`（`vite build`） | **PASS**（退出码 `0`） | 1,770 modules 转换成功，产物正常生成（耗时 2.59s） |
| `rg -n "setGameState\(\(prev\)" src/App.tsx` | **PASS** | 全文件唯一保留第 522 行纯时间戳同步三元表达，零副作用 Updater |

## 2. 非 CSV 覆写测试套件全量运行实测

实际执行命令：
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

实测统计：
- 顶层条目：**291**（含 `stage18_6b0_save_safety.test.ts` 共 **299** 项可执行子断言体）
- 通过数：**299 / 299**（`pass 299`）
- 失败 / 取消 / 跳过：**0 / 0 / 0**
- 总耗时：19,107.58 ms
- 未运行列表（严格禁止以免覆盖历史 CSV）：`stage18_3b1_v2*`（不含 `v2_1_r1_1_1`）与 `stage18_3b3_*` 共 14 个 CSV 生成回归套件，绝不将其计入本阶段已运行通过项。

## 3. 原有安全机制 15 项回归对照表

1. 读档绝对零写入（`inspectAndLoadSaveFromStorage`）— **PASS**（`9.2`）
2. 原始 `lastSavedAt` 保留 — **PASS**（`9.2`）
3. 标题页停留不消耗离线时间 — **PASS**（`9.2`）
4. 损坏存档不被自动保存覆盖 — **PASS**（`9.3`, `9.4`）
5. 10 态 `SaveLoadStatus` 正常工作 — **PASS**（`9.3`, `9.4`, `R2-01`）
6. `?autostart=1` 异常状态阻断 — 静态源码核对 `App.tsx:448-450` (`autostart && !initialIsAbnormal ? 'playing' : 'title'`)（浏览器实机跳转未测）
7. `Enter`/`Space` 异常状态保护与对齐 — **PASS**（`R2-02 & R2-05`）
8. 正式存档所有写入入口经过统一熔断（且 `performProtectedResetTransaction` 持并发事务锁）— **PASS**（`9.4`, `R2-01`）
9. 先备份、回读验证，再覆盖主档 — **PASS**（`9.5`）
10. 恢复前保留原始数据（含恢复前快照与崩溃回溯）— **PASS**（`9.5`, `R2-01`）
11. `DEV_BACKUP_STORAGE_KEY` 与正式存档彻底隔离且防损坏复用 — **PASS**（`9.6`）
12. `BigInt` 宠物经验 `1234567890123456789n` 精确往返 — **PASS**（系统回归）
13. `WDCS1` 存档格式与高版本信封兼容识别 — **PASS**（`9.3`）
14. 原版存档与传统明文备份兼容 — **PASS**（`9.6`）
15. Mod ON/OFF 与境界冻结状态恢复保留 — **PASS**（系统回归）

## 4. 历史保护资产 SHA-256 核对（`sha256sum -c`）

- 基线清点列表：`/tmp/b0_r2_baseline_sha256.txt`（覆盖 `docs/reports/STAGE18_3*.csv` 全量、`stage18_4/`、`stage18_5a/`、`stage18_5b/`、`stage18_5c/`、`stage18_6/`、`stage18_6b0/`、`stage18_6b0_r1/`，合计 **103** 项）。
- 整改与全部测试完成后执行 `sha256sum -c /tmp/b0_r2_baseline_sha256.txt --quiet`：退出码 `0`（`checked=103, mismatched=0`）。
