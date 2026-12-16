// Stage XII-CONTENT-03-FROZEN-CONFIG-01 — quests, relics, collections, titles, revival, ten-fiends, anlan, purification metadata.

export const SIDE_QUESTS = [
  { key: 'S01', id: 'q_v12_side_m10_unreturned_warden', mapKey: '10', title: '未归的巡守者', nodes: ['10-05', '10-06'], relicId: 'relic_xii_c03_01_nameless_warden_token', relicName: '无名巡守令',
    description: '寻找曾进入高原的无名修士留下的记录，重建其最后的探索路线。', brief: '巡守遗营与避难所中残留着一位无名巡守者的痕迹；沿其最后路线查证，带回能证明他未曾离开的令牌。' },
  { key: 'S02', id: 'q_v12_side_m10_fog_obsession', mapKey: '10', title: '灰雾中的旧日执念', nodes: ['10-07'], relicId: 'relic_xii_c03_02_fog_memory_crystal', relicName: '灰雾残忆晶',
    description: '追踪灰雾深处反复响起的呼唤，辨明诡异生灵被侵染前的记忆残片。', brief: '那声音不像求救，更像旧日记忆在雾中回响。循声查证，取回凝结的残忆晶。' },
  { key: 'S03', id: 'q_v12_side_m11_forgotten_civilization', mapKey: '11', title: '被遗忘的文明', nodes: ['11-06', '11-07'], relicId: 'relic_xii_c03_03_eternal_civ_scroll', relicName: '万古文明残卷',
    description: '收集沉埋的文明典籍并走访最后一座祭战城，重构被大祭抹去的纪元记忆。', brief: '焦土下的文明没有碑林留名，却仍留有典籍与城基。补全这段被遗忘的历史。' },
  { key: 'S04', id: 'q_v12_side_m11_last_banner', mapKey: '11', title: '最后一面战旗', nodes: ['11-08', '11-09'], relicId: 'relic_xii_c03_04_undying_war_banner', relicName: '不灭祭战旗',
    description: '查明万灵祭祀残坛的力量流向，并在断戟古甲间寻找最后一面战旗的痕迹。', brief: '出发的人没有一个回来，但他们的战旗还在。查清祭坛旧事，带回这面旗。' },
  { key: 'S05', id: 'q_v12_side_m12_samsara_traveler', mapKey: '12', title: '轮回海中的旅人', nodes: ['12-06', '12-07'], relicId: 'relic_xii_c03_05_epoch_boat_shard', relicName: '纪元古舟残片',
    description: '调查无名纪元黎明时分的残响与搁浅在时光浅滩上的古舟，拼出跨纪元旅人的去向。', brief: '有位旅人曾试图溯流而上。查明无名纪元的黎明与古舟的来历，带回舟上残片。' },
  { key: 'S06', id: 'q_v12_side_m12_undying_epoch_lamp', mapKey: '12', title: '不曾熄灭的纪元', nodes: ['12-08', '12-09'], relicId: 'relic_xii_c03_06_eternal_lantern_wick', relicName: '万古长明灯芯',
    description: '补齐被截断的历史片段，沿先贤遗留道卷寻找那个从未熄灭的纪元灯火。', brief: '断掉的一段历史里也许藏着灯火的去向。读先贤道卷，找到那盏灯留下的灯芯。' },
  { key: 'S07', id: 'q_v12_side_m13_eternal_sole_walker', mapKey: '13', title: '独战万古', nodes: ['13-07', '13-08'], relicId: 'relic_xii_c03_07_huang_battle_mark_rubbing', relicName: '荒帝战痕拓印',
    description: '调查断裂的岁月长河与无尽剑意深处，记录那位独行者留在历史裂隙中的战痕。', brief: '岁月长河上有被斩断的伤口，剑意最深处有一个独自走下去的身影。将其战痕拓下。' },
  { key: 'S08', id: 'q_v12_side_m13_unfinished_origin_way', mapKey: '13', title: '未完成的断源之路', nodes: ['13-09', '13-10'], relicId: 'relic_xii_c03_08_origin_sever_deduction_scroll', relicName: '断源推演残卷',
    description: '续读未完成的断源推演、走访守望万古的石碑，将先贤留下的推演残卷带回。', brief: '一卷推演只写了一半，主人已不在。把余下线索查清，带回那卷残稿。' },
  { key: 'S09', id: 'q_v12_side_m14_purifier_last_wish', mapKey: '14', title: '净蚀者的遗愿', nodes: ['14-05', '14-06'], relicId: 'relic_xii_c03_09_clear_origin_jade', relicName: '清源古玉',
    description: '重开废弃净蚀营地并稳定失控的原初样本，完成前任净蚀者未竟的收容工作。', brief: '净蚀营地的主人没能完成最后一次封存。稳住失控的样本，带回他那枚清源古玉。' },
  { key: 'S10', id: 'q_v12_side_m14_primordial_mystery', mapKey: '14', title: '原初物质之谜', nodes: ['14-07'], relicId: 'relic_xii_c03_10_sealed_primordial_crystal', relicName: '封存原初晶核',
    description: '深入侵染道纹最浓处，探明原初物质如何扭曲大道、又为何能维持诡异生灵的重构。', brief: '道纹深处留着原初物质最真实的形态。取回一枚仍被完好封存的晶核。' },
  { key: 'S11', id: 'q_v12_side_m15_extreme_yin_yang', mapKey: '15', title: '极力与阴阳', nodes: ['15-06', '15-07'], relicId: 'relic_xii_c03_11_extreme_dual_dao_seal', relicName: '极境双道印',
    description: '观读力之极境残碑并推演阴阳逆转古阵，掌握天角蚁与鲲鹏两座堕化道坛的机制门道。', brief: '极致的力量与极速的阴阳，被原初物质翻成了灾祸。把这两门道则留下，凝成双道印。' },
  { key: 'S12', id: 'q_v12_side_m15_dragon_phoenix_secret', mapKey: '15', title: '龙凤不灭之秘', nodes: ['15-08', '15-09'], relicId: 'relic_xii_c03_12_dragon_phoenix_nirvana_mark', relicName: '龙凤涅槃残纹',
    description: '查证真龙不灭鳞与涅槃古巢，理解腐朽龙威与黑炎涅槃之间的共同破绽。', brief: '龙鳞不灭，凤巢尚温。把龙凤两道残纹一并带回，其中藏着它们被侵染后的破绽。' },
  { key: 'S13', id: 'q_v12_side_m16_time_silence', mapKey: '16', title: '光阴与寂灭', nodes: ['16-07', '16-08'], relicId: 'relic_xii_c03_13_eternal_time_engraving', relicName: '万古光阴刻印',
    description: '复原寂灭雷劫残阵、踏查破碎的光阴刻痕，为迎战雷帝与蛄做好最后的机制准备。', brief: '雷劫有周期，光阴有裂口。将这两道痕迹拓下带回，你便握住了一份时与劫的刻印。' },
  { key: 'S14', id: 'q_v12_side_m16_jidao_severing_proof', mapKey: '16', title: '祭道断界之证', nodes: ['16-06', '16-09'], relicId: 'relic_xii_c03_14_undying_severing_stele', relicName: '不朽断界残碑',
    description: '追寻祥瑞逆转之源与九叶剑意遗碑，记录断界山上四凶各自道则的实证。', brief: '祥瑞被扭成灾异，剑意被截成绝路。带回这两份实证，它们将作为你走过断界山的证明。' },
];

