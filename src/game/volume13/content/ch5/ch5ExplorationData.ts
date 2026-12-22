/**
 * Stage XIII-CONTENT-05 (WP-01 / WP-02 / WP-03):
 * Chapter 5「诸世之外」Official Map & 56-Node Exploration Registry
 * Maps (single canonical authority via getCanonicalV13MapName):
 * - XIII-17 诸世边界 (12 nodes: 6 pre-T05 + 6 post-T05/Q8)
 * - XIII-18 无量虚无海 (14 nodes: Local Existence Stability 0..100)
 * - XIII-19 被遗忘的诸世 (14 nodes: world reconstruction theory only, zero RW01..RW06 activation)
 * - XIII-20 永恒寂静之地 (16 nodes: CB05, P04, DF_S06, AUTH-02 A4, AUTH-04 A2, AUTH-05 A4, T06)
 * Total = 56 nodes (cumulative Ch1..Ch5 = 20 official maps / 288 nodes).
 */

import type {
  V13Currencies,
  V13ExploreNodeCategory,
  V13PermissionLevel,
  V13RealmStage,
  V13WorldStateMode,
} from '../../types';
import { getCanonicalV13MapName } from '../../domain/exploration/mapRegistry';

export type V13Ch5MapId = 'XIII-17' | 'XIII-18' | 'XIII-19' | 'XIII-20';
export type V13Ch5HazardKind = 'none' | 'safe' | 'normal' | 'hazard';

export interface V13Ch5MapDef {
  readonly mapId: V13Ch5MapId;
  readonly name: string;
  readonly subRegionAlias: string;
  readonly chapter: 5;
  readonly nodeBudget: number;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly allowedWorldStates: readonly V13WorldStateMode[];
  readonly hasLocalExistenceStability: boolean;
  readonly bossId: 'RB13' | 'RB14' | 'RB15' | 'CB05';
  readonly description: string;
}

export interface V13Ch5ExploreNodeDef {
  readonly nodeId: string;
  readonly mapId: V13Ch5MapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly category: V13ExploreNodeCategory;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly requiredWorldState: V13WorldStateMode;
  readonly prerequisiteNodeIds: readonly string[];
  readonly onlineOnly: boolean;
  readonly hazardKind: V13Ch5HazardKind;
  /** Positive = recovery (safe nodes), 0 = normal (no forced drain), negative = hazard drain */
  readonly stabilityDelta: number;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly grantsDfS06SubKey?: string;
  readonly grantsAuthorityQualification?: { readonly authorityId: string; readonly tier: 1 | 2 | 4 };
  readonly reconstructionTheoryNoteId?: string;
  readonly description: string;
}

export const CH5_DF_S06_SUB_KEYS = Object.freeze([
  'DF_S06_SUB_1_XIII18_VOID_SEA',
  'DF_S06_SUB_2_XIII19_FORGOTTEN_WORLDS',
  'DF_S06_SUB_3_XIII20_ETERNAL_SILENCE',
] as const);

export const CH5_MAPS: readonly V13Ch5MapDef[] = Object.freeze([
  {
    mapId: 'XIII-17',
    name: getCanonicalV13MapName('XIII-17'),
    subRegionAlias: '界壁渡口·离世初阶',
    chapter: 5,
    nodeBudget: 12,
    requiredStage: 'T04',
    requiredPermission: 'Q7',
    allowedWorldStates: ['present', 'past', 'future', 'void'],
    hasLocalExistenceStability: false,
    bossId: 'RB13',
    description: '诸世边缘的壁垒地带。前段区域在T04/Q7即可合法踏入，完成边界稳固并突破T05后可开启存在锚点ANCHOR-03与Q8权限。',
  },
  {
    mapId: 'XIII-18',
    name: getCanonicalV13MapName('XIII-18'),
    subRegionAlias: '虚无潮汐·存在危域',
    chapter: 5,
    nodeBudget: 14,
    requiredStage: 'T05',
    requiredPermission: 'Q8',
    allowedWorldStates: ['present', 'past', 'future', 'void'],
    hasLocalExistenceStability: true,
    bossId: 'RB14',
    description: '无量虚无海存在局部存在稳定度（0..100），危险节点消耗稳定度，安全节点与存在锚点可恢复，常规调查不强制扣减。',
  },
  {
    mapId: 'XIII-19',
    name: getCanonicalV13MapName('XIII-19'),
    subRegionAlias: '遗世残卷·重构理论域',
    chapter: 5,
    nodeBudget: 14,
    requiredStage: 'T05',
    requiredPermission: 'Q8',
    allowedWorldStates: ['present', 'past', 'future', 'void'],
    hasLocalExistenceStability: false,
    bossId: 'RB15',
    description: '散落于诸世之外的失落世界残影，仅可采集世界重构理论记录，禁止提前激活六个重构世界（RW01..RW06）。',
  },
  {
    mapId: 'XIII-20',
    name: getCanonicalV13MapName('XIII-20'),
    subRegionAlias: '寂静终庭·破命之所',
    chapter: 5,
    nodeBudget: 16,
    requiredStage: 'T05',
    requiredPermission: 'Q8',
    allowedWorldStates: ['present', 'past', 'future', 'void'],
    hasLocalExistenceStability: false,
    bossId: 'CB05',
    description: '永恒寂静之地，存在吞噬者CB05盘踞于此；完成试炼可取得P04命运超脱证明、DF_S06(+28)并突破T06。',
  },
]);

