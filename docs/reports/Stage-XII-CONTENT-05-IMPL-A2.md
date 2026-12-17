# Stage XII-CONTENT-05-IMPL-A2 交付报告

## 《祭道炼器·本源淬炼》装备强化与合法成长闭环

- 签发：GPT 总策划
- 执行：DeepSeek V4（WorkBuddy）
- 执行日期：2026-12-18
- 交付分支：`test/xii-content-05-impl-a2`
- 最终状态：IMPLEMENTED / VERIFIED（含 4 项明确 DEFERRED，不启动 IMPL-B）

---

## 1. 最终结论

**PASS WITH ANCHORS。** 在本阶段授权范围内完成：

1. 只读核验生产强化事实：`InventoryItem.enhanceLevel` 仅被 `statsSystem.ts:474/499` 与 `v12ScalingMath.ts:251` 读取；生产无强化入口、无成本、无操作 API；对账确认不存在所谓「63 主线目标 vs 51 实际目标」的 12 项缺失（冻结与运行时均为 **34 目标**，缺失 0，详见 §19）。
2. 新增正式成长玩法「祭道炼器·本源淬炼」（`v12_equipment_strengthening`）：P4 起开放，P4~P10 权限上限 **+5/+8/+10/+12/+15/+18/+20**；成功率 100%、无失败/降级/损毁/继承、不开放离线自动强化；20 级逐级成本全部使用既有第十二卷材料，不消耗铜钱、L2、道痕、属性点、本源属性点。
3. 新增后端权威强化系统（`volume12EquipmentStrengtheningSystem.ts`）：资格判定、逐级成本、只读属性预览、单次/批量/指定等级/可负担上限执行、事务原子扣材、`opId` 幂等、旧档/导入归一化；新增 `equipment_strengthening` 权限操作域（复用集中鉴权 + 全局写闸门）。
4. 新增 `Volume12View` 强化面板与 `App` 回调；源码变更共 9 个文件（修改 5：`types.ts` / `volume12System.ts` / `saveSystem.ts` / `Volume12View.tsx` / `App.tsx`；新增 4：`volume12StrengtheningData.ts` / `volume12StrengtheningState.ts` / `volume12EquipmentStrengtheningSystem.ts` / 专项测试），另新增 9 份配置与验证 JSON、7 个只读/生成工具脚本、1 份报告，总计 26 个文件。
5. 使用真实生产装备、真实逐级成本、真实强化操作与 `computeDerivedStats` 重建 **A~I 九类合法成长面板**、与审计 G1~G6 的差异报告、12 位 Boss 平衡交接；**未修改任何 Boss 冻结三围、未实施 12 套机制、未进入 IMPL-B**。
6. 新增专项测试 24/24 PASS；Stage XII 回归、XI-17、`npm test`、lint、build 结果见 §20~§22。
7. 未触碰 `docs/design/volume12/content05/frozen/`（29 份）、`candidate/`（18 份）、`baseline/`、CONTENT-01~04 冻结资产与全部既有源码公式；main 保护 `c795116…` 未变。

---

## 2. Git 基线

| 项 | 值 |
| --- | --- |
| 固定父分支 | `test/xii-content-05-impl-a` |
| 固定父提交 / Tree | `69d0c03412ad045a8417ab57e72c7238e7447f01` / `2a320ea1d8019204ed0e4feb93cfa7fcfb3460ec` |
| 新分支 / worktree | `test/xii-content-05-impl-a2` / `R:/wdcs/xii-content-05-impl-a2` |
| main 保护基线 | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 历史改动 | 未 rebase、未 force push、未创建 PR、未合并 main |
| 运行环境 | Node v22.23.4 / npm 10.9.9 / TypeScript 7.0.2 / Vite 8.4.3 / tsx |

远端父分支 `origin/test/xii-content-05-impl-a` 实测为 `69d0c03…`，与固定父提交一致；`main` 本地与远端均为 `c795116…`。

---

## 3. 强化生产事实（WP-A2-01，只读）

| 事实 | 证据 | 等级 |
| --- | --- | --- |
| 强化等级字段 | `src/game/types.ts:435` `InventoryItem.enhanceLevel?: number` | SOURCE_VERIFIED |
| 新装备默认等级 0 | `src/game/systems/inventorySystem.ts:186` | SOURCE_VERIFIED |
| 装备基础属性乘区 | `statsSystem.ts:474` `enhMult = 1 + (eq.enhanceLevel ?? 0) * 0.1`（作用于 atk/def/maxHp/maxQi/主属性/元素伤/剑伤） | SOURCE_VERIFIED |
| 移速强化 | `statsSystem.ts:499` `moveSpeed * (1 + enh*0.04)` | SOURCE_VERIFIED |
| M_gear 成熟度 | `v12ScalingMath.ts:251-253` `enhMaturity = min(1, 0.35 + enh*0.0435)`、稀有度/词缀/槽位权重，`M_gear ∈ [1, 12.5]` | SOURCE_VERIFIED |
| 生产升级入口 | **不存在**：全仓无任何函数/成本/材料表提升 `enhanceLevel`（仅测试夹具直接构造） | SOURCE_VERIFIED |
| 装备生命周期 | 穿戴 `equipInventoryItem` / 卸下 `unequipSlot` / 出售 `sellInventoryItem` / 分解 `dismantleEquipmentItem` / 打造 `VOLUME12_RECIPES` 与 `VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES`，均按实例 `uid` 移动或移除 | SOURCE_VERIFIED |
| 词条顺序 | 装备基础属性（含强化）与随机词缀在 `computeDerivedStats` 内先相加，再进入 V12 `M_panel = M_realm × M_gear × M_sys`（`statsSystem.ts:1100+`）；强化不新增乘区 | SOURCE_VERIFIED |
| 旧档 `/` | 父基线中读档路径未清洗 `enhanceLevel`；本阶段在 `saveSystem.ts:1121` 加入归一化 | SOURCE_VERIFIED |
| 强化面板损失 | FROZEN 报告实测同配置 +20→+0 保留 26.08%（损失 73.92%） | RUNTIME_VERIFIED（继承） |
| 63/51 主线目标 | 冻结 `main-quest-config.json` 34 目标 = 运行时 `VOLUME12_C05_MAIN_QUESTS` 34 目标，缺失 0；63 为新增节点总数，51 为 IMPL-A 报告文字误记 | SOURCE_VERIFIED（本阶段对账） |

