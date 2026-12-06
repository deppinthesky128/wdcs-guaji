# Stage XII-REALM-IMPLEMENT-01-B2｜第十二卷 R29 内部境界突破、数值管线与战斗成长实施报告

- **实施分支**: `test/xii-realm-implement-01-b2`
- **上游基线**: `test/xii-realm-implement-01-b1` @ `ad236a5feaf5b1772d2a8fbeb2219961a92ca598`
- **最终结论**: **CONDITIONAL PASS**（`tsc --noEmit` 0 错误；第十二卷 B1/B2/MAP-01 定向测试 `34/34` 通过；全仓 49 个测试文件隔离运行 `525/553` 通过，28 项失败与基线 `1b90966` 完全一致、新增回归为 `0`；因存在上述 28 项历史 Stage 18.x 遗留失败、已同步更新 Batch 1 占位断言 `B1-TEST-02` step 6，且真实浏览器交互未在运行时实机验证，判定为 `CONDITIONAL PASS`）

---

## 一、实施前工程审计结论（6 项架构边界与前置发现）

1. **严格守住基础境界与历史基线红线**：全过程保持 `REALMS.length === 30`、`realmIndex === 29`，不修改 R00–R28 基础境界及数值规则，不改写或覆盖历史审计报告（`XII-REALM-AUDIT-01.md`、`Stage-XII-REALM-IMPLEMENT-01-B1.md`）与历史 CSV，不直接修改或合并 `main`。
2. **独立数值管线模块解耦循环依赖**：将第十二卷倍率与战斗机制系数抽离至 `src/game/systems/v12ScalingSystem.ts`，避免 `statsSystem.ts` 与 `volume12System.ts` 在 ESM / TypeScript 下产生循环依赖。
3. **兼容 Batch 1 占位数组与正式 13 阶定标**：保留 `VOLUME12_R29_INTERNAL_TIERS`（长度 `11`，`isPlaceholderMultiplier: true`）向后兼容；`computeDerivedStats` 与突破判定严格使用 `VOLUME12_R29_CANONICAL_STAGES` 与 `VOLUME12_XIANDI_INTERNAL_SUBSTAGES`。
4. **V11 基准增量不复利且对旧存档 fail-closed**：通过 `computeR29EntryV11Delta` 在 R29.0 锚点一次性计算 `(Step 10i with V11 - Step 10i without V11)`，在 `enterVolume12` 锁定 `enteredAt` 前幂等写入 `v11BaselineSnapshot`；缺少有效快照（`capturedAtR29Tier0 !== true`，含 Schema 9 旧存档）时返回 `'missing_safe_zero'`，禁止伪造 V11 增益。
5. **`η_mech` 严禁污染静态角色面板**：战斗机制修正 `evaluateV12CombatMechFactor` 仅注入在线与离线战斗结算层（`combatSystem.ts`、`offlineSystem.ts`、`bossPhaseEngine.ts`），对 R00–R28 保持中性（`1.0 / 1.0`），不写入 `computeDerivedStats` 静态面板。
6. **严守 Batch 2 范围边界**：不提前实现 Batch 3/4 的完整 P0–P10 权限门禁、第十二卷侵蚀 `0.85/100` 活锁、`v12_ancestor` Boss 类别运行时解耦及 `XII-24` 终局祭坛状态机。

---

## 二、修改与新增文件及核心符号清单

共涉及 `15` 个源码/测试文件及本报告：

