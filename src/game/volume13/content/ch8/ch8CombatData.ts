/**
 * Stage XIII-CONTENT-08 (WP-01, WP-08, WP-09):
 * Chapter 8「超脱诸世」Combat Data:
 * - 15 Official Regular Monsters (M106..M120 -> Cumulative 120)
 * - 3 Official Regional Bosses:
 *   - RB22 (XIII-29, pre-T11 mandatory)
 *   - RB23 (XIII-30, pre-T12 mandatory for C_AUTH_UNIFY_CERT)
 *   - RB24 (XIII-32, post-T12 optional trial)
 *   Target TTK for regional bosses: 25..75s on real host player panels, 0.35s APS floor,
 *   non-recursive chase, zero phase skip, finite numbers, authority counter contracts.
 * - FB01 (boss_v13_copper_coffin_master, XIII-31) canonical 5-phase timing spec:
 *   P1 万道寂灭 60..90s, P2 古今皆空 75..120s, P3 诸因皆断 75..120s,
 *   P4 真我不存 90..150s, P5 超脱之证 120..180s; Total target 420..660s.
 * - NO CB08 exists!
 */

import type { V13Currencies, V13PermissionLevel, V13RealmStage } from '../../types';
import type { V13Ch8MapId } from './ch8ExplorationData';

export const CH8_APS_MIN_INTERVAL_SEC = 0.35 as const;
export const CH8_MAX_COMBAT_TICKS = 600 as const;

export interface V13Ch8MonsterDef {
  readonly monsterId: string;
  readonly mapId: V13Ch8MapId;
  readonly name: string;
  readonly stage: V13RealmStage;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly reward: Partial<V13Currencies>;
}

export interface V13Ch8BossDef {
  readonly bossId: 'RB22' | 'RB23' | 'RB24';
  readonly mapId: V13Ch8MapId;
  readonly name: string;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly optional: boolean;
  readonly phases: readonly {
    readonly phaseIndex: number;
    readonly name: string;
    readonly hpThresholdRatio: number;
    readonly counterAuthorityId: string;
    readonly mechanismSec: number;
  }[];
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  readonly targetTtkMinSec: number;
  readonly targetTtkMaxSec: number;
  readonly firstClearReward: Partial<V13Currencies>;
}

