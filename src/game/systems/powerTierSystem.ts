import { GameState, PowerTier } from '../types';

export interface PowerTierMeta {
  tier: PowerTier;
  name: string;
  shortName: string;
  minRealmIndex: number;
  description: string;
}

export const POWER_TIER_META: Record<PowerTier, PowerTierMeta> = {
  1: {
    tier: 1,
    name: '第一层 · 凡人与武道强者',
    shortName: '凡尘武道',
    minRealmIndex: 0,
    description: '江湖侠客、山寨首领、宗门长老与地方高手，凡人武侠阶段可直接接触与交手。',
  },
  2: {
    tier: 2,
    name: '第二层 · 年轻天才与古代传承',
    shortName: '大荒天骄',
    minRealmIndex: 17,
    description: '大荒前期与下界探索阶段登场的少年奇才与太古遗种，以当时成长阶段的实力现身。',
  },
  3: {
    tier: 3,
    name: '第三层 · 上古道统与强者',
    shortName: '道州古教',
    minRealmIndex: 18,
    description: '三千道州与仙古秘境中的古教传人、书院宿老与上古道统强者。',
  },
  4: {
    tier: 4,
    name: '第四层 · 至尊与仙道人物',
    shortName: '至尊仙道',
    minRealmIndex: 21,
    description: '九天十地、原始帝关与异域战争中的极道至尊、真仙、不朽之王与仙王级存在。',
  },
  5: {
    tier: 5,
    name: '第五层 · 大帝级与遮天人物',
    shortName: '古帝遮天',
    minRealmIndex: 24,
    description: '遮天纪元中的神王、准帝、古之大帝与红尘仙，需完成乱古探索后方会逐步显现。',
  },
  6: {
    tier: 6,
    name: '第六层 · 超越常规仙道存在',
    shortName: '终极仙帝',
    minRealmIndex: 28,
    description: '准仙帝、尸骸仙帝与诸天终极形态，游戏后期终极目标；弱小时仅能感受无上威压。',
  },
};

export function getPlayerPowerTier(realmIndex: number): PowerTier {
  if (realmIndex >= 28) return 6;
  if (realmIndex >= 24) return 5;
  if (realmIndex >= 21) return 4;
  if (realmIndex >= 18) return 3;
  if (realmIndex >= 17) return 2;
  return 1;
}

export interface PowerGapEvaluation {
  playerTier: PowerTier;
  targetTier: PowerTier;
  tierGap: number;
  suppressed: boolean;
  canInspectStats: boolean;
  canChallenge: boolean;
  pressureLevel: 'none' | 'caution' | 'overwhelming';
  warningText?: string;
}

/**
 * Evaluates whether a target of `targetTier` exerts overwhelming aura suppression over the player.
 * High-tier entities (Tier 4-6) cannot be challenged or inspected by low-tier players.
 */
export function evaluatePowerGap(state: GameState, targetTier: PowerTier): PowerGapEvaluation {
  const playerTier = getPlayerPowerTier(state.realmIndex);
  const tierGap = targetTier - playerTier;

  // Tier 4+ figures exert absolute aura suppression if player is >= 2 tiers below (or >= 1 tier below for Tier 6)
  if ((targetTier >= 4 && tierGap >= 2) || (targetTier === 6 && tierGap >= 1)) {
    return {
      playerTier,
      targetTier,
      tierGap,
      suppressed: true,
      canInspectStats: false,
      canChallenge: false,
      pressureLevel: 'overwhelming',
      warningText: '境界差距过大，神识剧烈震颤，无法探查属性亦无法发起攻击。',
    };
  }

  if (tierGap === 1 && targetTier >= 3) {
    return {
      playerTier,
      targetTier,
      tierGap,
      suppressed: false,
      canInspectStats: true,
      canChallenge: false,
      pressureLevel: 'caution',
      warningText: '对方气息深不可测，虽可隐约感知，却尚无资格正面交锋。',
    };
  }

  return {
    playerTier,
    targetTier,
    tierGap,
    suppressed: false,
    canInspectStats: true,
    canChallenge: true,
    pressureLevel: 'none',
  };
}
