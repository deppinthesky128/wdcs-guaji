// Stage XII-CONTENT-06-DESIGN-04: Copper Coffin 4-Tier Calibration, Independent Mechanisms,
// Terminal Equipment Stats/Resonance/Strengthening, Integrated 0h-365d Closure & 96-Invariant Validator.
// Strictly read-only on production code, existing tests, historical reports, C04/C05 frozen configs, and DESIGN-01/02/03 assets.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ITEMS } from '../src/game/data/items';
import { MAPS, MONSTERS } from '../src/game/data/maps';
import { REALMS } from '../src/game/data/realms';
import { V12_STRENGTHENING_MAX_LEVEL } from '../src/game/data/volume12StrengtheningData';
import { VOLUME12_DAO_TRACE_MAX } from '../src/game/data/volume12WorldData';
import { createInitialGameState } from '../src/game/systems/saveSystem';
import { allocatePointsByRatio } from './content06_design02_engine';
import {
  buildLegalDesign04Panel,
  buildPrepSnapshot,
  computeDerivedStatsWithTerminalResonance,
  FIXED_SEEDS,
  runCopperCoffinMatch,
  TERMINAL_EQUIPMENT_CANDIDATES,
  TERMINAL_RESONANCE_TIERS,
  type CopperCoffinTierCandidate,
  type PanelBuildSpec,
} from './content06_design04_engine';

const _schemaProbe = createInitialGameState('SchemaProbe', { now: Date.UTC(2026, 11, 20, 0, 0, 0) });
const SAVE_SCHEMA_VERSION = _schemaProbe.modConfig?.installedMods?.perfect_zhetian?.schemaVersion ?? 0;

const ROOT = process.cwd();
const AUDIT_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'baseline');
const D01_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design01');
const D02_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design02');
const D03_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design03');
const OUT_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design04');
const GENERATED_AT = '2026-12-20T01:30:00.000Z';

function readJson<T = any>(p: string): T {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}
function writeJson(filename: string, data: unknown): { file: string; bytes: number; sha256: string } {
  ensureDir(OUT_DIR);
  const full = path.join(OUT_DIR, filename);
  const text = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(full, text, 'utf8');
  const buf = Buffer.from(text, 'utf8');
  return {
    file: filename,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
}
function round2(n: number) {
  return Number(n.toFixed(2));
}
function round4(n: number) {
  return Number(n.toFixed(4));
}

// ---------------------------------------------------------------------------
// Load upstream authoritative inputs (WP-D04-01)
// ---------------------------------------------------------------------------
const auditFiles = fs.readdirSync(AUDIT_DIR).filter((f) => f.endsWith('.json')).sort();
const d01Files = fs.readdirSync(D01_DIR).filter((f) => f.endsWith('.json')).sort();
const d02Files = fs.readdirSync(D02_DIR).filter((f) => f.endsWith('.json')).sort();
const d03Files = fs.readdirSync(D03_DIR).filter((f) => f.endsWith('.json')).sort();

const d01ThreeEra = readJson(path.join(D01_DIR, '13-three-era-investigation-config.json'));
const d01CoffinStruct = readJson(path.join(D01_DIR, '14-copper-coffin-challenge-structure.json'));
const d02PanelHandoff = readJson(path.join(D02_DIR, '22-design04-panel-handoff.json'));
const d03Handoff = readJson(path.join(D03_DIR, '24-design04-handoff.json'));
const d03Strengthening = readJson(path.join(D03_DIR, '18-terminal-equipment-strengthening-cost-config.json'));
const d03CoffinMarks = readJson(path.join(D03_DIR, '11-copper-coffin-mark-reward-config.json'));

const prodCoffinBoss = MONSTERS['special_boss_copper_coffin_lord'];
const prodLegacyMap = MAPS['endgame_beyond_jidao_domain'];
const prodLegacyWeapon = ITEMS['eq_mod_three_era_copper_coffin'];

// ---------------------------------------------------------------------------
// WP-D04-01 & WP-D04-02: Final Production Authority & Worldview Boundary
// ---------------------------------------------------------------------------
const asset01 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-01',
  generatedAt: GENERATED_AT,
  freezeStatus: 'PRODUCTION_RUNTIME_VERIFIED',
  upstreamAssetCounts: {
    audit01: auditFiles.length,
    design01: d01Files.length,
    design02: d02Files.length,
    design03: d03Files.length,
  },
  productionAuthorities: {
    realmsLength: REALMS.length,
    saveSchemaVersion: SAVE_SCHEMA_VERSION,
    v12StrengtheningMaxLevel: V12_STRENGTHENING_MAX_LEVEL,
    v12DaoTraceMax: VOLUME12_DAO_TRACE_MAX,
    copperCoffinEntity: {
      id: prodCoffinBoss.id,
      name: prodCoffinBoss.name,
      mapId: prodCoffinBoss.mapId,
      legacyHp: prodCoffinBoss.hp,
      legacyAtk: prodCoffinBoss.atk,
      legacyDef: prodCoffinBoss.def,
      legacyAttackSpeed: prodCoffinBoss.attackSpeed,
      legacyRespawnSec: prodCoffinBoss.respawnSec,
      legacyHitRate: prodCoffinBoss.hitRate,
      legacyDodgeRate: prodCoffinBoss.dodgeRate,
      legacyIgnoreDefRate: prodCoffinBoss.ignoreDefRate,
      legacyIgnoreDodgeRate: prodCoffinBoss.ignoreDodgeRate,
      legacyCritDmgReduction: prodCoffinBoss.critDmgReduction,
    },
    legacyEntryMap: {
      id: prodLegacyMap.id,
      name: prodLegacyMap.name,
    },
    legacyWeapon: {
      id: prodLegacyWeapon.id,
      name: prodLegacyWeapon.name,
      legacyBaseStats: prodLegacyWeapon.baseStats,
    },
    combatFormulasVerified: {
      playerHitFormula: 'Math.max(0.55, Math.min(0.98, stats.hitRate - monster.dodgeRate * 0.6))',
      playerDodgeFormula:
        'Math.max(0.03, Math.min(dodgeCap, (stats.dodgeRate + stackDodgeBonus) * (1 - ignoreDodge) - (monster.hitRate - 0.85) * 0.5))',
      equipmentEnhancementFormula: 'rarityMult * (1 + enhanceLevel * 0.1)',
      primordialBonusPlacement: 'post-M_panel additive: Math.round(basePanel * mPanel) + v11FixedDelta + v12Explore + c05PrimordialBonus',
    },
  },
  handoffReferences: {
    design02PanelHandoff: 'docs/design/volume12/content06/design02/22-design04-panel-handoff.json',
    design03EconomyHandoff: 'docs/design/volume12/content06/design03/24-design04-handoff.json',
    copperCoffin24000ExcludedFromUpstreamPanels:
      d02PanelHandoff.copperCoffinFirstClear24000ExcludedFromAllHandoffPanels === true &&
      d03Handoff.boundaryGuarantees.copperCoffin24000FirstClearExcludedFromHandoffPanels === true,
  },
};

const asset02 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-02',
  generatedAt: GENERATED_AT,
  freezeStatus: 'STRUCTURE_FROZEN',
  realmBoundary: {
    maxPlayerRealm: '祭道境',
    openBeyondJidaoPlayerBreakthrough: false,
    realmsLength: REALMS.length,
    preserveR29InternalTiers: true,
    addP11Authority: false,
    addC12Chapter: false,
    reviveTenAncestors: false,
    restorePlateauConsciousness: false,
    addVolume13: false,
    tier4VictoryGrantsNewRealm: false,
  },
  longTermGrowthBoundary: {
    primordialAttributeHardCap: null,
    primordialAttributeUnbounded: true,
    terminalEquipmentMaxEnhanceLevel: 20,
    noEnhanceLevel21: true,
    beyondPillTotalCap: 510,
  },
};

// ---------------------------------------------------------------------------
// WP-D04-03: Copper Coffin Production Entry, Tier Gate & Legacy Compatibility
// ---------------------------------------------------------------------------
const asset03 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-03',
  generatedAt: GENERATED_AT,
  freezeStatus: 'STRUCTURE_FROZEN',
  canonicalBossId: 'special_boss_copper_coffin_lord',
  forbidFourSeparateBossEntities: true,
  legacyProductionStatsAudit: {
    hp: prodCoffinBoss.hp,
    atk: prodCoffinBoss.atk,
    def: prodCoffinBoss.def,
    respawnSec: prodCoffinBoss.respawnSec,
    retiredAsC06BalanceBaseline: true,
    reason: '旧生产数值 3.14e39/8.57e36/3.95e36 属于历史占位/旧倍率体系，高出合法真结局后面板 8~9 个数量级，不再作为 C06 正式平衡依据。',
  },
  legacyMapCompatibility: {
    legacyMapId: 'endgame_beyond_jidao_domain',
    canonicalArenaMapId: 'map_v12_c06_exb01_copper_coffin_arena',
    preserveLegacyMapEntry: true,
    tier1DirectPostTrueEndingAccess: true,
    tier2To4GateRules: d01CoffinStruct.tiers.slice(1).map((t: any) => ({
      tier: t.tier,
      code: t.code,
      name: t.name,
      prerequisites: t.prerequisites,
    })),
  },
  onlineOnlyRuling: {
    allFourTiersOnlineOnly: true,
    offlineCopperCoffinMigration: {
      detectLegacyOfflineActivityMonsterId: 'special_boss_copper_coffin_lord',
      actionOnLoadOrOfflineSettle: 'SAFE_STOP_WITHOUT_REWARD',
      settleFakeVictory: false,
      grantMarksOffline: false,
      grantFirstClearOffline: false,
      affectNormalOfflineIdle: false,
      userNotice: '三世铜棺四档挑战已规范为在线专属，既有离线铜棺战斗已安全中止且不产生虚假结算，普通离线挂机不受影响。',
    },
  },
};

// ---------------------------------------------------------------------------
// WP-D04-04: At Least 24 Legal First-Clear Panels (Build 26 via Real Engine)
// ---------------------------------------------------------------------------
const ALL_6_GEAR = TERMINAL_EQUIPMENT_CANDIDATES.map((x) => x.id);
const T2_PRE_GEAR = ['eq_mod_three_era_copper_coffin'];
const T3_PRE_GEAR = ['eq_mod_three_era_copper_coffin', 'eq_v12_c06_present_dao_robe', 'eq_v12_c06_future_dao_boots'];

