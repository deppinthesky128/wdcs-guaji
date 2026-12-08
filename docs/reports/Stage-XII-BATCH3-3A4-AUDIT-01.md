# Stage XII-BATCH3-3A4-AUDIT-01｜侵蚀系统与在线/离线结算一致性只读审计报告

---

## 1. 固定基线与 Git 状态

| 核验项 | 预期值 | 实测值 | 核验状态 |
| :--- | :--- | :--- | :--- |
| 仓库 | `https://github.com/deppinthesky128/wdcs-guaji` | `https://github.com/deppinthesky128/wdcs-guaji` | PASS |
| 固定分支 | `test/xii-batch3-3a3-2-r1` | `test/xii-batch3-3a3-2-r1` | PASS |
| 固定 SHA | `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` | `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` | PASS |
| 相对 `origin/main` 关系 | — | `origin/main` = `c795116671eca35e4986c8c38813f89dac7d8079`；`merge-base` = `c795116671eca35e4986c8c38813f89dac7d8079`；本分支领先 `main` **26 commits**、落后 **0 commits** | PASS |
| 上一阶段报告 | `docs/reports/Stage-XII-BATCH3-3A3-2-R1.md` | 存在且完整（111 行），与 `3a176966` 提交内容完全对应（结论 `CONDITIONAL PASS`，P0=0、P1=0、P2=1） | PASS |
| 工作区只读约束 | 0 跟踪文件修改，无提交/推送/合并 | 0 跟踪文件被修改；仅新增本审计报告 `docs/reports/Stage-XII-BATCH3-3A4-AUDIT-01.md`（本地工作区另存留前序只读审计未跟踪文件 `docs/reports/Stage-XII-BATCH3-3A3-AUDIT-01.md`） | PASS |

---

## 2. 审计范围与未覆盖范围

### 2.1 本次已覆盖范围
- **核心生产源码**：
  - `src/game/systems/volume12System.ts`（常量、`cloneVolume12State`、`convergeV12EndingsFromContext`、`enterVolume12`、`reconcileV12AuthorityProgress`、`checkV12OperationAuthority`、`getV12CorruptionResistance`、`settleV12CorruptionExposure`、`purifyV12CorruptionSafely`、`useV12PurificationPill`、`resolveVolume12Ending`、`syncVolume12Progress`）
  - `src/game/systems/engine.ts`（`advanceGame`、`tickGame`）
  - `src/game/systems/offlineSystem.ts`（`MAX_OFFLINE_SECONDS`、`calculateAndApplyOfflineProgress`）
  - `src/game/systems/saveSystem.ts`（`parseSaveJson`、`inspectAndLoadSaveWithKeys`、`recoverSaveFromBackupWithKeys`、WDCS1 加密导入导出）
  - `src/game/systems/modSaveMigration.ts`（`migrateModSaveBucket`、`migrateGameStateModSchema`）
  - `src/game/systems/characterAppearanceSystem.ts`（`snapshotModSaveBucket`、`toggleModPack`）
  - `src/game/systems/combatSystem.ts`（`checkBossAvailability`、`startCombatActivity`、`tickCombat`、`handleMonsterDefeated`）
  - `src/game/data/volume12WorldData.ts`（28 张地图 `v12CorruptionRatePerMin` / `v12CorruptionEnvMult`、R29 阶层表、`VOLUME12_ENDING_RULES`）
  - `src/App.tsx`（登录离线结算 effect、10Hz 主循环、`visibilitychange` 后台切回结算、净化与结局 UI 回调）
  - `src/components/Volume12View.tsx`（侵蚀监测 UI 与文案）
- **历史设计基准对照**：`docs/reports/XII-REALM-AUDIT-01.md`、`docs/reports/stage_xii_map_01_implementation_report.md`、`docs/reports/Stage-XII-BATCH3-3A3-2.md`、`docs/reports/Stage-XII-BATCH3-3A3-2-R1.md`。
- **实证运行**：在基线代码零修改前提下，运行第十二卷全部 12 组测试（149 项）、`tsc --noEmit`，并通过外部临时脚本（运行后立即删除）对 **E01–E20** 全部 20 项边界场景执行真实生产函数实测。

### 2.2 未覆盖范围（显式声明）
1. **真实浏览器实机 GUI / 多标签页崩溃测试**：本次针对 `App.tsx` 与 `Volume12View.tsx` 采用静态调用链审计 + Node/tsx 内存状态机实证，未在无头浏览器中模拟真实 `localStorage` 配额溢出或页面强制 Kill。
2. **生产打包 `npx vite build`**：当前审计环境 Node.js 为 `v18.20.4`，缺少 `rolldown` 依赖的 `node:util.styleText`（需 Node ≥ 20.12），故本次未在本地复现 `vite build`（上一阶段报告已记录 `3a176966` 在 Node 20+ 环境下 `vite build` 通过）。
3. **非第十二卷平衡测试全量重跑**：本次仅聚焦第十二卷全套 12 个套件（149/149 PASS），全量 `npm test` 的 27 项第 18 阶段历史平衡失败沿用 `Stage-XII-BATCH3-3A3-2-R1.md` 基线记录。

---

## 3. 侵蚀生产调用链

### 3.1 权威数据字段
- `state.volume12.v12Corruption: number`（`src/game/types.ts:3904`）：设计范围 `0..100`，默认 `0`（`volume12System.ts:155`）。
- `state.volume12.v12CorruptionLastSettledAt: number | null`（`src/game/types.ts:3905`）：默认 `null`（`volume12System.ts:156`）。
- 地图基础参数（`src/game/data/volume12WorldData.ts:699-1577`）：28 张第十二卷地图均配置了 `v12CorruptionRatePerMin`（范围 `0.8` 至 `8.0` / min，`xii_m24` 为最高 `8.0`）与 `v12CorruptionEnvMult`（当前全部为 `1.0`）。
- **与 V9–V10 / V11 隔离核验**：第十二卷仅读写 `state.volume12.v12Corruption`，与 `seaOfRealms.darkErosion` 及 `aboveHeavens.v11Corruption` 严格隔离，无交叉读写。

