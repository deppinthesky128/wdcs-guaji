import {
  evaluateV12C03AnlanEffectiveParams,
  evaluateV12C03RevivalEffectiveParams,
  evaluateV12C03TenFiendEffectiveParams,
} from './volume12Content03System';
import { VOLUME12_C03_REVIVAL_CLASS_MAP } from '../data/volume12Content03Data';
import type {
  BossPhaseRuntimeState,
  CombatC03MechState,
  CombatC03RevivalState,
  GameState,
  MonsterDefinition,
} from '../types';

export const V12_C03_TEN_FIEND_IDS: ReadonlySet<string> = new Set([
  'v12_boss_fiend_nine_nether',
  'v12_boss_fiend_god_stone',
  'v12_boss_fiend_horned_ant',
  'v12_boss_fiend_kunpeng',
  'v12_boss_fiend_true_dragon',
  'v12_boss_fiend_heavenly_phoenix',
  'v12_boss_fiend_qilin',
  'v12_boss_fiend_thunder_emperor',
  'v12_boss_fiend_gu',
  'v12_boss_fiend_nine_leaf_grass',
]);

export const V12_C03_ANLAN_IDS: ReadonlySet<string> = new Set([
  'v12_boss_anlan_xiandi',
  'v12_boss_anlan_jidao',
]);

function roundSec(n: number): number {
  return Math.round(n * 1e9) / 1e9;
}

export function isV12C03CombatMechMonster(monsterId: string | undefined | null): boolean {
  if (!monsterId) return false;
  return (
    Boolean(VOLUME12_C03_REVIVAL_CLASS_MAP[monsterId]) ||
    V12_C03_TEN_FIEND_IDS.has(monsterId) ||
    V12_C03_ANLAN_IDS.has(monsterId)
  );
}

export function clearV12C03CombatRuntime(state: GameState): void {
  state.combat.c03Revival = undefined;
  state.combat.c03Mech = undefined;
}

export function initV12C03RevivalState(
  state: GameState,
  monster: MonsterDefinition | undefined
): CombatC03RevivalState | undefined {
  if (!monster || !monster.isV12PlateauEntity) return undefined;
  // Isolation: Ten Fiends, Anlan, Ten Ancestors and Altar Protector must never enter generic revival
  if (V12_C03_TEN_FIEND_IDS.has(monster.id) || V12_C03_ANLAN_IDS.has(monster.id)) {
    return undefined;
  }
  const cfg = VOLUME12_C03_REVIVAL_CLASS_MAP[monster.id];
  if (!cfg) return undefined;
  const eff = evaluateV12C03RevivalEffectiveParams(state, monster.id);
  if (!eff || !eff.registered) return undefined;
  return {
    classId: cfg.classId,
    highestUnlockedTier: eff.highestUnlockedTier,
    maxRevivals: eff.effectiveMaxRevivals,
    revivesUsed: 0,
    healRatio: eff.effectiveHealRatio,
    recondenseSec: eff.recondenseSec,
    recondensingRemainingSec: 0,
    lastRevivalHealAmount: 0,
  };
}

export function initV12C03MechState(
  state: GameState,
  monster: MonsterDefinition | undefined
): CombatC03MechState | undefined {
  if (!monster || !monster.isV12PlateauEntity) return undefined;
  const isFiend = V12_C03_TEN_FIEND_IDS.has(monster.id);
  const isAnlan = V12_C03_ANLAN_IDS.has(monster.id);
  if (!isFiend && !isAnlan) return undefined;

  let prepSnapshot: CombatC03MechState['prepSnapshot'] = {
    individualPrepActive: false,
    p08Active: false,
    p09Active: false,
    effectivePrepMultiplier: 1,
  };

  if (isFiend) {
    const tfPrep = evaluateV12C03TenFiendEffectiveParams(state, monster.id);
    if (tfPrep) {
      prepSnapshot = {
        individualPrepActive: tfPrep.individualPrepActive,
        p08Active: tfPrep.p08EnhancementActive,
        p09Active: false,
        effectivePrepMultiplier: tfPrep.effectivePrepMultiplier,
      };
    }
  } else if (isAnlan) {
    const anPrep = evaluateV12C03AnlanEffectiveParams(state, monster.id);
    if (anPrep) {
      prepSnapshot = {
        individualPrepActive: anPrep.p09PrepActive,
        p08Active: false,
        p09Active: anPrep.p09PrepActive,
        effectivePrepMultiplier: 1,
        xiandiPhase2AtkMult: anPrep.xiandiPhase2AtkMult,
        jidaoRegenShieldHpRatio: anPrep.jidaoRegenShieldHpRatio,
        jidaoMarkAtkPctPerLayer: anPrep.jidaoMarkAtkPctPerLayer,
      };
    }
  }

  return {
    monsterId: monster.id,
    elapsedSec: 0,
    prepSnapshot,
    stacks: 0,
    effectiveAttackCount: 0,
    specialAttackPending: false,
    specialAttackCount: 0,
    domainRemainingSec: 0,
    playerOutputSuppressRemainingSec: 0,
    playerOutputSuppressRatio: 0,
    playerDefSuppressRemainingSec: 0,
    playerDefSuppressRatio: 0,
    godStoneSuppressTimerSec: 0,
    godStoneSuppressIntervalSec: 8,
    godStoneShieldTriggered: false,
    godStoneShieldBroken: false,
    kunpengForm: monster.id === 'v12_boss_fiend_kunpeng' ? 'taiyin' : undefined,
    kunpengFormTimerSec: 0,
    trueDragonShieldTriggered: false,
    trueDragonBerserkTriggered: false,
    phoenixNirvanaUsed: false,
    qilinHealTimerSec: 0,
    qilinPhase2Entered: false,
    qilinPhase2SuppressClockSec: 0,
    thunderPhase2Entered: false,
    thunderMode: undefined,
    thunderTimerSec: 0,
    guThreshold60Used: false,
    guThreshold25Used: false,
    guRewindCount: 0,
    nineLeafPhase2Entered: false,
    anlanRegenShieldTimerSec: 0,
    anlanRegenShieldSuccessCount: 0,
    shieldHp: 0,
    shieldMaxHp: 0,
    periodicTriggerCount: 0,
    healTriggerCount: 0,
    totalHealAmount: 0,
  };
}

