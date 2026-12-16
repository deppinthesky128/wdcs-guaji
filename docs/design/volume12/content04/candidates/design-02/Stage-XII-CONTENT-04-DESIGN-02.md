# Stage XII-CONTENT-04-DESIGN-02｜诡异高原核心五图数值、资源及正式配置候选审查报告

> **阶段定位**：`DESIGN-02`（只读数值策划、资源预算、依赖验证与正式配置候选审查）  
> **执行 Agent**：Gemini Web Neon ｜ **总策划与最终裁决**：GPT  
> **固定审查基线**：仓库 `deppinthesky128/wdcs-guaji` ｜ 分支 `audit/xii-content-04-baseline-01` ｜ Commit `09018224fbd7d4f066199d219cfc94a52f22ab71` ｜ Tree `656a0da216f43cb8e430aadaf7faad9e596b6a64`  
> **受保护主干**：`main @ c795116671eca35e4986c8c38813f89dac7d8079`  
> **合规声明**：本阶段未修改任何生产源码、游戏配置、测试代码或历史报告；文中所有新增数值、参数、掉落、奖励与配置均标注为**候选（Candidate）**，最终冻结权归 GPT（`FROZEN-CONFIG`）。文中战斗模拟均为基于生产公式的**离线离散时间步公式估算（Formula Estimation）**，非完整生产引擎实跑结果。

---

## 1. 生产基线核验

基于 `audit/xii-content-04-baseline-01`（`09018224fbd7d4f066199d219cfc94a52f22ab71`）与 `docs/reports/Stage-XII-CONTENT-04-AUDIT-01.md` 及 `docs/design/volume12/content04/baseline/` 全部 8 份基线 JSON 核验如下：

- **核心五图范围**：`XII-17`（`xii_m17_ancestor_slumber_gate`）、`XII-18`（`xii_m18_myriad_emperor_bastion`）、`XII-19`（`xii_m19_dark_stone_palaces`）、`XII-20`（`xii_m20_ancestor_slumber_court`）、`XII-21`（`xii_m21_plateau_consciousness_abyss`），共 5 张既有世界地图，**零新增世界地图**。
- **既有生产资产保留**：
  - 既有探索节点 **10 个**（`XII-17` 1 个、`XII-18` 2 个、`XII-19` 2 个、`XII-20` 2 个、`XII-21` 3 个），ID 与既定奖励/标志位完整保留。
  - 既有核心主线 **6 条**（共 **8 项**既有目标，含 `q_v12_ch5_04_slumber_gate` 与 `q_v12_ch6_01..05`）完整保留。
  - 既有核心怪物 **2 只**：`v12_mob_core_legion_xianwang`（`XII-18` 军团诡异仙王，Lv338，HP `2.5e26`）与 `v12_boss_core_palace_emperor`（`XII-19` 始祖亲随镇殿仙帝，Lv352，HP `8.0e27`）。
- **核心生产公式核验**：
  - `src/game/systems/v12ScalingMath.ts`：面板倍乘上限 `M_panel = min(6075, M_realm * M_gear * M_sys)`。
  - `src/game/systems/volume12System.ts`（`evaluateV12CombatMechFactor`）：`targetOrder` 当前硬编码为 `11`（`plateau_consciousness`）、`10`（`v12_ancestor`）、`8`（`v12_boss_core_palace_emperor`、`anlan_altar_protector`）、`5`（`level >= 340`）、`2`（`level >= 325`）。当 `orderDelta >= 0` 时 `offenseMult = min(1.2, 1 + delta*0.04)`、`defenseTakenMult = max(0.84, 1 - delta*0.025)`；当 `orderDelta < 0` 时 `offenseMult = max(0.55, 1 - gap*0.065)`、`defenseTakenMult = min(1.15, 1 + gap*0.025)`。
  - `src/game/systems/combatSystem.ts`：玩家有效伤害计入敌方护甲折减、无视防御与暴击倍率；Boss 攻击计入 `ignoreDefRate` 与玩家减伤。

---

## 2. 86 节点映射矩阵

五图共计 **86 个探索节点**（`10` 个既有生产节点保留 + `76` 个新增候选节点 `node_v12_c04_*`），分布严格对齐 GPT 确认规模（完整逐行映射见配套交付物 `node-mapping-86.csv`）：

| 地图 ID | 地图名称 | 权限门控 | 主线节点（既有+新增） | 支线节点 | 隐藏节点 | 重复节点 | 合计 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `xii_m17_ancestor_slumber_gate` | 始祖沉眠门庭 | P4 | 5（1+4） | 3 | 2 | 2 | **12** |
| `xii_m18_myriad_emperor_bastion` | 万帝镇守城 | P5 | 6（2+4） | 5 | 3 | 2 | **16** |
| `xii_m19_dark_stone_palaces` | 黑暗石殿群 | P5 | 13（2+11） | 5 | 4 | 2 | **24** |
| `xii_m20_ancestor_slumber_court` | 始祖沉眠庭 | P6 | 6（2+4） | 4 | 3 | 3 | **16** |
| `xii_m21_plateau_consciousness_abyss` | 高原意识深渊 | P6 / P7 | 7（3+4） | 4 | 4 | 3 | **18** |
| **合计** | **5 张核心地图** | **P4–P7** | **37（10+27）** | **21** | **16** | **12** | **86** |

