/**
 * Stage XIII-CONTENT-07 (WP-01..WP-06):
 * Chapter 7「原初之地」Official Map, 64 Mutually-Exclusive Exploration Nodes (16/16/16/16),
 * and Primordial Research Registry (4-stage verifiable domain with cross-evidence & canon protection).
 *
 * Map display names strictly reuse V13_CANONICAL_MAP_NAMES via getCanonicalV13MapName.
 */

import { getCanonicalV13MapName } from '../../domain/exploration/mapRegistry';
import type {
  V13Currencies,
  V13PermissionLevel,
  V13PrimordialEchoClassification,
  V13RealmStage,
  V13WorldStateMode,
} from '../../types';

export type V13Ch7MapId = 'XIII-25' | 'XIII-26' | 'XIII-27' | 'XIII-28';

export interface V13Ch7MapDef {
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly nodeCount: number;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly bossId: 'RB19' | 'RB20' | 'RB21' | 'CB07';
  readonly summary: string;
}

export type V13Ch7NodeCategory =
  | 'regular'
  | 'primordial_analysis'
  | 'coffin_trace'
  | 'patient_memory'
  | 'origin_trial'
  | 'boss_gate'
  | 'closure_altar';

export interface V13Ch7ExplorationNodeDef {
  readonly nodeId: string;
  readonly mapId: V13Ch7MapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly category: V13Ch7NodeCategory;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly requiredWorldState: V13WorldStateMode;
  readonly prerequisiteNodeIds: readonly string[];
  readonly onlineOnly: boolean;
  readonly reward: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly description: string;
}

export interface V13PrimordialResearchDef {
  readonly researchId: string;
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly domainTrack:
    | 'primordial_matter'
    | 'coffin_history'
    | 'nameless_patient_memory'
    | 'origin_verification';
  readonly requiredNodeIds: readonly string[];
  readonly requiredEvidenceIds: readonly string[];
  readonly classification: V13PrimordialEchoClassification;
  readonly requiresCrossVerification: boolean;
  readonly eventId: string;
  readonly completionKey: string;
  readonly reward: Partial<V13Currencies>;
  readonly canonProtectedEntityId: string | null;
  readonly summary: string;
}

export const CH7_OFFICIAL_MAPS: readonly V13Ch7MapDef[] = Object.freeze([
  Object.freeze({
    mapId: 'XIII-25',
    name: getCanonicalV13MapName('XIII-25'),
    nodeCount: 16,
    requiredStage: 'T08',
    requiredPermission: 'Q9',
    bossId: 'RB19',
    summary: '原初物质初现之域：识别原初物质、解析存在结构、验证原初稳定性，绝不复用十二卷黑暗侵蚀机制。',
  }),
  Object.freeze({
    mapId: 'XIII-26',
    name: getCanonicalV13MapName('XIII-26'),
    nodeCount: 16,
    requiredStage: 'T08',
    requiredPermission: 'Q9',
    bossId: 'RB20',
    summary: '葬世残响与铜棺道痕交错之境：交叉验证真实历史、历史残响、记忆投影与虚假回声，严禁篡改历史或提前挑战铜棺之主。',
  }),
  Object.freeze({
    mapId: 'XIII-27',
    name: getCanonicalV13MapName('XIII-27'),
    nodeCount: 16,
    requiredStage: 'T08',
    requiredPermission: 'Q9',
    bossId: 'RB21',
    summary: '第七篇叙事核心：以环境、遗物与记忆投影呈现无名病者存在与消亡之史，严禁将无名病者本体注册为可击杀Boss；完成DF_S09(+26->230)并开放T09突破。',
  }),
  Object.freeze({
    mapId: 'XIII-28',
    name: getCanonicalV13MapName('XIII-28'),
    nodeCount: 16,
    requiredStage: 'T09',
    requiredPermission: 'Q9',
    bossId: 'CB07',
    summary: '一切起始之境：开放CT-B07原初支脉与破命A4资格，迎战五阶段CB07原初残响，证得Q10、P07=S2与DF_S10(+25->255)，开放T10并完成第七篇正式收束。',
  }),
]);

export const CH7_MAP_MAP: Readonly<Record<V13Ch7MapId, V13Ch7MapDef>> = Object.freeze(
  Object.fromEntries(CH7_OFFICIAL_MAPS.map((m) => [m.mapId, m])) as Record<V13Ch7MapId, V13Ch7MapDef>
);

interface RawCh7Node {
  id: string;
  mapId: V13Ch7MapId;
  idx: number;
  name: string;
  cat: V13Ch7NodeCategory;
  stage: V13RealmStage;
  perm: V13PermissionLevel;
  ws: V13WorldStateMode;
  pre: string[];
  online: boolean;
  rew: Partial<V13Currencies>;
  exp: string;
  desc: string;
}

