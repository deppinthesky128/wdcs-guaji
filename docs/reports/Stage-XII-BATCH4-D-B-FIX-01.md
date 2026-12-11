# Stage XII-BATCH4-D-B-FIX-01｜共鸣印刻无证据克隆路径 Fail-Closed 修复报告

> 实施分支：`test/xii-batch4-d-b-fix-01`  
> 父分支 / 父提交：`test/xii-batch4-d-b` / `0136d8d6219050000c344b0047a4f5733b6a5635`  
> `main` 基线（未修改、未合并、未建 PR）：`c795116671eca35e4986c8c38813f89dac7d8079`  
> 历史报告与 CSV 保护：`Stage-XII-BATCH4-D-B.md`、`Stage-XII-BATCH4-D-A-FIX-01.md`、`Stage-XII-BATCH4-D-A.md`、`Stage-XII-BATCH4-D-DESIGN-01*.md`、`Stage-XII-BATCH4-C*.md` 及全部 45 份 Stage 18.3 CSV 均完整保留未改动  
> 最终提交：`fix(v12): fail-closed resonance cloning when external evidence is absent`（最终 SHA 见交付回执及 `git rev-parse HEAD`）

---

## 1. Git 基线与实际修改文件统计

| 类型 | 文件路径 | 实际 diff 统计（相对 `0136d8d6`） | 变更职责 |
|---|---|---:|---|
| 修改 | `src/game/systems/volume12System.ts` | `+5 / -5` | 1) 无 `evidence` 调用 `cloneVolume12State(src)` 时将 `resonance` 从 `sanitizeV12ResonanceState(src.resonance, null)` 改为 Fail-Closed 返回 `createDefaultVolume12ResonanceState()`（三槽全 `null`）；2) 有 `evidence` 时 `resonanceAuthCtx.realmIndex` 缺失回退由 `29` 改为 Fail-Closed `0`，`verifiedDaoTrace` 回退由 `daoTraceInsight` 改为 `0`；3) `reconcileV12AuthorityProgress` 移除 `Math.max(29, state.realmIndex)`，严格使用真实 `state.realmIndex` |
| 新增 | `src/game/stage_xii_batch4_d_b_fix01.test.ts` | `+467 / -0` | 新增 `FIX-DB-01` ~ `FIX-DB-09` 共 9 项专项测试，覆盖无证据 Fail-Closed、伪造字段拒收、有证据合法保留、非法/残缺证据清洗、Mod 开关迁移保护、全链路不传播、幂等性与 D-A 账本零改动 |
| 新增 | `docs/reports/Stage-XII-BATCH4-D-B-FIX-01.md` | 本文件 | Batch4-D-B-FIX-01 修复与验收独立报告 |

---

## 2. 所有 `cloneVolume12State` 调用点及外部证据上下文审计

全仓生产代码共计 7 处 `cloneVolume12State` 调用点，已逐点核对外部可信证据源：