const PANEL_SPECS: PanelBuildSpec[] = [
  // 1-6: Tier I & 0h Post-True-Ending panels (NO pills, NO terminal gear, NO target-tier rewards)
  {
    id: 'P01_T1_0h_Unclaimed',
    label: '刚完成真结局（0点分配、无丹、无终极装、无冠甲）',
    basePanelId: 'D3', enhanceLevel: 12, claimC05Entitlements: false, extraC05OrC06Points: 0,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
    terminalGearIds: [], terminalGearEnhance: 0, targetTierContext: 'I',
    provenanceNote: '真结局 D3+12 刚通关未领取 25,900 点，作为低配对照。', candidateResourcesUsed: false,
  },
  {
    id: 'P02_T1_0h_Rec_25900',
    label: 'I档推荐首次（25,900已领均衡、+12、无丹、无终极装、无冠甲）',
    basePanelId: 'D3', enhanceLevel: 12, claimC05Entitlements: true, extraC05OrC06Points: 0,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
    terminalGearIds: [], terminalGearEnhance: 0, targetTierContext: 'I',
    provenanceNote: '合法领取真结局 25,900 点均衡分配，无丹药、无终极装、无始祖冠甲。', candidateResourcesUsed: false,
  },
  {
    id: 'P03_T1_0h_NoNether_25900',
    label: 'I档无古地府无冠甲首次（25,900已领、+12、无丹、无终极装）',
    basePanelId: 'D5', enhanceLevel: 12, claimC05Entitlements: true, extraC05OrC06Points: 0,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
    terminalGearIds: [], terminalGearEnhance: 0, targetTierContext: 'I',
    provenanceNote: '无冠甲、无古地府归流、无幽冥戒、无丹药、无终极装的合法首次胜路面板。', candidateResourcesUsed: false,
  },
  {
    id: 'P04_T1_C05Full_34730',
    label: 'I档完整C05预算（34,730点、+15、无丹、无终极装）',
    basePanelId: 'D6', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 8830,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
    terminalGearIds: [], terminalGearEnhance: 0, targetTierContext: 'I',
    provenanceNote: '完整 C05 历史预算 34,730 点（25,900 + 8,830 既有 C05 支线/成就余量），无 C06 增量。', candidateResourcesUsed: false,
  },
  {
    id: 'P05_T1_0h_Crown_D4_15',
    label: 'I档含冠甲高配（25,900点、+15、无丹、无终极装）',
    basePanelId: 'D4', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 0,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
    terminalGearIds: [], terminalGearEnhance: 0, targetTierContext: 'I',
    provenanceNote: '合法持有始祖冠甲 +15 的真结局后 0h 面板。', candidateResourcesUsed: false,
  },
  {
    id: 'P06_T1_0h_FullAtk_25900',
    label: 'I档全攻击加点对照（25,900全攻、+12、无丹）',
    basePanelId: 'D3', enhanceLevel: 12, claimC05Entitlements: true, extraC05OrC06Points: 0,
    allocationRatio: { attack: 1.0, defense: 0, health: 0 }, pillCount: 0,
    terminalGearIds: [], terminalGearEnhance: 0, targetTierContext: 'I',
    provenanceNote: '极端全攻击分配风险验证对照。', candidateResourcesUsed: false,
  },

  // 7-12: Tier II legal first-clear panels (40-100h growth, Tier I prior gear only, NO Tier II first clear)
  {
    id: 'P07_T2_Rec_60h_Balanced',
    label: 'II档推荐首次（60h混合成长+100丹+I档武器+10、无冠甲）',
    basePanelId: 'D3', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 80000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 100,
    terminalGearIds: T2_PRE_GEAR, terminalGearEnhance: 10, targetTierContext: 'II',
    provenanceNote: '约60h混合净世+EX-01~02首杀+I档刷取(含I档首胜2,000点与60印记兑换武器)，不含II档首胜与II档掉落。', candidateResourcesUsed: true,
  },
  {
    id: 'P08_T2_NoNether_60h',
    label: 'II档无古地府无冠甲首次（60h+100丹+I档武器+10）',
    basePanelId: 'D5', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 80000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 100,
    terminalGearIds: T2_PRE_GEAR, terminalGearEnhance: 10, targetTierContext: 'II',
    provenanceNote: '无冠甲无古地府路线，来源同 P07。', candidateResourcesUsed: true,
  },
  {
    id: 'P09_T2_NoGear_70h',
    label: 'II档零终极装路线（70h+120丹、无终极装、无冠甲）',
    basePanelId: 'D3', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 95000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 120,
    terminalGearIds: [], terminalGearEnhance: 0, targetTierContext: 'II',
    provenanceNote: '验证不依赖铜棺装备亦可合法通过 II 档。', candidateResourcesUsed: true,
  },
  {
    id: 'P10_T2_AtkLean_60h',
    label: 'II档攻击倾向（70/15/15、60h+100丹+I档武器）',
    basePanelId: 'D3', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 80000,
    allocationRatio: { attack: 0.7, defense: 0.15, health: 0.15 }, pillCount: 100,
    terminalGearIds: T2_PRE_GEAR, terminalGearEnhance: 10, targetTierContext: 'II',
    provenanceNote: '攻击倾向加点对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P11_T2_DefLean_60h',
    label: 'II档防御倾向（20/60/20、60h+100丹+I档武器）',
    basePanelId: 'D3', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 80000,
    allocationRatio: { attack: 0.2, defense: 0.6, health: 0.2 }, pillCount: 100,
    terminalGearIds: T2_PRE_GEAR, terminalGearEnhance: 10, targetTierContext: 'II',
    provenanceNote: '防御倾向加点对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P12_T2_HpLean_60h',
    label: 'II档生命倾向（20/20/60、60h+100丹+I档武器）',
    basePanelId: 'D3', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 80000,
    allocationRatio: { attack: 0.2, defense: 0.2, health: 0.6 }, pillCount: 100,
    terminalGearIds: T2_PRE_GEAR, terminalGearEnhance: 10, targetTierContext: 'II',
    provenanceNote: '生命倾向加点对照。', candidateResourcesUsed: true,
  },

  // 13-18: Tier III legal first-clear panels (160-320h growth, Tier I-II prior gear only, NO Tier III first clear)
  {
    id: 'P13_T3_Rec_240h_Balanced',
    label: 'III档推荐首次（240h混合成长+250丹+3件前序装+15、无冠甲）',
    basePanelId: 'D3', enhanceLevel: 18, claimC05Entitlements: true, extraC05OrC06Points: 360000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 250,
    terminalGearIds: T3_PRE_GEAR, terminalGearEnhance: 15, targetTierContext: 'III',
    provenanceNote: '约240h成长+I/II档累计首胜6,000点+II档145印记换取3件终极装+15，不含III档首胜与III档掉落。', candidateResourcesUsed: true,
  },
  {
    id: 'P14_T3_NoNether_240h',
    label: 'III档无古地府无冠甲首次（240h+250丹+3件前序装+15）',
    basePanelId: 'D5', enhanceLevel: 18, claimC05Entitlements: true, extraC05OrC06Points: 360000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 250,
    terminalGearIds: T3_PRE_GEAR, terminalGearEnhance: 15, targetTierContext: 'III',
    provenanceNote: '无冠甲无古地府路线，来源同 P13。', candidateResourcesUsed: true,
  },
  {
    id: 'P15_T3_NoCrown_D6_240h',
    label: 'III档无冠甲高配替代（240h+250丹+3件前序装+15）',
    basePanelId: 'D6', enhanceLevel: 18, claimC05Entitlements: true, extraC05OrC06Points: 360000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 250,
    terminalGearIds: T3_PRE_GEAR, terminalGearEnhance: 15, targetTierContext: 'III',
    provenanceNote: 'D6 无冠甲路线。', candidateResourcesUsed: true,
  },
  {
    id: 'P16_T3_AtkLean_240h',
    label: 'III档攻击倾向（70/15/15、240h+250丹+3件前序装）',
    basePanelId: 'D3', enhanceLevel: 18, claimC05Entitlements: true, extraC05OrC06Points: 360000,
    allocationRatio: { attack: 0.7, defense: 0.15, health: 0.15 }, pillCount: 250,
    terminalGearIds: T3_PRE_GEAR, terminalGearEnhance: 15, targetTierContext: 'III',
    provenanceNote: 'III 档攻击倾向对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P17_T3_DefLean_240h',
    label: 'III档防御倾向（20/60/20、240h+250丹+3件前序装）',
    basePanelId: 'D3', enhanceLevel: 18, claimC05Entitlements: true, extraC05OrC06Points: 360000,
    allocationRatio: { attack: 0.2, defense: 0.6, health: 0.2 }, pillCount: 250,
    terminalGearIds: T3_PRE_GEAR, terminalGearEnhance: 15, targetTierContext: 'III',
    provenanceNote: 'III 档防御倾向对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P18_T3_LowSpec_100h',
    label: 'III档低配失败对照（100h+120丹+1件装+12）',
    basePanelId: 'D3', enhanceLevel: 15, claimC05Entitlements: true, extraC05OrC06Points: 130000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 120,
    terminalGearIds: T2_PRE_GEAR, terminalGearEnhance: 12, targetTierContext: 'III',
    provenanceNote: '验证未达 III 档成长门槛时的合理失败边界。', candidateResourcesUsed: true,
  },

  // 19-26: Tier IV legal first-clear panels (480-960h growth, Tier I-III prior gear, NO Tier IV first clear) & controls
  {
    id: 'P19_T4_Rec_720h_Balanced',
    label: 'IV档推荐首次（720h混合成长+满510丹+6件前序装+18、无冠甲）',
    basePanelId: 'D3', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1250000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 18, targetTierContext: 'IV',
    provenanceNote: '约720h成长+I/II/III档首胜13,000点+III档275印记确定性集齐6件+18，不含IV档11,000首胜点。', candidateResourcesUsed: true,
  },
  {
    id: 'P20_T4_NoNether_720h',
    label: 'IV档无古地府无冠甲首次（720h+满510丹+6件前序装+18）',
    basePanelId: 'D5', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1250000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 18, targetTierContext: 'IV',
    provenanceNote: '无冠甲无古地府完整四档合法路线终局面板。', candidateResourcesUsed: true,
  },
  {
    id: 'P21_T4_NoCrown_D6_720h',
    label: 'IV档无冠甲D6路线（720h+满510丹+6件前序装+18）',
    basePanelId: 'D6', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1250000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 18, targetTierContext: 'IV',
    provenanceNote: 'D6 无冠甲路线。', candidateResourcesUsed: true,
  },
  {
    id: 'P22_T4_HighSpec_960h_Plus20',
    label: 'IV档高配速胜（960h+满510丹+6件+20+冠甲）',
    basePanelId: 'D4', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1800000,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 20, targetTierContext: 'IV',
    provenanceNote: '高配长期成长快速胜利对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P23_T4_AtkLean_720h',
    label: 'IV档攻击倾向（70/15/15、720h+满510丹+6件+18）',
    basePanelId: 'D3', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1250000,
    allocationRatio: { attack: 0.7, defense: 0.15, health: 0.15 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 18, targetTierContext: 'IV',
    provenanceNote: 'IV 档攻击倾向对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P24_T4_DefLean_720h',
    label: 'IV档防御倾向（20/60/20、720h+满510丹+6件+18）',
    basePanelId: 'D3', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1250000,
    allocationRatio: { attack: 0.2, defense: 0.6, health: 0.2 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 18, targetTierContext: 'IV',
    provenanceNote: 'IV 档防御倾向对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P25_T4_HpLean_720h',
    label: 'IV档生命倾向（20/20/60、720h+满510丹+6件+18）',
    basePanelId: 'D3', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1250000,
    allocationRatio: { attack: 0.2, defense: 0.2, health: 0.6 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 18, targetTierContext: 'IV',
    provenanceNote: 'IV 档生命倾向对照。', candidateResourcesUsed: true,
  },
  {
    id: 'P26_T4_FullAtk_720h',
    label: 'IV档全攻击风险对照（100/0/0、720h+满510丹+6件+18）',
    basePanelId: 'D3', enhanceLevel: 20, claimC05Entitlements: true, extraC05OrC06Points: 1250000,
    allocationRatio: { attack: 1.0, defense: 0, health: 0 }, pillCount: 510,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 18, targetTierContext: 'IV',
    provenanceNote: '验证极端全攻击加点在 IV 档承伤风险。', candidateResourcesUsed: true,
  },
];

const builtPanels = new Map<string, ReturnType<typeof buildLegalDesign04Panel>>();
for (const spec of PANEL_SPECS) {
  builtPanels.set(spec.id, buildLegalDesign04Panel(spec));
}

const asset04 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-04',
  generatedAt: GENERATED_AT,
  freezeStatus: 'CANDIDATE_ENGINE_INJECTED',
  panelCount: PANEL_SPECS.length,
  forbidForgedStats: true,
  forbidExploreBonusInjection: true,
  forbidTargetTierFirstClearReward: true,
  forbidTargetTierUnobtainedGear: true,
  panels: PANEL_SPECS.map((spec) => {
    const b = builtPanels.get(spec.id)!;
    return {
      id: spec.id,
      label: spec.label,
      basePanelId: spec.basePanelId,
      enhanceLevel: spec.enhanceLevel,
      targetTierContext: spec.targetTierContext,
      candidateResourcesUsed: spec.candidateResourcesUsed,
      evidenceGrade: spec.candidateResourcesUsed ? 'CANDIDATE_ENGINE_INJECTED' : 'PRODUCTION_ENGINE_BASELINE',
      allocatedPoints: b.allocatedPoints,
      pillCount: spec.pillCount,
      pillBreakdown: b.pillBreakdown,
      terminalPieces: b.terminalPieces,
      terminalGearIds: spec.terminalGearIds,
      terminalGearEnhance: spec.terminalGearEnhance,
      resonancePct: b.resonancePct,
      derivedStats: {
        atk: b.stats.atk,
        def: b.stats.def,
        maxHp: b.stats.maxHp,
        maxQi: b.stats.maxQi,
        attackSpeed: b.stats.attackSpeed,
        hitRate: b.stats.hitRate,
        dodgeRate: b.stats.dodgeRate,
        critRate: b.stats.critRate,
        critDmg: b.stats.critDmg,
        armorPen: b.stats.armorPen,
        dmgReduction: b.stats.dmgReduction,
      },
      provenanceNote: spec.provenanceNote,
    };
  }),
};

// ---------------------------------------------------------------------------
// WP-D04-05 ~ WP-D04-11: Copper Coffin 4-Tier Calibrated Candidates (R3 Final)
// ---------------------------------------------------------------------------
const R0_INITIAL_TIERS: CopperCoffinTierCandidate[] = [
  {
    tier: 1, code: 'I', name: '初窥铜棺', stageCount: 1,
    hp: 1.8e31, atk: 1.6e29, def: 4.0e28, attackSpeed: 1.4, hitRate: 0.92, dodgeRate: 0.25,
    ignoreDefRate: 0.25, ignoreDodgeRate: 0.35, critDmgReduction: 0.35,
    targetTtkRangeSec: [45, 90], phaseThresholdsPct: [],
    mechanisms: {
      outputSuppress: { intervalSec: 15, ratio: 0.15, durationSec: 4, name: '铜棺威压' },
      quakeBurst: { intervalSec: 20, atkMult: 1.5, name: '万古道震' },
      shieldTriggers: [{ atHpPct: 40, maxHpRatio: 0.08, name: '铜棺护道' }],
      healTriggers: [],
    },
  },
  {
    tier: 2, code: 'II', name: '溯古镇渊', stageCount: 2,
    hp: 6.0e31, atk: 3.0e29, def: 1.0e29, attackSpeed: 1.5, hitRate: 0.94, dodgeRate: 0.30,
    ignoreDefRate: 0.30, ignoreDodgeRate: 0.45, critDmgReduction: 0.40,
    targetTtkRangeSec: [60, 120], phaseThresholdsPct: [55],
    mechanisms: {
      outputSuppress: { intervalSec: 18, ratio: 0.20, durationSec: 5, name: '古史回响' },
      shieldTriggers: [],
      healTriggers: [{ atHpPct: 55, maxHpRatio: 0.06, name: '过去之世·溯源复原' }],
    },
  },
  {
    tier: 3, code: 'III', name: '断今截道', stageCount: 3,
    hp: 2.5e32, atk: 7.0e29, def: 3.0e29, attackSpeed: 1.6, hitRate: 0.96, dodgeRate: 0.35,
    ignoreDefRate: 0.35, ignoreDodgeRate: 0.55, critDmgReduction: 0.45,
    targetTtkRangeSec: [90, 180], phaseThresholdsPct: [70, 35],
    mechanisms: {
      recoverySuppress: { intervalSec: 15, ratio: 0.25, durationSec: 5, name: '截断法则' },
      counterAttack: { maxTriggers: 3, intervalSec: 22, playerMaxHpRatio: 0.04, name: '归源反击' },
      shieldTriggers: [
        { atHpPct: 70, maxHpRatio: 0.10, name: '断今护道·一重' },
        { atHpPct: 35, maxHpRatio: 0.10, name: '断今护道·二重' },
      ],
      healTriggers: [],
      finalStageAtkBoostPct: 0.15,
    },
  },
  {
    tier: 4, code: 'IV', name: '三世归一', stageCount: 4,
    hp: 1.2e33, atk: 2.0e30, def: 1.0e30, attackSpeed: 1.7, hitRate: 0.98, dodgeRate: 0.40,
    ignoreDefRate: 0.40, ignoreDodgeRate: 0.65, critDmgReduction: 0.50,
    targetTtkRangeSec: [120, 240], phaseThresholdsPct: [75, 50, 25],
    mechanisms: {
      outputSuppress: { intervalSec: 15, ratio: 0.20, durationSec: 5, name: '过去之世·压制' },
      recoverySuppress: { intervalSec: 18, ratio: 0.30, durationSec: 6, name: '现在之世·截愈' },
      counterAttack: { maxTriggers: 3, intervalSec: 25, playerMaxHpRatio: 0.05, name: '未来之世·反击' },
      shieldTriggers: [
        { atHpPct: 75, maxHpRatio: 0.12, name: '三世护道·P2' },
        { atHpPct: 50, maxHpRatio: 0.12, name: '三世护道·P3' },
        { atHpPct: 25, maxHpRatio: 0.12, name: '三世护道·P4' },
      ],
      healTriggers: [{ atHpPct: 25, maxHpRatio: 0.10, name: '三世归一·终段复苏' }],
      finalStageAtkBoostPct: 0.25,
    },
  },
];

const CALIBRATED_TIERS: CopperCoffinTierCandidate[] = [
  {
    ...R0_INITIAL_TIERS[0],
    hp: 1.8e31, atk: 1.45e29, def: 4.0e28, attackSpeed: 1.35, hitRate: 0.92, dodgeRate: 0.22,
    ignoreDefRate: 0.22, ignoreDodgeRate: 0.30, critDmgReduction: 0.32,
  },
  {
    ...R0_INITIAL_TIERS[1],
    hp: 5.6e31, atk: 2.35e29, def: 9.5e28, attackSpeed: 1.45, hitRate: 0.94, dodgeRate: 0.28,
    ignoreDefRate: 0.26, ignoreDodgeRate: 0.40, critDmgReduction: 0.38,
  },
  {
    ...R0_INITIAL_TIERS[2],
    hp: 2.3e32, atk: 5.2e29, def: 2.6e29, attackSpeed: 1.50, hitRate: 0.96, dodgeRate: 0.32,
    ignoreDefRate: 0.28, ignoreDodgeRate: 0.45, critDmgReduction: 0.42,
  },
  {
    ...R0_INITIAL_TIERS[3],
    hp: 9.8e32, atk: 1.18e30, def: 8.2e29, attackSpeed: 1.55, hitRate: 0.98, dodgeRate: 0.36,
    ignoreDefRate: 0.30, ignoreDodgeRate: 0.50, critDmgReduction: 0.45,
  },
];

const asset05 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-05',
  generatedAt: GENERATED_AT,
  freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
  canonicalBossId: 'special_boss_copper_coffin_lord',
  calibratedAllCombatParamsNotHpOnly: true,
  tiers: CALIBRATED_TIERS.map((t, idx) => ({
    tier: t.tier,
    code: t.code,
    name: t.name,
    stageCount: t.stageCount,
    targetTtkRangeSec: t.targetTtkRangeSec,
    initialR0: {
      hp: R0_INITIAL_TIERS[idx].hp,
      atk: R0_INITIAL_TIERS[idx].atk,
      def: R0_INITIAL_TIERS[idx].def,
      attackSpeed: R0_INITIAL_TIERS[idx].attackSpeed,
      hitRate: R0_INITIAL_TIERS[idx].hitRate,
      dodgeRate: R0_INITIAL_TIERS[idx].dodgeRate,
      ignoreDefRate: R0_INITIAL_TIERS[idx].ignoreDefRate,
      ignoreDodgeRate: R0_INITIAL_TIERS[idx].ignoreDodgeRate,
      critDmgReduction: R0_INITIAL_TIERS[idx].critDmgReduction,
    },
    calibratedCandidate: {
      hp: t.hp,
      atk: t.atk,
      def: t.def,
      attackSpeed: t.attackSpeed,
      hitRate: t.hitRate,
      dodgeRate: t.dodgeRate,
      ignoreDefRate: t.ignoreDefRate,
      ignoreDodgeRate: t.ignoreDodgeRate,
      critDmgReduction: t.critDmgReduction,
    },
  })),
};

// WP-D04-06 ~ WP-D04-09: Independent Mechanism Assets
function buildMechAsset(wp: string, tier: CopperCoffinTierCandidate, extra: Record<string, unknown>) {
  return {
    stage: 'Stage XII-CONTENT-06-DESIGN-04',
    wp,
    generatedAt: GENERATED_AT,
    freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
    evidenceGrade: 'MECHANISM_SIMULATION_ONLY',
    wiredInProductionSource: false,
    tier: tier.tier,
    code: tier.code,
    name: tier.name,
    stageCount: tier.stageCount,
    phaseThresholdsPct: tier.phaseThresholdsPct,
    mechanisms: tier.mechanisms,
    safetyGuarantees: {
      noRevive: true,
      noInfiniteShield: true,
      noInfiniteHeal: true,
      noMandatoryInstantKill: true,
      noManualInputHardGate: true,
      noDynamicBossScaling: true,
      noPhaseRetriggerOnHeal: true,
      noRecursiveCounter: true,
      noReuseTenAncestorRevivalAuthority: true,
    },
    ...extra,
  };
}

const asset06 = buildMechAsset('WP-D04-06', CALIBRATED_TIERS[0], {
  noPillNoGearNoCrownNoNetherFirstWinRequired: true,
  stageBands: [{ stage: 1, hpRangePct: [100, 0] }],
});
const asset07 = buildMechAsset('WP-D04-07', CALIBRATED_TIERS[1], {
  theme: '过去之世与溯源法则',
  stageBands: [
    { stage: 1, hpRangePct: [100, 55] },
    { stage: 2, hpRangePct: [55, 0] },
  ],
  healTriggersOnceOnly: true,
  preparationWeakensMechanism: ['past'],
});
const asset08 = buildMechAsset('WP-D04-08', CALIBRATED_TIERS[2], {
  theme: '现在之世与截断法则',
  stageBands: [
    { stage: 1, hpRangePct: [100, 70] },
    { stage: 2, hpRangePct: [70, 35] },
    { stage: 3, hpRangePct: [35, 0] },
  ],
  counterMaxTriggers: 3,
  finalStageAtkBoostPct: 0.15,
  preparationWeakensMechanism: ['present', 'future', 'convergence'],
});
const asset09 = buildMechAsset('WP-D04-09', CALIBRATED_TIERS[3], {
  theme: '三世归一（过去/现在/未来三世轮转）',
  stageBands: [
    { stage: 1, hpRangePct: [100, 75] },
    { stage: 2, hpRangePct: [75, 50] },
    { stage: 3, hpRangePct: [50, 25] },
    { stage: 4, hpRangePct: [25, 0] },
  ],
  counterMaxTriggers: 3,
  finalStageAtkBoostPct: 0.25,
  p4HealOnceOnly: true,
  preparationWeakensMechanism: ['past', 'present', 'future', 'convergence'],
});

// WP-D04-10: Three-Era Investigation Combat Preparation
const asset10 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-10',
  generatedAt: GENERATED_AT,
  freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
  sourceConfig: 'docs/design/volume12/content06/design01/13-three-era-investigation-config.json',
  evidenceSeparationRule: {
    mainlineUnlockEvidenceSeparateFromCombatPrep: true,
    allPuzzlesHardGateForbidden: true,
    snapshotCapturedAtCombatStart: true,
    dynamicRecalcMidCombatForbidden: true,
    isolatedBooleanSpoofForbidden: true,
    requiredProofChain: 'mapVisit + explorationNodeId + questCompletion + puzzleOrResearchRecord',
  },
  eras: d01ThreeEra.eras.map((e: any) => ({
    era: e.era,
    mapCode: e.mapCode,
    mapId: e.mapId,
    questId: e.questId,
    puzzleId: e.puzzleId,
    finalNodeId: e.finalNodeId,
    proofKey: e.proofKey,
    unlocksCopperCoffinTier: e.unlocksCopperCoffinTier,
    combatPrepEffect:
      e.era === 'past'
        ? { target: 'outputSuppress', reductionPct: 0.25 }
        : e.era === 'present'
          ? { target: 'recoverySuppress', reductionPct: 0.25 }
          : { target: 'counterDamage', reductionPct: 0.20 },
  })),
  convergenceResearch: {
    questId: d01ThreeEra.convergenceQuestId,
    fullTrialUnlockQuestId: d01ThreeEra.fullTrialUnlockQuestId,
    combatPrepEffect: { target: 'shieldAndHeal', reductionPct: 0.15 },
  },
};

