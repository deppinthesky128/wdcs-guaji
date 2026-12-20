import fs from 'node:fs';
import path from 'node:path';

import { VOLUME12_ALTAR_FINAL_MAP_ID } from '../../../../../../src/game/data/volume12WorldData';
import {
  V12_C06_BEYOND_PILL_IDS,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_MEMORIAL_ITEM_ID,
  V12_C06_TERMINAL_EQUIPMENT_IDS,
} from '../../../../../../src/game/data/volume12Content06FrozenData';
import {
  buildDPanelState,
  PANEL_NOW,
} from '../../../../../../src/game/testHelpers/volume12TerminalPanelFixture';
import {
  attackAltarSourceNode,
  ensureVolume12State,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from '../../../../../../src/game/systems/volume12System';
import {
  addItemToInventory,
  getItemCount,
  sellInventoryItem,
} from '../../../../../../src/game/systems/inventorySystem';
import { reconcileV12C06SaveNormalization } from '../../../../../../src/game/systems/volume12Content06State';
import {
  claimV12C06Achievement,
  claimV12C06MemorialToken,
  ensureV12C06State,
  exchangeAndConsumeV12C06BeyondPill,
  exchangeV12C06TerminalEquipment,
  executeV12C06OriginRefinement,
  settleV12C06CopperCoffinVictory,
  strengthenV12C06TerminalEquipment,
} from '../../../../../../src/game/systems/volume12Content06System';
import type { GameState, Volume12C06TerminalEquipmentId } from '../../../../../../src/game/types';

const OUT_DIR = path.join(process.cwd(), 'docs/audits/volume12/content06/final-fix');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MAT = {
  essence: 'mat_v12_c06_purification_essence',
  shard: 'mat_v12_c06_era_origin_shard',
  law: 'mat_v12_c06_primordial_law_crystal',
  wandao: 'mat_v12_c06_wan_dao_crystal',
  mark: 'mat_v12_c06_copper_coffin_mark',
} as const;

function makeTrueEndingState(now = PANEL_NOW + 10_000): GameState {
  const s = buildDPanelState('D3').state as GameState;
  s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  triggerAltarFinalBattle(s, 'sages', PANEL_NOW + 1_000);
  for (const idx of [0, 1, 2, 3] as const) {
    attackAltarSourceNode(s, idx, 5e30, PANEL_NOW + 2_000 + idx * 100);
  }
  const bossId = 'v12_boss_plateau_consciousness';
  if (!s.defeatedBosses.includes(bossId)) s.defeatedBosses.push(bossId);
  s.codex = s.codex ?? { monsters: {}, items: [], techniques: [], pets: [] };
  s.codex.monsters[bossId] = Math.max(1, s.codex.monsters[bossId] ?? 0);
  const v12 = ensureVolume12State(s);
  v12.plateauConsciousnessDefeated = true;
  v12.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  v12.altarFinalBattle.playerDeliveredFinalShatter = true;
  resolveVolume12Ending(s, 'shatter_origin', PANEL_NOW + 8_000);
  s.lastSavedAt = now;
  ensureV12C06State(s);
  reconcileV12C06SaveNormalization(s, now);
  return s;
}

function unlockAllPrereqs(s: GameState, now: number) {
  const c06 = ensureV12C06State(s);
  c06.visitedMaps = [
    'map_v12_c06_ex01_ember_plains',
    'map_v12_c06_ex02_ruined_realms_sea',
    'map_v12_c06_ex03_primordial_abyss',
    'map_v12_c06_ex04_myriad_annihilation_sky',
    'map_v12_c06_ex05_wan_dao_origin_hall',
    'map_v12_c06_ex06_past_burial_river',
    'map_v12_c06_ex07_present_heavens_silence',
    'map_v12_c06_ex08_future_originless_shore',
    'map_v12_c06_exb01_copper_coffin_arena',
  ];
  c06.unlockedMaps = [...c06.visitedMaps];
  c06.completedQuests = ['EX-Q01', 'EX-Q02', 'EX-Q03', 'EX-Q04', 'EX-Q05', 'EX-Q06', 'EX-Q07', 'EX-Q08'];
  c06.completedExploreNodes = [
    'node_v12_c06_ex01_m01', 'node_v12_c06_ex01_m02', 'node_v12_c06_ex01_m03', 'node_v12_c06_ex01_m04',
    'node_v12_c06_ex02_m01', 'node_v12_c06_ex02_m02', 'node_v12_c06_ex02_m03', 'node_v12_c06_ex02_m04',
    'node_v12_c06_ex03_m01', 'node_v12_c06_ex03_m02', 'node_v12_c06_ex03_m03', 'node_v12_c06_ex03_m04',
    'node_v12_c06_ex04_m01', 'node_v12_c06_ex04_m02', 'node_v12_c06_ex04_m03', 'node_v12_c06_ex04_m04',
    'node_v12_c06_ex05_m01', 'node_v12_c06_ex05_m02', 'node_v12_c06_ex05_m03', 'node_v12_c06_ex05_m04',
    'node_v12_c06_ex06_m01', 'node_v12_c06_ex06_m02', 'node_v12_c06_ex06_m03', 'node_v12_c06_ex06_m04',
    'node_v12_c06_ex07_m01', 'node_v12_c06_ex07_m02', 'node_v12_c06_ex07_m03', 'node_v12_c06_ex07_m04',
    'node_v12_c06_ex08_m01', 'node_v12_c06_ex08_m02', 'node_v12_c06_ex08_m03', 'node_v12_c06_ex08_m04',
  ];
  c06.puzzleProgress = {
    puzzle_v12_c06_01: { completed: true, solvedStages: [0, 1, 2, 3], attempts: 4, completedAt: now },
    puzzle_v12_c06_02: { completed: true, solvedStages: [0, 1, 2, 3], attempts: 4, completedAt: now },
    puzzle_v12_c06_03: { completed: true, solvedStages: [0, 1, 2, 3], attempts: 4, completedAt: now },
    puzzle_v12_c06_04: { completed: true, solvedStages: [0, 1, 2, 3], attempts: 4, completedAt: now },
    puzzle_v12_c06_05: { completed: true, solvedStages: [0, 1, 2, 3], attempts: 4, completedAt: now },
    puzzle_v12_c06_06: { completed: true, solvedStages: [0, 1, 2, 3], attempts: 4, completedAt: now },
    puzzle_v12_c06_07: { completed: true, solvedStages: [0, 1, 2, 3], attempts: 4, completedAt: now },
  } as any;
  c06.zoneAuth = {
    'EX-01': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
    'EX-02': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
    'EX-03': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
    'EX-04': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
  };
  c06.regionBossVictories = {
    c06_boss_ember_aggregate: { firstDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_burial_spirit: { firstDefeatedAt: now, killCount: 1 },
    c06_boss_primordial_guixu_beast: { firstDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_annihilation_avatar: { firstDefeatedAt: now, killCount: 1 },
  };
  c06.threeEraStoryEvidence = { past: true, present: true, future: true, convergence: true };
  c06.threeEraProofs = { past: true, present: true, future: true, convergence: true };
  s.codex = s.codex ?? { monsters: {}, items: [], techniques: [], pets: [] };
  for (const b of [
    'c06_boss_ember_aggregate',
    'c06_boss_myriad_burial_spirit',
    'c06_boss_primordial_guixu_beast',
    'c06_boss_myriad_annihilation_avatar',
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  ]) {
    if (!s.defeatedBosses.includes(b)) s.defeatedBosses.push(b);
    s.codex.monsters[b] = Math.max(1, s.codex.monsters[b] ?? 0);
  }
}

export function captureSnapshot(phase: 'before' | 'after') {
  const now = PANEL_NOW + 100_000;

  // 1. A03: Real T1..T4 victories -> attempt to claim 4 achievements + memorial token
  const sA03 = makeTrueEndingState(now);
  unlockAllPrereqs(sA03, now);
  let t = now;
  for (const tier of [1, 2, 3, 4] as const) {
    const res = settleV12C06CopperCoffinVictory(sA03, { tier, now: t, rng: () => 0.99 });
    if (!res.ok) throw new Error(`A03 settle tier ${tier} failed: ${res.reasonCode}`);
    t += 50_000_000;
  }
  const a03Achievements = [
    'ach_v12_c06_08_coffin_tier1',
    'ach_v12_c06_09_coffin_tier2',
    'ach_v12_c06_10_coffin_tier3',
    'ach_v12_c06_11_coffin_tier4',
  ].map((id) => ({ id, res: claimV12C06Achievement(sA03, id, t) }));
  const a03Memorial = claimV12C06MemorialToken(sA03);

  // 2. A02: Memorial token unlock -> sellInventoryItem -> reclaim
  const sA02 = makeTrueEndingState(now);
  unlockAllPrereqs(sA02, now);
  let t2 = now;
  for (const tier of [1, 2, 3, 4] as const) {
    const res = settleV12C06CopperCoffinVictory(sA02, { tier, now: t2, rng: () => 0.99 });
    if (!res.ok) throw new Error(`A02 settle tier ${tier} failed: ${res.reasonCode}`);
    t2 += 50_000_000;
  }
  if (phase === 'before') {
    const c06b = ensureV12C06State(sA02);
    c06b.copperCoffin.tierFirstCleared = { 1: true, 2: true, 3: true, 4: true };
    c06b.claimedC06OnceRewardIds.push('c06_rew_coffin_t4_first');
  }
  const memClaim1 = claimV12C06MemorialToken(sA02);
  const tok = sA02.inventory.find((i) => i.itemId === V12_C06_MEMORIAL_ITEM_ID);
  if (tok) tok.locked = false;
  const copperBefore = sA02.copper;
  const sellRes = tok ? sellInventoryItem(sA02, tok.uid, 1) : null;
  const copperDelta = sA02.copper - copperBefore;
  const reclaimRes = claimV12C06MemorialToken(sA02);

  // 3. A01: Evicted non-sequential UUID replay across 4 entrypoints
  const sA01 = makeTrueEndingState(now);
  unlockAllPrereqs(sA01, now);
  addItemToInventory(sA01, MAT.essence, 50_000);
  addItemToInventory(sA01, MAT.shard, 10_000);
  addItemToInventory(sA01, MAT.law, 10_000);
  addItemToInventory(sA01, MAT.wandao, 5_000);
  addItemToInventory(sA01, MAT.mark, 500);
  const uid1 = '550e8400-e29b-41d4-a716-446655440001';
  const uid2 = '550e8400-e29b-41d4-a716-446655440002';
  const uid3 = '550e8400-e29b-41d4-a716-446655440003';
  const uid4 = '550e8400-e29b-41d4-a716-446655440004';
  const pillId = V12_C06_BEYOND_PILL_IDS[0];
  const r1 = executeV12C06OriginRefinement(sA01, { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: uid1, now });
  const r2 = exchangeV12C06TerminalEquipment(sA01, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[1] as Volume12C06TerminalEquipmentId, txId: uid2, now: now + 10 });
  const gearUid = r2.createdItemUid!;
  const r3 = strengthenV12C06TerminalEquipment(sA01, { uid: gearUid, txId: uid3, now: now + 20 });
  const r4 = exchangeAndConsumeV12C06BeyondPill(sA01, { pillId, quantity: 1, txId: uid4, now: now + 30 });
  // Push 205 filler transactions to evict uid1..uid4
  for (let i = 0; i < 205; i++) {
    executeV12C06OriginRefinement(sA01, { recipeId: 'rec_c06_essence_to_shard', mode: '1', now: now + 1000 + i * 10 });
  }
  const replayNow = now + 500_000;
  const preEss = getItemCount(sA01, MAT.essence);
  const preMarks = getItemCount(sA01, MAT.mark);
  const preLv = sA01.inventory.find((x) => x.uid === gearUid)?.enhanceLevel ?? 0;
  const prePill = sA01.beyondDaoBonuses?.atkPct ?? 0;

  const rep1 = executeV12C06OriginRefinement(sA01, { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: uid1, now: replayNow });
  const rep2 = exchangeV12C06TerminalEquipment(sA01, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[1] as Volume12C06TerminalEquipmentId, txId: uid2, now: replayNow + 10 });
  const rep3 = strengthenV12C06TerminalEquipment(sA01, { uid: gearUid, txId: uid3, now: replayNow + 20 });
  const rep4 = exchangeAndConsumeV12C06BeyondPill(sA01, { pillId, quantity: 1, txId: uid4, now: replayNow + 30 });

  return {
    phase,
    capturedAt: new Date().toISOString(),
    C06_FINAL_A03: {
      achievements: a03Achievements.map((a) => ({ id: a.id, ok: a.res.ok, reasonCode: a.res.reasonCode, creditedPoints: a.res.creditedPoints })),
      memorialClaim: { ok: a03Memorial.ok, reasonCode: a03Memorial.reasonCode },
    },
    C06_FINAL_A02: {
      firstClaimOk: memClaim1.ok,
      sellAfterUnlockOk: sellRes?.ok ?? false,
      copperDelta,
      reclaimAfterSellOk: reclaimRes.ok,
      reclaimReasonCode: reclaimRes.reasonCode,
      tokenCountAfter: getItemCount(sA02, V12_C06_MEMORIAL_ITEM_ID),
    },
    C06_FINAL_A01: {
      initialOk: [r1.ok, r2.ok, r3.ok, r4.ok],
      replays: {
        refinement: { ok: rep1.ok, reasonCode: rep1.reasonCode, essenceDelta: getItemCount(sA01, MAT.essence) - preEss },
        exchangeGear: { ok: rep2.ok, reasonCode: rep2.reasonCode, marksDelta: getItemCount(sA01, MAT.mark) - preMarks },
        strengthenGear: { ok: rep3.ok, reasonCode: rep3.reasonCode, lvDelta: (sA01.inventory.find((x) => x.uid === gearUid)?.enhanceLevel ?? 0) - preLv },
        beyondPill: { ok: rep4.ok, reasonCode: rep4.reasonCode, pillDelta: (sA01.beyondDaoBonuses?.atkPct ?? 0) - prePill },
      },
    },
  };
}

const phase = (process.argv[2] === 'after' ? 'after' : 'before') as 'before' | 'after';
const filePath = path.join(OUT_DIR, '02-blocking-defect-before-after.json');
const existing = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : { auditStage: 'Stage XII-CONTENT-06-FINAL-FIX', workPackage: 'WP-FIX-00 & WP-FIX-17' };
existing[phase] = captureSnapshot(phase);
fs.writeFileSync(filePath, JSON.stringify(existing, null, 2));
console.log(JSON.stringify(existing[phase], null, 2));
