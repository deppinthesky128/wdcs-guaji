# Stage 18.6-B｜六槽位测试矩阵、风险登记与最小实施路线图（Test Matrix & Risk Register）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：覆盖六槽位存档系统完整验证测试矩阵（基础功能、六槽强差异数据隔离、持久化与异常中断、特殊系统、`localStorage` 安全性）、分维度工程风险等级台账，以及供后续独立阶段 `Stage 18.6-B` 执行的最小分步实施路径。
- **核心源码文件路径**：
  - [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)
  - [`src/game/systems/saveCrypto.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveCrypto.ts)
  - [`src/game/systems/cdkAndDiagnosticsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts)
  - [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx)
  - [`src/components/TitleScreen.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/TitleScreen.tsx)
  - [`src/components/ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx)
- **关键函数与数据结构**：`SaveSlotId`、`SaveSlotMetadata`、`SaveSlotIndexRegistry`、`initializeSaveSlotsStorage`、`saveStateToSlot`、`loadStateFromSlot`、`deleteSaveSlot`、`restoreSlotFromBackup`。
- **历史 CSV 基线核验**：23 份受保护历史 CSV 保持 `checked=23, mismatched=0`。

---

## 一、六槽位系统完整测试矩阵（Stage 18.6-B 实施阶段强制准出测试）

### 1.1 基础功能矩阵（12 项）
| 用例编号 | 场景 | 前置条件 | 预期断言结果 |
|---|---|---|---|
| `B-FUNC-01` | 首次无旧档启动 | `localStorage` 全空 | `slots[1..6]` 全为 `isOccupied=false`、`healthStatus='empty'`；标题页显示 6 个空槽位 |
| `B-FUNC-02` | 旧单存档自动迁移 | 仅存在 `wudao_changshenglu_save_v1`（含 `WDCS1` 与明文 JSON 两种子用例） | 原档自动迁入 **Slot 1** 且字段 `100%` 一致、`lastSavedAt` 未篡改；Slot 2–6 严格为空；迁移标记 `completed` |
| `B-FUNC-03` | Slot 1 继续修行 | 完成迁移后的 Slot 1 | 准确加载旧进度，仅扣算一次离线收益并更新 `Slot 1` 的 `lastSavedAt` |
| `B-FUNC-04`..`08` | Slot 2 / 3 / 4 / 5 / 6 分别新建 | Slot 1 有数据，目标槽位 `N` 为空 | 仅写入 `slot_v1_N` 与索引第 `N` 项；角色为默认初入状态；其余 5 槽字节哈希零变动 |
| `B-FUNC-09`..`10` | 6 个槽位分别读取与保存 | 6 个槽位均有档 | 修改 Slot `k` 并保存后，仅 `slot_v1_k` 变化，其余 5 槽内容及 `updatedAt` 保持不变 |
| `B-FUNC-11` | 删除单个存档 | 6 槽位全满 | 二次确认删除 Slot `k` 后，`slot_v1_k` 与 `slot_backup_v1_k` 清除，索引中 `k` 归零；其余 5 槽零影响 |
| `B-FUNC-12` | 删除后在原槽位重新新建 | Slot `k` 刚被删除 | 使用新角色名在 Slot `k` 新建并保存，不继承被删前角色的任何残余数据 |