### 3.1 装备合法可得性（首次挑战前置）

| 装备 | 槽位 | 阶 | 合法来源 | 首次护法 P7 前 | 首次十祖 P8 前 |
| --- | --- | -: | --- | :---: | :---: |
| `eq_v12_t1_soul_river_blade` | weapon | 1 | 四极镇狱仙帝 30% 掉率 / 配方 P1 | 是 | 是 |
| `eq_v12_t1_grey_mist_armor` | top | 1 | `q_v12_ch4_01_grey_fog` / 外围战区掉落 / 精英 8% | 是 | 是 |
| `eq_v12_t2_ten_fiends_halberd` | weapon | 2 | 九叶凶草 30% / 配方 P3 | 是 | 是 |
| `eq_v12_t2_fiends_guard_cloak` | cloak | 2 | 天凤 25% / `q_v12_ch5_02` | 是 | 是 |
| `eq_v12_t2_abyss_gaze_crown` | helmet | 2 | 配方 P5（万帝黑金×6 + 驱雾灵木×8） | 是 | 是 |
| `eq_v12_t2_nether_account_ring` | ring2 | 2 | 配方 P6 + 古地府归流 flag | 是 | 是 |
| `eq_v12_t2_samsara_purify_belt` | belt | 2 | 配方 P4（驱雾灵木×6 + 清心草×6） | 是 | 是 |
| `eq_v12_t3_jidao_origin_sword` | weapon | 3 | 配方 P5（万帝黑金×10 + 道骨×6） | 是 | 是 |
| `eq_v12_t3_void_step_greaves` | shoes | 3 | 核心殿帝 25% / 配方 P5 / `q_v12_ch6_02` | 是 | 是 |
| `eq_v12_t3_primal_shatter_gauntlets` | gloves | 3 | 配方 P7（万帝黑金×9 + 道骨×8） | 是 | 是 |
| `eq_v12_t3_celestial_origin_pendant` | necklace | 3 | 配方 P8（万帝黑金×10 + 地脉金×8） | **否**（P8 配方） | 是 |
| `eq_v12_t3_ancestor_crown_armor` | top | 3 | `q_v12_ch7_02` / 夔荒 35% | **否** | **否**（禁止循环证明） |

---

## 4. 强化对象注册表

`docs/design/volume12/content05/strengthening/equipment-strengthening-registry.json`（`v12_c05_a2_strengthening_registry_v1`）：

- 注册 **12 件**：`v12GearResonanceTier` 1~3、`modId === 'perfect_zhetian'` 的第十二卷高阶装备，逐件附真实生产来源（怪物掉落/配方/任务/节点）。
- 非注册装备（前十一卷全部装备、普通装备、非 V12 高阶装备）→ `UNREGISTERED_EQUIPMENT`，原行为保持。
- 实例级：`locateV12EquipmentInstance` 遍历行囊与 16 个装备槽；同 uid 出现多次 → `AMBIGUOUS_INSTANCE`；不存在 → `INSTANCE_NOT_FOUND`；非装备 → `NOT_EQUIPMENT`；Mod 未启用 → `MOD_DISABLED`。
- 始祖冠甲 `availability.beforeFirstProtectorP7=false`、`beforeFirstAncestorP8=false`、`crownArmorExcludedFromFirstChallenge=true`。

---

## 5. 20 级完整成本（`strengthening-cost-config.json`）

