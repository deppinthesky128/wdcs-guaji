import { COMBAT_STYLES } from '../data/combatStylesData';
import { EXTRA_RING_SLOTS, INITIAL_15_SLOTS, ITEMS, RARITY_META } from '../data/items';
import { MAPS } from '../data/maps';
import {
  CombatStyleId,
  CraftingRecipe,
  EquipmentAffix,
  EquipmentSlot,
  GameState,
  InventoryItem,
  ItemRarity,
} from '../types';
import { addSkillXp } from './skillSystem';
import { computeDerivedStats, getUnlockedRingCount } from './statsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

let uidSeq = 1;
export function createUid(prefix = 'it', now?: number): string {
  uidSeq += 1;
  const ts = typeof now === 'number' && Number.isFinite(now) ? now : Date.now();
  return `${prefix}_${ts.toString(36)}_${uidSeq.toString(36)}`;
}

const AFFIX_POOL: {
  stat: EquipmentAffix['stat'];
  label: string;
  base: number;
  isPct?: boolean;
}[] = [
  { stat: 'atk', label: '攻击力', base: 4 },
  { stat: 'def', label: '防御力', base: 3 },
  { stat: 'maxHp', label: '生命值', base: 28 },
  { stat: 'critRate', label: '暴击率', base: 0.015, isPct: true },
  { stat: 'dodgeRate', label: '闪避率', base: 0.015, isPct: true },
  { stat: 'attackSpeed', label: '攻击速度', base: 0.04, isPct: true },
  { stat: 'strength', label: '力量', base: 2 },
  { stat: 'constitution', label: '体魄', base: 2 },
  { stat: 'agility', label: '身法', base: 2 },
  { stat: 'boneRoot', label: '根骨', base: 2 },
  { stat: 'comprehension', label: '悟性', base: 2 },
  { stat: 'metalDmg', label: '金行伤害', base: 6 },
  { stat: 'woodDmg', label: '木行伤害', base: 6 },
  { stat: 'waterDmg', label: '水行伤害', base: 6 },
  { stat: 'fireDmg', label: '火行伤害', base: 6 },
  { stat: 'earthDmg', label: '土行伤害', base: 6 },
  // Stage 6 combat style specialized affixes
  { stat: 'swordQiDmg', label: '剑气伤害', base: 8 },
  { stat: 'comboRate', label: '连击率', base: 0.02, isPct: true },
  { stat: 'armorPen', label: '破甲穿透', base: 0.025, isPct: true },
  { stat: 'executeDmg', label: '残血斩杀', base: 0.03, isPct: true },
  { stat: 'dmgReduction', label: '伤害减免', base: 0.015, isPct: true },
  { stat: 'counterDmg', label: '反击伤害', base: 0.03, isPct: true },
  { stat: 'moveSpeed', label: '身法移速', base: 4 },
  { stat: 'qiRegen', label: '灵气恢复', base: 1.5 },
  { stat: 'spellCrit', label: '法术暴击', base: 0.02, isPct: true },
  { stat: 'elementPen', label: '属性穿透', base: 0.025, isPct: true },
];

const RARITY_LADDER: ItemRarity[] = [
  'common',
  'uncommon',
  'fine',
  'rare',
  'epic',
  'legendary',
  'artifact',
  'immortal',
  'primordial',
];

export function rollEquipmentRarity(
  baseRarity: ItemRarity,
  upgradeChance = 0,
  rng: () => number = Math.random
): ItemRarity {
  let idx = RARITY_LADDER.indexOf(baseRarity);
  if (idx < 0) idx = 0;
  if (upgradeChance > 0 && rng() < upgradeChance && idx < RARITY_LADDER.length - 1) {
    idx += 1;
  }
  if (upgradeChance > 0.25 && rng() < upgradeChance * 0.25 && idx < RARITY_LADDER.length - 1) {
    idx += 1;
  }
  return RARITY_LADDER[idx];
}

export function generateEquipmentAffixes(
  rarity: ItemRarity,
  reqRealmIndex = 0,
  rng: () => number = Math.random
): EquipmentAffix[] {
  const count = RARITY_META[rarity]?.affixCount ?? 0;
  if (count <= 0) return [];
  const scale = 1 + reqRealmIndex * 0.45;
  const chosen: EquipmentAffix[] = [];
  const pool = [...AFFIX_POOL];

  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    const pick = pool.splice(idx, 1)[0];
    const rollFactor = 0.8 + rng() * 0.6;
    const rawVal = pick.isPct
      ? Number((pick.base * (1 + reqRealmIndex * 0.12) * rollFactor).toFixed(3))
      : Math.max(1, Math.round(pick.base * scale * rollFactor));
    const formatted = pick.isPct ? `+${(rawVal * 100).toFixed(1)}%` : `+${rawVal}`;
    chosen.push({
      id: createUid('af'),
      stat: pick.stat,
      value: rawVal,
      label: `${pick.label} ${formatted}`,
    });
  }
  return chosen;
}

