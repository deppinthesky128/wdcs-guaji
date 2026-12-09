import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { REALMS } from './data/realms';
import {
  resolveVerifiedV12AnlanState,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import {
  snapshotModSaveBucket,
  toggleModPack,
} from './systems/characterAppearanceSystem';
import {
  migrateGameStateModSchema,
  migrateModSaveBucket,
} from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  checkV12R29InternalBreakthrough,
  enterVolume12,
  evaluateV12PanelMultipliers,
  evaluateV12SysMultiplier,
} from './systems/volume12System';
import {
  testSetV12DaoTraceInsight as setV12DaoTraceInsight,
  testSetV12ResearchTrackProgress as setV12ResearchTrackProgress,
} from './testHelpers/v12TestHelpers';
import { GameState } from './types';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): Map<string, string> {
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
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

afterEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocalStorage,
    configurable: true,
    writable: true,
  });
});

function createPreparedR29V12Actor(name = 'H02测试者'): GameState {
  const s = createInitialGameState(name, { now: Date.now() });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  s.level = 300;
  s.spiritRoot.awakened = true;
  s.baseAttributes.strength = 600;
  s.baseAttributes.boneRoot = 550;
  s.copper = 1e14;
  s.cultivationXp = 1e22;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  grantPlotFlag(s, 'flag_v11_local_seal_verified');
  grantPlotFlag(s, 'flag_v11_above_heavens_coords');
  syncUnlockedMaps(s);
  assert.equal(enterVolume12(s, 1000).ok, true);
  return s;
}

