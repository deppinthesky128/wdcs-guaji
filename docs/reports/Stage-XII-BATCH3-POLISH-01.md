# Stage XII-BATCH3-POLISH-01｜终局只读状态 UI 视觉对齐验收报告

## 一、基本信息与 Git 基线

- **仓库**：`https://github.com/deppinthesky128/wdcs-guaji`
- **实施分支**：`test/xii-batch3-polish-01`
- **固定父提交（Batch3 集成审计基线）**：`5900cb9ff3c82f13a5b7464c1eb5da5092c8cf60`
- **源码基线**：`f3a97a757e701801cc870b61392933217adda9d6`
- **3A4-4-R3-R1 修复基线**：`c01c04c52ff31a75ead5dbd263bcbdd217cfecf0`
- **`origin/main`（未修改）**：`c795116671eca35e4986c8c38813f89dac7d8079`
- **执行环境**：Linux / Node.js `v22.23.5` / npm `12.2.2`（隔离 worktree `/home/antigravity/wdcs-polish-01`，使用 `npm install --no-package-lock --legacy-peer-deps` 安装依赖）
- **任务定位**：仅关闭 `Stage XII-BATCH3-INTEGRATION-AUDIT-01` 遗留的 `3A4-4-P2-01`，未修改任何领域系统、持久化系统、权限判定函数、R16 冻结规则、依赖配置或历史报告/CSV。

---

## 二、修改文件与差异规模

相对固定父提交 `5900cb9ff3c82f13a5b7464c1eb5da5092c8cf60` 的源码修改仅限于 2 个 UI 组件、1 个新增专项 UI 测试文件及本报告：

| 文件 | 变更类型 | 差异规模 | 说明 |
|---|---|---:|---|
| `src/components/Volume12View.tsx` | 修改 | `+109 / -23` | 复用既有 `writeAccess` 派生 `isTerminalReadOnly`，为 8 类写操作按钮补齐原生 `disabled`、视觉禁用样式与点击守卫 |
| `src/components/TitleScreen.tsx` | 修改 | `+23 / -9` | `!isSixSlotMode` 旧版单槽兼容分支依据 `effectiveIsTerminalReadOnlyView` / `isTerminalLockedSaveStatus(effectiveStatus)` 隐藏「重开江湖」并阻断 `confirmNew`，保留「继续修行」只读入口 |
| `src/game/stage_xii_batch3_polish_01.test.ts` | 新增 | `+530` | P2-01 专项 UI 对齐与防误触回归测试（4 项测试） |
| `docs/reports/Stage-XII-BATCH3-POLISH-01.md` | 新增 | `+149` | 独立验收报告 |

> 核验确认：未触碰 `volume12System.ts`、`saveSystem.ts`、`daoTreeSystem.ts`、`App.tsx`、`package.json`、`package-lock.json`、任何历史报告或 Stage 18.x CSV；主工作区 `/home/antigravity/deppinthesky128/wdcs-guaji` 保持干净并停留在 `main`。

---

## 三、P2-01 两部分修复说明

### A. `src/components/Volume12View.tsx` 终局只读按钮视觉禁用

1. 直接复用组件既有的权威只读判定 `const writeAccess = checkGlobalSaveWriteAccess(state, getDeterministicStateNow(state), '第十二卷');`，新增派生布尔量 `const isTerminalReadOnly = !writeAccess.allowed;`，不引入任何第二套终局状态推断逻辑。
2. 对以下 8 类写操作按钮（覆盖进行中与非进行中两个祭坛分支）全部添加原生 HTML `disabled` 属性、降对比度/禁鼠标/去 hover 视觉样式（`opacity-50 cursor-not-allowed`，移除了 `hover:`），并在 `onClick` 中增加 `if (isTerminalReadOnly) return;` 防御守卫：
   - 免费静心净蚀（`-40`）
   - 清源稳神丹（`-40`）
   - 净世莲心露（`-65`）
   - XII-24 祭坛节点攻击（保留原有 `!remaining` 节点碎裂禁用条件：`disabled={!remaining || isTerminalReadOnly}`）
   - 安全撤回祭坛外围
   - XII-24 主动触发最终战（路线 A·强攻破源、路线 B·借先贤之力）
   - 结算结局①·暂封黑暗（激活战斗分支与未激活分支）
   - 结算真结局②·永久破源（激活战斗分支与未激活分支）
