// Stage XII-CONTENT-05-IMPL-B — dedicated combat runtime for 祭坛护法安澜 + 十大诡异始祖 (11 bosses).
// Isolated from C03/C04 mechanism state; parameters follow frozen CONTENT-05 configs:
// - frozen/altar-protector-mechanics-config.json
// - frozen/ancestor-mechanics-config.json
// - frozen/combat-preparation-config.json
import type {
  CombatC05MechPrepSnapshot,
  CombatC05MechState,
  GameState,
  MonsterDefinition,
} from '../types';
import { VOLUME12_C05_PUZZLE_MAP } from '../data/volume12Content05Data';
import { applyV12Corruption } from './volume12System';
import { computeDerivedStats } from './statsSystem';

export const V12_C05_ALTAR_PROTECTOR_ID = 'v12_boss_anlan_altar_protector' as const;

export const V12_C05_ANCESTOR_IDS: readonly string[] = [
  'v12_boss_ancestor_01_gaoyang',
  'v12_boss_ancestor_02_cangyuan',
  'v12_boss_ancestor_03_moshu',
  'v12_boss_ancestor_04_qijin',
  'v12_boss_ancestor_05_huanyou',
  'v12_boss_ancestor_06_loushang',
  'v12_boss_ancestor_07_mingyan',
  'v12_boss_ancestor_08_xue',
  'v12_boss_ancestor_09_chaoji',
  'v12_boss_ancestor_10_kuihuang',
];

export const V12_C05_BOSS_MECH_IDS: ReadonlySet<string> = new Set([
  V12_C05_ALTAR_PROTECTOR_ID,
  ...V12_C05_ANCESTOR_IDS,
]);

export const V12_C05_PREP_PUZZLE_IDS = {
  k02: 'puz_v12_c05_k02',
  k04: 'puz_v12_c05_k04',
  k05: 'puz_v12_c05_k05',
  k06: 'puz_v12_c05_k06',
  k07: 'puz_v12_c05_k07',
} as const;

// ---------------------------------------------------------------------------
// Frozen parameter table (mirrors frozen CONTENT-05 configs; validated by tool)
// ---------------------------------------------------------------------------
export const V12_C05_MECH_PARAMS = {
  protector: {
    phaseThresholds: [0.7, 0.35],
    intentStacksPerTwoAttacks: 1,
    intentAtkPerStack: 0.03,
    maxIntentStacks: 12,
    maxIntentStacksK02: 8,
    darkMarkIntervalSec: 14,
    darkMarkMaxTriggers: 3,
    darkMarkShieldRatio: 0.14,
    darkMarkShieldRatioK02: 0.09,
    darkMarkDurationSec: 5,
    darkMarkErosion: 6.0,
    darkMarkErosionK02: 3.5,
    phase3AtkBonus: 0.18,
    phase3AtkBonusK02: 0.1,
    phase3ShieldRatio: 0.12,
    phase3ShieldRatioK02: 0.07,
    maxShieldTriggersTotal: 4,
  },
  gaoyang: { attacksPerPoint: 3, pointsToTrigger: 5, healRatio: 0.06, maxTriggers: 4, capRatio: 0.24, capRatioK04: 0.144 },
  cangyuan: { cycleSec: 15, durationSec: 5, maxTriggers: 10, outputSuppress: 0.22, outputSuppressK04: 0.13, healSuppress: 0.25, healSuppressK04: 0.15 },
  moshu: { attacksPerStack: 2, threshold: 5, thresholdK04: 7, durationSec: 4, maxTriggers: 12, outputSuppress: 0.25, outputSuppressK04: 0.15 },
  qijin: { cycleSec: 12, maxTriggers: 15, multP1: 1.65, multP2: 1.85, multP3: 2.1, k05MultFactor: 0.75 },
  huanyou: { cycleSec: 15, durationSec: 5, maxTriggers: 10, healSuppress: 0.55, healSuppressK05: 0.33, phase3DmgReduction: 0.18, phase3DmgReductionK05: 0.11 },
  loushang: { maxStacks: 6, maxTriggers: 15, multP1: 2.0, multP3: 2.3, multK05P1: 1.5, multK05P3: 1.7 },
  mingyan: { thresholds: [0.28, 0.14], healRatio: 0.11, healRatioK06: 0.066, maxTriggers: 2 },
  xue: { cycleSec: 12, maxTriggers: 18, baseErosion: 8.0, baseErosionK06: 4.8 },
  chaoji: { cycleSec: 10, maxTriggers: 20, voidDmgTakenMult: 0.7, voidDmgTakenMultK07: 0.82, solidAtkMult: 1.2, solidDmgTakenMult: 1.2, solidDmgTakenMultK07: 1.28 },
  kuihuang: { p1ShieldRatio: 0.16, p1ShieldRatioK07: 0.096, p2AtkBonus: 0.16, p2AtkBonusK07: 0.096, p3CounterSec: 12, p3CounterMax: 3, p3CounterHpRatio: 0.04, p3CounterHpRatioK07: 0.024, hardMaxHitPct: 0.04 },
} as const;

function roundSec(n: number): number {
  return Math.round(n * 1e9) / 1e9;
}

export function isV12C05CombatMechMonster(monsterId: string | undefined | null): boolean {
  return Boolean(monsterId && V12_C05_BOSS_MECH_IDS.has(monsterId));
}

export function clearV12C05CombatRuntime(state: GameState): void {
  state.combat.c05Mech = undefined;
  // IMPL-D: clear Plateau terminal runtime alongside C05 runtime
  state.combat.c05TerminalMech = undefined;
}

// ---------------------------------------------------------------------------
// Preparation snapshot (authoritative: verified cleared C05 puzzle records only)
// ---------------------------------------------------------------------------
function isC05PuzzleAuthoritativelyCleared(state: GameState, puzzleId: string): boolean {
  const cfg: any = (VOLUME12_C05_PUZZLE_MAP as any)[puzzleId];
  const total = cfg?.stages?.length ?? 0;
  if (!total) return false;
  const rec = state.volume12?.c05?.puzzleProgress?.[puzzleId];
  if (!rec || !rec.cleared) return false;
  const completed = Array.isArray(rec.completedStages) ? rec.completedStages : [];
  for (let i = 1; i <= total; i += 1) {
    if (!completed.includes(i)) return false;
  }
  return true;
}

export function resolveVerifiedV12C05PrepSnapshot(state: GameState): CombatC05MechPrepSnapshot {
  const k02Cleared = isC05PuzzleAuthoritativelyCleared(state, V12_C05_PREP_PUZZLE_IDS.k02);
  const k04Cleared = isC05PuzzleAuthoritativelyCleared(state, V12_C05_PREP_PUZZLE_IDS.k04);
  const k05Cleared = isC05PuzzleAuthoritativelyCleared(state, V12_C05_PREP_PUZZLE_IDS.k05);
  const k06Cleared = isC05PuzzleAuthoritativelyCleared(state, V12_C05_PREP_PUZZLE_IDS.k06);
  const k07Cleared = isC05PuzzleAuthoritativelyCleared(state, V12_C05_PREP_PUZZLE_IDS.k07);
  const activePrepLabels: string[] = [];
  if (k02Cleared) activePrepLabels.push('K02');
  if (k04Cleared) activePrepLabels.push('K04');
  if (k05Cleared) activePrepLabels.push('K05');
  if (k06Cleared) activePrepLabels.push('K06');
  if (k07Cleared) activePrepLabels.push('K07');
  return { k02Cleared, k04Cleared, k05Cleared, k06Cleared, k07Cleared, activePrepLabels };
}

