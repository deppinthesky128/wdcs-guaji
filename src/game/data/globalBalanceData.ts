import { MapDefinition, MonsterDefinition } from '../types';
import { isV12C06CopperCoffinBossId, isV12C06EntityId } from './volume12Content06FrozenData';

export interface RealmTierStats {
  hp: number;
  atk: number;
  def: number;
}

export interface RealmSubStats {
  attackSpeed: number;
  ignoreDefRate: number;
  ignoreDodgeRate: number;
  critDmgReduction: number;
}

export interface RealmMonsterBenchmark {
  realmIndex: number;
  realmName: string;
  unit1X: number;
  normal: RealmTierStats; // 2X
  elite: RealmTierStats;  // 5X
  boss: RealmTierStats;   // 50X
  subStats: RealmSubStats;
  isMidpointCalibrated: boolean;
}

/**
 * Full R00-R29 30-Realm Mod-Enabled Monster Calibration Benchmark (2X / 5X / 50X).
 * Source: public/assets/aistudio/wdcs_agent_handoff_report_eec3db59.md
 *       & public/assets/aistudio/mod_30_2x_5x_50x_5755c30f.html
 * - R00-R26: Full Mod benchmark
 * - R27-R29: Log-geometric midpoint calibrated benchmark
 */
export const REALM_BALANCE_BENCHMARKS: readonly RealmMonsterBenchmark[] = [
  { realmIndex: 0,  realmName: '淬体境·一重',     unit1X: 7.50e3,   normal: { hp: 1.50e4,   atk: 3.80e2,  def: 5.20e2  }, elite: { hp: 3.75e4,   atk: 6.20e2,  def: 8.80e2  }, boss: { hp: 3.75e5,   atk: 1.05e3,  def: 1.55e3  }, subStats: { attackSpeed: 0.95, ignoreDefRate: 0.12, ignoreDodgeRate: 0.18, critDmgReduction: 0.10 }, isMidpointCalibrated: false },
  { realmIndex: 1,  realmName: '淬体境·三重',     unit1X: 1.65e4,   normal: { hp: 3.30e4,   atk: 3.90e2,  def: 9.20e2  }, elite: { hp: 8.25e4,   atk: 5.80e2,  def: 1.55e3  }, boss: { hp: 8.25e5,   atk: 8.80e2,  def: 2.50e3  }, subStats: { attackSpeed: 0.98, ignoreDefRate: 0.13, ignoreDodgeRate: 0.20, critDmgReduction: 0.12 }, isMidpointCalibrated: false },
  { realmIndex: 2,  realmName: '淬体境·六重',     unit1X: 3.50e4,   normal: { hp: 7.00e4,   atk: 6.60e2,  def: 1.55e3  }, elite: { hp: 1.75e5,   atk: 9.80e2,  def: 2.60e3  }, boss: { hp: 1.75e6,   atk: 1.58e3,  def: 4.20e3  }, subStats: { attackSpeed: 1.00, ignoreDefRate: 0.15, ignoreDodgeRate: 0.22, critDmgReduction: 0.13 }, isMidpointCalibrated: false },
  { realmIndex: 3,  realmName: '淬体境·九重圆满', unit1X: 7.60e4,   normal: { hp: 1.52e5,   atk: 1.65e3,  def: 2.75e3  }, elite: { hp: 3.80e5,   atk: 2.45e3,  def: 4.60e3  }, boss: { hp: 3.80e6,   atk: 4.10e3,  def: 7.45e3  }, subStats: { attackSpeed: 1.03, ignoreDefRate: 0.16, ignoreDodgeRate: 0.23, critDmgReduction: 0.15 }, isMidpointCalibrated: false },
  { realmIndex: 4,  realmName: '锻骨境·初期',     unit1X: 1.40e5,   normal: { hp: 2.80e5,   atk: 2.80e3,  def: 4.20e3  }, elite: { hp: 7.00e5,   atk: 4.20e3,  def: 7.05e3  }, boss: { hp: 7.00e6,   atk: 7.20e3,  def: 1.14e4  }, subStats: { attackSpeed: 1.05, ignoreDefRate: 0.17, ignoreDodgeRate: 0.25, critDmgReduction: 0.17 }, isMidpointCalibrated: false },
  { realmIndex: 5,  realmName: '锻骨境·圆满',     unit1X: 2.80e5,   normal: { hp: 5.60e5,   atk: 4.30e3,  def: 6.80e3  }, elite: { hp: 1.40e6,   atk: 6.40e3,  def: 1.14e4  }, boss: { hp: 1.40e7,   atk: 1.12e4,  def: 1.85e4  }, subStats: { attackSpeed: 1.08, ignoreDefRate: 0.19, ignoreDodgeRate: 0.27, critDmgReduction: 0.19 }, isMidpointCalibrated: false },
  { realmIndex: 6,  realmName: '通脉境·圆满',     unit1X: 6.50e5,   normal: { hp: 1.30e6,   atk: 7.40e3,  def: 1.22e4  }, elite: { hp: 3.25e6,   atk: 1.18e4,  def: 2.05e4  }, boss: { hp: 3.25e7,   atk: 2.15e4,  def: 3.32e4  }, subStats: { attackSpeed: 1.11, ignoreDefRate: 0.20, ignoreDodgeRate: 0.28, critDmgReduction: 0.20 }, isMidpointCalibrated: false },
  { realmIndex: 7,  realmName: '后天境·圆满',     unit1X: 1.25e6,   normal: { hp: 2.51e6,   atk: 1.14e4,  def: 2.15e4  }, elite: { hp: 6.27e6,   atk: 1.83e4,  def: 3.61e4  }, boss: { hp: 6.27e7,   atk: 3.39e4,  def: 5.85e4  }, subStats: { attackSpeed: 1.13, ignoreDefRate: 0.21, ignoreDodgeRate: 0.31, critDmgReduction: 0.22 }, isMidpointCalibrated: false },
  { realmIndex: 8,  realmName: '先天境·圆满',     unit1X: 1.32e6,   normal: { hp: 2.65e6,   atk: 1.28e4,  def: 2.29e4  }, elite: { hp: 6.62e6,   atk: 2.05e4,  def: 3.85e4  }, boss: { hp: 6.62e7,   atk: 3.78e4,  def: 6.23e4  }, subStats: { attackSpeed: 1.16, ignoreDefRate: 0.22, ignoreDodgeRate: 0.32, critDmgReduction: 0.24 }, isMidpointCalibrated: false },
  { realmIndex: 9,  realmName: '凝罡境·圆满',     unit1X: 1.48e6,   normal: { hp: 2.95e6,   atk: 1.47e4,  def: 2.51e4  }, elite: { hp: 7.38e6,   atk: 2.32e4,  def: 4.22e4  }, boss: { hp: 7.38e7,   atk: 4.27e4,  def: 6.83e4  }, subStats: { attackSpeed: 1.18, ignoreDefRate: 0.24, ignoreDodgeRate: 0.34, critDmgReduction: 0.26 }, isMidpointCalibrated: false },
  { realmIndex: 10, realmName: '武道宗师',        unit1X: 1.81e6,   normal: { hp: 3.61e6,   atk: 1.75e4,  def: 2.80e4  }, elite: { hp: 9.03e6,   atk: 2.77e4,  def: 4.71e4  }, boss: { hp: 9.03e7,   atk: 5.10e4,  def: 7.62e4  }, subStats: { attackSpeed: 1.21, ignoreDefRate: 0.25, ignoreDodgeRate: 0.36, critDmgReduction: 0.27 }, isMidpointCalibrated: false },
  { realmIndex: 11, realmName: '武道大宗师',      unit1X: 1.92e6,   normal: { hp: 3.85e6,   atk: 1.88e4,  def: 2.98e4  }, elite: { hp: 9.62e6,   atk: 2.98e4,  def: 5.01e4  }, boss: { hp: 9.62e7,   atk: 5.50e4,  def: 8.11e4  }, subStats: { attackSpeed: 1.23, ignoreDefRate: 0.26, ignoreDodgeRate: 0.38, critDmgReduction: 0.28 }, isMidpointCalibrated: false },
  { realmIndex: 12, realmName: '武道天人·极境',   unit1X: 2.40e6,   normal: { hp: 4.79e6,   atk: 2.50e4,  def: 3.75e4  }, elite: { hp: 1.20e7,   atk: 3.95e4,  def: 6.31e4  }, boss: { hp: 1.20e8,   atk: 7.26e4,  def: 1.02e5  }, subStats: { attackSpeed: 1.26, ignoreDefRate: 0.28, ignoreDodgeRate: 0.40, critDmgReduction: 0.31 }, isMidpointCalibrated: false },
  { realmIndex: 13, realmName: '炼气期·一层',     unit1X: 9.33e6,   normal: { hp: 1.87e7,   atk: 9.31e4,  def: 1.11e5  }, elite: { hp: 4.67e7,   atk: 1.31e5,  def: 1.87e5  }, boss: { hp: 4.67e8,   atk: 2.20e5,  def: 3.02e5  }, subStats: { attackSpeed: 1.29, ignoreDefRate: 0.28, ignoreDodgeRate: 0.41, critDmgReduction: 0.32 }, isMidpointCalibrated: false },
  { realmIndex: 14, realmName: '筑基期·初期',     unit1X: 1.31e7,   normal: { hp: 2.62e7,   atk: 1.13e5,  def: 1.45e5  }, elite: { hp: 6.56e7,   atk: 1.60e5,  def: 2.44e5  }, boss: { hp: 6.56e8,   atk: 2.68e5,  def: 3.95e5  }, subStats: { attackSpeed: 1.31, ignoreDefRate: 0.30, ignoreDodgeRate: 0.43, critDmgReduction: 0.34 }, isMidpointCalibrated: false },
  { realmIndex: 15, realmName: '金丹期·初期',     unit1X: 1.86e7,   normal: { hp: 3.72e7,   atk: 1.62e5,  def: 1.65e5  }, elite: { hp: 9.29e7,   atk: 2.32e5,  def: 2.76e5  }, boss: { hp: 9.29e8,   atk: 3.94e5,  def: 4.47e5  }, subStats: { attackSpeed: 1.34, ignoreDefRate: 0.32, ignoreDodgeRate: 0.45, critDmgReduction: 0.36 }, isMidpointCalibrated: false },
  { realmIndex: 16, realmName: '元婴期·初期',     unit1X: 2.53e7,   normal: { hp: 5.06e7,   atk: 2.29e5,  def: 2.15e5  }, elite: { hp: 1.26e8,   atk: 3.36e5,  def: 3.62e5  }, boss: { hp: 1.26e9,   atk: 5.81e5,  def: 5.86e5  }, subStats: { attackSpeed: 1.36, ignoreDefRate: 0.33, ignoreDodgeRate: 0.47, critDmgReduction: 0.38 }, isMidpointCalibrated: false },
  { realmIndex: 17, realmName: '化神期·初期',     unit1X: 3.60e7,   normal: { hp: 7.20e7,   atk: 1.55e5,  def: 1.60e5  }, elite: { hp: 1.80e8,   atk: 2.30e5,  def: 2.68e5  }, boss: { hp: 1.80e9,   atk: 3.20e5,  def: 4.40e5  }, subStats: { attackSpeed: 1.39, ignoreDefRate: 0.34, ignoreDodgeRate: 0.48, critDmgReduction: 0.39 }, isMidpointCalibrated: false },
  { realmIndex: 18, realmName: '炼虚期·初期',     unit1X: 1.31e9,   normal: { hp: 2.62e9,   atk: 3.64e6,  def: 7.37e6  }, elite: { hp: 6.55e9,   atk: 5.13e6,  def: 1.24e7  }, boss: { hp: 6.55e10,  atk: 8.50e6,  def: 2.00e7  }, subStats: { attackSpeed: 1.42, ignoreDefRate: 0.36, ignoreDodgeRate: 0.50, critDmgReduction: 0.41 }, isMidpointCalibrated: false },
  { realmIndex: 19, realmName: '合体期·初期',     unit1X: 3.12e10,  normal: { hp: 6.23e10,  atk: 1.02e8,  def: 1.49e8  }, elite: { hp: 1.56e11,  atk: 1.31e8,  def: 2.51e8  }, boss: { hp: 1.56e12,  atk: 1.99e8,  def: 4.07e8  }, subStats: { attackSpeed: 1.44, ignoreDefRate: 0.37, ignoreDodgeRate: 0.52, critDmgReduction: 0.43 }, isMidpointCalibrated: false },
  { realmIndex: 20, realmName: '大乘期·初期',     unit1X: 8.10e10,  normal: { hp: 1.62e11,  atk: 3.05e8,  def: 3.57e8  }, elite: { hp: 4.05e11,  atk: 4.12e8,  def: 6.00e8  }, boss: { hp: 4.05e12,  atk: 6.63e8,  def: 9.71e8  }, subStats: { attackSpeed: 1.47, ignoreDefRate: 0.38, ignoreDodgeRate: 0.54, critDmgReduction: 0.44 }, isMidpointCalibrated: false },
  { realmIndex: 21, realmName: '渡劫期·圆满',     unit1X: 1.29e11,  normal: { hp: 2.58e11,  atk: 4.46e8,  def: 5.24e8  }, elite: { hp: 6.45e11,  atk: 5.88e8,  def: 8.80e8  }, boss: { hp: 6.45e12,  atk: 9.17e8,  def: 1.43e9  }, subStats: { attackSpeed: 1.49, ignoreDefRate: 0.40, ignoreDodgeRate: 0.56, critDmgReduction: 0.46 }, isMidpointCalibrated: false },
  { realmIndex: 22, realmName: '真仙',            unit1X: 1.61e11,  normal: { hp: 3.22e11,  atk: 1.58e9,  def: 7.22e8  }, elite: { hp: 8.06e11,  atk: 2.17e9,  def: 1.21e9  }, boss: { hp: 8.06e12,  atk: 3.54e9,  def: 1.96e9  }, subStats: { attackSpeed: 1.52, ignoreDefRate: 0.41, ignoreDodgeRate: 0.56, critDmgReduction: 0.48 }, isMidpointCalibrated: false },
  { realmIndex: 23, realmName: '金仙',            unit1X: 2.44e11,  normal: { hp: 4.89e11,  atk: 3.06e9,  def: 1.17e9  }, elite: { hp: 1.22e12,  atk: 4.43e9,  def: 1.97e9  }, boss: { hp: 1.22e13,  atk: 7.61e9,  def: 3.18e9  }, subStats: { attackSpeed: 1.54, ignoreDefRate: 0.42, ignoreDodgeRate: 0.59, critDmgReduction: 0.50 }, isMidpointCalibrated: false },
  { realmIndex: 24, realmName: '太乙金仙',        unit1X: 3.24e12,  normal: { hp: 6.48e12,  atk: 1.93e10, def: 1.14e10 }, elite: { hp: 1.62e13,  atk: 3.43e10, def: 1.92e10 }, boss: { hp: 1.62e14,  atk: 6.83e10, def: 3.11e10 }, subStats: { attackSpeed: 1.57, ignoreDefRate: 0.43, ignoreDodgeRate: 0.61, critDmgReduction: 0.51 }, isMidpointCalibrated: false },
  { realmIndex: 25, realmName: '大罗金仙',        unit1X: 3.74e13,  normal: { hp: 7.48e13,  atk: 1.87e11, def: 8.83e10 }, elite: { hp: 1.87e14,  atk: 2.87e11, def: 1.48e11 }, boss: { hp: 1.87e15,  atk: 5.17e11, def: 2.40e11 }, subStats: { attackSpeed: 1.60, ignoreDefRate: 0.45, ignoreDodgeRate: 0.63, critDmgReduction: 0.53 }, isMidpointCalibrated: false },
  { realmIndex: 26, realmName: '仙尊',            unit1X: 3.74e14,  normal: { hp: 7.48e14,  atk: 3.14e14, def: 5.76e11 }, elite: { hp: 1.87e15,  atk: 4.90e14, def: 9.68e11 }, boss: { hp: 1.87e16,  atk: 8.92e14, def: 1.57e12 }, subStats: { attackSpeed: 1.62, ignoreDefRate: 0.46, ignoreDodgeRate: 0.65, critDmgReduction: 0.55 }, isMidpointCalibrated: false },
  { realmIndex: 27, realmName: '仙王',            unit1X: 4.20e19,  normal: { hp: 8.40e19,  atk: 1.90e15, def: 1.05e17 }, elite: { hp: 2.10e20,  atk: 2.85e15, def: 1.76e17 }, boss: { hp: 2.10e21,  atk: 5.20e15, def: 2.85e17 }, subStats: { attackSpeed: 1.65, ignoreDefRate: 0.47, ignoreDodgeRate: 0.66, critDmgReduction: 0.56 }, isMidpointCalibrated: true  },
  { realmIndex: 28, realmName: '准仙帝',          unit1X: 3.60e23,  normal: { hp: 7.20e23,  atk: 1.55e21, def: 5.20e20 }, elite: { hp: 1.80e24,  atk: 2.45e21, def: 8.70e20 }, boss: { hp: 1.80e25,  atk: 4.80e21, def: 1.40e21 }, subStats: { attackSpeed: 1.67, ignoreDefRate: 0.49, ignoreDodgeRate: 0.68, critDmgReduction: 0.57 }, isMidpointCalibrated: true  },
  { realmIndex: 29, realmName: '仙帝',            unit1X: 6.28e30,  normal: { hp: 1.26e31,  atk: 2.93e29, def: 1.46e29 }, elite: { hp: 3.14e31,  atk: 4.64e29, def: 2.45e29 }, boss: { hp: 3.14e32,  atk: 8.57e29, def: 3.95e29 }, subStats: { attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60 }, isMidpointCalibrated: true  },
];

