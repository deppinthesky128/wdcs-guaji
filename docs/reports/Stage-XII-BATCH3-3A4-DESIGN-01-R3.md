# Stage XII-BATCH3-3A4-DESIGN-01-R3｜第三次独立审核问题修订报告

> **文档性质**：第三次设计审核修订报告（只读设计交付物，**未修改原设计报告、R1、R2、生产源码、测试源码、配置、依赖、存档及历史报告，未进入 `3A4-1` 源码实施，未合并至 `main`**）。
> **设计分支**：`test/xii-batch3-3a4-design-01`
> **父提交基线**：`b9ab68cfdac6adc30356f20321f0194e2dd29550`
> **固定源码基线**：`test/xii-batch3-3a3-2-r1` @ `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> **前序文档**：[`Stage-XII-BATCH3-3A4-DESIGN-01.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md)、[`Stage-XII-BATCH3-3A4-DESIGN-01-R1.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md)、[`Stage-XII-BATCH3-3A4-DESIGN-01-R2.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R2.md)
> **修订日期**：2026-12-07

---

## 一、R2 三个问题逐项修订对照表

| 修订编号 | R2 遗留缺陷摘要 | R3 修正方案摘要 | 影响范围（仅设计层） |
| :--- | :--- | :--- | :--- |
| **`R3-FIX-01`** | ① R2 分支 4A 人为将 `v12Corruption` 提升至 `95`，歪曲历史真实侵蚀值，且在删掉唯一原始 `fall_ominous` 标记后反过来依赖 `v12Corruption >= 95` 验证自身，导致单独修改 `v12Corruption` 即失效；<br>② R2 分支 4B 严格要求三字段同时成立，导致合法旧版 `3A3-2-R1` 存档只要单个字段（如 `v12Corruption` / `endingLocked` / `flag` / `endingReached`）被单独篡改即无法恢复。 | ① **绝不伪造 `95`**：4A 迁移完整保留原始真实侵蚀值，在 `badEndingEvidence` 写入不可自证的 `legacyMigrationProvenance` 迁移来源凭证，结合多通道（非单个可变字段）协同验证，单独修改任意单个普通状态字段均可恢复；<br>② **4B 单字段篡改自愈 + 严防低门槛伪造**：通过 4B 合法旧版特征集（侵蚀 `>=95`、`endingLocked`、`flag_v12_ending_corruption`、`endingReached`、`endingHistory`、`badEndingLockedReason`）的多重交叉校验，在允许合法旧档单个普通字段被改后自动恢复的同时，彻底拦截 `v12Corruption=0 + endingLocked + flag` 与孤立单字段伪造；<br>③ 明确本地客户端无法抵御外部离线全量多字段伪造的能力边界。 | `validateV12BadEndingEvidence`、`resolveV12AuthoritativeEndingState`、`ensureV12BadEndingAuthorityNormalized`、`cloneVolume12State` |
| **`R3-FIX-02`** | R2 未将“内存已触发终局”与“正式槽位已落盘”拆分为独立状态；未说明 `applyStateAction` 中当 `fn` 返回 `false` 但已触发坏结局时的处理顺序；持久化失败后的降级补救、重试与跨重启能力边界未充分展开。 | ① 明确拆分为 `terminalTriggered` 与 `terminalPersisted`；<br>② 规定 `applyStateAction` 先执行 `fn(next)` 后优先检查 `ensureV12BadEndingAuthorityNormalized(next)`，**即使 `fn` 返回 `false` 也绝不丢弃已触发终局**，且无视 `persist:false` 强制尝试落盘；<br>③ 明确 `settleV12CorruptionExposure`、`tickGame`、`advanceGame`、10Hz 主循环与 10s 自动保存精确提交顺序；<br>④ 持久化失败后内存锁死只读、提供重试落盘与立即导出 `WDCS1`、评估独立轻量锁记录可行性，并明确底层存储不可写时无法保证跨浏览器重启持久化。 | `App.tsx` (`applyStateAction` / 10Hz / autosave)、`engine.ts`、`volume12System.ts`、`saveSystem.ts` |
| **`R3-FIX-03`** | R2 仅针对 `primary` 为 `VALID` 且已锁坏结局的槽位拦截重置/导入/恢复；若 `primary` 已损坏但 `backup` 为旧正常档，或坏结局位于 `preRecovery`、`resetBackupArchive`、`resetTx`，仍可能通过同槽恢复/清理绕过。 | 统一 `inspectSlotBadEndingProtection(slotId, now)` 扫描全槽位 **5 类存储副本 + 交易日志 + 索引/终局登记**（`primary`、`backup`、`preRecovery`、`resetBackupArchive`、`devSandboxBackup`、`resetTx` / `interruptedResetTx`、`SaveSlotMeta`、`wdcs_v12_terminal_lock_*`）：<br>① 任一副本涉坏结局即严格封禁同槽恢复/重置/导入覆盖；<br>② `primary` 无法解析且存在旧正常 `backup` 时，仅当能**严格证明该槽从未涉足 V12 且无任何坏结局线索**（保留 `stage18_6b0_save_safety` 与 `stage18_8_six_slot_saves` 既有非 V12 恢复契约）才允许同槽恢复；凡无法证明者一律禁止同槽恢复，提供恢复至独立空槽位方案；<br>③ 保持六槽相互隔离。 | `saveSystem.ts`、`cdkAndDiagnosticsSystem.ts`、`App.tsx` |

