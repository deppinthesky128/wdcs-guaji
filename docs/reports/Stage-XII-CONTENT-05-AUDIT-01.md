# Stage XII-CONTENT-05-AUDIT-01 — 《十祖寂灭·原初终祭》生产基线专项审计报告

- 执行 Agent：DeepSeek V4（WorkBuddy 工程审计）
- 审计性质：严格只读生产审计、工程事实提取、生产引擎基准验证
- 生产提交（固定父提交）：`8c6f3dbfb2fce7630e9c4d106bd7858893512bbb`（Tree `51745dab7679e53eb378de5859c368b8aab82d5d`）
- 审计分支：`audit/xii-content-05-baseline-01`（父分支 `audit/xii-content-04-final`）
- 机器可读资产：`docs/design/volume12/content05/baseline/`（15 份核心资产 + `audit-progress.json`）
- 只读审计脚本：`tools/audit-xii-content05/`（`extract.mjs` / `runtime.mjs` / `ending_probe.mjs` / `build_assets.mjs` / `validate_assets.mjs`）
- 报告日期：2026-12-17

---

## 1. 最终审计裁决

**PASS WITH ANCHORS**

- 审计目标完整完成：终局三图、十大始祖本体、护法安澜、高原意识本体、十祖复生/永久击杀状态机、XII-24 破源状态机（11 项条件逐条读取）、P7–P10 权限与研究、六档真实生产面板、72 场景战斗基准、资源经济、C03/C04 复用能力、终局 UI、双结局边界、内容缺口均已形成机读资产与可定位证据。
- 非阻断问题与验证限制已逐项披露（见 §21、§24、§25）。
- 阻断项（P0）：**暂封黑暗（seal_darkness）在 XII-24 可由未达成任何终局前置的低成长玩家直接结算**（实跑可复现），属 CONTENT-05 设计前必须冻结的终局流程前置约束；不属本次审计失败。
- 按任务书 §26，本阶段未修改任何业务源码/正式配置/历史报告/测试/package 文件，未进入 DESIGN/IMPL。

---

## 2. Git 固定基线（实际核验结果）

| 项目 | 实际值 |
| --- | --- |
| 仓库 | `deppinthesky128/wdcs-guaji`（本地主工作区 `R:/wdcs/wdcs-guaji`） |
| 固定父分支 | `origin/audit/xii-content-04-final` |
| 固定父提交 | `8c6f3dbfb2fce7630e9c4d106bd7858893512bbb`（与任务书一致） |
| 固定父 Tree | `51745dab7679e53eb378de5859c368b8aab82d5d` |
| 新建审计分支 | `audit/xii-content-05-baseline-01`（独立 Git worktree：`R:/wdcs/xii-content-05-audit-01`） |
| Merge Base（审计分支 vs origin/main） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| main / origin/main | `c795116671eca35e4986c8c38813f89dac7d8079`（核验时一致，审计全程未改动） |
| 固定父提交是否在本机与 origin | `git cat-file -t` = commit；`git ls-remote --heads origin` = `8c6f3db…` 一致 |

说明：本地旧工作区 `R:/wdcs/xii-frozen-config-01` 的 origin 指向本地裸库 `R:/wdcs/xii-audit-01`，其中不含 `audit/xii-content-04-final`；经定位后改在真实 GitHub 仓库 `R:/wdcs/wdcs-guaji` 上 fetch 并建立独立 worktree，未触碰旧工作区未提交文件。

---

## 3. 执行环境及限制

实际核验结果：

| 能力 | 结果 |
| --- | --- |
| 仓库读取权限 | 具备 |
| 本地 Git 工作区 | 具备（独立 worktree 已建立；node_modules 以 Junction 挂接 `xii-content-02-impl-b/node_modules`） |
| 终端执行能力 | 具备（Git Bash） |
| Node.js / npm | Node v22.23.4 / npm 10.9.9 |
| 项目依赖 | 具备（tsx / vite / react 等可运行测试） |
| 文件读写能力 | 具备 |
| 独立分支提交 | 具备 |
| 远端分支推送 | 具备（推送结果见 §最终汇报） |
| 浏览器环境 | 未启动（未执行 Chromium 实机冒烟；以源码核验 + 既有 SSR 测试为依据） |

环境注意事项：本机仓库 `core.autocrlf=true`，worktree 检出时冻结 JSON 被转成 CRLF，导致 `stage_xii_content_04_final.test.ts` 的 SHA-256 校验失败（19/20 不一致）。将上述仅冻结 JSON（`docs/design/volume12/content04/frozen/*.json`）规范为 LF 后，`git diff` 为空（内容零改动，状态已刷新为干净），测试恢复 4/4 通过。此为检出换行环境问题，非生产缺陷，未修改任何文件内容（blob 不变）。

---

## 4. 终局三图资产及评级

来源：`src/game/data/volume12WorldData.ts` maps 1526-1620；nodes 4936-4963；quests 5474-5539。机读：`01-map-production-inventory.json`。

| 地图 | 名称 | 解锁条件 | 权限（地图 / Boss） | 节点 | 主线 | 怪物 | 机关 | 隐藏/重复 | 道痕 | 评级 |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `xii_m22_myriad_ancestor_altar_periphery` | XII-22 万祖祭坛外围 | realmIndex 29 + requireImmortal + `q_v12_ch6_04_consciousness_abyss` | P7 / P7 | 1 | 1（ch7_01） | 2（护法安澜 + 祭坛狂信诡帝） | 0 | 0 / 0 | 10 | **C** |
| `xii_m23_ten_ancestor_oblivion_hall` | XII-23 十祖寂灭殿 | 同上 + `q_v12_ch7_01_altar_periphery` | P8 / P8 | 1 | 1（ch7_02） | 10（十祖本体） | 0 | 0 / 0 | 19 | **C** |
| `xii_m24_primordial_ultimate_altar` | XII-24 原初终极祭坛 | 同上 + `q_v12_ch7_02_ten_ancestors` | P9 / P10（高原意识） | 1 | 1（ch7_03） | 1（高原意识） | 0 | 0 / 0 | 5 | **B** |

要点：

