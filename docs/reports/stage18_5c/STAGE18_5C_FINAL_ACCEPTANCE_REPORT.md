# Stage 18.5-C｜最终验收与交付确认报告（Final Acceptance Report）

- **项目 / 仓库 / 分支**：《武道长生录》｜`deppinthesky128/wdcs-guaji` @ `main`
- **基线核验**：`HEAD = origin/main = 8e3fea429de8bb6566b57e1b87ad4168dd4dc119`（工作区完整保留 Stage 18.5-B 全部未提交改动）
- **最终审计结论**：**CONDITIONAL PASS（条件通过）**
- **是否建议直接进入 Stage 18.5-D（数值修复阶段）**：**不建议立即进行全局数值修改；是否开设 Stage 18.5-D 仅作为可选局部优化或长跑补证交由用户验收决策。**

---

## 一、只读约束、代码与保护边界核对表

| 核验项 | 要求标准 | 实测结果 | 判定 |
|---|---|---|---|
| **Stage 18.5-C 生产代码修改数量** | `0` 个文件 / `0` 行 | **`0` 个文件**（工作区 `src/game/data/maps.ts` 与 `globalBalanceData.ts` 保持 Stage 18.5-B `51 insertions(+), 4 deletions(-)` 原状未动） | **PASS** |
| **Stage 18.5-C 测试代码修改数量** | `0` 个文件 / `0` 行 | **`0` 个文件**（`src/game/stage18_5b.test.ts` 与全部既有测试未作任何修改） | **PASS** |
| **Git 写入操作核验** | 严禁 commit/push/reset/checkout/clean 等 | `commit = 0`、`push = 0`、`reset = 0`、`checkout = 0`、`clean = 0`、`stash = 0`、`merge = 0` | **PASS** |
| **23 份历史 CSV 保护** | `checked = 23, mismatched = 0` | **`checked = 23, mismatched = 0`**（大小与 SHA-256 前后 100% 一致） | **PASS** |
| **历史报告保护** | 不覆盖 `stage18_4/`、`stage18_5a/`、`stage18_5b/` | 三个历史目录（`10 + 8 + 8 = 26` 份）均 `0` 改动 / `0` 覆盖 | **PASS** |
| **最高级项目规则保护** | 不动境界数/R00–R25/宠物/装备公式/R29 `999×3`/240h/Mod冻结/天赋/原著/V11 `1000T·5000T` | 全部 10 项最高级红线严格只读，未修改亦未提出违背红线的建议 | **PASS** |
| **临时脚本清理** | 若在 `/tmp` 创建则执行后清理 | `/tmp` 下临时只读分析脚本已在执行后即时清理，工作区无任何残留脚本 | **PASS** |

---

## 二、测试结果与未执行测试说明

1. **静态类型复查**：本阶段内执行 `npm run lint`（`tsc --noEmit`）通过，Exit `0`（0 类型错误）。
2. **核心自动化测试复用（Stage 18.5-B 同代码基线成果）**：
   - 因本阶段生产代码与测试代码改动均为 `0`，直接复用同状态工作区在 Stage 18.5-B 验收时通过的 8 个零 CSV 污染测试套件（`stage18_5b.test.ts`、`engine.test.ts`、`globalBalance.test.ts`、`stage18Audit.test.ts`、`stage18_3a.test.ts`、`stage18_3b1.test.ts`、`stage18_3b1_mod_realm_lock.test.ts`、`stage18_3b1_v2_1_r1_1_1.test.ts`）共 **`290 / 290` 全通过**（`0` 失败、`0` 跳过、`18.47s`）及 `npm run build`（`vite build` Exit `0`）验收结果。
3. **本阶段未重新执行的 14 个测试套件说明**：
   - `stage18_3b1_v2*`（4 个）与 `stage18_3b3_*`（10 个）在运行时会向 `docs/reports/` 写覆盖 `STAGE18_3*.csv`，为严格遵守第 8.2 / 8.3 节历史 CSV 绝对零改动要求，本阶段明确未予执行。
4. **本阶段新增只读专项仿真核验**：
   - 依托游戏真实 [`computeDerivedStats`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L401)、[`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L318) 与 [`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)，完成 `R26–R29`（3 组装备 × 4 流派 × 10–20 随机种子）与 Vanilla `R21–R26`（7 类成长阶梯 × 4 流派 × 10 种子）以及 Mod `OFF -> ON -> OFF` 隔离验证。

---

## 三、决策依据与 `CONDITIONAL PASS` 说明

