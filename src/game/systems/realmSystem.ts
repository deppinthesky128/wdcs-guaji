import { BOSS_CATEGORY_TO_MARROW_ID } from '../data/ascensionGearChainData';
import { getV12C06BeyondPillConfig } from '../data/volume12Content06FrozenData';
import { ITEMS } from '../data/items';
import { MAPS, MONSTERS, NPCS } from '../data/maps';
import { ELEMENT_LABELS, getRealmByIndex, REALMS, ROOT_QUALITY_META } from '../data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from '../data/skills';
import { SECTS, TECHNIQUES } from '../data/techniques';
import { formatCompactCn } from '../format';
import { BaseAttributes, BossCategory, ElementType, GameState, SkillId } from '../types';
import {
  BOSS_CATEGORY_LABELS,
  BreakthroughBossSourceInfo,
  getBreakthroughBossSourcesForCategory,
  resolveBossCategory,
  sanitizeBossKillCount,
} from './bossCategorySystem';
import { syncAllWorldLore } from './characterAppearanceSystem';
import { ensureCombatBuildState } from './combatBuildSystem';
import { rollSpiritRoots, upgradeSpiritRootQuality } from './elementSystem';
import { getMapExplorationStatus } from './explorationSystem';
import { getItemCount, isPermanentlyNonDisposableItemId, removeItemFromInventory } from './inventorySystem';
import { V12_C06_MODULE_WIRING } from './volume12Content06State';
import { syncDaoTreePointsForRealm } from './daoTreeSystem';
import {
  freezeModRealmStatusOnBreakthrough,
  getDisplayItem,
  getDisplayMap,
  getDisplayRealm,
  isModEnabled,
  isTechniqueActive,
} from './modSystem';
import {
  appendLog,
  autoOfferMainQuests,
  checkAndGrantAchievements,
  notifyQuestEvent,
  syncQuestProgress,
  syncUnlockedMaps,
} from './questSystem';
import {
  computeDerivedStats,
  getAttributeAllocateIncrements,
  getUnlockedTechniqueSlots,
  grantUnspentAttrPoints,
  MAX_SINGLE_BASE_ATTRIBUTE,
  MAX_UNSPENT_ATTR_POINTS,
  sanitizePlayerAttributes,
  VALID_BASE_ATTRIBUTES,
} from './statsSystem';
import { countOwnedTalentsByTier } from './talentsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

const ALL_GATHERING_SKILLS: SkillId[] = [
  'mining',
  'woodcutting',
  'herbalism',
  'hunting',
  'fishing',
];

const ALL_COMBAT_AND_IMMORTAL_SKILLS: SkillId[] = [
  'swordsmanship',
  'fistcraft',
  'bladecraft',
  'footwork',
  'internalQi',
  'defense',
  'qiBreathing',
  'fiveElements',
  'pillRefining',
  'artifactForging',
];

export function getTechniqueUpgradeCost(level: number): number {
  const base = Math.floor(60 * Math.pow(level, 1.55));
  let mult = 1;
  if (level >= 90) mult = 320;
  else if (level >= 80) mult = 160;
  else if (level >= 70) mult = 80;
  else if (level >= 60) mult = 40;
  else if (level >= 50) mult = 20;
  return Math.floor(base * mult);
}

export {
  getAttributeAllocateIncrements,
  MAX_SINGLE_BASE_ATTRIBUTE,
  MAX_UNSPENT_ATTR_POINTS,
  sanitizePlayerAttributes,
};

/**
 * Appendix 3: Progressive Ancient Ruins Exploration breakthrough gates (Mod-ONLY).
 * Every target realm 15..28 maps to an already-reachable volume map so there is ZERO circular deadlock,
 * while Vanilla (Mod OFF) 30-realm progression remains 100% untouched.
 */
export const MOD_REALM_EXPLORATION_GATES: Record<number, string> = {
  15: 'stone_village',
  16: 'great_wilderness',
  17: 'baiduan_mountain',
  18: 'kunpeng_nest',
  19: 'region_huang',
  20: 'upper_ascension_gate',
  21: 'xiangu_layer1_outer',
  22: 'v5_imperial_pass_citadel',
  23: 'v6_exotic_border_wastes',
  24: 'v7_imperial_frontline_camp',
  25: 'v8_id_reception_land',
  26: 'v9_sea_initial_channel',
  27: 'v9_guiding_palace_hub',
  28: 'v10_dam_landing_anchor',
};

