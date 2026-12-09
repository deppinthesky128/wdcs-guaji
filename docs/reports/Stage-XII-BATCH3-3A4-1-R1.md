# Stage XII-BATCH3-3A4-1-R1｜终局证据生成权限与持久化失败回退定向修复报告

## 1. 基线与交付概览

| 项目 | 值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 修复分支 | `test/xii-batch3-3a4-1-r1` |
| 固定父提交（`3A4-1`） | `03dd44aca39e0ff3d5fea187d03273522c4ae0b4` |
| 设计冻结基线 SHA | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00`（`DESIGN-01` + `R1`–`R16`） |
| 固定源码基线 SHA（`test/xii-batch3-3a3-2-r1`） | `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` |
| `origin/main` SHA（全程未变更） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 最终实施提交 SHA | 由本次唯一提交产生（`HEAD^ === 03dd44aca39e0ff3d5fea187d03273522c4ae0b4`，见分支 `test/xii-batch3-3a4-1-r1` `HEAD`） |
| 修复交付报告 | `docs/reports/Stage-XII-BATCH3-3A4-1-R1.md`（未修改任何历史报告与 CSV） |

---

## 2. R1-01｜在线坏结局证据生成权限收敛

### 2.1 原始问题与调用链缺陷

在父提交 `03dd44a` 中，[`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) 对外公开导出了 `lockV12CorruptionBadEnding(state, evidence, now)`：

- 调用者可从模块外传入任意人工构造的 `online_corruption_100` 证据对象；
- 函数仅校验 `validateV12BadEndingEvidence` 的结构字段、时间戳与地图合法性，未核验当前存档真实侵蚀值或本次真实在线结算是否确实达到 `100`、未核验 `state.currentMapId === triggerMapId`、未核验是否处于离线结算上下文；
- `settleV12CorruptionExposure` 亦未在 `!options.isOffline` 路径强制约束 `state.currentMapId === mapId`，且 `resolveVolume12Ending` 内存在直接构造 `online_corruption_100` 证据的旁路路径。

### 2.2 定向修复方式与调用链变化

1. **私有化锁定执行函数**：移除 `export function lockV12CorruptionBadEnding` 导出，重构为模块私有函数 [`commitV12OnlineCorruption100Lock`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2903)，不再接收外部传入的 `Volume12BadEndingEvidence` 对象。
2. **封闭内部结算凭证输入**：[`commitV12OnlineCorruption100Lock`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2903) 仅接收来自在线结算结果的内部证明参数 `{ settledEndCorruption, mapId, isOffline, now }`，并在函数内部二次防御性验证：
   - `isValidNowTimestamp(proof.now)` 必须成立；
   - `proof.isOffline === false`（严禁离线路径触发）；
   - `settledEndCorruption >= 100` 且有限；
   - `isV12Map(proof.mapId)` 且 `state.currentMapId === proof.mapId`；
   - `isModEnabled(state, 'perfect_zhetian')` 且 `state.volume12?.enteredAt` 合法；
   - 经 `ensureV12BadEndingAuthorityNormalized` 确认当前不处于已有只读锁及 `shatter_origin` 真结局保护之下；
   - 由内部直接构建标准 `online_corruption_100` 证据、通过 `validateV12BadEndingEvidence` 自检后原子提交 `v12Corruption = 100`、`endingReached = 'corruption_ending'`、`endingLocked = true`。
3. **唯一在线证据生成入口**：[`settleV12CorruptionExposure`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4998) 在 `!options.isOffline` 时强制要求 `state.currentMapId === mapId`，仅当真实在线曝光累积结果 `nextVal >= 100` 时调用 [`commitV12OnlineCorruption100Lock`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2903)。
4. **切断 [`resolveVolume12Ending`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L5799) 在线证据旁路**：移除该函数在 `currentCorr >= 100` 分支内自行构造 `online_corruption_100` 的代码；历史 `>= 100` 存档仍由入口前置的 `ensureV12BadEndingAuthorityNormalized` 依 `Priority 3`（`legacy_corruption_100_normalized`）或冲突隔离处置，任何未经过真实在线结算路径的旁路直接 Fail-Closed 拒绝。

### 2.3 在线证据生成权限边界

- **在线路径**：`advanceGame -> tickGame -> settleV12CorruptionExposure(..., { isOffline: false, now }) -> commitV12OnlineCorruption100Lock` 为唯一合法的 `online_corruption_100` 生成与锁定链。
- **离线路径**：`calculateAndApplyOfflineProgress -> settleV12CorruptionExposure(..., { isOffline: true, now })` 严格受限于 `V12_CORRUPTION_OFFLINE_CAP (60)` 及 `>= 60` 保值规则，永久禁止生成 `online_corruption_100` 或触发坏结局。
- **历史迁移路径**：保持与 `Step 2A / Step 2B / Priority 4A / Priority 4B`（`R1`–`R16`）完全一致，未放宽或改动任何既有规则、证据字段、前缀或双坏 flag 真值表。

---

## 3. R1-02｜`terminalLock` 写入失败时的受保护主存档回退

### 3.1 原始问题与调用链缺陷

