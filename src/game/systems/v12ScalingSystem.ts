import { ITEMS, RARITY_META } from '../data/items';
import {
  resolveVerifiedV12AnlanState,
  sanitizeValidV12SageMarks,
  sanitizeValidV12TenFiendIds,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
  Volume12R29CanonicalStageDef,
} from '../data/volume12WorldData';
import {
  EquipmentAffix,
  GameState,
  ItemDefinition,
  MonsterDefinition,
  Volume12JidaoSubStage,
  Volume12R29InternalTier,
  Volume12XiandiInternalSubStage,
} from '../types';
import { getDisplayRealm, isModEnabled } from './modSystem';

export interface V12GearMultiplierResult {
  mGear: number;
  contributingSlots: number;
  balancedRoleBonus: number;
}

export interface V12SysMultiplierResult {
  mSys: number;
  components: {
    channels: number;
    tenFiends: number;
    anlan: number;
    sageMarks: number;
    daoTrace: number;
  };
}

export interface V12PanelMultiplierEvaluation {
  active: boolean;
  mRealm: number;
  mGear: number;
  mSys: number;
  mPanel: number;
  stageDef: Volume12R29CanonicalStageDef;
  xiandiSubStage: Volume12XiandiInternalSubStage;
  jidaoSubStage: Volume12JidaoSubStage;
}

export interface V12CombatMechFactorResult {
  active: boolean;
  offenseMult: number;
  defenseTakenMult: number;
  reasonTag: string;
}

export interface EffectiveRealmDisplayInfo {
  fullName: string;
  majorName: string;
  stageLabel: string;
  subStageLabel?: string;
  isR29V12Active: boolean;
}

const VALID_JIDAO_SUBS: ReadonlySet<string> = new Set(['initial', 'steady', 'deep']);
const VALID_XIANDI_SUBS: ReadonlySet<string> = new Set(['entry', 'refined', 'peak']);

const VALID_EQUIPMENT_AFFIX_STAT_LIST: readonly EquipmentAffix['stat'][] = [
  'atk',
  'def',
  'maxHp',
  'critRate',
  'critDmg',
  'dodgeRate',
  'attackSpeed',
  'strength',
  'constitution',
  'agility',
  'boneRoot',
  'comprehension',
  'metalDmg',
  'woodDmg',
  'waterDmg',
  'fireDmg',
  'earthDmg',
  'metalRes',
  'woodRes',
  'waterRes',
  'fireRes',
  'earthRes',
  'swordQiDmg',
  'comboRate',
  'armorPen',
  'executeDmg',
  'dmgReduction',
  'counterDmg',
  'moveSpeed',
  'qiRegen',
  'spellCrit',
  'elementPen',
] as const;

export const VALID_EQUIPMENT_AFFIX_STAT_SET: ReadonlySet<string> = new Set(
  VALID_EQUIPMENT_AFFIX_STAT_LIST
);

export function isV12GearSlotCompatible(
  defSlot: string | undefined,
  equippedSlotKey: string
): boolean {
  if (!defSlot) return false;
  if (defSlot === equippedSlotKey) return true;
  const isRingDef = defSlot === 'ring' || defSlot.startsWith('ring');
  const isRingSlot = /^ring[1-6]$/.test(equippedSlotKey);
  return isRingDef && isRingSlot;
}

export function countValidEquipmentAffixes(rawAffixes: unknown): number {
  if (!Array.isArray(rawAffixes)) return 0;
  let count = 0;
  for (const af of rawAffixes) {
    if (
      af &&
      typeof af === 'object' &&
      typeof (af as EquipmentAffix).stat === 'string' &&
      VALID_EQUIPMENT_AFFIX_STAT_SET.has((af as EquipmentAffix).stat) &&
      typeof (af as EquipmentAffix).value === 'number' &&
      Number.isFinite((af as EquipmentAffix).value) &&
      (af as EquipmentAffix).value > 0
    ) {
      count += 1;
      if (count >= 4) break;
    }
  }
  return count;
}