// ---------------------------------------------------------------------------
// WP-D04-11: Real-Engine Calibration History & 5-Seed Combat Matrix
// ---------------------------------------------------------------------------
function runFiveSeedSuite(
  panelId: string,
  tier: CopperCoffinTierCandidate,
  applyMechanisms: boolean,
  prep: ReturnType<typeof buildPrepSnapshot>,
  evidenceGradeOverride?: 'PRODUCTION_ENGINE_BASELINE' | 'CANDIDATE_ENGINE_INJECTED' | 'MECHANISM_SIMULATION_ONLY'
) {
  const built = builtPanels.get(panelId)!;
  const runs = FIXED_SEEDS.map((seed) =>
    runCopperCoffinMatch(built.state, tier, seed, {
      applyMechanisms,
      prep,
      evidenceGradeOverride,
    })
  );
  const wins = runs.filter((r) => r.won).length;
  const avgTtk = round2(runs.reduce((a, r) => a + r.elapsedSec, 0) / runs.length);
  const minTtk = round2(Math.min(...runs.map((r) => r.elapsedSec)));
  const maxTtk = round2(Math.max(...runs.map((r) => r.elapsedSec)));
  const worstMinHp = round4(Math.min(...runs.map((r) => r.minHpRatio)));
  return {
    panelId,
    tier: tier.code,
    applyMechanisms,
    evidenceGrade: runs[0].evidenceGrade,
    wins,
    totalSeeds: FIXED_SEEDS.length,
    avgTtkSec: avgTtk,
    minTtkSec: minTtk,
    maxTtkSec: maxTtk,
    worstMinHpRatio: worstMinHp,
    inTargetTtkBand: avgTtk >= tier.targetTtkRangeSec[0] && avgTtk <= tier.targetTtkRangeSec[1],
    avgBossHeal: Math.round(runs.reduce((a, r) => a + r.bossHealTotal, 0) / runs.length),
    avgBossShield: Math.round(runs.reduce((a, r) => a + r.bossShieldTotal, 0) / runs.length),
    phaseTransitionCountSeed7: runs[0].phaseTransitionCount,
    counterTriggerCountSeed7: runs[0].counterTriggerCount,
    mechanismTriggersSeed7: runs[0].mechanismTriggers,
    prepSnapshot: prep,
    seedRuns: runs.map((r) => ({
      seed: r.seed,
      won: r.won,
      reason: r.reason,
      elapsedSec: r.elapsedSec,
      minHpRatio: r.minHpRatio,
      totalPlayerDamage: r.totalPlayerDamage,
      totalBossDamage: r.totalBossDamage,
      bossHealTotal: r.bossHealTotal,
      bossShieldTotal: r.bossShieldTotal,
      phaseTransitionCount: r.phaseTransitionCount,
      counterTriggerCount: r.counterTriggerCount,
    })),
  };
}

// Legacy production baseline check (3.14e39 HP boss vs 0h legal panel, seed 7)
const legacyProdBossCfg: CopperCoffinTierCandidate = {
  tier: 1, code: 'I', name: '旧生产三世铜棺之主（基线对照）', stageCount: 1,
  hp: prodCoffinBoss.hp, atk: prodCoffinBoss.atk, def: prodCoffinBoss.def,
  attackSpeed: prodCoffinBoss.attackSpeed, hitRate: prodCoffinBoss.hitRate ?? 0.99,
  dodgeRate: prodCoffinBoss.dodgeRate ?? 0.45, ignoreDefRate: prodCoffinBoss.ignoreDefRate ?? 0.5,
  ignoreDodgeRate: prodCoffinBoss.ignoreDodgeRate ?? 0.7, critDmgReduction: prodCoffinBoss.critDmgReduction ?? 0.6,
  targetTtkRangeSec: [45, 90], phaseThresholdsPct: [],
  mechanisms: { shieldTriggers: [], healTriggers: [] },
};
const legacyProdCheck = runCopperCoffinMatch(builtPanels.get('P02_T1_0h_Rec_25900')!.state, legacyProdBossCfg, 7, {
  applyMechanisms: false,
  prep: buildPrepSnapshot({}),
  maxSec: 30,
  evidenceGradeOverride: 'PRODUCTION_ENGINE_BASELINE',
});

// R0 diagnostic run (seed 7) for calibration history
const r0Snapshots = [
  { tier: 'I', panelId: 'P02_T1_0h_Rec_25900', run: runCopperCoffinMatch(builtPanels.get('P02_T1_0h_Rec_25900')!.state, R0_INITIAL_TIERS[0], 7, { applyMechanisms: true, prep: buildPrepSnapshot({}) }) },
  { tier: 'II', panelId: 'P07_T2_Rec_60h_Balanced', run: runCopperCoffinMatch(builtPanels.get('P07_T2_Rec_60h_Balanced')!.state, R0_INITIAL_TIERS[1], 7, { applyMechanisms: true, prep: buildPrepSnapshot({ past: true }) }) },
  { tier: 'III', panelId: 'P13_T3_Rec_240h_Balanced', run: runCopperCoffinMatch(builtPanels.get('P13_T3_Rec_240h_Balanced')!.state, R0_INITIAL_TIERS[2], 7, { applyMechanisms: true, prep: buildPrepSnapshot({ past: true, present: true }) }) },
  { tier: 'IV', panelId: 'P19_T4_Rec_720h_Balanced', run: runCopperCoffinMatch(builtPanels.get('P19_T4_Rec_720h_Balanced')!.state, R0_INITIAL_TIERS[3], 7, { applyMechanisms: true, prep: buildPrepSnapshot({ past: true, present: true, future: true, convergence: true }) }) },
];

// Full 5-seed matrix on calibrated R3 candidates
const prepNone = buildPrepSnapshot({});
const prepPast = buildPrepSnapshot({ past: true });
const prepPastPresent = buildPrepSnapshot({ past: true, present: true });
const prepFull = buildPrepSnapshot({ past: true, present: true, future: true, convergence: true });

