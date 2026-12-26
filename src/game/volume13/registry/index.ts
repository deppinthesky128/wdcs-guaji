import { V13_FROZEN_REGISTRY_DATA } from './frozenRegistryData';
import { V13_DOMAIN_MAX_LEVEL, type V13ContentAvailabilityStatus } from '../types';

export type V13RegistryDataShape = typeof V13_FROZEN_REGISTRY_DATA;

export interface V13RegistryConsistencyReport {
  ok: boolean;
  errors: string[];
  counts: {
    officialMaps: number;
    hiddenMaps: number;
    daos: number;
    basicFusions: number;
    advancedFusions: number;
    authorities: number;
    proofs: number;
    domains: number;
    trueSelfTrials: number;
    legacySteles: number;
    causalNodes: number;
    bosses: number;
    equipments: number;
    v13Rings: number;
    techniques: number;
    skills: number;
    worlds: number;
    endings: number;
    legacyWhitelist: number;
  };
}

const officialMapSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.officialMaps.map((m) => m.id));
const hiddenMapSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.hiddenMaps.map((m) => m.id));
const daoSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.daos.map((d) => d.id));
const basicFusionSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.basicFusions.map((f) => f.id));
const advFusionSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.advancedFusions.map((f) => f.id));
const authoritySet = new Set<string>(V13_FROZEN_REGISTRY_DATA.authorities.map((a) => a.id));
const proofSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.proofs.map((p) => p.id));
const domainSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.domains.map((d) => d.id));
const trialSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.trueSelfTrials.map((t) => t.id));
const steleSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.legacySteles.map((s) => s.id));
const causalNodeSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.causalTreeBranches.flatMap((b) => [...b.nodeIds]));
const bossSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.bosses.map((b) => b.id));
const equipSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.equipments.map((e) => e.id));
const worldSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.worlds.map((w) => w.id));
const endingSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.endings.map((e) => e.id));
const legacyWhitelistSet = new Set<string>(V13_FROZEN_REGISTRY_DATA.legacyWhitelistIds);