function emptyPrep(): CombatC05MechPrepSnapshot {
  return { k02Cleared: false, k04Cleared: false, k05Cleared: false, k06Cleared: false, k07Cleared: false, activePrepLabels: [] };
}

// ---------------------------------------------------------------------------
// Init / phase helpers
// ---------------------------------------------------------------------------
function resolvePhaseIndexFromHp(monster: MonsterDefinition, hp: number): number {
  const phases = monster.phases ?? [];
  if (phases.length === 0) return 1;
  const maxHp = monster.hp > 0 ? monster.hp : 1;
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  const sorted = [...phases].sort((a, b) => a.phaseIndex - b.phaseIndex);
  let cur = sorted[0]?.phaseIndex ?? 1;
  for (const p of sorted) {
    if (p.phaseIndex === 1) { cur = 1; continue; }
    if (ratio <= p.hpThresholdPct) cur = p.phaseIndex;
  }
  return cur;
}

function resolveProtectorPhase(monster: MonsterDefinition, hp: number): number {
  const maxHp = monster.hp > 0 ? monster.hp : 1;
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  const [t2, t3] = V12_C05_MECH_PARAMS.protector.phaseThresholds;
  if (ratio <= t3) return 3;
  if (ratio <= t2) return 2;
  return 1;
}

export function initV12C05MechState(
  state: GameState,
  monster: MonsterDefinition | undefined
): CombatC05MechState | undefined {
  if (!monster || !isV12C05CombatMechMonster(monster.id)) return undefined;
  const prep = resolveVerifiedV12C05PrepSnapshot(state);
  const isKuihuang = monster.id === 'v12_boss_ancestor_10_kuihuang';
  const initialShield = isKuihuang
    ? Math.max(0, Math.round(monster.hp * (prep.k07Cleared ? V12_C05_MECH_PARAMS.kuihuang.p1ShieldRatioK07 : V12_C05_MECH_PARAMS.kuihuang.p1ShieldRatio)))
    : 0;
  if (isKuihuang && initialShield > 0 && state.combat.bossPhaseState) {
    // Phase-engine path absorbs damage through bossPhaseState.shieldHp; keep both in sync.
    state.combat.bossPhaseState.shieldHp = initialShield;
    state.combat.bossPhaseState.shieldMaxHp = initialShield;
  }
  return {
    monsterId: monster.id,
    elapsedSec: 0,
    prepSnapshot: prep,
    effectiveAttackCount: 0,
    lastPhaseIndex: 1,
    protectorPhase: 1,
    intentStacks: 0,
    darkMarkRemainingSec: 0,
    darkMarkTimerSec: 0,
    darkMarkTriggers: 0,
    protectorFinalShieldUsed: false,
    shieldHp: initialShield,
    shieldMaxHp: initialShield,
    shieldTriggersUsed: isKuihuang && initialShield > 0 ? 1 : 0,
    totalHealAmount: 0,
    totalHealMaxHpRatio: 0,
    healTriggersUsed: 0,
    healPoints: 0,
    playerOutputSuppressRemainingSec: 0,
    playerOutputSuppressRatio: 0,
    playerHealSuppressRemainingSec: 0,
    playerHealSuppressRatio: 0,
    stacks: 0,
    decayRemainingSec: 0,
    specialPending: false,
    specialAttackCount: 0,
    energySec: 0,
    periodicTimerSec: 0,
    periodicTriggers: 0,
    domainRemainingSec: 0,
    reviveUsed1: false,
    reviveUsed2: false,
    revivesUsed: 0,
    corruptionPulseTimerSec: 0,
    corruptionPulseCount: 0,
    totalRawErosion: 0,
    totalNetErosion: 0,
    yinYangForm: 'solid',
    yinYangRemainingSec: V12_C05_MECH_PARAMS.chaoji.cycleSec,
    yinYangCycles: 0,
    kuihuangPhase: 1,
    kuihuangP1ShieldUsed: initialShield > 0,
    kuihuangCounterTimerSec: 0,
    kuihuangCounterUsed: 0,
  };
}

// ---------------------------------------------------------------------------
// Runtime modifiers (consumed by combatSystem & damage helpers)
// ---------------------------------------------------------------------------
export interface V12C05BossRuntimeModifiers {
  atkMult: number;
  bossDmgTakenMult: number;
  playerOutputSuppressRatio: number;
  playerHealSuppressRatio: number;
  isSpecialAttack: boolean;
}