export function resolveV12CanonicalStageDef(state: GameState): {
  stageDef: Volume12R29CanonicalStageDef;
  xiandiSubStage: Volume12XiandiInternalSubStage;
  jidaoSubStage: Volume12JidaoSubStage;
} {
  const v12 = state.volume12;
  if (!v12) {
    return {
      stageDef: VOLUME12_R29_CANONICAL_STAGES[0],
      xiandiSubStage: 'entry',
      jidaoSubStage: 'none',
    };
  }
  const rawTier = Number(v12.r29InternalTier);
  const tier = (
    Number.isInteger(rawTier) && rawTier >= 0 && rawTier <= 10 ? rawTier : 0
  ) as Volume12R29InternalTier;

  const xiandiSubStage: Volume12XiandiInternalSubStage =
    typeof v12.xiandiInternalSubStage === 'string' && VALID_XIANDI_SUBS.has(v12.xiandiInternalSubStage)
      ? (v12.xiandiInternalSubStage as Volume12XiandiInternalSubStage)
      : 'entry';

  if (tier < 10) {
    const matched =
      VOLUME12_R29_CANONICAL_STAGES.find((s) => s.tier === tier) ??
      VOLUME12_R29_CANONICAL_STAGES[0];
    return { stageDef: matched, xiandiSubStage, jidaoSubStage: 'none' };
  }

  let sub: Exclude<Volume12JidaoSubStage, 'none'> = 'initial';
  if (typeof v12.jidaoSubStage === 'string' && VALID_JIDAO_SUBS.has(v12.jidaoSubStage)) {
    sub = v12.jidaoSubStage as Exclude<Volume12JidaoSubStage, 'none'>;
  } else if (typeof v12.r29StageId === 'string') {
    const byId = VOLUME12_R29_CANONICAL_STAGES.find(
      (s) => s.id === v12.r29StageId && s.tier === 10
    );
    if (byId && byId.jidaoSubStage !== 'none') {
      sub = byId.jidaoSubStage;
    }
  }
  const matched =
    VOLUME12_R29_CANONICAL_STAGES.find(
      (s) => s.tier === 10 && s.jidaoSubStage === sub
    ) ?? VOLUME12_R29_CANONICAL_STAGES[10];
  return { stageDef: matched, xiandiSubStage, jidaoSubStage: sub };
}

/**
 * B2-02: M_realm strictly read from structured canonical stage + Xiandi internal substage.
 * NEVER depends on display label strings. Bounded [1.0, 300].
 */
export function evaluateV12RealmMultiplier(state: GameState): number {
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !state.volume12?.enteredAt) {
    return 1.0;
  }
  const { stageDef, xiandiSubStage } = resolveV12CanonicalStageDef(state);
  let mult = stageDef.realmMultiplier;
  if (stageDef.id === 'r29_xiandi_internal') {
    const subCfg =
      VOLUME12_XIANDI_INTERNAL_SUBSTAGES.find((s) => s.id === xiandiSubStage) ??
      VOLUME12_XIANDI_INTERNAL_SUBSTAGES[0];
    mult = subCfg.realmMultiplier;
  }
  if (!Number.isFinite(mult) || mult < 1) return 1.0;
  return Math.min(VOLUME12_R29_MULTIPLIER_CEILINGS.M_REALM_MAX, Number(mult.toFixed(4)));
}

/** Structural tier resolver based on explicit gear metadata or baseStat power thresholds — ignores item names */
export function resolveItemV12GearTier(def: ItemDefinition | undefined): 0 | 1 | 2 | 3 {
  if (!def || def.category !== 'equipment') return 0;
  if (def.v12GearResonanceTier === 1 || def.v12GearResonanceTier === 2 || def.v12GearResonanceTier === 3) {
    return def.v12GearResonanceTier;
  }
  const bs = def.baseStats;
  if (def.modId === 'perfect_zhetian' && (def.reqRealmIndex ?? 0) >= 29 && bs) {
    const maxMag = Math.max(bs.atk ?? 0, bs.def ?? 0, (bs.maxHp ?? 0) * 0.1);
    if (maxMag >= 4.0e23) return 3;
    if (maxMag >= 6.0e22) return 2;
    if (maxMag >= 1.0e22) return 1;
  }
  return 0;
}