const RAW_CH7_NODES: readonly RawCh7Node[] = [
  // ================= XIII-25 原初物质之海 (16 nodes: CH7_N01..CH7_N16) =================
  { id: 'CH7_N01', mapId: 'XIII-25', idx: 1, name: '原初潮汐外滩', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: [], online: false, rew: { dao_origin: 65, primal_source: 2 }, exp: '16000000', desc: '初临原初物质之海边缘，观测非侵蚀态的原初潮汐。' },
  { id: 'CH7_N02', mapId: 'XIII-25', idx: 2, name: '未命名微粒带', cat: 'primordial_analysis', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N01'], online: false, rew: { dao_origin: 65, primal_source: 2, void_essence: 8 }, exp: '16000000', desc: '采集原初微粒样本，确认其并非十二卷黑暗侵蚀残留。' },
  { id: 'CH7_N03', mapId: 'XIII-25', idx: 3, name: '存在基质浅湾', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N02'], online: false, rew: { dao_origin: 70, primal_source: 2 }, exp: '17000000', desc: '原初物质在浅湾凝成半透明存在基底。' },
  { id: 'CH7_N04', mapId: 'XIII-25', idx: 4, name: '质能相变断层', cat: 'primordial_analysis', stage: 'T08', perm: 'Q9', ws: 'void', pre: ['CH7_N03'], online: false, rew: { dao_origin: 70, primal_source: 3, void_essence: 10 }, exp: '17000000', desc: '记录原初物质在虚空态下的结构跃迁。' },
  { id: 'CH7_N05', mapId: 'XIII-25', idx: 5, name: '初生法则珊瑚', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N04'], online: false, rew: { dao_origin: 70, primal_source: 3 }, exp: '18000000', desc: '尚未定型的法则脉络如珊瑚般缓慢生长。' },
  { id: 'CH7_N06', mapId: 'XIII-25', idx: 6, name: '源海晶格裂隙', cat: 'primordial_analysis', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N05'], online: false, rew: { dao_origin: 75, primal_source: 3, void_essence: 10 }, exp: '18000000', desc: '解析存在结构晶格，建立原初物质谱系。' },
  { id: 'CH7_N07', mapId: 'XIII-25', idx: 7, name: '旧世灰烬沉淀床', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N06'], online: false, rew: { dao_origin: 75, primal_source: 3 }, exp: '19000000', desc: '历代纪元沉没于此的基底沉淀。' },
  { id: 'CH7_N08', mapId: 'XIII-25', idx: 8, name: '原初熵流观测塔', cat: 'primordial_analysis', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N07'], online: false, rew: { dao_origin: 80, primal_source: 3, void_essence: 12 }, exp: '19000000', desc: '校准原初物质流向与存在稳定度曲线。' },
  { id: 'CH7_N09', mapId: 'XIII-25', idx: 9, name: '双相原初漩涡', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'void', pre: ['CH7_N08'], online: false, rew: { dao_origin: 80, primal_source: 3 }, exp: '20000000', desc: '在双重相态漩涡中稳住真我印记。' },
  { id: 'CH7_N10', mapId: 'XIII-25', idx: 10, name: '存在稳定谐振礁', cat: 'primordial_analysis', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N09'], online: false, rew: { dao_origin: 80, primal_source: 4, void_essence: 12 }, exp: '20000000', desc: '完成原初稳定谐振实验，确认可控界域。' },
  { id: 'CH7_N11', mapId: 'XIII-25', idx: 11, name: '万界胎膜浅层', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N10'], online: false, rew: { dao_origin: 85, primal_source: 4 }, exp: '21000000', desc: '诸多未诞世界的胎膜在海面明灭。' },
  { id: 'CH7_N12', mapId: 'XIII-25', idx: 12, name: '原初母核前哨', cat: 'primordial_analysis', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N11'], online: false, rew: { dao_origin: 85, primal_source: 4, void_essence: 14 }, exp: '21000000', desc: '测定原初母核能量守恒与世界之心凝结条件。' },
  { id: 'CH7_N13', mapId: 'XIII-25', idx: 13, name: '源海巨浪回廊', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'void', pre: ['CH7_N12'], online: false, rew: { dao_origin: 85, primal_source: 4 }, exp: '22000000', desc: '穿越原初物质高密度回廊。' },
  { id: 'CH7_N14', mapId: 'XIII-25', idx: 14, name: '原初稳态锚台', cat: 'primordial_analysis', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N13'], online: true, rew: { dao_origin: 90, primal_source: 4, void_essence: 14 }, exp: '22000000', desc: '在线完成原初稳定验证锚定。' },
  { id: 'CH7_N15', mapId: 'XIII-25', idx: 15, name: '源海巨灵觉醒渊', cat: 'boss_gate', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N14'], online: true, rew: { dao_origin: 95, primal_source: 5 }, exp: '23000000', desc: '直面原初源海巨灵（RB19）的镇海裂渊。' },
  { id: 'CH7_N16', mapId: 'XIII-25', idx: 16, name: '原初海渡口·葬世航标', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N15'], online: true, rew: { dao_origin: 100, primal_source: 5 }, exp: '24000000', desc: '开启通往 XIII-26 铜棺葬世之地的稳定航路。' },

  // ================= XIII-26 铜棺葬世之地 (16 nodes: CH7_N17..CH7_N32) =================
  { id: 'CH7_N17', mapId: 'XIII-26', idx: 1, name: '葬世外环荒原', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N16'], online: false, rew: { dao_origin: 75, primal_source: 3 }, exp: '20000000', desc: '踏入铜棺葬世之地外环，远望沉寂的纪元坟冢。' },
  { id: 'CH7_N18', mapId: 'XIII-26', idx: 2, name: '残响石林入口', cat: 'coffin_trace', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N17'], online: false, rew: { dao_origin: 75, primal_source: 3, void_essence: 10 }, exp: '20000000', desc: '甄别真实历史残响与虚假回声的第一道石林。' },
  { id: 'CH7_N19', mapId: 'XIII-26', idx: 3, name: '青铜碎纹裂谷', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N18'], online: false, rew: { dao_origin: 80, primal_source: 3 }, exp: '21000000', desc: '布满铜棺拖痕的古老裂谷。' },
  { id: 'CH7_N20', mapId: 'XIII-26', idx: 4, name: '纪元碑刻残廊', cat: 'coffin_trace', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N19'], online: false, rew: { dao_origin: 80, primal_source: 3, void_essence: 10 }, exp: '21000000', desc: '拓印铜棺历史道痕，保持历史不可篡改。' },
  { id: 'CH7_N21', mapId: 'XIII-26', idx: 5, name: '失声回廊', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'void', pre: ['CH7_N20'], online: false, rew: { dao_origin: 80, primal_source: 4 }, exp: '22000000', desc: '虚假回声在此不断试图诱导旅者偏离真史。' },
  { id: 'CH7_N22', mapId: 'XIII-26', idx: 6, name: '三世铜影折射壁', cat: 'coffin_trace', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N21'], online: false, rew: { dao_origin: 85, primal_source: 4, void_essence: 12 }, exp: '22000000', desc: '观测铜棺投影，仅允许考证记录，严禁复制唯一历史器物。' },
  { id: 'CH7_N23', mapId: 'XIII-26', idx: 7, name: '葬世灰雾洼地', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N22'], online: false, rew: { dao_origin: 85, primal_source: 4 }, exp: '23000000', desc: '沉积着无数世界终末叹息的洼地。' },
  { id: 'CH7_N24', mapId: 'XIII-26', idx: 8, name: '原初残留采样坑', cat: 'coffin_trace', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N23'], online: false, rew: { dao_origin: 85, primal_source: 4, void_essence: 12 }, exp: '23000000', desc: '比对铜棺周边原初物质残留与 XIII-25 样本。' },
  { id: 'CH7_N25', mapId: 'XIII-26', idx: 9, name: '旧纪元棺轨遗迹', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N24'], online: false, rew: { dao_origin: 90, primal_source: 4 }, exp: '24000000', desc: '确认铜棺驶离诸世后的真实轨迹。' },
  { id: 'CH7_N26', mapId: 'XIII-26', idx: 10, name: '交叉证据校准坛', cat: 'coffin_trace', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N25'], online: true, rew: { dao_origin: 90, primal_source: 4, void_essence: 14 }, exp: '24000000', desc: '将真实历史记录、历史残响、记忆投影与虚假回声四类分档。' },
  { id: 'CH7_N27', mapId: 'XIII-26', idx: 11, name: '无声守棺阶梯', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N26'], online: false, rew: { dao_origin: 90, primal_source: 5 }, exp: '25000000', desc: '通往葬世铜棺守灵镇守之所的长阶。' },
  { id: 'CH7_N28', mapId: 'XIII-26', idx: 12, name: '伪声剥离石门', cat: 'coffin_trace', stage: 'T08', perm: 'Q9', ws: 'void', pre: ['CH7_N27'], online: false, rew: { dao_origin: 95, primal_source: 5, void_essence: 14 }, exp: '25000000', desc: '剥离干扰性的虚假回声，确保历史证据链纯净。' },
  { id: 'CH7_N29', mapId: 'XIII-26', idx: 13, name: '铜棺外契印台', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N28'], online: false, rew: { dao_origin: 95, primal_source: 5 }, exp: '26000000', desc: '铭刻着不可逾越的终极界碑（FB01 严禁提前触发）。' },
  { id: 'CH7_N30', mapId: 'XIII-26', idx: 14, name: '原初证明前置碑', cat: 'coffin_trace', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N29'], online: true, rew: { dao_origin: 100, primal_source: 5 }, exp: '26000000', desc: '推进原初证明（P07）前置研究阶段。' },
  { id: 'CH7_N31', mapId: 'XIII-26', idx: 15, name: '葬世守灵古殿', cat: 'boss_gate', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N30'], online: true, rew: { dao_origin: 105, primal_source: 5 }, exp: '27000000', desc: '迎战葬世铜棺守灵（RB20），验证铜棺外围史证。' },
  { id: 'CH7_N32', mapId: 'XIII-26', idx: 16, name: '旧居引路铜灯', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N31'], online: true, rew: { dao_origin: 110, primal_source: 5 }, exp: '28000000', desc: '循微弱灯火指向 XIII-27 无名病者旧居。' },

  // ================= XIII-27 无名病者旧居 (16 nodes: CH7_N33..CH7_N48) =================
  { id: 'CH7_N33', mapId: 'XIII-27', idx: 1, name: '旧居石阶与枯井', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N32'], online: false, rew: { dao_origin: 85, primal_source: 4 }, exp: '24000000', desc: '寂静无声的旧居庭院，残留着遥远纪元的孤寂气息。' },
  { id: 'CH7_N34', mapId: 'XIII-27', idx: 2, name: '药钵与残卷木案', cat: 'patient_memory', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N33'], online: false, rew: { dao_origin: 85, primal_source: 4, true_self_mark: 1 }, exp: '24000000', desc: '通过遗留药钵与残卷感知无名病者的存在印记。' },
  { id: 'CH7_N35', mapId: 'XIII-27', idx: 3, name: '落灰药草廊', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N34'], online: false, rew: { dao_origin: 90, primal_source: 4 }, exp: '25000000', desc: '风化的药架见证了漫长岁月的病痛与坚持。' },
  { id: 'CH7_N36', mapId: 'XIII-27', idx: 4, name: '无名手札残页', cat: 'patient_memory', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N35'], online: false, rew: { dao_origin: 90, primal_source: 4, true_self_mark: 1 }, exp: '25000000', desc: '解读手札中关于诸世源起与自我消亡的冷静记录。' },
  { id: 'CH7_N37', mapId: 'XIII-27', idx: 5, name: '静室微尘窗台', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N36'], online: false, rew: { dao_origin: 90, primal_source: 4 }, exp: '26000000', desc: '窗外原初星光穿过旧居静室。' },
  { id: 'CH7_N38', mapId: 'XIII-27', idx: 6, name: '孤灯记忆投影室', cat: 'patient_memory', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N37'], online: false, rew: { dao_origin: 95, primal_source: 5, true_self_mark: 1 }, exp: '26000000', desc: '仅以记忆投影重现无名病者曾在此推演诸世的场景。' },
  { id: 'CH7_N39', mapId: 'XIII-27', idx: 7, name: '铜器余温壁龛', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N38'], online: false, rew: { dao_origin: 95, primal_source: 5 }, exp: '27000000', desc: '壁龛中留有与铜棺同源的细微道纹。' },
  { id: 'CH7_N40', mapId: 'XIII-27', idx: 8, name: '消亡时刻沙漏', cat: 'patient_memory', stage: 'T08', perm: 'Q9', ws: 'past', pre: ['CH7_N39'], online: false, rew: { dao_origin: 100, primal_source: 5, true_self_mark: 1 }, exp: '27000000', desc: '见证无名病者选择自我消散以保全历史余脉的记忆片段。' },
  { id: 'CH7_N41', mapId: 'XIII-27', idx: 9, name: '空榻与折扇', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N40'], online: false, rew: { dao_origin: 100, primal_source: 5 }, exp: '28000000', desc: '空榻之上唯有历史静默，绝无本体现世。' },
  { id: 'CH7_N42', mapId: 'XIII-27', idx: 10, name: '无名正史护持碑', cat: 'patient_memory', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N41'], online: true, rew: { dao_origin: 100, primal_source: 5, true_self_mark: 1 }, exp: '28000000', desc: '确认正史不可改写：无名病者本体不可被作为战斗目标击杀。' },
  { id: 'CH7_N43', mapId: 'XIII-27', idx: 11, name: '失衡记忆回流廊', cat: 'regular', stage: 'T08', perm: 'Q9', ws: 'void', pre: ['CH7_N42'], online: false, rew: { dao_origin: 105, primal_source: 5 }, exp: '29000000', desc: '失控记忆片段汇聚成的防卫回廊。' },
  { id: 'CH7_N44', mapId: 'XIII-27', idx: 12, name: '记忆聚合体临界厅', cat: 'patient_memory', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N43'], online: false, rew: { dao_origin: 105, primal_source: 5, true_self_mark: 1 }, exp: '29000000', desc: '锁定由无主记忆凝聚而成的守御投影（RB21）。' },
  { id: 'CH7_N45', mapId: 'XIII-27', idx: 13, name: '无相试炼前庭', cat: 'origin_trial', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N44'], online: true, rew: { dao_origin: 110, primal_source: 6 }, exp: '30000000', desc: '以无相心境面对无名病者遗留的记忆聚合体。' },
  { id: 'CH7_N46', mapId: 'XIII-27', idx: 14, name: '原初记忆聚合殿', cat: 'boss_gate', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N45'], online: true, rew: { dao_origin: 115, primal_source: 6 }, exp: '31000000', desc: '击败合法守御投影 RB21 原初记忆聚合体（非无名病者本体）。' },
  { id: 'CH7_N47', mapId: 'XIII-27', idx: 15, name: '无相道果祭台', cat: 'origin_trial', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N46'], online: true, rew: { dao_origin: 120, primal_source: 6, true_self_mark: 1 }, exp: '32000000', desc: '完成 DF_S09 正式道果事件（+26 道果，累计 230）前置印证。' },
  { id: 'CH7_N48', mapId: 'XIII-27', idx: 16, name: '无相突破观星坪', cat: 'origin_trial', stage: 'T08', perm: 'Q9', ws: 'present', pre: ['CH7_N47'], online: true, rew: { dao_origin: 125, primal_source: 6 }, exp: '33000000', desc: '满足 T09 超脱八重·无相正式突破前置，通往 XIII-28 一切起始之地。' },

  // ================= XIII-28 一切起始之地 (16 nodes: CH7_N49..CH7_N64) =================
  { id: 'CH7_N49', mapId: 'XIII-28', idx: 1, name: '起始界门初阶', cat: 'regular', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N48'], online: false, rew: { dao_origin: 100, primal_source: 5 }, exp: '32000000', desc: '以 T09 无相之境踏入一切起始之地。' },
  { id: 'CH7_N50', mapId: 'XIII-28', idx: 2, name: '原初存在验证阵', cat: 'origin_trial', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N49'], online: false, rew: { dao_origin: 105, primal_source: 5, true_self_mark: 1 }, exp: '33000000', desc: '启动原初存在验证，检验自身是否立于万象之先。' },
  { id: 'CH7_N51', mapId: 'XIII-28', idx: 3, name: '万象初生光廊', cat: 'regular', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N50'], online: false, rew: { dao_origin: 105, primal_source: 5 }, exp: '34000000', desc: '诸世法则第一次分化时的光痕长廊。' },
  { id: 'CH7_N52', mapId: 'XIII-28', idx: 4, name: '原初因果支脉台', cat: 'origin_trial', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N51'], online: true, rew: { dao_origin: 110, primal_source: 6, true_self_mark: 1 }, exp: '35000000', desc: '开放 CT-B07 原初因果支脉正式选择与替代投影。' },
  { id: 'CH7_N53', mapId: 'XIII-28', idx: 5, name: '归源法则穹顶', cat: 'regular', stage: 'T09', perm: 'Q9', ws: 'void', pre: ['CH7_N52'], online: false, rew: { dao_origin: 110, primal_source: 6 }, exp: '36000000', desc: '诸世法则向起始奇点回流的穹顶。' },
  { id: 'CH7_N54', mapId: 'XIII-28', idx: 6, name: '破命终极鉴证碑', cat: 'origin_trial', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N53'], online: true, rew: { dao_origin: 115, primal_source: 6, true_self_mark: 1 }, exp: '37000000', desc: '完成破命权能（AUTH-04）A4 合法资格鉴证（待 Q10 生效）。' },
  { id: 'CH7_N55', mapId: 'XIII-28', idx: 7, name: '无相无名深渊', cat: 'regular', stage: 'T09', perm: 'Q9', ws: 'void', pre: ['CH7_N54'], online: false, rew: { dao_origin: 115, primal_source: 6 }, exp: '38000000', desc: '超越一切名称与形相的原初深渊。' },
  { id: 'CH7_N56', mapId: 'XIII-28', idx: 8, name: '原初证道初阶坛', cat: 'origin_trial', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N55'], online: true, rew: { dao_origin: 120, primal_source: 6, true_self_mark: 1 }, exp: '39000000', desc: '凝结原初证道证明（P07）S1 初阶证印。' },
  { id: 'CH7_N57', mapId: 'XIII-28', idx: 9, name: '诸世起始星环', cat: 'regular', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N56'], online: false, rew: { dao_origin: 120, primal_source: 7 }, exp: '40000000', desc: '环绕起始奇点的原初星环。' },
  { id: 'CH7_N58', mapId: 'XIII-28', idx: 10, name: '原初残响共鸣阶', cat: 'origin_trial', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N57'], online: true, rew: { dao_origin: 125, primal_source: 7, true_self_mark: 1 }, exp: '41000000', desc: '推演五阶段 CB07 原初残响的反制节律。' },
  { id: 'CH7_N59', mapId: 'XIII-28', idx: 11, name: '原初奇点外环', cat: 'regular', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N58'], online: false, rew: { dao_origin: 125, primal_source: 7 }, exp: '42000000', desc: '步入原初残响盘踞的奇点外环。' },
  { id: 'CH7_N60', mapId: 'XIII-28', idx: 12, name: '原初残响终战殿', cat: 'boss_gate', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N59'], online: true, rew: { dao_origin: 130, primal_source: 7, true_self_mark: 1 }, exp: '44000000', desc: '迎战五阶段章节 Boss CB07 原初残响。' },
  { id: 'CH7_N61', mapId: 'XIII-28', idx: 13, name: '原初权限见证台', cat: 'origin_trial', stage: 'T09', perm: 'Q9', ws: 'present', pre: ['CH7_N60'], online: true, rew: { dao_origin: 135, primal_source: 7, true_self_mark: 1 }, exp: '45000000', desc: '证得 Q10 XIII-28 原初证明正式权限。' },
  { id: 'CH7_N62', mapId: 'XIII-28', idx: 14, name: '原初证道圆满碑', cat: 'origin_trial', stage: 'T09', perm: 'Q10', ws: 'present', pre: ['CH7_N61'], online: true, rew: { dao_origin: 140, primal_source: 8, true_self_mark: 1 }, exp: '46000000', desc: '推进 P07 原初证道证明至 S2 圆满，并解锁破命 A4。' },
  { id: 'CH7_N63', mapId: 'XIII-28', idx: 15, name: '唯一道果起始坛', cat: 'origin_trial', stage: 'T09', perm: 'Q10', ws: 'present', pre: ['CH7_N62'], online: true, rew: { dao_origin: 145, primal_source: 8, true_self_mark: 1 }, exp: '48000000', desc: '领取 DF_S10 正式道果（+25 道果，累计 255）并开放 T10 突破。' },
  { id: 'CH7_N64', mapId: 'XIII-28', idx: 16, name: '生死界门前哨·第七篇收束', cat: 'closure_altar', stage: 'T10', perm: 'Q10', ws: 'present', pre: ['CH7_N63'], online: true, rew: { dao_origin: 150, primal_source: 8 }, exp: '50000000', desc: '第七篇「原初之地」正式收束（第八篇 XIII-29 仅展示坐标预告，保持严格锁定）。' },
];

export const CH7_EXPLORATION_NODES: readonly V13Ch7ExplorationNodeDef[] = Object.freeze(
  RAW_CH7_NODES.map((r) =>
    Object.freeze({
      nodeId: r.id,
      mapId: r.mapId,
      indexInMap: r.idx,
      name: r.name,
      category: r.cat,
      requiredStage: r.stage,
      requiredPermission: r.perm,
      requiredWorldState: r.ws,
      prerequisiteNodeIds: Object.freeze([...r.pre]),
      onlineOnly: r.online,
      reward: Object.freeze({ ...r.rew }),
      daoExpReward: r.exp,
      description: r.desc,
    })
  )
);

export const CH7_NODE_MAP: Readonly<Record<string, V13Ch7ExplorationNodeDef>> = Object.freeze(
  Object.fromEntries(CH7_EXPLORATION_NODES.map((n) => [n.nodeId, n]))
);

export const CH7_PRIMORDIAL_RESEARCH: readonly V13PrimordialResearchDef[] = Object.freeze([
  // XIII-25: Primordial Matter (3)
  Object.freeze({
    researchId: 'PR-01',
    mapId: 'XIII-25',
    name: '原初物质识别',
    domainTrack: 'primordial_matter',
    requiredNodeIds: Object.freeze(['CH7_N02', 'CH7_N04']),
    requiredEvidenceIds: Object.freeze(['EV_PR01_MICRO', 'EV_PR01_NON_EROSION']),
    classification: 'real_history_record',
    requiresCrossVerification: false,
    eventId: 'EVT_CH7_PR_01',
    completionKey: 'COMP:CH7:PR_01',
    reward: Object.freeze({ dao_origin: 120, primal_source: 6 }),
    canonProtectedEntityId: null,
    summary: '确认原初物质为先于诸世的本源基质，彻底区别于第十二卷黑暗侵蚀机制。',
  }),
  Object.freeze({
    researchId: 'PR-02',
    mapId: 'XIII-25',
    name: '存在结构解析',
    domainTrack: 'primordial_matter',
    requiredNodeIds: Object.freeze(['CH7_N06', 'CH7_N08']),
    requiredEvidenceIds: Object.freeze(['EV_PR02_LATTICE', 'EV_PR02_ENTROPY']),
    classification: 'real_history_record',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_02',
    completionKey: 'COMP:CH7:PR_02',
    reward: Object.freeze({ dao_origin: 130, primal_source: 6 }),
    canonProtectedEntityId: null,
    summary: '解析原初物质构筑存在晶格的底层结构与相变规律。',
  }),
  Object.freeze({
    researchId: 'PR-03',
    mapId: 'XIII-25',
    name: '原初稳定验证',
    domainTrack: 'primordial_matter',
    requiredNodeIds: Object.freeze(['CH7_N10', 'CH7_N14']),
    requiredEvidenceIds: Object.freeze(['EV_PR03_HARMONIC', 'EV_PR03_ANCHOR']),
    classification: 'real_history_record',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_03',
    completionKey: 'COMP:CH7:PR_03',
    reward: Object.freeze({ dao_origin: 140, primal_source: 8, transcend_mark: 2 }),
    canonProtectedEntityId: null,
    summary: '验证原初稳态锚定，开放 XIII-25 合法世界之心与原初超脱印记来源。',
  }),

  // XIII-26: Copper Coffin History (3)
  Object.freeze({
    researchId: 'PR-04',
    mapId: 'XIII-26',
    name: '葬世残响交叉考证',
    domainTrack: 'coffin_history',
    requiredNodeIds: Object.freeze(['CH7_N18', 'CH7_N26']),
    requiredEvidenceIds: Object.freeze(['EV_PR04_ECHO_REAL', 'EV_PR04_FALSE_FILTER']),
    classification: 'historical_echo',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_04',
    completionKey: 'COMP:CH7:PR_04',
    reward: Object.freeze({ dao_origin: 140, primal_source: 8 }),
    canonProtectedEntityId: 'CANON_COPPER_COFFIN_MASTER',
    summary: '通过多证据交叉验证区分真实历史记录、历史残响、记忆投影与虚假回声。',
  }),
  Object.freeze({
    researchId: 'PR-05',
    mapId: 'XIII-26',
    name: '铜棺历史道痕解析',
    domainTrack: 'coffin_history',
    requiredNodeIds: Object.freeze(['CH7_N20', 'CH7_N22']),
    requiredEvidenceIds: Object.freeze(['EV_PR05_RUNE', 'EV_PR05_TRAIL']),
    classification: 'real_history_record',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_05',
    completionKey: 'COMP:CH7:PR_05',
    reward: Object.freeze({ dao_origin: 150, primal_source: 8 }),
    canonProtectedEntityId: 'CANON_COPPER_COFFIN_MASTER',
    summary: '解析三世铜棺留痕而不篡改历史、不复制唯一器物、不提前触发 FB01。',
  }),
  Object.freeze({
    researchId: 'PR-06',
    mapId: 'XIII-26',
    name: '原初物质残留比对',
    domainTrack: 'coffin_history',
    requiredNodeIds: Object.freeze(['CH7_N24', 'CH7_N30']),
    requiredEvidenceIds: Object.freeze(['EV_PR06_RESIDUE', 'EV_PR06_CROSS_SEA']),
    classification: 'real_history_record',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_06',
    completionKey: 'COMP:CH7:PR_06',
    reward: Object.freeze({ dao_origin: 160, primal_source: 8, transcend_mark: 2 }),
    canonProtectedEntityId: 'CANON_COPPER_COFFIN_MASTER',
    summary: '将铜棺残留样本与原初海数据交叉印证，推进原初证明前置阶段。',
  }),

  // XIII-27: Nameless Patient Residence (3)
  Object.freeze({
    researchId: 'PR-07',
    mapId: 'XIII-27',
    name: '旧居遗留器物勘察',
    domainTrack: 'nameless_patient_memory',
    requiredNodeIds: Object.freeze(['CH7_N34', 'CH7_N36']),
    requiredEvidenceIds: Object.freeze(['EV_PR07_BOWL', 'EV_PR07_NOTES']),
    classification: 'real_history_record',
    requiresCrossVerification: false,
    eventId: 'EVT_CH7_PR_07',
    completionKey: 'COMP:CH7:PR_07',
    reward: Object.freeze({ dao_origin: 150, primal_source: 8 }),
    canonProtectedEntityId: 'CANON_NAMELESS_PATIENT',
    summary: '借旧居器物与手札还原无名病者曾于此观察诸世的真实历史。',
  }),
  Object.freeze({
    researchId: 'PR-08',
    mapId: 'XIII-27',
    name: '孤灯记忆投影复原',
    domainTrack: 'nameless_patient_memory',
    requiredNodeIds: Object.freeze(['CH7_N38', 'CH7_N40']),
    requiredEvidenceIds: Object.freeze(['EV_PR08_PROJECTION', 'EV_PR08_HOURGLASS']),
    classification: 'memory_projection',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_08',
    completionKey: 'COMP:CH7:PR_08',
    reward: Object.freeze({ dao_origin: 160, primal_source: 8 }),
    canonProtectedEntityId: 'CANON_NAMELESS_PATIENT',
    summary: '以记忆投影呈现无名病者的存在与消亡，绝不将其本体实体化为可击杀Boss。',
  }),
  Object.freeze({
    researchId: 'PR-09',
    mapId: 'XIII-27',
    name: '存在消亡正史印证',
    domainTrack: 'nameless_patient_memory',
    requiredNodeIds: Object.freeze(['CH7_N42', 'CH7_N44']),
    requiredEvidenceIds: Object.freeze(['EV_PR09_CANON_STELE', 'EV_PR09_ECHO_GUARD']),
    classification: 'real_history_record',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_09',
    completionKey: 'COMP:CH7:PR_09',
    reward: Object.freeze({ dao_origin: 170, primal_source: 10, transcend_mark: 2 }),
    canonProtectedEntityId: 'CANON_NAMELESS_PATIENT',
    summary: '确认 RB21 为无主记忆聚合体投影而非病者本体，完成无相前置印证。',
  }),

  // XIII-28: Origin of All Things (3)
  Object.freeze({
    researchId: 'PR-10',
    mapId: 'XIII-28',
    name: '原初存在验证',
    domainTrack: 'origin_verification',
    requiredNodeIds: Object.freeze(['CH7_N50', 'CH7_N52']),
    requiredEvidenceIds: Object.freeze(['EV_PR10_EXISTENCE', 'EV_PR10_CT_B07']),
    classification: 'real_history_record',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_10',
    completionKey: 'COMP:CH7:PR_10',
    reward: Object.freeze({ dao_origin: 180, primal_source: 10 }),
    canonProtectedEntityId: null,
    summary: '于一切起始之地完成原初存在验证并贯通 CT-B07 原初因果支脉。',
  }),
  Object.freeze({
    researchId: 'PR-11',
    mapId: 'XIII-28',
    name: '原初证道矩阵解析',
    domainTrack: 'origin_verification',
    requiredNodeIds: Object.freeze(['CH7_N56', 'CH7_N58']),
    requiredEvidenceIds: Object.freeze(['EV_PR11_P07_S1', 'EV_PR11_CB07_RHYTHM']),
    classification: 'historical_echo',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_11',
    completionKey: 'COMP:CH7:PR_11',
    reward: Object.freeze({ dao_origin: 190, primal_source: 10 }),
    canonProtectedEntityId: null,
    summary: '解析五阶段 CB07 原初残响共鸣结构，推进 P07 原初证道证明。',
  }),
  Object.freeze({
    researchId: 'PR-12',
    mapId: 'XIII-28',
    name: '原初归一终验',
    domainTrack: 'origin_verification',
    requiredNodeIds: Object.freeze(['CH7_N61', 'CH7_N62']),
    requiredEvidenceIds: Object.freeze(['EV_PR12_Q10', 'EV_PR12_P07_S2']),
    classification: 'real_history_record',
    requiresCrossVerification: true,
    eventId: 'EVT_CH7_PR_12',
    completionKey: 'COMP:CH7:PR_12',
    reward: Object.freeze({ dao_origin: 210, primal_source: 12 }),
    canonProtectedEntityId: null,
    summary: '完成第七篇原初研究终验（不提前授予重构世界激活权限或正式结局）。',
  }),
]);

export const CH7_PRIMORDIAL_RESEARCH_MAP: Readonly<Record<string, V13PrimordialResearchDef>> = Object.freeze(
  Object.fromEntries(CH7_PRIMORDIAL_RESEARCH.map((r) => [r.researchId, r]))
);

export const CH7_PROTECTED_CANON_ENTITIES: readonly string[] = Object.freeze([
  'CANON_NAMELESS_PATIENT',
  'CANON_COPPER_COFFIN_MASTER',
  'UNIQUE_ARTIFACT_THREE_ERA_COFFIN',
]);
