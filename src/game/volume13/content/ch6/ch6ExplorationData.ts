/**
 * Stage XIII-CONTENT-06 (WP-01 / WP-02):
 * Chapter 6「真我唯一」Authoritative Exploration Registry:
 * - 4 Official Maps:
 *   XIII-21 万世真我镜海 (14 nodes)
 *   XIII-22 昔日之我 (16 nodes)
 *   XIII-23 未来之我 (16 nodes)
 *   XIII-24 唯一真我之境 (18 nodes)
 * - Total: 64 official exploration nodes (6-chapter cumulative: 24 maps / 352 nodes).
 * - Strictly zero hidden maps (XIII-H01..H08) and zero reconstructed worlds (RW01..RW06).
 */

import type {
  V13Currencies,
  V13PermissionLevel,
  V13RealmStage,
  V13WorldStateMode,
} from '../../types';

export type V13Ch6MapId = 'XIII-21' | 'XIII-22' | 'XIII-23' | 'XIII-24';

export interface V13Ch6MapDef {
  readonly mapId: V13Ch6MapId;
  readonly name: string;
  readonly nodeCount: number;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly bossId: 'RB16' | 'RB17' | 'RB18' | 'CB06';
  readonly summary: string;
}

export type V13Ch6NodeCategory =
  | 'regular'
  | 'trial_gate'
  | 'stele_site'
  | 'causal_anchor'
  | 'authority_site'
  | 'boss_gate'
  | 'closure_altar';

export interface V13Ch6ExplorationNodeDef {
  readonly nodeId: string;
  readonly mapId: V13Ch6MapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly category: V13Ch6NodeCategory;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly requiredWorldState: V13WorldStateMode;
  readonly prerequisiteNodeIds: readonly string[];
  readonly onlineOnly: boolean;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly grantsAuthorityQualification?: {
    readonly authorityId: 'AUTH-06' | 'AUTH-07';
    readonly tier: 1 | 2;
  };
  readonly grantsDfS08SubKey?: 'DF_S08_SUB_XIII22' | 'DF_S08_SUB_XIII23' | 'DF_S08_SUB_XIII24';
  readonly trueSelfTrialUnlockId?: 'TS-01' | 'TS-02' | 'TS-03' | 'TS-04' | 'TS-05' | 'TS-06';
  readonly steleResonanceId?: string;
  readonly description: string;
}

export const CH6_DF_S08_SUB_KEYS = Object.freeze([
  'DF_S08_SUB_XIII22',
  'DF_S08_SUB_XIII23',
  'DF_S08_SUB_XIII24',
] as const);

export const CH6_MAPS: readonly V13Ch6MapDef[] = Object.freeze([
  {
    mapId: 'XIII-21',
    name: '万世真我镜海',
    nodeCount: 14,
    requiredStage: 'T06',
    requiredPermission: 'Q8',
    bossId: 'RB16',
    summary: '第六篇首图（14节点）：T06/Q8合法入图，前区完成RB16与DF_S07(+22)后突破T07，解锁AUTH-06 A1与AUTH-07 A1及TS-01/TS-02试炼入口。',
  },
  {
    mapId: 'XIII-22',
    name: '昔日之我',
    nodeCount: 16,
    requiredStage: 'T07',
    requiredPermission: 'Q8',
    bossId: 'RB17',
    summary: '第六篇次图（16节点）：回溯凡尘至超脱前的过往真我投影，开放TS-03/TS-04与旧档回溯遗碑勘验，击败RB17并取得DF_S08首印。',
  },
  {
    mapId: 'XIII-23',
    name: '未来之我',
    nodeCount: 16,
    requiredStage: 'T07',
    requiredPermission: 'Q8',
    bossId: 'RB18',
    summary: '第六篇三图（16节点）：映照诸世未至之我，开放TS-05/TS-06与因果树第六支CT-B06锚点，击败RB18并取得DF_S08次印。',
  },
  {
    mapId: 'XIII-24',
    name: '唯一真我之境',
    nodeCount: 18,
    requiredStage: 'T07',
    requiredPermission: 'Q8',
    bossId: 'CB06',
    summary: '第六篇终图（18节点）：获取AUTH-07 A2资格，挑战五阶段CB06诸世真我，解锁Q9、铸就P06(S2)、领取DF_S08(+28->204)并突破T08收束第六篇。',
  },
]);

