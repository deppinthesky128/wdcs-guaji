# Stage XII-CONTENT-05-IMPL-B 交付报告

## 护法安澜与十大始祖：11 套专属战斗机制、战斗权益、HUD 与生产引擎矩阵验证

- 签发：GPT 总策划
- 执行：DeepSeek V4（WorkBuddy）
- 执行日期：2026-12-18
- 交付分支：`test/xii-content-05-impl-b`
- 最终状态：**IMPLEMENTATION COMPLETE / PASS WITH BALANCE BLOCKER**（代码、机制、权益、HUD、测试、回归、构建全部通过；冻结三围下的平衡阻断按任务书如实上报，等待 GPT 裁决，不启动 IMPL-C）

---

## 1. 任务范围与最终结论

**PASS WITH BALANCE BLOCKER。** 本阶段在授权范围内完成：

1. **11 位 Boss 三围接入冻结配置**（祭坛护法·安澜 + 十祖）：`src/game/data/volume12WorldData.ts` 中 11 位 Boss 的 HP/ATK/DEF/attackSpeed/hitRate/dodgeRate/critDmgReduction/ignoreDefRate/ignoreDodgeRate 与十祖阶段阈值已对齐 `frozen/monster-config.json` / 冻结机制配置；`allMatchFrozen = true`（见 `01-production-boss-reconciliation.json`）。
2. **铜钱替换**：11 位 Boss 与 `v12_mob_altar_zealot_emperor` 的 `copperReward` 全部置 `[0, 0]`，改由 C05 待领取权益账本发放（狂信诡帝 0.6 点 = 6 内部单位/次，按整数内部单位记账、不取整、不浮点累加）；经验、修为、护法 L2 3~5 掉落、夔荒冠甲 35% 掉落、首杀道痕保持不变。
3. **C05 专属战斗机制运行时**：新增 `src/game/systems/volume12C05CombatMech.ts`，实现护法三阶段与十祖逐位 11 套专属机制，运行于独立的 `state.combat.c05Mech`（与 `c03Mech`/`c04Mech` 容器隔离、ID 集合不相交）；展示层提供 `getV12C05CombatHudSnapshot`。
4. **战前准备 K02/K04/K05/K06/K07**：由 `resolveVerifiedV12C05PrepSnapshot` 从真实 `c05.puzzleProgress` 全阶段完成证据解析，伪造 `c05_prep_Kxx` flag 被拒绝；开战瞬间冻结于 `c05Mech.prepSnapshot`；准备仅削弱机制数值，不构成任何硬门槛；K08~K10 保留至 IMPL-D。
5. **战斗胜利待领取权益**：`settleV12C05CombatVictoryRewards` 接入在线击杀（`handleMonsterDefeated`）与离线结算（`offlineSystem`）；护法首杀/重复、十祖首杀/重复、狂信诡帝重复全部走真实击杀/事件身份；新增 5 个激活类别（`mob_repeat` / `boss_first` / `boss_repeat` / `ancestor_first` / `ancestor_repeat`）。
6. **HUD 与准备面板**：`CombatView.tsx` 新增 `combat-v12-c05-hud`（11 位 Boss 全部有非空条目），`Volume12View.tsx` 新增 `c05-combat-prep-panel`；SSR 验证通过，真实浏览器目视验证未执行（见 §22）。
7. **生产引擎战斗矩阵**：13 类合法面板（A/B/C/D/E0/F0/E/F/G/H/I/L0/L1）；99 场基础矩阵（11 Boss × 9 场景）；40 场补充矩阵（E/F/L0/L1 × 十祖）+ 30 行多种子 + 12 行恢复 + 3 行离线 + 1 行长战斗；全部使用真实 `simulatePeriodicEncounter`（10Hz 确定性步进）。
8. **真实恢复验证**：净蚀丹仅通过生产 `useV12PurificationPill` 手动入口结算（真实扣库存、基础回血 + 腰带 5% MaxHP、净蚀 -65）；功法 `tech_six_reincarnation` 28% MaxHP/次（CD 6.5s）在真实引擎中把 A 面板护法最低生命比例从 0.0282~0.0943 提升到 0.1222~0.1743；生产 `tryAutoHeal` 排除 V12 净蚀丹药（自动战斗不消耗净蚀丹）。
9. **专项测试**：`src/game/stage_xii_content_05_impl_b.test.ts` 26 个 `it` 用例覆盖任务书编号 01~40 全部 40 项检查；26/26 PASS。
10. **回归**：Stage XII 全量 62 文件 **536/536 PASS**；IMPL-A2 24/24；XI-17 110/111（1 历史失败与父一致）；`npm test` 376/405（29 失败集合与父提交 `c8cfd19` 完全一致，无新增失败）；`npm run lint` 退出码 0；`npm run build` 成功（2.77s）。
11. **平衡结论（关键阻断，需 GPT 裁决）**：在**不修改冻结三围**的前提下，「推荐合法成长面板必须存在可复现胜利路径」不成立：10 位始祖中 **7 位对无冠甲 F0 面板无胜路**（祁烬、桓幽、娄殇、冥衍、胥厄、晁寂、夔荒），**5 位（娄殇、冥衍、胥厄、晁寂、夔荒）对 E/F 冠甲面板亦无胜路**；护法 B/C 面板出现零承伤。已生成 `boss-balance-recalibration-candidate.json`（`CANDIDATE_NOT_FROZEN`，未接入生产），等待 GPT 裁决。**本阶段未擅自修改冻结三围，未提前发放 13,000 点真结局/永久寂灭奖励，未启动 IMPL-C。**

---

## 2. 基线与工作树

| 项 | 值 |
| --- | --- |
| 固定父分支 | `test/xii-content-05-impl-a2` |
| 固定父提交 | `c8cfd19c10f6551d296831f636e7cc0baa3ee2f8` |
| 父 Tree | `da17a221…`（以最终核验输出为准） |
| 新分支 / worktree | `test/xii-content-05-impl-b` / `R:/wdcs/xii-content-05-impl-b` |
| main 保护基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（未改动，不合并、不 PR、不强推） |
| 运行环境 | Node v22.23.4 / npm 10.9.9 / TypeScript 7.0.2 / Vite 8.4.3 / tsx |

**提交顺序（5 次主提交 + 1 次交付文档数字勘误，共 6 次；最终核验以提交后输出为准）**：

1. `feat(v12): integrate frozen boss stats and copper replacement for content05`
2. `feat(v12): implement content05 boss combat mechanics runtime and victory entitlements`
3. `feat(v12): render content05 combat hud and preparation readiness panel`
4. `test(v12): cover content05 boss mechanics, preparation, rewards and combat matrix`
5. `docs(v12): add content05 impl-b assets and delivery report`
6. `docs(v12): correct balance blocker counts in impl-b delivery docs`（将 F0 无胜路 8→7 位、E/F 冠甲无胜路 6→5 位修正为与 04/05/09 明细一致；不改任何代码与数值）