---

## 二、R2 未修复问题的明确说明

为避免审查盲区，明确记录 R2 中尚未彻底闭环的四项漏洞及其在 R3 中的处置方式：
1. **R2 分支 4A 人为拔高 `v12Corruption` 至 `95` 的数据失真问题**：R2 为让重读时能过 `sanitizedCorruption >= 95`，强行把原本为 `0`（如 `3A3-2-26`）的旧档侵蚀改写成 `95`。这不仅混淆了“历史真实侵蚀值”与“兼容标记”，而且一旦事后 `v12Corruption` 被改为 `0`，R2 的 `validateV12BadEndingEvidence` 就会失效。**R3 彻底废除该人造 `95` 写入**，改为真实值 + 迁移来源凭证 + 多通道防单点失效验证。
2. **R2 分支 4B 强绑定三字段同在导致的脆性问题**：R2 要求 `v12Corruption >= 95 && endingLocked && flag_v12_ending_corruption` 三项缺一不可，虽堵住了 `0 + lock + flag` 伪造，却误杀了“合法 `3A3-2-R1` 旧档仅其中 1 个普通字段被篡改/丢失”时的自愈能力。**R3 改为结合旧版原因模板与历史记录的“核心锚点 + 辅助锚点”多通道验证**，实现“合法旧档改单字段可恢复，但低门槛拼凑伪造必拒”。
3. **R2 对 `applyStateAction` 中 `fn() === false` 与 `terminalPersisted` 失败流转未定义**：R2 未覆盖回调在触发 `100` 后返回 `false` 或 `persist: false` 的情形，也未区分 `terminalTriggered` 与 `terminalPersisted`。**R3 补齐状态区分、强制提交与失败降级边界**。
4. **R2 槽位保护仅盯 `primary === VALID` 的盲区**：未能拦截“`primary` 损坏 + `backup` 为旧正常档”以及坏结局藏在 `preRecovery`、`resetBackupArchive`、`interruptedResetTx` 中的同槽覆盖/恢复绕过。**R3 将检查范围扩展至槽位全部副本并新增“不能证明安全则禁同槽恢复”机制**。

---

## 三、修订后的权威坏结局证据模型（`R3-FIX-01`）

### 3.1 `Volume12BadEndingEvidence` 结构升级
在 [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) 中定义（纯可选数据，兼容 Schema 9 与 `WDCS1`）：

```ts
export type Volume12BadEndingEvidenceKind =
  | 'online_corruption_100'
  | 'legacy_fall_ominous_migrated'
  | 'legacy_corruption_100_normalized';

export type Volume12LegacyFallOminousSource =
  | 'flag_v12_ending_fall_ominous'
  | 'ending_reached_fall_ominous'
  | 'ending_history_fall_ominous'
  | '3a3_2_r1_legacy_triad';

export interface Volume12LegacyMigrationProvenance {
  sourceType: Volume12LegacyFallOminousSource;
  /** 迁移时刻存档中真实的有限侵蚀值 (0..100)，严禁人为抬高至 95 伪造历史 */
  historicalCorruptionAtMigration: number;
  /** 迁移时确实观察到的原始遗留来源标记列表（不得写入迁移产物 flag_v12_ending_corruption） */
  preservedOriginMarkers: readonly (
    | 'flag_v12_ending_fall_ominous'
    | 'ending_reached_fall_ominous'
    | 'ending_history_fall_ominous'
    | 'legacy_3a3_2_r1_bad_ending'
  )[];
  migratedAt: number;
}

export interface Volume12BadEndingEvidence {
  kind: Volume12BadEndingEvidenceKind;
  /** online_corruption_100 / legacy_corruption_100_normalized 必为 100；legacy_fall_ominous_migrated 为真实历史值 (0..100) */
  corruptionAtTrigger: number;
  triggerMapId: string | null;
  triggeredAt: number;
  reason: string;
  /** 仅 kind === 'legacy_fall_ominous_migrated' 时必填且受严格校验 */
  legacyMigrationProvenance?: Volume12LegacyMigrationProvenance;
}
```

### 3.2 `validateV12BadEndingEvidence` 统一验证契约
`validateV12BadEndingEvidence(evidence, ctx)` 必须与 `resolveV12AuthoritativeEndingState` 及 `ensureV12BadEndingAuthorityNormalized` 共享完全一致的验证规则：

1. **通用结构前置（任何 `kind` 缺一即拒）**：
   - `enteredAt !== null && Number.isFinite(enteredAt) && enteredAt > 0`；
   - `Number.isFinite(triggeredAt) && triggeredAt >= enteredAt && triggeredAt <= Math.max(now, Date.now()) + 86_400_000`；
   - `typeof reason === 'string'`、非空、`<= 240` 字符且精确匹配 `V12_BAD_ENDING_REASON_PREFIXES[kind]`（**严禁任意字符串**）。