export interface SpecialBossCalibrationSpec {
  id: string;
  name: string;
  realmIndex: number;
  status: 'applied' | 'preserved_v11_r2_conflict';
  oldHp: number;
  targetHp: number;
  targetAtk: number;
  targetDef: number;
  attackSpeed: number;
  ignoreDefRate: number;
  ignoreDodgeRate: number;
  critDmgReduction: number;
  note: string;
}

/**
 * Calibration ledger for all 14 Special Bosses across endgameBossData.ts (12) and aboveHeavensWorldData.ts (2).
 */
export const SPECIAL_BOSS_CALIBRATION_TABLE: readonly SpecialBossCalibrationSpec[] = [
  { id: 'special_boss_cangdi',             name: '黑暗四帝·苍帝',       realmIndex: 28, status: 'applied', oldHp: 9.45e22, targetHp: 1.76e26, targetAtk: 2.97e23, targetDef: 2.76e23, attackSpeed: 1.67, ignoreDefRate: 0.49, ignoreDodgeRate: 0.68, critDmgReduction: 0.57, note: 'R28 几何中值校准已直接入库' },
  { id: 'special_boss_hongdi',             name: '黑暗四帝·鸿帝',       realmIndex: 28, status: 'applied', oldHp: 1.08e23, targetHp: 1.88e26, targetAtk: 3.18e23, targetDef: 2.95e23, attackSpeed: 1.67, ignoreDefRate: 0.49, ignoreDodgeRate: 0.68, critDmgReduction: 0.57, note: 'R28 几何中值校准已直接入库' },
  { id: 'special_boss_yudi',               name: '黑暗四帝·羽帝',       realmIndex: 28, status: 'applied', oldHp: 1.21e23, targetHp: 2.00e26, targetAtk: 3.37e23, targetDef: 3.13e23, attackSpeed: 1.67, ignoreDefRate: 0.49, ignoreDodgeRate: 0.68, critDmgReduction: 0.57, note: 'R28 几何中值校准已直接入库' },
  { id: 'special_boss_mieshi',             name: '黑暗四帝·灭世老人',   realmIndex: 28, status: 'applied', oldHp: 1.35e23, targetHp: 2.10e26, targetAtk: 3.55e23, targetDef: 3.30e23, attackSpeed: 1.67, ignoreDefRate: 0.49, ignoreDodgeRate: 0.68, critDmgReduction: 0.57, note: 'R28 几何中值校准已直接入库' },
  { id: 'special_boss_corpse_emperor',     name: '尸骸仙帝·仙帝',       realmIndex: 29, status: 'applied', oldHp: 2.16e26, targetHp: 1.26e32, targetAtk: 3.43e29, targetDef: 1.58e29, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: 'R29 几何中值校准已直接入库' },
  { id: 'special_boss_butcher',            name: '屠夫',                realmIndex: 29, status: 'applied', oldHp: 4.05e26, targetHp: 1.72e32, targetAtk: 4.69e29, targetDef: 2.16e29, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: 'R29 几何中值校准已直接入库' },
  { id: 'special_boss_burial_lord',        name: '葬主',                realmIndex: 29, status: 'applied', oldHp: 5.40e26, targetHp: 1.99e32, targetAtk: 5.42e29, targetDef: 2.50e29, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: 'R29 几何中值校准已直接入库' },
  { id: 'special_boss_ruthless_empress',   name: '狠人大帝',            realmIndex: 29, status: 'applied', oldHp: 6.75e26, targetHp: 2.22e32, targetAtk: 6.06e29, targetDef: 2.79e29, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: 'R29 几何中值校准已直接入库' },
  { id: 'special_boss_wushi_emperor',      name: '无始大帝',            realmIndex: 29, status: 'applied', oldHp: 6.75e26, targetHp: 2.22e32, targetAtk: 6.06e29, targetDef: 2.79e29, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: 'R29 几何中值校准已直接入库' },
  { id: 'special_boss_cao_yusheng',        name: '曹雨生',              realmIndex: 29, status: 'applied', oldHp: 6.75e26, targetHp: 2.22e32, targetAtk: 6.06e29, targetDef: 2.79e29, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: 'R29 几何中值校准已直接入库' },
  { id: 'special_boss_pollen_empress',     name: '花粉帝',              realmIndex: 29, status: 'applied', oldHp: 1.35e27, targetHp: 3.14e32, targetAtk: 8.57e29, targetDef: 3.95e29, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: 'R29 几何中值校准已直接入库' },
  { id: 'special_boss_copper_coffin_lord', name: '三世铜棺之主',        realmIndex: 29, status: 'applied', oldHp: 1.35e41, targetHp: 3.14e39, targetAtk: 8.57e36, targetDef: 3.95e36, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: '祭道之上终极中值校准已直接入库' },
  { id: 'v11_boss_source_reflection',      name: '源头映照之灵',        realmIndex: 27, status: 'preserved_v11_r2_conflict', oldHp: 1.00e15, targetHp: 2.70e26, targetAtk: 3.75e23, targetDef: 1.45e23, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: '保留 V11-R2 验收值 1000T (1e15)，避免破坏 R27/R28 A+/B/C+ 四阶段体系（冲突详见报告）' },
  { id: 'v11_boss_beginningless_shadow',   name: '无始无终·源隙古影',   realmIndex: 27, status: 'preserved_v11_r2_conflict', oldHp: 5.00e15, targetHp: 6.05e26, targetAtk: 5.68e23, targetDef: 2.22e23, attackSpeed: 1.70, ignoreDefRate: 0.50, ignoreDodgeRate: 0.70, critDmgReduction: 0.60, note: '保留 V11-R2 验收值 5000T (5e15)，避免破坏 R27/R28 B/C+ 隐藏终局体系（冲突详见报告）' },
];