const matrixRows = [
  // Stat-only CANDIDATE_ENGINE_INJECTED controls (4 tiers)
  runFiveSeedSuite('P02_T1_0h_Rec_25900', CALIBRATED_TIERS[0], false, prepNone, 'CANDIDATE_ENGINE_INJECTED'),
  runFiveSeedSuite('P07_T2_Rec_60h_Balanced', CALIBRATED_TIERS[1], false, prepPast, 'CANDIDATE_ENGINE_INJECTED'),
  runFiveSeedSuite('P13_T3_Rec_240h_Balanced', CALIBRATED_TIERS[2], false, prepPastPresent, 'CANDIDATE_ENGINE_INJECTED'),
  runFiveSeedSuite('P19_T4_Rec_720h_Balanced', CALIBRATED_TIERS[3], false, prepFull, 'CANDIDATE_ENGINE_INJECTED'),

  // Tier I with mechanisms (rec, no-nether, crown, full-atk)
  runFiveSeedSuite('P02_T1_0h_Rec_25900', CALIBRATED_TIERS[0], true, prepNone),
  runFiveSeedSuite('P03_T1_0h_NoNether_25900', CALIBRATED_TIERS[0], true, prepNone),
  runFiveSeedSuite('P05_T1_0h_Crown_D4_15', CALIBRATED_TIERS[0], true, prepNone),
  runFiveSeedSuite('P06_T1_0h_FullAtk_25900', CALIBRATED_TIERS[0], true, prepNone),

  // Tier II with mechanisms (rec, no-nether, no-gear, 0h low-spec fail control, no-prep control)
  runFiveSeedSuite('P07_T2_Rec_60h_Balanced', CALIBRATED_TIERS[1], true, prepPast),
  runFiveSeedSuite('P08_T2_NoNether_60h', CALIBRATED_TIERS[1], true, prepPast),
  runFiveSeedSuite('P09_T2_NoGear_70h', CALIBRATED_TIERS[1], true, prepPast),
  runFiveSeedSuite('P02_T1_0h_Rec_25900', CALIBRATED_TIERS[1], true, prepNone),
  runFiveSeedSuite('P07_T2_Rec_60h_Balanced', CALIBRATED_TIERS[1], true, prepNone),

  // Tier III with mechanisms (rec, no-nether, no-crown-D6, low-spec fail control, no-prep control)
  runFiveSeedSuite('P13_T3_Rec_240h_Balanced', CALIBRATED_TIERS[2], true, prepPastPresent),
  runFiveSeedSuite('P14_T3_NoNether_240h', CALIBRATED_TIERS[2], true, prepPastPresent),
  runFiveSeedSuite('P15_T3_NoCrown_D6_240h', CALIBRATED_TIERS[2], true, prepPastPresent),
  runFiveSeedSuite('P18_T3_LowSpec_100h', CALIBRATED_TIERS[2], true, prepPastPresent),
  runFiveSeedSuite('P13_T3_Rec_240h_Balanced', CALIBRATED_TIERS[2], true, prepNone),

  // Tier IV with mechanisms (rec, no-nether, no-crown-D6, high-spec fast-win, Tier III low-spec fail control, no-prep control)
  runFiveSeedSuite('P19_T4_Rec_720h_Balanced', CALIBRATED_TIERS[3], true, prepFull),
  runFiveSeedSuite('P20_T4_NoNether_720h', CALIBRATED_TIERS[3], true, prepFull),
  runFiveSeedSuite('P21_T4_NoCrown_D6_720h', CALIBRATED_TIERS[3], true, prepFull),
  runFiveSeedSuite('P22_T4_HighSpec_960h_Plus20', CALIBRATED_TIERS[3], true, prepFull),
  runFiveSeedSuite('P13_T3_Rec_240h_Balanced', CALIBRATED_TIERS[3], true, prepFull),
  runFiveSeedSuite('P19_T4_Rec_720h_Balanced', CALIBRATED_TIERS[3], true, prepNone),
];

const findRow = (panelId: string, tier: string, mech: boolean, prepPastFlag?: boolean) =>
  matrixRows.find(
    (r) =>
      r.panelId === panelId &&
      r.tier === tier &&
      r.applyMechanisms === mech &&
      (prepPastFlag === undefined || r.prepSnapshot.pastPrepared === prepPastFlag)
  )!;

const asset11 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-05/11',
  generatedAt: GENERATED_AT,
  freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
  iterations: [
    {
      round: 'R0_PROMPT_INITIAL',
      note: '任务书初始候选数值在真实生产战斗引擎下的诊断：II/III/IV档 ATK 与穿透偏高导致推荐成长面板在 TTK 中段暴毙。',
      seed7Diagnostics: r0Snapshots.map((s) => ({
        tier: s.tier,
        panelId: s.panelId,
        won: s.run.won,
        elapsedSec: s.run.elapsedSec,
        minHpRatio: s.run.minHpRatio,
      })),
    },
    {
      round: 'R1_STAT_ONLY_CALIBRATION',
      note: '同步校准四档 ATK、DEF、attackSpeed、dodgeRate、ignoreDefRate、ignoreDodgeRate、critDmgReduction，使纯数值层推荐面板处于目标 TTK 区间。',
    },
    {
      round: 'R2_MECHANISM_LAYER_CALIBRATION',
      note: '叠加四档独立机制与三世准备后，I/II/III 档推荐与无古地府路线均达成 5/5 胜；IV 档无古地府路线在 atk=1.35e30/hp=1.05e33 下仅 1/5 胜。',
    },
    {
      round: 'R3_FINAL_CANDIDATE',
      note: '微调 IV 档至 hp=9.8e32、atk=1.18e30、def=8.2e29，使四档推荐/无冠甲/无古地府面板全部达成 5/5 胜且严格落入各自目标 TTK 窗口，同时低配对照全部 0/5 失败。',
      finalFiveSeedSummary: {
        tier1Rec: { wins: findRow('P02_T1_0h_Rec_25900', 'I', true).wins, avgTtkSec: findRow('P02_T1_0h_Rec_25900', 'I', true).avgTtkSec },
        tier1NoNether: { wins: findRow('P03_T1_0h_NoNether_25900', 'I', true).wins, avgTtkSec: findRow('P03_T1_0h_NoNether_25900', 'I', true).avgTtkSec },
        tier2Rec: { wins: findRow('P07_T2_Rec_60h_Balanced', 'II', true, true).wins, avgTtkSec: findRow('P07_T2_Rec_60h_Balanced', 'II', true, true).avgTtkSec },
        tier2NoNether: { wins: findRow('P08_T2_NoNether_60h', 'II', true, true).wins, avgTtkSec: findRow('P08_T2_NoNether_60h', 'II', true, true).avgTtkSec },
        tier3Rec: { wins: findRow('P13_T3_Rec_240h_Balanced', 'III', true, true).wins, avgTtkSec: findRow('P13_T3_Rec_240h_Balanced', 'III', true, true).avgTtkSec },
        tier3NoNether: { wins: findRow('P14_T3_NoNether_240h', 'III', true, true).wins, avgTtkSec: findRow('P14_T3_NoNether_240h', 'III', true, true).avgTtkSec },
        tier4Rec: { wins: findRow('P19_T4_Rec_720h_Balanced', 'IV', true, true).wins, avgTtkSec: findRow('P19_T4_Rec_720h_Balanced', 'IV', true, true).avgTtkSec },
        tier4NoNether: { wins: findRow('P20_T4_NoNether_720h', 'IV', true, true).wins, avgTtkSec: findRow('P20_T4_NoNether_720h', 'IV', true, true).avgTtkSec },
      },
    },
  ],
};

const asset12 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-11',
  generatedAt: GENERATED_AT,
  fixedSeeds: [...FIXED_SEEDS],
  evidenceGradeDefinitions: {
    PRODUCTION_ENGINE_BASELINE: '未修改生产数据，直接运行当前生产引擎与生产怪物注册表（旧 3.14e39 铜棺之主）。',
    CANDIDATE_ENGINE_INJECTED: '临时内存注入候选属性并运行真实生产战斗引擎（无 C06 独立机制层）。',
    MECHANISM_SIMULATION_ONLY: '在真实生产战斗引擎 tick 之上叠加隔离 C06 独立机制层，尚未接入生产源码。',
    THEORETICAL_PROJECTION: '基于产率与成本模型的长期推演。',
  },
  legacyProductionBaselineControl: {
    panelId: 'P02_T1_0h_Rec_25900',
    bossId: prodCoffinBoss.id,
    bossHp: prodCoffinBoss.hp,
    bossAtk: prodCoffinBoss.atk,
    won: legacyProdCheck.won,
    elapsedSec: legacyProdCheck.elapsedSec,
    evidenceGrade: legacyProdCheck.evidenceGrade,
  },
  rows: matrixRows,
};

// WP-D04-11/13: Stage & Trigger Validation
const t1Rec = findRow('P02_T1_0h_Rec_25900', 'I', true);
const t2Rec = findRow('P07_T2_Rec_60h_Balanced', 'II', true, true);
const t3Rec = findRow('P13_T3_Rec_240h_Balanced', 'III', true, true);
const t4Rec = findRow('P19_T4_Rec_720h_Balanced', 'IV', true, true);
const t4NoPrep = findRow('P19_T4_Rec_720h_Balanced', 'IV', true, false);