| 等级 | 最低权限 | 阶段 | 逐级材料 | 单件累计单位 |
| -: | :-: | --- | --- | -: |
| +1 | P4 | 道则淬炼 | 沉魂砂×3 | 3 |
| +2 | P4 | 道则淬炼 | 沉魂砂×4 + 葬土玄铁×2 | 9 |
| +3 | P4 | 道则淬炼 | 葬土玄铁×4 + 沉星地脉金×2 | 15 |
| +4 | P4 | 道则淬炼 | 沉星地脉金×4 + 驱雾灵木×3 | 22 |
| +5 | P4 | 道则淬炼 | 驱雾灵木×5 + 沉魂砂×3 | 30 |
| +6 | P5 | 仙帝铭刻 | 驱雾灵木×6 + 沉星地脉金×4 + L1 碎片×2 | 42 |
| +7 | P5 | 仙帝铭刻 | 十凶扭曲道骨×4 + 驱雾灵木×5 | 51 |
| +8 | P5 | 仙帝铭刻 | 十凶扭曲道骨×5 + 驱雾灵木×5 + L1 碎片×2 | 63 |
| +9 | P6 | 仙帝铭刻 | 十凶扭曲道骨×6 + 沉星地脉金×5 + L1 碎片×2 | 76 |
| +10 | P6 | 仙帝铭刻 | 十凶扭曲道骨×6 + 万帝黑金×4 + L1 碎片×3 | 89 |
| +11 | P7 | 祭道重铸 | 万帝黑金×5 + 十凶扭曲道骨×6 + L1 碎片×3 | 103 |
| +12 | P7 | 祭道重铸 | 万帝黑金×6 + 沉星地脉金×5 + L1 碎片×3 | 117 |
| +13 | P8 | 祭道重铸 | 万帝黑金×6 + 十凶扭曲道骨×7 + L1 碎片×4 | 134 |
| +14 | P8 | 祭道重铸 | 万帝黑金×7 + 十凶扭曲道骨×7 + 驱雾灵木×6 | 154 |
| +15 | P8 | 祭道重铸 | 万帝黑金×8 + 十凶扭曲道骨×8 + L1 碎片×4 | 174 |
| +16 | P9 | 本源归一 | 万帝黑金×8 + 十凶扭曲道骨×9 + L1 碎片×5 | 196 |
| +17 | P9 | 本源归一 | 万帝黑金×9 + 十凶扭曲道骨×9 + L1 碎片×4 | 218 |
| +18 | P9 | 本源归一 | 万帝黑金×10 + 十凶扭曲道骨×10 + L1 碎片×5 | 243 |
| +19 | P10 | 本源归一 | 万帝黑金×11 + 十凶扭曲道骨×11 + 沉星地脉金×8 | 273 |
| +20 | P10 | 本源归一 | 万帝黑金×13 + 十凶扭曲道骨×12 + L1 碎片×6 | 304 |

- 合法材料池（7 种，全部为既有第十二卷材料）：`mat_v12_soul_sand`、`mat_v12_burial_iron`、`mat_v12_star_vein_gold`、`mat_v12_grey_fog_wood`、`mat_v12_fiend_bone_shard`、`mat_v12_core_black_gold`、`mat_v12_primordial_l1_fragment`。
- 明确禁止：铜钱；`mat_v12_primordial_l2_sample`；道痕；本源属性点；普通属性点。`mat_v12_dao_trace_residue`（余痕精魄）**不列入**（物品定义为 150 封顶溢出预留/非必需锻材，生产仅支线 `q_v12_h04_core_return` 给 3 个，历史规则严禁作为必需锻材）。
- 递进性：单件累计 3→304（约 101×，20 级阶梯平滑，无指数墙）；每级 1~3 种材料。
- 不修改任何强化公式/乘区；不使用调用方传入成本。

---

## 6. 权限对应强化上限

| 权限 | P0 | P1 | P2 | P3 | P4 | P5 | P6 | P7 | P8 | P9 | P10 |
| --- | -: | -: | -: | -: | -: | -: | -: | -: | -: | -: | -: |
| 强化上限 | 0 | 0 | 0 | 0 | +5 | +8 | +10 | +12 | +15 | +18 | +20 |

- 开放权限 P4；P0~P3 `AUTHORITY_DENIED`。
- 有效权限走 `checkV12OperationAuthority(state, 'equipment_strengthening', uid)`（集中鉴权 + 实证证据 clamp + 全局写闸门），不信任存档权限字符串。
- 每级 `minAuthority` 与上限一致（+1~5 P4、+6~8 P5、+9~10 P6、+11~12 P7、+13~15 P8、+16~18 P9、+19~20 P10）。
- 权限下降后若 `currentLevel > cap` → `LEVEL_EXCEEDS_AUTHORITY_CAP`，不可继续强化。

---

## 7. 单件及全套累计成本

- 全套定义：9 件 V12 注册装备（武器/战甲/披风/头盔/战靴/腰带/护手/项链/戒指 2）。
- 单件累计：见 §5；**全套 +10 = 801 材料单位；+12 = 1,053；+15 = 1,566；+18 = 2,187；+20 = 2,736**。

| 里程碑 | 沉魂砂 | 葬土玄铁 | 沉星地脉金 | 驱雾灵木 | L1 碎片 | 十凶道骨 | 万帝黑金 | 合计单位 |
| --- | -: | -: | -: | -: | -: | -: | -: | -: |
| 全套 +5 | 90 | 54 | 54 | 72 | 0 | 0 | 0 | 270 |
| 全套 +8 | 90 | 54 | 90 | 216 | 36 | 81 | 0 | 567 |
| 全套 +10 | 90 | 54 | 135 | 216 | 81 | 189 | 36 | 801 |
| 全套 +12 | 90 | 54 | 180 | 216 | 135 | 243 | 135 | 1,053 |
| 全套 +15 | 90 | 54 | 180 | 270 | 207 | 441 | 324 | 1,566 |
| 全套 +18 | 90 | 54 | 180 | 270 | 333 | 693 | 567 | 2,187 |
| 全套 +20 | 90 | 54 | 252 | 270 | 387 | 900 | 783 | 2,736 |

---

## 8. 材料供需（`strengthening-resource-economy.json`）

合法来源（`SOURCE_VERIFIED`）：XII-01/04/07/10/14/18 六处采集（每次 6.0~7.5s，产出 1~2，平均 1.5）+ 精英/首领掉落（27 处掉落含 L1；十凶道骨 11 处；万帝黑金 26 处）+ 节点/任务定量奖励。