export interface V12C03TickResult {
  logs: Array<{ message: string; highlight?: 'gold' | 'jade' | 'cinnabar' | 'rare' }>;
}

export function tickV12C03CombatMechanics(
  state: GameState,
  monster: MonsterDefinition,
  dt: number
): V12C03TickResult {
  const logs: V12C03TickResult['logs'] = [];
  const mech = state.combat.c03Mech;
  if (!mech || mech.monsterId !== monster.id || !Number.isFinite(dt) || dt <= 0 || state.combat.monsterHp <= 0) {
    return { logs };
  }

  const prevElapsed = mech.elapsedSec;
  const elapsed = roundSec(prevElapsed + dt);
  mech.elapsedSec = elapsed;

  // Generic temporary debuff countdowns
  if (mech.playerDefSuppressRemainingSec > 0 && monster.id !== 'v12_boss_fiend_thunder_emperor') {
    mech.playerDefSuppressRemainingSec = Math.max(0, roundSec(mech.playerDefSuppressRemainingSec - dt));
    if (mech.playerDefSuppressRemainingSec <= 0) {
      mech.playerDefSuppressRatio = 0;
    }
  }

  if (mech.monsterId === 'v12_boss_fiend_nine_nether') {
    if (mech.domainRemainingSec > 0) {
      const prevDom = mech.domainRemainingSec;
      const nextDom = Math.max(0, roundSec(prevDom - dt));
      mech.domainRemainingSec = nextDom;
      mech.playerOutputSuppressRemainingSec = nextDom;
      if (prevDom > 0 && nextDom <= 0) {
        mech.stacks = 0;
        mech.playerOutputSuppressRatio = 0;
        logs.push({
          message: `【杀域消散】${monster.name} 血煞杀域消散，叠层已清零，下次有效攻击重新计数。`,
          highlight: 'jade',
        });
      }
    }
    return { logs };
  }

  if (mech.monsterId === 'v12_boss_fiend_god_stone') {
    mech.godStoneSuppressTimerSec = roundSec(mech.godStoneSuppressTimerSec + dt);
    const interval = mech.godStoneShieldBroken ? 12 : 8;
    mech.godStoneSuppressIntervalSec = interval;
    while (mech.godStoneSuppressTimerSec >= interval - 1e-9) {
      mech.godStoneSuppressTimerSec = Math.max(0, roundSec(mech.godStoneSuppressTimerSec - interval));
      const defDrop = mech.prepSnapshot.individualPrepActive ? 0.15 : 0.2;
      mech.playerDefSuppressRatio = defDrop;
      mech.playerDefSuppressRemainingSec = 5;
      mech.periodicTriggerCount += 1;
      logs.push({
        message: `【万法镇封】${monster.name} 发动防御压制，玩家有效防御降低 ${(defDrop * 100).toFixed(0)}%，持续 5 秒！`,
        highlight: 'cinnabar',
      });
    }
    return { logs };
  }

  if (mech.monsterId === 'v12_boss_fiend_kunpeng') {
    mech.kunpengFormTimerSec = roundSec(mech.kunpengFormTimerSec + dt);
    while (mech.kunpengFormTimerSec >= 8 - 1e-9) {
      mech.kunpengFormTimerSec = Math.max(0, roundSec(mech.kunpengFormTimerSec - 8));
      mech.kunpengForm = mech.kunpengForm === 'taiyin' ? 'taiyang' : 'taiyin';
      mech.periodicTriggerCount += 1;
      logs.push({
        message: `【阴阳轮转】${monster.name} 切换至【${mech.kunpengForm === 'taiyin' ? '太阴守御' : '太阳暴虐'}】形态！`,
        highlight: 'gold',
      });
    }
    return { logs };
  }

  if (mech.monsterId === 'v12_boss_fiend_true_dragon') {
    const suppressRatio = mech.prepSnapshot.individualPrepActive ? 0.1875 : 0.25;
    const prevCycleIdx = Math.floor(prevElapsed / 12 + 1e-10);
    const curCycleIdx = Math.floor(elapsed / 12 + 1e-10);
    const inActiveNow = (elapsed % 12) < 6 - 1e-9;
    if ((prevElapsed === 0 && dt > 0) || curCycleIdx > prevCycleIdx) {
      mech.periodicTriggerCount += 1;
      logs.push({
        message: `【腐朽龙威】${monster.name} 龙威镇压降临（6秒内玩家输出降低 ${(suppressRatio * 100).toFixed(2).replace(/\.00$/, '')}%）！`,
        highlight: 'cinnabar',
      });
    }
    mech.playerOutputSuppressRatio = inActiveNow ? suppressRatio : 0;
    mech.playerOutputSuppressRemainingSec = inActiveNow ? Math.max(0, roundSec(6 - (elapsed % 12))) : 0;
    return { logs };
  }

  if (mech.monsterId === 'v12_boss_fiend_qilin') {
    if (!mech.qilinPhase2Entered) {
      mech.qilinHealTimerSec = roundSec(mech.qilinHealTimerSec + dt);
      while (mech.qilinHealTimerSec >= 10 - 1e-9) {
        mech.qilinHealTimerSec = Math.max(0, roundSec(mech.qilinHealTimerSec - 10));
        const healRatio = mech.prepSnapshot.individualPrepActive
          ? mech.prepSnapshot.p08Active
            ? 0.012
            : 0.015
          : 0.025;
        const rawHeal = Math.round(monster.hp * healRatio);
        const beforeHp = state.combat.monsterHp;
        const nextHp = Math.min(monster.hp, beforeHp + rawHeal);
        const actual = Math.max(0, nextHp - beforeHp);
        state.combat.monsterHp = nextHp;
        mech.healTriggerCount += 1;
        mech.totalHealAmount += actual;
        logs.push({
          message: `【祥瑞逆生】${monster.name} 每10秒汲取灰雾恢复 ${(healRatio * 100).toFixed(2).replace(/\.?0+$/, '')}% 最大生命！`,
          highlight: 'gold',
        });
      }
    } else {
      const prevClock = mech.qilinPhase2SuppressClockSec;
      const nextClock = roundSec(prevClock + dt);
      mech.qilinPhase2SuppressClockSec = nextClock;
      const prevCycle = Math.floor(prevClock / 10 + 1e-10);
      const curCycle = Math.floor(nextClock / 10 + 1e-10);
      const inActiveNow = (nextClock % 10) < 6 - 1e-9;
      if (curCycle > prevCycle) {
        mech.periodicTriggerCount += 1;
        logs.push({
          message: `【逆瑞镇压】${monster.name} 再度展开输出压制领域（6秒输出降低 20%）！`,
          highlight: 'cinnabar',
        });
      }
      mech.playerOutputSuppressRatio = inActiveNow ? 0.2 : 0;
      mech.playerOutputSuppressRemainingSec = inActiveNow ? Math.max(0, roundSec(6 - (nextClock % 10))) : 0;
    }
    return { logs };
  }

  if (mech.monsterId === 'v12_boss_fiend_thunder_emperor') {
    if (mech.thunderPhase2Entered && mech.thunderMode) {
      mech.thunderTimerSec = roundSec(mech.thunderTimerSec - dt);
      while (mech.thunderTimerSec <= 1e-9) {
        mech.thunderMode = mech.thunderMode === 'burst' ? 'charge' : 'burst';
        mech.thunderTimerSec = roundSec(mech.thunderTimerSec + 4);
        if (mech.thunderMode === 'burst') {
          mech.periodicTriggerCount += 1;
          mech.playerDefSuppressRatio = 0.15;
        } else {
          mech.playerDefSuppressRatio = 0;
        }
        logs.push({
          message:
            mech.thunderMode === 'burst'
              ? `【寂灭雷爆】${monster.name} 进入 4 秒黑雷爆发（攻击强化，玩家防御降低 15%）！`
              : `【蓄雷积势】${monster.name} 爆发暂歇，进入 4 秒蓄雷期。`,
          highlight: mech.thunderMode === 'burst' ? 'cinnabar' : 'jade',
        });
      }
      mech.playerDefSuppressRemainingSec = mech.thunderMode === 'burst' ? mech.thunderTimerSec : 0;
    }
    return { logs };
  }

  if (mech.monsterId === 'v12_boss_fiend_nine_leaf_grass') {
    if (mech.playerOutputSuppressRemainingSec > 0) {
      mech.playerOutputSuppressRemainingSec = Math.max(0, roundSec(mech.playerOutputSuppressRemainingSec - dt));
      if (mech.playerOutputSuppressRemainingSec <= 0) {
        mech.playerOutputSuppressRatio = 0;
      }
    }
    return { logs };
  }

  if (mech.monsterId === 'v12_boss_anlan_jidao' && state.combat.bossPhaseState) {
    mech.anlanRegenShieldTimerSec = roundSec(mech.anlanRegenShieldTimerSec + dt);
    while (mech.anlanRegenShieldTimerSec >= 8 - 1e-9) {
      mech.anlanRegenShieldTimerSec = Math.max(0, roundSec(mech.anlanRegenShieldTimerSec - 8));
      if (mech.anlanRegenShieldSuccessCount < 2) {
        const bps = state.combat.bossPhaseState;
        if (bps.shieldHp > 0) {
          logs.push({
            message: `【原初再生盾】场上尚存既有护盾，本次检查跳过（不消耗次数，不叠加覆盖）。`,
            highlight: 'jade',
          });
        } else {
          const shieldRatio = mech.prepSnapshot.jidaoRegenShieldHpRatio ?? 0.08;
          const shieldAmt = Math.round(monster.hp * shieldRatio);
          bps.shieldHp = shieldAmt;
          bps.shieldMaxHp = shieldAmt;
          mech.anlanRegenShieldSuccessCount += 1;
          mech.periodicTriggerCount += 1;
          logs.push({
            message: `【原初再生盾】${monster.name} 成功凝结 ${(shieldRatio * 100).toFixed(1).replace(/\.0$/, '')}% 最大HP再生护盾（第 ${mech.anlanRegenShieldSuccessCount}/2 次）！`,
            highlight: 'cinnabar',
          });
        }
      }
    }
  }

  return { logs };
}

