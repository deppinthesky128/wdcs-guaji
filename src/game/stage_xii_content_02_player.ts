import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';
import type { GameState } from './types';
import * as quest from './systems/questSystem';
import * as xi from './systems/aboveHeavensSystem';
import { VOLUME11_QUESTS } from './data/aboveHeavensWorldData';
import { V11_SAFE_HUB_MAP_ID, XI_PROJECTION_BOSS_ID } from './data/aboveHeavensSystemsData';

import { MAPS, MONSTERS } from './data/maps';
import { createInitialGameState } from './systems/saveSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { ensureUltimateAncientLandState } from './systems/ultimateAncientLandSystem';
import { canTravelVolume12Map } from './systems/volume12System';
import { startCombatActivity, stopActivityIfLeavingCombatMap, tickCombat } from './systems/combatSystem';
import { advanceGame, stopActivity } from './systems/engine';
import { investigateExplorationNode } from './systems/explorationSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { addItemToInventory, equipInventoryItem } from './systems/inventorySystem';
import { seeded } from './stage_xii_content_02_fixtures';

// Reuse XI-17 quest drivers only. Reject their fallback plot writes and replace their
// projection slayer with actual registered, unenhanced pre-XII equipment.
export function previousVolume() {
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
export function bindTravel(s:GameState){
  const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
  const callback=app.match(/^  const handleTravelMap = [\s\S]*?^  \};/m)![0];
  const travel=runInNewContext(stripTypeScriptTypes(callback)+'\nhandleTravelMap',{
    MAPS,canTravelVolume12Map,stopActivityIfLeavingCombatMap,gameState:s,
    mutateGame:(fn:(d:GameState)=>void)=>fn(s), showToast:assert.fail,soundEngine:{playClick(){}}
  });
  return travel;
}
export let clock=1769001000000;
export function stepClock(ms:number) { return clock+=ms; }
export function fight(s:GameState,id:string, observe?: (s:GameState) => void) {
  const m=MONSTERS[id];
  const idle=()=>advanceGame(s,.5,{now:clock+=500,rng:()=>.5});
  stopActivity(s);
  for(let k=0;k<35 && s.currentHp<computeDerivedStats(s).maxHp;k++) idle();
  const start=startCombatActivity(s,m.mapId,id,false,clock);
  assert(start.ok,id+' '+start.reason);
  const rng=seeded(20261214);
  for(let i=0;i<6000;i++) {
    observe?.(s);
    if(tickCombat(s,.1,rng,clock+=100).killed) { console.log('kill',id,(i+1)/10); return (i+1)/10; }
    if(s.activity.type!=='combat') break;
  }
  assert.fail(id+' remaining '+s.combat.monsterHp+' '+s.combat.lastDamageText);
}
