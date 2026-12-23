/**
 * Stage XIII-CONTENT-07 (WP-08 & WP-09):
 * Chapter 7「原初之地」Combat Data:
 * - 15 Regular Monsters: 9 normal + 4 trait + 2 elite + 0 rare = 15
 *   (Reconciles strictly with frozen 72/30/12/6 full-volume 120-monster budget:
 *    Ch1..Ch7 cumulative = 63 normal / 26 trait / 10 elite / 6 rare = 105,
 *    leaving exact 9 normal / 4 trait / 2 elite / 0 rare = 15 for Chapter 8.)
 * - 3 Regional Bosses: RB19 原初源海巨灵, RB20 葬世铜棺守灵, RB21 原初记忆聚合体
 *   (Strictly preserves frozen stable IDs; RB21 is a legal memory-echo projection, NEVER Nameless Patient's true body.)
 * - 1 Five-Phase Chapter Boss: CB07 原初残响 (stable frozen ID CB07, reconciled to V13_FROZEN_BOSSES)
 */

import type { V13Currencies } from '../../types';
import type { V13Ch7MapId } from './ch7ExplorationData';

export type V13Ch7MonsterTier = 'normal' | 'trait' | 'elite';

export interface V13Ch7MonsterDef {
  readonly monsterId: string;
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly tier: V13Ch7MonsterTier;
  readonly theme:
    | 'primordial_instability'
    | 'burial_echo'
    | 'memory_misalignment'
    | 'existence_dissipation';
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly targetTtkSec: readonly number[];
  readonly firstClearReward: Partial<V13Currencies>;
  readonly repeatReward: Partial<V13Currencies>;
  readonly summary: string;
}

export interface V13Ch7BossPhaseDef {
  readonly phaseIndex: 1 | 2 | 3 | 4 | 5;
  readonly phaseId: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
  readonly name: string;
  readonly hpThresholdEndRatio: number;
  readonly hpShare: number;
  readonly dmgTakenMult: number;
  readonly bossAtkMult: number;
  readonly counterAuthorityId: string;
  readonly uncounteredDamageReduction: number;
  readonly wrongCounterPenaltyMult: number;
  readonly description: string;
}

export interface V13Ch7BossDef {
  readonly bossId: 'RB19' | 'RB20' | 'RB21' | 'CB07';
  readonly frozenStableId: 'RB19' | 'RB20' | 'RB21' | 'CB07';
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly kind: 'regional_boss' | 'chapter_boss';
  readonly requiredStage: 'T08' | 'T09';
  readonly requiredNodeId: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly targetTtkSec: readonly number[];
  readonly phases: readonly V13Ch7BossPhaseDef[];
  readonly firstClearReward: Partial<V13Currencies>;
  readonly isCanonEntityBody: false;
  readonly summary: string;
}

export const CH7_APS_MIN_INTERVAL_SEC = 0.35 as const;
export const CH7_MAX_COMBAT_TICKS = 3600 as const;

/**
 * 15 Regular Monsters (9 normal / 4 trait / 2 elite / 0 rare).
 * Calibrated against real T08/T09 normalized host combat panels (real V12 panel -> monotonic V13 normalization).
 */
