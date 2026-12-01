# Stage 18.3-B-3-5｜经验曲线与等级求解审计报告（Curve & Solver Audit）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`
- 测试用例：`B35-PHASE3`（[stage18_3b3_5_final_acceptance.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_final_acceptance.test.ts)）

---

## 1. 六类精度语义严格分层（禁止混写）

1. **权威单级 `floor` 公式**：`xpForPetLevelBigInt(L) = floor(Ck * L^pk + 35 * L)`（`10^40` 定点 `BigInt`）。
2. **`L ≤ 10,000` 与 `span ≤ 500` 精确求和**：`EXACT_PET_XP_SPAN_LIMIT = 500` 及段 1 区间直接逐级累加权威 `floor` 公式，误差严格为 `0n`。
3. **大跨度 Euler–Maclaurin (EM) 连续近似**：`L > 10,000` 且跨度大于 500 时采用 `getPetCumulativeXpBigInt` 计算二阶 EM 近似，并与逐级下取整真值存在微观小数残差。
4. **独立 `10^40` 数学 Oracle**：完全脱离 `petXpSystem.ts` 重建的 `oracleSingleLevelFloor(L)` 与 `[1..100,000]` 穷举求和真值基准；超过穷举预算（`L > 100,000`）的历史/超大案例以诚实统计区分，不伪造全量穷举偏差为 `0`。
5. **生产求解器**：`solvePetLevelUpBigInt` / `getPetLevelFromTotalXpBigInt` 使用指数探针 + `MAX_COMPUTABLE_PET_LEVEL`（`Number.MAX_SAFE_INTEGER`）域安全二分 + `MAX_SOLVER_LOCAL_REPAIR_STEPS = 16` 局部修复。
6. **实测跨级偏移与真实 EM 残差**：如实报告近似累计误差与跨级偏移，并完整保留 R1.1 历史跨级证据。

---

## 2. 单级公式、独立 Oracle 与分段连续性实测

- **16 个全量级锚点逐级核验**（`L = 1, 99, 100, 101, 999, 9999, 10000, 10001, 3499999, 3500000, 3500001, 10M, 41.7M, 100M, 1B, MAX_SAFE_INTEGER - 1`）：生产 `xpForPetLevelBigInt(L)` 与独立 Oracle `oracleSingleLevelFloor(L)` **16 / 16 精确相等（误差 `0n`）** 且严格递增。
- **分段连续性**：
  - `L = 9,999 → 10,000` 相对增幅：`0.000154863557`（`~0.0155%`，无跃变断裂）
  - `L = 3,499,999 → 3,500,000` 相对增幅：`4.7999e-7`（`~0.000048%`，连续光滑）
- **小跨度精确求和**：
  - `L = 10,000` 累计：`getPetCumulativeXpBigInt(10000) === oracleCumulativeExact(10000)`（差 `0n`）
  - 跨断点 500 级精确求和：`[10000..10500]` 与 `[3499800..3500300]` 均与独立 Oracle 差 `0n`

---

## 3. EM 近似累计误差与历史跨级偏移证据复核

依据 `B35-PHASE3` 独立 Oracle 实测及 R1.1 历史报告（[STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv)）：

| 保留证据用例 | 实测 EM 累计残差 vs 独立 Oracle | 生产反解 vs Oracle 等级差 | 说明 |
|---|---:|---:|---|
| `SHIFT_EM_AT_10001` | `-1n`（EM=561195559976 vs Exact=561195559977） | 历史输入触发 `+1`；Oracle Exact(10001) 下 `0` | 仅在窄带 `[Exact-1, Exact)` 产生客观 `±1` 级偏移 |
| `BOUND_50000_0` | `+34n` | **`-1` 级** | B-3-5 重新实测确认保留，EM 略高估 34 XP |
| `SHIFT_AT_100000_MIN_BOUNDARY` | `+32n` | **`-1` 级** | B-3-5 重新实测确认保留，EM 略高估 32 XP |

*(历史证据文件未删改或覆盖。)*

---

## 4. 大跨度等级求解器与 16 步有界修复实测

1. `1 → 10,000`、`1 → 41,700,000`、`1.5B → 1.6B`、`Number.MAX_SAFE_INTEGER - 200 → MAX_SAFE_INTEGER - 50`：全部 `verified: true` 精确收敛，无 `1e9` 旧人为限制，全程覆盖 `Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）。
2. `3,500,000` 阈值 `±1` XP：`-1n` 保持 `Lv.3,500,000`，`+1n` 精准升至 `Lv.3,500,001` 且余 `1n`。
3. 探针偏移 `-10` 级（EM 高估回退修复 `10` 步）与 `+10` 级（EM 低估前进修复 `10` 步）：均在 `<= 16` 步内精确收敛。
4. 边界 `= 16` 步：`repairStepsUsed = 16, verified = true`；越界 `> 16` 步（测试偏移 `+21`）：触发 `verified = false, repairBoundExceeded = true`，安全保留 `nextLevel = 100` 与全部可用经验（fail-closed，绝不返回未经验证的跳级）。
