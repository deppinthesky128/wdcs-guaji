# Stage 18.3-B-1-V2 测试报告（Test Report）

## 一、执行命令与构建/测试实测记录

以下均为最后一次全量运行（未再修改任何代码或测试）的实测命令与结果：

| 命令 | 退出码 | 结果摘要 | 耗时 |
|---|---:|---|---:|
| `npm test` | `0` | **263 / 263 PASS**（0 fail, 0 skipped, 0 cancelled；含 256 项历史测试 + 7 项 V2 测试） | `64,216.45 ms` |
| `npm run lint` | `0` | `tsc --noEmit` 零报错 | 并入同批完成 |
| `npx tsc --noEmit` | `0` | 全仓 TypeScript 类型校验通过 | 并入同批完成 |
| `npm run build` | `0` | `vite build` 打包 `1766` modules 成功（产出 `dist/index.html`、`dist/assets/*`） | `2.26 s` |

---

## 二、测试套覆盖分布（263 项）

- **历史回归测试（1–256，100% 保留未改）**：
  - `src/game/engine.test.ts`
  - `src/game/globalBalance.test.ts`
  - `src/game/stage18Audit.test.ts`
  - `src/game/stage18_3a.test.ts`
  - `src/game/stage18_3b1.test.ts`
- **新增 Stage 18.3-B-1-V2 测试（257–263，[`src/game/stage18_3b1_v2.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2.test.ts)）**：
  1. **Test 257（Negative Probe）**：校验从 R00 启用 Mod 会真实停在 `R2->R3 bandit_chief`（`realmIndex <= 3`），不跳过校准机制。
  2. **Test 258（Tasks A & B）**：校验原版毕业 `P0` 满足 `r27Legal=true`、属性点完全对齐合法预算、`leakedR28Items/Bosses/Talents` 全空。
  3. **Test 259（Task C）**：校验 `P1` 完成 V1–V10 官方入口、跨越堤坝锚点（`flag_v10_dam_step_7_anchored`）、并正式突破至 `R28:准仙帝`。
  4. **Test 260（Task D）**：校验 `P2` 解锁太虚仙门（贡献 `>= 3000`）、激活 1 级火麒麟宠、推进鲲鹏至 4 阶且第 5 阶保持封印、官方商店称号 + `equipTitle()` 生效，且非 `PRE_P0` 阶段零失败事件。
  5. **Test 261（Task E）**：校验 B1-2 三件套通过 `startCraftingActivity + advanceGame` 在线成功锻造并于 `P2` 装备，`mat_quasidi_origin_stone` 仅在 `P2` 获取，且 `R29` 装备在 R28 被穿戴门禁阻止。
  6. **Test 262（Tasks F & G）**：校验 Q1–Q10 严格按前置顺序解锁与击败（10/10 胜，`0.35s–1.40s`），`P0..P7` 8 份快照完整且全阶段严格满足属性点上限不变式。
  7. **Test 263（Tasks H & I）**：校验 10/10 在线与离线结果 `MATCH`，10/10 过程一致定级为 `OUTCOME_ONLY`，并成功导出全部 7 份 CSV 至 `docs/reports/`。

---

## 三、Q1–Q10 实测战斗与一致性明细表

数据全部直接源自 [`STAGE18_3B1_V2_BOSS_RESULTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_BOSS_RESULTS.csv)、[`STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv) 及 [`STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv)：

| 阶段 | 首领 ID | 战前 HP | 战前 ATK | 战前 DEF | 在线结果 / TTK | 出手/受击 | 耗药(在/离) | 结果一致性 | 过程定级 |
|---|---|---:|---:|---:|---|---:|---:|---|---|
| `Q1` | `end_quasidi_1` | `5.41e+23` | `2.12e+23` | `5.09e+23` | 胜 / `0.70s` | 2 / 1 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q2` | `end_quasidi_2` | `5.41e+23` | `2.14e+23` | `5.09e+23` | 胜 / `0.35s` | 1 / 0 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q3` | `end_quasidi_3` | `5.41e+23` | `2.14e+23` | `5.09e+23` | 胜 / `0.35s` | 1 / 0 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q4` | `end_quasidi_4` | `5.78e+23` | `2.23e+23` | `5.46e+23` | 胜 / `0.35s` | 1 / 0 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q5` | `end_quasidi_5` | `5.78e+23` | `2.23e+23` | `5.46e+23` | 胜 / `0.35s` | 1 / 0 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q6` | `end_quasidi_6` | `5.78e+23` | `2.23e+23` | `5.46e+23` | 胜 / `1.40s` | 4 / 2 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q7` | `end_quasidi_7` | `5.78e+23` | `2.23e+23` | `5.46e+23` | 胜 / `1.40s` | 4 / 2 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q8` | `end_quasidi_8` | `5.78e+23` | `2.23e+23` | `5.46e+23` | 胜 / `1.05s` | 3 / 1 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q9` | `end_quasidi_9` | `5.78e+23` | `2.23e+23` | `5.46e+23` | 胜 / `1.40s` | 4 / 2 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |
| `Q10` | `end_quasidi_10` | `5.78e+23` | `2.25e+23` | `5.46e+23` | 胜 / `1.05s` | 3 / 1 | 0 / 0 | `MATCH` | `OUTCOME_ONLY` |

---

## 四、7 份 CSV 导出文件清单

| 文件名 | 总行数（含表头） | 审计用途 |
|---|---:|---|
| `STAGE18_3B1_V2_PROGRESSION_EVENTS.csv` | 9,656 | 全部事件与前后状态哈希、正式系统入口审计 |
| `STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv` | 9 | `P0..P7` 8 个关键阶段完整角色快照 |
| `STAGE18_3B1_V2_RESOURCE_LEDGER.csv` | 21,147 | 材料/经验/修为/丹药/装备/称号/天赋/货币流水台账 |
| `STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv` | 4 | B1-2 三件套在线锻造、材料来源及穿戴闭环 |
| `STAGE18_3B1_V2_BOSS_RESULTS.csv` | 11 | Q1–Q10 战前面板、TTK、命中、掉落与新天赋解锁记录 |
| `STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv` | 11 | Q1–Q10 在线/离线胜负与撤退结果对齐 |
| `STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv` | 11 | Q1–Q10 在线细粒度过程指标与离线遥测缺口对照 |
