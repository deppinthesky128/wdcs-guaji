import React from 'react';
import { ITEMS } from '../game/data/items';
import { ELEMENT_LABELS, ROOT_QUALITY_META } from '../game/data/realms';
import { SKILLS } from '../game/data/skills';
import { formatCompactCn } from '../game/format';
import { AuraPressureEncounter } from '../game/systems/historicalClueSystem';
import { formatDuration } from '../game/systems/offlineSystem';
import { OfflineReport, SpiritRootEntry } from '../game/types';

export const OfflineReportModal: React.FC<{
  report: OfflineReport;
  onClose: () => void;
}> = ({ report, onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="离线挂机收益结算报告"
  >
    <div className="w-full max-w-lg bg-[#151921] border border-[#C9A96E]/45 rounded-xs p-6 space-y-4">
      <div className="flex items-baseline justify-between border-b border-[#E8E2D5]/10 pb-3">
        <h2 className="font-serif-title text-xl font-bold text-[#E2C896]">离线历练结算报告</h2>
        <span className="font-num text-xs text-[#A8A090]">
          离线 {formatDuration(report.durationSec)} {report.cappedAt24h ? '(已达24h上限)' : ''}
        </span>
      </div>

      <div className="text-xs text-[#D6CEBE]">
        离线期间活动：<strong className="text-[#F5EFE3]">{report.activitySummary}</strong>
      </div>

      {report.retreatedSafely && (
        <div className="p-2.5 bg-[#231919] border border-[#B84A39]/40 text-xs text-[#E08A7C] rounded-xs">
          {report.retreatReason ??
            '战斗途中气血与伤药耗尽，角色已自动安全撤回新手村休整，避免无谓重伤。'}
        </div>
      )}

      {report.v11CorruptionSummary && (
        <div className="p-2.5 bg-[#191E28] border border-[#C9A96E]/30 text-xs text-[#E2C896] rounded-xs font-num">
          上苍侵蚀结算：{report.v11CorruptionSummary.start.toFixed(1)} →{' '}
          {report.v11CorruptionSummary.end.toFixed(1)}（{report.v11CorruptionSummary.tierLabel}）
          {report.v11CorruptionSummary.triggeredCriticalRetreat
            ? ' · 已触及 80 临界线并安全撤回白玉锚界台'
            : ''}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-num text-center">
        <div className="p-2.5 bg-[#1A1F29] rounded-xs">
          <div className="text-[11px] text-[#8E8677]">击杀数</div>
          <div className="text-base font-bold text-[#F5EFE3]">{formatCompactCn(report.kills)}</div>
        </div>
        <div className="p-2.5 bg-[#1A1F29] rounded-xs">
          <div className="text-[11px] text-[#8E8677]">角色经验</div>
          <div className="text-base font-bold text-[#E2C896]">+{formatCompactCn(report.xpGained)}</div>
        </div>
        <div className="p-2.5 bg-[#1A1F29] rounded-xs">
          <div className="text-[11px] text-[#8E8677]">境界修为</div>
          <div className="text-base font-bold text-[#67B996]">+{formatCompactCn(report.cultivationGained)}</div>
        </div>
        <div className="p-2.5 bg-[#1A1F29] rounded-xs">
          <div className="text-[11px] text-[#8E8677]">铜钱收益</div>
          <div className="text-base font-bold text-[#E2C896]">+{formatCompactCn(report.copperGained)}</div>
        </div>
      </div>

      {report.skillChanges.length > 0 && (
        <div className="space-y-1 text-xs">
          <div className="text-[#A8A090]">技能突破：</div>
          <div className="flex flex-wrap gap-3 font-num text-[#67B996]">
            {report.skillChanges.map((sc) => (
              <span key={sc.skillId}>
                {SKILLS[sc.skillId]?.name} Lv.{sc.fromLevel} → Lv.{sc.toLevel}
              </span>
            ))}
          </div>
        </div>
      )}

      {report.itemsGained.length > 0 && (
        <div className="space-y-1 text-xs">
          <div className="text-[#A8A090]">收获物品与材料：</div>
          <div className="max-h-32 overflow-y-auto flex flex-wrap gap-x-3 gap-y-1 text-[#D6CEBE] font-num">
            {report.itemsGained.map((ig) => (
              <span key={ig.itemId}>
                {ITEMS[ig.itemId]?.name ?? ig.itemId} ×{ig.count}
              </span>
            ))}
          </div>
        </div>
      )}

      {report.offlineBoundaryNote && (
        <div className="p-2.5 bg-[#12161E] border border-[#4C9A7A]/30 rounded-xs text-[11px] text-[#9AD9BC] leading-relaxed">
          {report.offlineBoundaryNote}
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-sm rounded-xs cursor-pointer"
      >
        收下收益，继续修行
      </button>
    </div>
  </div>
);

export const BreakthroughModal: React.FC<{
  realmName: string;
  awakenedImmortal: boolean;
  roots: SpiritRootEntry[];
  onClose: () => void;
}> = ({ realmName, awakenedImmortal, roots, onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="境界突破捷报"
  >
    <div className="w-full max-w-md bg-[#151921] border border-[#C9A96E]/60 rounded-xs p-6 text-center space-y-4">
      <div className="text-xs text-[#C9A96E] tracking-widest">
        {awakenedImmortal ? '破武入道 · 仙凡永隔' : '大道可期 · 破境成功'}
      </div>
      <h2 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">
        踏入【{realmName}】
      </h2>
      <p className="text-xs text-[#BDB5A5] leading-relaxed">
        {awakenedImmortal
          ? '凡胎枷锁尽碎，天地五行灵气自四海倒灌丹田！你已觉醒五行灵根，正式开启真正的修仙长生之路。'
          : '经脉气血脱胎换骨，属性上限、修炼效率与新江湖区域已同步提升！'}
      </p>

      {awakenedImmortal && roots.length > 0 && (
        <div className="p-3 bg-[#1A1F29] border border-[#4C9A7A]/35 rounded-xs space-y-1.5">
          <div className="text-xs text-[#67B996] font-semibold">测灵结果</div>
          <div className="flex flex-wrap justify-center gap-3 text-sm font-bold">
            {roots.map((r) => (
              <span key={r.element} style={{ color: ELEMENT_LABELS[r.element].color }}>
                {ROOT_QUALITY_META[r.quality].name}
                {ELEMENT_LABELS[r.element].name}灵根
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-sm rounded-xs cursor-pointer"
      >
        稳固境界
      </button>
    </div>
  </div>
);

export const AuraPressureModal: React.FC<{
  encounter: AuraPressureEncounter;
  onClose: () => void;
}> = ({ encounter, onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="未知强者威压遭遇"
  >
    <div className="w-full max-w-lg bg-[#120F12] border border-[#B84A39]/65 rounded-xs p-6 space-y-4">
      <div className="border-b border-[#B84A39]/30 pb-3 space-y-1">
        <div className="text-[11px] tracking-widest text-[#E07A68] font-semibold">
          {encounter.locationLabel}
        </div>
        <h2 className="font-serif-title text-xl font-bold text-[#F5EFE3]">
          {encounter.warningHeadline}
        </h2>
      </div>

      <div className="space-y-2.5 text-sm text-[#D6CEBE] leading-relaxed">
        {encounter.lines.map((line, i) => (
          <p
            key={i}
            className={
              line.includes('无法探查') || line.includes('境界差距过大')
                ? 'text-[#E07A68] font-semibold'
                : i === encounter.lines.length - 1
                  ? 'text-[#E2C896] pt-1'
                  : ''
            }
          >
            {line}
          </p>
        ))}
      </div>

      <div className="p-3 bg-[#1A1416] border border-[#B84A39]/30 rounded-xs flex items-center justify-between text-xs text-[#A8A090]">
        <span>目标生命位格：？？？</span>
        <span className="text-[#E07A68] font-semibold">状态：境界差距过大，禁止交锋</span>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 bg-[#B84A39] hover:bg-[#CC5A48] text-[#F5EFE3] font-semibold text-sm rounded-xs cursor-pointer"
      >
        稳住神识，暂时退去
      </button>
    </div>
  </div>
);

export const PauseModal: React.FC<{
  onResume: () => void;
  onReturnTitle: () => void;
  combatPower: number;
  realmName: string;
  totalKills: number;
  activeSlotLabel?: string | null;
}> = ({ onResume, onReturnTitle, combatPower, realmName, totalKills, activeSlotLabel }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="游戏暂停菜单"
  >
    <div className="w-full max-w-sm bg-[#151921] border border-[#C9A96E]/40 rounded-xs p-6 space-y-5">
      <div className="text-center space-y-1">
        <h2 className="font-serif-title text-xl font-bold text-[#F5EFE3]">暂歇静思</h2>
        <p className="text-xs text-[#A8A090]">
          {activeSlotLabel ? `${activeSlotLabel} · 进度已自动保存至本地` : '进度已自动保存至本地'}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center font-num text-xs">
        <div className="p-2.5 bg-[#1A1F29] rounded-xs">
          <div className="text-[#8E8677] text-[10px]">境界</div>
          <div data-testid="pause-modal-realm" className="text-[#E2C896] font-semibold truncate mt-0.5">{realmName}</div>
        </div>
        <div className="p-2.5 bg-[#1A1F29] rounded-xs">
          <div className="text-[#8E8677] text-[10px]">战力</div>
          <div className="text-[#F5EFE3] font-semibold mt-0.5">{formatCompactCn(combatPower)}</div>
        </div>
        <div className="p-2.5 bg-[#1A1F29] rounded-xs">
          <div className="text-[#8E8677] text-[10px]">累计击杀</div>
          <div className="text-[#F5EFE3] font-semibold mt-0.5">{formatCompactCn(totalKills)}</div>
        </div>
      </div>

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-sm rounded-xs cursor-pointer"
        >
          继续修行（Esc）
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full py-2 border border-[#E8E2D5]/18 text-[#D6CEBE] hover:border-[#C9A96E] text-xs rounded-xs cursor-pointer"
        >
          返回存档槽位选择（切换存档）
        </button>
      </div>
    </div>
  </div>
);