| # | 文件与行号 | 调用场景 | 外部证据上下文来源 | 行为与安全边界 |
|---:|---|---|---|---|
| 1 | `src/game/systems/saveSystem.ts:978` | `parseSaveJson`（Mod 启用态加载 `data.volume12`） | 外部完整存档字段：`plotFlags`、`defeatedBosses`、`completedNodes`、`solvedPuzzleIds`、`claimedQuestIds`、`codexMonsterKills`、`codexItems`、`researchTransactions`、`ancestorVictoryEvents`、`clearOriginElixirCraftedVerified`（由 `mastery` + `skills.pillRefining.level` + `statsTracker.totalCrafted` 推导）、`realmIndex` | 经 `resolveVerifiedV12AuthorityEvidence` 与 `resolveVerifiedBatch4CCoreAndNetherworld` 实证重算后验证 `resonance`，合法保留、伪造清洗 |
| 2 | `src/game/systems/saveSystem.ts:1113` | `parseSaveJson`（Mod 关闭态坏结局/冲突隔离抢救 `clonedDisabledV12`） | 仅含 `saveId`、`now`、`plotFlags`、`defeatedBosses`，未提供 `realmIndex` 与 `completedNodes` | 本次修复后缺失 `realmIndex` 回退 `0 < 29`，`resonance` 恒为三槽全 `null` |
| 3 | `src/game/systems/saveSystem.ts:1510` | `applyAuthoritativeBadEndingOverlay` | `cloneVolume12State(undefined, { saveId, now })` | `src` 为 `undefined`，直接返回 `createDefaultVolume12State()`（三槽全 `null`） |
| 4 | `src/game/systems/characterAppearanceSystem.ts:156` | `snapshotModSaveBucket`（关闭 Mod 前归档至 `modSaves.perfect_zhetian`） | 顶层实时 `state` 全量证据，含 `defeatedBosses`、`codex`、`hasVerifiedV12ClearOriginElixirCrafted(state)`、`state.realmIndex` | 关闭 Mod 时基于真实外部证据重验后归档合法已装配印刻 |
| 5 | `src/game/systems/characterAppearanceSystem.ts:468` | `toggleModPack`（重开 Mod 从 `bucket.volume12` 恢复） | 顶层 `state`（`defeatedBosses`、`codexMonsterKills`、`hasVerifiedV12ClearOriginElixirCrafted(state)`、`state.realmIndex`）+ `bucket` 内部记录（`lore.plotFlags`、`exploration`、`modQuests`、`v12ResearchTransactions`、`v12AncestorVictoryEvents`） | 重新启用 Mod 时全量交叉复验，合法无损恢复，篡改记录清洗 |
| 6 | `src/game/systems/modSaveMigration.ts:441` | `migrateModSaveBucket`（经 `modSaveMigration.ts:498` `migrateGameStateModSchema` 或 `characterAppearanceSystem.ts:416` `toggleModPack` 传入外部 `evidence`） | `saveSystem.ts:1167`（读档即执行 `migrateGameStateModSchema`）与 `toggleModPack` 均传入 `state.defeatedBosses`、`state.codex`、`hasVerifiedV12ClearOriginElixirCrafted(state)`、`state.realmIndex`；若独立无证据调用 `migrateModSaveBucket(bucket)`，`defeatedBosses` 为 `[]` 且 `realmIndex` 回退 `0` | 有外部可信证据时合法 Mod-OFF 记录安全保留；无外部证据或残缺证据时自动 Fail-Closed 清空 `resonance` |
| 7 | `src/game/systems/modSaveMigration.ts:516` | `migrateGameStateModSchema`（Mod 启用态顶层 `state.volume12` 迁移） | 顶层完整 `state` 证据，含 `hasVerifiedV12ClearOriginElixirCrafted(state)`、`state.realmIndex` | 全量实证复验，幂等安全 |

---

## 3. 无证据克隆处理策略与合法 Mod 关闭记录保护

### 3.1 无可信外部证据路径（Fail-Closed）

1. **`cloneVolume12State(src)`（无 `evidence`）**：
   - 原先调用 `sanitizeV12ResonanceState(src.resonance, null)`，只校槽位与 ID 结构、跳过解锁校验，导致结构合法但未解锁或伴随伪造 `authorityLevel: 'P8'` / `daoTraceInsight: 150` / `coreProgression` / `netherworldDarkLine` 的印刻可通过轻量克隆进入返回状态。
   - 修复后强制置为 `createDefaultVolume12ResonanceState()`（`{ equipped: { slot_explore: null, slot_corruption: null, slot_combat: null } }`）；同时保留原轻量克隆路径对其他合法字段及 Fail-Closed 规则，零道痕、零材料、零研究、零属性副作用。
2. **有 `evidence` 但缺失关键外证字段**：
   - `cloneVolume12State(src, evidence)` 中 `resonanceAuthCtx.realmIndex` 当外部未传入合法数字时由原默认 `29` 改为 **`0`**，`verifiedDaoTrace` 回退由 `daoTraceInsight` 改为 **`0`**，杜绝部分证据对象或独立无证 `migrateModSaveBucket(bucket)` 越权保留印刻。
