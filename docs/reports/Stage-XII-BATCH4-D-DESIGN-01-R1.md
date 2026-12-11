# Stage XII-BATCH4-D-DESIGN-01-R1｜第十二卷关键装备体系与道痕印刻共鸣冻结设计基线（修订版）

> **任务性质**：只读设计报告修订（不修改任何源码、配置、测试、存档、历史报告或原始 `Stage-XII-BATCH4-D-DESIGN-01.md`）  
> **实施基线分支**：`test/xii-batch4-c-fix-02`（远程及本地 HEAD：`497828a4e8fc4316bfd466983c5c64d084e1b6d7`）  
> **前置代码提交**：`d7ca793ca28d4c45113c914414631ed94942a00f`（Batch4-C-FIX-02）  
> **`main` 基线**：`c795116671eca35e4986c8c38813f89dac7d8079`（完全未修改、未合并）  
> **基线分类约定**：本文全部条目严格区分 **`[已冻结决策]`**（含原 `D-B4-03`/`D-B4-04` 及本轮 `D-R1-01`–`D-R1-07`）、**`[当前源码事实]`**、**`[待实操实现细化]`** 与 **`[未解决/待定风险]`**。

---

## 1. DESIGN-01 与 DESIGN-01-R1 修订前后对照总表

| 章节 / 维度 | `DESIGN-01` 原稿内容与偏差 | `DESIGN-01-R1` 冻结修订基准 |
|---|---|---|
| **装备强化 (`D-R1-01`)** | 将“是否开放轻精炼或仅靠词缀”列为待决策项 ① | **`[已冻结决策]`**：绝不新增强化/精炼系统，绝不开放 `enhanceLevel` 玩家入口；保留现有 `enhMaturity`（默认 `0` 阶 `0.35`）与 `M_gear <= 12.5`，绝不人为调高权重去贴 `12.5` 上限 |
| **道痕与溢出 (`D-R1-02`)** | 将“是否在 Batch4-D 新增 8–12 点来源”列为待决策项 ②，未给出数学公式与原子性规则 | **`[已冻结决策]`**：72 条来源总和 150 原样保留，**不新增额外来源**；明确 `overflow = max(0, before + sourceAmount - 150)`；`daoTraceOverflowSourcesRecorded` 记录来源与实际溢出数量并保原子性；余痕精魄不作五件装备必需材料；`D-A` 用测试受控来源验证溢出逻辑 |
| **印刻槽位 (`D-R1-03`)** | 3 槽 9 枚仍带“3 槽 vs 4 槽待决策 ③” | **`[已冻结决策]`**：固定 3 槽（`slot_explore` / `slot_corruption` / `slot_combat`），每槽 3 枚共 9 枚，每槽限 1 枚，至多激活 3 枚 |
| **装备总数与披风 (`D-R1-05`)** | 第 4 节表误列拟新增 T3 披风（与第 7 节“新增 5 件”产生数量及 Tier 口径冲突），第 8 节误按 `3 T3 + 2 T2` 混推 | **`[已冻结决策]`**：**严格限定五件（3 T2 + 2 T3）**：`crown`(T2), `ring`(T2), `belt`(T2), `gauntlets`(T3), `pendant`(T3)。**不新增第六件 T3 披风**，保留现有 `eq_v12_t2_fiends_guard_cloak`（现 4 槽 + 新增 5 槽 = 共 12 件 V12 装备、覆盖 9 槽） |
| **源初共鸣珏 (`D-R1-07 #6`)** | 原误述“赋予 `M_sys` 外部正交之战斗稳固项”及“允许保留一次撤出后的稳态恢复” | **彻底删除两处危险描述**：战斗稳固项仅归属独立 `η_mech.defenseTakenMult`（受 `[0.80, 1.15]` 硬顶限制）；**移除“撤出后稳态恢复”**，绝不触碰祭坛撤退/冷却/恢复规则 |
| **幽冥归流戒解锁顺序** | 未显式校验 `P6` 标注与 `H04` 归流旗标的先后拓扑 | 经核对源码 `volume12WorldData.ts` 确认：`node_v12_h04_netherworld_core_conduit` 与 `q_v12_h04_core_return` 均为 **`P6`** 阶段前置（早于 `P7`）；因此该戒锁定 `P6` + `flag_v12_netherworld_returned_to_core`（且 `coreReturnVerified === true`）**无任何循环依赖**，绝不依赖 `P7` |
| **抗蚀环境乘区 (`D-R1-04`)** | 写了乘算但未给出统一计算顺序与在线不代吃药限制；第 6.3 写下限 `0.55` 与第 8.1 写下限 `0.50` 自相矛盾 | 统一修订唯一公式与下限：**先按固定顺序连乘 `base × l1 × insc × belt × ring`，再统一封底 `finalEnvMult = max(0.55, calculatedEnvMult)`**；在线/离线同效；丹药附加效果限在线、离线严禁代吃丹药 |
| **戒指槽安全 (`D-R1-06`)** | 只提到自动进空槽，未解决源码 `resolveEquipmentTargetSlot` 无空槽必覆盖 `ring1` 风险 | **明确禁止**覆盖 `eq_v11_beginningless_ring`、`eq_mod_bone_seal_ring`、`eq_mod_bone_ruler_ring`；优先空置 `ring2/ring5/ring6`，无安全空槽时强制拒绝自动替换，由玩家显式指定目标 |
| **探索加速 & 采集副产** | 未定探索加速求和封顶，亦未解释采集 `20%` 在线/离线一致性实现差异 | 探索加速规定相加并封顶 **`+25%` (`min(1.25, 1 + sum)`)**；采集 `20%` 给出确定性周期/期望一致方案（解决 `offlineSystem` 短时 `Math.floor(completions * 0.2) === 0` 与防重放） |
| **`M_gear` 模拟区分 (`D-R1-07`)** | 原将推导称作“实测/推算”混合展示且缺失具体 3T2+2T3 配件列表 | 全面改用 `3 T2 + 2 T3` 清单重算，逐行写明装备 ID、槽位、稀有度、`enhanceLevel`、词缀数，并严格分离 `[生产函数实测]` 与 `[同构公式推算]` |

