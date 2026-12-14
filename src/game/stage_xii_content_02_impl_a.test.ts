import assert from 'node:assert/strict';
import { it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { CombatView } from '../components/CombatView';
import { VOLUME12_QUESTS as quests, VOLUME12_PUZZLES } from './data/volume12WorldData';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { MONSTERS } from './data/maps';
import { DAO_TREE_NODES } from './data/daoTreeData';
import { syncDaoTreePointsForRealm, unlockDaoNode } from './systems/daoTreeSystem';
import { acceptQuest, autoOfferMainQuests, claimQuestReward, syncQuestProgress, joinSect } from './systems/questSystem';
import { advanceGame, stopActivity } from './systems/engine';
import { investigateExplorationNode, startTimedExploration, submitPuzzleAttempt,
  isHiddenNodeRevealed } from './systems/explorationSystem';
import { settleV12CorruptionExposure, advanceV12AuthorityLevel, enterVolume12, evaluateV12ChannelBossAttenuation,
  syncV12CollectionAchievements, getV12CollectionTitle, runWithV12OfflineSettlementContext } from './systems/volume12System';
import { computeDerivedStats } from './systems/statsSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { importEncryptedSave, exportEncryptedSave } from './systems/saveSystem';
import { getItemCount, sellInventoryItem } from './systems/inventorySystem';
import { previousVolume, fight, bindTravel, clock, stepClock } from './stage_xii_content_02_player';
import { manifest, seeded } from './stage_xii_content_02_fixtures';
import type { GameState } from './types';

const boss=MONSTERS.v12_boss_soul_river_emperor;
const nodes=manifest.nodes.slice(0,18).map((n:{id:string})=>EXPLORATION_NODE_MAP[n.id]);
const side=manifest.extra.slice(0,3);
const puzzle=VOLUME12_PUZZLES[nodes[7].puzzleId!];
const roundtrip=(s:GameState)=>{
  const token=exportEncryptedSave(s,clock);
  assert(token.startsWith('WDCS1'));
  const r=importEncryptedSave(token,stepClock(1));
  assert(r.ok);
  return r.state;
};
function go(s:GameState,i:number) {
  const map=nodes[i].mapId;
  assert(s.unlockedMaps.includes(map));
  bindTravel(s)(map);
  assert.equal(s.currentMapId,map);
}
function tick(s:GameState,count:number) {
  for(let i=0;i<count*2;i++) advanceGame(s,.5,{now:stepClock(500),rng:()=>.5});
}
function complete(s:GameState,i:number,reply?:string) {
  const n=nodes[i], copper=s.copper;
  assert.equal(s.currentMapId,n.mapId);
  if(n.observationDurationSec){
    const start=startTimedExploration(s,n.id,clock);
    assert(start.ok,n.id+' '+start.message);
    assert.equal(s.activity.type,'exploration');
    tick(s,n.observationDurationSec);
    assert.equal(s.activity.type,'idle');
  } else if(n.puzzleId){
    for(const st of VOLUME12_PUZZLES[n.puzzleId].stages)assert(submitPuzzleAttempt(s,n.puzzleId,st.solution).ok);
  } else {
    const r=investigateExplorationNode(s,n.id,clock,()=>.5,reply);
    assert(r.ok,n.id+' '+r.message);
  }
  assert(s.exploration!.completedNodes.includes(n.id),n.id);
  if(manifest.nodes[i].group!=='old') assert.equal(s.copper-copper,n.rewards.copper,n.id);
  for(const f of n.rewards.plotFlags??[])assert(s.lore.plotFlags.includes(f),f);
}
function claim(s:GameState,id:string) {
  syncQuestProgress(s);
  assert.equal(s.quests[id].status,'completed',id);
  assert(claimQuestReward(s,id).ok,id);
  assert(!claimQuestReward(s,id).ok);
}
function sideQuest(s:GameState,i:number) {
  const q=side[i], id=q.id;
  const [a,...rest]=[[1,2,3],[8,9],[14,15]][i];
  assert(!startTimedExploration(s,nodes[rest[0]].id).ok);
  if(i>0)assert(!acceptQuest(s,id));
  complete(s,a);
  assert(acceptQuest(s,id));
  for(const n of rest)complete(s,n);
  const prior=s.copper, sand=getItemCount(s,'mat_v12_soul_sand'), pill=getItemCount(s,'pill_v12_clear_origin_elixir');
  claim(s,id);
  const relic=s.volume12!.xiiRelics![q.first.relic];
  assert.equal(relic.sourceId,id);
  assert.equal(getItemCount(s,relic.itemId),0);
  assert(!sellInventoryItem(s,relic.itemId).ok);
  assert.equal(s.copper-prior,q.first.copper+(i===2?10000000:0));
  assert.equal(getItemCount(s,'mat_v12_soul_sand')-sand,i===2?10:4);
  assert.equal(getItemCount(s,'pill_v12_clear_origin_elixir')-pill,i===2?3:0);
  assert(!acceptQuest(s,id));
  assert.deepEqual(syncV12CollectionAchievements(s,clock),[]);
}
function renderMap(s:GameState) {
  return renderToStaticMarkup(createElement(ExplorationView,{state:s,initialMapId:s.currentMapId} as any));
}
function challenge(s:GameState,d:number,label:string) {
  const expected=[1,.7,.595,.595][d];
  const mult=evaluateV12ChannelBossAttenuation(s,boss);
  assert.equal(mult.shieldMult,expected);
  assert(Math.abs(mult.debuffMult-[1,.55,.55,.385][d])<1e-9);
  const before=structuredClone(s.volume12!.ancestorsTracker);
  const seen=new Set<number>();
  let shield=0;
  const seconds=fight(s,boss.id,player=>{
    const r=player.combat.bossPhaseState!;
    if(seen.has(r.currentPhaseIndex))return;
    seen.add(r.currentPhaseIndex);
    const html=renderToStaticMarkup(createElement(CombatView,{state:player,stats:computeDerivedStats(player)} as any));
    assert(html.includes(r.currentPhaseName) && html.includes('万魂归流'));
    if(r.currentPhaseIndex===2){
      shield=r.shieldMaxHp;
      assert(html.includes('护盾'));
      assert.equal(shield,Math.round(boss.hp*.4*expected));
    }
  });
  assert.deepEqual([...seen],[1,2,3]);
  assert.deepEqual(s.volume12!.ancestorsTracker,before);
  console.log('SOUL',label,d,seconds,shield,mult.debuffMult);
}
for(const variant of ['A','B']) it('A7 · XI-17 through P1 without side requirements · '+variant,t=>{
  t.mock.method(Date,'now',()=>clock);
  t.mock.method(Math,'random',seeded(20261214));
  let s=roundtrip(previousVolume());
  if(variant==='B'){
    assert(joinSect(s,'sect_taixu_immortal').ok);
    const tree=syncDaoTreePointsForRealm(s);
    for(const n of DAO_TREE_NODES.filter(n=>n.trunk==='sword'&&n.tier<=3)){
      const r=unlockDaoNode(s,n.id);
      assert(r.ok,n.id+r.message);
    }
    const actual=syncDaoTreePointsForRealm(s);
    assert(actual.spentPoints>0 && actual.spentPoints<=tree.totalPoints);
    console.log('DAO',actual.totalPoints,actual.spentPoints,actual.unlockedNodeIds.join(','));
  }
  assert(enterVolume12(s,clock).ok);
  autoOfferMainQuests(s);
  for(const i of [0,3,6])assert(s.unlockedMaps.includes(quests[i].requiredMapId!));
  go(s,0);
  assert(!isHiddenNodeRevealed(s,nodes[4]).revealed);
  assert(!acceptQuest(s,side[0].id));
  complete(s,0);
  assert(isHiddenNodeRevealed(s,nodes[4]).revealed);
  const html=renderMap(s);
  for(const text of ['接取支线','安抚','询问','静观','首次采集'])assert(html.includes(text),text);
  for(const choice of ['安抚','询问','静观']){
    const alt=structuredClone(s);
    complete(alt,4,choice);
    assert(!investigateExplorationNode(alt,nodes[4].id,clock,Math.random,choice).ok);
  }
  fight(s,'v12_mob_soul_river_spirit');
  fight(s,'v12_mob_soul_river_spirit');
  claim(s,quests[0].id);
  go(s,6);
  assert(!submitPuzzleAttempt(s,puzzle.id,['B']).ok);
  complete(s,6);
  fight(s,'v12_elite_soul_ferry_envoy');
  assert(!claimQuestReward(s,quests[1].id).ok);
  assert(!runWithV12OfflineSettlementContext(s,()=>submitPuzzleAttempt(s,puzzle.id,['B'])).ok);
  assert(!isHiddenNodeRevealed(s,nodes[10]).revealed);
  const jump=structuredClone(s);
  assert(!submitPuzzleAttempt(jump,puzzle.id,['C']).ok);
  assert.equal(jump.exploration!.puzzles[puzzle.id].currentStage,0);
  const start=s.copper;
  for(const [i,st] of puzzle.stages.entries()){
    assert.equal(submitPuzzleAttempt(s,puzzle.id,['A']).message,st.wrongFeedback);
    const r=submitPuzzleAttempt(s,puzzle.id,st.solution);
    assert(r.ok,r.message);
    assert.equal(r.solved,i===2);
    go(s,0);
    assert(!submitPuzzleAttempt(s,puzzle.id,['C']).ok);
    s=roundtrip(s);
    go(s,6);
    assert(s.lore.plotFlags.includes(st.stageFlag!));
    assert.equal(s.exploration!.puzzles[puzzle.id].currentStage,i+1);
  }
  assert(!submitPuzzleAttempt(s,puzzle.id,['C']).ok);
  assert.equal(s.copper-start,2000000);
  claim(s,quests[1].id);
  go(s,12);
  complete(s,12);
  assert(!isHiddenNodeRevealed(s,nodes[16]).revealed);
  const panel=computeDerivedStats(s);
  console.log('PANEL',variant,panel.atk,panel.def,panel.maxHp,s.volume12!.sageMarks);
  assert(!s.techniques.tech_eternal_immortality);
  assert(!s.unlockedMaps.some(id=>id.startsWith('xii_m10')));
  assert.equal(s.volume12!.authorityLevel,'P0');
  assert(!s.defeatedBosses.includes('v12_boss_four_poles_emperor'));
  if(variant==='A'){
    // K3-compatible no-preparation snapshot only. This is not a new-player S0 route.
    const old=structuredClone(s);
    old.lore.plotFlags=old.lore.plotFlags.filter(f=>!f.startsWith('flag_v12_puz_m02_'));
    old.exploration!.completedNodes=old.exploration!.completedNodes.filter(id=>id!==nodes[7].id);
    delete old.exploration!.puzzles[puzzle.id];
    challenge(roundtrip(old),0,'legacy');
    const early=structuredClone(s);
    challenge(early,1,'A');
    assert(!claimQuestReward(early,quests[2].id).ok);
  }
  complete(s,13);
  const opt=structuredClone(s);
  challenge(s,2,variant);
  claim(s,quests[2].id);
  if(s.volume12!.authorityLevel==='P0')advanceV12AuthorityLevel(s,{now:clock});
  assert.equal(s.volume12!.authorityLevel,'P1');
  assert.equal(s.volume12!.daoTraceSourcesRecorded!.filter(x=>x==='dao_puz_m03').length,1);
  assert.equal(nodes.filter((n:any)=>s.exploration!.completedNodes.includes(n.id)).length,5);
  assert(!s.volume12!.xiiRelics);
  assert.equal(s.volume12!.daoTraceInsight,7);
  assert(!Object.keys(s.quests).some(id=>id.startsWith('q_v12_side_')));
  if(variant==='B')return;
  for(const [i,index] of [0,6,12].entries()){
    go(opt,index);
    sideQuest(opt,i);
    complete(opt,[4,10,16][i],['安抚',undefined,'与残影对话'][i]);
  }
  assert.equal(Object.keys(opt.volume12!.xiiRelics!).length,3);
  assert.deepEqual(Object.keys(opt.volume12!.xiiCollectionAchievements!),['ach_v12_soul_river_seeker']);
  assert.equal(getV12CollectionTitle(opt),undefined);
  const restored=roundtrip(opt);
  assert.deepEqual(restored.volume12!.xiiRelics,opt.volume12!.xiiRelics);
  assert.deepEqual(syncV12CollectionAchievements(restored,clock),[]);
  challenge(restored,3,'A');
  const bad=structuredClone(s);
  settleV12CorruptionExposure(bad,60000,bad.currentMapId,{isOffline:false,now:stepClock(60000000)});
  assert.equal(bad.volume12!.endingReached,'corruption_ending');
  const unchanged=structuredClone(bad);
  assert(!acceptQuest(bad,side[0].id));
  assert(!investigateExplorationNode(bad,nodes[16].id,clock,Math.random,'与残影对话').ok);
  assert(!startTimedExploration(bad,nodes[17].id).ok);
  assert.deepEqual(bad,unchanged);
  const saved=roundtrip(s);
  assert.equal(saved.quests[quests[2].id].status,'claimed');
  assert.equal(saved.volume12!.authorityLevel,'P1');
  runRepeats(restored);
});

function runRepeats(s:GameState){
  const before=structuredClone([s.volume12!.daoTraceInsight,s.volume12!.researchProgress,s.defeatedBosses,s.volume12!.xiiRelics]);
  for(const i of [5,11,17]){
    go(s,i);
    const n=nodes[i],id=n.id,base=s.copper;
    assert(startTimedExploration(s,id).ok);
    tick(s,1);stopActivity(s);
    assert(startTimedExploration(s,id).ok);
    go(s,i===5?6:0);
    assert.equal(s.activity.type,'idle');
    assert.equal(s.copper,base);
    go(s,i);
    complete(s,i);
    const end=clock+n.cooldownSec!*1000;
    assert.equal(s.exploration!.repeatableCooldowns![id],end);
    s=roundtrip(s);
    assert.equal(s.exploration!.repeatableCooldowns![id],end);
    assert(!startTimedExploration(s,id,end+1e9).ok);
    assert(renderMap(s).includes('冷却中'));
    stepClock(end-clock);
    assert(startTimedExploration(s,id).ok);
    const prior=s.copper;
    tick(s,n.observationDurationSec!);
    assert.equal(s.copper-prior,n.repeatRewards.copper);
    stepClock(n.cooldownSec!*1000);
    assert(startTimedExploration(s,id).ok);
    const start=clock;
    const control=structuredClone(s);
    stopActivity(control);
    stepClock(180000);
    for(const x of [s,control])calculateAndApplyOfflineProgress(x,180,{now:clock,windowStartAt:start,rng:()=>.5});
    assert.equal(s.copper-control.copper,n.repeatRewards.copper);
    assert.equal(s.activity.type,'idle');
  }
  assert.deepEqual([s.volume12!.daoTraceInsight,s.volume12!.researchProgress,s.defeatedBosses,s.volume12!.xiiRelics],before);
}
