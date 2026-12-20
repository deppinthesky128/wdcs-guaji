import fs from 'node:fs';
import path from 'node:path';

interface D12Node {
  id: string;
  phase: string;
  requires: string[];
  grantsQ: string | null;
  upgradesProofsToS3?: boolean;
  daoFruitTo300?: boolean;
  requiredForNormalMainline: boolean;
}

export function validateImpl0Overlay(repoRoot: string) {
  const overlayPath = path.join(repoRoot, 'docs/design/volume13/impl-0-overlay/impl-0-authority-overlay.json');
  const graphPath = path.join(repoRoot, 'docs/design/volume13/impl-0-overlay/d12-event-dependency-graph.json');
  const overlay = JSON.parse(fs.readFileSync(overlayPath, 'utf8'));
  const graph = JSON.parse(fs.readFileSync(graphPath, 'utf8')) as { nodes: D12Node[] };

  // 1. D09 direct production source verification
  const saveSys = fs.readFileSync(path.join(repoRoot, 'src/game/systems/saveSystem.ts'), 'utf8');
  const saveCrypto = fs.readFileSync(path.join(repoRoot, 'src/game/systems/saveCrypto.ts'), 'utf8');
  const realms = fs.readFileSync(path.join(repoRoot, 'src/game/data/realms.ts'), 'utf8');

  const d09SaveVer = /export const CURRENT_SAVE_VERSION = 2;/.test(saveSys);
  const d09MaxSlots = /export const MAX_SAVE_SLOTS = 6;/.test(saveSys);
  const d09Wdcs1 = /export const SAVE_CIPHER_PREFIX = 'WDCS1\.';/.test(saveCrypto);
  const d09RealmsCount = [...realms.matchAll(/index:\s*\d+/g)].length;
  const d09Ok = d09SaveVer && d09MaxSlots && d09Wdcs1 && d09RealmsCount === 30;

  // 2. D10 verification
  const d10 = overlay.decisions.D10.authoritative;
  const d10Ok =
    d10.maxActiveReconstructedWorlds === 1 &&
    d10.maxPassiveOutputWorlds === 3 &&
    d10.completionStages.length === 6 &&
    d10.evolutionLevels.length === 11 &&
    d10.independentWarehouseCapHours === 72 &&
    d10.mainIdleCapHoursUnchanged === 24;

  // 3. D11 verification
  const d11 = overlay.decisions.D11;
  const requiredD11 = [
    'daoFruit', 'daoExpReserve', 'buildPresets', 'breakthroughHistory',
    'worldEvolutionLevel', 'worldSettlementState', 'endingHistory', 'highestEnding', 'firstClearClaims',
  ];
  const d11Ok =
    requiredD11.every((f) => d11.addedOrExplicitPermanentFields.includes(f)) &&
    d11.domainLevels.locked === 'L0' &&
    d11.domainLevels.formalGrowth.length === 5 &&
    d11.domainLevels.maxLevel === 5;

  // 4. D12 forward-fixpoint reachability + no premature grant + exact stage->Q mapping
  const reached = new Set<string>();
  const order: string[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const n of graph.nodes) {
      if (reached.has(n.id)) continue;
      if (n.requires.every((r) => reached.has(r))) {
        reached.add(n.id);
        order.push(n.id);
        changed = true;
      }
    }
  }
  const unreachable = graph.nodes.filter((n) => !reached.has(n.id)).map((n) => n.id);
  const idx = (id: string) => order.indexOf(id);

  // Check exact Q prerequisites & no premature Q11/S3/Q12
  const btT12 = graph.nodes.find((n) => n.id === 'BT_T12_ATOMIC');
  const fb01 = graph.nodes.find((n) => n.id === 'FB01_FIRST_CLEAR');
  const prematureQ11 = graph.nodes.some((n) => n.grantsQ === 'Q11' && n.id !== 'BT_T12_ATOMIC');
  const prematureS3 = graph.nodes.some((n) => n.upgradesProofsToS3 && n.id !== 'BT_T12_ATOMIC');
  const prematureQ12 = graph.nodes.some((n) => n.grantsQ === 'Q12' && n.id !== 'FB01_FIRST_CLEAR');
  const orderChecks =
    idx('EVT_CH1_MAP_QUEST_Q1') < idx('BT_T01') &&
    idx('EVT_CH2_MAP_TRIAL_Q3') < idx('BT_T02') &&
    idx('EVT_CH3_MAP_QUEST_Q5') < idx('BT_T03') &&
    idx('EVT_CH3_MAP_QUEST_Q5') < idx('BT_T04') &&
    idx('EVT_CH4_TRIAL_Q7') < idx('BT_T05') &&
    idx('EVT_CH5_MAP_TRIAL_Q8') < idx('BT_T06') &&
    idx('EVT_CH5_MAP_TRIAL_Q8') < idx('BT_T07') &&
    idx('EVT_CH6_INVESTIGATION_Q9') < idx('BT_T08') &&
    idx('EVT_CH6_INVESTIGATION_Q9') < idx('BT_T09') &&
    idx('EVT_CH7_TRIAL_Q10') < idx('BT_T10') &&
    idx('EVT_CH7_TRIAL_Q10') < idx('BT_T11') &&
    idx('PROOFS_7_REACH_S2') < idx('BT_T12_ATOMIC') &&
    idx('C_AUTH_UNIFY_CERT') < idx('BT_T12_ATOMIC') &&
    idx('BT_T12_ATOMIC') < idx('FB01_FIRST_CLEAR') &&
    idx('FB01_FIRST_CLEAR') < idx('ENDING_END01');

  const d12Ok =
    unreachable.length === 0 &&
    !prematureQ11 &&
    !prematureS3 &&
    !prematureQ12 &&
    !!btT12?.upgradesProofsToS3 &&
    !!btT12?.daoFruitTo300 &&
    btT12?.grantsQ === 'Q11' &&
    fb01?.grantsQ === 'Q12' &&
    orderChecks;

  return {
    version: '13.0.0-impl-0-overlay',
    stage: 'XIII-IMPL-0',
    allPassed: d09Ok && d10Ok && d11Ok && d12Ok,
    d09: { passed: d09Ok, saveVersion2: d09SaveVer, maxSlots6: d09MaxSlots, wdcs1Prefix: d09Wdcs1, realmsLength: d09RealmsCount },
    d10: { passed: d10Ok, maxActive: d10.maxActiveReconstructedWorlds, maxPassive: d10.maxPassiveOutputWorlds, warehouseCapHours: d10.independentWarehouseCapHours },
    d11: { passed: d11Ok, fieldCount: d11.addedOrExplicitPermanentFields.length, domainMaxLevel: d11.domainLevels.maxLevel },
    d12: { passed: d12Ok, totalNodes: graph.nodes.length, reachableCount: reached.size, unreachable, prematureQ11, prematureS3, prematureQ12, orderChecks },
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain) {
  const res = validateImpl0Overlay(process.cwd());
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.allPassed ? 0 : 1);
}
