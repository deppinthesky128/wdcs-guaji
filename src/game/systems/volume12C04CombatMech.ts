import { VOLUME12_C04_PUZZLE_MAP } from '../data/volume12Content04Data';
import type {
  CombatC04MechPrepSnapshot,
  CombatC04MechState,
  GameState,
  MonsterDefinition,
} from '../types';
import { applyV12Corruption } from './volume12System';
import { isV12C04StageActivatedInBuild } from './volume12Content04System';

export const V12_C04_TEN_PALACE_IDS: ReadonlySet<string> = new Set([
  'v12_boss_core_attendant_blood',
  'v12_boss_core_attendant_wither',
  'v12_boss_core_attendant_erosion',
  'v12_boss_core_attendant_cycle',
  'v12_boss_core_attendant_void',
  'v12_boss_core_attendant_burial',
  'v12_boss_core_attendant_soul',
  'v12_boss_core_attendant_reversal',
  'v12_boss_core_attendant_defilement',
  'v12_boss_core_attendant_origin',
]);

export const V12_C04_BOSS_MECH_IDS: ReadonlySet<string> = new Set([
  'v12_boss_core_city_warden',
  ...V12_C04_TEN_PALACE_IDS,
  'v12_boss_core_palace_emperor',
  'v12_boss_core_consciousness_echo',
]);

function roundSec(n: number): number {
  return Math.round(n * 1e9) / 1e9;
}

export function isV12C04CombatMechMonster(monsterId: string | undefined | null): boolean {
  if (!monsterId) return false;
  return V12_C04_BOSS_MECH_IDS.has(monsterId);
}

export function clearV12C04CombatRuntime(state: GameState): void {
  state.combat.c04Mech = undefined;
}

function getVerifiedPuzzleClearedStageCount(state: GameState, puzzleId: string): number {
  const spec = VOLUME12_C04_PUZZLE_MAP[puzzleId];
  if (!spec) return 0;
  const totalStages = spec.stagesCount;
  const expRec = state.exploration?.puzzles?.[puzzleId];
  const v12Rec = state.volume12?.c04PuzzleProgress?.[puzzleId];
  if (!expRec && !v12Rec) return 0;

  if (expRec && v12Rec) {
    const expStages = expRec.solved ? totalStages : Math.max(0, Math.floor(expRec.currentStage ?? 0));
    const v12Stages = v12Rec.cleared ? totalStages : v12Rec.completedStages.length;
    return Math.max(0, Math.min(totalStages, Math.min(expStages, v12Stages)));
  }
  if (v12Rec) {
    // Require exploration.puzzles progression for authoritative puzzle clears
    return 0;
  }
  if (expRec) {
    return expRec.solved ? totalStages : Math.max(0, Math.floor(expRec.currentStage ?? 0));
  }
  return 0;
}

function isSide03AuthoritativelyCleared(state: GameState): boolean {
  const qEntry = state.quests?.q_v12_c04_side_03;
  const c04Sq = state.volume12?.c04SideQuests?.q_v12_c04_side_03;
  const questCleared =
    qEntry?.status === 'claimed' ||
    qEntry?.status === 'completed' ||
    c04Sq?.status === 'claimed';
  if (!questCleared) return false;

  const doneNodes = new Set<string>([
    ...(state.exploration?.completedNodes ?? []),
    ...(state.volume12?.c04CompletedNodes ?? []),
  ]);
  return (
    doneNodes.has('node_v12_c04_m18_07') &&
    doneNodes.has('node_v12_c04_m18_09') &&
    doneNodes.has('node_v12_c04_m18_11')
  );
}

/**
 * Resolves verified IMPL-B combat preparation snapshot purely from authoritative
 * exploration puzzle / quest completion records (ignores forged UI flags).
 */
export function resolveVerifiedV12C04PrepSnapshot(
  state: GameState
): CombatC04MechPrepSnapshot {
  const k03Stages = getVerifiedPuzzleClearedStageCount(state, 'puz_v12_c04_k03_bastion_array');
  const k05Stages = getVerifiedPuzzleClearedStageCount(state, 'puz_v12_c04_k05_ten_palaces_dao');
  const k06Stages = getVerifiedPuzzleClearedStageCount(state, 'puz_v12_c04_k06_consciousness_array');
  const k09Stages = getVerifiedPuzzleClearedStageCount(state, 'puz_v12_c04_k09_consciousness_spectrum');
  const k10Stages = getVerifiedPuzzleClearedStageCount(state, 'puz_v12_c04_k10_cross_verify');

  const k03Cleared = k03Stages >= 4;
  const side03Cleared = isSide03AuthoritativelyCleared(state);
  const k05Partial2Cleared = k05Stages >= 2;
  const k05FullCleared = k05Stages >= 5;
  const k06Partial2Cleared = k06Stages >= 2;
  const k06FullCleared = k06Stages >= 4;
  const k09Cleared = k09Stages >= 4;
  const k10Cleared = k10Stages >= 3;

  const activePrepLabels: string[] = [];
  if (k03Cleared) activePrepLabels.push('K03');
  if (k03Cleared && side03Cleared) activePrepLabels.push('S03');
  if (k05FullCleared) activePrepLabels.push('K05完全');
  else if (k05Partial2Cleared) activePrepLabels.push('K05前2阶段');
  if (k06FullCleared) activePrepLabels.push('K06完全');
  else if (k06Partial2Cleared) activePrepLabels.push('K06前2阶段');
  if (k09Cleared) activePrepLabels.push('K09');
  if (k10Cleared) activePrepLabels.push('K10');

  return {
    k03Cleared,
    side03Cleared,
    k05Partial2Cleared,
    k05FullCleared,
    k06Partial2Cleared,
    k06FullCleared,
    k09Cleared,
    k10Cleared,
    activePrepLabels,
  };
}

