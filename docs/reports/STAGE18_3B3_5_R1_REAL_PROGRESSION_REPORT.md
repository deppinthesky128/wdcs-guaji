# Stage 18.3-B-3-5-R1｜合法成长路径复测与真实养成报告

- 基线分支：`test/stage18-3b1-v2-real-progression`
- R1 起始提交：`52455837519902f66c8fec7a7190254f3ecc9d35`（Stage 18.3-B-3-5）
- 证据载体：[`stage18_3b3_5_r1_real_progression.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts)
- 数据账本：
  - [`STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv)（90 行：72 条原 B-3-5 重标 + 18 条 R1 新增链路）
  - [`STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv)（443 笔连续真实 `tickCombat` 击杀明细）

---

## 1. 证据分级体系与“诚实降格”结果

| 证据等级 | 条数 | 含义与判定标准 |
|---|---|---|
| `SYNTHETIC_PRESEEDED_BENCHMARK` | 72（原 B-3-5）+ 3（合成满级对照） | 允许直接写入 `state.level` / `baseAttributes` / `sect` / `unlockedTitles` / `defeatedBosses` 或直调奖励公式的压力对照；**严禁再冒充真实玩家成长路径** |
| `REAL_GAMEPLAY_PROGRESSION` | 9 组 | 从 `createInitialGameState` Lv.1 起，100% 通过正式 UI/引擎入口（`allocateAttributePoint`、`attemptRealmBreakthrough`、`joinSect` + `doSectContributionTask`、`syncUnlockedTitles` + `equipTitle`、`advanceKunpengStage`、`checkAndGrantPets` + `setActivePet`、`startCombatActivity + tickCombat -> handleMonsterDefeated`）推进；`injected_fields = NONE` 或仅对照组切换流派 |
| `PARTIALLY_GAMEPLAY_DERIVED` | 7 组 | 基于真实 `P7`（R28 Q10 通关）存档克隆，仅对 `R28 -> R29` 冻结非宠物硬壁垒作显式单点桥接，其余装备锻造、掉落、`attemptRealmBreakthrough(R29)` 与 `end_xiandi_1..10 → end_jidao_1..10 → beyond_dao_1..10 → Copper Coffin` 100% 由真实 `tickCombat` 驱动 |
| `NOT_VERIFIED` | 1 组 | `R1_REAL_R29_ZERO_INJ_PROBE`：纯零注入 `R28 → R29` 实测被冻结门槛拦截的诚实边界结论 |

---

## 2. 真实零注入成长闭环（`REAL_GAMEPLAY_PROGRESSION`）实测结果

### 2.1 `B35-R1-02`：Lv.1 → R23..R27 全程携带出战宠物演进

| 阶段 / 节点 | 人物等级 | 已分配 / 合法预算 | 出战宠物与等级 | 本阶段真实目标怪 / BOSS | `tickCombat` 击败 | BigInt 守恒 |
|---|---|---|---|---|---|---|
| R00 新手起步 | `Lv.2` | `allocateAttributePoint` 严格对齐 | 无 → kill#15 解锁 `pet_bamboo_hound`（kill#16 `Lv.1 + 7`） | `wild_rabbit` ×16 | PASS | `true` |
| **R23 金仙** | `Lv.1,009` | `4728 / 4728` | `pet_bamboo_hound` **`Lv.733`** | `exotic_supreme_projection` | PASS (0.35s) | `true` |
| **R24 太乙金仙** | `Lv.1,576` | `6809 / 6809` | `pet_bamboo_hound` **`Lv.1,146`** | `anlan_projection` | PASS (0.70s) | `true` |
| **R25 大罗金仙** | `Lv.2,979` | `11518 / 11518` | `pet_bamboo_hound` **`Lv.2,167`** | `purple_mountain_ancient_king` | PASS (2.10s) | `true` |
| **R26 仙尊** | `Lv.3,997` | `15272 / 15272` | `pet_bamboo_hound` **`Lv.2,907`** | `forbidden_zone_shadow` | PASS (1.40s) | `true` |
| **R27 仙王** | `Lv.6,916` | `25029 / 25029` | `pet_bamboo_hound` **`Lv.5,031`** | `sea_king_remnant` | PASS (0.35s) | `true` |

### 2.2 `B35-R1-03 (Track 3A)`：R00 → R28 Q1..Q10 时序闭环

通过 `runStage18_3b1_V2RealProgression` 全正式入口（`P0 -> P1 -> P2 -> P7`）并经真实 `tickCombat` 回放 `end_quasidi_1..10`：
- 宗门：`sect_taixu_immortal`，贡献 `>= 3000`；鲲鹏 4 阶（5 阶按原著封印锁定 `canAdvance = false`）；
- `pet_flame_qilin` 于 Q1 出战自 `Lv.1` 逐杀升至 `Lv.167,203`，连破至 Q10 达 **`Lv.1,700,399`**（`xp = 776,706,250,004n`）；
- Q10 人物达 **`Lv.3,349,507`**，已分配属性 **`10,054,402 / 10,054,402`**（零越界）；
- Mod 冻结检查：`MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex === 22`，R28 起 `getModToggleLockStatus(p7, 'perfect_zhetian', false).locked === true`。

---

## 3. R28 → R29 纯零注入阻断真相（`NOT_VERIFIED`）

从真实 Q10 毕业态 `P7` 继续通过合法挂机/锻造/修炼并击杀 `corpse_emperor_remnant` 后，调用 `checkBreakthroughRequirements(r29ProbeState)`，真实未满足项如下：

> `天赋神通：UEX 绝世级(0 / 1 门) | 诛灭仙尊级首领(10 / 10.00万) | 诛灭仙王级首领(10 / 10.00万) | 诛灭准仙帝级首领(10 / 10.00万)`

- **阻断性质**：上述 `99,999` 限时首领击杀门槛来自冻结的 `REALMS[29].breakthroughReq.requiredBossCategoryKills` 与 `offlineSystem.ts` `effRespawnSec >= 60` 单次仅计 1 杀规则，**并非 B-3 宠物系统引入的 Bug**；按 R1 任务书第 3.1/3.2 节严禁更改该冻结设计。

---

## 4. R29 部分派生闭环（`PARTIALLY_GAMEPLAY_DERIVED`）

在 `r29Derived` 上**仅针对上述 R28 → R29 非宠物硬壁垒**进行显式单点桥接后，100% 通过 `attemptRealmBreakthrough`、`allocateAttributePoint`、工坊合法锻造（`forge_xiandi_warden_pauldrons` / `forge_xiandi_dawn_halberd` / `forge_jidao_ash_spear` / `forge_beyond_origin_*`）、世界线索与古史传承及真实 `tickCombat` 推进：
1. 通关 `end_xiandi_1..10`（10/10）与 Quasidi/Xiandi 11 尊特殊首领；
2. 通关 `end_jidao_1..10`（10/10）并自然解锁 `endgame_beyond_jidao_domain`；
3. 通关 `beyond_dao_1..10`（10/10）：`pet_flame_qilin` 依次领取冻结特殊宠物经验 `8,388,608,000,000,000,000n` .. `83,886,080,000,000,000,000n`，从 `Lv.9,553,713` 升至 **`Lv.27,680,540`**；
4. 击败 **`special_boss_copper_coffin_lord`**（三世铜棺之主）：领取运行时冻结配置 `SPECIAL_PET_XP_REWARDS.special_boss_copper_coffin_lord` = **`125000000000000000000`（`1.25e20`）**，`pet_flame_qilin` 最终升至 **`Lv.29,515,683`**（余量 XP `60,211,108,834,734`），人物 **`Lv.290,442,694`**；
5. `443 / 443` 笔击杀事件 `bigint_conserved = true`，`caught_up = 404` 次，全程严格满足 `pet.level <= state.level`。
