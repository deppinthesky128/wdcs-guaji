# Stage XII-CONTENT-05-IMPL-C 交付报告

## 十祖复生·永久寂灭：诡异高原世界状态机与终局生命权威

- 签发：GPT 总策划
- 执行：DeepSeek V4（WorkBuddy）
- 执行日期：2026-12-19
- 交付分支：`test/xii-content-05-impl-c`
- 最终状态：**PASS WITH ANCHORS**（硬性行为全部通过；P0/P1 无阻断；锚点见 §27）

---

## 1. 最终结论

**PASS WITH ANCHORS。** 按 WP-C01~C14 完成十祖世界生命周期与终局生命权威正式实施：

1. 新增生产模块 `src/game/systems/volume12AncestorLifecycleSystem.ts`：六态生命周期（`AVAILABLE / IN_COMBAT / SUPPRESSED / REVIVAL_COUNTDOWN / RECONSTITUTING / PERMANENTLY_TERMINATED`），全部由现有权威字段派生，不新增第二套复生计时器/复生货币/强制等待。
2. **5400s 独立复生**：沿用 `bossRespawns[id] = killTime + getEffectiveRespawnSec(3600×1.5=5400)×1000`，不在模块内重复乘算；每周期到期后 `reconcileV12AncestorRevival` 仅产生 1 次合法复生观察（幂等、长离线不虚增、时钟回拨不回退/不触发）。
3. **复生观察与压制解耦**：`recordV12CombatVictory` 不再增加 `revivalObservedCount`；首次击败只写 `suppressedCount=1`、事件 `cycle=1`；重复击败必须在上一周期已合法复生观察后（`priorObservedFloor >= prevSuppressed`），写入 `cycle=prev+1`、`revivalCycleConfirmed=true`。
4. **首次/重复权益**：真实 20 次生产击杀（10 首杀 + 10 重复）验证：首杀 10×700 点=70,000 单位，重复轮转 10 次合计 3,450 单位 = **345 点**（280/290/300/320/330/340/360/380/400/450 单位）；首杀不重复发放；按 `(sourceId, kill:<eventId>)` 幂等；无 13,000 点提前发放。
5. **永久寂灭原子事务** `applyV12AncestorPermanentTermination`：仅合法 `shatter_origin`（C01–C11 就绪 + 十祖真实压制事件）可成功；十祖全部 `permanentlyTerminated=true`、`bossRespawns` 删除、`altarFinalBattle.ancestorsTerminated=true`；校验失败回滚零部分寂灭；非真结局直接调用返回 `NOT_SHATTER_ORIGIN_AUTHORIZED`；`seal_darkness` 合法镇封不产生永久寂灭。
6. **真结局后阻断**：在线挑战/刷新拒绝、离线结算 0 击杀且事件数不变、重复记录/奖励拒绝、导入恢复保持永久寂灭并继续拒绝挑战；铜棺之主真结局前置保持解锁；暂封黑暗保持隔离。
7. **旧档迁移**：旧版 `revivalObservedCount` 迁移为 `legacyRevivalObservedCount`，旧压制整体记为 `baselineSuppressedCount`，新 `revivalObservedCount=0`；历史压制次数/胜利事件保留；不自动补发历史权益；伪造 `permanentlyTerminated`/复生截止/观察次数/事件被清洗拒绝。
8. **UI 十祖生灭录** `v12-c05-ancestor-lifecycle-panel`：逐位显示名称/状态/可挑战性/历史压制次数/复生观察次数/复生剩余时间/首杀奖励结算/重复奖励/永久寂灭；汇总 历史压制 X/10、当前可挑战 X/10、正在复生 X/10、永久寂灭 X/10；真结局后显示“十祖寂灭。高原复生根基已断，始祖不会再度归来。”且不显示虚假可领取重复奖励。SSR 全部通过；真实浏览器目视未执行（P2 锚点）。
9. 回归：IMPL-C 专项 7 用例覆盖任务书 50 项行为；Stage XII 全量 64 文件 **553/553 PASS**；XI-17 110/111（历史失败同父）；`npm test` 376/405（29 失败与父基线数量一致，失败名称仅 B34-PERF 与 Stage 18.3-A P1 Test 5 计时 flake 互换）；`lint` 0；`build` 成功（1.71s）。
10. 未启动 IMPL-D；未改 R1 三围、11 套机制参数、5400s、四源祭柱/破源窗口、C01–C11、SEAL_R1–R6、34,730 预算与 13,000 点奖励；未新增强制等待。

