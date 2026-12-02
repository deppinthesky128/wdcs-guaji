import { REALMS } from './data/realms';
import { syncAllWorldLore } from './systems/characterAppearanceSystem';
import { syncDaoTreePointsForRealm } from './systems/daoTreeSystem';
import { removeItemFromInventory } from './systems/inventorySystem';
import { freezeModRealmStatusOnBreakthrough, isModEnabled } from './systems/modSystem';
import {
  appendLog,
  autoOfferMainQuests,
  checkAndGrantAchievements,
  notifyQuestEvent,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import { attemptRealmBreakthrough, checkBreakthroughRequirements } from './systems/realmSystem';
import { computeDerivedStats, grantUnspentAttrPoints } from './systems/statsSystem';
import type { GameState } from './types';

/**
 * Explicit Historical Rule Version Identifier for Stage 18.3–18.6 progression timeline suites.
 * Does NOT alter production rules or hide Stage 18.7's current R22–R28 99-kill gates.
 */
export const HISTORICAL_STAGE18_3_RULE_VERSION = 'historical-stage18.3-pre-boss99' as const;

export const HISTORICAL_STAGE18_3_APPLICABLE_SCOPE =
  'Test-only replay for Stage 18.3 historical timeline assertions across target realms R23..R28 ONLY (strictly excluded for R29).' as const;

export type BreakthroughRuleMode = 'current' | typeof HISTORICAL_STAGE18_3_RULE_VERSION;

/**
 * Evaluates Stage 18.3 breakthrough eligibility without mutating production `REALMS` or injecting
 * `bossCategoryKills`. For R00..R22 and R29, delegates verbatim to production `checkBreakthroughRequirements`.
 */
export function checkBreakthroughRequirementsForHistoricalStage18_3(state: GameState) {
  const check = checkBreakthroughRequirements(state);
  const targetRealmIndex = state.realmIndex + 1;
  if (targetRealmIndex < 23 || targetRealmIndex > 28) {
    return check;
  }
  const nonBossChecks = check.checks.filter((c) => !c.bossCategory);
  const blockingReasons = nonBossChecks
    .filter((c) => !c.met)
    .map((c) => `${c.label}: ${c.detail}`);
  return {
    ...check,
    canBreakthrough: blockingReasons.length === 0,
    reasons: blockingReasons,
  };
}

/**
 * Executes a deterministic historical Stage 18.3 breakthrough for R22..R27 -> R23..R28 while keeping
 * genuine runtime `bossCategoryKills` intact (e.g. `xianzun: 10, xianwang: 10` expected by Stage 18.3-B3.5 R1.1).
 * NEVER applies to R28 -> R29 (where production `attemptRealmBreakthrough` runs unconditionally).
 */
export function attemptHistoricalStage18_3Breakthrough(
  state: GameState,
  rng: () => number = Math.random
): { ok: boolean; awakenedImmortal: boolean; newRealmName?: string; reason?: string } {
  const targetRealmIndex = state.realmIndex + 1;
  if (targetRealmIndex < 23 || targetRealmIndex > 28) {
    return attemptRealmBreakthrough(state, rng);
  }

  const histCheck = checkBreakthroughRequirementsForHistoricalStage18_3(state);
  if (!histCheck.canBreakthrough) {
    return {
      ok: false,
      awakenedImmortal: false,
      reason: histCheck.reasons[0] ?? '未满足 Stage 18.3 历史基线突破条件。',
    };
  }

  const nextRealm = REALMS[targetRealmIndex];
  const req = nextRealm.breakthroughReq;

  state.cultivationXp = Math.max(0, state.cultivationXp - req.cultivationXp);
  if (req.requiredItems) {
    for (const ir of req.requiredItems) {
      removeItemFromInventory(state, ir.itemId, ir.count);
    }
  }

  state.realmIndex += 1;
  syncDaoTreePointsForRealm(state);
  freezeModRealmStatusOnBreakthrough(state);
  grantUnspentAttrPoints(state, nextRealm.bonuses.attrPoints);
  state.statsTracker.totalBreakthroughs += 1;

  appendLog(
    state,
    'realm',
    `[historical-stage18.3] 境界突破成功！迈入【${nextRealm.fullName}】，获赐 ${nextRealm.bonuses.attrPoints} 点属性！`,
    'gold'
  );

  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;

  if (isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
  }
  syncUnlockedMaps(state);
  autoOfferMainQuests(state);
  notifyQuestEvent(state, { type: 'realm', realmIndex: state.realmIndex });
  syncQuestProgress(state);
  checkAndGrantAchievements(state);

  return { ok: true, awakenedImmortal: false, newRealmName: nextRealm.fullName };
}
