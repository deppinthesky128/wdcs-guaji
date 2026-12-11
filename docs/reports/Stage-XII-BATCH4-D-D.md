# Stage XII-BATCH4-D-D｜探索加速、统一环境乘区、战斗机制与采集确定性联动 实施与验收报告

## 一、任务范围与 Git 基线

- **仓库**：`deppinthesky128/wdcs-guaji`
- **实施分支**：`test/xii-batch4-d-d`
- **父分支 / 父提交（D-C）**：`test/xii-batch4-d-c` @ `5ab5c382cad24810efc106e600db8d24c6637b14`
- **main 基线（严禁修改/合并）**：`c795116671eca35e4986c8c38813f89dac7d8079`
- **关联前置提交**：
  - D-A + D-A-FIX-01：`dd46d7d516cda5ccf5655d1a3213f55578a8f752`
  - D-B + D-B-FIX-01：`2dc0232d2082b4b979235337b011b63b9620b5da`
  - D-C：`5ab5c382cad24810efc106e600db8d24c6637b14`

本阶段严格限定为第十二卷 Batch4-D 的运行时机制接入，未实施 D-E UI、未修改 D-A 72 条正式道痕来源（总额 150）、未修改 D-B 三槽九印刻注册表与禁切硬锁、未修改 D-C 五件装备基础属性/配方/戒指槽规则，也未触碰 `M_realm`/`M_gear`/`M_sys` 权重、0.85 抗蚀上限、XII-24 祭坛窗口秒数/冷却/重开/最后一击及终局封印。

---

## 二、文件变更清单与真实统计

| 操作 | 文件路径 | 行数统计（工作区实测） | 核心用途 |
|---|---|---:|---|
| 新增 | `src/game/systems/v12ScalingMath.ts` | `+416 / -0` | 拆分纯数学乘区 `M_realm`/`M_gear`/`M_sys`/`M_panel` 与境界显示函数，保持 `v12ScalingSystem.ts` 与 `volume12System.ts` 严格无环 DAG |
| 修改 | `src/game/systems/v12ScalingSystem.ts` | `+16 / -501`（合并统计 `517` 变动行） | 转为严格无环出口模块，重导出 `v12ScalingMath.ts` 数学接口及 `volume12System.ts` 的 `evaluateV12CombatMechFactor` |
| 修改 | `src/game/types.ts` | `+2 / -0` | `Volume12State` 新增持久化整数计数器 `v12GatherResonanceProgress?: number`（`0..4`） |
| 修改 | `src/game/systems/volume12System.ts` | `+592` 净变动（含新增/重构） | 接入 `getV12ExplorationSpeedMultiplier`、`evaluateV12CorruptionEnvMultiplier`、`useV12PurificationPill`、`evaluateV12CombatMechFactor`、`evaluateV12AncestorCounterAttenuation`、XII-24 `insc_cmb_window_anchor` 锚定、及 `settleV12GatherResonanceBonus` |
| 修改 | `src/game/systems/explorationSystem.ts` | `+6 / -1` | `tickExplorationTimers` 仅对 `xii_*` 节点应用 `effectiveDt = dt * getV12ExplorationSpeedMultiplier(state, node)` |
| 修改 | `src/game/systems/bossPhaseEngine.ts` | `+53` 净变动 | `initBossPhaseRuntimeState` 与 `applyDamageWithPhaseLocks` 接入十祖 15% 削弱系数；离线多阶段模拟按步重算 `evaluateV12CombatMechFactor(..., { bossPhaseRuntime })` 并禁止自动吞服净蚀丹药 |
| 修改 | `src/game/systems/combatSystem.ts` | `+38` 净变动 | 所有在线 `initBossPhaseRuntimeState` / `applyDamageWithPhaseLocks` 调用点同步透传 `evaluateV12AncestorCounterAttenuation(state, monster)` |
| 修改 | `src/game/systems/engine.ts` | `+14` 净变动 | 在线采集完成主产物后调用 `settleV12GatherResonanceBonus(state, action, 1, options.now)` 并同步任务与日志 |
| 修改 | `src/game/systems/offlineSystem.ts` | `+25` 净变动 | 离线采集完成后调用 `settleV12GatherResonanceBonus(state, action, completions, settlementNow)` 并禁止离线自动消耗 `pill_v12_clear_origin_elixir` / `pill_v12_pure_lotus_dew` |
| 新增 | `src/game/stage_xii_batch4_d_d.test.ts` | `+974 / -0` | 新增 `DD-01` ~ `DD-07` 七组完整端到端与边界专项测试 |
| 修改 | `src/game/stage_xii_batch4_d_b.test.ts` | `+2 / -1` | 更新 `D-B-F-01` 中因 D-D 正式接线 `insc_cmb_jidao_pierce` 产生的预期 `+0.08` 差值断言（静态面板、`M_sys`、`M_gear`、`M_panel`、探索计时器均保留相等校验） |
| 修改 | `src/game/stage_xii_batch4_d_c.test.ts` | `+2 / -1` | 更新 `D-C-05` 中因 D-D 正式接线 `eq_v12_t3_celestial_origin_pendant` 产生的预期 `-0.04` 差值断言（`M_gear`、`M_sys`、`M_panel`、探索计时器、受保护旧戒均保留原有校验） |
| 新增 | `docs/reports/Stage-XII-BATCH4-D-D.md` | 本报告 | Batch4-D-D 实施与验收报告 |