### 3.2 所有增加侵蚀值的生产入口
全仓仅存在 **1 个统一结算函数** `settleV12CorruptionExposure`（`src/game/systems/volume12System.ts:3417-3451`），其生产调用方共 **2 处**：
1. **在线主循环**：`App.tsx:807` (`window.setInterval(..., 100)`) → `engine.ts:200` (`advanceGame`) → `engine.ts:222` (`tickGame`) → `engine.ts:278-280`：
   ```ts
   if (isModEnabled(state, 'perfect_zhetian') && isV12Map(state.currentMapId)) {
     settleV12CorruptionExposure(state, dt, state.currentMapId, { isOffline: false });
   }
   ```
2. **离线统一结算**：`App.tsx:752`（登录进入 `playing`）/ `App.tsx:868`（`visibilitychange` 后台切回）/ `App.tsx:1467`（离线演示） → `offlineSystem.ts:99` (`calculateAndApplyOfflineProgress`) → `offlineSystem.ts:1138-1140`：
   ```ts
   if (isModEnabled(state, 'perfect_zhetian') && isV12Map(state.currentMapId)) {
     settleV12CorruptionExposure(state, durationSec, state.currentMapId, { isOffline: true });
   }
   ```
- **旁路写入检查**：生产源码中未发现除 `settleV12CorruptionExposure` 之外直接增加 `v12Corruption` 的旁路（注：`Stage 3A3-1` 已移除了 `recordV12CombatVictory` 误写 `v12CorruptionLastSettledAt` 的旧缺陷）。

### 3.3 所有减少、重置或归一化侵蚀值的生产入口
1. `purifyV12CorruptionSafely(state, amount = 40)`（`volume12System.ts:3453-3464`）：由 `App.tsx:4043-4050` ← `Volume12View.tsx:372`（「免费静心净蚀 (-40)」按钮）触发。**无消耗、无冷却、无 `endingLocked` 拦截、无 `amount` 有限性校验**。
2. `useV12PurificationPill(state, itemId)`（`volume12System.ts:3466-3482`）：由 `App.tsx:4051-4058` ← `Volume12View.tsx:379, 386` 触发，消耗 `pill_v12_clear_origin_elixir` (-40) 或 `pill_v12_pure_lotus_dew` (-65)。**无 `endingLocked` 拦截**。
3. `cloneVolume12State(src, evidence)`（`volume12System.ts:1840`）：`Math.max(0, Math.min(100, Number(src.v12Corruption) || 0))`，被 `saveSystem.ts:809`、`modSaveMigration.ts:423, 489`、`characterAppearanceSystem.ts:145, 438` 调用。
4. `enterVolume12`（`volume12System.ts:1971`）：首次进入第十二卷时初始化 `v12.v12CorruptionLastSettledAt = now`（不改 `v12Corruption`）。

---

## 4. 在线坏结局触发链

### 4.1 生产代码事实（与设计基准严重偏离）
1. **在线 `tickGame` 到达 100 时完全不触发坏结局**：
   - `engine.ts:278-280` 仅调用 `settleV12CorruptionExposure(state, dt, state.currentMapId, { isOffline: false })`。
   - `settleV12CorruptionExposure`（`volume12System.ts:3445-3450`）仅将 `nextVal = Math.min(100, nextVal)` 写入 `v12Corruption`，**既不检查 `>= 100`，也不写入 `endingReached = 'corruption_ending'`、`endingLocked = true`、`flag_v12_ending_corruption`，更不中止当前战斗/挂机活动**。
2. **唯一生产坏结局入口被绑死在手动按钮 + Ch7 + 95 阈值**：
   - 仅 `resolveVolume12Ending`（`volume12System.ts:4129-4151`）会在 `inCh7 && v12.v12Corruption >= V12_CORRUPTION_BAD_ENDING_THRESHOLD`（`95`）时写入 `corruption_ending`、`endingLocked = true` 与 `flag_v12_ending_corruption`。
   - **可被玩家利用的逃逸时间窗口（无限长）**：玩家在线挂机至 `v12Corruption === 100` 后，只要不主动点击终局结算按钮，就可继续正常战斗、探索、升级、研究；随时点击 `Volume12View.tsx:372` 的「免费静心净蚀 (-40)」即可把 `100` 降回 `60` 彻底逃避坏结局；若身处 Ch1–Ch6，甚至点击结算按钮也会落入 `seal_darkness` 而非 `corruption_ending`。
3. **已锁坏结局后常规游玩入口未拦截**：
   - 目前仅 `resolveVolume12Ending`（L4111）、`triggerAltarFinalBattle`（L3905）、`attackAltarSourceNode`（L4030）、`checkV12CopperCoffinLordUnlock`（L3875）拦截了 `corruption_ending`。
   - `engine.ts:tickGame`、`combatSystem.ts:startCombatActivity / tickCombat`、`offlineSystem.ts`、`checkV12OperationAuthority`（L2701-2747）、`purifyV12CorruptionSafely`（L3453）、`useV12PurificationPill`（L3466）均**未检查 `endingLocked` / `corruption_ending`**，玩家锁坏结局后仍可正常打怪、采集、推进权限、甚至把侵蚀净回 `0`。

---

## 5. 离线结算链与首帧去重链

### 5.1 完整生产链路追踪
1. **离线时间起点**：
   - 正常读档：`saveSystem.ts:1249-1252`（`inspectAndLoadSaveWithKeys`）使用 `parsed.lastSavedAt`，计算 `elapsedSec = Math.max(0, (now - parsed.lastSavedAt) / 1000)`；若 `lastSavedAt` 缺失/非法或 `now < lastSavedAt`（系统时钟回拨），钳制为 `0`。
   - 备份恢复：`saveSystem.ts:1347-1352` 同样按 `now - reinspected.state.lastSavedAt` 计算。
   - 后台标签页切回：`App.tsx:856-864` 使用独立内存引用 `hiddenAtRef.current = Date.now()`，切回时计算 `Math.max(0, Math.floor((Date.now() - hiddenAtRef.current) / 1000))`。
2. **离线时间过滤与封顶**：
   - `offlineSystem.ts:104-107`：`elapsedSecondsRaw < 10` 直接返回 `null`；超长离线钳制为 `MAX_OFFLINE_SECONDS = 86400`（24 小时，`cappedAt24h = true`）。
