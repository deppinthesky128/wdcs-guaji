# Stage XII-REALM-AUDIT-02｜第十二卷 Batch 2 数值管线、战斗结算与 UI 运行时只读复核报告

---

## 1. 审计基线与实际 HEAD

- **仓库**：`deppinthesky128/wdcs-guaji`
- **被审计分支**：`test/xii-realm-implement-01-b2`
- **被审计固定 SHA（实际 `HEAD`）**：`ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f`
- **上游 Batch 1 SHA**：`ad236a5feaf5b1772d2a8fbeb2219961a92ca598`
- **被复核实施报告**：`docs/reports/Stage-XII-REALM-IMPLEMENT-01-B2.md`
- **本审计报告分支**：`test/xii-realm-audit-02`（自 `ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f` 切出，仅新增本报告，未改动源码、测试、配置、历史报告与历史 CSV，未合并 `main`）
- **隔离运行环境**：全部代码探针、全仓 49 文件测试及无头 Chrome + Playwright 实机验证均在基于 `git archive ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f` 创建的独立临时目录 `/tmp/wdcs-audit-02` 中执行，未污染原仓库工作区。

---

## 2. 审计范围和未覆盖范围

### 已覆盖范围
1. **R29 正式境界结构（Range A）**：`REALMS` 长度、R29 锚点与 `1 + 9 + 3 = 13` 正式阶段序列、仙帝 3 子阶段、半步祭道 1–9 重、祭道 3 独立阶段、单向跃迁与资源原子扣除，以及旧 11 项占位数组 `VOLUME12_R29_INTERNAL_TIERS` 隔离性。
2. **倍率矩阵与防伪校验（Range B）**：`M_realm`、`M_gear`、`M_sys`、`M_panel` 数据源、上限边界、存档加载归一化（`cloneVolume12State` / `migrateGameStateModSchema` / `saveSystem.ts`）、重复加成排查及非法输入旁路测试。
3. **V11 固定基准快照（Range C）**：`enterVolume12` / `captureV11BaselineSnapshotOnR29Entry` 捕获时机、幂等锁、`computeDerivedStats` Step 10i 非复利计算、`xiExploreStatBonuses` 与 `v12ExploreStatBonuses` 处理、`Schema 9` 缺省/损坏/伪造快照回退，以及**进入第十二卷后 V11 相关系统的二次修改检查**。
4. **$\eta_{\text{mech}}$ 在线/离线战斗结算（Range D）**：在线普通怪、在线 Boss 普攻、在线 Boss 主动技能、离线普通怪、离线单阶段 Boss、离线多阶段 Boss 的系数一致性、单次伤害公式差异与完整过程差异。
5. **UI 与真实浏览器运行时（Range E）**：`App.tsx`、`RightSidebar.tsx`、`OverviewCharacterView.tsx`、`CultivationView.tsx`、`Volume12View.tsx`、`TitleScreen.tsx`、`Modals.tsx` 源码核查及 Google Chrome `158.0.8127.36` + Playwright 真实交互实测。
6. **全仓测试基线对照（Range IV）**：于 `ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f` 隔离沙盒重跑 `tsc --noEmit` 与全仓 49 个测试文件（553 用例）。

### 未覆盖范围
- **移动端窄屏视觉布局实机截图**：Playwright 实机验证在桌面 `1440×900` 视口完成（移动端顶部紧凑栏 `App.tsx:2960` 问题通过源码核查确认，未额外截取窄屏视口）。
- **Batch 3/4 未实施系统运行时**：完整 P0–P10 权限门禁、第十二卷侵蚀 `0.85/100` 活锁、`v12_ancestor` 机制运行时解耦及 `XII-24` 终局祭坛完整交互流属后续批次范围，未列入本批实机通过门禁。

---

## 3. 审计发现（文件路径、函数与代码证据）

### 发现 AUD-01（P1）：进入第十二卷后重返第十一卷探索/解谜节点可二次改写 `xiExploreStatBonuses`，破坏“进入第十二卷后 V11 固定基准不再增长”原则

- **涉及文件与函数**：
  - `src/game/systems/explorationSystem.ts`：`grantExplorationRewards`（L706–745）
  - `src/game/systems/statsSystem.ts`：`computeDerivedStats`（L1075–1093）