export function getV12C05BossRuntimeModifiers(
  monster: MonsterDefinition,
  mech: CombatC05MechState | undefined
): V12C05BossRuntimeModifiers {
  const base: V12C05BossRuntimeModifiers = {
    atkMult: 1,
    bossDmgTakenMult: 1,
    playerOutputSuppressRatio: 0,
    playerHealSuppressRatio: 0,
    isSpecialAttack: false,
  };
  if (!mech || mech.monsterId !== monster.id) return base;
  const prep = mech.prepSnapshot;
  const P = V12_C05_MECH_PARAMS;

  switch (monster.id) {
    case V12_C05_ALTAR_PROTECTOR_ID: {
      const maxStacks = prep.k02Cleared ? P.protector.maxIntentStacksK02 : P.protector.maxIntentStacks;
      const stacks = Math.max(0, Math.min(maxStacks, mech.intentStacks));
      let atkMult = 1 + stacks * P.protector.intentAtkPerStack;
      if (mech.protectorPhase >= 3) {
        atkMult *= 1 + (prep.k02Cleared ? P.protector.phase3AtkBonusK02 : P.protector.phase3AtkBonus);
      }
      base.atkMult = atkMult;
      break;
    }
    case 'v12_boss_ancestor_02_cangyuan':
      if (mech.domainRemainingSec > 0) {
        base.playerOutputSuppressRatio = prep.k04Cleared ? P.cangyuan.outputSuppressK04 : P.cangyuan.outputSuppress;
        base.playerHealSuppressRatio = prep.k04Cleared ? P.cangyuan.healSuppressK04 : P.cangyuan.healSuppress;
      }
      break;
    case 'v12_boss_ancestor_03_moshu':
      if (mech.decayRemainingSec > 0) {
        base.playerOutputSuppressRatio = prep.k04Cleared ? P.moshu.outputSuppressK04 : P.moshu.outputSuppress;
      }
      break;
    case 'v12_boss_ancestor_04_qijin':
      if (mech.specialPending) {
        base.isSpecialAttack = true;
        const phase = mech.lastPhaseIndex;
        const raw = phase >= 3 ? P.qijin.multP3 : phase === 2 ? P.qijin.multP2 : P.qijin.multP1;
        base.atkMult = prep.k05Cleared ? raw * P.qijin.k05MultFactor : raw;
      }
      break;
    case 'v12_boss_ancestor_05_huanyou':
      if (mech.playerHealSuppressRemainingSec > 0) {
        base.playerHealSuppressRatio = prep.k05Cleared ? P.huanyou.healSuppressK05 : P.huanyou.healSuppress;
      }
      if (mech.lastPhaseIndex >= 3) {
        base.bossDmgTakenMult *= 1 - (prep.k05Cleared ? P.huanyou.phase3DmgReductionK05 : P.huanyou.phase3DmgReduction);
      }
      break;
    case 'v12_boss_ancestor_06_loushang':
      if (mech.specialPending) {
        base.isSpecialAttack = true;
        const p3 = mech.lastPhaseIndex >= 3;
        base.atkMult = prep.k05Cleared ? (p3 ? P.loushang.multK05P3 : P.loushang.multK05P1) : (p3 ? P.loushang.multP3 : P.loushang.multP1);
      }
      break;
    case 'v12_boss_ancestor_09_chaoji':
      if (mech.yinYangForm === 'void') {
        base.bossDmgTakenMult *= prep.k07Cleared ? P.chaoji.voidDmgTakenMultK07 : P.chaoji.voidDmgTakenMult;
      } else {
        base.atkMult *= P.chaoji.solidAtkMult;
        base.bossDmgTakenMult *= prep.k07Cleared ? P.chaoji.solidDmgTakenMultK07 : P.chaoji.solidDmgTakenMult;
      }
      break;
    case 'v12_boss_ancestor_10_kuihuang':
      if (mech.kuihuangPhase >= 2) {
        base.atkMult *= 1 + (prep.k07Cleared ? P.kuihuang.p2AtkBonusK07 : P.kuihuang.p2AtkBonus);
      }
      break;
    default:
      break;
  }
  return base;
}

export interface V12C05LogEntry {
  message: string;
  highlight?: 'gold' | 'jade' | 'cinnabar' | 'rare';
}

export interface V12C05TickResult {
  logs: V12C05LogEntry[];
  terminalTransitioned: boolean;
}

function pushLog(logs: V12C05LogEntry[], message: string, highlight?: V12C05LogEntry['highlight']) {
  logs.push({ message, highlight });
}

// ---------------------------------------------------------------------------
// Protector helpers
// ---------------------------------------------------------------------------
function triggerProtectorDarkMark(
  state: GameState | undefined,
  monster: MonsterDefinition,
  mech: CombatC05MechState,
  logs: V12C05LogEntry[],
  options?: { now?: number; isOffline?: boolean }
): void {
  const P = V12_C05_MECH_PARAMS.protector;
  if (mech.darkMarkTriggers >= P.darkMarkMaxTriggers) return;
  if (mech.shieldTriggersUsed >= P.maxShieldTriggersTotal) return;
  mech.darkMarkTriggers += 1;
  const shieldRatio = mech.prepSnapshot.k02Cleared ? P.darkMarkShieldRatioK02 : P.darkMarkShieldRatio;
  const shieldAmount = Math.max(0, Math.round(monster.hp * shieldRatio));
  mech.shieldHp = Math.max(mech.shieldHp, shieldAmount);
  mech.shieldMaxHp = Math.max(mech.shieldMaxHp, shieldAmount);
  mech.shieldTriggersUsed += 1;
  mech.darkMarkRemainingSec = P.darkMarkDurationSec;
  const baseErosion = mech.prepSnapshot.k02Cleared ? P.darkMarkErosionK02 : P.darkMarkErosion;
  let erosionNote = '';
  if (state && Number.isFinite(baseErosion) && baseErosion > 0 && Number.isFinite(options?.now)) {
    const res = applyV12Corruption(state, baseErosion, monster.mapId, {
      isOffline: Boolean(options?.isOffline),
      now: options!.now!,
      sourceLabel: `${monster.name}·祭道黑暗印`,
    });
    erosionNote = `，侵蚀 +${res.netDelta.toFixed(2)}（基础 ${baseErosion}×(1-抗蚀)）`;
  }
  pushLog(
    logs,
    `【祭道黑暗印】${monster.name} 展开 ${Math.round(shieldRatio * 100)}% 最大HP护盾（持续 ${P.darkMarkDurationSec}s，第 ${mech.darkMarkTriggers}/${P.darkMarkMaxTriggers} 次）${erosionNote}！`,
    'cinnabar'
  );
}

function triggerProtectorFinalShield(monster: MonsterDefinition, mech: CombatC05MechState, logs: V12C05LogEntry[]): void {
  const P = V12_C05_MECH_PARAMS.protector;
  if (mech.protectorFinalShieldUsed || mech.shieldTriggersUsed >= P.maxShieldTriggersTotal) return;
  mech.protectorFinalShieldUsed = true;
  const ratio = mech.prepSnapshot.k02Cleared ? P.phase3ShieldRatioK02 : P.phase3ShieldRatio;
  const amount = Math.max(0, Math.round(monster.hp * ratio));
  mech.shieldHp = Math.max(mech.shieldHp, amount);
  mech.shieldMaxHp = Math.max(mech.shieldMaxHp, amount);
  mech.shieldTriggersUsed += 1;
  pushLog(
    logs,
    `【万祖护法】${monster.name} 进入终阶，ATK +${Math.round((mech.prepSnapshot.k02Cleared ? P.phase3AtkBonusK02 : P.phase3AtkBonus) * 100)}%，凝聚 ${Math.round(ratio * 100)}% 最大HP终盾（仅 1 次）！`,
    'cinnabar'
  );
}