3. **离线侵蚀结算与写入**：
   - `offlineSystem.ts:1138-1140` 调用 `settleV12CorruptionExposure(state, durationSec, state.currentMapId, { isOffline: true })`（**未透传 `now`**，内部自行取 `Date.now()`）。
   - `offlineSystem.ts:1166-1170` 写入 `state.offlineMeta.lastSettledAt = Date.now()`。
4. **首帧在线接管**：
   - `App.tsx:736-776`（离线结算 effect）与 `App.tsx:779-817`（10Hz `window.setInterval` 主循环）并行挂载。主循环用 `performance.now()` 计算 `dt = Math.min((now - lastTime) / 1000, 0.5)`，并直接调用 `advanceGame(next, dt, speed)` → `tickGame` → `settleV12CorruptionExposure`。

### 5.2 审计确认的重复结算与竞态缺陷
1. **`v12CorruptionLastSettledAt` 为“只写不读”孤岛字段**：
   - 全仓仅在 `enterVolume12`（L1971）与 `settleV12CorruptionExposure`（L3449）写入该字段，**没有任何函数读取它来扣减已结算窗口或校验单调性**。
2. **离线结算中断/持久化失败导致同区间重放双算**：
   - `App.tsx:752-765` 与 `App.tsx:868-882` 先在内存执行 `calculateAndApplyOfflineProgress(next, elapsed)`，再调用 `persistIfFormal(next)` 更新 `localStorage` 中的 `lastSavedAt`。若持久化失败（`saveRes.ok === false`）或在持久化前刷新/崩溃，下次重登将再次按旧 `lastSavedAt` 重复消费同一离线区间；且 `calculateAndApplyOfflineProgress` 本身无幂等/时间戳保护，连续调用两次 `calculateAndApplyOfflineProgress(s, 600)` 实测侵蚀从 `0 → 8 → 16`（双算）。
3. **后台标签页节流运行 + `visibilitychange` 切回双重结算**：
   - `App.tsx:785-814` 的 `setInterval` 在 `document.hidden === true` 时**并未暂停**；浏览器在后台将其节流（如 1Hz）继续执行 `advanceGame` 累积在线侵蚀，而标签页切回可见时 `App.tsx:862-888` 又将整段 `Date.now() - hiddenAtRef.current` 传给 `calculateAndApplyOfflineProgress`，造成同一时间段被在线与离线**双重结算**。

---

## 6. 抗蚀计算公式与封顶位置

### 6.1 生产源码实况（`src/game/systems/volume12System.ts:91, 3396-3415, 3435-3437`）
- **当前硬上限常量**：`export const V12_CORRUPTION_RESIST_CAP = 0.75;`（**偏离设计基准 `0.85`**）。
- **当前叠加明细**（`getV12CorruptionResistance(state)`）：
  1. **境界被动抗蚀**：**0（完全缺失）**。`VOLUME12_R29_CANONICAL_STAGES`、`VOLUME12_R29_INTERNAL_TIERS` 与 `getV12CorruptionResistance` 均无任何基于 `r29InternalTier` / `r29StageId` 的被动抗蚀计算。
  2. **功法/印记/研究项（当前唯一来源）**：
     - `tech_immortal_sutra` 或 `tech_v10_origin_stele_sutra`：`+0.25`
     - `tech_eternal_immortality` 或 `flag_v12_sage_diguan_shihao_mark`：`+0.25`
     - `tech_tahua_free_method` 或 `flag_v12_sage_huang_mark`：`+0.20`
     - `primordialResearch.plateauConsciousnessStudied`：`+0.05`
  3. **封顶位置**：在 `getV12CorruptionResistance` 返回处钳制：`Math.max(0, Math.min(V12_CORRUPTION_RESIST_CAP, Number(resist.toFixed(4))))`（最高 `0.75`）。
- **抗蚀应用位置与在线/离线一致性**：
  - 在 `settleV12CorruptionExposure`（L3437）中于基础增速计算时统一乘以 `(1 - resist)`：
    $$\text{rawDelta} = \frac{\text{elapsedSec}}{60} \times \text{ratePerMin} \times (1 - \text{resist}) \times \text{envMult}$$
  - 在线与离线均调用同一个 `getV12CorruptionResistance(state)`，因此两者**口径一致**（实测 E07 均为 `36`），但共同缺失境界被动抗蚀且共同被误截断在 `0.75`。

---

## 7. 离线 60 规则的真实语义及证据

### 7.1 生产代码直接证据
- `src/game/systems/volume12System.ts:89`：
  ```ts
  export const V12_CORRUPTION_OFFLINE_CAP = 60;
  ```
- `src/game/systems/volume12System.ts:3440-3446`：
  ```ts
  let nextVal = start + rawDelta;
  if (options?.isOffline) {
    // Hard offline cap 60: offline AFK never triggers critical failure or bad ending
    nextVal = start < V12_CORRUPTION_OFFLINE_CAP ? Math.min(V12_CORRUPTION_OFFLINE_CAP, nextVal) : start;
  } else {
    nextVal = Math.min(100, nextVal);
  }
  ```

### 7.2 历史设计文档证据
- `docs/reports/XII-REALM-AUDIT-01.md:188`：“`V12_CORRUPTION_OFFLINE_CAP = 60`（L26）……离线最高至 60 不触发死亡/坏结局；需验证多日离线也不会跨过 60”。
- `docs/reports/stage_xii_map_01_implementation_report.md:31`：“离线挂机侵蚀硬上限 `V12_CORRUPTION_OFFLINE_CAP = 60`”。
- `src/game/types.ts:3903` & `src/components/Volume12View.tsx:367`：均明确表述为“离线挂机自动封顶于 60（永不离线强制堕化）”。

### 7.3 结论定性
生产代码与历史文档一致证明：**`60` 是“离线结算后的侵蚀最终值硬封顶（当离线前起点 `< 60` 时）”，且对离线前已达到 `>= 60` 的存档采取“保持原值 `start`、离线增量为 0（不继续推高也不向下回退）”的保护语义**。它既不是单次离线增量上限，也不是自动触发坏结局的机制；实测 E10（30 天离线 → `60`）、E11（`50 → 60`）、E12（`60 → 60`、`75 → 75`）、E13（`99 → 99`，不触发坏结局）均与源码完全一致。

