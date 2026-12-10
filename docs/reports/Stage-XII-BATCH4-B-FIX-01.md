# Stage XII-BATCH4-B-FIX-01｜十祖旧分类隔离与终局窗口计时安全修复报告

## 一、基本信息与 Git 基线

| 项 | 值 |
|---|---|
| 仓库 | `https://github.com/deppinthesky128/wdcs-guaji` |
| 固定父分支 / SHA | `test/xii-batch4-b` / `d021ff0e73f929aa21d79184b3ea6d1fe46ef7ce`（含实施提交 `2f9f484` 与补丁归档 `d021ff0`） |
| 历史全量对比父基线 | `test/xii-batch4-a` / `3c616e4fcc5f4e604c7e25f558d67141a12366fd` |
| 独立修复分支 | `test/xii-batch4-b-fix-01`（隔离 worktree：`/home/antigravity/wdcs-batch4-b`） |
| `main` 基线状态 | `/home/antigravity/deppinthesky128/wdcs-guaji` 处于 `main`（`c795116671eca35e4986c8c38813f89dac7d8079`），完全干净、未修改、未合并 |
| 运行环境 | Linux x64 / Node.js `v22.23.5` / npm `12.2.2` |
| 历史文件保护 | `docs/reports/Stage-XII-BATCH4-B.md`、`Stage-XII-BATCH4-B.patch`、全量历史审计报告及 45 份 Stage 18.3 CSV 均完整保留未修改 |

### 修改与新增文件清单及统计

`4 files changed, 380 insertions(+), 47 deletions(-)`（加上本独立修复报告）：

| 类型 | 文件路径 | 行变更统计 | 修复职责 |
|---|---|---:|---|
| 修改 | `src/game/data/volume12WorldData.ts` | `+19 / -20`（`39` 行） | 移除十祖 10 席 `bossCategory: 'jidao'`，全部配置 `excludeFromBossCategory: true`，保留 `v12BossCategory: 'v12_ancestor'`，全数移除 `mat_beyond_jidao_spark` 掉落 |
| 修改 | `src/game/systems/volume12System.ts` | `+62 / -14`（`76` 行） | ① `advanceAltarBreakWindow` 两段式窗口关闭前/后冷却扣减及 `1e-6` 子步长边界归零修复；② 新增 `V12_WINDOW_MAX_CREDIBLE_CLOCK_MS` 与 `sanitizeV12WindowLastTickAt`；③ `reconcileV12AuthorityProgress` 与 `sanitizeV12AltarAndAncestors` 接入时钟上限校验 |
| 修改 | `src/game/systems/offlineSystem.ts` | `+11 / -6`（`17` 行） | 在离线计算 `v12UnconsumedWindowSec` 前按 `strictNowCeiling: true` 执行 `sanitizeV12WindowLastTickAt`；未来或非法水位线统一归一化为 `null`，禁止跳过已逝离线时间 |
| 修改 | `src/game/stage_xii_batch4_b.test.ts` | `+288 / -7`（`295` 行） | 修正 `B4B-01` 错误旧分类断言；新增 `B4B-FIX01`、`B4B-FIX02`（A–E）、`B4B-FIX03` 专项测试 |
| 新增 | `docs/reports/Stage-XII-BATCH4-B-FIX-01.md` | 本文件 | 本次定向修复与全量验证独立报告 |

---

## 二、三项定向缺陷修复详情

### FIX-01：十祖旧分类隔离（`src/game/data/volume12WorldData.ts`）

- **问题根因**：
  1. `v12_boss_ancestor_01_gaoyang` 至 `v12_boss_ancestor_10_kuihuang` 仍残留 `bossCategory: 'jidao'`，导致 `resolveBossCategory` 将十祖误归入旧 `jidao` 分类并参与旧突破计数及 `mat_boss_jidao_marrow` 必掉，且若仅删除 `bossCategory` 而不加 `excludeFromBossCategory: true`，由于 `xii_m23` 地图 `recommendedRealmIndex === 29`，`resolveBossCategory` 第 4 优先级还会回落到 `MOD_REALM_BOSS_CATEGORY_MAP[29] = 'xiandi'`。
  2. 十祖 10 席均携带旧超脱材料 `mat_beyond_jidao_spark` 掉落。
