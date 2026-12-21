import type { V13RealmStage, V13TrueSelfDifficulty } from '../../types';

export interface V13TrueSelfArchetypeDef {
  readonly id: 'PAST' | 'PRESENT' | 'FUTURE' | 'DAO' | 'UNIQUE';
  readonly name: string;
  readonly description: string;
}

export const V13_FIVE_TRUE_SELF_ARCHETYPES: readonly V13TrueSelfArchetypeDef[] = Object.freeze([
  { id: 'PAST', name: '昔日真我', description: '溯源前十二卷凡武至祭道旧我之影' },
  { id: 'PRESENT', name: '当世真我', description: '立于当世诸世节点之真实本心' },
  { id: 'FUTURE', name: '未来真我', description: '映照超脱彼岸未竟道途之投影' },
  { id: 'DAO', name: '大道真我', description: '九大道交汇所成之法则真身' },
  { id: 'UNIQUE', name: '唯一真我', description: '超越时间线分歧的唯一不灭本源' },
]);

export interface V13TrueSelfDifficultySpec {
  readonly difficulty: V13TrueSelfDifficulty;
  readonly order: 1 | 2 | 3;
  readonly statMultiplier: number;
  readonly requiredStage: V13RealmStage;
  readonly stabilityGainFirstClear: number;
  readonly daoOriginFirstClearReward: number;
  readonly trueSelfMarkFirstClearReward: number;
  readonly repeatDaoOriginReward: number;
  readonly requiredForHiddenEnding: boolean;
  readonly requiredForT12Mainline: false;
}

export const V13_TRUE_SELF_DIFFICULTY_SPECS: readonly V13TrueSelfDifficultySpec[] = Object.freeze([
  {
    difficulty: '问道',
    order: 1,
    statMultiplier: 1.0,
    requiredStage: 'T06',
    stabilityGainFirstClear: 8,
    daoOriginFirstClearReward: 120,
    trueSelfMarkFirstClearReward: 1,
    repeatDaoOriginReward: 25,
    requiredForHiddenEnding: true,
    requiredForT12Mainline: false,
  },
  {
    difficulty: '证道',
    order: 2,
    statMultiplier: 1.45,
    requiredStage: 'T10',
    stabilityGainFirstClear: 12,
    daoOriginFirstClearReward: 200,
    trueSelfMarkFirstClearReward: 2,
    repeatDaoOriginReward: 40,
    requiredForHiddenEnding: false,
    requiredForT12Mainline: false,
  },
  {
    difficulty: '超脱',
    order: 3,
    statMultiplier: 2.1,
    requiredStage: 'T12',
    stabilityGainFirstClear: 18,
    daoOriginFirstClearReward: 320,
    trueSelfMarkFirstClearReward: 3,
    repeatDaoOriginReward: 60,
    requiredForHiddenEnding: false,
    requiredForT12Mainline: false,
  },
]);

export interface V13TrueSelfTrialDef {
  readonly trialId: 'TS-01' | 'TS-02' | 'TS-03' | 'TS-04' | 'TS-05' | 'TS-06';
  readonly name: string;
  readonly bossId: 'TB01' | 'TB02' | 'TB03' | 'TB04' | 'TB05' | 'TB06';
  readonly archetypeId: V13TrueSelfArchetypeDef['id'];
  readonly historyLink: string;
  readonly collectionRewardName: string;
  readonly baseHpTemplate: number;
  readonly baseAtkTemplate: number;
  readonly baseDefTemplate: number;
  readonly decoupledFromMainlineP06: true;
  readonly grantsMainlineDaoFruit: false;
}

export const V13_SIX_TRUE_SELF_TRIALS: readonly V13TrueSelfTrialDef[] = Object.freeze([
  {
    trialId: 'TS-01',
    name: '武道真我',
    bossId: 'TB01',
    archetypeId: 'PAST',
    historyLink: 'V1-V4',
    collectionRewardName: '武道初心传承',
    baseHpTemplate: 8.5e31,
    baseAtkTemplate: 4.2e29,
    baseDefTemplate: 4.1e29,
    decoupledFromMainlineP06: true,
    grantsMainlineDaoFruit: false,
  },
  {
    trialId: 'TS-02',
    name: '仙道真我',
    bossId: 'TB02',
    archetypeId: 'PAST',
    historyLink: 'V5-V10',
    collectionRewardName: '仙道长生传承',
    baseHpTemplate: 1.2e32,
    baseAtkTemplate: 5.5e29,
    baseDefTemplate: 5.4e29,
    decoupledFromMainlineP06: true,
    grantsMainlineDaoFruit: false,
  },
  {
    trialId: 'TS-03',
    name: '帝道真我',
    bossId: 'TB03',
    archetypeId: 'PRESENT',
    historyLink: 'V11',
    collectionRewardName: '帝道归一传承',
    baseHpTemplate: 2.0e32,
    baseAtkTemplate: 8.0e29,
    baseDefTemplate: 7.8e29,
    decoupledFromMainlineP06: true,
    grantsMainlineDaoFruit: false,
  },
  {
    trialId: 'TS-04',
    name: '祭道真我',
    bossId: 'TB04',
    archetypeId: 'PRESENT',
    historyLink: 'V12',
    collectionRewardName: '祭道不灭传承',
    baseHpTemplate: 3.4e32,
    baseAtkTemplate: 1.3e30,
    baseDefTemplate: 1.2e30,
    decoupledFromMainlineP06: true,
    grantsMainlineDaoFruit: false,
  },
  {
    trialId: 'TS-05',
    name: '大道真我',
    bossId: 'TB05',
    archetypeId: 'DAO',
    historyLink: 'V13 Ch4',
    collectionRewardName: '万道真我传承',
    baseHpTemplate: 5.6e32,
    baseAtkTemplate: 2.1e30,
    baseDefTemplate: 2.0e30,
    decoupledFromMainlineP06: true,
    grantsMainlineDaoFruit: false,
  },
  {
    trialId: 'TS-06',
    name: '超脱真我',
    bossId: 'TB06',
    archetypeId: 'UNIQUE',
    historyLink: 'V13 All',
    collectionRewardName: '超脱真我传承',
    baseHpTemplate: 9.2e32,
    baseAtkTemplate: 3.5e30,
    baseDefTemplate: 3.3e30,
    decoupledFromMainlineP06: true,
    grantsMainlineDaoFruit: false,
  },
]);

export interface V13TrueSelfInstanceConfig {
  readonly instanceId: string;
  readonly trialId: V13TrueSelfTrialDef['trialId'];
  readonly bossId: V13TrueSelfTrialDef['bossId'];
  readonly difficulty: V13TrueSelfDifficulty;
  readonly statMultiplier: number;
  readonly requiredStage: V13RealmStage;
}

export const V13_EIGHTEEN_TRUE_SELF_INSTANCES: readonly V13TrueSelfInstanceConfig[] = Object.freeze(
  V13_SIX_TRUE_SELF_TRIALS.flatMap((t) =>
    V13_TRUE_SELF_DIFFICULTY_SPECS.map((d) => ({
      instanceId: `${t.trialId}_${d.order}`,
      trialId: t.trialId,
      bossId: t.bossId,
      difficulty: d.difficulty,
      statMultiplier: d.statMultiplier,
      requiredStage: d.requiredStage,
    }))
  )
);
