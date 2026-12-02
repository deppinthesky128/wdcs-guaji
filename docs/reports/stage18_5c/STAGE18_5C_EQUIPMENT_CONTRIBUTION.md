# Stage 18.5-C｜R26–R29 装备属性贡献专项审计报告

- **审计数据源**：[`items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L183-L477)、[`inventorySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/inventorySystem.ts#L157)、[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L463-L538)

---

## 一、合法样本构建规范与工程真实约束披露

1. **强化上限事实核查**：尽管 [`statsSystem.ts:470`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L470) 预留了 `1 + enhanceLevel * 0.1` 系数，但全库 [`inventorySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/inventorySystem.ts#L157) 初始化为 `enhanceLevel: 0` 且**无系统级装备强化增量入口**。因此本报告所有样本严格遵守 **`enhanceLevel: 0`、原生 `rarity`、0 伪造词条**，杜绝非法放大。
2. **三类对照样本定义**（均同境界、同等级 `1+10r`、同属性点、全合法技能功法天赋、NoDao 基准，在 Mod ON 下测算）：
   - **构筑组 1｜无装备基准组 (`NoGear`)**：15–17 槽全空。
   - **构筑组 2｜常规前置合法装备组 (`RegGear`)**：严格剔除“只能从当前/后续终局禁域 Boss 本身或极低概率特殊首领掉落”的装备——即仅穿戴“入场该境界前/靠采集与炼器即可合法拥有”的常规装（例如：R26 不含 `eq_xianwang_crown_armor`；R27 不含 `eq_xianwang_void_halberd`；R28 含可锻造 `quasidi_*` 三件但不含特殊 Boss 装与掉落披风；R29 含可锻造 `xiandi_dawn_halberd` 与 `warden_pauldrons`，不含祭道/超脱/铜棺/剑胎）。
   - **构筑组 3｜高配合法装备组 (`HighGear`)**：完整装配该境界实际获取途径 `effectiveMinRealm <= r` 的全部最强合法装备（其中 R29 亦另行剥离了仅由 `beyond_dao` 前序通缉后方获得的 `copper_coffin` 作子档对比）。

---

## 二、R26–R29 装备贡献率实测矩阵（HP / ATK / DEF 独立核算）

`装备属性贡献率 = (装备组最终属性 - 无装备组最终属性) / 无装备组最终属性`

| 境界 | 样本组 | 主武器 | 最终 HP | 最终 ATK | 最终 DEF | HP 贡献率 | ATK 贡献率 | DEF 贡献率 |
|---|---|---|---:|---:|---:|---:|---:|---:|
| **R26 仙尊** | **无装备组** | — | `1.691e13` | `2.409e12` | `9.511e11` | `0%` | `0%` | `0%` |
| **R26 仙尊** | **常规前置 (`RegGear`)** | `eq_emperor_dao_blade` | `1.725e13` | `2.470e12` | `9.583e11` | **`+2.00%`** | **`+2.50%`** | **`+0.76%`** |
| **R26 仙尊** | **高配 (`HighGear`)** | `eq_emperor_dao_blade` | `3.719e15` | `2.469e12` | `2.195e14` | **`+21,895%` (`2.19e4%`)** | **`+2.49%`** | **`+22,983%` (`2.30e4%`)** |
| **R27 仙王** | **无装备组** | — | `2.042e14` | `3.023e13` | `1.177e13` | `0%` | `0%` | `0%` |
| **R27 仙王** | **常规前置 (`RegGear`)** | `eq_v11_seal_origin_sword` | `4.103e15` | `4.030e13` | `2.517e14` | **`+1,910%`** | **`+33.3%`** | **`+2,040%`** |
| **R27 仙王** | **高配 (`HighGear`)** | `eq_xianwang_void_halberd` | `4.079e15` | `3.380e17` | `2.500e14` | **`+1,898%`** | **`+1,118,055%` (`1.12e6%`)** | **`+2,024%`** |
| **R28 准仙帝** | **无装备组** | — | `5.476e15` | `7.663e14` | `3.182e14` | `0%` | `0%` | `0%` |
| **R28 准仙帝** | **常规可锻 (`RegGear`)** | `eq_quasidi_abyss_halberd` | `4.181e23` | `6.576e22` | `2.065e23` | **`+7.63e9%`** | **`+8.58e9%`** | **`+6.49e10%`** |
| **R28 准仙帝** | **高配 (`HighGear`)** | `eq_quasidi_abyss_halberd` | `8.632e23` | `7.567e22` | `4.001e23` | **`+1.58e10%`** | **`+9.87e9%`** | **`+1.26e11%`** |
| **R29 仙帝** | **无装备组** | — | `1.123e18` | `1.507e17` | `6.472e16` | `0%` | `0%` | `0%` |
| **R29 仙帝** | **仙帝过渡可锻 (`RegGear`)** | `eq_xiandi_dawn_halberd` | `4.031e29` | `1.508e29` | `2.676e28` | **`+3.59e13%`** | **`+1.00e14%`** | **`+4.14e13%`** |
| **R29 仙帝** | **高配全装 (`HighGear`)** | `eq_mod_three_era_copper_coffin` | `1.605e41` | `1.855e37` | `8.876e38` | **`+1.43e25%`** | **`+1.23e22%`** | **`+1.37e24%`** |

*(注：R26 `HighGear` vs `RegGear` ATK 因佩戴 `eq_v9_law_ward_cloak` 等微调差异呈现 `2.469e12` vs `2.470e12`，差额在 `0.04%` 词条舍入之内；R29 无铜棺但有 `eq_jidao_ash_spear + beyond_origin_*` 的 `PreCoffin` 组面板为 `1.60e41 HP / 1.86e37 ATK / 8.88e38 DEF`，证明即便没有铜棺依然达同数量级。)*

---

## 三、核心问题与结构回答

1. **装备是否仍是后期有效成长来源？**
   - **不仅是有效来源，在 R27–R29 已变为“绝对主导来源”**。在 R28–R29，单靠人物等级/境界/天赋只能达到 `10^15–10^18`，装备直接将总属性抬升 `10^8×–10^23×`，贡献占比超过 `99.99999%`。
2. **装备贡献是否随境界上升而异常稀释？**
   - **恰恰相反：R26 存在武器暂时失效稀释，R27–R29 则是人物基础被装备极限稀释**：
     - **R26 武器稀释异常**：R26 没有本境武器（沿用 R24 `eq_emperor_dao_blade` `4.5e7` ATK），相比 R26 `realm.bonuses.atk`（`1.12e10`）完全淹没，**R26 武器 ATK 贡献率仅 `+2.49%`**；而同境防具 `eq_xianwang_crown_armor`（`4.5e11 DEF / 6.8e12 HP`）一口气提供 `+21,895%` HP 与 `+22,983%` DEF。
     - **R27 武器暴冲 vs 前置入场断层**：R27 新增 `eq_xianwang_void_halberd`（`3.8e14 ATK`）贡献 `+1,118,055%` ATK，但**仅由 `end_xianwang_1..10` 自身掉落且无锻造配方**；导致刚入 R27 的 V10/V11 锻造装玩家（`4.03e13 ATK`）完全打不动 R27 本境小怪/Boss，形成 **P2 级自闭环入场武器卡点**。
3. **装备是否过度决定后期战斗胜负？**
   - **在“跨大阶门槛”上决定胜负**：不穿对应阶位装备（如 R27 无 halberd 挑战仙王域、R28 不锻造 `quasidi`、R29 不锻造 `xiandi/beyond`）在任何构筑下胜率均为 `0%`；但在**同阶常规已达成锻造线**下（例如 R28 穿 `quasidi`、R29 阶段一穿 `xiandi_dawn_halberd`、阶段二穿 `jidao_ash_spear + beyond_origin`），**不再依赖超低掉率欧皇神兵即可 `100%` 胜出**。
4. **不同装备配置是否仍有可感知的战斗表现差异？**
   - **有清晰梯度**：如 R26 有无 `eq_xianwang_crown_armor` 使 `HighGear` 比 `RegGear` 对 `boss_v9_dt_tide_harbinger` 胜率从 `0–25%` 跃至 `90–100%`；R28 有无 `eq_quasidi_astral_armor`（由 `stage18Audit.test.ts` 验证）决定 `0.6s` 败退 vs `100%` 通关；R29 必须先换 `eq_xiandi_dawn_halberd` 才能推进至 `jidao`，再换 `beyond_origin_*` 才能攻略 `beyond_dao_1..10`。