- **修复内容**：
  1. 对十祖全部 10 席移除 `bossCategory: 'jidao'` 并全部设置 `excludeFromBossCategory: true`，保留 `v12BossCategory: 'v12_ancestor'`，彻底令 `resolveBossCategory` 返回 `undefined`，阻断 `recordBossCategoryKill`、`migrateBossCategoryKillsFromCodex`、`getBreakthroughBossSourcesForCategory` 与在线/离线/图鉴道髓路径污染。
  2. 对十祖 #01–#09 清空旧 `mat_beyond_jidao_spark` 掉落（`drops: []`），对第 #10 席 `v12_boss_ancestor_10_kuihuang` 删除 `mat_beyond_jidao_spark` 仅保留既有装备掉落 `eq_v12_t3_ancestor_crown_armor`。
  3. 完整保留十祖既有 HP/ATK/DEF/攻速/阶段阈值/技能与第十二卷胜利凭证链（`v12AncestorVictoryEvents`、`ancestorsTracker`、`onDefeatPlotFlags`），未触及旧 `JIDAO_TIER`、`BEYOND_JIDAO_TIER` 或 `endgameBossData.ts`。

### FIX-02：破源窗口关闭后的剩余冷却时间（`src/game/systems/volume12System.ts`）

- **问题根因**：
  1. 原 `advanceAltarBreakWindow` 先用完整 `dt` 扣减冷却，再在触发关闭后无条件设置 `Math.max(cd, 5)`，导致跨关闭边界的大跨度推进（如离线 12s 跨越剩余 5s 窗口）丢失了关闭后剩余 7s 对 5s 反制冷却的正常消耗。
  2. 在 `advanceGame` 按 `0.2s / 0.2s / 0.1s` 多子步推进时，`0.1 - 0.09999999999999998 = 2e-17` 曾因小于直接数值比较而在 `else` 分支内 `.toFixed(4)` 舍入为 `0`，从而漏触发 `windowClosedThisTick`（本次 FIX-02 实测 Case E 独立暴露并一并彻底修复）。
- **修复内容**：
  - 采用基于 `roundedNextWindow = rawNextWindow <= 1e-6 ? 0 : Number(rawNextWindow.toFixed(4))` 的严格两段式时间拆分：
    - 窗口未闭合（`roundedNextWindow > 0`）：直接推进 `sourceBreakWindowSec = roundedNextWindow` 与 `windowReopenCooldownSec`；
    - 窗口在本步长内闭合（`prevWindowSec > 0 && roundedNextWindow <= 0`）：前 `timeUntilClose = prevWindowSec` 先结算原冷却得到 `cooldownAtClose`，触发**单次**关闭反制后置入 `cooldownAfterCloseFloor = Math.max(cooldownAtClose, 5)`，再使用关闭后剩余时长 `postCloseDt = max(0, safeDt - timeUntilClose)` 扣减得到精确 `nextCooldownSec = max(0, cooldownAfterCloseFloor - postCloseDt)`；
    - 仅执行一次反制扣血、一次节点 +10% 修复（不复活已毁节点）、一次高原意识 +15% 反制盾，且不触及 `sageReopenUsedCount`。

### FIX-03：`windowLastTickAt` 未来时间戳防护（`volume12System.ts`、`offlineSystem.ts`）

- **问题根因**：
  - 原 `sanitizeV12AltarAndAncestors` 仅检查 `windowLastTickAt > 0` 且有限，未结合 `now` / `settlementNow` 或合理上限校验；若存档携带 `settlementNow + 1h`、`settlementNow + 24h` 或极大未来时间戳，`settlementNow - v12WinPrevWatermark` 为负并归零，导致离线窗口被永久跳过而冻结。
- **修复内容**：
  1. 新增 `V12_WINDOW_MAX_CREDIBLE_CLOCK_MS = 4_102_444_800_000`（UTC 2100-01-01）与 `sanitizeV12WindowLastTickAt(rawTs, options)`，拒绝 `NaN`、`Infinity`、`<= 0`、非数值、超出 2100 年及超出可信参考时间的水位线，统一归一化为 `null`（**绝不覆盖成当前 `now` 以免掩盖已逝窗口时间**）。
  2. `sanitizeV12AltarAndAncestors` 与 `reconcileV12AuthorityProgress` 接入 `evidence.now` 校验（5 分钟 `V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS` 容差，`saveSystem.ts` `parseSaveJson` 已传递 `now` 至 `cloneVolume12State`）。
  3. `offlineSystem.ts` 在计算 `v12UnconsumedWindowSec` 前，对 `state.volume12.altarFinalBattle.windowLastTickAt` 以 `{ now: settlementNow, strictNowCeiling: true }` 严厉校验，任何 `> settlementNow` 的未来或损坏水位线即时清为 `null`，按真实 `durationSec` 消耗并回写 `settlementNow`，保持同时间重放幂等。

---

## 三、FIX-01 / FIX-02 / FIX-03 专项验证结果