本报告随第 5 次提交写入，第 6 次提交仅修正平衡阻断计数表述；交付核验以 `git rev-parse` 实测输出为准（local/remote HEAD、Tree 一致，ahead/behind 0/0，main 未改）。

---

## 3. 执行摘要

| 维度 | 结果 |
| --- | --- |
| 代码实现 | 10 个生产源码文件修改 + 1 个新系统文件 + 1 个专项测试文件 + 3 个生成工具脚本 |
| 资产 | `docs/design/volume12/content05/impl-b/` 下 12 份阶段资产 + 1 份机器可读验收报告 |
| 99 场基础矩阵 | WIN 33 / LOSS 66 |
| 40 场补充矩阵 | WIN 12 / LOSS 28 |
| 多种子 / 恢复 / 离线 / 长战斗 | 30 / 12 / 3 / 1 行，结果见 §19 |
| 权益验证 | 6 个真实击杀 run：护法首杀 1500 单位、重复 180；高阳首杀 7000、重复 280；狂信诡帝 6+6 单位 |
| 激活预算 | 一次性 137 行中激活 131 行 = 8,830 点（IMPL-A 1,680 + IMPL-B 7,150）；未激活 6 行 = 25,900 点（祭坛节点首杀 / 终局 / 真结局 13,000 点类） |
| 测试 | 专项 26/26；Stage XII 536/536；IMPL-A2 24/24；XI-17 110/111；npm test 376/405（与父一致） |
| Lint / Build | 0 / 0 |
| 平衡状态 | **BLOCKED_PENDING_GPT_DECISION**（候选重校准未接入） |

---

## 4. 冻结资产与生产基线核验（对应 01）

- `docs/design/volume12/content05/frozen/`（29 份）、`candidate/`（18 份）与 CONTENT-01~04 冻结 JSON 均未修改：`git diff` 为空；C04-FINAL 的冻结文件摘要校验 4/4 通过。
- 说明：由于 `core.autocrlf=true`，工作区检出的冻结 JSON 为 CRLF，而 C04-FINAL 用原始字节 SHA256 校验 LF 基线。已在**工作区**将 `docs/design/volume12/content04/frozen/*.json` 归一为 LF（git 归一化后与 HEAD 内容一致，`git diff` 为空，不产生提交内容）。该问题不是本阶段改动引起的，但为全量回归必须处理。
- 生产数据接入范围：仅 `volume12WorldData.ts` 的 11 位 Boss 三围/阈值/铜钱与 `pityAndSupplySystem.ts` 的 V12 曲线审计豁免（见 §24）。冻结配置、34,730 点预算、40 项自检结果、CONTENT-03/04 资产与公式零改动。
- 高原意识（`v12_boss_plateau_consciousness`）本体、四源祭柱、破源窗口常量、前十一卷与 C01~C04 铜钱/掉落均未触碰。

---

## 5. 13 类合法战斗面板（对应 03）

`03-legal-combat-panels.json` 通过真实 `equipInventoryItem`、`executeV12EquipmentStrengthening`、`generateEquipmentAffixes` 与 `computeDerivedStats` 重建，共 13 类：

| 组别 | 面板 | 用途 |
| --- | --- | --- |
| 护法（P7） | A / B / C | A 基础合法毕业（无冠甲、无 P8 项链）；B 强化毕业；C 满配合法（仍无冠甲） |
| 始祖（P8） | D / E0 / F0 | 无冠甲合法面板梯度（D 入门 / E0 进阶 / F0 高阶） |
| 始祖（P8，补充） | E / F | 含冠甲（35% 掉落）的强化面板 |
| 始祖（P8，上限/失败） | L0 / L1 | 合法但偏低配（用于失败路径与长战斗验证） |
| 高原意识交接（IMPL-D） | G / H / I | 仅生成，本阶段不用于战斗矩阵 |

A~I 与 IMPL-A2 的合法面板口径一致；新增 E0/F0/L0/L1。古地府归流路线不参与面板构造（避免用后置权限回填前置战斗）。各面板完整属性、装备、强化等级、词缀与功法均记录在 03 JSON。

---

## 6. 11 位 Boss 生产核验与三围接入（对应 01）

`01-production-boss-reconciliation.json`：`count = 11`、`allMatchFrozen = true`、`zealotCopperReplaced = true`。

| Boss | 生产 ID | 地图 / 权限 | HP | ATK | DEF | 阶段阈值 |
| --- | --- | --- | --- | --- | --- | --- |
| 祭道·安澜（护法） | `v12_boss_anlan_altar_protector` | XII-22 / P7 | 3.6e29 | 3.2e27 | 1.1e28 | 0.70 / 0.35 |
| 诡异始祖·高阳（01 席） | `v12_boss_ancestor_01_gaoyang` | XII-23 / P8 | 7.0e30 | 1.55e28 | 3.1e28 | 0.72 / 0.36 |
| 诡异始祖·沧渊（02 席） | `v12_boss_ancestor_02_cangyuan` | XII-23 / P8 | 7.6e30 | 1.68e28 | 3.4e28 | 0.70 / 0.35 |
| 诡异始祖·墨殊（03 席） | `v12_boss_ancestor_03_moshu` | XII-23 / P8 | 8.2e30 | 1.82e28 | 3.7e28 | 0.70 / 0.35 |
| 诡异始祖·祁烬（04 席） | `v12_boss_ancestor_04_qijin` | XII-23 / P8 | 9.8e30 | 2.15e28 | 4.4e28 | 0.70 / 0.34 |
| 诡异始祖·桓幽（05 席） | `v12_boss_ancestor_05_huanyou` | XII-23 / P8 | 1.05e31 | 1.95e28 | 4.7e28 | 0.68 / 0.34 |
| 诡异始祖·娄殇（06 席） | `v12_boss_ancestor_06_loushang` | XII-23 / P8 | 1.12e31 | 2.45e28 | 5.0e28 | 0.68 / 0.32 |
| 诡异始祖·冥衍（07 席） | `v12_boss_ancestor_07_mingyan` | XII-23 / P8 | 1.10e31 | 2.58e28 | 5.2e28 | 0.66 / 0.30 |
| 诡异始祖·胥厄（08 席） | `v12_boss_ancestor_08_xue` | XII-23 / P8 | 1.55e31 | 2.95e28 | 6.0e28 | 0.68 / 0.33 |
| 诡异始祖·晁寂（09 席） | `v12_boss_ancestor_09_chaoji` | XII-23 / P8 | 1.68e31 | 3.15e28 | 6.4e28 | 0.66 / 0.32 |
| 诡异始祖·夔荒（10 席） | `v12_boss_ancestor_10_kuihuang` | XII-23 / P8 | 1.85e31 | 3.45e28 | 7.0e28 | 0.68 / 0.34 |

