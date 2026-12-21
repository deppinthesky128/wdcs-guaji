import type { Volume13State, V13RealmStage } from '../types';
import { V13_STAGE_CONFIG_MAP } from './realmConfig';

export interface V13RealmPanelMultiplier {
  active: boolean;
  stage: V13RealmStage | null;
  stageName: string | null;
  atkMult: number;
  defMult: number;
  hpMult: number;
}

/**
 * WP-03: Computes the formal Volume 13 realm base multiplier layer.
 * - When V13 is absent or unlocked === false, returns strict identity (1, 1, 1, active=false)
 *   so V12 panel stats remain 100% untouched.
 * - Uses live V12 panel as base without re-multiplying V12 historical growth or snapshotting gear.
 * - Does NOT include Dao, Fusion, Domain, Equipment affixes, or combat transient multipliers.
 */
export function getV13RealmPanelMultiplier(v13State: Volume13State | undefined): V13RealmPanelMultiplier {
  if (!v13State || v13State.unlocked !== true || v13State.quarantine?.quarantined === true) {
    return {
      active: false,
      stage: null,
      stageName: null,
      atkMult: 1,
      defMult: 1,
      hpMult: 1,
    };
  }

  const cfg = V13_STAGE_CONFIG_MAP[v13State.realmStage] ?? V13_STAGE_CONFIG_MAP.T00;
  return {
    active: true,
    stage: cfg.stage,
    stageName: cfg.name,
    atkMult: cfg.atkMult,
    defMult: cfg.defMult,
    hpMult: cfg.hpMult,
  };
}
