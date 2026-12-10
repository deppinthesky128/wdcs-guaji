# Stage XII-BATCH3-3A4-4-R2-P2-02｜锁定存档读档副作用专项补充审计报告

## 1. 固定基线与 Git 证据

| 项目 | 固定要求 | 实际核验结果 | 状态 |
|---|---|---|---|
| 仓库 | `https://github.com/deppinthesky128/wdcs-guaji` | `https://github.com/deppinthesky128/wdcs-guaji` | PASS |
| 固定源码分支 | `test/xii-batch3-3a4-4-r1` | `origin/test/xii-batch3-3a4-4-r1` | PASS |
| 固定源码提交（本轮审计对象） | `0e6c30203470c7cdc4c0d13d775868a353878291` | `0e6c30203470c7cdc4c0d13d775868a353878291` | PASS |
| 前置审计报告 | `docs/reports/Stage-XII-BATCH3-3A4-4-R2-AUDIT-01.md` | 对应 `origin/test/xii-batch3-3a4-4-r2-audit-01` | PASS |
| 前置审计提交 | `285306b152b88b6b254f7befc0782c16af2c4dcc` | `285306b152b88b6b254f7befc0782c16af2c4dcc` | PASS |
| R16 设计冻结提交 | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` | 仓库对象验证存在（`commit`） | PASS |
| `main` 基线 | `c795116671eca35e4986c8c38813f89dac7d8079` | `origin/main` = `c795116671eca35e4986c8c38813f89dac7d8079`（未改动） | PASS |
| 独立审计分支 | `test/xii-batch3-3a4-4-r2-p2-02-audit-01` | 直接基于 `0e6c30203470c7cdc4c0d13d775868a353878291` 创建 | PASS |

**严格只读约束核验**：
- 本轮未修改任何生产源码、测试文件、配置、存档 Schema、CSV 或历史报告。
- 临时审计脚本放于仓库外 `/tmp/audit_p2_02.ts`，执行完毕后已立即删除，未进入仓库或提交。
- 相对固定源码提交 `0e6c30203470c7cdc4c0d13d775868a353878291`，本分支唯一新增文件为 `docs/reports/Stage-XII-BATCH3-3A4-4-R2-P2-02-AUDIT-01.md`。

## 2. AUDIT-A｜真实锁定档夹具生成过程

为排除单一场景偏差，本轮使用真实生产链路构造了 3 组真实 `TERMINAL_LOCKED_WITH_STATE` 锁定档（均经由 `createInitialGameState` → `toggleModPack('perfect_zhetian', true)` → `enterVolume12` → `trySaveGameToSlot` 初始落盘 → `settleV12CorruptionExposure(s, 3600, VOLUME12_ALL_MAP_IDS[0], { now: 1760000000000, isOffline: false })` 真实在线侵蚀 `95 → 100` 触发坏结局 → `trySaveGameToSlot` 终局落盘 → `loadSaveSlot('slot_1', T_LOAD)` 重新读取）：

| 夹具编号 | 场景说明 | 样本 `saveId` | 存档版本 | Mod 状态 | 终局证据（`badEndingEvidence`） | 终局标志与 `terminalLock` 键 | 重读结果 |
|---|---|---|---|---|---|---|---|
| **1A** | 标准真实锁定档（与 `stage_xii_batch3_3a4_4_r1.test.ts` 同构，无额外手工预同步） | `save_mxh6yag9_2_6saxqs` | `2` | `perfect_zhetian: enabled = true` | `kind: 'online_corruption_100'`, `corruptionAtTrigger: 100`, `triggerMapId: 'xii_m01_wan_hun_ferry'`, `triggeredAt: 1760000000000` | `endingReached: 'corruption_ending'`, `endingLocked: true`, `terminalLock` 键已落盘 | `TERMINAL_LOCKED_WITH_STATE` |
| **1B** | 锁定前已执行完整 `syncAllWorldLore` 的真实锁定档（模拟曾正常读档/保存后再触发坏结局） | `save_mxh6yaw3_lm_1drdpi` | `2` | `perfect_zhetian: enabled = true` | 同上（真实在线侵蚀 100 签发） | 同上 | `TERMINAL_LOCKED_WITH_STATE` |
| **1C** | 锁定前合法持有未同步 V2/V4/V6 旗标与入卷记录的真实锁定档（用于验证 AUDIT-C 第 7 问与导出重导级联） | `save_mxh6yb8h_122_a4479d` | `2` | `perfect_zhetian: enabled = true` | 同上（真实在线侵蚀 100 签发） | 同上 | `TERMINAL_LOCKED_WITH_STATE` |

确认三组夹具均非手工拼装 `endingLocked: true` 对象，均包含完整结构化终局锁证、独立 `terminalLock` 存储键及终局日志 `【结局③ · 侵蚀堕化】在线侵蚀达到 100，触发不可逆终极坏结局，当前存档已永久进入全局只读终局态。`（落盘时位于 `logs[0]`）。

## 3. AUDIT-B｜读档各阶段完整状态深度比较

说明：生产代码中 `inspectAndLoadSaveFromStorage` / `inspectSaveSlot` / `loadSaveSlot` 的读档解码与归一化核心实现为 `src/game/systems/saveSystem.ts:755-1171` 的 `parsePlainSaveJsonDetailed`（含 L1095-1161 归一化链）。以下在 4 个检查点执行全字段递归深度比较：
- **A**：存储原始主档 `primary` 解密解码完成后、归一化之前。
- **B**：`syncAllWorldLore`（`saveSystem.ts:1105`）执行完成后。
- **C**：`ensureV12BadEndingAuthorityNormalized`（`saveSystem.ts:1136`）执行完成后。
- **D**：整个读档流程 `loadSaveSlot` 最终返回 `GameState` 时（含 L1095-1102 前置归一化及 L1160 `syncLeaderboardPeakCombatPower`）。

### 3.1 夹具 1A（标准真实锁定档）完整差异路径

| 阶段 | 差异字段路径 | 变化前 → 变化后 | 触发函数（源码位置） | 差异分类 |
|---|---|---|---|---|
| **A → B** | `$.lore.plotFlags`（`[3..7]`，长度 `3 → 8`） | 新增 5 个剧情里程碑旗标：`flag_entered_immortal_stage`、`flag_reached_deity_transformation`、`flag_ascended_true_immortal`、`flag_ascended_immortal_king`、`flag_ascended_immortal_emperor` | `syncPlotMilestones` (`plotProgressSystem.ts:16`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **A → B** | `$.lore.characterStages`（4 个角色） | 新增 `char_xuanji_daoist: 5`、`char_v8_burial_guide_moyuan: 1`、`char_v8_city_archivist_qingheng: 1`、`char_v8_city_mentor_yunlan: 1` | `syncCharacterReveals` (`characterRevealSystem.ts:63`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **A → B** | `$.logs`（长度 `22 → 26`，`[0..3]` 插入、`[4..25]` 整体后移） | 头部插入 4 条 `古史异闻收录` 日志；原 `logs[0]` 坏结局终局日志被挤至 `logs[4]` | `syncCharacterReveals` → `appendLog` (`questSystem.ts:105`) | `LOG_ONLY` |
| **A → B** | `$.modSaves.perfect_zhetian.lore.plotFlags` & `characterStages` | 同步写入上述新增 5 个旗标与 4 个角色阶段 | `snapshotModSaveBucket` (`characterAppearanceSystem.ts:90`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **B → C** | 无新增差异（`0` 项） | `syncVolume12Progress` 入口已有 `isGlobalReadOnly` 短路；`ensureV12BadEndingAuthorityNormalized` 对合法锁定档幂等 | `ensureV12BadEndingAuthorityNormalized` (`saveSystem.ts:1136`) | — |
| **C → D** | `$.daoTree.totalPoints` | `1 → 465`（直接新增 464 点道树可用点数） | `syncDaoTreePointsForRealm` (`saveSystem.ts:1101`, `daoTreeSystem.ts:202`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **C → D** | `$.leaderboard.peakCombatPower` | `459 → 2294560000005523` | `syncLeaderboardPeakCombatPower` (`saveSystem.ts:1160`, `leaderboardSystem.ts:94`) | `DERIVED_CACHE_ONLY` |
| **C → D** | `$.modConfig.installedMods.perfect_zhetian.realmFreeze` | `status: "unfrozen" → "frozen_enabled"`；新增 `frozenAtRealmIndex: 29`、`frozenAtTimestamp: Date.now()`（非确定性真实时钟） | `normalizeModRealmFreezeState` (`saveSystem.ts:1099`, `modSystem.ts:186`) | `MIGRATION_COMPATIBILITY`（含非确定性时间戳副作用） |

### 3.2 夹具 1B（锁定前已完整预同步）完整差异路径

| 阶段 | 差异字段路径 | 变化前 → 变化后 | 触发函数 | 差异分类 |
|---|---|---|---|---|
| **A → B** | 无（`0` 项） | — | — | — |
| **B → C** | 无（`0` 项） | — | — | — |
| **C → D** | `$.daoTree.totalPoints` | `1 → 465` | `syncDaoTreePointsForRealm` (`saveSystem.ts:1101`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **C → D** | `$.modConfig.installedMods.perfect_zhetian.realmFreeze` | `status: "unfrozen" → "frozen_enabled"`、`frozenAtRealmIndex: 29`、`frozenAtTimestamp: Date.now()` | `normalizeModRealmFreezeState` (`saveSystem.ts:1099`) | `MIGRATION_COMPATIBILITY` |

### 3.3 夹具 1C（合法持有未同步 V2/V4/V6 旗标的锁定档）完整差异路径

| 阶段 | 差异字段路径 | 变化前 → 变化后 | 触发函数 | 差异分类 |
|---|---|---|---|---|
| **A → B** | `$.unlockedMaps`（长度 `18 → 20`） | 新增 `"upper_ascension_gate"`、`"v6_royal_ancestral_ruins"`（**直接绕过** `syncUnlockedMaps` 全局只读门禁） | `syncUpperRealmProgress` (`upperRealmSystem.ts:321`)、`syncExoticRealmProgress` → `unlockMapSafely` (`exoticRealmSystem.ts:1336`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **A → B** | `$.exploration.discoveredMaps`（长度 `14 → 16`） | 新增 `"upper_ascension_gate"`、`"v6_royal_ancestral_ruins"` | 同上 | `UNEXPECTED_PROGRESS_MUTATION` |
| **A → B** | `$.lore.plotFlags`（长度 `11 → 12`） | 新增 `"flag_v4_upper_realm_entered"` | `syncUpperRealmProgress` → `grantPlotFlag` (`upperRealmSystem.ts:312`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **A → B** | `$.tenFiends.qualified` | `false → true`（解锁十凶传承殿正式探索资格） | `syncTenFiendsProgress` (`tenFiendsSystem.ts:93`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **A → B** | `$.upperRealm.discoveredProvinces`（长度 `0 → 1`） | 新增 `"upper_ascension_gate"` | `syncUpperRealmProgress` (`upperRealmSystem.ts:327`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **A → B** | `$.modSaves.perfect_zhetian.*`（`unlockedModMaps`、`exploration.discoveredMaps`、`lore.plotFlags`、`tenFiends.qualified`、`upperRealm.discoveredProvinces`） | 全部同步写入上述新增进度 | `snapshotModSaveBucket` (`characterAppearanceSystem.ts:185`) | `UNEXPECTED_PROGRESS_MUTATION` |
| **B → C** | 无（`0` 项） | — | — | — |
| **C → D** | `$.daoTree.totalPoints` & `$.modConfig...realmFreeze` | 同 1B（`1 → 465`、`unfrozen → frozen_enabled`） | `syncDaoTreePointsForRealm` / `normalizeModRealmFreezeState` | `UNEXPECTED_PROGRESS_MUTATION` / `MIGRATION_COMPATIBILITY` |

其余未列出的 `GameState` 字段（`volume12`、`quests`、`talents`、`inventory`、`equipment`、`cultivation`、`achievements`、`pets`、`stats`、`combat`、`activity` 等）在三组夹具的 A→D 递归比较中均保持 **0 差异**。

## 4. AUDIT-C｜`syncAllWorldLore` 全部 16 个子函数逐项核验

`syncAllWorldLore`（`src/game/systems/characterAppearanceSystem.ts:192-214`）按顺序调用 16 个函数（`syncUnlockedMaps` 被调用 2 次）；`saveSystem.ts:1106-1113` 随后又重复调用其中 8 个卷进度同步函数。下表逐项回答全部 7 项审计问题：

| 子函数（源码位置） | 1. 直接修改 `GameState`? | 2. 修改的具体字段 | 3. 能否新增地图/时代/任务/角色/成就/称号等进度? | 4. 能否改 V12 终局/道痕/研究/祭坛/十祖? | 5. 能否改 `modSaves`? | 6. 本次夹具是否实际变化? | 7. 其他合法锁定档会否触发? |
|---|---|---|---|---|---|---|---|
| `syncPlotMilestones` (`plotProgressSystem.ts:16`) | 是（无门禁） | `lore.plotFlags` | 是（新增 7 类剧情里程碑旗标） | 否（不改 `volume12`） | 间接（经 `snapshotModSaveBucket`） | **是**（1A 新增 5 旗标） | **是** |
| `syncUnlockedMaps` (`questSystem.ts:327`) | 有门禁（锁定态短路） | `unlockedMaps`、`exploration.discoveredMaps`、`logs`、`quests` | 锁定态被 `checkGlobalStateMutationAllowed` 拦截 | 否 | 否 | 否 | 否（受门禁保护） |
| `syncUnlockedEras` (`timelineUnlockSystem.ts:15`) | 是（无门禁） | `lore.unlockedEras`、`logs` | **是**（可新增纪元星图解锁 + 写入 `logs`） | 否 | 间接 | 否（夹具仅含基础纪元） | **是**（满足纪元门禁但未同步的锁定档） |
| `syncCharacterReveals` (`characterRevealSystem.ts:63`) | 是（无门禁） | `lore.characterStages`、`logs` | **是**（推进古史人物揭示阶数至 1–5 阶 + 写日志） | 否 | 间接 | **是**（1A 新增 4 角色 + 4 日志；1C 重导新增 `char_sky_horn_ant` + 1 日志） | **是** |
| `syncTenFiendsProgress` (`tenFiendsSystem.ts:79`) | 是（无门禁） | `tenFiends.*`、`combatBuild.unlockedTitles`、`combatBuild.activeTitle` | **是**（解锁十凶资格、鲲鹏 1/2 阶、专属称号 `KUNPENG_INHERITOR_TITLE`） | 否 | 间接 | **是**（1C：`tenFiends.qualified: false → true`） | **是**（含授予称号） |
| `syncVirtualGodZones` (`virtualGodRealmSystem.ts:255`) | 是（无门禁） | `virtualGodRealm.unlockedZones` | **是**（按境界/试炼/旗标新增虚神界解锁区域） | 否 | 间接 | 否 | **是** |
| `syncUpperRealmProgress` (`upperRealmSystem.ts:306`) | 是（无门禁） | `lore.plotFlags`、`unlockedMaps`、`exploration.discoveredMaps`、`upperRealm.discoveredProvinces`、`caoYushengReincarnationClues`、`academy.rankIndex` | **是**（绕过 `syncUnlockedMaps` 直接解锁 V4 地图、提升书院品阶、补发旗标） | 否 | 间接 | **是**（1C 解锁 `upper_ascension_gate` + 旗标） | **是** |
| `syncNineHeavensProgress` (`nineHeavensSystem.ts:1401`) | 是（无门禁） | `nineHeavens.imperialPassQualified`、`originalImperialCityExplorationPct`、`volume6GatewayUnlocked`、`sinBloodTruthStage`、`lore.plotFlags` | **是**（解锁 V6 入口旗标、推进罪血真相阶数） | 否 | 间接 | 否（夹具未入 V5） | **是**（已入 V5 的锁定档） |
| `syncExoticRealmProgress` (`exoticRealmSystem.ts:1329`) | 是（无门禁） | `unlockedMaps`、`exploration.discoveredMaps`、`exoticRealm.volume7PreludeUnlocked`、`identityStatus` | **是**（经 `unlockMapSafely` 直接解锁 V6 地图与 V7 前奏） | 否 | 间接 | **是**（1C 解锁 `v6_royal_ancestral_ruins`） | **是** |
| `syncBorderWarProgress` (`borderWarSystem.ts:1401`) | 是（无门禁） | `borderWar.frontlineStability`、`battlefieldStatus`、`volume8PreludeUnlocked` | **是**（解锁 V8 前奏、改写战线状态） | 否 | 间接 | 否（夹具未入 V7） | **是**（已入 V7 的锁定档） |
| `syncImmortalDomainProgress` (`immortalDomainSystem.ts:1363`) | 是（无门禁） | `immortalDomain.fullSeaOfRealmsSealed`、`ultimateAncientLandSealed`、`unlockedMaps`、`exploration.discoveredMaps` | **是**（经 `unlockV8MapSafely` 直接解锁 V8 仙域/葬土/长生路地图） | 否 | 间接 | 否（夹具未入 V8） | **是**（已入 V8 的锁定档） |
| `syncSeaOfRealmsProgress` (`seaVoyageSystem.ts:1196`) | 是（无门禁） | `seaOfRealms.*Sealed`、`unlockedMaps`、`exploration.discoveredMaps` | **是**（经 `unlockV9MapSafely` 直接解锁 V9 界海航线地图） | 否 | 间接 | 否（夹具未入 V9） | **是**（已入 V9 的锁定档） |
| `syncUltimateAncientLandProgress` (`ultimateAncientLandSystem.ts:1345`) | 是（无门禁） | `ultimateAncientLand.*Sealed`、`unlockedMaps`、`exploration.discoveredMaps` | **是**（经 `unlockV10MapSafely` 直接解锁 V10 终极古地地图） | 否 | 间接 | 否（夹具未入 V10） | **是**（已入 V10 的锁定档） |
| `syncVolume12Progress` (`volume12System.ts:5948`) | 有门禁（L5950-5953 短路） | 无（锁定态直接 `return`） | 否 | **否**（锁定态已短路） | 否 | 否 | 否（受 `ensureV12BadEndingAuthorityNormalized` 短路保护） |
| `syncQuestProgress` (`questSystem.ts:1444`) | 有门禁（L1445-1447 短路） | 无（锁定态直接 `return`） | 否 | 否 | 否 | 否 | 否（受门禁保护） |
| `snapshotModSaveBucket` (`characterAppearanceSystem.ts:90`) | **是（直接覆写主状态）** | `state.talents`（经 `ensureTalentsState`）、**直接覆写 `state.modSaves[modId] = bucket`** | 将上述所有未门禁子函数在内存中新增的地图、旗标、角色、十凶、上界等进度全部固化进 `modSaves.perfect_zhetian` | 会重克隆 `volume12` 并写入桶（不破坏有效锁证，但更新桶内 `savedAt`/`updatedAt`） | **是（直接覆写 `state.modSaves.perfect_zhetian`）** | **是**（1A、1C 均被同步污染） | **是** |

**`snapshotModSaveBucket` 专项结论**：它**不是**纯只读快照生成器——该函数在第 105 行调用 `ensureTalentsState(state)`，并在第 184-185 行直接执行 `state.modSaves[modId] = bucket`，反向覆写主状态中的 Mod 存档桶，把读档期间 `syncAllWorldLore` 产生的全部未门禁进度变化固化到 `state.modSaves.perfect_zhetian` 中。

## 5. AUDIT-D｜即时导出一致性核验

对三组真实锁定档执行：原始持久化档解码（`A`）→ 正式读档（`D`）→ 零游戏操作 → 立即调用正式导出 `exportEncryptedSave(D, T_EXPORT)`（`E_raw`）→ 重新导入 `importEncryptedSave`（`F_reimported`）及跨槽导入 `importEncryptedSaveIntoSlot('slot_2', token)` + 重读 `loadSaveSlot('slot_2')`（`slot2Load`）：

1. **即时导出是否包含读档新增的 4 条古史异闻日志？**
   **是。** 在 1A 中，`E_raw.logs` 长度由 `22` 变为 `26`，完整包含读档时新增的 4 条 `古史异闻收录` 日志，且原终局日志已从 `logs[0]` 后移至 `logs[4]`。
2. **是否包含其他新增或变化的进度字段？**
   **是。**
   - 1A 导出件携带了新增的 5 个 `lore.plotFlags`、4 个 `lore.characterStages`、`daoTree.totalPoints: 1 → 465`、`leaderboard.peakCombatPower: 459 → 2294560000005523`、`modConfig...realmFreeze` 及同步污染后的 `modSaves.perfect_zhetian`。
   - 1B（即使锁定前已完整预同步）导出件仍携带 `daoTree.totalPoints: 1 → 465` 及 `realmFreeze` 变化。
   - 1C 导出件携带了新增的 2 张已解锁地图（`upper_ascension_gate`、`v6_royal_ancestral_ruins`）、`tenFiends.qualified: false → true`、`upperRealm.discoveredProvinces`、`flag_v4_upper_realm_entered`、`daoTree.totalPoints: 1 → 465` 及同步后的 `modSaves.perfect_zhetian`。
3. **导出本身引入的变化 vs 读档阶段的变化分离**：
   - **读档阶段变化（`A → D`）**：1A 共 101 项（26 项非日志元素 + 75 项日志数组元素偏移）；1B 共 4 项；1C 共 26 项。
   - **导出阶段自身变化（`D → E_raw`）**：`exportEncryptedSave`（`saveSystem.ts:4818-4825`）对克隆体调用 `snapshotModSaveBucket(cloned, 'perfect_zhetian', now)` 并更新 `lastSavedAt: now`，因此固定引入 3 个时间戳变化：`lastSavedAt`、`modSaves.perfect_zhetian.savedAt`、`modSaves.perfect_zhetian.updatedAt`。
4. **导出是否改变终局证据、终局标志或终局历史？是否仍保持 `corruption_ending` 全局只读？**
   - 终局证据（`badEndingEvidence`）、`endingReached: 'corruption_ending'`、`endingLocked: true` 均未受损。
   - 重新导入后 `checkGlobalSaveWriteAccess` 返回 `{ allowed: false, lockedByBadEnding: true, status: 'TERMINAL_LOCKED' }`；导入 `slot_2` 后重读仍为 `TERMINAL_LOCKED_WITH_STATE`。
5. **导出本身是否触发任何持久化写入？**
   **否。** 三组场景在调用 `exportEncryptedSave` 前后，`localStorage` 全部键值对 100% 零变更。
6. **导出结果重新导入或重新读取时，是否会进一步产生变化？**
   **是！存在二次级联进度增长并落盘持久化！**
   - 在 1C 中，第一次读档时 `syncUpperRealmProgress`（排在 `syncCharacterReveals` 之后）新增了 `flag_v4_upper_realm_entered`；当即时导出结果通过 `importEncryptedSave` 或 `importEncryptedSaveIntoSlot('slot_2')` 重新读取时，`syncCharacterReveals` 再次执行并捕获该新旗标，进一步触发**第二波状态增长**：新增 `lore.characterStages.char_sky_horn_ant: 1`、新增第 27 条日志 `古史异闻收录：【金色小蚁 · 神山奇闻】（一阶 · 传闻）`、同步写入 `modSaves.perfect_zhetian`。
   - 且 `importEncryptedSaveIntoSlot('slot_2')` 成功将该已发生多轮进度突变的锁定存档**持久化写入 `slot_2` 磁盘存储**（同时按跨槽导入规则重分配 `saveId`、递增 `autoSaveMeta.saveCount: 1 → 2`）。

## 6. AUDIT-E｜允许变化与禁止变化的边界判定表

| 状态域 | 是否允许读档时变化 | 实测是否变化 | 判定依据与结论 |
|---|---|---|---|
| 终局权威证据（`badEndingEvidence` / 锁证） | 仅允许必要安全归一化 | 否（合法锁定档幂等） | **合规**（R16 终局权威规则） |
| 玩家实际进度（`daoTree.totalPoints`、`tenFiends.qualified`、`lore.plotFlags`、`lore.characterStages`） | **禁止** | **是**（1A/1B/1C 均发生并被导出携带） | **违规（P1）**（违反 R16 全局只读） |
| 地图与时代解锁（`unlockedMaps`、`exploration.discoveredMaps`、`lore.unlockedEras`） | **禁止新增进度** | **是**（1C 新增 2 张地图，绕过 `syncUnlockedMaps` 门禁） | **违规（P1）**（违反 R16 全局只读） |
| 任务与奖励（`quests`、`achievements`、`combatBuild.unlockedTitles`） | **禁止变化** | 夹具未触发，但 `syncUnlockedTitles`/`syncTenFiendsProgress` 无门禁可授予称号 | **违规风险（P1）** |
| 研究、道痕、祭坛（`volume12.*`） | **禁止变化** | 否（`syncVolume12Progress` 已短路） | **合规** |
| 装备、物品、资源（`inventory`、`equipment`、`copper`） | **禁止变化** | 否 | **合规** |
| 日志（`logs`） | 不应因普通读档产生非必要变化 | **是**（1A 新增 4 条、1C 重导再增 1 条，挤占 `logs[0]` 终局日志） | **违规（P2）**（破坏只读语义与导出一致性） |
| 纯派生缓存（`leaderboard.peakCombatPower`） | 可有条件接受（不改变进度） | **是**（1A 变化且被导出携带） | **需收紧（P1/P2 关联）**：锁定档不应再刷新峰值战力记录 |
| Mod 冻结与导出元数据（`modConfig...realmFreeze`、`lastSavedAt`、`modSaves.*.savedAt`） | 仅限确定性必要迁移 | **是**（`realmFreeze` 用 `Date.now()` 非确定性写入） | **不规范（P2）** |

## 7. AUDIT-F｜回归测试结果与环境限制

### 7.1 本轮实际运行结果（均基于固定源码基线 `0e6c30203470c7cdc4c0d13d775868a353878291`）

| 命令 | 退出码 | 结果摘要 | 归类 |
|---|---|---|---|
| `npm run lint` (`tsc --noEmit`) | `0` | 0 TypeScript 错误 | 本轮实测 PASS |
| `node --import tsx --test src/game/stage_xii_batch3_3a4_4_r1.test.ts` | `0` | 1 suite，**6/6 PASS** | 本轮实测 PASS |
| `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | `0` | 4 suites，**26/26 PASS** | 本轮实测 PASS |
| `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | `0` | 33 suites，**292/292 PASS** | 本轮实测 PASS |
| `npm run test:save-safety` (`stage18_6b0_save_safety.test.ts` + `stage18_8_six_slot_saves.test.ts`) | `0` | 2 suites，**17/17 PASS** | 本轮实测 PASS |

### 7.2 环境限制与未运行项
- **`npm run build`（`vite build`）**：退出码 `1`，失败原因为当前容器运行环境为 `Node.js v18.20.4`，而 `vite@8.3.0` 依赖的 `rolldown` 导入了 Node 20.12+ 才提供的 `node:util` `styleText`（`SyntaxError: The requested module 'node:util' does not provide an export named 'styleText'`）。属**环境限制导致未完成构建**，非源码缺陷，不计作 PASS。
- **`npm test`（其余历史平衡/数值重放长套件）**：本轮聚焦读档与 V11/V12/存档安全回归，未运行完整历史数值重放套件，不计作 PASS。
- **固定基线已有失败 / 本轮新增失败**：在已运行的 341 个用例中均为 `0`。

## 8. P0–P3 问题清单

- **P0**：0 项（终局证据未被破坏，锁定档无法通过读档或导出重导恢复为可游玩态）。
- **P1（2 项）**：
  - **P1-01（`saveSystem.ts:1104-1136` + `characterAppearanceSystem.ts:192-214`）**：`parsePlainSaveJsonDetailed` 在调用 `ensureV12BadEndingAuthorityNormalized` 之前先执行 `syncAllWorldLore` 及 8 个独立卷同步函数。其中 13/16 个子函数（含 `syncPlotMilestones`、`syncUnlockedEras`、`syncCharacterReveals`、`syncTenFiendsProgress`、`syncVirtualGodZones`、`syncUpperRealmProgress`、`syncNineHeavensProgress`、`syncExoticRealmProgress`、`syncBorderWarProgress`、`syncImmortalDomainProgress`、`syncSeaOfRealmsProgress`、`syncUltimateAncientLandProgress`、`snapshotModSaveBucket`）无全局只读门禁。实测证明：真实 `TERMINAL_LOCKED_WITH_STATE` 存档重读后会直接修改内存中的实际游戏进度（新增 `unlockedMaps`、`exploration.discoveredMaps`、`tenFiends.qualified`、`upperRealm.discoveredProvinces`、`lore.plotFlags`、`lore.characterStages` 并覆写 `modSaves.perfect_zhetian`）；即时导出会完整带出这些变异；导入新槽位不仅将其持久化落盘，还会在 1C 场景触发第二波级联突变（`char_sky_horn_ant` + 新日志）。
  - **P1-02（`saveSystem.ts:1098, 1101, 1160`）**：`parsePlainSaveJsonDetailed` 在终局只读判定前/后无条件执行 `syncDaoTreePointsForRealm(merged)`（实测在 1A/1B/1C 全部三组真实锁定档中均将 `daoTree.totalPoints` 从 `1` 改为 `465`）、`syncUnlockedTitles(merged)`（可授予新称号）及 `syncLeaderboardPeakCombatPower(merged, undefined, now)`（改写峰值战力），所有变化均被即时导出带出并随跨槽导入持久化。
- **P2（2 项）**：
  - **P2-01（`characterRevealSystem.ts:90` / `timelineUnlockSystem.ts:27`）**：读档阶段未门禁的 `syncCharacterReveals` / `syncUnlockedEras` 调用 `appendLog` 向锁定档头部插入日志，使原 `logs[0]` 坏结局终局日志被挤至 `logs[4]`（1C 重导后被挤至 `logs[1]`），破坏只读日志语义与导出一致性。
  - **P2-02（`modSystem.ts:186` + `saveSystem.ts:4818-4825`）**：`normalizeModRealmFreezeState` 在读档时使用非确定性 `Date.now()` 写入 `realmFreeze.frozenAtTimestamp`；`exportEncryptedSave` 对锁定档导出时调用 `snapshotModSaveBucket` 并刷新 `lastSavedAt` / `savedAt` / `updatedAt`（若需严格导出只读快照，可考虑对终局锁定档保留原始时间戳）。
- **P3**：0 项。

## 9. 最终裁决

**最终裁决：`FAIL`**（`P0 = 0`，`P1 = 2`，`P2 = 2`，`P3 = 0`）。

**裁决理由**：虽然 `guardedSaveGameToSlot` 阻止了向原锁定槽位写回，且终局锁证本身未被破坏，但 R16 全局只读语义在**读档内存态**与**即时导出/重导持久化链路**中**未成立**：真实锁定档在零游戏操作重读后，内存状态发生了 `daoTree.totalPoints`（`1 → 465`）、`unlockedMaps`（新增 2 图）、`tenFiends.qualified`、`lore.plotFlags`、`lore.characterStages`、`modSaves.perfect_zhetian` 及 `logs` 等实际进度与日志变异，并被正式导出链路完整带出，在导入其他槽位时落盘持久化甚至产生二次级联增长。按本轮裁决标准，存在明确可复现的 P1 缺陷，必须裁定为 **`FAIL`**。

## 10. 最小修复边界建议（仅供后续定向修复参考，本轮不实施）

在不改动 R16 终局权威规则、不改写存档 Schema 与持久化协议的前提下，建议最小修复边界如下：
1. **提前终局权威判定（`src/game/systems/saveSystem.ts` `parsePlainSaveJsonDetailed`）**：
   - 在完成基础结构拷贝与 `data.volume12` 禁用态兜底恢复后，**最先**执行 `ensureV12BadEndingAuthorityNormalized(merged, now)`（仅保留必要的结构化反序列化与安全清洗，如 `sanitizePlayerAttributes` / `normalizePetsState`）。
   - 若 `norm.isGlobalReadOnly === true`（已确认处于 `corruption_ending` 全局只读终局态），**直接跳过**所有进度推导与写副作用同步函数：`syncUnlockedTitles`、`normalizeModRealmFreezeState`（或仅在未冻结时使用确定性 `now` 且不覆盖已锁定状态）、`syncDaoTreePointsForRealm`、`syncAllWorldLore`、`syncTenFiendsProgress`、`syncNineHeavensProgress`、`syncExoticRealmProgress`、`syncBorderWarProgress`、`syncImmortalDomainProgress`、`syncSeaOfRealmsProgress`、`syncUltimateAncientLandProgress`、`syncVolume12Progress`、`syncUnlockedMaps`、`syncLeaderboardPeakCombatPower`。
2. **领域层纵深防御（可选但推荐）**：
   - 在 `syncAllWorldLore` 入口增加 `if (!checkGlobalStateMutationAllowed(state, '同步纪元古史进度').allowed) return;`，防止任何其他路径对锁定档误调 `syncAllWorldLore`。
3. **导出链路只读保护（`saveSystem.ts:4805` `exportEncryptedSave`）**：
   - 若 `checkGlobalSaveWriteAccess(cloned, now, '导出存档').lockedByBadEnding` 为真，跳过 `snapshotModSaveBucket` 重写，直接序列化只读状态（或明确仅更新导出元字段而不改写 `modSaves` 业务桶）。
4. **新增专项回归测试**：
   - 覆盖真实锁定档（含 1A / 1B / 1C）`loadSaveSlot` 前后全字段深度相等、`exportEncryptedSave` 不含新增进度/日志、以及 `importEncryptedSaveIntoSlot` 重导零级联增长。
