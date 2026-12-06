import { GameState, MapDefinition } from '../types';
import { checkAboveHeavensEntryEligibility } from './aboveHeavensSystem';
import { checkBorderWarEntry } from './borderWarSystem';
import { checkExoticRealmEntry } from './exoticRealmSystem';
import { checkImmortalDomainEntry } from './immortalDomainSystem';
import { isModEnabled } from './modSystem';
import { checkNineHeavensEntry } from './nineHeavensSystem';
import { checkDamCrossingEligibility } from './ultimateAncientLandSystem';
import { checkUpperRealmEntry } from './upperRealmSystem';

export type GatedModVolumeTab =
  | 'upperRealm'
  | 'nineHeavens'
  | 'exoticRealm'
  | 'borderWar'
  | 'immortalDomain'
  | 'seaOfRealms'
  | 'ultimateAncientLand'
  | 'aboveHeavens'
  | 'volume12';

export type GatedModVolumeTabId = GatedModVolumeTab;

export const GATED_MOD_VOLUME_TABS: ReadonlySet<GatedModVolumeTabId> = new Set<GatedModVolumeTabId>([
  'upperRealm',
  'nineHeavens',
  'exoticRealm',
  'borderWar',
  'immortalDomain',
  'seaOfRealms',
  'ultimateAncientLand',
  'aboveHeavens',
  'volume12',
]);

/**
 * Determines whether a later-volume Mod sidebar tab should appear in the left menu.
 * Requires `perfect_zhetian` Mod enabled AND at least ONE non-Mod prerequisite satisfied:
 * - upperRealm (三千道州): >= 1 of (realm >= 合体期·初期, 下界八域核心通关, 北海鲲鹏传承, 虚神界试炼 >= 2)
 * - nineHeavens (九天帝关): >= 1 of (realm >= 大乘期, 仙古遗地核心/天神书院资格)
 * - exoticRealm (异域王族): >= 1 of (realm >= 渡劫/大乘高阶, 第五卷帝关/天渊线索)
 * - borderWar (边荒战局): >= 1 of (realm >= 22, 第六卷跨越天渊, flag_v7_exotic_war_prelude)
 * - immortalDomain (仙域葬土): >= 1 of (realm >= 真仙境, 完成第七卷获取第八卷前奏)
 * - seaOfRealms (界海沉浮): 完成第八卷长生古路前段勘测获取界海坐标 (flag_v9_sea_of_realms_coords)
 * - ultimateAncientLand (终极古地): 跨坝前置7项中至少达成1项
 * - aboveHeavens (上苍之上): >= 1 of (条件二 境界位格, 条件三 第十卷坐标交接)
 * - volume12 (诡异高原): 完成第十一卷终章或已获诡异高原坐标/踏入通道
 */
export function isModVolumeMenuUnlocked(state: GameState, tabId: string): boolean {
  if (!GATED_MOD_VOLUME_TABS.has(tabId as GatedModVolumeTabId)) return true;
  if (!isModEnabled(state, 'perfect_zhetian')) return false;

  switch (tabId as GatedModVolumeTab) {
    case 'upperRealm': {
      const gate = checkUpperRealmEntry(state);
      // checks[0] is Mod enabled; checks[1..] are the 4 unlock conditions
      return gate.checks.slice(1).some((c) => c.met);
    }
    case 'nineHeavens': {
      const gate = checkNineHeavensEntry(state);
      return gate.checks.slice(1).some((c) => c.met);
    }
    case 'exoticRealm': {
      const gate = checkExoticRealmEntry(state);
      return gate.checks.slice(1).some((c) => c.met);
    }
    case 'borderWar': {
      const gate = checkBorderWarEntry(state);
      return gate.checks.slice(1).some((c) => c.met);
    }
    case 'immortalDomain': {
      const gate = checkImmortalDomainEntry(state);
      return gate.checks.slice(1).some((c) => c.met);
    }
    case 'seaOfRealms': {
      return (
        Boolean(state.lore?.plotFlags?.includes('flag_v9_sea_of_realms_coords')) ||
        Boolean(state.immortalDomain?.seaOfRealmsCoordsDiscovered)
      );
    }
    case 'ultimateAncientLand': {
      const gate = checkDamCrossingEligibility(state);
      // checks[0] is Mod enabled; checks[1..7] are the 7 dam-crossing prerequisites
      return gate.checks.slice(1).some((c) => c.met);
    }
    case 'aboveHeavens': {
      const gate = checkAboveHeavensEntryEligibility(state);
      // 条件二 境界位格 (realmOk) OR 条件三 第十卷坐标交接 (coordsFlagOk)
      return gate.realmOk || gate.coordsFlagOk;
    }
    case 'volume12': {
      const flags = state.lore?.plotFlags ?? [];
      return (
        Boolean(state.volume12?.enteredAt) ||
        flags.includes('flag_v11_volume_completed') ||
        flags.includes('flag_v12_entered_plateau_routes') ||
        Boolean(state.aboveHeavens?.xiCoordinateManifestation) ||
        state.unlockedMaps.some((id) => id.startsWith('xii_'))
      );
    }
    default:
      return true;
  }
}

/**
 * Maps a MapDefinition to its corresponding gated Mod volume tab (if any).
 */
export function getMapGatedVolumeTab(map: MapDefinition): GatedModVolumeTab | null {
  switch (map.regionGroup) {
    case 'upper_provinces':
    case 'xiangu_ruins':
      return 'upperRealm';
    case 'nine_heavens_borderland':
    case 'original_imperial_city':
      return 'nineHeavens';
    case 'exotic_realm':
      return 'exoticRealm';
    case 'border_war':
      return 'borderWar';
    case 'immortal_domain':
    case 'burial_ground':
    case 'longevity_road':
      return 'immortalDomain';
    case 'sea_of_realms':
      return 'seaOfRealms';
    case 'dam_beyond':
    case 'dark_land':
    case 'ultimate_ancient_land':
      return 'ultimateAncientLand';
    case 'above_heavens':
      return 'aboveHeavens';
    case 'v12_soul_river':
    case 'v12_emperor_tomb':
    case 'v12_four_poles':
    case 'v12_plateau_periphery':
    case 'v12_plateau_buffer':
    case 'v12_plateau_core':
    case 'v12_dark_altar':
    case 'v12_ancient_netherworld':
      return 'volume12';
    default:
      return null;
  }
}

/**
 * World Map visibility rule:
 * 1) Locked regions (not in state.unlockedMaps) are NEVER displayed in World Map.
 * 2) Maps belonging to gated Mod volumes additionally require that volume menu to be unlocked.
 */
export function isMapVisibleInWorldMap(state: GameState, map: MapDefinition): boolean {
  if (!state.unlockedMaps.includes(map.id)) {
    return false;
  }
  const volumeTab = getMapGatedVolumeTab(map);
  if (volumeTab && !isModVolumeMenuUnlocked(state, volumeTab)) {
    return false;
  }
  return true;
}
