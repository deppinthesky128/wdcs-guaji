import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { BossPhaseDefinition, DerivedStats, GameState, MonsterDefinition } from './types';
import { MONSTERS } from './data/maps';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { createInitialGameState } from './systems/saveSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { enterVolume12 } from './systems/volume12System';
import { computeDerivedStats } from './systems/statsSystem';
import { addItemToInventory } from './systems/inventorySystem';

export const manifest = JSON.parse(readFileSync(new URL('../../tools/xii-channels.json', import.meta.url), 'utf8'));
export const now = 1760000000000;

export function entry() {
  // Explicit pre-volume fixture. No XII permissions, victories or quest progress.
  const s = createInitialGameState('三道', { now });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  s.level = 315;
  s.spiritRoot.awakened = true;
  s.cultivationXp = 1e16;
  s.skills.artifactForging.level = 95;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  syncUnlockedMaps(s);
  assert.ok(enterVolume12(s, now).ok);
  return s;
}

export const prep = [
  ['puz_m02_jiuqu_cleared', 'm03_hub_suppressed', 'prep_soul_river_ready'],
  ['puz_m05_coffins_sealed', 'm06_revival_hub_cut', 'prep_tomb_coffin_ready'],
  ['puz_m08_coords_calibrated', 'm09_law_hub_vented', 'prep_four_poles_ready'],
];
const soul = { cycleSec: 10, durationSec: 5, baseDropRatio: 0.24, startImmediately: true, label: '魂河侵袭' };
const poles = { cycleSec: 12, durationSec: 6, baseDropRatio: 0.24, startImmediately: true, label: '四极镇压' };
function phase(phaseIndex: number, name: string, hpThresholdPct: number, atkMult: number, opts: Partial<BossPhaseDefinition> = {}) {
  return { phaseIndex, name, hpThresholdPct, atkMult, lockHpAtThreshold: true, ...opts };
}
function boss(channel: string, tag: string, phases: BossPhaseDefinition[]): MonsterDefinition {
  return { ...MONSTERS['v12_boss_' + channel + '_emperor'], v12MechanismTag: 'v12_mech_' + tag, phases };
}
export const bosses = [
  boss('soul_river', 'soul_river_convergence', [
    phase(1,'魂河侵袭',1,1,{playerOutputDebuff:soul}),
    phase(2,'万魂护体',.6,1.10,{shieldHpRatio:.4,playerOutputDebuff:{...soul,activeWhileShieldOnly:true}}),
    phase(3,'逆流反噬',.25,1.22)]),
  boss('tomb_coffin', 'tomb_coffin_revival', [
    phase(1,'葬灭帝躯',1,1,{dmgReductionBonus:.24,periodicHeal:{cycleSec:10,hpRatio:.025,label:'回生'}}),
    phase(2,'黑棺回生',.01,1.14,{onEnterHealRatio:.35,invulnerableSec:0}),
    phase(3,'回生断绝',.15,1.20)]),
  boss('four_poles', 'four_poles_suppression', [
    phase(1,'四极镇压',1,1,{playerOutputDebuff:poles}),
    phase(2,'天柱护界',.65,1.12,{shieldHpRatio:.16,dmgReductionBonus:.38,playerOutputDebuff:poles}),
    phase(3,'法则崩解',.25,1.24,{playerOutputDebuff:{...poles,baseDropRatio:.12}})]),
];

// Synthetic snapshots reproduce the published panel inputs. Not acquisition evidence.
const profiles = [
  [1.577e23,5.010e23,6.411e24,.61,2.2,1.53,.74,1.02,.008],
  [1.220e24,1.454e24,1.778e25,.71,2.4,1.60,.75,undefined,.010],
  [6.926e23,3.511e24,3.912e25,.63,2.45,1.63,.44,1.05,.012],
  [2.843e24,7.179e24,7.783e25,.71,2.70,1.70,.75,1.08,.015],
] as const;
export function sample(s: GameState, tier: number, channel: number, degree: number): DerivedStats {
  const m = bosses[channel];
  s.unlockedMaps.push(m.mapId);
  s.currentMapId = m.mapId;
  s.level = [305,315,318,325][tier];
  s.volume12!.xiandiInternalSubStage = tier === 0 ? 'entry' : tier === 3 ? 'peak' : 'refined';
  for (const f of prep[channel].slice(0, degree)) grantPlotFlag(s, 'flag_v12_' + f);
  const base = computeDerivedStats(s);
  const [atk,def,maxHp,critRate,critDmg,attackSpeed,armorPen,hitRate,daoHpRegenPctPerSec] = profiles[tier];
  s.currentHp = maxHp;
  s.currentQi = base.maxQi;
  s.inventory = [];
  addItemToInventory(s,'pill_wilderness_blood',12);
  return { ...base, atk,def,maxHp,critRate,critDmg,attackSpeed,armorPen,hitRate:hitRate??base.hitRate,
    daoHpRegenPctPerSec,daoKeystones:[],dmgReduction:.65 };
}

export function seeded(seed:number) {
  let x = seed >>> 0;
  return () => ((x = (Math.imul(1664525,x) + 1013904223) >>> 0) / 4294967296);
}