---

## 2. Git 基线与只读核查 `[当前源码事实]`

1. 远端分支与提交经 `git ls-remote origin` 与本地实时确认：
   - `origin/test/xii-batch4-c-fix-02` = `497828a4e8fc4316bfd466983c5c64d084e1b6d7`（`HEAD`）
   - `origin/test/xii-batch4-c-fix-01` = `acf1299d730745ac0c2e30047b42584d950b5820`
   - `origin/test/xii-batch4-c` = `8bed64a3c7d39eeb1065588a7a121e4cf19090cb`
   - `origin/main` = `c795116671eca35e4986c8c38813f89dac7d8079`
2. 原稿 `docs/reports/Stage-XII-BATCH4-D-DESIGN-01.md` 及所有历史报告、CSV、源码与测试均零修改。

---

## 3. 道痕 150 上限、溢出计算与原子幂等规则

### 3.1 既有规则与源码锚点
- **`[已冻结决策]`（D-R1-02 #1–#3）**：保留 `VOLUME12_DAO_TRACE_REWARD_SOURCES`（72 条，总额 150）原封不动，**不新增额外一次性道痕来源**；`daoTraceInsight` 权威区间 `[0, 150]`，永久只增不减。
- **`[当前源码事实]`**：`volume12System.ts` `recordV12DaoTraceSourceInternal`（L7229–L7233）当前仅写入 `v12.daoTraceInsight = min(150, before + spec.amount)` 并录入 `daoTraceSourcesRecorded`，超出 150 时静默截断（`delta = 0`）。

### 3.2 溢出数学公式与示例 `[已冻结决策]`
- **单向溢出材料 ID**：`mat_v12_dao_trace_residue`（余痕精魄）。
- **准入前提**：仅当来源 `sourceId` 同时通过：**① 注册表白名单校验**、**② `verifyV12TriggerEvidence` 权威证据校验**、**③ 首次发放验证（`!daoTraceSourcesRecorded.includes(sourceId)`）** 后，方可执行以下溢出结算：
  $$\text{gainDao} = \max\big(0,\; \min(150,\; \text{before} + \text{sourceAmount}) - \text{before}\big)$$
  $$\text{overflow} = \max\big(0,\; \text{before} + \text{sourceAmount} - 150\big)$$
  $$\text{residueGranted} = \text{overflow}$$

- **规范计算示例**：

| 场景 | 累计前 `before` | 来源额 `sourceAmount` | `before + sourceAmount` | 实际增加道痕 `gainDao` | 新道痕 `after` | 溢出 `overflow` | 发放余痕精魄 `residueGranted` | `daoTraceOverflowSourcesRecorded` 记账 |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| 常规未满 | `140` | `3` | `143` | `3` | `143` | `0` | `0` | 不写入（无溢出） |
| 跨线截断示例 | `149` | `3` | `152` | `1` | `150` | **`2`** | **`2`** | 记录 `{ sourceId, overflowAmount: 2, settledVia, recordedAt }` |
| 已满截断示例 | `150` | `4` | `154` | `0` | `150` | **`4`** | **`4`** | 记录 `{ sourceId, overflowAmount: 4, settledVia, recordedAt }` |
| 重复同源重放 | `150` | `4` | — | `0` | `150` | `0` | **`0`** | 已被记录，直接幂等拦截并返回 `granted: false` |

