import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { REALMS } from './data/realms';
import {
  VOLUME12_ANCESTOR_BOSS_CATEGORY,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_MIN,
  VOLUME12_HALF_JIDAO_MAX_LAYER,
  VOLUME12_JIDAO_SUB_STAGES,
  VOLUME12_MAPS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_R29_INTERNAL_TIERS,
  VOLUME12_RESEARCH_PCT_MAX,
  VOLUME12_RESEARCH_PCT_MIN,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
} from './data/volume12WorldData';
import { MONSTERS } from './data/maps';
import { ALL_BOSS_CATEGORIES } from './systems/bossCategorySystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  canUpgradeV12Ending,
  cloneVolume12State,
  createDefaultVolume12State,
  createV11BaselineSnapshotCompatibility,
  enterVolume12,
  getCanonicalV12R29StageInfo,
  getJidaoSubStagesBaseline,
  isV12EndingIrreversible,
  isValidV12AuthorityLevel,
  normalizeV12AuthorityLevel,
  normalizeV12DaoTraceInsight,
  normalizeV12ResearchPct,
  resolveV12R29StageFromStructuredInput,
  resolveVolume12BossCategory,
  setV12AuthorityLevel,
  validateHalfStepJidaoLayer,
  validateV12AuthorityLevel,
  validateV12DaoTraceInsight,
  validateV12R29StageTransition,
  validateV12ResearchPct,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testSetV12AuthorityLevel,
  testSetV12DaoTraceInsight as setV12DaoTraceInsight,
  testSetV12ResearchTrackProgress as setV12ResearchTrackProgress,
} from './testHelpers/v12TestHelpers';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  return mockStorage;
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createPreparedV12Tester(name = '基石审计者') {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.copper = 1234567;
  state.cultivationXp = 9.9e15;
  state.currentHp = 1e24;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  enterVolume12(state);
  return state;
}

