# Stage XII-BATCH4-D-C｜五件关键装备、打造配方与戒指槽安全保护实施报告

> 实施分支：`test/xii-batch4-d-c`  
> 父分支 / 父提交：`test/xii-batch4-d-b-fix-01` / `2dc0232d2082b4b979235337b011b63b9620b5da`  
> `main` 基线（未修改、未合并、未建 PR）：`c795116671eca35e4986c8c38813f89dac7d8079`  
> 历史报告与 CSV 保护：`Stage-XII-BATCH4-D-B*.md`、`Stage-XII-BATCH4-D-A*.md`、`Stage-XII-BATCH4-D-DESIGN-01*.md`、`Stage-XII-BATCH4-C*.md` 及全部 45 份 Stage 18.3 CSV 均完整保留未改动  
> 最终提交：`feat(v12): implement Batch4-D-C 5 key V12 gear, recipes, and safe ring slot priority`（最终 SHA 见交付回执及 `git rev-parse HEAD`）

---

## 1. Git 基线与实际修改文件统计

| 类型 | 文件路径 | 实际 diff 统计（相对 `2dc0232d`） | 变更职责 |
|---|---|---:|---|
| 修改 | `src/game/types.ts` | `+2 / -0` | 在 `CraftingRecipe` 新增可选声明字段 `requiredV12PlotFlags?: readonly string[]` 与 `requiredV12CoreReturnVerified?: boolean` |
| 修改 | `src/game/data/volume12WorldData.ts` | `+224 / -0` | 独立导出 `VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS`（严格 3 T2 + 2 T3 五件关键装备）与 `VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES`（五件配方）；完整保留历史 19 项 `VOLUME12_ITEMS` 与 6 项 `VOLUME12_RECIPES` 不变 |
| 修改 | `src/game/data/items.ts` | `+6 / -1` | 将 `VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS` 并入权威物品表 `ITEMS` |
| 修改 | `src/game/data/skills.ts` | `+6 / -1` | 将 `VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES` 并入正式打造配方表 `CRAFTING_RECIPES` |
| 修改 | `src/game/systems/volume12System.ts` | `+51 / -8` | 增强 `checkV12RecipeAuthority`：校验 `requiredV12PlotFlags` 及经 `resolveVerifiedBatch4CCoreAndNetherworld` 实证重算的 `coreReturnVerified === true`（防状态字段伪造），锁定 `craft_v12_t2_nether_account_ring` 的 P6 + H04 归流双门禁 |
| 修改 | `src/game/systems/inventorySystem.ts` | `+104 / -16` | 重构 `resolveEquipmentTargetSlot`（按 `ring2 → ring5 → ring6 → ring1 → ring3 → ring4` 查找空置已解锁戒孔，满员返回 `null`，绝不回退覆盖 `ring1`）；导出 `V12_RING_AUTO_EQUIP_PRIORITY`、`V12_PROTECTED_RING_ITEM_IDS`、`isProtectedRingItemId`；向后兼容扩展 `equipInventoryItem(state, uid, options?)` 支持 `{ targetSlot, allowProtectedOverride }` 并在 `autoEquipBestGear` 中锁定已穿戴受保护历史关键戒指 |
| 新增 | `src/game/stage_xii_batch4_d_c.test.ts` | `+671 / -0` | 新增 `D-C-01` ~ `D-C-05` 共 5 组专项测试，覆盖装备/配方清单、权威与 H04 门禁、在线/离线打造与存读档、多戒孔优先序与受保护戒指防覆盖、`M_gear` 生产实测与零 D-D 泄漏 |
| 新增 | `docs/reports/Stage-XII-BATCH4-D-C.md` | 本文件 | Batch4-D-C 实施与验收独立报告 |

---

## 2. 五件 V12 关键装备最终数据表（3 T2 + 2 T3，无第六件）