### 3.3 幂等账本、原子事务与零逆向闭环 `[已冻结决策]`
1. **持久化数据结构（挂载 `Volume12State`）**：
   ```ts
   export interface Volume12DaoTraceOverflowRecord {
     sourceId: string;
     overflowAmount: number;
     recordedAt: number;
     settledVia: 'online' | 'offline';
   }
   // Volume12State 扩展字段：
   daoTraceOverflowSourcesRecorded?: Volume12DaoTraceOverflowRecord[];
   ```
   *(必须同时记录 `sourceId` 与实际 `overflowAmount`；读档或重写时强制验证 `overflowAmount > 0 && Number.isInteger(overflowAmount)` 且对应 `sourceId` 已在 `daoTraceSourcesRecorded` 中存在真实证据，禁止手改放大。)*
2. **原子性保证（Fail-Closed）**：
   - 在发放逻辑内先验证前置与账本互斥性；**预先验证 `addItemToInventory(state, 'mat_v12_dao_trace_residue', overflow)` 与写入 `state.volume12` 仅在同一纯状态内存事务内按严格异常边界执行**（若 `overflow > 0` 物品入包失败或权限门 `checkGlobalSaveWriteAccess` 未通过，必须回滚或提前中止，**严禁出现 `daoTraceSourcesRecorded` / `daoTraceOverflowSourcesRecorded` 已写入而材料未发放、或材料已发放而未入账的半完成态**）；在持久化层继续复用 `saveSystem.ts` 的 `safeWriteSave` 写前备份与校验读回保护。
3. **重放与逆向封堵**：
   - `cloneVolume12State`、读档归一化、`syncVolume12Progress`、在线重入与离线反复结算**均绝不允许重新触发余痕补发**；
   - **严格禁止**任何材料、丹药、装备或货币反向兑换道痕；
   - **`mat_v12_dao_trace_residue` 绝不作为五件关键装备的必需制造材料**。在未另行批准新增道痕来源前，仅保留在 D-A 用测试专用的受控测试来源（非正式 72 条表）验证溢出公式与原子幂等。

---

## 4. 印刻共鸣体系最终基线（3 槽 × 3 枚 = 9 枚）`[已冻结决策]` + `[待实操实现细化]`

### 4.1 固定槽位与双门槛解锁规范
- **槽位固定为 3 个**（均与道痕绑定**零消耗**只读解锁，同时要求对应权威里程碑）：
  1. **`slot_explore`（行道巡域槽）**：`daoTraceInsight >= 30` **且** `authorityLevel >= P2`（解锁灰雾边境探索后开启，负责探索节奏与采集/区域清杂取舍）。
  2. **`slot_corruption`（澄源抗蚀槽）**：`daoTraceInsight >= 70` **且** `authorityLevel >= P5` **且** `coreProgression.layer1Completed === true`（核心外围 L1 抑蚀闭环后开启，负责高压环境抑蚀 vs 丹药清源 vs 控蚀对抗取舍）。
  3. **`slot_combat`（破源祭道槽）**：`daoTraceInsight >= 103` **且** `authorityLevel >= P7` **且** `coreProgression.layer2Completed && netherworldDarkLine.coreReturnVerified`（完成核心深层互证与古地府归流并步入 P7 后开启，负责十祖战术 vs 高难破防 vs XII-24 破源窗口取舍）。
- **激活上限**：每槽 1 枚，至多同时激活 3 枚不同功能印刻。
- **切换禁止窗**：`combat` 进行中、探索 `activeTimers` 非空、`altarFinalBattle.active === true`、离线结算期（`calculateAndApplyOfflineProgress`）、以及全球只读锁定态（`checkGlobalSaveWriteAccess === false`）**严禁切换**。
- **存档与归一化**：存入 `volume12.resonance`（`equipped: Partial<Record<V12ResonanceSlotId, string | null>>`）；`cloneVolume12State` 校验每个键在 3 槽白名单内、印刻 ID 合法且 `spec.slot === slotId`、且当前状态满足全部解锁门槛，并做跨槽去重；任何不符项一律归一化为 `null`，**绝不写静态面板属性，绝不改动 `M_sys`**。

### 4.2 九枚候选印刻最终定义与技术边界

