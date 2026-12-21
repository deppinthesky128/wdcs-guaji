import { getV13RealmPanelMultiplier } from '../volume13/domain/panelService';
import { COMBAT_STYLES } from '../data/combatStylesData';
import { ITEMS, RARITY_META } from '../data/items';
import { ELEMENTS, getRealmByIndex } from '../data/realms';
import { PETS, SECTS, TECHNIQUES } from '../data/techniques';
import { BaseAttributes, CombatStyleId, DerivedStats, ElementType, GameState, PetDefinition, Volume12PanelBreakdown } from '../types';
import { getSpiritRootCultivationBonus, getSpiritRootElementBonus } from './elementSystem';
import { isModEnabled, isTechniqueActive } from './modSystem';
import { inspectPetLevelDomain, MAX_COMPUTABLE_PET_LEVEL, recordPetXpAnomaly } from './petXpSystem';
import { getTalentStatBonuses } from './talentsSystem';
import { getKunpengActiveBonuses, isBeihaiWaterMap } from './tenFiendsSystem';
import { evaluateActiveUpperSynergies } from './upperRealmSystem';
import { evaluateNineHeavensBonuses } from './nineHeavensSystem';
import { evaluateExoticRealmBonuses } from './exoticRealmSystem';
import { evaluateBorderWarBonuses } from './borderWarSystem';
import { evaluateImmortalDomainBonuses } from './immortalDomainSystem';
import { evaluateSeaOfRealmsBonuses } from './seaVoyageSystem';
import { evaluateUltimateAncientLandBonuses } from './ultimateAncientLandSystem';
import { evaluateAboveHeavensBonuses } from './aboveHeavensSystem';
import { computeTitleStatBonuses } from './titlesSystem';
import { DAO_KS, evaluateDaoTreeBonuses } from './daoTreeSystem';
import { evaluateV12PanelMultipliers } from './v12ScalingMath';
import {
  isV12C06TerminalEquipmentId,
  V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS,
} from '../data/volume12Content06FrozenData';
import { getV12C05PrimordialStatBonusesFromGrowth } from './volume12Content05State';

export interface V12C06TerminalSetResonanceSummary {
  equippedUniquePieces: number;
  equippedItemIds: string[];
  activeTierPieces: 0 | 2 | 4 | 6;
  cumulativePct: number;
}

/**
 * WP-E11: Compute 【三世归一·超脱道装】 2/4/6-piece resonance (+5% / +13% / +25% cumulative additive).
 * - Counts ONLY distinct equipped valid C06 terminal set piece IDs (duplicates/inventory excluded).
 * - Requires Mod `perfect_zhetian` enabled.
 * - Strictly applied pre-M_panel inside `computeDerivedStatsCore` (never amplifies C05/C06 primordial bonus).
 */
export function computeV12C06TerminalSetResonance(state: GameState): V12C06TerminalSetResonanceSummary {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.equipment) {
    return { equippedUniquePieces: 0, equippedItemIds: [], activeTierPieces: 0, cumulativePct: 0 };
  }
  const uniqueIds = new Set<string>();
  for (const eq of Object.values(state.equipment)) {
    if (!eq) continue;
    if (!isV12C06TerminalEquipmentId(eq.itemId)) continue;
    const def = ITEMS[eq.itemId];
    if (!def || def.category !== 'equipment') continue;
    uniqueIds.add(eq.itemId);
  }
  const count = uniqueIds.size;
  let activeTierPieces: 0 | 2 | 4 | 6 = 0;
  let cumulativePct = 0;
  for (const tier of V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS) {
    if (count >= tier.pieces) {
      activeTierPieces = tier.pieces as 2 | 4 | 6;
      cumulativePct = tier.cumulativePct;
    }
  }
  return {
    equippedUniquePieces: count,
    equippedItemIds: Array.from(uniqueIds),
    activeTierPieces,
    cumulativePct,
  };
}

export const MIN_SINGLE_BASE_ATTRIBUTE = 1;
export const MAX_SINGLE_BASE_ATTRIBUTE = 100_000_000;
export const MAX_UNSPENT_ATTR_POINTS = 100_000_000;

export const VALID_BASE_ATTRIBUTES: readonly (keyof BaseAttributes)[] = [
  'strength',
  'constitution',
  'agility',
  'boneRoot',
  'comprehension',
];

/**
 * Returns the quick-allocation increments to display for each base attribute:
 * - Always shows +1 (disabled when < 1)
 * - >= 5: +5
 * - > 1,000: +100
 * - > 10,000: +1,000
 * - > 100,000: +10,000
 */
export function getAttributeAllocateIncrements(unspentAttrPoints: number): number[] {
  const safePoints =
    typeof unspentAttrPoints === 'number' && Number.isFinite(unspentAttrPoints)
      ? Math.max(0, Math.floor(unspentAttrPoints))
      : 0;
  const increments: number[] = [1];
  if (safePoints >= 5) increments.push(5);
  if (safePoints > 1000) increments.push(100);
  if (safePoints > 10000) increments.push(1000);
  if (safePoints > 100000) increments.push(10000);
  return increments;
}

export function clampSafeAttributeValue(value: unknown, fallback = 5): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const floored = Math.floor(value);
  if (floored < MIN_SINGLE_BASE_ATTRIBUTE) return MIN_SINGLE_BASE_ATTRIBUTE;
  if (floored > MAX_SINGLE_BASE_ATTRIBUTE) return MAX_SINGLE_BASE_ATTRIBUTE;
  return floored;
}

export function clampSafeUnspentPoints(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const floored = Math.floor(value);
  if (floored < 0) return 0;
  if (floored > MAX_UNSPENT_ATTR_POINTS) return MAX_UNSPENT_ATTR_POINTS;
  return floored;
}

export function sanitizePlayerAttributes(state: GameState): void {
  state.unspentAttrPoints = clampSafeUnspentPoints(state.unspentAttrPoints);
  if (!state.baseAttributes || typeof state.baseAttributes !== 'object') {
    state.baseAttributes = {
      strength: 5,
      constitution: 5,
      agility: 5,
      boneRoot: 5,
      comprehension: 5,
    };
    return;
  }
  for (const key of VALID_BASE_ATTRIBUTES) {
    state.baseAttributes[key] = clampSafeAttributeValue(state.baseAttributes[key], 5);
  }
}

export function grantUnspentAttrPoints(state: GameState, delta: number): number {
  const current = clampSafeUnspentPoints(state.unspentAttrPoints);
  if (typeof delta !== 'number' || !Number.isFinite(delta) || delta <= 0) {
    state.unspentAttrPoints = current;
    return 0;
  }
  const safeDelta = Math.floor(delta);
  const next = Math.min(MAX_UNSPENT_ATTR_POINTS, current + safeDelta);
  const actualGranted = Math.max(0, next - current);
  state.unspentAttrPoints = next;
  return actualGranted;
}

export const PET_SCALE_MODEL_B_PARAMS = {
  breakpointLevel: 100,
  slopes: {
    atk: 0.15,
    def: 0.16,
    maxHp: 0.18,
    cultivation: 0.08,
  },
  breakpointValues: {
    atk: 15.85,
    def: 16.84,
    maxHp: 18.82,
    cultivation: 8.92,
  },
  asymptoteDelta: {
    atk: 220,
    def: 260,
    maxHp: 320,
    cultivation: 5.08,
  },
  exponents: {
    atk: 0.45,
    def: 0.45,
    maxHp: 0.48,
    cultivation: 0.35,
  },
  halfSaturation: {
    atk: 180,
    def: 160,
    maxHp: 150,
    cultivation: 60,
  },
  stageTierBonus: {
    atk: 0.3,
    def: 0.35,
    maxHp: 0.42,
    cultivation: 0.1,
  },
} as const;

export interface PetScaleModelBResult {
  level: number;
  stageTier: number;
  atk: number;
  def: number;
  maxHp: number;
  cultivation: number;
  verified: boolean;
  domainOverflow: boolean;
  failClosedReason?: string;
}

export interface PetScaledBonusesResult {
  atk: number;
  def: number;
  maxHp: number;
  cultivationPct: number;
  dropRatePct: number;
  scales: PetScaleModelBResult;
}