| 文件路径 | 变更类型 | 核心符号 / 变更内容 |
|---|---|---|
| `src/game/types.ts` | 修改 | 新增 `Volume12PanelBreakdown`、可选 `DerivedStats.v12Breakdown` 及可选 `ItemDefinition.v12GearResonanceTier?: 1 \| 2 \| 3` |
| `src/game/data/volume12WorldData.ts` | 修改 | 新增 `VOLUME12_R29_MULTIPLIER_CEILINGS`、定标后的 `realmMultiplier`（`VOLUME12_XIANDI_INTERNAL_SUBSTAGES`、`VOLUME12_JIDAO_SUB_STAGES`、`VOLUME12_R29_CANONICAL_STAGES`）、`VOLUME12_XIANDI_SUBSTAGE_REQS`、`VOLUME12_R29_STAGE_BREAKTHROUGH_REQS`，并为 `eq_v12_t1_*..t3_*` 标注 `v12GearResonanceTier` (`1..3`) |
| `src/game/systems/v12ScalingSystem.ts` | 新增 | 实现 `resolveV12CanonicalStageDef`、`evaluateV12RealmMultiplier`、`resolveItemV12GearTier`、`evaluateV12GearMultiplier`、`evaluateV12SysMultiplier`、`evaluateV12PanelMultipliers`、`evaluateV12CombatMechFactor`、`getEffectiveRealmDisplay` |
| `src/game/systems/statsSystem.ts` | 修改 | 抽取 `computeDerivedStatsCore(state, { excludeV11Step10i, excludeV12Step })`、导出 `computeR29EntryV11Delta(state)`，并在 `computeDerivedStats(state)` 中对已激活 V12 的 R29 角色应用 `basePanel * mPanel + v11FixedDelta + v12ExploreStatBonuses` |
| `src/game/systems/volume12System.ts` | 修改 | 新增 `captureV11BaselineSnapshotOnR29Entry(state)`（于 `enterVolume12(state)` 锁定 `enteredAt` 前幂等调用）、重导出 `v12ScalingSystem` 辅助函数，实现 `getV12NextBreakthroughTarget`、`checkV12R29InternalBreakthrough`、`attemptV12R29InternalBreakthrough` |
| `src/game/systems/combatSystem.ts` | 修改 | 在线战斗 `tickCombat` 对玩家主动伤害、Boss 主动技能与怪物/Boss 普通攻击统一应用 `evaluateV12CombatMechFactor` |
| `src/game/systems/offlineSystem.ts` | 修改 | 离线收益与离线战斗 `calculateAndApplyOfflineProgress` 统一应用 `evaluateV12CombatMechFactor` |
| `src/game/systems/bossPhaseEngine.ts` | 修改 | 离线多阶段 Boss 模拟 `simulateOfflineMultiPhaseBossEncounter` 统一应用 `evaluateV12CombatMechFactor` |
| `src/components/RightSidebar.tsx` | 修改 | 通过 `getEffectiveRealmDisplay` 统一显示 R29 内部有效境界 |
| `src/components/OverviewCharacterView.tsx` | 修改 | 统一有效境界展示并补充 `M_panel` 与 V11 基准状态展示条 |
| `src/components/CultivationView.tsx` | 修改 | 接入 `getEffectiveRealmDisplay`、展示 V12 内部阶位进度并挂载正式内部突破按钮 |
| `src/components/Volume12View.tsx` | 修改 | 渲染仙帝 3 子阶段 + R29 13 阶完整突破链（`current/achieved/locked`）、`M_panel` 与 V11 基准状态提示，并挂载正式内部突破按钮 |
| `src/App.tsx` | 修改 | 统一顶部/全局有效境界显示（`getEffectiveRealmDisplay`）与突破交互联动 |
| `src/game/stage_xii_realm_implement_01_b1.test.ts` | 修改 | 更新 `B1-TEST-02` step 6 断言：确认 `VOLUME12_R29_INTERNAL_TIERS` 占位值 `2560.0` 仍被忽略，而 Batch 2 定标值 `M_realm = 300.0` 正常生效 |
| `src/game/stage_xii_realm_implement_01_b2.test.ts` | 新增 | 覆盖 `B2-TEST-01` ~ `B2-TEST-06` 共 6 组 Batch 2 核心单测 |
| `docs/reports/Stage-XII-REALM-IMPLEMENT-01-B2.md` | 新增 | 本实施验收报告 |

---

## 三、R29 内部 13 阶 + 仙帝 3 子阶段与倍率管线定标

### 1. 冻结倍率上限（`VOLUME12_R29_MULTIPLIER_CEILINGS`）

$$M_{\text{panel}} = M_{\text{realm}} \times M_{\text{gear}} \times M_{\text{sys}}$$

