// Stage XII-CONTENT-06-DESIGN-04: Isolated Copper Coffin 4-Tier Engine, Terminal Gear & Panel Harness
// Strictly read-only on production source files: all temporary in-memory ITEMS/MAPS/MONSTERS
// injections are unconditionally restored in `finally`.
import { ITEMS } from '../src/game/data/items';
import { MAPS, MONSTERS } from '../src/game/data/maps';
import { startCombatActivity, tickCombat } from '../src/game/systems/combatSystem';
import { equipInventoryItem, generateEquipmentAffixes } from '../src/game/systems/inventorySystem';
import { computeDerivedStats } from '../src/game/systems/statsSystem';
import {
  V12_C05_ATTR_UNITS_PER_POINT,
  V12_C05_ATTR_VALUES,
} from '../src/game/systems/volume12Content05State';
import { PANEL_NOW } from '../src/game/testHelpers/volume12TerminalPanelFixture';
import type {
  GameState,
  ItemDefinition,
  MonsterDefinition,
} from '../src/game/types';
import {
  allocatePointsByRatio,
  buildBaseTrueEndingState,
  FIXED_SEEDS,
  makeSeededRng,
  type EvidenceGrade,
} from './content06_design02_engine';

export { FIXED_SEEDS, makeSeededRng };

export interface TerminalEquipmentCandidateDef {
  id: string;
  name: string;
  slot: 'weapon' | 'helmet' | 'top' | 'shoes' | 'ring1' | 'necklace';
  peerProductionId: string;
  secondaryPeerId?: string;
  exchangeMarks: number;
  baseStats: Record<string, number>;
  v12GearResonanceTier: 3;
  isLegacyUpgradedId: boolean;
}

export const TERMINAL_EQUIPMENT_CANDIDATES: readonly TerminalEquipmentCandidateDef[] = [
  {
    id: 'eq_mod_three_era_copper_coffin',
    name: '三世铜棺【终极器】',
    slot: 'weapon',
    peerProductionId: 'eq_v12_t3_jidao_origin_sword',
    secondaryPeerId: 'eq_mod_three_era_copper_coffin',
    exchangeMarks: 60,
    baseStats: {
      atk: 5.1e23,
      def: 1.1e23,
      maxHp: 1.1e24,
      maxQi: 2.8e24,
      critRate: 0.44,
      armorPen: 0.5,
      comboRate: 0.26,
      dmgReduction: 0.28,
    },
    v12GearResonanceTier: 3,
    isLegacyUpgradedId: true,
  },
  {
    id: 'eq_v12_c06_past_dao_crown',
    name: '过去道冠·古史冠',
    slot: 'helmet',
    peerProductionId: 'eq_v12_t2_abyss_gaze_crown',
    exchangeMarks: 40,
    baseStats: {
      atk: 1.55e22,
      def: 1.5e23,
      maxHp: 1.5e24,
      dmgReduction: 0.26,
      comprehension: 4800,
    },
    v12GearResonanceTier: 3,
    isLegacyUpgradedId: false,
  },
  {
    id: 'eq_v12_c06_present_dao_robe',
    name: '现在道袍·纪元袍',
    slot: 'top',
    peerProductionId: 'eq_v12_t3_ancestor_crown_armor',
    secondaryPeerId: 'eq_v12_t1_grey_mist_armor',
    exchangeMarks: 50,
    baseStats: {
      atk: 1.12e23,
      def: 1.08e24,
      maxHp: 1.08e25,
      dmgReduction: 0.38,
    },
    v12GearResonanceTier: 3,
    isLegacyUpgradedId: false,
  },
  {
    id: 'eq_v12_c06_future_dao_boots',
    name: '未来道靴·超脱履',
    slot: 'shoes',
    peerProductionId: 'eq_v12_t3_void_step_greaves',
    exchangeMarks: 35,
    baseStats: {
      atk: 1.04e23,
      def: 7.4e23,
      maxHp: 6.6e24,
      attackSpeed: 0.38,
      moveSpeed: 128,
    },
    v12GearResonanceTier: 3,
    isLegacyUpgradedId: false,
  },
  {
    id: 'eq_v12_c06_wan_dao_origin_ring',
    name: '万道归源戒',
    slot: 'ring1',
    peerProductionId: 'eq_v12_t2_nether_account_ring',
    secondaryPeerId: 'eq_asc_t8_ring1',
    exchangeMarks: 45,
    baseStats: {
      atk: 1.85e22,
      def: 1.02e23,
      maxHp: 1.02e24,
      critRate: 0.26,
      armorPen: 0.3,
      dodgeRate: 0.08,
    },
    v12GearResonanceTier: 3,
    isLegacyUpgradedId: false,
  },
  {
    id: 'eq_v12_c06_three_era_origin_pendant',
    name: '三世本源佩',
    slot: 'necklace',
    peerProductionId: 'eq_v12_t3_celestial_origin_pendant',
    exchangeMarks: 45,
    baseStats: {
      atk: 1.08e23,
      def: 5.7e23,
      maxHp: 7.4e24,
      maxQi: 5.4e24,
      critRate: 0.32,
      comboRate: 0.22,
    },
    v12GearResonanceTier: 3,
    isLegacyUpgradedId: false,
  },
] as const;

