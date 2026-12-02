# Stage 18.6-B｜六槽位存档数据结构与适配器设计（Six-Slot Data Model）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：针对已确认的“总共 6 个存档槽位（保留现有单档迁入 Slot 1 + 新增 5 个空槽位 Slot 2–Slot 6）”产品需求，结合 `localStorage` 5MB 配额约束、后期单档 `~148 KB`（`WDCS1` 密文）体量测算以及全 61 个 `GameState` 字段，设计适配本项目的独立存储键布局、数据结构、轻量索引清单、备份信封与加密兼容性策略。
- **核心源码文件路径**：
  - [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3555-L3636)
  - [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)
  - [`src/game/systems/saveCrypto.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveCrypto.ts)
  - [`src/game/systems/cdkAndDiagnosticsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts)
  - [`src/game/systems/modSaveMigration.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts)
- **关键函数与数据结构**：`SaveSlotId`（`1 | 2 | 3 | 4 | 5 | 6`）、`SaveSlotMetadata`、`SaveSlotIndexRegistry`、`SaveSlotEnvelope`、`SaveSlotReadResult`、`GameState`、`WDCS1.`。
- **历史 CSV 基线核验**：23 份受保护历史 CSV 保持 `checked=23, mismatched=0`。

---

## 一、核心存储拓扑决策：分键存储（索引清单 + 每槽位独立数据键 + 滚存备份键）

### 为什么不将 6 份 `GameState` 合并进单一 `localStorage` Key，也不机械复制 6 套散装模块键？
1. **配额与性能测算实证**：
   - 实测单个新建档明文 `17,035 B` / 密文 `23,105 chars`；后期 R27 Mod ON 档明文 `110,377 B` / 密文 `147,910 chars`（约 `144.4 KB` UTF-8 字符 / `~289 KB` UTF-16 内存）。
   - 若将 6 个后期档合并为一个单键：每次 10 秒自动保存需序列化 + ChaCha20 加密 + HMAC-SHA256 运算约 `~900 KB` 数据，单键写入阻塞主线程帧率且一次写入异常即损毁全部 6 个槽位！
2. **现行架构收敛优势**：
   - 全项目持久化业务字段已完整统一在 [`GameState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3555-L3636) 之下（共 59 初始字段 + 2 可选字段），无需切分为十几个子模块键。
3. **推荐存储键设计（Schema v3 / 键前缀 `wudao_changshenglu_`）**：

| 存储键名 | 用途 | 加密/格式 | 容量估计 | 读写时机 |
|---|---|---|---|---|
| `wudao_changshenglu_slots_index_v1` | 全局 6 槽位轻量索引注册表（含 `activeSlotId`、迁移标记 `legacyMigratedAt`、各槽 `SaveSlotMetadata`） | 明文 JSON（含元数据校检或轻签名） | `~2–4 KB` | 标题页展示 6 槽位立即只读读取；仅在新建/保存/删档/迁移时更新 |
| `wudao_changshenglu_slot_v1_1` .. `_6` | 对应 Slot `1..6` 的主存档密文载荷（直接存放现有完整 `GameState` 对应的 `WDCS1.` 密文，**确保与单档导入导出格式 100% 互通**） | `WDCS1.`（ChaCha20 + HMAC-SHA256） | `23 KB – 150 KB` / 槽 | 仅按需读写**当前操作槽位**，互不干扰 |
| `wudao_changshenglu_slot_backup_v1_1` .. `_6` | 每个槽位各自保留 1 份“上一已校验有效状态”滚存加密备份 | `WDCS1.`（与主载荷同构） | `23 KB – 150 KB` / 槽 | 主载荷更新校验前或稳定切出前滚动更新；主载荷损坏时用于一键恢复 |
| `wudao_changshenglu_save_v1`（遗留旧键） | 迁移前旧单存档 | 保持原状（仅在 Slot 1 迁移且滚动备份确认成功后再标记归档或保留只读容灾） | 原有大小 | 仅首次启动迁入 Slot 1 时读取；**严禁旧档未校验成功就 `removeItem` 删除！** |
| `wudao_changshenglu_dev_sandbox_backup_v1_<slotId>`（替换原无后缀键） | 开发者沙盒备份（改为**绑定槽位 + 仅随沙盒生命周期存在 + 走 `encryptSavePayload` 加密或内存备份**） | `WDCS1.`（或纯 React 内存备份 + `sessionStorage` 隔离） | 临时 `~150 KB` | 进入沙盒写、退出/切槽位清理，彻底杜绝跨槽还原串档 |
| `wudao_changshenglu_slot_lock_v1_<1..6>` | 同浏览器多标签页活跃锁（`tabId` + 心跳时间戳 `heartbeatAt`） | 轻量 JSON `< 200 B` | `< 1 KB` | 标签页在某槽位进入 `'playing'` 后每 3 秒续期，`beforeunload`/`pagehide` 释放 |

