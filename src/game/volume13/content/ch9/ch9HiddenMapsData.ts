/**
 * Stage XIII-CONTENT-09 (WP-01 ~ WP-09):
 * Eight Independent Hidden Maps (XIII-H01..XIII-H08), 96 Exploration Nodes (10/10/10/12/12/12/14/16),
 * 8 Hidden Quest Chains (HQ-H01..HQ-H08), 6 New Hidden Events (HE-H01..HE-H06 -> Volume 13 total 48),
 * and 8 Frozen Hidden Challenge Boss Bindings (HC01..HC08, reusing frozen 61-boss registry without duplication).
 *
 * Strict Guardrails:
 * - Zero killable canonical emperor bodies (荒天帝/叶天帝/楚天帝/无名病者 are DAO_INTENT_TESTAMENT_ONLY).
 * - Zero FB01 / Q12 / E072 / 超脱真经 duplication in XIII-H06.
 * - XIII-H08 unlocks hidden-ending precondition ONLY; eternal_longevity remains strictly blocked.
 * - RW01..RW06 remain unactivated; REALMS.length === 30; official presets strictly BP-01..BP-06.
 */

import type {
  V13Currencies,
  V13HiddenMapId,
  V13PermissionLevel,
  V13RealmStage,
  V13WorldStateMode,
} from '../../types';

export interface Ch9HiddenMapDef {
  readonly mapId: V13HiddenMapId;
  readonly name: string;
  readonly linkedChapter: number;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly prerequisiteHiddenMapIds: readonly V13HiddenMapId[];
  readonly requiredForNormalMainline: false;
  readonly nodeCount: number;
  readonly bossId: 'HC01' | 'HC02' | 'HC03' | 'HC04' | 'HC05' | 'HC06' | 'HC07' | 'HC08';
  readonly bossDisplayTitle: string;
  readonly bossTargetTier: 'G3' | 'G4' | 'G5';
  readonly questChainId: string;
  readonly questChainName: string;
  readonly canonRole: 'DAO_INTENT_TESTAMENT_ONLY' | 'PRIMORDIAL_SECRET_RESEARCH' | 'DREAM_REFLECTION_NO_FB01_DUP' | 'LONGEVITY_PREREQ_ONLY';
  readonly killableEmperorBody: false;
  readonly duplicatesFb01OrQ12OrE072: false;
  readonly unlocksEternalLongevityDirectly: false;
  readonly themeSummary: string;
}

