import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from '../data/explorationData';
import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { REALMS } from '../data/realms';
import { TALENTS } from '../data/talentsData';
import { QUESTS, TECHNIQUES } from '../data/techniques';
import { HISTORICAL_CLUE_MAP } from '../data/worldLore';
import {
  getIntraRealmMapGradient,
  getRealmBenchmark,
  REALM_BALANCE_BENCHMARKS,
  SPECIAL_BOSS_CALIBRATION_TABLE,
} from '../data/globalBalanceData';
import { ASCENSION_CHAIN_EQUIPMENT } from '../data/ascensionGearChainData';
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

const NODE_BY_ID = new Map(EXPLORATION_NODES.map((n) => [n.id, n]));
const PUZZLE_BY_ID = new Map(Object.values(EXPLORATION_PUZZLES).map((p) => [p.id, p]));
const QUEST_BY_ID = new Map(QUESTS.map((q) => [q.id, q]));

const TECHNIQUE_REAL_MIN_REALM: Record<string, number> = {
  tech_basic_qi: 0,
  tech_basic_fist: 0,
  tech_qingfeng_sword: 1,
  tech_iron_palm: 1,
  tech_cloud_step: 1,
  tech_crimson_qi: 2,
  tech_five_elements: 13,
  tech_kunpeng_swift_step: 18,
  tech_kunpeng_yinyang_wing: 18,
  tech_kunpeng_art: 19,
  tech_willow_method: 24,
  tech_six_reincarnation: 26,
  tech_wushi_scripture: 27,
  tech_swallow_heaven: 27,
  tech_immortal_sutra: 29,
  tech_eternal_immortality: 29,
  tech_tahua_free_method: 29,
};

function getTechniqueEffectiveMinRealm(techId: string): number {
  if (TECHNIQUE_REAL_MIN_REALM[techId] !== undefined) {
    return TECHNIQUE_REAL_MIN_REALM[techId];
  }
  if (techId.startsWith('tech_v4_')) return 19;
  if (techId.startsWith('tech_v5_')) return 20;
  if (techId.startsWith('tech_v6_')) return 21;
  if (techId.startsWith('tech_v7_')) return 22;
  if (techId.startsWith('tech_v8_')) return 23;
  if (techId.startsWith('tech_v9_')) return 24;
  if (techId.startsWith('tech_v10_')) return 25;
  if (techId.startsWith('tech_v12_')) return 29;
  return 13;
}

const questRealmCache = new Map<string, number>();
function getQuestEffectiveMinRealm(questId: string, visited = new Set<string>()): number {
  if (questRealmCache.has(questId)) return questRealmCache.get(questId)!;
  if (visited.has(questId)) return 0;
  visited.add(questId);
  const q = QUEST_BY_ID.get(questId);
  if (!q) return 0;
  let req = 0;
  if (q.prereqQuestId) {
    req = Math.max(req, getQuestEffectiveMinRealm(q.prereqQuestId, visited));
  }
  for (const obj of q.objectives) {
    if (obj.type === 'realm') req = Math.max(req, Number(obj.targetId) || 0);
    if (obj.type === 'boss' && MONSTERS[obj.targetId]) {
      req = Math.max(req, MAPS[MONSTERS[obj.targetId].mapId]?.unlockCondition?.minRealmIndex ?? 0);
    }
    if (obj.type === 'explore') {
      const n = NODE_BY_ID.get(obj.targetId);
      if (n) {
        req = Math.max(req, n.minRealmIndex ?? (MAPS[n.mapId]?.unlockCondition?.minRealmIndex ?? 0));
      }
    }
  }
  questRealmCache.set(questId, req);
  return req;
}

let flagMinRealmMap: Map<string, number> | null = null;
function getFlagMinRealm(flag: string): number | undefined {
  if (!flagMinRealmMap) {
    flagMinRealmMap = new Map<string, number>();
    for (const q of QUESTS) {
      const qr = getQuestEffectiveMinRealm(q.id);
      for (const fl of q.rewards.plotFlags ?? []) {
        flagMinRealmMap.set(fl, Math.min(flagMinRealmMap.get(fl) ?? 99, qr));
      }
    }
    for (const m of Object.values(MONSTERS)) {
      const mr = MAPS[m.mapId]?.unlockCondition?.minRealmIndex ?? 0;
      for (const fl of m.onDefeatPlotFlags ?? []) {
        flagMinRealmMap.set(fl, Math.min(flagMinRealmMap.get(fl) ?? 99, mr));
      }
    }
  }
  return flagMinRealmMap.get(flag);
}

