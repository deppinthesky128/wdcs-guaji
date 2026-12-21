/**
 * Stage XIII-CONTENT-01 (WP-04):
 * Chapter 1「高原余烬」Combat Roster & 3-Phase Chapter Boss CB01:
 * - 15 Regular Monsters aligned with frozen 72普通 / 30特性 / 12精英 / 6稀有 budget:
 *   Chapter 1 exact breakdown: 9 normal (普通) + 4 trait (特性) + 1 elite (精英) + 1 rare (稀有) = 15
 * - 3 Regional Bosses (RB01, RB02, RB03) anchored to frozen boss-registry.json G2 stats
 * - 1 Chapter Boss (CB01 原初残念) with 3 phases: P1 原初显化, P2 万道沉寂, P3 祭道问心
 * - Honors 0.35s APS floor, HP truncation / no phase skip, non-recursive follow-up, finite guards, first-clear dedup.
 */

import type { Ch1OfficialMapId } from './ch1ExplorationData';

export type Ch1MonsterTier = 'normal' | 'trait' | 'elite' | 'rare';

export interface Ch1RegularMonsterDef {
  readonly monsterId: string;
  readonly mapId: Ch1OfficialMapId;
  readonly name: string;
  readonly tier: Ch1MonsterTier;
  readonly tierLabel: '普通' | '特性' | '精英' | '稀有';
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly traitMechanic: string;
  readonly daoOriginDrop: number;
  readonly daoExpDrop: string;
}

export interface Ch1BossPhaseDef {
  readonly phaseIndex: 1 | 2 | 3;
  readonly phaseId: 'P1' | 'P2' | 'P3';
  readonly name: string;
  readonly hpUpperRatio: number;
  readonly hpLowerRatio: number; // truncation floor: single hit cannot skip past this phase
  readonly atkMult: number;
  readonly defMult: number;
  readonly mechanicDescription: string;
  readonly maxFollowUpsPerTick: 0 | 1; // strictly non-recursive
}

export interface Ch1BossDef {
  readonly bossId: 'RB01' | 'RB02' | 'RB03' | 'CB01';
  readonly mapId: Ch1OfficialMapId;
  readonly name: string;
  readonly category: 'regional_boss' | 'chapter_boss';
  readonly tier: 'G2';
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly phases: readonly Ch1BossPhaseDef[];
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearDaoExp: string;
  readonly repeatClearDaoExp: string;
}

export const CH1_APS_MIN_INTERVAL_SEC = 0.35 as const;
export const CH1_MAX_COMBAT_TICKS = 600 as const;

/**
 * Frozen G2 Chapter 1 Boss base numbers (docs/design/volume13/frozen-01/boss-registry.json):
 * RB01/RB02/RB03: hp=5.878294926465397e31, atk=3.596008553597112e29, def=3.667333396226019e29
 * CB01:           hp=1.9400951456864963e32, atk=3.596008553597112e29, def=3.667333396226019e29
 */
const RB_HP = 5.878294926465397e31;
const RB_ATK = 3.596008553597112e29;
const RB_DEF = 3.667333396226019e29;
const CB01_HP = 1.9400951456864963e32;

/**
 * 15 Regular Monsters (9 normal, 4 trait, 1 elite, 1 rare) scaled cleanly below RB/CB01 for T00/G2 host panels.
 */
