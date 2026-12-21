/**
 * WP-05: Three-Slot Dao Build Manager (1 Primary 100% + 2 Secondary 35% + 1 Unique Fusion Slot).
 * Strictly blocks duplicate Daos, unlearned Daos, unresearched fusions, full-9 stacking, and mid-combat switching.
 */

import {
  V13_PERMISSION_LEVELS,
  type V13ActiveDaoBuild,
  type V13DaoLevel,
  type V13FusionResearchTier,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import { mintV13DomainAuthSeal } from '../authorityToken';
import { getV13DaoEffectParameters, V13_DAO_MAP, type V13DaoPassiveParamDescriptor } from '../dao/daoRegistry';
import {
  getV13FusionEffectParameters,
  V13_ADVANCED_FUSION_MAP,
  V13_BASIC_FUSION_MAP,
} from '../fusion/fusionRegistry';
import { V13_OFFICIAL_BUILD_PRESET_MAP } from './buildPresets';

export interface V13BuildValidationResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
}

export interface V13BuildOpResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

export function validateV13DaoBuild(
  state: Volume13State,
  build: V13ActiveDaoBuild,
  opts?: { inCombat?: boolean }
): V13BuildValidationResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked' };
  }
  if (opts?.inCombat || state.combatTransient.activeBossId !== null) {
    return {
      ok: false,
      errorCode: 'ERR_V13_BUILD_SWITCH_LOCKED_IN_COMBAT',
      errorDetail: 'Dao build cannot be modified while in active combat',
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_BUILD_PERMISSION_NOT_MET',
      errorDetail: `Dao construct requires permission >= Q6, current=${state.authorityTier}`,
    };
  }
  if (build.secondaryDaoIds.length > 2) {
    return {
      ok: false,
      errorCode: 'ERR_V13_BUILD_MAX_TWO_SECONDARY',
      errorDetail: `At most 2 secondary Daos allowed; got ${build.secondaryDaoIds.length}`,
    };
  }

  const equippedDaos: string[] = [];
  if (build.primaryDaoId) equippedDaos.push(build.primaryDaoId);
  equippedDaos.push(...build.secondaryDaoIds);

  if (new Set(equippedDaos).size !== equippedDaos.length) {
    return {
      ok: false,
      errorCode: 'ERR_V13_BUILD_DUPLICATE_DAO_FORBIDDEN',
      errorDetail: 'Cannot equip the same Dao in multiple slots',
    };
  }

  for (const daoId of equippedDaos) {
    if (!V13_DAO_MAP[daoId]) {
      return { ok: false, errorCode: 'ERR_V13_UNKNOWN_DAO', errorDetail: `Unknown Dao ${daoId}` };
    }
    const lv = state.daosAndFusions.daoLevels[daoId] ?? 0;
    if (lv < 1) {
      return {
        ok: false,
        errorCode: 'ERR_V13_BUILD_DAO_NOT_UNLOCKED',
        errorDetail: `Dao ${daoId} is at D0 and cannot be equipped (presets never auto-unlock Daos)`,
      };
    }
  }

  if (build.fusionId) {
    const basicDef = V13_BASIC_FUSION_MAP[build.fusionId];
    const advDef = V13_ADVANCED_FUSION_MAP[build.fusionId];
    if (!basicDef && !advDef) {
      return { ok: false, errorCode: 'ERR_V13_UNKNOWN_FUSION', errorDetail: `Unknown fusion ${build.fusionId}` };
    }
    if (basicDef && !state.daosAndFusions.unlockedBasicFusions.includes(build.fusionId)) {
      return { ok: false, errorCode: 'ERR_V13_BUILD_FUSION_NOT_UNLOCKED', errorDetail: `Basic fusion ${build.fusionId} is not researched` };
    }
    if (advDef && !state.daosAndFusions.unlockedAdvancedFusions.includes(build.fusionId)) {
      return { ok: false, errorCode: 'ERR_V13_BUILD_FUSION_NOT_UNLOCKED', errorDetail: `Advanced fusion ${build.fusionId} is not researched` };
    }
    const reqA = basicDef?.daoA ?? advDef!.daoA;
    const reqB = basicDef?.daoB ?? advDef!.daoB;
    if (!equippedDaos.includes(reqA) || !equippedDaos.includes(reqB)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_BUILD_FUSION_DAO_NOT_EQUIPPED',
        errorDetail: `Fusion ${build.fusionId} requires both ${reqA} and ${reqB} to be equipped in active slots`,
      };
    }
  }

  return { ok: true, errorCode: null, errorDetail: null };
}

