import React, { useMemo, useState } from 'react';
import { EXTRA_RING_SLOTS, ITEMS, RARITY_META, SLOT_LABELS } from '../game/data/items';
import { formatCompactCn } from '../game/format';
import {
  isProtectedRingItemId,
  V12_RING_AUTO_EQUIP_PRIORITY,
} from '../game/systems/inventorySystem';
import { getDisplayItem } from '../game/systems/modSystem';
import { getUnlockedRingCount } from '../game/systems/statsSystem';
import { EquipmentSlot, GameState, InventoryItem } from '../game/types';

interface RingReplaceModalProps {
  state: GameState;
  candidateItem: InventoryItem;
  onConfirmReplace: (targetSlot: EquipmentSlot, allowProtectedOverride: boolean) => void;
  onCancel: () => void;
}

function summarizeRingStats(
  itemId: string,
  rarity: InventoryItem['rarity'],
  enhanceLevel = 0
): string {
  const def = ITEMS[itemId];
  if (!def?.baseStats) return '无基础属性';
  const mult = (RARITY_META[rarity]?.statMult ?? 1) * (1 + enhanceLevel * 0.1);
  const parts: string[] = [];
  if (def.baseStats.atk) parts.push(`攻+${formatCompactCn(Math.round(def.baseStats.atk * mult))}`);
  if (def.baseStats.def) parts.push(`防+${formatCompactCn(Math.round(def.baseStats.def * mult))}`);
  if (def.baseStats.maxHp) parts.push(`血+${formatCompactCn(Math.round(def.baseStats.maxHp * mult))}`);
  if (def.baseStats.critRate) parts.push(`暴+${(def.baseStats.critRate * 100).toFixed(1)}%`);
  if (def.baseStats.armorPen) parts.push(`破甲+${(def.baseStats.armorPen * 100).toFixed(1)}%`);
  if (def.baseStats.dmgReduction) parts.push(`减伤+${(def.baseStats.dmgReduction * 100).toFixed(1)}%`);
  if (def.baseStats.attackSpeed) parts.push(`速+${(def.baseStats.attackSpeed * 100).toFixed(1)}%`);
  return parts.join(' · ') || '基础灵戒';
}

