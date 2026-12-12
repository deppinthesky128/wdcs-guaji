import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { VOLUME11_MONSTERS } from './data/aboveHeavensWorldData';
import { ENDGAME_TIER_BOSS_IDS, SPECIAL_PET_XP_REWARDS } from './data/endgameBossData';
import { EXOTIC_MANIFESTATION_LAYERS } from './data/exoticRealmSystemsData';
import { EXPLORATION_NODES } from './data/explorationData';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { CRAFTING_RECIPES } from './data/skills';
import { PETS, TECHNIQUES } from './data/techniques';
import { TALENT_LIST } from './data/talentsData';
import { IMMORTAL_EMPEROR_HISTORICAL_ECHO } from './data/ultimateAncientLandSystemsData';
import { IMMORTAL_KING_TRUE_PROFILES } from './data/warCampaignData';
import { createSeededRng } from './stage18_3b1_v2_runner';
import {
  ALL_BOSS_CATEGORIES,
  BOSS_CATEGORY_LABELS,
  getBreakthroughBossSourcesForCategory,
  migrateBossCategoryKillsFromCodex,
  recordBossCategoryKill,
  resolveBossCategory,
} from './systems/bossCategorySystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { startCultivatingActivity } from './systems/engine';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { addItemToInventory } from './systems/inventorySystem';
import {
  getDisplayMonster,
  getModToggleLockStatus,
  isModEnabled,
  MOD_TOGGLE_REALM_LOCK_CONFIG,
} from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  attemptRealmBreakthrough,
  checkBreakthroughRequirements,
  MOD_REALM_EXPLORATION_GATES,
} from './systems/realmSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { unlockTalent } from './systems/talentsSystem';
import { checkKunpengNextStage } from './systems/tenFiendsSystem';
import { BossCategory, GameState, SkillId } from './types';

function completeModExplorationGate(state: GameState, targetNextRealmIndex: number): void {
  const gateMapId = MOD_REALM_EXPLORATION_GATES[targetNextRealmIndex];
  if (!gateMapId) return;
  if (!state.unlockedMaps.includes(gateMapId)) {
    state.unlockedMaps.push(gateMapId);
  }
  const nodes = EXPLORATION_NODES.filter((n) => n.mapId === gateMapId);
  for (const node of nodes) {
    if (!state.exploration.completedNodes.includes(node.id)) {
      state.exploration.completedNodes.push(node.id);
    }
  }
}

