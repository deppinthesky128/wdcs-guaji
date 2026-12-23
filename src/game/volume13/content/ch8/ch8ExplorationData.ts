/**
 * Stage XIII-CONTENT-08 (WP-01, WP-02, WP-03, WP-05, WP-12):
 * Chapter 8「超脱诸世」Official Maps (XIII-29..32), 48 Mutually-Exclusive Exploration Nodes (14/16/10/8),
 * Life-Death Dual-State Mechanics, Formless & ANCHOR-04 Research, and T12 Seven-Stage Breakthrough Ritual.
 *
 * Canonical map names strictly reuse V13_CANONICAL_MAP_NAMES via getCanonicalV13MapName.
 * NO CB08 exists; official maps = 32, total official exploration nodes = 464.
 */

import { getCanonicalV13MapName } from '../../domain/exploration/mapRegistry';
import type {
  V13Currencies,
  V13PermissionLevel,
  V13RealmStage,
  V13WorldStateMode,
} from '../../types';

export type V13Ch8MapId = 'XIII-29' | 'XIII-30' | 'XIII-31' | 'XIII-32';

export interface V13Ch8MapDef {
  readonly mapId: V13Ch8MapId;
  readonly name: string;
  readonly nodeCount: number;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly bossId: 'RB22' | 'RB23' | 'FB01' | 'RB24';
  readonly bossOptional: boolean;
  readonly summary: string;
}

export const CH8_OFFICIAL_MAPS: readonly V13Ch8MapDef[] = Object.freeze([
  Object.freeze({
    mapId: 'XIII-29',
    name: getCanonicalV13MapName('XIII-29'),
    nodeCount: 14,
    requiredStage: 'T10',
    requiredPermission: 'Q10',
    bossId: 'RB22',
    bossOptional: false,
    summary: '生死双态交界，存在连续性验证、P05生死证明圆满、AUTH-06寂灭权能A2/A4资格与T11半步祭道之上突破。',
  }),
  Object.freeze({
    mapId: 'XIII-30',
    name: getCanonicalV13MapName('XIII-30'),
    nodeCount: 16,
    requiredStage: 'T11',
    requiredPermission: 'Q10',
    bossId: 'RB23',
    bossOptional: false,
    summary: '无相探索、ANCHOR-04超脱锚点、AUTH-07归真A4资格、七权能归一认证(RB23)与T12祭道之上七阶段突破仪式。',
  }),
  Object.freeze({
    mapId: 'XIII-31',
    name: getCanonicalV13MapName('XIII-31'),
    nodeCount: 10,
    requiredStage: 'T12',
    requiredPermission: 'Q11',
    bossId: 'FB01',
    bossOptional: false,
    summary: '三世铜棺终极试炼之地，仅限T12/Q11/300道果/七证明S3/七权能A4+在线迎战五阶段终极Boss FB01。',
  }),
  Object.freeze({
    mapId: 'XIII-32',
    name: getCanonicalV13MapName('XIII-32'),
    nodeCount: 8,
    requiredStage: 'T12',
    requiredPermission: 'Q11',
    bossId: 'RB24',
    bossOptional: true,
    summary: '超脱彼岸终局枢纽，不强制FB01首通；承载万古守望者/超脱诸世结局抉择与可选挑战RB24。',
  }),
]);

export const CH8_MAP_MAP: Readonly<Record<V13Ch8MapId, V13Ch8MapDef>> = Object.freeze({
  'XIII-29': CH8_OFFICIAL_MAPS[0],
  'XIII-30': CH8_OFFICIAL_MAPS[1],
  'XIII-31': CH8_OFFICIAL_MAPS[2],
  'XIII-32': CH8_OFFICIAL_MAPS[3],
});

export type V13Ch8NodeCategory =
  | 'life_death_dual'
  | 'continuity_check'
  | 'extinction_study'
  | 'formless_explore'
  | 'anchor04_ritual'
  | 'return_truth_study'
  | 'unify_gate'
  | 'fb01_approach'
  | 'shore_hub'
  | 'ending_altar';