> **总存储预算安全边际**：即便 6 个槽位全部达到 R27 后期上限并各自携带 1 份滚存备份（12 份 × ~148K chars ≈ `1.73M` chars ≈ `3.46 MB` UTF-16），仍在常见浏览器 `5 MB`（约 `2.5M–5M` UTF-16 chars）安全配额内；如遇极端情况 `QuotaExceededError`（如浏览器设限更小），写入适配器可自动仅剔除最旧非活跃槽位的 `backup` 后重试主保存，绝不丢失当前主存档。

---

## 二、核心 TypeScript 数据模型建议（结合本项目现有 `GameState` 裁剪优化）

对照任务书第 4.4 节建议结构与当前项目代码，不建议把 `GameState` 机械拆成 10 个平行对象（`characterState` / `inventoryState` 等），因为 [`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts)、[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)、[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 全部直接以完整 [`GameState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3555) 为单一真值契约，且现有 `WDCS1.` 加密导入导出码也直接序列/反序列化 `GameState`。

**推荐采用“外层轻量索引 `SaveSlotMetadata` + 内层复用原 `GameState` 完整快照”设计**：

```typescript
export type SaveSlotId = 1 | 2 | 3 | 4 | 5 | 6;
export const SAVE_SLOT_IDS: readonly SaveSlotId[] = [1, 2, 3, 4, 5, 6];

export type SaveSlotHealthStatus = 'empty' | 'valid' | 'corrupted';

export interface SaveSlotPreviewData {
  realmName: string;          // 如 "太乙金仙·后期"（取自 getRealmByIndex / getDisplayRealm）
  combatPower: number;        // 最近一次保存时的战力快照（避免标题页全量算力开销）
  currentMapName: string;     // 当前所在地图名（如 "青溪新手村" / "界海"）
  modFreezeStatus: 'unfrozen' | 'frozen_enabled' | 'frozen_disabled';
  activePetName?: string | null;
}

export interface SaveSlotMetadata {
  slotId: SaveSlotId;
  isOccupied: boolean;
  healthStatus: SaveSlotHealthStatus;
  corruptedReason?: string;   // 仅当 healthStatus === 'corrupted' 时记录具体报错
  hasBackup: boolean;         // 对应 _backup_v1_<slotId> 是否可用
  saveId: string | null;
  characterName: string;
  realmIndex: number;
  level: number;
  createdAt: number | null;
  updatedAt: number | null;   // 最近成功落盘时间（对应 state.lastSavedAt）
  lastPlayedAt: number | null;// 最近一次实际在 'playing' 状态游玩/退出时间戳（严禁标题页预览篡改）
  playTimeSec: number;        // 映射自 state.statsTracker.totalPlaySeconds
  saveVersion: number;        // CURRENT_SAVE_VERSION (= 2 或升 3)
  modEnabled: boolean;        // perfect_zhetian 状态快照
  previewData?: SaveSlotPreviewData;
}

export interface SaveSlotIndexRegistry {
  schemaVersion: 2;           // 多槽位注册表结构版本
  lastActiveSlotId: SaveSlotId | null;
  legacyMigration: {
    status: 'not_needed' | 'completed' | 'failed';
    migratedAt: number | null;
    migratedFromKey?: string;
    sourceSaveId?: string;
  };
  slots: Record<SaveSlotId, SaveSlotMetadata>;
}
```

### 槽位数据读写适配器返回值模型（Fail-Closed 契约）

```typescript
export interface SaveSlotLoadResult {
  ok: boolean;
  slotId: SaveSlotId;
  state?: GameState;
  elapsedSec: number;         // 仅在真正确认进入该槽位时计算，同时做上界合理性钳位
  errorCode?: 'EMPTY' | 'DECRYPT_FAILED' | 'SCHEMA_INVALID' | 'BIGINT_OVERFLOW' | 'SLOT_MISMATCH';
  errorMessage?: string;
  canRestoreFromBackup: boolean;
}
```

