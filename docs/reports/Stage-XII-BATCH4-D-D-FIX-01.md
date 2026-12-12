# Stage XII-BATCH4-D-D-FIX-01｜净蚀丹药结算修复、缩放模块解环与采集权限加固 实施与验收报告

## 一、任务定位与 Git 基线

- **仓库**：`deppinthesky128/wdcs-guaji`
- **修复分支**：`test/xii-batch4-d-d-fix-01`
- **父分支 / 父提交（Batch4-D-D）**：`test/xii-batch4-d-d` @ `441a16dd5d1840b48884f0dff01f61090e613bf6`
- **main 基线（严禁修改/合并）**：`c795116671eca35e4986c8c38813f89dac7d8079`
- **工作边界确认**：本批次仅完成独立审计要求的 FIX-01-A / FIX-01-B / FIX-01-C / FIX-01-D 四项定向修复及第三部分「十祖削弱语义复核」，未改动 `main`、未合并 `main`、未创建 PR、未覆盖 `docs/reports/Stage-XII-BATCH4-D-D.md` 或任何历史报告/CSV，亦未启动 D-E UI。

---

## 二、文件变更清单与真实 Diff 统计

| 操作 | 文件路径 | Diff 行数统计 | 变更职责 |
|---|---|---:|---|
| 修改 | `src/game/systems/combatSystem.ts` | `+17 / -3` | FIX-01-A：`tryAutoHeal` 排除两枚 V12 净蚀丹药（含 `autoPotionItemId` 指定拦截）；FIX-01-C：`evaluateV12CombatMechFactor` 改直接从 `./volume12System` 导入 |
| 修改 | `src/game/systems/realmSystem.ts` | `+6 / -0` | FIX-01-A：`useConsumableItem` 拒绝直接使用 `pill_v12_clear_origin_elixir` 与 `pill_v12_pure_lotus_dew` |
| 修改 | `src/game/systems/statsSystem.ts` | `+1 / -1` | FIX-01-C：`evaluateV12PanelMultipliers` 改直接从 `./v12ScalingMath` 导入，彻底断开 `statsSystem → v12ScalingSystem` 边 |
| 修改 | `src/game/systems/bossPhaseEngine.ts` | `+1 / -1` | FIX-01-C：`evaluateV12CombatMechFactor` 改直接从 `./volume12System` 导入，消除间接循环 |
| 修改 | `src/game/systems/offlineSystem.ts` | `+1 / -1` | FIX-01-C：`evaluateV12CombatMechFactor` 改直接从 `./volume12System` 导入，消除间接循环 |
| 修改 | `src/game/systems/volume12System.ts` | `+102 / -23` | FIX-01-B：`useV12PurificationPill` 恢复读取 `ITEMS[itemId].consumeEffect.healHp` 并与束心带 `+5% maxHp` 叠加、严格预校验原子性及 `beltBonusHealHp=0` 防伪；FIX-01-D：`settleV12GatherResonanceBonus` 内置官方 `GATHERING_ACTIONS` 注册表核验与全套权能门禁；十祖复核：`evaluateV12AncestorCounterAttenuation` 修正为 `shieldMult: 1` |
| 修改 | `src/game/stage_xii_batch4_d_d.test.ts` | `+24 / -10` | 纠正 `DD-03` 原错误的 `hpHealed === 0` 预期为真实基础回血及 `基础 + 束心带 5%` 叠加；更新 `DD-05` 十祖护盾生命值保底 `1.0x` 语义 |
| 新增 | `src/game/stage_xii_batch4_d_d_fix01.test.ts` | `+671 / -0` | 新增 FIX-01-A / B / C / D 与 Section 3 十祖语义专项回归测试套件 |
| 新增 | `docs/reports/Stage-XII-BATCH4-D-D-FIX-01.md` | 本报告 | Batch4-D-D-FIX-01 独立修复报告 |

---

## 三、逐项修复说明与调用链审计证据

### 3.1 FIX-01-A（P1）：禁止普通回血与通用服药绕过净蚀丹药专用逻辑

1. **全量 `consumeEffect.healHp` 调用路径审计**：
   - `combatSystem.ts`（`tryAutoHeal`，L417–458）：原实现通过 `settings.autoPotionItemId` 与 `healables` 列表筛选 `consumeEffect.healHp > 0`，可将 `pill_v12_clear_origin_elixir` 与 `pill_v12_pure_lotus_dew` 当作普通自动回血消耗。
   - `realmSystem.ts`（`useConsumableItem`，L660–682，UI `App.tsx:1481` 调用入口）：原实现允许直接食用任意具备 `consumeEffect` 的物品，会跳过 `useV12PurificationPill` 专用逻辑。
   - `offlineSystem.ts`（L709–717）与 `bossPhaseEngine.ts`（L317–327）：已明确排除该两种 V12 丹药，本次核验保持不变。
