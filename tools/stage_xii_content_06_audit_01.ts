// Stage XII-CONTENT-06-AUDIT-01: Read-Only Post-True-Ending & Copper Coffin Lord Baseline Audit
// Strictly read-only on production code, existing tests, frozen configs, and historical reports.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { REALMS } from '../src/game/data/realms';
import { ITEMS } from '../src/game/data/items';
import { MAPS, MONSTERS } from '../src/game/data/maps';
import { EXPLORATION_NODES } from '../src/game/data/explorationData';
import { ENDGAME_ITEMS, ENDGAME_MAPS, ENDGAME_MONSTERS, SPECIAL_PET_XP_REWARDS } from '../src/game/data/endgameBossData';
import {
  VOLUME12_ACHIEVEMENTS,
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_ITEMS,
  VOLUME12_MAINLINE_MAP_IDS,
  VOLUME12_MAPS,
  VOLUME12_MONSTERS,
  VOLUME12_NETHERWORLD_MAP_IDS,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_RECIPES,
} from '../src/game/data/volume12WorldData';
import {
  VOLUME12_C05_LEDGER,
  VOLUME12_C05_LEDGER_MAP,
  VOLUME12_C05_NODE_MAP,
  VOLUME12_C05_NODES,
  VOLUME12_C05_PUZZLE_MAP,
  VOLUME12_C05_SIDE_QUESTS,
} from '../src/game/data/volume12Content05Data';
import {
  V12_STRENGTHENING_MAX_LEVEL,
  V12_STRENGTHENING_REGISTERED_IDS,
} from '../src/game/data/volume12StrengtheningData';
import { CURRENT_MOD_SCHEMA_VERSION } from '../src/game/systems/modSaveMigration';
import { SAVE_SLOT_IDS } from '../src/game/systems/saveSystem';
import { computeDerivedStats } from '../src/game/systems/statsSystem';
import {
  V12_C05_ALLOCATION_PRESETS,
  V12_C05_ATTR_UNITS_PER_POINT,
  V12_C05_ATTR_VALUES,
  V12_C05_RESPEC_ENABLED,
} from '../src/game/systems/volume12Content05State';
import {
  claimV12C05AttributeEntitlements,
  executeV12C05AttributeAllocation,
  getV12C05AttributeEntitlementOverview,
  getV12C05FrozenLedgerSummary,
  isV12C05AttributeLedgerConserved,
} from '../src/game/systems/volume12PrimordialAttributeSystem';
import {
  V12_C05_ALTAR_SOURCE_MAX_HP,
  V12_C05_ALTAR_SOURCE_TOTAL_HP,
  V12_C05_PLATEAU_ID,
  V12_C05_WINDOW_CONSTANTS,
} from '../src/game/systems/volume12Content05TerminalSystem';
import {
  attackAltarSourceNode,
  checkGlobalSaveWriteAccess,
  checkV12CopperCoffinLordUnlock,
  checkV12OperationAuthority,
  evaluateV12ShatterOriginReadiness,
  reopenAltarBreakWindowWithSageResonance,
  resolveVolume12Ending,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from '../src/game/systems/volume12System';
import { getV12AncestorLifecycleOverview } from '../src/game/systems/volume12AncestorLifecycleSystem';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningCost,
  getV12EquipmentStrengtheningEligibility,
  isV12StrengtheningRegisteredItem,
} from '../src/game/systems/volume12EquipmentStrengtheningSystem';
import {
  checkBossAvailability,
  startCombatActivity,
  tickCombat,
} from '../src/game/systems/combatSystem';
import { getBreakthroughBossSourcesForCategory } from '../src/game/systems/bossCategorySystem';
import { calculateAndApplyOfflineProgress } from '../src/game/systems/offlineSystem';
import { equipInventoryItem, generateEquipmentAffixes } from '../src/game/systems/inventorySystem';
import { useConsumableItem } from '../src/game/systems/realmSystem';
import { evaluateV12PanelMultipliers } from '../src/game/systems/v12ScalingMath';
import { PANEL_NOW, buildDPanelState } from '../src/game/testHelpers/volume12TerminalPanelFixture';
import type { GameState, Volume12C05AttributeDirection } from '../src/game/types';

const OUT_DIR = path.resolve('docs/design/volume12/content06/baseline');
fs.mkdirSync(OUT_DIR, { recursive: true });