describe('Stage XII-REALM-IMPLEMENT-01-B1: Foundation Data Layer & R29 Internal Structure', () => {
  it('B1-TEST-01: Preserves REALMS.length === 30 and maintains realmIndex === 29 across all R29 internal stages', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(REALMS[29].id, 'ascend_immortal_emperor');
    assert.equal(ALL_BOSS_CATEGORIES.length, 10);
    assert.equal(Object.keys(VOLUME12_MAPS).length, 28);

    const state = createPreparedV12Tester('三十境守护');
    for (const stage of VOLUME12_R29_CANONICAL_STAGES) {
      state.volume12!.r29InternalTier = stage.tier;
      state.volume12!.jidaoSubStage = stage.jidaoSubStage;
      state.volume12!.r29StageId = stage.id;

      const resolved = getCanonicalV12R29StageInfo(state);
      assert.equal(resolved.baseRealmIndex, 29);
      assert.equal(resolved.id, stage.id);
      assert.equal(state.realmIndex, 29, `Stage ${stage.id} must NEVER mutate base realmIndex 29`);
    }
  });

  it('B1-TEST-02: Enforces Xiandi internal substages, Half-step Jidao 1..9 boundary (NO 10th), and 3 distinct Jidao substages with strict one-way order', () => {
    // 1. Xiandi internal substages map cleanly within tier 0 to half-step Jidao 1
    assert.equal(VOLUME12_XIANDI_INTERNAL_SUBSTAGES.length, 3);
    assert.equal(VOLUME12_XIANDI_INTERNAL_SUBSTAGES[0].parentTier, 0);
    assert.equal(VOLUME12_XIANDI_INTERNAL_SUBSTAGES[2].leadsToStageId, 'r29_half_jidao_1');

    // 2. Half-step Jidao strictly bounded 1..9 (rejects 0, 10, -1, non-integer)
    assert.equal(VOLUME12_HALF_JIDAO_MAX_LAYER, 9);
    for (let layer = 1; layer <= 9; layer += 1) {
      assert.equal(validateHalfStepJidaoLayer(layer).ok, true);
    }
    assert.equal(validateHalfStepJidaoLayer(0).ok, false);
    assert.equal(validateHalfStepJidaoLayer(10).ok, false);
    assert.equal(validateHalfStepJidaoLayer(-1).ok, false);
    assert.equal(validateHalfStepJidaoLayer(1.5).ok, false);
    assert.equal(
      VOLUME12_R29_CANONICAL_STAGES.filter((s) => s.phaseCategory === 'half_step_jidao').length,
      9
    );

    // 3. Jidao 3 substages strictly separate (initial/steady/deep), NEVER collapsed into 1 stage
    const jidaoSubs = getJidaoSubStagesBaseline();
    assert.equal(jidaoSubs.length, 3);
    assert.deepEqual(
      jidaoSubs.map((s) => s.id),
      ['initial', 'steady', 'deep']
    );
    assert.deepEqual(
      jidaoSubs.map((s) => s.label),
      ['祭道初成', '祭道稳固', '祭道深耕']
    );
    assert.equal(VOLUME12_JIDAO_SUB_STAGES[0].nextSubStage, 'steady');
    assert.equal(VOLUME12_JIDAO_SUB_STAGES[1].nextSubStage, 'deep');
    assert.equal(VOLUME12_JIDAO_SUB_STAGES[2].nextSubStage, null);

    // 4. Strict monotonic one-way stage ordering
    for (let i = 0; i < VOLUME12_R29_CANONICAL_STAGES.length - 1; i += 1) {
      const cur = VOLUME12_R29_CANONICAL_STAGES[i];
      const next = VOLUME12_R29_CANONICAL_STAGES[i + 1];
      assert.equal(validateV12R29StageTransition(cur.id, next.id).ok, true);
      assert.equal(validateV12R29StageTransition(next.id, cur.id).ok, false, 'Must reject downgrade');
    }
    // Reject skipping steps
    assert.equal(
      validateV12R29StageTransition('r29_xiandi_internal', 'r29_jidao_initial').ok,
      false
    );
    assert.equal(
      validateV12R29StageTransition('r29_jidao_initial', 'r29_jidao_deep').ok,
      false
    );

    // 5. Structured field supremacy: displayLabel CANNOT spoof real breakthrough state
    const spoofed = resolveV12R29StageFromStructuredInput({
      r29InternalTier: 0,
      jidaoSubStage: 'none',
      displayLabel: '祭道深耕',
    });
    assert.equal(spoofed.id, 'r29_xiandi_internal');
    assert.equal(spoofed.phaseCategory, 'xiandi_internal');

    // 6. Legacy placeholder table stays isolated (never uses 2560.0 placeholder); Batch 2 calibrated canonical 300.0x applies
    assert.equal(VOLUME12_R29_INTERNAL_TIERS.length, 11);
    for (const entry of VOLUME12_R29_INTERNAL_TIERS) {
      assert.equal(entry.isPlaceholderMultiplier, true);
      assert.equal(entry.multiplierStatus, 'placeholder_pending_batch2');
    }
    const baseState = createPreparedV12Tester('倍率隔离');
    const statsTier0 = computeDerivedStats(baseState);
    baseState.volume12!.r29InternalTier = 10;
    baseState.volume12!.jidaoSubStage = 'deep';
    baseState.volume12!.r29StageId = 'r29_jidao_deep';
    const statsTier10 = computeDerivedStats(baseState);
    assert.equal(statsTier10.v12Breakdown?.mRealm, 300);
    assert.notEqual(statsTier10.v12Breakdown?.mRealm, 2560.0);
    assert.ok(statsTier10.atk >= Math.floor(statsTier0.atk * 299));
  });

  it('B1-TEST-03: Validates daoTraceInsight (0..150), 3 research tracks (0..100), and P0..P10 authority bounds', () => {
    const state = createPreparedV12Tester('边界核验');

    // daoTraceInsight valid bounds [0, 150]
    assert.equal(VOLUME12_DAO_TRACE_MIN, 0);
    assert.equal(VOLUME12_DAO_TRACE_MAX, 150);
    assert.equal(validateV12DaoTraceInsight(0).ok, true);
    assert.equal(validateV12DaoTraceInsight(150).ok, true);
    assert.equal(setV12DaoTraceInsight(state, 0).ok, true);
    assert.equal(state.volume12?.daoTraceInsight, 0);
    assert.equal(setV12DaoTraceInsight(state, 150).ok, true);
    assert.equal(state.volume12?.daoTraceInsight, 150);

    // daoTraceInsight invalid bounds rejected without mutating valid value
    for (const bad of [-1, 151, Number.NaN, Number.POSITIVE_INFINITY, '10' as unknown]) {
      assert.equal(validateV12DaoTraceInsight(bad).ok, false);
      const res = setV12DaoTraceInsight(state, bad);
      assert.equal(res.ok, false);
      assert.equal(state.volume12?.daoTraceInsight, 150);
    }
    assert.equal(normalizeV12DaoTraceInsight(-99), 0);
    assert.equal(normalizeV12DaoTraceInsight(999), 150);
    assert.equal(normalizeV12DaoTraceInsight(Number.NaN), 0);

    // 3 research progress gauges valid [0, 100] & invalid rejected
    assert.equal(VOLUME12_RESEARCH_PCT_MIN, 0);
    assert.equal(VOLUME12_RESEARCH_PCT_MAX, 100);
    for (const track of ['consciousness', 'primordial', 'revival'] as const) {
      assert.equal(setV12ResearchTrackProgress(state, track, 0).ok, true);
      assert.equal(setV12ResearchTrackProgress(state, track, 100).ok, true);
      for (const badPct of [-0.01, 100.01, Number.NaN, Number.NEGATIVE_INFINITY]) {
        assert.equal(validateV12ResearchPct(badPct).ok, false);
        assert.equal(setV12ResearchTrackProgress(state, track, badPct).ok, false);
      }
    }
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 100);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 100);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);
    assert.equal(normalizeV12ResearchPct(-5), 0);
    assert.equal(normalizeV12ResearchPct(150), 100);
    assert.equal(normalizeV12ResearchPct(Number.NaN), 0);

    // P0..P10 authority bounds (production setV12AuthorityLevel locked; fixture uses testSetV12AuthorityLevel)
    assert.equal(VOLUME12_AUTHORITY_LEVELS.length, 11);
    assert.equal(setV12AuthorityLevel(state, 'P5').ok, false);
    for (const lvl of VOLUME12_AUTHORITY_LEVELS) {
      assert.equal(isValidV12AuthorityLevel(lvl), true);
      assert.equal(validateV12AuthorityLevel(lvl).ok, true);
      assert.equal(testSetV12AuthorityLevel(state, lvl).ok, true);
      assert.equal(state.volume12?.authorityLevel, lvl);
    }
    for (const badAuth of ['P11', 'P-1', 'admin', '', null, 10]) {
      assert.equal(isValidV12AuthorityLevel(badAuth), false);
      assert.equal(validateV12AuthorityLevel(badAuth).ok, false);
      assert.equal(testSetV12AuthorityLevel(state, badAuth).ok, false);
      assert.equal(normalizeV12AuthorityLevel(badAuth), 'P0');
      assert.equal(state.volume12?.authorityLevel, 'P10');
    }
  });

  it('B1-TEST-04: Guarantees Schema 9 legacy save compatibility without altering realm/stats or auto-granting endings/research/authority', () => {
    installMockStorage();
    const state = createPreparedV12Tester('旧Schema9');
    state.aboveHeavens!.xiExploreStatBonuses = { atk: 12345, def: 6789, maxHp: 99999 };
    const beforeStats = computeDerivedStats(state);

    // Strip all newly introduced Batch 1 fields from serialized JSON to simulate pre-B1 Schema 9 save
    const rawObj = JSON.parse(serializeGameStateToJson(state));
    assert.ok(rawObj.volume12);
    delete rawObj.volume12.r29StageId;
    delete rawObj.volume12.xiandiInternalSubStage;
    delete rawObj.volume12.jidaoSubStage;
    delete rawObj.volume12.daoTraceInsight;
    delete rawObj.volume12.daoTraceSourcesRecorded;
    delete rawObj.volume12.authorityLevel;
    delete rawObj.volume12.researchProgress;
    delete rawObj.volume12.endingHistory;
    delete rawObj.volume12.endingLocked;
    delete rawObj.volume12.badEndingLockedReason;
    delete rawObj.volume12.copperCoffinLordUnlockMode;
    delete rawObj.volume12.v11BaselineSnapshot;
    delete rawObj.volume12.v12BossCategoryKills;
    delete rawObj.volume12.altarFinalBattle.tenAncestorsDefeatedInFinal;
    delete rawObj.volume12.altarFinalBattle.playerDeliveredFinalShatter;

    const loaded = parseSaveJson(JSON.stringify(rawObj), Date.now());
    assert.ok(loaded, 'Legacy Schema 9 save missing Batch 1 fields must load cleanly');
    assert.equal(loaded.modConfig.installedMods.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);

    // Original player state strictly preserved
    assert.equal(loaded.realmIndex, 29);
    assert.equal(loaded.copper, 1234567);
    assert.equal(loaded.cultivationXp, 9.9e15);
    const afterStats = computeDerivedStats(loaded);
    assert.equal(afterStats.atk, beforeStats.atk);
    assert.equal(afterStats.def, beforeStats.def);
    assert.equal(afterStats.maxHp, beforeStats.maxHp);

    // V11 data preserved once without duplication
    assert.deepEqual(loaded.aboveHeavens?.xiExploreStatBonuses, {
      atk: 12345,
      def: 6789,
      maxHp: 99999,
    });

    // Safe defaults populated; NO auto-granted research/ending/authority/Jidao misclassification
    assert.equal(loaded.volume12?.r29InternalTier, 0);
    assert.equal(loaded.volume12?.r29StageId, 'r29_xiandi_internal');
    assert.equal(loaded.volume12?.jidaoSubStage, 'none');
    assert.equal(loaded.volume12?.xiandiInternalSubStage, 'entry');
    assert.equal(loaded.volume12?.daoTraceInsight, 0);
    assert.equal(loaded.volume12?.authorityLevel, 'P0');
    assert.deepEqual(loaded.volume12?.researchProgress, {
      consciousnessPct: 0,
      primordialPct: 0,
      revivalPct: 0,
    });
    assert.equal(loaded.volume12?.endingReached, 'none');
    assert.equal(loaded.volume12?.endingLocked, false);
    assert.equal(loaded.volume12?.copperCoffinLordPrereqUnlocked, false);
  });

  it('B1-TEST-05: Supports JSON, WDCS1, 6-slot storage & Mod toggle roundtrip with populated Batch 1 fields and corrupt sanitization', () => {
    installMockStorage();
    const state = createPreparedV12Tester('双向往返');
    state.volume12!.r29InternalTier = 10;
    state.volume12!.jidaoSubStage = 'steady';
    state.volume12!.r29StageId = 'r29_jidao_steady';
    state.volume12!.xiandiInternalSubStage = 'peak';
    setV12DaoTraceInsight(state, 132);
    setV12ResearchTrackProgress(state, 'consciousness', 88);
    setV12ResearchTrackProgress(state, 'primordial', 79);
    setV12ResearchTrackProgress(state, 'revival', 91);
    state.volume12!.researchProgress!.lockedBeforeJidaoPctFloor = 79;
    testPrepareV12AuthorityEvidenceUpTo(state, 'P9', { preserveExistingResearchAndDao: true });
    testSetV12AuthorityLevel(state, 'P9');
    state.volume12!.v11BaselineSnapshot = createV11BaselineSnapshotCompatibility(
      state,
      1000,
      500,
      2000
    );
    state.volume12!.v12BossCategoryKills = { v12_ancestor: 4 };

    // 1. WDCS1 encrypted export/import roundtrip
    const token = exportEncryptedSave(state, Date.now());
    const imported = importEncryptedSave(token, Date.now());
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.realmIndex, 29);
      assert.equal(imported.state.volume12?.r29StageId, 'r29_jidao_steady');
      assert.equal(imported.state.volume12?.jidaoSubStage, 'steady');
      assert.equal(imported.state.volume12?.daoTraceInsight, 132);
      assert.equal(imported.state.volume12?.authorityLevel, 'P9');
      assert.equal(imported.state.volume12?.researchProgress?.consciousnessPct, 88);
      assert.equal(imported.state.volume12?.researchProgress?.lockedBeforeJidaoPctFloor, 79);
      assert.equal(imported.state.volume12?.v11BaselineSnapshot?.fixedAtkDelta, 1000);
      assert.equal(imported.state.volume12?.v12BossCategoryKills?.v12_ancestor, 4);
    }

    // 2. Slot save/load + Mod toggle OFF/ON preservation
    assert.equal(trySaveGameToSlot('slot_2', state, { now: Date.now() }).ok, true);
    const slotLoaded = loadSaveSlot('slot_2', Date.now());
    assert.equal(slotLoaded.ok, true);
    if (slotLoaded.ok) {
      assert.equal(toggleModPack(slotLoaded.state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
      assert.equal(slotLoaded.state.volume12, undefined);
      const reactivated: typeof state = slotLoaded.state;
      assert.equal(toggleModPack(reactivated, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
      assert.equal((reactivated.volume12 as typeof state.volume12)?.daoTraceInsight, 132);
      assert.equal((reactivated.volume12 as typeof state.volume12)?.jidaoSubStage, 'steady');
    }

    // 3. Corrupted payload sanitization: spoofed jidaoSubStage on tier < 10 gets wiped to 'none'
    const sanitized = cloneVolume12State({
      ...createDefaultVolume12State(),
      r29InternalTier: 3,
      r29StageId: 'r29_half_jidao_3',
      jidaoSubStage: 'deep',
      daoTraceInsight: 9999,
      authorityLevel: 'P99' as never,
      researchProgress: {
        consciousnessPct: 500,
        primordialPct: -20,
        revivalPct: Number.NaN,
      },
    });
    assert.equal(sanitized.jidaoSubStage, 'none');
    assert.equal(sanitized.r29StageId, 'r29_half_jidao_3');
    assert.equal(sanitized.daoTraceInsight, 150);
    assert.equal(sanitized.authorityLevel, 'P0');
    assert.deepEqual(sanitized.researchProgress, {
      consciousnessPct: 100,
      primordialPct: 0,
      revivalPct: 0,
    });
  });

  it('B1-TEST-06: Verifies Rule 3 (v12_ancestor), Rule 4 (Copper Coffin OR mode), and Rule 5 (ending upgrade rules)', () => {
    // Rule 3: Ten Ancestors resolve to isolated v12_ancestor type without touching base bossCategorySystem
    for (const ancestorId of VOLUME12_ANCESTOR_BOSS_IDS) {
      const m = MONSTERS[ancestorId];
      assert.ok(m, `Missing ancestor monster ${ancestorId}`);
      assert.equal(resolveVolume12BossCategory(m), VOLUME12_ANCESTOR_BOSS_CATEGORY);
    }

    // Rule 4: Default unlock mode compatibility present without auto-unlocking
    const defState = createDefaultVolume12State();
    assert.equal(defState.copperCoffinLordUnlockMode, 'or_beyond_jidao_or_v12_true_ending');
    assert.equal(defState.copperCoffinLordPrereqUnlocked, false);

    // Rule 5: seal_darkness -> shatter_origin allowed; shatter_origin & corruption_ending irreversible
    assert.equal(canUpgradeV12Ending('none', 'seal_darkness').ok, true);
    assert.equal(canUpgradeV12Ending('seal_darkness', 'shatter_origin').ok, true);
    assert.equal(canUpgradeV12Ending('seal_darkness', 'corruption_ending').ok, false);
    assert.equal(isV12EndingIrreversible('seal_darkness'), false);
    assert.equal(isV12EndingIrreversible('shatter_origin'), true);
    assert.equal(isV12EndingIrreversible('corruption_ending'), true);
    assert.equal(isV12EndingIrreversible('fall_ominous'), true);
    assert.equal(canUpgradeV12Ending('shatter_origin', 'seal_darkness').ok, false);
    assert.equal(canUpgradeV12Ending('corruption_ending', 'shatter_origin').ok, false);
  });
});
