import assert from 'node:assert/strict';
import type { GameState } from '../types';
import { VOLUME12_QUESTS } from '../data/volume12WorldData';
import { jiuqu } from '../data/soulRiverData';
import { acceptQuest, claimQuestReward, notifyQuestEvent, syncQuestProgress } from '../systems/questSystem';
import { submitPuzzleAttempt } from '../systems/explorationSystem';

// Earlier unit drivers visit the three original nodes without executing the intervening
// quests. Supply their kill events here. The separate route tests perform real combat.
export function finishPriorSoulQuest(state: GameState, nodeId: string) {
  const index = ['node_v12_m02_wushi_sword_trace', 'node_v12_m03_counterflow_array'].indexOf(nodeId);
  if (index < 0) return;
  const prev = VOLUME12_QUESTS[index], next = VOLUME12_QUESTS[index + 1];
  if (state.quests[next.id]) return;
  if (state.quests[prev.id]?.status !== 'claimed') {
    if (!state.quests[prev.id]) assert(acceptQuest(state, prev.id));
    if (index === 1 && !state.exploration!.puzzles[jiuqu.id]?.solved) {
      assert.equal(state.currentMapId, jiuqu.mapId);
      for (const stage of jiuqu.stages) assert(submitPuzzleAttempt(state, jiuqu.id, stage.solution).ok);
    }
    const mob = prev.objectives.find(o => o.type === 'kill')!;
    notifyQuestEvent(state, { type: 'kill', monsterId: mob.targetId, mapId: prev.requiredMapId!, count: mob.required });
    syncQuestProgress(state);
    assert(claimQuestReward(state, prev.id).ok);
  }
  if (!state.quests[next.id]) assert(acceptQuest(state, next.id));
}