关键既有节点保留清单（10 处 ID 零改动）：
1. `node_v12_m17_unseal_core_gate`（17-05，启封核心大门）
2. `node_v12_m18_legion_orders_audit`（18-01，截取军团调令）
3. `node_v12_m18_perimeter_seal_telemetry`（18-05，外围封锁测绘 → `ev_core_l1_seal_matrix`）
4. `node_v12_m19_palaces_survey`（19-01，测绘十殿道则差异）
5. `node_v12_m19_palace_anomaly_array`（19-12，石殿异常矢谱 → `ev_core_l1_anomaly_vector`）
6. `node_v12_m20_revival_circuit_study`（20-01，破译沉眠滋养回路）
7. `node_v12_m20_coffin_source_dissection`（20-05，古棺原初供能剖解）
8. `node_v12_m21_consciousness_spectrum`（21-01，测绘高原意识波谱）
9. `node_v12_m21_deep_vein_cross_verify`（21-05，深层双极互证 → `ev_core_l2_deep_cross_verify`）
10. `node_v12_m21_severed_vein_topology`（21-07，核心断脉坐标测绘 → `ev_core_l3_severed_vein_map`，门控 P7）

---

## 3. 12 位新增 Boss 完整数值表（含保留 2 位生产怪）

所有新增数值均为**候选（Candidate）**，完整字段见 `boss-stats-14.csv`。新增 11 位镇守/十殿 Boss（`Lv347–351`）三围严格置于 `v12_boss_anlan_jidao`（`2.1e27 / 2.85e25`）与 `v12_boss_core_palace_emperor`（`8.0e27 / 9.5e25`）之间；`v12_boss_core_consciousness_echo`（`Lv354`）定位 `XII-21`（P6/半步七重）高难挑战首领。

| Boss ID | 名称 | 状态 | 地图 | Lv | HP | ATK | DEF | 攻速 | 忽视防御 | 刷新/有效(s) |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `v12_mob_core_legion_xianwang` | 军团诡异仙王 | 保留 | XII-18 | 338 | 2.50e26 | 2.20e25 | 1.30e25 | 1.25 | 0.45 | 0 / 0 |
| `v12_boss_core_city_warden` | 镇守城总执令 | 候选新增 | XII-18 | 347 | 3.20e27 | 6.80e25 | 2.40e25 | 1.38 | 0.62 | 2400 / 3600 |
| `v12_boss_core_attendant_blood` | 第一殿·血祭亲随 | 候选新增 | XII-19 | 348 | 3.80e27 | 7.20e25 | 2.60e25 | 1.35 | 0.60 | 2400 / 3600 |
| `v12_boss_core_attendant_wither` | 第二殿·枯寂亲随 | 候选新增 | XII-19 | 348 | 4.00e27 | 7.40e25 | 2.75e25 | 1.35 | 0.62 | 2400 / 3600 |
| `v12_boss_core_attendant_erosion` | 第三殿·蚀魂亲随 | 候选新增 | XII-19 | 349 | 4.30e27 | 7.60e25 | 2.90e25 | 1.38 | 0.65 | 2400 / 3600 |
| `v12_boss_core_attendant_cycle` | 第四殿·轮灭亲随 | 候选新增 | XII-19 | 349 | 4.20e27 | 7.80e25 | 2.95e25 | 1.40 | 0.65 | 2400 / 3600 |
| `v12_boss_core_attendant_void` | 第五殿·虚空亲随 | 候选新增 | XII-19 | 349 | 4.60e27 | 8.00e25 | 3.10e25 | 1.40 | 0.68 | 2400 / 3600 |
| `v12_boss_core_attendant_burial` | 第六殿·葬道亲随 | 候选新增 | XII-19 | 350 | 5.00e27 | 8.30e25 | 3.30e25 | 1.42 | 0.68 | 2400 / 3600 |
| `v12_boss_core_attendant_soul` | 第七殿·镇魂亲随 | 候选新增 | XII-19 | 350 | 5.30e27 | 8.50e25 | 3.45e25 | 1.42 | 0.70 | 2400 / 3600 |
| `v12_boss_core_attendant_reversal` | 第八殿·逆乱亲随 | 候选新增 | XII-19 | 350 | 5.20e27 | 8.70e25 | 3.55e25 | 1.45 | 0.70 | 2400 / 3600 |
| `v12_boss_core_attendant_defilement` | 第九殿·垢染亲随 | 候选新增 | XII-19 | 351 | 5.80e27 | 9.00e25 | 3.80e25 | 1.45 | 0.72 | 2400 / 3600 |
| `v12_boss_core_attendant_origin` | 第十殿·原初亲随 | 候选新增 | XII-19 | 351 | 6.00e27 | 9.20e25 | 3.95e25 | 1.48 | 0.72 | 2400 / 3600 |
| `v12_boss_core_palace_emperor` | 始祖亲随镇殿仙帝 | 保留+挂载 | XII-19 | 352 | 8.00e27 | 9.50e25 | 5.20e25 | 1.45 | 0.70 | 3600 / 5400 |
| `v12_boss_core_consciousness_echo` | 高原聚合意识投影 | 候选新增 | XII-21 | 354 | 1.40e28 | 1.45e26 | 8.20e25 | 1.48 | 0.75 | 2400 / 3600 |

> **工程建议（IMPL-B）**：建议在 `evaluateV12CombatMechFactor` 中为新增 Boss 显式注册 `targetOrder`（`city_warden = 6`、十殿亲随 `= 6`、`consciousness_echo = 7`，维持 `palace_emperor = 8`），避免落入 `level >= 340` 的默认阶位 `5`。

