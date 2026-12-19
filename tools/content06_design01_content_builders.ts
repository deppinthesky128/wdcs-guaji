// Stage XII-CONTENT-06-DESIGN-01: Structured Content Builders (WP-D01..D14)
// Strictly design-only data builders; zero production runtime side effects.

export type FreezeStatus = 'STRUCTURE_FROZEN' | 'TARGET_FROZEN' | 'CANDIDATE_NOT_FROZEN';

export interface CandidateNumber {
  value: number | string | null;
  status: 'CANDIDATE_NOT_FROZEN';
  calibrationStage: 'DESIGN-02' | 'DESIGN-03' | 'DESIGN-04';
  note?: string;
}

export const cand = (
  value: number | string | null,
  calibrationStage: 'DESIGN-02' | 'DESIGN-03' | 'DESIGN-04',
  note?: string
): CandidateNumber => ({
  value,
  status: 'CANDIDATE_NOT_FROZEN',
  calibrationStage,
  ...(note ? { note } : {}),
});

export interface MapConfigEntry {
  code: string;
  candidateMapId: string;
  name: string;
  regionGroup: 'purification_cluster' | 'origin_sanctum' | 'three_era_investigation' | 'copper_coffin_arena';
  purificationTier: 1 | 2 | 3 | 4 | null;
  orderFlexible: boolean;
  entryPrerequisites: string[];
  productionCompatibility: {
    legacyProductionMapId: string | null;
    strategy: string;
  };
  explorationNodeQuota: number;
  themeSummary: string;
  status: 'STRUCTURE_FROZEN';
}

export function buildEndgameMaps(): MapConfigEntry[] {
  return [
    {
      code: 'EX-01',
      candidateMapId: 'map_v12_c06_ex01_ember_plains',
      name: '诸世余烬原',
      regionGroup: 'purification_cluster',
      purificationTier: 1,
      orderFlexible: false,
      entryPrerequisites: ['v12_true_ending_shatter_origin'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，不修改原 VOLUME12_MAPS (24+4) 计数权威。',
      },
      explorationNodeQuota: 12,
      themeSummary: '高原四柱崩解后散落诸天的残余黑暗余烬汇成广袤灰原，无主厄气仍在灼蚀界壁。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-02',
      candidateMapId: 'map_v12_c06_ex02_ruined_realms_sea',
      name: '万界残墟海',
      regionGroup: 'purification_cluster',
      purificationTier: 2,
      orderFlexible: false,
      entryPrerequisites: ['v12_true_ending_shatter_origin', 'boss_defeat:c06_boss_ember_aggregate'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，解锁依赖一阶区域首领真实击败记录。',
      },
      explorationNodeQuota: 12,
      themeSummary: '无数被大祭吞噬的破碎纪元残片漂浮成海，断界魔气在残骸缝隙间滋生。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-03',
      candidateMapId: 'map_v12_c06_ex03_primordial_abyss',
      name: '原初归墟渊',
      regionGroup: 'purification_cluster',
      purificationTier: 3,
      orderFlexible: false,
      entryPrerequisites: ['v12_true_ending_shatter_origin', 'boss_defeat:c06_boss_myriad_burial_spirit'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，解锁依赖二阶区域首领真实击败记录。',
      },
      explorationNodeQuota: 12,
      themeSummary: '无主原初残质沉降而成的深渊裂谷，失控的破碎大道在此自行凝形。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-04',
      candidateMapId: 'map_v12_c06_ex04_myriad_annihilation_sky',
      name: '万道寂灭天',
      regionGroup: 'purification_cluster',
      purificationTier: 4,
      orderFlexible: false,
      entryPrerequisites: ['v12_true_ending_shatter_origin', 'boss_defeat:c06_boss_primordial_guixu_beast'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，解锁依赖三阶区域首领真实击败记录。',
      },
      explorationNodeQuota: 12,
      themeSummary: '残余寂灭法则交织的穹顶绝域，是诸世净化的最高烈度战区。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-05',
      candidateMapId: 'map_v12_c06_ex05_wan_dao_origin_hall',
      name: '万道归源殿',
      regionGroup: 'origin_sanctum',
      purificationTier: null,
      orderFlexible: false,
      entryPrerequisites: ['v12_true_ending_shatter_origin', 'quest_complete:EX-Q02'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，作为万道归源淬炼、法则归流与三世调查枢纽。',
      },
      explorationNodeQuota: 10,
      themeSummary: '诸天残余大道重新汇聚成秩序的殿堂，亦是通往三世长河的中转圣枢。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-06',
      candidateMapId: 'map_v12_c06_ex06_past_burial_river',
      name: '过去·葬世长河',
      regionGroup: 'three_era_investigation',
      purificationTier: null,
      orderFlexible: true,
      entryPrerequisites: ['v12_true_ending_shatter_origin', 'quest_complete:EX-Q03'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，与 EX-07/EX-08 允许自由探索顺序。',
      },
      explorationNodeQuota: 10,
      themeSummary: '映照病者焚道之前古老纪元葬灭痕迹的逆流长河，残存过去之棺的道韵印记。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-07',
      candidateMapId: 'map_v12_c06_ex07_present_heavens_silence',
      name: '现在·诸天归寂',
      regionGroup: 'three_era_investigation',
      purificationTier: null,
      orderFlexible: true,
      entryPrerequisites: ['v12_true_ending_shatter_origin', 'quest_complete:EX-Q03'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，与 EX-06/EX-08 允许自由探索顺序。',
      },
      explorationNodeQuota: 10,
      themeSummary: '当下大祭终结、十祖寂灭后的诸天实相断层，映照现在之棺对现实法则的锚定。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-08',
      candidateMapId: 'map_v12_c06_ex08_future_originless_shore',
      name: '未来·无始彼岸',
      regionGroup: 'three_era_investigation',
      purificationTier: null,
      orderFlexible: true,
      entryPrerequisites: ['v12_true_ending_shatter_origin', 'quest_complete:EX-Q03'],
      productionCompatibility: {
        legacyProductionMapId: null,
        strategy: '独立注册于 CONTENT-06 地图集合，与 EX-06/EX-07 允许自由探索顺序。',
      },
      explorationNodeQuota: 10,
      themeSummary: '诸世长生之后尚未落定的无限可能彼岸，回荡着未来之棺的因果预演。',
      status: 'STRUCTURE_FROZEN',
    },
    {
      code: 'EX-B01',
      candidateMapId: 'map_v12_c06_exb01_copper_coffin_arena',
      name: '三世铜棺终极试炼场',
      regionGroup: 'copper_coffin_arena',
      purificationTier: null,
      orderFlexible: false,
      entryPrerequisites: ['v12_true_ending_shatter_origin'],
      productionCompatibility: {
        legacyProductionMapId: 'endgame_beyond_jidao_domain',
        strategy:
          '保留既有生产地图 endgame_beyond_jidao_domain 作为旧档兼容别名/入口映射；已持有合法真结局与 copperCoffinLordPrereqUnlocked 的旧档可直接进入 I 档试炼，完整 II~IV 档由 EX-Q08 与前档击败证据开放，绝不清除既有真结局资格。',
      },
      explorationNodeQuota: 0,
      themeSummary: '横亘过去、现在、未来的铜棺显化试炼场，承载三世铜棺之主四档终极试炼，不计入 88 个探索节点。',
      status: 'STRUCTURE_FROZEN',
    },
  ];
}

export interface ExplorationNodeEntry {
  nodeId: string;
  name: string;
  mapCode: string;
  mapId: string;
  nodeCategory: 'main' | 'side' | 'hidden' | 'repeat';
  storyText: string;
  legalPrerequisites: string[];
  durationSecCandidate: CandidateNumber;
  repeatable: boolean;
  rewardSourceId: string;
  rewardPointsCandidate: CandidateNumber;
  eventProofKey: string;
  failureAndRecoveryRule: string;
  hiddenDiscoveryMethod: string | null;
  repeatCooldownRule: string | null;
  status: 'STRUCTURE_FROZEN';
}

const MAP_NODE_TEMPLATES: Record<
  string,
  {
    mapId: string;
    basePrereq: string;
    main: Array<[string, string]>;
    side: Array<[string, string]>;
    hidden: Array<[string, string, string]>;
    repeat: Array<[string, string]>;
  }