export interface BreakthroughCheckItem {
  label: string;
  met: boolean;
  detail: string;
  itemId?: string;
  bossId?: string;
  bossMapId?: string;
  bossMapName?: string;
  bossMapUnlocked?: boolean;
  bossCategory?: BossCategory;
  bossCategoryLabel?: string;
  bossCategorySources?: BreakthroughBossSourceInfo[];
  bossCategoryMissingConfig?: boolean;
  explorationMapId?: string;
  explorationMapName?: string;
}

export interface BreakthroughCheckResult {
  canBreakthrough: boolean;
  isMaxRealm: boolean;
  nextRealmName: string;
  reasons: string[];
  checks: BreakthroughCheckItem[];
}

export interface ItemAcquisitionRoute {
  tab: 'skills' | 'crafting' | 'combat' | 'sect' | 'map';
  skillId?: SkillId;
  mapId?: string;
  mapLocked?: boolean;
  label: string;
  toast?: string;
}

export function resolveItemAcquisition(
  state: GameState,
  itemId: string
): ItemAcquisitionRoute {
  const itemDef = getDisplayItem(state, itemId);
  const itemName = itemDef?.name ?? itemId;

  // 1. Direct gathering action (e.g., 止血草 -> 生活采集·采药)
  const gatherAct = GATHERING_ACTIONS.find(
    (a) => a.outputItemId === itemId && (!a.modId || isModEnabled(state, a.modId))
  );
  if (gatherAct) {
    const skName = SKILLS[gatherAct.skillId]?.name ?? '采集';
    return {
      tab: 'skills',
      skillId: gatherAct.skillId,
      label: `前往${skName}`,
    };
  }

  // 2. Direct crafting / alchemy / immortal refining recipe
  const craftRec = CRAFTING_RECIPES.find(
    (r) => r.outputItemId === itemId && (!r.modId || isModEnabled(state, r.modId))
  );
  if (craftRec) {
    const skDef = SKILLS[craftRec.skillId];
    const skName = skDef?.name ?? '制作';
    if (skDef?.stage === 'immortal' && state.stage !== 'immortal') {
      return {
        tab: 'crafting',
        skillId: craftRec.skillId,
        label: `前往${skName}`,
        toast: `破武入道踏入修仙阶段后，可在【${skName}】开炉炼制【${itemName}】。`,
      };
    }
    return {
      tab: 'crafting',
      skillId: craftRec.skillId,
      label: `前往${skName}`,
    };
  }

  // 2.5 Guaranteed Boss Marrow drops mapped by BossCategory
  const marrowEntry = Object.entries(BOSS_CATEGORY_TO_MARROW_ID).find(
    ([, mId]) => mId === itemId
  );
  if (marrowEntry && isModEnabled(state, 'perfect_zhetian')) {
    const bossCat = marrowEntry[0] as BossCategory;
    const sources = getBreakthroughBossSourcesForCategory(state, bossCat);
    const unlockedSrc = sources.find((s) => s.mapUnlocked);
    if (unlockedSrc) {
      return {
        tab: 'combat',
        mapId: unlockedSrc.mapId,
        mapLocked: false,
        label: `前往${unlockedSrc.mapName}`,
      };
    }
    const anyBoss = Object.values(MONSTERS).find(
      (m) => (!m.modId || isModEnabled(state, m.modId)) && resolveBossCategory(m) === bossCat
    );
    const anyMap = anyBoss ? getDisplayMap(state, anyBoss.mapId) : undefined;
    return {
      tab: 'map',
      mapId: anyBoss?.mapId,
      mapLocked: true,
      label: '查看获取',
      toast: anyMap
        ? `【${itemName}】由${BOSS_CATEGORY_LABELS[bossCat]}固定必掉，可前往【${anyMap.name}】挑战获取。`
        : `【${itemName}】由${BOSS_CATEGORY_LABELS[bossCat]}固定必掉。`,
    };
  }

  // 3. Monster drops on an unlocked adventure map
  const droppingMobs = Object.values(MONSTERS).filter(
    (m) => (!m.modId || isModEnabled(state, m.modId)) && m.drops.some((d) => d.itemId === itemId)
  );
  const unlockedMob = droppingMobs.find((m) => state.unlockedMaps.includes(m.mapId));
  if (unlockedMob) {
    const mapName = getDisplayMap(state, unlockedMob.mapId)?.name ?? '冒险区域';
    return {
      tab: 'combat',
      mapId: unlockedMob.mapId,
      mapLocked: false,
      label: `前往${mapName}`,
    };
  }

  // 4. Sect shop exchange
  const sectMatch = Object.values(SECTS).find((s) =>
    s.shopItems.some((si) => si.itemId === itemId)
  );
  if (sectMatch) {
    return {
      tab: 'sect',
      label: '前往宗门',
      toast: `【${itemName}】可在宗门【${sectMatch.name}】藏宝阁兑换获取。`,
    };
  }

  // 5. NPC shop in an unlocked safe zone
  const npcMatch = Object.values(NPCS).find(
    (n) =>
      n.shopItems?.some((si) => si.itemId === itemId) &&
      state.unlockedMaps.includes(n.mapId)
  );
  if (npcMatch) {
    const mapName = getDisplayMap(state, npcMatch.mapId)?.name ?? '城镇商铺';
    return {
      tab: 'map',
      mapId: npcMatch.mapId,
      label: `前往${mapName}`,
    };
  }

  // 6. Locked monster drop fallback -> guide to World Map
  const fallbackMob = droppingMobs[0];
  const fallbackMap = fallbackMob ? getDisplayMap(state, fallbackMob.mapId) : undefined;
  return {
    tab: 'map',
    mapId: fallbackMob?.mapId,
    mapLocked: true,
    label: '查看获取',
    toast: fallbackMap
      ? `【${itemName}】产自【${fallbackMap.name}】，需先解锁该区域后前往获取。`
      : `请查看【${itemName}】的产出途径：${itemDef?.sourceHint ?? '探索历练'}`,
  };
}

