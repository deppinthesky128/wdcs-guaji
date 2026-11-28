import { ITEMS } from '../data/items';
import { MAPS, MONSTERS, NPCS } from '../data/maps';
import { ELEMENT_LABELS, getRealmByIndex, REALMS, ROOT_QUALITY_META } from '../data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from '../data/skills';
import { SECTS, TECHNIQUES } from '../data/techniques';
import { formatCompactCn } from '../format';
import { BaseAttributes, ElementType, GameState, SkillId } from '../types';
import { syncAllWorldLore } from './characterAppearanceSystem';
import { ensureCombatBuildState } from './combatBuildSystem';
import { rollSpiritRoots, upgradeSpiritRootQuality } from './elementSystem';
import { getItemCount, removeItemFromInventory } from './inventorySystem';
import {
  getDisplayItem,
  getDisplayMap,
  getDisplayRealm,
  isModEnabled,
} from './modSystem';
import {
  appendLog,
  checkAndGrantAchievements,
  notifyQuestEvent,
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

export {
  getAttributeAllocateIncrements,
  MAX_SINGLE_BASE_ATTRIBUTE,
  MAX_UNSPENT_ATTR_POINTS,
  sanitizePlayerAttributes,
};

export interface BreakthroughCheckItem {
  label: string;
  met: boolean;
  detail: string;
  itemId?: string;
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
  const gatherAct = GATHERING_ACTIONS.find((a) => a.outputItemId === itemId);
  if (gatherAct) {
    const skName = SKILLS[gatherAct.skillId]?.name ?? '采集';
    return {
      tab: 'skills',
      skillId: gatherAct.skillId,
      label: `前往${skName}`,
    };
  }

  // 2. Direct crafting / alchemy / immortal refining recipe
  const craftRec = CRAFTING_RECIPES.find((r) => r.outputItemId === itemId);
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

  // 3. Monster drops on an unlocked adventure map
  const droppingMobs = Object.values(MONSTERS).filter((m) =>
    m.drops.some((d) => d.itemId === itemId)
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
    checks.push({
      label: `破境试炼：击败${req.trialBossName ?? req.trialBossId}`,
      met: bossMet,
      detail: bossMet ? '已通过试炼' : '尚未击败',
    });
    if (!bossMet) reasons.push(`需先击败试炼首领「${req.trialBossName ?? req.trialBossId}」`);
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
  notifyQuestEvent(state, { type: 'realm', realmIndex: state.realmIndex });
  checkAndGrantAchievements(state);

  return { ok: true, awakenedImmortal, newRealmName: nextRealm.fullName };
}

export function allocateAttributePoint(
  state: GameState,
  attr: keyof BaseAttributes,
  amount = 1
): boolean {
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
  uid: string
): { ok: boolean; message: string } {
  const entry = state.inventory.find((i) => i.uid === uid);
  if (!entry) return { ok: false, message: '未找到该物品。' };
  const def = ITEMS[entry.itemId];
  if (!def?.consumeEffect) return { ok: false, message: '该物品不可直接使用。' };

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
    const equippedCount = Object.values(state.techniques).filter((t) => t.equipped).length;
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

  let msgParts: string[] = [];
  if (eff.healHp) {
    state.currentHp = Math.min(stats.maxHp, state.currentHp + eff.healHp);
    msgParts.push(`气血 +${eff.healHp}`);
  }
  if (eff.healQi) {
    state.currentQi = Math.min(stats.maxQi, state.currentQi + eff.healQi);
    msgParts.push(`内力 +${eff.healQi}`);
  }
  if (eff.cultivationXp) {
    state.cultivationXp += eff.cultivationXp;
    msgParts.push(`修为 +${eff.cultivationXp}`);
  }
  if (eff.spiritStones) {
    state.spiritRoot.spiritStones += eff.spiritStones;
    msgParts.push(`灵石 +${eff.spiritStones}`);
  }
  if (eff.combatBuff) {
    const cb = ensureCombatBuildState(state);
    const b = eff.combatBuff;
    const existing = cb.activeBuffs.find((x) => x.id === b.id);
    if (existing) {
      existing.remainingSec = b.durationSec;
    } else {
      cb.activeBuffs.push({
        id: b.id,
        name: b.name,
        remainingSec: b.durationSec,
        atkPct: b.atkPct,
        defPct: b.defPct,
        critRate: b.critRate,
        dodgeRate: b.dodgeRate,
        elementDmgPct: b.elementDmgPct,
      });
    }
    msgParts.push(`战斗增益【${b.name}】(${b.durationSec}秒)`);
  }

  removeItemFromInventory(state, def.id, 1);
  const summary = `使用【${def.name}】：${msgParts.join('，')}`;
  appendLog(state, 'system', summary, 'jade');
  return { ok: true, message: summary };
}

export function unlockTechnique(state: GameState, techId: string): boolean {
  if (!TECHNIQUES[techId]) return false;
  if (state.techniques[techId]) return false;
  const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
  const equippedCount = Object.values(state.techniques).filter((t) => t.equipped).length;
  state.techniques[techId] = {
    id: techId,
    level: 1,
    proficiency: 0,
    equipped: equippedCount < maxSlots,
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
  const tp = state.techniques[techId];
  if (!tp) return { ok: false, reason: '尚未习得此功法。' };
  if (tp.equipped) {
    tp.equipped = false;
    return { ok: true };
  }
  const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
  const currentEquipped = Object.values(state.techniques).filter((t) => t.equipped).length;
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
  const tp = state.techniques[techId];
  const def = TECHNIQUES[techId];
  if (!tp || !def) return { ok: false, reason: '功法不存在。' };
  if (tp.level >= def.maxLevel) return { ok: false, reason: '此功法已修至圆满。' };

  const costCult = Math.floor(60 * Math.pow(tp.level, 1.55));
  if (state.cultivationXp < costCult) {
    return { ok: false, reason: `需要消耗 ${costCult} 点修为方可突破功法重数。` };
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
