# Stage 18.3-B-1 验收补证总报告（B1-2 Verification Supplement）

> **最终验收结论：`CONDITIONAL PASS`（有条件通过）**  
> 审计基准提交：`wdcs-guaji@1f0b0c9ef8554164c930244c528ebcda24a2de21` / `deppinthesky128.github.io@96df283708ccdafe481fb17b71f49c08ab77bcdc`  
> 执行纪律：生产逻辑 **0 修改** · 历史 253 项测试 **0 削弱** · 历史报告 **0 覆盖** · Git 写入/推送 **0 操作**

---

## 一、执行摘要与验收判定依据

### 1.1 为什么结论是 `CONDITIONAL PASS` 而非无条件 `PASS`？

1. **已通过的硬指标（全部实证成立）**：
   - **48 组 R28 高阶 Boss 矩阵全通**：`buildLegalR28State()` 全部 `4 档 × 3 流派 × 2 首领 (Q1/Q10) × 2 模式 (在线/离线)` = **48/48 获胜**，在线/离线 100% 一致，0 死亡，0 药水消耗，0 次 0HP 复活（详见 [STAGE18_3B1_R28_BOSS_MATRIX.csv](./STAGE18_3B1_R28_BOSS_MATRIX.csv)）。
   - **B1-2 两件新防具在纯真实可达构筑下成立**：彻底剥离全部人工注入、泄漏天赋与封印绕过后，仅凭真实既有系统（`sect_taixu_immortal` + `pet_flame_qilin` Lv.1/T1 + 鲲鹏第 4 阶 + 合法 V2–V10 称号 + 3 个真实丹药 Buff），R28 开荒角色即可 **100% 在线/离线稳定击败 Q1（20 称号档）及 Q10（35 称号 + 3 真实 Buff 档）**；合法预算下的 R28 毕业/高投入构筑同样 100% 稳定通关 Q1/Q10。
   - **9 件核心装备来源链无循环依赖、无提前穿戴漏洞**：全部 9 件装备配方、材料掉落/采集来源及 `equipInventoryItem()` 的 `reqRealmIndex` 穿戴门控均经源码与自动化测试双重确认（详见 [STAGE18_3B1_EQUIPMENT_SOURCE_AUDIT.md](./STAGE18_3B1_EQUIPMENT_SOURCE_AUDIT.md)）。
   - **全局保护规则与 GitHub 远端同步完整无损**：B1-1/B1-2 全部代码、测试及 14 份历史报告已完整推送至 GitHub `origin/main`（`1f0b0c9`）并同步至 `deppinthesky128.github.io`（`96df283`）；自动化测试 **`256/256` PASS**（历史 253 + 补证新增 3），`lint / tsc / build` 全绿。
2. **导致不得给出无条件 `PASS` 的核心缺陷（必须诚实揭露）**：
   - **现有 `stage18_3b1.test.ts` 中 `buildLegalR28State()` 的 T1–T4 全部 4 档均属于 `SIMULATED_STRESS_PROFILE`，无一档为纯 `REAL_REACHABLE`**（详见 [STAGE18_3B1_R28_REACHABILITY_AUDIT.md](./STAGE18_3B1_R28_REACHABILITY_AUDIT.md)）：
     1. **29 个 R28/R29 首领天赋泄漏**：底层 `buildBenchmarkPlayerStateForRealm(28)` 仅按 `minRealmIndex <= 28` 解锁天赋，未过滤 `unlockGate.requiredDefeatedBosses`，把 28 个 R28 首领天赋与 1 个 R29 级 `special_boss_corpse_emperor` 天赋（`tal_mod_tahua_eternal`，+1000% 全属性）全部注入了 T1 开荒号；剥离后，**0 称号裸号 `real_open_bare` 无法让三流派全通 Q1，且三流派均被 Q10 秒杀**。
     2. **T2/T3/T4 基础属性点超预算**：游戏每级仅给 `3` 点（`questSystem.ts:41`），而非 `5` 点；T2/T3/T4 分别超支 **`+4,094` / `+34,094` / `+94,094`** 点。
     3. **T2/T3/T4 违背鲲鹏五阶封印 + 使用不存在的宗门/宠物 ID**：`applyMidProgression()` 强设 `kunpeng.stage = 5`（绕过 `tenFiendsSystem.ts:227-233` 的五阶硬封印），并写了不存在的 `sect_taixu`（真实：`sect_taixu_immortal`）、`pet_crimson_qilin`（真实：`pet_flame_qilin`）及游戏内不存在的宠物 `level=100, stageTier=5`。
     4. **T3/T4 词条严重人工注入 + T4 虚构 Buff**：`equipSlot(..., true)` 注入了 `baseStats * 8%`（比真实 `generateEquipmentAffixes()` 高出 **16–17 个数量级**），T4 注入了不存在的 `buff_v9_sea_elixir`。
   - **边缘承伤构筑存在轻微在线/离线分歧**：剥离泄漏天赋后的边缘构筑 `real_open_bare (sword vs Q1)` 与 `real_open_20titles (blade/sword vs Q10)` 出现**在线战败（`L`）但离线获胜（`W`）**。

