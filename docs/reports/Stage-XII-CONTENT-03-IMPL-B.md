# Stage XII-CONTENT-03-IMPL-B 实施与验证交付报告

> 阶段代号：`Stage XII-CONTENT-03-IMPL-B`（外围有限复生、十凶差异化机制、安澜双战及战斗 HUD 正式实施）
> 目标仓库：`deppinthesky128/wdcs-guaji`
> 实施分支：`test/xii-content-03-impl-b`
> 权威依据：`Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1`（`29c2e2aa263fc177d973f9033dc7c59284a3a48b`）、`IMPL-0`（`36554d0cb8759705364144befab415ea93275003`）与 `IMPL-A`（`087ff28309115f13a4cf227c33822dc3a9fa70a1`）

---

## 口径总览（严格区分四态边界）

| 机制 / 资产集合 | 已注册机制（数据层） | 已接入运行机制（战斗引擎 / 系统接线） | 已实际激活机制（当前构筑可触发） | 已通过真实战斗验证机制 |
| --- | --- | --- | --- | --- |
| 五类外围有限复生 + `R0–R4` 克制 | 5/5 类 + `R0–R4` | `volume12C03CombatMech.ts`、`combatSystem.ts`、`offlineSystem.ts` | **5/5 类全部激活**（`R0–R4` 仅取最高已解锁档） | **B01–B08** 全真运行测试通过 |
| 始祖残力道影（`v12_boss_ancestor_remnant_shadow`） | 第 4 类复生、Lv337、`3600s` | `checkBossAvailability`、`getV12C03MainQuestProgressSnapshot`、`handleMonsterDefeated` | **正式解除挑战隔离**，`ch4_04` 仅由最终击杀完成 | **B01 / B03–B07 / B38–B41** 真战斗与离线对称通过 |
| 十凶差异化机制（10 位） + 专属准备 + `P08` | 10/10 R1 机制 + 10 专属准备 + `P08` | `initV12C03MechState`、`tickV12C03CombatMechanics`、`getV12C03BossRuntimeModifiers`、`recordV12C03EffectiveBossAttack`、`applyV12C03NonPhaseDamage`、`bossPhaseEngine.ts`（天凤涅槃） | **10/10 全部激活**（含 `P08` 条件 `×0.80`） | **B09–B25、B33–B37、B-9** 逐一真战斗通过 |
| 安澜双战（仙帝 / 祭道） + `P09` | 仙帝 P2 / 祭道再生盾+裂界矛印记 + `P09` | 同上 + `bossPhaseEngine.ts` + `combatSystem.ts`（`effectiveHp` 与多段阶段） | **2/2 全部激活**（禁止接入通用有限复生） | **B08、B26–B32、B-9** 实测通过 |
| 战斗 HUD 与机制日志 | `formalMechanismTag` & `hudDisplayText` | `getV12C03CombatHudSnapshot` → `CombatView.tsx` (`data-testid="combat-v12-c03-hud"`) | **实时只读 HUD + 事件触发式日志已激活** | **B45** UI/快照状态一致性通过 |
| 延迟至 `IMPL-C` 资产（`14-10/15-12/16-12`、L2×14、14 遗物、3 成就、2 称号、静心调息） | 全部已注册 | 保留 IMPL-A 分项暂存与守卫隔离 | **0 项提前激活**（`CURRENT_ACTIVE_STAGES` 不含 `'IMPL-C'`） | **B46、A22、A25、A27** 守卫通过 |

---

## 1. 固定 Git 基线、最终 HEAD 及 Tree

| 项 | 值 |
| --- | --- |
| 目标仓库 | `deppinthesky128/wdcs-guaji` |
| 父分支 | `test/xii-content-03-impl-a` |
| 固定父提交 | `087ff28309115f13a4cf227c33822dc3a9fa70a1` |
| 固定父 Tree | `f24ae38d5dd64206b5ce1a08345f7c699cee8857` |
| 正式配置冻结提交 | `29c2e2aa263fc177d973f9033dc7c59284a3a48b` |
| 保护基线 `main` | `c795116671eca35e4986c8c38813f89dac7d8079`（未修改、未合并、未创建 PR） |
| 实施分支 | `test/xii-content-03-impl-b` |
| 源码 / UI / 测试提交 SHA | `9e9166a58ceb0f8d5bb4208a80f59e417d955115` |
| 源码 / UI / 测试 Tree | `d63cc00d714235e24898fa0b6d4c0e3fdd8c6cae` |
| 交付报告提交 | 紧随源码提交追加 `docs/reports/Stage-XII-CONTENT-03-IMPL-B.md` 并推送至 `origin/test/xii-content-03-impl-b` |

---

## 2. 新增及修改文件

对比固定父提交 `087ff28309115f13a4cf227c33822dc3a9fa70a1`，源码/UI/测试共改动 **12 个文件**（`+2464 / -66`），另附本交付报告共 **13 个文件**：

- **新增文件（3 个，含本报告）**：
  1. `src/game/systems/volume12C03CombatMech.ts`（951 行）— CONTENT-03 专属战斗运行核心模块（有限复生、`R0–R4`、十凶 10 套差异化机制、安澜双战、战前准备快照与 `P08/P09`、HUD 只读快照）。
  2. `src/game/stage_xii_content_03_impl_b.test.ts`（1079 行）— 覆盖 `B01–B50` 全项真实战斗验证与 `IMPL-B-9` 代表性数值模拟测试套件。
  3. `docs/reports/Stage-XII-CONTENT-03-IMPL-B.md` — 本阶段正式交付报告。