---

## 三、运行时机制设计与实现摘要

### 3.1 探索计时加速（`getV12ExplorationSpeedMultiplier` + `explorationSystem.ts`）
- **作用域**：仅当 `node.mapId.startsWith('xii_')` 且 Mod 开启、`realmIndex >= 29`、`volume12.enteredAt` 有效时生效；旧卷节点固定 `1.00`。
- **公式**：
  $$\text{exploreSpeedMult} = \min(1.25,\ 1 + (hasVeilStep ? 0.15 : 0) + (hasCrownWithActiveExploreSlot ? 0.08 : 0))$$
  - `hasVeilStep`：`getVerifiedV12RuntimeResonanceSnapshot(state).equipped.slot_explore === 'insc_exp_veil_step'`（经 `resolveV12ResonanceVerifiedContext` 真实校验）。
  - `hasCrownWithActiveExploreSlot`：真实穿戴 `eq_v12_t2_abyss_gaze_crown` 于 `helmet` 槽且 `slot_explore` 已合法激活（即已解锁且装配合法印刻）。
  - 单印刻 `1.15`、单头冠（槽激活）`1.08`、双全 `1.23`、硬封顶 `1.25`。
- **共享推进**：在线 `advanceGame` 与离线 `calculateAndApplyOfflineProgress` 均走 `tickExplorationTimers`，使用 `entry.elapsedSec += dt * speedMult`；不改动 `durationSec`，并继续在每跳与完成前执行 `checkV12OperationAuthority` 与 `isNodePrereqMet(state, node, { ignoreItems: true, ignoreOnMap: true })`（保留 FIX-01 Boss 前置复核）。

### 3.2 统一抗蚀环境乘区（`evaluateV12CorruptionEnvMultiplier` + `settleV12CorruptionExposure`）
- **唯一乘算顺序**：
  $$\text{calculatedEnvMult} = \text{baseEnvMult} \times \text{l1Factor} \times \text{inscEnvFactor} \times \text{beltEnvFactor} \times \text{ringEnvFactor}$$
  $$\text{finalEnvMult} = \max(0.55,\ \text{Number}(\text{calculatedEnvMult.toFixed}(4)))$$
- **各因子真值门禁**：
  - `l1Factor = 0.75`：仅 L1 四节点全完成且地图为 `xii_m18_myriad_emperor_bastion` / `xii_m19_dark_stone_palaces`。
  - `inscEnvFactor = 0.82`：`slot_corruption === 'insc_cor_amber_seal'`（经权威校验）且地图属于 `xii_m18..m24` 或 `xii_h04`。
  - `beltEnvFactor = 0.90`：`belt` 槽实际穿戴 `eq_v12_t2_samsara_purify_belt`。
  - `ringEnvFactor = 0.92`：任一已解锁戒孔（`ring1`–`ring6` 按 `getUnlockedRingCount(realmIndex)` 裁切）实际穿戴 `eq_v12_t2_nether_account_ring` 且地图属于 `xii_h01..h04`、`xii_m20`、`xii_m21`。