- 三图均**已注册、已接线、已激活、真实可玩**；`v12AllowFreeReturn=true`（XII-24 独立终局战斗态需 `retreatAltarFinalBattle` 撤回 XII-22）。
- 探明节点各 1 个：`node_v12_m22_sage_assembly_altar`（flag_v12_m22_altar_prep_done）、`node_v12_m23_revival_trace_verify`、`node_v12_m24_coffin_ash_probe`（`flag_v12_consciousness_interference_blocked`）。
- 配置存在但未被运行时作为逻辑读取：`specialResources`、`flavorText`、`regionTheme`（纯展示）；`VOLUME12_MONSTERS[*].v12MechanismTag` 对 10 祖为纯文本。
- XII-24 评 B（完整终局闭环，但探索内容仅 1 节点）；XII-22/23 评 C（存在基础 Boss 玩法，内容密度严重不足）。无 D 级（核心内容未缺失）。

---

## 5. 十大始祖完整生产数据表

来源：`volume12WorldData.ts` 3556-4385；机读：`02-ancestor-production-inventory.json`（含 phases 全量配置）。

| # | 生产 ID | 名称 | Lv | HP | ATK | DEF | 攻速 | 闪避 | 忽视防/闪 | 暴击减伤 | 铜钱区间 | 经验 | 修为 | phases | 掉落 |
| -: | --- | --- | -: | ---: | ---: | ---: | -: | -: | --- | -: | --- | ---: | ---: | -: | --- |
| 1 | `v12_boss_ancestor_01_gaoyang` | 诡异始祖·高阳 | 355 | 5.5e28 | 6.8e26 | 3.8e26 | 1.50 | 0.38 | 0.65/0.65 | 0.65 | 5.0–7.5e8 | 5e22 | 1e24 | 3 | 无 |
| 2 | `v12_boss_ancestor_02_cangyuan` | 诡异始祖·沧渊 | 356 | 7.2e28 | 8.4e26 | 4.7e26 | 1.50 | 0.38 | 0.65/0.65 | 0.65 | 5.2–7.8e8 | 6e22 | 1.2e24 | 3 | 无 |
| 3 | `v12_boss_ancestor_03_moshu` | 诡异始祖·墨殊 | 357 | 9.2e28 | 1.02e27 | 5.7e26 | 1.52 | 0.39 | 0.66/0.66 | 0.66 | 5.5–8.2e8 | 7e22 | 1.4e24 | 3 | 无 |
| 4 | `v12_boss_ancestor_04_qijin` | 诡异始祖·祁烬 | 358 | 1.15e29 | 1.22e27 | 6.9e26 | 1.54 | 0.39 | 0.66/0.66 | 0.66 | 5.8–8.5e8 | 8e22 | 1.6e24 | 3 | 无 |
| 5 | `v12_boss_ancestor_05_huanyou` | 诡异始祖·桓幽 | 359 | 1.4e29 | 1.45e27 | 8.2e26 | 1.56 | 0.40 | 0.67/0.66 | 0.66 | 6.0–9.0e8 | 9e22 | 1.8e24 | 3 | 无 |
| 6 | `v12_boss_ancestor_06_loushang` | 诡异始祖·娄殇 | 360 | 1.7e29 | 1.7e27 | 9.5e26 | 1.58 | 0.40 | 0.67/0.67 | 0.67 | 6.4–9.4e8 | 1e23 | 2e24 | 3 | 无 |
| 7 | `v12_boss_ancestor_07_mingyan` | 诡异始祖·冥衍 | 361 | 2.05e29 | 1.95e27 | 1.1e27 | 1.60 | 0.41 | 0.68/0.67 | 0.67 | 6.8–9.6e8 | 1.1e23 | 2.2e24 | 3 | 无 |
| 8 | `v12_boss_ancestor_08_xue` | 诡异始祖·胥厄 | 362 | 2.4e29 | 2.22e27 | 1.25e27 | 1.62 | 0.42 | 0.68/0.68 | 0.67 | 7.0–9.8e8 | 1.2e23 | 2.4e24 | 3 | 无 |
| 9 | `v12_boss_ancestor_09_chaoji` | 诡异始祖·晁寂 | 363 | 2.8e29 | 2.5e27 | 1.4e27 | 1.64 | 0.42 | 0.69/0.68 | 0.68 | 7.5–9.9e8 | 1.4e23 | 2.6e24 | 3 | 无 |
| 10 | `v12_boss_ancestor_10_kuihuang` | 诡异始祖·夔荒 | 365 | 3.2e29 | 2.8e27 | 1.55e27 | 1.66 | 0.43 | 0.70/0.70 | 0.68 | 8.0–9.99e8 | 1.8e23 | 3.2e24 | 3 | `eq_v12_t3_ancestor_crown_armor` 35% |

共性：命中 0.99、`respawnSec=3600`（实际 `getEffectiveRespawnSec`=**5400**）、`excludeFromBossCategory=true`、`v12BossCategory='v12_ancestor'`、`targetOrder=10`（`evaluateV12CombatMechFactor`）、合法挑战权限 **P8**、首压道痕各 1 点（合计 10）。

机制读取位置（逐项判定）：

- `phases`（3 阶段，含命名、锁血 `lockHpAtThreshold`、`shieldHpRatio`、`invulnerableSec`、`onEnterHealRatio`、`skills`）：由通用 `bossPhaseEngine` 读取并生效（`isMultiPhaseMonster` L44、`applyDamageWithPhaseLocks` L218-260、skills L304-320）。
- `v12MechanismTag`：**仅文本**，无任何系统按祖先 ID 读取驱动机制（`combatSystem`/`volume12System` 不存在 ten-ancestor 专属分支）。
- `v11HardMaxHitPct`：仅夔荒 `0.04`，由 `v11CombatBalance.applyV11HardMaxHitCap` 通用读取（单击上限 4% MaxHP）。
- 结论：**10/10 仅有基础数值 + 共享（通用）三阶段机制；无独立战斗机制；存在未被运行时读取的机制文本；无历史机制残留。**

---

## 6. 十祖复生状态机

机读：`04-ancestor-revival-state-machine.json`。生产系统**不存在四个独立枚举值**，由 `v12.ancestorsTracker[id] = {suppressedCount, revivalObservedCount, permanentlyTerminated}` 组合映射：

| 任务书状态 | 真实字段表达 |
| --- | --- |
| 未击败 | 无记录 / `suppressedCount===0` 且 `permanentlyTerminated===false` |
| 暂时击败 | `suppressedCount>=1` 且 `permanentlyTerminated===false`（另有 `v12AncestorVictoryEvents` 事件 + `defeatedBosses` + `codexKills` 交叉验证） |
| 复生 | `revivalObservedCount>=1`（每次非终止态认证击杀 +1，上限 `suppressedCount`）；实际重聚表现为通用 Boss 刷新 `bossRespawns[id]=now+5400s` |
| 永久击杀 | `permanentlyTerminated===true`（仅当 `isV12TrueAncestorTerminationEvidenceValid` 为真，于 `recordV12CombatVictory` 或 `resolveVolume12Ending(shatter_origin)` 写入） |

