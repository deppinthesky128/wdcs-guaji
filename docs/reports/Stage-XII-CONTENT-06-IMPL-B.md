# Stage XII-CONTENT-06-IMPL-B 正式实施与验收报告

> **阶段名称**：Stage XII-CONTENT-06-IMPL-B 【诸世净化·黑暗本源残余】净世挂机、净世征战与四大区域首领正式生产实施  
> **验收结论**：`PASS_WITH_ANCHORS`（IMPL-B 全部范围内生产玩法、战斗机制、整数结算、权限账本与回归验证已真实落盘并通过；保留明确声明的 SSR 静态渲染边界与后续 IMPL-C/D/E 未接线模块锚点）

---

## 01｜固定 Git 基线与保护边界核验

| 核验项 | 实际值 | 状态 |
| --- | --- | --- |
| 目标仓库 | `deppinthesky128/wdcs-guaji` | PASS |
| 固定父分支 / 提交 / Tree | `test/xii-content-06-impl-a` / `de098cfd25b6b763a17720397034528cf805b86d` / `78a8110cae8efb422bfbf27980e4ec19c76124ae` | PASS |
| 独立实施分支 / Worktree | `test/xii-content-06-impl-b` / `R:/wdcs/xii-content-06-impl-b` | PASS |
| `main` 保护基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（`merge-base` 一致，未修改/未合并/未强推/未建 PR） | PASS |
| 40 份 C06 冻结配置（`docs/design/volume12/content06/frozen/`） | `git diff` 变更文件数 = `0` | PASS |
| 121 份上游设计资产 / C04 & C05 冻结配置 | `git diff` 变更文件数 = `0` | PASS |
| 历史测试文件（C04 / C05 / IMPL-0 / IMPL-A） | `git diff` 变更文件数 = `0`（零修改） | PASS |
| 玩家境界上限（`REALMS.length`） | `30`（止步祭道境，未新增任何祭道之上境界） | PASS |

---

## 02｜核心生产实施清单（WP-B01 ~ WP-B22）

1. **模块接线开关（`src/game/systems/volume12Content06State.ts`）**：
   - `V12_C06_MODULE_WIRING` 仅开放：`foundationAndSave`、`mapAndStory`、`purificationIdle`、`purificationBattle`、`regionBoss`（共 5 项为 `true`）。
   - 7 项未来模块维持 fail-closed（`false`）：`materialExchange`、`threeEraInvestigation`、`copperCoffinChallenge`、`terminalEquipment`、`beyondPillCap`、`achievementBackfill`、`ui`。
2. **20 个 C06 实体注册与 `ANC-01` 全局倍率旁路**：
   - `src/game/data/volume12Content06FrozenData.ts` 完整导入冻结配置 `12/13/14/15/16/17`，注册 16 种残余敌人与 4 尊区域首领至 `VOLUME12_C06_MONSTERS` 并并入 `src/game/data/maps.ts` 的 `MONSTERS`，全部实体显式标记 `isV12C06Entity: true`。
   - `src/game/data/globalBalanceData.ts` 在 `applyModGlobalMonsterCalibration` 入口对 `monster.isV12C06Entity || isV12C06EntityId(monster.id)` 执行零畸变旁路，正式关闭 `ANC-01`。
3. **四项分离区域权限与 `C06-I0-A01`（`zoneAuth` 子项）关闭**：
   - `zoneAccess`、`zoneCombat`、`purificationIdleCert`、`bossDefeatedRecord` 严格按冻结配置 `11-purification-zone-certification-config.json` 从真结局状态与 `defeatedBosses` 实时派生（EX-01 凭 `map_access:EX-01` 解锁挂机认证，EX-02~04 凭对应前置区域首领真实击杀解锁），完全独立于铜棺进度，伪造存档布尔值在归一化时自动清洗。