- **代码证据**：
  - `explorationSystem.ts` L712–739：玩家完成任意带 `randomStatBonusPct` 的探索/解谜节点时，调用 `const currentStats = computeDerivedStats(state);`，按**当前面板**计算 `delta = Math.round(currentVal * rewards.randomStatBonusPct)`；若 `srcNode?.mapId?.startsWith('xii_')` 不成立，则将 `delta` 写入 **`ah.xiExploreStatBonuses`**。
  - `statsSystem.ts` L1075–1093：计算 V12 面板时的 `v11FixedDelta` 直接实时读取 `state.aboveHeavens?.xiExploreStatBonuses`，并未在进入第十二卷时冻结。
- **影响说明**：玩家在 R29.0 踏入第十二卷后，先突破至高阶（如祭道深耕 `M_realm = 300×`），再回头完成未探索的第十一卷支线节点（如 `node_v11_outer_mist_patrol`）或解谜，就会按被 $M_{\text{panel}}$ 放大数百至数千倍的面板抽取 `1%` 写入 `xiExploreStatBonuses` 并叠加至 `v11FixedDelta`，导致第十一卷数值基准在进入第十二卷后发生巨额后置膨胀。
- **修复建议（供后续修复批次参考，本次不实施）**：进入第十二卷时将 R29.0 当下的 `xiExploreStatBonuses` 一并快照锁入 `v11BaselineSnapshot`（或禁止在进入 V12 后由 V11 节点继续向 `xiExploreStatBonuses` 写入按 V12 面板比例计算的增量；若保留回头补探索，基准应按无 V12 倍率的 V11 面板计算且与 V12 隔离或受锁止策略约束）。

---

### 发现 AUD-02（P1）：`M_sys` 及突破校验中的 `tenFiendsDefeated` 与 `sageMarks` 缺乏合法 ID 白名单校验，可被任意字符串或伪造存档绕过

- **涉及文件与函数**：
  - `src/game/systems/v12ScalingSystem.ts`：`evaluateV12SysMultiplier`（L242–255）、`evaluateV12CombatMechFactor`（L377）
  - `src/game/systems/volume12System.ts`：`cloneVolume12State`（L374–376, L406–408）、`checkV12R29InternalBreakthrough`（L1117, L1164）、`triggerAltarFinalBattle`（L1506）
  - 测试辅助对照：`src/game/stage_xii_realm_implement_01_b2.test.ts`（L170 `'印记1'..'印记6'`、L268 `'1'..'6'`）
- **代码证据**：
  - `evaluateV12SysMultiplier` 仅使用 `new Set(v12.tenFiendsDefeated).size`（L242）和 `new Set(v12.sageMarks).size`（L253），未核对元素是否属于 `VOLUME12_TEN_FIEND_IDS` 或 6 枚合法先贤印记（`'无始印记'`、`'段德印记'`、`'四极地脉印记'`、`'荒天帝印记'`、`'叶凡·狠人印记'`、`'帝关石昊印记'`）。
  - `cloneVolume12State`（L374–376, L406–408）在存档载入与迁移归一化时仅过滤 `typeof x === 'string'` 并去重，不剔除未知/伪造 ID。
  - `checkV12R29InternalBreakthrough`（L1117, L1164）、`evaluateV12CombatMechFactor`（L377）及 `triggerAltarFinalBattle`（L1506）均直接按数组/集合长度判定。
- **影响说明**：向存档或内存状态注入任意 `10` 个伪造十凶字符串和 `6` 个伪造先贤印记字符串，即可在未击杀十凶、未获取先贤印记的情况下直接吃满 `tenFiends = 0.15`、`sageMarks = 0.12`、`η_mech +0.03` 并提前满足 `minTenFiendsDefeated` / `minSageMarks` / `route === 'sages'` 条件。
- **修复建议**：将合法 `tenFiendsDefeated`（`VOLUME12_TEN_FIEND_IDS`）与 `sageMarks` 白名单常量抽至 `volume12WorldData.ts`，并在 `cloneVolume12State`、`evaluateV12SysMultiplier`、`checkV12R29InternalBreakthrough`、`evaluateV12CombatMechFactor`、`triggerAltarFinalBattle` 中严格按白名单交集计数/清洗（并同步更新 B2 单测中使用真实印记名）。

