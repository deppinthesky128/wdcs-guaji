# Stage XII-BATCH4-B｜十祖阶段机制与 XII-24 破源终局战斗机制实施报告

## 一、基本信息与 Git 基线

| 项 | 值 |
|---|---|
| 仓库 | `https://github.com/deppinthesky128/wdcs-guaji` |
| 固定父分支 / SHA | `test/xii-batch4-a` / `3c616e4fcc5f4e604c7e25f558d67141a12366fd` |
| 当前实施分支 | `test/xii-batch4-b`（隔离 worktree：`/home/antigravity/wdcs-batch4-b`） |
| `origin/main` 基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（未修改、未合并） |
| 运行环境 | Linux x64 / Node.js `v22.23.5` / npm `12.2.2` |
| 主工作区状态 | `/home/antigravity/deppinthesky128/wdcs-guaji` 保持干净，零改动 |

### 修改与新增文件清单

- 修改（9 个源码/配置类型文件）：
  1. `src/game/types.ts`（`+9` 行）
  2. `src/game/systems/bossPhaseEngine.ts`（`+5` 行）
  3. `src/game/data/volume12WorldData.ts`（`+614` 行，含结构化多阶段定义）
  4. `src/game/systems/volume12System.ts`（`+446/-18` 行左右，含 `+446` 行块）
  5. `src/game/systems/combatSystem.ts`（`+52/-10` 行左右）
  6. `src/game/systems/engine.ts`（`+13/-1` 行）
  7. `src/game/systems/offlineSystem.ts`（`+28` 行）
  8. `src/components/Volume12View.tsx`（`+56/-16` 行左右）
  9. `src/App.tsx`（`+9` 行）
- 新增（2 个文件）：
  10. `src/game/stage_xii_batch4_b.test.ts`（12 项 Batch4-B 专项测试）
  11. `docs/reports/Stage-XII-BATCH4-B.md`（本实施报告）

> 以上工作区未保留 `node_modules`、`dist` 或临时日志在 Git 跟踪范围内（仅增量源码、测试与本报告）。

---

## 二、实施前只读核验记录

实施前在 `3c616e4fcc5f4e604c7e25f558d67141a12366fd` 上对目标模块完成只读核验，明确既有基础与缺口如下：

| 模块 | 已有能力 | Batch4-B 前状态缺口 |
|---|---|---|
| `bossPhaseEngine.ts` | 在线 `tickCombat` 与离线 `simulateOfflineMultiPhaseBossEncounter` 已共用阶段锁血、护盾、无敌时间与主动技能；支持 `onEnterCorruptionGain` | 缺少阶段转换回复比例 `onEnterHealRatio` 支持 |
| `volume12WorldData.ts` | `v12_boss_ancestor_01..10` 与 `v12_boss_plateau_consciousness` 已定义基础面板与机制标签；存在 `VOLUME12_ANCESTOR_BOSS_CATEGORY = 'v12_ancestor'` | 十祖显式 `v12BossCategory` 依赖 `resolveVolume12BossCategory` 兜底；十祖 10 席与高原意识均无 `phases[]` 配置 |
| `volume12System.ts` | `triggerAltarFinalBattle` 按路线设置 35s/20s 初值；`attackAltarSourceNode` 在窗口关闭时执行 99.9% 减伤；`recordV12CombatVictory` 隔离十祖胜利凭证与终局 `playerDeliveredFinalShatter` | `sourceBreakWindowSec` 从未随战斗时间递减；无节点破坏 `+6s` 续窗；无先贤共鸣限次重开；无窗口归零反制状态机 |
| `combatSystem.ts` / `engine.ts` / `offlineSystem.ts` | `checkBossAvailability` 已门禁 `v12_boss_plateau_consciousness`；`offlineSystem` 已阻断 `isV12OnlineOnlyEndgameTarget` 离线代打 | 未在 `tickCombat` / 非战斗 `tickGame` / 离线推进中统一递减 `sourceBreakWindowSec`；战斗中窗口归零未强制对高原意识施加 99.9% 本源护盾与非致命钳制 |
| `Volume12View.tsx` | 已按 Batch3-POLISH-01 实现全按钮 `isTerminalReadOnly` 原生禁用态 | 未渲染先贤共鸣重开按钮及剩余次数/冷却提示 |