export function setV13ActiveDaoBuild(
  state: Volume13State,
  req: {
    build: V13ActiveDaoBuild;
    inCombat?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13BuildOpResult {
  const check = validateV13DaoBuild(state, req.build, { inCombat: req.inCombat });
  if (!check.ok) {
    return { ok: false, errorCode: check.errorCode, errorDetail: check.errorDetail, state };
  }
  const authSeal = mintV13DomainAuthSeal('buildService', 'V13_SET_DAO_BUILD', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_SET_DAO_BUILD',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_BUILD_UPDATE'],
      applyStateMutation: (draft) => {
        draft.daosAndFusions.activeBuild = {
          primaryDaoId: req.build.primaryDaoId,
          secondaryDaoIds: [...req.build.secondaryDaoIds],
          fusionId: req.build.fusionId,
        };
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function applyV13OfficialBuildPreset(
  state: Volume13State,
  req: {
    presetId: string;
    equipFusionIfUnlocked?: boolean;
    inCombat?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13BuildOpResult {
  const preset = V13_OFFICIAL_BUILD_PRESET_MAP[req.presetId];
  if (!preset) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_BUILD_PRESET', errorDetail: `Unknown preset ${req.presetId}`, state };
  }
  const fusionId =
    req.equipFusionIfUnlocked &&
    state.daosAndFusions.unlockedBasicFusions.includes(preset.recommendedFusionId)
      ? preset.recommendedFusionId
      : null;
  return setV13ActiveDaoBuild(state, {
    build: {
      primaryDaoId: preset.primaryDaoId,
      secondaryDaoIds: [...preset.secondaryDaoIds],
      fusionId,
    },
    inCombat: req.inCombat,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
}

/**
 * Pure numeric preview strictly limited to active 1 primary (100%) + <=2 secondary (35%) + <=1 fusion.
 * NEVER unconditionally stacks all 9 Daos.
 */
export function previewV13DaoBuildEffects(state: Volume13State): {
  activeSlotsCount: number;
  fullNineStackingProhibited: true;
  primaryEffect: V13DaoPassiveParamDescriptor | null;
  secondaryEffects: V13DaoPassiveParamDescriptor[];
  fusionEffect: ReturnType<typeof getV13FusionEffectParameters> | null;
  totalPrimaryStatBonusPct: number;
} {
  const build = state.daosAndFusions.activeBuild ?? { primaryDaoId: null, secondaryDaoIds: [], fusionId: null };
  const primaryEffect = build.primaryDaoId
    ? getV13DaoEffectParameters(
        build.primaryDaoId,
        (state.daosAndFusions.daoLevels[build.primaryDaoId] ?? 0) as V13DaoLevel,
        'primary'
      )
    : null;
  const secondaryEffects = build.secondaryDaoIds.slice(0, 2).map((id) =>
    getV13DaoEffectParameters(id, (state.daosAndFusions.daoLevels[id] ?? 0) as V13DaoLevel, 'secondary')
  );
  let fusionEffect: ReturnType<typeof getV13FusionEffectParameters> | null = null;
  if (build.fusionId) {
    const isAdv = Boolean(V13_ADVANCED_FUSION_MAP[build.fusionId]);
    const tier = (state.daosAndFusions.basicFusionLevels?.[build.fusionId] ?? 1) as V13FusionResearchTier;
    fusionEffect = getV13FusionEffectParameters(build.fusionId, tier, isAdv);
  }
  const totalPrimaryStatBonusPct = Number(
    (
      (primaryEffect?.primaryStatBonusPct ?? 0) +
      secondaryEffects.reduce((s, e) => s + e.primaryStatBonusPct, 0) +
      (fusionEffect?.synergyBonusPct ?? 0)
    ).toFixed(2)
  );
  return {
    activeSlotsCount: (primaryEffect ? 1 : 0) + secondaryEffects.length,
    fullNineStackingProhibited: true,
    primaryEffect,
    secondaryEffects,
    fusionEffect,
    totalPrimaryStatBonusPct,
  };
}