权威函数与写入点：`recordV12CombatVictory`（7312-7405）、`isV12TrueAncestorTerminationEvidenceValid`（7287-7305）、`resolveVolume12Ending`（8413-8425）、`sanitizeV12AltarAndAncestors`（2014-2247）、`resolveVerifiedV12AncestorVictoryEvents`（1988-2013）。

验证结论：

- 普通击败与永久击杀**独立**（`defeatedBosses` vs `permanentlyTerminated`）。
- `v12_boss_ancestor_remnant_shadow`（残力道影）与十殿亲随**不写入**十祖账本：`sanitizeV12AncestorVictoryEvents` 仅接受 `VOLUME12_ANCESTOR_BOSS_IDS`；`recordV12CombatVictory` 仅对 10 祖 ID 写 `ancestorsTracker`。
- C03/C04 有限复生（`state.combat.c03Revival` / `c04Mech`，战斗内状态）与十祖高原复生（`ancestorsTracker` + Boss 刷新）**不混淆**。
- 无独立复生计时/复生瞬间/复生事件/复生预告字段 → 状态机在体验层面仅有弱表达（GAP-P1-02）。

---

## 7. 祭坛护法生产状态

机读：`03-altar-boss-production-inventory.json`。

- `v12_boss_anlan_altar_protector`（祭道·安澜（祭坛护法）），Lv350，HP 2.1e27，ATK 2.85e25，DEF 1.6e25，攻速 1.48，闪避 0.36，忽视防/闪 0.62/0.62，暴击减伤 0.62，`respawnSec=2400`（实际 3600），铜钱 1.8–2.6e8，经验 7e21，修为 1.4e23，掉落 `mat_v12_primordial_l2_sample` 100% ×3–5，`phases` 无，权限 **P7**。
- 与外围两位安澜（`v12_boss_anlan_xiandi` / `v12_boss_anlan_jidao`）为**独立 ID**；**不继承**外围安澜机制（`V12_C03_ANLAN_IDS` 不含护法）；**无独立祭坛机制**；**不影响祭坛本源节点**；是 P8 升级（`altarProtectorCleared`）、C09、`q_v12_ch7_01` 的必要条件之一，不直接是终局 P10 条件。
- 运行接线：`recordV12CombatVictory` 7356-7359 写 `anlanState.altarProtectorCleared` 与 `flag_v12_altar_anlan_cleared`；`evaluateV12CombatMechFactor` targetOrder=8。

---

## 8. 高原意识本体生产状态

- `v12_boss_plateau_consciousness`（高原意识（原初终极祭坛）），Lv370，HP 3.6e29，ATK 2.2e27，DEF 1.8e27，攻速 1.50，闪避 0.35，忽视防/闪 0.70/0.70，暴击减伤 0.70，`respawnSec=3600`（实际 5400），铜钱 9.0–9.999e8，经验 2.5e23，修为 5e24，掉落 `mat_v12_primordial_l2_sample` 100% ×5–8；`bossCategory='jidao'`；**4 阶段**（阈值 1.0 / 0.72 / 0.42 / 0.18，含锁血、护盾 14%/16%/18%、无敌 0.8/0.8/1.0s、入场回血 4%/5%/6%、4 个技能）。
- 是真实战斗对象、有独立生命值；环境 Boss 状态；**不参与始祖复生**；**主动修复祭坛**（窗口闭合：未毁节点 +10%HP、+15% 护盾、8%/6% 反击、本源回 99.9% 减伤）；参与破源窗口；**独立 4 阶段**。
- 免疫/护盾/回血/乘区：非破源窗口所有伤害 ×0.001（`combatSystem` 1224-1232）；阶段护盾/回血由通用引擎处理；**必须终局操作（破源窗口+4 节点全毁）才可合法击败**；不可用普通战斗入口（`startCombatActivity` 190-215 强制校验 + `checkBossAvailability`）；online-only，离线禁止。
- 与 XII-21 深渊意识投影（`v12_boss_core_consciousness_echo`）**状态隔离**：ID 不同、C04 机制集合不同、终局 P10 仅要求 m21 节点而非投影击杀。

---

## 9. 四个祭坛本源节点

机读：`06-primordial-source-node-inventory.json`。生产**未分配独立 ID/名称**，仅以索引 0..3 存在：`altarFinalBattle.nodesRemaining[i]`、`nodeHp[i]`、`nodeWindowExtended[i]`；单节点 HP `9.0e28`（合计 3.6e29）；无独立奖励；摧毁顺序任意；不重复。

- 摧毁：`attackAltarSourceNode(state, i, rawDamage)`；窗口开 → ×1.18（刹那锚源印）或 ×1；窗口关 → ×0.001；摧毁时窗口 +6s（每节点一次，上限 55s）；4/4 摧毁 → `flag_v12_altar_origin_shattered`。
- 修复：仅未毁节点在窗口闭合瞬间 +10% MaxHP；**已毁节点绝不复活**。
- 持久化：存于 `v12.altarFinalBattle`，受可写门与不可逆结局锁定约束。实跑（G6）4 枚节点全部击碎并成功进入高原意识合法战斗。

---

## 10. 破源窗口（35s / 20s 等）

常量（`volume12System.ts` 192-200）：`V12_ALTAR_FORCE_WINDOW_SEC=20`、`V12_ALTAR_SAGES_WINDOW_SEC=35`、`NODE_EXTEND=6`、`WINDOW_MAX=55`、`SAGE_REOPEN=18`、`SAGE_REOPEN_MAX_USES=2`、`SAGE_REOPEN_COOLDOWN=12`、`CLOSE_COOLDOWN_FLOOR=5`、`NODE_MAX_HP=9.0e28`。