> = {
  'EX-01': {
    mapId: 'map_v12_c06_ex01_ember_plains',
    basePrereq: 'map_access:EX-01',
    main: [
      ['余烬初勘', '踏入高原崩塌后的余烬荒原，记录第一道残余黑暗裂隙的脉动。'],
      ['厄灰封脉', '顺着灰雾残流定位无主厄气聚集节点，布设净世锚桩。'],
      ['残祭断碑', '勘察崩毁祭坛飞溅至此的断裂道碑，确认十祖气息已彻底寂灭。'],
      ['灰原净心', '汇拢余烬原外围净世灵脉，为直面余烬聚合体扫清外围干扰。'],
    ],
    side: [
      ['孤界遗火', '从焚毁的边荒古界遗骸中拾取尚存暖意的长生火种。'],
      ['残灵渡化', '安抚被无主厄气裹挟的破碎执念，引导其归于虚无。'],
      ['灰原测录', '绘制诸世余烬原的厄气潮汐规律，补全诸世长生初期观测志。'],
      ['余烬阵桩校准', '复核余烬原外围净世桩阵的灵脉回流精度，稳固一阶战区边界。'],
    ],
    hidden: [
      ['灰烬古坛隐刻', '在灰尘覆盖的断裂石柱背面发现古纪元净世阵纹残片。', '完成 EX-01 主线节点「残祭断碑」后在余烬原风蚀裂隙触发勘察。'],
      ['寂灭余响残卷', '于无风灰渊深处拾获记录大祭余波衰减曲线的残卷。', '完成 EX-01 任意 2 个支线节点后由神识共鸣显露。'],
    ],
    repeat: [
      ['余烬原巡净', '定期巡查诸世余烬原外围，清理新近凝结的无主厄灰。'],
      ['残火收束', '反复收束余烬地脉散逸的本源微光，转化为可分配成长积淀。'],
    ],
  },
  'EX-02': {
    mapId: 'map_v12_c06_ex02_ruined_realms_sea',
    basePrereq: 'map_access:EX-02',
    main: [
      ['残墟启航', '横渡万界残墟海边缘，标定漂浮纪元残片的稳定航道。'],
      ['断界锚定', '修补被残余黑暗侵蚀的界海断口，防止虚空潮汐倒灌。'],
      ['葬海回响', '辨识残墟深处回荡的纪元哀鸣，剥离无主法则与真实记忆。'],
      ['海眼锁灵', '锁定万界葬灵栖身的残墟海眼，建立稳定净世战阵。'],
    ],
    side: [
      ['沉界漂碑', '打捞沉没古界留下的铭文界碑，收录诸天文明余韵。'],
      ['蚀流疏导', '将狂暴的断界蚀流引入净化阵眼，减缓周边残界崩塌。'],
      ['残舟遗匣', '在破碎渡海古舟中寻回尚可辨识的古修手札。'],
      ['界海暗潮测绘', '标定万界残墟海深层暗潮周期，为二阶征战提供安全航标。'],
    ],
    hidden: [
      ['沉海星图残角', '在双界碰撞形成的静水夹缝中发现古星图残角。', '完成 EX-02 主线节点「断界锚定」后于残墟静水区触发。'],
      ['纪元回声礁', '贴近一座凝固时间波纹的暗礁，听见无主大道的自发共鸣。', '在 EX-02 击败任意精英敌人后由法则余波显现。'],
    ],
    repeat: [
      ['残墟海扫荡', '周期性清扫万界残墟海漂流厄潮，回收散逸纪元本源碎片。'],
      ['界海归流巡演', '沿既定航道复查界海锚点，稳固诸天残片并积蓄本源成长。'],
    ],
  },
  'EX-03': {
    mapId: 'map_v12_c06_ex03_primordial_abyss',
    basePrereq: 'map_access:EX-03',
    main: [
      ['归墟降渊', '深入原初归墟渊上层，适应高密度无主原初残质的法则压迫。'],
      ['失序道纹', '解析渊壁上自行演化却毫无主宰的破碎大道纹路。'],
      ['原初凝核', '探查原初残质在渊底汇成的法则结晶矿脉。'],
      ['渊底定标', '在原初归墟兽盘踞的裂谷前立下稳态法标，封堵法则乱流。'],
    ],
    side: [
      ['混沌裂隙观测', '记录归墟渊中无主法则相互碰撞湮灭的频谱。'],
      ['原初微尘采录', '收集渊风裹挟的原初微尘，供万道归源殿推演之用。'],
      ['古渊静壁', '在罕见的无厄静壁前冥想，理顺祭道境深层道韵。'],
      ['归墟晶脉勘测', '测绘原初法则结晶在渊壁的分布走向，完善三阶资源图谱。'],
    ],
    hidden: [
      ['无主道心镜', '于渊底结晶折射出的倒影中窥见纯粹法则的原始形态。', '完成 EX-03 主线节点「失序道纹」并在静壁处二次探查解锁。'],
      ['归墟暗泉眼', '发掘藏于混沌道骸之下的清澈原初泉眼。', '完成 EX-03 全部 3 个支线节点后自动显露。'],
    ],
    repeat: [
      ['归墟渊净析', '反复净化渊底滋生的混沌残质，提纯原初法则结晶。'],
      ['无主道脉疏通', '周期性梳理归墟渊失序道脉，沉淀持续本源属性成长。'],
    ],
  },
  'EX-04': {
    mapId: 'map_v12_c06_ex04_myriad_annihilation_sky',
    basePrereq: 'map_access:EX-04',
    main: [
      ['寂灭登天', '踏足万道寂灭天外穹，抵御层层叠叠的残余寂灭法则风暴。'],
      ['万道残响录', '从破碎天穹中剥离不同纪元残留的大道法则回响。'],
      ['无序源核', '逼近寂灭天核心的无序本源漩涡，切断其对外围诸天的侵蚀链。'],
      ['天穹终净', '为迎战万道寂灭化身铺设最终净世道场。'],
    ],
    side: [
      ['寂灭星陨', '收集坠落天穹的法则陨铁残片，检验其与祭道装备的共鸣。'],
      ['断穹补天', '修补万道寂灭天边缘一道濒临扩张的虚无裂缝。'],
      ['终焉道影观测', '远距记录终焉道影的法则切换规律，为高阶征战提供参考。'],
      ['万道天穹定标', '在四阶绝域边缘立下稳定空间信标，便于往返万道归源殿。'],
    ],
    hidden: [
      ['寂灭天心残印', '在风暴眼静止瞬息间拓下万道寂灭的逆向生机印记。', '完成 EX-04 主线节点「无序源核」后触发静默天象事件。'],
      ['诸世长生初光', '于至暗寂灭穹顶边缘目睹新纪元诞生的第一缕清光。', '完成 EX-04 任意 2 个支线并完成「原初法则推演」谜题后显现。'],
    ],
    repeat: [
      ['寂灭天巡伐', '周期性清肃万道寂灭天再生残响，稳固四阶净世成果。'],
      ['天穹万道归流', '引导寂灭天残余法则归入正轨，稳定获取高阶成长收益。'],
    ],
  },
  'EX-05': {
    mapId: 'map_v12_c06_ex05_wan_dao_origin_hall',
    basePrereq: 'map_access:EX-05',
    main: [
      ['归源启殿', '激活万道归源殿中央法坛，打通诸世净化材料的归流通道。'],
      ['万道熔炉', '校准殿内归源熔炉，验证残余材料向纯粹本源转化的安全边界。'],
      ['三世星盘', '修复殿堂深处的三世星盘，映照出过去、现在、未来三条调查脉络。'],
      ['诸世盟碑', '在归源殿立下诸世长生之碑，确认后续调查与试炼皆出于守护而非大祭。'],
    ],
    side: [
      ['归源典籍整理', '归档大祭之后各域回传的净世观测卷宗。'],
      ['余烬余温校验', '测试既有终局材料在归源熔炉中的无损反应。'],
    ],
    hidden: [
      ['殿底古铜纹', '在归源殿基座缝隙发现与三世铜棺同源的极简铜纹。', '完成 EX-05 主线节点「三世星盘」后检查殿基触发。'],
      ['长生道韵秘室', '于万道归源殿侧廊发现尘封的长生道韵共振室。', '完成 EX-05 全部 2 个支线节点后由归源熔炉余光显现。'],
    ],
    repeat: [
      ['万道归源演法', '周期性主持归源殿万道合流仪轨，稳固诸世灵脉。'],
      ['归源殿脉络巡检', '复核熔炉与星盘灵路，回收溢散的纯净本源。'],
    ],
  },
  'EX-06': {
    mapId: 'map_v12_c06_ex06_past_burial_river',
    basePrereq: 'map_access:EX-06',
    main: [
      ['逆溯葬河', '踏入过去·葬世长河，追溯病者焚道前的纪元倒影。'],
      ['古棺沉影', '在长河断流处观测过去之棺留下的苍古道痕。'],
      ['旧世遗愿', '厘清古老纪元毁灭与铜棺留世之间的因果边界。'],
      ['过去之证', '凝聚「过去之棺调查证据」，为三世同源与高阶铜棺试炼奠基。'],
    ],
    side: [
      ['古纪残碑', '解读河床中半埋的远古纪元碑文。'],
      ['河雾溯源', '驱散缠绕在历史倒影上的残余黑暗杂音。'],
    ],
    hidden: [
      ['焚道初灰影', '在长河源头雾障深处瞥见病者焚道那一瞬的残影。', '完成 EX-06 主线节点「古棺沉影」并解开「过去之棺印记」前两阶后显现。'],
      ['旧道回声滩', '在逆流长河回水浅滩聆听早已消逝的古仙帝微弱道音。', '完成 EX-06 全部 2 个支线节点后于浅滩处触发。'],
    ],
    repeat: [
      ['葬世河溯影', '定期巡查过去长河倒影，防止残余厄念扭曲历史记忆。'],
      ['古道余韵采集', '从稳定河段采集无主古道余韵，沉淀本源属性积淀。'],
    ],
  },
  'EX-07': {
    mapId: 'map_v12_c06_ex07_present_heavens_silence',
    basePrereq: 'map_access:EX-07',
    main: [
      ['踏入归寂', '进入现在·诸天归寂断层，审视十祖寂灭后的诸天真貌。'],
      ['今世锚点', '探查现在之棺如何以绝对现实法则稳住诸天平衡。'],
      ['现世无厄', '核验当下诸界已彻底脱离高原意识与大祭轮回。'],
      ['现在之证', '凝聚「现在之棺调查证据」，确立今世守护者的试炼资格。'],
    ],
    side: [
      ['诸天现状录', '记录大祭平息后诸天万域缓慢复苏的脉象。'],
      ['现世断层修补', '平复归寂边缘因剧烈终战留下的空间褶皱。'],
    ],
    hidden: [
      ['今世明镜纹', '在现世断层核心发现映照自身终战历程的铜镜纹路。', '完成 EX-07 主线节点「今世锚点」后于镜面静域触发。'],
      ['静域观心台', '在绝对寂静的现世镜面深处显露反观己身祭道之路的观心台。', '完成 EX-07 全部 2 个支线节点后自动显现。'],
    ],
    repeat: [
      ['诸天归寂巡守', '周期性巡视现世断层，维持大祭终结后的稳态边界。'],
      ['现世法则调谐', '反复调谐归寂镜面中的现实法则，积蓄本源成长。'],
    ],
  },
  'EX-08': {
    mapId: 'map_v12_c06_ex08_future_originless_shore',
    basePrereq: 'map_access:EX-08',
    main: [
      ['远眺彼岸', '步入未来·无始彼岸，直面尚未写定的无数因果分支。'],
      ['未来预演', '解析未来之棺在彼岸投影出的多重试炼幻象。'],
      ['无始长明', '在无尽分支中锚定「诸世长生、永无大祭」的未来愿景。'],
      ['未来之证', '凝聚「未来之棺调查证据」，完成三世调查最后一块拼图。'],
    ],
    side: [
      ['因果沙洲', '拾取无始彼岸潮汐冲刷出的因果晶砂。'],
      ['彼岸灯火', '点亮指引迷失道念回归诸天的长明灯标。'],
    ],
    hidden: [
      ['无始铜钟鸣', '在彼岸尽头听见跨越三世的微弱铜棺共鸣之音。', '完成 EX-08 主线节点「未来预演」并完成任意 1 个 EX-08 支线后显现。'],
      ['未来残卷亭', '在彼岸幻象消散后的礁亭中寻获记录多重因果分支的推演手记。', '完成 EX-08 全部 2 个支线节点后于彼岸尽头显现。'],
    ],
    repeat: [
      ['无始彼岸巡望', '定期巡望未来分支潮汐，驱散偶发虚无杂念。'],
      ['彼岸道韵凝炼', '周期性凝炼彼岸清光，稳定积累长期成长收益。'],
    ],
  },
};

