# Stage XII-REALM-AUDIT-03｜HARDEN-01 加固效果独立只读复核报告

- **被审计分支与提交**: `test/xii-realm-harden-01` @ `354c7ee8cc9bffa5cf46a8fc75f985089977065f`
- **对照源码基线**: `test/xii-realm-implement-01-b2` @ `ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f`
- **历史审计参照**: `test/xii-realm-audit-02` @ `fd21c9044a7288e7a5b030369e86492e6f51896e`（仅只读比对与探针参照，未合并入审计分支）
- **本轮审计分支**: `test/xii-realm-audit-03`（由 `354c7ee8cc9bffa5cf46a8fc75f985089977065f` 直接创建）
- **最终结论**: **CONDITIONAL PASS（有条件通过）**
  - **独立判定依据**：`HARDEN-01` 针对 `AUD-01`、`AUD-02`、`AUD-03`、`AUD-04`、`AUD-06` 的核心修复全部真实成立，`npx tsc --noEmit` 与 Vite 生产构建均 `0` 错误，第十二卷 `4` 组专项测试 `40 / 40` 通过，Playwright + Chrome 真实浏览器桌面（`1280×840`）与移动端（`390×844`）全阶段 E2E 全部通过（`0` 控制台/页面报错），全仓 `50` 文件隔离回归 `532 / 559` 通过且 `27` 项失败与 `ac1bbc6d` 历史 Stage 18.x 基线完全一致（新增回归为 `0`）。但本轮独立对抗审计新捕获 **1 项 P2 迁移桶实证传递不对称（`NEW-AUD3-01`）**、**2 项 P3 边际现象（`NEW-AUD3-02` / `NEW-AUD3-03`）**，叠加前述 `27` 项既有历史失败及按边界延后的 `AUD-05` / `AUD-07`，依分级标准判定为 **CONDITIONAL PASS**。

---

## 一、审计环境与隔离方式

1. 从被审计提交 `354c7ee8cc9bffa5cf46a8fc75f985089977065f` 检出独立只读审计分支 `test/xii-realm-audit-03`。
2. 使用 `git archive 354c7ee8cc9bffa5cf46a8fc75f985089977065f` 解包至隔离目录 `/tmp/wdcs-audit03-sandbox`，确保被测文件与提交快照字节级一致、彻底隔离工作区未跟踪/未暂存历史 CSV，全部编译、全仓测试、对抗探针与 Playwright E2E 均于该沙盒执行并在审计结束后清理。
3. **只读承诺声明**：本轮审计**未修改任何游戏源码、配置文件、测试文件、存档数据、历史报告（B2 / HARDEN-01 / AUDIT-02）或历史 CSV**；亦未创建任何修复提交或触碰 `main`。

---

## 二、A01–A05 逐项独立复核结果

### A01｜H01：前十一卷探索与谜题奖励基准隔离 —— **PASS（附 P3 边际观察）**

- **源码核查**：
  - [statsSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L1044-L1098) `computeV11UnamplifiedStatsForExplore`：非 V12 激活态（含 R00–R28 与未入 V12 的 R29）直接返回 `computeDerivedStatsCore(state)`；激活 V12 后仅汇总 `coreNoV11`（`excludeV11Step10i: true, excludeV12Step: true`）+ 已验证 `v11BaselineSnapshot` + `aboveHeavens.xiExploreStatBonuses`，严格剔除 `M_panel` 与 `v12ExploreStatBonuses`。
  - [explorationSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L704-L746) `grantExplorationRewards`：同时检查 `EXPLORATION_NODE_MAP[sourceNodeId]?.mapId` 与 `EXPLORATION_PUZZLES[sourceNodeId]?.mapId`，全库 `randomStatBonusPct` 仅此一处统计结算入口。`xii_` 节点读取 `computeDerivedStats(state)` 写入 `volume12.v12ExploreStatBonuses`；其余前十一卷节点与谜题读取 `computeV11UnamplifiedStatsForExplore(state)` 写入 `aboveHeavens.xiExploreStatBonuses`，二者容器彻底分离。