---

### 发现 AUD-03（P2）：`anlanState` 与 `completedChannels` 在存档载入和 `M_sys` 计算中的进度同源核验不对称

- **涉及文件与函数**：
  - `src/game/systems/volume12System.ts`：`cloneVolume12State`（L345–349, L367–373）、`syncVolume12Progress`（L1683–1686）
  - `src/game/systems/v12ScalingSystem.ts`：`evaluateV12SysMultiplier`（L236–251）
- **代码证据**：
  - `syncVolume12Progress` 强制用 `state.lore?.plotFlags` 覆盖 `v12.completedChannels`（L1684–1686）；但 `anlanState`（`xiandiDefeated` / `jidaoDefeated` / `altarProtectorCleared`）既不在 `cloneVolume12State` 中核对 `defeatedBosses` 或 `flag_v12_anlan_*`，也不在 `syncVolume12Progress` 中反向收紧，导致直接篡改 `anlanState` 布尔值可在未真正击破对应 Boss 时拿到 `+0.11` 的 `M_sys`。
- **修复建议**：在 `syncVolume12Progress` 与 `cloneVolume12State`（可访问上层状态时）中校验相关剧情标记或 `defeatedBosses` 一致性。

---

### 发现 AUD-04（P2）：`M_gear` 仅校验 `eq.itemId` 与 `slotKey` 分类而不校验 `def.slot === slotKey`，且未校验单条 `affix` 合法性

- **涉及文件与函数**：`src/game/systems/v12ScalingSystem.ts`：`evaluateV12GearMultiplier`（L166–206）
- **代码证据**：正常前端穿戴路径 `equipInventoryItem` 会限制槽位匹配，但若通过异常状态或直接状态注入把武器（如 `eq_v12_t3_jidao_origin_sword`）放入 `state.equipment.ring1`，`evaluateV12GearMultiplier` L166–205 会照常计入 `baseSlotWeight = 2.8` 及首饰位置覆写（探针实测单件放 `ring1` 即得 `mGear = 3.8`）。同时 `affixCount`（L194）仅取 `eq.affixes.length` 上限 4，未检验 `af.stat` / 有限数值。
- **修复建议**：在 `evaluateV12GearMultiplier` 循环内增加槽位合法性检查（兼容 `ring` -> `ring1..4` 映射），并对 `affixes` 做有效字段过滤。

---

### 发现 AUD-05（P2）：在线多阶段 Boss 与离线多阶段 Boss 仅做到 `η_mech` 系数一致，完整战斗数值模型仍存在进程差异

- **涉及文件与函数**：
  - `src/game/systems/combatSystem.ts`：`tickCombat`（L516–520, L628–793, L972–1177）
  - `src/game/systems/bossPhaseEngine.ts`：`simulateOfflineMultiPhaseBossEncounter`（L263, L330–431）
  - `src/game/systems/offlineSystem.ts`：`calculateAndApplyOfflineProgress`（L447, L493–574）
- **代码证据**：
  1. **$\eta_{\text{mech}}$ 本身**：三处均调用同一个 `evaluateV12CombatMechFactor(state, monster)`，同一状态下系数完全一致，不进入 `computeDerivedStats`，且对 R00–R28 为中性 `1.0 / 1.0`。
  2. **完整战斗伤害模型差异**：`bossPhaseEngine.ts` 的 `simulateOfflineMultiPhaseBossEncounter`（L360–380）相比在线 `combatSystem.ts`（L628–793）：
     - **遗漏**：`elementalPart` 元素平伤、`elCalc.multiplier` 五行相克、`five_elements` 连携 `1.18×`、体修半血 `1.18×`、全部仙途道树（`daoTree`）Keystone 与穿甲/暴伤减免/伤害上限（`daoIgnoreDef` / `daoIgnoreCritRed` / `daoIgnoreEnemyPen` / `body_max_hit_cap_10pct`）及元素抗性 `elementRes`。
     - **次要对称遗漏**：闪避反击与受击反震（`combatSystem.ts` L972/1018/1100/1147 与 `offlineSystem.ts` L572）均未乘入 `v12Mech.offenseMult`（二者互相对称但与主动攻击不同步）。
  3. **实机对比证据**：同一 Tier 5 剑修挑战二阶段 Boss `v12_boss_anlan_xiandi`，$\eta_{\text{mech}} = (1.0, 1.0)$ 虽均获胜，但在线耗时 `14s` 而离线耗时 `18s`。

