# Stage 18.3-B-1 第一步交付 7：最终设计推荐、改动范围与待批复清单 (`DESIGN_RECOMMENDATION`)

- **提交日期**：2026-11-30
- **当前状态**：**第一步只读方案已全部完成并暂停，等待人工明确批复后方可进入第二步实施**。

---

## 一、最终推荐方案组合

| 工作包 | 推荐方案 | 一句话核心理由 |
| :--- | :--- | :--- |
| **B1-1（后期首领标尺修复）** | **方案 B：标准递进标尺** | 在不碰 Raw `MONSTERS`、不碰 V11、不碰 12 尊 Mod 特殊首领的前提下，彻底修复祭道 `4,652×` 断崖倒挂与祭道之上 `1e32–1e40` 失控斜坡；将祭道（`1.2e37 → 4.8e37 HP`）与祭道之上（`2.0e41 → 8.0e41 HP`）关底战斗还原为 **`3.5s–14.7s` 真实多回合博弈**，消除 `beyond_dao_10` 普攻归 1 钳制，且 100% 兼容既有 B1-1 测试与在线/离线一致。 |
| **B1-2（R28 开荒生存链重建）** | **方案 C：混合方案**（新增 2 件可锻造 R28 防具 + 武器/星氅精准重定位） | 新增 `渊海星穹道甲` (`top`) 与 `踏渊星纹战靴` (`shoes`)，将防具占比反转至 **88.1% HP / 98.2% DEF**；`渊海劫光战戟` 回归主攻破防（全三流派普攻 100% 破开 `end_quasidi_1`）；`准仙帝法则星氅` 恢复 R28 中期质变价值；Boss 单伤压至 `29.8%–65.4% MaxHP`（彻底消灭首击秒杀），且所有新装仍比 R29 装备低 `35×–216 万×`，零压制后续成长。 |

---

## 二、第二步预计改动文件与精准改动范围

严格遵循最小修改面，仅涉及以下 **5 个源码/测试文件**（零改动存档结构、零改动 `combatSystem.ts` / `offlineSystem.ts` / `statsSystem.ts` / `questSystem.ts` / `pityAndSupplySystem.ts` / V11 / 原著保护锁）：

1. **[`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)**（B1-1 核心）：
   - 新增导出 `JIDAO_MOD_CALIBRATION` 与 `BEYOND_JIDAO_MOD_CALIBRATION` 独立标尺常量（按席位 `1..10` 平滑插值 `hp / atk / def / attackSpeed / ignoreDefRate / ignoreDodgeRate / critDmgReduction`）；
   - 更新 [`applyModGlobalMonsterCalibration`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L196-L276)：当且仅当 `!isV11WeirdEntity && !isSpecialBoss` 且 `bossCategory === 'jidao' | 'beyond_jidao'` 时返回全新校准拷贝对象；其余逻辑零改动。
2. **[`src/game/data/endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)**（B1-2 装备定义）：
   - 新增 2 件 R28 可锻造防具：`eq_quasidi_astral_armor`（渊海星穹道甲）与 `eq_quasidi_void_greaves`（踏渊星纹战靴）；
   - 调整 `eq_quasidi_abyss_halberd` `baseStats`（`atk: 3.0e19, def: 4.0e18, maxHp: 5.0e19`）与 `eq_quasidi_domain_cloak` `baseStats`（`def: 1.6e20, maxHp: 3.2e20, dmgReduction: 0.24`）；
   - **所有 Boss 原始定义、掉落率、noPity、冷却时间 100% 零改动**。