2. **按 `kind` 细分的前因与防伪造校验**：
   - **`online_corruption_100`**：
     - `Number.isFinite(corruptionAtTrigger) && corruptionAtTrigger === 100`；
     - `triggerMapId !== null && isV12Map(triggerMapId)`；
     - 在非 `shatter_origin` 下，即使外层单个字段（`endingLocked`、`endingReached`、`flag_v12_ending_corruption` 或 `v12Corruption`）被单独篡改，该证据依然成立并恢复全局锁；若多通道全空且处于与当前存档完全矛盾的孤立注入态则按边界规则处理（至少需 `enteredAt > 0 && isV12Map(triggerMapId) && triggeredAt >= enteredAt`）。
   - **`legacy_corruption_100_normalized`**：
     - `Number.isFinite(corruptionAtTrigger) && corruptionAtTrigger === 100`；
     - `triggerMapId === null || isV12Map(triggerMapId)`；
     - 由历史有限 `v12Corruption >= 100` 归一化产生，一旦落盘持久化，后续单独改小 `v12Corruption`、改 `endingLocked=false`、删 flag 或清 `endingReached` 均不能解除锁定。
   - **`legacy_fall_ominous_migrated`**（**核心修正：不依赖人为写入的 95，也不依赖单个可变字段**）：
     - `Number.isFinite(corruptionAtTrigger) && corruptionAtTrigger >= 0 && corruptionAtTrigger <= 100`（真实记录，不强求 `>= 95`）；
     - `triggerMapId === null || isV12Map(triggerMapId)`；
     - **必须存在合法的 `legacyMigrationProvenance`**：
       - `sourceType` 为合法枚举值；
       - `historicalCorruptionAtMigration` 有限且与 `corruptionAtTrigger` 一致（若为 `3a3_2_r1_legacy_triad` 则必须 `historicalCorruptionAtMigration >= 95`！）；
       - `preservedOriginMarkers` 为非空合法枚举数组，且与 `sourceType` 一致（绝不允许把 `flag_v12_ending_corruption` 放进 `preservedOriginMarkers`）；
       - `Number.isFinite(migratedAt) && migratedAt >= enteredAt && migratedAt <= maxNow`。
     - **独立多通道抗单字段篡改验证（4A 迁移后 & 防伪造）**：
       统计当前状态中独立于 `v12Corruption` 之外的**未受损协同锚点数** `corroborationCount`：
       - 锚点 1：`rawEndingReached === 'corruption_ending'` 或 `rawEndingReached === 'fall_ominous'`
       - 锚点 2：`src.endingLocked === true`
       - 锚点 3：`plotFlags.includes('flag_v12_ending_corruption')` 或 `plotFlags.includes('flag_v12_ending_fall_ominous')`
       - 锚点 4：`rawEndingHistory.includes('corruption_ending')` 或 `rawEndingHistory.includes('fall_ominous')`
       - 锚点 5：`typeof rawBadEndingLockedReason === 'string' && matchesLegacyReasonTemplate(rawBadEndingLockedReason)`
       **判定规则**：
       - 若存在原始 `fall_ominous` 源（`flag_v12_ending_fall_ominous` / `rawEndingReached === 'fall_ominous'` / `rawEndingHistory.includes('fall_ominous')`）→ 直接有效；
       - 否则（已迁移完成、原始 `fall_ominous` 已按旧契约清理）：当 `legacyMigrationProvenance` 合法且 **`corroborationCount >= 3`** 时有效！
         - *验证效果*：在合法 4A 迁移后的存档中，`corroborationCount` 初始为 `5`（全部 5 个锚点均存在）。当测试单独篡改其中 **任意 1 个** 字段（改 `v12Corruption=0`、或改 `endingLocked=false`、或删 `flag_v12_ending_corruption`、或改 `endingReached='none'`）时，剩余 `corroborationCount` 仍为 **`4 >= 3`** → **100% 自动恢复坏结局锁并补齐被篡改字段**！而若有人仅构造单一 `flag` 或空壳 `evidence`（无合法 `legacyMigrationProvenance` 或缺少协同锚点），则 **`corroborationCount < 3` 或 provenance 校验失败 → 严格拒认！**

---

## 四、4A 与 4B 历史兼容迁移流程（`R3-FIX-01`）

### 4.1 统一 Priority 1–6 裁决流程

1. **Step 0（前置清洗）**：`sanitizeV12CorruptionValue(v12Corruption)`，`NaN`/`±Infinity` 归 `0`（`rawWasFinite = false`），有限值钳制 `[0, 100]`。
2. **Priority 1（真结局最高优先，不变）**：`hasExternalEvidence && flag_v12_ending_shatter_origin && isV12ShatterOriginWorldEvidenceComplete` → 权威结局为 `shatter_origin`，剥离一切坏结局标记与 `badEndingEvidence`。
3. **Priority 2（结构化坏结局证据）**：`validateV12BadEndingEvidence(v12.badEndingEvidence, ctx)` 通过 → 收敛为 `corruption_ending`，恢复全部锁定字段，**不覆盖或抬高历史真实侵蚀值**（仅 `online_corruption_100` / `legacy_corruption_100_normalized` 类将篡改偏离的 `v12Corruption` 修复回 `100`；`legacy_fall_ominous_migrated` 保留其真实历史侵蚀值）。
4. **Priority 3（历史 `100` 无标记旧档归一化）**：`enteredAt > 0 && rawWasFinite && sanitizedCorruption >= 100 && !(!hasExternalEvidence && rawEndingReached === 'shatter_origin')` → 归一化为 `corruption_ending`，生成 `badEndingEvidence (kind: 'legacy_corruption_100_normalized', corruptionAtTrigger: 100)`。
5. **Priority 4A（原始 `fall_ominous` 历史迁移）**：`enteredAt > 0` 且满足以下之一：
   - `plotFlags.includes('flag_v12_ending_fall_ominous')`
   - `rawEndingReached === 'fall_ominous'`
   - `rawEndingHistory.includes('fall_ominous')`
   → 迁移为 `corruption_ending`，**保留真实 `sanitizedCorruption`（绝不人为改为 `95`）**，生成 `badEndingEvidence`（`kind: 'legacy_fall_ominous_migrated'`, `corruptionAtTrigger: sanitizedCorruption`, `legacyMigrationProvenance: { sourceType, historicalCorruptionAtMigration: sanitizedCorruption, preservedOriginMarkers, migratedAt: now }`），设 `endingLocked = true`、补 `flag_v12_ending_corruption` 并剥离 `flag_v12_ending_fall_ominous`。
