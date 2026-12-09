# Stage XII-BATCH3-3A4-2｜离线结算幂等、时间窗口去重与在线/离线接管实施报告

---

## A. 任务边界与固定基线声明

| 基线项目 | 确认值 |
|---|---|
| 实施分支 | `test/xii-batch3-3a4-2` |
| 固定父提交（`test/xii-batch3-3a4-1-r1`） | `ac5687d676d0d6883a3c24364ff9381e4a016a27` |
| 设计冻结提交（`test/xii-batch3-3a4-design-01` R16） | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` |
| 远端 `origin/main`（未修改、未合并） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 运行环境 | Linux x64 / Node `v22.23.5` / Playwright `1.65.2` + Google Chrome |

### 严格禁止项核验

- 未开始 `3A4-3`（13 阶被动抗蚀、抗蚀上限 `0.85` 及 `src/game/data/volume12WorldData.ts`、抗蚀 UI 文案均未修改）。
- 未修改 `D04`（`OfflineReport` 类型与 `src/components/Modals.tsx` 保持不变）。
- 未修改 `package.json`、`vite.config.ts`、`main` 分支，以及 `DESIGN-01` / `R1`–`R16` / `3A4-1` / `3A4-1-R1` 等任何历史报告或历史 CSV。
- 未削弱或删除既有断言；唯一修复的历史测试仅是将 `src/game/stage_xii_map_01.test.ts` 中 6 次循环共用同毫秒 `Date.now()` 调整为每步推进 `simNow += 500`，使测试的模拟墙钟语义与真实步长一致。

---

## B. `3A4-2-A` 至 `3A4-2-F` 六工作包实施与修改清单

| 文件 | 工作包 | 关键改动摘要 |
|---|---|---|
| [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3946-L3951) | `3A4-2-A` | 在 `Volume12State` 增加诊断字段 `v12CorruptionLastSettledSource?: 'online' \| 'offline' \| null`；`OfflineReport` 保持不变。 |
| [`src/game/systems/volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L178-L182) | `3A4-2-A` | `createDefaultVolume12State` 初始化 `v12CorruptionLastSettledSource: null`；`cloneVolume12State` 安全克隆并兼容缺省该字段的旧档；`enterVolume12` 移除进入时对 `v12CorruptionLastSettledAt = effectiveNow` 的预写入（不再提前消费时间）；`settleV12CorruptionExposure` 支持 `timeMode?: 'wall_clock' \| 'simulated'`，对 `v12CorruptionLastSettledAt` 强制执行单调 `Math.max(prevWatermark, settledAtTs)` 并仅在水位线被当前结算推进/平齐时记录 `v12CorruptionLastSettledSource`。 |
| [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L101-L185) | `3A4-2-B` / `3A4-2-E` / `3A4-2-F` | `calculateAndApplyOfflineProgress` 接收 `options.windowStartAt?: number`：显式窗口模式下校验 `0 <= windowStart <= settlementNow`，先与 `offlineMeta.lastSettledAt` 求交裁剪未消费起点，再独立检查剩余 `< 10s` 最小门槛（不通过返回 `null` 且零状态写入）并按 `MAX_OFFLINE_SECONDS`（24h）截断；预捕获 `initialMapId`、`v12ExposureMapId`、`v12ExposureSec`（采集取 `action.reqMapId ?? initialMapId` 与 `effectiveGatherSec`，战斗取 `combatActivity.mapId` 与撤退场景 `combatActualExposureSec`）；对 V12 侵蚀水位线按 `v12PrevWatermark` 裁剪未消费秒数 `v12UnconsumedSec`；仅当处于 V12 地图且 `v12UnconsumedSec > 0` 时调用 `settleV12CorruptionExposure(..., { isOffline: true, now: settlementNow })`；最后单调更新 `offlineMeta.lastSettledAt = Math.max(prevMetaAt, settlementNow)`。 |
| [`src/game/systems/engine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts#L265-L405) | `3A4-2-C` | `advanceGame` 与 `tickGame` 保持必填 `now: number` 并新增 `timeMode?: 'wall_clock' \| 'simulated'`（默认 `'wall_clock'`）及内部预算传递 `_v12FrameBudgetSec`；`'wall_clock'` 模式下依据 `v12CorruptionLastSettledAt` 严格去重（`options.now <= v12LastAt` 时本帧 V12 增量为 `0`，`options.now > v12LastAt` 时按 `(options.now - v12LastAt) / 1000 * safeSpeed` 封顶并在 `advanceGame` 多个子步中分摊）；`'simulated'` 模式下保留每步全额 `dt` 与 `Date.now` 零依赖，兼容确定性压测与多步循环。 |
| [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L845-L1165) | `3A4-2-D` / `3A4-2-F` | 新增 `pendingOfflineWindowStartRef` 与共享 `mainLoopLastTimeRef`；登录结算显式传入 `{ now: offlineNow, windowStartAt }`，若 `report === null` 不写盘不弹窗，结算后重置 `mainLoopLastTimeRef.current = performance.now()`；10Hz 主循环首行加入 `if (typeof document !== 'undefined' && document.hidden) return;` 真实停表；`visibilitychange` 隐藏时单次锁存 `hiddenAtRef` 并重置 `mainLoopLastTimeRef`，切回 `>= 10s` 时传入 `{ now: visNow, windowStartAt: hiddenAt }` 并在结算/落盘前后刷新 `mainLoopLastTimeRef`，切槽激活与退出均清理全部时间基准 ref；磁盘持久化失败时仅保留当前会话内存水位线幂等并暴露写盘告警，不破坏磁盘原始基准。 |
| [`src/game/stage_xii_map_01.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts#L601-L607) | `3A4-2-C` | 6 次 `advanceGame` 线上循环按真实步长递进 `simNow += 500`，避免单毫秒重入触发墙钟首帧去重。 |
| [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts#L1296-L1693) | `3A4-2-A`..`F` | 新增 `3A4-2` 全部 6 组专项单元与集成测试，覆盖 `A`–`F`、`R1-FIX-02` 及 `E08`–`E13`。 |

---

## C. 水位线与时间接管契约表

| 机制/状态 | 唯一数据源 / 职责 | 单调与接管规则 |
|---|---|---|
| `v12CorruptionLastSettledAt` | 第十二卷已结算侵蚀的最晚 Unix ms 时间戳 | `enterVolume12` 不再写入；仅在 `settleV12CorruptionExposure` 内单调更新为 `Math.max(prevWatermark, settledAtTs)`。 |
| `v12CorruptionLastSettledSource` | 最近一次推动 V12 水位线的来源（`'online' \| 'offline' \| null`） | 只作诊断用途，不参与侵蚀数值、窗口判定或坏结局锁判定；旧档缺省按 `null` 兼容加载。 |
| `offlineMeta.lastSettledAt` | 全局离线窗口已消费的最晚 Unix ms 水位线 | 非 V12 地图离线成功时只推进 `offlineMeta.lastSettledAt`，绝不消费 `v12CorruptionLastSettledAt`。 |
| `pendingOfflineWindowStartRef` & `hiddenAtRef` | 登录 / `visibilitychange` 隐退起点传递 | 作为 `calculateAndApplyOfflineProgress(..., { now, windowStartAt })` 显式窗口起点；切回清除 `hiddenAtRef`，切槽重置全部 ref。 |
| `mainLoopLastTimeRef` | 10Hz 在线主循环 `performance.now()` 基准 | `document.hidden === true` 时主循环立即 `return`；隐藏、切回、离线结算前后及 `activateSlotSession`/`deactivateSlotSession` 均同步重置，消除切回瞬间的超大 `dt`。 |
| `engine.ts` `timeMode` | `'wall_clock'`（默认，生产在线去重） / `'simulated'`（确定性多步仿真） | 离线结算至 `T0` 后，`tickGame(state, dt, { now: T0 })` 返回 `0` V12 增量；`now = T0 + 500ms` 且 `dt = 1.0s` 时仅补算 `0.5s`；`simulated` 模式按每步 `dt` 全量推进且不依赖 `Date.now()`。 |

---

## D. 离线活动地图与实际暴露时长判定矩阵

| 起始活动 | 结算前捕获地图（`v12ExposureMapId`） | 实际暴露时长（`v12ExposureSec`） | 实测结果与水位线保护 |
|---|---|---|---|
| 战斗（普通 V12 / 多阶段 Boss 战败撤退） | `combatActivity.mapId` | 战败安全撤退时取 `combatActualExposureSec`（`< durationSec`），否则取 `durationSec` | 即使撤退落点为非 V12 安全区 `novice_village`，仍按原战斗区实际战斗时长结算，不漏算也不按满窗错算。 |
| 采集（`gathering`） | `action.reqMapId ?? initialMapId` | `effectiveGatherSec` | 从低侵蚀区（如 `xii_m01`）跨区挂高侵蚀采集（如 `gather_v12_demon_core_hunt` 所属 `xii_m14`）时，严格按采集点 `reqMapId` 结算。 |
| 静修 / 炼制 / 空闲 | 离线起点 `initialMapId` | `durationSec` | 位于 V12 按起始地图全窗（≤24h）结算；位于非 V12 安全区则跳过 V12 结算且不推进 V12 水位线。 |
| `XII-24 原初终极祭坛` 决战目标 | 离线代打拦截并转静修 | 按离线安全兜底逻辑执行且永不触发坏结局 | `E13` 验证起点 `99` 经 `3600s` 离线后保持 `99`，`kills === 0`，无 `badEndingEvidence`。 |
| 已锁定 `corruption_ending` 存档 | 全局只读门禁前置拦截 | `0`（直接返回 `null`） | 经验、侵蚀值、水位线与档案全部保持冻结。 |

---

## E. `R1-FIX-02` 窗口幂等与持久化失败保护链路

1. **完全相同窗口重放**：`[W0, W0 + 180s]` 结算后，任意时刻以相同 `{ windowStartAt: W0, now: W0 + 180_000 }` 再次调用返回 `null`，状态零变动。
2. **部分重叠窗口**：先结算 `[W0, W0 + 120s]`，再传入 `[W0 + 60s, W0 + 240s]`，自动按 `effectiveStart = Math.max(W0 + 60s, W0 + 120s) = W0 + 120s` 裁剪，仅消费剩余 `120s`。
3. **连续无重叠窗口**：`[W0, W0 + 60s]` 接 `[W0 + 60s, W0 + 120s]`，完整消费 `60s + 60s = 120s`。
4. **独立 `< 10s` 门槛与非法时间**：裁剪后未消费长度 `< 10s`、`now < windowStartAt`、`NaN` 均返回 `null` 且不修改 `offlineMeta` 与 `v12Corruption`。
5. **持久化失败保护（`0 -> X`、绝不 `0 -> X -> 2X`）**：写入 `wdcs_save_slot_1` 失败时，当前会话内存水位线已前进故同窗口重放返回 `null`；页面刷新重读未更新的原磁盘档（仍为 `0`）时，新会话仅重新计算同一窗口一次（结果为 `X` 而非 `2X`）。

---

## F. 构建与全量测试实测结果

### F.1 静态检查、构建与单测汇总

| 验证命令 | 覆盖范围 | 实测结果 | 备注 |
|---|---|---|---|
| `npm run lint` | 全工程 `tsc --noEmit` | **PASS（exit 0）** | 零类型错误 |
| `npm run build` | `vite build` 生产构建 | **PASS（exit 0）** | `1798 modules`，3.22s 完成 |
| `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | `3A4-1`（9 项）+ `3A4-2`（6 项） | **15 / 15 PASS（0 fail）** | `task-2333.log` |
| `node --import tsx --test src/game/stage_xi17_*.test.ts src/game/stage_xii_*.test.ts` | 第十一卷 & 第十二卷全套测试 | **275 / 275 PASS（0 fail）** | `30 suites`，`task-2333.log` |
| `node --import tsx --test src/game/engine.test.ts` | 核心引擎历史测试 | **244 / 245 PASS（1 fail）** | 唯一 fail 为基线既有 `#243 Ascension Gear Chain 4` |
| `npm test` | 全仓测试套件（`405` 项） | **378 PASS / 27 FAIL** | Python 逐项比对 `task-2106.log` 与 `task-2343.log` 失败清单：`BASELINE_FAIL_COUNT: 27`, `CURRENT_FAIL_COUNT: 27`, `EXACT_MATCH: True`（**0 新增回归**） |

### F.2 真实 Chromium Playwright `E20` 端到端实测

针对 `vite preview --port 4173 --host 127.0.0.1` 运行真机 Chrome（分离 CDP 会话通过原生标签切换 `/json/activate` 触发真实未模拟的 `document.hidden` 与 `visibilitychange` 事件），四组端到端场景全部通过（exit 0，`task-2420.log`）：

1. **短后台切回（4.0s `< 10s`）与长后台切回（12.2s `>= 10s`）**：
   - 4.0s 切至空白标签触发真实 `hidden: true -> false`，切回后 `OfflineReportModal` 弹窗计数为 `0`。
   - 12.2s 切离前水位线 `v12CorruptionLastSettledAt = 1796817365654`、`v12Corruption = 10.6652`、`totalPlaySeconds = 15.9301`；切回于 `t = 1796817386897` 弹出**唯一一份**报告 `离线 12秒`（`v12CorruptionLastSettledSource = 'offline'`），关闭报告后 `v12Corruption = 11.5413`（增量 `0.8761`）、`totalPlaySeconds = 36.9300`（水位线跨度 `21.243s`、游戏时长跨度 `21.000s`、折合速率 `2.475/min` 严格匹配 `xii_m18` 真实 `2.5/min` 倍率，证明切离期 10Hz 主循环真停表且切回首帧零双算）。
2. **快速 F5 刷新重入**：关闭报告后立即刷新重新进入同一存档，`OfflineReportModal` 计数 `0`。
3. **写盘失败保护**：在首次进入 65s 离线存档前拦截 `Storage.prototype.setItem`（针对 `wdcs_save_slot_1` 抛 `QuotaExceededError`），结算后磁盘仍安全留存原始 `v12Corruption = 10.0`；移除故障并刷新重登，仅正常补算单次 `离线 1分11秒`（无翻倍）。
4. **坏结局全局只读档案浏览器验证**：读取已锁定的 `corruption_ending` 存档，入口按钮正确显示 `只读查看存档（终局锁定）`，进入并静置 2s 不触发 `OfflineReportModal`，`cultivationXp` 与 `v12Corruption = 100` 均保持只读零变更。

---

## G. 边界说明与保留后续项

- `D04`（离线结算报告弹窗内展示 V12 侵蚀摘要）与 `3A4-3`（R29 13 阶 `+0.05` 被动抗蚀及 `0.85` 抗蚀上限）均严格未触碰，按计划留待后续独立批次处理。
- 浏览器 E20 验证脚本及桥接辅助文件均置于会话临时工作目录，未污染仓库源码与历史测试数据。

---

## H. Git 变更统计与交付检查声明

- 分支：`test/xii-batch3-3a4-2`（直系父提交 `ac5687d676d0d6883a3c24364ff9381e4a016a27`）
- 改动文件仅 8 个（含本交付报告）：
  - `src/App.tsx`
  - `src/game/types.ts`
  - `src/game/systems/volume12System.ts`
  - `src/game/systems/offlineSystem.ts`
  - `src/game/systems/engine.ts`
  - `src/game/stage_xii_batch3_3a4.test.ts`
  - `src/game/stage_xii_map_01.test.ts`
  - `docs/reports/Stage-XII-BATCH3-3A4-2.md`
- 本报告所列全部测试与浏览器数据均在当前代码状态下实测获得，未对源码之外的历史报告、CSV 或 `main` 分支做任何改写。
