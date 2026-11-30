# Stage 18.1 专项 B：R28/R29 终局装备与 Boss 闭环深度审计报告

- **审计日期**：2026-11-30
- **审计性质**：只读核查与方案设计（**未修改任何装备属性、Boss 属性、掉落配置、超界丹参数或全局公式**）
- **核心结论**：**R28→R29→祭道→祭道之上终局成长链路存在 3 处结构性死锁与 1 处反向数值倒挂**。Stage 18 报告中 R29 玩家达到 `2.03e33 ATK` 的前提是直接预装了 **必须先击杀三世铜棺之主才掉落的 `eq_mod_three_era_copper_coffin`**；若严格遵循真实获取顺序（战前不提前拥有后置 Boss 掉落），玩家甚至在 **R28 `end_quasidi_1`（准仙帝第 1 席）** 与 **R29 `尸骸仙帝` / `end_xiandi_1`** 处即完全触底无法破防。

---

## 一、终局核心装备获取链全仓追踪

全仓搜索 [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)、`skills.ts`、`techniques.ts`、`talentsData.ts`、`talentChainsData.ts`、`maps.ts` 与所有商店/配方后确认：**全部终局神兵无任何合成配方、任务奖励或商店兑换途径，100% 依赖 Boss 概率掉落。**

| 装备 ID / 名称 | 注册位置 | 唯一掉落来源 & 概率 | 挑战前置门槛 | 其他获取渠道 | 关键闭环冲突 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `eq_xianwang_void_halberd`<br>镇渊仙王神戟 (`3.80e14 ATK`) | `endgameBossData.ts:196` | `end_xianwang_1..10` (`22%`, 有保底机制) | `R27 仙王` + 按序顺斩前席 | **无** | R28 入场前可正常获得，但不足以破防 `end_quasidi_1` (`effDef 4.25e22`) |
| `eq_mod_emperor_slayer_spear`<br>弑帝战矛 (`6.50e18 ATK`) | `endgameBossData.ts:279` | `special_boss_yudi` (`8%`, `noPity: true`) | `R28` + **先杀全部 10 尊 `end_quasidi_1..10`** | **无** | 需先击杀 `end_quasidi_10` 才能解锁，无法用于开荒 `end_quasidi_1..10` |
| `eq_mod_violet_thunder_hammer`<br>紫电锤 (`1.10e19 ATK`) | `endgameBossData.ts:294` | `special_boss_mieshi` (`7%`, `noPity: true`) | `R28` + **先杀全部 10 尊 `end_quasidi_1..10`** | **无** | 到达 R29 前理论最高武器，但对 `尸骸仙帝`/`end_xiandi_1` 差 6 个数量级 |
| `eq_mod_daluo_sword_embryo`<br>**大罗剑胎 (`8.50e21 ATK` / `2.50e21 swordQi`)** | [`endgameBossData.ts:309`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L309-L330) | `special_boss_corpse_emperor` (**`5%`**, **`noPity: true`**) | `R28` + 斩杀 `end_quasidi_1..10` + **击败 `尸骸仙帝·仙帝` (`DEF 1.58e29`)** | **无** | **死锁**：无大罗剑胎/祭道甲时 `ATK=3.45e22`，杀 `尸骸仙帝` 需 **`8.47e27s`**；即便假设战前已持有大罗剑胎（无祭道甲），普攻与主动技仍全部钳位 `1`，只能靠剑气磨 **`2.15e7s`（249天/次）** |
| `eq_jidao_origin_armor`<br>祭道归墟始祖甲 (`1.80e23 ATK`) | [`endgameBossData.ts:236`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L236-L248) | `end_jidao_1..10` (`20%`) | `R29` + **必须先击败 `end_xiandi_10` (`DEF 3.95e29`)** | **无** | 需先打通 `end_xiandi_10` 才开放掉落，却又是目前 R29 抬高前序 ATK 的唯一散件 |
| `eq_mod_three_era_copper_coffin`<br>**三世铜棺 (`9.50e29 ATK`)** | [`endgameBossData.ts:331`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L331-L354) | `special_boss_copper_coffin_lord` (**`2%`**, **`noPity: true`**) | `R29` + `end_xiandi_10` → `end_jidao_10` → **斩杀全部 10 尊 `beyond_dao_1..10`** → **击败 `三世铜棺之主` (`DEF 3.95e36`)** | **无** | **极端循环依赖**：是唯一赋予 R29 `2.03e33 ATK` 的武器，却要击败终极 Boss（无保底 `2%` 掉率、360 分钟重生）才能掉落；且未持有铜棺时杀铜棺之主需 **`5.35e14s ~ 2.11e35s`** |