- 开启条件：`triggerAltarFinalBattle` 成功（P10 + C01–C10 + 10 祖压制 + 解锁并在 XII-24 + 非不可逆）；**窗口长度取 20s/35s 需 `studiedOk && crackedOk`**（`plateauConsciousnessStudied`+`flag_v12_plateau_consciousness_studied`，`revivalMechanismCracked`+`flag_v12_revival_mechanism_cracked|flag_v12_revival_research_done`）；否则窗口为 0（仍可触发，但节点伤害 0.1%）。
- 关闭条件：`advanceAltarBreakWindow` 递减至 ≤0；关闭瞬间：未毁节点 +10%、高原意识 +15% 护盾（≤35%）、`interferenceBlocked=false`、对玩家 8% MaxHP（刹那锚源印 6%）震荡反击（保留 ≥1 HP）、冷却 ≥5s。
- 计时依据：`sourceBreakWindowSec` 减 `dt`（clamp 86400）；`windowLastTickAt`。在线/离线统一计时；**高原意识本体不允许离线**。
- 终局战斗重开：`retreatAltarFinalBattle` 保留研究/战备/节点进度/已用共鸣次数，返回 XII-22（或 M18/M01），可再次 `triggerAltarFinalBattle`。
- 共鸣/装备联动：`insc_cmb_window_anchor`（窗口内节点伤害 +18%，闭合反击 8%→6%）、`insc_cmb_ancestor_counter`（十祖减伤/回血 ×0.85）。
- 历史「破源窗口 HUD 缺口」：**已存在**窗口秒数与「真实伤害 / 99.9% 减伤」状态、节点血条（Volume12View 2775-2830）；缺「窗口闭合次数/高原修复状态」独立指示（GAP-P2-03，降级为 P2）。

---

## 11. 永久破源全部真实条件（逐条读取，共 11 项）

来源：`evaluateV12ShatterOriginReadiness`（`volume12System.ts` 7484-7671）。**实际数量 = 11，与历史报告一致；C11 为复合条件，非凑数。**

| 编号 | 条件 | 真实表达 |
| --- | --- | --- |
| C01 | Mod + R29 + 入卷 | `modActive && realmIndex===29 && v12.enteredAt` |
| C02 | 祭道深耕 | `getCanonicalV12R29StageInfo(state).id === 'r29_jidao_deep'`（order 12） |
| C03 | P10 | `checkV12AltarAuthority(state).ok` |
| C04 | 道痕 150 | `verifiedDaoTraceInsight >= 150` |
| C05 | 意识研究 100% | `consciousnessPct>=100 && plateauConsciousnessStudied && consciousnessInterferenceBlocked && flags(flag_v12_plateau_consciousness_studied, flag_v12_consciousness_interference_blocked)` |
| C06 | 原初研究 100% | `primordialPct >= 100` |
| C07 | 复活研究 100% | `revivalPct>=100 && revivalMechanismCracked && (flag_v12_revival_mechanism_cracked || flag_v12_revival_research_done)` |
| C08 | 十凶 10/10 | `verifiedTenFiends.length >= 10` |
| C09 | 安澜四态 | `anlan.xiandiDefeated && jidaoDefeated && darkMarkObtained && altarProtectorCleared`（均经证据解析） |
| C10 | 六先贤印记 | `verifiedSageMarks.length >= 6` |
| C11 | 十祖+4 节点+高原意识 | `verifiedSuppressedAncestors.length>=10 && allNodesDestroyed(4/4 && flag_v12_altar_origin_shattered) && defeatedBosses 含 plateau_consciousness && battle.tenAncestorsDefeatedInFinal && battle.playerDeliveredFinalShatter` |

另有 `readyForAltarTrigger = C01..C10 && suppressedCount>=10`；`readyForFinalBoss = readyForAltarTrigger && allNodesDestroyed`。

---

## 12. P7 至 P10 权限矩阵

机读：`07-research-authority-matrix.json`。权威函数：`evaluateV12AuthorityTierEvidence`（1642-1928）、`checkV12OperationAuthority`（5852）、`getRequiredV12AuthorityForOperation`（5754）。

| 等级 | 必要条件（逐条） | 解锁效果 |
| --- | --- | --- |
| P7 | XII-20 复活回路节点 + XII-21 意识频谱节点 + `flag_v12_ch6_core_complete` + `flag_v12_revival_research_done`；L1 四节点 + m20 + m21 + `node_v12_m21_deep_vein_cross_verify`；三研究 ≥75/20/60；道痕 ≥103 | 进 XII-22；战护法安澜（P7） |
| P8 | `node_v12_m22_sage_assembly_altar` + `altarProtectorCleared` + 6 先贤印记 + 道痕 ≥120 | 进 XII-23；战十祖（P8） |
| P9 | ≥1 尊始祖实证压制 + 三研究均 ≥75% + 道痕 ≥130 | 进 XII-24 地图（P9）；不足以触发终局战（P10） |
| P10 | 10 祖全部实证压制 + m23/m24 节点 + 三研究均 ≥90% + 道痕 ≥150 | `altar_final` 域全部操作 + 高原意识战斗 |

权限-证据耦合（实跑验证）：低档位若道痕低于门槛会被 `checkV12OperationAuthority` 降级拦截；G1/G2（P7）对十祖返回「权限不足（需 P8）」，G1–G4 对高原意识返回「需 P10」，G5（P10/祭道稳固）被 C02 阻断，G6 合法。

---

## 13. 三条研究轨道

- 轨道：`consciousnessPct` / `primordialPct` / `revivalPct`（各 0–100）。
- 自然来源 22 项、主动研究动作 7 项（`VOLUME12_RESEARCH_NATURAL_SOURCES` / `VOLUME12_RESEARCH_MATERIAL_ACTIONS`）；来源合计：意识 自然 95 + 主动 5；原初 自然 20 + 主动 80；复活 自然 110 + 主动 30（自然上限截断 100）。
- 主动研究消耗材料（含 L2，合计 22 份 L2），每次按 `pctGainPerRun` 推进、`maxRuns` 限制；`advanceV12ResearchTrack` 原子扣料、事务 ID 唯一、失败全量回滚。
- 终局区唯一自然研究来源：`res_con_m24_coffin_probe`（consciousness +10，一次性，触发 `node_v12_m24_coffin_ash_probe`）。
- 终局研究增量保留：`retreatAltarFinalBattle` 不改研究；C05–C07 要求全 100%。

---

## 14. 六档真实生产成长面板

方法：真实 `computeDerivedStats` + `evaluateV12PanelMultipliers` + `evaluateV12CombatMechFactor`，输入为合法配置构造的 state（R29 阶段 `r29StageId/r29InternalTier`；9 件生产装备 + 4 词缀 + 强化；权限证据由 `testPrepareV12AuthorityEvidenceUpTo` 注入）。**属「生产函数计算面板 / 合法配置构造测试面板」，非真实完整成长路线重放。** 机读：`08-player-growth-panel-baseline.json`。