---

## 2. Git 基线

| 项 | 值 |
| --- | --- |
| 固定父分支 | `test/xii-content-05-impl-b-r1` |
| 固定父提交 | `29060ca023cfe85097be0e0249ec71bcd8659437` |
| 固定父 Tree | `37aed94b8a3f76466cec37f45081fcddcafca3bd` |
| 新分支 / worktree | `test/xii-content-05-impl-c` / `R:/wdcs/xii-content-05-impl-c` |
| main 保护基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（未改） |
| 运行环境 | Node v22.23.4 / npm 10.9.9 / TypeScript 7.0.2 / Vite 8.4.3 / tsx |

未合并 main、未创建 PR、未强推、未改写历史；最终 HEAD/Tree 与提交清单以交付核验输出为准（本报告随 docs 提交写入）。

---

## 3. 生产状态权威（01-ancestor-production-authority-map.json）

只读核验并复用现有生产入口，未用独立复生系统替代权威字段：

| 权威字段 | 写入 | 读取 |
| --- | --- | --- |
| `volume12.ancestorsTracker[id].suppressedCount` | `recordV12CombatVictory`（真实事件/首杀或已合法复生）；sanitize 以事件/codex/defeatedBosses 上限收敛 | readiness C11、lifecycle、overview、结算、sanitize |
| `revivalObservedCount` | **仅** `reconcileV12AncestorRevival`（到期 +1，per respawn 键幂等） | lifecycle、overview、sanitize |
| `permanentlyTerminated` | **仅** `applyV12AncestorPermanentTermination`（合法 shatter_origin 事务） | lifecycle、checkBossAvailability、record、结算、sanitize |
| `v12AncestorVictoryEvents[]` | `recordV12CombatVictory`（在线 handleMonsterDefeated / 离线 offlineSystem）；IMPL-C 增 `cycle/revivalCycleConfirmed` | `resolveVerifiedV12AncestorVictoryEvents`、settle、lifecycle |
| `volume12.v12AncestorRevivalEvents[]` | 仅 `reconcileV12AncestorRevival`（每周期 1 条） | sanitize、overview |
| `bossRespawns[id]` | 既有 `handleMonsterDefeated` / `offlineSystem`（now+5400s）；engine gameSpeed 加速扣减；永久寂灭事务删除 | `checkBossAvailability`、reconcile、overview、engine |

入口清单：实际在线完成（`combatSystem#handleMonsterDefeated`）、离线结算（`offlineSystem`）、可挑战判定（`checkBossAvailability`）、刷新（`getEffectiveRespawnSec`/`bossRespawns`）、存档归一化与 Mod 导入（`cloneVolume12State`/`ensureV12BadEndingAuthorityNormalized`/`reconcileV12AuthorityProgress`/saveSystem）、终局判定（`resolveVolume12Ending`/`evaluateV12ShatterOriginReadiness`/`checkV12OperationAuthority`）。全部详见 01 JSON。

---

## 4. 六态生命周期（02/03）

| 状态 | 中文 | 判定（优先级从高到低） |
| --- | --- | --- |
| `PERMANENTLY_TERMINATED` | 永久寂灭 | `permanentlyTerminated===true` |
| `IN_COMBAT` | 战斗中 | 当前活动/activeMonsterId 为该始祖且战斗未结束 |
| `REVIVAL_COUNTDOWN` | 复生中 | `bossRespawns[id] > now` |
| `SUPPRESSED` | 已压制（待登记） | 当前压制待观察但无有效 `bossRespawns` 截止 |
| `RECONSTITUTING` | 已重聚 | `suppressedCount>0` 且当前周期无待观察压制（无冷却） |
| `AVAILABLE` | 存世 | `suppressedCount===0` 且无冷却 |

导出 API：`getV12AncestorLifecycleState`、`getV12AncestorRevivalRemaining`、`getV12AncestorChallengeEligibility`、`reconcileV12AncestorRevival`、`getV12AncestorLifecycleOverview`、`applyV12AncestorPermanentTermination`；常量 `V12_ANCESTOR_REVIVAL_INTERVAL_SEC=5400`。状态转移矩阵与禁止转移（首次击败增观察、无复生重复、冥衍回溯写世界、普通击败永终、暂封黑暗永终、非 shatter 授权永终、真结局后复生/奖励、离线除法虚增）见 03 JSON。