4. **四阶净世挂机整数结算（`src/game/systems/volume12Content06System.ts` / `engine.ts` / `offlineSystem.ts` / `volume12PrimordialAttributeSystem.ts`）**：
   - 固定 60 秒周期、分母 60、精确整数余数守恒（`remainderNum` 与 `materialRemainderNum` 均维持 `0..59`），四阶标准速率为 `EX-01` 325 点/h（54 单位 + 10/60，20 精粹/h）、`EX-02` 500 点/h（83 + 20/60，15 碎片/h）、`EX-03` 800 点/h（133 + 20/60，12 结晶/h）、`EX-04` 1200 点/h（200 + 0/60，10 晶核/h）。
   - 在线 `advanceGame` 与离线 `calculateAndApplyOfflineProgress` 共享同一结算内核，单次离线严格按 `MAX_OFFLINE_SECONDS`（86,400 秒 / 24 小时）封顶（24h 精确产出 `78,000 / 120,000 / 192,000 / 288,000` 单位），具备时钟回拨防护、单槽互斥、背包满原子回滚与批次幂等去重；`volume12PrimordialAttributeSystem.ts` 仅对 `c06_idle:*` 离线挂机周期开放入账，C05 离线领取/离线自动分配与离线 C06 战斗仍 100% 禁止。
5. **离线 C06 战斗零收益阻断（`src/game/systems/offlineSystem.ts`）**：
   - 离线期间若活动为任意 C06 残余敌人或区域首领战斗，直接清空战斗态并转回静坐调息，产出严格为 0 击杀、0 属性单位、0 材料。
6. **四尊区域首领独立战斗机制模块（`src/game/systems/volume12C06CombatMech.ts` + `combatSystem.ts`）**：
   - 完全独立于十祖复生、C05 高原破源窗口与黑暗侵蚀写入（全程 `v12Corruption` 增量 = `0`）：
     - `c06_boss_ember_aggregate`（余烬聚合体）：60% HP 一次性 12% 有限护盾 + 每 15s 暗脉直伤（受 `getV12CorruptionResistance` 最高 0.85 抗蚀折减）。
     - `c06_boss_myriad_burial_spirit`（万界葬灵）：50% HP 一次性 8% 有限回复 + 每 18s 施加 5s 玩家输出 -15% 压制。
     - `c06_boss_primordial_guixu_beast`（原初归墟兽）：70% / 35% 双阶段 8s 20% 减伤 + 每 20s 有限非递归反击（严格上限 3 次）。
     - `c06_boss_myriad_annihilation_avatar`（万道寂灭化身）：70% / 35% 三阶段 8s 18% 法则压制 + 40% HP 一次性 12% 有限回复。
7. **统一奖励预算切分与 IMPL-A 阻断解除**：
   - 176 行统一奖励表当前切分为：`156` 行已接线（`120` 一次性 = `66,000` 点，含 4 尊首领首通 `1000/2500/4500/8000` = `16,000` 点 + 每次 150 专属材料；`36` 可重复）与 `20` 行未来预留关闭（`16` 一次性 = `34,000` 点 + `4` 可重复，铜棺与成就仍严格拒付 `MODULE_NOT_WIRED`）。
   - 击败 4 尊区域首领后自动解除 IMPL-A 的 `EX-02`~`EX-04` 地图与任务前置阻断；`EX-Q08` 仍保持受未接线 `copperCoffinChallenge` 阻断。
8. **最小可用净世净化 UI（`Volume12C06StoryPanel.tsx` / `Volume12View.tsx` / `App.tsx`）**：
   - 新增「净世净化」子页签，展示 4 个净化区、四项分离权限状态、净世挂机启停、4 尊区域首领与 16 种残余敌人入口，并在实时战斗 HUD 显示区域首领独立机制状态与净世挂机进度。

---

## 03｜真实生产引擎战斗实测（5 固定种子 `7, 42, 99, 12345, 777`）

### 3.1 四尊区域首领 5 档配置 × 5 种子实测矩阵

| 区域首领 | 冻结目标 TTK | 推荐配置（胜率 / 均时） | 无冠甲 D5（胜率 / 均时） | 无古地府 D6（胜率 / 均时） | 低配压测（胜率 / 均时） | 高配 D4（胜率 / 均时） | `v12Corruption` 写入 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `c06_boss_ember_aggregate`（EX-01） | `30–60s` | **5/5（41.2s）** | **5/5（40.5s）** | **5/5（37.7s）** | 5/5（54.5s） | 5/5（24.2s） | `0` |
| `c06_boss_myriad_burial_spirit`（EX-02） | `45–90s` | **5/5（67.6s）** | **5/5（65.9s）** | **5/5（68.9s）** | 0/5（-） | 5/5（37.0s） | `0` |
| `c06_boss_primordial_guixu_beast`（EX-03） | `60–120s` | **5/5（77.0s）** | **5/5（74.8s）** | **5/5（78.9s）** | 0/5（-） | 5/5（49.4s） | `0` |
| `c06_boss_myriad_annihilation_avatar`（EX-04） | `90–180s` | **5/5（131.8s）** | **5/5（127.8s）** | **5/5（134.4s）** | 0/5（-） | 5/5（93.0s） | `0` |