export const MAP_GRADIENT_FACTORS = {
  early: 0.4,
  mid: 0.7,
  late: 1.0,
} as const;

export type MapDifficultyTier = keyof typeof MAP_GRADIENT_FACTORS;

const SEQUENTIAL_ENDGAME_MAP_IDS = new Set([
  'endgame_xianzun_domain',
  'endgame_xianwang_domain',
  'endgame_quasidi_domain',
  'endgame_xiandi_domain',
  'endgame_jidao_domain',
  'endgame_beyond_jidao_domain',
]);

let cachedMapGradients: Map<string, { tier: MapDifficultyTier; factor: number }> | null = null;
let cachedMapCount = -1;

export const KUNPENG_NEST_TRANSITION_FRACTION = 0.35;

export function getMapCalibrationRealmIndex(map?: MapDefinition): number {
  if (!map) return 0;
  if (map.id === 'baiduan_mountain') {
    return Math.max(17, map.recommendedRealmIndex ?? 17);
  }
  if (map.id === 'kunpeng_nest') {
    return Math.max(17, map.unlockCondition?.minRealmIndex ?? 17);
  }
  return Math.max(0, Math.min(29, map.unlockCondition?.minRealmIndex ?? 0));
}

/**
 * Computes deterministic intra-realm map difficulty gradients (40% -> 70% -> 100%)
 * across all non-V11, non-endgame-boss-only combat maps that share the same calibration realm.
 * Preserves historical gradient assignments for `bamboo_forest` (0.7) and `kunpeng_nest` (0.4)
 * so fixing metadata or transition calibration on one map never ripples into sibling realms.
 */