export function addItemToInventory(
  state: GameState,
  itemId: string,
  quantity = 1,
  options?: { rarityOverride?: ItemRarity; upgradeChance?: number; rng?: () => number }
): InventoryItem | null {
  if (!state || !Array.isArray(state.inventory) || itemId?.startsWith?.('relic_xii_')) return null;
  const def = ITEMS[itemId];
  if (!def || typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity <= 0) {
    return null;
  }

  const commitCodexRegistration = () => {
    if (Array.isArray(state.codex?.items) && !state.codex.items.includes(itemId)) {
      state.codex.items.push(itemId);
    }
  };

  if (def.stackable) {
    const existing = state.inventory.find((i) => i.itemId === itemId);
    const currentTotal = getItemCount(state, itemId);
    if (
      !Number.isSafeInteger(currentTotal) ||
      currentTotal < 0 ||
      quantity > Number.MAX_SAFE_INTEGER - currentTotal
    ) {
      return null;
    }
    if (existing) {
      if (
        typeof existing.quantity !== 'number' ||
        !Number.isSafeInteger(existing.quantity) ||
        existing.quantity < 0 ||
        quantity > Number.MAX_SAFE_INTEGER - existing.quantity
      ) {
        return null;
      }
      commitCodexRegistration();
      existing.quantity += quantity;
      return existing;
    }
    const created: InventoryItem = {
      uid: createUid('st'),
      itemId,
      quantity,
      rarity: def.rarity,
      locked: false,
    };
    commitCodexRegistration();
    state.inventory.push(created);
    return created;
  }

  // Non-stackable equipment (bound batch size & pre-build before mutating codex/inventory)
  if (quantity > 10_000) {
    return null;
  }
  const batch: InventoryItem[] = [];
  for (let i = 0; i < quantity; i++) {
    const rarity =
      options?.rarityOverride ??
      rollEquipmentRarity(def.rarity, options?.upgradeChance ?? 0.08, options?.rng);
    const affixes = generateEquipmentAffixes(rarity, def.reqRealmIndex ?? 0, options?.rng);
    batch.push({
      uid: createUid('eq'),
      itemId,
      quantity: 1,
      rarity,
      locked: false,
      affixes,
      enhanceLevel: 0,
    });
  }
  if (batch.length === 0) return null;
  commitCodexRegistration();
  state.inventory.push(...batch);
  return batch[batch.length - 1];
}

export function getItemCount(state: GameState, itemId: string): number {
  return state.inventory
    .filter((i) => i.itemId === itemId)
    .reduce((sum, i) => sum + i.quantity, 0);
}

export const countItemInInventory = getItemCount;

/**
 * FINAL-FIX (WP-FIX-06 / C06-FINAL-A02):
 * Explicit permanently non-disposable item authority by exact item ID.
 * Never blanket-bans all `sellPrice === 0` items; protects memorial/token items
 * regardless of `locked` state across sell, batch-sell, dismantle, crafting, discard, and consumption.
 */
export const PERMANENTLY_NON_DISPOSABLE_ITEM_IDS: ReadonlySet<string> = new Set([
  'item_v12_c06_eternal_sacrifice_token',
]);

export function isPermanentlyNonDisposableItemId(itemId: string | undefined | null): boolean {
  return typeof itemId === 'string' && PERMANENTLY_NON_DISPOSABLE_ITEM_IDS.has(itemId);
}

export function removeItemFromInventory(
  state: GameState,
  itemId: string,
  quantity: number
): boolean {
  if (isPermanentlyNonDisposableItemId(itemId)) return false;
  if (getItemCount(state, itemId) < quantity) return false;
  let remaining = quantity;
  for (let i = state.inventory.length - 1; i >= 0 && remaining > 0; i--) {
    const entry = state.inventory[i];
    if (entry.itemId !== itemId) continue;
    if (entry.quantity <= remaining) {
      remaining -= entry.quantity;
      state.inventory.splice(i, 1);
    } else {
      entry.quantity -= remaining;
      remaining = 0;
    }
  }
  return true;
}

export const ALL_EQUIPMENT_SLOTS_ORDER: readonly EquipmentSlot[] = [
  ...INITIAL_15_SLOTS,
  ...EXTRA_RING_SLOTS,
];

export function isNonStackableEquipmentId(itemId: string): boolean {
  const def = ITEMS[itemId];
  return Boolean(def && !def.stackable && def.category === 'equipment');
}

export function findEquippedSlotByItemId(
  state: GameState,
  itemId: string
): EquipmentSlot | null {
  for (const slot of ALL_EQUIPMENT_SLOTS_ORDER) {
    if (state.equipment[slot]?.itemId === itemId) {
      return slot;
    }
  }
  return null;
}

