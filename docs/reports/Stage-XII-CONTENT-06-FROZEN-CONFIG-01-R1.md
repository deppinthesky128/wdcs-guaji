# Stage XII-CONTENT-06-FROZEN-CONFIG-01-R1 阶段验收报告

- **阶段**：Stage XII-CONTENT-06-IMPL-C-R1（材料经济冻结勘误与校验）
- **签发依据**：GPT 总策划裁决批准方案一（否决方案二）
- **分支 / 基线**：`test/xii-content-06-impl-c`，固定父提交 `69f48f45c2f2bc0ba36131928503b4d66bbadacb`（Tree `5d95239a1433922e92147fefc6930f74a8db44f7`），`main` 保护基线 `c795116671eca35e4986c8c38813f89dac7d8079`
- **版本演进**：原冻结配置 `v12.c06.frozen.1.0.0`（40 份零修改） → 叠加增量冻结勘误 `v12.c06.frozen.amendment.r1` → 生效版本 **`v12.c06.frozen.1.0.1`**
- **锚点关闭**：**`C06-IB-A05 = CLOSED_BY_FROZEN_AMENDMENT_R1`**

---

## 1. 根因确认与权威冻结修订（WP-R01 ~ WP-R03）

1. **根因确认**：`FROZEN-CONFIG-01`（`v12.c06.frozen.1.0.0`）内部存在 P1 级材料经济冲突——`15-residual-enemy-registry.json` 单杀期望掉落 `1.0 / 1.45 / 2.8 / 4.5` 在真实战斗结算下产生 `710.4 ~ 743.1 份/h`，超出 `14-purification-battle-config.json` / `20-material-registry.json` / `36-long-term-resource-flow.json` 长期目标 `85 / 70 / 60 / 50 份/h` 达 `8.36x ~ 14.86x`。IMPL-B 生产代码忠实实现了原冻结配置，不属于生产实现错误。
2. **正式冻结目标**：
   - 净世征战推荐材料时薪：**EX-01 = 85 份/h**、**EX-02 = 70 份/h**、**EX-03 = 60 份/h**、**EX-04 = 50 份/h**。
   - 净世挂机材料时薪保持不变：**20 / 15 / 12 / 10 份/h**（征战/挂机材料倍率 `4.25x / 4.67x / 5.00x / 5.00x`）。
   - 严格保持不变的权威项：本源属性点收益（征战 `2500/3500/4500/6000`，挂机 `900/1300/1750/2400`）、16 种残余敌人与 4 尊区域首领战斗属性及首通奖励（`150` 材料 + `1000/2500/4500/6500` 点）、主链/历史兑换配方（`5:1 / 4:1 / 4:1`；`1->10 / 5->1 / 10->1`）、510 颗超脱丹药与 6 件+20 终极装备总需求、历史玩家库存（不回收/不回溯）、原有 40 份冻结配置（字节零修改，`15-residual-enemy-registry.json` SHA-256 = `bcee7dbae4c6fecdd3f89d7e5ee01a1bec1e9ac62b14479953adfa14d436a0e4`）。
3. **掉落模型**：纯伯努利 `0` 或 `1`（`rng() < materialDropExpectedPerKill ? 1 : 0`），无最低保底 1、无 `/100` 缩放、无动态衰减或隐式上限。
4. **新增增量冻结资产**（`docs/design/volume12/content06/amendments/`）：
   - `01-material-economy-correction-r1.json`
   - `02-material-drop-authority-r1.json`
   - `03-material-economy-validation-r1.json`（SHA-256：`bfc194c6a1a70fe4cfcba429851130df82a0a31cd716f957c71410ee3c1c7c02`）

---

## 2. 16 种残余敌人正式 R1 掉落与 160,000 次生产实测抽样（WP-R02 / WP-R06）