function evalModelBRationalDimension(
  level: number,
  slope: number,
  bpVal: number,
  delta: number,
  exponent: number,
  halfSat: number,
  tierMult: number
): number {
  const baseLevelScale =
    level <= PET_SCALE_MODEL_B_PARAMS.breakpointLevel
      ? 1 + slope * (level - 1)
      : (() => {
          const u = level - PET_SCALE_MODEL_B_PARAMS.breakpointLevel;
          const up = Math.pow(u, exponent);
          // 1 / (1 + K / u^p) equals u^p / (u^p + K) analytically while avoiding binade-crossing ULP drops
          const ratio = up > 0 && Number.isFinite(up) ? 1 / (1 + halfSat / up) : 1;
          return bpVal + delta * ratio;
        })();
  return baseLevelScale * tierMult;
}

/**
 * Computes Stage 18.3-B-3-3 Model B (`Model_B_SoftCap`) 4D pet scaling factors in O(1):
 * - Lv.1-100: preserves existing piecewise slopes (ATK 0.15, DEF 0.16, HP 0.18, Cult 0.08)
 * - Lv > 100: smooth rational power asymptotic soft cap continuous at Lv.100
 * - stageTier: independent multiplier applied once per dimension (+30% / +35% / +42% / +10% per tier)
 * - Domain & numeric safety: audits non-safe-integer / BigInt overflow or non-finite values fail-closed.
 */
export function computePetScaleModelB(
  rawLevel: number | bigint,
  rawStageTier = 1,
  context = 'computePetScaleModelB'
): PetScaleModelBResult {
  let safeLevel = 1;
  let verified = true;
  let domainOverflow = false;
  let failClosedReason: string | undefined;

  if (typeof rawLevel === 'bigint') {
    if (rawLevel < 1n) {
      recordPetXpAnomaly(
        context,
        rawLevel.toString(10),
        'invalid_reset_zero',
        'invalid_pet_level_bigint_reset_one',
        '1'
      );
      safeLevel = 1;
      verified = false;
      failClosedReason = 'invalid_pet_level_bigint';
    } else if (rawLevel > BigInt(MAX_COMPUTABLE_PET_LEVEL)) {
      recordPetXpAnomaly(
        context,
        rawLevel.toString(10),
        'level_domain_overflow',
        'pet_level_bigint_exceeds_max_safe_domain',
        String(MAX_COMPUTABLE_PET_LEVEL)
      );
      safeLevel = MAX_COMPUTABLE_PET_LEVEL;
      verified = false;
      domainOverflow = true;
      failClosedReason = 'level_domain_overflow';
    } else {
      safeLevel = Number(rawLevel);
    }
  } else {
    const check = inspectPetLevelDomain(rawLevel, context, true);
    safeLevel = check.level;
    if (!check.ok) {
      verified = false;
      domainOverflow = check.overflow;
      failClosedReason = check.warning ?? 'invalid_pet_level';
    }
  }

  let safeTier = 1;
  if (typeof rawStageTier !== 'number' || !Number.isFinite(rawStageTier) || rawStageTier < 1) {
    recordPetXpAnomaly(
      context,
      String(rawStageTier),
      'invalid_reset_zero',
      'invalid_pet_stage_tier_sanitized',
      '1'
    );
    safeTier = 1;
    verified = false;
    failClosedReason = failClosedReason ?? 'invalid_pet_stage_tier';
  } else {
    safeTier = Math.floor(rawStageTier);
  }

  const p = PET_SCALE_MODEL_B_PARAMS;
  const tierOffset = safeTier - 1;
  const atk = evalModelBRationalDimension(
    safeLevel,
    p.slopes.atk,
    p.breakpointValues.atk,
    p.asymptoteDelta.atk,
    p.exponents.atk,
    p.halfSaturation.atk,
    1 + p.stageTierBonus.atk * tierOffset
  );
  const def = evalModelBRationalDimension(
    safeLevel,
    p.slopes.def,
    p.breakpointValues.def,
    p.asymptoteDelta.def,
    p.exponents.def,
    p.halfSaturation.def,
    1 + p.stageTierBonus.def * tierOffset
  );
  const maxHp = evalModelBRationalDimension(
    safeLevel,
    p.slopes.maxHp,
    p.breakpointValues.maxHp,
    p.asymptoteDelta.maxHp,
    p.exponents.maxHp,
    p.halfSaturation.maxHp,
    1 + p.stageTierBonus.maxHp * tierOffset
  );
  const cultivation = evalModelBRationalDimension(
    safeLevel,
    p.slopes.cultivation,
    p.breakpointValues.cultivation,
    p.asymptoteDelta.cultivation,
    p.exponents.cultivation,
    p.halfSaturation.cultivation,
    1 + p.stageTierBonus.cultivation * tierOffset
  );

  if (
    !Number.isFinite(atk) ||
    atk < 0 ||
    !Number.isFinite(def) ||
    def < 0 ||
    !Number.isFinite(maxHp) ||
    maxHp < 0 ||
    !Number.isFinite(cultivation) ||
    cultivation < 0
  ) {
    recordPetXpAnomaly(
      context,
      `lv=${safeLevel}:tier=${safeTier}`,
      'invalid_reset_zero',
      'pet_scale_non_finite_fail_closed',
      '1'
    );
    return {
      level: 1,
      stageTier: 1,
      atk: 1,
      def: 1,
      maxHp: 1,
      cultivation: 1,
      verified: false,
      domainOverflow,
      failClosedReason: 'pet_scale_non_finite_fail_closed',
    };
  }

  return {
    level: safeLevel,
    stageTier: safeTier,
    atk,
    def,
    maxHp,
    cultivation,
    verified,
    domainOverflow,
    failClosedReason,
  };
}

/**
 * Single authoritative entry point for active pet attribute bonuses used across
 * online combat, offline simulation, character stats, and pet codex UI.
 */
export function computePetBonuses(
  petDef: PetDefinition,
  rawLevel: number | bigint,
  rawStageTier = 1,
  context = 'computePetBonuses'
): PetScaledBonusesResult {
  const scales = computePetScaleModelB(rawLevel, rawStageTier, context);
  const b = petDef.baseBonuses;
  const atk = Math.round(b.atk * scales.atk);
  const def = Math.round(b.def * scales.def);
  const maxHp = Math.round(b.maxHp * scales.maxHp);
  const cultivationPct = b.cultivationPct * scales.cultivation;
  const dropRatePct = b.dropRatePct;

  if (
    !Number.isFinite(atk) ||
    atk < 0 ||
    !Number.isFinite(def) ||
    def < 0 ||
    !Number.isFinite(maxHp) ||
    maxHp < 0 ||
    !Number.isFinite(cultivationPct) ||
    cultivationPct < 0
  ) {
    recordPetXpAnomaly(
      context,
      `pet=${petDef.id}:lv=${scales.level}:tier=${scales.stageTier}`,
      'invalid_reset_zero',
      'pet_bonuses_non_finite_fail_closed',
      '0'
    );
    return {
      atk: b.atk,
      def: b.def,
      maxHp: b.maxHp,
      cultivationPct: b.cultivationPct,
      dropRatePct,
      scales: {
        level: 1,
        stageTier: 1,
        atk: 1,
        def: 1,
        maxHp: 1,
        cultivation: 1,
        verified: false,
        domainOverflow: scales.domainOverflow,
        failClosedReason: 'pet_bonuses_non_finite_fail_closed',
      },
    };
  }

  return {
    atk,
    def,
    maxHp,
    cultivationPct,
    dropRatePct,
    scales,
  };
}

