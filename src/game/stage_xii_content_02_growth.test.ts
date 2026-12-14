import assert from 'node:assert/strict';
import { it } from 'node:test';
import * as quest from './systems/questSystem';
import { VOLUME12_QUESTS, VOLUME12_PUZZLES } from './data/volume12WorldData';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { enterVolume12, syncVolume12Progress, advanceV12AuthorityLevel,
  getV12CorruptionResistance, attemptV12R29InternalBreakthrough } from './systems/volume12System';
import { simulatePeriodicEncounter } from './systems/combatSystem';
import { advanceGame, startCraftingActivity, startGatheringActivity, stopActivity } from './systems/engine';
import { startTimedExploration, submitPuzzleAttempt } from './systems/explorationSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { evaluateV12PanelMultipliers, evaluateV12SysMultiplier } from './systems/v12ScalingMath';
import { getItemCount, equipInventoryItem } from './systems/inventorySystem';
import { bosses, prep, seeded } from './stage_xii_content_02_fixtures';

import { previousVolume, fight, bindTravel, clock, stepClock } from './stage_xii_content_02_player';

it('C3 · XI projection, soul channel, refined and pre-convergence forging',t=>{
  t.mock.method(Date,'now',()=>clock);
  t.mock.method(Math,'random',seeded(20261214));
  const s=previousVolume();
  assert(enterVolume12(s,clock).ok);
  const travel=bindTravel(s);
  const tick=()=>advanceGame(s,.5,{now:stepClock(500),rng:()=>.5});
  for(const q of VOLUME12_QUESTS.slice(0,3)){
    quest.syncUnlockedMaps(s);
    assert(s.unlockedMaps.includes(q.requiredMapId!));
    travel(q.requiredMapId);
    assert.equal(s.currentMapId,q.requiredMapId);
    quest.autoOfferMainQuests(s);
    if(!s.quests[q.id]) assert(quest.acceptQuest(s,q.id));
    for(const o of q.objectives){
      if(o.type==='explore'){
        const n=EXPLORATION_NODE_MAP[o.targetId];
        if(n.puzzleId) {
          for(const stage of VOLUME12_PUZZLES[n.puzzleId].stages) assert(submitPuzzleAttempt(s,n.puzzleId,stage.solution).ok);
        } else {
          assert(startTimedExploration(s,n.id,clock).ok);
          for(let i=0;i<2*n.observationDurationSec!;i++)tick();
        }
        assert(s.exploration!.completedNodes.includes(n.id));
      } else for(let i=0;i<o.required;i++) fight(s,o.targetId);
    }
    quest.syncQuestProgress(s);
    const claimed=quest.claimQuestReward(s,q.id);
    assert(claimed.ok,claimed.reason);
    syncVolume12Progress(s,clock);
  }
  if(s.volume12!.authorityLevel==='P0') advanceV12AuthorityLevel(s,{now:clock});
  assert.equal(s.volume12!.authorityLevel,'P1');
  console.log('after soul',s.volume12!.daoTraceInsight,s.volume12!.sageMarks,evaluateV12SysMultiplier(s),getV12CorruptionResistance(s));
  const result=attemptV12R29InternalBreakthrough(s,clock);
  assert(result.ok,result.message);
  assert.equal(s.volume12!.xiandiInternalSubStage,'refined');
  assert(s.techniques.tech_immortal_sutra);
  assert(!s.techniques.tech_eternal_immortality);
  for(const [i,mat] of ['soul_sand','burial_iron','star_vein_gold'].entries()){
    travel(VOLUME12_QUESTS[i*3].requiredMapId);
    const start=startGatheringActivity(s,'gather_v12_'+mat,clock);
    assert(start.ok,start.reason);
    const id='mat_v12_'+mat;
    const before=getItemCount(s,id);
    for(let j=0;j<180 && getItemCount(s,id)<before+6;j++)tick();
    stopActivity(s);
    assert(getItemCount(s,id)>=before+6,mat);
  }
  const forge=startCraftingActivity(s,'craft_v12_t1_soul_river_blade',clock);
  assert(forge.ok,forge.reason);
  for(let j=0;j<240;j++) if(tick().crafted)break;
  stopActivity(s);
  const sword=s.inventory.find(i=>i.itemId==='eq_v12_t1_soul_river_blade')!;
  assert(equipInventoryItem(s,sword.uid).ok);
  assert(!s.defeatedBosses.includes('v12_boss_four_poles_emperor'));
  assert(!s.unlockedMaps.some(id=>id.startsWith('xii_m10')));
  assert.equal(getV12CorruptionResistance(s),.35);
  assert.equal(evaluateV12SysMultiplier(s).mSys,1.0656);
  assert.equal(sword.enhanceLevel,0);
  const {atk,def,maxHp,critRate,critDmg,attackSpeed,armorPen,dmgReduction}=computeDerivedStats(s);
  // This is an isolated what-if battle only. No formal content is registered.
  for (const degree of [0,1,2,3]) {
    const clone=structuredClone(s);
    for (const f of prep[2].slice(0,degree)) grantPlotFlag(clone,'flag_v12_'+f);
    const stats=computeDerivedStats(s);
    clone.currentHp=stats.maxHp;
    clone.currentQi=stats.maxQi;
    let wins=0;
    for(let i=0;i<30;i++) {
      const r=simulatePeriodicEncounter(clone,bosses[2],stats,300,clock,seeded(20261214+i),'online');
      if(!i)console.log('C3_POLES',degree,r.won,r.elapsedSec,r.remaining);
      wins+=Number(r.won);
    }
    console.log('C3_WINS',degree,wins);
  }
  console.log('C3_PANEL', JSON.stringify({atk,def,maxHp,critRate,critDmg,attackSpeed,armorPen,dmgReduction,
    mult:evaluateV12PanelMultipliers(s),gear:Object.values(s.equipment).filter(Boolean).map(x=>[x!.itemId,x!.rarity,x!.enhanceLevel,x!.affixes?.length])}));
});
