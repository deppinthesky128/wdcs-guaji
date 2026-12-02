# Stage 18.5-C｜统一问题与复核结论清单（Issue Register）

- **评级标准**：严格遵循任务书 `P0` / `P1` / `P2` / `P3` / `INFO` 五级标准，并区分「绝对数值膨胀（正常）」「相对强度断层」与「成长结构失衡」。
- **总量统计**：`P0 = 0`，`P1 = 0`，**`P2 = 4`**，**`P3 = 1`**，**`INFO = 2`**。

---

## 一、历史审计问题专项复核台账

### 1. Stage 18.4 `ISSUE-05` 复核（原定 P1 → 拆解纠偏）
- **原判摘要**：R26–R29 单境跨越 `10^4×–10^6×`，形成“有极稀有专武秒杀、无专武被秒”二极化体验。
- **复核结论**：**原定 P1 不成立（R28/R29 为 `NO ISSUE FOUND / 伪痛点`，但拆出 R27 真实 P2 卡点 `SC-ISSUE-01` 与构筑结构 P2 `SC-ISSUE-02`）**。
- **依据**：R28 可锻造 `quasidi_*`（3 件）及 R29 两段可锻造 `xiandi_*` → `jidao_* + beyond_*` 均合法易得且胜率达 `80%–100%`（0.4s–43.3s），不依赖 `eq_mod_daluo_sword_embryo` 或 `eq_mod_three_era_copper_coffin` 即可通关 `beyond_dao_10` 与 `CopperCoffinLord`。

### 2. Stage 18.4 `ISSUE-06` 复核（原定 P1 → 降级为 P2）
- **原判摘要**：Vanilla（Mod OFF）R23–R26 高阶图未校准，普通构筑全线卡死。
- **复核结论**：**降级为 P2（详见 `SC-ISSUE-03` 与 `SC-ISSUE-04`）**。
- **依据**：R23 跨入 R24 的 `anlan_projection` 四构筑全 `100%` 胜；R25 全四构筑 `100%` 清扫 R23/R24 全目标及 R26 试炼 Boss；Stage 18.4 误判源自测试剥离道树且将 R26/R27 Boss 提早到 R23/R24 验证。

---

## 二、Stage 18.5-C 确认清单

### `SC-ISSUE-01`｜[P2] Mod ON 下 R27（仙王）入场阶段存在“武器自闭环获取断层”
- **影响模式**：Mod ON
- **影响境界**：`R27 仙王`
- **影响地图 / 怪物**：[`endgame_xianwang_domain`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L52)（`end_xianwang_1..10`）及 [`v10_dam_corpse_belt`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/ultimateAncientLandWorldData.ts#L88)（`mob_v10_cb_ash_wisp` 等 V10 战斗怪）
- **源码位置**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L62)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L196-L209)
- **具体数据与证据**：
  - 唯一达到 R27 战力级（`3.8e14 ATK`）的武器 `eq_xianwang_void_halberd` 仅由 `end_xianwang_1..10` 概率（`22%`）掉落且无锻造配方；
  - 前序合法可得武器（`eq_v11_seal_origin_sword` `5.2e9` ATK / `eq_emperor_dao_blade` `4.5e7` ATK）仅使 R27 玩家达 `4.03e13–1.18e14 ATK`，面对 `end_xianwang_1`（`2.56e17 DEF`）与 `mob_v10_cb_ash_wisp`（`3.58e17 DEF`），`RegGear` 四构筑在 `end_xianwang_1` **胜率均为 `0%`（0.7s–1.09s 阵亡 / 体修 60s 超时）**，在 `V10` 普通怪离线全为 `0 kills` 安全撤退；
  - 虽不影响玩家借助 R24 `sea_of_realms/dark_quasi_emperor_echo` 直接突破到 R28 后反手补刷，但导致 R27 当境核心地图实际被架空跳境。
- **是否建议修复**：是（可后续补充 1 把 R27 V10/工坊可锻造过渡兵器至 `10^13–10^14` 量级，无需变动全局曲线）。
- **建议后续阶段**：Stage 18.5-D（如需精细修补时纳入）。

