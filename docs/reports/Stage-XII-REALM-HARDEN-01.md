# Stage XII-REALM-HARDEN-01｜第十二卷跨卷数据隔离与成长状态完整性加固报告

- **实施分支**: `test/xii-realm-harden-01`
- **源码基线**: `test/xii-realm-implement-01-b2` @ `ac1bbc6d0ec86390dc8a24af5c3522740c06ad3f`
- **审计参照**: `docs/reports/Stage-XII-REALM-AUDIT-02.md`（独立参照基线，未将其合入实施分支）
- **最终结论**: **CONDITIONAL PASS**（`npm run lint` / `tsc --noEmit` 0 错误；Vite 生产构建 0 错误；第十二卷全部 4 组测试文件 `40/40` 通过、新增 `stage_xii_realm_harden_01.test.ts` `6/6` 通过；Playwright 无头 Chrome 真实浏览器 E2E 全项通过且控制台/页面错误为 `0`；全仓 `50` 个测试文件隔离运行合计 `559` 项，经补充隔离只读 `docs/` 复测确认 `R4-A`、`R1.1 Verification` 与 `B35-R1-01` 通过，其余 `28` 项失败与上游基线 `ac1bbc6` 既有历史 Stage 18.x 遗留失败完全一致、本批次新增回归为 `0`。因全仓仍保留上述 `28` 项历史遗留失败且 `AUD-05`、`AUD-07` 按范围冻结延后，整体判定为 **CONDITIONAL PASS**）

---

## 一、加固范围与边界控制

1. **已实施修复（H01–H05）**：
   - **H01（AUD-01）**：冻结进入第十二卷后的前十一卷探索/谜题 1% 属性奖励计算基准，阻止 `M_panel` 反向污染 V11 增量并杜绝存档重载复利。
   - **H02（AUD-02）**：对 `tenFiendsDefeated` 与 `sageMarks` 施行官方白名单校验与去重清理，阻断伪造十凶/印记对 `M_sys`、`η_mech`、R29 突破门槛与祭坛先贤路线的污染。
   - **H03（AUD-03）**：为 `anlanState` 建立基于 `lore.plotFlags` 或 `defeatedBosses` 的双源实证交叉校验（fail-closed），孤立布尔值一律清零。
   - **H04（AUD-04）**：在 `evaluateV12GearMultiplier` 校验装备定义槽位（`def.slot`）与装配槽位（含 `ring1..ring6`）兼容性，并逐条校验词缀合法 `stat` 与正数有限 `value`。
   - **H05（AUD-06）**：在 `TitleScreen`（槽位卡、选中详情、损坏恢复备份按钮）、`App.tsx`（移动端顶栏与 `PauseModal` 传参）及 `Modals.tsx` 统一接入 `getEffectiveRealmDisplay`，确保 R00–R28 保持原样而 R29 V12 激活态全界面展示真实内部境界。
2. **明确延后项（本批次严禁越界改动）**：
   - `AUD-05`：`bossPhaseEngine.ts` 离线多阶段 Boss 五行与道树完整属性管线；
   - `AUD-07`：`daoTraceInsight` / 研究进度生产者闭环、`P0–P10` 权限实时门禁、第十二卷侵蚀活锁与失败突破音效。
3. **红线守则**：保持 `REALMS.length === 30`、`realmIndex === 29`、存档 Schema 9 不变；未修改或合入 `main`；未覆盖历史审计报告与 Stage 18.3 历史 CSV。

---

## 二、变更文件与核心符号清单（共 `14` 个文件）