export const CH8_REGULAR_MONSTERS: readonly V13Ch8MonsterDef[] = Object.freeze([
  // XIII-29 (4 monsters: M106..M109)
  Object.freeze({ monsterId: 'M106', mapId: 'XIII-29', name: '生界灵卫', stage: 'T10', hp: 6_800_000, atk: 5200, def: 2600, reward: Object.freeze({ dao_origin: 65, primal_source: 2 }) }),
  Object.freeze({ monsterId: 'M107', mapId: 'XIII-29', name: '死寂游灵', stage: 'T10', hp: 7_400_000, atk: 5450, def: 2700, reward: Object.freeze({ dao_origin: 68, void_essence: 2 }) }),
  Object.freeze({ monsterId: 'M108', mapId: 'XIII-29', name: '枯荣倒影兽', stage: 'T10', hp: 8_000_000, atk: 5700, def: 2850, reward: Object.freeze({ dao_origin: 72, primal_source: 2 }) }),
  Object.freeze({ monsterId: 'M109', mapId: 'XIII-29', name: '轮回界卫', stage: 'T10', hp: 8_600_000, atk: 5950, def: 2950, reward: Object.freeze({ dao_origin: 75, void_essence: 3 }) }),
  // XIII-30 (4 monsters: M110..M113)
  Object.freeze({ monsterId: 'M110', mapId: 'XIII-30', name: '无相行者', stage: 'T11', hp: 12_800_000, atk: 8400, def: 4200, reward: Object.freeze({ dao_origin: 85, primal_source: 3 }) }),
  Object.freeze({ monsterId: 'M111', mapId: 'XIII-30', name: '虚形道傀', stage: 'T11', hp: 13_800_000, atk: 8800, def: 4400, reward: Object.freeze({ dao_origin: 88, void_essence: 3 }) }),
  Object.freeze({ monsterId: 'M112', mapId: 'XIII-30', name: '归真试道灵', stage: 'T11', hp: 14_800_000, atk: 9200, def: 4600, reward: Object.freeze({ dao_origin: 92, primal_source: 3 }) }),
  Object.freeze({ monsterId: 'M113', mapId: 'XIII-30', name: '七权校验傀儡', stage: 'T11', hp: 15_800_000, atk: 9600, def: 4800, reward: Object.freeze({ dao_origin: 96, primal_source: 3 }) }),
  // XIII-31 (4 monsters: M114..M117)
  Object.freeze({ monsterId: 'M114', mapId: 'XIII-31', name: '铜棺灰幕守卫', stage: 'T12', hp: 21_000_000, atk: 21000, def: 10500, reward: Object.freeze({ dao_origin: 110, primal_source: 4 }) }),
  Object.freeze({ monsterId: 'M115', mapId: 'XIII-31', name: '三世铭文卫', stage: 'T12', hp: 22_400_000, atk: 22200, def: 11100, reward: Object.freeze({ dao_origin: 115, karma_shard: 4 }) }),
  Object.freeze({ monsterId: 'M116', mapId: 'XIII-31', name: '古棺镇域使', stage: 'T12', hp: 23_800_000, atk: 23500, def: 11700, reward: Object.freeze({ dao_origin: 120, void_essence: 4 }) }),
  Object.freeze({ monsterId: 'M117', mapId: 'XIII-31', name: '寂灭试审灵', stage: 'T12', hp: 25_200_000, atk: 24800, def: 12400, reward: Object.freeze({ dao_origin: 125, primal_source: 4 }) }),
  // XIII-32 (3 monsters: M118..M120)
  Object.freeze({ monsterId: 'M118', mapId: 'XIII-32', name: '彼岸演道影', stage: 'T12', hp: 22_600_000, atk: 22800, def: 11400, reward: Object.freeze({ dao_origin: 118, primal_source: 4 }) }),
  Object.freeze({ monsterId: 'M119', mapId: 'XIII-32', name: '超脱试炼投影', stage: 'T12', hp: 24_000_000, atk: 24000, def: 12000, reward: Object.freeze({ dao_origin: 122, primal_source: 4 }) }),
  Object.freeze({ monsterId: 'M120', mapId: 'XIII-32', name: '诸世护道傀', stage: 'T12', hp: 25_600_000, atk: 25200, def: 12600, reward: Object.freeze({ dao_origin: 128, primal_source: 5 }) }),
]);

