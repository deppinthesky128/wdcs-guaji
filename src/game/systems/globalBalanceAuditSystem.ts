import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { REALMS } from '../data/realms';
import { TALENTS } from '../data/talentsData';
import { TECHNIQUES } from '../data/techniques';
import {
  getIntraRealmMapGradient,
  getRealmBenchmark,
  REALM_BALANCE_BENCHMARKS,
  SPECIAL_BOSS_CALIBRATION_TABLE,
} from '../data/globalBalanceData';
import { EquipmentSlot, GameState, ItemDefinition } from '../types';
import { toggleModPack } from './characterAppearanceSystem';
import { getDisplayMonster } from './modSystem';
import { createInitialGameState } from './saveSystem';
import { computeDerivedStats, getUnlockedRingCount, getUnlockedTechniqueSlots } from './statsSystem';

const ALL_EQUIP_SLOTS: EquipmentSlot[] = [
  'weapon',
  'helmet',
  'top',
  'bottom',
  'shoes',
  'cloak',
  'shoulder',
  'gloves',
  'belt',
  'necklace',
  'earring',
  'eyewear',
  'medal',
  'ring1',
  'ring2',
  'ring3',
  'ring4',
  'ring5',
  'ring6',
];

export interface RealmPlayerPanelAuditEntry {
  realmIndex: number;
  realmName: string;
  level: number;
  atk: number;
  def: number;
  maxHp: number;
  maxQi: number;
  critRate: number;
  critDmg: number;
  hitRate: number;
  dodgeRate: number;
  attackSpeed: number;
  armorPen: number;
  dmgReduction: number;
  expectedDps1X: number;
  benchmarkUnit1X: number;
  unlockedTalentCount: number;
  equippedSlotsCount: number;
}

function scoreEquipmentForAudit(item: ItemDefinition): number {
  const b = item.baseStats;
  if (!b) return 0;
  return (
    (b.atk ?? 0) * 3.5 +
    (b.def ?? 0) * 2.2 +
    (b.maxHp ?? 0) * 0.25 +
    (b.maxQi ?? 0) * 0.15 +
    (b.swordQiDmg ?? 0) * 2.0
  );
}

/**
 * Builds an isolated, read-only benchmark GameState for realm `r` (0..29) strictly matching Section 4:
 * - Level = 1 + 10 * r
 * - All unlocked skills at Lv.99
 * - Best available equipment per slot with `reqRealmIndex <= r` at innate rarity & enhanceLevel = 0
 * - All unlocked techniques at maxLevel (100), equipping the highest-value slots up to realm limit
 * - Recursively unlocked eligible talents at 100% comprehension (no Mod talents if modEnabled=false)
 * - Excludes temporary combat buffs & beyondDaoBonuses
 */
