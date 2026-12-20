import { VOLUME12_ALTAR_FINAL_MAP_ID } from '../../../../../../src/game/data/volume12WorldData';
import { buildDPanelState, PANEL_NOW } from '../../../../../../src/game/testHelpers/volume12TerminalPanelFixture';
import {
  attackAltarSourceNode,
  ensureVolume12State,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from '../../../../../../src/game/systems/volume12System';
import {
  V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_MAP_IDS,
  V12_C06_PUZZLE_MAP,
  getV12C06ExplorationNodes,
} from '../../../../../../src/game/data/volume12Content06FrozenData';
import { computeDerivedStats } from '../../../../../../src/game/systems/statsSystem';
import { startCombatActivity, tickCombat } from '../../../../../../src/game/systems/combatSystem';
import { reconcileV12C06SaveNormalization } from '../../../../../../src/game/systems/volume12Content06State';
import {
  claimV12C06Achievement,
  ensureV12C06State,
  hasVerifiedV12C06CopperCoffinTierFirstClear,
} from '../../../../../../src/game/systems/volume12Content06System';
import {
  creditV12C06UnifiedPrimordialRewardUnits,
  ensureV12C05AttributeGrowthState,
  executeV12C05AttributeAllocation,
} from '../../../../../../src/game/systems/volume12PrimordialAttributeSystem';
import type { GameState } from '../../../../../../src/game/types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const now = PANEL_NOW + 10_000;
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
const c06 = ensureV12C06State(s);
reconcileV12C06SaveNormalization(s, now);

// Legal 34,730 pts 45/25/30
const g = ensureV12C05AttributeGrowthState(s);
const deltaPts = Math.max(0, 34_730 - Math.floor(g.totalEarnedUnits / 10));
if (deltaPts > 0) {
  creditV12C06UnifiedPrimordialRewardUnits(s, {
    txKey: 'wp01_smoke_base',
    sourceId: 'c06_rew_idle_ex04',
    units: deltaPts * 10,
    isOnce: false,
    now,
  });
}
const availPts = Math.floor(g.unallocatedUnits / 10);
const atkPts = Math.floor(availPts * 0.45);
const defPts = Math.floor(availPts * 0.25);
const hpPts = availPts - atkPts - defPts;
executeV12C05AttributeAllocation(s, { direction: 'attack', mode: 'points', points: atkPts, operationId: 'wp01_atk', now });
executeV12C05AttributeAllocation(s, { direction: 'defense', mode: 'points', points: defPts, operationId: 'wp01_def', now });
executeV12C05AttributeAllocation(s, { direction: 'health', mode: 'points', points: hpPts, operationId: 'wp01_hp', now });

// Prereqs for Tier I
c06.unlockedMaps = Array.from(new Set([...c06.unlockedMaps, ...V12_C06_MAP_IDS]));
c06.completedExplorationNodeIds = Array.from(new Set(V12_C06_MAP_IDS.flatMap((m) => getV12C06ExplorationNodes(m).map((n) => n.nodeId))));
c06.solvedPuzzles = Object.keys(V12_C06_PUZZLE_MAP);
if (!s.unlockedMaps.includes(V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID)) {
  s.unlockedMaps.push(V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID);
}

const derived = computeDerivedStats(s);
s.currentHp = derived.maxHp;
s.currentQi = derived.maxQi;
s.currentMapId = V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID;
const startNow = now + 60_000;
const startRes = startCombatActivity(
  s,
  V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  false,
  startNow,
  { copperCoffinTier: 1 },
);
console.log('startRes:', JSON.stringify(startRes));
if (!startRes.ok) process.exit(1);

const rng = mulberry32(7 + 1000);
const origRandom = Math.random;
Math.random = rng;
let elapsed = 0;
try {
  while (s.activity.type === 'combat' && elapsed < 300) {
    tickCombat(s, 0.5, rng, startNow + elapsed * 1000);
    elapsed += 0.5;
  }
} finally {
  Math.random = origRandom;
}

const afterT = startNow + elapsed * 1000 + 1000;
const verified = hasVerifiedV12C06CopperCoffinTierFirstClear(s, 1);
const claimRes = claimV12C06Achievement(s, 'ach_v12_c06_08_coffin_tier1', afterT);
console.log(JSON.stringify({
  ok: startRes.ok,
  elapsedSec: elapsed,
  won: Boolean(s.volume12?.c06?.copperCoffin?.tierFirstCleared?.[1]),
  verified,
  claimRes,
  totalEarnedUnitsAfter: ensureV12C05AttributeGrowthState(s).totalEarnedUnits,
}, null, 2));
if (!verified || !claimRes.ok) process.exit(1);