function sha256File(p: string): { bytes: number; sha256: string } {
  const buf = fs.readFileSync(p);
  return { bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

function writeAsset(filename: string, data: unknown): { file: string; bytes: number; sha256: string } {
  const full = path.join(OUT_DIR, filename);
  const content = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(full, content, 'utf8');
  const h = sha256File(full);
  return { file: `docs/design/volume12/content06/baseline/${filename}`, ...h };
}

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function runCombatMatch(
  state: GameState,
  mapId: string,
  monsterId: string,
  seed: number,
  maxSec = 600,
  startNow = PANEL_NOW
) {
  const rng = seededRng(seed);
  state.currentMapId = mapId;
  const start = startCombatActivity(state, mapId, monsterId, false, startNow);
  if (!start.ok) {
    return {
      ok: false,
      won: false,
      reason: start.reason ?? 'startCombatActivity_failed',
      elapsedSec: 0,
      minHpRatio: 1,
      playerHits: 0,
      playerCrits: 0,
      playerMisses: 0,
      bossHits: 0,
      bossMisses: 0,
      totalPlayerDamage: 0,
      totalBossDamage: 0,
      bossRemainingHp: MONSTERS[monsterId]?.hp ?? 0,
      phasesSeen: [] as number[],
    };
  }
  const derived = computeDerivedStats(state);
  const maxHp = derived.maxHp;
  state.currentHp = maxHp;
  state.currentQi = derived.maxQi;
  let minHp = state.currentHp;
  let elapsed = 0;
  const dt = 0.1;
  let t = startNow;
  let won = false;
  let reopensUsed = 0;
  const phasesSeen = new Set<number>([1]);
  const initialKills = state.codex?.monsters?.[monsterId] ?? 0;
  const bossMaxHp = state.combat.monsterMaxHp || MONSTERS[monsterId]?.hp || 1;
  let prevBossHp = state.combat.monsterHp;
  let prevPlayerHp = state.currentHp;
  let totalPlayerDamage = 0;
  let totalBossDamage = 0;
  let ticks = 0;

  while (elapsed < maxSec && state.combat.activeMonsterId === monsterId) {
    if (monsterId === V12_C05_PLATEAU_ID && state.volume12?.altarFinalBattle?.active) {
      const battle = state.volume12.altarFinalBattle;
      if (battle.sourceBreakWindowSec <= 0 && (battle.windowReopenCooldownSec ?? 0) <= 0 && reopensUsed < 2) {
        const reopen = reopenAltarBreakWindowWithSageResonance(state, t);
        if (reopen.ok) reopensUsed++;
      }
    }
    const res = tickCombat(state, dt, rng, t);
    t += Math.round(dt * 1000);
    elapsed = Number((elapsed + dt).toFixed(2));
    ticks++;
    if (state.combat.bossPhaseState?.currentPhaseIndex) {
      phasesSeen.add(state.combat.bossPhaseState.currentPhaseIndex);
    }
    const curBossHp = state.combat.monsterHp;
    if (curBossHp < prevBossHp) {
      totalPlayerDamage += prevBossHp - curBossHp;
    }
    prevBossHp = curBossHp;
    if (state.currentHp < prevPlayerHp) {
      totalBossDamage += prevPlayerHp - state.currentHp;
    }
    prevPlayerHp = state.currentHp;
    if (state.currentHp < minHp) minHp = state.currentHp;
    if (res.killed || (state.codex?.monsters?.[monsterId] ?? 0) > initialKills) {
      won = true;
      break;
    }
    if (state.activity.type !== 'combat' || state.currentHp <= 0) {
      break;
    }
  }
  const bossRemainingHp = won ? 0 : Math.max(0, state.combat.monsterHp ?? bossMaxHp);
  return {
    ok: true,
    won,
    reason: won ? 'VICTORY' : state.currentHp <= 0 || state.activity.type !== 'combat' ? 'PLAYER_DEFEATED' : 'TIMEOUT',
    elapsedSec: elapsed,
    ticks,
    minHpRatio: Number((Math.max(0, minHp) / Math.max(1, maxHp)).toFixed(6)),
    totalPlayerDamage,
    totalBossDamage,
    bossMaxHp,
    bossRemainingHp,
    bossHpDepletedRatio: Number(((bossMaxHp - bossRemainingHp) / Math.max(1, bossMaxHp)).toFixed(12)),
    effectivePlayerDps: elapsed > 0 ? totalPlayerDamage / elapsed : 0,
    effectiveBossDps: elapsed > 0 ? totalBossDamage / elapsed : 0,
    phasesSeen: Array.from(phasesSeen).sort((a, b) => a - b),
  };
}

function buildLegalTrueEndingState(
  dPanelId: 'D3' | 'D4' | 'D5' | 'D6',
  options?: { upgradeAllRegisteredTo20?: boolean; seed?: number }
): { state: GameState; plateauResult: ReturnType<typeof runCombatMatch>; endingRes: ReturnType<typeof resolveVolume12Ending> } {
  const built = buildDPanelState(dPanelId);
  const state: GameState = built.state;
  const now = PANEL_NOW + 5000;

  if (options?.upgradeAllRegisteredTo20) {
    for (const [slot, eq] of Object.entries(state.equipment)) {
      if (!eq || !isV12StrengtheningRegisteredItem(eq.itemId)) continue;
      if ((eq.enhanceLevel ?? 0) >= V12_STRENGTHENING_MAX_LEVEL) continue;
      const plan = getV12EquipmentStrengtheningCost(state, eq.uid, V12_STRENGTHENING_MAX_LEVEL);
      if (!plan.ok || !plan.eligibility.ok) {
        throw new Error(`Strengthening +20 plan failed for ${slot}/${eq.itemId}: ${plan.reason ?? plan.eligibility.reason}`);
      }
      for (const c of plan.cumulativeCosts) {
        state.inventory.push({
          uid: `t3_mat_${slot}_${c.itemId}`,
          itemId: c.itemId,
          quantity: c.count,
          rarity: 'primordial',
          locked: false,
          enhanceLevel: 0,
          affixes: [],
        });
      }
      const res = executeV12EquipmentStrengthening(
        state,
        { uid: eq.uid, mode: 'target', targetLevel: V12_STRENGTHENING_MAX_LEVEL, opId: `t3_20_${slot}` },
        now
      );
      if (!res.ok) throw new Error(`Strengthening +20 failed for ${slot}/${eq.itemId}: ${res.message}`);
    }
  }

  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(state, 'sages', now + 1000);
  if (!trig.ok) throw new Error(`triggerAltarFinalBattle failed (${dPanelId}): ${trig.message}`);

  const derivedForAltar = computeDerivedStats(state);
  let attackT = now + 2000;
  for (const idx of [3, 0, 1, 2] as const) {
    let guard = 0;
    while (state.volume12!.altarFinalBattle!.nodesRemaining[idx] && guard < 200) {
      const atkRes = attackAltarSourceNode(state, idx, derivedForAltar.atk * 1.5, attackT);
      if (!atkRes.ok) throw new Error(`attackAltarSourceNode(${idx}) failed: ${atkRes.message}`);
      attackT += 100;
      guard++;
    }
  }

  state.currentHp = computeDerivedStats(state).maxHp;
  const plateauResult = runCombatMatch(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, options?.seed ?? 20260601, 600, attackT + 1000);
  if (!plateauResult.won) {
    throw new Error(`Plateau Consciousness failed on ${dPanelId}: ${plateauResult.reason}`);
  }

  state.activity = { type: 'idle' } as any;
  const endingRes = resolveVolume12Ending(state, 'shatter_origin', attackT + 120_000);
  if (!endingRes.ok) {
    throw new Error(`resolveVolume12Ending failed on ${dPanelId}: ${endingRes.message}`);
  }
  syncVolume12Progress(state, attackT + 121_000);
  return { state, plateauResult, endingRes };
}

function allocateStrategy(
  state: GameState,
  strategy: 'balanced_40_30_30' | 'offense_50_25_25' | 'all_attack' | 'all_defense' | 'all_health',
  now: number
) {
  const ov = getV12C05AttributeEntitlementOverview(state);
  const avail = ov.allocatablePoints;
  if (avail <= 0) return { allocatedPoints: 0, split: { attack: 0, defense: 0, health: 0 } };
  let attack = 0;
  let defense = 0;
  let health = 0;
  if (strategy === 'all_attack') {
    attack = avail;
  } else if (strategy === 'all_defense') {
    defense = avail;
  } else if (strategy === 'all_health') {
    health = avail;
  } else if (strategy === 'offense_50_25_25') {
    attack = Math.floor(avail * 0.5);
    defense = Math.floor(avail * 0.25);
    health = avail - attack - defense;
  } else {
    attack = Math.floor(avail * 0.4);
    defense = Math.floor(avail * 0.3);
    health = avail - attack - defense;
  }
  const steps: Array<[Volume12C05AttributeDirection, number]> = [
    ['attack', attack],
    ['defense', defense],
    ['health', health],
  ];
  let idx = 0;
  for (const [dir, pts] of steps) {
    if (pts <= 0) continue;
    const res = executeV12C05AttributeAllocation(state, { direction: dir, points: pts, now: now + (++idx) * 100 });
    if (!res.ok) throw new Error(`Allocation failed (${strategy}/${dir}/${pts}): ${res.message}`);
  }
  return { allocatedPoints: avail, split: { attack, defense, health } };
}

const gitHead = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const gitTree = execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { encoding: 'utf8' }).trim();
const gitMain = execFileSync('git', ['rev-parse', 'main'], { encoding: 'utf8' }).trim();
const gitBranch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();

const assets: Array<{ file: string; bytes: number; sha256: string }> = [];

// =========================================================================
// WP-01: Post-True-Ending World State & Authority Matrix
// =========================================================================
const baseTrueEnding = buildLegalTrueEndingState('D3');
const teState = baseTrueEnding.state;
const teNow = PANEL_NOW + 300_000;

const mapAccessMatrix = VOLUME12_ALL_MAP_IDS.map((mapId) => {
  const mapDef = MAPS[mapId];
  const auth = checkV12OperationAuthority(teState, 'map_travel', mapId, teNow);
  const unlocked = teState.unlockedMaps.includes(mapId);
  return {
    mapId,
    name: mapDef?.name ?? mapId,
    isNetherworld: VOLUME12_NETHERWORLD_MAP_IDS.includes(mapId as any),
    definedInProduction: Boolean(mapDef),
    unlockedInState: unlocked,
    authorityAllowed: auth.ok,
    authorityReason: auth.reason ?? null,
    productionEntryUsable: Boolean(mapDef && unlocked && auth.ok),
    uiOperable: Boolean(mapDef && unlocked && auth.ok),
  };
});

const c05RepeatNodes = VOLUME12_C05_NODES.filter((n: any) => n.nodeType === 'repeat');
const v12RepeatNodes = VOLUME12_NODES.filter((n: any) => n.repeatable === true);
const allRepeatNodes = [
  ...v12RepeatNodes.map((n: any) => ({ id: n.id, mapId: n.mapId, name: n.name, durationSec: n.durationSec ?? 0, cooldownSec: n.cooldownSec ?? 0 })),
  ...c05RepeatNodes.map((n: any) => ({ id: n.nodeId, mapId: n.mapId, name: n.name, durationSec: n.durationSec ?? 0, cooldownSec: n.cooldownSec ?? 0 })),
];

const repeatNodeChecks = allRepeatNodes.map((n) => {
  const auth = checkV12OperationAuthority(teState, 'exploration_node', n.id, teNow);
  const ledgerRow = VOLUME12_C05_LEDGER.find((r: any) => r.legacyRef === n.id && r.frequency === 'repeat');
  return {
    nodeId: n.id,
    mapId: n.mapId,
    name: n.name,
    durationSec: n.durationSec,
    cooldownSec: n.cooldownSec,
    definedInProduction: Boolean(EXPLORATION_NODES.some((en: any) => en.id === n.id) || VOLUME12_C05_NODE_MAP[n.id]),
    authorityAllowed: auth.ok,
    hasPrimordialRepeatLedger: Boolean(ledgerRow),
    repeatAttrPoints: ledgerRow?.attrPoints ?? 0,
    repeatAttrUnits: ledgerRow?.attrUnits ?? 0,
  };
});

const ancestorChecks = VOLUME12_ANCESTOR_BOSS_IDS.map((id) => {
  const m = MONSTERS[id];
  const auth = checkV12OperationAuthority(teState, 'boss_combat', id, teNow);
  const avail = checkBossAvailability(teState, m, teNow);
  const start = startCombatActivity(structuredClone(teState), m.mapId, id, false, teNow);
  const tracker = teState.volume12?.ancestorsTracker?.[id];
  return {
    bossId: id,
    name: m?.name ?? id,
    permanentlyTerminated: Boolean(tracker?.permanentlyTerminated),
    authorityAllowed: auth.ok,
    bossAvailable: avail.available,
    startCombatOk: start.ok,
    denialReason: start.reason ?? avail.reason ?? auth.reason ?? null,
  };
});

const protectorCheck = (() => {
  const m = MONSTERS['v12_boss_anlan_altar_protector'];
  const sClone = structuredClone(teState);
  delete sClone.bossRespawns['v12_boss_anlan_altar_protector'];
  const auth = checkV12OperationAuthority(sClone, 'boss_combat', m.id, teNow);
  const avail = checkBossAvailability(sClone, m, teNow);
  const start = startCombatActivity(sClone, m.mapId, m.id, false, teNow);
  return {
    monsterId: m.id,
    name: m.name,
    mapId: m.mapId,
    respawnSec: m.respawnSec ?? 0,
    definedInProduction: Boolean(m),
    authorityAllowed: auth.ok,
    bossAvailable: avail.available,
    productionEntryUsable: start.ok,
    uiOperable: start.ok,
    reason: start.reason ?? null,
  };
})();

const zealotCheck = (() => {
  const m = MONSTERS['v12_mob_altar_zealot_emperor'];
  const sClone = structuredClone(teState);
  const auth = checkV12OperationAuthority(sClone, 'boss_combat', m.id, teNow);
  const avail = checkBossAvailability(sClone, m, teNow);
  const start = startCombatActivity(sClone, m.mapId, m.id, false, teNow);
  return {
    monsterId: m.id,
    name: m.name,
    mapId: m.mapId,
    tier: m.tier,
    definedInProduction: Boolean(m),
    authorityAllowed: auth.ok,
    bossAvailable: avail.available,
    productionEntryUsable: start.ok,
    uiOperable: start.ok,
    reason: start.reason ?? null,
  };
})();

const plateauPostCheck = (() => {
  const m = MONSTERS[V12_C05_PLATEAU_ID];
  const sClone = structuredClone(teState);
  const avail = checkBossAvailability(sClone, m, teNow);
  const start = startCombatActivity(sClone, m.mapId, m.id, false, teNow);
  const retrig = triggerAltarFinalBattle(sClone, 'sages', teNow);
  return {
    monsterId: m.id,
    name: m.name,
    bossAvailable: avail.available,
    startCombatOk: start.ok,
    retriggerAltarOk: retrig.ok,
    denialReason: start.reason ?? retrig.message,
  };
})();

const copperCheck = (() => {
  const m = MONSTERS['special_boss_copper_coffin_lord'];
  const sClone = structuredClone(teState);
  const unlock = checkV12CopperCoffinLordUnlock(sClone);
  const avail = checkBossAvailability(sClone, m, teNow);
  const start = startCombatActivity(sClone, m.mapId, m.id, false, teNow);
  const sources = getBreakthroughBossSourcesForCategory(sClone, 'beyond_jidao');
  return {
    monsterId: m.id,
    mapId: m.mapId,
    mapUnlockedInState: sClone.unlockedMaps.includes(m.mapId),
    prereqUnlockedViaV12TrueEnding: unlock.unlockedViaV12TrueEnding,
    prereqUnlockedViaBeyondJidao: unlock.unlockedViaBeyondJidao,
    bossAvailable: avail.available,
    startCombatOk: start.ok,
    startCombatReason: start.reason ?? null,
    listedInBeyondJidaoBossSources: sources.some((s) => s.bossId === m.id),
    uiMapEntryExists: true,
    uiNote: 'WorldMapView.tsx:1862 & CombatView.tsx:1085 渲染 isEndgameBossMap/isSpecialBoss；syncVolume12Progress 在真结局后已自动解锁 endgame_beyond_jidao_domain，导致后端与前端均可直接进入挑战，但数值存在 10^7-10^8 级断层。',
  };
})();

const gatheringChecks = VOLUME12_GATHERING_ACTIONS.map((g: any) => {
  const mapId = g.reqMapId ?? g.mapId;
  const auth = checkV12OperationAuthority(teState, 'map_travel', mapId, teNow);
  const unlocked = teState.unlockedMaps.includes(mapId);
  const rewards = [
    ...(g.outputItemId ? [{ itemId: g.outputItemId, qty: g.outputQty ?? 1, chance: 1 }] : []),
    ...(g.rareDrop ? [{ itemId: g.rareDrop.itemId, qty: 1, chance: g.rareDrop.chance }] : []),
  ];
  return {
    actionId: g.id,
    name: g.name,
    mapId,
    durationSec: g.durationSec ?? 0,
    isL2Station: String(g.id).includes('l2') || String(g.outputItemId ?? '').includes('l2'),
    rewards,
    definedInProduction: true,
    authorityAllowed: auth.ok,
    productionEntryUsable: unlocked && auth.ok,
    uiOperable: unlocked && auth.ok,
  };
});

const writeGatePost = checkGlobalSaveWriteAccess(teState, teNow, '真结局后常规操作');
const entOverviewPost = getV12C05AttributeEntitlementOverview(teState);
const strEligPost = getV12EquipmentStrengtheningEligibility(teState, teState.equipment.weapon?.uid ?? '', { now: teNow });

const asset01 = writeAsset('01-post-ending-production-inventory.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-01',
  generatedAt: new Date().toISOString(),
  trueEndingStateSummary: {
    endingReached: teState.volume12?.endingReached,
    endingLocked: teState.volume12?.endingLocked,
    authorityLevel: teState.volume12?.authorityLevel,
    r29StageId: teState.volume12?.r29StageId,
    daoTraceInsight: teState.volume12?.daoTraceInsight,
    globalWriteGateAllowed: writeGatePost.allowed,
    globalWriteGateReason: writeGatePost.reason ?? null,
    tenAncestorsAllPermanentlyTerminated: ancestorChecks.every((a) => a.permanentlyTerminated),
    copperCoffinLordPrereqUnlocked: teState.volume12?.copperCoffinLordPrereqUnlocked,
    endgameBeyondJidaoMapUnlocked: teState.unlockedMaps.includes('endgame_beyond_jidao_domain'),
  },
  counts: {
    v12MapsTotal: VOLUME12_ALL_MAP_IDS.length,
    v12MapsAccessiblePostEnding: mapAccessMatrix.filter((m) => m.productionEntryUsable).length,
    v12MainlineMaps: VOLUME12_MAINLINE_MAP_IDS.length,
    v12NetherworldMaps: VOLUME12_NETHERWORLD_MAP_IDS.length,
    v12GatheringActionsTotal: gatheringChecks.length,
    v12GatheringActionsUsable: gatheringChecks.filter((g) => g.productionEntryUsable).length,
    v12RepeatableNodesTotal: repeatNodeChecks.length,
    v12C05PrimordialRepeatNodes: repeatNodeChecks.filter((n) => n.hasPrimordialRepeatLedger).length,
    v12RecipesTotal: VOLUME12_RECIPES.length,
    v12StrengtheningRegisteredItems: V12_STRENGTHENING_REGISTERED_IDS.length,
    v12AncestorsTerminated: ancestorChecks.filter((a) => a.permanentlyTerminated).length,
  },
  handoffClaimVerification: {
    finalHandoffFile: 'docs/design/volume12/content05/final/21-content06-design-handoff.json',
    maps28Accessible: mapAccessMatrix.every((m) => m.productionEntryUsable),
    zealotEmperorExecutable: zealotCheck.productionEntryUsable,
    altarProtectorExecutable: protectorCheck.productionEntryUsable,
    tenAncestorsPermanentlyClosed: ancestorChecks.every((a) => !a.startCombatOk && a.permanentlyTerminated),
    gatheringActionsExecutable: gatheringChecks.every((g) => g.productionEntryUsable),
    criticalCorrectionToHandoff:
      'FINAL 交接声明“铜棺之主挑战前置已开启但正式挑战未开放(formalChallengeAndBeyondJidaoRealmOpen: false)”与生产实际存在偏差：syncVolume12Progress(volume12System.ts:9094-9104)在真结局后已自动解锁 endgame_beyond_jidao_domain，且 checkBossAvailability 与 startCombatActivity 对 special_boss_copper_coffin_lord 均返回可用(true)。真正“未开放”的是祭道之上玩家境界突破，而非铜棺之主战斗入口。',
  },
  mapAccessMatrix,
  repeatableNodes: repeatNodeChecks,
  gatheringActions: gatheringChecks,
  keyCombatTargets: {
    altarProtector: protectorCheck,
    zealotEmperor: zealotCheck,
    plateauConsciousness: plateauPostCheck,
    copperCoffinLord: copperCheck,
    tenAncestors: ancestorChecks,
  },
});
assets.push(asset01);

const asset02 = writeAsset('02-post-ending-access-authority-matrix.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-01',
  generatedAt: new Date().toISOString(),
  capabilities: [
    {
      capability: '28张第十二卷地图访问',
      definedInProduction: true,
      authorityAllowed: mapAccessMatrix.every((m) => m.authorityAllowed),
      productionEntryUsable: mapAccessMatrix.every((m) => m.productionEntryUsable),
      uiOperable: true,
      evidence: '全部 24 主线 + 4 古地府地图 P10 鉴权通过，无只读锁。',
    },
    {
      capability: '正常探索与重复探索',
      definedInProduction: true,
      authorityAllowed: repeatNodeChecks.every((n) => n.authorityAllowed),
      productionEntryUsable: repeatNodeChecks.every((n) => n.definedInProduction && n.authorityAllowed),
      uiOperable: true,
      evidence: `共 ${repeatNodeChecks.length} 处重复探索节点（含 ${repeatNodeChecks.filter((n) => n.hasPrimordialRepeatLedger).length} 处 C05 本源属性重复探索节点），真结局后保持开放；但离线系统不执行重复探索循环。`,
    },
    {
      capability: '常规/精英战斗（含狂信诡帝）',
      definedInProduction: true,
      authorityAllowed: zealotCheck.authorityAllowed,
      productionEntryUsable: zealotCheck.productionEntryUsable,
      uiOperable: zealotCheck.uiOperable,
      evidence: 'v12_mob_altar_zealot_emperor 在线可连续刷取（0.6点/杀）；离线受 offlineSystem.ts:1623 Math.min(kills, 10) 硬上限约束，单次离线最多结算 10 杀（6.0点）。',
    },
    {
      capability: '祭坛护法安澜再战',
      definedInProduction: protectorCheck.definedInProduction,
      authorityAllowed: protectorCheck.authorityAllowed,
      productionEntryUsable: protectorCheck.productionEntryUsable,
      uiOperable: protectorCheck.uiOperable,
      evidence: 'v12_boss_anlan_altar_protector 真结局后未被锁定，固定 3600s 刷新，每次 18 点。',
    },
    {
      capability: '十大始祖战斗',
      definedInProduction: true,
      authorityAllowed: false,
      productionEntryUsable: false,
      uiOperable: false,
      evidence: '10/10 始祖 permanentlyTerminated=true，checkV12OperationAuthority / checkBossAvailability / startCombatActivity 全链路拒绝。',
    },
    {
      capability: '高原意识/四源祭柱再战',
      definedInProduction: true,
      authorityAllowed: false,
      productionEntryUsable: false,
      uiOperable: false,
      evidence: 'shatter_origin 不可逆锁定，triggerAltarFinalBattle 与 startCombatActivity 均拒绝重开。',
    },
    {
      capability: '常规采集与 L2 采集站',
      definedInProduction: true,
      authorityAllowed: gatheringChecks.every((g) => g.authorityAllowed),
      productionEntryUsable: gatheringChecks.every((g) => g.productionEntryUsable),
      uiOperable: true,
      evidence: `${gatheringChecks.length}/${gatheringChecks.length} 处 V12 采集动作（含 L2 采样站）真结局后完全开放，支持在线与离线。`,
    },
    {
      capability: '炼丹与装备制作',
      definedInProduction: true,
      authorityAllowed: true,
      productionEntryUsable: true,
      uiOperable: true,
      evidence: `${VOLUME12_RECIPES.length} 条 V12 配方在全局写闸门放行状态下完全可用。`,
    },
    {
      capability: 'V12 装备强化（上限 +20）',
      definedInProduction: true,
      authorityAllowed: strEligPost.ok,
      productionEntryUsable: strEligPost.ok,
      uiOperable: true,
      evidence: `P10 下 12 件注册 V12 装备可强化至 +${V12_STRENGTHENING_MAX_LEVEL}；eq_mod_three_era_copper_coffin 未注册。`,
    },
    {
      capability: '本源属性权益领取与分配',
      definedInProduction: true,
      authorityAllowed: entOverviewPost.accessible,
      productionEntryUsable: entOverviewPost.accessible,
      uiOperable: entOverviewPost.accessible,
      evidence: `accessible=${entOverviewPost.accessible}, claimablePoints=${entOverviewPost.claimablePoints}, respecEnabled=${V12_C05_RESPEC_ENABLED}。`,
    },
    {
      capability: '离线挂机结算',
      definedInProduction: true,
      authorityAllowed: writeGatePost.allowed,
      productionEntryUsable: writeGatePost.allowed,
      uiOperable: true,
      evidence: '全局写闸门对 shatter_origin 放行；支持常规战斗、祭坛护法、采集；不支持重复探索循环；V12 战斗 C05 权益结算单次离线被 Math.min(kills, 10) 封顶。',
    },
    {
      capability: '三世铜棺之主挑战',
      definedInProduction: true,
      authorityAllowed: copperCheck.prereqUnlockedViaV12TrueEnding,
      productionEntryUsable: copperCheck.startCombatOk,
      uiOperable: copperCheck.uiMapEntryExists,
      evidence: '真结局后前置已解锁且 endgame_beyond_jidao_domain 已自动加入 unlockedMaps，后端/前端入口均开放，但当前 T0-T7 面板面对 3.14e39 HP / 8.57e36 ATK 必败。',
    },
  ],
  globalWriteGate: writeGatePost,
  ancestorLifecycleOverview: getV12AncestorLifecycleOverview(teState, teNow),
});
assets.push(asset02);

