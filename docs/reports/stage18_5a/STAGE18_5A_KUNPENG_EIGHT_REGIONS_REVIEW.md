# Stage 18.5-A｜鲲鹏巢与下界八域 R18 衔接专题复核报告

- **复核目标**：确认第二卷核心区/试炼圣所/终章任务与下界八域 R18 解锁一致性，并专项判别 Stage 18.4 `ISSUE-03`（`kunpeng_nest` 入口 R17 vs 校准 R18）是刻意设计还是数据不一致。
- **核心依据**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L234-L260)、[`volume2Data.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume2Data.ts)、[`eightRegionsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/eightRegionsData.ts)、[`explorationData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/explorationData.ts#L1270-L1346)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L128-L130)、[`realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L99)

---

## 一、第二卷鲲鹏巢系列与下界八域全节点检验表（E1）

| 节点 / 任务 ID | 名称 | `minRealmIndex` | `recommendedRealm` | `calibrationRealm` | 前置图 / 剧情标记 / 探索全清 | 核查结论 |
|---|---|---:|---:|---:|---|---|
| `kunpeng_nest` | 北海·鲲鹏巢 | **17** | 18 | **18** | `baiduan_mountain` + `flag_v1_northsea_chart` + `exp:baiduan_mountain` | **入口 R17 / 校准 R18 断崖（详见第二节）** |
| `beihai_outer` | 北海外围·沧溟海域 | **18** | 18 | 18 | `kunpeng_nest` + `flag_v1_kunpeng_qualified` + `exp:kunpeng_nest` | R18 完全一致 |
| `kunpeng_outer_nest` | 鲲鹏巢外围·羽纹秘境 | **18** | 18 | 18 | `beihai_outer` + `flag_v2_beihai_outer_cleared` + `exp:beihai_outer` | R18 完全一致 |
| `kunpeng_outer_hall` | 鲲鹏巢外殿·阴阳古殿 | **18** | 18 | 18 | `kunpeng_outer_nest` + `flag_v2_outer_nest_cleared` + `exp:kunpeng_outer_nest` | R18 完全一致 |
| `kunpeng_core_zone` | 鲲鹏巢核心区域·太古圣坛 | **18** | 18 | 18 | `kunpeng_outer_hall` + `flag_v2_outer_hall_cleared` + `exp:kunpeng_outer_hall` | **核心区确为 R18 前置** |
| `kunpeng_trial_sanctum` | 鲲鹏传承试炼·九万里道台 | **18** | 18 | 18 | `kunpeng_core_zone` + `flag_v2_core_qualified` + `exp:kunpeng_core_zone` | **试炼圣所确为 R18 前置** |
| `q_mod_v2_1` ~ `q_mod_v2_3` | 第二卷三条主线（含终章） | `req: 18` | - | - | `q_mod_v1_4` -> `v2_1` -> `v2_2` -> `v2_3` | **第二卷终章任务链全部为 R18** |
| `region_huang` | 下界八域·荒域古境 | **18** | **18** | 18 | `kunpeng_trial_sanctum` + `flag_v2_kunpeng_trial_cleared` | **八域入口确为 R18 解锁** |
| `region_huo` | 下界八域·火域焚桑 | **18** | **18** | 18 | `region_huang` + `flag_r3_huang_cleared` | R18 一致 |
| `region_shi` / `region_cang` | 石域 / 沧域 | **18** | 19 | 18 | 链式推进 + 对应 `cleared` | R18 可进、推荐 R19 |
| `region_qing` / `region_lei` / `region_mo` / `region_xuan` | 青域 / 雷域 / 魔域 / 玄域 | **19** | 20 | 19 | 链式推进 + 对应 `cleared` | 后四域 R19 合体期进入（与设计符） |

- **UI 与任务联动验证**：`q_mod_v2_1` 到 `q_mod_v2_3` 与 `q_r3_region_huang_main` 到 `q_r3_region_cang_main` 全部设置 `reqRealmIndex: 18`；青/雷/魔/玄四域设 `19`。无任何残留的 R19 隐藏锁阻断下界八域入口。

---

## 二、`ISSUE-03` 专项五问解答：`kunpeng_nest`（入口 R17 vs 校准 R18）

