import assert from 'node:assert/strict';
import { it } from 'node:test';
import { registerHooks } from 'node:module';
import type { DerivedStats } from './types';

// Test-only panel substitution at the two production stats reads. Neither the
// clock, combat, authority, reward nor RNG implementation is mocked here.
let panel:DerivedStats;
const hooks=registerHooks({resolve(spec,ctx,next){
  if(spec.includes('statsSystem') && /\/(combatSystem|offlineSystem)\.ts/.test(ctx.parentURL??'')) {
    return {shortCircuit:true,url:'data:text/javascript,export const computeDerivedStats=()=>globalThis.__channelPanel()'};
  }
  return next(spec,ctx);
}});
Object.assign(globalThis,{__channelPanel:()=>panel});
const {entry,sample,bosses,now,seeded}=await import('./stage_xii_content_02_fixtures');
const {MONSTERS}=await import('./data/maps');
const {TECHNIQUES}=await import('./data/techniques');
const {getDisplayMonster}=await import('./systems/modSystem');
const {startCombatActivity,tickCombat,stopActivityIfLeavingCombatMap}=await import('./systems/combatSystem');
const {calculateAndApplyOfflineProgress}=await import('./systems/offlineSystem');
const {parseSaveJson,serializeGameStateToJson}=await import('./systems/saveSystem');
const {stopActivity}=await import('./systems/engine');
const {advanceBossMechanics:advance,applyDamageWithPhaseLocks:hit,initBossPhaseRuntimeState:init,
  simulateOfflineMultiPhaseBossEncounter:offline}=await import('./systems/bossPhaseEngine');
const {evaluateV12ChannelBossAttenuation:attenuate}=await import('./systems/volume12System');
hooks.deregister();
for (const m of bosses) MONSTERS[m.id]=m;

function encounter(i=1,tier=1,degree=0) {
  const s=entry(),m=bosses[i];
  panel=sample(s,tier,i,degree);
  const start=startCombatActivity(s,m.mapId,m.id,false,now);
  assert(start.ok,start.reason);
  assert.equal(getDisplayMonster(s,m.id)!.hp,m.hp);
  assert(s.combat.bossPhaseState);
  return s;
}
it('C1 · immediate window, shield-only attack, phase continuity and debuff duration floor',()=>{
  const s=encounter(0),m=bosses[0],r=init(m);
  const damage=()=>hit(m,r,m.hp,1e21,{state:s}).hpDamageDealt/1e21;
  assert(Math.abs(damage()-.76)<1e-9);
  for(let i=0;i<50;i++)advance(s,m,r,m.hp,.1);
  assert(Math.abs(damage()-1)<1e-9);
  const p2=hit(m,r,m.hp,1e27,{state:s});
  assert.equal(p2.nextMonsterHp,.6*m.hp);
  assert.equal(r.shieldHp,.4*m.hp);
  assert.equal(r.mechElapsedSec,5);
  advance(s,m,r,p2.nextMonsterHp,5);
  assert.equal(hit(m,r,p2.nextMonsterHp,100,{state:s}).shieldDamageDealt,76);
  hit(m,r,p2.nextMonsterHp,r.shieldHp/.76,{state:s});
  assert.equal(r.shieldHp,0);
  assert(Math.abs(damage()-1)<1e-9);
  assert.equal(hit(m,r,p2.nextMonsterHp,1e27,{state:s}).nextMonsterHp,.25*m.hp);
  assert.equal(r.currentPhaseIndex,3);
  const f=encounter(2,1,3),p=bosses[2],rt=init(p);
  advance(f,p,rt,p.hp,4.2);
  assert.equal(hit(p,rt,p.hp,1e27,{state:f}).nextMonsterHp,.65*p.hp);
  assert.equal(hit(p,rt,.65*p.hp,10000,{state:f}).shieldDamageDealt,7872);
  advance(f,p,rt,.65*p.hp,7.8);
  const third=hit(p,rt,.65*p.hp,1e27,{state:f});
  assert.equal(third.nextMonsterHp,p.hp*.25);
  assert(Math.abs(hit(p,rt,third.nextMonsterHp,1e21,{state:f}).hpDamageDealt/1e21-.928)<1e-9);
  assert.deepEqual(attenuate(f,MONSTERS.v12_mob_soul_river_spirit),{shieldMult:1,debuffMult:1,reviveMult:1,
    periodicHealMult:1,dmgReductionMult:1,debuffDurationMult:1});
});
it('C1 · whole healing cycles, split, cap, invalid cycle, once-only 1% clamp and additive revival',()=>{
  for (const d of [0,1,2,3]){
    const s=encounter(1,1,d),m=bosses[1],r=init(m),small=init(m);
    let hp=m.hp*.5;
    const heal=m.hp*.025*(d?.55:1);
    assert.equal(advance(s,m,r,hp,9.99),hp);
    hp=advance(s,m,r,hp,.01);
    assert.equal(hp,m.hp*.5+heal);
    assert.equal(advance(s,m,r,hp,0),hp);
    const big=advance(s,m,r,hp,30);
    hp=m.hp*.5;
    for(let i=0;i<400;i++) hp=advance(s,m,small,hp,.1);
    assert(Math.abs(big/hp-1)<1e-12);
    assert.equal(advance(s,m,r,hp,1000),m.hp);
    const bad=structuredClone(m);
    for(const cycleSec of [0,-1,Infinity,NaN,1e-300]){
      bad.phases![0].periodicHeal!.cycleSec=cycleSec;
      assert.equal(advance(s,bad,init(bad),hp,90),hp);
    }
    const p2=hit(m,r,m.hp,1e27,{state:s});
    assert(Math.abs(p2.nextMonsterHp/m.hp-[.36,.2375,.192,.192][d])<1e-12);
    assert(Math.abs(p2.hpDamageDealt/m.hp-.99)<1e-12);
    assert.equal(advance(s,m,r,p2.nextMonsterHp,100),p2.nextMonsterHp);
    const p3=hit(m,r,p2.nextMonsterHp,1e27,{state:s});
    assert.equal(p3.nextMonsterHp,.15*m.hp);
    assert.equal(hit(m,r,p3.nextMonsterHp,1e27,{state:s}).nextMonsterHp,0);
    assert.equal(r.channelTotals!.revivals,1);
  }
});