### 1.2 强差异六槽位数据交叉隔离矩阵
构造 6 个极端差异化测试档案：
- **Slot 1**：角色「甲·凡人」，R05 锻骨，穿青竹剑，宠物 `pet_iron_ape` Lv.10，**Mod OFF（`unfrozen`）**，主线任务 1
- **Slot 2**：角色「乙·荒域」，R18 化神，穿三千道州装，宠物 `pet_kunpeng_chick` Lv.80，**Mod ON（`unfrozen`）**，解锁鲲鹏巢
- **Slot 3**：角色「丙·金仙封冻」，R24 太乙金仙，装备 `eq_emperor_dao_blade`，**Mod ON 永久冻结（`frozen_enabled`）**
- **Slot 4**：角色「丁·原版封冻」，R25 大罗金仙，**Mod OFF 永久冻结（`frozen_disabled`）**，未解锁任何 Mod 图
- **Slot 5**：角色「戊·仙王大后期」，R27 仙王，道树点亮「一刀斩」，Boss 冷却 `end_xianwang_1` 3600s，持有超越 `Number.MAX_SAFE_INTEGER` 的宠物 `bigint` 经验（如 `10^25`）
- **Slot 6**：角色「己·静音开荒」，R10 先天，`settings.soundEnabled = false`，`devModeUnlocked = true`

**交叉切换检验（`1 -> 5 -> 3 -> 4 -> 2 -> 6 -> 1` 多轮往返）**：
- 验证每一步切换后：`playerName`、`realmIndex`、`equipment`、`inventory`、`pets`（包括 BigInt 经验字符串与 `activePetId`）、`quests`、`unlockedMaps`、`modConfig.installedMods.perfect_zhetian.enabled` 与 `realmFreeze.status`、`bossRespawns`、`offlineMeta`、`daoTree`、`talents`、`settings.soundEnabled`、`devModeUnlocked`、`activeTab` **全部严格等于目标槽位真值**，绝无上一槽位字段泄漏。

### 1.3 特殊系统与持久/异常安全矩阵
| 用例编号 | 验证重点 | 测试断言 |
|---|---|---|
| `B-SPEC-01` | 宠物 `BigInt` 经验（`> 2^53` 至 `1e40`） | 在六槽保存/读取/滚存备份/旧档迁移全链路中十进制字符串与 `BigInt` 精确零误差 |
| `B-SPEC-02` | Mod 开关与 `R23+` 永久冻结锁 | `frozen_enabled` 与 `frozen_disabled` 切槽后不可突破，且 Slot 3 状态不会冻结或污染 Slot 1/2 |
| `B-SPEC-03` | Boss 5400s / 3600s 冷却时间 | Slot 5 击杀 Boss 进入冷却后切到 Slot 2 同地图，Slot 2 Boss 可正常挑战；切回 Slot 5 冷却仍准确延续 |
| `B-SPEC-04` | 离线收益独立且防重算 | ① 在标题页展示 6 槽位 10 次并刷新，**未点继续的槽位 `lastSavedAt` 不变**，待真实进入时离线时长准确完整；② 切槽加载不把 Slot 1 的离线时长发给 Slot 2 |
| `B-SPEC-05` | 沙盒隔离不跨槽 | 在 Slot 1 进入开发沙盒后返回标题页切 Slot 2，不会把 Slot 1 沙盒备份还原进 Slot 2 |
| `B-SAFE-01` | 单槽损坏零扩散与备份抢救 | 手动篡改 `slot_v1_2` 密文 1 字节 -> 启动校验 Slot 2 为 `corrupted` 且禁止自动新档覆写；Slot 1,3,4,5,6 100% 正常；点击恢复可从 `slot_backup_v1_2` 完整恢复 |
| `B-SAFE-02` | 迁移幂等性与中断恢复 | 迁移到 Slot 1 后重复触发迁移 5 次，Slot 1 不覆盖、Slot 2–6 保持空、不重复发离线收益；模拟索引写入前中断，再次启动能完成迁移 |
| `B-SAFE-03` | 写入溢出/超配额 Fail-Closed | 注入超限宠物 XP 或模拟 `localStorage.setItem` 抛 `QuotaExceededError`，验证已有有效槽位磁盘密文原封不动、不被清空 |
| `B-SAFE-04` | 多标签页并发锁 | 模拟两个 TabId 竞争同槽位，后进入页收到活跃锁冲突提示且旧 Tab 失去写锁后停止自动保存 |

---

## 二、Workstream B 总体风险评级与登记表

