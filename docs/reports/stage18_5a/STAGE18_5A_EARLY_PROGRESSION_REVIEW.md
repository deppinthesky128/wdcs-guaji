# Stage 18.5-A｜前期成长体系与 ISSUE-01 重新审查报告（Early Progression Review）

- **声明**：**本阶段没有修改任何前期数值**（包括 R00–R12 人物成长、怪物属性、经验曲线、掉落与挂机倍率均保持原状 0 改动）。
- **核心依据**：[`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)、[`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[`globalBalanceAuditSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)

---

## 一、`ISSUE-01` 重新分类结论

- **Stage 18.4 原判定**：`P0`（“Mod 开启后 R00–R06 怪物膨胀 100×–1000×，真实新手卡死”）。
- **Stage 18.5-A 重新分类**：**`SIMULATION_ARTIFACT`**（主要结论系由静态模拟构造方式导致；在手动提前开启 Mod 且零铺垫冲高级怪的特定前提下附加 `CONDITIONAL` 高压说明）。
- **结论约束**：因无证据表明真实玩家存在无法突破的成长阻断，**禁止以修正模拟样本阵亡为由下调 R00–R12 怪物数值或加快前期玩家成长速度**。

---

## 二、七大核心审查问题逐一实证解答（E1 / E3 / E4）

### 1. Stage 18.4 使用的 D 类合成满配样本究竟代表什么玩家构筑？
通过直接核查 [`buildBenchmarkPlayerStateForRealm`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L291-L420)，所谓“D 类基准样本”实为程序合成的 **极限定档标尺**，其在 `r = 0..2` 时即具备：
- **全 18 项技能直接预设 `Lv.99`**（包含剑法/刀法/拳法/身法/内功/防御，实测仅满级战斗技能被动即可带来巨大基础增幅）；
- **全部可用功法直接设为 `Lv.100` 圆满**（如 `R1` 即带 `tech_iron_palm@100` + `tech_qingfeng_sword@100`）；
- **递归解锁当前阶段理论可达的所有天赋且 `100%` 参悟**（`R0 = 51 门`、`R1 = 81 门`、`R2 = 106 门`）；
- **全装备槽位强行填充当前阶段最优解**（`R0 = 9 槽`、`R1 = 14 槽`、`R2 = 15 槽`）。

这使 D 类样本在 `R00 (Lv.1)` 就拥有 `1,123 ATK / 505 DEF / 6,027 HP`、`R02 (Lv.21)` 拥有 `12,155 ATK / 1,794 DEF / 41,979 HP`。`REALM_BALANCE_BENCHMARKS[0..6]` 正是基于 D 类数值校准（`E1`）。

### 2. 这些样本是否能够代表真实新手玩家？
**完全不能代表**。没有任何真实 R00 新手会在 `Lv.1` 拥有 `18 项 Lv.99 技能` 与 `51 门满参悟天赋`，也不会在刚踏入 R01 时集齐 14 个槽位的最优稀有装备与 81 门满级天赋。同理，Stage 18.4 对照组所使用的静态 B/C 快照虽然降格了装备与技能等级，却被强行锁死在 `level = 1 + 10 * realmIndex`（如 R01 固定 Lv.11、R02 固定 Lv.21），且未启用道树、主动技能与离线积累，同样不代表真实放置玩家的动态时间成长。

### 3. 是否存在样本携带了不符合正常新手进程的成长资源？
**存在**。`buildBenchmarkPlayerStateForRealm` 直接跳过了时间积累曲线，赋予了新手期不可能拥有的 `Lv.99` 全部战斗与生活技能以及 `51–106` 门高参悟天赋；反过来，Stage 18.4 的战损计算脚本也存在构造失真：其采用纯静态平砍 DPS 除算，完全剔除了 [`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L503-L520) 中的主动招式倍率（`autoCastSkills`）与自动吃药（`tryAutoHeal`），甚至因此把 **设计基准自身 `D_reachable` 算成了败仗**（Stage 18.4 报告称 D 类打 `bandit_chief` 为 `157.89s/L`，而本次实机运行真实 `tickCombat` 引擎验证 `D_reachable` 仅需 **`27.2s` 即可正面击杀 `bandit_chief`**！）。

### 4. 自动化模拟中的死亡是否发生在正常挂机成长过程中？
**不是，属于脱离默认启动与真实循环的人为强行越压**。真实游玩环境下有两重事实：
1. **全局默认起步状态为原版（Vanilla，Mod OFF）**：调用 [`createDefaultEnabledMods`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts) 返回 `{ perfect_zhetian: false }`。在原版下 `bandit_scout` 仅 `420 HP / 52 ATK`、`bandit_chief` 仅 `7,600 HP / 640 ATK`，所有 R00–R06 地图皆属流畅平推；
2. 即使玩家选择开启 Mod，放置 RPG 的常规做法是在安全阈值怪区（或通过采集/打坐/制作）稳步升至足以应付目标怪再切换战区，而非用零铺垫初始号硬撞高数倍战力的跨区首领。

### 5. 玩家死亡后是否仍可持续获取经验和成长资源？
**100% 可以且零死亡惩罚**。核查 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1062-L1080) 与 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 战败逻辑：
- 战败触发 [`resolveCombatDefeatRetreatTarget`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1064) 安全撤回 `novice_village`（青溪新手村）并保留 `35% HP`；
- **零倒扣机制**：已获得的玩家经验（`xp`）、等级（`level`）、修为（`cultivationXp`）、铜钱（`copper`）、背包道具、技能熟练度（`skills`）、宠物等级与任务进度 **一丝不扣、全部保留**。