在父提交 `03dd44a` 中，[`trySaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2464) 对 `TERMINAL_LOCKED` 存档执行 `writeTerminalLockWithKeys(keys, toSave, now)` 失败后会**直接 early return `{ ok: false }`**，完全放弃后续对 `keys.primary` 的受保护写入。导致浏览器存储仅拒绝 `terminalLock` 键但 `primary` 仍可写入时，旧可玩 `primary` 副本滞留磁盘并在刷新后继续可玩。

### 3.2 `terminalLock` 失败回退流程与状态契约

更新 [`TrySaveGameResult`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2447)、[`trySaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2464)、[`guardedSaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L3186) 与 [`trySaveGameToSlot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4464)：

1. **保持 `terminalLock` 优先协议**：对 `TERMINAL_LOCKED` 终局存档仍优先执行 `writeTerminalLockWithKeys(keys, toSave, now)`，记录 `terminalLockPersisted` 与 `terminalLockError`，**即使失败也不立即终止保存**。
2. **禁止未回退前认定已持久化**：在未完成受保护 `primary` 写入、回读与权威判定复核前，不标记 `persisted: true`。
3. **执行受保护 `primary` 写入协议**：
   - 将当前有效 `prevRaw` 先写入 `keys.backup` 并执行字节级回读核验，完整保留原有滚动备份安全协议；
   - 写入完整加密终局状态至 `keys.primary` 并执行字节回读一致性校验；
   - **回读后重新解码并运行终局权威判定**：调用 `inspectRawSavePayload(readback, now)` + `ensureV12BadEndingAuthorityNormalized(..., now)`，核验 `saveId` 一致、且重跑结果仍为 `lockedByBadEnding === true && status === 'TERMINAL_LOCKED'`；若未通过则立即回滚 `keys.primary`。
4. **四种持久化分支显式返回契约**：
   - `terminalLock` 成功 + `primary` 成功：返回 `{ ok: true, terminalLockPersisted: true, primaryPersisted: true }`；
   - `terminalLock` 失败 + `primary` 回退成功并复核通过：返回 `{ ok: true, terminalLockPersisted: false, primaryPersisted: true, fallbackUsed: 'primary', terminalLockError }`；
   - `terminalLock` 成功 + `primary` 失败：保留磁盘上已校验通过的 `terminalLock` 键用于跨重载保护，并返回 `{ ok: false, terminalLockPersisted: true, primaryPersisted: false, reason: 'primary_persist_failed_while_terminal_lock_preserved:...' }`；
   - `terminalLock` 与 `primary` 均失败：返回 `{ ok: false, terminalLockPersisted: false, primaryPersisted: false, reason: 'terminal_lock_and_primary_persist_failed:...' }`，[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L757) 维持当前会话内存全局只读并保留重试与紧急加密导出入口，绝不将内存锁定误报为跨重启已持久化。

---

## 4. R1-03｜固定源码基线 SHA 勘误

- 经 `git ls-remote origin refs/heads/test/xii-batch3-3a3-2-r1` 与仓内文件交叉核验，`test/xii-batch3-3a3-2-r1` 的真实 40 位提交 SHA 为 **`3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`**；
- 原 `Stage-XII-BATCH3-3A4-1` 任务书文本曾携带一处 39 位少字符旧笔误（`3a176966bff04eaffcbbc0aebf3c9d947c6d66e`，缺少 `2`），而仓库既有 `docs/reports/Stage-XII-BATCH3-3A4-1.md` 第 10 行与第 99 行实际已记录正确值 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`；
- 按本次约束保留 `Stage-XII-BATCH3-3A4-1.md`、`DESIGN-01` 及 `R1`–`R16` 原样零修改，并于本报告正式确认登记唯一合法源码基线 SHA 为 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`。

---

## 5. 按 Storage Key 故障注入与重启加载实测结果

