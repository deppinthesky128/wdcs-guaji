# Stage 18.6-B0-R1｜存档异常状态机与自动保存熔断审计（Load State & Auto-Save Audit）

- **审查基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **重点审查对象**：`src/game/systems/saveSystem.ts`、`src/App.tsx`、`src/components/TitleScreen.tsx`、`src/components/ProgressionViews.tsx`

---

## 1. 存档加载状态机完整性核验（`SaveLoadStatus`）

所有 10 个预期状态均在 `src/game/systems/saveSystem.ts:97-107` 完整定义：

| 状态枚举 | 进入条件与源码位置 | 异常误判检查 |
| --- | --- | --- |
| `NOT_CHECKED` | 类型定义保留，供未检态熔断防线测试/外部上下文使用（`1020`） | 无 |
| `LOADING` | 类型定义保留，供异步载入态熔断防线测试/外部上下文使用（`1020`） | 无 |
| `VALID` | `inspectRawSavePayload` 验签并解析通过（`834`），或 `handleStartNew` / `handleRecoverBackup` / `handleImportJson` / `onResetSave` 成功后置位 | 无（注意 `guardedSaveGameToStorage` 见下方 `R1-ISSUE-04`） |
| `NEW_INITIALIZED` | `App.tsx:427-430` 仅当 `status === 'MISSING'` 且 `?autostart=1` 时置为 `NEW_INITIALIZED`，或在 `handleStartNew`/`onResetSave` 显式授权上下文使用 | 异常状态严格被 `initialIsAbnormal` 隔离，**不会**误转为 `NEW_INITIALIZED` |
| `MISSING` | `storage` 不可用或 `raw === null` 且无有效备份（`761, 802`） | `raw === ""` 或空白串走 `inspectRawSavePayload` 判为 `CORRUPTED`（`672`），不误判 `MISSING` |
| `CORRUPTED` | `getItem` 抛错、`raw` 非对象/截断/缺核心字段/`realmIndex` 越界（`378-438, 672, 777, 816`） | 安全，原档字节零修改 |
| `DECRYPT_FAILED` | `WDCS1.` 解码/MAC 验签/UTF-8 失败（`680` -> `saveCrypto.ts:470-494`） | 安全，拒绝导入/覆写 |
| `UNSUPPORTED_VERSION` | 明文 `version > CURRENT_SAVE_VERSION(2)`（`411`）或 `WDCS1.` 信封字节 `!== 1`（`677-680`） | 正常，未误降级为 `MISSING` 或覆写 |
| `MIGRATION_FAILED` | `parsePlainSaveJsonDetailed` 内迁移/规范化抛错且 `detectedVersion < 2`（`653-659`）；注意 `v >= 2` 内置规范化抛错归入 `CORRUPTED` | 二者均在 `isInitialAbnormal` 中等同锁定拦截，安全 |
| `RECOVERY_REQUIRED` | 主档 `raw === null` 但 `backup.exists && backup.valid`（`789-799`） | 成功拦阻误判为新档并阻止自动覆盖备份 |

---

## 2. 损坏场景覆盖矩阵核验

| 异常样本 | 识别结果 | 原档保留 | 自动/手动/页面关闭保存 | 新建/快捷进入 |
| --- | --- | --- | --- | --- |
| 非法 JSON / 截断 JSON | `CORRUPTED` | 完整保留 | 全部熔断拦截 | `autostart` 拦截、快捷建档锁定 |
| 空字符串 / 纯空格 | `CORRUPTED` | 完整保留 | 全部熔断拦截 | 锁定 |
| `WDCS1.` 格式损坏 / 校验和不匹配 | `DECRYPT_FAILED` | 完整保留 | 全部熔断拦截 | 锁定 |
| `WDCS1.` 密文高版本信封 | `UNSUPPORTED_VERSION` | 完整保留 | 全部熔断拦截 | 锁定 |
| 缺核心字段 / 非法结构 / `realmIndex` 越界 | `CORRUPTED` | 完整保留 | 全部熔断拦截 | 锁定 |
| JSON `version > 2` 高版本 | `UNSUPPORTED_VERSION` | 完整保留 | 全部熔断拦截 | 锁定 |
| `version = 1` 旧版迁移抛错 | `MIGRATION_FAILED` | 完整保留 | 全部熔断拦截 | 锁定 |

---

## 3. 全局保存入口与熔断覆盖率矩阵（Section 7.1）

通过对 `src/` 全体非测试源码执行正则全局扫描（`localStorage|SAVE_STORAGE_KEY|saveGameToStorage|trySaveGameToStorage|guardedSaveGameToStorage|clearSavedGame|lastSavedAt`），**未发现**除 `saveSystem.ts`、`cdkAndDiagnosticsSystem.ts`（仅沙盒键）之外的任意直接 `localStorage` 访问。所有正式入口汇总如下：