it('C1 · live skill, combo, retaliation, dodge counters, reflect, cancellation, defeat and restart',()=>{
  const m=bosses[1];
  for(const kind of ['normal','skill','combo','agility','triple','reflect','retaliation']){
    const s=encounter();
    const r=s.combat.bossPhaseState!;
    panel.atk=1e28;
    panel.maxHp=s.currentHp=1e29;
    panel.comboRate=kind==='combo'?1:0;
    panel.attackSpeed=.3;
    panel.counterDmg=kind==='retaliation'?1:0;
    panel.daoKeystones=kind==='triple'?['agility_dodge_3x240_strike']:kind==='reflect'?['body_no_crit_30hp_reflect']:[];
    if(kind==='agility')panel.activeStyleId='agility';
    if(kind==='skill'){
      const tech=Object.values(TECHNIQUES).find(x=>x.activeSkill)!;
      s.settings.autoCastSkills=true;
      s.techniques[tech.id]={id:tech.id,level:1,proficiency:0,equipped:true};
    }
    if(['normal','skill','combo'].includes(kind)) s.combat.playerAttackTimer=3.3;
    else s.combat.monsterAttackTimer=1;
    const before=structuredClone([s.inventory,s.copper,s.quests,s.volume12!.daoTraceInsight,s.volume12!.ancestorsTracker,s.defeatedBosses]);
    for(let i=0;i<30 && r.currentPhaseIndex===1;i++)tickCombat(s,.1,()=>['agility','triple'].includes(kind)?0:.5,now);
    if(kind==='skill')assert(Object.keys(s.combat.skillCooldowns).length);
    assert.equal(r.currentPhaseIndex,2,kind);
    assert(Math.abs(s.combat.monsterHp/m.hp-.36)<1e-12,kind);
    assert.deepEqual([s.inventory,s.copper,s.quests,s.volume12!.daoTraceInsight,s.volume12!.ancestorsTracker,s.defeatedBosses],before);
    assert(!s.codex.monsters[m.id]);
    if(kind==='normal'){
      const loaded=parseSaveJson(serializeGameStateToJson(s),now+1)!;
      assert.equal(loaded.combat.monsterHp,m.hp);
      assert.equal(Boolean(loaded.combat.bossPhaseState),false);
      tickCombat(loaded,.1,()=>.5,now+2);
      assert.equal(loaded.combat.bossPhaseState?.currentPhaseIndex,1);
    }
    stopActivity(s);
    assert(!s.combat.bossPhaseState);
    assert(startCombatActivity(s,m.mapId,m.id,false,now).ok);
    assert.deepEqual(s.combat.bossPhaseState,init(m));
    assert(stopActivityIfLeavingCombatMap(s,'other'));
    assert(!s.combat.bossPhaseState);
  }
  const dead=encounter();
  dead.currentHp=1;
  panel.daoHpRegenPctPerSec=0;
  panel.def=0;
  dead.combat.monsterAttackTimer=1;
  tickCombat(dead,.1,()=>.5,now);
  assert(!dead.combat.bossPhaseState);
});

it('C2-A · 48 live starts vs offline settlement with paired seeds and real reward counters',()=>{
  for(let c=0;c<3;c++)for(let i=0;i<4;i++)for(let d=0;d<4;d++){
    const s=encounter(c,i,d),m=bosses[c],r=s.combat.bossPhaseState!;
    const draft=structuredClone(s);
    const sim=offline(structuredClone(s),m,panel,300,now,seeded(20261214));
    const rng=seeded(20261214);
    let ticks=0;
    while(s.activity.type==='combat'&&ticks<3000){
      if(tickCombat(s,.1,rng,now+100*(++ticks)).killed)break;
    }
    assert(ticks<3000);
    assert.equal(ticks/10,sim.elapsedSec);
    assert.equal(r.triggeredPhaseIndices.length,sim.phasesTriggered);
    assert.deepEqual(r.channelTotals,sim.totals);
    assert.equal(s.codex.monsters[m.id]??0,Number(sim.won));
    const rep=calculateAndApplyOfflineProgress(draft,300,{now:now+300000,windowStartAt:now,rng:seeded(20261214)});
    assert(rep);
    assert.equal(draft.codex.monsters[m.id]??0,Number(sim.won),[c,i,d,rep.activitySummary].join(' '));
    assert.equal(draft.statsTracker.totalKills,Number(sim.won));
    assert.equal(draft.defeatedBosses.includes(m.id),sim.won);
    assert.equal(s.statsTracker.totalKills,Number(sim.won));
  }
});
