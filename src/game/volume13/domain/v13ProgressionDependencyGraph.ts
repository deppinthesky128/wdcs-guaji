/**
 * Stage XIII-CONTENT-01 (WP-00 / D33 & D35):
 * Full-Volume Directed Acyclic Progression Dependency Graph (T00..T12, Q0..Q12, XIII-01..XIII-32, DF_S01..DF_S12_PRE, P01..P07, FB01, RB24).
 *
 * Guarantees:
 * - Zero circular dependencies across all 8 chapters (specifically resolving prior cycles on XIII-04, 08, 12, 16, 17, 24, 28)
 * - XIII-01..XIII-04 are all legally reachable at T00 / Q0 prior to T01 breakthrough
 * - XIII-32 safe passage is legally reachable at T11 (万古守望者) without requiring T12/Q12 or optional RB24 (D35)
 * - Zero unauthorized CB08 or forbidden XIII-33..XIII-40 entries (D34)
 */

export type V13DepNodeKind =
  | 'stage'
  | 'permission'
  | 'map'
  | 'dao_fruit'
  | 'proof'
  | 'trial_or_boss'
  | 'ending';

export interface V13DepNode {
  readonly id: string;
  readonly kind: V13DepNodeKind;
  readonly label: string;
  readonly chapter: number;
  readonly prerequisites: readonly string[];
  readonly optional?: boolean;
}

export interface V13DependencyGraphReport {
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly acyclic: boolean;
  readonly cycleNodes: readonly string[];
  readonly topologicalOrder: readonly string[];
  readonly ch1MapsReachableAtT00: boolean;
  readonly xiii32SafePassageAtT11WithoutRb24: boolean;
  readonly fixedCircularMapIds: readonly string[];
}

