# Stage 18.3-B-3-5｜全量回归测试、性能与真实浏览器 E2E 报告

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`
- 测试矩阵：[STAGE18_3B3_5_TEST_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_TEST_MATRIX.csv)

---

## 1. 工程与全套自动化检验（18 套 / 343 项用例）

所有历史测试文件均完整保留，零删除、零跳过、零弱化：

| 验证命令 | 覆盖范围 | 实测结果 |
|---|---|---|
| `npm run lint` (`tsc --noEmit`) | 全工程 TypeScript 类型安全检查 | **PASS**（exit 0） |
| `npm run build` (`vite build`) | 生产包全量前端与引擎打包 | **PASS**（exit 0） |
| `npm test` | 全部 18 套测试（含 B1、V2、V2.1、R1/R1.1/R1.1.1、Mod 境界锁、B-3-1、B-3-2、R1/R1.1、B-3-3、B-3-4、B-3-5、GlobalBalance、Stage18Audit、Stage18_3a） | **343 / 343 PASS**（0 fail, 0 skipped, 0 cancelled；耗时 110,377.89 ms） |
| Chrome Headless CDP E2E (`e2e_chrome_b32.mts`) | 浏览器实机加载旧版存档、Lv.150 动态上限渲染、`pet_iron_ape` 从 Lv.99 跃升至 `Lv.107`、溢出 `999999` 保留、点击出战、`WDCS1.` 加密保存 | **PASS**（`exceptions = 0`, `consoleErrors = 0`） |
| Chrome Headless CDP E2E (`e2e_chrome_b35.mts`) | 浏览器实机加载 R29 `Lv.41,700,000` 档、渲染 `41,700,000` 上限与 Model B 面板、`beyond_dao_1` (`8388608000000000000`) 追赶跃升 `Lv.4,877,266`（余 `877918766315`）、铜棺之主溢出 `125000000000000000000` 保留、`WDCS1.` 持久化 | **PASS**（`exceptions = 0`, `consoleErrors = 0`） |

---

## 2. 核心性能回归基准实测（`npm test` 实测 `B35_AUDIT_SUMMARY.perf`）

| 基准项 | 操作规模 | 迭代次数 | 总耗时 (ms) | 单次均值 (µs) | 评估 |
|---|---|---:|---:|---:|---|
| `PERF_BIGINT_SETTLE_100X` | `grantActivePetXpFromKill`（`beyond_dao_10`） | `100` | `572.3363 ms` | `5,723.36 µs` | 单次结算 `< 6 ms`（含 41.7M 等级二分） |
| `PERF_SOLVE_41_7M_100X` | `solvePetLevelUpBigInt`（`Lv.1 → 41.7M`） | `100` | `96.7795 ms` | `967.80 µs` | sub-ms 二分反解，无百万级循环 |
| `PERF_3PETS_CATCHUP_50X` | `catchUpOwnedPetsToPlayerLevel`（3 宠同步追赶） | `50` | `332.0455 ms` | `6,640.91 µs` | 人物升级触发三宠批量追赶 `~6.6 ms` |
| `PERF_MAX_SAFE_INTEGER_20X` | `Number.MAX_SAFE_INTEGER` 域反解 | `20` | `22.3505 ms` | `1,117.53 µs` | 极限整型域稳定 `~1.1 ms/op` |
| `PERF_MODEL_B_10000X` | `computePetBonuses`（`Lv.41.7M, T3`） | `10,000` | `8.5217 ms` | `0.852 µs` | 纯 `O(1)` 纳秒级公式计算 |
| `PERF_RESOLVE_REWARD_10000X` | `resolvePetXpReward`（铜棺之主） | `10,000` | `12.7508 ms` | `1.275 µs` | 纯 `O(1)` 奖励解析 |
| `PERF_DERIVED_STATS_10000X` | `computeDerivedStats`（全套人物+宠物汇总面板） | `10,000` | `3,848.7809 ms` | `384.88 µs` | 单次全量属性汇算 `~0.38 ms` |
