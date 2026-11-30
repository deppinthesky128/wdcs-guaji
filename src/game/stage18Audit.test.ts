import test from 'node:test';
import assert from 'node:assert/strict';

import { VOLUME11_MONSTERS } from './data/aboveHeavensWorldData';
import { IMMORTAL_KING_TRUE_PROFILES } from './data/warCampaignData';
import {
  getRealmBenchmark,
  SPECIAL_BOSS_CALIBRATION_TABLE,
} from './data/globalBalanceData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { TALENTS } from './data/talentsData';
import { QUESTS } from './data/techniques';
import { getTitleDefinition } from './data/titlesData';
import { checkAboveHeavensEntryEligibility } from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import {
  auditAll30RealmPlayerPanels,
  buildBenchmarkPlayerStateForRealm,
} from './systems/globalBalanceAuditSystem';
import { getDisplayMonster } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { createInitialGameState, parseSaveJson } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { computeTitleStatBonuses, equipTitle, syncUnlockedTitles } from './systems/titlesSystem';
import { computeExpectedActiveSkillMult } from './systems/v11CombatBalance';

const FIXED_RNG = () => 0.5;

test('Stage 18 Test 1: Special Boss Registry Integrity, 20-ID Audit & Canon Protection Invariants', () => {
  const actual12Ids = [
    'special_boss_cangdi',
    'special_boss_hongdi',
    'special_boss_yudi',
    'special_boss_mieshi',
    'special_boss_corpse_emperor',
    'special_boss_butcher',
    'special_boss_burial_lord',
    'special_boss_ruthless_empress',
    'special_boss_wushi_emperor',
    'special_boss_cao_yusheng',
    'special_boss_pollen_empress',
    'special_boss_copper_coffin_lord',
  ];

  // Phantom IDs from the erroneous Stage 15 implementation-report table must NOT exist anywhere
  const phantomReportIds = [
    'special_boss_mie_shilaoren',
    'special_boss_anlan',
    'special_boss_yutuo',
    'special_boss_shihai_xiandi',
    'special_boss_gaoyuan_shizu',
    'special_boss_ye_tiandi',
    'special_boss_henren',
    'special_boss_wushi',
  ];

  for (const id of actual12Ids) {
    assert.ok(MONSTERS[id], `Actual special boss ${id} must be registered in MONSTERS`);
    assert.equal(MONSTERS[id].isSpecialBoss, true, `${id} must have isSpecialBoss: true`);
    assert.ok(
      SPECIAL_BOSS_CALIBRATION_TABLE.some((s) => s.id === id && s.status === 'applied'),
      `${id} must be applied in SPECIAL_BOSS_CALIBRATION_TABLE`
    );
  }

  for (const id of phantomReportIds) {
    assert.equal(MONSTERS[id], undefined, `Phantom boss ID ${id} must not exist in MONSTERS`);
    assert.equal(
      SPECIAL_BOSS_CALIBRATION_TABLE.some((s) => s.id === id),
      false,
      `Phantom boss ID ${id} must not exist in SPECIAL_BOSS_CALIBRATION_TABLE`
    );
    assert.equal(
      QUESTS.some((q) => q.objectives.some((o) => o.targetId === id)),
      false,
      `Phantom boss ID ${id} must not be referenced in QUESTS`
    );
  }

  // Canon protection invariants
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable, false);
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.yutuo.challengeable, false);
  const fresh = createInitialGameState('canon_check', 1000);
  toggleModPack(fresh, 'perfect_zhetian', true);
  assert.equal(fresh.seaOfRealms?.aboveHeavensSealed, true);
  assert.equal(fresh.ultimateAncientLand?.aboveHeavensSealed, true);
  assert.equal(fresh.ultimateAncientLand?.ultimateCoreDeepSealed, true);
  assert.equal(fresh.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
  assert.equal(fresh.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
});