export const CH7_REGULAR_MONSTERS: readonly V13Ch7MonsterDef[] = Object.freeze([
  // XIII-25 (4: 2 normal, 1 trait, 1 elite)
  Object.freeze({ monsterId: 'CH7_M01', mapId: 'XIII-25', name: '原初浮沫灵', tier: 'normal', theme: 'primordial_instability', hp: 1_950_000, atk: 12_800, def: 4_800, attackIntervalSec: 1.4, targetTtkSec: [3, 12], firstClearReward: { dao_origin: 35, primal_source: 1 }, repeatReward: { dao_origin: 12 }, summary: '原初物质潮汐凝结的不稳定浮沫体。' }),
  Object.freeze({ monsterId: 'CH7_M02', mapId: 'XIII-25', name: '相变晶格兽', tier: 'normal', theme: 'primordial_instability', hp: 2_150_000, atk: 13_400, def: 5_100, attackIntervalSec: 1.35, targetTtkSec: [3, 12], firstClearReward: { dao_origin: 35, primal_source: 1 }, repeatReward: { dao_origin: 12 }, summary: '在存在基质断层游走的晶格畸变体。' }),
  Object.freeze({ monsterId: 'CH7_M03', mapId: 'XIII-25', name: '源海熵潮体', tier: 'trait', theme: 'primordial_instability', hp: 3_600_000, atk: 16_200, def: 6_400, attackIntervalSec: 1.25, targetTtkSec: [8, 22], firstClearReward: { dao_origin: 50, primal_source: 2 }, repeatReward: { dao_origin: 16 }, summary: '携带周期性原初熵震的特性源海体。' }),
  Object.freeze({ monsterId: 'CH7_M04', mapId: 'XIII-25', name: '胎膜裂浪统领', tier: 'elite', theme: 'primordial_instability', hp: 6_200_000, atk: 20_500, def: 8_200, attackIntervalSec: 1.2, targetTtkSec: [16, 40], firstClearReward: { dao_origin: 75, primal_source: 3, void_essence: 4 }, repeatReward: { dao_origin: 22 }, summary: '镇守万界胎膜浅层的精英原初巨兽。' }),

  // XIII-26 (4: 3 normal, 1 trait)
  Object.freeze({ monsterId: 'CH7_M05', mapId: 'XIII-26', name: '葬世残响傀', tier: 'normal', theme: 'burial_echo', hp: 2_300_000, atk: 14_000, def: 5_400, attackIntervalSec: 1.35, targetTtkSec: [3, 12], firstClearReward: { dao_origin: 38, primal_source: 1 }, repeatReward: { dao_origin: 12 }, summary: '受葬世残响驱动的青铜石傀。' }),
  Object.freeze({ monsterId: 'CH7_M06', mapId: 'XIII-26', name: '伪声惑影', tier: 'normal', theme: 'burial_echo', hp: 2_450_000, atk: 14_600, def: 5_600, attackIntervalSec: 1.3, targetTtkSec: [3, 12], firstClearReward: { dao_origin: 38, primal_source: 1 }, repeatReward: { dao_origin: 12 }, summary: '模仿旧纪元回声扰乱心神的虚影。' }),
  Object.freeze({ monsterId: 'CH7_M07', mapId: 'XIII-26', name: '铜纹剥蚀灵', tier: 'normal', theme: 'burial_echo', hp: 2_600_000, atk: 15_200, def: 5_900, attackIntervalSec: 1.3, targetTtkSec: [3, 12], firstClearReward: { dao_origin: 40, primal_source: 1 }, repeatReward: { dao_origin: 12 }, summary: '沿铜棺拖痕滋生的残纹灵体。' }),
  Object.freeze({ monsterId: 'CH7_M08', mapId: 'XIII-26', name: '纪元坟冢守卫', tier: 'trait', theme: 'burial_echo', hp: 4_100_000, atk: 17_800, def: 7_000, attackIntervalSec: 1.2, targetTtkSec: [8, 22], firstClearReward: { dao_origin: 55, primal_source: 2 }, repeatReward: { dao_origin: 16 }, summary: '拥有葬世回声护盾的特性守卫。' }),

  // XIII-27 (4: 2 normal, 1 trait, 1 elite)
  Object.freeze({ monsterId: 'CH7_M09', mapId: 'XIII-27', name: '错位记忆片', tier: 'normal', theme: 'memory_misalignment', hp: 2_750_000, atk: 15_800, def: 6_200, attackIntervalSec: 1.3, targetTtkSec: [3, 12], firstClearReward: { dao_origin: 42, primal_source: 1 }, repeatReward: { dao_origin: 14 }, summary: '旧居外围漂浮的无主错位记忆碎片。' }),
  Object.freeze({ monsterId: 'CH7_M10', mapId: 'XIII-27', name: '孤灯残影卫', tier: 'normal', theme: 'memory_misalignment', hp: 2_900_000, atk: 16_400, def: 6_400, attackIntervalSec: 1.25, targetTtkSec: [3, 12], firstClearReward: { dao_origin: 42, primal_source: 1 }, repeatReward: { dao_origin: 14 }, summary: '在旧居走廊徘徊的记忆防卫投影。' }),
  Object.freeze({ monsterId: 'CH7_M11', mapId: 'XIII-27', name: '沙漏逆流影', tier: 'trait', theme: 'memory_misalignment', hp: 4_500_000, atk: 18_800, def: 7_500, attackIntervalSec: 1.2, targetTtkSec: [8, 24], firstClearReward: { dao_origin: 60, primal_source: 2 }, repeatReward: { dao_origin: 18 }, summary: '会短暂错位攻防节律的特性记忆体。' }),
  Object.freeze({ monsterId: 'CH7_M12', mapId: 'XIII-27', name: '消散回廊执律影', tier: 'elite', theme: 'existence_dissipation', hp: 7_200_000, atk: 22_800, def: 9_000, attackIntervalSec: 1.15, targetTtkSec: [18, 42], firstClearReward: { dao_origin: 85, primal_source: 3, void_essence: 4 }, repeatReward: { dao_origin: 24 }, summary: '由失衡记忆聚拢而成的精英守御投影。' }),

  // XIII-28 (3: 2 normal, 1 trait)
  Object.freeze({ monsterId: 'CH7_M13', mapId: 'XIII-28', name: '初生光痕灵', tier: 'normal', theme: 'existence_dissipation', hp: 3_300_000, atk: 18_200, def: 7_200, attackIntervalSec: 1.25, targetTtkSec: [3, 14], firstClearReward: { dao_origin: 48, primal_source: 2 }, repeatReward: { dao_origin: 15 }, summary: '在起始光廊凝成的法则微灵。' }),
  Object.freeze({ monsterId: 'CH7_M14', mapId: 'XIII-28', name: '无名消散体', tier: 'normal', theme: 'existence_dissipation', hp: 3_500_000, atk: 19_000, def: 7_600, attackIntervalSec: 1.2, targetTtkSec: [3, 14], firstClearReward: { dao_origin: 48, primal_source: 2 }, repeatReward: { dao_origin: 15 }, summary: '不断于存在与消散间震荡的原初体。' }),
  Object.freeze({ monsterId: 'CH7_M15', mapId: 'XIII-28', name: '奇点归源卫', tier: 'trait', theme: 'existence_dissipation', hp: 5_400_000, atk: 21_500, def: 8_600, attackIntervalSec: 1.15, targetTtkSec: [10, 26], firstClearReward: { dao_origin: 68, primal_source: 3 }, repeatReward: { dao_origin: 20 }, summary: '拱卫原初残响终战殿的特性归源卫。' }),
]);

