# Stage 18.3-B-3-5｜宠物属性 Model B 审计报告（Pet Attribute Model B Audit）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`
- 实测矩阵：[STAGE18_3B3_5_PET_GROWTH_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_PET_GROWTH_MATRIX.csv)

---

## 1. 全量级有限性、单调性与平滑收敛校验

测试覆盖 **3 只宠物（`pet_bamboo_hound`、`pet_iron_ape`、`pet_flame_qilin`）× 3 阶位（`T1..T3`）× 14 个等级节点**（`1, 10, 99, 100, 101, 102, 1K, 10K, 100K, 1M, 41.7M, 1B, 10^12, Number.MAX_SAFE_INTEGER`），共计 126 条全量记录：

- **有限非负**：`ATK / DEF / MaxHP / Cultivation` 全部 `finite_monotonic = true`，零 `NaN`、零 `Infinity`、零负数；即使在 `9,007,199,254,740,991` 极限等级下依然严格有限（`pet_flame_qilin T1`: `atk = 42,453`, `def = 30,452`, `maxHp = 321,878`, `cultivationPct = 349.9801%`）。
- **Lv.100 断点与 Lv > 100 边际递减**：Lv.100→101 `scale.atk` 从 `15.85` 平滑过渡至 `17.065470`（单步平滑 `<10%`），且对于所有 `L >= 101`，四维边际增量严格单调递减（`sc(102)-sc(101) < sc(101)-sc(100)`；`sc(1001)-sc(1000) < sc(102)-sc(101)`）。
- **stageTier 独立乘区**：实测任意等级下 `T3 / T1` 与 `1 + 2 * stageTierBonus` 误差 `< 1e-12`，不与等级成长非线性耦合。

---

## 2. `pet_flame_qilin` 策划锚点实测复核

通过 `computeDerivedStats` 实际人物修炼倍率（`withPet / withoutPet`）测量 `pet_flame_qilin`：

| 锚点 | 测试等级与阶位 | 批准设计参考 | B-3-5 实测值 | 状态 |
|---|---|---:|---:|---|
| R23 | `Lv.4,277 · T1` | ~3.53x | **`3.5294x`** | PASS |
| R27 | `Lv.1,972,296 · T1` | ~4.15x | **`4.1531x`** | PASS |
| R28 | `Lv.3,349,515 · T1` | ~4.20x | **`4.1979x`** | PASS |
| R29 | `Lv.41,700,000 · T1` | ~4.35x | **`4.3547x`** | PASS |
| T1 渐近 | `Lv.9,007,199,254,740,991 · T1` | ~4.50x | **`4.4998x`** | PASS |
| T3 渐近 | `Lv.9,007,199,254,740,991 · T3` | ~5.20x | **`5.1998x`** | PASS |

---

## 3. StageTier 边界审计（P2）与多端统一性

- **统一计算入口验证**：`computePetBonuses`、`computeDerivedStats`、`ProgressionViews.tsx`、在线战斗与离线战斗使用同一套 Model B 公式，实测 `computeDerivedStats` 修炼倍率与 `1 + computePetBonuses.cultivationPct` 吻合（误差 `< 1e-9`）。
- **阶位（`stageTier`）安全审计（P2-1）**：
  - 目前游戏中不存在任何玩家可操作的升阶入口（全宠固定从 `stageTier = 1` 获得），正常玩法无法触发超高 `stageTier`。
  - 对外部篡改存档注入极端 `stageTier = 1e308` 测试，`computePetBonuses` 的非有限 fail-closed 保护拦截了 `Infinity`/`NaN` 并回退安全值。因仅限外部篡改且不可擅设未经批准上限，依第 7.2 节定级为 **P2**。