export function countEquippedByItemId(state: GameState, itemId: string): number {
  let count = 0;
  for (const slot of ALL_EQUIPMENT_SLOTS_ORDER) {
    if (state.equipment[slot]?.itemId === itemId) {
      count += 1;
    }
  }
  return count;
}

export function getCraftingAvailableItemCount(
  state: GameState,
  itemId: string
): { total: number; inBag: number; equipped: number } {
  if (isPermanentlyNonDisposableItemId(itemId)) {
    return { total: 0, inBag: 0, equipped: 0 };
  }
  const inBag = getItemCount(state, itemId);
  const equipped = isNonStackableEquipmentId(itemId) ? countEquippedByItemId(state, itemId) : 0;
  return {
    total: inBag + equipped,
    inBag,
    equipped,
  };
}

export function hasCraftingIngredients(
  state: GameState,
  recipe: CraftingRecipe
): { ok: boolean; missingIngredient?: { itemId: string; count: number } } {
  for (const ing of recipe.ingredients) {
    if (getCraftingAvailableItemCount(state, ing.itemId).total < ing.count) {
      return { ok: false, missingIngredient: ing };
    }
  }
  return { ok: true };
}

export interface ConsumedEquippedSlotRecord {
  slot: EquipmentSlot;
  locked: boolean;
}

function removeFromInventoryPreferUnlocked(
  state: GameState,
  itemId: string,
  quantity: number
): number {
  if (isPermanentlyNonDisposableItemId(itemId)) return 0;
  let remaining = quantity;
  for (let pass = 0; pass < 2 && remaining > 0; pass++) {
    const targetLocked = pass === 1;
    for (let i = state.inventory.length - 1; i >= 0 && remaining > 0; i--) {
      const entry = state.inventory[i];
      if (entry.itemId !== itemId || Boolean(entry.locked) !== targetLocked) continue;
      if (entry.quantity <= remaining) {
        remaining -= entry.quantity;
        state.inventory.splice(i, 1);
      } else {
        entry.quantity -= remaining;
        remaining = 0;
      }
    }
  }
  return quantity - remaining;
}

/**
 * Consumes recipe ingredients:
 * - Stackable materials are skipped if `preservedStackables` is true (mastery preserve proc).
 * - Non-stackable equipment prerequisites are ALWAYS consumed (never duplicated by mastery preserve),
 *   preferring unequipped inventory copies first and falling back to equipped slots (including all 6 rings).
 */
export function consumeCraftingIngredients(
  state: GameState,
  recipe: CraftingRecipe,
  preservedStackables = false
): { consumedEquippedSlots: ConsumedEquippedSlotRecord[] } {
  const consumedEquippedSlots: ConsumedEquippedSlotRecord[] = [];

  for (const ing of recipe.ingredients) {
    const isEquip = isNonStackableEquipmentId(ing.itemId);
    if (preservedStackables && !isEquip) {
      continue;
    }

    if (!isEquip) {
      removeItemFromInventory(state, ing.itemId, ing.count);
      continue;
    }

    const removedBag = removeFromInventoryPreferUnlocked(state, ing.itemId, ing.count);
    let remaining = ing.count - removedBag;
    while (remaining > 0) {
      const eqSlot = findEquippedSlotByItemId(state, ing.itemId);
      if (!eqSlot) break;
      const eqEntry = state.equipment[eqSlot];
      consumedEquippedSlots.push({
        slot: eqSlot,
        locked: Boolean(eqEntry?.locked),
      });
      delete state.equipment[eqSlot];
      remaining -= 1;
    }
  }

  return { consumedEquippedSlots };
}

export function areSlotsCompatibleForInPlaceUpgrade(
  consumedSlot: EquipmentSlot,
  outputSlot: EquipmentSlot
): boolean {
  if (consumedSlot === outputSlot) return true;
  return consumedSlot.startsWith('ring') && outputSlot.startsWith('ring');
}

export function placeCraftedEquipmentInSlot(
  state: GameState,
  craftedItem: InventoryItem,
  targetSlot: EquipmentSlot,
  preserveLocked = false
): boolean {
  const idx = state.inventory.findIndex((i) => i.uid === craftedItem.uid);
  if (idx !== -1) {
    state.inventory.splice(idx, 1);
  }
  craftedItem.locked = preserveLocked;
  state.equipment[targetSlot] = craftedItem;
  return true;
}

const ALL_VALID_EQUIPMENT_SLOTS: ReadonlySet<string> = new Set([
  ...INITIAL_15_SLOTS,
  ...EXTRA_RING_SLOTS,
]);

export const V12_RING_AUTO_EQUIP_PRIORITY: readonly EquipmentSlot[] = [
  'ring2',
  'ring5',
  'ring6',
  'ring1',
  'ring3',
  'ring4',
];

export const V12_PROTECTED_RING_ITEM_IDS: readonly string[] = [
  'eq_v11_beginningless_ring',
  'eq_mod_bone_seal_ring',
  'eq_mod_bone_ruler_ring',
];