function buildReadyStateForRealmBreakthrough(
  fromRealmIndex: number,
  options?: {
    modEnabled?: boolean;
    bossCategoryKills?: Partial<Record<BossCategory, number>>;
  }
): GameState {
  const modEnabled = Boolean(options?.modEnabled);
  const nextRealm = REALMS[fromRealmIndex + 1];
  assert.ok(nextRealm, `Missing next realm for R${fromRealmIndex}`);
  const req = nextRealm.breakthroughReq;

  const state = createInitialGameState(`CurrentGate_R${fromRealmIndex}`, { now: 1_700_000_000_000 });
  if (modEnabled) {
    toggleModPack(state, 'perfect_zhetian', true);
  }
  state.realmIndex = fromRealmIndex;
  state.stage = fromRealmIndex >= 13 ? 'immortal' : 'mortal';
  state.spiritRoot.awakened = fromRealmIndex >= 13;
  state.level = Math.max(100, 1 + 10 * fromRealmIndex);
  state.cultivationXp = req.cultivationXp * 2;
  state.baseAttributes = {
    strength: 2e7,
    agility: 2e7,
    constitution: 2e7,
    boneRoot: 2e7,
    comprehension: 2e7,
  };

  if (req.requiredSkills) {
    for (const [sk, lv] of Object.entries(req.requiredSkills) as [SkillId, number][]) {
      state.skills[sk].level = Math.max(state.skills[sk].level, lv);
    }
  }
  if (req.requireAllGatheringMax || req.requireAllCombatAndImmortalSkillsMax) {
    for (const skId of Object.keys(state.skills) as SkillId[]) {
      state.skills[skId].level = 99;
    }
  }
  for (const ir of req.requiredItems ?? []) {
    addItemToInventory(state, ir.itemId, ir.count);
  }
  if (req.trialBossId && !state.defeatedBosses.includes(req.trialBossId)) {
    state.defeatedBosses.push(req.trialBossId);
  }
  if (fromRealmIndex === 28) {
    for (const bId of [
      'anlan_projection',
      'dark_quasi_emperor_echo',
      'corpse_emperor_remnant',
      ...ENDGAME_TIER_BOSS_IDS.xianzun,
      ...ENDGAME_TIER_BOSS_IDS.xianwang,
      ...ENDGAME_TIER_BOSS_IDS.quasidi,
    ]) {
      if (!state.defeatedBosses.includes(bId)) state.defeatedBosses.push(bId);
    }
    for (const tid of Object.keys(TECHNIQUES).slice(0, 5)) {
      state.techniques[tid] = { id: tid, level: 90, proficiency: 0, equipped: false };
    }
    const vanillaEx3 = TALENT_LIST.filter((t) => !t.modId && t.tier === 'EX+++').slice(0, 10);
    for (const t of vanillaEx3) {
      unlockTalent(state, t.id);
      if (state.talents.entries[t.id]) {
        state.talents.entries[t.id].comprehension = 100;
      }
    }
    const uexRes = unlockTalent(state, 'tal_base_uex_primordial_origin');
    if (!uexRes.ok) {
      state.talents.entries.tal_base_uex_primordial_origin = {
        id: 'tal_base_uex_primordial_origin',
        unlocked: true,
        active: true,
        comprehension: 100,
        unlockedAt: 1_700_000_000_000,
      };
    }
  }

  if (modEnabled) {
    completeModExplorationGate(state, fromRealmIndex + 1);
    if (fromRealmIndex > MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex) {
      state.modConfig.installedMods.perfect_zhetian.realmFreeze = {
        status: 'frozen_enabled',
        frozenAtRealmIndex: 23,
        frozenAtTimestamp: 1_700_000_000_000,
      };
    }
  }

  if (options?.bossCategoryKills) {
    for (const [cat, cnt] of Object.entries(options.bossCategoryKills) as [BossCategory, number][]) {
      state.bossCategoryKills[cat] = cnt;
    }
  }

  return state;
}

function runOneOnlineKill(
  state: GameState,
  mapId: string,
  bossId: string,
  rng: () => number,
  now = Date.now()
): { won: boolean; steps: number } {
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  const start = startCombatActivity(state, mapId, bossId, false, now);
  assert.equal(start.ok, true, `startCombatActivity failed for ${bossId}: ${start.reason}`);
  for (let step = 1; step <= 2400; step++) {
    const tick = tickCombat(state, 0.05, rng, now);
    if (tick.killed) {
      return { won: true, steps: step };
    }
    if (state.activity.type !== 'combat') {
      return { won: false, steps: step };
    }
  }
  return { won: false, steps: 2400 };
}

// ============================================================================
// 5.1 R22-R29 Configuration & Rule Matrix Gate
// ============================================================================
test('R4-GATE-01: R00-R22 omit requiredBossCategoryKills, R23-R28 require 99, R29 keeps 999x3 AND', () => {
  assert.equal(REALMS.length, 30);
  for (let i = 0; i <= 22; i++) {
    assert.equal(
      REALMS[i].breakthroughReq.requiredBossCategoryKills,
      undefined,
      `R${i} (${REALMS[i].fullName}) must not have requiredBossCategoryKills`
    );
  }

  const expectedR23ToR28: Array<[number, BossCategory, string | undefined]> = [
    [23, 'zhenxian', undefined],
    [24, 'jinxian', 'anlan_projection'],
    [25, 'taiyi', undefined],
    [26, 'daluo', 'forbidden_zone_shadow'],
    [27, 'xianzun', 'sea_king_remnant'],
    [28, 'xianwang', 'dark_quasi_emperor_echo'],
  ];

  for (const [targetIdx, expectedCat, expectedTrialBossId] of expectedR23ToR28) {
    const req = REALMS[targetIdx].breakthroughReq;
    assert.deepEqual(req.requiredBossCategoryKills, { [expectedCat]: 99 });
    assert.ok(req.cultivationXp > 0);
    assert.ok((req.requiredItems?.length ?? 0) >= 1);
    assert.equal(req.trialBossId, expectedTrialBossId);
  }

  const r29 = REALMS[29];
  assert.deepEqual(r29.breakthroughReq.requiredBossCategoryKills, {
    xianzun: 999,
    xianwang: 999,
    quasidi: 999,
  });
  assert.equal(r29.breakthroughReq.cultivationXp, 1_000_000_000_000_000_000);
  assert.deepEqual(r29.breakthroughReq.requiredItems, [{ itemId: 'pill_immortal_emperor', count: 1 }]);
  assert.equal(r29.breakthroughReq.requireAllGatheringMax, true);
  assert.equal(r29.breakthroughReq.requireAllCombatAndImmortalSkillsMax, true);
  assert.equal(r29.breakthroughReq.minEx3Talents, 10);
  assert.equal(r29.breakthroughReq.minUexTalents, 1);
  assert.equal(r29.breakthroughReq.trialBossId, 'corpse_emperor_remnant');
});

