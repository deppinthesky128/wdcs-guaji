/**
 * Deterministic Build Script (WP-01 / D184):
 * Compiles frozen formal economic authority `XIII-ECONOMY-AUTHORITY-02`
 * from `docs/design/volume13/economy-authority-02-frozen/` into a standalone
 * production TypeScript registry `src/game/volume13/economy/authority02FrozenRegistry.ts`
 * with ZERO runtime imports from `docs/`.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const FROZEN_DIR = path.join(ROOT, 'docs', 'design', 'volume13', 'economy-authority-02-frozen');
const OUT_FILE = path.join(ROOT, 'src', 'game', 'volume13', 'economy', 'authority02FrozenRegistry.ts');

const RES_ORDER = [
  'dao_origin',
  'primal_source',
  'time_crystal',
  'karma_shard',
  'void_essence',
  'true_self_mark',
  'world_heart',
  'transcend_mark',
  'copper',
] as const;

type ResKey = (typeof RES_ORDER)[number];
type All9 = Record<ResKey, number>;

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function assertAll9(obj: Record<string, unknown>, label: string): All9 {
  const out = {} as All9;
  for (const k of RES_ORDER) {
    const v = obj[k];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) {
      throw new Error(`Invalid non-negative integer for ${label}.${k}: ${String(v)}`);
    }
    out[k] = v;
  }
  return out;
}

function parseCsv(filePath: string): Record<string, string>[] {
  const lines = fs.readFileSync(filePath, 'utf8').trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  return lines.slice(1).map((line) => {
    const cols = line.split(',');
    const row: Record<string, string> = {};
    for (let i = 0; i < headers.length; i++) {
      row[headers[i]] = cols[i] ?? '';
    }
    return row;
  });
}

function costFromCsvRow(row: Record<string, string>, label: string): All9 {
  const obj: Record<string, unknown> = {};
  for (const k of RES_ORDER) {
    obj[k] = Number(row[k]);
  }
  return assertAll9(obj, label);
}

function main() {
  const unifiedPath = path.join(FROZEN_DIR, '05-unified-formal-9resource-cost-registry.json');
  const techCsvPath = path.join(FROZEN_DIR, '03-techniques-real-5level-costs.csv');
  const skillCsvPath = path.join(FROZEN_DIR, '04-skills-real-10level-costs.csv');
  const legacyContractPath = path.join(FROZEN_DIR, '08-legacy-resonance-slot-and-migration-contract.json');
  const manifestPath = path.join(FROZEN_DIR, '15-artifact-manifest.json');

  const unified = JSON.parse(fs.readFileSync(unifiedPath, 'utf8'));
  const legacyContract = JSON.parse(fs.readFileSync(legacyContractPath, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const techRows = parseCsv(techCsvPath);
  const skillRows = parseCsv(skillCsvPath);

  if (unified.authorityVersion !== 'XIII-ECONOMY-AUTHORITY-02') {
    throw new Error(`Unexpected authorityVersion: ${unified.authorityVersion}`);
  }

  const subs = unified.subsystems;

  // 1. Realms T01..T12
  const realmCosts: Record<string, All9> = {};
  for (const r of subs['01_realms_T01_T12']) {
    realmCosts[r.stage] = assertAll9(r.costAll9, `realm:${r.stage}`);
  }

  // 2. Daos D1..D10 (CONF-01)
  const daoLevelCosts: Record<number, All9> = {};
  for (const r of subs['02_daos_9x_D1_D10'].perDaoLevels) {
    const lv = Number(String(r.level).replace(/^D/, ''));
    daoLevelCosts[lv] = assertAll9(r.costAll9, `dao:D${lv}`);
  }

  // 3. Fusions: 36 basic (T1..T3) + 12 advanced
  const basicFusionCosts: Record<string, Record<number, All9>> = {};
  const advancedFusionCosts: Record<string, All9> = {};
  for (const r of subs['03_fusions_36basic_12adv'].rows) {
    if (r.fusionType === 'BASIC') {
      const tier = Number(String(r.tier).replace(/^T/, ''));
      if (!basicFusionCosts[r.fusionId]) basicFusionCosts[r.fusionId] = {};
      basicFusionCosts[r.fusionId][tier] = assertAll9(r.costAll9, `basicFusion:${r.fusionId}:T${tier}`);
    } else if (r.fusionType === 'ADVANCED') {
      advancedFusionCosts[r.fusionId] = assertAll9(r.costAll9, `advFusion:${r.fusionId}`);
    }
  }

  // 4. Authorities A1..A5 (7 x 5)
  const authorityCosts: Record<string, Record<number, All9>> = {};
  const a1ToA4: Record<number, All9> = {};
  for (const r of subs['04_authorities_7x_A1_A5'].a1ToA4PerAuthority) {
    const lv = Number(String(r.level).replace(/^A/, ''));
    a1ToA4[lv] = assertAll9(r.costAll9, `auth:A${lv}`);
  }
  for (const r of subs['04_authorities_7x_A1_A5'].a5ByAuthorityId) {
    authorityCosts[r.authorityId] = {
      1: a1ToA4[1],
      2: a1ToA4[2],
      3: a1ToA4[3],
      4: a1ToA4[4],
      5: assertAll9(r.costAll9, `auth:${r.authorityId}:A5`),
    };
  }

  // 5. Unification cert
  const unifyCertCost = assertAll9(subs['05_authority_unify_cert'].costAll9, 'C_AUTH_UNIFY_CERT');

  // 6. Domains L1..L5
  const domainLevelCosts: Record<number, All9> = {};
  for (const r of subs['06_domains_3x_L1_L5'].perDomainLevels) {
    const lv = Number(String(r.level).replace(/^L/, ''));
    domainLevelCosts[lv] = assertAll9(r.costAll9, `domain:L${lv}`);
  }

  // 7. 72 Equipments (EQ-CAND-A)
  const equipmentCosts: Record<string, All9> = {};
  for (const r of subs['07_equipment_72_EQ_CAND_A']) {
    equipmentCosts[r.equipmentId] = assertAll9(r.costAll9, `equip:${r.equipmentId}`);
  }

  // 8. 36 Techniques x 5 levels (180 rows)
  const techniqueLevelCosts: Record<string, Record<number, All9>> = {};
  if (techRows.length !== 180) throw new Error(`Expected 180 tech rows, got ${techRows.length}`);
  for (const row of techRows) {
    const tid = row.technique_id;
    const lv = Number(row.level_index);
    if (!tid || !Number.isSafeInteger(lv) || lv < 1 || lv > 5) {
      throw new Error(`Invalid technique CSV row: technique_id=${tid}, level_index=${row.level_index}`);
    }
    if (!techniqueLevelCosts[tid]) techniqueLevelCosts[tid] = {};
    techniqueLevelCosts[tid][lv] = costFromCsvRow(row, `tech:${tid}:L${lv}`);
  }
  if (Object.keys(techniqueLevelCosts).length !== 36) {
    throw new Error(`Expected 36 techniques, got ${Object.keys(techniqueLevelCosts).length}`);
  }

  // 9. 27 Skills x 10 levels (270 rows)
  const skillLevelCosts: Record<string, Record<number, All9>> = {};
  if (skillRows.length !== 270) throw new Error(`Expected 270 skill rows, got ${skillRows.length}`);
  for (const row of skillRows) {
    const sid = row.skill_id;
    const lv = Number(row.level_index);
    if (!sid || !Number.isSafeInteger(lv) || lv < 1 || lv > 10) {
      throw new Error(`Invalid skill CSV row: skill_id=${sid}, level_index=${row.level_index}`);
    }
    if (!skillLevelCosts[sid]) skillLevelCosts[sid] = {};
    skillLevelCosts[sid][lv] = costFromCsvRow(row, `skill:${sid}:L${lv}`);
  }
  if (Object.keys(skillLevelCosts).length !== 27) {
    throw new Error(`Expected 27 skills, got ${Object.keys(skillLevelCosts).length}`);
  }

  // 10. 13 Steles x L1..L4 (52 rows, H-A)
  const steleLevelCosts: Record<string, Record<number, All9>> = {};
  for (const r of subs['10_steles_13x_L1_L4']) {
    const lv = Number(String(r.level).replace(/^L/, ''));
    if (!steleLevelCosts[r.steleId]) steleLevelCosts[r.steleId] = {};
    steleLevelCosts[r.steleId][lv] = assertAll9(r.costAll9, `stele:${r.steleId}:L${lv}`);
  }

  // 11. 4 Anchors x L1..L5 (20 rows, H-A)
  const anchorLevelCosts: Record<string, Record<number, All9>> = {};
  for (const r of subs['11_anchors_4x_L1_L5']) {
    const lv = Number(String(r.level).replace(/^L/, ''));
    if (!anchorLevelCosts[r.anchorId]) anchorLevelCosts[r.anchorId] = {};
    anchorLevelCosts[r.anchorId][lv] = assertAll9(r.costAll9, `anchor:${r.anchorId}:L${lv}`);
  }

  // 12. 10 Legacy Whitelist Items (Option 4A uniform base H1..H4)
  const legacyWhitelistIds: string[] = legacyContract.whitelistItems.map((w: { id: string }) => w.id);
  const legacyItemTierCosts: Record<'H1' | 'H2' | 'H3' | 'H4', All9> = {} as Record<'H1' | 'H2' | 'H3' | 'H4', All9>;
  for (const r of subs['12_legacy_items_10_collection_base'].perItemH1ToH4) {
    legacyItemTierCosts[r.tier as 'H1' | 'H2' | 'H3' | 'H4'] = assertAll9(r.costAll9, `legacy:${r.tier}`);
  }

  // 13. 5 Main Resonance Slots (RES_SLOT_1..RES_SLOT_5)
  const mainResonanceSlotCosts: Record<string, All9> = {};
  for (const r of subs['13_resonance_slots_5_permanent']) {
    mainResonanceSlotCosts[r.slotId] = assertAll9(r.costAll9, `slot:${r.slotId}`);
  }

  // 14 & 15. 6 Worlds startup (D122) & 54 evolution rows (D123)
  const worldStartupCosts: Record<string, All9> = {};
  for (const r of subs['14_worlds_6_startup_and_dev_D122']) {
    worldStartupCosts[r.worldId] = assertAll9(r.startupCostAll9, `worldStartup:${r.worldId}`);
  }
  const worldEvolutionCosts: Record<string, Record<number, All9>> = {};
  for (const r of subs['15_worlds_6_evo_54rows_D123']) {
    const wl = Number(String(r.targetWl).replace(/^WL/, ''));
    if (!worldEvolutionCosts[r.worldId]) worldEvolutionCosts[r.worldId] = {};
    worldEvolutionCosts[r.worldId][wl] = assertAll9(r.costAll9, `worldEvo:${r.worldId}:WL${wl}`);
  }

  // 16. Formal free systems
  const formalFreeIds: string[] = subs['16_formal_free_systems'].map((x: { id: string }) => x.id);

  // Build provenance hashes
  const sourceHashes = {
    '03-techniques-real-5level-costs.csv': sha256File(techCsvPath),
    '04-skills-real-10level-costs.csv': sha256File(skillCsvPath),
    '05-unified-formal-9resource-cost-registry.json': sha256File(unifiedPath),
    '08-legacy-resonance-slot-and-migration-contract.json': sha256File(legacyContractPath),
    '15-artifact-manifest.json': sha256File(manifestPath),
  };

  const payloadForFingerprint = JSON.stringify({
    realmCosts,
    daoLevelCosts,
    basicFusionCosts,
    advancedFusionCosts,
    authorityCosts,
    unifyCertCost,
    domainLevelCosts,
    equipmentCosts,
    techniqueLevelCosts,
    skillLevelCosts,
    steleLevelCosts,
    anchorLevelCosts,
    legacyWhitelistIds,
    legacyItemTierCosts,
    mainResonanceSlotCosts,
    worldStartupCosts,
    worldEvolutionCosts,
    formalFreeIds,
  });
  const registryFingerprintSha256 = crypto.createHash('sha256').update(payloadForFingerprint).digest('hex');

  const tsContent = `/* eslint-disable */