---

## 4. 十殿机制参数表（含不变量与防卡死审查）

十殿亲随完整机械规格见 `ten-palace-mechanics.json`，全部遵循四项生产级硬约束：
1. **有限终止性**：所有回血、护盾、复生、无敌均设严格硬上限（每战至多 `1` 次复生或 `<= 2` 次锁血窗），严禁复制外围 `R0–R4` 重凝模板。
2. **有效攻击与防跳过**：高攻速（`2.25/s`）与低攻速下，周期性计时器均设置**半周期初始偏置**（如 `wither`/`origin` 初始 `6s`、`soul` 初始 `7s`、`defilement` 初始 `5s`），确保标准开战窗口内必触发（`mech_triggers >= 1`）。
3. **离线等价与乘区隔离**：所有机制仅依赖开战快照参数与确定性战斗状态字段，在 `offlineCombat.ts` 中具备确定性等价结算；不污染非 V12 Boss 与既有关卡乘区。

| 殿序 / Boss ID | 机制类型 | 核心基础参数（无准备） | 机关准备弱化后参数（完整准备） | 硬上限与防卡死保证 |
| --- | --- | --- | --- | --- |
| 1. `attendant_blood` | 血祭战意叠层 | 每 2 次有效攻击叠 1 层 `+4% ATK`（上限 10 层=+40%） | `K04` 准备：`+2.5%`/层（上限 8 层=+20%） | 无回血无护盾，纯输出压力 |
| 2. `attendant_wither` | 枯寂衰微光环 | 初始 6s、每 12s 触发 `4s` 玩家攻速 `-25%` | `K04` 准备：攻速 `-12%`（持续 `3s`） | 仅影响攻速，不锁玩家技能 |
| 3. `attendant_erosion` | 蚀魂侵蚀脉动 | 每受 4 次有效攻击附加 `1.2*(1-res)` 侵蚀 | `K04` 准备：每 6 次攻击触发，`0.6*(1-res)` | 受 `corruption_res` 正常减免 |
| 4. `attendant_cycle` | 轮灭残壳（唯一有限复生） | HP 归 0 时触发 `1` 次复生（恢复 `18% HP`），附带 `3s` 护盾 `8% HP` | `K05` 准备：复生仅 `10% HP`，无护盾 | 全局硬上限 `maxRevives = 1` |
| 5. `attendant_void` | 虚空折跃闪避 | HP `65% / 30%` 触发 `3s` `+30%` 闪避窗（共 2 次） | `K05` 准备：闪避仅 `+15%`（`2s`） | 硬上限 2 次，可被命中率抵消 |
| 6. `attendant_burial` | 葬道镇墓重盾 | HP `60% / 25%` 开启 `12% HP` 护盾（持续 5s） | `K05` 准备：护盾 `6% HP`（持续 3s） | 硬上限 2 次，超时自动破碎 |
| 7. `attendant_soul` | 镇魂沉默压制 | 初始 7s、每 14s 触发 `3.5s` 玩家普攻伤害 `-28%` | `K05` 准备：压制 `-14%`（持续 `2.5s`） | 非硬控，不影响出招计数 |
| 8. `attendant_reversal` | 逆乱伤害偏折 | HP `< 45%` 进入狂乱：受击 `18%` 偏折减免 + `+22% ATK` | `K06` 准备：偏折 `8%` + `+10% ATK` | 单次阈值触发，不可叠加 |
| 9. `attendant_defilement` | 垢染污浊爆发 | 初始 5s、每 10s 造成 `120% ATK` 额外侵蚀打击 + `1.8*(1-res)` 侵蚀 | `K06` 准备：倍率 `90%`，侵蚀 `0.9*(1-res)` | 固定时间轴，低DPS亦不无限拖延 |
| 10. `attendant_origin` | 原初微缩护盾 | 初始 6s、每 12s 生成 `10% HP` 原初护盾（至多 `2` 次）+ `+15%` 减伤 | `K06` 准备：护盾 `5% HP` + `+8%` 减伤 | 硬上限 `maxShields = 2` |

---

## 5. 镇守城机制（`v12_boss_core_city_warden`）

- **定位**：`XII-18 万帝镇守城` 军团总执令（P5 门槛校验首领）。
- **核心机制 — 军团阵地共振**：
  - 开战携带 **3 层军团调令共振**（每层 `+12% ATK`、`+8%` 减伤，共 `+36% ATK`、`+24%` 减伤）。
  - 玩家完成 `K03`（万帝军团阵列机关）后获得 `flag_v12_c04_k03_cleared`：开战自动剥离 **2 层**共振（仅剩 `1` 层：`+12% ATK`、`+8%` 减伤），并在 `HP 50%` 时不再召唤军团增幅脉冲。
  - 若完成 `q_v12_c04_side_03`（支线军团残令拆解），可额外削减残余 `4%` 减伤（严格不作为主线硬锁）。
- **公式估算表现**：`Low`（半步六重）无准备 `9.2s`（承伤 `2.7%`）→ 完整准备 `8.2s`（承伤 `1.6%`）；`Normal` `3.0s → 2.5s`。

---

## 6. 石殿总镇守者机制（`v12_boss_core_palace_emperor`）

