/**
 * Stage XIII-CONTENT-04 (WP-09..WP-10): Chapter 4「大道尽头」Combat Roster & 4-Phase CB04
 * - 15 Regular Monsters (9 normal / 4 trait / 1 elite / 1 rare -> Ch1..Ch4 cumulative 60/120, aligned with 72/30/12/6 budget)
 * - 3 Regional Bosses: RB10 (XIII-13), RB11 (XIII-14), RB12 (XIII-15) — 3 phases each, standard T04 TTK 35-55s (target 25-75s)
 * - 1 Chapter Boss: CB04「大道尽头执律者」(XIII-16) — 4 phases:
 *   * P1 万道归流 (100%->75%)
 *   * P2 融合崩解 (75%->50%)
 *   * P3 无道封锁 (50%->25%, bounded transient Dao suppression; counterable without requiring AUTH-01 A4 beforehand)
 *   * P4 终焉问律 (25%->0%, standard T04 TTK 110-150s, target 90-240s)
 */

import type { V13PermissionLevel } from '../../types';
import type { V13Ch4MapId } from './ch4ExplorationData';

export type V13Ch4MonsterTier = 'normal' | 'trait' | 'elite' | 'rare';

export interface V13Ch4MonsterDef {
  readonly monsterId: string;
  readonly mapId: V13Ch4MapId;
  readonly name: string;
  readonly tier: V13Ch4MonsterTier;
  readonly tierLabel: '普通' | '特性' | '精英' | '稀有';
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly mechanicTag: string;
  readonly rewardDaoOrigin: number;
  readonly rewardVoidEssence: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch4BossPhaseDef {
  readonly phaseId: 'P1' | 'P2' | 'P3' | 'P4';
  readonly name: string;
  readonly triggerHpRatio: number;
  readonly atkMult: number;
  readonly defMult: number;
  readonly damageTakenMult: number;
  readonly mechanicTag: string;
  readonly transientDaoSuppression?: boolean;
  readonly healPulseRatio?: number;
}

export interface V13Ch4BossDef {
  readonly bossId: 'RB10' | 'RB11' | 'RB12' | 'CB04';
  readonly mapId: V13Ch4MapId;
  readonly name: string;
  readonly isChapterBoss: boolean;
  readonly requiredPermission: V13PermissionLevel;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly phases: readonly V13Ch4BossPhaseDef[];
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearVoidEssence: number;
  readonly firstClearDaoExp: string;
  readonly requiresUnopenedAuthority: false;
}

export const CH4_APS_MIN_INTERVAL_SEC = 0.35 as const;
export const CH4_MAX_COMBAT_TICKS = 900 as const;

export const CH4_MONSTERS: readonly V13Ch4MonsterDef[] = Object.freeze([
  // XIII-13 (4: 3 normal, 1 trait)
  { monsterId: 'CH4_M01', mapId: 'XIII-13', name: '源海道灵', tier: 'normal', tierLabel: '普通', hp: 72000, atk: 3200, def: 2100, attackIntervalSec: 1.5, mechanicTag: 'dao_ripple', rewardDaoOrigin: 6, rewardVoidEssence: 1, rewardDaoExp: '360000' },
  { monsterId: 'CH4_M02', mapId: 'XIII-13', name: '九脉潮傀', tier: 'normal', tierLabel: '普通', hp: 78000, atk: 3320, def: 2220, attackIntervalSec: 1.55, mechanicTag: 'nine_vein_shell', rewardDaoOrigin: 6, rewardVoidEssence: 1, rewardDaoExp: '380000' },
  { monsterId: 'CH4_M03', mapId: 'XIII-13', name: '原初礁影', tier: 'normal', tierLabel: '普通', hp: 82000, atk: 3420, def: 2280, attackIntervalSec: 1.48, mechanicTag: 'reef_slash', rewardDaoOrigin: 6, rewardVoidEssence: 1, rewardDaoExp: '390000' },
  { monsterId: 'CH4_M04', mapId: 'XIII-13', name: '生死双纹兽', tier: 'trait', tierLabel: '特性', hp: 108000, atk: 3680, def: 2450, attackIntervalSec: 1.45, mechanicTag: 'life_death_pulse', rewardDaoOrigin: 9, rewardVoidEssence: 1, rewardDaoExp: '480000' },

  // XIII-14 (4: 2 normal, 1 trait, 1 elite)
  { monsterId: 'CH4_M05', mapId: 'XIII-14', name: '天阶融纹卫', tier: 'normal', tierLabel: '普通', hp: 88000, atk: 3500, def: 2350, attackIntervalSec: 1.48, mechanicTag: 'fusion_guard', rewardDaoOrigin: 7, rewardVoidEssence: 1, rewardDaoExp: '410000' },
  { monsterId: 'CH4_M06', mapId: 'XIII-14', name: '万象星傀', tier: 'normal', tierLabel: '普通', hp: 92000, atk: 3580, def: 2420, attackIntervalSec: 1.5, mechanicTag: 'star_refract', rewardDaoOrigin: 7, rewardVoidEssence: 1, rewardDaoExp: '420000' },
  { monsterId: 'CH4_M07', mapId: 'XIII-14', name: '双道叠影灵', tier: 'trait', tierLabel: '特性', hp: 118000, atk: 3820, def: 2580, attackIntervalSec: 1.42, mechanicTag: 'dual_dao_shield', rewardDaoOrigin: 10, rewardVoidEssence: 2, rewardDaoExp: '520000' },
  { monsterId: 'CH4_M08', mapId: 'XIII-14', name: '三千天柱督军', tier: 'elite', tierLabel: '精英', hp: 148000, atk: 4050, def: 2780, attackIntervalSec: 1.38, mechanicTag: 'pillar_resonance', rewardDaoOrigin: 13, rewardVoidEssence: 2, rewardDaoExp: '640000' },

  // XIII-15 (4: 2 normal, 2 trait)
  { monsterId: 'CH4_M09', mapId: 'XIII-15', name: '无道灰灵', tier: 'normal', tierLabel: '普通', hp: 96000, atk: 3680, def: 2500, attackIntervalSec: 1.46, mechanicTag: 'suppression_dust', rewardDaoOrigin: 8, rewardVoidEssence: 1, rewardDaoExp: '450000' },
  { monsterId: 'CH4_M10', mapId: 'XIII-15', name: '断纹行者', tier: 'normal', tierLabel: '普通', hp: 100000, atk: 3750, def: 2560, attackIntervalSec: 1.48, mechanicTag: 'broken_glyph', rewardDaoOrigin: 8, rewardVoidEssence: 1, rewardDaoExp: '460000' },
  { monsterId: 'CH4_M11', mapId: 'XIII-15', name: '寂域压制体', tier: 'trait', tierLabel: '特性', hp: 126000, atk: 3920, def: 2680, attackIntervalSec: 1.4, mechanicTag: 'bounded_suppress_aura', rewardDaoOrigin: 11, rewardVoidEssence: 2, rewardDaoExp: '560000' },
  { monsterId: 'CH4_M12', mapId: 'XIII-15', name: '虚无蚀纹兽', tier: 'trait', tierLabel: '特性', hp: 132000, atk: 3980, def: 2720, attackIntervalSec: 1.4, mechanicTag: 'void_erosion', rewardDaoOrigin: 11, rewardVoidEssence: 2, rewardDaoExp: '580000' },

  // XIII-16 (3: 2 normal, 1 rare)
  { monsterId: 'CH4_M13', mapId: 'XIII-16', name: '终焉律令卫', tier: 'normal', tierLabel: '普通', hp: 108000, atk: 3860, def: 2650, attackIntervalSec: 1.44, mechanicTag: 'law_strike', rewardDaoOrigin: 9, rewardVoidEssence: 2, rewardDaoExp: '500000' },
  { monsterId: 'CH4_M14', mapId: 'XIII-16', name: '衰变道影', tier: 'normal', tierLabel: '普通', hp: 112000, atk: 3920, def: 2700, attackIntervalSec: 1.44, mechanicTag: 'decay_wave', rewardDaoOrigin: 9, rewardVoidEssence: 2, rewardDaoExp: '520000' },
  { monsterId: 'CH4_M15', mapId: 'XIII-16', name: '万道终焉巡游者', tier: 'rare', tierLabel: '稀有', hp: 165000, atk: 4200, def: 2920, attackIntervalSec: 1.35, mechanicTag: 'rare_end_prism', rewardDaoOrigin: 16, rewardVoidEssence: 3, rewardDaoExp: '780000' },
]);

const CH4_BOSS_LIST: V13Ch4BossDef[] = [
  {
    bossId: 'RB10',
    mapId: 'XIII-13',
    name: '万道潮主',
    isChapterBoss: false,
    requiredPermission: 'Q6',
    hp: 560000,
    atk: 3100,
    def: 2500,
    attackIntervalSec: 1.42,
    phases: Object.freeze([
      { phaseId: 'P1', name: '九脉起潮', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 1.0, mechanicTag: 'rb10_p1_tide' },
      { phaseId: 'P2', name: '源流合击', triggerHpRatio: 0.65, atkMult: 1.08, defMult: 1.05, damageTakenMult: 0.95, mechanicTag: 'rb10_p2_surge' },
      { phaseId: 'P3', name: '海心镇压', triggerHpRatio: 0.3, atkMult: 1.15, defMult: 1.08, damageTakenMult: 0.92, mechanicTag: 'rb10_p3_core' },
    ]),
    firstClearDaoOrigin: 70,
    firstClearPrimalSource: 4,
    firstClearVoidEssence: 6,
    firstClearDaoExp: '4800000',
    requiresUnopenedAuthority: false,
  },
  {
    bossId: 'RB11',
    mapId: 'XIII-14',
    name: '三千道尊影',
    isChapterBoss: false,
    requiredPermission: 'Q6',
    hp: 640000,
    atk: 3250,
    def: 2620,
    attackIntervalSec: 1.38,
    phases: Object.freeze([
      { phaseId: 'P1', name: '万象列阵', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 1.0, mechanicTag: 'rb11_p1_array' },
      { phaseId: 'P2', name: '双道折光', triggerHpRatio: 0.65, atkMult: 1.1, defMult: 1.06, damageTakenMult: 0.94, mechanicTag: 'rb11_p2_refract', healPulseRatio: 0.025 },
      { phaseId: 'P3', name: '天穹道威', triggerHpRatio: 0.3, atkMult: 1.16, defMult: 1.1, damageTakenMult: 0.91, mechanicTag: 'rb11_p3_zenith' },
    ]),
    firstClearDaoOrigin: 75,
    firstClearPrimalSource: 4,
    firstClearVoidEssence: 7,
    firstClearDaoExp: '5400000',
    requiresUnopenedAuthority: false,
  },
  {
    bossId: 'RB12',
    mapId: 'XIII-15',
    name: '无道寂主',
    isChapterBoss: false,
    requiredPermission: 'Q6',
    hp: 690000,
    atk: 3350,
    def: 2720,
    attackIntervalSec: 1.36,
    phases: Object.freeze([
      { phaseId: 'P1', name: '无道初临', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 0.98, mechanicTag: 'rb12_p1_void_field', transientDaoSuppression: true },
      { phaseId: 'P2', name: '断纹静默', triggerHpRatio: 0.65, atkMult: 1.1, defMult: 1.06, damageTakenMult: 0.94, mechanicTag: 'rb12_p2_silence', transientDaoSuppression: true },
      { phaseId: 'P3', name: '寂域终压', triggerHpRatio: 0.3, atkMult: 1.18, defMult: 1.1, damageTakenMult: 0.9, mechanicTag: 'rb12_p3_collapse', transientDaoSuppression: true },
    ]),
    firstClearDaoOrigin: 80,
    firstClearPrimalSource: 5,
    firstClearVoidEssence: 8,
    firstClearDaoExp: '6000000',
    requiresUnopenedAuthority: false,
  },
  {
    bossId: 'CB04',
    mapId: 'XIII-16',
    name: '大道尽头执律者',
    isChapterBoss: true,
    requiredPermission: 'Q7',
    hp: 1850000,
    atk: 3150,
    def: 2750,
    attackIntervalSec: 1.35,
    phases: Object.freeze([
      { phaseId: 'P1', name: '万道归流', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 1.0, mechanicTag: 'cb04_p1_myriad_flow' },
      { phaseId: 'P2', name: '融合崩解', triggerHpRatio: 0.75, atkMult: 1.08, defMult: 1.05, damageTakenMult: 0.94, mechanicTag: 'cb04_p2_fusion_shatter', healPulseRatio: 0.03 },
      { phaseId: 'P3', name: '无道封锁', triggerHpRatio: 0.5, atkMult: 1.14, defMult: 1.08, damageTakenMult: 0.9, mechanicTag: 'cb04_p3_dao_seal', transientDaoSuppression: true },
      { phaseId: 'P4', name: '终焉问律', triggerHpRatio: 0.25, atkMult: 1.2, defMult: 1.1, damageTakenMult: 0.92, mechanicTag: 'cb04_p4_final_law', healPulseRatio: 0.025 },
    ]),
    firstClearDaoOrigin: 120,
    firstClearPrimalSource: 6,
    firstClearVoidEssence: 12,
    firstClearDaoExp: '8500000',
    requiresUnopenedAuthority: false,
  },
];

export const CH4_BOSSES: readonly V13Ch4BossDef[] = Object.freeze(CH4_BOSS_LIST);

export const CH4_MONSTER_MAP = Object.freeze(Object.fromEntries(CH4_MONSTERS.map((m) => [m.monsterId, m])));
export const CH4_BOSS_MAP: Readonly<Record<V13Ch4BossDef['bossId'], V13Ch4BossDef>> = Object.freeze(
  Object.fromEntries(CH4_BOSSES.map((b) => [b.bossId, b])) as Record<V13Ch4BossDef['bossId'], V13Ch4BossDef>
);
