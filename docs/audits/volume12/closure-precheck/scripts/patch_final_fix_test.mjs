import fs from 'node:fs';

const f = 'src/game/stage_xii_content_06_final_fix.test.ts';
let c = fs.readFileSync(f, 'utf8');

// 1. Remove nonexistent plateauConsciousnessDefeated
c = c.replace('  v12.plateauConsciousnessDefeated = true;\r\n', '');
c = c.replace('  v12.plateauConsciousnessDefeated = true;\n', '');

// 2. Fix zoneAuth fields to match Volume12C06ZoneAuthEntry
const oldZoneAuth = `  c06.zoneAuth = {
    'EX-01': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
    'EX-02': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
    'EX-03': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
    'EX-04': { battleAuthorized: true, idleAuthorized: true, bossDefeatedRecord: true, authorizedAt: now },
  };`;
const newZoneAuth = `  c06.zoneAuth = {
    'EX-01': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
    'EX-02': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
    'EX-03': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
    'EX-04': { zoneAccess: true, zoneCombat: true, purificationIdleCert: true, bossDefeatedRecord: true },
  };`;
c = c.replace(oldZoneAuth, newZoneAuth).replace(oldZoneAuth.replace(/\n/g, '\r\n'), newZoneAuth);

// 3. Fix regionBossVictories missing lastDefeatedAt
const oldBoss = `  c06.regionBossVictories = {
    c06_boss_ember_aggregate: { firstDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_burial_spirit: { firstDefeatedAt: now, killCount: 1 },
    c06_boss_primordial_guixu_beast: { firstDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_annihilation_avatar: { firstDefeatedAt: now, killCount: 1 },
  };`;
const newBoss = `  c06.regionBossVictories = {
    c06_boss_ember_aggregate: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_burial_spirit: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
    c06_boss_primordial_guixu_beast: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
    c06_boss_myriad_annihilation_avatar: { firstDefeatedAt: now, lastDefeatedAt: now, killCount: 1 },
  };`;
c = c.replace(oldBoss, newBoss).replace(oldBoss.replace(/\n/g, '\r\n'), newBoss);

// 4. Narrow decoded union cleanly in roundtripWDCS1
const oldRt = `  const decoded = importEncryptedSave(encoded, now);
  check(decoded.ok && Boolean(decoded.state), 'WDCS1 decode succeeds');
  reconcileV12C06SaveNormalization(decoded.state!, now);
  return decoded.state!;`;
const newRt = `  const decoded = importEncryptedSave(encoded, now);
  check(decoded.ok, 'WDCS1 decode succeeds');
  if (!decoded.ok) throw new Error('WDCS1 decode failed');
  reconcileV12C06SaveNormalization(decoded.state, now);
  return decoded.state;`;
c = c.replace(oldRt, newRt).replace(oldRt.replace(/\n/g, '\r\n'), newRt);

// 5. Fix batchSell/batchDismantle/countMatchingUnlockedEquipment arguments
c = c.replace("batchSellUnlockedEquipment(s, { maxRarity: 'primordial' })", "batchSellUnlockedEquipment(s, 'all')");
c = c.replace("batchDismantleUnlockedEquipment(s, { maxRarity: 'primordial' })", "batchDismantleUnlockedEquipment(s, 'all')");
c = c.replace("countMatchingUnlockedEquipment(s, { maxRarity: 'primordial' })", "countMatchingUnlockedEquipment(s, 'all')");

// 6. Add genuine positive controls right alongside negative controls
const posAnchor = "checkEq(getItemCount(s, MAT.essence), 3, 'Normal zero-price item count decremented cleanly');";
const posBlock = posAnchor + `

  // Positive controls (WP-CLOSURE-04): identical real signatures MUST succeed on normal unlocked gear while skipping unlocked memorial token
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq1 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq1), 'POSITIVE setup: normal unlocked gear added for sell control');
  if (posEq1) {
    check(countMatchingUnlockedEquipment(s, 'all') >= 1, 'POSITIVE: countMatchingUnlockedEquipment(s, all) counts normal unlocked gear');
    const pcSell = sellInventoryItem(s, posEq1.uid, 1);
    checkEq(pcSell.ok, true, 'POSITIVE: sellInventoryItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive sellInventoryItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const posEq2 = s.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword' && !i.locked);
  check(Boolean(posEq2), 'POSITIVE setup: normal unlocked gear added for dismantle control');
  if (posEq2) {
    const pcDism = dismantleEquipmentItem(s, posEq2.uid);
    checkEq(pcDism.ok, true, 'POSITIVE: dismantleEquipmentItem succeeds on normal unlocked gear');
    checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive dismantleEquipmentItem');
  }
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchSell = batchSellUnlockedEquipment(s, 'all');
  check(pcBatchSell.soldCount >= 1, 'POSITIVE: batchSellUnlockedEquipment(s, all) sells normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchSellUnlockedEquipment');
  addItemToInventory(s, 'eq_v11_seal_origin_sword', 1, { rarityOverride: 'common', upgradeChance: 0 });
  const pcBatchDism = batchDismantleUnlockedEquipment(s, 'all');
  check(pcBatchDism.dismantledCount >= 1, 'POSITIVE: batchDismantleUnlockedEquipment(s, all) dismantles normal unlocked gear');
  checkEq(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1, 'NEGATIVE: memorial token survives positive batchDismantleUnlockedEquipment');`;

if (!c.includes(posAnchor)) throw new Error('Could not find posAnchor');
c = c.replace(posAnchor, posBlock);

fs.writeFileSync(f, c);
console.log('Patched stage_xii_content_06_final_fix.test.ts successfully');