export function buildExplorationNodes(): ExplorationNodeEntry[] {
  const nodes: ExplorationNodeEntry[] = [];
  const mapCodes = Object.keys(MAP_NODE_TEMPLATES);
  for (const mapCode of mapCodes) {
    const tpl = MAP_NODE_TEMPLATES[mapCode];
    const slug = mapCode.toLowerCase().replace('-', '');
    let prevMainId: string | null = null;
    tpl.main.forEach(([name, story], idx) => {
      const nodeId = `node_v12_c06_${slug}_m${String(idx + 1).padStart(2, '0')}`;
      nodes.push({
        nodeId,
        name,
        mapCode,
        mapId: tpl.mapId,
        nodeCategory: 'main',
        storyText: story,
        legalPrerequisites: prevMainId ? [tpl.basePrereq, `node_complete:${prevMainId}`] : [tpl.basePrereq],
        durationSecCandidate: cand(45 + idx * 5, 'DESIGN-02', '主线探索耗时候选，待 DESIGN-02 节奏校准'),
        repeatable: false,
        rewardSourceId: `c06_rew_${nodeId}`,
        rewardPointsCandidate: cand(null, 'DESIGN-02', '一次性主线探索本源属性奖励待 DESIGN-02/03 校准'),
        eventProofKey: `c06.nodes.${nodeId}.completed`,
        failureAndRecoveryRule: '探索中断时不写入完成状态，不扣除材料，可随时从单活动槽重新发起。',
        hiddenDiscoveryMethod: null,
        repeatCooldownRule: null,
        status: 'STRUCTURE_FROZEN',
      });
      prevMainId = nodeId;
    });

    tpl.side.forEach(([name, story], idx) => {
      const nodeId = `node_v12_c06_${slug}_s${String(idx + 1).padStart(2, '0')}`;
      nodes.push({
        nodeId,
        name,
        mapCode,
        mapId: tpl.mapId,
        nodeCategory: 'side',
        storyText: story,
        legalPrerequisites: [tpl.basePrereq],
        durationSecCandidate: cand(40 + idx * 5, 'DESIGN-02', '支线探索耗时候选'),
        repeatable: false,
        rewardSourceId: `c06_rew_${nodeId}`,
        rewardPointsCandidate: cand(null, 'DESIGN-02', '一次性支线探索奖励待校准'),
        eventProofKey: `c06.nodes.${nodeId}.completed`,
        failureAndRecoveryRule: '中断可无损重试；不阻塞任何主线任务与区域解锁。',
        hiddenDiscoveryMethod: null,
        repeatCooldownRule: null,
        status: 'STRUCTURE_FROZEN',
      });
    });

    tpl.hidden.forEach(([name, story, discovery], idx) => {
      const nodeId = `node_v12_c06_${slug}_h${String(idx + 1).padStart(2, '0')}`;
      const firstMainId = `node_v12_c06_${slug}_m01`;
      nodes.push({
        nodeId,
        name,
        mapCode,
        mapId: tpl.mapId,
        nodeCategory: 'hidden',
        storyText: story,
        legalPrerequisites: [tpl.basePrereq, `node_complete:${firstMainId}`],
        durationSecCandidate: cand(55, 'DESIGN-02', '隐藏探索耗时候选'),
        repeatable: false,
        rewardSourceId: `c06_rew_${nodeId}`,
        rewardPointsCandidate: cand(null, 'DESIGN-02', '隐藏探索一次性奖励待校准'),
        eventProofKey: `c06.nodes.${nodeId}.completed`,
        failureAndRecoveryRule: '已发现但未完成时保留发现状态，中断后可随时重试。',
        hiddenDiscoveryMethod: discovery,
        repeatCooldownRule: null,
        status: 'STRUCTURE_FROZEN',
      });
    });

    tpl.repeat.forEach(([name, story], idx) => {
      const nodeId = `node_v12_c06_${slug}_r${String(idx + 1).padStart(2, '0')}`;
      const firstMainId = `node_v12_c06_${slug}_m01`;
      nodes.push({
        nodeId,
        name,
        mapCode,
        mapId: tpl.mapId,
        nodeCategory: 'repeat',
        storyText: story,
        legalPrerequisites: [tpl.basePrereq, `node_complete:${firstMainId}`],
        durationSecCandidate: cand(50, 'DESIGN-02', '重复探索耗时候选'),
        repeatable: true,
        rewardSourceId: `c06_rew_${nodeId}`,
        rewardPointsCandidate: cand(null, 'DESIGN-02', '重复探索单次收益待 DESIGN-02 校准，不得破坏净世双模式定位'),
        eventProofKey: `c06.repeatNodes.${nodeId}.lastCompletedAt`,
        failureAndRecoveryRule: '在线手动中断不进入冷却且不发放奖励；遵循全局单活动槽，不与挂机/征战并行。',
        hiddenDiscoveryMethod: null,
        repeatCooldownRule: '独立节点冷却计时器（候选冷却 300s，由 DESIGN-02 校准），仅在真实完成后写入水位线，时钟回拨不重置已记录冷却。',
        status: 'STRUCTURE_FROZEN',
      });
    });
  }
  return nodes;
}