/**
 * B2-03: M_gear strictly computed from real equipped gear, enhancement maturity, rarity refinement,
 * affix completeness, and offensive/defensive/accessory slot coverage. Bounded [1.0, 12.5].
 * Hardened (H04): verifies def.slot compatibility (including ring1..6) and individual affix validity.
 */
export function evaluateV12GearMultiplier(state: GameState): V12GearMultiplierResult {
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !state.volume12?.enteredAt) {
    return { mGear: 1.0, contributingSlots: 0, balancedRoleBonus: 0 };
  }

  let totalWeightedScore = 0;
  let contributingSlots = 0;
  let hasWeapon = false;
  let hasCoreArmor = false;
  let hasAccessoryOrBoots = false;

  for (const [slotKey, eq] of Object.entries(state.equipment)) {
    if (!eq) continue;
    const def = ITEMS[eq.itemId];
    if (!def || def.category !== 'equipment') continue;
    if (!isV12GearSlotCompatible(def.slot, slotKey)) continue;
    if (def.modId && !isModEnabled(state, def.modId)) continue;

    const v12Tier = resolveItemV12GearTier(def);
    const reqRealm = def.reqRealmIndex ?? 0;

    let baseSlotWeight = 0;
    if (v12Tier === 3) {
      baseSlotWeight = 2.8;
    } else if (v12Tier === 2) {
      baseSlotWeight = 1.7;
    } else if (v12Tier === 1) {
      baseSlotWeight = 0.95;
    } else if (reqRealm >= 28) {
      baseSlotWeight = 0.25;
    } else if (reqRealm >= 25) {
      baseSlotWeight = 0.12;
    }

    if (baseSlotWeight <= 0) continue;

    const enhLevel = Math.max(0, Math.min(20, Number(eq.enhanceLevel) || 0));
    const enhMaturity = Math.min(1.0, 0.35 + enhLevel * 0.0435);
    const rarityMult = RARITY_META[eq.rarity]?.statMult ?? 1.0;
    const rarityMaturity = Math.max(0.25, Math.min(1.0, rarityMult / 2.8));
    const affixCount = countValidEquipmentAffixes(eq.affixes);
    const affixMaturity = 0.65 + (affixCount / 4) * 0.35;

    totalWeightedScore += baseSlotWeight * enhMaturity * rarityMaturity * affixMaturity;
    contributingSlots += 1;

    if (slotKey === 'weapon') hasWeapon = true;
    else if (slotKey === 'top' || slotKey === 'cloak' || slotKey === 'bottom' || slotKey === 'helmet') {
      hasCoreArmor = true;
    } else {
      hasAccessoryOrBoots = true;
    }
  }

  let balancedRoleBonus = 0;
  if (hasWeapon && hasCoreArmor) balancedRoleBonus += 0.65;
  if (hasWeapon && hasAccessoryOrBoots) balancedRoleBonus += 0.45;
  if (hasCoreArmor && hasAccessoryOrBoots) balancedRoleBonus += 0.40;

  const raw = 1.0 + totalWeightedScore + balancedRoleBonus;
  const mGear = Math.min(
    VOLUME12_R29_MULTIPLIER_CEILINGS.M_GEAR_MAX,
    Math.max(1.0, Number(raw.toFixed(4)))
  );
  return { mGear, contributingSlots, balancedRoleBonus };
}

/**
 * B2-04 & H02/H03: M_sys strictly computed from verified Volume 12 internal systems:
 * - tenFiendsDefeated intersected against VOLUME12_TEN_FIEND_IDS
 * - sageMarks intersected against VOLUME12_SAGE_MARK_LABELS
 * - anlanState corroborated by plotFlags / defeatedBosses (fail-closed)
 * Additive internal ceiling: 1.0 + (0.12 + 0.15 + 0.11 + 0.12 + 0.12) = 1.62.
 */
