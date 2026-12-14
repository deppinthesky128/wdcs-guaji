# Stage XII-CONTENT-01-IMPL-01｜古地府支线解耦源码实施报告

## 1. 授权依据与 Git 核验

- **目标仓库**：`deppinthesky128/wdcs-guaji`
- **设计冻结依据**：`docs/reports/Stage-XII-CONTENT-01-DESIGN-01.md`
  - 设计分支：`test/xii-content-01-design-r1`
  - 设计提交：`5087a9dda8bc7b448e7fa15590d295ca7d95283f`（原状保留，未修改）
- **源码父基线**：
  - 基线分支：`test/xii-batch4-d-e`
  - 基线 HEAD：`5d0fa7ca2a71edda2b7c89c8357273db51bb2a16`（原状保留，未修改）
- **生产主干**：
  - `main` / `origin/main`：`c795116671eca35e4986c8c38813f89dac7d8079`（原状保留，未修改）
- **独立实施分支**：`test/xii-content-01-impl-01`

### 分包提交历史

| 工作包 | 提交 SHA | 提交摘要 |
| --- | --- | --- |
| IMPL-A | `0b3bcda28b297ed9f492f8419bbd1c8702961ac6` | `feat(v12): IMPL-A decouple P7, core L2/L3, M21 nodes, ch6_05 quest, and slot_combat from H04` |
| IMPL-B | `218340187e329fd88fd30b181054d1a26a18a771` | `feat(v12): IMPL-B add mainline revival research alternatives and P8 act_res_rev_ancestor_ash_decode` |
| IMPL-C | `bd4b5f3ea347261d3755d9b39aa7ec90b26951b6` | `feat(v12): IMPL-C redistribute 10 dao trace points with legacy compat, add craft_v12_h_mingxin_lotus_pill, and finalize H04 rewards` |
| IMPL-D | `93e34b2d9a54f7d579c28eda9b7aa499db38b8bd` | `feat(xii-content-01): IMPL-D UI copy sync, test alignment & TC-01..TC-17 acceptance suite` |

---

## 2. 分包实施摘要与代码锚点

### IMPL-A：权限与核心层解耦（G-01 至 G-07）
- **G-01 (`evaluateV12AuthorityTierEvidence('P7')`)**：`src/game/systems/volume12System.ts`（`L1586` 起）将 `P7` 实证条件由 `H04` 归流切换为主线核心 `L2` 证据，孤立完成 `H04` 无法越权取得 `P6/P7/P8`。
- **G-02 (`resolveVerifiedV12AuthorityEvidence`)**：`src/game/systems/volume12System.ts`（`L1208` 起）解耦 `coreL2Verified` 与 `netherworldH04Verified`，保留双方独立实证校验。
- **G-03 (`resolveVerifiedBatch4CCoreAndNetherworld`)**：`src/game/systems/volume12System.ts`（`L507` 起）确保高原核心 `L2/L3` 仅依赖主线核心证据，不再要求古地府 `H04` 归流；`H04` 归流仍保留完整独立验真，服务于古地府专属印刻与奖励。
- **G-04 (`checkV12OperationAuthority` / 在线与离线节点鉴权)**：`src/game/systems/volume12System.ts`（`L5206` 起）保持在线探索与离线挂机统一走 `checkV12OperationAuthority` 权限校验，不跳过任何权限检查。
- **G-05 (`M21` 两个核心节点 `requiredFlags`)**：`src/game/data/volume12WorldData.ts` 移除 `M21` 核心节点对 `flag_v12_h04_netherworld_return` 的强依赖。
- **G-06 (`q_v12_ch6_05_severed_vein_survey`)**：`src/game/data/volume12WorldData.ts` 调整第六篇主线任务前驱与描述，零 H 玩家可正常接取并推进主线。
- **G-07 (`slot_combat` 第三共鸣槽与专属印刻)**：`src/game/systems/volume12System.ts` 将第三共鸣槽 `slot_combat` 切换为主线权限解锁，仅保留古地府专属印刻 `insc_cmb_ancestor_counter`（镇祖定岳印）的 `H04` 归流佩戴限制。

### IMPL-B：复活研究替代路径（主线 100% 闭环）
- **新增探索节点**：`node_v12_m20_coffin_reunion_dissection` 直接注册入 `VOLUME12_NODES`（总数 `33 -> 34`），同步进入 `EXPLORATION_NODE_MAP`，权限映射 `P6`（`src/game/data/volume12WorldData.ts:L4806, L6251`）。
- **新增 3 项主线自然复活研究来源**（`src/game/data/volume12WorldData.ts:L5804-5813`）：
  1. `res_rev_boss_core_palace`（击败镇殿仙帝）：`+5%`
  2. `res_rev_m20_coffin_dissect`（完成 `node_v12_m20_coffin_reunion_dissection`）：`+15%`
  3. `res_rev_anc_first_revival`（击败高阳始祖）：`+5%`