1. **为什么不是 `FAIL`**：
   - 经真机引擎复核，**`P0 = 0`、`P1 = 0`**。Stage 18.4 原判两项 P1（`ISSUE-05` R26–R29 需稀有专武才能打 / `ISSUE-06` Vanilla R23–R26 全线卡死）均证实属样本限制或误用跨境 Boss 导致的**高估结论**：
     - R28–R29 存在完整的合法可锻造推进梯队（`quasidi_*`、`xiandi_*`、`jidao_*`、`beyond_*`），`none` / `sword` / `body` 三流派在无稀有掉落（大罗剑胎/铜棺）及 0 颗神丹条件下均可 80%–100% 稳通至三世铜棺之主；
     - Vanilla R23–R26 可无阻击败 `anlan_projection`（R24 突破），启用道树与正常升境至 R24/R25 后 `100%` 清扫 R23/R24 目标及 `forbidden_zone_shadow`（R26 突破）。
2. **为什么定级 `CONDITIONAL PASS` 而非直接 `PASS`**：
   - **发现 4 项真实 `P2` 体验/结构问题与 1 项 `P3` 精度提示**：
     1. **`SC-ISSUE-01` [P2]**：Mod ON R27（仙王）入场期因缺前置过渡锻造武器，`end_xianwang_1` 与 `v10_dam_corpse_belt` 在获得 `eq_xianwang_void_halberd` 前胜率 `0%`（玩家被迫跳过 R27 先破 R28 再回刷）；
     2. **`SC-ISSUE-02` [P2]**：刀道树 `blade_charge_8x_crit` 将攻速锁至 `2.0s/刀`，反而在高压抢先手 Boss（如 `end_xianwang_1`）呈现胜率 `0%–10%`，劣于无道树与剑/体道树；
     3. **`SC-ISSUE-03` [P2]**：Vanilla OFF R21→R23 跳跃 `4,865×` 导致纯无道树/低天赋 R23 玩家在 `zhetian_forbidden_zones` 胜率 `0%`（R25 后全面转正）；
     4. **`SC-ISSUE-04` [P2]**：Vanilla R23–R25 掉落装备相对 `realm.bonuses` 占比 `< 2.5%`；
     5. **`SC-ISSUE-05` [P3]**：R27+ 角色面板跨越 `Number.MAX_SAFE_INTEGER`（`9.007e15`），维持浮点 15 位精度但失去个位精确整数语义。
   - **存在有限样本边界（`INSUFFICIENT EVIDENCE` 披露）**：全 V5–V11 系统真实长时手打累积进度（非合成基准）对 R27 入场窗口的具体缓冲幅度未作 100+ 小时全流程无跳过挂机录制；按第十节标准，**`CONDITIONAL PASS` 契合“0 P0/P1、存在少量 P2/P3 与局部补证窗口、主干运行健康”之准确裁定**。

---

## 四、Stage 18.5-C 全套 8 份报告交付清单与 SHA-256

| 序号 | 报告文件名 | 字节数 | SHA-256 |
|---|---|---:|---|
| 1 | [`STAGE18_5C_EXECUTIVE_SUMMARY.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_EXECUTIVE_SUMMARY.md) | `5834` | `53f39e6c5c250dfbd63a54a72ad8d8aab449828ef803ea864b26017a5498610d` |
| 2 | [`STAGE18_5C_BASELINE_AND_SAFETY_AUDIT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_BASELINE_AND_SAFETY_AUDIT.md) | `6661` | `e3df001ce21b80e9d18bdf2731dec68e2aabd63f79acf8bb6fbd57857a9a1858` |
| 3 | [`STAGE18_5C_R26_R29_REALM_SCALING.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_R26_R29_REALM_SCALING.md) | `7861` | `1719220f4dde239b17f9c64be3887806fe52c39f363ec0772c44d563f5925cbb` |
| 4 | [`STAGE18_5C_EQUIPMENT_CONTRIBUTION.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_EQUIPMENT_CONTRIBUTION.md) | `6848` | `07a8ce422783979c7f52748672dc243b9863820a78b7fc438538644a22e7689d` |
| 5 | [`STAGE18_5C_COMBAT_TTK_AND_BUILD_ANALYSIS.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_COMBAT_TTK_AND_BUILD_ANALYSIS.md) | `7967` | `20fb19e9f534647baa0ff5d495e625fbc77d64c721801bfdb2c28cddcb614a6f` |
| 6 | [`STAGE18_5C_VANILLA_R23_R26_AUDIT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_VANILLA_R23_R26_AUDIT.md) | `8463` | `78fc97e37eeba297b2170dbc28cbb34e34045b84a90fc116830e88c78c350fc0` |
| 7 | [`STAGE18_5C_ISSUE_REGISTER.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_ISSUE_REGISTER.md) | `9035` | `4815971eb276182c6178b1cf29a03c2c6ce32aeaaac45d8e973f51838de178ab` |
| 8 | [`STAGE18_5C_FINAL_ACCEPTANCE_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5c/STAGE18_5C_FINAL_ACCEPTANCE_REPORT.md) | 本文件 | （见交付最终复检输出） |
