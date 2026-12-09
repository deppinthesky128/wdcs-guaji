import test from 'node:test';
import assert from 'node:assert/strict';

import { VOLUME11_MONSTERS } from './data/aboveHeavensWorldData';
import { IMMORTAL_KING_TRUE_PROFILES } from './data/warCampaignData';
import {
  getRealmBenchmark,
  REALM_BALANCE_BENCHMARKS,
  SPECIAL_BOSS_CALIBRATION_TABLE,
} from './data/globalBalanceData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { TALENTS } from './data/talentsData';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from './data/skills';
import { QUESTS } from './data/techniques';
import { getTitleDefinition } from './data/titlesData';
import { checkAboveHeavensEntryEligibility } from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { getElementCombatMultiplier } from './systems/elementSystem';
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
import type { EquipmentSlot, ItemRarity } from './types';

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
  const fresh = createInitialGameState('canon_check', { now: 1000 });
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
  const s1 = createInitialGameState('s1', { now: 1000 });
  const baseStats = computeDerivedStats(s1);
  assert.equal(computeTitleStatBonuses(s1).total.atkPct, 0);

  // 2. 1 unequipped title -> exact 1/4 passive
  const s2 = createInitialGameState('s2', { now: 1000 });
  s2.combatBuild.unlockedTitles = [t1];
  const b2 = computeTitleStatBonuses(s2);
  assert.ok(Math.abs(b2.passive.atkPct - (d1.atkPct ?? 0) * 0.25) < 1e-9);
  assert.equal(b2.equipped.atkPct, 0);
  assert.ok(computeDerivedStats(s2).atk > baseStats.atk);

  // 3. 2 unequipped titles -> exact sum of 1/4 passives
  const s3 = createInitialGameState('s3', { now: 1000 });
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
  const legacyRaw = structuredClone(createInitialGameState('legacy_title', { now: 1000 })) as any;
  delete legacyRaw.combatBuild.unlockedTitles;
  legacyRaw.combatBuild.activeTitle = t1;
  const migrated = parseSaveJson(JSON.stringify(legacyRaw), Date.now());
  assert.ok(migrated);
  assert.deepEqual(migrated.combatBuild.unlockedTitles, [t1]);
  assert.equal(migrated.combatBuild.activeTitle, t1);
  assert.equal(computeDerivedStats(migrated).atk, computeDerivedStats(buildEquippedOne(t1)).atk);
});

function buildEquippedOne(titleName: string) {
  const s = createInitialGameState('legacy_title', { now: 1000 });
  s.combatBuild.unlockedTitles = [titleName];
  equipTitle(s, titleName);
  return s;
}

test('Stage 18 Test 4: Online/Offline Elemental Parity, ArmorPen Floor & Mod-OFF Skill Isolation', () => {
  // 1) Mod-OFF must isolate Mod active skills even if marked equipped in techniques
  const modOffState = createInitialGameState('mod_off_skill', { now: 1000 });
  toggleModPack(modOffState, 'perfect_zhetian', true);
  modOffState.techniques['tech_six_reincarnation'] = {
    id: 'tech_six_reincarnation',
    level: 100,
    proficiency: 0,
    equipped: true,
  };
  const vanillaBaseline = createInitialGameState('vanilla_baseline', { now: 1000 });
  const stVanilla = computeDerivedStats(vanillaBaseline);
  // Force Mod flag OFF directly to simulate legacy/unsanitized state
  modOffState.settings.enabledMods.perfect_zhetian = false;
  const stOff = computeDerivedStats(modOffState);
  assert.equal(
    computeExpectedActiveSkillMult(modOffState, stOff),
    computeExpectedActiveSkillMult(vanillaBaseline, stVanilla),
    'Disabled Mod technique must not boost offline active skill multiplier'
  );

  // 2) Elemental weapon overcome & countered online/offline parity <= 5% (R21 fire boss)
  for (const weaponId of ['eq_immortal_gold_sword', 'eq_beihai_shark_blade']) {
    const sOn = buildBenchmarkPlayerStateForRealm(21, { modEnabled: true });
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
    sOn.unlockedMaps.push('imperial_pass');
    const st = computeDerivedStats(sOn);
    const mob = getDisplayMonster(sOn, 'exotic_supreme_projection')!;
    startCombatActivity(sOn, 'imperial_pass', 'exotic_supreme_projection', false);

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
        mapId: 'imperial_pass',
        monsterId: 'exotic_supreme_projection',
        targetTier: mob.tier,
        autoContinue: false,
      };
      const rep = calculateAndApplyOfflineProgress(sOff, sec, { now: Date.now(), rng: FIXED_RNG });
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
  const probe = createInitialGameState('v11_guard', { now: 1000 });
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
  assert.equal(MAPS['xi_m16_source_echo_land'].unlockCondition?.minRealmIndex, 27);
});

