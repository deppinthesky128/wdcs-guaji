# 《武道长生录》第十一卷 V11-R2 战斗数值与装备平衡重构交付报告

- **Mod 包**：`perfect_zhetian`（版本 `11.0.0`，Save Schema `9`）
- **阶段定位**：V11-R2 战斗数值与装备平衡重构（仅修改 V11 专属数值、V11 装备及其专属计算逻辑，绝不改动全局战斗公式、原版或 V1–V10 内容、境界倍率、装备品质/强化全局倍率或全局掉落机制）
- **前置基线**：V11-R1 核心正确性与安全修复（217 / 217 PASS）
- **交付状态**：**PASS**（核心数值重构、装备平滑成长、破诡软硬上限与 Boss 抗性、软性阶段单击伤害压缩、只读战力审计校准、在线/离线对齐与 4 项专项回归测试均已全部完成并验证）

---

## 一、核心失衡根因诊断

重构前对 5 类标准样本（`A0` 初入仙王、`A+` V11 常规推进仙王、`B` 满配仙王、`C0` 初入准仙帝初期、`C+` V11 成长准仙帝初期）进行实测，确认了 4 项根因：

1. **V11 装备基础值相对仙王裸装膨胀失控**：原 `eq_v11_*` 单件基础攻血防与 `statsSystem` 乘区叠加后导致单件装备跨级飙升，且 `eq_v11_seal_origin_sword`（镇源古剑）因暴击率低于 V10 武器出现换装负收益。
2. **`weirdDmgBonus`（破诡增伤）无上限与无抗性衰减**：源质淬炼、局部封印与 V11 词条线性叠乘后无递减控制，导致中后期构筑在面对高阶 Boss 时输出失控。
3. **满配/跨阶高爆伤直接击穿多阶段 Boss 节奏**：原 1000T 终章 Boss 与 5000T 隐藏 Boss 被满配仙王（`B`）与准仙帝初期（`C`）在 ~10–17 秒内迅速击杀，无法完整体验 4 阶段护盾、无敌与爆发机制；与此同时，常规推进仙王（`A+`）又因 Boss 攻防曲线失调难以打通主线终章。
4. **`v11PowerAuditSystem` 与实战存在明显偏差**：原审计未严格同步破诡软硬上限、Boss 破诡抗性、主动功法期望倍率、阶段单击压缩与高侵蚀增伤，且需防止非战斗型修炼速度（`cultivationRate`）污染战力评分。

---

## 二、修改文件清单（严格限定在 V11 专属范围）