- **生产基线保留**：严格保留既定三围 `HP 8.0e27`、`ATK 9.5e25`、`DEF 5.2e25`、`respawn 3600s -> 5400s`。
- **+20% 意识增幅精确定义（候选）**：
  - 为避免直接篡改生产冻表 `HP`，建议将「未破高原意识前的 +20% 增幅」精确实现为：**ATK × 1.20（`1.14e26`）+ 额外减伤 `+16.67%`（等效提升 20% 有效防御/坦度）**。
  - **逐级解除曲线**：
    - 未破 `K06`（十殿合流封印阵）：全额承受 `+20%` 意识增幅；
    - 部分准备（`K06` 完成 ≥2 阶段或仅完成 `XII-19` 压制节点）：增幅降至 `+10%`（ATK × 1.10，减伤 `+9.09%`）；
    - 完整准备（`flag_v12_c04_k06_cleared`）：增幅完全归 `0%`（回归生产纯正 `1.00×`）。
- **阶段护盾保留**：维持既有 `HP 60% / 30%` 护盾，确保 `3× High` 极端高 DPS 下不出现状态机卡死，`Low` 完整准备 TTK `22.8s`（承伤 `19.5%`）。

---

## 7. 意识投影机制（`v12_boss_core_consciousness_echo`）

- **定位**：`XII-21`（P6）深渊终战测试标杆，**严守与 `XII-24` 终极主意识的绝对隔离**（不触发 `XII-24` 终局标志、不授予 P8 权限、不计入终极意识击杀）。
- **20 秒周期三相波谱循环（候选）**：
  - `0s–8s`【意识凝缩】：Boss 减伤 `+35%`（完整准备 `K09+K10` 后降至 `+20%`）。
  - `8s–14s`【频谱压制】：玩家输出 `-25%`（准备后 `-15%`），并附加有限侵蚀 `2.5*(1-res)`（准备后 `1.5*(1-res)`）。
  - `14s–20s`【波谱失稳】：Boss 自身易伤 `+20%`（准备后 `+30%`），为玩家提供明确爆发窗口。
- **公式估算表现**：`Low`（半步六重越阶挑战）`55.7s（承伤 119%，存在翻车风险）→ 45.5s（承伤 97.5% 险胜）`；`Normal`（半步七重推荐）`16.1s → 14.2s`（承伤 `22.6% → 16.0%`）；`High` `6.3s → 4.9s`。

---

## 8. 玩家战斗模拟（公式估算）

本模拟基于 `v12ScalingMath.ts`、`combatSystem.ts` 与 `volume12System.ts` 构造 3 档 `R29` 合法成长样本（锚定 `Stage-XII-CONTENT-03-BALANCE-01.md` `G0/G5`），执行 `13 Boss × 3 成长 × 3 准备 = 117 组` 离散时间步（`dt=0.1s`）模拟（全量数据见 `combat-growth-simulation.csv`）：

- **Low（半步六重·P5·V12-T2+0）**：`M_panel = 208.98`（`ATK 1.188e26, DEF 2.621e26, HP 2.691e27, aspd 1.85, res 0.85`）
- **Normal（半步七重·P6·T2+部分T3）**：`M_panel = 444.60`（`ATK 2.907e26, DEF 6.412e26, HP 6.583e27, aspd 2.05, res 0.85`）
- **High（半步八重·P7·V12-T3全套）**：`M_panel = 923.52`（`ATK 6.826e26, DEF 1.506e27, HP 1.546e28, aspd 2.25, res 0.85`）

| 代表 Boss | Low 无准备 TTK / 承伤 | Low 满准备 TTK / 承伤 | Normal 满准备 TTK | High 满准备 TTK | 准备收益特征 |
| --- | --- | --- | --- | --- | --- |
| `city_warden` | 9.2s / 2.7% | 8.2s / 1.6% | 2.5s | 0.9s | TTK 缩短 10.9%，承伤降 40.7% |
| `attendant_blood` | 9.8s / 1.7% | 9.8s / 1.7% | 3.0s | 0.9s | 叠层上限降半，稳定触发 14 次 |
| `attendant_cycle` | 15.0s / 4.5% | 13.9s / 4.3% | 6.0s | 3.4s | 取消复生护盾，复生降至 10% |
| `attendant_defilement` | 14.1s / 10.1% | 14.1s / 10.1% | 4.4s | 1.4s | 抑制爆发倍率与侵蚀累加 |
| `attendant_origin` | 15.7s / 11.8% | 15.2s / 11.3% | 4.4s | 1.4s | 周期护盾减半 |
| `palace_emperor` | 27.1s / 37.0% | 22.8s / 19.5% | 6.9s | 2.3s | 去除 +20% 增幅，TTK 降 15.9% |
| `consciousness_echo` | 55.7s / 119.0% | 45.5s / 97.5% | 14.2s | 4.9s | `Low` 越阶极险，`Normal` 稳过 |

- **极端边界验证（公式估算）**：
  - **高输出（`3× High`）**：`city_warden` ~ `0.57s`、`palace_emperor` ~ `1.44s`、`consciousness_echo` ~ `2.54s`，均无状态机锁死。
  - **低输出（`0.5× Low`）**：`city_warden`（~`42.9s`）、`attendant_cycle`（~`59.8s`）、`attendant_defilement`（~`91.3s`）均在 `120s` 内结束；`palace_emperor`（~`152.3s`）与 `consciousness_echo`（~`483.9s`）在半血线低于合法 P5/P6 门槛时自然超时惩罚，符合门槛设计。

---

## 9. 研究百分比守恒

严格遵守生产 `research-authority-matrix.json` 的三条研究轨道上限与零第 4 百分比轨道规则：