export function getIntraRealmMapGradient(
  mapId: string,
  mapsRegistry: Record<string, MapDefinition>
): { tier: MapDifficultyTier; factor: number } {
  const keys = Object.keys(mapsRegistry);
  if (!cachedMapGradients || cachedMapCount !== keys.length) {
    cachedMapGradients = new Map();
    cachedMapCount = keys.length;

    const byRealm = new Map<number, MapDefinition[]>();
    for (const map of Object.values(mapsRegistry)) {
      if (map.type === 'safe') continue;
      if (map.regionGroup === 'above_heavens') continue; // V11 isolated
      if (SEQUENTIAL_ENDGAME_MAP_IDS.has(map.id)) continue; // Endgame sequential boss maps use their own ladder
      if (map.id === 'bamboo_forest') {
        cachedMapGradients.set(map.id, { tier: 'mid', factor: MAP_GRADIENT_FACTORS.mid });
        continue;
      }
      if (map.id === 'kunpeng_nest') {
        cachedMapGradients.set(map.id, { tier: 'early', factor: MAP_GRADIENT_FACTORS.early });
        continue;
      }
      const r = getMapCalibrationRealmIndex(map);
      const list = byRealm.get(r) ?? [];
      list.push(map);
      byRealm.set(r, list);
    }

    for (const [, list] of byRealm.entries()) {
      const n = list.length;
      for (let i = 0; i < n; i++) {
        const m = list[i];
        let tier: MapDifficultyTier = 'late';
        if (n === 1) {
          tier = 'late';
        } else if (n === 2) {
          tier = i === 0 ? 'mid' : 'late';
        } else {
          const ratio = i / (n - 1);
          if (ratio < 0.34) tier = 'early';
          else if (ratio < 0.68) tier = 'mid';
          else tier = 'late';
        }
        cachedMapGradients.set(m.id, { tier, factor: MAP_GRADIENT_FACTORS[tier] });
      }
    }
  }

  return cachedMapGradients.get(mapId) ?? { tier: 'late', factor: 1.0 };
}