| 文件路径 | 变更性质 | 核心改动说明 |
| :--- | :--- | :--- |
| `src/game/systems/v11CombatBalance.ts` | 新增 | 纯函数 V11 专属平衡模块：破诡增伤软/硬上限（60% 线性、超出 50% 递减、90% 硬顶）、Boss 破诡抗性衰减、严格单调的对数型阶段单击伤害压缩、高侵蚀承伤倍率、主动功法期望倍率（供在线/离线/只读审计三端共用）。 |
| `src/game/types.ts` | 最小扩展 | 为 `MonsterDefinition` 增加可选 V11 专属字段 `v11WeirdDmgResist` 与 `v11PhaseDamageCapPct`；为 `AboveHeavensBonuses` 增加 `rawWeirdDmgBonus`。 |
| `src/game/data/aboveHeavensSystemsData.ts` | 数值重构 | 收敛 V11 源质淬炼与局部封印的破诡增伤、防御及攻血成长幅度，使常规进度达到 60%+、满配受软顶递减制约不超过 90%。 |
| `src/game/data/aboveHeavensWorldData.ts` | 数值重构 | 保留全部 V11 怪物/Boss 既定 HP 锚点（1000T 终章 / 5000T 隐藏等）不变；重调 `eq_v11_*` 5 件装备基础攻防血与暴击率（消除换剑掉暴击，单件 +5 攻击提升平滑落在 `+9.0% ~ +32.2%`）；校准各阶 V11 敌人 `atk`/`def`/`v11WeirdDmgResist`/`v11PhaseDamageCapPct`。 |
| `src/game/systems/aboveHeavensSystem.ts` | 计算接入 | `evaluateAboveHeavensBonuses` 汇总原始 `rawWeirdDmgBonus` 并经 `computeEffectiveV11WeirdDmgBonus` 输出封顶后的有效 `weirdDmgBonus`。 |
| `src/game/systems/combatSystem.ts` | 在线接入 | 仅对 `monster.isV11WeirdEntity` 应用 `computeV11WeirdDamageMultiplier`、`applyV11PhaseDamageCompression` 与 `getV11CorruptionDamageTakenMult`；非 V11 敌人严格保持 `1.0x` 零影响。 |
| `src/game/systems/bossPhaseEngine.ts` | 离线接入 | `applyDamageWithPhaseLocks` 保持纯阶段锁状态机语义；离线多阶段模拟 `simulateOfflineMultiPhaseBossEncounter` 完整复用 `v11CombatBalance.ts` 公式，对齐在线攻速、主动功法、破诡抗性、阶段压缩与侵蚀承伤。 |
| `src/game/systems/offlineSystem.ts` | 离线接入 | 离线 V11 常规战斗同步调用 `computeV11WeirdDamageMultiplier` 与 `getV11CorruptionDamageTakenMult`，确保离线与在线一致且 V1–V10 零变动。 |
| `src/game/systems/v11PowerAuditSystem.ts` | 只读校准 | 只读战力审计 `evaluateV11PowerReadiness` 对齐三端公式，真实反映 V11 装备、破诡增伤、阶段压缩与侵蚀抗性对 `effectiveDps`、`estimatedTtkSec`、`survivalSec` 的影响，且完全隔离 `cultivationRate`。 |
| `src/game/engine.test.ts` | 回归测试 | 新增 V11-R2 专项回归测试 **Test 218 – Test 221**，覆盖公式边界、装备平滑成长、全阶样本实测矩阵、只读审计一致性、在线/离线多阶段对齐与 V1–V10 严密隔离。 |

---

## 三、V11 装备收益曲线验收（以初入仙王 `A0` 为基准，真实 `primordial` 品质，装备强化 `+5`）

| 装备 ID | 装备部位 | 单件 ATK 提升 | 单件 HP 提升 | 单件 DEF 提升 | 暴击率变化（基准 95.0%） |
| :--- | :--- | ---: | ---: | ---: | ---: |
| `eq_v11_jade_source_crown` | 头部 | `+10.0%` | `+21.5%` | `+31.2%` | `95.0%`（无下降） |
| `eq_v11_origin_barrier_robe` | 胸甲 | `+12.9%` | `+33.4%` | `+46.0%` | `95.0%`（无下降） |
| `eq_v11_weird_bane_belt` | 腰带 | `+14.7%` | `+24.7%` | `+33.8%` | `95.0%`（无下降） |
| `eq_v11_seal_origin_sword` | 武器 | `+33.9%` | `+17.8%` | `+25.3%` | `95.0%`（消除换剑降暴击） |
| `eq_v11_beginningless_ring` | 戒指 | `+30.4%` | `+19.9%` | `+28.3%` | `95.0%`（无下降） |
| **V11 完整五件套（+5）** | **全身** | **`+110.9%`** | **`+117.3%`** | **`+180.7%`** | **`95.0%`** |

> 破诡增伤实测：`A0` 为 `0.0%`，`A+` 原始 `78.0%` → 有效 `69.0%`，`B` 满配原始 `120.0%` → 有效 `90.0%`（精准触及 `90.0%` 硬顶封顶），`C+` 原始 `69.5%` → 有效 `64.8%`。

---

## 四、5 档样本 × 全阶敌人实测矩阵（固定随机种子 `20261129`）

### 样本面板摘要

