# Stage 18.3-B-0 工作包 B0-5：TTK、DPS、生存时长与在线/离线一致性实战仿真审计

- **审计日期**：2026-11-30
- **仿真样本量**：**126 组战斗矩阵**（`4 阶段 × 3 档配置 × 3 流派 × 代表性常规/特殊首领`，全量原始行见 [`STAGE18_3B_TTK_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_TTK_MATRIX.csv)）
- **源码对照依据**：
  - 在线战斗主步进：[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L460-L795)（`dt = 0.05s`，最小玩家攻击间隔 `0.35s`，Boss 攻击间隔 `max(0.5, 1 / attackSpeed)`）
  - V11 离线多阶段引擎风险对照：[`bossPhaseEngine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L349-L418)

---

## 一、仿真口径与“0.35s 时间地板遮蔽（Tick Floor Masking）”定义

1. **核心机制**：在 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L460-L795) 与离线主循环中，当角色面板攻速达到硬上限 `3.20 / s` 后，玩家攻击周期被强制钳制为 `playerInterval = Math.max(0.35, 1 / attackSpeed) = 0.35s`（在 `dt = 0.05s` 步长下恰好第 `7` 帧即 `t = 0.35s` 挥出第 1 刀），而 R28–BEYOND 首领攻速处于 `1.15–1.70`，首击发生于 `t = 0.59s ~ 0.87s`。
2. **遮蔽效应定义**：
   - **`TICK_FLOOR_MASKED`**：当玩家第 1 刀触发无冷却开局爆发技能 **《独断万古·他化自在》**（实算 `32.24×` 技能倍率 + `223×–738×` 暴伤，`1800` 灵气）时，只要首刀总伤害 ≥ Boss HP，战斗立刻在 **`t = 0.35s`（`1` 玩家击、`0` Boss 反击）** 结束并判胜，彻底遮掩“理论 TTK 只有几皮秒”或“玩家抗不住 Boss 一巴掌”两大数值失真。
   - **`REAL_MULTI_TICK`**：若纯稳态 DPS 推算的理论 TTK 大于或接近单刀窗口（`>= 0.35s`），或存在开局技能暴击未瞬间破盾的情况。

---

## 二、分阶段 TTK、DPS 与生存时间全量实战对比

### 1. R28 准仙帝域（`end_quasidi_1` / `end_quasidi_10` / `苍帝` / `灭世老人`）

| 档位 | 流派 | 理论 DPS 范围 | 理论 TTK 范围 | 实际战斗耗时 | 理论生存时长 (`theoryDeathSec`) | 破防状态（普攻 / 技能） | 在线 vs 离线判定 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **A_开荒** | `blade` | `4.48e25–5.46e25` | `2.12s–4.69s` | **`0.60s`** | **`0.123s–0.225s`** | `NORMAL_CLAMPED` / `SKILL_PEN` | **RETREAT / RETREAT** |
| **A_开荒** | `sword` | `3.69e25–4.65e25` | `2.49s–5.70s` | **`0.60s`** | **`0.123s–0.225s`** | `NORMAL_CLAMPED` / `SKILL_PEN` | **RETREAT / RETREAT** |
| **A_开荒** | `five_elements` | `2.53e25–3.29e25` | `3.51s–8.30s` | **`0.60s`** | **`0.123s–0.225s`** | `NORMAL_CLAMPED` / `SKILL_PEN` | **RETREAT / RETREAT** |
| **B_毕业** | 全 3 流派 | `4.83e26–7.83e26` | `0.147s–0.435s` | `0.35s` | `1.29s–2.41s` | `NORMAL_PEN` / `SKILL_PEN` | **WIN / WIN** |
| **C_极限** | 全 3 流派 | `1.48e27–2.37e27` | `0.0488s–0.142s` | `0.35s` | `2.56s–5.02s` | `NORMAL_PEN` / `SKILL_PEN` | **WIN / WIN** |