export function checkBreakthroughRequirements(state: GameState): BreakthroughCheckResult {
  if (state.realmIndex >= REALMS.length - 1) {
    return {
      canBreakthrough: false,
      isMaxRealm: true,
      nextRealmName: '已达当前版本绝巅',
      reasons: ['已达当前版本最高境界。'],
      checks: [],
    };
  }

  const nextRealm = getDisplayRealm(state, state.realmIndex + 1);
  const req = nextRealm.breakthroughReq;
  const checks: BreakthroughCheckItem[] = [];
  const reasons: string[] = [];

  const xpMet = state.cultivationXp >= req.cultivationXp;
  checks.push({
    label: '境界修为',
    met: xpMet,
    detail: `${formatCompactCn(Math.floor(state.cultivationXp))} / ${formatCompactCn(req.cultivationXp)}`,
  });
  if (!xpMet) reasons.push('修为积累尚未圆满');

  if (req.minAttrSum) {
    const attrSum =
      state.baseAttributes.strength +
      state.baseAttributes.constitution +
      state.baseAttributes.agility +
      state.baseAttributes.boneRoot +
      state.baseAttributes.comprehension;
    const attrMet = attrSum >= req.minAttrSum;
    checks.push({
      label: '基础属性总和',
      met: attrMet,
      detail: `${attrSum} / ${req.minAttrSum}`,
    });
    if (!attrMet) reasons.push(`基础属性总和需达 ${req.minAttrSum}`);
  }

  if (req.minInternalQiLevel) {
    const iq = state.skills.internalQi?.level ?? 1;
    const iqMet = iq >= req.minInternalQiLevel;
    checks.push({
      label: '内功等级',
      met: iqMet,
      detail: `Lv.${iq} / Lv.${req.minInternalQiLevel}`,
    });
    if (!iqMet) reasons.push(`内功需达到 Lv.${req.minInternalQiLevel}`);
  }

  if (req.requiredItems) {
    for (const itemReq of req.requiredItems) {
      const owned = getItemCount(state, itemReq.itemId);
      const itemMet = owned >= itemReq.count;
      const itemName = getDisplayItem(state, itemReq.itemId)?.name ?? itemReq.itemId;
      checks.push({
        label: `突破灵材：${itemName}`,
        met: itemMet,
        detail: `${owned} / ${itemReq.count}`,
        itemId: itemReq.itemId,
      });
      if (!itemMet) reasons.push(`缺少 ${itemName} ×${itemReq.count}`);
    }
  }

  if (req.trialBossId) {
    const bossMet = state.defeatedBosses.includes(req.trialBossId);
    const bossMapId = MONSTERS[req.trialBossId]?.mapId;
    const bossMapName = bossMapId ? getDisplayMap(state, bossMapId).name : undefined;
    const bossMapUnlocked = bossMapId ? state.unlockedMaps.includes(bossMapId) : false;
    checks.push({
      label: `破境试炼：击败${req.trialBossName ?? req.trialBossId}`,
      met: bossMet,
      detail: bossMet ? '已通过试炼' : '尚未击败',
      bossId: req.trialBossId,
      bossMapId,
      bossMapName,
      bossMapUnlocked,
    });
    if (!bossMet) reasons.push(`需先击败试炼首领「${req.trialBossName ?? req.trialBossId}」`);
  }

  if (req.requiredSkills) {
    for (const [skId, reqLvl] of Object.entries(req.requiredSkills) as [SkillId, number][]) {
      if (!reqLvl) continue;
      const curLvl = state.skills[skId]?.level ?? 1;
      const skMet = curLvl >= reqLvl;
      const skName = SKILLS[skId]?.name ?? skId;
      checks.push({
        label: `生活/技艺：${skName}`,
        met: skMet,
        detail: `Lv.${curLvl} / Lv.${reqLvl}`,
      });
      if (!skMet) reasons.push(`【${skName}】需达到 Lv.${reqLvl}`);
    }
  }

  if (req.requireAllGatheringMax) {
    const maxed = ALL_GATHERING_SKILLS.filter((id) => (state.skills[id]?.level ?? 1) >= 99).length;
    const met = maxed === ALL_GATHERING_SKILLS.length;
    checks.push({
      label: '五大采集技能满级',
      met,
      detail: `${maxed} / ${ALL_GATHERING_SKILLS.length} 项达 Lv.99`,
    });
    if (!met) reasons.push('需将采矿、伐木、采药、狩猎、垂钓全部修炼至 Lv.99');
  }

  if (req.requireAllCombatAndImmortalSkillsMax) {
    const maxed = ALL_COMBAT_AND_IMMORTAL_SKILLS.filter(
      (id) => (state.skills[id]?.level ?? 1) >= 99
    ).length;
    const met = maxed === ALL_COMBAT_AND_IMMORTAL_SKILLS.length;
    checks.push({
      label: '战斗与仙道技能全满级',
      met,
      detail: `${maxed} / ${ALL_COMBAT_AND_IMMORTAL_SKILLS.length} 项达 Lv.99`,
    });
    if (!met) reasons.push('需将全部战斗技能与仙道技能修炼至 Lv.99');
  }

  if (req.minEx3Talents) {
    const owned = countOwnedTalentsByTier(state, 'EX+++');
    const met = owned >= req.minEx3Talents;
    checks.push({
      label: '天赋神通：EX+++ 级',
      met,
      detail: `${owned} / ${req.minEx3Talents} 门`,
    });
    if (!met) reasons.push(`需至少领悟 ${req.minEx3Talents} 门 EX+++ 级天赋神通`);
  }

  if (req.minUexTalents) {
    const owned = countOwnedTalentsByTier(state, 'UEX');
    const met = owned >= req.minUexTalents;
    checks.push({
      label: '天赋神通：UEX 绝世级',
      met,
      detail: `${owned} / ${req.minUexTalents} 门`,
    });
    if (!met) reasons.push(`需至少领悟 ${req.minUexTalents} 门 UEX 级无上神通`);
  }

  if (req.requiredBossCategoryKills) {
    for (const [cat, reqCnt] of Object.entries(req.requiredBossCategoryKills) as [
      BossCategory,
      number,
    ][]) {
      if (!reqCnt) continue;
      const cur = sanitizeBossKillCount(state.bossCategoryKills?.[cat]);
      const met = cur >= reqCnt;
      const label = BOSS_CATEGORY_LABELS[cat] ?? cat;
      let bossCategorySources: BreakthroughBossSourceInfo[] | undefined;
      let bossCategoryMissingConfig = false;
      if (!met) {
        const allSources = getBreakthroughBossSourcesForCategory(state, cat);
        const unlockedSources = allSources.filter((s) => s.mapUnlocked);
        bossCategorySources = (unlockedSources.length > 0 ? unlockedSources : allSources).slice(
          0,
          6
        );
        bossCategoryMissingConfig = allSources.length === 0;
      }
      checks.push({
        label: `诛灭${label}`,
        met,
        detail: `${formatCompactCn(cur)} / ${formatCompactCn(reqCnt)}`,
        bossCategory: cat,
        bossCategoryLabel: label,
        ...(bossCategorySources ? { bossCategorySources } : {}),
        ...(bossCategoryMissingConfig ? { bossCategoryMissingConfig } : {}),
      });
      if (!met) reasons.push(`需累计击败 ${formatCompactCn(reqCnt)} 次${label}`);
    }
  }

  // Appendix 3: Mod-only progressive Ancient Ruins Exploration breakthrough gates (realmIndex 15..28)
  if (isModEnabled(state, 'perfect_zhetian')) {
    const gateMapId = MOD_REALM_EXPLORATION_GATES[state.realmIndex + 1];
    if (gateMapId && MAPS[gateMapId]) {
      const expStatus = getMapExplorationStatus(state, gateMapId);
      const mapName = getDisplayMap(state, gateMapId).name;
      const expMet =
        expStatus.mainTotal > 0
          ? expStatus.mainDone >= expStatus.mainTotal
          : expStatus.abComplete;
      checks.push({
        label: `古迹探索：${mapName}`,
        met: expMet,
        detail:
          expStatus.mainTotal > 0
            ? `主线探索 ${expStatus.mainDone} / ${expStatus.mainTotal}`
            : expMet
              ? '已完成探索'
              : '尚未完成探索',
        explorationMapId: gateMapId,
        explorationMapName: mapName,
      });
      if (!expMet) {
        reasons.push(`需先完成【${mapName}】古迹主线探索（${expStatus.mainDone}/${expStatus.mainTotal}）`);
      }
    }
  }

  return {
    canBreakthrough: reasons.length === 0,
    isMaxRealm: false,
    nextRealmName: nextRealm.fullName,
    reasons,
    checks,
  };
}