// ---------------------------------------------------------------------------
// Effective attack recording
// ---------------------------------------------------------------------------
export function recordV12C05EffectiveBossAttack(
  state: GameState,
  monster: MonsterDefinition,
  currentMonsterHp: number,
  mech: CombatC05MechState | undefined,
  options: { actualPlayerHpDamage: number; wasSpecialAttack: boolean }
): V12C05TickResult {
  const logs: V12C05LogEntry[] = [];
  if (!mech || mech.monsterId !== monster.id || !(options.actualPlayerHpDamage > 0) || currentMonsterHp <= 0) {
    return { logs, terminalTransitioned: false };
  }
  mech.effectiveAttackCount += 1;
  if (options.wasSpecialAttack) {
    // Special attack replaces the normal attack: no extra attack event, no stack gain.
    return { logs, terminalTransitioned: false };
  }
  const prep = mech.prepSnapshot;
  const P = V12_C05_MECH_PARAMS;

  switch (monster.id) {
    case V12_C05_ALTAR_PROTECTOR_ID: {
      if (mech.protectorPhase === 1) {
        const maxStacks = prep.k02Cleared ? P.protector.maxIntentStacksK02 : P.protector.maxIntentStacks;
        if (mech.effectiveAttackCount % 2 === 0 && mech.intentStacks < maxStacks) {
          mech.intentStacks += 1;
          if (mech.intentStacks === maxStacks) {
            pushLog(logs, `【不朽战意】${monster.name} 战意叠满 ${maxStacks} 层（ATK +${maxStacks * 3}%）！`, 'cinnabar');
          }
        }
      }
      break;
    }
    case 'v12_boss_ancestor_01_gaoyang': {
      const G = P.gaoyang;
      if (mech.healTriggersUsed >= G.maxTriggers) break;
      mech.healPoints += 1;
      if (mech.healPoints >= G.pointsToTrigger) {
        mech.healPoints = 0;
        const capRatio = prep.k04Cleared ? G.capRatioK04 : G.capRatio;
        const capTotalHp = Math.round(monster.hp * capRatio);
        const remainingCap = Math.max(0, capTotalHp - mech.totalHealAmount);
        const desired = Math.round(monster.hp * G.healRatio);
        const roomToMax = Math.max(0, monster.hp - currentMonsterHp);
        const actualHeal = Math.max(0, Math.min(desired, remainingCap, roomToMax));
        if (actualHeal > 0) {
          state.combat.monsterHp = currentMonsterHp + actualHeal;
          mech.totalHealAmount += actualHeal;
          mech.totalHealMaxHpRatio = mech.totalHealAmount / Math.max(1, monster.hp);
          mech.healTriggersUsed += 1;
          pushLog(
            logs,
            `【血源重构】${monster.name} 消耗 5 点血源恢复生命（累计 ${(mech.totalHealMaxHpRatio * 100).toFixed(2).replace(/\.?0+$/, '')}% / ${Math.round(capRatio * 100)}% 上限）。`,
            'cinnabar'
          );
        }
      }
      break;
    }
    case 'v12_boss_ancestor_03_moshu': {
      const M = P.moshu;
      if (mech.decayRemainingSec > 0) break;
      if (mech.effectiveAttackCount % M.attacksPerStack !== 0) break;
      const threshold = prep.k04Cleared ? M.thresholdK04 : M.threshold;
      mech.stacks = Math.min(threshold, mech.stacks + 1);
      if (mech.stacks >= threshold) {
        if (mech.periodicTriggers < M.maxTriggers) {
          mech.decayRemainingSec = M.durationSec;
          mech.playerOutputSuppressRemainingSec = M.durationSec;
          mech.playerOutputSuppressRatio = prep.k04Cleared ? M.outputSuppressK04 : M.outputSuppress;
          mech.periodicTriggers += 1;
          pushLog(
            logs,
            `【道则侵染】${monster.name} 叠满 ${threshold} 层，触发 ${M.durationSec}s 道则衰减（玩家输出 -${Math.round(mech.playerOutputSuppressRatio * 100)}%，期间停止叠层）！`,
            'cinnabar'
          );
        } else {
          mech.stacks = 0;
        }
      }
      break;
    }
    case 'v12_boss_ancestor_06_loushang': {
      const L = P.loushang;
      if (!mech.specialPending) {
        mech.stacks = Math.min(L.maxStacks, mech.stacks + 1);
        if (mech.stacks >= L.maxStacks && mech.specialAttackCount < L.maxTriggers) {
          mech.specialPending = true;
          pushLog(logs, `【葬世蓄势】${monster.name} 蓄满 ${L.maxStacks} 层葬世印记，下次攻击转为强化重击！`, 'cinnabar');
        }
      }
      break;
    }
    default:
      break;
  }
  return { logs, terminalTransitioned: false };
}

// ---------------------------------------------------------------------------
// Special attack consumption (replaces normal attack; never an extra event)
// ---------------------------------------------------------------------------
export function consumeV12C05SpecialAttackOnSwing(
  monster: MonsterDefinition,
  mech: CombatC05MechState | undefined
): { wasSpecialAttack: boolean; logs: V12C05LogEntry[] } {
  const logs: V12C05LogEntry[] = [];
  if (!mech || mech.monsterId !== monster.id || !mech.specialPending) {
    return { wasSpecialAttack: false, logs };
  }
  const P = V12_C05_MECH_PARAMS;
  mech.specialPending = false;
  mech.specialAttackCount += 1;
  if (monster.id === 'v12_boss_ancestor_06_loushang') {
    const p3 = mech.lastPhaseIndex >= 3;
    const mult = mech.prepSnapshot.k05Cleared ? (p3 ? P.loushang.multK05P3 : P.loushang.multK05P1) : (p3 ? P.loushang.multP3 : P.loushang.multP1);
    mech.stacks = 0;
    pushLog(logs, `【葬世重击】${monster.name} 倾泻 6 层蓄势打出 ${mult}× 强化重击（替代普攻并清零层数）！`, 'cinnabar');
  } else if (monster.id === 'v12_boss_ancestor_04_qijin') {
    const phase = mech.lastPhaseIndex;
    const raw = phase >= 3 ? P.qijin.multP3 : phase === 2 ? P.qijin.multP2 : P.qijin.multP1;
    const mult = mech.prepSnapshot.k05Cleared ? raw * P.qijin.k05MultFactor : raw;
    mech.energySec = 0;
    pushLog(logs, `【劫火余烬】${monster.name} 释放蓄满劫火，以 ${mult.toFixed(2)}× 强化攻击替代本次普攻！`, 'cinnabar');
  }
  return { wasSpecialAttack: true, logs };
}

// ---------------------------------------------------------------------------
// Damage application for non-phase C05 bosses (altar protector)
// ---------------------------------------------------------------------------
export interface V12C05DamageApplyResult {
  nextMonsterHp: number;
  hpDamageDealt: number;
  shieldDamageDealt: number;
  mitigatedDamage: number;
  logs: V12C05LogEntry[];
}

