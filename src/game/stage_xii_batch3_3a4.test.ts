import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { VOLUME12_ALL_MAP_IDS, VOLUME12_ANCESTOR_BOSS_IDS, VOLUME12_MAPS, VOLUME12_SAGE_MARK_LABELS, VOLUME12_TEN_FIEND_IDS } from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { applyDarkErosion, purifyDarkErosion } from './systems/darkErosionSystem';
import { advanceGame, startCraftingActivity, startCultivatingActivity, startGatheringActivity, stopActivity, tickGame } from './systems/engine';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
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
  trySaveGameToSlot,
} from './systems/saveSystem';
import { settleV11CorruptionExposure, purifyV11Corruption } from './systems/v11CorruptionSystem';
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
  getDeterministicStateNow,
  purifyV12CorruptionSafely,
  reconcileV12AuthorityProgress,
  resolveV12AuthoritativeEndingState,
  resolveVerifiedV12AuthorityEvidence,
  resolveVolume12Ending,
  settleV12CorruptionExposure,
  triggerAltarFinalBattle,
  V12_CORRUPTION_BAD_ENDING_THRESHOLD,
  V12_CORRUPTION_OFFLINE_CAP,
  validateV12BadEndingEvidence,
} from './systems/volume12System';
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
