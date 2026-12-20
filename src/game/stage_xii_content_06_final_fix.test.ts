import assert from 'node:assert/strict';

import { VOLUME12_ALTAR_FINAL_MAP_ID } from './data/volume12WorldData';
import {
  V12_C06_BEYOND_PILL_IDS,
  V12_C06_COPPER_COFFIN_TIER_REWARDS,
  V12_C06_COPPER_COFFIN_TIER_STATS,
  V12_C06_FROZEN_CONFIG_VERSION,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_MEMORIAL_ITEM_ID,
  V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER,
  V12_C06_TERMINAL_EQUIPMENT_IDS,
  getV12C06SaveAuthorityConfig,
} from './data/volume12Content06FrozenData';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import {
  attackAltarSourceNode,
  ensureVolume12State,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import {
  addItemToInventory,
  batchDismantleUnlockedEquipment,
  batchSellUnlockedEquipment,
  countMatchingUnlockedEquipment,
  dismantleEquipmentItem,
  getCraftingAvailableItemCount,
  getItemCount,
  isPermanentlyNonDisposableItemId,
  removeItemFromInventory,
  sellInventoryItem,
} from './systems/inventorySystem';
import { useConsumableItem } from './systems/realmSystem';
import { reconcileV12C06SaveNormalization } from './systems/volume12Content06State';
import {
  allocateV12C06TransactionIdentity,
  C06_TX_REPLAY_WINDOW_CAP,
  checkV12C06TxReplay,
  claimV12C06Achievement,
  claimV12C06MemorialToken,
  claimV12C06PendingCopperCoffinDrops,
  ensureV12C06State,
  exchangeAndConsumeV12C06BeyondPill,
  exchangeV12C06TerminalEquipment,
  executeV12C06OriginRefinement,
  getV12C06AchievementAndMemorialOverview,
  hasVerifiedV12C06CopperCoffinTierFirstClear,
  resolveV12C06CopperCoffinFirstClearRewardId,
  settleV12C06CopperCoffinVictory,
  strengthenV12C06TerminalEquipment,
} from './systems/volume12Content06System';
import { exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';
import type { GameState, Volume12C06CopperCoffinTier, Volume12C06TerminalEquipmentId } from './types';

let assertionCount = 0;
function check(cond: unknown, msg: string): void {
  assertionCount += 1;
  assert.ok(cond, `[Assertion #${assertionCount}] ${msg}`);
}
function checkEq<T>(actual: T, expected: T, msg: string): void {
  assertionCount += 1;
  assert.equal(actual, expected, `[Assertion #${assertionCount}] ${msg}`);
}

const MAT = {
  essence: 'mat_v12_c06_purification_essence',
  shard: 'mat_v12_c06_era_origin_shard',
  law: 'mat_v12_c06_primordial_law_crystal',
  wandao: 'mat_v12_c06_wan_dao_crystal',
  mark: 'mat_v12_c06_copper_coffin_mark',
} as const;

function setModEnabled(s: GameState, enabled: boolean): void {
  if (s.modConfig?.installedMods?.perfect_zhetian) {
    s.modConfig.installedMods.perfect_zhetian.enabled = enabled;
  }
}

function makeTrueEndingState(now = PANEL_NOW + 10_000): GameState {
  const s = buildDPanelState('D3').state as GameState;
  setModEnabled(s, true);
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
  v12.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  v12.altarFinalBattle.playerDeliveredFinalShatter = true;
  resolveVolume12Ending(s, 'shatter_origin', PANEL_NOW + 8_000);
  s.lastSavedAt = now;
  ensureV12C06State(s);
  reconcileV12C06SaveNormalization(s, now);
  return s;
}

function unlockFullC06Prereqs(s: GameState, now: number): void {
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
    'EX-01': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
    'EX-02': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
    'EX-03': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
    'EX-04': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
  };
  c06.regionBossVictories = {
    c06_boss_ember_aggregate: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_burial_spirit: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
    c06_boss_primordial_guixu_beast: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_annihilation_avatar: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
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

function settleAllFourTiers(s: GameState, startNow: number): number {
  let t = startNow;
  for (const tier of [1, 2, 3, 4] as const) {
    const res = settleV12C06CopperCoffinVictory(s, { tier, now: t, rng: () => 0.99 });
    check(res.ok, `Real Copper Coffin Tier ${tier} victory settles cleanly (${res.reasonCode})`);
    checkEq(res.isFirstClear, true, `Tier ${tier} settled as first clear`);
    t += 50_000_000;
  }
  return t;
}

function roundtripWDCS1(s: GameState, now: number): GameState {
  const encoded = exportEncryptedSave(s, now);
  check(encoded.startsWith('WDCS1.'), 'WDCS1 save header preserved');
  const decoded = importEncryptedSave(encoded, now);
  check(decoded.ok, 'WDCS1 decode succeeds');
  if (!decoded.ok) throw new Error('WDCS1 decode failed');
  reconcileV12C06SaveNormalization(decoded.state, now);
  return decoded.state;
}

// ============================================================================
// PART A: C06-FINAL-A03 — Unified Copper Coffin Tier First-Clear Evidence
// ============================================================================
{
  const now = PANEL_NOW + 100_000;
  for (const tier of [1, 2, 3, 4] as const) {
    checkEq(
      resolveV12C06CopperCoffinFirstClearRewardId(tier),
      `c06_rew_coffin_tier_${tier}_first`,
      `Canonical resolver returns frozen reward ID for Tier ${tier}`
    );
  }

  const s = makeTrueEndingState(now);
  unlockFullC06Prereqs(s, now);

  // Before clearing any tier, none of the 4 achievements or memorial token are eligible
  for (const tier of [1, 2, 3, 4] as const) {
    checkEq(hasVerifiedV12C06CopperCoffinTierFirstClear(s, tier), false, `Tier ${tier} unverified before clear`);
  }
  const preOverview = getV12C06AchievementAndMemorialOverview(s);
  checkEq(preOverview.memorialEligible, false, 'Memorial ineligible before T4');
  checkEq(preOverview.memorialClaimed, false, 'Memorial unclaimed before T4');

  // Settle real T1..T4 victories sequentially
  const afterT = settleAllFourTiers(s, now);

  for (const tier of [1, 2, 3, 4] as const) {
    checkEq(hasVerifiedV12C06CopperCoffinTierFirstClear(s, tier), true, `Tier ${tier} verified after real victory`);
  }

  const expectedAchs: [string, number][] = [
    ['ach_v12_c06_08_coffin_tier1', 600],
    ['ach_v12_c06_09_coffin_tier2', 800],
    ['ach_v12_c06_10_coffin_tier3', 1000],
    ['ach_v12_c06_11_coffin_tier4', 1400],
  ];
  let totalCredited = 0;
  for (const [achId, pts] of expectedAchs) {
    const claimRes = claimV12C06Achievement(s, achId, afterT);
    checkEq(claimRes.ok, true, `Achievement ${achId} claims cleanly after real clear`);
    checkEq(claimRes.reasonCode, 'CLAIMED', `Achievement ${achId} reasonCode CLAIMED`);
    checkEq(claimRes.creditedPoints, pts, `Achievement ${achId} credits exact ${pts} pts`);
    totalCredited += claimRes.creditedPoints;

    // Duplicate claim MUST be idempotently blocked with 0 points
    const dupRes = claimV12C06Achievement(s, achId, afterT + 1000);
    checkEq(dupRes.alreadyClaimed, true, `Duplicate claim for ${achId} marked alreadyClaimed`);
    checkEq(dupRes.reasonCode, 'ALREADY_CLAIMED', `Duplicate ${achId} reasonCode ALREADY_CLAIMED`);
    checkEq(dupRes.creditedPoints, 0, `Duplicate ${achId} credits 0 pts`);
  }
  checkEq(totalCredited, 3800, 'All 4 Copper Coffin achievements credit exact 3,800 primordial pts');

  const midOverview = getV12C06AchievementAndMemorialOverview(s);
  checkEq(midOverview.memorialEligible, true, 'UI overview shows memorial eligible after T4');
  for (const [achId] of expectedAchs) {
    const row = midOverview.c06Achievements.find((a) => a.id === achId);
    check(Boolean(row?.claimed), `UI overview shows ${achId} claimed`);
    checkEq(row?.claimable, false, `UI overview shows ${achId} no longer claimable once claimed`);
  }

  // WDCS1 roundtrip preserves all 4 achievements & tier first-clear verification
  const reloaded = roundtripWDCS1(s, afterT + 5000);
  for (const tier of [1, 2, 3, 4] as const) {
    checkEq(hasVerifiedV12C06CopperCoffinTierFirstClear(reloaded, tier), true, `Tier ${tier} verified after WDCS1 roundtrip`);
  }
  const reloadedOv = getV12C06AchievementAndMemorialOverview(reloaded);
  for (const [achId] of expectedAchs) {
    const row = reloadedOv.c06Achievements.find((a) => a.id === achId);
    check(Boolean(row?.claimed), `Reloaded UI overview preserves ${achId} claimed`);
  }

  // Anti-forgery checks (6 distinct forgery vectors MUST ALL be rejected)
  // 1. Isolated mistyped legacy keys c06_rew_coffin_t1..t4_first
  const sForge1 = makeTrueEndingState(now);
  unlockFullC06Prereqs(sForge1, now);
  const c06F1 = ensureV12C06State(sForge1);
  c06F1.copperCoffin.tierFirstCleared = { 1: true, 2: true, 3: true, 4: true };
  c06F1.copperCoffin.highestClearedTier = 4;
  c06F1.claimedC06OnceRewardIds.push(
    'c06_rew_coffin_t1_first',
    'c06_rew_coffin_t2_first',
    'c06_rew_coffin_t3_first',
    'c06_rew_coffin_t4_first'
  );
  for (const [achId] of expectedAchs) {
    const r = claimV12C06Achievement(sForge1, achId, now + 100);
    checkEq(r.ok, false, `Anti-forgery: mistyped key cannot unlock ${achId}`);
  }
  checkEq(claimV12C06MemorialToken(sForge1).ok, false, 'Anti-forgery: mistyped key cannot unlock memorial token');

  // 2. Isolated canonical key in claimedC06OnceRewardIds WITHOUT unified C05 ledger
  const sForge2 = makeTrueEndingState(now);
  unlockFullC06Prereqs(sForge2, now);
  const c06F2 = ensureV12C06State(sForge2);
  c06F2.copperCoffin.tierFirstCleared = { 1: true, 2: true, 3: true, 4: true };
  c06F2.claimedC06OnceRewardIds.push(
    'c06_rew_coffin_tier_1_first',
    'c06_rew_coffin_tier_2_first',
    'c06_rew_coffin_tier_3_first',
    'c06_rew_coffin_tier_4_first'
  );
  for (const tier of [1, 2, 3, 4] as const) {
    checkEq(hasVerifiedV12C06CopperCoffinTierFirstClear(sForge2, tier), false, `Anti-forgery: isolated projection without unified ledger rejected for T${tier}`);
  }
  checkEq(claimV12C06MemorialToken(sForge2).ok, false, 'Anti-forgery: isolated projection rejected for memorial');
  reconcileV12C06SaveNormalization(sForge2, now + 200);
  checkEq(ensureV12C06State(sForge2).claimedC06OnceRewardIds.length, 0, 'Normalization strips forged isolated claimedC06OnceRewardIds');

  // 3. Isolated tierFirstCleared + highestClearedTier without ledger
  const sForge3 = makeTrueEndingState(now);
  unlockFullC06Prereqs(sForge3, now);
  ensureV12C06State(sForge3).copperCoffin.tierFirstCleared = { 1: true, 2: true, 3: true, 4: true };
  ensureV12C06State(sForge3).copperCoffin.highestClearedTier = 4;
  checkEq(claimV12C06Achievement(sForge3, 'ach_v12_c06_11_coffin_tier4', now).ok, false, 'Anti-forgery: isolated tierFirstCleared rejected');

  // 4. Missing defeatedBosses record even if ledger & projection exist
  const sForge4 = makeTrueEndingState(now);
  unlockFullC06Prereqs(sForge4, now);
  settleAllFourTiers(sForge4, now);
  sForge4.defeatedBosses = sForge4.defeatedBosses.filter((b) => b !== V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID);
  checkEq(hasVerifiedV12C06CopperCoffinTierFirstClear(sForge4, 4), false, 'Anti-forgery: missing defeatedBosses invalidates verification');
  checkEq(claimV12C06MemorialToken(sForge4).ok, false, 'Anti-forgery: missing defeatedBosses blocks memorial');
}

// ============================================================================
// PART B: C06-FINAL-A02 — Memorial Token Permanent Once & Hard Disposal Guard
// ============================================================================
{
  const now = PANEL_NOW + 200_000;
  checkEq(isPermanentlyNonDisposableItemId(V12_C06_MEMORIAL_ITEM_ID), true, 'Memorial token registered as permanently non-disposable');
  checkEq(isPermanentlyNonDisposableItemId(MAT.shard), false, 'Normal C06 shard NOT blanket-banned');
  checkEq(isPermanentlyNonDisposableItemId(MAT.essence), false, 'Normal zero-sellPrice C06 material NOT blanket-banned');

  const s = makeTrueEndingState(now);
  unlockFullC06Prereqs(s, now);
  const afterT = settleAllFourTiers(s, now);

  // First claim succeeds
  const c1 = claimV12C06MemorialToken(s, { now: afterT });
  checkEq(c1.ok, true, 'First memorial token claim succeeds');
  checkEq(c1.reasonCode, 'GRANTED', 'First memorial claim reasonCode GRANTED');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token count is 1');
  checkEq(ensureV12C06State(s).memorialTokenClaimed, true, 'memorialTokenClaimed flag persisted as true');
  check(typeof ensureV12C06State(s).memorialTokenClaimedAt === 'number', 'memorialTokenClaimedAt timestamp recorded');

  const tok = s.inventory.find((i) => i.itemId === V12_C06_MEMORIAL_ITEM_ID)!;
  check(Boolean(tok), 'Memorial token item present in inventory');
  checkEq(tok.locked, true, 'Memorial token defaults to locked=true');

  // Isolate pre-existing D3 fixture items by locking them so negative controls measure ONLY the unlocked memorial token
  for (const it of s.inventory) {
    if (it.itemId !== V12_C06_MEMORIAL_ITEM_ID) it.locked = true;
  }
  // Isolate pre-existing D3 fixture items by locking them so negative controls measure ONLY the unlocked memorial token
  for (const it of s.inventory) {
    if (it.itemId !== V12_C06_MEMORIAL_ITEM_ID) it.locked = true;
  }
  // Isolate pre-existing D3 fixture items by locking them so negative controls measure ONLY the unlocked memorial token
  for (const it of s.inventory) {
    if (it.itemId !== V12_C06_MEMORIAL_ITEM_ID) it.locked = true;
  }
  // Force unlock -> ALL disposal/consumption paths MUST still reject!
  tok.locked = false;
  const copperBefore = s.copper;

  const sellRes = sellInventoryItem(s, tok.uid, 1);
  checkEq(sellRes.ok, false, 'sellInventoryItem rejects unlocked memorial token');
  checkEq(s.copper, copperBefore, 'sellInventoryItem yields 0 copper');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token survives sellInventoryItem');

  const batchSellRes = batchSellUnlockedEquipment(s, 'all');
  checkEq(batchSellRes.soldCount, 0, 'batchSellUnlockedEquipment skips unlocked memorial token');
  checkEq(s.copper, copperBefore, 'batchSellUnlockedEquipment yields 0 copper');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token survives batchSellUnlockedEquipment');

  const dismRes = dismantleEquipmentItem(s, tok.uid);
  checkEq(dismRes.ok, false, 'dismantleEquipmentItem rejects unlocked memorial token');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token survives dismantleEquipmentItem');

  const batchDismRes = batchDismantleUnlockedEquipment(s, 'all');
  checkEq(batchDismRes.dismantledCount, 0, 'batchDismantleUnlockedEquipment skips unlocked memorial token');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token survives batchDismantleUnlockedEquipment');

  const remRes = removeItemFromInventory(s, V12_C06_MEMORIAL_ITEM_ID, 1);
  checkEq(remRes, false, 'removeItemFromInventory rejects memorial token');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token survives removeItemFromInventory');

  const matchCnt = countMatchingUnlockedEquipment(s, 'all');
  checkEq(matchCnt, 0, 'countMatchingUnlockedEquipment excludes unlocked memorial token');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token intact after countMatchingUnlockedEquipment');

  const craftAvail = getCraftingAvailableItemCount(s, V12_C06_MEMORIAL_ITEM_ID);
  checkEq(craftAvail.total, 0, 'getCraftingAvailableItemCount.total returns 0 for memorial token');
  checkEq(craftAvail.inBag, 0, 'getCraftingAvailableItemCount.inBag returns 0 for memorial token');

  const useRes = useConsumableItem(s, tok.uid);
  checkEq(useRes.ok, false, 'useConsumableItem rejects memorial token');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'Memorial token survives useConsumableItem');

  // Verify normal zero-price item can still be removed/crafted normally (no blanket ban)
  addItemToInventory(s, MAT.essence, 5);
  checkEq(removeItemFromInventory(s, MAT.essence, 2), true, 'Normal zero-price item still removable');
  checkEq(getItemCount(s, MAT.essence), 3, 'Normal zero-price item count decremented cleanly');

  // Positive controls (WP-CLOSURE-04): identical real signatures MUST succeed on normal unlocked gear while skipping unlocked memorial token
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq1 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq1), 'POSITIVE setup: normal unlocked gear added for sell control');
  if (posEq1) {
    check(countMatchingUnlockedEquipment(s, 'all') >= 1, 'POSITIVE: countMatchingUnlockedEquipment(s, all) counts normal unlocked gear');
    const pcSell = sellInventoryItem(s, posEq1.uid, 1);
    checkEq(pcSell.ok, true, 'POSITIVE: sellInventoryItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive sellInventoryItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq2 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq2), 'POSITIVE setup: normal unlocked gear added for dismantle control');
  if (posEq2) {
    const pcDism = dismantleEquipmentItem(s, posEq2.uid);
    checkEq(pcDism.ok, true, 'POSITIVE: dismantleEquipmentItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive dismantleEquipmentItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchSell = batchSellUnlockedEquipment(s, 'all');
  check(pcBatchSell.soldCount >= 1, 'POSITIVE: batchSellUnlockedEquipment(s, all) sells normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchSellUnlockedEquipment');
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchDism = batchDismantleUnlockedEquipment(s, 'all');
  check(pcBatchDism.dismantledCount >= 1, 'POSITIVE: batchDismantleUnlockedEquipment(s, all) dismantles normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchDismantleUnlockedEquipment');

  // Positive controls (WP-CLOSURE-04): identical real signatures MUST succeed on normal unlocked gear while skipping unlocked memorial token
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq1 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq1), 'POSITIVE setup: normal unlocked gear added for sell control');
  if (posEq1) {
    check(countMatchingUnlockedEquipment(s, 'all') >= 1, 'POSITIVE: countMatchingUnlockedEquipment(s, all) counts normal unlocked gear');
    const pcSell = sellInventoryItem(s, posEq1.uid, 1);
    checkEq(pcSell.ok, true, 'POSITIVE: sellInventoryItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive sellInventoryItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq2 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq2), 'POSITIVE setup: normal unlocked gear added for dismantle control');
  if (posEq2) {
    const pcDism = dismantleEquipmentItem(s, posEq2.uid);
    checkEq(pcDism.ok, true, 'POSITIVE: dismantleEquipmentItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive dismantleEquipmentItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchSell = batchSellUnlockedEquipment(s, 'all');
  check(pcBatchSell.soldCount >= 1, 'POSITIVE: batchSellUnlockedEquipment(s, all) sells normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchSellUnlockedEquipment');
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchDism = batchDismantleUnlockedEquipment(s, 'all');
  check(pcBatchDism.dismantledCount >= 1, 'POSITIVE: batchDismantleUnlockedEquipment(s, all) dismantles normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchDismantleUnlockedEquipment');

  // Positive controls (WP-CLOSURE-04): identical real signatures MUST succeed on normal unlocked gear while skipping unlocked memorial token
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq1 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq1), 'POSITIVE setup: normal unlocked gear added for sell control');
  if (posEq1) {
    check(countMatchingUnlockedEquipment(s, 'all') >= 1, 'POSITIVE: countMatchingUnlockedEquipment(s, all) counts normal unlocked gear');
    const pcSell = sellInventoryItem(s, posEq1.uid, 1);
    checkEq(pcSell.ok, true, 'POSITIVE: sellInventoryItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive sellInventoryItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq2 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq2), 'POSITIVE setup: normal unlocked gear added for dismantle control');
  if (posEq2) {
    const pcDism = dismantleEquipmentItem(s, posEq2.uid);
    checkEq(pcDism.ok, true, 'POSITIVE: dismantleEquipmentItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive dismantleEquipmentItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchSell = batchSellUnlockedEquipment(s, 'all');
  check(pcBatchSell.soldCount >= 1, 'POSITIVE: batchSellUnlockedEquipment(s, all) sells normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchSellUnlockedEquipment');
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchDism = batchDismantleUnlockedEquipment(s, 'all');
  check(pcBatchDism.dismantledCount >= 1, 'POSITIVE: batchDismantleUnlockedEquipment(s, all) dismantles normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchDismantleUnlockedEquipment');

  // Second claim ALWAYS returns ALREADY_CLAIMED
  const c2 = claimV12C06MemorialToken(s, { now: afterT + 1000 });
  checkEq(c2.ok, false, 'Second memorial claim rejected');
  checkEq(c2.reasonCode, 'ALREADY_CLAIMED', 'Second memorial claim reasonCode ALREADY_CLAIMED');

  // Simulate tampered save where token was deleted from inventory -> memorialTokenClaimed MUST stay true!
  s.inventory = s.inventory.filter((i) => i.itemId !== V12_C06_MEMORIAL_ITEM_ID);
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 0, 'Simulated missing token in inventory');
  reconcileV12C06SaveNormalization(s, afterT + 2000);
  checkEq(ensureV12C06State(s).memorialTokenClaimed, true, 'memorialTokenClaimed stays true even if inventory lacks token');
  const c3 = claimV12C06MemorialToken(s, { now: afterT + 3000 });
  checkEq(c3.ok, false, 'Cannot re-claim memorial token after simulated deletion');
  checkEq(c3.reasonCode, 'ALREADY_CLAIMED', 'Re-claim rejected with ALREADY_CLAIMED');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 0, 'No second token granted');

  // Mod off -> Mod on + WDCS1 roundtrip preserves memorialTokenClaimed
  setModEnabled(s, false);
  reconcileV12C06SaveNormalization(s, afterT + 4000);
  setModEnabled(s, true);
  const sReloaded = roundtripWDCS1(s, afterT + 5000);
  checkEq(ensureV12C06State(sReloaded).memorialTokenClaimed, true, 'memorialTokenClaimed survives Mod toggle + WDCS1 roundtrip');
  checkEq(claimV12C06MemorialToken(sReloaded, { now: afterT + 6000 }).reasonCode, 'ALREADY_CLAIMED', 'Post-roundtrip re-claim still ALREADY_CLAIMED');

  // Legacy migration: old save owning memorial token WITHOUT memorialTokenClaimed flag
  const sLegacy = makeTrueEndingState(now);
  unlockFullC06Prereqs(sLegacy, now);
  const afterLegacyT = settleAllFourTiers(sLegacy, now);
  addItemToInventory(sLegacy, V12_C06_MEMORIAL_ITEM_ID, 1);
  ensureV12C06State(sLegacy).memorialTokenClaimed = false;
  reconcileV12C06SaveNormalization(sLegacy, afterLegacyT + 1000);
  checkEq(ensureV12C06State(sLegacy).memorialTokenClaimed, true, 'Legacy save owning memorial token migrates memorialTokenClaimed=true');
  checkEq(claimV12C06MemorialToken(sLegacy, { now: afterLegacyT + 2000 }).reasonCode, 'ALREADY_CLAIMED', 'Migrated legacy save cannot claim a second token');

  // 6-slot independence for memorialTokenClaimed
  const slots = Array.from({ length: 6 }, (_, idx) => {
    const st = makeTrueEndingState(now + idx * 1000);
    unlockFullC06Prereqs(st, now + idx * 1000);
    const tEnd = settleAllFourTiers(st, now + idx * 1000);
    return { st, tEnd };
  });
  checkEq(claimV12C06MemorialToken(slots[0].st, { now: slots[0].tEnd }).ok, true, 'Slot 1 claims memorial token');
  for (let i = 1; i < 6; i++) {
    checkEq(ensureV12C06State(slots[i].st).memorialTokenClaimed, false, `Slot ${i + 1} memorialTokenClaimed independent of Slot 1`);
    checkEq(claimV12C06MemorialToken(slots[i].st, { now: slots[i].tEnd }).ok, true, `Slot ${i + 1} claims its own memorial token`);
  }
}

// ============================================================================
// PART C: C06-FINAL-A01 — Unified Monotonic Transaction Replay Authority
// ============================================================================
{
  const now = PANEL_NOW + 300_000;
  const s = makeTrueEndingState(now);
  unlockFullC06Prereqs(s, now);
  addItemToInventory(s, MAT.essence, 500_000);
  addItemToInventory(s, MAT.shard, 100_000);
  addItemToInventory(s, MAT.law, 100_000);
  addItemToInventory(s, MAT.wandao, 50_000);
  addItemToInventory(s, MAT.mark, 5_000);

  // Enqueue 3 pending drops so we can test all 5 transactional entrypoints
  ensureV12C06State(s).pendingCopperCoffinDrops = [
    { dropTxId: 'drop_1', tier: 4, itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[0] as Volume12C06TerminalEquipmentId, rolledAt: now },
    { dropTxId: 'drop_2', tier: 4, itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[2] as Volume12C06TerminalEquipmentId, rolledAt: now + 1 },
    { dropTxId: 'drop_3', tier: 4, itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[3] as Volume12C06TerminalEquipmentId, rolledAt: now + 2 },
  ];

  // Execute 5 initial transactions with legacy free-form UUID txIds (one per entrypoint)
  const uuid1 = '550e8400-e29b-41d4-a716-446655440001';
  const uuid2 = '550e8400-e29b-41d4-a716-446655440002';
  const uuid3 = '550e8400-e29b-41d4-a716-446655440003';
  const uuid4 = '550e8400-e29b-41d4-a716-446655440004';
  const uuid5 = '550e8400-e29b-41d4-a716-446655440005';
  const pillId = V12_C06_BEYOND_PILL_IDS[0];

  const t1 = executeV12C06OriginRefinement(s, { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: uuid1, now });
  const t2 = exchangeV12C06TerminalEquipment(s, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[1] as Volume12C06TerminalEquipmentId, txId: uuid2, now: now + 10 });
  const gearUid = t2.createdItemUid!;
  const t3 = strengthenV12C06TerminalEquipment(s, { uid: gearUid, txId: uuid3, now: now + 20 });
  const t4 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 1, txId: uuid4, now: now + 30 });
  const t5 = claimV12C06PendingCopperCoffinDrops(s, { txId: uuid5, now: now + 40 });

  checkEq(t1.ok, true, 'Initial refinement tx succeeds');
  checkEq(t2.ok, true, 'Initial terminal gear exchange tx succeeds');
  checkEq(t3.ok, true, 'Initial terminal gear strengthen tx succeeds');
  checkEq(t4.ok, true, 'Initial beyond pill exchange tx succeeds');
  checkEq(t5.ok, true, 'Initial pending drop claim tx succeeds');
  checkEq(t5.claimed.length, 3, 'All 3 pending drops claimed');

  // In-window idempotent replay (exact same txId + same kind + same params)
  const inWin1 = executeV12C06OriginRefinement(s, { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: uuid1, now: now + 50 });
  const inWin2 = exchangeV12C06TerminalEquipment(s, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[1] as Volume12C06TerminalEquipmentId, txId: uuid2, now: now + 51 });
  const inWin3 = strengthenV12C06TerminalEquipment(s, { uid: gearUid, txId: uuid3, now: now + 52 });
  const inWin4 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 1, txId: uuid4, now: now + 53 });
  const inWin5 = claimV12C06PendingCopperCoffinDrops(s, { txId: uuid5, now: now + 54 });
  checkEq(inWin1.reasonCode, 'IDEMPOTENT_REPLAY', 'In-window refinement replay idempotent');
  checkEq(inWin2.reasonCode, 'IDEMPOTENT_REPLAY', 'In-window gear exchange replay idempotent');
  checkEq(inWin3.reasonCode, 'IDEMPOTENT_REPLAY', 'In-window gear strengthen replay idempotent');
  checkEq(inWin4.reasonCode, 'IDEMPOTENT_REPLAY', 'In-window pill exchange replay idempotent');
  checkEq(inWin5.reasonCode, 'IDEMPOTENT_REPLAY', 'In-window pending drop claim replay idempotent');

  // Parameter mismatch on same txId MUST be rejected!
  const pm1 = executeV12C06OriginRefinement(s, { recipeId: 'rec_c06_essence_to_shard', mode: '10', txId: uuid1, now: now + 60 });
  const pm2 = exchangeV12C06TerminalEquipment(s, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[0] as Volume12C06TerminalEquipmentId, txId: uuid2, now: now + 61 });
  const pm4 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 2, txId: uuid4, now: now + 62 });
  checkEq(pm1.ok, false, 'Refinement param mismatch rejected');
  checkEq(pm1.reasonCode, 'TX_PARAM_MISMATCH', 'Refinement param mismatch code TX_PARAM_MISMATCH');
  checkEq(pm2.ok, false, 'Gear exchange param mismatch rejected');
  checkEq(pm2.reasonCode, 'TX_PARAM_MISMATCH', 'Gear exchange param mismatch code TX_PARAM_MISMATCH');
  checkEq(pm4.ok, false, 'Pill exchange param mismatch rejected');
  checkEq(pm4.reasonCode, 'TX_PARAM_MISMATCH', 'Pill exchange param mismatch code TX_PARAM_MISMATCH');

  // Op-kind mismatch on same txId MUST be rejected!
  const km1 = exchangeV12C06TerminalEquipment(s, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[0] as Volume12C06TerminalEquipmentId, txId: uuid1, now: now + 70 });
  const km2 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 1, txId: uuid2, now: now + 71 });
  const km3 = claimV12C06PendingCopperCoffinDrops(s, { txId: uuid3, now: now + 72 });
  checkEq(km1.ok, false, 'Cross-kind replay refinement->gear rejected');
  checkEq(km1.reasonCode, 'TX_KIND_MISMATCH', 'Cross-kind code TX_KIND_MISMATCH (gear)');
  checkEq(km2.ok, false, 'Cross-kind replay gear->pill rejected');
  checkEq(km2.reasonCode, 'TX_KIND_MISMATCH', 'Cross-kind code TX_KIND_MISMATCH (pill)');
  checkEq(km3.ok, false, 'Cross-kind replay strengthen->claim rejected');
  checkEq(km3.reasonCode, 'TX_KIND_MISMATCH', 'Cross-kind code TX_KIND_MISMATCH (claim)');

  // Invalid txSeq tests (negative, 0, float, NaN, Infinity, >MAX_SAFE_INTEGER, future forged)
  const invalidSeqs = [-5, -1, 0, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 100, 9999];
  for (const badSeq of invalidSeqs) {
    const rBad = executeV12C06OriginRefinement(s, {
      recipeId: 'rec_c06_essence_to_shard',
      mode: '1',
      txId: `bad_seq_${String(badSeq)}`,
      txSeq: badSeq,
      now: now + 80,
    });
    checkEq(rBad.ok, false, `Invalid txSeq=${String(badSeq)} rejected`);
    checkEq(rBad.reasonCode, 'INVALID_TX_SEQ', `Invalid txSeq=${String(badSeq)} returns INVALID_TX_SEQ`);
  }

  // Seq collision with already-committed txSeq=1 using a new txId
  const seqCol = executeV12C06OriginRefinement(s, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    txId: 'different_tx_using_seq1',
    txSeq: 1,
    now: now + 85,
  });
  checkEq(seqCol.ok, false, 'Colliding txSeq=1 with different txId rejected');
  checkEq(seqCol.reasonCode, 'TX_SEQ_CONFLICT', 'Colliding txSeq returns TX_SEQ_CONFLICT');

  // Explicit txSeq conflicting with embedded seqN
  const embCol = executeV12C06OriginRefinement(s, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    txId: 'c06_tx_origin_refinement_seq6_123',
    txSeq: 7,
    now: now + 86,
  });
  checkEq(embCol.ok, false, 'Explicit vs embedded seq mismatch rejected');
  checkEq(embCol.reasonCode, 'TX_SEQ_CONFLICT', 'Explicit vs embedded seq mismatch returns TX_SEQ_CONFLICT');

  // Boundary: fill up to exactly 199, 200, then 201 (first eviction!), then 210, then 1000
  let curTs = now + 1000;
  // Currently 5 committed (seq 1..5). Push 194 more -> 199 total (0 evicted)
  for (let i = 0; i < 194; i++) {
    const tx = allocateV12C06TransactionIdentity(s, 'origin_refinement', curTs);
    const r = executeV12C06OriginRefinement(s, {
      recipeId: 'rec_c06_essence_to_shard',
      mode: '1',
      txId: tx.txId,
      txSeq: tx.txSeq,
      now: tx.txTs,
    });
    assert.equal(r.ok, true);
    curTs += 10;
  }
  checkEq(ensureV12C06State(s).txReplayGuard?.recentTxIds.length, 199, 'Window length 199 before cap');
  checkEq(ensureV12C06State(s).txReplayGuard?.evictedCount, 0, 'Evicted count 0 at 199');

  // 200th tx: still 0 evicted, uuid1 still in window
  {
    const tx200 = allocateV12C06TransactionIdentity(s, 'origin_refinement', curTs);
    const r200 = executeV12C06OriginRefinement(s, {
      recipeId: 'rec_c06_essence_to_shard',
      mode: '1',
      txId: tx200.txId,
      txSeq: tx200.txSeq,
      now: tx200.txTs,
    });
    checkEq(r200.ok, true, '200th tx succeeds');
    checkEq(ensureV12C06State(s).txReplayGuard?.recentTxIds.length, C06_TX_REPLAY_WINDOW_CAP, 'Window length exactly 200');
    checkEq(ensureV12C06State(s).txReplayGuard?.evictedCount, 0, 'Evicted count still 0 at 200');
    checkEq(checkV12C06TxReplay(s, uuid1, { kind: 'origin_refinement' }).status, 'REPLAY_IN_WINDOW', 'uuid1 still in window at 200');
    curTs += 10;
  }

  // 201st tx: evicts uuid1!
  {
    const tx201 = allocateV12C06TransactionIdentity(s, 'origin_refinement', curTs);
    const r201 = executeV12C06OriginRefinement(s, {
      recipeId: 'rec_c06_essence_to_shard',
      mode: '1',
      txId: tx201.txId,
      txSeq: tx201.txSeq,
      now: tx201.txTs,
    });
    checkEq(r201.ok, true, '201st tx succeeds');
    checkEq(ensureV12C06State(s).txReplayGuard?.evictedCount, 1, 'Evicted count is 1 at 201');
    checkEq(ensureV12C06State(s).txReplayGuard?.evictedHighWaterSeq, 1, 'HighWaterSeq is 1 at 201');
    curTs += 10;
  }

  // Push 9 more -> 210 total (evicts uuid1..uuid5 + 5 more)
  for (let i = 0; i < 9; i++) {
    const r = executeV12C06OriginRefinement(s, { recipeId: 'rec_c06_essence_to_shard', mode: '1', now: curTs });
    assert.equal(r.ok, true);
    curTs += 10;
  }
  checkEq(ensureV12C06State(s).txReplayGuard?.evictedCount, 10, 'Evicted count is 10 at 210');

  // Re-add a pending drop to test evicted uuid5 replay on claimV12C06PendingCopperCoffinDrops
  ensureV12C06State(s).pendingCopperCoffinDrops = [
    { dropTxId: 'drop_after_evict', tier: 4, itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[4] as Volume12C06TerminalEquipmentId, rolledAt: curTs },
  ];

  // Snapshot stocks before attempting evicted legacy UUID replays (including forged future timestamp!)
  const preEss = getItemCount(s, MAT.essence);
  const preMarks = getItemCount(s, MAT.mark);
  const preLv = s.inventory.find((x) => x.uid === gearUid)?.enhanceLevel ?? 0;
  const prePill = s.beyondDaoBonuses?.atkPct ?? 0;
  const prePending = ensureV12C06State(s).pendingCopperCoffinDrops?.length ?? 0;
  const futureTs = curTs + 999_999_999;

  const ev1 = executeV12C06OriginRefinement(s, { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: uuid1, now: futureTs });
  const ev2 = exchangeV12C06TerminalEquipment(s, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[1] as Volume12C06TerminalEquipmentId, txId: uuid2, now: futureTs });
  const ev3 = strengthenV12C06TerminalEquipment(s, { uid: gearUid, txId: uuid3, now: futureTs });
  const ev4 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 1, txId: uuid4, now: futureTs });
  const ev5 = claimV12C06PendingCopperCoffinDrops(s, { txId: uuid5, now: futureTs });

  checkEq(ev1.ok, false, 'Evicted uuid1 refinement replay rejected even with future timestamp');
  checkEq(ev1.reasonCode, 'STALE_EVICTED_TX', 'Evicted uuid1 reasonCode STALE_EVICTED_TX');
  checkEq(ev2.ok, false, 'Evicted uuid2 gear exchange replay rejected even with future timestamp');
  checkEq(ev2.reasonCode, 'STALE_EVICTED_TX', 'Evicted uuid2 reasonCode STALE_EVICTED_TX');
  checkEq(ev3.ok, false, 'Evicted uuid3 strengthen replay rejected even with future timestamp');
  checkEq(ev3.reasonCode, 'STALE_EVICTED_TX', 'Evicted uuid3 reasonCode STALE_EVICTED_TX');
  checkEq(ev4.ok, false, 'Evicted uuid4 pill replay rejected even with future timestamp');
  checkEq(ev4.reasonCode, 'STALE_EVICTED_TX', 'Evicted uuid4 reasonCode STALE_EVICTED_TX');
  checkEq(ev5.ok, false, 'Evicted uuid5 pending drop replay rejected even with future timestamp');
  checkEq(ev5.reasonCode, 'STALE_EVICTED_TX', 'Evicted uuid5 reasonCode STALE_EVICTED_TX');

  // Verify ZERO state mutation from all 5 rejected replays
  checkEq(getItemCount(s, MAT.essence), preEss, 'Essence untouched after evicted replay');
  checkEq(getItemCount(s, MAT.mark), preMarks, 'Marks untouched after evicted replay');
  checkEq(s.inventory.find((x) => x.uid === gearUid)?.enhanceLevel ?? 0, preLv, 'Gear level untouched after evicted replay');
  checkEq(s.beyondDaoBonuses?.atkPct ?? 0, prePill, 'Pill bonus untouched after evicted replay');
  checkEq(ensureV12C06State(s).pendingCopperCoffinDrops?.length ?? 0, prePending, 'Pending drop queue untouched after evicted replay');

  // Evicted sequential tx (seq=6) with explicit txSeq also rejected
  const evSeq = executeV12C06OriginRefinement(s, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    txId: 'c06_tx_origin_refinement_seq6_999',
    txSeq: 6,
    now: futureTs,
  });
  checkEq(evSeq.ok, false, 'Evicted seq=6 rejected');
  checkEq(evSeq.reasonCode, 'STALE_EVICTED_TX', 'Evicted seq=6 reasonCode STALE_EVICTED_TX');

  // Push up to 1,000 total transactions -> normal consecutive operations continue smoothly!
  for (let i = 0; i < 790; i++) {
    const r = executeV12C06OriginRefinement(s, { recipeId: 'rec_c06_essence_to_shard', mode: '1', now: curTs });
    assert.equal(r.ok, true);
    curTs += 10;
  }
  const guard1000 = ensureV12C06State(s).txReplayGuard!;
  checkEq(guard1000.nextSeq, 1001, 'nextSeq is exactly 1001 after 1000 committed txs');
  checkEq(guard1000.evictedCount, 800, 'evictedCount is exactly 800 after 1000 txs');
  checkEq(guard1000.evictedHighWaterSeq, 800, 'evictedHighWaterSeq is exactly 800');
  checkEq(guard1000.recentTxIds.length, C06_TX_REPLAY_WINDOW_CAP, 'Window remains strictly bounded at 200');

  // Normal operations across all 5 entrypoints after 1,000 txs succeed cleanly
  const okAfter1k_1 = executeV12C06OriginRefinement(s, { recipeId: 'rec_c06_essence_to_shard', mode: '1', now: curTs });
  const okAfter1k_2 = exchangeV12C06TerminalEquipment(s, { itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[0] as Volume12C06TerminalEquipmentId, now: curTs + 1 });
  const okAfter1k_3 = strengthenV12C06TerminalEquipment(s, { uid: gearUid, now: curTs + 2 });
  const okAfter1k_4 = exchangeAndConsumeV12C06BeyondPill(s, { pillId, quantity: 1, now: curTs + 3 });
  const okAfter1k_5 = claimV12C06PendingCopperCoffinDrops(s, { now: curTs + 4 });
  checkEq(okAfter1k_1.ok, true, 'Normal refinement succeeds after 1000 txs');
  checkEq(okAfter1k_2.ok, true, 'Normal gear exchange succeeds after 1000 txs');
  checkEq(okAfter1k_3.ok, true, 'Normal gear strengthen succeeds after 1000 txs');
  checkEq(okAfter1k_4.ok, true, 'Normal pill exchange succeeds after 1000 txs');
  checkEq(okAfter1k_5.ok, true, 'Normal pending drop claim succeeds after 1000 txs');
  checkEq(ensureV12C06State(s).txReplayGuard?.nextSeq, 1006, 'nextSeq advanced cleanly to 1006');

  // Failed precondition MUST NOT advance nextSeq or block subsequent retry
  const seqBeforeFail = ensureV12C06State(s).txReplayGuard!.nextSeq;
  const failRes = executeV12C06OriginRefinement(s, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: 'custom',
    customCount: 999_999_999,
    now: curTs + 10,
  });
  checkEq(failRes.ok, false, 'Oversized customCount fails precondition');
  checkEq(ensureV12C06State(s).txReplayGuard!.nextSeq, seqBeforeFail, 'Failed precondition does NOT advance nextSeq');
  const retryRes = executeV12C06OriginRefinement(s, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    now: curTs + 11,
  });
  checkEq(retryRes.ok, true, 'Retry after failed precondition succeeds cleanly');

  // WDCS1 roundtrip preserves txReplayGuard high-water & still blocks evicted UUID
  const sAfterRT = roundtripWDCS1(s, curTs + 20);
  checkEq(ensureV12C06State(sAfterRT).txReplayGuard?.evictedHighWaterSeq, 806, 'WDCS1 roundtrip preserves evictedHighWaterSeq');
  checkEq(
    executeV12C06OriginRefinement(sAfterRT, { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: uuid1, now: futureTs }).reasonCode,
    'STALE_EVICTED_TX',
    'Evicted UUID still rejected after WDCS1 roundtrip'
  );

  // Mod disabled blocks transactional entrypoints without mutating txReplayGuard
  const nextBeforeModOff = ensureV12C06State(sAfterRT).txReplayGuard!.nextSeq;
  setModEnabled(sAfterRT, false);
  const modOffRes = executeV12C06OriginRefinement(sAfterRT, { recipeId: 'rec_c06_essence_to_shard', mode: '1', now: curTs + 30 });
  checkEq(modOffRes.ok, false, 'Mod disabled blocks origin refinement');
  checkEq(ensureV12C06State(sAfterRT).txReplayGuard!.nextSeq, nextBeforeModOff, 'Mod disabled does not mutate txReplayGuard');
  setModEnabled(sAfterRT, true);

  // 6-slot independence for txReplayGuard
  const txSlots = Array.from({ length: 6 }, (_, i) => {
    const st = makeTrueEndingState(now + i * 500);
    unlockFullC06Prereqs(st, now + i * 500);
    addItemToInventory(st, MAT.essence, 1000);
    return st;
  });
  checkEq(executeV12C06OriginRefinement(txSlots[0], { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: 'slot_shared_id', now }).ok, true, 'Slot 1 executes tx');
  for (let i = 1; i < 6; i++) {
    checkEq(ensureV12C06State(txSlots[i]).txReplayGuard?.nextSeq ?? 1, 1, `Slot ${i + 1} nextSeq independent of Slot 1`);
    checkEq(executeV12C06OriginRefinement(txSlots[i], { recipeId: 'rec_c06_essence_to_shard', mode: '1', txId: 'slot_shared_id', now }).ok, true, `Slot ${i + 1} executes same txId independently`);
  }
}

