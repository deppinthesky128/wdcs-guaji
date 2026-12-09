import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEMS } from './data/items';
import { MONSTERS } from './data/maps';
import { ENDGAME_MONSTERS } from './data/endgameBossData';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { getDisplayMonster } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  EXACT_PLAYER_XP_TABLE_LIMIT,
  computeBatchPlayerLevelUp,
  xpBetweenPlayerLevels,
  xpForPlayerLevel,
} from './systems/skillSystem';
import { grantPlayerXp } from './systems/questSystem';
import { createInitialGameState, exportSaveJson, parseSaveJson } from './systems/saveSystem';
import { computeDerivedStats, MAX_UNSPENT_ATTR_POINTS } from './systems/statsSystem';

const FIXED_RNG = () => 0.5;

function slowNaiveLevelUp(
  startLevel: number,
  startXp: number,
  amount: number
): { nextLevel: number; nextXp: number; levelsGained: number } {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { nextLevel: startLevel, nextXp: startXp, levelsGained: 0 };
  }
  let level = startLevel;
  let xp = startXp + amount;
  let needed = xpForPlayerLevel(level);
  while (xp >= needed) {
    xp -= needed;
    level += 1;
    needed = xpForPlayerLevel(level);
  }
  return {
    nextLevel: level,
    nextXp: xp,
    levelsGained: level - startLevel,
  };
}

test('Stage 18.3-A P0 Test 1: Batch level-up parity with slow loop (Scenarios A–D, L–N)', () => {
  const exactCases: Array<{ name: string; level: number; xp: number; amount: number }> = [
    { name: 'A.normal_50xp', level: 1, xp: 0, amount: 50 },
    { name: 'B.jump_10lv', level: 1, xp: 0, amount: 12_000 },
    { name: 'C.jump_100lv', level: 1, xp: 0, amount: 2_500_000 },
    { name: 'D.jump_1000lv', level: 1, xp: 0, amount: 3_000_000_000 },
    { name: 'L.zero_xp', level: 50, xp: 100, amount: 0 },
    { name: 'M.negative_xp', level: 50, xp: 100, amount: -500 },
    { name: 'M.nan_xp', level: 50, xp: 100, amount: Number.NaN },
    { name: 'M.inf_xp', level: 50, xp: 100, amount: Number.POSITIVE_INFINITY },
    { name: 'N.minus_1', level: 10, xp: 0, amount: xpForPlayerLevel(10) - 1 },
    { name: 'N.exact_0', level: 10, xp: 0, amount: xpForPlayerLevel(10) },
    { name: 'N.plus_1', level: 10, xp: 0, amount: xpForPlayerLevel(10) + 1 },
    {
      name: 'N.table_boundary',
      level: EXACT_PLAYER_XP_TABLE_LIMIT - 2,
      xp: 0,
      amount:
        xpForPlayerLevel(EXACT_PLAYER_XP_TABLE_LIMIT - 2) +
        xpForPlayerLevel(EXACT_PLAYER_XP_TABLE_LIMIT - 1) +
        500,
    },
  ];

  for (const tc of exactCases) {
    const fast = computeBatchPlayerLevelUp(tc.level, tc.xp, tc.amount);
    const ref = slowNaiveLevelUp(tc.level, tc.xp, tc.amount);
    assert.deepEqual(
      fast,
      ref,
      `Mismatch on ${tc.name}: fast=${JSON.stringify(fast)} vs ref=${JSON.stringify(ref)}`
    );
  }

  // Scenario E: ~15,400 levels (crosses EXACT_PLAYER_XP_TABLE_LIMIT into Euler-Maclaurin regime)
  const fastE = computeBatchPlayerLevelUp(1, 0, 1.5e12);
  const refE = slowNaiveLevelUp(1, 0, 1.5e12);
  assert.equal(fastE.nextLevel, refE.nextLevel);
  assert.equal(fastE.levelsGained, refE.levelsGained);
  assert.ok(
    Math.abs(fastE.nextXp - refE.nextXp) / Math.max(1, refE.nextXp) < 1e-5,
    `Scenario E remainder drift too high: ${fastE.nextXp} vs ${refE.nextXp}`
  );
  assert.ok(fastE.nextXp >= 0 && fastE.nextXp < xpForPlayerLevel(fastE.nextLevel));

  // Verify xpBetweenPlayerLevels consistency at small intervals
  const sum5 =
    xpForPlayerLevel(10) +
    xpForPlayerLevel(11) +
    xpForPlayerLevel(12) +
    xpForPlayerLevel(13) +
    xpForPlayerLevel(14);
  assert.equal(xpBetweenPlayerLevels(10, 15), sum5);
});

