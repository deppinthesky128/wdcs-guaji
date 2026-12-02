# Stage 18.5-A｜最终验收与 Stage 18.5-B 决策报告（Final Acceptance Report）

- **审计阶段**：Stage 18.5-A｜真实玩家进程与地图数据一致性复核
- **仓库 / 分支**：`deppinthesky128/wdcs-guaji` @ `main`
- **基线核验**：本地 `HEAD = 8e3fea429de8bb6566b57e1b87ad4168dd4dc119` === 远程 `origin/main = 8e3fea429de8bb6566b57e1b87ad4168dd4dc119`
- **最终验收判定**：**PASS（满足全部 14 项强制验收条件）**

---

## 一、任务完成与未完成清单（对照任务书第 1–5 项核心任务与第 13 节验收标准）

### 已完成任务
1. **仓库基线与既有遗留文件保护**：确认 `HEAD === origin/main`；盘点全部 23 个 Stage 18.4 运行 `npm test` 遗留的 `STAGE18_3*.csv` 文件（全部保持原状未清理/未覆盖）；确认 `src/`、`package.json`、`tsconfig.json`、测试及历史 `.md` 报告零改动。
2. **任务一（`ISSUE-01` 重新审查）**：查明 D 类合成基准含 `全技能 Lv.99` + `全功法 Lv.100` + `51–106 门满参悟天赋`，证实默认起手为 Vanilla（`perfect_zhetian: false`）、死亡零惩罚、`wild_rabbit` 豁免及采集/炼丹零门槛成长。实测 `tickCombat` 下 `D_reachable` 亦可 27.2s 击败 `bandit_chief`，将 `ISSUE-01` 正式重分类为 **`SIMULATION_ARTIFACT`**（不改动任何前期数值）。
3. **任务二（全量 123 张地图元数据审计）**：确认 0 循环依赖、0 缺失前置、0 前置境界倒挂、0 `rec < min`；甄别 3 张缺 `minRealmIndex` 地图（2 张正当、1 张引发实质校准失误）。
4. **任务三（三大关键区域专项复核）**：
   - **R13 灵雾山脉**：确认类型为 `B（仅缺少元数据导致战力校准降为 R00）`，全库仅此 1 例。
   - **R16 百断山**：确认严格执行 `R15 锁 / R16 解 + 原 R17 校准基准 + worldLore/UI 一致`（PASS）。
   - **R18 鲲鹏巢与下界八域**：确认 `beihai_outer` → `kunpeng_core_zone` → `kunpeng_trial_sanctum` → 第二卷三主线 → `region_huang` / `region_huo` 全链无 R19 隐藏锁；专项实测确认 `kunpeng_nest` 为 `8e3fea4` 解死锁后留下的 R17 入口 vs R18 校准衔接冲突（`D17 + 道树` 仍被秒，维持 `P1`）。
5. **任务四（真实合法成长路径依赖图）**：输出 `R00–R06`、`R06–R12`、`R12–R18`、`百断山 R16`、`鲲鹏入八域 R18` 五条真实路径，区分“A 类时间积累期战力压力”与“B 类阻断”，确认无任何 B 类进程死锁。
6. **任务五（问题重分级与只读代码校验）**：完成全部相关问题重分级与 Stage 18.5-B 分流建议；运行 `npm run lint` 与 `npm run build` 验证零类型与打包错误。

### 未完成 / 明确标注 `NOT_VERIFIED` 项
- **E5 真实玩家线上长期行为统计与多日日志**：属 `NOT_VERIFIED`（沙盒只读审计无线上遥测流），已明确披露不得伪造 `E5`；
- **`npm test` 完整重跑（非遗漏，按第 10 节规则复用既有结果）**：基线 `8e3fea4` 上一阶段实测 365/365 全通过（耗时 255.66s，0 修改）；本阶段未执行代码修改且为避免冗余覆写 23 个追踪 CSV，仅在当前基线重跑了零副作用只读校验 `npm run lint` 与 `npm run build`（双双 exit code `0`）。

---

## 二、证据等级矩阵与重构问题清单

