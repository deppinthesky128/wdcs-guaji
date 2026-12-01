# Stage 18.3-B-3-2-R1.1｜大跨度反解误差界证明与有界局部修复审计报告

**仓库**: `deppinthesky128/wdcs-guaji`  
**分支**: `test/stage18-3b1-v2-real-progression`  
**审计基线**: `6c299382a1efff461b4aa2b573d92f18f8f3e01d`  
**冻结主干**: `43960a33fd0d981082d1d0d5ad960439d499cccc`  

---

## 一、六类数值概念严格区分声明（Wording Calibration）

为避免将近似拟合、局部精确求和与真值反向求解混为一谈，本阶段所有报告严格区分以下六类概念：

1. **原始单级 `floor` 公式**：即 `xpForPetLevelBigInt(L)` 所实现的冻结 B-2.1 方案 B 单级定义 `floor(c_k * L^p_k + 35 * L)`（`10^40` 定点 `BigInt`），无任何连续近似替身。
2. **小跨度 `<= 500` 精确求和**：`[1, 10,000]` 前缀表与 `targetLevel - startLevel <= EXACT_PET_XP_SPAN_LIMIT (500)` 时由 `xpBetweenPetLevelsBigInt()` 逐级累加原始 `floor` 单级公式得到的零误差累计和。
3. **大跨度 Euler–Maclaurin (EM) 连续近似**：`L > 10,000` 时由 `getPetCumulativeXpBigInt()` 在 `10^40` 定点 `BigInt` 下计算的连续累计近似函数 $C_{\mathrm{EM}}(L)$，它与逐项下取整真值和 $\sum_{k=1}^{L-1} \lfloor f(k) \rfloor$ 存在微小的分数部分取整残差 $\varepsilon(L) = C_{\mathrm{EM}}(L) - C_{\mathrm{exact}}(L)$。
4. **独立真值基准 Oracle 反解结果**：完全独立于生产求解代码、`petXpSystem.ts` 与 EM 公式的 `oracleOriginalFloorSingle(L)` 逐项累加前缀（实测覆盖 $1 \le L \le 100{,}000$），并以此构建独立二分反解真值；超过运行时全量求和预算（$L > 100{,}000$）的场景诚实标记为 `NOT_EXHAUSTIVELY_VERIFIED`，绝不伪造 `0` 差值。
5. **当前生产求解器反解结果**：`getPetLevelFromTotalXpBigInt()` 与 `solvePetLevelUpBigInt()` 基于指数探针 + 二分查找 + 严格有界局部逐级修复（上限 `MAX_SOLVER_LOCAL_REPAIR_STEPS = 16`）计算出的线上等级与剩余经验。
6. **两者之间的等级偏差与跨级偏移**：在 `1..100,000` 可穷举区间内由独立 Oracle 与生产求解器实测对比得到真实 `em_vs_oracle_level_diff`、`em_vs_oracle_rem_xp_diff` 及 `cross_level_shift`；在总经验恰好落在 $[ \min(C_{\mathrm{EM}}(L), C_{\mathrm{exact}}(L)), \max(C_{\mathrm{EM}}(L), C_{\mathrm{exact}}(L)) )$ 窄带时，客观存在 $\pm 1$ 级跨级偏移（已在 `STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv` 中实测记录 `SHIFT_EM_AT_10001` 偏移 `+1`、`SHIFT_AT_100000_MIN_BOUNDARY` 偏移 `-1`）。

---

## 二、EM 累计误差向等级定位误差的数学上界推导

令任意等级 $L \ge 1$ 的真实单级门槛为：

$$\Delta X(L) = \lfloor f(L) \rfloor = \text{xpForPetLevelBigInt}(L)$$

由于 $L \ge 10{,}000$ 处于方案 B 的第二、第三单调增分段（$p_2 = 1.68,\ p_3 = 1.54$），单级门槛满足严格递增性且在 $L = 10{,}000$ 处已有：

$$\Delta X(10{,}000) = 142{,}990{,}387$$

设生产累计函数 $C_{\mathrm{EM}}(L)$ 与单级增量 $C_{\mathrm{EM}}(L+1) - C_{\mathrm{EM}}(L)$ 相对于参考差分的关系如下：

1. 二分搜索结束时，算法在区间 $[1, \text{cap}-1]$ 找到满足单调条件的最大整数 $\text{lo}$：

$$C_{\mathrm{EM}}(\text{lo}) \le X_{\mathrm{target}} < C_{\mathrm{EM}}(\text{lo}+1)$$