| 倍率分项 | 上限 | 来源与计算说明 |
|---|---:|---|
| `M_realm` (`M_REALM_MAX`) | `300` | 由 `evaluateV12RealmMultiplier` 按 `VOLUME12_XIANDI_INTERNAL_SUBSTAGES` 与 `VOLUME12_R29_CANONICAL_STAGES` 读取 |
| `M_gear` (`M_GEAR_MAX`) | `12.5` | `evaluateV12GearMultiplier` 基于第十二卷装备共鸣档位（`T3=2.8`、`T2=1.7`、`T1=0.95`）叠加强化、品质、词条与部位覆盖率，限幅 `[1.0, 12.5]`；半步九重（`+12`）实测 `11.3072`，祭道深耕（`+15`）达满额上限 `12.5` |
| `M_sys` (`M_SYS_MAX`) | `1.62` | `evaluateV12SysMultiplier` 汇总 `channels (0.12) + tenFiends (0.15) + anlan (0.11) + sageMarks (0.12) + daoTrace (0.12)`，基础 `1.0` 起步，限幅 `[1.0, 1.62]` |
| `M_panel` (`M_PANEL_MAX`) | `6075.0` | `300 × 12.5 × 1.62 = 6075.0x` |

### 2. R29 内部 13 阶（含仙帝内部 3 子阶段）`M_realm` 完整定标表

| 阶段类型 / ID | 说明 | `M_realm` |
|---|---|---:|
| `r29_xiandi_internal` (`entry`) | 仙帝初始 | `1.00` |
| `r29_xiandi_internal` (`refined`) | 仙帝稳固 / 精炼 | `1.25` |
| `r29_xiandi_internal` (`peak`) | 仙帝极巅 | `1.55` |
| `r29_half_jidao_1` | 半步祭道一重 | `2.4` |
| `r29_half_jidao_2` | 半步祭道二重 | `4.0` |
| `r29_half_jidao_3` | 半步祭道三重 | `6.8` |
| `r29_half_jidao_4` | 半步祭道四重 | `11.5` |
| `r29_half_jidao_5` | 半步祭道五重 | `19.0` |
| `r29_half_jidao_6` | 半步祭道六重 | `31.0` |
| `r29_half_jidao_7` | 半步祭道七重 | `50.0` |
| `r29_half_jidao_8` | 半步祭道八重 | `80.0` |
| `r29_half_jidao_9` | 半步祭道九重 | `128.0` |
| `r29_jidao_initial` | 祭道初成 | `190.0` |
| `r29_jidao_steady` | 祭道稳固 | `245.0` |
| `r29_jidao_deep` | 祭道深耕 | `300.0` |

### 3. 突破引擎关键规则

- `checkV12R29InternalBreakthrough` 与 `attemptV12R29InternalBreakthrough` 基于 `VOLUME12_XIANDI_SUBSTAGE_REQS` 与 `VOLUME12_R29_STAGE_BREAKTHROUGH_REQS` 进行前置校验。
- 突破全过程 `realmIndex` 严格保持为 `29`；突破失败时**零扣除**资源；研究进度保留 `>= 75%` 保底而非自动填满 `100%`；突破成功后立即重算面板并回满气血与灵力。

---

## 四、V11 固定基准捕获时机与旧存档兼容策略

1. **捕获时机**：在 `enterVolume12(state)` 中于写入锁定 `enteredAt` 之前幂等调用 `captureV11BaselineSnapshotOnR29Entry(state)`，并在 R29.0 锚点由 `computeR29EntryV11Delta(state)` 计算 `(excludeV11Step10i: false) - (excludeV11Step10i: true)` 的固定增量。
2. **非复利公式**：激活第十二卷的 R29 角色面板按 `basePanel * mPanel + v11FixedDelta + v12ExploreStatBonuses` 结算，确保 V11 增量在后续 `M_panel` 放大至最高 `6075.0x` 的过程中绝不发生复利膨胀。
3. **旧存档 fail-closed 策略**：`statsSystem.ts` 严格校验快照标记 `capturedAtR29Tier0 === true`：
   - 为 `true` 时状态为 `'captured'`，正常计入固定 `v11FixedDelta`；
   - 缺失或异常（含遗留 Schema 9 存档）时状态为 `'missing_safe_zero'`，以 `0` 处理且不凭空反推/伪造 V11 增益，同时不影响 R00–R28 与未进入第十二卷的 R29 存档。

---

## 五、`η_mech` 统一战斗机制与在线/离线一致性

1. **数值范围与隔离性**：
   - `evaluateV12CombatMechFactor` 输出 `offense`（区间 `[0.55, 1.20]`）与 `defenseTaken`（区间 `[0.80, 1.15]`）；
   - 对 R00–R28 角色固定返回中性值（`1.0 / 1.0`）；
   - 仅作用在战斗伤害结算，不进入 `computeDerivedStats` 静态角色面板。