// 14 relic definitions (all only obtainable from the 14 side quests; never sold/dropped elsewhere).
export const RELICS = [
  { relicId: 'relic_xii_c03_01_nameless_warden_token', name: '无名巡守令', series: 'outer_epoch_relics', mapKey: '10', sourceQuestId: 'q_v12_side_m10_unreturned_warden', description: '半截玄铁令牌，背面“镇雾”二字已被岁月磨浅；那位无名巡守者至死没有离开。' },
  { relicId: 'relic_xii_c03_02_fog_memory_crystal', name: '灰雾残忆晶', series: 'outer_epoch_relics', mapKey: '10', sourceQuestId: 'q_v12_side_m10_fog_obsession', description: '凝结着诡异生灵残存记忆的灰晶，映出它被侵染前仍守着某处家园的旧影。' },
  { relicId: 'relic_xii_c03_03_eternal_civ_scroll', name: '万古文明残卷', series: 'outer_epoch_relics', mapKey: '11', sourceQuestId: 'q_v12_side_m11_forgotten_civilization', description: '从焦土层与祭战城基中拼齐的典籍残页，记着一个已无人记得的文明如何走完最后一夜。' },
  { relicId: 'relic_xii_c03_04_undying_war_banner', name: '不灭祭战旗', series: 'outer_epoch_relics', mapKey: '11', sourceQuestId: 'q_v12_side_m11_last_banner', description: '城基最高处的旧战旗，杆未倒、旗未碎，出发的人却无一归来。' },
  { relicId: 'relic_xii_c03_05_epoch_boat_shard', name: '纪元古舟残片', series: 'outer_epoch_relics', mapKey: '12', sourceQuestId: 'q_v12_side_m12_samsara_traveler', description: '搁浅古舟上剥落的船板，带着多个纪元的漆纹，曾载着一位旅人逆流而上。' },
  { relicId: 'relic_xii_c03_06_eternal_lantern_wick', name: '万古长明灯芯', series: 'outer_epoch_relics', mapKey: '12', sourceQuestId: 'q_v12_side_m12_undying_epoch_lamp', description: '古舟舱底那盏细弱却从未熄灭的灯火留下的灯芯，像文明对后世的一句回应。' },
  { relicId: 'relic_xii_c03_07_huang_battle_mark_rubbing', name: '荒帝战痕拓印', series: 'outer_epoch_relics', mapKey: '13', sourceQuestId: 'q_v12_side_m13_eternal_sole_walker', description: '拓自岁月断口与剑意深处的战痕，笔意收敛却带着独战万古的决绝。' },
  { relicId: 'relic_xii_c03_08_origin_sever_deduction_scroll', name: '断源推演残卷', series: 'outer_epoch_relics', mapKey: '13', sourceQuestId: 'q_v12_side_m13_unfinished_origin_way', description: '先贤只写到一半的推演手稿，补全后的末页记着“断源”二字。' },
  { relicId: 'relic_xii_c03_09_clear_origin_jade', name: '清源古玉', series: 'buffer_dao_relics', mapKey: '14', sourceQuestId: 'q_v12_side_m14_purifier_last_wish', description: '净蚀者贴身的古玉，玉心澄澈，据说能在浊雾中稳住一寸心境。' },
  { relicId: 'relic_xii_c03_10_sealed_primordial_crystal', name: '封存原初晶核', series: 'buffer_dao_relics', mapKey: '14', sourceQuestId: 'q_v12_side_m14_primordial_mystery', description: '被完好封禁的原初晶体，外层漆黑、内里透出异常的清澈。' },
  { relicId: 'relic_xii_c03_11_extreme_dual_dao_seal', name: '极境双道印', series: 'buffer_dao_relics', mapKey: '15', sourceQuestId: 'q_v12_side_m15_extreme_yin_yang', description: '一半沉重一半轻灵的双道印，凝着极致力量与阴阳极速的两极遗则。' },
  { relicId: 'relic_xii_c03_12_dragon_phoenix_nirvana_mark', name: '龙凤涅槃残纹', series: 'buffer_dao_relics', mapKey: '15', sourceQuestId: 'q_v12_side_m15_dragon_phoenix_secret', description: '龙鳞与凤巢余烬留下的残纹，纹路交汇处仍可辨一丝不灭之意。' },
  { relicId: 'relic_xii_c03_13_eternal_time_engraving', name: '万古光阴刻印', series: 'buffer_dao_relics', mapKey: '16', sourceQuestId: 'q_v12_side_m16_time_silence', description: '取自雷劫残阵与光阴裂痕的刻印，时快时慢的纹路在掌心缓缓流动。' },
  { relicId: 'relic_xii_c03_14_undying_severing_stele', name: '不朽断界残碑', series: 'buffer_dao_relics', mapKey: '16', sourceQuestId: 'q_v12_side_m16_jidao_severing_proof', description: '断界山巅剥落的一小块碑体，正面刻着四凶道则，背面留着一道盾形裂纹。' },
];

