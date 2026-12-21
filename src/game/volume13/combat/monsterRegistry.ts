/**
 * Stage XIII-IMPL-3 WP-07: Volume 13 Regular Monster Registry (120 Templates).
 * Strictly frozen distribution: 72 normal / 30 elite / 12 rare / 6 disaster = 120.
 * Bound to the 24 Volume 13 maps (XIII-01..XIII-24).
 */

export type V13MonsterTier = 'normal' | 'elite' | 'rare' | 'disaster';
export type V13CanonicalMonsterTier = 'normal' | 'trait' | 'elite' | 'rare';
export type V13CanonicalMonsterTierZh = '普通' | '特性' | '精英' | '稀有';

export const V13_MONSTER_TIER_SEMANTIC_MAP: Readonly<
  Record<
    V13MonsterTier,
    {
      readonly canonicalTier: V13CanonicalMonsterTier;
      readonly canonicalTierZh: V13CanonicalMonsterTierZh;
      readonly frozenBudgetCount: number;
      readonly ttkTargetSec: readonly [number, number];
      readonly dropCategory: string;
      readonly rarityRank: 1 | 2 | 3 | 4;
    }
  >
> = Object.freeze({
  normal: Object.freeze({
    canonicalTier: 'normal',
    canonicalTierZh: '普通',
    frozenBudgetCount: 72,
    ttkTargetSec: [3, 8] as const,
    dropCategory: 'STANDARD_DAO_ORIGIN',
    rarityRank: 1 as const,
  }),
  elite: Object.freeze({
    canonicalTier: 'trait',
    canonicalTierZh: '特性',
    frozenBudgetCount: 30,
    ttkTargetSec: [8, 18] as const,
    dropCategory: 'TRAIT_MATERIAL_AND_ORIGIN',
    rarityRank: 2 as const,
  }),
  rare: Object.freeze({
    canonicalTier: 'elite',
    canonicalTierZh: '精英',
    frozenBudgetCount: 12,
    ttkTargetSec: [18, 35] as const,
    dropCategory: 'ELITE_ESSENCE_AND_SHARD',
    rarityRank: 3 as const,
  }),
  disaster: Object.freeze({
    canonicalTier: 'rare',
    canonicalTierZh: '稀有',
    frozenBudgetCount: 6,
    ttkTargetSec: [35, 65] as const,
    dropCategory: 'RARE_SOURCE_AND_CRYSTAL',
    rarityRank: 4 as const,
  }),
});

export interface V13MonsterTemplate {
  readonly monsterId: string;
  readonly name: string;
  readonly tier: V13MonsterTier;
  readonly mapId: string;
  readonly chapterIndex: number;
  readonly baseHpScale: number;
  readonly baseAtkScale: number;
  readonly baseDefScale: number;
  readonly ruleTag: string;
  readonly daoOriginDropBase: number;
}

const RULE_TAGS = [
  '道韵侵蚀',
  '岁月迟滞',
  '空间折跃',
  '因果纠缠',
  '轮回护膜',
  '虚无吞噬',
  '寂灭余波',
  '原初共鸣',
] as const;

