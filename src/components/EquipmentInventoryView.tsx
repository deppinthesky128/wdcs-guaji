import React, { useMemo, useState } from 'react';
import {
  EXTRA_RING_SLOTS,
  INITIAL_15_SLOTS,
  ITEMS,
  RARITY_META,
  SLOT_LABELS,
} from '../game/data/items';
import { getRealmByIndex } from '../game/data/realms';
import { getUnlockedRingCount } from '../game/systems/statsSystem';
import { EquipmentSlot, GameState, InventoryItem, ItemCategory } from '../game/types';

interface EquipmentInventoryViewProps {
  mode: 'equipment' | 'inventory';
  state: GameState;
  onEquip: (uid: string) => void;
  onUnequip: (slot: EquipmentSlot) => void;
  onUseItem: (uid: string) => void;
  onSellItem: (uid: string, qty: number) => void;
  onToggleLock: (uid: string) => void;
  onBatchSellCommon: () => void;
}

const CATEGORY_FILTERS: { id: 'all' | ItemCategory; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'equipment', label: '装备' },
  { id: 'pill', label: '丹药' },
  { id: 'potion', label: '伤药' },
  { id: 'food', label: '食物' },
  { id: 'ore', label: '矿石' },
  { id: 'herb', label: '药材' },
  { id: 'wood', label: '木材' },
  { id: 'material', label: '兽材' },
  { id: 'manual', label: '秘籍' },
];