---

## 三、阶段状态机说明

### 3.1 共用首领多阶段引擎（`bossPhaseEngine.ts`）

- 在线 `tickCombat`（`combatSystem.ts`）与离线 `simulateOfflineMultiPhaseBossEncounter`（`bossPhaseEngine.ts`）共用 `initBossPhaseRuntimeState`、`getEffectiveBossStats`、`applyDamageWithPhaseLocks` 与 `tickBossPhaseTimers`。
- Batch4-B 在 `BossPhaseDefinition`（`src/game/types.ts`）新增可选字段 `onEnterHealRatio?: number`，在 `applyDamageWithPhaseLocks` 进入新阶段且完成锁血（`lockHpAtThreshold`）后按 `[0, 0.35]` 封顶一次性回复 `Math.round(monster.hp * clampedHealRatio)`，确保在线与离线阶段回复与阈值锁完全一致。
- 阶段切换、阶段护盾与无敌仅修改 `state.combat.bossPhaseState` 与当前战斗生命值，绝不写入 `defeatedBosses`、`v12AncestorVictoryEvents` 或 `permanentlyTerminated`。

### 3.2 高原意识闭窗锁定逻辑（`combatSystem.ts`）

- 与 `v12_boss_plateau_consciousness` 交战时：
  - 若 `sourceBreakWindowSec > 0 && interferenceBlocked === true`，造成全额伤害且可完成终结击杀（满足 `<= 0` 后由真实在线胜利链设置 `playerDeliveredFinalShatter = true`）；
  - 若窗口归零或未阻断干扰（`!plateauWindowOpen`），触发 **99.9% 本源护盾减伤**（`Math.max(1, Math.round(finalDmg * 0.001))`），并对结果血量强制钳制为 `Math.max(1, nextHp)`，彻底封堵“窗口已关仍可强杀完成最后一击”的漏洞。

---

## 四、十祖与高原意识机制矩阵

### 4.1 十大始祖独立多阶段（全部显式标注 `v12BossCategory: 'v12_ancestor'`，`bossCategory: 'jidao'`）