export interface V13Ch8ExplorationNodeDef {
  readonly nodeId: string;
  readonly mapId: V13Ch8MapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly category: V13Ch8NodeCategory;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly requiredWorldState: V13WorldStateMode;
  readonly lifeDeathPhase?: 'LIFE' | 'DEATH' | 'DUAL';
  readonly prerequisiteNodeIds: readonly string[];
  readonly onlineOnly: boolean;
  readonly reward: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly description: string;
}

function buildMapNodes(
  mapId: V13Ch8MapId,
  specs: readonly {
    name: string;
    category: V13Ch8NodeCategory;
    reqStage: V13RealmStage;
    reqPerm: V13PermissionLevel;
    worldState: V13WorldStateMode;
    lifeDeathPhase?: 'LIFE' | 'DEATH' | 'DUAL';
    onlineOnly?: boolean;
    reward: Partial<V13Currencies>;
    daoExp: string;
    desc: string;
  }[]
): V13Ch8ExplorationNodeDef[] {
  const prefix = mapId.replace('-', '_');
  return specs.map((s, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const nodeId = `NODE_${prefix}_${num}`;
    const prevId = idx > 0 ? `NODE_${prefix}_${String(idx).padStart(2, '0')}` : null;
    return Object.freeze({
      nodeId,
      mapId,
      indexInMap: idx + 1,
      name: s.name,
      category: s.category,
      requiredStage: s.reqStage,
      requiredPermission: s.reqPerm,
      requiredWorldState: s.worldState,
      lifeDeathPhase: s.lifeDeathPhase,
      prerequisiteNodeIds: Object.freeze(prevId ? [prevId] : []),
      onlineOnly: Boolean(s.onlineOnly),
      reward: Object.freeze(s.reward),
      daoExpReward: s.daoExp,
      description: s.desc,
    });
  });
}

// XIII-29 生死之外: 14 nodes (T10/Q10)
const XIII29_NODES = buildMapNodes('XIII-29', [
  { name: '生界初门槛', category: 'life_death_dual', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'LIFE', reward: { dao_origin: 110, primal_source: 4 }, daoExp: '6000000', desc: '踏入生死之外生界边缘，校准生机道韵。' },
  { name: '死寂回廊口', category: 'life_death_dual', reqStage: 'T10', reqPerm: 'Q10', worldState: 'void', lifeDeathPhase: 'DEATH', reward: { dao_origin: 110, void_essence: 5 }, daoExp: '6000000', desc: '切换至死界虚无态，观测寂灭法则流向。' },
  { name: '轮回逆流渡', category: 'life_death_dual', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'DUAL', reward: { dao_origin: 115, primal_source: 4 }, daoExp: '6000000', desc: '同步生死双态潮流，定位存在断点。' },
  { name: '存在连续刻碑', category: 'continuity_check', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'DUAL', reward: { dao_origin: 120, true_self_mark: 1 }, daoExp: '6500000', desc: '校验自身在生死翻转中存在连续性不失真。' },
  { name: '生死界碑·生象', category: 'life_death_dual', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'LIFE', reward: { dao_origin: 115, primal_source: 4 }, daoExp: '6000000', desc: '解析万灵生象背后的原初供给回路。' },
  { name: '生死界碑·寂象', category: 'extinction_study', reqStage: 'T10', reqPerm: 'Q10', worldState: 'void', lifeDeathPhase: 'DEATH', reward: { dao_origin: 120, void_essence: 6 }, daoExp: '6500000', desc: '解析寂灭归墟的规则终止边界。' },
  { name: '寂灭权能初印', category: 'extinction_study', reqStage: 'T10', reqPerm: 'Q10', worldState: 'void', lifeDeathPhase: 'DEATH', reward: { dao_origin: 125, void_essence: 6 }, daoExp: '6500000', desc: '铭刻 AUTH-06 寂灭权能 A2 进阶法理模型。' },
  { name: '真灵不灭校验坛', category: 'continuity_check', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'DUAL', reward: { dao_origin: 125, true_self_mark: 1 }, daoExp: '6500000', desc: '完成第二次存在连续性校验，夯实 P05 S1 根基。' },
  { name: '枯荣倒映渊', category: 'life_death_dual', reqStage: 'T10', reqPerm: 'Q10', worldState: 'past', lifeDeathPhase: 'DUAL', reward: { dao_origin: 120, time_crystal: 4 }, daoExp: '6500000', desc: '回溯太古枯荣循环，验证生死并非绝对对立。' },
  { name: '寂灭权能深解', category: 'extinction_study', reqStage: 'T10', reqPerm: 'Q10', worldState: 'void', lifeDeathPhase: 'DEATH', reward: { dao_origin: 130, void_essence: 7 }, daoExp: '7000000', desc: '推演 AUTH-06 寂灭权能 A4 资格法理（仅开资格，仍须实付研究）。' },
  { name: '生死无界桥', category: 'continuity_check', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'DUAL', reward: { dao_origin: 130, primal_source: 5 }, daoExp: '7000000', desc: '贯通生死双态桥面，使 P05 生死证明进入圆满临门态。' },
  { name: '轮回守墓前殿', category: 'life_death_dual', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'DUAL', reward: { dao_origin: 135, primal_source: 5 }, daoExp: '7000000', desc: '抵达 RB22 生死轮回守墓者外殿，完成战前道韵锁定。' },
  { name: '守墓者裁决台', category: 'unify_gate', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'DUAL', onlineOnly: true, reward: { dao_origin: 140, primal_source: 6 }, daoExp: '7500000', desc: '开启 RB22 正式首通挑战台（T11 突破前强制资源节点）。' },
  { name: '半步祭道渡口', category: 'unify_gate', reqStage: 'T10', reqPerm: 'Q10', worldState: 'present', lifeDeathPhase: 'DUAL', onlineOnly: true, reward: { dao_origin: 150, primal_source: 6 }, daoExp: '8000000', desc: '汇总 XIII-29 全部探索与道果凭证，通往 T11 半步祭道之上。' },
]);