---

## 5. 5400 秒复生（04-revival-timing-verification.json）

- 真实 E1 面板在线 `tickCombat` 击杀高阳（TTK 54.6s）后：`bossRespawns[anc] = killedAt + 5,400,000ms`（delta 精确 5,400,000ms）；`getEffectiveRespawnSec=5400`，模块不再乘 1.5。
- `afterKill`：`REVIVAL_COUNTDOWN`，`remainingSec=5400`，`suppressedCount=1`，`revivalObservedCount=0`，`challengeEligible=false`。
- 冷却期间 200s 后挑战：`ok=false`，reason 复生冷却剩余 5200s。
- 到期前 1s：仍 `REVIVAL_COUNTDOWN`（remaining 1s）；到期 +1s：`reconcile` 返回 `observedIds=[anc]`、新增 1 条 `v12_revival_...cycle_1` 事件，状态 `RECONSTITUTING`，`observed=1`，可挑战。
- 重复调用/重复 overview：`changed=false`、仍 1 条事件；10 天离线跳跃后仍 `observed=1`、事件 1 条（不按 5400s 除法虚增）。
- 独立截止：高阳先杀、沧渊后杀，`bossRespawns` 各自独立（高阳 deadline < 沧渊）；高阳到期仅高阳进入 `RECONSTITUTING`，沧渊仍 `REVIVAL_COUNTDOWN`。

---

## 6. 独立刷新记录

每位始祖各自 `bossRespawns[id]`；`reconcileV12AncestorRevival` 逐位比较 `now >= respawnAt` 与 `lastObservedRespawnKey`（同一截止键只观察一次）。新击杀覆盖新 deadline（`killNow+5400s`），旧键不再触发；`engine.ts` 的 gameSpeed 加速扣减保持不变。未新增第二套计时器、未改变 5400s 有效间隔、未改基础 3600s 值与 1.5× 关系。

---

## 7. 复生观察语义（WP-C04）

- `recordV12CombatVictory` 击败后**不再**增加 `revivalObservedCount`；首次击杀 `observed=0`，重复击杀 `observed` 仍保持前一周期值（真实击杀 20 次验证：每次 repeat kill 后 `observed=1`、`suppressed=2`）。
- 唯一增加入口 `reconcileV12AncestorRevival`：仅当 `effectiveObservedFloor = max(revivalObservedCount, baselineSuppressedCount)` 小于 `suppressedCount`、存在有效 respawn 键且到期、且该键未观察时 +1，并追加 1 条 `v12AncestorRevivalEvents`。
- 旧档语义：旧 `revivalObservedCount`（实为击败次数）→ `legacyRevivalObservedCount`；`baselineSuppressedCount=旧 suppressedCount`；新 `revivalObservedCount=0`；不视为真实复生观察，也不复制为观察次数。
- 清洗：`sanitizeV12AncestorRevivalEvents` 仅接受 `v12_revival_`、合法始祖 ID、整数 cycle≥1、有限正时间戳、来源 `runtime_reconcile`，按 `(ancestorId,cycle)` 去重；`sanitizeV12AltarAndAncestors` 仅保留从 `baseline+1` 起连续的周期事件；伪造 observed 数值无事件支撑被清 0。

---

## 8. 历史压制保持

- 首次/重复击败均保留历史合法压制证据（`defeatedBosses` + `v12AncestorVictoryEvents` + `ancestorsTracker.suppressedCount`），复生不清除 `suppressedCount`、不撤销研究/权限/道痕/主线/封印资格/首杀奖励。
- readiness C11 / SEAL 的 `verifiedSuppressedAncestors` 仍由 `suppressedCount>=1 && defeatedBosses` 派生；复生后/永终后仍 10/10（07 资产：真结局后 `suppressedHistory=10`）。
- 十祖任意合法顺序可推进（真实轮转按 01→10 顺序完成；亦可交错，逻辑与顺序无关）；主线不要求十祖当前同时处于压制或冷却，不要求额外等待 5400s，无新增等待门槛。

---

## 9. 战斗内复生隔离