| 始祖 ID | 名字（席位） | 阶段数 | 二阶段机制（`lockHpAtThreshold: true`） | 三阶段机制（`lockHpAtThreshold: true`） | 专属技能 ID |
|---|---|---|---|---|---|
| `v12_boss_ancestor_01_gaoyang` | 诡异始祖·高阳（#01） | 3 | 68%：`atkMult: 1.16`, `attackSpeedMult: 1.12`, 14%盾, 1.2s无敌 | 28%：`atkMult: 1.32`, `dmgReductionBonus: 0.08`, 16%盾, 1.5s无敌, +6%回血 | `sk_anc01_black_sun_burn` / `sk_anc01_ash_solar_flare` |
| `v12_boss_ancestor_02_cangyuan` | 诡异始祖·沧渊（#02） | 3 | 66%：`defMult: 1.18`, `dmgReductionBonus: 0.08`, 18%盾, 1.0s无敌 | 30%：`atkMult: 1.22`, `defMult: 1.28`, `dmgReductionBonus: 0.12`, 22%盾, +8%回血 | `sk_anc02_abyss_swallow` / `sk_anc02_dark_tide_crush` |
| `v12_boss_ancestor_03_moshu` | 诡异始祖·墨殊（#03） | 3 | 70%：`atkMult: 1.15`, `dmgReductionBonus: 0.10`, 14%盾, 1.2s无敌 | 32%：`atkMult: 1.28`, `defMult: 1.22`, `dmgReductionBonus: 0.14`, 16%盾, 1.2s无敌 | `sk_anc03_ink_rule_flip` / `sk_anc03_forbidden_script` |
| `v12_boss_ancestor_04_qijin` | 诡异始祖·祁烬（#04） | 3 | 65%：`atkMult: 1.18`, `attackSpeedMult: 1.18`, 14%盾 | 28%：`atkMult: 1.34`, `attackSpeedMult: 1.30`, 16%盾, 1.2s无敌 | `sk_anc04_cinder_burst` / `sk_anc04_eternal_ash_nova` |
| `v12_boss_ancestor_05_huanyou` | 诡异始祖·桓幽（#05） | 3 | 68%：`defMult: 1.15`, `dmgReductionBonus: 0.12`, 16%盾, 1.0s无敌 | 26%：`atkMult: 1.28`, `dmgReductionBonus: 0.16`, 18%盾, +6%回血 | `sk_anc05_shadow_swap` / `sk_anc05_oblivion_phantom` |
| `v12_boss_ancestor_06_loushang` | 诡异始祖·娄殇（#06） | 3 | 67%：`atkMult: 1.16`, `attackSpeedMult: 1.20`, 14%盾 | 30%：`atkMult: 1.32`, `attackSpeedMult: 1.32`, 16%盾, 1.2s无敌（高破防 `ignoreDefBonus: 0.22`） | `sk_anc06_lament_wave` / `sk_anc06_funeral_resonance` |
| `v12_boss_ancestor_07_mingyan` | 诡异始祖·冥衍（#07） | 3 | 70%：`defMult: 1.22`, `dmgReductionBonus: 0.12`, 15%盾, 1.2s无敌 | 30%：`atkMult: 1.24`, `defMult: 1.35`, `dmgReductionBonus: 0.18`, 18%盾, +5%回血 | `sk_anc07_dark_deduction` / `sk_anc07_causal_lock` |
| `v12_boss_ancestor_08_xue` | 诡异始祖·胥厄（#08） | 3 | 68%：`atkMult: 1.15`, `dmgReductionBonus: 0.10`, 16%盾, 1.3s无敌, +8%厄茧回血 | 25%：`atkMult: 1.30`, `attackSpeedMult: 1.18`, 20%盾, 1.5s无敌, +10%绝厄回血 | `sk_anc08_calamity_curse` / `sk_anc08_doom_cocoon_lash` |
| `v12_boss_ancestor_09_chaoji` | 诡异始祖·晁寂（#09） | 3 | 66%：`atkMult: 1.18`, `defMult: 1.20`, `dmgReductionBonus: 0.12`, 18%盾, 1.4s无敌 | 28%：`atkMult: 1.32`, `defMult: 1.30`, `dmgReductionBonus: 0.15`, 20%盾, 1.6s无敌, +6%回血 | `sk_anc09_silence_domain` / `sk_anc09_primordial_stillness` |
| `v12_boss_ancestor_10_kuihuang` | 诡异始祖·夔荒（#10 压轴） | 3 | 65%：`atkMult: 1.20`, `defMult: 1.18`, `attackSpeedMult: 1.15`, 18%盾, 1.4s无敌 | 25%：`atkMult: 1.35`, `defMult: 1.28`, `attackSpeedMult: 1.25`, `dmgReductionBonus: 0.15`, 22%盾, 1.6s无敌, +8%回血 | `sk_anc10_primordial_tremor` / `sk_anc10_coffin_ash_decree` |

### 4.2 高原意识独立 4 阶段机制（`v12_boss_plateau_consciousness`）