| 档位 | 阶段（order） | 权限 | 道痕 | 强化 | M_realm | M_gear | M_sys | M_panel | maxHp | atk | def | 攻速 | 暴击/暴伤 | 命中/闪避 | η_祖（off/def） | η_高原（off/def） |
| --- | --- | --- | -: | -: | -: | -: | -: | -: | ---: | ---: | ---: | -: | --- | --- | --- | --- |
| G1 低成长代表 | 半步祭道五重 (5) | P7 | 103 | +12 | 19 | 12.5 | 1.4224 | 337.82 | 1.2077e29 | 3.531e27 | 1.196e28 | 3.04 | 0.85 / 3.48 | 0.9075 / 0.72 | 0.675 / 1.125 | 0.61 / 1.15 |
| G2 完成核心五图 | 半步祭道八重 (8) | P7 | 110 | +14 | 80 | 12.5 | 1.428 | 1428 | 5.569e29 | 1.628e28 | 5.516e28 | 3.20 | 0.85 / 3.48 | 0.9075 / 0.72 | 0.87 / 1.05 | 0.805 / 1.075 |
| G3 半步祭道后期 | 半步祭道九重 (9) | P8 | 125 | +15 | 128 | 12.5 | 1.6 | 2560 | 1.040e30 | 3.041e28 | 1.030e29 | 3.20 | 0.85 / 3.48 | 0.9075 / 0.72 | 0.965 / 1.025 | 0.9 / 1.05 |
| G4 祭道初期 | 祭道初成 (10) | P9 | 135 | +16 | 190 | 12.5 | 1.608 | 3819 | 1.614e30 | 4.718e28 | 1.598e29 | 3.20 | 0.85 / 3.48 | 0.9075 / 0.72 | 1.03 / 1.0 | 0.965 / 1.025 |
| G5 祭道稳固 | 祭道稳固 (11) | P10 | 150 | +20 | 245 | 12.5 | 1.62 | 4961.25 | 2.419e30 | 7.071e28 | 2.395e29 | 3.20 | 0.85 / 3.48 | 0.9075 / 0.72 | 1.15 / 0.935 | 1.11 / 0.96 |
| G6 祭道高成长 | 祭道深耕 (12) | P10 | 150 | +20 | 300 | 12.5 | 1.62 | 6075 | 2.962e30 | 8.659e28 | 2.933e29 | 3.20 | 0.85 / 3.48 | 0.9075 / 0.72 | 1.19 / 0.91 | 1.15 / 0.935 |

装备（9 槽）：weapon `eq_v12_t3_jidao_origin_sword`、top `eq_v12_t3_ancestor_crown_armor`、cloak `eq_v12_t2_fiends_guard_cloak`、helmet `eq_v12_t2_abyss_gaze_crown`、shoes `eq_v12_t3_void_step_greaves`、belt `eq_v12_t2_samsara_purify_belt`、gloves `eq_v12_t3_primal_shatter_gauntlets`、necklace `eq_v12_t3_celestial_origin_pendant`、ring2 `eq_v12_t2_nether_account_ring`；词缀 `af_atk/af_hp/af_def/af_cd`。

与 C04 差异来源：C04 IMPL-B 固定面板以 `r29Atk≈3.93e14` 注入（隔离溢出），与真实 `computeDerivedStats`（G1 atk 3.531e27）相差约 13 个数量级；G1 与 C04 FINAL「Low」（HP 1.195e29 / ATK 3.495e27 / DEF 1.184e28）基本一致（差异来自 G1 道痕 103 使 M_sys 略升）；本审计未修改任何成长公式。

---

## 15. 72 候选场景战斗基准矩阵

机读：`09-combat-engine-baseline.json`。引擎：生产 `startCombatActivity`（含权限/地图/终局态校验）→ `simulatePeriodicEncounter`（online，seed 20261217，300s 上限），stats 为真实 `computeDerivedStats`。

状态统计：**LEGAL_RUNTIME_TESTED 47 / BLOCKED_BY_AUTHORITY 24 / BLOCKED_BY_TERMINAL_STATE 1 / TIMEOUT 0 / UNVERIFIED 0**；无 NaN、无 Infinity。

| 档位 | 护法安澜 | 十祖（×10） | 高原意识 |
| --- | --- | --- | --- |
| G1 (P7) | 合法：胜 0.4s，HP 100% | 阻断：需 P8 | 阻断：需 P10 |
| G2 (P7) | 合法：胜 0.4s，HP 100% | 阻断：需 P8 | 阻断：需 P10 |
| G3 (P8) | 合法：胜 0.4s | 合法：胜 2.1–23.1s（10/10 胜） | 阻断：需 P10 |
| G4 (P9) | 合法：胜 0.4s | 合法：胜 2.1–23.1s（10/10 胜） | 阻断：需 P10 |
| G5 (P10) | 合法：胜 0.4s | 合法：胜 2.1–23.1s（10/10 胜） | **阻断：C02 需祭道深耕（当前祭道稳固）** |
| G6 (P10) | 合法：胜 0.4s | 合法：胜 2.1–23.1s（10/10 胜） | 合法：胜 3.9s（4 阶段全触发，HP 100%） |

- 十祖 TTK（G3–G6 一致，因阶段锁血）：高阳 4.2s、沧渊 2.1s、墨殊 3.5s、祁烬 2.1–2.5s、桓幽 2.5–3.2s、娄殇 2.1–2.8s、冥衍 2.5–3.2s、胥厄 3.9–4.9s、晁寂 4.6–4.9s、夔荒 23.1s（4% 单击上限所致）。
- 玩家承伤：全部合法场景 `hpRemainingRatio≈1.0`（G3 夔荒 0.9995），无玩家死亡、无 TIMEOUT、无侵蚀累积（测试态 `v12Corruption=0`）。
- 说明：`simulatePeriodicEncounter` 不返回玩家总伤害/总承伤，仅返回耗时、阶段数、HP 极值、Boss 剩余 HP、击杀增量等（已在资产 `limitations` 披露）。

---

## 16. 资源供需及经济

机读：`10-resource-economy-baseline.json`。