（完整属性含命中/闪避/暴击/暴伤/穿甲/穿闪与「旧值 → 冻結值」对照见 01 JSON；旧值约为冻结值的 1/100~1/130。）

---

## 7. 铜钱替换与保留奖励

| 对象 | 旧铜钱区间 | 新铜钱 | 替代权益 |
| --- | --- | --- | --- |
| 护法安澜（首杀 / 重复） | 1.8e8~2.6e8 等 | `[0, 0]` | 首杀 150 点（1,500 单位）/ 重复 18 点（180 单位） |
| 十大始祖（各自首杀 / 重复） | 旧区间 | `[0, 0]` | 首杀各 700 点（7,000 单位）；重复依次 28/29/30/32/33/34/36/38/40/45 点（280~450 单位，对应 01~10 席） |
| 狂信诡帝（`v12_mob_altar_zealot_emperor`） | 旧区间 | `[0, 0]` | 每次 0.6 点 = 6 内部单位（`c05_ledger_zealot_emperor_repeat`） |

保留：经验、修为、护法 L2 3~5 掉落、夔荒冠甲 35% 掉落、护法首杀道痕 6、十祖首杀道痕各 1，以及原有全部非铜钱奖励。所有铜钱替换均写入 `pending_impl_e` 待领取权益，不直接注入属性/本源点（实际分配留待 IMPL-E）。

---

## 8. 11 套专属机制运行时映射（对应 02）

`02-c05-mechanism-runtime-mapping.json`：`count = 11`，全部 `runtimeStatus = RUNTIME_IMPLEMENTED`，`isolatedFromC03C04 = true`。统一实现于 `src/game/systems/volume12C05CombatMech.ts`，只读冻结参数 `V12_C05_MECH_PARAMS`，只写 `state.combat.c05Mech`，不修改 `c03Mech` / `c04Mech`，不新增独立计时器（沿用战斗 tick `dt`）。

各机制触发点：`tickV12C05CombatMechanics`（时间驱动：压制/强化攻击/回溯/侵蚀/虚实/反震/护盾计时）、`recordV12C05EffectiveBossAttack`（有效攻击驱动：叠层/回血/蓄势）、`applyV12C05PostDamageHooks`（冥衍阈值回溯）、`consumeV12C05SpecialAttackOnSwing`（特殊攻击替代普攻）、`getV12C05BossRuntimeModifiers`（ATK/输出压制/受伤倍率/恢复压制）、`applyV12C05BossDamage`（护法护盾与伤害吸收）。

事件顺序：`tick → 阶段计时/阶段锁 → c05 机制 tick → 玩家攻击 → 阶段阈值/伤害/tick 后钩子 → Boss 攻击（特殊攻击替换/记录有效攻击）`。

---

## 9. 护法安澜三阶段机制

| 阶段 | 名称 | 触发 | 效果 | K02 准备后 |
| --- | --- | --- | --- | --- |
| P1（100%~70%） | 不朽战意 | 每 2 次有效攻击 +1 层 | 每层 +3% ATK，上限 12 层（+36%） | 上限降至 8 层（+24%） |
| P2（70%~35%） | 祭道黑暗印 | 进入阶段 + 每 14s 一次（至多 3 次） | 14% MaxHP 护盾 5s + 附加 6.0×(1-抗蚀) 侵蚀 | 护盾 9% MaxHP，侵蚀 3.5×(1-抗蚀) |
| P3（35%~0%） | 万祖护法 | 单次阈值进入 | ATK +18%，12% MaxHP 终盾（仅 1 次） | ATK +10%，终盾 7% MaxHP |

护盾总次数占 `maxShieldTriggersTotal = 4`（3 次黑暗印 + 1 次终盾）；阶段切换不重置有限预算。护法护盾与 `bossPhaseState.shieldHp` 同步。测试 03 在生产引擎实跑三相（含黑暗印侵蚀、护盾吸收、K02 折减）。

---

## 10. 十祖逐位机制实现

| # | 始祖 | 机制 | 冻结参数要点（实测与代码一致） | 准备 |
| --- | --- | --- | --- | --- |
| 1 | 高阳 | 血源重构 | 每 3 次有效攻击 +1 点，满 5 点回 6% MaxHP，单场累计上限 24%，至多 4 次；阶段切换不重置 | K04：累计上限 14.4% |
| 2 | 沧渊 | 沉渊压制 | 每 15s 开启 5s 领域（至多 10 次）：玩家输出 -22%、恢复 -25%；结束自动解除 | K04：-13% / -15% |
| 3 | 墨殊 | 道则侵染 | 每 2 次有效攻击 +1 层（满 5 层触发）4s 衰减（-25% 输出、期间停止叠层），至多 12 次 | K04：阈值 7 层、-15% |
| 4 | 祁烬 | 劫火余烬 | 每 12s 蓄满，下次普攻替换为 1.65×/1.85×/2.10× 强化攻击（至多 15 次），不额外产生攻击事件 | K05：倍率各降 25% |
| 5 | 桓幽 | 生机封禁 | 每 15s 压制恢复 5s（-55%，不封死；至多 10 次）；P3 减伤 +18% | K05：-33%、+11% |
| 6 | 娄殇 | 葬世蓄势 | 有效攻击 +1 层（满 6 层）下次普攻替换为 2.0×（P3 2.3×）重击并清零（至多 15 次）；闪避/零伤/反伤不叠层 | K05：1.5×（P3 1.7×） |
| 7 | 冥衍 | 逆命回溯 | 降至 28% / 14% 阈值各 1 次回溯 +11% MaxHP（不重置阶段/护盾/预算；非世界复生） | K06：单次 6.6% |
| 8 | 胥厄 | 不祥共振 | 每 12s 触发基础侵蚀 8.0×(1-抗蚀)（至多 18 次），走统一侵蚀入口，抗蚀上限 0.85、在线 100/离线 60 | K06：4.8 |
| 9 | 晁寂 | 虚实交替 | 每 10s 切换：虚无态 +30% 减伤；实体态 +20% ATK、受击易伤 +20%；自动循环，无永久无敌 | K07：+18% / +28% |
| 10 | 夔荒 | 万祖归源 | P1 护盾 16% MaxHP；P2 ATK +16%；P3 每 12s 有限反震 4% 玩家 HP（至多 3 次）；4% 单击上限保留 | K07：折减 40% |