- **新增主动研究动作 `act_res_rev_ancestor_ash_decode`**（`src/game/data/volume12WorldData.ts:L5884, L6468`）：
  - 最大次数 `3` 次，每次 `+5%`（合计 `+15%`）。
  - 单次消耗：`mat_v12_core_black_gold × 4` + `mat_v12_primordial_l1_fragment × 5`（3 次总计：万帝黑金 `12` 枚 + L1 碎片 `15` 枚）。
  - 正式注册至 `VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY` 为 `P8`，通过 `checkV12OperationAuthority(state, 'research_action', actionId)` 实际拦截未达 `P8` 的调用，并同步接入自然来源白名单、主动研究交易连续性、codex 库存校验、材料扣除、研究去重与 `100%` 严格封顶及旧档幂等补录。

### IMPL-C：道痕重分配与古地府专属奖励定型
- **道痕 72 条 / 150 点冻结守恒**：
  - 将原古地府 `7` 条共 `10` 点道痕移出 `VOLUME12_DAO_TRACE_REWARD_SOURCES`，迁入只读历史兼容表 `VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES` / `VOLUME12_LEGACY_H_DAO_COMPAT_SOURCE_MAP`（`src/game/data/volume12WorldData.ts:L5757-5768`）。
  - 按设计表将 `10` 点分配至主线 `7` 条来源（含 `dao_node_m20_dissect` `+3` 等），保持 `VOLUME12_DAO_TRACE_REWARD_SOURCES.length === 72` 且配置总和严格为 `150`。
  - 新存档探索古地府不再获得已迁移的 `10` 点道痕；旧存档已有 H 道痕不被扣除，超额来源严格通过现有单向溢出账本（`daoTraceOverflowLedger`）记账。
- **古地府专属奖励与配方**：
  - 新增配方 `craft_v12_h_mingxin_lotus_pill` 直接注册入 `VOLUME12_RECIPES`（总数 `6 -> 7`）并同步进入 `CRAFTING_RECIPES`（`src/game/data/volume12WorldData.ts:L2334`），成本为沉魂砂 `4` + 镇魂草 `2`，产出既有 `pill_v12_pure_lotus_dew`。
  - 轮回破妄印（`item_v12_netherworld_broken_seal`）收敛为仅由 `puz_v12_netherworld_archive_decode` 谜题唯一发放。
  - 镇魂帝重复掉落按设计调整，补齐 `q_v12_h04_core_return` 归流奖励（`30,000,000` 铜币 + `pill_v12_pure_lotus_dew × 2` + `mat_v12_dao_trace_residue × 3`）。
  - 完整保留幽冥归流戒（`eq_v12_t2_nether_account_ring`）、幽冥定盘印（`insc_exp_nether_compass`）与镇祖定岳印（`insc_cmb_ancestor_counter`）的专属价值。

### IMPL-D：UI 文案同步、历史测试对齐与全链路独立验收
- **UI 同步**（`src/components/Volume12View.tsx`、`src/game/data/volume12WorldData.ts`）：
  - 清除全部宣称 `H04` 为 `P7` 必需条件的旧文案（`src/` 全库检索零残留）。
  - 明确展示古地府为独立可选支线（不影响主线推进，完成可获得 40% 复活研究加速与专属装备/印刻/丹方优势），并在研究面板补齐 `mat_v12_core_black_gold`（万帝黑金）实时库存显示。
- **历史测试对齐与独立验收套件**：
  - 同步更新受旧 `P7`/`slot_combat`/道痕表断言影响的历史测试与测试辅助函数（不削弱任何安全与防伪造断言）。
  - 新增独立全链路验收测试 `src/game/stage_xii_content_01_impl.test.ts`（9 组测试完整覆盖结构不变量、`TC-01` 至 `TC-17` 与 `Volume12View` SSR 渲染校验）。

---

## 3. 资源、研究与道痕核算

### 3.1 复活研究双路线核算（严格 100% 封顶）
| 路线 | 构成明细 | 合计 |
| --- | --- | --- |
| 零 H 主线（Route A） | 原主线自然/主动来源 `60%` + `res_rev_boss_core_palace (+5%)` + `res_rev_m20_coffin_dissect (+15%)` + `res_rev_anc_first_revival (+5%)` + `act_res_rev_ancestor_ash_decode (3 × 5% = +15%)` | **100%** |
| 古地府支线加速池（可选） | `H01–H04` 相关探索/任务/Boss 复活研究池 | **+40%**（与主线叠加严格封顶 **100%**） |

### 3.2 新增主动动作 `act_res_rev_ancestor_ash_decode` 成本核算
- 权限门控：`P8`（通过 `VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY` + `checkV12OperationAuthority` 强校验）
- 单次消耗：`mat_v12_core_black_gold × 4` + `mat_v12_primordial_l1_fragment × 5`
- 3 次总消耗：万帝黑金 `12` 枚 + L1 碎片 `15` 枚