---

### 发现 AUD-06（P2）：`TitleScreen`、`PauseModal` 与移动端顶栏仍直接读取 `getRealmByIndex`，未接入 `getEffectiveRealmDisplay`

- **涉及文件与代码位置**：
  - `src/App.tsx`：L921（`const currentRealm = getRealmByIndex(gameState.realmIndex)`）、L2960（移动端紧凑顶栏 `{currentRealm.majorName}`）、L4444（`PauseModal` 的 `realmName={currentRealm.fullName}`）
  - `src/components/TitleScreen.tsx`：L229（备份恢复预览 `getRealmByIndex(...).fullName`）、L680–682（存档槽位卡片 `getRealmByIndex(slot.meta.realmIndex).fullName`）
- **代码证据与浏览器实测**：Playwright 实机验证将存档推进至 `半步祭道一重` 后，`RightSidebar`、`OverviewCharacterView`、`CultivationView` 与 `Volume12View` 均正确显示 `半步祭道一重`；但按下 `Esc` 弹出的 `PauseModal` 仍显示 `境界 仙帝`，返回/刷新标题页后存档 2 卡片仍显示 `仙帝 · Lv.300`。
- **修复建议**：在 `App.tsx` 将 `currentRealm` 展示位切换为 `getEffectiveRealmDisplay(gameState).fullName`，并在存档索引摘要（`SaveSlotMeta`）或 `TitleScreen` 读取有效境界展示。

---

### 发现 AUD-07（P3 / 已知范围边界）：`daoTraceInsight` 与 `researchProgress` 在 B2 尚无玩法内自然产出源，且突破失败亦会播放突破音效

- **涉及文件**：
  - `src/game/systems/volume12System.ts`（`setV12DaoTraceInsight` / `setV12ResearchTrackProgress` 仅被 B1/B2 单测调用，仓库其余非测试源码中无实装产出入口；属 B3 研究与道痕系统排期范围，但决定当前 B2 独立状态下纯手动流程无法推至 `祭道初成/稳固/深耕`）。
  - `src/App.tsx` L4006、L4084：`onAttemptR29Breakthrough` / `onAttemptV12R29Breakthrough` 在 `res.ok === false` 时依然触发 `soundEngine.playBreakthrough()`。

---

## 4. 复现步骤与实测探针证据

所有探针均在 `/tmp/wdcs-audit-02`（`ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f`）执行：

### Probe 1：伪造 `tenFiendsDefeated` 与 `sageMarks` 绕过 `M_sys` 与 `η_mech`
```text
输入：tenFiendsDefeated = ['fake1'..'fake10'], sageMarks = ['bogus1'..'bogus6']
实测输出 (PROBE1_FORGED_SYS)：
{"clonedFiends":10,"clonedSages":6,"mSys":1.27,"components":{"channels":0,"tenFiends":0.15,"anlan":0,"sageMarks":0.12,"daoTrace":0},"mechOffenseWithFakeSages":1.03}
```
> 结论：经 `cloneVolume12State` 清洗与 `evaluateV12SysMultiplier` 计算后，伪造条目全部保留且给出 `+0.27` 系统倍率与 `+0.03` 机制增伤。

### Probe 2：异常状态将 V12 武器直接写入 `ring1` 槽位
```text
输入：state.equipment.ring1 = { itemId: 'eq_v12_t3_jidao_origin_sword', enhanceLevel: 15, rarity: 'primordial', affixes: 4条 }
实测输出 (PROBE2_RING_SWORD_MGEAR)：
{"mGear":3.8,"contributingSlots":1,"balancedRoleBonus":0}
```