export const V13_PROGRESSION_DEPENDENCY_NODES: readonly V13DepNode[] = Object.freeze([
  // Entry root
  { id: 'T00', kind: 'stage', label: 'T00 祭道稳固', chapter: 1, prerequisites: [] },
  { id: 'Q0', kind: 'permission', label: 'Q0 正式入卷', chapter: 1, prerequisites: ['T00'] },

  // Chapter 1: 高原余烬 (XIII-01..04 legally reachable at T00 + Q0 -> Q1 + DF_S01 + CB01 -> T01)
  { id: 'XIII-01', kind: 'map', label: 'XIII-01 高原寂灭之墟', chapter: 1, prerequisites: ['T00', 'Q0'] },
  { id: 'XIII-02', kind: 'map', label: 'XIII-02 黑暗祭坛残界', chapter: 1, prerequisites: ['XIII-01'] },
  { id: 'XIII-03', kind: 'map', label: 'XIII-03 万古无声之地', chapter: 1, prerequisites: ['XIII-02'] },
  { id: 'XIII-04', kind: 'map', label: 'XIII-04 铜棺遗迹', chapter: 1, prerequisites: ['XIII-03'] },
  { id: 'Q1', kind: 'permission', label: 'Q1 第一篇核心研究', chapter: 1, prerequisites: ['XIII-04'] },
  { id: 'DF_S01', kind: 'dao_fruit', label: 'DF_S01 (+26)', chapter: 1, prerequisites: ['XIII-04', 'Q1'] },
  { id: 'CB01', kind: 'trial_or_boss', label: 'CB01 原初残念', chapter: 1, prerequisites: ['XIII-04', 'Q1'] },
  { id: 'T01', kind: 'stage', label: 'T01 祭道圆满', chapter: 1, prerequisites: ['T00', 'Q1', 'DF_S01', 'XIII-04'] },

  // Chapter 2: 万古岁月 (XIII-05..08 reachable at T01 + Q1 -> Q2, Q3, P03, DF_S02 -> T02)
  { id: 'XIII-05', kind: 'map', label: 'XIII-05 岁月长河彼岸', chapter: 2, prerequisites: ['T01', 'Q1'] },
  { id: 'Q2', kind: 'permission', label: 'Q2 XIII-05岁月锚点', chapter: 2, prerequisites: ['XIII-05'] },
  { id: 'XIII-06', kind: 'map', label: 'XIII-06 太古纪元源头', chapter: 2, prerequisites: ['XIII-05', 'Q2'] },
  { id: 'XIII-07', kind: 'map', label: 'XIII-07 当世诸天投影', chapter: 2, prerequisites: ['XIII-06'] },
  { id: 'XIII-08', kind: 'map', label: 'XIII-08 未至之世', chapter: 2, prerequisites: ['XIII-07'] },
  { id: 'Q3', kind: 'permission', label: 'Q3 XIII-08岁月试炼', chapter: 2, prerequisites: ['XIII-08'] },
  { id: 'P03', kind: 'proof', label: 'P03 岁月证明', chapter: 2, prerequisites: ['XIII-08', 'Q2'] },
  { id: 'DF_S02', kind: 'dao_fruit', label: 'DF_S02 (+26)', chapter: 2, prerequisites: ['XIII-08', 'Q3'] },
  { id: 'T02', kind: 'stage', label: 'T02 超脱一重·斩道', chapter: 2, prerequisites: ['T01', 'Q3', 'DF_S02', 'XIII-08'] },

  // Chapter 3: 诸世因果 (XIII-09..12 reachable at T02 + Q3 -> Q4, Q5, P02, DF_S03 -> T03 -> DF_S04 -> T04)
  { id: 'XIII-09', kind: 'map', label: 'XIII-09 万界因果海', chapter: 3, prerequisites: ['T02', 'Q3'] },
  { id: 'Q4', kind: 'permission', label: 'Q4 XIII-09因果树', chapter: 3, prerequisites: ['XIII-09'] },
  { id: 'XIII-10', kind: 'map', label: 'XIII-10 命运交汇之地', chapter: 3, prerequisites: ['XIII-09', 'Q4'] },
  { id: 'XIII-11', kind: 'map', label: 'XIII-11 无尽轮回天', chapter: 3, prerequisites: ['XIII-10'] },
  { id: 'XIII-12', kind: 'map', label: 'XIII-12 因果尽头', chapter: 3, prerequisites: ['XIII-11'] },
  { id: 'Q5', kind: 'permission', label: 'Q5 XIII-12因果收束', chapter: 3, prerequisites: ['XIII-12'] },
  { id: 'P02', kind: 'proof', label: 'P02 因果证明', chapter: 3, prerequisites: ['XIII-12', 'Q4'] },
  { id: 'DF_S03', kind: 'dao_fruit', label: 'DF_S03 (+26)', chapter: 3, prerequisites: ['XIII-12', 'Q5'] },
  { id: 'T03', kind: 'stage', label: 'T03 超脱二重·断因', chapter: 3, prerequisites: ['T02', 'Q5', 'DF_S03', 'XIII-12'] },
  { id: 'DF_S04', kind: 'dao_fruit', label: 'DF_S04 (+20)', chapter: 3, prerequisites: ['T03', 'Q5'] },
  { id: 'T04', kind: 'stage', label: 'T04 超脱三重·逆岁', chapter: 3, prerequisites: ['T03', 'Q5', 'DF_S04'] },

  // Chapter 4: 大道尽头 (XIII-13..16 reachable at T04 + Q5 -> Q6, Q7, P01, DF_S05)
  { id: 'XIII-13', kind: 'map', label: 'XIII-13 万道起源之海', chapter: 4, prerequisites: ['T04', 'Q5'] },
  { id: 'Q6', kind: 'permission', label: 'Q6 XIII-13大道构筑', chapter: 4, prerequisites: ['XIII-13'] },
  { id: 'XIII-14', kind: 'map', label: 'XIII-14 三千大道天', chapter: 4, prerequisites: ['XIII-13', 'Q6'] },
  { id: 'XIII-15', kind: 'map', label: 'XIII-15 无道之境', chapter: 4, prerequisites: ['XIII-14'] },
  { id: 'XIII-16', kind: 'map', label: 'XIII-16 大道终焉', chapter: 4, prerequisites: ['XIII-15'] },
  { id: 'Q7', kind: 'permission', label: 'Q7 XIII-16大道试炼', chapter: 4, prerequisites: ['XIII-16'] },
  { id: 'P01', kind: 'proof', label: 'P01 大道证明', chapter: 4, prerequisites: ['XIII-16', 'Q6'] },
  { id: 'DF_S05', kind: 'dao_fruit', label: 'DF_S05 (+28)', chapter: 4, prerequisites: ['XIII-16', 'Q7'] },

  // Chapter 5: 诸世之外 (XIII-17 pre-breakthrough reachable at T04 + Q7 -> T05 -> Q8 -> XIII-18..20 -> P04, DF_S06 -> T06 -> T07)
  { id: 'XIII-17', kind: 'map', label: 'XIII-17 诸世边界', chapter: 5, prerequisites: ['T04', 'Q7'] },
  { id: 'T05', kind: 'stage', label: 'T05 超脱四重·离世', chapter: 5, prerequisites: ['T04', 'Q7', 'DF_S05', 'XIII-17'] },
  { id: 'Q8', kind: 'permission', label: 'Q8 XIII-17诸世边界试炼', chapter: 5, prerequisites: ['T05', 'XIII-17'] },
  { id: 'XIII-18', kind: 'map', label: 'XIII-18 无量虚无海', chapter: 5, prerequisites: ['T05', 'Q8'] },
  { id: 'XIII-19', kind: 'map', label: 'XIII-19 被遗忘的诸世', chapter: 5, prerequisites: ['XIII-18'] },
  { id: 'XIII-20', kind: 'map', label: 'XIII-20 永恒寂静之地', chapter: 5, prerequisites: ['XIII-19'] },
  { id: 'P04', kind: 'proof', label: 'P04 命运超脱证明', chapter: 5, prerequisites: ['XIII-20', 'Q8', 'T05'] },
  { id: 'DF_S06', kind: 'dao_fruit', label: 'DF_S06 (+28)', chapter: 5, prerequisites: ['XIII-20', 'Q8', 'T05'] },
  { id: 'T06', kind: 'stage', label: 'T06 超脱五重·破命', chapter: 5, prerequisites: ['T05', 'Q8', 'DF_S06', 'XIII-20'] },
  { id: 'T07', kind: 'stage', label: 'T07 超脱六重·寂灭', chapter: 6, prerequisites: ['T06', 'Q8', 'XIII-20'] },

  // Chapter 6: 真我唯一 (XIII-21..24 reachable at T07 + Q8 -> DF_S07, DF_S08, Q9, P06 -> T08)
  { id: 'XIII-21', kind: 'map', label: 'XIII-21 万世真我镜海', chapter: 6, prerequisites: ['T07', 'Q8'] },
  { id: 'DF_S07', kind: 'dao_fruit', label: 'DF_S07 (+22)', chapter: 6, prerequisites: ['XIII-21', 'Q8'] },
  { id: 'XIII-22', kind: 'map', label: 'XIII-22 昔日之我', chapter: 6, prerequisites: ['XIII-21'] },
  { id: 'XIII-23', kind: 'map', label: 'XIII-23 未来之我', chapter: 6, prerequisites: ['XIII-22'] },
  { id: 'XIII-24', kind: 'map', label: 'XIII-24 唯一真我之境', chapter: 6, prerequisites: ['XIII-23'] },
  { id: 'Q9', kind: 'permission', label: 'Q9 XIII-24唯一真我收束', chapter: 6, prerequisites: ['XIII-24'] },
  { id: 'P06', kind: 'proof', label: 'P06 真我证明', chapter: 6, prerequisites: ['XIII-24', 'Q8'] },
  { id: 'DF_S08', kind: 'dao_fruit', label: 'DF_S08 (+28)', chapter: 6, prerequisites: ['XIII-24', 'Q9'] },
  { id: 'T08', kind: 'stage', label: 'T08 超脱七重·归一', chapter: 6, prerequisites: ['T07', 'Q9', 'DF_S08', 'XIII-24'] },

  // Chapter 7: 原初之地 (XIII-25..28 reachable at T08 + Q9 -> T09 -> Q10, P07, DF_S09, DF_S10 -> T10)
  { id: 'XIII-25', kind: 'map', label: 'XIII-25 原初物质之海', chapter: 7, prerequisites: ['T08', 'Q9'] },
  { id: 'XIII-26', kind: 'map', label: 'XIII-26 铜棺葬世之地', chapter: 7, prerequisites: ['XIII-25'] },
  { id: 'XIII-27', kind: 'map', label: 'XIII-27 无名病者旧居', chapter: 7, prerequisites: ['XIII-26'] },
  { id: 'DF_S09', kind: 'dao_fruit', label: 'DF_S09 (+26)', chapter: 7, prerequisites: ['XIII-27', 'Q9'] },
  { id: 'T09', kind: 'stage', label: 'T09 超脱八重·溯源', chapter: 7, prerequisites: ['T08', 'Q9', 'DF_S09', 'XIII-27'] },
  { id: 'XIII-28', kind: 'map', label: 'XIII-28 一切起始之地', chapter: 7, prerequisites: ['T09', 'Q9'] },
  { id: 'Q10', kind: 'permission', label: 'Q10 XIII-28原初证明', chapter: 7, prerequisites: ['XIII-28'] },
  { id: 'P07', kind: 'proof', label: 'P07 原初证明', chapter: 7, prerequisites: ['XIII-28', 'Q9'] },
  { id: 'DF_S10', kind: 'dao_fruit', label: 'DF_S10 (+25)', chapter: 7, prerequisites: ['XIII-28', 'Q10'] },
  { id: 'T10', kind: 'stage', label: 'T10 超脱九重·执权', chapter: 7, prerequisites: ['T09', 'Q10', 'DF_S10', 'XIII-28'] },

  // Chapter 8: 超脱诸世 (XIII-29..30 at T10+Q10 -> T11 -> XIII-32 safe passage [D35] -> T12+Q11 -> XIII-31 FB01 -> Q12)
  { id: 'XIII-29', kind: 'map', label: 'XIII-29 生死之外', chapter: 8, prerequisites: ['T10', 'Q10'] },
  { id: 'P05', kind: 'proof', label: 'P05 终焉证明', chapter: 8, prerequisites: ['XIII-29', 'Q10'] },
  { id: 'DF_S11', kind: 'dao_fruit', label: 'DF_S11 (+25)', chapter: 8, prerequisites: ['XIII-29', 'Q10'] },
  { id: 'T11', kind: 'stage', label: 'T11 超脱圆满', chapter: 8, prerequisites: ['T10', 'Q10', 'DF_S11', 'XIII-29'] },
  { id: 'XIII-32', kind: 'map', label: 'XIII-32 超脱彼岸（T11安全枢纽通道）', chapter: 8, prerequisites: ['T11'] },
  { id: 'ENDING_ETERNAL_WATCHER', kind: 'ending', label: '万古守望者（T11合法结局）', chapter: 8, prerequisites: ['T11', 'XIII-32'] },
  { id: 'XIII-30', kind: 'map', label: 'XIII-30 永恒无相之境', chapter: 8, prerequisites: ['T11', 'Q10'] },
  { id: 'DF_S12_PRE', kind: 'dao_fruit', label: 'DF_S12_PRE (+5)', chapter: 8, prerequisites: ['XIII-30', 'T11', 'Q10'] },
  { id: 'T12', kind: 'stage', label: 'T12 超脱诸世（原子突破）', chapter: 8, prerequisites: ['T11', 'Q10', 'DF_S12_PRE', 'P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07'] },
  { id: 'Q11', kind: 'permission', label: 'Q11 T12原子突破授与', chapter: 8, prerequisites: ['T12'] },
  { id: 'XIII-31', kind: 'map', label: 'XIII-31 三世铜棺终极之地', chapter: 8, prerequisites: ['T12', 'Q11'] },
  { id: 'FB01', kind: 'trial_or_boss', label: 'FB01 三世铜棺终极试炼', chapter: 8, prerequisites: ['XIII-31'] },
  { id: 'Q12', kind: 'permission', label: 'Q12 FB01合法首胜', chapter: 8, prerequisites: ['FB01'] },
  { id: 'ENDING_TRUE_TRANSCENDENCE', kind: 'ending', label: '超脱诸世真结局', chapter: 8, prerequisites: ['T12', 'Q12', 'XIII-32'] },
  { id: 'RB24', kind: 'trial_or_boss', label: 'RB24 彼岸守望残影（独立可选挑战）', chapter: 8, prerequisites: ['XIII-32'], optional: true },
]);