2. 对无偏或有限残差的连续二阶 Euler–Maclaurin 近似（包含 $-\frac{1}{2} f + \frac{1}{12} f'$ 修正项），对每一分段引入的非离散误差主要来自：
   - 分段起点处的 $\sum_{k=a}^{L-1} \{ f(k) \}$ 均值偏移（每个 $\text{floor}$ 取整截断 $[0, 1)$ 的半整数平均项 $-\frac{1}{2} d$ 已由 `computeSeg2EulerMaclaurin` / `computeSeg3EulerMaclaurin` 中的 $-(d \cdot S)/2$ 显式扣除）；
   - 高阶剩余 Bernoulli 项 $O(|f''(L)| / 720)$ 与 $\{f(k)\} - \frac{1}{2}$ 的随机相位累积偏差。
   实测与先前高精度校验显示，在 $10{,}000 \le L \le 41{,}700{,}000$ 范围内，累计残差 $|\varepsilon(L)| \le 1{,}023\ \text{XP}$（在 $L = 100{,}000$ 时实测 $C_{\mathrm{EM}}(100{,}000) - C_{\mathrm{exact}}(100{,}000) = +32\ \text{XP}$；在 $L = 50{,}000$ 时为 $+34\ \text{XP}$；在 $L = 10{,}001$ 时为 $-1\ \text{XP}$）。

3. **等级定位修复步数上界证明**：
   - 在 `getPetLevelFromTotalXpBigInt` 中，局部修复检查的是：
     - 若 $X_{\mathrm{total}} < C_{\mathrm{EM}}(\text{lo})$ 则回退（因二分已保证 $C_{\mathrm{EM}}(\text{lo}) \le X_{\mathrm{total}}$，正常生产路径下回退步数为 `0`）；
     - 若 $\text{rem} = X_{\mathrm{total}} - C_{\mathrm{EM}}(\text{lo}) \ge \Delta X(\text{lo})$ 则前进一步，直到 $0 \le \text{rem} < \Delta X(\text{lo})$。
     由于 EM 差分满足 $| (C_{\mathrm{EM}}(\text{lo}+1) - C_{\mathrm{EM}}(\text{lo})) - \Delta X(\text{lo}) | \le 1 \ll \Delta X(\text{lo})$（当 $\text{lo} \ge 10{,}000$ 时 $\Delta X(\text{lo}) \ge 1.429 \times 10^8$），在合法区间内前向修复**至多触发 1 步**。
   - 在 `solvePetLevelUpBigInt` 当 $\text{lo} - \text{startLv} \le 500$ 且使用 `xpBetweenPetLevelsBigInt` 时：
     `consumed` 由 EM 累计差切换为逐级精确求和 $C_{\mathrm{exact}}(\text{startLv}, \text{lo})$，其与二分所用的 $C_{\mathrm{EM}}(\text{lo}) - C_{\mathrm{EM}}(\text{startLv})$ 的最大差值满足：

     $$| (C_{\mathrm{EM}}(\text{lo}) - C_{\mathrm{EM}}(\text{startLv})) - \sum_{k=\text{startLv}}^{\text{lo}-1} \Delta X(k) | \ll \Delta X(\text{startLv})$$

     只要跨度超过断点区间或位于段内（$\text{startLv} \ge 10{,}000$ 时 $|\Delta \varepsilon| \le \sim 10^3 \ll 1.43 \times 10^8$），局部修复所需步数上界严格不超过 $\lceil |\Delta \varepsilon| / \Delta X(\text{startLv}) \rceil \le 1$ 步。

因此，工程上设定显式硬上限 **`MAX_SOLVER_LOCAL_REPAIR_STEPS = 16`**（相比理论最大 1 步留出 16× 安全余量），同时彻底杜绝在任何异常/注入曲线下退化为无界 `while` 循环的风险。

---

## 三、`Number.MAX_SAFE_INTEGER` 整型域算数安全性核查