/**
 * Resolves the sequential index (0..9) of a non-special endgame sequential boss (xianzun/xianwang/quasidi/xiandi)
 * so Boss #1 -> Boss #10 scales smoothly from 55% -> 100% of the realm's 50X benchmark.
 */
function getSequentialEndgameBossFactor(monster: MonsterDefinition): number | null {
  if (!monster.bossCategory || monster.isSpecialBoss) return null;
  const match = monster.id.match(/_(\d+)$/);
  if (!match) return 1.0;
  const idx = Math.max(1, Math.min(10, Number(match[1])));
  // Linear ramp 0.55 (boss #1) -> 1.00 (boss #10)
  return Number((0.55 + ((idx - 1) / 9) * 0.45).toFixed(4));
}

export function getRealmBenchmark(realmIndex: number): RealmMonsterBenchmark {
  const clamped = Math.max(0, Math.min(REALM_BALANCE_BENCHMARKS.length - 1, Math.floor(realmIndex)));
  return REALM_BALANCE_BENCHMARKS[clamped];
}

export interface BeyondR29TierCalibrationSpec {
  category: 'jidao' | 'beyond_jidao';
  hpStart: number;
  hpEnd: number;
  atkStart: number;
  atkEnd: number;
  defStart: number;
  defEnd: number;
  attackSpeedStart: number;
  attackSpeedEnd: number;
  ignoreDefStart: number;
  ignoreDefEnd: number;
  ignoreDodgeStart: number;
  ignoreDodgeEnd: number;
  critRedStart: number;
  critRedEnd: number;
}