3. **运行时统一复核（`reconcileV12AuthorityProgress`）**：
   - 移除 `realmIndex: Math.max(29, state.realmIndex)` 的兜底抬高，严格采用 `resolveV12ResonanceVerifiedContext(state)` 的真实 `state.realmIndex`。

### 3.2 合法 Mod 关闭与重开恢复保护

- **关闭 Mod（`toggleModPack(state, 'perfect_zhetian', false)`）**：`snapshotModSaveBucket` 携带完整外部权威证据调用 `cloneVolume12State` 完成验真并归档至 `state.modSaves.perfect_zhetian.volume12`；随后移除顶层 `state.volume12`，Mod 关闭期间查询/装配/卸下全部拒绝且零运行时生效。
- **Mod 关闭态存读档（`serializeGameStateToJson` → `parseSaveJson` → `migrateGameStateModSchema`）**：`parseSaveJson` 通过 `migrateGameStateModSchema` 对 dormant `state.modSaves.perfect_zhetian` 传入顶层 `state` 的真实外部证据（`defeatedBosses`、`codex`、`hasVerifiedV12ClearOriginElixirCrafted(state)`、`state.realmIndex`）调用 `migrateModSaveBucket` → `cloneVolume12State`：
  - 合法历史已装配印刻经交叉核验无损保留在 `modSaves`；
  - 在 Mod 关闭期间人为篡改 JSON 中 `bucket.volume12.resonance` / `authorityLevel` / `daoTraceInsight` / `coreProgression` 的伪造印刻在 `parseSaveJson` 与 `toggleModPack(..., true)` 两条路径均被 Fail-Closed 清洗为 `null`。
- **重开 Mod（`toggleModPack(state, 'perfect_zhetian', true)`）**：再次通过 `migrateModSaveBucket` 与 `cloneVolume12State` 全量重验，合法 3 槽记录完整恢复，非法条目彻底清零。

---

## 4. 新增 FIX-01 专项测试与全量回归结果

### 4.1 专项套件汇总（`npm run lint` 与 `npm run build` 均 0 错误通过）

