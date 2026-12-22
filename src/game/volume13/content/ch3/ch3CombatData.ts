/**
 * Stage XIII-CONTENT-03 (WP-01..WP-08): Chapter 3「诸世因果」Combat Data
 * - 15 Normal Monsters across XIII-09..XIII-12:
 *   9 normal / 4 elite / 1 rare / 1 special (reconciles cleanly with frozen 72/30/12/6 budget;
 *   Ch1+Ch2 = 18/8/2/2 -> Ch1+Ch2+Ch3 = 27/12/3/3 = 45/120).
 * - 3 Regional Bosses: RB07 (XIII-09), RB08 (XIII-10), RB09 (XIII-11) — 3 phases each.
 * - 1 Chapter Boss: CB03「因果执掌者」(XIII-12) — 4 phases:
 *   P1 万因缠身 (100%->75%), P2 宿命交织 (75%->50%), P3 因果逆转 (50%->25%, combat transient-only!),
 *   P4 命由己定 (25%->0%, beatable in T02 without T03/T04 or unopened authorities).
 */

import type { V13PermissionLevel } from '../../types';
import type { V13Ch3MapId } from './ch3ExplorationData';

export type V13Ch3MonsterTier = 'normal' | 'elite' | 'rare' | 'special';

export interface V13Ch3MonsterDef {
  readonly monsterId: string;
  readonly mapId: V13Ch3MapId;
  readonly name: string;
  readonly tier: V13Ch3MonsterTier;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly mechanicTag: string;
  readonly rewardDaoOrigin: number;
  readonly rewardKarmaShard: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch3BossPhaseDef {
  readonly phaseId: 'P1' | 'P2' | 'P3' | 'P4';
  readonly name: string;
  readonly triggerHpRatio: number; // phase ends at next phase triggerHpRatio (strict HP truncation, no phase skip)
  readonly atkMult: number;
  readonly defMult: number;
  readonly damageTakenMult: number;
  readonly mechanicTag: string;
  readonly transientOnlyReversal?: boolean; // CB03 P3 因果逆转: combat transient only, never mutates save/ledger/tx
}

export interface V13Ch3BossDef {
  readonly bossId: 'RB07' | 'RB08' | 'RB09' | 'CB03';
  readonly mapId: V13Ch3MapId;
  readonly name: string;
  readonly isChapterBoss: boolean;
  readonly requiredPermission: V13PermissionLevel;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly phases: readonly V13Ch3BossPhaseDef[];
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearKarmaShard: number;
  readonly firstClearTimeCrystal: number;
  readonly firstClearDaoExp: string;
}

export const CH3_MONSTERS: readonly V13Ch3MonsterDef[] = Object.freeze([
  // XIII-09 (4 monsters: 3 normal, 1 elite)
  { monsterId: 'CH3_M01', mapId: 'XIII-09', name: '因果浮灵', tier: 'normal', hp: 34000, atk: 2450, def: 1350, attackIntervalSec: 1.5, mechanicTag: 'karma_drift', rewardDaoOrigin: 4, rewardKarmaShard: 1, rewardDaoExp: '220000' },
  { monsterId: 'CH3_M02', mapId: 'XIII-09', name: '断丝傀儡', tier: 'normal', hp: 36500, atk: 2550, def: 1450, attackIntervalSec: 1.55, mechanicTag: 'severed_thread', rewardDaoOrigin: 4, rewardKarmaShard: 1, rewardDaoExp: '230000' },
  { monsterId: 'CH3_M03', mapId: 'XIII-09', name: '潮汐因兽', tier: 'normal', hp: 39000, atk: 2650, def: 1500, attackIntervalSec: 1.6, mechanicTag: 'tidal_echo', rewardDaoOrigin: 5, rewardKarmaShard: 1, rewardDaoExp: '240000' },
  { monsterId: 'CH3_M04', mapId: 'XIII-09', name: '逆潮巡海卫', tier: 'elite', hp: 52000, atk: 2950, def: 1750, attackIntervalSec: 1.45, mechanicTag: 'karma_reflect_light', rewardDaoOrigin: 7, rewardKarmaShard: 2, rewardDaoExp: '320000' },

  // XIII-10 (4 monsters: 2 normal, 1 elite, 1 rare)
  { monsterId: 'CH3_M05', mapId: 'XIII-10', name: '命丝游影', tier: 'normal', hp: 41000, atk: 2700, def: 1550, attackIntervalSec: 1.45, mechanicTag: 'fate_bind', rewardDaoOrigin: 5, rewardKarmaShard: 1, rewardDaoExp: '250000' },
  { monsterId: 'CH3_M06', mapId: 'XIII-10', name: '伪命折影', tier: 'normal', hp: 43000, atk: 2780, def: 1620, attackIntervalSec: 1.5, mechanicTag: 'false_destiny', rewardDaoOrigin: 5, rewardKarmaShard: 1, rewardDaoExp: '260000' },
  { monsterId: 'CH3_M07', mapId: 'XIII-10', name: '织梭禁卫', tier: 'elite', hp: 56000, atk: 3050, def: 1850, attackIntervalSec: 1.4, mechanicTag: 'destiny_lock_light', rewardDaoOrigin: 8, rewardKarmaShard: 2, rewardDaoExp: '340000' },
  { monsterId: 'CH3_M08', mapId: 'XIII-10', name: '逆命晶蝶', tier: 'rare', hp: 62000, atk: 3150, def: 1900, attackIntervalSec: 1.35, mechanicTag: 'rare_fate_prism', rewardDaoOrigin: 10, rewardKarmaShard: 3, rewardDaoExp: '400000' },

  // XIII-11 (4 monsters: 2 normal, 1 elite, 1 special)
  { monsterId: 'CH3_M09', mapId: 'XIII-11', name: '轮回尘卒', tier: 'normal', hp: 45000, atk: 2850, def: 1680, attackIntervalSec: 1.5, mechanicTag: 'samsara_dust', rewardDaoOrigin: 5, rewardKarmaShard: 1, rewardDaoExp: '270000' },
  { monsterId: 'CH3_M10', mapId: 'XIII-11', name: '渡口执灯灵', tier: 'normal', hp: 47000, atk: 2920, def: 1720, attackIntervalSec: 1.55, mechanicTag: 'lantern_echo', rewardDaoOrigin: 5, rewardKarmaShard: 1, rewardDaoExp: '280000' },
  { monsterId: 'CH3_M11', mapId: 'XIII-11', name: '六道判官影', tier: 'elite', hp: 60000, atk: 3180, def: 1920, attackIntervalSec: 1.4, mechanicTag: 'karma_scale', rewardDaoOrigin: 8, rewardKarmaShard: 2, rewardDaoExp: '360000' },
  { monsterId: 'CH3_M12', mapId: 'XIII-11', name: '忘川守碑灵', tier: 'special', hp: 68000, atk: 3250, def: 2000, attackIntervalSec: 1.4, mechanicTag: 'special_samsara_guard', rewardDaoOrigin: 12, rewardKarmaShard: 3, rewardDaoExp: '440000' },

  // XIII-12 (3 monsters: 2 normal, 1 elite)
  { monsterId: 'CH3_M13', mapId: 'XIII-12', name: '终因雾影', tier: 'normal', hp: 49500, atk: 3000, def: 1780, attackIntervalSec: 1.45, mechanicTag: 'end_karma_mist', rewardDaoOrigin: 6, rewardKarmaShard: 1, rewardDaoExp: '290000' },
  { monsterId: 'CH3_M14', mapId: 'XIII-12', name: '逆岁巡廊灵', tier: 'normal', hp: 51500, atk: 3080, def: 1840, attackIntervalSec: 1.45, mechanicTag: 'reverse_corridor', rewardDaoOrigin: 6, rewardKarmaShard: 1, rewardDaoExp: '300000' },
  { monsterId: 'CH3_M15', mapId: 'XIII-12', name: '收束裁决卫', tier: 'elite', hp: 65000, atk: 3280, def: 2050, attackIntervalSec: 1.35, mechanicTag: 'convergence_seal', rewardDaoOrigin: 9, rewardKarmaShard: 2, rewardDaoExp: '380000' },
]);

const CH3_BOSSES_LIST: V13Ch3BossDef[] = [
  {
    bossId: 'RB07',
    mapId: 'XIII-09',
    name: '因果潮汐使',
    isChapterBoss: false,
    requiredPermission: 'Q4',
    hp: 275000,
    atk: 2600,
    def: 1950,
    attackIntervalSec: 1.45,
    phases: Object.freeze([
      { phaseId: 'P1', name: '初潮牵因', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 1.0, mechanicTag: 'karma_tide_p1' },
      { phaseId: 'P2', name: '逆浪反噬', triggerHpRatio: 0.65, atkMult: 1.08, defMult: 1.05, damageTakenMult: 0.96, mechanicTag: 'karma_backlash_p2' },
      { phaseId: 'P3', name: '海眼归流', triggerHpRatio: 0.3, atkMult: 1.15, defMult: 1.08, damageTakenMult: 0.94, mechanicTag: 'karma_vortex_p3' },
    ]),
    firstClearDaoOrigin: 55,
    firstClearPrimalSource: 3,
    firstClearKarmaShard: 5,
    firstClearTimeCrystal: 0,
    firstClearDaoExp: '3500000',
  },
  {
    bossId: 'RB08',
    mapId: 'XIII-10',
    name: '命运织主',
    isChapterBoss: false,
    requiredPermission: 'Q4',
    hp: 280000,
    atk: 2700,
    def: 2050,
    attackIntervalSec: 1.4,
    phases: Object.freeze([
      { phaseId: 'P1', name: '宿命起梭', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 1.0, mechanicTag: 'fate_shuttle_p1' },
      { phaseId: 'P2', name: '双轨锁命', triggerHpRatio: 0.65, atkMult: 1.09, defMult: 1.06, damageTakenMult: 0.95, mechanicTag: 'fate_lock_p2' },
      { phaseId: 'P3', name: '天网收丝', triggerHpRatio: 0.3, atkMult: 1.16, defMult: 1.1, damageTakenMult: 0.92, mechanicTag: 'fate_web_p3' },
    ]),
    firstClearDaoOrigin: 60,
    firstClearPrimalSource: 3,
    firstClearKarmaShard: 6,
    firstClearTimeCrystal: 2,
    firstClearDaoExp: '4000000',
  },
  {
    bossId: 'RB09',
    mapId: 'XIII-11',
    name: '轮回引渡者',
    isChapterBoss: false,
    requiredPermission: 'Q4',
    hp: 310000,
    atk: 2800,
    def: 2120,
    attackIntervalSec: 1.4,
    phases: Object.freeze([
      { phaseId: 'P1', name: '古渡提灯', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 1.0, mechanicTag: 'samsara_lantern_p1' },
      { phaseId: 'P2', name: '六道称因', triggerHpRatio: 0.65, atkMult: 1.1, defMult: 1.06, damageTakenMult: 0.95, mechanicTag: 'samsara_scale_p2' },
      { phaseId: 'P3', name: '彼岸引渡', triggerHpRatio: 0.3, atkMult: 1.18, defMult: 1.1, damageTakenMult: 0.92, mechanicTag: 'samsara_ferry_p3' },
    ]),
    firstClearDaoOrigin: 65,
    firstClearPrimalSource: 4,
    firstClearKarmaShard: 6,
    firstClearTimeCrystal: 2,
    firstClearDaoExp: '4500000',
  },
  {
    bossId: 'CB03',
    mapId: 'XIII-12',
    name: '因果执掌者',
    isChapterBoss: true,
    requiredPermission: 'Q5',
    hp: 1050000,
    atk: 2450,
    def: 2220,
    attackIntervalSec: 1.35,
    phases: Object.freeze([
      { phaseId: 'P1', name: '万因缠身', triggerHpRatio: 1.0, atkMult: 1.0, defMult: 1.0, damageTakenMult: 1.0, mechanicTag: 'cb03_p1_myriad_karma' },
      { phaseId: 'P2', name: '宿命交织', triggerHpRatio: 0.75, atkMult: 1.07, defMult: 1.05, damageTakenMult: 0.95, mechanicTag: 'cb03_p2_interwoven_fate' },
      { phaseId: 'P3', name: '因果逆转', triggerHpRatio: 0.5, atkMult: 1.12, defMult: 1.08, damageTakenMult: 0.9, mechanicTag: 'cb03_p3_causal_reversal', transientOnlyReversal: true },
      { phaseId: 'P4', name: '命由己定', triggerHpRatio: 0.25, atkMult: 1.18, defMult: 1.1, damageTakenMult: 0.92, mechanicTag: 'cb03_p4_self_destiny' },
    ]),
    firstClearDaoOrigin: 90,
    firstClearPrimalSource: 5,
    firstClearKarmaShard: 10,
    firstClearTimeCrystal: 4,
    firstClearDaoExp: '6000000',
  },
];

export const CH3_BOSSES: readonly V13Ch3BossDef[] = Object.freeze(CH3_BOSSES_LIST);

export const CH3_MONSTER_MAP = Object.freeze(Object.fromEntries(CH3_MONSTERS.map((m) => [m.monsterId, m])));
export const CH3_BOSS_MAP: Readonly<Record<V13Ch3BossDef['bossId'], V13Ch3BossDef>> = Object.freeze(
  Object.fromEntries(CH3_BOSSES.map((b) => [b.bossId, b])) as Record<V13Ch3BossDef['bossId'], V13Ch3BossDef>
);