export function verifyV13ProgressionDependencyGraphAcyclic(): V13DependencyGraphReport {
  const nodes = V13_PROGRESSION_DEPENDENCY_NODES;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();
  let edgeCount = 0;

  for (const n of nodes) {
    inDegree.set(n.id, 0);
    adjacency.set(n.id, []);
  }
  for (const n of nodes) {
    for (const pre of n.prerequisites) {
      if (!nodeMap.has(pre)) {
        throw new Error(`Missing prerequisite node ${pre} referenced by ${n.id}`);
      }
      adjacency.get(pre)!.push(n.id);
      inDegree.set(n.id, (inDegree.get(n.id) ?? 0) + 1);
      edgeCount += 1;
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const topologicalOrder: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    topologicalOrder.push(cur);
    for (const next of adjacency.get(cur) ?? []) {
      const nd = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nd);
      if (nd === 0) queue.push(next);
    }
  }

  const cycleNodes = nodes
    .map((n) => n.id)
    .filter((id) => !topologicalOrder.includes(id));

  const idxOf = (id: string) => topologicalOrder.indexOf(id);
  const ch1MapsReachableAtT00 =
    ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04'].every(
      (m) => idxOf(m) > idxOf('T00') && idxOf(m) < idxOf('T01')
    );

  const xiii32Node = nodeMap.get('XIII-32');
  const watcherNode = nodeMap.get('ENDING_ETERNAL_WATCHER');
  const rb24Node = nodeMap.get('RB24');
  const xiii32SafePassageAtT11WithoutRb24 = Boolean(
    xiii32Node &&
      xiii32Node.prerequisites.includes('T11') &&
      !xiii32Node.prerequisites.includes('T12') &&
      !xiii32Node.prerequisites.includes('Q12') &&
      !xiii32Node.prerequisites.includes('RB24') &&
      watcherNode &&
      !watcherNode.prerequisites.includes('RB24') &&
      rb24Node?.optional === true
  );

  return {
    nodeCount: nodes.length,
    edgeCount,
    acyclic: cycleNodes.length === 0 && topologicalOrder.length === nodes.length,
    cycleNodes,
    topologicalOrder,
    ch1MapsReachableAtT00,
    xiii32SafePassageAtT11WithoutRb24,
    fixedCircularMapIds: Object.freeze(['XIII-04', 'XIII-08', 'XIII-12', 'XIII-16', 'XIII-17', 'XIII-24', 'XIII-28']),
  };
}
