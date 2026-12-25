import type { V13SteleLevel } from '../../types';
import { V13_A02_STELE_LEVEL_COSTS, type V13All9Cost } from '../../economy/authority02FrozenRegistry';

export type V13SteleResonanceCategory =
  | 'COMBAT_TEMPERING'
  | 'DAO_COMPREHENSION'
  | 'KARMA_INHERITANCE'
  | 'LONGEVITY_FOUNDATION';

export interface V13LegacySteleDef {
  readonly steleId: string;
  readonly volumeNumber: number;
  readonly name: string;
  readonly hallMapId: 'XIII-H08';
  readonly primaryCategory: V13SteleResonanceCategory;
  readonly resonanceEffectsByLevel: Readonly<Record<V13SteleLevel, string>>;
  readonly longevityPointsPerLevel: number;
}

export const V13_STELE_LEVEL_NAMES: Readonly<Record<V13SteleLevel, string>> = Object.freeze({
  0: '沉寂',
  1: '初鸣',
  2: '共鸣',
  3: '长明',
  4: '永恒',
});

export interface V13SteleUpgradeCost {
  readonly targetLevel: 1 | 2 | 3 | 4;
  readonly daoOrigin: number;
  readonly primalSource: number;
  readonly timeCrystal: number;
  readonly karmaShard: number;
  readonly voidEssence: number;
  readonly trueSelfMark: number;
  readonly worldHeart: number;
  readonly transcendMark: number;
  readonly copper: number;
  readonly costAll9: V13All9Cost;
}

export const V13_STELE_UPGRADE_COSTS: readonly V13SteleUpgradeCost[] = Object.freeze(
  ([1, 2, 3, 4] as const).map((lv) => {
    const c = V13_A02_STELE_LEVEL_COSTS['ST-01'][lv];
    return Object.freeze({
      targetLevel: lv,
      daoOrigin: c.dao_origin,
      primalSource: c.primal_source,
      timeCrystal: c.time_crystal,
      karmaShard: c.karma_shard,
      voidEssence: c.void_essence,
      trueSelfMark: c.true_self_mark,
      worldHeart: c.world_heart,
      transcendMark: c.transcend_mark,
      copper: c.copper,
      costAll9: c,
    });
  })
);

const CATEGORIES: readonly V13SteleResonanceCategory[] = [
  'COMBAT_TEMPERING',
  'DAO_COMPREHENSION',
  'KARMA_INHERITANCE',
  'LONGEVITY_FOUNDATION',
];

const VOLUME_THEMES: readonly string[] = [
  '凡武淬骨', '宗师立意', '大宗师破限', '武圣御极',
  '初涉仙途', '法则初凝', '界域纵横', '仙王纪元',
  '准帝问道', '极道升华', '荒古大帝', '祭道之上', '超脱诸世',
];

export const V13_THIRTEEN_LEGACY_STELES: readonly V13LegacySteleDef[] = Object.freeze(
  Array.from({ length: 13 }, (_, idx) => {
    const vol = idx + 1;
    const steleId = `ST-${String(vol).padStart(2, '0')}`;
    const cat = CATEGORIES[idx % 4];
    const theme = VOLUME_THEMES[idx];
    return {
      steleId,
      volumeNumber: vol,
      name: `第${vol}卷长生碑·${theme}`,
      hallMapId: 'XIII-H08' as const,
      primaryCategory: cat,
      resonanceEffectsByLevel: Object.freeze({
        0: '未激活',
        1: `${theme}·初鸣(${cat})`,
        2: `${theme}·共鸣(${cat}+组合门槛)`,
        3: `${theme}·长明(${cat}深化)`,
        4: `${theme}·永恒(${cat}圆满)`,
      }),
      longevityPointsPerLevel: 10 + (vol >= 11 ? 5 : 0),
    };
  })
);