describe('Stage XII-REALM-HARDEN-02: NEW-AUD3-01 Mod Migration defeatedBosses Evidence Fix', () => {
  it('H02-01: reproduces & fixes NEW-AUD3-01 (defeatedBosses-only Anlan state preserved across Mod OFF->ON without forging)', () => {
    const state = createPreparedR29V12Actor('仅Boss实证');
    // Populate authoritative defeatedBosses WITHOUT flag_v12_anlan_* plotFlags
    state.defeatedBosses = [
      'v12_boss_anlan_xiandi',
      'v12_boss_anlan_jidao',
      'v12_boss_anlan_altar_protector',
    ];
    state.volume12!.anlanState = {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    };

    // Mod OFF -> ON (exact AUDIT-03 reproduction entry point)
    assert.equal(toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(state.volume12 === undefined, true);
    // Authoritative defeatedBosses unchanged on base GameState
    assert.deepEqual(state.defeatedBosses, [
      'v12_boss_anlan_xiandi',
      'v12_boss_anlan_jidao',
      'v12_boss_anlan_altar_protector',
    ]);

    assert.equal(toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.deepEqual(state.volume12?.anlanState, {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    });
    assert.ok(Math.abs(evaluateV12SysMultiplier(state).components.anlan - 0.11) < 1e-9);

    // Calling migrateModSaveBucket WITHOUT defeatedBosses evidence MUST remain fail-closed
    const dormant = snapshotModSaveBucket(state, 'perfect_zhetian');
    const migratedNoEvidence = migrateModSaveBucket(dormant);
    assert.equal(migratedNoEvidence.volume12?.anlanState.xiandiDefeated, false);
    assert.equal(migratedNoEvidence.volume12?.anlanState.enteredMist, false);
    assert.equal(migratedNoEvidence.volume12?.anlanState.jidaoDefeated, false);
    assert.equal(migratedNoEvidence.volume12?.anlanState.darkMarkObtained, false);
    assert.equal(migratedNoEvidence.volume12?.anlanState.altarProtectorCleared, false);
  });

  it('H02-02: independently verifies xiandiDefeated, jidaoDefeated, altarProtectorCleared & prerequisite booleans across all 6 evidence combinations', () => {
    type CaseSpec = {
      key: 'xiandiDefeated' | 'jidaoDefeated' | 'altarProtectorCleared';
      flagId: string;
      bossId: string;
      linkedBool?: 'enteredMist' | 'darkMarkObtained';
      linkedFlag?: string;
    };

    const specs: CaseSpec[] = [
      {
        key: 'xiandiDefeated',
        flagId: 'flag_v12_anlan_p1_defeated',
        bossId: 'v12_boss_anlan_xiandi',
        linkedBool: 'enteredMist',
        linkedFlag: 'flag_v12_anlan_entered_mist',
      },
      {
        key: 'jidaoDefeated',
        flagId: 'flag_v12_jidao_anlan_defeated',
        bossId: 'v12_boss_anlan_jidao',
        linkedBool: 'darkMarkObtained',
        linkedFlag: 'flag_v12_anlan_dark_mark',
      },
      {
        key: 'altarProtectorCleared',
        flagId: 'flag_v12_altar_anlan_cleared',
        bossId: 'v12_boss_anlan_altar_protector',
      },
    ];

    for (const spec of specs) {
      for (const mode of ['flag_only', 'boss_only', 'both', 'neither', 'false_with_evidence', 'main_true_linked_false'] as const) {
        const s = createPreparedR29V12Actor(`ind_${spec.key}_${mode}`);
        // Set all booleans true in positive/negative modes except false_with_evidence / main_true_linked_false
        const val = mode !== 'false_with_evidence';
        s.volume12!.anlanState[spec.key] = val;
        if (spec.linkedBool) {
          s.volume12!.anlanState[spec.linkedBool] = mode === 'main_true_linked_false' ? false : val;
        }
        if (mode === 'flag_only' || mode === 'both' || mode === 'false_with_evidence') {
          grantPlotFlag(s, spec.flagId);
          if (spec.linkedFlag) grantPlotFlag(s, spec.linkedFlag);
        }
        if (mode === 'boss_only' || mode === 'both' || mode === 'false_with_evidence' || mode === 'main_true_linked_false') {
          s.defeatedBosses.push(spec.bossId);
        }

        // Toggle Mod OFF -> ON
        assert.equal(toggleModPack(s, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
        assert.equal(toggleModPack(s, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);

        const after = s.volume12!.anlanState;
        const expectedMain = mode === 'flag_only' || mode === 'boss_only' || mode === 'both' || mode === 'main_true_linked_false';
        assert.equal(after[spec.key], expectedMain, `${spec.key} failed on mode=${mode}`);

        if (spec.linkedBool) {
          const expectedLinked = mode === 'flag_only' || mode === 'boss_only' || mode === 'both';
          assert.equal(after[spec.linkedBool], expectedLinked, `${spec.linkedBool} failed on mode=${mode}`);
        }

        // Ensure sibling Anlan milestones NEVER leaked to true!
        for (const other of specs) {
          if (other.key !== spec.key) {
            assert.equal(after[other.key], false, `Sibling ${other.key} leaked true while testing ${spec.key} (${mode})`);
          }
        }
      }
    }
  });

  it('H02-03: handles mixed forged/valid states, repeated Mod toggles, Save/Load/WDCS1 roundtrip, Mod lock preservation, and R00..R29 pre-V12 parity', () => {
    installMockStorage();

    // 1. Mixed state: only xiandiDefeated has boss kill evidence; jidaoDefeated & altarProtectorCleared are forged true
    const mixed = createPreparedR29V12Actor('混合实证');
    mixed.defeatedBosses = ['v12_boss_anlan_xiandi'];
    mixed.volume12!.anlanState = {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    };
    assert.equal(toggleModPack(mixed, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(toggleModPack(mixed, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.deepEqual(mixed.volume12?.anlanState, {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: false,
      darkMarkObtained: false,
      altarProtectorCleared: false,
    });
    assert.ok(Math.abs(evaluateV12SysMultiplier(mixed).components.anlan - 0.03) < 1e-9);

    // 2. Repeated OFF->ON->OFF->ON->OFF->ON + Save/Load + WDCS1 roundtrip with Mod OFF & ON
    const fullBoss = createPreparedR29V12Actor('多次往返');
    fullBoss.defeatedBosses = [
      'v12_boss_anlan_xiandi',
      'v12_boss_anlan_jidao',
      'v12_boss_anlan_altar_protector',
    ];
    fullBoss.volume12!.anlanState = {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    };
    const initialStats = computeDerivedStats(fullBoss);
    const initialMults = evaluateV12PanelMultipliers(fullBoss);

    for (let cycle = 0; cycle < 3; cycle += 1) {
      assert.equal(toggleModPack(fullBoss, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
      // Save while Mod is dormant -> load -> migrateGameStateModSchema preserves bucket cleanly
      assert.equal(trySaveGameToSlot('slot_2', fullBoss, { now: Date.now() }).ok, true);
      const loadedDormant = loadSaveSlot('slot_2', Date.now());
      assert.equal(loadedDormant.ok, true);
      if (!loadedDormant.ok) throw new Error('Expected dormant slot load ok');
      migrateGameStateModSchema(loadedDormant.state);
      assert.equal(
        loadedDormant.state.modSaves?.perfect_zhetian?.volume12?.anlanState.jidaoDefeated,
        true
      );

      // Re-enable Mod on loaded state
      assert.equal(toggleModPack(loadedDormant.state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
      assert.equal(loadedDormant.state.volume12?.anlanState.xiandiDefeated, true);
      assert.equal(loadedDormant.state.volume12?.anlanState.jidaoDefeated, true);
      assert.equal(loadedDormant.state.volume12?.anlanState.altarProtectorCleared, true);

      // WDCS1 export/import roundtrip + toggle back OFF/ON on fullBoss
      const imp = importEncryptedSave(exportEncryptedSave(loadedDormant.state, Date.now()), Date.now());
      assert.equal(imp.ok, true);
      if (!imp.ok) throw new Error('Expected encrypted import ok');
      assert.deepEqual(imp.state.defeatedBosses, fullBoss.defeatedBosses);
      assert.deepEqual(computeDerivedStats(imp.state), initialStats);
      assert.deepEqual(evaluateV12PanelMultipliers(imp.state), initialMults);

      assert.equal(toggleModPack(fullBoss, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    }
    assert.deepEqual(computeDerivedStats(fullBoss), initialStats);

    // 3. Realm freeze/lock without bypassRealmLock remains strictly enforced
    const lockedOff = toggleModPack(fullBoss, 'perfect_zhetian', false);
    assert.equal(lockedOff.ok, false);

    // 4. R00..R28 & pre-V12 R29 untouched
    const r12 = createInitialGameState('十二境', { now: Date.now() });
    r12.realmIndex = 12;
    const r12Stats = computeDerivedStats(r12);
    migrateGameStateModSchema(r12);
    assert.equal(r12.settings.enabledMods.perfect_zhetian, false);
    assert.deepEqual(computeDerivedStats(r12), r12Stats);

    const preV12R29 = createInitialGameState('未入V12仙帝', { now: Date.now() });
    toggleModPack(preV12R29, 'perfect_zhetian', true);
    preV12R29.realmIndex = 29;
    migrateGameStateModSchema(preV12R29);
    assert.equal(preV12R29.volume12, undefined);
  });

  it('H02-04: rejects malformed defeatedBosses, forged boss IDs, forged Ten Fiends / Sage Marks, and maintains direct-entry fail-closed parity', () => {
    // 1. Non-array, malformed elements, forged boss IDs cannot support Anlan across migrateModSaveBucket or Mod toggle
    const dirty = createPreparedR29V12Actor('畸形Boss记录');
    dirty.defeatedBosses = [
      null as unknown as string,
      undefined as unknown as string,
      123 as unknown as string,
      {} as unknown as string,
      '',
      'v12_boss_anlan_fake',
      'v12_boss_anlan_xiandi ', // whitespace-padded
    ];
    dirty.volume12!.anlanState = {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    };

    const bucket = snapshotModSaveBucket(dirty, 'perfect_zhetian');
    assert.equal(bucket.volume12?.anlanState.xiandiDefeated, false);

    // Re-inject forged anlanState into raw bucket and run migrateModSaveBucket with malformed array or string
    bucket.volume12!.anlanState = {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    };
    const migFromStr = migrateModSaveBucket(bucket, {
      defeatedBosses: 'v12_boss_anlan_xiandi' as unknown as string[],
    });
    assert.equal(migFromStr.volume12?.anlanState.xiandiDefeated, false);

    const migFromMixed = migrateModSaveBucket(bucket, {
      defeatedBosses: dirty.defeatedBosses,
    });
    assert.equal(migFromMixed.volume12?.anlanState.xiandiDefeated, false);
    assert.equal(migFromMixed.volume12?.anlanState.jidaoDefeated, false);
    assert.equal(migFromMixed.volume12?.anlanState.altarProtectorCleared, false);

    // Also test direct evaluateV12SysMultiplier & checkV12R29InternalBreakthrough without normalizing first
    setV12DaoTraceInsight(dirty, 150);
    setV12ResearchTrackProgress(dirty, 'consciousness', 100);
    setV12ResearchTrackProgress(dirty, 'primordial', 100);
    setV12ResearchTrackProgress(dirty, 'revival', 100);
    dirty.volume12!.completedChannels = { soulRiver: true, emperorTomb: true, fourPoles: true };
    dirty.volume12!.tenFiendsDefeated = ['fake_fiend', ...VOLUME12_TEN_FIEND_IDS];
    dirty.volume12!.sageMarks = ['假印记', ...VOLUME12_SAGE_MARK_LABELS];

    assert.equal(evaluateV12SysMultiplier(dirty).components.anlan, 0);
    assert.equal(
      resolveVerifiedV12AnlanState(dirty.volume12!.anlanState, {
        plotFlags: dirty.lore?.plotFlags,
        defeatedBosses: dirty.defeatedBosses,
      }).xiandiDefeated,
      false
    );

    // Migrate cleans forged Ten Fiends & Sage Marks while keeping legitimate ones
    const migratedValidLists = migrateModSaveBucket(
      {
        ...snapshotModSaveBucket(dirty, 'perfect_zhetian'),
        volume12: {
          ...dirty.volume12!,
          tenFiendsDefeated: ['forged_x', VOLUME12_TEN_FIEND_IDS[0]],
          sageMarks: ['forged_y', VOLUME12_SAGE_MARK_LABELS[0]],
        },
      },
      { defeatedBosses: [] }
    );
    assert.deepEqual(migratedValidLists.volume12?.tenFiendsDefeated, [VOLUME12_TEN_FIEND_IDS[0]]);
    assert.deepEqual(migratedValidLists.volume12?.sageMarks, [VOLUME12_SAGE_MARK_LABELS[0]]);

    // Ensure realm sanity & R29 anchor intact
    assert.equal(REALMS.length, 30);
    assert.equal(dirty.realmIndex, 29);
    assert.equal(checkV12R29InternalBreakthrough(dirty).isMaxInternalStage, false);
  });
});
