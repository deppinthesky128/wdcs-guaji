/**
 * Stage XIII-CONTENT-07 (WP-01 & WP-07):
 * Chapter 7「原初之地」Quests & Events:
 * - 8 Main Quests (CH7_MQ_01..CH7_MQ_08)
 * - 10 Non-Blocking Side Quests (CH7_SQ_01..CH7_SQ_10)
 * - 7 Hidden Events (CH7_HE_01..CH7_HE_07, mutually exclusive with repeatable events)
 * - 5 Repeatable Events (CH7_RE_01..CH7_RE_05, strictly regular currencies ONLY — ZERO daoFruit/proof/permission/authority/world_heart/transcend_mark)
 */

import type { V13Currencies, V13WorldStateMode } from '../../types';
import type { V13Ch7MapId } from './ch7ExplorationData';

export interface V13Ch7MainQuestDef {
  readonly questId: string;
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly requiredNodeIds: readonly string[];
  readonly requiredBossIds: readonly string[];
  readonly requiredResearchIds: readonly string[];
  readonly reward: Partial<V13Currencies>;
  readonly summary: string;
}

export interface V13Ch7SideQuestDef {
  readonly questId: string;
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly requiredNodeId: string;
  readonly blockingMainline: false;
  readonly reward: Partial<V13Currencies>;
  readonly summary: string;
}

export interface V13Ch7HiddenEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly requiredNodeId: string;
  readonly requiredWorldState: V13WorldStateMode;
  readonly classification: 'hidden_event_mutually_exclusive';
  readonly reward: Partial<V13Currencies>;
  readonly summary: string;
}

export interface V13Ch7RepeatableEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch7MapId;
  readonly name: string;
  readonly requiredNodeId: string;
  readonly classification: 'repeatable_event_mutually_exclusive';
  readonly grantsPermanentProgression: false;
  readonly grantsScarceEndgameCurrency: false;
  readonly reward: {
    readonly dao_origin: number;
    readonly primal_source: number;
    readonly void_essence?: number;
  };
  readonly summary: string;
}