| 唯一 ID & 名称 | 所属槽 | 双维解锁门槛 | 作用范围 | 精准机制与在线/离线一致规则 |
|---|---|---|---|---|
| `insc_exp_veil_step` **影步溯源印** | `slot_explore` | `dao >= 30`, `P2` | 仅限 V12 计时观摩节点 (`xii_*`) | 与头冠共享同一**总加速乘区加法上限 `<= +25%`**（本印占 `+15%`，按 `effectiveDt = dt * speedMult` 在 `tickExplorationTimers` 推进）；在线与离线同算，完全保留 `FIX-01` 完成前 Boss/击杀/权能全校验，不改旧卷耗时 |
| `insc_exp_abyss_miner` **玄渊析矿印** | `slot_explore` | `dao >= 45`, `P4`, `node_v12_m14_isolation_sampling` | 仅限 `gather_v12_*` 行动 | **解决 `engine.ts` RNG 与 `offlineSystem` `Math.floor(completions * chance)` 的短时不一致**：建议**复用与 `rareDrop` 同轨的“周期/余数确定性机制”**（如在 `Volume12State` 维护单调 `v12GatherResonanceCounter` 或直接使用“期望 20% = 每满 5 次有效 `gather_v12_*` 额外产出 +1 份”或“独立余数累加器”，**只产本图普通 `outputItemId` 或 `mat_v12_primordial_l1_fragment`**，严禁产出 L2 样本与道痕）；因遵循时间单调窗口且进度与实际 `completions` 强绑定，**重放同一离线窗口（`durationSec=0`）无法再抽取** |
| `insc_exp_nether_compass` **幽冥定盘印** | `slot_explore` | `dao >= 60`, `P5`, `flag_v12_netherworld_chain_complete` | `xii_h01`–`h04`, `xii_m18`–`m21` 非首领怪 | 对非 Boss 敌人（普通/精英）在 `evaluateV12CombatMechFactor` 增加 `offenseMult +0.10`（受 `[0.55, 1.20]` 硬封顶保护）；在线与离线同走 `η_mech`，不影响首领与十祖 |
| `insc_cor_amber_seal` **镇渊滤雾印** | `slot_corruption` | `dao >= 70`, `P5`, L1 完成 | `xii_m18`–`m24`, `xii_h04` | 作用于 `settleV12CorruptionExposure` `inscEnvFactor = 0.82`；按统一乘算顺序后再统一封底 **`finalEnvMult = max(0.55, calculatedEnvMult)`**；**不加 `resist` 数值，保持 `0.85` 抗蚀硬上限不变**；在线与离线完全同公式 |
| `insc_cor_elixir_echo` **清源回甘印** | `slot_corruption` | `dao >= 82`, `P5`, 曾炼制清源丹 | 仅限在线主动使用净蚀丹 | 在线服用 `pill_v12_clear_origin_elixir` / `pill_v12_pure_lotus_dew` 时额外清降 `8` 点侵蚀（在合法扣除库存丹药之后一次性触发）；**明确规定离线绝不自动代用丹药，也不生效此效果** |
| `insc_cor_adversity_ward` **厄境淬体印** | `slot_corruption` | `dao >= 90`, `P6`, L1 完成 | V12 危险区 `v12Corruption ∈ [35, 75]` | 危险侵蚀带内在 `evaluateV12CombatMechFactor` 给予 `defenseTakenMult -0.06`（硬限制 `>= 0.80`）；在线/离线同效；到达 `100` 依然触发既有在线坏结局 |
| `insc_cmb_ancestor_counter` **镇祖定岳印** | `slot_combat` | `dao >= 103`, `P7`, `coreReturnVerified` | 十祖寂灭殿 (`v12_boss_ancestor_01..10`) | 对战十祖时在 `η_mech` / 阶段减伤核算上削减十祖阶段护盾减伤/回血效能 `15%`（`defenseTaken`/`offenseMult` 仍严格封顶在 `[0.55, 1.20]`）；**绝不改变 `v12BossCategory: 'v12_ancestor'`、绝不改四阶段血线、绝不改变 `v12AncestorVictoryEvents` 胜利凭证逻辑** |
| `insc_cmb_window_anchor` **刹那锚源印** | `slot_combat` | `dao >= 120`, `P8` | **仅限 `XII-24 原初终极祭坛`**（仅在线） | `sourceBreakWindowSec > 0` 期间骨灰节点受击伤害 `×1.18`，窗口闭合时震荡反击伤害由 `8%` 降为 `6%`（减免 25%）；**绝不延长 35s/20s 秒数、绝不缩短重开冷却、绝不增加重开次数、绝不自动完成最后一击** |
| `insc_cmb_jidao_pierce` **断脉裂穹印** | `slot_combat` | `dao >= 103`, `P7`, `flag_v12_core_l3_severed_vein_mapped` | 高难首领（非 XII-24 节点） | 面对带阶段减伤/高防首领时，在 `η_mech` 内提供 `offenseMult +0.08`（受 `<= 1.20` 硬封顶保护）；**不写静态 `armorPen`，不触发道树面板转化**；在线与离线同算 |

---

## 5. 五件 V12 关键装备最终清单与 19 槽定位 `[已冻结决策]`

### 5.1 严格五件装备清单（3 T2 + 2 T3，**不新增第六件披风**）