| 材料 | 主动采集点（权限） | 单动作期望/时 | 怪物掉落来源数 |
| --- | --- | -: | -: |
| 沉魂砂 | XII-01（P0） | 900.00 | 3 |
| 葬土玄铁 | XII-04（P0） | 870.97 | 3 |
| 沉星地脉金 | XII-07（P0） | 830.77 | 3 |
| 驱雾灵木 | XII-10（P2） | 794.12 | 3 |
| 十凶扭曲道骨 | XII-14（P3） | 750.00 | 11 |
| 万帝黑金 | XII-18（P5） | 720.00 | 26 |
| 普通污染碎片（L1） | 无独立采集；沉魂砂/玄铁/地脉金采集伴生 0.18/0.20/0.22 | 121.85（取单动作最高） | 27 |

理论主动采集耗时（`DERIVED_ESTIMATE`，不含掉落、任务与打造耗时；L1 伴生约 54.96 份按已覆盖部分抵扣）：

| 里程碑 | 材料合计 | 纯采集逐项相加 | L1 伴生抵扣后 |
| --- | -: | -: | -: |
| 全套 +5 | 270 | 0.32h | 0.32h |
| 全套 +8 | 567 | 0.95h | 0.65h |
| 全套 +10 | 801 | 1.56h | 1.11h |
| 全套 +12 | 1,053 | 2.27h | 1.82h |
| 全套 +15 | 1,566 | 3.46h | 3.01h |
| 全套 +18 | 2,187 | 5.16h | 4.71h |
| 全套 +20 | 2,736 | 6.27h | 5.82h |

资源竞争：L1 碎片同时用于 `craft_v12_pure_lotus_dew`（净蚀 65 圣露）；沉魂砂/玄铁/地脉金/灵木/道骨/黑金同时用于 T1~T3 装备打造与丹药/香囊/阵法配方。L2 需求 199、一次性供给 31（缺口 168）**完全不受影响**，强化不消耗 L2、不新增采样站。

---

## 9. 合法成长路线与目标校准（`strengthening-progression-matrix.json`）

| 档位 | 目标 | 权限（上限） | 目标强化 | 全套成本 | 采集估时 | 说明 |
| --- | --- | --- | -: | -: | -: | --- |
| A | 首次护法挑战 | P7（+12） | +8 | 504 | ~0.6h | 顶位 T1 战甲、无 P8 项链、无冠甲 |
| B | 推荐护法挑战 | P7（+12） | +10 | 712 | ~0.9h | 同上，+10 |
| C | 高配护法挑战 | P7（+12） | +12 | 936 | ~1.5h | P7 满上限 |
| D | 首次十祖挑战 | P8（+15） | +12 | 1,053 | ~1.8h | 顶位 T1 战甲（禁冠甲）、已可佩 P8 项链 |
| E | 推荐十祖挑战 | P8（+15） | +14 | 1,386 | ~2.5h | 首轮压制/夔荒后可佩冠甲 |
| F | 高配十祖挑战 | P8（+15） | +15 | 1,566 | ~3.0h | P8 满上限 |
| G | 首次高原意识挑战 | P10（+20） | +18 | 2,187 | ~4.7h | P10 + 祭道深耕门槛 |
| H | 推荐高原意识挑战 | P10（+20） | +19 | 2,457 | ~5.2h | 进阶 |
| I | 高配高原意识挑战 | P10（+20） | +20 | 2,736 | ~5.8h | P10 满上限 |

- 满足 GPT 设计目标：核心期 +3~+5（30 单位/件，~0.3h 全槽）；核心完成 +8~+10（567~801 单位，~0.65~1.1h）；首次护法 +8~+10（高投入 +12）；首次十祖 +12~+15；首次高原意识 +18~+20。未使用循环来源（D 排除冠甲，A~C 排除 P8 项链）。
- 路线：最低主线路线（4 核心槽位 +8，252 单位，~0.3h）→ 正常探索（9 槽位 +10，801 单位，~1.1h）→ 高投入挂机（9 槽位 +20，2,736 单位，~5.8h）；装备实例逐级继承强化等级，**不开放强化继承到新装备**。
- 明确声明：强化等级不进入主线、权限、研究、封印、真结局任何硬性条件（§§20 W 测试 + 配置全文无强化引用）。

---

## 10. 强化系统实现

新增 `src/game/systems/volume12EquipmentStrengtheningSystem.ts`（674 行）与 `volume12StrengtheningState.ts`（44 行）、生成数据 `src/game/data/volume12StrengtheningData.ts`。

| API | 行号 | 职责 |
| --- | ---: | --- |
| `getV12StrengtheningCapForAuthority` | 60 | P0~P10 上限表 |
| `getV12StrengtheningStageName` | — | 四阶段名称 |
| `locateV12EquipmentInstance` | — | 按 uid 定位行囊/装备槽实例，重复 uid 判歧义 |
| `getV12EquipmentStrengtheningEligibility` | 137 | 资格：实例/注册/Mod/权限/写闸门/战斗拦截/离线拦截/非法等级/上限 |
| `getV12StrengtheningCostForRange` | 234 | 纯函数逐级累计成本 |
| `getV12EquipmentStrengtheningCost` | 322 | 到目标等级的逐级/累计成本 + 持有量 + 可负担性 |
| `getV12EquipmentStrengtheningPreview` | 342 | 浅拷贝状态替换实例等级后调用 `computeDerivedStats`，返回前后真值与差值（不写回） |
| `executeV12EquipmentStrengthening` | 456 | 权威执行（next/count/target/affordable） |
| `sanitizeV12EquipmentEnhanceLevels` | 581 | 存档归一化（非法强化值→0） |
| `getV12EquipmentStrengtheningOverview` | 616 | 只读总览（供 UI） |

