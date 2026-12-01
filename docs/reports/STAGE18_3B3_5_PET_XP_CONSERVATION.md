# Stage 18.3-B-3-5｜宠物经验守恒审计报告（Pet XP & Catch-Up Conservation）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`
- 测试用例：`B35-PHASE2`（[stage18_3b3_5_final_acceptance.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_final_acceptance.test.ts)）

---

## 1. 守恒公式与独立审计范围

本阶段使用独立于单次发奖返回值的 `BigInt` 累计总经验校验不变量：

$$\text{totalCum}(L, r) = C_{\mathrm{pet}}(L) + r,\quad \text{验证 } \text{totalCum}_{\text{init}} + \Delta_{\text{reward}} = \text{totalCum}_{\text{final}}$$

全部检验结果（来自 `B35_AUDIT_SUMMARY.conservation` 与 [STAGE18_3B3_5_TEST_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_TEST_MATRIX.csv)）：

| 审计维度 | 实测用例与边界 | 守恒验证结果 |
|---|---|---|
| 普通怪与连续/批量击杀 | `wild_rabbit`（`xpReward = 14` → `7n/kill`），10 次逐杀 vs 单次 `killCount = 10` | 两者最终 `level` 与剩余 `xp` 完全相同，总计 `70n`，`0n` 丢失或凭空增加 |
| 仅当前出战宠获得击杀经验 | 同场同时持有 `pet_flame_qilin`（出战）与 `pet_bamboo_hound`（`Lv.1, xp = 500,000n`，未出战） | `pet_bamboo_hound` 在 `10x` 击杀后保持 `Lv.1, 500,000n`，未出战获经验 `0n` |
| 11 个 R29 特殊 Boss 逐一实测 | `beyond_dao_1..10` 与 `special_boss_copper_coffin_lord`（零抽样、逐个独立跑通） | **11 / 11** 精确匹配 `SPECIAL_PET_XP_REWARDS`，总累计 `BigInt` 守恒误差 `0n` |
| 达到/超过人物等级后溢出留存 | 人物 `Lv.100` 时出战 `pet_flame_qilin` 击杀 `beyond_dao_1` | 宠物保持 `Lv.100`（未突破人物上限），`pet.xp` 完整留存 `8388608000000000000n` |
| 人物升级后全部已拥有宠物追赶 | 持 3 宠（含历史溢出 `10^15n` / `10^14n` / `beyond_dao_1` 溢出）分段连升 3 次（`1e14 + 1e16 + 1e19`）对比单次批量升级 | 三宠各自最终等级、剩余经验、总累计 `BigInt` **分步 ≡ 批量**，`0n` 创造、`0n` 清空 |
| 追赶幂等性 | 追赶完成态再次调用 `catchUpOwnedPetsToPlayerLevel` | `petsUpdated = 0`，`totalLevelsGained = 0` |
| 异常输入与超限阻断 | 负经验 `-5`、小数 `1.5`、非法串 `'not_a_number'`、科学串 `'1e61'`、超 `MAX_PET_XP_BIGINT+1n`、错配键名、无效 `activePetId`、上游 `1e20` | 全部按策略拒收或清零，已存 `12345n` 经验毫发无损，错配键清除、无效 `activePetId` 归 `null`，`1e20` 诚实标 `legacyPrecisionLost = true` |

---

## 2. 结论

宠物经验从奖励解析（`resolvePetXpReward`）、单/批量击杀结算（`grantActivePetXpFromKill`）、动态封顶溢出保留到人物升级全宠追赶（`catchUpOwnedPetsToPlayerLevel`），全面实现 `BigInt` 级守恒与 fail-closed 异常防护（**P0 = 0、P1 = 0**）。