export const V13Registry = {
  provenance: V13_FROZEN_REGISTRY_DATA.provenance,
  officialMaps: V13_FROZEN_REGISTRY_DATA.officialMaps,
  hiddenMaps: V13_FROZEN_REGISTRY_DATA.hiddenMaps,
  daos: V13_FROZEN_REGISTRY_DATA.daos,
  basicFusions: V13_FROZEN_REGISTRY_DATA.basicFusions,
  advancedFusions: V13_FROZEN_REGISTRY_DATA.advancedFusions,
  authorities: V13_FROZEN_REGISTRY_DATA.authorities,
  proofs: V13_FROZEN_REGISTRY_DATA.proofs,
  domains: V13_FROZEN_REGISTRY_DATA.domains,
  trueSelfTrials: V13_FROZEN_REGISTRY_DATA.trueSelfTrials,
  legacySteles: V13_FROZEN_REGISTRY_DATA.legacySteles,
  causalTreeBranches: V13_FROZEN_REGISTRY_DATA.causalTreeBranches,
  bosses: V13_FROZEN_REGISTRY_DATA.bosses,
  equipments: V13_FROZEN_REGISTRY_DATA.equipments,
  v13RingCatalogIds: V13_FROZEN_REGISTRY_DATA.v13RingCatalogIds,
  techniques: V13_FROZEN_REGISTRY_DATA.techniques,
  skills: V13_FROZEN_REGISTRY_DATA.skills,
  worlds: V13_FROZEN_REGISTRY_DATA.worlds,
  endings: V13_FROZEN_REGISTRY_DATA.endings,
  legacyWhitelistIds: V13_FROZEN_REGISTRY_DATA.legacyWhitelistIds,

  hasOfficialMap: (id: string) => officialMapSet.has(id),
  hasHiddenMap: (id: string) => hiddenMapSet.has(id),
  hasDao: (id: string) => daoSet.has(id),
  hasBasicFusion: (id: string) => basicFusionSet.has(id),
  hasAdvancedFusion: (id: string) => advFusionSet.has(id),
  hasAuthority: (id: string) => authoritySet.has(id),
  hasProof: (id: string) => proofSet.has(id),
  hasDomain: (id: string) => domainSet.has(id),
  hasTrial: (id: string) => trialSet.has(id),
  hasStele: (id: string) => steleSet.has(id),
  hasCausalNode: (id: string) => causalNodeSet.has(id),
  hasBoss: (id: string) => bossSet.has(id),
  hasEquipment: (id: string) => equipSet.has(id),
  hasWorld: (id: string) => worldSet.has(id),
  hasEnding: (id: string) => endingSet.has(id),
  hasLegacyWhitelistItem: (id: string) => legacyWhitelistSet.has(id),

  /** WP-01/WP-06: Distinguish unknown ID, frozen unopened placeholder ID, and open playable ID */
  classifyContentId: (
    kind: 'map' | 'boss' | 'equipment' | 'stele' | 'trial',
    id: string
  ): V13ContentAvailabilityStatus => {
    if (kind === 'map') {
      const om = V13_FROZEN_REGISTRY_DATA.officialMaps.find((m) => m.id === id);
      if (om) return Boolean(om.enterableInImpl0) ? 'OPEN_PLAYABLE' : 'FROZEN_UNOPENED_PLACEHOLDER';
      const hm = V13_FROZEN_REGISTRY_DATA.hiddenMaps.find((m) => m.id === id);
      if (hm) return Boolean(hm.enterableInImpl0) ? 'OPEN_PLAYABLE' : 'FROZEN_UNOPENED_PLACEHOLDER';
      return 'UNKNOWN_ID';
    }
    if (kind === 'boss') {
      const b = V13_FROZEN_REGISTRY_DATA.bosses.find((x) => x.id === id);
      if (!b) return 'UNKNOWN_ID';
      return Boolean(b.challengeableInImpl0) ? 'OPEN_PLAYABLE' : 'FROZEN_UNOPENED_PLACEHOLDER';
    }
    if (kind === 'equipment') {
      const eq = V13_FROZEN_REGISTRY_DATA.equipments.find((x) => x.id === id);
      if (!eq) return 'UNKNOWN_ID';
      return Boolean(eq.claimableInImpl0) ? 'OPEN_PLAYABLE' : 'FROZEN_UNOPENED_PLACEHOLDER';
    }
    if (kind === 'stele') {
      const st = V13_FROZEN_REGISTRY_DATA.legacySteles.find((x) => x.id === id);
      if (!st) return 'UNKNOWN_ID';
      return Boolean(st.claimableInImpl0) ? 'OPEN_PLAYABLE' : 'FROZEN_UNOPENED_PLACEHOLDER';
    }
    const tr = V13_FROZEN_REGISTRY_DATA.trueSelfTrials.find((x) => x.id === id);
    if (!tr) return 'UNKNOWN_ID';
    return Boolean(tr.claimableInImpl0) ? 'OPEN_PLAYABLE' : 'FROZEN_UNOPENED_PLACEHOLDER';
  },

  isMapEnterable: (mapId: string): boolean => V13Registry.classifyContentId('map', mapId) === 'OPEN_PLAYABLE',
  isBossChallengeable: (bossId: string): boolean => V13Registry.classifyContentId('boss', bossId) === 'OPEN_PLAYABLE',
  isPlaceholderRewardClaimable: (id: string): boolean => {
    if (equipSet.has(id)) return V13Registry.classifyContentId('equipment', id) === 'OPEN_PLAYABLE';
    if (steleSet.has(id)) return V13Registry.classifyContentId('stele', id) === 'OPEN_PLAYABLE';
    if (trialSet.has(id)) return V13Registry.classifyContentId('trial', id) === 'OPEN_PLAYABLE';
    return false;
  },
  isBudgetPlaceholderClaimId: (category: string, claimId: string): boolean => {
    if (category === 'bossFirstClear') {
      // D36 / CONTENT-01..03 / D215: Chapter 1..3 formal bosses and Nine-Dao Trials (DT01..DT09) are officially open in production
      if (
        claimId === 'RB01' || claimId === 'RB02' || claimId === 'RB03' || claimId === 'CB01' ||
        claimId === 'RB04' || claimId === 'RB05' || claimId === 'RB06' || claimId === 'CB02' ||
        claimId === 'RB07' || claimId === 'RB08' || claimId === 'RB09' || claimId === 'CB03' ||
        claimId === 'DT01' || claimId === 'DT02' || claimId === 'DT03' || claimId === 'DT04' ||
        claimId === 'DT05' || claimId === 'DT06' || claimId === 'DT07' || claimId === 'DT08' ||
        claimId === 'DT09'
      ) {
        return false;
      }
      return V13Registry.classifyContentId('boss', claimId) === 'FROZEN_UNOPENED_PLACEHOLDER';
    }
    if (category === 'steleReward') return V13Registry.classifyContentId('stele', claimId) === 'FROZEN_UNOPENED_PLACEHOLDER';
    if (category === 'uniqueExplore') {
      if (
        claimId === 'XIII-01' || claimId === 'XIII-02' || claimId === 'XIII-03' || claimId === 'XIII-04' ||
        claimId === 'XIII-05' || claimId === 'XIII-06' || claimId === 'XIII-07' || claimId === 'XIII-08' ||
        claimId === 'XIII-09' || claimId === 'XIII-10' || claimId === 'XIII-11' || claimId === 'XIII-12'
      ) {
        return false;
      }
      return V13Registry.classifyContentId('map', claimId) === 'FROZEN_UNOPENED_PLACEHOLDER';
    }
    if (equipSet.has(claimId)) return V13Registry.classifyContentId('equipment', claimId) === 'FROZEN_UNOPENED_PLACEHOLDER';
    if (trialSet.has(claimId)) return V13Registry.classifyContentId('trial', claimId) === 'FROZEN_UNOPENED_PLACEHOLDER';
    return false;
  },
};