2. **修复落地**：
   - `combatSystem.ts` 新增 `V12_PURIFICATION_PILL_IDS`（`pill_v12_clear_origin_elixir`、`pill_v12_pure_lotus_dew`）：若 `settings.autoPotionItemId` 指定两者之一直接返回 `false`（零背包/HP/侵蚀变动）；`healables` 自动筛选过滤掉两者并在扣除前二次守卫拦截；普通回血物品（如 `potion_major_heal`）在自动模式与共存背包场景下正常回血。
   - `realmSystem.ts` 的 `useConsumableItem` 拒绝直接使用上述两种 V12 丹药，引导至 `useV12PurificationPill`，并保留 `volume12WorldData.ts` 中两者的原始 `consumeEffect` 定义不变。

### 3.2 FIX-01-B（P1）：恢复净蚀丹药原始基础回血（`consumeEffect.healHp`）

1. **结算公式与属性读取**：
   - `useV12PurificationPill`（`volume12System.ts:6202`）从正式配置 `ITEMS[itemId]?.consumeEffect?.healHp` 动态读取基础回血（`pill_v12_clear_origin_elixir` = `5e22`，`pill_v12_pure_lotus_dew` = `2.5e23`），未硬编码任何丹药回血数值。
   - **最终回血**：`baseHealHp + beltBonusHealHp`（当真实穿戴且已验证 `eq_v12_t2_samsara_purify_belt` 时额外加 `Math.max(1, Math.round(maxHp * 0.05))`，无束心带时严格输出 `beltBonusHealHp === 0`），最终 `state.currentHp` 封顶于 `maxHp`，满血时不产生超额 HP。
   - **最终侵蚀清除**：原基础清降（`40` / `65`）+ 合法激活 `insc_cor_elixir_echo` 时额外清除 `8` 点。
2. **原子性与上下文保护**：
   - 在 `removeItemFromInventory(state, itemId, 1)` 执行前完成丹药 ID 合法性、`isV12OfflineSettlementInProgress(state)` 离线硬拒绝、`checkGlobalSaveWriteAccess` 全局只读门禁、Mod/存档有效性、`ITEMS[itemId].consumeEffect` 校验、库存充足校验及 `computeDerivedStats(state)` 派生预计算，杜绝扣药后半途失败或部分结算。
3. **测试断言纠正**：
   - 已纠正 `src/game/stage_xii_batch4_d_d.test.ts` 中 `DD-03` 原错误的 `hpHealed === 0` 预期，改为校验无束心带时正常恢复 `consumeEffect.healHp`、有束心带时精确叠加基础回血与 `5% maxHp`。

### 3.3 FIX-01-C（P2）：彻底解除缩放模块循环依赖

1. **修复前依赖关系与问题根因**：
   - 经对 `src/game/systems/*.ts` 执行真实 Tarjan 强连通分量（SCC）扫描：
     - `statsSystem.ts` 导入了 `./v12ScalingSystem` 中的 `evaluateV12PanelMultipliers`；
     - `combatSystem.ts`、`bossPhaseEngine.ts`、`offlineSystem.ts` 导入了 `./v12ScalingSystem` 中的 `evaluateV12CombatMechFactor`；
     - `v12ScalingSystem.ts` 从 `./volume12System` 重导出 `evaluateV12CombatMechFactor`；
     - `volume12System.ts` 又导入 `./statsSystem`，且 `statsSystem.ts → exoticRealmSystem.ts → combatSystem.ts`。
   - 这导致形成了两类环：`statsSystem → v12ScalingSystem → volume12System → statsSystem` 及 `v12ScalingSystem → volume12System → statsSystem → exoticRealmSystem → combatSystem → v12ScalingSystem`，将 `v12ScalingSystem.ts` 卷入 35 个系统文件的 SCC 环内。
2. **修复后依赖关系**：
   - `statsSystem.ts` 直接从零系统循环的纯数学模块 `./v12ScalingMath` 导入 `evaluateV12PanelMultipliers`。
   - `combatSystem.ts`、`bossPhaseEngine.ts`、`offlineSystem.ts` 各自已有 `./volume12System` 导入块，现改为直接从 `./volume12System` 导入 `evaluateV12CombatMechFactor`。
   - `v12ScalingSystem.ts` 完整保留原有对外兼容重导出（包含 `v12ScalingMath` 全接口与 `evaluateV12CombatMechFactor`），零数学实现复制，UI 组件与既有测试无破坏性改动，所有缩放公式与舍入输出保持绝对一致。