export const TERMINAL_RESONANCE_TIERS = [
  { pieces: 2, additivePct: 0.05, cumulativePct: 0.05 },
  { pieces: 4, additivePct: 0.08, cumulativePct: 0.13 },
  { pieces: 6, additivePct: 0.12, cumulativePct: 0.25 },
] as const;

export function countEquippedTerminalPieces(state: GameState): number {
  const idSet = new Set(TERMINAL_EQUIPMENT_CANDIDATES.map((x) => x.id));
  const seen = new Set<string>();
  for (const eq of Object.values(state.equipment)) {
    if (eq && idSet.has(eq.itemId)) seen.add(eq.itemId);
  }
  return seen.size;
}

export function getTerminalResonanceBonusPct(pieceCount: number): number {
  let pct = 0;
  for (const t of TERMINAL_RESONANCE_TIERS) {
    if (pieceCount >= t.pieces) pct += t.additivePct;
  }
  return Number(pct.toFixed(4));
}

export function withInjectedTerminalItems<T>(fn: () => T): T {
  const saved: Array<{ id: string; had: boolean; prev: ItemDefinition | undefined }> = [];
  for (const cand of TERMINAL_EQUIPMENT_CANDIDATES) {
    const had = Object.prototype.hasOwnProperty.call(ITEMS, cand.id);
    saved.push({ id: cand.id, had, prev: ITEMS[cand.id] });
    ITEMS[cand.id] = {
      id: cand.id,
      name: cand.name,
      category: 'equipment',
      rarity: 'primordial',
      slot: cand.slot,
      reqRealmIndex: 29,
      modId: 'perfect_zhetian',
      v12GearResonanceTier: cand.v12GearResonanceTier,
      stackable: false,
      sellPrice: 0,
      description: `C06 终极装备候选：${cand.name}`,
      baseStats: { ...cand.baseStats },
    } as unknown as ItemDefinition;
  }
  try {
    return fn();
  } finally {
    for (const s of saved) {
      if (s.had && s.prev) ITEMS[s.id] = s.prev;
      else delete ITEMS[s.id];
    }
  }
}

/**
 * Computes derived stats with real production `computeDerivedStats`, then applies ONLY the
 * candidate C06 6-piece additive resonance strictly to the pre-M_panel base+gear component
 * (never amplifying post-M_panel `c05PrimordialBonus`).
 */
export function computeDerivedStatsWithTerminalResonance(state: GameState) {
  return withInjectedTerminalItems(() => {
    const raw = computeDerivedStats(state);
    const pieces = countEquippedTerminalPieces(state);
    const resPct = getTerminalResonanceBonusPct(pieces);
    if (resPct <= 0) {
      return {
        stats: raw,
        terminalPieces: pieces,
        resonancePct: 0,
        primordialBonusPreserved: {
          atk: (state.volume12?.c05AttributeGrowth?.allocated?.attack ?? 0) * V12_C05_ATTR_VALUES.attack,
          def: (state.volume12?.c05AttributeGrowth?.allocated?.defense ?? 0) * V12_C05_ATTR_VALUES.defense,
          maxHp: (state.volume12?.c05AttributeGrowth?.allocated?.health ?? 0) * V12_C05_ATTR_VALUES.health,
        },
      };
    }
    const alloc = state.volume12?.c05AttributeGrowth?.allocated;
    const pAtk = (alloc?.attack ?? 0) * V12_C05_ATTR_VALUES.attack;
    const pDef = (alloc?.defense ?? 0) * V12_C05_ATTR_VALUES.defense;
    const pHp = (alloc?.health ?? 0) * V12_C05_ATTR_VALUES.health;

    const preAtk = Math.max(0, raw.atk - pAtk);
    const preDef = Math.max(0, raw.def - pDef);
    const preHp = Math.max(0, raw.maxHp - pHp);

    const adjusted = {
      ...raw,
      atk: Math.round(preAtk * (1 + resPct)) + pAtk,
      def: Math.round(preDef * (1 + resPct)) + pDef,
      maxHp: Math.round(preHp * (1 + resPct)) + pHp,
    };
    return {
      stats: adjusted,
      terminalPieces: pieces,
      resonancePct: resPct,
      primordialBonusPreserved: { atk: pAtk, def: pDef, maxHp: pHp },
    };
  });
}

