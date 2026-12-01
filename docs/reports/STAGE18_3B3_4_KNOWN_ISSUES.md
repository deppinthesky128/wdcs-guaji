# Stage 18.3-B-3-4｜已知问题与后续衔接清单（Known Issues & Next Stage Boundary）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 当前范围：Stage 18.3-B-3-4 已实施完成并验证；严禁越界进入 B-3-5、合并 `main` 或部署 Pages。

## 1. 已知客观现象与边界说明（非本阶段缺陷）

1. **上游 `MonsterDefinition.xpReward`（人物击杀经验）仍使用 JS `number`**：
   - 在 R29 `beyond_dao_1..10` 与 `special_boss_copper_coffin_lord` 上，原怪物字段 `xpReward` 取值在 `1.6777216e+19 .. 1.6777216e+22` 之间，已高于 `Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）。
   - 按冻结约束，B-3-4 **不得改动**怪物原始 `xpReward` 数值与 `grantPlayerXp` 人物升级逻辑。因此对于未配置 `petXpReward` 且 `playerXpReward > Number.MAX_SAFE_INTEGER` 的外部通用数字输入，`resolvePetXpReward` 会在返回体中诚实标记 `legacyPrecisionLost: true`，不伪造已损失的 IEEE-754 低位有效数字。
   - **现状缓解**：所有 11 个 R29 特殊高阶 Boss 均已启用独立十进制整数字符串 `petXpReward`，完全绕过 `xpReward` 浮点精度损失，达成 `legacyPrecisionLost: false`。

2. **R29 特殊 Boss 限时刷新机制对离线的客观约束**：
   - `beyond_dao_1..10`（`respawnSec = 3600`）与 `special_boss_copper_coffin_lord`（`respawnSec = 21600`）属于限时 Boss，单次击杀后进入固定冷却窗口；对于短周期离线（如 60 秒）均稳定结算为 `kills = 1`，与在线首杀 100% 对等；批量多连杀统计逻辑在常规可连续刷新怪物（如 `wild_rabbit`）上已完成端到端验证。

3. **阶段严格边界（留待后续 B-3-5/独立阶段处理）**：
   - 本阶段仅完成了奖励精度重构与统一击杀入口收敛，未改动离线挂机 UI 文案、宠物面板 UI 细节或 Mod 全局后续微调项；如 UI 需要额外展示高阶精确数值提示或特殊 Boss 宠物经验角标，属于后续阶段范围。
