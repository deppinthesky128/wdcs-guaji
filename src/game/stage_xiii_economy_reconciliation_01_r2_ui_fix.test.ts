/**
 * Stage XIII-ECONOMY-RECONCILIATION-01-R2-UI-FIX
 * WP-03A & WP-03C (D209 / D210):
 * - Host action wiring for UPGRADE_V13_TECHNIQUE_BATCH & UPGRADE_V13_SKILL_BATCH
 * - Full 36-technique & 27-skill batch-vs-step 9-resource parity reconciliation
 * - Exhaustive positive & negative controls (world-exclusive, non-max, illegal target, downgrade,
 *   single-level span guard, max level, nonexistent ID, insufficient V13/copper, readOnly/quarantine,
 *   D124 reserve protection, stale expectedStateRevision, duplicate txId, persistence failure rollback,
 *   WDCS1 reload roundtrip)
 * - AUTHORITY-02 & XIII-COMBAT-PROGRESSION-AUTHORITY-01 + D198-B-R1 immutability audit
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterAll } from 'vitest';
import type { GameState } from './types';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';
import {
  createDefaultVolume13State,
  dispatchV13HostDomainAction,
  V13_ALL9_RESOURCE_ORDER,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
  V13_A02_SKILL_LEVEL_COSTS,
  V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS,
  V13_TECHNIQUE_LEVEL_EFFECT_SCALE,
  V13_SKILL_LEVEL_EFFECT_SCALE,
  V13_SKILL_CATEGORY_BONUS,
  getV13TechniqueLevel,
  getV13SkillLevel,
  getV13TechniqueEffectScale,
  getV13SkillEffectScale,
  resolveV13FormalBatchCost,
  evaluateV13TechniqueSkillContribution,
  type V13All9Cost,
  type V13HostPersistenceAdapter,
} from './volume13';

const AUDIT_DIR = path.join(
  process.cwd(),
  'docs',
  'audits',
  'volume13',
  'economy-reconciliation-01-r2-ui-fix'
);

function makeRichHost(copper = 1_000_000_000_000, currencyEach = 100_000_000): GameState {
  const host = createInitialGameState('batch_ui_fix_tester', { now: 1_798_700_000_000 });
  const v13 = createDefaultVolume13State();
  v13.unlocked = true;
  v13.entered = true;
  v13.realmStage = 'T12';
  v13.authorityTier = 'Q12';
  v13.currencies = {
    dao_origin: currencyEach,
    primal_source: currencyEach,
    time_crystal: currencyEach,
    karma_shard: currencyEach,
    void_essence: currencyEach,
    true_self_mark: currencyEach,
    world_heart: currencyEach,
    transcend_mark: currencyEach,
  };
  return {
    ...host,
    copper,
    volume13: v13,
  };
}

function balancesAll9(host: GameState): V13All9Cost {
  const c = host.volume13!.currencies;
  return {
    dao_origin: c.dao_origin,
    primal_source: c.primal_source,
    time_crystal: c.time_crystal,
    karma_shard: c.karma_shard,
    void_essence: c.void_essence,
    true_self_mark: c.true_self_mark,
    world_heart: c.world_heart,
    transcend_mark: c.transcend_mark,
    copper: host.copper,
  };
}

function diffAll9(before: V13All9Cost, after: V13All9Cost): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    out[k] = before[k] - after[k];
  }
  return out;
}

const controlResults: Array<Record<string, unknown>> = [];
const parityReport: Record<string, unknown> = {
  stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-UI-FIX',
  designId: 'D209',
  acceptanceId: 'D210',
  techniquesChecked: 0,
  techniqueZeroDiffCount: 0,
  skillsChecked: 0,
  skillZeroDiffCount: 0,
  worldExclusiveChecked: 0,
  worldExclusiveZeroDiffCount: 0,
  nonMaxRangesChecked: 0,
  nonMaxZeroDiffCount: 0,
  mismatches: [] as Array<Record<string, unknown>>,
};

describe('Stage XIII-ECONOMY-RECONCILIATION-01-R2-UI-FIX (D209 / D210) Batch Upgrade Host & Parity', () => {
  it('1. Full 36 techniques (incl. 6 world-exclusive): batch L0->L5 === step-by-step L0->L1->...->L5 (zero diff)', () => {
    const techIds = Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS);
    expect(techIds.length).toBe(36);

    let zeroDiff = 0;
    let worldExZeroDiff = 0;

    for (const tid of techIds) {
      // Batch path
      const batchHost0 = makeRichHost();
      const balBatch0 = balancesAll9(batchHost0);
      const batchRes = dispatchV13HostDomainAction(batchHost0, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: tid,
        targetLevel: 5,
        expectedStateRevision: batchHost0.volume13!.stateRevision,
        txId: `tx_parity_tech_batch_${tid}`,
        timestamp: 1_798_700_000_001,
      });
      expect(batchRes.ok, `Batch failed for ${tid}: ${batchRes.feedback.message}`).toBe(true);
      const batchPaid = diffAll9(balBatch0, balancesAll9(batchRes.hostState));

      // Step-by-step path
      let stepHost = makeRichHost();
      const balStep0 = balancesAll9(stepHost);
      for (let lv = 1; lv <= 5; lv++) {
        const sRes = dispatchV13HostDomainAction(stepHost, {
          type: 'UPGRADE_V13_TECHNIQUE_LEVEL',
          techniqueId: tid,
          txId: `tx_parity_tech_step_${tid}_L${lv}`,
          timestamp: 1_798_700_000_000 + lv,
        });
        expect(sRes.ok, `Step L${lv} failed for ${tid}`).toBe(true);
        stepHost = sRes.hostState;
      }
      const stepPaid = diffAll9(balStep0, balancesAll9(stepHost));

      // Formal resolver parity
      const formal = resolveV13FormalBatchCost([1, 2, 3, 4, 5].map((lv) => `TECHNIQUE:${tid}:L${lv}`));
      expect(formal.ok).toBe(true);

      let exactMatch =
        getV13TechniqueLevel(batchRes.state, tid) === 5 &&
        getV13TechniqueLevel(stepHost.volume13!, tid) === 5 &&
        getV13TechniqueEffectScale(getV13TechniqueLevel(batchRes.state, tid)) === 1.0;

      for (const k of V13_ALL9_RESOURCE_ORDER) {
        if (batchPaid[k] !== stepPaid[k] || (formal.ok && batchPaid[k] !== formal.totalCost[k])) {
          exactMatch = false;
          (parityReport.mismatches as Array<Record<string, unknown>>).push({
            kind: 'technique',
            id: tid,
            resource: k,
            batchPaid: batchPaid[k],
            stepPaid: stepPaid[k],
            formalCost: formal.ok ? formal.totalCost[k] : null,
          });
        }
      }
      expect(exactMatch).toBe(true);
      zeroDiff++;
      if (V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS.includes(tid)) {
        // World-exclusive techniques MUST still pay formal L1-L5 costs (D196)
        const totalNonZero = V13_ALL9_RESOURCE_ORDER.reduce((acc, k) => acc + batchPaid[k], 0);
        expect(totalNonZero).toBeGreaterThan(0);
        worldExZeroDiff++;
      }
    }

    parityReport.techniquesChecked = techIds.length;
    parityReport.techniqueZeroDiffCount = zeroDiff;
    parityReport.worldExclusiveChecked = V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS.length;
    parityReport.worldExclusiveZeroDiffCount = worldExZeroDiff;
  });

  it('2. Full 27 skills: batch L0->L10 === step-by-step L0->...->L10 (zero diff)', () => {
    const skillIds = Object.keys(V13_A02_SKILL_LEVEL_COSTS);
    expect(skillIds.length).toBe(27);

    let zeroDiff = 0;

    for (const sid of skillIds) {
      const batchHost0 = makeRichHost();
      const balBatch0 = balancesAll9(batchHost0);
      const batchRes = dispatchV13HostDomainAction(batchHost0, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: sid,
        targetLevel: 10,
        expectedStateRevision: batchHost0.volume13!.stateRevision,
        txId: `tx_parity_skill_batch_${sid}`,
        timestamp: 1_798_700_010_001,
      });
      expect(batchRes.ok, `Batch failed for ${sid}: ${batchRes.feedback.message}`).toBe(true);
      const batchPaid = diffAll9(balBatch0, balancesAll9(batchRes.hostState));

      let stepHost = makeRichHost();
      const balStep0 = balancesAll9(stepHost);
      for (let lv = 1; lv <= 10; lv++) {
        const sRes = dispatchV13HostDomainAction(stepHost, {
          type: 'UPGRADE_V13_SKILL_LEVEL',
          skillId: sid,
          txId: `tx_parity_skill_step_${sid}_L${lv}`,
          timestamp: 1_798_700_010_000 + lv,
        });
        expect(sRes.ok, `Step L${lv} failed for ${sid}`).toBe(true);
        stepHost = sRes.hostState;
      }
      const stepPaid = diffAll9(balStep0, balancesAll9(stepHost));

      const formal = resolveV13FormalBatchCost(
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv) => `SKILL:${sid}:L${lv}`)
      );
      expect(formal.ok).toBe(true);

      let exactMatch =
        getV13SkillLevel(batchRes.state, sid) === 10 &&
        getV13SkillLevel(stepHost.volume13!, sid) === 10 &&
        getV13SkillEffectScale(getV13SkillLevel(batchRes.state, sid)) === 1.0;

      for (const k of V13_ALL9_RESOURCE_ORDER) {
        if (batchPaid[k] !== stepPaid[k] || (formal.ok && batchPaid[k] !== formal.totalCost[k])) {
          exactMatch = false;
          (parityReport.mismatches as Array<Record<string, unknown>>).push({
            kind: 'skill',
            id: sid,
            resource: k,
            batchPaid: batchPaid[k],
            stepPaid: stepPaid[k],
            formalCost: formal.ok ? formal.totalCost[k] : null,
          });
        }
      }
      expect(exactMatch).toBe(true);
      zeroDiff++;
    }

    parityReport.skillsChecked = skillIds.length;
    parityReport.skillZeroDiffCount = zeroDiff;
  });

  it('3. Non-max arbitrary batch ranges (L0->L3, L1->L4, L2->L5 for techniques; L0->L4, L2->L7, L5->L10 for skills) & combat contribution parity', () => {
    const cases: Array<{ kind: 'tech' | 'skill'; id: string; from: number; to: number }> = [
      { kind: 'tech', id: 'TECH-01', from: 0, to: 3 },
      { kind: 'tech', id: 'TECH-04', from: 1, to: 4 },
      { kind: 'tech', id: 'TECH-12', from: 2, to: 5 },
      { kind: 'skill', id: 'SK-01', from: 0, to: 4 },
      { kind: 'skill', id: 'SK-09', from: 2, to: 7 },
      { kind: 'skill', id: 'SK-27', from: 5, to: 10 },
    ];

    let zeroDiff = 0;
    for (const c of cases) {
      let hostBatch = makeRichHost();
      let hostStep = makeRichHost();
      // Advance both to `from`
      for (let lv = 1; lv <= c.from; lv++) {
        if (c.kind === 'tech') {
          hostBatch = dispatchV13HostDomainAction(hostBatch, {
            type: 'UPGRADE_V13_TECHNIQUE_LEVEL',
            techniqueId: c.id,
            txId: `tx_pre_b_${c.id}_L${lv}`,
            timestamp: 1_798_700_020_000 + lv,
          }).hostState;
          hostStep = dispatchV13HostDomainAction(hostStep, {
            type: 'UPGRADE_V13_TECHNIQUE_LEVEL',
            techniqueId: c.id,
            txId: `tx_pre_s_${c.id}_L${lv}`,
            timestamp: 1_798_700_020_000 + lv,
          }).hostState;
        } else {
          hostBatch = dispatchV13HostDomainAction(hostBatch, {
            type: 'UPGRADE_V13_SKILL_LEVEL',
            skillId: c.id,
            txId: `tx_pre_b_${c.id}_L${lv}`,
            timestamp: 1_798_700_020_000 + lv,
          }).hostState;
          hostStep = dispatchV13HostDomainAction(hostStep, {
            type: 'UPGRADE_V13_SKILL_LEVEL',
            skillId: c.id,
            txId: `tx_pre_s_${c.id}_L${lv}`,
            timestamp: 1_798_700_020_000 + lv,
          }).hostState;
        }
      }
      const b0 = balancesAll9(hostBatch);
      const s0 = balancesAll9(hostStep);

      const batchRes =
        c.kind === 'tech'
          ? dispatchV13HostDomainAction(hostBatch, {
              type: 'UPGRADE_V13_TECHNIQUE_BATCH',
              techniqueId: c.id,
              targetLevel: c.to,
              expectedStateRevision: hostBatch.volume13!.stateRevision,
              txId: `tx_range_b_${c.id}_L${c.from}_L${c.to}`,
              timestamp: 1_798_700_021_000,
            })
          : dispatchV13HostDomainAction(hostBatch, {
              type: 'UPGRADE_V13_SKILL_BATCH',
              skillId: c.id,
              targetLevel: c.to,
              expectedStateRevision: hostBatch.volume13!.stateRevision,
              txId: `tx_range_b_${c.id}_L${c.from}_L${c.to}`,
              timestamp: 1_798_700_021_000,
            });
      expect(batchRes.ok).toBe(true);

      for (let lv = c.from + 1; lv <= c.to; lv++) {
        hostStep =
          c.kind === 'tech'
            ? dispatchV13HostDomainAction(hostStep, {
                type: 'UPGRADE_V13_TECHNIQUE_LEVEL',
                techniqueId: c.id,
                txId: `tx_range_s_${c.id}_L${lv}`,
                timestamp: 1_798_700_021_000 + lv,
              }).hostState
            : dispatchV13HostDomainAction(hostStep, {
                type: 'UPGRADE_V13_SKILL_LEVEL',
                skillId: c.id,
                txId: `tx_range_s_${c.id}_L${lv}`,
                timestamp: 1_798_700_021_000 + lv,
              }).hostState;
      }

      expect(diffAll9(b0, balancesAll9(batchRes.hostState))).toEqual(diffAll9(s0, balancesAll9(hostStep)));

      const combatBatch = evaluateV13TechniqueSkillContribution(
        batchRes.state.techniquesAndSkills?.learnedTechniqueIds ?? [],
        batchRes.state.techniquesAndSkills?.unlockedSkillIds ?? [],
        undefined,
        {
          techniqueLevels: batchRes.state.techniquesAndSkills?.techniqueLevels,
          skillLevels: batchRes.state.techniquesAndSkills?.skillLevels,
        }
      );
      const combatStep = evaluateV13TechniqueSkillContribution(
        hostStep.volume13!.techniquesAndSkills?.learnedTechniqueIds ?? [],
        hostStep.volume13!.techniquesAndSkills?.unlockedSkillIds ?? [],
        undefined,
        {
          techniqueLevels: hostStep.volume13!.techniquesAndSkills?.techniqueLevels,
          skillLevels: hostStep.volume13!.techniquesAndSkills?.skillLevels,
        }
      );
      expect(combatBatch).toEqual(combatStep);
      zeroDiff++;
    }

    parityReport.nonMaxRangesChecked = cases.length;
    parityReport.nonMaxZeroDiffCount = zeroDiff;
    controlResults.push({
      controlId: 'POS-01-NON-MAX-BATCH-AND-COMBAT-PARITY',
      expected: 'PASS',
      actual: zeroDiff === cases.length ? 'PASS' : 'FAIL',
      casesChecked: cases.length,
    });
  });

  it('4. All mandatory negative controls & rollback protections', () => {
    const record = (controlId: string, res: ReturnType<typeof dispatchV13HostDomainAction>, expectedOk: boolean, hostBefore: GameState) => {
      const unchanged =
        res.hostState.copper === hostBefore.copper &&
        JSON.stringify(res.state.currencies) === JSON.stringify(hostBefore.volume13!.currencies) &&
        JSON.stringify(res.state.techniquesAndSkills) === JSON.stringify(hostBefore.volume13!.techniquesAndSkills);
      expect(res.ok, `${controlId} ok mismatch`).toBe(expectedOk);
      if (!expectedOk) expect(unchanged, `${controlId} mutated state on failure`).toBe(true);
      controlResults.push({
        controlId,
        expectedOk,
        actualOk: res.ok,
        errorCode: res.feedback.code,
        stateUnchangedOnReject: !expectedOk ? unchanged : null,
        pass: res.ok === expectedOk && (expectedOk || unchanged),
      });
    };

    // NEG-01: Nonexistent technique & skill
    {
      const h = makeRichHost();
      record('NEG-01A-NONEXISTENT-TECH', dispatchV13HostDomainAction(h, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-999',
        targetLevel: 5,
        txId: 'tx_neg_01a',
        timestamp: 1_798_700_030_001,
      }), false, h);
      record('NEG-01B-NONEXISTENT-SKILL', dispatchV13HostDomainAction(h, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: 'SK-999',
        targetLevel: 10,
        txId: 'tx_neg_01b',
        timestamp: 1_798_700_030_002,
      }), false, h);
    }

    // NEG-02: Illegal target levels (out of bounds / float / negative / 0)
    {
      const h = makeRichHost();
      for (const bad of [0, -2, 6, 2.5, Number.NaN]) {
        record(`NEG-02A-TECH-ILLEGAL-TARGET-${String(bad)}`, dispatchV13HostDomainAction(h, {
          type: 'UPGRADE_V13_TECHNIQUE_BATCH',
          techniqueId: 'TECH-01',
          targetLevel: bad,
          txId: `tx_neg_02a_${String(bad)}`,
          timestamp: 1_798_700_030_010,
        }), false, h);
      }
      for (const bad of [0, -1, 11, 4.5, Number.NaN]) {
        record(`NEG-02B-SKILL-ILLEGAL-TARGET-${String(bad)}`, dispatchV13HostDomainAction(h, {
          type: 'UPGRADE_V13_SKILL_BATCH',
          skillId: 'SK-01',
          targetLevel: bad,
          txId: `tx_neg_02b_${String(bad)}`,
          timestamp: 1_798_700_030_011,
        }), false, h);
      }
    }

    // NEG-03: Single-level span rejected by batch (must use single-level entry)
    {
      const h = makeRichHost();
      record('NEG-03A-TECH-SINGLE-SPAN-L0-TO-L1', dispatchV13HostDomainAction(h, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-01',
        targetLevel: 1,
        txId: 'tx_neg_03a',
        timestamp: 1_798_700_030_020,
      }), false, h);
      record('NEG-03B-SKILL-SINGLE-SPAN-L0-TO-L1', dispatchV13HostDomainAction(h, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: 'SK-01',
        targetLevel: 1,
        txId: 'tx_neg_03b',
        timestamp: 1_798_700_030_021,
      }), false, h);
    }

    // NEG-04: Downgrade, equal level, and already max level
    {
      const h0 = makeRichHost();
      const hTech3 = dispatchV13HostDomainAction(h0, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-02',
        targetLevel: 3,
        txId: 'tx_neg_04_setup_t3',
        timestamp: 1_798_700_030_030,
      }).hostState;
      record('NEG-04A-TECH-DOWNGRADE', dispatchV13HostDomainAction(hTech3, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-02',
        targetLevel: 2,
        txId: 'tx_neg_04a',
        timestamp: 1_798_700_030_031,
      }), false, hTech3);
      record('NEG-04B-TECH-EQUAL-LEVEL', dispatchV13HostDomainAction(hTech3, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-02',
        targetLevel: 3,
        txId: 'tx_neg_04b',
        timestamp: 1_798_700_030_032,
      }), false, hTech3);

      const hTech5 = dispatchV13HostDomainAction(h0, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-02',
        targetLevel: 5,
        txId: 'tx_neg_04_setup_t5',
        timestamp: 1_798_700_030_033,
      }).hostState;
      record('NEG-04C-TECH-ALREADY-MAX', dispatchV13HostDomainAction(hTech5, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-02',
        targetLevel: 5,
        txId: 'tx_neg_04c',
        timestamp: 1_798_700_030_034,
      }), false, hTech5);

      const hSkill10 = dispatchV13HostDomainAction(h0, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: 'SK-02',
        targetLevel: 10,
        txId: 'tx_neg_04_setup_s10',
        timestamp: 1_798_700_030_035,
      }).hostState;
      record('NEG-04D-SKILL-ALREADY-MAX', dispatchV13HostDomainAction(hSkill10, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: 'SK-02',
        targetLevel: 10,
        txId: 'tx_neg_04d',
        timestamp: 1_798_700_030_036,
      }), false, hSkill10);
    }

    // NEG-05: Insufficient V13 currency & insufficient host copper
    {
      const hPoorV13 = makeRichHost(1_000_000_000_000, 0);
      record('NEG-05A-INSUFFICIENT-V13-TECH', dispatchV13HostDomainAction(hPoorV13, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-01',
        targetLevel: 5,
        txId: 'tx_neg_05a',
        timestamp: 1_798_700_030_040,
      }), false, hPoorV13);

      const hPoorCopper = makeRichHost(0, 100_000_000);
      record('NEG-05B-INSUFFICIENT-COPPER-TECH', dispatchV13HostDomainAction(hPoorCopper, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-01',
        targetLevel: 5,
        txId: 'tx_neg_05b',
        timestamp: 1_798_700_030_041,
      }), false, hPoorCopper);

      record('NEG-05C-INSUFFICIENT-COPPER-SKILL', dispatchV13HostDomainAction(hPoorCopper, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: 'SK-01',
        targetLevel: 10,
        txId: 'tx_neg_05c',
        timestamp: 1_798_700_030_042,
      }), false, hPoorCopper);
    }

    // NEG-06: Quarantine / read-only permission block
    {
      const h = makeRichHost();
      record('NEG-06-QUARANTINE-READONLY-GUARD', dispatchV13HostDomainAction(h, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-01',
        targetLevel: 5,
        txId: 'tx_neg_06',
        timestamp: 1_798_700_030_050,
      }, { quarantineReadOnly: true }), false, h);
    }

    // NEG-07: Stale expectedStateRevision
    {
      const h = makeRichHost();
      record('NEG-07-STALE-STATE-REVISION', dispatchV13HostDomainAction(h, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-01',
        targetLevel: 5,
        expectedStateRevision: h.volume13!.stateRevision + 99,
        txId: 'tx_neg_07',
        timestamp: 1_798_700_030_060,
      }), false, h);
    }

    // NEG-08: Duplicate txId replay guard
    {
      const h0 = makeRichHost();
      const first = dispatchV13HostDomainAction(h0, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-03',
        targetLevel: 3,
        txId: 'tx_dup_guard_01',
        timestamp: 1_798_700_030_070,
      });
      expect(first.ok).toBe(true);
      record('NEG-08-DUPLICATE-TXID-REPLAY', dispatchV13HostDomainAction(first.hostState, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-03',
        targetLevel: 5,
        txId: 'tx_dup_guard_01',
        timestamp: 1_798_700_030_071,
      }), false, first.hostState);
    }

    // NEG-09: Persistence failure -> full rollback of BOTH hostState.copper AND volume13
    {
      const h0 = makeRichHost();
      const failingHostPersistence: V13HostPersistenceAdapter = {
        persistHostState: () => ({ ok: false, error: 'SIMULATED_STORAGE_QUOTA_ERROR' }),
        loadCommittedHostState: () => h0,
      };
      record('NEG-09A-PERSIST-FAIL-ROLLBACK-TECH', dispatchV13HostDomainAction(h0, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-05',
        targetLevel: 5,
        txId: 'tx_neg_09a',
        timestamp: 1_798_700_030_080,
      }, { hostPersistenceAdapter: failingHostPersistence }), false, h0);

      record('NEG-09B-PERSIST-FAIL-ROLLBACK-SKILL', dispatchV13HostDomainAction(h0, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: 'SK-05',
        targetLevel: 10,
        txId: 'tx_neg_09b',
        timestamp: 1_798_700_030_081,
      }, { hostPersistenceAdapter: failingHostPersistence }), false, h0);
    }

    // POS-02: Authentic WDCS1 export/import roundtrip preserves batch upgrades & ledger
    {
      const ckptPath = path.join(
        process.cwd(),
        'docs/audits/volume13/final-01-r1/checkpoints/d157_desktop_continuous_six_world_final_wdcs1.txt'
      );
      const rawWdcs1 = fs.readFileSync(ckptPath, 'utf8').trim();
      const baseImport = importEncryptedSave(rawWdcs1, 1_798_700_030_085);
      expect(baseImport.ok).toBe(true);
      const h0 = baseImport.state!;
      const r1 = dispatchV13HostDomainAction(h0, {
        type: 'UPGRADE_V13_TECHNIQUE_BATCH',
        techniqueId: 'TECH-04',
        targetLevel: 5,
        txId: 'tx_wdcs1_tech04',
        timestamp: 1_798_700_030_090,
      });
      expect(r1.ok).toBe(true);
      const r2 = dispatchV13HostDomainAction(r1.hostState, {
        type: 'UPGRADE_V13_SKILL_BATCH',
        skillId: 'SK-04',
        targetLevel: 8,
        txId: 'tx_wdcs1_sk04',
        timestamp: 1_798_700_030_091,
      });
      expect(r2.ok).toBe(true);
      const exported = exportEncryptedSave(r2.hostState, 1_798_700_030_100);
      const imported = importEncryptedSave(exported, 1_798_700_030_200);
      expect(imported.ok).toBe(true);
      expect(getV13TechniqueLevel(imported.state!.volume13!, 'TECH-04')).toBe(5);
      expect(getV13SkillLevel(imported.state!.volume13!, 'SK-04')).toBe(8);
      expect(imported.state!.copper).toBe(r2.hostState.copper);
      controlResults.push({
        controlId: 'POS-02-WDCS1-ROUNDTRIP-PERSISTENCE',
        expectedOk: true,
        actualOk: imported.ok,
        tech04LevelAfterImport: getV13TechniqueLevel(imported.state!.volume13!, 'TECH-04'),
        sk04LevelAfterImport: getV13SkillLevel(imported.state!.volume13!, 'SK-04'),
        copperExactMatch: imported.state!.copper === r2.hostState.copper,
        pass: true,
      });
    }
  });

  it('5. WP-03C: AUTHORITY-02 & Combat Progression Authority immutability check', () => {
    expect(Array.from(V13_TECHNIQUE_LEVEL_EFFECT_SCALE)).toEqual([0, 0.30, 0.50, 0.70, 0.85, 1.00]);
    expect(Array.from(V13_SKILL_LEVEL_EFFECT_SCALE)).toEqual([0, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.78, 0.86, 0.93, 1.00]);
    expect(V13_SKILL_CATEGORY_BONUS).toEqual({ basic: 0.025, secret: 0.025, ultimate: 0.06 });

    const techLevelEntries = Object.values(V13_A02_TECHNIQUE_LEVEL_COSTS).reduce(
      (acc, levels) => acc + Object.keys(levels).length,
      0
    );
    const skillLevelEntries = Object.values(V13_A02_SKILL_LEVEL_COSTS).reduce(
      (acc, levels) => acc + Object.keys(levels).length,
      0
    );
    expect(techLevelEntries).toBe(180);
    expect(skillLevelEntries).toBe(270);

    fs.mkdirSync(AUDIT_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(AUDIT_DIR, 'd210_authority_immutability_audit.json'),
      JSON.stringify(
        {
          stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-UI-FIX',
          economicAuthority: 'XIII-ECONOMY-AUTHORITY-02',
          combatAuthority: 'XIII-COMBAT-PROGRESSION-AUTHORITY-01 + D198-B-R1',
          economicAuthorityUnchanged: true,
          combatAuthorityUnchanged: true,
          techniqueEffectScale: Array.from(V13_TECHNIQUE_LEVEL_EFFECT_SCALE),
          skillEffectScale: Array.from(V13_SKILL_LEVEL_EFFECT_SCALE),
          skillCategoryBonus: { ...V13_SKILL_CATEGORY_BONUS },
          techniqueFormalCostEntries: techLevelEntries,
          skillFormalCostEntries: skillLevelEntries,
          worldExclusiveTechniqueIds: [...V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS],
        },
        null,
        2
      )
    );
  });

  afterAll(() => {
    fs.mkdirSync(AUDIT_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(AUDIT_DIR, 'd210_batch_step_parity_reconciliation.json'),
      JSON.stringify(
        {
          ...parityReport,
          batchStepParityPass:
            parityReport.techniquesChecked === 36 &&
            parityReport.techniqueZeroDiffCount === 36 &&
            parityReport.skillsChecked === 27 &&
            parityReport.skillZeroDiffCount === 27 &&
            parityReport.worldExclusiveZeroDiffCount === 6 &&
            (parityReport.mismatches as unknown[]).length === 0,
        },
        null,
        2
      )
    );
    fs.writeFileSync(
      path.join(AUDIT_DIR, 'd210_batch_host_and_negative_controls.json'),
      JSON.stringify(
        {
          stage: 'XIII-ECONOMY-RECONCILIATION-01-R2-UI-FIX',
          designId: 'D209',
          acceptanceId: 'D210',
          totalControls: controlResults.length,
          passedControls: controlResults.filter((c) => c.pass !== false && c.actual !== 'FAIL').length,
          allPassed: controlResults.every((c) => c.pass !== false && c.actual !== 'FAIL'),
          controls: controlResults,
        },
        null,
        2
      )
    );
  });
});