export const CH7_MAIN_QUESTS: readonly V13Ch7MainQuestDef[] = Object.freeze([
  Object.freeze({
    questId: 'CH7_MQ_01',
    mapId: 'XIII-25',
    name: '初识原初物质',
    requiredNodeIds: Object.freeze(['CH7_N02', 'CH7_N08']),
    requiredBossIds: Object.freeze([]),
    requiredResearchIds: Object.freeze(['PR-01', 'PR-02']),
    reward: Object.freeze({ dao_origin: 180, primal_source: 8 }),
    summary: '识别原初物质并解析存在晶格，确认其区别于第十二卷侵蚀终局机制。',
  }),
  Object.freeze({
    questId: 'CH7_MQ_02',
    mapId: 'XIII-25',
    name: '镇海稳态与世界之心',
    requiredNodeIds: Object.freeze(['CH7_N14', 'CH7_N16']),
    requiredBossIds: Object.freeze(['RB19']),
    requiredResearchIds: Object.freeze(['PR-03']),
    reward: Object.freeze({ dao_origin: 220, primal_source: 10 }),
    summary: '完成原初稳定验证并击败原初源海巨灵（RB19），打通通往铜棺葬世之地航路。',
  }),
  Object.freeze({
    questId: 'CH7_MQ_03',
    mapId: 'XIII-26',
    name: '葬世残响辨伪',
    requiredNodeIds: Object.freeze(['CH7_N20', 'CH7_N26']),
    requiredBossIds: Object.freeze([]),
    requiredResearchIds: Object.freeze(['PR-04', 'PR-05']),
    reward: Object.freeze({ dao_origin: 200, primal_source: 10 }),
    summary: '交叉验证四类史证，在不篡改历史与不复制唯一器物前提下解析铜棺道痕。',
  }),
  Object.freeze({
    questId: 'CH7_MQ_04',
    mapId: 'XIII-26',
    name: '守灵古殿与原初残留',
    requiredNodeIds: Object.freeze(['CH7_N30', 'CH7_N32']),
    requiredBossIds: Object.freeze(['RB20']),
    requiredResearchIds: Object.freeze(['PR-06']),
    reward: Object.freeze({ dao_origin: 240, primal_source: 10 }),
    summary: '击败葬世铜棺守灵（RB20）并完成原初物质残留比对。',
  }),
  Object.freeze({
    questId: 'CH7_MQ_05',
    mapId: 'XIII-27',
    name: '无名旧居遗韵',
    requiredNodeIds: Object.freeze(['CH7_N36', 'CH7_N42']),
    requiredBossIds: Object.freeze([]),
    requiredResearchIds: Object.freeze(['PR-07', 'PR-08']),
    reward: Object.freeze({ dao_origin: 220, primal_source: 10, true_self_mark: 2 }),
    summary: '借环境、器物与记忆投影体悟无名病者存在与消亡之史，严守正史护持原则。',
  }),
  Object.freeze({
    questId: 'CH7_MQ_06',
    mapId: 'XIII-27',
    name: '记忆聚合与无相破境',
    requiredNodeIds: Object.freeze(['CH7_N46', 'CH7_N48']),
    requiredBossIds: Object.freeze(['RB21']),
    requiredResearchIds: Object.freeze(['PR-09']),
    reward: Object.freeze({ dao_origin: 260, primal_source: 12, true_self_mark: 2 }),
    summary: '击败合法守御投影 RB21 原初记忆聚合体，推进 DF_S09 与 T09 正式突破前置。',
  }),
  Object.freeze({
    questId: 'CH7_MQ_07',
    mapId: 'XIII-28',
    name: '起始之地与原初支脉',
    requiredNodeIds: Object.freeze(['CH7_N52', 'CH7_N58']),
    requiredBossIds: Object.freeze([]),
    requiredResearchIds: Object.freeze(['PR-10', 'PR-11']),
    reward: Object.freeze({ dao_origin: 280, primal_source: 12, true_self_mark: 2 }),
    summary: '以 T09 踏入一切起始之地，完成原初存在验证与 CT-B07 原初支脉选择。',
  }),
  Object.freeze({
    questId: 'CH7_MQ_08',
    mapId: 'XIII-28',
    name: '原初残响与唯一证道',
    requiredNodeIds: Object.freeze(['CH7_N60', 'CH7_N63']),
    requiredBossIds: Object.freeze(['CB07']),
    requiredResearchIds: Object.freeze(['PR-12']),
    reward: Object.freeze({ dao_origin: 320, primal_source: 16, true_self_mark: 2 }),
    summary: '击败五阶段 CB07 原初残响，取得 Q10、P07=S2 与 DF_S10，准备 T10 突破与第七篇收束。',
  }),
]);

export const CH7_MAIN_QUEST_MAP: Readonly<Record<string, V13Ch7MainQuestDef>> = Object.freeze(
  Object.fromEntries(CH7_MAIN_QUESTS.map((q) => [q.questId, q]))
);