2. **统一接入点**：
   - 在线战斗：`src/game/systems/combatSystem.ts`（`tickCombat` 中的玩家主动攻击、Boss 主动技能、怪物/Boss 普通受击）；
   - 离线结算：`src/game/systems/offlineSystem.ts`（`calculateAndApplyOfflineProgress`）；
   - 离线多阶段 Boss 引擎：`src/game/systems/bossPhaseEngine.ts`（`simulateOfflineMultiPhaseBossEncounter`）。
3. **一致性验证**：`B2-TEST-04` 验证同一玩家与同一敌人配置下，在线战斗路径与离线战斗路径应用完全一致的 `η_mech` 乘区且静态面板保持干净。

---

## 六、8 节点长周期数值模拟实测结果（`sword` / `blade` / `body`）

以下数据来自 Batch 2 实施完成后直接执行的 `node --import tsx` 8 阶段数值模拟脚本实时输出：

### 1. 剑修 (`sword`)

| 阶段 | `M_realm` | `M_gear` | `M_sys` | `M_panel` | `ATK` | `DEF` | `MaxHP` | `CombatPower` | `η_offense` | `η_defTaken` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 仙帝初始 | `1` | `2.335` | `1` | `2.335` | `2.28e+23` | `4.23e+23` | `4.23e+24` | `2.67e+24` | `1` | `1` |
| 仙帝极巅 | `1.55` | `2.5396` | `1.147` | `4.515` | `5.52e+23` | `1.02e+24` | `1.02e+25` | `6.46e+24` | `1` | `1` |
| 半步祭道三重 | `6.8` | `2.6759` | `1.216` | `22.1265` | `3.06e+24` | `5.67e+24` | `5.67e+25` | `3.59e+25` | `1.04` | `0.975` |
| 半步祭道六重 | `31` | `4.766` | `1.338` | `197.6841` | `1.81e+26` | `3.72e+26` | `3.70e+27` | `2.29e+27` | `1.16` | `0.9` |
| 半步祭道九重 | `128` | `11.3072` | `1.366` | `1977.0413` | `1.51e+28` | `3.96e+28` | `3.80e+29` | `2.27e+29` | `1.04` | `0.975` |
| 祭道初成 | `190` | `11.7465` | `1.378` | `3075.4686` | `2.45e+28` | `6.44e+28` | `6.18e+29` | `3.69e+29` | `1` | `1` |
| 祭道稳固 | `245` | `12.1859` | `1.3836` | `4130.8008` | `3.44e+28` | `9.02e+28` | `8.66e+29` | `5.17e+29` | `1.04` | `0.975` |
| 祭道深耕 | `300` | `12.5` | `1.39` | `5212.5` | `4.52e+28` | `1.19e+29` | `1.14e+30` | `6.80e+29` | `1.08` | `0.95` |

### 2. 刀修 (`blade`) 与体修 (`body`) 首尾里程碑实测

| 流派 | 里程碑 | `ATK` | `DEF` | `MaxHP` | `CombatPower` |
|---|---|---:|---:|---:|---:|
| `blade` | 仙帝初始 | `2.45e+23` | `4.48e+23` | `4.23e+24` | `2.79e+24` |
| `blade` | 祭道深耕 | `4.85e+28` | `1.26e+29` | `1.14e+30` | `7.07e+29` |
| `body` | 仙帝初始 | `2.11e+23` | `5.24e+23` | `5.41e+24` | `3.12e+24` |
| `body` | 祭道深耕 | `4.18e+28` | `1.47e+29` | `1.46e+30` | `8.07e+29` |

---

## 七、验证分层汇总（严禁混为一谈）

### (a) 代码已实现（Implemented）
- 已完成 15 个源码与测试文件改造，打通 R29 内部 13 阶（含仙帝 3 子阶段）突破引擎、`M_panel` 面板管线、V11 固定非复利增量快照、`η_mech` 在线/离线统一战斗结算与 UI 展示/突破入口。