- **实测与对抗结果**：
  - `R10` 非 V12 状态：`computeV11UnamplifiedStatsForExplore(r10)` 与 `computeDerivedStats(r10)` 完全相等，R00–R28 原有奖励计算零变化。
  - `node_v11_outer_mist_patrol` 原始探针（入 V12 前 vs `r29_jidao_deep` `M_realm = 300×` 满倍率回刷）：入卷前增益 `2808000000024`，满阶（面板 `136468800001157170`）回刷同节点增益仍为 **`2808000000024`（比值 `1`）**。
  - 另测节点 `node_xi_m01_arrival_survey` 与谜题 `puz_v11_seal_array_calibrate` 均严格锚定未放大基数；经过 `trySaveGameToSlot` -> `loadSaveSlot`、`exportEncryptedSave` -> `importEncryptedSave`、以及 `toggleModPack(false -> true, { bypassRealmLock: true })` 快照恢复后，`xiExploreStatBonuses` 与 `v11BaselineSnapshot` 均保持幂等无复利；V12 节点 `node_v12_m01_ferry_anomaly` 仍正常按 V12 面板写入 `v12ExploreStatBonuses` 且零污染 V11。
- **新发现边际观察（`NEW-AUD3-02`，P3）**：若玩家在 V12 装备 `eq_v12_t3_jidao_origin_sword`（`baseStats.atk = 4.2e23`）后回刷 V11 节点，`M_panel`（`184,680×`）仍被 100% 剔除（`v12GearFullAtk / v12GearGain = 184680`），但 `coreNoV11` 会计入已穿戴 V12 装备自身基础 `baseStats`（实测 `5.8968e22`），因不乘 `M_panel` 仅占 V12 满面板 `~0.54%`，不导致复利失控。

### A02｜H02：十凶与先贤印记白名单 —— **PASS**

- **源码核查**：
  - [volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L474-L532)：`VOLUME12_TEN_FIEND_IDS` 10 项全数对应 `MONSTERS` 真实怪物定义；`VOLUME12_SAGE_MARK_LABELS` 6 项（`无始印记`、`段德印记`、`四极地脉印记`、`荒天帝印记`、`叶凡·狠人印记`、`帝关石昊印记`）与 `VOLUME12_SAGE_MARK_FLAG_ENTRIES` 及 `VOLUME12_NODES`（`XII-02`/`06`/`09`/`12`/`13`）实际剧情 flag 产出 100% 一致。
  - `sanitizeValidV12TenFiendIds` 与 `sanitizeValidV12SageMarks` 过滤非数组、非字符串、`Set` 之外条目并自动去重。
  - 入口覆盖完整性：已核验 `evaluateV12SysMultiplier`、`evaluateV12CombatMechFactor`、`checkV12R29InternalBreakthrough`、`triggerAltarFinalBattle`、`cloneVolume12State` 与 `syncVolume12Progress` 全部强制经过白名单函数，不存在系统调用绕过路径。
- **对抗探针实测结果**：
  - 直接向未归一化内存状态注入 `['fake1', '', null, undefined, 123, {}, [], true, VOLUME12_TEN_FIEND_IDS[0], VOLUME12_TEN_FIEND_IDS[0]]` 与 `['印记1', '', null, 42, {}, '无始印记', '无始印记']`：
    - `evaluateV12SysMultiplier`：`tenFiends = 0.015`（仅计 1 个去重合法项），`sageMarks = 0.02`（仅计 1 枚去重合法项），`mSys = 1.385`；
    - `evaluateV12CombatMechFactor`：`etaOffense = 1.0`（伪造印记未触发 3 印记增伤）；
    - `triggerAltarFinalBattle(state, 'sages')`：`ok = false`（被拦截）；
    - 非法阶段突破（`r29_half_jidao_2` / `r29_half_jidao_7`）：`checkV12R29InternalBreakthrough` 与 `attemptV12R29InternalBreakthrough` 均拒绝。
  - 注入非数组形态（字符串 `tenFiendsDefeated` / 类数组对象 `{ 0: '无始印记', length: 3 }`）：白名单返回 `[]`，`M_sys` 贡献 `0`。
  - 10 伪造十凶 + 6 伪造印记经 `parseSaveJson(serializeGameStateToJson)`、`importEncryptedSave(exportEncryptedSave)`、`trySaveGameToSlot` + `loadSaveSlot` 及 `toggleModPack(false -> true, { bypassRealmLock: true })` 后全部被清洗为 `[]`；合法条目在所有 roundtrip 中完整保留。

