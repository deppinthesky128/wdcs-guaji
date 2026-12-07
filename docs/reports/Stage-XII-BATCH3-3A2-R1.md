# Stage XII-BATCH3-3A2-R1｜P0–P10 权限证据真实性与存档防伪整改交付报告

## 一、固定基线与分支保护说明

- **项目仓库**：`https://github.com/deppinthesky128/wdcs-guaji`
- **固定上游源码基线**：`test/xii-batch3-3a2 @ f999094d4ef80857b182a9eb483f5b027a1c927a`
- **本阶段整改分支**：`test/xii-batch3-3a2-r1`（直接自 `f999094d4ef80857b182a9eb483f5b027a1c927a` 创建）
- **保护与范围约束**：
  - 未修改、未合并 `main`；
  - 未覆盖或修改历史报告 `docs/reports/Stage-XII-BATCH3-3A2.md`；
  - 未触碰、未暂存任何工作区既有脏 CSV 或无关报告文件；
  - 冻结约束全部保持不变：`P0–P10` 权限规格与 `+1` 单向状态机、`setV12AuthorityLevel` 生产封锁、`M_realm(300) × M_gear(12.5) × M_sys(1.62) <= 6075.0`、`V11` 固定基准快照、`η_mech` 机制隔离、`v12ScalingSystem` 兼容（`H02-01`）、`REALMS.length === 30` / `realmIndex === 29`、Schema 9 / WDCS1 / 6 槽位及 Mod 默认关闭与冻结规则。

---

## 二、实际变更文件清单

### 2.1 生产代码（5 个文件）

| 文件路径 | 变更内容 |
|---|---|
| [volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts) | 新增 `VOLUME12_SAGE_MARK_EVIDENCE_SPECS`（映射 6 位圣贤印记、剧情旗标与源起节点）、`VOLUME12_ANCESTOR_BOSS_ID_SET` 始祖 ID 白名单；扩展 `Volume12AnlanEvidenceContext` 增加 `solvedPuzzleIds`、`claimedQuestIds`、`codexMonsterKills`。 |
| [volume12System.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts) | 新增 `isV12WorldTriggerVerified`、`computeCorroboratedLegacyResearchSummary` 与核心验证器 `resolveVerifiedV12AuthorityEvidence`（零循环校验）；更新 `evaluateV12AuthorityTierEvidence`、`checkV12R29InternalBreakthrough`、`getV12ResearchActionStatus` 消费实证结果；在 `cloneVolume12State` 与 `reconcileV12AuthorityProgress` 中裁剪伪造台账、约束始祖三态与 `ancestorsTracker` 键白名单、保守迁移合法旧档；在 `recordV12CombatVictory` 增加 `defeatedBosses` 与高原实体双校验；在 `syncVolume12Progress` 为圣贤印记补录加注双条件校验，在 `attemptV12R29InternalBreakthrough` 入口增加 `reconcileV12AuthorityProgress` 即时校准。 |
| [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) | 向 `cloneVolume12State` 透传 `solvedPuzzleIds`、`claimedQuestIds` 与 `codexMonsterKills` 外部世界实证上下文。 |
| [modSaveMigration.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts) | 在 Mod Schema 迁移与 Mod 存档桶归档/恢复时向 `cloneVolume12State` 透传完整世界实证上下文。 |
| [characterAppearanceSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts) | 在 Mod 停用/启用及外观快照恢复链路向 `cloneVolume12State` 透传 `solvedPuzzleIds`、`claimedQuestIds` 与 `codexMonsterKills`。 |

### 2.2 测试与交付文档（8 个文件）

