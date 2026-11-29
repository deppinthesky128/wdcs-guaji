import { ITEMS } from '../data/items';
import { MAPS, MONSTERS, NPCS } from '../data/maps';
import { getRealmByIndex } from '../data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from '../data/skills';
import { QUESTS, TECHNIQUES } from '../data/techniques';
import {
  CraftingRecipe,
  GameState,
  GatheringAction,
  ItemDefinition,
  MapDefinition,
  ModPackId,
  MonsterDefinition,
  NpcDefinition,
  QuestDefinition,
  RealmDefinition,
  TechniqueDefinition,
} from '../types';

export interface ModPackDefinition {
  id: ModPackId;
  name: string;
  version: string;
  minBaseGameVersion: string;
  saveSchemaVersion: number;
  entryModule: string;
  dependencies: string[];
  loadOrder: number;
  author: string;
  badge: string;
  summary: string;
  highlights: string[];
  changelog: string;
  compatibilityNote: string;
}

export const MOD_PACKS: Record<ModPackId, ModPackDefinition> = {
  perfect_zhetian: {
    id: 'perfect_zhetian',
    name: '《完美世界 × 遮天》纪元古史扩展包',
    version: '10.0.0',
    minBaseGameVersion: '2.0.0',
    saveSchemaVersion: 8,
    entryModule: 'perfect-world-zhetian',
    dependencies: [],
    loadOrder: 100,
    author: '官方联动扩展 Mod',
    badge: '十卷史诗联动',
    summary:
      '为《武道长生录》注入独立双纪元世界观：第一至九卷完整保留，并新增第十卷《堤坝彼岸·终极古地》（七步跨越界海堤坝与稳定双向锚点、堤坝彼岸5图+古代尸骸带5处遗迹、黑暗之地4图+6级独立密度法则、深层4座接引古殿群修复、终极古地5层推演[第4–5层严禁普通刷怪]、原始真解终极篇五阶参悟、黑暗本源六分支纯防护研究、尸骸仙帝六阶渐进揭秘[真身永不可挑战]、六则仙帝级历史回响与上苍通道远眺封印）。',
    highlights: [
      '第十卷【堤坝彼岸·终极古地】：跨越堤坝七步仪式、堤坝彼岸 5 图、黑暗之地 4 图、终极古地 4 图（共 13 独立地图），与第九卷完整隔离且支持锚点反复安全往返',
      '【三大独立法则域与非普通刷怪区】：古代尸骸带（未知强者规则、0 完整仙王器）、黑暗之地六档独立密度与防无限刷侵蚀上限、终极古地第 4–5 层零普通挂机怪，纯以调查推演与历史回响推进',
      '【原始真解与黑暗本源研究】：原始真解终极篇五阶参悟（不占主动技能栏，458 门天赋严守永久纯被动）、六分支黑暗本源研究严守绝不赋予仙帝级黑暗力量',
      '【尸骸仙帝六阶渐进揭秘与上苍封印】：1–4 阶身份遮罩 → 5 阶确认名号 → 6 阶揭晓黑血自斩悲剧；尸骸仙帝真身 100% 不可挑战、玩家绝不替代石昊终极之战、上苍之上 100% 严格封印',
      '【独立 Mod 存档分桶 Schema v8 与无损热切换】：完整无损迁移 1–9 卷存档与 WDCS1 加密，旧系统（999 级采集/烹饪/锻造/炼器/炼丹）全面反哺第十卷',
    ],
    changelog:
      'v10.0.0：新增第十卷《堤坝彼岸·终极古地》（13 图、16 物、30 怪、6 营地 NPC、七步跨堤仪式、5 古代尸骸带、6 黑暗之地法则、4 深层接引古殿、5 层终极古地、原始真解终极篇 5 阶、黑暗本源 6 分支、尸骸仙帝 6 阶揭秘与 6 则帝级历史回响、上苍通道远眺封印），存档分桶无损升级至 Schema v8。',
    compatibilityNote:
      '支持随时热切换，基础存档与 Mod 存档完全分离存储；关闭后自动回退纯净原版并排除全部终极古地模块与加成，再次启用即可 100% 恢复十卷全部进度。',
  },
};