- 冥衍（07 席）战斗内回溯仍由 `c05Mech.revivesUsed=2` 处理，不写 `ancestorsTracker`、不重置 `bossRespawns`、不产生世界复生/胜利事件；真实击杀后仅 `suppressedCount=1`、`revivalObservedCount=0`。
- CONTENT-03（有限战斗复生）、CONTENT-04（核心亲随复生）机制代码未修改、Stage XII 回归 553/553 通过；对外围 Boss（护法）击杀不写 `ancestorsTracker`（IMPL-C 专项验证）。
- 战斗失败/退出/安全撤退不产生胜利事件/压制/权益；只有合法死亡判定路径（`handleMonsterDefeated`/离线结算）调用胜利记录。

---

## 10. 首杀与重复权益（05/07/08）

- 首杀：每位 700 点 = 7,000 单位，按 `sourceId` 幂等；真实 20 次轮转中首杀记录始终各 1 条，不重复发放。
- 重复：金额 28/29/30/32/33/34/36/38/40/45 点 = 280/290/300/320/330/340/360/380/400/450 单位；合计 3,450 单位 = 345 点/完整轮转。
- `settleV12C05CombatVictoryRewards` 重复路径新增校验：真实胜利事件存在、`defeatedBosses` + `codexKills>=2`、`checkV12OperationAuthority('boss_combat')` 通过、`suppressedCount>=2 && priorObserved>=suppressed-1`、事件 `revivalCycleConfirmed===true`、非永久寂灭；按 `(sourceId, kill:<eventId>)` 幂等。
- 不自动补发旧档历史权益；不恢复铜钱；不发放 13,000 点永久寂灭/真结局奖励（07：真结局后待领取权益总额未增加）。

---

## 11. 真实十祖轮转（05-victory-event-and-entitlement-verification.json）

E1 面板、真实 `startCombatActivity + tickCombat`、逐位真实击杀：

- 首次轮转（10 次）：TTK 秒 54.6/48.0/48.7/59.9/59.5/61.3/70.4/79.1/82.3/71.8；每位 `suppressed=1, observed=0, cycle=1`；每位首杀 7,000 单位；随后各真实推进至 deadline+1s 完成复生观察（`RECONSTITUTING`, observed=1）。
- 重复轮转（10 次）：TTK 秒 50.4/48.3/48.7/55.0/58.5/59.9/72.8/77.0/81.6/73.2；每位 `suppressed=2, observed=1`；事件 `cycle=2, revivalCycleConfirmed=true`、eventId 唯一；权益新增 10 条重复（合计 3,450 单位），首杀仍各 1 条。
- 总计权益 20 条、**73,450 单位**（70,000 + 3,450），无其他/13,000 点权益。

---

## 12. 永久寂灭原子事务（07-permanent-termination-transaction.json）

- 合法事务：`buildReadyEndgameState`（P10，十祖真实压制证据齐全）+ 合法 `triggerAltarFinalBattle('sages')` → 4 节点摧毁（`[true,true,true,true]`）→ 高原意识真实 tickCombat 击杀 → `resolveVolume12Ending('shatter_origin')` 返回 ok。
  - `endingReached='shatter_origin'`、`endingLocked=true`；十祖 `permanentlyTerminated` 全 true；十祖 `bossRespawns` 清除（`respawnsLeft=[]`）；`altarFinalBattle.ancestorsTerminated=true`。
  - 铜棺之主真结局前置：`unlockedViaV12TrueEnding=true`；待领取权益总额未增加；重复请求 shatter/seal 均 `ok=false`。
- 失败回滚：同一夹具在击败高原意识后清空 `v12AncestorVictoryEvents=[]` → `resolveVolume12Ending('shatter_origin')` 返回 `ok=false`（“始祖 01 缺少真实压制证据，永久寂灭事务已回滚”）；`endingReached='none'`、`endingLocked=false`、`flag_v12_ending_shatter_origin`/`copper_coffin_lord_prereq` 不存在、tracker JSON 完全不变、无任何 `permanentlyTerminated=true`（零部分寂灭）。
- 直接未授权调用：正常态调用 `applyV12AncestorPermanentTermination` → `{ok:false, code:'NOT_SHATTER_ORIGIN_AUTHORIZED'}`，零修改。
- 绑定校验：ending=`shatter_origin` + 两个旗标 + `evaluateV12ShatterOriginReadiness.ready`（C01–C11 不新增 C12）+ 十位真实胜利事件与 `suppressedCount≥1`，全部通过后才在本地副本规划并原子提交。

---

## 13. 真结局权威绑定