test('Stage 18 Test 2: R00-R29 Auditor Curve Eliminates R12->R13 Cross-Volume Leak & R00 Gated Talent Leak', () => {
  const reachablePanels = auditAll30RealmPlayerPanels({ modEnabled: true, mode: 'reachable' });
  const theoreticalPanels = auditAll30RealmPlayerPanels({ modEnabled: true, mode: 'theoretical' });

  assert.equal(reachablePanels.length, 30);
  assert.equal(theoreticalPanels.length, 30);

  // R12 -> R13 in reachable audit must grow smoothly (< 10x), NOT jump 5 orders of magnitude (175,588x)
  const r12 = reachablePanels[12];
  const r13 = reachablePanels[13];
  assert.ok(
    r13.atk / r12.atk < 10,
    `Reachable R13/R12 ATK ratio (${(r13.atk / r12.atk).toFixed(2)}x) must not jump cross-volume`
  );
  assert.ok(
    r13.maxHp / r12.maxHp < 10,
    `Reachable R13/R12 HP ratio (${(r13.maxHp / r12.maxHp).toFixed(2)}x) must not jump cross-volume`
  );

  // R00 reachable benchmark must NOT equip R02 mine_cave eq_hawk_eyewear or unlock EX/UEX talents
  const r0State = buildBenchmarkPlayerStateForRealm(0, { modEnabled: true });
  assert.notEqual(r0State.equipment.eyewear?.itemId, 'eq_hawk_eyewear');
  for (const tid of Object.keys(r0State.talents.entries)) {
    const def = TALENTS[tid];
    assert.ok(def);
    assert.ok(
      !['UR', 'EX', 'EX+', 'EX++', 'EX+++', 'UEX'].includes(def.tier),
      `R00 reachable benchmark must not unlock high-tier gated talent ${tid} (${def.tier})`
    );
  }
});

test('Stage 18 Test 3: Title Library 1/4 Passive Bonus Across All 8 Required Scenarios & Legacy Migration', () => {
  const t1 = '北海踏浪·鲲鹏传人';
  const t2 = '虚神界·奇童论道友';
  const d1 = getTitleDefinition(t1).equippedBonuses;
  const d2 = getTitleDefinition(t2).equippedBonuses;

  // 1. No title
  const s1 = createInitialGameState('s1', 1000);
  const baseStats = computeDerivedStats(s1);
  assert.equal(computeTitleStatBonuses(s1).total.atkPct, 0);

  // 2. 1 unequipped title -> exact 1/4 passive
  const s2 = createInitialGameState('s2', 1000);
  s2.combatBuild.unlockedTitles = [t1];
  const b2 = computeTitleStatBonuses(s2);
  assert.ok(Math.abs(b2.passive.atkPct - (d1.atkPct ?? 0) * 0.25) < 1e-9);
  assert.equal(b2.equipped.atkPct, 0);
  assert.ok(computeDerivedStats(s2).atk > baseStats.atk);

  // 3. 2 unequipped titles -> exact sum of 1/4 passives
  const s3 = createInitialGameState('s3', 1000);
  s3.combatBuild.unlockedTitles = [t1, t2];
  const b3 = computeTitleStatBonuses(s3);
  assert.ok(
    Math.abs(b3.passive.atkPct - ((d1.atkPct ?? 0) + (d2.atkPct ?? 0)) * 0.25) < 1e-9
  );

  // 4. Equip 1 owned title -> 100% equipped + 1/4 passive
  equipTitle(s3, t1);
  const b4 = computeTitleStatBonuses(s3);
  assert.ok(Math.abs(b4.total.atkPct - ((d1.atkPct ?? 0) + b3.passive.atkPct)) < 1e-9);
  assert.ok(computeDerivedStats(s3).atk > computeDerivedStats(s2).atk);

  // 5. Switch equipped title -> equipped switches to t2 while passive keeps both
  equipTitle(s3, t2);
  const b5 = computeTitleStatBonuses(s3);
  assert.equal(b5.activeTitle, t2);
  assert.ok(Math.abs(b5.equipped.atkPct - (d2.atkPct ?? 0)) < 1e-9);
  assert.ok(Math.abs(b5.passive.atkPct - b3.passive.atkPct) < 1e-9);

  // 6. Unequip -> equipped becomes 0, passive preserved
  equipTitle(s3, null);
  const b6 = computeTitleStatBonuses(s3);
  assert.equal(b6.activeTitle, null);
  assert.equal(b6.equipped.atkPct, 0);
  assert.ok(Math.abs(b6.passive.atkPct - b3.passive.atkPct) < 1e-9);

  // 7. Duplicate title deduplication
  s3.combatBuild.unlockedTitles.push(t1, t1, t2);
  const deduped = syncUnlockedTitles(s3);
  assert.deepEqual(deduped, [t1, t2]);

  // 8. Legacy save migration (missing unlockedTitles, only activeTitle)
  const legacyRaw = structuredClone(createInitialGameState('legacy_title', 1000)) as any;
  delete legacyRaw.combatBuild.unlockedTitles;
  legacyRaw.combatBuild.activeTitle = t1;
  const migrated = parseSaveJson(JSON.stringify(legacyRaw));
  assert.ok(migrated);
  assert.deepEqual(migrated.combatBuild.unlockedTitles, [t1]);
  assert.equal(migrated.combatBuild.activeTitle, t1);
  assert.equal(computeDerivedStats(migrated).atk, computeDerivedStats(buildEquippedOne(t1)).atk);
});