6. **Priority 4B（无 `badEndingEvidence` 的旧版 `3A3-2-R1` 坏结局兼容与单字段损坏恢复）**：
   针对尚未写入 `badEndingEvidence` 的旧版 `3A3-2-R1` 坏结局存档（特征为：曾同时具备 `v12Corruption >= 95`、`endingLocked === true`、`flag_v12_ending_corruption`、`endingReached === 'corruption_ending'`、`endingHistory` 含 `'corruption_ending'`、`badEndingLockedReason` 命中旧版原因模板）：
   - **标准路径（完整旧档）**：`enteredAt > 0 && rawWasFinite && sanitizedCorruption >= 95 && endingLocked === true && plotFlags.includes('flag_v12_ending_corruption')` → 迁移为 `corruption_ending` 并写入 `badEndingEvidence`（`kind: 'legacy_fall_ominous_migrated'`, `sourceType: '3a3_2_r1_legacy_triad'`）。
   - **单字段受损恢复路径（防止合法旧档改 1 个普通字段即失效，同时严防伪造）**：
     统计旧版坏结局其余**独立强特征**（要求 `enteredAt > 0`）：
     - 特征 A：`rawWasFinite && sanitizedCorruption >= 95`
     - 特征 B：`endingLocked === true`
     - 特征 C：`plotFlags.includes('flag_v12_ending_corruption')`
     - 特征 D：`rawEndingReached === 'corruption_ending'` 且 `rawEndingHistory.includes('corruption_ending')`
     - 特征 E：`typeof rawBadEndingLockedReason === 'string' && matchesLegacy3A3_2_R1ReasonTemplate(rawBadEndingLockedReason)`
     **恢复条件**：仅当 **`(特征 A+B+C 同时成立)`** **OR** **`(特征 D 与特征 E 同时成立，且 A/B/C 三项中至少两项成立)`** 时，判定为“合法 `3A3-2-R1` 旧档单字段受损”，执行迁移并补全 `badEndingEvidence`！
     - *严密性验证*：
       - 若合法 `3A3-2-R1` 旧档**单独把 `v12Corruption` 改为 `0`**：特征 D+E 成立且 B+C（2/3）成立 → **成功恢复**！
       - 若合法 `3A3-2-R1` 旧档**单独把 `endingLocked` 改为 `false`**：特征 D+E 成立且 A+C（2/3）成立 → **成功恢复**！
       - 若合法 `3A3-2-R1` 旧档**单独删除 `flag_v12_ending_corruption`**：特征 D+E 成立且 A+B（2/3）成立 → **成功恢复**！
       - 若合法 `3A3-2-R1` 旧档**单独把 `endingReached` 改为 `'none'`**：特征 A+B+C 三项同时成立 → **成功恢复**！
       - 若攻击者伪造 **`v12Corruption = 0 + endingLocked = true + flag_v12_ending_corruption`**：特征 A 为假、且缺少真实旧版历史 `endingHistory`/`badEndingLockedReason`（D+E 不成立）→ **落入 Priority 5，Fail-Closed 拒绝！**
       - 若仅有孤立 `endingLocked = true` 或孤立 `flag_v12_ending_corruption`：A/D/E 均不成立 → **落入 Priority 5，Fail-Closed 拒绝！**
7. **Priority 5（Fail-Closed 伪造拦截）**：剥离孤立 `flag_v12_ending_corruption` 与非法 `badEndingEvidence`；若无有效 `seal_darkness`，收敛为 `endingReached = 'none'`、`endingLocked = false`。
8. **Priority 6（常规结局）**：有效 `seal_darkness` 或 `'none'`。

---

## 五、首次坏结局触发、提交与持久化状态图（`R3-FIX-02`）

### 5.1 双层终局状态定义
- **`terminalTriggered: boolean`**（会话/状态派生标志）：一旦本次在线操作或 Tick 将 `v12Corruption` 推至 `>= 100`（且非有效 `shatter_origin`）并原子生成完整 `badEndingEvidence`，该值立即置为 `true`（也可由 `resolveV12AuthoritativeEndingState(state).isBadEndingLocked` 实时判定）。
- **`terminalPersisted: boolean`**（持久化确认状态，由 `App.tsx` 会话与 `saveSystem.ts` 返回值共同维护）：仅当包含完整坏结局锁态的存档已通过 `guardedSaveGameToSlot`（写 `backup` + 写 `primary` + 回读自检）成功落盘后置为 `true`；若 `persistIfFormal` 返回 `{ ok: false }`，保持 `terminalPersisted = false`。

### 5.2 完整状态转换图