function computeDerivedStatsCore(
  state: GameState,
  options?: { excludeV11Step10i?: boolean; excludeV12Step?: boolean }
): DerivedStats {
  const realm = getRealmByIndex(state.realmIndex);

  const attrs: BaseAttributes = {
    strength: clampSafeAttributeValue(state.baseAttributes.strength, 5),
    constitution: clampSafeAttributeValue(state.baseAttributes.constitution, 5),
    agility: clampSafeAttributeValue(state.baseAttributes.agility, 5),
    boneRoot: clampSafeAttributeValue(state.baseAttributes.boneRoot, 5),
    comprehension: clampSafeAttributeValue(state.baseAttributes.comprehension, 5),
  };

  // 0. 仙途道树 (Dao Tree)：基础属性固定值最先叠加（原版/Mod 通用）
  const daoEval = evaluateDaoTreeBonuses(state);
  const daoB = daoEval.bonuses;
  const daoKs = new Set(daoEval.keystones);
  if (daoB.strength) attrs.strength += daoB.strength;
  if (daoB.constitution) attrs.constitution += daoB.constitution;
  if (daoB.agility) attrs.agility += daoB.agility;
  if (daoB.boneRoot) attrs.boneRoot += daoB.boneRoot;
  if (daoB.comprehension) attrs.comprehension += daoB.comprehension;

  let bonusHp = realm.bonuses.hp;
  let bonusQi = realm.bonuses.qi;
  let bonusAtk = realm.bonuses.atk;
  let bonusDef = realm.bonuses.def;
  let bonusCritRate = 0.05;
  let bonusCritDmg = 1.5;
  let bonusHitRate = 0.9;
  let bonusDodgeRate = 0.04;
  let bonusAttackSpeed = 0.85;
  let cultivationMult = realm.bonuses.cultivationMult;

  // Stage 6 combat build & style specialized stats
  let swordQiDmg = 0;
  let comboRate = 0;
  let armorPen = 0;
  let executeDmg = 0;
  let dmgReduction = 0;
  let counterDmg = 0;
  let moveSpeed = 100;
  let qiRegen = 2.5;
  let spellCrit = 0;
  let elementPen = 0;
  let styleElementDmgPct = 0;

  const elementDmg: Record<ElementType, number> = {
    metal: 0,
    wood: 0,
    water: 0,
    fire: 0,
    earth: 0,
  };
  const elementRes: Record<ElementType, number> = {
    metal: 0,
    wood: 0,
    water: 0,
    fire: 0,
    earth: 0,
  };

  // 1. Equipment base stats (scaled by rarity + enhance) & random affixes
  //    Architecture Spec Rule V: When Mod is OFF, exclude Mod-exclusive equipment from active stats without deleting it.
  for (const eq of Object.values(state.equipment)) {
    if (!eq) continue;
    const def = ITEMS[eq.itemId];
    if (!def?.baseStats) continue;
    if (def.modId && !isModEnabled(state, def.modId)) continue;

    const rarityMult = RARITY_META[eq.rarity]?.statMult ?? 1;
    const enhMult = 1 + (eq.enhanceLevel ?? 0) * 0.1;
    const mult = rarityMult * enhMult;
    const bs = def.baseStats;

    if (bs.atk) bonusAtk += Math.round(bs.atk * mult);
    if (bs.def) bonusDef += Math.round(bs.def * mult);
    if (bs.maxHp) bonusHp += Math.round(bs.maxHp * mult);
    if (bs.maxQi) bonusQi += Math.round(bs.maxQi * mult);
    if (bs.critRate) bonusCritRate += bs.critRate;
    if (bs.attackSpeed) bonusAttackSpeed += bs.attackSpeed;
    if (bs.dodgeRate) bonusDodgeRate += bs.dodgeRate;
    if (bs.strength) attrs.strength += Math.round(bs.strength * mult);
    if (bs.constitution) attrs.constitution += Math.round(bs.constitution * mult);
    if (bs.agility) attrs.agility += Math.round(bs.agility * mult);
    if (bs.boneRoot) attrs.boneRoot += Math.round(bs.boneRoot * mult);
    if (bs.comprehension) attrs.comprehension += Math.round(bs.comprehension * mult);
    if (bs.element && bs.elementDmg) {
      elementDmg[bs.element] += Math.round(bs.elementDmg * mult);
    }
    if (bs.swordQiDmg) swordQiDmg += Math.round(bs.swordQiDmg * mult);
    if (bs.comboRate) comboRate += bs.comboRate;
    if (bs.armorPen) armorPen += bs.armorPen;
    if (bs.executeDmg) executeDmg += bs.executeDmg;
    if (bs.dmgReduction) dmgReduction += bs.dmgReduction;
    if (bs.counterDmg) counterDmg += bs.counterDmg;
    if (bs.moveSpeed) moveSpeed += Math.round(bs.moveSpeed * (1 + (eq.enhanceLevel ?? 0) * 0.04));
    if (bs.qiRegen) qiRegen += bs.qiRegen;
    if (bs.spellCrit) spellCrit += bs.spellCrit;
    if (bs.elementPen) elementPen += bs.elementPen;

    if (eq.affixes) {
      for (const af of eq.affixes) {
        switch (af.stat) {
          case 'atk': bonusAtk += af.value; break;
          case 'def': bonusDef += af.value; break;
          case 'maxHp': bonusHp += af.value; break;
          case 'critRate': bonusCritRate += af.value; break;
          case 'critDmg': bonusCritDmg += af.value; break;
          case 'dodgeRate': bonusDodgeRate += af.value; break;
          case 'attackSpeed': bonusAttackSpeed += af.value; break;
          case 'strength': attrs.strength += af.value; break;
          case 'constitution': attrs.constitution += af.value; break;
          case 'agility': attrs.agility += af.value; break;
          case 'boneRoot': attrs.boneRoot += af.value; break;
          case 'comprehension': attrs.comprehension += af.value; break;
          case 'metalDmg': elementDmg.metal += af.value; break;
          case 'woodDmg': elementDmg.wood += af.value; break;
          case 'waterDmg': elementDmg.water += af.value; break;
          case 'fireDmg': elementDmg.fire += af.value; break;
          case 'earthDmg': elementDmg.earth += af.value; break;
          case 'metalRes': elementRes.metal += af.value; break;
          case 'woodRes': elementRes.wood += af.value; break;
          case 'waterRes': elementRes.water += af.value; break;
          case 'fireRes': elementRes.fire += af.value; break;
          case 'earthRes': elementRes.earth += af.value; break;
          case 'swordQiDmg': swordQiDmg += af.value; break;
          case 'comboRate': comboRate += af.value; break;
          case 'armorPen': armorPen += af.value; break;
          case 'executeDmg': executeDmg += af.value; break;
          case 'dmgReduction': dmgReduction += af.value; break;
          case 'counterDmg': counterDmg += af.value; break;
          case 'moveSpeed': moveSpeed += af.value; break;
          case 'qiRegen': qiRegen += af.value; break;
          case 'spellCrit': spellCrit += af.value; break;
          case 'elementPen': elementPen += af.value; break;
        }
      }
    }
  }

  // 2. Combat & Immortal Skills
  const weapon = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
  const weaponType = weapon?.weaponType ?? 'fist';
  const swordLvl = state.skills.swordsmanship?.level ?? 1;
  const bladeLvl = state.skills.bladecraft?.level ?? 1;
  const fistLvl = state.skills.fistcraft?.level ?? 1;
  const footLvl = state.skills.footwork?.level ?? 1;
  const internalLvl = state.skills.internalQi?.level ?? 1;
  const defLvl = state.skills.defense?.level ?? 1;

  if (weaponType === 'sword') {
    bonusAtk += Math.round(swordLvl * 1.8);
    bonusCritRate += swordLvl * 0.002;
  } else if (weaponType === 'blade') {
    bonusAtk += Math.round(bladeLvl * 2.1);
    bonusCritDmg += bladeLvl * 0.006;
  } else {
    bonusAtk += Math.round(fistLvl * 1.5);
    bonusHp += fistLvl * 6;
  }

  bonusDodgeRate += footLvl * 0.0025;
  bonusAttackSpeed += footLvl * 0.008;
  bonusQi += internalLvl * 8;
  cultivationMult *= 1 + internalLvl * 0.02;
  bonusDef += Math.round(defLvl * 1.4);
  bonusHp += defLvl * 10;

  if (state.stage === 'immortal') {
    const qiBreathLvl = state.skills.qiBreathing?.level ?? 1;
    const fiveElLvl = state.skills.fiveElements?.level ?? 1;
    cultivationMult *= 1 + qiBreathLvl * 0.04;
    for (const el of ELEMENTS) {
      elementDmg[el] += Math.round(fiveElLvl * 4);
      elementRes[el] += Math.min(0.45, fiveElLvl * 0.006);
    }
  }

  // 3. Equipped Martial Arts & Techniques
  for (const tp of Object.values(state.techniques)) {
    if (!tp.equipped) continue;
    if (!isTechniqueActive(state, tp.id)) continue;
    const def = TECHNIQUES[tp.id];
    if (!def) continue;
    const p = def.passivePerLevel;
    if (p.atk) bonusAtk += Math.round(p.atk * tp.level);
    if (p.def) bonusDef += Math.round(p.def * tp.level);
    if (p.maxHp) bonusHp += Math.round(p.maxHp * tp.level);
    if (p.maxQi) bonusQi += Math.round(p.maxQi * tp.level);
    if (p.critRate) bonusCritRate += p.critRate * tp.level;
    if (p.dodgeRate) bonusDodgeRate += p.dodgeRate * tp.level;
    if (p.cultivationMult) cultivationMult *= 1 + p.cultivationMult * tp.level;
    if (p.elementDmg && def.element) {
      elementDmg[def.element] += Math.round(p.elementDmg * tp.level);
    }
  }

  // 4. Active Pet / Spirit Beast (Stage 18.3-B-3-3 Model B via single authoritative entry point)
  if (state.pets.activePetId && state.pets.owned[state.pets.activePetId]) {
    const petInst = state.pets.owned[state.pets.activePetId];
    const petDef = PETS[petInst.id];
    if (petDef) {
      const petBonuses = computePetBonuses(
        petDef,
        petInst.level,
        petInst.stageTier,
        `computeDerivedStats:${petInst.id}`
      );
      bonusAtk += petBonuses.atk;
      bonusDef += petBonuses.def;
      bonusHp += petBonuses.maxHp;
      cultivationMult *= 1 + petBonuses.cultivationPct;
    }
  }

  // 5. Base Attributes -> Mortal & Immortal Dual Value Conversion
  // Strength -> ATK, Constitution -> HP & DEF, Agility -> Dodge & Speed, BoneRoot -> Cultivation & Spirit Absorption, Comprehension -> Skill XP & Crit
  let atk = Math.round(10 + state.level * 2.5 + attrs.strength * 2.4 + bonusAtk);
  let def = Math.round(3 + state.level * 1.2 + attrs.constitution * 1.45 + bonusDef);
  let maxHp = Math.round(90 + state.level * 14 + attrs.constitution * 14 + bonusHp);
  let maxQi = Math.round(40 + state.level * 5 + attrs.boneRoot * 5 + bonusQi);

  // 6. Sect Passives
  if (state.sect.sectId && SECTS[state.sect.sectId]) {
    const sectDef = SECTS[state.sect.sectId];
    let rankMult = 1.0;
    for (const r of sectDef.ranks) {
      if (state.sect.contribution >= r.minContribution) {
        rankMult = r.bonusMult;
      }
    }
    if (sectDef.passiveBonus.atkPct) atk = Math.round(atk * (1 + sectDef.passiveBonus.atkPct * rankMult));
    if (sectDef.passiveBonus.defPct) def = Math.round(def * (1 + sectDef.passiveBonus.defPct * rankMult));
    if (sectDef.passiveBonus.cultivationPct) {
      cultivationMult *= 1 + sectDef.passiveBonus.cultivationPct * rankMult;
    }
  }

  // 7. Spirit Root multipliers (Immortal phase seamlessly amplifies mortal base attributes)
  const rootCultBonus = getSpiritRootCultivationBonus(state.spiritRoot);
  if (state.spiritRoot.awakened) {
    for (const el of ELEMENTS) {
      elementDmg[el] = Math.round(
        (elementDmg[el] + attrs.boneRoot * 0.8) * getSpiritRootElementBonus(state.spiritRoot, el)
      );
    }
  }

  // 8. Active Combat Style Passives (Stage 6)
  const activeStyleId: CombatStyleId = state.combatBuild?.activeStyleId ?? 'sword';
  const styleDef = COMBAT_STYLES[activeStyleId] ?? COMBAT_STYLES.sword;
  const sp = styleDef.passives;
  if (sp.atkPct) atk = Math.round(atk * (1 + sp.atkPct));
  if (sp.defPct) def = Math.round(def * (1 + sp.defPct));
  if (sp.maxHpPct) maxHp = Math.round(maxHp * (1 + sp.maxHpPct));
  if (sp.critRate) bonusCritRate += sp.critRate;
  if (sp.critDmg) bonusCritDmg += sp.critDmg;
  if (sp.dodgeRate) bonusDodgeRate += sp.dodgeRate;
  if (sp.attackSpeed) bonusAttackSpeed += sp.attackSpeed;
  if (sp.swordQiDmg) swordQiDmg += sp.swordQiDmg;
  if (sp.comboRate) comboRate += sp.comboRate;
  if (sp.armorPen) armorPen += sp.armorPen;
  if (sp.executeDmg) executeDmg += sp.executeDmg;
  if (sp.dmgReduction) dmgReduction += sp.dmgReduction;
  if (sp.counterDmg) counterDmg += sp.counterDmg;
  if (sp.moveSpeed) moveSpeed += sp.moveSpeed;
  if (sp.qiRegen) qiRegen += sp.qiRegen;
  if (sp.spellCrit) spellCrit += sp.spellCrit;
  if (sp.elementPen) elementPen += sp.elementPen;
  if (sp.elementDmgPct) styleElementDmgPct += sp.elementDmgPct;

  // 9. Active Combat Buff Pills (Stage 6)
  for (const buff of state.combatBuild?.activeBuffs ?? []) {
    if (buff.remainingSec <= 0) continue;
    if (buff.atkPct) atk = Math.round(atk * (1 + buff.atkPct));
    if (buff.defPct) def = Math.round(def * (1 + buff.defPct));
    if (buff.critRate) bonusCritRate += buff.critRate;
    if (buff.dodgeRate) bonusDodgeRate += buff.dodgeRate;
    if (buff.elementDmgPct) styleElementDmgPct += buff.elementDmgPct;
  }

  // 10. Ten Fiends · Kunpeng Inheritance Bonuses (Stage 6)
  const kpBonus = getKunpengActiveBonuses(state);
  if (kpBonus.stage > 0) {
    bonusDodgeRate += kpBonus.dodgeRate;
    bonusAttackSpeed += kpBonus.attackSpeed;
    moveSpeed += kpBonus.moveSpeed;
    comboRate += kpBonus.comboRate;
    if (kpBonus.agilityToAtkRatio > 0) {
      atk += Math.round(attrs.agility * 2.4 * kpBonus.agilityToAtkRatio + atk * kpBonus.agilityToAtkRatio * 0.28);
    }
  }
  const waterAdaptBonus = isBeihaiWaterMap(state.currentMapId) ? kpBonus.waterAdaptBonus : 0;

  // 10b. Stage 8: High-Tier Combat Style Synergies & Celestial Academy Mentor Passives (Mod-only)
  const upperSyn = evaluateActiveUpperSynergies(state);
  if (upperSyn.atkPct > 0) atk = Math.round(atk * (1 + upperSyn.atkPct));
  if (upperSyn.defPct > 0) def = Math.round(def * (1 + upperSyn.defPct));
  if (upperSyn.maxHpPct > 0) maxHp = Math.round(maxHp * (1 + upperSyn.maxHpPct));
  if (upperSyn.critRate > 0) bonusCritRate += upperSyn.critRate;
  if (upperSyn.dodgeRate > 0) bonusDodgeRate += upperSyn.dodgeRate;
  if (upperSyn.armorPen > 0) armorPen += upperSyn.armorPen;
  if (upperSyn.counterDmg > 0) counterDmg += upperSyn.counterDmg;
  if (upperSyn.elementDmgPct > 0) styleElementDmgPct += upperSyn.elementDmgPct;
  if (upperSyn.attackSpeed > 0) bonusAttackSpeed += upperSyn.attackSpeed;
  if (upperSyn.cultivationPct > 0) cultivationMult *= 1 + upperSyn.cultivationPct;

  // 10c. Stage 9: Volume 5 Nine Heavens & Borderland Frontline Bonuses (Mod-only)
  const nhBonus = evaluateNineHeavensBonuses(state);
  if (nhBonus.atkPct > 0) atk = Math.round(atk * (1 + nhBonus.atkPct));
  if (nhBonus.defPct > 0) def = Math.round(def * (1 + nhBonus.defPct));
  if (nhBonus.maxHpPct > 0) maxHp = Math.round(maxHp * (1 + nhBonus.maxHpPct));

  // 10d. Stage 10: Volume 6 Exotic Realm Cross-Border & Archive Bonuses (Mod-only)
  const erBonus = evaluateExoticRealmBonuses(state);
  if (erBonus.atkPct > 0) atk = Math.round(atk * (1 + erBonus.atkPct));
  if (erBonus.defPct > 0) def = Math.round(def * (1 + erBonus.defPct));
  if (erBonus.maxHpPct > 0) maxHp = Math.round(maxHp * (1 + erBonus.maxHpPct));

  // 10e. Stage 11: Volume 7 Border War Frontline & Campaign Bonuses (Mod-only)
  const bwBonus = evaluateBorderWarBonuses(state);
  if (bwBonus.atkPct > 0) atk = Math.round(atk * (1 + bwBonus.atkPct));
  if (bwBonus.defPct > 0) def = Math.round(def * (1 + bwBonus.defPct));
  if (bwBonus.maxHpPct > 0) maxHp = Math.round(maxHp * (1 + bwBonus.maxHpPct));

  // 10f. Stage 12: Volume 8 Immortal Domain Laws, Artifacts & Burial Imprints (Mod-only, supports negative trade-offs)
  const idBonus = evaluateImmortalDomainBonuses(state);
  if (idBonus.atkPct !== 0) atk = Math.round(atk * Math.max(0.5, 1 + idBonus.atkPct));
  if (idBonus.defPct !== 0) def = Math.round(def * Math.max(0.5, 1 + idBonus.defPct));
  if (idBonus.hpPct !== 0) maxHp = Math.round(maxHp * Math.max(0.5, 1 + idBonus.hpPct));
  if (idBonus.cultivationPct !== 0) {
    cultivationMult *= Math.max(0.5, 1 + idBonus.cultivationPct);
  }

  // 10g. Stage 13: Volume 9 Sea of Realms Boat, Guiding Palaces, Fragments & Erosion Trade-offs (Mod-only)
  const seaBonus = evaluateSeaOfRealmsBonuses(state);
  if (seaBonus.atkPct !== 0) atk = Math.round(atk * Math.max(0.5, 1 + seaBonus.atkPct));
  if (seaBonus.defPct !== 0) def = Math.round(def * Math.max(0.5, 1 + seaBonus.defPct));
  if (seaBonus.hpPct !== 0) maxHp = Math.round(maxHp * Math.max(0.5, 1 + seaBonus.hpPct));
  if (seaBonus.cultivationPct !== 0) {
    cultivationMult *= Math.max(0.5, 1 + seaBonus.cultivationPct);
  }

  // 10h. Stage 14: Volume 10 Dam Beyond, Deep Guiding Palaces, Yuanshi Zhenjie & Dark Origin Bonuses (Mod-only)
  const ualBonus = evaluateUltimateAncientLandBonuses(state);
  if (ualBonus.atkPct !== 0) atk = Math.round(atk * Math.max(0.5, 1 + ualBonus.atkPct));
  if (ualBonus.defPct !== 0) def = Math.round(def * Math.max(0.5, 1 + ualBonus.defPct));
  if (ualBonus.hpPct !== 0) maxHp = Math.round(maxHp * Math.max(0.5, 1 + ualBonus.hpPct));
  if (ualBonus.cultivationPct !== 0) {
    cultivationMult *= Math.max(0.5, 1 + ualBonus.cultivationPct);
  }

  // 10i. Volume 11: Above Heavens Source Refinement, Local Seal & V11 Gear Bonuses (100% zeroed when Mod OFF)
  const v11Bonus = evaluateAboveHeavensBonuses(state);
  if (!options?.excludeV11Step10i) {
    if (v11Bonus.atkPct !== 0) atk = Math.round(atk * Math.max(0.5, 1 + v11Bonus.atkPct));
    if (v11Bonus.defPct !== 0) def = Math.round(def * Math.max(0.5, 1 + v11Bonus.defPct));
    if (v11Bonus.hpPct !== 0) maxHp = Math.round(maxHp * Math.max(0.5, 1 + v11Bonus.hpPct));
  }

  if (styleElementDmgPct > 0) {
    for (const el of ELEMENTS) {
      elementDmg[el] = Math.round(elementDmg[el] * (1 + styleElementDmgPct));
    }
  }

  // 10j. 仙途道树：战斗专精固定值（上限前叠加；无道树加成时完全不改变原数值）
  if (daoB.comboRateFlat) comboRate += daoB.comboRateFlat;
  if (daoB.armorPenFlat) armorPen += daoB.armorPenFlat;
  if (daoB.executeDmgFlat) executeDmg += daoB.executeDmgFlat;
  if (daoB.dmgReductionFlat) dmgReduction += daoB.dmgReductionFlat;
  if (daoB.counterDmgFlat) counterDmg += daoB.counterDmgFlat;
  if (daoB.moveSpeed) moveSpeed += daoB.moveSpeed;
  const armorPenCap = Math.min(0.9, 0.65 + Math.max(0, daoB.maxArmorPenCap));
  const dmgReductionCap = Math.min(0.7, 0.55 + Math.max(0, daoB.maxDmgReductionCap));
  const attackSpeedCap = 3.2 + Math.max(0, daoB.maxAttackSpeedCap);
  const daoAttackSpeedMult = daoB.attackSpeedPct ? Math.max(0.15, 1 + daoB.attackSpeedPct) : 1;

  const baseCritRate = Math.min(0.85, bonusCritRate + attrs.comprehension * 0.002 + attrs.agility * 0.0015);
  const baseDodgeRate = Math.min(0.72, bonusDodgeRate + attrs.agility * 0.003);
  const baseHitRate = Math.min(0.99, bonusHitRate + attrs.agility * 0.0015);
  let attackSpeed = Math.min(
    attackSpeedCap,
    Number(
      ((bonusAttackSpeed + attrs.agility * 0.006 + daoB.attackSpeedFlat) * daoAttackSpeedMult).toFixed(2)
    )
  );
  // 道树 Keystone 攻速锁定（取所有锁定值中的最低者）
  {
    const locks: number[] = [];
    if (daoKs.has('blade_charge_8x_crit')) locks.push(DAO_KS.chargeSpeed);
    if (daoKs.has('blade_absolute_armor_pen')) locks.push(DAO_KS.absoluteArmorPenSpeed);
    if (daoKs.has('hybrid_blade_sword_apex')) locks.push(DAO_KS.hybridBladeSwordSpeed);
    if (locks.length > 0) attackSpeed = Math.min(...locks);
  }
  const clampedComboRate = Math.min(0.65, Number(comboRate.toFixed(3)));
  const clampedArmorPen = Math.min(armorPenCap, Number(armorPen.toFixed(3)));
  const armorPenOverflow = Math.max(0, Number(armorPen.toFixed(3)) - armorPenCap);
  const clampedExecuteDmg = Math.min(0.9, Number(executeDmg.toFixed(3)));
  const clampedDmgReduction = Math.min(dmgReductionCap, Number(dmgReduction.toFixed(3)));
  const clampedCounterDmg = Math.min(1.2, Number(counterDmg.toFixed(3)));
  const clampedSpellCrit = Math.min(0.75, Number((spellCrit + attrs.comprehension * 0.0015).toFixed(3)));
  const clampedElementPen = Math.min(0.65, Number(elementPen.toFixed(3)));
  const finalQiRegen = Number((qiRegen + attrs.boneRoot * 0.12).toFixed(2));
  const finalMoveSpeed = Math.round(moveSpeed + attrs.agility * 0.35 + footLvl * 0.8);

  let cultivationRate = Number(
    ((3.5 + attrs.boneRoot * 0.45 + attrs.comprehension * 0.25) * cultivationMult * rootCultBonus).toFixed(2)
  );
  let skillXpMult = Number((1 + attrs.comprehension * 0.025).toFixed(3));
  let spiritSense =
    state.stage === 'immortal'
      ? Math.round(attrs.comprehension * 4 + attrs.boneRoot * 3 + (state.realmIndex - 12) * 120)
      : 0;

  // 11. Stage 7: Talent & Divine Abilities multipliers (R → UEX)
  const tb = getTalentStatBonuses(state);
  if (tb.atkPct > 0) atk = Math.round(atk * (1 + tb.atkPct));
  if (tb.defPct > 0) def = Math.round(def * (1 + tb.defPct));
  if (tb.maxHpPct > 0) maxHp = Math.round(maxHp * (1 + tb.maxHpPct));
  if (tb.maxQiPct > 0) maxQi = Math.round(maxQi * (1 + tb.maxQiPct));
  let critDmg = Number((bonusCritDmg * (1 + tb.critDmgPct)).toFixed(2));
  let hitRate =
    tb.hitRatePct > 0
      ? Number((baseHitRate * (1 + tb.hitRatePct)).toFixed(4))
      : baseHitRate;
  let dodgeRate =
    tb.dodgeRatePct > 0
      ? Math.min(0.92, Number((baseDodgeRate * (1 + tb.dodgeRatePct)).toFixed(4)))
      : baseDodgeRate;
  const critRate = Math.min(0.95, Number((baseCritRate + tb.critRateFlat).toFixed(4)));
  if (tb.cultivationRatePct > 0) {
    cultivationRate = Number((cultivationRate * (1 + tb.cultivationRatePct)).toFixed(2));
  }
  if (tb.skillXpMultPct > 0) {
    skillXpMult = Number((skillXpMult * (1 + tb.skillXpMultPct)).toFixed(3));
  }
  if (tb.spiritSensePct > 0 && spiritSense > 0) {
    spiritSense = Math.round(spiritSense * (1 + tb.spiritSensePct));
  }

  // 11b. Title Selection & Collection Library Bonuses (Equipped 100% + Every Owned Title 1/4 Passive)
  const titleBonuses = computeTitleStatBonuses(state).total;
  let finalCritRate = critRate;
  if (titleBonuses.atkPct > 0) atk = Math.round(atk * (1 + titleBonuses.atkPct));
  if (titleBonuses.defPct > 0) def = Math.round(def * (1 + titleBonuses.defPct));
  if (titleBonuses.maxHpPct > 0) maxHp = Math.round(maxHp * (1 + titleBonuses.maxHpPct));
  if (titleBonuses.maxQiPct > 0) maxQi = Math.round(maxQi * (1 + titleBonuses.maxQiPct));
  if (titleBonuses.critRate > 0) {
    finalCritRate = Math.min(0.95, Number((finalCritRate + titleBonuses.critRate).toFixed(4)));
  }
  if (titleBonuses.critDmg > 0) {
    critDmg = Number((critDmg + titleBonuses.critDmg).toFixed(2));
  }
  if (titleBonuses.dodgeRate > 0) {
    dodgeRate = Math.min(0.92, Number((dodgeRate + titleBonuses.dodgeRate).toFixed(4)));
  }
  if (titleBonuses.cultivationRatePct > 0) {
    cultivationRate = Number((cultivationRate * (1 + titleBonuses.cultivationRatePct)).toFixed(2));
  }

  // 11c. Stage XII-CONTENT-06-IMPL-E (WP-E11): 三世归一·超脱道装 2/4/6 件共鸣 (+5% / +13% / +25% 累计加算)
  //      严格仅统计真实穿戴且不重复的正式套装 ID，仅在 M_panel 之前生效，绝不二次乘算 C05/C06 本源属性。
  const c06Resonance = computeV12C06TerminalSetResonance(state);
  if (c06Resonance.cumulativePct > 0) {
    const resMult = 1 + c06Resonance.cumulativePct;
    atk = Math.round(atk * resMult);
    def = Math.round(def * resMult);
    maxHp = Math.round(maxHp * resMult);
    maxQi = Math.round(maxQi * resMult);
  }

  // 12. Stage 7: 7种【祭道之上】境界丹药 — 无视规则与上限永久 +1% / 颗
  const bd = state.beyondDaoBonuses;
  if (bd) {
    if (bd.atkPct > 0) atk = Math.round(atk * (1 + bd.atkPct));
    if (bd.defPct > 0) def = Math.round(def * (1 + bd.defPct));
    if (bd.maxHpPct > 0) maxHp = Math.round(maxHp * (1 + bd.maxHpPct));
    if (bd.maxQiPct > 0) maxQi = Math.round(maxQi * (1 + bd.maxQiPct));
    if (bd.critDmgPct > 0) critDmg = Number((critDmg * (1 + bd.critDmgPct)).toFixed(2));
    if (bd.hitRatePct > 0) hitRate = Number((hitRate * (1 + bd.hitRatePct)).toFixed(4));
    if (bd.dodgeRatePct > 0) dodgeRate = Number((dodgeRate * (1 + bd.dodgeRatePct)).toFixed(4));
  }

  // 13. 仙途道树 (Dao Tree) 百分比加成与 Keystone 属性改写
  //     负面代价采用乘区下限 max(0.15, 1 + pct)，保证所有属性恒为有限正值。
  const daoPctMult = (pct: number) => Math.max(0.15, 1 + pct);
  const defBeforeDao = def;
  if (daoB.atkPct) atk = Math.round(atk * daoPctMult(daoB.atkPct));
  if (daoB.defPct) def = Math.round(def * daoPctMult(daoB.defPct));
  if (daoB.maxHpPct) maxHp = Math.round(maxHp * daoPctMult(daoB.maxHpPct));
  if (daoB.maxQiPct) maxQi = Math.round(maxQi * daoPctMult(daoB.maxQiPct));
  if (daoKs.has('sword_def_to_atk_20')) atk += Math.round(Math.max(0, defBeforeDao) * 0.2);
  if (daoKs.has('hybrid_sword_body_apex')) atk += Math.round(Math.max(0, def) * 0.25);
  if (daoKs.has('blade_overflow_pen_to_dmg') && armorPenOverflow > 0) {
    atk = Math.round(atk * (1 + armorPenOverflow * DAO_KS.overflowPenToAtk));
  }
  if (daoB.critRateFlat) {
    finalCritRate = Math.max(0, Math.min(0.95, Number((finalCritRate + daoB.critRateFlat).toFixed(4))));
  }
  if (daoKs.has('body_no_crit_30hp_reflect')) finalCritRate = 0;
  if (daoB.critDmgPct) {
    critDmg = Math.max(1, Number((critDmg * daoPctMult(daoB.critDmgPct)).toFixed(2)));
  }
  if (daoB.hitRatePct) {
    const hitCap = Math.max(0.99, hitRate);
    hitRate = Math.max(0.05, Math.min(hitCap, Number((hitRate * daoPctMult(daoB.hitRatePct)).toFixed(4))));
  }
  if (daoB.dodgeRateFlat) {
    const dodgeCap = Math.min(0.97, 0.92 + Math.max(0, daoB.maxDodgeCap));
    const next = dodgeRate + daoB.dodgeRateFlat;
    dodgeRate =
      daoB.dodgeRateFlat > 0
        ? Math.min(next, Math.max(dodgeRate, dodgeCap))
        : Math.max(0, next);
    dodgeRate = Number(dodgeRate.toFixed(4));
  }
  if (daoB.swordQiPct || daoKs.has('sword_qi_can_crit_double')) {
    const atkShare = daoKs.has('sword_qi_can_crit_double')
      ? Math.max(daoB.swordQiPct * 0.25, DAO_KS.swordQiMinAtkRatio)
      : daoB.swordQiPct * 0.25;
    swordQiDmg = Math.round(swordQiDmg * daoPctMult(daoB.swordQiPct) + Math.max(0, atk) * atkShare);
  }
  if (daoB.cultivationRatePct) {
    cultivationRate = Number((cultivationRate * daoPctMult(daoB.cultivationRatePct)).toFixed(2));
  }
  const hasDao = (state.daoTree?.unlockedNodeIds?.length ?? 0) > 1;
  if (hasDao) {
    atk = Number.isFinite(atk) ? Math.max(1, atk) : 1;
    def = Number.isFinite(def) ? Math.max(0, def) : 0;
    maxHp = Number.isFinite(maxHp) ? Math.max(1, maxHp) : 1;
    maxQi = Number.isFinite(maxQi) ? Math.max(1, maxQi) : 1;
  }

  // 13b. Volume 11 & Volume 12 探索节点固定数值快照加成（Mod关闭时严格清零）
  if (!options?.excludeV12Step) {
    for (const bonusBag of [
      state.aboveHeavens?.xiExploreStatBonuses,
      state.volume12?.v12ExploreStatBonuses,
    ]) {
      if (isModEnabled(state, 'perfect_zhetian') && bonusBag) {
        if (typeof bonusBag.atk === 'number' && Number.isFinite(bonusBag.atk) && bonusBag.atk > 0) {
          atk += Math.floor(bonusBag.atk);
        }
        if (typeof bonusBag.def === 'number' && Number.isFinite(bonusBag.def) && bonusBag.def > 0) {
          def += Math.floor(bonusBag.def);
        }
        if (typeof bonusBag.maxHp === 'number' && Number.isFinite(bonusBag.maxHp) && bonusBag.maxHp > 0) {
          maxHp += Math.floor(bonusBag.maxHp);
        }
      }
    }
  }

  const totalElDmg = ELEMENTS.reduce((sum, el) => sum + elementDmg[el], 0);
  const styleSynergyPower = Math.round(
    swordQiDmg * 2.2 +
      clampedComboRate * 420 +
      clampedArmorPen * 380 +
      clampedExecuteDmg * 260 +
      clampedDmgReduction * 480 +
      clampedCounterDmg * 320 +
      clampedSpellCrit * 320 +
      clampedElementPen * 380 +
      (finalMoveSpeed - 100) * 1.5
  );
  const combatPower = Math.round(
    atk * 3.2 +
      def * 2.4 +
      maxHp * 0.22 +
      maxQi * 0.3 +
      totalElDmg * 1.8 +
      finalCritRate * 250 +
      dodgeRate * 200 +
      attackSpeed * 60 +
      spiritSense * 1.5 +
      styleSynergyPower
  );

  return {
    maxHp,
    maxQi,
    atk,
    def,
    critRate: finalCritRate,
    critDmg,
    hitRate,
    dodgeRate,
    attackSpeed,
    cultivationRate,
    skillXpMult,
    elementDmg,
    elementRes,
    combatPower,
    spiritSense,
    attributes: attrs,
    swordQiDmg,
    comboRate: clampedComboRate,
    armorPen: clampedArmorPen,
    executeDmg: clampedExecuteDmg,
    dmgReduction: clampedDmgReduction,
    counterDmg: clampedCounterDmg,
    moveSpeed: finalMoveSpeed,
    qiRegen: finalQiRegen,
    spellCrit: clampedSpellCrit,
    elementPen: clampedElementPen,
    waterAdaptBonus,
    activeStyleId,
    kunpengStage: kpBonus.stage,
    v11CorruptionResist: v11Bonus.v11CorruptionResist,
    v11WeirdDmgBonus: v11Bonus.weirdDmgBonus,
    v11CorruptionPenaltyMult: v11Bonus.v11CorruptionPenaltyMult,
    ...(hasDao
      ? {
          daoKeystones: [...daoEval.keystones],
          daoHpRegenPctPerSec: Math.max(0, Math.min(0.05, daoB.hpRegenPctPerSec)),
          daoIgnoreDef: Math.max(0, Math.min(0.8, daoB.ignoreDefFlat)),
          daoIgnoreCritRed: Math.max(0, Math.min(0.8, daoB.ignoreCritRedFlat)),
          daoExecuteThreshold: Math.max(0, Math.min(0.3, daoB.executeThresholdFlat)),
          daoIgnoreEnemyPen: Math.max(0, Math.min(0.6, daoB.ignoreEnemyPenFlat)),
          daoIgnoreEnemyTrueHit: Math.max(0, Math.min(0.6, daoB.ignoreEnemyTrueHitFlat)),
        }
      : {}),
  };
}

