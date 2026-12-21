/**
 * WP-02: Four World States (当世/现世, 过去/昔世, 未来, 虚无/虚世) & Four Anchors (L1..L5)
 * + Protected Canon History Immutability Contract.
 */

import type { V13Currencies, V13PermissionLevel, V13WorldStateMode } from '../../types';

export interface V13WorldStateDef {
  readonly id: V13WorldStateMode;
  readonly displayName: string;
  readonly frozenName: string;
  readonly requiredAnchorId: string | null;
  readonly requiredAnchorMinLevel: number;
  readonly addsToMapCount: false;
}

export interface V13AnchorDef {
  readonly anchorId: 'ANCHOR-01' | 'ANCHOR-02' | 'ANCHOR-03' | 'ANCHOR-04';
  readonly name: string;
  readonly unlockMapId: 'XIII-05' | 'XIII-09' | 'XIII-17' | 'XIII-30';
  readonly requiredPermission: V13PermissionLevel;
  readonly maxLevel: 5;
  readonly scope: string;
  readonly upgradeCostsByTargetLevel: Readonly<Record<1 | 2 | 3 | 4 | 5, Partial<V13Currencies>>>;
}

export const V13_WORLD_STATES: readonly V13WorldStateDef[] = Object.freeze([
  { id: 'present', displayName: '当世', frozenName: '现世', requiredAnchorId: null, requiredAnchorMinLevel: 0, addsToMapCount: false },
  { id: 'past', displayName: '过去', frozenName: '昔世', requiredAnchorId: 'ANCHOR-01', requiredAnchorMinLevel: 1, addsToMapCount: false },
  { id: 'future', displayName: '未来', frozenName: '未来', requiredAnchorId: 'ANCHOR-01', requiredAnchorMinLevel: 1, addsToMapCount: false },
  { id: 'void', displayName: '虚无', frozenName: '虚世', requiredAnchorId: 'ANCHOR-03', requiredAnchorMinLevel: 1, addsToMapCount: false },
]);

export const V13_WORLD_STATE_MAP: Readonly<Record<V13WorldStateMode, V13WorldStateDef>> = Object.freeze(
  Object.fromEntries(V13_WORLD_STATES.map((s) => [s.id, s])) as Record<V13WorldStateMode, V13WorldStateDef>
);

export const V13_ANCHORS: readonly V13AnchorDef[] = Object.freeze([
  {
    anchorId: 'ANCHOR-01',
    name: '岁月锚点',
    unlockMapId: 'XIII-05',
    requiredPermission: 'Q2',
    maxLevel: 5,
    scope: '过去与未来世界状态切换',
    upgradeCostsByTargetLevel: {
      1: { dao_origin: 60, time_crystal: 2 },
      2: { dao_origin: 100, time_crystal: 4 },
      3: { dao_origin: 160, time_crystal: 6 },
      4: { dao_origin: 240, time_crystal: 8 },
      5: { dao_origin: 340, time_crystal: 12 },
    },
  },
  {
    anchorId: 'ANCHOR-02',
    name: '因果锚点',
    unlockMapId: 'XIII-09',
    requiredPermission: 'Q4',
    maxLevel: 5,
    scope: '因果分支投影与替代推演',
    upgradeCostsByTargetLevel: {
      1: { dao_origin: 80, karma_shard: 3 },
      2: { dao_origin: 140, karma_shard: 5 },
      3: { dao_origin: 200, karma_shard: 8 },
      4: { dao_origin: 280, karma_shard: 12 },
      5: { dao_origin: 400, karma_shard: 16 },
    },
  },
  {
    anchorId: 'ANCHOR-03',
    name: '存在锚点',
    unlockMapId: 'XIII-17',
    requiredPermission: 'Q8',
    maxLevel: 5,
    scope: '虚无世界状态与存在稳固',
    upgradeCostsByTargetLevel: {
      1: { dao_origin: 120, void_essence: 5 },
      2: { dao_origin: 200, void_essence: 8 },
      3: { dao_origin: 300, void_essence: 12 },
      4: { dao_origin: 420, void_essence: 18 },
      5: { dao_origin: 560, void_essence: 24 },
    },
  },
  {
    anchorId: 'ANCHOR-04',
    name: '超脱锚点',
    unlockMapId: 'XIII-30',
    requiredPermission: 'Q10',
    maxLevel: 5,
    scope: '诸世综合通行与超脱稳固',
    upgradeCostsByTargetLevel: {
      1: { dao_origin: 200, primal_source: 6 },
      2: { dao_origin: 320, primal_source: 10 },
      3: { dao_origin: 460, primal_source: 14 },
      4: { dao_origin: 620, primal_source: 20 },
      5: { dao_origin: 800, primal_source: 28 },
    },
  },
]);

export const V13_ANCHOR_MAP: Readonly<Record<string, V13AnchorDef>> = Object.freeze(
  Object.fromEntries(V13_ANCHORS.map((a) => [a.anchorId, a]))
);

/** Protected canon historical entities whose canonical history can NEVER be overwritten in past/future states */
export const V13_PROTECTED_CANON_ENTITIES: readonly string[] = Object.freeze([
  'CANON_HUANG_TIANDI',
  'CANON_YE_FAN',
  'CANON_CHU_FENG',
  'CANON_LIU_SHEN',
  'CANON_HENREN_DADI',
  'CANON_WUSHI_DADI',
]);
