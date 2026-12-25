import React from 'react';
import {
  V13All9Cost,
  V13_ALL9_RESOURCE_ORDER,
  Volume13State,
  isOriginReconstructionReserveActive,
} from '../../../game/volume13';

export const V13_RESOURCE_LABELS: Readonly<Record<keyof V13All9Cost, string>> = {
  dao_origin: '大道精华',
  primal_source: '原初道源',
  time_crystal: '岁月结晶',
  karma_shard: '因果碎片',
  void_essence: '虚无精华',
  true_self_mark: '真我印记',
  world_heart: '世界之心',
  transcend_mark: '超脱印记',
  copper: '铜钱',
};

export function formatV13All9CostShort(cost: V13All9Cost | null | undefined): string {
  if (!cost) return '—';
  const parts: string[] = [];
  for (const key of V13_ALL9_RESOURCE_ORDER) {
    const val = cost[key] ?? 0;
    if (val > 0) {
      parts.push(`${V13_RESOURCE_LABELS[key]} ${val}`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : '免费（正式零成本）';
}

interface Props {
  readonly cost: V13All9Cost | null | undefined;
  readonly state: Volume13State;
  readonly hostCopper?: number;
  readonly freeLabel?: string;
  readonly testId?: string;
}

export const V13All9CostBadge: React.FC<Props> = ({
  cost,
  state,
  hostCopper = 0,
  freeLabel = '免费（正式零成本）',
  testId,
}) => {
  if (!cost) return null;
  const nonZero = V13_ALL9_RESOURCE_ORDER.filter((k) => (cost[k] ?? 0) > 0);
  if (nonZero.length === 0) {
    return (
      <span
        data-testid={testId}
        style={{
          display: 'inline-block',
          fontSize: '0.76rem',
          padding: '2px 6px',
          borderRadius: 4,
          background: 'rgba(110, 210, 150, 0.16)',
          border: '1px solid rgba(110, 210, 150, 0.4)',
        }}
      >
        {freeLabel}
      </span>
    );
  }

  const reserveActive = isOriginReconstructionReserveActive(state);
  const reserveBlocked =
    reserveActive &&
    ((cost.world_heart > 0 && state.currencies.world_heart - cost.world_heart < 4) ||
      (cost.transcend_mark > 0 && state.currencies.transcend_mark - cost.transcend_mark < 8));

  return (
    <span
      data-testid={testId}
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        gap: 4,
        alignItems: 'center',
        fontSize: '0.75rem',
      }}
    >
      {nonZero.map((k) => {
        const need = cost[k];
        const have = k === 'copper' ? hostCopper : state.currencies[k];
        const deficit = Math.max(0, need - have);
        return (
          <span
            key={k}
            style={{
              padding: '1px 5px',
              borderRadius: 4,
              background: deficit > 0 ? 'rgba(235, 95, 95, 0.18)' : 'rgba(226, 200, 150, 0.12)',
              border: `1px solid ${deficit > 0 ? 'rgba(235, 95, 95, 0.5)' : 'rgba(226, 200, 150, 0.3)'}`,
            }}
          >
            {V13_RESOURCE_LABELS[k]} {need}
            {deficit > 0 ? ` (缺${deficit})` : ''}
          </span>
        );
      })}
      {reserveBlocked && (
        <span
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            background: 'rgba(240, 180, 60, 0.2)',
            border: '1px solid rgba(240, 180, 60, 0.55)',
          }}
        >
          D124留存保护
        </span>
      )}
    </span>
  );
};