### Probe 3：进入 V12 推进至 `祭道深耕` 后回头完成 V11 探索节点（验证 Range C 关键检查点）
```text
前置：R29.0 进入 V12（此时 xiExploreStatBonuses={atk:0,def:0,maxHp:0}），推进至 r29_jidao_deep (M_realm=300×, beforeAtk=84240000000251700)
动作：调用 investigateExplorationNode(state, 'node_v11_outer_mist_patrol', () => 0.0)（V11 地图 xi_m01_ember_wasteland）
实测输出 (POST_V12_V11_EXPLORE)：
{"ok":true,"msg":"探索完成【灰雾界廊·初探清剿】！获得：修为 +80000000000000、永久攻击力(ATK) +842400000002517（当前面板 +1%）、白玉净灰×4","beforeAtk":84240000000251700,"xiAfter":{"atk":842400000002517,"def":0,"maxHp":0},"afterV11FixedAtk":842400000002517,"afterAtk":85082400000254200}
```
> 另验证 `refineV11Source`（`PROBE3_REFINE_AFTER_V12`）：升级 V11 源质淬炼后，`v11BaselineSnapshot` 与 `v11FixedDelta.atk` 均严格保持锁定不变（`snapUnchanged: true, v11DeltaSame: true`），但 `v11WeirdDmgBonus` 仍按设计动态更新（`0.025 -> 0.03`）。

### Probe 4：$\eta_{\text{mech}}$ 跨场景战斗数值实测
```text
- PROBE5_MECH_FACTORS (Tier 6):
  - v12_mob_grey_fog_trooper: offenseMult=1.20, defenseTakenMult=0.85
  - v12_boss_anlan_xiandi: offenseMult=1.04, defenseTakenMult=0.975 (phases=2)
  - v12_boss_ancestor_01_gaoyang: offenseMult=0.74, defenseTakenMult=1.10 (phases=0)
- WITHOUT_SAGE vs WITH_3SAGE (Tier 3 体修对 v12_boss_anlan_xiandi):
  - 0 印记: offenseMult=0.87, defenseTakenMult=1.05, 首击伤害=4.37158541517278e+25
  - 3 先贤印记: offenseMult=0.90, defenseTakenMult=1.05, 首击伤害=4.633889658951348e+25
- ANLAN_PARITY_T5 (Tier 5 剑修对二阶段安澜):
  - 在线 tickCombat: killed=true, elapsedSec=14, playerHits=14
  - 离线 simulateOfflineMultiPhaseBossEncounter: won=true, elapsedSec=18, phasesTriggered=2
```

---

## 5. P0–P3 风险分级汇总

| 编号 | 等级 | 模块 | 问题简述 |
|---|---|---|---|
| — | **P0** | — | **未发现 P0**（未出现存档损坏、不可逆死锁、`REALMS` 越界或基础境界坍塌） |
| **AUD-01** | **P1** | 探索奖励 / V11 快照 | 进入 V12 后完成 V11 探索/解谜可按 V12 放大面板反向向 `xiExploreStatBonuses` 写入 1% 固定增量并进入 `v11FixedDelta` |
| **AUD-02** | **P1** | `M_sys` / 突破 / 存档归一化 | `tenFiendsDefeated` 与 `sageMarks` 无合法 ID 白名单校验，任意字符串可吃满倍率及通过突破/机制检查 |
| **AUD-03** | **P2** | `anlanState` 状态可信度 | `anlanState` 未与剧情标记/`defeatedBosses` 同步校验，仅靠存档布尔字段即可生效 `+0.11` `M_sys` |
| **AUD-04** | **P2** | `evaluateV12GearMultiplier` | 未校验 `def.slot === slotKey` 与单条词缀有效性（异常直接改状态可把武器塞入戒指槽加权） |
| **AUD-05** | **P2** | `bossPhaseEngine.ts` 多阶段离线 | $\eta_{\text{mech}}$ 系数一致，但离线多阶段 Boss 模拟遗漏元素伤害、五行克制、体修半血增伤及全部 DaoTree 词条（与在线完整进程耗时存在偏差） |
| **AUD-06** | **P2** | UI 境界展示收口 | `PauseModal`、`App.tsx` 移动端顶栏与 `TitleScreen` 存档卡仍读 `getRealmByIndex`，R29 突破后仍显示“仙帝” |
| **AUD-07** | **P3** | 排期边界 / 音效 | `daoTraceInsight` 与 `researchProgress` B2 尚无自然产出入口（待 B3）；突破失败时仍调用 `playBreakthrough()` |

