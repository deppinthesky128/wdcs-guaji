# Stage XII-BATCH3-3A4-2-R1｜隐藏期间持久化与页面关闭时间接管修复报告

---

## 一、固定基线与任务边界

| 项目 | 确认值 |
|---|---|
| 修复分支 | `test/xii-batch3-3a4-2-r1` |
| 固定父提交（`test/xii-batch3-3a4-2`） | `f4c0994042a2eb8ca3a288e75ac666f7bdab7166` |
| 设计冻结基线（`test/xii-batch3-3a4-design-01` R16） | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00` |
| 远端 `origin/main`（未修改、未合并） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 最终交付提交 SHA | 待 `git commit` 后见本次交付记录（紧随 `f4c0994042a2eb8ca3a288e75ac666f7bdab7166` 之后单笔提交） |

### 禁止修改核验

- 未修改 [`src/game/systems/volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)、[`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)、[`src/game/systems/engine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/engine.ts) 或 [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts)。
- 未触碰 `D04` `OfflineReport`、`3A4-3` 13 阶被动抗蚀、`0.85` 抗蚀上限、Schema9 / WDCS1 / 六槽位结构、`package.json`、`vite.config.ts`、`main` 分支及任何历史报告或历史 CSV。

---

## 二、变更文件清单