export function isProtectedRingItemId(itemId: string | undefined | null): boolean {
  return typeof itemId === 'string' && V12_PROTECTED_RING_ITEM_IDS.includes(itemId);
}

export interface EquipInventoryItemOptions {
  targetSlot?: EquipmentSlot;
  allowProtectedOverride?: boolean;
}

export function resolveEquipmentTargetSlot(
  state: GameState,
  itemSlot: EquipmentSlot
): EquipmentSlot | null {
  const isRing = itemSlot.startsWith('ring');
  if (!isRing) return itemSlot;

  const unlockedCount = getUnlockedRingCount(state.realmIndex);
  const allRingSlots: EquipmentSlot[] = ['ring1', 'ring2', ...EXTRA_RING_SLOTS];
  const unlockedSet = new Set<EquipmentSlot>(allRingSlots.slice(0, unlockedCount));

  // Prefer empty unlocked ring slots in safe priority: ring2 -> ring5 -> ring6 -> ring1 -> ring3 -> ring4
  // Never fall back to overwriting ring1 or any occupied ring slot.
  const empty = V12_RING_AUTO_EQUIP_PRIORITY.find(
    (slot) => unlockedSet.has(slot) && !state.equipment[slot]
  );
  return empty ?? null;
}

export function equipInventoryItem(
  state: GameState,
  uid: string,
  options?: EquipInventoryItemOptions
): { ok: boolean; reason?: string; slot?: EquipmentSlot } {
  const writeGate = checkGlobalStateMutationAllowed(state, '穿戴装备');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const idx = state.inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return { ok: false, reason: '未在行囊中找到该物品。' };

  const item = state.inventory[idx];
  const def = ITEMS[item.itemId];
  if (!def || def.category !== 'equipment' || !def.slot) {
    return { ok: false, reason: '该物品不是可穿戴装备。' };
  }
  if ((def.reqRealmIndex ?? 0) > state.realmIndex) {
    return { ok: false, reason: '当前境界不足，尚无法驾驭此件装备。' };
  }

  const isRing = def.slot.startsWith('ring');
  let targetSlot: EquipmentSlot | null = null;

  if (options?.targetSlot !== undefined) {
    const requestedSlot = options.targetSlot;
    if (!ALL_VALID_EQUIPMENT_SLOTS.has(requestedSlot)) {
      return { ok: false, reason: `目标装备槽位非法：${String(requestedSlot)}。` };
    }
    if (isRing) {
      if (!requestedSlot.startsWith('ring')) {
        return { ok: false, reason: `装备类型不匹配：【${def.name}】仅可装备至戒孔，不可放入 ${requestedSlot}。` };
      }
      const unlockedCount = getUnlockedRingCount(state.realmIndex);
      const allRingSlots: EquipmentSlot[] = ['ring1', 'ring2', ...EXTRA_RING_SLOTS];
      const unlockedSet = new Set<EquipmentSlot>(allRingSlots.slice(0, unlockedCount));
      if (!unlockedSet.has(requestedSlot)) {
        return { ok: false, reason: `目标戒孔【${requestedSlot}】当前境界尚未解锁，无法穿戴。` };
      }
    } else if (requestedSlot !== def.slot) {
      return {
        ok: false,
        reason: `装备类型不匹配：【${def.name}】所属槽位为 ${def.slot}，不可放入 ${requestedSlot}。`,
      };
    }

    const existing = state.equipment[requestedSlot];
    if (existing && isProtectedRingItemId(existing.itemId) && options.allowProtectedOverride !== true) {
      return {
        ok: false,
        reason: `目标戒孔【${requestedSlot}】当前装备受保护历史关键戒指【${ITEMS[existing.itemId]?.name ?? existing.itemId}】，必须显式确认覆盖方能替换。`,
      };
    }
    targetSlot = requestedSlot;
  } else {
    targetSlot = resolveEquipmentTargetSlot(state, def.slot);
    if (!targetSlot) {
      if (isRing) {
        const unlockedCount = getUnlockedRingCount(state.realmIndex);
        const allRingSlots: EquipmentSlot[] = ['ring1', 'ring2', ...EXTRA_RING_SLOTS];
        const hasProtectedEquipped = allRingSlots
          .slice(0, unlockedCount)
          .some((rs) => isProtectedRingItemId(state.equipment[rs]?.itemId));
        return {
          ok: false,
          reason: hasProtectedEquipped
            ? '所有已解锁戒孔均已满员，自动穿戴已拦截（禁止静默覆盖已装备及受保护历史关键戒指），请先卸下或显式指定替换目标戒孔。'
            : '所有已解锁戒孔均已满员，无法自动穿戴新戒指，请先卸下某戒孔或显式指定替换目标。',
        };
      }
      return { ok: false, reason: '暂无可用装备槽位。' };
    }
  }

  state.inventory.splice(idx, 1);
  const prev = state.equipment[targetSlot];
  if (prev) {
    state.inventory.push(prev);
  }
  state.equipment[targetSlot] = item;
  return { ok: true, slot: targetSlot };
}