| 问题 / 复核对象 | 证据等级 | 新定级 / 状态 | 处理建议与是否进入 Stage 18.5-B |
|---|---|---|---|
| **ISSUE-02**：`spirit_mist_peaks` 缺 `minRealmIndex` 被校准至 R00 | `E1 / E3` | **`P1`**（`CONFIRMED`，类型 B） | **强烈建议进入 Stage 18.5-B**：在 `maps.ts:182` 补 `minRealmIndex: 13`（仅 1 行配置） |
| **ISSUE-03**：`kunpeng_nest` 入口 R17 vs 校准 R18（36.39× 断崖） | `E1 / E3` | **`P1`**（`CONFIRMED`，抗死锁后遗留衔接偏差） | **建议进入 Stage 18.5-B**：在 `globalBalanceData.ts:128` 为 R17 主线探索保留更平滑过渡（不退回 `minR=18` 防再锁死） |
| **ISSUE-01**：Stage 18.4 Mod ON R00–R06 模拟阵亡 | `E1 / E3 / E4` | **`SIMULATION_ARTIFACT`**（从 P0 降为 `P2 / CONDITIONAL` 观察） | **不进入前期数值修改**；仅待未来有 `E5` 真实玩家反馈再评估前期 Mod 节奏 |
| **ISSUE-13-A**：`novice_village` / `bamboo_forest` 缺 `minRealmIndex` | `E1` | **`INFO`**（合法开局区，默认 0） | 保持现状，无需修改 |
| **ISSUE-13-B**：7 条早期/V1 任务与 `TechniqueDefinition` 缺 `reqRealmIndex` | `E1` | **`P3`**（有运行时门控兜底） | 低优先工程清理，视排期在后续整洁提交顺带补全 |
| **R16 百断山规则** | `E1 / E2 / E3` | **`PASS`**（0 异常） | 严禁改动 R16 解锁与 R17 校准规则 |
| **R18 鲲鹏核心区与下界八域** | `E1 / E3` | **`PASS`**（青/雷/魔/玄保持 R19） | 维持现状 |

---

## 三、只读验证命令与零修改合规核验（E2 / E3）

| 检查项 | 执行命令 | 退出码 | 结果摘要 |
|---|---|---:|---|
| TypeScript 检查 | `npm run lint` (`tsc --noEmit`) | `0` | 0 错误（本阶段实时运行，未生成副产物） |
| Vite 生产构建 | `npm run build` | `0` | `1,770` 模块成功，`dist/assets/index-Ddn4s0MW.js 3,054.06 kB` (`2.50s`) |
| 全量自动化测试 | `npm test`（复用基线 `8e3fea4` 已跑全套证据） | `0` (Stage 18.4 实测) | `365/365 pass / 0 fail`；因 `src/`、`test` 均 0 修改，本阶段按第 10 节规则不再反复重跑耗时 256s 的 CSV 生成测试 |

- **改动次数核计**：
  - 生产代码（`src/`、构建/包配置）修改文件数：**0**
  - 测试代码（`src/**/*.test.ts`、`stage18_3b1_v2_runner.ts`）修改文件数：**0**
  - 历史审计报告（`docs/reports/STAGE18_*` 与 `docs/reports/stage18_4/*`）覆盖/修改数：**0**
  - Git `commit / push / merge / deploy / reset / checkout` 次数：**0**

---

## 四、23 个历史遗留 `STAGE18_3*.csv` 文件状态与 SHA-256 盘点表

均为 `tracked, M`（由 Stage 18.4 执行 `npm test` 自动生成/改写后留存工作区，本阶段**完整保留原状**）：