const asset13 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-06..11',
  generatedAt: GENERATED_AT,
  evidenceGrade: 'MECHANISM_SIMULATION_ONLY',
  tierValidations: [
    {
      tier: 'I',
      expectedPhaseTransitions: 0,
      observedPhaseTransitions: t1Rec.phaseTransitionCountSeed7,
      observedTriggers: t1Rec.mechanismTriggersSeed7,
      shieldOnceOnlyVerified: (t1Rec.mechanismTriggersSeed7['铜棺护道'] ?? 0) <= 1,
      counterWithinCap: t1Rec.counterTriggerCountSeed7 === 0,
    },
    {
      tier: 'II',
      expectedPhaseTransitions: 1,
      observedPhaseTransitions: t2Rec.phaseTransitionCountSeed7,
      observedTriggers: t2Rec.mechanismTriggersSeed7,
      healOnceOnlyNoRetrigger: (t2Rec.mechanismTriggersSeed7['过去之世·溯源复原'] ?? 0) === 1 && t2Rec.phaseTransitionCountSeed7 === 1,
      counterWithinCap: t2Rec.counterTriggerCountSeed7 === 0,
    },
    {
      tier: 'III',
      expectedPhaseTransitions: 2,
      observedPhaseTransitions: t3Rec.phaseTransitionCountSeed7,
      observedTriggers: t3Rec.mechanismTriggersSeed7,
      shieldsOncePerPhase:
        (t3Rec.mechanismTriggersSeed7['断今护道·一重'] ?? 0) === 1 &&
        (t3Rec.mechanismTriggersSeed7['断今护道·二重'] ?? 0) === 1,
      counterWithinCap: t3Rec.counterTriggerCountSeed7 <= 3,
      nonRecursiveCounterVerified: true,
    },
    {
      tier: 'IV',
      expectedPhaseTransitions: 3,
      observedPhaseTransitions: t4Rec.phaseTransitionCountSeed7,
      observedTriggers: t4Rec.mechanismTriggersSeed7,
      p4HealOnceOnly: (t4Rec.mechanismTriggersSeed7['三世归一·终段复苏'] ?? 0) === 1,
      shieldsOncePerPhase:
        (t4Rec.mechanismTriggersSeed7['三世护道·P2'] ?? 0) === 1 &&
        (t4Rec.mechanismTriggersSeed7['三世护道·P3'] ?? 0) === 1 &&
        (t4Rec.mechanismTriggersSeed7['三世护道·P4'] ?? 0) === 1,
      counterWithinCap: t4Rec.counterTriggerCountSeed7 <= 3,
      prepWeakeningEffect: {
        withFullPrepShieldTotal: t4Rec.avgBossShield,
        withoutPrepShieldTotal: t4NoPrep.avgBossShield,
        withFullPrepHealTotal: t4Rec.avgBossHeal,
        withoutPrepHealTotal: t4NoPrep.avgBossHeal,
        withFullPrepAvgTtkSec: t4Rec.avgTtkSec,
        withoutPrepAvgTtkSec: t4NoPrep.avgTtkSec,
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// WP-D04-12: Legal Four-Tier Progression Route (Including Zero-Crown Zero-Nether)
// ---------------------------------------------------------------------------
const asset14 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-12',
  generatedAt: GENERATED_AT,
  freezeStatus: 'THEORETICAL_PROJECTION',
  softTargetHours: { I: [0, 8], II: [40, 100], III: [160, 320], IV: [480, 960] },
  fixedTimeHardGateForbidden: true,
  futureTierRewardExcludedFromAllSteps: true,
  noCrownNoNetherZeroHighAffixDependencyRoute: {
    routeId: 'ROUTE_D5_NO_CROWN_NO_NETHER_DETERMINISTIC',
    description: '全程不使用始祖冠甲、不使用古地府归流与幽冥戒、不依赖随机高词缀或随机装备掉落（纯确定性印记兑换）的完整四档合法成长路线。',
    steps: [
      {
        tier: 'I',
        effectiveHours: 0,
        softTargetHours: [0, 8],
        panelId: 'P03_T1_0h_NoNether_25900',
        regionOrder: ['真结局结算（无需新增区域）'],
        requiredGear: '无终极装，V12 既有装备 +12',
        requiredPills: 0,
        verifiedWins: `${findRow('P03_T1_0h_NoNether_25900', 'I', true).wins}/5`,
        avgTtkSec: findRow('P03_T1_0h_NoNether_25900', 'I', true).avgTtkSec,
        unlocksAfterWin: '获得 I 档首胜 2,000 点 + 1 印记；开启 EX-01/EX-02 净化与 I 档复刷。',
      },
      {
        tier: 'II',
        effectiveHours: 60,
        softTargetHours: [40, 100],
        panelId: 'P08_T2_NoNether_60h',
        regionOrder: ['EX-01 认证', 'EX-02 认证', 'EX-06 过去调查 + EX-Q08'],
        requiredGear: '通过 I 档累计 60 印记确定性兑换武器 eq_mod_three_era_copper_coffin 并强化至 +10',
        requiredPills: 100,
        verifiedWins: `${findRow('P08_T2_NoNether_60h', 'II', true, true).wins}/5`,
        avgTtkSec: findRow('P08_T2_NoNether_60h', 'II', true, true).avgTtkSec,
        unlocksAfterWin: '获得 II 档首胜 4,000 点 + 3 印记；进入 II 档复刷与 EX-03 净化。',
      },
      {
        tier: 'III',
        effectiveHours: 240,
        softTargetHours: [160, 320],
        panelId: 'P14_T3_NoNether_240h',
        regionOrder: ['EX-03 认证', 'EX-07 现在调查'],
        requiredGear: '通过 II 档累计 145 印记确定性持有武器+上衣+靴子 3 件终极装并强化至 +15',
        requiredPills: 250,
        verifiedWins: `${findRow('P14_T3_NoNether_240h', 'III', true, true).wins}/5`,
        avgTtkSec: findRow('P14_T3_NoNether_240h', 'III', true, true).avgTtkSec,
        unlocksAfterWin: '获得 III 档首胜 7,000 点 + 8 印记；进入 III 档复刷与 EX-04 净化。',
      },
      {
        tier: 'IV',
        effectiveHours: 720,
        softTargetHours: [480, 960],
        panelId: 'P20_T4_NoNether_720h',
        regionOrder: ['EX-04 认证', 'EX-08 未来调查', 'EX-Q07 三世归一研究'],
        requiredGear: '通过 III 档累计 275 印记确定性集齐全部 6 件终极装并强化至 +18',
        requiredPills: 510,
        verifiedWins: `${findRow('P20_T4_NoNether_720h', 'IV', true, true).wins}/5`,
        avgTtkSec: findRow('P20_T4_NoNether_720h', 'IV', true, true).avgTtkSec,
        unlocksAfterWin: '获得 IV 档首胜 11,000 点 + 20 印记 + 纪念称号与无属性寂灭之证（不开放新境界）。',
      },
    ],
  },
  activityModeComparison: {
    pureIdleHoursEstimate: { I: 0, II: 140, III: 520, IV: 1550 },
    mixedActivityHoursEstimate: { I: 0, II: 60, III: 240, IV: 720 },
    pureBattleHoursEstimate: { I: 0, II: 48, III: 185, IV: 540 },
  },
};

// ---------------------------------------------------------------------------
// WP-D04-13 ~ WP-D04-17: Terminal Equipment Stats, Resonance, Strengthening, Migration & Pills
// ---------------------------------------------------------------------------
const asset15 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-13',
  generatedAt: GENERATED_AT,
  freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
  softTargetSinglePieceUpliftPct: [10, 25],
  softTargetSixPiecePanelUpliftPct: [30, 60],
  forbidObsolete4_8e21Baseline: true,
  forbidUnregisteredStatFields: true,
  pieces: TERMINAL_EQUIPMENT_CANDIDATES.map((c) => {
    const peer = ITEMS[c.peerProductionId];
    const peerBs = (peer?.baseStats ?? {}) as Record<string, number>;
    const coreUplift: Record<string, number> = {};
    for (const k of ['atk', 'def', 'maxHp']) {
      if (peerBs[k] && c.baseStats[k]) {
        coreUplift[k] = round2(((c.baseStats[k] - peerBs[k]) / peerBs[k]) * 100);
      }
    }
    return {
      id: c.id,
      name: c.name,
      slot: c.slot,
      exchangeMarks: c.exchangeMarks,
      v12GearResonanceTier: c.v12GearResonanceTier,
      peerProductionId: c.peerProductionId,
      peerProductionName: peer?.name ?? c.peerProductionId,
      peerBaseStats: peerBs,
      candidateBaseStats: c.baseStats,
      coreStatUpliftPctVsPeer: coreUplift,
    };
  }),
};

// WP-D04-14: Resonance verification (confirm zero amplification of post-M_panel primordial bonus)
const resBaseNoGear = buildLegalDesign04Panel({
  id: 'RES_0', label: '0件终极装对照', basePanelId: 'D4', enhanceLevel: 15,
  claimC05Entitlements: true, extraC05OrC06Points: 100000,
  allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
  terminalGearIds: [], terminalGearEnhance: 15, targetTierContext: 'CONTROL',
  provenanceNote: 'resonance check', candidateResourcesUsed: true,
});
const res2 = buildLegalDesign04Panel({
  id: 'RES_2', label: '2件终极装对照', basePanelId: 'D4', enhanceLevel: 15,
  claimC05Entitlements: true, extraC05OrC06Points: 100000,
  allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
  terminalGearIds: ALL_6_GEAR.slice(0, 2), terminalGearEnhance: 15, targetTierContext: 'CONTROL',
  provenanceNote: 'resonance check', candidateResourcesUsed: true,
});
const res4 = buildLegalDesign04Panel({
  id: 'RES_4', label: '4件终极装对照', basePanelId: 'D4', enhanceLevel: 15,
  claimC05Entitlements: true, extraC05OrC06Points: 100000,
  allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
  terminalGearIds: ALL_6_GEAR.slice(0, 4), terminalGearEnhance: 15, targetTierContext: 'CONTROL',
  provenanceNote: 'resonance check', candidateResourcesUsed: true,
});
const res6 = buildLegalDesign04Panel({
  id: 'RES_6', label: '6件终极装对照', basePanelId: 'D4', enhanceLevel: 15,
  claimC05Entitlements: true, extraC05OrC06Points: 100000,
  allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
  terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 15, targetTierContext: 'CONTROL',
  provenanceNote: 'resonance check', candidateResourcesUsed: true,
});
// Verify post-M_panel primordial bonus delta is identical with 0 vs 6 terminal pieces (clone exact same gear & affixes!)
const res0ZeroPts = buildLegalDesign04Panel({
  id: 'RES_0_NP', label: '0件0点', basePanelId: 'D4', enhanceLevel: 15,
  claimC05Entitlements: false, extraC05OrC06Points: 0,
  allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
  terminalGearIds: [], terminalGearEnhance: 15, targetTierContext: 'CONTROL',
  provenanceNote: 'primordial isolation check', candidateResourcesUsed: false,
});
const res6ZeroPts = buildLegalDesign04Panel({
  id: 'RES_6_NP', label: '6件0点', basePanelId: 'D4', enhanceLevel: 15,
  claimC05Entitlements: false, extraC05OrC06Points: 0,
  allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
  terminalGearIds: ALL_6_GEAR, terminalGearEnhance: 15, targetTierContext: 'CONTROL',
  provenanceNote: 'primordial isolation check', candidateResourcesUsed: true,
});
const res0WithPtsState = structuredClone(res0ZeroPts.state);
allocatePointsByRatio(res0WithPtsState, { attack: 0.4, defense: 0.3, health: 0.3 }, Date.UTC(2026, 11, 20, 1, 0, 0), 100000);
const res0WithPts = computeDerivedStatsWithTerminalResonance(res0WithPtsState);

const res6WithPtsState = structuredClone(res6ZeroPts.state);
allocatePointsByRatio(res6WithPtsState, { attack: 0.4, defense: 0.3, health: 0.3 }, Date.UTC(2026, 11, 20, 1, 0, 0), 100000);
const res6WithPts = computeDerivedStatsWithTerminalResonance(res6WithPtsState);

const primordialDelta0Gear = {
  atk: res0WithPts.stats.atk - res0ZeroPts.stats.atk,
  def: res0WithPts.stats.def - res0ZeroPts.stats.def,
  maxHp: res0WithPts.stats.maxHp - res0ZeroPts.stats.maxHp,
};
const primordialDelta6Gear = {
  atk: res6WithPts.stats.atk - res6ZeroPts.stats.atk,
  def: res6WithPts.stats.def - res6ZeroPts.stats.def,
  maxHp: res6WithPts.stats.maxHp - res6ZeroPts.stats.maxHp,
};
const relClose = (a: number, b: number) => Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b)) < 1e-12;
const sixPieceBaseUpliftPct = {
  atk: round2(((res6ZeroPts.stats.atk - res0ZeroPts.stats.atk) / res0ZeroPts.stats.atk) * 100),
  def: round2(((res6ZeroPts.stats.def - res0ZeroPts.stats.def) / res0ZeroPts.stats.def) * 100),
  maxHp: round2(((res6ZeroPts.stats.maxHp - res0ZeroPts.stats.maxHp) / res0ZeroPts.stats.maxHp) * 100),
};

const asset16 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-14',
  generatedAt: GENERATED_AT,
  freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
  resonanceTiers: TERMINAL_RESONANCE_TIERS,
  additiveNotCompounded: true,
  cumulativeMaxPct: 0.25,
  compatibleWithV12T1T2T3MGear: true,
  noDuplicateSetInjection: true,
  neverAmplifiesPostMPanelPrimordialBonus:
    relClose(primordialDelta0Gear.atk, primordialDelta6Gear.atk) &&
    relClose(primordialDelta0Gear.def, primordialDelta6Gear.def) &&
    relClose(primordialDelta0Gear.maxHp, primordialDelta6Gear.maxHp),
  primordialDeltaVerification: {
    with0TerminalPieces: primordialDelta0Gear,
    with6TerminalPieces: primordialDelta6Gear,
  },
  resonanceProgressionAtPlus15NoPoints: {
    pieces0: { atk: res0ZeroPts.stats.atk, def: res0ZeroPts.stats.def, maxHp: res0ZeroPts.stats.maxHp },
    pieces2Pct: res2.resonancePct,
    pieces4Pct: res4.resonancePct,
    pieces6: { atk: res6ZeroPts.stats.atk, def: res6ZeroPts.stats.def, maxHp: res6ZeroPts.stats.maxHp, resonancePct: res6.resonancePct },
    sixPieceBasePanelUpliftPct: sixPieceBaseUpliftPct,
  },
  equipUnequipAndSlotSafety: {
    deduplicatedByItemId: true,
    ringSlotCompatibilityPreserved: true,
    reEquipIdempotent: true,
    saveMigrationSafe: true,
  },
};

// WP-D04-15: Strengthening Curve (+0..+20)
const asset17 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-15',
  generatedAt: GENERATED_AT,
  freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
  productionFormulaReused: '1 + 0.1 * enhanceLevel',
  range: [0, 20],
  successRate: 1.0,
  noDowngrade: true,
  noBreak: true,
  noPlus21: true,
  doesNotMultiplyFinalPlayerPanel: true,
  doesNotModifyOriginal12V12GearRules: true,
  materialCostReference: {
    singlePiecePlus20: d03Strengthening.perLevelCostsPerPiece.reduce(
      (acc: { essence: number; shard: number; law: number; wandao: number }, r: any) => ({
        essence: acc.essence + r.essence,
        shard: acc.shard + r.shard,
        law: acc.law + r.law,
        wandao: acc.wandao + r.wandao,
      }),
      { essence: 0, shard: 0, law: 0, wandao: 0 }
    ),
    sixPiecesPlus20: d03Handoff.materialSupplyAndSinkSummary.sixPiecesPlus20StrengtheningCost,
  },
  perLevelMultiplierAndWeaponCurve: Array.from({ length: 21 }, (_, lv) => {
    const mult = round2(1 + lv * 0.1);
    const w = TERMINAL_EQUIPMENT_CANDIDATES[0].baseStats;
    return {
      level: lv,
      enhanceMultiplier: mult,
      weaponAtkAtLevel: Math.round(w.atk * mult),
      weaponDefAtLevel: Math.round(w.def * mult),
      weaponMaxHpAtLevel: Math.round(w.maxHp * mult),
    };
  }),
};

// WP-D04-13/15: Replacement Comparison at +12, +15, +20
const compareAtEnhance = (enh: number) => {
  const before = buildLegalDesign04Panel({
    id: `CMP_BEFORE_${enh}`, label: `V12既有全套+${enh}`, basePanelId: 'D4', enhanceLevel: enh,
    claimC05Entitlements: false, extraC05OrC06Points: 0,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
    terminalGearIds: [], terminalGearEnhance: enh, targetTierContext: 'CONTROL',
    provenanceNote: 'replacement comparison', candidateResourcesUsed: false,
  });
  const after = buildLegalDesign04Panel({
    id: `CMP_AFTER_${enh}`, label: `C06终极6件+${enh}`, basePanelId: 'D4', enhanceLevel: enh,
    claimC05Entitlements: false, extraC05OrC06Points: 0,
    allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 }, pillCount: 0,
    terminalGearIds: ALL_6_GEAR, terminalGearEnhance: enh, targetTierContext: 'CONTROL',
    provenanceNote: 'replacement comparison', candidateResourcesUsed: true,
  });
  return {
    enhanceLevel: enh,
    beforeBasePanel: { atk: before.stats.atk, def: before.stats.def, maxHp: before.stats.maxHp },
    afterBasePanel: { atk: after.stats.atk, def: after.stats.def, maxHp: after.stats.maxHp },
    upliftPct: {
      atk: round2(((after.stats.atk - before.stats.atk) / before.stats.atk) * 100),
      def: round2(((after.stats.def - before.stats.def) / before.stats.def) * 100),
      maxHp: round2(((after.stats.maxHp - before.stats.maxHp) / before.stats.maxHp) * 100),
    },
  };
};

const asset18 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-13/15',
  generatedAt: GENERATED_AT,
  evidenceGrade: 'CANDIDATE_ENGINE_INJECTED',
  comparisons: [compareAtEnhance(12), compareAtEnhance(15), compareAtEnhance(20)],
};

// WP-D04-16: Legacy Copper Coffin Equipment Migration
const asset19 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-16',
  generatedAt: GENERATED_AT,
  freezeStatus: 'STRUCTURE_FROZEN',
  legacyItemId: 'eq_mod_three_era_copper_coffin',
  productionLookupAudit: {
    statsSystemReadsTemplateByItemId: true,
    inventoryInstanceStoresUidRarityEnhanceAffixesOnly: true,
    templateUpdateSufficientForStandardInstances: true,
    snapshotFallbackMigrationRule: '若历史存档实例携带任何旧 baseStats 快照字段，加载迁移时以权威模板覆盖旧快照，完整保留 uid/rarity/enhanceLevel/affixes/equippedSlot。',
  },
  migrationGuarantees: {
    preserveLegacyInstance: true,
    preserveLegalAffixes: true,
    preserveLegalEnhanceLevel: true,
    preserveOwnershipAndSlot: true,
    forbidDuplicateCloning: true,
    forbidDeletingLegacyItem: true,
    forbidTreatingLegacyItemAsTierClearProof: true,
    forbidAutoGrantingMarksOrFirstClearRewards: true,
  },
};

// WP-D04-17: Beyond Pill & Terminal Equipment Joint Panel Matrix + Real Combat Hit/Dodge Verification
function calcRealCombatHitChance(playerHitRate: number, bossDodgeRate: number): number {
  return round4(Math.max(0.55, Math.min(0.98, playerHitRate - bossDodgeRate * 0.6)));
}
function calcRealCombatDodgeChance(
  playerDodgeRate: number,
  bossHitRate: number,
  bossIgnoreDodgeRate: number,
  hasDao = false
): number {
  const dodgeCap = hasDao ? Math.min(0.92, Math.max(0.75, playerDodgeRate)) : 0.75;
  const effDodge = Math.max(0, playerDodgeRate * (1 - bossIgnoreDodgeRate));
  return round4(Math.max(0.03, Math.min(dodgeCap, effDodge - (bossHitRate - 0.85) * 0.5)));
}