**关键设计精妙之处**：
1. **`WDCS1.` 分享码单档导入导出 100% 向前兼容**：槽位存储键 `wudao_changshenglu_slot_v1_<slotId>` 内部保存的仍是与当前 [`exportEncryptedSave`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L388-L406) 完全同构的 `WDCS1.` 密文（`GameState` 含可选元字段 `slotId?: SaveSlotId`）。玩家在 Slot 3 导出的 `WDCS1.` 字符串，在任何版本甚至原单档导出文本对比测试中结构完全一致！
2. **标题页展示 0 副作用**：标题页只读 `SaveSlotIndexRegistry` 渲染 6 张槽位卡片（极速 < 1ms），绝对不触发 `decryptSavePayload` 全量解密，也绝对不改写任何槽位的 `lastSavedAt`！
3. **自动同步元数据助手 `extractSlotMetadataFromState(slotId, state, hasBackup)`**：每次保存某个槽位成功后，同步刷新 `SaveSlotIndexRegistry.slots[slotId]` 中的 `characterName`, `realmIndex`, `level`, `updatedAt`, `playTimeSec`, `modEnabled`, `previewData`，确保标题页展示永远与磁盘最新状态一致。

---

## 三、预计涉及改造的源码文件清单（为后续 `Stage 18.6-B` 实施提供精准范围）

| 源码文件 | 预计改动性质 | 改动说明 |
|---|---|---|
| [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) | 新增类型定义 | 新增 `SaveSlotId`、`SaveSlotMetadata`、`SaveSlotIndexRegistry`、`SaveSlotLoadResult` 等接口；`GameState` 保持核心结构兼容 |
| [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) | 核心扩展（保留原有单档 API 兼容或包装为 Slot 1 适配） | 新增槽位读写、元数据注册表、旧档幂等迁入 Slot 1、单槽备份/恢复、单槽删除、防错配校验（`saveId`/槽位一致） |
| `src/game/systems/saveSlotLock.ts`（建议新建纯逻辑模块） | 新增并发防护 | 封装多标签页同槽锁（`BroadcastChannel` + `localStorage` 心跳锁） |
| [`src/game/systems/cdkAndDiagnosticsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts) | 安全修复 | 将 `DEV_BACKUP_STORAGE_KEY` 改为按槽位隔离且加密存储（或纯内存沙盒备份），防止跨槽串档与明文泄密 |
| [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx) | 生命周期与状态隔离改造 | 引入 `activeSlotId` 状态机、标题页 6 槽位入口回调、严格串行切槽重置所有 Refs/UI 弹窗/`activeTab`、`pagehide` 监听、导入目标明确绑定当前激活槽位 |
| [`src/components/TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx) | 入口 UI 升级 | 在现有极简水墨风格与键鼠交互基础上展示 6 个可见存档槽位卡片、新建流、删除二次确认弹窗、损坏恢复提示 |
| [`src/components/ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx) | 设置页多槽位提示 | 展示当前游玩槽位编号（如 `槽位 2`），明确「立即保存 / 导入 / 清除当前槽位存档」仅作用于当前槽位，且支持返回标题页切换槽位 |
| [`src/components/Modals.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Modals.tsx) | 暂停与错误弹窗增强 | `PauseModal` 返回标题页时触发严格 flush 并允许切换其它槽位；新增损坏修复/多标签页冲突模态提示（或于标题页内聚渲染） |

---

## 四、结论与未确认事项

- **结论**：基于现有 `WDCS1.` 单档密文与全收敛 `GameState` 契约，最稳健、低耦合且不破配额的方案是**“轻量槽位索引键 + 6 个独立主存储键 + 6 个独立滚存备份键 + 按槽隔离的沙盒备份”**。该模型同时满足了 `~1.7–3.5 MB` 配额安全、单槽操作 `O(1)` 隔离、以及向后 100% 兼容既有单测试 API 与导出密文。
- **未确认事项**：`TitleScreen` 的 6 槽位同时展示在桌面端/移动端窄屏布局下是以“左栏主动作 + 右侧 2×3 槽位卡片网格”还是“左侧抽屉/折叠列表”呈现更契合视觉审美，在 `STAGE18_6B_UI_AND_INTERACTION_SPEC.md` 提出具体推荐布局待用户视觉拍板。