export function evaluateV12SysMultiplier(state: GameState): V12SysMultiplierResult {
  const empty = {
    mSys: 1.0,
    components: { channels: 0, tenFiends: 0, anlan: 0, sageMarks: 0, daoTrace: 0 },
  };
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !state.volume12?.enteredAt) {
    return empty;
  }
  const v12 = state.volume12;

  const channelCount =
    (v12.completedChannels.soulRiver ? 1 : 0) +
    (v12.completedChannels.emperorTomb ? 1 : 0) +
    (v12.completedChannels.fourPoles ? 1 : 0);
  const channels = Number((channelCount * 0.04).toFixed(4)); // max 0.12

  const tenFiendsCount = Math.min(10, sanitizeValidV12TenFiendIds(v12.tenFiendsDefeated).length);
  const tenFiends = Number((tenFiendsCount * 0.015).toFixed(4)); // max 0.15

  const verifiedAnlan = resolveVerifiedV12AnlanState(v12.anlanState, {
    plotFlags: state.lore?.plotFlags,
    defeatedBosses: state.defeatedBosses,
  });
  const anlan = Number(
    (
      (verifiedAnlan.xiandiDefeated ? 0.03 : 0) +
      (verifiedAnlan.jidaoDefeated ? 0.04 : 0) +
      (verifiedAnlan.altarProtectorCleared ? 0.04 : 0)
    ).toFixed(4)
  ); // max 0.11

  const sageMarkCount = Math.min(6, sanitizeValidV12SageMarks(v12.sageMarks).length);
  const sageMarks = Number((sageMarkCount * 0.02).toFixed(4)); // max 0.12

  const safeTrace = Math.max(0, Math.min(VOLUME12_DAO_TRACE_MAX, Number(v12.daoTraceInsight) || 0));
  const daoTrace = Number(((safeTrace / VOLUME12_DAO_TRACE_MAX) * 0.12).toFixed(4)); // max 0.12

  const additive = channels + tenFiends + anlan + sageMarks + daoTrace;
  const mSys = Math.min(
    VOLUME12_R29_MULTIPLIER_CEILINGS.M_SYS_MAX,
    Math.max(1.0, Number((1.0 + additive).toFixed(4)))
  );

  return {
    mSys,
    components: { channels, tenFiends, anlan, sageMarks, daoTrace },
  };
}

export function evaluateV12PanelMultipliers(state: GameState): V12PanelMultiplierEvaluation {
  const { stageDef, xiandiSubStage, jidaoSubStage } = resolveV12CanonicalStageDef(state);
  const active = Boolean(
    isModEnabled(state, 'perfect_zhetian') &&
      state.realmIndex === 29 &&
      state.volume12?.enteredAt != null
  );
  if (!active) {
    return {
      active: false,
      mRealm: 1.0,
      mGear: 1.0,
      mSys: 1.0,
      mPanel: 1.0,
      stageDef,
      xiandiSubStage,
      jidaoSubStage,
    };
  }
  const mRealm = evaluateV12RealmMultiplier(state);
  const { mGear } = evaluateV12GearMultiplier(state);
  const { mSys } = evaluateV12SysMultiplier(state);
  const rawPanel = mRealm * mGear * mSys;
  const mPanel = Math.min(
    VOLUME12_R29_MULTIPLIER_CEILINGS.M_PANEL_MAX,
    Math.max(1.0, Number(rawPanel.toFixed(4)))
  );
  return {
    active: true,
    mRealm,
    mGear,
    mSys,
    mPanel,
    stageDef,
    xiandiSubStage,
    jidaoSubStage,
  };
}

/**
 * B2-06: Shared Combat Mechanism Coefficient η_mech (applied ONLY in combat settlement layers,
 * NEVER injected into computeDerivedStats static panel, NEVER affects R00-R28).
 * Strictly bounded [0.55, 1.20] offense and [0.80, 1.15] defenseTaken to prevent unbounded inflation
 * and avoid duplicating crit, armorPen, dmgReduction, or V11 weirdDmgBonus.
 */
