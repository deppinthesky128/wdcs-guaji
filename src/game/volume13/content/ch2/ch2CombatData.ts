/**
 * Stage XIII-CONTENT-02 (WP-07, WP-08, WP-14): Chapter 2「万古岁月」Monsters & Bosses
 * - 15 Official Regular Monsters (9 normal / 4 trait / 1 elite / 1 rare -> Ch1+Ch2 = 18/8/2/2 of 72/30/12/6)
 * - 3 Regional Bosses: RB04 (岁月长河守灵), RB05 (太古纪元战皇残影), RB06 (未来命影)
 * - 1 Chapter Boss: CB02 (岁月守望者, 4 phases: P1 古今交错 / P2 岁月逆流 / P3 未定未来 / P4 万古归一)
 * - Strictly honors 0.35s APS floor, phase HP truncation, non-recursive pursuit, and T01 legal panel reachability.
 * - CB02 P2 岁月逆流 ONLY affects authorized transient combat state; NEVER rolls back saves/ledgers/transactions.
 * - Unopened future authority (AUTH-01 斩道 at XIII-16) is NEVER a sole mandatory counter for CB02.
 */

import type { V13Ch2MapId } from './ch2ExplorationData';

export type V13Ch2MonsterTier = 'normal' | 'trait' | 'elite' | 'rare';

