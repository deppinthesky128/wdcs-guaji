# Stage XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE 验收报告

## 0. 结论与授权边界声明

- **阶段编号**：`Stage XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE`
- **GPT 裁决**：`PASS_WITH_MANDATORY_CLOSURE_ANCHORS`
- **授权范围**：`XIII_FINAL_01_R2_RESUME_FIX_01_CLOSURE_ONLY`（仅 D221、D222、D223 定向收口）
- **仓库与基线**：
  - Repository：`deppinthesky128/wdcs-guaji`
  - Parent Branch：`origin/test/xiii-final-01-r2-resume-fix-01`
  - Parent Commit：`46e6e2377e991428ad993dec518c0a1a49527092`
  - Parent Tree：`c9457ff3da3633693fc5e623975b8afb5b137b6e`
  - Target Branch：`test/xiii-final-01-r2-resume-fix-01-closure`
  - Protected `main`：`cdd3e45d1823ddfdbcb846e757aca241f2489aa6`（未修改、未建 PR、未强推、未打标签）
- **五项准入后标志位（严格保持 `false`，待 GPT 最终独立裁决）**：
  - `v13RuntimeVerified = false`
  - `fourLayerClosedLoopPassed = false`
  - `FINAL02Authorized = false`
  - `ReleaseAuthorized = false`
  - `MainModificationAuthorized = false`

## 1. WP-00 / WP-01 (D221)｜九大道试炼正式生产契约收口

1. **D221-A（D8 前置、DB/DT 唯一映射、61 Boss 不变、奖励单权威源）**：
   - 恢复 `ERR_V13_DAO_TRIAL_REQUIRES_D8` 硬门槛，`D0..D7` 全部拒绝，`D8+` 且满足前置条件时允许挑战；`V13DaoHallPage.tsx` 同步更新 D8 解锁提示与按钮状态。
   - 保留既有正式运行时 Boss ID `DT01..DT09` 与设计编号 `DB01..DB09` 一一映射，未新增重复 Boss，正式 Boss 总数严格保持 `61`。
   - `rewardService.ts` 导出唯一权威解析函数 `resolveV13BossRewardSpec(bossId)`，`daoTrialService.ts` 统一引用，首通 `360 dao_origin + 1 transcend_mark`、复刷 `120 dao_origin` 不再硬编码分叉。
2. **D221-B（真实玩家战斗构筑，零基准代理）**：
   - 移除 `V13_FROZEN_SEVEN_TIER_BENCHMARKS` 代理，`buildV13DaoTrialCombatProfile` 从真实 `hostState`（`computeDerivedStats`、功法、技能、装备、遗产、融合、域、策略）构建战斗面板；裸 R0 存档挑战失败，真实 V12 毕业存档按实际成长缩放。
   - `V13UiPreferencesState.autoAuthorityStrategyId` 严格对齐 D17 六项正式策略枚举（`SMART_BALANCED | EXTREME_OFFENSE | ETERNAL_DEFENSE | CAUSAL_COUNTER | TIME_STABILITY | CUSTOM`）。
3. **D221-C（WeakMap 防伪 + 槽位/修订/入口绑定 + 原子三写）**：
   - `startV13DaoTrialSession` / `executeV13DaoTrialEncounter` / `settleV13DaoTrialVictory` 绑定 `saveSlotId`、`stateRevision`、`entryMapId`（仅允许 `DAO_HALL | V13_DAO_HALL | XIII-01..32 | XIII-H01..H08`），拒绝跨槽/旧修订/伪造回执/重复消耗/离线/自动/测试夹具。
   - `txEngine.ts` 新增 `additionalPermanentClaims` 原子校验与落盘，确保 `bossFirstClear`、`questOneTime` 与 `clearedDaoTrials` 严格原子同步。
4. **D221-D（真实战斗时长单调 `time_range` 复刷守卫）**：
   - 复刷按真实战斗时长推进单调时间窗口，拒绝零耗时/同时间/伪造 `cycleKey`/刷 `txId` 重放；合法复刷按战斗时长后放行并授予 `120 dao_origin`（无每日硬上限）。

## 2. WP-02 (D222)｜存档证明完整性与容量边界收口

- 恢复 `V13_FORMAL_PAYMENT_LEDGER_LIMIT = 32`（保持 `V13_TX_REPLAY_LOG_LIMIT = 16`、`V13_REPEATABLE_RECENT_TX_WINDOW = 64`）。
- 规范 `A02` 压缩证明携带不可变版本标记 `av: 'A02'`；非标准证明保留完整 `costVec9`，缺失显式成本时 fail-closed 拒绝。
- `CLOSURE-D222-01` 专项测试覆盖全部 14 项永久证明/迁移/容量边界场景，容量分级 `196,608 / 235,930 / 256,902 / 262,144 B` 完整保留。