/**
 * AUTO-GENERATED PRODUCTION ECONOMIC AUTHORITY REGISTRY (WP-01 / D184)
 * Authority Version: XIII-ECONOMY-AUTHORITY-02
 * Source: docs/design/volume13/economy-authority-02-frozen/ (compiled at build time; ZERO runtime docs/ imports)
 * Generator: scripts/build_v13_economy_authority_02_prod.ts
 * Fingerprint SHA-256: ${registryFingerprintSha256}
 */

import type { V13Currencies } from '../types';

export const V13_FORMAL_ECONOMIC_AUTHORITY_VERSION = 'XIII-ECONOMY-AUTHORITY-02' as const;

export const V13_ALL9_RESOURCE_ORDER = Object.freeze([
  'dao_origin',
  'primal_source',
  'time_crystal',
  'karma_shard',
  'void_essence',
  'true_self_mark',
  'world_heart',
  'transcend_mark',
  'copper',
] as const);

export type V13All9ResourceKey = (typeof V13_ALL9_RESOURCE_ORDER)[number];
export type V13All9Cost = Readonly<Record<V13All9ResourceKey, number>>;

export type V13MainResonanceSlotId =
  | 'RES_SLOT_1'
  | 'RES_SLOT_2'
  | 'RES_SLOT_3'
  | 'RES_SLOT_4'
  | 'RES_SLOT_5';

