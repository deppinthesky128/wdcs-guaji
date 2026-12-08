# Stage XII-BATCH3-3A4-DESIGN-01-R1｜设计审核意见修订报告

> **文档性质**：设计审核意见修订报告（只读设计交付物，**不修改原设计报告 `Stage-XII-BATCH3-3A4-DESIGN-01.md`、源码、测试、配置、存档及历史报告，不进入 `3A4-1` 源码实施**）。
> **设计分支**：`test/xii-batch3-3a4-design-01` @ `fad61afd95c687db9cc00232ac1fceb64d8291fb`
> **源码基线**：`test/xii-batch3-3a3-2-r1` @ `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e`
> **前序设计报告**：[`docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-DESIGN-01.md)（保持原文只读不改）
> **修订日期**：2026-12-07

---

## 一、四项正式批准决策（D01–D04）

| 决策编号 | 决策主题 | 正式定稿内容 | 对实施批次的影响约束 |
| :--- | :--- | :--- | :--- |
| **`D01`** | **坏结局后的全局只读终局态** | 正式采用**整张存档全局只读终局态**。`corruption_ending` 成立后，**V1–V12 全部停止游戏进度推进**：禁止战斗、修炼、探索、采集、锻造、研究、突破、任务结算、角色/道树/神通/装备/商店/Mod 变更及在线/离线奖励结算；仅允许只读查看（角色、背包、地图、历史结局、统计/图鉴）、导出当前存档、切换六槽位或新建/导入其他存档；禁止普通操作撤销当前存档坏结局锁。<br>**能力边界声明**：本阶段仅保证正常保存、读取、迁移与游戏内所有操作不能撤销已持久化的坏结局，**不声称**能够阻止用户从外部恢复更早的有效存档备份。 | 纳入 `3A4-1`：新增全局统一门禁，覆盖 `App.tsx` 突变总入口及全系统纯函数入口，不得只锁 `Volume12View` 或 V12 按钮。 |
| **`D02`** | **R29 13 阶被动抗蚀定稿** | 正式批准按 `order = 0..12` 均匀递增 **`+0.05`**：<br>$$R_{\text{passive}}(\text{order}) = 0.10 + 0.05 \times \text{order}$$<br>仙帝正式锚点三个内部子阶段（`entry` / `refined` / `peak`）共用 `0.10`；半步祭道一重至九重依次 `0.15` 至 `0.55`；祭道初成 `0.60`、稳固 `0.65`、深耕 `0.70`。与主动抗蚀叠加后最终总上限 `0.85` 不变。 | 纳入 `3A4-3`：直接写入 `VOLUME12_R29_CANONICAL_STAGES`，E04–E07 全部按此精确值断言。 |
| **`D03`** | **`R1-B-03` 测试夹具同步** | 批准在 `3A4-1` 同步修改 [`src/game/stage_xii_batch3_3a3_2_r1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_2_r1.test.ts)：将原 `R1-B-03` 夹具改为真实坏结局前因（如满足 `v12Corruption = 100` 或有效 `badEndingEvidence`），并**新增单 `plotFlag` 伪造反例**（仅单 `flag_v12_ending_corruption`、侵蚀值 `0`、无结构化锁证时必须 Fail-Closed 剥离且不锁坏结局）。严禁删除原测试意图或弱化 `3A3-2-R1` 原有结局验证。 | 纳入 `3A4-1`：同步更新 `R1-B-03` 并补充反伪造用例。 |
| **`D04`** | **`OfflineReport` V12 摘要** | **不纳入 `3A4-2`**。保留为独立 P3 后续事项，严禁在 `3A4-2` 扩大修改范围触碰 `OfflineReport` 或 `Modals.tsx`。 | 从 `3A4-2` 范围彻底剔除；保持 `OfflineReport` 与 `Modals.tsx` 零改动。 |

> **保留冻结规则确认**：在线 `100` 立即触发不可逆坏结局、离线最终值 `60` 规则（`<60` 封顶 `60`，`>=60` 保持原值，离线永不触发坏结局）、抗蚀上限 `0.85`、被动+主动叠加、`3A3-2-R1` 真结局优先规则、`3A4-1 → 3A4-2 → 3A4-3` 顺序、`WDCS1` / `Schema 9` / 六槽位兼容、`REALMS.length === 30` 与 R29 内部 13 阶结构全部保持不变。

---

## 二、三项核心设计修正（R1-FIX-01 ~ R1-FIX-03）

### 2.1 `R1-FIX-01`｜统一坏结局权威判定与归一化入口

#### 1. 原设计缺陷定位
原 `Stage-XII-BATCH3-3A4-DESIGN-01.md` 中的 `isV12CorruptionBadEndingLocked(state)` 仅检查 `endingReached === 'corruption_ending' && endingLocked === true`，存在三大漏洞：
1. 若 `badEndingEvidence` 有效，但内存/存档中 `endingLocked` 被人为改成 `false` 或 `endingReached` 被清空为 `'none'`，原判定会返回 `false` 而放行操作；
2. 历史 `v12Corruption >= 100` 且缺少坏结局标记的旧档若未经过 `parseSaveJson`（例如直接构造内存态或通过非读档入口调用系统函数），会在未归一化前直接放行净蚀或推进；
3. 判定语义分散在 `convergeV12EndingsFromContext` 与各业务入口之间，缺乏唯一的权威裁剪与前置归一化入口。

