# Stage 18.6-B｜六槽位入口 UI 与交互规格说明书（UI & Interaction Spec）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：规范 [`TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx)、[`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx)、[`ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx) 及 [`Modals.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Modals.tsx) 的六槽位升级交互、键盘快捷键兼容、`?autostart=1` 既有启动参数兼容、新建/继续/删除/导入/损坏恢复弹窗流程。
- **核心源码文件路径**：
  - [`src/components/TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx#L1-L266)
  - [`src/components/ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L603-L934)
  - [`src/components/Modals.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Modals.tsx#L214-L266)
  - [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L403-L645)
- **关键函数与数据结构**：`TitleScreen`、`SaveSlotMetadata`、`handleStartNew`、`handleContinue`、`handleResetSave`、`PauseModal`、`?autostart=1`。
- **历史 CSV 基线核验**：23 份受保护历史 CSV 保持 `checked=23, mismatched=0`。

---

## 一、核心原则：严守“共 6 个槽位 + 单一入口无感融合”

1. **槽位总数绝对不变**：严格展示 **Slot 1 – Slot 6** 共 6 个可见存档槽位（旧存档自动出现在 Slot 1，Slot 2–Slot 6 初始为空）。
2. **禁止破坏现有标题页气质与启动流程**：
   - 保留 [`TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx) 的水墨云海主视觉、书法主标、朱文印章与左下留白构图；
   - 兼容自动化与玩家习惯的 **`?autostart=1`**（`App.tsx:406`）：若存在 `lastActiveSlotId` 且健康则自动进入该槽位；若全空则沿用既有逻辑自动新建或停留在主界面；
   - 保留 `Enter` / `Space` 快捷继续最近活跃槽位（未打开弹窗且存在可继续槽位时高亮显示默认焦点槽位，按回车即可秒进游戏）。

---

## 二、标题页六槽位布局与卡片信息规范

### 2.1 整体视觉布局
- **桌面端**：左侧保留书法标题 Lockup 与“最近修行槽位快捷继续 / 导入加密存档到空槽位”摘要；右侧（或中下部展开面板）呈 **2 列 × 3 行（共 6 槽位）** 紧凑水墨暗金卡片网格，保证一屏无滚动完整展示全部 6 个槽位。
- **移动端**：保留上方标题与下方 **1 列 6 卡片** 纵向流式排布，单卡操作按钮点击热区 `>= 44px`。

### 2.2 四种槽位状态卡片规格

| 槽位状态 | 卡片必须显示字段 | 卡片内交互动作 |
|---|---|---|
| **A. 已有正常存档（`isOccupied: true, healthStatus: 'valid'`）** | - 槽位编号徽标（`槽位 1` ~ `槽位 6`，最近游玩标记 `最近`）<br>- **角色名称**（`characterName`）<br>- **境界与等级**（`previewData.realmName` + `Lv.${level}`）<br>- **Mod 状态标签**（`原版` / `完美·遮天 Mod` + 若冻结则显示 `已锁定启用/关闭`）<br>- **最后游玩时间** & **存档更新时间戳**（`lastPlayedAt` / `updatedAt`）<br>- **累计游戏时长**（`formatDuration(playTimeSec)`）<br>- **存档版本**（`v${saveVersion}`，若含迁移备注则附极小徽标） | - 主按钮：**「继续修行」**（触发第 3.2 节切换加载流）<br>- 次按钮：**「删除」**（弹出第 3.3 节不可逆强确认弹窗） |
| **B. 空存档槽位（`isOccupied: false`）** | - 槽位编号（`槽位 2` 等）<br>- 状态标识：`空存档槽位`（虚线边框微光占位） | - 主按钮：**「新建角色 / 开启江湖」**（在卡片内或居中轻量弹窗输入道号/侠名，确认创建）<br>- 次按钮：**「导入密文到此槽」**（允许直接粘贴 `WDCS1.` 到指定空槽位，极大方便跨设备迁移与备份恢复而不覆写 Slot 1！） |
| **C. 损坏或校验异常槽位（`healthStatus: 'corrupted'`）** | - 醒目朱砂红边框：`存档异常（校验未通过）`<br>- 显示 `corruptedReason`（例如 `HMAC 签名不匹配 / 数据截断`）<br>- 保留原角色名线索（来自元数据） | - **「从上次健康备份恢复」**（仅当 `hasBackup === true` 且备份通过校验时高亮可用）<br>- **「导出异常原始密文」**（便于保留证据排查，绝不自动清空）<br>- **「删除损坏槽位」**（二次确认） |
| **D. 跨标签页锁定状态（检测到同槽位另一标签页心跳活跃）** | - 金色警示条：`当前槽位已在另一浏览器标签页运行中` | - 提供**「改选其他槽位」**与**「强行接管此槽位（将使原页签停止自动保存）」**选项 |

---

## 三、五大核心交互流程规格

### 3.1 新建存档流程（点击任意空槽位 `Slot N`）
1. 点击空槽位「新建角色」，显示命名输入区（默认 `'无名少侠'`，`maxLength=12`，聚焦输入框，`Esc` 返回、`Enter` 确认）。
2. 提交后严格校验目标槽位 `Slot N` 当前仍为空（或若为明确覆写流程须先走删除/确认）。
3. **纯净初始化约束**：
   - 直接调用 `createInitialGameState(playerName, now)` 并绑定 `slotId = N`；
   - **绝对不读取**其他 5 个槽位的任何人物、装备、宠物、任务、地图或 Mod 配置；
   - **不修改**既有的新手村起始物品（青竹剑、布衣、干粮、止血药）、`q_main_1_first_weapon` 等初始任务或任何成长数值；
   - **唯一持久化目标**：仅写入 `slot_v1_${N}`、`slot_backup_v1_${N}` 及更新索引 `slots_index_v1.slots[N]` 与 `lastActiveSlotId = N`。