| # | 文件路径 | Git 状态 | 字节数 | SHA-256 | 是否 Stage 18.4 遗留 |
|---:|---|---|---:|---|---|
| 1 | `docs/reports/STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv` | `tracked, M` | 2977 | `5e64c033b1790fb6aa19bea62f75e4131b94c37ce97f08aadb684373f8cafcb0` | 是 |
| 2 | `docs/reports/STAGE18_3B1_V2_1_PET_GROWTH_RESULTS.csv` | `tracked, M` | 1002 | `47c9d76038cf8f8c66be5e4985ff1f4d4cb49822557cce7fe3a95a8dc9de4c77` | 是 |
| 3 | `docs/reports/STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv` | `tracked, M` | 344 | `dd8fa88b7b4d9eca3370b4724a17a4049621622b29b1c1061addbc5736f9034c` | 是 |
| 4 | `docs/reports/STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv` | `tracked, M` | 11103 | `e385246ebb11e5b11c2f514c9b97933e15c325a6735165f67b0768223d8efc40` | 是 |
| 5 | `docs/reports/STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv` | `tracked, M` | 1687 | `aefa301049175f3caf3cad9ba773f9c3f377b162df42f184144e53e3f4d04b9b` | 是 |
| 6 | `docs/reports/STAGE18_3B1_V2_BOSS_RESULTS.csv` | `tracked, M` | 7638 | `d64f46684b007936bb93e7d6febe9b3b9b003e5d1eaa20f0e15d3dbd0152218a` | 是 |
| 7 | `docs/reports/STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv` | `tracked, M` | 4562 | `d82b0cdd766d4e3729c0dd16e1da773d11f018a4cc17173bb4fea69bd4463ef2` | 是 |
| 8 | `docs/reports/STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv` | `tracked, M` | 2021 | `ac55c92eb22734ffc7fb17790f5ca429ce1233e5e7f03ee48a5a5bfccfbcdb3d` | 是 |
| 9 | `docs/reports/STAGE18_3B1_V2_PROGRESSION_EVENTS.csv` | `tracked, M` | 645759 | `663e7873504abaa23847cea912a20a090bdde9313cd3ccff849e67efe4208338` | 是 |
| 10 | `docs/reports/STAGE18_3B1_V2_RESOURCE_LEDGER.csv` | `tracked, M` | 1178225 | `e6869bc3acd4cfc09fb5ab8835c535f63b134f339b278210311293a5b072575e` | 是 |
| 11 | `docs/reports/STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv` | `tracked, M` | 8691 | `0d47702cc111891f37dfba1bef1441043440033eaedce0d9e11b1f49c5318815` | 是 |
| 12 | `docs/reports/STAGE18_3B3_1_MIGRATION_RESULTS.csv` | `tracked, M` | 5531 | `1bf54841c00c591a9e6f2be43b0080e2cb180e5d2e4590667c72b3dbe00c2f99` | 是 |
| 13 | `docs/reports/STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv` | `tracked, M` | 1303 | `66cda08ff6c0dc5645500fecc55fc45fbf9d4e3821e66949a8e7dd6bd3bfad75` | 是 |
| 14 | `docs/reports/STAGE18_3B3_2_CATCHUP_PERF_RESULTS.csv` | `tracked, M` | 967 | `d48b8bead84a5e9bc101566ba78c0da8f135f06555609fd38943ce01f6d0cbe8` | 是 |
| 15 | `docs/reports/STAGE18_3B3_2_CURVE_MILESTONES.csv` | `tracked, M` | 2392 | `80747b46223b86319eee796c04016a246b2d35a39cfdda30cfb1689125c25100` | 是 |
| 16 | `docs/reports/STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv` | `tracked, M` | 2121 | `e63f4ef90f4f60b6b0574fc89d99f1294e26ec95bfa873e6f9bcebf4ca20d170` | 是 |
| 17 | `docs/reports/STAGE18_3B3_2_R1_ALGO_FEASIBILITY_BENCH.csv` | `tracked, M` | 1203 | `3ba894e54585678289f5e09bdd0e2d96d2281321c7ed9bbcaefe529eea1ead07` | 是 |
| 18 | `docs/reports/STAGE18_3B3_3_REALM_BENCHMARK.csv` | `tracked, M` | 1553 | `afb665025fac4784c269dfa9d793184b9150186910050df23e0d10314a826cfe` | 是 |
| 19 | `docs/reports/STAGE18_3B3_3_TEST_MATRIX.csv` | `tracked, M` | 2790 | `c96da2dadd17f20019ddda6e207ae68000269a40cce2cb306dc234101147833e` | 是 |
| 20 | `docs/reports/STAGE18_3B3_5_R1_BUILD_MATRIX.csv` | `tracked, M` | 16441 | `faa3d44a920f5684d04e963c9fed04ab124f1c860239b6ebadb532c76df2cb58` | 是 |
| 21 | `docs/reports/STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv` | `tracked, M` | 39914 | `991c40226ffc7d5277d2382f07aff01957a1336cde1ff84ca6ff8626395700b4` | 是 |
| 22 | `docs/reports/STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv` | `tracked, M` | 72916 | `46fae12f093cb2a656849a82deebdfb92b46ba7b55dd3d4ab137012e677f686b` | 是 |
| 23 | `docs/reports/STAGE18_3B3_5_REALM_BUILD_MATRIX.csv` | `tracked, M` | 15778 | `efe7983cbc424cca137b4238f750e5dfd3a6fe7ba3484d2060a598d90094f142` | 是 |