export const CH9_HIDDEN_MAPS: readonly Ch9HiddenMapDef[] = Object.freeze([
  {
    mapId: 'XIII-H01',
    name: '荒天帝道场',
    linkedChapter: 2,
    requiredStage: 'T02',
    requiredPermission: 'Q2',
    prerequisiteHiddenMapIds: [],
    requiredForNormalMainline: false,
    nodeCount: 10,
    bossId: 'HC01',
    bossDisplayTitle: '独断万古·道意试炼',
    bossTargetTier: 'G3',
    questChainId: 'HQ-H01',
    questChainName: '荒帝道意·独断万古残碑',
    canonRole: 'DAO_INTENT_TESTAMENT_ONLY',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '承接岁月长河剑痕残意，仅演独断万古道意试炼，非荒天帝真身。',
  },
  {
    mapId: 'XIII-H02',
    name: '天帝故土',
    linkedChapter: 3,
    requiredStage: 'T03',
    requiredPermission: 'Q4',
    prerequisiteHiddenMapIds: [],
    requiredForNormalMainline: false,
    nodeCount: 10,
    bossId: 'HC02',
    bossDisplayTitle: '万物母气·道意试炼',
    bossTargetTier: 'G3',
    questChainId: 'HQ-H02',
    questChainName: '叶帝道意·万物母气古鼎印',
    canonRole: 'DAO_INTENT_TESTAMENT_ONLY',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '承接天庭古域红尘因果残纹，仅演万物母气道意试炼，非叶天帝真身。',
  },
  {
    mapId: 'XIII-H03',
    name: '楚天帝轮回地',
    linkedChapter: 4,
    requiredStage: 'T04',
    requiredPermission: 'Q6',
    prerequisiteHiddenMapIds: [],
    requiredForNormalMainline: false,
    nodeCount: 10,
    bossId: 'HC03',
    bossDisplayTitle: '万世轮回·道意试炼',
    bossTargetTier: 'G3',
    questChainId: 'HQ-H03',
    questChainName: '楚帝道意·轮回花粉旧途',
    canonRole: 'DAO_INTENT_TESTAMENT_ONLY',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '承接古今轮回旧途石罐微光，仅演万世轮回道意试炼，非楚天帝真身。',
  },
  {
    mapId: 'XIII-H04',
    name: '三帝论道之地',
    linkedChapter: 7,
    requiredStage: 'T09',
    requiredPermission: 'Q10',
    prerequisiteHiddenMapIds: ['XIII-H01', 'XIII-H02', 'XIII-H03'],
    requiredForNormalMainline: false,
    nodeCount: 12,
    bossId: 'HC04',
    bossDisplayTitle: '三道共鸣',
    bossTargetTier: 'G4',
    questChainId: 'HQ-H04',
    questChainName: '三帝论道·三意合鸣之证',
    canonRole: 'DAO_INTENT_TESTAMENT_ONLY',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '须集齐荒、叶、楚三帝道意传承方可开启，验证三道共鸣并签发三帝道意权威凭证。',
  },
  {
    mapId: 'XIII-H05',
    name: '石罐原初秘境',
    linkedChapter: 5,
    requiredStage: 'T06',
    requiredPermission: 'Q8',
    prerequisiteHiddenMapIds: [],
    requiredForNormalMainline: false,
    nodeCount: 12,
    bossId: 'HC05',
    bossDisplayTitle: '石罐守秘之灵',
    bossTargetTier: 'G4',
    questChainId: 'HQ-H05',
    questChainName: '石罐溯源·花粉与原初微尘',
    canonRole: 'PRIMORDIAL_SECRET_RESEARCH',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '原初石罐残影考据秘境，采集原初微尘与花粉源流实证。',
  },
  {
    mapId: 'XIII-H06',
    name: '铜棺三世梦境',
    linkedChapter: 6,
    requiredStage: 'T08',
    requiredPermission: 'Q9',
    prerequisiteHiddenMapIds: [],
    requiredForNormalMainline: false,
    nodeCount: 12,
    bossId: 'HC06',
    bossDisplayTitle: '三世梦影',
    bossTargetTier: 'G4',
    questChainId: 'HQ-H06',
    questChainName: '三世梦境·镜照旧梦不越界',
    canonRole: 'DREAM_REFLECTION_NO_FB01_DUP',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '纯三世梦影回顾秘境，严禁复刻FB01首通、Q12权限、E072装备或超脱真经。',
  },
  {
    mapId: 'XIII-H07',
    name: '无名者的故乡',
    linkedChapter: 7,
    requiredStage: 'T10',
    requiredPermission: 'Q10',
    prerequisiteHiddenMapIds: ['XIII-H05'],
    requiredForNormalMainline: false,
    nodeCount: 14,
    bossId: 'HC07',
    bossDisplayTitle: '无名岁月残念',
    bossTargetTier: 'G5',
    questChainId: 'HQ-H07',
    questChainName: '无名故乡·原初核心终极考据',
    canonRole: 'PRIMORDIAL_SECRET_RESEARCH',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '承接石罐实证，追索无名病者旧日岁月残念（非真身可击杀），完成原初核心研究。',
  },
  {
    mapId: 'XIII-H08',
    name: '万古长生殿',
    linkedChapter: 8,
    requiredStage: 'T12',
    requiredPermission: 'Q11',
    prerequisiteHiddenMapIds: ['XIII-H04', 'XIII-H06', 'XIII-H07'],
    requiredForNormalMainline: false,
    nodeCount: 16,
    bossId: 'HC08',
    bossDisplayTitle: '长生守望者',
    bossTargetTier: 'G5',
    questChainId: 'HQ-H08',
    questChainName: '万古长生殿·隐藏结局前置铭刻',
    canonRole: 'LONGEVITY_PREREQ_ONLY',
    killableEmperorBody: false,
    duplicatesFb01OrQ12OrE072: false,
    unlocksEternalLongevityDirectly: false,
    themeSummary: '仅解锁万古长生隐藏结局前置成就铭刻；因六大重构世界未开放，eternal_longevity 结局仍严格封锁。',
  },
]);