export function attemptRealmBreakthrough(
  state: GameState,
  rng: () => number = Math.random
): { ok: boolean; awakenedImmortal: boolean; newRealmName?: string; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '境界突破');
  if (!writeGate.allowed) {
    return {
      ok: false,
      awakenedImmortal: false,
      reason: writeGate.reason,
    };
  }
  const check = checkBreakthroughRequirements(state);
  if (!check.canBreakthrough) {
    return {
      ok: false,
      awakenedImmortal: false,
      reason: check.reasons[0] ?? '未满足突破条件。',
    };
  }

  const nextRealm = REALMS[state.realmIndex + 1];
  const req = nextRealm.breakthroughReq;

  // Consume cultivation XP & items
  state.cultivationXp = Math.max(0, state.cultivationXp - req.cultivationXp);
  if (req.requiredItems) {
    for (const ir of req.requiredItems) {
      removeItemFromInventory(state, ir.itemId, ir.count);
    }
  }

  state.realmIndex += 1;
  syncDaoTreePointsForRealm(state);
  freezeModRealmStatusOnBreakthrough(state);
  grantUnspentAttrPoints(state, nextRealm.bonuses.attrPoints);
  state.statsTracker.totalBreakthroughs += 1;

  let awakenedImmortal = false;
  if (nextRealm.bonuses.unlocksImmortal && !state.spiritRoot.awakened) {
    state.stage = 'immortal';
    state.spiritRoot.awakened = true;
    state.spiritRoot.roots = rollSpiritRoots(rng);
    state.spiritRoot.maxSpiritQi = 1000;
    state.spiritRoot.spiritQi = 1000;
    state.spiritRoot.spiritStones += 20;
    awakenedImmortal = true;

    // Grant starter immortal manual if not owned
    if (!state.techniques.tech_five_elements) {
      state.techniques.tech_five_elements = {
        id: 'tech_five_elements',
        level: 1,
        proficiency: 0,
        equipped: true,
      };
      if (!state.codex.techniques.includes('tech_five_elements')) {
        state.codex.techniques.push('tech_five_elements');
      }
    }

    const rootSummary = state.spiritRoot.roots
      .map((r) => `${ROOT_QUALITY_META[r.quality].name}${ELEMENT_LABELS[r.element].name}灵根`)
      .join('、');
    appendLog(
      state,
      'realm',
      `破武入道成功！天地灵气倒灌丹田，觉醒【${rootSummary}】，正式踏入修仙世界！`,
      'rare'
    );
  } else {
    appendLog(
      state,
      'realm',
      `境界突破成功！迈入【${nextRealm.fullName}】，获赐 ${nextRealm.bonuses.attrPoints} 点属性！`,
      'gold'
    );
  }

  // Restore full HP & Qi on breakthrough
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;

  if (isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
  }
  syncUnlockedMaps(state);
  autoOfferMainQuests(state);
  notifyQuestEvent(state, { type: 'realm', realmIndex: state.realmIndex });
  syncQuestProgress(state);
  checkAndGrantAchievements(state);

  return { ok: true, awakenedImmortal, newRealmName: nextRealm.fullName };
}

