import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_MAPS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_R29_INTERNAL_TIERS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
  resolveStructuredV12R29Stage,
} from './data/volume12WorldData';
import {
  decideAutoSaveLifecycle,
  decideUnloadLifecycleSave,
  decideVisibilityHiddenEntry,
  resolveHiddenAnchorTimestamp,
} from './systems/appLifecycle';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { applyDarkErosion, purifyDarkErosion } from './systems/darkErosionSystem';
import { advanceGame, startCraftingActivity, startCultivatingActivity, startGatheringActivity, stopActivity, tickGame } from './systems/engine';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress, MAX_OFFLINE_SECONDS } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  createInitialGameState,
  createNewSaveInSlot,
  createSlotRawSaveBackup,
  exportEncryptedSave,
  exportSaveJson,
  guardedSaveGameToSlot,
  importEncryptedSave,
  importEncryptedSaveIntoSlot,
  inspectSaveSlot,
  loadSaveSlot,
  parseSaveJson,
  performProtectedSlotResetTransaction,
  readSlotTerminalLock,
  recoverSaveSlotBackupIntoEmptySlot,
  recoverSaveSlotFromBackup,
  SAVE_STORAGE_KEY,
  serializeGameStateToJson,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { settleV11CorruptionExposure, purifyV11Corruption } from './systems/v11CorruptionSystem';
import { resolveV12CanonicalStageDef } from './systems/v12ScalingSystem';
import * as volume12SystemMod from './systems/volume12System';
import {
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  attemptV12R29InternalBreakthrough,
  checkGlobalSaveWriteAccess,
  checkStep2BCrossFieldConsistency,
  checkV12CopperCoffinLordUnlock,
  cloneVolume12State,
  createDefaultAltarFinalBattleState,
  createDefaultVolume12State,
  ensureV12BadEndingAuthorityNormalized,
  enterVolume12,
  extractV12AuthorityEvidenceFromState,
  getCanonicalV12R29StageInfo,
  getDeterministicStateNow,
  getV12ActiveCorruptionResistance,
  getV12CorruptionResistance,
  getV12PassiveRealmResistance,
  purifyV12CorruptionSafely,
  reconcileV12AuthorityProgress,
  resolveV12AuthoritativeEndingState,
  resolveV12R29StageFromStructuredInput,
  resolveVerifiedV12AuthorityEvidence,
  resolveVolume12Ending,
  settleV12CorruptionExposure,
  triggerAltarFinalBattle,
  V12_CORRUPTION_BAD_ENDING_THRESHOLD,
  V12_CORRUPTION_OFFLINE_CAP,
  V12_CORRUPTION_RESIST_CAP,
  validateV12BadEndingEvidence,
} from './systems/volume12System';
import { executeV12CalmBreath } from './systems/volume12Content03System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testSetV12ResearchTrackProgress,
} from './testHelpers/v12TestHelpers';
import {
  GameState,
  Volume12AuthorityLevel,
  Volume12BadEndingEvidence,
  Volume12R29StageId,
} from './types';

function installMockStorage(options?: {
  onSetItem?: (key: string, value: string, store: Map<string, string>) => void;
}): Map<string, string> {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      options?.onSetItem?.(key, String(value), store);
      store.set(key, String(value));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mockStorage as unknown as Storage;
  return store;
}

const BASE_NOW = 1_750_000_000_000;
const ENTERED_AT = 1_749_999_000_000;
const TRIGGER_AT = 1_749_999_990_000;
const LEGACY_REASON_FO =
  '由旧版 fall_ominous 坏结局存档迁移为不可逆侵蚀坏结局：原初祭坛同化终局。';
const ONLINE_STD_REASON =
  '在第十二卷【XII-24 原初终极祭坛】在线侵蚀达到 100，触发不可逆侵蚀坏结局。';
const LEGACY_100_REASON =
  '历史存档第十二卷侵蚀值已达到 100（缺少坏结局标记），已自动归一化锁定为不可逆侵蚀坏结局。';

function makeOnline100Evidence(
  triggeredAt = TRIGGER_AT,
  mapId = 'xii_m24_primordial_ultimate_altar'
): Volume12BadEndingEvidence {
  return {
    kind: 'online_corruption_100',
    corruptionAtTrigger: 100,
    triggerMapId: mapId,
    triggeredAt,
    reason: ONLINE_STD_REASON,
  };
}

function makeLegacy100NormalizedEvidence(
  triggeredAt = TRIGGER_AT
): Volume12BadEndingEvidence {
  return {
    kind: 'legacy_corruption_100_normalized',
    corruptionAtTrigger: 100,
    triggerMapId: 'xii_m24_primordial_ultimate_altar',
    triggeredAt,
    reason: LEGACY_100_REASON,
  };
}

function makeLegacyFallOminousEvidence(
  triggeredAt = TRIGGER_AT,
  opts?: { historicalCorruptionAtMigration?: number; sourceType?: 'dual_fall_ominous_markers' | '3a3_2_r1_legacy_triad' }
): Volume12BadEndingEvidence {
  const sourceType = opts?.sourceType ?? 'dual_fall_ominous_markers';
  const markers =
    sourceType === '3a3_2_r1_legacy_triad'
      ? (['v12Corruption>=95', 'endingLocked', 'flag_v12_ending_corruption'] as const)
      : (['flag_v12_ending_fall_ominous', 'ending_reached_fall_ominous'] as const);
  return {
    kind: 'legacy_fall_ominous_migrated',
    corruptionAtTrigger: opts?.historicalCorruptionAtMigration ?? 97,
    triggerMapId: 'xii_m24_primordial_ultimate_altar',
    triggeredAt,
    reason: LEGACY_REASON_FO,
    legacyMigrationProvenance: {
      sourceType,
      ...(sourceType === '3a3_2_r1_legacy_triad' || opts?.historicalCorruptionAtMigration !== undefined
        ? { historicalCorruptionAtMigration: opts?.historicalCorruptionAtMigration ?? 97 }
        : {}),
      preservedOriginMarkers: [...markers],
      migratedAt: triggeredAt + 100,
    },
  };
}

function resolveRawEnding(params: {
  rawV12: Record<string, unknown>;
  plotFlags: string[];
  saveId?: string;
  now?: number;
  p1WorldComplete?: boolean;
}) {
  const state = createInitialGameState('测试角色', { now: ENTERED_AT });
  const saveId = params.saveId ?? state.saveId;
  state.saveId = saveId;
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  grantPlotFlag(state, 'flag_v11_volume_completed');

  let verifiedEvidence = resolveVerifiedV12AuthorityEvidence(
    extractV12AuthorityEvidenceFromState(state)
  );
  let stageId: Volume12R29StageId = 'r29_xiandi_internal';
  let authorityLevel: Volume12AuthorityLevel = 'P0';
  let primordialResearch = createDefaultVolume12State().primordialResearch;
  let altarFinalBattle = createDefaultAltarFinalBattleState();
  let defeatedBosses: string[] = [];

  if (params.p1WorldComplete) {
    enterVolume12(state, ENTERED_AT);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    testSetV12ResearchTrackProgress(state, 'primordial', 100);
    testSetV12ResearchTrackProgress(state, 'consciousness', 100);
    testSetV12ResearchTrackProgress(state, 'revival', 100);
    state.volume12!.r29InternalTier = 10;
    state.volume12!.jidaoSubStage = 'deep';
    state.volume12!.r29StageId = 'r29_jidao_deep';
    state.volume12!.authorityLevel = 'P10';
    state.volume12!.completedChannels = { soulRiver: true, emperorTomb: true, fourPoles: true };
    state.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    state.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    state.volume12!.anlanState = {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    };
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      state.volume12!.ancestorsTracker[aid] = {
        suppressedCount: 1,
        revivalObservedCount: 0,
        permanentlyTerminated: true,
      };
    }
    state.volume12!.altarFinalBattle = {
      ...createDefaultAltarFinalBattleState(),
      active: false,
      route: 'force',
      nodesRemaining: [false, false, false, false],
      nodeHp: [0, 0, 0, 0],
      interferenceBlocked: true,
      ancestorsTerminated: true,
      tenAncestorsDefeatedInFinal: true,
      playerDeliveredFinalShatter: true,
    };
    state.volume12!.primordialResearch = {
      ...state.volume12!.primordialResearch,
      plateauConsciousnessStudied: true,
      consciousnessInterferenceBlocked: true,
      revivalMechanismCracked: true,
    };
    state.defeatedBosses.push('v12_boss_plateau_consciousness');
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
    grantPlotFlag(state, 'flag_v12_ch2_channel_complete');
    grantPlotFlag(state, 'flag_v12_ch3_channel_complete');
    grantPlotFlag(state, 'flag_v12_anlan_p1_defeated');
    grantPlotFlag(state, 'flag_v12_jidao_anlan_defeated');
    grantPlotFlag(state, 'flag_v12_altar_anlan_cleared');
    grantPlotFlag(state, 'flag_v12_altar_origin_shattered');
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    grantPlotFlag(state, 'flag_v12_ending_shatter_origin');
    const finalFlags = Array.from(new Set([...state.lore.plotFlags, ...params.plotFlags]));
    state.lore.plotFlags = finalFlags;
    verifiedEvidence = resolveVerifiedV12AuthorityEvidence(
      extractV12AuthorityEvidenceFromState(state)
    );
    stageId = 'r29_jidao_deep';
    authorityLevel = 'P10';
    primordialResearch = state.volume12!.primordialResearch;
    altarFinalBattle = state.volume12!.altarFinalBattle;
    defeatedBosses = [...state.defeatedBosses];
  }

  const mergedFlags = Array.from(new Set([...state.lore.plotFlags, ...params.plotFlags]));
  return resolveV12AuthoritativeEndingState(
    {
      enteredAt: ENTERED_AT,
      ...params.rawV12,
    },
    mergedFlags,
    {
      saveId,
      now: params.now ?? BASE_NOW,
      currentMapId: 'xii_m24_primordial_ultimate_altar',
      hasExternalEvidence: true,
      stageId,
      authorityLevel,
      primordialResearch,
      altarFinalBattle,
      verifiedEvidence,
      defeatedBosses,
    }
  );
}

function createV12TestState(name: string, now = ENTERED_AT): GameState {
  const s = createInitialGameState(name, { now });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  grantPlotFlag(s, 'flag_v11_volume_completed');
  enterVolume12(s, now);
  s.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
  return s;
}