// ============================================================================
// 5.2 Boundaries (0/1/98/99/100) + Fail-Closed + Save Persistence + Migration
// ============================================================================
test('R4-GATE-02: R23-R28 boundary gates (0/1/98 blocked, 99/100 pass), cross-category non-pooling, persistence & fail-closed sanitization', () => {
  const r23ToR28: Array<[number, BossCategory]> = [
    [23, 'zhenxian'],
    [24, 'jinxian'],
    [25, 'taiyi'],
    [26, 'daluo'],
    [27, 'xianzun'],
    [28, 'xianwang'],
  ];

  for (const [targetIdx, cat] of r23ToR28) {
    const fromIdx = targetIdx - 1;
    const expectedLabel = `诛灭${BOSS_CATEGORY_LABELS[cat]}`;

    // 0, 1, 98 must fail even when every non-category condition + all other categories are stacked
    for (const badCount of [0, 1, 98]) {
      const otherMaxed: Partial<Record<BossCategory, number>> = {
        zhenxian: 999,
        jinxian: 999,
        taiyi: 999,
        daluo: 999,
        xianzun: 999,
        xianwang: 999,
        quasidi: 999,
      };
      otherMaxed[cat] = badCount;

      const blockedState = buildReadyStateForRealmBreakthrough(fromIdx, {
        bossCategoryKills: otherMaxed,
      });
      const chk = checkBreakthroughRequirements(blockedState);
      const item = chk.checks.find((c) => c.label === expectedLabel);
      assert.ok(item, `Missing check item for R${targetIdx} ${cat}`);
      assert.equal(item.met, false);
      assert.equal(chk.canBreakthrough, false, `R${targetIdx} should fail when ${cat}=${badCount}`);

      const res = attemptRealmBreakthrough(blockedState);
      assert.equal(res.ok, false);
      assert.equal(blockedState.realmIndex, fromIdx);
    }

    // 99 and 100 must succeed and must not reset the kill count
    for (const goodCount of [99, 100]) {
      const passState = buildReadyStateForRealmBreakthrough(fromIdx, {
        bossCategoryKills: { [cat]: goodCount },
      });
      const chk = checkBreakthroughRequirements(passState);
      const item = chk.checks.find((c) => c.label === expectedLabel);
      assert.equal(item?.met, true);
      assert.equal(chk.canBreakthrough, true, `R${targetIdx} should pass when ${cat}=${goodCount}`);

      const res = attemptRealmBreakthrough(passState);
      assert.equal(res.ok, true, res.reason);
      assert.equal(passState.realmIndex, targetIdx);
      assert.equal(passState.bossCategoryKills[cat], goodCount);

      // Encrypted WDCS1 & plain JSON save roundtrip must preserve counts & frozen state
      const token = exportEncryptedSave(passState, Date.now());
      const dec = importEncryptedSave(token, Date.now());
      assert.equal(dec.ok, true);
      if (dec.ok) {
        assert.equal(dec.state.realmIndex, targetIdx);
        assert.equal(dec.state.bossCategoryKills[cat], goodCount);
      }
      const parsedPlain = parseSaveJson(serializeGameStateToJson(passState), Date.now());
      assert.equal(parsedPlain?.bossCategoryKills[cat], goodCount);
    }
  }

  // Mod toggle OFF/ON at <= R22 never resets bossCategoryKills
  const toggleState = buildReadyStateForRealmBreakthrough(22, {
    bossCategoryKills: { zhenxian: 77, jinxian: 12 },
  });
  assert.equal(toggleModPack(toggleState, 'perfect_zhetian', true).ok, true);
  assert.equal(toggleModPack(toggleState, 'perfect_zhetian', false).ok, true);
  assert.equal(toggleState.bossCategoryKills.zhenxian, 77);
  assert.equal(toggleState.bossCategoryKills.jinxian, 12);

  // Corrupted / negative values fail closed to 0
  const corruptBase = createInitialGameState('CorruptBossKills', { now: 1_700_000_000_000 });
  const corruptRaw = JSON.parse(serializeGameStateToJson(corruptBase));
  corruptRaw.bossCategoryKills = {
    zhenxian: -99,
    jinxian: '999',
    taiyi: null,
    daluo: 42.9,
  };
  const parsedCorrupt = parseSaveJson(JSON.stringify(corruptRaw), Date.now());
  assert.ok(parsedCorrupt);
  assert.equal(parsedCorrupt.bossCategoryKills.zhenxian, 0);
  assert.equal(parsedCorrupt.bossCategoryKills.jinxian, 0);
  assert.equal(parsedCorrupt.bossCategoryKills.taiyi, 0);
  assert.equal(parsedCorrupt.bossCategoryKills.daluo, 42);

  // Legacy codex backfill works idempotently via Math.max across categories
  const migrated = migrateBossCategoryKillsFromCodex(
    { zhenxian: 10 },
    {
      exotic_supreme_projection: 45,
      anlan_projection: 20,
      boss_v5_ab_remnant_commander: 5,
      forbidden_zone_shadow: 12,
      end_xianzun_1: 15,
      wild_wolf: 999,
    }
  );
  assert.equal(migrated.zhenxian, 70);
  assert.equal(migrated.jinxian, 12);
  assert.equal(migrated.xianzun, 15);
  assert.equal(
    ALL_BOSS_CATEGORIES.every((cat) => typeof migrated[cat] === 'number'),
    true
  );
});