`resolveVolume12Ending` 在 `shatter_origin` 分支改为：记录回滚快照 → 写 ending/history/locked/flags → 调用 `applyV12AncestorPermanentTermination` → 失败即恢复全部 ending/tracker/respawns/flag 并返回失败 → 成功才 `syncVolume12Progress`。未修改 C01–C11 判定与 `evaluateV12ShatterOriginReadiness`；未新增 C12；`sanitizeV12AltarAndAncestors` 中 `permanentlyTerminated` 仅在 `flag_v12_ending_shatter_origin` + `flag_v12_altar_origin_shattered` + `ancestorsTerminated` + 全节点 + 十祖真实胜利证据下保留（较 IMPL-B 更严，修复了部分祭坛旗标即可保留永终的松动面）。

---

## 14. 暂封黑暗隔离

`executeV12C05WorldSeal` 合法镇封（07 资产：`ok=true, ending='seal_darkness'`）后：十祖 `permanentlyTerminated` 全 false、`summary.permanentlyTerminated=0`；即使旧档/伪造 raw tracker 写 `permanentlyTerminated=true`，reconcile 后仍为 false（IMPL-C 专项 28-31：seal 场景断言 false）。暂封黑暗不产生永久寂灭，不提前发放 13,000 点，仍可单向升级。

---

## 15. 在线离线（08-online-offline-runtime-matrix.json）

26 行矩阵：在线首杀/重复（来自真实轮转）、离线首杀（E1，kills=1，首杀 7,000 单位）、离线到期后重复（observed 1 后 kills=1，重复权益 +290 单位/沧渊 29 点）、真结局后守卫：
- 在线可用性 `available=false`（永久寂灭），`startCombatActivity.ok=false`；
- 离线结算 `kills=0`、victory events 数不变、suppressed 不变；
- `recordV12CombatVictory` 后伪造事件未写入、suppressed 不变；
- 导入恢复后仍拒绝挑战（`checkAvailable=false`）。
`checkBossAvailability` 对进行中的离线/结算活动不因 `IN_COMBAT` 误阻断（修复了首轮探针发现的问题）；`combatFrame` 对异常保留的永久寂灭战斗强制结束并清理运行时。

---

## 16. 时间一致性

- 全部生命周期协调/战斗测试使用显式 `now`（或 `getDeterministicStateNow`）；新模块未使用 `Date.now`；显式 now 不修改 `state.lastSavedAt`。
- 时钟回拨：到期前把 now 设在早 3,600,000ms，仍 `REVIVAL_COUNTDOWN`、剩余时间由 1s 增至 3600s，且不回退已观察历史、不触发新观察；未到期前回拨不触发复生。
- 大时间前跳（+10 天）：同一周期仅 1 次观察/1 条事件；再次刷新幂等。
- 离线结算沿用生产时间与模拟隔离；离线侵蚀保持 60 封顶、在线 100 坏结局链未改（Stage XII 全量通过）。

---

## 17. 旧档迁移（06-legacy-save-migration-report.json）

- 构造旧档：`ancestorsTracker={suppressedCount:3, revivalObservedCount:3, permanentlyTerminated:true}`（无 lifecycleVersion），3 条合法胜利事件 + codex=3 + defeatedBosses：
  - reconcile 后：`suppressedCount=3` 保留、`revivalObservedCount=0`（不把旧值当真）、`legacyRevivalObservedCount=3`、`baselineSuppressedCount=3`、`lifecycleVersion=2`；`permanentlyTerminated=false`（无合法真结局权威被拒）；权益仍 0（不自动补发）；胜利事件 3 条保留。
- 伪造清洗：`sanitizeV12AncestorRevivalEvents` 对 null/错误始祖/cycle=0/cycle=1.5/NaN/Infinity/重复 ID 仅保留 1 条合法；`sanitizeV12AncestorVictoryEvents` 丢弃 cycle=0、时间戳 -5、重复 eventId（保留 2 条合法）。
- 伪造未来 `bossRespawns`（kill+999,000,000ms）被最新合法胜利事件+5,400,000ms 封顶；伪造 observed=9 + cycle 9 复生事件被清 0、事件清空。
- JSON 往返（`serializeGameStateToJson`→`parseSaveJson`→reconcile）保留迁移字段。

---

## 18. Mod 及存档验证（WP-C09）