在 [`stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts#L1006) 新增通过真实生产入口及 key 级 `localStorage.setItem` 故障注入钩子验证的测试矩阵，实测全部通过：

| 编号 | 测试场景与故障注入 | 实测结果 |
|---|---|---|
| `R1-01-A..C` | 侵蚀 `0` / `50` / `99`，校验模块无 `lockV12CorruptionBadEnding` 导出且经 `settleV12CorruptionExposure` / `advanceGame` / `resolveVolume12Ending` 无法锁定 | **通过** |
| `R1-01-D` | `state.currentMapId !== mapId` 调用在线 `settleV12CorruptionExposure` | **通过**（`delta=0`，`terminalTriggered=false`） |
| `R1-01-E` | `calculateAndApplyOfflineProgress`（`v12Corruption=99`） | **通过**（保值 `99`，不生成 `online_corruption_100`） |
| `R1-01-F` | 真实在线 `advanceGame` 从 `99` 推进至 `100` | **通过**（生成精确 `online_corruption_100` 并全局只读锁定） |
| `R1-01-G` | 真实在线结算 `20 -> <100` | **通过**（无 `badEndingEvidence`） |
| `R1-01-H` | 触发后重复 `settleV12CorruptionExposure` / `resolveVolume12Ending` | **通过**（严格幂等） |
| `R1-02-A/B/E` | 注入 `wdcs_v12_terminal_lock_slot_1` `setItem` 抛错、保留原有效备份至 `wdcs_save_backup_slot_1`、回退写入 `wdcs_save_slot_1` 并重启加载 `loadSaveSlot('slot_1')` | **通过**（`fallbackUsed='primary'`，重启后仍为 `TERMINAL_LOCKED_WITH_STATE`，恢复与重置全被拒绝） |
| `R1-02-C/F` | 注入 `terminalLock` 与 `primary` 双键写失败，检查返回值、内存只读、紧急导出及重启后磁盘实态 | **通过**（`ok=false`，不伪称跨重启持久化，导出可用） |
| `R1-02-D` | 仅注入 `primary` 写失败、`terminalLock` 写入成功 | **通过**（`ok=false`，`terminalLockPersisted=true`，回滚/恢复被拒绝，重启后由 `OR-elevation` 进入 `TERMINAL_LOCKED_WITH_STATE`） |
| `R1-02-G` | 正常可玩存档多轮保存与备份轮换 | **通过**（原备份与加载流程零回归） |

---

## 6. 全量验证与历史回归对比

| 验证项 | 命令 | 实测结果 |
|---|---|---|
| `3A4-1-R1` 专项套件 | `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | **9 / 9 通过（0 fail，0 skipped，exit 0）** |
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | **通过（exit 0，0 错误）** |
| 生产构建 | `npm run build`（`vite build`） | **通过（1798 modules，3.67s，exit 0）** |
| 核心系统零 `Date.now(` 扫描 | `rg "Date\.now\(" src/game/systems/{volume12System,engine,offlineSystem,saveSystem,modSaveMigration,leaderboardSystem,combatSystem,characterAppearanceSystem,cdkAndDiagnosticsSystem}.ts` | **通过（0 命中，`rg_exit=1`）** |
| V11 + V12 + `3A4-1` 回归套 | `node --import tsx --test src/game/stage_xi17_*.test.ts src/game/stage_xii_*.test.ts` | **269 / 269 通过（29 suites，0 fail，0 skipped，exit 0）** |
| 全仓 `npm test` 对比源码基线 `3a176966` | `npm test`（`405` tests）与基线运行日志逐行 `diff` | **378 通过 / 27 项既有基线失败（`EXACT_MATCH`，0 新增回归）** |
| 历史文档与 CSV 完整性 | `git status --short docs/` | **零修改（仅新增本报告，原有报告与 CSV 完整保留）** |

说明：`npm test` 的 27 项失败与固定源码基线 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 逐项完全一致（涵盖 `Ascension Gear Chain 4`、`Stage 18.1`–`18.3`、`B32`–`B35` 既定数值与 `R4-GATE-06`），无任何 `3A4-1-R1` 引入的失败。

---

## 7. 未解决限制与能力边界

1. **纯客户端 `localStorage` 完全不可写边界**：当用户浏览器处于隐私无痕禁止持久化、磁盘空间耗尽或所有槽位存储键均拒绝写入时（如 `R1-02-C/F`），没有任何纯前端应用能够在无服务端存储下保证刷新/重启后的坏结局持久化锁定；此时系统严格做到**禁止继续推进游戏内存进度、诚实回报未持久化并开放紧急 `WDCS1.` 导出**，绝不伪造“已跨重启锁定”。
2. **外部手动恢复旧备份快照边界**：本阶段不宣称密码学防外部文件级回滚，仅保护应用内正常保存、加载、恢复、重置与导入路径。
3. **未启动后续范围**：`3A4-2`（离线时间窗口 `windowStartAt` 幂等重放）、`3A4-3`（`D02` +0.05 抗蚀与 `0.85` 上限）及 `D04`（`OfflineReport` V12 摘要）均保持未启动、未修改。

---

## 8. 修改文件清单

- [`src/game/systems/volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)：私有化 [`commitV12OnlineCorruption100Lock`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2903)，强化 [`settleV12CorruptionExposure`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4998) 在线地图一致校验，清除 [`resolveVolume12Ending`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L5799) 直接生成 `online_corruption_100` 旁路。
- [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)：更新 [`TrySaveGameResult`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2447)、[`trySaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2464)、[`guardedSaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L3186) 与 [`trySaveGameToSlot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4464)，落实 `terminalLock` 失败向受保护 `primary` 回退（保留原有效备份 + 字节回读 + 终局权威判定复核）及全路径失败显式状态回报。
- [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx)：细化 [`applyStateAction`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L720) 对 `primary` 回退成功提示及持久化失败状态提示。
- [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts)：补充 `R1-01-A..H` 与 `R1-02-A..G` 生产入口与 key 级 `localStorage.setItem` 故障注入及重启加载回归用例。
- [`docs/reports/Stage-XII-BATCH3-3A4-1-R1.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-1-R1.md)：本定向修复交付报告。

---

## 9. 结论

**PASS（待独立复审确认；未合并 `main`，未启动 `3A4-2` / `3A4-3`）**