| 套件 | 执行命令 | 测试数 / 套件数 | 通过 | 失败 | 跳过 |
|---|---|---:|---:|---:|---:|
| **D-B-FIX-01 专项** (`stage_xii_batch4_d_b_fix01.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_b_fix01.test.ts` | 9 / 1 | **9** | **0** | 0 |
| **D-B 原专项回归** (`stage_xii_batch4_d_b.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_b.test.ts` | 8 / 1 | **8** | **0** | 0 |
| **D-A 回归** (`stage_xii_batch4_d_a.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_a.test.ts` | 14 / 1 | **14** | **0** | 0 |
| **D-A-FIX-01 回归** (`stage_xii_batch4_d_a_fix01.test.ts`) | `node --import tsx --test src/game/stage_xii_batch4_d_a_fix01.test.ts` | 7 / 1 | **7** | **0** | 0 |
| **联合合计** | 四套联合执行 | **38 / 4** | **38** | **0** | 0 |

新增 `FIX-DB-01` ~ `FIX-DB-09` 覆盖清单：
1. `FIX-DB-01`：无 `evidence` 调用 `cloneVolume12State(src)` 时，结构合法但未解锁的三槽印刻全数清洗为 `null`。
2. `FIX-DB-02`：无 `evidence` 调用 `cloneVolume12State(forgedSrc)` 时，伪造 P8、`daoTraceInsight: 150`、L1/L2/L3、`coreReturnVerified: true` 均不能绕过或保留装配。
3. `FIX-DB-03`：提供真实外部 `evidence` 调用 `cloneVolume12State` 时，3 槽合法印刻无损保留。
4. `FIX-DB-04`：验证有 `evidence` 清洗未解锁项、缺少 `realmIndex` 的残缺 `evidence` Fail-Closed、以及独立无外部证据调用 `migrateModSaveBucket(bucket)` Fail-Closed 清空 `resonance`。
5. `FIX-DB-05`：验证 Mod 关闭 → `trySaveGameToSlot` → `loadSaveSlot`（经 `parseSaveJson` / `migrateGameStateModSchema`）完整保留合法记录且在 Mod 关闭期持续禁切、未激活。
6. `FIX-DB-06`：验证重开 Mod 恢复合法 3 槽记录，同时对 Mod 关闭期间篡改 `modSaves.perfect_zhetian.volume12` 的伪造权限与印刻在存读档与重开 Mod 双路径下 Fail-Closed 清零。
7. `FIX-DB-07`：`cloneVolume12State(noEvidence)` → `serializeGameStateToJson` → `parseSaveJson` → `reconcileV12AuthorityProgress` 全链路验证不传播未验证装配。
8. `FIX-DB-08`：连续两次 `cloneVolume12State`（有无证据）、连续两次 `reconcileV12AuthorityProgress` 与 `migrateGameStateModSchema` 严格幂等。
9. `FIX-DB-09`：验证 72 条 / 总和 150 的 `VOLUME12_DAO_TRACE_REWARD_SOURCES`、`daoTraceOverflowSourcesRecorded` 与 `mat_v12_dao_trace_residue` 在克隆、存读档及 Mod 开关切换后完全不变。

### 4.2 专项域全量回归

| 测试域 | 执行命令 | 测试数 / 套件数 | 通过 | 失败 | 跳过 | 退出码 |
|---|---|---:|---:|---:|---:|---:|
| **V12 全量** | `node --import tsx --test src/game/stage_xii_*.test.ts` | **274 / 29** | **274** | **0** | 0 | `0` |
| **XI.17 全量** | `node --import tsx --test src/game/stage_xi17*.test.ts` | **111 / 16** | **111** | **0** | 0 | `0` |
| **save-safety** | `npm run test:save-safety` | **17 / 2** | **17** | **0** | 0 | `0` |
| **historical-baselines** | `npm run test:historical-baselines` | **1 / 0** | **1** | **0** | 0 | `0` |
| **lint** | `npm run lint` (`tsc --noEmit`) | — | — | **0** | — | `0` |
| **build** | `npm run build` (`vite build`) | — | — | **0** | — | `0` |

### 4.3 全量 `npm test` 与父基线（`0136d8d6`）逐项失败集合对比

| 指标 | 父提交 (`0136d8d6` · `test/xii-batch4-d-b`) | 本次 (`test/xii-batch4-d-b-fix-01`) | 对比结论 |
|---|---:|---:|---|
| 总测试数 / 套件数 | 405 / 2 | 405 / 2 | 一致 |
| 通过数 | 378 | 378 | 一致 |
| 失败数 | 27 | 27 | 一致 |
| 取消 / 跳过 / Todo | 0 / 0 / 0 | 0 / 0 / 0 | 一致 |
| 新增失败 | — | **0（`[]`）** | 无新增 |
| 消失失败 | — | **0（`[]`）** | 无变动 |
| 集合完全匹配 | — | **是（100% 顺序与名称一致）** | **PASS** |

（上述 27 项既有失败全部为 R23–R29 / Stage 18 历史基线既定失败，名称与顺序同 `Stage-XII-BATCH4-D-B.md` 第 7.3 节完全一致，与第十二卷无关。）

---

## 5. 结论与冻结范围确认

- 本修复严格聚焦克隆、归一化与 Mod 迁移边界；未修改三槽九印刻注册表与门槛、六类禁切硬锁、D-A 72 条来源与溢出账本、P0–P10、三研究、十祖、祭坛、结局、R00–R29、五件装备/戒指槽或任何历史报告与 CSV。
- 问题分级：**P0 = 0，P1 = 0，P2 = 0，P3 = 0**。推送 `origin/test/xii-batch4-d-b-fix-01` 后停止，等待独立验收。
