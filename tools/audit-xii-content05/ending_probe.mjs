// Read-only runtime probe of ending boundaries (seal_darkness direct path & achievement payout).
import { createInitialGameState } from '../../src/game/systems/saveSystem.ts';
import { toggleModPack } from '../../src/game/systems/characterAppearanceSystem.ts';
import { grantPlotFlag } from '../../src/game/systems/plotProgressSystem.ts';
import { syncUnlockedMaps } from '../../src/game/systems/questSystem.ts';
import { enterVolume12, resolveVolume12Ending, syncVolume12Progress, evaluateV12ShatterOriginReadiness } from '../../src/game/systems/volume12System.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { testPrepareV12AuthorityEvidenceUpTo } from '../../src/game/testHelpers/v12TestHelpers.ts';
import { VOLUME12_ACHIEVEMENTS } from '../../src/game/data/volume12WorldData.ts';

const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const mk = (level) => {
  const s = createInitialGameState('probe', { now: NOW });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29; s.stage = 'immortal'; s.spiritRoot.awakened = true; s.level = level;
  for (const sk of Object.values(s.skills)) sk.level = 300;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  syncUnlockedMaps(s);
  enterVolume12(s, NOW);
  testPrepareV12AuthorityEvidenceUpTo(s, level >= 356 ? 'P10' : 'P7');
  s.volume12.r29StageId = level >= 356 ? 'r29_jidao_deep' : 'r29_half_jidao_5';
  s.volume12.r29InternalTier = level >= 356 ? 10 : 5;
  s.volume12.jidaoSubStage = level >= 356 ? 'deep' : 'none';
  if (level >= 356) s.volume12.daoTraceInsight = 150;
  for (const id of ['xii_m22_myriad_ancestor_altar_periphery','xii_m23_ten_ancestor_oblivion_hall','xii_m24_primordial_ultimate_altar']) if (!s.unlockedMaps.includes(id)) s.unlockedMaps.push(id);
  s.currentMapId = 'xii_m24_primordial_ultimate_altar';
  s.volume12.v12CorruptionLastSettledAt = NOW;
  const d = computeDerivedStats(s); s.currentHp = d.maxHp; s.currentQi = d.maxQi;
  return s;
};

const out = {};
// Case A: low-growth (P7, not yet ready) direct seal_darkness
{
  const s = mk(344);
  const before = { copper: s.copper, achievements: s.achievements.length, read: evaluateV12ShatterOriginReadiness(s).ready, ending: s.volume12.endingReached };
  const res = resolveVolume12Ending(s, 'seal_darkness', NOW);
  out.caseA_seal_darkness_lowGrowth = { before, result: res, after: { copper: s.copper, ending: s.volume12.endingReached, endingHistory: s.volume12.endingHistory, endingLocked: s.volume12.endingLocked, achievements: s.achievements.length, copperCoffinUnlocked: s.volume12.copperCoffinLordPrereqUnlocked } };
}
// Case B: shatter_origin achievement payout probe via syncVolume12Progress
{
  const s = mk(360);
  const copperBefore = s.copper;
  s.volume12.endingReached = 'shatter_origin';
  syncVolume12Progress(s, NOW);
  const achId = 'ach_v12_true_ending_shatter_origin';
  out.caseB_shatter_achievement_payout = {
    achievementsHas: s.achievements.includes(achId),
    v12AchievementsHas: s.volume12.v12Achievements.includes(achId),
    copperBefore, copperAfter: s.copper, copperDelta: s.copper - copperBefore,
    unspentAttrPoints: s.unspentAttrPoints ?? s.attrPoints ?? null,
    achievementDef: VOLUME12_ACHIEVEMENTS.find((a) => a.id === achId) ?? null,
  };
}
// Case C: seal_darkness achievement/reward existence
out.caseC_sealDarknessRewards = { v12AchievementsForSeal: VOLUME12_ACHIEVEMENTS.filter((a) => /seal|暂封/.test(JSON.stringify(a))).map((a) => a.id) };
console.log(JSON.stringify(out, null, 1));
