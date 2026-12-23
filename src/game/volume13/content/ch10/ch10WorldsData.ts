/**
 * Stage XIII-CONTENT-10 PHASE_B (WP-06 ~ WP-14):
 * Authoritative Registry for Six Reconstructed Worlds (RW01..RW06),
 * Distinct World Mechanics, World Bosses (WB01..WB06) with Independent Mechanic Events,
 * and 6 Frozen World-Exclusive Techniques (strictly within the 36-technique budget).
 */
import type { V13Currencies } from '../../types';
import type { V13WorldId } from '../../domain/worldReconstruction/worldRegistry';
import { FROZEN_WORLD_STARTUP_COSTS } from './ch10PhaseA';

export interface Ch10WorldMechanicSpec {
  readonly worldId: V13WorldId;
  readonly mechanicId: string;
  readonly corePillars: readonly [string, string, string];
  readonly operationalActionLabel: string;
  readonly metricKey: string;
  readonly targetThreshold: number;
  readonly stabilizationEffect: string;
}

export interface Ch10WorldBossSpec {
  readonly bossId: 'WB01' | 'WB02' | 'WB03' | 'WB04' | 'WB05' | 'WB06';
  readonly worldId: V13WorldId;
  readonly name: string;
  readonly aliases: readonly string[];
  readonly mechanicId: string;
  readonly effectType: string;
  readonly triggerEvent: string;
  readonly requiredCounter: string;
  readonly targetTtkMinSec: 120;
  readonly targetTtkMaxSec: 300;
  readonly correctCounterTtkReductionSec: number;
  readonly wrongCounterPenaltySec: number;
}

export interface Ch10WorldExclusiveTechniqueSpec {
  readonly techniqueId: string;
  readonly worldId: V13WorldId;
  readonly displayName: string;
  readonly frozenRegistryName: string;
  readonly daoId: string;
  readonly tier: 'C4';
  readonly includedIn36FormalTechniques: true;
  readonly fullMasteryDaoOriginCost: number;
  readonly combatBonusPct: number;
}

export const CH10_WORLD_MECHANICS: readonly Ch10WorldMechanicSpec[] = Object.freeze([
  {
    worldId: 'RW01',
    mechanicId: 'MECH_RW01_SPIRIT_VEIN_REVIVAL',
    corePillars: ['灵脉修复', '大道复苏', '末法衰减'],
    operationalActionLabel: '重续灵脉与抑制末法衰减',
    metricKey: 'spiritVeinIntegrity',
    targetThreshold: 100,
    stabilizationEffect: '衰减系数归零，大道精华日产稳定达 180×WL',
  },
  {
    worldId: 'RW02',
    mechanicId: 'MECH_RW02_ETERNAL_NIGHT_ORDER',
    corePillars: ['永夜秩序', '虚无侵蚀', '稳定守护'],
    operationalActionLabel: '建立永夜灯塔抵御虚无侵蚀',
    metricKey: 'nightOrderStability',
    targetThreshold: 100,
    stabilizationEffect: '虚无侵蚀封锁，虚无精华日产稳定达 30×WL',
  },
  {
    worldId: 'RW03',
    mechanicId: 'MECH_RW03_REINCARNATION_CLOSURE',
    corePillars: ['轮回闭合', '岁月稳定', '因果修复'],
    operationalActionLabel: '闭合百世轮回环与校准岁月流速',
    metricKey: 'reincarnationLoopClosure',
    targetThreshold: 100,
    stabilizationEffect: '百世因果闭合，岁月结晶 20 + 因果碎片 20×WL',
  },
  {
    worldId: 'RW04',
    mechanicId: 'MECH_RW04_MYRIAD_LIFE_REVIVAL',
    corePillars: ['生命复苏', '众生秩序', '真我守护'],
    operationalActionLabel: '唤醒万灵火种与护持众生真我',
    metricKey: 'lifeRevivalIndex',
    targetThreshold: 100,
    stabilizationEffect: '众生真我共鸣，大道精华 100 + 真我印记 2×WL',
  },
  {
    worldId: 'RW05',
    mechanicId: 'MECH_RW05_DAO_SPACE_REBUILD',
    corePillars: ['空间重建', '规则恢复', '大道结构'],
    operationalActionLabel: '重构无道遗世空间骨架与规则锚',
    metricKey: 'daoStructureIntegrity',
    targetThreshold: 100,
    stabilizationEffect: '空间规则闭环，原初道源日产稳定达 8×WL',
  },
  {
    worldId: 'RW06',
    mechanicId: 'MECH_RW06_PRIMAL_EVOLUTION',
    corePillars: ['原初演化', '本源稳定', '独立世界生成'],
    operationalActionLabel: '驱动原初本源演化生成独立新界',
    metricKey: 'primalGenesisStability',
    targetThreshold: 100,
    stabilizationEffect: '独立新界成型，世界之心 1 + 超脱印记 1×WL',
  },
]);