| 研究轨道字段 | 既有自然来源 | 新增/核心自然来源 | 主动动作来源 | 理论总量 / 硬上限 | 守恒校验 |
| --- | --- | --- | --- | --- | --- |
| `consciousnessPct`（高原意识研究） | 前置+核心主线至 XII-21 合计 `85%` | `XII-24` 预留 `10%` | `5%` | `100% / 100%` | **守恒（不新增额外 %）** |
| `primordialPct`（原初本质研究） | 全卷自然合计 `20%` | — | `80%` | `100% / 100%` | **守恒（不新增额外 %）** |
| `revivalPct`（复活机制研究） | 主线自然至 P6 达 `65%` | `XII-23` 预留 `15%` | 主线 `20%`（+可选古地府 `40%`） | `100%（硬封顶）` | **守恒（古地府不卡 P7）** |

- **铁律**：所有 `76` 个新增探索节点及全部 `ev_core_*` 证据节点，其 `researchPctDelta` 均严格为 **`0`**；新增内容仅通过 `L1` 碎片、`L2` 样本（一次性 12 份）与证据旗标服务既有研究轨道，绝不虚增第 4 条研究百分比或突破 100% 账本。

---

## 10. 权限与证据矩阵（P4–P10 零变更）

完整保留 `evaluateV12AuthorityTierEvidence` 对 `P4` 至 `P10` 的权限门控与拒绝原因，**零修改既有权限门槛**：

| 权限等级 | 准入范围 | 关联核心证据 `ev_core_*`（`researchPctDelta = 0`） | 关联新增显性追踪 |
| --- | --- | --- | --- |
| `P4` | `XII-17` 沉眠门庭、冲击半步四/五重 | — | `17-05` 启封核心大门 |
| `P5` | `XII-18`、`XII-19`、古地府 `H04`、半步六重 | `ev_core_l1_seal_matrix`（`18-05`）<br>`ev_core_l1_anomaly_vector`（`19-12`） | `node_v12_c04_m18_04`（阵网校验）<br>`node_v12_c04_m19_13`（十殿合流校验） |
| `P6` | `XII-20`、`XII-21`（除 21-07）、半步七重 | `ev_netherworld_h04_revival_origin`（可选）<br>`ev_netherworld_core_return_sync`（可选）<br>`ev_core_l2_deep_cross_verify`（`21-05`） | `node_v12_c04_m20_04`（古棺回流校验）<br>`node_v12_c04_m21_04`（深渊波谱校验） |
| `P7` | `21-07` 断脉拓扑、`XII-22` 准入、半步八重 | `ev_core_l3_severed_vein_map`（`21-07`） | 严格隔离不提前授 `P8` |

---

## 11. 一次性奖励预算（92 行账本严格守恒）

全部一次性奖励来源均登记于 `reward-source-ledger.csv`（共 `92` 行，含唯一 `settlementSourceId` 防重领与溢出回滚），汇总如下：

| 来源类别 | 账本行数 | 铜钱（Copper） | L1 碎片 | L2 高密度样本 | 净蚀/辅助丹药 | 幽冥黑金（BG） | 道痕 / 永久属性 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 新增主线探索节点（`node_main`） | 27 | 121,500,000 | 81 | **8** | 6 | 22 | 0 / 0 |
| 新增支线探索节点（`node_side`） | 21 | 84,000,000 | 42 | **2** | 0 | 0 | 0 / 0 |
| 隐藏事件节点（`node_hidden`） | 16 | 88,000,000 | 48 | **2** | 16 | 0 | 0 / 0 |
| 重复节点首赏（`node_repeat` 仅第1次） | 12 | 36,000,000 | 24 | **0** | 12 | 2 | 0 / 0 |
| 独立机关（`K03` 奖励） | 1 | 5,000,000 | 8 | 0 | 2 | 2 | 0 / 0 |
| 12 条新增支线任务（`side_quest`） | 12 | 72,000,000 | 37 | 0 | 0 | 0 | 0 / 0 |
| 3 项收藏成就（`collection_achievement`） | 3 | 80,000,000 | 0 | 0 | 0 | 0 | 0 / 0 |
| **合计（C04 新增一次性总计）** | **92** | **486,500,000** | **240** | **12** | **36** | **26** | **0 / 0** |
| **GPT 预算上限对比** | — | **≤ 500,000,000**（余 13.5M） | **240 / 240** | **12 / 12** | **36 / 36** | 补充供应 | **0 / 0（150道痕上限保留）** |

---

## 12. 重复资源收益（12 重复节点 + 14 怪时薪对照）

### 12.1 12 处重复探索节点（第 2+ 次循环收益，0 L2 产出）
严格维持 `CONTENT-03` 设定的 **3 处持续 L2 节点（`14-10 / 15-12 / 16-12`）** 唯一性；`C04` 全部 12 处重复节点第 1 次发放首赏（记入 92 行一次性账本），第 2 次起仅产出 **铜钱 + L1 碎片 + 幽冥黑金（部分）**，**L2 产出严格为 0**：