export const RingReplaceModal: React.FC<RingReplaceModalProps> = ({
  state,
  candidateItem,
  onConfirmReplace,
  onCancel,
}) => {
  const unlockedCount = getUnlockedRingCount(state.realmIndex);
  const allRingSlots: EquipmentSlot[] = ['ring1', 'ring2', ...EXTRA_RING_SLOTS];
  const unlockedRingSlots = allRingSlots.slice(0, unlockedCount);
  const unlockedSet = new Set(unlockedRingSlots);

  const prioritizedUnlockedSlots = useMemo(
    () => V12_RING_AUTO_EQUIP_PRIORITY.filter((s) => unlockedSet.has(s)),
    [unlockedCount]
  );

  // Default highlight: first unlocked slot that is NOT protected, otherwise first unlocked slot
  const defaultSlot = useMemo(() => {
    const nonProtected = prioritizedUnlockedSlots.find(
      (s) => !isProtectedRingItemId(state.equipment[s]?.itemId)
    );
    return nonProtected ?? prioritizedUnlockedSlots[0] ?? 'ring2';
  }, [prioritizedUnlockedSlots, state.equipment]);

  const [selectedSlot, setSelectedSlot] = useState<EquipmentSlot>(defaultSlot);
  const [protectedAckChecked, setProtectedAckChecked] = useState(false);

  const candidateDef = getDisplayItem(state, candidateItem.itemId) ?? ITEMS[candidateItem.itemId];
  const candidateMeta = RARITY_META[candidateItem.rarity];
  const targetEquipped = state.equipment[selectedSlot];
  const targetEquippedDef = targetEquipped
    ? getDisplayItem(state, targetEquipped.itemId) ?? ITEMS[targetEquipped.itemId]
    : undefined;
  const targetIsProtected = isProtectedRingItemId(targetEquipped?.itemId);
  const canConfirm = !targetIsProtected || protectedAckChecked;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="灵戒槽位替换选择"
      data-testid="ring-replace-modal"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#151921] border border-[#C9A96E]/55 rounded-xs p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-[#E8E2D5]/10 pb-3">
          <div>
            <div className="text-[11px] tracking-wider text-[#C9A96E]">
              戒孔满员安全拦截 · 请明确选择替换目标槽位
            </div>
            <h2 className="font-serif-title text-lg font-bold text-[#F5EFE3] mt-0.5">
              穿戴【{candidateDef?.name ?? candidateItem.itemId}】
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-[#A8A090] hover:text-[#F5EFE3] px-2 py-1 cursor-pointer"
          >
            取消
          </button>
        </div>

        {/* Candidate Summary */}
        <div className="p-3 bg-[#10141C] border border-[#C9A96E]/30 rounded-xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold" style={{ color: candidateMeta?.color ?? '#E2C896' }}>
              待穿戴新戒：{candidateDef?.name ?? candidateItem.itemId}（{candidateMeta?.name ?? candidateItem.rarity}）
            </span>
            <span className="text-[11px] text-[#8E8677] font-num">
              优先空槽序：{V12_RING_AUTO_EQUIP_PRIORITY.join(' → ')}
            </span>
          </div>
          <div className="text-[11px] text-[#C8C0B0] font-num">
            {summarizeRingStats(
              candidateItem.itemId,
              candidateItem.rarity,
              candidateItem.enhanceLevel ?? 0
            )}
          </div>
          {candidateDef?.description && (
            <div className="text-[11px] text-[#9CA6B8]">{candidateDef.description}</div>
          )}
        </div>

        {/* Unlocked Ring Slots Picker */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#E8E2D5]">
            当前已解锁戒孔（{unlockedCount} / 6）· 请选择要替换的戒孔：
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {prioritizedUnlockedSlots.map((slot) => {
              const eq = state.equipment[slot];
              const eqDef = eq ? getDisplayItem(state, eq.itemId) ?? ITEMS[eq.itemId] : undefined;
              const isProt = isProtectedRingItemId(eq?.itemId);
              const isSelected = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  data-testid={`ring-replace-slot-${slot}`}
                  onClick={() => {
                    setSelectedSlot(slot);
                    setProtectedAckChecked(false);
                  }}
                  className={`text-left p-3 rounded-xs border transition-colors cursor-pointer space-y-1 ${
                    isSelected
                      ? isProt
                        ? 'bg-[#2A1B1A] border-[#E07A68] text-[#F5EFE3]'
                        : 'bg-[#221F18] border-[#C9A96E] text-[#F5EFE3]'
                      : 'bg-[#11141B] border-[#E8E2D5]/12 text-[#C8C0B0] hover:border-[#C9A96E]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#E2C896]">
                      {SLOT_LABELS[slot] ?? slot}（{slot}）
                    </span>
                    {isProt ? (
                      <span
                        data-testid={`ring-protected-badge-${slot}`}
                        className="px-1.5 py-0.5 text-[10px] rounded-xs bg-[#3A191A] text-[#F2A090] border border-[#E07A68]/50"
                      >
                        受保护关键戒指
                      </span>
                    ) : eq ? (
                      <span className="text-[10px] text-[#8E8677]">可替换</span>
                    ) : (
                      <span className="text-[10px] text-[#67B996]">安全空槽</span>
                    )}
                  </div>
                  <div className="text-xs font-medium text-[#F5EFE3]">
                    {eqDef ? eqDef.name : '空置'}
                  </div>
                  {eq && (
                    <div className="text-[10px] text-[#9CA6B8] font-num">
                      {summarizeRingStats(eq.itemId, eq.rarity, eq.enhanceLevel ?? 0)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Explicit Protected Ring Confirmation Warning */}
        {targetIsProtected && targetEquippedDef && (
          <div
            data-testid="ring-protected-warning"
            className="p-3.5 bg-[#2B1516] border border-[#E07A68]/65 rounded-xs space-y-2 text-xs"
          >
            <div className="font-semibold text-[#FFB8AE]">
              受保护历史关键戒指替换警告（禁止自动覆盖）
            </div>
            <p className="text-[#E8C2BC] leading-relaxed">
              槽位 <strong>{SLOT_LABELS[selectedSlot]}（{selectedSlot}）</strong> 当前装备的【
              {targetEquippedDef.name}】属于受保护历史关键戒指（无始/至尊骨体系）。常规穿戴与一键配装绝不会静默替换它。若确认替换，旧戒指将安全退回行囊不会销毁。
            </p>
            <label className="flex items-center gap-2 text-[#FFE0DA] cursor-pointer pt-1">
              <input
                type="checkbox"
                data-testid="ring-protected-confirm-checkbox"
                checked={protectedAckChecked}
                onChange={(e) => setProtectedAckChecked(e.target.checked)}
              />
              <span>我已知晓风险并明确确认：将受保护戒指【{targetEquippedDef.name}】替换入行囊</span>
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E8E2D5]/10">
          <button
            type="button"
            data-testid="ring-replace-cancel-btn"
            onClick={onCancel}
            className="px-4 py-2 text-xs border border-[#E8E2D5]/20 text-[#D6CEBE] hover:text-[#F5EFE3] rounded-xs cursor-pointer"
          >
            取消并保持原装备不变
          </button>
          <button
            type="button"
            data-testid="ring-replace-confirm-btn"
            disabled={!canConfirm}
            onClick={() => onConfirmReplace(selectedSlot, targetIsProtected && protectedAckChecked)}
            className={`px-4 py-2 text-xs font-semibold rounded-xs transition-colors ${
              canConfirm
                ? targetIsProtected
                  ? 'bg-[#B84A39] hover:bg-[#CC5A48] text-[#F5EFE3] cursor-pointer'
                  : 'bg-[#C9A96E] hover:bg-[#DFC18A] text-[#111317] cursor-pointer'
                : 'bg-[#232833] text-[#6E685D] cursor-not-allowed opacity-60'
            }`}
          >
            {targetIsProtected ? '确认替换受保护戒指' : `确认替换至 ${SLOT_LABELS[selectedSlot]}`}
          </button>
        </div>
      </div>
    </div>
  );
};