export function buildMainQuests() {
  return [
    {
      questId: 'EX-Q01',
      candidateId: 'quest_v12_c06_ex_q01',
      name: '黑暗终尽',
      prerequisites: ['v12_true_ending_shatter_origin'],
      parallelGroup: null,
      targetMapCodes: ['EX-01'],
      storySummary: '高原四柱碎裂、十祖永久寂灭后，诸天迎来久违清朗，但残余黑暗物质仍在边荒凝结为诸世余烬原。前往 EX-01 确认大祭终结后的真实世界状态，开启诸世净化序幕。',
      objectives: [
        { type: 'map_visit', targetId: 'map_v12_c06_ex01_ember_plains', description: '踏入 EX-01 诸世余烬原' },
        { type: 'explore_node', targetId: 'node_v12_c06_ex01_m04', description: '完成诸世余烬原主线探索「灰原净心」' },
        { type: 'puzzle_complete', targetId: 'puzzle_v12_c06_01', description: '完成机关「余烬净化阵」（可选或引导，具体绑定以非终极硬门槛为原则）' },
      ],
      productionProofs: ['volume12.endingReached === shatter_origin', 'c06.nodes.node_v12_c06_ex01_m04.completed'],
      rewardSourceId: 'c06_rew_quest_EX-Q01',
      rewardCandidate: cand(null, 'DESIGN-02', '主线一次性本源属性及纪念道具发放待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
    {
      questId: 'EX-Q02',
      candidateId: 'quest_v12_c06_ex_q02',
      name: '余烬不灭',
      prerequisites: ['quest_complete:EX-Q01'],
      parallelGroup: null,
      targetMapCodes: ['EX-01', 'EX-02'],
      storySummary: '余烬原深处凝聚出第一尊残余黑暗聚合体。将其彻底净化并跨越至万界残墟海，验证诸世净化体系的长期运转，同时唤醒万道归源殿的坐标。',
      objectives: [
        { type: 'boss_defeat', targetId: 'c06_boss_ember_aggregate', description: '击败 EX-01 净化区域首领「余烬聚合体」' },
        { type: 'map_visit', targetId: 'map_v12_c06_ex02_ruined_realms_sea', description: '解锁并踏入 EX-02 万界残墟海' },
        { type: 'explore_node', targetId: 'node_v12_c06_ex02_m02', description: '完成万界残墟海主线探索「断界锚定」' },
      ],
      productionProofs: ['c06.bossDefeats.c06_boss_ember_aggregate.count >= 1', 'c06.nodes.node_v12_c06_ex02_m02.completed'],
      rewardSourceId: 'c06_rew_quest_EX-Q02',
      rewardCandidate: cand(null, 'DESIGN-02', '主线一次性奖励待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
    {
      questId: 'EX-Q03',
      candidateId: 'quest_v12_c06_ex_q03',
      name: '万道归源',
      prerequisites: ['quest_complete:EX-Q02'],
      parallelGroup: null,
      targetMapCodes: ['EX-05'],
      storySummary: '进入万道归源殿，重启归源熔炉与三世星盘，将残余黑暗材料转化为诸世秩序资粮，并同时开启过去、现在、未来三条自由调查通道。',
      objectives: [
        { type: 'map_visit', targetId: 'map_v12_c06_ex05_wan_dao_origin_hall', description: '踏入 EX-05 万道归源殿' },
        { type: 'explore_node', targetId: 'node_v12_c06_ex05_m03', description: '修复三世星盘（完成节点「三世星盘」）' },
        { type: 'explore_node', targetId: 'node_v12_c06_ex05_m04', description: '立下诸世盟碑（完成节点「诸世盟碑」）' },
      ],
      productionProofs: ['c06.nodes.node_v12_c06_ex05_m03.completed', 'c06.nodes.node_v12_c06_ex05_m04.completed'],
      rewardSourceId: 'c06_rew_quest_EX-Q03',
      rewardCandidate: cand(null, 'DESIGN-02', '主线一次性奖励待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
    {
      questId: 'EX-Q04',
      candidateId: 'quest_v12_c06_ex_q04',
      name: '过去之棺',
      prerequisites: ['quest_complete:EX-Q03'],
      parallelGroup: 'three_era_parallel',
      targetMapCodes: ['EX-06'],
      storySummary: '逆溯过去·葬世长河，探查病者焚道前的纪元葬灭痕迹，凝聚「过去之棺调查证据」（可与 EX-Q05、EX-Q06 任意顺序并行）。',
      objectives: [
        { type: 'map_visit', targetId: 'map_v12_c06_ex06_past_burial_river', description: '踏入 EX-06 过去·葬世长河' },
        { type: 'explore_node', targetId: 'node_v12_c06_ex06_m04', description: '完成节点「过去之证」' },
      ],
      productionProofs: ['c06.nodes.node_v12_c06_ex06_m04.completed', 'c06.threeEraProofs.past === true'],
      rewardSourceId: 'c06_rew_quest_EX-Q04',
      rewardCandidate: cand(null, 'DESIGN-02', '三世主线一次性奖励待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
    {
      questId: 'EX-Q05',
      candidateId: 'quest_v12_c06_ex_q05',
      name: '现在之棺',
      prerequisites: ['quest_complete:EX-Q03'],
      parallelGroup: 'three_era_parallel',
      targetMapCodes: ['EX-07'],
      storySummary: '进入现在·诸天归寂断层，验证大祭彻底终结后的现实法则稳态，凝聚「现在之棺调查证据」（可与 EX-Q04、EX-Q06 任意顺序并行）。',
      objectives: [
        { type: 'map_visit', targetId: 'map_v12_c06_ex07_present_heavens_silence', description: '踏入 EX-07 现在·诸天归寂' },
        { type: 'explore_node', targetId: 'node_v12_c06_ex07_m04', description: '完成节点「现在之证」' },
      ],
      productionProofs: ['c06.nodes.node_v12_c06_ex07_m04.completed', 'c06.threeEraProofs.present === true'],
      rewardSourceId: 'c06_rew_quest_EX-Q05',
      rewardCandidate: cand(null, 'DESIGN-02', '三世主线一次性奖励待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
    {
      questId: 'EX-Q06',
      candidateId: 'quest_v12_c06_ex_q06',
      name: '未来之棺',
      prerequisites: ['quest_complete:EX-Q03'],
      parallelGroup: 'three_era_parallel',
      targetMapCodes: ['EX-08'],
      storySummary: '步入未来·无始彼岸，穿越多重因果预演，锚定诸世长生愿景并凝聚「未来之棺调查证据」（可与 EX-Q04、EX-Q05 任意顺序并行）。',
      objectives: [
        { type: 'map_visit', targetId: 'map_v12_c06_ex08_future_originless_shore', description: '踏入 EX-08 未来·无始彼岸' },
        { type: 'explore_node', targetId: 'node_v12_c06_ex08_m04', description: '完成节点「未来之证」' },
      ],
      productionProofs: ['c06.nodes.node_v12_c06_ex08_m04.completed', 'c06.threeEraProofs.future === true'],
      rewardSourceId: 'c06_rew_quest_EX-Q06',
      rewardCandidate: cand(null, 'DESIGN-02', '三世主线一次性奖励待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
    {
      questId: 'EX-Q07',
      candidateId: 'quest_v12_c06_ex_q07',
      name: '三世同源',
      prerequisites: ['quest_complete:EX-Q04', 'quest_complete:EX-Q05', 'quest_complete:EX-Q06'],
      parallelGroup: null,
      targetMapCodes: ['EX-05'],
      storySummary: '携过去、现在、未来三份调查证据重返万道归源殿，在三世星盘中拼合三世铜棺的真实源流：它并非新的黑暗灾厄，而是跨越纪元的终极试炼与本源显化。',
      objectives: [
        { type: 'proof_check', targetId: 'c06_three_era_all_proved', description: '核验过去/现在/未来三世调查证据齐备' },
        { type: 'map_visit', targetId: 'map_v12_c06_ex05_wan_dao_origin_hall', description: '在 EX-05 万道归源殿汇聚三世同源印记' },
      ],
      productionProofs: ['c06.threeEraProofs.past && c06.threeEraProofs.present && c06.threeEraProofs.future'],
      rewardSourceId: 'c06_rew_quest_EX-Q07',
      rewardCandidate: cand(null, 'DESIGN-02', '主线一次性奖励待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
    {
      questId: 'EX-Q08',
      candidateId: 'quest_v12_c06_ex_q08',
      name: '终极之门',
      prerequisites: ['quest_complete:EX-Q07'],
      parallelGroup: null,
      targetMapCodes: ['EX-B01'],
      storySummary: '正式开启三世铜棺终极试炼场的完整四档试炼权限（I 档始终保留真结局后直通路径；完成 EX-Q08 并击败前档后依次开放 II~IV 档）。',
      objectives: [
        { type: 'map_visit', targetId: 'map_v12_c06_exb01_copper_coffin_arena', description: '步入 EX-B01 三世铜棺终极试炼场' },
        { type: 'boss_tier_clear', targetId: 'special_boss_copper_coffin_lord:tier_1', description: '完成 I 档「初窥铜棺」试炼以确立完整试炼资格' },
      ],
      productionProofs: ['c06.copperCoffinClears.tier1.count >= 1', 'c06.quests.EX-Q07.completed'],
      rewardSourceId: 'c06_rew_quest_EX-Q08',
      rewardCandidate: cand(null, 'DESIGN-02', '终局主线一次性奖励待校准'),
      requiresNetherworld: false,
      requiresReplayingV12OrPlateau: false,
      status: 'STRUCTURE_FROZEN',
    },
  ];
}

export function buildSideQuests() {
  const specs: Array<[string, string, string, string, string, string]> = [
    ['EX-SQ01', '灰原遗火录', 'EX-01', 'node_v12_c06_ex01_s01', '搜集余烬原边缘尚存生机的古界余火，记录诸世复苏起点。', 'c06.nodes.node_v12_c06_ex01_s01.completed'],
    ['EX-SQ02', '余烬清肃令', 'EX-01', 'c06_mob_ember_wisp', '在诸世余烬原清理一批余烬游魂与黑暗残灵，验证一阶净世效率。', 'codex.monsters.c06_mob_ember_wisp >= 10'],
    ['EX-SQ03', '沉界漂碑考', 'EX-02', 'node_v12_c06_ex02_s01', '打捞并译注万界残墟海中的沉界界碑，不涉古地府前置。', 'c06.nodes.node_v12_c06_ex02_s01.completed'],
    ['EX-SQ04', '残墟镇海志', 'EX-02', 'c06_boss_myriad_burial_spirit', '击败二阶区域首领万界葬灵并归档其破碎法则特征。', 'c06.bossDefeats.c06_boss_myriad_burial_spirit.count >= 1'],
    ['EX-SQ05', '原初微尘考', 'EX-03', 'node_v12_c06_ex03_s02', '采集原初归墟渊中的原初微尘，补全归源殿法则谱系。', 'c06.nodes.node_v12_c06_ex03_s02.completed'],
    ['EX-SQ06', '归墟断兽记', 'EX-03', 'c06_boss_primordial_guixu_beast', '击败三阶区域首领原初归墟兽，验证三阶净化区域认证。', 'c06.bossDefeats.c06_boss_primordial_guixu_beast.count >= 1'],
    ['EX-SQ07', '断穹补天录', 'EX-04', 'node_v12_c06_ex04_s02', '修补万道寂灭天边缘的虚无裂缝，稳固四阶净世场域。', 'c06.nodes.node_v12_c06_ex04_s02.completed'],
    ['EX-SQ08', '万道极境录', 'EX-04', 'c06_boss_myriad_annihilation_avatar', '击败四阶区域首领万道寂灭化身，见证诸世净化极境成就。', 'c06.bossDefeats.c06_boss_myriad_annihilation_avatar.count >= 1'],
    ['EX-SQ09', '归源余材考', 'EX-05', 'node_v12_c06_ex05_s02', '在万道归源殿检验既有零消耗终局材料（不含古地府强制项）的归源转化路径。', 'c06.nodes.node_v12_c06_ex05_s02.completed'],
    ['EX-SQ10', '葬河古碑拓', 'EX-06', 'node_v12_c06_ex06_s01', '拓印过去·葬世长河中的古纪元残碑，补充铜棺背景文献。', 'c06.nodes.node_v12_c06_ex06_s01.completed'],
    ['EX-SQ11', '归寂现世志', 'EX-07', 'node_v12_c06_ex07_s01', '记录大祭平息后诸天万界复苏实录，不阻塞任何主线。', 'c06.nodes.node_v12_c06_ex07_s01.completed'],
    ['EX-SQ12', '彼岸长明灯', 'EX-08', 'node_v12_c06_ex08_s02', '于未来·无始彼岸点亮指引迷途道念的长明灯标。', 'c06.nodes.node_v12_c06_ex08_s02.completed'],
  ];
  return specs.map(([questId, name, mapCode, targetId, story, proof]) => ({
    questId,
    candidateId: `quest_v12_c06_${questId.toLowerCase().replace('-', '_')}`,
    name,
    mapCode,
    prerequisites: [`map_access:${mapCode}`],
    blocksMainQuest: false,
    requiresNetherworld: false,
    storySummary: story,
    objectives: [{ targetId, description: story }],
    productionProofs: [proof],
    rewardSourceId: `c06_rew_side_${questId}`,
    rewardCandidate: cand(null, 'DESIGN-02', '支线一次性本源属性奖励待校准'),
    status: 'STRUCTURE_FROZEN' as const,
  }));
}

export function buildPuzzleBank() {
  const themes: Array<{
    puzzleId: string;
    name: string;
    mapCode: string;
    prepBenefit: string | null;
    stages: Array<{ prompt: string; options: [string, string, string, string]; answerIdx: 0 | 1 | 2 | 3; wrongHint: string; explanation: string }>;
  }> = [
    {
      puzzleId: 'puzzle_v12_c06_01',
      name: '余烬净化阵',
      mapCode: 'EX-01',
      prepBenefit: '对 EX-01 区域首领「余烬聚合体」提供可选战前洞察（非强制门槛）。',
      stages: [
        {
          prompt: '高原四柱崩解后，余烬原中游荡的黑暗物质其本质是什么？',
          options: ['失去主宰的残余黑暗物质与破碎法则', '十大始祖借尸还魂的新躯壳', '高原意识重新苏醒的投影', '古地府轮回阵泄露的鬼雾'],
          answerIdx: 0,
          wrongHint: '十祖已永久寂灭、高原意识已永久锁闭，请重新辨析余烬本质。',
          explanation: '真结局已永久终结十祖并锁闭高原意识，余烬原中的敌影仅为无主残余黑暗物质。',
        },
        {
          prompt: '布设余烬净化阵时，若要避免净世收益因单周期舍入而长期漂移，应采用何种记账方式？',
          options: ['每分钟直接向下取整丢弃余数', '使用整数内部单位与精确余数累计', '改为随机波动发放', '完全跳过离线结算'],
          answerIdx: 1,
          wrongHint: '逐周期舍入会造成长期误差，需保证完整 60 周期精确守恒。',
          explanation: '以整数单位（1 点 = 10 单位）配合整数余数累计，可确保完整 60 周期精确等于目标时薪。',
        },
        {
          prompt: '净化阵眼运转期间，单活动槽规则对玩家同时进行的行为有何约束？',
          options: ['可同时开启挂机、征战与采集', '仅可与探索节点并行', '全局单活动槽互斥，同一时刻仅可执行一项活动', '离线时自动同时结算四种活动'],
          answerIdx: 2,
          wrongHint: '生产引擎严格维持全局单活动槽。',
          explanation: '净世挂机、净世征战、采集与探索共享全局单活动槽，绝不允许并行叠刷。',
        },
        {
          prompt: '完成余烬净化阵后，解锁二阶净世区域的真正前提是？',
          options: ['挂满 7 天一阶净世', '攒满 5 万点本源属性', '穿齐古地府限定装备', '真实击败一阶区域首领余烬聚合体'],
          answerIdx: 3,
          wrongHint: '净化解锁不设固定挂机天数、属性门槛或古地府硬要求。',
          explanation: '二阶净化区域以真实击败一阶区域首领「余烬聚合体」为合法认证门槛。',
        },
      ],
    },
    {
      puzzleId: 'puzzle_v12_c06_02',
      name: '万界残图',
      mapCode: 'EX-02',
      prepBenefit: '对 EX-02 区域首领「万界葬灵」提供破碎法则节奏提示（非强制门槛）。',
      stages: [
        {
          prompt: '万界残墟海中漂浮的破碎界域源自何处？',
          options: ['旧日大祭吞噬后留下的破碎纪元残骸', '新诞生的仙域投影', '高原意识新开辟的战场', '上苍之上主动剥离的试炼场'],
          answerIdx: 0,
          wrongHint: '残墟海承载的是历史大祭遗留的破碎残片。',
          explanation: '大祭终结后，昔日被吞噬的残界失去厄源牵引，化作万界残墟海。',
        },
        {
          prompt: '面对万界葬灵的有限恢复机制，最稳妥的应对思路是？',
          options: ['依赖无限护盾拖延', '识别其恢复次数上限并在窗口期持续压制', '企图用离线挂机直接跳过首领战', '等待十祖复生协助'],
          answerIdx: 1,
          wrongHint: '区域首领均为固定难度且恢复次数有严格上限。',
          explanation: '万界葬灵的恢复受严格次数上限约束，不存在无限回血死循环。',
        },
        {
          prompt: '以下哪项凭证与「二阶净世挂机资格」相互独立，不可混为同一布尔标记？',
          options: ['仅需区域访问标记即可', '仅需图鉴记录即可', '区域访问、区域战斗、净世挂机资格、首领击败记录四者严格分离', '只需一个通关总开关'],
          answerIdx: 2,
          wrongHint: '防伪造设计要求四类状态严格拆分。',
          explanation: '区域访问、区域战斗、净世挂机资格与首领击败记录各自独立存证，防止单旗标伪造。',
        },
        {
          prompt: '净世征战模式与净世挂机模式在离线结算上的核心区别是？',
          options: ['两者离线收益完全相同', '征战模式离线收益更高', '挂机模式不支持离线', '挂机模式在线离线同速，征战模式需通过真实战斗结算，离线不可直接等同在线征战'],
          answerIdx: 3,
          wrongHint: '挂机主打稳定同速，征战主打真实主动战斗高收益。',
          explanation: '净世挂机在线离线同速；净世征战必须经由真实战斗引擎结算，不得将离线直接等同在线征战。',
        },
      ],
    },
    {
      puzzleId: 'puzzle_v12_c06_03',
      name: '原初法则推演',
      mapCode: 'EX-03',
      prepBenefit: '对 EX-03 区域首领「原初归墟兽」提供有限反击触发窗口提示（非强制门槛）。',
      stages: [
        {
          prompt: '原初归墟渊中的「无主法则」为何不会转化为新的十大始祖？',
          options: ['其仅是失序散逸的法则碎片，不具备始祖神魂与高原源脉', '它们尚未吸收足够灵石', '因为玩家尚未突破祭道之上', '因为古地府将其封印'],
          answerIdx: 0,
          wrongHint: '十祖已永久寂灭，无主法则不具备复活前提。',
          explanation: '原初归墟渊中的敌人是无主法则与残质显化，严禁解释为始祖复活。',
        },
        {
          prompt: '原初归墟兽的「伤害压制」与「有限反击」在引擎中必须满足什么约束？',
          options: ['随玩家属性无限动态缩放', '固定难度参数、明确次数上限、不复用十祖世界复生权威', '每次反击必杀玩家', '可在离线状态下自动触发并击败'],
          answerIdx: 1,
          wrongHint: 'CONTENT-06 禁止动态属性缩放与复用十祖复生权威。',
          explanation: '所有净化区域首领均采用固定难度与独立有限状态机。',
        },
        {
          prompt: '在原初归墟渊进行普通怪挂机时，怪物机制设计必须遵守哪项禁令？',
          options: ['必须配置三阶段变身', '必须配置无限护盾', '禁止给普通挂机怪配置无限护盾、无限回血或强制手动机制', '必须要求佩戴冠甲才可破防'],
          answerIdx: 2,
          wrongHint: '普通挂机怪须保证稳定可刷与清晰定位。',
          explanation: '普通与精英挂机怪严禁配置无限护盾、无限回血或必须手动处理的复杂机制。',
        },
        {
          prompt: '推进至三阶净世区域时，玩家境界应保持在何种状态？',
          options: ['自动突破为祭道之上', '退回准仙帝重修', '解锁新境界「超脱境」', '保持祭道境深层，不新增祭道之上玩家境界'],
          answerIdx: 3,
          wrongHint: 'WP-D01 明确规定不得新增祭道之上玩家境界。',
          explanation: '整个 CONTENT-06 期间玩家始终保持祭道境深层，成长依托本源塑道与终局装备体系。',
        },
      ],
    },
    {
      puzzleId: 'puzzle_v12_c06_04',
      name: '万道归源阵',
      mapCode: 'EX-05',
      prepBenefit: '激活万道归源殿材料图谱导览（不改变冻结兑换约束）。',
      stages: [
        {
          prompt: '万道归源材料兑换系统必须严格守住哪条数值防线？',
          options: ['不消耗永久道痕、不修改 150 上限与 L2 199 需求、不引入材料循环套利', '允许用永久道痕兑换铜棺印记', '将道痕上限提升至 500', '强制消耗古地府材料解锁主线'],
          answerIdx: 0,
          wrongHint: '永久道痕权威与既有 L2 需求均属于不可触碰的冻结边界。',
          explanation: '万道归源严禁消耗永久道痕、严禁改写 150/199 冻结值、严禁材料循环套利。',
        },
        {
          prompt: '关于既有材料 `item_v12_netherworld_broken_seal`（轮回破妄印），在生产数据核对中发现的关键特性是？',
          options: ['可无限堆叠且为全主线必需', '为不可堆叠（stackable: false）古地府产出物，绝对不得强制参与主线', '在生产数据中尚未定义', '可直接转化为本源属性点'],
          answerIdx: 1,
          wrongHint: '请回忆生产 ITEMS 核对结果与古地府非强制原则。',
          explanation: '轮回破妄印在生产中为不可堆叠道具，仅可作为可选非主线收藏/扩展用途，绝不可阻塞主线。',
        },
        {
          prompt: '本源塑道永久属性在 CONTENT-06 中的唯一权威地位意味着什么？',
          options: ['再新增一套「超脱属性点」货币', '开放免费无限洗点', '复用既有本源塑道作为唯一永久属性权威，不新增第二套永久属性货币，保持无免费洗点', '将所有历史铜钱按比例追溯折算为本源属性'],
          answerIdx: 2,
          wrongHint: 'WP-D15 明确规定单一永久属性权威与无免费洗点。',
          explanation: 'CONTENT-06 所有长期属性成长统一汇入本源塑道体系，不新增第二套永久属性货币。',
        },
        {
          prompt: '万道归源配方的具体材料兑换比例应在哪个阶段正式冻结？',
          options: ['在 AUDIT-01 中直接冻结', '在 DESIGN-01 中直接冻结', '写入生产后再补文档', '在 DESIGN-01 仅保留候选标记，留待 DESIGN-03 校准并冻结'],
          answerIdx: 3,
          wrongHint: 'DESIGN-01 严禁自行冻结材料兑换比例。',
          explanation: '所有具体兑换比例在 DESIGN-01 均标记为 CANDIDATE_NOT_FROZEN，留待 DESIGN-03 统一校准。',
        },
      ],
    },
    {
      puzzleId: 'puzzle_v12_c06_05',
      name: '过去之棺印记',
      mapCode: 'EX-06',
      prepBenefit: '为铜棺试炼「过去之棺」阶段提供古老法则护盾机制解读（非强制门槛）。',
      stages: [
        {
          prompt: '过去·葬世长河、现在·诸天归寂、未来·无始彼岸三张调查地图的探索顺序规则是？',
          options: ['三张地图完全允许自由顺序并行调查', '必须严格按 EX-06 -> EX-07 -> EX-08 顺序', '必须先通古地府再解锁 EX-06', '每天仅限进入其中一张'],
          answerIdx: 0,
          wrongHint: 'WP-D02 与 WP-D04 均明确三世调查允许自由并行。',
          explanation: 'EX-06/EX-07/EX-08 及其对应主线 EX-Q04/EX-Q05/EX-Q06 均允许自由顺序并行完成。',
        },
        {
          prompt: '三世铜棺「过去之棺」阶段的核心机制候选组合是？',
          options: ['无限复活与永久无敌', '古老法则护盾与有限恢复', '全屏即死与装备损毁', '强制切换为离线结算'],
          answerIdx: 1,
          wrongHint: '对应 WP-D12 对过去之棺的机制定义。',
          explanation: '过去之棺以古老法则护盾与有限恢复为核心机制，均受次数上限约束。',
        },
        {
          prompt: '终极装备「过去道冠」在生产装备槽位中对应哪一槽位？',
          options: ['weapon', 'top', 'helmet', 'shoes'],
          answerIdx: 2,
          wrongHint: '请核对 EquipmentSlot 枚举。',
          explanation: '过去道冠精确对应生产 `helmet` 槽位。',
        },
        {
          prompt: '三世铜棺之主在世界观中的真实定位是？',
          options: ['第十一位诡异始祖', '高原意识的新化身', '大祭幕后的最终反派', '不同程度的本源显化与终极试炼'],
          answerIdx: 3,
          wrongHint: 'WP-D01 明确禁止将铜棺之主解释为始祖或高原复活。',
          explanation: '三世铜棺挑战定位为跨越三世的本源显化与终极试炼。',
        },
      ],
    },
    {
      puzzleId: 'puzzle_v12_c06_06',
      name: '现在之棺印记',
      mapCode: 'EX-07',
      prepBenefit: '为铜棺试炼「现在之棺」阶段提供周期重击节奏提示（非强制门槛）。',
      stages: [
        {
          prompt: '三世铜棺「现在之棺」阶段的核心机制候选组合是？',
          options: ['现实法则压制与周期重击', '无限护盾与隐身', '随机清除存档', '十祖轮番登场'],
          answerIdx: 0,
          wrongHint: '对应 WP-D12 对现在之棺的机制定义。',
          explanation: '现在之棺以现实法则压制与周期重击为核心考验。',
        },
        {
          prompt: '关于真结局后的坏结局存档，权限系统必须坚持什么原则？',
          options: ['允许坏结局直接进入 EX-01', '严格保持坏结局只读，仅合法真结局可进入 CONTENT-06', '允许用铜钱将坏结局转为真结局', '自动覆盖为真结局'],
          answerIdx: 1,
          wrongHint: '合法真结局是唯一全局入口前置，坏结局始终只读。',
          explanation: '坏结局永久保持只读隔离，严禁绕过真结局进入 CONTENT-06。',
        },
        {
          prompt: '终极装备「现在道衣」对应生产中哪一装备槽位，且最高强化上限为？',
          options: ['cloak 槽位，最高 +30', 'belt 槽位，最高 +25', 'top 槽位，纳入合法 +0~+20 强化且不新增 +21', 'gloves 槽位，不可强化'],
          answerIdx: 2,
          wrongHint: 'WP-D13 明确不新增 +21 以上强化。',
          explanation: '现在道衣对应 `top` 槽位，严格纳入既有 +0~+20 强化体系。',
        },
        {
          prompt: '关于四项历史第十二卷成就（2.95 亿铜钱 + 510 普通属性点），正确的处理方式是？',
          options: ['直接作废不再发放', '折算为本源属性点发放', '每次重登重复发放', '依据真实达成证据幂等补发原承诺奖励，绝不重复发放且不追溯转本源属性'],
          answerIdx: 3,
          wrongHint: 'WP-D14 要求保留原奖励承诺并幂等补发。',
          explanation: '四项历史成就须按真实证据幂等补发原 2.95 亿铜钱与 510 普通属性点。',
        },
      ],
    },
    {
      puzzleId: 'puzzle_v12_c06_07',
      name: '未来之棺印记',
      mapCode: 'EX-08',
      prepBenefit: '为铜棺试炼「未来之棺」阶段提供未来预演与有限反击提示（非强制门槛）。',
      stages: [
        {
          prompt: '三世铜棺「未来之棺」阶段的核心机制候选组合是？',
          options: ['未来预演与有限反击', '永久沉默玩家技能', '无限召唤残余小怪', '强制扣除装备强化等级'],
          answerIdx: 0,
          wrongHint: '对应 WP-D12 对未来之棺的机制定义。',
          explanation: '未来之棺围绕未来预演与有限反击展开阶段博弈。',
        },
        {
          prompt: '真结局纪念称号「诸世长明」与纪念道具「万古终祭·寂灭之证」的属性定位是？',
          options: ['提供 +50% 全属性加成', '严格零属性纯纪念奖励', '提供额外铜棺印记掉落翻倍', '可突破抗蚀 0.85 上限'],
          answerIdx: 1,
          wrongHint: 'WP-D14 明确纪念奖励零属性。',
          explanation: '纪念称号与纪念道具均为零属性荣誉收藏，不破坏数值平衡。',
        },
        {
          prompt: '关于 7 枚既有超脱丹药 `pill_beyond_*`，其设计基线必须遵守哪项约束？',
          options: ['删除旧 ID 重做新丹药', '直接叠加放大本源塑道后置属性', '保留原 7 个生产 ID，以原每枚 +1% 为校准基线，且不得放大后置本源塑道属性', '允许无限叠加突破数值上限'],
          answerIdx: 2,
          wrongHint: '核对 WP-D13 与生产 Step 12 结算边界。',
          explanation: '7 类 `pill_beyond_*` 保留原 ID 与 +1% 基线，具体最终数值留待 DESIGN-03/04 校准。',
        },
        {
          prompt: '终极装备「未来道靴」与既有装备强化系统的关系是？',
          options: ['绑定独立强化石并开放至 +25', '无法强化', '强制消耗古地府材料强化', '对应 shoes 槽位，纳入合法 +0~+20 强化体系且不放大本源塑道后置属性'],
          answerIdx: 3,
          wrongHint: '全部六件终极装备统一纳入 +0~+20 合法强化。',
          explanation: '未来道靴对应 `shoes` 槽位，沿用合法 +0~+20 强化与隔离边界。',
        },
      ],
    },
    {
      puzzleId: 'puzzle_v12_c06_08',
      name: '三世同源推演',
      mapCode: 'EX-05',
      prepBenefit: '为铜棺四档「三世归一」提供阶段交替说明（全机关满完成绝非终极挑战硬门槛）。',
      stages: [
        {
          prompt: '三世铜棺四档挑战 I / II / III / IV 各自包含的阶段数量分别是？',
          options: ['I 档 1 阶段、II 档 2 阶段、III 档 3 阶段、IV 档 4 阶段，每档均覆盖 100%~0% 生命区间', '四档全部均为 4 阶段', 'I 档无阶段、IV 档 8 阶段', '随机抽取阶段数'],
          answerIdx: 0,
          wrongHint: 'WP-D12 明确四档对应 1/2/3/4 阶段且覆盖完整血量区间。',
          explanation: '四档挑战由浅入深分别呈现 1、2、3、4 阶段，且每一档都完整覆盖 100%~0% 生命区间。',
        },
        {
          prompt: '关于 I 档「初窥铜棺」的进入权限，以下哪项设计是正确的？',
          options: ['必须先刷满 8 套机关全部 32 阶段', '保留真结局后直接尝试路径，兼容旧档已解锁入口', '必须先完成 30 天挂机任务', '必须穿戴三世铜棺才可进入'],
          answerIdx: 1,
          wrongHint: 'I 档必须保留真结局后直通尝试路径。',
          explanation: '挑战 I 保留合法真结局后直接尝试路径，不设机关满完成或固定天数门槛。',
        },
        {
          prompt: '既有生产 Boss ID `special_boss_copper_coffin_lord` 与装备 ID `eq_mod_three_era_copper_coffin` 应如何处理？',
          options: ['全部废弃删除并替换新 ID', '仅保留 Boss ID，删除旧装备 ID', '双双优先保留作为正式生产身份，并对旧档实例与四档难度做平滑兼容', '将旧装备自动销毁'],
          answerIdx: 2,
          wrongHint: 'WP-D11 与 WP-D13 明确优先保留既有生产 ID 并做好旧档兼容。',
          explanation: '保留既有生产 ID 可最大限度确保 Schema 9 旧档、图鉴、背包与前置标记无缝过渡。',
        },
        {
          prompt: '对于「三世铜棺」的获取路线，DESIGN-01 确立的原则是什么？',
          options: ['仅保留 2% 无保底纯随机掉落', '仅保留兑换取消掉落', '通过付费或抽奖获取', '保留随机掉落与确定性印记兑换（初始候选 60 枚）双路线，具体数值留待 DESIGN-03/04 冻结'],
          answerIdx: 3,
          wrongHint: 'WP-D13 明确双路线获取且兑换成本暂为候选。',
          explanation: '双路线获取兼顾惊喜掉落与长期确定性保底，彻底消除无保底极端非酋体验。',
        },
      ],
    },
  ];
  return themes.map((t) => ({
    puzzleId: t.puzzleId,
    name: t.name,
    mapCode: t.mapCode,
    requiredForUltimateChallenge: false,
    prepBenefit: t.prepBenefit,
    stageCount: t.stages.length,
    rewardSourceId: `c06_rew_${t.puzzleId}`,
    rewardCandidate: cand(null, 'DESIGN-02', '机关完成一次性奖励待校准'),
    stages: t.stages.map((st, idx) => ({
      stageIndex: idx + 1,
      stageId: `${t.puzzleId}_s${idx + 1}`,
      prompt: st.prompt,
      options: st.options,
      correctOptionIndex: st.answerIdx,
      correctOptionLetter: (['A', 'B', 'C', 'D'] as const)[st.answerIdx],
      wrongFeedback: st.wrongHint,
      knowledgeExplanation: st.explanation,
    })),
    status: 'STRUCTURE_FROZEN' as const,
  }));
}

export function buildResidualMonsters() {
  const raw: Array<[string, string, string, 'normal' | 'elite', string, string, string[]]> = [
    // EX-01
    ['c06_mob_ember_wisp', '余烬游魂', 'EX-01', 'normal', '一阶速刷常规残余体', '低防轻击，无护盾无回血，适配稳态挂机与征战节奏', ['mat_v12_c06_purification_essence', 'mat_v12_dao_trace_residue']],
    ['c06_mob_dark_remnant_spirit', '黑暗残灵', 'EX-01', 'normal', '一阶均衡残余体', '稳定攻防，周期性轻微厄气波动（受 0.85 抗蚀保护），无复杂手动机制', ['mat_v12_c06_purification_essence']],
    ['c06_mob_shattered_acolyte', '破碎祭徒', 'EX-01', 'normal', '一阶偏攻残余体', '攻速略高、血量适中，检验一阶常规续航', ['mat_v12_c06_purification_essence', 'mat_jidao_ash']],
    ['c06_elite_origin_devourer_shade', '噬源魔影', 'EX-01', 'elite', '一阶精英残余体', '有限次微弱护盾（候选 1 次）与高额精华掉落，无无限回血', ['mat_v12_c06_purification_essence', 'mat_jidao_ash']],
    // EX-02
    ['c06_mob_era_wreckage', '纪元残骸', 'EX-02', 'normal', '二阶厚甲残余体', '偏防型常规残骸，检验破甲与持续输出', ['mat_v12_c06_purification_essence', 'mat_v12_c06_era_origin_shard']],
    ['c06_mob_myriad_corroder', '万界蚀灵', 'EX-02', 'normal', '二阶速攻残余体', '高频轻击，无无限回血或强制手动机制', ['mat_v12_c06_era_origin_shard']],
    ['c06_mob_severed_realm_general', '断界魔将', 'EX-02', 'elite', '二阶偏攻精英', '每若干回合触发一次可控重击，无无限护盾', ['mat_v12_c06_era_origin_shard', 'mat_jidao_ash']],
    ['c06_elite_sunken_dao_shadow', '沉沦道影', 'EX-02', 'elite', '二阶均衡精英', '有限次法则减伤窗口（有严格时长与次数上限）', ['mat_v12_c06_era_origin_shard', 'mat_v12_c06_purification_essence']],
    // EX-03
    ['c06_mob_primordial_remnant_mass', '原初残质', 'EX-03', 'normal', '三阶均衡残质', '高血量稳态常规怪，无无限护盾/回血', ['mat_v12_c06_primordial_law_crystal']],
    ['c06_mob_guixu_devourer', '归墟噬灵', 'EX-03', 'normal', '三阶偏攻残质', '附带有限穿甲系数，检验三阶防御基准', ['mat_v12_c06_primordial_law_crystal', 'mat_v12_c06_era_origin_shard']],
    ['c06_mob_ownerless_law', '无主法则', 'EX-03', 'elite', '三阶法则精英', '单次有限法则反射（有次数与比例上限），非强制手动机制', ['mat_v12_c06_primordial_law_crystal', 'mat_beyond_jidao_spark']],
    ['c06_elite_chaos_dao_husk', '混沌道骸', 'EX-03', 'elite', '三阶厚甲精英', '高防稳态精英，掉落较高比例原初法则结晶', ['mat_v12_c06_primordial_law_crystal', 'mat_v12_c06_wan_dao_crystal']],
    // EX-04
    ['c06_mob_myriad_dao_echo', '万道残响', 'EX-04', 'normal', '四阶常规法则体', '高阶稳态挂机怪，无无限护盾/回血/强制手动机制', ['mat_v12_c06_wan_dao_crystal']],
    ['c06_mob_annihilation_law_spirit', '寂灭法灵', 'EX-04', 'normal', '四阶偏攻法则体', '周期常规法击，检验四阶防御与生命阈值', ['mat_v12_c06_wan_dao_crystal', 'mat_v12_c06_primordial_law_crystal']],
    ['c06_mob_disordered_origin', '无序本源', 'EX-04', 'elite', '四阶高强度精英', '有限次法则护盾（候选上限 2 次）与高额归源晶掉落', ['mat_v12_c06_wan_dao_crystal', 'mat_beyond_jidao_spark']],
    ['c06_elite_terminus_dao_shadow', '终焉道影', 'EX-04', 'elite', '四阶巅峰精英', '单次可控爆发与有限反击窗口，作为四阶征战高收益目标', ['mat_v12_c06_wan_dao_crystal', 'mat_v12_c06_purification_essence']],
  ];

  const mapIdByCode: Record<string, string> = {
    'EX-01': 'map_v12_c06_ex01_ember_plains',
    'EX-02': 'map_v12_c06_ex02_ruined_realms_sea',
    'EX-03': 'map_v12_c06_ex03_primordial_abyss',
    'EX-04': 'map_v12_c06_ex04_myriad_annihilation_sky',
  };

  return raw.map(([monsterId, name, mapCode, tier, combatRole, mechanismCandidate, materialDropCategories]) => ({
    monsterId,
    name,
    mapCode,
    mapId: mapIdByCode[mapCode],
    monsterCategory: tier,
    loreOrigin: '残余黑暗物质 / 破碎法则 / 无主本源显化（绝非十祖或高原意识复活）',
    combatRole,
    mechanismCandidate,
    hasInfiniteShield: false,
    hasInfiniteHeal: false,
    requiresManualMechanic: false,
    materialDropCategories,
    attributeRewardSourceId: `c06_rew_kill_${monsterId}`,
    onlineOfflineApplicability: {
      onlineCombatBattle: true,
      offlineDirectCombatEquivalent: false,
      purificationIdlePoolEligible: true,
      note: '在线净世征战通过真实战斗逐次结算；离线收益仅走净世挂机 60s 聚合周期，不将离线直接等同在线征战。',
    },
    statsCandidate: {
      hp: cand(null, 'DESIGN-02', '三围数值留待 DESIGN-02 真实引擎校准'),
      atk: cand(null, 'DESIGN-02'),
      def: cand(null, 'DESIGN-02'),
      respawnSec: cand(tier === 'elite' ? 15 : 1.5, 'DESIGN-02'),
      pointsPerKill: cand(null, 'DESIGN-02'),
    },
    status: 'STRUCTURE_FROZEN' as const,
  }));
}

export function buildPurificationBosses() {
  return [
    {
      bossId: 'c06_boss_ember_aggregate',
      name: '余烬聚合体',
      mapCode: 'EX-01',
      mapId: 'map_v12_c06_ex01_ember_plains',
      purificationTier: 1,
      unlocksNextTier: 2,
      reusesTenAncestorsAuthority: false,
      dynamicStatScaling: false,
      loreOrigin: '诸世余烬原残余黑暗灰烬自发聚成的无主厄体，绝非始祖复活。',
      stateMachine: {
        machineId: 'sm_c06_boss_ember_aggregate',
        phases: [
          { phase: 1, hpRangePct: [100, 50], label: '余烬凝壳', activeMechanisms: ['finite_ember_shield', 'periodic_erosion'] },
          { phase: 2, hpRangePct: [50, 0], label: '残灰溃散', activeMechanisms: ['finite_ember_shield', 'periodic_erosion_intensified'] },
        ],
        mechanisms: [
          {
            id: 'finite_ember_shield',
            name: '有限护盾',
            triggerCondition: '血量首次降至 70% 与 35% 时触发',
            maxTriggersPerFight: 2,
            shieldRatioCandidate: cand(0.12, 'DESIGN-02', '护盾占最大生命比例候选'),
            durationSecCandidate: cand(12, 'DESIGN-02'),
          },
          {
            id: 'periodic_erosion',
            name: '周期侵蚀',
            triggerCondition: '每 15 秒施加一次可控余烬侵蚀脉冲（受 0.85 抗蚀总上限保护）',
            maxTriggersPerFight: 20,
            erosionMagnitudeCandidate: cand(null, 'DESIGN-02'),
          },
        ],
        recoveryRule: '撤退或战败后首领状态机完整重置，不保留跨场残余护盾，不扣除玩家永久属性或强化等级。',
        retryRule: '随时可重新发起挑战，无冷却锁死，不消耗不可逆门票。',
      },
      rewardProofKey: 'c06.bossDefeats.c06_boss_ember_aggregate',
      rewardSourceId: 'c06_rew_boss_c06_boss_ember_aggregate',
      statsCandidate: { hp: cand(null, 'DESIGN-02'), atk: cand(null, 'DESIGN-02'), def: cand(null, 'DESIGN-02') },
      status: 'STRUCTURE_FROZEN' as const,
    },
    {
      bossId: 'c06_boss_myriad_burial_spirit',
      name: '万界葬灵',
      mapCode: 'EX-02',
      mapId: 'map_v12_c06_ex02_ruined_realms_sea',
      purificationTier: 2,
      unlocksNextTier: 3,
      reusesTenAncestorsAuthority: false,
      dynamicStatScaling: false,
      loreOrigin: '万界残墟海破碎纪元执念与无主残法凝聚而成的海眼葬灵。',
      stateMachine: {
        machineId: 'sm_c06_boss_myriad_burial_spirit',
        phases: [
          { phase: 1, hpRangePct: [100, 60], label: '残界漂流', activeMechanisms: ['shattered_law_shift'] },
          { phase: 2, hpRangePct: [60, 0], label: '葬海回流', activeMechanisms: ['shattered_law_shift', 'finite_burial_heal'] },
        ],
        mechanisms: [
          {
            id: 'shattered_law_shift',
            name: '破碎法则',
            triggerCondition: '每 18 秒在「断界破防」与「残壳减伤」间交替 6 秒',
            maxTriggersPerFight: 15,
            modifierCandidate: cand(0.18, 'DESIGN-02'),
          },
          {
            id: 'finite_burial_heal',
            name: '有限恢复',
            triggerCondition: '血量首次降至 55% 与 25% 时各触发一次残界回流回复',
            maxTriggersPerFight: 2,
            healPctCandidate: cand(0.08, 'DESIGN-02', '单次回复上限候选，严格封顶 2 次'),
          },
        ],
        recoveryRule: '撤退或战败后重置阶段与恢复计数。',
        retryRule: '无门票损耗，支持直接重试。',
      },
      rewardProofKey: 'c06.bossDefeats.c06_boss_myriad_burial_spirit',
      rewardSourceId: 'c06_rew_boss_c06_boss_myriad_burial_spirit',
      statsCandidate: { hp: cand(null, 'DESIGN-02'), atk: cand(null, 'DESIGN-02'), def: cand(null, 'DESIGN-02') },
      status: 'STRUCTURE_FROZEN' as const,
    },
    {
      bossId: 'c06_boss_primordial_guixu_beast',
      name: '原初归墟兽',
      mapCode: 'EX-03',
      mapId: 'map_v12_c06_ex03_primordial_abyss',
      purificationTier: 3,
      unlocksNextTier: 4,
      reusesTenAncestorsAuthority: false,
      dynamicStatScaling: false,
      loreOrigin: '原初归墟渊失序残质吞并无主法则后显化的混沌巨兽。',
      stateMachine: {
        machineId: 'sm_c06_boss_primordial_guixu_beast',
        phases: [
          { phase: 1, hpRangePct: [100, 65], label: '渊压初临', activeMechanisms: ['damage_suppression'] },
          { phase: 2, hpRangePct: [65, 30], label: '归墟反震', activeMechanisms: ['damage_suppression', 'finite_counter_pulse'] },
          { phase: 3, hpRangePct: [30, 0], label: '残质狂潮', activeMechanisms: ['finite_counter_pulse'] },
        ],
        mechanisms: [
          {
            id: 'damage_suppression',
            name: '伤害压制',
            triggerCondition: '血量 80%/50% 时开启短暂归墟压制窗，降低外来伤害比例',
            maxTriggersPerFight: 3,
            suppressionPctCandidate: cand(0.25, 'DESIGN-02'),
            durationSecCandidate: cand(8, 'DESIGN-02'),
          },
          {
            id: 'finite_counter_pulse',
            name: '有限反击',
            triggerCondition: '每承受一定连击后触发一次可控反击（有严格冷却与总次数上限）',
            maxTriggersPerFight: 6,
            counterMultiplierCandidate: cand(0.65, 'DESIGN-02'),
          },
        ],
        recoveryRule: '撤退或战败完整清空反击与压制计数。',
        retryRule: '无限制重试。',
      },
      rewardProofKey: 'c06.bossDefeats.c06_boss_primordial_guixu_beast',
      rewardSourceId: 'c06_rew_boss_c06_boss_primordial_guixu_beast',
      statsCandidate: { hp: cand(null, 'DESIGN-02'), atk: cand(null, 'DESIGN-02'), def: cand(null, 'DESIGN-02') },
      status: 'STRUCTURE_FROZEN' as const,
    },
    {
      bossId: 'c06_boss_myriad_annihilation_avatar',
      name: '万道寂灭化身',
      mapCode: 'EX-04',
      mapId: 'map_v12_c06_ex04_myriad_annihilation_sky',
      purificationTier: 4,
      unlocksNextTier: null,
      grantsApexAchievementId: 'ach_v12_c06_04_purification_apex',
      reusesTenAncestorsAuthority: false,
      dynamicStatScaling: false,
      loreOrigin: '万道寂灭天全部残余寂灭法则交汇而成的无主终极化身，击败后授予净化极境成就。',
      stateMachine: {
        machineId: 'sm_c06_boss_myriad_annihilation_avatar',
        phases: [
          { phase: 1, hpRangePct: [100, 70], label: '初寂·法则凝壁', activeMechanisms: ['three_phase_law_shift_shield'] },
          { phase: 2, hpRangePct: [70, 35], label: '中寂·万道反演', activeMechanisms: ['three_phase_law_shift_suppress', 'finite_reformation'] },
          { phase: 3, hpRangePct: [35, 0], label: '终寂·残响归零', activeMechanisms: ['three_phase_law_shift_burst'] },
        ],
        mechanisms: [
          {
            id: 'three_phase_law_shift',
            name: '三阶段法则变化',
            triggerCondition: '随 70% / 35% 血量阈值切换攻防节奏与有限护盾/压制特性',
            maxTriggersPerFight: 3,
            phaseThresholdPctCandidate: [70, 35],
          },
          {
            id: 'finite_reformation',
            name: '有限重聚',
            triggerCondition: '二阶段血量跌破 40% 时触发一次有限法则重聚（护盾 + 少量回复），全场至多 1 次',
            maxTriggersPerFight: 1,
            healPctCandidate: cand(0.1, 'DESIGN-02'),
            shieldPctCandidate: cand(0.15, 'DESIGN-02'),
          },
        ],
        recoveryRule: '撤退或战败完整重置三阶段状态与重聚次数。',
        retryRule: '无限制重试。',
      },
      rewardProofKey: 'c06.bossDefeats.c06_boss_myriad_annihilation_avatar',
      rewardSourceId: 'c06_rew_boss_c06_boss_myriad_annihilation_avatar',
      statsCandidate: { hp: cand(null, 'DESIGN-02'), atk: cand(null, 'DESIGN-02'), def: cand(null, 'DESIGN-02') },
      status: 'STRUCTURE_FROZEN' as const,
    },
  ];
}