- 在线与离线统一调用 `evaluateV12CorruptionEnvMultiplier`；`V12_CORRUPTION_RESIST_CAP = 0.85`、在线 `100` 坏结局死线、离线 `60` 硬上限全部维持不变。

### 3.3 清源丹在线联动（`useV12PurificationPill`）
- 运行时显式拒绝非 `pill_v12_clear_origin_elixir` / `pill_v12_pure_lotus_dew` ID、拒绝离线结算上下文（`isV12OfflineSettlementInProgress(state)`）、拒绝只读态与库存不足。
- **仅在 `removeItemFromInventory(state, itemId, 1)` 扣材成功后**：
  - 合法装配且解锁 `insc_cor_elixir_echo` 时，额外清降 `8` 点侵蚀（`40 -> 48` / `65 -> 73`，下限 `0`）。
  - 合法穿戴 `eq_v12_t2_samsara_purify_belt` 时，按 `derived.maxHp` 的 `5%`（`Math.max(1, Math.round(maxHp * 0.05))`）额外恢复气血并严格封顶于 `<= maxHp`。
- 在 `bossPhaseEngine.ts` 与 `offlineSystem.ts` 的自动回血消耗过滤中明确排除 `pill_v12_clear_origin_elixir` 与 `pill_v12_pure_lotus_dew`，杜绝离线自动代用或误触发。

### 3.4 战斗机制系数 `η_mech`、十祖削弱与 XII-24 破源窗口锚定
- **无环分层重构**：将 `v12ScalingSystem.ts` 原有纯乘区函数（`M_realm`、`M_gear`、`M_sys`、`M_panel` 与境界显示）抽取至 `v12ScalingMath.ts`，`evaluateV12CombatMechFactor` 落位于 `volume12System.ts` 并由 `v12ScalingSystem.ts` 重导出，保证模块依赖单向无环且不改动任何既有导入路径。
- **`evaluateV12CombatMechFactor(state, monster, options?)`**：先计算所有既有项与 6 项 Batch4-D-D `η_mech` 修正项之和，最后统一裁剪为 `offenseMult ∈ [0.55, 1.20]`、`defenseTakenMult ∈ [0.80, 1.15]`：
  - `insc_exp_nether_compass`：限定 `xii_h01..h04` / `xii_m18..m21` 的 `normal` / `elite` 敌人 `offenseMult +0.10`（排除首领/十祖/祭坛）。
  - `insc_cor_adversity_ward`：`v12Corruption ∈ [35, 75]` 时 `defenseTakenMult -0.06`。
  - `insc_cmb_jidao_pierce`：非 XII-24 首领 `offenseMult +0.08`（绝不写入静态 `armorPen`）。
  - `eq_v12_t2_nether_account_ring`：限定 `xii_h01..h04`、`xii_m20`、`xii_m21` 时 `defenseTakenMult -0.05`。
  - `eq_v12_t3_primal_shatter_gauntlets`：`slot_combat` 合法激活且目标为多阶段首领护盾态（`shieldHp > 0`，兼容在线 `state.combat.bossPhaseState` 与离线 `options.bossPhaseRuntime` 按步动态求值）时 `offenseMult +0.06`。
  - `eq_v12_t3_celestial_origin_pendant`：三槽全解锁且合法装配 `>= 2` 枚印刻时 `defenseTakenMult -0.04`（不写 `M_sys`，不触碰祭坛撤退/冷却/恢复）。