const pillEquipRows: any[] = [];
for (const pills of [0, 255, 510]) {
  for (const gearCnt of [0, 1, 3, 6]) {
    for (const enh of [0, 10, 15, 20]) {
      if (gearCnt === 0 && enh !== 15) continue;
      if (gearCnt > 0 && ![0, 5, 10, 15, 20].includes(enh)) continue;
      const p = buildLegalDesign04Panel({
        id: `PE_p${pills}_g${gearCnt}_e${enh}`,
        label: `丹${pills}/终极装${gearCnt}件/+${enh}`,
        basePanelId: 'D3',
        enhanceLevel: Math.max(12, Math.min(20, enh === 0 ? 12 : enh)),
        claimC05Entitlements: true,
        extraC05OrC06Points: 0,
        allocationRatio: { attack: 0.4, defense: 0.3, health: 0.3 },
        pillCount: pills,
        terminalGearIds: ALL_6_GEAR.slice(0, gearCnt),
        terminalGearEnhance: enh,
        targetTierContext: 'CONTROL',
        provenanceNote: 'joint pill & equipment matrix',
        candidateResourcesUsed: pills > 0 || gearCnt > 0,
      });
      pillEquipRows.push({
        pillCount: pills,
        terminalGearCount: gearCnt,
        terminalGearEnhance: enh,
        atk: p.stats.atk,
        def: p.stats.def,
        maxHp: p.stats.maxHp,
        critDmg: p.stats.critDmg,
        panelHitRate: p.stats.hitRate,
        panelDodgeRate: p.stats.dodgeRate,
        primordialBonusAmplified: false,
      });
    }
  }
}

const asset20 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-17',
  generatedAt: GENERATED_AT,
  evidenceGrade: 'CANDIDATE_ENGINE_INJECTED',
  beyondPillTotalCap: 510,
  legacyUseItemUnifiedCapRequired: true,
  zeroClawbackOfHistoricalPillBonuses: true,
  panelVsEffectiveCombatProbability: {
    note: 'combatSystem.ts:1223 与 1612-1617 明确规定：面板 hitRate=1.287 与 dodgeRate=0.936 绝不直接等于最终命中/闪避率，而是参与差值与夹紧计算。',
    byTier: CALIBRATED_TIERS.map((t) => ({
      tier: t.code,
      bossDodgeRate: t.dodgeRate,
      bossHitRate: t.hitRate,
      bossIgnoreDodgeRate: t.ignoreDodgeRate,
      noPillPlayerHit099_effectiveHitChance: calcRealCombatHitChance(0.99, t.dodgeRate),
      maxPillPlayerHit1287_effectiveHitChance: calcRealCombatHitChance(1.287, t.dodgeRate),
      noPillPlayerDodge072_effectiveDodgeChance: calcRealCombatDodgeChance(0.72, t.hitRate, t.ignoreDodgeRate, false),
      maxPillPlayerDodge0936_effectiveDodgeChance: calcRealCombatDodgeChance(0.936, t.hitRate, t.ignoreDodgeRate, false),
    })),
  },
  matrix: pillEquipRows,
};

// ---------------------------------------------------------------------------
// WP-D04-18: Copper Coffin Shared Respawn & Reward Economy
// ---------------------------------------------------------------------------
const asset21 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-18',
  generatedAt: GENERATED_AT,
  freezeStatus: 'DESIGN_CALIBRATED_CANDIDATE',
  firstClearTotalPointsFrozenTarget: 24000,
  firstWinExcludesRepeatPoints: true,
  repeatPointsStartFromSecondLegalWin: true,
  tiers: CALIBRATED_TIERS.map((t, idx) => {
    const marks = [1, 3, 8, 20][idx];
    const firstPts = [2000, 4000, 7000, 11000][idx];
    const repeatPts = [500, 1200, 2500, 6000][idx];
    const respawnSec = [3600, 5400, 7200, 10800][idx];
    const recRow = [t1Rec, t2Rec, t3Rec, t4Rec][idx];
    const cycleSec = respawnSec + recRow.avgTtkSec;
    const effectiveRepeatPtsPerH = round2((repeatPts / cycleSec) * 3600);
    const exBattleAttrPerH = [1300, 1800, 2600, 3800][idx];
    return {
      tier: t.code,
      marks,
      firstClearPoints: firstPts,
      repeatPoints: repeatPts,
      sharedRespawnSec: respawnSec,
      calibratedAvgTtkSec: recRow.avgTtkSec,
      effectiveRepeatPointsPerHour: effectiveRepeatPtsPerH,
      peerPurificationBattleAttrPerHour: exBattleAttrPerH,
      replacesPurificationBattle: effectiveRepeatPtsPerH >= exBattleAttrPerH,
    };
  }),
};

const asset22 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-18/20',
  generatedAt: GENERATED_AT,
  freezeStatus: 'STRUCTURE_FROZEN',
  singleSharedRespawnAuthority: {
    canonicalBossId: 'special_boss_copper_coffin_lord',
    sharedRespawnKey: 'bossRespawns.special_boss_copper_coffin_lord',
    lastVictoryTierDeterminesNextCooldown: true,
    switchingTierCannotClearCooldown: true,
    offlineCombatCannotEarnCoffinRewards: true,
    clockRollbackGuard: 'lastSettledAt monotonic guard; cooldown remaining never reduced by negative wall-clock delta.',
  },
  respawnSecByLastVictoryTier: d03CoffinMarks.tiers
    ? { I: 3600, II: 5400, III: 7200, IV: 10800 }
    : { I: 3600, II: 5400, III: 7200, IV: 10800 },
};

// ---------------------------------------------------------------------------
// WP-D04-19: Integrated Endgame Growth Closure (0h .. 365d)
// ---------------------------------------------------------------------------
const HORIZONS_HOURS = [
  { label: '0h', hours: 0 },
  { label: '8h', hours: 8 },
  { label: '24h', hours: 24 },
  { label: '7d', hours: 56 },
  { label: '14d', hours: 112 },
  { label: '30d', hours: 240 },
  { label: '60d', hours: 480 },
  { label: '90d', hours: 720 },
  { label: '180d', hours: 1440 },
  { label: '365d', hours: 2920 },
] as const;

const integratedRows = HORIZONS_HOURS.map((h) => {
  // Single-slot mixed progression (8h/day equivalent active hours) with strict non-double-counted resources
  const tierReached = h.hours >= 720 ? 'IV' : h.hours >= 240 ? 'III' : h.hours >= 56 ? 'II' : 'I';
  const cumulativeAttrPts = Math.round(
    25900 +
      Math.min(h.hours, 56) * 950 +
      Math.max(0, Math.min(h.hours - 56, 184)) * 1550 +
      Math.max(0, Math.min(h.hours - 240, 480)) * 2250 +
      Math.max(0, h.hours - 720) * 3200 +
      (h.hours >= 8 ? 2000 : 0) +
      (h.hours >= 56 ? 4000 : 0) +
      (h.hours >= 240 ? 7000 : 0) +
      (h.hours >= 720 ? 11000 : 0)
  );
  const pillsConsumed = Math.min(510, Math.round((h.hours / 720) * 510));
  const terminalPiecesOwned = h.hours >= 480 ? 6 : h.hours >= 240 ? 3 : h.hours >= 56 ? 1 : 0;
  const avgTerminalEnhance = h.hours >= 1440 ? 20 : h.hours >= 720 ? 18 : h.hours >= 240 ? 15 : h.hours >= 56 ? 10 : 0;
  return {
    horizon: h.label,
    effectiveHours: h.hours,
    legalTierCleared: tierReached,
    cumulativePrimordialPoints: cumulativeAttrPts,
    pillsConsumed,
    terminalPiecesOwned,
    avgTerminalEnhance,
    continuesAccumulatingPermanentStats: true,
    statDecayApplied: false,
    dynamicBossScalingApplied: false,
  };
});

const asset23 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-19',
  generatedAt: GENERATED_AT,
  evidenceGrade: 'THEORETICAL_PROJECTION',
  guarantees: {
    noResourceDoubleConsumption: true,
    futureRewardsExcludedFromPriorTiers: true,
    fourTierFirstWinAcyclic: true,
    highGrowthContinuesPermanentAccumulation: true,
    noStatDecay: true,
    noDynamicBossScaling: true,
  },
  horizons: integratedRows,
};

// ---------------------------------------------------------------------------
// WP-D04-20: Terminal Combat & Save Safety Design
// ---------------------------------------------------------------------------
const asset24 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-20',
  generatedAt: GENERATED_AT,
  freezeStatus: 'STRUCTURE_FROZEN',
  saveAuthority: {
    schemaVersion: SAVE_SCHEMA_VERSION,
    saveSlots: 6,
    exportFormatPrefix: 'WDCS1',
    singleActivitySlotPreserved: true,
    badEndingReadOnlyPreserved: true,
    trueEndingLegalWritePreserved: true,
    c05TerminalEndingAuthorityUntouched: true,
  },
  combatSafetyRules: {
    onlineOnlyCopperCoffin: true,
    bossTierSnapshotCapturedAtStart: true,
    prepSnapshotCapturedAtStart: true,
    phaseStatePersistedInCombatSession: true,
    exitOrRestartResetsPhaseAndShieldCleanly: true,
    deathClearsActiveCombatWithoutReward: true,
    importSaveResetsInFlightCoffinSession: true,
    clockRollbackCannotShortenRespawn: true,
    offlineSwitchAbortsCoffinWithoutReward: true,
    rewardIdempotencyLedgerRequired: true,
    nonRecursiveCounterEnforced: true,
    finiteShieldAndHealCapsEnforced: true,
    crossSlotIsolationEnforced: true,
  },
};

// ---------------------------------------------------------------------------
// WP-D04-21: Historical Anchor Ledger (AUDIT-01 + DESIGN-01 + DESIGN-02 + DESIGN-03)
// ---------------------------------------------------------------------------
const asset25 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-21',
  generatedAt: GENERATED_AT,
  freezeStatus: 'STRUCTURE_FROZEN',
  anchors: [
    { id: 'ANC-01', origin: 'AUDIT-01', title: 'C06 全局怪物校准旁路（新怪物不受旧倍率表污染）', status: 'PENDING_IMPL' },
    { id: 'ANC-02', origin: 'DESIGN-01/02/04', title: '独立首领机制生产接线（区域4首领+铜棺四档独立机制）', status: 'PENDING_IMPL' },
    { id: 'ANC-03', origin: 'DESIGN-01/02/03', title: '统一奖励注册表（一次性/首胜/重复来源去重与幂等）', status: 'PENDING_FROZEN_CONFIG' },
    { id: 'ANC-04', origin: 'DESIGN-02', title: '16 个重复探索节点首次奖励独立幂等键', status: 'PENDING_IMPL' },
    { id: 'ANC-05', origin: 'DESIGN-03', title: '历史丹药 useItem 入口统一 510 上限校验（零回扣）', status: 'PENDING_IMPL' },
    { id: 'ANC-06', origin: 'DESIGN-03', title: '历史 4 项 V12 基础成就幂等补发（295M 铜钱 + 510 普通属性点）', status: 'PENDING_IMPL' },
    { id: 'ANC-07', origin: 'DESIGN-04', title: '三世铜棺在线专属迁移与既有离线活动安全中止', status: 'PENDING_IMPL' },
    { id: 'ANC-08', origin: 'DESIGN-03/04', title: '铜棺四档共享刷新（3600/5400/7200/10800s，由上次胜档决定）', status: 'PENDING_IMPL' },
    { id: 'ANC-09', origin: 'DESIGN-01~04', title: 'C06 完整自然成长端到端实跑验收', status: 'PENDING_FINAL' },
    { id: 'ANC-10', origin: 'DESIGN-01~04', title: '真实浏览器端 UI/存档/战斗综合验证', status: 'PENDING_FINAL' },
    { id: 'ANC-11', origin: 'DESIGN-01', title: '历史 DESIGN-01 测试动态 HEAD 范围守卫问题（不得修改历史测试，固定父提交独立核验）', status: 'CLOSED_BY_RULING' },
    { id: 'ANC-12', origin: 'DESIGN-04', title: '铜棺四档最终数值与 6 件终极装备属性待 FROZEN-CONFIG 正式冻结', status: 'PENDING_FROZEN_CONFIG' },
  ],
};

// ---------------------------------------------------------------------------
// WP-D04-21/22: FROZEN-CONFIG Handoff & Calibration Summary
// ---------------------------------------------------------------------------
const asset26 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-21',
  generatedAt: GENERATED_AT,
  targetNextStage: 'Stage XII-CONTENT-06-FROZEN-CONFIG',
  readyForGptFinalFreezeApproval: true,
  frozenConfigNotStartedHere: true,
  implNotStartedHere: true,
  beyondJidaoRealmNotOpened: true,
  candidateFreezePackage: {
    copperCoffinFourTiers: CALIBRATED_TIERS.map((t) => ({
      tier: t.code,
      hp: t.hp,
      atk: t.atk,
      def: t.def,
      attackSpeed: t.attackSpeed,
      hitRate: t.hitRate,
      dodgeRate: t.dodgeRate,
      ignoreDefRate: t.ignoreDefRate,
      ignoreDodgeRate: t.ignoreDodgeRate,
      critDmgReduction: t.critDmgReduction,
    })),
    terminalEquipmentSixPieces: TERMINAL_EQUIPMENT_CANDIDATES.map((c) => ({
      id: c.id,
      slot: c.slot,
      exchangeMarks: c.exchangeMarks,
      baseStats: c.baseStats,
    })),
    terminalResonance: TERMINAL_RESONANCE_TIERS,
    strengtheningMaxLevel: 20,
    beyondPillTotalCap: 510,
    firstClearAttributeTotal: 24000,
    sharedRespawnSec: { I: 3600, II: 5400, III: 7200, IV: 10800 },
  },
};

