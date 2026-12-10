# Stage XII-BATCH3-3A4-4-R3｜终局锁定存档读档与导出只读修复实施报告

## 1. 基线核验与分支信息

| 项目 | 核验值 |
| --- | --- |
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 实施分支 | `test/xii-batch3-3a4-4-r3`（从固定源码基线全新创建） |
| 固定源码基线分支 | `test/xii-batch3-3a4-4-r1` |
| 固定源码基线 SHA（父提交） | `0e6c30203470c7cdc4c0d13d775868a353878291` |
| R16 设计冻结提交 | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` |
| 前置审计报告提交（R2-AUDIT-01） | `285306b152b88b6b254f7befc0782c16af2c4dcc` |
| 补充专项审计提交（R2-P2-02-AUDIT-01） | `5f413af3ecaf483283546b9a11ee480da8481664`（本地原提交 `b628ff10b4ef0cf9312693b77124d752570ab1dc`） |
| `origin/main` 基线 SHA | `c795116671eca35e4986c8c38813f89dac7d8079`（未修改、未合并） |
| 实施提交 SHA | 见本报告所在提交（父提交严格为 `0e6c30203470c7cdc4c0d13d775868a353878291`） |

范围遵守核验：
- 未修改任何历史审计报告、历史 CSV 或 R16 冻结规则文件。
- 未修改 `resolveV12AuthoritativeEndingState`、`checkStep2BCrossFieldConsistency`、`commitV12OnlineCorruption100Lock` 等 R16 权威证据判定逻辑。
- 未修改六槽位存档格式、Schema 9、WDCS1 加密格式或未锁定正常存档的进度同步逻辑。

---

## 2. 本阶段修改与新增文件清单

相对固定基线 `0e6c30203470c7cdc4c0d13d775868a353878291` 的全部变更共 7 个文件（5 个源码文件修改 + 1 个专项测试新增 + 1 份实施报告新增）：

1. `src/game/systems/saveSystem.ts`（修改）：调整 `parsePlainSaveJsonDetailed` 终局判定顺序并隔离锁定存档读档同步；使 `exportEncryptedSave` 对锁定存档严格只读；在 `performProtectedResetTransactionWithKeys` 中导入锁定存档时保留原 `modSaves.perfect_zhetian` 桶快照。
2. `src/game/systems/characterAppearanceSystem.ts`（修改）：为 `syncAllWorldLore` 入口增加 `checkGlobalStateMutationAllowed` 领域层门禁。
3. `src/game/systems/daoTreeSystem.ts`（修改）：为 `normalizeDaoTreeState` 增加可选参数 `options?: { preservePersistedTotalPoints?: boolean }`；为 `syncDaoTreePointsForRealm` 增加 `checkGlobalStateMutationAllowed` 门禁。
4. `src/game/systems/titlesSystem.ts`（修改）：为 `syncUnlockedTitles` 增加 `checkGlobalStateMutationAllowed` 门禁。
5. `src/game/systems/leaderboardSystem.ts`（修改）：为 `syncLeaderboardPeakCombatPower` 增加 `checkGlobalStateMutationAllowed` 门禁，锁定存档直接返回既有 `peakCombatPower` 而不写回状态。
6. `src/game/stage_xii_batch3_3a4_4_r3.test.ts`（新增）：覆盖 T01–T08 全部必测场景与递归深度差异分类验证。
7. `docs/reports/Stage-XII-BATCH3-3A4-4-R3.md`（新增）：本实施报告。

---

## 3. 工作包实施详情（R3-A / R3-B / R3-C / R3-D）

### 3.1 R3-A（P1-01：读档终局权威判定前置与世界/剧情同步隔离）
- **问题根因**：原 `parsePlainSaveJsonDetailed` 在执行 `ensureV12BadEndingAuthorityNormalized(merged, now)` 之前，先执行了 `syncAllWorldLore`、8 个卷/子系统同步函数、`syncUnlockedMaps`、Mod 迁移与衍生缓存同步，导致真实 `TERMINAL_LOCKED_WITH_STATE` 存档在读档瞬间被推进剧情旗标、人物阶段、地图、探索与研究状态。
- **修复实现**：
  - 在 `saveSystem.ts` 的 `parsePlainSaveJsonDetailed` 中，先完成纯结构反序列化与无进度副作用字段恢复（禁用 Mod 时的 `data.volume12` 回填与 `merged.leaderboard` 恢复），随即立即执行 `const v12Authority = ensureV12BadEndingAuthorityNormalized(merged, now)`。
  - 当 `v12Authority.isGlobalReadOnly === true` 时：
    - 仅以 `{ preservePersistedTotalPoints: true }` 执行 `normalizeDaoTreeState` 维持结构安全，不重算/不抬高 `daoTree.totalPoints`；
    - 完整跳过 `syncUnlockedTitles`、`normalizeModRealmFreezeState`、`migrateGameStateModSchema`、`syncDaoTreePointsForRealm`、`ensureDaoTreePresets`、`syncAllWorldLore`、V1–V11 全部 8 个卷同步函数、`syncUnlockedMaps` 及 `syncLeaderboardPeakCombatPower`。
  - 在 `characterAppearanceSystem.ts` 的 `syncAllWorldLore` 入口增加 `if (!checkGlobalStateMutationAllowed(state, 'syncAllWorldLore').allowed) return;`，提供领域层兜底防线。
  - 在 `saveSystem.ts` 的 `performProtectedResetTransactionWithKeys` 中，当 `freshAuth.isGlobalReadOnly && toSave.modSaves?.perfect_zhetian?.volume12` 成立时跳过 `snapshotModSaveBucket`，确保跨槽导入锁定存档时保留其原有 `modSaves.perfect_zhetian` 数据，不触发新时间戳写入或状态改写。

### 3.2 R3-B（P1-02：衍生数据与缓存同步隔离）
- **问题根因**：读档与领域调用链路中的 `normalizeDaoTreeState`、`syncDaoTreePointsForRealm`、`syncUnlockedTitles`、`syncLeaderboardPeakCombatPower` 会基于当前境界或战力重算并改写锁定存档的 `daoTree.totalPoints`、`combatBuild.unlockedTitles`、`leaderboard.peakCombatPower`。
- **修复实现**：
  - `daoTreeSystem.ts`：`normalizeDaoTreeState` 支持 `preservePersistedTotalPoints` 选项，锁定存档保持持久化 `totalPoints`；`syncDaoTreePointsForRealm` 入口增加 `checkGlobalStateMutationAllowed` 门禁。
  - `titlesSystem.ts`：`syncUnlockedTitles` 入口增加 `checkGlobalStateMutationAllowed` 门禁。
  - `leaderboardSystem.ts`：`syncLeaderboardPeakCombatPower` 入口增加 `checkGlobalStateMutationAllowed` 门禁，锁定时返回既有峰值（若未定义则为 `0`）且不修改 `state.leaderboard`。

### 3.3 R3-C（P2-01：读档与跨槽导入日志稳定与终局日志保护）
- **问题根因**：因 R3-A 跳过了锁定存档在读档阶段的所有世界/卷/研究/任务同步，连带消除了同步过程中向 `state.logs` 头部插入大量提示日志进而挤掉 `logs[0]` 终局坏结局日志的副作用。
- **修复效果**：重新读档及跨槽导入后，`logs` 长度、内容与顺序保持完全一致，`logs[0]` 始终保持坏结局终局日志（`【结局③ · 侵蚀堕化】...`）。

### 3.4 R3-D（P2-02：非确定性时间改写消除与 `exportEncryptedSave` 严格只读）
- **问题根因**：
  1. `normalizeModRealmFreezeState` 在读档时会使用 `Date.now()` 覆写锁定存档中的 `modRealmFreeze` 字段；
  2. `exportEncryptedSave` 在序列化前会无条件调用 `snapshotModSaveBucket` 并覆写 `lastSavedAt = Date.now()`，导致锁定存档在“仅查看并导出”时也被注入新时间戳并带出变更。
- **修复实现**：
  - 锁定存档读档路径跳过 `normalizeModRealmFreezeState`，保留原持久化 `modRealmFreeze` 值。
  - `exportEncryptedSave` 在深拷贝 `cloned` 后先以非破坏副本执行 `ensureV12BadEndingAuthorityNormalized(structuredClone(cloned), now)` 判定：若 `isGlobalReadOnly === true`，直接对 `cloned` 进行加密序列化，不调用 `snapshotModSaveBucket`，不覆写 `lastSavedAt`，不修改入参内存对象，也不触发任何 `localStorage` 写入。
  - 未锁定正常存档保持原有 `snapshotModSaveBucket` 与 `lastSavedAt` 更新逻辑不变。

---

## 4. 锁定存档读档深度差异前后对比（Before vs After）

基于 `Stage-XII-BATCH3-3A4-4-R2-P2-02-AUDIT-01.md` 实测基线与 R3 修复后全字段递归深度比较（`diffDeep`）对比：

| 对比维度 | 修复前（R2-P2-02 审计基线） | 修复后（R3 实测） |
| --- | --- | --- |
| 标准真实锁定存档单次读档（`A → D`） | 存在 `UNEXPECTED_PROGRESS_MUTATION`、`DERIVED_CACHE_ONLY`、`LOG_ONLY`、`MIGRATION_COMPATIBILITY` 多项变异（含 `plotFlags`、`characterStages`、`daoTree.totalPoints`、`unlockedTitles`、`peakCombatPower`、`logs`、`modRealmFreeze`） | **0 项递归差异**（6 类差异全部为 `0`） |
| 含未同步 V2/V4/V6 旗标的锁定存档读档（`A → D`） | 触发大量世界/卷同步推进与日志注入 | **0 项递归差异** |
| 即时导出（`D → exportEncryptedSave → E_raw`） | 带出读档变异并覆写 `lastSavedAt` 与 `modSaves.perfect_zhetian.savedAt/updatedAt` | **0 项递归差异**（`A === D === E_raw`），内存对象无变更，`localStorage` 0 次写入 |
| 导出 → 导入新槽位（`slot_2`）→ 再次读档 | 触发第二波级联增长（如 `char_sky_horn_ant` 等进度字段继续变更） | **0 项非预期/级联差异**（仅含槽位导入预期元数据 `saveId`、`lastSavedAt`、`autoSaveMeta.lastAutoSavedAt`、`autoSaveMeta.saveCount`），终局状态 `TERMINAL_LOCKED_WITH_STATE` 完好保留 |
| 全量 6 个正式读档/解析/导入入口 | 部分入口会触发世界同步或衍生字段改写 | 6 个入口（`loadSaveSlot`、`inspectSaveSlot`、`inspectRawSavePayload`、`importEncryptedSave`、`parseSaveJson`、`inspectAndLoadSaveFromStorage`）均为 **0 项递归差异** |

---

## 5. 专项测试结果（T01–T08）

测试文件：`src/game/stage_xii_batch3_3a4_4_r3.test.ts`
执行命令：`node --import tsx --test src/game/stage_xii_batch3_3a4_4_r3.test.ts`
结果：**8/8 PASS（0 fail）**

| 用例编号 | 验证目标 | 实测结果 |
| --- | --- | --- |
| T01 | 标准真实 `TERMINAL_LOCKED_WITH_STATE` 锁定存档读档递归深度比对（`A → D`） | **PASS**（0 项递归差异，全部 6 个分类计数为 0） |
| T02 | 含未同步 V2/V4/V6 剧情旗标的锁定存档读档，验证世界/卷/地图同步完全隔离 | **PASS**（0 项递归差异） |
| T03 | 衍生数据（`daoTree.totalPoints`、`combatBuild.unlockedTitles`、`leaderboard.peakCombatPower`）在读档及直接调用领域同步 API 后均保持不变 | **PASS**（0 项递归差异） |
| T04 | `logs` 数组长度/顺序稳定，`logs[0]` 终局坏结局日志未被挤出，R16 权威证据完好 | **PASS**（0 项差异，`logs[0]` 保持 `【结局③ · 侵蚀堕化】...`） |
| T05 | 锁定存档即时调用 `exportEncryptedSave` 严格只读（内存零修改、存储零写入、导出解码与原存档 `A` 零差异） | **PASS**（0 项递归差异，0 次 `localStorage` 写入） |
| T06 | 锁定存档导出 → `importEncryptedSave` / `importEncryptedSaveIntoSlot('slot_2')` → 再次 `loadSaveSlot('slot_2')` 零级联增长 | **PASS**（`importEncryptedSave` 0 差异；`slot_2` 仅含槽位导入元数据，无 `char_sky_horn_ant` 等任何级联变异） |
| T07 | 正常未锁定存档回归验证（道树点数、飞升旗标、人物阶段、十凶资格、战力峰值、境界冻结及正常导出时间戳刷新） | **PASS**（`daoTree.totalPoints=465`、`flag_ascended_immortal_emperor`、`char_xuanji_daoist=5`、`tenFiends.qualified=true`、`peakCombatPower>1000`、`realmFreeze.status='frozen_enabled'`，导出正常更新时间戳） |
| T08 | 全部 6 个正式读档/解析/导入入口一致性验证 | **PASS**（6 个入口全部 0 项递归差异） |

---

## 6. 正常存档回归与导出–导入–再读档验证摘要

- **正常未锁定存档回归**：T07 及全部既有 Stage XI/XII、存档安全与历史基线测试均通过，确认未锁定存档在读档时仍完整执行道树点数同步、称号解锁、世界/卷同步、地图解锁、战力峰值更新、境界冻结归一化及导出时间戳刷新。
- **锁定存档导出–导入–再读档**：T05 与 T06 验证锁定存档在“加载 → 即时导出 → 跨槽导入 → 再次加载”完整闭环中不产生任何游戏进度变异或第二波级联增长，且 `TERMINAL_LOCKED_WITH_STATE` 与 R16 结构化锁证保持一致。

---

## 7. 构建、类型检查与全量回归测试结果

| 检查项 | 执行命令 | 结果 | 说明 |
| --- | --- | --- | --- |
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS** | 退出码 `0`，0 个类型错误 |
| R3 专项测试 | `node --import tsx --test src/game/stage_xii_batch3_3a4_4_r3.test.ts` | **PASS** | **8/8 PASS** |
| R1 专项回归 | `node --import tsx --test src/game/stage_xii_batch3_3a4_4_r1.test.ts` | **PASS** | **6/6 PASS** |
| 3A4 坏结局核心套件 | `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | **PASS** | **26/26 PASS** |
| Stage XI.17 & Stage XII 全量回归 | `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | **PASS** | **34 suites, 300/300 PASS**（含新增 R3） |
| 存档安全套件 | `npm run test:save-safety` | **PASS** | **17/17 PASS** |
| 历史基线守卫 | `npm run test:historical-baselines` | **PASS** | **1/1 PASS** |
| 全量测试套件 | `npm test` | **377 pass / 28 fail**（共 405 项） | 与基线 `0e6c30203470c7cdc4c0d13d775868a353878291` 对照运行结果完全一致（**0 项新增失败**，详见第 8 节） |
| 前端打包构建 | `npm run build` (`vite build`) | **环境受限（未完成）** | 当前容器仅安装 `Node.js v18.20.4`，而项目依赖 `vite@8.3.0` / `rolldown` 需要 `Node.js 20.12+` 提供的 `node:util` `styleText`。此为运行环境版本限制，**不记为 PASS**，需在 Node 20.12+ 环境复验。 |

---

## 8. `npm test` 历史 28 项失败基线对照

为排除 R3 变更引入回归，在独立临时 worktree 检出固定源码基线 `0e6c30203470c7cdc4c0d13d775868a353878291` 执行相同 `npm test`（验证后已清理临时 worktree）：

- **固定基线 `0e6c30203470c7cdc4c0d13d775868a353878291`**：405 项测试，**377 pass / 28 fail**。
- **R3 分支 `test/xii-batch3-3a4-4-r3`**：405 项测试，**377 pass / 28 fail**。
- **差异**：**0 项新增失败**。28 项既有失败完全相同，均为 Stage 18.1–18.3 历史数值/战斗回归项：
  - `test:current-gates`（13 项）：`Ascension Gear Chain 4`、`Stage 18.1 Test 7`、`Stage 18.2 Tests 9/10/11`、`Stage 18.3-A P1 Test 4`、`Stage 18.3-B-1 B1-1 Test 3`、`B1-2 Tests 4/5/6`、`Supplement Test 7`、`B35-R2-04`、`R4-GATE-06`。
  - `test:historical-replay`（15 项）：`Stage 18.3-B-1-V2`（Tasks C/D/F&G/H&I）、`V2.1`、`R1-LEDGER`、`B32-PARITY-01`、`B33-T8`、`B34-T4/T5&T6`、`B35-PHASE5/6`、`B35-R1.1-01`、`B35-R1-02/03`。

---

## 9. 剩余风险与缺陷统计

| 严重级别 | 数量 | 说明 |
| --- | --- | --- |
| P0 | `0` | 无 |
| P1 | `0` | R2-P2-02 审计确认的 P1-01、P1-02 已全部修复并由 T01–T03、T06、T08 闭环验证 |
| P2 | `0` | R2-P2-02 审计确认的 P2-01、P2-02 已全部修复并由 T04、T05 闭环验证 |
| P3 | `0` | 无 |

唯一非代码类环境说明：本容器 `Node.js v18.20.4` 无法执行 `vite@8.3.0` 的 `npm run build`（需 Node 20.12+），已通过 `tsc --noEmit`（`npm run lint`）完整验证类型与模块引用无误，建议在 Node 20.12+ CI 或复审环境中补跑一次 `npm run build`。

---

## 10. R16 全局只读语义满足性结论

1. 真实 `TERMINAL_LOCKED_WITH_STATE` 终局锁定存档在 6 个正式读档/解析/导入入口中均先完成 R16 权威判定，不再触发任何 V1–V12 剧情、人物阶段、地图、研究、道树、称号、战力峰值、日志或境界冻结时间变异（递归深度差异为 `0`）。
2. 锁定存档即时导出（`exportEncryptedSave`）严格只读，不改写内存对象、不写 `localStorage`、不覆写 `lastSavedAt` 或 `modSaves.perfect_zhetian` 时间戳，且跨槽导入再读档无第二波级联增长。
3. 正常未锁定存档的读档、同步与导出行为保持完整兼容。
4. 综合判定：**PASS**（满足 R16 全局只读语义，具备提交独立复审条件）。