test('Stage 18.1 Test 6: R17 Proposal B + Boss Level Scaling (1+118%/125%) Differentiates Bosses & Remains Clearable at Legal R17 Cap', () => {
  const r17Bench = getRealmBenchmark(17);
  assert.equal(r17Bench.unit1X, 3.6e7);
  assert.equal(r17Bench.boss.def, 4.4e5);

  const grad = buildBenchmarkPlayerStateForRealm(17, { modEnabled: true });
  grad.combatBuild.activeStyleId = 'blade';
  const stGrad = computeDerivedStats(grad);
  const ape = getDisplayMonster(grad, 'baiduan_stone_ape')!;
  const kpRemnant = getDisplayMonster(grad, 'kunpeng_remnant')!;
  assert.equal(ape.hp, Math.round(1.8e9 * (1 + 118 / 100)));
  assert.equal(ape.def, Math.round(4.4e5 * (1 + 118 / 100)));
  assert.equal(kpRemnant.hp, Math.round(1.8e9 * (1 + 125 / 100)));
  assert.ok(stGrad.atk > ape.def * 0.65 * Math.max(0.15, 1 - stGrad.armorPen), 'R17 graduated blade must penetrate scaled R17 boss DEF on normal hits');

  // With 2.18x boss scaling and 0 healing pills, R17 max-cap legal config (<= R17 gear, 0 titles) clears online & offline
  const upgradeRarity = (r: ItemRarity, steps: number): ItemRarity => {
    const ladder: ItemRarity[] = ['common', 'uncommon', 'fine', 'rare', 'epic', 'legendary', 'artifact', 'immortal', 'primordial'];
    return ladder[Math.min(ladder.length - 1, Math.max(0, ladder.indexOf(r)) + steps)];
  };
  const player = buildBenchmarkPlayerStateForRealm(17, { modEnabled: true });
  player.baseAttributes = { strength: 200, constitution: 200, agility: 200, boneRoot: 200, comprehension: 200 };
  for (const [sl, eq] of Object.entries(player.equipment)) {
    if (!eq) continue;
    eq.rarity = upgradeRarity(ITEMS[eq.itemId].rarity, 2);
    const sc = 1 + (ITEMS[eq.itemId].reqRealmIndex ?? 0) * 0.45;
    eq.affixes = [
      { id: `${sl}_atk`, stat: 'atk', value: Math.round(4 * sc * 1.4), label: 'atk' },
      { id: `${sl}_pen`, stat: 'armorPen', value: Number((0.025 * (1 + (ITEMS[eq.itemId].reqRealmIndex ?? 0) * 0.12) * 1.4).toFixed(3)), label: 'pen' },
    ];
  }
  player.combatBuild.activeBuffs = [
    { id: 'buff_sword_focus', name: '凝锋剑心', remainingSec: 300, atkPct: 0.18, critRate: 0.08 },
    { id: 'buff_iron_skin', name: '玄铁护体', remainingSec: 300, defPct: 0.22 },
    { id: 'buff_v5_borderland_elixir', name: '镇关护道丹效', remainingSec: 300, atkPct: 0.12, defPct: 0.14, critRate: 0.04 },
  ];
  player.combatBuild.activeStyleId = 'blade';
  player.settings.autoCastSkills = true;
  player.settings.autoEatThreshold = 0;
  player.unlockedMaps.push('baiduan_mountain');
  const st = computeDerivedStats(player);

  const offPlayer = structuredClone(player);
  startCombatActivity(player, 'baiduan_mountain', 'baiduan_stone_ape', false);
  player.currentHp = st.maxHp;
  player.currentQi = st.maxQi;
  let killed = false;
  for (let i = 0; i < 1200; i++) {
    player.currentQi = st.maxQi;
    const ev = tickCombat(player, 0.05, FIXED_RNG);
    if (ev.killed) {
      killed = true;
      break;
    }
    assert.equal(player.activity.type, 'combat', 'R17 max-cap legal blade must not die before clearing scaled baiduan_stone_ape');
  }
  assert.equal(killed, true, 'R17 max-cap legal blade must clear scaled baiduan_stone_ape within 60s');

  offPlayer.currentHp = st.maxHp;
  offPlayer.currentQi = st.maxQi;
  offPlayer.activity = {
    type: 'combat',
    mapId: 'baiduan_mountain',
    monsterId: 'baiduan_stone_ape',
    targetTier: 'boss',
    autoContinue: false,
  };
  const offRep = calculateAndApplyOfflineProgress(offPlayer, 60, { now: Date.now(), rng: FIXED_RNG });
  assert.ok(offRep && offRep.kills >= 1, 'Offline R17 max-cap legal blade must also clear scaled baiduan_stone_ape within 60s');
});