export interface PanelBuildSpec {
  id: string;
  label: string;
  basePanelId: 'D3' | 'D4' | 'D5' | 'D6';
  enhanceLevel: number;
  claimC05Entitlements: boolean;
  extraC05OrC06Points: number;
  allocationRatio: { attack: number; defense: number; health: number };
  pillCount: number; // 0..510 proportional across the 7 pill caps
  terminalGearIds: readonly string[];
  terminalGearEnhance: number;
  targetTierContext: 'I' | 'II' | 'III' | 'IV' | 'CONTROL';
  provenanceNote: string;
  candidateResourcesUsed: boolean;
}

export function buildLegalDesign04Panel(spec: PanelBuildSpec): {
  state: GameState;
  stats: ReturnType<typeof computeDerivedStats>;
  rawProductionStats: ReturnType<typeof computeDerivedStats>;
  terminalPieces: number;
  resonancePct: number;
  allocatedPoints: { attack: number; defense: number; health: number; total: number };
  pillBreakdown: Record<string, number>;
} {
  return withInjectedTerminalItems(() => {
    const state = buildBaseTrueEndingState(spec.basePanelId, spec.enhanceLevel);

    if (spec.claimC05Entitlements) {
      allocatePointsByRatio(state, spec.allocationRatio, PANEL_NOW + 10_000, spec.extraC05OrC06Points);
    } else if (spec.extraC05OrC06Points > 0 && state.volume12?.c05AttributeGrowth) {
      const units = Math.round(spec.extraC05OrC06Points * V12_C05_ATTR_UNITS_PER_POINT);
      state.volume12.c05AttributeGrowth.totalEarnedUnits += units;
      state.volume12.c05AttributeGrowth.unallocatedUnits += units;
      allocatePointsByRatio(state, spec.allocationRatio, PANEL_NOW + 10_000, 0);
    }

    const ratio = Math.max(0, Math.min(1, spec.pillCount / 510));
    const pillBreakdown = {
      pill_beyond_atk: Math.round(100 * ratio),
      pill_beyond_def: Math.round(100 * ratio),
      pill_beyond_hp: Math.round(100 * ratio),
      pill_beyond_qi: Math.round(100 * ratio),
      pill_beyond_critdmg: Math.round(50 * ratio),
      pill_beyond_hit: Math.round(30 * ratio),
      pill_beyond_dodge: Math.round(30 * ratio),
    };
    if (spec.pillCount > 0) {
      state.beyondDaoBonuses = {
        atkPct: Number((pillBreakdown.pill_beyond_atk * 0.01).toFixed(4)),
        defPct: Number((pillBreakdown.pill_beyond_def * 0.01).toFixed(4)),
        maxHpPct: Number((pillBreakdown.pill_beyond_hp * 0.01).toFixed(4)),
        maxQiPct: Number((pillBreakdown.pill_beyond_qi * 0.01).toFixed(4)),
        critDmgPct: Number((pillBreakdown.pill_beyond_critdmg * 0.01).toFixed(4)),
        hitRatePct: Number((pillBreakdown.pill_beyond_hit * 0.01).toFixed(4)),
        dodgeRatePct: Number((pillBreakdown.pill_beyond_dodge * 0.01).toFixed(4)),
      };
    }

    // Equip requested legal terminal gear using real production affix generator & equip API
    const rng = makeSeededRng(0xD0400001 + spec.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0));
    for (const gid of spec.terminalGearIds) {
      const def = TERMINAL_EQUIPMENT_CANDIDATES.find((x) => x.id === gid);
      if (!def) throw new Error(`Unknown terminal gear id: ${gid}`);
      const uid = `d04_${spec.id}_${def.slot}_${def.id}`;
      const affixes = (generateEquipmentAffixes as (r: 'primordial', rl: number, rngFn?: () => number) => any)('primordial', 29, rng);
      state.inventory.push({
        uid,
        itemId: def.id,
        quantity: 1,
        rarity: 'primordial',
        locked: true,
        enhanceLevel: spec.terminalGearEnhance,
        affixes,
      });
      const eqRes = equipInventoryItem(state, uid, { targetSlot: def.slot });
      if (!eqRes.ok) throw new Error(`Failed equipping ${def.id} in ${def.slot}: ${eqRes.reason}`);
    }

    const rawProductionStats = computeDerivedStats(state);
    const { stats, terminalPieces, resonancePct } = computeDerivedStatsWithTerminalResonance(state);
    const alloc = state.volume12?.c05AttributeGrowth?.allocated ?? { attack: 0, defense: 0, health: 0 };
    return {
      state,
      stats,
      rawProductionStats,
      terminalPieces,
      resonancePct,
      allocatedPoints: {
        attack: alloc.attack,
        defense: alloc.defense,
        health: alloc.health,
        total: alloc.attack + alloc.defense + alloc.health,
      },
      pillBreakdown,
    };
  });
}