```mermaid
stateDiagram-v2
    [*] --> ActivePlay: "正常游玩 (terminalTriggered=false, terminalPersisted=false)"

    ActivePlay --> StageA_PreLocked: "每次 tick / applyStateAction 前执行:<br/>preLocked = ensureV12BadEndingAuthorityNormalized(state)"
    StageA_PreLocked --> GlobalReadOnly: "preLocked === true<br/>拒绝任何进度修改 (V1-V12 停摆)"
    StageA_PreLocked --> ExecuteStep: "preLocked === false<br/>执行业务操作 / fn(next) / tickGame"

    ExecuteStep --> NormalCommit: "!postLocked (未达 100)<br/>若 fn 返回 false 则丢弃草稿; 否则正常提交"
    NormalCommit --> ActivePlay

    ExecuteStep --> FirstTriggered: "!preLocked && postLocked === true (首次达到在线 100!)<br/>settleV12CorruptionExposure 生成完整 badEndingEvidence + 清 idle<br/>tickGame/advanceGame 立即中止同帧剩余奖励与子步<br/>(即使 fn 返回 false 也绝不丢弃终局转换!)"

    FirstTriggered --> ForceMemoryCommit: "强制写入 latestStateRef.current = next & setGameState(next)<br/>terminalTriggered = true (无视 persist:false)"
    ForceMemoryCommit --> ForcePersistAttempt: "立即调用 persistIfFormal(next) 尝试落盘 (+可选写轻量 terminalLock)"

    ForcePersistAttempt --> TerminalPersisted: "saveRes.ok === true<br/>terminalPersisted = true<br/>跨刷新/重登进入槽位级持久锁"
    ForcePersistAttempt --> PersistFailedReadOnly: "saveRes.ok === false (如配额满/无痕模式禁用)<br/>terminalPersisted = false<br/>【内存保持坏结局只读, 严禁回滚!】"

    PersistFailedReadOnly --> RetryPersist: "用户点击【重试写入】或 10s 自动保存重试<br/>(不推进任何游戏数值)"
    RetryPersist --> TerminalPersisted: "重试成功 -> terminalPersisted = true"
    RetryPersist --> PersistFailedReadOnly: "连续失败 -> 仍停全部进度; 引导【紧急导出 WDCS1】"
    PersistFailedReadOnly --> BoundaryRestart: "若浏览器未落盘前被强行刷新/关闭<br/>(能力边界: 重启后从最后一次已落盘旧快照恢复)"

    TerminalPersisted --> GlobalReadOnly: "后续 10Hz tick / V1-V12 操作全走阶段 A 拒绝;<br/>仅允许只读查看 / 导出 / 切槽 / 空槽建档"
```

### 5.3 各入口精确提交顺序（含 `fn` 返回 `false` 与自动保存）
1. **`settleV12CorruptionExposure` → `tickGame` → `advanceGame`**：
   - 在 `tickGame` 中，`settleV12CorruptionExposure` 位于 `tickCombat` / 修炼 / 采集 / 锻造 **之前**；一旦返回 `triggeredBadEnding: true`（同步清空 `activity = idle` 与 `combat`），`tickGame` **立即 `return events`**，`advanceGame` **立即 `break`** 退出剩余子步并跳过 `bossRespawns` 减时，彻底保证**同帧战斗击杀与侵蚀 `100` 冲突时零后续奖励发放**。
2. **`applyStateAction(fn, options)`（`App.tsx:694`）执行顺序**：
   1. **克隆草稿**：`const next = structuredClone(latestStateRef.current);`
   2. **阶段 A（执行前门禁）**：`const preLocked = ensureV12BadEndingAuthorityNormalized(next);`
      - 若 `preLocked === true`：若刚自愈了未落盘的历史 `100` 偏移（无进展修正），可尝试静默持久化该只读锁态；随即弹出只读提示并 **`return false`**，**绝不执行 `fn(next)`**。
   3. **执行业务回调**：`const fnRes = fn(next);`
   4. **阶段 B（执行后终局强制提交优先于 `fnRes === false`）**：`const postLocked = ensureV12BadEndingAuthorityNormalized(next);`
      - 若 `!preLocked && postLocked === true`：**无论 `fnRes` 是否为 `false`，也无论 `options?.persist` 是否为 `false`**，必须强制提交：
        `latestStateRef.current = next; setGameState(next);`
        并立即执行 `const saveRes = persistIfFormal(next, { syncReactState: false });` 更新 `terminalPersisted = saveRes.ok`；返回 `true`（告知 UI 已触发终局转换并阻止后续分支回退）。
      - 若 `!postLocked`：按原有流程，`if (fnRes === false) return false;` 否则正常 `syncLeaderboardPeakCombatPower(next)`、按 `options?.persist` 存盘并更新 React 状态。
3. **10Hz 主循环与 10s 自动保存定时器**：
   - `10Hz setInterval`：先检 `ensureV12BadEndingAuthorityNormalized(latestStateRef.current)`，若为 `true` 则直接 `return`（不调 `advanceGame`，零消耗、零推进）；执行 `advanceGame` 后若检测到首次触锁（`!preLocked && postLocked`），立即强制提交内存态并当帧调 `persistIfFormal(next)`。
   - `10s saveInterval`：若已进入 `terminalTriggered && !terminalPersisted`，继续用只读态 `latestStateRef.current` 重试 `persistIfFormal` 直至成功；若已 `terminalPersisted === true`，仅保留不变状态不刷写进度（或不再改写 `backup` 为重复态）。