export const ACHIEVEMENTS = [
  { id: 'ach_v12_c03_epoch_all_sacrificed', name: '万古皆祭', series: 'outer_epoch_relics', requiredRelicIds: RELICS.filter(r => r.series === 'outer_epoch_relics').map(r => r.relicId), copper: 8000000, titleId: 'title_v12_c03_eternal_witness', titleName: '万古见证者', description: '集齐围绕外围八件纪元遗珍，见证万古祭劫之下那些不曾熄灭的文明与身影。' },
  { id: 'ach_v12_c03_dao_unyielding', name: '大道不屈', series: 'buffer_dao_relics', requiredRelicIds: RELICS.filter(r => r.series === 'buffer_dao_relics').map(r => r.relicId), copper: 10000000, titleId: 'title_v12_c03_severing_seeker', titleName: '断界问道者', description: '集齐缓冲六件堕道法则遗珍，在扭曲的极致大道与祭道蜕变之间走出自己的路。' },
  { id: 'ach_v12_c03_eternal_severing_record', name: '万古断界录', series: 'all_epoch_relics', requiredRelicIds: RELICS.map(r => r.relicId), copper: 12000000, titleId: null, titleName: null, description: '集齐全部十四件纪元遗珍，将高原外围与缓冲地带的见闻汇成一部万古断界录。' },
];

export const TITLES = [
  { titleId: 'title_v12_c03_eternal_witness', name: '万古见证者', source: '第十二卷 · 万古纪元遗珍收藏（集齐外围8件纪元遗物并结算成就【万古皆祭】）', description: '你见证了被大祭反复抹去的诸纪元，也记住了那些不肯熄灭的灯火。零属性纪念称号。', equippedBonuses: {}, passiveBonuses: {}, tier: 'legendary' },
  { titleId: 'title_v12_c03_severing_seeker', name: '断界问道者', source: '第十二卷 · 堕道法则遗珍收藏（集齐缓冲6件纪元遗物并结算成就【大道不屈】）', description: '在十凶堕化与祭道蜕变之间，你以自身道则寻到一条不借原初物质的路。零属性纪念称号。', equippedBonuses: {}, passiveBonuses: {}, tier: 'legendary' },
];