3. 未锁定普通存档下按钮样式、文案与原有业务禁用条件（如碎裂节点仍保持禁用）完全保持不变；只读信息面板与查看入口不受影响。

### B. `src/components/TitleScreen.tsx` 旧版单槽兼容分支对齐

1. 在 `!isSixSlotMode` 旧版单槽兼容分支中，直接复用已有权威状态 `effectiveIsTerminalReadOnlyView`（`effectiveStatus === 'TERMINAL_LOCKED_WITH_STATE'`）与 `isTerminalLockedSaveStatus(effectiveStatus)`：
   - 终局全局只读状态时隐藏「重开江湖」按钮，并在其点击保护中也拒绝进入 `confirmNew`。
   - 将原 `effectiveHasSave && !confirmNew` 条件收敛为 `effectiveHasSave && (!confirmNew || effectiveIsTerminalReadOnlyView || isTerminalLockedSaveStatus(effectiveStatus))`，确保即使存在任何异常状态残留也无法进入「覆盖存档并开启」确认表单。
   - 保留「继续修行」只读进入入口，并展示只读提示横幅（`data-testid="legacy-terminal-readonly-banner"`）。
   - 保留 `handleKey` 中对 `confirmNew: effectiveIsTerminalReadOnlyView ? false : confirmNew` 的已有约束，键盘回车/空格仅映射为 `continue`。
2. 六槽位模式（`isSixSlotMode`）与普通未锁定存档下「继续修行」「重开江湖」「重置此槽位」及空槽新建独立存档的既有行为完全保持不变。

---

## 四、UI 测试结果与禁用防回调/兼容性证据

### 4.1 专项 UI 测试（`src/game/stage_xii_batch3_polish_01.test.ts`）

| 测试项 | 验证内容 | 结果 |
|---|---|---|
| Test 1 | `Volume12View` 普通存档：3 项净蚀、触发最终战、两分支结局结算、完整节点攻击与撤回均保持可用，碎裂节点（`nodesRemaining[1]=false`）继续原生禁用且不触发回调 | PASS |
| Test 2 | `Volume12View` 终局锁定存档：通过真实 `tickGame` 触发 `corruption_ending` 锁及冲突只读锁覆盖全部分支，确认 8 类按钮全部具备原生 `disabled=""`、`opacity-50`、`cursor-not-allowed`、无 `hover:`，且遍历 React `<button>` 树直接调用 `onClick` 后回调计数严格为 `0` | PASS |
| Test 3 | `TitleScreen` 旧版单槽兼容分支：普通存档（`VALID`）同时显示「继续修行」与「重开江湖」；终局锁定存档（`TERMINAL_LOCKED_WITH_STATE`）保留「继续修行」并可用，彻底隐藏「重开江湖」与「覆盖存档并开启」，且异常终局状态（`TERMINAL_LOCKED_NO_RECOVERABLE_STATE`、`EVIDENCE_CONFLICT_OR_UNVERIFIABLE`）无重开/放弃按钮 | PASS |
| Test 4 | `TitleScreen` 六槽位模式：普通槽保留「继续修行」与「重置此槽位」；终局锁定槽保留可用「只读查看存档（终局锁定）」、隐藏「重置此槽位」；空槽位保留「在存档 3 新建存档」；`resetSlotCalls === 0` | PASS |

### 4.2 禁用按钮不触发回调的直接证据