test('Stage 18.3-A P0 Test 2: Massive Endgame XP Performance & Side-Effect Parity (Scenarios F–K, O)', () => {
  const bd1 = MONSTERS['beyond_dao_1'];
  const bd5 = MONSTERS['beyond_dao_5'];
  const bd10 = MONSTERS['beyond_dao_10'];
  const coffin = Object.values({ ...MONSTERS, ...ENDGAME_MONSTERS }).find(m =>
    m.name?.includes('三世铜棺')
  );
  assert.ok(bd1 && bd5 && bd10 && coffin, 'Endgame bosses for XP benchmark must exist');

  const hugeAmounts = [
    { name: 'F.beyond_dao_1', amount: bd1.xpReward },
    { name: 'G.beyond_dao_5', amount: bd5.xpReward },
    { name: 'H.beyond_dao_10', amount: bd10.xpReward },
    { name: 'I.copper_coffin_lord', amount: coffin.xpReward },
    { name: 'K.1e26_extreme', amount: 1e26 },
  ];

  for (const tc of hugeAmounts) {
    const state = createInitialGameState('无名少侠', { now: Date.now() });
    state.level = 300;
    state.xp = 0;
    state.currentHp = 1;
    state.currentQi = 1;
    const prevPts = state.unspentAttrPoints;

    const t0 = performance.now();
    grantPlayerXp(state, tc.amount);
    const dt = performance.now() - t0;

    assert.ok(dt < 100, `${tc.name} took ${dt.toFixed(2)}ms (>= 100ms budget)`);
    assert.ok(Number.isFinite(state.level) && state.level > 300, `${tc.name} level must advance`);
    assert.ok(
      Number.isFinite(state.xp) && state.xp >= 0 && state.xp < xpForPlayerLevel(state.level),
      `${tc.name} remainder xp must stay in [0, xpForPlayerLevel(level))`
    );

    const gained = state.level - 300;
    const expectedPts = Math.min(MAX_UNSPENT_ATTR_POINTS, prevPts + gained * 3);
    assert.equal(state.unspentAttrPoints, expectedPts, `${tc.name} attribute points mismatch`);

    const stats = computeDerivedStats(state);
    assert.ok(Number.isFinite(stats.maxHp) && stats.maxHp > 0);
    assert.ok(Number.isFinite(stats.maxQi) && stats.maxQi > 0);
    assert.equal(state.currentHp, stats.maxHp, `${tc.name} must restore currentHp to maxHp`);
    assert.equal(state.currentQi, stats.maxQi, `${tc.name} must restore currentQi to maxQi`);
    assert.ok(
      state.logs.some(l => l.message.includes(`角色升级至 Lv.${state.level}`)),
      `${tc.name} must append level-up log entry`
    );
  }

  // Scenario J: 20 consecutive massive grants
  const repeatState = createInitialGameState('无名少侠', { now: Date.now() });
  const tRepeat = performance.now();
  for (let i = 0; i < 20; i++) {
    grantPlayerXp(repeatState, bd10.xpReward);
  }
  const dtRepeat = performance.now() - tRepeat;
  assert.ok(dtRepeat < 100, `20x massive grants took ${dtRepeat.toFixed(2)}ms (>= 100ms)`);
  assert.ok(Number.isFinite(repeatState.level) && repeatState.level > 1e8);
  assert.equal(repeatState.unspentAttrPoints, MAX_UNSPENT_ATTR_POINTS);

  // Scenario O: Save roundtrip + moderate huge XP (unspent below cap so +3*levels is strictly checked)
  const baseState = createInitialGameState('无名少侠', { now: Date.now() });
  grantPlayerXp(baseState, bd1.xpReward);
  const savedJson = exportSaveJson(baseState, Date.now());
  const loadedState = parseSaveJson(savedJson, Date.now());
  assert.ok(loadedState, 'Saved state with post-massive-XP level must parse cleanly');

  const prevLevelO = loadedState.level;
  const prevPtsO = loadedState.unspentAttrPoints;
  const tSave = performance.now();
  grantPlayerXp(loadedState, bd1.xpReward);
  const dtSave = performance.now() - tSave;
  assert.ok(dtSave < 100, `Save-loaded grantPlayerXp took ${dtSave.toFixed(2)}ms (>= 100ms)`);
  const gainedO = loadedState.level - prevLevelO;
  assert.ok(gainedO > 0);
  assert.equal(loadedState.unspentAttrPoints - prevPtsO, gainedO * 3);
});

