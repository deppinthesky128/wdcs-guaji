import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
} from './data/volume12WorldData';
import { GameState } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import { createInitialGameState, parseSaveJson, serializeGameStateToJson } from './systems/saveSystem';
import * as volume12SystemModule from './systems/volume12System';
import {
  cloneVolume12State,
  enterVolume12,
  reconcileV12AuthorityProgress,
  recordV12DaoTraceSource,
  sanitizeV12DaoTraceOverflowRecords,
} from './systems/volume12System';

const FIX_NOW = 1_700_300_000_000;

function createFixV12Actor(label: string): GameState {
  const state = createInitialGameState(label, { now: FIX_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, FIX_NOW + 1_000);
  assert.equal(entered.ok, true, entered.message);
  return state;
}

describe('Stage XII-BATCH4-D-A-FIX-01: Production Isolation & Whitelist Boundary', () => {
  it('FIX-D1-01: Production volume12System module exports zero controlled-source test injectors or callbacks', () => {
    const exportedKeys = Object.keys(volume12SystemModule);
    assert.equal(
      exportedKeys.includes('testOnlySettleControlledV12DaoTraceSource'),
      false,
      'testOnlySettleControlledV12DaoTraceSource must not be exported from production volume12System'
    );
    assert.equal(
      exportedKeys.some((k) => /controlled|inject|testOnly/i.test(k)),
      false,
      `Unexpected test/injection export found in volume12System: ${exportedKeys.filter((k) => /controlled|inject|testOnly/i.test(k)).join(', ')}`
    );

    const sysSource = fs.readFileSync(
      path.join(process.cwd(), 'src/game/systems/volume12System.ts'),
      'utf8'
    );
    assert.equal(/testOnlySettleControlledV12DaoTraceSource/.test(sysSource), false);
    assert.equal(/Volume12ControlledDaoTraceTestOptions/.test(sysSource), false);
    assert.equal(/itemAdder/.test(sysSource), false);
  });

  it('FIX-D1-02: Formal recordV12DaoTraceSource rejects unregistered, test-prefixed, and non-string source IDs', () => {
    const state = createFixV12Actor('FIX-01-02');
    state.exploration!.completedNodes.push('node_v12_m01_ferry_anomaly');

    for (const badId of [
      '',
      '   ',
      'test_ctrl_da02_cross150',
      'custom_unregistered_source',
      'dao_nonexistent_999',
    ]) {
      const res = recordV12DaoTraceSource(state, badId);
      assert.equal(res.ok, false);
      assert.equal(res.granted, false);
      assert.equal(res.delta, 0);
      assert.equal(res.overflowAmount, 0);
      assert.equal(res.residueGranted, 0);
    }

    const forgedObjectAsId = recordV12DaoTraceSource(
      state,
      {
        id: 'forged_obj',
        amount: 50,
        triggerType: 'node',
        triggerTargetId: 'node_v12_m01_ferry_anomaly',
      } as unknown as string
    );
    assert.equal(forgedObjectAsId.ok, false);
    assert.equal(forgedObjectAsId.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
  });

  it('FIX-D1-03: Formal recordV12DaoTraceSource ignores external itemAdder, amount override, or combat victory credentials', () => {
    const state = createFixV12Actor('FIX-01-03');
    let customAdderInvoked = false;

    // Attempt to pass forged combat victory token + itemAdder callback + amount override into formal API
    const bossAttempt = recordV12DaoTraceSource(state, 'dao_boss_soul_river', {
      settledVia: 'online',
      now: FIX_NOW + 2_000,
      verifiedCombatVictoryMonsterId: 'v12_boss_soul_river_emperor',
      internalCombatVictoryMonsterId: 'v12_boss_soul_river_emperor',
      amount: 99,
      itemAdder: () => {
        customAdderInvoked = true;
        return null;
      },
    } as unknown as Parameters<typeof recordV12DaoTraceSource>[2]);

    assert.equal(bossAttempt.ok, false);
    assert.equal(bossAttempt.granted, false);
    assert.equal(customAdderInvoked, false);
    assert.equal(state.volume12?.daoTraceInsight, 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // Even when node world trigger IS present, custom itemAdder is ignored and exact formal spec amount applies
    state.exploration!.completedNodes.push('node_v12_m01_ferry_anomaly');
    const nodeAttempt = recordV12DaoTraceSource(state, 'dao_node_m01', {
      settledVia: 'online',
      now: FIX_NOW + 3_000,
      amount: 99,
      itemAdder: () => {
        customAdderInvoked = true;
        return null;
      },
    } as unknown as Parameters<typeof recordV12DaoTraceSource>[2]);

    assert.equal(nodeAttempt.ok, true);
    assert.equal(nodeAttempt.delta, 1);
    assert.equal(customAdderInvoked, false);
    assert.equal(state.volume12?.daoTraceInsight, 1);
  });

  it('FIX-D1-04: Formal 72-source whitelist and 150 sum remain strictly uncontaminated', () => {
    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    assert.equal(Object.keys(VOLUME12_DAO_TRACE_SOURCE_MAP).length, 72);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, s) => acc + s.amount, 0),
      150
    );
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.some((s) => /test|ctrl|overflow_mock/i.test(s.id)),
      false
    );
  });

  it('FIX-D1-05: Normalization strips any injected non-whitelist or test source records from overflow ledger', () => {
    const state = createFixV12Actor('FIX-01-05');
    state.exploration!.completedNodes.push('node_v12_m01_ferry_anomaly');
    assert.equal(recordV12DaoTraceSource(state, 'dao_node_m01').ok, true);

    const forgedIds = ['test_ctrl_da02_cross150', 'test_ctrl_da03_full150', 'forged_ext_src'];
    (state.volume12!.daoTraceSourcesRecorded as string[]).push(...forgedIds);
    state.volume12!.daoTraceOverflowSourcesRecorded = forgedIds.map((id) => ({
      sourceId: id,
      overflowAmount: 4,
      recordedAt: FIX_NOW + 4_000,
      settledVia: 'offline',
    }));

    const directSanitized = sanitizeV12DaoTraceOverflowRecords(
      state.volume12!.daoTraceOverflowSourcesRecorded,
      new Set(state.volume12!.daoTraceSourcesRecorded)
    );
    assert.deepEqual(directSanitized, []);

    const clonedNoEvidence = cloneVolume12State(state.volume12);
    assert.deepEqual(clonedNoEvidence.daoTraceOverflowSourcesRecorded, []);

    const parsed = parseSaveJson(serializeGameStateToJson(state), FIX_NOW + 5_000);
    assert.ok(parsed);
    assert.deepEqual(parsed.volume12?.daoTraceOverflowSourcesRecorded, []);

    reconcileV12AuthorityProgress(parsed, FIX_NOW + 6_000);
    assert.deepEqual(parsed.volume12?.daoTraceSourcesRecorded, ['dao_node_m01']);
    assert.deepEqual(parsed.volume12?.daoTraceOverflowSourcesRecorded, []);
    assert.equal(getItemCount(parsed, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
  });

  it('FIX-D1-06: Production modules and build bundle exclude all test-only helpers and injection entrypoints', () => {
    const prodRoots = [
      path.join(process.cwd(), 'src/components'),
      path.join(process.cwd(), 'src/game/systems'),
      path.join(process.cwd(), 'src/game/data'),
      path.join(process.cwd(), 'src/App.tsx'),
      path.join(process.cwd(), 'src/main.tsx'),
    ];
    const forbiddenPatterns = [
      /testHelpers/,
      /v12TestHelpers/,
      /testOnlySettleControlledV12DaoTraceSource/,
      /Volume12ControlledDaoTraceTestOptions/,
    ];
    const scanFileOrDir = (targetPath: string): void => {
      if (!fs.existsSync(targetPath)) return;
      const stat = fs.statSync(targetPath);
      if (stat.isDirectory()) {
        for (const entry of fs.readdirSync(targetPath)) {
          scanFileOrDir(path.join(targetPath, entry));
        }
        return;
      }
      if (!/\.(ts|tsx|js|mjs)$/.test(targetPath)) return;
      const content = fs.readFileSync(targetPath, 'utf8');
      for (const re of forbiddenPatterns) {
        assert.equal(re.test(content), false, `Forbidden test symbol ${re} found in ${targetPath}`);
      }
    };
    for (const root of prodRoots) {
      scanFileOrDir(root);
    }

    const distAssetsDir = path.join(process.cwd(), 'dist/assets');
    if (fs.existsSync(distAssetsDir)) {
      const bundleForbidden = [
        /testOnlySettleControlledV12DaoTraceSource/,
        /Volume12ControlledDaoTraceTestOptions/,
        /testSetV12DaoTraceInsight/,
        /testPrepareV12AuthorityEvidenceUpTo/,
      ];
      for (const file of fs.readdirSync(distAssetsDir)) {
        if (!file.endsWith('.js')) continue;
        const js = fs.readFileSync(path.join(distAssetsDir, file), 'utf8');
        for (const re of bundleForbidden) {
          assert.equal(re.test(js), false, `Production bundle ${file} must not contain ${re}`);
        }
      }
    }
  });

  it('FIX-D1-07: Rejected inventory write or global read-only lock prevents illegal residue persistence across save roundtrip', () => {
    const state = createFixV12Actor('FIX-01-07');
    const formal4 = VOLUME12_DAO_TRACE_SOURCE_MAP['dao_node_m13'];
    state.exploration!.completedNodes.push(formal4.triggerTargetId);
    state.volume12!.endingLocked = true;
    state.volume12!.endingReached = 'corruption_ending';

    // Global read-only endgame write gate refuses mutation and leaves 0 residue in save
    const gated = recordV12DaoTraceSource(state, formal4.id);
    assert.equal(gated.ok, false);
    assert.equal(gated.granted, false);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    const reparsed = parseSaveJson(serializeGameStateToJson(state), FIX_NOW + 7_000);
    assert.ok(reparsed);
    assert.equal(getItemCount(reparsed, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // Ensure non-whitelist inventory item add attempt in isolation cannot produce valid overflow ledger
    const cleanState = createFixV12Actor('FIX-01-07-Ledger');
    addItemToInventory(cleanState, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, 0);
    assert.equal(getItemCount(cleanState, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.deepEqual(cleanState.volume12?.daoTraceOverflowSourcesRecorded, []);
  });
});