全部新装均配置 `reqRealmIndex: 29`、`rarity: 'primordial'`、`enhanceLevel = 0`（不开放强化/精炼）、`modId: 'perfect_zhetian'`；副攻严格控制在同阶武器（T2 `eq_v12_t2_ten_fiends_halberd` `atk=6.5e22`；T3 `eq_v12_t3_jidao_origin_sword` `atk=4.2e23`）的 **25% 以内**；机制联动仅登记于描述说明，本阶段 **0%** 接入运行时：

| 装备 ID | 名称 | Tier | 槽位 | `baseStats` 核心属性 | 副攻占比（同阶武器） | D-D 联动定位（本阶段未接入） |
|---|---|---|---|---|---:|---|
| `eq_v12_t2_abyss_gaze_crown` | V12-T2·深渊洞微冠 | **T2** | `helmet` | `atk: 1.3e22`, `def: 1.25e23`, `maxHp: 1.25e24`, `dmgReduction: 0.24`, `comprehension: 4200` | `20.00%` | 探索型（激活 `slot_explore` 时计时 `+8%`） |
| `eq_v12_t2_nether_account_ring` | V12-T2·幽冥归流戒 | **T2** | `ring2` | `atk: 1.5e22`, `def: 8.5e22`, `maxHp: 8.5e23`, `critRate: 0.24`, `armorPen: 0.28` | `23.08%` | 古地府/抗蚀/机制减伤（`0.92` & `-0.05`） |
| `eq_v12_t2_samsara_purify_belt` | V12-T2·净世束心带 | **T2** | `belt` | `atk: 1.1e22`, `def: 1.35e23`, `maxHp: 1.35e24`, `dmgReduction: 0.28`, `maxQi: 9.0e23` | `16.92%` | 抗蚀型（危险区 `0.90` & 在线丹药稳固） |
| `eq_v12_t3_primal_shatter_gauntlets` | V12-T3·震源裂岳腕 | **T3** | `gloves` | `atk: 9.8e22`, `def: 5.2e23`, `maxHp: 4.8e24`, `critRate: 0.32`, `armorPen: 0.36`, `attackSpeed: 0.26` | `23.33%` | 战斗型（激活 `slot_combat` 护盾态 `offenseMult +0.06`） |
| `eq_v12_t3_celestial_origin_pendant` | V12-T3·源初共鸣珏 | **T3** | `necklace` | `atk: 9.2e22`, `def: 4.8e23`, `maxHp: 6.2e24`, `maxQi: 4.5e24`, `critRate: 0.30`, `comboRate: 0.20` | `21.90%` | 共鸣型（3 槽全开且 ≥2 印刻时 `η_mech.defenseTakenMult -0.04`） |

> 槽位注记：项目 `EquipmentSlot` 联合类型为 19 个精确键（`ring1`..`ring6`），因此 `eq_v12_t2_nether_account_ring` 静态 `slot` 锚定 `'ring2'`；穿戴入口按 `def.slot.startsWith('ring')` 统一按优先序分配至空置戒孔。

---

## 3. 五件打造配方材料数量、门禁与平衡依据

对照既定同阶配方与采集速率制定（既定 `gather_v12_*` 每次 `6.0–7.5s` 产 `1–2` 份，`craft_v12_t2_ten_fiends_halberd` 耗材 `8+6`、`9.0s`；`craft_v12_t3_jidao_origin_sword` 耗材 `10+6`、`10.0s`；全程 **0 依赖 `mat_v12_dao_trace_residue`**）：

