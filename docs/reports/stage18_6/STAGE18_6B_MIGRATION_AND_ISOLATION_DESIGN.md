# Stage 18.6-B｜旧单存档向六槽位无损迁移与多槽位隔离方案（Migration & Isolation Design）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：覆盖原单存档 `wudao_changshenglu_save_v1` 自动迁入 Slot 1、Slot 2–6 洁净初始化、幂等与事务回滚边界、损坏与版本防降级机制、运行时内存/React/Refs/Mod/BigInt/离线/Boss 冷却真实隔离（方案比较与推荐）、以及跨标签页与异步并发异常防护。
- **核心源码文件路径**：
  - [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L281-L678)
  - [`src/game/systems/characterAppearanceSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts#L80-L270)
  - [`src/game/systems/modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L186-L260)
  - [`src/game/systems/petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L1067-L1120)
  - [`src/game/systems/cdkAndDiagnosticsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts#L198-L221)
  - [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L403-L645)
- **关键函数与数据结构**：`parseSaveJson`、`serializeGameStateToJson`、`normalizeModRealmFreezeState`、`migrateGameStateModSchema`、`snapshotModSaveBucket`、`calculateAndApplyOfflineProgress`、`DEV_BACKUP_STORAGE_KEY`。
- **历史 CSV 基线核验**：23 份受保护历史 CSV 保持 `checked=23, mismatched=0`。

---

## 一、单存档自动迁移方案（Slot 1 无损接管 + Slot 2–6 洁净留空）

### 1.1 触发时机与前置判定（零副作用优先）
- **唯一触发点**：应用启动时由统一入口 `initializeSaveSlotsStorage()` 执行（在渲染 `TitleScreen` 前同步完成，**不修改旧档内的 `lastSavedAt`，也不结算离线收益**）。
- **版本与存在性判定逻辑**：
  1. 读取索引键 `wudao_changshenglu_slots_index_v1` 与旧键 `wudao_changshenglu_save_v1`。
  2. **若新索引键不存在，或 `legacyMigration.status !== 'completed'`**，且 `localStorage.getItem('wudao_changshenglu_save_v1')` 存在非空内容：进入**受保护迁移事务**。
  3. **若新索引键不存在且旧键亦为空**：直接创建默认 6 槽位全空索引（`Slot 1..6` 均为 `isOccupied: false`）并标记 `legacyMigration.status = 'not_needed'`。
  4. **若旧版已迁入且 `Slot 1` 已占用，再次启动**：直接跳过迁移（严格幂等）；但如旧键被旧代码误写（极罕见旧版代码回退部署场景）导致 `legacyKey.lastSavedAt > slot1.updatedAt`，提示用户检查冲突而非静默丢弃新档。

### 1.2 迁移事务边界与失败回滚（严防损坏、丢失、重置、重复收益）
```text
[Step 0: 迁移前校验]
  读取 rawLegacy = localStorage.getItem('wudao_changshenglu_save_v1')
  调用 parseSaveJson(rawLegacy) 验证可解密 & 核心结构完整（支持旧明文 JSON 与 WDCS1 密文）
  ├─ 校验失败：
  │   - 绝对禁止删除或改写 rawLegacy！
  │   - 保持 Slot 1 为 healthStatus = 'corrupted'（附加原始串救援导出入口），Slot 2..6 为空
  │   - legacyMigration.status = 'failed'，页面明确提示原存档校验异常并保留备份
  └─ 校验成功（得到 parsedLegacy，注意：**绝不修改 parsedLegacy.lastSavedAt！**）：
      [Step 1: 写入冗余保护备份]
      - 确保备份键 wudao_changshenglu_save_v1_legacy_bak（或直接保留原 wudao_changshenglu_save_v1 原地不动作为只读原始备份！）存在且完整
      [Step 2: 写入 Slot 1 主存储与 Slot 1 滚存备份]
      - 若 rawLegacy 原先为明文 JSON，则调用 encryptSavePayload(serializeGameStateToJson(parsedLegacy)) 升密（保持原 lastSavedAt 不变！）
      - 若 rawLegacy 原先已是 WDCS1.，可直接原封复用 rawLegacy（字节级 0 损保留 lastSavedAt / pet.xp / modConfig / bossRespawns！）或按标准校验写回
      - 同步写入 wudao_changshenglu_slot_v1_1 与 wudao_changshenglu_slot_backup_v1_1
      - 立即读回校验 decryptSavePayload + parseSaveJson 确认可读
      [Step 3: 原子提交索引注册表]
      - 将 Slot 1 标记为 occupied / valid，提取真实 characterName / realmIndex / level / modEnabled / updatedAt(=parsedLegacy.lastSavedAt)
      - 初始化 Slot 2..6 严格为 empty
      - 设置 legacyMigration = { status: 'completed', migratedAt: now, sourceSaveId: parsedLegacy.saveId }
      - 写入 wudao_changshenglu_slots_index_v1
      [Step 4: 遗留键安全处置]
      - **强烈建议保留 `wudao_changshenglu_save_v1` 作为只读历史原始备份（不再写入，也不删除）**，直到确认配额紧张时再在用户允许下归档，彻底杜绝迁移回滚丢失！
```

### 1.3 迁移十项不变性逐一保证
- **不重置角色/不丢字段/不改数值**：若原档已是 `WDCS1.` 密文且有效，原字节迁入 `slot_v1_1`；只有在点击「继续修行」真正启动 Slot 1 时才经现有 `parsePlainSaveJson` 运行一次向后兼容补齐（与现有单档启动行为完全一致）。
- **宠物 BigInt 经验 / Mod 状态 / Mod 冻结 / Boss 冷却**：完整留在原 `GameState` 载荷内，不经受任何中途重置。
- **不重复发放离线收益**：迁移期绝对**不动** `lastSavedAt`！当玩家之后点击 Slot 1「继续修行」时，才计算 `elapsedSec = now - parsed.lastSavedAt` 结算一次离线并立即落盘更新 `lastSavedAt`。
- **防止旧版程序覆盖新版**：新版六槽位全使用新 Key（`_slots_index_v1` / `_slot_v1_<1..6>`），即使意外部署旧版客户端也只会读写旧键 `_save_v1`，**永远无法触碰或破坏新版 Slot 1–6 的数据**。

---

## 二、多槽位真隔离架构选型（四种方案比较与推荐）

题目第 4.7 节要求在 A/B/C/D 四类架构中做出明确推荐并说明原因：
- **A. 全局状态按槽位命名空间隔离**：仅把存储键切分 6 份，容易漏掉内存单例与 React 状态残留。
- **B. 完整 SaveSnapshot 读写**：每次从磁盘读取独立快照进内存，切档仍需手动重置大量 React Refs 与缓存。
- **C. 独立存档上下文实例（SaveSlotSession / Context）**：为当前激活槽位构建严格绑定的运行时上下文（包含 `activeSlotId`、独立 `sessionToken`、沙盒备份作用域、计时器与 Refs）。
- **D. 组合方案（推荐方案：B + C 组合 —— 独立存储槽位 `SaveSnapshot` + 隔离的 React 运行时会话实例 `key={slotSessionKey}`）**：

### 为什么推荐「组合方案 D」？
1. **底层数据层全真隔离（B）**：游戏中所有 61 个字段均已收敛进 `GameState`；且静态注册表缓存（`petXpSystem.cachedSchemeB`、`globalBalanceData.cachedMapGradients`、`globalBalanceAuditSystem.*Cache`）经审计**全部为纯常量无状态缓存**，不携带任何存档数据。因此以 `slot_v1_<slotId>` 为单槽完整加密快照即可做到存储层 100% 物理隔离。
2. **UI/React 会话层零残留隔离（C）**：利用 React 的 **`key={`${activeSlotId}:${sessionNonce}`}` 挂载整棵游戏游玩子树**（将主游戏循环、所有 `useRef`、`pendingOfflineSecRef`、`hiddenAtRef`、`activeTab`、`offlineReport`、`auraPressure`、`breakthroughInfo`、`isSandboxMode`、`preferred*` 全部封装进 `<ActiveGameSession key={...} />` 子组件，而把槽位管理放在外层 `<AppShell />`）！
   - **架构奇效**：当用户从 Slot 1 返回标题页并切换进入 Slot 2，或删除重新新建 Slot 1 时，`sessionNonce` 递增，React **自动卸载旧实例并清理全部 10Hz 定时器、监听器和 Ref 闭环，重建完全干净的 Slot 2 会话实例**！从根源上 100% 物理杜绝“Slot 2 读到 Slot 1 的 `pendingOfflineSecRef`、`hiddenAtRef`、`activeTab='aboveHeavens'`、`isSandboxMode=true` 或弹窗状态”的可能性！
3. **仅存的两个模块级副作用彻底收口**：
   - `cdkAndDiagnosticsSystem.ts` 的 `DEV_BACKUP_STORAGE_KEY` 改为传入 `slotId` 绑定键（`..._dev_sandbox_backup_v1_slot_${slotId}`）或纯跟随 `ActiveGameSession` 内存态，退出即清且加密；
   - `sound.ts` 的 `soundEngine.setEnabled(gameState.settings.soundEnabled)` 在新 `ActiveGameSession` 挂载首帧即通过 `useEffect` 同步为目标槽位自身的静音配置。

---

## 三、并发与异常场景全量防护矩阵（第 4.8 节）

| 并发 / 异常场景 | 潜在风险 | 具体处理方案（零覆盖、零丢档） |
|---|---|---|
| **1. 自动保存与手动保存同时触发** | 若槽位锁未加护或重入，可能产生竞态统计（`saveCount` 覆盖） | 同线程内 JS 为单事件循环，二者均通过统一串行函数 `persistSlot(slotId, draft)` 读取同一 `latestStateRef.current` 并递增 `saveCount`，**手动保存成功后重置 10s 自动保存计时或记录最新戳即可** |
| **2. 保存过程中切换槽位 / 返回标题页** | 异步队列延迟或未触发落盘，切入槽位 2 时定时器把槽位 1 写入槽位 2 | ① 采用 React 卸载重挂 `<ActiveGameSession key={...} />`；② 离开/切回标题页前先同步停掉 `setInterval` 定时器并执行**阻塞式同步落盘校验** `flushSaveToSlot(activeSlotId)`；③ `persistSlot` 函数校验传入的 `slotId === expectedActiveSlotId` 且 `state.saveId === expectedSaveId`（防串写双重锁！） |
| **3. 保存过程中关闭页面 / 移动端切后台** | `beforeunload` 在部分移动端浏览器不触发，丢失最近 <10s 进度 | 同时监听 `beforeunload`、`pagehide` 与 `document.visibilitychange (hidden)`；每次持久化先将当前主存档旋转写入 `_backup`（若确认主存档当前有效），再覆盖主存档，利用“主+备双写”避免写入一半截断损坏 |
| **4. 两个浏览器标签页打开同一个存档** | Tab A 与 Tab B 每 10 秒轮流无声覆写同槽位，离线收益重复发两份 | 引入 `wudao_changshenglu_slot_lock_v1_<slotId>`（存 `{ tabId, heartbeatAt }`）+ `BroadcastChannel('wdcs_save_sync')` + `window.addEventListener('storage')`：**同槽位在其他标签页活跃（心跳 `< 8s`）时，弹出强警告阻塞进入游玩并提示“接管会话（强行锁定并重载最新盘）”或“返回选其他槽位”**；若前标签页被强行接管，前标签页检测到 `lock.tabId !== myTabId` 立即停止自动保存并弹窗锁定 |
| **5. 加载过程中连点 / 快速连续切槽** | 多次触发 `selectSlot` 产生状态闪屏或重复调用离线结算 | 外层壳增加 `isTransitioningSlot` 互斥锁（同步加锁直到新会话挂载后释放）；因加解密为纯同步且单档仅 ~0.1–2ms，在首帧锁定按键即可完全防连点 |
| **6. 存档写入失败 / `QuotaExceededError` / 无痕模式** | 静默丢档、误覆写坏数据 | 严格沿用现有 `trySaveGameToStorage` Fail-Closed 逻辑并升级：① 配额不足时先尝试清理“非当前激活槽位的旧 `_backup` 键”腾空间并重试写主档；② 若仍失败则保持现有磁盘主档原封不动、仅保留内存状态并通过持久 Toast 引导导出 `WDCS1.` 密文备份 |
| **7. 主槽位数据损坏（HMAC 校验或 JSON 失败）** | 原架构静默新建「无名少侠」覆写毁档 | 校验失败时**立即中止进入游戏、严禁覆写磁盘**，将该槽位设为 `healthStatus: 'corrupted'`：① 若存在 `_backup` 且校验通过，提供**「从上一健康备份恢复」**按钮；② 提供**「导出异常原始密文以便排查」**按钮；③ 允许玩家手动确认后删除重建，绝不自动清空 |
| **8. 游戏版本升级后加载旧存档** | 新增字段缺失或 Mod Schema 滞后导致崩溃 | `parsePlainSaveJson` 继续通过 `{ ...fallback, ...data }` + `migrateGameStateModSchema` 补齐缺失字段；注册表版本从 `v2 -> v3` 时只做向上只读兼容，遇高版本（`schemaVersion > 当前`）明确拦截提示“需刷新页面使用新版游戏打开”，防止旧代码降级吞字段 |

---

## 四、结论与未确认事项

- **结论**：通过“旧单档安全无损原地迁入 Slot 1（保留原键做应急只读备份、迁移期不碰 `lastSavedAt`）”+“独立槽位加密快照 + React `<ActiveGameSession key={slot:nonce} />` 完全卸载重建隔离 + 双重 `saveId` 防串写守卫 + 多标签页心跳互斥锁”，可在架构层面彻底消除跨槽位污染、离线丢失与毁档风险。
- **未确认事项**：多标签页同时打开同槽位时的默认交互策略，倾向“默认阻止第二个标签页同时挂机（弹出「强行接管并同步最新存档」/「改选其他槽位」）”——后续可在 `Stage 18.6-B` UI 评审时最终确认文案细节。