| 装备 ID & 名称 | Tier | 槽位 | 合法解锁与配方门槛 | 机制归属与严格边界 |
|---|---|---|---|---|
| `eq_v12_t2_abyss_gaze_crown` **V12-T2·深渊洞微冠** | **T2** | `helmet` | `reqRealm: 29`；炼器 Lv.97（`mat_v12_core_black_gold` + `mat_v12_grey_fog_wood`），`requiredV12Authority: 'P5'` | **探索型 + 共鸣协同**：标准 T2 头冠基础防御/HP；穿戴且 `slot_explore` 激活时贡献探索计时加速 `+8%`（与 `insc_exp_veil_step` 相加硬封顶 **`<= +25%`**）；不加道痕/研究 |
| `eq_v12_t2_nether_account_ring` **V12-T2·幽冥归流戒** | **T2** | `ring`（安全填入 `ring2/5/6`） | `reqRealm: 29`；炼器 Lv.97（`mat_v12_soul_sand` + `mat_v12_burial_iron` + `mat_v12_star_vein_gold`），**`requiredV12Authority: 'P6'` + `flag_v12_netherworld_returned_to_core` + `coreReturnVerified === true`** | **古地府/抗蚀/机制型**：在 `xii_h01`–`h04`、`xii_m20`–`m21` 获得 `ringEnvFactor = 0.92`（参与统一 `>= 0.55` 封底）及 `η_mech.defenseTakenMult -0.05`（封顶 `>= 0.80`）。**P6 前置顺序已核实无循环** |
| `eq_v12_t2_samsara_purify_belt` **V12-T2·净世束心带** | **T2** | `belt` | `reqRealm: 29`；炼器 Lv.96（`mat_v12_grey_fog_wood` + `herb_v12_soul_calming_grass`），`requiredV12Authority: 'P4'` | **抗蚀型**：全局 `xii_` 危险图触发 `beltEnvFactor = 0.90`（在线与离线统一先乘后封底 `>= 0.55`）；在线使用净蚀丹药额外稳定加回 `5%` 气血（离线不代吃药） |
| `eq_v12_t3_primal_shatter_gauntlets` **V12-T3·震源裂岳腕** | **T3** | `gloves` | `reqRealm: 29`；炼器 Lv.99（`mat_v12_core_black_gold` + `mat_v12_fiend_bone_shard`），`requiredV12Authority: 'P7'` | **战斗型 + 共鸣协同**：标准 T3 护腕基础属性（副攻严控 `<= 25%` 同阶武器）；穿戴且 `slot_combat` 激活时，于 `evaluateV12CombatMechFactor` 对多阶段首领护盾态提供 `offenseMult +0.06`（硬顶 `<= 1.20`） |
| `eq_v12_t3_celestial_origin_pendant` **V12-T3·源初共鸣珏** | **T3** | `necklace` | `reqRealm: 29`；炼器 Lv.99（`mat_v12_core_black_gold` + `mat_v12_star_vein_gold`），`requiredV12Authority: 'P8'` | **共鸣型（修正后）**：标准 T3 项链基础属性；当且仅当 **3 个共鸣槽全解锁且已装配 >= 2 枚合法印刻** 时，仅在 `evaluateV12CombatMechFactor` 提供 **`η_mech.defenseTakenMult -0.04`（硬顶 `>= 0.80`，绝不写入 `M_sys` 或静态面板）**。**完全取消原草稿的“撤出后稳态恢复”及 `M_sys` 外挂表述** |

- **19 槽位总分布结果**：
  - 既有 7 件 V12 装备占用 **4 槽**：`weapon` (T1/T2/T3)、`top` (T1/T3)、`cloak` (`eq_v12_t2_fiends_guard_cloak` T2，保留不增)、`shoes` (T3)；
  - Batch4-D 新增 5 件覆盖 **5 槽**：`helmet`(T2)、`belt`(T2)、`ring`(T2，入空余戒槽)、`gloves`(T3)、`necklace`(T3)；
  - 其余 **10 槽**（`shoulder`, `bottom`, `earring`, `eyewear`, `medal`, `ring1`, `ring3`, `ring4`, `ring5`, `ring6`）完全保留给 `eq_v11_beginningless_ring`、`eq_mod_bone_seal_ring`、`eq_mod_bone_ruler_ring`、`eq_jidao_origin_armor` 与 `eq_asc_t7..t9_*`。
- **余痕零阻塞原则**：五件装备基础制造**完全不依赖** `mat_v12_dao_trace_residue`。

### 5.2 戒指槽安全替换规则 `[已冻结决策]`
`[当前源码事实]`：现行 `resolveEquipmentTargetSlot`（`inventorySystem.ts` L347–L361）在所有已解锁戒孔（`ring1..ring6`）满员时，无条件执行 `return empty ?? 'ring1'`，一旦覆盖即可强行顶掉 `ring1` 上的 `eq_v11_beginningless_ring`。  
**Batch4-D 强制安全改造规则**：
1. **自动穿戴优先空置副戒槽**：按 **`['ring2', 'ring5', 'ring6', 'ring1', 'ring3', 'ring4']`** 搜索未装备的已解锁戒孔（优先填 `ring2/ring5/ring6`）。
2. **保护名单硬拦截**：若无任何空置已解锁戒孔，且目标待替换槽位上穿戴着受保护历史关键饰品 **`eq_v11_beginningless_ring`、`eq_mod_bone_seal_ring` 或 `eq_mod_bone_ruler_ring`** 时：
   - `equipInventoryItem` **必须拒绝静默自动覆盖**（返回 `{ ok: false, reason: '...' }`），并在 UI 提示玩家手动卸下某槽或调用带显式 `targetSlot` 确认的参数执行替换！
