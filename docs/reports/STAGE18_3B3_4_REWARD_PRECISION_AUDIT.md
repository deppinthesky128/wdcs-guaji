# Stage 18.3-B-3-4｜奖励精度审计报告（Reward Precision Audit）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 基线提交：`612ca2c950ed64e187412bf4976f30c87c43bcee`
- 主干冻结：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`

## 1. 审计结论总览

Stage 18.3-B-3-4 为 `MonsterDefinition` 新增可选十进制整数字符串字段 `petXpReward?: string`（[types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L546-L547)），并在 `src/game/systems/petXpSystem.ts` 中建立 O(1) 统一奖励解析入口 [`resolvePetXpReward`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts)。

核心结论：

1. **11 个 R29 特殊 Boss 全部采用十进制整数字符串持久化定义**：配置常量 `SPECIAL_PET_XP_REWARDS`（[endgameBossData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L568-L580)）与静态校验测试 `B34-T1` 通过逐字符与 `BigInt` 等值校验，零 IEEE-754 浮点科学计数法失真，100% 满足 `legacyPrecisionLost = false` 与 `verifiedExactBigInt = true`。
2. **默认 50% 规则在 `BigInt` 域整除完成**：当怪物未配置 `petXpReward` 时，统一采用 `resolvePetXpReward` 对安全 `playerXpReward` 转为 `BigInt` 后执行 `rewardBigInt / 2n`（等价 `floor(playerXpReward / 2)`），零浮点误差、零 `NaN`/`-Infinity` 污染。
3. **诚实区分上游 `Number` 精度损失与自身定义精度**：对超过 `Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）的上游 `number` 输入（如 `1e20`、`1.6777216e+21`），系统不伪造已丢失的低位比特，而是以 `'legacy_number'` 标注并诚实标记 `legacyPrecisionLost: true`，同时按整数语义换算其 50% 并记录审计信息。
4. **超上限 fail-closed 拒收机制**：所有经 `petXpReward` 传入的十进制整数字符串若超过 `MAX_PET_XP_BIGINT`（`10n ** 60n`），明确归类 `'pet_xp_reward_overflow_rejected'`（[types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L797)）并在 `B34-T7` 中验证拒收。

---

## 2. R29 特殊 Boss `petXpReward` vs 人物 `xpReward` 实测对照

以下数据来自 [STAGE18_3B3_4_SPECIAL_PET_XP_REWARDS.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_SPECIAL_PET_XP_REWARDS.csv)（由 `B34-T1` 实测生成）：

| boss_id | boss_name | player_xp_reward_number (冻结未改) | pet_xp_reward_decimal (精确十进制) | resolved_rule_type | source_data_type | legacy_precision_lost_pet | verified_exact_bigint |
|---|---|---:|---:|---|---|---:|---:|
| `beyond_dao_1` | 诡异源主·太溟 | `16777216000000000000` | `8388608000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_2` | 诡异源主·无始 | `167772160000000000000` | `20971520000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_3` | 诡异源主·空寥 | `1.6777216e+21` | `41943040000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_4` | 诡异源主·元翳 | `1.6777216e+22` | `83886080000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_5` | 诡异源主·鸿蒙 | `1.6777216e+22` | `83886080000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_6` | 诡异源主·墟沌 | `1.6777216e+22` | `83886080000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_7` | 诡异源主·妄初 | `1.6777216e+22` | `83886080000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_8` | 诡异源主·寂冥 | `1.6777216e+22` | `83886080000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_9` | 诡异源主·浊元 | `1.6777216e+22` | `83886080000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `beyond_dao_10` | 诡异源主·归虚 | `1.6777216e+22` | `83886080000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |
| `special_boss_copper_coffin_lord` | 三世铜棺之主 | `100000000000000000000` | `125000000000000000000` | `special_monster_pet_xp` | `decimal_string` | `false` | `true` |

审计说明：
- 11 个 Boss 的 `player_xp_reward_number` 全部高于 `Number.MAX_SAFE_INTEGER`，原生 `number` 字段仅保留约 53 bit 有效尾数；本阶段按冻结原则**严格不修改** `xpReward` 数值与人物 `grantPlayerXp` 逻辑。
- 对应的 `petXpReward` 全部以未经过 `number` 中转的纯十进制整数字符串直接写入配置，由 `resolvePetXpReward` 直接解析为精确 `BigInt`，避免从 IEEE-754 `number` 转换或再乘 `0.5` 带来的精度污染与数值失控。
- `beyond_dao_4..10` 全数由原先等效 `8.388608e+21` 折算至 `83886080000000000000`（`8.388608e+19`），`special_boss_copper_coffin_lord` 设定为 `125000000000000000000`（`1.25e+20`），完全吻合批准数值蓝本。

---

## 3. 边界、异常与叠加防护验证结果

根据 `B34-T2`、`B34-T3` 与 `B34-T7..T10` 实测（[STAGE18_3B3_4_TEST_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_4_TEST_MATRIX.csv)）：

1. **输入来源覆盖（`B34-T2`）**：完整通过 9 类输入校验——安全 `number`、纯 `BigInt`、纯十进制字符串、奇数经验（向下取整）、`0`、负数（安全归零）、小数、`invalid` 非法字符串、以及不安全大数 `1e20`（诚实报告 `legacyPrecisionLost: true`）。
2. **专属配置优先不叠加（`B34-T3`）**：构造 `xpReward = 1000000` 且 `petXpReward = '1234567890123456789012345'` 的测试怪物，解析结果精确为 `1234567890123456789012345n`，**未额外叠加** 默认 `50%`（即 `500000n`），且人物 `xpReward` 保持不变。
3. **跨模块传播一致性**：检查 [globalBalanceData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts) 与 [modSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts) 中的对象拷贝与展示映射（`calibrateBeyondR29SequentialBoss`、`applyModGlobalMonsterCalibration`、`getDisplayMonster`），均使用对象展开保留 `petXpReward` 字段，未发生字段丢失。
4. **超大值及超限审计（`B34-T7`）**：验证 `1e15` 至 `MAX_PET_XP_BIGINT`（`10n ** 60n`）的精确 `BigInt` 累计守恒；对 `MAX_PET_XP_BIGINT + 1n` 输入严格按 `'pet_xp_reward_overflow_rejected'` 边界拒收（fail-closed），未产生静默截断或负数回绕。
