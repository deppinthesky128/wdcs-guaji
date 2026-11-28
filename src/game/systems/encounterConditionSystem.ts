import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { getRealmByIndex } from '../data/realms';
import { HISTORICAL_CLUE_MAP, WORLD_ERA_MAP } from '../data/worldLore';
import { EncounterGate, GameState } from '../types';
import { getItemCount } from './inventorySystem';

export interface GateCheckResult {
  passed: boolean;
  missingReasons: string[];
}

export function evaluateEncounterGate(state: GameState, gate: EncounterGate): GateCheckResult {
  const missingReasons: string[] = [];

  if (gate.minRealmIndex !== undefined && state.realmIndex < gate.minRealmIndex) {
    const reqRealm = getRealmByIndex(gate.minRealmIndex);
    missingReasons.push(`境界需达【${reqRealm.fullName}】`);
  }

  if (gate.requiredEraId && !state.lore.unlockedEras.includes(gate.requiredEraId)) {
    const eraName = WORLD_ERA_MAP[gate.requiredEraId]?.name ?? gate.requiredEraId;
    missingReasons.push(`需开启纪元【${eraName}】`);
  }

  if (gate.requiredMaps && gate.requiredMaps.length > 0) {
    for (const mapId of gate.requiredMaps) {
      if (!state.unlockedMaps.includes(mapId)) {
        const mapName = MAPS[mapId]?.name ?? mapId;
        missingReasons.push(`需解锁区域【${mapName}】`);
      }
    }
  }

  if (gate.requiredClues && gate.requiredClues.length > 0) {
    for (const clueId of gate.requiredClues) {
      if (!state.lore.discoveredClues.includes(clueId)) {
        const clueTitle = HISTORICAL_CLUE_MAP[clueId]?.title ?? '未知历史线索';
        missingReasons.push(`需发现线索「${clueTitle}」`);
      }
    }
  }

  if (gate.minCluesTotal !== undefined && state.lore.discoveredClues.length < gate.minCluesTotal) {
    missingReasons.push(
      `需累计探索 ${gate.minCluesTotal} 条古史伏笔（当前 ${state.lore.discoveredClues.length}/${gate.minCluesTotal}）`
    );
  }

  if (gate.requiredBosses && gate.requiredBosses.length > 0) {
    for (const bossId of gate.requiredBosses) {
      if (!state.defeatedBosses.includes(bossId)) {
        const bossName = MONSTERS[bossId]?.name ?? bossId;
        missingReasons.push(`需击败试炼首领【${bossName}】`);
      }
    }
  }

  if (gate.requiredPlotFlags && gate.requiredPlotFlags.length > 0) {
    for (const flag of gate.requiredPlotFlags) {
      if (!state.lore.plotFlags.includes(flag)) {
        missingReasons.push('需完成前置剧情或投影试炼');
      }
    }
  }

  if (gate.requiredItems && gate.requiredItems.length > 0) {
    for (const itemReq of gate.requiredItems) {
      if (getItemCount(state, itemReq.itemId) < itemReq.count) {
        const itemName = ITEMS[itemReq.itemId]?.name ?? itemReq.itemId;
        missingReasons.push(`需持有【${itemName}】×${itemReq.count}`);
      }
    }
  }

  return {
    passed: missingReasons.length === 0,
    missingReasons,
  };
}