3. **保留旧装备属性与价值**：绝不削弱或变更上述三枚旧饰品及 Ascension 装备的任何原生数值或 `v11FixedDelta` 地位。

---

## 6. 统一抗蚀、探索加速与战斗安全规则细化

### 6.1 抗蚀环境乘区公式与在线/离线一致规则 `[已冻结决策]`
1. 保持 `V12_CORRUPTION_RESIST_CAP = 0.85` 绝对不变；新增装备和印刻 **0%** 增加 `passiveResistance` 或 `activeResistance`。
2. 在 `settleV12CorruptionExposure`（`volume12System.ts:5670`）按以下唯一固定顺序先连乘再统一封底：
   $$\text{baseEnvMult} = \text{map.v12CorruptionEnvMult} \ ??\ 1.0$$
   $$\text{l1Factor} = \text{verifiedL1Suppression}\ ?\ 0.75 : 1.0 \quad (\text{仅限 } \text{xii\_m18}, \text{xii\_m19})$$
   $$\text{inscEnvFactor} = (\text{slot\_corruption} === \text{'insc\_cor\_amber\_seal'} \land \text{mapId} \in \{\text{xii\_m18}..\text{m24}, \text{xii\_h04}\})\ ?\ 0.82 : 1.0$$
   $$\text{beltEnvFactor} = \text{equipped('eq\_v12\_t2\_samsara\_purify\_belt')}\ ?\ 0.90 : 1.0$$
   $$\text{ringEnvFactor} = (\text{anyRingEquipped('eq\_v12\_t2\_nether\_account\_ring')} \land \text{mapId} \in \{\text{xii\_h01}..\text{h04}, \text{xii\_m20}, \text{xii\_m21}\})\ ?\ 0.92 : 1.0$$
   $$\text{calculatedEnvMult} = \text{baseEnvMult} \times \text{l1Factor} \times \text{inscEnvFactor} \times \text{beltEnvFactor} \times \text{ringEnvFactor}$$
   $$\text{finalEnvMult} = \max\big(0.55,\; \text{Number}(\text{calculatedEnvMult.toFixed(4)})\big)$$
3. 在线与离线均调用同一 `settleV12CorruptionExposure` 并执行以上公式；**在线主动丹药（`insc_cor_elixir_echo` 额外 `-8` 与腰带额外回血 `+5%`）明确仅在在线手动/常规饮药路径有效，离线绝不自动代吃丹药**，离线 cap `60` 与在线 `100` 坏结局死线均保持不变。

### 6.2 探索计时加速叠加与防跳过边界 `[待实操实现细化]`
- 有效探索加速倍率（仅针对 `node.mapId.startsWith('xii_')`）：
  $$\text{exploreSpeedMult} = \min\Big(1.25,\; 1 + (\text{hasExploreVeilStep} ? 0.15 : 0) + (\text{hasAbyssGazeCrownWithExploreSlot} ? 0.08 : 0)\Big)$$
  - `tickExplorationTimers` 统一以 `effectiveDt = dt * exploreSpeedMult` 推进 `entry.elapsedSec`，**在线 `advanceGame` 与离线 `calculateAndApplyOfflineProgress` 完全共享该函数，因此在线/离线耗时缩减一致**；
  - `exploreSpeedMult` 的叠加硬封顶为 **`1.25`（上限 `+25%`）**；
  - 每次 `tickExplorationTimers` 仍必须在推进与完成前通过 `checkV12OperationAuthority` 及 `isNodePrereqMet(state, node, { ignoreItems: true, ignoreOnMap: true })`（`FIX-01` 语义），绝不因加速绕过任何前置。

---

## 7. 修正后的 `M_gear` 与全模型数值校验矩阵

### 7.1 固定约束与乘区归属 `[已冻结决策]`
- `M_panel = min(6075.0, M_realm × M_gear × M_sys)`，`M_realm <= 300`，`M_gear <= 12.5`，`M_sys <= 1.62`；
- `enhanceLevel` 锁定为现有机制（正常游戏掉落与打造全为 `0`，无强化入口）；
- 新增 5 件机制装备中：`eq_v12_t2_nether_account_ring` / `gauntlets` / `pendant` 的机制加成全部归属 `evaluateV12CombatMechFactor` 的 **`η_mech`**，受 **`offenseMult ∈ [0.55, 1.20]` & `defenseTakenMult ∈ [0.80, 1.15]`** 硬封顶，绝不进入静态面板与 `M_sys`。