test('Stage 18.3-A P1 Test 3: Eliminate 0HP Post-Lethal Potion Resurrection Online and Offline', () => {
  // Construct R28_开荒 with starter potions explicitly present (+75 HP potion_minor_heal)
  const prepareR28WithPotions = (autoEatThreshold: number) => {
    const s = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true, mode: 'reachable' });
    for (const id of Object.keys(s.talents.entries)) {
      if (/^tal_(td|hr|ws)_/.test(id)) delete s.talents.entries[id];
    }
    delete s.equipment.ring3;
    delete s.equipment.ring4;
    // Strip B1-2 R28 armor so this fixture remains an unarmored 0.60s lethal-hit victim for 0HP no-resurrection check
    delete s.equipment.top;
    delete s.equipment.shoes;
    delete s.equipment.cloak;
    s.equipment.weapon = {
      uid: 'st183a_halberd',
      itemId: 'eq_quasidi_abyss_halberd',
      quantity: 1,
      rarity: ITEMS['eq_quasidi_abyss_halberd'].rarity,
      enhanceLevel: 0,
      locked: false,
    };
    s.inventory = [];
    addItemToInventory(s, 'potion_minor_heal', 5);
    s.settings.autoEatThreshold = autoEatThreshold;
    s.combatBuild.strategy.healThreshold = autoEatThreshold;
    s.combatBuild.activeStyleId = 'blade';
    s.settings.autoCastSkills = true;
    s.spiritRoot.awakened = true;
    s.spiritRoot.roots = [{ element: 'earth', quality: 'heavenly', purity: 100 }];
    s.defeatedBosses = Object.keys(MONSTERS);
    const mob = getDisplayMonster(s, 'end_quasidi_1')!;
    if (!s.unlockedMaps.includes(mob.mapId)) s.unlockedMaps.push(mob.mapId);
    const st = computeDerivedStats(s);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    return { state: s, mob, stats: st };
  };

  for (const threshold of [0, 0.5]) {
    // Online check: 1-shot by end_quasidi_1 at t=0.60s MUST trigger retreat WITHOUT consuming +75HP potion
    const on = prepareR28WithPotions(threshold);
    startCombatActivity(on.state, on.mob.mapId, 'end_quasidi_1', false);
    on.state.currentHp = on.stats.maxHp;
    on.state.currentQi = on.stats.maxQi;
    let killed = false;
    let tStop = 0;
    for (let i = 1; i <= 100; i++) {
      on.state.currentQi = on.stats.maxQi;
      const ev = tickCombat(on.state, 0.05, FIXED_RNG);
      tStop = i * 0.05;
      if (ev.killed) {
        killed = true;
        break;
      }
      if (on.state.activity.type !== 'combat') break;
    }
    assert.equal(killed, false, `Threshold ${threshold}: 0HP player must NOT resurrect via +75HP potion`);
    assert.equal(on.state.activity.type, 'idle');
    assert.ok(Math.abs(tStop - 0.6) < 0.06, `Expected defeat at 0.60s, got ${tStop.toFixed(2)}s`);
    assert.equal(
      getItemCount(on.state, 'potion_minor_heal'),
      5,
      'Starter +75HP potions must NOT be consumed after HP reaches 0'
    );

    // Offline check: must match online defeat honestly without zombie-resurrection
    const off = prepareR28WithPotions(threshold);
    off.state.activity = {
      type: 'combat',
      mapId: off.mob.mapId,
      monsterId: 'end_quasidi_1',
      targetTier: off.mob.tier,
      autoContinue: false,
    };
    const rep = calculateAndApplyOfflineProgress(off.state, 20, { now: Date.now(), rng: FIXED_RNG });
    assert.ok(rep);
    assert.equal(rep!.kills, 0);
    assert.equal(rep!.retreatedSafely, true);
    assert.equal(getItemCount(off.state, 'potion_minor_heal'), 5);
  }
});