- 保持 Schema 9（`CURRENT_MOD_SCHEMA_VERSION=9`）、WDCS1（`exportEncryptedSave`/`importEncryptedSave`）、六槽位（`SAVE_SLOT_IDS.length=6`）。
- 真结局存档导出→导入（07 资产 `importTerminated=true`）保持十祖永久寂灭且继续拒绝挑战；暂封黑暗/伪造/跨槽位相关不变量由既有 Stage XII 存档回归（553/553）+ IMPL-C 迁移清洗测试覆盖。
- 限制声明：遵循既有本地存档安全模型（基于 defeatedBosses/codex/事件/结局权威交叉验证），不宣称本地存档具备超出该模型的绝对防篡改能力。

---

## 19. 主线及研究权限兼容（WP-C10）

- 未新增权限/研究/道痕来源：`REALMS.length=30`、P0–P10、C01–C11、SEAL_R1–R6、道痕上限 150、C05 地图道痕 34、L2 总需求 199 均保持（IMPL-C 专项 41-45；Stage XII 553/553）。
- 未将复生观察绑定 P9/P10；未将等待绑定主线任务；未将重复压制绑定真结局；未新增古地府硬锁。
- 首次压制 10/10 合法证据可跨复生周期累计；十祖任意合法顺序、第一位已复活后再击败最后一位、十祖均已复活但历史压制 10/10 仍有效（真实轮转与 checkBossAvailability 均验证）；所有状态无需额外等待即可推进（checkP10/readiness 只读 suppressed/defeated/events）。
- 真实 20 次轮转中 `reconcileV12AuthorityProgress` 从未降低权威/撤销研究/清空压制历史。

---

## 20. 道痕及属性预算

- 一次性总预算 34,730 点 / 347,300 单位不变；活跃 131 行 8,830 点；未激活 6 行 25,900 点；`terminal_true_ending_tx`、`altar_node_first`、`boss_terminal_once` 未激活（IMPL-C 专项 + 冻结账本读取核验）。
- 首杀 700×10、重复 28~45（轮转 345）、护法 150/18、狂信诡帝 0.6 点=6 单位均未改。
- 13,000 点永久寂灭/真结局、6,400 四柱、6,500 高原意识奖励未提前发放；未开放正式本源属性分配；`pendingC05AttrEntitlements` 仅产生待领取记录（20 条 = 73,450 单位，轮转测试状态）。
- 真实强化系统未改动（`V12_STRENGTHENING_REGISTRY` / R1 面板工具只读复用）；CONTENT-01~04 与 R1 资产/报告未改。

---

## 21. 十祖生灭录 UI（10-lifecycle-hud-verification.json）

- `Volume12View.tsx` 新增 `data-testid="v12-c05-ancestor-lifecycle-panel"`（“十祖生灭录”），数据直接来自 `getV12AncestorLifecycleOverview(state, deterministicNow)`；无独立 UI 计时器/第二套倒计时。
- 每位始祖渲染 `v12-c05-lifecycle-row-<id>`（`data-state`），显示名称/状态中文标签/挑战按钮（`v12-c05-lifecycle-challenge-<id>`）/历史压制次数/复生观察次数/复生剩余秒/首杀结算/重复奖励（含 `v12-c05-lifecycle-ending-banner` 真结局横幅）。
- SSR 验证：面板存在、标题、行、`复生中` 标签、冷却中挑战按钮 `disabled`、汇总 `历史压制 1/10`/`正在复生 1/10`；真结局态：`十祖寂灭`/`永久寂灭`、无“下次合法压制可结算”虚假奖励。全部 9 项 checks=true（`10` JSON）。
- 浏览器目视/交互未执行（`browserVerified=false`）；按钮回调 `onChallengeAncestor?` 为可选 prop，App 尚未传入（P2 锚点）。

---

## 22. 轮转经济（09-ancestor-rotation-economy-report.json）

实测 E1 TTK（秒）：54.6/48.0/48.7/59.9/59.5/61.3/70.4/79.1/82.3/71.8，合计 635.6s；逐 Boss 独立 5400s 刷新离散调度（模拟串行玩家，不共享冷却）：