export const CH7_MONSTER_MAP: Readonly<Record<string, V13Ch7MonsterDef>> = Object.freeze(
  Object.fromEntries(CH7_REGULAR_MONSTERS.map((m) => [m.monsterId, m]))
);

export const CH7_BOSSES: readonly V13Ch7BossDef[] = Object.freeze([
  Object.freeze({
    bossId: 'RB19',
    frozenStableId: 'RB19',
    mapId: 'XIII-25',
    name: '原初源海巨灵',
    kind: 'regional_boss',
    requiredStage: 'T08',
    requiredNodeId: 'CH7_N15',
    hp: 19_500_000,
    atk: 31_000,
    def: 11_500,
    attackIntervalSec: 1.25,
    targetTtkSec: [25, 75],
    phases: Object.freeze([
      Object.freeze({ phaseIndex: 1, phaseId: 'P1', name: '源海涌动', hpThresholdEndRatio: 0.5, hpShare: 0.5, dmgTakenMult: 1.0, bossAtkMult: 1.0, counterAuthorityId: 'AUTH-01', uncounteredDamageReduction: 0.35, wrongCounterPenaltyMult: 1.25, description: '原初物质高能涌动，以时序权能稳住相变节律。' }),
      Object.freeze({ phaseIndex: 2, phaseId: 'P2', name: '母核镇海', hpThresholdEndRatio: 0.0, hpShare: 0.5, dmgTakenMult: 0.92, bossAtkMult: 1.18, counterAuthorityId: 'AUTH-05', uncounteredDamageReduction: 0.4, wrongCounterPenaltyMult: 1.3, description: '源海母核震荡，以离世权能隔离原初潮压。' }),
    ]),
    firstClearReward: Object.freeze({ dao_origin: 260, primal_source: 12, world_heart: 1 }),
    isCanonEntityBody: false,
    summary: 'XIII-25 区域 Boss：首胜合法产出 1 枚世界之心（XIII-25~27 冻结 3 枚之一）。',
  }),
  Object.freeze({
    bossId: 'RB20',
    frozenStableId: 'RB20',
    mapId: 'XIII-26',
    name: '葬世铜棺守灵',
    kind: 'regional_boss',
    requiredStage: 'T08',
    requiredNodeId: 'CH7_N31',
    hp: 21_500_000,
    atk: 33_500,
    def: 12_500,
    attackIntervalSec: 1.2,
    targetTtkSec: [25, 75],
    phases: Object.freeze([
      Object.freeze({ phaseIndex: 1, phaseId: 'P1', name: '葬世回声壁', hpThresholdEndRatio: 0.5, hpShare: 0.5, dmgTakenMult: 0.96, bossAtkMult: 1.05, counterAuthorityId: 'AUTH-02', uncounteredDamageReduction: 0.38, wrongCounterPenaltyMult: 1.28, description: '以因果权能斩断虚假回声护壁。' }),
      Object.freeze({ phaseIndex: 2, phaseId: 'P2', name: '青铜镇棺印', hpThresholdEndRatio: 0.0, hpShare: 0.5, dmgTakenMult: 0.9, bossAtkMult: 1.22, counterAuthorityId: 'AUTH-04', uncounteredDamageReduction: 0.42, wrongCounterPenaltyMult: 1.32, description: '以破命权能瓦解守灵镇印，绝不触及铜棺之主本体。' }),
    ]),
    firstClearReward: Object.freeze({ dao_origin: 280, primal_source: 14, world_heart: 1 }),
    isCanonEntityBody: false,
    summary: 'XIII-26 区域 Boss：首胜合法产出 1 枚世界之心（XIII-25~27 冻结 3 枚之一）。',
  }),
  Object.freeze({
    bossId: 'RB21',
    frozenStableId: 'RB21',
    mapId: 'XIII-27',
    name: '原初记忆聚合体',
    kind: 'regional_boss',
    requiredStage: 'T08',
    requiredNodeId: 'CH7_N46',
    hp: 23_500_000,
    atk: 35_500,
    def: 13_200,
    attackIntervalSec: 1.18,
    targetTtkSec: [25, 75],
    phases: Object.freeze([
      Object.freeze({ phaseIndex: 1, phaseId: 'P1', name: '错位记忆潮', hpThresholdEndRatio: 0.5, hpShare: 0.5, dmgTakenMult: 0.95, bossAtkMult: 1.08, counterAuthorityId: 'AUTH-03', uncounteredDamageReduction: 0.38, wrongCounterPenaltyMult: 1.28, description: '以轮回权能理顺错位记忆潮汐。' }),
      Object.freeze({ phaseIndex: 2, phaseId: 'P2', name: '消散守御影', hpThresholdEndRatio: 0.0, hpShare: 0.5, dmgTakenMult: 0.88, bossAtkMult: 1.24, counterAuthorityId: 'AUTH-07', uncounteredDamageReduction: 0.44, wrongCounterPenaltyMult: 1.35, description: '以归真权能安抚记忆聚合体（绝非无名病者本体）。' }),
    ]),
    firstClearReward: Object.freeze({ dao_origin: 300, primal_source: 15, world_heart: 1 }),
    isCanonEntityBody: false,
    summary: 'XIII-27 区域 Boss（合法守御投影，非无名病者本体）：首胜合法产出 1 枚世界之心（XIII-25~27 冻结 3 枚之一）。',
  }),
  Object.freeze({
    bossId: 'CB07',
    frozenStableId: 'CB07',
    mapId: 'XIII-28',
    name: '原初残响',
    kind: 'chapter_boss',
    requiredStage: 'T09',
    requiredNodeId: 'CH7_N60',
    hp: 76_000_000,
    atk: 46_000,
    def: 17_500,
    attackIntervalSec: 1.1,
    targetTtkSec: [90, 240],
    phases: Object.freeze([
      Object.freeze({ phaseIndex: 1, phaseId: 'P1', name: '原初显化', hpThresholdEndRatio: 0.8, hpShare: 0.2, dmgTakenMult: 1.0, bossAtkMult: 1.0, counterAuthorityId: 'AUTH-01', uncounteredDamageReduction: 0.42, wrongCounterPenaltyMult: 1.35, description: '原初残响显化万象初态，以时序权能校准初生节律。' }),
      Object.freeze({ phaseIndex: 2, phaseId: 'P2', name: '万象初生', hpThresholdEndRatio: 0.6, hpShare: 0.2, dmgTakenMult: 0.94, bossAtkMult: 1.12, counterAuthorityId: 'AUTH-02', uncounteredDamageReduction: 0.45, wrongCounterPenaltyMult: 1.38, description: '万象因果初生共振，以因果权能截断衍生反噬。' }),
      Object.freeze({ phaseIndex: 3, phaseId: 'P3', name: '诸世归源', hpThresholdEndRatio: 0.4, hpShare: 0.2, dmgTakenMult: 0.9, bossAtkMult: 1.22, counterAuthorityId: 'AUTH-05', uncounteredDamageReduction: 0.48, wrongCounterPenaltyMult: 1.42, description: '诸世回流奇点，以离世权能稳固自身独立界域。' }),
      Object.freeze({ phaseIndex: 4, phaseId: 'P4', name: '无相无名', hpThresholdEndRatio: 0.2, hpShare: 0.2, dmgTakenMult: 0.85, bossAtkMult: 1.32, counterAuthorityId: 'AUTH-06', uncounteredDamageReduction: 0.5, wrongCounterPenaltyMult: 1.48, description: '无相消散领域展开，以寂灭权能（A1合法获得）寂止虚妄干扰。' }),
      Object.freeze({ phaseIndex: 5, phaseId: 'P5', name: '原初归一', hpThresholdEndRatio: 0.0, hpShare: 0.2, dmgTakenMult: 0.82, bossAtkMult: 1.42, counterAuthorityId: 'AUTH-07', uncounteredDamageReduction: 0.52, wrongCounterPenaltyMult: 1.52, description: '原初归一终段爆发，以归真权能（A2合法获得）照见唯一真源。' }),
    ]),
    firstClearReward: Object.freeze({ dao_origin: 480, primal_source: 24, world_heart: 2, transcend_mark: 4 }),
    isCanonEntityBody: false,
    summary: 'XIII-28 五阶段章节 Boss（保留冻结稳定ID CB07，对账四段数值骨架与五段叙事机制）；首次挑战仅需合法 T09 玩家，不要求 T10 或七权全 A4。',
  }),
]);

export const CH7_BOSS_MAP: Readonly<Record<'RB19' | 'RB20' | 'RB21' | 'CB07', V13Ch7BossDef>> = Object.freeze(
  Object.fromEntries(CH7_BOSSES.map((b) => [b.bossId, b])) as Record<'RB19' | 'RB20' | 'RB21' | 'CB07', V13Ch7BossDef>
);