---

## 8. 存档与 Mod 迁移兼容性

| 持久化 / 迁移路径 | 源码位置 | 坏结局锁定保留 | 异常侵蚀值处理 | 审计发现的风险 |
| :--- | :--- | :--- | :--- | :--- |
| JSON 读写 (`parseSaveJson`) | `saveSystem.ts:809-844` | 传入 `evidence`，含 `flag_v12_ending_corruption` 时保留 `corruption_ending` | `NaN/-Inf/-50 → 0`；**`Infinity → 100`** | 若仅含 `endingReached='corruption_ending'`/`'fall_ominous'` 而缺 `plotFlag`，会被静默清零为 `'none'`；若 `v12Corruption=100` 但无 flag，读档后仍为 `'none'` |
| WDCS1 加密导入导出 | `saveSystem.ts` (`exportEncryptedSave` / `importEncryptedSave`) | 同 `parseSaveJson`，实测 E14 保留 | 同上 | 同上 |
| 6 槽存档切换 | `saveSystem.ts` (`inspectSaveSlot` 等) | 复用 `parseSaveJson` | 同上 | 同上 |
| Mod OFF ↔ ON & Schema 9 迁移 | `characterAppearanceSystem.ts:145, 438`、`modSaveMigration.ts:423, 489` | 传入 `evidence`，实测 E15 保留 `corruption_ending` | 同上 | 同上；且不破坏 V9/V10 `aboveHeavensSealed` 与 V11 隔离 |
| 直接调用 `cloneVolume12State(src)`（无 `evidence`） | `volume12System.ts:1482-1493, 1809` | **清除锁定**：返回 `endingReached: 'none', endingLocked: false` | `Infinity → 100` | 外部或局部状态克隆未传 `evidence` 时会抹除已锁定的 `corruption_ending` |

---

## 9. E01–E20 边界验证矩阵

> 说明：全部 20 项场景均已在 `3a176966bff04eaffc2bbc0aebf3c9d947c6d66e` 上执行真实生产函数实证验证（临时脚本位于 `/tmp/`，运行后已立即删除，未触碰仓库文件）。