### 7.2 精确数值验证表（严格区分实测 vs 同构公式推算）

*(所有情境均采用 `rarity = 'primordial'`、合法 `affixCount = 0` 或 `4`，所有新旧装 `enhanceLevel = 0` 对应真实玩家状态；第 5、10 行为仅用于验证极限硬顶安全的理论压力情境)*

| 情景名称 | 装备 ID、槽位与 Tier 构成 | `(enhanceLevel, affixCount)` | `contributingSlots` | `balancedRoleBonus` | 结果 `raw -> M_gear` | 来源性质声明 |
|---|---|---|---:|---:|---:|---|
| 1. R28/R29 纯旧装 | `weapon`: `eq_jidao_ash_spear`(T0), `top`: `eq_xiandi_eternal_robe`(T0), `shoulder`: `eq_jidao_origin_armor`(T0), `necklace`: `eq_beyond_origin_talisman`(T0), `cloak`: `eq_beyond_origin_warcloak`(T0), `shoes`: `eq_beyond_origin_greaves`(T0), `ring1`: `eq_v11_beginningless_ring`(T0), `ring3`: `eq_mod_bone_seal_ring`(T0), `ring4`: `eq_mod_bone_ruler_ring`(T0) | `(0, 0)` | 9 | 1.50 | **`3.0119`** -> **`3.0119x`** | **`[生产函数实测]`** (`evaluateV12GearMultiplier`) |
| 2. 现 4 件 V12（裸配） | `weapon`: `eq_v12_t3_jidao_origin_sword`(T3), `top`: `eq_v12_t3_ancestor_crown_armor`(T3), `cloak`: `eq_v12_t2_fiends_guard_cloak`(T2), `shoes`: `eq_v12_t3_void_step_greaves`(T3) | `(0, 0)` | 4 | 1.50 | **`4.7977`** -> **`4.7977x`** | **`[生产函数实测]`** |
| 3. 现 4 V12 + 5 旧装 | 情境 2 + `shoulder`(T0), `necklace`(T0), `ring1`(T0), `ring3`(T0), `ring4`(T0) | `(0, 0)` | 9 | 1.50 | **`5.0821`** -> **`5.0821x`** | **`[生产函数实测]`** |
| 4. 现 4 V12 + 5 旧装（4词缀） | 同情境 3 | `(0, 4)` | 9 | 1.50 | **`6.4725`** -> **`6.4725x`** | **`[生产函数实测]`** |
| 5. 现 4 V12 + 5 旧装（理论极限） | 同情境 3 | `(15, 4)` | 9 | 1.50 | 触顶 -> **`12.5000x`** | **`[生产函数实测]`** |
| 6. **D-R1 全套 9 V12 (5T3+4T2) + 4 关键旧装（无词缀）** | 现4件 (`weapon` T3, `top` T3, `cloak` T2, `shoes` T3) + **新5件 (`helmet` T2, `belt` T2, `ring2` T2, `gloves` T3, `necklace` T3)** + `shoulder`/`ring1`/`ring3`/`ring4` (均为 T0@R28/29) | `(0, 0)` | 13 | 1.50 | **`7.4595`** -> **`7.4595x`** | **`[同构公式推算]`** *(因新5件未写进 `ITEMS`)* |
| 7. **D-R1 全套 9 V12 (5T3+4T2) + 4 关键旧装（4词缀）** | 同情境 6 | `(0, 4)` | 13 | 1.50 | **`10.1300`** -> **`10.1300x`** | **`[同构公式推算]`** |
| 8. **D-R1 全 19 槽满配 (9 V12 + 10 旧装，无词缀)** | 情境 6 + `bottom`/`earring`/`eyewear`/`medal`/`ring5`/`ring6` (`eq_asc_t8/t9_*` T0@R29) | `(0, 0)` | 19 | 1.50 | **`7.8007`** -> **`7.8007x`** | **`[同构公式推算]`** |
| 9. **D-R1 全 19 槽满配 (9 V12 + 10 旧装，4词缀)** | 同情境 8 | `(0, 4)` | 19 | 1.50 | **`10.6550`** -> **`10.6550x`** | **`[同构公式推算]`** |
| 10. **极限越界测试（理论满强满词缀）** | 同情境 8 | `(15, 4)` | 19 | 1.50 | Raw `25.8000` -> **`12.5000x`** | **`[同构公式推算]`**（由 `min(12.5, raw)` 截断） |

