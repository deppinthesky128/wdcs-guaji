# Stage 18.6-B｜现行单存档系统架构、调用链与风险审计（Current Save Architecture）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：全仓库检索存储介质调用（`localStorage`/`sessionStorage`/`indexedDB`/Cookie/文件导出）、初始化与标题页启动流程、自动保存/手动保存/关闭卸载/切后台生命周期、加密信封格式（`WDCS1`）、BigInt 宠物序列化校验、`GameState` 全量持久化字段与模块级/React 运行时单例状态，以及现存单存档架构的 12 项核心风险评估。
- **核心源码文件路径**：
  - [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)
  - [`src/game/systems/saveCrypto.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveCrypto.ts)
  - [`src/game/systems/modSaveMigration.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts)
  - [`src/game/systems/cdkAndDiagnosticsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts#L66-L221)
  - [`src/game/systems/characterAppearanceSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts#L80-L270)
  - [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)
  - [`src/game/systems/petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts)
  - [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3555-L3636)
  - [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L403-L645)
  - [`src/components/TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx)
  - [`src/components/ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L603-L933)
  - [`src/components/Modals.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Modals.tsx#L214-L266)
- **关键函数与数据结构**：`SAVE_STORAGE_KEY`、`DEV_BACKUP_STORAGE_KEY`、`GameState`、`createInitialGameState`、`trySaveGameToStorage`、`saveGameToStorage`、`loadGameFromStorage`、`clearSavedGame`、`exportEncryptedSave`、`importEncryptedSave`、`parseSaveJson`、`serializeGameStateToJson`、`encryptSavePayload`、`decryptSavePayload`、`snapshotModSaveBucket`、`saveSandboxBackup`、`restoreSandboxBackup`。
- **历史 CSV 基线核验**：23 份受保护历史 CSV 保持 `checked=23, mismatched=0`。

---

## 一、存储介质盘点与现状架构图

1. **真实使用的存储介质**（经全 `src/` 扫描核实）：
   - **`localStorage`**：**唯一持久化存储介质**。包含两个全局静态键：
     - 主存档键：[`SAVE_STORAGE_KEY = 'wudao_changshenglu_save_v1'`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L91)（存储 `WDCS1.` ChaCha20 + HMAC-SHA256 加密信封，实测单档体积：新档明文 `17,035 B` / `WDCS1` `23,105` 字符；R27 Mod ON 后期档明文 `110,377 B` / `WDCS1` `147,910` 字符）。
     - 开发者沙盒备份键：[`DEV_BACKUP_STORAGE_KEY = 'wudao_changshenglu_dev_sandbox_backup_v1'`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts#L66)（**未加密明文 JSON**！进入隔离调试沙盒时备份，退出沙盒后还原并 `removeItem`）。
   - **剪贴板 / 文本码导入导出**：`exportEncryptedSave` 生成 `WDCS1.<base64url>` 字符串，`importEncryptedSave` 严格校验 HMAC 后覆盖导入。
   - **未使用介质**：`sessionStorage` = `0` 处、`IndexedDB` = `0` 处、`document.cookie` / ServiceWorker `caches` = `0` 处、无远程云存档后端。

```mermaid
flowchart TD
    Boot["页面启动 App.tsx (useMemo)"] --> Load["loadGameFromStorage()"]
    Load -->|读取| LS_Main[("localStorage: wudao_changshenglu_save_v1")]
    Load -->|成功: 立刻覆写 lastSavedAt=now| LS_Main
    Load -->|失败或无存档| Fallback["内存创建 createInitialGameState('无名少侠')"]
    Boot --> Title["TitleScreen.tsx (hasSave = hasSavedGame() || Boolean(initialLoaded))"]

    Title -->|继续修行| Playing["shellState = 'playing'"]
    Title -->|重开江湖 -> 确认| ResetTitle["clearSavedGame() -> createInitialGameState -> saveGameToStorage()"] --> Playing
    Title -->|开启江湖| StartNew["createInitialGameState -> saveGameToStorage()"] --> Playing

    Playing -->|10s定时器 / beforeunload / visibilitychange| Persist["persistIfFormal(st) [非沙盒]"]
    Playing -->|突破 / 一键配装 / 切速 / 导入 / 离线结算 / 手动保存| Persist
    Persist --> Validate["validatePetXpPersistence & validatePetOwnedLevelsPersistence"]
    Validate -->|通过| Encrypt["serializeGameStateToJson -> encryptSavePayload (WDCS1)"] --> LS_Main
    Validate -->|溢出拒绝| ErrRef["lastSaveFailureReason (不写盘)"]

    Playing -->|开发者进入沙盒| SB_Bak["saveSandboxBackup()"] -->|明文JSON写入| LS_Dev[("localStorage: dev_sandbox_backup_v1")]
    Playing -->|退出沙盒| SB_Res["restoreSandboxBackup()"] -->|读取并删除| LS_Dev
```

---

## 二、当前存档读写完整调用链

1. **启动与读取链（[`App.tsx:408-442`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L408-L442)）**：
   - `App` 挂载即同步执行 `useMemo(() => loadGameFromStorage(), [])` -> `decryptSavePayload` (若为 `WDCS1.`) -> `parsePlainSaveJson`（补齐默认字段、`normalizePetsState`、`normalizeModRealmFreezeState`、`migrateGameStateModSchema`、同步道树与地图）-> 计算 `elapsedSec = max(0, (now - lastSavedAt) / 1000)` -> **在玩家尚未点击“继续修行”前立即以当前时间 `now` 覆写 `lastSavedAt` 并写回 `SAVE_STORAGE_KEY`**。
   - 当 `shellState` 变为 `'playing'` 时，`useEffect`（[`App.tsx:494-509`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L494-L509)）检查 `pendingOfflineSecRef.current >= 10`，调用 `calculateAndApplyOfflineProgress(next, elapsed)` 并弹出 `OfflineReportModal`。
2. **写入与自动保存链（[`App.tsx:447-461, 537-577`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L447-L461)）**：
   - 触发源：① 10 秒 `setInterval`（读取 `latestStateRef.current`）；② `window.beforeunload`；③ `document.visibilitychange`（隐藏时保存 + 记录 `hiddenAtRef`，切回时若 `>=10s` 结算离线）；④ 手动触发（突破、一键配装、切换倍速、离线结算、导入加密码、`ProgressionViews` 点击「立即保存」、`PauseModal` 返回标题页）。
   - 写入路径：`persistIfFormal` -> 校验 `isSandboxRef.current` -> `saveGameToStorage` -> `trySaveGameToStorage` -> 宠物 BigInt/安全域校验（fail-closed）-> `structuredClone` -> 若开 Mod 则 `snapshotModSaveBucket` -> 写回单键 `SAVE_STORAGE_KEY`。
3. **重置 / 新建 / 导入链**：
   - 标题页「重开江湖」-> `clearSavedGame()` (`removeItem`) -> `createInitialGameState` -> `saveGameToStorage(fresh)`。
   - 设置页「清除本地存档并重开」（[`App.tsx:3590-3600`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L3590-L3600)）-> **无视原 `playerName`，直接强制新建 `'无名少侠'` 并写入**。
   - 设置页「导入加密存档」（[`App.tsx:946-958`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L946-L958)）-> `importEncryptedSave(raw)` -> 覆盖 `latestStateRef.current` 与单键存档。

---

## 三、全量持久化字段盘点（`GameState` 共 59 初始字段 + 2 可选字段 = 61 项）

经核对 [`createInitialGameState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L100-L249) 与 [`GameState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3555-L3636)，所有持久化游戏状态均集中挂载在单一 `GameState` 对象树下，未发现散落在外部模块/独立 localStorage 键的业务字段：

| 数据域 | 实际字段清单 | 特殊序列化 / 隔离关注点 |
|---|---|---|
| **元信息与版本** | `saveId`, `version` (=2), `createdAt`, `lastSavedAt`, `playerName` | `loadGameFromStorage` 会直接改写 `lastSavedAt` |
| **角色基础与成长** | `stage`, `level`, `xp`, `copper`, `realmIndex`, `cultivationXp`, `unspentAttrPoints`, `baseAttributes`, `currentHp`, `currentQi`, `spiritRoot` | 极高境界数字已超 `Number.MAX_SAFE_INTEGER`（IEEE-754 float64 正常序列化） |
| **地图与首领记录** | `currentMapId`, `unlockedMaps`, `defeatedBosses`, `bossRespawns`, `bossCategoryKills`, `pityCounters` | `bossRespawns` 存绝对毫秒时间戳 `Date.now() + effRespawnSec * 1000` |
| **技能/装备/背包/功法** | `skills`, `mastery`, `equipment`, `inventory`, `techniques` | 无外部备份，背包装备含随机 `affixes` 与 `locked` |
| **任务/宗门/图鉴/成就** | `quests`, `sect`, `codex`, `achievements`, `statsTracker` | `statsTracker.totalPlaySeconds` 累计游玩时长 |
| **宠物与 BigInt 经验** | `pets` (`activePetId`, `owned`), `petXpFormatVersion` (=1), `petXpMigrationSummary` | **`pet.xp` 在内存可为 `bigint` 或十进制字符串**；必须走 `serializeGameStateToJson` 的 `serializePetXp` + `bigint` replacer，禁止裸 `JSON.stringify` |
| **BD构筑/神通/道树/称号** | `combatBuild`, `talents`, `daoTree`, `beyondDaoBonuses` | `daoTree` 含 3 套预设及分享码 |
| **Mod 隔离与卷一–十一状态** | `modConfig` (含 `realmFreeze`), `modSaves` (分桶), `lore`, `exploration`, `tenFiends`, `virtualGodRealm`, `upperRealm`, `nineHeavens`, `exoticRealm`, `borderWar`, `immortalDomain`, `seaOfRealms`, `ultimateAncientLand`, `aboveHeavens` | **高风险域**：`realmFreeze` 冻结状态、`aboveHeavens` 仅 Mod ON 时保留、`modSaves` 存放历史分桶 |
| **系统与运行时状态** | `redeemedCdks`, `devModeUnlocked`, `offlineMeta`, `autoSaveMeta`, `activity`, `combat`, `settings`, `logs` | `combat.bossPhaseState` 与 `daoRuntime` 在读取时强制清空以防阶段锁死；`settings.soundEnabled` 与 `enabledMods` 随档隔离 |

---

## 四、现行存档系统 12 项风险审计清单（源码实证）

| # | 审计项 | 现行真实状况与源码证据 | 风险等级 | 六槽位影响与结论 |
|---|---|---|---|---|
| **1** | 单一全局存档键 | 仅 `SAVE_STORAGE_KEY = 'wudao_changshenglu_save_v1'` 一枚主键，所有新建/导入/自动保存直接覆写同键 | **高** | 改造核心目标：须拆分索引清单键 + 独立槽位数据键 |
| **2** | 多模块分别写 `localStorage` | 共 2 个写键：`saveSystem.ts` (`SAVE_STORAGE_KEY`) 与 `cdkAndDiagnosticsSystem.ts` (`DEV_BACKUP_STORAGE_KEY`，明文写入) | **高** | `DEV_BACKUP_STORAGE_KEY` 未绑定槽位且明文，切槽位后退出沙盒会跨槽覆盖 |
| **3** | 内存状态与持久化不一致 | `mutateGame` 与 10Hz tick 仅改 React state/`latestStateRef`，依赖 10s 定时保存或特定动作调用 `persistIfFormal`；且 `handleResetSave` 未停用沙盒备份键同步 | **中** | 槽位切换前必须强制 flush 持久化并校验结果，禁止带未保存脏数据切槽 |
| **4** | 自动保存覆盖手动保存 | 无“自动保存 vs 手动保存”分离（均覆盖同一 `SAVE_STORAGE_KEY`），只是都会增加 `autoSaveMeta.saveCount` | **中** | 各槽位应保留“当前最新档 + 上次稳定备份档”，写入失败/回滚可恢复 |
| **5** | 异步保存竞争 | 虽然 `localStorage` 与加解密是同步的，但 `setInterval` 回调、React `setState` 批处理回调与 `unload` 钩子交错读取 `latestStateRef.current` | **中** | 槽位切换过渡期若不加 `activeSlotId` 锁定与 `isSwitchingSlot` 守卫，定时器可将 A 槽内存写入 B 槽键！ |
| **6** | 页面关闭保存未完成 | 仅监听 `beforeunload`（[`App.tsx:544-546`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L544-L546)），未监听移动端/现代浏览器更可靠的 `pagehide` | **中** | 移动端切换后台或关闭时可能漏写最后 <10 秒进度 |
| **7** | 存档损坏恢复机制（**严重缺陷**） | [`App.tsx:408,430-441`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L408-L441)：若 `SAVE_STORAGE_KEY` 存在但 `parseSaveJson` 返回 `null`（损坏/篡改），`hasSavedGame()` 仍为 `true` 而 `gameState` 静默初始化为「无名少侠 Lv.1」！点击继续修行后 10 秒自动保存直接**永久毁灭原损坏存档**！ | **极高** | 必须在六槽位设计中彻底根除：**读取失败禁止自动覆盖，标记 `corrupted`，提供备份恢复与错误提示** |
| **8** | 版本升级迁移 | 现行 `CURRENT_SAVE_VERSION = 2` 采用结构展开 `{ ...fallback, ...data }` + `migrateGameStateModSchema`（1→2、Mod schema v1→v9 幂等），兼容明文 JSON 自动升密为 `WDCS1` | **低–中** | 需新增 v2 单存档 → v3 六槽位外层封装迁移，保留旧键只读备份以防降级/回滚失败 |
| **9** | 不同 Mod 状态混用 | 单档内 `modConfig` / `modSaves` 隔离完备（`characterAppearanceSystem.ts` + `modSystem.ts`）；但在多槽位切换时若不清理 `App.tsx` 的 `activeTab`（`chronicle`/`exploration`/`dev`）与重置 `pendingOfflineSecRef`，会造成 UI 与权限越界 | **中–高** | 切换槽位时必须重刷 `activeTab`、清除 Mod/Dev 页签并重新初始化全部 `App.tsx` Refs |
| **10** | 离线收益重复/丢失（**高危交互漏洞**） | `loadGameFromStorage`（[`saveSystem.ts:363-365`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L363-L365)）在启动展示标题页时即刻改写 `lastSavedAt = now` 写回存储！若玩家停留标题页后关闭浏览器（未点继续），或随后多槽位预览全量读档，离线收益将**永久蒸发**！ | **极高** | 多槽位预览**绝对禁止**全量 `loadGameFromStorage` 或更新 `lastSavedAt`；仅在真正点击某槽位「继续修行」加载入游戏时结算并推进 `lastSavedAt` |
| **11** | 多标签页同时写入覆盖 | 无 `BroadcastChannel` / `storage` 事件冲突检测 / 会话锁（`tabSessionId`） | **中–高** | 同槽位在双标签页打开时 10 秒轮流互覆盖，必须设计“跨标签页活跃锁 + storage 事件同步提示/只读拦截” |
| **12** | 读取失败静默覆写（同 #7） | 见 #7；此外 `ProgressionViews` 手动重置写死 `'无名少侠'` 而跳过命名确认 | **极高** | 六槽位中任何读取校验失败必须隔离为损坏态卡片，并提供导出原始坏串/从备份还原入口 |

---

## 五、结论与未确认事项

- **结论**：现行单存档架构虽然数据域已高度收敛于单一 `GameState` 与 `WDCS1` 认证加密层，但存在**标题页读档提前抹除离线时间戳**、**读取损坏静默回退导致 10s 自动保存覆写原档**、**沙盒备份键明文全局单例**、以及 **`App.tsx` 多处单会话 Ref/Tab 耦合** 四大工程隐患；绝不能简单把 `SAVE_STORAGE_KEY` 复制成 6 份了事，必须按统一存储适配层 + 轻量元数据索引 + 会话生命周期清理改造。
- **未确认事项**：项目当前无后端云同步服务器，因此跨设备“云存档同步”不在本次前端六槽位纯本地存储改造范围之内（仍保留现有 `WDCS1.` 密文导入导出承担跨设备迁移能力）。