export function initV12C04MechState(
  state: GameState,
  monster: MonsterDefinition | undefined
): CombatC04MechState | undefined {
  if (!monster || !monster.isV12PlateauEntity || !isV12C04CombatMechMonster(monster.id)) {
    return undefined;
  }
  if (!isV12C04StageActivatedInBuild('IMPL-B')) {
    return undefined;
  }

  const prep = resolveVerifiedV12C04PrepSnapshot(state);

  let wardenResonanceStacks = 0;
  let wardenAtkMult = 1;
  let wardenDmgTakenMult = 1;
  if (monster.id === 'v12_boss_core_city_warden') {
    if (prep.k03Cleared && prep.side03Cleared) {
      wardenResonanceStacks = 1;
      wardenAtkMult = 1.12;
      wardenDmgTakenMult = 0.96;
    } else if (prep.k03Cleared) {
      wardenResonanceStacks = 1;
      wardenAtkMult = 1.12;
      wardenDmgTakenMult = 0.92;
    } else {
      wardenResonanceStacks = 3;
      wardenAtkMult = 1.36;
      wardenDmgTakenMult = 0.76;
    }
  }

  let palaceEmperorAtkMult = 1;
  let palaceEmperorDmgTakenMult = 1;
  if (monster.id === 'v12_boss_core_palace_emperor') {
    if (prep.k06FullCleared) {
      palaceEmperorAtkMult = 1;
      palaceEmperorDmgTakenMult = 1;
    } else if (prep.k06Partial2Cleared) {
      palaceEmperorAtkMult = 1.1;
      palaceEmperorDmgTakenMult = 1 / 1.1;
    } else {
      palaceEmperorAtkMult = 1.2;
      palaceEmperorDmgTakenMult = 1 / 1.2;
    }
  }

  const isCycle = monster.id === 'v12_boss_core_attendant_cycle';
  const isVoid = monster.id === 'v12_boss_core_attendant_void';
  const isEcho = monster.id === 'v12_boss_core_consciousness_echo';

  return {
    monsterId: monster.id,
    elapsedSec: 0,
    prepSnapshot: prep,
    effectiveAttackCount: 0,
    totalHealAmount: 0,
    totalHealMaxHpRatio: 0,
    healTriggerCount: 0,
    periodicElapsedSec: 0,
    periodicTriggerCount: 0,
    playerOutputSuppressRemainingSec: 0,
    playerOutputSuppressRatio: 0,
    playerHealSuppressRemainingSec: 0,
    playerHealSuppressRatio: 0,
    stacks: 0,
    specialAttackPending: false,
    specialAttackCount: 0,
    revivesUsed: 0,
    maxRevivals: isCycle ? 1 : 0,
    reviveHpRatio: isCycle ? (prep.k05FullCleared ? 0.1 : 0.18) : 0,
    recondenseSec: isCycle ? 2 : 0,
    recondensingRemainingSec: 0,
    lastRevivalHealAmount: 0,
    voidForm: isVoid ? 'void' : undefined,
    voidFormRemainingSec: isVoid ? 8 : 0,
    reversalTriggered: false,
    erosionTriggerCount: 0,
    totalRawErosionApplied: 0,
    totalNetErosionApplied: 0,
    shieldHp: 0,
    shieldMaxHp: 0,
    shieldsGeneratedCount: 0,
    wardenResonanceStacks,
    wardenAtkMult,
    wardenDmgTakenMult,
    palaceEmperorAtkMult,
    palaceEmperorDmgTakenMult,
    echoPhase: isEcho ? 'condense' : undefined,
    echoPhaseRemainingSec: isEcho ? 8 : 0,
    echoSuppressEntryCount: 0,
    lastEchoCycleIndex: -1,
  };
}

export interface V12C04TickResult {
  logs: Array<{ message: string; highlight?: 'gold' | 'jade' | 'cinnabar' | 'rare' }>;
  terminalTransitioned: boolean;
}

function collectIntervalBoundaryIndices(
  prevElapsed: number,
  elapsed: number,
  firstSec: number,
  intervalSec: number
): number[] {
  const eps = 1e-9;
  const indices: number[] = [];
  if (elapsed + eps < firstSec) return indices;
  const startIdx =
    prevElapsed + eps < firstSec
      ? 0
      : Math.floor((prevElapsed - firstSec + eps) / intervalSec) + 1;
  const endIdx = Math.floor((elapsed - firstSec + eps) / intervalSec);
  for (let k = Math.max(0, startIdx); k <= endIdx; k += 1) {
    indices.push(k);
  }
  return indices;
}