// Mechanism preparation flags (B级首版候选映射；具体触发/效果强度见 pending-gpt-decisions.json)
export const PREP_FLAGS = {
  revival_r1: { flag: 'flag_v12_c03_revival_prep_r1', kind: 'revival_prep', tier: 'R1', label: '灰雾回流观测（R1：复生血量×0.85）' },
  revival_r2: { flag: 'flag_v12_c03_revival_prep_r2', kind: 'revival_prep', tier: 'R2', label: '大祭纪年推演（R2：复生血量×0.70）' },
  revival_r3: { flag: 'flag_v12_c03_revival_prep_r3', kind: 'revival_prep', tier: 'R3', label: '纪元轮回重构（R3：复生血量×0.70 且复生次数-1）' },
  revival_r4: { flag: 'flag_v12_c03_revival_prep_r4', kind: 'revival_prep', tier: 'R4', label: '荒帝断源推演（R4：复生血量×0.50 且复生次数-1）' },
  fiend_01_nine_nether: { flag: 'flag_v12_c03_prep_fiend_01_nine_nether', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_nine_nether', label: '九幽杀域推演（杀域压制强度×0.70）' },
  fiend_02_god_stone: { flag: 'flag_v12_c03_prep_fiend_02_god_stone', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_god_stone', label: '万法镇封推演（防御压制及护盾量×0.75）' },
  fiend_03_horned_ant: { flag: 'flag_v12_c03_prep_fiend_03_horned_ant', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_horned_ant', label: '极力崩星推演（极力攻击增益×0.75）' },
  fiend_04_kunpeng: { flag: 'flag_v12_c03_prep_fiend_04_kunpeng', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_kunpeng', label: '阴阳轮转推演（阴阳形态增益×0.75）' },
  fiend_05_true_dragon: { flag: 'flag_v12_c03_prep_fiend_05_true_dragon', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_true_dragon', label: '腐朽龙威推演（龙威压制及护盾量×0.75）' },
  fiend_06_phoenix: { flag: 'flag_v12_c03_prep_fiend_06_phoenix', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_heavenly_phoenix', label: '黑炎涅槃推演（涅槃恢复量×0.75）' },
  fiend_07_qilin: { flag: 'flag_v12_c03_prep_fiend_07_qilin', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_qilin', label: '祥瑞逆转推演（周期回血量×0.60）' },
  fiend_08_thunder_emperor: { flag: 'flag_v12_c03_prep_fiend_08_thunder_emperor', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_thunder_emperor', label: '寂灭黑雷推演（雷劫额外攻击增益×0.70）' },
  fiend_09_gu: { flag: 'flag_v12_c03_prep_fiend_09_gu', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_gu', label: '错乱光阴推演（单次回溯恢复上限×0.60）' },
  fiend_10_nine_leaf_grass: { flag: 'flag_v12_c03_prep_fiend_10_nine_leaf_grass', kind: 'fiend_prep', targetMonsterId: 'v12_boss_fiend_nine_leaf_grass', label: '九叶斩道推演（斩道额外伤害及压制×0.75）' },
};

// Added main-quest objectives (appended AFTER existing production objectives; never replacing them).
export const MAIN_QUEST_ADDITIONS = {
  q_v12_ch4_01_grey_fog: { additions: ['10-02', '10-03', '10-04'], narrative: '《灰雾之下》：你第一次确认，被击杀的诡异生灵能够重新凝聚；高原并非在孕育诡异，而是在维持诡异生命的存在。' },
  q_v12_ch4_02_war_plain: { additions: ['11-02', '11-03', '11-04', '11-05'], narrative: '《万古皆祭》：你确认黑暗大祭具有跨纪元的重复性，诡异复生与大祭祭力归流之间存在联系。' },
  q_v12_ch4_03_samsara_sea: { additions: ['12-01', '12-03', '12-04', '12-05'], narrative: '《纪元轮回》：你以残响重构历史因果，继承先贤未熄的意志，却无法也不去改写他们走过的道路。' },
  q_v12_ch4_04_huang_projection: { additions: ['13-02', '13-03', '13-04', '13-05', '13-06'], killAdditions: ['v12_boss_ancestor_remnant_shadow'], narrative: '《荒帝断源》：从独战投影到他化道影台，你理解了“击败诡异并非终点”；唯有找到复生根源，才有斩断轮回的可能。' },
  q_v12_ch5_01_infection_plain: { additions: ['14-01', '14-03', '14-04'], puzzleAdditions: ['puz_v12_m14_primordial_isolation_array'], narrative: '《原初隔离》：你以自身道则隔绝原初物质的侵染，选择理解其力量而非借其堕落；隔离采样体系自此建立。' },
  q_v12_ch5_02_ten_fiends_domain: { additions: ['15-02', '15-03', '15-04', '15-05'], narrative: '《十凶堕化》：极致大道被原初物质扭曲成灾；你所面对的不仅是强敌，更是大道失去秩序之后的可怖形态。' },
  q_v12_ch5_03_anlan_severed_mt: { additions: ['16-02', '16-03', '16-04', '16-05'], narrative: '《祭道断界》：安澜借高原之力跨越仙帝极限，你以一路积累的修行、研究与道则走出另一条路，两条道路在断界山巅分出胜负。' },
};

// 16 hidden events: one per hidden node. Category rules follow DESIGN-03 §四.
export const HIDDEN_EVENT_META = {
  categories: {
    '历史见证': { count: 6, rewardFocus: '纪元记录、铜钱', pill: null, extraFlag: 'flag_v12_c03_hidden_witness_record' },
    '先贤遗痕': { count: 4, rewardFocus: '法则材料、修行资源', pill: 'pill_v12_pure_lotus_dew', extraFlag: 'flag_v12_c03_hidden_sage_trace' },
    '原初物质秘闻': { count: 3, rewardFocus: 'L1/L2 样本', pill: 'pill_v12_pure_lotus_dew', extraFlag: 'flag_v12_c03_hidden_primordial_lore' },
    '战斗机制秘闻': { count: 3, rewardFocus: '战前准备、辅助材料', pill: 'pill_v12_clear_origin_elixir', extraFlag: 'flag_v12_c03_hidden_combat_secret' },
  },
};

// ---------------- Peripheral finite revival (GPT FROZEN-CONFIG §三) ----------------
export const REVIVAL_CONFIG = {
  rules: [
    '致死复生优先于最终死亡结算；只有复生次数归零后的最终死亡才结算掉落、击杀记录、任务计数与唯一奖励。',
    '一次高伤害事件最多触发一次复生（剩余复生次数>0时，本次致死伤害结算为一次复生，不连续消耗多次）。',
    '重凝期间暂停双方有效攻击（Boss不攻击、玩家不造成伤害），但区域侵蚀正常累计；玩家仍处于战斗状态。',
    '复生不重置已触发的阶段、护盾、阶段触发记录、机制计数（叠层/剑意/印记等）及唯一事件状态。',
    '复生期间不产生任何击杀收益（掉落、铜钱、经验、道痕、任务击杀数均不结算）。',
    '撤退/重开战斗时恢复完整本场机制（剩余复生次数重置为配置值，运行时计数清零）。',
    '在线与离线使用同一复生状态机语义；离线仍受既有离线时长上限与60侵蚀封顶约束。',
    '与十大始祖复活账本（ancestorsTracker/v12AncestorVictoryEvents）完全隔离，外围复生对象不得写入十祖账本。',
    '不采用可自由重置阶段的 reviveResetPhases 方案。',
  ],
  classes: [
    { classId: 'revival_class_01_fog_trooper', monsterId: 'v12_mob_grey_fog_trooper', name: '灰雾诡卒', mapKey: '10', tier: 'normal', maxRevivals: 1, healRatio: 0.25, recondenseSec: 0.4, effectiveHpMultiplier: 1.25 },
    { classId: 'revival_class_02_reviving_xianwang', monsterId: 'v12_elite_reviving_xianwang', name: '复生诡异仙王', mapKey: '11', tier: 'elite', maxRevivals: 2, healRatio: 0.40, recondenseSec: 1.5, effectiveHpMultiplier: 1.80 },
    { classId: 'revival_class_03_war_emperor', monsterId: 'v12_boss_periphery_war_emperor', name: '万古祭战诡异仙帝', mapKey: '12', tier: 'boss', maxRevivals: 2, healRatio: 0.45, recondenseSec: 2.0, effectiveHpMultiplier: 1.90 },
    { classId: 'revival_class_04_ancestor_shadow', monsterId: 'v12_boss_ancestor_remnant_shadow', monsterIdStatus: 'candidate_pending_gpt', name: '始祖残力道影', mapKey: '13', tier: 'boss', maxRevivals: 1, healRatio: 0.35, recondenseSec: 1.5, effectiveHpMultiplier: 1.35,
      candidateBaseStats: { level: 337, hp: 2.1e26, atk: 7.4e24, def: 4.4e24, attackSpeed: 1.25, hitRate: 0.95, dodgeRate: 0.12, ignoreDefRate: 0.30, critDmgReduction: 0.30, respawnSec: 2400, minAuthority: 'P2' },
      notes: '新怪物，仅作为XII-13主线节点13-03“始祖残力道影”战斗与5类复生对象之一；正式ID/三围/掉落/刷新需GPT冻结。' },
    { classId: 'revival_class_05_fiend_beast', monsterId: 'v12_mob_corrupted_fiend_beast', name: '不祥侵染兽', mapKey: '14', tier: 'normal', maxRevivals: 1, healRatio: 0.30, recondenseSec: 0.5, effectiveHpMultiplier: 1.30 },
  ],
  excludedMonsterIds: { tenFiends: 'all 10 ten-fiends (v12_boss_fiend_*)', anlan: ['v12_boss_anlan_xiandi', 'v12_boss_anlan_jidao', 'v12_boss_anlan_altar_protector'], reason: '十凶、安澜与XII-22护法安澜不纳入外围有限复生系统；天凤涅槃属于自身阶段机制（不与公共复生次数叠加）。' },
  prepTiers: [
    { tier: 'R0', healMult: 1.00, revivesDelta: 0, flag: null, label: '未调查' },
    { tier: 'R1', healMult: 0.85, revivesDelta: 0, flag: 'flag_v12_c03_revival_prep_r1', label: '灰雾观测（节点10-04）' },
    { tier: 'R2', healMult: 0.70, revivesDelta: 0, flag: 'flag_v12_c03_revival_prep_r2', label: '大祭周期考证（节点11-04）' },
    { tier: 'R3', healMult: 0.70, revivesDelta: -1, flag: 'flag_v12_c03_revival_prep_r3', label: '纪元轮回推演（节点12-04）' },
    { tier: 'R4', healMult: 0.50, revivesDelta: -1, flag: 'flag_v12_c03_revival_prep_r4', label: '荒帝断源推演（节点13-05）' },
  ],
  prepRule: { selection: '取玩家已获得准备度中的最高档位（R0..R4 累计档位，不叠加多次扣减）', minRevivals: 0, healMultCap: { min: 0.50, max: 1.00 }, allowedSources: '仅按已解锁的准备旗标生效，不提前使用后续地图准备旗标', applyTo: '所有5类外围复生对象（首版候选，见 pending-gpt-decisions）' },
  candidateRuntime: {
    storage: 'combat runtime field (e.g. state.combat.revivalState = { monsterId, revivesLeft, revivesUsed, recondenseRemainingSec })；每次开始战斗/撤退重开时按配置初始化',
    lethalHook: 'applyLethalRevival(state, monster, runtime, damageEvent) -> { revived: boolean, nextHp, pausedSec }',
    singleHitRule: '一次伤害事件至多消耗1次复生；溢出伤害丢弃，不连锁触发下一次复生',
    rewardGate: '仅当 revivesLeft === 0 且生命归零时进入既有击杀结算（掉落/铜钱/经验/任务/成就/唯一奖励）',
    offline: 'simulateOfflineMultiPhaseBossEncounter / 离线普通战斗结算共用同一 lethalHook 与单次伤害规则',
    persistedFields: '无（战斗结束时清空；不写入存档结构；六槽位天然隔离）',
  },
  pendingFields: ['revivesDelta 应用对象（是否对精英/Boss统一-1）', 'R 档位是否按地图/敌人分级生效', '重凝期间玩家是否仍可被DOT/环境伤害影响', '重凝期间Boss减益/状态计时是否暂停'],
};

// ---------------- Ten fiends (GPT FROZEN-CONFIG §四 + DESIGN-02, original parameters retained) ----------------
export const TEN_FIENDS_FROZEN = {
  v12_boss_fiend_nine_nether: {
    prepKey: 'fiend_01_nine_nether', prepEffect: { multiplier: 0.70, appliesTo: '杀域输出压制强度' },
    frozenSummary: '每次有效攻击叠层3%，上限10层；满层触发6秒杀域，输出压制25%；开战即开始计数',
    candidateConfig: { mechanic: 'kill_zone_stacks', stackPctPerLayer: 0.03, maxLayers: 10, stackActor: 'boss_effective_attack_candidate', stackTrigger: '每次有效攻击+1层（开战即计数）', onFullLayers: { domainDurationSec: 6, playerOutputSuppressionPct: 0.25, clearLayersAfterDomain: true, reAccumulateStart: 'domain_end' }, prep: { suppressionMult: 0.70 } },
    pendingFields: ['“有效攻击”主体与计数口径（建议：仅Boss对玩家造成有效伤害的普攻/技能；玩家攻击是否计入）', '杀域结束后重新计数的第一层时点'],
  },
  v12_boss_fiend_god_stone: {
    prepKey: 'fiend_02_god_stone', prepEffect: { multiplier: 0.75, appliesTo: '防御压制强度与护盾量' },
    frozenSummary: '8秒周期，防御压制20%持续5秒；25%最大HP护盾；50%锁血',
    candidateConfig: { mechanic: 'periodic_def_suppress_phase_shield', periodic: { cycleSec: 8, firstTriggerCandidateSec: 8, effect: 'player_effective_def_pct_down', value: 0.20, durationSec: 5 }, phases: [{ phaseIndex: 1, hpThresholdPct: 1 }, { phaseIndex: 2, name: '万法镇封', hpThresholdPct: 0.50, lockHpAtThreshold: true, shieldHpRatio: 0.25, candidateShieldExtraDmgReduction: 0.15 }], postShieldBreak: { candidateSuppressionCycleSec: 12, note: 'DESIGN-02 曾述“护盾击破后进入法则崩解，镇封频率降低”；GPT表未冻结，候选8秒→12秒' }, prep: { suppressMult: 0.75, shieldHpMult: 0.75 } },
    pendingFields: ['护盾存在期间的额外减伤率（候选15%）', '护盾击破后是否进入“法则崩解”（若进入，镇封周期候选12秒）', '周期防御压制是否可被闪避/打断'],
  },
  v12_boss_fiend_horned_ant: {
    prepKey: 'fiend_03_horned_ant', prepEffect: { multiplier: 0.75, appliesTo: '极力攻击增益（每层+6%×0.75）' },
    frozenSummary: '极力5层，每层攻击+6%；满层重击1.35倍；30%以下积累加快',
    candidateConfig: { mechanic: 'stack_amplifier', maxLayers: 5, atkPerLayerPct: 0.06, stackGainPerEffectiveAttackCandidate: 1, onFullLayers: { heavyStrikeAtkMult: 1.35, clearLayers: true, replacesNextAttackCandidate: true }, belowHpPct: 0.30, belowHpAccumulationMultCandidate: 1.5, atkBonusMultWithPrep: 0.75, noRevival: true },
    pendingFields: ['叠层触发主体与每次叠层数量', '30%以下积累加快倍率（候选1.5倍）', '满层重击是否替换下一次攻击；是否新增30%锁血以稳定触发'],
  },
  v12_boss_fiend_kunpeng: {
    prepKey: 'fiend_04_kunpeng', prepEffect: { multiplier: 0.75, appliesTo: '阴阳形态增益（减伤/攻击/攻速）' },
    frozenSummary: '阴阳各8秒；太阴减伤30%，太阳攻击+30%、攻速+15%；开战进入太阴',
    candidateConfig: { mechanic: 'periodic_dual_stance', startForm: 'taiyin', forms: { taiyin: { durationSec: 8, dmgReductionBonus: 0.30 }, taiyang: { durationSec: 8, atkMult: 1.30, attackSpeedMult: 1.15 } }, exclusive: true, previousFormClearedOnSwitch: true, prep: { formGainMult: 0.75, candidateEffects: { taiyinDmgReduction: 0.225, taiyangAtkMult: 1.225, taiyangAttackSpeedMult: 1.1125 } } },
    pendingFields: ['增益×0.75 的取整/叠加口径（候选按增量部分乘算）', '切换时是否重置普攻计时与阶段计时', '开战首帧处于太阴（候选是）'],
  },
  v12_boss_fiend_true_dragon: {
    prepKey: 'fiend_05_true_dragon', prepEffect: { multiplier: 0.75, appliesTo: '龙威压制强度与护盾量' },
    frozenSummary: '12秒周期、6秒龙威，输出压制25%；20%最大HP护盾；60%及25%锁血',
    candidateConfig: { mechanic: 'periodic_output_suppress_plus_phases', cycle: { cycleSec: 12, activeWindowSec: 6, windowStartCandidateSec: 0, playerOutputSuppressionPct: 0.25 }, phases: [{ phaseIndex: 1, hpThresholdPct: 1 }, { phaseIndex: 2, name: '龙鳞护盾', hpThresholdPct: 0.60, lockHpAtThreshold: true, shieldHpRatio: 0.20 }, { phaseIndex: 3, name: '残鳞狂暴', hpThresholdPct: 0.25, lockHpAtThreshold: true, candidateAtkMult: 1.25, candidateAttackSpeedMult: 1.15, shieldRespawn: false }], prep: { suppressionMult: 0.75, shieldHpMult: 0.75, candidateSuppressionPctAfterPrep: 0.1875, candidateShieldPctAfterPrep: 0.15 } },
    pendingFields: ['残鳞狂暴阶段攻击/攻速倍率（候选ATK×1.25、攻速×1.15）', '龙威首窗是否自t=0开始（候选是）', '是否需用onEnterHealRatio等既有字段承载任何阶段回血（GPT表未列，默认无）'],
  },
  v12_boss_fiend_heavenly_phoenix: {
    prepKey: 'fiend_06_phoenix', prepEffect: { multiplier: 0.75, appliesTo: '涅槃恢复量' },
    frozenSummary: '保留35%锁血、20%护盾；一次20%最大HP涅槃恢复；涅槃必触发一次（不与公共复生叠加）',
    candidateConfig: { mechanic: 'existing_phases_plus_nirvana_heal', preserveExistingPhases: true, existingPhase2: { phaseIndex: 2, name: '不祥涅槃·黑炎重生', hpThresholdPct: 0.35, lockHpAtThreshold: true, shieldHpRatio: 0.20, atkMult: 1.2, attackSpeedMult: 1.2 }, nirvana: { trigger: 'phase2_shield_depleted_candidate', healRatioMaxHp: 0.20, maxTriggersPerBattle: 1, repeatable: false, countsAsPrimordialRevival: false, prepHealMult: 0.75, candidateHealRatioAfterPrep: 0.15 } },
    pendingFields: ['涅槃恢复触发时点（DESIGN-02：护盾击破后；候选亦为护盾耗尽瞬间）', '涅槃后是否需切换为“黑炎形态”新增字段（候选：沿用现有phase2的atkMult/attackSpeedMult，不再新增形态）', '恢复量按最大HP计是否受当前HP上限截断（候选截断至monster.hp）'],
  },
  v12_boss_fiend_qilin: {
    prepKey: 'fiend_07_qilin', prepEffect: { multiplier: 0.60, appliesTo: '周期回血量' },
    frozenSummary: '10秒恢复2.5%最大HP；40%以下停止回血，转为输出压制；40%阶段锁血',
    candidateConfig: { mechanic: 'periodic_heal_then_suppress', periodicHeal: { cycleSec: 10, hpRatio: 0.025, firstTickAtFullCycle: true }, phase2: { phaseIndex: 2, name: '逆瑞', hpThresholdPct: 0.40, lockHpAtThreshold: true, stopsPeriodicHeal: true, candidateOutputDebuff: { cycleSec: 10, durationSec: 6, baseDropRatio: 0.20, startImmediately: true } }, prep: { periodicHealMult: 0.60, candidateHealRatioAfterPrep: 0.015 } },
    pendingFields: ['40%以下输出压制的强度/周期/持续（候选 -20% 输出 / 10秒周期 / 6秒持续）', '首次周期回血在满10秒后（候选是）', '阶段结构（候选2阶段：P1含periodicHeal，P2锁血并转压制）'],
  },
  v12_boss_fiend_thunder_emperor: {
    prepKey: 'fiend_08_thunder_emperor', prepEffect: { multiplier: 0.70, appliesTo: '雷劫额外攻击增益（+40%部分×0.70）' },
    frozenSummary: '8秒周期，前4秒蓄积、后4秒爆发；攻击+40%、防御压制15%；55%锁血后进入首次雷劫',
    candidateConfig: { mechanic: 'periodic_charge_burst', cycle: { cycleSec: 8, chargeSec: 4, burstSec: 4, firstBurstStartAtSec: 4, candidateForceBurstOn55PhaseEntry: true }, burst: { bossAtkMult: 1.40, playerEffectiveDefPctDown: 0.15, prepAtkGainMult: 0.70, candidateAtkMultAfterPrep: 1.28 }, phase2: { phaseIndex: 2, name: '寂灭雷劫', hpThresholdPct: 0.55, lockHpAtThreshold: true } },
    pendingFields: ['55%锁血瞬间是否立即触发首个爆发（候选是；GPT表写“55%锁血后进入首次雷劫”）', '爆发期间攻速/其他属性是否变化（候选不变）', '防御压制15%是否固定不受准备影响（候选固定）'],
  },
  v12_boss_fiend_gu: {
    prepKey: 'fiend_09_gu', prepEffect: { multiplier: 0.60, appliesTo: '单次回溯恢复上限（15%→9%）' },
    frozenSummary: '最多两次生命回溯，每次上限15%最大HP；60%、25%生命阈值触发',
    candidateConfig: { mechanic: 'limited_hp_rewind', maxTriggersPerBattle: 2, healRatioMaxHp: 0.15, thresholds: [{ hpPct: 0.60, triggerOnce: true }, { hpPct: 0.25, triggerOnce: true }], triggerCandidate: '受击后生命首次低于阈值时回溯（不掉入死亡）', doesNotReset: ['triggeredPhases', 'shields', 'counters', 'rewards', 'reviveCounts', 'playerInventory', 'quest', 'time', 'corruption', 'save'], prep: { healRatioMult: 0.60, candidateHealRatioAfterPrep: 0.09 } },
    pendingFields: ['阈值触发时点（低于阈值瞬间回溯 vs 致死时回溯；候选前者）', '两阈值是否各一次合计上限2（候选是）', '回溯是否清除玩家减益/Boss自身减益（候选不清除）'],
  },
  v12_boss_fiend_nine_leaf_grass: {
    prepKey: 'fiend_10_nine_leaf_grass', prepEffect: { multiplier: 0.75, appliesTo: '斩道额外伤害与输出压制' },
    frozenSummary: '九重剑意，满层斩道；30%以下加速积累；30%锁血触发九剑归一',
    candidateConfig: { mechanic: 'sword_intent_stacks_plus_phase', intent: { maxLayers: 9, stacksPerEffectiveAttackCandidate: 1, atFullLayers: { trigger: '斩道攻击', candidateAtkMult: 1.5, candidatePlayerOutputSuppressionPct: 0.20, candidateSuppressionDurationSec: 4, clearLayers: true } }, belowHpPct: 0.30, belowHpAcquisitionMultCandidate: 1.5, phase2: { phaseIndex: 2, name: '九剑归一', hpThresholdPct: 0.30, lockHpAtThreshold: true, candidateAtkMult: 1.15 }, prep: { severingGainMult: 0.75 } },
    pendingFields: ['斩道攻击的伤害倍率/输出压制值/持续时间（候选ATK×1.5、-20%输出、4秒）', '九剑归一阶段攻击倍率（候选×1.15）与积累加速倍率（候选1.5倍）', '斩道是否计入一次普通攻击'],
  },
};

// ---------------- Anlan (GPT FROZEN-CONFIG §五) ----------------
export const ANLAN_FROZEN = {
  anlanXiandi: {
    monsterId: 'v12_boss_anlan_xiandi', name: '仙帝·安澜', mapKey: '16', minAuthority: 'P3',
    preserveProduction: ['baseStats', 'two phases and hp thresholds', 'respawnSec/effectiveRespawn', 'L2 drops', 'quest/flag linkage'],
    frozenDirection: [
      '第一阶段：不朽盾防御形态（沿用生产P1：dmgReductionBonus 0.35，阈值1.0）',
      '第二阶段：赤锋矛进攻形态（沿用生产P2：hpThresholdPct 0.5、lockHpAtThreshold、atkMult 1.25）',
      '保留生产阶段阈值，不用候选阈值覆盖',
      '战前准备：削弱新增机制强度（安澜仙帝无新增字段；候选见pending）',
      '有效刷新3600秒',
    ],
    candidateConfig: { phases: 'production_preserved', prepCandidate: { flag: 'flag_v12_c03_prep_anlan', effect: '候选：P2 atkMult 1.25 → 1.20（+25%→+20%）；待GPT冻结' } },
  },
  anlanJidao: {
    monsterId: 'v12_boss_anlan_jidao', name: '祭道·安澜', mapKey: '16', minAuthority: 'P4', prereqBossId: 'v12_boss_anlan_xiandi', requiredPlotFlags: ['flag_v12_anlan_p1_defeated'],
    preserveProduction: ['baseStats', 'existing phase shields/thresholds (P1 shieldHpRatio 0.15; P2 hpThresholdPct 0.55 lock atkMult 1.3)', 'respawnSec/effectiveRespawn 3600s', 'L2 drops 2-4', 'prereq gating', 'XII-22 altar protector untouched'],
    frozenAdded: {
      shieldRegeneration: { hpRatioMaxHp: 0.08, cycleSec: 8, maxTriggersPerBattle: 2, allowedOnlyWhenShieldDepleted: true, allowedOnlyInCorrespondingPhase: true, noInfiniteStacking: true, notStackWithExistingShield: true },
      riftSpearMarks: { atkBonusPctPerLayer: 6, maxLayers: 5, firstMarkOnEnterPhase2: true, subsequentAccumulation: '每次有效攻击积累1层（主体/口径见pending）' },
      damageCap: '不引入统一15%伤害上限',
      respawn: 3600,
    },
    candidateConfig: { phases: 'production_preserved', shieldRegen: { candidateAllowedPhases: [1, 2], firstRegenDelayCandidateSec: 8, resetsOnPhaseTransitionCandidate: false, regenOnlyAfterInitialShieldDepleted: true }, marks: { candidateActor: 'boss_effective_attack', atkBonusPctPerLayer: 0.06, maxLayers: 5, stacking: 'additive_per_layer_on_current_boss_atk (final = base * phaseAtkMult * (1 + 0.06*layers))' }, prepCandidate: { flag: 'flag_v12_c03_prep_anlan', effect: '候选：再生盾量×0.80、裂界矛每层+6%×0.75（+4.5%）' } },
    pendingFields: ['再生盾允许阶段（候选P1/P2均可）与首次再生延迟（候选8秒）', '进入第二阶段是否重置再生冷却/保留已用次数（候选保留次数、冷却继续）', '裂界矛印记累积主体（Boss有效攻击 vs 玩家受击）与是否与阶段倍率乘算', '准备旗标对两场安澜战的精确效果（候选值见上）', '“不灭遗痕”仅剧情/旗标，不新增战斗复生'],
  },
};

// ---------------- Purification (GPT FROZEN-CONFIG §七) ----------------
export const PURIFY_CONFIG = {
  existingProduction: {
    clearOriginElixir: { itemId: 'pill_v12_clear_origin_elixir', name: '清源稳神丹', corruptionDrop: 40, verifiedFromProduction: 'volume12System.useV12PurificationPill baseDrop=40', preserve: true },
    pureLotusDew: { itemId: 'pill_v12_pure_lotus_dew', name: '净世莲心露', corruptionDrop: 65, verifiedFromProduction: 'volume12System.useV12PurificationPill baseDrop=65', preserve: true },
    caps: { resistCap: 0.85, offlineCap: 60, badEndingOnlineThreshold: 100, envMultFloor: 0.55 },
  },
  calmBreath: {
    actionId: 'act_v12_c03_calm_breath', name: '静心调息', corruptionDrop: 15, cooldownSec: 600, materialCost: null, copperCost: 0,
    activation: { onlineOnly: true, requiresMod: 'perfect_zhetian', requiresEnteredVolume12: true, requiresLegalVolume12Map: true, forbiddenWhenTerminalReadOnly: true, forbiddenDuringOfflineSettlement: true },
    zeroCorruptionRule: '当前侵蚀为0时拒绝执行且不启动/不消耗冷却；侵蚀>0时开始执行并进入600秒冷却',
    cooldownPersistence: { persisted: true, candidateStateField: 'state.volume12.calmBreathReadyAtMs (optional Schema-9 compatible field)', sanitizePolicy: '非法/未来超限时间戳按既有时间戳归一化策略清理', resetOnMapSwitch: false, resetOnImport: false, resetOnReopenGame: false, sharedAcrossSlots: false, sixSlotsIsolated: true, offlineAutoUse: false },
    replaces: { legacyFunction: 'purifyV12CorruptionSafely(state, 40, now) 免费无限-40', target: '由IMPL新接口替换为 act_v12_c03_calm_breath（-15/600秒CD）', uiButton: 'Volume12View 免费静心净蚀(-40) → 静心调息(-15，冷却显示)' },
  },
  repairNote: '旧免费净蚀漏洞（C3-AUDIT-P1-03）在本冻结规则中正式关闭；丹药/抗蚀上限/离线60封顶/在线100坏结局均保持不变。',
};