export interface V13Ch2MonsterDef {
  readonly monsterId: string;
  readonly mapId: V13Ch2MapId;
  readonly name: string;
  readonly tier: V13Ch2MonsterTier;
  readonly tierLabel: string;
  readonly hpFactor: number;
  readonly atkFactor: number;
  readonly defFactor: number;
  readonly traitRule: string;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch2BossPhaseDef {
  readonly phase: 'P1' | 'P2' | 'P3' | 'P4';
  readonly name: string;
  readonly hpShare: number;
  readonly mechSec: number;
  readonly mechanicDesc: string;
  readonly counterRule: string;
  readonly transientOnly: true;
  readonly modifiesPermanentState: false;
}

export interface V13Ch2BossDef {
  readonly bossId: 'RB04' | 'RB05' | 'RB06' | 'CB02';
  readonly mapId: V13Ch2MapId;
  readonly name: string;
  readonly category: 'regional_boss' | 'chapter_boss';
  readonly tier: 'G2' | 'G3';
  readonly requiredStage: 'T01';
  readonly requiredPermission: 'Q1' | 'Q2' | 'Q3';
  readonly hpFactor: number;
  readonly atkFactor: number;
  readonly defFactor: number;
  readonly shieldPct: number;
  readonly healPct: number;
  readonly phases: readonly V13Ch2BossPhaseDef[];
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearTimeCrystal: number;
  readonly firstClearDaoExp: string;
  readonly requiresFutureUnopenedAuthority: false;
  readonly frozenAuthorityReconciliationNote?: string;
}

export const CH2_MONSTERS: readonly V13Ch2MonsterDef[] = Object.freeze([
  // XIII-05 (4): 3 normal, 1 trait
  { monsterId: 'M_CH2_01', mapId: 'XIII-05', name: '时沙游影', tier: 'normal', tierLabel: '普通', hpFactor: 1.0, atkFactor: 0.24, defFactor: 0.26, traitRule: '顺潮快袭', rewardDaoOrigin: 4, rewardPrimalSource: 0, rewardTimeCrystal: 0, rewardDaoExp: '80000' },
  { monsterId: 'M_CH2_02', mapId: 'XIII-05', name: '长河浪傀', tier: 'normal', tierLabel: '普通', hpFactor: 1.1, atkFactor: 0.25, defFactor: 0.28, traitRule: '潮汐护膜', rewardDaoOrigin: 4, rewardPrimalSource: 0, rewardTimeCrystal: 0, rewardDaoExp: '85000' },
  { monsterId: 'M_CH2_03', mapId: 'XIII-05', name: '断晷蚀灵', tier: 'normal', tierLabel: '普通', hpFactor: 1.15, atkFactor: 0.26, defFactor: 0.28, traitRule: '延迟回弹', rewardDaoOrigin: 4, rewardPrimalSource: 0, rewardTimeCrystal: 0, rewardDaoExp: '88000' },
  { monsterId: 'M_CH2_04', mapId: 'XIII-05', name: '偏移乱流妖', tier: 'trait', tierLabel: '特性', hpFactor: 1.35, atkFactor: 0.28, defFactor: 0.30, traitRule: '短暂攻速扰动（严格不突破 0.35s 玩家攻速下限语义）', rewardDaoOrigin: 5, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '105000' },

  // XIII-06 (4): 2 normal, 1 trait, 1 elite
  { monsterId: 'M_CH2_05', mapId: 'XIII-06', name: '太古石林卫', tier: 'normal', tierLabel: '普通', hpFactor: 1.2, atkFactor: 0.27, defFactor: 0.30, traitRule: '古碑坚甲', rewardDaoOrigin: 5, rewardPrimalSource: 0, rewardTimeCrystal: 0, rewardDaoExp: '95000' },
  { monsterId: 'M_CH2_06', mapId: 'XIII-06', name: '残响伪卒', tier: 'normal', tierLabel: '普通', hpFactor: 1.22, atkFactor: 0.27, defFactor: 0.29, traitRule: '虚实交替', rewardDaoOrigin: 5, rewardPrimalSource: 0, rewardTimeCrystal: 0, rewardDaoExp: '98000' },
  { monsterId: 'M_CH2_07', mapId: 'XIII-06', name: '蜃楼幻史体', tier: 'trait', tierLabel: '特性', hpFactor: 1.45, atkFactor: 0.30, defFactor: 0.32, traitRule: '虚假残响护盾（锚点校准可击破）', rewardDaoOrigin: 6, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '115000' },
  { monsterId: 'M_CH2_08', mapId: 'XIII-06', name: '纪元断代督军', tier: 'elite', tierLabel: '精英', hpFactor: 1.75, atkFactor: 0.33, defFactor: 0.35, traitRule: '双段纪元镇压（非递归追击校验）', rewardDaoOrigin: 8, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '145000' },

  // XIII-07 (4): 2 normal, 2 trait
  { monsterId: 'M_CH2_09', mapId: 'XIII-07', name: '镜廊折影灵', tier: 'normal', tierLabel: '普通', hpFactor: 1.28, atkFactor: 0.28, defFactor: 0.31, traitRule: '镜面折射', rewardDaoOrigin: 5, rewardPrimalSource: 0, rewardTimeCrystal: 0, rewardDaoExp: '105000' },
  { monsterId: 'M_CH2_10', mapId: 'XIII-07', name: '昔世钟影傀', tier: 'normal', tierLabel: '普通', hpFactor: 1.32, atkFactor: 0.29, defFactor: 0.32, traitRule: '昔世余震', rewardDaoOrigin: 5, rewardPrimalSource: 0, rewardTimeCrystal: 0, rewardDaoExp: '108000' },
  { monsterId: 'M_CH2_11', mapId: 'XIII-07', name: '三态错位灵', tier: 'trait', tierLabel: '特性', hpFactor: 1.52, atkFactor: 0.31, defFactor: 0.33, traitRule: '界态偏移护盾（当前界态共振破盾）', rewardDaoOrigin: 6, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '125000' },
  { monsterId: 'M_CH2_12', mapId: 'XIII-07', name: '未定叠影兽', tier: 'trait', tierLabel: '特性', hpFactor: 1.58, atkFactor: 0.32, defFactor: 0.34, traitRule: '未来闪避窗口（稳定节奏必中）', rewardDaoOrigin: 6, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '130000' },

  // XIII-08 (3): 2 normal, 1 rare
  { monsterId: 'M_CH2_13', mapId: 'XIII-08', name: '灰雾时序灵', tier: 'normal', tierLabel: '普通', hpFactor: 1.38, atkFactor: 0.30, defFactor: 0.33, traitRule: '灰雾迟滞', rewardDaoOrigin: 6, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '120000' },
  { monsterId: 'M_CH2_14', mapId: 'XIII-08', name: '沙漏守阶傀', tier: 'normal', tierLabel: '普通', hpFactor: 1.42, atkFactor: 0.31, defFactor: 0.34, traitRule: '沙漏重击', rewardDaoOrigin: 6, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '125000' },
  { monsterId: 'M_CH2_15', mapId: 'XIII-08', name: '未至星轨巡游者', tier: 'rare', tierLabel: '稀有', hpFactor: 1.95, atkFactor: 0.35, defFactor: 0.36, traitRule: '未来分岔幻步（锚点稳态破除幻影）', rewardDaoOrigin: 10, rewardPrimalSource: 1, rewardTimeCrystal: 2, rewardDaoExp: '180000' },
]);

export const CH2_BOSSES: readonly V13Ch2BossDef[] = Object.freeze([
  {
    bossId: 'RB04',
    mapId: 'XIII-05',
    name: '岁月长河守灵',
    category: 'regional_boss',
    tier: 'G2',
    requiredStage: 'T01',
    requiredPermission: 'Q1',
    hpFactor: 6.6,
    atkFactor: 0.32,
    defFactor: 0.34,
    shieldPct: 0.05,
    healPct: 0,
    phases: [
      {
        phase: 'P1', name: '河岸流沙', hpShare: 0.5, mechSec: 6,
        mechanicDesc: '唤起流沙护膜并每九息释放一次时潮冲击。',
        counterRule: '凭借当世坐标稳态窗口集中爆发破盾。',
        transientOnly: true, modifiesPermanentState: false,
      },
      {
        phase: 'P2', name: '时潮逆压', hpShare: 0.5, mechSec: 6,
        mechanicDesc: '加速河水流速并试图制造瞬态偏移，仅作用于本场战斗瞬态条。',
        counterRule: '保持 T01 节奏输出，跨阶段严格执行血线截断。',
        transientOnly: true, modifiesPermanentState: false,
      },
    ],
    firstClearDaoOrigin: 20,
    firstClearPrimalSource: 1,
    firstClearTimeCrystal: 1,
    firstClearDaoExp: '900000',
    requiresFutureUnopenedAuthority: false,
  },
  {
    bossId: 'RB05',
    mapId: 'XIII-06',
    name: '太古纪元战皇残影',
    category: 'regional_boss',
    tier: 'G2',
    requiredStage: 'T01',
    requiredPermission: 'Q2',
    hpFactor: 6.4,
    atkFactor: 0.34,
    defFactor: 0.36,
    shieldPct: 0.05,
    healPct: 0,
    phases: [
      {
        phase: 'P1', name: '残响投影', hpShare: 0.5, mechSec: 6,
        mechanicDesc: '召唤虚实两道纪元战阵投影（非原著真人，严守历史保护）。',
        counterRule: '利用四象辨真仪习得的真伪鉴别规律直击核心残影。',
        transientOnly: true, modifiesPermanentState: false,
      },
      {
        phase: 'P2', name: '纪元余威', hpShare: 0.5, mechSec: 6,
        mechanicDesc: '释放太古战鼓震荡，触发护盾并试探防线。',
        counterRule: '以锚点稳态硬抗震荡并在余威空隙完成斩杀。',
        transientOnly: true, modifiesPermanentState: false,
      },
    ],
    firstClearDaoOrigin: 22,
    firstClearPrimalSource: 1,
    firstClearTimeCrystal: 1,
    firstClearDaoExp: '1000000',
    requiresFutureUnopenedAuthority: false,
  },
  {
    bossId: 'RB06',
    mapId: 'XIII-07',
    name: '未来命影',
    category: 'regional_boss',
    tier: 'G3',
    requiredStage: 'T01',
    requiredPermission: 'Q2',
    hpFactor: 7.0,
    atkFactor: 0.36,
    defFactor: 0.37,
    shieldPct: 0.05,
    healPct: 0,
    phases: [
      {
        phase: 'P1', name: '三态折射', hpShare: 0.5, mechSec: 6,
        mechanicDesc: '在当世、过去、未来三态投影间短暂折射位移。',
        counterRule: '依托 XIII-07 三态校准密钥锁定当世主频真身。',
        transientOnly: true, modifiesPermanentState: false,
      },
      {
        phase: 'P2', name: '未定分支', hpShare: 0.5, mechSec: 6,
        mechanicDesc: '分裂出未定分支幻影，尝试延缓战斗结算。',
        counterRule: '保持 0.35s 攻速下限内的连续输出与非递归追击节奏击破。',
        transientOnly: true, modifiesPermanentState: false,
      },
    ],
    firstClearDaoOrigin: 24,
    firstClearPrimalSource: 1,
    firstClearTimeCrystal: 1,
    firstClearDaoExp: '1100000',
    requiresFutureUnopenedAuthority: false,
  },
  {
    bossId: 'CB02',
    mapId: 'XIII-08',
    name: '岁月守望者',
    category: 'chapter_boss',
    tier: 'G2',
    requiredStage: 'T01',
    requiredPermission: 'Q2',
    hpFactor: 24.5,
    atkFactor: 0.36,
    defFactor: 0.39,
    shieldPct: 0.08,
    healPct: 0.02,
    phases: [
      {
        phase: 'P1', name: '古今交错', hpShare: 0.20, mechSec: 8,
        mechanicDesc: '交错投影过去与当世攻势，每段严格执行阶段血线截断。',
        counterRule: '以岁月锚点 L1 稳固当世坐标，于交错间隙稳定输出。',
        transientOnly: true, modifiesPermanentState: false,
      },
      {
        phase: 'P2', name: '岁月逆流', hpShare: 0.25, mechSec: 9,
        mechanicDesc: '发动瞬态时间回溯波纹：仅小幅回弹 Boss 瞬态护盾与本场瞬态计时，严禁回滚永久存档、资源账本或已提交事务。',
        counterRule: '锚点稳态压制逆流振幅（无需未开放的未来章节权能 AUTH-01 斩道即可合法反制）。',
        transientOnly: true, modifiesPermanentState: false,
      },
      {
        phase: 'P3', name: '未定未来', hpShare: 0.25, mechSec: 9,
        mechanicDesc: '展开三重未来可能性屏障，若未及时稳住节奏将触发有限瞬态回血（<= 2%）。',
        counterRule: '凭 P03 岁月证明共鸣与 T01 构筑爆发击破未定屏障。',
        transientOnly: true, modifiesPermanentState: false,
      },
      {
        phase: 'P4', name: '万古归一', hpShare: 0.30, mechSec: 10,
        mechanicDesc: '汇聚万古时序展开终极守望检验，考验续航与稳定输出循环。',
        counterRule: '维持非递归追击与合法攻速下限节奏完成收束，首胜唯一不可重复领取。',
        transientOnly: true, modifiesPermanentState: false,
      },
    ],
    firstClearDaoOrigin: 36,
    firstClearPrimalSource: 2,
    firstClearTimeCrystal: 2,
    firstClearDaoExp: '2000000',
    requiresFutureUnopenedAuthority: false,
    frozenAuthorityReconciliationNote:
      'D33/WP-05/WP-08 权威对账：冻结静态表中 CB02 标注 reqStage=T02/reqQ=Q3 且 AUTH-01(斩道)位于 XIII-16；依据 WP-05/WP-08 正式授权，T01+Q2(完成岁月试炼)即可合法挑战 CB02 并取得 T02 突破前所需资格，且不以未解锁权能作为唯一必需反制。',
  },
]);

export const CH2_MONSTER_MAP = Object.freeze(Object.fromEntries(CH2_MONSTERS.map((m) => [m.monsterId, m])));
export const CH2_BOSS_MAP = Object.freeze(Object.fromEntries(CH2_BOSSES.map((b) => [b.bossId, b])));

export const CH2_COMBAT_BUDGET_SUMMARY = Object.freeze({
  regularMonsterTotal: CH2_MONSTERS.length,
  normalCount: CH2_MONSTERS.filter((m) => m.tier === 'normal').length,
  traitCount: CH2_MONSTERS.filter((m) => m.tier === 'trait').length,
  eliteCount: CH2_MONSTERS.filter((m) => m.tier === 'elite').length,
  rareCount: CH2_MONSTERS.filter((m) => m.tier === 'rare').length,
  regionalBossCount: CH2_BOSSES.filter((b) => b.category === 'regional_boss').length,
  chapterBossCount: CH2_BOSSES.filter((b) => b.category === 'chapter_boss').length,
});