| 场景 | 1h | 8h | 24h | 7d（168h） |
| --- | --- | --- | --- | --- |
| 全部初始可挑战 | 10 杀 / 1 轮 / 345 点 | 60 杀 / 6 轮 / 2,070 点 | 160 杀 / 16 轮 / 5,520 点 | 1,111 杀 / 111 轮 / 38,324 点 |
| 全部初始冷却 5400s | 0 | 50 杀 / 5 轮 / 1,725 点 | 150 杀 / 15 轮 / 5,175 点 | 1,101 杀 / 110 轮 / 37,979 点 |
| 错峰复生（每 540s 一位） | 7 杀 / 0 轮 / 222 点 | 53 杀 / 5 轮 / 1,812 点 | 158 杀 / 15 轮 / 5,435 点 | 1,106 杀 / 110 轮 / 38,136 点 |
| 十祖 + 护法混合串行 | 10+1 杀 / 363 点 | 60+8 杀 / 2,214 点 | 160+24 杀 / 5,952 点 | 1,110+167 杀 / 41,301 点 |

- 首次奖励（一次性 7,000 点）与稳定重复收益（345 点/轮）分别列示（09 `firstRewardsVsSteadyRepeat`）。
- 互斥活动不直接相加：给出 50%/50% 时间分配估算（十祖上限 205.78 点/h，护法 17.88 点/h，24h 混合估算 2,683.9 点）并注明仅在调度估算中使用。
- 未调整任何奖励金额/刷新间隔；无经济失衡；无需提前 CONTENT-06 交接（保留后续交接）。

---

## 23. 专项测试

`src/game/stage_xii_content_05_impl_c.test.ts`：**7 tests / 7 pass**，覆盖任务书编号 01–50：
- 01-02,06-11,20,34：初始六态、真实首杀、5400s 独立冷却、冷却挑战拒绝、到期复生、幂等观察/UI 刷新/长离线、历史压制跨周期保留、二次真实击败与首杀不重复+重复 280 单位。
- 03-05,12-19,21-23,24-27：战斗退出/失败不写压制、战斗内 IN_COMBAT、冥衍回溯隔离、护法击杀不写始祖、显式时间/墙钟隔离、时钟回拨、10 天长离线仅 1 次观察、离线首杀。
- 28-31,41-45,48-50：旧档迁移（legacy）+ 不补发历史权益、伪造永终拒绝、暂封黑暗不永终、伪造复生/胜利事件清洗、伪造截止封顶、伪造 observed 清洗、34,730/8,830/25,900 预算、道痕 150/34、六槽位/Schema9、R1 三围与 11 机制零回归、高原意识未改、前序测试全绿。
- 33-40,46-47：合法真结局原子永终、十祖状态统计无重复、bossRespawns 清除、真结局后在线/离线/记录/导入拒绝、不可逆、铜棺前置、13,000 点未发放、Ten Ancestors UI SSR（含横幅、无虚假重复奖励）。
- 32,34：清空事件账本触发事务失败 → 完整回滚零部分寂灭；合法 `executeV12C05WorldSeal` 暂封黑暗不永终。
- UI 冷却中挑战按钮 SSR disabled 与状态一致。

---

## 24. 全量回归

| 测试集 | 命令 | 结果 |
| --- | --- | --- |
| IMPL-C 专项 | `node --import tsx --test src/game/stage_xii_content_05_impl_c.test.ts` | 7/7 PASS |
| Stage XII 全量（64 文件） | `node --import tsx --test src/game/stage_xii*.test.ts` | **553/553 PASS**（父基线 546 + 7；含 IMPL-B 26/26、R1 10/10、IMPL-A/A2、C03/C04） |
| XI-17（19 文件） | `node --import tsx --test src/game/stage_xi17*.test.ts` | 110/111（1 历史失败 “V11 Explore Stat Reward Scope…” 同父） |
| `npm test`（28 文件） | `npm test` | 376/405；29 失败与父基线数量一致；失败名称集合比对：仅 `B34-PERF`（新增）/ `Stage 18.3-A P1 Test 5`（父有）两项计时波动 flake 互换，无新增确定性失败 |

历史测试适配（语义变更导致，安全断言保留）：`stage_xii_batch3_3a2_r1.test.ts`（legacy revival→legacy 统计、首杀不增观察、部分祭坛旗标不足永久寂灭、清理测试内伪造 tracker 后真实作战）；`stage_xii_batch3_3a3_1.test.ts`（多次合法击败 observed=2/cycle=2、首杀 observed=0、伪造旧观察迁移 legacy）。另 `docs/design/volume12/content04/frozen/*.json` 工作区 CRLF→LF（git 内容零差异，同 IMPL-B/R1）。

---

## 25. 生产构建