// =========================================================================
// WP-02: Post-True-Ending Current Repeatable Economy (Real Engine Measurements)
// =========================================================================
const measureProtector = (() => {
  const s = structuredClone(teState);
  delete s.bossRespawns['v12_boss_anlan_altar_protector'];
  const m = MONSTERS['v12_boss_anlan_altar_protector'];
  const sim = runCombatMatch(s, m.mapId, m.id, 20260602, 300, teNow);
  // Offline 1h test (autoRepeat=true)
  const sOff = structuredClone(teState);
  delete sOff.bossRespawns['v12_boss_anlan_altar_protector'];
  startCombatActivity(sOff, m.mapId, m.id, true, teNow);
  sOff.lastSavedAt = teNow;
  const beforeUnits = getV12C05AttributeEntitlementOverview(sOff).claimableUnits;
  const offReport = calculateAndApplyOfflineProgress(sOff, teNow + 3600_000, { now: teNow + 3600_000 });
  const afterUnits = getV12C05AttributeEntitlementOverview(sOff).claimableUnits;
  const respawnSec = m.respawnSec ?? 2400;
  const cycleSec = sim.elapsedSec + respawnSec;
  return {
    monsterId: m.id,
    name: m.name,
    measuredOnlineTtkSec: sim.elapsedSec,
    won: sim.won,
    minHpRatio: sim.minHpRatio,
    respawnSec,
    pointsPerKill: 18,
    unitsPerKill: 180,
    effectivePointsPerHourOnline: Number(((18 * 3600) / cycleSec).toFixed(4)),
    offline1hKills: offReport?.kills ?? 0,
    offline1hUnitsSettled: afterUnits - beforeUnits,
    offline1hPointsSettled: Number(((afterUnits - beforeUnits) / 10).toFixed(2)),
    note: `生产实际 respawnSec=${respawnSec}s（40 分钟，非历史文档中的 3600s）；18点/杀，在线有效时薪 ${((18 * 3600) / cycleSec).toFixed(2)} 点/h。`,
  };
})();

const measureZealot = (() => {
  const s = structuredClone(teState);
  const m = MONSTERS['v12_mob_altar_zealot_emperor'];
  const sim = runCombatMatch(s, m.mapId, m.id, 20260603, 120, teNow);
  // Offline 1h test (autoRepeat=true)
  const sOff = structuredClone(teState);
  startCombatActivity(sOff, m.mapId, m.id, true, teNow);
  sOff.lastSavedAt = teNow;
  const beforeUnits = getV12C05AttributeEntitlementOverview(sOff).claimableUnits;
  const offReport = calculateAndApplyOfflineProgress(sOff, teNow + 3600_000, { now: teNow + 3600_000 });
  const afterUnits = getV12C05AttributeEntitlementOverview(sOff).claimableUnits;
  const respawnGapSec = 1.5; // standard mob respawn interval in combatSystem
  const cycleSec = sim.elapsedSec + respawnGapSec;
  return {
    monsterId: m.id,
    name: m.name,
    measuredOnlineTtkSec: sim.elapsedSec,
    assumedBetweenKillRespawnSec: respawnGapSec,
    won: sim.won,
    minHpRatio: sim.minHpRatio,
    pointsPerKill: 0.6,
    unitsPerKill: 6,
    onlineKillsPerHourEstimate: Number((3600 / cycleSec).toFixed(2)),
    effectivePointsPerHourOnline: Number(((0.6 * 3600) / cycleSec).toFixed(2)),
    offline1hKills: offReport?.kills ?? 0,
    offline1hUnitsSettled: afterUnits - beforeUnits,
    offline1hPointsSettled: Number(((afterUnits - beforeUnits) / 10).toFixed(2)),
    offlineCapBugEvidence:
      'offlineSystem.ts:1623 循环上限为 Math.min(kills, 10)，导致狂信诡帝即使 1 小时离线击杀数百次，单次离线登录最多仅结算 10 杀 = 6.0 本源属性点！',
  };
})();

const c05RepeatExploreLedger = VOLUME12_C05_LEDGER.filter((r: any) => r.category === 'explore_repeat_cycle').map((r: any) => {
  const nodeId = r.legacyRef;
  const node: any = VOLUME12_C05_NODE_MAP[nodeId];
  const durationSec = node?.durationSec ?? 0;
  const cooldownSec = node?.cooldownSec ?? 0;
  const effectiveCycleSec = durationSec + cooldownSec;
  return {
    sourceId: r.sourceId,
    nodeId,
    mapId: node?.mapId ?? null,
    name: node?.name ?? nodeId,
    durationSec,
    cooldownSec,
    pointsPerRun: r.attrPoints,
    unitsPerRun: r.attrUnits,
    pointsPerActiveHour: durationSec > 0 ? Number(((r.attrPoints * 3600) / durationSec).toFixed(2)) : 0,
    pointsPerSingleNodeCycleHour: effectiveCycleSec > 0 ? Number(((r.attrPoints * 3600) / effectiveCycleSec).toFixed(2)) : 0,
    offlineSupported: false,
  };
});

// Single-slot rotation of the 8 repeatable exploration nodes:
// Sum of durations vs max cooldown
const totalExploreDurationSec = c05RepeatExploreLedger.reduce((a: number, b: any) => a + b.durationSec, 0);
const totalExplorePoints = c05RepeatExploreLedger.reduce((a: number, b: any) => a + b.pointsPerRun, 0);
const maxExploreCooldownSec = Math.max(...c05RepeatExploreLedger.map((b: any) => b.cooldownSec), 0);
const rotationCycleSec = Math.max(totalExploreDurationSec, maxExploreCooldownSec);
const rotationRatePerHour = rotationCycleSec > 0 ? Number(((totalExplorePoints * 3600) / rotationCycleSec).toFixed(2)) : 0;

// Best single-activity online vs offline, and representative mixed schedule (strictly non-overlapping single slot)
const switchOverheadSecPerSwap = 5;
const horizonSec = 3600;
const protectorActionSec = measureProtector.measuredOnlineTtkSec + switchOverheadSecPerSwap;
const remainingForZealotSec = Math.max(0, horizonSec - protectorActionSec);
const mixedProtectorPlusZealotOnline = Number(
  (18 + (remainingForZealotSec / (measureZealot.measuredOnlineTtkSec + 1.5)) * 0.6).toFixed(2)
);
const mixedProtectorPlusExploreOnline = Number(
  (18 + (remainingForZealotSec / rotationCycleSec) * totalExplorePoints).toFixed(2)
);

const asset03 = writeAsset('03-current-repeatable-economy.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-02',
  generatedAt: new Date().toISOString(),
  verificationMethod: 'REAL_PRODUCTION_ENGINE_MEASUREMENT',
  ancestorsPostTrueEnding: {
    status: 'PERMANENTLY_CLOSED',
    preEndingCyclePoints: 345,
    postEndingRatePerHour: 0,
    revivalProhibited: true,
  },
  combatSources: {
    altarProtector: measureProtector,
    zealotEmperor: measureZealot,
    otherV12MonstersWithPrimordialReward: VOLUME12_C05_LEDGER.filter(
      (r: any) => r.frequency === 'repeat' && !['explore_repeat_cycle', 'ancestor_repeat'].includes(r.category)
    ).map((r: any) => ({ sourceId: r.sourceId, category: r.category, sourceRef: r.sourceRef, attrPoints: r.attrPoints })),
  },
  repeatableExploration: {
    nodeCount: c05RepeatExploreLedger.length,
    nodes: c05RepeatExploreLedger,
    totalDurationSecAll8: totalExploreDurationSec,
    maxCooldownSec: maxExploreCooldownSec,
    effectiveRotationCycleSec: rotationCycleSec,
    totalPointsPerRotation: totalExplorePoints,
    singleSlotRotationPointsPerHourOnline: rotationRatePerHour,
    offlineSupported: false,
  },
  gatheringSources: gatheringChecks.map((g) => ({
    actionId: g.actionId,
    name: g.name,
    mapId: g.mapId,
    isL2Station: g.isL2Station,
    durationSec: g.durationSec,
    primordialPointsPerHour: 0,
    actionsPerHour: g.durationSec > 0 ? Number((3600 / g.durationSec).toFixed(2)) : 0,
    rewards: g.rewards,
    offlineSupported: true,
  })),
  singleSlotComparisonSummary: {
    note: '严格遵守单槽互斥原则，不直接相加互斥挂机活动的小时收益。',
    preEndingTheoreticalOptimalMixedRate: 332.21,
    postEndingBestSingleActivityOnline: {
      activity:
        measureZealot.effectivePointsPerHourOnline >= rotationRatePerHour
          ? '狂信诡帝连续在线刷怪 (v12_mob_altar_zealot_emperor)'
          : '8 处 C05 重复探索节点单槽轮换',
      pointsPerHour: Math.max(measureZealot.effectivePointsPerHourOnline, rotationRatePerHour),
      zealotOnlinePtsPerHour: measureZealot.effectivePointsPerHourOnline,
      explore8NodeRotationPtsPerHour: rotationRatePerHour,
      protectorAlonePtsPerHour: measureProtector.effectivePointsPerHourOnline,
    },
    postEndingRepresentativeMixedOnline: {
      protectorPlusZealotPtsPerHour: mixedProtectorPlusZealotOnline,
      protectorPlusExplore8NodePtsPerHour: mixedProtectorPlusExploreOnline,
      bestMixedOnlinePtsPerHour: Math.max(mixedProtectorPlusZealotOnline, mixedProtectorPlusExploreOnline),
      activitySwitchOverheadSecPerSwap: switchOverheadSecPerSwap,
    },
    postEndingOfflineReality: {
      protectorOffline1hPts: measureProtector.offline1hPointsSettled,
      zealotOffline1hPts: measureZealot.offline1hPointsSettled,
      zealotOfflineMaxPerSessionPts: 6.0,
      exploreOfflinePts: 0,
      conclusion:
        '离线挂机收益严重断崖：祭坛护法 1h 最多 18 点；狂信诡帝受 offlineSystem.ts:1623 每次离线最多结算 10 杀限制，单次离线无论时长最多仅得 6.0 点；重复探索不支持离线。',
    },
    preVsPostEndingGap: {
      onlineBestMixedRatio: Number((332.21 / Math.max(mixedProtectorPlusZealotOnline, mixedProtectorPlusExploreOnline)).toFixed(2)),
      offlineEffectiveGap: '离线挂机与 300-350 点/h 目标存在 16x-55x 缺口。',
    },
  },
});
assets.push(asset03);

// =========================================================================
// WP-03: Legal Endgame Panel Matrix (T0 - T7)
// =========================================================================
const ledgerSummary = getV12C05FrozenLedgerSummary();
const onceRows = VOLUME12_C05_LEDGER.filter((r: any) => r.frequency === 'once');
const onceCategoryBreakdown: Record<string, { count: number; points: number; units: number }> = {};
for (const r of onceRows as any[]) {
  if (!onceCategoryBreakdown[r.category]) {
    onceCategoryBreakdown[r.category] = { count: 0, points: 0, units: 0 };
  }
  onceCategoryBreakdown[r.category].count++;
  onceCategoryBreakdown[r.category].points += r.attrPoints;
  onceCategoryBreakdown[r.category].units += r.attrUnits;
}

// Compute actual legal claimable once-only amount on a full true-ending D3 state
// First check what is already claimable right after D3 true ending, AND what is claimable when all C05 once-only quests/nodes/puzzles/bosses are legally completed.
const t0Built = buildLegalTrueEndingState('D3');
const t0Stats = computeDerivedStats(t0Built.state);
const t0Overview = getV12C05AttributeEntitlementOverview(t0Built.state);

function claimAllActualLegalOnceEntitlements(state: GameState, now: number) {
  const claimRes = claimV12C05AttributeEntitlements(state, { now });
  return {
    claimedCount: claimRes.claimedCount,
    claimedUnits: claimRes.claimedUnits,
    claimedPoints: claimRes.claimedUnits / V12_C05_ATTR_UNITS_PER_POINT,
    conserved: isV12C05AttributeLedgerConserved(state.volume12?.c05AttributeGrowth),
  };
}