| 节点编号与地图 | 耗时 / 冷却（总周期） | 理论轮次/h | 第 2+ 次单次候选产出 | 折算理论时薪（Copper / L1 / BG） |
| --- | --- | ---: | --- | --- |
| `17-11` (`XII-17`) | 35s / 180s (215s) | 16.74 | Copper 1.60M + L1 × 2 | 26.79M/h ｜ L1 33.49/h |
| `17-12` (`XII-17`) | 40s / 240s (280s) | 12.86 | Copper 2.10M + L1 × 3 | 27.00M/h ｜ L1 38.57/h |
| `18-15` (`XII-18`) | 40s / 240s (280s) | 12.86 | Copper 2.20M + L1 × 3 + BG × 1 | 28.29M/h ｜ L1 38.57/h ｜ BG 12.86/h |
| `18-16` (`XII-18`) | 45s / 300s (345s) | 10.43 | Copper 2.80M + L1 × 4 + BG × 1 | 29.22M/h ｜ L1 41.74/h ｜ BG 10.43/h |
| `19-23` (`XII-19`) | 45s / 240s (285s) | 12.63 | Copper 2.40M + L1 × 3 + BG × 1 | 30.32M/h ｜ L1 37.89/h ｜ BG 12.63/h |
| `19-24` (`XII-19`) | 50s / 300s (350s) | 10.29 | Copper 3.00M + L1 × 4 + BG × 2 | 30.86M/h ｜ L1 41.14/h ｜ BG 20.57/h |
| `20-14` (`XII-20`) | 45s / 240s (285s) | 12.63 | Copper 2.50M + L1 × 4 | 31.58M/h ｜ L1 50.53/h |
| `20-15` (`XII-20`) | 50s / 300s (350s) | 10.29 | Copper 3.20M + L1 × 5 | 32.91M/h ｜ L1 51.43/h |
| `20-16` (`XII-20`) | 55s / 300s (355s) | 10.14 | Copper 3.40M + L1 × 5 + BG × 1 | 34.48M/h ｜ L1 50.70/h ｜ BG 10.14/h |
| `21-16` (`XII-21`) | 45s / 240s (285s) | 12.63 | Copper 2.70M + L1 × 4 + BG × 1 | 34.11M/h ｜ L1 50.53/h ｜ BG 12.63/h |
| `21-17` (`XII-21`) | 50s / 300s (350s) | 10.29 | Copper 3.50M + L1 × 5 + BG × 2 | 36.00M/h ｜ L1 51.43/h ｜ BG 20.57/h |
| `21-18` (`XII-21`) | 55s / 300s (355s) | 10.14 | Copper 3.80M + L1 × 6 + BG × 2 | 38.54M/h ｜ L1 60.85/h ｜ BG 20.28/h |

- **与 `CONTENT-03` 基准对照**：`C03` 三处 L2 站周期为 `14-10`（220s / 16.36份/h）、`15-12`（285s / 18.95份/h）、`16-12`（350s / 20.57份/h）。`C04` 12 处节点周期分布于 `215s–355s`（`10.14–16.74 次/h`），完全复用单槽互斥与冷却墙钟机制，**不冲击 `C03` 持续 L2 站定位**。

### 12.2 14 只核心怪物/Boss 理论时薪对照（对比 `ancestor_remnant_shadow` 47.82M/h）
- `v12_boss_ancestor_remnant_shadow`（C03 `XII-13` 基准）：实战时薪 **`47.82M/h`**。
- `C04` 新增 Boss 因有效刷新长（`3600s` 即 `1.00 杀/h`；`palace_emperor` `5400s` 即 `0.67 杀/h`），单刷挂机理论铜钱时薪严格可控：
  - `city_warden`（XII-18）：`80.00M/h`（XP `4.20e21/h`，BG `3–5/h`）
  - 十殿亲随 1–10（XII-19）：`88.50M/h` ~ `122.50M/h`（XP `5.00e21–8.00e21/h`，L1 `2–5/h`）
  - `palace_emperor`（XII-19 既有保留）：`213.33M/h`（XP `8.00e21/h`）
  - `consciousness_echo`（XII-21）：`220.00M/h`（XP `1.60e22/h`，BG `6–8/h`）
- 梯度合理（约为 C03 道影的 `1.67×–4.60×`），且与 `P5–P6` 铜钱消耗量级匹配，无刷钱膨胀风险。

---

## 13. 主线任务追加目标（6 主线保留 8 目标 + 显性追踪 + 不回锁）

- **既有 6 主线 8 目标完整保留**：`q_v12_ch5_04_slumber_gate`（1）、`q_v12_ch6_01_bastion`（2）、`q_v12_ch6_02_stone_palaces`（2）、`q_v12_ch6_03_slumber_court`（1）、`q_v12_ch6_04_consciousness_abyss`（1）、`q_v12_ch6_05_severed_vein_survey`（1）原有目标、铜钱与旗标奖励**零改动**。
- **候选追加目标结构**：
  - `q_v12_ch5_04_slumber_gate`：追加 `17-01..17-04` 4 项门庭核验探索目标（含 `P5` 准入前置显性进度）。
  - `q_v12_ch6_01_bastion`：追加 `city_warden` 击杀（1）及 `18-02..18-04`（含隐性权限节点 `node_v12_c04_m18_04` 阵网校验）。
  - `q_v12_ch6_02_stone_palaces`：追加 **10 位十殿亲随（`attendant_blood`..`attendant_origin`）逐一击杀目标**（10 项）及 `node_v12_c04_m19_13`（十殿合流校验）。
  - `q_v12_ch6_03_slumber_court`：追加 `20-02..20-04`（含 `node_v12_c04_m20_04` 古棺回流校验）。
  - `q_v12_ch6_04_consciousness_abyss`：追加 `consciousness_echo` 击杀（1）及 `21-02..21-04`（含 `node_v12_c04_m21_04` 深渊波谱校验）。
  - `q_v12_ch6_05_severed_vein_survey`：追加 `21-06` 断脉前导校验目标。
