# Stage 18.3-B-3-3｜宠物属性模型 B 性能与内存压测报告

**仓库**: `deppinthesky128/wdcs-guaji`  
**分支**: `test/stage18-3b1-v2-real-progression`  
**被测函数**: [`computePetBonuses`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L343)、[`computePetScaleModelB`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L190)、[`computeDerivedStats`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L401)  

---

## 一、算法复杂度与工程实现约束核查

- **时间复杂度**：严格 **$O(1)$**（仅执行常量次比较与至多 4 次 `Math.pow(u, p)` 有理分式评估）。
- **无禁止结构**：源码中零 `while` 等级累加循环、零历史全量遍历、零 $O(\text{level})$ 数组分配。
- **在线每帧 / 战斗 tick 开销**：通过对比 `computeDerivedStats` 无宠物与携带 `Lv.41,700,000 T3` 宠物 1,000 次耗时，确认模型 B 新增计算占比低于计时噪声阈值，无任何可感知的战斗 tick 性能退化。

---

## 二、实测性能与内存开销数据（来源：`B33-PERF` 实时基准）

下列数据直接摘自最新通过的全量 16 套测试回归（`npm test`）中 [`stage18_3b3_3_pet_scale_model_b.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_3_pet_scale_model_b.test.ts) `B33_PERF_SUMMARY` 实测输出：

| 压测项 ID | 场景描述 | 迭代次数 | 实测总耗时 (ms) | 单次均耗 (ns / op) | 堆内存净增量 (`heapUsed` delta, bytes) | 结论 |
|---|---|---:|---:|---:|---:|---|
| `PERF-SINGLE-PET-10K` | 单宠属性 `computePetBonuses` (`Lv.10k+, T2`) | `10,000` | **`30.6521`** | `3,065.21` | `-6,156,336`（触发 V8 回收净降） | PASS (`O(1)`) |
| `PERF-THREE-PETS-10K` | 三宠同时计算 (`Lv.5k/50k/500k, T1/T2/T3`) | `10,000` | **`30.4171`** | `3,041.71` | `+1,233,056` | PASS (`O(1)`) |
| `PERF-LV41_7M-10K` | 终局 `Lv.41,700,000` (`T3`) 极值计算 | `10,000` | **`7.3743`** | `737.43` | `+5,906,080` | PASS (`O(1)`) |
| `PERF-NEAR_MAX_SAFE_INT-10K` | 接近 `Number.MAX_SAFE_INTEGER` (`9.007e15, T3`) | `10,000` | **`8.4964`** | `849.64` | `-10,142,160` | PASS (`O(1)`) |
| `PERF-DERIVED-STATS-NO-PET-1K` | `computeDerivedStats` 完整面板（无宠） | `1,000` | `650.3897` | `650,389.67` | `-2,922,656` | 基线对照 |
| `PERF-DERIVED-STATS-WITH-PET-1K` | `computeDerivedStats` 完整面板（带 `Lv.41.7M T3` 宠） | `1,000` | `651.0218` | `651,021.83` | `+2,949,712` | **单 tick 增量仅 `+0.63 µs` (<0.1%)** |

---

## 三、性能结论

- 10,000 次全四维（ATK/DEF/HP/Cultivation）`computePetBonuses` 在 `Lv.41,700,000` 与 `Number.MAX_SAFE_INTEGER` 下耗时仅 **`~7.4–8.5 ms`**（单次调用不足 **`0.9 µs`**）；
- 三宠联合面板计算 10,000 次仅需 **`30.42 ms`**，`computeDerivedStats` 单次调用携带高阶模型 B 宠物净开销仅 **`+0.63 µs`**，远优于前端每帧 `16.67 ms` 渲染预算。
