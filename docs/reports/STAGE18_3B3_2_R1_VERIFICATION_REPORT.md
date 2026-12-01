# Stage 18.3-B-3-2-R1 专项审计、核验结论与人工决策清单

- **工作分支**：`test/stage18-3b1-v2-real-progression`
- **代码基线**：`300be8995f2898c928c99cf6ceb3c7a9cc8c5845`（本轮**严守 Section 2.3 与 Section III 暂停规则，未修改任何生产源代码或游戏公式**）
- **冻结 `main` 基线**：`43960a33fd0d981082d1d0d5ad960439d499cccc`（未合并、未修改、未部署）
- **专项审计套件**：[stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts)（已注册入 `package.json` `"test"`，后续将连同全仓运行验收）

---

## 一、R1 专项核心核验项汇总

| 审计项 | 核心发现与实测证据 | 当前处置状态 |
|---|---|---|
| **R1-01 方案 B 数学一致性** | • 独立 `10^40 BigInt` `oracleOriginalFloorSingle()` 复现：`L=10,000` 应为 `142,990,387`（现实现 `142,990,386`，`-1`）；`L=10,001` 应为 `143,014,386`（现实现 `143,014,387`，`+1`）。<br/>• 全程 `1..41,700,000`（`__float128` 113-bit 验证，无接近边界项）实测 EM 累计偏差：`10,001 (-1)`、`100,000 (+32)`、`1,000,000 (+179)`、`3,500,000 (-262)`、`10,000,000 (+966)`、`41,700,000 (+1,023)`。<br/>• 证明无界域精确累计 `O(log N)` 算法在数学上不可得；稀疏 `K=1000` 断点表实测退化为 **`263.96 ms/宠`**、增重 **`+1.2 MB`** 且超 `50M` 失效；直接 `while` 需 **~19.6 分钟/宠**。 | **暂停生产修改**，详情见 [STAGE18_3B3_2_R1_MATH_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_MATH_AUDIT.md) 与 [STAGE18_3B3_2_R1_MATH_VALIDATION.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_MATH_VALIDATION.csv) |
| **R1-02 动态等级上限域** | • 人物无 `1e9` 上限（`skillSystem.ts` 计算极限 `1e100`，安全整型 `Number.MAX_SAFE_INTEGER = 9,007,199,254,740,991`）。<br/>• 击杀库内 `beyond_dao_10` 200 次人物即达 `Lv.1,074,132,800 > 1e9`。<br/>• 基线 `1e9` 硬钳位会导致合法高等级宠物降级且退还超 `1e9` 经验时亏损差额。 | **已识别并提出 `Number.MAX_SAFE_INTEGER` 统一安全整型域 + 超限 Fail-Closed 方案**，等待拍板，详见 [STAGE18_3B3_2_R1_LEVEL_CAP_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_LEVEL_CAP_AUDIT.md) |
| **R1-03 追赶与守恒回归** | `R1-02 & R1-03` 专项测试验证：宠物等于人物等级零改动留存溢出、`120` 人物 vs `250` 宠物调平总经验严格守恒、重复归一化字节级幂等、在线/离线（含跨 `Lv.99` 并发追赶待命宠）`exact_parity = true`、B-3-1 / R1.1.1 全数保持通过。 | **已回归验证 PASS** |
| **R1-04 性能复测** | 当前 EM：`10k` **`0.2458 ms`**、`41.7M` 单宠 **`0.0364 ms`**、3 宠同达 `41.7M` **`2.3077 ms`**；若强改稀疏表 `K=1,000` 退化至 `263.96 ms` / `791.89 ms`；`while` 循环退化至 `~1.18e6 ms`。 | **已重新实测**，详见 [STAGE18_3B3_2_R1_ALGO_FEASIBILITY_BENCH.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_ALGO_FEASIBILITY_BENCH.csv) |
| **R1-05 阶段归属纠正** | 已正式纠正原报告误写：**R29 特殊宠物经验折算归入 Stage 18.3-B-3-4，而非 Stage 18.3-B-3-3**；且证实即便扣除 EM 累计偏差（`<= +1,023 XP`），R23–R29 所有代表档位的最终宠物等级偏移均为 **`0` 级**。 | **已纠正并另存不覆盖历史报告**，详见 [STAGE18_3B3_2_R1_R23_R29_SIMULATION.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_R1_R23_R29_SIMULATION.csv) |

---

## 二、未解决风险与等待人工拍板事项（必须确认后实施）

1. **决策 ①（R1-01 方案 B 数学实现选型）**：
   - **选项 A（推荐）**：单级公式回归 **权威原始 `floor(C_k L^{p_k} + 35L)`**（`L=10,000 -> 142,990,387`，`L=10,001 -> 143,014,386`，消除 `±1` 单级偏差）；大跨度（`> 500` 级）批量累计与反解采用 **高阶 Euler–Maclaurin 近似**，小跨度（`<= 500` 级）用精确逐级求和，并在代码注释与文档中诚实标定近似边界（相对误差 `<= 1.3e-13 @100k` / `<= 5.1e-19 @41.7M`）与小步界纠偏。
   - **选项 B**：由策划正式批准 **以 `C_EM(L+1) - C_EM(L)` 取代原始 `floor` 定义**（保留绝对零漂移，仅在数学文本上微调 `±1`）。
   - **选项 C**：硬性限定 `[1..50,000,000]` 为 `K=1,000` 精确表区（承担 `+1.2 MB` 体积与 `~0.8s` 三宠追赶延时），超出 `50M` 再决定是否退回 EM 或设上限。
2. **决策 ②（R1-02 全仓一致等级域拍板）**：
   - 是否批准 **取消 `1,000,000,000` 硬封顶**，并把所有宠物系统接口（`getPlayerPetMaxLevel`、`getPetCumulativeXpBigInt`、`xpForPetLevelBigInt`、`xpBetweenPetLevelsBigInt`、`solvePetLevelUpBigInt`）统一对齐到 IEEE-754 安全整型极限 **`Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）**，并对超出该安全整型域（或 `MAX_PET_XP_BIGINT = 10^60`）的异常存档采用 fail-closed / 显式 `level_domain_overflow` 审计处理？

> 当前分支未改动任何生产源码，已处于等待您审阅与授权修复的安全停泊状态。