注：02 JSON 的「冻结参数摘要」中若干文案（如「P3 每 12s」「P1 护盾 16%」）与生产实现参数常量逐项一致；`V12_C05_MECH_PARAMS` 为唯一数值来源，测试 04~13 以生产引擎实测覆盖。

---

## 11. 有效攻击口径与事件顺序

- **有效攻击**：仅限 Boss 主动攻击对玩家造成正数生命伤害（多段攻击按一次计）；闪避、零伤害、反伤、环境伤害、玩家攻击均不计；强化攻击替代普攻时不计为额外攻击事件。
- 实现：`recordV12C05EffectiveBossAttack` 在 Boss 攻击结算后调用；`consumeV12C05SpecialAttackOnSwing` 标记 `wasSpecialAttack`，`record...` 对特殊攻击只计数不叠层。
- 测试 14~16 覆盖多段/闪避/零伤/反伤/环境隔离；测试 17 覆盖阶段切换不重置有限预算/回溯次数/护盾次数。
- 事件顺序见 §8；「墨殊每 2 次有效攻击叠 1 层」已按冻结配置修正（此前草稿为每 1 次），阈值改用 `thresholdK04/threshold`。

---

## 12. C03/C04/C05 隔离与运行时容器

- `CombatRuntimeState` 新增 `c05Mech?: CombatC05MechState`（`types.ts`）；ID 集合 `V12_C05_BOSS_MECH_IDS` 与 C03/C04 集合断言不相交。
- 所有既有清除入口（开始/重选目标、退出、失败、切图、读档、重生、活动结束）统一追加 `clearV12C05CombatRuntime`（`combatSystem.ts`、`offlineSystem.ts`）。
- 跨图拦截扩展至 C05 Boss（`startCombatActivity`）：护法与十祖只能在其归属地图挑战。
- C03/C04 既有机制测试全量回归通过（Stage XII 536/536），C03/C04 运行时不读取 `c05Mech`，反之亦然。

---

## 13. 战前准备 K02/K04/K05/K06/K07（对应 07）

- `resolveVerifiedV12C05PrepSnapshot` 仅认可真实 `c05.puzzleProgress` 中对应机关 `puz_v12_c05_k02/k04/k05/k06/k07` 的全阶段完成（`stagesSolved === totalStages`）；伪造 `c05_prep_Kxx` flag 被拒绝（`forgedRejected = true`，五项均 `cleared=false`）。
- 真实提交 K02 全 4 阶段后 `k02Cleared = true`、`activePrepLabels = ["K02"]`；部分进度不生效；全准备 K02~K07 同时生效。
- 战斗开始时由 `initV12C05MechState` 解析一次并冻结于 `c05Mech.prepSnapshot`；战斗中修改机关/切图/读档不改变当前战斗快照，新战斗重新解析。
- 无硬门槛：`none` 准备下 A/B/C/D 均可合法进入战斗并挑战。
- 战斗效果证据（07）：护法全准备 vs 无准备 28.7s → 27.7s（护盾/黑暗印处置一致）；高阳全准备 vs 无准备 161.4s → 158.6s，累计回血 16.94% → 14.4%（K04 上限生效）。
- K08/K09/K10 保留至 IMPL-D；K01/K03 不适用于 C05 Boss。

---

## 14. 战斗内真实恢复核验（对应 06）

- **自动战斗规则**：生产 `tryAutoHeal` 明确排除 V12 净蚀丹药（`pill_v12_clear_origin_elixir`、`pill_v12_pure_lotus_dew`），自动战斗不会消耗净蚀丹药；`pills_only` 与 `no_recovery` 结果一致即由此导致（05 JSON 已记录）。
- **净蚀丹手动入口（真实 `useV12PurificationPill`）**：Panel A 满血上限 8.419e28，服食 1 枚「净世莲心露」：HP 8.419e27 → 1.2629e28（+4.2098e27）；其中基础回血 2.5e23、净世束心带额外回复 5% MaxHP = 4.2096e27；侵蚀 30 → 0（基础驱散 65，超量归零）；库存 1 → 0；`hpHealed` 精确等于 `baseHealHp + beltBonusHealHp`。
- **功法恢复（真实 `tech_six_reincarnation`）**：每次施放回复 28% MaxHP = 2.357e28，CD 6.5s、耗气 1,800；在 200s 模拟中（Panel A vs 护法）：
  - seed 7：`minHpRatio` 0.0282 → 0.1264，TTK 114.5s → 102.9s
  - seed 42：0.0336 → 0.1222，TTK 110.3s → 100.5s
  - seed 99：0.0943 → 0.1743，TTK 111.0s → 102.6s
- **结论**：合法玩家在无准备无恢复下也可险胜护法（最低生命 2.8%~9.4%），加入合法功法恢复后显著改善；未使用任何未击败 Boss 掉落或不存在的恢复来源。

---

## 15. 战斗胜利权益结算与事件真实性（对应 08）

`08-combat-reward-entitlements.json` 的 6 个真实击杀 run（`startCombatActivity` + `tickCombat` 在线击杀，真实 codex/defeatedBosses/事件校验）：

| Boss | 面板 | 序次 | 用时 | 新权益 | 累计单位 | 校验 |
| --- | --- | --- | --- | --- | --- | --- |
| 护法安澜 | C | 首杀 | 15.6s | `c05_ledger_altar_protector_first` 1,500 | 1,500 | defeatedBosses=true, codexKills=1 |
| 护法安澜 | C | 重复 | 15.9s | `c05_ledger_altar_protector_repeat` 180 | 1,680 | codexKills=2，eventId 幂等 |
| 高阳 | D | 首杀 | 173.3s | `c05_ledger_v12_boss_ancestor_01_gaoyang_first` 7,000 | 7,000 | suppressedCount=1 |
| 高阳 | D | 重复 | 172.9s | `..._gaoyang_repeat` 280 | 7,280 | suppressedCount=2，eventId 幂等 |
| 狂信诡帝 | A | 第 1 次 | 0.4s | `c05_ledger_zealot_emperor_repeat` 6 | 6 | codexKills=1 |
| 狂信诡帝 | A | 第 2 次 | 0.7s | 同上 6 | 12 | codexKills=2 |

