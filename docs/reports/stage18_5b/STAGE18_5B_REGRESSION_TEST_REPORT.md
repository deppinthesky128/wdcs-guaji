# Stage 18.5-B｜回归测试与双端验证报告

- **验证范围**：TypeScript 全量类型检查、Vite 生产构建、Stage 18.5-B 定向单测及 7 个既有无 CSV 写入核心测试套件
- **测试隔离策略**：严禁运行会向 `docs/reports/` 重写 `STAGE18_3*.csv` 的历史遥测导出测试，以确保 23 个 `tracked, M` CSV 文件 100% 保持原状。

---

## 一、构建与全量验证总览

| 验证命令 / 测试文件 | 状态 | 结果明细 | 说明 |
|---|---|---|---|
| `npm run lint` (`tsc --noEmit`) | **PASS** | Exit `0` | 0 类型错误 |
| `npm run build` (`vite build`) | **PASS** | Exit `0` | 生产构建完整通过 |
| 8 个 CSV 安全测试套件合并运行 | **PASS** | **`290 / 290` 通过（0 失败 / 0 跳过）** | 总耗时 `18.47s`（`18469.95ms`） |

### 1.1 已执行且全部通过的 8 个测试套件明细

1. [`src/game/stage18_5b.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_5b.test.ts)（新增，3 项综合测试）：
   - `Stage 18.5-B Test 1 (ISSUE-02)`：验证 R12（含假设 immortal）锁定、R13 灵雾山脉解锁、`getMapCalibrationRealmIndex === 13`、Mod ON/OFF 双模式数值及除目标外其余 121 地图 0 数值偏移。
   - `Stage 18.5-B Test 2 (ISSUE-03)`：验证 `kunpeng_nest.minRealmIndex === 17` 保留、Vanilla 0 改动、Mod ON 过渡基准（`f = 0.35`）、`baiduan_mountain`（R17 × 1.0）及 `beihai_outer`/`kunpeng_core_zone`/`kunpeng_trial_sanctum`/八域（R18/R19）0 偏移，并分别测试初入 `B17_Entry`（0 道树）、`D17_BladeDao` 与 `B17_Mid`（+8 装）的在线 `tickCombat` 与 10 分钟离线 `calculateAndApplyOfflineProgress` 双端通关。
   - `Stage 18.5-B Test 3`：端到端验证 R16 百断山 → R17 鲲鹏巢探索 → R18 炼虚突破全流程畅通、R29 `999×3`、天赋 100% 被动、原著封印/不介入、V11 1000T/5000T 与 R22/R23 Mod 冻结规则完好无损。
2. `src/game/engine.test.ts`（核心引擎、战斗、离线、探索、境界突破全套回归）
3. `src/game/globalBalance.test.ts`（全局境界基准与同境梯度回归，含 `bamboo_forest` 与全局校准矩阵）
4. `src/game/stage18Audit.test.ts`（Stage 18 核心审计回归）
5. `src/game/stage18_3a.test.ts`（Stage 18.3-A 回归）
6. `src/game/stage18_3b1.test.ts`（Stage 18.3-B-1 数值曲线回归）
7. `src/game/stage18_3b1_mod_realm_lock.test.ts`（Scheme B Mod `<=22` / `>=23` 永久冻结全套 15 条回归）
8. `src/game/stage18_3b1_v2_1_r1_1_1.test.ts`（宠物 `activePetId` 防护回归全套 10 条回归）

### 1.2 为保护 23 个 CSV 而主动跳过的 14 个测试套件说明

下列 `package.json` 既有脚本在运行时会直接写入/覆盖 `docs/reports/STAGE18_3*.csv`，经核验其涵盖逻辑与本次地图 Metadata 改动无关（且 `Stage 18.5-A` 已验证这些文件未受污染），因此在本阶段按最高优先级保护要求主动跳过：
- `src/game/stage18_3b1_v2.test.ts`、`src/game/stage18_3b1_v2_1.test.ts`、`src/game/stage18_3b1_v2_1_r1.test.ts`、`src/game/stage18_3b1_v2_1_r1_1.test.ts`
- `src/game/stage18_3b3_1_pet_bigint.test.ts`、`src/game/stage18_3b3_2_pet_curve_catchup.test.ts`、`src/game/stage18_3b3_2_r1_audit.test.ts`、`src/game/stage18_3b3_2_r1_1_audit.test.ts`、`src/game/stage18_3b3_3_pet_scale_model_b.test.ts`、`src/game/stage18_3b3_4_pet_special_rewards.test.ts`、`src/game/stage18_3b3_5_final_acceptance.test.ts`、`src/game/stage18_3b3_5_r1_real_progression.test.ts`、`src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts`、`src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts`

---

## 二、23 CSV 原状核验声明

执行完上述全部构建与 290 条回归测试后，再次逐字节校验 `docs/reports/STAGE18_3*.csv`：
- **结果**：`checked = 23, mismatched = 0`（大小与 SHA-256 与 Stage 18.5-A 报告基准 100% 一致）。