export interface CopperCoffinTierCandidate {
  tier: 1 | 2 | 3 | 4;
  code: 'I' | 'II' | 'III' | 'IV';
  name: string;
  stageCount: 1 | 2 | 3 | 4;
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  hitRate: number;
  dodgeRate: number;
  ignoreDefRate: number;
  ignoreDodgeRate: number;
  critDmgReduction: number;
  targetTtkRangeSec: [number, number];
  phaseThresholdsPct: number[];
  mechanisms: {
    outputSuppress?: { intervalSec: number; ratio: number; durationSec: number; name: string };
    quakeBurst?: { intervalSec: number; atkMult: number; name: string };
    shieldTriggers: Array<{ atHpPct: number; maxHpRatio: number; name: string }>;
    healTriggers: Array<{ atHpPct: number; maxHpRatio: number; name: string }>;
    recoverySuppress?: { intervalSec: number; ratio: number; durationSec: number; name: string };
    counterAttack?: { maxTriggers: number; intervalSec: number; playerMaxHpRatio: number; name: string };
    finalStageAtkBoostPct?: number;
  };
}

export interface ThreeEraPrepSnapshot {
  pastPrepared: boolean;
  presentPrepared: boolean;
  futurePrepared: boolean;
  convergencePrepared: boolean;
  outputSuppressReduction: number;
  recoverySuppressReduction: number;
  counterDamageReduction: number;
  shieldAndHealReduction: number;
}

export function buildPrepSnapshot(flags: {
  past?: boolean;
  present?: boolean;
  future?: boolean;
  convergence?: boolean;
}): ThreeEraPrepSnapshot {
  return {
    pastPrepared: Boolean(flags.past),
    presentPrepared: Boolean(flags.present),
    futurePrepared: Boolean(flags.future),
    convergencePrepared: Boolean(flags.convergence),
    outputSuppressReduction: flags.past ? 0.25 : 0,
    recoverySuppressReduction: flags.present ? 0.25 : 0,
    counterDamageReduction: flags.future ? 0.20 : 0,
    shieldAndHealReduction: flags.convergence ? 0.15 : 0,
  };
}

export interface CopperCoffinCombatResult {
  tier: 'I' | 'II' | 'III' | 'IV';
  seed: number;
  won: boolean;
  reason: string;
  elapsedSec: number;
  minHpRatio: number;
  totalPlayerDamage: number;
  totalBossDamage: number;
  bossHealTotal: number;
  bossShieldTotal: number;
  mechanismTriggers: Record<string, number>;
  phaseTransitionCount: number;
  counterTriggerCount: number;
  prepSnapshot: ThreeEraPrepSnapshot;
  evidenceGrade: EvidenceGrade;
}

/**
 * Runs a Copper Coffin battle using the real production combat engine (`startCombatActivity` + `tickCombat`)
 * with temporary in-memory override of `MONSTERS['special_boss_copper_coffin_lord']` and optional
 * isolated C06 independent mechanism layer (explicitly tagged `MECHANISM_SIMULATION_ONLY` when enabled,
 * or `CANDIDATE_ENGINE_INJECTED` when stat-only).
 */