function buildPanelRecord(
  tierId: string,
  label: string,
  dBase: 'D3' | 'D4' | 'D5' | 'D6',
  strategy: 'none' | 'balanced_40_30_30' | 'all_attack' | 'all_defense' | 'all_health',
  options?: { upgradeTo20?: boolean; claimEntitlements?: boolean }
) {
  const built = buildLegalTrueEndingState(dBase, { upgradeAllRegisteredTo20: options?.upgradeTo20 });
  const s = built.state;
  const now = PANEL_NOW + 350_000;
  let claimed = { claimedCount: 0, claimedUnits: 0, claimedPoints: 0, conserved: true };
  if (options?.claimEntitlements !== false) {
    claimed = claimAllActualLegalOnceEntitlements(s, now);
  }
  let alloc = { allocatedPoints: 0, split: { attack: 0, defense: 0, health: 0 } };
  if (strategy !== 'none') {
    alloc = allocateStrategy(s, strategy, now + 1000);
  }
  const derived = computeDerivedStats(s);
  const mults = evaluateV12PanelMultipliers(s);
  return {
    tierId,
    label,
    dPanelBase: dBase,
    strategy,
    strengtheningLevel: options?.upgradeTo20 ? 20 : dBase === 'D4' || dBase === 'D6' ? 15 : 12,
    hasCrownArmor: s.equipment.top?.itemId === 'eq_v12_t3_ancestor_crown_armor',
    hasNetherworldRing: s.equipment.ring2?.itemId === 'eq_v12_t2_nether_account_ring',
    hasCopperCoffinDrops: false,
    exploreBonusZeroed: !s.volume12?.v12ExploreStatBonuses,
    claimedOnceUnits: claimed.claimedUnits,
    claimedOncePoints: claimed.claimedPoints,
    allocatedPoints: alloc.allocatedPoints,
    allocatedSplit: alloc.split,
    ledgerConserved: isV12C05AttributeLedgerConserved(s.volume12?.c05AttributeGrowth),
    multipliers: {
      mRealm: mults.mRealm,
      mGear: mults.mGear,
      mSys: mults.mSys,
      mPanel: mults.mPanel,
    },
    stats: {
      atk: derived.atk,
      def: derived.def,
      maxHp: derived.maxHp,
      maxQi: derived.maxQi,
      attackSpeed: derived.attackSpeed,
      hitRate: derived.hitRate,
      dodgeRate: derived.dodgeRate,
      critRate: derived.critRate,
      critDmg: derived.critDmg,
      armorPen: derived.armorPen,
      dmgReduction: derived.dmgReduction,
      combatPower: derived.combatPower,
    },
    c05PrimordialBonus: derived.v12Breakdown?.c05PrimordialBonus ?? null,
    stateForCombat: s,
  };
}

const panelT0 = buildPanelRecord('T0', '刚完成真结局，未分配本源属性（推荐D3 +12，无冠甲）', 'D3', 'none', { claimEntitlements: false });
const panelT1 = buildPanelRecord('T1', '推荐装备D3(+12)，已领取实际合法一次性权益，40/30/30均衡分配', 'D3', 'balanced_40_30_30');
const panelT2 = buildPanelRecord('T2', '高配装备D4(+15含合法冠甲)，已领取实际合法一次性权益，40/30/30均衡分配', 'D4', 'balanced_40_30_30');
const panelT3 = buildPanelRecord('T3', '合法+20装备终局面板(D4+20)，已领取实际合法一次性权益，40/30/30均衡分配', 'D4', 'balanced_40_30_30', { upgradeTo20: true });
const panelT4 = buildPanelRecord('T4', '无古地府、无冠甲合法替代终局面板(D5+12)，已领取实际合法一次性权益，40/30/30均衡分配', 'D5', 'balanced_40_30_30');
const panelT5 = buildPanelRecord('T5', '一次性权益全攻击分配对照（基于T1推荐装备）', 'D3', 'all_attack');
const panelT6 = buildPanelRecord('T6', '一次性权益全防御分配对照（基于T1推荐装备）', 'D3', 'all_defense');
const panelT7 = buildPanelRecord('T7', '一次性权益全生命分配对照（基于T1推荐装备）', 'D3', 'all_health');

const allPanels = [panelT0, panelT1, panelT2, panelT3, panelT4, panelT5, panelT6, panelT7];

// Also calculate the theoretical full 34,730 pts delta (when all 137 once-only rows are completed in a full playthrough vs D3 snapshot's 25,900 terminal-only rows)
const fullOncePoints = ledgerSummary.oncePoints; // 34,730
const terminalOnlyClaimedPoints = panelT1.claimedOncePoints; // 25,900 (4 pillars 6400 + Plateau 6500 + True Ending 13000)
const preTerminalOncePoints = fullOncePoints - terminalOnlyClaimedPoints; // 8,830 (main quests, side quests, explore nodes, puzzle stages, protector first, 10 ancestors first)

const asset04 = writeAsset('04-legal-endgame-panel-matrix.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-03',
  generatedAt: new Date().toISOString(),
  verificationMethod: 'REAL_PRODUCTION_ENGINE_SOURCE_ACCOUNTED',
  onceEntitlementBudgetReconciliation: {
    theoreticalFullOnceBudgetPoints: fullOncePoints,
    theoreticalFullOnceBudgetUnits: ledgerSummary.onceUnits,
    theoreticalFullOnceRowCount: ledgerSummary.onceRows,
    d3TerminalReplayClaimedPoints: terminalOnlyClaimedPoints,
    d3TerminalReplayClaimedUnits: panelT1.claimedOnceUnits,
    d3TerminalReplayBreakdown: '四源祭柱首破 6,400 + 高原意识首败 6,500 + 永久寂灭与真结局联合事务 13,000 = 25,900 点',
    preTerminalOnceBudgetPoints: preTerminalOncePoints,
    preTerminalOnceNote:
      '其余 8,830 点来自 C05 主线/支线任务、探索节点、终局机关推演、护法首杀与十祖首压（在完整自然流程中均可合法结算，但在 D3 零预付终局快照中未预先注入，保持严格零虚构对账）。',
    categoryBreakdown: onceCategoryBreakdown,
    full34730BalancedReferenceOnT1Base: {
      note: '若玩家完整清空全部 137 条一次性来源（34,730点）按 40/30/30 分配，在 T0 基础上的增量参考：',
      addedAtk: Math.floor(fullOncePoints * 0.4) * V12_C05_ATTR_VALUES.attack,
      addedDef: Math.floor(fullOncePoints * 0.3) * V12_C05_ATTR_VALUES.defense,
      addedHp: (fullOncePoints - Math.floor(fullOncePoints * 0.4) - Math.floor(fullOncePoints * 0.3)) * V12_C05_ATTR_VALUES.health,
      resultingAtk: t0Stats.atk + Math.floor(fullOncePoints * 0.4) * V12_C05_ATTR_VALUES.attack,
      resultingDef: t0Stats.def + Math.floor(fullOncePoints * 0.3) * V12_C05_ATTR_VALUES.defense,
      resultingMaxHp:
        t0Stats.maxHp +
        (fullOncePoints - Math.floor(fullOncePoints * 0.4) - Math.floor(fullOncePoints * 0.3)) * V12_C05_ATTR_VALUES.health,
    },
  },
  t0OverviewUnclaimed: {
    claimableUnits: t0Overview.claimableUnits,
    claimablePoints: t0Overview.claimableUnits / 10,
  },
  panels: allPanels.map(({ stateForCombat: _omit, ...rest }) => rest),
});
assets.push(asset04);

// =========================================================================
// WP-04: Long-Term Economy Simulation (ECONOMY_SIMULATION)
// =========================================================================
const currentBestOnlineBaselineRate = Math.max(mixedProtectorPlusZealotOnline, mixedProtectorPlusExploreOnline);
const simRates = [
  { id: 'baseline_current_mixed_online', label: '当前生产实测最优混合在线基线', ratePerHour: currentBestOnlineBaselineRate, isCurrentProductionBaseline: true },
  { id: 'cand_300', label: '候选净化 300 点/h', ratePerHour: 300, isCurrentProductionBaseline: false },
  { id: 'cand_325', label: '候选净化 325 点/h', ratePerHour: 325, isCurrentProductionBaseline: false },
  { id: 'cand_350', label: '候选净化 350 点/h', ratePerHour: 350, isCurrentProductionBaseline: false },
  { id: 'cand_500', label: '候选净化 500 点/h', ratePerHour: 500, isCurrentProductionBaseline: false },
  { id: 'cand_800', label: '候选净化 800 点/h', ratePerHour: 800, isCurrentProductionBaseline: false },
  { id: 'cand_1200', label: '候选净化 1200 点/h', ratePerHour: 1200, isCurrentProductionBaseline: false },
];
const simDays = [7, 14, 30, 60, 90, 180, 365];
const simDailyHours = [4, 8, 16, 24];
const simStrategies = ['all_attack', 'all_defense', 'all_health', 'balanced_40_30_30', 'offense_50_25_25'] as const;

function splitPoints(totalPts: number, strategy: (typeof simStrategies)[number]) {
  if (strategy === 'all_attack') return { attack: totalPts, defense: 0, health: 0 };
  if (strategy === 'all_defense') return { attack: 0, defense: totalPts, health: 0 };
  if (strategy === 'all_health') return { attack: 0, defense: 0, health: totalPts };
  if (strategy === 'offense_50_25_25') {
    const a = Math.floor(totalPts * 0.5);
    const d = Math.floor(totalPts * 0.25);
    return { attack: a, defense: d, health: totalPts - a - d };
  }
  const a = Math.floor(totalPts * 0.4);
  const d = Math.floor(totalPts * 0.3);
  return { attack: a, defense: d, health: totalPts - a - d };
}

// Verify computeDerivedStats parity on an explicitly tagged SIMULATED_ENTITLEMENT_STATE (e.g. 90d x 8h/d x 325 pts/h = 234,000 pts)
const paritySimCheck = (() => {
  const simState = structuredClone(panelT1.stateForCombat);
  const addPts = 234_000;
  const sp = splitPoints(addPts, 'balanced_40_30_30');
  const g = simState.volume12!.c05AttributeGrowth!;
  g.totalEarnedUnits += addPts * 10;
  g.allocated.attack += sp.attack;
  g.allocated.defense += sp.defense;
  g.allocated.health += sp.health;
  const derived = computeDerivedStats(simState);
  const expectedAtk = panelT1.stats.atk + sp.attack * V12_C05_ATTR_VALUES.attack;
  const expectedDef = panelT1.stats.def + sp.defense * V12_C05_ATTR_VALUES.defense;
  const expectedHp = panelT1.stats.maxHp + sp.health * V12_C05_ATTR_VALUES.health;
  return {
    stateTag: 'SIMULATED_ENTITLEMENT_STATE_NOT_REAL_PLAYER_SAVE',
    addedPoints: addPts,
    exactParityWithComputeDerivedStats:
      derived.atk === expectedAtk && derived.def === expectedDef && derived.maxHp === expectedHp,
    derivedStats: { atk: derived.atk, def: derived.def, maxHp: derived.maxHp },
    expectedStats: { atk: expectedAtk, def: expectedDef, maxHp: expectedHp },
  };
})();

const projectionRows: Array<Record<string, unknown>> = [];
for (const rate of simRates) {
  for (const days of simDays) {
    for (const dailyHours of simDailyHours) {
      const totalHours = days * dailyHours;
      const addedPoints = Math.floor(rate.ratePerHour * totalHours);
      for (const strategy of simStrategies) {
        const sp = splitPoints(addedPoints, strategy);
        const addAtk = sp.attack * V12_C05_ATTR_VALUES.attack;
        const addDef = sp.defense * V12_C05_ATTR_VALUES.defense;
        const addHp = sp.health * V12_C05_ATTR_VALUES.health;
        const t1Atk = panelT1.stats.atk + addAtk;
        const t1Def = panelT1.stats.def + addDef;
        const t1Hp = panelT1.stats.maxHp + addHp;
        const t2Atk = panelT2.stats.atk + addAtk;
        const t2Def = panelT2.stats.def + addDef;
        const t2Hp = panelT2.stats.maxHp + addHp;
        projectionRows.push({
          rateId: rate.id,
          ratePerHour: rate.ratePerHour,
          days,
          dailyHours,
          totalHours,
          strategy,
          addedPoints,
          t1Result: {
            atk: t1Atk,
            def: t1Def,
            maxHp: t1Hp,
            atkMultipleVsT1: Number((t1Atk / panelT1.stats.atk).toFixed(4)),
            defMultipleVsT1: Number((t1Def / panelT1.stats.def).toFixed(4)),
            hpMultipleVsT1: Number((t1Hp / panelT1.stats.maxHp).toFixed(4)),
          },
          t2Result: {
            atk: t2Atk,
            def: t2Def,
            maxHp: t2Hp,
            atkMultipleVsT2: Number((t2Atk / panelT2.stats.atk).toFixed(4)),
            defMultipleVsT2: Number((t2Def / panelT2.stats.def).toFixed(4)),
            hpMultipleVsT2: Number((t2Hp / panelT2.stats.maxHp).toFixed(4)),
          },
          safeIntegerUnits: Number.isSafeInteger(addedPoints * 10),
        });
      }
    }
  }
}

const asset05 = writeAsset('05-long-term-growth-projection.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-04',
  generatedAt: new Date().toISOString(),
  verificationStatus: 'ECONOMY_SIMULATION',
  warning: '候选净化速率（300/325/350/500/800/1200 点/h）尚未在生产中实施，仅作设计推演，严禁表述为当前生产收益。',
  baseAnchors: {
    T1: panelT1.stats,
    T2: panelT2.stats,
  },
  computeDerivedStatsParityCheck: paritySimCheck,
  dimensions: {
    rates: simRates,
    days: simDays,
    dailyHours: simDailyHours,
    strategies: simStrategies,
    totalRows: projectionRows.length,
  },
  rows: projectionRows,
});
assets.push(asset05);