> 结论：在 `enhanceLevel` 固定为 `0` 且绝不修改公式权重的前提下，新增 **3 T2 + 2 T3 五件关键装备** 恰好把玩家从 `5.08x ~ 6.47x` 自然平滑地推升至 **`7.80x ~ 10.66x`**，既填补了无强化入口下的中后期数值平滑度，又未提前透支或触破 `M_gear <= 12.5` 与 `M_panel <= 6075x` 硬天花板。

---

## 8. `D-A` 至 `D-E` 实施批次与严格依赖关系 `[待实操实现细化]`

1. **`D-A`｜道痕 150 上限锁定、溢出数学模型与原子幂等台账**
   - 依赖：`test/xii-batch4-c-fix-02` 基线（无其他前置）。
   - 边界：保持现有 72 条总额 150 不变；新增 `mat_v12_dao_trace_residue` 与 `daoTraceOverflowSourcesRecorded`；新增原子防重发入库与归一化逻辑；仅用测试专用受控来源检验 `before=149, amount=3 -> dao+1, residue+2`。
2. **`D-B`｜印刻共鸣 3 槽位数据结构、双门槛解锁与禁切锁**
   - 依赖：`D-A`（只读依赖 `daoTraceInsight` 状态）。
   - 边界：实现 `Volume12ResonanceState`、3 槽 × 3 印刻静态注册表、切换硬拦截（战斗/计时/祭坛/离线/只读锁定）、Mod 关闭封装与 `cloneVolume12State` 非法 ID 清洗置 `null`。
3. **`D-C`｜严格五件关键装备（3 T2 + 2 T3）、打造配方与戒指槽安全保护**
   - 依赖：`D-A` / `Batch4-C`（`flag_v12_netherworld_returned_to_core` 与 P4–P8 权威门禁）；不依赖余痕作为必需耗材。
   - 边界：新增 5 件 `eq_v12_*` 与 `VOLUME12_RECIPES`；升级 `resolveEquipmentTargetSlot` 实现 `ring2/5/6` 优先与 R28/V11 保护戒防静默覆盖。
4. **`D-D`｜探索加速、统一环境乘区、`η_mech` 与采集确定性联动**
   - 依赖：`D-B` + `D-C`。
   - 边界：仅将探索加速（`<= +25%`）、采集余数/周期副产（仅 `gather_v12_*`）、统一 `envMult`（先连乘后 `max(0.55, ...)`）与 `η_mech`（`[0.55, 1.20]` / `[0.80, 1.15]`）与在线限定丹药/XII-24 节点微幅机制接入运行时。
5. **`D-E`｜UI 装配展示、WDCS1 与 6 槽兼容、在线/离线全面回归**
   - 依赖：`D-A`–`D-D` 全部完成。
   - 边界：在 `Volume12View.tsx`、`EquipmentInventoryView.tsx`、`SkillsCraftingView.tsx` 暴露共鸣切换、戒孔提示与配方；全量通过 `D-01`..`D-10` 与 `npm test` 零新增失败。

---

## 9. 尚未解决的工程待确认点与验收前置条件 `[未解决/待定风险]`

为杜绝将未证实假定写成定论，明确记录以下 3 项需在具体编码批次落实时由测试验证消解的技术细节（不修改冻结规则）：

1. **采集副产 `insc_exp_abyss_miner` 的离线/在线精确离散化契约（`D-D` 实操敲定）**：
   - 现状：`engine.ts:527` 为单次 `rng() < p`，而 `offlineSystem.ts:312` 为 `Math.floor(completions * p)`。若直接使用 `20%` 概率，`completions < 5` 离线产出为 `0` 且多段连续小窗口离线（每次 3 次）累计将持续 `Math.floor` 为 `0` 造成收益折损；如果采用“随 `Volume12State` 持久化的 `v12GatherResonanceProgress`（或每累计满 5 次有效 `gather_v12_*` 必得 `+1`）”，则在线、短离线与长离线三者期望收益 100% 严格一致，但需新增 1 个非负数整型计数器并在 `D-D` 验证不越界。
2. **多戒槽玩家主动指定替换目标的 UI/API 参数（`D-C` 实操敲定）**：
   - `equipInventoryItem(state, uid)` 目前仅接收 2 个参数。实现 `D-R1-06` 第 5 条（“无安全空槽时要求玩家明确选择替换目标”）时，需向 `equipInventoryItem(state, uid, options?: { targetSlot?: EquipmentSlot; allowProtectedOverride?: boolean })` 增加可选第 3 参数并在 UI 弹窗选择具体 `ring1..ring6`。
3. **现存测试覆盖校验边界**：
   - 当前为只读设计阶段，上述新增 5 件装备与 9 枚印刻的代码尚未存在于 `src/`，因此报告第 7.2 节中第 6–10 行的 `M_gear` 值为按当前 `v12ScalingSystem.ts` 同构权重方程数学推导结果，尚未经历真实生产函数直接集成运行，必须待 `D-C`/`D-E` 落地后由自动化测试 `D-04` 实测确认 PASS。