export function allocateAttributePoint(
  state: GameState,
  attr: keyof BaseAttributes,
  amount = 1
): boolean {
  if (!checkGlobalStateMutationAllowed(state, '分配属性点').allowed) {
    return false;
  }
  // 1. Validate attribute key against explicit whitelist (prevents prototype pollution / invalid keys)
  if (
    typeof attr !== 'string' ||
    !VALID_BASE_ATTRIBUTES.includes(attr) ||
    !Object.prototype.hasOwnProperty.call(state.baseAttributes, attr)
  ) {
    return false;
  }

  // 2. Reject non-finite, non-integer, zero, negative, or unsafe-integer amounts
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    !Number.isInteger(amount) ||
    amount <= 0 ||
    !Number.isSafeInteger(amount)
  ) {
    return false;
  }

  // 3. Sanitize current attribute & unspent point state against NaN/Infinity/negative/overflow tampering
  sanitizePlayerAttributes(state);

  const safeUnspent = state.unspentAttrPoints;
  const currentVal = state.baseAttributes[attr];

  // 4. Atomic check: never allow spending more than currently available points
  if (safeUnspent < amount) {
    return false;
  }

  // 5. Overflow protection: cap single attribute at MAX_SINGLE_BASE_ATTRIBUTE without wasting unspent points
  const remainingCapacity = MAX_SINGLE_BASE_ATTRIBUTE - currentVal;
  if (remainingCapacity <= 0) {
    return false;
  }

  const spend = Math.min(amount, remainingCapacity, safeUnspent);
  if (spend <= 0 || !Number.isSafeInteger(spend)) {
    return false;
  }

  const nextUnspent = safeUnspent - spend;
  const nextVal = currentVal + spend;

  // 6. Strict conservation & bounds invariant check (prevents duplication or negative underflow)
  if (
    !Number.isSafeInteger(nextUnspent) ||
    !Number.isSafeInteger(nextVal) ||
    nextUnspent < 0 ||
    nextVal > MAX_SINGLE_BASE_ATTRIBUTE ||
    nextUnspent + nextVal !== safeUnspent + currentVal
  ) {
    return false;
  }

  state.unspentAttrPoints = nextUnspent;
  state.baseAttributes[attr] = nextVal;

  const stats = computeDerivedStats(state);
  const hpGain = attr === 'constitution' ? spend * 14 : 0;
  if (Number.isFinite(hpGain) && hpGain > 0) {
    state.currentHp = Math.min(stats.maxHp, state.currentHp + hpGain);
  }
  return true;
}