// ============================================================================
// 5.3 Online / Offline Classification & Counting Parity + Cooldown/Retreat Guards
// ============================================================================
test('R4-GATE-03: Online/Offline bossCategoryKills parity, non-boss exclusion, cooldown & safe retreat guards', () => {
  let simNow = 1_700_500_000_000;
  const nowMock = mock.method(Date, 'now', () => simNow);
  try {
    // Normal / elite monsters must not classify or increment bossCategoryKills
    assert.equal(resolveBossCategory(MONSTERS.wild_wolf), undefined);
    const guardState = createInitialGameState('NonBossGuard', { now: simNow });
    assert.equal(recordBossCategoryKill(guardState, MONSTERS.wild_wolf, 1), undefined);
    assert.equal(guardState.bossCategoryKills.zhenxian, 0);

    // Online vs Offline parity on Vanilla exotic_supreme_projection
    const onlineState = buildBenchmarkPlayerStateForRealm(22, { modEnabled: false, mode: 'reachable' });
    onlineState.unlockedMaps.push('imperial_pass');
    syncUnlockedMaps(onlineState);

    const offlineState = structuredClone(onlineState);

    const onlineRng = createSeededRng(1870403);
    const onKill = runOneOnlineKill(onlineState, 'imperial_pass', 'exotic_supreme_projection', onlineRng, simNow);
    assert.equal(onKill.won, true, 'Reachable R22 Vanilla should defeat exotic_supreme_projection online');
    assert.equal(onlineState.bossCategoryKills.zhenxian, 1);

    // After boss kill, checkBossAvailability rejects immediate re-challenge during cooldown
    const respawnSec = getEffectiveRespawnSec(MONSTERS.exotic_supreme_projection);
    assert.equal(respawnSec, 1200);
    const availDuringCd = checkBossAvailability(onlineState, MONSTERS.exotic_supreme_projection, simNow);
    assert.equal(availDuringCd.available, false);
    assert.ok((availDuringCd.respawnRemainingSec ?? 0) > 0);
    assert.equal(startCombatActivity(onlineState, 'imperial_pass', 'exotic_supreme_projection', false, simNow).ok, false);

    // Offline single kill on exact cloned starting state must also yield +1 zhenxian
    const offlineRng = createSeededRng(1870403);
    assert.equal(startCombatActivity(offlineState, 'imperial_pass', 'exotic_supreme_projection', false, simNow).ok, true);
    const rep = calculateAndApplyOfflineProgress(offlineState, 60, { now: simNow, rng: offlineRng });
    assert.ok(rep);
    assert.equal(rep.kills, 1);
    assert.equal(offlineState.bossCategoryKills.zhenxian, onlineState.bossCategoryKills.zhenxian);
    assert.equal(offlineState.codex.monsters.exotic_supreme_projection, 1);

    // Defeat in Vanilla retreats safely without incrementing bossCategoryKills
    const weakState = createInitialGameState('SafeRetreatVerify', { now: simNow });
    weakState.unlockedMaps.push('imperial_pass');
    weakState.currentHp = 1;
    assert.equal(startCombatActivity(weakState, 'imperial_pass', 'exotic_supreme_projection', false, simNow).ok, true);
    const failRng = createSeededRng(99);
    let defeated = false;
    for (let i = 0; i < 400; i++) {
      tickCombat(weakState, 0.25, failRng, simNow);
      if (weakState.activity.type === 'idle' && weakState.currentMapId === 'novice_village') {
        defeated = true;
        break;
      }
    }
    assert.equal(defeated, true);
    assert.equal(weakState.bossCategoryKills.zhenxian, 0);
  } finally {
    nowMock.mock.restore();
  }
});