export interface V12C03BossRuntimeModifiers {
  atkMult: number;
  speedMult: number;
  bossDmgReductionBonus: number;
  playerDefSuppressRatio: number;
  playerOutputSuppressRatio: number;
  isSpecialAttack: boolean;
  /** Direct Phase 2 ATK multiplier override for Anlan Xiandi when P09 is active */
  xiandiAtkOverride?: number;
}

export function getV12C03BossRuntimeModifiers(
  monster: MonsterDefinition,
  bossPhaseState: BossPhaseRuntimeState | undefined,
  mech: CombatC03MechState | undefined
): V12C03BossRuntimeModifiers {
  const base: V12C03BossRuntimeModifiers = {
    atkMult: 1,
    speedMult: 1,
    bossDmgReductionBonus: 0,
    playerDefSuppressRatio: 0,
    playerOutputSuppressRatio: 0,
    isSpecialAttack: false,
  };
  if (!mech || mech.monsterId !== monster.id) return base;

  const prep = mech.prepSnapshot.individualPrepActive;
  const p08 = mech.prepSnapshot.p08Active;

  switch (monster.id) {
    case 'v12_boss_fiend_nine_nether':
      base.atkMult = 1 + 0.03 * mech.stacks;
      base.playerOutputSuppressRatio = mech.domainRemainingSec > 0 ? (prep ? 0.175 : 0.25) : 0;
      break;
    case 'v12_boss_fiend_god_stone':
      base.bossDmgReductionBonus = mech.shieldHp > 0 ? 0.15 : 0;
      base.playerDefSuppressRatio = mech.playerDefSuppressRemainingSec > 0 ? mech.playerDefSuppressRatio : 0;
      break;
    case 'v12_boss_fiend_horned_ant':
      if (mech.specialAttackPending) {
        base.isSpecialAttack = true;
        base.atkMult = 1.35;
      } else {
        base.atkMult = 1 + (prep ? 0.045 : 0.06) * mech.stacks;
      }
      break;
    case 'v12_boss_fiend_kunpeng':
      if (mech.kunpengForm === 'taiyin') {
        base.bossDmgReductionBonus = prep ? 0.225 : 0.3;
      } else if (mech.kunpengForm === 'taiyang') {
        base.atkMult = prep ? 1.225 : 1.3;
        base.speedMult = prep ? 1.1125 : 1.15;
      }
      break;
    case 'v12_boss_fiend_true_dragon':
      if (mech.trueDragonBerserkTriggered) {
        base.atkMult = 1.25;
        base.speedMult = 1.15;
      }
      base.playerOutputSuppressRatio =
        (mech.elapsedSec % 12) < 6 - 1e-9 ? (prep ? 0.1875 : 0.25) : 0;
      break;
    case 'v12_boss_fiend_qilin':
      base.playerOutputSuppressRatio =
        mech.qilinPhase2Entered && (mech.qilinPhase2SuppressClockSec % 10) < 6 - 1e-9 ? 0.2 : 0;
      break;
    case 'v12_boss_fiend_thunder_emperor':
      if (mech.thunderPhase2Entered && mech.thunderMode === 'burst') {
        base.atkMult = prep ? (p08 ? 1.224 : 1.28) : 1.4;
        base.playerDefSuppressRatio = 0.15;
      }
      break;
    case 'v12_boss_fiend_nine_leaf_grass': {
      const p2Mult = mech.nineLeafPhase2Entered ? 1.15 : 1;
      if (mech.specialAttackPending) {
        base.isSpecialAttack = true;
        const sevMult = prep ? (p08 ? 1.3 : 1.375) : 1.5;
        base.atkMult = p2Mult * sevMult;
      } else {
        base.atkMult = p2Mult;
      }
      base.playerOutputSuppressRatio =
        mech.playerOutputSuppressRemainingSec > 0 ? mech.playerOutputSuppressRatio : 0;
      break;
    }
    case 'v12_boss_anlan_xiandi':
      if (bossPhaseState?.currentPhaseIndex === 2 && mech.prepSnapshot.p09Active) {
        base.xiandiAtkOverride = monster.atk * (mech.prepSnapshot.xiandiPhase2AtkMult ?? 1.2);
      }
      break;
    case 'v12_boss_anlan_jidao': {
      const perLayer = mech.prepSnapshot.jidaoMarkAtkPctPerLayer ?? 0.06;
      base.atkMult = 1 + perLayer * mech.stacks;
      break;
    }
    default:
      break;
  }

  return base;
}