function build120Monsters(): readonly V13MonsterTemplate[] {
  const out: V13MonsterTemplate[] = [];
  let seq = 1;
  const pad3 = (n: number) => String(n).padStart(3, '0');

  // 72 normal (3 per map across 24 maps)
  for (let m = 1; m <= 24; m++) {
    const mapId = `XIII-${String(m).padStart(2, '0')}`;
    const ch = Math.min(7, Math.ceil(m / 3.5));
    for (let k = 1; k <= 3; k++) {
      out.push(
        Object.freeze({
          monsterId: `MON-${pad3(seq)}`,
          name: `诸世巡界兽·${mapId}-${k}`,
          tier: 'normal' as const,
          mapId,
          chapterIndex: ch,
          baseHpScale: Number((1.0 + m * 0.18 + k * 0.05).toFixed(3)),
          baseAtkScale: Number((1.0 + m * 0.12).toFixed(3)),
          baseDefScale: Number((1.0 + m * 0.1).toFixed(3)),
          ruleTag: RULE_TAGS[(seq - 1) % RULE_TAGS.length],
          daoOriginDropBase: 12 + m * 2,
        })
      );
      seq++;
    }
  }

  // 30 elite (1 per map for 24 maps + 6 extra on maps 19..24)
  for (let i = 0; i < 30; i++) {
    const m = i < 24 ? i + 1 : 19 + (i - 24);
    const mapId = `XIII-${String(m).padStart(2, '0')}`;
    const ch = Math.min(7, Math.ceil(m / 3.5));
    out.push(
      Object.freeze({
        monsterId: `MON-${pad3(seq)}`,
        name: `纪元镇域精英·${mapId}-${i >= 24 ? 2 : 1}`,
        tier: 'elite' as const,
        mapId,
        chapterIndex: ch,
        baseHpScale: Number((3.4 + m * 0.42).toFixed(3)),
        baseAtkScale: Number((1.85 + m * 0.18).toFixed(3)),
        baseDefScale: Number((1.65 + m * 0.15).toFixed(3)),
        ruleTag: RULE_TAGS[(seq - 1) % RULE_TAGS.length],
        daoOriginDropBase: 36 + m * 4,
      })
    );
    seq++;
  }

  // 12 rare (every 2nd map)
  for (let i = 0; i < 12; i++) {
    const m = i * 2 + 2;
    const mapId = `XIII-${String(m).padStart(2, '0')}`;
    const ch = Math.min(7, Math.ceil(m / 3.5));
    out.push(
      Object.freeze({
        monsterId: `MON-${pad3(seq)}`,
        name: `异象稀有道灵·${mapId}`,
        tier: 'rare' as const,
        mapId,
        chapterIndex: ch,
        baseHpScale: Number((7.5 + m * 0.75).toFixed(3)),
        baseAtkScale: Number((2.6 + m * 0.24).toFixed(3)),
        baseDefScale: Number((2.4 + m * 0.2).toFixed(3)),
        ruleTag: RULE_TAGS[(seq - 1) % RULE_TAGS.length],
        daoOriginDropBase: 85 + m * 6,
      })
    );
    seq++;
  }

  // 6 disaster (maps 4, 8, 12, 16, 20, 24)
  for (let i = 0; i < 6; i++) {
    const m = (i + 1) * 4;
    const mapId = `XIII-${String(m).padStart(2, '0')}`;
    const ch = Math.min(7, Math.ceil(m / 3.5));
    out.push(
      Object.freeze({
        monsterId: `MON-${pad3(seq)}`,
        name: `诸世劫难凶煞·${mapId}`,
        tier: 'disaster' as const,
        mapId,
        chapterIndex: ch,
        baseHpScale: Number((16.0 + m * 1.4).toFixed(3)),
        baseAtkScale: Number((3.6 + m * 0.3).toFixed(3)),
        baseDefScale: Number((3.2 + m * 0.25).toFixed(3)),
        ruleTag: RULE_TAGS[(seq - 1) % RULE_TAGS.length],
        daoOriginDropBase: 180 + m * 10,
      })
    );
    seq++;
  }

  return Object.freeze(out);
}

export const V13_MONSTER_TEMPLATES: readonly V13MonsterTemplate[] = build120Monsters();

export const V13_MONSTER_TEMPLATE_MAP: Readonly<Record<string, V13MonsterTemplate>> = Object.freeze(
  Object.fromEntries(V13_MONSTER_TEMPLATES.map((m) => [m.monsterId, m]))
);

export function getV13MonsterDistribution() {
  const counts: Record<V13MonsterTier, number> = { normal: 0, elite: 0, rare: 0, disaster: 0 };
  for (const m of V13_MONSTER_TEMPLATES) {
    counts[m.tier]++;
  }
  return {
    total: V13_MONSTER_TEMPLATES.length,
    ...counts,
  };
}

export function getV13CanonicalMonsterDistribution() {
  const counts: Record<V13CanonicalMonsterTier, number> = { normal: 0, trait: 0, elite: 0, rare: 0 };
  for (const m of V13_MONSTER_TEMPLATES) {
    const mapped = V13_MONSTER_TIER_SEMANTIC_MAP[m.tier].canonicalTier;
    counts[mapped]++;
  }
  return {
    total: V13_MONSTER_TEMPLATES.length,
    categoryCount: 4 as const,
    normal_普通: counts.normal,
    trait_特性: counts.trait,
    elite_精英: counts.elite,
    rare_稀有: counts.rare,
    ...counts,
  };
}