export const CH6_MAP_MAP: Readonly<Record<V13Ch6MapId, V13Ch6MapDef>> = Object.freeze(
  Object.fromEntries(CH6_MAPS.map((m) => [m.mapId, m])) as Record<V13Ch6MapId, V13Ch6MapDef>
);

interface RawNode {
  id: string;
  mapId: V13Ch6MapId;
  idx: number;
  name: string;
  cat: V13Ch6NodeCategory;
  stage: V13RealmStage;
  perm: V13PermissionLevel;
  ws: V13WorldStateMode;
  pre: string[];
  online: boolean;
  rew: Partial<V13Currencies>;
  exp: string;
  authQual?: { authorityId: 'AUTH-06' | 'AUTH-07'; tier: 1 | 2 };
  dfSub?: 'DF_S08_SUB_XIII22' | 'DF_S08_SUB_XIII23' | 'DF_S08_SUB_XIII24';
  tsUnlock?: 'TS-01' | 'TS-02' | 'TS-03' | 'TS-04' | 'TS-05' | 'TS-06';
  steleId?: string;
  desc: string;
}

const RAW_NODES: RawNode[] = [
  // ================= XIII-21 万世真我镜海 (14 nodes) =================
  { id: 'CH6_N01', mapId: 'XIII-21', idx: 1, name: '镜海初渡台', cat: 'regular', stage: 'T06', perm: 'Q8', ws: 'present', pre: [], online: false, rew: { dao_origin: 55, primal_source: 3 }, exp: '3200000', desc: '踏入万世真我镜海的首座渡台（T06/Q8合法直达）。' },
  { id: 'CH6_N02', mapId: 'XIII-21', idx: 2, name: '万象倒影廊', cat: 'regular', stage: 'T06', perm: 'Q8', ws: 'present', pre: ['CH6_N01'], online: false, rew: { dao_origin: 55, void_essence: 4 }, exp: '3400000', desc: '镜面折射出千百道似是而非的道影。' },
  { id: 'CH6_N03', mapId: 'XIII-21', idx: 3, name: '真我初鉴碑', cat: 'stele_site', stage: 'T06', perm: 'Q8', ws: 'present', pre: ['CH6_N02'], online: false, rew: { dao_origin: 60, time_crystal: 4, true_self_mark: 1 }, exp: '3600000', steleId: 'ST-01', desc: '唤醒前十二卷遗碑共鸣的首座镜碑。' },
  { id: 'CH6_N04', mapId: 'XIII-21', idx: 4, name: '寂灭镜渊口', cat: 'authority_site', stage: 'T06', perm: 'Q8', ws: 'present', pre: ['CH6_N03'], online: true, rew: { dao_origin: 65, primal_source: 4, void_essence: 5 }, exp: '3900000', authQual: { authorityId: 'AUTH-06', tier: 1 }, desc: '于寂灭镜渊证得 AUTH-06「寂灭」A1 资格（D44权威节点）。' },
  { id: 'CH6_N05', mapId: 'XIII-21', idx: 5, name: '归真灵台', cat: 'authority_site', stage: 'T06', perm: 'Q8', ws: 'present', pre: ['CH6_N04'], online: true, rew: { dao_origin: 65, primal_source: 4, true_self_mark: 1 }, exp: '4100000', authQual: { authorityId: 'AUTH-07', tier: 1 }, desc: '于归真灵台证得 AUTH-07「归真」A1 资格（D44权威节点）。' },
  { id: 'CH6_N06', mapId: 'XIII-21', idx: 6, name: '镜海真影门', cat: 'boss_gate', stage: 'T06', perm: 'Q8', ws: 'present', pre: ['CH6_N05'], online: true, rew: { dao_origin: 75, primal_source: 5, void_essence: 6, true_self_mark: 1 }, exp: '4500000', desc: '通往 RB16「镜海真影」与 T07 突破前置试炼的镜门。' },
  { id: 'CH6_N07', mapId: 'XIII-21', idx: 7, name: '心镜明台', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N06'], online: false, rew: { dao_origin: 60, time_crystal: 3 }, exp: '4200000', desc: '突破 T07 后方可稳立的明心镜台。' },
  { id: 'CH6_N08', mapId: 'XIII-21', idx: 8, name: '真我试炼门·壹', cat: 'trial_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N07'], online: true, rew: { dao_origin: 65, true_self_mark: 1 }, exp: '4400000', tsUnlock: 'TS-01', desc: '开启六重真我试炼 TS-01（问道初阶）。' },
  { id: 'CH6_N09', mapId: 'XIII-21', idx: 9, name: '遗碑铭文廊·上', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N08'], online: false, rew: { dao_origin: 60, time_crystal: 4 }, exp: '4500000', steleId: 'ST-02', desc: '在过去态镜海映照凡尘与筑基时代遗碑。' },
  { id: 'CH6_N10', mapId: 'XIII-21', idx: 10, name: '虚影折光池', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'void', pre: ['CH6_N09'], online: false, rew: { dao_origin: 60, void_essence: 5 }, exp: '4600000', desc: '虚无态下显露镜海底层折射纹路。' },
  { id: 'CH6_N11', mapId: 'XIII-21', idx: 11, name: '真我试炼门·贰', cat: 'trial_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N10'], online: true, rew: { dao_origin: 65, true_self_mark: 1 }, exp: '4700000', tsUnlock: 'TS-02', desc: '开启六重真我试炼 TS-02（问道二阶）。' },
  { id: 'CH6_N12', mapId: 'XIII-21', idx: 12, name: '千世回声阁', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N11'], online: false, rew: { dao_origin: 65, karma_shard: 6 }, exp: '4800000', desc: '收集万世修行者的真我低语。' },
  { id: 'CH6_N13', mapId: 'XIII-21', idx: 13, name: '镜海古碑殿', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N12'], online: false, rew: { dao_origin: 70, time_crystal: 4 }, exp: '4900000', steleId: 'ST-03', desc: '十三遗碑共鸣殿堂的镜海分阁。' },
  { id: 'CH6_N14', mapId: 'XIII-21', idx: 14, name: '昔世渡桥口', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N13'], online: false, rew: { dao_origin: 70, primal_source: 4, true_self_mark: 1 }, exp: '5100000', desc: '打通前往 XIII-22「昔日之我」的镜海渡桥。' },

  // ================= XIII-22 昔日之我 (16 nodes) =================
  { id: 'CH6_N15', mapId: 'XIII-22', idx: 1, name: '旧世凡尘墟', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N14'], online: false, rew: { dao_origin: 65, time_crystal: 4 }, exp: '5200000', desc: '昔日初入武道时的旧世残影。' },
  { id: 'CH6_N16', mapId: 'XIII-22', idx: 2, name: '青衫初剑碑', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N15'], online: false, rew: { dao_origin: 65, time_crystal: 4 }, exp: '5300000', steleId: 'ST-04', desc: '拓印前卷剑道与武道成长遗碑。' },
  { id: 'CH6_N17', mapId: 'XIII-22', idx: 3, name: '岁月旧影廊', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N16'], online: false, rew: { dao_origin: 65, karma_shard: 6 }, exp: '5400000', desc: '旧日抉择与因果交织的长廊。' },
  { id: 'CH6_N18', mapId: 'XIII-22', idx: 4, name: '真我试炼门·叁', cat: 'trial_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N17'], online: true, rew: { dao_origin: 70, true_self_mark: 1 }, exp: '5600000', tsUnlock: 'TS-03', desc: '开启六重真我试炼 TS-03（昔世执念）。' },
  { id: 'CH6_N19', mapId: 'XIII-22', idx: 5, name: '古籍残页台', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N18'], online: false, rew: { dao_origin: 65, time_crystal: 4 }, exp: '5600000', steleId: 'ST-05', desc: '旧档若缺历史计数，可在此完成回溯勘验补全遗碑资格。' },
  { id: 'CH6_N20', mapId: 'XIII-22', idx: 6, name: '破碎道心潭', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N19'], online: false, rew: { dao_origin: 65, primal_source: 4 }, exp: '5700000', desc: '洗涤过往道心裂痕的静潭。' },
  { id: 'CH6_N21', mapId: 'XIII-22', idx: 7, name: '旧友虚影亭', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N20'], online: false, rew: { dao_origin: 70, karma_shard: 7 }, exp: '5800000', desc: '重温前十二卷同道并肩的回响。' },
  { id: 'CH6_N22', mapId: 'XIII-22', idx: 8, name: '山河遗碑阁', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N21'], online: false, rew: { dao_origin: 70, time_crystal: 4 }, exp: '5900000', steleId: 'ST-06', desc: '收录大荒至仙域征程的遗碑阁。' },
  { id: 'CH6_N23', mapId: 'XIII-22', idx: 9, name: '劫灰重燃炉', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'void', pre: ['CH6_N22'], online: false, rew: { dao_origin: 70, void_essence: 6 }, exp: '6000000', desc: '虚无态下提炼昔日劫火余温。' },
  { id: 'CH6_N24', mapId: 'XIII-22', idx: 10, name: '真我试炼门·肆', cat: 'trial_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N23'], online: true, rew: { dao_origin: 75, true_self_mark: 1 }, exp: '6200000', tsUnlock: 'TS-04', desc: '开启六重真我试炼 TS-04（旧世心魔）。' },
  { id: 'CH6_N25', mapId: 'XIII-22', idx: 11, name: '帝路残阶', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N24'], online: false, rew: { dao_origin: 70, primal_source: 4 }, exp: '6300000', steleId: 'ST-07', desc: '铭刻准帝至仙帝征途的古碑石阶。' },
  { id: 'CH6_N26', mapId: 'XIII-22', idx: 12, name: '祭道余焰池', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N25'], online: false, rew: { dao_origin: 75, primal_source: 4 }, exp: '6400000', desc: '祭道余火在昔日之我境中化作温润明灯。' },
  { id: 'CH6_N27', mapId: 'XIII-22', idx: 13, name: '高原旧誓碑', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N26'], online: false, rew: { dao_origin: 75, time_crystal: 5 }, exp: '6500000', steleId: 'ST-08', desc: '对照第十二卷终战誓铭的遗碑。' },
  { id: 'CH6_N28', mapId: 'XIII-22', idx: 14, name: '忘川回望岸', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N27'], online: false, rew: { dao_origin: 75, karma_shard: 8 }, exp: '6600000', desc: '回望而不沉溺的道心试炼岸。' },
  { id: 'CH6_N29', mapId: 'XIII-22', idx: 15, name: '昔我印证台', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N28'], online: true, rew: { dao_origin: 80, true_self_mark: 1 }, exp: '6800000', dfSub: 'DF_S08_SUB_XIII22', desc: '取得 DF_S08 唯一真我道果的首枚子印凭证。' },
  { id: 'CH6_N30', mapId: 'XIII-22', idx: 16, name: '昔世道影殿', cat: 'boss_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N29'], online: true, rew: { dao_origin: 85, primal_source: 5, true_self_mark: 1 }, exp: '7100000', desc: '直面区域首领 RB17「昔世道影」的终殿。' },

  // ================= XIII-23 未来之我 (16 nodes) =================
  { id: 'CH6_N31', mapId: 'XIII-23', idx: 1, name: '未至星廊', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'future', pre: ['CH6_N30'], online: false, rew: { dao_origin: 75, time_crystal: 4 }, exp: '7200000', desc: '踏入未来之我疆域的首条星光回廊。' },
  { id: 'CH6_N32', mapId: 'XIII-23', idx: 2, name: '千途分岔口', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'future', pre: ['CH6_N31'], online: false, rew: { dao_origin: 75, karma_shard: 8 }, exp: '7300000', desc: '万千未定未来在此分岔流转。' },
  { id: 'CH6_N33', mapId: 'XIII-23', idx: 3, name: '星海遗碑柱', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'future', pre: ['CH6_N32'], online: false, rew: { dao_origin: 75, time_crystal: 5 }, exp: '7400000', steleId: 'ST-09', desc: '将旧世遗碑投影向未来纪元。' },
  { id: 'CH6_N34', mapId: 'XIII-23', idx: 4, name: '真我试炼门·伍', cat: 'trial_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N33'], online: true, rew: { dao_origin: 80, true_self_mark: 1 }, exp: '7600000', tsUnlock: 'TS-05', desc: '开启六重真我试炼 TS-05（未来道劫）。' },
  { id: 'CH6_N35', mapId: 'XIII-23', idx: 5, name: '虚实折界桥', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'void', pre: ['CH6_N34'], online: false, rew: { dao_origin: 80, void_essence: 6 }, exp: '7700000', desc: '在虚无态中分辨真实未来与虚幻泡影。' },
  { id: 'CH6_N36', mapId: 'XIII-23', idx: 6, name: '诸天明灯台', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N35'], online: false, rew: { dao_origin: 80, time_crystal: 5 }, exp: '7800000', steleId: 'ST-10', desc: '以遗碑星火锚定未来真我坐标。' },
  { id: 'CH6_N37', mapId: 'XIII-23', idx: 7, name: '未成道果园', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'future', pre: ['CH6_N36'], online: false, rew: { dao_origin: 80, primal_source: 5 }, exp: '7900000', desc: '尚未结成的未来道果虚影林。' },
  { id: 'CH6_N38', mapId: 'XIII-23', idx: 8, name: '因果真我支锚', cat: 'causal_anchor', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N37'], online: true, rew: { dao_origin: 85, karma_shard: 10, true_self_mark: 1 }, exp: '8200000', desc: '点亮因果树第六支 CT-B06「真我」的正式锚点（不提前开放CT-B07）。' },
  { id: 'CH6_N39', mapId: 'XIII-23', idx: 9, name: '长河映照亭', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'future', pre: ['CH6_N38'], online: false, rew: { dao_origin: 80, time_crystal: 5 }, exp: '8300000', steleId: 'ST-11', desc: '映照岁月长河未来段的遗碑亭。' },
  { id: 'CH6_N40', mapId: 'XIII-23', idx: 10, name: '真我试炼门·陆', cat: 'trial_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N39'], online: true, rew: { dao_origin: 85, true_self_mark: 1 }, exp: '8500000', tsUnlock: 'TS-06', desc: '开启六重真我试炼 TS-06（万世归一）。' },
  { id: 'CH6_N41', mapId: 'XIII-23', idx: 11, name: '无尽回环廊', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'future', pre: ['CH6_N40'], online: false, rew: { dao_origin: 85, karma_shard: 9 }, exp: '8600000', desc: '斩断未来回环幻境的澄明回廊。' },
  { id: 'CH6_N42', mapId: 'XIII-23', idx: 12, name: '超脱古铭石', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N41'], online: false, rew: { dao_origin: 85, time_crystal: 5 }, exp: '8700000', steleId: 'ST-12', desc: '十三遗碑第十二碑铭共鸣石。' },
  { id: 'CH6_N43', mapId: 'XIII-23', idx: 13, name: '万影归一桥', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N42'], online: false, rew: { dao_origin: 85, primal_source: 5 }, exp: '8800000', desc: '收拢所有未来分身投影的归桥。' },
  { id: 'CH6_N44', mapId: 'XIII-23', idx: 14, name: '真我铭心阁', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N43'], online: false, rew: { dao_origin: 85, time_crystal: 6 }, exp: '8900000', steleId: 'ST-13', desc: '十三遗碑终碑共鸣阁，补全十三碑总谱。' },
  { id: 'CH6_N45', mapId: 'XIII-23', idx: 15, name: '未来印证台', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N44'], online: true, rew: { dao_origin: 90, true_self_mark: 1 }, exp: '9100000', dfSub: 'DF_S08_SUB_XIII23', desc: '取得 DF_S08 唯一真我道果的次枚子印凭证。' },
  { id: 'CH6_N46', mapId: 'XIII-23', idx: 16, name: '未来投影殿', cat: 'boss_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N45'], online: true, rew: { dao_origin: 95, primal_source: 6, true_self_mark: 1 }, exp: '9400000', desc: '直面区域首领 RB18「未来投影」的终殿。' },

  // ================= XIII-24 唯一真我之境 (18 nodes) =================
  { id: 'CH6_N47', mapId: 'XIII-24', idx: 1, name: '唯一境初门', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N46'], online: false, rew: { dao_origin: 90, primal_source: 5 }, exp: '9600000', desc: '万世投影止步于此，唯真我本源可入。' },
  { id: 'CH6_N48', mapId: 'XIII-24', idx: 2, name: '三世同映阶', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'past', pre: ['CH6_N47'], online: false, rew: { dao_origin: 90, time_crystal: 5 }, exp: '9800000', desc: '过去、现世、未来三影同聚之阶。' },
  { id: 'CH6_N49', mapId: 'XIII-24', idx: 3, name: '虚海止澜台', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'void', pre: ['CH6_N48'], online: false, rew: { dao_origin: 90, void_essence: 7 }, exp: '10000000', desc: '在虚无态中令万世波澜尽归平镜。' },
  { id: 'CH6_N50', mapId: 'XIII-24', idx: 4, name: '诸法归心廊', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N49'], online: false, rew: { dao_origin: 95, karma_shard: 10 }, exp: '10200000', desc: '九大道与融合印记在此归于本心。' },
  { id: 'CH6_N51', mapId: 'XIII-24', idx: 5, name: '十三碑星穹', cat: 'stele_site', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N50'], online: false, rew: { dao_origin: 95, time_crystal: 6, true_self_mark: 1 }, exp: '10400000', desc: '十三遗碑星光垂落，为真我之战提供共鸣见证。' },
  { id: 'CH6_N52', mapId: 'XIII-24', idx: 6, name: '归真二阶坛', cat: 'authority_site', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N51'], online: true, rew: { dao_origin: 100, primal_source: 6, true_self_mark: 1 }, exp: '10800000', authQual: { authorityId: 'AUTH-07', tier: 2 }, desc: '证得 AUTH-07「归真」A2 资格（D44权威节点；A4保留至XIII-30）。' },
  { id: 'CH6_N53', mapId: 'XIII-24', idx: 7, name: '破妄澄明池', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N52'], online: false, rew: { dao_origin: 95, primal_source: 5 }, exp: '11000000', desc: '剥离一切虚伪道影的澄明古池。' },
  { id: 'CH6_N54', mapId: 'XIII-24', idx: 8, name: '因果净庭', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N53'], online: false, rew: { dao_origin: 95, karma_shard: 10 }, exp: '11200000', desc: '因果线在此收束为唯一主轴。' },
  { id: 'CH6_N55', mapId: 'XIII-24', idx: 9, name: '未来澄镜亭', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'future', pre: ['CH6_N54'], online: false, rew: { dao_origin: 95, time_crystal: 6 }, exp: '11400000', desc: '未来态下确认真我唯一不散。' },
  { id: 'CH6_N56', mapId: 'XIII-24', idx: 10, name: '无垢心殿', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N55'], online: false, rew: { dao_origin: 100, true_self_mark: 1 }, exp: '11600000', desc: '直面诸世真我前的最终调息殿堂。' },
  { id: 'CH6_N57', mapId: 'XIII-24', idx: 11, name: '万世映心桥', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N56'], online: false, rew: { dao_origin: 100, primal_source: 6 }, exp: '11800000', desc: '横跨万世镜渊的最后一道长桥。' },
  { id: 'CH6_N58', mapId: 'XIII-24', idx: 12, name: '诸世真我终庭', cat: 'boss_gate', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N57'], online: true, rew: { dao_origin: 110, primal_source: 6, true_self_mark: 1 }, exp: '12200000', desc: '章节首领 CB06「诸世真我」（五阶段）的正式决战庭。' },
  { id: 'CH6_N59', mapId: 'XIII-24', idx: 13, name: '万影消融台', cat: 'regular', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N58'], online: false, rew: { dao_origin: 100, void_essence: 8 }, exp: '12400000', desc: '击败 CB06 后万千虚影归于唯一真我。' },
  { id: 'CH6_N60', mapId: 'XIII-24', idx: 14, name: '唯一真我收束坛', cat: 'closure_altar', stage: 'T07', perm: 'Q8', ws: 'present', pre: ['CH6_N59'], online: true, rew: { dao_origin: 110, primal_source: 6, true_self_mark: 2 }, exp: '12800000', desc: '完成 XIII-24 唯一真我收束试炼，解锁 Q9 权限。' },
  { id: 'CH6_N61', mapId: 'XIII-24', idx: 15, name: '真我之证铸碑', cat: 'closure_altar', stage: 'T07', perm: 'Q9', ws: 'present', pre: ['CH6_N60'], online: true, rew: { dao_origin: 110, true_self_mark: 1 }, exp: '13000000', desc: '铸就第六枚超脱证明 P06「真我之证」（S0→S1→S2）。' },
  { id: 'CH6_N62', mapId: 'XIII-24', idx: 16, name: '唯一道果总台', cat: 'closure_altar', stage: 'T07', perm: 'Q9', ws: 'present', pre: ['CH6_N61'], online: true, rew: { dao_origin: 115, primal_source: 6 }, exp: '13200000', dfSub: 'DF_S08_SUB_XIII24', desc: '集齐 DF_S08 末印并领取 +28 道果（累计 204）。' },
  { id: 'CH6_N63', mapId: 'XIII-24', idx: 17, name: '唯一登阶坛', cat: 'closure_altar', stage: 'T07', perm: 'Q9', ws: 'present', pre: ['CH6_N62'], online: true, rew: { dao_origin: 120, primal_source: 6, true_self_mark: 1 }, exp: '13600000', desc: '完成 T08「超脱七重·唯一」合法突破的登阶古坛。' },
  { id: 'CH6_N64', mapId: 'XIII-24', idx: 18, name: '原初界门前哨', cat: 'closure_altar', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH6_N63'], online: true, rew: { dao_origin: 125, primal_source: 6 }, exp: '14000000', desc: '第六篇「真我唯一」正式收束之门（第七篇 XIII-25 保持待开放锁定）。' },
];

export const CH6_EXPLORATION_NODES: readonly V13Ch6ExplorationNodeDef[] = Object.freeze(
  RAW_NODES.map((r) =>
    Object.freeze({
      nodeId: r.id,
      mapId: r.mapId,
      indexInMap: r.idx,
      name: r.name,
      category: r.cat,
      requiredStage: r.stage,
      requiredPermission: r.perm,
      requiredWorldState: r.ws,
      prerequisiteNodeIds: Object.freeze(r.pre),
      onlineOnly: r.online,
      rewards: Object.freeze(r.rew),
      daoExpReward: r.exp,
      grantsAuthorityQualification: r.authQual ? Object.freeze(r.authQual) : undefined,
      grantsDfS08SubKey: r.dfSub,
      trueSelfTrialUnlockId: r.tsUnlock,
      steleResonanceId: r.steleId,
      description: r.desc,
    })
  )
);

export const CH6_NODE_MAP: Readonly<Record<string, V13Ch6ExplorationNodeDef>> = Object.freeze(
  Object.fromEntries(CH6_EXPLORATION_NODES.map((n) => [n.nodeId, n]))
);