export function consumeV12C03SpecialAttackOnSwing(
  monster: MonsterDefinition,
  mech: CombatC03MechState | undefined
): { wasSpecialAttack: boolean; logs: V12C03TickResult['logs'] } {
  const logs: V12C03TickResult['logs'] = [];
  if (!mech || mech.monsterId !== monster.id || !mech.specialAttackPending) {
    return { wasSpecialAttack: false, logs };
  }
  mech.specialAttackPending = false;
  mech.stacks = 0;
  mech.specialAttackCount += 1;

  if (monster.id === 'v12_boss_fiend_horned_ant') {
    logs.push({
      message: `【极力崩星重击】${monster.name} 倾泻5层极力打出 1.35× 重击，叠层清零！`,
      highlight: 'cinnabar',
    });
  } else if (monster.id === 'v12_boss_fiend_nine_leaf_grass') {
    const p08 = mech.prepSnapshot.p08Active;
    const prep = mech.prepSnapshot.individualPrepActive;
    const sevMult = prep ? (p08 ? 1.3 : 1.375) : 1.5;
    logs.push({
      message: `【九叶斩道】${monster.name} 释放9层剑意斩出 ${sevMult}× 斩道攻击，剑意清零！`,
      highlight: 'cinnabar',
    });
  }
  return { wasSpecialAttack: true, logs };
}