export function applyV12C05PostDamageHooks(
  state: GameState,
  monster: MonsterDefinition,
  hpAfter: number,
  mech: CombatC05MechState | undefined
): { hp: number; logs: V12C05LogEntry[] } {
  const logs: V12C05LogEntry[] = [];
  if (!mech || mech.monsterId !== monster.id) return { hp: hpAfter, logs };
  if (monster.id !== 'v12_boss_ancestor_07_mingyan') return { hp: hpAfter, logs };
  const P = V12_C05_MECH_PARAMS.mingyan;
  const healRatio = mech.prepSnapshot.k06Cleared ? P.healRatioK06 : P.healRatio;
  let hp = hpAfter;
  if (!mech.reviveUsed1 && hp <= monster.hp * P.thresholds[0]) {
    mech.reviveUsed1 = true;
    mech.revivesUsed += 1;
    const healAmt = Math.round(monster.hp * healRatio);
    const next = Math.min(monster.hp, Math.max(1, hp) + healAmt);
    const actual = Math.max(0, next - Math.max(0, hp));
    mech.totalHealAmount += actual;
    mech.totalHealMaxHpRatio = mech.totalHealAmount / Math.max(1, monster.hp);
    mech.healTriggersUsed += 1;
    hp = next;
    pushLog(logs, `【逆命回溯】${monster.name} 跌破 ${Math.round(P.thresholds[0] * 100)}% 阈值，触发第 1/2 次战斗内回溯（+${Math.round(healRatio * 100)}% 最大HP，不重置阶段/护盾/次数，非世界复生）！`, 'cinnabar');
  }
  if (!mech.reviveUsed2 && hp <= monster.hp * P.thresholds[1]) {
    mech.reviveUsed2 = true;
    mech.revivesUsed += 1;
    const healAmt = Math.round(monster.hp * healRatio);
    const next = Math.min(monster.hp, Math.max(1, hp) + healAmt);
    const actual = Math.max(0, next - Math.max(0, hp));
    mech.totalHealAmount += actual;
    mech.totalHealMaxHpRatio = mech.totalHealAmount / Math.max(1, monster.hp);
    mech.healTriggersUsed += 1;
    hp = next;
    pushLog(logs, `【逆命回溯】${monster.name} 跌破 ${Math.round(P.thresholds[1] * 100)}% 阈值，触发第 2/2 次战斗内回溯（+${Math.round(healRatio * 100)}% 最大HP，2 次用尽不再触发）！`, 'cinnabar');
  }
  return { hp, logs };
}

export function applyV12C05BossDamage(
  monster: MonsterDefinition,
  currentHp: number,
  rawDamage: number,
  mech: CombatC05MechState | undefined,
  options?: { state?: GameState; now?: number; isOffline?: boolean }
): V12C05DamageApplyResult {
  const logs: V12C05LogEntry[] = [];
  if (!mech || mech.monsterId !== monster.id) {
    const nextHp = Math.max(0, currentHp - Math.max(1, Math.round(rawDamage)));
    return { nextMonsterHp: nextHp, hpDamageDealt: Math.max(0, currentHp - nextHp), shieldDamageDealt: 0, mitigatedDamage: rawDamage, logs };
  }
  const mods = getV12C05BossRuntimeModifiers(monster, mech);
  const afterSuppress = rawDamage * (1 - mods.playerOutputSuppressRatio);
  const dmgAfterMech = Math.max(1, Math.round(afterSuppress * mods.bossDmgTakenMult));
  let remaining = dmgAfterMech;
  let shieldDamageDealt = 0;
  if (mech.shieldHp > 0) {
    shieldDamageDealt = Math.min(mech.shieldHp, remaining);
    mech.shieldHp = Math.max(0, mech.shieldHp - shieldDamageDealt);
    remaining -= shieldDamageDealt;
  }
  if (remaining <= 0) {
    return { nextMonsterHp: currentHp, hpDamageDealt: 0, shieldDamageDealt, mitigatedDamage: dmgAfterMech, logs };
  }
  let nextHp = Math.max(0, currentHp - remaining);
  if (monster.id === V12_C05_ALTAR_PROTECTOR_ID) {
    const P = V12_C05_MECH_PARAMS.protector;
    const [t2, t3] = P.phaseThresholds;
    if (mech.protectorPhase === 1 && nextHp <= monster.hp * t2 && currentHp > monster.hp * t2) {
      nextHp = Math.max(1, Math.round(monster.hp * t2));
      mech.protectorPhase = 2;
      mech.darkMarkTimerSec = 0;
      mech.intentStacks = Math.min(mech.intentStacks, mech.prepSnapshot.k02Cleared ? P.maxIntentStacksK02 : P.maxIntentStacks);
      pushLog(logs, `【首领换阶】${monster.name} 进入第二阶段【祭道黑暗印】！`, 'cinnabar');
      triggerProtectorDarkMark(options?.state, monster, mech, logs, { now: options?.now, isOffline: options?.isOffline });
    } else if (mech.protectorPhase === 2 && nextHp <= monster.hp * t3 && currentHp > monster.hp * t3) {
      nextHp = Math.max(1, Math.round(monster.hp * t3));
      mech.protectorPhase = 3;
      mech.darkMarkRemainingSec = 0;
      pushLog(logs, `【首领换阶】${monster.name} 进入第三阶段【万祖护法】！`, 'cinnabar');
      triggerProtectorFinalShield(monster, mech, logs);
    }
  }
  if (options?.state) {
    const hook = applyV12C05PostDamageHooks(options.state, monster, nextHp, mech);
    nextHp = hook.hp;
    logs.push(...hook.logs);
  }
  return {
    nextMonsterHp: nextHp,
    hpDamageDealt: Math.max(0, currentHp - nextHp),
    shieldDamageDealt,
    mitigatedDamage: dmgAfterMech,
    logs,
  };
}