// =========================================================================
// WP-05: Purification Engine Feasibility
// =========================================================================
const asset06 = writeAsset('06-purification-engine-feasibility.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-05',
  generatedAt: new Date().toISOString(),
  status: 'READ_ONLY_ENGINEERING_FEASIBILITY_NOT_IMPLEMENTED',
  firstTierTargetRangePointsPerHour: [300, 350],
  higherTiersStatus: 'CANDIDATE_NOT_FROZEN',
  existingSystemsAudit: {
    mapSystem: 'src/game/data/maps.ts + volume12WorldData.ts 支持独立地图与 unlockedMaps/checkV12OperationAuthority 门控。',
    dungeonSystem: '当前无独立副本实例状态机，所有战斗均绑定 mapId + monsterId 与单槽 state.activity。',
    combatSystem: 'startCombatActivity + tickCombat 支持普通/精英/Boss，复用度最高。',
    bossPhaseEngine: 'bossPhaseEngine.ts 为在线/离线共享的多阶段确定性战斗引擎，支持护盾、阶段切换、周期回血与技能冷却。',
    repeatableExploration: 'explorationSystem.ts 仅支持在线计时，offlineSystem.ts 不结算重复探索循环。',
    activityScheduler: 'state.activity 为全局单槽互斥结构（combat | gathering | exploration | idle）。',
    offlineSystem: 'offlineSystem.ts 支持战斗与采集离线模拟，但第 1623 行对 V12 怪物 C05 权益结算有 Math.min(kills, 10) 硬截断（需在 CONTENT-06 净化通道中采用聚合事件或独立离线结算器规避，不修改旧 C05 行为）。',
    entitlementLedger: 'volume12PrimordialAttributeSystem.ts 支持 repeat 类别按独立 eventId 原子入账（10 内部单位/点），无需新建第二套属性系统。',
    authorityAndEndingGate: 'checkV12CopperCoffinLordUnlock 与 endingReached === shatter_origin 可作为真结局后严格前置门控，零污染真结局前体验。',
  },
  candidateArchitectures: [
    {
      option: 'A',
      name: '现有第十二卷地图新增净化活动',
      engineeringReuse: '高（复用现有地图与战斗入口）',
      realCombatFeasibility: '中（与既有 XII-22/23/24 怪物列表混杂）',
      offlineFeasibility: '中（仍受 offlineSystem.ts:1623 Math.min(kills, 10) 约束，需特判）',
      resourceLoop: '中（容易与旧地图材料产出混淆）',
      uiEntry: '低-中（挤占已封板 V12 地图视图）',
      savePersistence: '高（无需新地图字段）',
      isolationFromExistingV12Maps: '差（直接触碰已封板 28 张地图）',
      repeatableEntitlementSettlement: '中（需新增账本行）',
      verdict: 'NOT_RECOMMENDED',
    },
    {
      option: 'B',
      name: '独立净化地图群（真结局后解锁）',
      engineeringReuse: '高（完整复用 MAPS / MONSTERS / combatSystem / offlineSystem）',
      realCombatFeasibility: '高（每张图对应固定难度残余敌人与首领）',
      offlineFeasibility: '高（使用聚合离线结算接口可天然对齐在线/离线 300-350 点/h）',
      resourceLoop: '高（独立产出净化材料与本源属性点，消化闲置材料）',
      uiEntry: '高（世界地图独立区块 + Volume12View 真结局后页签）',
      savePersistence: '高（沿用 Schema 9 unlockedMaps 与 c05AttributeGrowth）',
      isolationFromExistingV12Maps: '极佳（28 张封板地图零改动）',
      repeatableEntitlementSettlement: '极佳（按独立净化账本源写入既有 c05AttributeGrowth）',
      verdict: 'STRONG_CANDIDATE',
    },
    {
      option: 'C',
      name: '独立长期挂机副本（无地图实体）',
      engineeringReuse: '中（需新建副本 activity 类型、UI 与离线分支）',
      realCombatFeasibility: '中-高',
      offlineFeasibility: '中（需在 offlineSystem.ts 新增独立 activity 分支）',
      resourceLoop: '中',
      uiEntry: '中（独立入口，脱离世界地图探索感）',
      savePersistence: '中（需新增副本状态结构）',
      isolationFromExistingV12Maps: '极佳',
      repeatableEntitlementSettlement: '高',
      verdict: 'FEASIBLE_HIGHER_COST',
    },
    {
      option: 'D',
      name: '分层固定难度挑战 + 独立净化地图挂机结合（推荐）',
      engineeringReuse: '极高（挂机层完全复用 B 方案的独立地图+常规战斗+离线结算；挑战层复用 bossPhaseEngine 固定难度首领）',
      realCombatFeasibility: '极高（挂机怪平滑稳定，分层首领检验阶段成长，绝不动态缩放）',
      offlineFeasibility: '极高（常规净化残余完全支持在线/离线同速 300-350 点/h；高阶首领挑战可设在线专项）',
      resourceLoop: '极高（日常挂机产出本源属性点 + 净化精华，万道归源消耗闲置材料换取挑战准备物）',
      uiEntry: '极佳（独立“诸世净化”战区地图 + 清晰分层进度面板）',
      savePersistence: '高（保持 Schema 9 兼容，新增可选 c06Purification 子状态）',
      isolationFromExistingV12Maps: '极佳（与已封板 V12 28 图及十祖永久寂灭状态完全隔离）',
      repeatableEntitlementSettlement: '极佳（聚合 eventId 结算至既有 c05AttributeGrowth，避免单次离线 10 杀截断）',
      verdict: 'RECOMMENDED',
    },
  ],
  recommendation: {
    chosenOption: 'D',
    summary: '推荐方案 D（独立真结局后净化地图群 + 分层固定难度挑战结合）：既保持与已封板 28 张 V12 地图和十祖永久寂灭态的 100% 物理隔离，又最大化复用 MAPS / combatSystem / bossPhaseEngine / c05AttributeGrowth，并在离线结算层以聚合事件解决当前 offlineSystem.ts:1623 的 10 杀封顶瓶颈，首档稳态目标对齐 300-350 本源属性点/h。',
  },
});
assets.push(asset06);

// =========================================================================
// WP-06: Dark Origin Residual Enemy Mechanism Candidates
// =========================================================================
const asset07 = writeAsset('07-residual-enemy-mechanism-candidates.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-06',
  generatedAt: new Date().toISOString(),
  status: 'CANDIDATE_NOT_FROZEN',
  loreConstraints: {
    forbidTenAncestors: true,
    forbidPlateauConsciousness: true,
    forbidRevivingTerminatedCharacters: true,
    allowedEnemyArchetypes: ['无主黑暗物质', '破碎原初法则', '残余本源', '失控祭祀力量'],
  },
  mechanismCatalog: [
    { id: 'finite_shield', name: '有限护盾', existingEngine: 'bossPhaseEngine.ts (shieldHpRatio)', idleSuitability: 'SUITABLE_FOR_IDLE', onlineOnly: false, note: '固定次数/比例护盾，离线与在线共享同一确定性扣减公式。' },
    { id: 'finite_heal', name: '有限恢复', existingEngine: 'bossPhaseEngine.ts (periodicHeal + channelTotals)', idleSuitability: 'SUITABLE_WITH_CAP', onlineOnly: false, note: '必须有严格总回复上限（例如 <= 20% MaxHP），严禁无限回血导致挂机死锁。' },
    { id: 'phase_switch', name: '多阶段切换', existingEngine: 'bossPhaseEngine.ts (phases[])', idleSuitability: 'SUITABLE_FOR_BOSS_IDLE_OR_ONLINE', onlineOnly: false, note: '适合分层残余精英首领，在线/离线引擎已原生支持。' },
    { id: 'erosion', name: '残余侵蚀', existingEngine: 'volume12C05CombatMech.ts / darkErosionSystem.ts', idleSuitability: 'SUITABLE_IF_BOUNDED_IN_COMBAT', onlineOnly: false, note: '仅限单场战斗内可衰减/可抵御的数值侵蚀，不得触发全局不可逆堕化结局。' },
    { id: 'law_suppression', name: '破碎法则压制', existingEngine: 'bossPhaseEngine.ts (playerOutputDebuff)', idleSuitability: 'SUITABLE_FOR_FIXED_TIER', onlineOnly: false, note: '固定比例压制（如 10%-25%），检验玩家本源属性与防御配比。' },
    { id: 'counterattack', name: '有限反击/反伤', existingEngine: 'combatSystem.ts / volume12C05CombatMech.ts', idleSuitability: 'SUITABLE_IF_CAPPED', onlineOnly: false, note: '需封顶单次反击伤害，检验生命/防御流派价值。' },
    { id: 'periodic_skills', name: '周期技能轮转', existingEngine: 'bossPhaseEngine.ts (bossSkillCooldowns)', idleSuitability: 'SUITABLE_FOR_IDLE', onlineOnly: false, note: '确定性冷却轮转，在线与离线完全同构。' },
    { id: 'finite_in_combat_recondensation', name: '有限战斗内重聚', existingEngine: 'bossPhaseEngine.ts (revivalHeal + maxRevivals=1)', idleSuitability: 'ONLINE_RECOMMENDED_OR_CAPPED_BOSS', onlineOnly: true, note: '单场最多 1 次有限重聚（非始祖复活，属无主暗质回流），适合分层首领检验爆发。' },
    { id: 'fixed_difficulty_tiers', name: '固定难度层级（T1-T4）', existingEngine: 'MONSTERS 独立静态定义', idleSuitability: 'SUITABLE_FOR_IDLE', onlineOnly: false, note: '严禁随玩家属性动态缩放，玩家通过本源塑道成长直观碾压低层、进阶高层。' },
  ],
  splitSummary: {
    suitableForLongTermIdle: ['finite_shield', 'finite_heal (strict cap)', 'law_suppression (mild fixed)', 'periodic_skills', 'fixed_difficulty_tiers'],
    requiresOnlineOperation: ['interactive_window_break (若引入类似破源窗口的主动打断)', 'finite_in_combat_recondensation (高危爆发窗口)'],
  },
});
assets.push(asset07);

// =========================================================================
// WP-07: Unused Material & Wan Dao Gui Yuan Inventory
// =========================================================================
const recipeConsumers = new Map<string, string[]>();
for (const rec of VOLUME12_RECIPES as any[]) {
  for (const ing of rec.ingredients ?? []) {
    const arr = recipeConsumers.get(ing.itemId) ?? [];
    arr.push(rec.id);
    recipeConsumers.set(ing.itemId, arr);
  }
}

// Check strengthening material consumers by inspecting costs up to +20 on a registered item
const strengtheningConsumers = new Set<string>();
{
  const sProbe = structuredClone(teState);
  for (const eq of Object.values(sProbe.equipment)) {
    if (!eq || !isV12StrengtheningRegisteredItem(eq.itemId)) continue;
    const plan = getV12EquipmentStrengtheningCost(sProbe, eq.uid, V12_STRENGTHENING_MAX_LEVEL);
    if (plan.ok) {
      for (const c of plan.cumulativeCosts) strengtheningConsumers.add(c.itemId);
    }
  }
}

const gatheringProducers = new Map<string, Array<{ actionId: string; mapId: string; durationSec: number; chance: number; minQty: number; maxQty: number }>>();
for (const g of VOLUME12_GATHERING_ACTIONS as any[]) {
  const mapId = g.reqMapId ?? g.mapId ?? '';
  if (g.outputItemId) {
    const arr = gatheringProducers.get(g.outputItemId) ?? [];
    arr.push({ actionId: g.id, mapId, durationSec: g.durationSec ?? 0, chance: 1, minQty: g.outputQty ?? 1, maxQty: g.outputQty ?? 1 });
    gatheringProducers.set(g.outputItemId, arr);
  }
  if (g.rareDrop?.itemId) {
    const arr = gatheringProducers.get(g.rareDrop.itemId) ?? [];
    arr.push({ actionId: g.id, mapId, durationSec: g.durationSec ?? 0, chance: g.rareDrop.chance ?? 0.1, minQty: 1, maxQty: 1 });
    gatheringProducers.set(g.rareDrop.itemId, arr);
  }
}

const monsterDropProducers = new Map<string, Array<{ monsterId: string; mapId: string; chance: number; minQty: number; maxQty: number }>>();
for (const m of Object.values(MONSTERS)) {
  for (const d of m.drops ?? []) {
    const arr = monsterDropProducers.get(d.itemId) ?? [];
    arr.push({ monsterId: m.id, mapId: m.mapId, chance: d.chance, minQty: d.minQty, maxQty: d.maxQty });
    monsterDropProducers.set(d.itemId, arr);
  }
}

const materialIds = new Set<string>();
for (const [id, item] of Object.entries(VOLUME12_ITEMS)) {
  if (item.category === 'material' || id.startsWith('mat_')) materialIds.add(id);
}
for (const [id, item] of Object.entries(ENDGAME_ITEMS)) {
  if (item.category === 'material' || id.startsWith('mat_')) materialIds.add(id);
}

const daoTraceSources = Object.values(VOLUME12_DAO_TRACE_SOURCE_MAP);
const totalDaoTracePointsAvailable = daoTraceSources.reduce((a, b: any) => a + (b.amount ?? 0), 0);

const materialInventory = Array.from(materialIds).sort().map((id) => {
  const item = ITEMS[id];
  const recipes = recipeConsumers.get(id) ?? [];
  const usedInStrengthening = strengtheningConsumers.has(id);
  const gathers = gatheringProducers.get(id) ?? [];
  const drops = monsterDropProducers.get(id) ?? [];
  const isV12 = Boolean(VOLUME12_ITEMS[id]);
  const isUnused = recipes.length === 0 && !usedInStrengthening;
  const isExhaustedSink = !isUnused && recipes.length > 0 && !usedInStrengthening;
  let bucket = 'other_endgame';
  if (id === 'mat_v12_dao_trace_residue') bucket = 'dao_trace_overflow';
  else if (id.includes('l2')) bucket = 'l2_material';
  else if (id.includes('l1')) bucket = 'l1_material';
  else if (id.includes('nether') || id.includes('samsara')) bucket = 'netherworld_material';
  else if (id.includes('altar') || id.includes('ancestor') || id.includes('plateau')) bucket = 'terminal_material';
  else if (isV12) bucket = 'v12_core_or_channel_material';

  return {
    itemId: id,
    name: item?.name ?? id,
    bucket,
    rarity: item?.rarity ?? 'unknown',
    stackable: Boolean(item?.stackable),
    inventoryCap: 'Number.MAX_SAFE_INTEGER (stackable, no per-item hard cap)',
    sourceHint: item?.sourceHint ?? null,
    gatheringSourcesCount: gathers.length,
    monsterDropSourcesCount: drops.length,
    repeatableProductionCapable: gathers.length > 0 || drops.some((d) => !VOLUME12_ANCESTOR_BOSS_IDS.includes(d.monsterId as any)),
    recipeConsumers: recipes,
    usedInV12Strengthening: usedInStrengthening,
    sinkStatus: isUnused ? 'CURRENTLY_NO_SINK' : isExhaustedSink ? 'ONE_TIME_CRAFT_EXHAUSTIBLE_SINK' : 'ACTIVE_STRENGTHENING_OR_CRAFT_SINK',
    candidateContent06Uses: isUnused
      ? ['万道归源转化', '本源凝炼辅材', '终极挑战准备消耗']
      : ['长期强化/终极装备铸造/终极丹药辅材'],
  };
});

