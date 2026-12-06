# Stage XII-REALM-AUDIT-01｜第十二卷境界与终局系统只读工程可行性审计报告

- **审计对象**：`deppinthesky128/wdcs-guaji`
- **基线分支 / SHA**：`test/volume-12-map-01` @ `bcf29c5152a48e55c65ed706829ab374c00f014b`（领先 `origin/main` `c795116671eca35e4986c8c38813f89dac7d8079` 1 个提交）
- **审计性质**：源码静态核查与工程可行性审计（未篡改历史源码、未修改冻结策划规则、未以静态分析冒充实机运行测试）

---

## 一、审计结论总览（Executive Verdict）

### 总结论：**`CONDITIONAL PASS`（有条件通过）**

现有《武道长生录 / wdcs-guaji》代码库已于 Stage XII-MAP-01（提交 `bcf29c5152a48e55c65ed706829ab374c00f014b`）搭好第十二卷 28 张地图、基础类型 [`src/game/types.ts`](../../src/game/types.ts)、独立占位系统 [`src/game/systems/volume12System.ts`](../../src/game/systems/volume12System.ts) 及 Mod 热启停隔离桶（`ModPackSaveBucket` + `Schema 9` + `WDCS1`）。**不存在阻断实施的 P0 架构性死结**：`REALMS.length === 30`、R29 内部折叠扩展、`Schema 9` 向后兼容增量字段以及 V11/V12 与原终局 Boss 的隔离均可在不破坏 R00–R28 基线的前提下落地。

但要正式启动第十二卷境界、数值乘法链、P0–P10 权限机、在线/离线侵蚀对齐与终局「永久破源」实施，当前源码仍存在 **3 项 P1 核心缺口**与 **4 项 P2 边界/耦合风险**，必须在进入实施（Stage XII-REALM-IMPLEMENT-01）前完成既定设计收敛与工程改造：