## 3. WP-03 (D223)｜原始执行证据、战斗矩阵与 B33/B34 三基线交替基准

- **D218 四个主线锚点 L1 全九资源**：`ANCHOR-01..04` 全部 `ok = true`（`d223_raw_evidence_and_combat_b33b34.json`）。
- **D173 非法 `eternal_longevity` 负向控制**：`eligible = false`。
- **战斗矩阵全量实测**：
  - 全量 2,562 矩阵：`2,562 / 2,562` 数值安全（`finiteSafe = true`），`0` 阶段跳过。
  - 隐藏 Boss 144 子集：`144 / 144` 数值安全且无跳过。
  - 世界 Boss 108 矩阵：108 组完整实测。
  - FB01 24 正式构筑（4 类 × 6 预设）：`24 / 24` 胜利且触达 P5；全部 6 套 `CURRENT_LEGAL_G6` 构筑 TTK 为 `[614, 619, 567, 543, 559, 567]` 秒，100% 落入 `[420, 660]` 秒区间。
- **历史正式 B33/B34 三基线 10 轮同环境交替基准**（`b33b34_three_baseline_10rounds.json`）：

| 基线 | Commit | 轮次 | B33 内部中位数 (ms) | B33 内部 P95 (ms) | B34 内部中位数 (ms) | B34 内部 P95 (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| `main` | `cdd3e45d1823ddfdbcb846e757aca241f2489aa6` | 10 | 1,614.9907 | 2,727.3237 | 300.7899 | 423.2951 |
| `parent` | `46e6e2377e991428ad993dec518c0a1a49527092` | 10 | 1,526.2973 | 2,033.5735 | 338.8370 | 672.5790 |
| `current` | `test/xiii-final-01-r2-resume-fix-01-closure` | 10 | **1,241.5777** | **2,048.7025** | **229.7370** | **563.6994** |

> 结论：`current` 在 B33 与 B34 内部实测中位数均优于 `main` 与 `parent`，零性能回退。

## 4. WP-04｜三类真实玩家长期运行（M13 毕业后连续 +365 天）

三类玩家从**完全相同**的第十二卷毕业原始 WDCS1 存档起点（`SHA-256 = d67826c9265e0a0c9b0744cac1c682841bcf9faeb86ba8ecc3c0b94cadb2dd00`）出发，零预注入、零夹具：

| 玩家类型 | 模拟总天数 | M13 毕业日 | 毕业后连续运行 | 完成动作 | 九大道试炼 | 结局数 | 里程碑 | 峰值 V13 字节 (硬上限 262,144 B) | 确定性缺陷 | 真实墙钟 (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `high_active` | 418 天 | 第 53 天 | +365 天 | 972 / 972 | 9 / 9 | 3 / 3 | 14 / 14 | 218,497 B (83.3%) | 0 | 100,994 |
| `standard` | 460 天 | 第 95 天 | +365 天 | 972 / 972 | 9 / 9 | 3 / 3 | 14 / 14 | 214,922 B (82.0%) | 0 | 43,915 |
| `casual` | 610 天 | 第 245 天 | +365 天 | 972 / 972 | 9 / 9 | 3 / 3 | 14 / 14 | 213,486 B (81.4%) | 0 | 19,652 |

所有三类玩家全量逐笔支付流水（`.jsonl`）、全量收入流水（`.jsonl`）、每日九资源余额与容量字节（`.csv`）、M00–M13 里程碑（`.json`）与终态 WDCS1 加密存档（`.txt`）均已归档至 `docs/audits/volume13/final-01-r2-resume-fix-01-closure/` 并纳入 `sha256_manifest.json`（共 25 个受审产物）。

## 5. WP-05｜全量回归、构建与真实浏览器 E2E

- `tsc --noEmit`：0 错误（Exit 0）
- `vite build`：生产构建成功（Exit 0）
- `npm run test:v13-closure`：**13 / 13 PASS**（0 fail）
- `npm run test:v13-gates`：**2,384 / 2,384 PASS**（0 fail）
- `npm run test:save-safety`：**17 / 17 PASS**（0 fail）
- `npm run test:historical-baselines`：**1 / 1 PASS**（0 fail）
- `stage18_5b.test.ts`：**3 / 3 PASS**（0 fail）
- Playwright 真实浏览器 E2E（Desktop `1440×900`、Mobile `390×844` 及全部 6 视口 + 刷新重入）：**6 / 6 PASS**（0 console errors, 0 page errors, 0 horizontal overflow）