export const CH8_REGIONAL_BOSSES: readonly V13Ch8BossDef[] = Object.freeze([
  Object.freeze({
    bossId: 'RB22',
    mapId: 'XIII-29',
    name: '生死轮回守墓者',
    requiredStage: 'T10',
    requiredPermission: 'Q10',
    optional: false,
    phases: Object.freeze([
      Object.freeze({ phaseIndex: 1, name: '生机潮汐', hpThresholdRatio: 1.0, counterAuthorityId: 'AUTH-05', mechanismSec: 4 }),
      Object.freeze({ phaseIndex: 2, name: '寂灭轮回', hpThresholdRatio: 0.65, counterAuthorityId: 'AUTH-06', mechanismSec: 5 }),
      Object.freeze({ phaseIndex: 3, name: '生死同寂', hpThresholdRatio: 0.30, counterAuthorityId: 'AUTH-07', mechanismSec: 5 }),
    ]),
    hp: 62_000_000,
    atk: 12_500,
    def: 5_200,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    firstClearReward: Object.freeze({
      dao_origin: 550,
      primal_source: 18,
      world_heart: 2,
      transcend_mark: 4,
    }),
  }),
  Object.freeze({
    bossId: 'RB23',
    mapId: 'XIII-30',
    name: '无相归一裁定者',
    requiredStage: 'T11',
    requiredPermission: 'Q10',
    optional: false,
    phases: Object.freeze([
      Object.freeze({ phaseIndex: 1, name: '无相剥离', hpThresholdRatio: 1.0, counterAuthorityId: 'AUTH-01', mechanismSec: 5 }),
      Object.freeze({ phaseIndex: 2, name: '七权试衡', hpThresholdRatio: 0.65, counterAuthorityId: 'AUTH-04', mechanismSec: 5 }),
      Object.freeze({ phaseIndex: 3, name: '归一终裁', hpThresholdRatio: 0.30, counterAuthorityId: 'AUTH-07', mechanismSec: 6 }),
    ]),
    hp: 125_000_000,
    atk: 19_800,
    def: 8_400,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    firstClearReward: Object.freeze({
      dao_origin: 700,
      primal_source: 24,
      world_heart: 2,
      transcend_mark: 3,
    }),
  }),
  Object.freeze({
    bossId: 'RB24',
    mapId: 'XIII-32',
    name: '彼岸守道者',
    requiredStage: 'T12',
    requiredPermission: 'Q11',
    optional: true,
    phases: Object.freeze([
      Object.freeze({ phaseIndex: 1, name: '彼岸道域', hpThresholdRatio: 1.0, counterAuthorityId: 'AUTH-02', mechanismSec: 5 }),
      Object.freeze({ phaseIndex: 2, name: '诸世回响', hpThresholdRatio: 0.65, counterAuthorityId: 'AUTH-03', mechanismSec: 5 }),
      Object.freeze({ phaseIndex: 3, name: '超脱余韵', hpThresholdRatio: 0.30, counterAuthorityId: 'AUTH-07', mechanismSec: 6 }),
    ]),
    hp: 155_000_000,
    atk: 52_000,
    def: 22_000,
    targetTtkMinSec: 25,
    targetTtkMaxSec: 75,
    firstClearReward: Object.freeze({
      dao_origin: 900,
      primal_source: 30,
      true_self_mark: 2,
    }),
  }),
]);

export const CH8_MONSTER_MAP: Readonly<Record<string, V13Ch8MonsterDef>> = Object.freeze(
  Object.fromEntries(CH8_REGULAR_MONSTERS.map((m) => [m.monsterId, m]))
);

export const CH8_BOSS_MAP: Readonly<Record<'RB22' | 'RB23' | 'RB24', V13Ch8BossDef>> = Object.freeze({
  RB22: CH8_REGIONAL_BOSSES[0],
  RB23: CH8_REGIONAL_BOSSES[1],
  RB24: CH8_REGIONAL_BOSSES[2],
});

/**
 * WP-09: FB01 Canonical Five-Phase Display & Timing Contract (matches frozen WP-09 spec).
 */
export const CH8_FB01_CANONICAL_PHASE_SPEC = Object.freeze([
  Object.freeze({ phaseId: 'P1' as const, canonicalName: '万道寂灭', minSec: 60, maxSec: 90, requiredCounterAuthorityId: 'AUTH-01' }),
  Object.freeze({ phaseId: 'P2' as const, canonicalName: '古今皆空', minSec: 75, maxSec: 120, requiredCounterAuthorityId: 'AUTH-03' }),
  Object.freeze({ phaseId: 'P3' as const, canonicalName: '诸因皆断', minSec: 75, maxSec: 120, requiredCounterAuthorityId: 'AUTH-02' }),
  Object.freeze({ phaseId: 'P4' as const, canonicalName: '真我不存', minSec: 90, maxSec: 150, requiredCounterAuthorityId: 'AUTH-05' }),
  Object.freeze({ phaseId: 'P5' as const, canonicalName: '超脱之证', minSec: 120, maxSec: 180, requiredCounterAuthorityId: 'AUTH-07' }),
]);
export const CH8_FB01_TOTAL_TARGET_MIN_SEC = 420 as const;
export const CH8_FB01_TOTAL_TARGET_MAX_SEC = 660 as const;