- **幂等规则**：一次性首杀按 `sourceId` 幂等；重复击杀按 `(sourceId, kill:<eventId>)` 幂等，`eventId` 来自 `recordV12CombatVictory` 写入 `v12AncestorVictoryEvents` 的真实事件（在线 `v12_kill_online_${bossId}_${now}_${totalKills}`，离线 `v12_kill_offline_..._${k}`）。
- **防伪造**：`settleV12C05CombatVictoryRewards` 仅在真实击杀路径（在线 `handleMonsterDefeated` 或离线结算）调用；十祖重复权益要求 `v12AncestorVictoryEvents` 含该 `eventId`、`codexKills >= 2` 且 `ancestorsTracker.permanentlyTerminated !== true`；伪造 `defeatedBosses`/codex 不会创建权益（专项测试 27~28 覆盖）。
- 仅创建 `pending_impl_e` 待领取权益，不写 ATK/DEF/HP、不写 `v12ExploreStatBonuses`、不增加普通属性点。

---

## 16. 激活/未激活权益总账与 13,000 点保护

| 项 | 数值 |
| --- | --- |
| 账本总行数 | 157（一次性 137 + 重复 20） |
| 一次性总预算 | **34,730 点 / 347,300 单位**（未修改） |
| IMPL-B 后活跃类别 | 13 个：`main_quest`、`explore_main`、`explore_side`、`explore_hidden`、`explore_repeat`、`explore_repeat_cycle`、`puzzle_stage`、`side_quest`、`mob_repeat`、`boss_first`、`boss_repeat`、`ancestor_first`、`ancestor_repeat` |
| 已激活阶段集合 | `{IMPL-A, IMPL-B}`（IMPL-A2 不作为权益激活阶段） |
| 已激活一次性 | 131 行 = **8,830 点 / 88,300 单位**（IMPL-A 1,680 + IMPL-B 7,150） |
| 未激活一次性 | 6 行 = **25,900 点 / 259,000 单位** |
| 未激活类别 | `altar_node_first`、`boss_terminal_once`、`terminal_true_ending_tx` |
| 活跃重复行 | 20 行（探索重复 8、狂信诡帝 1、护法重复 1、十祖重复 10） |

永久寂灭（13,000 点）、真结局（13,000 点）、四源祭柱首通（6,400 点）、高原意识首通（6,500 点）等均保留在未激活类别中，本阶段未提前发放。

---

## 17. 狂信诡帝 0.6 点整数记账与重复事件

- 账本 `c05_ledger_zealot_emperor_repeat`：`attrPoints = 0.6`，`attrUnits = 6`，`1 点 = 10 单位`；每次真实击杀生成一条 6 单位权益，不取整为 1 点、不浮点累加（连续 2 次击杀累计 12 单位，见 §15）。
- 铜钱已置 `[0, 0]`；权益事件身份按每次击杀 eventId 幂等（同一次击杀重复调用不重复发放，专项测试 26 覆盖）。

---

## 18. 99 场基础矩阵（对应 04）

维度：11 Boss ×（护法 A/B/C 或十祖 D/E0/F0）× 3 个准备档（none/partial/full），种子 42，上限 420s，在线模式，真实 `simulatePeriodicEncounter`。结果：**WIN 33 / LOSS 66**（无 TIMEOUT、无 NaN/Infinity）。

| Boss | 面板 | WIN | TTK 区间(s) | minHpRatio 区间 |
| --- | --- | --- | --- | --- |
| 护法安澜 | A | 3/3 | 107.1~110.3 | 0.034~0.251 |
| 护法安澜 | B | 3/3 | 27.7~28.7 | 1.000（零承伤） |
| 护法安澜 | C | 3/3 | 12.3~13.3 | 1.000（零承伤） |
| 高阳 | D / E0 / F0 | 9/9 | 130.9~161.4 | 0.428~0.667 |
| 沧渊 | D / E0 / F0 | 9/9 | 168.7~215.3 | 0.264~0.641 |
| 墨殊 | D / E0 / F0 | 0/3 · 3/3 · 3/3 | 179.2~186.9 | 0.114~0.274（D 全败） |
| 祁烬 | D / E0 / F0 | 0/9 | — | 全败 |
| 桓幽 | D / E0 / F0 | 0/9 | — | 全败 |
| 娄殇 | D / E0 / F0 | 0/9 | — | 全败 |
| 冥衍 | D / E0 / F0 | 0/9 | — | 全败 |
| 胥厄 | D / E0 / F0 | 0/9 | — | 全败 |
| 晁寂 | D / E0 / F0 | 0/9 | — | 全败 |
| 夔荒 | D / E0 / F0 | 0/9 | — | 全败 |

全部 99 行记录 `playerStats`、`bossStatsUsed`、`totalOutput`、`totalHealByBoss`、`minHpRatio`、`phasesTriggered`、`mech` 明细、`corruptionBefore/After`、`remainingBossHp`、`finite`、`engineMs` 与 `killDelta`。单场模拟（420s 上限）均在 1s 内完成。

---

## 19. 补充矩阵（对应 05）

| 子集 | 场次/行数 | 结果 |
| --- | --- | --- |
| 补充矩阵（十祖 × E/F/L0/L1） | 40 | WIN 12 / LOSS 28 |
| 多种子（6 组合 × 5 种子） | 30 | 见下 |
| 恢复对比（护法 A × 3 种子 × 4 模式） | 12 | 全 WIN，见 §14 |
| 离线模式 | 3 | 护法 B(WIN 28.7s)、高阳 D(WIN 161.4s)、胥厄 F0(LOSS 136.6s, 侵蚀 ≥5) |
| 长战斗 | 1 | 沧渊 L1：LOSS，185.9s |

- **补充矩阵细节**：E 面板 5 胜（高阳/沧渊/墨殊/祁烬/桓幽），其余 5 祖负；F 面板同为 5 胜 5 负；L0 仅高阳/沧渊 2 胜；L1 全负。即 06 娄殇、07 冥衍、08 胥厄、09 晁寂、10 夔荒即使使用含冠甲的 E/F 面板仍无胜路。
- **多种子**：护法 A（5/5 WIN，minHp 0.0282~0.0943，TTK 110.3~114.5s）、护法 B（5/5 WIN）、高阳 D（5/5 WIN）、墨殊 F0（5/5 WIN）、夔荒 F0（0/5 WIN）、祁烬 L1（0/5 WIN）。种子集 `{7, 42, 99, 12345, 777}`。
- **失败/低配路径**：L0/L1 面板与中后位始祖的多组 LOSS 已真实复现（玩家生命归零安全撤退/离线撤退），无超时伪胜。

---

## 20. 平衡偏差报告（对应 09）

目标区间（09 JSON）：护法 A 60~100s、B 30~60s、C 10~25s；前三祖 D 80~140 / E0 40~80 / F0 15~35s；中四祖 D 100~180 / E0 60~100 / F0 20~45s；后三祖 D 120~220 / E0 80~140 / F0 30~60s。