/**
 * Stage 18.3-B-1 (B1-1 Scheme B: Standard Progressive Scale)
 * Independent Mod-runtime calibration for post-R29 sequential boss ladders (`jidao`, `beyond_jidao`).
 * - Completely independent of R00-R29 REALM_BALANCE_BENCHMARKS (never mapped to R29).
 * - Leaves raw MONSTERS in endgameBossData.ts 100% untouched (Vanilla / Mod-OFF invariant).
 * - Idempotent: computed strictly from seat index (1..10), never multiplies prior hp/atk/def.
 */
export const ENDGAME_BEYOND_CALIBRATION: Record<'jidao' | 'beyond_jidao', BeyondR29TierCalibrationSpec> = {
  jidao: {
    category: 'jidao',
    hpStart: 1.2e37,
    hpEnd: 4.8e37,
    atkStart: 4.2e32,
    atkEnd: 7.0e32,
    defStart: 7.5e32,
    defEnd: 2.0e33,
    attackSpeedStart: 1.5,
    attackSpeedEnd: 1.65,
    ignoreDefStart: 0.52,
    ignoreDefEnd: 0.6,
    ignoreDodgeStart: 0.62,
    ignoreDodgeEnd: 0.72,
    critRedStart: 0.55,
    critRedEnd: 0.64,
  },
  beyond_jidao: {
    category: 'beyond_jidao',
    hpStart: 2.0e41,
    hpEnd: 8.0e41,
    atkStart: 1.4e40,
    atkEnd: 2.2e40,
    defStart: 2.0e37,
    defEnd: 4.5e37,
    attackSpeedStart: 1.55,
    attackSpeedEnd: 1.7,
    ignoreDefStart: 0.58,
    ignoreDefEnd: 0.66,
    ignoreDodgeStart: 0.68,
    ignoreDodgeEnd: 0.76,
    critRedStart: 0.62,
    critRedEnd: 0.7,
  },
};