export const CH7_SIDE_QUESTS: readonly V13Ch7SideQuestDef[] = Object.freeze([
  Object.freeze({ questId: 'CH7_SQ_01', mapId: 'XIII-25', name: '潮汐微粒编目', requiredNodeId: 'CH7_N03', blockingMainline: false, reward: Object.freeze({ dao_origin: 95, primal_source: 4 }), summary: '非阻塞支线：整理原初物质之海浅层微粒样本。' }),
  Object.freeze({ questId: 'CH7_SQ_02', mapId: 'XIII-25', name: '珊瑚法则测绘', requiredNodeId: 'CH7_N05', blockingMainline: false, reward: Object.freeze({ dao_origin: 100, primal_source: 4 }), summary: '非阻塞支线：测绘未定型法则珊瑚的生长周期。' }),
  Object.freeze({ questId: 'CH7_SQ_03', mapId: 'XIII-25', name: '双相漩涡稳态志', requiredNodeId: 'CH7_N09', blockingMainline: false, reward: Object.freeze({ dao_origin: 105, primal_source: 4, void_essence: 8 }), summary: '非阻塞支线：记录虚空与现世双相交界的稳定阈值。' }),
  Object.freeze({ questId: 'CH7_SQ_04', mapId: 'XIII-26', name: '青铜裂谷断碑录', requiredNodeId: 'CH7_N19', blockingMainline: false, reward: Object.freeze({ dao_origin: 105, primal_source: 4 }), summary: '非阻塞支线：收集青铜裂谷外围风化断碑铭文。' }),
  Object.freeze({ questId: 'CH7_SQ_05', mapId: 'XIII-26', name: '灰雾叹息清音', requiredNodeId: 'CH7_N23', blockingMainline: false, reward: Object.freeze({ dao_origin: 110, primal_source: 5, void_essence: 8 }), summary: '非阻塞支线：安抚葬世灰雾中的无主残响。' }),
  Object.freeze({ questId: 'CH7_SQ_06', mapId: 'XIII-26', name: '棺轨遗迹尺量', requiredNodeId: 'CH7_N25', blockingMainline: false, reward: Object.freeze({ dao_origin: 115, primal_source: 5 }), summary: '非阻塞支线：复核旧纪元铜棺轨痕的时空斜率。' }),
  Object.freeze({ questId: 'CH7_SQ_07', mapId: 'XIII-27', name: '落灰药架拾遗', requiredNodeId: 'CH7_N35', blockingMainline: false, reward: Object.freeze({ dao_origin: 115, primal_source: 5, true_self_mark: 1 }), summary: '非阻塞支线：拂去药草廊旧物尘埃，还原生活轨迹。' }),
  Object.freeze({ questId: 'CH7_SQ_08', mapId: 'XIII-27', name: '微尘窗台星录', requiredNodeId: 'CH7_N37', blockingMainline: false, reward: Object.freeze({ dao_origin: 120, primal_source: 5, true_self_mark: 1 }), summary: '非阻塞支线：对照无名病者窗台留下的原初星图。' }),
  Object.freeze({ questId: 'CH7_SQ_09', mapId: 'XIII-28', name: '初生光廊刻痕', requiredNodeId: 'CH7_N51', blockingMainline: false, reward: Object.freeze({ dao_origin: 130, primal_source: 6 }), summary: '非阻塞支线：录下万象初生光廊的第一缕法则折射。' }),
  Object.freeze({ questId: 'CH7_SQ_10', mapId: 'XIII-28', name: '起始星环巡礼', requiredNodeId: 'CH7_N57', blockingMainline: false, reward: Object.freeze({ dao_origin: 140, primal_source: 6, true_self_mark: 1 }), summary: '非阻塞支线：沿诸世起始星环补全原初坐标图谱。' }),
]);

export const CH7_SIDE_QUEST_MAP: Readonly<Record<string, V13Ch7SideQuestDef>> = Object.freeze(
  Object.fromEntries(CH7_SIDE_QUESTS.map((q) => [q.questId, q]))
);

export const CH7_HIDDEN_EVENTS: readonly V13Ch7HiddenEventDef[] = Object.freeze([
  Object.freeze({ eventId: 'CH7_HE_01', mapId: 'XIII-25', name: '非侵蚀原初静泡', requiredNodeId: 'CH7_N04', requiredWorldState: 'void', classification: 'hidden_event_mutually_exclusive', reward: Object.freeze({ dao_origin: 120, primal_source: 6, void_essence: 12 }), summary: '虚空态下发现纯净原初静泡，印证其与黑暗侵蚀本质不同。' }),
  Object.freeze({ eventId: 'CH7_HE_02', mapId: 'XIII-25', name: '未诞世界胎音', requiredNodeId: 'CH7_N11', requiredWorldState: 'present', classification: 'hidden_event_mutually_exclusive', reward: Object.freeze({ dao_origin: 125, primal_source: 6 }), summary: '在万界胎膜浅层聆听尚未开启的纪元初音。' }),
  Object.freeze({ eventId: 'CH7_HE_03', mapId: 'XIII-26', name: '伪声破妄镜影', requiredNodeId: 'CH7_N21', requiredWorldState: 'void', classification: 'hidden_event_mutually_exclusive', reward: Object.freeze({ dao_origin: 130, primal_source: 6, void_essence: 12 }), summary: '于失声回廊识破伪装成铜棺之主的虚假回声。' }),
  Object.freeze({ eventId: 'CH7_HE_04', mapId: 'XIII-26', name: '三世铜纹瞬影', requiredNodeId: 'CH7_N22', requiredWorldState: 'past', classification: 'hidden_event_mutually_exclusive', reward: Object.freeze({ dao_origin: 135, primal_source: 6 }), summary: '过去态下短暂映出铜棺途经诸世的不可复制历史光影。' }),
  Object.freeze({ eventId: 'CH7_HE_05', mapId: 'XIII-27', name: '旧居枯井星倒影', requiredNodeId: 'CH7_N33', requiredWorldState: 'past', classification: 'hidden_event_mutually_exclusive', reward: Object.freeze({ dao_origin: 140, primal_source: 6, true_self_mark: 1 }), summary: '枯井倒影映出无名病者曾凝望诸世起始之地的背影。' }),
  Object.freeze({ eventId: 'CH7_HE_06', mapId: 'XIII-27', name: '残卷末页留白', requiredNodeId: 'CH7_N40', requiredWorldState: 'past', classification: 'hidden_event_mutually_exclusive', reward: Object.freeze({ dao_origin: 145, primal_source: 7, true_self_mark: 1 }), summary: '沙漏将尽处发现未署名的留白寄语，致敬后来超脱者。' }),
  Object.freeze({ eventId: 'CH7_HE_07', mapId: 'XIII-28', name: '起始奇点微光', requiredNodeId: 'CH7_N55', requiredWorldState: 'void', classification: 'hidden_event_mutually_exclusive', reward: Object.freeze({ dao_origin: 160, primal_source: 8, true_self_mark: 1 }), summary: '于无相无名深渊捕捉到通往第八篇生死之外的遥远坐标微光。' }),
]);