| 审计域 | 结论 | 核心发现摘要 |
| --- | --- | --- |
| AUDIT-01 仓库基线与工作区安全 | **PASS** | 基于 Stage XII-MAP-01 提交 `bcf29c5`（领先 `origin/main` `c795116` 1 个提交），`src/` 零未提交改动；`docs/reports/` 历史残留未触碰。 |
| AUDIT-02 R29 内部阶段与 30 境上限 | **CONDITIONAL PASS (P1)** | `REALMS.length === 30` 无越界；但 [`VOLUME12_R29_INTERNAL_TIERS`](../../src/game/data/volume12WorldData.ts#L111-L123) 仅为占位倍率且未细分「祭道初成/稳固/深耕」，[`attemptRealmBreakthrough`](../../src/game/systems/realmSystem.ts) 与 15+ UI/装备鉴权模块均将 `realmIndex === 29` 视为统一终点。 |
| AUDIT-03 存档 Schema 9 与 WDCS1 兼容性 | **PASS (带约束)** | [`cloneVolume12State`](../../src/game/systems/volume12System.ts#L93) + `ModPackSaveBucket.volume12` 支持无损注入新可选字段并维持 `Schema 9`、`WDCS1`（ChaCha20 + HMAC-SHA256）与 6 槽位兼容；需严守字段默认值确定性。 |
| AUDIT-04 V11 快照、$M_{\text{panel}}$ 与不复利保证 | **CONDITIONAL PASS (P1/P2)** | `Step 13b` 已把 `xiExploreStatBonuses` 后置加法隔离；但 `statsSystem.ts` 尚无 $M_{\text{realm}} \times M_{\text{gear}} \times M_{\text{sys}}$ 管线，且 `Step 10i` 的 `v11Bonus` 属于前置百分比乘区，直接叠乘高倍 $M_{\text{realm}}$ 会违反「不复利」边界。 |
| AUDIT-05 V12 在线/离线侵蚀一致性与抗性上限 | **CONDITIONAL PASS (P2)** | `V12_CORRUPTION_OFFLINE_CAP = 60` 已到位；但 [`V12_CORRUPTION_RESIST_CAP`](../../src/game/systems/volume12System.ts#L28) 当前仍为 `0.75`（而非冻结基线的 `0.85`），且在线 `tickGame` 尚未对侵蚀 100 触发实时不可逆坏结局锁死。 |
| AUDIT-06 P0–P10 权限与道痕研究门控 | **CONDITIONAL PASS (P1)** | `daoTraceInsight`（0–150）、`jidaoAuthority`（`P0–P10`）及三条 0–100% 研究进度条目前在 [`Volume12State`](../../src/game/types.ts) 中**完全缺失**（研究仅以布尔值占位）。 |
| AUDIT-07 原终局 JIDAO_TIER 与 V12 十祖隔离 | **CONDITIONAL PASS (P2)** | 怪物 ID（`end_jidao_*` vs `v12_boss_ancestor_*`）与地图 ID 物理隔离；但两者共享 `bossCategory: 'jidao'` 导致击杀计数/骨髓必掉耦合，`铜棺主` 未检验 `copperCoffinLordPrereqUnlocked`。 |
| AUDIT-08/09 XII-24 状态机、11 条件与三结局防绕过 | **CONDITIONAL PASS (P1)** | `resolveVolume12Ending` 仅校验 3 项布尔值即允许破源；`attackAltarSourceNode` 未接入 UI 且摧毁 4 节点会自动终止全部十祖；`offlineSystem.ts` 仅拦截了 `activeAltarFinalLocked`，未阻止离线刷 XII-24 及缺少交互式操作者证明。 |

---

## 二、AUDIT-01｜动态仓库基线与工作区安全审计

### 1. 远端与本地状态核验
- **审计基线分支**：`test/volume-12-map-01`
- **基线提交 SHA**：`bcf29c5152a48e55c65ed706829ab374c00f014b`（包含 Stage XII-MAP-01 28 张地图基础架构与实施报告 [`docs/reports/stage_xii_map_01_implementation_report.md`](../../docs/reports/stage_xii_map_01_implementation_report.md)）
- **远端 `origin/main` SHA**：`c795116671eca35e4986c8c38813f89dac7d8079`
- **分叉关系**：`bcf29c5` 较 `origin/main` **落后 0 提交、领先 1 提交**。
- **源码纯净度**：`src/` 目录下零未提交改动；工作区预存的 `docs/reports/` Stage 18.x / V11 历史报告与 CSV 未作任何改动或纳入提交。

---

## 三、AUDIT-02｜R29 境界架构与 `REALMS.length === 30` 工程可行性审计

### 1. 现网约束核验
1. [`src/game/data/realms.ts`](../../src/game/data/realms.ts) 严格定义了 30 个基础境界（`REALMS.length === 30`，索引 `0..29`），`R29` 对应 `ascend_immortal_emperor`（仙帝境）：
   - `hp: 2800000000000000`（$2.8 \times 10^{15}$）
   - `atk: 260000000000000`（$2.6 \times 10^{14}$）
   - `def: 175000000000000`（$1.75 \times 10^{14}$）
   - `cultivationMult: 50000000000.0`、`extraRingSlots: 6`、`techniqueSlots: 16`
   - [`getRealmByIndex`](../../src/game/data/realms.ts) 将输入钳制在 `[0, REALMS.length - 1]`，有效防止数组越界。
2. 现有 [`VOLUME12_R29_INTERNAL_TIERS`](../../src/game/data/volume12WorldData.ts#L111-L123) 与 [`volume12System.ts`](../../src/game/systems/volume12System.ts) 现状差距：
   - 仅预设了 `tier: 0..10` 共 11 项，且其倍率表为未经冻结校准的占位值（`1.0, 2.2, 4.5, 9.0, 18.0, 36.0, 75.0, 160.0, 360.0, 840.0, 2560.0`）。
   - **关键断层 1**：冻结方案在 `祭道` 层明确包含三段细分状态（**祭道初成** / **祭道稳固** / **祭道深耕**，$M_{\text{realm}}$ 分别为 `190.00 / 245.00 / 300.00`，$M_{\text{panel}}$ 分别为 `2797.8x / 4258.1x / 6075.0x`），而现有 `Volume12R29InternalTier`（`0..10`）只有单一 `10 = 祭道境`。
   - **关键断层 2**：`getR29InternalTierAdvanceReadiness()` 当前硬编码返回 `{ ready: false, frozen: false }`，`statsSystem.ts` 完全未读取 `r29InternalTier`。
   - **关键断层 3**：`checkBreakthroughRequirements()` 与 `attemptRealmBreakthrough()` 在 `state.realmIndex >= REALMS.length - 1` 时直接返回 `isMaxRealm: true, canBreakthrough: false`，标准修炼突破视图无法触发 R29 内部跃迁。

### 2. R29 阶段跨模块依赖图（ASCII）

```text
                       state.realmIndex === 29 (仙帝基底)
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          ▼                           ▼                           ▼
 [modSystem.isModEnabled]   [volume12.r29InternalTier]   [equipment / map / quest]
  (Mod OFF -> 强退化 R29.0)   (0..10 + jidaoSubStage)     (reqRealmIndex + reqR29Tier)
          │                           │                           │
          ├───────────┬───────────────┼───────────────┬───────────┤
          ▼           ▼               ▼               ▼           ▼
   statsSystem    realmSystem     combatSystem   Volume12View   15+ UI展示模块
   (M_realm计算)  (R29内破境校验) (η_mech压制/破防) (专属破境面板) (getDisplayRealm等)
```

### 3. 全链路 `realmIndex === 29` 硬编码与越界风险矩阵

全仓核验了所有 `getRealmByIndex`、`getDisplayRealm`、`getCurrentRealm`、`realmIndex >= 29`、`REALMS.length - 1` 与 `reqRealmIndex` 调用点，归纳核心风险节点如下：

| R29 内部阶段 / 调用域 | 当前代码路径 | 风险说明 | 改造要求 |
| --- | --- | --- | --- |
| R29.0 仙帝 → R29.1~9 半步祭道 | [`src/game/systems/realmSystem.ts`](../../src/game/systems/realmSystem.ts) | `attemptRealmBreakthrough` 仅做 `realmIndex += 1`，到 29 死锁 | 增加分支 `attemptR29InternalBreakthrough`，保持 `state.realmIndex === 29` 不变 |
| R29 称号展示（侧边栏/总览/头像） | `RightSidebar.tsx`、`OverviewCharacterView.tsx`、`CultivationView.tsx`、`TitleScreen.tsx` | 均直接调用 `getRealmByIndex(state.realmIndex)` 或 `getDisplayRealm(state, state.realmIndex)`，R29.0–R29.10 显示同文「仙帝」 | 扩展 `getDisplayRealm(state, realmIndex)` 或新增 `getEffectiveRealmLabel(state)` 读取 `r29InternalTier` 与祭道细分阶 |
| 装备穿戴与背包过滤 | [`src/components/EquipmentInventoryView.tsx`](../../src/components/EquipmentInventoryView.tsx#L264-L301)、`inventorySystem.ts` | 仅比较 `(def.reqRealmIndex ?? 0) <= state.realmIndex`，无法限制半步祭道/祭道高阶专属装备 | 在 `ItemDefinition` 新增可选 `reqR29InternalTier?: number`，并同步 `equipInventoryItem` 与 UI 提示 |
| 地图解锁与世界地图提示 | `WorldMapView.tsx`、`questSystem.ts` | 仅依赖 `realmIndex >= map.reqRealmIndex`，V12 地图（`reqRealmIndex: 29`）无法靠 `r29InternalTier` 分层展示门槛 | 保持 `reqRealmIndex: 29` 底线不变，并在地图/NPC/Boss 校验链补齐 `minR29InternalTier` |
| 排行榜与诊断视图 | `leaderboardSystem.ts`、`DeveloperDiagnosticsView.tsx` | 以 `realmIndex` 排序或校验上限 | 排行榜权重需追加 `r29InternalTier` 二级排序键，诊断视图保留 `REALMS.length === 30` 断言 |
| 突破奖励与格子扩展 | [`src/game/data/realms.ts`](../../src/game/data/realms.ts)（`extraRingSlots: 6, techniqueSlots: 16`） | R29 阶段提升若错误写入 `state.realmIndex = 30`，会触发 `getRealmByIndex` 钳制回 29 并破坏存档/UI | **严格禁止修改 `state.realmIndex` 上限**；所有 R29 阶段数据仅存于 `state.volume12` |
| Mod OFF / 降级回退 | [`src/game/systems/characterAppearanceSystem.ts`](../../src/game/systems/characterAppearanceSystem.ts)、[`src/game/systems/modSystem.ts`](../../src/game/systems/modSystem.ts) | 金仙（`realmIndex > 22`）以上已冻结 Mod 开关，进入 V12 时不可能合法关闭 Mod | 仍需在 `statsSystem` 与 `getDisplayRealm` 双检 `isModEnabled(state, 'perfect_zhetian')` 做防御性零泄漏 |

---

## 四、AUDIT-03｜存档 Schema 9、6 槽位与 `WDCS1` 加密迁移安全性审计

### 1. 现网持久化链路实测结果
- **Schema 版本**：[`src/game/systems/modSaveMigration.ts`](../../src/game/systems/modSaveMigration.ts) 定义 `CURRENT_MOD_SCHEMA_VERSION = 9`，[`MOD_PACKS.perfect_zhetian.saveSchemaVersion`](../../src/game/systems/modSystem.ts#L47) 为 `9`。
- **加密与槽位**：[`src/game/systems/saveSystem.ts`](../../src/game/systems/saveSystem.ts#L105) 维持 `MAX_SAVE_SLOTS = 6` 与 `SAVE_SLOTS_INDEX_KEY = 'wdcs_save_slots_index_v1'`；导出路径 [`exportEncryptedSave`](../../src/game/systems/saveSystem.ts#L3109-L3127) 先执行 `snapshotModSaveBucket(state, 'perfect_zhetian')`，再输出 ChaCha20 + HMAC-SHA256 签名的 `WDCS1` 令牌。
- **Mod 分桶快照与热切换**：`snapshotModSaveBucket` 与 `toggleModPack` 会深拷贝 `state.volume12` 到 `state.modSaves.perfect_zhetian.volume12`；且 [`MOD_TOGGLE_REALM_LOCK_CONFIG`](../../src/game/systems/modSystem.ts#L268-L320) 在 `realmIndex > 22`（突破金仙）时永久冻结 Mod 启停状态。
- **反篡改与旧档回填**：[`saveSystem.ts`](../../src/game/systems/saveSystem.ts#L3153-L3184) 对篡改密文或不支持的高版本 `WDCS1` 令牌直接拒收返回 `null`。加载期间按序执行 `cloneVolume12State` -> `normalizeModRealmFreezeState` -> `migrateGameStateModSchema` -> `syncVolume12Progress`。

### 2. Schema 9 兼容字段扩展设计（无破坏升级方案）

> **Schema 9 兼容性结论**：只要所有新增 V12 字段均挂在可选对象 `state.volume12` 与 `state.modSaves.perfect_zhetian.volume12` 内，且在 [`cloneVolume12State`](../../src/game/systems/volume12System.ts#L93) 中通过确定性默认值 + 范围钳制完成幂等归一化，**无需把顶层 `CURRENT_MOD_SCHEMA_VERSION` 强行升级到 10**，旧 Schema 9 / WDCS1 存档均可无损平滑导入。

建议在 `Volume12State` 内增补以下向后兼容字段（附旧档默认回填规则）：

```ts
// 建议增量扩展于 Volume12State（Schema 9 内向后兼容）
export type Volume12AuthorityLevel =
  | 'P0' | 'P1' | 'P2' | 'P3' | 'P4' | 'P5'
  | 'P6' | 'P7' | 'P8' | 'P9' | 'P10';

export type Volume12JidaoSubStage = 'none' | 'initial' | 'steady' | 'deep';

export interface Volume12DaoTraceState {
  insight: number;                  // 0..150，旧档默认 0
  sourcesRecorded: string[];        // 去重道痕采集源 ID（防重复刷取）
}

export interface Volume12ResearchProgress {
  consciousnessPct: number;         // 0..100（Plateau Consciousness），旧 boolean=true 时回填为 100
  primordialPct: number;            // 0..100（Primordial Research），默认 0
  revivalPct: number;               // 0..100（Revival Mechanism），旧 boolean=true 时回填为 100
  lockedBeforeJidaoPctFloor?: number; // 破入祭道时保留 >=75% 快照，严禁自动凑满 100%
}

// 挂入 Volume12State：
jidaoSubStage: Volume12JidaoSubStage;         // r29InternalTier < 10 时恒为 'none'
authorityLevel: Volume12AuthorityLevel;       // 旧档按 r29InternalTier + altar 状态推导或默认 'P0'
daoTrace: Volume12DaoTraceState;
researchProgress: Volume12ResearchProgress;
passiveCorruptionResist: number;              // 0.10..0.70（随阶递增，与功法主动抗蚀相加后封顶 0.85）
badEndingLockedReason: string | null;         // 侵蚀100永久锁死记录（用于双端防越狱）
lastSettledSource: 'online' | 'offline' | null;
```

**回填与防篡改规则**：
1. 对已有 Stage XII-MAP-01 存档：若 `primordialResearch.plateauConsciousnessStudied === true`，回填 `consciousnessPct = 100`；若 `revivalMechanismCracked === true`，回填 `revivalPct = 100`；若 `r29InternalTier === 10` 且研究布尔尚为 `false`，回填后若未达 `75%` 不自动补满，保持合法真实状态。
2. 对 `altarFinalBattle` 追加 `tenAncestorsDefeatedInFinal: boolean`、`playerDeliveredFinalShatter: boolean` 与 `sourceBreakActors: ('player' | 'system')[]`，防止旧档读盘后直接跳过新终局校验。

---

## 五、AUDIT-04｜V11 固定快照与第十二卷数值膨胀模型（$M_{\text{panel}}$ / $M_{\text{v11}}$ / $\eta_{\text{mech}}$）

### 1. 现网 `statsSystem.ts` 管线审查结果

核验 [`computeDerivedStats`](../../src/game/systems/statsSystem.ts) 全 1020 行流程：
- **Step 1–5（基础扁平加算区）**：`realm.bonuses` + 装备（`rarityMult * enhMult`）+ 技能 + 功法 + 灵宠 + 基础属性加点。
- **Step 6–13（串联累乘区）**：`sect` -> `style` -> `buffs` -> `upperSyn` -> `nhBonus` -> `erBonus` -> `bwBonus` -> `idBonus` -> `seaBonus` -> `ualBonus` -> **`v11Bonus`（L753–756，来自 [`evaluateAboveHeavensBonuses`](../../src/game/systems/aboveHeavensSystem.ts#L1540-L1710)）** -> `talents` -> `titleBonuses` -> `beyondDaoBonuses` -> `daoTree`。
- **Step 13b（后置固定快照加算区，L921–937）**：在全部乘法链**之后**直接加法叠加 `state.aboveHeavens.xiExploreStatBonuses`（[`randomStatBonusPct`](../../src/game/systems/explorationSystem.ts#L700-L765) 的 1% 快照）与 `state.volume12.v12ExploreStatBonuses`。

### 2. 暴露的关键工程风险：**两处“伪安全”隐患**

1. **隐患 A（`Step 10i` 的 `v11Bonus` 复利风险）**：虽然 `Step 13b` 的 `xiExploreStatBonuses` 不会再参与乘法链，但 V11 自身还存在 `Step 10i` 的 `v11Bonus`（源质淬炼与封印阶百分比增益）。如果第十二卷将 $M_{\text{realm}}(k)$ 直接乘在 `Step 1`（`realm.bonuses`）或最终总面板上，会导致 `v11Bonus` 与 $M_{\text{realm}}(k)$ / $M_{\text{sys}}(k)$ 发生**双层复利爆炸**。
2. **隐患 B（全装备+全局累乘改加法会回归 R00–R28）**：当前 `statsSystem.ts` 的 `Step 6–13` 是全游戏 R00–R29 的串联乘法；若全局改为 $M_{\text{sys}}$ 内部相加，会直接打穿前十卷数值平衡。

### 3. 推荐实施架构（严守 R00–R28 零回归 + V11 不复利 + $M_{\text{panel}}$ 精确映射）

必须在 `statsSystem.ts` 中对 **`realmIndex === 29 && isModEnabled(state, 'perfect_zhetian') && state.volume12`** 开辟**独立的 R29 封顶后数值分流层**（完全不改动 R00–R28 代码路径）：

```ts
// 伪代码：computeDerivedStats 内部 R29.0 ~ R29.10(深耕) 分流模型
// 1. 保持 Step 1..13 算出「仙帝基底（不含 V12）」与独立采集的各子项加成：
//    - anchorR29NoV11: R29 基底面板（剥离 v11Bonus 后的纯前十卷仙帝锚点）
//    - mRealm(k, jidaoSubStage): 冻结阶梯倍率 1.00 -> 300.00
//    - mGear(k):  由 V12 装备阶梯与词缀贡献汇总（独立出装备乘区 1.00 -> 12.50 封顶区间）
//    - mSys(k):   由道痕/权威/研究等 V12 内部系统按「内部相加」汇总（1.00 -> 1.62）
//    - mV11Fixed: V11 总贡献快照 = (Step 10i v11Bonus 对仙帝基底的绝对增量) + Step 13b xiExploreStatBonuses
//                 【关键约束】：mV11Fixed 在 M_realm * M_gear * M_sys 算完之后再单独一次性相加，绝不参与 M_realm/M_gear/M_sys 叠乘！

if (isV12Active && state.realmIndex === 29 && r29Stage > 0) {
  const mPanel = mRealm(stage) * mGear(stage) * mSys(stage); // 例如深耕峰值: 300.00 * 12.50 * 1.62 = 6075.0x
  atk   = Math.round(anchorR29NoV11.atk   * mPanel + mV11AtkDelta   + xiSnap.atk   + v12Snap.atk);
  def   = Math.round(anchorR29NoV11.def   * mPanel + mV11DefDelta   + xiSnap.def   + v12Snap.def);
  maxHp = Math.round(anchorR29NoV11.maxHp * mPanel + mV11MaxHpDelta + xiSnap.maxHp + v12Snap.maxHp);
}
```

### 4. 机制系数 $\eta_{\text{mech}}$ 注入层审查
- **严禁将 $\eta_{\text{mech}}$ 注入 `computeDerivedStats`（人物静态面板）**：一旦注入面板，会导致离线期望算力展示虚高、`randomStatBonusPct` 1% 快照读取失真以及装备边际收益评估（`evaluateEquipmentMarginalScore`）错乱。
- **正确注入点**：统一放入**战斗结算层**（[`combatSystem.ts`](../../src/game/systems/combatSystem.ts) 在线伤害循环与 [`offlineSystem.ts`](../../src/game/systems/offlineSystem.ts#L437) 离散战斗模拟器共享同一纯函数 `computeV12CombatMechFactor(state, monster, stats)`），依据 Boss 的机制阶段（如高原始意识护盾 / 祭道压制 / 始祖复活阻断状态）实时乘算实际命中与受击伤害，保持离线离散模拟与在线一致。

---

## 六、AUDIT-05｜第十二卷侵蚀体系在线/离线一致性与 V11 隔离审计

### 1. 现网代码对比矩阵（V11 vs V12）

| 审计维度 | V11 体系（[`v11CorruptionSystem.ts`](../../src/game/systems/v11CorruptionSystem.ts)） | V12 体系现状（[`volume12System.ts`](../../src/game/systems/volume12System.ts)） | 偏差与修复需求 |
| --- | --- | --- | --- |
| 地图隔离 | 严格通过 `isV11Map` / `isV11HazardMap` 判定 | 通过 `VOLUME12_MAPS` 判定 | **PASS**，二者区域无交集 |
| 抗蚀上限 | 50% 封顶 | `V12_CORRUPTION_RESIST_CAP = 0.75`（L28） | **P2 偏差**：需按冻结方案调整为 **总抗蚀上限 `0.85`**，且拆分为「境界被动抗蚀（10%–70%）」+「功法主动抗蚀」两项求和后钳制 `min(0.85, passive + active)` |
| 离线侵蚀封顶 | 受临界 `>= 80` 截断回 `68` 并撤回 `V11_SAFE_HUB_MAP_ID` | `V12_CORRUPTION_OFFLINE_CAP = 60`（L26） | **PASS（概念已到位）**，离线最高至 60 不触发死亡/坏结局；需验证多日离线也不会跨过 60 |
| 时间戳防双算风险 | `lastTickAt` 推进统一消费 | `v12CorruptionLastSettledAt` 存在但 [`engine.ts`](../../src/game/systems/engine.ts) 直接传 `dt`、[`offlineSystem.ts`](../../src/game/systems/offlineSystem.ts) 直接传 `elapsedSecondsRaw` | **P2 双算边界**：需规定若 `offlineSystem` 已结算区间 `[lastSavedAt, now]` 并更新 `v12CorruptionLastSettledAt = now`，随后的首帧 `tickGame` 不可重复消费该段挂机窗口 |
| 侵蚀 100 不可逆坏结局 | 80 无损撤退，无坏结局 | 仅在手点 `resolveVolume12Ending` 且身处 Ch7 且 `v12Corruption >= 95` 时触发 `corruption_ending` | **P2 漏洞**：若玩家在线挂机导致 `v12Corruption >= 100` 却停留在 Ch4–Ch6 或不主动点结算按钮，不会锁死坏结局；需在在线 `tickGame` 与状态转移钩子补齐 `>= 100` 即刻锁定 `endingReached = 'corruption_ending'` |

### 2. 离线战斗对 V12 进度的耦合缺口（实测发现）
在 [`offlineSystem.ts`](../../src/game/systems/offlineSystem.ts#L931-L933) 离线击杀奖励结算中，源码仅执行了 `if (monster.isV11WeirdEntity) recordV11CombatVictory(state, monster.id, kills);`，**完全遗漏了 `if (monster.isV12PlateauEntity) recordV12CombatVictory(state, monster.id)`**（对比在线 [`combatSystem.ts:1339-1341`](../../src/game/systems/combatSystem.ts#L1339-L1341) 两者均有调用）。这会导致离线讨伐 V12 十祖/十凶/安澜后无法正常记录 V12 战斗胜利进度，必须在实施时补齐并对终局目标施加离线白名单屏蔽。

---

## 七、AUDIT-06｜P0–P10 权威等级与道痕研究门控审计

### 1. 现状与缺失验证
核验 [`volume12System.ts`](../../src/game/systems/volume12System.ts#L50-L91)：
- `daoTraceInsight`（0–150 整数槽）**不存在**。
- `jidaoAuthority`（`P0–P10`）**不存在**。
- 三条原初研究条（高原意识 / 原初本质 / 复活机制 0–100%）**不存在**，目前仅靠 4 个布尔标志占位。

### 2. P0–P10 状态机与防越权模型设计

```text
  P0 (未入V12/初期)
   │ [完成第一至三篇主通道 + R29.1+]
   ▼
  P1..P8 (对应半步祭道一重至八重 + 道痕洞察梯级推进，受限于前序权能与高原区域进度)
   │ [R29.9 + 道痕 >= 前置阈值 + 镇压前序祖渊]
   ▼
  P9 (半步祭道九重终极门槛 / 初入祭道前置；不可靠刷小怪直接越级跳 P10)
   │ [1. r29InternalTier === 10 (祭道境)
   │  2. 破入祭道时保留 >=75% 研究进度的基础上，靠玩家实操完成三条研究全 100%
   │  3. 定位祭坛核心节点 originNodesLocated === true
   │  4. 完成 XII-24 终局前置试炼 / 阻断修复与切断供给]
   ▼
  P10 (终局破源专属授权；仅允许在玩家主动交互态触发一次「永久破源」)
```

### 3. 防越权 / 边界保护必测用例矩阵
1. **研究保留不自动补满校验**：从 `P8/R29.9` 破入 `祭道境` 时，三条研究条保持突破前的数值（最低门槛 `>= 75%`），**严禁出现 `r29InternalTier === 10` 后自动置为 `100%`** 的捷径逻辑。
2. **P9 与 P10 严格分离**：`r29InternalTier === 10`（祭道初成）默认只对应/最高可达 `P9`；若三条研究未全部达到 `100%` 或 `daoTraceInsight` 未达终极门槛，系统函数 `grantAuthorityLevel` 必须拒绝跃升至 `P10`。
3. **重放/重复源封堵**：同一道痕节点或同一已研究节点多次交互不得重复累加 `daoTraceInsight` 至溢出 150。

---

## 八、AUDIT-07｜旧终局系统（`JIDAO_TIER` / 铜棺主）与 V12 隔离度审计

逐项核验 [`endgameBossData.ts`](../../src/game/data/endgameBossData.ts#L80-L165)、[`bossCategorySystem.ts`](../../src/game/systems/bossCategorySystem.ts#L1-L80)、[`volume12WorldData.ts`](../../src/game/data/volume12WorldData.ts#L2772) 与 [`combatSystem.ts`](../../src/game/systems/combatSystem.ts#L104-L152,L1222-L1291)，形成 10 维度实测隔离矩阵：

| # | 隔离维度 | 旧终局 `JIDAO_TIER` / 铜棺主 | V12 十祖 `v12_boss_ancestor_01..10` | 隔离状态 |
| --- | --- | --- | --- | --- |
| 1 | 怪物 ID 空间 | `end_jidao_1..10`、`special_boss_copper_coffin_lord` | `v12_boss_ancestor_01_gaoyang..10_kuihuang` | **已隔离**（无重名） |
| 2 | 地图 ID 空间 | `endgame_jidao_domain`、`endgame_beyond_jidao_domain` | `xii_m01..xii_m24`, `xii_h01..h04` | **已隔离** |
| 3 | Boss 分类统计 (`bossCategory`) | `bossCategory: 'jidao'` | **共享 `bossCategory: 'jidao'`** | **P2 耦合**：击杀 V12 十祖会推进 `state.bossCategoryKills.jidao` |
| 4 | 分类保底/必掉材料 (`BOSS_CATEGORY_TO_MARROW_ID`) | 必掉 `mat_jidao_marrow`（祭道仙髓） | 因共享 `'jidao'` 分类而在 `combatSystem.ts:1285` **同样必掉 `mat_jidao_marrow`** | **P2 耦合**：与 V12 资源隔离意图冲突 |
| 5 | 超脱火种掉落 (`mat_beyond_jidao_spark`) | `BEYOND_JIDAO_TIER` 产出 | **`v12_boss_ancestor_10_kuihuang`（L2772）也配置了掉落 `mat_beyond_jidao_spark`** | **P2 耦合**：需确认策划是否允许十祖掉落旧超脱阶素材 |
| 6 | 十祖复活追踪器 (`ancestorsTracker`) | 无关，不写入 | 独立写入 `state.volume12.ancestorsTracker` | **已隔离** |
| 7 | `defeatedBosses` 数组 | 记录 `end_jidao_*` | 记录 `v12_boss_ancestor_*` | **已隔离**（以 ID 为键） |
| 8 | 离线讨伐归属 | 归属旧终局地图冷却 | `offlineSystem.ts:940` 调用 `recordBossCategoryKill` 混入旧分类计数，且漏掉 `recordV12CombatVictory` | **P2 缺陷** |
| 9 | 铜棺主前置解锁 (`special_boss_copper_coffin_lord`) | `prereqBossIds: [...BEYOND_JIDAO_TIER.ids]` | `volume12.copperCoffinLordPrereqUnlocked` 状态存在但 **`checkBossAvailability`（`combatSystem.ts:104-152`）未校验该字段** | **P2 缺口**：需明确是 OR 还是 AND/V12 通关门控 |
| 10 | 独立成就与剧情 Flag | 旧终局自成一脉 | `v12Achievements` 与 `plotProgress` V12 Flag | **已隔离** |

---

## 九、AUDIT-08 & AUDIT-09｜XII-24 状态机、11 项破源条件与三结局防绕过审计

### 1. XII-24 原初终极祭坛 6 状态流转设计（补齐现网缺口）

当前 `Volume12AltarFinalBattleState` 仅有 `{ active, route, nodesRemaining, ... }` 简单状态，需演进为严格单向约束的 6 状态机：

```text
  [S0: LOCKED_OUTSIDE] ──(P9+ & 定位4源点 & 进XII-24)──▶ [S1: RECON_READY]
         ▲                                                      │
         │ (任意阶段撤离: 无惩罚保留已读研究, 仅清当前战局)         │ (玩家主动开启终局总决战)
         ├──────────────────────────────────────────────────────┤
         ▼                                                      ▼
  [S4: ABORTED_RETREAT] ◀──(主动撤退/战败/侵蚀临界)── [S2: FINAL_COMBAT_ANCESTORS]
         │                                                      │ (十祖终战击溃)
         │                                                      ▼
         │                                            [S3: SOURCE_NODES_SIEGE]
         │                                             (4 源点交互击碎 + 阻断修复/断供)
         │                                                      │
         │                    ┌──(满足全部11项条件 & 玩家点破源)──▶ [S5a: SHATTER_ORIGIN (终局不可逆)]
         └──(重整后再入战)────┼──(未满足破源而选择常规镇压)───────▶ [S5b: SEAL_DARKNESS (可继续周目)]
                              └──(任意时刻 V12 侵蚀 == 100)─────▶ [S5c: CORRUPTION_BAD_END (不可逆)]
```

### 2. 「永久破源（`shatter_origin`）」11 项硬前置条件逐条核验矩阵

核对现网 [`resolveVolume12Ending`](../../src/game/systems/volume12System.ts#L688-L706) 与 [`attackAltarSourceNode`](../../src/game/systems/volume12System.ts#L624-L645)，11 项冻结核验条件现状如下：

| # | 冻结硬前置条件 | 现网校验状态 | 现网隐患/漏洞实证 |
| --- | --- | --- | --- |
| 1 | `r29InternalTier === 10`（已入祭道境） | ❌ **缺失** | 未检查，仙帝境也可直接调用结算 |
| 2 | `authorityLevel === 'P10'`（十阶权威） | ❌ **缺失** | 字段尚不存在 |
| 3 | 高原意识研究 `consciousnessPct === 100` | ⚠️ **仅布尔** | 仅校验 `plateauConsciousnessStudied === true` |
| 4 | 原初本质研究 `primordialPct === 100` | ❌ **缺失** | 未检查研究进度达 100% |
| 5 | 复活机制研究 `revivalPct === 100` | ⚠️ **仅布尔** | 仅校验 `revivalMechanismCracked === true` |
| 6 | 已定位祭坛 4 大核心节点 (`originNodesLocated`) | ❌ **缺失** | `resolveVolume12Ending` 未校验 `altarNodesLocated` |
| 7 | 正处于 XII-24 终局战场 (`inFinalAltarCombat`) | ❌ **缺失** | 未强校验 `altarFinalBattle.active && currentMapId === VOLUME12_ALTAR_FINAL_MAP_ID` |
| 8 | 终局战中已击溃十祖 (`tenAncestorsDefeatedInFinal`) | ❌ **倒置漏洞** | `attackAltarSourceNode`（L638）在节点全破后**反向自动将十祖标为永久终结**，即使从未在终战击败十祖 |
| 9 | 四大本源节点全部击碎 (`nodesRemaining.every(n => !n)`) | ✅ 已校验 | 但 `attackAltarSourceNode` 在 UI/`App.tsx` **全仓零调用者**，仅存在于单测中 |
| 10 | 意识修复已阻断 & 复活补给已切断 | ❌ **缺失** | `consciousnessInterferenceBlocked` / 断供标志未进入 `shatter_origin` 判定门 |
| 11 | **由玩家本人执行最后一击 (`playerDeliveredFinalShatter`)** | ❌ **高危缺失** | 结算函数无 `actor: 'player'` 参数门控；`offlineSystem.ts` 仅拦截 `activeAltarFinalLocked`，未阻止离线或自动挂机脚本触发结局逻辑 |

### 3. 三结局互斥与「非破源可撤离重试」规则审计
- **三结局互斥**：需把 `endingReached` 从弱覆盖改为**终局锁保护**：一旦进入 `'shatter_origin'` 或 `'corruption_ending'`，除明确开新档/读前置档外，`resolveVolume12Ending` 拒绝任何二次覆盖改写；而 `'seal_darkness'`（常规封暗）需由策划确认是否可升级为 `'shatter_origin'`（建议允许先常规封暗保底，再补齐 11 条件重新开启终局破源，并在 `endingHistory` 保留记录）。
- **XII-24 自由退出/撤离保护**：现网 [`Volume12View.tsx`](../../src/components/Volume12View.tsx#L160-L305) 的撤离与重进不会卡死主世界大地图传送（Stage XII-MAP-01 已做物理保障）；需额外确保 `offlineSystem.ts` 对 `mapId === 'xii_m24'` 的所有离线挂机统一拦截（无论 `altarFinalBattle.active` 真假），彻底杜绝离线代打终局或卡死状态。

---

## 十、AUDIT-10｜UI、任务指引、装备与跨卷兼容性审计

1. **R29 专属面板缺失**：当前 [`src/components/Volume12View.tsx`](../../src/components/Volume12View.tsx) 仅有只读进度条与旧 3 按钮（触发/撤退/结算），缺少「半步祭道一重→九重→祭道境」破境操作按钮、三条 0–100% 研究进度条、道痕（0–150）槽位、P0–P10 权威徽章，以及 **4 个本源节点独立攻击交互 UI**。
2. **全仓 15+ 处境界展示同步**：`RightSidebar.tsx`、`OverviewCharacterView.tsx`、`CultivationView.tsx`、`EquipmentInventoryView.tsx`、`WorldMapView.tsx`、`questSystem.ts` 等均读取 `getDisplayRealm(state, state.realmIndex)` 或 `getRealmByIndex(reqRealmIndex)`，必须统一走单一 Helper 以保持状态栏、人物总览、装备要求与任务链文案 100% 同源。
3. **Mod 默认关闭边界**：[`createDefaultEnabledMods`](../../src/game/systems/modSystem.ts#L71-L75) 默认 `perfect_zhetian: false`，且 `statsSystem.ts` 中 `v12ExploreStatBonuses`、`volume12` 数值与 `aboveHeavens` 仅在 `isModEnabled(state, 'perfect_zhetian')` 时生效，关闭时零泄漏。

---

## 十一、风险与问题清单（P0 / P1 / P2 / P3）

> 注：经本轮只读代码审查，**未发现无法克服的 P0 阻断级架构缺陷**；识别出 **3 项 P1（实施前必须解决的工程阻断项）** 与 **4 项 P2（必须同步治理的耦合/规则边界项）**。

### [P1-01] XII-24「永久破源」11 项硬前置条件缺失、倒置终止及 UI/离线防护断层
- **严重级别**：`P1`
- **所属审计域**：`AUDIT-08` / `AUDIT-09`
- **涉及文件/符号**：[`src/game/systems/volume12System.ts`](../../src/game/systems/volume12System.ts#L624-L706)（`attackAltarSourceNode`、`resolveVolume12Ending`）、[`src/components/Volume12View.tsx`](../../src/components/Volume12View.tsx#L271-L276)、[`src/game/systems/offlineSystem.ts`](../../src/game/systems/offlineSystem.ts#L383-L389)
- **问题机制说明**：`resolveVolume12Ending` 仅校验 3 项条件即放行 `shatter_origin`；`attackAltarSourceNode` 全仓 UI 零接线，且 4 节点归零时直接将十祖置为永久终结；结算函数无玩家操作者（`actor: 'player'`）校验证明，且离线模拟仅锁定 `active === true` 状态。
- **触发条件与复现路径**：玩家仅完成两项研究布尔值后，未击败终局十祖、未达到 P10 与祭道境，直接在 `Volume12View` 点击「结算终局破源判定」，或通过测试/脚本绕过节点交互直接完成破源。
- **影响范围与后果**：终局最大仪式感与多条件闭环失效，可能出现低境界直接通关并永久锁死十祖的恶性逻辑 bug。
- **建议修复方案**：重塑 `altarFinalBattle` 为 6 状态机，将 11 项条件封装为纯校验器 `evaluateShatterOriginReadiness(state, actor)`，将 `attackAltarSourceNode` 接入 `App.tsx` / `Volume12View.tsx` 显式交互按钮，并在 `offlineSystem.ts` 无条件拦截 `xii_m24` 离线战斗。
- **验证方式**：编写 11 个单条件缺失负向测试（每项缺一即拒收）+ 离线/自动挂机拒收测试 + 全条件满足正向破源测试。
- **归属阶段**：`Batch 4`（十二章状态机与终局闭环）

### [P1-02] R29 内部阶段倍率、祭道三细分（初成/稳固/深耕）与突破/面板计算未接入
- **严重级别**：`P1`
- **所属审计域**：`AUDIT-02` / `AUDIT-04`
- **涉及文件/符号**：[`src/game/data/volume12WorldData.ts`](../../src/game/data/volume12WorldData.ts#L111-L123)（`VOLUME12_R29_INTERNAL_TIERS`）、[`src/game/systems/statsSystem.ts`](../../src/game/systems/statsSystem.ts#L753-L937)（`computeDerivedStats`）、[`src/game/systems/realmSystem.ts`](../../src/game/systems/realmSystem.ts)（`attemptRealmBreakthrough`、`checkBreakthroughRequirements`）、[`src/components/EquipmentInventoryView.tsx`](../../src/components/EquipmentInventoryView.tsx#L264-L301)
- **问题机制说明**：`VOLUME12_R29_INTERNAL_TIERS` 仍是未校准占位表（最高 `2560.0` 且只有 1 级 `祭道境`）；`statsSystem.ts` 完全忽略 `r29InternalTier`，且未建立 $M_{\text{realm}} \times M_{\text{gear}} \times M_{\text{sys}}$ 与剥离 `v11Bonus` 的不复利通道；`realmSystem.ts` 与全仓 15+ UI 仅识别 `realmIndex`。
- **触发条件与复现路径**：角色到达 `realmIndex === 29` 进入第十二卷时，无法继续提升内部境界、战力与十祖数值断层无法匹配，全界面均只显示「仙帝」。
- **影响范围与后果**：第十二卷全卷数值与成长核心完全处于未接通状态。
- **建议修复方案**：保持 `REALMS.length === 30` 与 `state.realmIndex === 29` 不变；升级 `Volume12State` 增加 `jidaoSubStage`（`initial/steady/deep`）；在 `statsSystem.ts` 增加 R29 封顶后数值分流层并单次加回 `mV11Fixed`；在 `realmSystem.ts` 增加 R29 内部破境接口并统一 `getEffectiveRealmLabel(state)` 与 `reqR29InternalTier` 鉴权。
- **验证方式**：R00–R28 回归零偏差测试 + R29.0 到 祭道深耕 `6075.0x` 倍率校准表断言 + V11 增量不随 R29 倍率二次放大断言。
- **归属阶段**：`Batch 1 & Batch 2`（数据结构基石与数值管线）

### [P1-03] `daoTraceInsight`（0–150）、`jidaoAuthority`（P0–P10）及三条 0–100% 研究条缺失
- **严重级别**：`P1`
- **所属审计域**：`AUDIT-06`
- **涉及文件/符号**：[`src/game/types.ts`](../../src/game/types.ts#L3720-L3860)（`Volume12State`）、[`src/game/systems/volume12System.ts`](../../src/game/systems/volume12System.ts#L50-L91)
- **问题机制说明**：目前研究系统仅有布尔旗标，缺少 0–100% 数值槽、「突破祭道保留 $\ge 75\%$ 且严禁自动补满 100%」状态机制，以及 P0–P10 独立权限层。
- **触发条件与复现路径**：无法按规划渐进积累道痕与原初研究进度，也无法实现 P9 祭道与 P10 破源权能分级门控。
- **影响范围与后果**：影响第十二卷中后期探索节奏、P9/P10 权限防越权及全部终局解锁逻辑。
- **建议修复方案**：在 `Volume12State` 内增设兼容 Schema 9 的 `daoTrace`、`authorityLevel`、`researchProgress` 字段及旧档布尔回填逻辑。
- **验证方式**：旧 Schema 9 存档升级测试 + 突破祭道不自动凑满 100% 边界测试 + P9 不可直接调 P10 接口越权测试。
- **归属阶段**：`Batch 1`（持久化与核心状态扩展）

### [P2-01] `V12_CORRUPTION_RESIST_CAP` 与侵蚀 100 实时坏结局锁定缺失及双算隐患
- **严重级别**：`P2`
- **所属审计域**：`AUDIT-05`
- **涉及文件/符号**：[`src/game/systems/volume12System.ts`](../../src/game/systems/volume12System.ts#L26-L28,L674-L685)、[`src/game/systems/engine.ts`](../../src/game/systems/engine.ts)、[`src/game/systems/offlineSystem.ts`](../../src/game/systems/offlineSystem.ts)
- **问题机制说明**：`V12_CORRUPTION_RESIST_CAP` 当前为 `0.75`（而非冻结口径 `0.85`）；`resolveVolume12Ending` 坏结局仅在 Ch7 手动判定且阈值 `>= 95`，实时 `tickGame` 达 `100` 时未锁死状态；离线结算后与首帧在线 `tickGame` 共用 `v12CorruptionLastSettledAt` 未显式互斥消费。
- **触发条件与复现路径**：玩家被动+主动抗蚀叠加后上限被误截断在 75%；或非 Ch7 区域高侵蚀达 100 后仍可继续操作而不落入坏结局。
- **影响范围与后果**：抗蚀收益失真、侵蚀 100 规则形同虚设或短时间重登出现边界浮点漂移。
- **建议修复方案**：将总抗蚀上限改设为 `0.85` 并拆清被动（10%–70%）+ 主动叠加上限；在线 `tickGame` 检测 `v12Corruption >= 100` 时自动触发不可逆 `corruption_ending` 锁；`offlineSystem` 更新 `v12CorruptionLastSettledAt = now` 并在在线首帧校验时间单调性。
- **验证方式**：抗蚀叠加封顶 85% 测试 + 离线 30 天始终封顶 `60` 测试 + 在线侵蚀达 100 即刻锁定坏结局测试。
- **归属阶段**：`Batch 3`（侵蚀引擎与时间戳同步）

### [P2-02] 旧终局 `JIDAO_TIER` 与 V12 十祖共享 `bossCategory: 'jidao'` 导致击杀与掉落耦合
- **严重级别**：`P2`
- **所属审计域**：`AUDIT-07`
- **涉及文件/符号**：[`src/game/systems/bossCategorySystem.ts`](../../src/game/systems/bossCategorySystem.ts#L1-L80)、[`src/game/systems/combatSystem.ts`](../../src/game/systems/combatSystem.ts#L1227,L1284-L1290)、[`src/game/data/volume12WorldData.ts`](../../src/game/data/volume12WorldData.ts#L2772)
- **问题机制说明**：V12 十祖与 `end_jidao_1..10` 均配置 `bossCategory: 'jidao'`，导致击杀 V12 十祖同时写入 `state.bossCategoryKills.jidao` 并必掉旧素材 `mat_jidao_marrow`；且 `v12_boss_ancestor_10_kuihuang` 显式配置了旧超脱素材 `mat_beyond_jidao_spark`。
- **触发条件与复现路径**：任意一次击杀 V12 十祖即推动旧 `jidao` 分类统计并产出旧系统祭道仙髓。
- **影响范围与后果**：新老两套祭道体系的统计计数与养成素材边界混淆。
- **建议修复方案**：为 V12 十祖（及古地府高阶首领）引入独立的 `bossCategory: 'v12_ancestor'`（或单独分流统计），并由策划拍板 `mat_jidao_marrow` 与 `mat_beyond_jidao_spark` 是否保留跨卷产出。
- **验证方式**：击杀 `v12_boss_ancestor_01_gaoyang` 后断言 `state.bossCategoryKills.jidao === 0`（若彻底解耦）。
- **归属阶段**：`Batch 3`（Boss 隔离清理）

### [P2-03] `offlineSystem.ts` 遗漏 `recordV12CombatVictory` 调用
- **严重级别**：`P2`
- **所属审计域**：`AUDIT-05` / `AUDIT-08`
- **涉及文件/符号**：[`src/game/systems/offlineSystem.ts`](../../src/game/systems/offlineSystem.ts#L931-L933)、[`src/game/systems/combatSystem.ts`](../../src/game/systems/combatSystem.ts#L1339-L1341)
- **问题机制说明**：离线结算击杀仅调用 `recordV11CombatVictory`，漏掉 `recordV12CombatVictory`。
- **触发条件与复现路径**：玩家在 XII-01~XII-23（非 XII-24）挂机离线击败 `isV12PlateauEntity` 怪物或前哨首领。
- **影响范围与后果**：V12 累计讨伐进度与特定章节触发条件在离线时脱节。
- **建议修复方案**：在 `offlineSystem.ts`（L933 后）补齐 `if (monster.isV12PlateauEntity) recordV12CombatVictory(state, monster.id)`（同时确保仅针对允许离线的普通/小Boss 地图，XII-24 仍彻底禁止离线）。
- **验证方式**：离线模拟击杀 V12 非终局单位后核对 `volume12` 击杀状态更新。
- **归属阶段**：`Batch 3`

### [P2-04] 铜棺主（`special_boss_copper_coffin_lord`）未读取 `copperCoffinLordPrereqUnlocked` 门控
- **严重级别**：`P2`
- **所属审计域**：`AUDIT-07`
- **涉及文件/符号**：[`src/game/systems/combatSystem.ts`](../../src/game/systems/combatSystem.ts#L104-L152)、[`src/game/data/endgameBossData.ts`](../../src/game/data/endgameBossData.ts#L1194)
- **问题机制说明**：`checkBossAvailability` 仅检查 `boss.prereqBossIds`（`BEYOND_JIDAO_TIER.ids`），未检测 `state.volume12?.copperCoffinLordPrereqUnlocked`。
- **触发条件与复现路径**：如果设计意图是通关 V12 后置解锁铜棺主或提供双通道解锁，目前 `copperCoffinLordPrereqUnlocked` 字段实质为“空转占位”。
- **影响范围与后果**：V12 终局后置奖励与铜棺主解锁衔接断档。
- **建议修复方案**：待用户明确“双通道 OR 解锁”还是“需同时满足 V12 前置 AND 解锁”后，在 `checkBossAvailability` 内加入对应分支。
- **验证方式**：`checkBossAvailability` 正反向单元测试。
- **归属阶段**：`Batch 4`

---

## 十二、分阶段实施路线图（供后续 Stage XII-REALM-IMPLEMENT-01 执行）

| 实施批次 | 目标与核心工作 | 强前置/依赖 | 验收标准 |
| --- | --- | --- | --- |
| **Batch 1：Schema 9 状态与 R29 基础数据层** | 1. 扩展 `Volume12State`（`jidaoSubStage`、`authorityLevel`、`daoTrace`、`researchProgress`、11 条件终局锁字段）；<br>2. 更新 `VOLUME12_R29_INTERNAL_TIERS` 为冻结阶梯倍率与祭道三段表；<br>3. 完善 `cloneVolume12State` 与旧 Schema 9 存档回填逻辑。 | 本报告用户决策 Q1–Q4 拍板 | 旧 Schema 9 / WDCS1 读写全通过；R29.10 突破不自动补满研究。 |
| **Batch 2：$M_{\text{panel}}$ 与 $\eta_{\text{mech}}$ 数值管线** | 1. 在 `statsSystem.ts` 实现 `realmIndex === 29 && Mod ON` 专用分流管线（$M_{\text{realm}} \times M_{\text{gear}} \times M_{\text{sys}}$ + 剥离防复利的 `mV11Fixed`）；<br>2. 在 `combatSystem.ts` 与 `offlineSystem.ts` 接入共享 $\eta_{\text{mech}}$ 战斗修正函数；<br>3. `realmSystem.ts` 增加 R29 内部破境验证与突破逻辑。 | Batch 1 | R00–R28 回归零变动；V11 快照 100% 不参与 R29 乘法；R29 峰值精确匹配 `6075.0x`。 |
| **Batch 3：P0–P10、侵蚀对齐与 Boss 解耦** | 1. 实现道痕 0–150、三条研究 0–100%、P0–P10 权限升迁与防越权；<br>2. V12 抗蚀调整为被动(10–70%)+主动封顶 `85%`，补齐在线侵蚀 `100` 实时坏结局锁与时间戳单调保护；<br>3. 解耦 `v12_ancestor` 统计分类与补齐离线 `recordV12CombatVictory`。 | Batch 1 & 2 | P9/P10 防越权单测通过；离线 30 天侵蚀严格 $\le 60$；十祖不污染旧 `jidao` 计数。 |
| **Batch 4：XII-24 状态机、11 条件与全 UI 同步** | 1. 实装 XII-24 6 状态机与 11 项破源条件校验、`player` 操作证明及 `xii_m24` 离线全封锁；<br>2. 接线 `attackAltarSourceNode` 交互按钮、R29 破境 UI 与 15+ 界面 `getEffectiveRealmLabel` 统一；<br>3. 实装铜棺主门控衔接。 | Batch 3 | 11 项负向缺一拒收单测全绿；`tsc` 与全量 Vitest 回归通过。 |

---

## 十三、需要用户决策或确认的事项（Open Decisions）

在启动实施前，请确认以下 **5 项关键产品/工程口径**：

1. **【Q1：V11 `v11Bonus`（Step 10i 百分比）在 R29 的准确口径】**
   `xiExploreStatBonuses` 已位于乘法后（天然不复利）；但 `v11Bonus`（V11 源质淬炼/封印阶百分比增益）目前处于 `Step 10i`。请确认：R29 时期 `v11Bonus` 是按“仅作用于 R29.0 仙帝裸面板的绝对值增量 $m_{\text{V11Fixed}}$ 在 $M_{\text{panel}}$ 后单次相加”（彻底零复利），还是允许对纯装备区 `M_gear` 生效但不乘 `M_realm`？
2. **【Q2：旧 `JIDAO_TIER` 与 V12 十祖的素材跨界策略】**
   目前 V12 十祖会因共享 `bossCategory: 'jidao'` 必掉 `mat_jidao_marrow`，且十祖 `v12_boss_ancestor_10_kuihuang` 直接掉落 `mat_beyond_jidao_spark`。请拍板：**是否将 V12 十祖彻底拆分为独立 `bossCategory: 'v12_ancestor'` 并移除旧超脱火种掉落**，还是保留旧素材作为跨系统兼容奖励？
3. **【Q3：`铜棺主`（`special_boss_copper_coffin_lord`）的解锁关系】**
   当 `volume12.copperCoffinLordPrereqUnlocked === true` 时，与旧前置 `BEYOND_JIDAO_TIER` 是 **OR（完成 V12 终局即可免旧前置直接挑战）**，还是 **AND（旧前置 + V12 前置缺一不可）**？
4. **【Q4：`seal_darkness`（常规封暗结局）后的升级路径】**
   若玩家未满足 11 项条件先选择了 `'seal_darkness'`（常规封暗，允许继续游玩），之后补齐 P10 与三项 100% 研究时，是否允许重新开启 XII-24 挑战并把结局推进升级为 `'shatter_origin'`？（当前草案建议允许 `seal_darkness -> shatter_origin` 单向升格，而 `'shatter_origin'` 与 `'corruption_ending'` 绝对终局锁死）。
5. **【Q5：工作区历史未提交 CSV 与报告的归属】**
   `test/volume-12-map-01` 分支下 `docs/reports/` 存在历史 Stage 18.3–18.6 残留未提交文件，且较 `origin/main` 领先 1 个已提交的 XII-MAP-01 实施提交。后续实施分支是从 `origin/main` 还是直接从 `test/volume-12-map-01`（`bcf29c5`）切出？

---

## 十四、明确列出本次审计未执行的操作（Compliance Checklist）

- ❌ 未修改任何游戏源码（`src/` 零改动）或修改冻结策划数值规则。
- ❌ 未修改、覆盖、删除或重命名任何历史报告或 CSV 文件。
- ❌ 未改动 `main` 分支，也未把审计报告以外的历史未跟踪实验文件误纳入提交。
- ❌ 未将静态源码推断描述为玩家实机测试或运行态实测。