export function recordV12C03EffectiveBossAttack(
  monster: MonsterDefinition,
  currentMonsterHp: number,
  mech: CombatC03MechState | undefined,
  options: { actualPlayerHpDamage: number; wasSpecialAttack: boolean }
): V12C03TickResult {
  const logs: V12C03TickResult['logs'] = [];
  if (!mech || mech.monsterId !== monster.id || options.actualPlayerHpDamage <= 0) {
    return { logs };
  }

  mech.effectiveAttackCount += 1;
  const prep = mech.prepSnapshot.individualPrepActive;
  const p08 = mech.prepSnapshot.p08Active;

  if (options.wasSpecialAttack) {
    // Special attack replaces normal attack: NEVER inserts an extra attack event or stacks!
    if (monster.id === 'v12_boss_fiend_nine_leaf_grass') {
      const suppress = prep ? (p08 ? 0.12 : 0.15) : 0.2;
      mech.playerOutputSuppressRatio = suppress;
      mech.playerOutputSuppressRemainingSec = 4;
      logs.push({
        message: `【剑意压制】斩道攻击重创玩家，输出降低 ${(suppress * 100).toFixed(0)}%，持续 4 秒！`,
        highlight: 'cinnabar',
      });
    }
    return { logs };
  }

  switch (monster.id) {
    case 'v12_boss_fiend_nine_nether': {
      if (mech.domainRemainingSec <= 0) {
        mech.stacks = Math.min(10, mech.stacks + 1);
        if (mech.stacks >= 10) {
          mech.domainRemainingSec = 6;
          const suppress = prep ? 0.175 : 0.25;
          mech.playerOutputSuppressRatio = suppress;
          mech.playerOutputSuppressRemainingSec = 6;
          mech.periodicTriggerCount += 1;
          logs.push({
            message: `【血煞杀域】${monster.name} 蓄满 10 层杀戮，展开 6 秒杀域（玩家输出降低 ${(suppress * 100).toFixed(1).replace(/\.0$/, '')}%）！`,
            highlight: 'cinnabar',
          });
        }
      }
      break;
    }
    case 'v12_boss_fiend_horned_ant': {
      const mult = currentMonsterHp <= monster.hp * 0.3 ? 1.5 : 1;
      mech.stacks = Math.min(5, roundSec(mech.stacks + 1 * mult));
      if (mech.stacks >= 5 - 1e-9) {
        mech.stacks = 5;
        mech.specialAttackPending = true;
      }
      break;
    }
    case 'v12_boss_fiend_nine_leaf_grass': {
      const mult = mech.nineLeafPhase2Entered ? 1.5 : 1;
      mech.stacks = Math.min(9, roundSec(mech.stacks + 1 * mult));
      if (mech.stacks >= 9 - 1e-9) {
        mech.stacks = 9;
        mech.specialAttackPending = true;
      }
      break;
    }
    case 'v12_boss_anlan_jidao': {
      if (mech.stacks < 5) {
        mech.stacks = Math.min(5, mech.stacks + 1);
      }
      break;
    }
    default:
      break;
  }

  return { logs };
}

export interface V12C03DamageApplyResult {
  nextMonsterHp: number;
  hpDamageDealt: number;
  shieldDamageDealt: number;
  revivalTriggered: boolean;
  logs: V12C03TickResult['logs'];
}

/**
 * Applies incoming player damage (after V11/offense calculation, before C03 suppression/DR/shields/locks/rewind/revival)
 * for non-`phases` C03 bosses (god_stone, true_dragon, qilin, thunder_emperor, gu, nine_leaf_grass, nine_nether, horned_ant, kunpeng)
 * and finite-revival mobs/elites/bosses.
 */
