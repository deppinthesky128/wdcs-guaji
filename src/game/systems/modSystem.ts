import { ITEMS } from '../data/items';
import { MAPS, MONSTERS, NPCS } from '../data/maps';
import { applyModGlobalMonsterCalibration } from '../data/globalBalanceData';
import { getRealmByIndex } from '../data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from '../data/skills';
import { QUESTS, TECHNIQUES } from '../data/techniques';
import {
  VOLUME12_C03_SIDE_QUESTS,
  type Volume12C03SideQuestConfig,
} from '../data/volume12Content03Data';
import {
  VOLUME12_C04_SIDE_QUESTS,
  type Volume12C04SideQuestConfig,
} from '../data/volume12Content04Data';
import {
  CraftingRecipe,
  GameState,
  GatheringAction,
  ItemDefinition,
  MapDefinition,
  ModInstallRecord,
  ModPackId,
  ModRealmFreezeRecord,
  ModRealmFreezeStatus,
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
    version: '11.0.0',
    minBaseGameVersion: '2.0.0',
    saveSchemaVersion: 9,
    entryModule: 'perfect-world-zhetian',
    dependencies: [],
    loadOrder: 100,
    author: '官方联动扩展 Mod',
    badge: '十一卷史诗联动',
    summary:
      '为《武道长生录》注入独立双纪元世界观：完整保留第一至十卷全部进度与规则，并新增第十一卷《上苍之上·诡异源头》（白玉锚界台安全枢纽 + 九大外沿至封源古坛主线域 + 独立隐藏挑战区【无始无终之隙】、独立上苍侵蚀 0–100 体系与 80 临界无损安全撤离、在线与离线共用多阶段首领护盾/无敌/技能模拟引擎、五条源质淬炼路线、九域区域净化、九大源质节点、五重局部封源终章与原创首领「源头映照之灵」，严守不触碰原著至高本尊之红线）。',
    highlights: [
      '第十一卷【上苍之上·诡异源头】：10 张主线推进地图 + 1 张隐藏极限挑战地图【无始无终之隙】，严守 30 境上限（仙王境 27 + V10 上苍坐标开启），完整保留 V1–V10 历史设定与封印不变量',
      '【独立上苍侵蚀引擎（0–100）】：在线与离线共用统一公式 ΔC = T × R × (1 - A) × M（抗蚀封顶 50%），侵蚀达 80 自动无损撤回白玉锚界台（保留 68 侵蚀、零掉物零回滚），支持三种净化闭环',
      '【在线/离线统一多阶段 Boss 引擎】：灰血摆渡灵(2阶)、映渊镜狱使(3阶)、蚀界重门守望者(3阶)、原创终局首领「源头映照之灵」(4阶·1000T)与隐藏首领「无始无终·源隙古影」(4阶·5000T)，完整支持血线锁阶、护盾、无敌窗口与侵蚀脉冲',
      '【局部封印与原著边界守护】：五重局部封源仅镇压原创外溢映照，绝不挑战、击杀或改写原著至高源头与终极真身；隐藏高难区完全独立不卡主线',
      '【独立 Mod 存档分桶 Schema v9 无损升级】：内置显式 Schema 8→9 迁移器，兼容旧档与 WDCS1 加密导入导出，Mod 热切换关闭后 V11 增益 100% 归零',
    ],
    changelog:
      'v11.0.0：新增第十一卷《上苍之上·诡异源头》（10+1 地图、独立上苍侵蚀 0–100 引擎与 80 临界安全撤离、在线/离线统一多阶段 Boss 模拟引擎、五条源质淬炼、九域区域净化、九大源质节点、五重局部封源与原创终局首领「源头映照之灵」/隐藏挑战「无始无终·源隙古影」），存档分桶显式无损升级至 Schema v9。',
    compatibilityNote:
      '真仙及以下（realmIndex <= 22）支持自由启停且基础存档与 Mod 存档完全分离存储；突破至金仙（realmIndex > 22）时将永久冻结当时的 Mod 启停状态（不可再开启或关闭）。',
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

export interface ModToggleRealmLockConfig {
  /** 是否启用高境界 Mod 永久冻结限制（方案 B） */
  enabled: boolean;
  /** 第 23 个境界「真仙」索引（0-based = 22）；突破至 realmIndex > lockAfterRealmIndex（金仙 index: 23 及以上）时永久冻结 */
  lockAfterRealmIndex: number;
  /** 当 Mod 冻结为开启时，禁止关闭 */
  lockDisableWhenEnabled: boolean;
  /** 当 Mod 冻结为关闭时，禁止开启（方案 B：严格为 false） */
  allowEnableWhenDisabled: boolean;
}

export const MOD_TOGGLE_REALM_LOCK_CONFIG: ModToggleRealmLockConfig = {
  enabled: true,
  lockAfterRealmIndex: 22,
  lockDisableWhenEnabled: true,
  allowEnableWhenDisabled: false,
};

export function ensureModInstallRecord(state: GameState, modId: ModPackId): ModInstallRecord {
  if (!state.modConfig || typeof state.modConfig !== 'object') {
    state.modConfig = {
      installedMods: {} as Record<ModPackId, ModInstallRecord>,
    };
  }
  if (!state.modConfig.installedMods || typeof state.modConfig.installedMods !== 'object') {
    state.modConfig.installedMods = {} as Record<ModPackId, ModInstallRecord>;
  }
  const existing = state.modConfig.installedMods[modId];
  if (!existing || typeof existing !== 'object') {
    state.modConfig.installedMods[modId] = {
      enabled: isModEnabled(state, modId),
      version: MOD_PACKS[modId].version,
      lastToggledAt: Date.now(),
      realmFreeze: { status: 'unfrozen' },
    };
  }
  return state.modConfig.installedMods[modId];
}

function getEffectiveModFreezeStatus(
  state: GameState,
  modId: ModPackId
): { status: ModRealmFreezeStatus; frozenAtRealmIndex?: number; frozenAtTimestamp?: number } {
  const lockAfterRealmIndex = MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex;
  const currentRealmIndex =
    typeof state.realmIndex === 'number' && Number.isFinite(state.realmIndex) ? state.realmIndex : 0;
  const rawFreeze = state.modConfig?.installedMods?.[modId]?.realmFreeze;
  const rawStatus = rawFreeze && typeof rawFreeze === 'object' ? rawFreeze.status : undefined;

  if (rawStatus === 'frozen_enabled' || rawStatus === 'frozen_disabled') {
    return {
      status: rawStatus,
      frozenAtRealmIndex:
        typeof rawFreeze?.frozenAtRealmIndex === 'number' &&
        Number.isFinite(rawFreeze.frozenAtRealmIndex)
          ? rawFreeze.frozenAtRealmIndex
          : currentRealmIndex,
      frozenAtTimestamp:
        typeof rawFreeze?.frozenAtTimestamp === 'number' &&
        Number.isFinite(rawFreeze.frozenAtTimestamp)
          ? rawFreeze.frozenAtTimestamp
          : undefined,
    };
  }

  if (MOD_TOGGLE_REALM_LOCK_CONFIG.enabled && currentRealmIndex > lockAfterRealmIndex) {
    return {
      status: isModEnabled(state, modId) ? 'frozen_enabled' : 'frozen_disabled',
      frozenAtRealmIndex: currentRealmIndex,
    };
  }

  return { status: 'unfrozen' };
}

export function freezeModRealmStatusOnBreakthrough(
  state: GameState,
  modId: ModPackId = 'perfect_zhetian',
  now = Date.now()
): ModRealmFreezeRecord {
  const lockAfterRealmIndex = MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex;
  const currentRealmIndex =
    typeof state.realmIndex === 'number' && Number.isFinite(state.realmIndex) ? state.realmIndex : 0;
  const record = ensureModInstallRecord(state, modId);
  const existingStatus = record.realmFreeze?.status;

  if (existingStatus === 'frozen_enabled' || existingStatus === 'frozen_disabled') {
    return record.realmFreeze!;
  }

  if (MOD_TOGGLE_REALM_LOCK_CONFIG.enabled && currentRealmIndex > lockAfterRealmIndex) {
    const enabledAtBreakthrough = isModEnabled(state, modId);
    record.enabled = enabledAtBreakthrough;
    record.realmFreeze = {
      status: enabledAtBreakthrough ? 'frozen_enabled' : 'frozen_disabled',
      frozenAtRealmIndex: currentRealmIndex,
      frozenAtTimestamp: now,
    };
    return record.realmFreeze;
  }

  record.realmFreeze = { status: 'unfrozen' };
  return record.realmFreeze;
}

export function normalizeModRealmFreezeState(
  state: GameState,
  options?: { now?: number; syncEnabledState?: boolean }
): void {
  const now = options?.now ?? Date.now();
  const syncEnabledState = options?.syncEnabledState ?? true;
  const lockAfterRealmIndex = MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex;
  const currentRealmIndex =
    typeof state.realmIndex === 'number' && Number.isFinite(state.realmIndex) ? state.realmIndex : 0;

  if (!state.settings || typeof state.settings !== 'object') {
    state.settings = {
      autoEatThreshold: 0.5,
      autoPotionItemId: 'auto',
      autoCastSkills: true,
      autoSellCommon: false,
      rareDropAlert: true,
      soundEnabled: true,
      gameSpeed: 1,
      enabledMods: createDefaultEnabledMods(),
    };
  }
  if (!state.settings.enabledMods || typeof state.settings.enabledMods !== 'object') {
    state.settings.enabledMods = createDefaultEnabledMods();
  }

  for (const modId of Object.keys(MOD_PACKS) as ModPackId[]) {
    const record = ensureModInstallRecord(state, modId);
    const rawFreeze = record.realmFreeze;
    const rawStatus = rawFreeze && typeof rawFreeze === 'object' ? rawFreeze.status : undefined;

    if (rawStatus === 'frozen_enabled' || rawStatus === 'frozen_disabled') {
      const frozenEnabled = rawStatus === 'frozen_enabled';
      record.realmFreeze = {
        status: rawStatus,
        frozenAtRealmIndex:
          typeof rawFreeze?.frozenAtRealmIndex === 'number' &&
          Number.isFinite(rawFreeze.frozenAtRealmIndex)
            ? rawFreeze.frozenAtRealmIndex
            : currentRealmIndex,
        frozenAtTimestamp:
          typeof rawFreeze?.frozenAtTimestamp === 'number' &&
          Number.isFinite(rawFreeze.frozenAtTimestamp)
            ? rawFreeze.frozenAtTimestamp
            : now,
      };
      if (syncEnabledState) {
        state.settings.enabledMods[modId] = frozenEnabled;
        record.enabled = frozenEnabled;
        if (!frozenEnabled && modId === 'perfect_zhetian') {
          delete state.aboveHeavens;
        }
      }
      continue;
    }

    if (MOD_TOGGLE_REALM_LOCK_CONFIG.enabled && currentRealmIndex > lockAfterRealmIndex) {
      const enabledNow = Boolean(state.settings.enabledMods[modId]);
      record.enabled = enabledNow;
      record.realmFreeze = {
        status: enabledNow ? 'frozen_enabled' : 'frozen_disabled',
        frozenAtRealmIndex: currentRealmIndex,
        frozenAtTimestamp: now,
      };
    } else {
      record.realmFreeze = { status: 'unfrozen' };
    }
  }
}

export function getModToggleLockStatus(
  state: GameState,
  modId: ModPackId,
  targetEnabled: boolean
): {
  locked: boolean;
  freezeStatus: ModRealmFreezeStatus;
  frozenAtRealmIndex?: number;
  reason?: string;
  lockAfterRealmIndex: number;
  currentRealmIndex: number;
} {
  const lockAfterRealmIndex = MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex;
  const currentRealmIndex =
    typeof state.realmIndex === 'number' && Number.isFinite(state.realmIndex) ? state.realmIndex : 0;
  const effective = getEffectiveModFreezeStatus(state, modId);
  const lockRealm = getRealmByIndex(lockAfterRealmIndex);

  if (!MOD_TOGGLE_REALM_LOCK_CONFIG.enabled) {
    return {
      locked: false,
      freezeStatus: 'unfrozen',
      lockAfterRealmIndex,
      currentRealmIndex,
    };
  }

  if (effective.status === 'frozen_enabled') {
    if (MOD_TOGGLE_REALM_LOCK_CONFIG.lockDisableWhenEnabled && !targetEnabled) {
      return {
        locked: true,
        freezeStatus: 'frozen_enabled',
        frozenAtRealmIndex: effective.frozenAtRealmIndex,
        lockAfterRealmIndex,
        currentRealmIndex,
        reason: `已超越【${lockRealm.majorName}】（第 ${lockAfterRealmIndex + 1} 境），突破金仙时 Mod 处于开启状态并已永久锁定开启，不可关闭。`,
      };
    }
    return {
      locked: false,
      freezeStatus: 'frozen_enabled',
      frozenAtRealmIndex: effective.frozenAtRealmIndex,
      lockAfterRealmIndex,
      currentRealmIndex,
    };
  }

  if (effective.status === 'frozen_disabled') {
    if (!MOD_TOGGLE_REALM_LOCK_CONFIG.allowEnableWhenDisabled && targetEnabled) {
      return {
        locked: true,
        freezeStatus: 'frozen_disabled',
        frozenAtRealmIndex: effective.frozenAtRealmIndex,
        lockAfterRealmIndex,
        currentRealmIndex,
        reason: `已超越【${lockRealm.majorName}】（第 ${lockAfterRealmIndex + 1} 境），突破金仙时 Mod 处于关闭状态并已永久锁定关闭，不可再开启。`,
      };
    }
    return {
      locked: false,
      freezeStatus: 'frozen_disabled',
      frozenAtRealmIndex: effective.frozenAtRealmIndex,
      lockAfterRealmIndex,
      currentRealmIndex,
    };
  }

  return {
    locked: false,
    freezeStatus: 'unfrozen',
    lockAfterRealmIndex,
    currentRealmIndex,
  };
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

function buildV12C03RuntimeSideQuestDef(sq: Volume12C03SideQuestConfig): QuestDefinition {
  const chNum =
    sq.mapCode === 'XII-10' ||
    sq.mapCode === 'XII-11' ||
    sq.mapCode === 'XII-12' ||
    sq.mapCode === 'XII-13'
      ? 4
      : 5;
  return {
    id: sq.questId,
    title: `${sq.key} · ${sq.title}`,
    type: 'side',
    chapter: chNum,
    modId: 'perfect_zhetian',
    giverNpcId: sq.giverNpcId,
    requiredMapId: sq.requiredMapId,
    requiredPlotFlags: [...sq.acceptConditions.requiredPlotFlags],
    description: `${sq.description}（完成奖励含遗物【${sq.rewards.relicName}】收藏权益登记，待 IMPL-C 统一开放图鉴激活）`,
    objectives: sq.objectives.map((o) => ({
      type: o.type,
      targetId: o.targetId,
      targetName: o.targetName,
      required: o.required,
    })),
    rewards: {
      copper: sq.rewards.copper,
      items: sq.rewards.items
        .filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
        .map((it) => ({ itemId: it.itemId, count: it.qty })),
      plotFlags: [...sq.rewards.flags],
    },
  };
}

export const VOLUME12_C03_RUNTIME_SIDE_QUESTS: readonly QuestDefinition[] = Object.freeze(
  VOLUME12_C03_SIDE_QUESTS.map(buildV12C03RuntimeSideQuestDef)
);

function buildV12C04RuntimeSideQuestDef(sq: Volume12C04SideQuestConfig): QuestDefinition {
  const chNum = sq.mapCode === 'XII-17' ? 5 : 6;
  return {
    id: sq.questId,
    title: `${sq.key} · ${sq.title}`,
    type: 'side',
    chapter: chNum,
    modId: 'perfect_zhetian',
    giverNpcId: sq.giverNpcId,
    requiredMapId: sq.mapId,
    requiredPlotFlags: [...sq.acceptConditions.requiredPlotFlags],
    description: `${sq.description}（完成奖励含遗物【${sq.rewards.relicName}】收藏权益登记，待 IMPL-C 统一开放图鉴激活）`,
    objectives: sq.objectives.map((o) => ({
      type: o.type,
      targetId: o.targetId,
      targetName: o.targetName,
      required: o.required,
    })),
    rewards: {
      copper: sq.rewards.copper,
      items: sq.rewards.items
        .filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
        .map((it) => ({ itemId: it.itemId, count: it.qty })),
      plotFlags: [sq.rewards.completionFlag],
    },
  };
}

export const VOLUME12_C04_RUNTIME_SIDE_QUESTS: readonly QuestDefinition[] = Object.freeze(
  VOLUME12_C04_SIDE_QUESTS.map(buildV12C04RuntimeSideQuestDef)
);

export function getVisibleQuests(state: GameState): QuestDefinition[] {
  const base = QUESTS.filter((q) => !q.modId || isModEnabled(state, q.modId));
  if (!isModEnabled(state, 'perfect_zhetian')) return base;
  const showC03Side =
    Boolean(state.volume12?.enteredAt) ||
    VOLUME12_C03_RUNTIME_SIDE_QUESTS.some((sq) => Boolean(state.quests?.[sq.id]));
  const showC04Side =
    Boolean(state.volume12?.enteredAt) ||
    VOLUME12_C04_RUNTIME_SIDE_QUESTS.some((sq) => Boolean(state.quests?.[sq.id]));
  if (!showC03Side && !showC04Side) return base;
  return [
    ...base,
    ...(showC03Side ? VOLUME12_C03_RUNTIME_SIDE_QUESTS : []),
    ...(showC04Side ? VOLUME12_C04_RUNTIME_SIDE_QUESTS : []),
  ];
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
  const merged = ov ? { ...base, ...ov } : base;
  return applyModGlobalMonsterCalibration(merged, MAPS);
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