// XIII-30 永恒无相之境: 16 nodes (T11/Q10)
const XIII30_NODES = buildMapNodes('XIII-30', [
  { name: '无相边陲初境', category: 'formless_explore', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 130, primal_source: 5 }, daoExp: '5500000', desc: '踏入永恒无相之境，适应形相消解法则。' },
  { name: '无形道纹海', category: 'formless_explore', reqStage: 'T11', reqPerm: 'Q10', worldState: 'void', reward: { dao_origin: 135, void_essence: 6 }, daoExp: '5500000', desc: '在无形道纹中辨识不依赖形态的本源结构。' },
  { name: '诸法归空阶', category: 'formless_explore', reqStage: 'T11', reqPerm: 'Q10', worldState: 'void', reward: { dao_origin: 135, void_essence: 6 }, daoExp: '5500000', desc: '剥离表层法相干扰，凝练纯粹超脱意念。' },
  { name: '超脱锚点基座', category: 'anchor04_ritual', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 140, primal_source: 6 }, daoExp: '6000000', desc: '定位 ANCHOR-04 超脱锚点原初基座。' },
  { name: '四态共鸣校准', category: 'anchor04_ritual', reqStage: 'T11', reqPerm: 'Q10', worldState: 'past', reward: { dao_origin: 140, time_crystal: 5 }, daoExp: '6000000', desc: '协调现世、昔世、未来、虚世四态投影至锚点核心。' },
  { name: 'ANCHOR-04 定锚仪', category: 'anchor04_ritual', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 150, primal_source: 6 }, daoExp: '6000000', desc: '完成 ANCHOR-04 超脱锚点定锚，稳固诸世综合通行。' },
  { name: '真我归真初镜', category: 'return_truth_study', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 145, true_self_mark: 1 }, daoExp: '6000000', desc: '展开最终归真研究，照见无相之下的唯一真我。' },
  { name: '万世印记回响', category: 'return_truth_study', reqStage: 'T11', reqPerm: 'Q10', worldState: 'future', reward: { dao_origin: 145, karma_shard: 5 }, daoExp: '6000000', desc: '聚合前七篇因果与岁月回响，验证归真不灭性。' },
  { name: '归真权能圆满台', category: 'return_truth_study', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 155, true_self_mark: 1 }, daoExp: '6500000', desc: '开放 AUTH-07 归真权能 A4 合法研究资格。' },
  { name: '七证明共鸣回廊', category: 'formless_explore', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 150, primal_source: 6 }, daoExp: '6500000', desc: '核验 P01～P07 七大证明全部达 S2 并建立共鸣。' },
  { name: '七权能合流阵', category: 'unify_gate', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 155, primal_source: 7 }, daoExp: '6500000', desc: '校验七大权能实际等级均达 A4，开启归一校准。' },
  { name: '无相裁定前庭', category: 'unify_gate', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', reward: { dao_origin: 160, primal_source: 7 }, daoExp: '6500000', desc: '抵达 RB23 无相归一裁定者门前。' },
  { name: 'RB23 归一试炼场', category: 'unify_gate', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', onlineOnly: true, reward: { dao_origin: 165, primal_source: 8 }, daoExp: '7000000', desc: '完成 T12 前必选 RB23 正式首通挑战。' },
  { name: '七权归一认证殿', category: 'unify_gate', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', onlineOnly: true, reward: { dao_origin: 170, primal_source: 8 }, daoExp: '7000000', desc: '提交 C_AUTH_UNIFY_CERT（实付 14 超脱印记），完成七权能归一。' },
  { name: '四项稳定度校验台', category: 'anchor04_ritual', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', onlineOnly: true, reward: { dao_origin: 175, primal_source: 8 }, daoExp: '7000000', desc: '完成 T12 突破前冻结四项稳定度终检。' },
  { name: '祭道之上登临坛', category: 'unify_gate', reqStage: 'T11', reqPerm: 'Q10', worldState: 'present', onlineOnly: true, reward: { dao_origin: 185, primal_source: 10 }, daoExp: '7500000', desc: '举行七阶段最终突破仪式，原子晋升 T12 / Q11 / 300道果 / 七证明S3。' },
]);

// XIII-31 三世铜棺终极之地: 10 nodes (T12/Q11)
const XIII31_NODES = buildMapNodes('XIII-31', [
  { name: '铜棺外域灰幕', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 180, primal_source: 8 }, daoExp: '0', desc: '以祭道之上境界踏入三世铜棺外围灰幕。' },
  { name: '古棺铭文长道', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 185, primal_source: 8 }, daoExp: '0', desc: '解析三世铜棺表面铭刻的万道寂灭纹路。' },
  { name: '过去棺影残台', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'past', reward: { dao_origin: 185, time_crystal: 6 }, daoExp: '0', desc: '感应古今皆空压制，校准逆岁反制窗口。' },
  { name: '当世棺影残台', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 190, karma_shard: 6 }, daoExp: '0', desc: '感应诸因皆断威压，校准断因与破命回路。' },
  { name: '未来棺影残台', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'future', reward: { dao_origin: 190, void_essence: 8 }, daoExp: '0', desc: '感应真我不存虚界，校准离世与寂灭回路。' },
  { name: '七权反制演武台', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 195, true_self_mark: 1 }, daoExp: '0', desc: '核验七大权能顺序反制链与 P5 超脱势预留。' },
  { name: '铜棺内扉封印', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'void', reward: { dao_origin: 200, primal_source: 10 }, daoExp: '0', desc: '开启三世铜棺核心内扉，验证严格在线状态。' },
  { name: '原初病者遗痕', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 205, true_self_mark: 1 }, daoExp: '0', desc: '见证三世铜棺之主留下的终极考题铭文。' },
  { name: '终极试炼登阶', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', onlineOnly: true, reward: { dao_origin: 210, primal_source: 10 }, daoExp: '0', desc: '确认 T12/Q11/300道果/七证明S3/七权A4+ 全部达标。' },
  { name: '三世铜棺终审座', category: 'fb01_approach', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', onlineOnly: true, reward: { dao_origin: 220, primal_source: 12 }, daoExp: '0', desc: '直面 FB01 三世铜棺之主（严格在线五阶段终极战斗）。' },
]);