### 3.3 结构不变量核验结果
- `REALMS.length === 30`（`VOLUME12_R29_CANONICAL_STAGES.length === 13`）
- `VOLUME12_DAO_TRACE_REWARD_SOURCES.length === 72`，配置总和 `=== 150`
- `VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES.length === 7`，历史兼容总和 `=== 10`
- `VOLUME12_NODES.length === 34`（含 `node_v12_m20_coffin_reunion_dissection`，且存在于 `EXPLORATION_NODE_MAP`）
- `VOLUME12_RECIPES.length === 7`（含 `craft_v12_h_mingxin_lotus_pill`，且存在于 `CRAFTING_RECIPES`）
- 数值红线保持不变：`V12_CORRUPTION_RESIST_CAP === 0.85`、`M_realm <= 300`、`M_gear <= 12.5`、`M_sys <= 1.62`、`M_panel <= 6075`

---

## 4. 全量测试结果与父基线对比

运行环境：Node `v22.14.0` + `tsx` + `vite v8.4.2`。

| 检查项 | 命令 | 结果 | 备注 |
| --- | --- | --- | --- |
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS (0 errors)** | 零类型错误 |
| 生产构建 | `npm run build` (`vite build`) | **PASS (`2.01s`)** | 1802 modules transformed |
| 独立验收测试 | `node --import tsx --test src/game/stage_xii_content_01_impl.test.ts` | **PASS (9/9)** | 覆盖结构不变量 + TC-01..TC-17 + UI SSR |
| XII 全量专项测试 | `node --import tsx --test src/game/stage_xii_*.test.ts` | **PASS (332/332, 40 suites)** | 零失败 |
| XI17 历史回归测试 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | **PASS (111/111, 16 suites)** | 零失败 |
| 存档安全测试 | `npm run test:save-safety` | **PASS (17/17, 2 suites)** | 零失败 |
| 全量 `npm test` | `npm test` | **378 pass / 27 fail (405 total)** | 与父基线 `5d0fa7ca` 对比 `diff` 为空（**0 新增回归**） |

> 注：父基线 `5d0fa7ca2a71edda2b7c89c8357273db51bb2a16` 运行全量 `npm test` 的原始结果为 `tests 405, pass 378, fail 27`；本分支逐条比对 27 条历史失败用例，集合完全一致，无任何新增失败。

---

## 5. TC-01 至 TC-17 验收覆盖矩阵

| 用例编号 | 验收目标 | 测试结果 |
| --- | --- | --- |
| TC-01 | 零 H 地图存档取得 `P7`、解锁 `XII-22` 与 `slot_combat` | PASS |
| TC-02 | 零 H 地图存档完成 Ch1–Ch7 主线并取得 `P10` | PASS |
| TC-03 | 零 H 地图完成复活研究 `100%`（含 `P8` 门控与黑金/L1 精确扣料） | PASS |
| TC-04 | 零 H 地图道痕达到 `150` | PASS |
| TC-05 | 零 H 地图完整满足 `C01–C11` 并达成 `shatter_origin` 及解锁铜棺之主 | PASS |
| TC-06 | `H04` 完成后额外奖励（含丹方、铜币、净莲露、道痕残滓与专属装备/印刻）正确 | PASS |
| TC-07 | `H` 地图奖励与轮回破妄印唯一谜题来源无法重复领取 | PASS |
| TC-08 | 复活研究双路线叠加严格封顶 `100%` | PASS |
| TC-09 | 道痕正式来源维持 `72` 条 / `150` 点，新档 `H` 地图不再发放已迁移 `10` 点 | PASS |
| TC-10 | 孤立 `H04`（无核心 L1/L2）在 `P5` 无法越权晋升 `P6/P7/P8` | PASS |
| TC-11 | 旧存档已有 `H` 研究、装备与印刻零丢失 | PASS |
| TC-12 | 旧存档已有 `H` 道痕兼容保留，超额经单向溢出账本正确记账 | PASS |
| TC-13 | 旧 `P6`（零 H）存档无缝推进至 `P7` | PASS |
| TC-14 | 在线与离线探索节点结算鉴权一致且拒绝伪造计时器 | PASS |
| TC-15 | `shatter_origin` 后仍可回头补探 `H01–H04` 且结局保持不可逆锁定 | PASS |
| TC-16 | `XII-24` 必须手动触发，坏结局（`corruption_ending`）只读锁保持 | PASS |
| TC-17 | `R29` 十三阶、抗蚀上限 `0.85`、`M_gear <= 12.5`、`M_panel <= 6075` 不变 | PASS |

---

## 6. 遗留问题清单

- **P0 / P1**：无。
- **P2 / P3**：
  1. `vite build` 存在既有的 `dist/assets/index-*.js` 大包体提示与 `vite.config.ts` `__dirname` 提示，属父基线既有工程配置，未在本阶段触碰。
  2. `npm test` 中的 27 条历史失败全部来自父基线 `5d0fa7ca` 既有历史测试集，与本次解耦实施无关。

---

## 7. 停止条件确认

- 全部改动仅提交于独立实施分支 `test/xii-content-01-impl-01`。
- 未修改 `main` / `origin/main`、`test/xii-batch4-d-e` 或 `test/xii-content-01-design-r1`。
- 未执行分支合并、未创建 PR、未覆盖任何历史报告、未修改无关 CSV 或存档样本、未启动 `XII-CONTENT-02`。
- 现已停止实施，等待 GPT 独立审查源码、测试与 Git 交付。