| 文件路径 | 变更类型 | 变更内容 |
|---|---|---|
| [v12TestHelpers.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/testHelpers/v12TestHelpers.ts) | 修改（仅测试夹具） | 新增 `testRecordV12CombatVictory`（先写入合法 `defeatedBosses`/`codex` 再调 `recordV12CombatVictory`）；升级 `testPrepareV12AuthorityEvidenceUpTo` 在 `P1–P10` 逐级写入完整非循环实证上下文并保持总道痕在 `P10` 准确闭合为 `150`（未向任何生产文件导入）。 |
| [stage_xii_map_01.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts) | 修改（夹具适配） | Test 5、9、10 中模拟战斗胜利的 `recordV12CombatVictory` 调用改为 `testRecordV12CombatVictory`。 |
| [stage_xii_realm_implement_01_b2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_realm_implement_01_b2.test.ts) | 修改（夹具适配） | `B2-TEST-01` 在 `r29_jidao_steady` 突破前通过 `testRecordV12CombatVictory` 与 `m01`/`m23` 道痕记录补齐真实始祖击杀与 `>= 140` 实证道痕。 |
| [stage_xii_realm_harden_01.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_realm_harden_01.test.ts) | 修改（夹具适配） | `H03-01` 补齐 `defeatedBosses` 十凶前置；`H01-02` 在验证 `node_v12_m01_ferry_anomaly` 定时奖励前清除该节点已完成标记以便计时流程正常启动。 |
| [stage_xii_batch3_3a1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a1.test.ts) | 修改（夹具适配） | `3A1-A/B/D/R1-04` 模拟 Boss 战斗调用切至 `testRecordV12CombatVictory`；`3A1-A` 将 `dao_node_m24` 调整到古地府探索与真实耗材研究解锁 `P9` 之后执行；`3A1-R1-02` 增加单独伪造调用 `recordV12CombatVictory` 被拒断言。 |
| [stage_xii_batch3_3a2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a2.test.ts) | 修改（夹具适配） | `3A2-A-01` 写入真实一至三篇节点与 `recordV12DaoTraceSource` 记录；`3A2-B-01` 全流程 Boss 结算改经 `testRecordV12CombatVictory`。 |
| [stage_xii_batch3_3a2_r1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a2_r1.test.ts) | 新增 | 专门覆盖 3A2-R1 全部 12 项反伪造与实证回归场景（`3A2-R1-01` 至 `3A2-R1-12`）。 |
| [Stage-XII-BATCH3-3A2-R1.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-BATCH3-3A2-R1.md) | 新增 | 本整改交付报告。 |

---

## 三、四大证据字段真实性核验设计

核心实现位于 `resolveVerifiedV12AuthorityEvidence(input)`（`src/game/systems/volume12System.ts`），所有权能等级计算、R29 突破检查、研究动作解锁检查与存档校准均直接读取其可信输出，而非轻信原始 `Volume12State` 字段：

1. **十凶击败记录（`tenFiendsDefeated`）**
   - 仅当十凶 ID 同时存在于 `VOLUME12_TEN_FIEND_IDS` 合法白名单与可信 `defeatedBosses` 战斗首杀列表中时，才计入 `verifiedTenFiends`（用于 `P4`/`P5` 及 R29 半步祭道四至六重）。
   - `recordV12CombatVictory(state, monsterId)` 新增入口门禁：必须是 `VOLUME12_MONSTERS[monsterId]?.isV12PlateauEntity` 且 `(state.defeatedBosses ?? []).includes(monsterId)`；独立伪造调用 `recordV12CombatVictory` 在缺少 `defeatedBosses` 时直接 Fail-Closed 拒绝写入任何安澜/十凶/始祖/道痕/研究奖励。
   - 在线战斗 `combatSystem.ts` 与离线战斗 `offlineSystem.ts` 均会在胜出时先写入 `defeatedBosses` 与 `codex.monsters`，再调用 `recordV12CombatVictory`。

2. **十大始祖压制、观测复生与真死三态分离（`ancestorsTracker`）**
   - `cloneVolume12State` 与 `reconcileV12AuthorityProgress` 过滤非法键（仅保留 `VOLUME12_ANCESTOR_BOSS_ID_SET`），强制约束 `revivalObservedCount <= suppressedCount`。
   - `permanentlyTerminated` 仅当 `flag_v12_altar_origin_shattered` 成立且终极祭坛四节点已破、`ancestorsTerminated === true` 时才予以保留；此前一律强制为 `false`。
   - `verifiedSuppressedAncestors` 仅统计 `suppressedCount >= 1` 且对应始祖 ID 确实存在于 `defeatedBosses` 中的个体（用于 `P9`/`P10` 与祭道三阶段突破），伪造 `revivalObservedCount` 或 `permanentlyTerminated` 无法影响权能与突破判断。

