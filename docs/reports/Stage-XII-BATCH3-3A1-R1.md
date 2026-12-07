# Stage XII-BATCH3-3A1-R1 审核整改交付报告

**阶段名称**：Stage XII-BATCH3-3A1-R1｜远端源码完整化与权威奖励接口安全修复  
**仓库**：`https://github.com/deppinthesky128/wdcs-guaji`  
**原始固定源码基线**：`test/xii-realm-harden-02`（`e137d22abc8e8a9a003f39a863284190605d782d`）  
**只读审计参考**：`test/xii-batch3-audit-01`（`5e41041a08a09b47861065262d8fec6f308b4c32`，未作为源码父提交）  
**实施分支**：`test/xii-batch3-3a1`  
**整改前远端 HEAD**：`416b0e72723afba17bb19823a4c6bdcf29c62fd7`  
**原实施报告**：`docs/reports/Stage-XII-BATCH3-3A1.md`（完整保留，未覆盖）

---

## 一、整改范围与结论总览

本批次严格限定于 Stage XII-BATCH3-3A1 独立审核提出的 4 项整改任务，未扩大至 P0–P10 权限状态机、侵蚀系统修复、XII-24 终局祭坛状态机或其他 Batch 3 工作：

| 编号 | 对应审核项 | 整改内容 | 状态 |
| --- | --- | --- | --- |
| **R1-01** | `3A1-AUD-01` | 核验并应用三份补丁，将 6 个核心源码文件、专用测试辅助模块及全部测试的完整源码直接提交至远端 `test/xii-batch3-3a1` 分支 | 已完成 |
| **R1-02** | `3A1-AUD-02` | 移除对外公开接口 `recordV12DaoTraceSource` / `recordV12ResearchSource` 的 `verifiedCombatVictoryMonsterId` 外部参数，将真实 Boss 战斗结算信任边界收敛至 `volume12System.ts` 模块内部私有函数 | 已完成 |
| **R1-03** | `3A1-AUD-03` | 彻底封闭 `setV12DaoTraceInsight` 与 `setV12ResearchTrackProgress` 的全部生产写入入口（不再信任任何可选 `options` 或 `internal_test` 字符串）；4 个旧测试迁移至 `src/game/testHelpers/v12TestHelpers.ts` | 已完成 |
| **R1-04** | `3A1-AUD-04` | 完整核验 `mat_v12_primordial_l1_fragment`、`mat_v12_primordial_l2_sample`、`item_v12_netherworld_broken_seal` 的现有自然供给与 100% 研究总需求，并新增无 `addItemToInventory` 注入的真实流程测试 | 已完成 |

---

## 二、R1-01：补丁核验与远端源码树完整化

### 1. 补丁完整性检查与应用顺序

从远端 HEAD `416b0e72723afba17bb19823a4c6bdcf29c62fd7` 检出干净工作区后，依次执行 `git apply --check` 与 `git apply`：

1. `docs/reports/Stage-XII-BATCH3-3A1-patches/01-types-hooks-app.patch` — 干净通过（涉及 `src/game/types.ts`、`src/game/systems/explorationSystem.ts`、`src/game/systems/questSystem.ts`、`src/App.tsx`）。
2. `docs/reports/Stage-XII-BATCH3-3A1-patches/02-volume12System.patch` — 干净通过（涉及 `src/game/systems/volume12System.ts`）。
3. `docs/reports/Stage-XII-BATCH3-3A1-patches/03-volume12WorldData.patch` — 干净通过（涉及 `src/game/data/volume12WorldData.ts`）。

三份补丁无重复 hunk、无缺失 hunk，保留在 `docs/reports/Stage-XII-BATCH3-3A1-patches/` 中作为历史审查材料，不再作为源码实施替代品。

### 2. 实际进入远端源码树的文件清单

- 核心源码（6 个文件全部实际落盘并推送至远端 `test/xii-batch3-3a1`）：
  - `src/game/types.ts`（`+4` 行）
  - `src/game/data/volume12WorldData.ts`（`+355` 行）
  - `src/game/systems/volume12System.ts`（`+820 / -18` 行，含 R1-02 / R1-03 整改）
  - `src/game/systems/explorationSystem.ts`（`+10 / -2` 行）
  - `src/game/systems/questSystem.ts`（`+6 / -1` 行）
  - `src/App.tsx`（`+17` 行）