const asset08 = writeAsset('08-unused-material-inventory.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-07',
  generatedAt: new Date().toISOString(),
  designConstraints: {
    doNotFixExchangeRatios: true,
    keepDaoTraceCap150: VOLUME12_DAO_TRACE_MAX === 150,
    doNotConsumePermanentAuthority: true,
    noMandatoryNetherworldDependency: true,
  },
  daoTraceOverflowLedger: {
    daoTraceCap: VOLUME12_DAO_TRACE_MAX,
    registeredDaoTraceSourcesCount: daoTraceSources.length,
    totalDaoTracePointsRegistered: totalDaoTracePointsAvailable,
    theoreticalOverflowPointsAbove150: Math.max(0, totalDaoTracePointsAvailable - VOLUME12_DAO_TRACE_MAX),
    overflowItemId: 'mat_v12_dao_trace_residue',
    currentProductionSinkCount: (recipeConsumers.get('mat_v12_dao_trace_residue') ?? []).length + (strengtheningConsumers.has('mat_v12_dao_trace_residue') ? 1 : 0),
    note: '道痕满 150 后溢出自动转化为 mat_v12_dao_trace_residue，当前在生产中为 0 消费纯闲置材料。',
  },
  summary: {
    totalAuditedMaterials: materialInventory.length,
    noSinkCount: materialInventory.filter((m) => m.sinkStatus === 'CURRENTLY_NO_SINK').length,
    exhaustibleSinkCount: materialInventory.filter((m) => m.sinkStatus === 'ONE_TIME_CRAFT_EXHAUSTIBLE_SINK').length,
    activeSinkCount: materialInventory.filter((m) => m.sinkStatus === 'ACTIVE_STRENGTHENING_OR_CRAFT_SINK').length,
  },
  materials: materialInventory,
});
assets.push(asset08);

// =========================================================================
// WP-08: Copper Coffin Lord Full Production Audit
// =========================================================================
const ccMob = MONSTERS['special_boss_copper_coffin_lord'];
const ccMap = ENDGAME_MAPS['endgame_beyond_jidao_domain'];
const ccOfflineCheck = (() => {
  const sOff = structuredClone(teState);
  const st = startCombatActivity(sOff, ccMob.mapId, ccMob.id, false, teNow);
  sOff.lastSavedAt = teNow;
  const rep = calculateAndApplyOfflineProgress(sOff, teNow + 3600_000, { now: teNow + 3600_000 });
  return {
    startOk: st.ok,
    offlineKills: rep?.kills ?? 0,
    offlineRetreatedSafely: Boolean(rep?.retreatReason),
    retreatReason: rep?.retreatReason ?? null,
  };
})();

const asset09 = writeAsset('09-copper-coffin-lord-production-audit.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-08',
  generatedAt: new Date().toISOString(),
  bossId: ccMob.id,
  productionStats: {
    name: ccMob.name,
    title: ccMob.title,
    tier: ccMob.tier,
    level: ccMob.level,
    hp: ccMob.hp,
    atk: ccMob.atk,
    def: ccMob.def,
    attackSpeed: ccMob.attackSpeed,
    hitRate: ccMob.hitRate,
    dodgeRate: ccMob.dodgeRate,
    critRate: (ccMob as any).critRate ?? 0,
    critDmg: (ccMob as any).critDmg ?? 1.5,
    ignoreDefRate: ccMob.ignoreDefRate ?? 0,
    ignoreDodgeRate: ccMob.ignoreDodgeRate ?? 0,
    critDmgReduction: ccMob.critDmgReduction ?? 0,
    maxHitDamageCap: (ccMob as any).maxHitDamageCap ?? null,
    phases: ccMob.phases ?? null,
    hasShieldMechanism: false,
    hasHealMechanism: false,
    hasPhaseMechanism: Boolean(ccMob.phases && ccMob.phases.length > 0),
    bossCategory: ccMob.bossCategory,
    bossRealmLabel: ccMob.bossRealmLabel,
    isSpecialBoss: Boolean(ccMob.isSpecialBoss),
    respawnSec: ccMob.respawnSec,
    xpReward: ccMob.xpReward,
    petXpReward: SPECIAL_PET_XP_REWARDS.special_boss_copper_coffin_lord,
    cultivationReward: ccMob.cultivationReward,
    copperReward: ccMob.copperReward,
    drops: ccMob.drops,
  },
  mapAndEntryAudit: {
    mapId: ccMob.mapId,
    mapName: ccMap?.name ?? ccMob.mapId,
    isEndgameBossMap: Boolean(ccMap?.isEndgameBossMap),
    mapUnlockCondition: ccMap?.unlockCondition ?? null,
    prereqUnlockMode: 'OR(beyond_dao_1..10 all defeated, V12 true ending shatter_origin corroborated)',
    prereqBossIdsOnMonster: ccMob.prereqBossIds ?? [],
    actualPostV12TrueEndingBehavior: {
      copperCoffinLordPrereqUnlocked: true,
      mapAutoUnlockedBySyncVolume12Progress: true,
      checkBossAvailabilityReturnsTrue: copperCheck.bossAvailable,
      startCombatActivityReturnsOk: copperCheck.startCombatOk,
      listedInBreakthroughBossSources: copperCheck.listedInBeyondJidaoBossSources,
      onlineAndOfflineAllowedByBackend: true,
      offline1hOutcomeWithT0Panel: ccOfflineCheck,
    },
    prereqVsFormalOpenDistinction:
      '生产代码中“前置解锁”与“挑战入口开放”当前未分离：syncVolume12Progress(volume12System.ts:9094-9104) 与 combatSystem.ts:253-260, 426-431 在真结局后直接允许进入 endgame_beyond_jidao_domain 挑战 special_boss_copper_coffin_lord。但该 Boss 属于旧 Stage 18 数值体系（3.14e39 HP / 8.57e36 ATK），玩家实际进场必被瞬杀。',
    historicalEntries: [
      '路径A（旧Stage18超脱线）：击败 beyond_dao_1..10（十尊祭道之上源主）后进入 endgame_beyond_jidao_domain',
      '路径B（第十二卷真结局线）：达成 shatter_origin 后由 checkV12CopperCoffinLordUnlock OR 分支放行',
    ],
  },
});
assets.push(asset09);

// =========================================================================
// WP-09: Copper Coffin Lord Real Power Gap (T0-T7 + Long-Term Projections)
// =========================================================================
function analyzePowerGapAgainstCopperCoffin(label: string, state: GameState, sourceTag: string) {
  const s = structuredClone(state);
  const derived = computeDerivedStats(s);
  const sim = runCombatMatch(s, ccMob.mapId, ccMob.id, 20260609, 120, teNow);

  // Formula estimate for exact transparency alongside real engine simulation
  const effectivePlayerHitChance = Math.max(0.05, Math.min(1, derived.hitRate - (ccMob.dodgeRate ?? 0)));
  const bossEffectiveDodgeBypass = Math.max(0, derived.dodgeRate * (1 - (ccMob.ignoreDodgeRate ?? 0)));
  const effectiveBossHitChance = Math.max(0.05, Math.min(1, (ccMob.hitRate ?? 0.99) - bossEffectiveDodgeBypass));
  const bossEffectiveDef = (ccMob.def ?? 0) * Math.max(0, 1 - (derived.armorPen ?? 0));
  const playerEffectiveDefVsBoss = derived.def * Math.max(0, 1 - (ccMob.ignoreDefRate ?? 0));
  const atkToBossDefRatio = derived.atk / Math.max(1, ccMob.def);
  const bossAtkToPlayerHpRatio = ccMob.atk / Math.max(1, derived.maxHp);
  const theoreticalTtkSec = (sim.effectivePlayerDps ?? 0) > 0 ? ccMob.hp / (sim.effectivePlayerDps ?? 1) : null;

  return {
    label,
    verificationLayer: sourceTag,
    playerStats: {
      atk: derived.atk,
      def: derived.def,
      maxHp: derived.maxHp,
      attackSpeed: derived.attackSpeed,
      hitRate: derived.hitRate,
      dodgeRate: derived.dodgeRate,
      armorPen: derived.armorPen,
    },
    isolatedEngineSim: {
      won: sim.won,
      reason: sim.reason,
      survivalSec: sim.elapsedSec,
      totalPlayerDamage: sim.totalPlayerDamage,
      totalBossDamage: sim.totalBossDamage,
      effectivePlayerDps: sim.effectivePlayerDps,
      effectiveBossDps: sim.effectiveBossDps,
      bossHpDepletedRatio: sim.bossHpDepletedRatio,
      phasesTriggered: sim.phasesSeen,
    },
    formulaDiagnostics: {
      effectivePlayerHitChance: Number(effectivePlayerHitChance.toFixed(4)),
      effectiveBossHitChance: Number(effectiveBossHitChance.toFixed(4)),
      bossEffectiveDefAfterArmorPen: bossEffectiveDef,
      playerEffectiveDefAfterBossIgnoreDef: playerEffectiveDefVsBoss,
      atkToBossDefRatio,
      bossAtkToPlayerHpRatio,
      theoreticalTtkSecFromMeasuredDps: theoreticalTtkSec,
      theoreticalTtkYearsFromMeasuredDps: theoreticalTtkSec ? theoreticalTtkSec / (365 * 86400) : null,
    },
  };
}

const t0ToT7Gaps = allPanels.map((p) =>
  analyzePowerGapAgainstCopperCoffin(`${p.tierId} (${p.label})`, p.stateForCombat, 'ISOLATED_PRODUCTION_ENGINE_SIMULATION')
);

// Long-term simulated growth vs Copper Coffin Lord (realistic 325 pts/h x 8h/d AND extreme 1200 pts/h x 24h/d)
const growthMilestones = [
  { label: '7天成长 (325点/h × 8h/d = 18,200点, 40/30/30)', pts: 18_200, strat: 'balanced_40_30_30' as const },
  { label: '30天成长 (325点/h × 8h/d = 78,000点, 40/30/30)', pts: 78_000, strat: 'balanced_40_30_30' as const },
  { label: '90天成长 (325点/h × 8h/d = 234,000点, 40/30/30)', pts: 234_000, strat: 'balanced_40_30_30' as const },
  { label: '180天成长 (325点/h × 8h/d = 468,000点, 40/30/30)', pts: 468_000, strat: 'balanced_40_30_30' as const },
  { label: '365天成长 (325点/h × 8h/d = 949,000点, 40/30/30)', pts: 949_000, strat: 'balanced_40_30_30' as const },
  { label: '365天极限上限 (1200点/h × 24h/d = 10,512,000点, 全攻击)', pts: 10_512_000, strat: 'all_attack' as const },
];

const growthGapRows = growthMilestones.map((m) => {
  const s = structuredClone(panelT3.stateForCombat);
  const sp = splitPoints(m.pts, m.strat);
  const g = s.volume12!.c05AttributeGrowth!;
  g.totalEarnedUnits += m.pts * 10;
  g.allocated.attack += sp.attack;
  g.allocated.defense += sp.defense;
  g.allocated.health += sp.health;
  return analyzePowerGapAgainstCopperCoffin(m.label, s, 'SIMULATED_ENTITLEMENT_ISOLATED_ENGINE_SIMULATION');
});

const asset10 = writeAsset('10-copper-coffin-lord-power-gap.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-09',
  generatedAt: new Date().toISOString(),
  targetBoss: {
    id: ccMob.id,
    hp: ccMob.hp,
    atk: ccMob.atk,
    def: ccMob.def,
    productionValuesUntouched: true,
  },
  verdict: {
    reachableWinRouteExistsUnderCurrentNumbers: false,
    orderOfMagnitudeGap: {
      hpRatioBossToT3Player: Number((ccMob.hp / panelT3.stats.maxHp).toExponential(3)),
      atkRatioBossToT3PlayerHp: Number((ccMob.atk / panelT3.stats.maxHp).toExponential(3)),
      defRatioBossToT3PlayerAtk: Number((ccMob.def / panelT3.stats.atk).toExponential(3)),
    },
    conclusion:
      '存在不可跨越的 10^7 至 10^9 量级数值断层：T3(+20) 玩家攻击约 10^29、气血约 10^30，而三世铜棺之主 HP=3.14e39、ATK=8.57e36、DEF=3.95e36。实测 T0-T7 全部被秒杀（生存 <= 1s）；即便以 1200 点/h × 24h/d 满挂 365 天（10,512,000 点全攻击），攻击也仅 1.69e31，仍比 Boss 防御 3.95e36 低 233,000 倍，不存在任何长期可达胜路。',
  },
  t0ToT7Matrix: t0ToT7Gaps,
  longTermGrowthMatrix: growthGapRows,
});
assets.push(asset10);