// ---------------------------------------------------------------------------
// Periodic ticking (phase-boundaries & finite budgets)
// ---------------------------------------------------------------------------
export function tickV12C05CombatMechanics(
  state: GameState,
  monster: MonsterDefinition,
  dt: number,
  options: { now: number; isOffline?: boolean }
): V12C05TickResult {
  const logs: V12C05LogEntry[] = [];
  const mech = state.combat.c05Mech;
  if (!mech || mech.monsterId !== monster.id || !Number.isFinite(dt) || dt <= 0) {
    return { logs, terminalTransitioned: false };
  }
  if (!Number.isFinite(mech.elapsedSec)) mech.elapsedSec = 0;
  mech.elapsedSec = roundSec(mech.elapsedSec + dt);
  const hp = state.combat.monsterHp;
  if (!Number.isFinite(hp) || hp <= 0) return { logs, terminalTransitioned: false };
  if (monster.phases && monster.phases.length > 0) {
    mech.lastPhaseIndex = resolvePhaseIndexFromHp(monster, hp);
  }
  const prep = mech.prepSnapshot;
  const P = V12_C05_MECH_PARAMS;

  switch (monster.id) {
    case V12_C05_ALTAR_PROTECTOR_ID: {
      const curPhase = resolveProtectorPhase(monster, hp);
      if (curPhase > mech.protectorPhase) mech.protectorPhase = curPhase;
      if (mech.darkMarkRemainingSec > 0) {
        mech.darkMarkRemainingSec = Math.max(0, roundSec(mech.darkMarkRemainingSec - dt));
        if (mech.darkMarkRemainingSec <= 0) {
          mech.shieldHp = 0;
          pushLog(logs, `【祭道黑暗印】${monster.name} 黑暗印护盾消散。`, 'gold');
        }
      }
      if (mech.protectorPhase === 2) {
        mech.darkMarkTimerSec = roundSec(mech.darkMarkTimerSec + dt);
        let guard = 0;
        while (mech.darkMarkTimerSec >= P.protector.darkMarkIntervalSec && guard < 4) {
          guard += 1;
          mech.darkMarkTimerSec = roundSec(mech.darkMarkTimerSec - P.protector.darkMarkIntervalSec);
          triggerProtectorDarkMark(state, monster, mech, logs, { now: options.now, isOffline: options.isOffline });
        }
      }
      break;
    }
    case 'v12_boss_ancestor_02_cangyuan': {
      const C = P.cangyuan;
      if (mech.domainRemainingSec > 0) {
        mech.domainRemainingSec = Math.max(0, roundSec(mech.domainRemainingSec - dt));
        if (mech.domainRemainingSec <= 0) {
          pushLog(logs, `【沉渊压制】${monster.name} 沉渊领域消散，玩家输出与恢复压制解除。`, 'gold');
        }
      }
      mech.periodicTimerSec = roundSec(mech.periodicTimerSec + dt);
      if (mech.periodicTriggers < C.maxTriggers && mech.periodicTimerSec >= C.cycleSec) {
        mech.periodicTimerSec = roundSec(mech.periodicTimerSec - C.cycleSec);
        mech.periodicTriggers += 1;
        mech.domainRemainingSec = C.durationSec;
        pushLog(
          logs,
          `【沉渊压制】${monster.name} 展开沉渊领域（${C.durationSec}s）：玩家输出 -${Math.round((prep.k04Cleared ? C.outputSuppressK04 : C.outputSuppress) * 100)}%、恢复 -${Math.round((prep.k04Cleared ? C.healSuppressK04 : C.healSuppress) * 100)}%（第 ${mech.periodicTriggers}/${C.maxTriggers} 次）。`,
          'cinnabar'
        );
      }
      break;
    }
    case 'v12_boss_ancestor_03_moshu': {
      if (mech.decayRemainingSec > 0) {
        mech.decayRemainingSec = Math.max(0, roundSec(mech.decayRemainingSec - dt));
        mech.playerOutputSuppressRemainingSec = mech.decayRemainingSec;
        if (mech.decayRemainingSec <= 0) {
          mech.stacks = 0;
          mech.playerOutputSuppressRatio = 0;
          pushLog(logs, `【道则侵染】${monster.name} 道则衰减结束，侵染层数清零。`, 'gold');
        }
      }
      break;
    }
    case 'v12_boss_ancestor_04_qijin': {
      const Q = P.qijin;
      if (!mech.specialPending && mech.specialAttackCount < Q.maxTriggers) {
        mech.energySec = roundSec(mech.energySec + dt);
        if (mech.energySec >= Q.cycleSec) {
          mech.energySec = roundSec(mech.energySec - Q.cycleSec);
          mech.specialPending = true;
          pushLog(logs, `【劫火余烬】${monster.name} 蓄满劫火能量，下次普攻将转为强化攻击！`, 'cinnabar');
        }
      }
      break;
    }
    case 'v12_boss_ancestor_05_huanyou': {
      const H = P.huanyou;
      if (mech.playerHealSuppressRemainingSec > 0) {
        mech.playerHealSuppressRemainingSec = Math.max(0, roundSec(mech.playerHealSuppressRemainingSec - dt));
        if (mech.playerHealSuppressRemainingSec <= 0) {
          pushLog(logs, `【生机封禁】${monster.name} 恢复压制结束。`, 'gold');
        }
      }
      mech.periodicTimerSec = roundSec(mech.periodicTimerSec + dt);
      if (mech.periodicTriggers < H.maxTriggers && mech.periodicTimerSec >= H.cycleSec) {
        mech.periodicTimerSec = roundSec(mech.periodicTimerSec - H.cycleSec);
        mech.periodicTriggers += 1;
        mech.playerHealSuppressRemainingSec = H.durationSec;
        pushLog(
          logs,
          `【生机封禁】${monster.name} 施加 ${H.durationSec}s 恢复压制（-${Math.round((prep.k05Cleared ? H.healSuppressK05 : H.healSuppress) * 100)}%，不封锁全部恢复；第 ${mech.periodicTriggers}/${H.maxTriggers} 次）。`,
          'cinnabar'
        );
      }
      break;
    }
    case 'v12_boss_ancestor_08_xue': {
      const X = P.xue;
      mech.corruptionPulseTimerSec = roundSec(mech.corruptionPulseTimerSec + dt);
      let guard = 0;
      while (mech.corruptionPulseCount < X.maxTriggers && mech.corruptionPulseTimerSec >= X.cycleSec && guard < 4) {
        guard += 1;
        mech.corruptionPulseTimerSec = roundSec(mech.corruptionPulseTimerSec - X.cycleSec);
        mech.corruptionPulseCount += 1;
        const base = prep.k06Cleared ? X.baseErosionK06 : X.baseErosion;
        if (Number.isFinite(options.now)) {
          const res = applyV12Corruption(state, base, monster.mapId, {
            isOffline: Boolean(options.isOffline),
            now: options.now,
            sourceLabel: `${monster.name}·不祥共振`,
          });
          mech.totalRawErosion += res.rawDelta;
          mech.totalNetErosion += res.netDelta;
          pushLog(
            logs,
            `【不祥共振】${monster.name} 侵蚀脉冲（基础 ${base}×(1-抗蚀)）：实际 +${res.netDelta.toFixed(2)}（第 ${mech.corruptionPulseCount}/${X.maxTriggers} 次）。`,
            'cinnabar'
          );
        }
        if (state.volume12?.endingLocked) break;
      }
      break;
    }
    case 'v12_boss_ancestor_09_chaoji': {
      const C = P.chaoji;
      mech.yinYangRemainingSec = Math.max(0, roundSec(mech.yinYangRemainingSec - dt));
      if (mech.yinYangRemainingSec <= 0) {
        if (mech.yinYangCycles < C.maxTriggers) {
          mech.yinYangCycles += 1;
          mech.yinYangForm = mech.yinYangForm === 'void' ? 'solid' : 'void';
          mech.yinYangRemainingSec = C.cycleSec;
          pushLog(
            logs,
            mech.yinYangForm === 'void'
              ? `【虚实交替】${monster.name} 转入虚无态（减伤 +${Math.round((1 - (prep.k07Cleared ? C.voidDmgTakenMultK07 : C.voidDmgTakenMult)) * 100)}%，10s）。`
              : `【虚实交替】${monster.name} 转入实体态（ATK +20%，受击易伤 +${Math.round(((prep.k07Cleared ? C.solidDmgTakenMultK07 : C.solidDmgTakenMult) - 1) * 100)}%，10s）。`,
            'cinnabar'
          );
        } else {
          mech.yinYangForm = 'solid';
          mech.yinYangRemainingSec = C.cycleSec;
        }
      }
      break;
    }
    case 'v12_boss_ancestor_10_kuihuang': {
      const K = P.kuihuang;
      if (mech.lastPhaseIndex >= 3) mech.kuihuangPhase = 3;
      else if (mech.lastPhaseIndex >= 2) mech.kuihuangPhase = 2;
      else mech.kuihuangPhase = 1;
      if (state.combat.bossPhaseState && state.combat.bossPhaseState.monsterId === monster.id) {
        mech.shieldHp = state.combat.bossPhaseState.shieldHp;
        mech.shieldMaxHp = Math.max(mech.shieldMaxHp, state.combat.bossPhaseState.shieldMaxHp);
      }
      if (mech.kuihuangPhase >= 3 && mech.kuihuangCounterUsed < K.p3CounterMax) {
        mech.kuihuangCounterTimerSec = roundSec(mech.kuihuangCounterTimerSec + dt);
        let guard = 0;
        while (mech.kuihuangCounterTimerSec >= K.p3CounterSec && mech.kuihuangCounterUsed < K.p3CounterMax && guard < 3) {
          guard += 1;
          mech.kuihuangCounterTimerSec = roundSec(mech.kuihuangCounterTimerSec - K.p3CounterSec);
          mech.kuihuangCounterUsed += 1;
          const maxHp = computeDerivedStats(state).maxHp;
          const ratio = prep.k07Cleared ? K.p3CounterHpRatioK07 : K.p3CounterHpRatio;
          const dmg = Math.max(1, Math.round(maxHp * ratio));
          const before = state.currentHp;
          state.currentHp = Math.max(1, before - dmg);
          const actual = before - state.currentHp;
          pushLog(
            logs,
            `【归源反击】${monster.name} 有限反震 ${Math.round(ratio * 100)}% 最大HP（实际 ${actual} 点，第 ${mech.kuihuangCounterUsed}/${K.p3CounterMax} 次，不触发叠层/额外攻击事件）。`,
            'cinnabar'
          );
        }
      }
      break;
    }
    default:
      break;
  }
  return { logs, terminalTransitioned: false };
}

