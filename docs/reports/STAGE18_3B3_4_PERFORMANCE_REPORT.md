# Stage 18.3-B-3-4｜性能测试报告（Performance Report）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 基线提交：`612ca2c950ed64e187412bf4976f30c87c43bcee`
- 基准用例：`B34-PERF` in [stage18_3b3_4_pet_special_rewards.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_4_pet_special_rewards.test.ts)

## 1. 测试口径说明

为避免将 B-3-4 自身新增的 `O(1)` 奖励解析与 B-3-2 既有的二分追赶反解/多宠追赶耗时混淆，本报告严格区分三个测量阶段：

1. **`reward_resolution`**：仅调用 [`resolvePetXpReward`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) 解析 `beyond_dao_*`、`special_boss_copper_coffin_lord` 与默认 50% 规则的纯 `O(1)` 开销。
2. **`batch_settlement_solve`**：完整执行 `grantActivePetXpFromKill`（含 `resolvePetXpReward` + B-3-2 动态上限判断 + BigInt 批量二分等级反解 + 溢出保留）。
3. **`catchup_all_pets`**：3 只全满溢出宠物同时触发 `catchupAllOwnedPets` 追赶的批量反解总耗时。

---

## 2. 实测延迟数据（`B34_PERF_SUMMARY`）

| 基准项 ID | 测量阶段 | 迭代次数 | 总耗时 (ms) | 单次均摊 | 结论 |
|---|---|---:|---:|---:|---|
| `PERF-RESOLVE-10K` | `reward_resolution` | `10,000` | `31.7028 ms` | `3,170.28 ns` (`0.0032 ms`) | 纯 `O(1)`，万次解析耗时不足 32ms |
| `PERF-SINGLE-R29-SETTLE` | `batch_settlement_solve` | `1` | `1.6368 ms` | `1.6368 ms` | 单次 R29 千万级跳级实时流畅 |
| `PERF-BATCH-100X-BD10` | `batch_settlement_solve` | `100` | `16.8479 ms` | `0.1685 ms` (`168,479.17 ns`) | 100 次连续 `beyond_dao_10` 无卡顿 |
| `PERF-3PETS-CATCHUP-50X` | `catchup_all_pets` | `50` | `171.1496 ms` | `3.4230 ms` | 3 宠同步跨千万级追赶约 3.4ms |
| `PERF-MAX-SAFE-LEVEL-10X` | `batch_settlement_solve` | `10` | `17.9035 ms` | `1.7904 ms` | `Number.MAX_SAFE_INTEGER` 域反解稳定 |

---

## 3. 结论

1. B-3-4 新增的 `resolvePetXpReward` 平均单次仅 `~3.17 µs`（`O(1)` 常量时间，零逐级循环）。
2. 包含 B-3-2 二分反解在内的完整单次 R29 击杀结算在 `~0.17ms – 1.64ms` 区间，远低于游戏帧预算（16.6ms），在 `Number.MAX_SAFE_INTEGER` 极限等级域下仍稳定在 `~1.79ms`，不存在主线程卡顿或超时风险。