### 6. 是否存在正常的刷怪、升级、属性点分配和再次挑战路径？
**存在且极为稳固**。实测 Mod ON 前期可零门槛依赖以下五大并行生长通道（证据等级 `E3/E4`）：
1. **豁免练级怪**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L310-L312) 明确保留 `wild_rabbit`（`55 HP / 8 ATK / 2 DEF`）与 `sparring_young_shihao` 不被 Mod 放大，离线/在线均可无伤连刷并稳定触发 `pet_bamboo_hound` 解锁（实测 Mod ON 挂野兔 `1h → Lv.14`、`12h → Lv.37`、`24h → Lv.49`、`168h → Lv.106`，修为破 `304 万`、宠物达 `Lv.75`）；
2. **生活采集与工坊循环**：采矿/采药/伐木/狩猎/垂钓及炼丹/锻造不受怪物强度影响，直接稳定产出等级经验、基础装备与 R01（`herb_blood_grass ×3`）/ R02（`pill_body_temper ×1`）突破必需品（**R01 与 R02 突破均不需要击败任何首领**）；
3. **自由属性点与道树成长**：每升 1 级获得 3 点自由属性点（[`grantPlayerXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L124)），突破 R01/R02 解锁更多装备槽位、功法位及道树点数（`R0=1 / R1=3 / R2=6 / R3=10`）；
4. **再次挑战平滑度实测**：当现实中的 R02 Mod ON 玩家经历常规挂机养成（`Lv.60 / 技能 Lv.50 / 8强R0-R2装`）后即可 `5.4s` 击杀 Mod ON `mountain_pheasant`（39,199 HP），进一步积累道树与天赋后即可正面攻略 `bandit_scout` 与 `bandit_chief`；
5. **灵活双轨切换兜底**：在 `R22`（真仙）以前，玩家可随时在「设置面板」自由开关 `perfect_zhetian` Mod，原版通畅直达中后期。

### 7. 为什么真实玩家能够正常推进至合体期，而模拟样本会得出前期推进受阻的结论？
归纳三条核心因果链（`E1 / E3`）：
1. **默认状态与切换自由**：真实新档初始以 `perfect_zhetian: false`（原版）启动，前中期怪物强度低且顺滑，玩家天然可以一路平稳推进到 `R19 合体期`（及 R22 之前随时开闭 Mod，参见 [`stage18_3b3_5_r1_real_progression.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L616) 验证过真实推进主链）；
2. **放置时间维度被静态快照剥离**：Stage 18.4 对样本 B/C 采取“冻结等级（如 R01 卡在 Lv.11）+ 无道树 + 无主动技能 + 无吃药”的单次静态秒杀检测，相当于把需要几小时挂机蓄力的目标强迫 `0 小时初入直推`，将 **合理的阶段性战力门槛误判为“永久卡死”**；
3. **静态脚本评估公式缺陷**：Stage 18.4 使用简化期望 DPS 计算而未调用游戏真实战斗驱动 `tickCombat`，高估了模拟败局比例。

---

## 三、数据分类矩阵与后续建议

| 证据类别 | 本次掌握情况 | 在 `ISSUE-01` 中的结论意义 |
|---|---|---|
| 源码静态规则（`E1`） | 已完整核对 | 默认 Mod OFF、死亡零损失、野兔豁免、R01/R02 无需打Boss |
| 真实战斗与挂机引擎实测（`E3/E4`） | 已实测 | `D_reachable` 在 `tickCombat` 实际 `27.2s` 击杀 `bandit_chief`；Mod ON 挂野兔/采集持续稳定涨级无阻断 |
| 真实存档成长链路测试（`E4`） | `stage18_3b3_5_r1` 已过 | 原版及跨阶段纯合法路径直通高阶境界毫无阻滞 |
| **真实玩家多日行为统计（`E5`）** | **暂无线上遥测 / 待收集** | 尽管没有路径中断，但是否有部分“开局即开 Mod 且不看原版”的玩家觉得 Mod R01–R05 偏慢，需要实测用户反馈 |

- **后续处理建议**：`ISSUE-01` 正式重分类为 **`SIMULATION_ARTIFACT`**（从 P0 降级为不阻断进程的条件高压观察项）；**当前绝不改任何 R00–R12 前期数值**，仅建议未来在收集到足够多早期直接开启 Mod 的真实玩家反馈（`E5`）后，再决定是否针对 Mod R01–R05 做微幅节奏平滑。