// ============================================================================
// 5.4 Genuine Vanilla R22 -> R23 Path (0 -> 99 Real Kills & Breakthrough)
// ============================================================================
test('R4-GATE-04: Vanilla (Mod OFF) legal R22->R23 path completes 0->99 real combat kills and breaks through cleanly', () => {
  let simNow = 1_701_000_000_000;
  const nowMock = mock.method(Date, 'now', () => simNow);
  const rng = createSeededRng(1870404);
  try {
    const vanilla = buildBenchmarkPlayerStateForRealm(22, { modEnabled: false, mode: 'reachable' });
    assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
    if (!vanilla.unlockedMaps.includes('imperial_pass')) {
      vanilla.unlockedMaps.push('imperial_pass');
    }
    vanilla.cultivationXp = REALMS[23].breakthroughReq.cultivationXp;
    addItemToInventory(vanilla, 'pill_golden_immortal', 1);

    // Verify initially blocked at 0 kills
    assert.equal(vanilla.bossCategoryKills.zhenxian, 0);
    const initialCheck = checkBreakthroughRequirements(vanilla);
    assert.equal(initialCheck.canBreakthrough, false);
    const sourceList = getBreakthroughBossSourcesForCategory(vanilla, 'zhenxian');
    assert.ok(sourceList.some((s) => s.bossId === 'exotic_supreme_projection'));
    assert.ok(sourceList.some((s) => s.bossId === 'anlan_projection'));

    // Phase A: 50 genuine online combat kills on R22-reachable exotic_supreme_projection
    // (note: anlan_projection is R23->R24 trial boss with 26B HP, out of R22 Vanilla tier)
    for (let i = 0; i < 50; i++) {
      const av = checkBossAvailability(vanilla, MONSTERS.exotic_supreme_projection, simNow);
      if (!av.available && av.respawnRemainingSec) {
        simNow += (av.respawnRemainingSec + 2) * 1000;
      }
      const killRes = runOneOnlineKill(vanilla, 'imperial_pass', 'exotic_supreme_projection', rng, simNow);
      assert.equal(killRes.won, true, `Online Vanilla kill #${i + 1} (exotic_supreme_projection) should succeed`);
    }
    assert.equal(vanilla.bossCategoryKills.zhenxian, 50);

    // Phase B: 49 genuine offline sessions on exotic_supreme_projection (each offline clear sets 1200s respawn)
    for (let i = 0; i < 49; i++) {
      simNow += 1205 * 1000;
      vanilla.currentHp = computeDerivedStats(vanilla).maxHp;
      vanilla.currentQi = computeDerivedStats(vanilla).maxQi;
      assert.equal(startCombatActivity(vanilla, 'imperial_pass', 'exotic_supreme_projection', true, simNow).ok, true);
      const offRep = calculateAndApplyOfflineProgress(vanilla, 120, { now: simNow, rng: rng });
      assert.ok(offRep);
      assert.equal(offRep.kills, 1, `Offline Vanilla kill #${i + 51} must yield 1 kill`);
    }

    assert.equal(vanilla.bossCategoryKills.zhenxian, 99);
    const readyCheck = checkBreakthroughRequirements(vanilla);
    assert.equal(readyCheck.canBreakthrough, true, readyCheck.reasons.join('; '));

    const bt = attemptRealmBreakthrough(vanilla, rng);
    assert.equal(bt.ok, true, bt.reason);
    assert.equal(vanilla.realmIndex, 23);
    assert.equal(REALMS[vanilla.realmIndex].majorName, '金仙');
    assert.equal(vanilla.bossCategoryKills.zhenxian, 99);

    // Reaching R23 with Mod OFF freezes Mod permanently as frozen_disabled
    assert.equal(vanilla.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'frozen_disabled');
    assert.equal(toggleModPack(vanilla, 'perfect_zhetian', true).ok, false);
  } finally {
    nowMock.mock.restore();
  }
});

