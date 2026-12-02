# Stage 18.6-B0-R1｜源码最终审查与合并准入评估报告（Final Code Review）

## 1. 最终审查结论与准入判定

**最终准入等级：`B. CONDITIONAL PASS（暂不允许正式合入 main，须先完成指定两项 P1 修复与补证）`**

### 判定依据（对照任务书第十五节准则）
- **核心安全链路基本成立（非 FAIL）**：
  1. 只读检测不变量：`inspectAndLoadSaveFromStorage` / `inspectSaveBackup` / `loadGameFromStorage` 全链路零写入，原始 `lastSavedAt` 不被读档改写。
  2. 异常拦截与自动保存熔断：`SaveLoadStatus` 10 态完备，标题页异常阻断 `?autostart=1` 与 `Enter`/`Space` 快捷入局；全游戏所有生命周期写盘（`beforeunload`、`pagehide`、`visibilitychange`、10s 定时、手动保存）全数经由 `guardedSaveGameToStorage`，`src/` 内零绕过调用。
  3. 滚动主备先备后写：`trySaveGameToStorage` 备份写入并回读验证成功后方才覆写主档；备份失败立即中止主覆写。
  4. 开发者沙盒隔离：`DEV_BACKUP_STORAGE_KEY` 采用 v2 加密信封并绑定 `sourceSaveId`，废除 `(JSON.parse as GameState)` 裸强转。
- **存在两项 P1 局部高敏缺陷与数项 P2 风险/测试缺口（尚不满足 PASS「没有未解决的重大风险 / 测试覆盖足以支撑关键安全结论」）**：
  - `R1-ISSUE-01`（**P1**）：重置/废弃重开路径先删旧档再建新档，新建写入失败将造成原档与备份双失，且放弃异常档未快照损坏原档。
  - `R1-ISSUE-02`（**P1**）：离线结算 Effect 与加密导入仅修正 Ref 而未更新提交至 React State 的 `lastSavedAt`，下一次渲染会将其刷回过期时间戳，极端失败链路下可引致离线收益重复结算。

---

## 2. 审查发现问题总表（P0–P3）

| 编号 | 等级 | 影响范围 | 核心问题与源码证据 | 是否影响数据安全 | 是否需要修复 |
| --- | --- | --- | --- | --- | --- |
| `R1-ISSUE-01` | **P1** | `App.tsx:709-717, 3759-3780`<br>`saveSystem.ts:990-996` | `handleResetAndStart`、`handleOverwriteCorruptedWithNew` 与 `onResetSave` 在调用新档保存前先行 `clearSavedGame`；若后续存储写入失败则旧档+备份永久清空，且异常重开未把损坏原档转存至 `SAVE_PRE_RECOVERY_BACKUP_KEY` 并在随后覆盖 `SAVE_BACKUP_STORAGE_KEY` | **是**（新档创建失败或误弃时失去回溯退路） | **必须修复**（准入条件 #1） |
| `R1-ISSUE-02` | **P1** | `App.tsx:494-496, 530-531, 548-557, 1087-1089` | `persistIfFormal`、`handleImportJson` 对 `latestStateRef.current.lastSavedAt` 的更新在下次渲染被第 531 行 `latestStateRef.current = gameState` 覆盖回旧值；若随后 `PauseModal.onReturnTitle` 存盘失败，再次 `handleContinue()` 将使用过期时间戳重复计算离线收益 | **是**（内存-磁盘时间戳失同步 / 重复结算离线收益） | **必须修复**（准入条件 #2） |
| `R1-ISSUE-03` | **P2** | `App.tsx:484-510, 534-541, 548-557, 1054-1057` | 在 `setGameState(prev => ...)` 纯状态更新器函数内部调用 `persistIfFormal`（触发 `localStorage.setItem`、`setSaveLoadStatus`、`showToast`）与 `setOfflineReport`，若未来开启 `React.StrictMode` 会触发双写覆盖上一滚动备份 | 潜在并发与双写风险 | 建议修复（或明确延迟至提交后 Effect） |
| `R1-ISSUE-04` | **P2** | `saveSystem.ts:1047` | `guardedSaveGameToStorage` 在 `loadStatus === 'VALID'`、`!allowSaveIdChange` 且 `expectedSaveId === null` 时因真值短路跳过 `saveId` 归属核验（当前 `App.tsx` 有同步维护非空 ID 暂未触发，库接口层面非 fail-closed） | 潜在库层防护松动 | 建议收紧 |
| `R1-ISSUE-05` | **P2** | `cdkAndDiagnosticsSystem.ts:268-280, 336-344` | `saveSandboxBackup` 复用同 `sourceSaveId` 备份前未检验密文 `decryptSavePayload` 是否完好；无参直接调用 `restoreSandboxBackup()` 对旧版无 MAC 明文不校验归属 | 沙盒退出恢复可靠性 | 建议加固 |
| `R1-ISSUE-06` | **P2** | `App.tsx:747-749`<br>`TitleScreen.tsx:64-70, 260-275` | `rawSaveSnippet` 被 `slice(0, 1200)` 截断导致真实加密档复制残缺不可导入；`TitleScreen` 确认覆写态下按 `Space` 错入 `onStartNew` 而非 `onResetAndStart` | 应急导出可用性与按键一致 | 建议修复 |
| `R1-ISSUE-07` | **P2** | `stage18_6b0_save_safety.test.ts` | 未覆盖 React/UI 接入与生命期事件，未激活 `corruptReadbackOnKeys` 测试回读校验失败，未覆盖 `WDCS1.` 信封版本 byte 触发 `UNSUPPORTED_VERSION` | 回归验证盲区 | 必须补证关键路径（准入条件 #3） |

