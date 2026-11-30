# Stage 18.2：R28 / R29 / 祭道 / 祭道之上 终局闭环完整验证报告

- **验收日期**：2026-11-30
- **审核依据**：[`src/game/data/endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)、[`src/game/data/skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts)、[`src/game/stage18Audit.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts) Test 7 & Test 9–11
- **结论**：**CONDITIONAL PASS（有限闭环通过，附带 3 项重要结构性实测缺陷披露）**。
  - Stage 18.1 方案 A 新增的 **7 件可锻造过渡装备** 与 **6 种核心材料** 已全部真实实装且 **零循环依赖**，成功打通了 **严格不预装大罗剑胎/三世铜棺、0 颗超界丹** 前提下的 `R28 → R29 → 祭道 → 祭道之上` 在线逐阶击穿路径。
  - 但实测同时暴露出 **3 项严禁擅改、须提请决策/纳入 Stage 18.3 处理的真实问题**：① `R28` 离线统计判定因 `HP/DEF` 过渡偏低导致 `deathSec < TTK` 而触发 `retreatedSafely = true`（在线能过、离线重伤撤退）；② `超脱源海` 三件套（合计基础 ATK `8.00e33`）超越 `三世铜棺`（`9.50e29`）**8,421 倍**，导致 2% 稀有终极掉落被过渡散件完全淹没且 `end_jidao`/`铜棺之主` 沦为 `0.35s` 秒杀；③ `beyond_dao_5..10` 击杀经验（`1.677e22`）引发 `grantPlayerXp` 单次 **1.34 亿次 `while` 循环（阻塞主线程 ~31 秒）**。

---

## 一、7 件新增过渡装备与 6 种材料可达性审计

> 全量逐项明细见 [`STAGE18_2_MATERIAL_ACCESSIBILITY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_2_MATERIAL_ACCESSIBILITY.csv)。

### 1.1 命名口径核对（提示词 vs 源码实装）
Stage 18.2 提示词中曾出现「超界源初战袍/战靴/护身符」写法；经源码核对，实际注册 ID 与显示名称为：
- `eq_beyond_origin_warcloak`：**超脱源海战氅**（`cloak`，`ATK 2.0e33 / DEF 3.5e35 / HP 6.0e37 / dmgReduction 0.32 / dodgeRate 0.22`）
- `eq_beyond_origin_greaves`：**超脱源海战靴**（`shoes`，`ATK 2.0e33 / DEF 2.5e35 / HP 4.0e37 / armorPen 0.32 / aspd 0.35`）
- `eq_beyond_origin_talisman`：**超脱因果佩**（`necklace`，`ATK 4.0e33 / QI 1.5e34 / critRate 0.28 / armorPen 0.36 / comboRate 0.20`）

### 1.2 锻造配方与材料前置闭环核查
7 条 `artifactForging` 配方（技能等级要求 `Lv.42 → Lv.65`）所需 6 种核心材料全部可在对应阶段之前合法获取：
- **双渠道可达（采集 + 上游首领掉落）**：
  - `mat_xianwang_crown_jade`（仙王道冠玄玉）：`mining Lv.92` (`25–45`) + `end_xianzun_1..10` (`0.9`)；
  - `mat_quasidi_origin_stone`（准仙帝道源石）：`hunting Lv.95` (`30–60`) + `end_xianwang_1..10` (`0.9`)；
  - `mat_xiandi_eternal_seed`（仙帝纪元道种）：`herbalism Lv.98` (`40–80`) + `end_quasidi_1..10` (`0.9`)；
- **纯战斗掉落（无采集入口，但前序可达、无循环死锁）**：
  - `mat_dark_origin`（仙海本源道晶）：`sea_of_realms` / `zhetian_forbidden_zones`（R23–R24）；
  - `mat_jidao_ash`（祭道源灰）：`end_xiandi_1..10` (`0.9`)、`special_boss_corpse_emperor` (`1.0`) 等（`永劫镇帝戟` 铸造后可稳定刷取）；
  - `mat_beyond_jidao_spark`（超脱原初之火）：`end_jidao_1..10` (`0.9`)、`beyond_dao_1..10`（`祭道焚渊神矛` 铸造后可瞬杀 `end_jidao_1..10` 稳定刷取）。

---

## 二、R28 → R29 → 祭道 → 祭道之上 逐阶实战推演（严格零预装）