export function useConsumableItem(
  state: GameState,
  uid: string,
  qty = 1
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '使用消耗品');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const entry = state.inventory.find((i) => i.uid === uid);
  if (!entry) return { ok: false, message: '未找到该物品。' };
  if (isPermanentlyNonDisposableItemId(entry.itemId)) {
    return { ok: false, message: '该物品为永久终局纪念信物，不可消耗使用。' };
  }
  const def = ITEMS[entry.itemId];
  if (!def?.consumeEffect) return { ok: false, message: '该物品不可直接使用。' };
  if (
    def.id === 'pill_v12_clear_origin_elixir' ||
    def.id === 'pill_v12_pure_lotus_dew'
  ) {
    return { ok: false, message: '第十二卷净蚀丹药请通过专用服药入口使用。' };
  }

  const eff = def.consumeEffect;
  const stats = computeDerivedStats(state);

  if (eff.unlockTechniqueId) {
    if (state.techniques[eff.unlockTechniqueId]) {
      // Already learned: add proficiency instead
      state.techniques[eff.unlockTechniqueId].proficiency += 120;
      removeItemFromInventory(state, def.id, 1);
      appendLog(
        state,
        'skill',
        `再次研读${def.name}，【${TECHNIQUES[eff.unlockTechniqueId]?.name}】熟练度 +120。`,
        'jade'
      );
      return { ok: true, message: '功法熟练度提升！' };
    }
    const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
    const equippedCount = Object.values(state.techniques).filter(
      (t) => t.equipped && isTechniqueActive(state, t.id)
    ).length;
    state.techniques[eff.unlockTechniqueId] = {
      id: eff.unlockTechniqueId,
      level: 1,
      proficiency: 0,
      equipped: equippedCount < maxSlots,
    };
    if (!state.codex.techniques.includes(eff.unlockTechniqueId)) {
      state.codex.techniques.push(eff.unlockTechniqueId);
    }
    removeItemFromInventory(state, def.id, 1);
    const techName = TECHNIQUES[eff.unlockTechniqueId]?.name ?? eff.unlockTechniqueId;
    appendLog(state, 'skill', `研读秘籍成功，习得武学【${techName}】！`, 'gold');
    return { ok: true, message: `习得【${techName}】！` };
  }

  const safeQty = Math.max(
    1,
    Math.min(entry.quantity, Math.floor(Number.isFinite(qty) ? qty : 1))
  );
  let consumedQty = safeQty;

  const msgParts: string[] = [];
  if (eff.beyondDaoBonus) {
    if (!state.beyondDaoBonuses) {
      state.beyondDaoBonuses = {
        atkPct: 0,
        defPct: 0,
        maxHpPct: 0,
        maxQiPct: 0,
        critDmgPct: 0,
        hitRatePct: 0,
        dodgeRatePct: 0,
      };
    }
    const bonusLabels: Record<NonNullable<typeof eff.beyondDaoBonus>, string> = {
      atkPct: '永久攻击力',
      defPct: '永久防御力',
      maxHpPct: '永久气血上限',
      maxQiPct: '永久灵力上限',
      critDmgPct: '永久暴击伤害',
      hitRatePct: '永久命中率',
      dodgeRatePct: '永久闪避率',
    };

    // WP-E14 ~ WP-E16: Unified Beyond Pill Cap Enforcement (zero clawback on legacy over-cap, partial batch remainder preserved)
    const pillCfg = getV12C06BeyondPillConfig();
    const bonusKeyToPillId: Record<NonNullable<typeof eff.beyondDaoBonus>, keyof typeof pillCfg.caps> = {
      atkPct: 'pill_beyond_atk',
      defPct: 'pill_beyond_def',
      maxHpPct: 'pill_beyond_hp',
      maxQiPct: 'pill_beyond_qi',
      critDmgPct: 'pill_beyond_critdmg',
      hitRatePct: 'pill_beyond_hit',
      dodgeRatePct: 'pill_beyond_dodge',
    };
    const matchedPillId = bonusKeyToPillId[eff.beyondDaoBonus];
    const cap = pillCfg.caps[matchedPillId];
    if (V12_C06_MODULE_WIRING.beyondPillCap && typeof cap === 'number') {
      const fromBonus = Math.max(
        0,
        Math.round((state.beyondDaoBonuses[eff.beyondDaoBonus] ?? 0) / 0.01 + 1e-6)
      );
      const fromC06 = Math.max(
        0,
        Math.floor(state.volume12?.c06?.beyondPillConsumed?.[matchedPillId] ?? 0)
      );
      const currentConsumed = Math.max(fromBonus, fromC06);
      if (currentConsumed >= cap) {
        return {
          ok: false,
          message: `【${def.name}】已达服用上限（${currentConsumed}/${cap}）${currentConsumed > cap ? '，历史超上限加成已完整保留' : ''}，无法继续服用。`,
        };
      }
      const remainingCap = cap - currentConsumed;
      consumedQty = Math.min(safeQty, remainingCap);
      const nextCount = currentConsumed + consumedQty;
      state.beyondDaoBonuses[eff.beyondDaoBonus] = Number(
        ((state.beyondDaoBonuses[eff.beyondDaoBonus] ?? 0) + 0.01 * consumedQty).toFixed(4)
      );
      if (state.volume12?.c06?.beyondPillConsumed) {
        state.volume12.c06.beyondPillConsumed[matchedPillId] = nextCount;
      }
      const leftover = safeQty - consumedQty;
      msgParts.push(
        `【祭道超脱】${bonusLabels[eff.beyondDaoBonus]} +${consumedQty}%（进度 ${nextCount}/${cap}${leftover > 0 ? `，剩余 ${leftover} 枚保留在背包` : ''}）`
      );
    } else {
      state.beyondDaoBonuses[eff.beyondDaoBonus] = Number(
        ((state.beyondDaoBonuses[eff.beyondDaoBonus] ?? 0) + 0.01 * consumedQty).toFixed(4)
      );
      msgParts.push(`【祭道之上·无视上限】${bonusLabels[eff.beyondDaoBonus]} +${consumedQty}%`);
    }
  }
  if (eff.healHp) {
    const totalHealHp = eff.healHp * consumedQty;
    state.currentHp = Math.min(stats.maxHp, state.currentHp + totalHealHp);
    msgParts.push(`气血 +${formatCompactCn(totalHealHp)}`);
  }
  if (eff.healQi) {
    const totalHealQi = eff.healQi * consumedQty;
    state.currentQi = Math.min(stats.maxQi, state.currentQi + totalHealQi);
    msgParts.push(`内力 +${formatCompactCn(totalHealQi)}`);
  }
  if (eff.cultivationXp) {
    const totalCult = eff.cultivationXp * consumedQty;
    state.cultivationXp += totalCult;
    msgParts.push(`修为 +${formatCompactCn(totalCult)}`);
  }
  if (eff.spiritStones) {
    const totalStones = eff.spiritStones * consumedQty;
    state.spiritRoot.spiritStones += totalStones;
    msgParts.push(`灵石 +${formatCompactCn(totalStones)}`);
  }
  if (eff.combatBuff) {
    const cb = ensureCombatBuildState(state);
    const b = eff.combatBuff;
    const addedSec = b.durationSec * consumedQty;
    const existing = cb.activeBuffs.find((x) => x.id === b.id);
    if (existing) {
      existing.remainingSec += addedSec;
    } else {
      cb.activeBuffs.push({
        id: b.id,
        name: b.name,
        remainingSec: addedSec,
        atkPct: b.atkPct,
        defPct: b.defPct,
        critRate: b.critRate,
        dodgeRate: b.dodgeRate,
        elementDmgPct: b.elementDmgPct,
      });
    }
    msgParts.push(`战斗增益【${b.name}】(+${addedSec}秒)`);
  }

  removeItemFromInventory(state, def.id, consumedQty);
  if (eff.beyondDaoBonus) {
    const nextStats = computeDerivedStats(state);
    state.currentHp = Math.min(nextStats.maxHp, Math.max(state.currentHp, Math.round(nextStats.maxHp * 0.5)));
    state.currentQi = Math.min(nextStats.maxQi, Math.max(state.currentQi, Math.round(nextStats.maxQi * 0.5)));
  }
  const qtySuffix = consumedQty > 1 ? ` ×${consumedQty}` : '';
  const summary = `使用【${def.name}${qtySuffix}】：${msgParts.join('，')}`;
  appendLog(state, 'system', summary, eff.beyondDaoBonus ? 'rare' : 'jade');
  return { ok: true, message: summary };
}