3. **[`src/game/data/skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts)**（B1-2 炼器配方）：
   - 在 `CRAFTING_RECIPES` 中新增 `forge_quasidi_astral_armor`（炼器 Lv.43）与 `forge_quasidi_void_greaves`（炼器 Lv.44），完全使用前置可得材料 `mat_quasidi_origin_stone + mat_xianwang_crown_jade + mat_dark_origin`。
4. **新增测试文件 `src/game/stage18_3b1.test.ts`**：
   - 覆盖 Section 八全部 **9 项 B1-1 测试 + 10 项 B1-2 测试**（祭道/祭道之上运行时校准、阶段无倒挂、Raw 与 Mod-OFF 不变、在线/离线属性与胜负一致、特殊首领与 V11 零受影响、R28 12 套合法构筑生成、零未来装备泄漏、防具生存占比、零首击秒杀、三流派普攻破防、高投入收益、无 0HP 回血依赖、R29 成长不被压缩）。
5. **待批复的既有测试适配点**（见下方第四节，**未经批复绝不改动**）：
   - [`src/game/stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts#L478-L496)（Test 7 `#L478-L496`、Test 10 `#L726-L734`）与 [`src/game/stage18_3a.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3a.test.ts#L213-L254)（Test 3 `#L213-L254`、Test 4A `#L319-L330`）。

---

## 三、第二步测试验证与一键回滚方案

- **测试与回归清单**：
  1. 完整单元测试套件（原有 247 项 + 新增 `stage18_3b1.test.ts` 19+ 项）；
  2. `npm run lint` / `npx tsc --noEmit`（TypeScript 全量静态类型检查）；
  3. `npm run build`（生产包构建验收）；
  4. 必要浏览器渲染与存档兼容性核验（无新增存档字段，旧存档 100% 向前兼容）。
- **低成本回滚方案**：
  - B1-1 所有改动隔离在 `applyModGlobalMonsterCalibration` 的 `jidao / beyond_jidao` 分支内，注释或撤销该 2 个分支即可 100% 恢复原运行时行为；
  - B1-2 仅新增 2 件装备/配方及调整 2 件 R28 装备 `baseStats`，无存档 schema 变更；若极端情况下需回滚，原有玩家存档仍可安全反序列化。

---

## 四、需人工明确批复的 3 项关键决策

在进入第二步编码前，请您明确确认以下三点：

1. **B1-1 标尺选型确认**：
   - 是否批准采用 **方案 B（标准递进标尺：`end_jidao 1.2e37–4.8e37 HP`、`beyond_dao 2.0e41–8.0e41 HP`）**，并接受在 B1-3 重整《三世铜棺之主》前的过渡期内，`beyond_dao_1..10` 暂时高于未改动的 `三世铜棺之主 (3.14e39 HP)`？（若您希望立刻把 `beyond_dao` 压在 `3.14e39` 以下，也可改选方案 A。）
2. **B1-2 装备方案确认**：
   - 是否批准采用 **方案 C（混合方案：新增 `渊海星穹道甲` + `踏渊星纹战靴`，同步重定位 `渊海劫光战戟` 与 `准仙帝法则星氅`）**？
3. **4 条历史“R28 必死”临时断言处理方式批复（重要）**：
   - 既有 `stage18Audit.test.ts`（Test 7 `#L478-L496`、Test 10 `#L726-L734`）与 `stage18_3a.test.ts`（Test 3 `#L213-L254`、Test 4A `#L319-L330`）曾**显式断言 R28 穿 `buildBenchmarkPlayerStateForRealm(28)` 必死于 `0.60s`**（代码注释写明 `"until Stage 18.3-B R28 survival tuning"`）。
   - 请批复采用 **推荐处理方式**：保留全部 247 项测试与 0HP 禁止复活不变量（零删除、零弱化），仅将这 4 处原临时漏洞夹具改为：
     - `Test 3`（0HP 禁止吃药复活）：显式脱去 R28 新防具构造裸甲致死场景，100% 保持原 `0.60s` 阵亡且不吃 `+75HP` 药的严格不变量；
     - `Test 7 / Test 10 / Test 4A`：升级为验证“**脱去 R28 新防具仍诚实撤退，穿齐 B1-2 R28 开荒防具后在线与离线均可稳定存活并击杀**”。

*(以上 7 份设计文件已交付完毕，本阶段已立即停止，等待您的批复指令。)*