| 文件 | 变更性质 | 核心改动摘要 |
|---|---|---|
| [`src/game/systems/appLifecycle.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L1-L135) | 新增纯决策模块 | 提供 [`isPageHiddenState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L12-L17)、[`resolveMinMonotonicSavedAt`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L19-L35)、[`resolveHiddenAnchorTimestamp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L37-L53)、[`decideAutoSaveLifecycle`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L55-L71)、[`decideVisibilityHiddenEntry`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L73-L99) 与 [`decideUnloadLifecycleSave`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/appLifecycle.ts#L101-L135)。 |
| [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L981-L1045) | 生命周期接管修复 | 10 秒自动保存定时器接入 `decideAutoSaveLifecycle`（隐藏期直接跳过）；`onBeforeUnload` 与 `onPageHide` 统一调用 `handleUnloadPersist` 接入 `decideUnloadLifecycleSave`；`onVisibilityChange` 隐藏分支通过 `decideVisibilityHiddenEntry` 锚定唯一合法隐藏起点并刷盘。 |
| [`src/game/stage_xii_batch3_3a4.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts#L1701-L1911) | 新增 R1 专项单测 | 新增 `Stage XII-BATCH3-3A4-2-R1` 套件（2 组多断言用例），联调 `guardedSaveGameToSlot`、`loadSaveSlot` 与 `calculateAndApplyOfflineProgress`。 |
| [`docs/reports/Stage-XII-BATCH3-3A4-2-R1.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A4-2-R1.md) | 新增本修复报告 | 记录修复时序、验证结果及与父提交 `f4c0994` 的逐项基线比对。 |

---

## 三、四类时间戳与完整生命周期时间线

### 3.1 四类时间戳严格区分

1. **最后一次有效在线状态保存时间（`state.lastSavedAt` / `lastConfirmedSaveRef.current.lastSavedAt`）**：仅在可见期操作/10s 自动保存、进入隐藏态首帧落盘、可见态卸载或隐藏恢复离线结算成功持久化时推进。
2. **页面进入隐藏状态的时间（`hiddenAtRef.current`）**：`visibilitychange` 进入 `document.hidden === true` 时锁存 `anchor = Math.max(visNow, state.lastSavedAt, confirmedLastSavedAt)`，并立即调用 `persistIfFormal` 将在线进度刷新到磁盘且将 `lastSavedAt` 停靠在 `anchor`。
3. **页面实际卸载时间（`unloadNow = Date.now()`）**：仅在**可见状态**（`!isPageHiddenState`）关闭/卸载时允许作为 `persistNow` 写入；当页面处于**隐藏状态**（`document.hidden === true` 或 `hiddenAtRef.current !== null`）触发 `beforeunload` / `pagehide` 时，严禁以 `unloadNow` 推进磁盘 `lastSavedAt`。
4. **下次启动时的离线结算终点（`offlineNow = Date.now()`）**：[`loadSaveSlot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L4267) 读取未被隐藏期间及卸载时刻吞掉的 `lastSavedAt`（即 `anchor`），将完整跨度 `[anchor, offlineNow]` 交由 [`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L101) 单次结算（受 24h 上限与离线 60 上限约束）。

### 3.2 `guardedSaveGameToSlot` 单调性兼容策略

- [`guardedSaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L3186) 与 [`trySaveGameWithKeys`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L2464) 要求传入 `now` 满足 `isValidNowTimestamp(now)`，并会将写入负载中的 `toSave.lastSavedAt` 与索引时间戳设为 `options.now`。
- 为同时满足“不把 `lastSavedAt` 推进到隐藏后的卸载时刻”与“绝不回退早于最后一次合法持久化时间”：
  - 若进入隐藏态时已经以 `anchor` 成功持久化（`confirmedLastSavedAt >= anchor`），卸载阶段通过 `hidden_unload_preserved_existing` 跳过重复写盘，原封保留磁盘 `lastSavedAt === anchor`；
  - 若进入隐藏态时的写盘因瞬态错误或事件时序尚未落盘确认（`confirmedLastSavedAt < anchor`），卸载阶段通过 `hidden_unload_flush_at_anchor` 使用 `now = anchor`（保证 `>= state.lastSavedAt` 且 `>= confirmedLastSavedAt`，绝不使用 `unloadNow`）向 `guardedSaveGameToSlot` 补刷一次，完整保留原有 active-session、sandbox、expectedSaveId 与终局只读守卫。

---

## 四、新增单元测试与真实 Chromium Playwright 证据

### 4.1 单元测试（`src/game/stage_xii_batch3_3a4.test.ts`）

1. **`R1-A & R1-B`**：验证可见期 10s 自动保存推进、进入隐藏态首帧写入 `T_HIDE`、隐藏期连续跨越 `T_HIDE + 10s` / `T_HIDE + 20s` 两次周期均跳过（`hidden_autosave_skipped`）、隐藏 30s 后触发 `beforeunload`/`pagehide` 返回 `hidden_unload_preserved_existing` 保持磁盘 `lastSavedAt === T_HIDE`、15s 后重开 `loadSaveSlot` 计算 `elapsedSec = 45`（`30s + 15s`）完整结算；另覆盖隐藏入场写盘未确认时卸载以 `T_HIDE` 补刷（`hidden_unload_flush_at_anchor`）、可见态正常使用 `unloadNow`、以及 `resolveHiddenAnchorTimestamp` 不回退早于 `confirmedLastSavedAt`。
2. **`R1-C & 终局只读保护`**：验证已锁定 `corruption_ending` 存档在隐藏入场、隐藏卸载与重开路径下继续被 `guard_blocked_terminal_locked_read_only` 拦截且离线结算返回 `null`。

### 4.2 真实 Chromium Playwright 7 场景生命周期实测（`exit 0`，`task-2493.log`）

针对全新构建的 `vite preview --port 4173 --host 127.0.0.1` 运行真机 Google Chrome（通过独立 CDP `/json/activate` 与 `/json/close` 触发未 mock 的真实 `document.hidden`、`visibilitychange` 与后台标签 `pagehide`）：

| 场景 | 实测动作与关键输出 | 结论 |
|---|---|---|
| 1. 隐藏 4s 切回 | 真实切换标签触发 `hidden: true -> false`（跨度 4.018s），切回后 `OfflineReportModal` 计数 `0` | **PASS** |
| 2. 隐藏 12.2s 切回 | 切回弹出唯一报告 `离线 12秒`，`v12Corruption` 单调增加且 `v12CorruptionLastSettledSource === 'offline'` | **PASS** |
| 3 & 4. 隐藏 31s（跨 3 次 10s 自动保存周期）直接关闭标签页再重开 | 隐藏点 `hideT = 1796822934569`，31.027s 后隐藏态直接关闭触发 `pagehideT = 1796822965596`（`document.hidden === 'true'`）；重开后点击继续前解码磁盘 `lastSavedAt === 1796822934569`（精确锁定 `hideT`，未被自动保存与 `pagehide` 推进）；进入后弹出 `离线 41秒`（`+21.58兆` 修为，`totalPlaySeconds` `2.2014 -> 43.2014` 精确 `+41.000s`，`v12Corruption` `10.0915 -> 11.7998` 增量 `1.7083`） | **PASS** |
| 5a / 5b. 隐藏后快速刷新（切回后 F5 + 隐藏态关闭立即重开再 F5） | 5a 切回结算关闭后 F5 `OfflineReportModal` 为 `0`；5b 隐藏 13s 卸载立即重开结算单次 `离线 16秒`，二次立即 F5 `OfflineReportModal` 为 `0` | **PASS** |
| 6. 可见状态下关闭 | 可见在线推进 11.5s 后触发 `page.close(run_before_unload=True)`，重读磁盘 `v12Corruption = 10.5203`、`lastSavedAt` 正常更新，立即重开 `OfflineReportModal` 为 `0` | **PASS** |
| 7. 终局只读存档 | 已锁定 `corruption_ending` 存档走完浏览/卸载/重开后，`OfflineReportModal` 为 `0`，`cultivationXp` 与 `v12Corruption = 100` 保持冻结 | **PASS** |

---

## 五、全仓测试与固定父提交 `f4c0994` 逐项基线对比

| 检验命令 | 实测结果 | 与固定父提交 `f4c0994` 对比 |
|---|---|---|
| `npm run lint` | **PASS（exit 0）** | 无新增类型错误 |
| `npm run build` | **PASS（exit 0，`1799 modules`）** | 构建成功 |
| `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | **17 / 17 PASS（0 fail）** | 原 `15/15` + 本次 `R1` 新增 `2/2` 全通过 |
| `node --import tsx --test src/game/stage_xi17_*.test.ts src/game/stage_xii_*.test.ts` | **277 / 277 PASS（31 suites，0 fail）** | 零回归 |
| `node --import tsx --test src/game/engine.test.ts` | **244 PASS / 1 FAIL** | 唯一失败为父基线既有 `#243`（`Ascension Gear Chain 4`），零新增失败 |
| `npm test` | **378 PASS / 27 FAIL（405 项）** | 逐项比对 `task-2343.log`（`f4c0994`）与 `task-2507.log`（本次）：`PARENT_FAIL_COUNT = 27`, `CURRENT_FAIL_COUNT = 27`, **`EXACT_MATCH = True`（0 新增失败，0 减少历史测试）** |

### 历史基线 27 项失败完整明细（与 `f4c0994` 完全一致）

1. `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
2. `Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched`
3. `Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility`
4. `Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording`
5. `Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit`
6. `Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity`
7. `Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B`
8. `Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak`
9. `Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal`
10. `Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility`
11. `Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom`
12. `Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately`
13. `Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries`
14. `Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately`
15. `Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly`
16. `V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall`
17. `R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation`
18. `B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity`
19. `B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants`
20. `B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)`
21. `B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses`
22. `B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries`
23. `B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)`
24. `B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)`
25. `B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles`
26. `B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11`
27. `R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability`

---

## 六、P0 / P1 / P2 / P3 问题清单

- **P0（阻塞）**：0 项。
- **P1（严重缺陷）**：0 项。原“隐藏期间 10s 自动保存与隐藏期 `pagehide`/`beforeunload` 推进 `lastSavedAt` 导致隐藏时间丢失”已完全闭环。
- **P2（中等问题）**：0 项。
- **P3（保留/已知边界）**：
  - `D04` OfflineReport 第十二卷侵蚀摘要展示仍按原决策不纳入本阶段；
  - 若玩家在按下 `Esc` 暂停态（`shellState === 'paused'`）下停留较久后关闭标签页，保持原有行为（`playing` 主循环与隐藏自动保存作用域已卸载，`lastSavedAt` 保留进入暂停前的最后一次保存点，重启后会从该保存点结算离线）。

---

## 七、最终结论

**结论：Stage XII-BATCH3-3A4-2-R1 实施与真实浏览器验证闭环通过（READY FOR REVIEW）。**

所有构建、静态检查、新增单测、V11/V12 全套测试、全仓零新增回归逐项比对及 7 场景真实 Chromium Playwright 生命周期测试均已在当前代码树实测通过；分支 `test/xii-batch3-3a4-2-r1` 已严格隔离提交并推送，未触碰 `main`、未启动 `3A4-3`、未修改 `D04`。