- HTML 服务端渲染快照校验：`renderToStaticMarkup` 输出中所有 8 类写按钮在锁定态下均输出真实原生 `disabled=""` 属性（非纯 CSS 模拟禁用）。
- React 元素树与回调防穿透校验：在 Test 2 中收集全部禁用按钮 React 元素，逐一断言 `btn.props.disabled === true` 并直接调用 `btn.props.onClick?.()`，6 组写回调（`onPurifyCorruption`、`onUsePurifyPill`、`onAttackAltarNode`、`onRetreatAltarBattle`、`onTriggerAltarBattle`、`onResolveEnding`）总触发次数 `totalCallbacks === 0`。

---

## 五、全量验证命令与结果明细

以下全部命令均在最终代码定稿后于 `/home/antigravity/wdcs-polish-01`（Node `v22.23.5`，npm `12.2.2`）真实执行：

| 验证项目 | 实际执行命令 | 退出码 | 结果 |
|---|---|---:|---|
| TypeScript 类型检查 | `npm run lint` | `0` | PASS（0 错误） |
| 新增 UI 对齐专项 | `node --import tsx --test src/game/stage_xii_batch3_polish_01.test.ts` | `0` | 4 pass / 0 fail |
| 第十二卷全套专项（17 个文件） | `node --import tsx --test src/game/stage_xii_*.test.ts` | `0` | 20 suites / 200 pass / 0 fail |
| 存档安全与六槽专项 | `npm run test:save-safety` | `0` | 2 suites / 17 pass / 0 fail |
| 历史基线完整性检查 | `npm run test:historical-baselines` | `0` | 1 pass / 0 fail |
| 生产构建（Node 22 + Vite 8.4.2） | `npm run build` | `0` | PASS（4.26s，1800 modules；产物 `dist/index.html` 1.55 kB、`dist/assets/index-BXMcL-uz.css` 154.18 kB、`dist/assets/index-DyM9sZe9.js` 4,873.13 kB） |
| 全量测试脚本 | `npm test` | `1` | 405 tests：378 pass / 27 fail（与固定父基线逐项完全一致，零新增失败） |

---

## 六、全量测试与固定父基线逐项对照

将本次 `npm test` 输出与固定父基线（`5900cb9ff3c82f13a5b7464c1eb5da5092c8cf60` / `f3a97a757e701801cc870b61392933217adda9d6`）同环境跑测结果逐项比对：

- **通过集合一致性**：`base_ok = 363` vs `new_ok = 363`（顶层用例序列 `same_ok = True`，含 2 个嵌套 suite 共计 378 pass）。
- **失败集合一致性**：`base_fail = 27` vs `new_fail = 27`（逐项名称完全一致：`same_fail = True`），**零新增失败**。

全部 27 项历史基线失败列表（均与本 UI 修复无关，属于既知 Stage 18.x / R4-GATE-06 历史基线问题）：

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

## 七、问题统计

- **本次关闭**：`3A4-4-P2-01`（CLOSED）
- **新增 P0**：`0`
- **新增 P1**：`0`
- **新增 P2**：`0`
- **新增 P3**：`0`
- **既有保留/延期项（按范围边界未修改）**：
  - `3A4-4-P3-01`：`shellState === 'paused'` 切后台生命周期边界（P3，不阻断）。
  - `D04` 延期项：`OfflineReport` 第十二卷侵蚀摘要按既定决策保持延期。
  - 环境工程观察：仓库无 `package-lock.json`，Node 22 需使用 `--legacy-peer-deps` 安装依赖。

---

## 八、最终裁定

**PASS**

`3A4-4-P2-01` 两部分已按窄范围 UI 视觉对齐要求完整落地并验证通过；普通存档与六槽位模式功能未受损；底层全局只读守卫、权威状态机与持久化机制完全未修改；`npm run lint`、UI 新增专项（4/4）、第十二卷全套专项（200/200）、`test:save-safety`（17/17）、`test:historical-baselines`（1/1）及 `npm run build` 均通过，全量 `npm test` 相对固定父基线零新增失败。