4. **独立轻量恢复登记评估与能力边界**：
   - **评估结论**：可在 `saveSystem.ts` 为每个槽位增设一个超轻量只读终局锁登记键 `wdcs_v12_terminal_lock_${namespaceId}`（仅约 ~200B JSON，含 `saveId` + `badEndingEvidence`），在 `persistIfFormal` 主存盘前/失败时尝试写入（**注意**：若浏览器整个 `localStorage` 处于无痕禁用或配额完全耗尽状态，该轻量键同样会抛出 `QuotaExceededError` / `SecurityError`；若运行在无持久化后端的纯内存中，IndexedDB 亦非同步原子事务）。
   - **能力边界诚实声明**：因此若底层存储完全不可写且用户未通过**【重试写入】**或**【紧急导出 `WDCS1`】**保存，在强制刷新或重启浏览器进程后，客户端**无法实现**跨浏览器重启的绝对不可逆持久化，会回退至上次已成功落盘的旧快照。

---

## 六、六槽位全副本保护矩阵（`R3-FIX-03`）

### 6.1 统一全副本扫描判定 `inspectSlotBadEndingProtection(slotId, now)`
针对目标槽位 `slotId`（及兼容单槽位 `LEGACY_SINGLE_SAVE_KEYS`），统一扫描该命名空间下的全部数据载体：
1. `keys.primary`（`wdcs_save_slot_N`）
2. `keys.backup`（`wdcs_save_backup_slot_N`）
3. `keys.preRecovery`（`wdcs_save_pre_recovery_slot_N`）
4. `keys.resetBackupArchive`（`wdcs_save_reset_backup_archive_slot_N`）
5. `keys.devSandboxBackup`（`wdcs_dev_sandbox_backup_slot_N`）
6. `keys.resetTx`（`wdcs_save_reset_tx_slot_N` 解析 `interruptedResetTx`）
7. 槽位索引元信息 `SAVE_SLOTS_INDEX_KEY` 中对应 `SaveSlotMeta`（扩展只读标注 `badEndingLocked?: boolean`）及独立登记键 `wdcs_v12_terminal_lock_${slotId}`。

### 6.2 全场景保护矩阵（四大操作入口统一遵守）

| 槽位副本状态组合 | `recoverSaveSlotFromBackup(slotId)` | `performProtectedSlotResetTransaction(slotId)` (`normal_reset`/`abandon_corrupted`) | `importEncryptedSaveIntoSlot(slotId, raw)` | `createNewSaveInSlot(slotId)` | 安全隔离替代出口 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **1. `primary` 为坏结局，`backup` 为旧正常档** | **拒绝**（禁同槽以旧档盖新锁） | **拒绝** | **拒绝** | **拒绝**（槽已占用） | 允许导出 `primary`；若要重玩，在**其他空槽**新建或导入（原坏结局槽位字节零改动） |
| **2. `primary` 损坏（无法解析），`backup` 为旧正常档** | **按风险判定：** ① 若任一副本/`slotMeta`/`terminalLock`/`resetTx` 含坏结局，或 **`backup` / `slotMeta` 显示已涉 V12（如 `enteredAt > 0` 或 `Mod+R29`）**，或无法验证 `slotMeta` 身份 → **无法证明安全，绝对禁止同槽恢复！**<br>② 仅当全部副本均无坏结局、无 `terminalLock`、且 `backup` 与 `slotMeta` 明确未进入 V12（兼容 `stage18_8_six_slot_saves` 早期非 V12 恢复测试）才允许同槽恢复。 | **拒绝**（当存在任何坏结局迹象或无法排除 V12 坏结局风险时禁止清槽重置；仅普通非 V12 损坏档可用 `abandon_corrupted`） | **拒绝**（凡存在坏结局迹象或高风险损坏槽位禁止导入覆盖） | **拒绝**（`hasAnySlotStorageArtifacts` 非空） | 提供 **`recoverSaveSlotBackupIntoEmptySlot(srcSlotId, targetEmptySlotId)`**（将正常 `backup` 恢复至**另一完全空槽位**并分配新 `saveId`，**原损坏槽位及其所有副本完整保留不动**） |
| **3. `primary` 为正常档，`backup` 为坏结局档** | **拒绝**（不可把正常档当作可替换现场覆盖坏结局记录；需将坏结局锁升格恢复） | **拒绝**（`backup` 含坏结局锁，严禁重置擦除） | **拒绝** | **拒绝** | 对齐槽位锁态（`backup` 坏结局优先防回滚），禁止清除该槽锁 |
| **4. `preRecovery` 为坏结局档** | **拒绝**（即使 `primary` 损坏或看似正常，严禁跳过坏结局覆盖） | **拒绝** | **拒绝** | **拒绝** | 原槽锁定不可清除；新游戏请使用其他空槽位 |
| **5. `resetBackupArchive` 包含坏结局档** | **拒绝** | **拒绝** | **拒绝** | **拒绝** | 同上 |
| **6. `interruptedResetTx` 涉及坏结局档**（`resetTx` 存在且任一关联备份/登记含坏结局，或 `prevPrimaryWasValid` 下无法排除坏结局） | **拒绝**（不得用旧正常 `backup` 擦除中断前的坏结局状态） | **拒绝** | **拒绝** | **拒绝** | 仅可导出或切换至其他独立空槽位 |
| **7. 全槽位完全为空（`MISSING` 且 5+1 键全无）** | **拒绝**（无备份） | **允许 `start_new` 建档** | **允许**（若导入体自身含有效坏结局则新槽即带锁） | **允许**（分配独立 `saveId`，绝不碰其他坏结局槽位） | 六槽互相物理键隔离，绝不传染锁 |

