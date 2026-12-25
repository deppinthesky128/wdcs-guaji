/**
 * WP-07: Seven Transcendence Authorities Registry (AUTH-01..AUTH-07, A0..A5).
 * Strict D03 payment contract:
 * - A1..A4 consume ZERO transcend_mark.
 * - C_AUTH_UNIFY_CERT consumes 14 transcend_mark ONCE ONLY after all 7 reach A4.
 * - A5 is post-T12 only (2 transcend_mark per authority = 14 total post-T12).
 */

import type { V13AuthorityLevel, V13Currencies, V13PermissionLevel } from '../../types';
import {
  V13_A02_AUTHORITY_COSTS,
  toV13CurrencyBagFromAll9,
  type V13All9Cost,
} from '../../economy/authority02FrozenRegistry';

export interface V13AuthorityContract {
  readonly authorityId: 'AUTH-01' | 'AUTH-02' | 'AUTH-03' | 'AUTH-04' | 'AUTH-05' | 'AUTH-06' | 'AUTH-07';
  readonly name: string;
  readonly activeSkill: string;
  readonly counterTarget: string;
  readonly unlockMapId: string;
  readonly requiredPermission: V13PermissionLevel;
  readonly spiritCost: number;
  readonly cdSec: number;
  readonly earlyA1ToA4TranscendMarkCost: 0;
  readonly unificationCertShareTranscendMark: 2;
  readonly a5DerivationDesc: string;
  readonly upgradeCostsByTargetLevel: Readonly<Record<Exclude<V13AuthorityLevel, 0>, Partial<V13Currencies>>>;
}

export const V13_UNIFICATION_CERT_TX_EVENT_ID = 'C_AUTH_UNIFY_CERT' as const;
export const V13_UNIFICATION_CERT_TRANSCEND_MARK_COST = 14 as const;

function buildAuthUpgradeCosts(
  authorityId: 'AUTH-01' | 'AUTH-02' | 'AUTH-03' | 'AUTH-04' | 'AUTH-05' | 'AUTH-06' | 'AUTH-07'
): Readonly<Record<Exclude<V13AuthorityLevel, 0>, Partial<V13Currencies>>> {
  const byLv = V13_A02_AUTHORITY_COSTS[authorityId];
  return Object.freeze({
    1: Object.freeze(toV13CurrencyBagFromAll9(byLv[1])),
    2: Object.freeze(toV13CurrencyBagFromAll9(byLv[2])),
    3: Object.freeze(toV13CurrencyBagFromAll9(byLv[3])),
    4: Object.freeze(toV13CurrencyBagFromAll9(byLv[4])), // ZERO transcend_mark!
    5: Object.freeze(toV13CurrencyBagFromAll9(byLv[5])), // Post-T12 only, 3 transcend_mark (CONF-05 / D15)
  });
}

export function getV13AuthorityUpgradeCostAll9(
  authorityId: string,
  targetLevel: Exclude<V13AuthorityLevel, 0>
): V13All9Cost | null {
  return V13_A02_AUTHORITY_COSTS[authorityId]?.[targetLevel] ?? null;
}