export const V13_MAIN_RESONANCE_SLOT_IDS: readonly V13MainResonanceSlotId[] = Object.freeze([
  'RES_SLOT_1',
  'RES_SLOT_2',
  'RES_SLOT_3',
  'RES_SLOT_4',
  'RES_SLOT_5',
]);

export const V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS: readonly string[] = Object.freeze([
  'TECH-04',
  'TECH-08',
  'TECH-12',
  'TECH-16',
  'TECH-20',
  'TECH-24',
]);

export const V13_AUTHORITY_02_PROVENANCE = Object.freeze({
  authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
  frozenStage: ${JSON.stringify(manifest.stage)},
  frozenParentCommit: ${JSON.stringify(manifest.parentCommit)},
  registryFingerprintSha256: ${JSON.stringify(registryFingerprintSha256)},
  sourceHashes: Object.freeze(${JSON.stringify(sourceHashes, null, 2)}),
});

export const V13_A02_ZERO_COST: V13All9Cost = Object.freeze({
  dao_origin: 0,
  primal_source: 0,
  time_crystal: 0,
  karma_shard: 0,
  void_essence: 0,
  true_self_mark: 0,
  world_heart: 0,
  transcend_mark: 0,
  copper: 0,
});

export const V13_A02_REALM_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze(${JSON.stringify(realmCosts, null, 2)});