> [!CAUTION]
> **R28 A_开荒“四重耦合致死因子”（12/12 组全灭）**：
> 1. **防具跨阶沙漠**：除主手 `渊海劫光战戟` 外，前置盔甲 (`top=6.8e12`)、护肩 (`52`)、战靴 (`42`)、披风 (`1.5e7`) 均断代；全角色 `99.9999%` 的 HP/DEF 仅由一把武器硬撑。
> 2. **Boss 高无视防御**：`end_quasidi_*` 与黑暗四帝均自带 `ignoreDefRate = 0.49`，将玩家原本单薄的 `2.68e21` DEF 削弱到几乎零减伤。
> 3. **Boss 单击 3.4 倍溢出血线**：`end_quasidi_1` (`1.953e23 ATK`) 一记普攻实伤超 `1.20e23`，瞬间击穿 `3.51e22 MaxHP`，于 `t = 0.60s` 首击直接拍碎玩家；即便 `B_毕业` (`3.16e23 HP`) 也仅能抗住 **1~2 刀**（`1.29s–2.41s`），完全仰仗 `0.35s` 先手技能暴击偷鸡过关。
> 4. **普攻不破防 (`NORMAL_CLAMPED`)**：`1.45e22 ATK` 面对 `1.815e23 DEF` 的 35% 兜底甲算术差值 < 1，普通攻击被钳制为 **1 点伤害**，若未带 `独断万古·他化自在` 甚至连 Boss 1% 血都打不动。

---

### 2. R29 仙帝域（`尸骸仙帝·仙帝` / `end_xiandi_1` / `end_xiandi_10` / `花粉帝`）

| 档位 | 流派 | 理论 DPS 范围 | 理论 TTK 范围 | 实际战斗耗时 | 理论生存时长 (`theoryDeathSec`) | 遮蔽状态 (`tick_mask_flag`) | 在线 vs 离线判定 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **A_开荒** | 全 3 流派 | `5.19e32–8.52e32` | `0.148s–0.605s` | `0.35s` | **`0.579s–1.47s`** | 前 2 Boss `MASKED` / 后 2 `MULTI_TICK` | **WIN / WIN** |
| **B_毕业** | 全 3 流派 | `3.71e33–5.94e33` | `0.0212s–0.0846s` | `0.35s` | `2.09s–5.61s` | 100% `TICK_FLOOR_MASKED` | **WIN / WIN** |
| **C_极限** | 全 3 流派 | `1.37e34–2.18e34` | `0.00579s–0.0230s` | `0.35s` | `5.69s–20.0s` | 100% `TICK_FLOOR_MASKED` | **WIN / WIN** |

- **关键诊断**：R29 `A_开荒` 对 `end_xiandi_10` 与 `花粉帝` 呈现极其惊险的“先手一刀赌赢机制”——玩家 `MaxHP = 2.99e29`，而 Boss 首击实伤打掉玩家 **~87% MaxHP**（`theoryDeathSec = 0.579s`），恰好因 `t = 0.35s < 0.60s` 抢先用 `32.24×` 技能把 Boss 融化；B/C 档后彻底沦为 `0.35s` 割草。

---

### 3. 祭道厄土（`end_jidao_1` / `end_jidao_10`）—— 完全失真的数值真空区

| 档位 | 流派 | 理论 DPS 范围 | 理论 TTK 范围 | 实际战斗耗时 | 理论生存时长 (`theoryDeathSec`) | 遮蔽状态 (`tick_mask_flag`) | 在线 vs 离线判定 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **A_开荒** | 全 3 流派 | `3.49e36–7.50e36` | **`1.80e-10s–1.93e-8s`** | `0.35s` | `2.38e33s`（不受伤） | 100% `TICK_FLOOR_MASKED` | **WIN / WIN** |
| **B_毕业** | 全 3 流派 | `2.38e37–5.15e37` | **`2.62e-11s–2.84e-9s`** | `0.35s` | `8.31e33s`（不受伤） | 100% `TICK_FLOOR_MASKED` | **WIN / WIN** |
| **C_极限** | 全 3 流派 | `8.70e37–1.88e38` | **`7.17e-12s–7.76e-10s`** | `0.35s` | `2.02e34s`（不受伤） | 100% `TICK_FLOOR_MASKED` | **WIN / WIN** |

- **关键诊断**：因为 [`applyModGlobalMonsterCalibration`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L196-L276) 跳过了 `jidao` 地图，`end_jidao_1..10` 数值（`1.35e27–6.75e28 HP`）比 R29 毕业玩家平 A 还要低上百万倍，整个祭道阶段 **不存在任何数值博弈或存活压力**（Boss 连玩家防线都破不了，全 1 点伤害）。

