# Stage 18.3-FINAL｜合并后 `main` 全量重跑测试与浏览器 E2E 验证报告

> **证据隔离声明**：本报告严格区分「合并前源测试分支既有验收记录」与「合并入 `main`（Merge Commit `8ee1bb52fb014f7fade871429e4e3a6b9fca2677`）后在 `main` 工作区实际重新执行的验证结果」，绝不将合并前测试分支结果冒充合并后主干结果。

---

## 1. 合并前基线 vs 合并后 `main` 实测对照总表

| 验证项 | 合并前源分支 (`test/stage18-3b1-v2-real-progression` @ `8e99177`) | 合并后主干实测 (`main` @ `8ee1bb52fb014f7fade871429e4e3a6b9fca2677`) | 结论 |
|---|---|---|---|
| TypeScript 类型检查 (`npm run lint` / `tsc --noEmit`) | Exit `0` | **实际重跑 Exit `0`（0 错误）** | **PASS** |
| 生产环境构建 (`npm run build` / `vite build`) | Exit `0` | **实际重跑 Exit `0`（`1767 modules`，耗时 `2.27s`）** | **PASS** |
| 全量自动化测试套件 (`npm test`，21 个测试文件) | `353 / 353 PASS` | **实际重跑 Exit `0`：`tests 353, pass 353, fail 0, skipped 0`（耗时 `238,000.95 ms`）** | **PASS** |
| Chrome Headless 真实浏览器 E2E | R2 阶段通过 | **基于 `main` 构建产物 `dist/` 实际重跑通过（`exceptions: 0, consoleErrors: 0`）** | **PASS** |

---

## 2. 合并后 `main` 工程构建与 21 套自动化测试明细（第 五.1–五.4 节）

在检出 `main`（`HEAD = 8ee1bb52fb014f7fade871429e4e3a6b9fca2677`）后，直接对主干代码执行全量校验：

1. **`npm run lint`（`tsc --noEmit`）**：返回码 `0`，零类型错误。
2. **`npm run build`（`vite v8.4.0`）**：返回码 `0`，成功产出：
   - `dist/index.html`（`1.55 kB`）
   - `dist/assets/index-ibWiHB0d.css`（`140.22 kB`）
   - `dist/assets/index-BbKuGn9a.js`（`2,950.58 kB`）