| 编号 | 场景 | 已有测试覆盖 | 生产代码支持 | 实测执行 | 验证结果 | 对应源码路径与函数 | 失败 / 偏差具体原因 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **E01** | 在线侵蚀从 99 增长至 100 | 否 | **不支持** | 是 | **FAIL** | `engine.ts:tickGame`, `volume12System.ts:settleV12CorruptionExposure` | `v12Corruption` 升至 `100`，但 `endingReached='none'`、`endingLocked=false`、`flag_v12_ending_corruption=false`，且调用 `purifyV12CorruptionSafely(s,40)` 成功降回 `60` |
| **E02** | 在线侵蚀恰好 100 | 否 | **不支持** | 是 | **FAIL** | `engine.ts:tickGame`, `volume12System.ts:resolveVolume12Ending:4130-4151` | `tickGame` 不触发坏结局；在非 Ch7 地图 (`xii_m01`) 手动调用 `resolveVolume12Ending(s,'seal_darkness')` 竟返回 `ending='seal_darkness'` |
| **E03** | 在线侵蚀超过 100 | 否 | **不支持** | 是 | **FAIL** | `volume12System.ts:settleV12CorruptionExposure:3445` | 起点 `120` 结算后被钳制回 `100`（`delta=-20`），但仍 `endingReached='none'`、`endingLocked=false` |
| **E04** | 抗蚀叠加超过 0.85 | 仅旧 0.75 (`stage_xii_map_01.test.ts:480`) | **不支持** | 是 | **FAIL** | `volume12System.ts:91`, `getV12CorruptionResistance:3396-3415` | `V12_CORRUPTION_RESIST_CAP=0.75`，满功法+满阶+研究计算仅得 `0.75` 而非 `0.85` |
| **E05** | 仅境界被动抗蚀 | 否 | **不支持** | 是 | **FAIL** | `volume12System.ts:getV12CorruptionResistance` | `r29InternalTier=0` 与 `r29InternalTier=10 (r29_jidao_deep)` 均返回 `0`，完全缺失境界被动抗蚀 |
| **E06** | 仅功法主动抗蚀 | 部分 (`stage_xii_map_01.test.ts:480`) | 部分支持 | 是 | **PASS (单功法)** | `volume12System.ts:getV12CorruptionResistance:3402-3410` | 仅装 `tech_immortal_sutra` 返回 `0.25`（但总封顶仍受限于 `0.75`） |
| **E07** | 两类抗蚀同时存在（在线离线对比） | 否 | 部分支持 | 是 | **PARTIAL** | `volume12System.ts:getV12CorruptionResistance`, `settleV12CorruptionExposure` | 在线与离线均得 `resist=0.5`, `delta=36`（口径一致），但境界被动抗蚀项为 `0` 且封顶 `0.75` |
| **E08** | 离线结算后立即登录首帧 | 部分 (`3A3-1-18`) | **不支持去重** | 是 | **FAIL** | `offlineSystem.ts:1139`, `engine.ts:279`, `volume12System.ts:3449` | `v12CorruptionLastSettledAt` 只写不读；离线 `300s → 4.0`，立即首帧 `0.5s → 4.0067`，重放 `300s → 8.0067` |
| **E09** | 离线结算中断后恢复 | 否 | **不支持** | 是 | **FAIL** | `App.tsx:752-765, 868-882`, `offlineSystem.ts:99-107` | 持久化失败/中断后重放同 `600s` 区间：`0 → 8 → 16`（`doubleCharged=true`） |
| **E10** | 超长离线时间 (30 天) | 部分 (`3A3-2-17`, 24h) | 支持 | 是 | **PASS** | `offlineSystem.ts:93, 107`, `volume12System.ts:3441-3443` | 30 天截断为 `86400s`（`cappedAt24h=true`），侵蚀严格封顶 `60`，`endingReached='none'` |
| **E11** | 离线侵蚀达到 60 | 是 (`stage_xii_map_01.test.ts:469`) | 支持 | 是 | **PASS** | `volume12System.ts:89, 3443` | 起点 `50` 离线 1h → `60`（`delta=10`）；起点 `60` 离线 1h → `60`（`delta=0`） |
| **E12** | 离线侵蚀超过 60 | 否 | 支持（保底不回退） | 是 | **PASS** | `volume12System.ts:3443` | 起点 `75` 离线 1h → 保持 `75`（`delta=0`），既不推高超过 75/100，也不回退至 60 |
| **E13** | 离线侵蚀接近 100 (99) | 否 | 支持 | 是 | **PASS** | `offlineSystem.ts:395-400, 1139`, `volume12System.ts:3443` | 起点 `99` 离线 1h → 保持 `99`，`endingReached='none'`，`kills=0`（XII-24 终局 Boss 仍严格封锁） |
| **E14** | 已锁坏结局后重新加载 | 是 (`3A3-2-28`) | 支持 | 是 | **PASS** | `saveSystem.ts:parseSaveJson`, `exportEncryptedSave`, `importEncryptedSave` | JSON 与 WDCS1 往返后均保持 `endingReached='corruption_ending'`, `endingLocked=true` |
| **E15** | 已锁坏结局后执行 Mod 迁移 | 是 (`3A3-2-28`, `R1-B-03`) | 支持 | 是 | **PASS** | `modSaveMigration.ts:migrateGameStateModSchema`, `characterAppearanceSystem.ts:toggleModPack` | Schema 迁移与 Mod OFF→ON 切换均保持 `corruption_ending`, `endingLocked=true` |
| **E16** | 已锁坏结局后执行状态克隆/重建 | 部分 (`3A3-2-25`) | **存在缺口** | 是 | **FAIL** | `volume12System.ts:cloneVolume12State`, `convergeV12EndingsFromContext:1482-1518` | 带 `evidence` 克隆保留；但**无 `evidence` 调用 `cloneVolume12State(v12)`** 或 **`plotFlags` 丢失时**，均被重置为 `endingReached='none', endingLocked=false` |
| **E17** | 旧 `fall_ominous` 存档迁移 | 是 (`3A3-2-26`, `R1-B-04`) | 部分支持 | 是 | **PARTIAL** | `volume12System.ts:normalizeV12EndingType:1401`, `convergeV12EndingsFromContext:1501-1503` | 含 `flag_v12_ending_fall_ominous` 时正确迁为 `corruption_ending`；但仅含 `endingReached='fall_ominous'` 而缺 flag 的旧档会被清零为 `'none'` |
| **E18** | 真结局与坏结局标记冲突 | 是 (`R1-B-01..04`, `R1-B-07..12`) | 支持 | 是 | **PASS** | `volume12System.ts:convergeV12EndingsFromContext:1522-1559`, `reconcileV12AuthorityProgress:2412-2432` | 严格遵循 `3A3-2-R1`：实证完备 `shatter_origin` 优先胜出并剥离坏结局标记；无真结局实证则收敛为不可逆 `corruption_ending` |
| **E19** | 异常侵蚀值 `NaN`/`Infinity`/负数 | 否 | **不支持** | 是 | **FAIL** | `volume12System.ts:1840, 3438-3448, 3460` | `clone` 将 `Infinity → 100`；运行时 `settle` 产生 `NaN → NaN`、离线 `Infinity → Infinity`、`-50 → -49.2`；`purify(s, NaN)` 产生 `NaN` |
| **E20** | 快速登录、退出、重载 | 否 | **不支持去重** | 是 | **FAIL** | `offlineSystem.ts:104`, `App.tsx:736-889` | `<10s` 被忽略，但重复 `>=10s` 重放（`0.2 → 0.4`）与后台 `setInterval`+`visibilitychange` 重叠缺少时间戳消费去重 |

---

## 10. P0–P3 问题清单

**统计汇总**：**P0 = 0**｜**P1 = 5**｜**P2 = 3**｜**P3 = 2**

### P1（5 项核心规则阻断缺陷）

#### `3A4-AUD-P1-01`｜在线侵蚀达 100 未在权威结算链立即触发不可逆坏结局，且可净蚀逃避、锁后仍可游玩
- **严重等级**：P1
- **具体文件与函数**：`src/game/systems/volume12System.ts` (`settleV12CorruptionExposure`, `purifyV12CorruptionSafely`, `useV12PurificationPill`, `checkV12OperationAuthority`)、`src/game/systems/engine.ts` (`tickGame`)、`src/game/systems/combatSystem.ts`、`src/game/systems/offlineSystem.ts`
- **复现条件**：任意第十二卷地图在线挂机令 `v12Corruption` 从 `99` 增长至 `100`（E01/E02/E03）。
- **生产代码证据**：`engine.ts:278-280` 仅调用 `settleV12CorruptionExposure(..., { isOffline: false })`；后者（L3445-3450）仅钳制至 `100`，未触发 `corruption_ending`、未锁 `endingLocked`、未写 `flag_v12_ending_corruption`、未停止活动；`purifyV12CorruptionSafely`（L3453-3464）与 `useV12PurificationPill`（L3466-3482）均未校验 `endingLocked`。
- **对应测试证据**：E01 实测达 `100` 后 `endingReached='none'`, `endingLocked=false`，且调用 `purifyV12CorruptionSafely(s,40)` 成功降回 `60`。
- **影响范围**：在线侵蚀 100 不可逆坏结局规则完全失效，玩家可无限规避。
- **是否历史遗留**：是（`BATCH3-AUDIT-01` `B3-P1-04` 及 `XII-REALM-AUDIT-01` `P2-01` 遗留至今）。
- **建议后续处理方式**：在 `settleV12CorruptionExposure`（仅在线路径且非 `shatter_origin`）达 `>= 100`（含浮点容差）时于同一权威结算链内原子触发不可逆 `corruption_ending`（写入 `endingReached`、`endingHistory`、`endingLocked=true`、`flag_v12_ending_corruption`、`badEndingLockedReason`，中止当前战斗/祭坛战），并在 `purify*` / `checkV12OperationAuthority` / `combatSystem` 等入口对已锁坏结局执行阻断或只读锁定策略（须与策划确认锁坏结局后的可操作边界）。