| 阶段 | 阶段名 | 触发阈值 | 关键战斗参数与技能 | 终局隔离边界 |
|---|---|---|---|---|
| 1 | `原初意志·骨灰聚合体` | 100% | 基础环境聚合态（1.0x 攻防） | 与十祖阶段命名完全独立 |
| 2 | `祭坛修复律动·军团同频` | 72%（锁血） | `atkMult: 1.14`, `defMult: 1.15`, 14%盾, 0.8s无敌, +4%回血, `sk_plat_legion_resonate` | 不解除 `aboveHeavensSealed` |
| 3 | `铜棺灰烬震荡·本能反噬` | 42%（锁血） | `atkMult: 1.26`, `attackSpeedMult: 1.18`, `dmgReductionBonus: 0.10`, 16%盾, 0.8s无敌, +5%回血, `sk_plat_coffin_ash_shock` | 不解除 `ultimateCoreDeepSealed` |
| 4 | `高原绝望临终·本源坍缩` | 18%（锁血） | `atkMult: 1.38`, `defMult: 1.25`, `attackSpeedMult: 1.25`, `dmgReductionBonus: 0.14`, 18%盾, 1.0s无敌, +6%回血, `sk_plat_final_collapse_backlash` | 保持 `playerReplacesShiHaoFinalBattle: false`；窗口闭合时锁死 99.9% 减伤且 `HP >= 1` |

---

## 五、XII-24 破源窗口状态转换表

| 状态 / 事件 | 触发条件 | 数值与状态变更 | 防绕过与幂等约束 |
|---|---|---|---|
| 启动路线 A（强攻） | `triggerAltarFinalBattle(state, 'force')` 且完成干扰研究 | `sourceBreakWindowSec = 20`（`V12_ALTAR_FORCE_WINDOW_SEC`） | 不重置已消耗的 `sageReopenUsedCount` 与已记录的 `sageReopenEventIds` |
| 启动路线 B（先贤共鸣） | `triggerAltarFinalBattle(state, 'sages')` + 6 枚实证先贤印记 | `sourceBreakWindowSec = 35`（`V12_ALTAR_SAGES_WINDOW_SEC`） | 同上；非先贤路线或研究未闭环严格拦截 |
| 模拟时间递减 | `advanceAltarBreakWindow(state, dt)`（战斗态走 `tickCombat`，非战斗态走 `tickGame`，离线走 `calculateAndApplyOfflineProgress`） | `sourceBreakWindowSec = max(0, prev - dt)`；`windowReopenCooldownSec = max(0, prevCd - dt)`；更新 `windowLastTickAt` | 忽略 `NaN` / `Infinity` / `<= 0` / 非 XII-24 地图 / 终端只读状态；`tickGame` 与 `tickCombat` 互斥调用，零双倍扣减 |
| 节点击碎续窗 | 在 `windowOpen`（`sourceBreakWindowSec > 0 && interferenceBlocked`）下首次击碎未毁节点 `0..3` | `sourceBreakWindowSec = min(55, prev + 6)`（`V12_ALTAR_NODE_EXTEND_SEC = 6`, `MAX = 55`）；标记 `nodeWindowExtended[idx] = true` | 对已毁节点再攻击返回 `effectiveDamage = 0, windowExtendedSec = 0`；闭窗期即使击碎节点亦不续窗；4 节点全毁仅授 `flag_v12_altar_origin_shattered`，**不等于击败十祖或高原意识** |
| 窗口归零反制 | 推进过程中 `prevWindowSec > 0 && nextWindowSec <= 0` | ① `windowCloseCounterCount += 1`；② `interferenceBlocked = false`（恢复 99.9% 本源防护）；③ 未毁节点恢复 `+10%` 耐久（上限 `V12_ALTAR_NODE_MAX_HP`）；④ 在战高原意识获得 `+15%` 护盾；⑤ 对玩家造成确定性 `8% maxHp` 反击（`clamp >= 1 HP`）；⑥ 设 `windowReopenCooldownSec = max(cd, 5)` | **严格保留已摧毁节点（绝不复活 `nodesRemaining[i] === false`）**；**严格保留 `sageReopenUsedCount` 与 `sageReopenEventIds`** |
| 先贤共鸣重开 | `reopenAltarBreakWindowWithSageResonance(state, now, { eventId })` 需满足：P10 + C01–C10 + 6 先贤印记 + 研究完成 + 窗口已关（`<= 0`）+ 冷却归零（`<= 0`）+ 已用 `< 2` | `sourceBreakWindowSec = 18`（区别于初开 35s）；`windowReopenCooldownSec = 12`；`sageReopenUsedCount += 1`；追加 `eventId`；恢复 `interferenceBlocked = true` | 上限严格为 `2` 次；同 `eventId` 拒绝重放；撤退再开绝不重置；UI 在 R16 全局只读下原生 `disabled` |