4. 触发 `<ActiveGameSession key="${N}:${nonce}" />` 挂载并进入 `'playing'`。

### 3.2 继续修行与跨槽切换流程（点击已有槽位 `Slot M`）
按任务书第 4.5 节 9 步规范严格串行执行：
1. **校验与完整性检查**：只读读取并解密验证 `slot_v1_${M}`（包括 `BigInt` 经验、Schema 结构、目标 `slotId`），若失败立即进入 C 类「存档损坏处理流」，**禁止覆盖**。
2. **确保前槽位落盘完成**：若之前有激活非沙盒会话 `Slot K`，确保退出前已经调用 `flushSaveToSlot(K)` 并确认返回 `{ ok: true }`，停止原 `setInterval` 定时器。
3. **清理上一存档运行时状态**：通过切换 `activeSlotId = M` 且递增 `sessionNonce`，卸载旧 `<ActiveGameSession />` 实例，清理 `pendingOfflineSecRef`、`hiddenAtRef`、`offlineReport`、`auraPressure`、`breakthroughInfo`、`isSandboxMode` 及所有 `preferred*` 选中状态。
4. **加载目标存档并按需结算离线**：
   - 计算 `elapsedSec = Math.max(0, (now - loaded.lastSavedAt) / 1000)`；
   - 仅在**确认进入 `'playing'`** 时才更新 `loaded.lastSavedAt = now` 并立刻写盘防刷离线；
   - 若 `elapsedSec >= 10`，执行一次 `calculateAndApplyOfflineProgress(loaded, elapsedSec)` 并展示 `OfflineReportModal`。
5. **恢复目标存档专属状态**：
   - 恢复 `modConfig`（含 `realmFreeze` 与 `enabledMods`）、`pets`（含 BigInt）、`quests`、`unlockedMaps`、`bossRespawns`；
   - 若前一槽位处于 Mod 专属页签（如 `aboveHeavens`、`chronicle`、`exploration`）或 `'dev'` 诊断页签，新会话默认回到 `'home'` 并按新槽位权限重新计算 `visibleNavItems`；
   - 同步 `soundEngine.setEnabled(loaded.settings.soundEnabled)`。
6. **验证零残留**：断言内存中 `latestStateRef.current.saveId === loaded.saveId` 且后续所有 10s 自动保存只投递给 `Slot M`。

### 3.3 删除存档二次确认流程（强制安全门）
- 点击槽位 `Slot N`「删除」按钮后，弹出强警示模态框（**禁止使用浏览器原生易误触的 `window.confirm`**）：
  - 明确列出：**「确定要永久删除【槽位 N】吗？」**
  - 高亮显示：**角色名（`characterName`）**、**境界（`realmName`）**、**累计时长**；
  - 警示文案：**“删除后该槽位存档（及对应滚存备份）将永久清除，无法找回！其他 5 个存档槽位不会受到任何影响。”**
  - **高危槽位加强确认（可选推荐）**：若目标槽位 `realmIndex >= 13`（已破武入仙）或 `playTimeSec >= 3600`，要求点击二次确认按钮前需勾选确认复选框或输入角色名/“确认删除”（防止误删几百小时大档）。
  - 执行删除时**仅删除 `slot_v1_${N}`、`slot_backup_v1_${N}` 与 `slot_lock_v1_${N}`**，重置 `slots[N]` 为空状态；若 `lastActiveSlotId === N`，则切换为剩余最晚游玩的健康槽位或 `null`。

### 3.4 游戏内设置与暂停菜单适配
- **`PauseModal`（[`Modals.tsx:214-266`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Modals.tsx#L214-L266)）**：
  - 标题处展示当前所在槽位（如 `正在游玩：槽位 2 · 【剑尘】`）；
  - 「返回封面标题页」先同步 `flushSaveToSlot(activeSlotId)`（非沙盒），随后卸载游玩界面回到六槽位标题页（支持随时切去其他槽位）。
- **「系统设置与本地存档」（[`ProgressionViews.tsx:838-931`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L838-L931)）**：
  - 「立即保存」仅保存当前槽位并更新槽位索引预览；
  - 「导出加密存档」导出当前槽位 `WDCS1.`；
  - 「导入加密存档」明确提示“将覆盖**当前槽位 N**的进度”（并在导入前自动保存一份至 `_backup_v1_${N}` 以便后悔恢复）；
  - 原「清除本地存档并重开」更名为「删除当前槽位存档并返回选档页」，走标准二次确认且绝不波及其他 5 个槽位。

---

## 四、结论与未确认事项

- **结论**：上述交互规格在**零破坏现有启动流程、`?autostart=1` 与水墨审美**的前提下，将 6 个槽位完整接入主入口、游戏内设置页、导入导出与防误删体系，并彻底隔离预览（零篡改 `lastSavedAt`）与游玩期。
- **未确认事项**：删除高境界存档时的二次确认形式（仅强弹窗二次点击 vs 输入角色名/“删除”确认文本），建议在 `Stage 18.6-B` 实施前由用户确认偏好。
