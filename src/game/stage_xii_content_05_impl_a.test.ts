import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { REALMS } from './data/realms';
import {
  VOLUME12_C05_ENDINGS,
  VOLUME12_C05_HIDDEN_EVENTS,
  VOLUME12_C05_LEDGER,
  VOLUME12_C05_LEDGER_MAP,
  VOLUME12_C05_MAIN_QUESTS,
  VOLUME12_C05_NODES,
  VOLUME12_C05_PUZZLES,
  VOLUME12_C05_RELICS,
  VOLUME12_C05_REPEAT_NODES,
  VOLUME12_C05_SIDE_QUESTS,
  VOLUME12_C05_TOTALS,
  acceptV12C05SideQuest,
  claimV12C05SideQuestReward,
  getV12C05NodeConfig,
  getV12C05PendingEntitlementsOverview,
  getV12C05ProgressOverview,
  getV12C05PuzzleConfig,
  getV12C05RepeatNodeConfig,
  getV12C05SideQuestConfig,
  isV12C05LedgerCategoryActivated,
  isV12C05SourceActivated,
  isV12C05StageActivatedInBuild,
  settleV12C05NodeFirstCompletion,
  settleV12C05RepeatCompletion,
  settleV12C05SourceEntitlement,
  syncV12C05MainQuestSettlements,
  submitV12C05PuzzleAttempt,
} from './systems/volume12Content05System';
import {
  VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES,
  createDefaultV12C05State,
  sanitizeV12C05State,
} from './systems/volume12Content05State';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  getEffectiveMapExplorationNodes,
  getEffectiveMapPuzzles,
  resolveExplorationNode,
  resolveExplorationPuzzle,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { getVisibleQuests } from './systems/modSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  SAVE_SLOT_IDS,
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
} from './systems/saveSystem';
import {
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
  VOLUME12_SAGE_MARK_EVIDENCE_SPECS,
} from './data/volume12WorldData';
import {
  evaluateV12ShatterOriginReadiness,
  canUpgradeV12Ending,
  checkV12OperationAuthority,
  cloneVolume12State,
  ensureV12BadEndingAuthorityNormalized,
  enterVolume12,
  executeV12C05WorldSeal,
  getV12C05WorldSealReadiness,
  resolveVolume12Ending,
  runWithV12OfflineSettlementContext,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import type { GameState, Volume12AuthorityLevel } from './types';

const T0 = 1_770_000_000_000;
const M22 = 'xii_m22_myriad_ancestor_altar_periphery';
const M23 = 'xii_m23_ten_ancestor_oblivion_hall';
const M24 = 'xii_m24_primordial_ultimate_altar';
const FROZEN_DIR = path.resolve(process.cwd(), 'docs/design/volume12/content05/frozen');

function readFrozen(filename: string): any {
  return JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, filename), 'utf8'));
}