export function unequipSlot(state: GameState, slot: EquipmentSlot): boolean {
  const writeGate = checkGlobalStateMutationAllowed(state, '卸下装备');
  if (!writeGate.allowed) return false;
  const eq = state.equipment[slot];
  if (!eq) return false;
  delete state.equipment[slot];
  state.inventory.push(eq);
  return true;
}

export function sellInventoryItem(
  state: GameState,
  uid: string,
  count = 1
): { ok: boolean; copperGained: number; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '出售物品');
  if (!writeGate.allowed) {
    return { ok: false, copperGained: 0, reason: writeGate.reason };
  }
  const idx = state.inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return { ok: false, copperGained: 0, reason: '物品不存在。' };
  const entry = state.inventory[idx];
  if (isPermanentlyNonDisposableItemId(entry.itemId)) {
    return { ok: false, copperGained: 0, reason: '该物品为永久终局纪念信物，不可出售。' };
  }
  if (entry.itemId.startsWith('relic_xii_') || entry.locked) return { ok: false, copperGained: 0, reason: '物品已锁定，请先解锁。' };

  const def = ITEMS[entry.itemId];
  if (!def) return { ok: false, copperGained: 0, reason: '无效物品。' };

  const sellQty = Math.min(entry.quantity, Math.max(1, count));
  const rarityMult = RARITY_META[entry.rarity]?.statMult ?? 1;
  const unitPrice = Math.max(1, Math.round(def.sellPrice * rarityMult));
  const totalCopper = unitPrice * sellQty;

  if (sellQty >= entry.quantity) {
    state.inventory.splice(idx, 1);
  } else {
    entry.quantity -= sellQty;
  }
  state.copper += totalCopper;
  return { ok: true, copperGained: totalCopper };
}

export function isRarityWithinCeiling(
  rarity: ItemRarity,
  maxRarity: ItemRarity | 'all'
): boolean {
  if (maxRarity === 'all') return true;
  const idx = RARITY_LADDER.indexOf(rarity);
  const maxIdx = RARITY_LADDER.indexOf(maxRarity);
  if (idx < 0 || maxIdx < 0) return false;
  return idx <= maxIdx;
}

export function countMatchingUnlockedEquipment(
  state: GameState,
  maxRarity: ItemRarity | 'all' = 'all'
): number {
  let count = 0;
  for (const entry of state.inventory) {
    if (isPermanentlyNonDisposableItemId(entry.itemId)) continue;
    const def = ITEMS[entry.itemId];
    if (!def || def.category !== 'equipment') continue;
    if (entry.locked) continue;
    if (!isRarityWithinCeiling(entry.rarity, maxRarity)) continue;
    count += 1;
  }
  return count;
}

export function batchSellUnlockedEquipment(
  state: GameState,
  maxRarity: ItemRarity | 'all' = 'all'
): {
  soldCount: number;
  copperGained: number;
} {
  if (!checkGlobalStateMutationAllowed(state, '批量出售装备').allowed) {
    return { soldCount: 0, copperGained: 0 };
  }
  let soldCount = 0;
  let copperGained = 0;
  for (let i = state.inventory.length - 1; i >= 0; i--) {
    const entry = state.inventory[i];
    if (isPermanentlyNonDisposableItemId(entry.itemId)) continue;
    const def = ITEMS[entry.itemId];
    if (!def || def.category !== 'equipment') continue;
    if (entry.locked) continue;
    if (!isRarityWithinCeiling(entry.rarity, maxRarity)) continue;
    const rarityMult = RARITY_META[entry.rarity]?.statMult ?? 1;
    const unitPrice = Math.max(1, Math.round(def.sellPrice * rarityMult));
    copperGained += unitPrice;
    soldCount += 1;
    state.inventory.splice(i, 1);
  }
  state.copper += copperGained;
  return { soldCount, copperGained };
}

export function batchSellUnlockedCommonEquipment(state: GameState): {
  soldCount: number;
  copperGained: number;
} {
  return batchSellUnlockedEquipment(state, 'common');
}

const LEATHER_CLOTH_SLOTS = new Set<EquipmentSlot>([
  'top',
  'bottom',
  'shoes',
  'belt',
  'cloak',
  'shoulder',
  'helmet',
]);

