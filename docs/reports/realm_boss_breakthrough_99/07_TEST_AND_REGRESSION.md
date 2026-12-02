# 测试执行结果、回归验证与历史资产保护记录

## 1. `package.json` 测试安全审查

根据工程安全规定只读检查 `package.json`（零修改）：`npm test` 串联执行 21 个测试脚本，其中经 `rg -l "writeFile|\.csv"` 识别有 14 个阶段测试会写覆盖 `docs/reports/STAGE18_3*.csv`。为保护全部受保护历史 CSV 不受污染，主工作区严格禁止执行该 14 个 CSV 写入测试，仅完整运行其余经核查零文件写入的 **9 套测试套件（含 `engine.test.ts` 与 B0 安全套件）**。

---

## 2. 本次执行结果汇总表

| 检查项目 | 执行范围 | 实际结果 |
|---|---|---|
| `npm run lint`（`tsc --noEmit`） | 全仓库 TypeScript 源码与测试 | **PASS**（exit 0，0 报错） |
| `npm run build`（`vite build`） | 全量前端构建 | **PASS**（exit 0，1771 modules，2.29s） |
| `npm test`（安全隔离集） | 9 套非 CSV 写入测试套件完整运行 | **部分执行（9/22 套件）：304 / 304 PASS**（`fail 0`, `cancelled 0`, `skipped 0`, `19265 ms`）；其余 14 个历史 CSV 写入脚本为保护资产未运行 |
| 分类解析测试（`R22-R28 10.1`） | `engine.test.ts` | **PASS**（非 Boss、显式优先、5 原版兜底、Mod 22–29 映射、未知/非法边界、原版隔离、原著保护契约、10 中文标签） |
| 突破门槛与 UI 测试（`R22-R28 10.2`） | `engine.test.ts` + React SSR | **PASS**（R23–R28 0/98/99/100 边界、他类 999 隔离、原条件不可绕过、突破不归零、React SSR 进度与指引按钮、R29 `999×3` 完整保留） |
| 双模式可达性测试（`R22-R28 10.3`） | `engine.test.ts` | **PASS**（Vanilla & Mod ON 下 R22–R27 共 12 个境界×模式组合全有合法可刷且无未来境界依赖的 Boss） |
| 在线离线一致性测试（`R22-R28 10.4`） | `engine.test.ts` | **PASS**（在线单杀/败退 0 增/普怪 0 增/冷却防重、在线 10 次 vs 离线 10 次同源一致、离线重复结算防重、多 Boss `30+40+29=99` 累计突破） |
| 老存档迁移与回归测试（`R22-R28 10.5 & 10.6`） | `engine.test.ts` + B0 + Mod Freeze | **PASS**（新档 0 值、缺键/半缺键、大于/小于/等于图鉴回填、普怪过滤、二次加载幂等、坏值消毒、BigInt 宠物、R22 Mod 切换守恒与 R23 冻结、`stage18_6b0_save_safety.test.ts` 9/9） |
| 受保护历史资产 SHA-256 | 全部历史 CSV 与已归档阶段报告 | **`127 / 127` SHA-256 一致**（`SAFE_TESTS_AND_ASSETS_OK`），0 缺失、0 修改 |

> 注：经排查确认，历史 Stage 18.3 测试文件 `src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts`（属于被保护跳过的 14 套 CSV 写入测试之一）中，除 L163 处因 10 分类类型扩展已同步补全测试夹具键以保证全局 `npm run lint` 通过外，其原有 L296“断言 R23–R28 不含 `requiredBossCategoryKills`”与 L498“断言仅返回 6 键”系 Stage 18.3 历史旧规格断言，在本阶段未运行该 CSV 测试脚本。