// ============================================================================
// PART D: Zero-Change Economy, Schema & Endgame Invariants
// ============================================================================
{
  checkEq(V12_C06_FROZEN_CONFIG_VERSION, 'v12.c06.frozen.1.0.0', 'Base frozen config version unchanged');
  const saveAuth = getV12C06SaveAuthorityConfig();
  checkEq(saveAuth.modSchemaVersion, 9, 'Save schema version remains 9');
  checkEq(saveAuth.saveSlots, 6, 'Save slots remain 6');
  checkEq(saveAuth.exportPrefix, 'WDCS1', 'Save export prefix remains WDCS1');

  const expectedTierRewards: Record<Volume12C06CopperCoffinTier, { firstUnits: number; repeatUnits: number; marks: number; respawn: number; dropRate: number }> = {
    1: { firstUnits: 20000, repeatUnits: 5000, marks: 1, respawn: 3600, dropRate: 0.02 },
    2: { firstUnits: 40000, repeatUnits: 12000, marks: 3, respawn: 5400, dropRate: 0.05 },
    3: { firstUnits: 70000, repeatUnits: 25000, marks: 8, respawn: 7200, dropRate: 0.1 },
    4: { firstUnits: 110000, repeatUnits: 60000, marks: 20, respawn: 10800, dropRate: 0.2 },
  };
  for (const tier of [1, 2, 3, 4] as const) {
    const r = V12_C06_COPPER_COFFIN_TIER_REWARDS[tier];
    const exp = expectedTierRewards[tier];
    checkEq(r.firstClearRewardSourceId, `c06_rew_coffin_tier_${tier}_first`, `Frozen T${tier} firstClearRewardSourceId intact`);
    checkEq(r.firstClearUnits, exp.firstUnits, `Frozen T${tier} firstClearUnits intact`);
    checkEq(r.repeatUnits, exp.repeatUnits, `Frozen T${tier} repeatUnits intact`);
    checkEq(r.copperCoffinMarks, exp.marks, `Frozen T${tier} marks intact`);
    checkEq(r.sharedRespawnSec, exp.respawn, `Frozen T${tier} respawnSec intact`);
    checkEq(V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER[tier], exp.dropRate, `Frozen T${tier} dropRate intact`);
    check(V12_C06_COPPER_COFFIN_TIER_STATS[tier].stats.hp > 0, `Frozen T${tier} stats.hp intact`);
  }
}

check(assertionCount >= 150, `Expected >= 150 assertions, got ${assertionCount}`);
console.log(`stage_xii_content_06_final_fix.test.ts PASS: ${assertionCount} assertions verified.`);