| 配方 ID (`CRAFTING_RECIPES`) | 输出装备 | 炼器 Lv | 权威门槛与附加世界实证门禁 | 材料配比（冻结材料清单） | 耗时 / 经验 / 熟练度 | 平衡依据 |
|---|---|---:|---|---|---:|---|
| `craft_v12_t2_samsara_purify_belt` | `eq_v12_t2_samsara_purify_belt` | **96** | **`P4`** + R29 | `mat_v12_grey_fog_wood ×6` + `herb_v12_soul_calming_grass ×6` | `8.5s` / `5600` / `220` | 略低于 T2 武器（Lv.97，`8+6`），适配缓冲初期抗蚀过渡 |
| `craft_v12_t2_abyss_gaze_crown` | `eq_v12_t2_abyss_gaze_crown` | **97** | **`P5`** + R29 | `mat_v12_core_black_gold ×6` + `mat_v12_grey_fog_wood ×8` | `9.0s` / `6400` / `250` | 对齐核心入口黑金产线与外围灵木（共 14 材） |
| `craft_v12_t2_nether_account_ring` | `eq_v12_t2_nether_account_ring` | **97** | **`P6`** + R29 + **`flag_v12_netherworld_returned_to_core`** + **真实验证 `coreReturnVerified === true`** | `mat_v12_soul_sand ×8` + `mat_v12_burial_iron ×6` + `mat_v12_star_vein_gold ×6` | `9.2s` / `6600` / `260` | 锚定三条古通道三材（共 20 材）；门禁严格锁 `P6`+H04 归流实证，不提前抬升至 P7 且防字段伪造 |
| `craft_v12_t3_primal_shatter_gauntlets` | `eq_v12_t3_primal_shatter_gauntlets` | **99** | **`P7`** + R29 | `mat_v12_core_black_gold ×9` + `mat_v12_fiend_bone_shard ×8` | `10.0s` / `7800` / `300` | 对齐 T3 终局锻材黑金与十凶骨（略高于 `t3_void_step_greaves` 8+6，体现 P7 护腕定位） |
| `craft_v12_t3_celestial_origin_pendant` | `eq_v12_t3_celestial_origin_pendant` | **99** | **`P8`** + R29 | `mat_v12_core_black_gold ×10` + `mat_v12_star_vein_gold ×8` | `10.5s` / `8200` / `320` | 对标 P8 终局核心首饰最高工序耗时（`10.5s`，共 18 高阶材） |

---

## 4. 戒指槽安全策略（自动穿戴与显式替换）

1. **自动空槽优先级（`V12_RING_AUTO_EQUIP_PRIORITY`）**：`ring2 → ring5 → ring6 → ring1 → ring3 → ring4`（仅扫描当前 `getUnlockedRingCount(state.realmIndex)` 已解锁且空置的戒孔）。
2. **禁止默认覆盖 `ring1`**：`resolveEquipmentTargetSlot` 在所有已解锁戒孔满员时强制返回 `null`，彻底移除旧逻辑 `empty ?? 'ring1'`。
3. **硬保护名单（`V12_PROTECTED_RING_ITEM_IDS`）**：
   - `eq_v11_beginningless_ring`
   - `eq_mod_bone_seal_ring`
   - `eq_mod_bone_ruler_ring`
   - 在无安全空槽时，两参自动穿戴 `equipInventoryItem(state, uid)` 或未指定 `targetSlot` 时一律拒绝并保留背包/装备/面板零副作用；`autoEquipBestGear(state)` 同样锁定受保护戒孔，禁止静默换下。
4. **显式替换接口（`equipInventoryItem(state, uid, options?)`）**：
   - 保留 2 参调用完全兼容（含非戒指部位原有穿戴替换规则）；
   - 当指定 `{ targetSlot }` 且通过槽位合法性、类型匹配与境界解锁校验后：
     - 目标槽位空置或为普通戒指 → 直接完成替换，旧戒回收入背包；
     - 目标槽位装备受保护戒指 → 仅当同时显式传入 `{ targetSlot, allowProtectedOverride: true }` 方可执行替换，否则拒绝且状态零修改。

---

## 5. `M_gear` 生产函数实测矩阵（与 R1 推算对照）

以下数据均在接通五件装备后直接调用生产函数 `evaluateV12GearMultiplier(state)` 与 `evaluateV12PanelMultipliers(state)` 实时测得（`rarity: 'primordial'`，`M_sys = 1.0`, `M_realm = 1.0`）：