---

## 六、在线 / 离线一致性验证记录

1. **十祖多阶段一致性**（`B4B-03`）：在线 `tickCombat` 与离线 `simulateOfflineMultiPhaseBossEncounter` 均执行 `applyDamageWithPhaseLocks`（含阈值锁血、阶段护盾、无敌计时与 `onEnterHealRatio`），对同时间戳重放离线结算不会重复发放 `v12AncestorVictoryEvents`。
2. **跨 XII-24 窗口关闭边界一致性**（`B4B-09`）：初建相同基准状态（`sourceBreakWindowSec = 5`，节点 0 已毁、节点 1 残血 60%），分别在在线与离线推进 `12s` 跨越 `5s -> 0s` 边界后：`sourceBreakWindowSec`（`0`）、`interferenceBlocked`（`false`）、`windowCloseCounterCount`（`1`）以及四枚 `nodeHp` 完全一致。
3. **离线水位线幂等**（`B4B-09`）：同一 `settlementNow` 再次调用 `calculateAndApplyOfflineProgress`，因 `windowLastTickAt` 与全局水位线判定跳过已消费窗口，绝不重复触发反制或扣除血量。
4. **终局最后一击严禁离线代打**（`B4B-09`）：玩家在线开启 `v12_boss_plateau_consciousness` 战斗后进入离线 12s，离线模块仅推进破源窗口时间并强制转为 `idle`，绝不击败 `v12_boss_plateau_consciousness`、不置位 `playerDeliveredFinalShatter`、不解锁 `shatter_origin`；随后玩家重新在线击杀后方可完成破源与结局结算。

---

## 七、存档兼容与 Fail-Closed 验证记录

1. **JSON / WDCS1 / 6 槽位全链路连续性**（`B4B-10`）：含半残状态（节点 0 已毁、窗口 `14.5s`、`sageReopenUsedCount = 1`、`sageReopenEventIds = ['ev_persist_1']`、`nodeWindowExtended = [true, false, false, false]`）经 `serializeGameStateToJson -> parseSaveJson`、`exportEncryptedSave -> importEncryptedSave`、以及 `trySaveGameToSlot -> loadSaveSlot` 读档后字段 100% 保真，且读档后可继续正常倒计时。
2. **篡改与非法数据 Fail-Closed 钳制**（`B4B-10`）：
   - `sourceBreakWindowSec: Infinity` -> 钳制回 `0`（防止 `Infinity` 绕过护盾）；
   - `sageReopenUsedCount: -5` 且存在 1 条有效 `sageReopenEventIds` -> 取 `Math.max(0, sageReopenEventIds.length)` 校准为 `1`（防止通过篡改负数重置先贤共鸣次数）；
   - 未摧毁节点却携带 `nodeWindowExtended: true` -> 按 `!nodesRemaining[i]` 自动清洗为 `false`；
   - `windowReopenCooldownSec: 9999` -> 合理封顶到 `12s`；
   - 旧档缺少上述新增字段时安全补全默认安全值，绝不自动授予十祖胜利或终局凭证。

---

## 八、测试与构建实测结果（全部为 Agent 本次在 Node.js `v22.23.5` 环境实测）