### A03｜H03：安澜状态双来源实证与 Fail-Closed —— **CONDITIONAL PASS（发现 1 项 P2 迁移桶不对称）**

- **源码与映射核查**：
  - [volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L539-L584) `resolveVerifiedV12AnlanState`：
    - `xiandiDefeated` <-> `flag_v12_anlan_p1_defeated` **||** `v12_boss_anlan_xiandi`（且 `enteredMist` 可由 `flag_v12_anlan_entered_mist` 或 `hasP1Evidence` 佐证）；
    - `jidaoDefeated` <-> `flag_v12_jidao_anlan_defeated` **||** `v12_boss_anlan_jidao`（且 `darkMarkObtained` 可由 `flag_v12_anlan_dark_mark` 或 `hasP2Evidence` 佐证）；
    - `altarProtectorCleared` <-> `flag_v12_altar_anlan_cleared` **||** `v12_boss_anlan_altar_protector`。
  - **双源语义确认**：当前实现为 **“任一权威来源（`plotFlags` 或 `defeatedBosses`）成立 且 `rawAnlan.* === true`”**。未传 `evidence` 时全部 fail-closed 归零；若 `rawAnlan.* === false` 而 `plotFlags` 存在（矛盾状态），保守保持 `false`。`recordV12CombatVictory` 在真实击杀后会同步授予对应 `plotFlags` 并置 `true`。
  - 调用点核查：`saveSystem.ts`（L803）、`characterAppearanceSystem.ts`（L140, L393）及 `modSaveMigration.ts`（L450）均传递 `{ plotFlags, defeatedBosses }`；系统直接入口 `evaluateV12SysMultiplier`、`checkV12R29InternalBreakthrough` 与 `syncVolume12Progress` 均内联调用 `resolveVerifiedV12AnlanState`，无法通过跳过 `clone` 绕过。
- **对抗探针实测结果**：
  - 直接篡改 `anlanState` 全部 5 项为 `true`（无 flag 无 boss）：`evaluateV12SysMultiplier` `anlan = 0`，`r29_half_jidao_4` 突破校验与执行均失败（`false`）。
  - 仙帝 / 祭道 / 祭坛守护者分别以“仅 `plotFlags`”及“仅 `defeatedBosses`”正向测试，均给出精确 `+0.03` / `+0.04` / `+0.04` 并通过存取档与加密导入。
