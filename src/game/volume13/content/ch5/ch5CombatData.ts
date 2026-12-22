/**
 * Stage XIII-CONTENT-05 (WP-01 / WP-06):
 * Chapter 5「诸世之外」Combat Registry:
 * - 15 Regular Monsters: EXACTLY 9 normal / 3 trait / 2 elite / 1 rare
 *   (cumulative Ch1..Ch5 = 45 normal / 19 second-tier / 6 third-tier / 5 fourth-tier = 75,
 *    preserving full-volume frozen 72 / 30 / 12 / 6 = 120 budget).
 * - 3 Regional Bosses: RB13 (XIII-17), RB14 (XIII-18), RB15 (XIII-19) [TTK target 25..75s]
 * - 1 Chapter Boss: CB05 存在吞噬者 (XIII-20, 5 phases, T05 legal first clear, 5-way counter matrix) [TTK target 90..240s]
 */

import type { V13PermissionLevel, V13RealmStage } from '../../types';
import type { V13Ch5MapId } from './ch5ExplorationData';

export type V13Ch5MonsterTier = 'normal' | 'trait' | 'elite' | 'rare';

export interface V13Ch5MonsterDef {
  readonly monsterId: string;
  readonly name: string;
  readonly mapId: V13Ch5MapId;
  readonly tier: V13Ch5MonsterTier;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalSec: number;
  readonly traitSummary: string;
  readonly rewardDaoOrigin: number;
  readonly rewardVoidEssence: number;
  readonly rewardKarmaShard: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch5BossPhaseDef {
  readonly phaseId: string;
  readonly name: string;
  readonly triggerHpRatio: number;
  readonly atkMult: number;
  readonly defMult: number;
  readonly damageTakenMult: number;
  readonly healPulseRatio?: number;
  /** Existence erosion pressure per boss swing during this phase */
  readonly existenceErosionPerHit?: number;
  /** Temporary Dao suppression during P2 诸法消隐 (bounded, counterable) */
  readonly transientDaoSuppression?: boolean;
  /** Fate lock burst during P3 命运吞噬 (countered by AUTH-02/AUTH-04) */
  readonly fateLockBurstMult?: number;
  /** World isolation shield during P4 诸世隔绝 (countered by AUTH-05 / ANCHOR-03) */
  readonly worldIsolationShieldRatio?: number;
  /** Counter authority or mechanism that neutralizes this phase's pressure */
  readonly counterAuthorityId: string;
  readonly counterDescription: string;
  readonly mechanicSummary: string;
}

export interface V13Ch5BossDef {
  readonly bossId: 'RB13' | 'RB14' | 'RB15' | 'CB05';
  readonly name: string;
  readonly mapId: V13Ch5MapId;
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
  readonly phases: readonly V13Ch5BossPhaseDef[];
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearVoidEssence: number;
  readonly firstClearKarmaShard: number;
  readonly firstClearDaoExp: string;
}

export const CH5_APS_MIN_INTERVAL_SEC = 0.35 as const;
export const CH5_MAX_COMBAT_TICKS = 900 as const;

export const CH5_REGULAR_MONSTERS: readonly V13Ch5MonsterDef[] = Object.freeze([
  // 9 normal
  { monsterId: 'CH5_M01', name: '界壁游影', mapId: 'XIII-17', tier: 'normal', hp: 135000, atk: 5400, def: 3100, attackIntervalSec: 1.35, traitSummary: '诸世边界常见的游离影兽', rewardDaoOrigin: 14, rewardVoidEssence: 1, rewardKarmaShard: 0, rewardDaoExp: '520000' },
  { monsterId: 'CH5_M02', name: '裂隙尘傀', mapId: 'XIII-17', tier: 'normal', hp: 142000, atk: 5600, def: 3250, attackIntervalSec: 1.35, traitSummary: '由边界崩碎法则凝聚的石傀', rewardDaoOrigin: 15, rewardVoidEssence: 1, rewardKarmaShard: 0, rewardDaoExp: '540000' },
  { monsterId: 'CH5_M03', name: '虚潮微灵', mapId: 'XIII-18', tier: 'normal', hp: 168000, atk: 6200, def: 3600, attackIntervalSec: 1.30, traitSummary: '随虚无潮汐浮沉的浅海微灵', rewardDaoOrigin: 16, rewardVoidEssence: 2, rewardKarmaShard: 0, rewardDaoExp: '600000' },
  { monsterId: 'CH5_M04', name: '暗涌吞雾兽', mapId: 'XIII-18', tier: 'normal', hp: 175000, atk: 6400, def: 3750, attackIntervalSec: 1.30, traitSummary: '在虚海暗流中潜行的雾兽', rewardDaoOrigin: 17, rewardVoidEssence: 2, rewardKarmaShard: 0, rewardDaoExp: '620000' },
  { monsterId: 'CH5_M05', name: '遗世灰兵', mapId: 'XIII-19', tier: 'normal', hp: 192000, atk: 6900, def: 4000, attackIntervalSec: 1.28, traitSummary: '失落纪元残存的守城灰兵', rewardDaoOrigin: 18, rewardVoidEssence: 1, rewardKarmaShard: 2, rewardDaoExp: '680000' },
  { monsterId: 'CH5_M06', name: '残界书灵', mapId: 'XIII-19', tier: 'normal', hp: 198000, atk: 7100, def: 4100, attackIntervalSec: 1.28, traitSummary: '盘踞藏书阁的残缺法则书灵', rewardDaoOrigin: 18, rewardVoidEssence: 1, rewardKarmaShard: 2, rewardDaoExp: '700000' },
  { monsterId: 'CH5_M07', name: '寂静行者', mapId: 'XIII-20', tier: 'normal', hp: 215000, atk: 7600, def: 4400, attackIntervalSec: 1.25, traitSummary: '永恒寂静之地的无声巡行者', rewardDaoOrigin: 20, rewardVoidEssence: 1, rewardKarmaShard: 3, rewardDaoExp: '760000' },
  { monsterId: 'CH5_M08', name: '无声碑卫', mapId: 'XIII-20', tier: 'normal', hp: 222000, atk: 7800, def: 4550, attackIntervalSec: 1.25, traitSummary: '守护断因碑林的沉寂石卫', rewardDaoOrigin: 20, rewardVoidEssence: 1, rewardKarmaShard: 3, rewardDaoExp: '780000' },
  { monsterId: 'CH5_M09', name: '寂灭星尘傀', mapId: 'XIII-20', tier: 'normal', hp: 228000, atk: 8000, def: 4650, attackIntervalSec: 1.25, traitSummary: '汇聚寂静星尘的低阶构装体', rewardDaoOrigin: 21, rewardVoidEssence: 2, rewardKarmaShard: 3, rewardDaoExp: '800000' },

  // 3 trait
  { monsterId: 'CH5_M10', name: '离世蚀潮魔', mapId: 'XIII-18', tier: 'trait', hp: 255000, atk: 8400, def: 4700, attackIntervalSec: 1.22, traitSummary: '特性：攻击附带轻微存在扰动', rewardDaoOrigin: 26, rewardVoidEssence: 3, rewardKarmaShard: 1, rewardDaoExp: '920000' },
  { monsterId: 'CH5_M11', name: '遗世回响法师', mapId: 'XIII-19', tier: 'trait', hp: 272000, atk: 8900, def: 4950, attackIntervalSec: 1.20, traitSummary: '特性：周期映照旧世法理护盾', rewardDaoOrigin: 28, rewardVoidEssence: 2, rewardKarmaShard: 4, rewardDaoExp: '980000' },
  { monsterId: 'CH5_M12', name: '命丝剪影者', mapId: 'XIII-20', tier: 'trait', hp: 290000, atk: 9400, def: 5200, attackIntervalSec: 1.18, traitSummary: '特性：擅长锁定高攻速目标并施加命压', rewardDaoOrigin: 30, rewardVoidEssence: 2, rewardKarmaShard: 5, rewardDaoExp: '1050000' },

  // 2 elite
  { monsterId: 'CH5_M13', name: '虚海深渊巨鲸', mapId: 'XIII-18', tier: 'elite', hp: 365000, atk: 10200, def: 5700, attackIntervalSec: 1.18, traitSummary: '精英：高血量厚甲与深海虚潮冲击', rewardDaoOrigin: 38, rewardVoidEssence: 5, rewardKarmaShard: 2, rewardDaoExp: '1350000' },
  { monsterId: 'CH5_M14', name: '寂静终庭执刑官', mapId: 'XIII-20', tier: 'elite', hp: 410000, atk: 11200, def: 6200, attackIntervalSec: 1.15, traitSummary: '精英：周期性压制回复并释放寂静重击', rewardDaoOrigin: 42, rewardVoidEssence: 3, rewardKarmaShard: 7, rewardDaoExp: '1500000' },

  // 1 rare
  { monsterId: 'CH5_M15', name: '界外无名渡客', mapId: 'XIII-19', tier: 'rare', hp: 485000, atk: 12000, def: 6600, attackIntervalSec: 1.12, traitSummary: '稀有：仅在遗世深处偶遇的跨世旅者残影', rewardDaoOrigin: 58, rewardVoidEssence: 6, rewardKarmaShard: 10, rewardDaoExp: '1900000' },
]);

export const CH5_BOSSES: readonly V13Ch5BossDef[] = Object.freeze([
  {
    bossId: 'RB13',
    name: '边界裂隙守卫',
    mapId: 'XIII-17',
    kind: 'regional',
    requiredStage: 'T04',
    requiredPermission: 'Q7',
    requiredGateNodeId: 'CH5_N06',
    hp: 640000,
    atk: 3450,
    def: 2950,
    attackIntervalSec: 1.32,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    phases: Object.freeze([
      {
        phaseId: 'RB13_P1',
        name: '界壁锁封',
        triggerHpRatio: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        damageTakenMult: 1.0,
        counterAuthorityId: 'AUTH-01',
        counterDescription: '斩道权能与主道爆发可直接破开界壁外壳',
        mechanicSummary: '维持诸世边界常态防线，检验T04/Q7常规入章面板。',
      },
      {
        phaseId: 'RB13_P2',
        name: '裂隙过载',
        triggerHpRatio: 0.45,
        atkMult: 1.16,
        defMult: 1.08,
        damageTakenMult: 0.94,
        healPulseRatio: 0.018,
        counterAuthorityId: 'AUTH-03',
        counterDescription: '逆岁权能与DAO-03压制其周期回复脉冲',
        mechanicSummary: '45%血量强制截断转阶段，释放边界裂隙回复与压迫斩击。',
      },
    ]),
    firstClearDaoOrigin: 130,
    firstClearPrimalSource: 6,
    firstClearVoidEssence: 12,
    firstClearKarmaShard: 0,
    firstClearDaoExp: '5000000',
  },
  {
    bossId: 'RB14',
    name: '虚无潮主',
    mapId: 'XIII-18',
    kind: 'regional',
    requiredStage: 'T05',
    requiredPermission: 'Q8',
    requiredGateNodeId: 'CH5_N26',
    hp: 960000,
    atk: 4100,
    def: 3500,
    attackIntervalSec: 1.28,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    phases: Object.freeze([
      {
        phaseId: 'RB14_P1',
        name: '无量虚潮',
        triggerHpRatio: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        damageTakenMult: 1.0,
        existenceErosionPerHit: 2,
        counterAuthorityId: 'AUTH-05',
        counterDescription: '离世权能AUTH-05大幅减缓虚潮存在侵蚀',
        mechanicSummary: '周期掀起虚无潮汐，检验T05与存在锚点协同。',
      },
      {
        phaseId: 'RB14_P2',
        name: '深海噬存',
        triggerHpRatio: 0.5,
        atkMult: 1.18,
        defMult: 1.1,
        damageTakenMult: 0.92,
        healPulseRatio: 0.02,
        existenceErosionPerHit: 3,
        counterAuthorityId: 'ANCHOR-03',
        counterDescription: '存在锚点ANCHOR-03与真我/长生续航抵消噬存压力',
        mechanicSummary: '50%血量强制截断，召唤深海虚涡并加速攻势。',
      },
    ]),
    firstClearDaoOrigin: 150,
    firstClearPrimalSource: 8,
    firstClearVoidEssence: 14,
    firstClearKarmaShard: 8,
    firstClearDaoExp: '6000000',
  },
  {
    bossId: 'RB15',
    name: '遗世残响守望者',
    mapId: 'XIII-19',
    kind: 'regional',
    requiredStage: 'T05',
    requiredPermission: 'Q8',
    requiredGateNodeId: 'CH5_N40',
    hp: 1080000,
    atk: 4350,
    def: 3750,
    attackIntervalSec: 1.25,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    phases: Object.freeze([
      {
        phaseId: 'RB15_P1',
        name: '失落星轨',
        triggerHpRatio: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        damageTakenMult: 1.0,
        counterAuthorityId: 'AUTH-02',
        counterDescription: '断因权能斩断失落星轨的叠加增益',
        mechanicSummary: '投影被遗忘诸世的星轨剑阵。',
      },
      {
        phaseId: 'RB15_P2',
        name: '纪元悲鸣',
        triggerHpRatio: 0.45,
        atkMult: 1.2,
        defMult: 1.1,
        damageTakenMult: 0.92,
        transientDaoSuppression: true,
        counterAuthorityId: 'AUTH-04',
        counterDescription: '破命权能与高频融合破除瞬时道韵扰动',
        mechanicSummary: '45%血量强制截断，引发短时遗世共鸣压制。',
      },
    ]),
    firstClearDaoOrigin: 160,
    firstClearPrimalSource: 8,
    firstClearVoidEssence: 10,
    firstClearKarmaShard: 16,
    firstClearDaoExp: '6800000',
  },
  {
    bossId: 'CB05',
    name: '存在吞噬者',
    mapId: 'XIII-20',
    kind: 'chapter',
    requiredStage: 'T05',
    requiredPermission: 'Q8',
    requiredGateNodeId: 'CH5_N55',
    hp: 2550000,
    atk: 4550,
    def: 3950,
    attackIntervalSec: 1.22,
    targetTtkMinSec: 90,
    targetTtkMaxSec: 240,
    phases: Object.freeze([
      {
        phaseId: 'CB05_P1',
        name: 'P1 存在侵蚀',
        triggerHpRatio: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        damageTakenMult: 1.0,
        existenceErosionPerHit: 2,
        counterAuthorityId: 'AUTH-05',
        counterDescription: 'AUTH-05离世权能降低存在侵蚀倍率并稳固防御',
        mechanicSummary: '开场持续释放存在侵蚀脉冲，检验存在锚点与T05基础承伤。',
      },
      {
        phaseId: 'CB05_P2',
        name: 'P2 诸法消隐',
        triggerHpRatio: 0.8,
        atkMult: 1.08,
        defMult: 1.08,
        damageTakenMult: 0.94,
        transientDaoSuppression: true,
        counterAuthorityId: 'AUTH-01',
        counterDescription: 'AUTH-01斩道权能与主辅道融合在消隐窗口维持穿透输出',
        mechanicSummary: '80%血量强制截断，削弱未成型道韵联动，考验合法构筑强度。',
      },
      {
        phaseId: 'CB05_P3',
        name: 'P3 命运吞噬',
        triggerHpRatio: 0.6,
        atkMult: 1.15,
        defMult: 1.1,
        damageTakenMult: 0.92,
        healPulseRatio: 0.02,
        fateLockBurstMult: 1.18,
        counterAuthorityId: 'AUTH-02',
        counterDescription: 'AUTH-02断因与AUTH-04破命削减命运吞噬爆发并压制自愈',
        mechanicSummary: '60%血量强制截断，发动命运吞噬重击与周期生命汲取。',
      },
      {
        phaseId: 'CB05_P4',
        name: 'P4 诸世隔绝',
        triggerHpRatio: 0.4,
        atkMult: 1.2,
        defMult: 1.14,
        damageTakenMult: 0.9,
        worldIsolationShieldRatio: 0.14,
        existenceErosionPerHit: 3,
        counterAuthorityId: 'ANCHOR-03',
        counterDescription: 'ANCHOR-03存在锚点与AUTH-05离世打破诸世隔绝护壁',
        mechanicSummary: '40%血量强制截断，构筑诸世隔绝壁垒并加剧存在消耗。',
      },
      {
        phaseId: 'CB05_P5',
        name: 'P5 不灭之证',
        triggerHpRatio: 0.2,
        atkMult: 1.26,
        defMult: 1.06,
        damageTakenMult: 1.02,
        healPulseRatio: 0.015,
        counterAuthorityId: 'AUTH-03',
        counterDescription: 'AUTH-03逆岁与BP-01..05斩杀/续航体系完成终段决胜',
        mechanicSummary: '20%血量强制截断进入终局对决，玩家若存在稳定度归零或血量耗尽则真实战败。',
      },
    ]),
    firstClearDaoOrigin: 280,
    firstClearPrimalSource: 14,
    firstClearVoidEssence: 20,
    firstClearKarmaShard: 30,
    firstClearDaoExp: '14000000',
  },
]);

export const CH5_MONSTER_MAP: Readonly<Record<string, V13Ch5MonsterDef>> = Object.freeze(
  Object.fromEntries(CH5_REGULAR_MONSTERS.map((m) => [m.monsterId, m]))
);

export const CH5_BOSS_MAP: Readonly<Record<V13Ch5BossDef['bossId'], V13Ch5BossDef>> = Object.freeze({
  RB13: CH5_BOSSES[0],
  RB14: CH5_BOSSES[1],
  RB15: CH5_BOSSES[2],
  CB05: CH5_BOSSES[3],
});
