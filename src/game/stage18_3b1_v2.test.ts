import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, mock, test } from 'node:test';
import { checkKunpengNextStage } from './systems/tenFiendsSystem';
import { isModEnabled } from './systems/modSystem';
import { HISTORICAL_STAGE18_3_RULE_VERSION } from './stage18_3_historical_rule_adapter';
import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';
import {
  createSeededRng,
  exportStage18_3b1_V2CsvFiles,
  getAllocatedBaseAttrPoints,
  getLegalCumulativeAttrBudget,
  runStage18_3b1_V2RealProgression,
  type V2VerificationRunResult,
} from './stage18_3b1_v2_runner';

const REPORT_DIR = createIsolatedReportDir('stage18_3b1_v2');
after(() => {
  cleanupIsolatedReportDir(REPORT_DIR);
});

function runWithMockClock(vanillaPreP0: boolean): V2VerificationRunResult {
  let simNow = 1_700_000_000_000;
  const restoredNow = mock.method(Date, 'now', () => simNow);
  const restoredRand = mock.method(Math, 'random', createSeededRng(20261130));
  try {
    return runStage18_3b1_V2RealProgression(
      (ms) => {
        simNow += ms;
      },
      { vanillaPreP0, breakthroughRuleMode: HISTORICAL_STAGE18_3_RULE_VERSION }
    );
  } finally {
    restoredNow.mock.restore();
    restoredRand.mock.restore();
  }
}

test('Stage 18.3-B-1-V2 (Negative Probe): Mod enabled from R00 hits real calibrated R2->R3 bandit_chief wall', () => {
  const modFromStart = runWithMockClock(false);
  const blockedText = modFromStart.blockedOrNotes.join(' | ');
  assert.ok(
    blockedText.includes('R2->R3') || blockedText.includes('bandit_chief') || modFromStart.stages.P0.realmIndex < 27,
    `Expected clean R2->R3 calibrated wall when Mod ON at R00, got blocked=${blockedText}`
  );
  assert.ok(
    modFromStart.stages.P0.realmIndex <= 3,
    `Mod-from-R00 progression should stall at calibrated R2/R3 wall without state injection, got realmIndex=${modFromStart.stages.P0.realmIndex}`
  );
});

const fullRun = runWithMockClock(true);
const exportedCsvs = exportStage18_3b1_V2CsvFiles(fullRun, REPORT_DIR);

test('Stage 18.3-B-1-V2 (Tasks A & B): Legal R27 P0 graduation baseline has zero leaked R28+ gear/bosses/talents and exact 3 pts/lv attr budget', () => {
  assert.equal(fullRun.r27Eligibility.r27Legal, true, `Expected legal R27 P0, got ${JSON.stringify(fullRun.r27Eligibility)}`);
  assert.equal(fullRun.r27Eligibility.unallocatedPoints, 0);
  assert.equal(
    fullRun.r27Eligibility.allocatedBasePoints,
    fullRun.r27Eligibility.legalBudgetAtR27,
    'Allocated attribute points at P0 must strictly match legal 3*(level-1) budget'
  );
  assert.deepEqual(fullRun.r27Eligibility.leakedR28Items, []);
  assert.deepEqual(fullRun.r27Eligibility.leakedR28Bosses, []);
  assert.deepEqual(fullRun.r27Eligibility.leakedR28Talents, []);

  const p0 = fullRun.stages.P0;
  assert.equal(p0.realmIndex, 27);
  assert.ok(isModEnabled(p0, 'perfect_zhetian'));
});

test('Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately', () => {
  assert.equal(fullRun.blockedOrNotes.length, 0, `Unexpected progression blocks: ${fullRun.blockedOrNotes.join('; ')}`);
  const p1 = fullRun.stages.P1;
  assert.equal(p1.realmIndex, 28, `Expected P1 realmIndex=28, got ${p1.realmIndex}`);
  assert.ok(p1.lore?.plotFlags?.includes('flag_v10_dam_step_7_anchored'));
  assert.ok(p1.exploration?.completedNodes?.includes('node_v10_dam_anchor'));
  assert.ok((p1.tenFiends?.entries?.kunpeng?.stage ?? 0) >= 2);
  assert.ok(p1.combatBuild.unlockedTitles.length >= 15);

  for (const evType of ['V3_VGR_ENTRY', 'V4_UPPER_ENTRY', 'V5_NH_ENTRY', 'V6_EXOTIC_ENTRY', 'V7_WAR_ENTRY', 'V8_ID_ENTRY', 'V9_SEA_ENTRY', 'V10_UAL_ENTRY']) {
    const ev = fullRun.events.find((e) => e.stage === 'P1' && e.eventType === evType);
    assert.ok(ev && ev.success, `Expected ${evType} to succeed in P1`);
  }
  const brR28 = fullRun.events.find((e) => e.stage === 'P1' && e.eventType === 'REALM_BREAKTHROUGH' && e.sourceId === 'R28');
  assert.ok(brR28 && brR28.success, 'Expected legitimate R27 -> R28 breakthrough event');
});