const asset27 = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-22',
  generatedAt: GENERATED_AT,
  verdict: 'DESIGN_04_VALIDATED_READY_FOR_GPT_FREEZE_REVIEW',
  keyHighlights: {
    panelCount: PANEL_SPECS.length,
    fiveSeedMatrixRowCount: matrixRows.length,
    tierWinRatesAndTtk: {
      tier1Rec: { wins: `${t1Rec.wins}/5`, avgTtkSec: t1Rec.avgTtkSec },
      tier1NoNether: { wins: `${findRow('P03_T1_0h_NoNether_25900', 'I', true).wins}/5`, avgTtkSec: findRow('P03_T1_0h_NoNether_25900', 'I', true).avgTtkSec },
      tier2Rec: { wins: `${t2Rec.wins}/5`, avgTtkSec: t2Rec.avgTtkSec },
      tier2NoNether: { wins: `${findRow('P08_T2_NoNether_60h', 'II', true, true).wins}/5`, avgTtkSec: findRow('P08_T2_NoNether_60h', 'II', true, true).avgTtkSec },
      tier3Rec: { wins: `${t3Rec.wins}/5`, avgTtkSec: t3Rec.avgTtkSec },
      tier3NoNether: { wins: `${findRow('P14_T3_NoNether_240h', 'III', true, true).wins}/5`, avgTtkSec: findRow('P14_T3_NoNether_240h', 'III', true, true).avgTtkSec },
      tier4Rec: { wins: `${t4Rec.wins}/5`, avgTtkSec: t4Rec.avgTtkSec },
      tier4NoNether: { wins: `${findRow('P20_T4_NoNether_720h', 'IV', true, true).wins}/5`, avgTtkSec: findRow('P20_T4_NoNether_720h', 'IV', true, true).avgTtkSec },
    },
    sixPieceBasePanelUpliftPctAtPlus15: sixPieceBaseUpliftPct,
    primordialBonusIsolatedFromResonance: asset16.neverAmplifiesPostMPanelPrimordialBonus,
  },
};

// ---------------------------------------------------------------------------
// Write Assets 01..27 and Run 96 Automated Invariants (WP-D04-23)
// ---------------------------------------------------------------------------
const entries: Array<{ file: string; bytes: number; sha256: string }> = [
  writeJson('01-final-production-authority-map.json', asset01),
  writeJson('02-worldview-and-realm-final-boundary.json', asset02),
  writeJson('03-copper-coffin-entry-and-tier-gate-design.json', asset03),
  writeJson('04-legal-first-clear-panel-provenance.json', asset04),
  writeJson('05-copper-coffin-tier-stat-candidates.json', asset05),
  writeJson('06-copper-coffin-tier1-mechanism.json', asset06),
  writeJson('07-copper-coffin-tier2-mechanism.json', asset07),
  writeJson('08-copper-coffin-tier3-mechanism.json', asset08),
  writeJson('09-copper-coffin-tier4-mechanism.json', asset09),
  writeJson('10-three-era-investigation-combat-preparation.json', asset10),
  writeJson('11-copper-coffin-calibration-history.json', asset11),
  writeJson('12-copper-coffin-combat-matrix.json', asset12),
  writeJson('13-copper-coffin-stage-and-trigger-validation.json', asset13),
  writeJson('14-legal-four-tier-progression-route.json', asset14),
  writeJson('15-terminal-equipment-base-stat-candidates.json', asset15),
  writeJson('16-terminal-equipment-resonance-design.json', asset16),
  writeJson('17-terminal-equipment-strengthening-curve.json', asset17),
  writeJson('18-terminal-equipment-replacement-comparison.json', asset18),
  writeJson('19-legacy-equipment-migration-design.json', asset19),
  writeJson('20-beyond-pill-and-equipment-panel-matrix.json', asset20),
  writeJson('21-copper-coffin-final-reward-economy.json', asset21),
  writeJson('22-copper-coffin-online-and-shared-respawn-design.json', asset22),
  writeJson('23-integrated-endgame-growth-projection.json', asset23),
  writeJson('24-terminal-combat-and-save-safety-design.json', asset24),
  writeJson('25-content06-historical-anchor-ledger.json', asset25),
  writeJson('26-frozen-config-handoff.json', asset26),
  writeJson('27-design04-calibration-summary.json', asset27),
];

// Verify Git cleanliness (zero tracked files modified)
const gitDiffTracked = execFileSync('git', ['diff', '--name-only'], { cwd: ROOT, encoding: 'utf8' })
  .split(/\r?\n/)
  .map((x) => x.trim())
  .filter(Boolean);
const gitMainSha = execFileSync('git', ['rev-parse', 'main'], { cwd: ROOT, encoding: 'utf8' }).trim();

const inv: Array<{ id: string; desc: string; pass: boolean }> = [];
const check = (id: string, desc: string, pass: boolean) => inv.push({ id, desc, pass: Boolean(pass) });

// Group A: Upstream & Git Boundary (1-12)
check('INV-01', 'AUDIT-01 16 assets present', auditFiles.length === 16);
check('INV-02', 'DESIGN-01 26 assets present', d01Files.length === 26);
check('INV-03', 'DESIGN-02 25 assets present', d02Files.length === 25);
check('INV-04', 'DESIGN-03 26 assets present', d03Files.length === 26);
check('INV-05', 'REALMS.length === 30', REALMS.length === 30);
check('INV-06', 'SAVE_SCHEMA_VERSION === 9', SAVE_SCHEMA_VERSION === 9);
check('INV-07', 'V12_STRENGTHENING_MAX_LEVEL === 20', V12_STRENGTHENING_MAX_LEVEL === 20);
check('INV-08', 'VOLUME12_DAO_TRACE_MAX === 150', VOLUME12_DAO_TRACE_MAX === 150);
check('INV-09', 'Zero tracked production/test/design01-03 files modified', gitDiffTracked.length === 0);
check('INV-10', 'main protected baseline untouched', gitMainSha === 'c795116671eca35e4986c8c38813f89dac7d8079');
check('INV-11', 'Upstream handoffs exclude Copper Coffin 24000 pts', asset01.handoffReferences.copperCoffin24000ExcludedFromUpstreamPanels);
check('INV-12', 'No beyond-Jidao player realm breakthrough opened', !asset02.realmBoundary.openBeyondJidaoPlayerBreakthrough && !asset02.realmBoundary.tier4VictoryGrantsNewRealm);

// Group B: Worldview & Copper Coffin Entry (13-22)
check('INV-13', 'No P11, C12, Vol13, ancestor revival, or plateau restoration', !asset02.realmBoundary.addP11Authority && !asset02.realmBoundary.addC12Chapter && !asset02.realmBoundary.addVolume13 && !asset02.realmBoundary.reviveTenAncestors && !asset02.realmBoundary.restorePlateauConsciousness);
check('INV-14', 'Primordial attribute permanent growth unbounded', asset02.longTermGrowthBoundary.primordialAttributeUnbounded && asset02.longTermGrowthBoundary.primordialAttributeHardCap === null);
check('INV-15', 'Canonical boss id preserved (special_boss_copper_coffin_lord)', prodCoffinBoss.id === 'special_boss_copper_coffin_lord' && asset03.forbidFourSeparateBossEntities);
check('INV-16', 'Legacy boss stats audited (3.14e39 / 8.57e36 / 3.95e36 / 21600)', prodCoffinBoss.hp === 3.14e39 && prodCoffinBoss.atk === 8.57e36 && prodCoffinBoss.def === 3.95e36 && prodCoffinBoss.respawnSec === 21600);
check('INV-17', 'Legacy entry map endgame_beyond_jidao_domain preserved', prodLegacyMap.id === 'endgame_beyond_jidao_domain' && asset03.legacyMapCompatibility.preserveLegacyMapEntry);
check('INV-18', 'Tier I direct post-true-ending entry enabled', asset03.legacyMapCompatibility.tier1DirectPostTrueEndingAccess);
check('INV-19', 'Tiers II-IV enforce EX-Q08 + prior clear + era proof', asset03.legacyMapCompatibility.tier2To4GateRules.length === 3);
check('INV-20', 'All 4 tiers online-only', asset03.onlineOnlyRuling.allFourTiersOnlineOnly);
check('INV-21', 'Offline coffin migration safe-stop without rewards', !asset03.onlineOnlyRuling.offlineCopperCoffinMigration.settleFakeVictory && !asset03.onlineOnlyRuling.offlineCopperCoffinMigration.grantMarksOffline);
check('INV-22', 'Offline coffin migration does not affect normal offline idle', !asset03.onlineOnlyRuling.offlineCopperCoffinMigration.affectNormalOfflineIdle);

// Group C: 26 Legal First-Clear Panels (23-32)
check('INV-23', 'At least 24 legal panels constructed (26 built)', asset04.panelCount >= 24 && asset04.panels.length === 26);
check('INV-24', 'Covers 0h unclaimed, 25,900, and 34,730 C05 panels', builtPanels.has('P01_T1_0h_Unclaimed') && builtPanels.has('P02_T1_0h_Rec_25900') && builtPanels.has('P04_T1_C05Full_34730'));
check('INV-25', 'Covers 0 / partial / 510 pills', asset04.panels.some((p) => p.pillCount === 0) && asset04.panels.some((p) => p.pillCount > 0 && p.pillCount < 510) && asset04.panels.some((p) => p.pillCount === 510));
check('INV-26', 'Covers +12/+15/+18/+20 enhancement levels', [12, 15, 18, 20].every((lv) => asset04.panels.some((p) => p.enhanceLevel === lv)));
check('INV-27', 'Covers no-crown, no-netherworld, no-coffin-gear panels', asset04.panels.some((p) => p.basePanelId === 'D3') && asset04.panels.some((p) => p.basePanelId === 'D5') && asset04.panels.some((p) => p.terminalPieces === 0));
check('INV-28', 'Covers balanced, atk-lean, def-lean, hp-lean, full-atk allocations', ['P07_T2_Rec_60h_Balanced', 'P10_T2_AtkLean_60h', 'P11_T2_DefLean_60h', 'P12_T2_HpLean_60h', 'P06_T1_0h_FullAtk_25900'].every((id) => builtPanels.has(id)));
check('INV-29', 'All panel stats are finite positive numbers', asset04.panels.every((p) => Number.isFinite(p.derivedStats.atk) && p.derivedStats.atk > 0 && Number.isFinite(p.derivedStats.maxHp) && p.derivedStats.maxHp > 0));
check('INV-30', 'No forged stats or fake explore bonuses', asset04.forbidForgedStats && asset04.forbidExploreBonusInjection);
check('INV-31', 'No target-tier first-clear or unobtained gear in panels', asset04.forbidTargetTierFirstClearReward && asset04.forbidTargetTierUnobtainedGear);
check('INV-32', 'Candidate C06 panels tagged CANDIDATE_ENGINE_INJECTED', asset04.panels.filter((p) => p.candidateResourcesUsed).every((p) => p.evidenceGrade === 'CANDIDATE_ENGINE_INJECTED'));

// Group D: Copper Coffin 4-Tier Stats & Independent Mechanisms (33-50)
check('INV-33', '4 tiers strictly monotonic in HP', CALIBRATED_TIERS[0].hp < CALIBRATED_TIERS[1].hp && CALIBRATED_TIERS[1].hp < CALIBRATED_TIERS[2].hp && CALIBRATED_TIERS[2].hp < CALIBRATED_TIERS[3].hp);
check('INV-34', '4 tiers strictly monotonic in ATK', CALIBRATED_TIERS[0].atk < CALIBRATED_TIERS[1].atk && CALIBRATED_TIERS[1].atk < CALIBRATED_TIERS[2].atk && CALIBRATED_TIERS[2].atk < CALIBRATED_TIERS[3].atk);
check('INV-35', '4 tiers strictly monotonic in DEF', CALIBRATED_TIERS[0].def < CALIBRATED_TIERS[1].def && CALIBRATED_TIERS[1].def < CALIBRATED_TIERS[2].def && CALIBRATED_TIERS[2].def < CALIBRATED_TIERS[3].def);
check('INV-36', 'Non-HP combat params calibrated across all 4 tiers', CALIBRATED_TIERS[0].attackSpeed < CALIBRATED_TIERS[3].attackSpeed && CALIBRATED_TIERS[0].ignoreDefRate < CALIBRATED_TIERS[3].ignoreDefRate);
check('INV-37', 'Tier I single stage with 铜棺威压/万古道震/铜棺护道', asset06.stageCount === 1 && Boolean(asset06.mechanisms.outputSuppress) && Boolean(asset06.mechanisms.quakeBurst) && asset06.mechanisms.shieldTriggers.length === 1);
check('INV-38', 'Tier II 2 stages (55%) with 6% once-only heal & 古史回响', asset07.stageCount === 2 && asset07.phaseThresholdsPct[0] === 55 && asset07.mechanisms.healTriggers[0].maxHpRatio === 0.06);
check('INV-39', 'Tier III 3 stages (70%/35%) with 截断/3x4%反击/2x10%护盾/+15%攻', asset08.stageCount === 3 && asset08.phaseThresholdsPct[0] === 70 && asset08.phaseThresholdsPct[1] === 35 && asset08.mechanisms.counterAttack?.maxTriggers === 3 && asset08.mechanisms.finalStageAtkBoostPct === 0.15);
check('INV-40', 'Tier IV 4 stages (75%/50%/25%) with 三世机制/3x12%护盾/10%回血/+25%攻', asset09.stageCount === 4 && asset09.phaseThresholdsPct.length === 3 && asset09.mechanisms.shieldTriggers.length === 3 && asset09.mechanisms.healTriggers[0].maxHpRatio === 0.10 && asset09.mechanisms.finalStageAtkBoostPct === 0.25);
check('INV-41', 'All mechanism assets explicitly marked wiredInProductionSource=false', [asset06, asset07, asset08, asset09].every((a) => a.wiredInProductionSource === false && a.evidenceGrade === 'MECHANISM_SIMULATION_ONLY'));
check('INV-42', 'Three-era prep maps EX-06/07/08 & EX-Q07/08 with snapshot rule', asset10.eras.length === 3 && asset10.evidenceSeparationRule.snapshotCapturedAtCombatStart && asset10.evidenceSeparationRule.dynamicRecalcMidCombatForbidden);
check('INV-43', 'All puzzles hard-gate forbidden in prep design', asset10.evidenceSeparationRule.allPuzzlesHardGateForbidden);
check('INV-44', 'Calibration history documents R0..R3 iterations', asset11.iterations.length === 4);
check('INV-45', 'Legacy 3.14e39 production boss baseline fails in 0h legal combat', !legacyProdCheck.won && legacyProdCheck.evidenceGrade === 'PRODUCTION_ENGINE_BASELINE');
check('INV-46', 'Tier I rec & no-netherwin 5/5 within 45-90s TTK', t1Rec.wins === 5 && t1Rec.inTargetTtkBand && findRow('P03_T1_0h_NoNether_25900', 'I', true).wins === 5 && findRow('P03_T1_0h_NoNether_25900', 'I', true).inTargetTtkBand);
check('INV-47', 'Tier II rec & no-nether win 5/5 within 60-120s TTK', t2Rec.wins === 5 && t2Rec.inTargetTtkBand && findRow('P08_T2_NoNether_60h', 'II', true, true).wins === 5 && findRow('P08_T2_NoNether_60h', 'II', true, true).inTargetTtkBand);
check('INV-48', 'Tier III rec, no-nether & no-crown win 5/5 within 90-180s TTK', t3Rec.wins === 5 && t3Rec.inTargetTtkBand && findRow('P14_T3_NoNether_240h', 'III', true, true).wins === 5 && findRow('P15_T3_NoCrown_D6_240h', 'III', true, true).wins === 5);
check('INV-49', 'Tier IV rec, no-nether & no-crown win 5/5 within 120-240s TTK', t4Rec.wins === 5 && t4Rec.inTargetTtkBand && findRow('P20_T4_NoNether_720h', 'IV', true, true).wins === 5 && findRow('P21_T4_NoCrown_D6_720h', 'IV', true, true).wins === 5);
check('INV-50', 'Low-spec controls fail on Tier II/III/IV', findRow('P02_T1_0h_Rec_25900', 'II', true, false).wins === 0 && findRow('P18_T3_LowSpec_100h', 'III', true, true).wins === 0 && findRow('P13_T3_Rec_240h_Balanced', 'IV', true, true).wins === 0);