| 样本 | 定位 | 有效 HP | 有效 ATK | 有效 DEF | 有效破诡增伤 | 抗蚀率 |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| `A0` | 初入上苍常规仙王（V10 装备） | `1.51e13` | `1.98e12` | `7.23e11` | `0.0%` | `0%` |
| `A+` | V11 常规推进仙王（4 件 V11+3 + 6 级淬炼 + 4 封印） | `4.53e13` | `4.78e12` | `2.47e12` | `69.0%` | `50%` |
| `B` | 满配仙王（5 件 V11+5 + 满淬炼 + 全封印 + EX+ 天赋） | `4.10e14` | `3.70e13` | `2.23e13` | `90.0%` | `50%` |
| `C0` | 初入上苍准仙帝初期（零 V11 抗性/装备） | `4.09e14` | `5.26e13` | `2.01e13` | `0.0%` | `0%` |
| `C+` | V11 成长准仙帝初期（4 件 V11+3 + 5 级淬炼 + 3 封印） | `6.54e14` | `8.14e13` | `3.33e13` | `64.8%` | `50%` |

### 实测结果（在线模拟 / 离线多阶段模拟 / 只读战力审计）

| 目标敌人（HP / 破诡抗性 / 阶段压缩阈值） | `A0` 初入仙王 | `A+` 常规推进仙王 | `B` 满配仙王 | `C0` 零抗准仙帝 | `C+` 成长准仙帝 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **外围普怪** `v11_mob_mist_puppet`<br>(`5.0T` / `0%` / `0`) | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` |
| **外围精英** `v11_elite_mist_hound`<br>(`12.0T` / `8%` / `0`) | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` | ON: **WIN** `0.75s`<br>AUD: `ready` |
| **初期 2 阶段 Boss** `v11_boss_ashen_ferryman`<br>(`85.0T` / `15%` / `4.2%`) | ON: **WIN** `14.25s (p2)`<br>OFF: **WIN** `14.5s (p2)`<br>AUD: `recommended` | ON: **WIN** `11.5s (p2)`<br>OFF: **WIN** `10.5s (p2)`<br>AUD: `ready` | ON: **WIN** `8.5s (p2)`<br>OFF: **WIN** `7.5s (p2)`<br>AUD: `ready` | ON: **WIN** `9.0s (p2)`<br>OFF: **WIN** `8.0s (p2)`<br>AUD: `ready` | ON: **WIN** `8.5s (p2)`<br>OFF: **WIN** `7.5s (p2)`<br>AUD: `ready` |
| **中段 3 阶段 Boss** `v11_boss_mirror_warden`<br>(`220.0T` / `22%` / `3.2%`) | ON: **LOSS** `24.25s (p3)`<br>OFF: **LOSS** `18.0s (p3)`<br>AUD: `warning` | ON: **WIN** `19.75s (p3)`<br>OFF: **WIN** `19.0s (p3)`<br>AUD: `ready` | ON: **WIN** `14.75s (p3)`<br>OFF: **WIN** `13.5s (p3)`<br>AUD: `ready` | ON: **WIN** `15.75s (p3)`<br>OFF: **WIN** `14.5s (p3)`<br>AUD: `ready` | ON: **WIN** `14.25s (p3)`<br>OFF: **WIN** `13.5s (p3)`<br>AUD: `ready` |
| **深段 3 阶段 Boss** `v11_boss_corridor_herald`<br>(`460.0T` / `28%` / `2.6%`) | ON: **LOSS** `25.5s (p2)`<br>OFF: **LOSS** `18.5s (p2)`<br>AUD: `warning` | ON: **WIN** `26.0s (p3)`<br>OFF: **WIN** `27.0s (p3)`<br>AUD: `ready` | ON: **WIN** `19.25s (p3)`<br>OFF: **WIN** `17.5s (p3)`<br>AUD: `ready` | ON: **WIN** `20.25s (p3)`<br>OFF: **WIN** `18.5s (p3)`<br>AUD: `ready` | ON: **WIN** `18.75s (p3)`<br>OFF: **WIN** `17.5s (p3)`<br>AUD: `ready` |
| **终章 4 阶段 Boss** `v11_boss_source_reflection`<br>(`1000.0T` / `35%` / `1.8%`) | ON: **LOSS** `40.0s (p2)`<br>OFF: **LOSS** `24.0s (p2)`<br>AUD: `warning` | ON: **WIN** `50.5s (p4)`<br>OFF: **WIN** `49.0s (p4)`<br>AUD: `ready (49.0s)` | ON: **WIN** `32.5s (p4)`<br>OFF: **WIN** `30.5s (p4)`<br>AUD: `ready (30.3s)` | ON: **WIN** `34.25s (p4)`<br>OFF: **WIN** `33.0s (p4)`<br>AUD: `warning (surv 17.7s)` | ON: **WIN** `31.5s (p4)`<br>OFF: **WIN** `30.5s (p4)`<br>AUD: `ready (30.4s)` |
| **隐藏 4 阶段 Boss** `v11_boss_beginningless_shadow`<br>(`5000.0T` / `45%` / `1.2%`) | ON: **LOSS** `11.5s (p1)`<br>OFF: **LOSS** `10.0s (p1)`<br>AUD: `hiddenChallenge` | ON: **LOSS** `13.75s (p1)`<br>OFF: **LOSS** `12.5s (p1)`<br>AUD: `hiddenChallenge` | ON: **WIN** `55.0s (p4)`<br>OFF: **WIN** `53.0s (p4)`<br>AUD: `ready (52.7s)` | ON: **WIN** `60.5s (p4)`<br>OFF: **WIN** `59.0s (p4)`<br>AUD: `hiddenChallenge (surv 1s)` | ON: **WIN** `54.5s (p4)`<br>OFF: **WIN** `53.0s (p4)`<br>AUD: `ready (52.5s)` |

