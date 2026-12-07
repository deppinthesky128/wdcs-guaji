# Stage XII-BATCH3-3A3-1｜离线终局防绕过与十祖三态解耦整改交付报告

## 一、固定工程基线与范围声明

- **项目仓库**：`deppinthesky128/wdcs-guaji`
- **固定上游基线分支**：`test/xii-batch3-3a2-r2`
- **固定上游基线 SHA**：`7ed646cf9939a4f56cba76d2b8998ab8c41e391f`
- **前序交付报告**：[Stage-XII-BATCH3-3A2-R2.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A2-R2.md)
- **本阶段实施分支**：`test/xii-batch3-3a3-1`（直接自 `7ed646cf9939a4f56cba76d2b8998ab8c41e391f` 创建；最终提交 SHA 随本次分支推送同步生成并在交付汇总中给出）
- **严格禁止与冻结项遵守确认**：
  - 未修改、未合并、未推送 `main`；
  - 未覆盖或修改任何历史报告与既有脏 CSV（`STAGE18_*.csv`）；
  - 未删除、跳过或弱化任何历史测试；
  - 严守全部冻结规则：未提前实施 `3A3-2` 完整祭坛 11 条件校验器，未改变结局三分支解锁规则与铜棺主 OR 解锁规则，`REALMS.length === 30`、`realmIndex === 29`、R29 内部 13 阶、P0–P10 门槛、道痕上限 150、三研究阈值 75/85/90、研究交易账本与 V11/V12/Schema9/WDCS1/6 槽位边界完全不变。

---

## 二、问题对应修复文件与证据矩阵

### 2.1 P1 / P2 缺陷对应映射

| 问题编号 | 问题摘要 | 修复文件 | 核心措施与测试证据 |
|---|---|---|---|
| **P1-03** | 离线终局 Boss 可绕过主动击杀 | [volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts)<br>[offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)<br>[bossPhaseEngine.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts)<br>[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) | 新增 [`isV12OnlineOnlyEndgameTarget`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L117-L127) 判定（锁定 `xii_m24_primordial_ultimate_altar` 与 `v12_boss_plateau_consciousness`）；[`calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L96) 无条件忽略 `altarFinalBattle.active` 状态强行阻断离线模拟、清空 `activity` 与残留 `combat.monsterHp/activeMonsterId`（杜绝离线与恢复首帧残留击杀）；[`simulateOfflineMultiPhaseBossEncounter`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L244) 入口同样 Fail-Closed 返回未胜出；[`startCombatActivity`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L256) 与 [`tickCombat`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L401) 阻断跨图目标锁定与自动刷怪池召出。<br>**测试证据**：`3A3-1-01` ~ `3A3-1-06`、`3A3-1-19` |
| **P1-02** | 十祖三态混淆与四节点破防伪造永久终止 | [volume12System.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) | 1. 移除 [`attackAltarSourceNode`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3264) 对 `battle.ancestorsTerminated = true` 及自动生成 `ancestorsTracker[aid]` / 全部写为 `permanentlyTerminated = true` 的逻辑；<br>2. 新增 [`sanitizeV12AltarAndAncestors`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1141) 统一服务于 [`cloneVolume12State`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1268) 与 [`reconcileV12AuthorityProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L2011)：无对应 `defeatedBosses` 的始祖压制、复活观察与永久终止记录一律清零；仅凭布尔 `defeatedBosses`（无 `codex.monsters` 多次击败佐证）的 `suppressedCount` 严格保守收敛；无世界/战斗实证支撑的 `ancestorsTerminated`、`tenAncestorsDefeatedInFinal`、`playerDeliveredFinalShatter` 全部清除；<br>3. [`recordV12CombatVictory`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3134) 普通击杀/多次击杀仅记录压制与复活观察，满足全量终局真实证据前绝不置 `permanentlyTerminated = true`；在 [`resolveVolume12Ending`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3316) 对 `ancestorsTerminated` 的附带置位亦增设真实终局前提校验（不改变任何结局解锁判定条件）。<br>**测试证据**：`3A3-1-07` ~ `3A3-1-14`、`stage_xii_map_01` Test 8/10 |
| **P2-02** | 始祖击杀错误更新侵蚀时间戳 | [volume12System.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) | 移除 [`recordV12CombatVictory`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3134) 内错误执行的 `v12.v12CorruptionLastSettledAt = now`，确保仅真实在线/离线侵蚀结算入口更新侵蚀时间戳。<br>**测试证据**：`3A3-1-17`、`3A3-1-18` |
| **P2-01** | 离线多阶段结算与奖励入口边界 | [offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)<br>[bossPhaseEngine.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts)<br>[volume12System.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)<br>[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) | 在 `offlineSystem.ts` 批量 `recordV12CombatVictory` 奖励循环加设 `!isV12OnlineOnlyEndgameTarget(...)` 纵深防护；`recordV12CombatVictory` 入口补充 `codex.monsters[monsterId] >= 1` 与终局目标本土判定，并阻断无真实战斗击杀叠加的 `suppressedCount` 重复刷次；保留十凶、安澜与普通始祖在线/离线正当奖励完全畅通。<br>**测试证据**：`3A3-1-03`、`3A3-1-15` ~ `3A3-1-16`、`3A3-1-19` |