| 情景编号与说明 | 核心装备与槽位构成 | `(enhanceLevel, affixes)` | `contributingSlots` | `balancedRoleBonus` | 生产实测 `mGear` | R1 设计推算对照 | 偏差与上限判定 (`<=12.5`) |
|---|---|---|---:|---:|---:|---:|---|
| 1. R28/R29 纯旧装 | `weapon`: `eq_jidao_ash_spear`, `top`: `eq_xiandi_eternal_robe`, `shoulder`: `eq_jidao_origin_armor`, `necklace`: `eq_beyond_origin_talisman`, `cloak`: `eq_beyond_origin_warcloak`, `shoes`: `eq_beyond_origin_greaves`, `ring1`: `eq_v11_beginningless_ring`, `ring3`: `eq_mod_bone_seal_ring`, `ring4`: `eq_mod_bone_ruler_ring` | `(0, 0)` | 9 | `1.50` | **`3.0119x`** | `3.0119x` | 0.0000（一致） |
| 2. 现 4 件 V12 裸配 | `weapon`(`eq_v12_t3_jidao_origin_sword`), `top`(`eq_v12_t3_ancestor_crown_armor`), `cloak`(`eq_v12_t2_fiends_guard_cloak`), `shoes`(`eq_v12_t3_void_step_greaves`) | `(0, 0)` | 4 | `1.50` | **`4.7977x`** | `4.7977x` | 0.0000（一致） |
| 3a. 现 4 V12 + 5 旧装（裸配） | 情景 2 + `shoulder`/`necklace`/`ring1`/`ring3`/`ring4` | `(0, 0)` | 9 | `1.50` | **`5.0821x`** | `5.0821x` | 0.0000（一致） |
| 3b. 现 4 V12 + 5 旧装（4 词缀） | 同 3a | `(0, 4)` | 9 | `1.50` | **`6.4725x`** | `6.4725x` | 0.0000（一致） |
| 4a. **9 V12 + 4 关键旧装（无词缀）** | 情景 2 + **新 5 件**(`helmet` T2, `ring2` T2, `belt` T2, `gloves` T3, `necklace` T3) + `shoulder`/`ring1`/`ring3`/`ring4` | `(0, 0)` | 13 | `1.50` | **`7.4595x`** | `7.4595x` | **0.0000（精确一致）** |
| 4b. **9 V12 + 4 关键旧装（4 词缀）** | 同 4a | `(0, 4)` | 13 | `1.50` | **`10.1300x`** | `10.1300x` | **0.0000（精确一致）** |
| 4c. 仅新增 5 V12 裸穿 | 仅 `helmet`/`ring2`/`belt`/`gloves`/`necklace` | `(0, 0)` | 5 | `0.40` | **`3.8342x`** | — | 基线补测（合规） |
| 4d. 仅新增 5 V12（4 词缀） | 同 4c | `(0, 4)` | 5 | `0.40` | **`5.1450x`** | — | 基线补测（合规） |
| 5a. **19 槽满配 (9 V12 + 10 旧装，无词缀)** | 4a + `bottom`/`earring`/`eyewear`/`medal`(`eq_asc_t9_*`) + `ring5`(`eq_asc_t9_ring1`) + `ring6`(`eq_asc_t8_ring1`) | `(0, 0)` | 19 | `1.50` | **`7.8007x`** | `7.8007x` | **0.0000（精确一致）** |
| 5b. **19 槽满配 (9 V12 + 10 旧装，4 词缀)** | 同 5a | `(0, 4)` | 19 | `1.50` | **`10.6550x`** | `10.6550x` | **0.0000（精确一致）** |
| 6. 极限越界压力情境 | 同 5a | `(15, 4)` | 19 | `1.50` | **`12.5000x`** | `12.5000x` | **触发 `min(12.5, raw)` 封顶，合规定界** |