- **十祖阶段削弱（`insc_cmb_ancestor_counter`）**：`evaluateV12AncestorCounterAttenuation(state, monster)` 仅对 `VOLUME12_ANCESTOR_BOSS_ID_SET` 返回 `{ shieldMult: 0.85, dmgReductionMult: 0.85, healMult: 0.85 }`，在线 `combatSystem.ts` 与离线 `bossPhaseEngine.ts` 全部透传至 `initBossPhaseRuntimeState` 与 `applyDamageWithPhaseLocks`，不改动十祖 `v12BossCategory`、阶段血线阈值与 `v12AncestorVictoryEvents`。
- **XII-24 破源窗口锚定（`insc_cmb_window_anchor`）**：
  - `attackAltarSourceNode` 仅在在线且 `windowOpen === true`（破源窗口开启且干扰已阻断）时将骨灰节点受击伤害 `× 1.18`；窗口闭合时保持 `0.001x`（99.9% 减伤）不变。
  - `advanceAltarBreakWindow` 仅在在线（`options?.isOffline !== true && !isV12OfflineSettlementInProgress(state)`）窗口闭合反制瞬间将震荡反击由 `8%` 降至 `6%`，绝不改动 `35s`/`20s` 窗口时长、`12s`/`5s` 冷却、重开次数上限（2 次）及在线最后一击限制。

### 3.5 玄渊析矿印确定性采集副产（`settleV12GatherResonanceBonus`）
- 新增 `Volume12State.v12GatherResonanceProgress`（严格归一化至整数 `0..4`；在 `createDefaultVolume12State`、`cloneVolume12State`、`reconcileV12AuthorityProgress` 与 6 槽/WDCS1 存档往返中保值且绝不补发材料）。
- 在线 `engine.ts`（单次完成传 `1`）与离线 `offlineSystem.ts`（批量完成传 `completions`）共同调用 `settleV12GatherResonanceBonus`：
  - 验证 Mod、`R29`、`enteredAt`、全局写锁、`gather_v12_*` 动作及 `slot_explore === 'insc_exp_abyss_miner'`。
  - 严格白名单限制副产仅可为本图常规材料产出（当前 7 项 V12 采集均为基础非 L2 材料），严禁产出 `mat_v12_primordial_l2_sample` 或道痕/余痕。
  - 满 5 次原子进位：先验证 `addItemToInventory` 成功入库 `bonusCount` 份，入库失败则回滚不更新余数计数器；短时多次离线与长时单次离线、在线+离线混合衔接结果完全一致。

---

## 四、测试与回归证据（全部由本会话实测）

### 4.1 构建、静态检查与专项回归汇总

