import assert from 'node:assert/strict';
import { it } from 'node:test';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';
import type { GameState } from './types';
import * as quest from './systems/questSystem';
import * as xi from './systems/aboveHeavensSystem';
import { VOLUME11_QUESTS } from './data/aboveHeavensWorldData';
import { V11_SAFE_HUB_MAP_ID, XI_PROJECTION_BOSS_ID } from './data/aboveHeavensSystemsData';
import { VOLUME12_QUESTS, VOLUME12_PUZZLES } from './data/volume12WorldData';
import { MAPS, MONSTERS } from './data/maps';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { createInitialGameState } from './systems/saveSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { ensureUltimateAncientLandState } from './systems/ultimateAncientLandSystem';
import { enterVolume12, canTravelVolume12Map, syncVolume12Progress, advanceV12AuthorityLevel,
  getV12CorruptionResistance, attemptV12R29InternalBreakthrough } from './systems/volume12System';
import { simulatePeriodicEncounter, startCombatActivity, stopActivityIfLeavingCombatMap, tickCombat } from './systems/combatSystem';
import { advanceGame, startCraftingActivity, startGatheringActivity, stopActivity } from './systems/engine';
import { investigateExplorationNode, startTimedExploration, submitPuzzleAttempt } from './systems/explorationSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { evaluateV12PanelMultipliers, evaluateV12SysMultiplier } from './systems/v12ScalingMath';
import { addItemToInventory, getItemCount, equipInventoryItem } from './systems/inventorySystem';
import { bosses, prep, seeded } from './stage_xii_content_02_fixtures';

// Reuse XI-17 quest drivers only. Reject their fallback plot writes and replace their
// projection slayer with actual registered, unenhanced pre-XII equipment.
function previousVolume() {
  const src = readFileSync(new URL('./stage_xi17_p2e_ch5_mainline.test.ts',import.meta.url),'utf8');
  const drivers = src.slice(src.indexOf('function createCh5ReadyState'),src.indexOf('function equipProjectionSlayerBuild'))+
    src.slice(src.indexOf('function driveCh5QuestsThrough'),src.indexOf("describe('Stage XI-17-P2-E"));
  const {createCh5ReadyState,advanceMainlineThroughCh4,driveCh5QuestsThrough} =
    runInNewContext(stripTypeScriptTypes(drivers)+'\n({createCh5ReadyState,advanceMainlineThroughCh4,driveCh5QuestsThrough})',{
      ...quest,...xi, VOLUME11_QUESTS,V11_SAFE_HUB_MAP_ID,assert,createInitialGameState,toggleModPack,
      ensureSeaOfRealmsState,ensureUltimateAncientLandState,investigateExplorationNode,addItemToInventory,
      grantPlotFlag(s:GameState,id:string) {
        assert(!id.startsWith('flag_xi_') && !id.startsWith('flag_v12_'),id);
        grantPlotFlag(s,id);
      },
      defeatProjectionOnline(s:GameState){fight(s,XI_PROJECTION_BOSS_ID); bindTravel(s)(V11_SAFE_HUB_MAP_ID);},
    });
  const s:GameState=createCh5ReadyState();
  s.level=315;
  s.skills.artifactForging.level=s.skills.mining.level=s.skills.fishing.level=95;
  const rng=seeded(20261214);
  for(const id of ['xiandi_dawn_halberd','xiandi_eternal_robe','jidao_origin_armor',
    'beyond_origin_warcloak','beyond_origin_greaves','beyond_origin_talisman']){
    const item=addItemToInventory(s,'eq_'+id,1,{rng})!;
    const equip=equipInventoryItem(s,item.uid);
    assert(equip.ok,equip.reason);
  }
  advanceMainlineThroughCh4(s);
  driveCh5QuestsThrough(s);
  assert(s.defeatedBosses.includes(XI_PROJECTION_BOSS_ID));
  assert(s.lore.plotFlags.includes('flag_v11_volume_completed'));
  return s;
}
function bindTravel(s:GameState){
  const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
  const callback=app.match(/^  const handleTravelMap = [\s\S]*?^  \};/m)![0];
  const travel=runInNewContext(stripTypeScriptTypes(callback)+'\nhandleTravelMap',{
    MAPS,canTravelVolume12Map,stopActivityIfLeavingCombatMap,gameState:s,
    mutateGame:(fn:(d:GameState)=>void)=>fn(s), showToast:assert.fail,soundEngine:{playClick(){}}
  });
  return travel;
}
let clock=1769001000000;
function fight(s:GameState,id:string) {
  const m=MONSTERS[id];
  const idle=()=>advanceGame(s,.5,{now:clock+=500,rng:()=>.5});
  stopActivity(s);
  for(let k=0;k<35 && s.currentHp<computeDerivedStats(s).maxHp;k++) idle();
  const start=startCombatActivity(s,m.mapId,id,false,clock);
  assert(start.ok,id+' '+start.reason);
  const rng=seeded(20261214);
  for(let i=0;i<6000;i++) {
    if(tickCombat(s,.1,rng,clock+=100).killed) { console.log('kill',id,(i+1)/10); return; }
    if(s.activity.type!=='combat') break;
  }
  assert.fail(id+' remaining '+s.combat.monsterHp+' '+s.combat.lastDamageText);
}
it('C3 · XI projection, soul channel, refined and pre-convergence forging',t=>{
  t.mock.method(Date,'now',()=>clock);
  t.mock.method(Math,'random',seeded(20261214));
  const s=previousVolume();
  assert(enterVolume12(s,clock).ok);
  const travel=bindTravel(s);
  const tick=()=>advanceGame(s,.5,{now:clock+=500,rng:()=>.5});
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
          for(let i=0;i<6;i++)tick();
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