export function applyV12C03NonPhaseDamage(
  monster: MonsterDefinition,
  currentHp: number,
  rawDamage: number,
  mech: CombatC03MechState | undefined,
  revival: CombatC03RevivalState | undefined
): V12C03DamageApplyResult {
  const logs: V12C03TickResult['logs'] = [];
  const mods = getV12C03BossRuntimeModifiers(monster, undefined, mech);
  const afterSuppress = rawDamage * (1 - mods.playerOutputSuppressRatio);
  const dmgAfterDr = Math.max(1, Math.round(afterSuppress * (1 - mods.bossDmgReductionBonus)));

  let remaining = dmgAfterDr;
  let shieldDamageDealt = 0;

  if (mech && mech.shieldHp > 0) {
    shieldDamageDealt = Math.min(mech.shieldHp, remaining);
    const prevShield = mech.shieldHp;
    mech.shieldHp = Math.max(0, prevShield - shieldDamageDealt);
    remaining -= shieldDamageDealt;
    if (monster.id === 'v12_boss_fiend_god_stone' && prevShield > 0 && mech.shieldHp <= 0) {
      mech.godStoneShieldBroken = true;
      mech.godStoneSuppressIntervalSec = 12;
      logs.push({
        message: `【镇封碎裂】${monster.name} 25%护盾已被击破，防御压制周期延长至 12 秒！`,
        highlight: 'jade',
      });
    }
  }

  if (remaining <= 0) {
    return {
      nextMonsterHp: currentHp,
      hpDamageDealt: 0,
      shieldDamageDealt,
      revivalTriggered: false,
      logs,
    };
  }

  let nextHp = Math.max(0, currentHp - remaining);
  const prep = mech?.prepSnapshot.individualPrepActive ?? false;
  const p08 = mech?.prepSnapshot.p08Active ?? false;

  if (mech && mech.monsterId === monster.id) {
    if (monster.id === 'v12_boss_fiend_god_stone' && !mech.godStoneShieldTriggered) {
      const lockHp = Math.max(1, Math.floor(monster.hp * 0.5));
      if (nextHp <= lockHp) {
        nextHp = lockHp;
        mech.godStoneShieldTriggered = true;
        const ratio = prep ? 0.1875 : 0.25;
        const sh = Math.round(monster.hp * ratio);
        mech.shieldHp = sh;
        mech.shieldMaxHp = sh;
        logs.push({
          message: `【万法镇封】${monster.name} 触发50%锁血，展开 ${(ratio * 100).toFixed(2).replace(/\.00$/, '')}% 护盾（额外减伤15%）！`,
          highlight: 'cinnabar',
        });
      }
    } else if (monster.id === 'v12_boss_fiend_true_dragon') {
      if (!mech.trueDragonShieldTriggered) {
        const lock60 = Math.max(1, Math.floor(monster.hp * 0.6));
        if (nextHp <= lock60) {
          nextHp = lock60;
          mech.trueDragonShieldTriggered = true;
          const ratio = prep ? 0.15 : 0.2;
          const sh = Math.round(monster.hp * ratio);
          mech.shieldHp = sh;
          mech.shieldMaxHp = sh;
          logs.push({
            message: `【龙鳞护盾】${monster.name} 触发60%锁血，凝聚 ${(ratio * 100).toFixed(0)}% 最大HP护盾！`,
            highlight: 'cinnabar',
          });
        }
      } else if (!mech.trueDragonBerserkTriggered) {
        const lock25 = Math.max(1, Math.floor(monster.hp * 0.25));
        if (nextHp <= lock25) {
          nextHp = lock25;
          mech.trueDragonBerserkTriggered = true;
          logs.push({
            message: `【残鳞狂暴】${monster.name} 进入25%狂暴阶段（攻击×1.25、攻速×1.15，不新增回血与护盾）！`,
            highlight: 'cinnabar',
          });
        }
      }
    } else if (monster.id === 'v12_boss_fiend_qilin' && !mech.qilinPhase2Entered) {
      const lock40 = Math.max(1, Math.floor(monster.hp * 0.4));
      if (nextHp <= lock40) {
        nextHp = lock40;
        mech.qilinPhase2Entered = true;
        mech.qilinPhase2SuppressClockSec = 0;
        mech.playerOutputSuppressRatio = 0.2;
        mech.playerOutputSuppressRemainingSec = 6;
        mech.periodicTriggerCount += 1;
        logs.push({
          message: `【逆瑞降世】${monster.name} 40%锁血停止周期回血，立即展开6秒20%输出压制（10秒周期）！`,
          highlight: 'cinnabar',
        });
      }
    } else if (monster.id === 'v12_boss_fiend_thunder_emperor' && !mech.thunderPhase2Entered) {
      const lock55 = Math.max(1, Math.floor(monster.hp * 0.55));
      if (nextHp <= lock55) {
        nextHp = lock55;
        mech.thunderPhase2Entered = true;
        mech.thunderMode = 'burst';
        mech.thunderTimerSec = 4;
        mech.playerDefSuppressRatio = 0.15;
        mech.playerDefSuppressRemainingSec = 4;
        mech.periodicTriggerCount += 1;
        logs.push({
          message: `【寂灭雷劫】${monster.name} 55%锁血立即开启4秒雷爆（攻+40%/准备修正、玩家防御-15%）！`,
          highlight: 'cinnabar',
        });
      }
    } else if (monster.id === 'v12_boss_fiend_gu') {
      const rewindRatio = prep ? (p08 ? 0.072 : 0.09) : 0.15;
      const rewindAmt = Math.round(monster.hp * rewindRatio);
      if (!mech.guThreshold60Used) {
        const th60 = Math.max(1, Math.floor(monster.hp * 0.6));
        if (nextHp <= th60) {
          mech.guThreshold60Used = true;
          mech.guRewindCount += 1;
          mech.healTriggerCount += 1;
          const rewoundHp = Math.min(monster.hp, th60 + rewindAmt);
          mech.totalHealAmount += rewoundHp - th60;
          nextHp = rewoundHp;
          logs.push({
            message: `【错乱光阴】${monster.name} 跨越60%阈值触发第1次生命回溯，恢复 ${(rewindRatio * 100).toFixed(1).replace(/\.0$/, '')}% 最大HP！`,
            highlight: 'cinnabar',
          });
        }
      } else if (!mech.guThreshold25Used) {
        const th25 = Math.max(1, Math.floor(monster.hp * 0.25));
        if (nextHp <= th25) {
          mech.guThreshold25Used = true;
          mech.guRewindCount += 1;
          mech.healTriggerCount += 1;
          const rewoundHp = Math.min(monster.hp, th25 + rewindAmt);
          mech.totalHealAmount += rewoundHp - th25;
          nextHp = rewoundHp;
          logs.push({
            message: `【错乱光阴】${monster.name} 跨越25%阈值触发第2次生命回溯，恢复 ${(rewindRatio * 100).toFixed(1).replace(/\.0$/, '')}% 最大HP！`,
            highlight: 'cinnabar',
          });
        }
      }
    } else if (monster.id === 'v12_boss_fiend_nine_leaf_grass' && !mech.nineLeafPhase2Entered) {
      const lock30 = Math.max(1, Math.floor(monster.hp * 0.3));
      if (nextHp <= lock30) {
        nextHp = lock30;
        mech.nineLeafPhase2Entered = true;
        logs.push({
          message: `【九剑归一】${monster.name} 30%锁血进入终境（攻击×1.15、剑意积累×1.5）！`,
          highlight: 'cinnabar',
        });
      }
    }
  }

  let revivalTriggered = false;
  if (nextHp <= 0 && revival && revival.revivesUsed < revival.maxRevivals) {
    revival.revivesUsed += 1;
    const healAmt = Math.max(1, Math.min(monster.hp, Math.round(monster.hp * revival.healRatio)));
    revival.lastRevivalHealAmount = healAmt;
    revival.recondensingRemainingSec = revival.recondenseSec;
    nextHp = healAmt;
    revivalTriggered = true;
    logs.push({
      message: `【有限复生】${monster.name} 耗尽当前气血后触发灰雾重凝（第 ${revival.revivesUsed}/${revival.maxRevivals} 次，恢复 ${(revival.healRatio * 100).toFixed(1).replace(/\.0$/, '')}% HP，重凝 ${revival.recondenseSec} 秒暂停双方攻击）！`,
      highlight: 'cinnabar',
    });
  }

  return {
    nextMonsterHp: nextHp,
    hpDamageDealt: Math.max(0, currentHp - nextHp),
    shieldDamageDealt,
    revivalTriggered,
    logs,
  };
}