09 对 33 个基础推荐场景（护法 A/B/C + 十祖 D/E0/F0，各 1 档）评估：`IN_RANGE 1`（护法 C 13.3s）、`TOO_FAST 1`（护法 B 28.7s）、`TOO_SLOW 9`、`LOSS 22`（墨殊 D + 7 位始祖 × D/E0/F0）；`zeroThreat 2`（护法 B/C minHpRatio=1.0）、`nearDeath 1`（护法 A minHpRatio 0.0336）。

关键发现：

1. 护法 A 110.3s（偏慢 10s）；B/C 出现零承伤——护法 ATK 3.2e27 低于 B/C 面板 DEF×0.65 的有效防御阈值，普攻跌至保底 1。
2. 前三祖（高阳/沧渊/墨殊）D/E0/F0 可胜但 TTK 普遍超上限（D 161~215s vs 80~140，E0 152~188s vs 40~80，F0 141~175s vs 15~35）；墨殊 D 面板失败。
3. 中四祖（祁烬/桓幽/娄殇/冥衍）：无冠甲 D/E0/F0 全灭；祁烬/桓幽含冠甲 E/F 可胜但 158~238s（仍超上限）；娄殇/冥衍即使 E/F 冠甲亦全败。
4. 后三祖（胥厄/晁寂/夔荒）：E/F 冠甲仍全败（剩余 HP 7.0e30~1.3e31）；夔荒 4% 单击上限使高攻也无法压缩 TTK。
5. 结论：**冻结三围下「推荐合法成长面板必须存在可复现胜利路径」不成立**（10 位始祖中 7 位对无冠甲 F0 无胜路：祁烬/桓幽/娄殇/冥衍/胥厄/晁寂/夔荒；5 位对 E/F 冠甲面板亦无胜路：娄殇/冥衍/胥厄/晁寂/夔荒）。属关键平衡阻断，建议 GPT 裁决。

---

## 21. 重校准候选（CANDIDATE_NOT_FROZEN）与待裁决事项

`boss-balance-recalibration-candidate.json`：

- `status = CANDIDATE_NOT_FROZEN`；`appliedToProduction = false`；未写入 `volume12WorldData.ts`；需经 GPT 批准后另开 FROZEN-CONFIG 修订并复跑全部矩阵。
- 护法候选：仅 ATK 3.2e27 → 1.2e28（HP/DEF 保持冻结）：B 28.7s/minHp 0.4843、C 13.3s/minHp 0.932；A 在无准备/无恢复下 25.9s 失败（低配无准备失败可为合理设计，可经 K02/功法恢复改善，需 GPT 评估是否可接受）。
- 十祖候选：仅按 F0 实测 DPS 与目标区间反推下调 HP（ATK/DEF/阈值/机制不变），例如高阳 1.535e30（0.2192×）、沧渊 1.099e30（0.1446×）… 候选测试表显示 F0 可 25~37s 击杀、E/F 可 22~26s 击杀。完整逐祖候选与测试结果见候选 JSON 的 `candidateRows`。
- **需 GPT 裁决**：是否采纳候选（或另给目标区间/面板口径）；裁决前 IMPL-C 的十祖世界复生与永久寂灭流程在合法玩家侧仍无法被正常体验（见 §30 交接）。

---

## 22. 战斗 HUD 与准备面板核验（对应 10）

- `getV12C05CombatHudSnapshot(state, activeMob)` 读取真实 `state.combat.c05Mech`；11 位 Boss 全部输出非空条目（`hudCount = 11`、`allHaveItems = true`、`noEmptyFields = true`）。示例：护法 7 项（阶段/战意叠层/黑暗印护盾/黑暗印次数/护盾总次数/战前准备/有效攻击）。
- `CombatView.tsx` 新增 `combat-v12-c05-hud` 区块；不修改 C03/C04 HUD 区块；不维护独立计时器；退出/结束/切图/失败由 `clearV12C05CombatRuntime` 清理。
- `Volume12View.tsx` 新增 `c05-combat-prep-panel`：展示 K02/K04/K05/K06/K07 就绪状态与证据来源；待领取本源属性显示为「待领取权益」，不显示为已到账永久属性。
- 验证：React SSR（`renderToStaticMarkup`）通过（`ssrVerified = true`）；真实浏览器目视验证未执行（`browserVerified = false`），列为残余验证缺口。

---

## 23. 专项测试（26 it / 40 项编号检查）

`src/game/stage_xii_content_05_impl_b.test.ts`（955 行）运行结果 **26 tests / 26 pass / 0 fail**。用例与任务书编号映射：

| 用例 | 覆盖编号 | 主题 |
| --- | --- | --- |
| 01 | 01 | 11 Boss 生产 ID、冻结三围/阈值/铜钱替换/掉落 |
| 02 | 02 | C03/C04 隔离（ID 不相交、独立 c05Mech 容器） |
| 03 | 03 | 护法三阶段生产引擎实跑 |
| 04 | 04 | 高阳：每 3 次有效攻击 +1 点、满 5 点回 6%、累计 24% 封顶且切阶段不重置 |
| 05 | 05 | 沧渊：15s 领域 5s、-22%/-25%、K04 折减、结束解除 |
| 06 | 06 | 墨殊：每 2 次有效攻击叠 1 层、5 层 4s 衰减且停止叠层、结束清零 |
| 07 | 07 | 祁烬：12s 蓄满、1.65/1.85/2.10×、替代普攻不额外产生攻击事件 |
| 08 | 08 | 桓幽：15s 压制 5s（-55%，不封死）、P3 减伤 +18%、K05 折减 |
| 09 | 09 | 娄殇：满 6 层重击 2.0/2.3×、清零；闪避/零伤不叠层 |
| 10 | 10 | 冥衍：28%/14% 各 1 次回溯、+11%（K06 6.6%）、不重置阶段/护盾/预算、非世界复生 |
| 11 | 11 | 胥厄：统一侵蚀入口、抗蚀只计一次、离线 60 封顶 |
| 12 | 12 | 晁寂：10s 切换、虚无 -30% 伤害、实体 +20% ATK/易伤 +20%、K07 折减、无永久无敌 |
| 13 | 13 | 夔荒：P1 护盾 16%/K07 9.6%、P2 ATK +16%、P3 12s 反震 4% 上限 3 次、4% 单击上限保留 |
| 14-16 | 14-16 | 有效攻击计数：多段/闪避/零伤/反伤/环境隔离；特殊攻击不额外叠层 |
| 17 | 17 | 阶段切换不重置有限预算/回溯次数/护盾次数 |
| 18 | 18 | 退出与重开：清理运行时、新战斗重新初始化 |
| 19-21 | 19-21 | 准备证据真实性（伪造拒绝、真实全通生效、部分无效）与无准备合法挑战 |
| 22-25 | 22-25 | 真实击杀权益：护法/十祖首杀与重复、事件真实性、幂等 |
| 26 | 26 | 狂信诡帝铜钱替换与 0.6 点整数记账（每次 6 单位、不取整） |
| 27-28 | 27-28 | 权益幂等与伪造权益拒绝（清洗/未知来源/未激活类别） |
| 29-32 | 29-32 | 一次性/重复预算激活范围、永久寂灭与真结局 13,000 点未提前激活、道痕 34 守恒 |
| 33 | 33 | 真实丹药与功法恢复（生产函数有效回复、库存真实扣除） |
| 34 | 34 | 低配失败与合法高配胜利路径（真实生产引擎） |
| 35 | 35 | 离线侵蚀上限与离线战斗路径 |
| 36 | 36 | 战斗 HUD 与运行时一致；Volume12View 准备面板 SSR；接线存在 |
| 37-40 | 37-40 | 前序/强化/封印/真结局零回归 + 存档往返 |