function interpolateGeometric(start: number, end: number, frac: number): number {
  if (frac <= 0) return start;
  if (frac >= 1) return end;
  return start * Math.pow(end / start, frac);
}

function interpolateLinear(start: number, end: number, frac: number, decimals: number): number {
  return Number((start + (end - start) * frac).toFixed(decimals));
}

function calibrateBeyondR29SequentialBoss(monster: MonsterDefinition): MonsterDefinition {
  const cat = monster.bossCategory;
  if (cat !== 'jidao' && cat !== 'beyond_jidao') return monster;
  const spec = ENDGAME_BEYOND_CALIBRATION[cat];
  const match = monster.id.match(/_(\d+)$/);
  const seat = match ? Math.max(1, Math.min(10, Number(match[1]))) : 1;
  const frac = (seat - 1) / 9;

  return {
    ...monster,
    hp: Math.max(1, Math.round(interpolateGeometric(spec.hpStart, spec.hpEnd, frac))),
    atk: Math.max(1, Math.round(interpolateGeometric(spec.atkStart, spec.atkEnd, frac))),
    def: Math.max(1, Math.round(interpolateGeometric(spec.defStart, spec.defEnd, frac))),
    attackSpeed: interpolateLinear(spec.attackSpeedStart, spec.attackSpeedEnd, frac, 2),
    ignoreDefRate: interpolateLinear(spec.ignoreDefStart, spec.ignoreDefEnd, frac, 3),
    ignoreDodgeRate: interpolateLinear(spec.ignoreDodgeStart, spec.ignoreDodgeEnd, frac, 3),
    critDmgReduction: interpolateLinear(spec.critRedStart, spec.critRedEnd, frac, 3),
  };
}

/**
 * Stage 18.5-B: R17 -> R18 geometric midpoint transition benchmark dedicated exclusively
 * to `kunpeng_nest` (minRealmIndex: 17, recommendedRealmIndex: 18).
 * Prevents the 36.39x R18 cliff from blocking MOD_REALM_EXPLORATION_GATES[18] at R17
 * while remaining ~2.5x above Baiduan Mountain (R17) and ~6.2x below Beihai Outer (R18).
 */
export function getKunpengNestTransitionBenchmark(): RealmMonsterBenchmark {
  const r17 = getRealmBenchmark(17);
  const r18 = getRealmBenchmark(18);
  const f = KUNPENG_NEST_TRANSITION_FRACTION;
  const interpTier = (a: RealmTierStats, b: RealmTierStats): RealmTierStats => ({
    hp: Math.round(interpolateGeometric(a.hp, b.hp, f)),
    atk: Math.round(interpolateGeometric(a.atk, b.atk, f)),
    def: Math.round(interpolateGeometric(a.def, b.def, f)),
  });
  return {
    realmIndex: 17,
    realmName: `${r17.realmName}->${r18.realmName}`,
    unit1X: Math.round(interpolateGeometric(r17.unit1X, r18.unit1X, f)),
    normal: interpTier(r17.normal, r18.normal),
    elite: interpTier(r17.elite, r18.elite),
    boss: interpTier(r17.boss, r18.boss),
    subStats: {
      attackSpeed: interpolateLinear(r17.subStats.attackSpeed, r18.subStats.attackSpeed, f, 2),
      ignoreDefRate: interpolateLinear(r17.subStats.ignoreDefRate, r18.subStats.ignoreDefRate, f, 3),
      ignoreDodgeRate: interpolateLinear(r17.subStats.ignoreDodgeRate, r18.subStats.ignoreDodgeRate, f, 3),
      critDmgReduction: interpolateLinear(r17.subStats.critDmgReduction, r18.subStats.critDmgReduction, f, 3),
    },
    isMidpointCalibrated: true,
  };
}