export const V13_A02_DAO_LEVEL_COSTS: Readonly<Record<number, V13All9Cost>> = Object.freeze(${JSON.stringify(daoLevelCosts, null, 2)});

export const V13_A02_BASIC_FUSION_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze(${JSON.stringify(basicFusionCosts, null, 2)});

export const V13_A02_ADVANCED_FUSION_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze(${JSON.stringify(advancedFusionCosts, null, 2)});

export const V13_A02_AUTHORITY_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze(${JSON.stringify(authorityCosts, null, 2)});

export const V13_A02_AUTH_UNIFY_CERT_COST: V13All9Cost = Object.freeze(${JSON.stringify(unifyCertCost, null, 2)});

export const V13_A02_DOMAIN_LEVEL_COSTS: Readonly<Record<number, V13All9Cost>> = Object.freeze(${JSON.stringify(domainLevelCosts, null, 2)});

export const V13_A02_EQUIPMENT_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze(${JSON.stringify(equipmentCosts, null, 2)});

export const V13_A02_TECHNIQUE_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze(${JSON.stringify(techniqueLevelCosts, null, 2)});

export const V13_A02_SKILL_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze(${JSON.stringify(skillLevelCosts, null, 2)});

export const V13_A02_STELE_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze(${JSON.stringify(steleLevelCosts, null, 2)});

export const V13_A02_ANCHOR_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze(${JSON.stringify(anchorLevelCosts, null, 2)});

export const V13_A02_LEGACY_WHITELIST_10_IDS: readonly string[] = Object.freeze(${JSON.stringify(legacyWhitelistIds, null, 2)});

export const V13_A02_LEGACY_ITEM_TIER_COSTS: Readonly<Record<'H1' | 'H2' | 'H3' | 'H4', V13All9Cost>> = Object.freeze(${JSON.stringify(legacyItemTierCosts, null, 2)});

export const V13_A02_MAIN_RESONANCE_SLOT_COSTS: Readonly<Record<V13MainResonanceSlotId, V13All9Cost>> = Object.freeze(${JSON.stringify(mainResonanceSlotCosts, null, 2)});

export const V13_A02_WORLD_STARTUP_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze(${JSON.stringify(worldStartupCosts, null, 2)});

export const V13_A02_WORLD_EVOLUTION_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze(${JSON.stringify(worldEvolutionCosts, null, 2)});

export const V13_A02_FORMAL_FREE_ACTION_IDS: readonly string[] = Object.freeze(${JSON.stringify(formalFreeIds, null, 2)});

export function isValidV13All9Cost(cost: unknown): cost is V13All9Cost {
  if (!cost || typeof cost !== 'object') return false;
  const obj = cost as Record<string, unknown>;
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    const v = obj[k];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) return false;
  }
  return true;
}