export function evaluateV12CombatMechFactor(
  state: GameState,
  monster: MonsterDefinition | undefined
): V12CombatMechFactorResult {
  if (
    !monster?.isV12PlateauEntity ||
    state.realmIndex < 29 ||
    !isModEnabled(state, 'perfect_zhetian') ||
    !state.volume12?.enteredAt
  ) {
    return {
      active: false,
      offenseMult: 1.0,
      defenseTakenMult: 1.0,
      reasonTag: 'non_v12',
    };
  }

  const v12 = state.volume12;
  const { stageDef } = resolveV12CanonicalStageDef(state);
  const isAncestor = (VOLUME12_ANCESTOR_BOSS_IDS as readonly string[]).includes(monster.id);
  const isCoreOrAltarBoss =
    monster.id === 'v12_boss_core_palace_emperor' ||
    monster.id === 'v12_boss_anlan_altar_protector' ||
    monster.id === 'v12_boss_plateau_consciousness';

  // Determine encounter mechanism tier expectation (0..11) without double-counting combat stats
  let targetOrder = 0;
  if (monster.id === 'v12_boss_plateau_consciousness') {
    targetOrder = 11;
  } else if (isAncestor) {
    targetOrder = 10;
  } else if (isCoreOrAltarBoss) {
    targetOrder = 8;
  } else if (monster.level >= 340) {
    targetOrder = 5;
  } else if (monster.level >= 325) {
    targetOrder = 2;
  }

  const orderDelta = stageDef.order - targetOrder;
  let offenseMult = 1.0;
  let defenseTakenMult = 1.0;
  let reasonTag = '机制平衡';

  if (orderDelta >= 0) {
    offenseMult = Math.min(1.2, 1.0 + orderDelta * 0.04);
    defenseTakenMult = Math.max(0.84, 1.0 - orderDelta * 0.025);
    reasonTag = '祭道机制适应';
  } else {
    const gap = Math.min(6, Math.abs(orderDelta));
    offenseMult = Math.max(0.55, 1.0 - gap * 0.065);
    defenseTakenMult = Math.min(1.15, 1.0 + gap * 0.025);
    reasonTag = '高原机制压制';
  }

  // Ancestor revival mechanism / interference mitigation (controlled bounded shift, max +0.10 offense)
  if ((isAncestor || monster.id === 'v12_boss_plateau_consciousness') && v12.primordialResearch.revivalMechanismCracked) {
    offenseMult = Math.min(1.2, offenseMult + 0.08);
    defenseTakenMult = Math.max(0.8, defenseTakenMult - 0.04);
  }
  if (sanitizeValidV12SageMarks(v12.sageMarks).length >= 3) {
    offenseMult = Math.min(1.2, offenseMult + 0.03);
  }

  return {
    active: true,
    offenseMult: Number(Math.max(0.55, Math.min(1.2, offenseMult)).toFixed(4)),
    defenseTakenMult: Number(Math.max(0.8, Math.min(1.15, defenseTakenMult)).toFixed(4)),
    reasonTag,
  };
}

/**
 * B2-07: Single authoritative UI realm display resolver across Sidebar, Overview, Cultivation & Volume12View.
 * Preserves R00-R28 untouched and switches R29 to formal V12 internal stage labels once entered.
 */
export function getEffectiveRealmDisplay(state: GameState): EffectiveRealmDisplayInfo {
  const baseRealm = getDisplayRealm(state, state.realmIndex);
  if (
    state.realmIndex !== 29 ||
    !isModEnabled(state, 'perfect_zhetian') ||
    !state.volume12?.enteredAt
  ) {
    return {
      fullName: baseRealm.fullName,
      majorName: baseRealm.majorName,
      stageLabel: baseRealm.subName || baseRealm.fullName,
      isR29V12Active: false,
    };
  }

  const { stageDef, xiandiSubStage } = resolveV12CanonicalStageDef(state);
  if (stageDef.id === 'r29_xiandi_internal') {
    const subCfg =
      VOLUME12_XIANDI_INTERNAL_SUBSTAGES.find((s) => s.id === xiandiSubStage) ??
      VOLUME12_XIANDI_INTERNAL_SUBSTAGES[0];
    return {
      fullName: `仙帝境 · ${subCfg.label}`,
      majorName: '仙帝境',
      stageLabel: subCfg.label,
      subStageLabel: subCfg.label,
      isR29V12Active: true,
    };
  }

  return {
    fullName: stageDef.label,
    majorName: stageDef.phaseCategory === 'jidao' ? '祭道境' : '半步祭道',
    stageLabel: stageDef.label,
    isR29V12Active: true,
  };
}