---

## 6. B2 冻结规则符合性检查表

| 检查项 | 状态 | 说明 |
|---|---|---|
| `REALMS.length === 30` 且 R29 内部全程 `realmIndex === 29` | **PASS** | `realms.ts` 保持 30；`attemptV12R29InternalBreakthrough` 显式锚定 `29` |
| 正式序列 `1 + 9 + 3 = 13`，仙帝 3 子阶段、半步 1–9 重、祭道 3 独立阶段 | **PASS** | `VOLUME12_R29_CANONICAL_STAGES`、`VOLUME12_XIANDI_INTERNAL_SUBSTAGES`、`VOLUME12_JIDAO_SUB_STAGES` 完全匹配 |
| 单向递增、禁跳阶/倒退、失败零扣除、旧 11 项占位不参与倍率 | **PASS** | `validateV12R29StageTransition` 与 `v12ScalingSystem.ts` 均隔离旧占位数组 |
| `M_realm` 仅读正式定义且封顶 `300` | **PASS** | `evaluateV12RealmMultiplier` 上限 `300`，空身起始 `1.0` |
| `M_gear` 基于真实装备与覆盖率且封顶 `12.5` | **CONDITIONAL** | 常规装备流合规，但存在无 `def.slot === slotKey` 校验隐患（AUD-04） |
| `M_sys` 来源合法性校验与封顶 `1.62` | **FAIL (P1)** | `tenFiendsDefeated` / `sageMarks` 缺白名单校验（AUD-02），`anlanState` 缺同源校验（AUD-03） |
| `M_panel` 理论上限 `6075.0`、空装/空系统不免费给满额 | **PASS** | 空装空系统起始 `1.00×`，上限 `300 × 12.5 × 1.62 = 6075.0` |
| V11 R29.0 单次捕获快照、不复利、旧档 `missing_safe_zero` 回退 | **CONDITIONAL (P1)** | `v11BaselineSnapshot` 本身幂等且不复利；但 `xiExploreStatBonuses` 可被进入 V12 后的 V11 探索改写（AUD-01） |
| $\eta_{\text{mech}}$ 跨 6 类战斗场景系数一致、不污染静态面板、R00–R28 中性 | **PASS（过程存在 P2 差异）** | 系数本身 100% 一致且与静态面板隔离；多阶段 Boss 完整数值进程受 `bossPhaseEngine.ts` 既有模型简化影响（AUD-05） |
| 核心 UI 境界展示、突破交互、面板刷新、存档重载及 R00–R28 不受影响 | **CONDITIONAL** | 4 个核心视图与刷新持久化实机通过；`PauseModal` / 移动顶栏 / `TitleScreen` 槽位卡仍显示基础“仙帝”（AUD-06） |

---

## 7. 28 项历史失败对照情况

于隔离沙盒 `/tmp/wdcs-audit-02`（精确签出 `ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f`）完整执行：