#### 2. 修正后设计：唯一权威裁决器 + 统一前置归一化入口
将坏结局判定彻底收敛为以下两层共享核心（位于 [`src/game/systems/volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)）：

1. **权威裁决纯函数 `resolveV12AuthoritativeEndingState(context)`**：
   - 输入可来自完整 `GameState`（`hasExternalEvidence = true`）或无上下文 `Volume12State`（`hasExternalEvidence = false`）。
   - **唯一优先级链**：

```mermaid
flowchart TD
    S["输入 state / (src, evidence)"] --> C0["Step 0: sanitizeV12CorruptionValue(v12Corruption)<br/>NaN / ±Infinity 归 0 (rawWasFinite=false); 有限值钳制 [0,100]"]
    C0 --> P1{"Priority 1: hasExternalEvidence 且<br/>shatter_origin 11 项世界实证 + flag 全通?"}
    P1 -- "是" --> R1["权威结局 = shatter_origin (最高优先)<br/>endingLocked=true, badEndingEvidence=null<br/>剥离坏结局 flag, 全局只读=false"]
    P1 -- "否" --> P2{"Priority 2: validateV12BadEndingEvidence<br/>结构化 badEndingEvidence 校验通过?"}
    P2 -- "是" --> R2["权威结局 = corruption_ending (即使 endingLocked=false / endingReached='none')<br/>强制恢复 endingLocked=true, v12Corruption=100(若online/100类)<br/>全局只读=true"]
    P2 -- "否" --> P3{"Priority 3: enteredAt > 0 且<br/>rawWasFinite 且 sanitizedCorruption >= 100<br/>且 !(!hasExternalEvidence && src.endingReached==='shatter_origin')?"}
    P3 -- "是" --> R3["历史 100 归一化为 corruption_ending<br/>生成 kind='legacy_corruption_100_normalized'<br/>endingLocked=true, 全局只读=true"]
    P3 -- "否" --> P4{"Priority 4: enteredAt > 0 且合法历史<br/>fall_ominous (flag/endingReached/history)<br/>或 3A3-2-R1 既有带锁坏结局?"}
    P4 -- "是" --> R4["迁移/收敛为 corruption_ending<br/>生成/保留对应 badEndingEvidence<br/>endingLocked=true, 全局只读=true"]
    P4 -- "否" --> P5{"Priority 5: 存在孤立单 flag<br/>flag_v12_ending_corruption?"}
    P5 -- "是" --> R5["Fail-Closed 拦截单 flag 伪造!<br/>剥离 flag_v12_ending_corruption<br/>不锁定坏结局, 全局只读=false"]
    P5 -- "否" --> P6["Priority 6: seal_darkness (有外部 flag)<br/>或 none (无上下文 shatter_origin 按 3A3-2-25 归 none)"]
```

2. **统一前置归一化入口 `ensureV12BadEndingAuthorityNormalized(state: GameState, now?: number): boolean`**：
   - 在**任何可修改 `GameState` 的入口执行前**最先运行：
     - 若 `state.volume12` 不存在，直接返回 `false`（普通未开 Mod/未进 V12 存档 `O(1)` 放行）。
     - 若 `v12Corruption` 非有限或越界，立即清洗（`NaN`/`±Infinity` → `0`）。
     - 调用 `resolveV12AuthoritativeEndingState`：
       - 若权威结果为 `corruption_ending`：立即原位修复/补齐 `endingReached = 'corruption_ending'`、`endingLocked = true`、`badEndingEvidence`、`badEndingLockedReason`、`copperCoffinLordPrereqUnlocked = false`、`altarFinalBattle.active = false`、补写 `flag_v12_ending_corruption`、移除 `flag_v12_ending_fall_ominous`/`flag_v12_ending_shatter_origin`，并立即清停活动（`state.activity = { type: 'idle' }`、清空 `state.combat` 运行态）。返回 **`true`（全局只读已生效）**。
       - 若存在单 `flag_v12_ending_corruption` 伪造：立即剥离该 `plotFlag`，返回 `false`。
       - 若为有效 `shatter_origin` 或其他正常态：返回 `false`。
   - **全模块判定语义一致性**：`cloneVolume12State`、`reconcileV12AuthorityProgress`、`saveSystem.ts:parseSaveJson`、`modSaveMigration.ts`、`characterAppearanceSystem.ts`、`combatSystem.ts`、`purify*`、`offlineSystem.ts` 与 `engine.ts` **全部调用同一套 `resolveV12AuthoritativeEndingState` / `ensureV12BadEndingAuthorityNormalized`**，消除语义分叉。

---

### 2.2 `R1-FIX-02`｜离线时间窗口真正幂等

#### 1. 修正原则（彻底剥离“窗口幂等”与“`<10s` 最小离线门槛”）
- **窗口幂等机制（唯一负责防重放/防双算）**：生产入口显式传入稳定 `{ windowStartAt, now }`；对任意已覆盖区间，无论两次调用间隔 `1ms` 还是 `10小时`，通过水位线裁剪均不得重复消费。
- **`<10s` 门槛（仅负责过滤短促重登）**：仅针对“裁剪重复窗口后的**新增有效离线时长** `unconsumedSec`”做 `< 10s` 过滤；绝不用 `< 10s` 代替幂等判定。

#### 2. 修正后生产时间戳与参数契约
在 `calculateAndApplyOfflineProgress(state, elapsedSecondsRaw, rng, options?)` 增加稳定窗口参数：
```ts
export interface OfflineProgressOptions {
  /** 本次结算权威终点时间戳 (ms)，默认 Date.now() */
  now?: number;
  /** 本次离线窗口起点时间戳 (ms)，生产必传 (lastSavedAt / hiddenAt)；缺省时由 now - elapsedSecondsRaw * 1000 推导 */
  windowStartAt?: number;
}
```

#### 3. 三类时间戳的精确提交与归属关系
1. **`state.lastSavedAt`（磁盘持久化快照时间）**：仅在 `persistIfFormal` 成功写入 `localStorage` 后更新为 `saveNow`。若持久化失败，磁盘维持旧快照，下次重登重新消费完整区间。
2. **`state.offlineMeta.lastSettledAt`（全局离线结算水位线）**：每次全局离线结算成功（`unconsumedSec >= 10`）后原子推进至 `Math.max(prevGlobalWatermark, windowEnd)`（注意：即使因 `MAX_OFFLINE_SECONDS = 86400` 截断收益，全局水位线仍必须推进至 `windowEnd`，防止 30 天离线反复每天重放）。若被幂等拒绝或 `< 10s` 忽略，**不修改**该水位线。
3. **`state.volume12.v12CorruptionLastSettledAt`（V12 侵蚀专属水位线）**：
   - **仅当本次离线实际处于 V12 暴露场景时才消费并推进**（即 `isModEnabled(state, 'perfect_zhetian') && Boolean(v12?.enteredAt) && isV12Map(v12ExposureMapId)`）。
   - **非 V12 地图绝对不误消费**：若玩家离线时在 `novice_village` 或 `xi_m01` 等非 V12 地图，`calculateAndApplyOfflineProgress` 正常结算全局离线收益并推进 `offlineMeta.lastSettledAt = windowEnd`，但**绝不调用 `settleV12CorruptionExposure`、绝不修改 `v12CorruptionLastSettledAt`**！
   - 若离线期间发生 V12 战斗战败撤退（例如在 `xii_m24` 交战 `actualExposureSec = 120s` 后撤回 `novice_village` 或 `xii_m22`）：仅以原始 V12 地图 `xii_m24` 与实际暴露时长 `actualExposureSec`（且扣除与 `v12CorruptionLastSettledAt` 的重叠部分）结算一次 V12 侵蚀，并推进 `v12CorruptionLastSettledAt` 至 `v12ExposureEndAt = Math.min(windowEnd, v12EffStart + actualExposureSec * 1000)`（若未撤退而全程停留 V12 地图，则推进至 `windowEnd`）。
   - 若因切图（非 V12 → V12）后进入在线 `tickGame`：在 `App.tsx:handleTravelMap` 切入任意 V12 地图时（且 `v12CorruptionLastSettledAt` 早于当前时刻或为 `null`），`travel` 不补算非 V12 时段的历史侵蚀，仅自切入时刻起按实际 `dt` 推进在线侵蚀，彻底消除“非 V12 离线后刚踏入 V12 误补算之前时间”的隐患。

#### 4. 离线幂等三个标准示例

| 示例 | 初始状态与调用序列 | 水位线变化与数学过程 | 最终结果断言 |
| :--- | :--- | :--- | :--- |
| **示例 1：完全相同窗口重复调用（E09）** | 初始：`xii_m01`, `v12Corruption=0`, `offlineMeta.lastSettledAt=0`, `v12LastSettledAt=null`<br>• **调用 A**（`T=1_600_000`）：`windowStartAt=1_000_000, now=1_600_000`（`600s`）<br>• **调用 B**（**30 分钟后**以固定相同参数调用）：`windowStartAt=1_000_000, now=1_600_000` | • 调用 A：`effStart = max(1_000_000, 0) = 1_000_000`，消费 `600s`。提交 `offlineMeta.lastSettledAt = 1_600_000`、`v12LastSettledAt = 1_600_000`。<br>• 调用 B：`effStart = max(1_000_000, 1_600_000) = 1_600_000 >= 1_600_000`，`unconsumedMs = 0`。 | • 调用 A 正常结算 `0 → 7.2`（`R_passive=0.10`）。<br>• 调用 B **无论间隔多久均返回 `null`**，`v12Corruption` 保持 `7.2`（零双算）。 |
| **示例 2：部分重叠窗口** | 接示例 1 调用 A 后：`offlineMeta.lastSettledAt = 1_600_000`, `v12LastSettledAt = 1_600_000`, `v12Corruption = 7.2`<br>• **调用 C**：`windowStartAt = 1_300_000, now = 1_900_000`（跨度 `600s`，前 `300s` 与前次重叠） | • `effStart = max(1_300_000, 1_600_000) = 1_600_000`<br>• `unconsumedSec = (1_900_000 - 1_600_000)/1000 = 300s >= 10s`<br>• `v12EffStart = max(1_600_000, 1_600_000) = 1_600_000`，仅结算未消费的 `300s`。<br>• 水位线推进至 `1_900_000`。 | • 本次仅增加 `300s` 收益与 `3.6` 侵蚀，`v12Corruption = 7.2 + 3.6 = 10.8`（非 `14.4`）。<br>• 若某次部分重叠后未消费仅 `6s`（`<10s`），被门槛忽略并返回 `null`。 |
| **示例 3：连续但不重叠窗口** | 接示例 2 后：`offlineMeta.lastSettledAt = 1_900_000`, `v12LastSettledAt = 1_900_000`, `v12Corruption = 10.8`<br>• **调用 D**：`windowStartAt = 1_900_000, now = 2_500_000`（紧接下一个 `600s`） | • `effStart = max(1_900_000, 1_900_000) = 1_900_000`<br>• `unconsumedSec = 600s >= 10s`<br>• 全额结算 `600s`，水位线推进至 `2_500_000`。 | • 正常结算完整 `600s`，`v12Corruption = 10.8 + 7.2 = 18.0`。 |

---

### 2.3 `R1-FIX-03`｜`Volume12BadEndingEvidence` 严格运行时验证

不得仅凭任意字符串、任意正时间戳与一个数值字段判定证据合法。定义如下强约束结构与校验器：

#### 1. 结构与枚举常量定义
```ts
export const V12_BAD_ENDING_EVIDENCE_KINDS = [
  'online_corruption_100',
  'legacy_fall_ominous_migrated',
  'legacy_corruption_100_normalized',
] as const;

export const V12_BAD_ENDING_REASON_PREFIXES: Record<Volume12BadEndingEvidenceKind, readonly string[]> = {
  online_corruption_100: ['在第十二卷【', 'ONLINE_CORRUPTION_100:'],
  legacy_fall_ominous_migrated: [
    '在第七篇黑暗祭坛承受高浓度原初侵蚀同化',
    '由旧版 fall_ominous 坏结局存档迁移为不可逆侵蚀坏结局',
  ],
  legacy_corruption_100_normalized: [
    '历史存档第十二卷侵蚀值已达到 100（缺少坏结局标记），已自动归一化锁定为不可逆侵蚀坏结局',
  ],
} as const;
```

#### 2. `validateV12BadEndingEvidence` 逐字段与前因校验矩阵

| 校验字段 | 强制类型与范围约束 | 按 `kind` 细分的前因与关联约束 | 不通过处理 |
| :--- | :--- | :--- | :--- |
| **`kind`** | 必须是 `V12_BAD_ENDING_EVIDENCE_KINDS` 之一 | — | 整体判为非法证据并丢弃 |
| **`corruptionAtTrigger`** | `typeof === 'number' && Number.isFinite(v)` | • `online_corruption_100` / `legacy_corruption_100_normalized`：必须 **`v === 100`**（严格有限且不接受 `<100` 或 `>100` 未钳制数）<br>• `legacy_fall_ominous_migrated`：必须 **`v >= 0 && v <= 100`**（允许兼容极早期记录中保留原值 `0..100` 的 `fall_ominous` 旧档） | 非法则丢弃 |
| **`triggeredAt`** | `typeof === 'number' && Number.isFinite(t) && t > 0` | • 必须 **`t >= enteredAt`**（要求 `enteredAt` 有限且 `> 0`；若为旧档补迁允许 `triggeredAt = Math.max(enteredAt, now)`）<br>• 上界：`t <= Math.max(now, Date.now()) + 86_400_000`（防止远超合法时钟的畸形值，同时兼容单元测试自定义虚拟时间如 `1000..60000`） | 非法则丢弃 |
| **`triggerMapId`** | 允许 `string \| null`（仅限特定 `kind` 可空） | • `online_corruption_100`：**不可为 `null`**，必须满足 `isV12Map(triggerMapId)`（28 张合法 V12 地图 ID 之一）<br>• `legacy_fall_ominous_migrated` / `legacy_corruption_100_normalized`：允许 `null`；若非 `null` 则必须满足 `isV12Map(triggerMapId)` | 非法地图字符串或在线类为 `null` 则丢弃 |
| **`reason`** | `typeof === 'string'`，去空白非空，长度 `<= 240` | • 必须命中 `V12_BAD_ENDING_REASON_PREFIXES[kind]` 允许前缀之一（对于 `online_corruption_100` 且以 `'在第十二卷【'` 开头时，必须包含 `'在线侵蚀达到 100'`）；拒绝 `'test'` / `'forged'` 等任意字符串 | 任意不合规范字符串直接丢弃 |
| **前因上下文一致** | 通用前因：`enteredAt !== null && Number.isFinite(enteredAt) && enteredAt > 0` | • `online_corruption_100`：仅可由在线 100 锁定写入；在有完整外部上下文时不得与 `shatterOriginVerified` 共存<br>• `legacy_fall_ominous_migrated`：需存在过旧版 `fall_ominous` 迁移前因（`flag_v12_ending_fall_ominous` / `rawEndingReached === 'fall_ominous'` / `rawEndingHistory.includes('fall_ominous')` / 迁移产物标志 `flag_v12_ending_corruption` 或 `endingLocked`）<br>• `legacy_corruption_100_normalized`：须历史有限侵蚀达到 `100`（`rawWasFinite && sanitizedCorruption >= 100`）或已随存档合法落盘处于 `endingLocked === true && rawEndingReached === 'corruption_ending'` | 缺少对应前因则拒认该证据 |

#### 3. 能力边界诚实声明
- **保障范围**：本设计在应用运行时、`saveSystem`（JSON / `WDCS1` / 六槽位）、`modSaveMigration` 与 `cloneVolume12State` 层保证：任何游戏内常规操作、正常保存、读档、Mod 切换或删改单一 `plotFlag`/数值字段均不能撤销已持久化的坏结局，也不能凭伪造残缺结构骗取坏结局锁。
- **能力边界**：客户端本地存储不存在密码学防回滚或硬件可信根；若用户从外部备份工具还原更早时间点导出的有效存档，或离线解包后全量篡改整份存档中的所有关联实证字段，客户端无法从密码学上阻止外部旧备份回滚。

---

## 三、全局只读终局态调用链（`D01` 完整覆盖）

已核查固定基线 `src/App.tsx`、`src/game/systems/engine.ts`、`src/game/systems/offlineSystem.ts` 与全量 `src/game/systems/*.ts`，确认整张存档全局只读终局态的门禁设计覆盖如下（**绝不局限于 `Volume12View`**）：

### 3.1 权威总闸门函数
在 [`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) 导出（或在独立只读门禁模块 / `volume12System.ts` 集中导出）：
```ts
export function checkGlobalSaveWriteAccess(
  state: GameState,
  operationLabel?: string,
  now?: number
): { allowed: boolean; lockedByBadEnding: boolean; reason?: string }
```
内部先调用 `ensureV12BadEndingAuthorityNormalized(state, now)`；若返回 `true`，则 `allowed = false, lockedByBadEnding = true`，返回统一全局只读提示。

### 3.2 生产入口全量门禁表（V1–V12 全覆盖）

| 入口层 | 覆盖生产文件与函数 | 坏结局成立时行为 |
| :--- | :--- | :--- |
| **1. 在线主循环** | `engine.ts`: `advanceGame` → `tickGame` | `tickGame` 最顶部调用 `ensureV12BadEndingAuthorityNormalized(state, options?.now)`；一旦为 `true`，**立即 return `events`**，不递增 `totalPlaySeconds`、`tickExplorationTimers`、`tickCombat`、修炼、采集、锻造、回血回蓝与排行榜战力同步。 |
| **2. 离线结算** | `offlineSystem.ts`: `calculateAndApplyOfflineProgress` | 顶部（`<10s` 判断之前或窗口判定后、任何属性修改前）调用 `ensureV12BadEndingAuthorityNormalized(state, settlementNow)`；一旦为 `true`，**直接返回 `null`**，不结算任何 V1–V12 击杀/经验/修为/道具/技能/探索/侵蚀。 |
| **3. 战斗与活动起手** | `combatSystem.ts`: `checkBossAvailability`、`startCombatActivity`、`tickCombat`、`handleMonsterDefeated`<br>`engine.ts`: `startGatheringActivity`、`startCraftingActivity`、`startCultivatingActivity`、`startImmortalBranchTraining` | 全图（V1–V12）入口先验 `checkGlobalSaveWriteAccess(state)`，一律拒绝开战/采集/锻造/修炼；战斗运行期立即清 `idle` 终止。 |
| **4. 跨卷与养成系统** | • `statsSystem.ts` / 突破系统：`attemptRealmBreakthrough`、`allocateAttributePoint`<br>• `explorationSystem.ts`：探索节点、秘境、解谜、可重复探险<br>• `questSystem.ts`：接取/提交主支线任务<br>• `historicalClueSystem.ts`：`acceptHistoricalClue`、`investigateAcceptedClueOnMap`<br>• `characterAppearanceSystem.ts`：NPC 互动、投影、传承、游历任务、`toggleModPack`<br>• `inventorySystem.ts` / 商店：穿戴、卸下、使用丹药/消耗品、出售、分解、一键配装、购买<br>• `talentsSystem.ts`、`daoTreeSystem.ts`、`titlesSystem.ts`、`cdkAndDiagnosticsSystem.ts`、宠物培养、V9–V11 各卷系统 | 统一在核心业务修改前调用 `checkGlobalSaveWriteAccess(state)`，禁止任何系统间接修改存档游戏进度（含 `toggleModPack` 禁止通过关/开 Mod 绕过或改写坏结局存档的进度，仅允许切槽位/导出）。 |
| **5. 第十二卷专属入口** | `volume12System.ts`: `purifyV12CorruptionSafely`、`useV12PurificationPill`、`settleV12CorruptionExposure`、`resolveVolume12Ending`、`triggerAltarFinalBattle`、`attackAltarSourceNode`、`retreatAltarFinalBattle`、`attemptV12R29InternalBreakthrough`、`advanceV12AuthorityLevel`、`performV12ResearchAction`、`advanceV12ResearchTrack`、`enterVolume12`、`canTravelVolume12Map`、`checkV12OperationAuthority`、`recordV12CombatVictory`、`settleV12ExplorationRewards`、`settleV12QuestRewards` | 全部入口前置调用 `ensureV12BadEndingAuthorityNormalized(state)`；净蚀、突破、研究、祭坛、旅行与奖励一律返回 `{ ok: false }`。 |
| **6. App UI 统一总门禁** | `src/App.tsx`: `applyStateAction` (`L694`, 覆盖 `mutateGame` 及 30+ 个 `handle*` 回调)、`handleTravelMap`、`handleImportDaoPreset`、`handleSimulateOfflineDemo`、`Volume12View` 回调、10Hz 主循环及 `visibilitychange` | `applyStateAction` 默认强制检查 `checkGlobalSaveWriteAccess(next)`；被锁时仅 toast 提示全局只读并拒绝修改 `latestStateRef` 与写入存档。 |
| **7. 显式放行的只读与槽位操作** | • UI 只读浏览：切页签（首页/角色/背包/世界地图/V12 面板/历史结局/图鉴/统计查看）<br>• 导出存档：`exportEncryptedSave` / `serializeGameStateToJson`<br>• 槽位与重开：`deactivateSlotSession`（返回标题页）、`handleContinueSlot`（切其他槽位）、`createNewSaveInSlot`、`performProtectedSlotResetTransaction`、`importEncryptedSaveIntoSlot`（新建或覆盖槽位） | **完全允许**，不受当前坏结局存档只读锁阻塞（注意：当前槽位自动保存定时器在只读状态下不再推进 `lastSavedAt` 以外的游戏进度；导出始终导出完整坏结局存档，导入回原槽或新槽仍保持全局只读锁）。 |

---

## 四、更新后的实施批次任务书（`3A4-1` → `3A4-2` → `3A4-3`）

### 4.1 Batch `3A4-1`：终局触发、坏结局证据与全局只读门禁
- **解决范围**：`3A4-AUD-P1-01`、`3A4-AUD-P1-04`、`3A4-AUD-P1-05`、`3A4-AUD-P2-02`、决策 **`D01`**、决策 **`D03`**、修正 **`R1-FIX-01`**、修正 **`R1-FIX-03`**。
- **修改文件预估范围**：
  - `src/game/types.ts`（新增 `Volume12BadEndingEvidenceKind`、`Volume12BadEndingEvidence`、`Volume12State.badEndingEvidence`）
  - `src/game/systems/volume12System.ts`（`V12_CORRUPTION_BAD_ENDING_THRESHOLD = 100`、`V12_BAD_ENDING_REASON_PREFIXES`、`sanitizeV12CorruptionValue` 有限性前置防线、`validateV12BadEndingEvidence`、`resolveV12AuthoritativeEndingState`、`ensureV12BadEndingAuthorityNormalized`、`checkGlobalSaveWriteAccess`、`lockV12CorruptionBadEnding`、全图统一 `resolveVolume12Ending`、更新 `cloneVolume12State` / `convergeV12EndingsFromContext` / `reconcileV12AuthorityProgress` 与全部 V12 入口）
  - `src/game/systems/engine.ts`（`tickGame` 及 `startGatheringActivity` / `startCraftingActivity` / `startCultivatingActivity` / `startImmortalBranchTraining` 接入全局只读门禁与在线 100 立即中止）
  - `src/game/systems/combatSystem.ts`（`checkBossAvailability` / `startCombatActivity` / `tickCombat` / `handleMonsterDefeated` 接入全局只读门禁）
  - `src/game/systems/offlineSystem.ts`（入口接入 `ensureV12BadEndingAuthorityNormalized`，已锁坏结局返回 `null`）
  - V1–V11 通用状态修改入口（`statsSystem.ts`、`explorationSystem.ts`、`questSystem.ts`、`historicalClueSystem.ts`、`characterAppearanceSystem.ts`、`inventorySystem.ts`、`talentsSystem.ts`、`daoTreeSystem.ts`、`titlesSystem.ts`、`aboveHeavensSystem.ts` 等按第 3.2 节接入 `checkGlobalSaveWriteAccess`）
  - `src/App.tsx`（`applyStateAction` / `handleTravelMap` / `handleImportDaoPreset` / `handleSimulateOfflineDemo` 接入 `checkGlobalSaveWriteAccess`，保留只读查看、导出、切槽/新建）
  - `src/game/stage_xii_batch3_3a4.test.ts`（新建：覆盖 E01–E03、E14–E18、`R1-FIX-01`、`R1-FIX-03` 严格字段校验、`D01` V1–V12 全局只读验证）
  - 既有测试同步：`src/game/stage_xii_batch3_3a3_2_r1.test.ts`（按 **`D03`** 同步 `R1-B-03` 为真实坏结局前因并新增单 `plotFlag` 伪造反例）、`src/game/stage_xii_map_01.test.ts:488`（`96 → 100`）、`src/game/stage_xii_batch3_3a3_2.test.ts:680`（`3A3-2-18` `97 → 100`）
- **核心验收条件**：
  1. 在线任意 V12 地图（非 Ch7 与 Ch7）达 `100` 当帧触发不可逆 `corruption_ending`，V1–V12 全部推进入口与 `purify*` 均被 `checkGlobalSaveWriteAccess` 阻断；导出、查看、切槽/新建正常可用。
  2. 篡改 `endingLocked=false`、`endingReached='none'` 或删除 `flag_v12_ending_corruption` 时，只要存在合法 `badEndingEvidence` 或历史有限 `v12Corruption=100`，任意入口均可立即自愈补锁；任意字符串/畸形时间戳/在线类 `triggerMapId=null`/伪造单 `plotFlag` 全部 Fail-Closed。
  3. `3A3-2-R1` 全部真结局优先与 `3A3-2-25` 无上下文清伪造 `shatter_origin` 契约 100% 通过。
- **前后依赖**：本批次先于 `3A4-2`、`3A4-3` 实施；已内置 `Number.isFinite` 清洗防止 `Infinity` 旧档在读档归一化时被误判为 `100`。

### 4.2 Batch `3A4-2`：离线结算时间窗口幂等与防双算
- **解决范围**：`3A4-AUD-P1-03`、决策 **`D04`**（**严格不改 `OfflineReport` 与 `Modals.tsx`**）、修正 **`R1-FIX-02`**。
- **修改文件预估范围**：
  - `src/game/types.ts`（新增 `Volume12State.v12CorruptionLastSettledSource?: 'online' | 'offline' | null`；**不修改 `OfflineReport`**）
  - `src/game/systems/volume12System.ts`（`enterVolume12` 取消预写 `v12CorruptionLastSettledAt`；`settleV12CorruptionExposure` 支持 `{ isOffline, now }` 单调水位线推进）
  - `src/game/systems/offlineSystem.ts`（`calculateAndApplyOfflineProgress` 增加 `{ now, windowStartAt }` 参数，严格分离“窗口幂等裁剪”与“`<10s` 最小离线门槛”，仅在 V12 地图暴露时调用 V12 结算并推进 `v12CorruptionLastSettledAt`，修复战败撤退前原战区/采集 `action.reqMapId` 侵蚀结算，保留 `60` 封顶、`>=60` 保持原值及永不触发坏结局）
  - `src/game/systems/saveSystem.ts`（`inspectAndLoadSaveWithKeys` / `recoverSaveFromBackupWithKeys` 返回或对齐稳定 `loadNow` 与 `lastSavedAt` 作为 `windowStartAt`）
  - `src/game/systems/engine.ts`（`advanceGame` / `tickGame` 支持可选 `{ now }` 真实时钟对齐，保证离线紧接首帧不双算，且不破坏同步测试循环）
  - `src/App.tsx`（登录离线结算与 `visibilitychange` 传入 `{ now, windowStartAt }`；`10Hz setInterval` 在 `document.hidden` 时跳过；`lastTimeRef` 在离线结算后同步重置；确保切入 V12 地图不追溯非 V12 离线时段）
  - `src/game/stage_xii_batch3_3a4.test.ts`（补充 E08–E13、E20 与 `R1-FIX-02` 三种窗口示例、非 V12 离线不推进 V12 水位线、战败撤退原图结算用例）
- **核心验收条件**：
  1. 固定相同 `{ windowStartAt, now }` 连续或隔 30 分钟重复调用 `calculateAndApplyOfflineProgress`，第 2 次必返回 `null`；部分重叠窗口仅结算未消费区段；连续不重叠窗口全额结算。
  2. 非 V12 地图离线结算后，`offlineMeta.lastSettledAt` 推进而 `v12CorruptionLastSettledAt` 不变、侵蚀 `delta = 0`。
  3. E08 首帧零漂移、E10 30 天封顶 `60`、E11/E12 `>=60` 保持、E13 `99→99` 不触发坏结局、E20 快速切屏/重登不重算。
  4. `OfflineReport` 类型与 `Modals.tsx` 保持基线零改动（符合 `D04`）。
- **前后依赖**：依赖 `3A4-1` 的 `ensureV12BadEndingAuthorityNormalized` 全局锁；为 `3A4-3` 提供统一时间消费基础。

### 4.3 Batch `3A4-3`：抗蚀 `0.85`、D02 13 阶被动与数值安全
- **解决范围**：`3A4-AUD-P1-02`、`3A4-AUD-P2-01`、`3A4-AUD-P2-03`、`3A4-AUD-P3-01`、决策 **`D02`**。
- **修改文件预估范围**：
  - `src/game/data/volume12WorldData.ts`（在 `Volume12R29CanonicalStageDef` 与 `VOLUME12_R29_CANONICAL_STAGES` 写入 **`D02`** 定稿公式 `0.10 + 0.05 * order` 共 13 阶 `passiveCorruptionResist`）
  - `src/game/systems/volume12System.ts`（`V12_CORRUPTION_RESIST_CAP = 0.85`；新增 `getV12PassiveRealmResistance(state)`；更新 `getV12CorruptionResistance(state)` 为 `min(0.85, passive + active)`；在 `cloneVolume12State` / `settleV12CorruptionExposure` / `purifyV12CorruptionSafely` / `useV12PurificationPill` 全面落实 `sanitizeV12CorruptionValue` 异常数值清洗与非法参数拒算）
  - `src/components/Volume12View.tsx`（更新 `L367` 说明文案为 `85%` 抗蚀与全图在线 `100` 不可逆坏结局；在全局只读坏结局态显示不可逆终局提示并禁用净蚀及推进按钮）
  - `src/game/types.ts`（更新 `v12Corruption` 字段注释）
  - `src/game/stage_xii_batch3_3a4.test.ts`（补全 E04–E07、E19 全参数化边界及完整 E01–E20 20/20 回归闭环）
  - 既有测试同步：`src/game/stage_xii_map_01.test.ts:480`（`<= 0.75` → `<= 0.85`）
- **核心验收条件**：
  1. 遍历 R29 全部 13 阶验证被动抗蚀精确等于 `0.10 + 0.05 * order`（含仙帝三子阶 `0.10`、半步 `0.15..0.55`、祭道 `0.60/0.65/0.70`），总抗蚀严格封顶 `0.85`，在线与离线完全一致。
  2. `NaN`/`Infinity`/`-Infinity`/负数/`>100`/非法 `elapsedSec`/非法净蚀 `amount` 全部按第 7 节（原报告）安全策略处理，绝不产生 `NaN` 污染或 `Infinity → 100` 误触发坏结局。
  3. E01–E20 全套 20 项自动化回归通过，`npx tsc --noEmit` 0 错误，全套 `stage_xii_*.test.ts` 0 回归，在 Node ≥ 20.12 环境 `npx vite build` 通过（不修改项目依赖与 `package.json`）。
- **前后依赖**：依赖 `3A4-1` 与 `3A4-2` 全部合入并验收通过。

---

## 五、更新后的 E01–E20 回归矩阵

| 编号 | 场景 | 所属批次 | 测试层级 | 更新后的参数化输入与核心断言（结合 D01–D04 与 R1-FIX-01~03） |
| :--- | :--- | :---: | :--- | :--- |
| **E01** | 在线侵蚀从 99 增长至 100 | `3A4-1` | 集成测试 | 任意 V12 图在线 `tickGame` 达 `100`：`endingReached='corruption_ending'`, `endingLocked=true`, `badEndingEvidence.kind='online_corruption_100'`, `activity.type='idle'`；随后调用 V12 净蚀及 **V1–V11 战斗/修炼/突破/背包/探索/离线** 均被 `checkGlobalSaveWriteAccess` 阻断，仅查看与导出可用 |
| **E02** | 在线侵蚀恰好 100 | `3A4-1` | 单元测试 | 遍历 `xii_m01` / `xii_m10` / `xii_m18` / `xii_m24` / `xii_h01` 达 `100`：`resolveVolume12Ending(s, 'seal_darkness')` 返回 `corruption_ending`，全图一致（同步 `stage_xii_map_01.test.ts:488`） |
| **E03** | 在线侵蚀超过 100 | `3A4-1` | 单元测试 | `start=120` 或单步越过 `100`：钳制 `100` 且立即锁定全局只读坏结局 |
| **E04** | 抗蚀叠加超过 0.85 | `3A4-3` | 单元测试 | `r29_jidao_deep` (`0.70`) + 满主动 (`0.75`) → `0.85`（同步 `stage_xii_map_01.test.ts:480`） |
| **E05** | 仅境界被动抗蚀（D02） | `3A4-3` | 单元测试（13 阶参数化） | 裸功法/印记/研究遍历 `order=0..12`（含 `xiandi` 3 子阶共用 `0.10`）：严格命中 `0.10 + 0.05 * order` |
| **E06** | 仅功法主动抗蚀 | `3A4-3` | 单元测试 | 仅装功法/印记/研究：验证各槽位贡献及“同槽功法+印记”互斥不重复叠加 |
| **E07** | 两类抗蚀同时存在（在线离线对比） | `3A4-3` | 集成测试 | 参数化各 `order` + 功法组合下，在线 `600s` 与离线 `600s` 的 `resist` 与侵蚀增量严格一致 |
| **E08** | 离线结算后立即登录首帧 | `3A4-2` | 集成测试 | `offline(s, 300, rng, { windowStartAt: T-300_000, now: T })` 紧接 `tickGame(s, 0.5, rng, { now: T })`：首帧 V12 增量为 `0`；随后 `now: T+500` 才按 `0.5s` 累加 |
| **E09** | 离线结算中断后恢复（R1-FIX-02） | `3A4-2` | 集成测试 | **以固定相同 `{ windowStartAt, now }` 连续调用或模拟间隔后重放 `calculateAndApplyOfflineProgress`**：第 2 次必返回 `null`；另覆盖部分重叠（仅算增量）与连续不重叠（全额计算）及非 V12 地图不改 `v12LastSettledAt` |
| **E10** | 超长离线时间 (30 天) | `3A4-2` | 集成测试 | `30d` 截断结算 `86400s`，`cappedAt24h=true`，侵蚀 `<= 60`，`endingReached='none'`，且水位线推进至 `windowEnd` |
| **E11** | 离线侵蚀达到 60 | `3A4-2` | 单元+集成测试 | `50 → 60`；`60 → 60` (`delta=0`) |
| **E12** | 离线侵蚀超过 60 | `3A4-2` | 单元+集成测试 | `start ∈ {65, 75, 90}` 离线后保持原值 (`delta=0`)，不上涨也不回退至 60 |
| **E13** | 离线侵蚀接近 100 (99) | `3A4-2` | 集成测试 | `start=99` 离线后维持 `99`，不触发坏结局，`XII-24` 仍严格封锁 |
| **E14** | 已锁坏结局后重新加载 | `3A4-1` | 迁移测试 | JSON / WDCS1 / 6 槽往返保持 `corruption_ending`、`endingLocked=true`、`badEndingEvidence` 与全局只读锁定（且导出功能可用） |
| **E15** | 已锁坏结局后执行 Mod 迁移 | `3A4-1` | 迁移测试 | Schema 9 迁移与 Mod OFF/ON 往返均保持 `corruption_ending`（禁止通过开关 Mod 解除当前存档全局只读） |
| **E16** | 已锁坏结局后克隆/篡改/反伪造（R1-FIX-01/03 & D03） | `3A4-1` | 单元+迁移测试 | ① 无上下文 `cloneVolume12State` 保留合法坏结局；② 清 `endingLocked=false` / `endingReached='none'` / 删 `flag_v12_ending_corruption` 仍由有效 `badEndingEvidence` 自动恢复锁；③ 篡改 `badEndingEvidence`（非法 `kind`/`reason`/`triggeredAt`/`triggerMapId=null`）被拒认；④ 孤立单 `flag_v12_ending_corruption`（`v12Corruption=0`）Fail-Closed 剥离（同步 `R1-B-03`）；⑤ `3A3-2-25` 仍通过 |
| **E17** | 旧 `fall_ominous` 与历史 `100` 存档迁移 | `3A4-1` | 迁移测试 | ① 有 flag `fall_ominous` 迁为 `corruption_ending`；② 缺 flag `fall_ominous` 迁为 `corruption_ending`；③ 历史 `v12Corruption=100` 缺结局标记（非 `shatter_origin`）进任意入口前自动归一化为 `corruption_ending` |
| **E18** | 真结局与坏结局标记冲突 | `3A4-1` | 迁移+集成测试 | ① 有效 11 项 `shatter_origin` + 坏结局标记/假 `badEndingEvidence` → `shatter_origin` 胜出；② `shatter_origin` 在线达 `100` 仍为 `shatter_origin`；③ 无真结局实证 + 有效坏结局证据 → 收敛 `corruption_ending` |
| **E19** | 异常侵蚀值 `NaN`/`Infinity`/负数 | `3A4-3`（含 `3A4-1` 前置） | 单元测试 | `clone(Infinity/NaN/-50) → 0`（绝不误触坏结局）；`settle` 非法参数拒算；`purify(s, NaN/Infinity/-1)` 返回 `ok:false` 不污染 |
| **E20** | 快速登录、退出、重载 & 后台切回 | `3A4-2` | 集成+**浏览器测试** | `<10s` 门槛忽略且不推进水位线；重放同窗幂等；**浏览器实测**：`document.hidden` 暂停 10Hz、`visibilitychange` 切回单次结算、`Volume12View` 新文案与全局只读按钮禁用展示 |

---

## 六、未决问题与后续边界清单

前序 `Stage-XII-BATCH3-3A4-DESIGN-01.md` 第 11 节列出的 4 项设计未决问题已通过 **`D01`、`D02`、`D03`、`D04` 全部正式拍板闭环**；当前仅保留以下明确边界与后续独立跟踪事项（**不阻塞 `3A4-1` 启动**）：

1. **独立 P3 后续事项（`D04` 延后项）**：`OfflineReport` 增加 `v12CorruptionSummary` 只读战报提示及 `Modals.tsx` 对应展示条，待 `3A4-1 ~ 3A4-3` 全部完成验收后，作为独立低风险 P3 任务单独评估排期。
2. **构建与复审环境要求（`P3-02` 环境事实）**：生产打包 `npx vite build` 依赖 `rolldown`（需 Node `>= 20.12` 提供 `node:util.styleText`）；所有实施与复审不得修改 `package.json`、`vite.config.ts` 或依赖版本，只需在 Node `>= 20.12`（当前设计容器为 `v22.23.5`）下运行构建验证。
3. **本地客户端防回滚能力边界**：明确知悉并记录——纯客户端本地存储仅防游戏内操作、正常保存/读档/迁移/克隆与单字段篡改；外部还原更早有效存档备份或离线解包全量一致性伪造不在客户端密码学防线能力范围内。
4. **当前待审核状态**：本修订报告已随设计分支就绪，尚未进入 `3A4-1` 源码实施，等待独立审核通过后按 `3A4-1 → 3A4-2 → 3A4-3` 依次立项实施。
