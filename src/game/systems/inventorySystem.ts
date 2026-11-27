import { EXTRA_RING_SLOTS, ITEMS, RARITY_META } from '../data/items';
import {
  EquipmentAffix,
  EquipmentSlot,
  GameState,
  InventoryItem,
  ItemRarity,
} from '../types';
import { getUnlockedRingCount } from './statsSystem';

let uidSeq = 1;
export function createUid(prefix = 'it'): string {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq.toString(36)}`;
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
  const def = ITEMS[itemId];
  if (!def || quantity <= 0) return null;

  if (!state.codex.items.includes(itemId)) {
    state.codex.items.push(itemId);
  }

  if (def.stackable) {
    const existing = state.inventory.find((i) => i.itemId === itemId);
    if (existing) {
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
    state.inventory.push(created);
    return created;
  }

  // Non-stackable equipment (generate per piece with rarity & affixes)
  let lastCreated: InventoryItem | null = null;
  for (let i = 0; i < quantity; i++) {
    const rarity =
      options?.rarityOverride ??
      rollEquipmentRarity(def.rarity, options?.upgradeChance ?? 0.08, options?.rng);
    const affixes = generateEquipmentAffixes(rarity, def.reqRealmIndex ?? 0, options?.rng);
    const eq: InventoryItem = {
      uid: createUid('eq'),
      itemId,
      quantity: 1,
      rarity,
      locked: false,
      affixes,
      enhanceLevel: 0,
    };
    state.inventory.push(eq);
    lastCreated = eq;
  }
  return lastCreated;
}

export function getItemCount(state: GameState, itemId: string): number {
  return state.inventory
    .filter((i) => i.itemId === itemId)
    .reduce((sum, i) => sum + i.quantity, 0);
}

export function removeItemFromInventory(
  state: GameState,
  itemId: string,
  quantity: number
): boolean {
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

export function resolveEquipmentTargetSlot(
  state: GameState,
  itemSlot: EquipmentSlot
): EquipmentSlot | null {
  const isRing = itemSlot.startsWith('ring');
  if (!isRing) return itemSlot;

  const unlockedCount = getUnlockedRingCount(state.realmIndex);
  const allRingSlots: EquipmentSlot[] = ['ring1', 'ring2', ...EXTRA_RING_SLOTS];
  const available = allRingSlots.slice(0, unlockedCount);

  // Prefer empty ring slot first
  const empty = available.find((slot) => !state.equipment[slot]);
  return empty ?? 'ring1';
}

export function equipInventoryItem(
  state: GameState,
  uid: string
): { ok: boolean; reason?: string; slot?: EquipmentSlot } {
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

  const targetSlot = resolveEquipmentTargetSlot(state, def.slot);
  if (!targetSlot) return { ok: false, reason: '暂无可用装备槽位。' };

  state.inventory.splice(idx, 1);
  const prev = state.equipment[targetSlot];
  if (prev) {
    state.inventory.push(prev);
  }
  state.equipment[targetSlot] = item;
  return { ok: true, slot: targetSlot };
}

export function unequipSlot(state: GameState, slot: EquipmentSlot): boolean {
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
  const idx = state.inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return { ok: false, copperGained: 0, reason: '物品不存在。' };
  const entry = state.inventory[idx];
  if (entry.locked) return { ok: false, copperGained: 0, reason: '物品已锁定，请先解锁。' };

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

export function batchSellUnlockedCommonEquipment(state: GameState): {
  soldCount: number;
  copperGained: number;
} {
  let soldCount = 0;
  let copperGained = 0;
  for (let i = state.inventory.length - 1; i >= 0; i--) {
    const entry = state.inventory[i];
    const def = ITEMS[entry.itemId];
    if (!def || def.category !== 'equipment') continue;
    if (entry.locked || entry.rarity !== 'common') continue;
    copperGained += def.sellPrice;
    soldCount += 1;
    state.inventory.splice(i, 1);
  }
  state.copper += copperGained;
  return { soldCount, copperGained };
}