3. **六位圣贤印记（`sageMarks`）**
   - 建立 `VOLUME12_SAGE_MARK_EVIDENCE_SPECS` 映射表，逐一绑定 6 个合法印记标签、对应剧情旗标 `flag_v12_sage_*_mark` 与源起节点 `node_v12_m02/m06/m09/m12/m13`。
   - `verifiedSageMarks` 要求**印记标签 + 对应旗标 + 对应源起节点三者同真**；`syncVolume12Progress` 自动补录印记亦须旗标与节点双重满足。

4. **道痕（`daoTraceInsight`）与三条原初研究路线（`researchProgress` / `researchActionCounts`）**
   - 取消 `triggerType: 'boss'` 的任何回退字段推导（如禁止用可篡改的 `tenFiendsDefeated` / `ancestorsTracker` 反推 `boss` 触发），`isV12WorldTriggerVerified` 对 `node`、`puzzle`、`quest`、`plot_flag`、`boss` 严格检查世界/战斗真相集合，且无源台账记录不允许作为真实依据。
   - 当传入外部 `evidence` 时，`cloneVolume12State` 与 `reconcileV12AuthorityProgress` 主动剔除所有无世界真相支撑的 `daoTraceSourcesRecorded` 与 `researchSourcesRecorded` 条目。
   - 主动耗材研究计数 `researchActionCounts` 经严格前置权能/前置研究门槛分层核验（如 `act_res_pri_l1_analysis` 须 `P1` 成立、`l2` 须 `P3` 且 `pri >= 30%`、`l2_deep_synthesis`/`final_cut`/`final_synthesis` 须 `P7` 及相应研究/节点前提），未满足前置阶段的伪造次数不计入可解释研究上限。
   - 对伪造的 `legacy_migration:schema9_v1` 标签拒绝盲目信任；对于真正未带源台账的早期 pre-3A1 合法存档，`computeCorroboratedLegacyResearchSummary` 基于真实 `completedNodes`、`puzzles`、`quests`、`plotFlags`、`defeatedBosses` 计算可信保守上限，并与已有合法自然源做集合去重避免重复叠加，既防篡改又不丢失历史玩家进度。

---

## 四、全链路同步校准与前端兼容边界

1. **保存、读取、加密导出与 Mod 切换一致校准**
   - `saveSystem.ts`、`modSaveMigration.ts`、`characterAppearanceSystem.ts` 所有第十二卷状态归一化入口统一透传 `plotFlags`、`defeatedBosses`、`completedNodes`、`solvedPuzzleIds`、`claimedQuestIds` 与 `codexMonsterKills`。
   - `reconcileV12AuthorityProgress` 同样嵌入 `syncVolume12Progress` 与 `attemptV12R29InternalBreakthrough` 入口，对内存态或运行时伪造 `authorityLevel` / `authorityHistory` 即时执行 Fail-Closed 压缩并追加 `fail_closed_reconcile` 审计日志。

2. **V12 既有倍率公式与 `H02-01` 白名单隔离保持不变**
   - 未改动 `M_realm`、`M_gear`、`M_sys`、`η_mech` 及 `v12ScalingSystem` 任何数值公式与 `Volume12State` 顶层字段白名单规则，原有 `H02-01` 白名单过滤与数值封顶校准完整保留。

3. **纯客户端存档可信边界声明（诚实安全边界）**
   - 本次整改彻底消除了仅篡改 `Volume12State` 内部任一或全部字段（如 `tenFiendsDefeated`、`ancestorsTracker`、`sageMarks`、`daoTraceInsight`、`researchProgress`、`researchActionCounts`、`daoTraceSourcesRecorded`、`researchSourcesRecorded`、`legacy_migration:schema9_v1`、`authorityLevel`、`authorityHistory`）即可套取 P0–P10 权限与突破状态的问题。
   - 然而，本游戏为纯本地客户端运行的网页/存储应用（`GameState` 明文 JSON / 离线加密格式 `WDCS1` / `localStorage`），前端代码中不存在也不应内置所谓的服务器私钥或不可伪造签名秘密。因此，**若攻击者在存档外部同时伪造全套顶级世界与战斗记录（如同时写入 `defeatedBosses`、`lore.plotFlags`、`exploration.completedNodes`、`quests`、`puzzles` 及全部源台账），纯客户端架构无法提供密码学级别的物理防作弊证明**。如未来需要防全量外部伪造，须由服务端权威状态与服务端日志校验承载。