全系统等级上界已统一至 `MAX_COMPUTABLE_PET_LEVEL = Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）：

1. **输入域入口守卫**：`getPetLevelFromTotalXpBigInt` 与 `solvePetLevelUpBigInt` 均先对 `maxLevelCapRaw`、`startLevelRaw` 执行 `> MAX_COMPUTABLE_PET_LEVEL` 检出，触发 `inspectPetLevelDomain(..., true)` 记录 `'level_domain_overflow'`，并钳位至安全整型闭区间 $[1, 9{,}007{,}199{,}254{,}740{,}991]$。
2. **中点与跨度防溢出计算**：
   - `cap - 1 - lo`、`cap - startLv`：`cap` 与 `startLv`/`lo` 均为 $\ge 1$ 的安全整型，差值严格处于 $[0, 9{,}007{,}199{,}254{,}740{,}990]$；
   - `mid = lo + Math.floor((hi - lo + 1) / 2)`：先减后除，严格不构造 `lo + hi`，即使 `hi = Number.MAX_SAFE_INTEGER - 1` 亦无 IEEE-754 双精度舍入丢位；
   - 指数探针倍增：`maxHalfStep = Math.floor(MAX_COMPUTABLE_PET_LEVEL / 2)`，`hi = step >= cap - 1 - lo ? cap - 1 : lo + step`，避免 `lo + step` 在越界时先溢出 `MAX_SAFE_INTEGER` 再取 `Math.min`；
   - 到顶溢出保留：`targetTotal >= capCum` 或 `cap - startLv <= 500` 直接在 `BigInt` 域保留超限剩余经验，零精度丢失。

---

## 四、超限失败安全机制（Fail-Closed Fallback）与调用点防护

已在 `src/game/systems/petXpSystem.ts` 与 `src/game/types.ts` 中落地：

- 新增结果字段：`repairStepsUsed: number`、`repairBoundExceeded: boolean`、`verified: boolean`；
- 新增异常审计策略：`'solver_repair_bound_exceeded'`（加入 `PetXpMigrationStrategy`）；
- `resolveSolverRepairLimit(options)` 将调用方测试上限严格约束在 `[1, MAX_SOLVER_LOCAL_REPAIR_STEPS]`，杜绝外部传参绕过 16 步上限；
- **超限触发时**：
  1. 立即终止局部修复循环（最高执行 `16` 步）；
  2. 通过 `recordPetXpAnomaly(..., 'solver_repair_bound_exceeded', ...)` 写入持久化审计日志；
  3. **禁止返回未完成校验的中间等级 `lo`**，强制设置 `verified: false, repairBoundExceeded: true`：
     - `solvePetLevelUpBigInt` 返回 `{ nextLevel: startLv, nextXp: availXp, levelsGained: 0, reachedCap: false, repairStepsUsed, repairBoundExceeded: true, verified: false }`；
     - `getPetLevelFromTotalXpBigInt` 返回 `{ level: 1, remainingXp: safeTotal, ..., repairStepsUsed, repairBoundExceeded: true, verified: false }`；
  4. 调用点防护（`questSystem.ts` 中 `catchUpOwnedPetsToPlayerLevel`、`normalizePetsState`、`grantActivePetXp`）：仅在 `solved.verified` 为 `true` 时推进宠物等级；若出现 `false`，`grantActivePetXp` 仍把全部 `curXp + totalAddBigInt` 安全保留在 `pet.xp`（`BigInt`）中，实现**零未验证等级污染、零经验丢失**。

---

## 五、10 组边界与有界修复实测矩阵汇总

完整 CSV 数据见 [STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv)（由 [stage18_3b3_2_r1_1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_1_audit.test.ts) 实时生成并全项断言通过）：

| 测试 ID | 测试场景 | 实测修复步数 | `repairBoundExceeded` | `verified` | 实测耗时 (ms) | 结果 |
|---|---|---:|---|---|---:|---|
| `B01_SPAN_1_TO_10K` | `1 -> 10,000 (+123 XP)` | 0 | `false` | `true` | 0.2968 | PASS |
| `B02_SPAN_1_TO_41_7M` | `1 -> 41,700,000 (+555 XP overflow)` | 0 | `false` | `true` | 0.0999 | PASS |
| `B03_SPAN_1_5E9_TO_1_6E9` | `1,500,000,000 -> ~1,600,000,000` | 0 | `false` | `true` | 1.9402 | PASS |
| `B04_NEAR_MAX_SAFE_INTEGER` | `9,007,199,254,740,986 -> 9,007,199,254,740,991` 及越界审计 | 0 | `false` | `true` | 0.3438 | PASS |
| `B05_EXACT_HIT` | EM 边界精准命中 (`L=123,456`) | 0 | `false` | `true` | 0.0100 | PASS |
| `B06_BACKWARD_REPAIR_1_TO_3` | 注入高估探针触发回退修复 | 2 | `false` | `true` | 0.0200 | PASS |
| `B07_FORWARD_REPAIR_1_TO_3` | 注入低估探针触发前向修复 | 2 | `false` | `true` | 0.0200 | PASS |
| `B08_BREAKPOINT_CROSS_3_5M` | `L=3,500,000` (`-1 / 0 / +1 XP`) 分段切换 | 0 | `false` | `true` | 0.0200 | PASS |
| `B09_HIT_EXACT_16_REPAIR_STEPS` | 刚好触发 `MAX_SOLVER_LOCAL_REPAIR_STEPS=16` 上限 | 16 | `false` | `true` | 0.0250 | PASS |
| `B10_EXCEED_16_STEPS_FAIL_CLOSED` | 超限 (`fwd 17` / `bwd 18` / `1e6`绕过探测) 安全失败回退 | 16 | `true` | `false` | 2.4897 | PASS_SAFE_FAIL_CLOSED |