---

## 五、Stage 18.5-A 新增 8 份报告产物清单与 SHA-256

| 序号 | 报告文件路径 | 字节数 | SHA-256（前 7 份直采，第 8 份见验收消息） |
|---:|---|---:|---|
| 1 | `docs/reports/stage18_5a/STAGE18_5A_EXECUTIVE_SUMMARY.md` | 6212 | `2b4e519a888e7d1197558e0d06feb05b8dfe7574a6df56e4157857ed643bb5de` |
| 2 | `docs/reports/stage18_5a/STAGE18_5A_EARLY_PROGRESSION_REVIEW.md` | 9707 | `4fe24f1f6097bfcdfc5c5632a23be58b1d77278c45b69ad5e463f84a9074ff2b` |
| 3 | `docs/reports/stage18_5a/STAGE18_5A_MAP_METADATA_AUDIT.md` | 24878 | `0b055edeca8b34294d3e04904e94c4eb663e93019671fd16cd456097dec9fa7d` |
| 4 | `docs/reports/stage18_5a/STAGE18_5A_R13_SPIRIT_MIST_REVIEW.md` | 6491 | `a20249943675df0fa2d0141ada097992d62ee901b223bdf98196719da70eddc2` |
| 5 | `docs/reports/stage18_5a/STAGE18_5A_BAIDUAN_MOUNTAIN_REVIEW.md` | 5218 | `e33bf3054dc8430fc32a3b3296a5e954e374462e9dddd8d5d61506a40b65cc7c` |
| 6 | `docs/reports/stage18_5a/STAGE18_5A_KUNPENG_EIGHT_REGIONS_REVIEW.md` | 7362 | `8057c5d2c23f1e62f7fdaf6a70a843d96f454a42e510def62f34857c76ef1a71` |
| 7 | `docs/reports/stage18_5a/STAGE18_5A_PROGRESSION_PATH_GRAPH.md` | 8605 | `4ba8ca49f14d3623eb77de2934dd2466d5d439fed7f391bf12673b2027feb5bb` |
| 8 | `docs/reports/stage18_5a/STAGE18_5A_FINAL_ACCEPTANCE_REPORT.md` | 本文件 | 最终 SHA-256 随提交端回执附报 |

---

## 六、进入 Stage 18.5-B 的明确工作建议（等待授权后方可执行）

1. **建议立即在 Stage 18.5-B 解决的两项地图/衔接问题**：
   - **P1 / ISSUE-02**：补全 [`MAPS.spirit_mist_peaks`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L182) 的 `minRealmIndex: 13`，消除 R00 校准倒挂；
   - **P1 / ISSUE-03**：调整 [`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L128) 中 `kunpeng_nest` 在 Mod ON 下的 R17 门槛过渡战力（例如入口小怪与守卫战依 R17 平滑过渡，同时保留第二卷正图 `beihai_outer..trial_sanctum` 的 R18 强度），确保 R17→R18 门控在 Mod ON 下亦畅通；
   - *(如 Stage 18.5-B 同期涵盖原 Stage 18.4 其他系统，建议同步考量：`ISSUE-04` R29 终局首领队列挂机体验、`ISSUE-08` 在线亚步长/离线宠掉率与轻功漏算，以及按 `E5` 反馈后再审视前期 Mod 节奏，避免无据动刀 R00–R12 数值)*。
2. **严格遵守停工规则**：本阶段未修正上述任何缺陷，现已全部停止等待用户审阅并下达 Stage 18.5-B 授权指令。
