import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from './data/skills';
import { ITEMS } from './data/items';
import { TALENTS } from './data/talentsData';
import { TECHNIQUES } from './data/techniques';
import { createSeededRng, runStage18_3b1_V2RealProgression } from './stage18_3b1_v2_runner';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import {
  startCraftingActivity,
  startCultivatingActivity,
  startGatheringActivity,
  startImmortalBranchTraining,
} from './systems/engine';
import { equipInventoryItem, getItemCount } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { getPetCumulativeXpBigInt, getPetXpBigInt, resolvePetXpReward } from './systems/petXpSystem';
import { buyFromNpcShop, checkAndGrantPets, setActivePet, syncUnlockedMaps } from './systems/questSystem';
import {
  allocateAttributePoint,
  checkBreakthroughRequirements,
  toggleTechniqueEquip,
  upgradeTechniqueLevel,
} from './systems/realmSystem';
import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats, getUnlockedTechniqueSlots } from './systems/statsSystem';
import { comprehendTalent, unlockTalent } from './systems/talentsSystem';
import { GameState, SkillId } from './types';

import { HISTORICAL_STAGE18_3_RULE_VERSION } from './stage18_3_historical_rule_adapter';
import { readHistoricalCsvReadOnly } from './testReportIsolation';

function parseCsvContentRows(rawContent: string): { headers: string[]; rows: Record<string, string>[] } {
  const raw = rawContent.trimEnd();
  const lines = raw.split('\n');
  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = splitLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

test('B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)', () => {
  let simNow = 1_700_000_000_000;
  const advanceClockMs = (ms: number) => {
    simNow += ms;
  };
  const restoredNow = mock.method(Date, 'now', () => simNow);
  const rng = createSeededRng(20261201);
  const restoredRand = mock.method(Math, 'random', rng);

  try {
    const v2Run = runStage18_3b1_V2RealProgression(advanceClockMs, {
      vanillaPreP0: true,
      breakthroughRuleMode: HISTORICAL_STAGE18_3_RULE_VERSION,
    });
    assert.equal(v2Run.blockedOrNotes.length, 0);

    // Reproduce P2 -> Q1..Q10 replay & R29 probe state cleanly up to line 1173 of R1 test
    const r29ProbeState = structuredClone(v2Run.stages.P2);
    for (let q = 1; q <= 10; q++) {
      const qId = `end_quasidi_${q}`;
      if (getItemCount(r29ProbeState, 'potion_major_heal') < 20) {
        buyFromNpcShop(r29ProbeState, 'npc_qingfeng_alchemist', 'potion_major_heal', 50);
      }
      const mob = MONSTERS[qId];
      assert.ok(mob);
      const stPre = computeDerivedStats(r29ProbeState);
      r29ProbeState.currentHp = stPre.maxHp;
      r29ProbeState.currentQi = stPre.maxQi;
      assert.equal(startCombatActivity(r29ProbeState, mob.mapId, qId, false).ok, true);
      for (let step = 1; step <= 1200; step++) {
        if (tickCombat(r29ProbeState, 0.05, rng).killed) break;
      }
      const pts = Math.max(0, Math.floor(r29ProbeState.unspentAttrPoints));
      if (pts > 0) allocateAttributePoint(r29ProbeState, 'constitution', pts);
    }

    for (const [actId, reqLv] of [
      ['mine_immortal_gold', 99],
      ['chop_taiyi_ancient_timber', 99],
      ['gather_daluo_immortal_herb', 99],
      ['hunt_tribulation_beasts', 99],
      ['fish_xianzun_soul_pearl', 99],
    ] as const) {
      const act = GATHERING_ACTIONS.find((g) => g.id === actId)!;
      let gl = 0;
      while ((r29ProbeState.skills[act.skillId]?.level ?? 1) < reqLv && gl < 40) {
        gl += 1;
        startGatheringActivity(r29ProbeState, actId);
        calculateAndApplyOfflineProgress(r29ProbeState, 86400, { now: Date.now(), rng: rng });
        advanceClockMs(86400 * 1000);
      }
    }
    for (const mode of ['qiBreathingTrain', 'fiveElementsTrain'] as const) {
      let il = 0;
      while (
        ((r29ProbeState.skills.qiBreathing?.level ?? 1) < 99 ||
          (r29ProbeState.skills.fiveElements?.level ?? 1) < 99) &&
        il < 35
      ) {
        il += 1;
        startImmortalBranchTraining(r29ProbeState, mode);
        calculateAndApplyOfflineProgress(r29ProbeState, 86400, { now: Date.now(), rng: rng });
        advanceClockMs(86400 * 1000);
      }
    }
    for (const [sk, recId] of [
      ['pillRefining', 'refine_daluo_pill'],
      ['artifactForging', 'forge_five_element_sword'],
    ] as const) {
      let cl = 0;
      const recDef = CRAFTING_RECIPES.find((r) => r.id === recId);
      if (recDef) {
        while ((r29ProbeState.skills[sk as SkillId]?.level ?? 1) < 99 && cl < 45) {
          cl += 1;
          startCraftingActivity(r29ProbeState, recId);
          calculateAndApplyOfflineProgress(r29ProbeState, 86400, { now: Date.now(), rng: rng });
          advanceClockMs(86400 * 1000);
        }
      }
    }
    let tg = 0;
    while (
      (['swordsmanship', 'fistcraft', 'bladecraft', 'footwork', 'defense', 'internalQi'] as const).some(
        (sk) => (r29ProbeState.skills[sk]?.level ?? 1) < 99
      ) &&
      tg < 30
    ) {
      tg += 1;
      for (const wpId of ['forge_five_element_sword', 'forge_quasidi_abyss_halberd'] as const) {
        const wItem = r29ProbeState.inventory.find(
          (i) => ITEMS[i.itemId]?.weaponType === (wpId.includes('sword') ? 'sword' : 'blade')
        );
        if (wItem) equipInventoryItem(r29ProbeState, wItem.uid);
        startCombatActivity(r29ProbeState, 'sea_of_realms', 'sea_dark_creature', true);
        calculateAndApplyOfflineProgress(r29ProbeState, 86400, { now: Date.now(), rng: rng });
        advanceClockMs(86400 * 1000);
      }
    }
    while (r29ProbeState.cultivationXp < REALMS[29].breakthroughReq.cultivationXp) {
      startCultivatingActivity(r29ProbeState);
      calculateAndApplyOfflineProgress(r29ProbeState, 86400, { now: Date.now(), rng: rng });
      advanceClockMs(86400 * 1000);
    }
    const ceMob = MONSTERS.corpse_emperor_remnant;
    assert.ok(ceMob);
    const cePre = computeDerivedStats(r29ProbeState);
    r29ProbeState.currentHp = cePre.maxHp;
    r29ProbeState.currentQi = cePre.maxQi;
    assert.equal(startCombatActivity(r29ProbeState, ceMob.mapId, ceMob.id, false).ok, true);
    for (let step = 1; step <= 1200; step++) {
      if (tickCombat(r29ProbeState, 0.05, rng).killed) break;
    }
    assert.ok(r29ProbeState.defeatedBosses.includes('corpse_emperor_remnant'));

    for (const t of Object.values(TALENTS)) {
      unlockTalent(r29ProbeState, t.id);
      if (r29ProbeState.talents.entries[t.id]?.unlocked) comprehendTalent(r29ProbeState, t.id, 100);
    }

    const beforeSkills: Record<string, number> = {};
    for (const sk of Object.keys(SKILLS) as SkillId[]) {
      beforeSkills[sk] = r29ProbeState.skills[sk]?.level ?? 1;
    }
    const beforeBossKills = { ...(r29ProbeState.bossCategoryKills ?? {}) };

    // Apply exact R1 lines 1173-1185 bridge
    const r29Derived = structuredClone(r29ProbeState);
    const modifiedSkills: string[] = [];
    for (const sk of Object.keys(r29Derived.skills) as SkillId[]) {
      if ((r29Derived.skills[sk]?.level ?? 1) < 99) {
        r29Derived.skills[sk].level = 99;
        modifiedSkills.push(sk);
      }
    }
    r29Derived.bossCategoryKills = {
      ...(r29Derived.bossCategoryKills ?? {
        xianzun: 0,
        xianwang: 0,
        quasidi: 0,
        xiandi: 0,
        jidao: 0,
        beyond_jidao: 0,
      }),
      xianzun: 99999,
      xianwang: 99999,
      quasidi: 99999,
    };

    // Case A verification: all 18 skills were ALREADY >= 99 prior to bridge loop
    assert.equal(Object.keys(beforeSkills).length, 18);
    for (const [sk, lv] of Object.entries(beforeSkills)) {
      assert.ok(lv >= 99, `Expected pre-bridge ${sk} >= 99, got ${lv}`);
    }
    assert.equal(modifiedSkills.length, 0, 'Skill loop must modify 0 skills (Case A)');

    // Boss category bridge verification: 10 -> 99999 (+99989 each)
    assert.equal(beforeBossKills.xianzun, 10);
    assert.equal(beforeBossKills.xianwang, 10);
    assert.equal(beforeBossKills.quasidi, 10);
    assert.equal(r29Derived.bossCategoryKills.xianzun, 99999);
    assert.equal(r29Derived.bossCategoryKills.xianwang, 99999);
    assert.equal(r29Derived.bossCategoryKills.quasidi, 99999);

    // Pre-bridge UEX is blocked because tal_base_uex_primordial_origin requires bossCategoryKills.quasidi >= 100 (was 10)
    const chkBefore = checkBreakthroughRequirements(r29ProbeState);
    const uexCheckBefore = chkBefore.checks.find((c) => c.label.includes('UEX'));
    assert.equal(uexCheckBefore?.met, false);

    // After bossCategoryKills bridge (>= 100 quasidi), official syncLegalTalentsAndTechs unlocks UEX cleanly without talent injection
    const maxSlots = getUnlockedTechniqueSlots(r29Derived.realmIndex);
    const sortedTechs = Object.values(r29Derived.techniques).sort((a, b) => (b.level ?? 1) - (a.level ?? 1));
    for (const tp of sortedTechs) {
      if (tp.equipped) toggleTechniqueEquip(r29Derived, tp.id);
    }
    let eqN = 0;
    for (const tp of sortedTechs) {
      if (eqN < maxSlots && toggleTechniqueEquip(r29Derived, tp.id).ok) eqN++;
      const maxL = TECHNIQUES[tp.id]?.maxLevel ?? 100;
      for (let u = tp.level; u < maxL; u++) {
        if (!upgradeTechniqueLevel(r29Derived, tp.id).ok) break;
      }
    }
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const t of Object.values(TALENTS)) {
        if (!r29Derived.talents.entries[t.id]?.unlocked && unlockTalent(r29Derived, t.id).ok) progressed = true;
        if (r29Derived.talents.entries[t.id]?.unlocked && (r29Derived.talents.entries[t.id].comprehension ?? 0) < 100) {
          comprehendTalent(r29Derived, t.id, 100);
        }
      }
    }
    const unlockedUexAfter = Object.values(TALENTS)
      .filter((t) => t.tier === 'UEX' && r29Derived.talents.entries[t.id]?.unlocked)
      .map((t) => t.id);
    assert.ok(unlockedUexAfter.includes('tal_base_uex_primordial_origin'), 'Bridging quasidi kills + official unlockTalent unlocks tal_base_uex_primordial_origin');
    const chkDerived = checkBreakthroughRequirements(r29Derived);
    assert.equal(chkDerived.checks.find((c) => c.label.includes('UEX'))?.met, true);
  } finally {
    restoredNow.mock.restore();
    restoredRand.mock.restore();
  }
});

