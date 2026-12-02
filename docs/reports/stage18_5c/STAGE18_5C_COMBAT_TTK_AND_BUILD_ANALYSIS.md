# Stage 18.5-C｜R26–R29 实际战斗 TTK、胜率与构筑敏感性审计报告

- **战斗引擎**：完整真机步进 [`startCombatActivity`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L198) + [`tickCombat(state, 0.1, rng)`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L318)（涵盖暴击、防御减免、命中、闪避、攻速、`skillCooldowns` 主动技能释放、怪物反击、多阶段/绝学机制、道树 Keystone 机制），并抽样交叉校验 [`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)。
- **随机样本与种子规范**：Mod ON `R26–R29` 主矩阵每组采用 **20 个固定种子**（`seed = 2000 + i * 73`, `i = 1..20`, 单场上限 `60s`）；V10 `v10_dam_corpse_belt` 采用 **10 个种子**（`3000 + i * 37`, 上限 `60s`）+ 600s 离线对照。披露均值（mean）、中位数（med）与 P90。

---

## 一、A5：R26–R29 代表敌人多种子实机战斗表（Mod ON）

### 1.1 前置说明：解锁前置（`prereqBossId`）对实测的影响
对具有前序首领锁（如 `end_xianwang_10`、`end_quasidi_10`、`end_xiandi_10`）的高席位首领，通过置满 `defeatedBosses` 仅跳过前置占位符以测定其真实单体数值与实战表现；`end_xianzun_1`、`end_xianwang_1`、`end_quasidi_1`、`end_xiandi_1`、`end_jidao_1`、`beyond_dao_1`、`special_boss_copper_coffin_lord` 均代表各自阶段实际首关迎战。

### 1.2 核心战斗样本矩阵（均值 / 中位数 / P90 / 胜率 / 剩余 HP% / 平均承伤）

| 境界 | 敌人 ID（类型） | 构筑组合（装备 \| 流派） | 胜率 | 均值 TTK | 中位 TTK | P90 TTK | 胜场剩余 HP | 平均承伤 | 异常判定 |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| **R26** | `mob_v9_dt_mist_stalker` (Normal) | `RegGear` \| `sword` | **100%** | `0.49s` | `0.40s` | `0.70s` | `100.0%` | `0` | 正常 |
| **R26** | `mob_v9_dt_mist_stalker` (Normal) | `RegGear` \| `body` | **100%** | `34.14s` | `34.00s` | `35.00s` | `100.0%` | `6.10e13` | 偏慢但稳赢 |
| **R26** | `boss_v9_dt_tide_harbinger` (V9 Boss) | `RegGear` \| `none/sword/body` | **0% / 25% / 0%** | `0.91s` / `0.85s` / `60s` | `0.70s` / `0.70s` / `60s` | `1.90s` / `1.40s` / `60s` | `0% / 25% / 0%` | `1.7e13~5.1e14` | 未取 R26 甲高压 |
| **R26** | `boss_v9_dt_tide_harbinger` (V9 Boss) | `HighGear` \| `blade/sword/body` | **100% / 100% / 100%** | `2.00s` / `0.49s` / `27.59s` | `2.00s` / `0.40s` / `27.70s` | `2.00s` / `0.70s` / `28.40s` | `100.0%` | `0~2.05e16` | **拿到仙王甲后全通** |
| **R26** | `end_xianzun_1` (Xianzun #1) | `RegGear` \| `none / sword / blade` | **75% / 100% / 10%** | `0.73s` / `0.49s` / `1.01s` | `0.70s` / `0.40s` / `0.70s` | `0.70s` / `0.70s` / `2.00s` | `75% / 100% / 10%` | `0~1.55e13` | 可无甲剑修开荒 |
| **R26** | `end_xianzun_10` (Xianzun #10) | `HighGear` \| `none/blade/sword/body` | **100%**（4 构筑全胜） | `1.68s` / `2.00s` / `0.49s` / `5.41s` | `1.80s` / `2.00s` / `0.40s` / `5.30s` | `2.10s` / `2.00s` / `0.70s` / `5.60s` | `100.0%` | `0~1.46e15` | 顺畅 |
| **R27** | `mob_v10_cb_ash_wisp` (V10 Normal) | `RegGear` \| `none/blade/sword/body` | **0% / 30% / 0% / 0%** | `3.53s` / `3.76s` / `4.35s` / `60s` | — | — | — | 离线 `0` 杀 | **P2 入场武器断层** |
| **R27** | `mob_v10_cb_ash_wisp` (V10 Normal) | `HighGear` \| `none/blade/sword/body` | **100% / 80% / 100% / 100%** | `0.49s` / `1.90s` / `0.40s` / `0.93s` | — | — | — | 离线 `522/2/522/311` 杀 | 需 halberd 才通 |
| **R27** | `end_xianwang_1` (Xianwang #1) | `RegGear` \| `none/blade/sword/body` | **0% / 0% / 0% / 0%** | `0.88s` / `1.09s` / `0.88s` / `60s` | `0.70s` / `0.70s` / `0.70s` / `60s` | `1.30s` / `2.50s` / `1.30s` / `60s` | `0.0%` | `7e14~1.2e17` | **P2 自闭环武器断层** |
| **R27** | `end_xianwang_1` (Xianwang #1) | `HighGear` \| `none / sword / body` | **100% / 100% / 100%** | `0.49s` / `0.49s` / `8.71s` | `0.40s` / `0.40s` / `8.80s` | `0.70s` / `0.70s` / `9.10s` | `100.0%` | `0~1.76e16` | 顺畅（`blade` `10%`） |
| **R27** | `end_xianwang_10` (Xianwang #10) | `HighGear` \| `none / sword / body` | **100% / 100% / 100%** | `0.49s` / `0.49s` / `17.31s` | `0.40s` / `0.40s` / `17.20s` | `0.70s` / `0.70s` / `17.90s` | `100.0%` | `0~3.65e16` | 顺畅（`blade` `10%`） |
| **R28** | `end_quasidi_1` (Quasidi #1) | `RegGear` \| `none/blade/sword/body` | **100%/100%/80%/100%** | `0.49s` / `2.00s` / `0.47s` / `20.33s` | `0.40s` / `2.00s` / `0.40s` / `20.30s` | `0.70s` / `2.00s` / `0.70s` / `20.70s` | `100%/100%/80%/100%` | `0~1.23e23` | **可锻装全构筑通** |
| **R28** | `end_quasidi_10` (Quasidi #10) | `RegGear` \| `none/blade/sword/body` | **100%/80%/80%/100%** | `0.55s` / `1.96s` / `0.47s` / `37.95s` | `0.40s` / `2.00s` / `0.40s` / `38.20s` | `1.10s` / `2.00s` / `0.70s` / `38.50s` | `100%/80%/80%/100%` | `1.4e22~2.3e24` | 顺畅（HighGear更优） |
| **R29** | `end_xiandi_1` (Xiandi #1) | `RegGear` \| `none/blade/sword/body` | **100%/35%/80%/100%** | `0.49s` / `1.75s` / `0.47s` / `22.95s` | `0.40s` / `1.80s` / `0.40s` / `22.80s` | `0.70s` / `2.00s` / `0.70s` / `24.20s` | `100%/35%/80%/100%` | `1.4e28~4.5e30` | 过渡装稳打荒墟十帝 |
| **R29** | `end_xiandi_10` (Xiandi #10) | `RegGear` \| `none/blade/sword/body` | **95%/20%/80%/100%** | `0.48s` / `1.57s` / `0.47s` / `43.32s` | `0.40s` / `1.80s` / `0.40s` / `43.40s` | `0.70s` / `2.00s` / `0.70s` / `44.50s` | `95%/20%/80%/100%` | `1.4e28~9.2e30` | 无需祭道装即可通关 |
| **R29** | `end_jidao_1` (Jidao #1) | `HighGear` \| `none/blade/sword/body` | **100%**（4 构筑全胜） | `0.40s` / `1.10s` / `0.40s` / `0.40s` | `0.40s` / `0.70s` / `0.40s` / `0.40s` | `0.40s` / `2.00s` / `0.40s` / `0.40s` | `100.0%` | `0` | 可锻超脱装秒推 |
| **R29** | `beyond_dao_10` (Beyond #10) | `PreCoffin` (无铜棺/0丹) \| `none/sword/body` | **100%**（离线同胜 `1` 杀） | `5.6s` / `0.4s` / `15.4s` | — | — | `100.0%` | — | **无需铜棺亦可稳通** |
| **R29** | `special_boss_copper_coffin_lord` | `PreCoffin` (无铜棺/0丹) \| `none/sword/body` | **100%**（离线同胜 `1` 杀） | `0.4s` / `0.4s` / `0.4s` | — | — | `100.0%` | — | 无需专武掉率前置 |

---

## 二、A6：构筑敏感性与“极致流派垄断”验证分析

1. **防御持久流（Body 道树） vs 攻伐敏捷流（Sword 道树） vs 无道树（None）**：
   - 在合法匹配装备下（如 `R26 HighGear`、`R27 HighGear`、`R28 RegGear`、`R29 PreCoffin`），**剑修攻伐流（`0.40s–0.49s`）与体修生存流（`1.40s–43.32s`）及无道树基准（`0.40s–5.60s`）全部具备 `80%–100%` 胜率**——并非只有极端单一构筑才能挂机推进。
   - **唯一机制型陷坑（`SC-ISSUE-02`）**：全点亮 **刀道树（Blade）** 时，核心 Keystone `blade_charge_8x_crit` 将角色攻速锁死为 `DAO_KS.chargeSpeed`（攻击间隔延长至 **`2.0s`**），在 `R27 Xianwang`、`R27 V10` 与 `R29 Xiandi RegGear` 等「先手秒伤高于单次容错」的 Boss 战中，玩家会在 `0.7s–1.9s` 未及出刀即被 Boss 反击击杀（胜率 `0%–35%`），反不如 `None` 或 `Sword`（`0.4s` 抢先出手）。
2. **离线结算覆盖机制核查**：
   - 经对 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L360-L496) 检查与 V10 / R27 / R29 抽样对跑，离线稳定复现了在线的通关与撤退分水岭（例如 `R27_Reg` 三构筑离线均为 `0 kills, retreatedSafely: true`，而 `R27_High` 与 `R29_PreCoffin` 均稳定 `1 kill, retreatedSafely: false`）。
   - **离线已知模型差异（未入本阶段修改范围，仅作披露）**：离线对 `body` Keystone 的部分按时间间隔回血（如 3s 触发）使用稳态折算，与在线逐帧随机波动在高压临界区可能存在数秒偏差。