- 终局一次性奖励：主线铜钱 120M+200M+500M = **820M**，`pill_v12_pure_lotus_dew ×2`，`eq_v12_t3_ancestor_crown_armor ×1`；道痕 **34**；成就（见 §20，漏发 200M+300 点）。
- 单 Boss 收益：护法 1.8–2.6e8 铜钱 / 7e21 经验 / 1.4e23 修为 / L2 3–5（100%）/ 3600s；十祖单人 5.0e8–9.999e8 铜钱、5e22–1.8e23 经验、1e24–3.2e24 修为，9/10 无掉落，夔荒 35% 装备，5400s；高原意识 9.0–9.999e8 铜钱、2.5e23 经验、5e24 修为、L2 5–8（100%），5400s 但受终局锁定。
- 十祖理论单轮（10 位各 1 次，DERIVED_ESTIMATE）：铜钱中值合计 ≈ 6.91e9、经验 ≈ 1.03e23、修为 ≈ 2.03e24；与 C04 十殿单槽 1h 理论参考（铜钱 1.039e9 / 经验 6.42e22 / 修为 1.286e24）相比，仅一次十祖单轮即达十殿 1h 的约 6.6× 铜钱、1.6× 经验、1.6× 修为，但受 5400s 刷新约束，**不等于挂机时薪**（未实测）。
- L2：总需求 199（突破 177 + 研究 22）；一次性 C03 16 + C04 12 = 28；静态缺口 171（由 C03 三处持续采样 XII-14/15/16 承接）。**终局存在合法 L2 来源**：护法安澜 3–5/3600s（可持续，P7+）、祭坛狂信诡帝 0.4/击杀（可重复）、高原意识 5–8 但仅终局态且 shatter 后不可重复。此前统计未含终局来源 → 需 GPT 裁决是否纳入供给模型（不静默覆盖）。
- 刷新约束：`getEffectiveRespawnSec` boss：base 2400→3600；base 3600→5400。
- 不得将理论周期收益表述为实测挂机时薪（已遵守）。

---

## 17. 34 点终局道痕分配

全卷 150 = 外围/缓冲/核心 116 + 终局 34（与 C03 冻结分配一致）。来源（oneTime:true）：

| 来源 ID | 点数 | 触发 |
| --- | -: | --- |
| `dao_node_m22` | 4 | `node_v12_m22_sage_assembly_altar` |
| `dao_boss_anlan_altar` | 6 | 首破护法安澜 |
| `dao_quest_ch7_01` | 4 | `q_v12_ch7_01_altar_periphery` |
| `dao_node_m23` | 5 | `node_v12_m23_revival_trace_verify` |
| `dao_boss_anc_01`…`dao_boss_anc_10` | 10×1 | 十祖首压各 1 |
| `dao_quest_ch7_02` | 3 | `q_v12_ch7_02_ten_ancestors` |
| `dao_node_m24` | 2 | `node_v12_m24_coffin_ash_probe` |

合计 34；`q_v12_ch7_03` 无道痕；C04 新增道痕 0、新增永久属性 0。

---

## 18. C03 / C04 可复用能力

机读：`12-runtime-reuse-matrix.json`。

- C03：十凶独立机制（`initV12C03MechState` / `tickV12C03CombatMechanics` / `getV12C03BossRuntimeModifiers`，仅 `V12_C03_TEN_FIEND_IDS`）、安澜二阶段（`V12_C03_ANLAN_IDS`，不含护法）、5 类有限复生 + R0–R4（`initV12C03RevivalState`，战斗内，不得写十祖账本）、战前准备、静心调息（`executeV12CalmBreath`，−15/600s，屏蔽离线/战斗/坏结局/XII-24 终局战）、3 处持续 L2 采样、合法奖励账本与补领（`tryTriggerV12C03RewardSettlement` / `claimPendingV12C03Rewards`）。
- C04：十殿十套机制（`initV12C04MechState` / `tickV12C04CombatMechanics`，仅 `V12_C04_TEN_PALACE_IDS`）、万帝镇守使、镇殿仙帝、深渊意识投影、K03/K05/K06/K09/K10 机关（K04 零授予）、古棺研究证据、意识波谱证据、章节挑战、收藏体系（12 遗物/3 成就/2 称号零属性）、战斗 HUD（`getV12C04CombatHudSnapshot`）。
- 复用边界结论：可作为「可选战前优势/机制架构模板」；需隔离的状态为 `state.combat.c03Mech/c03Revival/c04Mech` 与 `v12.ancestorsTracker`；**当前均未参与终局权限**（C01–C11 不引用 C03/C04 收藏/遗物/称号/挑战）；不得把可选收藏转为终局硬锁。未设计任何新始祖机制。

---

## 19. 终局 UI 及操作入口

机读：`13-terminal-ui-inventory.json`。源码：`Volume12View.tsx` 2660-3020、`App.tsx` 4534-4567 / 4627-4650 / 5070-5095。

- 存在：总览卡（终局触发资格、当前结局、只读态、缺失项）、十祖状态格（待迎战/已压制 N 次/复生 M 次/已彻底寂灭）、终局控制面板（窗口秒数 + 双状态、4 节点卡+血条+攻击、先贤共鸣重开、安全撤回、双结局按钮）、11 项条件核验列表（2977+）、P8/P9/P10 权限总览、研究进度。
- 真实按钮/回调：`onTriggerAltarBattle('force'|'sages')`→`triggerAltarFinalBattle`；`onAttackAltarNode(i)`→`attackAltarSourceNode(d,i,derived.atk)`；`onReopenAltarWindow`→`reopenAltarBreakWindowWithSageResonance`；`onRetreatAltarBattle`→`retreatAltarFinalBattle`；`onResolveEnding('shatter_origin')` 带确认弹窗；`onResolveEnding('seal_darkness')` 无弹窗无前置。
- 缺失反馈：无终局专属 CombatView HUD（十祖机制/高原 4 阶段徽标）；无窗口闭合次数/高原修复累计展示；节点攻击无即时窗口倒计时刷新。
- 误导文案：XII-23 `specialResources`「十大始祖独立机制战」、description「普通击杀会触发始祖重聚复活」与实际（无独立机制、仅通用刷新）不一致。
- 未执行浏览器实机冒烟（仅源码 + 既有 SSR 测试推断）。

---

## 20. 双结局及 CONTENT-06 边界

机读：`14-ending-boundary-inventory.json`。运行探针：`ending_probe.mjs`。