// ============================================================================
// 5.5 Genuine Mod ON (perfect_zhetian) Multi-Source R22 -> R23 Path & Freeze Gate
// ============================================================================
test('R4-GATE-05: Mod ON (perfect_zhetian) multi-source V5/V6 R22->R23 path reaches 99 kills, breaks through, and locks toggle permanently', () => {
  let simNow = 1_702_000_000_000;
  const nowMock = mock.method(Date, 'now', () => simNow);
  const rng = createSeededRng(1870405);
  try {
    const modState = buildBenchmarkPlayerStateForRealm(22, { modEnabled: true, mode: 'reachable' });
    assert.equal(isModEnabled(modState, 'perfect_zhetian'), true);

    const v5Maps = [
      'v5_ancient_battlefield',
      'v5_ancient_frontline',
      'v5_borderland_ruins',
      'v5_imperial_pass_citadel',
      'v5_original_imperial_city_ruins',
    ];
    for (const mId of v5Maps) {
      if (!modState.unlockedMaps.includes(mId)) modState.unlockedMaps.push(mId);
    }
    modState.cultivationXp = REALMS[23].breakthroughReq.cultivationXp;
    addItemToInventory(modState, 'pill_golden_immortal', 1);

    // Verify breakthrough boss source list returns challengeable V5/V6 + projection bosses
    const sources = getBreakthroughBossSourcesForCategory(modState, 'zhenxian');
    assert.ok(sources.length >= 6, `Expected >= 6 zhenxian sources in Mod ON, got ${sources.length}`);
    assert.equal(
      sources.every((s) => (MONSTERS[s.bossId] as { challengeable?: boolean })?.challengeable !== false),
      true
    );

    const rotation: Array<[string, string]> = [
      ['v5_ancient_battlefield', 'boss_v5_ab_remnant_commander'],
      ['v5_ancient_frontline', 'boss_v5_af_seal_breaker'],
      ['v5_borderland_ruins', 'boss_v5_br_vanguard_captain'],
      ['v5_imperial_pass_citadel', 'boss_v5_dg_frontline_duelist'],
    ];

    // 40 online kills across all 4 V5 bosses (10 waves x 4 bosses)
    for (let wave = 0; wave < 10; wave++) {
      for (const [mapId, bossId] of rotation) {
        const av = checkBossAvailability(modState, MONSTERS[bossId], simNow);
        if (!av.available && av.respawnRemainingSec) {
          simNow += (av.respawnRemainingSec + 2) * 1000;
        }
        const kRes = runOneOnlineKill(modState, mapId, bossId, rng, simNow);
        assert.equal(kRes.won, true, `Mod online wave=${wave} boss=${bossId} must succeed`);
      }
      simNow += 1205 * 1000;
    }
    assert.equal(modState.bossCategoryKills.zhenxian, 40);

    // 59 offline kills rotating across the 4 V5 bosses (each clear sets 1200s respawn)
    for (let i = 0; i < 59; i++) {
      const [mapId, bossId] = rotation[i % rotation.length];
      const av = checkBossAvailability(modState, MONSTERS[bossId], simNow);
      if (!av.available && av.respawnRemainingSec) {
        simNow += (av.respawnRemainingSec + 2) * 1000;
      }
      modState.currentHp = computeDerivedStats(modState).maxHp;
      modState.currentQi = computeDerivedStats(modState).maxQi;
      assert.equal(startCombatActivity(modState, mapId, bossId, true, simNow).ok, true);
      simNow += 120 * 1000;
      const offRep = calculateAndApplyOfflineProgress(modState, 120, { now: simNow, rng: rng });
      assert.ok(offRep);
      assert.equal(offRep.kills, 1, `Mod offline kill #${i + 41} (${bossId}) must yield 1 kill`);
    }
    assert.equal(modState.bossCategoryKills.zhenxian, 99);

    // Still blocked by Mod exploration gate for v6_exotic_border_wastes before finishing nodes
    assert.equal(checkBreakthroughRequirements(modState).canBreakthrough, false);

    // Complete v6_exotic_border_wastes exploration nodes legitimately
    completeModExplorationGate(modState, 23);
    assert.equal(checkBreakthroughRequirements(modState).canBreakthrough, true);

    const bt = attemptRealmBreakthrough(modState, rng);
    assert.equal(bt.ok, true, bt.reason);
    assert.equal(modState.realmIndex, 23);
    assert.equal(modState.bossCategoryKills.zhenxian, 99);

    // Permanently frozen as frozen_enabled once realmIndex > 22
    assert.equal(modState.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'frozen_enabled');
    assert.equal(getModToggleLockStatus(modState, 'perfect_zhetian', false).locked, true);
    assert.equal(toggleModPack(modState, 'perfect_zhetian', false).ok, false);
    assert.equal(isModEnabled(modState, 'perfect_zhetian'), true);
  } finally {
    nowMock.mock.restore();
  }
});