export function unlockTechnique(state: GameState, techId: string): boolean {
  const writeGate = checkGlobalStateMutationAllowed(state, '习得功法');
  if (!writeGate.allowed) return false;
  if (!TECHNIQUES[techId]) return false;
  if (state.techniques[techId]) return false;
  const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
  const equippedCount = Object.values(state.techniques).filter(
    (t) => t.equipped && isTechniqueActive(state, t.id)
  ).length;
  state.techniques[techId] = {
    id: techId,
    level: 1,
    proficiency: 0,
    equipped: isTechniqueActive(state, techId) && equippedCount < maxSlots,
  };
  if (!state.codex.techniques.includes(techId)) {
    state.codex.techniques.push(techId);
  }
  return true;
}

export function toggleTechniqueEquip(
  state: GameState,
  techId: string
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '运转/卸下功法');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const tp = state.techniques[techId];
  if (!tp) return { ok: false, reason: '尚未习得此功法。' };
  if (!isTechniqueActive(state, techId)) {
    return { ok: false, reason: '该扩展 Mod 功法在当前状态下未激活。' };
  }
  if (tp.equipped) {
    tp.equipped = false;
    return { ok: true };
  }
  const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
  const currentEquipped = Object.values(state.techniques).filter(
    (t) => t.equipped && isTechniqueActive(state, t.id)
  ).length;
  if (currentEquipped >= maxSlots) {
    return { ok: false, reason: `当前境界最多同时运转 ${maxSlots} 门功法，请先卸下其他功法。` };
  }
  tp.equipped = true;
  return { ok: true };
}