> 配置口径（严格对齐 DESIGN-02 合法成长夹具）：EX-01 推荐=`D3+12 + 25,900 点`、EX-02=`D3+15 + 47,900 点`、EX-03=`D3+18 + 120,900 点`、EX-04=`D3+20 + 305,900 点`；无冠甲/无古地府均以同档成长点通过 5/5，确认无任何冠甲或古地府硬门槛。

### 3.2 16 种残余敌人真实生产 TTK 与在线小时产出（`seed=42`，推荐配置）

| 区域 | 敌人 ID | 单杀 TTK | 理论击杀/h（含 1.5s 刷新） | 在线属性产出（点/h） | 对比挂机（点/h） | 材料期望（个/h） |
| --- | --- | --- | --- | --- | --- | --- |
| EX-01 | `c06_mob_ember_wisp` | 3.2s | 766.0 | 1,379 | 325（4.24×） | 766 |
| EX-01 | `c06_mob_dark_remnant_spirit` | 5.6s | 507.0 | 1,420 | 325（4.37×） | 735 |
| EX-01 | `c06_mob_shattered_acolyte` | 11.2s | 283.5 | 1,531 | 325（4.71×） | 794 |
| EX-01 | `c06_elite_origin_devourer_shade` | 17.2s | 192.5 | 1,444 | 325（4.44×） | 866 |
| EX-02 | `c06_mob_era_wreckage` | 2.8s | 837.2 | 2,093 | 500（4.19×） | 837 |
| EX-02 | `c06_mob_myriad_corroder` | 5.4s | 521.7 | 1,878 | 500（3.76×） | 757 |
| EX-02 | `c06_mob_severed_realm_general` | 10.6s | 297.5 | 2,172 | 500（4.34×） | 833 |
| EX-02 | `c06_elite_sunken_dao_shadow` | 16.6s | 198.9 | 2,009 | 500（4.02×） | 895 |
| EX-03 | `c06_mob_primordial_remnant_mass` | 3.2s | 766.0 | 2,604 | 800（3.26×） | 766 |
| EX-03 | `c06_mob_guixu_devourer` | 5.4s | 521.7 | 2,765 | 800（3.46×） | 757 |
| EX-03 | `c06_mob_ownerless_law` | 11.0s | 288.0 | 3,053 | 800（3.82×） | 806 |
| EX-03 | `c06_elite_chaos_dao_husk` | 16.8s | 196.7 | 2,911 | 800（3.64×） | 885 |
| EX-04 | `c06_mob_myriad_dao_echo` | 3.2s | 766.0 | 3,830 | 1,200（3.19×） | 766 |
| EX-04 | `c06_mob_annihilation_law_spirit` | 5.6s | 507.0 | 3,904 | 1,200（3.25×） | 735 |
| EX-04 | `c06_mob_disordered_origin` | 11.0s | 288.0 | 4,435 | 1,200（3.70×） | 806 |
| EX-04 | `c06_elite_terminus_dao_shadow` | 17.2s | 192.5 | 4,139 | 1,200（3.45×） | 866 |

### 3.3 长期成长数学模型推演（非 365 天真实游戏过程实测）

> **口径声明**：以下数据系基于已验证的 60s 整数挂机速率与一次性预算进行的**纯数学模型推演**，绝非 365 天真实游玩过程实测。

- 按当前已接线一次性预算 `66,000` 点（IMPL-A 50,000 + IMPL-B 16,000）+ 持续净世挂机（24h/天）：
  - **纯 EX-01 挂机（7,800 点/天）**：30 天累计约 `300,000` 点；90 天约 `768,000` 点。
  - **四阶梯进至 EX-04（28,800 点/天）**：稳定进入 EX-04 后，30 天净增 `864,000` 点，365 天净增 `10,512,000` 点（`105,120,000` 内部单位，远低于 `Number.MAX_SAFE_INTEGER` `9.007e15`，整数安全裕度超过 `8.5e7` 倍）。