export const CH1_REGULAR_MONSTERS: readonly Ch1RegularMonsterDef[] = Object.freeze([
  // XIII-01 (4: 3 normal, 1 trait)
  {
    monsterId: 'M_CH1_01', mapId: 'XIII-01', name: '灰原游烬灵', tier: 'normal', tierLabel: '普通',
    hp: 6.2e30, atk: 1.45e29, def: 1.50e29, traitMechanic: '基础余烬灼烧', daoOriginDrop: 2, daoExpDrop: '80000',
  },
  {
    monsterId: 'M_CH1_02', mapId: 'XIII-01', name: '焦土残甲傀', tier: 'normal', tierLabel: '普通',
    hp: 7.0e30, atk: 1.52e29, def: 1.68e29, traitMechanic: '厚甲缓行', daoOriginDrop: 2, daoExpDrop: '85000',
  },
  {
    monsterId: 'M_CH1_03', mapId: 'XIII-01', name: '寂灭风蚀鸦', tier: 'normal', tierLabel: '普通',
    hp: 5.8e30, atk: 1.65e29, def: 1.42e29, traitMechanic: '疾风掠击', daoOriginDrop: 2, daoExpDrop: '85000',
  },
  {
    monsterId: 'M_CH1_04', mapId: 'XIII-01', name: '熔池燃灰兽', tier: 'trait', tierLabel: '特性',
    hp: 1.15e31, atk: 1.88e29, def: 1.82e29, traitMechanic: '余烬反震（受击反馈固定比例微弱火波）', daoOriginDrop: 3, daoExpDrop: '120000',
  },

  // XIII-02 (4: 2 normal, 1 trait, 1 elite)
  {
    monsterId: 'M_CH1_05', mapId: 'XIII-02', name: '断坛执念影', tier: 'normal', tierLabel: '普通',
    hp: 7.6e30, atk: 1.68e29, def: 1.62e29, traitMechanic: '残影突袭', daoOriginDrop: 2, daoExpDrop: '95000',
  },
  {
    monsterId: 'M_CH1_06', mapId: 'XIII-02', name: '黑曜守坛傀', tier: 'normal', tierLabel: '普通',
    hp: 8.5e30, atk: 1.62e29, def: 1.85e29, traitMechanic: '石甲格挡', daoOriginDrop: 2, daoExpDrop: '95000',
  },
  {
    monsterId: 'M_CH1_07', mapId: 'XIII-02', name: '逆纹噬灵体', tier: 'trait', tierLabel: '特性',
    hp: 1.28e31, atk: 2.02e29, def: 1.92e29, traitMechanic: '逆纹汲取（周期性小幅恢复护盾）', daoOriginDrop: 3, daoExpDrop: '130000',
  },
  {
    monsterId: 'M_CH1_08', mapId: 'XIII-02', name: '祭坛残阵督卫', tier: 'elite', tierLabel: '精英',
    hp: 2.15e31, atk: 2.38e29, def: 2.25e29, traitMechanic: '双纹齐鸣（每4回合强化一次重击）', daoOriginDrop: 5, daoExpDrop: '190000',
  },

  // XIII-03 (4: 2 normal, 2 trait)
  {
    monsterId: 'M_CH1_09', mapId: 'XIII-03', name: '静默灰沙灵', tier: 'normal', tierLabel: '普通',
    hp: 8.8e30, atk: 1.78e29, def: 1.76e29, traitMechanic: '滞空沙刃', daoOriginDrop: 2, daoExpDrop: '105000',
  },
  {
    monsterId: 'M_CH1_10', mapId: 'XIII-03', name: '白霜凝道傀', tier: 'normal', tierLabel: '普通',
    hp: 9.4e30, atk: 1.74e29, def: 1.96e29, traitMechanic: '霜晶硬壳', daoOriginDrop: 2, daoExpDrop: '105000',
  },
  {
    monsterId: 'M_CH1_11', mapId: 'XIII-03', name: '寂音断桥影', tier: 'trait', tierLabel: '特性',
    hp: 1.38e31, atk: 2.12e29, def: 2.02e29, traitMechanic: '无声禁制（微幅降低目标单次暴击增幅）', daoOriginDrop: 3, daoExpDrop: '140000',
  },
  {
    monsterId: 'M_CH1_12', mapId: 'XIII-03', name: '沉钟共鸣体', tier: 'trait', tierLabel: '特性',
    hp: 1.46e31, atk: 2.18e29, def: 2.12e29, traitMechanic: '静默余震（每5回合触发一次无递归余波）', daoOriginDrop: 3, daoExpDrop: '145000',
  },

  // XIII-04 (3: 2 normal, 1 rare)
  {
    monsterId: 'M_CH1_13', mapId: 'XIII-04', name: '青铜卫影·甲', tier: 'normal', tierLabel: '普通',
    hp: 1.02e31, atk: 1.95e29, def: 2.05e29, traitMechanic: '古戈横斩', daoOriginDrop: 3, daoExpDrop: '120000',
  },
  {
    monsterId: 'M_CH1_14', mapId: 'XIII-04', name: '铜锈折痕灵', tier: 'normal', tierLabel: '普通',
    hp: 1.08e31, atk: 2.02e29, def: 2.08e29, traitMechanic: '折光折射', daoOriginDrop: 3, daoExpDrop: '125000',
  },
  {
    monsterId: 'M_CH1_15', mapId: 'XIII-04', name: '原初铜痕巡游者', tier: 'rare', tierLabel: '稀有',
    hp: 2.85e31, atk: 2.65e29, def: 2.55e29, traitMechanic: '铜痕印记（稀有遭遇，携带高纯度道源与原初微尘）', daoOriginDrop: 8, daoExpDrop: '260000',
  },
]);

/**
 * 3 Regional Bosses + 1 Chapter Boss (CB01 with 3 phases).
 * First-clear reward sum:
 * - dao_origin: 30 + 30 + 30 + 60 = 150
 * - primal_source: 2 + 2 + 2 + 4 = 10
 * Combined with 48 nodes (240 / 4) + 8 main quests (160 / 8) => EXACT 550 dao_origin & 22 primal_source!
 */
