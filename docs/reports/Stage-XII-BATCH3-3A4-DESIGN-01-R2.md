# Stage XII-BATCH3-3A4-DESIGN-01-R2｜独立审核问题修订报告

> **文档性质**：设计审核意见二次修订报告（只读设计交付物，**未修改原设计报告、R1 修订报告、生产源码、测试源码、配置、依赖、存档及历史报告，未进入 `3A4-1` 源码实施，未合并到 `main`**）。
> **设计分支**：`test/xii-batch3-3a4-design-01` @ `387ab8c99f9894b19df9468efe703108b5e67e21`
> **固定源码基线**：`test/xii-batch3-3a3-2-r1` @ `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> **前序报告**：[`docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md)、[`docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R1.md)（均保持原文只读零改动）
> **修订日期**：2026-12-07

---

## 一、R1 三项问题逐项修订说明

| 修订编号 | 对应 R1 缺陷 | 修订核心内容 | 修订目标 |
| :--- | :--- | :--- | :--- |
| **`R2-FIX-01`** | R1 第 2.1 节 Priority 4 与第 2.3 节 `legacy_fall_ominous_migrated` 前因验证偏宽，存在迁移产物字段自证与 `v12Corruption=0 + endingLocked=true + flag` 绕过 Priority 5 风险 | 将 Priority 4 严格拆分为 **4A（原始 `fall_ominous` 源证据）** 与 **4B（已迁移 `3A3-2-R1` 三条件同时成立兼容）**；禁止迁移产物 `flag_v12_ending_corruption` 或孤立 `endingLocked` 反证自身合法；`Path 4A` 迁移完成时同步将 `v12Corruption` 至少定锚至 `95`（`Math.max(sanitizedCorruption, 95)`），使 `validateV12BadEndingEvidence` 在重读时以客观侵蚀阈值 `>= 95` 或原始 `fall_ominous` 源验证，彻底杜绝迁移产物自证循环。 | 消除伪造单 flag / 伪造 `legacy_fall_ominous_migrated` / `corruption=0` 绕过 Priority 5 的全部路径。 |
| **`R2-FIX-02`** | R1 第 3.2 节 `applyStateAction` 对操作后 `next` 状态调用 `checkGlobalSaveWriteAccess(next)`，可能拒绝首次在线达到侵蚀 `100` 的终局提交 | 改为严格两阶段模型：**阶段 A（操作执行前）** 检查当前已持久化/前序基线态是否已锁；**阶段 B（操作执行后）** 区分“未触发”与“首次触发在线侵蚀 `100`”。首次触发必须原子生成 `badEndingEvidence`、中止同帧后续所有系统结算、并**强制提交且立即持久化**完整 `corruption_ending` 状态；持久化失败时内存仍锁死为只读态，绝不继续推进；后续 10Hz tick 与操作经阶段 A 统一拒绝。 | 保证首次 `99 → 100` 终局转换必定原子落盘，且提交后立即转入不可逆全局只读。 |
| **`R2-FIX-03`** | R1 第 3.2 节对槽位创建、重置、导入、备份恢复、切换与退出边界描述不够精确 | 经核对 [`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) 与 [`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx) 实装接口，建立**以槽位为单位的隔离与保护规则**：禁止对已锁坏结局槽位执行覆盖（`importEncryptedSaveIntoSlot`）、重置（`performProtectedSlotResetTransaction`）或滚动备份回退（`recoverSaveSlotFromBackup`）；`createNewSaveInSlot` 仅允许在真正空槽位建档；导入或切换其他槽位完全独立隔离，不传播锁也不修改原坏结局槽位；清晰区分应用内禁止覆盖与外部恢复更早备份的能力边界。 | 防止通过应用内槽位操作解除当前槽位坏结局锁，同时保证六槽位相互独立隔离。 |

---

## 二、修订后的 Priority 1–6 完整权威裁决流程（`R2-FIX-01`）

### 2.1 Priority 4 严格二分拆解与禁止清单

在 `resolveV12AuthoritativeEndingState` 中，Priority 4 拆分为互不混淆的 **4A** 与 **4B** 两条互斥分支：

- **分支 4A：原始 `fall_ominous` 历史证据**（需 `enteredAt > 0` 且满足以下原始证据之一）：
  1. `plotFlags.includes('flag_v12_ending_fall_ominous')`
  2. `rawEndingReached === 'fall_ominous'`
  3. `rawEndingHistory.includes('fall_ominous')`
  - **迁移归一化动作**：收敛为 `corruption_ending`，`endingLocked = true`，`copperCoffinLordPrereqUnlocked = false`；**将 `v12Corruption` 至少提升定锚至 `Math.max(sanitizedCorruption, 95)`**；生成 `badEndingEvidence`（`kind: 'legacy_fall_ominous_migrated'`, `corruptionAtTrigger: Math.max(sanitizedCorruption, 95)`）；在 `reconcileV12AuthorityProgress` / 迁移时补写 `flag_v12_ending_corruption` 并剥离 `flag_v12_ending_fall_ominous`。
  - *说明：经核查 [`stage_xii_batch3_3a3_2.test.ts:887-911`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2.test.ts#L887-L911) (`3A3-2-26`) 与 [`stage_xii_batch3_3a3_2_r1.test.ts:680-698`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2_r1.test.ts#L680-L698) (`R1-B-04`)，二者均未断言迁移后 `v12Corruption === 0`，故 `Math.max(sanitizedCorruption, 95)` 100% 兼容已有回归契约且为后续重读提供客观侵蚀前因！*

- **分支 4B：已迁移的旧版 `3A3-2-R1` 坏结局严格三条件兜底**（仅针对原始 `fall_ominous` 记录确实已不再保留的历史存档；需 `enteredAt > 0` 且以下 **三项必须同时成立**）：
  1. `rawWasFinite && sanitizedCorruption >= 95`
  2. `src.endingLocked === true`
  3. `plotFlags.includes('flag_v12_ending_corruption')`
  - **严格禁止（全部拦截落入 Priority 5）**：
    - 禁止仅凭 `endingLocked === true` 认定旧版坏结局；
    - 禁止仅凭 `flag_v12_ending_corruption` 认定旧版坏结局；
    - 禁止将迁移产物 `flag_v12_ending_corruption` 当成原始 `fall_ominous` 前因；
    - 禁止构造 `v12Corruption = 0` + `endingLocked = true` + `flag_v12_ending_corruption` 绕过 Priority 5。

- **既有测试夹具同步补充核查（`D03` 延伸）**：
  - 经检索基线测试，除 `R1-B-03`（`stage_xii_batch3_3a3_2_r1.test.ts:661-679`）外，[`stage_xii_batch3_3a3_2.test.ts:914-926`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2.test.ts#L914-L926)（`3A3-2-27` Case 1）亦使用单 `flag_v12_ending_corruption`（`v12Corruption = 0`）构造矛盾态；`3A4-1` 实施时应按 `D03` 同等原则为其补充真实坏结局前因（`v12Corruption = 100`），不改变原测试意图。

### 2.2 修订后的 Priority 1–6 完整裁决流程图

```mermaid
flowchart TD
    IN["输入上下文: state 或 (src, evidence)"] --> S0["Step 0: sanitizeV12CorruptionValue(v12Corruption)<br/>非有限值 (NaN/±Infinity) 归 0 (rawWasFinite=false); 有限值钳制 [0,100]"]
    S0 --> P1{"Priority 1: hasExternalEvidence 且<br/>flag_v12_ending_shatter_origin + 11 项连续世界实证全通?"}
    P1 -- "是" --> O1["权威结局 = shatter_origin (最高优先)<br/>endingLocked=true, badEndingEvidence=null, copperCoffinLordPrereqUnlocked=true<br/>剥离全部坏结局 flag, 全局只读=false"]
    P1 -- "否" --> P2{"Priority 2: validateV12BadEndingEvidence<br/>严格结构 + 非自证前因校验通过?"}
    P2 -- "是" --> O2["权威结局 = corruption_ending (即使 endingLocked=false / endingReached='none')<br/>强制恢复 endingLocked=true, badEndingEvidence, 补写 flag_v12_ending_corruption<br/>online/legacy_100 类恢复 v12Corruption=100; 全局只读=true"]
    P2 -- "否" --> P3{"Priority 3: enteredAt > 0 且<br/>rawWasFinite 且 sanitizedCorruption >= 100<br/>且 !(!hasExternalEvidence && src.endingReached==='shatter_origin')?"}
    P3 -- "是" --> O3["历史 100 归一化 -> corruption_ending<br/>生成 badEndingEvidence(kind='legacy_corruption_100_normalized', corruptionAtTrigger=100)<br/>endingLocked=true, v12Corruption=100, 全局只读=true"]
    P3 -- "否" --> P4A{"Priority 4A: enteredAt > 0 且存在原始 fall_ominous<br/>(flag_v12_ending_fall_ominous / rawEndingReached==='fall_ominous' / history 含之)?"}
    P4A -- "是" --> O4A["旧版 fall_ominous 迁移 -> corruption_ending<br/>v12Corruption = max(sanitizedCorruption, 95)<br/>生成 badEndingEvidence(kind='legacy_fall_ominous_migrated')<br/>endingLocked=true, 补写 flag_v12_ending_corruption, 全局只读=true"]
    P4A -- "否" --> P4B{"Priority 4B: enteredAt > 0 且三条件同时成立:<br/>rawWasFinite && sanitizedCorruption >= 95<br/>&& endingLocked === true<br/>&& flag_v12_ending_corruption?"}
    P4B -- "是" --> O4B["已迁移旧版 3A3-2-R1 兼容 -> corruption_ending<br/>生成 badEndingEvidence(kind='legacy_fall_ominous_migrated')<br/>endingLocked=true, 全局只读=true"]
    P4B -- "否" --> P5{"Priority 5: 存在孤立单 flag / 伪造锁 / 伪造 evidence?<br/>(如 v12Corruption=0 + endingLocked=true + corruption flag)"}
    P5 -- "是" --> O5["Fail-Closed 拦截!<br/>剥离 flag_v12_ending_corruption 与伪造 badEndingEvidence<br/>若无 seal_darkness 则归 endingReached='none', endingLocked=false, 全局只读=false"]
    P5 -- "否" --> O6["Priority 6: seal_darkness (有外部 flag) 或 none<br/>(无上下文 shatter_origin 按 3A3-2-25 归 none), 全局只读=false"]
```

---

## 三、修订后的 `validateV12BadEndingEvidence` 前因验证矩阵（`R2-FIX-01`）

**核心原则**：任何结构化证据均不得以迁移产物自身字段（`flag_v12_ending_corruption`、`endingReached === 'corruption_ending'`、`endingLocked === true`、`badEndingLockedReason`）单独作为前因自我证明合法；已合法迁移并持久化的 `legacy_fall_ominous_migrated` 证据必须由 **原始 `fall_ominous` 证据** 或 **客观高侵蚀数值前因（`sanitizedCorruption >= 95 && corruptionAtTrigger >= 95`）** 支撑。

| `kind` | 基础结构约束（缺一直接拒认） | 客观前因与关联验证（绝不自证） | 伪造反例拒绝说明 |
| :--- | :--- | :--- | :--- |
| **`online_corruption_100`** | • `enteredAt` 有限且 `> 0`<br>• `corruptionAtTrigger === 100`（有限）<br>• `triggerMapId !== null && isV12Map(triggerMapId)`<br>• `triggeredAt` 有限、`>= enteredAt` 且 `<= maxNow`<br>• `reason` 非空 `<= 240` 字符且命中 `online_corruption_100` 允许前缀与关键词 `'在线侵蚀达到 100'` | • 在线 `100` 触发专属：`isV12Map(triggerMapId)` 与 `corruptionAtTrigger === 100` 自身构成强数值与地理锚点；<br>• 在有外部上下文且有效 `shatter_origin` 11 项实证成立时（Priority 1），本证据让位于真结局并被剥离。 | 伪造 `triggerMapId: null`、非 V12 地图、`<100` / `Infinity`、`triggeredAt < enteredAt` 或任意 `reason` 一律拒认。 |
| **`legacy_corruption_100_normalized`** | • `enteredAt` 有限且 `> 0`<br>• `corruptionAtTrigger === 100`（有限）<br>• `triggerMapId === null \|\| isV12Map(triggerMapId)`<br>• `triggeredAt` 有限、`>= enteredAt` 且 `<= maxNow`<br>• `reason` 严格命中 `legacy_corruption_100_normalized` 允许前缀 | • 历史 `100` 归一化专属：`corruptionAtTrigger === 100` 且当 `hasExternalEvidence` 时，必须满足**非 `shatter_origin`**，且**（历史有限 `v12Corruption === 100` 或曾在坏结局锁下持久化过 `v12Corruption === 100`）**；<br>• 若已合法持久化 `corruptionAtTrigger === 100` 且即使事后 `v12Corruption` 被改回或 `endingLocked` 被改为 `false`，Priority 2 仍可凭完整 `100` 锚点恢复锁定。 | 伪造 `corruptionAtTrigger < 100`、`Infinity`、非法 `triggerMapId` 或任意字符串一律拒认。 |
| **`legacy_fall_ominous_migrated`** | • `enteredAt` 有限且 `> 0`<br>• **`corruptionAtTrigger` 有限且 `>= 95 && <= 100`**（拒绝 `0..94`！）<br>• `triggerMapId === null \|\| isV12Map(triggerMapId)`<br>• `triggeredAt` 有限、`>= enteredAt` 且 `<= maxNow`<br>• `reason` 严格命中 `legacy_fall_ominous_migrated` 允许前缀 | **必须满足以下两者之一（严禁以 `flag_v12_ending_corruption` 或 `endingLocked` 自证）**：<br>1. **原始 `fall_ominous` 源证据仍在**：`plotFlags.includes('flag_v12_ending_fall_ominous')` 或 `rawEndingReached === 'fall_ominous'` 或 `rawEndingHistory.includes('fall_ominous')`；**或**<br>2. **已完成迁移并持久化的客观数值支撑**：当前状态 `rawWasFinite && sanitizedCorruption >= 95`（客观侵蚀数值锚点，独立于迁移产物 flag 与 `endingLocked`！且在无上下文 `clone` 时至少保留 `corruptionAtTrigger >= 95` 与 `sanitizedCorruption >= 95` 一致性）。 | **反例拦截**：<br>• `{ kind: 'legacy_fall_ominous_migrated', corruptionAtTrigger: 0 }` → 因 `<95` 直接拒认；<br>• `{ kind: 'legacy_fall_ominous_migrated', corruptionAtTrigger: 95 }` 搭配 `v12Corruption=0 + endingLocked=true + flag_v12_ending_corruption` → 无原始 `fall_ominous` 且客观 `sanitizedCorruption=0 < 95` → **拒认（不让迁移产物自证）**！ |

---

## 四、首次坏结局原子提交与后续全局只读状态转换图（`R2-FIX-02`）

### 4.1 两阶段提交模型（解决首次 `99 → 100` 被拒绝提交风险）

```mermaid
stateDiagram-v2
    [*] --> StageA_Check: "入口调用 (applyStateAction / tickGame / handleTravelMap / offlineSystem)"
    StageA_Check --> Rejected_PreLocked: "阶段 A (执行前): ensureV12BadEndingAuthorityNormalized(preState) === true<br/>当前已处于全局只读态 -> 拒绝一切游戏进度修改 (仅放行只读查看/导出/切槽)"
    StageA_Check --> ExecuteMutation: "阶段 A 通过: preLocked === false, 允许在 draft(next) 上执行业务操作"

    ExecuteMutation --> CheckTriggered: "业务操作完成 (如 tickGame -> settleV12CorruptionExposure)"
    CheckTriggered --> NormalCommit: "阶段 B1: !isAuthoritativeBadEndingNow(next)<br/>正常提交 next 并按需 persistIfFormal"

    CheckTriggered --> FirstBadEndingAtomic: "阶段 B2: !preLocked 且首次达到在线侵蚀 100!<br/>settleV12CorruptionExposure 原子生成完整锁态并中止同帧后续系统"
    FirstBadEndingAtomic --> ForceUpdateMemory: "applyStateAction / 10Hz 主循环强制提交:<br/>latestStateRef.current = next; setGameState(next)"
    ForceUpdateMemory --> ForcePersist: "立即调用 persistIfFormal(next) 落盘"
    ForcePersist --> LockedPersistOK: "落盘成功 -> 后续任意 tick/操作均在阶段 A 进入全局只读拒绝路径"
    ForcePersist --> LockedPersistFail: "落盘失败 -> 内存态与 React 仍锁定为 next (绝不退回 preState!),<br/>后续 tick 在阶段 A 即被拦截 (0 进度推进), 并提示导出备份"
```

### 4.2 关键节点原子联动细则
1. **`settleV12CorruptionExposure` 原子生成证据与中止活动**：
   - 在线分支达到 `nextVal >= 100`（且非有效 `shatter_origin`）时，在返回前同步完成：
     - 写入 `v12Corruption = 100`、`endingReached = 'corruption_ending'`、`endingLocked = true`、去重追加 `endingHistory`、置 `copperCoffinLordPrereqUnlocked = false`、`altarFinalBattle.active = false`、写入 `badEndingLockedReason`、生成符合第 3 节规范的 `badEndingEvidence`（`kind: 'online_corruption_100'`, `triggerMapId: mapId`, `triggeredAt: settleNow`, `corruptionAtTrigger: 100`）、授予 `flag_v12_ending_corruption`。
     - **同方法内清停运行时**：`state.activity = { type: 'idle' }`、`state.combat.activeMonsterId = null`、`state.combat.bossPhaseState = undefined`、`state.combat.daoRuntime = undefined`、`state.combat.respawnTimer = 0`。
     - 返回 `{ delta, endCorruption: 100, triggeredBadEnding: true }`。
2. **`tickGame` 与 `advanceGame` 同帧中止后续奖励**：
   - `tickGame` 在顶部通过阶段 A（`if (ensureV12BadEndingAuthorityNormalized(state, options?.now)) return events;`）拦截所有已锁帧。
   - 在 V12 在线结算点：`const expRes = settleV12CorruptionExposure(...)`；若 `expRes.triggeredBadEnding === true`，`tickGame` **立即 `return events`**（严禁执行同帧之后的 `tickCombat`、击杀掉落、修炼经验、采集产出、锻造产出、回血回蓝与 `syncLeaderboardPeakCombatPower`）。
   - `advanceGame` 在 `while (remaining > 0.0001)` 子步循环中：一旦 `tickGame` 后检测到 `ensureV12BadEndingAuthorityNormalized(state)`（或 `ev.triggeredBadEnding`），**立即 `break` 终止剩余 sub-steps**，且跳过 `safeSpeed > 1` 的 `bossRespawns` 时间扣减。
3. **`applyStateAction` 与 10Hz 主循环两阶段提交**：
   - `applyStateAction(fn, options)` (`App.tsx:694`) 与独立突变回调（`handleTravelMap`、`handleImportDaoPreset`、`handleSimulateOfflineDemo`）：
     - **阶段 A**：在执行 `fn(next)` 前，先对基线状态执行 `const preLocked = ensureV12BadEndingAuthorityNormalized(next)`；若 `preLocked === true`：
       - 若基线刚从历史 `100` 等偏移态归一化补锁且在正式槽位，先仅将该归一化锁态无进度推进地落盘（保证锁稳固），随后**直接 `return false`** 并弹出全局只读提示，**不执行 `fn(next)`**！
     - **阶段 B**：执行 `fn(next)` 后，检查 `const postLocked = ensureV12BadEndingAuthorityNormalized(next)`；若 `!preLocked && postLocked`（**首次触发坏结局**），**强制**执行 `latestStateRef.current = next`、`setGameState(next)` 并立即触发 `persistIfFormal(next, { syncReactState: false })`（无视原本 `options?.persist` 是否为 `false`）。
   - **10Hz 主循环（`App.tsx:785-814`）**：
     - 同样遵循阶段 A + 阶段 B：若执行 `advanceGame` 前 `preLocked === true`，直接跳过本轮 `setInterval`（不创建新进度）；若执行 `advanceGame` 后检测到首次触锁（`!preLocked && postLocked`），立即提交状态并**当帧触发 `persistIfFormal(next)`** 强制落盘！
4. **持久化失败时的防继续推进保障**：
   - 若首次触发坏结局时 `persistIfFormal(next)` 返回 `{ ok: false }`：
     - `latestStateRef.current` 与 `gameState` **必须保留已转换的 `next` 坏结局全局只读态**（绝不回滚到 `preState`）；
     - 下一帧 10Hz tick 与任意玩家操作在阶段 A 均读取 `latestStateRef.current` 并命中 `preLocked === true`，因此**所有系统立即停止推进**；
     - 仅允许用户查看、导出当前坏结局存档字符串（包含完整的 `corruption_ending` 证据）或切换/新建其他槽位。

---

## 五、六槽位权限与导入边界矩阵（`R2-FIX-03`）

经核查 [`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)（`L2914-3165`）与 [`App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx)（`L990-1090, 1417-1460`），新增槽位级保护辅助 `checkSlotBadEndingProtection(slotId, now)`（读取 `inspectSaveSlot(slotId, now)` 并通过 `resolveV12AuthoritativeEndingState` 判定该槽位是否已锁坏结局）。

| 操作入口 | 目标对象状态 | 允许/拒绝 | 精确行为与隔离边界 |
| :--- | :--- | :---: | :--- |
| **`createNewSaveInSlot(slotId, ...)`** | 目标槽位为**空槽**（即使其他槽位已锁坏结局） | **允许** | 仅在目标槽位完全为空（`MISSING` 且无残留键）时创建全新独立存档（独立 `saveId`）；**绝对不修改原坏结局槽位**。 |
| **`createNewSaveInSlot(slotId, ...)`** | 目标槽位**已被占用**（含坏结局锁定槽位） | **拒绝** | 现有已占用守卫与槽位坏结局保护双重拦截，返回失败且原存档零改动。 |
| **`performProtectedSlotResetTransaction(slotId, { mode })`** | 目标槽位当前处于**坏结局锁态**（`mode = 'normal_reset' \| 'abandon_corrupted'`） | **拒绝** | 先调用 `checkSlotBadEndingProtection(slotId, now)`；若锁定，**直接拒绝重置**（返回 `slot_locked_by_irreversible_corruption_ending`），TitleScreen `handleResetSlot` / `handleOverwriteCorruptedSlot` 同步拒绝。 |
| **`performProtectedSlotResetTransaction(slotId, { mode })`** | 目标槽位为**未锁坏结局**的其他槽位 | **允许** | 正常重置该槽位，完全不影响其他处于坏结局锁态的槽位。 |
| **`recoverSaveSlotFromBackup(slotId, now)`** | 目标槽位当前 `primary` 为 `VALID` 且处于**坏结局锁态** | **拒绝** | **禁止通过应用内滚动备份 `keys.backup` 回退覆盖当前已锁坏结局的主槽位**（防止撤销刚刚触发的坏结局）。 |
| **`importEncryptedSaveIntoSlot(slotId, raw, opts)`** / **`App.tsx:handleImportJson`** | 目标槽位（含当前活跃槽位）处于**坏结局锁态** | **拒绝** | 即使传递 `confirmOverwrite: true`，只要 `checkSlotBadEndingProtection(slotId)` 为 `true`，**严禁通过导入覆盖解除当前坏结局槽位的锁定**。 |
| **`importEncryptedSaveIntoSlot(slotId, raw, opts)`** | 目标槽位为**空槽或未锁槽位**，且原某其他槽位处于坏结局锁态 | **允许** | ① 完全独立写入目标 `slotId`，`saveId` 冲突时自动重分配，**绝对不修改原坏结局槽位**；<br>② 若导入文本 `raw` 自身含有效坏结局证据（或历史 `100` / 合法 `fall_ominous`），目标槽位加载后**保留坏结局全局只读锁**。 |
| **`handleContinueSlot(slotId)`** | 切换到**另一槽位**（无论原槽位或目标槽位是否锁坏结局） | **允许** | 切换只改变当前活跃会话 `activeSlotId` 并从磁盘只读加载目标槽位；**原坏结局槽位存储保持原封不动**；若目标槽位锁坏结局，登录离线返回 `null`（0 收益）。 |
| **`deactivateSlotSession()`** | 从当前坏结局槽位返回标题页 | **允许** | 仅清除前端会话指针并切回 `shellState='title'`，不修改任何槽位磁盘数据，亦不清除坏结局锁。 |
| **外部还原更早备份（能力边界）** | 用户在浏览器外部清空存储或将更早导出的 `WDCS1` 字符串导入到**另一未锁/新槽位** | **能力边界外** | **明确边界**：应用内禁止任何覆盖/重置/滚动备份回滚当前锁定槽位（这属于应用内保障，绝不推诿给“外部边界”）；唯有脱离应用控制或在另一独立空槽导入更早备份才超出客户端单槽位防线能力范围。 |

---

## 六、新增测试矩阵及其与 E01–E20 的对应关系

以下 19 项细粒度测试场景全部纳入 [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts)（其中 `R2-FIX-01` 同步更新 `stage_xii_batch3_3a3_2_r1.test.ts` `R1-B-03` 与 `stage_xii_batch3_3a3_2.test.ts:921`）：

| 新测试编号 | 所属修正 | 实施批次 | 测试场景与关键断言 | 与 E01–E20 对应关系 |
| :--- | :---: | :---: | :--- | :--- |
| **`R2-T-01`** | `R2-FIX-01` | `3A4-1` | 真实 `fall_ominous` 历史记录（3 种原始证据分别测试：`flag_v12_ending_fall_ominous`、`endingReached='fall_ominous'`、`endingHistory` 含之）迁移成功，且 `v12Corruption` 定锚 `>=95` 并可往返重读 | 扩展 **E17** |
| **`R2-T-02`** | `R2-FIX-01` | `3A4-1` | 合法旧版 `3A3-2-R1` 三条件（`v12Corruption >= 95 && endingLocked === true && flag_v12_ending_corruption`）兼容迁移成功 | 扩展 **E17** |
| **`R2-T-03`** | `R2-FIX-01` | `3A4-1` | `v12Corruption = 0 + endingLocked = true + flag_v12_ending_corruption` 组合必须落入 Priority 5，被 Fail-Closed 剥离且重置为未锁（同步 `D03` `R1-B-03` 反例） | 扩展 **E16** |
| **`R2-T-04`** | `R2-FIX-01` | `3A4-1` | 仅有 `endingLocked = true`（无有效证据、无 `100`、无原始 `fall_ominous`）不得通过 | 扩展 **E16** |
| **`R2-T-05`** | `R2-FIX-01` | `3A4-1` | 仅有孤立 `flag_v12_ending_corruption`（`v12Corruption = 0`）不得通过并被剥离 | 扩展 **E16** (`D03`) |
| **`R2-T-06`** | `R2-FIX-01` | `3A4-1` | 伪造 `legacy_fall_ominous_migrated` 结构化证据（含 `corruptionAtTrigger=0`、或 `corruptionAtTrigger=95` 但 `v12Corruption=0` 搭配产物 flag/锁自证、或任意 `reason`/非法 `triggerMapId`）全部拒认 | 扩展 **E16 / E17** |
| **`R2-T-07`** | `R2-FIX-02` | `3A4-1` | `99 → 100`：经过阶段 A→B 两阶段模型，首次终局状态成功提交并立即持久化（`badEndingEvidence` 完整） | 强化 **E01** |
| **`R2-T-08`** | `R2-FIX-02` | `3A4-1` | 首次终局提交后，紧接的下一帧 `tickGame`（10Hz 循环）不再推进 `totalPlaySeconds`、`cultivationXp`、战斗或计时器 | 强化 **E01** |
| **`R2-T-09`** | `R2-FIX-02` | `3A4-1` | 首次终局提交后，V1–V11 全部修改入口（`startCombatActivity`、`attemptRealmBreakthrough`、`allocateAttributePoint`、`explore*`、`acceptQuest`、`equipInventoryItem`、`unlockDaoNode`、`unlockTalent`、`toggleModPack`、`calculateAndApplyOfflineProgress` 等）全部拒绝 | 强化 **E01** (`D01`) |
| **`R2-T-10`** | `R2-FIX-02` | `3A4-1` | 终局转换与战斗击杀/采集/修炼在同一 `tickGame` / `advanceGame` 帧发生时，触发 `100` 当帧立即中止后续战斗结算与子步，严禁继续发放击杀铜钱/经验/掉落 | 强化 **E01 / E03** |
| **`R2-T-11`** | `R2-FIX-02` | `3A4-1` | 模拟首次触发 `100` 时 `persistIfFormal` 写入失败：内存态仍保持 `corruption_ending` 全局只读，后续 `tickGame` 与操作均被阶段 A 拦截，绝不继续推进游戏进度 | 强化 **E01** |
| **`R2-T-12`** | `R2-FIX-02` | `3A4-1` | 已锁定坏结局状态执行任意普通操作（净蚀、使用道具、出售、装备、吃丹、离线补算）均返回拒绝且不修改磁盘/内存存档进度 | 强化 **E01 / E14** (`D01`) |
| **`R2-T-13`** | `R2-FIX-03` | `3A4-1` | 当前坏结局槽位执行 `importEncryptedSaveIntoSlot`（即使 `confirmOverwrite=true`）强制拒绝，原坏结局槽位不受损 | 扩展 **E14** |
| **`R2-T-14`** | `R2-FIX-03` | `3A4-1` | 当前坏结局槽位执行 `performProtectedSlotResetTransaction`（`normal_reset` / `abandon_corrupted`）与 `recoverSaveSlotFromBackup` 强制拒绝解除锁定 | 扩展 **E14** |
| **`R2-T-15`** | `R2-FIX-03` | `3A4-1` | 在空槽位调用 `createNewSaveInSlot` 创建新存档成功，原坏结局槽位存储字节/锁态保持零改动 | 扩展 **E14** (`D01`) |
| **`R2-T-16`** | `R2-FIX-03` | `3A4-1` | `handleContinueSlot` 切换至其他槽位及 `deactivateSlotSession` 退出回标题页，原坏结局槽位数据完全不变 | 扩展 **E14** (`D01`) |
| **`R2-T-17`** | `R2-FIX-03` | `3A4-1` | 导入包含有效坏结局证据（或历史 `100` / 合法 `fall_ominous`）的 `WDCS1` 存档至空槽位，锁定状态与全局只读完整保留 | 扩展 **E14 / E17** |
| **`R2-T-18`** | `R2-FIX-03` | `3A4-1` | 导入其他独立正常存档至另一未锁槽位，不得修改原坏结局槽位（含 `saveId` 冲突重分配验证） | 扩展 **E14** |
| **`R2-T-19`** | `R2-FIX-03` | `3A4-1` | 六槽位（`slot_1..slot_6`）混合正常档、坏结局锁档与真结局档：各槽位读写/重置/迁移/锁定严格隔离 | 扩展 **E14 / E18** |

---

## 七、保留确认（D01–D04 与 R1-FIX-01~03）

| 项目 | 保留确认状态 | 说明 |
| :--- | :---: | :--- |
| **`D01`（V1–V12 全局只读终局态）** | **100% 保留** | 整张当前坏结局存档 V1–V12 全局只读；结合 `R2-FIX-02`（确保首次提交不被拒）与 `R2-FIX-03`（明确当前槽位锁定与他槽隔离）落地。 |
| **`D02`（`0.10 + 0.05 * order`）** | **100% 保留** | R29 13 阶被动抗蚀 `0.10..0.70`，总上限 `0.85`，在 `3A4-3` 原样实施。 |
| **`D03`（`R1-B-03` 同步）** | **100% 保留** | 同步更新 `R1-B-03`（并协同补充 `3A3-2-27` Case 1 夹具）及新增单 flag 伪造反例，严禁弱化 `3A3-2-R1` 原有真结局优先检验。 |
| **`D04`（`OfflineReport` 不入 `3A4-2`）** | **100% 保留** | `OfflineReport` 与 `Modals.tsx` 保持零改动，保留为独立 P3 后续事项。 |
| **`R1-FIX-01`（统一权威判定）** | **保留并由 `R2-FIX-01` 加固** | 维持唯一 `resolveV12AuthoritativeEndingState` + `ensureV12BadEndingAuthorityNormalized` + `checkGlobalSaveWriteAccess` 全链路一致判定，Priority 4 经 `R2-FIX-01` 收紧为 4A/4B。 |
| **`R1-FIX-02`（离线时间窗口幂等）** | **100% 保留** | 显式 `{ windowStartAt, now }`、独立 `<10s` 门槛、三类水位线明确提交、非 V12 不误消费 `v12CorruptionLastSettledAt`、E09 固定相同窗口验证及三类示例全部不变。 |
| **`R1-FIX-03`（结构化证据严格验证）** | **保留并由 `R2-FIX-01` 加固** | 延续全部字段级强校验规则，并进一步封堵 `legacy_fall_ominous_migrated` 以迁移产物自证的路径，同时划清应用内槽位防线与外部还原备份边界。 |
| **其余核心基线不变量** | **100% 保留** | 在线 `100` 触发、离线 `60` 规则、抗蚀 `0.85`、`shatter_origin` 优先、`3A4-1 → 3A4-2 → 3A4-3` 顺序、`WDCS1` / `Schema 9` / 六槽位、`REALMS.length === 30`、R29 13 阶结构及 Node 20+ 构建约束事实全部保持不变。 |

---

## 八、只读合规与停步声明

本阶段已严格核实并保证：
1. **零源码/配置/历史报告改动**：除新增本独立修订报告 [`docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R2.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01-R2.md) 外，未修改原设计报告（`Stage-XII-BATCH3-3A4-DESIGN-01.md`）、R1 修订报告（`Stage-XII-BATCH3-3A4-DESIGN-01-R1.md`）、任何生产源码、任何测试文件、配置依赖、存档数据或历史审计报告及 CSV。
2. **未进入实施**：未开始 `3A4-1` 源码实施，未合并至 `main`。
3. **当前状态**：已完成编写并停止，等待独立审核；如需推送至 `test/xii-batch3-3a4-design-01` 供 GPT 复审请下达指令。
