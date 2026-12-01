# Stage 18.3-B-3-5-R2｜全量测试与浏览器端到端验证报告

- 校验分支：`test/stage18-3b1-v2-real-progression`
- R1.1 基线：`930c6bb881a038ff40b1716919d05ae111f6350c`
- 冻结主干：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`

---

## 1. 静态检查与生产构建

| 检查项 | 执行命令 | 结果 | 耗时 / 备注 |
|---|---|---|---|
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS (exit 0)** | 0 errors |
| Vite 生产打包 | `npm run build` (`vite build`) | **PASS (exit 0)** | 1,767 modules, built in `2.57s` |

---

## 2. 全量自动化测试套件（`21` 个测试文件 / `353` 项子测试）

- 执行命令：`npm test`
- 完整结果：**`tests: 353, pass: 353, fail: 0, skipped: 0, cancelled: 0`（总耗时 `258,804.85 ms`）**
- 历史保护：全量 B-3-1 至 B-3-5 及 R1、R1.1 测试全部保留未删改、无一弱化并 100% 通过；运行过程中重新输出的既有历史 CSV 已通过 `git checkout --` 逐一还原，确保历史交付物零覆盖。

### R2 新增测试明细（[`stage18_3b3_5_r2_realm_breakthrough.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)）

| 用例 ID | 验证内容 | 状态 | 耗时 (`ms`) | 核心断言 |
|---|---|---|---:|---|
| `B35-R2-01` | R29 门槛调整范围、R00–R28 零变动与冻结参数完好校验 | **PASS** | `4.00` | `xianzun/xianwang/quasidi === 999`；`REALMS[0..28]` 零门槛；配方 `99999`、R29 特殊宠物经验与 V11 1000T/5000T 完好 |
| `B35-R2-02` | `0/1/998/999/1000` 边界、三类独立矩阵与 `attemptRealmBreakthrough` | **PASS** | `60.01` | 独立性矩阵全通；未达标零扣资源；`999×3` 正式入 R29；重复调用安全拦截；Mod 锁完好 |
| `B35-R2-03` | `<999`、`998..100000`、已突破 R29 旧档及 JSON/`WDCS1.`/`localStorage` 往返 | **PASS** | `107.90` | 全部计数值零丢失、超过 `999` 原样保留不回退、缺字段旧档安全迁移 |
| `B35-R2-04` | Lv.1→P7(R28)→`999×3` 真实击杀（含 `5400s` 冷却/离线冷却校验）→ 突破 R29 → 终局/宠物/Mod/原著/V11 回归 | **PASS** | `93,506.74` | `2,965` 笔账本记录（`2,962` 在线 + `3` 离线），`99` 波次 `529,396s` 冷却，成功破境入 R29 并通关三世铜棺之主，麒麟 `Lv.30,424,296` |

---

## 3. Chrome Headless 真实浏览器 E2E 实测

- 浏览器：`Google Chrome 158.0.8127.36` (`--headless=new`, `vite preview` 端口 `4173`)
- 验证场景与 DOM/存档断言：
  1. **场景 1（`998 / 999 / 999` 拦截态）**：导入 `WDCS1.` 密文存档进入【境界修炼】界面，DOM 精确渲染 `诛灭仙尊级首领 未达标 · 998 / 999`、`诛灭仙王级首领 已达成 · 999 / 999`、`诛灭准仙帝级首领 已达成 · 999 / 999`，【突破至 仙帝】按钮 `disabled === true`。
  2. **场景 2（`999 / 999 / 999` 达标突破态）**：导入达标 `WDCS1.` 密文存档，【突破至 仙帝】按钮 `disabled === false`；真实点击触发突破后 DOM 切换至仙帝（独断万古 / R29），读取浏览器 `localStorage` 写回的 `WDCS1.` 密文解码确认 `realmIndex === 29`。
- 异常与错误统计：**`exceptions = 0`, `consoleErrors = 0`**（**PASS**）。