- `npm run lint`（tsc --noEmit）：退出码 0。
- `npm run build`（Vite 8.4.3）：退出码 0，`built in 1.71s`（仅既有 >500kB chunk 提示）。

---

## 26. P0/P1 问题

**无 P0/P1。** 十祖六态/5400s 复生/真实轮转/永久寂灭原子事务/真结局后拒绝/旧档迁移/主线无等待/预算守恒均实测通过；未发现阻断性缺陷。首轮探针发现并已修复的真实问题：`checkBossAvailability` 曾对“正在进行的合法战斗（离线结算）”返回 IN_COMBAT 不可用，已改为仅在生命周期门槛（永久寂灭/冷却/待登记）阻断，保证离线结算路径畅通；克隆路径曾因空证据对象破坏 no-evidence Fail-Closed，已改为仅在有证据时增强上下文，恢复原始清空语义。

---

## 27. P2/P3 锚点

- **P2-1** 真实浏览器目视/交互未执行（`browserVerified=false`）；UI 按钮禁用/倒计时/横幅仅 SSR 验证。`onChallengeAncestor` 可选 prop 未接 App。
- **P2-2** 未执行从零人工玩法回放（使用 SOURCE_ACCOUNTED_PANEL E1/F1C 与真实 tickCombat/离线结算）；面板来源沿用 R1 资产。
- **P2-3** 永久寂灭/真结局/四柱/高原意识 13,000/6,400/6,500 点奖励仍保留未激活；正式属性分配未开放。
- **P2-4** 生命统计与溯源遵循既有本地存档安全模型（事件+击败+codex+结局旗标交叉验证），不宣称超出模型的绝对防篡改。
- **P3-1** 旧档历史压制无 `bossRespawns` 时状态按 RECONSTITUTING 可挑战处理，新观察只在后续真实周期产生（06 说明）。
- **P3-2** 经济调度为基于实测 TTK 的串行离散模拟上限估算，不含首次奖励与探索互斥细节；不用于叠加互斥收益。
- **P3-3** Windows 工作区 CRLF 需 LF 过 C04 原始哈希校验（环境已知）。

---

## 28. IMPL-D 交接（11-impl-d-handoff.json）

- 已交付：六态生命周期模块与 API、5400s 单计时器复生协调、合法复生观察事件账本、永久寂灭原子事务、旧档迁移/清洗、UI 十祖生灭录、真实轮转/经济资产。
- 移交 IMPL-D：高原意识本体新机制/阶段战斗接入（未提前实施）、四源祭柱 HP/破源窗口常量（保持原样）、13,000/6,400/6,500 点奖励正式发放、未激活权益类别（`altar_node_first`/`boss_terminal_once`/`terminal_true_ending_tx`）激活。
- 约束：不新增 C12、不改 C01–C11/SEAL_R1–R6、不改 R1 三围与 11 套机制参数、不新增第二套复生计时器/货币。

---

## 29. CONTENT-06 交接

本阶段未修改奖励金额、刷新间隔、经济预算；09 资产表明 R1 后逐 Boss 独立刷新下轮转收益稳定且无失衡，无需提前 CONTENT-06；真结局后长期成长仍保留至 CONTENT-06（属性分配/祭道之上成长未开放）。

---

## 30. Git 交付

建议 5 次提交（最终以 `git log --oneline 29060ca..HEAD` 为准）：

1. `feat(v12): implement ancestor world lifecycle and revival reconciliation` — `volume12AncestorLifecycleSystem.ts`、types、volume12System 集成（sanitize/record/reconcile/END）、combatSystem 门槛、offline 兼容
2. `feat(v12): bind permanent ancestor termination to verified true ending` — 真结局原子事务/回滚 + `pity/settle` 语义? （实际随基础模块提交或独立；按最终 git log 为准）
3. `feat(v12): integrate ancestor lifecycle overview and revival rewards` — Volume12View 十祖生灭录、结算重复校验
4. `test(v12): verify ancestor lifecycle transactions and complete rotations` — IMPL-C 专项测试、历史测试适配、工具脚本
5. `docs(v12): add content05 impl-c delivery report` — `docs/design/volume12/content05/impl-c/` 01~12 资产 + 本报告

推送 `origin/test/xii-content-05-impl-c`；不合并 main、不创建 PR、不强推、不改写历史。完成后停止，等待 GPT 独立验收；不自行启动 IMPL-D。