#### `3A4-AUD-P1-02`｜抗蚀上限仍为 0.75 且完全缺失境界被动抗蚀
- **严重等级**：P1
- **具体文件与函数**：`src/game/systems/volume12System.ts` (`V12_CORRUPTION_RESIST_CAP:91`, `getV12CorruptionResistance:3396-3415`)、`src/game/data/volume12WorldData.ts` (`VOLUME12_R29_CANONICAL_STAGES`)
- **复现条件**：任意 R29 阶层（0–10）调用 `getV12CorruptionResistance(state)`（E04/E05）。
- **生产代码证据**：`V12_CORRUPTION_RESIST_CAP = 0.75`；函数内仅判断 3 项功法/印记与 1 项研究布尔值，零引用 `r29InternalTier` / `r29StageId`。
- **对应测试证据**：E04 实测满配返回 `0.75`；E05 实测无功法时 `tier0=0, tier10=0`；`stage_xii_map_01.test.ts:480` 仍断言 `<= 0.75`。
- **影响范围**：第十二卷全阶段侵蚀增速与抗蚀数值偏离设计基准。
- **是否历史遗留**：是（`XII-REALM-AUDIT-01` `P2-01` 遗留）。
- **建议后续处理方式**：在 `VOLUME12_R29_CANONICAL_STAGES` 明确定义各阶境界被动抗蚀（如历史基准 10%–70%），在 `getV12CorruptionResistance` 中拆分 `passiveResist + activeResist` 并统一钳制于 `V12_CORRUPTION_RESIST_CAP = 0.85`（在线与离线共用）。

#### `3A4-AUD-P1-03`｜离线结算、首帧在线与后台切回缺少时间戳消费去重，存在双算窗口
- **严重等级**：P1
- **具体文件与函数**：`src/game/systems/volume12System.ts` (`settleV12CorruptionExposure:3449`)、`src/game/systems/offlineSystem.ts` (`calculateAndApplyOfflineProgress:99-107, 1138-1140`)、`src/App.tsx` (`736-889`)
- **复现条件**：离线结算后持久层写入失败重登、连续重放同区间离线结算、或后台标签页未完全冻结 `setInterval` 后切回触发 `visibilitychange`（E08/E09/E20）。
- **生产代码证据**：`v12CorruptionLastSettledAt` 全仓只写不读；`offlineSystem.ts:1139` 不校验 `v12CorruptionLastSettledAt` 与 `now` 的时间窗口重叠；`App.tsx:785` 的 `setInterval` 在 `document.hidden` 时未暂停却在 `App.tsx:862` 按 `hiddenAtRef` 全额补算离线。
- **对应测试证据**：E08 实测 `4 → 4.0067 → 8.0067`；E09 实测 `0 → 8 → 16`；E20 实测 `0.2 → 0.4`。
- **影响范围**：短时重登、后台切回或存储异常时侵蚀（及离线收益）可能被重复结算。
- **是否历史遗留**：是（`XII-REALM-AUDIT-01` `P2-01` 提及时间戳单调性未落库）。
- **建议后续处理方式**：以统一的 `now` 驱动离线与在线首帧结算，在 `settleV12CorruptionExposure` / `calculateAndApplyOfflineProgress` 引入基于 `v12CorruptionLastSettledAt`（及 `offlineMeta.lastSettledAt`）的单调时间窗口消费与去重，并在 `document.hidden` 时暂停在线 `setInterval` 避免与 `visibilitychange` 双算。

#### `3A4-AUD-P1-04`｜坏结局锁定过度依赖单一 `plotFlag`，无 `evidence` 克隆或缺失标记可撤销锁定，且 `v12Corruption=100` 读档未补锁
- **严重等级**：P1
- **具体文件与函数**：`src/game/systems/volume12System.ts` (`convergeV12EndingsFromContext:1482-1559`, `cloneVolume12State:1809-1855`, `reconcileV12AuthorityProgress:2394-2432`)
- **复现条件**：对已锁 `corruption_ending` 状态调用 `cloneVolume12State(v12)`（无 `evidence`）或移除 `flag_v12_ending_corruption` 后重载（E16）；或加载 `v12Corruption=100` 且无 `shatter_origin` 实证的存档。
- **生产代码证据**：`convergeV12EndingsFromContext` 在 `!hasExternalEvidence` 时直接归零结局（L1482-1493），且仅以 `hasCorruptionFlag` 判定 `corruptionVerified`（L1518），未结合 `v12Corruption >= 100` / 不可逆锁证据做一致性核验。
- **对应测试证据**：E16 实测 `clonedNoEvidence` 与 `clonedMissingFlag` 均返回 `endingReached='none', endingLocked=false`。
- **影响范围**：坏结局不可逆性可被无上下文克隆或篡改 `plotFlags` 破坏；反之伪造单个 `flag_v12_ending_corruption` 也可在 `v12Corruption=0` 时制造坏结局。
- **是否历史遗留**：部分遗留（`3A3-2` 收紧 `shatter_origin` 实证时，对 `corruption_ending` 仅做了 `plotFlag` 级别校验）。
- **建议后续处理方式**：为坏结局建立持久化的不可逆锁定证据（结合 `flag_v12_ending_corruption`、不可逆锁状态与 `v12Corruption >= 100` 交叉核验，且在 `shatterOriginVerified === false` 时绝不允许普通克隆撤销既有坏结局锁）。