export const EquipmentInventoryView: React.FC<EquipmentInventoryViewProps> = ({
  mode,
  state,
  onEquip,
  onUnequip,
  onUseItem,
  onSellItem,
  onToggleLock,
  onBatchSellCommon,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | ItemCategory>('all');
  const [sortBy, setSortBy] = useState<'rarity' | 'price' | 'qty'>('rarity');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  const unlockedRings = getUnlockedRingCount(state.realmIndex);
  const allSlots: EquipmentSlot[] = [...INITIAL_15_SLOTS, ...EXTRA_RING_SLOTS];

  const rarityOrder = [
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

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.inventory]
      .filter((entry) => {
        const def = ITEMS[entry.itemId];
        if (!def) return false;
        if (mode === 'equipment' && def.category !== 'equipment') return false;
        if (mode === 'inventory' && catFilter !== 'all' && def.category !== catFilter) return false;
        if (q && !def.name.toLowerCase().includes(q) && !def.description.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const da = ITEMS[a.itemId];
        const db = ITEMS[b.itemId];
        if (sortBy === 'rarity') {
          return rarityOrder.indexOf(b.rarity) - rarityOrder.indexOf(a.rarity);
        }
        if (sortBy === 'price') {
          return (db?.sellPrice ?? 0) - (da?.sellPrice ?? 0);
        }
        return b.quantity - a.quantity;
      });
  }, [state.inventory, search, catFilter, sortBy, mode]);

  const selectedItem: InventoryItem | undefined =
    state.inventory.find((i) => i.uid === selectedUid) ?? filteredItems[0];

  if (mode === 'equipment') {
    const bagEquipments = state.inventory.filter((i) => ITEMS[i.itemId]?.category === 'equipment');

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">角色装备（15 部位 + 灵戒扩展）</h1>
            <p className="text-xs text-[#A8A090] mt-1">
              初始开放 15 处装备部位；随境界突破逐步开启至多 6 枚戒孔，词条与五行属性均可叠加。
            </p>
          </div>
          <div className="text-xs text-[#E2C896] font-num">
            已开启戒孔：{unlockedRings} / 6
          </div>
        </div>

        {/* 15 + 4 Slots Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {allSlots.map((slot) => {
            const isExtraRing = EXTRA_RING_SLOTS.includes(slot);
            const ringIdx = slot.startsWith('ring') ? Number(slot.replace('ring', '')) : 0;
            const lockedSlot = isExtraRing && ringIdx > unlockedRings;
            const equipped = state.equipment[slot];
            const def = equipped ? ITEMS[equipped.itemId] : undefined;
            const rMeta = equipped ? RARITY_META[equipped.rarity] : undefined;

            return (
              <div
                key={slot}
                className={`p-3.5 rounded-xs border flex flex-col justify-between gap-2 ${
                  lockedSlot
                    ? 'bg-[#12151B] border-[#E8E2D5]/5 opacity-60'
                    : equipped
                      ? 'bg-[#181D27] border-[#C9A96E]/30'
                      : 'bg-[#151921] border-[#E8E2D5]/8'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-[#8E8677]">{SLOT_LABELS[slot]}</span>
                  {equipped && rMeta ? (
                    <span className="text-[11px] font-medium" style={{ color: rMeta.color }}>
                      {rMeta.name}
                    </span>
                  ) : lockedSlot ? (
                    <span className="text-[11px] text-[#706A5F]">破境解锁</span>
                  ) : (
                    <span className="text-[11px] text-[#5B564D]">空位</span>
                  )}
                </div>

                {equipped && def ? (
                  <>
                    <div>
                      <div className="text-sm font-bold" style={{ color: rMeta?.color }}>
                        {def.name}
                      </div>
                      <div className="text-[11px] text-[#BDB5A5] font-num mt-1">
                        {formatBaseStatsSummary(def, equipped.rarity)}
                      </div>
                      {equipped.affixes && equipped.affixes.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {equipped.affixes.map((af) => (
                            <div key={af.id} className="text-[11px] text-[#67B996] font-num">
                              {af.label}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onUnequip(slot)}
                      className="self-end text-xs text-[#A8A090] hover:text-[#E07A68] cursor-pointer"
                    >
                      卸下
                    </button>
                  </>
                ) : (
                  <div className="text-xs text-[#6B655B] py-2">
                    {lockedSlot ? '更高武道境界后自动开启此戒孔' : '暂无佩戴装备'}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Equipable Items in Bag */}
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
              行囊待穿戴装备（{bagEquipments.length}）
            </h2>
            {bagEquipments.length > 0 && (
              <button
                type="button"
                onClick={onBatchSellCommon}
                className="text-xs text-[#A8A090] hover:text-[#E2C896] cursor-pointer"
              >
                一键出售未锁定普通装备
              </button>
            )}
          </div>

          {bagEquipments.length === 0 ? (
            <p className="text-xs text-[#706A5F] py-4">
              行囊中暂无未穿戴装备，可通过挂机打怪、锻造工坊或安全区铁匠获取。
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bagEquipments.map((item) => {
                const def = ITEMS[item.itemId];
                if (!def) return null;
                const rMeta = RARITY_META[item.rarity];
                const realmReq = def.reqRealmIndex ?? 0;
                const canEquip = state.realmIndex >= realmReq;
                return (
                  <div
                    key={item.uid}
                    className="p-3.5 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold" style={{ color: rMeta.color }}>
                          {def.name}
                        </span>
                        <span className="text-[11px] text-[#8E8677]">
                          {def.slot ? SLOT_LABELS[def.slot] : ''} · {rMeta.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#BDB5A5] font-num">
                        {formatBaseStatsSummary(def, item.rarity)}
                      </div>
                      {item.affixes && item.affixes.length > 0 && (
                        <div className="text-[11px] text-[#67B996] font-num">
                          {item.affixes.map((a) => a.label).join(' · ')}
                        </div>
                      )}
                      {!canEquip && (
                        <div className="text-[11px] text-[#E07A68]">
                          需达到：{getRealmByIndex(realmReq).fullName}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!canEquip}
                        onClick={() => onEquip(item.uid)}
                        className="px-3 py-1.5 text-xs bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                      >
                        穿戴
                      </button>
                      <button
                        type="button"
                        disabled={item.locked}
                        onClick={() => onSellItem(item.uid, 1)}
                        className="px-3 py-1 text-[11px] border border-[#E8E2D5]/12 text-[#A8A090] hover:text-[#E07A68] disabled:opacity-40 rounded-xs cursor-pointer whitespace-nowrap"
                      >
                        出售
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // INVENTORY WAREHOUSE MODE
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">行囊与储物仓库</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            支持分类筛选、关键词检索、排序、锁定防误售、使用丹药秘籍及批量处理。
          </p>
        </div>
        <button
          type="button"
          onClick={onBatchSellCommon}
          className="px-3.5 py-2 text-xs border border-[#C9A96E]/35 text-[#E2C896] hover:bg-[#C9A96E]/10 rounded-xs cursor-pointer whitespace-nowrap"
        >
          批量出售未锁定普通装备
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="p-4 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索物品名称或用途..."
            aria-label="搜索仓库物品"
            className="flex-1 px-3.5 py-2 bg-[#101319] border border-[#E8E2D5]/12 focus:border-[#C9A96E] focus:outline-none text-xs text-[#F5EFE3] rounded-xs"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'rarity' | 'price' | 'qty')}
            aria-label="排序方式"
            className="px-3 py-2 bg-[#101319] border border-[#E8E2D5]/12 text-xs text-[#F5EFE3] rounded-xs"
          >
            <option value="rarity">按品质排序</option>
            <option value="price">按价值排序</option>
            <option value="qty">按数量排序</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((cf) => (
            <button
              key={cf.id}
              type="button"
              onClick={() => setCatFilter(cf.id)}
              className={`px-3 py-1 text-xs rounded-xs transition-colors cursor-pointer whitespace-nowrap ${
                catFilter === cf.id
                  ? 'bg-[#C9A96E] text-[#111317] font-semibold'
                  : 'bg-[#1A1F29] text-[#A8A090] hover:text-[#F5EFE3]'
              }`}
            >
              {cf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Warehouse Split: List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
        <div className="bg-[#151921] border border-[#E8E2D5]/8 rounded-xs divide-y divide-[#E8E2D5]/6">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#706A5F]">当前筛选下暂无物品。</div>
          ) : (
            filteredItems.map((entry) => {
              const def = ITEMS[entry.itemId];
              if (!def) return null;
              const rMeta = RARITY_META[entry.rarity];
              const isSelected = selectedItem?.uid === entry.uid;
              return (
                <button
                  key={entry.uid}
                  type="button"
                  onClick={() => setSelectedUid(entry.uid)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#1F2530]' : 'hover:bg-[#191E28]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold truncate" style={{ color: rMeta.color }}>
                        {def.name}
                      </span>
                      <span className="text-[11px] text-[#8E8677]">{rMeta.name}</span>
                      {entry.locked && <span className="text-[11px] text-[#E2C896]">[已锁]</span>}
                    </div>
                    <div className="text-[11px] text-[#787266] truncate mt-0.5">
                      {def.description}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-num">
                    <div className="text-xs text-[#F5EFE3]">×{entry.quantity}</div>
                    <div className="text-[11px] text-[#8E8677]">
                      {Math.round(def.sellPrice * rMeta.statMult)} 铜
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Item Detail Inspector */}
        <div className="p-4 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-4 sticky top-4">
          {selectedItem && ITEMS[selectedItem.itemId] ? (
            (() => {
              const def = ITEMS[selectedItem.itemId];
              const rMeta = RARITY_META[selectedItem.rarity];
              const unitVal = Math.max(1, Math.round(def.sellPrice * rMeta.statMult));
              return (
                <>
                  <div className="space-y-1">
                    <div className="text-xs text-[#8E8677]">
                      {rMeta.name} · {def.slot ? SLOT_LABELS[def.slot] : def.category}
                    </div>
                    <h3 className="font-serif-title text-lg font-bold" style={{ color: rMeta.color }}>
                      {def.name}
                    </h3>
                    <p className="text-xs text-[#BDB5A5] leading-relaxed">{def.description}</p>
                  </div>

                  {def.baseStats && (
                    <div className="p-3 bg-[#1A1F29] rounded-xs space-y-1 text-xs font-num">
                      <div className="text-[#D6CEBE]">
                        {formatBaseStatsSummary(def, selectedItem.rarity)}
                      </div>
                      {selectedItem.affixes?.map((af) => (
                        <div key={af.id} className="text-[#67B996]">
                          词条：{af.label}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-xs text-[#8E8677] space-y-1 border-t border-[#E8E2D5]/8 pt-3">
                    <div>来源：{def.sourceHint}</div>
                    <div className="font-num">
                      持有数量：{selectedItem.quantity} · 单价：{unitVal} 铜钱
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {def.category === 'equipment' && (
                      <button
                        type="button"
                        onClick={() => onEquip(selectedItem.uid)}
                        className="w-full py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] rounded-xs cursor-pointer"
                      >
                        穿戴此装备
                      </button>
                    )}

                    {def.consumeEffect && (
                      <button
                        type="button"
                        onClick={() => onUseItem(selectedItem.uid)}
                        className="w-full py-2 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] rounded-xs cursor-pointer"
                      >
                        {def.category === 'manual' ? '研读秘籍' : '立即使用'}
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleLock(selectedItem.uid)}
                        className="py-1.5 text-xs border border-[#E8E2D5]/15 text-[#D6CEBE] hover:border-[#C9A96E] rounded-xs cursor-pointer"
                      >
                        {selectedItem.locked ? '解除锁定' : '锁定物品'}
                      </button>
                      <button
                        type="button"
                        disabled={selectedItem.locked}
                        onClick={() => onSellItem(selectedItem.uid, 1)}
                        className="py-1.5 text-xs border border-[#B84A39]/40 text-[#E08A7C] hover:bg-[#B84A39]/15 disabled:opacity-35 rounded-xs cursor-pointer"
                      >
                        售出 1 件
                      </button>
                    </div>
                    {selectedItem.quantity > 1 && !selectedItem.locked && (
                      <button
                        type="button"
                        onClick={() => onSellItem(selectedItem.uid, selectedItem.quantity)}
                        className="w-full py-1.5 text-xs border border-[#B84A39]/30 text-[#C87E72] hover:bg-[#B84A39]/10 rounded-xs cursor-pointer font-num"
                      >
                        全部售出（+{unitVal * selectedItem.quantity} 铜）
                      </button>
                    )}
                  </div>
                </>
              );
            })()
          ) : (
            <p className="text-xs text-[#706A5F] py-6 text-center">点击左侧物品查看详情与操作。</p>
          )}
        </div>
      </div>
    </div>
  );
};

function formatBaseStatsSummary(
  def: (typeof ITEMS)[string],
  rarity: InventoryItem['rarity']
): string {
  const bs = def.baseStats;
  if (!bs) return '';
  const m = RARITY_META[rarity]?.statMult ?? 1;
  const parts: string[] = [];
  if (bs.atk) parts.push(`攻 +${Math.round(bs.atk * m)}`);
  if (bs.def) parts.push(`防 +${Math.round(bs.def * m)}`);
  if (bs.maxHp) parts.push(`血 +${Math.round(bs.maxHp * m)}`);
  if (bs.maxQi) parts.push(`内 +${Math.round(bs.maxQi * m)}`);
  if (bs.critRate) parts.push(`暴 +${(bs.critRate * 100).toFixed(1)}%`);
  if (bs.dodgeRate) parts.push(`闪 +${(bs.dodgeRate * 100).toFixed(1)}%`);
  if (bs.attackSpeed) parts.push(`速 +${bs.attackSpeed.toFixed(2)}`);
  if (bs.strength) parts.push(`力 +${Math.round(bs.strength * m)}`);
  if (bs.constitution) parts.push(`体 +${Math.round(bs.constitution * m)}`);
  if (bs.agility) parts.push(`敏 +${Math.round(bs.agility * m)}`);
  if (bs.boneRoot) parts.push(`根 +${Math.round(bs.boneRoot * m)}`);
  if (bs.comprehension) parts.push(`悟 +${Math.round(bs.comprehension * m)}`);
  return parts.join(' · ');
}