export function buildBenchmarkPlayerStateForRealm(
  realmIndex: number,
  options: { modEnabled: boolean }
): GameState {
  const r = Math.max(0, Math.min(REALMS.length - 1, Math.floor(realmIndex)));
  const state = createInitialGameState(`audit_R${String(r).padStart(2, '0')}`, 1_700_000_000_000);
  if (options.modEnabled) {
    toggleModPack(state, 'perfect_zhetian', true);
  }
  state.realmIndex = r;
  state.level = 1 + 10 * r;
  state.stage = r >= 13 ? 'immortal' : 'mortal';
  state.spiritRoot.awakened = r >= 13;
  if (state.spiritRoot.awakened) {
    state.spiritRoot.roots = [{ element: 'metal', quality: 'heavenly', purity: 100 }];
  }

  // Attribute baseline scaling smoothly with realm level progression (no cheat beyond level points)
  const attrPerStat = 5 + r * 20;
  state.baseAttributes = {
    strength: attrPerStat,
    constitution: attrPerStat,
    agility: attrPerStat,
    boneRoot: attrPerStat,
    comprehension: attrPerStat,
  };

  // All skills at Lv.99 (standard benchmark ceiling)
  for (const sk of Object.values(state.skills)) {
    sk.level = 99;
    sk.xp = 0;
  }

  // Best available equipment per slot with reqRealmIndex <= r at innate rarity & enhanceLevel = 0
  state.equipment = {};
  const availableItems = Object.values(ITEMS).filter(
    (it) =>
      it.category === 'equipment' &&
      it.slot &&
      (it.reqRealmIndex ?? 0) <= r &&
      (!it.modId || options.modEnabled)
  );
  const unlockedRings = getUnlockedRingCount(r);
  for (const slot of ALL_EQUIP_SLOTS) {
    if (slot === 'ring3' && unlockedRings < 3) continue;
    if (slot === 'ring4' && unlockedRings < 4) continue;
    if (slot === 'ring5' && unlockedRings < 5) continue;
    if (slot === 'ring6' && unlockedRings < 6) continue;
    const candidates = availableItems.filter((it) => it.slot === slot);
    if (candidates.length === 0) continue;
    candidates.sort((a, b) => scoreEquipmentForAudit(b) - scoreEquipmentForAudit(a));
    const best = candidates[0];
    state.equipment[slot] = {
      uid: `audit_${slot}_${best.id}`,
      itemId: best.id,
      quantity: 1,
      rarity: best.rarity,
      enhanceLevel: 0,
      locked: false,
    };
  }

  // Unlock all eligible techniques at maxLevel, equip top slots
  const techList = Object.values(TECHNIQUES).filter(
    (t) =>
      (!t.modId || options.modEnabled) &&
      (t.stage === 'mortal' || state.stage === 'immortal')
  );
  const maxTechSlots = getUnlockedTechniqueSlots(r);
  techList.sort((a, b) => {
    const sa = (a.passivePerLevel?.atk ?? 0) * a.maxLevel + (a.activeSkill?.dmgMultiplier ?? 0) * 10;
    const sb = (b.passivePerLevel?.atk ?? 0) * b.maxLevel + (b.activeSkill?.dmgMultiplier ?? 0) * 10;
    return sb - sa;
  });
  state.techniques = {};
  techList.forEach((t, idx) => {
    state.techniques[t.id] = {
      id: t.id,
      level: t.maxLevel,
      proficiency: 0,
      equipped: idx < maxTechSlots,
    };
  });

  // Recursively unlock all eligible talents for realm <= r at 100% comprehension
  state.talents = { entries: {} };
  const eligibleTalents = Object.values(TALENTS).filter(
    (t) => (!t.modId || options.modEnabled) && (t.minRealmIndex ?? 0) <= r
  );
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const t of eligibleTalents) {
      if (state.talents.entries[t.id]?.unlocked) continue;
      const prereqsMet = !t.prereqTalentId || Boolean(state.talents.entries[t.prereqTalentId]?.unlocked);
      if (prereqsMet) {
        state.talents.entries[t.id] = {
          id: t.id,
          unlocked: true,
          active: true,
          comprehension: 100,
          unlockedAt: 1_700_000_000_000,
        };
        progressed = true;
      }
    }
  }

  // Strictly exclude temporary buffs, titles, and beyondDaoBonuses
  state.combatBuild.activeBuffs = [];
  state.combatBuild.unlockedTitles = [];
  state.combatBuild.activeTitle = null;
  state.beyondDaoBonuses = {
    atkPct: 0,
    defPct: 0,
    maxHpPct: 0,
    maxQiPct: 0,
    critDmgPct: 0,
    hitRatePct: 0,
    dodgeRatePct: 0,
  };

  return state;
}

/**
 * Read-only 30-realm player panel audit (R00-R29) using real game data & formulas.
 */
export function auditAll30RealmPlayerPanels(options: {
  modEnabled: boolean;
}): RealmPlayerPanelAuditEntry[] {
  const results: RealmPlayerPanelAuditEntry[] = [];
  for (let r = 0; r < REALMS.length; r++) {
    const s = buildBenchmarkPlayerStateForRealm(r, options);
    const st = computeDerivedStats(s);
    const bench = getRealmBenchmark(r);
    const expectedCritMult = 1 + st.critRate * Math.max(0, st.critDmg - 1);
    const expectedDps1X = Math.round(
      (st.atk + st.swordQiDmg * 0.4) *
        st.attackSpeed *
        expectedCritMult *
        (1 + st.comboRate * 0.55)
    );
    results.push({
      realmIndex: r,
      realmName: REALMS[r].fullName,
      level: s.level,
      atk: st.atk,
      def: st.def,
      maxHp: st.maxHp,
      maxQi: st.maxQi,
      critRate: st.critRate,
      critDmg: st.critDmg,
      hitRate: st.hitRate,
      dodgeRate: st.dodgeRate,
      attackSpeed: st.attackSpeed,
      armorPen: st.armorPen,
      dmgReduction: st.dmgReduction,
      expectedDps1X,
      benchmarkUnit1X: bench.unit1X,
      unlockedTalentCount: Object.keys(s.talents.entries).length,
      equippedSlotsCount: Object.keys(s.equipment).length,
    });
  }
  return results;
}