export const CH5_MAP_MAP: Readonly<Record<V13Ch5MapId, V13Ch5MapDef>> = Object.freeze({
  'XIII-17': CH5_MAPS[0],
  'XIII-18': CH5_MAPS[1],
  'XIII-19': CH5_MAPS[2],
  'XIII-20': CH5_MAPS[3],
});

interface NodeSeed {
  id: string;
  mapId: V13Ch5MapId;
  idx: number;
  name: string;
  cat: V13ExploreNodeCategory;
  stage: V13RealmStage;
  perm: V13PermissionLevel;
  ws: V13WorldStateMode;
  pre: string[];
  online: boolean;
  hazard: V13Ch5HazardKind;
  stab: number;
  rew: Partial<V13Currencies>;
  exp: string;
  df?: string;
  authQual?: { authorityId: string; tier: 1 | 2 | 4 };
  theory?: string;
  desc: string;
}

const RAW_NODES: readonly NodeSeed[] = [
  // XIII-17 诸世边界 (12 nodes: N01..N06 pre-T05 at T04/Q7; N07..N12 post-T05)
  { id: 'CH5_N01', mapId: 'XIII-17', idx: 1, name: '界壁初临栈', cat: 'regular', stage: 'T04', perm: 'Q7', ws: 'present', pre: [], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 45, void_essence: 4 }, exp: '1800000', desc: '踏出大道终焉后的首处诸世边界据点（T04/Q7合法可达）。' },
  { id: 'CH5_N02', mapId: 'XIII-17', idx: 2, name: '裂界余波廊', cat: 'regular', stage: 'T04', perm: 'Q7', ws: 'present', pre: ['CH5_N01'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 45, primal_source: 2 }, exp: '1800000', desc: '界壁裂缝间残留的诸世潮汐。' },
  { id: 'CH5_N03', mapId: 'XIII-17', idx: 3, name: '万界界碑残柱', cat: 'echo', stage: 'T04', perm: 'Q7', ws: 'past', pre: ['CH5_N02'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 50, void_essence: 4 }, exp: '2000000', desc: '昔世诸天留下的古老界碑。' },
  { id: 'CH5_N04', mapId: 'XIII-17', idx: 4, name: '离世道韵石阶', cat: 'dao', stage: 'T04', perm: 'Q7', ws: 'present', pre: ['CH5_N02'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 50, primal_source: 3 }, exp: '2000000', desc: '镌刻离世法理的前置道台。' },
  { id: 'CH5_N05', mapId: 'XIII-17', idx: 5, name: '虚界潮汐观测台', cat: 'mechanism', stage: 'T04', perm: 'Q7', ws: 'present', pre: ['CH5_N03', 'CH5_N04'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 55, void_essence: 5 }, exp: '2200000', desc: '校准存在锚点坐标的前置观测装置。' },
  { id: 'CH5_N06', mapId: 'XIII-17', idx: 6, name: '诸世边界渡口', cat: 'fate', stage: 'T04', perm: 'Q7', ws: 'present', pre: ['CH5_N05'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 65, primal_source: 4, void_essence: 6 }, exp: '2600000', desc: '完成XIII-17前置通关与RB13入口开启，达成T05突破前提（零T05自锁）。' },
  { id: 'CH5_N07', mapId: 'XIII-17', idx: 7, name: '存在锚点基座', cat: 'mechanism', stage: 'T05', perm: 'Q7', ws: 'present', pre: ['CH5_N06'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 55, void_essence: 5 }, exp: '2400000', desc: '突破T05后可在此点亮存在锚点ANCHOR-03并开展边界试炼。' },
  { id: 'CH5_N08', mapId: 'XIII-17', idx: 8, name: '诸世边界试炼庭', cat: 'fate', stage: 'T05', perm: 'Q7', ws: 'present', pre: ['CH5_N07'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 65, primal_source: 3, void_essence: 5 }, exp: '2800000', authQual: { authorityId: 'AUTH-05', tier: 1 }, desc: '完成诸世边界试炼获取Q8权限与AUTH-05离世A1资格。' },
  { id: 'CH5_N09', mapId: 'XIII-17', idx: 9, name: '虚世初映镜面', cat: 'void', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N08'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 55, void_essence: 6 }, exp: '2600000', desc: '以ANCHOR-03切入虚无世界态后显化的边界倒影。' },
  { id: 'CH5_N10', mapId: 'XIII-17', idx: 10, name: '异界漂流残骸', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N08'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 50, karma_shard: 6 }, exp: '2200000', desc: '飘荡于界壁之外的失落纪元碎屑。' },
  { id: 'CH5_N11', mapId: 'XIII-17', idx: 11, name: '界外隐秘渡船', cat: 'hidden', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N09'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 60, void_essence: 6, karma_shard: 6 }, exp: '2600000', desc: '仅在虚无世界态下显现的隐秘古渡。' },
  { id: 'CH5_N12', mapId: 'XIII-17', idx: 12, name: '边界巡弋哨站', cat: 'repeatable', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N10'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 45, void_essence: 4 }, exp: '2000000', desc: '可重复清扫边界裂隙杂兵的常驻哨站。' },

  // XIII-18 无量虚无海 (14 nodes: N13..N26; local existence stability 0..100)
  { id: 'CH5_N13', mapId: 'XIII-18', idx: 1, name: '虚无海灯塔港', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N08'], online: false, hazard: 'safe', stab: 22, rew: { dao_origin: 50, void_essence: 5 }, exp: '2400000', desc: '安全锚泊点，可恢复局部存在稳定度并整理补给。' },
  { id: 'CH5_N14', mapId: 'XIII-18', idx: 2, name: '静海常规测绘点', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N13'], online: false, hazard: 'normal', stab: 0, rew: { dao_origin: 50, karma_shard: 6 }, exp: '2400000', desc: '常规海况调查节点，不强制扣减存在稳定度。' },
  { id: 'CH5_N15', mapId: 'XIII-18', idx: 3, name: '虚潮暗涌浅滩', cat: 'void', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N13'], online: true, hazard: 'hazard', stab: -16, rew: { dao_origin: 60, void_essence: 7 }, exp: '2600000', desc: '危险虚无潮汐带，消耗存在稳定度（AUTH-05可减缓消耗）。' },
  { id: 'CH5_N16', mapId: 'XIII-18', idx: 4, name: '锚影庇护礁', cat: 'mechanism', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N15'], online: false, hazard: 'safe', stab: 25, rew: { dao_origin: 50, primal_source: 3 }, exp: '2400000', desc: '存在锚点共鸣礁石，显著恢复存在稳定度。' },
  { id: 'CH5_N17', mapId: 'XIII-18', idx: 5, name: '无名纪元漂浮碑', cat: 'echo', stage: 'T05', perm: 'Q8', ws: 'past', pre: ['CH5_N14'], online: false, hazard: 'normal', stab: 0, rew: { dao_origin: 55, karma_shard: 7 }, exp: '2500000', desc: '记录旧世观测者足迹的常规回响节点。' },
  { id: 'CH5_N18', mapId: 'XIII-18', idx: 6, name: '归墟裂流深沟', cat: 'void', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N15', 'CH5_N16'], online: true, hazard: 'hazard', stab: -20, rew: { dao_origin: 65, void_essence: 8 }, exp: '2800000', desc: '高危虚无裂流，需控制稳定度并适时回撤庇护礁。' },
  { id: 'CH5_N19', mapId: 'XIII-18', idx: 7, name: '虚海星图测算台', cat: 'dao', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N17'], online: false, hazard: 'normal', stab: 0, rew: { dao_origin: 55, primal_source: 3 }, exp: '2500000', desc: '推演真我永恒与离世权能协同规律的常规道台。' },
  { id: 'CH5_N20', mapId: 'XIII-18', idx: 8, name: '断潮稳固浮岛', cat: 'mechanism', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N18'], online: false, hazard: 'safe', stab: 24, rew: { dao_origin: 55, void_essence: 5 }, exp: '2500000', desc: '深海安全浮岛，可重置危险侵蚀并恢复存在稳定度。' },
  { id: 'CH5_N21', mapId: 'XIII-18', idx: 9, name: '噬存漩涡外环', cat: 'void', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N20'], online: true, hazard: 'hazard', stab: -22, rew: { dao_origin: 70, void_essence: 8, karma_shard: 7 }, exp: '3000000', desc: '存在侵蚀最剧烈的危险海域，稳定度低于20将自动触发安全撤离。' },
  { id: 'CH5_N22', mapId: 'XIII-18', idx: 10, name: '离世权能深海坛', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N20', 'CH5_N19'], online: true, hazard: 'normal', stab: 0, rew: { dao_origin: 70, primal_source: 4, void_essence: 6 }, exp: '3000000', authQual: { authorityId: 'AUTH-05', tier: 2 }, desc: '取得AUTH-05离世A2资格的深海祭坛。' },
  { id: 'CH5_N23', mapId: 'XIII-18', idx: 11, name: '沉没灯塔密室', cat: 'hidden', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N21'], online: true, hazard: 'safe', stab: 20, rew: { dao_origin: 65, void_essence: 7 }, exp: '2800000', desc: '藏于虚无海深处的隐秘密室。' },
  { id: 'CH5_N24', mapId: 'XIII-18', idx: 12, name: '虚海常驻补给坞', cat: 'repeatable', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N16'], online: false, hazard: 'safe', stab: 18, rew: { dao_origin: 45, void_essence: 4 }, exp: '2200000', desc: '可重复执勤并恢复稳定度的安全补给坞。' },
  { id: 'CH5_N25', mapId: 'XIII-18', idx: 13, name: '虚潮核心航标', cat: 'mechanism', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N22'], online: true, hazard: 'normal', stab: 0, rew: { dao_origin: 65, karma_shard: 8 }, exp: '2800000', df: 'DF_S06_SUB_1_XIII18_VOID_SEA', desc: '完成XIII-18虚无海主航线测绘（DF_S06前置凭证1/3）。' },
  { id: 'CH5_N26', mapId: 'XIII-18', idx: 14, name: '虚无潮主王座海域', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N25'], online: true, hazard: 'hazard', stab: -14, rew: { dao_origin: 75, primal_source: 4, void_essence: 7 }, exp: '3200000', desc: '开启区域首领RB14虚无潮主挑战与通往XIII-19的航道。' },

  // XIII-19 被遗忘的诸世 (14 nodes: N27..N40; reconstruction theory only, zero RW01..RW06 activation)
  { id: 'CH5_N27', mapId: 'XIII-19', idx: 1, name: '遗世残垣入口', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N26'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 55, karma_shard: 7 }, exp: '2600000', desc: '漂浮在诸世之外的失落世界碎片群。' },
  { id: 'CH5_N28', mapId: 'XIII-19', idx: 2, name: '古世星核遗址', cat: 'echo', stage: 'T05', perm: 'Q8', ws: 'past', pre: ['CH5_N27'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 55, primal_source: 3 }, exp: '2600000', theory: 'THEORY_01_STABILITY_LAW', desc: '采集世界稳定度理论遗录（仅理论研究，不激活重构世界）。' },
  { id: 'CH5_N29', mapId: 'XIII-19', idx: 3, name: '湮灭文明藏书阁', cat: 'dao', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N27'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 60, karma_shard: 8 }, exp: '2700000', theory: 'THEORY_02_CIVILIZATION_ECHO', desc: '收录失落文明兴衰谱系（仅理论记录）。' },
  { id: 'CH5_N30', mapId: 'XIII-19', idx: 4, name: '残缺法则祭坛', cat: 'mechanism', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N28', 'CH5_N29'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 60, void_essence: 6 }, exp: '2700000', desc: '解析诸世法则坍缩的临界条件。' },
  { id: 'CH5_N31', mapId: 'XIII-19', idx: 5, name: '失落因果长廊', cat: 'echo', stage: 'T05', perm: 'Q8', ws: 'past', pre: ['CH5_N30'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 60, karma_shard: 9 }, exp: '2800000', desc: '断裂因果线交织的静默回廊。' },
  { id: 'CH5_N32', mapId: 'XIII-19', idx: 6, name: '虚世遗民石像群', cat: 'void', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N30'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 65, void_essence: 7 }, exp: '2900000', desc: '在虚无世界态中苏醒的远古遗民观测像。' },
  { id: 'CH5_N33', mapId: 'XIII-19', idx: 7, name: '重构推演沙盘台', cat: 'dao', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N31', 'CH5_N32'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 65, primal_source: 4 }, exp: '3000000', theory: 'THEORY_03_PRE_T12_PROHIBITION', desc: '明证“T12前不得激活重构世界产出”的理论沙盘。' },
  { id: 'CH5_N34', mapId: 'XIII-19', idx: 8, name: '遗世古钟残塔', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N33'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 60, karma_shard: 8 }, exp: '2800000', desc: '仍能敲响诸世回音的青铜残塔。' },
  { id: 'CH5_N35', mapId: 'XIII-19', idx: 9, name: '未来投影裂隙', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'future', pre: ['CH5_N33'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 65, karma_shard: 9 }, exp: '3000000', desc: '在未来世界态下观测被遗忘诸世的替代轨迹。' },
  { id: 'CH5_N36', mapId: 'XIII-19', idx: 10, name: '纪元灰烬档案馆', cat: 'hidden', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N35'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 70, void_essence: 7, karma_shard: 8 }, exp: '3100000', desc: '封存诸世湮灭档案的隐秘石室。' },
  { id: 'CH5_N37', mapId: 'XIII-19', idx: 11, name: '残界巡察营地', cat: 'repeatable', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N34'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 50, karma_shard: 6 }, exp: '2400000', desc: '可重复清理遗世残影并采集因果碎片的营地。' },
  { id: 'CH5_N38', mapId: 'XIII-19', idx: 12, name: '世界树枯根遗迹', cat: 'dao', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N34', 'CH5_N35'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 65, primal_source: 4 }, exp: '3000000', theory: 'THEORY_04_FIVE_INDICATORS_MODEL', desc: '记载五维世界指标理论模型的古根石刻。' },
  { id: 'CH5_N39', mapId: 'XIII-19', idx: 13, name: '遗世理论汇总碑', cat: 'mechanism', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N38'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 70, karma_shard: 9 }, exp: '3200000', df: 'DF_S06_SUB_2_XIII19_FORGOTTEN_WORLDS', desc: '汇总XIII-19理论记录（DF_S06前置凭证2/3）。' },
  { id: 'CH5_N40', mapId: 'XIII-19', idx: 14, name: '遗世守望终台', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N39'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 75, primal_source: 4, karma_shard: 10 }, exp: '3400000', desc: '开启区域首领RB15遗世残响守望者挑战与通往XIII-20的门户。' },

  // XIII-20 永恒寂静之地 (16 nodes: N41..N56; AUTH-02 A4, AUTH-04 A2, AUTH-05 A4, CB05, P04, DF_S06, T06)
  { id: 'CH5_N41', mapId: 'XIII-20', idx: 1, name: '寂静门廊前庭', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N40'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 60, karma_shard: 8 }, exp: '2800000', desc: '万物归寂之地的外围石阶。' },
  { id: 'CH5_N42', mapId: 'XIII-20', idx: 2, name: '无声星尘长道', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N41'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 60, void_essence: 6 }, exp: '2800000', desc: '连时间回响都被吞没的寂静长道。' },
  { id: 'CH5_N43', mapId: 'XIII-20', idx: 3, name: '断因终阶碑林', cat: 'echo', stage: 'T05', perm: 'Q8', ws: 'past', pre: ['CH5_N42'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 65, karma_shard: 9 }, exp: '3000000', desc: '铭刻断因权能极境的远古碑林。' },
  { id: 'CH5_N44', mapId: 'XIII-20', idx: 4, name: '寂静法理析台', cat: 'dao', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N42'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 65, primal_source: 4 }, exp: '3000000', desc: '在无声之境反照自身九道构筑的悟道台。' },
  { id: 'CH5_N45', mapId: 'XIII-20', idx: 5, name: '断因极境证道坛', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N43'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 75, karma_shard: 10 }, exp: '3200000', authQual: { authorityId: 'AUTH-02', tier: 4 }, desc: '合法授予AUTH-02断因A4资格（严格遵循D44正式资格表：XIII-20）。' },
  { id: 'CH5_N46', mapId: 'XIII-20', idx: 6, name: '命运丝线断桥', cat: 'mechanism', stage: 'T05', perm: 'Q8', ws: 'future', pre: ['CH5_N44'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 70, karma_shard: 9 }, exp: '3100000', desc: '在未来世界态中辨识命运束缚之桥。' },
  { id: 'CH5_N47', mapId: 'XIII-20', idx: 7, name: '虚寂深渊观台', cat: 'void', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N45', 'CH5_N46'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 70, void_essence: 8 }, exp: '3200000', desc: '直面存在吞噬者威压的虚无观测台。' },
  { id: 'CH5_N48', mapId: 'XIII-20', idx: 8, name: '破命权能进阶台', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'future', pre: ['CH5_N46'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 75, karma_shard: 10, primal_source: 4 }, exp: '3300000', authQual: { authorityId: 'AUTH-04', tier: 2 }, desc: '合法授予AUTH-04破命A2资格（XIII-20）。' },
  { id: 'CH5_N49', mapId: 'XIII-20', idx: 9, name: '寂静回响密廊', cat: 'regular', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N47'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 65, karma_shard: 8 }, exp: '3000000', desc: '通往离世极境坛的沉寂回廊。' },
  { id: 'CH5_N50', mapId: 'XIII-20', idx: 10, name: '诸世隔绝断层', cat: 'void', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N47'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 70, void_essence: 8 }, exp: '3200000', desc: '隔绝诸天万界投影的空间断层。' },
  { id: 'CH5_N51', mapId: 'XIII-20', idx: 11, name: '离世极境证道坛', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N49', 'CH5_N50'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 80, primal_source: 5, void_essence: 8 }, exp: '3500000', authQual: { authorityId: 'AUTH-05', tier: 4 }, desc: '合法授予AUTH-05离世A4资格（XIII-20）。' },
  { id: 'CH5_N52', mapId: 'XIII-20', idx: 12, name: '寂静隐秘藏印室', cat: 'hidden', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N50'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 75, karma_shard: 10, void_essence: 7 }, exp: '3400000', desc: '藏于寂静断层深处的隐秘古印室。' },
  { id: 'CH5_N53', mapId: 'XIII-20', idx: 13, name: '寂静外围巡防台', cat: 'repeatable', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N49'], online: false, hazard: 'none', stab: 0, rew: { dao_origin: 55, karma_shard: 7 }, exp: '2600000', desc: '可重复清剿寂静行者的巡防据点。' },
  { id: 'CH5_N54', mapId: 'XIII-20', idx: 14, name: '不灭之证预备阵', cat: 'mechanism', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N48', 'CH5_N51'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 80, primal_source: 5, karma_shard: 10 }, exp: '3600000', df: 'DF_S06_SUB_3_XIII20_ETERNAL_SILENCE', desc: '稳固存在锚点以迎战CB05（DF_S06前置凭证3/3）。' },
  { id: 'CH5_N55', mapId: 'XIII-20', idx: 15, name: '永恒寂静核心祭台', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'void', pre: ['CH5_N54'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 85, primal_source: 5, karma_shard: 12 }, exp: '3800000', desc: '解锁章节首领CB05存在吞噬者终战。' },
  { id: 'CH5_N56', mapId: 'XIII-20', idx: 16, name: '命运超脱石碑', cat: 'fate', stage: 'T05', perm: 'Q8', ws: 'present', pre: ['CH5_N55'], online: true, hazard: 'none', stab: 0, rew: { dao_origin: 90, primal_source: 6, karma_shard: 14 }, exp: '4200000', desc: '见证P04命运超脱证明S2、DF_S06(+28)与T06破命试炼收束的终碑。' },
];

export const CH5_EXPLORATION_NODES: readonly V13Ch5ExploreNodeDef[] = Object.freeze(
  RAW_NODES.map((n) =>
    Object.freeze({
      nodeId: n.id,
      mapId: n.mapId,
      indexInMap: n.idx,
      name: n.name,
      category: n.cat,
      requiredStage: n.stage,
      requiredPermission: n.perm,
      requiredWorldState: n.ws,
      prerequisiteNodeIds: Object.freeze([...n.pre]),
      onlineOnly: n.online,
      hazardKind: n.hazard,
      stabilityDelta: n.stab,
      rewards: Object.freeze({ ...n.rew }),
      daoExpReward: n.exp,
      grantsDfS06SubKey: n.df,
      grantsAuthorityQualification: n.authQual ? Object.freeze({ ...n.authQual }) : undefined,
      reconstructionTheoryNoteId: n.theory,
      description: n.desc,
    })
  )
);

export const CH5_NODE_MAP: Readonly<Record<string, V13Ch5ExploreNodeDef>> = Object.freeze(
  Object.fromEntries(CH5_EXPLORATION_NODES.map((n) => [n.nodeId, n]))
);