/**
 * WP-06 (P2-01): Deep entry-level, uniqueness, and cross-reference validation of the production registry.
 * Accepts an optional data snapshot for deterministic negative-control verification (NC-I0R1-27/28).
 */
export function validateV13RegistryConsistency(
  data: V13RegistryDataShape = V13_FROZEN_REGISTRY_DATA
): V13RegistryConsistencyReport {
  const errors: string[] = [];

  const checkUnique = (label: string, ids: readonly string[], expected: number) => {
    const set = new Set<string>(ids);
    if (ids.length !== expected) errors.push(`${label} count=${ids.length} !== ${expected}`);
    if (set.size !== ids.length) errors.push(`${label} contains duplicate IDs (unique=${set.size}, len=${ids.length})`);
    return set;
  };

  const omSet = checkUnique('officialMaps', data.officialMaps.map((m) => m.id), 32);
  for (let i = 1; i <= 32; i++) {
    const id = `XIII-${String(i).padStart(2, '0')}`;
    if (!omSet.has(id)) errors.push(`officialMaps missing ${id}`);
  }
  const hmSet = checkUnique('hiddenMaps', data.hiddenMaps.map((m) => m.id), 8);
  for (let i = 1; i <= 8; i++) {
    const id = `XIII-H${String(i).padStart(2, '0')}`;
    if (!hmSet.has(id)) errors.push(`hiddenMaps missing ${id}`);
  }
  if (data.hiddenMaps.some((m) => m.requiredForNormalMainline !== false)) {
    errors.push('hiddenMaps contains requiredForNormalMainline !== false');
  }

  const dSet = checkUnique('daos', data.daos.map((x) => x.id), 9);
  const bfSet = checkUnique('basicFusions', data.basicFusions.map((x) => x.id), 36);
  const pairSet = new Set<string>();
  for (const bf of data.basicFusions) {
    if (!dSet.has(bf.daoA) || !dSet.has(bf.daoB)) {
      errors.push(`basicFusion ${bf.id} references unknown dao (${bf.daoA}, ${bf.daoB})`);
    } else if (bf.daoA === bf.daoB) {
      errors.push(`basicFusion ${bf.id} is a self-pair (${bf.daoA})`);
    } else {
      const pairKey = [bf.daoA, bf.daoB].sort().join('|');
      if (pairSet.has(pairKey)) errors.push(`basicFusion duplicate pair ${pairKey}`);
      pairSet.add(pairKey);
    }
  }
  if (pairSet.size !== 36) errors.push(`basicFusions unique unordered pairs=${pairSet.size} !== 36`);

  checkUnique('advancedFusions', data.advancedFusions.map((x) => x.id), 12);
  for (const af of data.advancedFusions) {
    if (!bfSet.has(af.derivedFromBasicFusionId)) errors.push(`advancedFusion ${af.id} references unknown basicFusion ${af.derivedFromBasicFusionId}`);
    if (!omSet.has(af.unlockMap)) errors.push(`advancedFusion ${af.id} references unknown officialMap ${af.unlockMap}`);
  }

  checkUnique('authorities', data.authorities.map((x) => x.id), 7);
  if (data.authorities.some((a) => a.earlyA1ToA4TranscendMarkCost !== 0)) errors.push('authorities earlyA1ToA4TranscendMarkCost !== 0');
  const totalUnifyMarks = data.authorities.reduce((acc, a) => acc + a.unificationCertTranscendMarkCost, 0);
  if (totalUnifyMarks !== 14) errors.push(`authorities totalUnifyMarks=${totalUnifyMarks} !== 14`);

  checkUnique('proofs', data.proofs.map((x) => x.id), 7);
  for (const p of data.proofs) {
    if (!omSet.has(p.obtainMap)) errors.push(`proof ${p.id} invalid obtainMap ${p.obtainMap}`);
    if (!omSet.has(p.unifyMap)) errors.push(`proof ${p.id} invalid unifyMap ${p.unifyMap}`);
  }

  checkUnique('domains', data.domains.map((x) => x.id), 3);
  if (data.domains.some((dom) => dom.maxLevel !== V13_DOMAIN_MAX_LEVEL)) errors.push('domain maxLevel !== 5');

  checkUnique('trueSelfTrials', data.trueSelfTrials.map((x) => x.id), 6);
  checkUnique('legacySteles', data.legacySteles.map((x) => x.id), 13);
  const totalResonances = data.legacySteles.reduce((acc, s) => acc + s.resonanceCount, 0);
  if (totalResonances !== 52) errors.push(`legacySteles totalResonances=${totalResonances} !== 52`);

  const allCausal = data.causalTreeBranches.flatMap((b) => [...b.nodeIds]);
  const cNodeSet = checkUnique('causalNodes', allCausal, 84);
  if (data.causalTreeBranches.length !== 7) errors.push('causalTreeBranches !== 7');

  checkUnique('bosses', data.bosses.map((x) => x.id), 61);
  const bossCats: Record<string, number> = {};
  for (const b of data.bosses) bossCats[b.category] = (bossCats[b.category] ?? 0) + 1;
  const expectedBossCats: Record<string, number> = {
    regional_boss: 24, chapter_boss: 7, dao_trial_boss: 9, hidden_challenge_boss: 8,
    true_self_trial_boss: 6, final_trial_boss: 1, reconstructed_world_boss: 6,
  };
  for (const [cat, exp] of Object.entries(expectedBossCats)) {
    if (bossCats[cat] !== exp) errors.push(`boss category ${cat}=${bossCats[cat] ?? 0} !== ${exp}`);
  }

  checkUnique('equipments', data.equipments.map((x) => x.id), 72);
  const ringIds = data.equipments.filter((e) => e.isV13Ring).map((e) => e.id);
  const ringSet = checkUnique('v13Rings', ringIds, 8);
  const catRingSet = checkUnique('v13RingCatalogIds', data.v13RingCatalogIds, 8);
  for (const rid of catRingSet) {
    if (!ringSet.has(rid)) errors.push(`v13RingCatalogIds entry ${rid} not flagged isV13Ring`);
  }

  const wSet = checkUnique('worlds', data.worlds.map((x) => x.id), 6);
  checkUnique('techniques', data.techniques.map((x) => x.id), 36);
  let worldExclCount = 0;
  for (const t of data.techniques) {
    if (!dSet.has(t.daoId)) errors.push(`technique ${t.id} references unknown dao ${t.daoId}`);
    if (t.worldExclusiveSource !== null) {
      worldExclCount += 1;
      if (!wSet.has(t.worldExclusiveSource)) errors.push(`technique ${t.id} references unknown world ${t.worldExclusiveSource}`);
    }
  }
  if (worldExclCount !== 6) errors.push(`techniques worldExclusiveCount=${worldExclCount} !== 6`);

  checkUnique('skills', data.skills.map((x) => x.id), 27);
  for (const sk of data.skills) {
    if (!dSet.has(sk.daoId)) errors.push(`skill ${sk.id} references unknown dao ${sk.daoId}`);
  }

  checkUnique('endings', data.endings.map((x) => x.id), 3);
  checkUnique('legacyWhitelistIds', data.legacyWhitelistIds, 10);

  return {
    ok: errors.length === 0,
    errors,
    counts: {
      officialMaps: data.officialMaps.length,
      hiddenMaps: data.hiddenMaps.length,
      daos: data.daos.length,
      basicFusions: data.basicFusions.length,
      advancedFusions: data.advancedFusions.length,
      authorities: data.authorities.length,
      proofs: data.proofs.length,
      domains: data.domains.length,
      trueSelfTrials: data.trueSelfTrials.length,
      legacySteles: data.legacySteles.length,
      causalNodes: cNodeSet.size,
      bosses: data.bosses.length,
      equipments: data.equipments.length,
      v13Rings: ringSet.size,
      techniques: data.techniques.length,
      skills: data.skills.length,
      worlds: data.worlds.length,
      endings: data.endings.length,
      legacyWhitelist: data.legacyWhitelistIds.length,
    },
  };
}

export function isBudgetPlaceholderClaimId(category: string, claimId: string): boolean {
  return V13Registry.isBudgetPlaceholderClaimId(category, claimId);
}

export function classifyContentId(
  kind: 'map' | 'boss' | 'equipment' | 'stele' | 'trial',
  id: string
) {
  return V13Registry.classifyContentId(kind, id);
}