/**
 * Captures the exact R29.0 Step 10i V11 delta (with V11 minus without V11) without touching V12 multipliers
 * and without double-counting Step 13b xiExploreStatBonuses.
 */
export function computeR29EntryV11Delta(state: GameState): {
  fixedAtkDelta: number;
  fixedDefDelta: number;
  fixedMaxHpDelta: number;
} {
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29) {
    return { fixedAtkDelta: 0, fixedDefDelta: 0, fixedMaxHpDelta: 0 };
  }
  const withV11 = computeDerivedStatsCore(state, { excludeV11Step10i: false, excludeV12Step: true });
  const withoutV11 = computeDerivedStatsCore(state, { excludeV11Step10i: true, excludeV12Step: true });
  return {
    fixedAtkDelta: Math.max(0, withV11.atk - withoutV11.atk),
    fixedDefDelta: Math.max(0, withV11.def - withoutV11.def),
    fixedMaxHpDelta: Math.max(0, withV11.maxHp - withoutV11.maxHp),
  };
}

/**
 * H01 (AUD-01): Returns V11-compatible derived stats for pre-V12 exploration/puzzle percentage rewards
 * without multiplying by V12 M_panel or including v12ExploreStatBonuses.
 */
export function computeV11UnamplifiedStatsForExplore(state: GameState): DerivedStats {
  const v12Mults = evaluateV12PanelMultipliers(state);
  if (!v12Mults.active) {
    return computeDerivedStatsCore(state);
  }

  const coreNoV11 = computeDerivedStatsCore(state, {
    excludeV11Step10i: true,
    excludeV12Step: true,
  });

  const snap = state.volume12?.v11BaselineSnapshot;
  const hasValidSnapshot = Boolean(
    snap &&
      snap.capturedAtR29Tier0 === true &&
      snap.source === 'r29_bare_panel_anchor' &&
      Number.isFinite(snap.fixedAtkDelta) &&
      snap.fixedAtkDelta >= 0 &&
      Number.isFinite(snap.fixedDefDelta) &&
      snap.fixedDefDelta >= 0 &&
      Number.isFinite(snap.fixedMaxHpDelta) &&
      snap.fixedMaxHpDelta >= 0
  );

  const snapAtk = hasValidSnapshot ? Math.floor(snap!.fixedAtkDelta) : 0;
  const snapDef = hasValidSnapshot ? Math.floor(snap!.fixedDefDelta) : 0;
  const snapMaxHp = hasValidSnapshot ? Math.floor(snap!.fixedMaxHpDelta) : 0;

  const xiBag = state.aboveHeavens?.xiExploreStatBonuses;
  const xiAtk =
    xiBag && typeof xiBag.atk === 'number' && Number.isFinite(xiBag.atk) && xiBag.atk > 0
      ? Math.floor(xiBag.atk)
      : 0;
  const xiDef =
    xiBag && typeof xiBag.def === 'number' && Number.isFinite(xiBag.def) && xiBag.def > 0
      ? Math.floor(xiBag.def)
      : 0;
  const xiMaxHp =
    xiBag && typeof xiBag.maxHp === 'number' && Number.isFinite(xiBag.maxHp) && xiBag.maxHp > 0
      ? Math.floor(xiBag.maxHp)
      : 0;

  const atk = Math.max(1, coreNoV11.atk + snapAtk + xiAtk);
  const def = Math.max(0, coreNoV11.def + snapDef + xiDef);
  const maxHp = Math.max(1, coreNoV11.maxHp + snapMaxHp + xiMaxHp);
  const combatPower = Math.max(1, Math.round(atk * 1.8 + def * 1.2 + maxHp * 0.2));

  return {
    ...coreNoV11,
    atk,
    def,
    maxHp,
    combatPower,
  };
}