export function tickV12C04CombatMechanics(
  state: GameState,
  monster: MonsterDefinition,
  dt: number,
  options: { now: number; isOffline?: boolean }
): V12C04TickResult {
  const logs: V12C04TickResult['logs'] = [];
  const mech = state.combat.c04Mech;
  if (
    !mech ||
    mech.monsterId !== monster.id ||
    !Number.isFinite(dt) ||
    dt <= 0 ||
    state.combat.monsterHp <= 0
  ) {
    return { logs, terminalTransitioned: false };
  }

  const prevElapsed = mech.elapsedSec;
  const elapsed = roundSec(prevElapsed + dt);
  mech.elapsedSec = elapsed;
  mech.periodicElapsedSec = elapsed;

  const prep = mech.prepSnapshot;
  let terminalTransitioned = false;

  switch (monster.id) {
    case 'v12_boss_core_attendant_wither': {
      const dur = 6;
      const interval = 12;
      const first = 6;
      const redRatio = prep.k05Partial2Cleared ? 0.25 : 0.35;
      const triggers = collectIntervalBoundaryIndices(prevElapsed, elapsed, first, interval);
      if (triggers.length > 0) {
        mech.periodicTriggerCount += triggers.length;
        logs.push({
          message: `【生机枯竭】${monster.name} 枯寂领域展开（6秒内玩家恢复效率 -${Math.round(redRatio * 100)}%）！`,
          highlight: 'cinnabar',
        });
      }
      if (elapsed + 1e-9 >= first) {
        const phaseOffset = Math.max(0, (elapsed - first) % interval);
        if (phaseOffset < dur - 1e-9) {
          mech.playerHealSuppressRatio = redRatio;
          mech.playerHealSuppressRemainingSec = Math.max(0, roundSec(dur - phaseOffset));
        } else {
          mech.playerHealSuppressRatio = 0;
          mech.playerHealSuppressRemainingSec = 0;
        }
      } else {
        mech.playerHealSuppressRatio = 0;
        mech.playerHealSuppressRemainingSec = 0;
      }
      break;
    }

    case 'v12_boss_core_attendant_erosion': {
      if (mech.playerOutputSuppressRemainingSec > 0) {
        const prevRem = mech.playerOutputSuppressRemainingSec;
        const nextRem = Math.max(0, roundSec(prevRem - dt));
        mech.playerOutputSuppressRemainingSec = nextRem;
        if (prevRem > 0 && nextRem <= 0) {
          mech.playerOutputSuppressRatio = 0;
          mech.stacks = 0;
          logs.push({
            message: `【道则蚀压消散】${monster.name} 输出压制结束，叠层清零并重新计数。`,
            highlight: 'jade',
          });
        }
      }
      break;
    }

    case 'v12_boss_core_attendant_void': {
      const formPeriod = 8;
      const prevIdx = Math.floor((prevElapsed + 1e-9) / formPeriod);
      const curIdx = Math.floor((elapsed + 1e-9) / formPeriod);
      const form: 'void' | 'solid' = curIdx % 2 === 0 ? 'void' : 'solid';
      if (curIdx > prevIdx) {
        mech.periodicTriggerCount += curIdx - prevIdx;
        logs.push({
          message:
            form === 'void'
              ? `【虚实轮转】${monster.name} 切入【虚化】形态（额外减伤 ${prep.k05FullCleared ? 20 : 30}%）！`
              : `【虚实轮转】${monster.name} 切入【实体】形态（攻击提升 20%）！`,
          highlight: form === 'void' ? 'gold' : 'cinnabar',
        });
      }
      mech.voidForm = form;
      const intoForm = elapsed - curIdx * formPeriod;
      mech.voidFormRemainingSec = Math.max(0, roundSec(formPeriod - Math.max(0, intoForm)));
      break;
    }

    case 'v12_boss_core_attendant_soul': {
      const first = 7;
      const interval = 14;
      const dur = prep.k05FullCleared ? 4 : 6;
      const triggers = collectIntervalBoundaryIndices(prevElapsed, elapsed, first, interval);
      if (triggers.length > 0) {
        mech.periodicTriggerCount += triggers.length;
        logs.push({
          message: `【神魂寂压】${monster.name} 震荡神魂（${dur}秒内玩家输出 -30%）！`,
          highlight: 'cinnabar',
        });
      }
      if (elapsed + 1e-9 >= first) {
        const phaseOffset = Math.max(0, (elapsed - first) % interval);
        if (phaseOffset < dur - 1e-9) {
          mech.playerOutputSuppressRatio = 0.3;
          mech.playerOutputSuppressRemainingSec = Math.max(0, roundSec(dur - phaseOffset));
        } else {
          mech.playerOutputSuppressRatio = 0;
          mech.playerOutputSuppressRemainingSec = 0;
        }
      } else {
        mech.playerOutputSuppressRatio = 0;
        mech.playerOutputSuppressRemainingSec = 0;
      }
      break;
    }

    case 'v12_boss_core_attendant_defilement': {
      const rawPerTick = prep.k06FullCleared ? 0.9 : 1.8;
      const triggers = collectIntervalBoundaryIndices(prevElapsed, elapsed, 5, 10);
      for (const _idx of triggers) {
        if (state.combat.monsterHp <= 0) break;
        const eRes = applyV12Corruption(state, rawPerTick, monster.mapId, {
          isOffline: options.isOffline,
          now: options.now,
          sourceLabel: `${monster.name}·万秽侵蚀`,
        });
        mech.erosionTriggerCount += 1;
        mech.periodicTriggerCount += 1;
        mech.totalRawErosionApplied = Number((mech.totalRawErosionApplied + eRes.rawDelta).toFixed(4));
        mech.totalNetErosionApplied = Number((mech.totalNetErosionApplied + eRes.netDelta).toFixed(4));
        logs.push({
          message: `【万秽侵蚀】${monster.name} 注入 ${rawPerTick} 基础侵蚀（抗蚀结算净增 +${eRes.netDelta.toFixed(2)}）。`,
          highlight: 'cinnabar',
        });
        if (eRes.terminalTransitioned) {
          terminalTransitioned = true;
          break;
        }
      }
      break;
    }

    case 'v12_boss_core_attendant_origin': {
      const shieldRatio = prep.k06FullCleared ? 0.07 : 0.1;
      const checks = collectIntervalBoundaryIndices(prevElapsed, elapsed, 6, 12);
      for (const _idx of checks) {
        if (mech.shieldsGeneratedCount >= 2) break;
        if (mech.shieldHp > 0) {
          logs.push({
            message: `【本源护盾】既有护盾尚存，本次检查跳过（不消耗次数，不覆盖既有护盾）。`,
            highlight: 'jade',
          });
        } else {
          const sh = Math.round(monster.hp * shieldRatio);
          mech.shieldHp = sh;
          mech.shieldMaxHp = sh;
          mech.shieldsGeneratedCount += 1;
          mech.periodicTriggerCount += 1;
          logs.push({
            message: `【本源护盾】${monster.name} 凝结 ${Math.round(shieldRatio * 100)}% 最大HP护盾（第 ${mech.shieldsGeneratedCount}/2 次）！`,
            highlight: 'cinnabar',
          });
        }
      }
      break;
    }

    case 'v12_boss_core_consciousness_echo': {
      const cycleSec = 20;
      const suppressEntries = collectIntervalBoundaryIndices(prevElapsed, elapsed, 8, cycleSec);
      const rawErosion = prep.k09Cleared ? 1.5 : 2.5;
      for (const k of suppressEntries) {
        if (k <= mech.lastEchoCycleIndex || state.combat.monsterHp <= 0) continue;
        mech.lastEchoCycleIndex = k;
        mech.echoSuppressEntryCount += 1;
        mech.periodicTriggerCount += 1;
        const eRes = applyV12Corruption(state, rawErosion, monster.mapId, {
          isOffline: options.isOffline,
          now: options.now,
          sourceLabel: `${monster.name}·意识压制`,
        });
        mech.totalRawErosionApplied = Number((mech.totalRawErosionApplied + eRes.rawDelta).toFixed(4));
        mech.totalNetErosionApplied = Number((mech.totalNetErosionApplied + eRes.netDelta).toFixed(4));
        logs.push({
          message: `【意识压制】${monster.name} 进入压制期，注入 ${rawErosion} 基础侵蚀（抗蚀净增 +${eRes.netDelta.toFixed(2)}）！`,
          highlight: 'cinnabar',
        });
        if (eRes.terminalTransitioned) {
          terminalTransitioned = true;
          break;
        }
      }

      const mod = elapsed % cycleSec;
      const prevPhase = mech.echoPhase;
      let nextPhase: 'condense' | 'suppress' | 'unstable' = 'condense';
      let rem = 0;
      if (mod < 8 - 1e-9) {
        nextPhase = 'condense';
        rem = roundSec(8 - mod);
        mech.playerOutputSuppressRatio = 0;
        mech.playerOutputSuppressRemainingSec = 0;
      } else if (mod < 14 - 1e-9) {
        nextPhase = 'suppress';
        rem = roundSec(14 - mod);
        mech.playerOutputSuppressRatio = prep.k09Cleared ? 0.15 : 0.25;
        mech.playerOutputSuppressRemainingSec = rem;
      } else {
        nextPhase = 'unstable';
        rem = roundSec(20 - mod);
        mech.playerOutputSuppressRatio = 0;
        mech.playerOutputSuppressRemainingSec = 0;
      }
      mech.echoPhase = nextPhase;
      mech.echoPhaseRemainingSec = Math.max(0, rem);
      if (prevPhase && prevPhase !== nextPhase) {
        if (nextPhase === 'condense') {
          logs.push({
            message: `【意识凝聚】${monster.name} 转为凝聚态（减伤 ${prep.k09Cleared ? 20 : 35}%）。`,
            highlight: 'gold',
          });
        } else if (nextPhase === 'unstable') {
          logs.push({
            message: `【意识失稳】${monster.name} 露出波谱破绽（承伤提升 ${prep.k10Cleared ? 30 : 20}%）！`,
            highlight: 'jade',
          });
        }
      }
      break;
    }

    default:
      break;
  }

  return { logs, terminalTransitioned };
}

