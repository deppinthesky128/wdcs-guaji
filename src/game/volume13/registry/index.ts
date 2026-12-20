import { V13_FROZEN_REGISTRY_DATA } from './frozenRegistryData';
import { V13_DOMAIN_MAX_LEVEL } from '../types';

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
  hasWorld: (id: string) => worldSet.has(id),
  hasEnding: (id: string) => endingSet.has(id),
  hasLegacyWhitelistItem: (id: string) => legacyWhitelistSet.has(id),

  /**
   * WP-02 / NC-I0-18 guard: Budget placeholder content is strictly non-enterable,
   * non-challengeable, and non-claimable as live gameplay rewards during IMPL-0.
   */
  isMapEnterable: (mapId: string): boolean => {
    const om = V13_FROZEN_REGISTRY_DATA.officialMaps.find((m) => m.id === mapId);
    if (om) return om.enterableInImpl0 === true;
    const hm = V13_FROZEN_REGISTRY_DATA.hiddenMaps.find((m) => m.id === mapId);
    if (hm) return hm.enterableInImpl0 === true;
    return false;
  },
  isBossChallengeable: (bossId: string): boolean => {
    const b = V13_FROZEN_REGISTRY_DATA.bosses.find((x) => x.id === bossId);
    return b ? b.challengeableInImpl0 === true : false;
  },
  isPlaceholderRewardClaimable: (id: string): boolean => {
    const eq = V13_FROZEN_REGISTRY_DATA.equipments.find((x) => x.id === id);
    if (eq) return eq.claimableInImpl0 === true;
    const st = V13_FROZEN_REGISTRY_DATA.legacySteles.find((x) => x.id === id);
    if (st) return st.claimableInImpl0 === true;
    const tr = V13_FROZEN_REGISTRY_DATA.trueSelfTrials.find((x) => x.id === id);
    if (tr) return tr.claimableInImpl0 === true;
    return false;
  },
};

export function validateV13RegistryConsistency(): V13RegistryConsistencyReport {
  const errors: string[] = [];
  const d = V13_FROZEN_REGISTRY_DATA;

  if (d.officialMaps.length !== 32 || officialMapSet.size !== 32) errors.push('officialMaps !== 32');
  if (d.hiddenMaps.length !== 8 || hiddenMapSet.size !== 8) errors.push('hiddenMaps !== 8');
  if (d.daos.length !== 9 || daoSet.size !== 9) errors.push('daos !== 9');
  if (d.basicFusions.length !== 36 || basicFusionSet.size !== 36) errors.push('basicFusions !== 36');
  if (d.advancedFusions.length !== 12 || advFusionSet.size !== 12) errors.push('advancedFusions !== 12');
  if (d.authorities.length !== 7 || authoritySet.size !== 7) errors.push('authorities !== 7');
  if (d.proofs.length !== 7 || proofSet.size !== 7) errors.push('proofs !== 7');
  if (d.domains.length !== 3 || domainSet.size !== 3) errors.push('domains !== 3');
  if (d.domains.some((dom) => dom.maxLevel !== V13_DOMAIN_MAX_LEVEL)) errors.push('domain maxLevel !== 5');
  if (d.trueSelfTrials.length !== 6 || trialSet.size !== 6) errors.push('trueSelfTrials !== 6');
  if (d.legacySteles.length !== 13 || steleSet.size !== 13) errors.push('legacySteles !== 13');
  if (causalNodeSet.size !== 84) errors.push('causalNodes !== 84');
  if (d.bosses.length !== 61 || bossSet.size !== 61) errors.push('bosses !== 61');
  if (d.equipments.length !== 72) errors.push('equipments !== 72');
  if (d.v13RingCatalogIds.length !== 8) errors.push('v13Rings !== 8');
  if (d.techniques.length !== 36) errors.push('techniques !== 36');
  if (d.skills.length !== 27) errors.push('skills !== 27');
  if (d.worlds.length !== 6 || worldSet.size !== 6) errors.push('worlds !== 6');
  if (d.endings.length !== 3 || endingSet.size !== 3) errors.push('endings !== 3');
  if (d.legacyWhitelistIds.length !== 10 || legacyWhitelistSet.size !== 10) errors.push('legacyWhitelist !== 10');

  return {
    ok: errors.length === 0,
    errors,
    counts: {
      officialMaps: d.officialMaps.length,
      hiddenMaps: d.hiddenMaps.length,
      daos: d.daos.length,
      basicFusions: d.basicFusions.length,
      advancedFusions: d.advancedFusions.length,
      authorities: d.authorities.length,
      proofs: d.proofs.length,
      domains: d.domains.length,
      trueSelfTrials: d.trueSelfTrials.length,
      legacySteles: d.legacySteles.length,
      causalNodes: causalNodeSet.size,
      bosses: d.bosses.length,
      equipments: d.equipments.length,
      v13Rings: d.v13RingCatalogIds.length,
      techniques: d.techniques.length,
      skills: d.skills.length,
      worlds: d.worlds.length,
      endings: d.endings.length,
      legacyWhitelist: d.legacyWhitelistIds.length,
    },
  };
}