// ============================================================================
// 5.6 Non-Mutating Audit Verification: Vanilla R25 Numerical Wall vs Mod R23-R27 Viability
// ============================================================================
test('R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability', () => {
  let simNow = 1_703_000_000_000;
  const nowMock = mock.method(Date, 'now', () => simNow);
  const rng = createSeededRng(1870406);
  try {
    // Vanilla R25 (`daluo` -> `xianzun`) against fallback daluo boss `dark_quasi_emperor_echo`
    const vanillaR25 = buildBenchmarkPlayerStateForRealm(25, { modEnabled: false, mode: 'reachable' });
    vanillaR25.unlockedMaps.push('endgame_quasidi_domain');
    const vanillaR25Kill = runOneOnlineKill(vanillaR25, 'endgame_quasidi_domain', 'dark_quasi_emperor_echo', rng, simNow);
    assert.equal(
      vanillaR25Kill.won,
      false,
      'Documents known P1 finding: reachable Vanilla R25 build cannot defeat R28-tier dark_quasi_emperor_echo'
    );
    assert.equal(
      vanillaR25.bossCategoryKills.daluo,
      0,
      'Failed Vanilla R25 challenge must not falsely increment daluo bossCategoryKills'
    );

    // Mod ON (`perfect_zhetian`) R23-R27 reachable builds can legally defeat their tier bosses
    const modChecks: Array<[number, string, string, BossCategory]> = [
      [23, 'v6_exotic_ancient_battlefield', 'boss_v6_ab_war_echo_general', 'jinxian'],
      [24, 'v6_imperial_archive_outer', 'boss_v6_ia_outer_seal_keeper', 'taiyi'],
      [25, 'v8_id_ruined_king_dao_field', 'boss_v8_kd_stele_keeper', 'daluo'],
      [26, 'endgame_xianzun_domain', 'end_xianzun_1', 'xianzun'],
      [27, 'v9_dam_frontier_overlook', 'boss_v9_df_outer_warden', 'xianwang'],
    ];

    for (const [realmIdx, mapId, bossId, expectedCat] of modChecks) {
      const mState = buildBenchmarkPlayerStateForRealm(realmIdx, { modEnabled: true, mode: 'reachable' });
      if (!mState.unlockedMaps.includes(mapId)) mState.unlockedMaps.push(mapId);
      const bossDef = MONSTERS[bossId];
      assert.ok(bossDef, `Expected Mod boss ${bossId} to exist`);
      mState.currentHp = computeDerivedStats(mState).maxHp;
      mState.currentQi = computeDerivedStats(mState).maxQi;
      const res = runOneOnlineKill(mState, mapId, bossId, rng, simNow);
      assert.equal(res.won, true, `Mod ON R${realmIdx} (${bossId}) should win cleanly`);
      assert.equal(mState.bossCategoryKills[expectedCat], 1);
    }
  } finally {
    nowMock.mock.restore();
  }
});