- **修改文件（10 个）**：
  1. `src/game/types.ts`（+64）— 在 `CombatRuntimeState` 扩展 `CombatC03RevivalState` 与 `CombatC03MechState` 临时战斗态类型定义（不进入永久权能，不改 Schema 9）。
  2. `src/game/systems/volume12Content03System.ts`（+7 / -4）— 将 `'IMPL-B'` 纳入 `CURRENT_ACTIVE_STAGES`（仍严格排除 `'IMPL-C'`）；打通 `getV12C03MainQuestProgressSnapshot` 中 `ch4_04` 始祖残力道影实时最终击杀追踪（旧档已 `'claimed'` 主线不回锁）。
  3. `src/game/data/volume12WorldData.ts`（+13 / -13）— 将始祖残力道影描述移除等待 IMPL-B 文案；将十凶 `#01–#10` 与 `v12_boss_anlan_xiandi` / `v12_boss_anlan_jidao` 的 `v12MechanismTag` 精确同步为 R1 `formalMechanismTag`（原基础属性、HP/ATK/DEF/掉落与 `phases` 一律不动）。
  4. `src/game/systems/bossPhaseEngine.ts`（+24 / -3）— 天凤 20% 阶段护盾耗尽瞬间触发单次 20%（备战 15%）涅槃回血（不超过最大 HP）；将 `isV12C03CombatMechMonster` Boss 离线模拟统一路由至 `simulatePeriodicEncounter`，确保线上/离线机制完全对等。
  5. `src/game/systems/combatSystem.ts`（+235 / -29）— 开放 `isV12C03StageActivatedInBuild` Boss 挑战入口；接入重凝期间双方攻击暂停（侵蚀继续）、有效 Boss 攻击判定（主动命中且玩家实际 HP 扣血 > 0，多段计 1 次，闪避/零伤/反伤/环境不计，特殊攻击替换且 0 额外叠层）、玩家 5 条伤害路径（直伤、三影反杀、闪避反击、不灭金身反震、金刚反震）统一接入 C03 压制/减伤/护盾/锁血/回溯/有限复生；战败/撤退/换图/重开均调用 `clearV12C03CombatRuntime`；修复 `simulatePeriodicEncounter` 对象引用保留使 `totals` 与 `c03Mech/c03Revival` 均在击杀帧准确收口。
  6. `src/game/systems/offlineSystem.ts`（+43 / -4）— 非十祖类 C03 Boss 离线转入 `simulateOfflineMultiPhaseBossEncounter`；三类普通/精英有限复生怪（`v12_mob_grey_fog_trooper`、`v12_elite_reviving_xianwang`、`v12_mob_corrupted_fiend_beast`）在 `runDiscreteEncounter` 接入真实复生恢复 + `recondenseSec` 重凝耗时累加（遵守最高 `R0–R4` 档，不绕过复生）。
  7. `src/components/CombatView.tsx`（+39）— 在战斗面板内挂载只读 `combat-v12-c03-hud` 区块展示实时机制状态与战前准备摘要，无逻辑写入。
  8. `src/components/ExplorationView.tsx`（+2 / -2）— 更新外围已开放战前准备标签文本提示（与 `IMPL-B` 状态一致）。
  9. `src/game/stage_xii_content_03_impl_0.test.ts`（+6 / -3）— `T06` 对齐当前构筑已激活 `'IMPL-B'` 而仍未激活 `'IMPL-C'` 的边界断言。
  10. `src/game/stage_xii_content_03_impl_a.test.ts`（+6 / -3）— `A09` / `A23` 对齐始祖残力道影解除挑战隔离后、`ch4_04` 未领奖旧档跟踪与已领奖旧档永不回锁断言。

---

## 3. 战斗机制运行基础及实际接入位置