test('Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries', () => {
  const p2 = fullRun.stages.P2;
  assert.equal(p2.sect.sectId, 'sect_taixu_immortal');
  assert.ok(p2.sect.contribution >= 3000, `Expected sect contribution >= 3000, got ${p2.sect.contribution}`);
  assert.equal(p2.pets.activePetId, 'pet_flame_qilin');
  assert.equal(p2.pets.owned.pet_flame_qilin?.level, 1);
  assert.equal(p2.pets.owned.pet_flame_qilin?.stageTier, 1);
  assert.equal(p2.tenFiends?.entries?.kunpeng?.stage, 4);
  assert.equal(checkKunpengNextStage(p2).canAdvance, false, 'Kunpeng Stage 5 canon seal must remain locked');
  assert.ok(Boolean(p2.combatBuild.activeTitle), 'Expected activeTitle via titlesSystem.equipTitle');
  assert.ok(p2.combatBuild.unlockedTitles.length >= 20);

  const sealCheck = fullRun.events.find((e) => e.stage === 'P2' && e.eventType === 'KUNPENG_SEAL_CHECK');
  assert.ok(sealCheck && sealCheck.success, 'Expected Kunpeng Stage 5 seal check to hold');

  const nonPreP0Fails = fullRun.events.filter((e) => !e.success && e.stage !== 'PRE_P0');
  assert.equal(
    nonPreP0Fails.length,
    0,
    `Expected zero failed P1/P2/Q1-Q10 events, found: ${nonPreP0Fails.map((f) => `${f.eventId}[${f.stage}] ${f.sourceId}:${f.outputResources}`).join('; ')}`
  );
});

test('Stage 18.3-B-1-V2 (Task E): B1-2 R28 3-piece gear crafted online, equipped at P2, with clean R29 wear-gate block', () => {
  assert.equal(fullRun.craftingRecords.length, 3);
  const expectedIds = ['eq_quasidi_abyss_halberd', 'eq_quasidi_astral_armor', 'eq_quasidi_void_greaves'];
  for (const id of expectedIds) {
    const rec = fullRun.craftingRecords.find((r) => r.itemId === id);
    assert.ok(rec, `Missing crafting record for ${id}`);
    assert.equal(rec.forgeResult, 'SUCCESS');
    assert.equal(rec.equippedAt, 'P2');
    assert.ok(rec.materialObtainedAt.includes('mat_quasidi_origin_stone@P2'), `B1-2 R28 stone must originate at P2: ${rec.materialObtainedAt}`);
  }
  const p2 = fullRun.stages.P2;
  assert.equal(p2.equipment.weapon?.itemId, 'eq_quasidi_abyss_halberd');
  assert.equal(p2.equipment.top?.itemId, 'eq_quasidi_astral_armor');
  assert.equal(p2.equipment.shoes?.itemId, 'eq_quasidi_void_greaves');

  const r29Gate = fullRun.events.find((e) => e.stage === 'P2' && e.eventType === 'R29_WEAR_GATE_CHECK');
  assert.ok(r29Gate && r29Gate.success, 'Expected R29 equipment wear-gate to block R28 character');
});

test('Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately', () => {
  assert.equal(fullRun.bossResults.length, 10);
  for (let i = 1; i <= 10; i++) {
    const bId = `end_quasidi_${i}`;
    const qStage = `Q${i}`;
    const gate = fullRun.events.find((e) => e.stage === qStage && e.eventType === 'PREREQ_GATE_CHECK' && e.sourceId === bId);
    assert.ok(gate && gate.success, `Expected strict sequential gate check at ${qStage}`);

    const br = fullRun.bossResults.find((b) => b.bossId === bId);
    assert.ok(br, `Missing boss result for ${bId}`);
    assert.equal(br.won, true, `Expected win on ${bId}`);
    assert.ok(br.timeSec > 0 && br.timeSec <= 60, `Expected reasonable TTK <=60s on ${bId}, got ${br.timeSec}s`);
    assert.ok(br.playerHits >= 1);
    assert.ok(br.remainingHp > 0);
    assert.equal(br.defeatedBossRecorded, true);
  }

  assert.deepEqual(
    fullRun.stageSnapshots.map((s) => s.snapshotId),
    ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']
  );
  // Attribute budget invariant (initial + 3 pts/lv + realm breakthrough bonuses) across every captured stage snapshot
  for (const [k, st] of Object.entries(fullRun.stages)) {
    assert.ok(
      getAllocatedBaseAttrPoints(st) + st.unspentAttrPoints <= getLegalCumulativeAttrBudget(st),
      `Stage ${k} exceeded legal cumulative attribute budget`
    );
  }
});

test('Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly', () => {
  assert.equal(fullRun.outcomeParity.length, 10);
  assert.equal(fullRun.processParity.length, 10);
  for (let i = 0; i < 10; i++) {
    assert.equal(fullRun.outcomeParity[i].verdict, 'MATCH');
    assert.equal(fullRun.outcomeParity[i].onlineWon, true);
    assert.equal(fullRun.outcomeParity[i].offlineWon, true);
    assert.equal(
      fullRun.processParity[i].processParityClass,
      'OUTCOME_ONLY',
      'ProcessParity must not misclassify aggregate OfflineReport as EXACT_MATCH without per-tick hit/damage telemetry'
    );
  }

  const expectedCsvFiles = [
    'STAGE18_3B1_V2_PROGRESSION_EVENTS.csv',
    'STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv',
    'STAGE18_3B1_V2_RESOURCE_LEDGER.csv',
    'STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv',
    'STAGE18_3B1_V2_BOSS_RESULTS.csv',
    'STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv',
    'STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv',
  ];
  for (const fn of expectedCsvFiles) {
    const meta = exportedCsvs[fn];
    assert.ok(meta, `Missing exported CSV metadata for ${fn}`);
    assert.ok(fs.existsSync(meta.filePath), `CSV file missing on disk: ${meta.filePath}`);
    const content = fs.readFileSync(meta.filePath, 'utf8').trim();
    const lines = content.split('\n');
    assert.ok(lines.length >= 2, `CSV ${fn} should have header + >=1 data row, got ${lines.length}`);
    assert.equal(lines.length - 1, meta.rows, `CSV ${fn} line count mismatch`);
  }
});