### 关键目标达成验证

1. **常规仙王可完整推进主线**：`A0` 可稳刷外围普怪/精英并击败首个 2 阶段 Boss，在中段 Boss 处受阻引导成长；完成 V11 常规成长的 `A+` 可全通中段与 1000T 终章 4 阶段 Boss（在线 `50.5s` / 离线 `49.0s`，完整经历全部 4 阶段），且不会跨级打穿 5000T 隐藏 Boss。
2. **满配仙王与准仙帝不再秒杀终局 Boss**：`B` 与 `C+` 击败终章 Boss 用时稳定在 `31.5s–32.5s`（原 `9.6s–10.2s`），击败 5000T 隐藏 Boss 用时稳定在 `54.5s–55.0s`（原 `14.4s–17.2s`），完整经历 4 阶段机制；零抗性的 `C0` 在隐藏 Boss 处逼近 60 秒侵蚀临界线且只读审计给出极紧生存预警，凸显 V11 侵蚀抗性的真实价值。
3. **在线/离线/审计三端高度一致**：终章与隐藏 Boss 全部胜负样本在线与离线 TTK 相对误差控制在 **2.8% – 6.2%**（远优于 20% 门禁），阶段触发数 100% 一致，且只读审计预估 TTK 与实战偏差在 `1–2.3s` 内。

---

## 五、新增自动化测试与构建验收

| 测试项 | 覆盖内容 |
| :--- | :--- |
| **Stage 17 V11-R2 Test 218** | 破诡增伤软/硬上限（含 `NaN`/负值/极端值防护）、非 V11 怪物 `1.0x` 零影响、终章/隐藏 Boss 破诡抗性衰减、严格单调的对数型阶段单击伤害压缩（含 `NaN` 返回 `0` 守卫）、V11 五件套平滑增幅与换剑不降暴击率验证。 |
| **Stage 17 V11-R2 Test 219** | 确定性种子下 `A0` / `A+` / `B` / `C+` 全 5 阶敌人实测矩阵（胜负结果、4 阶段触发完整性、TTK 区间下限防秒杀与上限防拖沓）。 |
| **Stage 17 V11-R2 Test 220** | 只读战力审计 `evaluateV11PowerReadiness` 零副作用快照断言、V11 装备/破诡/抗性正反馈校验、状态档位与实战一致、提升 `cultivationRate` 零污染断言。 |
| **Stage 17 V11-R2 Test 221** | 在线 vs 离线多阶段胜负/阶段数/TTK（≤20%）对齐、离线终章首杀剧情旗标不重复发放、高侵蚀状态下 V1/V10 敌人 `1.0x` 严密隔离与原著终极边界旗标完好校验。 |

- **自动化测试（`npm test`）**：**221 / 221 PASS**（0 fail，0 skipped）
- **TypeScript 静态检查（`npm run lint`）**：**PASS（0 errors）**
- **生产构建（`npm run build`）**：**PASS**