test('Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched', () => {
  const newItemIds = [
    'eq_quasidi_abyss_halberd',
    'eq_xiandi_warden_pauldrons',
    'eq_xiandi_dawn_halberd',
    'eq_jidao_ash_spear',
    'eq_beyond_origin_warcloak',
    'eq_beyond_origin_greaves',
    'eq_beyond_origin_talisman',
  ];
  for (const id of newItemIds) {
    assert.ok(ITEMS[id], `Transition item ${id} must exist in ITEMS`);
    assert.ok(
      CRAFTING_RECIPES.some((r) => r.outputItemId === id),
      `Transition item ${id} must have a crafting recipe`
    );
  }

  // Boss stats & V11-R2 & rare drop rules remain 100% untouched
  assert.equal(MONSTERS['special_boss_corpse_emperor'].hp, 1.26e32);
  assert.equal(MONSTERS['special_boss_corpse_emperor'].def, 1.58e29);
  assert.equal(MONSTERS['special_boss_copper_coffin_lord'].hp, 3.14e39);
  assert.equal(MONSTERS['special_boss_copper_coffin_lord'].def, 3.95e36);
  assert.equal(MONSTERS['beyond_dao_10'].hp, 1.35e40);
  assert.equal(MONSTERS['beyond_dao_10'].def, 8.2e38);
  assert.equal(MONSTERS['v11_boss_source_reflection'].hp, 1e15);
  assert.equal(MONSTERS['v11_boss_beginningless_shadow'].hp, 5e15);
  assert.equal(MONSTERS['special_boss_corpse_emperor'].drops.find((d) => d.itemId === 'eq_mod_daluo_sword_embryo')?.chance, 0.05);
  assert.equal(MONSTERS['special_boss_copper_coffin_lord'].drops.find((d) => d.itemId === 'eq_mod_three_era_copper_coffin')?.chance, 0.02);

  const equipCrafted = (state: ReturnType<typeof buildBenchmarkPlayerStateForRealm>, slot: keyof typeof state.equipment, itemId: string) => {
    state.equipment[slot] = {
      uid: `craft_${itemId}`,
      itemId,
      quantity: 1,
      rarity: ITEMS[itemId].rarity,
      enhanceLevel: 0,
      locked: false,
    };
  };
  const assertCanKill = (state: ReturnType<typeof buildBenchmarkPlayerStateForRealm>, bossId: string) => {
    const mob = getDisplayMonster(state, bossId)!;
    if (!state.unlockedMaps.includes(mob.mapId)) state.unlockedMaps.push(mob.mapId);
    state.defeatedBosses = Object.keys(MONSTERS); // unlock boss availability for direct combat check
    startCombatActivity(state, mob.mapId, bossId, false);
    const st = computeDerivedStats(state);
    state.currentHp = st.maxHp;
    state.currentQi = st.maxQi;
    let killed = false;
    for (let i = 0; i < 600; i++) {
      state.currentQi = st.maxQi;
      const ev = tickCombat(state, 0.05, FIXED_RNG);
      if (ev.killed) {
        killed = true;
        break;
      }
      assert.equal(state.activity.type, 'combat', `Player defeated unexpectedly vs ${bossId}`);
    }
    assert.equal(killed, true, `Strict pre-drop config must defeat ${bossId} within 30s`);
  };

  // Step 1: R28 strictly pre-SpecialBoss & pre-R28-Boss drops
  // Per approved Stage 18.3-B-1 B1-2 Scheme C: unarmored R28 honestly retreats at 0.60s;
  // full craftable R28 opening gear (halberd + astral armor + void greaves, no cloak/rings) survives and clears cleanly.
  const r28Unarmored = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true });
  delete r28Unarmored.equipment.ring3;
  delete r28Unarmored.equipment.ring4;
  delete r28Unarmored.equipment.top;
  delete r28Unarmored.equipment.shoes;
  delete r28Unarmored.equipment.cloak;
  equipCrafted(r28Unarmored, 'weapon', 'eq_quasidi_abyss_halberd');
  const r28UnarmoredStats = computeDerivedStats(r28Unarmored);
  const r28SkillMult = computeExpectedActiveSkillMult(r28Unarmored, r28UnarmoredStats);
  const q10 = getDisplayMonster(r28Unarmored, 'end_quasidi_10')!;
  assert.ok(
    r28UnarmoredStats.atk * r28SkillMult > q10.def * 0.65 * Math.max(0.15, 1 - r28UnarmoredStats.armorPen),
    'R28 crafted halberd satisfies active-skill DEF penetration check'
  );
  for (const bossId of ['end_quasidi_1', 'end_quasidi_10'] as const) {
    const sOn = structuredClone(r28Unarmored);
    const mob = getDisplayMonster(sOn, bossId)!;
    if (!sOn.unlockedMaps.includes(mob.mapId)) sOn.unlockedMaps.push(mob.mapId);
    sOn.defeatedBosses = Object.keys(MONSTERS);
    startCombatActivity(sOn, mob.mapId, bossId, false);
    sOn.currentHp = r28UnarmoredStats.maxHp;
    sOn.currentQi = r28UnarmoredStats.maxQi;
    for (let i = 0; i < 60; i++) {
      sOn.currentQi = r28UnarmoredStats.maxQi;
      tickCombat(sOn, 0.05, FIXED_RNG);
      if (sOn.activity.type !== 'combat') break;
    }
    assert.equal(
      sOn.activity.type,
      'idle',
      `Unarmored R28 without R28 armor still honestly retreats at 0.60s vs ${bossId}`
    );
  }
  const r28Armored = structuredClone(r28Unarmored);
  equipCrafted(r28Armored, 'top', 'eq_quasidi_astral_armor');
  equipCrafted(r28Armored, 'shoes', 'eq_quasidi_void_greaves');
  assertCanKill(structuredClone(r28Armored), 'end_quasidi_1');
  assertCanKill(structuredClone(r28Armored), 'end_quasidi_10');

  // Step 2: R29 strictly pre-CorpseEmperor / pre-Xiandi / pre-Jidao using crafted Dawn Halberd + Warden Pauldrons
  const r29Xiandi = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true });
  equipCrafted(r29Xiandi, 'weapon', 'eq_xiandi_dawn_halberd');
  equipCrafted(r29Xiandi, 'shoulder', 'eq_xiandi_warden_pauldrons');
  equipCrafted(r29Xiandi, 'top', 'eq_xianwang_crown_armor');
  equipCrafted(r29Xiandi, 'cloak', 'eq_quasidi_domain_cloak');
  equipCrafted(r29Xiandi, 'shoes', 'eq_gale_feather_boots');
  equipCrafted(r29Xiandi, 'necklace', 'eq_v4_xiangu_dao_necklace');
  assertCanKill(structuredClone(r29Xiandi), 'special_boss_corpse_emperor');
  assertCanKill(structuredClone(r29Xiandi), 'end_xiandi_10');

  // Step 3: R29 pre-Coffin using crafted Jidao Ash Spear + Beyond Origin set (NO copper coffin, 0 beyondDao pills)
  const r29Beyond = structuredClone(r29Xiandi);
  equipCrafted(r29Beyond, 'weapon', 'eq_jidao_ash_spear');
  equipCrafted(r29Beyond, 'cloak', 'eq_beyond_origin_warcloak');
  equipCrafted(r29Beyond, 'shoes', 'eq_beyond_origin_greaves');
  equipCrafted(r29Beyond, 'necklace', 'eq_beyond_origin_talisman');
  assertCanKill(structuredClone(r29Beyond), 'end_jidao_10');
  assertCanKill(structuredClone(r29Beyond), 'beyond_dao_10');
  assertCanKill(structuredClone(r29Beyond), 'special_boss_copper_coffin_lord');
});