/**
 * Applies the Mod-enabled global numerical calibration to a MonsterDefinition.
 * STRICT ISOLATION GUARANTEES:
 * 1) Only called when `perfect_zhetian` Mod is enabled (Vanilla is 100% untouched).
 * 2) V11 weird entities (`isV11WeirdEntity`) bypass global scaling 100%.
 * 3) Special bosses (`isSpecialBoss`) already carry their exact midpoint-calibrated stats directly.
 * 4) Post-R29 sequential tiers (`jidao`, `beyond_jidao`) use their own independent progressive
 *    calibration table (`ENDGAME_BEYOND_CALIBRATION`) rather than R00-R29 benchmarks.
 */
export function applyModGlobalMonsterCalibration(
  monster: MonsterDefinition,
  mapsRegistry: Record<string, MapDefinition>
): MonsterDefinition {
  if (monster.isV11WeirdEntity) return monster;
  if (monster.isV12PlateauEntity) return monster;
  if (monster.isV12C06Entity || isV12C06EntityId(monster.id) || isV12C06CopperCoffinBossId(monster.id)) return monster;
  if (monster.isSpecialBoss) return monster;
  if (monster.bossCategory === 'jidao' || monster.bossCategory === 'beyond_jidao') {
    return calibrateBeyondR29SequentialBoss(monster);
  }
  // Keep starter tutorial bunny & friendly sparring targets gentle even with Mod ON
  if (monster.id === 'wild_rabbit' || monster.id === 'sparring_young_shihao') {
    return monster;
  }

  const map = mapsRegistry[monster.mapId];
  const realmIndex = getMapCalibrationRealmIndex(map);
  const bench =
    map?.id === 'kunpeng_nest'
      ? getKunpengNestTransitionBenchmark()
      : getRealmBenchmark(realmIndex);

  const isMultiPhase = Boolean(monster.phases && monster.phases.length > 1);
  const multiPhaseHpFactor = isMultiPhase ? 0.75 : 1.0;

  let scaleFactor = 1.0;
  const seqFactor = getSequentialEndgameBossFactor(monster);
  if (seqFactor !== null) {
    scaleFactor = seqFactor;
  } else {
    scaleFactor = getIntraRealmMapGradient(monster.mapId, mapsRegistry).factor;
  }

  let tierBase: RealmTierStats;
  let attackSpeed: number;
  let ignoreDefRate: number;
  let ignoreDodgeRate: number;
  let critDmgReduction: number;

  if (monster.tier === 'boss') {
    tierBase = bench.boss;
    attackSpeed = bench.subStats.attackSpeed;
    ignoreDefRate = bench.subStats.ignoreDefRate;
    ignoreDodgeRate = bench.subStats.ignoreDodgeRate;
    critDmgReduction = bench.subStats.critDmgReduction;
  } else if (monster.tier === 'elite') {
    tierBase = bench.elite;
    attackSpeed = Math.max(0.85, Number((bench.subStats.attackSpeed * 0.9).toFixed(2)));
    ignoreDefRate = Number((bench.subStats.ignoreDefRate * 0.5).toFixed(3));
    ignoreDodgeRate = Number((bench.subStats.ignoreDodgeRate * 0.5).toFixed(3));
    critDmgReduction = Number((bench.subStats.critDmgReduction * 0.5).toFixed(3));
  } else if (monster.tier === 'treasure') {
    tierBase = {
      hp: Math.round(bench.normal.hp * 0.85),
      atk: Math.max(1, Math.round(bench.normal.atk * 0.25)),
      def: Math.round(bench.normal.def * 0.5),
    };
    attackSpeed = Math.max(0.75, Number((bench.subStats.attackSpeed * 0.75).toFixed(2)));
    ignoreDefRate = 0;
    ignoreDodgeRate = 0;
    critDmgReduction = 0;
  } else {
    tierBase = bench.normal;
    attackSpeed = Math.max(0.8, Number((bench.subStats.attackSpeed * 0.82).toFixed(2)));
    ignoreDefRate = 0;
    ignoreDodgeRate = 0;
    critDmgReduction = 0;
  }

  const regionalLevelMult =
    !monster.bossCategory &&
    (monster.tier === 'boss' || monster.tier === 'elite' || monster.tier === 'normal')
      ? realmIndex >= 27
        ? 1 + Math.min(0.45, Math.max(0, (monster.level ?? 0) - 400) * 0.01)
        : 1 + Math.max(0, monster.level ?? 0) / 100
      : 1;

  return {
    ...monster,
    hp: Math.max(1, Math.round(tierBase.hp * scaleFactor * multiPhaseHpFactor * regionalLevelMult)),
    atk: Math.max(1, Math.round(tierBase.atk * scaleFactor * regionalLevelMult)),
    def: Math.max(1, Math.round(tierBase.def * scaleFactor * regionalLevelMult)),
    attackSpeed,
    ignoreDefRate,
    ignoreDodgeRate,
    critDmgReduction,
  };
}
