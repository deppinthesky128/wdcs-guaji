import type { V13EndingId } from '../../types';

export type V13CanonicalEndingId = 'eternal_guardian' | 'transcend_all_worlds' | 'eternal_longevity';

export interface V13EndingDef {
  readonly endingId: V13CanonicalEndingId;
  readonly legacyAliasId: 'END-01' | 'END-02' | 'END-03';
  readonly rank: 1 | 2 | 3;
  readonly name: string;
  readonly titleGranted: string;
  readonly autoSelectedAfterBoss: false;
  readonly reversibleOrUpgradeable: boolean;
  readonly rewardDaoOrigin: number;
  readonly rewardTranscendMark: number;
}

export const V13_THREE_OFFICIAL_ENDINGS: readonly V13EndingDef[] = Object.freeze([
  {
    endingId: 'eternal_guardian',
    legacyAliasId: 'END-01',
    rank: 1,
    name: '万古守望',
    titleGranted: '万古守望者',
    autoSelectedAfterBoss: false,
    reversibleOrUpgradeable: true,
    rewardDaoOrigin: 500,
    rewardTranscendMark: 2,
  },
  {
    endingId: 'transcend_all_worlds',
    legacyAliasId: 'END-02',
    rank: 2,
    name: '超脱诸世',
    titleGranted: '超脱诸世',
    autoSelectedAfterBoss: false,
    reversibleOrUpgradeable: true,
    rewardDaoOrigin: 1200,
    rewardTranscendMark: 4,
  },
  {
    endingId: 'eternal_longevity',
    legacyAliasId: 'END-03',
    rank: 3,
    name: '万古长生',
    titleGranted: '万古长生',
    autoSelectedAfterBoss: false,
    reversibleOrUpgradeable: false,
    rewardDaoOrigin: 2000,
    rewardTranscendMark: 6,
  },
]);

export function canonicalizeEndingId(id: V13EndingId): V13CanonicalEndingId {
  if (id === 'END-01' || id === 'eternal_guardian') return 'eternal_guardian';
  if (id === 'END-02' || id === 'transcend_all_worlds') return 'transcend_all_worlds';
  return 'eternal_longevity';
}

export function getEndingRank(id: V13EndingId | null): number {
  if (!id) return 0;
  const c = canonicalizeEndingId(id);
  return c === 'eternal_guardian' ? 1 : c === 'transcend_all_worlds' ? 2 : 3;
}