| 文件路径 | 变更类型 | 核心符号 / 加固要点 |
|---|---|---|
| `src/game/data/volume12WorldData.ts` | 修改 | 新增并导出 `VOLUME12_SAGE_MARK_FLAG_ENTRIES`、`VOLUME12_SAGE_MARK_LABELS`、`VOLUME12_TEN_FIEND_ID_SET`、`VOLUME12_SAGE_MARK_LABEL_SET`、`sanitizeValidV12TenFiendIds`、`sanitizeValidV12SageMarks`、`Volume12AnlanEvidenceContext`、`resolveVerifiedV12AnlanState` |
| `src/game/systems/v12ScalingSystem.ts` | 修改 | 导出 `VALID_EQUIPMENT_AFFIX_STAT_SET`、`isV12GearSlotCompatible`、`countValidEquipmentAffixes`；加固 `evaluateV12GearMultiplier`、`evaluateV12SysMultiplier`、`evaluateV12CombatMechFactor` |
| `src/game/systems/volume12System.ts` | 修改 | 为 `cloneVolume12State` 增加 `evidence?: Volume12AnlanEvidenceContext` 参数；在 `checkV12R29InternalBreakthrough`、`triggerAltarFinalBattle`、`syncVolume12Progress` 统一执行 H02/H03 校验与清洗 |
| `src/game/systems/saveSystem.ts` | 修改 | 存档归一化、加载、加密导入等 `cloneVolume12State` 调用点全部透传 `{ plotFlags, defeatedBosses }` 实证上下文 |
| `src/game/systems/modSaveMigration.ts` | 修改 | 迁移桶内 `cloneVolume12State` 调用点透传实证上下文 |
| `src/game/systems/characterAppearanceSystem.ts` | 修改 | Mod 切换快照恢复时的 `cloneVolume12State` 调用点透传实证上下文 |
| `src/game/systems/statsSystem.ts` | 修改 | 新增并导出 `computeV11UnamplifiedStatsForExplore(state)`：未入 V12 时返回 `computeDerivedStatsCore(state)`，已入 V12 时仅累加 `coreNoV11 + v11BaselineSnapshot + xiExploreStatBonuses`，零 `M_panel`、零 `v12ExploreStatBonuses` |
| `src/game/systems/explorationSystem.ts` | 修改 | `grantExplorationRewards` 同时解析 `EXPLORATION_NODE_MAP[sourceNodeId]` 与 `EXPLORATION_PUZZLES[sourceNodeId]` 的 `mapId`；仅 `xii_` 节点读取 `computeDerivedStats`，其余前十一卷节点与谜题一律读取 `computeV11UnamplifiedStatsForExplore` |
| `src/App.tsx` | 修改 | 引入并记忆计算 `effectiveRealm = getEffectiveRealmDisplay(gameState)`；移动端顶栏增加 `data-testid="mobile-header-realm"` 并在 V12 激活态显示 `effectiveRealm.fullName`；`PauseModal` 传入 `effectiveRealm.fullName` |
| `src/components/Modals.tsx` | 修改 | `PauseModal` 境界节点补充 `data-testid="pause-modal-realm"` |
| `src/components/TitleScreen.tsx` | 修改 | 槽位列表卡（`title-slot-realm-${slotId}`）、右侧选中详情（`title-selected-slot-realm`）与异常恢复备份按钮预览 `effectiveBackupPreview` 统一接入 `getEffectiveRealmDisplay` |
| `src/game/stage_xii_realm_implement_01_b2.test.ts` | 修改 | 更新 2 处占位 `sageMarks` 与无实证 `anlanState` 测试夹具，改用 `VOLUME12_SAGE_MARK_LABELS` 与对应 `grantPlotFlag` |
| `src/game/stage_xii_realm_harden_01.test.ts` | 新增 | 覆盖 H01–H05 全场景回归测试（`6` 个专项测试套） |
| `docs/reports/Stage-XII-REALM-HARDEN-01.md` | 新增 | 本阶段实施与验证报告 |

---

## 三、H01–H05 加固前/后行为对比与探针实测

### 1. H01（AUD-01）：跨卷探索奖励与 V11 快照隔离

- **加固前**：进入 V12 且 `M_panel` 升至最高 `6075x` 后，回刷前十一卷探索节点（如 `node_v11_outer_mist_patrol`）或 V11 谜题时，`grantExplorationRewards` 调用 `computeDerivedStats(state)` 取 1%，导致前十一卷探索奖励被 V12 倍率反向放大数百倍，并永久写入 `xiExploreStatBonuses`。
- **加固后**：`grantExplorationRewards` 依据目标所属地图前缀（是否 `xii_`）严格分流；非 `xii_` 探索与谜题统一使用 `computeV11UnamplifiedStatsForExplore(state)`。
- **实时 CLI 数值探针实测**（`node --import tsx`）：
  - 入 V12 前回刷 `node_v11_outer_mist_patrol`：`preUnamp = 280800000000839`，`preGain = 2808000000008`；
  - 突破至 `r29_jidao_deep`（`M_realm = 300`，面板 `deepPanelAtk = 136468800000407760`，为入卷前 `486x`）后回刷同节点：`deepGain = 2808000000008`，与入卷前增量比值 `ratioPreToDeepGain = 1`；
  - `v11BaselineSnapshot` 保持原样未改写；经存档保存、加密导出/导入及重读后面板零复利；第十二卷 `xii_` 节点仍独立计入 `v12ExploreStatBonuses`。