const SPECIAL_BOSS_REALM_MAP = new Map(
  SPECIAL_BOSS_CALIBRATION_TABLE.map((spec) => [spec.id, spec.realmIndex])
);

function getMonsterEffectiveRealm(monsterId: string): number {
  const specRealm = SPECIAL_BOSS_REALM_MAP.get(monsterId);
  const m = MONSTERS[monsterId];
  const mapRealm = m ? (MAPS[m.mapId]?.unlockCondition?.minRealmIndex ?? 0) : 0;
  return Math.max(mapRealm, specRealm ?? 0);
}

const talentMinRealmCache = new Map<string, number>();
export function getTalentEffectiveMinRealm(talentId: string, visiting = new Set<string>()): number {
  if (talentMinRealmCache.has(talentId)) return talentMinRealmCache.get(talentId)!;
  if (visiting.has(talentId)) return 0;
  visiting.add(talentId);

  const t = TALENTS[talentId];
  if (!t) return 99;
  let req = t.minRealmIndex ?? 0;

  if (t.prereqTalentId) {
    req = Math.max(req, getTalentEffectiveMinRealm(t.prereqTalentId, visiting));
  }
  if (t.obtainMode === 'boss_drop' && t.dropBossId && MONSTERS[t.dropBossId]) {
    req = Math.max(req, getMonsterEffectiveRealm(t.dropBossId));
  }
  const g = t.unlockGate;
  if (g) {
    for (const qid of g.requiredQuests ?? []) {
      req = Math.max(req, getQuestEffectiveMinRealm(qid));
    }
    for (const bid of g.requiredDefeatedBosses ?? []) {
      if (MONSTERS[bid] || SPECIAL_BOSS_REALM_MAP.has(bid)) {
        req = Math.max(req, getMonsterEffectiveRealm(bid));
      }
    }
    for (const mid of g.requiredMapAllExploration ?? []) {
      const m = MAPS[mid];
      if (m) req = Math.max(req, m.unlockCondition?.minRealmIndex ?? 0);
    }
    for (const nid of g.requiredExplorationNodes ?? []) {
      const n = NODE_BY_ID.get(nid);
      if (n) req = Math.max(req, n.minRealmIndex ?? (MAPS[n.mapId]?.unlockCondition?.minRealmIndex ?? 0));
    }
    for (const pid of g.requiredPuzzles ?? []) {
      const p = PUZZLE_BY_ID.get(pid);
      if (p) req = Math.max(req, MAPS[p.mapId]?.unlockCondition?.minRealmIndex ?? 0);
    }
    for (const cid of g.requiredClues ?? []) {
      const c = HISTORICAL_CLUE_MAP[cid];
      if (c) req = Math.max(req, c.minRealmIndex ?? 0);
    }
    for (const fl of g.requiredPlotFlags ?? []) {
      const flRealm = getFlagMinRealm(fl);
      if (flRealm !== undefined) req = Math.max(req, flRealm);
    }
    for (const rm of g.requiredMonsterKills ?? []) {
      if (MONSTERS[rm.monsterId] || SPECIAL_BOSS_REALM_MAP.has(rm.monsterId)) {
        req = Math.max(req, getMonsterEffectiveRealm(rm.monsterId));
      }
    }
    if (g.requiredBossCategoryKills) {
      for (const cat of Object.keys(g.requiredBossCategoryKills)) {
        if (cat === 'xianzun') req = Math.max(req, 26);
        if (cat === 'xianwang') req = Math.max(req, 27);
        if (cat === 'quasidi') req = Math.max(req, 28);
        if (cat === 'xiandi' || cat === 'jidao' || cat === 'beyond_jidao') req = Math.max(req, 29);
      }
    }
    if (g.requiredSkills) {
      for (const skLv of Object.values(g.requiredSkills)) {
        if (skLv && skLv > 10) {
          req = Math.max(req, Math.min(25, Math.ceil((skLv - 10) / 5)));
        }
      }
    }
    if (g.requiredTechniqueLevel && g.requiredTechniqueLevel.minLevel > 10) {
      req = Math.max(req, Math.min(25, Math.ceil((g.requiredTechniqueLevel.minLevel - 10) / 5)));
    }
  }

  talentMinRealmCache.set(talentId, req);
  return req;
}