### 1. 这是有意设置的提前入口，还是数据不一致？
**二者兼有，本质是“为解死锁刻意提前入口，但战力校准未同步适配的半成品衔接”**：
- **为何设 `minRealmIndex: 17`（有意部分）**：[`MOD_REALM_EXPLORATION_GATES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L99) 规定 **`[18]: 'kunpeng_nest'`** —— 即必须先完成 `kunpeng_nest` 全部主线探索，才能从 R17（化神期）突破至 R18（炼虚期）。提交 `8e3fea4` 为解决原有跨境循环死锁，特意把 `kunpeng_nest.unlockCondition.minRealmIndex` 下调为 `17`（见 [`engine.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L12630)）。
- **为何内部仍校准为 R18（不一致部分）**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L128-L130) 中的特判语句：
  ```ts
  if (map.id === 'kunpeng_nest') {
    return Math.max(18, map.recommendedRealmIndex ?? 18);
  }
  ```
  依然硬锁定以 `REALM_BALANCE_BENCHMARKS[18]` 校准全图三只怪物（普通怪 `2.33B HP / 3.23M ATK`、精英 `5.97B HP / 4.68M ATK`、首领 `61.31B HP / 7.96M ATK`），相较 R17 基准跃升 **`36.39× HP / 23.48× ATK`**。

### 2. 玩家在 R17 进入后是否能够正常完成入口阶段？
核查 [`explorationData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/explorationData.ts#L1270-L1346) 中 `kunpeng_nest` 的 4 条主线探索节点（突破 R18 前必须在 R17 完成）：
1. `node_kp_northsea_entry`（入口节点）：要求击杀 `3 只 kunpeng_sea_serpent`（`2.33B HP`）；
2. `node_kp_ruins_survey`：要求击杀 **`1 只 kunpeng_rune_warden`（`5.97B HP / 4.68M ATK`）**；
3. `node_kp_yinyang_puzzle`：解谜 `puz_kp_yinyang_array`；
4. `node_kp_guardian_clear`：要求击杀 **`1 位 kunpeng_trial_avatar`（`61.31B HP / 7.96M ATK`）**。

本次使用 R17 极配构建实测 `tickCombat`：
- 仅 `D_reachable R17`（未装道树）：打 `kunpeng_sea_serpent`（`10.4s` 阵亡）、`kunpeng_rune_warden`（`13.3s` 阵亡）、`kunpeng_trial_avatar`（`3.6s` 阵亡）**全败**；
- `D17 + 全 +10 强化 + 171 点剑修道树 + 大红药 + 主动技能`：可击杀入口小怪 `kunpeng_sea_serpent`（`0.7s`），但挑战必须打过的 `kunpeng_rune_warden`（`4.0s` 阵亡）与 `kunpeng_trial_avatar`（`0.8s` 阵亡）仍被秒杀；
- 相比之下，进入 `R18` 的 `D_reachable R18` 可 `0.4s / 0.7s / 17.5s` 轻松全通。

### 3. 是否会遭遇明显超出当前阶段的战斗？
**会，在 Mod ON 模式下直接遭遇 R18 强度怪物（`36.39×` 血量断崖）**；在常规路线玩家若不切换回 Vanilla（`kunpeng_trial_avatar` 原版为 `26.5M HP / 880K ATK`）或依赖极特殊防秒杀道树构筑并长期超境挂机，难以在 R17 正面完成该图的 4 步主线探索。

### 4. 是否存在 R18 后才开放的内部区域？
`kunpeng_nest` 内部 3 个子区域（`kp_northsea_gate`、`kp_yinyang_hall`、`kp_inner_sanctum`）均对 R17 开放；真正设在 R18 解锁的是后继 **第二卷全 5 张独立地图**（`beihai_outer` 到 `kunpeng_trial_sanctum`）。

### 5. 是否会影响任务和剧情推进？
**会影响 R17 → R18 破境衔接的正常 Mod ON 流畅度**（因为必须清完 `kunpeng_nest` 主线才能破入 R18），虽然不会形成“无法绕过的死锁”（因 R22 前可随时关 Mod 回原版平滑通过后再开回 Mod，也可堆极致体修上限硬拖），但确实构成显著体验障碍。

**复核定级**：`ISSUE-03` 维持 **`P1`（重要境界衔接校准偏差）**，建议纳入 **Stage 18.5-B**（如保留入口与小怪略低缓冲/随 `minR=17` 梯度微调或允许守卫战与 R17 门控强度对齐），本阶段不做改动。