3. **Tarjan SCC 真实扫描证据**（执行于 `src/game/systems/*.ts`）：
   - `statsSystem.ts` 缩放导入：`['v12ScalingMath.ts']`
   - `src/game/systems/*.ts` 对 `v12ScalingSystem.ts` 的入边：`[]`（0 条）
   - `v12ScalingMath.ts` 对 `src/game/systems/*.ts` 的出边：`['modSystem.ts']`（纯 DAG 无反边）
   - 含 `v12ScalingSystem.ts` 或 `v12ScalingMath.ts` 的 SCC 集合：`[]`（0 个环；`v12ScalingSystem.ts` 与 `v12ScalingMath.ts` 均已完全脱离强连通分量）。

### 3.4 FIX-01-D（P2）：`settleV12GatherResonanceBonus` 内部完整性与权能校验加固

1. `volume12System.ts` 导入正式采集注册表 `GATHERING_ACTIONS`（`src/game/data/skills.ts` 对 `systems/*` 零导入，无任何模块循环），构建只读索引 `V12_OFFICIAL_GATHERING_ACTION_MAP`（仅收录 `modId === 'perfect_zhetian'` 的官方采集项）。
2. `settleV12GatherResonanceBonus` 内部强制校验全部前提，任一不满足直接返回 `noop` 且不改写 `v12GatherResonanceProgress` 或库存：
   - 正式表存在校验与字段防篡改：`action.id` 存在且 `id`、`modId`、`reqMapId`、`outputItemId` 与正式定义逐字一致，且 `officialAction.modId === 'perfect_zhetian'`、`isV12Map(officialAction.reqMapId)`；
   - 运行准入：`isModEnabled(state, 'perfect_zhetian')`、`state.realmIndex >= 29`、`Boolean(state.volume12?.enteredAt)`；
   - 写锁与正整数完成次数：`Number.isInteger(completionsCount) && completionsCount > 0`、`checkGlobalSaveWriteAccess` 放行；
   - 双重权威核验：`checkV12GatheringAccess(state, officialAction).ok`、`checkV12OperationAuthority(state, 'map_travel', officialAction.reqMapId, effectiveNow).ok` 以及 `state.unlockedMaps.includes(officialAction.reqMapId)`；
   - 印刻核验：`getVerifiedV12RuntimeResonanceSnapshot(state).equipped.slot_explore === 'insc_exp_abyss_miner'`；
   - 白名单副产结算全程使用 `officialAction` 而非入参 `action`，保留 `0..4` 计数器语义与在线/离线一致。

### 3.5 第三部分：十祖削弱语义复核与修正

1. **代码字段语义查证**（`src/game/data/volume12WorldData.ts` L3435–4255、`src/game/systems/bossPhaseEngine.ts`）：
   - `shieldHpRatio` / `phaseShieldHp`：**阶段护盾吸收生命值池**（固定护盾条容量，由 `initBossPhaseRuntimeState` 与切阶段触发时按 `Math.round(monster.hp * phase.shieldHpRatio * shieldMult)` 分配）。
   - `dmgReductionBonus`：**阶段百分比减伤系数**（在 `applyDamageWithPhaseLocks` 对护盾及本体扣血时按 `dmg * (1 - dmgReductionBonus * dmgReductionMult)` 计算减伤）。
   - `onEnterHealRatio`：**转阶段回血比例**（按 `Math.round(monster.hp * phase.onEnterHealRatio * healMult)` 回血）。
   - 全 10 席始祖（`v12_boss_ancestor_01_gaoyang` .. `10_kuihuang`）中：10 席均配 `shieldHpRatio`（`0.14..0.22`）；01/02/03/05/07/08/09/10 配 `dmgReductionBonus`（`0.08..0.18`）；01/02/05/07/08/09/10 配 `onEnterHealRatio`（`0.05..0.10`）；04（`qijin`）与 06（`loushang`）仅配 `shieldHpRatio`（未配 `dmgReductionBonus` 与 `onEnterHealRatio`）。