权限域接入：`types.ts` 新增 `'equipment_strengthening'`；`volume12System.ts:5862` 返回最低 `P4`；`volume12System.ts:423/4931` 默认与归一化 `strengthening` 幂等记录；`saveSystem.ts:1121` 读档清洗装备强化等级。**未修改任何属性公式与乘区**。

---

## 11. 批量强化与事务

- `mode: 'next' | 'count' | 'target' | 'affordable'`：
  - `next`：+1 级；
  - `count`：1~20 级逐级累计（`count: 5` 即逐级 +1 至 +5，不跳级计费）；
  - `target`：必须为高于当前且不超权限上限的整数；
  - `affordable`：在权限上限内逐级试探到当前材料可负担的最高等级，不足一级则 `INSUFFICIENT_MATERIALS`。
- 事务顺序：资格/权限/上限/目标校验 → 累计成本计算 → 全部材料足量二次校验 → `removeItemFromInventory` 原子统一扣除 → 写入同一实例 `enhanceLevel` → 记录 opId 与计数。任何失败发生在扣材前或扣材前二次校验，**不出现部分扣除、等级已升、实例丢失、负数材料**。
- 幂等：`opId`（`[A-Za-z0-9_:\-.]{1,96}`）记录在 `volume12.strengthening.processedOpIds`（上限 50）；重复凭证返回 `DUPLICATE_OPERATION` 且不重复扣费；新凭证可继续提升。
- 调用方仅能给 `uid` 与模式/目标，成本与属性全部由后端配置与 `computeDerivedStats` 计算。

---

## 12. 旧档与历史装备兼容

- Schema 9 不变、六槽位不变、WDCS1 加解密不变；新增 `Volume12State.strengthening` 为可选字段，缺失时默认 `{ processedOpIds: [], totalOperations: 0, lastOpAt: null }`。
- `sanitizeV12EquipmentEnhanceLevels`（读档 `saveSystem.ts:1121`）：缺失→0；0..20 整数保留（含前十一卷合法历史值）；负数/小数/NaN/Infinity/字符串/对象/超 20 → 归 0；**不删除历史装备、不自动强化**。
- 旧档已存在合法强化等级（例如历史夹具 15）在 `cloneVolume12State` 与导出导入往返中保留；不因新系统尚未记录历史事务而回退为 0。
- 既有 `cloneVolume12State` 默认补齐 c05/strengthening，不触发任何奖励或属性注入。

---

## 13. 强化属性计算验证

- 使用生产 `computeDerivedStats` + `evaluateV12PanelMultipliers`：每级装备基础属性 ×(1+0.1×等级)；`M_gear` 使用 `enhMaturity = min(1, 0.35 + 0.0435×等级)`，20 级达到 1.0 封顶；无新乘区。
- 真实运行：A 面板对 +0 基线全槽强化至 +8，I 面板至 +20；每级执行结果与执行前 `preview` 的 `after` 完全相等（atk/def/maxHp/combatPower 精确相等），+1→+2 增量与预览一致，无重复乘算。
- 全量数值 `Number.isFinite`；M_gear ≤ 12.5；未产生 NaN/Infinity。
- I 面板（+20 全 T3 夹具）ATK `8.658945360170589e28` / DEF `2.9331315000106316e29` / HP `2.96156250001701e30` 与审计 G6 逐位一致（交叉验证夹具与公式一致）。

---

## 14. 前十一卷隔离

- 仅 12 件 V12 注册装备可强化；`eq_asc_t9_weapon`、`eq_xiandi_dawn_halberd`、`eq_beyond_origin_talisman` 等前序装备返回 `UNREGISTERED_EQUIPMENT`，其既有强化等级与属性计算行为保持。
- 不修改前十一卷装备属性公式、不新增乘区、不自动强化历史装备。
- Mod 关闭时 V12 装备不生效且拒绝强化（`MOD_DISABLED` / 权限拒绝）。

---

## 15. UI 接入

- `Volume12View.tsx:180` 读取 `getV12EquipmentStrengtheningOverview`，`:2863` 新增 `data-testid="c05-strengthening-panel"` 区块：显示系统名、当前权限/上限、注册装备数、每件装备当前等级/权限上限/阶段名/下一级逐级成本与持有量、已穿戴预览（ATK/DEF/HP/战力变化）、是否行囊/已穿戴、已达上限/材料不足状态、三枚按钮（强化 +1 / 强化 +5 / 强化至可负担上限），以及「P4 起开放、不消耗铜钱/L2/道痕/属性点、战斗中与终局战斗禁止」说明。
- `App.tsx:358/4667` 接入 `executeV12EquipmentStrengthening`：点击经 `mutateGame` 调用后端权威操作，成功时 `persistIfFormal(d)` 并 toast 结果消息；UI 不自行计算成本或直接写存档。
- 未实现完整终局 Boss HUD（交 IMPL-B），未实现强化继承/重置（后续独立设计）。

---

## 16. 九类合法成长面板（`legal-player-growth-panels.json`）

证据等级：`RUNTIME_VERIFIED`（真实 `createInitialGameState` / `testPrepareV12AuthorityEvidenceUpTo` / `equipInventoryItem` / `executeV12EquipmentStrengthening` / `computeDerivedStats` / `evaluateV12PanelMultipliers`）。面板类型：**LEGAL_CONFIGURED_FIXTURE_PANEL**（真实装备与真实逐级操作；词缀为固定 4 条合法夹具，非从零重放历史成长全链路）。