---

## 三、完整变更文件清单

### 3.1 生产代码（5 个文件）

1. [src/game/data/volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts)
2. [src/game/systems/offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)
3. [src/game/systems/bossPhaseEngine.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts)
4. [src/game/systems/combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)
5. [src/game/systems/volume12System.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)

### 3.2 测试与交付文档（3 个文件）

1. [src/game/stage_xii_map_01.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts)（更新 Test 8 与 Test 10 原先编码了“四节点破坏即永终/生成十祖击杀”旧原型行为的两条断言，收紧为 `P1-02` 严格非永终、不伪造断言，其余历史测试零修改）
2. [src/game/stage_xii_batch3_3a3_1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_1.test.ts)（新增 19 项对抗与回归测试：`3A3-1-01` 至 `3A3-1-19`）
3. [docs/reports/Stage-XII-BATCH3-3A3-1.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A3-1.md)（本交付报告）

> **旧测试调整透明说明**：`stage_xii_map_01.test.ts` 的 Test 8（行 363–367）与 Test 10（行 412–426）系 Stage XII-MAP-01 早期原型所写，当时尚未实施三态解耦，直接断言仅凭 `attackAltarSourceNode` 击碎四节点（在未击杀全部十祖且无终局事件下）即自动生成 `ancestorsTracker[aid]` 与 `permanentlyTerminated = true`。该行为正是本阶段需清除的 `P1-02` 核心安全漏洞，故将其更新为断言四节点破坏后 `ancestorsTerminated === false`、不产生无击杀来源的 `suppressedCount` 且全部十祖 `permanentlyTerminated === false`。原有 99.9% 护盾减伤、四节点破坏、`flag_v12_altar_origin_shattered` 及单祖压制+复活计数验证均完整保留且更严格。

---

## 四、专项测试分类清单（严格四分类标注）

按照任务要求，[stage_xii_batch3_3a3_1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a3_1.test.ts) 全部 19 项测试按真实执行形态严格归类如下（绝不混淆）：

| 类别 | 包含测试编号 | 实际调用与证据说明 |
|---|---|---|
| **真实生产集成流程** | `3A3-1-19` | 全程零 `testHelpers`、零直接写库，完全由生产入口驱动：`createInitialGameState` → `toggleModPack` → `enterVolume12` → `startCombatActivity` + `advanceGame` 击败魂河守御仙帝 → `startCombatActivity` + `calculateAndApplyOfflineProgress` 合法离线击杀 → XII-24 未解锁阻断与 `calculateAndApplyOfflineProgress` 终局拦截 → `serializeGameStateToJson` / `parseSaveJson` 往返验证。 |
| **生产函数调用但使用测试夹具** | `3A3-1-01`, `3A3-1-02`, `3A3-1-03`, `3A3-1-04`, `3A3-1-05`, `3A3-1-06`, `3A3-1-07`, `3A3-1-13`, `3A3-1-14`, `3A3-1-15`, `3A3-1-16` | 使用测试夹具 `testPrepareV12AuthorityEvidenceUpTo` 与顶级测试配装构建合规前置境界/权限与战力环境，随后经真实生产入口 `startCombatActivity`、`advanceGame`、`tickCombat`、`calculateAndApplyOfflineProgress`、`simulateOfflineMultiPhaseBossEncounter`、`triggerAltarFinalBattle`、`attackAltarSourceNode` 验证离线阻断、恢复首帧、24h 上限、四节点不永终、始祖单/多次压制及普通 Boss 在线/离线合法奖励。 |
| **直接构造状态的单元测试** | `3A3-1-08`, `3A3-1-09`, `3A3-1-10`, `3A3-1-11`, `3A3-1-17`, `3A3-1-18` | 直接在内存构造伪造 `ancestorsTracker`（`suppressedCount=99`、合法 ID 混合、虚假 `permanentlyTerminated`/`tenAncestorsDefeatedInFinal`）或越权 `authorityLevel = 'P10'`、固定 `v12CorruptionLastSettledAt`，校验 `resolveVerifiedV12AuthorityEvidence`、`cloneVolume12State`（含二次克隆不回弹）、`reconcileV12AuthorityProgress`、`recordV12CombatVictory` 与 `settleV12CorruptionExposure` / `advanceGame` 各自独立职责与时间戳隔离。 |
| **存档往返测试** | `3A3-1-12`（并含 `3A3-1-13`/`3A3-1-19` 往返片段） | 直接向未解析 JSON 注入伪造 `ancestorsTracker[anc5]` 与虚假 `ancestorsTerminated`/`tenAncestorsDefeatedInFinal`，经 `parseSaveJson` → `exportEncryptedSave` / `importEncryptedSave` (`WDCS1`) → `toggleModPack(false -> true)` 全链路验证伪造持续清除且既有 `anc0` 实证击杀完整保留。 |