export function runCopperCoffinMatch(
  baseState: GameState,
  tierCfg: CopperCoffinTierCandidate,
  seed: number,
  options: {
    applyMechanisms: boolean;
    prep: ThreeEraPrepSnapshot;
    maxSec?: number;
    startNow?: number;
    evidenceGradeOverride?: EvidenceGrade;
  }
): CopperCoffinCombatResult {
  const bossId = 'special_boss_copper_coffin_lord';
  const mapId = 'endgame_beyond_jidao_domain';
  const prevBoss = MONSTERS[bossId];
  const maxSec = options.maxSec ?? 420;
  const startNow = options.startNow ?? PANEL_NOW + 30_000;

  return withInjectedTerminalItems(() => {
    const candidateBoss: MonsterDefinition = {
      ...prevBoss,
      hp: tierCfg.hp,
      atk: tierCfg.atk,
      def: tierCfg.def,
      attackSpeed: tierCfg.attackSpeed,
      hitRate: tierCfg.hitRate,
      dodgeRate: tierCfg.dodgeRate,
      ignoreDefRate: tierCfg.ignoreDefRate,
      ignoreDodgeRate: tierCfg.ignoreDodgeRate,
      critDmgReduction: tierCfg.critDmgReduction,
      prereqBossIds: [],
      prereqBossId: undefined,
    };

    MONSTERS[bossId] = candidateBoss;
    try {
      const state = structuredClone(baseState);
      if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
      const { stats, resonancePct } = computeDerivedStatsWithTerminalResonance(state);
      // Reflect candidate resonance into state's temporary combat HP ceiling cleanly
      const baseProdStats = computeDerivedStats(state);
      const hpScale = baseProdStats.maxHp > 0 ? stats.maxHp / baseProdStats.maxHp : 1;
      const atkScale = baseProdStats.atk > 0 ? stats.atk / baseProdStats.atk : 1;

      state.currentHp = baseProdStats.maxHp;
      state.currentQi = baseProdStats.maxQi;
      state.currentMapId = mapId;
      if (state.bossRespawns) delete state.bossRespawns[bossId];

      const started = startCombatActivity(state, mapId, bossId, false, startNow);
      if (!started.ok) {
        return {
          tier: tierCfg.code,
          seed,
          won: false,
          reason: started.reason ?? 'START_FAILED',
          elapsedSec: 0,
          minHpRatio: 1,
          totalPlayerDamage: 0,
          totalBossDamage: 0,
          bossHealTotal: 0,
          bossShieldTotal: 0,
          mechanismTriggers: {},
          phaseTransitionCount: 0,
          counterTriggerCount: 0,
          prepSnapshot: options.prep,
          evidenceGrade: options.evidenceGradeOverride ?? (options.applyMechanisms ? 'MECHANISM_SIMULATION_ONLY' : 'CANDIDATE_ENGINE_INJECTED'),
        };
      }

      const rng = makeSeededRng(seed);
      const dt = 0.1;
      let elapsed = 0;
      let t = startNow;
      let minHp = baseProdStats.maxHp;
      let won = false;
      const initialKills = state.codex?.monsters?.[bossId] ?? 0;

      let prevBossHp = state.combat.monsterHp;
      let prevPlayerHp = state.currentHp;
      let totalPlayerDamage = 0;
      let totalBossDamage = 0;
      let bossHealTotal = 0;
      let bossShieldTotal = 0;
      let bossShieldRemaining = 0;
      let phaseTransitionCount = 0;
      let counterTriggerCount = 0;
      const triggers: Record<string, number> = {};
      const inc = (k: string) => { triggers[k] = (triggers[k] ?? 0) + 1; };

      const shieldFired = new Set<number>();
      const healFired = new Set<number>();
      const phaseCrossed = new Set<number>();
      let outputSuppressRem = 0;
      let nextOutputSuppressAt = tierCfg.mechanisms.outputSuppress?.intervalSec ?? Infinity;
      let nextQuakeAt = tierCfg.mechanisms.quakeBurst?.intervalSec ?? Infinity;
      let recSuppressRem = 0;
      let nextRecSuppressAt = tierCfg.mechanisms.recoverySuppress?.intervalSec ?? Infinity;
      let nextCounterAt = tierCfg.mechanisms.counterAttack?.intervalSec ?? Infinity;
      let finalStageBoostActive = false;

      const mech = tierCfg.mechanisms;
      const prep = options.prep;
      const effOutputSuppress = (mech.outputSuppress?.ratio ?? 0) * (1 - prep.outputSuppressReduction);
      const effRecSuppress = (mech.recoverySuppress?.ratio ?? 0) * (1 - prep.recoverySuppressReduction);
      const effCounterRatio = (mech.counterAttack?.playerMaxHpRatio ?? 0) * (1 - prep.counterDamageReduction);
      const effShieldHealMult = 1 - prep.shieldAndHealReduction;

      while (elapsed < maxSec && state.combat.activeMonsterId === bossId) {
        const res = tickCombat(state, dt, rng, t);
        t += Math.round(dt * 1000);
        elapsed = Number((elapsed + dt).toFixed(2));

        // 1. Account for candidate terminal equipment resonance uplift on player damage/HP cleanly
        let rawPlayerDmg = Math.max(0, prevBossHp - state.combat.monsterHp);
        if (resonancePct > 0 && rawPlayerDmg > 0 && atkScale > 1) {
          const extraDmg = Math.round(rawPlayerDmg * (atkScale - 1));
          state.combat.monsterHp = Math.max(0, state.combat.monsterHp - extraDmg);
          rawPlayerDmg += extraDmg;
        }

        // 2. Apply C06 independent mechanisms if enabled
        if (options.applyMechanisms) {
          // Output suppression: restore suppressed fraction of player damage
          if (outputSuppressRem > 0 && rawPlayerDmg > 0 && state.combat.monsterHp > 0) {
            const suppressed = Math.round(rawPlayerDmg * effOutputSuppress);
            state.combat.monsterHp = Math.min(tierCfg.hp, state.combat.monsterHp + suppressed);
            rawPlayerDmg = Math.max(0, rawPlayerDmg - suppressed);
          }

          // Boss shield absorption
          if (bossShieldRemaining > 0 && rawPlayerDmg > 0 && state.combat.monsterHp > 0) {
            const absorbed = Math.min(bossShieldRemaining, rawPlayerDmg);
            bossShieldRemaining -= absorbed;
            state.combat.monsterHp = Math.min(tierCfg.hp, state.combat.monsterHp + absorbed);
            rawPlayerDmg -= absorbed;
          }

          // Recovery suppression: dampen any player HP regen during window
          const playerHealed = Math.max(0, state.currentHp - prevPlayerHp);
          if (recSuppressRem > 0 && playerHealed > 0) {
            const damped = Math.round(playerHealed * effRecSuppress);
            state.currentHp = Math.max(1, state.currentHp - damped);
          }

          // Timers
          if (outputSuppressRem > 0) outputSuppressRem = Math.max(0, Number((outputSuppressRem - dt).toFixed(2)));
          if (recSuppressRem > 0) recSuppressRem = Math.max(0, Number((recSuppressRem - dt).toFixed(2)));

          if (mech.outputSuppress && elapsed >= nextOutputSuppressAt && state.combat.monsterHp > 0) {
            outputSuppressRem = mech.outputSuppress.durationSec;
            nextOutputSuppressAt = Number((nextOutputSuppressAt + mech.outputSuppress.intervalSec).toFixed(2));
            inc(mech.outputSuppress.name);
          }

          if (mech.recoverySuppress && elapsed >= nextRecSuppressAt && state.combat.monsterHp > 0) {
            recSuppressRem = mech.recoverySuppress.durationSec;
            nextRecSuppressAt = Number((nextRecSuppressAt + mech.recoverySuppress.intervalSec).toFixed(2));
            inc(mech.recoverySuppress.name);
          }

          if (mech.quakeBurst && elapsed >= nextQuakeAt && state.combat.monsterHp > 0) {
            nextQuakeAt = Number((nextQuakeAt + mech.quakeBurst.intervalSec).toFixed(2));
            // Extra burst damage scaled by (atkMult - 1) mitigated by player defense & dmgReduction
            const effDef = stats.def * (1 - tierCfg.ignoreDefRate);
            const rawQuake = tierCfg.atk * (mech.quakeBurst.atkMult - 1);
            const mit = rawQuake / (1 + effDef / Math.max(1, tierCfg.atk));
            const dmg = Math.max(1, Math.round(mit * (1 - stats.dmgReduction) / hpScale));
            state.currentHp = Math.max(0, state.currentHp - dmg);
            inc(mech.quakeBurst.name);
          }

          if (
            mech.counterAttack &&
            counterTriggerCount < mech.counterAttack.maxTriggers &&
            elapsed >= nextCounterAt &&
            state.combat.monsterHp > 0
          ) {
            counterTriggerCount += 1;
            nextCounterAt = Number((nextCounterAt + mech.counterAttack.intervalSec).toFixed(2));
            // Non-recursive direct HP damage capped at playerMaxHp * effCounterRatio
            const counterDmg = Math.max(1, Math.round(baseProdStats.maxHp * effCounterRatio));
            state.currentHp = Math.max(0, state.currentHp - counterDmg);
            inc(mech.counterAttack.name);
          }

          // Phase threshold checks (one-time only; healing NEVER re-triggers crossed phases)
          const hpPct = tierCfg.hp > 0 ? (state.combat.monsterHp / tierCfg.hp) * 100 : 0;
          if (state.combat.monsterHp > 0) {
            tierCfg.phaseThresholdsPct.forEach((th, idx) => {
              if (!phaseCrossed.has(idx) && hpPct <= th) {
                phaseCrossed.add(idx);
                phaseTransitionCount += 1;
                inc(`phase_transition_${idx + 2}`);
                if (
                  mech.finalStageAtkBoostPct &&
                  idx === tierCfg.phaseThresholdsPct.length - 1 &&
                  !finalStageBoostActive
                ) {
                  finalStageBoostActive = true;
                  MONSTERS[bossId] = {
                    ...MONSTERS[bossId],
                    atk: Math.round(tierCfg.atk * (1 + mech.finalStageAtkBoostPct)),
                  };
                  inc('final_stage_atk_boost');
                }
              }
            });

            mech.shieldTriggers.forEach((sh, idx) => {
              if (!shieldFired.has(idx) && hpPct <= sh.atHpPct) {
                shieldFired.add(idx);
                const shAmt = Math.round(tierCfg.hp * sh.maxHpRatio * effShieldHealMult);
                bossShieldRemaining += shAmt;
                bossShieldTotal += shAmt;
                inc(sh.name);
              }
            });

            mech.healTriggers.forEach((hl, idx) => {
              if (!healFired.has(idx) && hpPct <= hl.atHpPct) {
                healFired.add(idx);
                const hlAmt = Math.round(tierCfg.hp * hl.maxHpRatio * effShieldHealMult);
                state.combat.monsterHp = Math.min(tierCfg.hp, state.combat.monsterHp + hlAmt);
                bossHealTotal += hlAmt;
                inc(hl.name);
              }
            });
          }
        }

        totalPlayerDamage += rawPlayerDmg;
        if (state.currentHp < prevPlayerHp) totalBossDamage += prevPlayerHp - state.currentHp;
        prevBossHp = state.combat.monsterHp;
        prevPlayerHp = state.currentHp;
        if (state.currentHp < minHp) minHp = state.currentHp;

        if (res.killed || state.combat.monsterHp <= 0 || (state.codex?.monsters?.[bossId] ?? 0) > initialKills) {
          won = true;
          break;
        }
        if (state.activity.type !== 'combat' || state.currentHp <= 0) break;
      }

      return {
        tier: tierCfg.code,
        seed,
        won,
        reason: won ? 'VICTORY' : state.currentHp <= 0 || state.activity.type !== 'combat' ? 'PLAYER_DEFEATED' : 'TIMEOUT',
        elapsedSec: elapsed,
        minHpRatio: Number((Math.max(0, minHp) / Math.max(1, baseProdStats.maxHp)).toFixed(6)),
        totalPlayerDamage,
        totalBossDamage,
        bossHealTotal,
        bossShieldTotal,
        mechanismTriggers: triggers,
        phaseTransitionCount,
        counterTriggerCount,
        prepSnapshot: options.prep,
        evidenceGrade:
          options.evidenceGradeOverride ??
          (options.applyMechanisms ? 'MECHANISM_SIMULATION_ONLY' : 'CANDIDATE_ENGINE_INJECTED'),
      };
    } finally {
      MONSTERS[bossId] = prevBoss;
    }
  });
}
