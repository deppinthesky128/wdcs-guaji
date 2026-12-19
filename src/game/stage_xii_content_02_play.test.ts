import assert from 'node:assert/strict';
import { it } from 'node:test';
import { entry, manifest, now } from './stage_xii_content_02_fixtures';
import type { GameState, ExplorationNodeDefinition } from './types';
import { EXPLORATION_NODES, EXPLORATION_NODE_MAP, EXPLORATION_PUZZLES } from './data/explorationData';
import { VOLUME12_NODES, VOLUME12_PUZZLES, VOLUME12_QUESTS } from './data/volume12WorldData';
import { startTimedExploration as start, tickExplorationTimers as tick, submitPuzzleAttempt as answer,
  investigateExplorationNode as investigate, getPuzzleProgress, claimRepeatablePatrol } from './systems/explorationSystem';
import { checkGlobalSaveWriteAccess, grantUniqueV12Relic as grant, getV12CollectionTitle, syncV12CollectionAchievements as sync,
  equipV12ResonanceInscription, getV12ExplorationSpeedMultiplier, runWithV12OfflineSettlementContext } from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import { stopActivity, startCultivatingActivity } from './systems/engine';
import { stopActivityIfLeavingCombatMap } from './systems/combatSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { addItemToInventory, getItemCount, sellInventoryItem } from './systems/inventorySystem';
import { computeDerivedStats } from './systems/statsSystem';
import { exportEncryptedSave, importEncryptedSave, initializeSaveSlotSystem, createNewSaveInSlot,
  trySaveGameToSlot, loadSaveSlot, SaveSlotId } from './systems/saveSystem';

// Test-process-only content. No future definitions enter the game registries on startup.
const repeats: ExplorationNodeDefinition[] = manifest.nodes.filter((n:any)=>n.repeat).map((n:any)=>{
  const r=n.repeat;
  return { id:n.id, title:n.name, mapId:n.map, category:'repeatable', repeatable:true,
    actionType:'timed_observation', observationDurationSec:r.durationSec, cooldownSec:r.cooldownSec,
    summary:'', narrative:'', rewards:{copper:n.first.copper,items:[{itemId:r.material,count:3}]},
    repeatRewards:{copper:r.copper,items:[{itemId:r.material,count:r.qty},
      {itemId:'mat_v12_primordial_l1_fragment',count:1,chance:r.L1Chance}]} };
});
VOLUME12_NODES.push(...repeats);
for (const n of repeats) EXPLORATION_NODE_MAP[n.id]=n;
const first=repeats[0], id=first.id;
function at(s:GameState,n=first) {
  if(!s.unlockedMaps.includes(n.mapId)) s.unlockedMaps.push(n.mapId);
  s.currentMapId=n.mapId;
}
function roundtrip(s:GameState,ts=now) {
  const token=exportEncryptedSave(s,ts);
  assert(token.startsWith('WDCS1'));
  const r=importEncryptedSave(token,ts+1);
  assert(r.ok);
  return r.state;
}
function ending(s:GameState,bad:boolean){
  const e=bad?'corruption_ending':'shatter_origin';
  if (!bad) {
    // A compatibility fixture, not a proof of C01–C11 gameplay.
    testPrepareV12AuthorityEvidenceUpTo(s,'P10');
    const v=s.volume12!;
    Object.assign(v,{r29StageId:'r29_jidao_deep',r29InternalTier:11,jidaoSubStage:'deep'});
    Object.assign(v.altarFinalBattle,{nodesRemaining:[false,false,false,false],nodeHp:[0,0,0,0],
      tenAncestorsDefeatedInFinal:true,playerDeliveredFinalShatter:true});
    s.lore.plotFlags.push('flag_v12_altar_origin_shattered','flag_v12_ending_shatter_origin');
    s.defeatedBosses.push('v12_boss_plateau_consciousness');
  }
  Object.assign(s.volume12!,{endingReached:e,endingLocked:true,endingHistory:[e]});
  assert.equal(checkGlobalSaveWriteAccess(s,now).allowed,!bad,JSON.stringify(s.volume12!.researchProgress));
}