- `seal_darkness`：无前置（仅 mod+entered、非不可逆/只读）→ **P0 直接路径仍存在**；无奖励/无成就/无称号；可单向升级 shatter_origin。
- `shatter_origin`：需 `readiness.ready`（C01–C11）；不可逆锁定；统一置 10 祖永久寂灭与 `copperCoffinLordPrereqUnlocked=true`；`flag_v12_ending_shatter_origin` + `flag_v12_copper_coffin_lord_prereq`；`checkAndGrantAchievements()` + `syncVolume12Progress()`。
- 历史问题状态：
  - 暂封黑暗 P0 直接触发：**OPEN**（ending_probe caseA：P7 低成长未达任何 C01–C11 的 state 直接 `ok:true`，`endingHistory=['seal_darkness']`，铜钱 120 不变）；
  - 结局成就奖励漏发：**PARTIALLY_RESOLVED**（成就 ID 已写入 `state.achievements`/`v12.v12Achievements`，但 `grantV12Ach` 不发铜钱/属性点，`checkAndGrantAchievements` 只处理 6 个旧成就 → `ach_v12_true_ending_shatter_origin` 的 200M 铜钱/300 属性点未发放；caseB 探针 `copperDelta=0`、`achievementsHas=false`（手动改结局被归一化回滚，确认无旁路））；
  - 铜棺之主战力及掉落鸿沟：**OPEN**（`special_boss_copper_coffin_lord` HP 3.14e39 / ATK 8.57e36 / DEF 3.95e36 vs G6 atk 8.66e28，单击差约 3.6e10 倍，无法常规击杀）。
- 边界：以上三项属 CONTENT-06 范畴；其中 seal_darkness 直接路径**直接阻塞 CONTENT-05 合法终局战斗前置**，标记为 CONTENT-05 前置约束。本阶段未实施 CONTENT-06。

---

## 21. 内容缺口及问题分级

机读：`15-content-gap-matrix.json`（11 项：P0 1 / P1 2 / P2 5 / P3 2，含 planned 标记）。

| ID | 级别 | 是否计划内 | 描述 |
| --- | :---: | :---: | --- |
| GAP-P0-01 | P0 | 否 | 暂封黑暗可绕过全部终局前置直接结算（CONTENT-05 前置约束） |
| GAP-P1-01 | P2 | 是 | 十大始祖无独立战斗机制（CONTENT-05 计划内） |
| GAP-P1-02 | P1 | 否 | 十祖「高原复生」仅通用 5400s 刷新+计数，无独立复生流程 |
| GAP-P1-03 | P1 | 否 | 真结局成就 200M/300 点奖励未发放 |
| GAP-P2-01 | P2 | 是 | 终局三图各 1 节点、0 支线/机关/隐藏/重复 |
| GAP-P2-02 | P2 | 否 | 终局 Boss 位阶与真实面板严重失配（G3 起 2–23s 击杀）；十祖 9/10 无掉落 |
| GAP-P2-03 | P2 | 否 | 终端 HUD 缺窗口闭合/修复状态与终局战斗专属 HUD |
| GAP-P2-04 | P2 | 否 | 地图文案宣称独立机制/复活流程与实现不符 |
| GAP-P2-05 | P2 | 否 | 高原意识 C02 祭道深耕门槛与 P10 可达性不一致（G5 被阻断） |
| GAP-P3-01 | P3 | 否 | 历史测试基线噪声（继承，未重跑） |
| GAP-P3-02 | P3 | 否 | 文档同步项 |

---

## 22. 实际执行测试

继承基线（历史，**本次未重跑**，不得视作本次结果）：第十二卷 470/470、C04 联合 24/24、跨阶段 97/97、第十一卷 110/111、`npm test` 378/405（27 项历史失败属默认基线）。本阶段零源码改动，按任务书 §23 只运行终局专项。

本次实际执行（均退出码 0）：

| 命令 | 测试数 | 通过 | 失败 | 耗时（约） |
| --- | -: | -: | -: | --- |
| `node --import tsx --test src/game/stage_xii_content_04_final.test.ts`（LF 规范化后） | 4 | 4 | 0 | 3.2s |
| `… stage_xii_batch3_3a4.test.ts` | 26 | 26 | 0 | — |
| `… stage_xii_batch4_b.test.ts` | 15 | 15 | 0 | — |
| `… stage_xii_batch4_c.test.ts` | 8 | 8 | 0 | — |
| `… stage_xii_batch4_d_d.test.ts` | 7 | 7 | 0 | — |
| `… stage_xii_batch4_d_e.test.ts` | 6 | 6 | 0 | — |
| `… stage_xii_content_03_final.test.ts` | 7 | 7 | 0 | — |
| `… stage_xii_content_04_impl_a.test.ts` | 8 | 8 | 0 | 3.3s |
| `… stage_xii_content_04_impl_b.test.ts` | 7 | 7 | 0 | 11.8s |
| `… stage_xii_content_04_impl_c.test.ts` | 5 | 5 | 0 | 6.0s |
| `… stage_xii_content_03_impl_b.test.ts` | 16 | 16 | 0 | — |
| `… stage_xii_content_03_impl_c.test.ts` | 5 | 5 | 0 | — |
| `… stage_xii_batch4_d_d_fix07.test.ts` | 6 | 6 | 0 | — |
| **合计** | **120** | **120** | **0** | — |

审计脚本实跑：`extract.mjs`（完成）、`runtime.mjs`（72 场景，47 合法/24 权限阻断/1 终局态阻断，无 NaN/Inf/TIMEOUT）、`ending_probe.mjs`（完成）、`build_assets.mjs`（16 文件）、`validate_assets.mjs`（15 资产 + progress 全部 PASS，0 失败）。

---

## 23. 机器可读资产清单

目录：`docs/design/volume12/content05/baseline/`（全部通过 JSON 解析与字段校验）：

1. `01-map-production-inventory.json`
2. `02-ancestor-production-inventory.json`
3. `03-altar-boss-production-inventory.json`
4. `04-ancestor-revival-state-machine.json`
5. `05-altar-terminal-state-machine.json`
6. `06-primordial-source-node-inventory.json`
7. `07-research-authority-matrix.json`
8. `08-player-growth-panel-baseline.json`
9. `09-combat-engine-baseline.json`
10. `10-resource-economy-baseline.json`
11. `11-progression-dependency-graph.json`
12. `12-runtime-reuse-matrix.json`
13. `13-terminal-ui-inventory.json`
14. `14-ending-boundary-inventory.json`
15. `15-content-gap-matrix.json`
- `audit-progress.json`（检查点）
- `_raw/`（原始提取与运行输出：maps / monsters / dao / research / achievements / panels / combat，验证中间产物）

脚本：`tools/audit-xii-content05/{extract,runtime,ending_probe,build_assets,validate_assets}.mjs`。

每份资产含 `schemaVersion / stage / productionCommit / sources / verificationMethod / records / limitations`，未验证字段为 `null` 并说明原因；无空占位资产。

---

## 24. DESIGN-01 建议继承条件

