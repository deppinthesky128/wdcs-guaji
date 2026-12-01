# Stage 18.3-B-2.1 最终决策提案与项目总控评审报告

> **基线版本**：分支 `test/stage18-3b1-v2-real-progression` · 提交 `2bf311ae4713918b970af182336b733490b6c8d1`  
> **执行边界**：100% 只读审计与数值模拟，**生产代码、测试代码、存档结构与游戏数值修改数均为 `0`**。

---

## 一、B-2 三项阻断问题的闭环解决总览

| 阻断问题 | 专项报告与数据支撑 | ★ 首选推荐方案 | 备选方案 | 关键实测指标 |
|---|---|---|---|---|
| **1. `petScale` 线性放大导致修为倍率失控** | [STAGE18_3B2_1_PET_SCALE_DESIGN.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_PET_SCALE_DESIGN.md)<br>[STAGE18_3B2_1_PET_ATTRIBUTE_SIMULATION.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_PET_ATTRIBUTE_SIMULATION.csv) | **模型 B：分段平滑软上限模型**（`L<=100` 四维分化线性、`L>100` 有理渐近收敛） | 模型 C（战修解耦+2~5%战力光环） / 模型 A（纯对数） | 赤焰幼麟 `T1` R28–R29 修为倍率从 **`125,608× ~ 1,563,751×`** 收敛至 **`4.20× ~ 4.35×`（`T3 <= 5.03×`）**；战斗 zero-regression |
| **2. R29 `beyond_dao_4..10` 单杀 4.20 倍追平失控** | [STAGE18_3B2_1_R29_PET_EXP_CONTROL.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_R29_PET_EXP_CONTROL.md)<br>[STAGE18_3B2_1_R29_EXP_SIMULATION.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_R29_EXP_SIMULATION.csv) | **控制方案 A：保持 50% 基准 + 超脱源海 (`beyond_dao_1..10`) 独立折算系数 `(1.0 / 0.25 / 0.05 / 0.01)`** | 控制方案 C（独立 `petXpReward` 双轨字段） | R28 完全不变；`beyond_dao_4..10` 单杀从 **`100%+6.39e21溢出`** 降为 **`Lv.11.76M (28.21%)`**，需 **`23.82` 杀（≈24h满CD）** 追平 `Lv.41.7M` |
| **3. Float64 / Kahan 无法守恒超大存量经验** | [STAGE18_3B2_1_BIGINT_EXP_DESIGN.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_BIGINT_EXP_DESIGN.md) | **Hybrid `BigInt` 引擎：F64 EM 二分粗定位 + `10^40` 定点 `BigInt` 精确扣减与字符串持久化** | 无（Kahan 不可等价替代） | `1e15 / 1e20 / 1e26 / 1e30` 下 `+1n / +1e8n / +1e12n` **零丢失 (`diff = 0n`)**；24h 离线求解 **`0.373 ms`/次** |
| **4. 方案 B 分段系数文本不一致** | [STAGE18_3B2_1_SCHEME_B_PARAMETER_FINALIZATION.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_SCHEME_B_PARAMETER_FINALIZATION.md) | **废止截断小数，锁定解析连续推导常数 `C2 = 90*10000^(-0.13)`、`C3 = C2*3500000^(0.14)`** | 无（`27.18`/`27.1796` 均倒挂） | `@10k` 与 `@3.5M` 衔接差严格为 **`0`**，消除 `-226.9万` 至 `-9,804万` 边界倒挂 |

---

## 二、核心风险与兼容性成本分析

### 2.1 数值与平衡风险
1. **选择模型 B vs 模型 C 的战斗体验权衡**：
   - 模型 B 维持宠物为 `bonusAtk/def/maxHp` 平坦增量，因此能 **100% 无痛兼容 Stage 18.3-B-1 全部 R28/R29 Boss 击杀时间线**，代价是在 R27–R29 人物面板已达 `10^{17}..10^{37}` 时，宠物主要定位为**稳定的修为加速伴侣（`3.5× ~ 5.0×`）与掉落助力（`+8%~+20%`）**；
   - 若策划更希望宠物在 R28–R29 同样具备 `2%~5%` 直接战力权重，后续再单独论证模型 C 及同步 Boss 数值微调即可。
2. **`beyond_dao` 之外其他高阶 Boss 体验核实**：
   - 控制方案 A 下，`special_boss_copper_coffin_lord`（6h CD）单杀宠物经验为 `5.00e19`（需 `39.97` 杀 = 10 天纯 CD），略低于 `beyond_dao_4..10`（`8.39e19`）；若希望铜棺之主作为最终特殊 Boss 给得更多，建议在方案 A 上仅对 `special_boss_copper_coffin_lord` 额外附加 **`1.5×` 或方案 C `petXpReward = 1.25e20`（约 16 杀 / 4 天）**。

### 2.2 存档与工程兼容性成本（Stage 18.3-B-3 预估）
1. **旧存档迁移零丢失成本**：`normalizePetsState`（B-3 实施时）需支持 `number | string` 双态读取旧版整型及 `8.388608e+21` 科学计数法数字并转换为 `BigInt`，写盘时序列化为十进制数字字符串（同时保留上限保护 `10^40` 及防超长字符 DoS 规则）。
2. **`PetInstance.xp` 类型变更影响面**：仅 [`types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts)、[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)、[`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)、UI 宠物进度条组件 [`ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx) 以及历史测试断言中直接读写 `.xp` 的位置需要通过辅助访问器完成兼容（不破 R1 / R1.1 / R1.1.1 / Mod 境界锁全部既有测试契约）。

---

## 三、待用户明确批准的决策清单（批准前不进入 B-3）

1. **方案 B 正式参数定案**：批准采用连续解析推导公式 $C_2 = 90 \cdot 10000^{-0.13}$、$C_3 = C_2 \cdot 3500000^{0.14}$（废止 `27.18/224.08` 与 `27.1796/224.0846` 截断口径）。
2. **`petScale` 收敛模型选型**：批准采用 **★ 模型 B（分段平滑软上限模型）**（`T1` 赤焰幼麟修为封顶 `4.50×`、`T3 <= 5.20×`，战斗属性四维分化有界平坦增长），还是倾向 **模型 C（战修解耦+微百分比光环）**？
3. **R29 终局经验控制方案选型**：批准采用 **★ 控制方案 A（全局 50% + `beyond_dao_1..10` 折算系数 `1.0 / 0.25 / 0.05 / 0.01`）**，以及是否需要对 `special_boss_copper_coffin_lord` 叠加提升至 `1.25e20`？
4. **BigInt 存档架构批准**：批准在 Stage 18.3-B-3 采用 **`BigInt` 精确计算域 + `string` JSON 序列化（含兼容旧版 `number`/科学计数迁移）+ F64 EM 粗定位与 `10^40` 定点 `BigInt` 精算扣减分离** 架构？
5. **溢出追赶与唯一出战约束确认**：确认 B-3 仍严格维持「仅当前出战宠物获击杀经验 + 人物升级时对 `owned` 全库已有溢出存量统一结算追赶」？
6. **Git 处置指令**：本批 Stage 18.3-B-2.1 的 7 份新产出报告与 CSV 默认暂存本地工作区等待您的审阅，是否需要提交并推送到 `test/stage18-3b1-v2-real-progression`？