---

### 4. 超脱祭道源海（`beyond_dao_1` / `beyond_dao_5` / `beyond_dao_10` / `三世铜棺之主`）

| 档位 | 目标首领 | 理论 DPS（三流派范围） | 理论 TTK 范围 | 实际战斗耗时 | 理论生存时长 | 普攻破防表现 | 在线 vs 离线判定 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **A_开荒** | `beyond_dao_1 / 5` & `铜棺之主` | `5.31e40–1.11e41` | `1.38e-9s–4.47e-2s` | `0.35s` | `1.19e41s` | `NORMAL_PEN` | **WIN / WIN** |
| **A_开荒** | **`beyond_dao_10`** | `3.17e39–1.45e40` | **`0.930s–4.256s`** (`MULTI_TICK`) | `0.35s` | `173s–174s` | **`NORMAL_CLAMPED`** | **WIN / WIN** |
| **B_毕业** | `beyond_dao_1 / 5` & `铜棺之主` | `5.70e41–1.21e42` | `1.28e-10s–4.14e-3s` | `0.35s` | `5.19e41s` | `NORMAL_PEN` | **WIN / WIN** |
| **B_毕业** | **`beyond_dao_10`** | `3.86e41–6.27e41` | `0.0215s–0.0350s` | `0.35s` | `1.11e3s–1.17e3s` | **`NORMAL_CLAMPED`** | **WIN / WIN** |
| **C_极限** | 全 4 目标含 `beyond_dao_10` | `4.01e42–1.13e43` | `1.37e-11s–3.37e-3s` | `0.35s` | `2.02e42s` | 全部 `NORMAL_PEN` | **WIN / WIN** |

> [!WARNING]
> **祭道之上“高防低血/攻血错位”畸形表现**：
> 1. **终极 Boss 被完全反压**：在玩家穿上三件套后，`三世铜棺之主`（`3.14e39 HP`, `8.57e36 ATK`）对 `A_开荒` 的 `theoryDeathSec` 竟已达 `1.19e41s`（完全无法破开三件套提供的 `7.12e38 DEF`），理论 TTK 仅 `28.3ms–44.7ms`。
> 2. **第 10 席守门小 Boss 比终极 Boss 更耐打**：即使到 `B_毕业`（无大剂量超界丹前），玩家普攻面对 `beyond_dao_10`（`8.20e38 DEF`）仍全部 `NORMAL_CLAMPED` 为 `1` 伤，靠技能溢出伤害一击秒杀。

---

## 三、三流派差异与挂机时序/一致性专项检查

1. **三流派强度顺序永久固化为 `blade > sword > five_elements`**：
   - 126 组数据中，相同配置下 `five_elements` 的理论 DPS 稳定仅为 `blade` 的 **59%–68%**，`sword` 为 `blade` 的 **85%–90%**。
   - 原因：(a) 剑气固定伤害（`35`）与五行元素面板（`1.6e8–6.6e8`）相对于 `1e22–1e38` 主攻击完全失灵；(b) `five_elements` 在 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L493-L750) 中的最终暴击率被压在 **`90%`** 上限（反低于物理的 `95%`），且失去刀法的 `28%` 斩杀乘区（若 Boss HP 未单刀秒掉，斩杀优势还将进一步拉大）。
2. **Stage 18.3-A 在线 vs 离线一致性回归结果**：
   - 在全部 **126 组** 常规/首领测试中，在线 `tickCombat` 与离线引擎胜负结果 **100% 吻合**（12 组 R28 A 同为 `RETREAT @ 0.60s`，其余 114 组同为 `WIN @ 0.35s`）。
3. **V11 多阶段特殊离线引擎残余技术债提醒**：
   - 在专用于 V11 多阶段怪物的 [`bossPhaseEngine.ts#L349, L418`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L349-L418) 中，Boss 单击 `playerHp = Math.max(0, playerHp - dmg)` 归零后紧接一行无 `playerHp > 0` 判定保护的 `tryAutoHeal()` 调用，在自动吃药库存充足时可将已阵亡的 `0 HP` 玩家在当帧原地拉起（该行为受 Stage 17 V11-R1 `Test 215` 既定基线锁定，本阶段严格遵循约束未作修改，特此在审计报告中单列提示）。