| 验证项 | 实际执行命令 | 退出码 | 结果（pass / fail / total） | 备注 |
|---|---|---:|---|---|
| TypeScript 检查 | `npm run lint` | 0 | PASS | `tsc --noEmit` 零错误 |
| 生产构建 | `npm run build` | 0 | PASS（1800 modules，4.83s） | 生成 `dist/index.html` 与资源包（含既有 chunk 体积提示，无错误） |
| Batch4-B 专项测试 | `node --import tsx --test --test-reporter=spec src/game/stage_xii_batch4_b.test.ts` | 0 | **12 / 0 / 12 PASS** | 覆盖十祖、高原意识、XII-24 窗口/续窗/共鸣/反制、在线离线、存档、UI 与冻结红线 |
| 第十二卷全套专项（含 4-A & 4-B） | `node --import tsx --test src/game/stage_xii_*.test.ts` | 0 | **216 / 0 / 216 PASS**（22 suites） | 含 Batch3、POLISH-01、Batch4-A、Batch4-B 全部零失败 |
| 第十一卷 XI.17 全套专项 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | 0 | **111 / 0 / 111 PASS**（16 suites） | 全数通过，跨卷零回归 |
| 存档安全回归 | `npm run test:save-safety` | 0 | **17 / 0 / 17 PASS**（2 suites） | 单槽安全与 6 槽隔离全通过 |
| 历史 CSV 基线完整性 | `npm run test:historical-baselines` | 0 | **1 / 0 / 1 PASS** | 45 份 Stage 18.3 CSV 完整只读未污染 |
| 全量测试（`test/xii-batch4-b`） | `npm test` | 1 | **378 / 27 / 405**（2 suites） | 仅存历史基线已知失败 |
| 全量测试（固定父基线 `test/xii-batch4-a` `3c616e4`） | `npm test`（独立在 `/home/antigravity/wdcs-batch4-a` 执行） | 1 | **378 / 27 / 405**（2 suites） | `diff -u` 对比 `^not ok ` 行后输出 `ZERO_DIFF_EXACT_MATCH` |

### 与固定父基线失败集合逐项对照

对 `/home/antigravity/wdcs-batch4-a`（`3c616e4`）与 `/home/antigravity/wdcs-batch4-b`（`test/xii-batch4-b`）全量 `npm test` 的全部失败用例名提取排序后逐行 `diff -u`：

- 总数对照：`378 pass / 27 fail / 405 total` vs `378 pass / 27 fail / 405 total`。
- 失败名称集合对比：**27 项全部完全重合（`ZERO_DIFF_EXACT_MATCH`），新增失败数为 `0`**，涵盖 `Ascension Gear Chain 4`、`Stage 18.1 Test 7`、`Stage 18.2 Tests 9..11`、`Stage 18.3-A P1 Test 4`、`Stage 18.3-B-1` / `-V2`、`V2.1`、`R1-LEDGER`、`B32`、`B33-T8`、`B34-T4/T5/T6`、`B35` 与 `R4-GATE-06` 等既有历史基线失败。

> 未执行项说明：本阶段未运行需交互式浏览器的人工前端手操录屏（UI 已通过 `react-dom/server` `renderToStaticMarkup` 验证渲染与禁用态属性）。

---

## 九、最终结论

**PASS**

- **P0 / P1**：0 项未解决缺陷；
- **P2 / P3**：0 项新增缺陷（Batch3-POLISH-01 既有关闭与 D04/P3 延期边界均保持原状）；
- 十祖 10 席 3 阶段机制、高原意识独立 4 阶段机制、XII-24 破源窗口真实计时 / 节点 `+6s` 防重续窗 / 先贤共鸣限次重开 / 窗口归零反制与非致命护盾、在线/离线状态机一致性和存档 Fail-Closed 保护均已实装并通过验证，构建与专项全数 PASS，全量回归与固定父基线失败集合零差异（`ZERO_DIFF_EXACT_MATCH`），保持在 `test/xii-batch4-b` 等待独立复审与验收。
