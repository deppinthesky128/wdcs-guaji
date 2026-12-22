/**
 * Stage XIII-CONTENT-06 (WP-01 / WP-05 / WP-06):
 * Chapter 6「真我唯一」Combat Registry:
 * - 15 Regular Monsters (CH6_M01..CH6_M15): EXACTLY 9 normal / 3 trait / 2 elite / 1 rare
 *   (6-ch cumulative = 54 normal / 22 second-tier / 8 third-tier / 6 fourth-tier = 90;
 *    preserves full-volume frozen 72 / 30 / 12 / 6 = 120 budget).
 * - 3 Regional Bosses: RB16 (XIII-21), RB17 (XIII-22), RB18 (XIII-23) [TTK target 25..75s]
 * - 1 Chapter Boss: CB06 诸世真我 (XIII-24, 5 phases, T07 legal first clear, 5-way counter matrix) [TTK target 90..240s]
 * - Reuses existing V13_SIX_TRUE_SELF_TRIALS (TS-01..TS-06) from trueSelfRegistry.ts without duplicate IDs.
 */

import type { V13PermissionLevel, V13RealmStage } from '../../types';
import type { V13Ch6MapId } from './ch6ExplorationData';

export type V13Ch6MonsterTier = 'normal' | 'trait' | 'elite' | 'rare';