export const V13_SEVEN_AUTHORITIES: readonly V13AuthorityContract[] = Object.freeze([
  {
    authorityId: 'AUTH-01',
    name: '斩道',
    activeSkill: '万道皆断',
    counterTarget: '大道封锁',
    unlockMapId: 'XIII-16',
    requiredPermission: 'Q7',
    spiritCost: 25,
    cdSec: 30,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertShareTranscendMark: 2,
    a5DerivationDesc: '斩道·超脱：破除规则封锁后附加真实破甲窗口',
    upgradeCostsByTargetLevel: buildAuthUpgradeCosts('AUTH-01'),
  },
  {
    authorityId: 'AUTH-02',
    name: '断因',
    activeSkill: '因果不沾',
    counterTarget: '因果负担',
    unlockMapId: 'XIII-12',
    requiredPermission: 'Q5',
    spiritCost: 20,
    cdSec: 25,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertShareTranscendMark: 2,
    a5DerivationDesc: '断因·超脱：清除因果反噬并反弹一次规则标记',
    upgradeCostsByTargetLevel: buildAuthUpgradeCosts('AUTH-02'),
  },
  {
    authorityId: 'AUTH-03',
    name: '逆岁',
    activeSkill: '古今定锚',
    counterTarget: '岁月回溯',
    unlockMapId: 'XIII-08',
    requiredPermission: 'Q3',
    spiritCost: 25,
    cdSec: 35,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertShareTranscendMark: 2,
    a5DerivationDesc: '逆岁·超脱：稳定时间锚点并缩短下一次权能冷却',
    upgradeCostsByTargetLevel: buildAuthUpgradeCosts('AUTH-03'),
  },
  {
    authorityId: 'AUTH-04',
    name: '破命',
    activeSkill: '命由己定',
    counterTarget: '命运锁定',
    unlockMapId: 'XIII-20',
    requiredPermission: 'Q8',
    spiritCost: 25,
    cdSec: 30,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertShareTranscendMark: 2,
    a5DerivationDesc: '破命·超脱：瓦解必中命运锁定并获得一次免死护持',
    upgradeCostsByTargetLevel: buildAuthUpgradeCosts('AUTH-04'),
  },
  {
    authorityId: 'AUTH-05',
    name: '离世',
    activeSkill: '诸世无界',
    counterTarget: '世界压制',
    unlockMapId: 'XIII-17',
    requiredPermission: 'Q8',
    spiritCost: 20,
    cdSec: 25,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertShareTranscendMark: 2,
    a5DerivationDesc: '离世·超脱：豁免世界法则压制并回复微量超脱势',
    upgradeCostsByTargetLevel: buildAuthUpgradeCosts('AUTH-05'),
  },
  {
    authorityId: 'AUTH-06',
    name: '寂灭',
    activeSkill: '万物归寂',
    counterTarget: '复苏机制',
    unlockMapId: 'XIII-29',
    requiredPermission: 'Q10',
    spiritCost: 30,
    cdSec: 40,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertShareTranscendMark: 2,
    a5DerivationDesc: '寂灭·超脱：彻底截断 Boss 复苏窗口（不跳过正常阶段）',
    upgradeCostsByTargetLevel: buildAuthUpgradeCosts('AUTH-06'),
  },
  {
    authorityId: 'AUTH-07',
    name: '归真',
    activeSkill: '真我永恒',
    counterTarget: '存在消散',
    unlockMapId: 'XIII-24',
    requiredPermission: 'Q9',
    spiritCost: 25,
    cdSec: 30,
    earlyA1ToA4TranscendMarkCost: 0,
    unificationCertShareTranscendMark: 2,
    a5DerivationDesc: '归真·超脱：锁定真我存在不被抹除并稳固七权共鸣',
    upgradeCostsByTargetLevel: buildAuthUpgradeCosts('AUTH-07'),
  },
]);

export const V13_AUTHORITY_MAP: Readonly<Record<string, V13AuthorityContract>> = Object.freeze(
  Object.fromEntries(V13_SEVEN_AUTHORITIES.map((a) => [a.authorityId, a]))
);

export const V13_A5_SINGLE_AUTHORITY_TRANSCEND_MARK_COST = 3 as const;
export const V13_A5_ALL_SEVEN_TRANSCEND_MARK_TOTAL_COST = 21 as const;

/**
 * D41: Authoritative qualification tier schedule for all 7 Transcendence Authorities.
 * Strictly distinguishes qualification eligibility (A1/A2/A4) from actual unlock & paid research level.
 */
export interface V13AuthorityQualificationScheduleEntry {
  readonly authorityId: V13AuthorityContract['authorityId'];
  readonly name: string;
  readonly a1MapId: string;
  readonly a1Permission: V13PermissionLevel;
  readonly a2MapId: string;
  readonly a2Permission: V13PermissionLevel;
  readonly a4MapId: string;
  readonly a4Permission: V13PermissionLevel;
}

export const V13_AUTHORITY_QUALIFICATION_SCHEDULE: Readonly<
  Record<V13AuthorityContract['authorityId'], V13AuthorityQualificationScheduleEntry>
