# Stage 18.3-A：全量回归测试、构建与端到端检查报告

- **日期**：2026-11-30
- **总结果**：**247 / 247 自动化测试全部通过，`tsc --noEmit` 零错误，`vite build` 成功，无头 Chrome (`1440×900`) 运行零报错**

---

## 一、自动化测试矩阵汇总 (`npm test`)

执行命令：`node --import tsx --test src/game/engine.test.ts src/game/globalBalance.test.ts src/game/stage18Audit.test.ts src/game/stage18_3a.test.ts`

| 测试套件 | 测试数量 | 通过 | 失败 | 跳过 | 覆盖内容 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| [`engine.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts) | `221` | `221` | `0` | `0` | 原版玩法 + V1–V10 + V11-R1 + V11-R2 核心与侵蚀边界（含 Test 215/219/221） |
| [`globalBalance.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/globalBalance.test.ts) | `10` | `10` | `0` | `0` | Group A（5 项）+ Group B（5 项含 Stage F `<= 5%` 误差与隔离保护） |
| [`stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts) | `11` | `11` | `0` | `0` | Stage 18（1–5）+ Stage 18.1（6–7）+ Stage 18.2（8–11） |
| [`stage18_3a.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3a.test.ts) | `5` | `5` | `0` | `0` | Stage 18.3-A P0 批量升级（A–O）+ P1 禁 0HP 复活、离散时序/爆发一致性、24h 长挂机性能 |
| **合计** | **`247`** | **`247`** | **`0`** | **`0`** | **全量耗时 `10.94s`（相比修复前 `57.29s` 缩短 80.9%）** |

---

## 二、编译构建与无头浏览器 E2E 检查

| 检查项 | 执行命令 / 方式 | 结果 | 关键观测指标 |
| :--- | :--- | :---: | :--- |
| TypeScript 静态类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS (exit 0)** | 零类型错误 |
| 生产包构建 | `npx vite build` | **PASS (exit 0)** | `1766 modules`、`dist/assets/index-DhgOReju.js` (`2,903.53 kB`, gzip `842.34 kB`)，耗时 `2.21s` |
| 无头 Chrome E2E (`1440×900`) | 静态托管 `dist/`，测试标题页加载与点击 `开启江湖` 进入游戏 | **PASS (exit 0)** | 页面正常渲染主界面（`武道长生录`、`凡人武侠界`、`角色等级 Lv.1 EXP 0 / 110`），`console.error = 0`、`exceptionThrown = 0` |

---

## 三、红线保护专项核验

1. **数值与配方/掉落零改动**：未改动任何怪物/Boss 属性（含 `v11_boss_source_reflection` `1000T HP`、`v11_boss_beginningless_shadow` `5000T HP`、15 只 V11 诡异实体与 `0.72` 系数）、装备属性、品质/强化倍率、掉落率及 `noPity` 规则、R29 `99,999` 击杀门禁、超界丹机制。
2. **境界与原著锁完整保留**：保留 R00–R29 30 境界，`anlan`/`yutuo`/仙王/尸骸真身不可挑战及 `aboveHeavensSealed`、`ultimateCoreDeepSealed`、`canonUltimateTrueBodiesUntouched` 等原著保护锁完整有效。
3. **测试改动审计**：[`stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts) 仅经用户授权调整了 Test 7 Step 1 与 Test 10 中依赖“0HP 初始药水复活漏洞”的 R28 断言；全部 236 项前期历史与 V1–V11/R17/R29 测试（含 Test 215）断言零放宽。