export interface V12C03CombatHudBadge {
  title: string;
  formalMechanismTag?: string;
  items: Array<{ label: string; value: string; tone?: 'gold' | 'jade' | 'cinnabar' | 'blue' }>;
}

export function getV12C03CombatHudSnapshot(
  state: GameState,
  monster: MonsterDefinition | undefined
): V12C03CombatHudBadge | null {
  if (!monster || !monster.isV12PlateauEntity) return null;
  const rev = state.combat.c03Revival;
  const mech = state.combat.c03Mech;
  const bps = state.combat.bossPhaseState;

  if (!rev && (!mech || mech.monsterId !== monster.id)) {
    return null;
  }

  const items: V12C03CombatHudBadge['items'] = [];

  if (rev) {
    items.push({
      label: '有限复生',
      value: `已用 ${rev.revivesUsed}/${rev.maxRevivals} · 克制 ${rev.highestUnlockedTier}`,
      tone: rev.recondensingRemainingSec > 0 ? 'cinnabar' : 'gold',
    });
    if (rev.recondensingRemainingSec > 0) {
      items.push({
        label: '灰雾重凝',
        value: `重凝中 ${rev.recondensingRemainingSec.toFixed(1)}s（双方暂停攻击·侵蚀照常）`,
        tone: 'cinnabar',
      });
    }
  }

  if (mech && mech.monsterId === monster.id) {
    const prepTags: string[] = [];
    if (mech.prepSnapshot.individualPrepActive) prepTags.push('专属准备');
    if (mech.prepSnapshot.p08Active) prepTags.push('P08');
    if (mech.prepSnapshot.p09Active) prepTags.push('P09');
    if (prepTags.length > 0) {
      items.push({ label: '战前准备', value: prepTags.join(' + '), tone: 'jade' });
    }

    if (mech.shieldMaxHp > 0 && mech.shieldHp > 0) {
      items.push({
        label: '机制护盾',
        value: `${Math.round((mech.shieldHp / Math.max(1, mech.shieldMaxHp)) * 100)}%`,
        tone: 'blue',
      });
    }

    switch (monster.id) {
      case 'v12_boss_fiend_nine_nether':
        items.push({ label: '杀戮叠层', value: `${mech.stacks}/10`, tone: 'gold' });
        if (mech.domainRemainingSec > 0) {
          items.push({
            label: '杀域压制',
            value: `输出-${(mech.playerOutputSuppressRatio * 100).toFixed(1).replace(/\.0$/, '')}% (${mech.domainRemainingSec.toFixed(1)}s)`,
            tone: 'cinnabar',
          });
        }
        break;
      case 'v12_boss_fiend_god_stone':
        items.push({
          label: '镇封周期',
          value: `${mech.godStoneSuppressTimerSec.toFixed(1)}/${mech.godStoneSuppressIntervalSec}s${mech.godStoneShieldBroken ? '（破盾后）' : ''}`,
          tone: 'gold',
        });
        if (mech.playerDefSuppressRemainingSec > 0) {
          items.push({
            label: '防御压制',
            value: `防御-${(mech.playerDefSuppressRatio * 100).toFixed(0)}% (${mech.playerDefSuppressRemainingSec.toFixed(1)}s)`,
            tone: 'cinnabar',
          });
        }
        break;
      case 'v12_boss_fiend_horned_ant':
        items.push({
          label: '极力叠层',
          value: `${Number.isInteger(mech.stacks) ? mech.stacks : mech.stacks.toFixed(1)}/5`,
          tone: 'gold',
        });
        if (mech.specialAttackPending) {
          items.push({ label: '特殊攻击', value: '下击 1.35× 重击就绪', tone: 'cinnabar' });
        }
        break;
      case 'v12_boss_fiend_kunpeng':
        items.push({
          label: '阴阳形态',
          value: `${mech.kunpengForm === 'taiyin' ? '太阴（减伤）' : '太阳（强攻）'} · ${mech.kunpengFormTimerSec.toFixed(1)}/8s`,
          tone: mech.kunpengForm === 'taiyin' ? 'blue' : 'cinnabar',
        });
        break;
      case 'v12_boss_fiend_true_dragon':
        items.push({
          label: '当前阶段',
          value: mech.trueDragonBerserkTriggered ? '残鳞狂暴（三段）' : mech.trueDragonShieldTriggered ? '龙鳞护盾（二段）' : '初威（一段）',
          tone: 'gold',
        });
        if (mech.playerOutputSuppressRemainingSec > 0) {
          items.push({
            label: '龙威压制',
            value: `输出-${(mech.playerOutputSuppressRatio * 100).toFixed(2).replace(/\.00$/, '')}% (${mech.playerOutputSuppressRemainingSec.toFixed(1)}s)`,
            tone: 'cinnabar',
          });
        }
        break;
      case 'v12_boss_fiend_heavenly_phoenix':
        items.push({
          label: '不祥涅槃',
          value: mech.phoenixNirvanaUsed ? '已触发单次涅槃回血' : '破盾触发涅槃（未触发）',
          tone: mech.phoenixNirvanaUsed ? 'cinnabar' : 'gold',
        });
        break;
      case 'v12_boss_fiend_qilin':
        items.push({
          label: '祥瑞态势',
          value: mech.qilinPhase2Entered
            ? `二阶段压制${mech.playerOutputSuppressRemainingSec > 0 ? `生效 (${mech.playerOutputSuppressRemainingSec.toFixed(1)}s)` : '间歇'}`
            : `一阶段回血 (${mech.qilinHealTimerSec.toFixed(1)}/10s)`,
          tone: mech.qilinPhase2Entered && mech.playerOutputSuppressRemainingSec > 0 ? 'cinnabar' : 'gold',
        });
        break;
      case 'v12_boss_fiend_thunder_emperor':
        items.push({
          label: '雷劫状态',
          value: !mech.thunderPhase2Entered
            ? '一阶段（无雷劫）'
            : `${mech.thunderMode === 'burst' ? '爆发' : '蓄雷'} ${mech.thunderTimerSec.toFixed(1)}/4s`,
          tone: mech.thunderMode === 'burst' ? 'cinnabar' : 'gold',
        });
        break;
      case 'v12_boss_fiend_gu':
        items.push({
          label: '光阴回溯',
          value: `剩余 ${2 - mech.guRewindCount}/2 次`,
          tone: mech.guRewindCount > 0 ? 'cinnabar' : 'gold',
        });
        break;
      case 'v12_boss_fiend_nine_leaf_grass':
        items.push({
          label: '剑意叠层',
          value: `${Number.isInteger(mech.stacks) ? mech.stacks : mech.stacks.toFixed(1)}/9${mech.nineLeafPhase2Entered ? ' (二段×1.5)' : ''}`,
          tone: 'gold',
        });
        if (mech.specialAttackPending) {
          items.push({ label: '特殊攻击', value: '下击斩道攻击就绪', tone: 'cinnabar' });
        }
        if (mech.playerOutputSuppressRemainingSec > 0) {
          items.push({
            label: '剑意压制',
            value: `输出-${(mech.playerOutputSuppressRatio * 100).toFixed(0)}% (${mech.playerOutputSuppressRemainingSec.toFixed(1)}s)`,
            tone: 'cinnabar',
          });
        }
        break;
      case 'v12_boss_anlan_xiandi':
        items.push({
          label: '阶段态势',
          value: `阶段 ${bps?.currentPhaseIndex ?? 1}/2`,
          tone: 'gold',
        });
        break;
      case 'v12_boss_anlan_jidao':
        items.push({
          label: '再生护盾',
          value: `已生成 ${mech.anlanRegenShieldSuccessCount}/2 次 · 下检 ${(8 - mech.anlanRegenShieldTimerSec).toFixed(1)}s`,
          tone: 'blue',
        });
        items.push({
          label: '裂界矛印记',
          value: `${mech.stacks}/5 (+${((mech.prepSnapshot.jidaoMarkAtkPctPerLayer ?? 0.06) * mech.stacks * 100).toFixed(1).replace(/\.0$/, '')}% 攻)`,
          tone: 'cinnabar',
        });
        break;
      default:
        break;
    }
  }

  return {
    title: rev && !mech ? '外围有限复生机制' : monster.id.startsWith('v12_boss_anlan_') ? '安澜独立机制状态' : '堕化十凶机制状态',
    formalMechanismTag: monster.v12MechanismTag,
    items,
  };
}