| 风险 ID | 风险描述 | 风险等级 | 缓解方案 |
|---|---|---|---|
| **`SAVE-RISK-01`** | 标题页预览调读取逻辑导致 6 槽 `lastSavedAt` 被改写、离线收益蒸发 | **高（Critical）** | 严格分离轻量索引 `slots_index_v1` 预览与 `loadStateFromSlot` 进入游玩写时间戳 |
| **`SAVE-RISK-02`** | 损坏存档读取失败回退初始角色，随后 10s 自动保存永久覆写原档 | **高（Critical）** | Fail-Closed 拦截 + `corrupted` 独立状态卡片 + 滚存备份 `_backup_v1_<N>` 还原 |
| **`SAVE-RISK-03`** | 切槽切换期 `App.tsx` React 定时器 / `latestStateRef` / 弹窗 / `DEV_BACKUP` 串写 | **高（High）** | 采用 `<ActiveGameSession key={slot:nonce} />` 彻底卸载重挂 + `saveId` 双重校检锁 + 按槽隔离沙盒备份 |
| **`SAVE-RISK-04`** | `localStorage` 5MB 配额在 6 大档 + 6 备份时逼近上限（实测后期约 `~3.46 MB` UTF-16） | **中（Medium）** | 单槽独立键写入 + 配额溢出时仅按需清理非活跃槽位 `_backup` 重试保底主档 |
| **`SAVE-RISK-05`** | 多标签页打开同槽位导致后写覆盖前写 | **中（Medium）** | `BroadcastChannel` + `localStorage` 心跳锁提示拦截与接管机制 |
| **`SAVE-RISK-06`** | 测试框架回归保护（既有测试依赖 `SAVE_STORAGE_KEY` 或 `exportSaveJson`） | **低–中** | 在 `saveSystem.ts` 保留旧导出函数签名作为 Slot 1 兼容外观（Facade），保证既有 `290` 个 CSV-safe 测试全数继续绿灯 |

---

## 三、建议分阶段最小实施路线图（供后续 `Stage 18.6-B` 拆解执行）

明确判定：**建议将六槽位系统作为独立阶段 `Stage 18.6-B` 实施，与 `Stage 18.6-A（R27 武器闭环）` 100% 解耦并行推进、分别测试、分别验收**。`Stage 18.6-B` 自身建议按如下 3 个增量步骤有序落地，每步皆可独立验证（总体风险评级：**中**）：

1. **Step 1（存储核心与迁移层 — 纯逻辑先验）**：
   - 在 `types.ts` 与 `saveSystem.ts` 新增 `SaveSlotId`、注册表读写、单槽加密主/备双写、`wudao_changshenglu_save_v1` 无损幂等迁入 Slot 1、按槽沙盒密钥隔离；保持原单档 API 兼容所有现有测试；先跑通全部存储层 & 迁移 & BigInt 单元测试。
2. **Step 2（会话生命周期与多标签锁 — `App.tsx` 重构）**：
   - 抽取 `<ActiveGameSession key={`${activeSlotId}:${sessionNonce}`} />` 实现 100% 运行时态与定时器卸载重挂；接入 `pagehide` 持久化与多标签页心跳锁。
3. **Step 3（入口 UI 与设置页接入 — `TitleScreen` / `ProgressionViews` / `Modals`）**：
   - 落地 6 槽位水墨卡片矩阵、新建/继续/删除强确认弹窗、损坏恢复 UI、导入密文至指定槽位，并在浏览器自动化下完成全量交互回归。

---

## 四、结论与未确认事项

- **结论**：六槽位系统架构方案、迁移事务边界、多槽位隔离、并发防护及完整测试矩阵均已就绪，具备直接启动独立实施阶段 `Stage 18.6-B` 的完整工程依据。
- **未确认事项**：无技术阻断项；唯余高境界存档删除二次确认门槛（常规二次按钮确认 vs 强制输入角色名/确认字样）待实施前交互拍板。