export const MOD_PACK_LIST: ModPackDefinition[] = Object.values(MOD_PACKS);

export function createDefaultEnabledMods(): Record<ModPackId, boolean> {
  return {
    perfect_zhetian: false,
  };
}

export function isModEnabled(state: GameState, modId: ModPackId): boolean {
  return Boolean(state.settings?.enabledMods?.[modId]);
}

// ===== Perfect World × Shrouding the Heavens Overlay Maps =====
const PERFECT_ZHETIAN_MAP_OVERRIDES: Record<
  string,
  Pick<MapDefinition, 'name' | 'description' | 'flavorText' | 'specialResources'>
> = {
  great_wilderness: {
    name: '大荒·石村外围',
    description: '茫茫十万大山深处，太古遗种咆哮林莽，唯有一座焦黑古柳守护的偏远石村静立荒原。',
    flavorText: '偶见石村少年赤手搏蛟，焦黑柳枝在暮色中洒落丝丝难以言喻的古老生命光雨。',
    specialResources: ['太古遗种真血', '太古凶兽骨', '赤血宝药', '荒古残碑线索'],
  },
  baiduan_mountain: {
    name: '百断山·太古秘境',
    description: '下界八域开启的太古小世界，断峰林立、古殿尘封，蕴藏珍稀宝药、双阶古阵与通往北海的线索。',
    flavorText: '断山古碑上铭刻着太古凶兽真纹，更有下界年轻至尊在此争夺机缘。',
    specialResources: ['九天仙金', '不死药碎叶', '北海古图残卷', '双阶古阵试炼'],
  },
  three_thousand_provinces: {
    name: '三千道州·仙古遗迹',
    description: '广袤无垠的上界三千州，天神书院与诸多上古道统并立，仙古纪元废墟埋藏惊天古史。',
    flavorText: '踏入三千道州方知下界不过沧海一粟；残破战场上隐约回荡着仙古纪元末年的悲歌。',
    specialResources: ['仙古纪元精粹', '大乘悟道丹', '九霄渡劫丹', '大罗仙金剑胎'],
  },
  imperial_pass: {
    name: '九天十地·帝关边荒',
    description: '横亘九天十地与异域之间的铁血雄关，城墙沾染万古真仙血，不朽之王的阴影笼罩苍穹。',
    flavorText: '边荒古战鼓未息，城外异域大军压境；境界未至者仅远观不朽之王虚影便神魂震颤。',
    specialResources: ['异域王血结晶', '长生真仙丹', '不朽金仙丹', '安澜历史投影'],
  },
  zhetian_forbidden_zones: {
    name: '遮天纪元·紫山与荒古禁地',
    description: '跨越时空裂隙踏入北斗星域，紫山钟鸣悠远，荒古禁地九山拱卫深渊，七大生命禁区虎视眈眈。',
    flavorText: '青铜古棺横渡星海而来，荒古深渊中隐现似哭似笑的鬼脸面具，尘封的大帝古史缓缓掀开一角。',
    specialResources: ['不死药碎叶', '界海本源道晶', '无始传承线索', '狠人古史伏笔'],
  },
  sea_of_realms: {
    name: '仙域与界海终极古地',
    description: '每一朵浪花都是一方残破世界！横渡无边界海，直抵黑暗源头与终极古地，直面仙王、准仙帝与仙帝投影。',
    flavorText: '堤坝上留有一行孤独而坚定的脚印，直指界海彼岸的终极黑暗与上苍之上。',
    specialResources: ['界海本源道晶', '万古仙王丹', '准仙帝道丹', '映照诸天仙帝丹'],
  },
};

const PERFECT_ZHETIAN_MONSTER_OVERRIDES: Record<
  string,
  Pick<MonsterDefinition, 'name' | 'title' | 'description'>