export function getDismantleYield(
  item: InventoryItem
): { materials: { itemId: string; quantity: number }[]; xp: number } {
  const def = ITEMS[item.itemId];
  if (!def || def.category !== 'equipment') {
    return { materials: [], xp: 0 };
  }

  const rarityIdx = Math.max(0, RARITY_LADDER.indexOf(item.rarity));
  const reqRealm = def.reqRealmIndex ?? 0;
  const qtyBase = Math.max(1, 1 + Math.floor((rarityIdx + 1) / 2));
  const materials: { itemId: string; quantity: number }[] = [];

  if (item.itemId.startsWith('eq_v11_')) {
    materials.push({ itemId: 'mat_v11_sky_gold_grain', quantity: Math.max(2, qtyBase) });
    materials.push({ itemId: 'mat_v11_origin_rune_plate', quantity: Math.max(1, qtyBase - 1) });
  } else if (reqRealm >= 13 || rarityIdx >= 7) {
    materials.push({ itemId: 'ore_spirit_jade', quantity: Math.max(1, qtyBase - 1) });
    materials.push({ itemId: 'ore_xuan_iron', quantity: qtyBase });
  } else if (reqRealm >= 6 || rarityIdx >= 4) {
    materials.push({ itemId: 'ore_xuan_iron', quantity: qtyBase });
    if (reqRealm >= 7 || rarityIdx >= 5) {
      materials.push({ itemId: 'mat_demon_core', quantity: 1 });
    }
  } else if (reqRealm >= 3 || rarityIdx >= 2) {
    materials.push({ itemId: 'ore_silver', quantity: qtyBase });
    if (def.slot && LEATHER_CLOTH_SLOTS.has(def.slot)) {
      materials.push({ itemId: 'mat_beast_hide', quantity: Math.max(1, qtyBase - 1) });
    }
  } else if (reqRealm >= 1 || rarityIdx >= 1) {
    const primary =
      def.slot && LEATHER_CLOTH_SLOTS.has(def.slot) ? 'mat_beast_hide' : 'ore_iron';
    materials.push({ itemId: primary, quantity: qtyBase });
  } else {
    if (item.itemId === 'eq_bamboo_sword') {
      materials.push({ itemId: 'wood_bamboo', quantity: qtyBase + 1 });
    } else if (def.slot && LEATHER_CLOTH_SLOTS.has(def.slot)) {
      materials.push({ itemId: 'mat_beast_hide', quantity: qtyBase });
    } else {
      materials.push({ itemId: 'ore_copper', quantity: qtyBase });
    }
  }

  const xp = Math.max(4, (rarityIdx + 1) * 5 + reqRealm * 3);
  return { materials, xp };
}

export function dismantleEquipmentItem(
  state: GameState,
  uid: string
): {
  ok: boolean;
  materialsGained: { itemId: string; name: string; quantity: number }[];
  xpGained: number;
  reason?: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '分解装备');
  if (!writeGate.allowed) {
    return { ok: false, materialsGained: [], xpGained: 0, reason: writeGate.reason };
  }
  const idx = state.inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return { ok: false, materialsGained: [], xpGained: 0, reason: '物品不存在。' };
  const entry = state.inventory[idx];
  if (isPermanentlyNonDisposableItemId(entry.itemId)) {
    return { ok: false, materialsGained: [], xpGained: 0, reason: '该物品为永久终局纪念信物，不可分解。' };
  }
  if (entry.locked) {
    return { ok: false, materialsGained: [], xpGained: 0, reason: '物品已锁定，请先解锁。' };
  }
  const def = ITEMS[entry.itemId];
  if (!def || def.category !== 'equipment') {
    return { ok: false, materialsGained: [], xpGained: 0, reason: '只有装备可以分解。' };
  }

  const { materials, xp } = getDismantleYield(entry);
  state.inventory.splice(idx, 1);

  const gained: { itemId: string; name: string; quantity: number }[] = [];
  for (const m of materials) {
    addItemToInventory(state, m.itemId, m.quantity);
    gained.push({
      itemId: m.itemId,
      name: ITEMS[m.itemId]?.name ?? m.itemId,
      quantity: m.quantity,
    });
  }

  const skillKey = state.stage === 'immortal' ? 'artifactForging' : 'forging';
  if (state.skills[skillKey]) {
    const res = addSkillXp(state.skills[skillKey], xp);
    state.skills[skillKey] = res.next;
  }

  return { ok: true, materialsGained: gained, xpGained: xp };
}

export function batchDismantleUnlockedEquipment(
  state: GameState,
  maxRarity: ItemRarity | 'all' = 'all'
): {
  dismantledCount: number;
  materialsGained: { itemId: string; name: string; quantity: number }[];
  xpGained: number;
} {
  if (!checkGlobalStateMutationAllowed(state, '批量分解装备').allowed) {
    return { dismantledCount: 0, materialsGained: [], xpGained: 0 };
  }
  let dismantledCount = 0;
  let xpGained = 0;
  const matTotals = new Map<string, number>();

  for (let i = state.inventory.length - 1; i >= 0; i--) {
    const entry = state.inventory[i];
    if (isPermanentlyNonDisposableItemId(entry.itemId)) continue;
    const def = ITEMS[entry.itemId];
    if (!def || def.category !== 'equipment') continue;
    if (entry.locked) continue;
    if (!isRarityWithinCeiling(entry.rarity, maxRarity)) continue;

    const { materials, xp } = getDismantleYield(entry);
    state.inventory.splice(i, 1);
    dismantledCount += 1;
    xpGained += xp;

    for (const m of materials) {
      matTotals.set(m.itemId, (matTotals.get(m.itemId) ?? 0) + m.quantity);
    }
  }

  const materialsGained: { itemId: string; name: string; quantity: number }[] = [];
  for (const [itemId, quantity] of matTotals.entries()) {
    addItemToInventory(state, itemId, quantity);
    materialsGained.push({
      itemId,
      name: ITEMS[itemId]?.name ?? itemId,
      quantity,
    });
  }

  if (xpGained > 0) {
    const skillKey = state.stage === 'immortal' ? 'artifactForging' : 'forging';
    if (state.skills[skillKey]) {
      const res = addSkillXp(state.skills[skillKey], xpGained);
      state.skills[skillKey] = res.next;
    }
  }

  return { dismantledCount, materialsGained, xpGained };
}