---

## 24. 历史测试适配与回归兼容说明（5 个历史测试文件 + 1 处审计口径）

本阶段接入冻结三围后，部分历史测试依赖旧 Boss 数值或旧激活阶段，按既有先例（IMPL-A 曾为封印入口最小更新 4 个历史测试）做了**最小夹具/预期适配；不删除、不弱化任何核心断言**：

| 文件 | 失败根因 | 适配内容 |
| --- | --- | --- |
| `stage_xii_batch3_3a2_r1.test.ts`（3A2-R1-03） | 旧夹具 atk 8.5e27 无法破沧渊 DEF 3.4e28 且无法承伤，离线 120s 击杀不再发生 | 补足 `v12ExploreStatBonuses` 合法成长字段 + 满血 + 目标地图 + 离线时长 3600s；`kills===1` 及 tracker 断言不变 |
| `stage_xii_batch3_3a3_1.test.ts`（3A3-1-17） | 旧 200 tick 在线无法击杀祁烬（冻结 HP/ATK） | 补足 `v12ExploreStatBonuses` + 满血 + 目标地图 + tick 上限 20000；`killed`、`suppressedCount`、时间戳断言不变 |
| `stage_xii_batch4_d_d.test.ts`（DD-05） | 高阳 P3 阈值冻结为 0.36（旧 0.28）；C05 离线周期模拟要求地图一致与满血 | `p3Threshold` 0.28→0.36；设置 `currentMapId` 与 `currentHp = simStats.maxHp`；其余衰减断言不变 |
| `stage_xii_batch4_d_d_fix01.test.ts`（Section 3） | 同上（高阳 C05 离线模拟路径） | 设置 `currentMapId` 与 `currentHp = simStats.maxHp`；`sim.won === true` 断言不变 |
| `stage_xii_content_05_impl_a.test.ts`（H01-H05 / N01-N05） | IMPL-B 合法激活了 `boss_*`/`ancestor_*`/`mob_repeat` 类别与 `IMPL-B` 阶段 | H：未激活防预领断言收敛至仍未激活的 3 个祭坛/终局来源，并对已激活来源断言 `isV12C05SourceActivated === true`；伪造权益样例改用仍未激活来源；N：活跃阶段更新为 `IMPL-A + IMPL-B`、类别/预算更新为 13 类 / 8,830 点（1680+7150）/ 未激活 25,900 点 |

另外 `src/game/systems/pityAndSupplySystem.ts` 的 `auditCombatPowerCurve`：接入冻结三围后 `xii_m22` 护法战力比为普通怪 65.22 倍，触发全局曲线悬崖告警，导致 Stage 8~17 共 9 个跨卷曲线审计用例失败。处理方式与既有 `above_heavens` 豁免同类：对 `regionGroup === 'v12_dark_altar'` 标注「第十二卷终局祭坛首领（冻结三围与专属机制锚定，按权威与战前准备评测）」，不再计入前卷普通怪基准跨度审计（不修改任何数值与冻结配置）。

---

## 25. 全量回归

| 测试集 | 命令 | 结果 |
| --- | --- | --- |
| IMPL-B 专项 | `node --import tsx --test src/game/stage_xii_content_05_impl_b.test.ts` | 26/26 PASS |
| Stage XII 全量（62 文件） | `node --import tsx --test src/game/stage_xii*.test.ts` | **536/536 PASS**（父基线 510 + 新增 26） |
| IMPL-A2 专项 | `node --import tsx --test src/game/stage_xii_content_05_impl_a2.test.ts` | 24/24 PASS |
| XI-17 全量（19 文件） | `node --import tsx --test src/game/stage_xi17*.test.ts` | 110/111（1 历史失败与父一致） |
| `npm test`（28 文件） | `npm test` | 376/405，29 失败集合与父提交 `c8cfd19` 运行结果完全一致（28 历史 + B34-PERF 计时抖动；无新增失败） |
| C04-FINAL 冻结摘要 | 含于 Stage XII 全量 | `FINAL-01 & C04-FINAL-ANCHOR-01` 4/4 PASS |

C03/C04 专项与 CONTENT-02 回归均包含在 Stage XII 全量 62 文件中并通过。

---

## 26. Lint 与构建

- `npm run lint`（`tsc --noEmit`）：退出码 0，无输出。
- `npm run build`（Vite 8.4.3）：退出码 0，`built in 2.77s`；仅既有 chunk >500kB 体积提示，无错误。

---

## 27. 文件清单与资产

**阶段资产 `docs/design/volume12/content05/impl-b/`（13 份）**：

| 文件 | 内容 |
| --- | --- |
| `01-production-boss-reconciliation.json` | 11 Boss 生产三围/阈值/掉落/铜钱对账（allMatchFrozen=true） |
| `02-c05-mechanism-runtime-mapping.json` | 11 套机制冻结参数与运行时映射 |
| `03-legal-combat-panels.json` | 13 类合法面板（A/B/C/D/E0/F0/E/F/G/H/I/L0/L1） |
| `04-combat-baseline-matrix.json` | 99 场基础矩阵 |
| `05-combat-runtime-matrix.json` | 40 补充 + 30 多种子 + 12 恢复 + 3 离线 + 1 长战斗 |
| `06-recovery-runtime-verification.json` | 净蚀丹手动入口与功法恢复验证 |
| `07-preparation-runtime-verification.json` | K02/K04/K05/K06/K07 准备真实性与快照冻结 |
| `08-combat-reward-entitlements.json` | 权益结算、激活预算与 6 个真实击杀 run |
| `09-combat-balance-deviation-report.json` | 目标区间偏差、关键发现与建议 |
| `10-combat-hud-verification.json` | 11 位 HUD 与准备面板 SSR 验证 |
| `11-impl-c-handoff.json` | IMPL-C 交接（未实施项与事件接口契约） |
| `boss-balance-recalibration-candidate.json` | 候选重校准（`CANDIDATE_NOT_FROZEN`，未接入） |
| `12-impl-b-validation-report.json` | 机器可读验收报告（检查项、测试摘要、适配说明、资产哈希） |