export interface V12C04BossRuntimeModifiers {
  atkMult: number;
  bossDmgTakenMult: number;
  playerOutputSuppressRatio: number;
  playerHealSuppressRatio: number;
  isSpecialAttack: boolean;
}

export function getV12C04BossRuntimeModifiers(
  monster: MonsterDefinition,
  mech: CombatC04MechState | undefined
): V12C04BossRuntimeModifiers {
  const base: V12C04BossRuntimeModifiers = {
    atkMult: 1,
    bossDmgTakenMult: 1,
    playerOutputSuppressRatio: 0,
    playerHealSuppressRatio: 0,
    isSpecialAttack: false,
  };
  if (!mech || mech.monsterId !== monster.id) return base;

  const prep = mech.prepSnapshot;

  switch (monster.id) {
    case 'v12_boss_core_city_warden':
      base.atkMult = mech.wardenAtkMult;
      base.bossDmgTakenMult = mech.wardenDmgTakenMult;
      break;

    case 'v12_boss_core_palace_emperor':
      base.atkMult = mech.palaceEmperorAtkMult;
      base.bossDmgTakenMult = mech.palaceEmperorDmgTakenMult;
      break;

    case 'v12_boss_core_attendant_wither':
      base.playerHealSuppressRatio =
        mech.playerHealSuppressRemainingSec > 0 ? mech.playerHealSuppressRatio : 0;
      break;

    case 'v12_boss_core_attendant_erosion':
      base.playerOutputSuppressRatio =
        mech.playerOutputSuppressRemainingSec > 0 ? mech.playerOutputSuppressRatio : 0;
      break;

    case 'v12_boss_core_attendant_void':
      if (mech.voidForm === 'void') {
        base.bossDmgTakenMult = prep.k05FullCleared ? 0.8 : 0.7;
      } else if (mech.voidForm === 'solid') {
        base.atkMult = 1.2;
      }
      break;

    case 'v12_boss_core_attendant_burial':
      if (mech.specialAttackPending) {
        base.isSpecialAttack = true;
        base.atkMult = prep.k05FullCleared ? 1.35 : 1.6;
      }
      break;

    case 'v12_boss_core_attendant_soul':
      base.playerOutputSuppressRatio =
        mech.playerOutputSuppressRemainingSec > 0 ? mech.playerOutputSuppressRatio : 0;
      break;

    case 'v12_boss_core_consciousness_echo':
      if (mech.echoPhase === 'condense') {
        base.bossDmgTakenMult = prep.k09Cleared ? 0.8 : 0.65;
      } else if (mech.echoPhase === 'suppress') {
        base.playerOutputSuppressRatio = prep.k09Cleared ? 0.15 : 0.25;
      } else if (mech.echoPhase === 'unstable') {
        base.bossDmgTakenMult = prep.k10Cleared ? 1.3 : 1.2;
      }
      break;

    default:
      break;
  }

  return base;
}