| 档位 | 场景 | 阶段（order） | 权限 | 强化 | 材料单位 | M_panel | HP | ATK | DEF | 攻速 |
| --- | --- | --- | :-: | -: | -: | -: | -: | -: | -: | -: |
| A | 首次护法挑战 | 半步祭道六重 | P7 | +8 | 504 | 551.49 | 8.419e28 | 3.688e27 | 8.987e27 | 3.20 |
| B | 推荐护法挑战 | 半步祭道七重 | P7 | +10 | 712 | 891 | 1.511e29 | 6.620e27 | 1.613e28 | 3.20 |
| C | 高配护法挑战 | 半步祭道八重 | P7 | +12 | 936 | 1,428 | 2.664e29 | 1.167e28 | 2.844e28 | 3.20 |
| D | 首次十祖挑战 | 半步祭道九重 | P8 | +12 | 1,053 | 2,553.6 | 6.576e29 | 2.377e28 | 6.488e28 | 3.20 |
| E | 推荐十祖挑战 | 半步祭道九重 | P8 | +14 | 1,386 | 2,556.16 | 9.969e29 | 2.915e28 | 9.873e28 | 3.20 |
| F | 高配十祖挑战 | 半步祭道九重 | P8 | +15 | 1,566 | 2,560 | 1.040e30 | 3.041e28 | 1.030e29 | 3.20 |
| G | 首次高原意识挑战 | 祭道深耕 | P10 | +18 | 2,187 | 6,075 | 2.764e30 | 8.082e28 | 2.738e29 | 3.20 |
| H | 推荐高原意识挑战 | 祭道深耕 | P10 | +19 | 2,457 | 6,075 | 2.863e30 | 8.370e28 | 2.835e29 | 3.20 |
| I | 高配高原意识挑战 | 祭道深耕 | P10 | +20 | 2,736 | 6,075 | 2.962e30 | 8.659e28 | 2.933e29 | 3.20 |

- 全部面板 `pendingEntitlementsIncluded: false`（IMPL-A 待领取权益 1,680 点未计入；IMPL-E 分配上线后另行预测）。
- 装备：weapon `eq_v12_t3_jidao_origin_sword`、cloak `eq_v12_t2_fiends_guard_cloak`、helmet `eq_v12_t2_abyss_gaze_crown`、shoes `eq_v12_t3_void_step_greaves`、belt `eq_v12_t2_samsara_purify_belt`、gloves `eq_v12_t3_primal_shatter_gauntlets`、ring2 `eq_v12_t2_nether_account_ring` 全档一致；top 在 A~D 为 `eq_v12_t1_grey_mist_armor`（因禁止冠甲），E~I 为 `eq_v12_t3_ancestor_crown_armor`；necklace 在 A~C 为前序卷合法未注册项链 `eq_asc_t7_necklace`（P7 未达 P8 配方），D~I 为 `eq_v12_t3_celestial_origin_pendant`。A~C 有 1 个未注册槽位（不可强化，保持原行为）。
- 各档已合法获得的材料/资源：见每档 `materials.totalSpent`（全部来自冻结成本表）、`gear[].legalBasis`、`sources`；尚未获得：见 `boss-balance-handoff` 的未来 Boss 掉落（冠甲/项链在 D 前不可得）。
- 未验证：真实恢复能力（丹药/功法）、随机词缀分布、共鸣切换、临时增益、完整历史重放；均交 IMPL-B/D/FINAL。

---

## 17. 与审计 G1~G6 面板差异（`player-growth-delta-report.json`）

| 面板 | 对比档 | ATK 差 | DEF 差 | HP 差 | 主因 |
| --- | :-: | -: | -: | -: | --- |
| A | G1 | +4.44% | −24.87% | −30.29% | A 为半步祭道六重（M_realm 31 vs 19），但顶位为 T1 战甲、无项链、仅 +8 |
| B | G1 | +87.48% | +34.88% | +25.14% | 阶段更高 + 全槽 +10 |
| C | G2 | −28.32% | −48.44% | −52.16% | 同 M_panel 1428 但 G2 用全 T3 冠甲夹具；C 受 P7 合法装备集限制 |
| D | G2 | +46.00% | +17.63% | +18.08% | 阶段九重 + 项链，但仍无冠甲 |
| E | G3 | −4.14% | −4.14% | −4.14% | 仅强化 14 vs G3 统一 15 |
| F | G3 | 0.00% | 0.00% | 0.00% | 同 M_panel 2560（逐位一致） |
| G | G5 | +14.29% | +14.29% | +14.29% | G5 同 M_panel 6075 但 G5 为 +20；G 为 +18 同阶段 |
| H | G5 | +18.37% | +18.37% | +18.37% | H 为 +19 |
| I | G6 | 0.00% | 0.00% | 0.00% | 与 G6 完全相同（+20 全 T3 夹具） |

说明：差异主要来自**合法装备集（冠甲/项链按阶段可得以外的排除）与阶段/强化目标不同**，不能单独归因为强化；全部由真实生产函数计算；强化闭环补齐后 A~I 强化等级均可通过真实操作达到。

---

## 18. 与 IMPL-B 的平衡交接（`boss-balance-handoff.json`）