test('Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity', () => {
  const equipItem = (
    s: ReturnType<typeof buildBenchmarkPlayerStateForRealm>,
    slot: keyof typeof s.equipment,
    itemId: string
  ) => {
    s.equipment[slot] = {
      uid: `p1_${slot}_${itemId}`,
      itemId,
      quantity: 1,
      rarity: ITEMS[itemId].rarity,
      enhanceLevel: 0,
      locked: false,
    };
  };

  const runOnline = (
    base: ReturnType<typeof buildBenchmarkPlayerStateForRealm>,
    bossId: string
  ): { killed: boolean; timeSec: number } => {
    const s = structuredClone(base);
    s.inventory = [];
    const mob = getDisplayMonster(s, bossId)!;
    if (!s.unlockedMaps.includes(mob.mapId)) s.unlockedMaps.push(mob.mapId);
    s.defeatedBosses = Object.keys(MONSTERS);
    const st = computeDerivedStats(s);
    startCombatActivity(s, mob.mapId, bossId, false);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    for (let i = 1; i <= 600; i++) {
      s.currentQi = st.maxQi;
      const ev = tickCombat(s, 0.05, FIXED_RNG);
      if (ev.killed) return { killed: true, timeSec: i * 0.05 };
      if (s.activity.type !== 'combat') return { killed: false, timeSec: i * 0.05 };
    }
    return { killed: false, timeSec: 30 };
  };

  const runOffline = (
    base: ReturnType<typeof buildBenchmarkPlayerStateForRealm>,
    bossId: string,
    sec = 20
  ) => {
    const s = structuredClone(base);
    s.inventory = [];
    const mob = getDisplayMonster(s, bossId)!;
    if (!s.unlockedMaps.includes(mob.mapId)) s.unlockedMaps.push(mob.mapId);
    s.defeatedBosses = Object.keys(MONSTERS);
    const st = computeDerivedStats(s);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    s.activity = {
      type: 'combat',
      mapId: mob.mapId,
      monsterId: bossId,
      targetTier: mob.tier,
      autoContinue: false,
    };
    return calculateAndApplyOfflineProgress(s, sec, { now: Date.now(), rng: FIXED_RNG });
  };

  // A. R28 honest online & offline parity: unarmored retreats cleanly; B1-2 crafted armor clears cleanly
  const r28Unarmored = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true, mode: 'reachable' });
  for (const id of Object.keys(r28Unarmored.talents.entries)) {
    if (/^tal_(td|hr|ws)_/.test(id)) delete r28Unarmored.talents.entries[id];
  }
  delete r28Unarmored.equipment.ring3;
  delete r28Unarmored.equipment.ring4;
  delete r28Unarmored.equipment.top;
  delete r28Unarmored.equipment.shoes;
  delete r28Unarmored.equipment.cloak;
  equipItem(r28Unarmored, 'weapon', 'eq_quasidi_abyss_halberd');
  r28Unarmored.combatBuild.activeStyleId = 'blade';
  r28Unarmored.settings.autoCastSkills = true;
  for (const bossId of ['end_quasidi_1', 'end_quasidi_5', 'end_quasidi_10', 'special_boss_mieshi']) {
    const on = runOnline(r28Unarmored, bossId);
    const off = runOffline(r28Unarmored, bossId, 20);
    assert.equal(on.killed, false, `Unarmored R28 online must honestly retreat vs ${bossId}`);
    assert.ok(off && off.kills === 0 && off.retreatedSafely, `Unarmored R28 offline must match online retreat vs ${bossId}`);
  }

  const r28Armored = structuredClone(r28Unarmored);
  equipItem(r28Armored, 'top', 'eq_quasidi_astral_armor');
  equipItem(r28Armored, 'shoes', 'eq_quasidi_void_greaves');
  for (const bossId of ['end_quasidi_1', 'end_quasidi_5', 'end_quasidi_10', 'special_boss_mieshi']) {
    const on = runOnline(r28Armored, bossId);
    const off = runOffline(r28Armored, bossId, 20);
    assert.equal(on.killed, true, `B1-2 armored R28 opening online must survive & defeat ${bossId}`);
    assert.ok(off && off.kills === 1 && !off.retreatedSafely, `B1-2 armored R28 opening offline must match online kill vs ${bossId}`);
  }

  // B. Pre-monsterInterval opening-burst 1-shot kills take 0 Boss damage (glass cannon parity check)
  // Even if player maxHp = 1 (far below boss ATK), killing at t=0.35s (< monsterInterval=0.60s) wins online & offline!
  const r29Xiandi = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true });
  equipItem(r29Xiandi, 'weapon', 'eq_xiandi_dawn_halberd');
  equipItem(r29Xiandi, 'shoulder', 'eq_xiandi_warden_pauldrons');
  equipItem(r29Xiandi, 'top', 'eq_xianwang_crown_armor');
  equipItem(r29Xiandi, 'cloak', 'eq_quasidi_domain_cloak');
  equipItem(r29Xiandi, 'shoes', 'eq_gale_feather_boots');
  equipItem(r29Xiandi, 'necklace', 'eq_v4_xiangu_dao_necklace');

  for (const bossId of ['special_boss_corpse_emperor', 'end_xiandi_10']) {
    const on = runOnline(r29Xiandi, bossId);
    const off = runOffline(r29Xiandi, bossId, 15);
    assert.equal(on.killed, true, `R29Xiandi online kills ${bossId}`);
    assert.ok(off && off.kills === 1 && !off.retreatedSafely, `R29Xiandi offline kills ${bossId}`);
  }

  // Explicitly test low-HP pre-monsterInterval lethal strike parity (player kills at 0.35s before boss 0.60s swing)
  const glass = createInitialGameState('玻璃大炮时序验证', { now: 1000 });
  glass.level = 50;
  glass.unlockedMaps.push('bamboo_forest');
  glass.currentMapId = 'bamboo_forest';
  glass.baseAttributes = { strength: 5000, constitution: 1, agility: 500, boneRoot: 1, comprehension: 100 };
  const glassStats = computeDerivedStats(glass);
  const weakMob = getDisplayMonster(glass, 'venom_snake_boss')!;
  const sGlassOn = structuredClone(glass);
  sGlassOn.inventory = [];
  const glassStart = startCombatActivity(sGlassOn, 'bamboo_forest', 'venom_snake_boss', false);
  assert.equal(glassStart.ok, true);
  sGlassOn.currentHp = 1; // Monster hit (atk=260) would kill if monster swung, but player kills at t=playerInterval first!
  sGlassOn.currentQi = glassStats.maxQi;
  let glassOnKilled = false;
  for (let i = 0; i < 40; i++) {
    const ev = tickCombat(sGlassOn, 0.05, FIXED_RNG);
    if (ev.killed) {
      glassOnKilled = true;
      break;
    }
    if (sGlassOn.activity.type !== 'combat') break;
  }
  assert.equal(glassOnKilled, true, 'Glass cannon kills monster on first strike before monster interval');
  assert.equal(sGlassOn.currentHp, 1, 'Zero monster damage taken before monster interval');

  const sGlassOff = structuredClone(glass);
  sGlassOff.inventory = [];
  sGlassOff.currentHp = 1;
  sGlassOff.currentQi = glassStats.maxQi;
  sGlassOff.activity = {
    type: 'combat',
    mapId: 'bamboo_forest',
    monsterId: 'venom_snake_boss',
    targetTier: weakMob.tier,
    autoContinue: false,
  };
  const glassOffRep = calculateAndApplyOfflineProgress(sGlassOff, 10, { now: Date.now(), rng: FIXED_RNG });
  assert.ok(glassOffRep && glassOffRep.kills === 1 && !glassOffRep.retreatedSafely);

  // C. R29Beyond discrete consistency
  const r29Beyond = structuredClone(r29Xiandi);
  equipItem(r29Beyond, 'weapon', 'eq_jidao_ash_spear');
  equipItem(r29Beyond, 'top', 'eq_xiandi_eternal_robe');
  equipItem(r29Beyond, 'shoulder', 'eq_jidao_origin_armor');
  equipItem(r29Beyond, 'cloak', 'eq_beyond_origin_warcloak');
  equipItem(r29Beyond, 'shoes', 'eq_beyond_origin_greaves');
  equipItem(r29Beyond, 'necklace', 'eq_beyond_origin_talisman');
  for (const bossId of ['beyond_dao_1', 'special_boss_copper_coffin_lord']) {
    const on = runOnline(r29Beyond, bossId);
    const off = runOffline(r29Beyond, bossId, 15);
    assert.equal(on.killed, true);
    assert.ok(off && off.kills === 1 && !off.retreatedSafely);
  }
});