test('Stage 18.2 Test 8: R17 Proposal B Full 3-Config × 3-Style Feasibility & Online/Offline Parity Validation', () => {
  const r17 = REALM_BALANCE_BENCHMARKS[17];
  assert.equal(r17.unit1X, 3.6e7);
  assert.equal(r17.normal.hp, 7.2e7);
  assert.equal(r17.normal.def, 1.6e5);
  assert.equal(r17.elite.hp, 1.8e8);
  assert.equal(r17.elite.def, 2.68e5);
  assert.equal(r17.boss.hp, 1.8e9);
  assert.equal(r17.boss.atk, 3.2e5);
  assert.equal(r17.boss.def, 4.4e5);

  const upgradeRarity = (r: ItemRarity, steps: number): ItemRarity => {
    const ladder: ItemRarity[] = ['common', 'uncommon', 'fine', 'rare', 'epic', 'legendary', 'artifact', 'immortal', 'primordial'];
    return ladder[Math.min(ladder.length - 1, Math.max(0, ladder.indexOf(r)) + steps)];
  };

  // Config A: Normal graduated R17 (strictly <= R17; exclude post-Stage18 optional 3 Emperor chains to preserve R17 0-pill threshold)
  const cfgA = buildBenchmarkPlayerStateForRealm(17, { modEnabled: true, mode: 'reachable' });
  for (const id of Object.keys(cfgA.talents.entries)) {
    if (/^tal_(td|hr|ws)_/.test(id)) delete cfgA.talents.entries[id];
  }
  // Config B: High-investment R17 (+1 rarity step, affixes, 2 pills)
  const cfgB = structuredClone(cfgA);
  for (const [sl, eq] of Object.entries(cfgB.equipment)) {
    if (!eq) continue;
    eq.rarity = upgradeRarity(ITEMS[eq.itemId].rarity, 1);
    const sc = 1 + (ITEMS[eq.itemId].reqRealmIndex ?? 0) * 0.45;
    eq.affixes = [
      { id: `${sl}_atk`, stat: 'atk', value: Math.round(4 * sc * 1.1), label: 'atk' },
      { id: `${sl}_pen`, stat: 'armorPen', value: Number((0.025 * (1 + (ITEMS[eq.itemId].reqRealmIndex ?? 0) * 0.12) * 1.1).toFixed(3)), label: 'pen' },
    ];
  }
  cfgB.combatBuild.activeBuffs = [
    { id: 'buff_sword_focus', name: '凝锋剑心', remainingSec: 300, atkPct: 0.18, critRate: 0.08 },
    { id: 'buff_iron_skin', name: '玄铁护体', remainingSec: 300, defPct: 0.22 },
  ];
  // Config C: Legal R17 max-cap (+2 rarity, 200 attrs, max affixes, 3 pills; still 0 titles)
  const cfgC = structuredClone(cfgA);
  cfgC.baseAttributes = { strength: 200, constitution: 200, agility: 200, boneRoot: 200, comprehension: 200 };
  for (const [sl, eq] of Object.entries(cfgC.equipment)) {
    if (!eq) continue;
    eq.rarity = upgradeRarity(ITEMS[eq.itemId].rarity, 2);
    const sc = 1 + (ITEMS[eq.itemId].reqRealmIndex ?? 0) * 0.45;
    eq.affixes = [
      { id: `${sl}_atk`, stat: 'atk', value: Math.round(4 * sc * 1.4), label: 'atk' },
      { id: `${sl}_pen`, stat: 'armorPen', value: Number((0.025 * (1 + (ITEMS[eq.itemId].reqRealmIndex ?? 0) * 0.12) * 1.4).toFixed(3)), label: 'pen' },
    ];
  }
  cfgC.combatBuild.activeBuffs = [
    { id: 'buff_sword_focus', name: '凝锋剑心', remainingSec: 300, atkPct: 0.18, critRate: 0.08 },
    { id: 'buff_iron_skin', name: '玄铁护体', remainingSec: 300, defPct: 0.22 },
    { id: 'buff_v5_borderland_elixir', name: '镇关护道丹效', remainingSec: 300, atkPct: 0.12, defPct: 0.14, critRate: 0.04 },
  ];

  assert.equal(cfgA.combatBuild.unlockedTitles.length, 0);
  assert.equal(cfgC.combatBuild.unlockedTitles.length, 0);

  for (const [cfgLabel, baseCfg] of [['CfgA', cfgA], ['CfgB', cfgB], ['CfgC', cfgC]] as const) {
    for (const style of ['blade', 'sword', 'five_elements'] as const) {
      for (const mobId of ['baiduan_silver_roc', 'baiduan_ancient_beast', 'baiduan_stone_ape']) {
        const sOn = structuredClone(baseCfg);
        sOn.combatBuild.activeStyleId = style;
        sOn.settings.autoCastSkills = true;
        sOn.settings.autoEatThreshold = 0;
        sOn.spiritRoot.awakened = true;
        sOn.spiritRoot.roots = [{ element: style === 'blade' ? 'earth' : 'wood', quality: 'heavenly', purity: 100 }];
        sOn.unlockedMaps.push('baiduan_mountain');
        sOn.defeatedBosses = Object.keys(MONSTERS);
        const st = computeDerivedStats(sOn);
        const mob = getDisplayMonster(sOn, mobId)!;
        assert.ok(st.atk > mob.def * 0.65 * Math.max(0.15, 1 - st.armorPen), `${cfgLabel}/${style} must penetrate ${mobId} DEF`);

        startCombatActivity(sOn, 'baiduan_mountain', mobId, false);
        sOn.currentHp = st.maxHp;
        sOn.currentQi = st.maxQi;
        let killed = false;
        let died = false;
        for (let i = 0; i < 600; i++) {
          sOn.currentQi = st.maxQi;
          const ev = tickCombat(sOn, 0.05, FIXED_RNG);
          if (ev.killed) {
            killed = true;
            break;
          }
          if (sOn.activity.type !== 'combat') {
            died = true;
            break;
          }
        }

        const sOff = structuredClone(baseCfg);
        sOff.combatBuild.activeStyleId = style;
        sOff.settings.autoCastSkills = true;
        sOff.settings.autoEatThreshold = 0;
        sOff.spiritRoot.awakened = true;
        sOff.spiritRoot.roots = [{ element: style === 'blade' ? 'earth' : 'wood', quality: 'heavenly', purity: 100 }];
        sOff.unlockedMaps.push('baiduan_mountain');
        sOff.defeatedBosses = Object.keys(MONSTERS);
        sOff.currentHp = st.maxHp;
        sOff.currentQi = st.maxQi;
        sOff.activity = { type: 'combat', mapId: 'baiduan_mountain', monsterId: mobId, targetTier: mob.tier, autoContinue: false };
        const rep = calculateAndApplyOfflineProgress(sOff, 120, { now: Date.now(), rng: FIXED_RNG });

        if (
          mobId !== 'baiduan_stone_ape' ||
          (cfgLabel === 'CfgC' && (style === 'blade' || style === 'sword')) ||
          (cfgLabel === 'CfgB' && style === 'blade')
        ) {
          assert.equal(killed, true, `${cfgLabel}/${style} must kill ${mobId} online`);
          assert.ok(rep && rep.kills >= 1 && !rep.retreatedSafely, `${cfgLabel}/${style} must kill ${mobId} offline safely`);
        } else {
          // After 2.18x boss level scaling with 0 pills, remaining lower-investment R17 configs die online under fixed rng=0.5
          assert.equal(died && rep !== null, true, `${cfgLabel}/${style} vs 2.18x baiduan_stone_ape (0 pills) requires pills/CfgC online`);
        }
      }
    }
  }
});