---

## 二、超界丹（7 种永久 +1% 神丹）获取链追踪

1. **注册 ID 与属性效果**（[`endgameBossData.ts:357-444`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L357-L444)、[`realmSystem.ts:642-667`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L642-L667)、[`statsSystem.ts:517-526`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L517-L526)）：
   - 共 7 枚：`pill_beyond_atk`、`pill_beyond_def`、`pill_beyond_hp`、`pill_beyond_qi`、`pill_beyond_critdmg`、`pill_beyond_hit`、`pill_beyond_dodge`。
   - **正式开放状态**：**属于正式开放并有 UI 展示的终局机制**（[`CultivationView.tsx:319-345`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/CultivationView.tsx#L319-L345) 展示，`engine.test.ts` 第 `2801–2813` 行已覆测），无数量上限，每颗永久乘算 `+1%`（`1 + beyondDaoBonuses[key]`）。
   - **基准审计口径隔离**：[`globalBalanceAuditSystem.ts:373`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L373) 在构建标准 R29 面板时强制将 `beyondDaoBonuses` 归零。
2. **真实掉落来源与前置死锁**：
   - **唯一产出地图**：`endgame_beyond_jidao_domain`（`超脱祭道源海`）。
     - `beyond_dao_1..10`（10 席诡异源主，60 分钟重生）：每席掉 1 种主超界丹 (`45%`) + 1 种副超界丹 (`22%`)，可重复刷取，无合成/任务/商店渠道；
     - `special_boss_copper_coffin_lord`（360 分钟重生）：7 种各 `35%` 掉率。
   - **前置封锁**：`endgame_beyond_jidao_domain` 解锁条件为 `minRealmIndex: 29` + `defeatBossId: 'end_jidao_10'`（而 `endgame_jidao_domain` 解锁需先击败 `end_xiandi_10`）。
   - **无法稳定获取**：玩家**必须先击杀终局前置 Boss `end_xiandi_10` 与 `end_jidao_10`**，才能见到第 1 尊会掉落超界丹的怪物（`beyond_dao_1`），而后者又处于上述死锁下游。

---

## 三、终局依赖关系与三大死锁节点

```mermaid
flowchart TD
    R28["R28 准仙帝 (镇渊戟: ATK 4.20e17)"] -->|"死锁#1: effDef 4.25e22 >> 4.20e17 (TTK 1.19e22s)"| Q1["end_quasidi_1..10 (准仙帝域10席)"]
    Q1 -->|"解锁"| FOUR["黑暗四帝 (苍/鸿/羽/灭世) -> 紫电锤 ATK 1.1e19"]
    Q1 -->|"解锁"| CORPSE["special_boss_corpse_emperor (effDef 3.59e28)"]
    FOUR -->|"持紫电锤 R29 ATK 3.45e22"| CORPSE
    CORPSE -.->|"死锁#2: 仅剑气磨血249天; 5% noPity 掉落"| DALUO["eq_mod_daluo_sword_embryo (8.5e21 ATK)"]
    FOUR -->|"突破R29 (注: realms.ts 含 99999 击杀门槛)"| XIANDI["end_xiandi_1..10 (effDef 4.94e28..8.99e28)"]
    DALUO -->|"死锁#2b: 仍差3个数量级 (TTK 619天/次)"| XIANDI
    XIANDI -->|"解锁"| JIDAO["end_jidao_1..10 (掉 eq_jidao_origin_armor 1.8e23)"]
    JIDAO -->|"解锁"| BEYOND["beyond_dao_1..4 (effDef 1.87e30..1.87e33) & 超界丹"]
    BEYOND -->|"倒挂#3: beyond_dao_10 DEF 8.20e38 > 铜棺之主 208倍!"| BD10["beyond_dao_10 (effDef 1.87e38)"]
    BD10 -->|"解锁"| LORD["三世铜棺之主 (DEF 3.95e36, HP 3.14e39)"]
    LORD -.->|"循环依赖: 2% noPity 掉落"| COFFIN["eq_mod_three_era_copper_coffin (9.5e29 ATK)"]
    COFFIN -.->|"即便持有铜棺: 仍需 1271~44078 丹破铜棺之主; 需 28.4万 丹破 beyond_dao_10"| BD10
```

### 三项关键发现汇总
1. **死锁 #1（R28 准仙帝门槛过高）**：未刷出特殊武器前的 R28 常规起点（`eq_xianwang_void_halberd`，`ATK = 4.20e17`）比 `end_quasidi_1`（`effDef = 4.25e22`）低 **`10^5` 倍**（即使 `32.24×` 满级技能也仅有 `1.35e19`），根本打不开 `special_boss_yudi/mieshi/corpse_emperor`。Stage 18 能打过是因为基准器在 R28 提前预装了 `尸骸仙帝` 掉落的大罗剑胎。
2. **死锁 #2（R29 仙帝与大罗剑胎断层）**：
   - 另发现 [`realms.ts:823-827`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L823-L827) 突破 R29 设有 `requiredBossCategoryKills: { xianzun: 99999, xianwang: 99999, quasidi: 99999 }` 硬性计数门槛（受限于 60 分钟重生极其漫长）。
   - 就算达到 R29，不靠 `eq_jidao_origin_armor`（需先过 `end_xiandi_10`）与 `eq_mod_three_era_copper_coffin`，前序最高武器 `紫电锤` 的 R29 面板仅 `3.45e22 ATK`，对 `尸骸仙帝`（`effDef 3.59e28`）和 `end_xiandi_1`（`effDef 4.94e28`）均触发保底 `1` 点伤害；即便假设先获得 `大罗剑胎`（`ATK 1.82e25`），普攻与主动技依然全被钳位为 `1`，只能靠 `1.30e22` 剑气每次单杀耗时 **`249 天 ~ 619 天`**。
3. **死锁 / 数值倒挂 #3（`beyond_dao_10` 反向高于 `三世铜棺之主` 208 倍 + 循环依赖）**：
   - `beyond_dao_1..10` 因被 [`applyModGlobalMonsterCalibration`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L202) 跳过未校准，`beyond_dao_10` 保持 `DEF = 8.20e38`（`effDef = 1.87e38`），**反而比终极 Boss `三世铜棺之主`（校准后 `DEF = 3.95e36`）高出 208 倍！**
   - `三世铜棺`（`ATK 2.03e33`）必须先击败 `beyond_dao_10` 才能解锁 `三世铜棺之主`，再以 `2% noPity` 概率掉落；然而即便**假设已拥有 `三世铜棺` 且 `0` 颗超界丹**：
     - 对 `三世铜棺之主`（`effDef = 8.99e35`）普攻与技能均触底为 `1`（TTK `2.11e35s`），必须叠加 **≥ `1,271` 颗 `pill_beyond_atk`** 才能靠 `32.24×` 主动技破防（普攻破防需 **`44,078` 颗**）；
     - 而对前置小弟 `beyond_dao_10`（`effDef = 1.87e38`），即便开着 `32.24×` 主动技仍需要 **`284,362` 颗 `pill_beyond_atk`**（普攻需要 **`9,170,934` 颗**），以每小时仅能打一轮计算在现行流程中几乎不可达成。

---

## 四、真实终局战斗矩阵（严格排除循环预装）

| 玩家配置（真实获取前提） | 玩家 ATK | 目标 Boss | Boss DEF | 破防后净伤 (普攻 / 技能期望) | 预计 TTK (普攻 / 技能) | 是否可行 |
|---|---:|---|---:|---:|---:|---|
| **R29 无超界丹**<br>(`紫电锤`, 无仙帝袍/祭道甲) | `3.45e22` | `尸骸仙帝` (`special_boss_corpse_emperor`) | `1.58e29` | `1` / `1` | `8.47e27s` / `8.47e27s` | **不可行（死锁）** |
| **R29 无超界丹**<br>(`紫电锤`, 无仙帝袍/祭道甲) | `3.45e22` | `诡异仙帝·幽旸` (`end_xiandi_1`) | `2.17e29` | `1` / `1` | `1.16e28s` / `1.16e28s` | **不可行（死锁）** |
| **R29 有超界丹（无铜棺）**<br>(假设绕过前置: `大罗剑胎`+`祭道甲`+300 丹) | `1.61e27` | `诡异源主·太溟` (`beyond_dao_1`) | `8.20e30` | `1` / `1` | `6.60e6s` / `6.60e6s` | **不可行（需 76 天单杀太溟，且无法打 `beyond_dao_10`）** |
| **R29 有超界丹（无铜棺）**<br>(同上 +300 丹) | `1.61e27` | `三世铜棺之主` | `3.95e36` | `1` / `1` | `1.34e14s` / `1.34e14s` | **彻底不可行（约 425 万年）** |
| **R29 大罗剑胎**<br>(`0` 丹, 无祭道甲) | `1.82e25`<br>(剑气 `1.30e22`) | `尸骸仙帝` / `end_xiandi_10` | `1.58e29` / `3.95e29` | `1` / `1` (仅剑气生效) | `2.15e7s` / `5.35e7s` | **极度不可行（单次 249–619 天）** |
| **R29 三世铜棺**<br>(假设已拥有铜棺, `0` 丹) | `2.03e33` | `beyond_dao_1` / `beyond_dao_4` | `8.20e30` / `8.20e33` | `2.03e33` / `3.21e34` | `1.83e-4s` / `1.31e-2s` | 仅可打穿 `beyond_dao_1..4`（前提循环） |
| **R29 三世铜棺**<br>(假设已拥有铜棺, `0` 丹) | `2.03e33` | `beyond_dao_10` / `三世铜棺之主` | `8.20e38` / `3.95e36` | `1` / `1` | `1.57e36s` / `2.11e35s` | **不可行（0 丹必触破防下限）** |
| **R29 完整毕业**<br>(`三世铜棺` + 5,000 颗超界丹) | `1.04e35` | `三世铜棺之主` | `3.95e36` | `1` / `8.36e35` | `4.16e33s` / **`0.18s`** | 技能击穿（仍需解决 `beyond_dao_10` 倒挂） |
| **R29 完整毕业**<br>(`三世铜棺` + 45,000 颗超界丹) | `9.17e35` | `三世铜棺之主` (`beyond_dao_10`) | `3.95e36` (`8.20e38`) | `1.88e34` (`1`) / `1.44e37` (`1`) | **`0.90s`** (`3.51e33s`) | 普攻可击穿铜棺之主，但仍打不动 `beyond_dao_10` |

> 全量矩阵 CSV 已导出至 [`STAGE18_1_BOSS_TTK_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_1_BOSS_TTK_MATRIX.csv) 与 [`STAGE18_1_EQUIPMENT_DEPENDENCY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_1_EQUIPMENT_DEPENDENCY.csv)。

---

## 五、R28/R29 三套解决方案及影响评估（未执行）

### 方案 A：保持终局 Boss 强度不变，补齐合理的前置成长与武器梯队
- **核心思路**：保留 `end_quasidi / end_xiandi / 尸骸仙帝 / 三世铜棺之主` 现有面板，但按阶段填平 4 处武器/散件鸿沟：
  1. 在 `endgame_xianwang`（R27）补一件可合成/高掉落的准仙帝过渡武器（`ATK ~1e23`）打通 `end_quasidi_1..10`；
  2. 在 `end_xiandi_domain`（R29 仙帝荒墟）新增可锻造/小概率合成的仙帝阶兵器与护肩（`ATK ~5e26 ~ 1e29`，使用 `mat_xiandi_eternal_seed` + `mat_jidao_ash`），让玩家无需提前持有 `大罗剑胎` / `祭道甲` 即可击杀 `尸骸仙帝` 与 `end_xiandi_10`；
  3. 对 `beyond_dao_5..10` 与 `special_boss_copper_coffin_lord` 中间新增一件 **祭道之上前驱神兵**（由 `beyond_dao_1..4` 或 `mat_beyond_jidao_spark` 锻造，`ATK ~1e33`~`5e34`），使玩家在击杀 `三世铜棺之主` 前就有资格收集超界丹并磨过 `beyond_dao_10`。
- **影响评估**：现有存档完全向上兼容；R28/R29 保留高挑战门槛但从“数学死锁”变为“长线可肝”；不影响 R00–R27 及 V11 任何数值、原著封印与全局战斗公式；不破坏原有掉落表（仅增设过渡获取/锻造阶梯）。
- **预期 TTK 变化**：`尸骸仙帝` / `end_xiandi_1..10` 降至 `10–60s`（原 `10^7~10^28s`）；`三世铜棺之主` 在刷取前驱兵器+超界丹后降至 `5–45s`。

### 方案 B：保持现有装备掉落路线与顺序，重估 R28/R29 终局 Boss 防御及成长曲线
- **核心思路**：不新增装备也不改掉落来源，将 R28/R29 基准与特殊 Boss 的 DEF 按真实前序玩家 ATK 下调以适配现有武器阶梯：
  1. 校准基准时不再对 R28 预装 `大罗剑胎`、不再对 R29 预装 `三世铜棺`（改用真实可获得的前序顶装重新计算 R28 `unit1X` 与 R29 `unit1X`）；
  2. 将 `end_quasidi_1..10` DEF 从 `10^23` 下调至 `~1e17–5e18`；将 `尸骸仙帝` / `end_xiandi_1..10` DEF 从 `10^29` 下调至 `~1e22–5e24`；
  3. 同步纳入 `BEYOND_JIDAO_TIER`（`beyond_dao_1..10`）的梯度校准，使 `beyond_dao_10` DEF 不超过 `三世铜棺之主`（例如阶梯 `1e25 → 5e27`，且 `三世铜棺之主` DEF 调整为 `~1e26–5e27` 配合 300 颗内超界丹可击穿）。
- **影响评估**：对现有存档零破坏（持有超模旧神兵的老存档会变强）；R28/R29 整体难度曲线大幅平滑，不再依赖单次 `10^8×` 武器跳变；**不会影响 R00–R27 与 V11**；不影响全局公式与原著保护；缺点是需修改 Stage 15 确立的 R28/R29 特殊 Boss 基准数值。
- **预期 TTK 变化**：持 `镇渊戟` 开荒 `end_quasidi` TTK `~15–45s`；持 `紫电锤` 打 `尸骸仙帝` TTK `~20–50s`；持 `大罗剑胎` 配少量超界丹即可在 `30–90s` 内挑战 `三世铜棺之主`。

### 方案 C：保持核心属性数值基本不变，调整装备获取顺序、保底/合成渠道与破局机制
- **核心思路**：尽量不改动 Boss 大面板，而是疏通“鸡生蛋”顺序与超界丹/突破壁垒：
  1. 将 `eq_mod_daluo_sword_embryo` 改为 **不需先杀 `尸骸仙帝`**（例如由 R28 准仙帝四帝掉落碎片合铸，或击败 `end_quasidi_10` 保底任务解锁），让玩家先拿剑胎再进仙帝荒墟；
  2. 为 `special_boss_corpse_emperor` 与 `special_boss_copper_coffin_lord` 解除 `noPity: true` 限制或增加【帝料碎片保底合成】（每击杀一次掉碎片，N 次必得），并下调 `realms.ts` R29 突破所需的 `99,999` 击杀数为可肝范围（如 `30~100`）；
  3. 将 7 种超界丹开放给 `end_jidao_1..10` 低概率前置掉落或以 `mat_jidao_ash` / `mat_beyond_jidao_spark` 炼丹合成（降低前序门槛），同时修正 `beyond_dao_10`（唯一被跳过的序列 Boss）DEF 倒挂使之不超过 `三世铜棺之主`。
- **影响评估**：对现有存档 100% 兼容；**极小幅度触及 Boss 基础属性（仅解除 `beyond_dao_10` 倒挂并微调铜棺之主破防路径）**，保留“长线积累破壁”的爽感；不影响 R00–R27、V11 保护、原著封印与全局公式；需要微调 `noPity` 掉落配置与新增 2–3 条合成配方。
- **预期 TTK 变化**：`end_quasidi` 与 `尸骸仙帝` 靠前置解耦与碎片保底平滑推进至 `10–60s`；`三世铜棺之主` 配合 `50–200` 颗超界丹（替代此前所需的 `1,271~44,078` 颗）即可在 `30–90s` 稳定击败。
