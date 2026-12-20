export type EventPhase = 'PRE_STAGE' | 'BREAKTHROUGH_TX' | 'POST_STAGE' | 'REWARD_SETTLE' | 'PERMISSION_GRANT';

export interface DepNode {
  id: string;
  phase: EventPhase;
  requires: string[];
  usesHiddenMap: boolean;
  usesPostT12World: boolean;
  usesXIII31Or32PreT12: boolean;
  usesA5ForFb01: boolean;
  requiredForNormalMainline: boolean;
}

export interface ReachabilityReport {
  totalNodes: number;
  reachableCount: number;
  unreachableNodes: { id: string; shortestBlockingPath: string[] }[];
  hasCycle: boolean;
  cycleNodes: string[];
  topologicalOrder: string[];
  normalMainlineInvariants: {
    zeroHiddenMaps: boolean;
    zeroPostT12WorldOutput: boolean;
    zeroXIII31Or32PreT12: boolean;
    zeroA5ForFb01: boolean;
  };
  allNormalTargetsReached: boolean;
}

export function buildCanonicalEventDependencyGraph(): DepNode[] {
  const nodes: DepNode[] = [
    { id: 'V12_C06_TRUE_ENDING', phase: 'PRE_STAGE', requires: [], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true },
    { id: 'V13_ENTER_T00', phase: 'BREAKTHROUGH_TX', requires: ['V12_C06_TRUE_ENDING'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true },
    { id: 'GRANT_Q0', phase: 'PERMISSION_GRANT', requires: ['V13_ENTER_T00'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true },
  ];

  // T01..T10 natural progression + Q1..Q10 + Proofs P01..P07
  let prevGrant = 'GRANT_Q0';
  for (let i = 1; i <= 10; i++) {
    const t = 'T' + String(i).padStart(2, '0');
    const q = 'Q' + i;
    nodes.push({ id: 'PRE_' + t, phase: 'PRE_STAGE', requires: [prevGrant], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
    nodes.push({ id: 'BT_' + t, phase: 'BREAKTHROUGH_TX', requires: ['PRE_' + t], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
    nodes.push({ id: 'GRANT_' + q, phase: 'PERMISSION_GRANT', requires: ['BT_' + t], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
    prevGrant = 'GRANT_' + q;
  }

  // Proofs obtained progressively before T12
  const proofMap: [string, string][] = [
    ['PROOF_P03_TIME', 'GRANT_Q2'],
    ['PROOF_P02_KARMA', 'GRANT_Q4'],
    ['PROOF_P01_DAO', 'GRANT_Q5'],
    ['PROOF_P04_FATE', 'GRANT_Q7'],
    ['PROOF_P06_TRUESELF', 'GRANT_Q8'],
    ['PROOF_P07_PRIMAL', 'GRANT_Q10'],
  ];
  for (const [pid, req] of proofMap) {
    nodes.push({ id: pid, phase: 'REWARD_SETTLE', requires: [req], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  }

  // T11 breakthrough (8 transcend_mark) + P05 Death/Life proof + Seven Authorities A4 (0 transcend_mark)
  nodes.push({ id: 'PRE_T11', phase: 'PRE_STAGE', requires: ['GRANT_Q10'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'BT_T11', phase: 'BREAKTHROUGH_TX', requires: ['PRE_T11'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'PROOF_P05_LIFEDEATH', phase: 'REWARD_SETTLE', requires: ['BT_T11'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'AUTH_7XA4_EARLY', phase: 'POST_STAGE', requires: ['BT_T11'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });

  // Pre-T12 Seven Proofs S3 Unification + C_AUTH_UNIFY_CERT (14 transcend_mark) -> T12 Breakthrough (12 transcend_mark) -> Q11 Grant
  nodes.push({
    id: 'PROOFS_7_UNIFY_S3', phase: 'PRE_STAGE',
    requires: ['PROOF_P01_DAO', 'PROOF_P02_KARMA', 'PROOF_P03_TIME', 'PROOF_P04_FATE', 'PROOF_P05_LIFEDEATH', 'PROOF_P06_TRUESELF', 'PROOF_P07_PRIMAL'],
    usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true,
  });
  nodes.push({ id: 'C_AUTH_UNIFY_CERT', phase: 'PRE_STAGE', requires: ['AUTH_7XA4_EARLY', 'PROOFS_7_UNIFY_S3'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'BT_T12', phase: 'BREAKTHROUGH_TX', requires: ['C_AUTH_UNIFY_CERT'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'GRANT_Q11', phase: 'PERMISSION_GRANT', requires: ['BT_T12', 'C_AUTH_UNIFY_CERT'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });

  // FB01 -> Q12 -> RB24 & 3 Endings
  nodes.push({ id: 'FB01_ENTRY', phase: 'PRE_STAGE', requires: ['BT_T12', 'GRANT_Q11'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'FB01_FIRST_CLEAR', phase: 'REWARD_SETTLE', requires: ['FB01_ENTRY'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'GRANT_Q12', phase: 'PERMISSION_GRANT', requires: ['FB01_FIRST_CLEAR'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'RB24_ENTRY', phase: 'POST_STAGE', requires: ['BT_T12', 'GRANT_Q12'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: false });
  nodes.push({ id: 'ENDING_01_WATCH', phase: 'POST_STAGE', requires: ['FB01_FIRST_CLEAR'], usesHiddenMap: false, usesPostT12World: false, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: true });
  nodes.push({ id: 'ENDING_02_TRANSCEND', phase: 'POST_STAGE', requires: ['FB01_FIRST_CLEAR', 'GRANT_Q12'], usesHiddenMap: false, usesPostT12World: true, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: false });
  nodes.push({ id: 'HIDDEN_8_MAPS_AND_6_TRIALS', phase: 'POST_STAGE', requires: ['ENDING_01_WATCH'], usesHiddenMap: true, usesPostT12World: true, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: false });
  nodes.push({ id: 'ENDING_03_ETERNAL_TRUE', phase: 'POST_STAGE', requires: ['ENDING_01_WATCH', 'HIDDEN_8_MAPS_AND_6_TRIALS'], usesHiddenMap: true, usesPostT12World: true, usesXIII31Or32PreT12: false, usesA5ForFb01: false, requiredForNormalMainline: false });

  return nodes;
}

export function solveEventReachability(nodes: DepNode[]): ReachabilityReport {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const reached = new Set<string>();
  const topo: string[] = [];

  // Forward fixpoint traversal (Kahn-equivalent reachability)
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const n of nodes) {
      if (reached.has(n.id)) continue;
      if (n.requires.every(r => reached.has(r))) {
        reached.add(n.id);
        topo.push(n.id);
        progressed = true;
      }
    }
  }

  const unreachableNodes: { id: string; shortestBlockingPath: string[] }[] = [];
  for (const n of nodes) {
    if (!reached.has(n.id)) {
      const pathTrace: string[] = [n.id];
      let cur = n;
      const visited = new Set<string>([n.id]);
      for (let step = 0; step < 20; step++) {
        const missing = cur.requires.find(r => !reached.has(r));
        if (!missing) break;
        pathTrace.push(missing);
        if (visited.has(missing) || !byId.has(missing)) break;
        visited.add(missing);
        cur = byId.get(missing)!;
      }
      unreachableNodes.push({ id: n.id, shortestBlockingPath: pathTrace });
    }
  }

  const cycleNodes = unreachableNodes.map(u => u.id);
  const normalNodes = nodes.filter(n => n.requiredForNormalMainline);
  return {
    totalNodes: nodes.length,
    reachableCount: reached.size,
    unreachableNodes,
    hasCycle: unreachableNodes.length > 0,
    cycleNodes,
    topologicalOrder: topo,
    normalMainlineInvariants: {
      zeroHiddenMaps: normalNodes.every(n => !n.usesHiddenMap),
      zeroPostT12WorldOutput: normalNodes.every(n => !n.usesPostT12World),
      zeroXIII31Or32PreT12: normalNodes.every(n => !n.usesXIII31Or32PreT12),
      zeroA5ForFb01: normalNodes.every(n => !n.usesA5ForFb01),
    },
    allNormalTargetsReached: normalNodes.every(n => reached.has(n.id)),
  };
}