export function upgradeTechniqueLevel(
  state: GameState,
  techId: string
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '提升功法重数');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const tp = state.techniques[techId];
  const def = TECHNIQUES[techId];
  if (!tp || !def) return { ok: false, reason: '功法不存在。' };
  if (tp.level >= def.maxLevel) return { ok: false, reason: '此功法已修至圆满。' };

  const costCult = getTechniqueUpgradeCost(tp.level);
  if (state.cultivationXp < costCult) {
    return {
      ok: false,
      reason: `需要消耗 ${formatCompactCn(costCult)} 点修为方可突破功法重数。`,
    };
  }

  state.cultivationXp -= costCult;
  tp.level += 1;
  appendLog(state, 'skill', `功法精进：【${def.name}】提升至第 ${tp.level} 重！`, 'jade');
  return { ok: true };
}

export function refineSpiritRoot(
  state: GameState,
  element: ElementType
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '温养灵根');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  if (!state.spiritRoot.awakened) {
    return { ok: false, reason: '尚未觉醒五行灵根。' };
  }
  const idx = state.spiritRoot.roots.findIndex((r) => r.element === element);
  if (idx === -1) return { ok: false, reason: '未拥有该属性灵根。' };

  const costStones = 10;
  if (state.spiritRoot.spiritStones < costStones) {
    return { ok: false, reason: `温养灵根需要 ${costStones} 块灵石。` };
  }
  const { upgraded, didUpgrade } = upgradeSpiritRootQuality(state.spiritRoot.roots[idx]);
  if (!didUpgrade) {
    return { ok: false, reason: '此灵根已达天品极纯之境。' };
  }
  state.spiritRoot.spiritStones -= costStones;
  state.spiritRoot.roots[idx] = upgraded;
  appendLog(
    state,
    'realm',
    `灵石温养生效！【${ELEMENT_LABELS[element].name}灵根】晋升至${ROOT_QUALITY_META[upgraded.quality].name}（纯度 ${upgraded.purity}%）！`,
    'rare'
  );
  return { ok: true };
}

export function getCurrentRealm(state: GameState) {
  return getRealmByIndex(state.realmIndex);
}