function buildEquippedOne(titleName: string) {
  const s = createInitialGameState('legacy_title', 1000);
  s.combatBuild.unlockedTitles = [titleName];
  equipTitle(s, titleName);
  return s;
}

test('Stage 18 Test 4: Online/Offline Elemental Parity, ArmorPen Floor & Mod-OFF Skill Isolation', () => {
  // 1) Mod-OFF must isolate Mod active skills even if marked equipped in techniques
  const modOffState = createInitialGameState('mod_off_skill', 1000);
  toggleModPack(modOffState, 'perfect_zhetian', true);
  modOffState.techniques['tech_six_reincarnation'] = {
    id: 'tech_six_reincarnation',
    level: 100,
    proficiency: 0,
    equipped: true,
  };
  const vanillaBaseline = createInitialGameState('vanilla_baseline', 1000);
  const stVanilla = computeDerivedStats(vanillaBaseline);
  // Force Mod flag OFF directly to simulate legacy/unsanitized state
  modOffState.settings.enabledMods.perfect_zhetian = false;
  const stOff = computeDerivedStats(modOffState);
  assert.equal(
    computeExpectedActiveSkillMult(modOffState, stOff),
    computeExpectedActiveSkillMult(vanillaBaseline, stVanilla),
    'Disabled Mod technique must not boost offline active skill multiplier'
  );

  // 2) Elemental weapon overcome & countered online/offline parity <= 5%
  for (const weaponId of ['eq_immortal_gold_sword', 'eq_beihai_shark_blade']) {
    const sOn = buildBenchmarkPlayerStateForRealm(19, { modEnabled: true });
    sOn.settings.autoCastSkills = false;
    sOn.settings.autoEatThreshold = 0;
    sOn.equipment.weapon = {
      uid: 'test_wpn',
      itemId: weaponId,
      quantity: 1,
      rarity: ITEMS[weaponId].rarity,
      enhanceLevel: 0,
      locked: false,
    };
    sOn.unlockedMaps.push('prov_fire_state');
    const st = computeDerivedStats(sOn);
    const mob = getDisplayMonster(sOn, 'boss_v4_fire_sovereign')!;
    startCombatActivity(sOn, 'prov_fire_state', 'boss_v4_fire_sovereign', false);

    const bigHp = Math.max(mob.hp, st.atk) * 1e6;
    sOn.combat.monsterHp = bigHp;
    sOn.combat.monsterMaxHp = bigHp;
    sOn.currentHp = st.maxHp * 1e6;
    let totalDmg = 0;
    let hits = 0;
    for (let i = 0; i < 2000 && hits < 20; i++) {
      const prev = sOn.combat.monsterHp;
      const ev = tickCombat(sOn, 0.05, FIXED_RNG);
      if (ev.playerHit) {
        totalDmg += prev - sOn.combat.monsterHp;
        hits++;
        sOn.combat.monsterHp = bigHp;
      }
      sOn.currentHp = st.maxHp * 1e6;
      sOn.combat.monsterAttackTimer = 0;
    }
    const interval = Math.max(0.35, 1 / Math.max(0.3, st.attackSpeed));
    const rawDps = totalDmg / hits / interval;
    const critRed = Math.max(0, Math.min(0.95, mob.critDmgReduction ?? 0));
    const expCrit = 1 + st.critRate * Math.max(0, st.critDmg - 1) * (1 - critRed);
    const fixCrit = 0.5 < st.critRate ? 1 + Math.max(0, st.critDmg - 1) * (1 - critRed) : 1;
    const comboCoeff = st.activeStyleId === 'sword' || st.kunpengStage >= 4 ? 0.48 : 0.35;
    const expCombo = 1 + st.comboRate * comboCoeff;
    const fixCombo = 0.5 < st.comboRate ? 1 + comboCoeff : 1;
    const expHit = Math.max(0.55, Math.min(0.98, st.hitRate - mob.dodgeRate * 0.6));
    const expExec = 1 + st.executeDmg * 0.35;
    const onlineDps = rawDps * (expCrit / fixCrit) * (expCombo / fixCombo) * expHit * expExec;
    const onlineTtk = mob.hp / Math.max(1, onlineDps);

    const runOff = (sec: number) => {
      const sOff = structuredClone(sOn);
      sOff.currentHp = st.maxHp * 1e6;
      sOff.currentQi = st.maxQi;
      sOff.activity = {
        type: 'combat',
        mapId: 'prov_fire_state',
        monsterId: 'boss_v4_fire_sovereign',
        targetTier: mob.tier,
        autoContinue: false,
      };
      const rep = calculateAndApplyOfflineProgress(sOff, sec, FIXED_RNG);
      return Boolean(rep && rep.kills >= 1);
    };

    assert.ok(onlineTtk >= 15);
    assert.equal(
      runOff(Math.floor(onlineTtk * 0.94)),
      false,
      `${weaponId} offline killed too fast vs online TTK ${onlineTtk.toFixed(1)}s`
    );
    assert.equal(
      runOff(Math.ceil(onlineTtk * 1.06)),
      true,
      `${weaponId} offline killed too slow vs online TTK ${onlineTtk.toFixed(1)}s`
    );
  }
});