- **旧档不回锁铁律**：沿用 `C03` 兼容规则——若旧存档对某主线已处于 `claimed` 状态，仅做增量目标视图提示，**严禁将已领奖主线回退为未完成或锁定后续地图/权限**。

---

## 14. 12 条支线配置

全部 `12` 条独立支线均遵守「**不锁任何主线、不锁任何权限、可任意顺序完成**」原则，总预算 `72,000,000` Copper + `37` L1：

| 支线 ID | 所属地图 | 关联支线探索节点 | 候选奖励（Copper / L1） | 叙事/玩法定位 |
| --- | --- | --- | --- | --- |
| `q_v12_c04_side_01` | XII-17 | `17-06, 17-07` | 4,000,000 / 2 | 门庭残碑拓印 |
| `q_v12_c04_side_02` | XII-17 | `17-08` | 4,000,000 / 2 | 沉眠守夜人遗愿 |
| `q_v12_c04_side_03` | XII-18 | `18-07, 18-08` | 5,500,000 / 3 | 军团残令拆解（可选削弱 `city_warden`） |
| `q_v12_c04_side_04` | XII-18 | `18-09, 18-10` | 5,500,000 / 3 | 战堡余烬清点 |
| `q_v12_c04_side_05` | XII-18 | `18-11` | 5,500,000 / 3 | 荒废兵器库溯源 |
| `q_v12_c04_side_06` | XII-19 | `19-14, 19-15` | 6,000,000 / 3 | 前五殿铭文补遗 |
| `q_v12_c04_side_07` | XII-19 | `19-16, 19-17` | 6,000,000 / 3 | 后五殿祭器归档 |
| `q_v12_c04_side_08` | XII-19 | `19-18` | 6,500,000 / 3 | 石殿守墓灵残响 |
| `q_v12_c04_side_09` | XII-20 | `20-07, 20-08` | 7,000,000 / 4 | 古棺纹路校准记录 |
| `q_v12_c04_side_10` | XII-20 | `20-09, 20-10` | 7,000,000 / 4 | 沉眠原初脉动观测 |
| `q_v12_c04_side_11` | XII-21 | `21-08, 21-09` | 7,500,000 / 4 | 深渊边缘残识打捞 |
| `q_v12_c04_side_12` | XII-21 | `21-10, 21-11` | 7,500,000 / 3 | 聚合波谱孤立采样 |

---

## 15. 10 座机关 36 阶段（完整题库索引）

全部 `10` 座机关、`36` 个解谜阶段（每阶段 4 选项 / 1 正确答案 / 证据提示 / 正误反馈）已完整结构化输出至 `puzzles-10-36stages.json`，与 `C03` 机关交互框架同构：

| 机关 ID | 名称 | 地图 | 阶段数 | 关联旗标 / 战前准备效果 |
| --- | --- | --- | ---: | --- |
| `puz_v12_c04_k01` | 沉眠门禁三重锁 | XII-17 | 3 | `flag_v12_c04_k01_cleared`（辅助 `17-05` 门庭解密） |
| `puz_v12_c04_k02` | 古道碑文校准阵 | XII-17 | 3 | `flag_v12_c04_k02_cleared`（解锁门庭隐藏感悟） |
| `puz_v12_c04_k03` | 万帝军团阵列机关 | XII-18 | 4 | `flag_v12_c04_k03_cleared`（剥离 `city_warden` 2 层共振 + 5M Copper/8 L1） |
| `puz_v12_c04_k04` | 前三殿血枯蚀封印 | XII-19 | 3 | `flag_v12_c04_k04_cleared`（弱化第 1–3 殿亲随机制） |
| `puz_v12_c04_k05` | 中四殿轮虚葬魂阵 | XII-19 | 5 | `flag_v12_c04_k05_cleared`（弱化第 4–7 殿亲随机制） |
| `puz_v12_c04_k06` | 后三殿暨总殿合流阵 | XII-19 | 4 | `flag_v12_c04_k06_cleared`（弱化第 8–10 殿 + 解除 `palace_emperor` 20% 增幅） |
| `puz_v12_c04_k07` | 古棺滋养断流闸 | XII-20 | 4 | `flag_v12_c04_k07_cleared`（辅助 `XII-20` 回路解析） |
| `puz_v12_c04_k08` | 始祖脉动共鸣锁 | XII-20 | 3 | `flag_v12_c04_k08_cleared`（解锁沉眠庭隐藏校验） |
| `puz_v12_c04_k09` | 深渊波谱滤噪仪 | XII-21 | 4 | `flag_v12_c04_k09_cleared`（弱化 `consciousness_echo` 凝缩与压制） |
| `puz_v12_c04_k10` | 断脉坐标定标枢 | XII-21 | 3 | `flag_v12_c04_k10_cleared`（强化 `consciousness_echo` 失稳易伤窗） |

---

## 16. 16 个隐藏事件

五图共设 `16` 个一次性隐藏事件（`XII-17` 2、`XII-18` 3、`XII-19` 4、`XII-20` 3、`XII-21` 4），总计提供 `88,000,000` Copper + `48` L1 + `2` L2（`19-21` 与 `21-13` 各 1 份）+ `16` 净蚀辅助丹药。所有隐藏事件均通过探索节点 `node_hidden` 一次性触发（`node_v12_c04_m17_09..m21_15`，具体映射见 `node-mapping-86.csv` 与 `reward-source-ledger.csv`），不阻塞主线与权限。

---