> 本次验证严格遵循 **未击败目标 Boss 前不预装其掉落（如大罗剑胎/三世铜棺）、不注入超界丹（`beyondDaoBonuses = 0`）、不跨界带高阶装备**，全量数据见 [`STAGE18_2_FINAL_TTK_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_2_FINAL_TTK_MATRIX.csv)。

| 推进阶段 | 测试配置（核心装备） | 玩家 ATK / DEF / HP | 目标 Boss（HP / DEF / effDef） | 期望 DPS / 理论 TTK | 死亡时间 | 在线 `tickCombat` | 离线结算 | 结论 |
|---|---|---|---:|---:|---:|---:|---|---|
| **1. R28 开荒** | 持 `eq_quasidi_abyss_halberd`（无骨印/骨尺） | `1.45e22 / 3.00e21 / 4.06e22` | `end_quasidi_1` (`1.35e25 / 1.82e23 / 4.25e22`) | `5.17e25` / `2.23s` | `0.294s` | **`1.40s` 击杀** | **`0` 杀 (`retreated=true`)** | 在线可行 / **离线重伤撤退** |
| **1. R28 开荒** | 同上 | 同上 | `end_quasidi_10` / `mieshi` (`2.10e26 / 3.30e23`) | `4.25e25` / `4.94s` (`无技 7.25e23s`) | `0.161s` | **`2.80s` 击杀** | **`0` 杀 (`retreated=true`)** | 在线抢攻胜出 / **离线重伤撤退** |
| **2. R28 毕业** | `eq_mod_violet_thunder_hammer` + `骨印/骨尺` + `星氅` | `2.52e22 / 6.39e21 / 9.06e22` | `special_boss_mieshi` (`2.10e26 / 3.30e23`) | `8.94e25` / `2.35s` | `0.361s` | **`1.40s` 击杀** | **`0` 杀 (`retreated=true`)** | 同上，缺 R28 生存装导致离线判定撤退 |
| **3. R29 开荒** | `eq_xiandi_dawn_halberd` + `eq_xiandi_warden_pauldrons` + 前序装 | `1.17e29 / 2.15e28 / 2.99e29` | `尸骸仙帝` (`1.26e32 / 1.58e29 / 3.59e28`) | `8.08e32` / **`0.156s`** (`无技 3.50s`) | `1.46s` | **`0.35s` 击杀** | **`1` 杀 (`ret=false`)** | **彻底打通（无大罗剑胎稳杀尸骸）** |
| **3. R29 开荒** | 同上 | 同上 | `end_xiandi_10` (`3.14e32 / 3.95e29`) | `7.85e32` / **`0.400s`** (`无技 26.0s`) | `0.579s` | **`0.35s` 击杀** | **`1` 杀 (`ret=false`)** | **彻底打通** |
| **4. R29 毕业** | 加穿 `eq_xiandi_eternal_robe` + `永劫镇帝戟` 升品 | `1.52e29 / 2.79e28 / 3.88e29` | `end_xiandi_10` / `花粉帝` (`3.14e32`) | `1.03e33` / **`0.304s`** | `0.754s` | **`0.35s` 击杀** | **`1` 杀 (`ret=false`)** | 在线/离线双通 |
| **5. 祭道开荒** | 换装 `eq_jidao_ash_spear` | `9.00e32 / 1.78e32 / 2.38e33` | `end_jidao_1..10` (`6.75e25..6.75e28`) | `3.55e35..5.23e36` / **`1e-10..1e-8s`** | 无压 | **`0.35s` 一击** | **`1` 杀 (`ret=false`)** | 过渡幅度过大（已成 1 击秒杀） |
| **6. 祭道毕业** | 加装 `eq_jidao_origin_armor` | `9.00e32 / 1.78e32 / 2.38e33` | `beyond_dao_1` / `beyond_dao_4` (`1.35e32..1.35e35`) | `5.53e36..4.30e36` / **`2e-5..0.03s`** | 无压 | **`0.35s` 一击** | **`1` 杀 (`ret=false`)** | 通杀 `beyond_dao_1..4`（含超界丹产区） |
| **6. 祭道毕业** | 同上 | `9.00e32` | `beyond_dao_5` (`1.35e36 / effDef 1.87e34`) | `3.16e2` / `4.27e33s` | — | `0.70s` (首爆技能) | **`0` 杀** | 均伤触底为 `1`，需换超脱源海三件套推进后五席 |
| **7. 祭道之上开荒** | + `超脱源海三件套` (**无铜棺、0超界丹**) | **`1.44e37 / 7.12e38 / 1.19e41`** | `beyond_dao_10` (`1.35e40 / DEF 8.20e38 / effDef 1.87e38`) | 普攻 `2.54e2` / 技 `1.38e40` (**`0.981s`**, 无技 `5.04e37s`) | `173s` | **`0.35s` 击杀** (阻塞 **30.97s**) | **`1` 杀 (`ret=false`)** | **无铜棺 0 丹可借技能击穿 `beyond_dao_10`** |
| **7. 祭道之上开荒** | 同上 (**无铜棺、0超界丹**) | `1.44e37` | `三世铜棺之主` (`3.14e39 / DEF 3.95e36 / effDef 8.99e35`) | `1.05e41` / **`0.0298s`** (`无技 0.502s`) | `8.82e40s` | **`0.35s` 击杀** (阻塞 **5.63s**) | **`1` 杀 (`ret=false`)** | **0 丹无铜棺即可一击秒杀铜棺之主** |
| **8. 祭道之上毕业** | 换装掉落物 `eq_mod_three_era_copper_coffin` (0丹) | **`1.44e37`** (`+0.0056%`) | `beyond_dao_10` / `三世铜棺之主` | `1.38e40` (`0.981s`) / `1.05e41` (`0.0298s`) | 同上 | **`0.35s` 击杀** | **`1` 杀 (`ret=false`)** | 三世铜棺 (`9.5e29`) 被超脱套 (`8e33`) 完全淹没 |

---

## 三、R28/R29 闭环核心发现与架构诊断

1. **原 Stage 18.1 死锁已解除**：在不使用后置掉落 (`大罗剑胎` / `三世铜棺`) 且保持 `beyondDaoBonuses = 0` 下，玩家可沿着 `渊海戟 -> 永劫镇帝戟+巡天护肩 -> 祭道焚渊神矛 -> 超脱源海三件套` 一路单向向前推进直至击杀 `三世铜棺之主`。
2. **新暴露的 4 项真实缺陷（按 Stage 18.2 纪律完整记录，未擅改）**：
   - **[P1] R28 在线与离线生存判定分歧**：`R28_开荒` 与 `R28_毕业` 玩家气血 (`4.06e22 ~ 9.06e22`) 低于 `end_quasidi` / `灭世老人` 单次秒伤 (`deathSec = 0.16–0.36s < TTK = 2.23–4.94s`)。在线因玩家先手高频率爆发于 `1.40–2.80s` 击杀 Boss，但离线按均摊统计承受 (`dmgPerKill = monsterDps × fightDuration > maxHp`) 必然判定 **`retreatedSafely = true`（0 击杀）**。
   - **[P1] `超脱源海三件套` 基础数值越位掩盖终极掉落**：三件可锻造防具/饰品合计基础 ATK 达 `8.00e33`，不仅比 `eq_jidao_ash_spear` 高 `16,000×`，更比终极首领 `2% noPity` 稀有掉落 **`三世铜棺`（`9.50e29 ATK`）高出 8,421 倍**；同时把 `铜棺之主` 压缩成 `0.35s` 秒杀靶子。
   - **[P0/性能] `beyond_dao_5..10` 击杀经验引发 UI 冻结级长循环**：[`grantPlayerXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L31-L40) 采用逐级 `while (state.xp >= xpForPlayerLevel(state.level))` 累加等级，而 `beyond_dao_1` (`xpReward = 1.6777e19`) 一次将角色从 `Lv.291` 推至 **`Lv.8,958,006`**（耗时 **`1.38s`**），`beyond_dao_10` (`xpReward = 1.6777e22`) 一次推至 **`Lv.134,490,435`**（单次阻塞主线程 **`30.97s`**！）；`铜棺之主` (`1e20`) 亦阻塞 `5.63s`。
   - **[P2] `beyond_dao_9..10` vs `三世铜棺之主` 208× DEF 倒挂仍存在**：`beyond_dao_10` DEF (`8.20e38`) 仍高于 `铜棺之主` (`3.95e36`) 208 倍，致使 `超脱源海` 开荒期普攻仍被钳位 `1`（仅凭技能爆发 `0.98s` 强破），却一刀秒杀更后面的终极 Boss (`0.03s`)。