| 检查项目 | 执行命令 | 实测结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint` | **PASS**（0 错误） |
| 生产构建 | `npm run build` | **PASS**（退出码 0） |
| Batch4-D 全套专项（D-A / D-A-FIX-01 / D-B / D-B-FIX-01 / D-C / D-D） | `node --import tsx --test src/game/stage_xii_batch4_d_a.test.ts src/game/stage_xii_batch4_d_a_fix01.test.ts src/game/stage_xii_batch4_d_b.test.ts src/game/stage_xii_batch4_d_b_fix01.test.ts src/game/stage_xii_batch4_d_c.test.ts src/game/stage_xii_batch4_d_d.test.ts` | **50 / 50 PASS**（6 套件，0 失败，0 跳过） |
| V12 全量回归 | `node --import tsx --test src/game/stage_xii_*.test.ts` | **286 / 286 PASS**（31 套件，0 失败，0 跳过） |
| XI.17 全量回归 | `node --import tsx --test src/game/stage_xi17*.test.ts` | **111 / 111 PASS**（16 套件，0 失败，0 跳过） |
| 存档安全回归 | `npm run test:save-safety` | **17 / 17 PASS**（2 套件，0 失败，0 跳过） |
| 历史基线完整性 | `npm run test:historical-baselines` | **1 / 1 PASS**（45 份 Stage 18.3 CSV 完好） |

### 4.2 D-D 专项测试明细（`src/game/stage_xii_batch4_d_d.test.ts`）
- `DD-01`：验证探索加速 `1.00` / `1.15` / `1.08` / `1.23`（`<= 1.25`）、未激活槽位 `1.00`、伪造装配无效、在线 `advanceGame` 与离线 `calculateAndApplyOfflineProgress` 同速推进（10s -> 12.3s）、`durationSec` 不变、重复结算幂等、旧卷节点 `1.00` 及 FIX-01 Boss 门槛仍生效。
- `DD-02`：验证环境乘区五项独立与连乘顺序（M18 `0.5535`、M20 `0.679`、H01 `0.828`）、`0.55` 统一封底、头冠零影响、未穿戴/跨图零影响、在线/离线差值一致、`0.85` 抗蚀上限不变、离线 `60` 封顶与在线 `100` 坏结局不变。
- `DD-03`：验证两种清源丹（`40->48` / `65->73`）、束心带 `+5% maxHp` 回血与满血边界截断、双效叠加单次扣材、库存不足/非法 ID/离线上下文零副作用、以及真实离线战斗低血量下绝不自动吞服 V12 净蚀丹药。
- `DD-04`：验证 `insc_exp_nether_compass`、`insc_cor_adversity_ward`（`[35, 75]` 精确边界）、`insc_cmb_jidao_pierce`（不写 `armorPen`、排除 XII-24）、`eq_v12_t2_nether_account_ring`（含 `ring5`）、`eq_v12_t3_primal_shatter_gauntlets`（护盾态开/闭切换）、`eq_v12_t3_celestial_origin_pendant`（三槽+2印刻、`M_sys` 不变）及极值 `[0.55, 1.20]` / `[0.80, 1.15]` 硬边界。
- `DD-05`：验证 `insc_cmb_ancestor_counter` 对十祖 1 席阶段护盾（×0.85）、阶段减伤（`0.08 -> 0.068`）与转阶段回血（×0.85）在在线与离线多阶段引擎中对称生效，且不改 `v12BossCategory`、阶段数或非十祖首领。
- `DD-06`：验证 `insc_cmb_window_anchor` 在 XII-24 破源窗口内对骨灰节点伤害 `×1.18`、窗口闭合震荡反击 `8% -> 6%`（离线闭合不生效）、闭窗期仍为 `0.001x`、35s/20s/重开次数限制不变。
- `DD-07`：验证 `insc_exp_abyss_miner` 持久化计数器 `0..4`、在线 3 次 + 离线 2 次无缝进位 +1、5 次短离线 vs 1 次长离线一致、非 V12 采集不受影响、绝不产出 L2 样本与道痕、`cloneVolume12State`/`reconcileV12AuthorityProgress`/6 槽存档/WDCS1/Mod 开关全链路保值无副作用、72 条道痕总额保持 150。

### 4.3 `D-B-F-01` 与 `D-C-05` 相邻批次过渡断言说明
- `D-B`（`stage_xii_batch4_d_b.test.ts:713`）与 `D-C`（`stage_xii_batch4_d_c.test.ts:657`）原各自包含 1 条“D-D 尚未接入前 `evaluateV12CombatMechFactor` 保持相等”的阶段隔离校验。
- 在 D-D 正式激活 `insc_cmb_jidao_pierce`（`+0.08 offenseMult`）与 `eq_v12_t3_celestial_origin_pendant`（`-0.04 defenseTakenMult`）后，已将上述 2 行断言更新为检验精确的 D-D 差值（`+0.08` / `-0.04`），而原测试中的静态面板、`M_sys`、`M_gear`、`M_panel`、探索计时器、72 条道痕与受保护旧戒校验全部原样保留并通过。

### 4.4 全量 `npm test` 与父提交 `5ab5c382` 失败集合逐项比对
- **父基线（D-C @ `5ab5c382cad24810efc106e600db8d24c6637b14`）**：`405` tests / `378` pass / `27` fail / `0` cancelled / `0` skipped
- **本次（D-D @ `test/xii-batch4-d-d`）**：`405` tests / `378` pass / `27` fail / `0` cancelled / `0` skipped
- **新增失败（Added）**：`0`
- **消失失败（Removed）**：`0`
- **失败集合完全一致（`Exact set match: true`）**：27 项全部为父基线既有的 Stage 18.1–18.3 / V2.1 / B32–B35 / R4-GATE-06 历史余额与跨卷数值审计失败，无任何 D-D 引入的回归失败。

---

## 五、边界与后续事项确认
- 本批次未修改 `main`，未合并 `main`，未创建 PR。
- 本批次严格止步于 D-D 运行时机制接入，**未启动 D-E UI 开发**，等待独立验收。