---

## 04｜WP-B23 回归矩阵与父基线对照

| 验证项 | 命令 | 结果 | 备注 / 父基线对照 |
| --- | --- | --- | --- |
| TypeScript 检查 | `npm run lint`（`tsc --noEmit`） | `0` 错误（PASS） | 与父基线一致 |
| 生产构建 | `npm run build`（`vite build`） | PASS | 与父基线一致 |
| **IMPL-B 专项验收** | `npx tsx --test src/game/stage_xii_content_06_impl_b.test.ts` | **`10/10 PASS`**（194 处静态 `assert.*`） | 新增套件全绿 |
| **C05 回归（8 套件）** | `npx tsx --test src/game/*content_05*.test.ts` | **`99/99 PASS`** | 与父基线一致，零回归 |
| **C04 回归（4 套件）** | `npx tsx --test src/game/*content_04*.test.ts` | **`24/24 PASS`** | 与父基线一致，零回归 |
| IMPL-0 历史套件 | `npx tsx --test src/game/stage_xii_content_06_impl_0.test.ts` | `7/8 PASS`（1 处预期阶段演进差异） | 同父基线：`WP-05/06` 断言 `mapAndStory === false`（历史测试禁止修改） |
| IMPL-A 历史套件 | `npx tsx --test src/game/stage_xii_content_06_impl_a.test.ts` | 5 处预期阶段演进差异 | 全部源自 IMPL-B 正式开启 `purificationIdle` / `purificationBattle` / `regionBoss`（未来模块 `10 -> 7`、已接线奖励行 `132 -> 156`、一次性已接线点数 `50000 -> 66000`、`EX-02..04` 与 `EX-Q02` 不再被未接线模块阻断）；历史测试按规严禁修改 |
| 全量 `npm test` | `npm test` | C04/C05/IMPL-B 零回归 | 其余失败均为父基线既有历史 Stage 18 / 18.3 / 18.7 旧平衡断言（`Stage 18.1 Test 7`、`Stage 18.2 Test 9/10/11`、`Stage 18.3-A P1 Test 4`、`Stage 18.3-B-1 B1-1 Test 3`、`B1-2 Test 4/5/6`、`Supplement Test 7`、`B35-PHASE5/6`、`B35-R1.1-01`、`B35-R1-03`、`B35-R2-04`、`R4-GATE-06`）与上述 IMPL-0/IMPL-A 阶段切换差异，无任何 IMPL-B 引入的新增回归 |

---

## 05｜锚点账本与 IMPL-C 交接输入

1. **已关闭锚点**：
   - `ANC-01`（C06 实体全局倍率校准旁路）：**已关闭**（全部 20 个实体 100% 旁路验证通过）。
   - `C06-I0-A01`（`zoneAuth` 子项）：**已关闭**（四项分离权限全部由真结局与真实首领击杀严格派生，独立于铜棺）。
2. **保留锚点**：
   - `C06-IB-A01`（UI 验证级别）：当前净世净化面板仅完成 `renderToStaticMarkup` SSR 静态渲染与 `App.tsx` 真实回调接线核验，**不构成真实浏览器点击验收**，留待 IMPL-E 统一 UI 阶段补齐实机交互验证。
   - `C06-IB-A02`（未来模块边界）：7 个未来模块开关与 20 行未来奖励（`34,000` 点一次性 + 4 行可重复）保持 fail-closed，严禁在 IMPL-B 越界开放。
   - `C06-IB-A03`（历史阶段测试差异）：`stage_xii_content_06_impl_0.test.ts`（1 处）与 `stage_xii_content_06_impl_a.test.ts`（5 处）的阶段开关断言差异按禁止修改历史测试规则原样保留并记录。
3. **IMPL-C 交接输入**：
   - IMPL-C 将基于本分支 `test/xii-content-06-impl-b` 正式接线材料兑换（`materialExchange`）与超脱丹药上限扩张（`beyondPillCap`），直接消费本阶段已落盘的 5 种净化材料稳定产出（挂机 + 残余掉落 + 首领首通 150）。
   - 本阶段完成后立即停机，**未提前启动 IMPL-C / D / E**。