- 测试与辅助模块：
  - `src/game/testHelpers/v12TestHelpers.ts`（新增，仅限测试目录使用的专用状态构造辅助函数）
  - `src/game/stage_xii_batch3_3a1.test.ts`（新增 `3A1-R1-02`、`3A1-R1-03`、`3A1-R1-04` 三组整改专项回归测试）
  - `src/game/stage_xii_realm_implement_01_b1.test.ts`（迁移至 `v12TestHelpers`）
  - `src/game/stage_xii_realm_implement_01_b2.test.ts`（迁移至 `v12TestHelpers`）
  - `src/game/stage_xii_realm_harden_01.test.ts`（迁移至 `v12TestHelpers`）
  - `src/game/stage_xii_realm_harden_02.test.ts`（迁移至 `v12TestHelpers`）
- 整改交付报告：
  - `docs/reports/Stage-XII-BATCH3-3A1-R1.md`（本报告）

远端分支 `test/xii-batch3-3a1` 检出后可直接运行 `npm run lint`、`npx vite build` 与 `node --import tsx --test src/game/stage_xii_*.test.ts`，无需人工应用任何补丁。

---

## 三、R1-02：封闭 Boss 首杀奖励伪造凭证入口

### 1. 原问题（3A1-AUD-02）

整改前，公开导出的 `recordV12DaoTraceSource(state, sourceId, options?)` 与 `recordV12ResearchSource(state, sourceId, options?)` 接受外部传入的 `options.verifiedCombatVictoryMonsterId`。任何外部调用方、UI 回调或伪造调用均可通过直接传入目标 Boss ID 绕过真实战斗结算，领取一次性 Boss 首杀道痕与研究奖励。

### 2. 整改实现（`src/game/systems/volume12System.ts`）

- **对外公开接口收敛**：
  - `export function recordV12DaoTraceSource(state: GameState, sourceId: string)`（第 2039 行）：不再接受任何 `options` 或战斗凭证参数，内部固定以 `verifiedCombatVictoryMonsterId = undefined` 调用私有函数 `recordV12DaoTraceSourceInternal`。
  - `export function recordV12ResearchSource(state: GameState, sourceId: string)`（第 2163 行）：同理不再接受任何 `options` 或战斗凭证参数，内部固定以 `verifiedCombatVictoryMonsterId = undefined` 调用私有函数 `recordV12ResearchSourceInternal`。
- **内部私有信任链**：
  - `function recordV12DaoTraceSourceInternal(state, sourceId, verifiedCombatVictoryMonsterId?)`（第 1942 行，未导出）
  - `function recordV12ResearchSourceInternal(state, sourceId, verifiedCombatVictoryMonsterId?)`（第 2060 行，未导出）
  - `function settleV12BossVictoryRewards(state, monsterId)`（第 2505 行，未导出）：仅由权威战斗结算入口 `recordV12CombatVictory`（第 1531 行）在确认击杀合法第十二卷怪物后调用，将本次真实击败的 `monsterId` 作为模块内部私有凭证传入。
- **保留规则**：
  - 即使外部通过 JS/TypeScript 强转传入多余参数（例如 `(recordV12DaoTraceSource as any)(state, 'dt_boss_soul_river_emperor', { verifiedCombatVictoryMonsterId: 'v12_boss_soul_river_emperor' })`），公开函数也完全忽略该参数，Boss 首杀校验失败，返回 `{ ok: false, added: 0 }`。
  - 既有权威历史证据 `state.volume12State.defeatedBosses` 仍按原设计用于合法旧档/历史击杀兼容，不与当前战斗内部凭证混淆。
  - 同一 Boss 重复击杀仍被 `daoTraceSourcesRecorded` / `researchSourcesRecorded` 幂等拦截，不重复发放一次性奖励。

---

## 四、R1-03：封闭直接设置道痕与研究进度的生产入口

### 1. 原问题（3A1-AUD-03）

整改前，`setV12DaoTraceInsight(state, value, options?)` 与 `setV12ResearchTrackProgress(state, track, value, options?)` 仅在显式传入 `caller: 'ui' | 'gameplay'` 时拒绝写入；省略 `options` 或自行传入 `caller: 'internal_test'` 仍可直接将道痕设为 `150` 或将研究设为 `100%`。

### 2. 整改实现

- **生产入口全面封闭（`src/game/systems/volume12System.ts` 第 790 行、第 826 行）**：
  - `setV12DaoTraceInsight` 与 `setV12ResearchTrackProgress` 不再接受任何信任白名单字符串，无论省略 `options`、传入 `caller: 'internal_test'`、`caller: 'ui'`、`caller: 'gameplay'` 或任意伪造字符串，均**无条件拒绝写入**，保持原状态不变，并返回 `{ ok: false, value: <normalizedCurrent>, reason: ... }`。
  - 数值归一化与边界校验函数（`normalizeV12DaoTraceInsight`、`normalizeV12ResearchPct` 等 `0–150` 与 `0–100%` 防护）完整保留。
  - 道痕只能经由合法来源结算（`recordV12DaoTraceSource` / `recordV12CombatVictory`）增长；研究进度只能经由合法自然来源（`recordV12ResearchSource` / `recordV12CombatVictory`）或合法耗材主动研究动作（`performV12ResearchAction`）推进。