#### `3A4-AUD-P1-05`｜`resolveVolume12Ending` 坏结局阈值（95 + 仅限 Ch7）与基准（全图在线 100 立即触发）冲突
- **严重等级**：P1
- **具体文件与函数**：`src/game/systems/volume12System.ts` (`V12_CORRUPTION_BAD_ENDING_THRESHOLD:90`, `resolveVolume12Ending:4129-4151`)
- **复现条件**：在 Ch1–Ch6（如 `xii_m01`）处于 `v12Corruption === 100` 时调用 `resolveVolume12Ending(state, 'seal_darkness')`（E02）；或在 Ch7 处于 `95..99.9` 时手点结局按钮。
- **生产代码证据**：`inCh7` 仅包含 `xii_m22/23/24` 且阈值为 `>= 95`。
- **对应测试证据**：E02 实测 `xii_m01` + `v12Corruption=100` 调用 `resolveVolume12Ending(s, 'seal_darkness')` 返回 `ok: true, ending: 'seal_darkness'`。
- **影响范围**：同一侵蚀值在不同地图/不同入口出现截然相反的结局判定，破坏状态机一致性。
- **是否历史遗留**：是（`Stage XII-MAP-01` 早期设计口径遗留）。
- **建议后续处理方式**：统一收口坏结局阈值为 `100`（或在文档/代码中明确 Ch7 95 预警与全图 100 强制不可逆坏结局的层级关系），禁止任何地图在 `v12Corruption >= 100` 时结算为 `seal_darkness`。

### P2（3 项边界数值、迁移与回归覆盖缺陷）

#### `3A4-AUD-P2-01`｜异常侵蚀值 `NaN` / `Infinity` / 负数在读档与运行时处理不一致且可引发 `NaN` 污染
- **严重等级**：P2
- **具体文件与函数**：`src/game/systems/volume12System.ts` (`cloneVolume12State:1840`, `settleV12CorruptionExposure:3438-3448`, `purifyV12CorruptionSafely:3460`)
- **复现条件**：输入 `v12Corruption = Infinity / NaN / -50` 或 `purifyV12CorruptionSafely(s, NaN)`（E19）。
- **生产代码证据**：`Number(Infinity) || 0` 为 `Infinity`，`Math.min(100, Infinity)` 得 `100`（静默拉满）；运行时 `settleV12CorruptionExposure` 未用 `Number.isFinite` 清洗 `start` 且未对 `< 0` 钳制。
- **对应测试证据**：E19 实测 `clone(Infinity)=100`、`settle(NaN)=NaN`、`settleOffline(Infinity)=Infinity`、`settle(-50)=-49.2`、`purify(NaN)=NaN`。
- **影响范围**：异常数据或篡改存档可导致运行时 `v12Corruption` 永久 `NaN` 或意外跳满 `100`（若未来接入 100 坏结局则误杀正常存档）。
- **是否历史遗留**：是。
- **建议后续处理方式**：抽离统一 `sanitizeV12CorruptionValue(raw)`（非有限数统一安全归 `0`，有限数钳制 `[0, 100]`），在 `cloneVolume12State`、`settleV12CorruptionExposure`、`purify*` 入口统一调用。

#### `3A4-AUD-P2-02`｜仅含 `endingReached='fall_ominous'` 而缺 `plotFlag` 的历史旧档迁移时被清零
- **严重等级**：P2
- **具体文件与函数**：`src/game/systems/volume12System.ts` (`convergeV12EndingsFromContext:1501-1503, 1518`)
- **复现条件**：历史旧档仅有 `volume12.endingReached = 'fall_ominous'`，未写入 `flag_v12_ending_fall_ominous`（E17）。
- **生产代码证据**：`convergeV12EndingsFromContext` 未检查 `src.endingReached === 'fall_ominous'`，仅看 `plotFlags`。
- **对应测试证据**：E17 实测无 flag 旧档经 `parseSaveJson` 后变为 `endingReached='none', endingLocked=false`。
- **影响范围**：极早期未写 plotFlag 的坏结局旧档迁移后丢失坏结局锁。
- **是否历史遗留**：是。
- **建议后续处理方式**：在 `3A4` 实施阶段确认早期版本是否存在无 flag 的 `fall_ominous` 存档，若需兼容则在无 `shatterOriginVerified` 前提下将其保守迁移为 `corruption_ending` 并补写 `flag_v12_ending_corruption`。

#### `3A4-AUD-P2-03`｜缺少 3A4 关键边界自动化回归测试，且旧测试固化了 `0.75` 与 `Ch7 >= 95` 旧断言
- **严重等级**：P2
- **具体文件与函数**：`src/game/stage_xii_map_01.test.ts:480, 488` 及全部 `stage_xii_*.test.ts`
- **复现条件**：检视全仓测试文件覆盖率。
- **生产代码证据 / 测试证据**：全仓无 E01–E05、E08–E09、E16（无 evidence / 丢 flag）、E19、E20 的专项回归用例；`stage_xii_map_01.test.ts:480` 断言 `<= 0.75`。
- **影响范围**：回归盲区。
- **是否历史遗留**：是（3A4 尚未实施）。
- **建议后续处理方式**：在 `Stage XII-BATCH3-3A4` 实施时新增独立 `stage_xii_batch3_3a4.test.ts` 覆盖全部 E01–E20 场景，并按新基准同步更新旧测试中的 `0.75`/`95` 夹具断言。

### P3（2 项 UI 文案与可观测性维护项）

#### `3A4-AUD-P3-01`｜UI 文案与类型注释沿用旧 `Ch7 >= 95` 口径，且 `OfflineReport` 缺少 V12 侵蚀摘要
- **严重等级**：P3
- **具体文件与函数**：`src/components/Volume12View.tsx:367`、`src/game/types.ts:3903`、`src/game/systems/offlineSystem.ts:1178-1195`
- **说明**：V11 在 `OfflineReport` 中提供 `v11CorruptionSummary`（起止值展示），而 V12 离线侵蚀静默结算未在离线战报中提示，且 UI 说明文字仍为“仅第七篇主动临界态 ≥95 触发堕入不祥坏结局”。建议随 3A4 实施同步更新文案与离线摘要。

#### `3A4-AUD-P3-02`｜审计环境 Node 18 限制与未覆盖项记录
- **严重等级**：P3
- **具体文件与函数**：构建环境（Node `v18.20.4` vs `rolldown`）
- **说明**：详见第 2.2 节未覆盖范围声明；不构成源码缺陷，建议后续实施与复审在 Node ≥ 20.12 环境运行 `npx vite build`。

---

## 11. 与 3A3-2-R1 结局状态机交叉验证结果

