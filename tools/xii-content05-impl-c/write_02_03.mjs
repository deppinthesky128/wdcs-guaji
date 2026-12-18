import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('docs/design/volume12/content05/impl-c');
const generatedAt = new Date().toISOString();
const write = (f, o) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(o, null, 2) + '\n');

write('02-ancestor-lifecycle-runtime-config.json', {
  schemaVersion: 'xii-content05-impl-c-lifecycle-runtime-config-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-C',
  generatedAt,
  verificationMethod: 'CONFIG_FROZEN + RUNTIME_VERIFIED：模块 volume12AncestorLifecycleSystem.ts 实际导出与生产状态机驱动',
  records: {
    module: 'src/game/systems/volume12AncestorLifecycleSystem.ts',
    exports: [
      'getV12AncestorLifecycleState',
      'getV12AncestorRevivalRemaining',
      'getV12AncestorChallengeEligibility',
      'reconcileV12AncestorRevival',
      'getV12AncestorLifecycleOverview',
      'applyV12AncestorPermanentTermination',
      'V12_ANCESTOR_REVIVAL_INTERVAL_SEC',
      'V12_ANCESTOR_LIFECYCLE_LABELS',
      'V12_ANCESTOR_LIFECYCLE_VERSION',
    ],
    states: {
      AVAILABLE: '存世：未压制 (suppressedCount===0)，非战斗、无冷却',
      IN_COMBAT: '战斗中：state.activity.type==="combat" 且活动/activeMonsterId 为该始祖且怪物未死亡',
      SUPPRESSED: '已压制（事务展示态）：当前周期已压制但无有效 bossRespawns 截止记录（挑战阻断，等待合法复生登记）',
      REVIVAL_COUNTDOWN: '复生中：bossRespawns[id] > now（独立 5400s 冷却权威）',
      RECONSTITUTING: '已重聚：历史压制仍保留且当前周期已合法复生观察（或旧档基线周期已结束），可再次合法挑战',
      PERMANENTLY_TERMINATED: '永久寂灭：仅真结局 shatter_origin 原子事务写入；不可逆、禁止挑战/复生/重复奖励',
    },
    statePriority: [
      '1 PERMANENTLY_TERMINATED (permanentlyTerminated===true)',
      '2 IN_COMBAT (当前合法战斗中的该始祖)',
      '3 REVIVAL_COUNTDOWN (bossRespawns 有效且 > now)',
      '4 SUPPRESSED (suppressedCount > max(revivalObservedCount, baselineSuppressedCount) 且无有效刷新截止)',
      '5 RECONSTITUTING (suppressedCount>0，当前周期无待观察压制)',
      '6 AVAILABLE (suppressedCount===0)',
    ],
    interval: {
      effectiveRespawnSec: 5400,
      derivation: '既有 monster.respawnSec(3600) 经 combatSystem.getEffectiveRespawnSec: boss base>600 → Math.round(base*1.5)=5400；reconcile/资产不再次乘算 1.5',
      singleTimerField: 'state.bossRespawns[id] = killTimeMs + 5400*1000（由既有 handleMonsterDefeated/offlineSystem 写入；engine gameSpeed 加速扣减）',
      secondTimerIntroduced: false,
      newCurrencyIntroduced: false,
      forcedWaitForMainline: false,
    },
    recordSchema: {
      suppressedCount: '真实合法胜利事件计数（sanitize 上限由事件/codex/defeatedBosses 决定）',
      revivalObservedCount: '仅由 reconcileV12AncestorRevival 在合法复生到期后递增的真实复生观察计数（IMPL-C 新语义）',
      permanentlyTerminated: '仅合法 shatter_origin 原子事务置 true；sanitize 校验 shatter 旗标+全十祖胜利证据',
      lifecycleVersion: 2,
      legacyRevivalObservedCount: '旧档迁移统计（原字段值），不参与真实复生观察数',
      baselineSuppressedCount: '旧档迁移基线（旧压制周期整体记为 baseline，不补造新观察）',
      revivalObservedCycle: '已完成合法复生观察的最高压制周期序号',
      lastSuppressionAt: '最近一次真实击败时间戳（毫秒）',
      lastObservedRespawnKey: '已观察复生对应的 respawn 截止键（幂等键）',
      permanentlyTerminatedAt: '永久寂灭事务时间戳',
      revivalEventsField: 'volume12.v12AncestorRevivalEvents[{eventId,ancestorId,cycle,timestamp,source:"runtime_reconcile"}]',
      victoryEventExtension: 'v12AncestorVictoryEvents[].cycle / revivalCycleConfirmed（可选，向后兼容旧事件）',
    },
    invariants: [
      'revivalObservedCount 只能由 reconcileV12AncestorRevival 增加；recordV12CombatVictory 绝不增加',
      '每次合法复生周期/repsawn 截止键最多 1 条复生事件；同一 respawn 键重复调用幂等',
      '长离线跳跃不得按 5400s 除法派生多次复生观察',
      '首次压制 (events=0, suppressed=0) 写入 cycle=1, suppressed=1, observed=0',
      '重复压制需 priorObservedFloor (max(revivalObservedCount, baselineSuppressedCount)) >= prevSuppressed',
      'permanentlyTerminated 的十祖不可挑战、不可再产生胜利事件、不可领取重复奖励、bossRespawns 被清除',
      '旧档不能把旧 revivalObservedCount 视为真实复生观察次数，不自动补发历史属性奖励',
      '无准备非硬门槛；无新增强制等待；未新增 C12 / 未改 C01–C11 / 未改 SEAL_R1–R6',
    ],
    challengeEligibilityRules: [
      'PERMANENTLY_TERMINATED → false（永久寂灭原因）',
      'REVIVAL_COUNTDOWN → false（复生冷却中，附剩余秒）',
      'SUPPRESSED → false（已压制等待合法复生登记）',
      'IN_COMBAT（UI 状态）→ false（交战中）；checkBossAvailability 对离线/进行中结算不因 IN_COMBAT 阻断',
      'AVAILABLE / RECONSTITUTING → 继续通过 checkV12OperationAuthority(boss_combat) 与既有权限/写闸门校验',
    ],
    ui: { testId: 'v12-c05-ancestor-lifecycle-panel', title: '十祖生灭录', sourceFunction: 'getV12AncestorLifecycleOverview(state, deterministicNow)', independentUiTimer: false },
  },
});