## 17. 12 件遗物、3 项成就与 2 个零属性纪念称号

完整配置见 `collection-c04-config.json`：
- **12 件核心遗物（`relic_xii_c04_01..12`）**：每张地图 `2–3` 件，关联特定隐藏事件、支线或十殿击杀，零属性加成。
- **3 项收藏成就（总计 `80,000,000` Copper）**：
  - `ach_v12_c04_core_explorer`（核心探秘者，4 件遗物）：`15,000,000` Copper
  - `ach_v12_c04_eternal_tracer`（万古溯源者，8 件遗物）：`25,000,000` Copper + 解锁称号 `万帝寻踪者`
  - `ach_v12_c04_plateau_witness`（高原见证者，12 件遗物）：`40,000,000` Copper + 解锁称号 `高原知命者`
- **2 个零属性纪念称号（称号目录由 `38` 项扩至 `40` 项）**：
  - `title_v12_c04_emperor_tracer`（`万帝寻踪者`，`stats: {}`）
  - `title_v12_c04_plateau_knower`（`高原知命者`，`stats: {}`）

---

## 18. 依赖图与 8 项不变量验证

基于 `progression-dependency-graph-c04.json`（36 关键节点、38 条有向边）验证全部 **8 项图不变量**：`hasCycle: false`（严格 DAG）、零 L2 循环依赖、支线不锁主线、隐藏不锁主线、十殿合流至 `palace_emperor`、可选准备机关不锁主线、古地府 `H04` 归流不锁 `P7`、`XII-21` 严守不越界授 `P8`。

```mermaid
graph LR
  P4["P4 门庭准入"] --> N17["17-05 启封核心大门"]
  N17 --> P5["P5 核心外围准入"]
  P5 --> M18["XII-18 阵网与城主"]
  P5 --> M19["XII-19 十殿亲随 (1-10)"]
  K03["K03 军团机关 (可选)"] -.-> M18
  K04K06["K04-K06 机关 (可选)"] -.-> M19
  M19 --> PE["镇殿仙帝 palace_emperor"]
  M18 --> P6["P6 深层准入"]
  PE --> P6
  P6 --> M20["XII-20 古棺回路"]
  P6 --> M21["XII-21 意识投影与波谱"]
  H04["古地府 H04 归流 (可选)"] -.-> M20
  M20 --> P7["P7 断脉测绘准入"]
  M21 --> P7
  P7 --> N2107["21-07 断脉拓扑 (不越界P8)"]
```

---

## 19. 运行能力复用方案与工程实施批次建议

基于 `runtime-reuse-matrix.json` 的 Grade A/B/C/D 分类，建议后续 Codex 工程实施拆分为 **3 个独立批次**：

1. **IMPL-A（数据冻表与探索/任务/账本接入）**：
   - 平行新建 `volume12Content04Data.ts`（Grade A）；复用 `explorationSystem` 定时/冷却框架（Grade A/B）；接入 `6` 主线追加目标（含旧档 `claimed` 不回锁）、`12` 支线、`16` 隐藏、`12` 重复节点、`10` 机关 `36` 阶段及 `c04SettledSources` 唯一账本（Grade B）。
2. **IMPL-B（核心战斗机制与 HUD）**：
   - 泛化 `volume12C03CombatMech.ts` 与 `CombatView.tsx` 只读机理快照（Grade B），在 `evaluateV12CombatMechFactor` 补齐新增 Boss `targetOrder`；新增 `city_warden` 3 层共振、十殿 10 套差异化机制、`palace_emperor` 20% 意识增幅及 `K06` 逐级解除、`consciousness_echo` 20s 波谱循环（Grade C），严禁大面积套用外围有限复生（Grade D）。
3. **IMPL-C（收藏体系、端到端回归与兼容性验收）**：
   - 接入 `12` 遗物、`3` 成就与 `2` 零属性称号（目录 `38 -> 40`）；执行 `IMPL-0` 旧档不回锁、高/低 DPS 边界、`offlineCombat` 离线等价及全主线/全支线自动化回归测试。

---

## 20. 待 GPT 最终裁决事项

请总策划 GPT 对以下 5 项候选决策做最终裁决，以便进入 `FROZEN-CONFIG`：

1. **十殿与城主候选三围确认**：确认 `city_warden`（`3.2e27 / 6.8e25`）、十殿亲随（`3.8e27–6.0e27 / 7.2e25–9.2e25`）与 `consciousness_echo`（`1.4e28 / 1.45e26`）的候选数值梯度。
2. **`palace_emperor` +20% 意识增幅实现口径**：裁决采用「`+20% ATK` + `+16.67% 减伤`（等效 +20% 坦度，保持 `HP 8.0e27` 冻表不变）」还是额外调整 `HP`。
3. **半周期初始偏置策略**：确认对 `wither / origin / soul / defilement` 等周期技能启用半周期初始偏置，以保证标准开战窗口内必触发机制体验。
4. **`evaluateV12CombatMechFactor` 阶位补充**：确认在 `IMPL-B` 为 `city_warden / 十殿 (=6)` 与 `consciousness_echo (=7)` 注册显式 `targetOrder`。
5. **全量候选 JSON/CSV 冻结授权**：确认 `reward-source-ledger.csv`（486.5M Copper / 240 L1 / 12 L2 / 36 丹药）、`puzzles-10-36stages.json`、`collection-c04-config.json` 与 `progression-dependency-graph-c04.json` 作为 `FROZEN-CONFIG` 蓝本。