it('C5 · all 9 first payouts, independent deadlines, exact boundary, repeat-only rewards, rollback, WDCS1',t=>{
  let wall=now;
  t.mock.method(Date,'now',()=>wall);
  let s=entry();
  const dao=s.volume12!.daoTraceInsight, research=structuredClone(s.volume12!.researchProgress);
  for(const n of repeats){
    at(s,n);
    const before=s.copper;
    assert(investigate(s,n.id).ok);
    assert(!claimRepeatablePatrol(s,n.id).ok);
    assert(!start(s,n.id).ok);
    wall+=100;
    assert.deepEqual(tick(s,n.observationDurationSec!),[n.id]);
    assert.equal(s.copper-before,n.rewards.copper);
    assert.equal(s.exploration!.repeatableCooldowns![n.id],wall+n.cooldownSec!*1000);
  }
  at(s);
  assert(!start(s,id,now+1e12).ok);
  s=roundtrip(s,wall);
  const cd=s.exploration!.repeatableCooldowns!;
  assert.equal(Object.keys(cd).length,9);
  wall=now-1;
  assert(!start(s,id).ok);
  wall=cd[id]-1;
  assert(!start(s,id).ok);
  wall++;
  const copper=s.copper, mat=getItemCount(s,'mat_v12_soul_sand');
  assert(start(s,id).ok);
  assert.deepEqual(tick(s,15,{now:wall+1e12}),[id]);
  assert.equal(cd[id],wall+60000);
  assert.equal(s.copper-copper,350000);
  assert([2,3].includes(getItemCount(s,'mat_v12_soul_sand')-mat));
  assert.equal(s.exploration!.completedNodes.filter(x=>x===id).length,1);
  assert.deepEqual(s.volume12!.researchProgress,research);
  assert.equal(s.volume12!.daoTraceInsight,dao);
  assert.equal(s.defeatedBosses.length,0);
  assert.equal(Object.keys(s.volume12!.xiiRelics??{}).length,0);
  wall+=90000;
  for(const n of repeats){
    at(s,n);
    const before=s.copper;
    assert(start(s,n.id).ok);
    assert.deepEqual(tick(s,n.observationDurationSec!),[n.id]);
    assert.equal(s.copper-before,n.repeatRewards!.copper);
  }
  at(s);
  wall=Number.MAX_SAFE_INTEGER;
  assert(!start(s,id).ok);
});

it('C5 · stop, travel, activity substitution, accelerated duration, no time credit on cancellation',t=>{
  t.mock.method(Date,'now',()=>now);
  const s=entry();
  testPrepareV12AuthorityEvidenceUpTo(s,'P6');
  at(s);
  equipV12ResonanceInscription(s,'slot_explore','insc_exp_veil_step');
  const speed=getV12ExplorationSpeedMultiplier(s,first);
  assert(speed>1);
  const cd=s.exploration!.repeatableCooldowns!;
  cd[id]=now-10;
  const copper=s.copper;
  for(const cancel of [()=>stopActivity(s),()=>stopActivityIfLeavingCombatMap(s,repeats[1].mapId),
    ()=>startCultivatingActivity(s)]){
    assert(start(s,id).ok);
    tick(s,3);
    cancel();
    assert.deepEqual(tick(s,100),[]);
    assert.equal(s.copper,copper);
    assert.equal(cd[id],now-10);
    stopActivity(s);
  }
  assert(start(s,id).ok);
  assert.deepEqual(tick(s,15/speed),[id]);
  assert.equal(cd[id],now+60000);
});

it('C5 · offline once, idle time after completion, no auto-restart, old save, Mod/map/ending guards',t=>{
  let wall=now;
  t.mock.method(Date,'now',()=>wall);
  const s=entry();
  delete s.exploration!.repeatableCooldowns;
  at(s);
  const copper=s.copper;
  assert(start(s,id).ok);
  wall+=120000;
  // Same offline world settlement without an exploration payout (including baseline achievements).
  const control=structuredClone(s);
  delete control.exploration!.activeTimers![id];
  calculateAndApplyOfflineProgress(control,120,{now:wall,windowStartAt:now});
  const report=calculateAndApplyOfflineProgress(s,120,{now:wall,windowStartAt:now});
  assert(report);
  assert.equal(s.copper-control.copper,800000);
  assert.equal(getItemCount(s,'mat_v12_soul_sand')-getItemCount(control,'mat_v12_soul_sand'),3);
  assert.equal(s.activity.type,'idle');
  assert.equal(s.exploration!.repeatableCooldowns![id],now+75000);
  assert(start(s,id).ok);
  stopActivity(s);
  const bad=structuredClone(s);
  ending(bad,true);
  assert(!start(bad,id).ok);
  assert.deepEqual(tick(bad,100),[]);
  ending(s,false);
  assert(start(s,id).ok);
  assert.deepEqual(tick(s,15),[id]);
  const locked=entry();
  assert(!start(locked,repeats[2].id).ok);
  at(locked);
  locked.settings.enabledMods.perfect_zhetian=false;
  assert(!start(locked,id).ok);
});