test('B35-R1.1-02: Audit R1 ledger & R1.1 legitimacy matrix reclassification counts', () => {
  const r1Legit = parseCsvContentRows(readHistoricalCsvReadOnly('STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv'));
  assert.equal(r1Legit.rows.length, 89);

  const r1Build = parseCsvContentRows(readHistoricalCsvReadOnly('STAGE18_3B3_5_R1_BUILD_MATRIX.csv'));
  assert.equal(r1Build.rows.length, 57);
  const synCapRows = r1Build.rows.filter((r) => r.tier_profile === 'synthetic_cap_t3');
  assert.equal(synCapRows.length, 9, 'R1_BUILD_MATRIX must contain 9 synthetic_cap_t3 rows across 3 style groups');

  const ledger = parseCsvContentRows(
    readHistoricalCsvReadOnly('STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv', {
      preferCommittedHeadIfPreDirty: true,
    })
  );
  assert.equal(ledger.rows.length, 443);
  assert.equal(ledger.rows.filter((r) => r.bigint_conserved === 'true').length, 443);
  assert.equal(ledger.rows.filter((r) => r.triggered_catchup === 'true').length, 404);
  assert.equal(ledger.rows.filter((r) => r.overflow_xp_after !== '0').length, 0);

  const r11 = parseCsvContentRows(readHistoricalCsvReadOnly('STAGE18_3B3_5_R1_1_LEGITIMACY_MATRIX.csv'));
  assert.deepEqual(r11.headers, r1Legit.headers, 'R1.1 legitimacy matrix must keep all 15 required columns');
  assert.equal(r11.rows.length, 89, 'R1.1 legitimacy matrix must cover all 89 baseline/R1 rows');

  const countByTier: Record<string, number> = {};
  for (const row of r11.rows) {
    countByTier[row.evidence_tier] = (countByTier[row.evidence_tier] ?? 0) + 1;
  }
  assert.equal(countByTier.REAL_GAMEPLAY_PROGRESSION, 2, 'Exactly 2 independent chronological progression paths');
  assert.equal(countByTier.REAL_GAMEPLAY_MILESTONE, 4, 'Exactly 4 intermediate R23..R26 milestone snapshots');
  assert.equal(countByTier.GAMEPLAY_DERIVED_BUILD_PROBE, 9, 'Exactly 9 controlled style comparison probes (3 R28 + 6 R29)');
  assert.equal(countByTier.PARTIALLY_GAMEPLAY_DERIVED, 1, 'Exactly 1 bridged R29 chain');
  assert.equal(countByTier.NOT_VERIFIED, 1, 'Exactly 1 zero-injection R28->R29 block probe');
  assert.equal(countByTier.SYNTHETIC_PRESEEDED_BENCHMARK, 72, 'Exactly 72 original B-3-5 synthetic benchmarks');
});