> = {
  wilderness_azure_roc: {
    name: '太古遗种·青鳞鹰',
    description: '身具太古神禽血脉的青鳞巨鹰，翅羽如铁，盘旋于大荒山脉。',
  },
  void_spirit_sovereign: {
    name: '裂空魔禽',
    title: '大荒区域首领·化神试炼',
    description: '大荒深处称霸一方的纯血遗种魔禽，双翼振动间可撕裂山岳。',
  },
  baiduan_ancient_beast: {
    name: '补天遗兽·紫金狻猊',
    description: '栖息于百断山深处的太古狻猊后裔，雷火符文惊人。',
  },
  kunpeng_remnant: {
    name: '鲲鹏遗魄',
    title: '合体破境·十凶试炼首领',
    description: '北海鲲鹏巢残存的一缕太古十凶战意投影，阴阳二气翻涌滔天。',
  },
  xiangu_stone_warden: {
    name: '仙古残灵石傀',
    description: '镇守仙古小世界遗迹的古老道傀，浑身铭刻仙古符文。',
  },
  xiangu_war_remnant: {
    name: '仙古战魂尊者',
    title: '渡劫破境试炼首领',
    description: '仙古纪元末年血战而亡的无上战魂，唯渡劫圆满者方可正面迎击。',
  },
  exotic_warlord: {
    name: '异域王族战将',
    description: '跨界攻打帝关的异域帝族精锐，杀伐凌厉无匹。',
  },
  exotic_supreme_projection: {
    name: '异域至尊投影',
    title: '真仙登临试炼首领',
    description: '帝关战场上凝聚的异域人道至尊烙印，检验渡劫者能否迈出成仙一步。',
  },
  anlan_projection: {
    name: '不朽之王·安澜历史投影',
    title: '太乙试炼·岁月战影',
    description: '帝关古史中残留的不朽之王投影（并非真身），即便一缕战影亦携赤锋矛镇压诸天之威！',
  },
  purple_mountain_ancient_king: {
    name: '紫山太古皇族残影',
    description: '沉眠紫山深处的太古皇族投影，周身缭绕古老皇道杀气。',
  },
  forbidden_zone_shadow: {
    name: '生命禁区至尊投影',
    title: '仙尊破境·禁区试炼',
    description: '自七大生命禁区逸散的一缕自斩至尊恶念投影，极其凶险。',
  },
  sea_dark_creature: {
    name: '界海黑暗生灵',
    description: '侵染界海黑雾的堕落强者，挥手间浪涛崩碎万界残骸。',
  },
  sea_king_remnant: {
    name: '界海巨头·暗渊仙王',
    title: '仙王登临试炼首领',
    description: '迷失于界海黑暗潮汐的古代仙王巨头，一击便可湮灭大千世界。',
  },
  dark_quasi_emperor_echo: {
    name: '终极古地·黑暗准仙帝投影',
    title: '准仙帝破王成帝试炼',
    description: '横阻终极古地门前的黑暗准仙帝投影，帝光晦暗如渊，稍有疏忽便灰飞烟灭！',
  },
  corpse_emperor_remnant: {
    name: '尸骸仙帝·黑暗元神投影',
    title: '仙帝终极试炼·独断万古',
    description: '黑暗动乱最深处源头的一缕仙帝级黑暗元神投影！战力远超准仙帝数倍，唯有集齐至高传承与仙帝丹引方可迎战！',
  },
  beyond_dao_2: {
    name: '诡异源主·无始',
    title: '祭道之上（BOSS专属） · 第 2 席 [10000×]',
    description: '盘踞于祭道之上源海的诡异源主「无始」，必须先斩太溟方可迎战，陨落后需 60 分钟重聚。',
  },
};

const PERFECT_ZHETIAN_ITEM_OVERRIDES: Record<
  string,
  Partial<Pick<ItemDefinition, 'name' | 'description' | 'sourceHint'>>