const CH1_BOSSES_LIST: Ch1BossDef[] = [
  {
    bossId: 'RB01', mapId: 'XIII-01', name: '高原余烬之主', category: 'regional_boss', tier: 'G2',
    hp: RB_HP, atk: RB_ATK, def: RB_DEF,
    phases: Object.freeze([
      { phaseIndex: 1, phaseId: 'P1', name: '余烬凝聚', hpUpperRatio: 1.0, hpLowerRatio: 0.45, atkMult: 1.0, defMult: 1.0, mechanicDescription: '汇聚灰原残火，稳态灼烧试炼。', maxFollowUpsPerTick: 0 },
      { phaseIndex: 2, phaseId: 'P2', name: '残火崩鸣', hpUpperRatio: 0.45, hpLowerRatio: 0.0, atkMult: 1.12, defMult: 0.96, mechanicDescription: '触发单次余烬爆裂（无递归追击），检验祭道续航。', maxFollowUpsPerTick: 1 },
    ]),
    firstClearDaoOrigin: 30, firstClearPrimalSource: 2, firstClearDaoExp: '800000', repeatClearDaoExp: '180000',
  },
  {
    bossId: 'RB02', mapId: 'XIII-02', name: '祭坛残魂聚合体', category: 'regional_boss', tier: 'G2',
    hp: RB_HP, atk: RB_ATK, def: RB_DEF,
    phases: Object.freeze([
      { phaseIndex: 1, phaseId: 'P1', name: '无主聚魂', hpUpperRatio: 1.0, hpLowerRatio: 0.45, atkMult: 1.0, defMult: 1.02, mechanicDescription: '以残坛碎纹结盾，检验稳定破防能力。', maxFollowUpsPerTick: 0 },
      { phaseIndex: 2, phaseId: 'P2', name: '逆纹失控', hpUpperRatio: 0.45, hpLowerRatio: 0.0, atkMult: 1.14, defMult: 0.95, mechanicDescription: '逆纹反冲并附带至多一次无递归追击。', maxFollowUpsPerTick: 1 },
    ]),
    firstClearDaoOrigin: 30, firstClearPrimalSource: 2, firstClearDaoExp: '900000', repeatClearDaoExp: '200000',
  },
  {
    bossId: 'RB03', mapId: 'XIII-03', name: '万古沉寂守灵', category: 'regional_boss', tier: 'G2',
    hp: RB_HP, atk: RB_ATK, def: RB_DEF,
    phases: Object.freeze([
      { phaseIndex: 1, phaseId: 'P1', name: '静默镇域', hpUpperRatio: 1.0, hpLowerRatio: 0.45, atkMult: 1.02, defMult: 1.04, mechanicDescription: '展开静默场域，考验道心与输出稳定性。', maxFollowUpsPerTick: 0 },
      { phaseIndex: 2, phaseId: 'P2', name: '沉钟绝响', hpUpperRatio: 0.45, hpLowerRatio: 0.0, atkMult: 1.16, defMult: 0.96, mechanicDescription: '每数回合释放一次沉钟余震（上限1次追击，严禁递归）。', maxFollowUpsPerTick: 1 },
    ]),
    firstClearDaoOrigin: 30, firstClearPrimalSource: 2, firstClearDaoExp: '1000000', repeatClearDaoExp: '220000',
  },
  {
    bossId: 'CB01', mapId: 'XIII-04', name: '原初残念', category: 'chapter_boss', tier: 'G2',
    hp: CB01_HP, atk: RB_ATK, def: RB_DEF,
    phases: Object.freeze([
      {
        phaseIndex: 1, phaseId: 'P1', name: '原初显化',
        hpUpperRatio: 1.0, hpLowerRatio: 0.65, atkMult: 1.0, defMult: 1.0,
        mechanicDescription: '原初残念自青铜印记中显化，血量触及 65% 时强制截断转阶段（严禁跳阶段）。',
        maxFollowUpsPerTick: 0,
      },
      {
        phaseIndex: 2, phaseId: 'P2', name: '万道沉寂',
        hpUpperRatio: 0.65, hpLowerRatio: 0.30, atkMult: 1.12, defMult: 1.05,
        mechanicDescription: '万道沉寂压制爆发波动，血量触及 30% 时强制截断转阶段（严禁跳阶段）。',
        maxFollowUpsPerTick: 1,
      },
      {
        phaseIndex: 3, phaseId: 'P3', name: '祭道问心',
        hpUpperRatio: 0.30, hpLowerRatio: 0.0, atkMult: 1.22, defMult: 0.98,
        mechanicDescription: '祭道问心终段试炼，附带受控非递归余波与有限守卫，击败即证第一篇闭环。',
        maxFollowUpsPerTick: 1,
      },
    ]),
    firstClearDaoOrigin: 60, firstClearPrimalSource: 4, firstClearDaoExp: '1500000', repeatClearDaoExp: '320000',
  },
];

export const CH1_BOSSES: readonly Ch1BossDef[] = Object.freeze(CH1_BOSSES_LIST);

export const CH1_BOSS_MAP: Readonly<Record<Ch1BossDef['bossId'], Ch1BossDef>> = Object.freeze(
  Object.fromEntries(CH1_BOSSES.map((b) => [b.bossId, b])) as Record<Ch1BossDef['bossId'], Ch1BossDef>
);