### 2. H02（AUD-02）：十凶与先贤印记白名单校验

- **加固前**：`tenFiendsDefeated` 与 `sageMarks` 仅依赖数组去重长度，任意伪造字符串（如 `['印记1'..'印记6']`、`['fake_fiend_0'..]`）即可直接吃满 `M_sys` 加成、`η_mech` 三印记先贤增伤、Jidao 突破条件与祭坛先贤路线。
- **加固后**：`VOLUME12_TEN_FIEND_ID_SET`（10 席固定）与 `VOLUME12_SAGE_MARK_LABEL_SET`（`无始印记`、`段德印记`、`四极地脉印记`、`荒天帝印记`、`叶凡·狠人印记`、`帝关石昊印记`）贯通 `cloneVolume12State`、`evaluateV12SysMultiplier`、`evaluateV12CombatMechFactor`、`checkV12R29InternalBreakthrough`、`triggerAltarFinalBattle` 与 `syncVolume12Progress`。
- **探针实测**：注入 10 个伪造十凶 + 6 个伪造先贤印记后，`evaluateV12SysMultiplier` 输出 `tenFiends = 0`、`sageMarks = 0`，`η_mech` 先贤加成返回 `1.0`，`r29_half_jidao_2` 与祭坛 `'sages'` 路线均被准确拦截。

### 3. H03（AUD-03）：安澜状态双源实证校验（Fail-Closed）

- **加固前**：仅将 `volume12.anlanState` 布尔值篡改为 `true`，即使缺少击杀剧情旗标与 `defeatedBosses`，也可直接绕过 `r29_half_jidao_4`/`6`/`jidao_initial` 门槛并获取 `M_sys` 的 `+0.11` 加成。
- **加固后**：`resolveVerifiedV12AnlanState` 要求每项 `anlanState` 状态必须同时拥有对应 `plotFlags` 或 `defeatedBosses`（`v12_boss_anlan_xiandi` / `v12_boss_anlan_jidao` / `v12_boss_anlan_altar_protector`）实证；无实证孤立 `true` 在克隆、同步、倍率与突破判定中一律归零。同时在布尔值为 `false` 的不一致场景下保守维持 `false`。

### 4. H04（AUD-04）：`M_gear` 槽位与词缀有效性校验

- **加固前**：`evaluateV12GearMultiplier` 未校对 `def.slot` 与挂载槽位键的一致性（可将武器/防具塞入 `ring1..ring6`），且 `count` 仅读取 `eq.affixes.length`（未检查 `stat` 合法性与有限正数 `value`）。
- **加固后**：新增 `isV12GearSlotCompatible`（支持 `ring`/`ring1..6` <-> `ring1..6` 及其他槽位精确匹配）与 `countValidEquipmentAffixes`（校验 `VALID_EQUIPMENT_AFFIX_STAT_SET`、`Number.isFinite` 及 `value > 0`）。
- **探针与单测实测**：将 `eq_v12_t3_jidao_origin_sword`（武器）塞入 `ring1` 并携带 `NaN` 词缀时，`evaluateV12GearMultiplier` 返回 `mGear = 1, contributingSlots = 0`；6 条非法词缀在主武器槽测得 `affixCount = 0`（`mGear = 1.637`），4 条合法词缀测得 `mGear = 1.98`；真实多件高阶装与戒指组合正常成长且严守 `12.5` 上限。

### 5. H05（AUD-06）：跨端边界展示一致性

- **加固后**：`TitleScreen` 六槽位卡片、选中槽位详情、`RECOVERY_REQUIRED` 备份恢复按钮，`App.tsx` 移动端顶栏与 `PauseModal` 全部通过 `getEffectiveRealmDisplay` 解析境界；R00–R28 与未入 V12 的 R29 保持 `REALMS` 原文，已入 V12 的 R29 统一展示当前内部境界。

---

## 四、分层验证汇总