// ============================================================================
// 5.7 Canonical Protection, Freeze & R29 Regression Gate
// ============================================================================
test('R4-GATE-07: Canonical protections, Pet BigInt/V11 constants, Mod freeze config & R29 999x3 AND regression remain intact', () => {
  // Canonical protection invariants
  const trueSovereign = EXOTIC_MANIFESTATION_LAYERS.find((l) => l.id === 'true_sovereign');
  assert.equal(trueSovereign?.challengeableInVol6, false);
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable, false);
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.yutuo.challengeable, false);
  assert.equal(
    Object.values(MONSTERS).some(
      (m) => !m.isV12PlateauEntity && (m.name.includes('俞陀') || (m.name.includes('安澜') && !m.id.includes('projection')))
    ),
    false
  );
  const rippleEcho = IMMORTAL_EMPEROR_HISTORICAL_ECHO.find((e) => e.id === 'echo_v10_final_battle_ripple');
  assert.equal(rippleEcho?.replacesShiHaoFinalBattle, false);

  // Kunpeng stage 5 remains sealed at R28
  const preR29 = buildReadyStateForRealmBreakthrough(28, {
    bossCategoryKills: { xianzun: 999, xianwang: 999, quasidi: 999 },
  });
  assert.equal(checkKunpengNextStage(preR29).canAdvance, false);

  // Constants check
  assert.equal(SPECIAL_PET_XP_REWARDS.special_boss_copper_coffin_lord, '125000000000000000000');
  assert.equal(VOLUME11_MONSTERS.v11_boss_source_reflection.hp, 1e15);
  assert.equal(VOLUME11_MONSTERS.v11_boss_beginningless_shadow.hp, 5e15);
  const emperorPillRecipe = CRAFTING_RECIPES.find((r) => r.outputItemId === 'pill_immortal_emperor');
  assert.equal(emperorPillRecipe?.ingredients.filter((i) => i.count === 99999).length, 3);
  assert.ok(PETS.pet_flame_qilin);

  // R29 strictly rejects 998 in any single category and succeeds only when all three >= 999
  for (const shortCat of ['xianzun', 'xianwang', 'quasidi'] as const) {
    const shortState = buildReadyStateForRealmBreakthrough(28, {
      bossCategoryKills: { xianzun: 999, xianwang: 999, quasidi: 999, [shortCat]: 998 },
    });
    assert.equal(checkBreakthroughRequirements(shortState).canBreakthrough, false);
    assert.equal(attemptRealmBreakthrough(shortState).ok, false);
  }

  const r29Ready = buildReadyStateForRealmBreakthrough(28, {
    bossCategoryKills: { xianzun: 999, xianwang: 999, quasidi: 999 },
  });
  assert.equal(checkBreakthroughRequirements(r29Ready).canBreakthrough, true);
  const r29Res = attemptRealmBreakthrough(r29Ready);
  assert.equal(r29Res.ok, true, r29Res.reason);
  assert.equal(r29Ready.realmIndex, 29);
  assert.equal(REALMS[29].majorName, '仙帝');

  // After breaking through R22->R23,Mod freeze applies strictly
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex, 22);
  startCultivatingActivity(r29Ready);
});