export function consumeV12C04SpecialAttackOnSwing(
  monster: MonsterDefinition,
  mech: CombatC04MechState | undefined
): { wasSpecialAttack: boolean; logs: V12C04TickResult['logs'] } {
  const logs: V12C04TickResult['logs'] = [];
  if (!mech || mech.monsterId !== monster.id || !mech.specialAttackPending) {
    return { wasSpecialAttack: false, logs };
  }
  mech.specialAttackPending = false;
  mech.stacks = 0;
  mech.specialAttackCount += 1;
  if (monster.id === 'v12_boss_core_attendant_burial') {
    const mult = mech.prepSnapshot.k05FullCleared ? 1.35 : 1.6;
    logs.push({
      message: `【葬世重击】${monster.name} 倾泻8层蓄力打出 ${mult}× 强化重击（替代普攻并清零叠层）！`,
      highlight: 'cinnabar',
    });
  }
  return { wasSpecialAttack: true, logs };
}

export function recordV12C04EffectiveBossAttack(
  state: GameState,
  monster: MonsterDefinition,
  currentMonsterHp: number,
  mech: CombatC04MechState | undefined,
  options: { actualPlayerHpDamage: number; wasSpecialAttack: boolean }
): V12C04TickResult {
  const logs: V12C04TickResult['logs'] = [];
  if (
    !mech ||
    mech.monsterId !== monster.id ||
    options.actualPlayerHpDamage <= 0 ||
    currentMonsterHp <= 0
  ) {
    return { logs, terminalTransitioned: false };
  }

  mech.effectiveAttackCount += 1;
  const prep = mech.prepSnapshot;

  if (options.wasSpecialAttack) {
    // Special attack replaces normal attack: never triggers extra attack events or stacks
    return { logs, terminalTransitioned: false };
  }

  switch (monster.id) {
    case 'v12_boss_core_attendant_blood': {
      const perHitRatio = prep.k05Partial2Cleared ? 0.0056 : 0.008;
      const capRatio = prep.k05Partial2Cleared ? 0.14 : 0.2;
      const capTotalHp = Math.round(monster.hp * capRatio);
      const remainingCap = Math.max(0, capTotalHp - mech.totalHealAmount);
      const desiredHeal = Math.round(monster.hp * perHitRatio);
      const roomToMax = Math.max(0, monster.hp - currentMonsterHp);
      const actualHeal = Math.max(0, Math.min(desiredHeal, remainingCap, roomToMax));
      if (actualHeal > 0) {
        state.combat.monsterHp = currentMonsterHp + actualHeal;
        mech.totalHealAmount += actualHeal;
        mech.totalHealMaxHpRatio = mech.totalHealAmount / Math.max(1, monster.hp);
        mech.healTriggerCount += 1;
        logs.push({
          message: `【血肉汲取】${monster.name} 命中恢复生命（累计 ${(mech.totalHealMaxHpRatio * 100).toFixed(2).replace(/\.?0+$/, '')}% / ${Math.round(capRatio * 100)}% 上限）。`,
          highlight: 'cinnabar',
        });
      }
      break;
    }

    case 'v12_boss_core_attendant_erosion': {
      if (mech.playerOutputSuppressRemainingSec <= 0) {
        mech.stacks = Math.min(6, mech.stacks + 1);
        if (mech.stacks >= 6) {
          const suppressRatio = prep.k05Partial2Cleared ? 0.18 : 0.25;
          mech.playerOutputSuppressRemainingSec = 5;
          mech.playerOutputSuppressRatio = suppressRatio;
          mech.periodicTriggerCount += 1;
          logs.push({
            message: `【道则蚀压】${monster.name} 蓄满6层，触发5秒输出压制（玩家输出 -${Math.round(suppressRatio * 100)}%，期间停止叠层）！`,
            highlight: 'cinnabar',
          });
        }
      }
      break;
    }

    case 'v12_boss_core_attendant_burial': {
      if (!mech.specialAttackPending) {
        mech.stacks = Math.min(8, mech.stacks + 1);
        if (mech.stacks >= 8) {
          mech.specialAttackPending = true;
        }
      }
      break;
    }

    default:
      break;
  }

  return { logs, terminalTransitioned: false };
}

export interface V12C04DamageApplyResult {
  nextMonsterHp: number;
  hpDamageDealt: number;
  shieldDamageDealt: number;
  mitigatedDamage: number;
  revivalTriggered: boolean;
  logs: V12C04TickResult['logs'];
}