> = {
  ore_immortal_gold: {
    sourceHint: '采矿（仙金矿脉）/ 百断山 / 三千道州',
  },
  herb_immortal_medicine: {
    sourceHint: '采药（不死药灵芽）/ 百断山 / 荒古禁地',
  },
  mat_primordial_blood: {
    name: '太古遗种真血',
    description: '大荒太古遗种体内提炼的宝血，蕴含狂暴凶兽符文。',
    sourceHint: '大荒·石村外围 / 百断山太古遗种掉落 / 仙丹提纯',
  },
  mat_xiangu_essence: {
    name: '仙古纪元精粹',
    description: '仙古遗迹战魂遗留的法则结晶，可淬炼渡劫与真仙道果。',
    sourceHint: '三千道州·仙古遗迹掉落',
  },
  mat_exotic_blood: {
    name: '异域王血结晶',
    description: '帝关边荒斩杀异域王族后凝结的不朽血晶。',
    sourceHint: '九天十地·帝关边荒掉落',
  },
  mat_dark_origin: {
    name: '界海本源道晶',
    description: '涤净界海黑暗潮汐后提炼出的混沌本源结晶，破王成帝无上仙珍。',
    sourceHint: '仙域与界海终极古地 / 遮天生命禁区掉落',
  },
  pill_deity_trans: {
    description: '熔炼太古遗种真血与五行灵玉，助元婴修士破境化神。',
    sourceHint: '仙丹炼制 / 大荒首领掉落',
  },
  pill_void_refine: {
    sourceHint: '仙丹炼制 / 百断山掉落',
  },
  pill_body_merge: {
    sourceHint: '仙丹炼制 / 鲲鹏遗魄掉落',
  },
  pill_mahayana: {
    sourceHint: '仙丹炼制 / 三千道州掉落',
  },
  pill_tribulation: {
    description: '蕴含仙古纪元精粹，护持元神安然抗衡九霄天劫。',
    sourceHint: '仙丹炼制 / 仙古战魂尊者掉落',
  },
  pill_true_immortal: {
    sourceHint: '仙丹炼制 / 异域至尊投影掉落',
  },
  pill_golden_immortal: {
    description: '以异域王血与不死药淬炼，成就万劫不磨金仙道身。',
    sourceHint: '仙丹炼制 / 帝关边荒掉落',
  },
  pill_daluo_immortal: {
    description: '融入界海本源道晶，令修士一念超脱岁月长河、登临大罗金仙。',
    sourceHint: '仙丹炼制 / 界海掉落',
  },
  pill_immortal_venerable: {
    sourceHint: '仙丹炼制 / 生命禁区投影掉落',
  },
  pill_immortal_king: {
    description: '熔炼界海本源与无上神药，助仙尊登临仙王巨头之位。',
  },
  pill_immortal_emperor: {
    description: '集万古仙金、不死神药与界海本源大成的至高帝丹，冲击仙帝绝巅之钥！',
    sourceHint: '仙丹炼制 / 尸骸仙帝投影掉落',
  },
  eq_immortal_gold_sword: {
    sourceHint: '法宝炼器 / 三千道州',
  },
  eq_emperor_dao_blade: {
    description: '摹刻古代帝兵道纹祭炼而成的准帝战兵，横扫界海黑暗。',
    sourceHint: '法宝炼器 / 界海终极古地',
  },
};

const PERFECT_ZHETIAN_REALM_OVERRIDES: Record<
  number,
  { description?: string; trialBossName?: string }
> = {
  19: {
    description: '道身与元神彻底相合，举手投足皆带山崩海啸之威，踏足三千道州。',
    trialBossName: '鲲鹏遗魄',
  },
  21: {
    trialBossName: '仙古战魂尊者',
  },
  22: {
    trialBossName: '异域至尊投影',
  },
  23: {
    description: '不朽金身初成，万劫不磨，足以介入乱古与遮天跨纪元古史。',
  },
  24: {
    description: '参透太乙造化与光阴碎片，直面帝关不朽战火，叩开界海之门。',
    trialBossName: '不朽之王·安澜历史投影',
  },
  25: {
    description: '超脱单一时间长河，一念映照万界，可踏足生命禁区探寻古帝真秘。',
  },
  26: {
    trialBossName: '生命禁区至尊投影',
  },
  27: {
    description: '立身仙域之巅，一滴血可压塌万古青天，横渡界海寻找终极真相。',
    trialBossName: '界海巨头·暗渊仙王',
  },
  29: {
    trialBossName: '尸骸仙帝·黑暗元神投影',
  },
};

function isHiddenMapRevealed(state: GameState, m: MapDefinition): boolean {
  if (!m.hiddenUntilDiscovered) return true;
  if (state.unlockedMaps.includes(m.id)) return true;
  const reqFlags = m.unlockCondition.requiredPlotFlags ?? [];
  if (reqFlags.length > 0 && reqFlags.every((f) => state.lore?.plotFlags?.includes(f))) {
    return true;
  }
  return false;
}