---

## 二、六个补证任务完成总览

| 任务 | 核查内容 | 核心结论 | 独立交付报告 |
|---|---|---|---|
| **任务 A** | 48 组 R28 Q1/Q10 在线/离线矩阵（4 档 × 3 流派 × 2 首领 × 2 模式） | 原 `buildLegalR28State()` **48/48 全胜**，0 死亡，0 吃药，`opening vs Q10` 在线耗时 `0.70s`（2p/1m，承伤后余血 `34.6%–35.5%`），其余 0.35s 1p/0m 击杀；已新增 `Supplement Test 7` 锁定。 | [STAGE18_3B1_R28_BOSS_MATRIX.csv](./STAGE18_3B1_R28_BOSS_MATRIX.csv) |
| **任务 B** | T1–T4 等级/属性点预算、全部 35 称号、宗门/宠物/鲲鹏五阶、词条/Buff/天赋审计 | 全部 **35/35 称号**均有真实授予路径且门槛 `<= R27`（R28 前全可达）；揭露 6 类测试夹具失真项（29 泄漏天赋、3pts/lv 超预算、鲲鹏 5 阶绕过、非真实宗门/宠物 ID、8% 假词条、虚构 `buff_v9_sea_elixir`）。 | [STAGE18_3B1_R28_REACHABILITY_AUDIT.md](./STAGE18_3B1_R28_REACHABILITY_AUDIT.md) |
| **任务 C** | 严格区分 `REAL_REACHABLE` vs `SIMULATED_STRESS_PROFILE` 并双轨实测 | 现有 T1–T4 全部归类为 **`SIMULATED_STRESS_PROFILE`**；另建纯 `REAL_REACHABLE` 构筑验证 B1-2 防具在真实游玩条件下成立（已新增 `Supplement Test 8`）。 | [STAGE18_3B1_R28_REACHABILITY_AUDIT.md](./STAGE18_3B1_R28_REACHABILITY_AUDIT.md) |
| **任务 D** | 9 件核心后期装备来源链、循环依赖与提前获取风险审计 | **0 循环依赖**；`equipInventoryItem()` 严格阻断 R28 穿戴全部 6 件 R29+ 装备（已新增 `Supplement Test 9`）；同时如实记录生活技能采集/锻造仅卡技能等级不卡境界的既有机制特征。 | [STAGE18_3B1_EQUIPMENT_SOURCE_AUDIT.md](./STAGE18_3B1_EQUIPMENT_SOURCE_AUDIT.md) |
| **任务 E** | `wdcs-guaji` 与 `deppinthesky128.github.io` 只读 Git/GitHub 远端状态核查 | 确认 B1-1/B1-2 全部代码、测试及 **14 份历史报告已完整推送至 `origin/main`（`1f0b0c9`）** 并通过 Actions `46483716181` 同步至 Pages 仓库（`96df283`）。 | [STAGE18_3B1_GIT_STATE_AUDIT.md](./STAGE18_3B1_GIT_STATE_AUDIT.md) |
| **任务 F** | 自动化测试、Lint、TypeScript、构建复核 | `npm test` **256/256 PASS**（历史 253 零改动 + 新增 3），`npm run lint` / `npx tsc --noEmit` / `npm run build` 全部 `RC=0`。 | [STAGE18_3B1_VERIFICATION_TEST_REPORT.md](./STAGE18_3B1_VERIFICATION_TEST_REPORT.md) |

---

## 三、对验收核心三问的明确回答

1. **Q1：剥离人工注入后，B1-2 两件新防具（`eq_quasidi_astral_armor` + `eq_quasidi_void_greaves`）能否支撑真实 R28 开荒？**
   - **能，但必须依托 R28 前真实既有成长系统，不能靠 0 称号裸号。** 配备真实 `sect_taixu_immortal` + `pet_flame_qilin (Lv.1/T1)` + 鲲鹏第 4 阶 + 20 个合法称号时，三流派 100% 在线/离线稳定击败 `end_quasidi_1`（`0.70s`）；配齐 35 个 R28 前合法称号 + 3 个真实丹药 Buff 时，三流派 100% 在线/离线稳定击败 `end_quasidi_1` 与 `end_quasidi_10`（`0.35s / 0.70s`）。