3. **`npm test`（全量 21 个注册测试文件，共 353 个子测试）**：返回码 `0`，`pass: 353`、`fail: 0`、`cancelled: 0`、`skipped: 0`、`todo: 0`。核心专项覆盖如下：
   - **R29 突破首领击杀门槛专项**（[`src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)）：
     - `B35-R2-01`：`REALMS[29].breakthroughReq.requiredBossCategoryKills` 精确等于 `{ xianzun: 999, xianwang: 999, quasidi: 999 }`，R00–R28 与全部冻结参数零篡改。
     - `B35-R2-02`：边界矩阵（`0 / 1 / 998 / 999 / 1000`）、三项独立 `AND` 校验（任一 `998` 阻断，三项合计 `>= 2997` 但单项 `< 999` 仍阻断）、正式入口 [`attemptRealmBreakthrough`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L533) 全条件联动通过。
     - `B35-R2-03`：新旧存档兼容（`<999`、`998`、`999`、`1000`、`99998`、`99999`、`100000`、已突破 R29 老档）经 JSON、`WDCS1` 加密串与 `localStorage` 往返无损。
     - `B35-R2-04`：`Lv.1 → R28 → 99 波真实首领战（严格遵守 5,400 秒冷却，累计模拟 529,396 秒，累计三类各 999 杀）→ 正式突破入 R29 → 彼岸道境 1..10 与三世铜棺之主通关`，复核 `hashBeforeBreak = bb12bd1201d37f46`、`hashAfterBreak = 54b556d79d32a946`、`finalRealmIndex = 29`。
   - **宠物经验与成长重构全链路专项**（[`stage18_3b3_1_pet_bigint.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_1_pet_bigint.test.ts)、[`stage18_3b3_2_pet_curve_catchup.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_pet_curve_catchup.test.ts)、[`stage18_3b3_2_r1_audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts)、[`stage18_3b3_2_r1_1_audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_1_audit.test.ts)、[`stage18_3b3_3_pet_scale_model_b.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_3_pet_scale_model_b.test.ts)、[`stage18_3b3_4_pet_special_rewards.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_4_pet_special_rewards.test.ts)、[`stage18_3b3_5_final_acceptance.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_final_acceptance.test.ts)、[`stage18_3b3_5_r1_real_progression.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts)、[`stage18_3b3_5_r1_1_evidence_audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts)）：
     - BigInt 十进制持久化、科学计数法精确迁移、超 `10^60 - 1` 持久化 fail-closed 拦截全部通过。
     - 方案 B 经验曲线、`MAX_SAFE_INTEGER` 统一等级域、动态宠物等级上限 `<= state.level`、溢出经验保留与人物升级批量追赶、EM 独立偏差 `0` 级与 16 步修正界全部通过。
     - Model B 宠物四维渐近成长在面板、在线战斗、离线结算三端一致。
     - 普通怪 50% 默认经验与 R29 11 名特殊首领独立 `petXpReward` 在线/离线结算完全等价。
   - **基线引擎、全局平衡、Mod 境界冻结、原著与 V11 保护回归**（[`engine.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts)、[`globalBalance.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/globalBalance.test.ts)、[`stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts)、[`stage18_3a.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3a.test.ts)、[`stage18_3b1_mod_realm_lock.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_mod_realm_lock.test.ts) 等）：全部通过。

> **注**：测试套件执行期间重生成的同名确定性 CSV 产物已立即通过 `git checkout -- docs/reports/STAGE18_3B*` 还原，确保历史阶段报告字节级零改动。

---

## 3. 合并后 `main` 真实 Chrome Headless E2E 验证（第 五.5 节）

基于合并后 `main` 的生产构建产物（`npx vite preview --port 4174 --host 127.0.0.1`）启动真实 `/usr/bin/google-chrome --headless=new`，通过 Chrome DevTools Protocol 完成全链路交互实测：

| 序号 | 浏览器端实测场景 | 实测观测结果 | 状态 |
|---:|---|---|---|
| 1 | 页面正常启动与继续修行进入主界面 | 首屏加载正常，点击「继续修行」正常渲染主视图 | **PASS** |
| 2 | 灵兽图鉴面板：动态等级上限与 BigInt 溢出显示 | 准确渲染 `当前宠物等级上限：Lv.41,700,000`、`Lv.41700000 / 41700000` 与 `已达上限 · 溢出保留` | **PASS** |
| 3 | 宠物出战切换交互 | 点击铁臂猿「携带出战」，导出存档确认 `activePetId === "pet_iron_ape"` | **PASS** |
| 4 | 高境 Mod 永久冻结按钮禁用状态 | 系统设置面板渲染 `已锁定 · Mod永久启用` 且 `disabled === true` | **PASS** |
| 5 | UI 加密存档导出与超大奇数位 BigInt 无损往返 | 点击「导出加密存档」提取 `#save-json-area` 的 `WDCS1.` 密文，解密校验赤炎麒麟经验精确等于 `125000000000000000001n`（末位奇数 `1` 零截断） | **PASS** |
| 6 | R29 突破 UI 在 `998 / 999 / 999` 下的门禁拦截 | 境界修炼面板显示 `998 / 999`，突破按钮 `disabled === true` | **PASS** |
| 7 | UI 加密存档导入 `999 / 999 / 999` 并点击正式突破至仙帝境 | 通过 `#save-json-area` +「导入加密存档」载入后，突破按钮解锁（`disabled === false`），点击「突破至」后 `localStorage` 存档 `realmIndex === 29` 且宠物 `125000000000000000001n` 保持无损 | **PASS** |
| 8 | 运行时异常与控制台错误监控 | `Runtime.exceptionThrown = 0`、`console.error = 0` | **PASS** |