### `SC-ISSUE-02`｜[P2] 刀道树 Keystone `blade_charge_8x_crit` 攻速锁死导致 R27–R29 高压 Boss 战反逊于无道树
- **影响模式**：Mod ON（及部分 Vanilla 高压 Boss）
- **影响境界**：`R26–R29`
- **影响地图 / 怪物**：`end_xianwang_1..10`、`v10_dam_corpse_belt`、`end_xiandi_1..10`（过渡装期）
- **源码位置**：[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L788)、[`daoTreeData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/daoTreeData.ts)
- **具体数据与证据**：
  - 点亮刀修全系节点后激活 `blade_charge_8x_crit` 会将攻速强行锁死为慢速蓄力间隔（`2.0s` 出手）；
  - 20 种子实测 `R27 HighGear` 对 `end_xianwang_1`：`none` 与 `sword` 均为 **`100%` 胜率（0.49s）**、`body` 为 **`100%`（8.71s）**，唯独全刀修 `blade` 仅 **`10%` 胜率**（80% 以上种子在 `0.7s–1.3s` 未出刀前被 Boss 先手秒杀）。
- **是否建议修复**：视设计意图而定（作为流派配点警示或保留蓄力高风险定位，避免一键全点反而劣于不点）。
- **建议后续阶段**：道树 BD 专项体验评估。

### `SC-ISSUE-03`｜[P2] Vanilla OFF（原版）R21→R23 出现 `4,865×` 怪物陡升，R23–R24 非道树及半天赋构筑高压
- **影响模式**：Vanilla OFF
- **影响境界**：`R23–R24`（并影响无道树到 `R26`）
- **影响地图 / 怪物**：[`zhetian_forbidden_zones`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L1531-L1582)（`trial_zhetian_forbidden_zones`、`purple_mountain_ancient_king`）与 `sea_of_realms`
- **源码位置**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L1532-L1638,L1723-L1764)
- **具体数据与证据**：
  - 从 `R21 trial_imperial_pass`（`4.625e7 HP`）至 `R23 trial_zhetian_forbidden_zones`（`2.25e11 HP`）直接跳跃 **`4,865×` HP / `4,074×` ATK**，R22 无过渡图；
  - 10 种子实测：`R23_PreZone_HalfTal [none]`（`1.28e9 HP / 1.61e8 ATK`）对 `zhetian` 普通试炼怪 **`0%` 胜率（4.41s 亡）**；R26 `[none]` 对 `end_xianzun_1` 因无法穿透 `4.10e13 DEF` 而 `60s` 超时；而同期启用剑道树或推进到 R25 即恢复 `100%` 通关。
- **是否建议修复**：可选评估（原版模式可通但不平滑，如需照顾纯无道树或休闲玩家可微调 `zhetian_forbidden_zones` 原版倍率）。
- **建议后续阶段**：Stage 18.5-D（可选）。

### `SC-ISSUE-04`｜[P2] Vanilla OFF R23–R25 原版掉落装备数值（`10^5–10^7`）相对同境属性（`10^8–10^10`）失效稀释
- **影响模式**：Vanilla OFF（亦波及 Mod ON 下 R26 武器位置）
- **影响境界**：`R23–R26`
- **影响地图 / 怪物**：`zhetian_forbidden_zones`、`sea_of_realms`
- **源码位置**：[`items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts)、[`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L655-L752)
- **具体数据与证据**：
  - R23–R25 掉落的 `eq_golden_immortal_crown`（`9.8e5 DEF`）、`eq_emperor_dao_blade`（`4.5e7 ATK`）即便在 `primordial (5.2×)` 加持下对 R24 `realm.bonuses`（`1.60e8 ATK / 1.75e9 HP`）及 R26 `realm.bonuses`（`1.12e10 ATK`）仅占比 `< 2.5%`；导致“装备更新毫无战力正反馈”，直至 R26 `eq_xianwang_crown_armor` 才骤增 `+21,895%`。
- **是否建议修复**：列为中长期调优项（符合“不破坏装备体系”的暂缓边界）。
- **建议后续阶段**：后续数值体系规划阶段。

### `SC-ISSUE-05`｜[P3] 终局 R27+ 数值跨越 `Number.MAX_SAFE_INTEGER`（`9.007e15`）导致个位精度退化
- **影响模式**：Mod ON & Vanilla OFF（R27–R29 终局面板）
- **影响境界**：`R27–R29`
- **源码位置**：[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L933-L990)
- **具体数据与证据**：
  - `R27 HighGear ATK`（`3.38e17`）及 R28–R29 全部攻防血（`10^22–10^41`）均超出 JS `MAX_SAFE_INTEGER`；
  - 验证全部输出 `Number.isFinite === true` 且 IEEE-754 保持约 15 位有效数字，不影响战斗百分比判定与胜率，但与宠物采用 `bigint` 不同，角色面板不再具备 `±1` 精确整数语义（`Math.round` 在 `> 2^53` 等同无操作）。
- **是否建议修复**：无需紧急修改（如后续继续向更高量级扩展再考虑 BigInt 或科学计数对数缩放）。

---

## 三、明确确认无问题与证据边界说明（`NO ISSUE FOUND` / `INSUFFICIENT EVIDENCE`）

| 审计项目 | 标记结论 | 说明 |
|---|---|---|
| **Mod OFF vs ON 隔离及开关缓存安全性** | **`NO ISSUE FOUND`** | `getDisplayMonster`、冻结锁、在线/离线双端 100% 严格隔离，往返开关对比全等 |
| **R28–R29 常规锻造线推进可行性与无专武可玩性** | **`NO ISSUE FOUND`** | `quasidi_*` 与 `xiandi_* → jidao_* + beyond_*` 均可不靠稀有欧皇装 80–100% 通关 |
| **R26–R29 多乘区非预期指数爆炸与数值溢出** | **`NO ISSUE FOUND`** | V5–V11 单项均为线性百分加权，天赋内部线性求和，`10^41` 远离 `1.79e308` 浮点上限 |
| **全 100+ 小时纯人工挂机实时钟表级 V5–V11 叠加收益精度** | **`INSUFFICIENT EVIDENCE`** | 本次采用基准构筑 + V5–V11 最大增幅核对且跳过了 14 个写入历史 CSV 的长跑回归脚本；长期真实挂机中全 V5–V11 满进度对 R27 入场窗口的具体缓冲天数需独立长跑无污染采样补证 |