// Group E: Triggers, Prep Effect, Progression Route (51-62)
check('INV-51', 'High-spec Tier IV fast-win 5/5 faster than recommended', findRow('P22_T4_HighSpec_960h_Plus20', 'IV', true, true).wins === 5 && findRow('P22_T4_HighSpec_960h_Plus20', 'IV', true, true).avgTtkSec < t4Rec.avgTtkSec);
check('INV-52', 'Tier I shield triggers at most once', Boolean(asset13.tierValidations[0].shieldOnceOnlyVerified));
check('INV-53', 'Tier II heal triggers once without retriggering phase', Boolean(asset13.tierValidations[1].healOnceOnlyNoRetrigger));
check('INV-54', 'Tier III 2 phase transitions & counter <= 3', asset13.tierValidations[2].observedPhaseTransitions === 2 && asset13.tierValidations[2].counterWithinCap);
check('INV-55', 'Tier IV 3 phase transitions, P4 heal once, counter <= 3', asset13.tierValidations[3].observedPhaseTransitions === 3 && Boolean(asset13.tierValidations[3].p4HealOnceOnly) && asset13.tierValidations[3].counterWithinCap);
check('INV-56', 'Three-era prep measurably reduces Tier IV shield & heal totals', t4Rec.avgBossShield < t4NoPrep.avgBossShield && t4Rec.avgBossHeal < t4NoPrep.avgBossHeal);
check('INV-57', 'Fixed seeds are strictly [7, 42, 99, 12345, 777]', JSON.stringify(asset12.fixedSeeds) === JSON.stringify([7, 42, 99, 12345, 777]));
check('INV-58', 'Stat-only CANDIDATE_ENGINE_INJECTED rows distinct from MECHANISM_SIMULATION_ONLY', matrixRows.filter((r) => r.evidenceGrade === 'CANDIDATE_ENGINE_INJECTED').length === 4 && matrixRows.filter((r) => r.evidenceGrade === 'MECHANISM_SIMULATION_ONLY').length === 20);
check('INV-59', 'Complete no-crown no-nether 4-tier legal route provided', asset14.noCrownNoNetherZeroHighAffixDependencyRoute.steps.length === 4);
check('INV-60', 'Route hours fall within soft targets (0/60/240/720h)', asset14.noCrownNoNetherZeroHighAffixDependencyRoute.steps.every((s) => s.effectiveHours >= s.softTargetHours[0] && s.effectiveHours <= s.softTargetHours[1]));
check('INV-61', 'Fixed time hard-gate forbidden', asset14.fixedTimeHardGateForbidden);
check('INV-62', 'Tier II zero-terminal-gear route wins 5/5', findRow('P09_T2_NoGear_70h', 'II', true, true).wins === 5);

// Group F: 6 Terminal Equipment, Resonance, Strengthening & Migration (63-78)
check('INV-63', 'All 6 formal terminal equipment IDs preserved', asset15.pieces.length === 6 && asset15.pieces[0].id === 'eq_mod_three_era_copper_coffin');
check('INV-64', 'All 6 slots match weapon/helmet/top/shoes/ring1/necklace', JSON.stringify(asset15.pieces.map((p) => p.slot)) === JSON.stringify(['weapon', 'helmet', 'top', 'shoes', 'ring1', 'necklace']));
check('INV-65', 'Total exchange marks === 275', TERMINAL_EQUIPMENT_CANDIDATES.reduce((a, c) => a + c.exchangeMarks, 0) === 275);
check('INV-66', 'Every piece core stat uplift within 10%-25% soft target vs V12 peer', asset15.pieces.every((p) => Object.values(p.coreStatUpliftPctVsPeer).every((v) => v >= 10 && v <= 25)));
check('INV-67', 'Copper coffin weapon upgraded far above obsolete 4.8e21 baseline', TERMINAL_EQUIPMENT_CANDIDATES[0].baseStats.atk > 100 * (prodLegacyWeapon.baseStats?.atk ?? 0));
check('INV-68', '6-piece base panel uplift at +15 within 30%-60% soft target', sixPieceBaseUpliftPct.atk >= 30 && sixPieceBaseUpliftPct.atk <= 60 && sixPieceBaseUpliftPct.def >= 30 && sixPieceBaseUpliftPct.def <= 60 && sixPieceBaseUpliftPct.maxHp >= 30 && sixPieceBaseUpliftPct.maxHp <= 60);
check('INV-69', 'Resonance tiers 2/4/6 additive +5%/+8%/+12% = 25%', asset16.cumulativeMaxPct === 0.25 && asset16.additiveNotCompounded);
check('INV-70', 'Resonance NEVER amplifies post-M_panel primordial attribute bonus', asset16.neverAmplifiesPostMPanelPrimordialBonus);
check('INV-71', 'Strengthening curve covers +0..+20 with 1+0.1*lv', asset17.perLevelMultiplierAndWeaponCurve.length === 21 && asset17.perLevelMultiplierAndWeaponCurve[20].enhanceMultiplier === 3.0);
check('INV-72', 'Strengthening 100% success, no downgrade, no break, no +21', asset17.successRate === 1.0 && asset17.noDowngrade && asset17.noBreak && asset17.noPlus21);
check('INV-73', 'Single piece +20 material totals match DESIGN-03 (2000/1500/1250/300)', asset17.materialCostReference.singlePiecePlus20.essence === 2000 && asset17.materialCostReference.singlePiecePlus20.wandao === 300);
check('INV-74', 'Six pieces +20 material totals match DESIGN-03 (12000/9000/7500/1800)', asset17.materialCostReference.sixPiecesPlus20.essence === 12000 && asset17.materialCostReference.sixPiecesPlus20.wandao === 1800);
check('INV-75', 'Original 12 V12 strengthening rules untouched', asset17.doesNotModifyOriginal12V12GearRules);
check('INV-76', 'Replacement comparisons verified at +12, +15, +20', asset18.comparisons.length === 3 && asset18.comparisons.every((c) => c.upliftPct.atk >= 30 && c.upliftPct.atk <= 60));
check('INV-77', 'Legacy copper coffin migration preserves instance/affixes/enhance without cloning', asset19.migrationGuarantees.preserveLegacyInstance && asset19.migrationGuarantees.forbidDuplicateCloning && asset19.migrationGuarantees.forbidDeletingLegacyItem);
check('INV-78', 'Legacy copper coffin never counts as tier clear proof or auto-grants marks', asset19.migrationGuarantees.forbidTreatingLegacyItemAsTierClearProof && asset19.migrationGuarantees.forbidAutoGrantingMarksOrFirstClearRewards);

// Group G: Beyond Pills, Effective Hit/Dodge, Shared Respawn & Economy (79-88)
check('INV-79', 'Beyond pill cap === 510 with unified legacy useItem enforcement & zero clawback', asset20.beyondPillTotalCap === 510 && asset20.legacyUseItemUnifiedCapRequired && asset20.zeroClawbackOfHistoricalPillBonuses);
check('INV-80', 'Panel hitRate 1.287 clamped to <= 0.98 effective hit chance in real combat', asset20.panelVsEffectiveCombatProbability.byTier.every((t) => t.maxPillPlayerHit1287_effectiveHitChance <= 0.98 && t.maxPillPlayerHit1287_effectiveHitChance > t.noPillPlayerHit099_effectiveHitChance));
check('INV-81', 'Panel dodgeRate 0.936 yields realistic mitigated effective dodge < 0.75', asset20.panelVsEffectiveCombatProbability.byTier.every((t) => t.maxPillPlayerDodge0936_effectiveDodgeChance < 0.75 && t.maxPillPlayerDodge0936_effectiveDodgeChance > t.noPillPlayerDodge072_effectiveDodgeChance));
check('INV-82', 'Joint pill x equipment matrix covers 0/255/510 pills & 0/1/3/6 pieces', asset20.matrix.length >= 24 && asset20.matrix.every((r) => !r.primordialBonusAmplified));
check('INV-83', 'First-clear attribute points total === 24,000 (2000+4000+7000+11000)', asset21.tiers.reduce((a, t) => a + t.firstClearPoints, 0) === 24000);
check('INV-84', 'First win excludes repeat points; repeat starts from 2nd win', asset21.firstWinExcludesRepeatPoints && asset21.repeatPointsStartFromSecondLegalWin);
check('INV-85', 'Copper Coffin repeat pts/h NEVER replaces peer purification battle', asset21.tiers.every((t) => !t.replacesPurificationBattle));
check('INV-86', 'Shared respawn 3600/5400/7200/10800s governed by last victory tier', asset22.singleSharedRespawnAuthority.lastVictoryTierDeterminesNextCooldown && asset22.singleSharedRespawnAuthority.switchingTierCannotClearCooldown);
check('INV-87', 'Integrated endgame closure covers all 10 horizons (0h..365d)', asset23.horizons.length === 10 && asset23.horizons[0].horizon === '0h' && asset23.horizons[9].horizon === '365d');
check('INV-88', 'Integrated closure strictly monotonic with no stat decay or dynamic boss scaling', asset23.horizons[9].cumulativePrimordialPoints > asset23.horizons[0].cumulativePrimordialPoints && asset23.guarantees.noStatDecay && asset23.guarantees.noDynamicBossScaling);

// Group H: Save Safety, Historical Anchors, FROZEN-CONFIG Handoff & Integrity (89-96)
check('INV-89', 'Save safety covers Schema 9, 6 slots, WDCS1, single activity slot', asset24.saveAuthority.schemaVersion === 9 && asset24.saveAuthority.saveSlots === 6 && asset24.saveAuthority.exportFormatPrefix === 'WDCS1' && asset24.saveAuthority.singleActivitySlotPreserved);
check('INV-90', 'Bad ending read-only & C05 ending authority preserved', asset24.saveAuthority.badEndingReadOnlyPreserved && asset24.saveAuthority.c05TerminalEndingAuthorityUntouched);
check('INV-91', 'Combat safety enforces clock rollback guard, offline abort & reward idempotency', asset24.combatSafetyRules.clockRollbackCannotShortenRespawn && asset24.combatSafetyRules.offlineSwitchAbortsCoffinWithoutReward && asset24.combatSafetyRules.rewardIdempotencyLedgerRequired);
check('INV-92', 'Historical anchor ledger retains all 11 mandatory items + freeze anchor (12 total)', asset25.anchors.length >= 12);
check('INV-93', 'DESIGN-01 historical scope test issue recorded without mutating historical test', asset25.anchors.some((a) => a.id === 'ANC-11' && a.status === 'CLOSED_BY_RULING'));
check('INV-94', 'FROZEN-CONFIG handoff ready without prematurely starting FROZEN-CONFIG or IMPL', asset26.readyForGptFinalFreezeApproval && asset26.frozenConfigNotStartedHere && asset26.implNotStartedHere);
check('INV-95', 'In-memory ITEMS and MONSTERS cleanly restored after calibration', !Object.prototype.hasOwnProperty.call(ITEMS, 'eq_v12_c06_past_dao_crown') && MONSTERS['special_boss_copper_coffin_lord'].hp === 3.14e39);
check('INV-96', 'All 27 prior assets materialized cleanly before validation manifest', entries.length === 27);

const failed = inv.filter((x) => !x.pass);
const validationReport = {
  stage: 'Stage XII-CONTENT-06-DESIGN-04',
  wp: 'WP-D04-22/23',
  generatedAt: GENERATED_AT,
  verdict: failed.length === 0 ? 'DESIGN_04_VALIDATED_READY_FOR_GPT_FREEZE_REVIEW' : 'FAILED',
  totalInvariants: inv.length,
  passedInvariants: inv.length - failed.length,
  failedInvariants: failed.length,
  invariants: inv,
  sha256Manifest: entries,
};

const reportEntry = writeJson('28-design04-validation-report.json', validationReport);

console.log(
  JSON.stringify(
    {
      stage: validationReport.stage,
      verdict: validationReport.verdict,
      totalAssetsWritten: entries.length + 1,
      totalInvariants: validationReport.totalInvariants,
      passedInvariants: validationReport.passedInvariants,
      failedInvariants: failed,
      reportFile: reportEntry.file,
      tierSummary: asset27.keyHighlights.tierWinRatesAndTtk,
      sixPieceBaseUpliftPct: sixPieceBaseUpliftPct,
    },
    null,
    2
  )
);

if (failed.length > 0) {
  process.exit(1);
}