test('Stage 18 Test 5: V11-R2 Protection, 15 Weird Entities Isolation & Entry Gate Integrity', () => {
  const probe = createInitialGameState('v11_guard', 1000);
  toggleModPack(probe, 'perfect_zhetian', true);

  const v11List = Object.values(VOLUME11_MONSTERS);
  assert.equal(v11List.length, 15);
  assert.equal(MONSTERS['v11_boss_source_reflection'].hp, 1e15);
  assert.equal(MONSTERS['v11_boss_beginningless_shadow'].hp, 5e15);

  for (const v11Mob of v11List) {
    const disp = getDisplayMonster(probe, v11Mob.id)!;
    assert.equal(disp.hp, v11Mob.hp, `${v11Mob.id} must not be overwritten by R00-R29 benchmark`);
    assert.equal(disp.atk, v11Mob.atk);
    assert.equal(disp.def, v11Mob.def);
  }

  // Entry gate requires realmIndex >= 27 AND flag_v11_above_heavens_coords
  probe.realmIndex = 26;
  probe.stage = 'immortal';
  probe.lore.plotFlags = ['flag_v11_above_heavens_coords'];
  assert.equal(checkAboveHeavensEntryEligibility(probe).eligible, false);

  probe.realmIndex = 27;
  probe.lore.plotFlags = [];
  assert.equal(checkAboveHeavensEntryEligibility(probe).eligible, false);

  probe.lore.plotFlags = ['flag_v11_above_heavens_coords'];
  assert.equal(checkAboveHeavensEntryEligibility(probe).eligible, true);

  // R27 benchmark must stay separate from V11 boss values
  assert.ok(getRealmBenchmark(27).boss.hp > 1e19);
  assert.equal(MAPS['v11_reflection_seal_domain'].unlockCondition?.minRealmIndex, 27);
});