// XIII-32 超脱彼岸: 8 nodes (T12/Q11, does NOT require FB01 first clear)
const XIII32_NODES = buildMapNodes('XIII-32', [
  { name: '彼岸初渡口', category: 'shore_hub', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 170, primal_source: 8 }, daoExp: '0', desc: '以祭道之上抵达超脱彼岸，不强制 FB01 首通。' },
  { name: '诸世观景台', category: 'shore_hub', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 175, primal_source: 8 }, daoExp: '0', desc: '俯瞰现世、昔世、未来与虚世全景。' },
  { name: '守望者誓言碑', category: 'ending_altar', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', onlineOnly: true, reward: { dao_origin: 180, true_self_mark: 1 }, daoExp: '0', desc: '万古守望者（eternal_guardian）路线资格与主动抉择坛。' },
  { name: '超脱诸世门扉', category: 'ending_altar', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', onlineOnly: true, reward: { dao_origin: 185, true_self_mark: 1 }, daoExp: '0', desc: '超脱诸世真结局（transcend_all_worlds）资格校验与主动抉择坛（需 Q12/FB01）。' },
  { name: '万古长生封印碑', category: 'ending_altar', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', onlineOnly: true, reward: { dao_origin: 180, primal_source: 8 }, daoExp: '0', desc: '万古长生隐藏结局（eternal_longevity）十条件预览碑（隐藏地图与重构世界未开放前保持真实阻断）。' },
  { name: '彼岸余韵试炼坪', category: 'shore_hub', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', onlineOnly: true, reward: { dao_origin: 190, primal_source: 10 }, daoExp: '0', desc: 'RB24 彼岸守道者独立可选挑战坪（非主线必选）。' },
  { name: 'A5 权能演道亭', category: 'shore_hub', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 195, primal_source: 10 }, daoExp: '0', desc: 'T12 后横向成长区，合法开放七权能 A5 研究资格（每项实付 3 超脱印记）。' },
  { name: '终局纪念碑林', category: 'shore_hub', reqStage: 'T12', reqPerm: 'Q11', worldState: 'present', reward: { dao_origin: 200, primal_source: 10 }, daoExp: '0', desc: '记载第十三卷完整主线征程与三结局路线碑铭。' },
]);

export const CH8_EXPLORATION_NODES: readonly V13Ch8ExplorationNodeDef[] = Object.freeze([
  ...XIII29_NODES,
  ...XIII30_NODES,
  ...XIII31_NODES,
  ...XIII32_NODES,
]);

export const CH8_NODE_MAP: Readonly<Record<string, V13Ch8ExplorationNodeDef>> = Object.freeze(
  Object.fromEntries(CH8_EXPLORATION_NODES.map((n) => [n.nodeId, n]))
);

export const CH8_T12_RITUAL_STAGES = Object.freeze([
  Object.freeze({ stageIndex: 1, stageId: 'RITUAL_S1', name: '万道归墟', proofId: 'P01', authorityId: 'AUTH-01', description: '收束九大道脉归于一墟，验斩道权能。' }),
  Object.freeze({ stageIndex: 2, stageId: 'RITUAL_S2', name: '因果皆断', proofId: 'P02', authorityId: 'AUTH-02', description: '斩断诸天因果牵绊，验断因权能。' }),
  Object.freeze({ stageIndex: 3, stageId: 'RITUAL_S3', name: '古今不存', proofId: 'P03', authorityId: 'AUTH-03', description: '超脱岁月长河束缚，验逆岁权能。' }),
  Object.freeze({ stageIndex: 4, stageId: 'RITUAL_S4', name: '命由己定', proofId: 'P04', authorityId: 'AUTH-04', description: '粉碎既定命运轨迹，验破命权能。' }),
  Object.freeze({ stageIndex: 5, stageId: 'RITUAL_S5', name: '生死无界', proofId: 'P05', authorityId: 'AUTH-05', description: '跨越生死双态阻隔，验离世权能。' }),
  Object.freeze({ stageIndex: 6, stageId: 'RITUAL_S6', name: '真我唯一', proofId: 'P06', authorityId: 'AUTH-06', description: '万世真我凝为唯一不灭，验寂灭权能。' }),
  Object.freeze({ stageIndex: 7, stageId: 'RITUAL_S7', name: '原初归一', proofId: 'P07', authorityId: 'AUTH-07', description: '七权七证合一归真，原子登临祭道之上。' }),
] as const);

export const CH8_T12_STABILITY_THRESHOLDS = Object.freeze({
  existenceStabilityMin: 80,
  causalStabilityMin: 80,
  anchorStabilityMin: 80,
  proofResonanceStabilityMin: 80,
} as const);