export function toV13CurrencyBagFromAll9(cost: V13All9Cost): Partial<V13Currencies> {
  const out: Partial<V13Currencies> = {};
  if (cost.dao_origin > 0) out.dao_origin = cost.dao_origin;
  if (cost.primal_source > 0) out.primal_source = cost.primal_source;
  if (cost.time_crystal > 0) out.time_crystal = cost.time_crystal;
  if (cost.karma_shard > 0) out.karma_shard = cost.karma_shard;
  if (cost.void_essence > 0) out.void_essence = cost.void_essence;
  if (cost.true_self_mark > 0) out.true_self_mark = cost.true_self_mark;
  if (cost.world_heart > 0) out.world_heart = cost.world_heart;
  if (cost.transcend_mark > 0) out.transcend_mark = cost.transcend_mark;
  return out;
}

export function sumV13All9Costs(costs: readonly V13All9Cost[]): V13All9Cost {
  const acc: Record<V13All9ResourceKey, number> = {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
    copper: 0,
  };
  for (const c of costs) {
    for (const k of V13_ALL9_RESOURCE_ORDER) {
      acc[k] += c[k];
    }
  }
  return Object.freeze(acc);
}

/**
 * Resolves a canonical productionConfigId to its exact frozen 9-resource cost.
 * Strictly fails closed (returns null) when missing — NEVER defaults to free and NEVER falls back to legacy costs.
 */
export function resolveV13FormalCostByConfigId(productionConfigId: string): V13All9Cost | null {
  if (productionConfigId.startsWith('REALM:')) {
    return V13_A02_REALM_COSTS[productionConfigId.slice(6)] ?? null;
  }
  if (productionConfigId.startsWith('DAO:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^D/, ''));
    return V13_A02_DAO_LEVEL_COSTS[lv] ?? null;
  }
  if (productionConfigId.startsWith('BASIC_FUSION:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const tier = Number(parts[2].replace(/^T/, ''));
    return V13_A02_BASIC_FUSION_COSTS[parts[1]]?.[tier] ?? null;
  }
  if (productionConfigId.startsWith('ADV_FUSION:')) {
    return V13_A02_ADVANCED_FUSION_COSTS[productionConfigId.slice(11)] ?? null;
  }
  if (productionConfigId.startsWith('AUTHORITY:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^A/, ''));
    return V13_A02_AUTHORITY_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId === 'C_AUTH_UNIFY_CERT') {
    return V13_A02_AUTH_UNIFY_CERT_COST;
  }
  if (productionConfigId.startsWith('DOMAIN:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_DOMAIN_LEVEL_COSTS[lv] ?? null;
  }
  if (productionConfigId.startsWith('EQUIPMENT:')) {
    return V13_A02_EQUIPMENT_COSTS[productionConfigId.slice(10)] ?? null;
  }
  if (productionConfigId.startsWith('TECHNIQUE:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_TECHNIQUE_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('SKILL:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_SKILL_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('STELE:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_STELE_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('ANCHOR:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_ANCHOR_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('LEGACY_ITEM:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    if (!V13_A02_LEGACY_WHITELIST_10_IDS.includes(parts[1])) return null;
    return V13_A02_LEGACY_ITEM_TIER_COSTS[parts[2] as 'H1' | 'H2' | 'H3' | 'H4'] ?? null;
  }
  if (productionConfigId.startsWith('RES_SLOT:')) {
    return V13_A02_MAIN_RESONANCE_SLOT_COSTS[productionConfigId.slice(9) as V13MainResonanceSlotId] ?? null;
  }
  if (productionConfigId.startsWith('WORLD_STARTUP:')) {
    return V13_A02_WORLD_STARTUP_COSTS[productionConfigId.slice(14)] ?? null;
  }
  if (productionConfigId.startsWith('WORLD_EVO:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const wl = Number(parts[2].replace(/^WL/, ''));
    return V13_A02_WORLD_EVOLUTION_COSTS[parts[1]]?.[wl] ?? null;
  }
  if (V13_A02_FORMAL_FREE_ACTION_IDS.includes(productionConfigId)) {
    return V13_A02_ZERO_COST;
  }
  return null;
}
`;

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, tsContent, 'utf8');
  console.log('Generated:', path.relative(ROOT, OUT_FILE));
  console.log('Fingerprint SHA-256:', registryFingerprintSha256);
}

main();