---

## 五、全量实测命令与基线对比结果

| 检查项目 | 执行命令 | 实测结果 |
|---|---|---|
| 生产源码零测试夹具检查 | `! rg -n "testHelpers\|v12TestHelpers" src/components src/App.tsx src/game/systems src/game/data` | 退出码 `0`（生产代码零导入测试夹具） |
| TypeScript 编译检查 | `npm run lint` (`tsc --noEmit`) | 退出码 `0`（零类型错误） |
| 前端生产构建 | `npx vite build` | 退出码 `0`（构建成功） |
| 3A3-1 专项对抗套件 | `npx tsx --test src/game/stage_xii_batch3_3a3_1.test.ts` | `1` 套件、`19` 项测试：`19` 通过、`0` 失败 |
| 第十二卷全系列 10 个套件 | `npx tsx --test src/game/stage_xii_*.test.ts` | `10` 个套件、`99` 项测试：`99` 通过、`0` 失败 |
| 第十一卷专项回归组 | `npx tsx --test src/game/stage_xi17_*.test.ts` | `16` 个套件、`111` 项测试：`111` 通过、`0` 失败 |
| 全仓 `npm test` 基线对比 | `npm test` | 总计 `405` 项：`378` 通过、`27` 失败 |

### 5.1 全仓 `npm test` 27 项失败与上游基线 `7ed646cf` 一一对照

本次全仓 `npm test` 出现的 `27` 项失败与上游固定基线 `7ed646cf` 完全一致，**零新增回归**，逐项如下：
1. `engine.test.ts:243`（Ascension Gear Chain 4 boss marrow drop）
2. `stage18Audit.test.ts`：`Stage 18.1 Test 7`、`Stage 18.2 Test 9`、`Stage 18.2 Test 10`、`Stage 18.2 Test 11`（4 项）
3. `stage18_3a.test.ts`：`P1 Test 4`（1 项）
4. `stage18_3b1.test.ts`：`B1-1 Test 3`、`B1-2 Test 4`、`B1-2 Test 5`、`B1-2 Test 6`、`Supplement Test 7`（5 项）
5. `stage18_3b1_v2.test.ts`：`Task C`、`Task D`、`Tasks F & G`、`Tasks H & I`（4 项）
6. `stage18_3b1_v2_1.test.ts`：`V2.1 Matrix + R00 Wall`（1 项）
7. `stage18_3b1_v2_1_r1.test.ts`：`R1-LEDGER-01 & 02`（1 项）
8. `stage18_3b3_2_pet_curve_catchup.test.ts`：`B32-PARITY-01`（1 项）
9. `stage18_3b3_3_pet_scale_model_b.test.ts`：`B33-T8`（1 项）
10. `stage18_3b3_4_pet_special_rewards.test.ts`：`B34-T4`、`B34-T5 & T6`（2 项）
11. `stage18_3b3_5_final_acceptance.test.ts`：`B35-PHASE5`、`B35-PHASE6`（2 项）
12. `stage18_3b3_5_r1_1_evidence_audit.test.ts`：`B35-R1.1-01`（1 项）
13. `stage18_3b3_5_r1_real_progression.test.ts`：`B35-R1-03`（1 项）
14. `stage18_3b3_5_r2_realm_breakthrough.test.ts`：`B35-R2-04`（1 项）
15. `stage18_7_r4_current_realm_breakthrough.test.ts`：`R4-GATE-06`（1 项）

---

## 六、验收自评结论

- **验收等级**：**PASS**
- **结论依据**：
  - `P1-03`、`P1-02`、`P2-02`、`P2-01` 全部落实于生产结算与校准入口，无新增 P0/P1；
  - 真实生产链路、测试夹具辅助链路、构造态单元测试及 JSON/WDCS1/Mod OFF→ON 存档往返对抗测试 `19 / 19` 通过，第十二卷全系列 `99 / 99` 与第十一卷 `111 / 111` 全部通过，`npm run lint` 与 `npx vite build` 通过，全仓 `npm test` 零新增失败；
  - 本阶段停止于 `test/xii-batch3-3a3-1`，未顺带实施 `3A3-2`（完整祭坛 11 条件/结局迁移）与铜棺主解锁扩展，等待独立审计。