**工具脚本 `tools/xii-content05-impl-b/`**：`panel_builder.mjs`（13 面板构造）、`build_static_assets.mjs`（01~03 生成）、`run_combat_matrix.mjs`（04~11 + 候选生成；临时探针已清理）。

**新增/修改源码**：

- 新增：`src/game/systems/volume12C05CombatMech.ts`、`src/game/stage_xii_content_05_impl_b.test.ts`
- 修改（生产）：`src/game/data/volume12WorldData.ts`、`src/game/types.ts`、`src/game/systems/bossPhaseEngine.ts`、`src/game/systems/combatSystem.ts`、`src/game/systems/offlineSystem.ts`、`src/game/systems/volume12Content05State.ts`、`src/game/systems/volume12Content05System.ts`、`src/game/systems/pityAndSupplySystem.ts`、`src/components/CombatView.tsx`、`src/components/Volume12View.tsx`
- 修改（历史测试适配，§24）：5 个测试文件

---

## 28. 提交与推送计划

按任务书「分 5 次提交并推送」执行（提交信息与实际内容以最终 git log 为准）：

1. `feat(v12): integrate frozen boss stats and copper replacement for content05` — `volume12WorldData.ts`
2. `feat(v12): implement content05 boss combat mechanics runtime and victory entitlements` — `volume12C05CombatMech.ts`、`types.ts`、`bossPhaseEngine.ts`、`combatSystem.ts`、`offlineSystem.ts`、`volume12Content05State.ts`、`volume12Content05System.ts`、`pityAndSupplySystem.ts`、§24 历史测试适配
3. `feat(v12): render content05 combat hud and preparation readiness panel` — `CombatView.tsx`、`Volume12View.tsx`
4. `test(v12): cover content05 boss mechanics, preparation, rewards and combat matrix` — 专项测试 + `tools/xii-content05-impl-b/`
5. `docs(v12): add content05 impl-b assets and delivery report` — `docs/design/volume12/content05/impl-b/` + 本报告

6. `docs(v12): correct balance blocker counts in impl-b delivery docs` — 仅修正交付文档中的平衡阻断计数表述（F0 7/10、E/F 冠甲 5/10）及 `09`/`12` 资产文字，不改生产代码、测试与数值

（若执行时因提交粒度微调，以 `git log --oneline c8cfd19..HEAD` 的记录为准；不 rebase、不 force push、不创建 PR、不动 main。）

---

## 29. 风险、限制与 P0/P1/P2/P3

- **P0（平衡阻断，需 GPT 裁决）**：冻结三围下推荐合法面板无法战胜 7/10 始祖（无冠甲 F0：祁烬/桓幽/娄殇/冥衍/胥厄/晁寂/夔荒）与 5/10 始祖（冠甲 E/F：娄殇/冥衍/胥厄/晁寂/夔荒），详见 §20/§21 与候选 JSON；未擅自改动冻结数值。
- **P1（需关注，不阻断实现验收）**：
  1. 护法 B/C 面板零承伤（minHpRatio=1.0），推荐/高配面板缺少承伤压力；候选已给 ATK 1.2e28 方案。
  2. 护法 A 无恢复时 TTK 110.3s（目标上限 100s，偏慢 10s），且最低生命降至 2.8%~9.4%（高风险胜利）。
  3. `boss-balance-recalibration-candidate.json` 尚未被批准/冻结，IMPL-C 在裁决前不宜依赖胜率假设实现复生节奏测试。
- **P2**：
  1. HUD/准备面板仅 SSR 验证，未做真实浏览器目视/交互验证（`browserVerified=false`）。
  2. 工作区 CRLF 与 C04冻结文件字节哈希的兼容处理（仅在本地工作区；后续需在 CI/新 worktree 复现相同处理或调整校验读取方式）。
  3. `pityAndSupplySystem.ts` 对 `v12_dark_altar` 的审计豁免属于口径适配，若 GPT 认为应保留告警需另行裁定。
- **P3**：
  1. 历史测试中使用 `v12ExploreStatBonuses` 补足夹具属于测试层适配，不代表真实玩家可在前期获得该量级属性；真实可玩性仍以 §20 面板结论为准。
  2. `npm test` 的 B34-PERF 计时抖动与 28 项历史失败为父提交既有问题，本阶段未处理。

---

## 30. IMPL-C 交接与结论

**已在本阶段完成（供 IMPL-C 直接消费）**：11 位 Boss 三围/阈值/铜钱替换与兑换权益、11 套战斗机制运行时、K02/K04/K05/K06/K07 准备快照、战斗胜利权益结算（真实事件 + 幂等）、C05 HUD 与准备面板。

**交接给 Stage XII-CONTENT-05-IMPL-C**（详见 `11-impl-c-handoff.json`）：

1. 十祖世界复生状态机（存世 / 已压制 / 复生中 / 已重聚 / 永久寂灭）与 5400s 有效刷新权威计时器（沿用既有 `bossRespawns`/`respawnSec` 与 `recordV12CombatVictory`，本阶段未新增第二套计时器）。
2. 永久寂灭状态机与 `shatter_origin` 原子绑定（本阶段仅以 `ancestorsTracker.permanentlyTerminated` 作为重复权益守卫）。
3. 离线/导入/退出重开不可恢复永久寂灭 Boss 的完整不变量；`ancestorsTracker` 世界复生与战斗内回溯（冥衍）的彻底隔离与迁移校验。
4. 事件接口契约：在线 `v12_kill_online_${bossId}_${now}_${totalKills}`、离线 `v12_kill_offline_${bossId}_${now}_${totalKills}_${k}`；重复权益幂等键 `(sourceId, kill:<eventId>)`；若调整 event id 生成规则必须保持与 `v12AncestorVictoryEvents.eventId` 一致。
5. **未实施且不得在 IMPL-C 越界**：高原意识本体 / 四源祭柱 / 破源窗口（IMPL-D）、本源属性点正式分配账本（IMPL-E）、永久寂灭 13,000 点 / 真结局 13,000 点 / 四柱 6,400 点 / 高原意识 6,500 点奖励的正式发放。

**结论**：实现、数据、测试、回归、构建与交付物均已完成并可验收；唯一阻断为冻结三围下的平衡偏差（P0），需 GPT 裁决候选重校准后方可解除。按任务书要求，本阶段完成后停止，不启动 IMPL-C。