function talentRequiresBossAtOrAboveRealm(
  talentId: string,
  minBossRealm: number,
  visiting = new Set<string>()
): boolean {
  if (visiting.has(talentId)) return false;
  visiting.add(talentId);
  const t = TALENTS[talentId];
  if (!t) return false;
  if (t.prereqTalentId && talentRequiresBossAtOrAboveRealm(t.prereqTalentId, minBossRealm, visiting)) {
    return true;
  }
  if (t.obtainMode === 'boss_drop' && t.dropBossId && getMonsterEffectiveRealm(t.dropBossId) >= minBossRealm) {
    return true;
  }
  for (const bid of t.unlockGate?.requiredDefeatedBosses ?? []) {
    if (getMonsterEffectiveRealm(bid) >= minBossRealm) return true;
  }
  return false;
}

const itemMinRealmCache = new Map<string, number>();
export function getItemEffectiveMinRealm(item: ItemDefinition): number {
  if (itemMinRealmCache.has(item.id)) return itemMinRealmCache.get(item.id)!;
  let req = item.reqRealmIndex ?? 0;
  const droppingMobs = Object.values(MONSTERS).filter((m) =>
    m.drops?.some((d) => d.itemId === item.id)
  );
  if (droppingMobs.length > 0) {
    const minSourceRealm = Math.min(
      ...droppingMobs.map((m) => getMonsterEffectiveRealm(m.id))
    );
    req = Math.max(req, minSourceRealm);
  }
  itemMinRealmCache.set(item.id, req);
  return req;
}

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
 * Builds an isolated, read-only benchmark GameState for realm `r` (0..29):
 * - Level = 1 + 10 * r
 * - Skills at Lv.99 (standard benchmark ceiling)
 * - Best available equipment per slot with effective source/equip realm <= r at innate rarity & enhanceLevel = 0
 * - Techniques unlocked at or before realm `r` at maxLevel (100), equipping the highest-value slots up to realm limit
 * - Talents whose real `minRealmIndex`, `prereqTalentId`, `boss_drop` & `unlockGate` are reachable by realm `r`
 * - Excludes temporary combat buffs, titles, & beyondDaoBonuses
 * - `mode: 'theoretical'` preserves the legacy ungated audit snapshot for comparison only.
 */
export function buildBenchmarkPlayerStateForRealm(
  realmIndex: number,
  options: { modEnabled: boolean; mode?: 'reachable' | 'theoretical'; excludeCurrentRealmBosses?: boolean }
): GameState {
  const r = Math.max(0, Math.min(REALMS.length - 1, Math.floor(realmIndex)));
  const enforceRealGates = (options.mode ?? 'reachable') === 'reachable';
  const excludeCurrentBosses = Boolean(options.excludeCurrentRealmBosses);
  const state = createInitialGameState(`audit_R${String(r).padStart(2, '0')}`, { now: 1_700_000_000_000 });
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

  // Best available equipment per slot with effective realm <= r at innate rarity & enhanceLevel = 0
  state.equipment = {};
  const availableItems = Object.values(ITEMS).filter(
    (it) =>
      it.category === 'equipment' &&
      it.slot &&
      !ASCENSION_CHAIN_EQUIPMENT[it.id] &&
      (enforceRealGates ? getItemEffectiveMinRealm(it) <= r : (it.reqRealmIndex ?? 0) <= r) &&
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

  // Unlock eligible techniques for realm <= r at maxLevel, equip top slots
  const techList = Object.values(TECHNIQUES).filter(
    (t) =>
      (!t.modId || options.modEnabled) &&
      (t.stage === 'mortal' || state.stage === 'immortal') &&
      (!enforceRealGates || getTechniqueEffectiveMinRealm(t.id) <= r)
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

  // Recursively unlock eligible talents for realm <= r at 100% comprehension
  state.talents = { entries: {} };
  const eligibleTalents = Object.values(TALENTS).filter(
    (t) =>
      (!t.modId || options.modEnabled) &&
      (enforceRealGates ? getTalentEffectiveMinRealm(t.id) <= r : (t.minRealmIndex ?? 0) <= r) &&
      (!excludeCurrentBosses || !talentRequiresBossAtOrAboveRealm(t.id, r))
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
  mode?: 'reachable' | 'theoretical';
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
  const probeState = createInitialGameState('monster_audit', { now: 1_700_000_000_000 });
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