- **测试辅助隔离（`src/game/testHelpers/v12TestHelpers.ts`）**：
  - 新建测试专用辅助模块，仅导出 `testSetV12DaoTraceInsight` 与 `testSetV12ResearchTrackProgress`，供历史单元测试构造特定数值边界夹具。
  - 将 4 个依赖旧直接设置接口的历史测试文件（`stage_xii_realm_implement_01_b1.test.ts`、`stage_xii_realm_implement_01_b2.test.ts`、`stage_xii_realm_harden_01.test.ts`、`stage_xii_realm_harden_02.test.ts`）迁移至 `v12TestHelpers`，生产代码零引用该模块。

---

## 五、R1-04：三条研究材料自然供给验证

### 1. 三种核心材料的总需求与既有自然供给对照

完成三条研究（高原意识、原初本质、复活机制）全部主动研究动作至 `100%` 所需的材料总需求，与 `VOLUME12_MONSTERS`、`VOLUME12_NODES`、`VOLUME12_PUZZLES`、`VOLUME12_QUESTS` 中既有正式供给核对如下：

| 材料 ID | 主动研究动作明细 | 100% 总需求 | 现有正式自然供给来源（按地图推进顺序） | 供给结论 |
| --- | --- | ---: | --- | --- |
| `mat_v12_primordial_l1_fragment` | `act_res_pri_l1_analysis`（每次 3 个，最多 6 次） | **18** | 1. XII-02 精英 `v12_elite_soul_ferry_envoy`（45% 掉 1，可重复）<br>2. XII-03 Boss `v12_boss_soul_river_emperor`（100% 掉 2–4，可重复）<br>3. XII-05 精英 `v12_elite_tomb_corpse_king`（50% 掉 1–2，可重复）<br>4. XII-08 精英 `v12_elite_pole_ominous_dao`（55% 掉 1–2，可重复）<br>5. XII-11 精英 `v12_elite_reviving_xianwang`（80% 掉 2–3，可重复）<br>6. XII-H03 任务 `q_v12_h03_transport_passage`（固定奖励 3） | **充足**（前中期多张地图稳定产出，无需修改配置） |
| `mat_v12_primordial_l2_sample` | `act_res_pri_l2_analysis`（2×5=10）<br>`act_res_pri_l2_deep_synthesis`（4×2=8）<br>`act_res_rev_final_cut`（2×1=2）<br>`act_res_con_final_synthesis`（2×1=2） | **22** | 1. XII-14 探索节点 `node_v12_m14_isolation_sampling`（固定奖励 2）<br>2. XII-16 Boss `v12_boss_anlan_xiandi`（100% 掉 1–2，可重复）<br>3. XII-16 Boss `v12_boss_anlan_jidao`（100% 掉 2–4，可重复）<br>4. XII-22 普通怪 `v12_mob_altar_zealot_emperor`（40% 掉 1，可重复）<br>5. XII-22 Boss `v12_boss_anlan_altar_protector`（100% 掉 3–5，可重复）<br>6. XII-24 Boss `v12_boss_plateau_consciousness`（100% 掉 5–8，可重复） | **充足**（XII-14 起进入中后期稳定产出，覆盖全部 4 项耗材研究，无需修改配置） |
| `item_v12_netherworld_broken_seal` | `act_res_rev_seal_analysis`（1×1=1） | **1** | 1. XII-H04 解谜 `puz_v12_netherworld_archive_decode`（固定奖励 1）<br>2. XII-H04 任务 `q_v12_h04_samsara_source`（固定奖励 1）<br>3. XII-H04 Boss `v12_boss_netherworld_sovereign`（100% 掉 1，可重复） | **充足**（仅需 1 个，XII-H04 三重保底产出，无需修改配置） |

### 2. 无注入自然获取验证（`3A1-R1-04`）