1. **终局流程前置先冻结**：明确 seal_darkness 是否必须以「已触发终局战 / 已击碎 ≥1 节点 / 已在线击败高原意识」为前置，并补确认弹窗与后端 Fail-Closed（否则 CONTENT-05 设计的终局玩法可被 UI 一步跳过）。
2. **十祖独立机制建立在现有共享阶段之上**：保留 `phases`（3 阶段锁血/护盾/技能）作为基础骨架，新增按祖先 ID 的分支容器（参照 C03/C04 的 init/tick 结构），不得改动 `battlePhaseEngine` 通用语义。
3. **复生与永久击杀分离设计**：沿用 `ancestorsTracker` 四态字段含义（suppressedCount / revivalObservedCount / permanentlyTerminated）+ `v12AncestorVictoryEvents`；若新增独立复生流程，必须新增字段并保持 Fail-Closed 与旧档归一化（sanitizeV12AltarAndAncestors）。
4. **不引入新硬锁**：C01–C11 之外的遗物/称号/章节挑战/隐藏事件只能作可选内容或可选战前优势。
5. **4 枚本源节点需分配独立 ID/名称/个体差异**（当前仅索引 0..3），并保持「窗口关闭只修未毁节点、已毁不复活」规则。
6. **窗口数值以生产常量为基线**（20/35/18×2/6/55/5/12/2），新增机制不得改变 `sourceBreakWindowSec` 单一权威。
7. **数值平衡交由 BALANCE**：终局 Boss 当前在真实面板下 2–23s 被击杀（除夔荒 4% 单击上限 23.1s）；十祖 9/10 无掉落；C02 与 P10 门槛不一致（GAP-P2-02/P2-05）需在 DESIGN/BALANCE 冻结。
8. **成就/奖励补发**：建议在 CONTENT-06（或 DESIGN-01 前置修正）处理 `ach_v12_true_ending_shatter_origin` 200M+300 点的结算，沿用 `checkAndGrantAchievements` 的铜钱+属性点发放路径或扩展 v12 成就结算器。
9. **保留古地府独立与三研究/道痕守恒**：199 L2 与 150 道痕、0.85 抗蚀、60/100 侵蚀、Schema 9、六槽位等冻结参数不得在 CONTENT-05 实施中变更。

---

## 25. 未验证事项及限制

- 未执行浏览器实机冒烟（未启动 Chromium；UI 结论来自源码读取与既有 SSR 测试）。
- 未重放「核心五图 → 祭道境」完整玩家成长路线；G1–G6 为生产函数计算面板 + 合法配置构造输入 + 夹具权限证据。
- 未逐级核算强化资源成本、词缀来源与装备获取路径的完整经济链。
- 未重跑全部 470 项第十二卷测试与 `npm test`（零源码改动，按任务书不强制）；未列出的 27 项历史失败仍按继承基线记录。
- 离线战斗结算边界（offlineSystem）未逐场景复跑；终局高原意识为 online-only，已由源码确认。
- `simulatePeriodicEncounter` 不返回玩家总伤害/总承伤；`09` 资产以返回字段记录，未做额外插桩（避免修改生产引擎）。
- 结局奖励探针 caseB 中手动改写结局后被归一化回滚，奖励漏发结论主要依据 `grantV12Ach` 源码与成就定义字段（SOURCE_VERIFIED）。

---

## 附：最终必须回答的问题

1. **当前终局已经实现了什么？** 三图注册与权限门槛、十条主线节点式任务、护法安澜（P7）、十祖（P8，通用三阶段）、高原意识（P10，4 阶段+终局门控）、4 枚本源节点与破源窗口（20/35/18×2/6/55s）、11 项永久破源条件、双结局与铜棺前置、十祖账本与永久寂灭标志、终局面板与结局确认弹窗、34 点终局道痕与 L2 掉落。
2. **哪些机制已存在但缺玩法内容？** 终局独立战斗态/破源窗口/节点/窗口闭合反制/先贤共鸣重开/复生计数器/永久击杀标志均已存在，但四节点无差异化、十祖无独立机制、复生无体验流程、终局三图探索面近乎空白。
3. **哪些配置尚未被运行时读取？** 10 祖 `v12MechanismTag`（纯文本）、三图 `specialResources/flavorText/regionTheme`；`windowCloseCounterCount` 未被 UI 读取。
4. **十大始祖当前是否存在真正独立的战斗机制？** **不存在。** 仅有共享的通用三阶段（phases+skills）与文本标签；夔荒额外复用通用 4% 单击上限。
5. **合法玩家成长到祭道境后具备怎样的实际战力？** G1 atk 3.531e27/def 1.196e28/hp 1.208e29；G3 3.041e28/1.030e29/1.040e30；G5 7.071e28/2.395e29/2.419e30；G6 8.659e28/2.933e29/2.962e30（攻速 3.04–3.20，暴击 0.85，暴伤 3.48，命中 0.9075，闪避 0.72）。
6. **当前终局 Boss 是否存在明显战力鸿沟？** 存在（反向）：Boss 相对真实面板过弱——护法 0.4s，十祖 2.1–4.9s（夔荒 23.1s），高原意识 3.9s；玩家几乎无伤。另铜棺之主 3.14e39 HP 远高于 G6 能力，属 CONTENT-06 鸿沟。
7. **永久破源的真实生产调用链是什么？** `triggerAltarFinalBattle` → `advanceAltarBreakWindow`（计时/闭合反制）→ `attackAltarSourceNode`×4（+`reopenAltarBreakWindowWithSageResonance`）→ `startCombatActivity(M24, plateau)` + `combatFrame` 击败高原意识 → `recordV12CombatVictory` 写 `tenAncestorsDefeatedInFinal/playerDeliveredFinalShatter` → `resolveVolume12Ending('shatter_origin')`（校验 `evaluateV12ShatterOriginReadiness` 11 项 → 置 10 祖 `permanentlyTerminated` & `ancestorsTerminated` & 铜棺前置）→ `syncVolume12Progress`（成就记录）。
8. **CONTENT-05 应建立在哪些现有能力之上？** 现成权限/证据体系（P7–P10）、道痕与三研究引擎、`bossPhaseEngine` 通用阶段、十祖账本与 Fail-Closed 归一化、终局状态机与窗口常量、成就/称号零属性框架、C03/C04 的 init/tick 机制容器与 HUD 模式、`getV12EndgameOverview` UI 数据源。
9. **哪些事项应留到 CONTENT-06？** seal_darkness 前置与确认、结局成就奖励补发、铜棺之主战力/掉落平衡与挑战内容、终局后纪念体系、P0 直接路径的最终处置（但其前置冻结建议在 CONTENT-05 DESIGN 前完成）。