| 保存入口 | 源码位置 | 经过 `guardedSaveGameToStorage` | 检查存档状态 | 检查目标一致性 (`saveId`) | 检查写入与回读结果 | 风险评价 |
| --- | --- | --- | --- | --- | --- | --- |
| 自动保存（10s 定时） | `App.tsx:590-592` -> `persistIfFormal` | 是 | 是 | 是 | 是（失败 30s 限频弹窗） | 低 |
| 手动保存（「立即保存」） | `App.tsx:3733-3751` -> `persistIfFormal` | 是 | 是 | 是 | 是（返回结果给 `ProgressionViews`） | 低 |
| 页面关闭（`beforeunload`） | `App.tsx:594-596` -> `persistIfFormal` | 是 | 是 | 是 | 是 | 低 |
| 页面隐藏 / 切出（`pagehide`, `visibilitychange`） | `App.tsx:598-606` -> `persistIfFormal` | 是 | 是 | 是 | 是 | 低 |
| 组件卸载 | `App.tsx:625-632` cleanup | 未单独设卸载写盘（`App` 为根组件，依赖 `beforeunload`/`pagehide`/`visibilitychange`/10s） | — | — | — | 低 |
| 新档初始化（`handleStartNew`） | `App.tsx:669-694` | 是（`NEW_INITIALIZED`, `allowSaveIdChange: true`） | 是 | 授权变更 | 是（失败拒绝切换至 `playing`） | 低（受 `R1-ISSUE-01` 前置清理连带影响） |
| 重置并开新档（`handleResetAndStart` / `onResetSave`） | `App.tsx:709-717`, `3753-3781` | **危险**：先调 `clearSavedGame` 再写新档 | — | — | **写入失败时旧档已毁** | **P1（`R1-ISSUE-01`）** |
| JSON 导入（`handleImportJson`） | `App.tsx:1067-1094` | 是（`VALID`, `allowSaveIdChange: true`） | 是 | 授权变更 | 是（失败拒绝切换） | `R1-ISSUE-02`（状态同步） |
| 返回标题（`PauseModal.onReturnTitle`） | `App.tsx:3946-3949` | 是 | 是 | 是 | 是（返回值未阻止切换标题） | 与 `R1-ISSUE-02` 相关 |
| Mod 切换 / 各类行为 `mutateGame` | `App.tsx:1056, 1643-1695` 等 | 是 | 是 | 是 | 是 | `R1-ISSUE-03`（Updater 副作用） |

---

## 4. 新档边界、竞态及核心新发现问题

### R1-ISSUE-01（P1 — 新档重置与放弃异常档时存在破坏旧档风险）
- **源码证据**：
  1. `src/App.tsx:709-712`（`handleResetAndStart`）：先无条件调用 `clearSavedGame({ includeBackup: true })` 删除主档、滚动备份和预恢复快照，随后才执行 `handleStartNew(name)` 写入新档。
  2. `src/App.tsx:714-717`（`handleOverwriteCorruptedWithNew`）：先执行 `clearSavedGame({ includeBackup: false })` **直接删除损坏主档且未将其快照保存至 `SAVE_PRE_RECOVERY_BACKUP_KEY`**，随后调用 `handleStartNew(name)`；因 `SAVE_STORAGE_KEY` 变为 `null`，`trySaveGameToStorage` 第 990–996 行将**覆盖原本可能合法的 `SAVE_BACKUP_STORAGE_KEY`**。
  3. `src/App.tsx:3759-3780`（设置页 `onResetSave`）：同样先 `clearSavedGame({ includeBackup: true })` 再执行 `guardedSaveGameToStorage(fresh, ...)`；若写入失败，`App.tsx:3775-3778` 只能把 `saveLoadStatus` 设为 `'MISSING'`，而玩家原有主档与备份已被不可逆清空。
- **是否影响数据安全**：**直接影响（P1）**。在磁盘空间满或存储写拒绝边界条件下，会导致旧档已删且新档未写成的双失局面；且违背“放弃异常档前保全现场诊断快照”预期。
- **推荐修复**：`handleOverwriteCorruptedWithNew` 应先将当前损坏原档转存至 `SAVE_PRE_RECOVERY_BACKUP_KEY`；且三处重开流程均应直接传入 `{ allowSaveIdChange: true }` 执行覆盖写或确认新档写入验证成功后再清理其余历史冗余键，绝不“先删后写”。

### R1-ISSUE-04（P2 — `guardedSaveGameToStorage` 在 `VALID` 状态且 `expectedSaveId === null` 时跳过归属核验）
- **源码证据**：`src/game/systems/saveSystem.ts:1047`：
  `if (!context.allowSaveIdChange && context.expectedSaveId && state.saveId !== context.expectedSaveId)`
- **影响说明**：当 `context.loadStatus === 'VALID'`、`allowSaveIdChange` 未开启且 `expectedSaveId` 为 `null` 时，条件判断被短路跳过，未严格执行 `fail-closed` 身份核对。目前 `App.tsx` 所有 `'VALID'` 路径均有非空 `expectedSaveId`，暂未出现实际穿透，但库接口层约束不够收紧。
- **是否需要修复**：**建议修复（P2）**，在 `loadStatus === 'VALID' && !context.allowSaveIdChange` 时要求 `expectedSaveId` 必须非空。