经逐项核验 `volume12System.ts`（`convergeV12EndingsFromContext`、`reconcileV12AuthorityProgress`、`resolveVolume12Ending`、`checkV12CopperCoffinLordUnlock`）及实测 E14–E18 与既有 `stage_xii_batch3_3a3_2_r1.test.ts`（8/8 PASS）：
1. **`seal_darkness → shatter_origin` 单向升级**：✅ 完好保留，未被破坏。
2. **`shatter_origin` 优先于冲突 `corruption_ending` / `fall_ominous`**：✅ 完好保留（实证完备的真结局在读档/对账/迁移中绝对胜出并剥离残留坏结局标记，不撤销铜棺之主挑战资格）。
3. **无真结局实证时的冲突收敛**：✅ 完好保留（实测 E18 收敛为不可逆 `corruption_ending`，`copperCoffinLordPrereqUnlocked = false`）。
4. **潜在交叉风险（需 3A4 实施时严守）**：未来在在线 `tickGame` 新增 `v12Corruption >= 100` 触发 `corruption_ending` 时，**必须前置校验 `normalizeV12EndingType(v12.endingReached) !== 'shatter_origin'`**，确保已达成真结局的存档即使在线侵蚀升至 100 也绝不被覆盖为坏结局。

---

## 12. 测试执行记录及历史失败对照

| 检查项 | 实际执行命令 | 实测结果 | 与 `3A3-2-R1` 基线对照 |
| :--- | :--- | :--- | :--- |
| 第十二卷全套测试 | `node --import tsx --test src/game/stage_xii_*.test.ts` | **12 suites / 149 tests / 149 pass / 0 fail / 0 skipped** | 与 `Stage-XII-BATCH3-3A3-2-R1.md` 完全一致（0 回归） |
| TypeScript 类型检查 | `npx tsc --noEmit` | **0 errors (PASS)** | 与基线完全一致 |
| 生产构建 | `npx vite build` | **环境不兼容退出 (exit 1)**：Node `v18.20.4` 缺 `node:util.styleText`（`rolldown` 需 Node ≥ 20.12） | 基线报告在 Node 20+ 下通过；非源码问题 |
| E01–E20 边界实证 | `npx tsx /tmp/audit_3a4_verify*.ts`（已清理） | **8 PASS / 3 PARTIAL / 9 FAIL**（详见第 9 节矩阵） | 新增只读边界实证，暴露 5 项 P1 与 3 项 P2 |
| 全量 `npm test` 对照 | —（参照 `Stage-XII-BATCH3-3A3-2-R1.md` 第四节） | 基线记录：405 tests / 378 pass / 27 fail（全为第 18 阶段历史数值基线失败，0 新增） | 0 源码改动，无新增失败 |

---

## 13. 最终审计结论

**审计结论：`FAIL`**

- **原因摘要**：虽然 `3A3-2-R1` 的真结局优先规则、离线 `60` 封顶保护、以及带 `evidence` 路径下的 JSON/WDCS1/Mod 迁移基本到位，但侵蚀系统核心设计基准仍存在 **5 项 P1 阻断缺陷**（在线侵蚀 `100` 未在权威结算链触发不可逆坏结局且可净蚀逃避、抗蚀上限仍为 `0.75` 且缺失境界被动抗蚀、离线/首帧/后台切回缺少时间戳单调去重存在双算、坏结局锁仅绑单一 `plotFlag` 导致无 `evidence` 克隆可抹除锁、`resolveVolume12Ending` 仍沿用 `Ch7 >= 95` 旧口径）以及 **3 项 P2 缺陷**（`NaN`/`Infinity`/负数处理漏洞、无 flag `fall_ominous` 旧档清零、测试覆盖不足）。

---

## 14. 下一阶段建议（`Stage XII-BATCH3-3A4` 最小化实施任务书建议）

建议立项独立实施批次 **`Stage XII-BATCH3-3A4｜侵蚀抗性 0.85、在线 100 不可逆坏结局与离线首帧单调去重闭环`**（严格不改动 P0–P10 规则、XII-24 11 条件与 `3A3-2-R1` 真结局优先规则）：
1. **抗蚀重构（修复 `P1-02`）**：在 `volume12WorldData.ts` 落地 R29 各阶境界被动抗蚀，将 `V12_CORRUPTION_RESIST_CAP` 调整为 `0.85`，并在 `getV12CorruptionResistance` 中统一计算 `min(0.85, passive + active)`，在线与离线共享。
2. **在线侵蚀 100 原子坏结局闭环（修复 `P1-01`, `P1-05`）**：在 `settleV12CorruptionExposure`（在线分支）与 `tickGame` 接入 `v12Corruption >= 100`（避让已证实 `shatter_origin`）即刻触发不可逆 `corruption_ending`，同步锁定 `endingLocked`、写 `flag_v12_ending_corruption` 并中止战斗/活动；统一 `resolveVolume12Ending` 口径，并对已锁 `corruption_ending` 封堵 `purify*` 与违规推进入口。
3. **离线/首帧/后台时间戳单调去重（修复 `P1-03`）**：让 `v12CorruptionLastSettledAt` 真正参与时间区间消费与单调校验；离线结算透传统一 `now` 并在首帧及重复调用时拒绝重复消费同一时间窗；`App.tsx` 在 `document.hidden` 时暂停 10Hz 主循环杜绝后台与切回双算。
4. **异常值归一化与坏结局存档防篡改（修复 `P1-04`, `P2-01`, `P2-02`）**：新增 `sanitizeV12CorruptionValue` 彻底阻断 `Infinity → 100` 与 `NaN` 污染；加固 `cloneVolume12State` / `convergeV12EndingsFromContext` 使坏结局不可被无 `evidence` 克隆或删 flag 撤销，同时保持 `shatter_origin` 最高优先级与无 flag `fall_ominous` 旧档安全兼容。
5. **E01–E20 完整自动化回归（修复 `P2-03`, `P3-01`）**：新增 `src/game/stage_xii_batch3_3a4.test.ts` 覆盖全部 E01–E20 边界，同步更新 `Volume12View.tsx` 文案与 `stage_xii_map_01.test.ts` 旧 `0.75/95` 断言。