const rows = [
  ['ANY', 'reconcile/overview before death', 'no change'],
  ['AVAILABLE', 'startCombatActivity eligible ancestor', 'IN_COMBAT', 'checkBossAvailability 通过；无压制写入'],
  ['IN_COMBAT', 'exit/safe retreat/fight fail (no legal kill)', 'AVAILABLE|RECONSTITUTING', '不产生胜利事件/压制/权益；战斗运行时清理'],
  ['IN_COMBAT', 'first legal kill (recordV12CombatVictory first)', 'REVIVAL_COUNTDOWN', 'suppressed+1=1, observed=0, cycle=1, victoryEvent, bossRespawns=now+5400s, first 7000 units settled'],
  ['IN_COMBAT', 'repeat legal kill before legend revival (no observed prior cycle)', 'IN_COMBAT→ (after kill still no accept)', 'record ignores victory: no event/no suppressed increment/no reward; lifecycle stays'],
  ['REVIVAL_COUNTDOWN', 'startCombatActivity', 'REVIVAL_COUNTDOWN', 'rejected with remaining seconds'],
  ['REVIVAL_COUNTDOWN', 'now >= bossRespawns deadline + reconcileV12AncestorRevival', 'RECONSTITUTING', 'observed+1, revivalObservedCycle+1, revival event appended once, lastObservedRespawnKey=deadline; idempotent'],
  ['REVIVAL_COUNTDOWN', 'now >= deadline but revive already observed (same respawn key) / UI refresh', 'RECONSTITUTING', 'no additional observation/event'],
  ['REVIVAL_COUNTDOWN', 'long offline jump (>= multiple 5400s)', 'RECONSTITUTING', 'at most 1 observation per suppression cycle; no division-derived events'],
  ['SUPPRESSED', 'pending suppression without valid bossRespawns deadline', 'SUPPRESSED', 'challenge blocked; no synthetic timer; authorization/sanitize repairs missing/dirty data'],
  ['RECONSTITUTING', 'legal repeat kill (prior observed >= prev suppressed)', 'REVIVAL_COUNTDOWN', 'suppressed=prev+1, observed unchanged=prev, victoryEvent cycle=prev+1 revivalCycleConfirmed=true, repeat entitlement per order (28..45 pts / 280..450 units), first not duplicated'],
  ['RECONSTITUTING', 'startCombatActivity', 'IN_COMBAT', 'checkBossAvailability passes'],
  ['ANY (non terminated)', 'resolveVolume12Ending(shatter_origin) after C01–C11 ready + 10 real evidence', 'PERMANENTLY_TERMINATED', 'atomic: all ten permanentlyTerminated=true, permanentlyTerminatedAt=now, bossRespawns removed, altarFinalBattle.ancestorsTerminated=true, ending flags/lock set; copper coffin prereq unlocked; no 13000 reward'],
  ['ANY', 'applyV12AncestorPermanentTermination without shatter ending/readiness', 'no change', 'ok=false code NOT_SHATTER_ORIGIN_AUTHORIZED / SHATTER_NOT_READY; zero mutation'],
  ['READY pre-ending', 'shatter transaction fails (e.g., missing ancestor victory evidence)', 'rollback to previous', 'endingReached/history/locked/flags/ancestorsTracker/bossRespawns restored; zero partially terminated'],
  ['ANY', 'seal_darkness legal seal (executeV12C05WorldSeal)', 'no permanent transition', 'permanentlyTerminated stays false; seal does not unlock permanent term or 13000 reward'],
  ['PERMANENTLY_TERMINATED', 'checkBossAvailability/startCombatActivity', 'PERMANENTLY_TERMINATED', 'rejected: 永久寂灭'],
  ['PERMANENTLY_TERMINATED', 'offline calculateAndApplyOfflineProgress', 'PERMANENTLY_TERMINATED', 'bossCheck unavailable → 0 kills, no victory events/rewards'],
  ['PERMANENTLY_TERMINATED', 'recordV12CombatVictory/settle repeat reward', 'PERMANENTLY_TERMINATED', 'no new event/no suppressed increment/no repeat entitlement'],
  ['PERMANENTLY_TERMINATED', 'save export/import reconcile', 'PERMANENTLY_TERMINATED', 'preserved only when shatter ending authority + all ten evidence valid'],
  ['LEGACY (no lifecycleVersion)', 'sanitize/reconcile', 'AVAILABLE|REVIVAL_COUNTDOWN|RECONSTITUTING', 'old revivalObservedCount→legacyRevivalObservedCount; baseline=suppressed; real observed=0; history suppressed/events kept; no auto entitlement'],
];