it('C6 · all 3 staged arrays, required node, retry, stage flags, offline, persisted progress and single payout',()=>{
  for(const n of manifest.nodes.filter((x:any)=>x.group==='A')){
    const s=entry(),pid=n.puzzle;
    const node:ExplorationNodeDefinition={id:n.id,mapId:n.map,title:n.name,summary:'',narrative:'',
      category:'main',actionType:'puzzle_trial',puzzleId:pid,rewards:{copper:n.first.copper,plotFlags:n.first.flags},requiredFlags:n.requires};
    EXPLORATION_NODE_MAP[n.id]=node;
    EXPLORATION_NODES.push(node);
    VOLUME12_NODES.push(node);
    const stages=manifest.stages.filter((x:string[])=>x[6].includes(n.id.slice(9,12))).map((x:string[])=>({
      mode:'select',prompt:x[3],solution:[x[4].replaceAll('*','')[0]],options:[],stageFlag:x[6],wrongFeedback:x[5]
    }));
    VOLUME12_PUZZLES[pid]=EXPLORATION_PUZZLES[pid]={id:pid,mapId:n.map,title:n.name,category:'main',type:'array',description:'',
      clueNotes:[],hints:['','',''],stages,rewards:{copper:n.first.copper}};
    at(s,node);
    assert(!answer(s,pid,stages[0].solution).ok);
    s.lore.plotFlags.push(...n.requires);
    if (n.pre) s.quests[n.pre] = {questId:n.pre,status:'active',progress:[]};
    const bad=structuredClone(s);
    ending(bad,true);
    assert(!answer(bad,pid,stages[0].solution).ok);
    assert(!bad.exploration!.puzzles[pid]);
    const broken=structuredClone(s);
    getPuzzleProgress(broken,pid).currentStage=stages.length-1;
    assert(!answer(broken,pid,stages.at(-1).solution).ok);
    getPuzzleProgress(broken,pid).solved=true;
    assert(!investigate(broken,n.id).ok);
    assert(!runWithV12OfflineSettlementContext(s,()=>answer(s,pid,stages[0].solution)).ok);
    let draft=s;
    const copper=s.copper;
    for(const [i,stage] of stages.entries()){
      assert.equal(answer(draft,pid,['wrong']).message,stage.wrongFeedback);
      assert.equal(draft.copper,copper);
      const res=answer(draft,pid,stage.solution);
      assert(res.ok,res.message);
      assert(draft.lore.plotFlags.includes(stage.stageFlag));
      assert.equal(res.solved,i===stages.length-1);
      stopActivityIfLeavingCombatMap(draft,first.mapId);
      at(draft);
      assert(!answer(draft,pid,stage.solution).ok);
      draft=roundtrip(draft);
      at(draft,node);
    }
    answer(draft,pid,stages.at(-1).solution);
    assert.equal(draft.copper-copper,n.first.copper);
    assert(draft.exploration!.completedNodes.includes(n.id));
    assert(draft.lore.plotFlags.includes(n.first.flags[0]));
  }
});