export function computeDerivedStats(state: GameState): DerivedStats {
  const v12Mults = evaluateV12PanelMultipliers(state);
  if (!v12Mults.active) {
    const coreStats = computeDerivedStatsCore(state);
    const v13Early = getV13RealmPanelMultiplier(state.volume13);
    if (v13Early.active && (v13Early.atkMult !== 1 || v13Early.defMult !== 1 || v13Early.hpMult !== 1)) {
      const v13Atk = Math.floor(coreStats.atk * v13Early.atkMult);
      const v13Def = Math.floor(coreStats.def * v13Early.defMult);
      const v13MaxHp = Math.floor(coreStats.maxHp * v13Early.hpMult);
      return {
        ...coreStats,
        atk: v13Atk,
        def: v13Def,
        maxHp: v13MaxHp,
        combatPower: Math.round(
          v13Atk * 3.2 +
          v13Def * 2.4 +
          v13MaxHp * 0.22 +
          coreStats.maxQi * 0.3
        ),
      };
    }
    return coreStats;
  }

  // 1. basePanel: Pure non-V11 core anchor on R29
  const coreNoV11 = computeDerivedStatsCore(state, {
    excludeV11Step10i: true,
    excludeV12Step: true,
  });
  const basePanel = {
    atk: coreNoV11.atk,
    def: coreNoV11.def,
    maxHp: coreNoV11.maxHp,
  };

  // 2. v11FixedDelta: Strictly validated snapshot from R29.0 + single-count xiExploreStatBonuses
  const snap = state.volume12?.v11BaselineSnapshot;
  const hasValidSnapshot = Boolean(
    snap &&
      snap.capturedAtR29Tier0 === true &&
      snap.source === 'r29_bare_panel_anchor' &&
      Number.isFinite(snap.fixedAtkDelta) &&
      snap.fixedAtkDelta >= 0 &&
      Number.isFinite(snap.fixedDefDelta) &&
      snap.fixedDefDelta >= 0 &&
      Number.isFinite(snap.fixedMaxHpDelta) &&
      snap.fixedMaxHpDelta >= 0
  );

  const snapAtk = hasValidSnapshot ? Math.floor(snap!.fixedAtkDelta) : 0;
  const snapDef = hasValidSnapshot ? Math.floor(snap!.fixedDefDelta) : 0;
  const snapMaxHp = hasValidSnapshot ? Math.floor(snap!.fixedMaxHpDelta) : 0;

  const xiBag = state.aboveHeavens?.xiExploreStatBonuses;
  const xiAtk =
    xiBag && typeof xiBag.atk === 'number' && Number.isFinite(xiBag.atk) && xiBag.atk > 0
      ? Math.floor(xiBag.atk)
      : 0;
  const xiDef =
    xiBag && typeof xiBag.def === 'number' && Number.isFinite(xiBag.def) && xiBag.def > 0
      ? Math.floor(xiBag.def)
      : 0;
  const xiMaxHp =
    xiBag && typeof xiBag.maxHp === 'number' && Number.isFinite(xiBag.maxHp) && xiBag.maxHp > 0
      ? Math.floor(xiBag.maxHp)
      : 0;

  const v11FixedDelta = {
    atk: snapAtk + xiAtk,
    def: snapDef + xiDef,
    maxHp: snapMaxHp + xiMaxHp,
  };

  // 3. Volume 12 explore snapshot bonuses (added once after V12 multiplier)
  const v12Bag = state.volume12?.v12ExploreStatBonuses;
  const v12ExploreAtk =
    v12Bag && typeof v12Bag.atk === 'number' && Number.isFinite(v12Bag.atk) && v12Bag.atk > 0
      ? Math.floor(v12Bag.atk)
      : 0;
  const v12ExploreDef =
    v12Bag && typeof v12Bag.def === 'number' && Number.isFinite(v12Bag.def) && v12Bag.def > 0
      ? Math.floor(v12Bag.def)
      : 0;
  const v12ExploreMaxHp =
    v12Bag && typeof v12Bag.maxHp === 'number' && Number.isFinite(v12Bag.maxHp) && v12Bag.maxHp > 0
      ? Math.floor(v12Bag.maxHp)
      : 0;

  // 4. IMPL-E: Independent post-M_panel permanent additive channel for 本源塑道 (c05AttributeGrowth)
  // Never multiplied by M_realm / M_gear / M_sys / M_panel; never written back to baseAttributes or v12ExploreStatBonuses.
  const c05PrimordialBonus = state.volume12?.enteredAt
    ? getV12C05PrimordialStatBonusesFromGrowth(state.volume12.c05AttributeGrowth)
    : { atk: 0, def: 0, maxHp: 0, allocated: { attack: 0, defense: 0, health: 0 } };

  // 5. finalPanel = basePanel * (M_realm * M_gear * M_sys) + v11FixedDelta + v12ExploreStatBonuses + c05PrimordialBonus
  const mPanel = v12Mults.mPanel;
  const atk = Math.round(basePanel.atk * mPanel) + v11FixedDelta.atk + v12ExploreAtk + c05PrimordialBonus.atk;
  const def = Math.round(basePanel.def * mPanel) + v11FixedDelta.def + v12ExploreDef + c05PrimordialBonus.def;
  const maxHp = Math.round(basePanel.maxHp * mPanel) + v11FixedDelta.maxHp + v12ExploreMaxHp + c05PrimordialBonus.maxHp;
  const swordQiDmg = Math.round(coreNoV11.swordQiDmg * mPanel);
  const elementDmg: Record<ElementType, number> = {
    metal: Math.round(coreNoV11.elementDmg.metal * mPanel),
    wood: Math.round(coreNoV11.elementDmg.wood * mPanel),
    water: Math.round(coreNoV11.elementDmg.water * mPanel),
    fire: Math.round(coreNoV11.elementDmg.fire * mPanel),
    earth: Math.round(coreNoV11.elementDmg.earth * mPanel),
  };

  const totalElDmg = ELEMENTS.reduce((sum, el) => sum + elementDmg[el], 0);
  const styleSynergyPower = Math.round(
    swordQiDmg * 2.2 +
      coreNoV11.comboRate * 420 +
      coreNoV11.armorPen * 380 +
      coreNoV11.executeDmg * 260 +
      coreNoV11.dmgReduction * 480 +
      coreNoV11.counterDmg * 320 +
      coreNoV11.spellCrit * 320 +
      coreNoV11.elementPen * 380 +
      (coreNoV11.moveSpeed - 100) * 1.5
  );
  const combatPower = Math.round(
    atk * 3.2 +
      def * 2.4 +
      maxHp * 0.22 +
      coreNoV11.maxQi * 0.3 +
      totalElDmg * 1.8 +
      coreNoV11.critRate * 250 +
      coreNoV11.dodgeRate * 200 +
      coreNoV11.attackSpeed * 60 +
      coreNoV11.spiritSense * 1.5 +
      styleSynergyPower
  );

  const v12Breakdown: Volume12PanelBreakdown = {
    active: true,
    stageId: v12Mults.stageDef.id,
    xiandiSubStage: v12Mults.xiandiSubStage,
    jidaoSubStage: v12Mults.jidaoSubStage,
    mRealm: v12Mults.mRealm,
    mGear: v12Mults.mGear,
    mSys: v12Mults.mSys,
    v12Multiplier: mPanel,
    basePanel,
    v11FixedDelta,
    finalPanel: { atk, def, maxHp },
    c05PrimordialBonus,
    snapshotStatus: hasValidSnapshot ? 'captured' : 'missing_safe_zero',
  };

  const v13Mult = getV13RealmPanelMultiplier(state.volume13);
  if (v13Mult.active && (v13Mult.atkMult !== 1 || v13Mult.defMult !== 1 || v13Mult.hpMult !== 1)) {
    const v13Atk = Math.floor(atk * v13Mult.atkMult);
    const v13Def = Math.floor(def * v13Mult.defMult);
    const v13MaxHp = Math.floor(maxHp * v13Mult.hpMult);
    const v13CombatPower = Math.floor(
      v13Atk * 3.0 +
      v13Def * 2.2 +
      v13MaxHp * 0.25 +
      swordQiDmg * 2.0 +
      totalElDmg * 1.8 +
      coreNoV11.critRate * 250 +
      coreNoV11.dodgeRate * 200 +
      coreNoV11.attackSpeed * 60 +
      coreNoV11.spiritSense * 1.5 +
      styleSynergyPower
    );
    return {
      ...coreNoV11,
      atk: v13Atk,
      def: v13Def,
      maxHp: v13MaxHp,
      swordQiDmg,
      elementDmg,
      combatPower: v13CombatPower,
      v12Breakdown,
    };
  }

  return {
    ...coreNoV11,
    atk,
    def,
    maxHp,
    swordQiDmg,
    elementDmg,
    combatPower,
    v12Breakdown,
  };
}

export function getUnlockedRingCount(realmIndex: number): number {
  const realm = getRealmByIndex(realmIndex);
  return realm.bonuses.extraRingSlots ?? 2;
}

export function getUnlockedTechniqueSlots(realmIndex: number): number {
  const realm = getRealmByIndex(realmIndex);
  return realm.bonuses.techniqueSlots ?? 2;
}