export function applyV12C04BossDamage(
  monster: MonsterDefinition,
  currentHp: number,
  rawDamage: number,
  mech: CombatC04MechState | undefined
): V12C04DamageApplyResult {
  const logs: V12C04TickResult['logs'] = [];
  const mods = getV12C04BossRuntimeModifiers(monster, mech);
  const afterSuppress = rawDamage * (1 - mods.playerOutputSuppressRatio);
  const dmgAfterMech = Math.max(1, Math.round(afterSuppress * mods.bossDmgTakenMult));

  let remaining = dmgAfterMech;
  let shieldDamageDealt = 0;

  if (mech && mech.shieldHp > 0) {
    shieldDamageDealt = Math.min(mech.shieldHp, remaining);
    mech.shieldHp = Math.max(0, mech.shieldHp - shieldDamageDealt);
    remaining -= shieldDamageDealt;
  }

  if (remaining <= 0) {
    return {
      nextMonsterHp: currentHp,
      hpDamageDealt: 0,
      shieldDamageDealt,
      mitigatedDamage: dmgAfterMech,
      revivalTriggered: false,
      logs,
    };
  }

  let nextHp = Math.max(0, currentHp - remaining);
  const prep = mech?.prepSnapshot;

  // Attendant Reversal: 35% threshold single recovery ONLY if Boss still survives (no forced HP lock!)
  if (
    mech &&
    mech.monsterId === monster.id &&
    monster.id === 'v12_boss_core_attendant_reversal' &&
    !mech.reversalTriggered &&
    nextHp > 0
  ) {
    const thresholdHp = Math.max(1, Math.floor(monster.hp * 0.35));
    if (nextHp <= thresholdHp) {
      mech.reversalTriggered = true;
      const healRatio = prep?.k06FullCleared ? 0.08 : 0.15;
      const healAmt = Math.round(monster.hp * healRatio);
      const rewoundHp = Math.min(monster.hp, nextHp + healAmt);
      const actualHeal = Math.max(0, rewoundHp - nextHp);
      mech.totalHealAmount += actualHeal;
      mech.totalHealMaxHpRatio = mech.totalHealAmount / Math.max(1, monster.hp);
      mech.healTriggerCount += 1;
      nextHp = rewoundHp;
      logs.push({
        message: `【逆命回溯】${monster.name} 跌破35%阈值，触发单次生命回溯恢复 ${Math.round(healRatio * 100)}% 最大HP！`,
        highlight: 'cinnabar',
      });
    }
  }

  // Attendant Cycle: exclusive single finite revival (no extra shield)
  let revivalTriggered = false;
  if (
    mech &&
    mech.monsterId === monster.id &&
    monster.id === 'v12_boss_core_attendant_cycle' &&
    nextHp <= 0 &&
    mech.revivesUsed < mech.maxRevivals
  ) {
    mech.revivesUsed += 1;
    const healAmt = Math.max(1, Math.min(monster.hp, Math.round(monster.hp * mech.reviveHpRatio)));
    mech.lastRevivalHealAmount = healAmt;
    mech.totalHealAmount += healAmt;
    mech.totalHealMaxHpRatio = mech.totalHealAmount / Math.max(1, monster.hp);
    mech.healTriggerCount += 1;
    mech.recondensingRemainingSec = mech.recondenseSec;
    nextHp = healAmt;
    revivalTriggered = true;
    logs.push({
      message: `【轮灭有限重凝】${monster.name} 触发第 ${mech.revivesUsed}/1 次有限复生，恢复 ${(mech.reviveHpRatio * 100).toFixed(0)}% HP 并重凝 ${mech.recondenseSec} 秒（无额外护盾，暂停双方攻击）！`,
      highlight: 'cinnabar',
    });
  }

  return {
    nextMonsterHp: nextHp,
    hpDamageDealt: Math.max(0, currentHp - nextHp),
    shieldDamageDealt,
    mitigatedDamage: dmgAfterMech,
    revivalTriggered,
    logs,
  };
}

export interface V12C04CombatHudBadge {
  title: string;
  formalMechanismTag?: string;
  items: Array<{ label: string; value: string; tone?: 'gold' | 'jade' | 'cinnabar' | 'blue' }>;
}

/**
 * Pure read-only HUD snapshot for the active C04 Boss (displays only active boss mechanics, never writes state).
 */