---

## 3. 准入条件（达到 `PASS` 须满足以下最小集合）

1. **条件 1（修复 `R1-ISSUE-01`）**：重开/重置流程禁止“先删后写”。在确认新档写入并回读验证通过后再清理多余旧键；异常状态重开前优先将原损坏载荷保全至 `SAVE_PRE_RECOVERY_BACKUP_KEY` 且避免无意覆盖仍有效备份。
2. **条件 2（修复 `R1-ISSUE-02`）**：确保离线结算、导入加密档与新档初始化写盘成功后，同步将更新后的 `lastSavedAt`（`updatedLastSavedAt`）纳入提交至 `setGameState` 的状态对象，杜绝第 531 行将 `latestStateRef.current.lastSavedAt` 覆盖回旧值。
3. **条件 3（补强 `R1-ISSUE-07` 与 `R1-ISSUE-04`）**：补测 `corruptReadbackOnKeys` 回读校验失败、`WDCS1.` 密文高版本信封、`guardedSaveGameToStorage` 在 `VALID` 下拒绝空 `expectedSaveId`，以及上述条件 1、2 的自动化回归用例；并抽离/验证 UI 重开与时间链。

---

## 4. 需要人工决策的问题

1. **P2 项是否随 B0-R2 一并修复还是延期至 B1**：`R1-ISSUE-03`（`setGameState` updater 副作用拆分）、`R1-ISSUE-05`（沙盒复用校验）、`R1-ISSUE-06`（完整原始备份下载替代 1200 字符截断 & `Space` 键对齐）工程改动较小，建议人工决定是否在 B0-R2 与 P1 一并落地，再重新提交独立复审。
2. **报告同步策略**：当前测试分支 `test/stage18-6b0-audit` 归档的 Stage 18.6-B0 原版报告结论为 `PASS`；本 R1 独立复审结论为 `CONDITIONAL PASS`，待人工确认后需注意勿直接合入当前工作区代码至 `main`。

---

## 5. 审查对象与 R1 报告校验索引（SHA-256）

### 5.1 本次审查基准与产物 SHA-256
- `HEAD` (`main`): `49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- `test/stage18-6b0-audit`: `ccfd9648d20c74b186a4240345215f43ecf33171`
- `src/game/systems/saveSystem.ts`: `4a4e857b783f05485f4ba1728a66aef8bc1451341a8c1b7dea88aef7de63b826`
- `src/game/systems/cdkAndDiagnosticsSystem.ts`: `b3a3245e64ef1af9966b89f28380ffae814be1358565c9f0aa59f4ac1cfd8ce`
- `src/App.tsx`: `1ee9895ed95c0bcc048e09ae2045e1b2a164c5f8ff737ec872947f85620c82c8`
- `src/components/TitleScreen.tsx`: `a771b30b44267b138ad8cee45699963f527f30592ef3b645761e40b7098be105`
- `src/components/ProgressionViews.tsx`: `b90fc44d50a7a758829c11bcafeb24a3e0523ebc3096270f80c79337c55f5699`
- `src/game/stage18_6b0_save_safety.test.ts`: `4daa75842f632cd696a0a45138bbdd947e7fc832bbdcdc389cd8fde69a1fcb04`

### 5.2 本次交付 R1 专项报告清单（1–6 份 SHA-256）
- `STAGE18_6B0_R1_BASELINE_AND_SCOPE.md`: `bc17b3ff2c60da8cc8d83b6d26c3d6023d93ad08f087e08df06ef69f1154925f`
- `STAGE18_6B0_R1_TIMESTAMP_AND_OFFLINE_AUDIT.md`: `26978d7015eb72213eacbb02c730d31ceddd2fbd73f1f6d1788cf7248c27d976`
- `STAGE18_6B0_R1_LOAD_STATE_AND_AUTOSAVE_AUDIT.md`: `e666af4ad16dc557b15c9a3524aa3067d443f00dca89a779e2c36a670fe79b21`
- `STAGE18_6B0_R1_BACKUP_AND_RECOVERY_AUDIT.md`: `cba85b6452e4c8b5191b20d9f2c719b251a1e38296299ad85f9f59c3709f5edc`
- `STAGE18_6B0_R1_DEV_BACKUP_SECURITY_AUDIT.md`: `a35dffd45cd8b0cd10f08147c8d3fc290d702d07689043c22e44b7a6dd5b4eff`
- `STAGE18_6B0_R1_TEST_COVERAGE_AUDIT.md`: `60219e8549e7aeb2b53131c727a585d1374ab80c4bfd5ea9f676d843303f1459`
- `STAGE18_6B0_R1_FINAL_CODE_REVIEW.md`: 见终审发布后摘要回执校验值。

**本次审查严格遵守只读规范，未修改任何源码、测试或历史资产，未执行任何 Git 写操作。等待人工决策后方可推进下一步修复或授权。**