在 `src/game/stage_xii_batch3_3a1.test.ts` 中新增 `3A1-R1-04` 测试：
- 全程**零调用 `addItemToInventory` 直接注入材料**；
- 通过正式任务奖励、探索节点/解谜奖励及按 `VOLUME12_MONSTERS` 正式掉落表结算的自然掉落流（覆盖 XII-02 / XII-03 / XII-H03 / XII-14 / XII-16 / XII-22 / XII-H04），按地图推进顺序自然获取全部三种材料；
- 验证三项材料均达到总需求（L1 ≥ 18、L2 ≥ 22、残印 ≥ 1），且三条研究进度通过合法自然来源 + 耗材主动研究全部达到 `100%`，并核验 `75% / 85% / 90%` 祭道门槛正常通过且不自动补满。

---

## 六、冻结设计约束复核

| 约束项 | 核验状态 |
| --- | --- |
| `REALMS.length === 30`，第十二卷始终在 `realmIndex === 29` 内完成，R29 保持 13 阶 | 未修改，测试通过 |
| 道痕范围 `0–150`（72 个正式来源总和 150），三条研究范围 `0–100%` | 未修改，测试通过 |
| 祭道突破门槛 75% / 85% / 90%，突破保留真实研究进度、不自动补满 100% | 未修改，测试通过 |
| `M_sys`、`M_panel` 公式与上限、V11 快照/奖励隔离、HARDEN-01/02 修复 | 未修改，测试通过 |
| Schema 9 / WDCS1 / 六槽位存档兼容、Mod 默认关闭与冻结规则 | 未修改，测试通过 |
| 未触碰 P0–P10 权限状态机、侵蚀修复、XII-24 终局祭坛与主角封印规则 | 严格遵守 |

---

## 七、构建与测试验证结果

### 1. 类型检查与生产构建

- `npm run lint`（`tsc --noEmit`）：**PASS**（0 错误）
- `npx vite build`（Node v22.14.0，输出至临时目录）：**PASS**（`1798 modules transformed`，耗时 `1.87s`）

### 2. 第十二卷专项测试全集（`node --import tsx --test src/game/stage_xii_*.test.ts`）

- **51 / 51 PASS**（6 suites，0 fail，0 skipped），包括：
  - `stage_xii_batch3_3a1.test.ts`（10 项全通过，含新增 `3A1-R1-02`、`3A1-R1-03`、`3A1-R1-04`）
  - `stage_xii_realm_implement_01_b1.test.ts`、`b2.test.ts`
  - `stage_xii_realm_harden_01.test.ts`、`harden_02.test.ts`
  - `stage_xii_world_skeleton_01.test.ts`

### 3. 全仓测试（`node --import tsx --test src/game/*.test.ts`）

- 结果：**570 tests / 24 suites / 542 pass / 28 fail**（相对原 3A1 的 567/539/28 新增 3 项 R1 专项测试且全部通过，**0 项新增回归**）。
- **如实说明**：全仓测试因既有历史基线问题不标记为 PASS。28 项失败与原始冻结基线 `e137d22abc8e8a9a003f39a863284190605d782d` 完全一一对应：
  - `engine.test.ts`（1：`not ok 243`）
  - `stage18Audit.test.ts`（4：`265, 267, 268, 269`）
  - `stage18_3a.test.ts`（1：`274`）
  - `stage18_3b1.test.ts`（5：`278, 279, 280, 281, 282`）
  - `stage18_3b1_v2.test.ts`（4：`296, 297, 299, 300`）
  - `stage18_3b1_v2_1.test.ts`（1：`309`）
  - `stage18_3b1_v2_1_r1.test.ts`（1：`314`）
  - `stage18_3b3_2_pet_curve_catchup.test.ts`（1：`342`）
  - `stage18_3b3_3_pet_scale_model_b.test.ts`（1：`356`）
  - `stage18_3b3_4_pet_special_rewards.test.ts`（2：`361, 362`）
  - `stage18_3b3_5_final_acceptance.test.ts`（2：`368, 369`）
  - `stage18_3b3_5_r1_1_evidence_audit.test.ts`（1：`372`）
  - `stage18_3b3_5_r1_real_progression.test.ts`（2：`376 B35-R1-02`, `377 B35-R1-03`，均已在干净 `e137d22a` 工作树复现）
  - `stage18_3b3_5_r2_realm_breakthrough.test.ts`（1：`381`）
  - `stage18_7_r4_current_realm_breakthrough.test.ts`（1：`391`）

---

## 八、遗留风险与后续边界

1. **既有 Stage 18.x 历史失败**：上述 28 项全仓失败源自固定基线 `e137d22a`，不属于 Stage XII-BATCH3-3A1-R1 范围，未做越界改动。
2. **后续批次隔离**：本次整改未启动 Stage XII-BATCH3-3A-2，未触碰 P0–P10 权限状态机、侵蚀修复与 XII-24 终局祭坛，未向 `main` 分支发起合并。