describe('Stage XII-BATCH3-3A4-1: Bad Ending Authority Consolidation, Global Read-Only Gate & Online-100 Closure', () => {
  it('R16-KIND-01..08: enforces kind-specific Step 2B top-level fall_ominous origin gate', () => {
    // T-R16-KIND-01: online_corruption_100 + rawEndingReached='fall_ominous' + [] -> rejected
    const k1 = resolveRawEnding({
      rawV12: {
        v12Corruption: 100,
        endingReached: 'fall_ominous',
        endingHistory: [],
        endingLocked: true,
        badEndingLockedReason: ONLINE_STD_REASON,
        badEndingEvidence: makeOnline100Evidence(),
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(k1.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');
    assert.equal(k1.isGlobalReadOnly, true);

    // T-R16-KIND-02: online_corruption_100 + rawEndingReached='fall_ominous' + undefined -> rejected
    const k2 = resolveRawEnding({
      rawV12: {
        v12Corruption: 100,
        endingReached: 'fall_ominous',
        endingHistory: undefined,
        endingLocked: true,
        badEndingLockedReason: ONLINE_STD_REASON,
        badEndingEvidence: makeOnline100Evidence(),
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(k2.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // T-R16-KIND-03 & 04: legacy_corruption_100_normalized + rawEndingReached='fall_ominous' + []/undefined -> rejected
    for (const hist of [[], undefined] as const) {
      const k = resolveRawEnding({
        rawV12: {
          v12Corruption: 100,
          endingReached: 'fall_ominous',
          endingHistory: hist,
          endingLocked: true,
          badEndingLockedReason: LEGACY_100_REASON,
          badEndingEvidence: makeLegacy100NormalizedEvidence(),
        },
        plotFlags: ['flag_v12_ending_corruption'],
      });
      assert.equal(k.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');
    }

    // T-R16-KIND-05: legacy_fall_ominous_migrated + 'fall_ominous' + ['fall_ominous','corruption_ending'] + externalAnchorCount>=3 -> allowed
    const k5 = resolveRawEnding({
      rawV12: {
        v12Corruption: 97,
        endingReached: 'fall_ominous',
        endingHistory: ['fall_ominous', 'corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: LEGACY_REASON_FO,
        badEndingEvidence: makeLegacyFallOminousEvidence(),
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(k5.status, 'TERMINAL_LOCKED');
    assert.equal(k5.authoritativeEnding, 'corruption_ending');
    assert.equal(k5.isGlobalReadOnly, true);

    // T-R16-KIND-06: legacy_fall_ominous_migrated + 'none' + ['fall_ominous','corruption_ending'] + externalAnchorCount=3 (A2+A3+A5) -> healed
    const k6 = resolveRawEnding({
      rawV12: {
        v12Corruption: 97,
        endingReached: 'none',
        endingHistory: ['fall_ominous', 'corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: LEGACY_REASON_FO,
        badEndingEvidence: makeLegacyFallOminousEvidence(),
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(k6.status, 'TERMINAL_LOCKED');
    assert.equal(k6.authoritativeEnding, 'corruption_ending');
    assert.equal(k6.isGlobalReadOnly, true);

    // T-R16-KIND-07: online_corruption_100 + 'corruption_ending' + ['corruption_ending'] -> allowed
    const k7 = resolveRawEnding({
      rawV12: {
        v12Corruption: 100,
        endingReached: 'corruption_ending',
        endingHistory: ['corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: ONLINE_STD_REASON,
        badEndingEvidence: makeOnline100Evidence(),
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(k7.status, 'TERMINAL_LOCKED');

    // T-R16-KIND-08 (T-R12-01): online_corruption_100 + 'none' + [] -> R12 Plan A heals
    const k8 = resolveRawEnding({
      rawV12: {
        v12Corruption: 100,
        endingReached: 'none',
        endingHistory: [],
        endingLocked: false,
        badEndingEvidence: makeOnline100Evidence(),
      },
      plotFlags: [],
    });
    assert.equal(k8.status, 'TERMINAL_LOCKED');
    assert.equal(k8.authoritativeEnding, 'corruption_ending');
    assert.deepEqual(k8.endingHistory, ['corruption_ending']);
  });

  it('R15-A-01..06, R15-SEAL-01..10 & R15-ANCHOR-01..06: enforces Case A anchors, universal seal/shatter gates & Step 2A/2B isolation', () => {
    const baseLegacyEv = makeLegacyFallOminousEvidence();

    // T-R15-A-01..06
    const a1 = resolveRawEnding({
      rawV12: {
        endingReached: 'corruption_ending',
        endingHistory: ['fall_ominous', 'corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: undefined,
        badEndingEvidence: baseLegacyEv,
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(a1.status, 'TERMINAL_LOCKED');

    const a2 = resolveRawEnding({
      rawV12: {
        endingReached: 'none',
        endingHistory: ['fall_ominous', 'corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: LEGACY_REASON_FO,
        badEndingEvidence: baseLegacyEv,
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(a2.status, 'TERMINAL_LOCKED');

    for (const badTop of ['seal_darkness', 'shatter_origin', 'unknown_ending', '']) {
      const res = resolveRawEnding({
        rawV12: {
          endingReached: badTop,
          endingHistory: ['fall_ominous', 'corruption_ending'],
          endingLocked: true,
          badEndingLockedReason: LEGACY_REASON_FO,
          badEndingEvidence: baseLegacyEv,
        },
        plotFlags: ['flag_v12_ending_corruption'],
      });
      assert.equal(res.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE', `Case A reject ${badTop}`);
    }

    // T-R15-A-05 / T-R15-ANCHOR-01: externalAnchorCount=2 (<3) rejected even if Step 2A corroborationCount>=3 via history
    const a5 = resolveRawEnding({
      rawV12: {
        endingReached: 'none',
        endingHistory: ['fall_ominous', 'corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: undefined,
        badEndingEvidence: baseLegacyEv,
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(a5.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // T-R15-ANCHOR-03: undefined endingHistory + A2+A3 (2 external anchors) + 3 origin markers -> Step 2B ignores preservedOriginMarkers and rejects
    const anchor03 = resolveRawEnding({
      rawV12: {
        endingReached: 'none',
        endingHistory: undefined,
        endingLocked: true,
        badEndingLockedReason: undefined,
        badEndingEvidence: makeLegacyFallOminousEvidence(),
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(anchor03.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // T-R15-ANCHOR-04: HasDualBadFlags counts as single A3 (total=2 < 3)
    const anchor04 = resolveRawEnding({
      rawV12: {
        endingReached: 'none',
        endingHistory: ['fall_ominous', 'corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: undefined,
        badEndingEvidence: baseLegacyEv,
      },
      plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_fall_ominous'],
    });
    assert.equal(anchor04.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // T-R15-ANCHOR-06 / T-R13-STEP2B-LEGACY-FO-CONFLICT: Step 2A valid, Step 2B Case B rejects ['corruption_ending']
    const s2a = validateV12BadEndingEvidence(baseLegacyEv, 'save_abc', BASE_NOW, {
      enteredAt: ENTERED_AT,
      plotFlags: ['flag_v12_ending_corruption'],
      rawEndingReached: 'none',
      rawEndingHistory: ['corruption_ending'],
      rawEndingLocked: true,
      rawBadEndingLockedReason: LEGACY_REASON_FO,
    });
    assert.equal(s2a.valid, true);
    const s2b = checkStep2BCrossFieldConsistency({
      evidence: baseLegacyEv,
      rawEndingReached: 'none',
      rawEndingHistory: ['corruption_ending'],
      rawEndingLocked: true,
      rawBadEndingLockedReason: LEGACY_REASON_FO,
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(s2b.allowed, false);

    // T-R15-SEAL-06: ['seal_darkness', 'corruption_ending'] allowed ONLY for non-legacy, rejected for legacy_fall_ominous_migrated
    const onlineEv = makeOnline100Evidence();
    const leg100Ev = makeLegacy100NormalizedEvidence();
    for (const ev of [onlineEv, leg100Ev]) {
      const okSealHist = resolveRawEnding({
        rawV12: {
          v12Corruption: 100,
          endingReached: 'corruption_ending',
          endingHistory: ['seal_darkness', 'corruption_ending'],
          endingLocked: true,
          badEndingEvidence: ev,
        },
        plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_seal_darkness'],
      });
      assert.equal(okSealHist.status, 'TERMINAL_LOCKED');
    }
    const legFoSealHist = resolveRawEnding({
      rawV12: {
        endingReached: 'corruption_ending',
        endingHistory: ['seal_darkness', 'corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: LEGACY_REASON_FO,
        badEndingEvidence: baseLegacyEv,
      },
      plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_seal_darkness'],
    });
    assert.equal(legFoSealHist.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // T-R15-SEAL-03, 04, 05, 08, 10 across all 3 kinds -> reject
    for (const ev of [onlineEv, leg100Ev, baseLegacyEv]) {
      // SEAL-04: active shatter flag
      assert.equal(
        resolveRawEnding({
          rawV12: { endingReached: 'corruption_ending', endingHistory: ['corruption_ending'], endingLocked: true, badEndingEvidence: ev },
          plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_shatter_origin'],
        }).status,
        'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
      );
      // SEAL-05: history only ['seal_darkness']
      assert.equal(
        resolveRawEnding({
          rawV12: { endingReached: 'corruption_ending', endingHistory: ['seal_darkness'], endingLocked: true, badEndingEvidence: ev },
          plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_seal_darkness'],
        }).status,
        'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
      );
      // SEAL-10: seal flag + HasDualBadFlags
      assert.equal(
        resolveRawEnding({
          rawV12: {
            endingReached: 'corruption_ending',
            endingHistory: ['seal_darkness', 'corruption_ending'],
            endingLocked: true,
            badEndingEvidence: ev,
          },
          plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_fall_ominous', 'flag_v12_ending_seal_darkness'],
        }).status,
        'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
      );
    }
  });

  it('R11/R12/R14 + R10-01..06 + R9: validates Priority 2 dual-flag exception, Priority 1 truth table & seal/none rules', () => {
    // T-R11-01 / T-R15-ANCHOR-05: P1_World=false + HasDualBadFlags + valid online_corruption_100 + ['corruption_ending'] -> Priority 2 wins & strips fall_ominous
    const r11 = resolveRawEnding({
      rawV12: {
        v12Corruption: 100,
        endingReached: 'corruption_ending',
        endingHistory: ['corruption_ending'],
        endingLocked: true,
        badEndingEvidence: makeOnline100Evidence(),
      },
      plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_fall_ominous'],
      p1WorldComplete: false,
    });
    assert.equal(r11.status, 'TERMINAL_LOCKED');
    assert.equal(r11.authoritativeEnding, 'corruption_ending');
    assert.equal(r11.keepBadFlags, 'corruption_only');

    // T-R12-02: endingReached='none' + ['corruption_ending'] + valid online_corruption_100 -> heals
    const r12_2 = resolveRawEnding({
      rawV12: {
        v12Corruption: 100,
        endingReached: 'none',
        endingHistory: ['corruption_ending'],
        endingLocked: false,
        badEndingEvidence: makeOnline100Evidence(),
      },
      plotFlags: [],
    });
    assert.equal(r12_2.status, 'TERMINAL_LOCKED');
    assert.equal(r12_2.authoritativeEnding, 'corruption_ending');

    // T-R12-03-NO-EVIDENCE: endingReached='none' + ['corruption_ending'] + no evidence -> Step 5A isolates
    const r12_3 = resolveRawEnding({
      rawV12: {
        v12Corruption: 50,
        endingReached: 'none',
        endingHistory: ['corruption_ending'],
        endingLocked: false,
      },
      plotFlags: [],
    });
    assert.equal(r12_3.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // T-R10-01 & T-R10-02: P1 complete + single bad flag -> shatter_origin wins & strips single flag
    for (const singleFlag of ['flag_v12_ending_corruption', 'flag_v12_ending_fall_ominous']) {
      const win = resolveRawEnding({
        rawV12: { endingReached: 'none', endingHistory: [], endingLocked: false },
        plotFlags: [singleFlag],
        p1WorldComplete: true,
      });
      assert.equal(win.status, 'PLAYABLE');
      assert.equal(win.authoritativeEnding, 'shatter_origin');
      assert.equal(win.stripAllBadFlags, true);
    }

    // T-R10-03 & T-R10-04: Dual bad flags (P1 complete or incomplete, no valid evidence) -> isolated
    for (const p1 of [true, false]) {
      const iso = resolveRawEnding({
        rawV12: { endingReached: 'none', endingHistory: [], endingLocked: false },
        plotFlags: ['flag_v12_ending_corruption', 'flag_v12_ending_fall_ominous'],
        p1WorldComplete: p1,
      });
      assert.equal(iso.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');
    }

    // T-R10-05: P1 complete + valid badEndingEvidence -> isolated (or conflict, never silently cleared)
    const p1VsBadEv = resolveRawEnding({
      rawV12: {
        v12Corruption: 100,
        endingReached: 'corruption_ending',
        endingHistory: ['corruption_ending'],
        endingLocked: true,
        badEndingEvidence: makeOnline100Evidence(),
      },
      plotFlags: ['flag_v12_ending_corruption'],
      p1WorldComplete: true,
    });
    assert.equal(p1VsBadEv.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // T-R10-06: P1 complete + valid seal_darkness history, no bad flags -> shatter_origin wins
    const t10_6 = resolveRawEnding({
      rawV12: { endingReached: 'seal_darkness', endingHistory: ['seal_darkness'], endingLocked: false },
      plotFlags: ['flag_v12_ending_seal_darkness'],
      p1WorldComplete: true,
    });
    assert.equal(t10_6.status, 'PLAYABLE');
    assert.equal(t10_6.authoritativeEnding, 'shatter_origin');

    // R9-FIX-01: P1 complete cannot overwrite raw endingReached='corruption_ending' or 'fall_ominous' with [] and no evidence
    for (const badReached of ['corruption_ending', 'fall_ominous'] as const) {
      const r9Iso = resolveRawEnding({
        rawV12: { endingReached: badReached, endingHistory: [], endingLocked: false },
        plotFlags: [],
        p1WorldComplete: true,
      });
      assert.equal(r9Iso.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');
    }

    // R9-FIX-02: endingReached='none' + endingHistory=['seal_darkness'] -> isolate regardless of P1_World
    for (const p1 of [false, true]) {
      const noneSealHist = resolveRawEnding({
        rawV12: { endingReached: 'none', endingHistory: ['seal_darkness'], endingLocked: false },
        plotFlags: [],
        p1WorldComplete: p1,
      });
      assert.equal(noneSealHist.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');
    }

    // Legitimate seal_darkness (with [] / undefined history) remains seal_darkness
    for (const h of [['seal_darkness'], [], undefined] as const) {
      const okSeal = resolveRawEnding({
        rawV12: { endingReached: 'seal_darkness', endingHistory: h, endingLocked: false },
        plotFlags: ['flag_v12_ending_seal_darkness'],
      });
      assert.equal(okSeal.status, 'PLAYABLE');
      assert.equal(okSeal.authoritativeEnding, 'seal_darkness');
    }
  });

  it('R5/R6/R7: Priority 4A rejects single isolated markers, Priority 4B requires H2&&H3 and never fabricates 95', () => {
    // R5 Priority 4A: isolated single flag must NEVER auto-escalate to corruption_ending (strips orphan flag fail-closed)
    const singleFlagOnly = resolveRawEnding({
      rawV12: { endingReached: 'none', endingHistory: [], v12Corruption: 0 },
      plotFlags: ['flag_v12_ending_fall_ominous'],
    });
    assert.equal(singleFlagOnly.status, 'PLAYABLE');
    assert.equal(singleFlagOnly.authoritativeEnding, 'none');
    assert.equal(singleFlagOnly.stripAllBadFlags, true);

    const singleReachedOnly = resolveRawEnding({
      rawV12: { endingReached: 'fall_ominous', endingHistory: [], v12Corruption: 0 },
      plotFlags: [],
    });
    assert.equal(singleReachedOnly.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    const singleHistoryOnly = resolveRawEnding({
      rawV12: { endingReached: 'none', endingHistory: ['fall_ominous'], v12Corruption: 0 },
      plotFlags: [],
    });
    assert.equal(singleHistoryOnly.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    // R5/R7-FIX-04: legitimate dual fall_ominous markers migrate cleanly and stay idempotent across reloads
    const sFo = createV12TestState('旧版不祥幂等', ENTERED_AT);
    (sFo.volume12 as unknown as { endingReached: string }).endingReached = 'fall_ominous';
    grantPlotFlag(sFo, 'flag_v12_ending_fall_ominous');
    const json1 = parseSaveJson(serializeGameStateToJson(sFo), BASE_NOW);
    assert.ok(json1);
    assert.equal(json1.volume12?.endingReached, 'corruption_ending');
    assert.deepEqual(json1.volume12?.endingHistory, ['fall_ominous', 'corruption_ending']);
    assert.equal(json1.volume12?.badEndingEvidence?.kind, 'legacy_fall_ominous_migrated');
    // Second reload idempotent!
    const json2 = parseSaveJson(serializeGameStateToJson(json1), BASE_NOW + 5000);
    assert.ok(json2);
    assert.equal(json2.volume12?.endingReached, 'corruption_ending');
    assert.deepEqual(json2.volume12?.endingHistory, ['fall_ominous', 'corruption_ending']);

    // R6-FIX-01: Priority 4B with H2 only or H3 only rejected; triad + A damaged without historical backup rejects (NEVER fabricates 95)
    const h2Only = resolveRawEnding({
      rawV12: { v12Corruption: 97, endingReached: 'corruption_ending', endingHistory: [], endingLocked: true },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(h2Only.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');

    const aDamagedZero = resolveRawEnding({
      rawV12: {
        v12Corruption: 0,
        endingReached: 'corruption_ending',
        endingHistory: ['corruption_ending'],
        endingLocked: true,
        badEndingLockedReason: LEGACY_REASON_FO,
      },
      plotFlags: ['flag_v12_ending_corruption'],
    });
    assert.equal(aDamagedZero.status, 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE');
    assert.equal(aDamagedZero.badEndingEvidence, null);
  });

  it('E01-E03 & R7-FIX-03: triggers online-100 bad ending across all 28 V12 maps, respects D01 V1-V12 global read-only gate & deterministic advanceGame now', () => {
    // Verify ALL 28 V12 maps reach online 100 bad ending & lock globally
    assert.equal(VOLUME12_ALL_MAP_IDS.length, 28);
    for (const mapId of VOLUME12_ALL_MAP_IDS) {
      const mapDef = VOLUME12_MAPS[mapId];
      assert.ok(mapDef, `Missing map ${mapId}`);
      if ((mapDef.v12CorruptionRatePerMin ?? 0) <= 0) continue;

      const s = createV12TestState(`全图100_${mapId}`, ENTERED_AT);
      s.currentMapId = mapId;
      s.volume12!.v12Corruption = 99.5;
      const res = settleV12CorruptionExposure(s, 3600, mapId, { isOffline: false, now: BASE_NOW });
      assert.equal(res.terminalTransitioned, true, `${mapId} should transition online-100`);
      assert.equal(res.endCorruption, 100, `${mapId} clamped to 100`);
      assert.equal(s.volume12?.endingReached, 'corruption_ending');
      assert.equal(s.volume12?.endingLocked, true);
      assert.equal(s.volume12?.badEndingEvidence?.kind, 'online_corruption_100');
      assert.equal(s.volume12?.badEndingEvidence?.triggerMapId, mapId);
    }

    // D01 Global Read-Only Gate + R7-FIX-03 Date.now throw test + multi-substep identical timestamp
    const s = createV12TestState('全球只读与确定性时钟', ENTERED_AT);
    s.currentMapId = 'xii_m24_primordial_ultimate_altar';
    s.volume12!.v12Corruption = 99.9;
    startCultivatingActivity(s, ENTERED_AT + 10);

    const origDateNow = Date.now;
    Date.now = () => {
      throw new Error('Date.now must NOT be called during deterministic advanceGame!');
    };
    try {
      const fixedNow = ENTERED_AT + 20_000;
      const ev = advanceGame(s, 5.0, {
        now: fixedNow,
        speedMultiplier: 2,
        rng: () => 0.5,
      });
      assert.equal(ev.terminalTriggered, true);
      assert.equal(ev.terminalTransitionedThisTick, true);
      assert.equal(s.volume12?.endingReached, 'corruption_ending');
      assert.equal(s.volume12?.endingLocked, true);
      assert.equal(s.volume12?.badEndingEvidence?.kind, 'online_corruption_100');
      assert.equal(s.volume12?.badEndingEvidence?.triggeredAt, fixedNow);
      assert.equal(s.activity.type, 'idle');

      // Snapshot read-only state after terminal trigger; every V1-V12 mutator must refuse
      const xpAfter = s.cultivationXp;
      const nextNow = fixedNow + 1000;
      advanceGame(s, 5.0, { now: nextNow, speedMultiplier: 5, rng: () => 0.5 });
      tickGame(s, 1.0, { now: nextNow + 500, rng: () => 0.5 });
      assert.equal(s.cultivationXp, xpAfter);

      startCultivatingActivity(s, nextNow);
      startGatheringActivity(s, 'node_herb_spirit_grass', nextNow);
      startCraftingActivity(s, 'recipe_pill_huiqi', nextNow);
      stopActivity(s, nextNow);
      assert.equal(s.activity.type, 'idle');

      assert.equal(calculateAndApplyOfflineProgress(s, 3600, { now: nextNow }), null);
      assert.equal(resolveVolume12Ending(s, 'shatter_origin', nextNow).ok, false);
      assert.equal(purifyV12CorruptionSafely(s, 50, nextNow).ok, false);
      assert.equal(advanceV12ResearchTrack(s, 'act_res_rev_seal_analysis', nextNow).ok, false);
      assert.equal(advanceV12AuthorityLevel(s, { now: nextNow }).ok, false);
      assert.equal(attemptV12R29InternalBreakthrough(s, nextNow).ok, false);
      assert.equal(triggerAltarFinalBattle(s, 'force', nextNow).ok, false);

      const darkBefore = s.seaOfRealms?.darkErosion ?? 0;
      applyDarkErosion(s, 10, 'dark_source', nextNow);
      assert.equal(purifyDarkErosion(s, 'purify_pill', nextNow).ok, false);
      assert.equal(s.seaOfRealms?.darkErosion ?? 0, darkBefore);

      const v11Before = s.aboveHeavens?.v11Corruption ?? 0;
      settleV11CorruptionExposure(s, 60, 'node_v11_outer_mist_patrol', { now: nextNow });
      assert.equal(purifyV11Corruption(s, 'sanctuary_meditation', nextNow).ok, false);
      assert.equal(s.aboveHeavens?.v11Corruption ?? 0, v11Before);

      // View & global read-only checks succeed without Date.now()
      assert.equal(checkGlobalSaveWriteAccess(s, nextNow, 'any').allowed, false);
      assert.ok(serializeGameStateToJson(s).length > 100);
      assert.equal(checkV12CopperCoffinLordUnlock(s).unlocked, false);
      assert.equal(Number.isFinite(getDeterministicStateNow(s)), true);
    } finally {
      Date.now = origDateNow;
    }
    assert.ok(exportSaveJson(s, ENTERED_AT + 21_000).length > 100);
    assert.ok(exportEncryptedSave(s, ENTERED_AT + 21_000).startsWith('WDCS1.'));
  });

  it('E14-E19 & Offline Cap 60: validates tamper self-healing, evidence runtime checks, Mod OFF/ON lock, non-finite sanitization & offline cap', () => {
    const base = createV12TestState('持久化与净蚀校验', ENTERED_AT);
    base.currentMapId = 'xii_m24_primordial_ultimate_altar';
    base.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(base, 600, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: BASE_NOW });
    assert.equal(base.volume12?.endingReached, 'corruption_ending');

    // E14: tamper ordinary fields while badEndingEvidence intact -> recovered cleanly on JSON / WDCS1 / clone
    const tampered = JSON.parse(serializeGameStateToJson(base));
    tampered.volume12.endingLocked = false;
    tampered.volume12.endingReached = 'none';
    tampered.lore.plotFlags = tampered.lore.plotFlags.filter((f: string) => f !== 'flag_v12_ending_corruption');
    const healedJson = parseSaveJson(JSON.stringify(tampered), BASE_NOW + 1000);
    assert.ok(healedJson);
    assert.equal(healedJson.volume12?.endingReached, 'corruption_ending');
    assert.equal(healedJson.volume12?.endingLocked, true);
    assert.ok(healedJson.lore.plotFlags.includes('flag_v12_ending_corruption'));

    const wdcs = importEncryptedSave(exportEncryptedSave(healedJson, BASE_NOW + 2000), BASE_NOW + 2000);
    assert.equal(wdcs.ok, true);
    if (!wdcs.ok) throw new Error('expected WDCS1 ok');
    assert.equal(wdcs.state.volume12?.endingLocked, true);

    // E15: D01 blocks toggleModPack when corruption_ending locked, and Mod-OFF JSON tampering still preserves lock in modSaves
    assert.equal(toggleModPack(wdcs.state, 'perfect_zhetian', false, { bypassRealmLock: true, now: BASE_NOW + 3000 }).ok, false);
    assert.equal(checkGlobalSaveWriteAccess(wdcs.state, BASE_NOW + 3000, 'after_mod_toggle_blocked').allowed, false);
    const modOffRaw = JSON.parse(serializeGameStateToJson(wdcs.state));
    modOffRaw.settings.enabledMods.perfect_zhetian = false;
    const modOffLoaded = parseSaveJson(JSON.stringify(modOffRaw), BASE_NOW + 3500);
    assert.ok(modOffLoaded);
    assert.equal(checkGlobalSaveWriteAccess(modOffLoaded, BASE_NOW + 3600, 'mod_off_reload').allowed, false);
    assert.equal(wdcs.state.volume12?.endingReached, 'corruption_ending');
    assert.equal(wdcs.state.volume12?.endingLocked, true);

    // Malformed evidence validation checks (R1-FIX-03)
    const svId = base.saveId;
    assert.equal(validateV12BadEndingEvidence(makeOnline100Evidence(), svId, Number.NaN).valid, false);
    assert.equal(validateV12BadEndingEvidence({ ...makeOnline100Evidence(), corruptionAtTrigger: 80 }, svId, BASE_NOW, { enteredAt: ENTERED_AT }).valid, false);
    assert.equal(validateV12BadEndingEvidence({ ...makeOnline100Evidence(), triggerMapId: null }, svId, BASE_NOW, { enteredAt: ENTERED_AT }).valid, false);
    assert.equal(validateV12BadEndingEvidence({ ...makeOnline100Evidence(), triggeredAt: ENTERED_AT - 10 }, svId, BASE_NOW, { enteredAt: ENTERED_AT }).valid, false);
    assert.equal(validateV12BadEndingEvidence({ ...makeOnline100Evidence(), reason: '任意自造理由' }, svId, BASE_NOW, { enteredAt: ENTERED_AT }).valid, false);
    assert.equal('lockV12CorruptionBadEnding' in volume12SystemMod, false);
    const badNowState = createV12TestState('bad_now', ENTERED_AT);
    badNowState.volume12!.v12Corruption = 99.5;
    assert.equal(
      settleV12CorruptionExposure(badNowState, 600, 'xii_m24_primordial_ultimate_altar', {
        isOffline: false,
        now: Number.NaN,
      }).terminalTransitioned,
      false
    );

    // E19 pre-req: NaN / Infinity / -50 sanitized to 0 (NEVER triggers bad ending)
    for (const badCorr of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -50]) {
      const cloned = cloneVolume12State({
        ...createDefaultVolume12State(),
        enteredAt: ENTERED_AT,
        v12Corruption: badCorr as unknown as number,
      });
      assert.equal(cloned.v12Corruption, 0);
      assert.equal(cloned.endingReached, 'none');
      assert.equal(cloned.endingLocked, false);
    }

    // Offline hard cap 60 & >=60 preservation
    const offLow = createV12TestState('离线封顶60', ENTERED_AT);
    offLow.volume12!.v12Corruption = 50;
    const rLow = settleV12CorruptionExposure(offLow, 86400, 'xii_m24_primordial_ultimate_altar', { isOffline: true, now: BASE_NOW });
    assert.ok(rLow.endCorruption <= V12_CORRUPTION_OFFLINE_CAP);
    assert.equal(rLow.terminalTriggered, false);
    assert.equal(offLow.volume12?.endingReached, 'none');

    const offHigh = createV12TestState('离线高于60保值', ENTERED_AT);
    offHigh.volume12!.v12Corruption = 75;
    const rHigh = settleV12CorruptionExposure(offHigh, 86400, 'xii_m24_primordial_ultimate_altar', { isOffline: true, now: BASE_NOW });
    assert.equal(rHigh.endCorruption, 75);
    assert.equal(rHigh.terminalTriggered, false);

    const off99 = createV12TestState('离线99不坏结局', ENTERED_AT);
    off99.volume12!.v12Corruption = 99;
    const r99 = settleV12CorruptionExposure(off99, 86400, 'xii_m24_primordial_ultimate_altar', { isOffline: true, now: BASE_NOW });
    assert.equal(r99.endCorruption, 99);
    assert.equal(r99.terminalTriggered, false);
    assert.equal(off99.volume12?.endingReached, 'none');
  });

  it('R3-FIX-03 / 3A4-1-E: blocks in-place bypass across primary/backup/terminalLock while allowing empty-slot recovery and independent slots', () => {
    const store = installMockStorage();

    // Create save in slot_1, seed clean pre-terminal backup, then lock via online-100
    const preLock = createV12TestState('槽位保护角色', ENTERED_AT);
    assert.equal(trySaveGameToSlot('slot_1', preLock, { now: BASE_NOW - 10_000 }).ok, true);
    assert.equal(
      createSlotRawSaveBackup('slot_1', BASE_NOW - 9_000, serializeGameStateToJson(preLock)).ok,
      true
    );

    const terminalState = createV12TestState('槽位保护角色', ENTERED_AT);
    terminalState.saveId = preLock.saveId;
    terminalState.currentMapId = 'xii_m24_primordial_ultimate_altar';
    terminalState.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(terminalState, 600, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: BASE_NOW });
    assert.equal(terminalState.volume12?.endingReached, 'corruption_ending');

    // Phase B: First terminal transition persist succeeds, and subsequent guarded rollback writes refuse
    const persistTerminal = trySaveGameToSlot('slot_1', terminalState, {
      allowTerminalTransitionPersist: true,
      now: BASE_NOW + 100,
    });
    assert.equal(persistTerminal.ok, true);

    const guardRollbackRefused = guardedSaveGameToSlot('slot_1', preLock, {
      loadStatus: 'VALID',
      isSandboxMode: false,
      expectedSaveId: preLock.saveId,
      now: BASE_NOW + 200,
    });
    assert.equal(guardRollbackRefused.ok, false);

    const loadedLocked = loadSaveSlot('slot_1', BASE_NOW + 300);
    assert.equal(loadedLocked.ok, true);
    if (!loadedLocked.ok) throw new Error('expected load ok');
    assert.equal(loadedLocked.kind, 'TERMINAL_LOCKED_WITH_STATE');
    assert.ok(readSlotTerminalLock('slot_1', BASE_NOW + 300));

    // Corrupt slot_1 primary while clean pre-terminal backup remains -> all in-place overwrites/resets/recoveries MUST fail!
    const inspBeforeTamper = inspectSaveSlot('slot_1', BASE_NOW + 400);
    assert.equal(inspBeforeTamper.protection?.canInPlaceRecover, false);
    assert.equal(inspBeforeTamper.protection?.canResetOrOverwriteInPlace, false);
    assert.equal(inspBeforeTamper.protection?.canImportOverwrite, false);

    // Overwrite primary slot_1 key with corrupted JSON string
    const slot1PrimaryKey = Array.from(store.keys()).find((k) => k.includes(SAVE_STORAGE_KEY) && k.includes('slot_1')) ?? Array.from(store.keys()).find((k) => k.endsWith('slot_1')) ?? 'wdcs_slot_1';
    for (const key of Array.from(store.keys())) {
      if (key.includes('slot_1') && !key.includes('backup') && !key.includes('lock') && !key.includes('index') && !key.includes('pre_recovery')) {
        store.set(key, '{corrupted_primary_json');
      }
    }
    void slot1PrimaryKey;

    assert.equal(recoverSaveSlotFromBackup('slot_1', BASE_NOW + 500).ok, false);
    assert.equal(
      performProtectedSlotResetTransaction('slot_1', { newPlayerName: '重置越狱', mode: 'normal_reset', now: BASE_NOW + 600 }).ok,
      false
    );
    assert.equal(createNewSaveInSlot('slot_1', { playerName: '覆盖越狱', now: BASE_NOW + 700 }).ok, false);
    const otherClean = createInitialGameState('外部洁净档', { now: BASE_NOW });
    assert.equal(
      importEncryptedSaveIntoSlot('slot_1', exportEncryptedSave(otherClean, BASE_NOW), {
        confirmOverwrite: true,
        now: BASE_NOW + 800,
      }).ok,
      false
    );

    // Confirmed bad-ending slot_1 ALSO blocks empty-slot recovery of pre-bad-ending backup
    assert.equal(recoverSaveSlotBackupIntoEmptySlot('slot_1', 'slot_2', BASE_NOW + 900).ok, false);
    assert.ok(readSlotTerminalLock('slot_1', BASE_NOW + 920));

    // Clean V12 save in slot_4 with corrupted primary (hasV12Risk=true, badEndingDetected=false) blocks in-place recovery,
    // while empty-slot recovery into independent empty slot_2 SUCCEEDS without touching slot_4
    const cleanV12 = createV12TestState('纯风险备用槽', ENTERED_AT);
    assert.equal(trySaveGameToSlot('slot_4', cleanV12, { now: BASE_NOW + 930 }).ok, true);
    assert.equal(
      createSlotRawSaveBackup('slot_4', BASE_NOW + 940, serializeGameStateToJson(cleanV12)).ok,
      true
    );
    for (const key of Array.from(store.keys())) {
      if (key.includes('slot_4') && !key.includes('backup') && !key.includes('lock') && !key.includes('index') && !key.includes('pre_recovery')) {
        store.set(key, '{corrupted_v12_primary_only');
      }
    }
    assert.equal(recoverSaveSlotFromBackup('slot_4', BASE_NOW + 950).ok, false);
    const emptyRec = recoverSaveSlotBackupIntoEmptySlot('slot_4', 'slot_2', BASE_NOW + 960);
    assert.equal(emptyRec.ok, true);
    const slot2Check = loadSaveSlot('slot_2', BASE_NOW + 970);
    assert.equal(slot2Check.ok, true);

    // Slot_3 remains completely independent & supports normal create/overwrite/reset
    assert.equal(createNewSaveInSlot('slot_3', { playerName: '独立三号槽', now: BASE_NOW + 1000 }).ok, true);
    const slot3 = loadSaveSlot('slot_3', BASE_NOW + 1100);
    assert.equal(slot3.ok, true);
    if (!slot3.ok) throw new Error('expected slot_3 ok');
    assert.equal(slot3.kind, 'PLAYABLE');
    assert.equal(checkGlobalSaveWriteAccess(slot3.state, BASE_NOW + 1100).allowed, true);
  });

  it('R1-01-A..H: mints online_corruption_100 strictly through real online settleV12CorruptionExposure path', () => {
    // Public export lockV12CorruptionBadEnding must NOT exist on volume12System module boundary
    assert.equal('lockV12CorruptionBadEnding' in volume12SystemMod, false);
    assert.equal(
      typeof (volume12SystemMod as Record<string, unknown>).lockV12CorruptionBadEnding,
      'undefined'
    );

    // R1-01-A: v12Corruption=0 -> production entry points cannot mint online_corruption_100 or lock
    const s0 = createV12TestState('R1-01-A', ENTERED_AT);
    s0.currentMapId = 'xii_m24_primordial_ultimate_altar';
    s0.volume12!.v12Corruption = 0;
    assert.equal(
      settleV12CorruptionExposure(s0, 0, 'xii_m24_primordial_ultimate_altar', {
        isOffline: false,
        now: BASE_NOW,
      }).terminalTriggered,
      false
    );
    advanceGame(s0, 0.1, { now: BASE_NOW + 100, speedMultiplier: 1, rng: () => 0.5 });
    assert.equal(s0.volume12?.endingReached, 'none');
    assert.equal(s0.volume12?.endingLocked, false);
    assert.equal(s0.volume12?.badEndingEvidence ?? null, null);
    assert.equal(resolveVolume12Ending(s0, 'shatter_origin', BASE_NOW + 200).ending, 'none');

    // R1-01-B: v12Corruption=50 -> short settlement / resolveVolume12Ending stays playable without bad evidence
    const s50 = createV12TestState('R1-01-B', ENTERED_AT);
    s50.currentMapId = 'xii_m24_primordial_ultimate_altar';
    s50.volume12!.v12Corruption = 50;
    const r50 = settleV12CorruptionExposure(s50, 5, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: BASE_NOW,
    });
    assert.ok(r50.endCorruption > 50 && r50.endCorruption < 100);
    assert.equal(r50.terminalTriggered, false);
    assert.equal(s50.volume12?.endingReached, 'none');
    assert.equal(s50.volume12?.badEndingEvidence ?? null, null);

    // R1-01-C: v12Corruption=99 -> sub-threshold settlement & resolveVolume12Ending cannot force online lock
    const s99 = createV12TestState('R1-01-C', ENTERED_AT);
    s99.currentMapId = 'xii_m24_primordial_ultimate_altar';
    s99.volume12!.v12Corruption = 99;
    const r99 = settleV12CorruptionExposure(s99, 1, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: BASE_NOW,
    });
    assert.ok(r99.endCorruption >= 99 && r99.endCorruption < 100);
    assert.equal(r99.terminalTriggered, false);
    assert.equal(s99.volume12?.endingReached, 'none');
    assert.equal(s99.volume12?.endingLocked, false);
    assert.equal(s99.volume12?.badEndingEvidence ?? null, null);

    // R1-01-D: map mismatch between state.currentMapId and settleV12CorruptionExposure mapId -> rejected
    const sMapMismatch = createV12TestState('R1-01-D', ENTERED_AT);
    sMapMismatch.currentMapId = 'xii_m1_wasteland_border';
    sMapMismatch.volume12!.v12Corruption = 99.5;
    const rMismatch = settleV12CorruptionExposure(
      sMapMismatch,
      3600,
      'xii_m24_primordial_ultimate_altar',
      { isOffline: false, now: BASE_NOW }
    );
    assert.equal(rMismatch.delta, 0);
    assert.equal(rMismatch.endCorruption, 99.5);
    assert.equal(rMismatch.terminalTriggered, false);
    assert.equal(rMismatch.terminalTransitioned, false);
    assert.equal(sMapMismatch.volume12?.endingReached, 'none');
    assert.equal(sMapMismatch.volume12?.endingLocked, false);
    assert.equal(sMapMismatch.volume12?.badEndingEvidence ?? null, null);

    // R1-01-E: offline paths NEVER generate online_corruption_100 or lock even at 99 or large duration
    const sOffline = createV12TestState('R1-01-E', ENTERED_AT);
    sOffline.currentMapId = 'xii_m24_primordial_ultimate_altar';
    sOffline.volume12!.v12Corruption = 99;
    calculateAndApplyOfflineProgress(sOffline, 7200, { now: BASE_NOW, rng: () => 0.5 });
    assert.equal(sOffline.volume12?.v12Corruption, 99);
    assert.equal(sOffline.volume12?.endingReached, 'none');
    assert.equal(sOffline.volume12?.endingLocked, false);
    assert.equal(sOffline.volume12?.badEndingEvidence ?? null, null);

    // R1-01-F: genuine online progression 99 -> 100 via advanceGame generates exact evidence & locks
    const sReal = createV12TestState('R1-01-F', ENTERED_AT);
    sReal.currentMapId = 'xii_m24_primordial_ultimate_altar';
    sReal.volume12!.v12Corruption = 99;
    let triggerNow = BASE_NOW + 5000;
    let tickEv = advanceGame(sReal, 0.5, { now: triggerNow, speedMultiplier: 10, rng: () => 0.5 });
    for (let step = 0; step < 10 && !tickEv.terminalTriggered; step++) {
      triggerNow += 500;
      tickEv = advanceGame(sReal, 0.5, { now: triggerNow, speedMultiplier: 10, rng: () => 0.5 });
    }
    assert.equal(tickEv.terminalTriggered, true);
    assert.equal(tickEv.terminalTransitionedThisTick, true);
    assert.equal(sReal.volume12?.v12Corruption, 100);
    assert.equal(sReal.volume12?.endingReached, 'corruption_ending');
    assert.equal(sReal.volume12?.endingLocked, true);
    assert.equal(sReal.volume12?.badEndingEvidence?.kind, 'online_corruption_100');
    assert.equal(sReal.volume12?.badEndingEvidence?.triggerMapId, 'xii_m24_primordial_ultimate_altar');
    assert.equal(sReal.volume12?.badEndingEvidence?.triggeredAt, triggerNow);
    const snapshotEv = { ...sReal.volume12!.badEndingEvidence! };

    // R1-01-G: genuine online settlement that remains <100 never mints badEndingEvidence
    const sSub100 = createV12TestState('R1-01-G', ENTERED_AT);
    sSub100.currentMapId = 'xii_m24_primordial_ultimate_altar';
    sSub100.volume12!.v12Corruption = 20;
    const rSub = settleV12CorruptionExposure(sSub100, 10, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: BASE_NOW,
    });
    assert.ok(rSub.endCorruption > 20 && rSub.endCorruption < 100);
    assert.equal(sSub100.volume12?.badEndingEvidence ?? null, null);
    assert.equal(sSub100.volume12?.endingLocked, false);

    // R1-01-H: repeated calls after genuine trigger remain strictly idempotent
    const repSettle = settleV12CorruptionExposure(sReal, 600, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: triggerNow + 10_000,
    });
    assert.equal(repSettle.delta, 0);
    assert.equal(repSettle.terminalTriggered, true);
    assert.equal(repSettle.terminalTransitioned, false);
    assert.deepEqual(sReal.volume12?.badEndingEvidence, snapshotEv);
    const repResolve = resolveVolume12Ending(sReal, 'shatter_origin', triggerNow + 10_500);
    assert.equal(repResolve.ok, false);
    assert.equal(repResolve.ending, 'corruption_ending');
    assert.deepEqual(sReal.volume12?.badEndingEvidence, snapshotEv);
  });

  it('R1-02-A..G: falls back cleanly to protected primary on terminalLock write failure and enforces key-level storage semantics', () => {
    let failTerminalLock = false;
    let failPrimary = false;
    const store = installMockStorage({
      onSetItem(key) {
        if (failTerminalLock && key.startsWith('wdcs_v12_terminal_lock_')) {
          throw new Error('injected_terminal_lock_quota_error');
        }
        if (failPrimary && /^wdcs_save_slot_\d+$/.test(key)) {
          throw new Error('injected_primary_write_error');
        }
      },
    });

    const findPrimaryRaw = (slotId: string): string | null =>
      store.get(`wdcs_save_${slotId}`) ?? null;
    const findBackupRaw = (slotId: string): string | null =>
      store.get(`wdcs_save_backup_${slotId}`) ?? null;

    // R1-02-A & R1-02-B & R1-02-E: Seed valid pre-lock save, inject terminalLock failure, primary fallback succeeds + preserves backup + survives restart
    const preLock = createV12TestState('回退测试角色', ENTERED_AT);
    assert.equal(trySaveGameToSlot('slot_1', preLock, { now: BASE_NOW - 10_000 }).ok, true);
    const originalPrimaryRaw = findPrimaryRaw('slot_1');
    assert.ok(originalPrimaryRaw);

    const terminalA = createV12TestState('回退测试角色', ENTERED_AT);
    terminalA.saveId = preLock.saveId;
    terminalA.currentMapId = 'xii_m24_primordial_ultimate_altar';
    terminalA.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(terminalA, 600, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: BASE_NOW,
    });
    assert.equal(terminalA.volume12?.endingReached, 'corruption_ending');

    failTerminalLock = true;
    failPrimary = false;
    const fallbackSave = trySaveGameToSlot('slot_1', terminalA, {
      allowTerminalTransitionPersist: true,
      now: BASE_NOW + 100,
    });
    assert.equal(fallbackSave.ok, true);
    if (!fallbackSave.ok) throw new Error('expected primary fallback to succeed');
    assert.equal(fallbackSave.terminalLockPersisted, false);
    assert.equal(fallbackSave.primaryPersisted, true);
    assert.equal(fallbackSave.fallbackUsed, 'primary');
    assert.equal(readSlotTerminalLock('slot_1', BASE_NOW + 120).exists, false);
    // Original valid save MUST remain preserved in rolling backup
    assert.equal(findBackupRaw('slot_1'), originalPrimaryRaw);

    // R1-02-E: Browser restart / reload still loads TERMINAL_LOCKED_WITH_STATE via primary fallback
    failTerminalLock = false;
    const reloadedFallback = loadSaveSlot('slot_1', BASE_NOW + 200);
    assert.equal(reloadedFallback.ok, true);
    if (!reloadedFallback.ok || reloadedFallback.kind !== 'TERMINAL_LOCKED_WITH_STATE') {
      throw new Error('expected TERMINAL_LOCKED_WITH_STATE after primary fallback restart');
    }
    assert.equal(checkGlobalSaveWriteAccess(reloadedFallback.state, BASE_NOW + 210, 'post_restart').allowed, false);
    assert.equal(recoverSaveSlotFromBackup('slot_1', BASE_NOW + 220).ok, false);
    assert.equal(
      performProtectedSlotResetTransaction('slot_1', { newPlayerName: '越狱测试', mode: 'normal_reset', now: BASE_NOW + 230 }).ok,
      false
    );

    // R1-02-C & R1-02-F: Both terminalLock & primary fail -> honest unpersisted failure, emergency export remains intact, restart does NOT fabricate persisted lock
    store.clear();
    const preDualFail = createV12TestState('双写失败角色', ENTERED_AT);
    assert.equal(trySaveGameToSlot('slot_1', preDualFail, { now: BASE_NOW - 10_000 }).ok, true);

    const terminalC = createV12TestState('双写失败角色', ENTERED_AT);
    terminalC.saveId = preDualFail.saveId;
    terminalC.currentMapId = 'xii_m24_primordial_ultimate_altar';
    terminalC.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(terminalC, 600, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: BASE_NOW,
    });

    failTerminalLock = true;
    failPrimary = true;
    const dualFailRes = trySaveGameToSlot('slot_1', terminalC, {
      allowTerminalTransitionPersist: true,
      now: BASE_NOW + 300,
    });
    assert.equal(dualFailRes.ok, false);
    if (dualFailRes.ok) throw new Error('expected dual failure to return ok=false');
    assert.equal(dualFailRes.terminalLockPersisted, false);
    assert.equal(dualFailRes.primaryPersisted, false);
    assert.ok(dualFailRes.reason.startsWith('terminal_lock_and_primary_persist_failed:'));
    // In-memory state stays read-only & emergency export remains available
    assert.equal(checkGlobalSaveWriteAccess(terminalC, BASE_NOW + 310, 'in_memory_locked').allowed, false);
    assert.ok(exportEncryptedSave(terminalC, BASE_NOW + 320).startsWith('WDCS1.'));

    // R1-02-F: Restart after total write failure only sees pre-failure disk state (honest client storage limit)
    failTerminalLock = false;
    failPrimary = false;
    const reloadAfterDualFail = loadSaveSlot('slot_1', BASE_NOW + 400);
    assert.equal(reloadAfterDualFail.ok, true);
    if (!reloadAfterDualFail.ok) throw new Error('expected reload ok');
    assert.equal(reloadAfterDualFail.kind, 'PLAYABLE');
    assert.equal(readSlotTerminalLock('slot_1', BASE_NOW + 410).exists, false);

    // R1-02-D: terminalLock succeeds, primary fails -> terminalLock protects slot across rollback and reload
    store.clear();
    const prePrimaryFail = createV12TestState('锁成主败角色', ENTERED_AT);
    assert.equal(trySaveGameToSlot('slot_2', prePrimaryFail, { now: BASE_NOW - 10_000 }).ok, true);
    const terminalD = createV12TestState('锁成主败角色', ENTERED_AT);
    terminalD.saveId = prePrimaryFail.saveId;
    terminalD.currentMapId = 'xii_m24_primordial_ultimate_altar';
    terminalD.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(terminalD, 600, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: BASE_NOW,
    });

    failTerminalLock = false;
    failPrimary = true;
    const primaryFailRes = trySaveGameToSlot('slot_2', terminalD, {
      allowTerminalTransitionPersist: true,
      now: BASE_NOW + 500,
    });
    assert.equal(primaryFailRes.ok, false);
    if (primaryFailRes.ok) throw new Error('expected ok=false when primary write failed');
    assert.equal(primaryFailRes.terminalLockPersisted, true);
    assert.equal(primaryFailRes.primaryPersisted, false);

    failPrimary = false;
    const tlD = readSlotTerminalLock('slot_2', BASE_NOW + 520);
    assert.equal(tlD.exists && tlD.valid, true);
    assert.equal(recoverSaveSlotFromBackup('slot_2', BASE_NOW + 530).ok, false);
    assert.equal(
      guardedSaveGameToSlot('slot_2', prePrimaryFail, {
        loadStatus: 'VALID',
        isSandboxMode: false,
        expectedSaveId: prePrimaryFail.saveId,
        now: BASE_NOW + 540,
      }).ok,
      false
    );
    const reloadD = loadSaveSlot('slot_2', BASE_NOW + 560);
    assert.equal(reloadD.ok, true);
    if (!reloadD.ok || reloadD.kind !== 'TERMINAL_LOCKED_WITH_STATE') {
      throw new Error('expected terminalLock OR-elevation to lock slot_2 on restart');
    }

    // R1-02-G: Normal playable save/backup flow continues without regression
    const cleanSlot3 = createInitialGameState('正常存档角色', { now: BASE_NOW + 600 });
    assert.equal(trySaveGameToSlot('slot_3', cleanSlot3, { now: BASE_NOW + 610 }).ok, true);
    const firstRaw = findPrimaryRaw('slot_3');
    assert.ok(firstRaw);
    cleanSlot3.cultivationXp += 1234;
    assert.equal(trySaveGameToSlot('slot_3', cleanSlot3, { now: BASE_NOW + 620 }).ok, true);
    assert.equal(findBackupRaw('slot_3'), firstRaw);
    const reloadNormal = loadSaveSlot('slot_3', BASE_NOW + 630);
    assert.equal(reloadNormal.ok, true);
    if (!reloadNormal.ok || reloadNormal.kind !== 'PLAYABLE') {
      throw new Error('expected PLAYABLE normal save reload');
    }
    assert.equal(reloadNormal.state.cultivationXp, cleanSlot3.cultivationXp);
  });
});

function createOfflineReadyV12State(
  now = BASE_NOW,
  mapId = 'xii_m14_ominous_infection_plain'
): GameState {
  const state = createInitialGameState('3A4-2测试角色', { now: ENTERED_AT });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  grantPlotFlag(state, 'flag_v11_volume_completed');
  enterVolume12(state, ENTERED_AT);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
  for (const id of VOLUME12_ALL_MAP_IDS) {
    if (!state.unlockedMaps.includes(id)) {
      state.unlockedMaps.push(id);
    }
  }
  state.currentMapId = mapId;
  state.lastSavedAt = now;
  state.offlineMeta = { lastSettledAt: now, lastDurationSec: 0 };
  return state;
}

describe('Stage XII-BATCH3-3A4-2: 离线时间窗口幂等、水位线、在线首帧去重与暴露纠偏', () => {
  it('3A4-2-A: enterVolume12 不预消费时间水位线，单调性与旧档缺省字段兼容成立', () => {
    const state = createInitialGameState('水位线角色', { now: ENTERED_AT });
    toggleModPack(state, 'perfect_zhetian', true);
    state.realmIndex = 29;
    state.stage = 'immortal';
    grantPlotFlag(state, 'flag_v11_volume_completed');
    enterVolume12(state, ENTERED_AT);

    // enterVolume12 不提前消费或预写入 v12CorruptionLastSettledAt
    assert.equal(state.volume12?.v12CorruptionLastSettledAt ?? 0, 0);
    assert.equal(state.volume12?.v12CorruptionLastSettledSource ?? null, null);

    for (const id of VOLUME12_ALL_MAP_IDS) {
      if (!state.unlockedMaps.includes(id)) state.unlockedMaps.push(id);
    }
    state.currentMapId = 'xii_m12_era_samsara_sea';
    state.offlineMeta = { lastSettledAt: ENTERED_AT, lastDurationSec: 0 };

    // 刚进入 V12 立即经历离线窗口 [ENTERED_AT, ENTERED_AT + 120_000]，必须完整消费 120s
    const rep = calculateAndApplyOfflineProgress(state, 120, {
      windowStartAt: ENTERED_AT,
      now: ENTERED_AT + 120_000,
    });
    assert.ok(rep);
    assert.equal(rep.durationSec, 120);
    assert.ok((state.volume12?.v12Corruption ?? 0) > 0);
    assert.equal(state.volume12?.v12CorruptionLastSettledAt, ENTERED_AT + 120_000);
    assert.equal(state.volume12?.v12CorruptionLastSettledSource, 'offline');

    // 旧档兼容：反序列化不含 v12CorruptionLastSettledSource 的 JSON，读取正常且后续结算补写来源
    const rawObj = JSON.parse(serializeGameStateToJson(state)) as Record<string, unknown>;
    const rawV12 = rawObj.volume12 as Record<string, unknown>;
    delete rawV12.v12CorruptionLastSettledSource;
    const parsed = parseSaveJson(JSON.stringify(rawObj), ENTERED_AT + 130_000);
    assert.ok(parsed);
    assert.equal(parsed.volume12?.v12CorruptionLastSettledSource ?? null, null);
    assert.equal(parsed.volume12?.v12CorruptionLastSettledAt, ENTERED_AT + 120_000);

    // 单调不减：早于当前水位线的在线调用不会回退水位线
    const beforeAt = parsed.volume12?.v12CorruptionLastSettledAt ?? 0;
    const staleRes = settleV12CorruptionExposure(parsed, 10, 'xii_m12_era_samsara_sea', {
      isOffline: false,
      now: ENTERED_AT + 110_000,
    });
    assert.equal(parsed.volume12?.v12CorruptionLastSettledAt, beforeAt);
    assert.ok(staleRes.endCorruption >= (state.volume12?.v12Corruption ?? 0));
  });

  it('E08 & 3A4-2-C: 离线结算后在线首帧同毫秒零双算、跨步不超窗、simulated 模拟时间完整结算且不依赖 Date.now', () => {
    const T0 = BASE_NOW + 600_000;
    const state = createOfflineReadyV12State(T0 - 120_000, 'xii_m14_ominous_infection_plain');
    state.volume12!.v12Corruption = 10;

    const simState = createOfflineReadyV12State(T0, 'xii_m14_ominous_infection_plain');
    simState.volume12!.v12Corruption = 0;
    simState.volume12!.v12CorruptionLastSettledAt = T0;
    simState.activity = { type: 'cultivating', mode: 'mortalMeditation' };

    const rep = calculateAndApplyOfflineProgress(state, 120, {
      windowStartAt: T0 - 120_000,
      now: T0,
    });
    assert.ok(rep);

    const origDateNow = Date.now;
    Date.now = () => {
      throw new Error('Date.now must not be called in deterministic simulation');
    };
    try {
      assert.equal(state.volume12?.v12CorruptionLastSettledAt, T0);
      assert.equal(state.volume12?.v12CorruptionLastSettledSource, 'offline');
      const afterOfflineCorruption = state.volume12!.v12Corruption;
      assert.ok(afterOfflineCorruption > 10);

      // 首帧同毫秒在线 tick (now === T0)：V12 侵蚀零双算，常规修炼仍正常推进
      const xpBefore = state.cultivationXp;
      state.activity = { type: 'cultivating', mode: 'mortalMeditation' };
      const evSameMs = tickGame(state, 0.5, { now: T0 });
      assert.equal(evSameMs.terminalTriggered, false);
      assert.equal(state.volume12?.v12Corruption, afterOfflineCorruption);
      assert.equal(state.volume12?.v12CorruptionLastSettledAt, T0);
      assert.ok(state.cultivationXp > xpBefore);

      // 下一帧 now = T0 + 500ms，dt = 1.0s 时只能按水位线差 0.5s 结算
      const resist = getV12CorruptionResistance(state);
      const mapDef = VOLUME12_MAPS.xii_m14_ominous_infection_plain;
      const expectedHalfSecDelta = Number(
        ((0.5 / 60) * (mapDef.v12CorruptionRatePerMin ?? 0) * (1 - resist) * (mapDef.v12CorruptionEnvMult ?? 1)).toFixed(4)
      );
      tickGame(state, 1.0, { now: T0 + 500 });
      assert.equal(
        Number((state.volume12!.v12Corruption - afterOfflineCorruption).toFixed(4)),
        expectedHalfSecDelta
      );
      assert.equal(state.volume12?.v12CorruptionLastSettledAt, T0 + 500);
      assert.equal(state.volume12?.v12CorruptionLastSettledSource, 'online');

      // timeMode: 'simulated' 在循环中完整结算全部步长且不受固定 wall-clock now 截断（advanceGame 单帧上限 0.5s，20×0.5s=10s）
      for (let i = 0; i < 20; i++) {
        advanceGame(simState, 0.5, { now: T0, timeMode: 'simulated', speedMultiplier: 1 });
      }
      const expectedTenSec = Number(
        ((10 / 60) * (mapDef.v12CorruptionRatePerMin ?? 0) * (1 - getV12CorruptionResistance(simState)) * (mapDef.v12CorruptionEnvMult ?? 1)).toFixed(4)
      );
      assert.ok(Math.abs(simState.volume12!.v12Corruption - expectedTenSec) <= 0.002);
      assert.ok((simState.volume12?.v12CorruptionLastSettledAt ?? 0) >= T0 + 10_000);
    } finally {
      Date.now = origDateNow;
    }
  });

  it('E09 & R1-FIX-02: 相同窗口重放幂等、部分重叠仅结算未消费段、<10s 阈值独立零变更、连续无重叠完整结算与非 V12 不污染水位线', () => {
    const W0 = BASE_NOW + 1_000_000;

    // 1) 完全相同窗口重复调用（即使后续调用相隔再久、传相同 windowStartAt 与 now）
    const sSame = createOfflineReadyV12State(W0, 'xii_m12_era_samsara_sea');
    sSame.volume12!.v12Corruption = 5;
    const r1 = calculateAndApplyOfflineProgress(sSame, 180, { windowStartAt: W0, now: W0 + 180_000 });
    assert.ok(r1);
    assert.equal(r1.durationSec, 180);
    const snapXp = sSame.cultivationXp;
    const snapCorr = sSame.volume12!.v12Corruption;

    const r1Replay = calculateAndApplyOfflineProgress(sSame, 180, { windowStartAt: W0, now: W0 + 180_000 });
    assert.equal(r1Replay, null);
    assert.equal(sSame.cultivationXp, snapXp);
    assert.equal(sSame.volume12!.v12Corruption, snapCorr);

    // 2) 部分重叠窗口：[W0, W0+120s] 后再调用 [W0+60s, W0+240s] -> 仅消费剩余 120s
    const sOverlap = createOfflineReadyV12State(W0, 'xii_m12_era_samsara_sea');
    const rOv1 = calculateAndApplyOfflineProgress(sOverlap, 120, { windowStartAt: W0, now: W0 + 120_000 });
    assert.ok(rOv1);
    assert.equal(rOv1.durationSec, 120);
    const rOv2 = calculateAndApplyOfflineProgress(sOverlap, 180, { windowStartAt: W0 + 60_000, now: W0 + 240_000 });
    assert.ok(rOv2);
    assert.equal(rOv2.durationSec, 120);
    assert.equal(sOverlap.offlineMeta?.lastSettledAt, W0 + 240_000);
    assert.equal(sOverlap.volume12?.v12CorruptionLastSettledAt, W0 + 240_000);

    // 3) 剩余未消费区间 < 10s：不结算且零状态变更
    const rOvShort = calculateAndApplyOfflineProgress(sOverlap, 45, {
      windowStartAt: W0 + 200_000,
      now: W0 + 245_000,
    });
    assert.equal(rOvShort, null);
    assert.equal(sOverlap.offlineMeta?.lastSettledAt, W0 + 240_000);
    assert.equal(sOverlap.volume12?.v12CorruptionLastSettledAt, W0 + 240_000);

    // 4) 连续不重叠窗口：[W0, W0+60s] -> [W0+60s, W0+120s]
    const sSeq = createOfflineReadyV12State(W0, 'xii_m12_era_samsara_sea');
    const seq1 = calculateAndApplyOfflineProgress(sSeq, 60, { windowStartAt: W0, now: W0 + 60_000 });
    const seq2 = calculateAndApplyOfflineProgress(sSeq, 60, { windowStartAt: W0 + 60_000, now: W0 + 120_000 });
    assert.equal(seq1?.durationSec, 60);
    assert.equal(seq2?.durationSec, 60);
    assert.equal(sSeq.offlineMeta?.lastSettledAt, W0 + 120_000);

    // 5) 非法时间参数（now < windowStartAt / NaN）与 <10s 原生短窗口：零消费
    assert.equal(calculateAndApplyOfflineProgress(sSeq, 10, { windowStartAt: W0 + 150_000, now: W0 + 140_000 }), null);
    assert.equal(calculateAndApplyOfflineProgress(sSeq, 10, { windowStartAt: W0 + 120_000, now: Number.NaN }), null);
    assert.equal(calculateAndApplyOfflineProgress(sSeq, 5, { windowStartAt: W0 + 120_000, now: W0 + 125_000 }), null);
    assert.equal(sSeq.offlineMeta?.lastSettledAt, W0 + 120_000);

    // 6) 非 V12 地图离线结算成功时，仅推进全局 offlineMeta.lastSettledAt，不得消费 V12 水位线
    const sNonV12 = createOfflineReadyV12State(W0, 'novice_village');
    sNonV12.volume12!.v12CorruptionLastSettledAt = W0;
    sNonV12.activity = { type: 'cultivating', mode: 'mortalMeditation' };
    const rNonV12 = calculateAndApplyOfflineProgress(sNonV12, 120, {
      windowStartAt: W0,
      now: W0 + 120_000,
    });
    assert.ok(rNonV12);
    assert.equal(rNonV12.durationSec, 120);
    assert.equal(sNonV12.offlineMeta?.lastSettledAt, W0 + 120_000);
    assert.equal(sNonV12.volume12?.v12Corruption, 0);
    assert.equal(sNonV12.volume12?.v12CorruptionLastSettledAt, W0);
  });

  it('3A4-2-F: 持久化失败保护——同会话幂等且重读磁盘仅重算一次（0 -> X，绝不 0 -> X -> 2X）', () => {
    const W0 = BASE_NOW + 2_000_000;
    const W1 = W0 + 180_000;
    let blockPrimaryWrites = false;
    installMockStorage({
      onSetItem: (key) => {
        if (blockPrimaryWrites && /^wdcs_save_(?:backup_)?slot_1$/.test(key)) {
          throw new Error('Injected disk quota failure');
        }
      },
    });

    const initial = createOfflineReadyV12State(W0, 'xii_m14_ominous_infection_plain');
    initial.volume12!.v12Corruption = 0;
    assert.equal(trySaveGameToSlot('slot_1', initial, { now: W0 }).ok, true);

    // 首次离线结算后尝试落盘，但磁盘写入被注入失败
    blockPrimaryWrites = true;
    const loadedSessionA = loadSaveSlot('slot_1', W1);
    assert.equal(loadedSessionA.ok, true);
    if (!loadedSessionA.ok || loadedSessionA.kind !== 'PLAYABLE') {
      throw new Error('expected PLAYABLE slot_1');
    }
    const repA = calculateAndApplyOfflineProgress(loadedSessionA.state, 180, {
      windowStartAt: W0,
      now: W1,
    });
    assert.ok(repA);
    const onceCorr = loadedSessionA.state.volume12!.v12Corruption;
    assert.ok(onceCorr > 0);
    const failedSave = trySaveGameToSlot('slot_1', loadedSessionA.state, { now: W1 });
    assert.equal(failedSave.ok, false);

    // 同会话再次用相同窗口结算：因内存已更新水位线，必须返回 null（绝不变成 2X）
    const replayInSessionA = calculateAndApplyOfflineProgress(loadedSessionA.state, 180, {
      windowStartAt: W0,
      now: W1,
    });
    assert.equal(replayInSessionA, null);
    assert.equal(loadedSessionA.state.volume12!.v12Corruption, onceCorr);

    // 恢复磁盘后模拟重开页面：磁盘仍是 0，新会话读取并重算同一窗口 [W0, W1] 后，结果精确为 X 而非 2X
    blockPrimaryWrites = false;
    const reloadedSessionB = loadSaveSlot('slot_1', W1 + 1000);
    assert.equal(reloadedSessionB.ok, true);
    if (!reloadedSessionB.ok || reloadedSessionB.kind !== 'PLAYABLE') {
      throw new Error('expected PLAYABLE slot_1 reload');
    }
    assert.equal(reloadedSessionB.state.volume12!.v12Corruption, 0);
    const repB = calculateAndApplyOfflineProgress(reloadedSessionB.state, 180, {
      windowStartAt: W0,
      now: W1,
    });
    assert.ok(repB);
    assert.equal(reloadedSessionB.state.volume12!.v12Corruption, onceCorr);
    assert.equal(trySaveGameToSlot('slot_1', reloadedSessionB.state, { now: W1 + 1000 }).ok, true);
  });

  it('E10–E13 & 终局只读拒绝: 30天上限截断、离线封顶60、>=60高起点保持、99永不离线破100、XII-24离线拦截及坏结局槽位离线拒绝', () => {
    const W0 = BASE_NOW + 3_000_000;

    // E10: 30 天（30 * 86400s）离线截断为 24h 且最高仅 60
    const sE10 = createOfflineReadyV12State(W0, 'xii_m18_myriad_emperor_bastion');
    sE10.volume12!.v12Corruption = 0;
    const repE10 = calculateAndApplyOfflineProgress(sE10, 30 * 86_400, {
      windowStartAt: W0,
      now: W0 + 30 * 86_400 * 1000,
    });
    assert.ok(repE10);
    assert.equal(repE10.durationSec, MAX_OFFLINE_SECONDS);
    assert.equal(sE10.volume12?.v12Corruption, V12_CORRUPTION_OFFLINE_CAP);
    assert.equal(sE10.volume12?.endingReached, 'none');

    // E11: 起点 50 -> 封顶 60；起点 60 -> 保持 60
    const sE11a = createOfflineReadyV12State(W0, 'xii_m18_myriad_emperor_bastion');
    sE11a.volume12!.v12Corruption = 50;
    calculateAndApplyOfflineProgress(sE11a, 7200, { windowStartAt: W0, now: W0 + 7200_000 });
    assert.equal(sE11a.volume12?.v12Corruption, 60);

    const sE11b = createOfflineReadyV12State(W0, 'xii_m18_myriad_emperor_bastion');
    sE11b.volume12!.v12Corruption = 60;
    calculateAndApplyOfflineProgress(sE11b, 7200, { windowStartAt: W0, now: W0 + 7200_000 });
    assert.equal(sE11b.volume12?.v12Corruption, 60);

    // E12: 高侵蚀起点 65 / 75 / 90 离线保持原值不跌回 60 也不破 100
    for (const highStart of [65, 75, 90]) {
      const sHigh = createOfflineReadyV12State(W0, 'xii_m18_myriad_emperor_bastion');
      sHigh.volume12!.v12Corruption = highStart;
      calculateAndApplyOfflineProgress(sHigh, 3600, { windowStartAt: W0, now: W0 + 3600_000 });
      assert.equal(sHigh.volume12?.v12Corruption, highStart);
      assert.equal(sHigh.volume12?.endingLocked, false);
    }

    // E13: 起点 99 离线永不触发坏结局，且 XII-24 原初祭坛目标离线不予代打并回退静修
    const sE13 = createOfflineReadyV12State(W0, 'xii_m24_primordial_ultimate_altar');
    sE13.volume12!.v12Corruption = 99;
    sE13.activity = {
      type: 'combat',
      mapId: 'xii_m24_primordial_ultimate_altar',
      monsterId: 'v12_boss_plateau_consciousness',
      targetTier: 'boss',
      autoContinue: true,
    };
    const repE13 = calculateAndApplyOfflineProgress(sE13, 3600, { windowStartAt: W0, now: W0 + 3600_000 });
    assert.ok(repE13);
    assert.equal(repE13.kills, 0);
    assert.equal(sE13.volume12?.v12Corruption, 99);
    assert.equal(sE13.volume12?.endingReached, 'none');
    assert.equal(sE13.volume12?.endingLocked, false);
    assert.equal(sE13.volume12?.badEndingEvidence ?? null, null);
    assert.equal(sE13.activity.type, 'idle');

    // 已锁定 corruption_ending 存档：离线结算必须直接拒绝并零推进
    const sLocked = createOfflineReadyV12State(W0, 'xii_m24_primordial_ultimate_altar');
    sLocked.volume12!.v12Corruption = 99.95;
    tickGame(sLocked, 1.0, { now: W0 + 1000 });
    assert.equal(sLocked.volume12?.endingLocked, true);
    assert.equal(sLocked.volume12?.endingReached, 'corruption_ending');
    const lockedXp = sLocked.cultivationXp;
    const lockedWatermark = sLocked.volume12?.v12CorruptionLastSettledAt;
    const lockedOffline = calculateAndApplyOfflineProgress(sLocked, 120, {
      windowStartAt: W0 + 2000,
      now: W0 + 122_000,
    });
    assert.equal(lockedOffline, null);
    assert.equal(sLocked.cultivationXp, lockedXp);
    assert.equal(sLocked.volume12?.v12CorruptionLastSettledAt, lockedWatermark);
  });

  it('3A4-2-E: 离线活动地图与实际暴露时长纠偏——战败撤回非V12安全区、采集取reqMapId、静修/空闲取起始地图', () => {
    const W0 = BASE_NOW + 4_000_000;
    const W1 = W0 + 600_000; // 600s 窗口

    // 1) 战斗在 xii_m14 战败并自动撤回非 V12 安全区 novice_village：
    //    仍必须按 combatActivity.mapId ('xii_m14_ominous_infection_plain') 结算 actualExposureSec（> 0 且 < 600s 全窗）
    const sCombat = createOfflineReadyV12State(W0, 'xii_m14_ominous_infection_plain');
    sCombat.currentHp = 1;
    sCombat.inventory = [];
    const startRes = startCombatActivity(
      sCombat,
      'xii_m14_ominous_infection_plain',
      'v12_boss_fiend_nine_nether',
      true,
      W0
    );
    assert.equal(startRes.ok, true);
    const combatMapDef = VOLUME12_MAPS.xii_m14_ominous_infection_plain;
    const combatResist = getV12CorruptionResistance(sCombat);
    const full600Delta = Number(
      ((600 / 60) * (combatMapDef.v12CorruptionRatePerMin ?? 0) * (1 - combatResist) * (combatMapDef.v12CorruptionEnvMult ?? 1)).toFixed(4)
    );
    const combatRep = calculateAndApplyOfflineProgress(sCombat, 600, { windowStartAt: W0, now: W1 });
    assert.ok(combatRep);
    assert.equal(combatRep.retreatedSafely, true);
    assert.equal(sCombat.currentMapId, 'novice_village');
    assert.ok(
      (sCombat.volume12?.v12Corruption ?? 0) > 0,
      '战败撤出至非 V12 地图后仍应按原战斗区 xii_m14 结算实际暴露侵蚀'
    );
    assert.ok(
      (sCombat.volume12?.v12Corruption ?? 0) < full600Delta,
      '战败后只按实际战斗暴露时长结算，不得按完整 600s 结算'
    );

    // 2) 采集处于低侵蚀图（xii_m01）但动作 reqMapId 为高侵蚀 xii_m14：按 action.reqMapId 结算
    const sGather = createOfflineReadyV12State(W0, 'xii_m01_wan_hun_ferry');
    sGather.skills.hunting = { ...sGather.skills.hunting, level: 120, xp: 0 };
    const gatherStart = startGatheringActivity(sGather, 'gather_v12_demon_core_hunt', W0);
    assert.equal(gatherStart.ok, true);
    const gatherResist = getV12CorruptionResistance(sGather);
    const expectedGatherDelta = Math.min(
      V12_CORRUPTION_OFFLINE_CAP,
      Number(((600 / 60) * (combatMapDef.v12CorruptionRatePerMin ?? 0) * (1 - gatherResist) * (combatMapDef.v12CorruptionEnvMult ?? 1)).toFixed(4))
    );
    const ferryMapDef = VOLUME12_MAPS.xii_m01_wan_hun_ferry;
    const ferryDelta = Number(
      ((600 / 60) * (ferryMapDef.v12CorruptionRatePerMin ?? 0) * (1 - gatherResist) * (ferryMapDef.v12CorruptionEnvMult ?? 1)).toFixed(4)
    );
    assert.ok(expectedGatherDelta > ferryDelta);
    const gatherRep = calculateAndApplyOfflineProgress(sGather, 600, { windowStartAt: W0, now: W1 });
    assert.ok(gatherRep);
    assert.equal(sGather.volume12?.v12Corruption, expectedGatherDelta);

    // 3) 静修 / 空闲：按起始 V12 地图 xii_m12 完整结算
    const sCult = createOfflineReadyV12State(W0, 'xii_m12_era_samsara_sea');
    startCultivatingActivity(sCult, W0);
    const seaMapDef = VOLUME12_MAPS.xii_m12_era_samsara_sea;
    const expectedSeaDelta = Math.min(
      V12_CORRUPTION_OFFLINE_CAP,
      Number(((600 / 60) * (seaMapDef.v12CorruptionRatePerMin ?? 0) * (1 - getV12CorruptionResistance(sCult)) * (seaMapDef.v12CorruptionEnvMult ?? 1)).toFixed(4))
    );
    const cultRep = calculateAndApplyOfflineProgress(sCult, 600, { windowStartAt: W0, now: W1 });
    assert.ok(cultRep);
    assert.equal(sCult.volume12?.v12Corruption, expectedSeaDelta);
  });
});

describe('Stage XII-BATCH3-3A4-2-R1: 隐藏期间自动保存停推与隐藏卸载时间锚点保护', () => {
  it('R1-A & R1-B: 隐藏进入锚定 lastSavedAt，隐藏期自动保存跳过，隐藏期 pagehide/beforeunload 不推进卸载时间，重开完整结算隐藏+关闭全窗', () => {
    installMockStorage();
    const T_INIT = BASE_NOW + 5_000_000;
    const T_HIDE = T_INIT + 10_000;
    const T_AUTO_1 = T_HIDE + 10_000;
    const T_AUTO_2 = T_HIDE + 20_000;
    const T_UNLOAD = T_HIDE + 30_000;
    const T_REOPEN = T_UNLOAD + 15_000;

    const state = createOfflineReadyV12State(T_INIT, 'xii_m18_myriad_emperor_bastion');
    state.volume12!.v12Corruption = 10;
    startCultivatingActivity(state, T_INIT);
    assert.equal(trySaveGameToSlot('slot_1', state, { now: T_INIT }).ok, true);

    const session = { slotId: 'slot_1' as const, expectedSaveId: state.saveId, sessionEpoch: 1 };
    setActiveSlotSession(session);
    try {
      let confirmedAt: number | null = T_INIT;

      // 1) 可见期 10s 自动保存正常执行
      const visibleAuto = decideAutoSaveLifecycle({
        documentHidden: false,
        hiddenAt: null,
        now: T_INIT + 5_000,
      });
      assert.equal(visibleAuto.shouldPersist, true);
      assert.equal(visibleAuto.persistNow, T_INIT + 5_000);
      assert.equal(visibleAuto.reason, 'visible_autosave');

      // 2) 进入隐藏状态：在 T_HIDE 锚定隐藏起点并刷盘一次
      const hideEntry = decideVisibilityHiddenEntry({
        existingHiddenAt: null,
        visNow: T_HIDE,
        stateLastSavedAt: state.lastSavedAt,
        confirmedLastSavedAt: confirmedAt,
      });
      assert.equal(hideEntry.nextHiddenAt, T_HIDE);
      assert.equal(hideEntry.persistDecision.shouldPersist, true);
      assert.equal(hideEntry.persistDecision.persistNow, T_HIDE);
      const hideSaveRes = guardedSaveGameToSlot('slot_1', state, {
        loadStatus: 'VALID',
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: state.saveId,
        allowSaveIdChange: false,
        slotId: 'slot_1',
        capturedSession: session,
        enforceActiveSession: true,
        now: hideEntry.persistDecision.persistNow!,
      });
      assert.equal(hideSaveRes.ok, true);
      if (hideSaveRes.ok) {
        state.lastSavedAt = hideSaveRes.updatedLastSavedAt;
        confirmedAt = hideSaveRes.updatedLastSavedAt;
      }
      assert.equal(state.lastSavedAt, T_HIDE);

      // 3) 隐藏期间跨越多个 10s 自动保存周期：均必须跳过，不得推进 lastSavedAt 或改动状态
      for (const autoTs of [T_AUTO_1, T_AUTO_2]) {
        const hiddenAuto = decideAutoSaveLifecycle({
          documentHidden: true,
          hiddenAt: hideEntry.nextHiddenAt,
          now: autoTs,
        });
        assert.equal(hiddenAuto.shouldPersist, false);
        assert.equal(hiddenAuto.persistNow, null);
        assert.equal(hiddenAuto.reason, 'hidden_autosave_skipped');
      }

      // 4) 隐藏状态下连续触发 beforeunload / pagehide（T_UNLOAD = T_HIDE + 30s）：
      //    因已于 T_HIDE 成功持久化，必须保留磁盘 lastSavedAt === T_HIDE，绝不推进到 T_UNLOAD
      for (const phaseNow of [T_UNLOAD, T_UNLOAD + 5]) {
        const unloadDecision = decideUnloadLifecycleSave({
          documentHidden: true,
          hiddenAt: hideEntry.nextHiddenAt,
          unloadNow: phaseNow,
          stateLastSavedAt: state.lastSavedAt,
          confirmedLastSavedAt: confirmedAt,
        });
        assert.equal(unloadDecision.shouldPersist, false);
        assert.equal(unloadDecision.persistNow, null);
        assert.equal(unloadDecision.reason, 'hidden_unload_preserved_existing');
      }

      // 5) 重新加载存档（T_REOPEN = T_UNLOAD + 15s）：
      //    离线时长必须完整包含 30s 隐藏 + 15s 关闭 = 45s
      setActiveSlotSession(null);
      const reopened = loadSaveSlot('slot_1', T_REOPEN);
      assert.equal(reopened.ok, true);
      if (!reopened.ok || reopened.kind !== 'PLAYABLE') {
        throw new Error('expected PLAYABLE reopen after hidden close');
      }
      assert.equal(reopened.state.lastSavedAt, T_HIDE);
      assert.equal(reopened.elapsedSec, 45);
      const offlineRep = calculateAndApplyOfflineProgress(reopened.state, reopened.elapsedSec, {
        now: T_REOPEN,
        windowStartAt: reopened.state.lastSavedAt,
      });
      assert.ok(offlineRep);
      assert.equal(offlineRep.durationSec, 45);
      assert.ok(reopened.state.volume12!.v12Corruption > 10);

      // 6) 若首次 hide-entry 写入失败（confirmedAt 仍停留在更早时刻），隐藏态卸载仍须以 T_HIDE（绝非 T_UNLOAD）刷盘补救
      setActiveSlotSession(session);
      const pendingState = createOfflineReadyV12State(T_INIT, 'xii_m18_myriad_emperor_bastion');
      pendingState.saveId = state.saveId;
      pendingState.lastSavedAt = T_INIT;
      assert.equal(trySaveGameToSlot('slot_1', pendingState, { now: T_INIT }).ok, true);
      const recoveryUnload = decideUnloadLifecycleSave({
        documentHidden: true,
        hiddenAt: T_HIDE,
        unloadNow: T_UNLOAD,
        stateLastSavedAt: pendingState.lastSavedAt,
        confirmedLastSavedAt: T_INIT,
      });
      assert.equal(recoveryUnload.shouldPersist, true);
      assert.equal(recoveryUnload.persistNow, T_HIDE);
      assert.equal(recoveryUnload.reason, 'hidden_unload_flush_at_anchor');
      const recSave = guardedSaveGameToSlot('slot_1', pendingState, {
        loadStatus: 'VALID',
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: pendingState.saveId,
        allowSaveIdChange: false,
        slotId: 'slot_1',
        capturedSession: session,
        enforceActiveSession: true,
        now: recoveryUnload.persistNow!,
      });
      assert.equal(recSave.ok, true);
      if (recSave.ok) {
        assert.equal(recSave.updatedLastSavedAt, T_HIDE);
      }

      // 7) 可见状态关闭沿用 unloadNow，且隐藏锚点绝不回退早于 confirmedLastSavedAt
      const visibleUnload = decideUnloadLifecycleSave({
        documentHidden: false,
        hiddenAt: null,
        unloadNow: T_UNLOAD,
        stateLastSavedAt: T_HIDE,
        confirmedLastSavedAt: T_HIDE,
      });
      assert.equal(visibleUnload.shouldPersist, true);
      assert.equal(visibleUnload.persistNow, T_UNLOAD);
      assert.equal(visibleUnload.reason, 'visible_unload_save');

      const monotonicAnchor = resolveHiddenAnchorTimestamp({
        hiddenAt: T_HIDE - 5_000,
        stateLastSavedAt: T_HIDE,
        confirmedLastSavedAt: T_HIDE + 2_000,
        fallbackNow: T_UNLOAD,
      });
      assert.equal(monotonicAnchor, T_HIDE + 2_000);
    } finally {
      setActiveSlotSession(null);
    }
  });

  it('R1-C & 终局只读保护: 隐藏入场/卸载与重开路径下，已锁定 corruption_ending 存档始终只读且拒绝离线推进', () => {
    installMockStorage();
    const T0 = BASE_NOW + 6_000_000;
    const T_HIDE = T0 + 10_000;
    const T_REOPEN = T_HIDE + 60_000;

    const locked = createOfflineReadyV12State(T0, 'xii_m24_primordial_ultimate_altar');
    locked.volume12!.v12Corruption = 99.95;
    tickGame(locked, 1.0, { now: T0 + 1000 });
    assert.equal(locked.volume12?.endingLocked, true);
    assert.equal(locked.volume12?.endingReached, 'corruption_ending');
    assert.equal(trySaveGameToSlot('slot_2', locked, { now: T0 + 1000 }).ok, true);

    const session = { slotId: 'slot_2' as const, expectedSaveId: locked.saveId, sessionEpoch: 2 };
    setActiveSlotSession(session);
    try {
      const preXp = locked.cultivationXp;
      // guardedSaveGameToSlot 对已持久化的终局只读槽位返回 guard_blocked_terminal_locked_read_only
      const guardBlock = guardedSaveGameToSlot('slot_2', locked, {
        loadStatus: 'TERMINAL_LOCKED_WITH_STATE',
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: locked.saveId,
        allowSaveIdChange: false,
        slotId: 'slot_2',
        capturedSession: session,
        enforceActiveSession: true,
        now: T_HIDE,
      });
      assert.equal(guardBlock.ok, false);
      assert.equal(guardBlock.blockedByGuard, true);

      setActiveSlotSession(null);
      const reloadLocked = loadSaveSlot('slot_2', T_REOPEN);
      assert.equal(reloadLocked.ok, true);
      if (!reloadLocked.ok || reloadLocked.kind !== 'TERMINAL_LOCKED_WITH_STATE') {
        throw new Error('expected TERMINAL_LOCKED_WITH_STATE on slot_2');
      }
      const offRes = calculateAndApplyOfflineProgress(reloadLocked.state, 60, {
        now: T_REOPEN,
        windowStartAt: T0 + 1000,
      });
      assert.equal(offRes, null);
      assert.equal(reloadLocked.state.cultivationXp, preXp);
      assert.equal(reloadLocked.state.volume12?.v12Corruption, 100);
    } finally {
      setActiveSlotSession(null);
    }
  });
});

describe('Stage XII-BATCH3-3A4-3: R29 13阶境界被动抗蚀与 0.85 总抗蚀上限专项测试', () => {
  const noop = () => {};

  function setTech(state: GameState, techId: string): void {
    state.techniques[techId] = {
      id: techId,
      level: 1,
      proficiency: 0,
      equipped: true,
    };
  }

  function create3A43State(name = 'R29抗蚀测试', now = ENTERED_AT): GameState {
    const state = createInitialGameState(name, { now });
    toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
    state.realmIndex = 29;
    state.stage = 'immortal';
    state.spiritRoot.awakened = true;
    grantPlotFlag(state, 'flag_v11_volume_completed');
    const enterRes = enterVolume12(state, now);
    assert.equal(enterRes.ok, true, `enterVolume12 failed: ${enterRes.message}`);
    state.unlockedMaps.push('xii_m01_black_blood_altar', 'xii_m24_primordial_ultimate_altar');
    state.currentMapId = 'xii_m01_black_blood_altar';
    return state;
  }

  function renderVolume12Html(state: GameState): string {
    return renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: noop,
        onTravelMap: noop,
        onAttemptR29Breakthrough: noop,
        onPurifyCorruption: noop,
        onUsePurifyPill: noop,
        onTriggerAltarBattle: noop,
        onRetreatAltarBattle: noop,
        onResolveEnding: noop,
      })
    );
  }

  it('3A4-3-01: 静态 13 阶规范表与 R(order)=0.10+0.05*order、旧 11 阶占位表隔离及 0.85 上限核验', () => {
    assert.equal(V12_CORRUPTION_RESIST_CAP, 0.85);
    assert.equal(VOLUME12_R29_CANONICAL_STAGES.length, 13);

    const expectedResists = [
      0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40,
      0.45, 0.50, 0.55, 0.60, 0.65, 0.70,
    ];
    for (let i = 0; i < VOLUME12_R29_CANONICAL_STAGES.length; i += 1) {
      const stage = VOLUME12_R29_CANONICAL_STAGES[i];
      assert.equal(stage.order, i);
      assert.equal(typeof stage.passiveCorruptionResist, 'number');
      assert.equal(Number.isFinite(stage.passiveCorruptionResist), true);
      assert.equal(
        stage.passiveCorruptionResist,
        expectedResists[i],
        `Stage ${stage.id} (order=${i}) expected passiveCorruptionResist=${expectedResists[i]}`
      );
      assert.equal(
        stage.passiveCorruptionResist,
        Number((0.10 + 0.05 * stage.order).toFixed(4))
      );
    }

    // Jidao 3 stages strictly independent
    assert.equal(VOLUME12_R29_CANONICAL_STAGES[10].id, 'r29_jidao_initial');
    assert.equal(VOLUME12_R29_CANONICAL_STAGES[10].passiveCorruptionResist, 0.60);
    assert.equal(VOLUME12_R29_CANONICAL_STAGES[11].id, 'r29_jidao_steady');
    assert.equal(VOLUME12_R29_CANONICAL_STAGES[11].passiveCorruptionResist, 0.65);
    assert.equal(VOLUME12_R29_CANONICAL_STAGES[12].id, 'r29_jidao_deep');
    assert.equal(VOLUME12_R29_CANONICAL_STAGES[12].passiveCorruptionResist, 0.70);

    // Legacy 11-tier placeholder table MUST NOT carry passiveCorruptionResist
    assert.equal(VOLUME12_R29_INTERNAL_TIERS.length, 11);
    for (const legacyEntry of VOLUME12_R29_INTERNAL_TIERS) {
      assert.equal('passiveCorruptionResist' in legacyEntry, false);
    }

    // Xiandi 3 internal substages MUST share 0.10 passive resistance
    assert.equal(VOLUME12_XIANDI_INTERNAL_SUBSTAGES.length, 3);
    const s = create3A43State('仙帝三子阶段共用');
    for (const sub of ['entry', 'refined', 'peak'] as const) {
      s.volume12!.xiandiInternalSubStage = sub;
      assert.equal(getV12PassiveRealmResistance(s), 0.10);
      assert.equal(getV12CorruptionResistance(s), 0.10);
    }

    // Walk all 13 stages verifying exact getV12PassiveRealmResistance
    for (const stage of VOLUME12_R29_CANONICAL_STAGES) {
      s.volume12!.r29InternalTier = stage.tier;
      s.volume12!.r29StageId = stage.id;
      s.volume12!.jidaoSubStage = stage.jidaoSubStage;
      assert.equal(getV12PassiveRealmResistance(s), stage.passiveCorruptionResist);
    }
  });

  it('3A4-3-02 (P1-01): getV12PassiveRealmResistance 严格执行四项准入门禁且隔离 V11', () => {
    const base = create3A43State('准入门禁');
    base.volume12!.r29InternalTier = 10;
    base.volume12!.jidaoSubStage = 'deep';
    base.volume12!.r29StageId = 'r29_jidao_deep';
    assert.equal(getV12PassiveRealmResistance(base), 0.70);

    // 1. Mod disabled -> 0
    const noMod: GameState = {
      ...base,
      settings: {
        ...base.settings,
        enabledMods: { ...base.settings.enabledMods, perfect_zhetian: false },
      },
    };
    assert.equal(getV12PassiveRealmResistance(noMod), 0);
    assert.equal(getV12ActiveCorruptionResistance(noMod), 0);
    assert.equal(getV12CorruptionResistance(noMod), 0);

    // 2. realmIndex !== 29 (R0..R28 or Beyond Jidao 30) -> 0
    for (const rIdx of [0, 15, 28, 30]) {
      const wrongRealm: GameState = { ...base, realmIndex: rIdx };
      assert.equal(getV12PassiveRealmResistance(wrongRealm), 0, `realmIndex=${rIdx} must return 0`);
    }

    // 3. stage !== 'immortal' -> 0
    const wrongStage: GameState = { ...base, stage: 'mortal' };
    assert.equal(getV12PassiveRealmResistance(wrongStage), 0);

    // 4. volume12.enteredAt missing / 0 / invalid -> 0 passive (while active techs still apply)
    for (const badEnteredAt of [null, undefined, 0, -100, Number.NaN]) {
      const notEntered: GameState = {
        ...base,
        volume12: { ...base.volume12!, enteredAt: badEnteredAt as number | null },
      };
      assert.equal(getV12PassiveRealmResistance(notEntered), 0);
    }
    const notEnteredWithActive: GameState = {
      ...base,
      techniques: {
        ...base.techniques,
        tech_immortal_sutra: {
          id: 'tech_immortal_sutra',
          level: 1,
          proficiency: 0,
          equipped: true,
        },
      },
      volume12: { ...base.volume12!, enteredAt: null },
    };
    assert.equal(getV12PassiveRealmResistance(notEnteredWithActive), 0);
    assert.equal(getV12ActiveCorruptionResistance(notEnteredWithActive), 0.25);
    assert.equal(getV12CorruptionResistance(notEnteredWithActive), 0.25);

    // V11 isolation check: R29 V12 resistance changes do NOT alter V11 corruption engine
    const v11Before = createInitialGameState('V11隔离', { now: ENTERED_AT });
    toggleModPack(v11Before, 'perfect_zhetian', true, { bypassRealmLock: true });
    v11Before.realmIndex = 27;
    v11Before.stage = 'immortal';
    v11Before.unlockedMaps.push('xi_m01_ember_wasteland');
    const v11Out = settleV11CorruptionExposure(v11Before, 30, 'xi_m01_ember_wasteland', { now: ENTERED_AT });
    assert.ok(v11Out.appliedDelta > 0);
    assert.equal(v11Out.startCorruption, 0);
    assert.ok(v11Out.endCorruption > 0);
    v11Before.currentMapId = 'v11_above_sanctuary_anchor';
    const v11Purify = purifyV11Corruption(v11Before, 'sanctuary_meditation', ENTERED_AT + 1000);
    assert.equal(v11Purify.ok, true);
  });

  it('3A4-3-03 (P1-02): 两个规范阶段解析器与 cloneVolume12State 字段缺失恢复及冲突安全回退严格一致', () => {
    const state = create3A43State('解析器一致');

    // A. r29InternalTier missing/NaN/non-integer/out-of-range + valid r29StageId -> MUST recover via r29StageId (NOT tier=0)
    for (const badTier of [undefined, null, Number.NaN, 1.5, -1, 11, 'abc']) {
      state.volume12!.r29InternalTier = badTier as never;
      state.volume12!.r29StageId = 'r29_half_jidao_5';
      state.volume12!.jidaoSubStage = 'none';

      const fromScaling = resolveV12CanonicalStageDef(state);
      const fromV12Info = getCanonicalV12R29StageInfo(state);
      const fromStructured = resolveV12R29StageFromStructuredInput({
        r29InternalTier: badTier,
        r29StageId: 'r29_half_jidao_5',
        jidaoSubStage: 'none',
      });
      const fromShared = resolveStructuredV12R29Stage({
        r29InternalTier: badTier,
        r29StageId: 'r29_half_jidao_5',
        jidaoSubStage: 'none',
      });

      assert.equal(fromShared.ok, true);
      assert.equal(fromScaling.resolutionOk, true);
      assert.equal(fromScaling.stageDef.id, 'r29_half_jidao_5');
      assert.equal(fromV12Info.id, 'r29_half_jidao_5');
      assert.equal(fromStructured.id, 'r29_half_jidao_5');
      assert.equal(getV12PassiveRealmResistance(state), 0.35);

      const cloned = cloneVolume12State(state.volume12);
      assert.equal(cloned.r29InternalTier, 5);
      assert.equal(cloned.r29StageId, 'r29_half_jidao_5');
    }

    // Jidao steady recovery when tier missing
    state.volume12!.r29InternalTier = undefined as never;
    state.volume12!.r29StageId = 'r29_jidao_steady';
    state.volume12!.jidaoSubStage = 'steady';
    assert.equal(resolveV12CanonicalStageDef(state).stageDef.id, 'r29_jidao_steady');
    assert.equal(getCanonicalV12R29StageInfo(state).id, 'r29_jidao_steady');
    assert.equal(getV12PassiveRealmResistance(state), 0.65);

    // B. Both r29InternalTier and r29StageId missing or invalid -> MUST return 0 passive resistance (NOT 0.10!)
    for (const [badTier, badId] of [
      [undefined, undefined],
      [Number.NaN, ''],
      [99, 'unknown_stage_id'],
      [-1, undefined],
      [undefined, 'bad_stage'],
    ] as const) {
      state.volume12!.r29InternalTier = badTier as never;
      state.volume12!.r29StageId = badId as never;
      state.volume12!.jidaoSubStage = 'deep'; // stale jidaoSubStage alone must NOT elevate!

      const fromScaling = resolveV12CanonicalStageDef(state);
      assert.equal(fromScaling.resolutionOk, false);
      assert.equal(fromScaling.resolutionConflict, false);
      assert.equal(getV12PassiveRealmResistance(state), 0);
    }

    // C. Both valid but contradictory (tier vs r29StageId, OR tier 10 jidaoSubStage vs r29StageId)
    // MUST NEVER silently pick the higher stage -> passive returns 0 & safe base fallback on both resolvers
    const conflicts: Array<{
      r29InternalTier: number;
      r29StageId: Volume12R29StageId;
      jidaoSubStage: 'none' | 'initial' | 'steady' | 'deep';
    }> = [
      { r29InternalTier: 1, r29StageId: 'r29_jidao_deep', jidaoSubStage: 'none' },
      { r29InternalTier: 9, r29StageId: 'r29_half_jidao_2', jidaoSubStage: 'none' },
      { r29InternalTier: 0, r29StageId: 'r29_half_jidao_8', jidaoSubStage: 'none' },
      { r29InternalTier: 10, r29StageId: 'r29_xiandi_internal', jidaoSubStage: 'deep' },
      { r29InternalTier: 10, r29StageId: 'r29_jidao_deep', jidaoSubStage: 'initial' },
    ];
    for (const c of conflicts) {
      state.volume12!.r29InternalTier = c.r29InternalTier as never;
      state.volume12!.r29StageId = c.r29StageId;
      state.volume12!.jidaoSubStage = c.jidaoSubStage;

      const fromScaling = resolveV12CanonicalStageDef(state);
      const fromV12Info = getCanonicalV12R29StageInfo(state);
      const fromStructured = resolveV12R29StageFromStructuredInput(c);

      assert.equal(fromScaling.resolutionOk, false);
      assert.equal(fromScaling.resolutionConflict, true);
      assert.equal(fromScaling.stageDef.id, 'r29_xiandi_internal');
      assert.equal(fromV12Info.id, 'r29_xiandi_internal');
      assert.equal(fromStructured.id, 'r29_xiandi_internal');
      assert.equal(getV12PassiveRealmResistance(state), 0);
    }
  });

  it('3A4-3-04: 被动 + 主动四互斥槽位先加后封顶 0.85，且不因 clone/Mod 迁移重复叠加', () => {
    const s = create3A43State('主被动叠加与封顶');

    // Verify all 4 active slots retain mutual exclusion & add up to 0.75
    setTech(s, 'tech_immortal_sutra');
    setTech(s, 'tech_v10_origin_stele_sutra'); // slot 1 mutual exclusion -> still 0.25
    assert.equal(getV12ActiveCorruptionResistance(s), 0.25);

    setTech(s, 'tech_eternal_immortality');
    grantPlotFlag(s, 'flag_v12_sage_diguan_shihao_mark'); // slot 2 mutual exclusion -> still +0.25 = 0.50
    assert.equal(getV12ActiveCorruptionResistance(s), 0.50);

    setTech(s, 'tech_tahua_free_method');
    grantPlotFlag(s, 'flag_v12_sage_huang_mark'); // slot 3 mutual exclusion -> still +0.20 = 0.70
    assert.equal(getV12ActiveCorruptionResistance(s), 0.70);

    s.volume12!.primordialResearch.plateauConsciousnessStudied = true; // slot 4 -> +0.05 = 0.75
    assert.equal(getV12ActiveCorruptionResistance(s), 0.75);

    // At Xiandi tier 0: passive 0.10 + active 0.75 = 0.85
    assert.equal(getV12PassiveRealmResistance(s), 0.10);
    assert.equal(getV12CorruptionResistance(s), 0.85);

    // At Jidao initial (0.60) + single slot 0.25 = 0.85 (no pre-clamp of active before passive)
    const sPartial = create3A43State('部分主动+祭道初成');
    sPartial.volume12!.r29InternalTier = 10;
    sPartial.volume12!.jidaoSubStage = 'initial';
    sPartial.volume12!.r29StageId = 'r29_jidao_initial';
    setTech(sPartial, 'tech_immortal_sutra');
    assert.equal(getV12PassiveRealmResistance(sPartial), 0.60);
    assert.equal(getV12ActiveCorruptionResistance(sPartial), 0.25);
    assert.equal(getV12CorruptionResistance(sPartial), 0.85);

    // At Jidao deep (0.70) + max active (0.75) -> raw sum 1.45, total clamped ONCE at 0.85
    s.volume12!.r29InternalTier = 10;
    s.volume12!.jidaoSubStage = 'deep';
    s.volume12!.r29StageId = 'r29_jidao_deep';
    assert.equal(getV12PassiveRealmResistance(s), 0.70);
    assert.equal(getV12ActiveCorruptionResistance(s), 0.75);
    assert.equal(getV12CorruptionResistance(s), 0.85);

    // Repeated calls, cloneVolume12State & Mod OFF->ON NEVER double passive or write persistent resistance field
    assert.equal(getV12CorruptionResistance(s), 0.85);
    assert.equal('passiveCorruptionResist' in s.volume12!, false);
    const clonedV12 = cloneVolume12State(s.volume12);
    assert.equal('passiveCorruptionResist' in clonedV12, false);
    assert.equal(toggleModPack(s, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(getV12CorruptionResistance(s), 0);
    assert.equal(toggleModPack(s, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(getV12PassiveRealmResistance(s), 0.70);
    assert.equal(getV12CorruptionResistance(s), 0.85);
  });

  it('3A4-3-05: 在线与离线共用总抗蚀率，离线 60 封顶/高起点保持原值/永不离线坏结局与在线 100 终局锁定不变', () => {
    const makePair = (order: number) => {
      const st = create3A43State(`暴露对照_${order}`);
      st.currentMapId = 'xii_m24_primordial_ultimate_altar';
      const stage = VOLUME12_R29_CANONICAL_STAGES[order];
      st.volume12!.r29InternalTier = stage.tier;
      st.volume12!.r29StageId = stage.id;
      st.volume12!.jidaoSubStage = stage.jidaoSubStage;
      return st;
    };

    // Online exposure parity check across Xiandi (0.10), Half-Jidao 7 (0.45), Jidao Deep (0.70), Max Cap (0.85)
    const s0 = makePair(0);
    const s7 = makePair(7);
    const s12 = makePair(12);
    const sMax = makePair(12);
    setTech(sMax, 'tech_immortal_sutra');

    assert.equal(getV12CorruptionResistance(s0), 0.10);
    assert.equal(getV12CorruptionResistance(s7), 0.45);
    assert.equal(getV12CorruptionResistance(s12), 0.70);
    assert.equal(getV12CorruptionResistance(sMax), 0.85);

    const r0 = settleV12CorruptionExposure(s0, 100, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: ENTERED_AT + 10_000 });
    const r7 = settleV12CorruptionExposure(s7, 100, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: ENTERED_AT + 10_000 });
    const r12 = settleV12CorruptionExposure(s12, 100, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: ENTERED_AT + 10_000 });
    const rMax = settleV12CorruptionExposure(sMax, 100, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: ENTERED_AT + 10_000 });

    assert.ok(r0.delta > r7.delta && r7.delta > r12.delta && r12.delta > rMax.delta);
    assert.ok(Math.abs(rMax.delta / r0.delta - (1 - 0.85) / (1 - 0.10)) < 1e-3);

    // Online vs offline growth rate matches for sub-cap delta
    const onSub = makePair(7);
    const offSub = makePair(7);
    const onOut = settleV12CorruptionExposure(onSub, 10, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: ENTERED_AT + 5_000 });
    const offOut = settleV12CorruptionExposure(offSub, 10, 'xii_m24_primordial_ultimate_altar', { isOffline: true, now: ENTERED_AT + 5_000 });
    assert.equal(onOut.delta, offOut.delta);

    // Offline final value capped at 60 & never triggers corruption_ending
    const offLong = makePair(12);
    offLong.volume12!.v12Corruption = 20;
    const offCapRes = calculateAndApplyOfflineProgress(offLong, MAX_OFFLINE_SECONDS, {
      windowStartAt: ENTERED_AT + 1_000,
      now: ENTERED_AT + 1_000 + MAX_OFFLINE_SECONDS * 1000,
    });
    assert.ok(offCapRes !== null);
    assert.ok((offLong.volume12?.v12Corruption ?? 0) <= V12_CORRUPTION_OFFLINE_CAP);
    assert.equal(offLong.volume12?.endingReached, 'none');
    assert.equal(offLong.volume12?.endingLocked, false);

    // Offline starting >= 60 stays exact (no increase and no decrease)
    const offHigh = makePair(12);
    offHigh.volume12!.v12Corruption = 78;
    const offHighRes = calculateAndApplyOfflineProgress(offHigh, 600, {
      windowStartAt: ENTERED_AT + 1_000,
      now: ENTERED_AT + 601_000,
    });
    assert.ok(offHighRes !== null);
    assert.equal(offHigh.volume12?.v12Corruption, 78);
    assert.equal(offHigh.volume12?.endingReached, 'none');

    // Online reaching 100 triggers irreversible corruption_ending and global read-only lock
    const onFatal = makePair(0);
    onFatal.volume12!.v12Corruption = 99;
    const fatalOut = settleV12CorruptionExposure(onFatal, 10, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: ENTERED_AT + 20_000 });
    assert.equal(fatalOut.endCorruption, V12_CORRUPTION_BAD_ENDING_THRESHOLD);
    assert.equal(fatalOut.terminalTriggered, true);
    assert.equal(fatalOut.terminalTransitioned, true);
    assert.equal(onFatal.volume12?.endingReached, 'corruption_ending');
    assert.equal(onFatal.volume12?.endingLocked, true);
    assert.equal(checkGlobalSaveWriteAccess(onFatal, ENTERED_AT + 25_000, '继续推进').allowed, false);
  });

  it('3A4-3-06 (P2-03 E19 / IMPL-C): legacy purifyV12CorruptionSafely 永久禁用，静心调息拒绝非法状态与零侵蚀并安全减蚀', () => {
    const s = create3A43State('净蚀输入校验');
    s.currentMapId = 'xii_m01_wan_hun_ferry';
    s.volume12!.v12Corruption = 42.5;
    const initNote = '初始净蚀记录';
    s.volume12!.lastActionNote = initNote;

    // Legacy unlimited purify rejects all calls (invalid & valid positive/0) without side effects
    for (const amt of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1, -0.01, 0, 20, 40]) {
      const res = purifyV12CorruptionSafely(s, amt, ENTERED_AT + 2_000);
      assert.equal(res.ok, false, `legacy purify amount=${String(amt)} must be rejected`);
      assert.equal(res.value, 42.5);
      assert.equal(s.volume12?.v12Corruption, 42.5);
      assert.equal(s.volume12?.lastActionNote, initNote);
    }

    // executeV12CalmBreath reduces by 15 cleanly and writes 600s cooldown
    const posRes = executeV12CalmBreath(s, ENTERED_AT + 4_000);
    assert.equal(posRes.ok, true);
    assert.equal(posRes.afterCorruption, 27.5);
    assert.equal(s.volume12?.v12Corruption, 27.5);
    assert.equal(s.volume12?.calmBreathReadyAtMs, ENTERED_AT + 604_000);

    // Zero corruption refuses without consuming cooldown
    const zeroState = create3A43State('零侵蚀静心');
    zeroState.currentMapId = 'xii_m01_wan_hun_ferry';
    zeroState.volume12!.v12Corruption = 0;
    zeroState.volume12!.calmBreathReadyAtMs = 0;
    const zeroRes = executeV12CalmBreath(zeroState, ENTERED_AT + 5_000);
    assert.equal(zeroRes.ok, false);
    assert.equal(zeroState.volume12?.calmBreathReadyAtMs, 0);

    // Locked corruption_ending state rejects purification
    s.currentMapId = 'xii_m24_primordial_ultimate_altar';
    s.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(s, 10, 'xii_m24_primordial_ultimate_altar', { isOffline: false, now: ENTERED_AT + 605_000 });
    assert.equal(s.volume12?.endingLocked, true);
    const lockedPurify = purifyV12CorruptionSafely(s, 40, ENTERED_AT + 606_000);
    assert.equal(lockedPurify.ok, false);
    assert.equal(executeV12CalmBreath(s, ENTERED_AT + 606_000).ok, false);
    assert.equal(s.volume12?.v12Corruption, 100);
  });

  it('3A4-3-07 (P2-02 UI): Volume12View 正确展示境界被动、功法先贤主动（非差值）、合并总抗蚀及 85% 上限并在突破后实时刷新', () => {
    const s = create3A43State('UI抗蚀拆分渲染');
    setTech(s, 'tech_immortal_sutra'); // active = 25%
    const htmlStage0 = renderVolume12Html(s);
    assert.ok(htmlStage0.includes('抗性 35%'));
    assert.ok(htmlStage0.includes('境界被动'));
    assert.ok(htmlStage0.includes('10%'));
    assert.ok(htmlStage0.includes('功法先贤主动'));
    assert.ok(htmlStage0.includes('25%'));
    assert.ok(htmlStage0.includes('合并总抗蚀'));
    assert.ok(htmlStage0.includes('35%'));
    assert.ok(htmlStage0.includes('上限 85%'));

    // Prepare full active slots (75%) + breakthrough to Jidao Deep (passive 70%, active+passive=145% -> capped 85%)
    setTech(s, 'tech_eternal_immortality');
    setTech(s, 'tech_tahua_free_method');
    s.volume12!.primordialResearch.plateauConsciousnessStudied = true;
    s.cultivationXp = 5e20;
    addItemToInventory(s, 'mat_v12_primordial_l2_sample', 50);
    testSetV12ResearchTrackProgress(s, 'consciousness', 100);
    testSetV12ResearchTrackProgress(s, 'primordial', 100);
    testSetV12ResearchTrackProgress(s, 'revival', 100);
    s.volume12!.daoTraceInsight = 150;
    s.volume12!.completedChannels = { soulRiver: true, emperorTomb: true, fourPoles: true };
    s.volume12!.tenFiendsDefeated = [...VOLUME12_TEN_FIEND_IDS];
    s.volume12!.anlanState.xiandiDefeated = true;
    s.volume12!.anlanState.jidaoDefeated = true;
    s.volume12!.anlanState.altarProtectorCleared = true;
    s.volume12!.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    for (const ancId of VOLUME12_ANCESTOR_BOSS_IDS) {
      s.volume12!.ancestorsTracker[ancId] = {
        suppressedCount: 1,
        revivalObservedCount: 0,
        permanentlyTerminated: false,
      };
      if (!s.defeatedBosses.includes(ancId)) s.defeatedBosses.push(ancId);
    }
    testPrepareV12AuthorityEvidenceUpTo(s, 'P10');
    s.volume12!.authorityLevel = 'P10';
    for (const mid of VOLUME12_ALL_MAP_IDS) {
      if (!s.unlockedMaps.includes(mid)) s.unlockedMaps.push(mid);
      if (!s.exploration.completedNodes.includes(mid)) s.exploration.completedNodes.push(mid);
    }
    const htmlXiandiCap = renderVolume12Html(s);
    assert.ok(htmlXiandiCap.includes('境界被动 <strong class="text-[#E2C896]">10%</strong>'));
    assert.ok(htmlXiandiCap.includes('功法先贤主动 <strong class="text-[#9FD6B9]">75%</strong>'));
    assert.ok(htmlXiandiCap.includes('合并总抗蚀 <strong class="text-[#E8E2D5]">85%</strong>'));

    // Perform real breakthrough from Jidao steady -> Jidao deep via attemptV12R29InternalBreakthrough
    s.volume12!.r29InternalTier = 10;
    s.volume12!.jidaoSubStage = 'steady';
    s.volume12!.r29StageId = 'r29_jidao_steady';
    const bRes = attemptV12R29InternalBreakthrough(s, ENTERED_AT + 9_000);
    assert.equal(bRes.ok, true, `breakthrough failed: ${bRes.message}`);
    assert.equal(s.volume12?.r29StageId, 'r29_jidao_deep');
    assert.equal(getV12PassiveRealmResistance(s), 0.70);
    assert.equal(getV12ActiveCorruptionResistance(s), 0.75);
    assert.equal(getV12CorruptionResistance(s), 0.85);

    const htmlDeepCap = renderVolume12Html(s);
    assert.ok(htmlDeepCap.includes('境界被动 <strong class="text-[#E2C896]">70%</strong>'), 'UI must show real 70% passive resistance');
    assert.ok(htmlDeepCap.includes('功法先贤主动 <strong class="text-[#9FD6B9]">75%</strong>'), 'UI must show real 75% active resistance (NEVER 85%-70%=15%)');
    assert.ok(htmlDeepCap.includes('合并总抗蚀 <strong class="text-[#E8E2D5]">85%</strong>'), 'UI must show capped 85% total resistance');
    assert.ok(htmlDeepCap.includes('已触达封顶'));
    assert.equal(htmlDeepCap.includes('功法先贤主动 <strong class="text-[#9FD6B9]">15%</strong>'), false);
  });

  it('3A4-3-R1-01 (R1-A): 非法非空 r29StageId 不得静默按缺失处理，合法 tier 也拒绝且 cloneVolume12State 安全归一', () => {
    // 1. Missing r29StageId (undefined / null / '') + valid tier -> legacy tier-only compatibility preserved
    for (const missingStageId of [undefined, null, '']) {
      const legacyCompat = resolveStructuredV12R29Stage({
        r29InternalTier: 5,
        r29StageId: missingStageId,
        jidaoSubStage: 'none',
      });
      assert.equal(legacyCompat.ok, true);
      assert.equal(legacyCompat.source, 'tier_only');
      assert.equal(legacyCompat.stageDef.id, 'r29_half_jidao_5');
      assert.equal(legacyCompat.stageDef.passiveCorruptionResist, 0.35);

      const sLegacy = create3A43State('旧档缺省stageId兼容');
      sLegacy.volume12!.r29InternalTier = 5;
      sLegacy.volume12!.r29StageId = missingStageId as never;
      sLegacy.volume12!.jidaoSubStage = 'none';
      assert.equal(getV12PassiveRealmResistance(sLegacy), 0.35);
    }

    // 2. Non-empty invalid r29StageId (with EITHER valid tier OR missing/invalid tier) -> ok: false, passive: 0, clone normalizes safely
    const invalidNonEmptyIds: unknown[] = ['invalid_stage_id', 'r29_jidao_fake', '   ', 123, { id: 'r29_jidao_deep' }];
    for (const badId of invalidNonEmptyIds) {
      // 2a. Valid tier + non-empty invalid r29StageId -> MUST fail safely (NOT tier_only!)
      const withValidTier = resolveStructuredV12R29Stage({
        r29InternalTier: 5,
        r29StageId: badId,
        jidaoSubStage: 'none',
      });
      assert.equal(withValidTier.ok, false, `badId=${String(badId)} with valid tier must fail`);
      assert.equal(withValidTier.source, 'invalid_stage_id_fallback');
      assert.equal(withValidTier.stageDef.id, 'r29_xiandi_internal');

      const sValidTierBadId = create3A43State('合法tier+非法stageId');
      sValidTierBadId.volume12!.r29InternalTier = 5;
      sValidTierBadId.volume12!.r29StageId = badId as never;
      sValidTierBadId.volume12!.jidaoSubStage = 'none';

      assert.equal(resolveV12CanonicalStageDef(sValidTierBadId).resolutionOk, false);
      assert.equal(getV12PassiveRealmResistance(sValidTierBadId), 0);

      // cloneVolume12State MUST safely normalize without granting tier-5 passive resistance
      const cloned = cloneVolume12State(sValidTierBadId.volume12);
      assert.equal(cloned.r29InternalTier, 0);
      assert.equal(cloned.r29StageId, 'r29_xiandi_internal');
      assert.equal(cloned.jidaoSubStage, 'none');
      sValidTierBadId.volume12 = cloned;
      assert.equal(getV12PassiveRealmResistance(sValidTierBadId), 0.10);

      // 2b. Missing tier + non-empty invalid r29StageId -> invalid_stage_id_fallback, passive: 0
      const withMissingTier = resolveStructuredV12R29Stage({
        r29InternalTier: undefined,
        r29StageId: badId,
        jidaoSubStage: 'deep',
      });
      assert.equal(withMissingTier.ok, false);
      assert.equal(withMissingTier.source, 'invalid_stage_id_fallback');
    }
  });

  it('3A4-3-R1-02 (R1-B): advanceGame 在线真实生产入口与 calculateAndApplyOfflineProgress 离线入口单位时间侵蚀增长一致', () => {
    const regimes: Array<{ label: string; order: number; addActiveSutra: boolean; expectedResist: number }> = [
      { label: '仙帝锚点_order0', order: 0, addActiveSutra: false, expectedResist: 0.10 },
      { label: '半步祭道中阶_order5', order: 5, addActiveSutra: false, expectedResist: 0.35 },
      { label: '半步祭道九重_order9', order: 9, addActiveSutra: false, expectedResist: 0.55 },
      { label: '祭道深耕_order12', order: 12, addActiveSutra: false, expectedResist: 0.70 },
      { label: '主动叠加封顶_0.85', order: 12, addActiveSutra: true, expectedResist: 0.85 },
    ];

    const WINDOW_START = ENTERED_AT + 1_000;
    const DURATION_SEC = 60;
    const WINDOW_END = WINDOW_START + DURATION_SEC * 1_000;
    const MAP_ID = 'xii_m24_primordial_ultimate_altar';

    const onlineDeltas: number[] = [];
    const offlineDeltas: number[] = [];

    for (const reg of regimes) {
      const setupActor = (tag: string): GameState => {
        const st = create3A43State(`${reg.label}_${tag}`, ENTERED_AT);
        const stage = VOLUME12_R29_CANONICAL_STAGES[reg.order];
        st.volume12!.r29InternalTier = stage.tier;
        st.volume12!.r29StageId = stage.id;
        st.volume12!.jidaoSubStage = stage.jidaoSubStage;
        st.currentMapId = MAP_ID;
        st.activity = { type: 'idle' };
        st.volume12!.v12Corruption = 10;
        st.volume12!.v12CorruptionLastSettledAt = null;
        st.volume12!.v12CorruptionLastSettledSource = null;
        st.lastSavedAt = WINDOW_START;
        if (reg.addActiveSutra) {
          setTech(st, 'tech_immortal_sutra');
        }
        assert.equal(getV12CorruptionResistance(st), reg.expectedResist);
        return st;
      };

      const onState = setupActor('online');
      const offState = setupActor('offline');

      // Online production entry: advanceGame for 60s (120 steps * 0.5s wall-clock step at 1x speed)
      for (let step = 0; step < 120; step += 1) {
        const stepNow = WINDOW_START + (step + 1) * 500;
        const ev = advanceGame(onState, 0.5, {
          now: stepNow,
          speedMultiplier: 1,
          rng: () => 0.5,
        });
        assert.equal(ev.terminalTriggered, false);
      }

      // Offline production entry: calculateAndApplyOfflineProgress for exact 60s window
      const offReport = calculateAndApplyOfflineProgress(offState, DURATION_SEC, {
        windowStartAt: WINDOW_START,
        now: WINDOW_END,
        rng: () => 0.5,
      });
      assert.ok(offReport !== null);

      const onEnd = onState.volume12!.v12Corruption;
      const offEnd = offState.volume12!.v12Corruption;
      assert.ok(onEnd < V12_CORRUPTION_OFFLINE_CAP && offEnd < V12_CORRUPTION_OFFLINE_CAP);
      assert.equal(onState.volume12?.endingReached, 'none');
      assert.equal(offState.volume12?.endingReached, 'none');
      assert.equal(onState.volume12?.v12CorruptionLastSettledAt, WINDOW_END);
      assert.equal(offState.volume12?.v12CorruptionLastSettledAt, WINDOW_END);
      assert.equal(onState.volume12?.v12CorruptionLastSettledSource, 'online');
      assert.equal(offState.volume12?.v12CorruptionLastSettledSource, 'offline');

      const onDelta = Number((onEnd - 10).toFixed(4));
      const offDelta = Number((offEnd - 10).toFixed(4));
      assert.ok(onDelta > 0 && offDelta > 0);

      // Per-second rate equivalence (difference strictly bounded by multi-substep 0.2s toFixed(4) rounding <= 0.025)
      const onRate = onDelta / DURATION_SEC;
      const offRate = offDelta / DURATION_SEC;
      assert.ok(
        Math.abs(onDelta - offDelta) <= 0.025,
        `${reg.label}: online delta=${onDelta}, offline delta=${offDelta}`
      );
      assert.ok(
        Math.abs(onRate - offRate) / offRate < 0.005,
        `${reg.label}: online rate=${onRate}, offline rate=${offRate}`
      );

      onlineDeltas.push(onDelta);
      offlineDeltas.push(offDelta);
    }

    // Monotonic resistance attenuation across both production paths & exact (1 - R)/(1 - 0.10) ratio
    for (let i = 1; i < regimes.length; i += 1) {
      assert.ok(onlineDeltas[i] < onlineDeltas[i - 1]);
      assert.ok(offlineDeltas[i] < offlineDeltas[i - 1]);
      const expectedRatio = (1 - regimes[i].expectedResist) / (1 - regimes[0].expectedResist);
      assert.ok(Math.abs(onlineDeltas[i] / onlineDeltas[0] - expectedRatio) < 0.005);
      assert.ok(Math.abs(offlineDeltas[i] / offlineDeltas[0] - expectedRatio) < 0.001);
    }
  });
});