export interface MonsterCalibrationAuditRow {
  monsterId: string;
  name: string;
  mapId: string;
  realmIndex: number;
  tier: string;
  gradientFactor: number;
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  ignoreDefRate: number;
  ignoreDodgeRate: number;
  critDmgReduction: number;
  isV11: boolean;
  isSpecialBoss: boolean;
}

/**
 * Read-only audit of all monsters resolved through `getDisplayMonster` under Vanilla or Mod-ON mode.
 */
export function auditAllMonstersInMode(modEnabled: boolean): MonsterCalibrationAuditRow[] {
  const probeState = createInitialGameState('monster_audit', 1_700_000_000_000);
  if (modEnabled) {
    toggleModPack(probeState, 'perfect_zhetian', true);
  }
  const rows: MonsterCalibrationAuditRow[] = [];
  for (const base of Object.values(MONSTERS)) {
    if (base.modId && !modEnabled) continue;
    const resolved = getDisplayMonster(probeState, base.id) ?? base;
    const map = MAPS[base.mapId];
    const realmIndex = Math.max(0, Math.min(29, map?.unlockCondition?.minRealmIndex ?? 0));
    const grad = getIntraRealmMapGradient(base.mapId, MAPS).factor;
    rows.push({
      monsterId: resolved.id,
      name: resolved.name,
      mapId: resolved.mapId,
      realmIndex,
      tier: resolved.tier,
      gradientFactor: grad,
      hp: resolved.hp,
      atk: resolved.atk,
      def: resolved.def,
      attackSpeed: resolved.attackSpeed,
      ignoreDefRate: resolved.ignoreDefRate ?? 0,
      ignoreDodgeRate: resolved.ignoreDodgeRate ?? 0,
      critDmgReduction: resolved.critDmgReduction ?? 0,
      isV11: Boolean(resolved.isV11WeirdEntity),
      isSpecialBoss: Boolean(resolved.isSpecialBoss),
    });
  }
  return rows;
}

/**
 * Verifies all 30 realm benchmark 2X : 5X : 50X ratios & 14 special boss statuses.
 */
export function auditBenchmarkRatiosAndSpecialBosses(): {
  realmCount: number;
  maxNormalToEliteRatioErr: number;
  maxNormalToBossRatioErr: number;
  specialBossesApplied: number;
  specialBossesPreservedV11: number;
} {
  let maxNormalToEliteRatioErr = 0;
  let maxNormalToBossRatioErr = 0;
  for (const b of REALM_BALANCE_BENCHMARKS) {
    const rElite = b.elite.hp / b.normal.hp; // target 2.5
    const rBoss = b.boss.hp / b.normal.hp;   // target 25.0
    maxNormalToEliteRatioErr = Math.max(maxNormalToEliteRatioErr, Math.abs(rElite - 2.5) / 2.5);
    maxNormalToBossRatioErr = Math.max(maxNormalToBossRatioErr, Math.abs(rBoss - 25.0) / 25.0);
  }
  const specialBossesApplied = SPECIAL_BOSS_CALIBRATION_TABLE.filter(
    (s) => s.status === 'applied'
  ).length;
  const specialBossesPreservedV11 = SPECIAL_BOSS_CALIBRATION_TABLE.filter(
    (s) => s.status === 'preserved_v11_r2_conflict'
  ).length;
  return {
    realmCount: REALM_BALANCE_BENCHMARKS.length,
    maxNormalToEliteRatioErr,
    maxNormalToBossRatioErr,
    specialBossesApplied,
    specialBossesPreservedV11,
  };
}
