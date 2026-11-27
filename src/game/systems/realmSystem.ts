import { ITEMS } from '../data/items';
import { ELEMENT_LABELS, getRealmByIndex, REALMS, ROOT_QUALITY_META } from '../data/realms';
import { TECHNIQUES } from '../data/techniques';
import { BaseAttributes, ElementType, GameState } from '../types';
import { rollSpiritRoots, upgradeSpiritRootQuality } from './elementSystem';
import { getItemCount, removeItemFromInventory } from './inventorySystem';
import {
  appendLog,
  checkAndGrantAchievements,
  notifyQuestEvent,
  syncUnlockedMaps,
} from './questSystem';
import { computeDerivedStats, getUnlockedTechniqueSlots } from './statsSystem';

export interface BreakthroughCheckResult {
  canBreakthrough: boolean;
  isMaxRealm: boolean;
  nextRealmName: string;
  reasons: string[];
  checks: { label: string; met: boolean; detail: string }[];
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

  const nextRealm = REALMS[state.realmIndex + 1];
  const req = nextRealm.breakthroughReq;
  const checks: { label: string; met: boolean; detail: string }[] = [];
  const reasons: string[] = [];

  const xpMet = state.cultivationXp >= req.cultivationXp;
  checks.push({
    label: '境界修为',
    met: xpMet,
    detail: `${Math.floor(state.cultivationXp)} / ${req.cultivationXp}`,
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
      const itemName = ITEMS[itemReq.itemId]?.name ?? itemReq.itemId;
      checks.push({
        label: `突破灵材：${itemName}`,
        met: itemMet,
        detail: `${owned} / ${itemReq.count}`,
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
  state.unspentAttrPoints += nextRealm.bonuses.attrPoints;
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
  const spend = Math.min(state.unspentAttrPoints, Math.max(1, amount));
  if (spend <= 0) return false;
  state.unspentAttrPoints -= spend;
  state.baseAttributes[attr] += spend;
  const stats = computeDerivedStats(state);
  state.currentHp = Math.min(stats.maxHp, state.currentHp + (attr === 'constitution' ? spend * 14 : 0));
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

  removeItemFromInventory(state, def.id, 1);
  const summary = `使用【${def.name}】：${msgParts.join('，')}`;
  appendLog(state, 'system', summary, 'jade');
  return { ok: true, message: summary };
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