- 12 位 Boss 冻结三围**未修改**（与 `frozen/monster-config.json` 逐项相等）；`records.bossStatsModified=false`、`frozenBossesUnchanged=true`。
- 攻防/生命比参考（`DERIVED_ESTIMATE`，非 TTK）：
  - 护法安澜（HP 3.6e29 / ATK 3.2e27 / DEF 1.1e28）：A 攻防比 atk/def=0.335、B=0.602、C=1.061；Boss 攻/玩家防 A=0.356、C=0.113。
  - 十祖（高阳→夔荒）：D 攻/防比 0.767→0.340、Boss 攻/玩家防 0.239→0.532；F 满配 0.981→0.434 / 0.150→0.335。
  - 高原意识（HP 3.6e31 / ATK 4.4e28 / DEF 1.0e29）：G/H/I atk/def=0.808/0.837/0.866，Boss 攻/玩家防=0.161/0.155/0.150，HP 比 13.0/12.6/12.2。
- `runtimeCombatStatus: NOT_RUN_IN_IMPL_A2`；IMPL-B 必须用生产 `simulatePeriodicEncounter`（在线）对真实面板与 12 套专属机制复核 TTK/承伤/恢复/阶段触发；A~C 对护法、D~F 对十祖、G~I 对高原意识的实机核验已写入交接矩阵提示。如需重校准仅调 Boss 数值须另获 GPT 裁决。

---

## 19. 63 与 51 主线目标差异对账（只读）

文件：`docs/design/volume12/content05/strengthening/main-quest-objective-reconciliation.json`。

**结论：不存在 12 项主线目标缺失。** 逐项枚举结果：

- 冻结 `main-quest-config.json`：`totals.objectives = 34`；逐项 8 + 16 + 10 = 34（探索 30 = 新增主线节点 27 + 既有节点 3；boss 4 = 护法、高阳、夔荒、高原意识）。
- 运行时 `VOLUME12_C05_MAIN_QUESTS`：34 目标，与冻结逐项一致，缺失 **0**。
- 生产旧 `q_v12_ch7_01..03` 任务定义：7 目标（3 探索 + 4 boss），作为兼容层保留。
- 63 = CONTENT-05 新增探索节点总数 = 27 主线 + 16 支线 + 12 隐藏 + 8 重复；30 主线节点 = 27 新 + 3 既有。
- IMPL-A 报告 §6/§18 中「22 原目标 + 29 追加 = 51 目标」「正式 51 目标」为**文字误记**；本阶段只读对账、不修改历史报告与主线源码。

12 项逐项映射（详见 JSON `twelveItemReconciliation`）：

| 序号 | 待对账说法 | 核验事实 | 原因 |
| -: | --- | --- | --- |
| 1 | 22 原目标 | 生产 q7 旧目标 7（探索 3 + boss 4） | 报告口径误记 |
| 2 | 29 追加 | 新增探索目标 27（6+12+9） | 追加数误记 |
| 3 | 51 目标 | 冻结 totals = 34 | 51 无来源 |
| 4 | 63 个主线目标 | 63 为新增节点总数（含支线/隐藏/重复） | 概念混淆 |
| 5 | 63 − 51 = 12 项差异 | 主线目标缺失 0；12 恰为隐藏事件数 | 巧合数字 |
| 6 | 主线节点 | 30 = 27 新 + 3 既有，全部被主线目标引用 | 一致 |
| 7 | boss 目标 | 4 个，与生产 Boss ID 一致 | 一致 |
| 8 | 探索目标 | 30 = 27 新 + 3 既有节点 | 一致 |
| 9 | 冻结 vs 运行时 | 34 = 34，缺失 0 | 一致 |
| 10 | 双边任务层 | 旧 7 目标 + 正式 34 目标 | IMPL-A 设计声明 |
| 11 | 非主线节点 | 支线 16 / 隐藏 12 / 重复 8 不入主线 | 一致 |
| 12 | 结论 | 仅报告文字口径错，运行时无需修改 | 只读记录 |

---

## 20. 专项测试

命令：`node --import tsx --test src/game/stage_xii_content_05_impl_a2.test.ts`

- 结果：**24 / 24 PASS，0 FAIL**（退出码 0）。新增文件 `src/game/stage_xii_content_05_impl_a2.test.ts`（906 行），全程调用真实生产操作（未直接赋值 enhanceLevel 证明功能）。
- 覆盖：A 注册表/非法目标；B P0~P10 上限；C 20 级成本与禁止材料；D 单次 +1；E 批量 +5/指定等级/可负担上限；F 材料不足；G 重复凭证幂等；H 操作状态归一化；I 非法等级/模式/次数/降级；J 实例隔离/重复 uid；K 穿戴卸下；L 出售/分解/替换；M 前十一卷隔离；N/O 公式与无重复乘算/有限值；P 旧档与导入归一化；Q Schema 9/六槽位/WDCS1；R Mod 关闭与伪造；S 战斗/终局祭坛战斗/离线拦截；T 坏结局/真结局/暂封隔离；U 不消耗铜钱/L2/道痕/属性点/待领取权益；V A/I 面板重建与冻结一致；W 强化非硬门槛；X IMPL-A 权益/封印零回归；Y UI/SSR/成本一致/App 接线。

---

## 21. 全量回归