test('B35-R1.1-03: Verify production tickCombat does not reset HP/Qi & triggers unified BigInt pet XP settlement', () => {
  const s = createInitialGameState('AuditFixture', { now: 1_700_000_000_000 });
  syncUnlockedMaps(s);
  s.level = 10;
  allocateAttributePoint(s, 'constitution', 20);
  // Equip active pet once unlocked via real bamboo_forest kill count threshold (>= 15)
  s.codex.monsters.wild_rabbit = 15;
  checkAndGrantPets(s);
  assert.ok(s.pets.owned.pet_bamboo_hound);
  assert.equal(setActivePet(s, 'pet_bamboo_hound').ok, true);

  // Put player at non-full HP/Qi before combat; verify tickCombat does NOT reset HP/Qi to max
  const st = computeDerivedStats(s);
  const startHp = Math.floor(st.maxHp * 0.6);
  const startQi = Math.floor(st.maxQi * 0.4);
  s.currentHp = startHp;
  s.currentQi = startQi;
  assert.equal(startCombatActivity(s, 'bamboo_forest', 'wild_rabbit', false).ok, true);
  assert.equal(s.currentHp, startHp, 'startCombatActivity must not reset player HP');
  assert.equal(s.currentQi, startQi, 'startCombatActivity must not reset player Qi');

  const petBeforeXp = getPetXpBigInt(s.pets.owned.pet_bamboo_hound);
  const rng = createSeededRng(12345);
  let killed = false;
  for (let i = 0; i < 400; i++) {
    const ev = tickCombat(s, 0.05, rng);
    if (ev.killed) {
      killed = true;
      break;
    }
  }
  assert.equal(killed, true);
  assert.notEqual(s.currentQi, st.maxQi, 'tickCombat without fixture loop does not pin Qi at maxQi');
  const expectedXp = resolvePetXpReward(MONSTERS.wild_rabbit, MONSTERS.wild_rabbit.xpReward).perKillXp;
  const petAfterXp = getPetXpBigInt(s.pets.owned.pet_bamboo_hound);
  assert.equal(petAfterXp - petBeforeXp, expectedXp, 'handleMonsterDefeated -> grantActivePetXpFromKill exact BigInt gain');

  // Verify offline combat uses same per-kill BigInt pet XP entrypoint
  const offClone = createInitialGameState('AuditOffline', { now: 1_700_000_000_000 });
  syncUnlockedMaps(offClone);
  offClone.level = 10;
  allocateAttributePoint(offClone, 'constitution', 20);
  offClone.codex.monsters.wild_rabbit = 15;
  checkAndGrantPets(offClone);
  assert.equal(setActivePet(offClone, 'pet_bamboo_hound').ok, true);
  assert.equal(startCombatActivity(offClone, 'bamboo_forest', 'wild_rabbit', true).ok, true);
  const rep = calculateAndApplyOfflineProgress(offClone, 60, { now: Date.now(), rng: createSeededRng(12345) });
  assert.ok(rep && rep.kills >= 1);
  const offPet = offClone.pets.owned.pet_bamboo_hound;
  assert.equal(getPetCumulativeXpBigInt(offPet.level) + getPetXpBigInt(offPet), expectedXp * BigInt(rep.kills));
});
