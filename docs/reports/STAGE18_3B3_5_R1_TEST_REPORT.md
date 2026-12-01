# Stage 18.3-B-3-5-R1｜完整测试执行与验证报告

- 校验日期：2026-12-01
- 工作分支：`test/stage18-3b1-v2-real-progression`
- R1 起始基线：`52455837519902f66c8fec7a7190254f3ecc9d35`（Stage 18.3-B-3-5）
- 冻结主干：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`

---

## 1. 静态检查与构建验证

| 检查项 | 命令 | 结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS (exit 0)** |
| Vite 生产包构建 | `npm run build` | **PASS (exit 0)** |

---

## 2. 全量单元测试回归（19 个测试文件 / 346 项子测试）

- 执行命令：`npm test`
- 执行结果：**`tests: 346, pass: 346, fail: 0, skipped: 0, exit 0`**（总耗时 `145,756.89 ms`）。
- 历史基线保护：运行 `npm test` 期间重新生成的历史 B-3-1 / B-3-2 / B-3-3 / B-3-4 / B-3-5 CSV 已逐文件 `git checkout --` 还原，历史基线提交中的原文件与原断言 **0 字节篡改**。

### R1 新增独立测试文件明细

- 文件路径：[`stage18_3b3_5_r1_real_progression.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts)
- 子测试结果：

| 测试编号 | 测试内容 | 结果 | 核心度量 |
|---|---|---|---|
| `B35-R1-01` | 审计原 B-3-5 72 组构筑并重标为 `SYNTHETIC_PRESEEDED_BENCHMARK`（不改写原 CSV） | **PASS** | `b35Original72Reclassified = 72` |
| `B35-R1-02` | 零注入 `Lv.1 → R23..R27` 真实推进（主动携宠实战、正式升级与加点、`tickCombat` 击杀、BigInt 账本） | **PASS** | 5 个真实边界全通（`pet_bamboo_hound` Lv.733→5,031） |
| `B35-R1-03` | 零注入 `R28 Q1..Q10` 闭环 + `R28 → R29` 99,999 冻结壁垒实测 + `PARTIALLY_GAMEPLAY_DERIVED` `end_xiandi_1..10 → end_jidao_1..10 → beyond_dao_1..10 → Copper Coffin` + 三流派对照 + 双端同构 + V11/Mod 隔离 | **PASS** | 累计 `443` 笔击杀 100% BigInt 守恒；`beyond_dao_1..10` 10/10；三世铜棺 `true`；R29 双端 `true` |

---

## 3. Chrome Headless 真实浏览器 E2E 测试（0 异常 / 0 console.error）

| E2E 剧本 | 测试目标 | 核心浏览器 DOM 与密文存档实测断言 | 异常 / 控制台错误 |
|---|---|---|---|
| B-3-2 E2E | 动态上限 & 历史溢出追赶 | DOM 呈现 `当前宠物等级上限：Lv.150`、`Lv.120 / 150`、`Lv.150 / 150`、`已达上限 · 溢出保留`；`pet_iron_ape` 追赶至 `Lv.107 (rem="29313")`；切宠后持久化 `WDCS1.` 密文并回读一致 | `0 / 0` (**PASS**) |
| B-3-5 E2E | 超大数值 + R29 `1.25e20` + 41.7M 上限 | DOM 呈现 `Lv.41,700,000`；`pet_iron_ape` 自 Lv.1 `8388608000000000000n` 追赶至 `Lv.4,877,266 (rem="877918766315")`；`pet_flame_qilin` 溢出保留 `125000000000000000000`；切换出战保存 `WDCS1.` 一致 | `0 / 0` (**PASS**) |
| B-3-5-R1 E2E | 零注入真实成长存档接入浏览器 | 从 `Lv.1` 经真实 `tickCombat` ×18 + `claimQuestReward` + `checkAndGrantPets` + `calculateAndApplyOfflineProgress(3600s, 2011杀)` 合法养成 `Lv.14` 人物与 `pet_bamboo_hound Lv.10 (rem="1561")`；浏览器加载并渲染 `Lv.10 / 14`，UI 点击 `取消出战` 转为 `携带出战` 并经 `beforeunload` 写入 `WDCS1.` 密文回读验证一致 | `0 / 0` (**PASS**) |

---

## 4. R1 新增交付物清单（8 项全数齐备）

1. [`stage18_3b3_5_r1_real_progression.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts)（及 [`package.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/package.json) `test` 注册）
2. [`STAGE18_3B3_5_R1_SOURCE_AUDIT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_SOURCE_AUDIT.md)
3. [`STAGE18_3B3_5_R1_REAL_PROGRESSION_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_REAL_PROGRESSION_REPORT.md)
4. [`STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv)
5. [`STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv)
6. [`STAGE18_3B3_5_R1_BUILD_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_BUILD_MATRIX.csv)
7. [`STAGE18_3B3_5_R1_COMBAT_REGRESSION.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_COMBAT_REGRESSION.md)
8. [`STAGE18_3B3_5_R1_TEST_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_TEST_REPORT.md) 与 [`STAGE18_3B3_5_R1_FINAL_ACCEPTANCE_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_FINAL_ACCEPTANCE_REPORT.md)