write('03-ancestor-state-transition-matrix.json', {
  schemaVersion: 'xii-content05-impl-c-state-transition-matrix-v1',
  stage: 'Stage XII-CONTENT-05-IMPL-C',
  generatedAt,
  verificationMethod: 'SOURCE_VERIFIED + RUNTIME_VERIFIED（真实战斗/复生/真结局/旧档/伪造场景驱动）',
  records: {
    states: ['AVAILABLE', 'IN_COMBAT', 'SUPPRESSED', 'REVIVAL_COUNTDOWN', 'RECONSTITUTING', 'PERMANENTLY_TERMINATED'],
    priority: 'PERMANENTLY_TERMINATED > IN_COMBAT > REVIVAL_COUNTDOWN > SUPPRESSED > RECONSTITUTING > AVAILABLE',
    transitions: rows.map(([from, event, to, notes]) => ({ from, event, to, notes, sideEffects: notes })),
    forbiddenTransitions: [
      '首次击败 → revivalObservedCount 增加（禁止）',
      '无合法复生重复击败 → suppressedCount 增加或重复奖励（禁止）',
      '战斗内回溯（冥衍）→ 世界复生/压制写入（禁止）',
      '普通击败 → permanentlyTerminated（禁止）',
      'seal_darkness → permanentlyTerminated（禁止）',
      '非 shatter_origin 授权调用永久寂灭（禁止）',
      '真结局后 → 复生/再次挑战/离线结算/重复奖励（禁止）',
      '长离线时间除算 → 多次复生事件（禁止）',
    ],
  },
});
console.log('02/03 written');
