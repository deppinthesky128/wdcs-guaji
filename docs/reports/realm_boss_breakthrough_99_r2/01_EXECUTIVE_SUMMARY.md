# Stage 18.7-R2｜突破机制测试契约整改与完整回归 · 执行摘要

## 1. 阶段任务与基线核验

- **任务名称**：`Stage 18.7-R2｜突破机制测试契约整改与完整回归`
- **工作区**：`/home/antigravity/deppinthesky128/wdcs-guaji`
- **当前分支 / `HEAD` / `origin/main`**：`main` -> `1b8d234ba2595c2e5082911b03821595ec3003a8`（暂存区为 `0`）
- **前置审计分支核验**：
  - `test/realm-boss-breakthrough-99-audit`（local & `origin`）：`af3082315423e2d68628617580d6e5804ae97370`
  - `test/realm-boss-breakthrough-99-r1-audit`（local & `origin`）：`116a867fb722581d860f55a13fe4932524ea42ce`
- **唯一修改源码文件**：[stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)（说明：R1 报告提示路径误写为 `src/game/systems/...`，实际仓内路径位于 `src/game/`）。

---

## 2. 本次整改完成情况

| 项目 | 整改前状态 | 整改后状态 | 证据类型 |
|---|---|---|---|
| `R1-ISSUE-01` 第一处（`B35-R2-01`：`REALMS[0..28]` 断言） | FAIL（R23 报 `zhenxian: 99 !== undefined`） | **PASS**（按 R00–R22 无门槛 / R23–R28 99 杀 / R29 999x3 分组精确校验） | `[本次实际执行]` |
| `R1-ISSUE-01` 第二处（`B35-R2-03` §6.1：6 键存档对比） | FAIL（多出 `zhenxian/jinxian/taiyi/daluo`） | **PASS**（校验完整 10 键、键集合、安全整数、图鉴 `Math.max` 回填与幂等性） | `[本次实际执行]` |
| `R1-ISSUE-01` 第三处（`B35-R2-03` §6.4：极老档迁移 6 键） | FAIL（迁移返回 10 键全 0） | **PASS**（覆盖缺失字段、部分键、老高值保留、正常怪/未分类 Boss 隔离、脏值归 0 不破境、幂等、Pet BigInt 及加密往返） | `[本次实际执行]` |
| 生产源码冻结（124 项生产源码与构建配置） | SHA-256 快照建立 | **124/124 零差异** | `[本次实际执行]` |
| 历史受保护资产（143 项 CSV 与历史报告） | SHA-256 快照建立 | **143/143 零差异**（隔离运行未污染主工作区） | `[本次实际执行]` |

---

## 3. 核心验证数字摘要与新发现问题

- **`npm run lint` (`tsc --noEmit`)**：**PASS**（退出码 0）。
- **`npm run build` (`vite build`)**：**PASS**（1771 modules，`3.48s`）。
- **主工作区 9 套无 CSV 写入测试套件**：**304 tests / 1 suite / 304 pass / 0 fail**（`25551.87 ms`），其中 [engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts) 与 [stage18_3b1_mod_realm_lock.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_mod_realm_lock.test.ts) 全绿。
- **隔离工作区完整 `npm test`（21 个测试文件）实测**：
  - 整改前：370 tests -> 354 pass, 16 fail
  - 整改后：**370 tests -> 356 pass, 14 fail, 0 skipped, 0 cancelled**（`72792.82 ms`），且在隔离区覆写了 17 份历史 `STAGE18_3*.csv`。
  - 已修 `B35-R2-01`、`B35-R2-02`、`B35-R2-03` 全部转为 **PASS**。
- **新发现问题**：
  1. **`R2-NEW-01`（P2 / 全量回归阻断）**：隔离运行 `npm test` 暴露 13 个依赖 Stage 18.3 顺序推演器（[stage18_3b1_v2_runner.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L1517) 与 [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L902)）的测试失败（含 [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts#L654) 的 `B35-R2-04`），原因为新游戏规则在 `R22 -> R23` 增加了 99 次真仙级首领击杀门槛，而历史自动化推演器仍沿用旧版直接尝试突破逻辑；因 Stage 18.7-R2 严禁扩大到重写历史 Stage 18.3 推演器与修改历史 CSV 基线，本阶段保持未动。
  2. **`R2-HIST-01`（历史无关遗留）**：[stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts#L402-L405) 失败（Node 下无 `localStorage` 时 `saveGameToStorage` 先返回 `'localStorage_unavailable'` 而非 `'pet_level_exceeds_max_safe_domain'`），系 Stage 18.6-B0 前期基线遗留，与本机制无关。

---

## 4. R2 总结论

**最终结论：`CONDITIONAL PASS`（`R1-ISSUE-01` 三处十分类测试契约断言已全部彻底修复且生产源码零变更；但全量 `npm test` 受 `R2-NEW-01` 影响仍为 `356 pass / 14 fail`，须待后续验收评估决定是否授权更新或隔离历史 Stage 18.3 时间线推演测试）。**