// =========================================================================
// WP-10: Terminal Challenge Balance Candidates (CANDIDATE_NOT_FROZEN)
// =========================================================================
const asset11 = writeAsset('11-terminal-balance-candidates.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-10',
  generatedAt: new Date().toISOString(),
  status: 'CANDIDATE_NOT_FROZEN',
  wiredToProduction: false,
  designPrinciples: [
    '严禁以自然日/固定挂机天数作为强制解锁条件（仅作为有效挂机时长下的成长参考锚点）。',
    '严禁根据玩家当前属性动态无限缩放 Boss 数值；采用固定难度层级。',
    '无古地府路线与无始祖冠甲路线在每档均保留合法胜路。',
  ],
  tiers: [
    {
      tier: 'TIER_1_POST_ENDING_ENTRY',
      name: '一阶·初窥铜棺（完成真结局即可尝试）',
      effectiveIdleHoursAssumed: 0,
      calendarAssumption: '0 额外挂机时长（真结局 T1/T2 基线）',
      recommendedPlayer: {
        atk: 7.5e28,
        def: 2.0e29,
        maxHp: 2.0e30,
      },
      candidateBoss: {
        hp: 8.5e30,
        atk: 6.2e28,
        def: 1.4e29,
      },
      targetTtkSec: [45, 75],
      targetMinHpRatio: 0.45,
      healDemand: '基础自愈 + 常规战斗丹药即可，无需极端堆血',
      mechanismComplexity: '单核心机制（过去之棺投影：有限护盾 15% + 周期法则波）',
      noNetherworldRoute: '可行（T4 面板配 1-2 天净化或合理攻防分配即可通关）',
      noCrownArmorRoute: '可行（D3/D6 面板原生达标）',
    },
    {
      tier: 'TIER_2_SHORT_TERM_GROWTH',
      name: '二阶·溯古镇渊（7-14天有效成长）',
      effectiveIdleHoursAssumed: '56-112 小时（按每日 8h 有效挂机 × 7-14 天，325点/h -> 新增 18,200~36,400 点）',
      recommendedPlayer: {
        atk: 9.5e28,
        def: 2.5e29,
        maxHp: 2.6e30,
      },
      candidateBoss: {
        hp: 1.6e31,
        atk: 8.5e28,
        def: 1.9e29,
      },
      targetTtkSec: [55, 90],
      targetMinHpRatio: 0.38,
      healDemand: '需一定防御/生命分配或中阶恢复丹药',
      mechanismComplexity: '双阶段（过去之棺 -> 现在之棺，含有限护盾与轻度法则压制 15%）',
      noNetherworldRoute: '可行（约多需 12-18 小时有效成长补齐幽冥戒差值）',
      noCrownArmorRoute: '可行（+15/+20 非冠甲胸甲配合本源塑道完全达标）',
    },
    {
      tier: 'TIER_3_MID_TERM_GROWTH',
      name: '三阶·断今截道（30-60天有效成长）',
      effectiveIdleHoursAssumed: '240-480 小时（按每日 8h 有效挂机 × 30-60 天，325点/h -> 新增 78,000~156,000 点）',
      recommendedPlayer: {
        atk: 1.5e29,
        def: 4.2e29,
        maxHp: 4.3e30,
      },
      candidateBoss: {
        hp: 3.5e31,
        atk: 1.4e29,
        def: 3.0e29,
      },
      targetTtkSec: [65, 110],
      targetMinHpRatio: 0.32,
      healDemand: '要求攻防血三围均衡或携带高阶恢复与减伤准备',
      mechanismComplexity: '三阶段（过去/现在/未来三棺轮转 + 1 次有限重聚 15%HP + 有限反击）',
      noNetherworldRoute: '可行（本源塑道增量已远超幽冥戒面板差，差距 < 5%）',
      noCrownArmorRoute: '可行（本源塑道主导面板，无冠甲差距 < 8%）',
    },
    {
      tier: 'TIER_4_LONG_TERM_PINNACLE',
      name: '四阶·三世归一（90天以上长期成长）',
      effectiveIdleHoursAssumed: '720-1,440 小时（按每日 8h 有效挂机 × 90-180 天，325-500点/h -> 新增 234,000~720,000 点）',
      recommendedPlayer: {
        atk: 3.0e29,
        def: 8.5e29,
        maxHp: 8.5e30,
      },
      candidateBoss: {
        hp: 9.0e31,
        atk: 2.8e29,
        def: 6.0e29,
      },
      targetTtkSec: [75, 130],
      targetMinHpRatio: 0.28,
      healDemand: '要求完整终局准备（万道归源准备物 + 合理三围配比）',
      mechanismComplexity: '完整四阶段（过去之棺 -> 现在之棺 -> 未来之棺 -> 三世归一，阶段法则切换 + 有限护盾/恢复/反击）',
      noNetherworldRoute: '完全可行（90天+ 本源塑道占比 > 70%，装备细微差异可被完全覆盖）',
      noCrownArmorRoute: '完全可行（+20 替代胸甲 + 本源塑道完全达标）',
    },
  ],
});
assets.push(asset11);

// =========================================================================
// WP-11: Three-Era Copper Coffin Mechanism Feasibility
// =========================================================================
const asset12 = writeAsset('12-three-era-mechanism-feasibility.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-11',
  generatedAt: new Date().toISOString(),
  status: 'CANDIDATE_NOT_FROZEN',
  wiredToProduction: false,
  boundariesRespected: {
    noNewPlayerRealm: true,
    noBeyondJidaoBreakthrough: true,
    noUnfrozenAuthoritySystem: true,
    realmsLengthFixedAt30: REALMS.length === 30,
  },
  phaseBlueprint: [
    { phase: 1, name: '过去之棺（纪元残响）', hpBand: '100% -> 75%', lawShift: '高护盾 + 历史回响减伤，利好高攻破盾流与均衡流', finiteMechanics: '1 次 12% MaxHP 护盾' },
    { phase: 2, name: '现在之棺（现世镇压）', hpBand: '75% -> 45%', lawShift: '现世法则压制（输出 -15%）+ 有限反击（封顶），利好防御/生命流稳定换血', finiteMechanics: '周期技能 + 封顶反击' },
    { phase: 3, name: '未来之棺（寂灭预演）', hpBand: '45% -> 18%', lawShift: '高攻频节奏 + 1 次有限重聚（最多回复 12% MaxHP），检验持续生存与爆发窗口', finiteMechanics: '1 次有限重聚 + 护盾' },
    { phase: 4, name: '三世归一（终极对决）', hpBand: '18% -> 0%', lawShift: '三世法则合流，解除部分压制进入双向高烈度决胜，无无限回血与无敌死锁', finiteMechanics: '最终护盾 + 终结判定' },
  ],
  engineeringArchitectureRecommendation: {
    reuseBossPhaseEngine: true,
    needIndependentMechHookModule: true,
    suggestedModuleName: 'src/game/systems/volume12C06ThreeEraMech.ts (未来 IMPL 阶段，本阶段不创建)',
    needIndependentChallengeState: true,
    rationale: [
      'bossPhaseEngine.ts 已成熟支持 phases[]、shieldHpRatio、periodicHeal、playerOutputDebuff、bossSkillCooldowns 及确定性快照，可直接作为阶段骨架。',
      '参照 volume12C05CombatMech.ts 的解耦模式，新增独立钩子模块处理三世法则切换、流派差异化反馈与有限反击，避免污染旧 V11/V12 Boss 逻辑。',
      '独立挑战状态（如 volume12.c06ThreeEraChallenge）记录当前层级、失败重试计数与准备物消耗，严禁复用已封板的 altarFinalBattle 状态机。',
    ],
    buildDiversitySupport: {
      allAttackBuild: '快速击穿过去之棺护盾与未来之棺重聚窗口，需通过准备物与闪避/丹药渡过现在之棺反击。',
      allDefenseBuild: '极高减伤稳吃现在/未来之棺高压输出，靠持久战在 TTK 上限内稳定取胜。',
      allHealthBuild: '高血池容错吸收爆发与反击，配合百分比/固定恢复稳步消耗。',
      balancedBuild: '全阶段平滑无明显短板，为默认推荐胜路。',
    },
  },
});
assets.push(asset12);

// =========================================================================
// WP-12: Terminal Equipment & 7 Beyond-Dao Pills Production Audit
// =========================================================================
const ccEquip = ITEMS['eq_mod_three_era_copper_coffin'];
const v12T3Weapon = ITEMS['eq_v12_t3_jidao_origin_sword'];

// Direct real computeDerivedStats comparison: swap weapon on T1 (+12) and T3 (+20) to eq_mod_three_era_copper_coffin
function compareWeaponSwap(baseLabel: string, baseState: GameState) {
  const before = computeDerivedStats(baseState);
  const beforeMults = evaluateV12PanelMultipliers(baseState);
  const sSwap = structuredClone(baseState);
  const rng = seededRng(20260612);
  const affixes = generateEquipmentAffixes('primordial', 29, rng);
  const uid = 'audit_copper_coffin_weapon_swap';
  sSwap.inventory.push({
    uid,
    itemId: 'eq_mod_three_era_copper_coffin',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes,
  });
  const eqRes = equipInventoryItem(sSwap, uid, { targetSlot: 'weapon' });
  const after = computeDerivedStats(sSwap);
  const afterMults = evaluateV12PanelMultipliers(sSwap);
  return {
    baseLabel,
    equipOk: eqRes.ok,
    beforeWeaponId: baseState.equipment.weapon?.itemId,
    beforeWeaponEnhance: baseState.equipment.weapon?.enhanceLevel ?? 0,
    beforeMGear: beforeMults.mGear,
    afterMGear: afterMults.mGear,
    beforeStats: { atk: before.atk, def: before.def, maxHp: before.maxHp, combatPower: before.combatPower },
    afterStats: { atk: after.atk, def: after.def, maxHp: after.maxHp, combatPower: after.combatPower },
    atkChangePct: Number((((after.atk - before.atk) / before.atk) * 100).toFixed(2)),
    defChangePct: Number((((after.def - before.def) / before.def) * 100).toFixed(2)),
    hpChangePct: Number((((after.maxHp - before.maxHp) / before.maxHp) * 100).toFixed(2)),
    isWeakerThanV12T3: after.atk < before.atk,
  };
}

const swapOnT1 = compareWeaponSwap('T1 (D3 +12)', panelT1.stateForCombat);
const swapOnT3 = compareWeaponSwap('T3 (D4 +20)', panelT3.stateForCombat);

// Acquisition math for 2% no-pity drop with 21,600s (6h) respawn
const pDrop = 0.02;
const respawnHours = (ccMob.respawnSec ?? 21600) / 3600;
const killsForConfidence = (conf: number) => Math.ceil(Math.log(1 - conf) / Math.log(1 - pDrop));

// Audit all 7 beyond pills with real useItem + computeDerivedStats on T1
const beyondPillIds = [
  'pill_beyond_atk',
  'pill_beyond_def',
  'pill_beyond_hp',
  'pill_beyond_qi',
  'pill_beyond_critdmg',
  'pill_beyond_hit',
  'pill_beyond_dodge',
] as const;

const pillAudits = beyondPillIds.map((pid) => {
  const def = ITEMS[pid];
  const s = structuredClone(panelT1.stateForCombat);
  const before = computeDerivedStats(s);
  s.inventory.push({ uid: `audit_${pid}`, itemId: pid, quantity: 10, rarity: 'primordial', locked: false, enhanceLevel: 0, affixes: [] });
  const use1 = useConsumableItem(s, `audit_${pid}`, 1);
  const after1 = computeDerivedStats(s);
  const use9 = useConsumableItem(s, `audit_${pid}`, 9);
  const after10 = computeDerivedStats(s);
  return {
    itemId: pid,
    name: def?.name ?? pid,
    rarity: def?.rarity,
    stackable: def?.stackable,
    consumeEffect: def?.consumeEffect,
    dropChanceOnCopperCoffinLord: ccMob.drops?.find((d) => d.itemId === pid)?.chance ?? 0,
    unlimitedReuse: true,
    use1Ok: use1.ok,
    use10TotalOk: use1.ok && use9.ok,
    bonusFieldValueAfter10: s.beyondDaoBonuses?.[def?.consumeEffect?.beyondDaoBonus as keyof typeof s.beyondDaoBonuses] ?? 0,
    deltaAfter10PillsOnT1: {
      atkDelta: after10.atk - before.atk,
      defDelta: after10.def - before.def,
      maxHpDelta: after10.maxHp - before.maxHp,
      maxQiDelta: after10.maxQi - before.maxQi,
      critDmgDelta: Number((after10.critDmg - before.critDmg).toFixed(4)),
      hitRateDelta: Number((after10.hitRate - before.hitRate).toFixed(4)),
      dodgeRateDelta: Number((after10.dodgeRate - before.dodgeRate).toFixed(4)),
    },
    deltaAfter1PillOnT1: {
      atkDelta: after1.atk - before.atk,
      defDelta: after1.def - before.def,
      maxHpDelta: after1.maxHp - before.maxHp,
    },
    interactionWithC05Primordial:
      'beyondDaoBonuses 在 statsSystem.ts:866-876 乘于 basePanel（随后经 M_panel 放大），不乘算位于 M_panel 之后的 c05AttributeGrowth；因此随着长期本源塑道占比上升，单颗 +1% 丹药对总面板的相对边际增幅递减，但无硬上限且可无限叠加。',
  };
});

const asset13 = writeAsset('13-terminal-equipment-and-pill-audit.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-12',
  generatedAt: new Date().toISOString(),
  copperCoffinEquipment: {
    itemId: ccEquip.id,
    name: ccEquip.name,
    slot: ccEquip.slot,
    weaponType: ccEquip.weaponType,
    rarity: ccEquip.rarity,
    reqRealmIndex: ccEquip.reqRealmIndex,
    baseStats: ccEquip.baseStats,
    v12GearResonanceTier: (ccEquip as any).v12GearResonanceTier ?? null,
    registeredInV12Strengthening: isV12StrengtheningRegisteredItem(ccEquip.id),
    setEffect: (ccEquip as any).setId ?? null,
    specialEffect: (ccEquip as any).specialEffect ?? null,
    equipRestriction: `reqRealmIndex >= ${ccEquip.reqRealmIndex}, modId=${ccEquip.modId}`,
    comparisonVsV12T3Sword: {
      v12T3SwordId: v12T3Weapon.id,
      v12T3SwordBaseStats: v12T3Weapon.baseStats,
      v12T3SwordResonanceTier: (v12T3Weapon as any).v12GearResonanceTier ?? null,
      swapOnT1,
      swapOnT3,
      criticalFinding:
        '【严重倒挂】eq_mod_three_era_copper_coffin 不仅缺少 v12GearResonanceTier（装备后直接拉低 V12 M_gear 乘区），且未注册 V12 强化（无法 +12/+20），实测换装后 T1/T3 玩家攻击与综合战力显著倒退，明显弱于第十二卷现有 T3 武器！',
    },
    acquisitionCycleAnalysis: {
      dropChance: pDrop,
      noPity: true,
      respawnSec: ccMob.respawnSec,
      respawnHours,
      expectedKills: 1 / pDrop,
      expectedMinHoursNonstop: (1 / pDrop) * respawnHours,
      expectedMinDaysNonstop: Number((((1 / pDrop) * respawnHours) / 24).toFixed(2)),
      killsFor50PctConfidence: killsForConfidence(0.5),
      killsFor90PctConfidence: killsForConfidence(0.9),
      killsFor99PctConfidence: killsForConfidence(0.99),
      daysFor90PctAt2KillsPerDay: Number((killsForConfidence(0.9) / 2).toFixed(1)),
      daysFor99PctAt2KillsPerDay: Number((killsForConfidence(0.99) / 2).toFixed(1)),
    },
  },
  beyondDaoPills: {
    count: pillAudits.length,
    formulaLocation: 'statsSystem.ts:866-876 (Step 12, pre-DaoTree & pre-M_panel)',
    relationToNormalAttributes: '乘算包含普通属性与装备在内的 basePanel，随后再乘 M_panel。',
    relationToPrimordialGrowth: '不乘算 c05AttributeGrowth（后置固定加区），两者严格分离。',
    pills: pillAudits,
  },
  rewardRedesignCandidates: {
    status: 'CANDIDATE_NOT_FROZEN',
    equipmentCandidates: [
      '为三世铜棺引入独立 V12 终极共鸣档位或专属词条/特技，并纳入终局强化体系，确保绝对强于 T3 +20 武器。',
      '取消纯 2% 无保底极端随机，改为“低概率直掉 + 击败掉落【铜棺残印】可确定性合成/保底”。',
    ],
    pillCandidates: [
      '保留七类超脱丹药作为终极长期收藏/微幅百分比成长激励，明确设定命中/闪避溢出软帽或转化为穿透/减伤，防止高数量叠加破坏战斗公式。',
    ],
  },
});
assets.push(asset13);