| 用例 ID | 验证目标 | 实际测试行为 | 结果 |
|---|---|---|---:|
| `B4B-01`（重写） | 十祖独立分类 & 禁旧掉落 | 校验 10 席均有 `v12BossCategory === 'v12_ancestor'`、`excludeFromBossCategory === true`、`bossCategory === undefined`、`resolveBossCategory === undefined`、零 `mat_beyond_jidao_spark`、3 阶段与独立技能完整 | PASS |
| `B4B-FIX01` | 实际击杀与奖励链路隔离 | 校验 `getBreakthroughBossSourcesForCategory(..., 'jidao')` 不含十祖；通过在线 `tickCombat`（#01/#10）及离线 `calculateAndApplyOfflineProgress`（#02）实杀后：`v12AncestorVictoryEvents` 正常生成，而 `bossCategoryKills.jidao === 0`、`xiandi === 0`、无 `mat_beyond_jidao_spark` 与 `mat_boss_jidao_marrow` 掉落 | PASS |
| `B4B-FIX02` (A–E) | 关闭后冷却消耗与帧模拟一致 | A（5s+12s离线->cd=0）、B（5s+7s->cd=3；8s+10s离线->cd=3）、C（5s+3s->win=2/无反制）、D（0s,cd4+2s->cd=2）、E（22×0.5s 连续 `advanceGame` 经 `tickCombat` vs 单次 11s 离线，窗口/冷却/节点/反制计数/生命 `currentHp` 全一致） | PASS |
| `B4B-FIX03` | 未来/非法 `windowLastTickAt` 防护 | 覆盖合法历史时间戳往返、`settlementNow + 1h`、`+ 24h`、`9e15`、`NaN`、`Infinity`、`-500`、字符串；验证加载与离线均不被冻结，推进后回写 `settlementNow` 且同时间戳重放零重复反制 | PASS |

---

## 四、全套回归与父基线对照

### 4.1 构建与测试执行汇总

| 验证项 | 命令 | 退出码 | 结果 |
|---|---|---:|---|
| TypeScript 检查 | `npm run lint` | 0 | PASS |
| 生产构建 | `npm run build` | 0 | PASS（1800 modules，`9.87s`） |
| Batch4-B（含 FIX-01/02/03）专项 | `node --import tsx --test --test-reporter=spec src/game/stage_xii_batch4_b.test.ts` | 0 | **15 / 0 / 15 PASS** |
| 第十二卷全套专项 | `node --import tsx --test src/game/stage_xii_*.test.ts` | 0 | **219 / 0 / 219 PASS**（22 suites） |
| 第十一卷 XI.17 跨卷专项 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | 0 | **111 / 0 / 111 PASS**（16 suites） |
| 存档安全回归 | `npm run test:save-safety` | 0 | **17 / 0 / 17 PASS**（2 suites） |
| 历史 CSV 完整性 | `npm run test:historical-baselines` | 0 | **1 / 0 / 1 PASS**（45 份 Stage 18.3 CSV 完好） |
| 全量测试 | `npm test` | 1 | **378 pass / 27 fail / 405 total**（2 suites） |

### 4.2 与固定父基线（`3c616e4`）逐项失败对照

- 对比基线：`/tmp/batch4a_npm_test.log`（来自 `/home/antigravity/wdcs-batch4-a`，SHA `3c616e4fcc5f4e604c7e25f558d67141a12366fd`，`378 pass / 27 fail / 405 total`）与本次全量结果 `/tmp/batch4b_fix01_npm_test.log`（`378 pass / 27 fail / 405 total`）。
- 使用 `diff -u` 提取并排序全部 `^not ok ` 失败测试名逐项比对，输出 **`ZERO_DIFF_EXACT_MATCH`**：**新增失败数 `0`**，全部 27 项失败与固定父基线既有历史失败集合 100% 重合。

---

## 五、最终结论与状态证明

- **最终结论**：**PASS**
  - 十祖旧 `jidao` 分类与 `mat_beyond_jidao_spark` 掉落已全部清除，第十二卷独立分类及胜利凭证链完整；
  - 破源窗口闭合前/后冷却消耗与连续多子步浮点边界完全修复，真实 `advanceGame` / `tickCombat` 与离线单次推进严格一致；
  - 未来或非法 `windowLastTickAt` 全链路可被安全清洗并正常推进离线倒计时，且不破坏同时间戳幂等性；
  - 全部专项、存档安全、历史 CSV 与构建均通过，全量测试零新增失败。
- **分支与干净状态证明**：修改仅提交至 `test/xii-batch4-b-fix-01`，`main` 保持在 `c795116671eca35e4986c8c38813f89dac7d8079` 且完全干净、未合并、未改动。
