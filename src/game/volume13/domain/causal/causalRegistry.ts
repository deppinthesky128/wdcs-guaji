/**
 * WP-03: Seven-Branch Causal Tree Registry (7 branches x 12 logic nodes = 84 unique nodes, C0..C6).
 * Strictly excluded from the 560 exploration node budget.
 */

import { V13Registry } from '../../registry';
import type { V13Currencies, V13PermissionLevel } from '../../types';

export type V13CausalNodeRole =
  | 'ORIGIN'
  | 'INVESTIGATION'
  | 'CHOICE'
  | 'OUTCOME'
  | 'CONVERGENCE'
  | 'PERFECTION';

export interface V13CausalNodeContract {
  readonly nodeId: string;
  readonly branchId: string;
  readonly indexInBranch: number; // 1..12
  readonly role: V13CausalNodeRole;
  readonly pairedChoiceNodeId?: string;
}

export interface V13CausalBranchContract {
  readonly branchId: string;
  readonly name: string;
  readonly shortName: string;
  readonly inheritanceId: string;
  readonly inheritanceName: string;
  readonly requiredPermission: V13PermissionLevel;
  readonly inheritanceReward: Partial<V13Currencies>;
  readonly nodes: readonly V13CausalNodeContract[];
}

const BRANCH_META: Record<
  string,
  { shortName: string; inheritanceId: string; inheritanceName: string; reqPerm: V13PermissionLevel; reward: Partial<V13Currencies> }
> = {
  'CT-B01': { shortName: '初心', inheritanceId: 'INH-CT-B01', inheritanceName: '武道初心', reqPerm: 'Q4', reward: { dao_origin: 120, karma_shard: 6 } },
  'CT-B02': { shortName: '岁月', inheritanceId: 'INH-CT-B02', inheritanceName: '古今同辉', reqPerm: 'Q4', reward: { dao_origin: 120, time_crystal: 6 } },
  'CT-B03': { shortName: '众生', inheritanceId: 'INH-CT-B03', inheritanceName: '众生长明', reqPerm: 'Q4', reward: { dao_origin: 120, karma_shard: 8 } },
  'CT-B04': { shortName: '大道', inheritanceId: 'INH-CT-B04', inheritanceName: '万道相生', reqPerm: 'Q6', reward: { dao_origin: 160, primal_source: 8 } },
  'CT-B05': { shortName: '命运', inheritanceId: 'INH-CT-B05', inheritanceName: '命由己定', reqPerm: 'Q4', reward: { dao_origin: 160, karma_shard: 10 } },
  'CT-B06': { shortName: '真我', inheritanceId: 'INH-CT-B06', inheritanceName: '真我不灭', reqPerm: 'Q8', reward: { dao_origin: 200, true_self_mark: 3 } },
  'CT-B07': { shortName: '原初', inheritanceId: 'INH-CT-B07', inheritanceName: '原初归一', reqPerm: 'Q9', reward: { dao_origin: 240, primal_source: 12 } },
};

function roleForIndex(idx1Based: number): V13CausalNodeRole {
  if (idx1Based === 1) return 'ORIGIN';
  if (idx1Based >= 2 && idx1Based <= 4) return 'INVESTIGATION';
  if (idx1Based >= 5 && idx1Based <= 7) return 'CHOICE';
  if (idx1Based >= 8 && idx1Based <= 10) return 'OUTCOME';
  if (idx1Based === 11) return 'CONVERGENCE';
  return 'PERFECTION';
}

export const V13_CAUSAL_BRANCHES: readonly V13CausalBranchContract[] = Object.freeze(
  V13Registry.causalTreeBranches.map((b) => {
    const meta = BRANCH_META[b.id] ?? {
      shortName: b.name,
      inheritanceId: `INH-${b.id}`,
      inheritanceName: b.name,
      reqPerm: 'Q4' as V13PermissionLevel,
      reward: { dao_origin: 100 },
    };
    const nodes: V13CausalNodeContract[] = b.nodeIds.map((nid, idx) => {
      const i1 = idx + 1;
      const role = roleForIndex(i1);
      return Object.freeze({
        nodeId: nid,
        branchId: b.id,
        indexInBranch: i1,
        role,
        pairedChoiceNodeId: role === 'OUTCOME' ? b.nodeIds[idx - 3] : undefined,
      });
    });
    return Object.freeze({
      branchId: b.id,
      name: b.name,
      shortName: meta.shortName,
      inheritanceId: meta.inheritanceId,
      inheritanceName: meta.inheritanceName,
      requiredPermission: meta.reqPerm,
      inheritanceReward: meta.reward,
      nodes: Object.freeze(nodes),
    });
  })
);

export const V13_CAUSAL_BRANCH_MAP: Readonly<Record<string, V13CausalBranchContract>> = Object.freeze(
  Object.fromEntries(V13_CAUSAL_BRANCHES.map((b) => [b.branchId, b]))
);

export const V13_CAUSAL_ALL_NODES: readonly V13CausalNodeContract[] = Object.freeze(
  V13_CAUSAL_BRANCHES.flatMap((b) => [...b.nodes])
);

export const V13_CAUSAL_NODE_MAP: Readonly<Record<string, V13CausalNodeContract>> = Object.freeze(
  Object.fromEntries(V13_CAUSAL_ALL_NODES.map((n) => [n.nodeId, n]))
);