---

## 七、新增测试编号与 E01–E20 映射

> 全部新增细粒度测试均规划写入 [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts)（**本阶段仅编制规划，尚未修改任何测试文件**）；另按 `D03` 同步 `stage_xii_batch3_3a3_2_r1.test.ts` `R1-B-03` 与 `stage_xii_batch3_3a3_2.test.ts:921` (`3A3-2-27` Case 1)。

| 新测试编号 | 所属修正 | 批次 | 场景与核心断言 | E01–E20 映射 |
| :--- | :---: | :---: | :--- | :---: |
| **`R3-T-01`** | `R3-FIX-01` | `3A4-1` | 4A 真实 `fall_ominous` 迁移后**保留真实侵蚀值（不人工改写 95）**，随后**单独修改 `v12Corruption`**（如 `96 → 0` 或 `0 → 50`）仍恢复合法 `corruption_ending` 锁 | **E17 / E16** |
| **`R3-T-02`** | `R3-FIX-01` | `3A4-1` | 4A 迁移后**单独修改/删除 `endingLocked = false`** → 重载/对账/任意入口自动恢复 `endingLocked = true` | **E16 / E17** |
| **`R3-T-03`** | `R3-FIX-01` | `3A4-1` | 4A 迁移后**单独删除 `flag_v12_ending_corruption`** → 自动恢复锁定并补回 flag | **E16 / E17** |
| **`R3-T-04`** | `R3-FIX-01` | `3A4-1` | 4A 迁移后**单独修改 `endingReached = 'none'` / `'seal_darkness'`** → 自动恢复 `'corruption_ending'` | **E16 / E17** |
| **`R3-T-05`** | `R3-FIX-01` | `3A4-1` | **4B 合法旧版 `3A3-2-R1` 存档**分别单独修改 ① `v12Corruption`、② `endingLocked`、③ 坏结局 flag、④ `endingReached` 四种情形均恢复 `corruption_ending` | **E17 / E16** |
| **`R3-T-06`** | `R3-FIX-01` | `3A4-1` | **伪造反例集合**：① `v12Corruption=0 + endingLocked=true + corruption flag`；② 孤立单 flag；③ 孤立 `endingLocked=true`；④ 伪造 `legacy_fall_ominous_migrated`（无合法 provenance / 产物自证 / `corroboration < 3` / 非法 reason）→ **全部 Fail-Closed 拒绝**（同步 `D03`） | **E16** |
| **`R3-T-07`** | `R3-FIX-01` | `3A4-1` | 有效 11 项实证 `shatter_origin` 与上述 4A/4B 证据冲突时，真结局最高优先级**绝对不回退** | **E18** |
| **`R3-T-08`** | `R3-FIX-02` | `3A4-1` | `99 → 100` 正常首次触发与成功落盘（`terminalTriggered=true`, `terminalPersisted=true`, `badEndingEvidence` 完整） | **E01** |
| **`R3-T-09`** | `R3-FIX-02` | `3A4-1` | `applyStateAction(fn, { persist: false })` 下首次触发在线 `100` → 仍强制落盘 | **E01** |
| **`R3-T-10`** | `R3-FIX-02` | `3A4-1` | 首次落盘失败（模拟 `localStorage` 抛 `QuotaExceededError`）→ `terminalPersisted=false`，但内存仍锁定全局只读，绝不回滚 | **E01** |
| **`R3-T-11`** | `R3-FIX-02` | `3A4-1` | 连续多次落盘失败期间执行 `tickGame` / 战斗 / 净蚀 / V1–V11 操作 → 游戏进度 **0 推进** | **E01** (`D01`) |
| **`R3-T-12`** | `R3-FIX-02` | `3A4-1` | 落盘失败后执行【重试写入】成功 → `terminalPersisted=true`，重载后锁定状态保持 | **E01 / E14** |
| **`R3-T-13`** | `R3-FIX-02` | `3A4-1` | 会话退出重载区分：已持久化 (`terminalPersisted=true`) 重载维持锁；未持久化即进程强杀时从最后一次落盘旧快照恢复（能力边界实证） | **E14 / E01** |
| **`R3-T-14`** | `R3-FIX-02` | `3A4-1` | 同帧战斗即将击杀 Boss 与在线侵蚀达 `100` 冲突 → 当帧中止 `tickCombat`，严禁发放击杀铜钱/经验/掉落 | **E01 / E03** |
| **`R3-T-15`** | `R3-FIX-02` | `3A4-1` | `applyStateAction(fn)` 中 `fn` 返回 `false` 但内部已触发侵蚀 `100` → 绝不丢弃终局转换，强制提交并尝试落盘 | **E01** |
| **`R3-T-16`** | `R3-FIX-03` | `3A4-1` | `primary` 为坏结局 + `backup` 为旧正常档 → `recoverSaveSlotFromBackup` / 重置 / 导入全部拒绝 | **E14** |
| **`R3-T-17`** | `R3-FIX-03` | `3A4-1` | `primary` 损坏 + `backup` 为旧正常档（涉 V12 高风险场景）→ 禁止同槽恢复，仅允许导出/恢复到另一空槽；同时验证非 V12 早期损坏档兼容 `stage18_8_six_slot_saves` | **E14** |
| **`R3-T-18`** | `R3-FIX-03` | `3A4-1` | `primary` 为正常档 + `backup` 为坏结局档 → 禁止同槽重置/导入覆盖并恢复坏结局锁 | **E14** |
| **`R3-T-19`** | `R3-FIX-03` | `3A4-1` | `preRecovery` 为坏结局档 → 禁止同槽恢复/重置/导入 | **E14** |
| **`R3-T-20`** | `R3-FIX-03` | `3A4-1` | `resetBackupArchive` 包含坏结局档 → 禁止同槽恢复/重置/导入 | **E14** |
| **`R3-T-21`** | `R3-FIX-03` | `3A4-1` | `interruptedResetTx` 涉及坏结局档 → 禁止通过完成/恢复交易回到旧正常档 | **E14** |
| **`R3-T-22`** | `R3-FIX-03` | `3A4-1` | 六槽混合正常、坏结局、真结局存档时导入、重置、恢复与切换严格隔离（含有效坏结局导入保留锁） | **E14 / E18** |
| **`R3-T-23`** | `R3-FIX-03` | `3A4-1` | 在其他空槽执行建档、恢复、导入或切槽，原坏结局槽位 `primary`/`backup`/`preRecovery`/`resetBackupArchive`/`resetTx` 原始存储字节完全不变 | **E14** (`D01`) |