### 1. 静态检查与生产构建
- `npm run lint`（`tsc --noEmit`）：**0 错误**（PASS）。
- 隔离目录生产构建（`npx vite build --outDir /tmp/wdcs-dist`）：**✓ 1798 modules transformed，0 错误**（PASS）。

### 2. 第十二卷专项自动化测试（`node --import tsx --test src/game/stage_xii_*.test.ts`）
- **`40 / 40` PASS，`0` FAIL**（耗时 ~6–7s）：
  - `stage_xii_map_01.test.ts`：`22 / 22` PASS
  - `stage_xii_realm_implement_01_b1.test.ts`：`6 / 6` PASS
  - `stage_xii_realm_implement_01_b2.test.ts`：`6 / 6` PASS（已按 H02/H03 规范更新 2 处占位测试夹具）
  - `stage_xii_realm_harden_01.test.ts`：`6 / 6` PASS（新增覆盖 `H01-01`、`H01-02`、`H02-01`、`H03-01`、`H04-01`、`H05-01`）

### 3. Playwright 无头 Chrome 真实浏览器 E2E UI 验证
- **运行方式**：于隔离目录 `/tmp/wdcs-harden-test` 构建真实静态产物并启动 `vite preview`（`127.0.0.1:4179`），使用系统 Chrome 158（`/usr/bin/google-chrome`）+ Python Playwright `sync_api` 写入经 `saveSystem.trySaveGameToSlot` 生成的真实 6 槽位加密/备份存档后实机验证：
  1. `TitleScreen` 6 槽位卡片精确渲染：`slot_1` (`淬体境·一重`)、`slot_2` (`仙帝境 · 仙帝初踏高原`)、`slot_3` (`仙帝境 · 仙帝三道沉淀`)、`slot_4` (`仙帝境 · 仙帝极巅·半步临界`)、`slot_5` (`半步祭道一重`)、`slot_6` (`祭道深耕`)；
  2. 点击 `slot_6` 右侧详情显示 `祭道深耕`；继续游戏后按 `Esc` 打开 `PauseModal`，`[data-testid="pause-modal-realm"]` 显示 `祭道深耕`；
  3. 切换至移动端视口（`390×844`），顶部状态栏 `[data-testid="mobile-header-realm"]` 正确显示 `祭道深耕`；
  4. 在同一 `BrowserContext` 新建页面模拟浏览器重开/重载，进入 `slot_1` 后移动端顶栏显示 `淬体境`（不含 V12 后缀），`PauseModal` 显示 `淬体境·一重`；
  5. 清除 `wdcs_save_slot_6` 保留 `wdcs_save_backup_slot_6` 触发 `RECOVERY_REQUIRED`，`TitleScreen` 恢复按钮文本显示 `祭道深耕` 而非退回裸 `仙帝境`；
  6. 全程 `console.error = 0`、`pageerror = 0`。

### 4. 全仓 `50` 个测试文件隔离回归对比
- 于临时隔离副本 `/tmp/wdcs-harden-test` 运行 `node --import tsx --test src/game/*.test.ts`（`50` 个文件、`22` suites、`559` 项测试）：
  - 首轮无 `docs/` 目录时：`528` 通过 / `31` 失败（多出的 `3` 项为缺 `docs/reports/` 历史 CSV 导致的 `R4-A`、`R1.1 Verification`、`B35-R1-01`）；
  - 复制只读 `docs/` 至 `/tmp/wdcs-harden-test/docs` 后对上述 `3` 项补验：`stage18_3_historical_baseline_integrity.test.ts`（`1/1` PASS）、`stage18_3b1_v2_1_r1_1.test.ts`（`7/7` PASS）及 `B35-R1-01`（PASS）均恢复通过；
  - 剩余 **`28` 项失败与基线 `ac1bbc6` / `Stage-XII-REALM-IMPLEMENT-01-B2` 既有历史 Stage 18.x 失败条目完全一一对应，新增回归为 `0`**。

---

## 五、工作区边界与交付说明

- 历史工作区既有的 `docs/reports/*.csv` 改动与未跟踪历史 `docs/reports/stage18_*` / `realm_boss_*` 目录未纳入本分支暂存与提交。
- `AUD-05` 与 `AUD-07` 按阶段范围要求留待后续 Batch 3/4 处理。