function evaluateStateBenefit(state: GameState, styleId?: CombatStyleId): number {
  const effectiveStyle: CombatStyleId = styleId ?? state.combatBuild?.activeStyleId ?? 'sword';
  const w = (COMBAT_STYLES[effectiveStyle] ?? COMBAT_STYLES.sword).equipWeights;
  const d = computeDerivedStats(state);
  const totalEl =
    d.elementDmg.metal +
    d.elementDmg.wood +
    d.elementDmg.water +
    d.elementDmg.fire +
    d.elementDmg.earth;

  return (
    d.atk * w.atk +
    d.def * w.def +
    d.maxHp * w.maxHp +
    d.critRate * w.critRate +
    d.dodgeRate * w.dodgeRate +
    d.attackSpeed * w.attackSpeed +
    totalEl * w.elementDmg +
    d.swordQiDmg * w.swordQiDmg +
    d.comboRate * w.comboRate +
    d.armorPen * w.armorPen +
    d.executeDmg * w.executeDmg +
    d.dmgReduction * w.dmgReduction +
    d.counterDmg * w.counterDmg +
    d.moveSpeed * w.moveSpeed +
    d.qiRegen * w.qiRegen +
    d.spellCrit * w.spellCrit +
    d.elementPen * w.elementPen +
    d.cultivationRate * 4 +
    d.critDmg * 20
  );
}

export function evaluateEquipmentMarginalScore(
  state: GameState,
  item: InventoryItem,
  targetSlot?: EquipmentSlot,
  styleId?: CombatStyleId
): number {
  const def = ITEMS[item.itemId];
  if (!def || def.category !== 'equipment' || !def.slot) return 0;
  const slot = targetSlot ?? def.slot;
  const effectiveStyle: CombatStyleId = styleId ?? state.combatBuild?.activeStyleId ?? 'sword';

  const emptyEq = { ...state.equipment };
  delete emptyEq[slot];
  const baseScore = evaluateStateBenefit({ ...state, equipment: emptyEq }, effectiveStyle);
  const withScore = evaluateStateBenefit(
    {
      ...state,
      equipment: { ...emptyEq, [slot]: item },
    },
    effectiveStyle
  );

  // Build-affinity bonus preserves special low/mid-tier style-defining pieces
  let affinityBonus = 0;
  if (def.styleAffinity === effectiveStyle) {
    affinityBonus += Math.max(120, Math.abs(withScore - baseScore) * 0.18);
  }
  if (def.weaponType && COMBAT_STYLES[effectiveStyle]?.coreWeapons.includes(def.weaponType)) {
    affinityBonus += 45;
  }
  if (def.v11Bonuses && MAPS[state.currentMapId]?.regionGroup === 'above_heavens') {
    const v11Weight =
      (def.v11Bonuses.corruptionResist ?? 0) * 1.2 +
      (def.v11Bonuses.weirdDmgPct ?? 0) * 1.0 +
      (def.v11Bonuses.sourceAffinityPct ?? 0) * 0.6;
    affinityBonus += Math.max(200, Math.abs(withScore - baseScore) * v11Weight);
  }

  return Number((withScore - baseScore + affinityBonus).toFixed(2));
}