export function isMapVisibleInCurrentMode(state: GameState, mapId: string): boolean {
  const m = MAPS[mapId];
  if (!m) return false;
  if (m.modId && !isModEnabled(state, m.modId)) return false;
  return isHiddenMapRevealed(state, m);
}

export function isItemVisibleInCurrentMode(state: GameState, itemId: string): boolean {
  const it = ITEMS[itemId];
  if (!it) return false;
  return !it.modId || isModEnabled(state, it.modId);
}

export function getVisibleMaps(state: GameState): MapDefinition[] {
  return Object.values(MAPS)
    .filter((m) => (!m.modId || isModEnabled(state, m.modId)) && isHiddenMapRevealed(state, m))
    .map((m) => getDisplayMap(state, m.id));
}

export function getVisibleMonsters(state: GameState, mapId?: string): MonsterDefinition[] {
  return Object.values(MONSTERS)
    .filter((m) => (!m.modId || isModEnabled(state, m.modId)) && (!mapId || m.mapId === mapId))
    .map((m) => getDisplayMonster(state, m.id) ?? m);
}

export function getVisibleNpcs(state: GameState, mapId?: string): NpcDefinition[] {
  return Object.values(NPCS).filter(
    (n) => (!n.modId || isModEnabled(state, n.modId)) && (!mapId || n.mapId === mapId)
  );
}

export function getVisibleQuests(state: GameState): QuestDefinition[] {
  return QUESTS.filter((q) => !q.modId || isModEnabled(state, q.modId));
}

export function getVisibleGatheringActions(state: GameState): GatheringAction[] {
  return GATHERING_ACTIONS.filter((a) => !a.modId || isModEnabled(state, a.modId));
}

export function getVisibleRecipes(state: GameState): CraftingRecipe[] {
  return CRAFTING_RECIPES.filter((r) => !r.modId || isModEnabled(state, r.modId));
}

export function getVisibleItems(state: GameState): ItemDefinition[] {
  return Object.values(ITEMS)
    .filter((it) => !it.modId || isModEnabled(state, it.modId))
    .map((it) => getDisplayItem(state, it.id) ?? it);
}

export function getDisplayMap(state: GameState, mapId: string): MapDefinition {
  const base = MAPS[mapId] ?? MAPS.novice_village;
  if (!isModEnabled(state, 'perfect_zhetian')) return base;
  const ov = PERFECT_ZHETIAN_MAP_OVERRIDES[mapId];
  return ov ? { ...base, ...ov } : base;
}

export function getDisplayMonster(state: GameState, monsterId: string): MonsterDefinition | undefined {
  const base = MONSTERS[monsterId];
  if (!base) return undefined;
  if (!isModEnabled(state, 'perfect_zhetian')) return base;
  const ov = PERFECT_ZHETIAN_MONSTER_OVERRIDES[monsterId];
  return ov ? { ...base, ...ov } : base;
}

export function getDisplayItem(state: GameState, itemId: string): ItemDefinition | undefined {
  const base = ITEMS[itemId];
  if (!base) return undefined;
  if (!isModEnabled(state, 'perfect_zhetian')) return base;
  const ov = PERFECT_ZHETIAN_ITEM_OVERRIDES[itemId];
  return ov ? { ...base, ...ov } : base;
}

export function getDisplayRealm(state: GameState, realmIndex: number): RealmDefinition {
  const base = getRealmByIndex(realmIndex);
  if (!isModEnabled(state, 'perfect_zhetian')) return base;
  const ov = PERFECT_ZHETIAN_REALM_OVERRIDES[base.index];
  if (!ov) return base;
  return {
    ...base,
    description: ov.description ?? base.description,
    breakthroughReq: {
      ...base.breakthroughReq,
      trialBossName: ov.trialBossName ?? base.breakthroughReq.trialBossName,
    },
  };
}

export function isTechniqueActive(state: GameState, techId: string): boolean {
  const def = TECHNIQUES[techId];
  if (!def) return false;
  if (!def.modId) return true;
  return isModEnabled(state, def.modId);
}

export function getVisibleTechniques(state: GameState): TechniqueDefinition[] {
  return Object.values(TECHNIQUES).filter((t) => !t.modId || isModEnabled(state, t.modId));
}