test('Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility', () => {
  const matRequirements: Record<string, { recipeId: string; skillLv: number; reqMats: string[] }> = {
    eq_quasidi_abyss_halberd: { recipeId: 'forge_quasidi_abyss_halberd', skillLv: 42, reqMats: ['mat_quasidi_origin_stone', 'mat_xianwang_crown_jade', 'mat_dark_origin'] },
    eq_xiandi_warden_pauldrons: { recipeId: 'forge_xiandi_warden_pauldrons', skillLv: 48, reqMats: ['mat_xiandi_eternal_seed', 'mat_quasidi_origin_stone'] },
    eq_xiandi_dawn_halberd: { recipeId: 'forge_xiandi_dawn_halberd', skillLv: 50, reqMats: ['mat_xiandi_eternal_seed', 'mat_quasidi_origin_stone'] },
    eq_jidao_ash_spear: { recipeId: 'forge_jidao_ash_spear', skillLv: 55, reqMats: ['mat_jidao_ash', 'mat_xiandi_eternal_seed'] },
    eq_beyond_origin_warcloak: { recipeId: 'forge_beyond_origin_warcloak', skillLv: 60, reqMats: ['mat_beyond_jidao_spark', 'mat_jidao_ash'] },
    eq_beyond_origin_greaves: { recipeId: 'forge_beyond_origin_greaves', skillLv: 62, reqMats: ['mat_beyond_jidao_spark', 'mat_jidao_ash'] },
    eq_beyond_origin_talisman: { recipeId: 'forge_beyond_origin_talisman', skillLv: 65, reqMats: ['mat_beyond_jidao_spark', 'mat_jidao_ash'] },
  };

  for (const [itemId, spec] of Object.entries(matRequirements)) {
    assert.ok(ITEMS[itemId], `Item ${itemId} must exist`);
    const recipe = CRAFTING_RECIPES.find((r) => r.id === spec.recipeId && r.outputItemId === itemId);
    assert.ok(recipe, `Recipe ${spec.recipeId} must produce ${itemId}`);
    assert.equal(recipe.skillId, 'artifactForging');
    assert.equal(recipe.reqLevel, spec.skillLv);
    for (const matId of spec.reqMats) {
      assert.ok(recipe.ingredients.some((i) => i.itemId === matId), `${spec.recipeId} must require ${matId}`);
    }
  }

  // Verify upstream sources for all 6 core materials (zero dependency on target Bosses)
  const expectedMatSources: Record<string, { hasGather: boolean; upstreamDrops: string[] }> = {
    mat_xianwang_crown_jade: { hasGather: true, upstreamDrops: ['end_xianzun_1'] },
    mat_quasidi_origin_stone: { hasGather: true, upstreamDrops: ['end_xianwang_1'] },
    mat_dark_origin: { hasGather: false, upstreamDrops: ['purple_mountain_ancient_king', 'sea_dark_creature'] },
    mat_xiandi_eternal_seed: { hasGather: true, upstreamDrops: ['end_quasidi_1'] },
    mat_jidao_ash: { hasGather: false, upstreamDrops: ['end_xiandi_1', 'special_boss_corpse_emperor'] },
    mat_beyond_jidao_spark: { hasGather: false, upstreamDrops: ['end_jidao_1', 'beyond_dao_1'] },
  };

  for (const [matId, src] of Object.entries(expectedMatSources)) {
    assert.ok(ITEMS[matId], `Material ${matId} must exist`);
    const hasGather = GATHERING_ACTIONS.some((g) => g.outputItemId === matId || g.rareDrop?.itemId === matId);
    assert.equal(hasGather, src.hasGather, `Gather availability mismatch for ${matId}`);
    for (const mobId of src.upstreamDrops) {
      assert.ok(MONSTERS[mobId].drops.some((d) => d.itemId === matId), `${mobId} must drop ${matId}`);
    }
  }

  // Record Proposal A structural dominance of beyond_origin 3-piece over rare Copper Coffin drop
  const beyondSetAtk =
    (ITEMS['eq_beyond_origin_warcloak'].baseStats?.atk ?? 0) +
    (ITEMS['eq_beyond_origin_greaves'].baseStats?.atk ?? 0) +
    (ITEMS['eq_beyond_origin_talisman'].baseStats?.atk ?? 0);
  const copperCoffinAtk = ITEMS['eq_mod_three_era_copper_coffin'].baseStats?.atk ?? 0;
  assert.equal(beyondSetAtk, 8e33);
  assert.equal(copperCoffinAtk, 9.5e29);
  assert.ok(beyondSetAtk / copperCoffinAtk > 8000, 'Transition 3-piece base ATK dwarfs 2% Copper Coffin drop by >8000x');
});