核心运行能力全部封装于 [`volume12C03CombatMech.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12C03CombatMech.ts)，由 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)、[`bossPhaseEngine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts) 与 [`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) 接入，且严格通过 `isV12C03CombatMechMonster(monsterId)` 与第十二卷外围 5 类复生 / 十凶 / 双安澜绑定，完全不影响卷外怪物、古地府、十大始祖与 `XII-24` 终局战斗：

| 运行能力 | 导出接口 / 接入位置 | 核心规则实现 |
| --- | --- | --- |
| 战斗开始初始化 & 准备快照 | `initV12C03RevivalState`、`initV12C03MechState`（于 `startCombatActivity`、`respawn`、`simulatePeriodicEncounter`） | 战斗开局一次性读取并快照 `VOLUME12_C03_PREP_FLAGS`、`m16FourFiends` (`P08`)、`anlan` (`P09`)、`revivalR1..R4`，战斗过程中篡改旗标绝不重算/重复叠乘（B36 验证） |
| 有效 Boss 攻击与特殊攻击替换 | `recordV12C03EffectiveBossAttack`、`consumeV12C03SpecialAttackOnSwing`（于 `combatFrame` Boss 出手流程） | 仅 Boss 主动攻击实际造成玩家正数 HP 伤害计 1 次；多段不重复；闪避/零伤/反伤/环境侵蚀不计入；满层下一次攻击直接替换为 1.35×/1.5× 特殊攻击并清零层数，不额外插攻、不自增层 |
| 战斗内周期计时与阈值状态推进 | `tickV12C03CombatMechanics`（于 `combatFrame` 首帧，在攻击之前推进） | 精确处理重凝倒计时、九幽杀域 6s、打神石 8s/12s 周期防御压制、鲲鹏 8s 阴阳互斥、真龙 `t=0` 12s/6s 龙威、麒麟 10s 回血→40% 停回血转 10s/6s 压制、雷帝 55% 4s 爆发/4s 蓄雷交替、祭道安澜 8s 再生盾检查 |
| 临时属性修正聚合 | `getV12C03BossRuntimeModifiers`（于 `combatFrame` 与 `applyV12C03NonPhaseDamage`） | 返回 `atkMult`、`speedMult`、`bossDmgReductionBonus`、`playerOutputSuppressRatio`、`playerDefSuppressRatio`、`xiandiAtkOverride`，不引入全局通用伤害乘区 |
| 玩家伤害 / 护盾 / 锁血 / 回溯 / 复生 | `applyV12C03NonPhaseDamage`（于 `combatSystem.ts` 5 条伤害路径）+ `applyDamageWithPhaseLocks`（`bossPhaseEngine.ts`） | 顺次结算玩家输出压制、C03 减伤（太阴/打神石护盾额外 15%）、C03 护盾（打神石/真龙/祭道再生盾）、锁血阈值（打神石 50%、真龙 60%/25%、麒麟 40%、雷帝 55%、九叶剑草 30%）、蛄顺序双阈值回溯（60%→25% 禁跳过）、五类有限复生拦截最终死亡 |
| 战斗清理与状态隔离 | `clearV12C03CombatRuntime`（于撤退、死亡、战败回城、换图、胜利结算后） | 将 `c03Revival` 与 `c03Mech` 清为 `undefined`，绝不泄露临时状态进持久档或下场战斗（B43 验证） |

---

## 4. 五类有限复生实施矩阵

严格依据 `VOLUME12_C03_REVIVAL_CLASSES` 与 `VOLUME12_C03_REVIVAL_SEMANTICS` 实施，所有复生类均共享“重凝停攻・侵蚀续行・不重置阶段/护盾/计数・仅终杀发奖与计数”：

| 类别 ID | 怪物 ID / 名称 | 地图 / 定位 | 基础复生次数 | 基础恢复比例 | 重凝耗时 | 排他与运行入口 |
| --- | --- | --- | --- | --- | --- | --- |
| `revival_class_01_fog_trooper` | `v12_mob_grey_fog_trooper`（灰雾诡卒） | `XII-10`（normal） | `1` 次 | `25%` 最大HP | `0.4s` | 在线 `combatFrame` + 离线 `runDiscreteEncounter` |
| `revival_class_02_reviving_xianwang` | `v12_elite_reviving_xianwang`（复生诡异仙王） | `XII-11`（elite） | `2` 次 | `40%` 最大HP | `1.5s` | 在线 `combatFrame` + 离线 `runDiscreteEncounter` |
| `revival_class_03_war_emperor` | `v12_boss_periphery_war_emperor`（万古祭战诡异仙帝） | `XII-12`（boss） | `2` 次 | `45%` 最大HP | `2.0s` | 在线 `combatFrame` + 离线 `simulateOfflineMultiPhaseBossEncounter` |
| `revival_class_04_ancestor_shadow` | `v12_boss_ancestor_remnant_shadow`（始祖残力道影） | `XII-13`（boss） | `1` 次 | `35%` 最大HP | `1.5s` | 在线 `combatFrame` + 离线 `simulateOfflineMultiPhaseBossEncounter`；排除十祖/终局权限 |
| `revival_class_05_fiend_beast` | `v12_mob_corrupted_fiend_beast`（诡异凶兽） | `XII-14`（normal） | `1` 次 | `30%` 最大HP | `0.5s` | 在线 `combatFrame` + 离线 `runDiscreteEncounter` |

- **排他清单（B08 验证）**：全部 10 位十凶（`v12_boss_fiend_*`）、仙帝/祭道安澜（`v12_boss_anlan_xiandi`、`v12_boss_anlan_jidao`）、XII-22 护法安澜（`v12_boss_anlan_altar_protector`）及十大始祖（如 `v12_boss_ancestor_01_gaoyang`）初始化时 `c03Revival === undefined`，绝对不接入通用有限复生。

---

## 5. `R0–R4` 实际克制验证

依据 `VOLUME12_C03_REVIVAL_PREP_TIERS` 实现“**仅取最高已解锁档，严禁逐档叠乘**”规则（验证用例 `B02`）：

| 克制层级 | 触发旗标（节点） | `healMult` | `revivesDelta` | 万古祭战诡异仙帝（基础 2 次 / 45%）实测有效值 | 始祖残力道影（基础 1 次 / 35%）实测有效值 |
| --- | --- | --- | --- | --- | --- |
| `R0` | 无旗标（未调查） | `×1.00` | `0` | `2` 次 / `45%` (`0.45`) | `1` 次 / `35%` (`0.35`) |
| `R1` | `flag_v12_c03_revival_prep_r1`（10-04） | `×0.85` | `0` | `2` 次 / `38.25%` (`0.3825`) | `1` 次 / `29.75%` (`0.2975`) |
| `R2` | `flag_v12_c03_revival_prep_r2`（11-04） | `×0.70` | `0` | `2` 次 / `31.5%` (`0.315`，非 `0.85×0.70`) | `1` 次 / `24.5%` (`0.245`) |
| `R3` | `flag_v12_c03_revival_prep_r3`（12-04） | `×0.70` | `-1` | `1` 次 / `31.5%` | `0` 次（`max(0, 1 - 1)`） |
| `R4` | `flag_v12_c03_revival_prep_r4`（13-05） | `×0.50` | `-1` | `1` 次 / `22.5%` (`0.45 × 0.5`) | `0` 次（直接击败） |

---

## 6. 始祖残力道影实际激活与击杀任务接线

1. **挑战开放验证**：`checkBossAvailability`（`combatSystem.ts`）通过 `isV12C03StageActivatedInBuild('IMPL-B') === true` 解除隔离，`v12_boss_ancestor_remnant_shadow`（`XII-13`，Lv337，HP `2.1e26`，ATK `7.4e24`，DEF `4.4e24`，攻速 `1.25`）正式可挑战。
2. **有效刷新隔离**：`effectiveRespawnSec === 3600`（`respawnSec: 2400`，受 C03 外围 Boss `3600s` 下限约束且不因 `v12BossCategory: null` 被绕过）。
3. **仅终杀触发任务推进**：首次被打至 `<= 0` 时进入第 4 类重凝（`1.5s` 暂停、恢复 `35%` HP），期间 `defeatedBosses`、`codex.monsters` 与 `ch4_04` 保持未完成；唯有耗尽复生后的**最终合法击杀**才会增加 `defeatedBosses` / `codex.monsters` 并经由 `getV12C03MainQuestProgressSnapshot` 推进 `q_v12_ch4_04_huang_projection`（`ch4_04`）击杀目标 `1/1`。
4. **权能与掉落严格隔离（B05 / B38–B41）**：`v12BossCategory === null`，绝不写入十大始祖永久击杀账本，不授予永久破源、研究进度或 `XII-17` 终局权限，不掉落 `L2` 样本或未注册专属材料；旧档已 `'claimed'` 主线绝不回锁。

---

## 7. 十凶逐一机制实施矩阵

全 10 位十凶保留生产 `2+4+4` 分布、原 ID、基础属性与掉落；`v12MechanismTag` 已同步 R1 正式文本；全部已在真实 `simulatePeriodicEncounter` / `combatFrame` 战斗下验证：

| # | 怪物 ID / 地图 | 正式核心机制（`formalMechanismTag`） | 运行态实现详情 | 专属准备旗标效果 | 验证用例 |
| --- | --- | --- | --- | --- | --- |
| 1 | `v12_boss_fiend_nine_nether` (`XII-14`) | 血煞狂躁：有效攻击叠层（`+3%×10`），满 10 层触发 `6s` 杀域压制输出 `25%` | 杀域期间停止叠层，结束后清空层数，下一次有效攻击重新计 1 | `fiend01NineNether`：杀域输出压制 `25% → 17.5%` | **B09 / B19 / B20 / B33** |
| 2 | `v12_boss_fiend_god_stone` (`XII-14`) | 万法镇封：`8s/12s` 防御压制 `20%`（`5s`）；`50%` 锁血 `25%` 护盾及额外减伤 `15%` | 首次 `8s` 触发，持续 `5s`；破盾后压制周期切至 `12s`；无额外闪避/打断 | `fiend02GodStone`：阶段护盾 `25% → 18.75%`、防御压制 `20% → 15%` | **B10 / B33** |
| 3 | `v12_boss_fiend_horned_ant` (`XII-15`) | 极力崩星：有效攻击叠层（`+6%×5`），满层下一击 `1.35×` 重击；`30%` 血以下 `1.5×` 叠层 | 小数保留高精度（1.5），满 5 层替换下次攻击为重击并清零；无额外锁血 | `fiend03HornedAnt`：每层加攻 `+6% → +4.5%`、重击倍率 `1.35× → 1.2625×` | **B11 / B21 / B22 / B33** |
| 4 | `v12_boss_fiend_kunpeng` (`XII-15`) | 阴阳暗暴：`8s` 太阴（减伤 `30%`）/ `8s` 太阳（攻击 `+30%`、攻速 `+15%`）互斥轮转 | 开战入太阴，按累积时间每 `8s` 互斥切换，不受攻击/受击重置 | `fiend04Kunpeng`：太阴减伤 `30% → 22.5%`、太阳加攻 `30% → 22.5%`、攻速 `15% → 11.25%` | **B12 / B33 / B-9** |
| 5 | `v12_boss_fiend_true_dragon` (`XII-15`) | 腐朽龙威：`12s/6s` 龙威压制输出 `25%`；`60%` 护盾 `20%`；`25%` 狂暴（攻击 `×1.25`、攻速 `×1.15`） | 龙威从 `t=0` 开始；`60%` 护盾单次不重复；`25%` 狂暴无额外回血或护盾 | `fiend05TrueDragon`：龙威输出压制 `25% → 18.75%` | **B13 / B33** |
| 6 | `v12_boss_fiend_heavenly_phoenix` (`XII-15`) | 不祥涅槃：`35%` 锁血 `20%` 护盾（攻击/攻速 `×1.2`）；破盾瞬间单次恢复 `20%` 最大HP | 复用原 `phases` 35% 锁血 + 20% 护盾，破盾瞬间 `bossPhaseEngine` 触发单次涅槃恢复，不超上限、不入复生 | `fiend06Phoenix`：破盾涅槃回血 `20% → 15%` | **B14 / B25 / B33** |
| 7 | `v12_boss_fiend_qilin` (`XII-16`) | 祥瑞反转：每 `10s` 回血 `2.5%`；`40%` 锁血停回血并立即转入 `10s/6s` 压制输出 `20%` | 首次满 `10s` 回血；跨入 `40%` 立即停回血并开 `6s` 压制，每 `10s` 循环 | `fiend07Qilin`：`2.5% → 1.5%` 回血（单准备）；压制 `20% → 15%` | **B15 / B33 / B34** |
| 8 | `v12_boss_fiend_thunder_emperor` (`XII-16`) | 寂灭黑雷：一阶段无雷劫；`55%` 锁血即刻爆发 `4s` 并进入 `4s` 蓄/`4s` 爆循环（攻 `+40%`、降防 `15%`） | 一阶段零爆发；爆发 `atkMult=1.4` 降防 `15%`（不改攻速、不叠蓄雷），降防不受准备倍率影响 | `fiend08ThunderEmperor`：爆发增攻 `+40% → +28%` | **B16 / B33 / B34** |
| 9 | `v12_boss_fiend_gu` (`XII-16`) | 错乱光阴：`60%` 与 `25%` 阈值各触发一次生命回溯（每次上限 `15%` 最大HP，禁致死跳过） | 按 60% → 25% 严格顺序锁血回溯，禁止单次高伤跳过，不清除玩家减益与计数器 | `fiend09Gu`：回溯恢复 `15% → 9%` | **B17 / B24 / B25 / B33 / B34** |
| 10 | `v12_boss_fiend_nine_leaf_grass` (`XII-16`) | 斩道邪剑：`9` 层剑意下一击 `1.5×` 斩道附 `20%` 压制 `4s`；`30%` 锁血攻击 `×1.15`、叠层 `×1.5` | `30%` 后每击 `+1.5` 保留小数不取整；第 7 击（满 9 层）替换斩道，清零层数并施放 `4s` 压制 | `fiend10NineLeafGrass`：斩道 `1.5× → 1.375×`、剑意压制 `20% → 15%` | **B18 / B21 / B22 / B33 / B34 / B-9** |

---

## 8. 安澜双战机制实施矩阵

- **共性基线**：保留生产 ID `v12_boss_anlan_xiandi` 与 `v12_boss_anlan_jidao`、原有基础属性、原阶段阈值与掉落、有效刷新 `3600s`、严禁接入通用有限复生（B08）。

| Boss ID / 名称 | 阶段与常规机制 | 新增/差异化 R1 机制与 `P09` 联动 | 验证用例 |
| --- | --- | --- | --- |
| `v12_boss_anlan_xiandi`（仙帝·安澜） | P1 不朽盾守（`35%` 减伤）→ `50%` 锁血赤锋矛（P2 攻击 `×1.25`） | 无 `P09` 时保持原 P2 `×1.25`；持有 `P09` (`flag_v12_c03_prep_anlan`) 后 **仅 P2 攻击倍率调整为 `1.20`**，P1 与其余参数不动 | **B26 / B32** |
| `v12_boss_anlan_jidao`（祭道·安澜） | 双阶段战斗（P1 `15%` 阶段护盾等原阈值完全保留） | **① 原初再生盾**：开战 `8s` 首次检查，之后每 `8s` 检查（P1/P2 均适用）；若既有阶段护盾或再生盾 `> 0` 则跳过且**不消耗成功次数**、不刷新/叠加；单场最多成功生成 `2` 次（无 P09 为 `8%` 最大HP；有 P09 降至 `6.4%`）。<br>**② 裂界矛印记**：Boss 有效攻击每次 +1 层（上限 5 层），每层 `+6%`（有 P09 为 `+4.5%`；满层 `+30%` / `+22.5%`），与当前阶段攻击倍率**乘算**，跨阶段保留、战毕清零 | **B27–B32 / B-9** |

---

## 9. 专属准备及 `P08` / `P09` 实际生效情况

- **P08（`flag_v12_c03_prep_m16_four_fiends`）条件乘法验证（B34 / B35）**：
  - 严禁自动授予 `fiend07..10` 专属旗标：仅拥有 `P08` 而无对应单个十凶准备旗标时，XII-16 四凶机制数值**完全维持未准备基线**（如雷帝爆发仍为 `×1.40`、九叶剑草斩道仍为 `×1.50`）。
  - 仅在已取得对应专属准备后对增量参数进一步 `×0.80`：
    - 麒麟：回血保留/减幅联动，压制 `20% → 15% → 12%`；
    - 雷帝：爆发增攻 `+40% → +28% → +22.4%`（即 `×1.224`），降防 `15%` 维持不变；
    - 蛄：单次寿命回溯 `15% → 9% → 7.2%`；
    - 九叶剑草：斩道增量 `(+0.50 → +0.375 → +0.30)` 即 `×1.30`，压制 `20% → 15% → 12%`。
- **P09（`flag_v12_c03_prep_anlan`）精确作用域（B32）**：仅调整上述安澜双战 3 个指定参数（仙帝 P2 `1.25 → 1.20`；祭道再生盾 `8% → 6.4%`；印记每层 `6% → 4.5%`），机关完成态与准备削弱分别表达，绝不成为主线硬锁（B37）。
- **开战快照隔离（B36）**：战中向 `state.plotFlags` 注入准备旗标或 `P08`/`P09` 对当前战斗 `prepSnapshot` 零影响，避免重复叠乘。

---

## 10. 战斗 HUD 及日志接线

1. **R1 正式标签与只读 HUD（B45）**：
   - `CombatView.tsx` 引入 [`getV12C03CombatHudSnapshot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12C03CombatMech.ts#L770) 并渲染 `data-testid="combat-v12-c03-hud"`，实时展示：
     - 有限复生剩余次数、重凝倒计时；
     - 有效攻击叠层（九幽 `x/10`、天角蚁 `x/5`、`9` 层剑意含 `.5` 浮点展示、祭道裂界矛 `x/5`）与下击特殊攻击就绪提醒；
     - 鲲鹏当前太阴/太阳形态与切换剩余时间；
     - 护盾剩余值（打神石/真龙/祭道再生盾）与生成次数 `x/2`；
     - 输出/防御压制状态与倒计时、雷帝一阶段/蓄雷/爆发周期、麒麟阶段切换、蛄光阴回溯剩余次数 `x/2`；
     - 当前已生效战前准备标记摘要（含 `R1–R4`、`P08`、`P09`）。
   - HUD 完全只读消费 `state.combat` 快照，不承担机制计算或状态修改。
2. **事件触发式战斗日志**：仅在复生触发、重凝完成、锁血换阶、特殊攻击替换、阴阳切换、涅槃恢复、光阴回溯、再生盾凝结等真实事件瞬间 `appendLog`，零每帧刷屏。

---

## 11. 外围主线推进与 `XII-17` 入口兼容

1. **始祖残力道影与 `ch4_04` 闭环**：击杀 `v12_boss_ancestor_remnant_shadow` 后 `q_v12_ch4_04_huang_projection` 的道影目标正常完成；旧档已完成领奖的主线绝不回锁，未完成旧档按有效状态继续推进（B40 / B41）。
2. **`XII-17` 真实入口条件 100% 保持（B42 / B47）**：仍严格要求全十凶合法击败、祭道·安澜合法击败、`q_ch5_03` 完成及 `P4` 权限，未受可选准备（`P08`/`P09`/专属旗标）、支线/古地府或延迟至 `IMPL-C` 的 L2 产出影响。

---

## 12. 代表性战斗模拟实际结果

以下数据直接来自 `src/game/stage_xii_content_03_impl_b.test.ts`（`B-9` 测试输出 `[IMPL-B9-METRICS]`）真实 `simulatePeriodicEncounter` 执行结果（非推算/非虚构）：

| 对战场景 | 测试配置 | 胜负 | 耗时 (s) | 关键观测数据 |
| --- | --- | --- | --- | --- |
| 鲲鹏 · 无准备（确定性对比组） | `critRate=0, dodgeRate=0, atk=2.2e25, spd=2.2` | 胜 | `13.7` | 经历太阴 30% 减伤与太阳形态切换，正常击败 |
| 鲲鹏 · 有专属准备（确定性对比组） | 同上 + `fiend04Kunpeng` | 胜 | `13.2` | 太阴减伤降至 `22.5%`，耗时较无准备缩短 `0.5s` |
| 鲲鹏 · 低攻速 | `repStats (spd=0.7)` | 胜 | `55.8` | 长轴多轮阴阳轮转，正常收尾无卡死 |
| 鲲鹏 · 高攻速 | `repStats (spd=3.5)` | 胜 | `10.5` | 明显快于低攻速与中攻速基线 |
| 鲲鹏 · 低输出拉锯 | `repStats (atk=9e24, maxHp=1e28)` | 胜 | `36.0` | 多周期持续输出压力下稳定可终结 |
| 九叶剑草 · 无准备 | `repStats (atk=3.8e25)` | 胜 | `16.4` | 触发 `30%` 锁血与 `1.5×` 剑意积累 |
| 九叶剑草 · `P08` + 专属准备 | 同上 + `fiend10` + `m16FourFiends` | 胜 | `16.0` | 斩道与剑意压制叠加 `0.80` 削弱生效 |
| 祭道·安澜 · 无准备 | `repStats (maxHp=8e27, atk=7.5e25, def=2e25)` | 胜 | `29.6` | 成功触发 `2/2` 次再生盾 (`anlanRegenShieldSuccessCount=2`) 与 `5/5` 层裂界矛印记 |
| 祭道·安澜 · 有 `P09` | 同上 + `flag_v12_c03_prep_anlan` | 胜 | `28.7` | `6.4%` 再生盾 + `4.5%×5` 印记削弱后通关快 `0.9s` |
| 玩家阵亡与重试 | `anJ vs atk=1e24, maxHp=1e24` | 负(撤退) | `<30` | `won=false, retreatedByHp=true`，重开自动清理计数（B43） |
| 线上 vs 离线对称性 | 始祖残力道影（`online` vs `offline`） | 均胜 | 复生 `1` 次 | 在线与 `simulateOfflineMultiPhaseBossEncounter` 均执行 `1` 次复生+`1.5s` 重凝（B44） |

---

## 13. 始祖残力道影重复战斗经济测算（工程锚点实测）

依据 `IMPL-B-9` 与 `IMPL-0` 工程锚点（`ancestor_remnant_shadow` vs 同外围相邻高阶复生 Boss `periphery_war_emperor`，按 `effectiveRespawnSec = 3600` 下 **每 3600 秒最多完成 1 次合法击杀** 测算；单次战斗耗时取代表性面板 `atk=1.4e25` 实测值）：

| 对比维度 | `v12_boss_ancestor_remnant_shadow`（始祖残力道影，XII-13） | `v12_boss_periphery_war_emperor`（万古祭战诡异仙帝，XII-12） | 说明 |
| --- | --- | --- | --- |
| 实测单次战斗耗时 | `13.4s`（含 1 次复生+1.5s 重凝） | `14.1s`（含 2 次复生+4s 重凝） | 均无卡死，战斗耗时可忽略对比 3600s 刷新 |
| `getEffectiveRespawnSec` | **`3600s`**（实测生效，且仅终杀写入冷却） | **`3600s`** | 未因 `v12BossCategory=null` 退回 2400s 或无冷却 |
| 每小时理论最大铜钱收益 | **`48,000,000` (48M)**（区间 38M–58M 均值） | **`41,000,000` (41M)**（区间 32M–50M 均值） | 不计入 `236,000,000` 一次性预算 |
| 每小时经验 (`xpReward`) | **`4.50e20`** | **`3.50e20`** | 随地图层级 XII-12 → XII-13 自然递增 (`+28.6%`) |
| 每小时修为 (`cultivationReward`) | **`9.00e21`** | **`7.00e21`** | 随地图层级递增 (`+28.6%`) |
| 每小时普通材料 / 丹药 | `mat_v12_grey_fog_wood` 5–9（均值 7）<br>`mat_v12_primordial_l1_fragment` 2–4（均值 3）<br>`pill_v12_clear_origin_elixir` 75%×1 | `mat_v12_grey_fog_wood` 4–8（均值 6）<br>`eq_v12_t1_grey_mist_armor` 25%×1 | **零 L2 样本、零未注册专属材料** |

> 经济评估记录（非阻断）：`3600s` 有效刷新已在权威战斗冷却路径真实生效；`48M/h` 铜钱与 L1 碎片产出处于 `XII-13` 合理梯度（比 `XII-12` 战帝高约 `17.1%` 铜钱与 `28.6%` 经验修为），且受 `1次/小时` 硬上限限制，**不存在单一无限挂机暴利路线**。按任务书约定，未对冻结数值作任何改动。

---

## 14. `B01–B50` 测试覆盖矩阵

| 编号范围 | 验证核心内容 | 实际测试位置（`stage_xii_content_03_impl_b.test.ts`） | 实际结果 |
| --- | --- | --- | --- |
| `B01–B02` | 五类复生配置运行一致、`R0–R4` 仅取最高档不叠乘（R2=0.70, R4=0.50 & -1） | `B01 & B02 · All 5 finite revival classes execute real revives & R0-R4 selects highest unlocked tier without stacking`（L145） | **PASS** |
| `B03–B08` | 重凝停攻/侵蚀续行/不重置计数/仅终杀结算与写入图鉴/排他十凶安澜护法始祖 | `B03, B04, B05, B06, B07 & B08 · Recondense pauses attacks, keeps ambient corruption running, grants rewards ONLY on final kill, and excludes Fiends/Anlan/Ancestors`（L209） | **PASS** |
| `B09, B19–B20` | 九幽獓有效叠层+杀域 6s + 闪避/0伤排除 | `B09 & B19-B20 · Nine Nether effective attack stack (+3%x10) -> 6s kill domain (25% suppress, pause, clear) and miss/0-dmg exclusion`（L282） | **PASS** |
| `B10` | 打神石 8s/12s 防御压制、50% 锁血、25% 护盾+15% 减伤 | `B10 · God Stone 8s/12s DEF suppression (20% for 5s), 50% HP lock + 25% shield + 15% extra DR`（L328） | **PASS** |
| `B11, B21–B22` | 天角蚁小数精度（30% 下 1.5 不向上取整）与重击替换 | `B11, B21 & B22 · Horned Ant decimal precision (1.5 below 30% without rounding up), +6%x5 -> 1.35x Heavy Strike replacement`（L364） | **PASS** |
| `B12` | 鲲鹏太阴/太阳 8s 互斥轮换（不重置计时） | `B12 · Kunpeng mutual-exclusive 8s Taiyin (30% DR) / Taiyang (+30% ATK, +15% Spd) without timer reset`（L404） | **PASS** |
| `B13` | 真龙 `t=0` 龙威、60% 盾、25% 狂暴 | `B13 · True Dragon t=0 Dragon Might (12s/6s 25%), 60% 20% shield, 25% berserk (1.25x/1.15x)`（L431） | **PASS** |
| `B14, B25` | 天凤 35% 锁血 + 20% 盾 + 破盾瞬间单次 20% 涅槃 | `B14 & B25 · Heavenly Phoenix preserves 35% lock + 20% shield + P2 1.2x stats and triggers one-time 20% Nirvana heal on shield break`（L478） | **PASS** |
| `B15` | 麒麟 10s 首回、40% 锁血停回转 10s/6s 压制 | `B15 · Qilin first heal at 10s (2.5%), stops healing at 40% lock & enters immediate 10s/6s 20% suppression`（L517） | **PASS** |
| `B16` | 雷帝 P1 零雷劫、55% 爆发 4s + 4s 蓄雷交替 | `B16 · Thunder Emperor has zero thunder in P1 (>55%), enters immediate 4s burst on 55% lock (+40% ATK, -15% fixed DEF), alternating 4s charge / 4s burst`（L556） | **PASS** |
| `B17, B24, B25` | 蛄 60%→25% 顺序回溯（禁止 10× 过杀跳过，不重置耗时） | `B17, B24 & B25 · Gu enforces sequential 60% then 25% HP rewind (+15% maxHP cap), never skipped by lethal overkill, never clears elapsed/counters`（L594） | **PASS** |
| `B18, B21, B22` | 九叶剑草 9 层剑意（30% 下 `1.5` 浮点）→ 1.5× 斩道与 4s 压制 | `B18 & B21 & B22 · Nine Leaf Grass 9-layer Sword Intent (1.5x below 30%, no early ceil) -> 1.5x Severing Strike + 4s 20% suppress`（L624） | **PASS** |
| `B26–B32` | 仙帝/祭道安澜机制、再生盾已有跳过/最多2次、裂界矛跨阶与 P09 | `B26-B32 · Anlan dual battles (Xiandi P2 1.25->1.20; Jidao Regen Shield 8%/8s max 2 skip-if-shielded + Rift Spear Marks +6%x5 & P09)`（L661） | **PASS** |
| `B33–B37` | 10 十凶逐一准备、`P08` 条件 `×0.80` 不授旗、战中快照隔离、无主线硬锁 | `B33-B37 · All 10 Ten Fiends individual prep, P08 conditional x0.80 (no auto-grant), mid-combat snapshot immutability, no hard-locks`（L732） | **PASS** |
| `B38–B45` | 始祖残力道影解锁、3600s 冷却、`ch4_04`、旧档兼容、撤退/战败清理、离线对称、HUD | `B38-B45 · Ancestor shadow unlock, 3600s cooldown, ch4_04 wiring, XII-17 gate, offline parity, and live HUD`（L876） | **PASS** |
| `B46–B50` | IMPL-C 严格隔离、XII-17/XII-22/24/V11/Schema 9/REALMS=30/P0-P10 守恒、`B-9` 模拟 | `B46-B50 · IMPL-C remains dormant, XII-17 gate & XII-22/24/V11/Schema 9/REALMS=30/P0-P10 preserved, and B-9 simulation & economy metrics`（L958） | **PASS** |

---

## 15. 专项及全量回归实际结果

全部套件均严格**串行独立运行**（无并发 CPU 争抢）：

| 测试项目 | 执行命令 | 实测结果 | 对照说明 |
| --- | --- | --- | --- |
| `IMPL-B` 专项套件 | `node --import tsx --test src/game/stage_xii_content_03_impl_b.test.ts` | **16 tests：16 通过，0 失败** | 覆盖 `B01–B50` + `B-9` 实测（`4.70s`） |
| `C03` 联合复测（`IMPL-0 + A + B`） | `node --import tsx --test src/game/stage_xii_content_03_impl_0.test.ts src/game/stage_xii_content_03_impl_a.test.ts src/game/stage_xii_content_03_impl_b.test.ts` | **53 tests：53 通过，0 失败** | `T01–T20`、`A01–A34`、`B01–B50` 全部通过（`5.25s`） |
| 第十二卷全量回归 | `node --import tsx --test src/game/stage_xii*.test.ts`（共 43 个测试文件 / 92 组顶层用例） | **434 tests：434 通过，0 失败** | `CONTENT-01/02/03`、`batch3/4`、境界深化与 `stage_xii_content_02_matrix` 零回归（`153.99s`） |
| 第十一卷回归 | `node --import tsx --test src/game/stage_xi17*.test.ts`（16 个文件） | **111 tests：110 通过，1 失败** | 唯一失败为既知历史观察项 `V11 Explore Stat Reward Scope`，零新增失败（`16.73s`） |
| 全量 `npm test` | `npm test`（独立单跑） | **405 tests：378 通过，27 失败** | 与 `IMPL-0` / `IMPL-A` 基线逐项编号完全吻合：`#243, #262, #264, #265, #266, #271, #275, #276, #277, #278, #279, #293, #294, #296, #297, #306, #311, #339, #353, #358, #359, #365, #366, #369, #374, #378, #388`，零新增失败、零波动 |
| TypeScript 检查 | `npm run lint` (`tsc --noEmit`) | **退出码 0（0 错误）** | 全项目源码及测试类型完整通过 |
| 补丁卫生检查 | `git diff --check` | **退出码 0** | 无多余空白/换行缺陷 |

---

## 16. 双 Node 版本构建结果

| Node 版本 | 执行命令 | 构建结果 | 产物与耗时 |
| --- | --- | --- | --- |
| Node `v22.23.5`（默认） | `npm run build` (`vite build`) | **通过（exit 0）** | 1808 modules，`2.84s`，产包 `dist/assets/index-DgbKkKwI.js` (`5,443.26 kB`) |
| Node `v20.20.2`（NVM） | `PATH=/opt/nvm/versions/node/v20.20.2/bin:$PATH npm run build` | **通过（exit 0）** | 1808 modules，`2.75s`，产包 `dist/assets/index-DgbKkKwI.js` (`5,443.26 kB`) |

---

## 17. `IMPL-C` 剩余依赖及延迟权益清单

本阶段严格不提前实施 `IMPL-C`，以下资产仍处于注册/分项暂存但**未激活**状态：

1. **3 个持续 L2 产出重复探索节点**（`14-10`、`15-12`、`16-12`）：保持探索禁用锁，未发放任何 `mat_v12_primordial_l2_sample`。
2. **14 个混合奖励节点的待发 L2 份额**：继续在 `state.volume12.c03SettledSources[sourceId]` 记账 `pendingL2Qty=1, l2Settled=false`，待 `IMPL-C` 补发闭环。
3. **14 件收藏遗物、3 项收藏成就、2 个零属性称号**：已保留支线/事件合法完成记录与 `pendingRelicId`，待 `IMPL-C` 统一激活收藏结算与图鉴 UI。
4. **静心调息替换**：字段 `state.volume12.calmBreathReadyAtMs`（净蚀 15 / 600s 冷却）保留数据结构与既有净蚀兼容，实际替换留待 `IMPL-C`。

---

## 18. 已知工程锚点与实际阻断项

- **历史既有锚点（未在本阶段篡改）**：
  1. `V11 Explore Stat Reward Scope`（`stage_xi17_explore_stat_reward.test.ts`）。
  2. 全量 `npm test` 既有的 27 项 `stage18*` 历史失败集合（与本阶段父基线 1:1 完全相同）。
  3. 始祖残力道影可重复战斗经济锚点：已完成 `3600s` 实测测算（见第 13 节），未见无限复生、卡死或破坏梯度问题。
- **本阶段实际阻断项声明**：**零阻断项（Zero Blockers）**。
  - `CONTENT-02` 58 项资产（含 `48` synthetic profiles 矩阵与 `C4`/`C5`）、`REALMS.length === 30`、`Schema 9`、`P0–P10`、古地府独立副线、全卷 L2 需求 `199` 与 `236,000,000` 一次性预算均严密守恒。

---

## 19. 最终实施结论

- **结论**：`Stage XII-CONTENT-03-IMPL-B` 已全部完成 9 个工作包（`IMPL-B-1` ~ `IMPL-B-9`）的正式战斗机制编码、外围五类有限复生与 `R0–R4`、始祖残力道影开放与 `ch4_04` 接线、十凶 10 套差异化机制与 `P08`、仙帝/祭道安澜双战与 `P09`、实时只读 HUD 接线、`B01–B50` 真实战斗全验证与 434 项第十二卷全量回归，及双版本 Node 生产构建，严格隔离未激活的 `IMPL-C` 资产。
- **下一步**：交付物已推送至 `origin/test/xii-content-03-impl-b`，停止于 `IMPL-B` 交付节点，等待 GPT 策划验收与 `IMPL-C` 授权；未自行启动 `IMPL-C`，未创建 PR，未合并 `main`。