每敌调用真实生产函数 `settleV12C06CombatVictory` 执行 **10,000 次**固定种子结算（共 **160,000 次**）：
- **全量单杀产出严格为 0 或 1**：`countGe2 = 0`（`allSamplesStrictly0Or1 = true`）
- **16/16 敌实测掉落率均落在 99% 置信区间内**（`allEnemiesWithin99Ci = true`）
- **理论时薪最大相对误差**：**`0.044%`**（远优于 `<= 1.0%` 门禁）

| 区域 | 怪物 ID | 类别 | 原值 | R1 正式值 | 刷新(s) | 冻结 TTK(s) | 理论时薪 | 10,000 次实测期望 |
|---|---|---|---:|---:|---:|---:|---:|---:|
| EX-01 | `c06_mob_ember_wisp` | normal | 1.00 | **0.1133** | 1.5 | 3.30 | 84.98 | 0.1133 ± CI |
| EX-01 | `c06_mob_dark_remnant_spirit` | normal | 1.45 | **0.1818** | 1.5 | 6.20 | 85.00 | 0.1818 ± CI |
| EX-01 | `c06_mob_shattered_acolyte` | elite | 2.80 | **0.3582** | 3.0 | 12.17 | 85.01 | 0.3582 ± CI |
| EX-01 | `c06_elite_origin_devourer_shade` | elite | 4.50 | **0.5117** | 3.0 | 18.67 | 85.01 | 0.5117 ± CI |
| EX-02 | `c06_mob_era_wreckage` | normal | 1.00 | **0.0933** | 1.5 | 3.30 | 69.98 | 0.0933 ± CI |
| EX-02 | `c06_mob_myriad_corroder` | normal | 1.45 | **0.1433** | 1.5 | 5.87 | 70.00 | 0.1433 ± CI |
| EX-02 | `c06_mob_severed_realm_general` | elite | 2.80 | **0.2878** | 3.0 | 11.80 | 70.01 | 0.2878 ± CI |
| EX-02 | `c06_elite_sunken_dao_shadow` | elite | 4.50 | **0.4103** | 3.0 | 18.10 | 70.00 | 0.4103 ± CI |
| EX-03 | `c06_mob_primordial_remnant_mass` | normal | 1.00 | **0.0762** | 1.5 | 3.07 | 60.03 | 0.0762 ± CI |
| EX-03 | `c06_mob_guixu_devourer` | normal | 1.45 | **0.1228** | 1.5 | 5.87 | 59.98 | 0.1228 ± CI |
| EX-03 | `c06_mob_ownerless_law` | elite | 2.80 | **0.2488** | 3.0 | 11.93 | 59.99 | 0.2488 ± CI |
| EX-03 | `c06_elite_chaos_dao_husk` | elite | 4.50 | **0.3555** | 3.0 | 18.33 | 60.00 | 0.3555 ± CI |
| EX-04 | `c06_mob_myriad_dao_echo` | normal | 1.00 | **0.0635** | 1.5 | 3.07 | 50.02 | 0.0635 ± CI |
| EX-04 | `c06_mob_annihilation_law_spirit` | normal | 1.45 | **0.1024** | 1.5 | 5.87 | 50.02 | 0.1024 ± CI |
| EX-04 | `c06_mob_disordered_origin` | elite | 2.80 | **0.2074** | 3.0 | 11.93 | 50.01 | 0.2074 ± CI |
| EX-04 | `c06_elite_terminus_dao_shadow` | elite | 4.50 | **0.2944** | 3.0 | 18.20 | 49.99 | 0.2944 ± CI |

*(完整 16 敌精确 `count0/count1/countGe2/empiricalDropPerKill/ci95/zScore` 见 `03-material-economy-validation-r1.json`。)*

---

## 3. 刷新时间勘误与混合路线口径对比（WP-R05 / WP-R07）

- **刷新时间勘误记录**：生产权威配置 `15-residual-enemy-registry.json` 与 `VOLUME12_C06_MONSTERS` 均为 **常规残余 1.5s、精英残余 3.0s**；历史 `Stage-XII-CONTENT-06-IMPL-B.md` 原文未作修改，此处正式记录勘误。
- **单敌 / 等权 / 70-30 常规精英混合 / 含切怪开销口径**（明确区分**按击杀次数加权**与**按活动时间加权**）：