- `npx tsc --noEmit`：**通过（0 错误）**。
- `node --import tsx --test src/game/*.test.ts`：**总计 `553` 项用例 / `21` suites，通过 `526` 项，失败 `27` 项，取消 `0`，跳过 `0`**。（**严正声明**：此为 `526/553` 非全量 PASS，且全仓历史测试与 CSV 均未作任何篡改。）
- **第十二卷专项测试（`Stage XII-MAP-01` + `B1` + `B2`）**：**`34/34` 通过，`0` 失败**。
- **与 B1/B2 报告所列 28 项历史失败逐条对照**：
  - 本次实跑失败的 **`27` 项全部位于 B1/B2 既有 Stage 18.x 28 项失败清单之内**，**`Batch 2` 新增回归为 `0`**；
  - 唯一差异项：`stage18_3b3_5_r1_1_evidence_audit.test.ts` 中的 **`B35-R1.1-02`（原编号 `373`）本次在隔离沙盒中通过**（原因：原工作区 `docs/reports/` 存在历史运行残留 CSV 且时间/随机采样略有差异，独立干净 `git archive` 沙盒中该用例未再失败），其余 **27 项均稳定复现失败**：
    1. `engine.test.ts`: `Ascension Gear Chain 4` (`not ok 243`)
    2. `stage18Audit.test.ts`: `Stage 18.1 Test 7` (`265`), `Stage 18.2 Test 9` (`267`), `Test 10` (`268`), `Test 11` (`269`)
    3. `stage18_3a.test.ts`: `Stage 18.3-A P1 Test 4` (`274`)
    4. `stage18_3b1.test.ts`: `B1-1 Test 3` (`278`), `B1-2 Test 4` (`279`), `Test 5` (`280`), `Test 6` (`281`), `Supplement Test 7` (`282`)
    5. `stage18_3b1_v2.test.ts`: `Task C` (`296`), `Task D` (`297`), `Tasks F & G` (`299`), `Tasks H & I` (`300`)
    6. `stage18_3b1_v2_1.test.ts`: `V2.1 Independent Same-Seed Online vs Offline RNG Matrix` (`309`)
    7. `stage18_3b1_v2_1_r1.test.ts`: `R1-LEDGER-01 & R1-LEDGER-02` (`314`)
    8. `stage18_3b3_2_pet_curve_catchup.test.ts`: `B32-PARITY-01` (`342`)
    9. `stage18_3b3_3_pet_scale_model_b.test.ts`: `B33-T8` (`356`)
    10. `stage18_3b3_4_pet_special_rewards.test.ts`: `B34-T4` (`361`), `B34-T5 & T6` (`362`)
    11. `stage18_3b3_5_final_acceptance.test.ts`: `B35-PHASE5` (`368`), `B35-PHASE6` (`369`)
    12. `stage18_3b3_5_r1_1_evidence_audit.test.ts`: `B35-R1.1-01` (`372`)（注：`B35-R1.1-02` 本次通过）
    13. `stage18_3b3_5_r1_real_progression.test.ts`: `B35-R1-03` (`377`)
    14. `stage18_3b3_5_r2_realm_breakthrough.test.ts`: `B35-R2-04` (`381`)
    15. `stage18_7_r4_current_realm_breakthrough.test.ts`: `R4-GATE-06` (`391`)

---

## 8. 浏览器实机验证情况

使用 **Google Chrome `158.0.8127.36` + Playwright** 对 `Vite v8.4.1` 实时前端页面进行了端到端实机交互审计（桌面 `1440×900` 视口，记录 **0 条 `console.error`**，**0 条未捕获 `pageerror`**）：

1. **R00–R28 原版流程不受影响**：于标题页槽位 1 新建角色并进入游戏，`RightSidebar` 与 `OverviewCharacterView` 均正常显示 `淬体境·一重`。
2. **R29.0 踏入第十二卷与连点突破**：向槽位 2 写入真实加密 `WDCS1` 存档并载入：
   - 进入前显示 `仙帝`；
   - 点击 `Volume12View` 的「循坐标开启三条主通道」按钮后，立即切为 `仙帝境 · 仙帝初踏高原`（`M_realm 1.00×`、`M_sys 1.14×`、`M_panel 1.14×`）；
   - 连续点击 3 次 `v12-r29-breakthrough-btn`：先后蜕变为 `仙帝境 · 仙帝三道沉淀`（`M_realm 1.25×` / `M_panel 1.43×`）→ `仙帝境 · 仙帝极巅·半步临界`（`1.55×` / `1.77×`）→ `半步祭道一重`（`2.40×` / `2.75×`）；
   - `13` 阶格子实测为 `achieved: 1, current: 1, locked: 11`。