### (b) 自动化测试已通过（Automated Tests）
- **第十二卷专项测试**：`node --import tsx --test src/game/stage_xii_realm_implement_01_b2.test.ts src/game/stage_xii_realm_implement_01_b1.test.ts src/game/stage_xii_map_01.test.ts` —— **`34/34` PASS，`0` FAIL**（覆盖 `B2-TEST-01` ~ `B2-TEST-06`、Batch 1 数据契约及 `Stage XII-MAP-01`含 SSR HTML 渲染检查）。注：`stage_xii_realm_implement_01_b1.test.ts` 中 `B1-TEST-02` step 6 已由原 Batch 1 占位无效果检查更新为确认忽略旧 `2560.0` 占位值并生效 Batch 2 定标值 `M_realm = 300.0`。
- **全仓 49 个测试文件隔离运行**（临时复制至 `/tmp/wdcs-b2-test-run` 运行后已清理，未改动工作区历史 CSV）：
  - 总测试文件：`49`（`src/game/*.test.ts`）；Suites：`21`；总用例：`553`；通过：`525`；失败：`28`；取消：`0`；跳过：`0`。
  - **28 项失败清单（经逐条核对与上游基线 `1b90966` 既有历史 Stage 18.x 失败 100% 一致，Batch 2 引入的新增回归为 `0`）**：
    1. `engine.test.ts` (1): `Ascension Gear Chain 4` (`not ok 243`)
    2. `stage18Audit.test.ts` (4): `Stage 18.1 Test 7` (`not ok 265`), `Stage 18.2 Test 9` (`267`), `Test 10` (`268`), `Test 11` (`269`)
    3. `stage18_3a.test.ts` (1): `Stage 18.3-A P1 Test 4` (`274`)
    4. `stage18_3b1.test.ts` (5): `B1-1 Test 3` (`278`), `B1-2 Test 4` (`279`), `Test 5` (`280`), `Test 6` (`281`), `Supplement Test 7` (`282`)
    5. `stage18_3b1_v2.test.ts` (4): `Task C` (`296`), `Task D` (`297`), `Tasks F & G` (`299`), `Tasks H & I` (`300`)
    6. `stage18_3b1_v2_1.test.ts` (1): `V2.1 Independent Same-Seed Online vs Offline RNG Matrix` (`309`)
    7. `stage18_3b1_v2_1_r1.test.ts` (1): `R1-LEDGER-01 & R1-LEDGER-02` (`314`)
    8. `stage18_3b3_2_pet_curve_catchup.test.ts` (1): `B32-PARITY-01` (`342`)
    9. `stage18_3b3_3_pet_scale_model_b.test.ts` (1): `B33-T8` (`356`)
    10. `stage18_3b3_4_pet_special_rewards.test.ts` (2): `B34-T4` (`361`), `B34-T5 & T6` (`362`)
    11. `stage18_3b3_5_final_acceptance.test.ts` (2): `B35-PHASE5` (`368`), `B35-PHASE6` (`369`)
    12. `stage18_3b3_5_r1_1_evidence_audit.test.ts` (2): `B35-R1.1-01` (`372`), `B35-R1.1-02` (`373`)
    13. `stage18_3b3_5_r1_real_progression.test.ts` (1): `B35-R1-03` (`377`)
    14. `stage18_3b3_5_r2_realm_breakthrough.test.ts` (1): `B35-R2-04` (`381`)
    15. `stage18_7_r4_current_realm_breakthrough.test.ts` (1): `R4-GATE-06` (`391`)

### (c) 静态检查已通过（Static Checks）
- `npm run lint` / `tsc --noEmit`：**0 错误**（UI 渲染覆盖部分仅经 `B2-TEST-06` 与 `Stage XII-MAP-01 #19` 服务端渲染 SSR HTML 校验）。

### (d) 未完成浏览器真实运行验证（Not Browser Runtime-Verified）
- 当前未在真实浏览器页面中点击交互并实机观察 DOM 状态流转（仅完成组件静态编译与 SSR 渲染输出校验），不可将本阶段单测与 SSR 检查等同于前端实机手测。

---

## 八、已知边界限制与 Batch 3/4 后续依赖

1. **权限与侵蚀活锁留待 Batch 3**：P0–P10 完整权限门禁联动与第十二卷侵蚀 `0.85/100` 运行时活锁尚不在 Batch 2 生效范围。
2. **Boss 类别运行时解耦与终局祭坛留待 Batch 3/4**：`v12_ancestor` Boss 类别运行时机制解耦与 `XII-24` 原初终极祭坛终局状态机将在后续批次接入。
3. **历史 CSV 保护**：当前工作区 `docs/reports/` 下既有的 Stage 18.3 CSV 修改未纳入本批次提交与推送。