| 区域 | 目标(份/h) | 单敌理论区间 | 等权(击杀权重) | 等权(时间权重) | 70/30(击杀权重) | 70/30(时间权重) | 70/30(+0.5s切怪) | 70/30(+1.0s切怪) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| EX-01 | 85 | 84.97 ~ 85.01 | 85.00 | 85.00 | 85.00 | 84.99 | 80.91 | 77.20 |
| EX-02 | 70 | 69.97 ~ 70.01 | 70.00 | 70.00 | 70.00 | 69.99 | 66.55 | 63.42 |
| EX-03 | 60 | 59.98 ~ 60.03 | 60.00 | 60.00 | 60.00 | 60.00 | 57.03 | 54.35 |
| EX-04 | 50 | 49.99 ~ 50.02 | 50.00 | 50.01 | 50.01 | 50.01 | 47.53 | 45.29 |

- **5 种子（`7, 42, 99, 12345, 777`）四档面板实测**（含刷新 + 0.5s 切怪开销）：
  - 低配面板（D3 - 1000pt / +10）：EX-01 `62.29/h`（全胜）、EX-02 `41.03/h`（全胜）、EX-03 `21.97/h`、EX-04 `4.68/h`
  - 推荐面板（D3 标准 / +15）：EX-01 `73.95/h`（全胜）、EX-02 `49.62/h`（全胜）、EX-03 `27.52/h`（全胜）、EX-04 `6.17/h`
  - 高配面板（D3 + 25000pt / +20）：EX-01 `98.13/h`（全胜）、EX-02 `66.98/h`（全胜）、EX-03 `39.04/h`（全胜）、EX-04 `13.61/h`
  - 无极道王冠 + 无冥土组合面板：EX-01 `73.95/h`（全胜）、EX-02 `49.62/h`（全胜）、EX-03 `27.52/h`（全胜）、EX-04 `6.17/h`（与标准推荐面板一致，无硬卡死）

---

## 4. 生产接线、Fail-Closed 守卫与长期资源流水复核（WP-R04 / WP-R08 ~ WP-R10）

1. **生产接线与 Fail-Closed**：`src/game/data/volume12Content06FrozenData.ts` 导入 R1 勘误并导出 `V12_C06_EFFECTIVE_CONFIG_VERSION = 'v12.c06.frozen.1.0.1'`、`validateV12C06MaterialEconomyAmendmentR1` 与 `V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY`；`V12_C06_RESIDUAL_REWARD_MAP` 保留 `originalMaterialDropExpectedPerKill` 与 `amendedMaterialDropExpectedPerKill` 溯源字段；`settleV12C06CombatVictory` 在 R1 校验失败或概率越界时返回 `AMENDMENT_R1_INTEGRITY_FAILED` 阻断结算，绝不静默回退旧高掉落。
2. **长期需求与单槽时间账复核**：
   - 510 颗超脱丹药总需求：`30,600 / 16,100 / 11,350 / 0`；6 件 +20 终极装备总需求：`12,000 / 9,000 / 7,500 / 1,800`；合并总需求：`42,600 / 25,100 / 18,850 / 1,800`。
   - 严格区分单活动槽互斥活动时长、离线挂机窗口与冷却时间，零负余额；明确历史 `~263h` 仅对应局部/万道直刷口径，而非全量毕业总时长。
3. **老存档兼容**：不回收已有库存，WDCS1 导出导入与 6 槽隔离完整保持。

---

## 5. 结论（WP-R12）

- **阶段裁决**：**`PASS`**
- **锚点状态**：`C06-IB-A05 = CLOSED_BY_FROZEN_AMENDMENT_R1`
- **自动恢复条件**：WP-R01 ~ WP-R12 全部 12 项门禁通过，具备自动进入 IMPL-C（WP-C00 ~ WP-C32）条件。