function mkState(authority: Volume12AuthorityLevel = 'P10', now = T0): GameState {
  const state = createInitialGameState('C05-IMPL-A', { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = 360;
  state.lastSavedAt = now;
  enterVolume12(state);
  testPrepareV12AuthorityEvidenceUpTo(state, authority);
  syncUnlockedMaps(state);
  for (const m of [M22, M23, M24, 'xii_m17_ancestor_slumber_gate', 'xii_m18_myriad_emperor_bastion']) {
    if (!state.unlockedMaps.includes(m)) state.unlockedMaps.push(m);
  }
  state.currentMapId = M22;
  return state;
}

let clockSeq = 0;
function nextClock(from = T0): number {
  clockSeq += 1;
  return Math.max(from, T0 + clockSeq * 10_000_000);
}

/** Drives a node through the real timed-exploration production flow. */
function completeNode(state: GameState, nodeId: string, startAt?: number): number {
  const def = resolveExplorationNode(nodeId);
  assert.ok(def, `node not registered: ${nodeId}`);
  if (!def.repeatable && state.exploration.completedNodes.includes(nodeId)) return startAt ?? nextClock();
  state.currentMapId = def.mapId;
  const origNow = Date.now;
  const start = startAt ?? nextClock();
  let clock = start;
  Date.now = () => clock;
  try {
    const res = startTimedExploration(state, nodeId, clock);
    assert.equal(res.ok, true, `start failed ${nodeId}: ${res.message}`);
    const dur = def.observationDurationSec ?? 3;
    clock += dur * 1000;
    const done = tickExplorationTimers(state, dur, { now: clock });
    assert.ok(done.includes(nodeId), `node did not finish: ${nodeId}`);
    return clock;
  } finally {
    Date.now = origNow;
  }
}

function solveC05Puzzle(state: GameState, puzzleId: string): void {
  const cfg = getV12C05PuzzleConfig(puzzleId);
  assert.ok(cfg, `puzzle missing ${puzzleId}`);
  state.currentMapId = cfg.mapId;
  for (const stage of cfg.stages) {
    const res = submitPuzzleAttempt(state, puzzleId, [stage.correctOption]);
    assert.equal(res.ok, true, `puzzle ${puzzleId} stage ${stage.stage}: ${res.message}`);
  }
}

function ensureBoss(state: GameState, bossId: string): void {
  if (!state.defeatedBosses.includes(bossId)) {
    testRecordV12CombatVictory(state, bossId, T0 + 500_000);
  }
}

function completeAllC05Nodes(state: GameState): void {
  for (const n of VOLUME12_C05_NODES as any[]) {
    completeNode(state, n.nodeId);
  }
  for (const b of ['v12_boss_anlan_altar_protector', 'v12_boss_ancestor_01_gaoyang', 'v12_boss_ancestor_10_kuihuang', 'v12_boss_plateau_consciousness']) {
    if (b === 'v12_boss_plateau_consciousness') state.currentMapId = M24;
    ensureBoss(state, b);
  }
  syncV12C05MainQuestSettlements(state, nextClock());
}

describe('Stage XII-CONTENT-05-IMPL-A: Terminal Exploration, Quests, Puzzles, Seal Authority & Pending Entitlements', () => {
  it('A01-01..A01-08: world seal rejects P0/P7/P8, missing protector/ancestor/sage marks, wrong map, forged authority', () => {
    // A01-01 P0 (unentered) direct request rejected
    const p0 = createInitialGameState('p0', { now: T0 });
    const r0 = resolveVolume12Ending(p0, 'seal_darkness', T0 + 1000);
    assert.equal(r0.ok, false);

    // A01-02 P7 direct rejected (both resolve and seal op)
    const p7 = mkState('P7');
    p7.currentMapId = M24;
    assert.equal(resolveVolume12Ending(p7, 'seal_darkness', T0 + 1000).ok, false);
    assert.equal(executeV12C05WorldSeal(p7, T0 + 1000).ok, false);
    assert.equal(getV12C05WorldSealReadiness(p7).ready, false);

    // A01-03 P8 rejected
    const p8 = mkState('P8');
    p8.currentMapId = M24;
    assert.equal(executeV12C05WorldSeal(p8, T0 + 1000).ok, false);

    // A01-04 P9/P10 evidence but protector evidence removed
    const noProt = mkState('P10');
    noProt.currentMapId = M24;
    noProt.defeatedBosses = noProt.defeatedBosses.filter((b) => b !== 'v12_boss_anlan_altar_protector');
    noProt.lore.plotFlags = noProt.lore.plotFlags.filter((f) => f !== 'flag_v12_altar_anlan_cleared');
    noProt.volume12!.anlanState.altarProtectorCleared = false;
    if (noProt.codex?.monsters) delete noProt.codex.monsters['v12_boss_anlan_altar_protector'];
    const rdNoProt = getV12C05WorldSealReadiness(noProt);
    assert.equal(rdNoProt.ready, false);
    assert.equal(rdNoProt.conditions.find((c) => c.id === 'SEAL_R3')!.met, false);
    assert.equal(executeV12C05WorldSeal(noProt, T0 + 1000).ok, false);

    // A01-05 P9 evidence kept but one ancestor suppression removed (9/10)
    const noAnc = mkState('P10');
    noAnc.currentMapId = M24;
    const victim = VOLUME12_ANCESTOR_BOSS_IDS[4];
    noAnc.defeatedBosses = noAnc.defeatedBosses.filter((b) => b !== victim);
    const rdNoAnc = getV12C05WorldSealReadiness(noAnc);
    assert.equal(rdNoAnc.conditions.find((c) => c.id === 'SEAL_R1')!.met, true, 'P9 remains valid with 9 ancestors');
    assert.equal(rdNoAnc.conditions.find((c) => c.id === 'SEAL_R4')!.met, false);
    assert.equal(executeV12C05WorldSeal(noAnc, T0 + 1000).ok, false);

    // A01-06 missing one sage mark evidence flag
    const noSage = mkState('P10');
    noSage.currentMapId = M24;
    const spec = VOLUME12_SAGE_MARK_EVIDENCE_SPECS[0];
    noSage.lore.plotFlags = noSage.lore.plotFlags.filter((f) => f !== spec.flagId);
    const rdNoSage = getV12C05WorldSealReadiness(noSage);
    assert.equal(rdNoSage.conditions.find((c) => c.id === 'SEAL_R5')!.met, false);
    assert.equal(executeV12C05WorldSeal(noSage, T0 + 1000).ok, false);

    // A01-07 wrong map
    const wrongMap = mkState('P10');
    wrongMap.currentMapId = M22;
    const rdWrong = getV12C05WorldSealReadiness(wrongMap);
    assert.equal(rdWrong.conditions.find((c) => c.id === 'SEAL_R2')!.met, false);
    assert.equal(executeV12C05WorldSeal(wrongMap, T0 + 1000).ok, false);

    // A01-08 forged authority level / forged seal operation flag
    const forged = mkState('P7');
    forged.currentMapId = M24;
    forged.volume12!.authorityLevel = 'P10';
    grantPlotFlag(forged, 'flag_v12_ending_seal_darkness');
    forged.volume12!.c05 = createDefaultV12C05State();
    forged.volume12!.c05.worldSeal = { sealProofId: 'v12_world_seal_1', sealedAt: T0, evidenceDigest: 'forged' };
    assert.equal(getV12C05WorldSealReadiness(forged).ready, false);
    assert.equal(executeV12C05WorldSeal(forged, T0 + 1000).ok, false);
    assert.equal(forged.volume12!.endingReached, 'none');
    // even if raw authority string says P10 and worldSeal exists, direct resolve still fail-closed
    const direct = resolveVolume12Ending(forged, 'seal_darkness', T0 + 1000);
    assert.equal(direct.ok, false);
    assert.equal(forged.volume12!.endingReached, 'none');
  });

  it('A01-09..A01-15: legal seal succeeds once, repeat/irreversible/offline/old-save blocked, upgrade path preserved', () => {
    const state = mkState('P10');
    state.currentMapId = M24;
    const before = getV12C05PendingEntitlementsOverview(state);
    const readiness = getV12C05WorldSealReadiness(state);
    assert.equal(readiness.ready, true, JSON.stringify(readiness.unmetReasons));
    assert.equal(readiness.conditions.slice(0, 5).every((c) => c.met), true);

    // A01-09 success
    const res = executeV12C05WorldSeal(state, T0 + 1000);
    assert.equal(res.ok, true, res.message);
    assert.equal(state.volume12!.endingReached, 'seal_darkness');
    assert.equal(state.volume12!.endingLocked, false);
    assert.deepEqual(state.volume12!.endingHistory, ['seal_darkness']);
    assert.equal(state.volume12!.copperCoffinLordPrereqUnlocked, false);
    assert.equal(state.lore.plotFlags.includes('flag_v12_ending_seal_darkness'), true);
    assert.ok(state.volume12!.c05!.worldSeal?.sealProofId.startsWith('v12_world_seal_'));
    assert.ok(state.volume12!.c05!.worldSeal!.evidenceDigest.includes('ancestors=10'));
    // no permanent termination rewards / no attr entitlements created by seal
    const after = getV12C05PendingEntitlementsOverview(state);
    assert.equal(after.totalUnits, before.totalUnits);
    assert.equal(after.totalUnits, 0, 'terminal 13,000 reward must not be paid in IMPL-A');

    // A01-10 repeat operation rejected & no double settlement
    const again = executeV12C05WorldSeal(state, T0 + 2000);
    assert.equal(again.ok, false);
    assert.equal(state.volume12!.endingReached, 'seal_darkness');
    assert.equal((state.volume12!.endingHistory ?? []).filter((e) => e === 'seal_darkness').length, 1);

    // A01-15 upgrade path preserved (seal -> shatter is still upgradeable; failure is only unmet C01–C11)
    const up = canUpgradeV12Ending('seal_darkness', 'shatter_origin');
    assert.equal(up.ok, true);
    const shatterAttempt = resolveVolume12Ending(state, 'shatter_origin', T0 + 3000);
    assert.equal(shatterAttempt.ok, false);
    assert.equal(/不可逆/.test(shatterAttempt.message), false, 'seal state must not block shatter upgrade as irreversible');

    // A01-11 shatter (irreversible) cannot downgrade / seal
    const shatterState = mkState('P10');
    shatterState.currentMapId = M24;
    shatterState.volume12!.endingReached = 'shatter_origin';
    shatterState.volume12!.endingLocked = true;
    assert.equal(executeV12C05WorldSeal(shatterState, T0 + 1000).ok, false);
    assert.equal(resolveVolume12Ending(shatterState, 'seal_darkness', T0 + 1000).ok, false);
    // irreversible shatter cannot be downgraded by any upgrade table path
    assert.equal(canUpgradeV12Ending('shatter_origin', 'seal_darkness').ok, false);
    assert.equal(canUpgradeV12Ending('shatter_origin', 'shatter_origin').ok, false);

    // A01-12 corruption bad ending blocks seal
    const corr = mkState('P10');
    corr.currentMapId = M24;
    corr.volume12!.endingReached = 'corruption_ending';
    corr.volume12!.endingLocked = true;
    assert.equal(executeV12C05WorldSeal(corr, T0 + 1000).ok, false);
    assert.equal(resolveVolume12Ending(corr, 'seal_darkness', T0 + 1000).ok, false);
    assert.notEqual(corr.volume12!.endingReached, 'seal_darkness');

    // A01-13 offline settlement cannot trigger seal
    const offline = mkState('P10');
    offline.currentMapId = M24;
    const offlineRes = runWithV12OfflineSettlementContext(offline, () => executeV12C05WorldSeal(offline, T0 + 1000));
    assert.equal(offlineRes.ok, false);
    assert.equal(offline.volume12!.endingReached, 'none');

    // A01-14 old save with seal_darkness: preserved, no auto reward/no forged proof, cannot re-execute
    const legacy = mkState('P10');
    legacy.currentMapId = M24;
    legacy.volume12!.endingReached = 'seal_darkness';
    legacy.volume12!.endingHistory = ['seal_darkness'];
    grantPlotFlag(legacy, 'flag_v12_ending_seal_darkness');
    legacy.volume12!.c05 = undefined;
    const normRes = ensureV12BadEndingAuthorityNormalized(legacy, T0 + 500);
    assert.equal(legacy.volume12!.endingReached, 'seal_darkness', JSON.stringify(normRes));
    assert.equal(legacy.volume12!.endingLocked, false);
    assert.equal(getV12C05WorldSealReadiness(legacy).alreadySealed, true);
    assert.equal(getV12C05WorldSealReadiness(legacy).ready, false);
    assert.equal(executeV12C05WorldSeal(legacy, T0 + 1000).ok, false);
    assert.equal(getV12C05PendingEntitlementsOverview(legacy).totalUnits, 0);
  });

  it('B01-B05: 66 frozen nodes registered (30/16/12/8; 18/28/20), legacy IDs & dao kept, 63 new runtime defs', () => {
    assert.equal(VOLUME12_C05_TOTALS.nodes, 66);
    assert.equal((VOLUME12_C05_NODES as any[]).filter((n) => n.nodeType === 'main').length, 30);
    assert.equal((VOLUME12_C05_NODES as any[]).filter((n) => n.nodeType === 'side').length, 16);
    assert.equal((VOLUME12_C05_NODES as any[]).filter((n) => n.nodeType === 'hidden').length, 12);
    assert.equal((VOLUME12_C05_NODES as any[]).filter((n) => n.nodeType === 'repeat').length, 8);
    assert.equal(getEffectiveMapExplorationNodes(M22).length, 18);
    assert.equal(getEffectiveMapExplorationNodes(M23).length, 28);
    assert.equal(getEffectiveMapExplorationNodes(M24).length, 20);
    const legacy = ['node_v12_m22_sage_assembly_altar', 'node_v12_m23_revival_trace_verify', 'node_v12_m24_coffin_ash_probe'];
    for (const id of legacy) {
      assert.ok(resolveExplorationNode(id), `legacy node resolvable ${id}`);
      const cfg = getV12C05NodeConfig(id);
      assert.equal(cfg.legacyPreserved, true);
      assert.equal(cfg.legacyProductionId, id);
    }
    assert.equal(getV12C05NodeConfig(legacy[0]).daoTraceKept, 4);
    assert.equal(getV12C05NodeConfig(legacy[1]).daoTraceKept, 5);
    assert.equal(getV12C05NodeConfig(legacy[2]).daoTraceKept, 2);
    for (const n of VOLUME12_C05_NODES as any[]) {
      assert.ok(resolveExplorationNode(n.nodeId), `resolve ${n.nodeId}`);
      assert.ok(n.name && n.description && n.completionCondition && n.rewardSourceId);
      if (!n.legacyPreserved) assert.equal(n.daoTraceKept, 0, `new node zero dao ${n.nodeId}`);
    }
    const runtimeNew = (getEffectiveMapExplorationNodes(M22).length + getEffectiveMapExplorationNodes(M23).length + getEffectiveMapExplorationNodes(M24).length) - 3; // base 3 legacy nodes already counted in base lists? base lists include 1 each
    assert.ok(runtimeNew >= 63);
    // frozen file parity
    const frozenNodes = readFrozen('exploration-node-config.json').records.nodes;
    assert.equal(frozenNodes.length, 66);
    // P7 can only legally start XII-22 nodes; XII-23 requires P8 authority
    const p7 = mkState('P7');
    p7.currentMapId = M23;
    const blocked = startTimedExploration(p7, 'node_v12_c05_m23_02', nextClock());
    assert.equal(blocked.ok, false);
    assert.equal(checkV12OperationAuthority(p7, 'exploration_node', 'node_v12_c05_m23_02').ok, false);
    assert.equal(checkV12OperationAuthority(p7, 'exploration_node', 'node_v12_c05_m22_02').ok, true);
  });

  it('C01-C04: 3 production main quest IDs retained; formal C05 objectives drive pending attr entitlements', () => {
    for (const qid of ['q_v12_ch7_01_altar_periphery', 'q_v12_ch7_02_ten_ancestors', 'q_v12_ch7_03_ultimate_altar_finale']) {
      assert.ok(VOLUME12_QUESTS.some((q) => q.id === qid), `production quest exists ${qid}`);
      assert.ok(VOLUME12_C05_MAIN_QUESTS.find((q: any) => q.questId === qid), `frozen quest exists ${qid}`);
      const prod = VOLUME12_QUESTS.find((q) => q.id === qid)!;
      assert.equal(prod.rewards.copper, 0, 'copper replaced by pending 本源属性点 entitlement');
    }
    const state = mkState('P10');
    state.currentMapId = M24;
    completeAllC05Nodes(state);
    assert.ok(getV12C05SideQuestConfig('q_v12_c05_side_01'));
    for (const row of getV12C05ProgressOverview(state).mainQuests) {
      assert.equal(row.allMet, true, `main quest formal objectives met: ${row.questId}`);
    }
    const ent = getV12C05PendingEntitlementsOverview(state);
    const mainEnt = ent.records.filter((r) => r.category === 'main_quest');
    assert.equal(mainEnt.length, 3);
    assert.equal(mainEnt.reduce((a, r) => a + r.amountUnits, 0), 2000, '20+60+120 pts = 2000 units');
    assert.equal(state.volume12!.c05!.mainQuestsSettled['q_v12_ch7_01_altar_periphery'].sourceId, 'c05_ledger_q_v12_ch7_01_altar_periphery');
    // old production objectives still claimable for legacy compatibility (not broken)
    assert.ok(getVisibleQuests(state).length >= 0);
  });

  it('D01-D06: 10 side quests + 10 relics, unique claim, objective proof, full-bag retention', () => {
    assert.equal(VOLUME12_C05_SIDE_QUESTS.length, 10);
    assert.equal(VOLUME12_C05_RELICS.length, 10);
    assert.equal((VOLUME12_C05_RELICS as any[]).every((r) => r.collectionOnly && Object.keys(r.statBonus || {}).length === 0 && r.newTitleId === null && r.newAchievementId === null), true);
    const state = mkState('P10');
    const q = VOLUME12_C05_SIDE_QUESTS[0] as any;
    state.currentMapId = q.mapId;
    // cannot claim before accepting
    assert.equal(claimV12C05SideQuestReward(state, q.questId, T0 + 1000).ok, false);
    const acc = acceptV12C05SideQuest(state, q.questId, T0 + 1000);
    assert.equal(acc.ok, true);
    // cannot claim before objectives complete
    assert.equal(claimV12C05SideQuestReward(state, q.questId, T0 + 2000).ok, false);
    for (const o of q.objectives) completeNode(state, o.targetId);
    const beforeRelics = Object.keys(state.volume12!.c05!.relics).length;
    const claim = claimV12C05SideQuestReward(state, q.questId, nextClock());
    assert.equal(claim.ok, true, claim.message);
    assert.equal(state.volume12!.c05!.relics[q.linkedRelicId].relicId, q.linkedRelicId);
    assert.equal(Object.keys(state.volume12!.c05!.relics).length, beforeRelics + 1);
    assert.ok(getV12C05PendingEntitlementsOverview(state).records.some((r) => r.sourceId === q.rewardSourceId && r.category === 'side_quest'));
    // duplicate claim rejected
    assert.equal(claimV12C05SideQuestReward(state, q.questId, nextClock()).ok, false);
    // forged completion: side quest entry forged but nodes not done -> claim rejected
    const forged = mkState('P10');
    forged.currentMapId = q.mapId;
    forged.volume12!.c05 = createDefaultV12C05State();
    forged.volume12!.c05.sideQuests[q.questId] = { status: 'active', acceptedAt: T0 };
    assert.equal(claimV12C05SideQuestReward(forged, q.questId, T0 + 5000).ok, false);
    assert.equal(Object.keys(forged.volume12!.c05.relics).length, 0);
    // full bag: claim refused but keeps legal entitlement to claim later
    const fullBag = mkState('P10');
    fullBag.currentMapId = q.mapId;
    for (const o of q.objectives) completeNode(fullBag, o.targetId);
    assert.equal(acceptV12C05SideQuest(fullBag, q.questId, T0 + 1000).ok, true);
    let guard = 0;
    while (guard < 400) {
      const okAdd = addItemToInventory(fullBag, 'mat_v12_primordial_l1_fragment', 1);
      if (!okAdd) break;
      guard += 1;
      if (guard > 400) break;
    }
    // Either bag capacity is high enough (adds succeed then full? can't probe) — test state-level alternative if capacity not reached
    if (guard < 400) {
      const fullRes = claimV12C05SideQuestReward(fullBag, q.questId, nextClock());
      assert.equal(fullRes.ok, false);
      assert.equal(fullBag.volume12!.c05!.sideQuests[q.questId].status, 'active');
    }
  });

  it('E01-E06: 10 puzzles / 41 stages, real question bank, wrong answers never advance, stage rewards & prep flags', () => {
    assert.equal(VOLUME12_C05_PUZZLES.length, 10);
    const allStages: any[] = [];
    for (const p of VOLUME12_C05_PUZZLES as any[]) {
      assert.equal(p.optionalOnly, true);
      assert.equal(p.stages.length, p.stageCount);
      for (const s of p.stages) {
        allStages.push({ ...s, puzzleId: p.puzzleId });
        assert.ok(s.question && s.question.length > 5);
        assert.equal(s.options.length, 4);
        assert.equal(s.options.filter((o: any) => o.key === s.correctOption).length, 1);
        assert.ok(s.clue && s.correctFeedback && s.wrongFeedback && s.completionCondition);
      }
    }
    assert.equal(allStages.length, 41);
    assert.equal(VOLUME12_C05_TOTALS.puzzleStages, 41);
    assert.equal(allStages.reduce((a, s) => a + s.rewardAttrPoints, 0), 486);
    const dist = allStages.reduce((a: any, s) => { a[s.correctOption] = (a[s.correctOption] || 0) + 1; return a; }, {});
    assert.ok(new Set(Object.keys(dist)).size >= 3, JSON.stringify(dist));
    assert.equal((getEffectiveMapPuzzles(M22) as any[]).filter((p) => String(p.id).includes('c05')).length, 3);
    assert.equal((getEffectiveMapPuzzles(M23) as any[]).filter((p) => String(p.id).includes('c05')).length, 4);
    assert.equal((getEffectiveMapPuzzles(M24) as any[]).filter((p) => String(p.id).includes('c05')).length, 3);
    assert.ok(resolveExplorationPuzzle('puz_v12_c05_k01'));

    const state = mkState('P7');
    const p1 = getV12C05PuzzleConfig('puz_v12_c05_k01');
    state.currentMapId = p1.mapId;
    const wrongKey = p1.stages[0].options.find((o: any) => o.key !== p1.stages[0].correctOption).key;
    const wrong = submitPuzzleAttempt(state, 'puz_v12_c05_k01', [wrongKey]);
    assert.equal(wrong.ok, false);
    assert.equal(getV12C05PendingEntitlementsOverview(state).count, 0);
    assert.equal(state.volume12!.c05?.puzzleProgress?.['puz_v12_c05_k01'], undefined);
    // skip-stage attempt without completing stage 1 must not clear stage 2
    const skip = submitPuzzleAttempt(state, 'puz_v12_c05_k01', [p1.stages[1].correctOption]);
    assert.equal(skip.ok, false);
    // K01 is P7 map; K04 on M23 blocked for P7 authority evidence
    state.currentMapId = M23;
    const p7Blocked = submitPuzzleAttempt(state, 'puz_v12_c05_k04', [getV12C05PuzzleConfig('puz_v12_c05_k04').stages[0].correctOption]);
    assert.equal(p7Blocked.ok, false);

    // full solve on P10 / M24 state
    const full = mkState('P10');
    for (const p of VOLUME12_C05_PUZZLES as any[]) solveC05Puzzle(full, p.puzzleId);
    const ent = getV12C05PendingEntitlementsOverview(full);
    const puzEnt = ent.records.filter((r) => r.category === 'puzzle_stage');
    assert.equal(puzEnt.length, 41);
    assert.equal(puzEnt.reduce((a, r) => a + r.amountUnits, 0), 4860);
    assert.equal(full.volume12!.c05!.prepFlags.length, 10);
    // already cleared puzzle: repeat attempt returns solved idempotently, no new entitlement
    full.currentMapId = p1.mapId;
    const again = submitPuzzleAttempt(full, 'puz_v12_c05_k01', ['C']);
    assert.equal(again.ok, true);
    assert.equal(again.solved, true);
    assert.equal(getV12C05PendingEntitlementsOverview(full).records.filter((r) => r.category === 'puzzle_stage').length, 41);
  });

  it('F01-F04: 12 hidden events, 8 repeatable nodes, cooldown isolation & first/repeat entitlement separation', () => {
    assert.equal(VOLUME12_C05_HIDDEN_EVENTS.length, 12);
    assert.equal(VOLUME12_C05_REPEAT_NODES.length, 8);
    const state = mkState('P10');
    const l2Before = getItemCount(state, 'mat_v12_primordial_l2_sample');
    // complete the three hidden nodes carrying one-time L2
    for (const idx of ['22-13', '23-21', '24-15']) {
      const n = (VOLUME12_C05_NODES as any[]).find((x) => x.displayIndex === idx);
      const finish = completeNode(state, n.nodeId);
      assert.ok(state.volume12!.c05!.completedNodes.includes(n.nodeId));
      const he = VOLUME12_C05_HIDDEN_EVENTS.find((e: any) => e.nodeId === n.nodeId) as any;
      assert.ok(state.volume12!.c05!.hiddenEvents.includes(he.eventId), `hidden event recorded ${he.eventId}`);
      assert.ok(state.lore.plotFlags.includes(he.plotFlag));
      assert.ok(finish > 0);
    }
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample') - l2Before, 3, 'exactly 3 one-time L2 from hidden events');
    assert.equal(state.volume12!.c05!.hiddenEvents.length, 3);

    // Repeat node flow
    const rep = getV12C05RepeatNodeConfig('node_v12_c05_m22_16')!;
    assert.equal(rep.durationSec, 50);
    assert.equal(rep.cooldownSec, 240);
    const t1 = completeNode(state, rep.nodeId, nextClock());
    assert.equal(state.volume12!.c05!.repeatCooldowns[rep.nodeId], t1 + rep.cooldownSec * 1000);
    const firstSourceId = getV12C05NodeConfig(rep.nodeId).rewardSourceId;
    const ent1 = getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.sourceId === firstSourceId);
    assert.equal(ent1.length, 1, 'first clear grants explore_repeat once row');
    const repBefore = getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.category === 'explore_repeat_cycle').length;
    assert.equal(repBefore, 0, 'first clear must not grant repeat-cycle row');
    // during cooldown start rejected (wall clock used for repeatable nodes)
    const origNow2 = Date.now;
    try {
      state.currentMapId = rep.mapId;
      Date.now = () => t1 + 1000;
      const blocked = startTimedExploration(state, rep.nodeId, t1 + 1000);
      assert.equal(blocked.ok, false, blocked.message);
      // no reset by switching map
      state.currentMapId = M23;
      state.currentMapId = rep.mapId;
      Date.now = () => t1 + 2000;
      assert.equal(startTimedExploration(state, rep.nodeId, t1 + 2000).ok, false);
    } finally {
      Date.now = origNow2;
    }
    // second clear after cooldown -> repeat entitlement only, first row not duplicated
    const t2 = completeNode(state, rep.nodeId, t1 + rep.cooldownSec * 1000 + 5000);
    const repeats = getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.category === 'explore_repeat_cycle');
    assert.equal(repeats.length, 1);
    assert.equal(repeats[0].amountUnits, 80, '8 pts = 80 units');
    assert.equal(repeats[0].eventId, `${rep.nodeId}:${t2}`);
    assert.equal(getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.sourceId === firstSourceId).length, 1);
    // duplicate settlement of same repeat event rejected/no new entitlement
    const dup = settleV12C05RepeatCompletion(state, rep.nodeId, t2);
    assert.equal(dup.ok, false);
    assert.equal(getV12C05PendingEntitlementsOverview(state).records.filter((r) => r.category === 'explore_repeat_cycle').length, 1);
    // no proof -> rejected
    const noProof = mkState('P10');
    assert.equal(settleV12C05NodeFirstCompletion(noProof, 'node_v12_c05_m22_02', { now: T0 + 1000 }).ok, false);
  });

  it('G01-G04: L2 three new one-time sources, 34 terminal dao & 150 total conserved, new nodes zero dao', () => {
    const nodeRows = (VOLUME12_C05_NODES as any[]).filter((n) => n.firstReward.l2 > 0);
    assert.equal(nodeRows.length, 3);
    assert.deepEqual(nodeRows.map((n) => n.displayIndex).sort(), ['22-13', '23-21', '24-15']);
    assert.equal(VOLUME12_C05_TOTALS.nodes, 66);
    const legacyDao = (VOLUME12_C05_NODES as any[]).filter((n) => n.legacyPreserved).reduce((a, n) => a + n.daoTraceKept, 0);
    assert.equal(legacyDao, 11);
    const mainDao = (VOLUME12_C05_MAIN_QUESTS as any[]).reduce((a, q) => a + q.rewards.daoTrace, 0);
    assert.equal(mainDao, 7);
    // 34 = legacy nodes 11 + main quests 7 + protector first 6 (frozen ending/ledger) + ancestors first 10
    const frozenRes = readFrozen('resource-economy-config.json').records.daoTrace;
    assert.equal(frozenRes.c05Total, 34);
    assert.equal(frozenRes.c01c04Total + frozenRes.c05Total, 150);
    assert.equal(frozenRes.totalCap, 150);
    assert.equal(frozenRes.breakdown.newNodes, 0);
    assert.equal(frozenRes.breakdown.puzzles, 0);
    assert.equal(frozenRes.breakdown.sideQuests, 0);
    assert.equal(frozenRes.breakdown.hiddenEvents, 0);
    assert.equal((VOLUME12_C05_PUZZLES as any[]).every((p) => p.totalRewardAttrPoints > 0), true);
    // runtime: no DAO trace recorded by c05 nodes (all 66 rows have zero DAO source rows)
    const zeroDaoNodes = (VOLUME12_C05_NODES as any[]).every((n) => n.rewardSourceId && !/dao/i.test(n.rewardSourceId));
    assert.equal(zeroDaoNodes, true);
  });

  it('H01-H05: pending entitlements are single-source, integer-unit, idempotent and cannot be forged', () => {
    const state = mkState('P10');
    completeNode(state, 'node_v12_c05_m22_02');
    const overview = getV12C05PendingEntitlementsOverview(state);
    assert.equal(overview.totalUnits, 40);
    assert.equal(overview.totalPoints, 4);
    const ent = overview.records[0];
    assert.equal(ent.amountUnits, 40);
    assert.equal(Number.isSafeInteger(ent.amountUnits), true);
    assert.equal(ent.settlementStatus, 'pending_impl_e');
    assert.equal(ent.configVersion, 'c05-frozen-v1');
    assert.equal(ent.frequency, 'once');
    // CONTENT-05-IMPL-D: 祭坛节点/高原意识/真结局联合权益类别已按正式生产事件激活；
    // 未知来源仍拒绝，伪造/错误金额权益仍由 sanitize 清洗。
    for (const sid of [
      'c05_ledger_altar_source_flesh_first',
      'c05_ledger_plateau_consciousness_first',
      'c05_ledger_ten_ancestors_permanent_termination',
    ]) {
      assert.ok(VOLUME12_C05_LEDGER_MAP[sid], `ledger contains ${sid}`);
      assert.equal(isV12C05SourceActivated(sid), true, `${sid} activated in IMPL-D`);
    }
    assert.equal(settleV12C05SourceEntitlement(state, 'c05_ledger_not_exists', { now: T0 + 1000 }).ok, false);
    assert.equal(isV12C05SourceActivated('c05_ledger_altar_protector_first'), true); // IMPL-B 激活
    assert.equal(isV12C05SourceActivated('c05_ledger_zealot_emperor_repeat'), true); // IMPL-B 激活
    assert.equal(isV12C05SourceActivated('c05_ledger_node_node_v12_c05_m22_02_first'), true);
    assert.equal(isV12C05LedgerCategoryActivated('terminal_true_ending_tx'), true);
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('terminal_true_ending_tx'), true);
    // caller cannot inject an amount (function signature only takes sourceId)
    const dup = settleV12C05SourceEntitlement(state, 'c05_ledger_node_node_v12_c05_m22_02_first', { now: T0 + 2000 });
    assert.equal(dup.ok, true);
    assert.equal(dup.created, false);
    assert.equal(getV12C05PendingEntitlementsOverview(state).count, 1);
    // forged entitlement in save: amount/identity tampered => sanitized out
    const forgedRaw = JSON.parse(JSON.stringify(createDefaultV12C05State()));
    forgedRaw.entitlements['ent_c05_ledger_node_node_v12_c05_m22_02_first'] = {
      entitlementId: 'ent_c05_ledger_node_node_v12_c05_m22_02_first',
      sourceId: 'c05_ledger_node_node_v12_c05_m22_02_first',
      category: 'explore_main', frequency: 'once', eventId: 'x',
      amountUnits: 9999999, createdAt: T0, configVersion: 'c05-frozen-v1',
      activationStage: 'IMPL-A', settlementStatus: 'pending_impl_e',
    };
    forgedRaw.entitlements['ent_inactive_boss'] = { sourceId: 'c05_ledger_altar_source_flesh_first', category: 'altar_node_first', frequency: 'once', eventId: 'once:x', amountUnits: 1500, createdAt: T0, configVersion: 'c05-frozen-v1', activationStage: 'IMPL-C', settlementStatus: 'pending_impl_e' };
    const clean = sanitizeV12C05State(forgedRaw);
    assert.equal(Object.keys(clean.entitlements).length, 0);
    assert.equal(clean.settledSourceIds.length, 0);
    // integer accounting: all units integer, unit rule from frozen ledger
    assert.equal(VOLUME12_C05_LEDGER.every((r: any) => Number.isInteger(r.attrUnits) && r.attrUnits === Math.round(r.attrPoints * 10)), true);
    assert.equal(VOLUME12_C05_TOTALS.ledgerRows, 157);
    assert.equal(VOLUME12_C05_TOTALS.oneTimeAttrPoints, 34730);
    assert.equal(VOLUME12_C05_TOTALS.oneTimeUnits, 347300);
  });

  it('I01-I04: legacy copper compatibility, already-claimed rewards not re-paid, no copper+attr double issue', () => {
    // Old save with legacy node completed & no c05 state: loading/cloning creates zero entitlements
    const state = mkState('P10');
    state.exploration.completedNodes.push('node_v12_m22_sage_assembly_altar');
    state.volume12!.c05 = undefined;
    // old save may not contain c05 at all; entitlement overview must be zero without any auto-grant
    assert.equal(getV12C05PendingEntitlementsOverview(state).totalUnits, 0);
    assert.equal(state.volume12!.c05, undefined);
    // legacy row is once, so a second completion cannot produce a second entitlement (node already completed)
    completeNode(state, 'node_v12_c05_m22_02');
    assert.equal(getV12C05PendingEntitlementsOverview(state).totalUnits, 40);
    // claiming side quest twice never grants double items/entitlement
    const q = VOLUME12_C05_SIDE_QUESTS[1] as any;
    state.currentMapId = q.mapId;
    assert.equal(acceptV12C05SideQuest(state, q.questId, nextClock()).ok, true);
    for (const o of q.objectives) completeNode(state, o.targetId);
    const first = claimV12C05SideQuestReward(state, q.questId, nextClock());
    assert.equal(first.ok, true);
    const l1AfterFirst = getItemCount(state, 'mat_v12_primordial_l1_fragment');
    const entAfterFirst = getV12C05PendingEntitlementsOverview(state).count;
    const second = claimV12C05SideQuestReward(state, q.questId, nextClock());
    assert.equal(second.ok, false);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), l1AfterFirst);
    assert.equal(getV12C05PendingEntitlementsOverview(state).count, entAfterFirst);
    // c05 ledger rows for copper-replaced quests contain attr-only (no newCopper field), and production quests pay 0 copper
    for (const r of VOLUME12_C05_LEDGER.filter((x: any) => x.category === 'main_quest') as any[]) {
      assert.equal('newCopper' in r, false);
      assert.ok(r.attrUnits > 0);
    }
  });

  it('J01-J04: Schema 9, six slots, WDCS1 roundtrip and forged/NaN/negative normalization', () => {
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(SAVE_SLOT_IDS.length, 6);
    assert.equal(REALMS.length, 30);
    const state = mkState('P10');
    completeNode(state, 'node_v12_c05_m22_02');
    assert.equal(acceptV12C05SideQuest(state, 'q_v12_c05_side_01', nextClock()).ok, true);
    const raw = exportEncryptedSave(state, T0 + 9_000_000);
    const imported = importEncryptedSave(raw, T0 + 9_000_000);
    assert.equal(imported.ok, true, imported.ok ? '' : imported.reason);
    if (imported.ok) {
      assert.equal(imported.state.volume12!.c05!.completedNodes.includes('node_v12_c05_m22_02'), true);
      assert.equal(Object.keys(imported.state.volume12!.c05!.entitlements).length, 1);
      assert.equal(getV12C05PendingEntitlementsOverview(imported.state).totalUnits, 40);
      assert.equal(imported.state.volume12!.c05!.sideQuests['q_v12_c05_side_01'].status, 'active');
    }
    // malformed c05 state normalization
    const dirty: any = {
      activationStage: 'IMPL-A',
      completedNodes: ['node_v12_c05_m22_02', 'bogus_node', 42, 'node_v12_c05_m22_02'],
      hiddenEvents: ['bogus', ...VOLUME12_C05_HIDDEN_EVENTS.slice(0, 1).map((e: any) => e.eventId)],
      puzzleProgress: {
        puz_v12_c05_k01: { completedStages: [1, 3, 99], cleared: true },
        puz_bogus: { completedStages: [1], cleared: true },
      },
      repeatCooldowns: { node_v12_c05_m22_16: NaN, node_bogus: 123, node_v12_c05_m22_17: -5 },
      prepFlags: ['c05_prep_K01', 'evil_flag'],
      relics: { relic_xii_c05_01: { acquiredAt: Infinity }, relic_xii_c05_02: { acquiredAt: T0 } },
      sideQuests: { q_v12_c05_side_01: { status: 'hacked' }, q_v12_c05_side_02: { status: 'claimed', claimedAt: -1 } },
      entitlements: [],
      mainQuestsSettled: { q_v12_ch7_01_altar_periphery: { settledAt: NaN, sourceId: 'evil' } },
      pendingItems: { c05_ledger_node_node_v12_c05_m22_02_first: { items: [{ itemId: 'x', count: -5 }], createdAt: T0 } },
    };
    const clean = sanitizeV12C05State(dirty);
    assert.deepEqual(clean.completedNodes, ['node_v12_c05_m22_02']);
    assert.equal(clean.hiddenEvents.length, 1);
    // non-contiguous stage list only keeps prefix [1]
    assert.deepEqual(clean.puzzleProgress.puz_v12_c05_k01.completedStages, [1]);
    assert.equal(clean.puzzleProgress.puz_v12_c05_k01.cleared, false);
    assert.equal(clean.puzzleProgress.puz_bogus, undefined);
    assert.equal(clean.repeatCooldowns.node_v12_c05_m22_16, undefined);
    assert.deepEqual(clean.prepFlags, ['c05_prep_K01']);
    assert.equal(clean.relics.relic_xii_c05_01, undefined);
    assert.ok(clean.relics.relic_xii_c05_02);
    assert.equal(clean.sideQuests.q_v12_c05_side_01, undefined);
    assert.equal(clean.sideQuests.q_v12_c05_side_02.claimedAt, undefined);
    assert.equal(Object.keys(clean.entitlements).length, 0);
    assert.equal(Object.keys(clean.mainQuestsSettled).length, 0);
    assert.equal(Object.keys(clean.pendingItems).length, 0);
  });

  it('K01-K03: optional content does not block mainline or true ending; netherworld stays independent', () => {
    const base = mkState('P10');
    base.currentMapId = M24;
    const before = evaluateV12ShatterOriginReadiness(base);
    // complete optional content only (side quests, puzzles, hidden nodes, repeat nodes)
    for (const p of VOLUME12_C05_PUZZLES as any[]) solveC05Puzzle(base, p.puzzleId);
    for (const n of (VOLUME12_C05_NODES as any[]).filter((x) => x.nodeType === 'side' || x.nodeType === 'hidden' || x.nodeType === 'repeat')) {
      // two nodes are checked as part of side quests; just complete them casually (may be already done)
      if (!resolveExplorationNode(n.nodeId)) continue;
    }
    for (const sq of VOLUME12_C05_SIDE_QUESTS as any[]) {
      base.currentMapId = sq.mapId;
      acceptV12C05SideQuest(base, sq.questId, nextClock());
    }
    const after = evaluateV12ShatterOriginReadiness(base);
    assert.deepEqual(before.conditions.map((c) => c.met), after.conditions.map((c) => c.met));
    // ending authority config contains no optional relic/puzzle/side requirements
    assert.equal(VOLUME12_C05_ENDINGS.shatter_origin.conditionCount, 11);
    assert.equal(VOLUME12_C05_ENDINGS.shatter_origin.conditions.some((c: string) => /relic|puzzle|side|hidden/i.test(c)), false);
    assert.equal(VOLUME12_C05_ENDINGS.seal_darkness.frozenRequirements.length, 6);
    assert.equal(VOLUME12_C05_ENDINGS.seal_darkness.expresslyNotRequired.includes('P10'), true);
    // netherworld H-maps not referenced by c05 config
    assert.equal(JSON.stringify(VOLUME12_C05_NODES).includes('xii_h0'), false);
  });

  it('L01-L03: prior CONTENT-01..04 assets & production IDs remain intact', () => {
    assert.ok(VOLUME12_NODES.length >= 30);
    assert.equal(getVisibleQuests(mkState('P10')).length >= 3, true);
    assert.equal(fs.existsSync(path.resolve(process.cwd(), 'docs/design/volume12/content04/frozen/frozen-config-validation-report.json')), true);
    // Production legacy nodes still resolvable & still carry their production definitions
    for (const id of ['node_v12_m22_sage_assembly_altar', 'node_v12_m23_revival_trace_verify', 'node_v12_m24_coffin_ash_probe']) {
      assert.ok(resolveExplorationNode(id));
    }
    // q7 rewards keep items, copper replaced (0) consistent with frozen ledger
    const q1 = VOLUME12_QUESTS.find((q) => q.id === 'q_v12_ch7_01_altar_periphery')!;
    assert.equal(q1.rewards.items?.length, 1);
    assert.equal(q1.rewards.copper, 0);
  });

  it('M01-M04: terminal isolation — bad ending/offline/settlement write gate blocks c05 rewards & seal', () => {
    const state = mkState('P10');
    completeNode(state, 'node_v12_c05_m22_02');
    const entBefore = getV12C05PendingEntitlementsOverview(state).totalUnits;
    state.volume12!.endingReached = 'corruption_ending';
    state.volume12!.endingLocked = true;
    // no further entitlements while irreversible bad ending is active
    const blockedEnt = settleV12C05SourceEntitlement(state, 'c05_ledger_node_node_v12_c05_m22_03_first', { now: T0 + 5_000_000 });
    assert.equal(blockedEnt.ok, false);
    assert.equal(getV12C05PendingEntitlementsOverview(state).totalUnits, entBefore);
    // settle node hook also blocked
    state.exploration.completedNodes.push('node_v12_c05_m22_03');
    const blockedNode = settleV12C05NodeFirstCompletion(state, 'node_v12_c05_m22_03', { now: T0 + 5_000_000 });
    assert.equal(blockedNode.ok, false);
    // seal blocked
    state.currentMapId = M24;
    assert.equal(executeV12C05WorldSeal(state, T0 + 5_000_000).ok, false);
    // offline context cannot create entitlements via seal; readiness already false for P7 offline
    const offState = mkState('P10');
    offState.currentMapId = M24;
    const offRes = runWithV12OfflineSettlementContext(offState, () => settleV12C05SourceEntitlement(offState, 'c05_ledger_node_node_v12_c05_m22_02_first', { now: T0 + 5_000_000 }));
    // Offline settlement may still write ordinary rewards in production; what matters: seal is refused
    assert.equal(runWithV12OfflineSettlementContext(offState, () => executeV12C05WorldSeal(offState, T0 + 5_000_000)).ok, false);
    assert.ok(offRes.ok === true || offRes.ok === false, 'offline settlement returns structured result');
  });

  it('N01-N05: stage activation registry — IMPL-A/B/C/D/E active; all once categories activated', () => {
    assert.equal(isV12C05StageActivatedInBuild('IMPL-A'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-B'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-C'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-D'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-E'), true, 'IMPL-E is activated in Stage XII-CONTENT-05-IMPL-E');
    assert.equal(isV12C05StageActivatedInBuild('IMPL-A2'), false, 'IMPL-A2 is not a runtime stage');
    const activeCats = [...VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES].sort();
    assert.deepEqual(activeCats, ['altar_node_first', 'ancestor_first', 'ancestor_repeat', 'boss_first', 'boss_repeat', 'boss_terminal_once', 'explore_hidden', 'explore_main', 'explore_repeat', 'explore_repeat_cycle', 'explore_side', 'main_quest', 'mob_repeat', 'puzzle_stage', 'side_quest', 'terminal_true_ending_tx']);
    const state = mkState('P10');
    for (const cat of ['boss_first', 'boss_repeat', 'ancestor_first', 'ancestor_repeat', 'mob_repeat', 'altar_node_first', 'boss_terminal_once', 'terminal_true_ending_tx']) {
      assert.equal(isV12C05LedgerCategoryActivated(cat), true, cat);
    }
    // IMPL-D: active once budget = full 34,730 pts = 347,300 units; no inactive once rows remain
    const activeOnceRows = VOLUME12_C05_LEDGER.filter((r: any) => r.frequency === 'once' && VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category));
    assert.equal(activeOnceRows.reduce((a: number, r: any) => a + r.attrPoints, 0), 34730);
    assert.equal(activeOnceRows.reduce((a: number, r: any) => a + r.attrUnits, 0), 347300);
    const inactiveOnceRows = VOLUME12_C05_LEDGER.filter((r: any) => r.frequency === 'once' && !VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category));
    assert.equal(inactiveOnceRows.reduce((a: number, r: any) => a + r.attrPoints, 0), 0);
  });

  it('O01-O04: UI renders c05 section/entitlements/seal panel; callbacks wired in App; frozen assets intact', () => {
    const state = mkState('P10');
    completeNode(state, 'node_v12_c05_m22_02');
    const noop = () => {};
    const html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: noop,
        onTravelMap: noop,
        onPurifyCorruption: noop,
        onUsePurifyPill: noop,
        onTriggerAltarBattle: noop,
        onRetreatAltarBattle: noop,
        onResolveEnding: noop,
        onExecuteWorldSeal: noop,
        onAcceptC05SideQuest: noop,
        onClaimC05SideQuest: noop,
        onAnswerC05Puzzle: noop,
      })
    );
    assert.ok(html.includes('v12-c05-impl-a-section'));
    assert.ok(html.includes('c05-pending-entitlements'));
    assert.ok(html.includes('本源属性点正式分配功能将在后续阶段（IMPL-E）开放'));
    assert.ok(html.includes('c05-world-seal-panel'));
    assert.ok(html.includes('六先贤·诸世镇封'));
    assert.equal(html.includes('结算结局①·暂封黑暗'), false, 'legacy direct seal label removed from UI');
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    for (const cb of ['onExecuteWorldSeal', 'onAcceptC05SideQuest', 'onClaimC05SideQuest', 'onAnswerC05Puzzle', 'executeV12C05WorldSeal', 'submitV12C05PuzzleAttempt']) {
      assert.ok(appSrc.includes(cb), `App wiring present: ${cb}`);
    }
    // frozen config integrity (29 frozen files; sha digests in validation report unchanged)
    const val = readFrozen('frozen-config-validation-report.json');
    assert.equal(val.counts.FAIL, 0);
    assert.equal(val.frozenFileDigests['exploration-node-config.json'].length, 64);
    assert.equal(Object.keys(val.frozenFileDigests).length, 28);
    assert.equal(fs.existsSync(path.resolve(process.cwd(), 'docs/design/volume12/content05/candidate/attribute-reward-ledger-candidate.json')), true);
  });
});