export const CH9_HIDDEN_MAP_BY_ID: Readonly<Record<V13HiddenMapId, Ch9HiddenMapDef>> = Object.freeze(
  Object.fromEntries(CH9_HIDDEN_MAPS.map((m) => [m.mapId, m])) as Record<V13HiddenMapId, Ch9HiddenMapDef>
);

export interface Ch9HiddenNodeDef {
  readonly nodeId: string;
  readonly mapId: V13HiddenMapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly nodeType: 'regular' | 'echo' | 'dao' | 'mechanism' | 'hidden';
  readonly worldState: V13WorldStateMode;
  readonly onlineOnly: boolean;
  readonly reward: Partial<V13Currencies>;
}

const NODE_TYPE_CYCLE: readonly Ch9HiddenNodeDef['nodeType'][] = ['regular', 'echo', 'dao', 'mechanism', 'hidden'];
const WORLD_STATE_CYCLE: readonly V13WorldStateMode[] = ['present', 'past', 'present', 'void', 'future'];

function buildCh9HiddenNodes(): readonly Ch9HiddenNodeDef[] {
  const nodes: Ch9HiddenNodeDef[] = [];
  for (const mapDef of CH9_HIDDEN_MAPS) {
    const shortMap = mapDef.mapId.replace('XIII-', '');
    for (let i = 1; i <= mapDef.nodeCount; i++) {
      const idx = String(i).padStart(2, '0');
      const nodeType = NODE_TYPE_CYCLE[(i - 1) % NODE_TYPE_CYCLE.length];
      const worldState = WORLD_STATE_CYCLE[(i - 1) % WORLD_STATE_CYCLE.length];
      const reward: Partial<V13Currencies> = {
        dao_origin: 60 + mapDef.linkedChapter * 15,
        primal_source: i % 2 === 0 ? 4 + Math.floor(mapDef.linkedChapter / 2) : 2,
        true_self_mark: i === mapDef.nodeCount ? 3 : 1,
      };
      if (mapDef.mapId === 'XIII-H01' || mapDef.mapId === 'XIII-H07') {
        reward.time_crystal = 2;
      } else if (mapDef.mapId === 'XIII-H02' || mapDef.mapId === 'XIII-H04') {
        reward.karma_shard = 2;
      } else if (mapDef.mapId === 'XIII-H03' || mapDef.mapId === 'XIII-H06') {
        reward.karma_shard = 2;
      } else {
        reward.void_essence = 2;
      }
      nodes.push(
        Object.freeze({
          nodeId: `HN-${shortMap}-${idx}`,
          mapId: mapDef.mapId,
          indexInMap: i,
          name: `${mapDef.name}·秘境节点${idx}`,
          nodeType,
          worldState,
          onlineOnly: nodeType === 'hidden',
          reward: Object.freeze(reward),
        })
      );
    }
  }
  return Object.freeze(nodes);
}

/** Exact 96 hidden exploration nodes (10+10+10+12+12+12+14+16 = 96; brings Volume 13 total to 464+96 = 560) */
export const CH9_HIDDEN_NODES: readonly Ch9HiddenNodeDef[] = buildCh9HiddenNodes();

export const CH9_HIDDEN_NODE_MAP: Readonly<Record<string, Ch9HiddenNodeDef>> = Object.freeze(
  Object.fromEntries(CH9_HIDDEN_NODES.map((n) => [n.nodeId, n]))
);

export const CH9_HIDDEN_NODES_BY_MAP: Readonly<Record<V13HiddenMapId, readonly Ch9HiddenNodeDef[]>> = Object.freeze(
  Object.fromEntries(
    CH9_HIDDEN_MAPS.map((m) => [m.mapId, Object.freeze(CH9_HIDDEN_NODES.filter((n) => n.mapId === m.mapId))])
  ) as Record<V13HiddenMapId, readonly Ch9HiddenNodeDef[]>
);

export interface Ch9HiddenEventDef {
  readonly eventId: string;
  readonly mapId: V13HiddenMapId;
  readonly name: string;
  readonly requiredNodeId: string;
  readonly reward: Partial<V13Currencies>;
  readonly summary: string;
}