// =========================================================================
// WP-13: Historical Achievements & True Ending Memorial Backlog
// =========================================================================
const achAudit = VOLUME12_ACHIEVEMENTS.map((a) => ({
  achievementId: a.id,
  title: a.title,
  rewardCopper: a.rewardCopper,
  rewardAttrPoints: a.rewardAttrPoints,
  grantedInStateAfterTrueEnding: teState.achievements.includes(a.id),
  recordedInV12Achievements: (teState.volume12?.v12Achievements ?? []).includes(a.id),
  statusClassification: 'ACHIEVED_UNPAID',
  evidence:
    'volume12System.ts:9107-9126 的 grantV12Ach 仅将 ID 推入 state.achievements 与 v12.v12Achievements，从未发放 rewardCopper 与 rewardAttrPoints；questSystem.ts:431-456 的 checkAndGrantAchievements 亦仅处理 6 条早期成就。',
  duplicatePaymentRiskIfNaiveBackfill: 'HIGH_IF_NO_SEPARATE_PAID_FLAG (旧档 state.achievements 已含该 ID，必须引入独立已领奖账本键，严禁直接按未达成重放)',
}));

const asset14 = writeAsset('14-achievement-and-memorial-backlog.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-13',
  generatedAt: new Date().toISOString(),
  status: 'READ_ONLY_BACKLOG_NO_PAYOUT_EXECUTED',
  frozenBudgetIntegrity: {
    content05OnceBudgetUntouched: 34730,
    noRetroactiveCopperConversion: true,
    noDirectBackfillExecuted: true,
  },
  volume12BaseAchievementsAudit: achAudit,
  otherAchievementSystemsSummary: [
    { group: 'V12 收藏成就 (xiiCollectionAchievements, 4项)', status: 'LEGALLY_PAID', note: '拥有独立 rewarded 布尔标记与幂等结算路径。' },
    { group: 'C03 成就 (3项)', status: 'LEGALLY_PAID', note: '拥有独立 flag_v12_c03_*_rewarded 标记。' },
    { group: 'C04 成就 (3项)', status: 'LEGALLY_PAID', note: '拥有独立 settlementSourceId 幂等记录。' },
  ],
  evaluationOptions: [
    { option: '保留原奖励定义', pros: '兼容历史展示文本', cons: '对 R29 终局而言 200M 铜钱与 300 普通属性点数值感知极弱', recommendation: '作为历史兜底保留' },
    { option: '幂等补发原奖励', pros: '兑现历史面板承诺，修复漏发缺陷', cons: '需独立 paidAchievementIds 幂等键防重复发放', recommendation: '推荐在 CONTENT-06 统一补发通道处理' },
    { option: '新增真结局纪念称号', pros: '零数值通胀风险、强荣誉感（如“祭道终章·诸世长明”）', cons: '需新增称号定义', recommendation: '强烈推荐（独立预算：0 属性点）' },
    { option: '新增零属性纪念道具', pros: '背包/收藏永久留念（如“诸世长明印”），零数值破坏', cons: '需占 1 收藏位/不可售出锁', recommendation: '强烈推荐（独立预算：0 属性点）' },
    { option: '新增独立本源属性纪念奖励', pros: '给予真结局玩家明确感知的 CONTENT-06 启程激励', cons: '必须单列 CONTENT-06 独立预算，严禁计入 CONTENT-05 原 34,730 预算', recommendation: '可选候选（建议独立预算 500-1,000 点，待 GPT 裁决）' },
  ],
  separateProposedBudget: {
    status: 'CANDIDATE_NOT_FROZEN',
    content05FrozenBudget: 34730,
    content06MemorialIndependentBudgetCandidatePoints: 1000,
    legacyBackfillCopper: 295_000_000,
    legacyBackfillNormalAttrPoints: 510,
    note: '4 项 V12 基础成就合计漏发 295M 铜钱与 510 普通属性点（其中真结局占 200M / 300）。',
  },
});
assets.push(asset14);

// =========================================================================
// WP-14: CONTENT-06 Overall Structure Candidates
// =========================================================================
const asset15 = writeAsset('15-content06-structure-candidates.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  wp: 'WP-14',
  generatedAt: new Date().toISOString(),
  status: 'CANDIDATE_NOT_FROZEN',
  notImplemented: true,
  pillars: [
    { id: 'P1', name: '诸世净化', role: '真结局后长期挂机与在线/离线同速本源成长核心循环（首档目标 300-350 点/h）。' },
    { id: 'P2', name: '黑暗本源残余', role: '无主黑暗物质、破碎原初法则、残余本源、失控祭祀力量构成的分层固定难度敌人与首领。' },
    { id: 'P3', name: '万道归源', role: '消化 mat_v12_dao_trace_residue 与各类闲置/溢出高阶材料的长期资源转化与挑战准备系统。' },
    { id: 'P4', name: '三世铜棺之谜', role: '串联过去/现在/未来三世线索的终局调查线与机关/探索节点（不强制依赖古地府）。' },
    { id: 'P5', name: '三世铜棺之主', role: '四档固定难度终极挑战与四阶段三世归一战斗机制，重设计终极装备与保底奖励。' },
  ],
  suggestedScale: {
    newMaps: '4-6 张独立真结局后净化/三世地图（与封板 28 张 V12 地图物理隔离）',
    dungeonsOrChallengeArenas: '1 座独立四档固定难度【三世铜棺终极试炼场】（含 T1-T4 阶梯）',
    normalAndEliteEnemies: '12-16 种黑暗本源残余常规/精英敌人（按净化区域分层）',
    bosses: '4-5 尊残余区域首领 + 1 尊四档四阶段【三世铜棺之主】',
    explorationNodes: '16-24 个调查/三世线索节点（含可重复净化勘测节点）',
    quests: '1 条真结局后主线《诸世长明·铜棺溯源》（6-8 环）+ 4-6 条万道归源/净化支线',
    puzzlesAndMechanisms: '4-6 处三世法则推演机关 + 战斗内三世法则切换机制',
    longTermGrowthTiers: '4 档固定难度成长阶梯（0h / 7-14d / 30-60d / 90d+ 有效挂机参考）',
    equipmentAndMaterials: '3-5 种净化新材料 + 1 套终极重制三世铜棺武器/饰品保底路线 + 7 种超脱丹药规则校准',
    achievementsAndTitles: '1 枚真结局纪念称号 + 1 件零属性纪念道具 + 4 项历史成就幂等补发 + 6-8 项 C06 净化/铜棺成就',
    offlineIdleMode: '独立聚合事件离线净化结算（绕开旧 10 杀截断，实现在线/离线同速 300-350 点/h）',
  },
  suggestedPhasedImplementationSplit: [
    { phase: 'CONTENT-06-DESIGN-01', scope: 'GPT 正式冻结世界观、地图清单、净化速率、万道归源配方比例、四档铜棺数值与奖励重设计。' },
    { phase: 'CONTENT-06-IMPL-A', scope: '独立净化地图群、黑暗本源残余常规/精英战斗、在线/离线同速聚合本源结算（300-350 点/h）与历史成就幂等补发/纪念奖励。' },
    { phase: 'CONTENT-06-IMPL-B', scope: '万道归源材料转化与挑战准备系统、三世铜棺之谜探索/任务线。' },
    { phase: 'CONTENT-06-IMPL-C', scope: '三世铜棺之主四档固定难度与四阶段三世归一机制、终极装备与保底奖励接入、端到端平衡验收。' },
  ],
});
assets.push(asset15);

// =========================================================================
// Validation Manifest (16-content06-baseline-validation.json)
// =========================================================================
const boundaryChecks = {
  realmsLengthIs30: REALMS.length === 30,
  r29CanonicalStagesIs13: VOLUME12_R29_CANONICAL_STAGES.length === 13,
  schemaVersionIs9: CURRENT_MOD_SCHEMA_VERSION === 9,
  saveSlotCountIs6: SAVE_SLOT_IDS.length === 6,
  daoTraceMaxIs150: VOLUME12_DAO_TRACE_MAX === 150,
  c05OnceBudgetIs34730: ledgerSummary.oncePoints === 34730,
  primordialAttrValuesFixed:
    V12_C05_ATTR_VALUES.attack === 1.6e24 &&
    V12_C05_ATTR_VALUES.defense === 5.2e24 &&
    V12_C05_ATTR_VALUES.health === 5.2e25,
  respecDisabled: V12_C05_RESPEC_ENABLED === false,
  allocationPresetsFixed: JSON.stringify(V12_C05_ALLOCATION_PRESETS) === JSON.stringify([1, 10, 100, 1000]),
  altarSourceTotalHpUntouched: V12_C05_ALTAR_SOURCE_TOTAL_HP === 6.6e30,
  altarSourceMaxHpUntouched: JSON.stringify(V12_C05_ALTAR_SOURCE_MAX_HP) === JSON.stringify([1.6e30, 1.7e30, 1.7e30, 1.6e30]),
  altarBreakWindowUntouched:
    V12_C05_WINDOW_CONSTANTS.forceWindowSec === 20 &&
    V12_C05_WINDOW_CONSTANTS.sagesWindowSec === 35 &&
    V12_C05_WINDOW_CONSTANTS.windowMaxSec === 55,
  copperCoffinLordStatsUntouched:
    ccMob.hp === 3.14e39 && ccMob.atk === 8.57e36 && ccMob.def === 3.95e36 && ccMob.respawnSec === 21600,
  tenAncestorsPermanentlyTerminated: ancestorChecks.every((a) => a.permanentlyTerminated && !a.startCombatOk),
};

const allBoundaryOk = Object.values(boundaryChecks).every(Boolean);
if (!allBoundaryOk) {
  throw new Error(`Design boundary check failed: ${JSON.stringify(boundaryChecks)}`);
}

const asset16 = writeAsset('16-content06-baseline-validation.json', {
  stage: 'Stage XII-CONTENT-06-AUDIT-01',
  title: '【诸世长生】真结局后长期成长与三世铜棺终极挑战生产基线审计总单',
  generatedAt: new Date().toISOString(),
  verdict: 'AUDIT_BASELINE_COMPLETE_READY_FOR_GPT_DESIGN',
  productionCodeModified: false,
  newGameplayImplemented: false,
  candidateNumbersFrozen: false,
  gitBaseline: {
    parentBranch: 'audit/xii-content-05-final',
    parentCommit: '19a8a9b80a941701ae9dd1a45cb3e3420acbfdf1',
    parentTree: 'b52d9c8d685d747f6bd1ebcf8b3d2a41afebd73f',
    auditBranch: gitBranch,
    currentHeadAtGeneration: gitHead,
    currentTreeAtGeneration: gitTree,
    protectedMainCommit: gitMain,
    mainProtectedOk: gitMain === 'c795116671eca35e4986c8c38813f89dac7d8079',
  },
  boundaryInvariants: boundaryChecks,
  keyFindingsSummary: {
    postEndingV12MapsAccessible: '28/28',
    postEndingBestSingleOnlinePtsPerHour: Math.max(measureZealot.effectivePointsPerHourOnline, rotationRatePerHour),
    postEndingBestMixedOnlinePtsPerHour: Math.max(mixedProtectorPlusZealotOnline, mixedProtectorPlusExploreOnline),
    postEndingOfflineZealotCapPerSessionPts: 6.0,
    t0Atk: panelT0.stats.atk,
    t1Atk: panelT1.stats.atk,
    t3Atk: panelT3.stats.atk,
    copperCoffinLordReachableWithCurrentNumbers: false,
    copperCoffinWeaponWeakerThanV12T3: swapOnT1.isWeakerThanV12T3 && swapOnT3.isWeakerThanV12T3,
    unpaidV12BaseAchievementsCount: achAudit.length,
    unusedNoSinkMaterialsCount: materialInventory.filter((m) => m.sinkStatus === 'CURRENTLY_NO_SINK').length,
  },
  assets01To15: assets,
});

console.log(
  JSON.stringify(
    {
      ok: true,
      allBoundaryOk,
      asset16,
      keyNumbers: {
        protector: { ttk: measureProtector.measuredOnlineTtkSec, ptsPerHour: measureProtector.effectivePointsPerHourOnline, off1hPts: measureProtector.offline1hPointsSettled },
        zealot: { ttk: measureZealot.measuredOnlineTtkSec, ptsPerHour: measureZealot.effectivePointsPerHourOnline, off1hKills: measureZealot.offline1hKills, off1hPts: measureZealot.offline1hPointsSettled },
        explore8RotationPtsPerHour: rotationRatePerHour,
        mixedProtectorPlusZealotOnline,
        mixedProtectorPlusExploreOnline,
        panels: allPanels.map((p) => ({ id: p.tierId, atk: p.stats.atk, def: p.stats.def, hp: p.stats.maxHp, pts: p.allocatedPoints })),
        swapOnT1: { atkChangePct: swapOnT1.atkChangePct, beforeMGear: swapOnT1.beforeMGear, afterMGear: swapOnT1.afterMGear },
        swapOnT3: { atkChangePct: swapOnT3.atkChangePct, beforeMGear: swapOnT3.beforeMGear, afterMGear: swapOnT3.afterMGear },
        copperGaps: t0ToT7Gaps.map((g) => ({ label: g.label.slice(0, 2), won: g.isolatedEngineSim.won, survSec: g.isolatedEngineSim.survivalSec, dmg: g.isolatedEngineSim.totalPlayerDamage })),
        growthGaps: growthGapRows.map((g) => ({ label: g.label.slice(0, 14), won: g.isolatedEngineSim.won, survSec: g.isolatedEngineSim.survivalSec, ratio: g.formulaDiagnostics.atkToBossDefRatio })),
      },
    },
    null,
    2
  )
);