- **新发现缺陷（`NEW-AUD3-01`，P2）**：[modSaveMigration.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts#L406-L410) `migrateModSaveBucket` 仅传入 `{ plotFlags: next.lore?.plotFlags }` 而未透传 `defeatedBosses`。当 `toggleModPack(off -> on, { bypassRealmLock: true })` 恢复“仅靠 `defeatedBosses` 佐证、缺失 `flag_v12_anlan_*`”的状态时，`characterAppearanceSystem.ts:359` 会先执行 `migrateModSaveBucket` 将 `anlanState` 清零（实测 `A03_BOSS_ONLY_AFTER_MOD_TOGGLE` 输出 5 项全 `false`），早于 L393 传入 `state.defeatedBosses`。（正常游玩通过 `recordV12CombatVictory` 获胜会写齐 `plotFlags` 且高境界 Mod 锁定，故定级为 **P2**）。

### A04｜H04：装备槽位与词缀合法性 —— **PASS**

- **源码与数据核查**：
  - 盘点全库 `ITEMS` 共 17 种装备槽位（`weapon`, `helmet`, `necklace`, `earring`, `eyewear`, `medal`, `belt`, `ring1..4`, `top`, `bottom`, `shoes`, `gloves`, `cloak`, `shoulder`），与 `EquipmentSlot`（含 `ring1..ring6`）及 `isV12GearSlotCompatible` 完全匹配。
  - `countValidEquipmentAffixes` 使用 `VALID_EQUIPMENT_AFFIX_STAT_SET`（涵盖全部 32 个合法 `EquipmentAffix['stat']`），过滤 `NaN`、`Infinity`、`-Infinity`、`<= 0`、非数值及对象原型链属性（`__proto__`、`constructor`），严格封顶 `4`。
- **正负向实测**：
  - 将武器 `eq_v12_t3_jidao_origin_sword` 放入 `ring1`、戒指放入 `helmet`、胸甲放入 `weapon`、靴子放入 `top`、伪造未知 `itemId` 放入 `shoes`：`evaluateV12GearMultiplier` 全部剔除，输出 `mGear = 1.0`。
  - 非法词缀数组 / `null` / 伪长度对象 `{ length: 10 }` 计数均为 `0`；100 条合法词缀正确截断为 `4`。
  - 正向穿戴 `T3` 武器/甲/靴 + `T2` 披风 + `ring1..ring6`（验证 `ring` -> `ring6` 与 `ring1` -> `ring5`）：`contributingSlots = 10`, `balancedRoleBonus = 1.5`, `mGear = 12.5`（封顶严格有效，未意外削弱正常组合）。

### A05｜H05：R29 内部境界全界面一致性 —— **PASS（附 2 处非主流程 P3 提示点）**

- **源码核查**：
  - `App.tsx`（L923, L2965, L4449）、`Modals.tsx`（L239）与 `TitleScreen.tsx`（L230, L683, L809）已全部统一接入 `getEffectiveRealmDisplay`。
  - 实查 `src/components/` 剩余 `getRealmByIndex` 调用均为境界门槛/推荐标注；仅 `WorldMapView.tsx:1274`（上苍禁区外围只读说明框）与 `DeveloperDiagnosticsView.tsx:558`（开发诊断工具）读裸 `realmIndex`（记为 `NEW-AUD3-03`，P3）。

---

## 三、Playwright 真实浏览器桌面与移动端 E2E 证据

使用 **Google Chrome `158.0.8127.36` + Python Playwright `sync_api`**，对 `/tmp/wdcs-audit03-dist` 静态产物（`vite preview` `http://127.0.0.1:4181`）执行分批双上下文真机实测，全程 **`console.error = 0`**、**`pageerror = 0`**：

1. **Batch A（桌面 `1280×840` + 移动 `390×844`）**：
   - `TitleScreen` 6 槽位卡片精确验证：`slot_1` (`淬体境·一重`)、`slot_2` 未入 V12 R29（`仙帝`，确认**不含** `初踏高原`）、`slot_3` (`仙帝境 · 仙帝初踏高原`)、`slot_4` (`仙帝境 · 仙帝三道沉淀`)、`slot_5` (`仙帝境 · 仙帝极巅·半步临界`)、`slot_6` (`半步祭道一重`)。
   - 选中 `slot_2` 右侧详情确认显示 `仙帝` 且无 V12 污染；进入 `slot_5` 后，`PauseModal`（`Esc`）与移动端顶栏（`390×844`）均显示 `仙帝境 · 仙帝极巅·半步临界`。
   - 切回桌面点击 `诡异高原` 栏位并实时点击 `[data-testid="v12-r29-breakthrough-btn"]` 突破至 **`半步祭道一重`**：`PauseModal` 实时刷新为 `半步祭道一重`；在同一 `BrowserContext` 新建页面重开后，`TitleScreen` 槽位 5 卡片与右侧选中详情均持久化同步为 `半步祭道一重`。
2. **Batch B（其余高阶阶段 + `RECOVERY_REQUIRED`）**：
   - `TitleScreen` 验证 `slot_1` (`淬体境·一重`)、`slot_2` (`半步祭道九重`)、`slot_3` (`祭道初成`)、`slot_4` (`祭道稳固`)、`slot_5` (`祭道深耕`)。
   - 于 `390×844` 移动端进入 `slot_5`，顶栏与 `PauseModal` 均显示 `祭道深耕`。
   - 删除 `localStorage` 中 `wdcs_save_slot_5` 保留 `wdcs_save_backup_slot_5`，新开页面后 `TitleScreen` 恢复按钮 `[data-testid="slot-recover-backup-btn"]` 显示 `祭道深耕`（无裸 `仙帝境` 回退）。

---

## 四、跨系统冻结规则、存档兼容与 AUD-05/07 边界核查

| 核查项目 | 结果 | 证据摘要 |
|---|---|---|
| `REALMS.length === 30` / `realmIndex === 29` / `1+9+3 = 13` 阶 | **PASS** | 数据结构与突破状态机未变 |
| `M_realm <= 300`, `M_gear <= 12.5`, `M_sys <= 1.62`, `M_panel <= 6075.0` | **PASS** | 上限常量与实时评估均严格封顶 |
| V11 基准不复利 / `η_mech` 不入静态面板 | **PASS** | `statsSystem.ts` 与探针一致 |
| Schema 9 兼容、`WDCS1` 加解密、6 槽位恢复、R00–R28 及 Mod OFF 不变 | **PASS** | `SCHEMA9_WDCS1_BACKUP_REGRESSION_OK` 实测通过 |
| `AUD-05` / `AUD-07` 边界文件 untouched | **PASS** | `git diff ac1bbc6d..354c7ee8` 对 `bossPhaseEngine.ts`、`combatSystem.ts`、`offlineSystem.ts`、`v11CorruptionSystem.ts` 变更行数为 **`0`**；无跨边界依赖问题 |

---

## 五、全仓测试与 B2 / AUDIT-02 历史失败逐项对照

于 `/tmp/wdcs-audit03-sandbox`（纯净 `git archive 354c7ee8`）独立运行全部检查：

1. **`npx tsc --noEmit`**：**`0` 错误**（PASS）。
2. **`npx vite build --outDir /tmp/wdcs-audit03-dist`**：**✓ 1798 modules transformed，`0` 错误**（PASS）。
3. **第十二卷专项 4 组测试**（`stage_xii_map_01.test.ts` + `b1` + `b2` + `harden_01`）：**`40 / 40` PASS，`0` FAIL**。
4. **全仓 50 个测试文件隔离回归**（`node --import tsx --test src/game/*.test.ts`）：
   - 总测试文件：`50`；Suites：`22`；总用例：**`559`**；通过：**`532`**；失败：**`27`**；取消：`0`；跳过：`0`。（较 B2 基线 `553` 新增了 `stage_xii_realm_harden_01.test.ts` 的 `6` 项，且全部通过。）
   - **全部 27 项失败逐条核对**（与 AUDIT-02 在 `ac1bbc6d` 干净沙盒测得的 `27` 项失败 **100% 完全一致**；B2 报告中所列第 28 项 `B35-R1.1-02` 在本次干净沙盒 `373` 同样通过；本批次 `HARDEN-01` **新增回归为 `0`**）：
     1. `engine.test.ts` (1): `not ok 243` — `Ascension Gear Chain 4`
     2. `stage18Audit.test.ts` (4): `not ok 265, 267, 268, 269` — `Stage 18.1 Test 7`, `Stage 18.2 Test 9/10/11`
     3. `stage18_3a.test.ts` (1): `not ok 274` — `Stage 18.3-A P1 Test 4`
     4. `stage18_3b1.test.ts` (5): `not ok 278, 279, 280, 281, 282` — `B1-1 Test 3`, `B1-2 Test 4/5/6`, `Supplement Test 7`
     5. `stage18_3b1_v2.test.ts` (4): `not ok 296, 297, 299, 300` — `Task C/D`, `Tasks F & G`, `Tasks H & I`
     6. `stage18_3b1_v2_1.test.ts` (1): `not ok 309` — `V2.1 Independent Same-Seed Online vs Offline RNG Matrix`
     7. `stage18_3b1_v2_1_r1.test.ts` (1): `not ok 314` — `R1-LEDGER-01 & R1-LEDGER-02`
     8. `stage18_3b3_2_pet_curve_catchup.test.ts` (1): `not ok 342` — `B32-PARITY-01`
     9. `stage18_3b3_3_pet_scale_model_b.test.ts` (1): `not ok 356` — `B33-T8`
     10. `stage18_3b3_4_pet_special_rewards.test.ts` (2): `not ok 361, 362` — `B34-T4`, `B34-T5 & T6`
     11. `stage18_3b3_5_final_acceptance.test.ts` (2): `not ok 368, 369` — `B35-PHASE5`, `B35-PHASE6`
     12. `stage18_3b3_5_r1_1_evidence_audit.test.ts` (1): `not ok 372` — `B35-R1.1-01`（注：`373` `B35-R1.1-02` 本次 `ok`）
     13. `stage18_3b3_5_r1_real_progression.test.ts` (1): `not ok 377` — `B35-R1-03`
     14. `stage18_3b3_5_r2_realm_breakthrough.test.ts` (1): `not ok 381` — `B35-R2-04`
     15. `stage18_7_r4_current_realm_breakthrough.test.ts` (1): `not ok 391` — `R4-GATE-06`

---

## 六、审计问题汇总与新发现分级（P0–P3）

| 编号 | 来源 / 级别 | 状态 | 说明与影响 |
|---|---|---|---|
| **AUD-01** | AUDIT-02 (P1) | **已修复** | `computeV11UnamplifiedStatsForExplore` 隔离前十一卷探索/谜题奖励，`M_panel` 不再反向污染 `xiExploreStatBonuses` |
| **AUD-02** | AUDIT-02 (P1) | **已修复** | 十凶与先贤印记白名单（`VOLUME12_TEN_FIEND_ID_SET` / `VOLUME12_SAGE_MARK_LABEL_SET`）已贯通全入口 |
| **AUD-03** | AUDIT-02 (P2) | **基本修复（见 `NEW-AUD3-01`）** | 存档加载、系统倍率、突破校验、同步与快照均已双源 fail-closed；仅迁移桶单处缺失 `defeatedBosses` |
| **AUD-04** | AUDIT-02 (P2) | **已修复** | 装备槽位兼容性（含 `ring` -> `ring1..6`）与词缀白名单/有限正值校验生效，封顶 `12.5×` |
| **AUD-06** | AUDIT-02 (P2) | **已修复** | `TitleScreen`、`PauseModal` 与移动端顶栏全部统一接入 `getEffectiveRealmDisplay` |
| **NEW-AUD3-01** | 本轮新发现 (**P2**) | **待后续处理** | `modSaveMigration.ts:407` `migrateModSaveBucket` 未传递 `defeatedBosses` 至 `cloneVolume12State`，导致仅有 `defeatedBosses`（无 `flag_v12_anlan_*`）的状态在 Mod 桶迁移恢复时被提前清零 |
| **NEW-AUD3-02** | 本轮新发现 (**P3**) | **记录** | 穿戴 V12 基础装回刷 V11 节点时 `coreNoV11` 会读入 V12 装备 `baseStats`（已剥离 `M_panel` 且不复利，影响极微） |
| **NEW-AUD3-03** | 本轮新发现 (**P3**) | **记录** | `WorldMapView.tsx:1274` 与 `DeveloperDiagnosticsView.tsx:558` 次要位置仍读取裸 `realmIndex` |
| **AUD-05 / AUD-07** | AUDIT-02 (P2 / P3) | **按期延后** | 多阶段离线元素/道树模型、道痕/研究自然产出、P0–P10 门禁、V12 侵蚀活锁与失败音效属后续 Batch 3/4 范围 |

---

## 七、最终结论与后续建议

**最终判定：CONDITIONAL PASS**。

`HARDEN-01` 已高质量消除 `AUD-01`、`AUD-02` 两项 P1 数据安全缺口并完成 `AUD-04` 与 `AUD-06` 加固，未引入新 P0/P1 问题及单测回归；建议在后续修复或进入 Batch 3 时顺手补齐 `migrateModSaveBucket` 的 `defeatedBosses` 透传（或于 `toggleModPack` 先保留后合并），解决 `NEW-AUD3-01`（P2）。本次复核结束，等待进一步指令。