---

## 五、合规历史测试夹具调整说明

受本次“实证交叉校验”与 `recordV12CombatVictory` 必须有真实 `defeatedBosses` 支撑的规则影响，以下 5 个历史测试文件与测试辅助器仅针对“跳过战斗系统直接调用结算接口”或“未补齐源节点仅设标量”的旧测试构造进行了夹具补实，**所有原有产品行为断言均未削弱**：

1. [v12TestHelpers.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/testHelpers/v12TestHelpers.ts)：提供 `testRecordV12CombatVictory`（写入 `defeatedBosses` 与 `codex` 后调用 `recordV12CombatVictory`），并补齐 `testPrepareV12AuthorityEvidenceUpTo` 在 `P3`/`P9`/`P10` 的完整非循环证据（确保 `P10` 闭合道痕总和精确等于 `150` 且 `P9` 不提前消费 `m23` 以便下游测试继续独立验证 `m23` 的 `+10%` 复苏线增益）。
2. [stage_xii_map_01.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts)：Test 5/9/10 Boss 战模拟改用 `testRecordV12CombatVictory`。
3. [stage_xii_realm_implement_01_b2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_realm_implement_01_b2.test.ts)：`B2-TEST-01` 在 `r29_jidao_steady` 阶段前补充 `testRecordV12CombatVictory` 与 `m01`/`m23` 实证。
4. [stage_xii_realm_harden_01.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_realm_harden_01.test.ts)：`H03-01` 补齐十凶 `defeatedBosses`；`H01-02` 重置 `node_v12_m01_ferry_anomaly` 以独立执行定时探索 1% 奖励校验。
5. [stage_xii_batch3_3a1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a1.test.ts) 与 [stage_xii_batch3_3a2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a2.test.ts)：将模拟 Boss 击杀的测试步骤改用 `testRecordV12CombatVictory`，`3A1-A` 保持按真实现实顺序在解锁 `P9` 后验证 `m24` 道痕，并在 `3A1-R1-02` 明确断言独立无 `defeatedBosses` 的 `recordV12CombatVictory` 会被拦截。

---

## 六、实测验证与基线对比

| 检查项目 | 执行命令 | 实测结果 |
|---|---|---|
| 生产代码隔离检查 | `! rg -n "testHelpers\|v12TestHelpers" src/components src/App.tsx src/game/systems src/game/data` | 退出码 `0`（生产源码零导入测试夹具） |
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | 退出码 `0`（零类型错误） |
| 前端生产构建 | `npx vite build` | 退出码 `0`（构建成功） |
| 3A2-R1 专项反伪造套件 | `npx tsx --test src/game/stage_xii_batch3_3a2_r1.test.ts` | `1` 套件、`12` 项测试：`12` 通过、`0` 失败 |
| 第十二卷全系列 8 个套件 | `npx tsx --test src/game/stage_xii_map_01.test.ts src/game/stage_xii_realm_implement_01_b1.test.ts src/game/stage_xii_realm_implement_01_b2.test.ts src/game/stage_xii_realm_harden_01.test.ts src/game/stage_xii_realm_harden_02.test.ts src/game/stage_xii_batch3_3a1.test.ts src/game/stage_xii_batch3_3a2.test.ts src/game/stage_xii_batch3_3a2_r1.test.ts` | `8` 个套件、`68` 项测试：`68` 通过、`0` 失败 |
| 第十一卷专项回归组 | `npx tsx --test src/game/stage_xi17_*.test.ts` | `16` 个套件、`111` 项测试：`111` 通过、`0` 失败 |
| 全仓 `npm test` 基线对比 | `npm test` | 总计 `405` 项：`378` 通过、`27` 失败（全部 27 项均与上游 `f999094` 既有 Stage 18.x 数值/合成/平衡历史失败一一对应，**零新增回归**） |
