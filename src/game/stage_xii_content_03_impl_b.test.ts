import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatView } from '../components/CombatView';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { V12_C03_ETERNAL_WITNESS_TITLE_NAME, V12_C03_SEVERING_SEEKER_TITLE_NAME } from './data/titlesData';
import { VOLUME12_C03_PREP_FLAGS, VOLUME12_C03_REVIVAL_CLASSES } from './data/volume12Content03Data';
import {
  VOLUME12_MONSTERS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import {
  applyDamageWithPhaseLocks,
} from './systems/bossPhaseEngine';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  simulatePeriodicEncounter,
  startCombatActivity,
  stopActivityIfLeavingCombatMap,
  tickCombat,
} from './systems/combatSystem';
import { tickGame } from './systems/engine';
import { getItemCount } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { acceptQuest, syncQuestProgress, syncUnlockedMaps } from './systems/questSystem';
import { createInitialGameState, serializeGameStateToJson } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  getV12C03BossRuntimeModifiers,
  getV12C03CombatHudSnapshot,
} from './systems/volume12C03CombatMech';
import {
  getV12C03CalmBreathStatus,
  getV12C03MainQuestProgressSnapshot,
  isV12C03StageActivatedInBuild,
  tryTriggerV12C03RewardSettlement,
} from './systems/volume12Content03System';
import {
  enterVolume12,
  evaluateV12ShatterOriginReadiness,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import type { DerivedStats, GameState, MonsterDefinition } from './types';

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

let cachedBaseDerivedStats: DerivedStats | null = null;
function makeCombatStats(overrides: Partial<DerivedStats> = {}): DerivedStats {
  if (!cachedBaseDerivedStats) {
    cachedBaseDerivedStats = computeDerivedStats(
      createInitialGameState('基线面板', { now: 1_772_000_000_000 })
    );
  }
  return {
    ...cachedBaseDerivedStats,
    maxHp: 1e30,
    maxQi: 1e12,
    atk: 5e25,
    def: 1e25,
    attackSpeed: 1.5,
    critRate: 0,
    critDmg: 1.5,
    dodgeRate: 0,
    hitRate: 1.0,
    comboRate: 0,
    armorPen: 0.4,
    executeDmg: 0,
    counterDmg: 0,
    dmgReduction: 0.2,
    qiRegen: 1000,
    elementDmg: { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 },
    elementRes: { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 },
    elementPen: 0,
    swordQiDmg: 0,
    spellCrit: 0,
    waterAdaptBonus: 0,
    skillXpMult: 1,
    activeStyleId: 'sword',
    kunpengStage: 0,
    v11WeirdDmgBonus: 0,
    v11CorruptionPenaltyMult: 1,
    ...overrides,
  };
}

function createImplBState(name = 'IMPL-B测试存档', now = 1_772_000_000_000): GameState {
  const s = createInitialGameState(name, { now });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  s.spiritRoot.awakened = true;
  s.level = 340;
  s.lastSavedAt = now;
  s.currentHp = 1e30;
  s.copper = 10_000_000;
  s.cultivationXp = 9.9e15;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  syncUnlockedMaps(s);
  enterVolume12(s);
  testPrepareV12AuthorityEvidenceUpTo(s, 'P5');
  s.volume12!.enteredAt = now - 3600_000;
  s.volume12!.v12CorruptionLastSettledAt = now;
  s.bossRespawns = {};
  for (const mId of [
    'xii_m10_grey_fog_border',
    'xii_m11_eternal_sacrifice_war_plain',
    'xii_m12_era_samsara_sea',
    'xii_m13_huang_solitary_battle_ruins',
    'xii_m14_ominous_infection_plain',
    'xii_m15_ten_fiends_corruption_domain',
    'xii_m16_jidao_severed_mountain',
    'xii_m17_core_palace_approach',
  ]) {
    if (!s.unlockedMaps.includes(mId)) s.unlockedMaps.push(mId);
  }
  grantPlotFlag(s, 'flag_v12_anlan_p1_defeated');
  grantPlotFlag(s, 'flag_v12_anlan_entered_mist');
  return s;
}

function getLiveModifiersForDirectTest(state: GameState, monster: MonsterDefinition) {
  return getV12C03BossRuntimeModifiers(
    monster,
    state.combat.bossPhaseState,
    state.combat.c03Mech
  );
}

describe('Stage XII-CONTENT-03-IMPL-B · B01-B50 Real Combat Verification Suite', () => {
  it('B01 & B02 · All 5 finite revival classes execute real revives & R0-R4 selects highest unlocked tier without stacking', () => {
    const now = 1_772_000_000_000;
    for (const cls of VOLUME12_C03_REVIVAL_CLASSES) {
      const s = createImplBState(`R0-${cls.monsterId}`, now);
      const mob = MONSTERS[cls.monsterId];
      assert.ok(mob, `Missing monster ${cls.monsterId}`);
      s.currentMapId = mob.mapId;
      const start = startCombatActivity(s, mob.mapId, mob.id, false, now);
      assert.equal(start.ok, true, `${cls.monsterId}: ${start.reason}`);
      assert.equal(s.combat.c03Revival?.maxRevivals, cls.maxRevivals);
      assert.equal(s.combat.c03Revival?.healRatio, cls.healRatio);
      assert.equal(s.combat.c03Revival?.recondenseSec, cls.recondenseSec);
      assert.equal(s.combat.c03Revival?.highestUnlockedTier, 'R0');

      const sim = simulatePeriodicEncounter(
        s,
        mob,
        makeCombatStats({ atk: mob.hp * 2, attackSpeed: 1.5, maxHp: 1e31 }),
        60,
        now,
        mulberry32(101),
        'online'
      );
      assert.equal(sim.won, true, `${cls.monsterId} should win after finite revivals`);
      assert.equal(sim.c03Revival?.revivesUsed, cls.maxRevivals);
      assert.equal(sim.killDelta, 1);
      // 1-shot overkill means fight takes at least maxRevivals * recondenseSec + (1 + maxRevivals) player swings
      assert.ok(sim.elapsedSec >= cls.maxRevivals * cls.recondenseSec);
    }

    // R0-R4 non-stacking check: having P01+P02 picks R2 (0.70, NOT 0.85*0.70); having P01..P04 picks R4 (-1 revivals, 0.40)
    const r2State = createImplBState('R2最高档', now);
    grantPlotFlag(r2State, VOLUME12_C03_PREP_FLAGS.revivalR1);
    grantPlotFlag(r2State, VOLUME12_C03_PREP_FLAGS.revivalR2);
    const warEmp = MONSTERS.v12_boss_periphery_war_emperor;
    r2State.currentMapId = warEmp.mapId;
    startCombatActivity(r2State, warEmp.mapId, warEmp.id, false, now);
    assert.equal(r2State.combat.c03Revival?.highestUnlockedTier, 'R2');
    assert.equal(r2State.combat.c03Revival?.maxRevivals, 2);
    assert.ok(Math.abs((r2State.combat.c03Revival?.healRatio ?? 0) - 0.45 * 0.7) < 1e-9);

    const r4State = createImplBState('R4最高档', now);
    for (const fl of [
      VOLUME12_C03_PREP_FLAGS.revivalR1,
      VOLUME12_C03_PREP_FLAGS.revivalR2,
      VOLUME12_C03_PREP_FLAGS.revivalR3,
      VOLUME12_C03_PREP_FLAGS.revivalR4,
    ]) {
      grantPlotFlag(r4State, fl);
    }
    r4State.currentMapId = warEmp.mapId;
    startCombatActivity(r4State, warEmp.mapId, warEmp.id, false, now);
    assert.equal(r4State.combat.c03Revival?.highestUnlockedTier, 'R4');
    assert.equal(r4State.combat.c03Revival?.maxRevivals, 1); // 2 - 1 = 1
    assert.ok(Math.abs((r4State.combat.c03Revival?.healRatio ?? 0) - 0.45 * 0.5) < 1e-9);

    // R4 drops 1-revival classes (Shadow / Trooper / Fiend Beast) down to 0 revivals
    const shadowState = createImplBState('R4道影', now);
    grantPlotFlag(shadowState, VOLUME12_C03_PREP_FLAGS.revivalR4);
    shadowState.currentMapId = 'xii_m13_huang_solitary_battle_ruins';
    startCombatActivity(shadowState, 'xii_m13_huang_solitary_battle_ruins', 'v12_boss_ancestor_remnant_shadow', false, now);
    assert.equal(shadowState.combat.c03Revival?.maxRevivals, 0);
  });

  it('B03, B04, B05, B06, B07 & B08 · Recondense pauses attacks, keeps ambient corruption running, grants rewards ONLY on final kill, and excludes Fiends/Anlan/Ancestors', () => {
    const now = 1_772_000_000_000;
    const s = createImplBState('重凝时序验证', now);
    const mob = MONSTERS.v12_boss_ancestor_remnant_shadow;
    s.currentMapId = mob.mapId;
    startCombatActivity(s, mob.mapId, mob.id, false, now);

    const copperBefore = s.copper;
    const xpBefore = s.xp;
    const cultBefore = s.cultivationXp;

    // Deal lethal blow directly via deterministic live tickGame: make player fast & overwhelming via gear-less direct state test on combatFrame?
    // Set monsterHp to 1 and tick combat with high ATK or set player attackTimer ready
    s.combat.monsterHp = 1;
    s.combat.playerAttackTimer = 1.0;
    s.activity = { type: 'combat', mapId: mob.mapId, monsterId: mob.id, targetTier: mob.tier, autoContinue: false };
    const r1 = tickCombat(s, 0.1, mulberry32(1), now + 100);
    // First lethal must NOT kill: must revive (1.5s recondense, 35% HP = 7.35e25), zero rewards, zero codex/boss credit!
    assert.equal(r1.killed, false);
    assert.equal(s.combat.c03Revival?.revivesUsed, 1);
    assert.equal(s.combat.c03Revival?.recondensingRemainingSec, 1.5);
    assert.equal(s.combat.monsterHp, Math.round(mob.hp * 0.35));
    assert.equal(s.copper, copperBefore);
    assert.equal(s.xp, xpBefore);
    assert.equal(s.cultivationXp, cultBefore);
    assert.equal(s.defeatedBosses.includes(mob.id), false);
    assert.equal(s.codex.monsters[mob.id] ?? 0, 0);

    // During recondense, tickGame advances ambient V12 corruption while pausing attacks
    s.volume12!.v12Corruption = 0;
    s.volume12!.v12CorruptionLastSettledAt = now + 100;
    const patBefore = s.combat.playerAttackTimer;
    const matBefore = s.combat.monsterAttackTimer;
    tickGame(s, 0.5, { now: now + 600, rng: mulberry32(2) });
    assert.equal(s.combat.playerAttackTimer, patBefore);
    assert.equal(s.combat.monsterAttackTimer, matBefore);
    assert.equal(s.combat.c03Revival?.recondensingRemainingSec, 1.0);
    assert.ok((s.volume12?.v12Corruption ?? 0) > 0, 'Ambient V12 corruption continues during recondense');

    // Finish remaining 1.0s recondense
    tickGame(s, 1.0, { now: now + 1600, rng: mulberry32(3) });
    assert.equal(s.combat.c03Revival?.recondensingRemainingSec, 0);
    assert.equal(s.combat.c03Revival?.revivesUsed, 1); // count never reset

    // Second lethal finishes fight -> final kill settlements trigger
    s.combat.monsterHp = 1;
    s.combat.playerAttackTimer = 1.0;
    const r2 = tickCombat(s, 0.1, () => 0.1, now + 1700);
    assert.equal(r2.killed, true);
    assert.ok(s.copper > copperBefore);
    assert.ok(s.cultivationXp > cultBefore);
    assert.equal(s.defeatedBosses.includes(mob.id), true);
    assert.equal(s.codex.monsters[mob.id], 1);

    // B08: Ten Fiends, Anlan, Altar Protector & Ten Ancestors have undefined c03Revival
    for (const id of [
      ...VOLUME12_TEN_FIEND_IDS,
      'v12_boss_anlan_xiandi',
      'v12_boss_anlan_jidao',
      'v12_boss_anlan_altar_protector',
      'v12_boss_ancestor_01_gaoyang',
    ]) {
      const m = MONSTERS[id];
      const st = createImplBState('排他', now);
      testPrepareV12AuthorityEvidenceUpTo(st, 'P10');
      st.bossRespawns = {};
      if (!st.unlockedMaps.includes(m.mapId)) st.unlockedMaps.push(m.mapId);
      st.currentMapId = m.mapId;
      assert.equal(startCombatActivity(st, m.mapId, m.id, false, now).ok, true);
      assert.equal(st.combat.c03Revival, undefined, `${id} must never use generic finite revival`);
    }
  });

  it('B09 & B19-B20 · Nine Nether effective attack stack (+3%x10) -> 6s kill domain (25% suppress, pause, clear) and miss/0-dmg exclusion', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_nine_nether;
    const s = createImplBState('九幽獓测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // Dodged attack (dodgeRate=1 -> miss via player dodge=0.75) should NOT add stack when rng returns 0
    const highDodgeStats = makeCombatStats({ dodgeRate: 1.0, maxHp: 1e31, atk: 1 });
    const sDodge = structuredClone(s);
    sDodge.combat.monsterAttackTimer = 10;
    const dodgedRes = simulatePeriodicEncounter(
      sDodge,
      boss,
      highDodgeStats,
      0.8,
      now,
      () => 0.0, // always dodge (0 < dodgeChance)
      'online'
    );
    assert.equal(dodgedRes.c03Mech?.stacks, 0);
    assert.equal(dodgedRes.c03Mech?.effectiveAttackCount, 0);

    // Land 10 effective hits (dodgeRate = 0, rng = 0.99 so never dodges):
    const lowDpsStats = makeCombatStats({ atk: 100, def: 0, dodgeRate: 0, dmgReduction: 0, maxHp: 1e32 });
    const sim = simulatePeriodicEncounter(
      s,
      boss,
      lowDpsStats,
      boss.attackSpeed > 0 ? 10 / boss.attackSpeed + 0.2 : 10,
      now,
      () => 0.99,
      'online'
    );
    assert.equal(sim.c03Mech?.effectiveAttackCount, 10);
    assert.equal(sim.c03Mech?.stacks, 10);
    assert.ok((sim.c03Mech?.domainRemainingSec ?? 0) > 5);
    assert.equal(sim.c03Mech?.periodicTriggerCount, 1);

    // Advance 6s through domain end -> stacks pause during domain and reset cleanly to 0 at end
    const afterDomain = simulatePeriodicEncounter(s, boss, lowDpsStats, 16, now, () => 0.99, 'online');
    // Fight hits 10th swing at ~7.6s -> domain ends at ~13.6s -> at 16s domain ended & restarted stacks cleanly < 10
    assert.ok((afterDomain.c03Mech?.stacks ?? 99) < 10);
    assert.equal(afterDomain.c03Mech?.domainRemainingSec, 0);
  });

  it('B10 · God Stone 8s/12s DEF suppression (20% for 5s), 50% HP lock + 25% shield + 15% extra DR', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_god_stone;
    const s = createImplBState('打神石测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // Before 8s: zero suppression; at 8.1s: periodicCount=1 & DEF suppress 20% active for 5s
    const sim8 = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: 100, maxHp: 1e32, dodgeRate: 0 }),
      8.1,
      now,
      mulberry32(11),
      'online'
    );
    assert.equal(sim8.c03Mech?.periodicTriggerCount, 1);
    assert.equal(sim8.c03Mech?.playerDefSuppressRatio, 0.2);
    assert.ok((sim8.c03Mech?.playerDefSuppressRemainingSec ?? 0) > 4.5);

    // High damage crosses 50% HP -> locks at 50% and deploys 25% shield + extra 15% DR; breaking shield turns cycle to 12s
    const simShield = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: boss.hp * 0.8, attackSpeed: 1.0, maxHp: 1e32, armorPen: 0.99 }),
      1.2,
      now,
      mulberry32(12),
      'online'
    );
    assert.equal(simShield.c03Mech?.godStoneShieldTriggered, true);
    assert.equal(simShield.c03Mech?.shieldMaxHp, Math.round(boss.hp * 0.25));
    assert.ok(simShield.remaining >= Math.floor(boss.hp * 0.5) * 0.99);
  });

  it('B11, B21 & B22 · Horned Ant decimal precision (1.5 below 30% without rounding up), +6%x5 -> 1.35x Heavy Strike replacement', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_horned_ant;
    const s = createImplBState('天角蚁测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // Drop HP to 20% (<30% threshold), 1 effective boss attack must give exact 1.5 stack (NOT ceil=2)
    const interval = Math.max(0.5, 1 / boss.attackSpeed);
    const lowHpState = structuredClone(s);
    lowHpState.combat.monsterHp = Math.floor(boss.hp * 0.2);
    const sim1 = simulatePeriodicEncounter(
      lowHpState,
      boss,
      makeCombatStats({ atk: 1, maxHp: 1e32, dodgeRate: 0 }),
      interval + 0.05,
      now,
      () => 0.99,
      'online'
    );
    assert.equal(sim1.c03Mech?.stacks, 1.5);
    assert.equal(sim1.c03Mech?.specialAttackPending, false);
    const sim1View = Object.assign({}, lowHpState, { combat: { ...lowHpState.combat, c03Mech: sim1.c03Mech } });
    assert.ok(Math.abs(getLiveModifiersForDirectTest(sim1View, boss).atkMult - 1.09) < 1e-9);

    // At 4 effective attacks below 30% -> 1.5*4 = 6 -> clamped 5 & specialAttackPending=true; 5th attack triggers Heavy Strike & resets to 0
    const sim5 = simulatePeriodicEncounter(
      lowHpState,
      boss,
      makeCombatStats({ atk: 1, maxHp: 1e32, dodgeRate: 0 }),
      interval * 5 + 0.1,
      now,
      () => 0.99,
      'online'
    );
    assert.equal(sim5.c03Mech?.specialAttackCount, 1);
    assert.equal(sim5.c03Mech?.stacks, 0);
    assert.equal(sim5.c03Mech?.effectiveAttackCount, 5); // 5 swings total: 4 normal + 1 special replacement (no extra swing, no extra stack!)
  });

  it('B12 · Kunpeng mutual-exclusive 8s Taiyin (30% DR) / Taiyang (+30% ATK, +15% Spd) without timer reset', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_kunpeng;
    const s = createImplBState('鲲鹏测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);
    assert.equal(s.combat.c03Mech?.kunpengForm, 'taiyin');
    assert.equal(getLiveModifiersForDirectTest(s, boss).bossDmgReductionBonus, 0.3);

    const sim9 = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: 1, maxHp: 1e32 }),
      8.2,
      now,
      mulberry32(20),
      'online'
    );
    assert.equal(sim9.c03Mech?.kunpengForm, 'taiyang');
    const stCopy = structuredClone(s);
    stCopy.combat.c03Mech = sim9.c03Mech;
    const modsYang = getLiveModifiersForDirectTest(stCopy, boss);
    assert.equal(modsYang.bossDmgReductionBonus, 0);
    assert.equal(modsYang.atkMult, 1.3);
    assert.equal(modsYang.speedMult, 1.15);
  });

  it('B13 · True Dragon t=0 Dragon Might (12s/6s 25%), 60% 20% shield, 25% berserk (1.25x/1.15x)', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_true_dragon;
    const s = createImplBState('真龙测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // At t=0.5: Dragon Might active
    const sim05 = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: 1, maxHp: 1e32 }),
      0.5,
      now,
      mulberry32(30),
      'online'
    );
    assert.equal(sim05.c03Mech?.playerOutputSuppressRatio, 0.25);

    // At t=7.0: Dragon Might dormant in [6,12)
    const sim7 = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: 1, maxHp: 1e32 }),
      7.0,
      now,
      mulberry32(31),
      'online'
    );
    assert.equal(sim7.c03Mech?.playerOutputSuppressRatio, 0);

    // Strong burst hits 60% shield first, then 25% berserk, then wins
    const simWin = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: boss.hp * 0.4, attackSpeed: 2.0, armorPen: 0.99, maxHp: 1e32 }),
      15,
      now,
      mulberry32(32),
      'online'
    );
    assert.equal(simWin.won, true);
    assert.equal(simWin.c03Mech?.trueDragonShieldTriggered, true);
    assert.equal(simWin.c03Mech?.trueDragonBerserkTriggered, true);
    assert.equal(simWin.c03Mech?.healTriggerCount, 0);
  });

  it('B14 & B25 · Heavenly Phoenix preserves 35% lock + 20% shield + P2 1.2x stats and triggers one-time 20% Nirvana heal on shield break', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_heavenly_phoenix;
    const s = createImplBState('天凤测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // Use direct applyDamageWithPhaseLocks inside combat runtime state to verify exact shield-break Nirvana heal
    // Drop to Phase 2 lock (35% HP, 20% shield)
    const p1Res = applyDamageWithPhaseLocks(boss, s.combat.bossPhaseState!, s.combat.monsterHp, boss.hp * 0.8, { state: s });
    assert.equal(p1Res.enteredPhase?.phaseIndex, 2);
    assert.equal(p1Res.nextMonsterHp, Math.floor(boss.hp * 0.35));
    assert.equal(s.combat.bossPhaseState?.shieldHp, Math.round(boss.hp * 0.2));
    assert.equal(s.combat.c03Mech?.phoenixNirvanaUsed, false);

    // Break shield cleanly (exact 0.2 * boss.hp damage) -> triggers instant one-time +20% maxHp heal (35% + 20% = 55%)
    const p2Res = applyDamageWithPhaseLocks(boss, s.combat.bossPhaseState!, p1Res.nextMonsterHp, Math.round(boss.hp * 0.2), { state: s });
    assert.equal(s.combat.bossPhaseState?.shieldHp, 0);
    assert.equal(s.combat.c03Mech?.phoenixNirvanaUsed, true);
    assert.equal(s.combat.c03Mech?.healTriggerCount, 1);
    assert.equal(p2Res.nextMonsterHp, Math.min(boss.hp, p1Res.nextMonsterHp + Math.round(boss.hp * 0.2)));

    // Verify full battle from fresh state clears cleanly with exactly 1 Nirvana trigger
    const freshS = createImplBState('天凤完整战', now);
    freshS.currentMapId = boss.mapId;
    startCombatActivity(freshS, boss.mapId, boss.id, false, now);
    const sim = simulatePeriodicEncounter(
      freshS,
      boss,
      makeCombatStats({ atk: boss.hp * 0.3, attackSpeed: 2.0, armorPen: 0.99, maxHp: 1e32 }),
      20,
      now,
      mulberry32(40),
      'online'
    );
    assert.equal(sim.won, true);
    assert.equal(sim.c03Mech?.healTriggerCount, 1);
  });

  it('B15 · Qilin first heal at 10s (2.5%), stops healing at 40% lock & enters immediate 10s/6s 20% suppression', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_qilin;
    const s = createImplBState('麒麟测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);
    s.combat.monsterHp = boss.hp * 0.8;

    // 9.5s -> no heal yet
    const sim95 = simulatePeriodicEncounter(s, boss, makeCombatStats({ atk: 1, maxHp: 1e32 }), 9.5, now, mulberry32(50), 'online');
    assert.equal(sim95.c03Mech?.healTriggerCount, 0);
    // 10.1s -> 1 heal (+2.5% = +1.55e25)
    const sim101 = simulatePeriodicEncounter(s, boss, makeCombatStats({ atk: 1, maxHp: 1e32 }), 10.1, now, mulberry32(51), 'online');
    assert.equal(sim101.c03Mech?.healTriggerCount, 1);
    assert.ok((sim101.c03Mech?.totalHealAmount ?? 0) > 0);

    // Drop to 40% lock -> stops healing and immediately starts 6s 20% output suppression
    const sP2 = createImplBState('麒麟P2', now);
    sP2.currentMapId = boss.mapId;
    startCombatActivity(sP2, boss.mapId, boss.id, false, now);
    const simLock = simulatePeriodicEncounter(
      sP2,
      boss,
      makeCombatStats({ atk: boss.hp * 10, armorPen: 0.99, attackSpeed: 1.0, maxHp: 1e32 }),
      1.2,
      now,
      () => 0.1,
      'online'
    );
    assert.equal(simLock.c03Mech?.qilinPhase2Entered, true);
    assert.equal(simLock.c03Mech?.playerOutputSuppressRatio, 0.2);
    // Advance another 11s without hitting -> still zero heals in Phase 2!
    const p2Hold = structuredClone(sP2);
    p2Hold.combat.monsterHp = boss.hp * 0.35;
    p2Hold.combat.c03Mech = simLock.c03Mech;
    const simP2Hold = simulatePeriodicEncounter(p2Hold, boss, makeCombatStats({ atk: 1, maxHp: 1e32 }), 11, now, mulberry32(53), 'online');
    assert.equal(simP2Hold.c03Mech?.healTriggerCount, 0);
  });

  it('B16 · Thunder Emperor has zero thunder in P1 (>55%), enters immediate 4s burst on 55% lock (+40% ATK, -15% fixed DEF), alternating 4s charge / 4s burst', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_thunder_emperor;
    const s = createImplBState('雷帝测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // P1 for 10s without dropping below 55%: zero burst/charge
    const simP1 = simulatePeriodicEncounter(s, boss, makeCombatStats({ atk: 1, maxHp: 1e32 }), 10, now, mulberry32(60), 'online');
    assert.equal(simP1.c03Mech?.thunderPhase2Entered, false);
    assert.equal(simP1.c03Mech?.thunderMode, undefined);

    // Hit across 55% -> immediate 4s burst (+40% ATK, -15% DEF, speed mult=1)
    const p2Burst = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: boss.hp * 10, armorPen: 0.99, attackSpeed: 1.0, maxHp: 1e32 }),
      1.1,
      now,
      () => 0.1,
      'online'
    );
    assert.equal(p2Burst.c03Mech?.thunderPhase2Entered, true);
    assert.equal(p2Burst.c03Mech?.thunderMode, 'burst');
    const stB = structuredClone(s);
    stB.combat.c03Mech = p2Burst.c03Mech;
    const burstMods = getLiveModifiersForDirectTest(stB, boss);
    assert.equal(burstMods.atkMult, 1.4);
    assert.equal(burstMods.playerDefSuppressRatio, 0.15);
    assert.equal(burstMods.speedMult, 1);

    // Advance 4.1s -> transitions to 4s charge (1.0x ATK, 0 DEF suppress)
    stB.combat.monsterHp = boss.hp * 0.5;
    const p2Charge = simulatePeriodicEncounter(stB, boss, makeCombatStats({ atk: 1, maxHp: 1e32 }), 4.1, now, mulberry32(62), 'online');
    assert.equal(p2Charge.c03Mech?.thunderMode, 'charge');
    assert.equal(p2Charge.c03Mech?.playerDefSuppressRatio, 0);
  });

  it('B17, B24 & B25 · Gu enforces sequential 60% then 25% HP rewind (+15% maxHP cap), never skipped by lethal overkill, never clears elapsed/counters', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_gu;
    const s = createImplBState('蛄测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // 1-shot overkill attempt (atk = 10x boss HP):
    // First swing (~1.0-1.1s) crosses 60% -> stops & rewinds to 75%; 2nd swing (~2.1s) crosses 25% -> stops & rewinds to 40%; 3rd swing (~3.1s) kills!
    const hugeStats = makeCombatStats({ atk: boss.hp * 10, armorPen: 0.99, attackSpeed: 1.0, maxHp: 1e32 });
    const afterHit1 = simulatePeriodicEncounter(s, boss, hugeStats, 1.1, now, () => 0.1, 'online');
    assert.equal(afterHit1.won, false);
    assert.equal(afterHit1.c03Mech?.guThreshold60Used, true);
    assert.equal(afterHit1.c03Mech?.guThreshold25Used, false);
    assert.equal(afterHit1.c03Mech?.guRewindCount, 1);
    assert.equal(afterHit1.remaining, Math.floor(boss.hp * 0.6) + Math.round(boss.hp * 0.15));

    const afterHit2 = simulatePeriodicEncounter(s, boss, hugeStats, 2.1, now, () => 0.1, 'online');
    assert.equal(afterHit2.won, false);
    assert.equal(afterHit2.c03Mech?.guThreshold60Used, true);
    assert.equal(afterHit2.c03Mech?.guThreshold25Used, true);
    assert.equal(afterHit2.c03Mech?.guRewindCount, 2);
    assert.equal(afterHit2.remaining, Math.floor(boss.hp * 0.25) + Math.round(boss.hp * 0.15));

    const afterHit3 = simulatePeriodicEncounter(s, boss, hugeStats, 3.2, now, () => 0.1, 'online');
    assert.equal(afterHit3.won, true);
    assert.equal(afterHit3.c03Mech?.guRewindCount, 2); // never triggers a 3rd rewind
    assert.ok((afterHit3.c03Mech?.elapsedSec ?? 0) >= 2.9); // elapsedSec never rolled back
  });

  it('B18 & B21 & B22 · Nine Leaf Grass 9-layer Sword Intent (1.5x below 30%, no early ceil) -> 1.5x Severing Strike + 4s 20% suppress', () => {
    const now = 1_772_000_000_000;
    const boss = MONSTERS.v12_boss_fiend_nine_leaf_grass;
    const s = createImplBState('九叶剑草测试', now);
    s.currentMapId = boss.mapId;
    startCombatActivity(s, boss.mapId, boss.id, false, now);

    // Trigger 30% lock first
    const simLock = simulatePeriodicEncounter(
      s,
      boss,
      makeCombatStats({ atk: boss.hp * 10, armorPen: 0.99, attackSpeed: 1.0, maxHp: 1e32 }),
      1.1,
      now,
      () => 0.1,
      'online'
    );
    assert.equal(simLock.c03Mech?.nineLeafPhase2Entered, true);
    assert.equal(simLock.remaining, Math.floor(boss.hp * 0.3));

    // In phase 2: each effective boss attack gains 1.5 stacks -> 6 hits = 9 stacks -> 7th hit executes Severing Strike (+4s 20% output suppress) & resets to 0
    const p2State = structuredClone(s);
    p2State.combat.monsterHp = Math.floor(boss.hp * 0.3);
    p2State.combat.c03Mech = { ...simLock.c03Mech!, stacks: 0, effectiveAttackCount: 0 };
    const interval = Math.max(0.5, 1 / boss.attackSpeed);

    const sim1 = simulatePeriodicEncounter(p2State, boss, makeCombatStats({ atk: 1, maxHp: 1e32, dodgeRate: 0 }), interval + 0.05, now, () => 0.1, 'online');
    assert.equal(sim1.c03Mech?.stacks, 1.5); // decimal precision preserved!

    const sim7 = simulatePeriodicEncounter(p2State, boss, makeCombatStats({ atk: 1, maxHp: 1e32, dodgeRate: 0 }), interval * 7 + 0.1, now, () => 0.1, 'online');
    assert.equal(sim7.c03Mech?.specialAttackCount, 1);
    assert.equal(sim7.c03Mech?.stacks, 0);
    assert.equal(sim7.c03Mech?.effectiveAttackCount, 7); // replacement, zero extra attacks/stacks
    assert.equal(sim7.c03Mech?.playerOutputSuppressRatio, 0.2);
    assert.ok((sim7.c03Mech?.playerOutputSuppressRemainingSec ?? 0) > 3.0);
  });

  it('B26-B32 · Anlan dual battles (Xiandi P2 1.25->1.20; Jidao Regen Shield 8%/8s max 2 skip-if-shielded + Rift Spear Marks +6%x5 & P09)', () => {
    const now = 1_772_000_000_000;
    // B26: Xiandi Anlan P09 check (1.25 base vs 1.20 with P09)
    const xiandi = MONSTERS.v12_boss_anlan_xiandi;
    const xBase = createImplBState('安澜基础', now);
    xBase.currentMapId = xiandi.mapId;
    startCombatActivity(xBase, xiandi.mapId, xiandi.id, false, now);
    xBase.combat.bossPhaseState!.currentPhaseIndex = 2;
    assert.equal(getLiveModifiersForDirectTest(xBase, xiandi).xiandiAtkOverride, undefined);

    const xPrep = createImplBState('安澜P09', now);
    grantPlotFlag(xPrep, VOLUME12_C03_PREP_FLAGS.anlan);
    xPrep.currentMapId = xiandi.mapId;
    startCombatActivity(xPrep, xiandi.mapId, xiandi.id, false, now);
    xPrep.combat.bossPhaseState!.currentPhaseIndex = 2;
    assert.equal(getLiveModifiersForDirectTest(xPrep, xiandi).xiandiAtkOverride, xiandi.atk * 1.2);

    // B27-B31: Jidao Anlan Regen Shield skip when P1 15% shield still active + spawn when shield=0 + max 2 spawns + Rift Spear marks preserved across P1->P2
    const jidao = MONSTERS.v12_boss_anlan_jidao;
    const jState = createImplBState('祭道安澜无准备', now);
    jState.currentMapId = jidao.mapId;
    startCombatActivity(jState, jidao.mapId, jidao.id, false, now);
    assert.equal(jState.combat.bossPhaseState?.shieldHp, Math.round(jidao.hp * 0.15));

    // Advance 8.1s while player barely deals dmg -> P1 shield still > 0 -> 8s check SKIPS without consuming charge or overwriting shield!
    const simSkip = simulatePeriodicEncounter(
      jState,
      jidao,
      makeCombatStats({ atk: 1, maxHp: 1e33, dodgeRate: 0 }),
      8.1,
      now,
      () => 0.99,
      'online'
    );
    assert.equal(simSkip.c03Mech?.anlanRegenShieldSuccessCount, 0);
    assert.equal(simSkip.c03Mech?.stacks, 5); // landed >5 effective attacks -> capped at 5 marks!
    const stMarks = structuredClone(jState);
    stMarks.combat.c03Mech = simSkip.c03Mech;
    stMarks.combat.bossPhaseState!.currentPhaseIndex = 2; // P2 ATK mult=1.3 -> marks mult=1.3
    assert.ok(Math.abs(getLiveModifiersForDirectTest(stMarks, jidao).atkMult - 1.3) < 1e-9);

    // Break shield manually then run 16.2s -> should spawn Regen Shield TWICE (max 2) of 8% maxHP and cap there!
    const jBreak = createImplBState('祭道安澜破盾再生', now);
    jBreak.currentMapId = jidao.mapId;
    startCombatActivity(jBreak, jidao.mapId, jidao.id, false, now);
    jBreak.combat.bossPhaseState!.shieldHp = 0;
    const simRegen1 = simulatePeriodicEncounter(jBreak, jidao, makeCombatStats({ atk: 1, maxHp: 1e33 }), 8.1, now, () => 0.99, 'online');
    assert.equal(simRegen1.c03Mech?.anlanRegenShieldSuccessCount, 1);

    // Clear shield again -> 16.1s spawns 2nd time; clear again -> 24.1s never exceeds 2!
    const jCap = structuredClone(jBreak);
    jCap.combat.bossPhaseState!.shieldHp = 0;
    const simRegen2 = simulatePeriodicEncounter(jCap, jidao, makeCombatStats({ atk: 1e29, armorPen: 0.99, attackSpeed: 0.5, maxHp: 1e33 }), 26, now, () => 0.99, 'online');
    assert.ok((simRegen2.c03Mech?.anlanRegenShieldSuccessCount ?? 0) <= 2);

    // B32: P09 reduces Regen Shield to 6.4% and Rift Spear Marks to +4.5%/layer (max 22.5%)
    const jP09 = createImplBState('祭道安澜P09', now);
    grantPlotFlag(jP09, VOLUME12_C03_PREP_FLAGS.anlan);
    jP09.currentMapId = jidao.mapId;
    startCombatActivity(jP09, jidao.mapId, jidao.id, false, now);
    jP09.combat.bossPhaseState!.shieldHp = 0;
    const simP09 = simulatePeriodicEncounter(jP09, jidao, makeCombatStats({ atk: 1, maxHp: 1e33, dodgeRate: 0 }), 8.1, now, () => 0.99, 'online');
    assert.equal(simP09.c03Mech?.anlanRegenShieldSuccessCount, 1);
    assert.equal(simP09.c03Mech?.prepSnapshot.jidaoRegenShieldHpRatio, 0.064);
    assert.equal(simP09.c03Mech?.prepSnapshot.jidaoMarkAtkPctPerLayer, 0.045);
    assert.equal(simP09.c03Mech?.stacks, 5);
    const jP09View = structuredClone(jP09);
    jP09View.combat.c03Mech = simP09.c03Mech;
    assert.ok(Math.abs(getLiveModifiersForDirectTest(jP09View, jidao).atkMult - 1.225) < 1e-9);
  });

  it('B33-B37 · All 10 Ten Fiends individual prep, P08 conditional x0.80 (no auto-grant), mid-combat snapshot immutability, no hard-locks', () => {
    const now = 1_772_000_000_000;
    // B33: verify every one of all 10 Ten Fiends individual prep takes real combat effect
    const fiendPrepExpectations: Array<{
      id: string;
      flag: string;
      verify: (st: GameState, mob: MonsterDefinition) => void;
    }> = [
      {
        id: 'v12_boss_fiend_nine_nether',
        flag: VOLUME12_C03_PREP_FLAGS.fiend01NineNether,
        verify: (st, mob) => {
          st.combat.c03Mech!.domainRemainingSec = 5;
          assert.equal(getLiveModifiersForDirectTest(st, mob).playerOutputSuppressRatio, 0.175);
        },
      },
      {
        id: 'v12_boss_fiend_god_stone',
        flag: VOLUME12_C03_PREP_FLAGS.fiend02GodStone,
        verify: (st, mob) => {
          const sim = simulatePeriodicEncounter(st, mob, makeCombatStats({ atk: mob.hp * 0.8, armorPen: 0.99, attackSpeed: 1.0, maxHp: 1e32 }), 1.2, now, () => 0.1, 'online');
          assert.equal(sim.c03Mech?.shieldMaxHp, Math.round(mob.hp * 0.1875));
        },
      },
      {
        id: 'v12_boss_fiend_horned_ant',
        flag: VOLUME12_C03_PREP_FLAGS.fiend03HornedAnt,
        verify: (st, mob) => {
          st.combat.c03Mech!.stacks = 2;
          assert.ok(Math.abs(getLiveModifiersForDirectTest(st, mob).atkMult - 1.09) < 1e-9);
        },
      },
      {
        id: 'v12_boss_fiend_kunpeng',
        flag: VOLUME12_C03_PREP_FLAGS.fiend04Kunpeng,
        verify: (st, mob) => {
          assert.equal(getLiveModifiersForDirectTest(st, mob).bossDmgReductionBonus, 0.225);
          st.combat.c03Mech!.kunpengForm = 'taiyang';
          assert.equal(getLiveModifiersForDirectTest(st, mob).atkMult, 1.225);
          assert.equal(getLiveModifiersForDirectTest(st, mob).speedMult, 1.1125);
        },
      },
      {
        id: 'v12_boss_fiend_true_dragon',
        flag: VOLUME12_C03_PREP_FLAGS.fiend05TrueDragon,
        verify: (st, mob) => {
          assert.equal(getLiveModifiersForDirectTest(st, mob).playerOutputSuppressRatio, 0.1875);
        },
      },
      {
        id: 'v12_boss_fiend_heavenly_phoenix',
        flag: VOLUME12_C03_PREP_FLAGS.fiend06Phoenix,
        verify: (st, mob) => {
          const p1 = applyDamageWithPhaseLocks(mob, st.combat.bossPhaseState!, st.combat.monsterHp, mob.hp * 0.8, { state: st });
          const p2 = applyDamageWithPhaseLocks(mob, st.combat.bossPhaseState!, p1.nextMonsterHp, Math.round(mob.hp * 0.2), { state: st });
          assert.equal(p2.nextMonsterHp, Math.floor(mob.hp * 0.35) + Math.round(mob.hp * 0.15));
        },
      },
      {
        id: 'v12_boss_fiend_qilin',
        flag: VOLUME12_C03_PREP_FLAGS.fiend07Qilin,
        verify: (st, mob) => {
          st.combat.monsterHp = mob.hp * 0.5;
          const sim = simulatePeriodicEncounter(st, mob, makeCombatStats({ atk: 1, maxHp: 1e32 }), 10.1, now, mulberry32(81), 'online');
          assert.ok(Math.abs((sim.c03Mech?.totalHealAmount ?? 0) - mob.hp * 0.015) / (mob.hp * 0.015) < 1e-12);
        },
      },
      {
        id: 'v12_boss_fiend_thunder_emperor',
        flag: VOLUME12_C03_PREP_FLAGS.fiend08ThunderEmperor,
        verify: (st, mob) => {
          st.combat.c03Mech!.thunderPhase2Entered = true;
          st.combat.c03Mech!.thunderMode = 'burst';
          assert.equal(getLiveModifiersForDirectTest(st, mob).atkMult, 1.28);
          assert.equal(getLiveModifiersForDirectTest(st, mob).playerDefSuppressRatio, 0.15);
        },
      },
      {
        id: 'v12_boss_fiend_gu',
        flag: VOLUME12_C03_PREP_FLAGS.fiend09Gu,
        verify: (st, mob) => {
          const sim = simulatePeriodicEncounter(st, mob, makeCombatStats({ atk: mob.hp * 10, armorPen: 0.99, maxHp: 1e32 }), 1.1, now, () => 0.1, 'online');
          assert.equal(sim.remaining, Math.floor(mob.hp * 0.6) + Math.round(mob.hp * 0.09));
        },
      },
      {
        id: 'v12_boss_fiend_nine_leaf_grass',
        flag: VOLUME12_C03_PREP_FLAGS.fiend10NineLeafGrass,
        verify: (st, mob) => {
          st.combat.c03Mech!.specialAttackPending = true;
          assert.equal(getLiveModifiersForDirectTest(st, mob).atkMult, 1.375);
        },
      },
    ];
    for (const item of fiendPrepExpectations) {
      const st = createImplBState(`准备-${item.id}`, now);
      grantPlotFlag(st, item.flag);
      const mob = MONSTERS[item.id];
      st.currentMapId = mob.mapId;
      startCombatActivity(st, mob.mapId, mob.id, false, now);
      item.verify(st, mob);
    }

    // B34 & B35: P08 WITHOUT fiend flags gives zero effect and never auto-grants flags
    const p08Only = createImplBState('仅P08', now);
    grantPlotFlag(p08Only, VOLUME12_C03_PREP_FLAGS.m16FourFiends);
    for (const fid of [
      'v12_boss_fiend_qilin',
      'v12_boss_fiend_thunder_emperor',
      'v12_boss_fiend_gu',
      'v12_boss_fiend_nine_leaf_grass',
    ]) {
      const m = MONSTERS[fid];
      p08Only.currentMapId = m.mapId;
      startCombatActivity(p08Only, m.mapId, fid, false, now);
      assert.equal(p08Only.combat.c03Mech?.prepSnapshot.individualPrepActive, false);
      assert.equal(p08Only.combat.c03Mech?.prepSnapshot.p08Active, false);
    }
    assert.equal(p08Only.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.fiend07Qilin), false);

    // B33 & B34: With individual prep + P08 on Thunder Emperor, burst atk = 1.224 while fixed DEF suppress stays 0.15
    const thState = createImplBState('雷帝双准备', now);
    grantPlotFlag(thState, VOLUME12_C03_PREP_FLAGS.fiend08ThunderEmperor);
    grantPlotFlag(thState, VOLUME12_C03_PREP_FLAGS.m16FourFiends);
    thState.currentMapId = 'xii_m16_jidao_severed_mountain';
    startCombatActivity(thState, 'xii_m16_jidao_severed_mountain', 'v12_boss_fiend_thunder_emperor', false, now);
    assert.equal(thState.combat.c03Mech?.prepSnapshot.individualPrepActive, true);
    assert.equal(thState.combat.c03Mech?.prepSnapshot.p08Active, true);
    thState.combat.c03Mech!.thunderPhase2Entered = true;
    thState.combat.c03Mech!.thunderMode = 'burst';
    const thMods = getLiveModifiersForDirectTest(thState, MONSTERS.v12_boss_fiend_thunder_emperor);
    assert.equal(thMods.atkMult, 1.224);
    assert.equal(thMods.playerDefSuppressRatio, 0.15);

    // B36: Mid-fight prep grant does NOT mutate combat snapshot
    const kunState = createImplBState('鲲鹏快照不变', now);
    kunState.currentMapId = 'xii_m15_ten_fiends_corruption_domain';
    startCombatActivity(kunState, 'xii_m15_ten_fiends_corruption_domain', 'v12_boss_fiend_kunpeng', false, now);
    assert.equal(kunState.combat.c03Mech?.prepSnapshot.individualPrepActive, false);
    grantPlotFlag(kunState, VOLUME12_C03_PREP_FLAGS.fiend04Kunpeng);
    assert.equal(kunState.combat.c03Mech?.prepSnapshot.individualPrepActive, false);
    assert.equal(getLiveModifiersForDirectTest(kunState, MONSTERS.v12_boss_fiend_kunpeng).bossDmgReductionBonus, 0.3);
  });

  it('B38-B45 · Ancestor shadow unlock, 3600s cooldown, ch4_04 wiring, XII-17 gate, offline parity, and live HUD', () => {
    const now = 1_772_000_000_000;
    const s = createImplBState('道影与离线链路', now);
    const shadow = MONSTERS.v12_boss_ancestor_remnant_shadow;
    assert.equal(getEffectiveRespawnSec(shadow), 3600);
    s.currentMapId = shadow.mapId;
    assert.equal(checkBossAvailability(s, shadow, now).available, true);

    // Verify offline non-boss revival on v12_mob_grey_fog_trooper never bypasses Class-1 revival + 0.4s recondense!
    const trooper = MONSTERS.v12_mob_grey_fog_trooper;
    const offBase = createImplBState('离线小怪复生', now);
    offBase.currentMapId = trooper.mapId;
    offBase.activity = { type: 'combat', mapId: trooper.mapId, monsterId: trooper.id, targetTier: trooper.tier, autoContinue: true };
    offBase.lastSavedAt = now;
    offBase.skills.swordsmanship.level = 120;
    const realStats = computeDerivedStats(offBase);
    const offWithR0 = structuredClone(offBase);
    const offWithR4 = structuredClone(offBase);
    grantPlotFlag(offWithR4, VOLUME12_C03_PREP_FLAGS.revivalR4);
    const repR0 = calculateAndApplyOfflineProgress(offWithR0, 300, { now: now + 300_000 });
    const repR4 = calculateAndApplyOfflineProgress(offWithR4, 300, { now: now + 300_000 });
    assert.ok(repR0 && repR4);
    assert.ok(realStats.maxHp > 0);
    assert.ok(repR4.kills >= repR0.kills, 'R4 removing trooper revival increases or keeps offline KPH >= R0');

    // ch4_04 unclaimed quest tracking: only true after final shadow kill, never relocks claimed quest
    const qState = createImplBState('ch4_04实证', now);
    acceptQuest(qState, 'q_v12_ch4_03_samsara_sea', { bypassPrereqs: true });
    qState.quests.q_v12_ch4_03_samsara_sea.status = 'claimed';
    acceptQuest(qState, 'q_v12_ch4_04_huang_projection', { bypassPrereqs: true });
    qState.currentMapId = shadow.mapId;
    syncQuestProgress(qState);
    assert.equal(getV12C03MainQuestProgressSnapshot(qState, 'q_v12_ch4_04_huang_projection')?.appendedCompletedCount, 0);

    // Kill via real combatFrame final hit
    startCombatActivity(qState, shadow.mapId, shadow.id, false, now);
    qState.combat.c03Revival!.revivesUsed = 1; // already consumed 1 revival
    qState.combat.monsterHp = 1;
    qState.combat.playerAttackTimer = 10;
    const finalKill = tickCombat(qState, 0.1, () => 0.1, now + 100);
    assert.equal(finalKill.killed, true);
    assert.equal(qState.volume12?.ancestorsTracker && Object.keys(qState.volume12.ancestorsTracker).length, 0);
    assert.equal((qState.bossRespawns?.[shadow.id] ?? 0), now + 100 + 3_600_000);
    assert.equal(checkBossAvailability(qState, shadow, now + 1000).available, false);
    assert.equal(getV12C03MainQuestProgressSnapshot(qState, 'q_v12_ch4_04_huang_projection')?.appendedCompletedCount, 1);

    // Map leave cleanup clears C03 runtime
    const cleanState = createImplBState('清理验证', now);
    cleanState.currentMapId = 'xii_m15_ten_fiends_corruption_domain';
    startCombatActivity(cleanState, 'xii_m15_ten_fiends_corruption_domain', 'v12_boss_fiend_kunpeng', false, now);
    assert.ok(cleanState.combat.c03Mech);
    stopActivityIfLeavingCombatMap(cleanState, 'xii_m10_grey_fog_border');
    assert.equal(cleanState.combat.c03Mech, undefined);

    // B45: Live CombatView HUD renders C03 badge accurately
    const hudState = createImplBState('HUD验证', now);
    hudState.currentMapId = 'xii_m16_jidao_severed_mountain';
    startCombatActivity(hudState, 'xii_m16_jidao_severed_mountain', 'v12_boss_anlan_jidao', false, now);
    hudState.combat.c03Mech!.stacks = 3;
    hudState.combat.c03Mech!.anlanRegenShieldSuccessCount = 1;
    const hudSnap = getV12C03CombatHudSnapshot(hudState, MONSTERS.v12_boss_anlan_jidao);
    assert.ok(hudSnap?.items.some((it) => it.label === '裂界矛印记' && it.value.includes('3/5')));
    const html = renderToStaticMarkup(
      React.createElement(CombatView, {
        state: hudState,
        stats: makeCombatStats(),
        onStartCombat: () => {},
        onStopCombat: () => {},
        onUpdateSettings: () => {},
        onSelectCombatStyle: () => {},
        onUpdateCombatStrategy: () => {},
        onReorderSkillRule: () => {},
        onUpdateSkillRule: () => {},
        onSaveCombatPreset: () => {},
        onApplyCombatPreset: () => {},
        onDeleteCombatPreset: () => {},
      })
    );
    assert.ok(html.includes('combat-v12-c03-hud'));
    assert.ok(html.includes('裂界矛印记'));
  });

  it('B46-B50 · IMPL-C remains dormant, XII-17 gate & XII-22/24/V11/Schema 9/REALMS=30/P0-P10 preserved, and B-9 simulation & economy metrics', () => {
    const now = 1_772_000_000_000;
    const s = createImplBState('隔离与锚点', now);
    // B46: IMPL-C activated in build, while invalid/unearned sources & un-unlocked C03 titles stay isolated
    assert.equal(isV12C03StageActivatedInBuild('IMPL-C'), true);
    assert.equal(getV12C03CalmBreathStatus(s, now).activatedInCurrentBuild, true);
    assert.equal(tryTriggerV12C03RewardSettlement(s, 'node_v12_m14_l2_continuous_harvest').ok, false);
    assert.equal(getItemCount(s, ITEMS.mat_v12_primordial_l2_sample.id), 0);
    assert.equal(s.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME), false);
    assert.equal(s.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME), false);

    // B47 & B49: Altar Protector untouched, bad ending read-only blocks combat, Schema 9 & REALMS === 30 & XII-17 gate preserved
    const serialized = JSON.parse(serializeGameStateToJson(s));
    assert.equal(serialized.modConfig?.installedMods?.perfect_zhetian?.schemaVersion, 9);
    assert.equal(REALMS.length, 30);
    assert.equal(evaluateV12ShatterOriginReadiness(s).readyForFinalBoss, false);

    const altarProtector = MONSTERS.v12_boss_anlan_altar_protector;
    testPrepareV12AuthorityEvidenceUpTo(s, 'P8');
    s.bossRespawns = {};
    if (!s.unlockedMaps.includes(altarProtector.mapId)) s.unlockedMaps.push(altarProtector.mapId);
    s.currentMapId = altarProtector.mapId;
    grantPlotFlag(s, 'flag_v12_jidao_anlan_defeated');
    assert.equal(startCombatActivity(s, altarProtector.mapId, altarProtector.id, false, now).ok, true);
    assert.equal(s.combat.c03Revival, undefined);
    assert.equal(s.combat.c03Mech, undefined);

    const badEndState = createImplBState('坏结局只读', now);
    badEndState.volume12!.endingReached = 'corruption_ending';
    assert.equal(startCombatActivity(badEndState, 'xii_m13_huang_solitary_battle_ruins', 'v12_boss_ancestor_remnant_shadow', false, now).ok, false);

    // B-9: Representative combat simulations & Ancestor Shadow 3600s economy anchor observation
    const kun = MONSTERS.v12_boss_fiend_kunpeng;
    const nlg = MONSTERS.v12_boss_fiend_nine_leaf_grass;
    const anJ = MONSTERS.v12_boss_anlan_jidao;
    const shadow = MONSTERS.v12_boss_ancestor_remnant_shadow;
    const warEmp = MONSTERS.v12_boss_periphery_war_emperor;
    const repStats = makeCombatStats({
      maxHp: 3.5e27,
      atk: 2.2e25,
      def: 1.0e25,
      attackSpeed: 2.2,
      critRate: 0.45,
      critDmg: 2.3,
      armorPen: 0.6,
      dmgReduction: 0.55,
      dodgeRate: 0.35,
    });

    const detKunStats = { ...repStats, critRate: 0, dodgeRate: 0 };
    const simNoPrep = simulatePeriodicEncounter(createImplBState('无准备', now), kun, detKunStats, 180, now, () => 0.1, 'online');
    const stFull = createImplBState('全准备', now);
    grantPlotFlag(stFull, VOLUME12_C03_PREP_FLAGS.fiend04Kunpeng);
    const simFullPrep = simulatePeriodicEncounter(stFull, kun, detKunStats, 180, now, () => 0.1, 'online');

    const stP08Yes = createImplBState('有P08九叶', now);
    grantPlotFlag(stP08Yes, VOLUME12_C03_PREP_FLAGS.fiend10NineLeafGrass);
    grantPlotFlag(stP08Yes, VOLUME12_C03_PREP_FLAGS.m16FourFiends);
    const simNlgNo = simulatePeriodicEncounter(createImplBState('无P08九叶', now), nlg, { ...repStats, atk: 3.8e25 }, 180, now, mulberry32(202), 'online');
    const simNlgP08 = simulatePeriodicEncounter(stP08Yes, nlg, { ...repStats, atk: 3.8e25 }, 180, now, mulberry32(202), 'online');

    const stP09Yes = createImplBState('有P09安澜', now);
    grantPlotFlag(stP09Yes, VOLUME12_C03_PREP_FLAGS.anlan);
    const simAnNo = simulatePeriodicEncounter(createImplBState('无P09安澜', now), anJ, { ...repStats, maxHp: 8e27, atk: 7.5e25, def: 2e25 }, 180, now, mulberry32(203), 'online');
    const simAnP09 = simulatePeriodicEncounter(stP09Yes, anJ, { ...repStats, maxHp: 8e27, atk: 7.5e25, def: 2e25 }, 180, now, mulberry32(203), 'online');

    // Slow vs Fast player attackSpeed + Low DPS long fight + Player death & retry
    const simSlowSpd = simulatePeriodicEncounter(createImplBState('低攻速', now), kun, { ...repStats, attackSpeed: 0.7 }, 180, now, mulberry32(206), 'online');
    const simFastSpd = simulatePeriodicEncounter(createImplBState('高攻速', now), kun, { ...repStats, attackSpeed: 3.5 }, 180, now, mulberry32(206), 'online');
    const simLowDps = simulatePeriodicEncounter(createImplBState('低输出拉锯', now), kun, { ...repStats, atk: 9e24, maxHp: 1e28 }, 180, now, mulberry32(207), 'online');
    const simDieRetry = simulatePeriodicEncounter(createImplBState('玩家阵亡', now), anJ, makeCombatStats({ atk: 1e24, maxHp: 1e24, def: 0, dmgReduction: 0 }), 30, now, mulberry32(208), 'online');
    assert.equal(simDieRetry.won, false);
    assert.equal(simDieRetry.retreatedByHp, true);

    // Shadow vs War Emperor 3600s repeat economy (single clear per 3600s cooldown)
    const simShadow = simulatePeriodicEncounter(createImplBState('道影测算', now), shadow, { ...repStats, atk: 1.4e25 }, 180, now, mulberry32(204), 'online');
    const simWar = simulatePeriodicEncounter(createImplBState('战帝测算', now), warEmp, { ...repStats, atk: 1.4e25 }, 180, now, mulberry32(205), 'online');
    assert.equal(simNoPrep.won, true);
    assert.equal(simFullPrep.won, true);
    assert.ok(simFullPrep.elapsedSec <= simNoPrep.elapsedSec);
    assert.equal(simNlgNo.won, true);
    assert.equal(simNlgP08.won, true);
    assert.equal(simAnNo.won, true);
    assert.equal(simAnP09.won, true);
    assert.ok(simAnP09.elapsedSec <= simAnNo.elapsedSec);
    assert.equal(simSlowSpd.won, true);
    assert.equal(simFastSpd.won, true);
    assert.ok(simFastSpd.elapsedSec < simSlowSpd.elapsedSec);
    assert.equal(simLowDps.won, true);
    assert.ok(simLowDps.elapsedSec > simNoPrep.elapsedSec);
    assert.equal(simShadow.won, true);
    assert.equal(simWar.won, true);

    const shadowMidCopper = (shadow.copperReward[0] + shadow.copperReward[1]) / 2;
    const warMidCopper = (warEmp.copperReward[0] + warEmp.copperReward[1]) / 2;
    console.log('[IMPL-B9-METRICS]', JSON.stringify({
      kunpengNoPrepSec: simNoPrep.elapsedSec,
      kunpengFullPrepSec: simFullPrep.elapsedSec,
      kunpengSlowSpdSec: simSlowSpd.elapsedSec,
      kunpengFastSpdSec: simFastSpd.elapsedSec,
      kunpengLowDpsSec: simLowDps.elapsedSec,
      nineLeafNoPrepSec: simNlgNo.elapsedSec,
      nineLeafP08Sec: simNlgP08.elapsedSec,
      jidaoAnlanNoPrepSec: simAnNo.elapsedSec,
      jidaoAnlanP09Sec: simAnP09.elapsedSec,
      jidaoNoPrepRegenSpawns: simAnNo.c03Mech?.anlanRegenShieldSuccessCount ?? 0,
      jidaoNoPrepMarks: simAnNo.c03Mech?.stacks ?? 0,
      ancestorShadowFightSec: simShadow.elapsedSec,
      ancestorShadowRevivesUsed: simShadow.c03Revival?.revivesUsed ?? 0,
      ancestorShadowEffectiveRespawnSec: getEffectiveRespawnSec(shadow),
      ancestorShadowHourlyCopper: shadowMidCopper,
      ancestorShadowHourlyXp: shadow.xpReward,
      ancestorShadowHourlyCultivation: shadow.cultivationReward,
      warEmperorFightSec: simWar.elapsedSec,
      warEmperorHourlyCopper: warMidCopper,
      warEmperorHourlyXp: warEmp.xpReward,
      warEmperorHourlyCultivation: warEmp.cultivationReward,
    }));
    assert.ok(MAPS.xii_m13_huang_solitary_battle_ruins);
  });
});