export function getV12C04CombatHudSnapshot(
  state: GameState,
  monster: MonsterDefinition | undefined
): V12C04CombatHudBadge | null {
  if (!monster || !monster.isV12PlateauEntity || !isV12C04CombatMechMonster(monster.id)) {
    return null;
  }
  const mech = state.combat.c04Mech;
  if (!mech || mech.monsterId !== monster.id) {
    return null;
  }

  const prep = mech.prepSnapshot;
  const items: V12C04CombatHudBadge['items'] = [];

  switch (monster.id) {
    case 'v12_boss_core_city_warden':
      items.push(
        { label: '军团共振', value: `${mech.wardenResonanceStacks} 层`, tone: mech.wardenResonanceStacks > 1 ? 'cinnabar' : 'jade' },
        { label: '攻击增幅', value: `+${Math.round((mech.wardenAtkMult - 1) * 100)}%`, tone: 'cinnabar' },
        { label: '额外减伤', value: `${Math.round((1 - mech.wardenDmgTakenMult) * 100)}%`, tone: 'blue' },
        {
          label: '战前准备',
          value:
            prep.k03Cleared && prep.side03Cleared
              ? 'K03 + 支线S03（完整解除）'
              : prep.k03Cleared
                ? 'K03 阵枢推演（部分解除）'
                : '未取得',
          tone: prep.k03Cleared ? 'jade' : 'gold',
        }
      );
      return {
        title: '万帝镇守使 · 城心共振',
        formalMechanismTag: monster.v12MechanismTag,
        items,
      };

    case 'v12_boss_core_palace_emperor':
      items.push(
        {
          label: '意识增幅档位',
          value: prep.k06FullCleared ? '已完全解除' : prep.k06Partial2Cleared ? '部分解除（K06≥2阶段）' : '未解除（满档）',
          tone: prep.k06FullCleared ? 'jade' : prep.k06Partial2Cleared ? 'gold' : 'cinnabar',
        },
        { label: '攻击增幅', value: `×${mech.palaceEmperorAtkMult.toFixed(2)}`, tone: 'cinnabar' },
        {
          label: '等效坦度',
          value: `承伤 ×${mech.palaceEmperorDmgTakenMult.toFixed(4)}`,
          tone: 'blue',
        },
        {
          label: '战前准备',
          value: prep.k06FullCleared ? 'K06 全4阶段' : prep.k06Partial2Cleared ? 'K06 ≥2阶段' : '未取得',
          tone: prep.k06Partial2Cleared ? 'jade' : 'gold',
        }
      );
      return {
        title: '镇殿仙帝 · 意识干预',
        formalMechanismTag: monster.v12MechanismTag,
        items,
      };

    case 'v12_boss_core_consciousness_echo': {
      const phaseLabel =
        mech.echoPhase === 'suppress'
          ? '意识压制（8–14s）'
          : mech.echoPhase === 'unstable'
            ? '意识失稳（14–20s）'
            : '意识凝聚（0–8s）';
      const effectText =
        mech.echoPhase === 'suppress'
          ? `玩家输出 -${prep.k09Cleared ? 15 : 25}% · 入期侵蚀 ${prep.k09Cleared ? 1.5 : 2.5}`
          : mech.echoPhase === 'unstable'
            ? `Boss 承伤 +${prep.k10Cleared ? 30 : 20}%`
            : `Boss 减伤 ${prep.k09Cleared ? 20 : 35}%`;
      const prepList: string[] = [];
      if (prep.k09Cleared) prepList.push('K09（凝聚/压制削弱）');
      if (prep.k10Cleared) prepList.push('K10（失稳易伤+30%）');
      items.push(
        {
          label: '当前波谱阶段',
          value: `${phaseLabel} · 剩余 ${mech.echoPhaseRemainingSec.toFixed(1)}s`,
          tone: mech.echoPhase === 'unstable' ? 'jade' : mech.echoPhase === 'suppress' ? 'cinnabar' : 'blue',
        },
        { label: '当前机制效果', value: effectText, tone: 'gold' },
        {
          label: '战前准备',
          value: prepList.length > 0 ? prepList.join(' + ') : '未取得',
          tone: prepList.length > 0 ? 'jade' : 'gold',
        }
      );
      return {
        title: '高原意识 · 深渊投影三态',
        formalMechanismTag: monster.v12MechanismTag,
        items,
      };
    }

    default:
      break;
  }

  // Ten-Palace Attendants HUD
  switch (monster.id) {
    case 'v12_boss_core_attendant_blood': {
      const capRatio = prep.k05Partial2Cleared ? 0.14 : 0.2;
      const capTotalHp = Math.round(monster.hp * capRatio);
      const remRatio = Math.max(0, capTotalHp - mech.totalHealAmount) / Math.max(1, monster.hp);
      items.push(
        {
          label: '血肉汲取',
          value: `已累计 ${(mech.totalHealMaxHpRatio * 100).toFixed(2).replace(/\.?0+$/, '')}% / ${Math.round(capRatio * 100)}% · 剩余 ${(remRatio * 100).toFixed(2).replace(/\.?0+$/, '')}%`,
          tone: 'cinnabar',
        },
        {
          label: '战前准备',
          value: prep.k05Partial2Cleared ? 'K05≥2阶段（0.56%/上限14%）' : '未取得（0.8%/上限20%）',
          tone: prep.k05Partial2Cleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    case 'v12_boss_core_attendant_wither': {
      const nextTrigIn =
        mech.elapsedSec < 6
          ? 6 - mech.elapsedSec
          : 12 - ((mech.elapsedSec - 6) % 12);
      items.push(
        {
          label: '生机枯竭',
          value:
            mech.playerHealSuppressRemainingSec > 0
              ? `压制中 -${Math.round(mech.playerHealSuppressRatio * 100)}%（剩余 ${mech.playerHealSuppressRemainingSec.toFixed(1)}s）`
              : `间歇（下一次 ${nextTrigIn.toFixed(1)}s 后）`,
          tone: mech.playerHealSuppressRemainingSec > 0 ? 'cinnabar' : 'gold',
        },
        {
          label: '战前准备',
          value: prep.k05Partial2Cleared ? 'K05≥2阶段（-25%）' : '未取得（-35%）',
          tone: prep.k05Partial2Cleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    case 'v12_boss_core_attendant_erosion': {
      const supPct = prep.k05Partial2Cleared ? 18 : 25;
      items.push(
        { label: '道则蚀压叠层', value: `${mech.stacks}/6`, tone: 'gold' },
        {
          label: '输出压制',
          value:
            mech.playerOutputSuppressRemainingSec > 0
              ? `生效中 -${supPct}%（剩余 ${mech.playerOutputSuppressRemainingSec.toFixed(1)}s）`
              : `蓄势中（满6层触发 -${supPct}%）`,
          tone: mech.playerOutputSuppressRemainingSec > 0 ? 'cinnabar' : 'gold',
        },
        {
          label: '战前准备',
          value: prep.k05Partial2Cleared ? 'K05≥2阶段（-18%）' : '未取得（-25%）',
          tone: prep.k05Partial2Cleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    case 'v12_boss_core_attendant_cycle':
      items.push(
        {
          label: '有限复生',
          value: `已用 ${mech.revivesUsed}/1（回血 ${Math.round(mech.reviveHpRatio * 100)}%，无护盾）`,
          tone: mech.revivesUsed > 0 ? 'cinnabar' : 'gold',
        },
        ...(mech.recondensingRemainingSec > 0
          ? [
              {
                label: '灰雾重凝',
                value: `重凝中 ${mech.recondensingRemainingSec.toFixed(1)}s（双方暂停攻击·侵蚀继续）`,
                tone: 'cinnabar' as const,
              },
            ]
          : []),
        {
          label: '战前准备',
          value: prep.k05FullCleared ? 'K05全破（复生10% HP）' : '未取得（复生18% HP）',
          tone: prep.k05FullCleared ? 'jade' : 'gold',
        }
      );
      break;

    case 'v12_boss_core_attendant_void':
      items.push(
        {
          label: '周期形态',
          value:
            mech.voidForm === 'void'
              ? `虚化（减伤 ${prep.k05FullCleared ? 20 : 30}%）`
              : '实体（攻击 +20%）',
          tone: mech.voidForm === 'void' ? 'blue' : 'cinnabar',
        },
        { label: '切换倒计时', value: `${mech.voidFormRemainingSec.toFixed(1)}s / 8.0s`, tone: 'gold' },
        {
          label: '战前准备',
          value: prep.k05FullCleared ? 'K05全破（虚化减伤20%）' : '未取得（虚化减伤30%）',
          tone: prep.k05FullCleared ? 'jade' : 'gold',
        }
      );
      break;

    case 'v12_boss_core_attendant_burial': {
      const mult = prep.k05FullCleared ? 1.35 : 1.6;
      items.push(
        { label: '葬世叠层', value: `${mech.stacks}/8`, tone: 'gold' },
        {
          label: '强化攻击',
          value: mech.specialAttackPending ? `已就绪（下击 ×${mult}）` : `蓄力中（满层 ×${mult}）`,
          tone: mech.specialAttackPending ? 'cinnabar' : 'gold',
        },
        {
          label: '战前准备',
          value: prep.k05FullCleared ? 'K05全破（1.35×）' : '未取得（1.60×）',
          tone: prep.k05FullCleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    case 'v12_boss_core_attendant_soul': {
      const dur = prep.k05FullCleared ? 4 : 6;
      const nextTrigIn =
        mech.elapsedSec < 7
          ? 7 - mech.elapsedSec
          : 14 - ((mech.elapsedSec - 7) % 14);
      items.push(
        {
          label: '神魂寂压',
          value:
            mech.playerOutputSuppressRemainingSec > 0
              ? `生效中 -30%（剩余 ${mech.playerOutputSuppressRemainingSec.toFixed(1)}s）`
              : `待触发（下一次 ${nextTrigIn.toFixed(1)}s 后 · 持续 ${dur}s）`,
          tone: mech.playerOutputSuppressRemainingSec > 0 ? 'cinnabar' : 'gold',
        },
        {
          label: '战前准备',
          value: prep.k05FullCleared ? 'K05全破（持续4s）' : '未取得（持续6s）',
          tone: prep.k05FullCleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    case 'v12_boss_core_attendant_reversal': {
      const healPct = prep.k06FullCleared ? 8 : 15;
      items.push(
        {
          label: '逆命回溯',
          value: mech.reversalTriggered ? '已使用（1/1）' : `未触发（35%阈值 · 回血 ${healPct}%）`,
          tone: mech.reversalTriggered ? 'cinnabar' : 'gold',
        },
        {
          label: '战前准备',
          value: prep.k06FullCleared ? 'K06全破（回血8%）' : '未取得（回血15%）',
          tone: prep.k06FullCleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    case 'v12_boss_core_attendant_defilement': {
      const rawPerTick = prep.k06FullCleared ? 0.9 : 1.8;
      const nextTrigIn =
        mech.elapsedSec < 5
          ? 5 - mech.elapsedSec
          : 10 - ((mech.elapsedSec - 5) % 10);
      items.push(
        {
          label: '万秽侵蚀',
          value: `下次脉动 ${nextTrigIn.toFixed(1)}s 后 · 每次 ${rawPerTick} 基础侵蚀（已触 ${mech.erosionTriggerCount} 次）`,
          tone: 'cinnabar',
        },
        {
          label: '战前准备',
          value: prep.k06FullCleared ? 'K06全破（0.9/10s）' : '未取得（1.8/10s）',
          tone: prep.k06FullCleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    case 'v12_boss_core_attendant_origin': {
      const shPct = prep.k06FullCleared ? 7 : 10;
      const nextCheckIn =
        mech.elapsedSec < 6
          ? 6 - mech.elapsedSec
          : 12 - ((mech.elapsedSec - 6) % 12);
      items.push(
        {
          label: '当前护盾',
          value:
            mech.shieldMaxHp > 0 && mech.shieldHp > 0
              ? `${Math.round((mech.shieldHp / Math.max(1, mech.shieldMaxHp)) * 100)}% (${shPct}% 上限)`
              : '无护盾',
          tone: mech.shieldHp > 0 ? 'blue' : 'gold',
        },
        {
          label: '本源护盾次数',
          value: `已生成 ${mech.shieldsGeneratedCount}/2 次 · 下次检查 ${mech.shieldsGeneratedCount >= 2 ? '已达上限' : `${nextCheckIn.toFixed(1)}s 后`}`,
          tone: 'gold',
        },
        {
          label: '战前准备',
          value: prep.k06FullCleared ? 'K06全破（7%护盾）' : '未取得（10%护盾）',
          tone: prep.k06FullCleared ? 'jade' : 'gold',
        }
      );
      break;
    }

    default:
      break;
  }

  return {
    title: '黑暗十殿亲随 · 专属机制状态',
    formalMechanismTag: monster.v12MechanismTag,
    items,
  };
}
