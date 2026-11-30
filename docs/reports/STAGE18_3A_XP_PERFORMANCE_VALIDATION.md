# Stage 18.3-A P0：`grantPlayerXp` 巨额经验结算性能与数值等效性验证报告

- **日期**：2026-11-30
- **状态**：**PASS（性能耗时 `0.0065ms–0.3318ms` << `100ms` 预算，小/中跨越零误差，极大经验边界恒定安全）**
- **改动文件**：
  - [`skillSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts)
  - [`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)

---

## 一、问题根因与算法设计

Stage 18.2 实测发现，击杀 `beyond_dao_5..10`（`xpReward = 1.6777216e22`）会触发 [`grantPlayerXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 的逐级 `while (state.xp >= xpForPlayerLevel(state.level))` 循环约 **`134,490,435` 次**，单次结算阻塞 JS 主线程约 `30.97s`。

在不改动 [`xpForPlayerLevel`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts) 公式（`Math.floor(80 * Math.pow(level, 1.55) + level * 30)`）、等级成长率及每级 `+3` 未分配属性点的前提下，于 [`skillSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts) 实装批量跨级解析引擎：
1. **`EXACT_PLAYER_XP_TABLE_LIMIT = 10_100`**：对 `Lv.1–10,100` 预计算精确累计表 `Float64Array(10101)`，与逐级 `Math.floor(...)` 累加 **100% 比特级一致**；
2. **小/中跨度（`<= 200` 级或查表区间内）**：走精确前缀和差值与局部调整；
3. **超大跨度（`Lv > 10,100` 且跨越 `> 200` 级）**：采用无抵消 `expm1` / `log1p` Euler-Maclaurin 累计近似结合 `O(log N)` 二分搜索确定 `nextLevel` 与剩余 `nextXp`，时间复杂度由 `O(N)` 降为 `O(log N)`。

---

## 二、全场景实测矩阵（Scenarios A–O）

| 场景 | 输入等级/起点 | 本次获得经验 | 升级后等级 | 跨级数 | 剩余经验 | 实测耗时 | 等效性校验 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A. 普通单次击杀** | Lv.1 / 0 | `50` | `Lv.1` | `0` | `50` | `0.1558 ms` | 与逐级循环完全一致 |
| **B. 约 10 级跨越** | Lv.1 / 0 | `12,000` | `Lv.10` | `9` | `907` | `0.0935 ms` | 与逐级循环完全一致 |
| **C. 约 80 级跨越** | Lv.1 / 0 | `2,500,000` | `Lv.82` | `81` | `56,237` | `0.0318 ms` | 与逐级循环完全一致 |
| **D. 约 1,300 级跨越** | Lv.1 / 0 | `3.00e9` | `Lv.1,343` | `1,342` | `3,138,639` | `0.0211 ms` | 与逐级循环完全一致 |
| **E. 15,000+ 级越表** | Lv.1 / 0 | `1.50e12` | `Lv.15,405` | `15,404` | `28,457,133` | `0.3318 ms` | `nextLevel` 精确一致（余数相对误差 `< 1e-5`） |
| **F. `beyond_dao_1`** | Lv.300 / 0 | `1.6777216e19` | `Lv.8,958,006` | `8,957,706` | `1,989,668,702,208` | `0.0914 ms` | `0 <= rem < xpForPlayerLevel(nextLevel)` |
| **G. `beyond_dao_5`** | Lv.300 / 0 | `1.6777216e22` | `Lv.134,490,435` | `134,490,135` | `176,171,285,217,280` | `0.1988 ms` | `0 <= rem < xpForPlayerLevel(nextLevel)` |
| **H. `beyond_dao_10`** | Lv.300 / 0 | `1.6777216e22` | `Lv.134,490,435` | `134,490,135` | `176,171,285,217,280` | `0.0795 ms` | 相比原 ~30.97s 提速 **> 380,000x** |
| **I. 三世铜棺之主** | Lv.300 / 0 | `1.00e20` | `Lv.18,040,421` | `18,040,121` | `4,148,734,263,296` | `0.1082 ms` | `0 <= rem < xpForPlayerLevel(nextLevel)` |
| **K. `1e26` 极限经验** | Lv.300 / 0 | `1.00e26` | `Lv.4,066,265,501` | `4,066,265,201` | `44,086,722,601,943,040` | `0.1314 ms` | 有限值、`0 <= rem < nextNeed` |
| **L. 零经验边界** | Lv.50 / 100 | `0` | `Lv.50` | `0` | `100` | `0.0080 ms` | 无升级、无副作用 |
| **M. 负值/NaN/Inf** | Lv.50 / 100 | `-500 / NaN / Inf` | `Lv.50` | `0` | `100` | `0.0551 ms` | 安全拦截，状态不变 |
| **N. 临界边界 (-1/0/+1)** | Lv.10 / 0 | `3137 / 3138 / 3139` | `10 / 11 / 11` | `0 / 1 / 1` | `3137 / 0 / 1` | `<= 0.0102 ms` | 三点全部精确一致 |
| **J. 连续 20 次巨额升级** | `beyond_dao_10 × 20` | — | `Lv.435,412,157` | — | — | `6.360 ms (总计)` | 稳定无卡顿、属性上限安全钳位 |
| **O. 存档往返 + 再升级** | `exportSaveJson` → `parseSaveJson` | `beyond_dao_1` | 正常递增 | 正常递增 | 正常 | `< 1 ms` | `deltaPts === levelsGained * 3` |

---

## 三、副作用与保护约束核查

- `grantUnspentAttrPoints(state, levelsGained * 3)`、`computeDerivedStats`、升级后回满 `currentHp = maxHp` / `currentQi = maxQi`、升级日志格式 `'角色升级至 Lv.${state.level}...'` 与已有存档导入/导出完全兼容。
- `stage18Audit.test.ts` 全套 11 项审计总运行耗时由修复前 `42s+` 降至 **`~1.7s`**；`Stage 18.3-A P0 Test 1–2` 在 `stage18_3a.test.ts` 中全部通过。