export const CH7_HIDDEN_EVENT_MAP: Readonly<Record<string, V13Ch7HiddenEventDef>> = Object.freeze(
  Object.fromEntries(CH7_HIDDEN_EVENTS.map((e) => [e.eventId, e]))
);

export const CH7_REPEATABLE_EVENTS: readonly V13Ch7RepeatableEventDef[] = Object.freeze([
  Object.freeze({
    eventId: 'CH7_RE_01',
    mapId: 'XIII-25',
    name: '原初潮汐常规采收',
    requiredNodeId: 'CH7_N06',
    classification: 'repeatable_event_mutually_exclusive',
    grantsPermanentProgression: false,
    grantsScarceEndgameCurrency: false,
    reward: Object.freeze({ dao_origin: 55, primal_source: 2, void_essence: 4 }),
    summary: '可重复常规采集，仅产出常规成长资源，严禁产出世界之心/超脱印记/道果。',
  }),
  Object.freeze({
    eventId: 'CH7_RE_02',
    mapId: 'XIII-26',
    name: '葬世残响日常巡检',
    requiredNodeId: 'CH7_N24',
    classification: 'repeatable_event_mutually_exclusive',
    grantsPermanentProgression: false,
    grantsScarceEndgameCurrency: false,
    reward: Object.freeze({ dao_origin: 60, primal_source: 2, void_essence: 4 }),
    summary: '可重复常规巡检，仅产出常规成长资源。',
  }),
  Object.freeze({
    eventId: 'CH7_RE_03',
    mapId: 'XIII-27',
    name: '旧居清尘静修',
    requiredNodeId: 'CH7_N39',
    classification: 'repeatable_event_mutually_exclusive',
    grantsPermanentProgression: false,
    grantsScarceEndgameCurrency: false,
    reward: Object.freeze({ dao_origin: 65, primal_source: 3 }),
    summary: '可重复静修事件，仅产出常规成长资源。',
  }),
  Object.freeze({
    eventId: 'CH7_RE_04',
    mapId: 'XIII-28',
    name: '起始光廊日常悟道',
    requiredNodeId: 'CH7_N53',
    classification: 'repeatable_event_mutually_exclusive',
    grantsPermanentProgression: false,
    grantsScarceEndgameCurrency: false,
    reward: Object.freeze({ dao_origin: 70, primal_source: 3 }),
    summary: '可重复悟道事件，仅产出常规成长资源。',
  }),
  Object.freeze({
    eventId: 'CH7_RE_05',
    mapId: 'XIII-28',
    name: '奇点外环原初演武',
    requiredNodeId: 'CH7_N59',
    classification: 'repeatable_event_mutually_exclusive',
    grantsPermanentProgression: false,
    grantsScarceEndgameCurrency: false,
    reward: Object.freeze({ dao_origin: 75, primal_source: 3, void_essence: 5 }),
    summary: '可重复演武事件，仅产出常规成长资源，严禁刷取终局稀缺资源。',
  }),
]);

export const CH7_REPEATABLE_EVENT_MAP: Readonly<Record<string, V13Ch7RepeatableEventDef>> = Object.freeze(
  Object.fromEntries(CH7_REPEATABLE_EVENTS.map((e) => [e.eventId, e]))
);