- 固定父基线参考：Stage XII 61 文件（含新增 24 项）、XI-17 110/111、npm test 376/405（父同环境 377/405，B34-PERF 抖动）。
- 本轮实际：- **Stage XII 全量**：61 个测试文件串行执行 → **510 / 510 PASS，0 FAIL**（固定父 486 + 新增 24 = 510；文件数 60 + 1 = 61；无文件超时/空结果）。
- **XI-17 全部**：19 个测试文件 → **110 / 111 PASS，1 FAIL**（`stage_xi17_explore_stat_reward` 的 1 项为继承历史基线已知失败，与父基线一致，无新增失败）。
- **npm test**：`405 tests / 377 pass / 28 fail`（退出码 1）。28 项均为父基线既有历史失败（stage18.3 系列数值/离线/账本/职业平衡断言），与固定父同环境结果 `377/405（28 fail）` **完全一致**；本阶段无新增失败（本轮 B34-PERF 未触发）。
- 额外相关回归（装备/存档/Mod/六槽位）：`equipmentNumericalFix` 3/3、`stage18_3b1_mod_realm_lock` 9/9、`stage18_6b0_save_safety` 9/9、`stage18_8_six_slot_saves` 8/8、`stage_xi17_p0_r1_mod_codex_isolation` 4/4 全 PASS。
- 说明：Stage XII `stage_xii_content_04_final` 初次运行因 Windows `core.autocrlf=true` 检出 CRLF 导致冻结 JSON SHA 校验失败；将工作区换行规范为 LF（内容无变化）后 4/4 PASS，与 IMPL-A 记录同性质环境处理。

---

## 22. 构建

- `npm run lint`（`tsc --noEmit`）：**退出码 0**，无类型错误。
- `npm run build`（Vite 8.4.3）：**退出码 0**，`✓ built in 2.12s`（仅既有 chunk >500kB 提示，无错误）。
- 未执行：真实浏览器端到端冒烟（仅 SSR + 回调 + 后端测试），已在 §24/§25 与 DEFERRED 标注。

---

## 23. 冻结资产保护

- `docs/design/volume12/content05/frozen/`（29）、`candidate/`（18）、`baseline/`：零改动。
- `docs/design/volume12/content03|04/frozen`：仅在测试前将工作区 CRLF 规范为 LF 以消除 Windows `core.autocrlf` 的 SHA 环境偏差，`git diff` 内容为空（与 IMPL-A 同处理）；最终交付前恢复。
- 未修改 `package.json`、lock、既有测试、历史报告；未修改 `src/game/systems/volume12Content05System.ts` 与任何既有公式。

---

## 24. P0/P1 问题

- **P0：无新增。**
- **P0（继承，已由 IMPL-A 修复）**：`seal_darkness` 直接结算漏洞已 Fail-Closed，本阶段 X 测试回归保持。
- **P1（关闭）**：原「装备强化无入口/无成本」→ 本阶段已补齐合法强化闭环（12 注册装备、20 级成本、P4~P10 权限上限、事务/幂等/UI/真实面板），并验证 A~I 与冻结面板一致。
- **P1（保留，交 IMPL-B）**：Boss 冻结三围基于 +10~+20 面板，本阶段仅交接面板未实跑战斗与恢复；若生产战斗引擎实测显示数值鸿沟，须由 GPT 裁决（不擅自改三围）。
- **P1（保留，交后续验收/UI）**：强化 UI 仅 SSR + 回调验证，未浏览器实机冒烟。

---

## 25. P2/P3 锚点

- P2：主线正式目标层只在 CONTENT-05 面板展示；旧任务 UI 仍按旧目标（IMPL-A 已知）。
- P2：面板为固定词缀夹具，未覆盖随机词缀/共鸣切换/丹药临时增益；IMPL-B/FINAL 用真实战斗引擎复核。
- P2：`eq_asc_t7_necklace` 属前序卷未注册装备（P7 首次护法前无 P8 项链合法来源），在 A~C 面板不可强化但保持原属性行为。
- P3：历史 `B34-PERF` 性能抖动与 XI-17 1 项历史失败仍存在（详见 §21）。
- P3：本阶段 `tools/xii-content05-impl-a2/` 生成脚本为复现工具，非生产运行时。

---

## 26. Git 交付

- 提交拆分（实际执行）：
  1. `docs(v12): freeze primordial equipment strengthening costs and progression`：`docs/design/volume12/content05/strengthening/` 配置（registry / cost / economy / progression / main-quest 对账）+ `tools/xii-content05-impl-a2/` 只读侦察与配置生成脚本；
  2. `feat(v12): implement legal equipment strengthening and growth progression`：`src/game/types.ts`、`src/game/data/volume12StrengtheningData.ts`、`src/game/systems/volume12StrengtheningState.ts`、`src/game/systems/volume12EquipmentStrengtheningSystem.ts`、`src/game/systems/volume12System.ts`、`src/game/systems/saveSystem.ts`、`src/components/Volume12View.tsx`、`src/App.tsx`；
  3. `test(v12): verify strengthening transactions and legal player panels`：`src/game/stage_xii_content_05_impl_a2.test.ts`、`tools/xii-content05-impl-a2/build_panels.mjs`、`validate_strengthening.mjs`、`legal-player-growth-panels.json`、`player-growth-delta-report.json`、`boss-balance-handoff.json`、`strengthening-validation-report.json`；
  4. `docs(v12): add content05 impl-a2 delivery report`：本报告。
- 推送 `origin/test/xii-content-05-impl-a2`；固定父 `69d0c03…`、最终 HEAD/Tree、远端一致性与 main 保护结果已在推送后实际核验（见本轮交付汇报）。
- 冻结资产：`content05/frozen`、`content05/candidate`、`content05/baseline` 零改动；`content03/04/frozen` 仅换行规范化无内容 diff；`package.json`/lock 未改；`src/game/systems/volume12Content05System.ts` 未改。

---

*报告完。*