> = Object.freeze({
  // D44 Authoritative Qualification Schedule (reconciled across all 7 authorities; fixes 8 map-timing drifts)
  'AUTH-01': Object.freeze({ authorityId: 'AUTH-01', name: '斩道', a1MapId: 'XIII-08', a1Permission: 'Q3', a2MapId: 'XIII-15', a2Permission: 'Q6', a4MapId: 'XIII-16', a4Permission: 'Q7' }),
  'AUTH-02': Object.freeze({ authorityId: 'AUTH-02', name: '断因', a1MapId: 'XIII-09', a1Permission: 'Q4', a2MapId: 'XIII-12', a2Permission: 'Q5', a4MapId: 'XIII-20', a4Permission: 'Q8' }),
  'AUTH-03': Object.freeze({ authorityId: 'AUTH-03', name: '逆岁', a1MapId: 'XIII-05', a1Permission: 'Q2', a2MapId: 'XIII-08', a2Permission: 'Q3', a4MapId: 'XIII-12', a4Permission: 'Q5' }),
  'AUTH-04': Object.freeze({ authorityId: 'AUTH-04', name: '破命', a1MapId: 'XIII-10', a1Permission: 'Q4', a2MapId: 'XIII-20', a2Permission: 'Q8', a4MapId: 'XIII-28', a4Permission: 'Q10' }),
  'AUTH-05': Object.freeze({ authorityId: 'AUTH-05', name: '离世', a1MapId: 'XIII-17', a1Permission: 'Q8', a2MapId: 'XIII-18', a2Permission: 'Q8', a4MapId: 'XIII-20', a4Permission: 'Q8' }),
  'AUTH-06': Object.freeze({ authorityId: 'AUTH-06', name: '寂灭', a1MapId: 'XIII-21', a1Permission: 'Q8', a2MapId: 'XIII-29', a2Permission: 'Q10', a4MapId: 'XIII-29', a4Permission: 'Q10' }),
  'AUTH-07': Object.freeze({ authorityId: 'AUTH-07', name: '归真', a1MapId: 'XIII-21', a1Permission: 'Q8', a2MapId: 'XIII-24', a2Permission: 'Q9', a4MapId: 'XIII-30', a4Permission: 'Q10' }),
});

/** D44 Authoritative end-of-chapter maximum legal qualification tiers */
export const V13_D44_END_OF_CHAPTER_MAX_QUAL: Readonly<{
  readonly ch3: Readonly<Record<V13AuthorityContract['authorityId'], 0 | 1 | 2 | 4>>;
  readonly ch4: Readonly<Record<V13AuthorityContract['authorityId'], 0 | 1 | 2 | 4>>;
  readonly ch5: Readonly<Record<V13AuthorityContract['authorityId'], 0 | 1 | 2 | 4>>;
  readonly ch6: Readonly<Record<V13AuthorityContract['authorityId'], 0 | 1 | 2 | 4>>;
  readonly ch7: Readonly<Record<V13AuthorityContract['authorityId'], 0 | 1 | 2 | 4>>;
}> = Object.freeze({
  ch3: Object.freeze({ 'AUTH-01': 1, 'AUTH-02': 2, 'AUTH-03': 4, 'AUTH-04': 1, 'AUTH-05': 0, 'AUTH-06': 0, 'AUTH-07': 0 }),
  ch4: Object.freeze({ 'AUTH-01': 4, 'AUTH-02': 2, 'AUTH-03': 4, 'AUTH-04': 1, 'AUTH-05': 0, 'AUTH-06': 0, 'AUTH-07': 0 }),
  ch5: Object.freeze({ 'AUTH-01': 4, 'AUTH-02': 4, 'AUTH-03': 4, 'AUTH-04': 2, 'AUTH-05': 4, 'AUTH-06': 0, 'AUTH-07': 0 }),
  ch6: Object.freeze({ 'AUTH-01': 4, 'AUTH-02': 4, 'AUTH-03': 4, 'AUTH-04': 2, 'AUTH-05': 4, 'AUTH-06': 1, 'AUTH-07': 2 }),
  ch7: Object.freeze({ 'AUTH-01': 4, 'AUTH-02': 4, 'AUTH-03': 4, 'AUTH-04': 4, 'AUTH-05': 4, 'AUTH-06': 1, 'AUTH-07': 2 }),
});