export function autoEquipBestGear(
  state: GameState,
  styleId?: CombatStyleId
): {
  changedCount: number;
  powerBefore: number;
  powerAfter: number;
  equippedSlots: EquipmentSlot[];
} {
  const effectiveStyle: CombatStyleId = styleId ?? state.combatBuild?.activeStyleId ?? 'sword';
  const powerBefore = computeDerivedStats(state).combatPower;
  if (!checkGlobalStateMutationAllowed(state, '一键换装').allowed) {
    return { changedCount: 0, powerBefore, powerAfter: powerBefore, equippedSlots: [] };
  }
  const equippedSlots: EquipmentSlot[] = [];
  let changedCount = 0;

  // 1. Optimize all 13 non-ring equipment slots (weapon first for weapon-skill synergy)
  const nonRingSlots = INITIAL_15_SLOTS.filter((s) => !s.startsWith('ring'));

  for (const slot of nonRingSlots) {
    const current = state.equipment[slot];
    const currentScore = current
      ? evaluateEquipmentMarginalScore(state, current, slot, effectiveStyle)
      : -Infinity;

    let bestItem: InventoryItem | null = null;
    let bestScore = currentScore;

    for (const invItem of state.inventory) {
      const def = ITEMS[invItem.itemId];
      if (!def || def.category !== 'equipment' || def.slot !== slot) continue;
      if ((def.reqRealmIndex ?? 0) > state.realmIndex) continue;

      const score = evaluateEquipmentMarginalScore(state, invItem, slot, effectiveStyle);
      if (score > bestScore + 0.01) {
        bestScore = score;
        bestItem = invItem;
      }
    }

    if (bestItem) {
      const idx = state.inventory.findIndex((i) => i.uid === bestItem!.uid);
      if (idx !== -1) {
        state.inventory.splice(idx, 1);
        if (current) {
          state.inventory.push(current);
        }
        state.equipment[slot] = bestItem;
        changedCount += 1;
        equippedSlots.push(slot);
      }
    }
  }

  // 2. Optimize mutable unlocked ring slots collectively (pinned protected rings are never silently evicted)
  const unlockedRingCount = getUnlockedRingCount(state.realmIndex);
  const allRingSlots: EquipmentSlot[] = ['ring1', 'ring2', ...EXTRA_RING_SLOTS];
  const unlockedRingSlots = allRingSlots.slice(0, unlockedRingCount);
  const unlockedRingSet = new Set<EquipmentSlot>(unlockedRingSlots);

  const mutableRingSlots = V12_RING_AUTO_EQUIP_PRIORITY.filter(
    (slot) => unlockedRingSet.has(slot) && !isProtectedRingItemId(state.equipment[slot]?.itemId)
  );

  const currentlyEquippedRings: InventoryItem[] = [];
  const equippedRingUids = new Set<string>();
  for (const slot of mutableRingSlots) {
    const eq = state.equipment[slot];
    if (eq) {
      currentlyEquippedRings.push(eq);
      equippedRingUids.add(eq.uid);
    }
  }

  const eligibleBagRings = state.inventory.filter((item) => {
    const def = ITEMS[item.itemId];
    return (
      def &&
      def.category === 'equipment' &&
      def.slot?.startsWith('ring') &&
      (def.reqRealmIndex ?? 0) <= state.realmIndex
    );
  });

  const ringPool = [...currentlyEquippedRings, ...eligibleBagRings];
  if (ringPool.length > 0 && mutableRingSlots.length > 0) {
    // Score each ring cleanly against an empty ring1 slot
    const eqNoRings = { ...state.equipment };
    for (const rs of mutableRingSlots) {
      delete eqNoRings[rs];
    }
    const baseRingState: GameState = { ...state, equipment: eqNoRings };

    const scoredRings = ringPool
      .map((item) => ({
        item,
        wasEquipped: equippedRingUids.has(item.uid),
        score: evaluateEquipmentMarginalScore(baseRingState, item, 'ring1', effectiveStyle),
      }))
      .sort((a, b) => {
        if (Math.abs(b.score - a.score) > 0.01) return b.score - a.score;
        // Prefer keeping already-equipped ring on ties
        return Number(b.wasEquipped) - Number(a.wasEquipped);
      });

    const chosen = scoredRings.slice(0, mutableRingSlots.length).map((s) => s.item);
    const chosenUids = new Set(chosen.map((c) => c.uid));

    const hasDifference =
      chosen.length !== currentlyEquippedRings.length ||
      chosen.some((c) => !equippedRingUids.has(c.uid));

    if (hasDifference) {
      // Return replaced non-protected rings to inventory
      for (const oldRing of currentlyEquippedRings) {
        if (!chosenUids.has(oldRing.uid)) {
          state.inventory.push(oldRing);
        }
      }
      // Remove newly equipped rings from inventory
      for (const newRing of chosen) {
        if (!equippedRingUids.has(newRing.uid)) {
          const idx = state.inventory.findIndex((i) => i.uid === newRing.uid);
          if (idx !== -1) state.inventory.splice(idx, 1);
          changedCount += 1;
        }
      }
      // Assign chosen rings into mutable unlocked ring slots (protected rings remain untouched)
      for (let i = 0; i < mutableRingSlots.length; i++) {
        const slot = mutableRingSlots[i];
        const prevUid = state.equipment[slot]?.uid;
        if (chosen[i]) {
          state.equipment[slot] = chosen[i];
          if (chosen[i].uid !== prevUid) {
            equippedSlots.push(slot);
          }
        } else {
          delete state.equipment[slot];
        }
      }
    }
  }

  const powerAfter = computeDerivedStats(state).combatPower;
  return { changedCount, powerBefore, powerAfter, equippedSlots };
}