3. **跨视图联动与突破刷新**：突破后切换至 `CultivationView`（显示 `半步祭道一重` 及下一目标按钮 `内部蜕变至 半步祭道二重`）和 `OverviewCharacterView`（显示 `半步祭道一重` 及徽章 `高原战力 ×2.75（境2.4 · 兵1.0 · 系1.14）`），状态完全同步。
4. **未接入视图实机验证（AUD-06 实证）**：
   - 按 `Esc` 打开 `PauseModal`：实测显示 `境界 仙帝`（`pauseModalHasJidao: false`）；
   - 新开同上下文标签页重载并进入标题页后，槽位 2 卡片显示 `仙帝 · Lv.300`（`titleSlot2HasHalfJidao: false`），但点击「继续修行」进入游戏后，`RightSidebar` 与 `OverviewCharacterView` 正确恢复为 `半步祭道一重`。

---

## 9. 最终结论

**结论：CONDITIONAL PASS（有条件通过）**

**判定依据**：
- B2 骨架主体成立：R29 内部 13 阶（含仙帝 3 子阶段）突破引擎、`REALMS.length === 30`、`realmIndex === 29`、`M_realm/M_gear/M_sys/M_panel` 倍率结构、R29.0 单次捕获非复利快照、`η_mech` 在线/离线一致引入及核心 4 个界面交互突破均真实工作且零新增回归（`34/34` V12 测试通过、`tsc --noEmit` 0 错误、真实浏览器 0 JS 报错）。
- 但审计明确捕捉到 **2 项 P1 级校验/防线缺口**（**AUD-01**：进入 V12 后完成 V11 探索可将 V12 放大后 1% 面板反向写入 `xiExploreStatBonuses`；**AUD-02**：`tenFiendsDefeated` 与 `sageMarks` 缺失合法 ID 白名单校验）及 **4 项 P2 问题**（`anlanState` 缺少同源核验、`M_gear` 缺 `slot` 严格校验、多阶段离线 Boss 伤害模型偏简、`PauseModal` / `TitleScreen` / 移动顶栏境界未收口），故不能给予无条件 `PASS`；在未修复 P1 前建议先做小范围补丁加固再进入 Batch 3。

---

## 10. Batch 3 实施前必须解决的阻断项与可延后项

### Batch 3 实施前建议/必须解决（阻断或高优先级加固）
1. **解决 AUD-01（P1）**：冻结或隔离进入第十二卷后 V11 探索/解谜节点对 `xiExploreStatBonuses` 的写入基数（禁止把 V12 `M_panel` 放大后的面板作为 V11 奖励基数再混入 `v11FixedDelta`），防止进入 V12 后期回头刷 V11 节点产生跨卷数值爆炸。
2. **解决 AUD-02（P1）**：在 `cloneVolume12State`、`evaluateV12SysMultiplier`、`checkV12R29InternalBreakthrough`、`evaluateV12CombatMechFactor` 与 `triggerAltarFinalBattle` 中对 `tenFiendsDefeated`（限定 `VOLUME12_TEN_FIEND_IDS`）和 `sageMarks`（限定 6 枚合法印记名）执行严格白名单过滤与校验，并同步清理 `stage_xii_realm_implement_01_b2.test.ts` 中的占位字符串测试数据。
3. **处理 AUD-03 / AUD-04（P2 顺手加固）**：为 `anlanState` 增加 `plotFlags` / `defeatedBosses` 一致性核验；在 `evaluateV12GearMultiplier` 增加 `def.slot === slotKey`（含 `ring1..4`）与词缀有效性检查。

### 可延后至 Batch 3 一并处理（不阻断数值与状态安全）
1. **AUD-06（P2 UI 收口）**：将 `App.tsx`（`PauseModal` 与移动端顶栏）及 `TitleScreen.tsx` 槽位卡片接通 `getEffectiveRealmDisplay`（需视需要决定是否在 `SaveSlotMeta` 记录轻量 V12 阶段展示字段或优先解析态）。
2. **AUD-05（P2 战斗进程精度）**：将 `bossPhaseEngine.ts` 的 `simulateOfflineMultiPhaseBossEncounter` 补齐五行元素平伤/克制、体修低血增伤与 `daoTree` 词条，缩小与在线多阶段 Boss 战斗时长偏差。
3. **AUD-07（P3 & Batch 3 排期）**：在 Batch 3 为 `daoTraceInsight` 与三条 `researchProgress` 接入正式玩法产出链路，并修复突破失败误播音效。