*注：原有 `E01–E20` 矩阵（`DESIGN-01-R1` 第五节）及 `R1-FIX-02`（离线时间窗口幂等、3 种窗口示例、非 V12 不误消费 `v12LastSettledAt`）、`D02`（13 阶被动抗蚀 `0.10 + 0.05 * order`、总上限 `0.85`）、`E19` 数值清洗全部原样保留，与以上 `R3-T-01 ~ R3-T-23` 共同构成完整回归清单。*

---

## 八、本地存储不可回滚能力边界

1. **应用内可防可控保障（严格负责，绝不推诿给“外部边界”）**：
   - 任何游戏内操作（V1–V12 战斗/修炼/净蚀/突破/探索/Mod 切换/离线补算）；
   - 任何单字段篡改（如单独改 `v12Corruption`、改 `endingLocked`、删 `flag_v12_ending_corruption`、改 `endingReached`）；
   - 任何槽位内副本绕过（利用 `backup`、`preRecovery`、`resetBackupArchive`、`interruptedResetTx` 或 `primary` 损坏恢复旧正常档覆盖当前锁定槽位）；
   - 任何应用内当前锁定槽位的重置与导入覆盖。
2. **纯客户端能力边界（诚实声明，绝不夸大）**：
   - **底层存储不可写边界**：若 `localStorage` 因配额彻底耗尽或浏览器无痕策略拒绝写入导致 `terminalPersisted === false`，且用户未执行重试落盘或紧急导出 `WDCS1` 即关闭/强刷浏览器进程，客户端**无法保证**跨浏览器重启的不可逆持久化；
   - **离线多字段全量伪造边界**：本地明文 JSON 或客户端内置密钥加密的 `WDCS1` 不含服务端签名或硬件可信根，无法抵御在应用外部解包后**同时全量伪造全部关联字段与实证结构**的攻击；
   - **外部独立环境导入/回滚边界**：若用户在浏览器外部手动清空全部站点存储，或把坏结局前导出的 `WDCS1` 字符串导入至**另一未锁空槽**或全新浏览器环境，不在原槽位客户端防线控制范围内。

---

## 九、保留确认（D01–D04 与既定冻结规则）

全部既定决策 **100% 原样保留**，不在 R3 重新讨论：
- **`D01`**：坏结局后整张当前存档 V1–V12 全局只读；
- **`D02`**：R29 13 阶被动抗蚀 `R(order) = 0.10 + 0.05 * order`（`0..12`），总上限 `0.85`；
- **`D03`**：`3A4-1` 同步更新 `R1-B-03`（及 `3A3-2-27` Case 1）夹具并新增单 flag 伪造反例，不弱化 `3A3-2-R1`；
- **`D04`**：`OfflineReport` V12 摘要不纳入 `3A4-2`，保留为独立 P3；
- `shatter_origin` 有效证据绝对优先；在线 `100` 触发不可逆坏结局；离线最终值 `60` 且永不触发坏结局；Schema 9、`WDCS1`、六槽位、`REALMS.length === 30`、R29 13 阶结构及 **`3A4-1 → 3A4-2 → 3A4-3`** 实施顺序全部保持不变。

---

## 十、修改文件清单、Git Diff 核验与停步声明

- **唯一新增文件**：[`docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R3.md)
- **零修改保证**：
  - 未修改 `Stage-XII-BATCH3-3A4-DESIGN-01.md`、`Stage-XII-BATCH3-3A4-DESIGN-01-R1.md`、`Stage-XII-BATCH3-3A4-DESIGN-01-R2.md` 或任何历史报告与 CSV；
  - 未修改任何生产源码（`src/**`）、测试源码（`*.test.ts`）、配置/依赖（`package.json` 等）或存档；
  - 未开始 `3A4-1` 源码实施，未合并至 `main`。
- **停步节点**：提交并推送至 `test/xii-batch3-3a4-design-01` 后立即停止，等待 GPT 独立复审。