test('Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording', () => {
  const equip = (s: ReturnType<typeof buildBenchmarkPlayerStateForRealm>, sl: EquipmentSlot, id: string, r?: ItemRarity) => {
    s.equipment[sl] = { uid: `st182_${sl}_${id}`, itemId: id, quantity: 1, rarity: r ?? ITEMS[id].rarity, enhanceLevel: 0, locked: false };
  };
  const testOnlineKill = (base: ReturnType<typeof buildBenchmarkPlayerStateForRealm>, mobId: string): boolean => {
    const s = structuredClone(base);
    const mob = getDisplayMonster(s, mobId)!;
    if (!s.unlockedMaps.includes(mob.mapId)) s.unlockedMaps.push(mob.mapId);
    s.defeatedBosses = Object.keys(MONSTERS);
    s.combatBuild.activeStyleId = 'blade';
    s.settings.autoCastSkills = true;
    s.spiritRoot.awakened = true;
    s.spiritRoot.roots = [{ element: 'earth', quality: 'heavenly', purity: 100 }];
    const st = computeDerivedStats(s);
    startCombatActivity(s, mob.mapId, mobId, false);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    for (let i = 0; i < 600; i++) {
      s.currentQi = st.maxQi;
      if (tickCombat(s, 0.05, FIXED_RNG).killed) return true;
      if (s.activity.type !== 'combat') return false;
    }
    return false;
  };
  const testOffline = (base: ReturnType<typeof buildBenchmarkPlayerStateForRealm>, mobId: string, sec = 20) => {
    const s = structuredClone(base);
    const mob = getDisplayMonster(s, mobId)!;
    if (!s.unlockedMaps.includes(mob.mapId)) s.unlockedMaps.push(mob.mapId);
    s.defeatedBosses = Object.keys(MONSTERS);
    s.combatBuild.activeStyleId = 'blade';
    s.settings.autoCastSkills = true;
    s.spiritRoot.awakened = true;
    s.spiritRoot.roots = [{ element: 'earth', quality: 'heavenly', purity: 100 }];
    const st = computeDerivedStats(s);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    s.activity = { type: 'combat', mapId: mob.mapId, monsterId: mobId, targetTier: mob.tier, autoContinue: false };
    return calculateAndApplyOfflineProgress(s, sec, { now: Date.now(), rng: FIXED_RNG });
  };

  // R28 strictly pre-SpecialBoss & pre-R28-Boss drops (0 pills, no cloak/rings from R28 bosses)
  // Per approved Stage 18.3-B-1 B1-2 Scheme C: unarmored still retreats at 0.60s; armored opening clears online & offline
  const r28Unarmored = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true, mode: 'reachable' });
  for (const id of Object.keys(r28Unarmored.talents.entries)) {
    if (/^tal_(td|hr|ws)_/.test(id)) delete r28Unarmored.talents.entries[id];
  }
  delete r28Unarmored.equipment.ring3;
  delete r28Unarmored.equipment.ring4;
  delete r28Unarmored.equipment.top;
  delete r28Unarmored.equipment.shoes;
  delete r28Unarmored.equipment.cloak;
  equip(r28Unarmored, 'weapon', 'eq_quasidi_abyss_halberd');
  assert.equal(testOnlineKill(r28Unarmored, 'end_quasidi_1'), false);
  assert.equal(testOnlineKill(r28Unarmored, 'end_quasidi_10'), false);
  const r28OffUnarmored = testOffline(r28Unarmored, 'end_quasidi_1', 20);
  assert.equal(r28OffUnarmored?.retreatedSafely, true, 'Unarmored R28 offline retreats cleanly without 0HP zombie-heal');
  assert.equal(r28OffUnarmored?.kills, 0, 'Unarmored R28 retreats with 0 kills at t=0.60s');

  const r28Open = structuredClone(r28Unarmored);
  equip(r28Open, 'top', 'eq_quasidi_astral_armor');
  equip(r28Open, 'shoes', 'eq_quasidi_void_greaves');
  assert.equal(testOnlineKill(r28Open, 'end_quasidi_1'), true);
  assert.equal(testOnlineKill(r28Open, 'end_quasidi_10'), true);
  assert.equal(testOffline(r28Open, 'end_quasidi_1', 20)?.kills, 1);
  assert.equal(testOffline(r28Open, 'end_quasidi_10', 20)?.kills, 1);

  // R29 strictly pre-CorpseEmperor / pre-Xiandi
  const r29Open = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true, mode: 'reachable' });
  equip(r29Open, 'weapon', 'eq_xiandi_dawn_halberd');
  equip(r29Open, 'shoulder', 'eq_xiandi_warden_pauldrons');
  equip(r29Open, 'top', 'eq_xianwang_crown_armor');
  equip(r29Open, 'cloak', 'eq_quasidi_domain_cloak');
  equip(r29Open, 'shoes', 'eq_gale_feather_boots');
  equip(r29Open, 'necklace', 'eq_v4_xiangu_dao_necklace');
  assert.equal(testOnlineKill(r29Open, 'special_boss_corpse_emperor'), true);
  assert.equal(testOnlineKill(r29Open, 'end_xiandi_10'), true);
  assert.equal(testOffline(r29Open, 'special_boss_corpse_emperor')?.kills, 1);
  assert.equal(testOffline(r29Open, 'end_xiandi_10')?.kills, 1);

  // 祭道_开荒 -> 祭道之上_开荒 (no copper coffin, 0 pills)
  const beyondOpen = structuredClone(r29Open);
  equip(beyondOpen, 'top', 'eq_xiandi_eternal_robe');
  equip(beyondOpen, 'weapon', 'eq_jidao_ash_spear');
  equip(beyondOpen, 'shoulder', 'eq_jidao_origin_armor');
  equip(beyondOpen, 'cloak', 'eq_beyond_origin_warcloak');
  equip(beyondOpen, 'shoes', 'eq_beyond_origin_greaves');
  equip(beyondOpen, 'necklace', 'eq_beyond_origin_talisman');

  // Normal hit still clamped on beyond_dao_10 (DEF 8.20e38 > ATK 1.44e37), active skill clears both beyond_dao_1 & Coffin Lord
  const stBeyond = computeDerivedStats(beyondOpen);
  assert.ok(stBeyond.atk < MONSTERS['beyond_dao_10'].def * 0.65 * Math.max(0.15, 1 - stBeyond.armorPen));
  assert.equal(testOnlineKill(beyondOpen, 'beyond_dao_1'), true);
  assert.equal(testOnlineKill(beyondOpen, 'special_boss_copper_coffin_lord'), true);
  assert.equal(testOffline(beyondOpen, 'beyond_dao_1')?.kills, 1);
  assert.equal(testOffline(beyondOpen, 'special_boss_copper_coffin_lord')?.kills, 1);
});