// Only registered, claimed side quests are recognized. A synthetic claim isolates the reward API.
const sources = manifest.extra.slice(0,9).map((x:any)=>x.id) as string[];
function registerSideFixtures() {
  for(const x of manifest.extra.slice(0,9)) {
    if(!VOLUME12_QUESTS.some(q=>q.id===x.id))
      VOLUME12_QUESTS.push({...VOLUME12_QUESTS[0],id:x.id,type:'side',requiredMapId:x.map,objectives:[],rewards:{}});
  }
}
function claimFixture(s:GameState,i:number) {
  const questId=sources[i];
  s.quests[questId]={questId,status:'claimed',progress:[1]};
  return grant(s,questId,now);
}
it('C6 · authoritative relics, no inventory, atomic failure/retry, all four achievements and terminal guards',()=>{
  const s=entry();
  // All nine channel relic sources are now registered; use a synthetic unregistered claim for the rejection path.
  s.quests['q_v12_side_synthetic_unregistered'] = { questId: 'q_v12_side_synthetic_unregistered', status: 'claimed', progress: [1] };
  assert(!grant(s, 'q_v12_side_synthetic_unregistered', now));
  delete s.quests['q_v12_side_synthetic_unregistered'];
  registerSideFixtures();
  assert(!grant(s,sources[1],now));
  const bad=structuredClone(s);
  ending(bad,true);
  assert(!claimFixture(bad,0));
  assert.deepEqual(sync(bad,now),[]);
  const prior=structuredClone(s.aboveHeavens);
  const copper=s.copper;
  const before=computeDerivedStats(s);
  for(let i=0;i<9;i++){
    if(i===2){
      const full=structuredClone(s);
      assert(addItemToInventory(full,'pill_v12_clear_origin_elixir',Number.MAX_SAFE_INTEGER));
      const n=getItemCount(full,'mat_v12_soul_sand');
      assert(claimFixture(full,i));
      assert.equal(full.copper,copper);
      assert.equal(getItemCount(full,'mat_v12_soul_sand'),n);
      assert(!full.volume12!.xiiCollectionAchievements?.ach_v12_soul_river_seeker?.rewarded);
      full.inventory=full.inventory.filter(x=>x.itemId!=='pill_v12_clear_origin_elixir');
      assert.deepEqual(sync(full,now),['ach_v12_soul_river_seeker']);
      assert.equal(full.copper,copper+10000000);
    }
    assert(claimFixture(s,i));
    assert(!claimFixture(s,i));
    const relic=manifest.extra[i].first.relic;
    assert.equal(addItemToInventory(s,relic),null);
    assert(!sellInventoryItem(s,relic).ok);
    assert.equal(getItemCount(s,relic),0);
  }
  assert.equal(Object.keys(s.volume12!.xiiRelics!).length,9);
  assert.equal(Object.keys(s.volume12!.xiiCollectionAchievements!).length,4);
  assert.equal(getV12CollectionTitle(s),'三道溯源者');
  assert.equal(s.copper,copper+67000000);
  for(const [key,n] of Object.entries(manifest.extra[12].first)){
    if(key.startsWith('pill_')||key.startsWith('mat_')) assert.equal(getItemCount(s,key),n);
  }
  assert.deepEqual(computeDerivedStats(s),before);
  assert.deepEqual(s.aboveHeavens,prior);
  let restored=s;
  for(let i=1;i<=3;i++){
    restored=roundtrip(restored,now+i*1000);
    assert.deepEqual(sync(restored,now),[]);
    assert.equal(restored.copper,s.copper);
    assert.deepEqual(restored.volume12!.xiiRelics,s.volume12!.xiiRelics);
    assert.deepEqual(restored.volume12!.xiiCollectionAchievements,s.volume12!.xiiCollectionAchievements);
  }
  const post=entry();
  ending(post,false);
  for(let j=0;j<3;j++)assert(claimFixture(post,j));
  assert(post.volume12!.xiiCollectionAchievements!.ach_v12_soul_river_seeker.rewarded);
  assert.equal(post.volume12!.endingReached,'shatter_origin');
});

it('C5/C6 · separate timed rewards, relic sets and paid ledgers in all six actual slots',t=>{
  registerSideFixtures();
  const db=new Map<string,string>();
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>db.set(k,v),
    removeItem:(k:string)=>db.delete(k),clear:()=>db.clear(),
    key:(i:number)=>[...db.keys()][i]??null,get length(){return db.size;}
  }});
  t.after(()=>{if(old) Object.defineProperty(globalThis,'localStorage',old);else Reflect.deleteProperty(globalThis,'localStorage');});
  let wall=now;
  t.mock.method(Date,'now',()=>wall);
  initializeSaveSlotSystem(now);
  for(let i=1;i<=6;i++){
    const slot=('slot_'+i) as SaveSlotId;
    wall=now+i*1000;
    const created=createNewSaveInSlot(slot,{playerName:'三道'+i,now:wall});
    assert(created.ok);
    const s=entry();
    s.saveId=created.state.saveId;
    at(s);
    assert(start(s,id).ok);
    assert.deepEqual(tick(s,15),[id]);
    for(let j=0;j<i;j++)assert(claimFixture(s,j));
    assert(trySaveGameToSlot(slot,s,{now:wall+1}).ok);
  }
  for(let i=1;i<=6;i++){
    const result=loadSaveSlot(('slot_'+i) as SaveSlotId,now+8000);
    assert(result.ok);
    const s=result.state;
    assert.equal(s.exploration!.repeatableCooldowns![id],now+i*1000+60000);
    assert.equal(Object.keys(s.volume12!.xiiRelics!).length,i);
    assert.equal(Object.keys(s.volume12!.xiiCollectionAchievements??{}).length,Math.floor(i/3));
    assert.deepEqual(sync(s,now+8000),[]);
  }
});