2. **Q2：原 B1-2 报告中的 T2/T3/T4 数值结论是否可以直接当作“玩家真实合法上限”使用？**
   - **不可以。** 原 `buildLegalR28State()` 的 T1–T4 均包含人工压力注入（29 个泄漏天赋、超预算属性点、鲲鹏 5 阶绕过、8% 假词条、虚构 Buff），只能作为**模拟压力基线（`SIMULATED_STRESS_PROFILE`）**参考；真实可达上限应以本报告第五节的 `real_graduated_legal` / `real_high_invest_legal` 双轨数据为准。
3. **Q3：B1-1 与 B1-2 的代码和报告是否已经推送至 GitHub？**
   - **是的，均已推送并完成双仓库同步**（`wdcs-guaji@1f0b0c9` → `deppinthesky128.github.io@96df283`）；但本轮补证新增的 3 项测试与 6 份补证报告严格留在本地工作区，等待您审批后再决定是否提交推送。

---

## 四、待人工拍板事项（本阶段已停止，等待决策）

请确认下一步处理方向（在收到明确指令前，不修改任何生产代码，不执行 Git 提交/推送，不启动 B1-3）：

1. **是否修复测试基线失真（仅测试/审计工具层，不改正式数值）**：
   - 选项 1A（推荐）：批准在后续专项清理中修复 `buildBenchmarkPlayerStateForRealm()` 的 `unlockGate.requiredDefeatedBosses` 过滤漏洞，并将 `stage18_3b1.test.ts` 中 `buildLegalR28State()` 拆分为“纯真实可达套件”与“模拟压力套件”，彻底移除鲲鹏 5 阶绕过、错误宗门/宠物 ID、`8%` 假词条与虚构 `buff_v9_sea_elixir`。
   - 选项 1B：维持现有历史测试原样，仅保留本轮新增的 `Supplement Test 7–9` 作为双轨护栏。
2. **是否需要处理“零称号纯裸号 `real_open_bare` 无法三流派过 Q1”及边缘承伤在线/离线分歧**：
   - 选项 2A（推荐）：接受“R28 开荒需具备基础前 28 境系统（宗门 + 鲲鹏 4 阶 + 合法称号）”的设计前提，不调整当前 B1-2 防具数值，仅把边缘在线/离线分歧记入后续一致性优化队列。
   - 选项 2B：若希望“0 称号、0 宗门、0 鲲鹏的纯裸号”在剥离 29 个泄漏天赋后也能三流派稳过 Q1，则需要单独审批 B1-2 防具微调。
3. **是否批准将本轮 6 份补证报告与 3 项补证测试提交并推送至 GitHub `main`？**

---

## 五、人工审批后基线清理与决策落地记录

上述 3 项决策均已获人工明确批准并完成落地（游戏正式数值与战斗逻辑保持 **0 修改**）：

1. **测试与审计基线清理已完成**：
   - 修复 [`src/game/systems/globalBalanceAuditSystem.ts`](../../src/game/systems/globalBalanceAuditSystem.ts)：`getMonsterEffectiveRealm()` 接入 `SPECIAL_BOSS_CALIBRATION_TABLE`，使 R29 级 `special_boss_corpse_emperor` 天赋 `tal_mod_tahua_eternal` 不再泄漏入 R28；新增可选 `excludeCurrentRealmBosses` 参数供开荒态构筑严格过滤当前境首领门控天赋（R28 开荒 29 个泄漏天赋全部清零）。
   - 重构 [`src/game/stage18_3b1.test.ts`](../../src/game/stage18_3b1.test.ts)：将 R28 测试严格拆分为 **`buildRealReachableR28State()`（纯真实可达套件）** 与 **`buildSimulatedStressR28State()`（独立模拟压力套件）**，彻底清除鲲鹏五阶绕过、错误宗门/宠物 ID、`baseStats * 8%` 假词条、超支属性点与虚构 `buff_v9_sea_elixir`。
   - 清理后复验：`npm test` **`256/256` PASS**（`19.82s`），`npm run lint` + `npx tsc --noEmit` + `npm run build` 全部 `RC=0`。
2. **R28 开荒定位与一致性优化队列登记**：
   - 正式确认：**R28 开荒需依托基础前 28 境系统（太虚仙宗 + 炎麒麟 Lv.1 + 鲲鹏第 4 阶 + 合法称号），不调整现有 B1-2 防具数值**。
   - **已登记后续一致性优化项（Backlog）**：边缘贴血线承伤构筑（如零称号裸号 `sword vs Q1`、20 称号开荒 `blade/sword vs Q10`）在在线 tick 模拟与离线估算之间存在轻微“在线败/离线胜”分歧，纳入后续在线/离线一致性专项优化队列。
3. **提交与推送**：按批准将本轮 6 份补证报告、3 项补证测试及审计/测试基线清理提交并推送至 `deppinthesky128/wdcs-guaji` 的 `main` 分支。
