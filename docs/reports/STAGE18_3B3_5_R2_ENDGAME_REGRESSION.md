# Stage 18.3-B-3-5-R2｜R29 终局、宠物与原著/V11 保护全量回归报告

- 测试载体：[`stage18_3b3_5_r2_realm_breakthrough.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)（`B35-R2-04` 第 6–7 段）

---

## 1. R29 突破后终局内容全链路验证（第 8 节 10 项全通）

1. **正常进入仙帝境与解锁区域**：真实突破后 `r2Real.realmIndex === 29`，自动解锁 `endgame_xiandi_domain`。
2. **合法锻造开荒装备**：经 `startCraftingActivity + advanceGame` 合法打造并穿戴 `eq_xiandi_warden_pauldrons`、`eq_xiandi_dawn_halberd`，清除 `end_xiandi_1..5` 后以掉落的 `mat_jidao_ash` 打造 `eq_jidao_ash_spear` 并贯穿 `end_xiandi_6..10`。
3. **`end_xiandi_1..10`**：**`10 / 10` 全数通过**真实 `tickCombat` 击败。
4. **`end_jidao_1..10`**：完成古史线索与传奇人物传承并穿戴过渡神装后，**`10 / 10` 全数通过**真实 `tickCombat` 击败并自然解锁 `endgame_beyond_jidao_domain`。
5. **`beyond_dao_1..10`**：锻造穿戴 `forge_beyond_origin_{warcloak, greaves, talisman}` 后，**`10 / 10` 全数通过**真实 `tickCombat` 击败。
6. **`special_boss_copper_coffin_lord`**：正常挑战并经真实 `tickCombat` 击败三世铜棺之主。
7. **特殊宠物经验与 BigInt 守恒**：击杀三世铜棺之主时，`pet_flame_qilin` 严格获得冻结配置 `SPECIAL_PET_XP_REWARDS.special_boss_copper_coffin_lord` = **`125,000,000,000,000,000,000n`**（`xpBetweenPetLevelsBigInt + rem` 与累计 `getPetCumulativeXpBigInt` 差值零误差），最终人物 `Lv.290,569,446`，麒麟 **`Lv.30,424,296`**（`xp = 74,374,595,107,681n`），严格受限于 `<= getPlayerPetMaxLevel(r2Real)`。
8. **在线 / 离线统一结算一致性**：在 `beyond_dao_10` 与 `special_boss_copper_coffin_lord` 同源状态对照中，在线 `tickCombat` 与离线 `calculateAndApplyOfflineProgress` 均取得 `1` 杀，结算后宠物等级与余量 `bigint` 经验 **100% 相等**。
9. **Model B 属性与属性点守恒**：`computePetBonuses(PETS.pet_flame_qilin, 30424296, stageTier)` 返回有限正数，人物已分配属性严格 `<= getLegalCumulativeAttrBudget(r2Real)`。

---

## 2. Mod 冻结与原著 / V11 保护回归（第 9 节全通）

| 保护规则 / 系统机制 | 回归断言与实测结果 | 状态 |
|---|---|---|
| **Mod 冻结规则** | 真仙前可自由开关（`unfrozen`），破境后与 R29 后 `getModToggleLockStatus(r2Real, 'perfect_zhetian', false).locked === true` | **PASS** |
| **鲲鹏五阶封印** | `checkKunpengNextStage(r2Real).canAdvance === false` | **PASS** |
| **安澜 / 俞陀不可挑战** | 全怪表零可挑战安澜真身或俞陀，V6 完成检查无“挑战安澜/挑战俞陀”条目 | **PASS** |
| **尸骸仙帝真身保护** | `r2Real.ultimateAncientLand.corpseEmperorTrueFormChallengeable` 保持不可挑战 | **PASS** |
| **`aboveHeavensSealed`** | V9 `seaOfRealms.aboveHeavensSealed === true` & V10 `ultimateAncientLand.aboveHeavensSealed === true` | **PASS** |
| **`ultimateCoreDeepSealed`** | `ultimateAncientLand.ultimateCoreDeepSealed === true` | **PASS** |
| **`playerReplacesShiHaoFinalBattle`** | `ultimateAncientLand.playerReplacesShiHaoFinalBattle === false` | **PASS** |
| **`canonUltimateTrueBodiesUntouched`** | `aboveHeavens.canonUltimateTrueBodiesUntouched === true` | **PASS** |
| **V8 / V9 / V10 诊断全项** | `runVolume8Diagnostics` / `runVolume9Diagnostics` / `runVolume10Diagnostics` 全部 `status === 'pass'` | **PASS** |
| **V11 1000T / 5000T Boss** | `v11_boss_source_reflection.hp === 1e15`（1000T）、`v11_boss_beginningless_shadow.hp === 5e15`（5000T）原样无改 | **PASS** |