export interface V13Ch6MonsterDef {
  readonly monsterId: string;
  readonly name: string;
  readonly mapId: V13Ch6MapId;
  readonly tier: V13Ch6MonsterTier;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly traitSummary: string;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardTimeCrystal: number;
  readonly rewardTrueSelfMark: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch6BossPhaseDef {
  readonly phaseId: string;
  readonly name: string;
  readonly triggerHpRatio: number;
  readonly atkMult: number;
  readonly defMult: number;
  readonly damageTakenMult: number;
  readonly healPulseRatio?: number;
  readonly mirrorReflectionRatio?: number;
  readonly transientDaoSuppression?: boolean;
  readonly trueSelfSplitShieldRatio?: number;
  readonly counterAuthorityId: string;
  readonly counterDescription: string;
  readonly mechanicSummary: string;
}

export interface V13Ch6BossDef {
  readonly bossId: 'RB16' | 'RB17' | 'RB18' | 'CB06';
  readonly name: string;
  readonly mapId: V13Ch6MapId;
  readonly kind: 'regional' | 'chapter';
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly requiredGateNodeId: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly targetTtkMinSec: number;
  readonly targetTtkMaxSec: number;
  readonly phases: readonly V13Ch6BossPhaseDef[];
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearTimeCrystal: number;
  readonly firstClearTrueSelfMark: number;
  readonly firstClearDaoExp: string;
}

export const CH6_APS_MIN_INTERVAL_SEC = 0.35 as const;
export const CH6_MAX_COMBAT_TICKS = 900 as const;

export const CH6_REGULAR_MONSTERS: readonly V13Ch6MonsterDef[] = Object.freeze([
  // 9 normal
  { monsterId: 'CH6_M01', name: '镜海浮影', mapId: 'XIII-21', tier: 'normal', hp: 285000, atk: 9800, def: 5600, attackIntervalSec: 1.32, traitSummary: '万世镜海表层凝聚的虚影', rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardTimeCrystal: 0, rewardTrueSelfMark: 0, rewardDaoExp: '1150000' },
  { monsterId: 'CH6_M02', name: '折光石傀', mapId: 'XIII-21', tier: 'normal', hp: 298000, atk: 10200, def: 5850, attackIntervalSec: 1.30, traitSummary: '折射道光而成的镜石傀儡', rewardDaoOrigin: 23, rewardPrimalSource: 1, rewardTimeCrystal: 0, rewardTrueSelfMark: 0, rewardDaoExp: '1200000' },
  { monsterId: 'CH6_M03', name: '昔世残兵', mapId: 'XIII-22', tier: 'normal', hp: 335000, atk: 11200, def: 6400, attackIntervalSec: 1.28, traitSummary: '昔日古战场留存的残魂武者', rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '1320000' },
  { monsterId: 'CH6_M04', name: '旧誓灰卫', mapId: 'XIII-22', tier: 'normal', hp: 348000, atk: 11600, def: 6600, attackIntervalSec: 1.28, traitSummary: '守卫旧世遗碑的灰甲石卫', rewardDaoOrigin: 25, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '1380000' },
  { monsterId: 'CH6_M05', name: '未至星灵', mapId: 'XIII-23', tier: 'normal', hp: 382000, atk: 12600, def: 7100, attackIntervalSec: 1.25, traitSummary: '游弋于未来星廊的星辉灵体', rewardDaoOrigin: 26, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '1500000' },
  { monsterId: 'CH6_M06', name: '分岔影徒', mapId: 'XIII-23', tier: 'normal', hp: 396000, atk: 13000, def: 7350, attackIntervalSec: 1.25, traitSummary: '源自未成道路的未来分身虚影', rewardDaoOrigin: 27, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '1560000' },
  { monsterId: 'CH6_M07', name: '唯一境镜卫', mapId: 'XIII-24', tier: 'normal', hp: 430000, atk: 14000, def: 7850, attackIntervalSec: 1.22, traitSummary: '守护唯一真我之境的澄明镜卫', rewardDaoOrigin: 29, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '1700000' },
  { monsterId: 'CH6_M08', name: '三世巡影', mapId: 'XIII-24', tier: 'normal', hp: 442000, atk: 14400, def: 8050, attackIntervalSec: 1.22, traitSummary: '三世同映阶的秩序巡察者', rewardDaoOrigin: 30, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '1760000' },
  { monsterId: 'CH6_M09', name: '无垢石灵', mapId: 'XIII-24', tier: 'normal', hp: 455000, atk: 14800, def: 8250, attackIntervalSec: 1.22, traitSummary: '无垢心殿外围的纯白道石灵', rewardDaoOrigin: 31, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '1820000' },

  // 3 trait
  { monsterId: 'CH6_M10', name: '万镜折返妖', mapId: 'XIII-21', tier: 'trait', hp: 510000, atk: 15600, def: 8700, attackIntervalSec: 1.20, traitSummary: '特性：周期映照微弱反伤镜盾', rewardDaoOrigin: 38, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardTrueSelfMark: 0, rewardDaoExp: '2100000' },
  { monsterId: 'CH6_M11', name: '昔日执念魔', mapId: 'XIII-22', tier: 'trait', hp: 545000, atk: 16400, def: 9100, attackIntervalSec: 1.18, traitSummary: '特性：旧世执念周期回复自身生命', rewardDaoOrigin: 40, rewardPrimalSource: 2, rewardTimeCrystal: 2, rewardTrueSelfMark: 0, rewardDaoExp: '2250000' },
  { monsterId: 'CH6_M12', name: '未来悖影使', mapId: 'XIII-23', tier: 'trait', hp: 580000, atk: 17200, def: 9500, attackIntervalSec: 1.16, traitSummary: '特性：模拟玩家攻速并施加瞬时法理干扰', rewardDaoOrigin: 42, rewardPrimalSource: 3, rewardTimeCrystal: 2, rewardTrueSelfMark: 0, rewardDaoExp: '2400000' },

  // 2 elite
  { monsterId: 'CH6_M13', name: '昔世帝影将', mapId: 'XIII-22', tier: 'elite', hp: 720000, atk: 18600, def: 10200, attackIntervalSec: 1.15, traitSummary: '精英：帝路残影重甲战将', rewardDaoOrigin: 54, rewardPrimalSource: 3, rewardTimeCrystal: 2, rewardTrueSelfMark: 0, rewardDaoExp: '3000000' },
  { monsterId: 'CH6_M14', name: '唯一庭执镜官', mapId: 'XIII-24', tier: 'elite', hp: 785000, atk: 19800, def: 10900, attackIntervalSec: 1.14, traitSummary: '精英：三世镜域高阶执镜官', rewardDaoOrigin: 58, rewardPrimalSource: 4, rewardTimeCrystal: 2, rewardTrueSelfMark: 0, rewardDaoExp: '3300000' },

  // 1 rare
  { monsterId: 'CH6_M15', name: '万世孤镜行者', mapId: 'XIII-23', tier: 'rare', hp: 920000, atk: 21500, def: 11800, attackIntervalSec: 1.10, traitSummary: '稀有：游走于三世夹缝的罕见真我行者', rewardDaoOrigin: 78, rewardPrimalSource: 5, rewardTimeCrystal: 3, rewardTrueSelfMark: 1, rewardDaoExp: '4200000' },
]);

export const CH6_BOSSES: readonly V13Ch6BossDef[] = Object.freeze([
  {
    bossId: 'RB16',
    name: '镜海真影',
    mapId: 'XIII-21',
    kind: 'regional',
    requiredStage: 'T06',
    requiredPermission: 'Q8',
    requiredGateNodeId: 'CH6_N06',
    hp: 1550000,
    atk: 8200,
    def: 5800,
    attackIntervalSec: 1.30,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    phases: Object.freeze([
      {
        phaseId: 'RB16_P1',
        name: '镜潮映影',
        triggerHpRatio: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        damageTakenMult: 1.0,
        counterAuthorityId: 'AUTH-06',
        counterDescription: 'AUTH-06 寂灭可瓦解镜潮初盾',
        mechanicSummary: '初始镜潮护体，测试 T06 合法战力与 AUTH-06 A1 衔接。',
      },
      {
        phaseId: 'RB16_P2',
        name: '万影折返',
        triggerHpRatio: 0.55,
        atkMult: 1.14,
        defMult: 1.08,
        damageTakenMult: 0.94,
        mirrorReflectionRatio: 0.08,
        counterAuthorityId: 'AUTH-07',
        counterDescription: 'AUTH-07 归真可净化万影折返反伤',
        mechanicSummary: '半血展开折返镜幕，可用归真权能削减反伤。',
      },
    ]),
    firstClearDaoOrigin: 130,
    firstClearPrimalSource: 6,
    firstClearTimeCrystal: 4,
    firstClearTrueSelfMark: 1,
    firstClearDaoExp: '9500000',
  },
  {
    bossId: 'RB17',
    name: '昔世道影',
    mapId: 'XIII-22',
    kind: 'regional',
    requiredStage: 'T07',
    requiredPermission: 'Q8',
    requiredGateNodeId: 'CH6_N30',
    hp: 2150000,
    atk: 10200,
    def: 7200,
    attackIntervalSec: 1.26,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    phases: Object.freeze([
      {
        phaseId: 'RB17_P1',
        name: '旧世重演',
        triggerHpRatio: 1.0,
        atkMult: 1.0,
        defMult: 1.02,
        damageTakenMult: 1.0,
        counterAuthorityId: 'AUTH-03',
        counterDescription: 'AUTH-03 逆岁可打断旧世重演回溯',
        mechanicSummary: '重演前卷古道招式。',
      },
      {
        phaseId: 'RB17_P2',
        name: '执念回涌',
        triggerHpRatio: 0.50,
        atkMult: 1.16,
        defMult: 1.10,
        damageTakenMult: 0.92,
        healPulseRatio: 0.025,
        counterAuthorityId: 'AUTH-02',
        counterDescription: 'AUTH-02 断因与 DAO-03 共同压制执念回血',
        mechanicSummary: '周期回血，考验持续压制。',
      },
    ]),
    firstClearDaoOrigin: 150,
    firstClearPrimalSource: 8,
    firstClearTimeCrystal: 5,
    firstClearTrueSelfMark: 1,
    firstClearDaoExp: '12000000',
  },
  {
    bossId: 'RB18',
    name: '未来投影',
    mapId: 'XIII-23',
    kind: 'regional',
    requiredStage: 'T07',
    requiredPermission: 'Q8',
    requiredGateNodeId: 'CH6_N46',
    hp: 2450000,
    atk: 11200,
    def: 7900,
    attackIntervalSec: 1.22,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    phases: Object.freeze([
      {
        phaseId: 'RB18_P1',
        name: '未至星斩',
        triggerHpRatio: 1.0,
        atkMult: 1.04,
        defMult: 1.04,
        damageTakenMult: 1.0,
        counterAuthorityId: 'AUTH-01',
        counterDescription: 'AUTH-01 斩道可正面破开未至星斩',
        mechanicSummary: '高频未来剑影试探。',
      },
      {
        phaseId: 'RB18_P2',
        name: '千途分身',
        triggerHpRatio: 0.45,
        atkMult: 1.18,
        defMult: 1.12,
        damageTakenMult: 0.90,
        trueSelfSplitShieldRatio: 0.22,
        counterAuthorityId: 'AUTH-07',
        counterDescription: 'AUTH-07 归真可击碎千途分身护盾',
        mechanicSummary: '召唤未来分身护盾，需归真权能破盾。',
      },
    ]),
    firstClearDaoOrigin: 165,
    firstClearPrimalSource: 9,
    firstClearTimeCrystal: 5,
    firstClearTrueSelfMark: 1,
    firstClearDaoExp: '14000000',
  },
  {
    bossId: 'CB06',
    name: '诸世真我',
    mapId: 'XIII-24',
    kind: 'chapter',
    requiredStage: 'T07',
    requiredPermission: 'Q8',
    requiredGateNodeId: 'CH6_N58',
    hp: 6900000,
    atk: 12600,
    def: 8600,
    attackIntervalSec: 1.24,
    targetTtkMinSec: 90,
    targetTtkMaxSec: 240,
    phases: Object.freeze([
      {
        phaseId: 'CB06_P1',
        name: '万世镜界',
        triggerHpRatio: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        damageTakenMult: 1.0,
        mirrorReflectionRatio: 0.06,
        counterAuthorityId: 'AUTH-01',
        counterDescription: 'AUTH-01 斩道斩裂万世镜界初幕',
        mechanicSummary: '第一阶段：开启万世镜界，建立基础折返压制。',
      },
      {
        phaseId: 'CB06_P2',
        name: '昔日重演',
        triggerHpRatio: 0.80,
        atkMult: 1.08,
        defMult: 1.08,
        damageTakenMult: 0.95,
        healPulseRatio: 0.022,
        counterAuthorityId: 'AUTH-03',
        counterDescription: 'AUTH-03 逆岁压制昔日重演回溯回复',
        mechanicSummary: '第二阶段：重演昔日之我并周期回复生命。',
      },
      {
        phaseId: 'CB06_P3',
        name: '未来叠影',
        triggerHpRatio: 0.60,
        atkMult: 1.14,
        defMult: 1.12,
        damageTakenMult: 0.92,
        transientDaoSuppression: true,
        counterAuthorityId: 'AUTH-05',
        counterDescription: 'AUTH-05 离世剥离未来叠影的瞬时法理压制',
        mechanicSummary: '第三阶段：未来叠影施加瞬时道法压制。',
      },
      {
        phaseId: 'CB06_P4',
        name: '寂灭心劫',
        triggerHpRatio: 0.35,
        atkMult: 1.20,
        defMult: 1.16,
        damageTakenMult: 0.88,
        trueSelfSplitShieldRatio: 0.28,
        counterAuthorityId: 'AUTH-06',
        counterDescription: 'AUTH-06 寂灭瓦解心劫护盾',
        mechanicSummary: '第四阶段：凝聚真我分身护盾并提升攻防。',
      },
      {
        phaseId: 'CB06_P5',
        name: '唯一归真',
        triggerHpRatio: 0.15,
        atkMult: 1.26,
        defMult: 1.14,
        damageTakenMult: 0.92,
        healPulseRatio: 0.028,
        mirrorReflectionRatio: 0.10,
        counterAuthorityId: 'AUTH-07',
        counterDescription: 'AUTH-07 归真（A2）彻底终结诸世虚影并稳固唯一真我',
        mechanicSummary: '第五阶段：最终唯一归真对决，禁止阶段跳过。',
      },
    ]),
    firstClearDaoOrigin: 260,
    firstClearPrimalSource: 14,
    firstClearTimeCrystal: 8,
    firstClearTrueSelfMark: 2,
    firstClearDaoExp: '24000000',
  },
]);

export const CH6_MONSTER_MAP: Readonly<Record<string, V13Ch6MonsterDef>> = Object.freeze(
  Object.fromEntries(CH6_REGULAR_MONSTERS.map((m) => [m.monsterId, m]))
);

export const CH6_BOSS_MAP: Readonly<Record<V13Ch6BossDef['bossId'], V13Ch6BossDef>> = Object.freeze(
  Object.fromEntries(CH6_BOSSES.map((b) => [b.bossId, b])) as Record<V13Ch6BossDef['bossId'], V13Ch6BossDef>
);
