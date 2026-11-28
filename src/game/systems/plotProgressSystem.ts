import { GameState } from '../types';

export function grantPlotFlag(state: GameState, flag: string): boolean {
  if (!flag || state.lore.plotFlags.includes(flag)) return false;
  state.lore.plotFlags.push(flag);
  return true;
}

export function hasPlotFlag(state: GameState, flag: string): boolean {
  return state.lore.plotFlags.includes(flag);
}

/**
 * Automatically grants narrative milestone flags based on player realm, stage, and boss progress.
 */
export function syncPlotMilestones(state: GameState): void {
  if (state.stage === 'immortal') {
    grantPlotFlag(state, 'flag_entered_immortal_stage');
  }
  if (state.realmIndex >= 17) {
    grantPlotFlag(state, 'flag_reached_deity_transformation');
  }
  if (state.realmIndex >= 22) {
    grantPlotFlag(state, 'flag_ascended_true_immortal');
  }
  if (state.realmIndex >= 27) {
    grantPlotFlag(state, 'flag_ascended_immortal_king');
  }
  if (state.realmIndex >= 29) {
    grantPlotFlag(state, 'flag_ascended_immortal_emperor');
  }
  if (state.defeatedBosses.includes('anlan_projection')) {
    grantPlotFlag(state, 'flag_survived_anlan_projection');
  }
  if (state.defeatedBosses.includes('forbidden_zone_shadow')) {
    grantPlotFlag(state, 'flag_challenged_forbidden_zone');
  }
}