// ---------------------------------------------------------------------------
// HUD snapshot (pure read-only; only fields relevant to the active boss)
// ---------------------------------------------------------------------------
export interface V12C05CombatHudBadge {
  title: string;
  formalMechanismTag?: string;
  items: Array<{ label: string; value: string; tone?: 'gold' | 'jade' | 'cinnabar' | 'blue' }>;
}

export function getV12C05CombatHudSnapshot(
  state: GameState,
  monster: MonsterDefinition | undefined
): V12C05CombatHudBadge | null {
  if (!monster || !isV12C05CombatMechMonster(monster.id)) return null;
  const mech = state.combat.c05Mech;
  if (!mech || mech.monsterId !== monster.id) return null;
  const prep = mech.prepSnapshot;
  const P = V12_C05_MECH_PARAMS;
  const items: V12C05CombatHudBadge['items'] = [];
  const prepValue = prep.activePrepLabels.length > 0 ? prep.activePrepLabels.join(' + ') : '未取得';
  const prepTone = prep.activePrepLabels.length > 0 ? 'jade' : 'gold';

  switch (monster.id) {
    case V12_C05_ALTAR_PROTECTOR_ID: {
      const maxStacks = prep.k02Cleared ? P.protector.maxIntentStacksK02 : P.protector.maxIntentStacks;
      const phaseName = mech.protectorPhase === 1 ? '不朽战意' : mech.protectorPhase === 2 ? '祭道黑暗印' : '万祖护法';
      items.push(
        { label: '阶段', value: `${mech.protectorPhase}/3 · ${phaseName}`, tone: mech.protectorPhase === 3 ? 'cinnabar' : mech.protectorPhase === 2 ? 'gold' : 'blue' },
        { label: '战意叠层', value: `${mech.intentStacks}/${maxStacks}（ATK +${mech.intentStacks * 3}%）`, tone: mech.intentStacks > 0 ? 'cinnabar' : 'jade' },
        { label: '黑暗印护盾', value: mech.shieldHp > 0 ? `${mech.shieldHp.toExponential(2)}（余 ${mech.darkMarkRemainingSec.toFixed(1)}s）` : '无', tone: mech.shieldHp > 0 ? 'blue' : 'gold' },
        { label: '黑暗印次数', value: `${mech.darkMarkTriggers}/${P.protector.darkMarkMaxTriggers}`, tone: 'gold' },
        { label: '护盾总次数', value: `${mech.shieldTriggersUsed}/${P.protector.maxShieldTriggersTotal}`, tone: 'gold' },
        { label: '战前准备', value: prep.k02Cleared ? 'K02 已就绪' : '未取得', tone: prepTone },
        { label: '有效攻击', value: `${mech.effectiveAttackCount} 次`, tone: 'blue' }
      );
      return { title: '祭坛护法安澜 · 三阶段护法', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_01_gaoyang': {
      const capRatio = prep.k04Cleared ? P.gaoyang.capRatioK04 : P.gaoyang.capRatio;
      items.push(
        { label: '血源点数', value: `${mech.healPoints}/${P.gaoyang.pointsToTrigger}`, tone: 'gold' },
        { label: '回血次数', value: `${mech.healTriggersUsed}/${P.gaoyang.maxTriggers}`, tone: 'gold' },
        { label: '回血预算', value: `${(mech.totalHealMaxHpRatio * 100).toFixed(1)}% / ${Math.round(capRatio * 100)}%`, tone: 'blue' },
        { label: '战前准备', value: prep.k04Cleared ? 'K04 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·高阳 · 血源重构', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_02_cangyuan': {
      items.push(
        { label: '沉渊领域', value: mech.domainRemainingSec > 0 ? `生效中 · 余 ${mech.domainRemainingSec.toFixed(1)}s` : `未展开（下次 ${Math.max(0, P.cangyuan.cycleSec - mech.periodicTimerSec).toFixed(1)}s）`, tone: mech.domainRemainingSec > 0 ? 'cinnabar' : 'blue' },
        { label: '触发次数', value: `${mech.periodicTriggers}/${P.cangyuan.maxTriggers}`, tone: 'gold' },
        { label: '压制效果', value: `输出 -${Math.round((prep.k04Cleared ? P.cangyuan.outputSuppressK04 : P.cangyuan.outputSuppress) * 100)}% · 恢复 -${Math.round((prep.k04Cleared ? P.cangyuan.healSuppressK04 : P.cangyuan.healSuppress) * 100)}%`, tone: 'cinnabar' },
        { label: '战前准备', value: prep.k04Cleared ? 'K04 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·沧渊 · 沉渊压制', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_03_moshu': {
      const threshold = prep.k04Cleared ? P.moshu.thresholdK04 : P.moshu.threshold;
      items.push(
        { label: '侵染层数', value: `${mech.stacks}/${threshold}`, tone: mech.stacks > 0 ? 'cinnabar' : 'jade' },
        { label: '道则衰减', value: mech.decayRemainingSec > 0 ? `余 ${mech.decayRemainingSec.toFixed(1)}s（输出 -${Math.round((prep.k04Cleared ? P.moshu.outputSuppressK04 : P.moshu.outputSuppress) * 100)}%）` : '未触发', tone: mech.decayRemainingSec > 0 ? 'cinnabar' : 'blue' },
        { label: '衰减次数', value: `${mech.periodicTriggers}/${P.moshu.maxTriggers}`, tone: 'gold' },
        { label: '战前准备', value: prep.k04Cleared ? 'K04 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·墨殊 · 道则侵染', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_04_qijin': {
      items.push(
        { label: '劫火蓄能', value: mech.specialPending ? '已蓄满 · 下次普攻强化' : `${mech.energySec.toFixed(1)}/${P.qijin.cycleSec}s`, tone: mech.specialPending ? 'cinnabar' : 'blue' },
        { label: '强化次数', value: `${mech.specialAttackCount}/${P.qijin.maxTriggers}`, tone: 'gold' },
        { label: '当前阶段倍率', value: `×${((mech.lastPhaseIndex >= 3 ? P.qijin.multP3 : mech.lastPhaseIndex === 2 ? P.qijin.multP2 : P.qijin.multP1) * (prep.k05Cleared ? P.qijin.k05MultFactor : 1)).toFixed(2)}`, tone: 'cinnabar' },
        { label: '战前准备', value: prep.k05Cleared ? 'K05 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·祁烬 · 劫火余烬', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_05_huanyou': {
      items.push(
        { label: '恢复压制', value: mech.playerHealSuppressRemainingSec > 0 ? `余 ${mech.playerHealSuppressRemainingSec.toFixed(1)}s（-${Math.round((prep.k05Cleared ? P.huanyou.healSuppressK05 : P.huanyou.healSuppress) * 100)}%）` : '未生效', tone: mech.playerHealSuppressRemainingSec > 0 ? 'cinnabar' : 'blue' },
        { label: '触发次数', value: `${mech.periodicTriggers}/${P.huanyou.maxTriggers}`, tone: 'gold' },
        { label: 'P3 减伤', value: mech.lastPhaseIndex >= 3 ? `+${Math.round((prep.k05Cleared ? P.huanyou.phase3DmgReductionK05 : P.huanyou.phase3DmgReduction) * 100)}%` : '未进入', tone: 'blue' },
        { label: '战前准备', value: prep.k05Cleared ? 'K05 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·桓幽 · 生机封禁', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_06_loushang': {
      const p3 = mech.lastPhaseIndex >= 3;
      items.push(
        { label: '葬世印记', value: `${mech.stacks}/${P.loushang.maxStacks}`, tone: mech.stacks > 0 ? 'cinnabar' : 'jade' },
        { label: '重击状态', value: mech.specialPending ? '已就绪（下次攻击重击）' : '未就绪', tone: mech.specialPending ? 'cinnabar' : 'blue' },
        { label: '重击倍率', value: `×${(prep.k05Cleared ? (p3 ? P.loushang.multK05P3 : P.loushang.multK05P1) : (p3 ? P.loushang.multP3 : P.loushang.multP1)).toFixed(1)}`, tone: 'gold' },
        { label: '重击次数', value: `${mech.specialAttackCount}/${P.loushang.maxTriggers}`, tone: 'gold' },
        { label: '战前准备', value: prep.k05Cleared ? 'K05 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·娄殇 · 葬世蓄势', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_07_mingyan': {
      items.push(
        { label: '逆命回溯', value: `${mech.revivesUsed}/2 次已用`, tone: mech.revivesUsed > 0 ? 'cinnabar' : 'jade' },
        { label: '单次回溯', value: `+${Math.round((prep.k06Cleared ? P.mingyan.healRatioK06 : P.mingyan.healRatio) * 1000) / 10}% 最大HP`, tone: 'gold' },
        { label: '阈值', value: '28% / 14%', tone: 'blue' },
        { label: '战前准备', value: prep.k06Cleared ? 'K06 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·冥衍 · 逆命回溯', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_08_xue': {
      items.push(
        { label: '不祥共振', value: `${mech.corruptionPulseCount}/${P.xue.maxTriggers} 次 · 下次 ${Math.max(0, P.xue.cycleSec - mech.corruptionPulseTimerSec).toFixed(1)}s`, tone: 'blue' },
        { label: '脉冲基础侵蚀', value: `${prep.k06Cleared ? P.xue.baseErosionK06 : P.xue.baseErosion}×(1-抗蚀)`, tone: 'cinnabar' },
        { label: '累计净侵蚀', value: `+${mech.totalNetErosion.toFixed(2)}`, tone: 'cinnabar' },
        { label: '当前侵蚀值', value: `${(state.volume12?.v12Corruption ?? 0).toFixed(1)} / 100`, tone: 'gold' },
        { label: '战前准备', value: prep.k06Cleared ? 'K06 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·胥厄 · 不祥共振', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_09_chaoji': {
      items.push(
        { label: '虚实状态', value: mech.yinYangForm === 'void' ? `虚无态 · 余 ${mech.yinYangRemainingSec.toFixed(1)}s（减伤 +${Math.round((1 - (prep.k07Cleared ? P.chaoji.voidDmgTakenMultK07 : P.chaoji.voidDmgTakenMult)) * 100)}%）` : `实体态 · 余 ${mech.yinYangRemainingSec.toFixed(1)}s（ATK +20% / 易伤 +${Math.round(((prep.k07Cleared ? P.chaoji.solidDmgTakenMultK07 : P.chaoji.solidDmgTakenMult) - 1) * 100)}%）`, tone: mech.yinYangForm === 'void' ? 'blue' : 'cinnabar' },
        { label: '切换次数', value: `${mech.yinYangCycles}/${P.chaoji.maxTriggers}`, tone: 'gold' },
        { label: '战前准备', value: prep.k07Cleared ? 'K07 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·晁寂 · 虚实交替', formalMechanismTag: monster.v12MechanismTag, items };
    }
    case 'v12_boss_ancestor_10_kuihuang': {
      items.push(
        { label: '阶段', value: `${mech.kuihuangPhase}/3`, tone: mech.kuihuangPhase >= 3 ? 'cinnabar' : mech.kuihuangPhase === 2 ? 'gold' : 'blue' },
        { label: '原初护体', value: mech.shieldHp > 0 ? `${mech.shieldHp.toExponential(2)}` : (mech.kuihuangP1ShieldUsed ? '已破' : '未生成'), tone: mech.shieldHp > 0 ? 'blue' : 'gold' },
        { label: '万祖共鸣', value: mech.kuihuangPhase >= 2 ? `ATK +${Math.round((prep.k07Cleared ? P.kuihuang.p2AtkBonusK07 : P.kuihuang.p2AtkBonus) * 100)}%` : '未激活', tone: mech.kuihuangPhase >= 2 ? 'cinnabar' : 'blue' },
        { label: '归源反击', value: `${mech.kuihuangCounterUsed}/${P.kuihuang.p3CounterMax}`, tone: 'gold' },
        { label: '4% 单击上限', value: '生效（仅夔荒，准备不削弱）', tone: 'blue' },
        { label: '战前准备', value: prep.k07Cleared ? 'K07 已就绪' : '未取得', tone: prepTone }
      );
      return { title: '诡异始祖·夔荒 · 万祖归源', formalMechanismTag: monster.v12MechanismTag, items };
    }
    default:
      return null;
  }
}