/** Exact 6 new hidden events (42 official + 6 hidden = 48 total Volume 13 hidden events) */
export const CH9_HIDDEN_EVENTS: readonly Ch9HiddenEventDef[] = Object.freeze([
  {
    eventId: 'HE-H01',
    mapId: 'XIII-H01',
    name: '剑痕断万古·残碑低语',
    requiredNodeId: 'HN-H01-05',
    reward: { dao_origin: 180, time_crystal: 4, true_self_mark: 2 },
    summary: '在荒天帝道场残碑处感应独断万古剑意余韵（道意投影，非真身）。',
  },
  {
    eventId: 'HE-H02',
    mapId: 'XIII-H02',
    name: '母气鼎鸣·红尘归响',
    requiredNodeId: 'HN-H02-05',
    reward: { dao_origin: 180, karma_shard: 4, true_self_mark: 2 },
    summary: '在天帝故土古鼎印前共鸣红尘万世因果（道意投影，非真身）。',
  },
  {
    eventId: 'HE-H03',
    mapId: 'XIII-H03',
    name: '花粉旧途·轮回微光',
    requiredNodeId: 'HN-H03-05',
    reward: { dao_origin: 180, karma_shard: 4, true_self_mark: 2 },
    summary: '在楚天帝轮回地识破轮回旧途微尘（道意投影，非真身）。',
  },
  {
    eventId: 'HE-H04',
    mapId: 'XIII-H05',
    name: '石罐密纹·原初花粉考',
    requiredNodeId: 'HN-H05-06',
    reward: { dao_origin: 220, primal_source: 8, void_essence: 4 },
    summary: '在石罐原初秘境交叉比对花粉路与高原原初微尘。',
  },
  {
    eventId: 'HE-H05',
    mapId: 'XIII-H06',
    name: '铜棺旧梦·三世镜像',
    requiredNodeId: 'HN-H06-06',
    reward: { dao_origin: 240, karma_shard: 6, true_self_mark: 3 },
    summary: '在铜棺三世梦境中观照旧梦残影，严守不复刻终极首通与装备之界。',
  },
  {
    eventId: 'HE-H06',
    mapId: 'XIII-H08',
    name: '长生殿铭·万古未启之门',
    requiredNodeId: 'HN-H08-08',
    reward: { dao_origin: 300, primal_source: 10, true_self_mark: 4 },
    summary: '在万古长生殿铭刻隐藏结局前置印记，确认六大重构世界之门仍封存于下一阶段。',
  },
]);

export const CH9_HIDDEN_EVENT_MAP: Readonly<Record<string, Ch9HiddenEventDef>> = Object.freeze(
  Object.fromEntries(CH9_HIDDEN_EVENTS.map((e) => [e.eventId, e]))
);

/**
 * Hidden Quest Chain rewards (carefully budgeted: zero pre-T12 WH/TM inflation;
 * post-T12 hidden rewards grant dao_origin/primal_source/dao_essence + bounded post-T12 transcend_mark for D15 deep growth).
 */
export const CH9_QUEST_CHAIN_REWARDS: Readonly<Record<V13HiddenMapId, Partial<V13Currencies>>> = Object.freeze({
  'XIII-H01': { dao_origin: 400, time_crystal: 6, true_self_mark: 4 },
  'XIII-H02': { dao_origin: 400, karma_shard: 6, true_self_mark: 4 },
  'XIII-H03': { dao_origin: 400, karma_shard: 6, true_self_mark: 4 },
  'XIII-H04': { dao_origin: 800, primal_source: 12, true_self_mark: 8, transcend_mark: 2 },
  'XIII-H05': { dao_origin: 500, primal_source: 10, void_essence: 6, true_self_mark: 5 },
  'XIII-H06': { dao_origin: 550, karma_shard: 8, true_self_mark: 5 },
  'XIII-H07': { dao_origin: 700, primal_source: 14, time_crystal: 8, true_self_mark: 7, transcend_mark: 2 },
  'XIII-H08': { dao_origin: 1000, primal_source: 16, true_self_mark: 10, transcend_mark: 2 },
});

/** Forbidden canon boss names — MUST NEVER appear as killable boss targets in CONTENT-09 */
export const CH9_FORBIDDEN_KILLABLE_EMPEROR_NAMES: readonly string[] = Object.freeze([
  '荒天帝真身',
  '叶天帝真身',
  '楚天帝真身',
  '无名病者真身',
  '击杀荒天帝',
  '击杀叶天帝',
  '击杀楚天帝',
  '击杀无名病者',
]);