2. **过度叠加问题与修正结论**：
   - 冻结设计定义 `insc_cmb_ancestor_counter`（镇祖定岳印）为“对十祖阶段护盾减伤 / 回血效能削弱 15%”（`ancestorPhaseMitigationAndHealReduction: 0.15`，`Stage-XII-BATCH4-D-DESIGN-01.md` / `Stage-XII-BATCH4-D-B.md`），并未允许同时将“护盾生命值容量 (`phaseShieldHp`)”与“阶段百分比减伤 (`dmgReductionBonus`)”双重各砍 15%。
   - 原 D-D 实现返回 `{ shieldMult: 0.85, dmgReductionMult: 0.85, healMult: 0.85 }` 造成双重减益叠加；本次 FIX-01 修正 `evaluateV12AncestorCounterAttenuation` 为 **`{ shieldMult: 1, dmgReductionMult: 0.85, healMult: 0.85 }`**，仅对 `dmgReductionBonus` 与 `onEnterHealRatio` 应用 15% 削弱，不再缩减 `phaseShieldHp`，并在 `DD-05` 与 `Section 3` 专项测试覆盖在线 `applyDamageWithPhaseLocks` 与离线 `simulateOfflineMultiPhaseBossEncounter`。

---

## 四、测试验证与父基线逐项比对

### 4.1 最终实测汇总（全部于最终代码编辑完成后实际执行）

| 检查项目 | 执行命令 | 实测结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint` | **PASS**（0 错误） |
| 生产构建 | `npm run build` | **PASS**（`vite build` 1801 模块，退出码 0） |
| Batch4-D 全系列（D-A / D-A-FIX-01 / D-B / D-B-FIX-01 / D-C / D-D / D-D-FIX-01） | `node --import tsx --test src/game/stage_xii_batch4_d_*.test.ts` | **55 / 55 PASS**（7 套件，0 失败，0 跳过） |
| V12 全量测试 | `node --import tsx --test src/game/stage_xii_*.test.ts` | **291 / 291 PASS**（32 套件，0 失败，0 跳过） |
| XI.17 全量测试 | `node --import tsx --test src/game/stage_xi17*.test.ts` | **111 / 111 PASS**（16 套件，0 失败，0 跳过） |
| 存档安全回归 | `npm run test:save-safety` | **17 / 17 PASS**（2 套件，0 失败，0 跳过） |
| 历史基线完整性 | `npm run test:historical-baselines` | **1 / 1 PASS**（45 份 Stage 18.3 CSV 完好） |
| 全量 `npm test` | `npm test` | **405 tests / 378 pass / 27 fail / 0 cancelled / 0 skipped** |

### 4.2 `npm test` 与父提交 `441a16dd` 逐项失败集合比对

- **父基线（D-D @ `441a16dd5d1840b48884f0dff01f61090e613bf6`）**：`405` tests / `378` pass / `27` fail / `0` cancelled / `0` skipped
- **本次（D-D-FIX-01 @ `test/xii-batch4-d-d-fix-01`）**：`405` tests / `378` pass / `27` fail / `0` cancelled / `0` skipped
- **新增失败（Added）**：`0`（`[]`）
- **消失失败（Removed）**：`0`（`[]`）
- **失败集合完全一致（`Exact match: true`）**：全部 27 项为父基线既有的跨卷平衡/Stage 18.1–18.3 / V2.1 / B32–B35 / R4-GATE-06 历史审计失败，零新增失败：
  1. `Ascension Gear Chain 4`（1 项）
  2. `Stage 18.1 Test 7`（1 项）
  3. `Stage 18.2 Test 9 / 10 / 11`（3 项）
  4. `Stage 18.3-A P1 Test 4`（1 项）
  5. `Stage 18.3-B-1 Tests 3 / 4 / 5 / 6 / 7`（5 项）
  6. `Stage 18.3-B-1-V2 Tasks C / D / F&G / H&I`（4 项）
  7. `V2.1 Independent Same-Seed` 与 `R1-LEDGER-01 & 02`（2 项）
  8. `B32-PARITY-01`、`B33-T8`、`B34-T4`、`B34-T5&T6`、`B35-PHASE5`、`B35-PHASE6`、`B35-R1.1-01`、`B35-R1-03`、`B35-R2-04`（9 项）
  9. `R4-GATE-06`（1 项）

---

## 五、边界与停止声明

- 未修改或合并 `main`（`c795116671eca35e4986c8c38813f89dac7d8079`），未创建 PR。
- 未覆盖 `docs/reports/Stage-XII-BATCH4-D-D.md` 及任何历史报告/CSV。
- 未启动 D-E UI 开发，推送后等待独立验收。