test('Stage 18.3-A P1 Test 5: 24-Hour Multi-Kill Offline Projection Bounded Runtime & Global Invariants', () => {
  // Repeatable normal mob farming for 24h (86,400s) must finish in < 50ms with finite rewards
  const r17 = buildBenchmarkPlayerStateForRealm(17, { modEnabled: true });
  r17.combatBuild.activeStyleId = 'blade';
  r17.settings.autoCastSkills = true;
  r17.unlockedMaps.push('baiduan_mountain');
  r17.currentMapId = 'baiduan_mountain';
  const mob = getDisplayMonster(r17, 'baiduan_silver_roc')!;
  const st17 = computeDerivedStats(r17);
  r17.currentHp = st17.maxHp;
  r17.currentQi = st17.maxQi;
  r17.activity = {
    type: 'combat',
    mapId: 'baiduan_mountain',
    monsterId: 'baiduan_silver_roc',
    targetTier: mob.tier,
    autoContinue: true,
  };

  const t0 = performance.now();
  const rep24h = calculateAndApplyOfflineProgress(r17, 86_400, { now: Date.now(), rng: FIXED_RNG });
  const dt = performance.now() - t0;

  assert.ok(dt < 50, `24h offline simulation took ${dt.toFixed(2)}ms (expected < 50ms)`);
  assert.ok(rep24h && rep24h.kills > 100, '24h R17 farming must yield substantial kills');
  assert.equal(rep24h!.retreatedSafely, false);
  assert.ok(Number.isFinite(rep24h!.xpGained) && Number.isFinite(rep24h!.copperGained));
  assert.ok(Number.isFinite(r17.level) && r17.level >= 1);

  // V11-R2 boss immutability check
  assert.equal(MONSTERS['v11_boss_source_reflection'].hp, 1e15);
  assert.equal(MONSTERS['v11_boss_beginningless_shadow'].hp, 5e15);
});
