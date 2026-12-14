import assert from 'node:assert/strict';
import { it } from 'node:test';
import { simulatePeriodicEncounter } from './systems/combatSystem';
import { simulateOfflineMultiPhaseBossEncounter } from './systems/bossPhaseEngine';
import { entry, bosses, now, sample, seeded, manifest } from './stage_xii_content_02_fixtures';

const pct = (values: number[], p: number) => values.length
  ? +values.sort((a,b)=>a-b)[Math.ceil(p*values.length)-1].toFixed(3) : null;
const dist = (a:number[]) => [.1,.5,.9].map(p=>pct(a,p)).join('/');
const seed = 20261214;

it('C2 · 48 synthetic profiles, paired deterministic frames and 100 independent random streams per cell', () => {
  const base = entry();
  let serial = 0;
  for (const [channel,m] of bosses.entries()) for (const [i,tier] of ['T1','T1.5','T2','T3'].entries()) {
    for (let degree=0;degree<4;degree++) {
      const s = structuredClone(base);
      const stats = sample(s,i,channel,degree);
      const online = (n:number) => simulatePeriodicEncounter(s,m,stats,300,now,seeded(n),'online');
      const a = online(seed);
      const b = simulateOfflineMultiPhaseBossEncounter(structuredClone(s),m,stats,300,now,seeded(seed));
      assert.deepEqual([a.won,a.phasesTriggered,a.totals,a.healingItemsConsumed],
        [b.won,b.phasesTriggered,b.totals,b.healingItemsConsumed]);
      assert.equal(a.killDelta,Number(a.won));
      assert(Math.abs(b.elapsedSec-a.elapsedSec)/a.elapsedSec<=.12);
      const {hpDamage,shieldDamage,periodicHeal,revivalHeal,revivals} = a.totals!;
      const effectiveHP = m.hp + shieldDamage + periodicHeal + revivalHeal;
      const dps = (hpDamage + shieldDamage)/a.elapsedSec;
      if (a.won) assert(Math.abs(dps*a.elapsedSec/effectiveHP-1)<1e-9);
      const wins:number[]=[], lows:number[]=[], meds:number[]=[];
      let anomalies = 0;
      for (let n=1;n<=100;n++) {
        const r = online(seed + serial * 100 + n);
        if (r.won) wins.push(r.elapsedSec);
        lows.push(r.minHp/stats.maxHp*100);
        meds.push(r.healingItemsConsumed);
        if (r.killDelta!==Number(r.won) || (r.won && r.phasesTriggered!==3) ||
            r.totals!.revivals!==Number(channel===1 && r.phasesTriggered>=2) ||
            r.phasesTriggered>3 || r.elapsedSec>=300) anomalies++;
      }
      console.log('MATRIX|'+[channel+1,tier,'S'+degree,a.won?'胜':'败',a.elapsedSec,b.elapsedSec,
        a.phasesTriggered,revivals,a.killDelta,periodicHeal.toExponential(4),revivalHeal.toExponential(4),
        hpDamage.toExponential(4),effectiveHP.toExponential(4),dps.toExponential(4),wins.length,
        pct(wins,.5)??'—',pct(wins,.9)??'—',dist(lows),dist(meds),anomalies].join('|')+'|');
      assert.equal(anomalies,0);
      serial++;
    }
  }
  assert.equal(serial,48);
});

it('C4 · single slot economic rotation, independent of the unavailable candidate script',()=>{
  const nodes = manifest.nodes.filter((n:any)=>n.repeat).map((n:any)=>n.repeat);
  function report(label:string, list:typeof nodes, speed=1, transfer=0, gather=false) {
    let active=0, cycle=0, copper=0, materials=0, fragments=0;
    for (const n of list) {
      active += n.durationSec/speed + transfer;
      cycle = Math.max(cycle,n.durationSec/speed+n.cooldownSec);
      copper += n.copper;
      materials += Array.isArray(n.qty)?(n.qty[0]+n.qty[1])/2:n.qty;
      fragments += n.L1Chance;
    }
    cycle = Math.max(active,cycle);
    const wait = cycle-active;
    if(gather) {
      materials += Math.floor(wait/6)*1.5;
      fragments += Math.floor(wait/6)*.18;
    }
    console.log('ECON', label,cycle,...[copper,materials,fragments].map(n=>+(n*3600/cycle).toFixed(2)));
    return cycle;
  }
  assert.equal(report('C1',[nodes[8]]),110);
  assert.equal(report('C2',nodes.slice(0,3)),110);
  assert.equal(report('C3',nodes),159);
  report('C4',nodes.slice(0,3),1,0,true);
  report('C5',nodes,1.23,2);
});