test('Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit', () => {
  // Protections verified untouched
  assert.equal(MONSTERS['v11_boss_source_reflection'].hp, 1e15);
  assert.equal(MONSTERS['v11_boss_beginningless_shadow'].hp, 5e15);
  assert.equal(MONSTERS['beyond_dao_10'].def / MONSTERS['special_boss_copper_coffin_lord'].def > 200, true);
  assert.ok(MONSTERS['beyond_dao_5'].xpReward >= 1e22, 'Record O(N) grantPlayerXp risk when xpReward >= 1e22');

  const beyondGrad = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true, mode: 'reachable' });
  const equip = (sl: EquipmentSlot, id: string) => {
    beyondGrad.equipment[sl] = { uid: `hg_${sl}_${id}`, itemId: id, quantity: 1, rarity: ITEMS[id].rarity, enhanceLevel: 0, locked: false };
  };
  equip('weapon', 'eq_mod_three_era_copper_coffin');
  equip('shoulder', 'eq_jidao_origin_armor');
  equip('top', 'eq_xiandi_eternal_robe');
  equip('cloak', 'eq_beyond_origin_warcloak');
  equip('shoes', 'eq_beyond_origin_greaves');
  equip('necklace', 'eq_beyond_origin_talisman');
  beyondGrad.combatBuild.activeStyleId = 'blade';

  const st = computeDerivedStats(beyondGrad);
  const expSk = computeExpectedActiveSkillMult(beyondGrad, st);
  const pInt = Math.max(0.35, 1 / Math.max(0.3, st.attackSpeed));
  const simTtk = (bossId: string, atkMult: number, penAdd: number, finalMult: number, uncapPen = false) => {
    const mob = getDisplayMonster(beyondGrad, bossId)!;
    const pen = Math.min(uncapPen ? 0.9 : 0.65, st.armorPen + penAdd);
    const effDef = mob.def * 0.65 * Math.max(0.15, 1 - pen);
    const elMult = getElementCombatMultiplier('earth', mob.element).multiplier;
    const critRed = Math.max(0, Math.min(0.95, mob.critDmgReduction ?? 0));
    const mult = elMult * (1 + st.critRate * Math.max(0, st.critDmg - 1) * (1 - critRed)) * (1 + st.comboRate * 0.35) * Math.max(0.55, Math.min(0.98, st.hitRate - mob.dodgeRate * 0.6)) * (1 + st.executeDmg * 0.35);
    const dps = (Math.max(1, st.atk * atkMult * expSk - effDef) + st.swordQiDmg) * mult * finalMult / pInt;
    return mob.hp / Math.max(1, dps);
  };

  // Documented headroom finding: theoretical TTK shrinks monotonically, but base is ALREADY <= 1.60s (sub-tick 0.35s 1-shot for Coffin Lord)
  const coffinBase = simTtk('special_boss_copper_coffin_lord', 1, 0, 1);
  const coffinBoost = simTtk('special_boss_copper_coffin_lord', 1.5, 0.1, 1.2, false);
  const bd10Base = simTtk('beyond_dao_10', 1, 0, 1);
  const bd10BoostUncap = simTtk('beyond_dao_10', 1.5, 0.1, 1.2, true);
  assert.ok(coffinBase < 0.1, 'Coffin Lord theoretical TTK already <0.1s (1-hit in 0.35s tick loop)');
  assert.ok(coffinBoost < coffinBase);
  assert.ok(bd10BoostUncap < bd10Base);
});