---

## 6. 测试与全量回归结果

### 6.1 专项套件实测（`npm run lint` 与 `npm run build` 均 0 错误通过）

| 套件 | 执行命令 | 测试数 / 套件数 | 通过 | 失败 | 跳过 |
|---|---|---:|---:|---:|---:|
| **D-C 专项** (`stage_xii_batch4_d_c.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_c.test.ts` | 5 / 1 | **5** | **0** | 0 |
| **D-A 回归** (`stage_xii_batch4_d_a.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_a.test.ts` | 14 / 1 | **14** | **0** | 0 |
| **D-A-FIX-01 回归** (`stage_xii_batch4_d_a_fix01.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_a_fix01.test.ts` | 7 / 1 | **7** | **0** | 0 |
| **D-B 回归** (`stage_xii_batch4_d_b.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_b.test.ts` | 8 / 1 | **8** | **0** | 0 |
| **D-B-FIX-01 回归** (`stage_xii_batch4_d_b_fix01.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_b_fix01.test.ts` | 9 / 1 | **9** | **0** | 0 |
| **联合合计** | 五套联合执行 | **43 / 5** | **43** | **0** | 0 |

### 6.2 专项域全量回归

| 测试域 | 执行命令 | 测试数 / 套件数 | 通过 | 失败 | 跳过 | 退出码 |
|---|---|---:|---:|---:|---:|---:|
| **V12 全量** | `node --import tsx --test src/game/stage_xii_*.test.ts` | **279 / 30** | **279** | **0** | 0 | `0` |
| **XI.17 全量** | `node --import tsx --test src/game/stage_xi17*.test.ts` | **111 / 16** | **111** | **0** | 0 | `0` |
| **save-safety** | `npm run test:save-safety` | **17 / 2** | **17** | **0** | 0 | `0` |
| **historical-baselines** | `npm run test:historical-baselines` | **1 / 0** | **1** | **0** | 0 | `0` |
| **lint** | `npm run lint` (`tsc --noEmit`) | — | — | **0** | — | `0` |
| **build** | `npm run build` (`vite build`) | — | — | **0** | — | `0` |

### 6.3 全量 `npm test` 与父基线（`2dc0232d`）逐项失败集合对比

| 指标 | 父提交 (`2dc0232d` · `test/xii-batch4-d-b-fix-01`) | 本次 (`test/xii-batch4-d-c`) | 对比结论 |
|---|---:|---:|---|
| 总测试数 / 套件数 | 405 / 2 | 405 / 2 | 一致 |
| 通过数 | 378 | 378 | 一致 |
| 失败数 | 27 | 27 | 一致 |
| 取消 / 跳过 / Todo | 0 / 0 / 0 | 0 / 0 / 0 | 一致 |
| 新增失败 | — | **0（`[]`）** | 无新增 |
| 消失失败 | — | **0（`[]`）** | 无变动 |
| 集合完全匹配 | — | **是（100% 顺序与名称一致）** | **PASS** |

（上述 27 项既有失败均为 R23–R29 / Stage 18 历史基线既定失败，顺序与名称同 `Stage-XII-BATCH4-D-B.md` 第 7.3 节完全一致，无任何 Batch4-D 新增失败。）

---

## 7. 冻结范围核对与问题清单

- 确认未提前接入 D-D 的探索加速、环境抗蚀乘区、`η_mech`、在线净蚀丹回血或共鸣联动；未实现 D-E 完整 UI；未修改 D-A 72 条道痕 / 150 上限 / 溢出账本、D-B 三槽九印刻及无证据 Fail-Closed 规则、R00–R29、十祖、祭坛、封印及历史报告/CSV。
- 问题分级：**P0 = 0，P1 = 0，P2 = 0，P3 = 0**。推送 `origin/test/xii-batch4-d-c` 后停止，等待独立验收。