export const CH10_WORLD_BOSSES: readonly Ch10WorldBossSpec[] = Object.freeze([
  {
    bossId: 'WB01',
    worldId: 'RW01',
    name: '末法终焉化身',
    aliases: ['boss_v13_wb01_dharma_end', 'WB01'],
    mechanicId: 'WBM_01_DHARMA_WITHER',
    effectType: 'MANA_AND_VEIN_DECAY',
    triggerEvent: 'EV_WB01_PHASE_SHIFT',
    requiredCounter: 'A01_ORDER_RESTORE',
    targetTtkMinSec: 120,
    targetTtkMaxSec: 300,
    correctCounterTtkReductionSec: 32,
    wrongCounterPenaltySec: 46,
  },
  {
    bossId: 'WB02',
    worldId: 'RW02',
    name: '永夜界主',
    aliases: ['boss_v13_wb02_eternal_night', 'WB02'],
    mechanicId: 'WBM_02_ABYSSAL_ECLIPSE',
    effectType: 'VOID_CORROSION_SHROUD',
    triggerEvent: 'EV_WB02_PHASE_SHIFT',
    requiredCounter: 'A04_SPACE_BEACON',
    targetTtkMinSec: 120,
    targetTtkMaxSec: 300,
    correctCounterTtkReductionSec: 28,
    wrongCounterPenaltySec: 44,
  },
  {
    bossId: 'WB03',
    worldId: 'RW03',
    name: '百世宿命之灵',
    aliases: ['boss_v13_wb03_hundred_lives', 'WB03'],
    mechanicId: 'WBM_03_FATE_LOOP_REWIND',
    effectType: 'CAUSAL_TIME_REWIND',
    triggerEvent: 'EV_WB03_PHASE_SHIFT',
    requiredCounter: 'A02_TIME_ANCHOR',
    targetTtkMinSec: 120,
    targetTtkMaxSec: 300,
    correctCounterTtkReductionSec: 35,
    wrongCounterPenaltySec: 50,
  },
  {
    bossId: 'WB04',
    worldId: 'RW04',
    name: '万灵寂灭化身',
    aliases: ['boss_v13_wb04_myriad_extinction', 'WB04'],
    mechanicId: 'WBM_04_SOUL_EXTINCTION_WAVE',
    effectType: 'LIFE_DRAIN_SUPPRESSION',
    triggerEvent: 'EV_WB04_PHASE_SHIFT',
    requiredCounter: 'A07_TRUESELF_AEGIS',
    targetTtkMinSec: 120,
    targetTtkMaxSec: 300,
    correctCounterTtkReductionSec: 30,
    wrongCounterPenaltySec: 48,
  },
  {
    bossId: 'WB05',
    worldId: 'RW05',
    name: '无道界灵',
    aliases: ['boss_v13_wb05_daoless_spirit', 'WB05'],
    mechanicId: 'WBM_05_NULL_LAW_COLLAPSE',
    effectType: 'RULE_NULLIFICATION',
    triggerEvent: 'EV_WB05_PHASE_SHIFT',
    requiredCounter: 'A06_ORIGIN_REWRITE',
    targetTtkMinSec: 120,
    targetTtkMaxSec: 300,
    correctCounterTtkReductionSec: 34,
    wrongCounterPenaltySec: 52,
  },
  {
    bossId: 'WB06',
    worldId: 'RW06',
    name: '原初失序化身',
    aliases: ['boss_v13_wb06_primal_disorder', 'WB06'],
    mechanicId: 'WBM_06_GENESIS_CHAOS_STORM',
    effectType: 'MULTI_LAW_DESYNC',
    triggerEvent: 'EV_WB06_PHASE_SHIFT',
    requiredCounter: 'SEVEN_AUTHORITY_HARMONY',
    targetTtkMinSec: 120,
    targetTtkMaxSec: 300,
    correctCounterTtkReductionSec: 38,
    wrongCounterPenaltySec: 56,
  },
]);

export const CH10_WORLD_EXCLUSIVE_TECHNIQUES: readonly Ch10WorldExclusiveTechniqueSpec[] = Object.freeze([
  { techniqueId: 'TECH-04', worldId: 'RW01', displayName: '末法长生诀', frozenRegistryName: '独断诸世经', daoId: 'DAO-01', tier: 'C4', includedIn36FormalTechniques: true, fullMasteryDaoOriginCost: 2400, combatBonusPct: 8 },
  { techniqueId: 'TECH-08', worldId: 'RW02', displayName: '永夜长明诀', frozenRegistryName: '永恒造化经', daoId: 'DAO-02', tier: 'C4', includedIn36FormalTechniques: true, fullMasteryDaoOriginCost: 2400, combatBonusPct: 8 },
  { techniqueId: 'TECH-12', worldId: 'RW03', displayName: '百世归一诀', frozenRegistryName: '寂灭超脱经', daoId: 'DAO-03', tier: 'C4', includedIn36FormalTechniques: true, fullMasteryDaoOriginCost: 2400, combatBonusPct: 8 },
  { techniqueId: 'TECH-16', worldId: 'RW04', displayName: '万灵复苏诀', frozenRegistryName: '永恒无岁经', daoId: 'DAO-04', tier: 'C4', includedIn36FormalTechniques: true, fullMasteryDaoOriginCost: 2400, combatBonusPct: 8 },
  { techniqueId: 'TECH-20', worldId: 'RW05', displayName: '无道归元诀', frozenRegistryName: '界外超脱经', daoId: 'DAO-05', tier: 'C4', includedIn36FormalTechniques: true, fullMasteryDaoOriginCost: 2400, combatBonusPct: 8 },
  { techniqueId: 'TECH-24', worldId: 'RW06', displayName: '原初演世经', frozenRegistryName: '无因永恒经', daoId: 'DAO-06', tier: 'C4', includedIn36FormalTechniques: true, fullMasteryDaoOriginCost: 2400, combatBonusPct: 10 },
]);

export function getWorldStartupCost(worldId: V13WorldId): Readonly<Partial<V13Currencies>> {
  return FROZEN_WORLD_STARTUP_COSTS[worldId];
}
