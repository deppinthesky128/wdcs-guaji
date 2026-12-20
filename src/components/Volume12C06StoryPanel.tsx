import React, { useState } from 'react';
import {
  GameState,
  Volume12C06CopperCoffinTier,
  Volume12C06PurificationZoneId,
} from '../game/types';
import {
  V12_C06_MAP_DESCRIPTOR_MAP,
  VOLUME12_C06_MATERIALS,
} from '../game/data/volume12Content06FrozenData';
import { getItemCount } from '../game/systems/inventorySystem';
import {
  getV12C06CopperCoffinOverview,
  getV12C06PurificationOverview,
  getV12C06RefinementAndPrepOverview,
  getV12C06StoryOverview,
  V12C06RefinementBatchMode,
} from '../game/systems/volume12Content06System';

export interface Volume12C06StoryPanelProps {
  state: GameState;
  isTerminalReadOnly: boolean;
  initialSubTab?:
    | 'maps'
    | 'purification'
    | 'quests'
    | 'puzzles'
    | 'materials'
    | 'refinement'
    | 'threeEraPrep'
    | 'copperCoffin';
  onTravelC06Map?: (mapId: string) => void;
  onDiscoverC06HiddenNode?: (nodeId: string) => void;
  onStartC06ExploreNode?: (nodeId: string) => void;
  onCompleteC06ExploreNode?: (nodeId: string) => void;
  onAcceptC06Quest?: (questId: string) => void;
  onCompleteC06Quest?: (questId: string) => void;
  onAnswerC06Puzzle?: (puzzleId: string, stageIndex: number, optionIndex: number) => void;
  onStartC06PurificationIdle?: (zoneId: Volume12C06PurificationZoneId) => void;
  onStopC06PurificationIdle?: () => void;
  onStartC06Combat?: (mapId: string, monsterId: string) => void;
  onStartC06CopperCoffin?: (mapId: string, tier: Volume12C06CopperCoffinTier) => void;
  onExecuteC06Refinement?: (
    recipeId: string,
    mode: V12C06RefinementBatchMode,
    customCount?: number
  ) => void;
}

const NODE_CATEGORY_LABELS: Record<string, string> = {
  main: '主线节点',
  side: '支线节点',
  hidden: '隐藏节点',
  repeat: '重复节点',
};

export const Volume12C06StoryPanel: React.FC<Volume12C06StoryPanelProps> = ({
  state,
  isTerminalReadOnly,
  initialSubTab = 'maps',
  onTravelC06Map,
  onDiscoverC06HiddenNode,
  onStartC06ExploreNode,
  onCompleteC06ExploreNode,
  onAcceptC06Quest,
  onCompleteC06Quest,
  onAnswerC06Puzzle,
  onStartC06PurificationIdle,
  onStopC06PurificationIdle,
  onStartC06Combat,
  onStartC06CopperCoffin,
  onExecuteC06Refinement,
}) => {
  const overview = getV12C06StoryOverview(state);
  const purification = getV12C06PurificationOverview(state);
  const refAndPrep = getV12C06RefinementAndPrepOverview(state);
  const copperCoffin = getV12C06CopperCoffinOverview(state);
  const [selectedMapId, setSelectedMapId] = useState<string>(
    overview.maps[0]?.mapId ?? 'map_v12_c06_ex01_ember_plains'
  );
  const [activeSubTab, setActiveSubTab] = useState<
    | 'maps'
    | 'purification'
    | 'quests'
    | 'puzzles'
    | 'materials'
    | 'refinement'
    | 'threeEraPrep'
    | 'copperCoffin'
  >(initialSubTab);

  const selectedMap =
    overview.maps.find((m) => m.mapId === selectedMapId) ?? overview.maps[0];
  const selectedMapNodes = overview.nodes.filter((n) => n.mapId === selectedMap?.mapId);
  const growth = state.volume12?.c05AttributeGrowth;
  const availablePoints = growth ? Math.floor(growth.unallocatedUnits / 10) : 0;
  const totalClaimedPoints = growth ? Math.floor(growth.totalEarnedUnits / 10) : 0;
  const visitedMapSet = new Set(state.volume12?.c06?.visitedMaps ?? []);
  const materials = Object.values(VOLUME12_C06_MATERIALS);

  const completedNodeCount = overview.nodes.filter((n) => n.completed).length;
  const completedMainQuestCount = overview.mainQuests.filter((q) => q.completed).length;
  const completedSideQuestCount = overview.sideQuests.filter((q) => q.completed).length;
  const completedPuzzleCount = overview.puzzles.filter((p) => p.progress.completed).length;

  return (
    <section
      id="v12-sec-c06-story"
      data-testid="v12-c06-story-panel"
      className="p-4 bg-[#141821] border border-[#C9A96E]/35 rounded-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#E8C98A]">
            第十二卷·终极篇【诸世长生】（CONTENT-06 IMPL-D · 地图剧情 / 净世挂机征战 / 万道归源 / 三世铜棺四档试炼）
          </h3>
          <p className="text-[11px] text-[#9E9689]">
            真结局【永久破源 (shatter_origin)】后长期成长篇 · 已开放 9 图剧情探索、4 档净世挂机、16 种残余敌人、4 尊区域首领、6 条万道归源配方、三世调查与三世铜棺 I~IV 档终极试炼；终极装备、超脱丹药上限与历史成就补发将于 IMPL-E 开放。
          </p>
        </div>
        <div
          data-testid="v12-c06-eligibility-badge"
          className={`px-2.5 py-1 text-[11px] rounded-xs border ${
            overview.eligibility.eligible
              ? 'bg-[#152822] text-[#67B996] border-[#67B996]/40'
              : 'bg-[#231A1A] text-[#D58C8C] border-[#D58C8C]/35'
          }`}
        >
          {overview.eligibility.eligible ? '✓ 真结局资格已验证' : '✗ 未解锁诸世长生'}
        </div>
      </div>

      {!overview.eligibility.eligible && (
        <div className="p-2.5 text-xs bg-[#211818] border border-[#D58C8C]/30 text-[#E0B0B0] rounded-xs">
          准入说明：{overview.eligibility.reason}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
        <div className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs">
          <div className="text-[#8E8677]">地图 / 探索节点</div>
          <div className="text-[#F5EFE3] font-num">
            {overview.maps.filter((m) => m.unlocked).length}/9 图 · {completedNodeCount}/88 节点
          </div>
        </div>
        <div className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs">
          <div className="text-[#8E8677]">主线 / 支线 / 机关</div>
          <div className="text-[#F5EFE3] font-num">
            主 {completedMainQuestCount}/8 · 支 {completedSideQuestCount}/12 · 机 {completedPuzzleCount}/8
          </div>
        </div>
        <div className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs">
          <div className="text-[#8E8677]">统一原初属性池（C05+C06）</div>
          <div className="text-[#67B996] font-num">
            可用 {availablePoints} 点 · 累计 {totalClaimedPoints} 点
          </div>
        </div>
        <div className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs">
          <div className="text-[#8E8677]">C06 100,000 点预算分区</div>
          <div className="text-[#E2C896] font-num">
            已接线 {overview.budgetPartition.wiredOncePoints} · 待开放 {overview.budgetPartition.futureReservedOncePoints}
          </div>
        </div>
      </div>

      {/* Pending Future Modules Explicit Notice */}
      <div
        data-testid="v12-c06-pending-modules-notice"
        className="p-2 bg-[#171A24] border border-[#C9A96E]/20 rounded-xs text-[11px] text-[#B8B0A0] space-y-0.5"
      >
        <div className="text-[#C9A96E] font-medium">后续阶段开放模块（IMPL-E 仍保持关闭与只读提示）：</div>
        <div>
          • 终极装备（掉落 / 兑换 / 共鸣 / 强化）与超脱丹药上限突破：IMPL-E 开放（当前铜棺胜利仅结算本源属性点与铜棺印记）
        </div>
        <div>
          • 历史成就追溯补发（10,000 点）与完整终局终端 UI：IMPL-E 开放
        </div>
      </div>

      {/* Live Purification Idle, Region Boss & Copper Coffin Mechanism HUD */}
      {(state.activity.type === 'c06_purification_idle' ||
        purification.activeBossMech ||
        copperCoffin.activeSession) && (
        <div
          data-testid="v12-c06-live-hud"
          className="p-2.5 bg-[#121D1A] border border-[#67B996]/35 rounded-xs text-[11px] space-y-1"
        >
          {state.activity.type === 'c06_purification_idle' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#67B996] font-medium">
                净世挂机运行中：【{state.activity.zoneId}】· 已结算 {purification.idleState?.settledCyclesTotal ?? 0} 周期 · 余数 {purification.idleState?.remainderNum ?? 0}/60
              </span>
              <button
                type="button"
                disabled={isTerminalReadOnly || !onStopC06PurificationIdle}
                onClick={() => onStopC06PurificationIdle?.()}
                className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#261818] text-[#E8A0A0] border-[#D58C8C]/40 cursor-pointer disabled:opacity-40"
              >
                停止净世挂机
              </button>
            </div>
          )}
          {purification.activeBossMech && (
            <div className="text-[#F0D59B]">
              区域首领激战中：【{purification.activeBossMech.monsterId}】· 阶段 {purification.activeBossMech.phase}
              {purification.activeBossMech.shieldHp > 0
                ? ` · 残余护盾 ${Math.round(purification.activeBossMech.shieldHp).toLocaleString()}`
                : ''}
              {purification.activeBossMech.bossDamageReductionRemainingSec > 0
                ? ` · 减伤窗口 ${purification.activeBossMech.bossDamageReductionRemainingSec.toFixed(1)}s`
                : ''}
              {purification.activeBossMech.playerOutputSuppressRemainingSec > 0
                ? ` · 出力压制 ${purification.activeBossMech.playerOutputSuppressRemainingSec.toFixed(1)}s`
                : ''}
            </div>
          )}
          {copperCoffin.activeSession && (
            <div data-testid="v12-c06-copper-coffin-live-hud" className="text-[#F5D89C] space-y-0.5">
              <div>
                三世铜棺激战中（仅在线）：第 {copperCoffin.activeSession.tierCode} 档·
                {copperCoffin.activeSession.tierName} · 阶段 {copperCoffin.activeSession.phase}/
                {copperCoffin.tiers.find((t) => t.tier === copperCoffin.activeSession?.tier)?.stat.stageCount ??
                  copperCoffin.activeSession.tier}
                {copperCoffin.activeSession.shieldHp > 0
                  ? ` · 护盾 ${Math.round(copperCoffin.activeSession.shieldHp).toLocaleString()}`
                  : ''}
                {copperCoffin.activeSession.outputSuppressRemainingSec > 0
                  ? ` · 输出压制 ${copperCoffin.activeSession.outputSuppressRemainingSec.toFixed(1)}s`
                  : ''}
                {copperCoffin.activeSession.recoverySuppressRemainingSec > 0
                  ? ` · 回复压制 ${copperCoffin.activeSession.recoverySuppressRemainingSec.toFixed(1)}s`
                  : ''}
                {copperCoffin.activeSession.finalStageAtkBoostApplied
                  ? ` · 终段攻强 +${Math.round(copperCoffin.activeSession.finalStageAtkBoostPct * 100)}%`
                  : ''}
              </div>
              <div className="text-[10px] text-[#C8C0B0]">
                本场锁定准备快照：
                {copperCoffin.activeSession.prepSnapshot.activeLabels.length > 0
                  ? copperCoffin.activeSession.prepSnapshot.activeLabels.join('、')
                  : '无（1.00 倍基准）'}
                {copperCoffin.activeSession.counterTriggers > 0
                  ? ` · 已触发反制 ${copperCoffin.activeSession.counterTriggers} 次`
                  : ''}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 text-xs">
        {(
          [
            { id: 'maps', label: '地图与探索 (9图/88点)' },
            { id: 'purification', label: '净世挂机与征战 (4区/16怪/4首领)' },
            { id: 'quests', label: '主线与支线 (8主/12支)' },
            { id: 'puzzles', label: '机关推演 (8座/32阶)' },
            { id: 'materials', label: '材料与原初总账' },
            { id: 'refinement', label: '万道归源 (6配方)' },
            { id: 'threeEraPrep', label: '三世调查与准备' },
            { id: 'copperCoffin', label: '三世铜棺试炼 (I~IV档)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`px-2.5 py-1 rounded-xs border cursor-pointer ${
              activeSubTab === tab.id
                ? 'bg-[#262015] text-[#F0D59B] border-[#C9A96E]/60'
                : 'bg-[#10141C] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#E8E2D5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Maps & Exploration Nodes */}
      {activeSubTab === 'maps' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {overview.maps.map((m) => (
              <div
                key={m.mapId}
                className={`p-2.5 rounded-xs border text-[11px] space-y-1 ${
                  selectedMap?.mapId === m.mapId
                    ? 'bg-[#1D1B17] border-[#C9A96E]/60'
                    : 'bg-[#10141C] border-[#E8E2D5]/10'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedMapId(m.mapId)}
                    className="text-left font-medium text-[#F5EFE3] hover:text-[#E2C896] cursor-pointer"
                  >
                    [{m.mapCode}] {m.name}
                  </button>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded-xs ${
                      m.unlocked
                        ? 'bg-[#152822] text-[#67B996]'
                        : m.blockedByUnwiredModule
                        ? 'bg-[#262015] text-[#D5A36A]'
                        : 'bg-[#231A1A] text-[#A8A090]'
                    }`}
                  >
                    {m.unlocked ? '已解锁' : m.blockedByUnwiredModule ? '后续阶段解锁' : '未解锁'}
                  </span>
                </div>
                <div className="text-[10px] text-[#9E9689]">{m.reason}</div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-[#8E8677]">
                    {state.currentMapId === m.mapId ? '当前所在' : visitedMapSet.has(m.mapId) ? '已抵达' : '未抵达'}
                  </span>
                  <button
                    type="button"
                    disabled={isTerminalReadOnly || !m.unlocked || !onTravelC06Map}
                    onClick={() => onTravelC06Map?.(m.mapId)}
                    className={`px-2 py-0.5 text-[10px] rounded-xs border ${
                      isTerminalReadOnly || !m.unlocked || !onTravelC06Map
                        ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 cursor-not-allowed'
                        : 'bg-[#1A2633] text-[#8AC4F2] border-[#8AC4F2]/40 cursor-pointer'
                    }`}
                  >
                    前往地图
                  </button>
                </div>
              </div>
            ))}
          </div>

          {selectedMap && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#E2C896]">
                [{selectedMap.mapCode}] {selectedMap.name} · 探索节点（{selectedMapNodes.length} 个）
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {selectedMapNodes.map((node) => (
                  <div
                    key={node.nodeId}
                    className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#F5EFE3] font-medium">
                        {node.name}
                        <span className="ml-1.5 text-[10px] text-[#A8A090]">
                          [{NODE_CATEGORY_LABELS[node.nodeCategory] ?? node.nodeCategory}]
                        </span>
                      </span>
                      <span className="text-[10px] text-[#67B996] font-num">
                        {node.completed ? '已完成' : node.isActive ? '探索中' : '未完成'}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#8E8677]">
                      ID: {node.nodeId}
                      {node.repeatable && node.cooldownRemainingSec > 0
                        ? ` · 冷却剩余 ${node.cooldownRemainingSec}s`
                        : ''}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {node.nodeCategory === 'hidden' && !node.discovered && (
                        <button
                          type="button"
                          disabled={isTerminalReadOnly || !selectedMap.unlocked || !onDiscoverC06HiddenNode}
                          onClick={() => onDiscoverC06HiddenNode?.(node.nodeId)}
                          className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#262015] text-[#F0D59B] border-[#C9A96E]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          发现隐藏节点
                        </button>
                      )}
                      {(!node.isActive) && (
                        <button
                          type="button"
                          disabled={
                            isTerminalReadOnly ||
                            !selectedMap.unlocked ||
                            !node.discovered ||
                            (!node.repeatable && node.completed) ||
                            node.cooldownRemainingSec > 0 ||
                            !onStartC06ExploreNode
                          }
                          onClick={() => onStartC06ExploreNode?.(node.nodeId)}
                          className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#152822] text-[#67B996] border-[#67B996]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          开始探索
                        </button>
                      )}
                      {node.isActive && (
                        <button
                          type="button"
                          disabled={isTerminalReadOnly || !onCompleteC06ExploreNode}
                          onClick={() => onCompleteC06ExploreNode?.(node.nodeId)}
                          className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#1B2B40] text-[#9BD0FF] border-[#9BD0FF]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          完成并结算
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Purification Idle, 16 Residual Enemies & 4 Region Bosses */}
      {activeSubTab === 'purification' && (
        <div data-testid="v12-c06-purification-panel" className="space-y-3">
          <div className="text-[11px] text-[#A8A090]">
            净世挂机按 60 秒整数周期结算（余数按分母 60 精确守恒），在线与离线同率，单次离线封顶 24 小时；净世征战与四大区域首领仅支持在线战斗。
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {purification.zones.map((z) => (
              <div
                key={z.zoneId}
                data-testid={`v12-c06-zone-${z.zoneId}`}
                className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/12 rounded-xs text-[11px] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F5EFE3] font-semibold">
                    [{z.zoneId}] {V12_C06_MAP_DESCRIPTOR_MAP[z.tier.mapId]?.name ?? z.zoneId}
                  </span>
                  <span className="text-[10px] text-[#67B996] font-num">
                    挂机 {z.tier.attrPointsPerHour} 点/h · 材料 {z.tier.idleMatPerHour}/h
                  </span>
                </div>

                {/* 4 Separated Authorities */}
                <div className="flex flex-wrap gap-1 text-[10px]">
                  <span className={`px-1.5 py-0.5 rounded-xs ${z.auth.zoneAccess ? 'bg-[#152822] text-[#67B996]' : 'bg-[#231A1A] text-[#A8A090]'}`}>
                    准入:{z.auth.zoneAccess ? '已开' : '未开'}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded-xs ${z.auth.zoneCombat ? 'bg-[#152822] text-[#67B996]' : 'bg-[#231A1A] text-[#A8A090]'}`}>
                    征战:{z.auth.zoneCombat ? '已开' : '未开'}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded-xs ${z.auth.purificationIdleCert ? 'bg-[#152822] text-[#67B996]' : 'bg-[#262015] text-[#D5A36A]'}`}>
                    挂机认证:{z.auth.purificationIdleCert ? '已认证' : '待破首领'}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded-xs ${z.auth.bossDefeatedRecord ? 'bg-[#152822] text-[#67B996]' : 'bg-[#231A1A] text-[#A8A090]'}`}>
                    首领记录:{z.bossDefeated ? `已破(${z.bossKills})` : '未破'}
                  </span>
                </div>

                {/* Idle Action */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {z.isCurrentIdleZone ? (
                    <button
                      type="button"
                      disabled={isTerminalReadOnly || !onStopC06PurificationIdle}
                      onClick={() => onStopC06PurificationIdle?.()}
                      className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#261818] text-[#E8A0A0] border-[#D58C8C]/40 cursor-pointer disabled:opacity-40"
                    >
                      停止净世挂机
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isTerminalReadOnly || !z.auth.purificationIdleCert || !onStartC06PurificationIdle}
                      onClick={() => onStartC06PurificationIdle?.(z.zoneId)}
                      className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#152822] text-[#67B996] border-[#67B996]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      开启净世挂机
                    </button>
                  )}
                </div>

                {/* Region Boss */}
                <div className="p-2 bg-[#161922] border border-[#C9A96E]/25 rounded-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F0D59B] font-medium">
                      区域首领：{z.boss.name}
                    </span>
                    <span className="text-[10px] text-[#E2C896] font-num">
                      首通 +{z.bossFirstClearPoints} 点 · 150 材料 {z.bossFirstClearClaimed ? '(已领)' : '(未领)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#8E8677]">
                      机制：{z.mech.summary}
                    </span>
                    <button
                      type="button"
                      disabled={isTerminalReadOnly || !z.auth.zoneCombat || !onStartC06Combat}
                      onClick={() => onStartC06Combat?.(z.tier.mapId, z.boss.id)}
                      className="shrink-0 px-2 py-0.5 text-[10px] rounded-xs border bg-[#2B1F16] text-[#F0C886] border-[#C9A96E]/45 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      挑战首领
                    </button>
                  </div>
                </div>

                {/* 4 Residual Enemies */}
                <div className="space-y-1">
                  <div className="text-[10px] text-[#8E8677]">本区黑暗残余敌人（4 种）：</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {z.residuals.map((r) => (
                      <div
                        key={r.monster.id}
                        className="flex items-center justify-between gap-1 px-1.5 py-1 bg-[#141821] border border-[#E8E2D5]/8 rounded-xs"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] text-[#E8E2D5] truncate">{r.monster.name}</div>
                          <div className="text-[9px] text-[#8E8677] font-num">
                            +{r.reward.unitsPerKill / 10}点/杀 · 击杀 {r.kills}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isTerminalReadOnly || !z.auth.zoneCombat || !onStartC06Combat}
                          onClick={() => onStartC06Combat?.(z.tier.mapId, r.monster.id)}
                          className="shrink-0 px-1.5 py-0.5 text-[10px] rounded-xs border bg-[#1A2633] text-[#8AC4F2] border-[#8AC4F2]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          征战
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Main & Side Quests */}
      {activeSubTab === 'quests' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#E2C896]">主线任务（EX-Q01 ~ EX-Q08）</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {overview.mainQuests.map((q) => (
                <div
                  key={q.questId}
                  className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F5EFE3] font-medium">
                      [{q.questId}] {q.name}
                    </span>
                    <span className="text-[10px] text-[#A8A090]">
                      {q.completed ? '已完成' : q.accepted ? '进行中' : q.blockedByUnwiredModule ? '后续阶段阻塞' : '未接取'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#8E8677]">{q.reason}</div>
                  <div className="flex gap-1.5 pt-0.5">
                    {!q.accepted && !q.completed && (
                      <button
                        type="button"
                        disabled={isTerminalReadOnly || !q.canAccept || !onAcceptC06Quest}
                        onClick={() => onAcceptC06Quest?.(q.questId)}
                        className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#1A2633] text-[#8AC4F2] border-[#8AC4F2]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        接取任务
                      </button>
                    )}
                    {q.accepted && !q.completed && (
                      <button
                        type="button"
                        disabled={isTerminalReadOnly || !q.canComplete || !onCompleteC06Quest}
                        onClick={() => onCompleteC06Quest?.(q.questId)}
                        className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#152822] text-[#67B996] border-[#67B996]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        交付结算
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#E2C896]">可选支线任务（EX-SQ01 ~ EX-SQ12 · 不阻塞主线）</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {overview.sideQuests.map((q) => (
                <div
                  key={q.questId}
                  className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F5EFE3] font-medium">
                      [{q.questId}] {q.name}
                    </span>
                    <span className="text-[10px] text-[#A8A090]">
                      {q.completed ? '已完成' : q.accepted ? '进行中' : '可选'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#8E8677]">{q.reason}</div>
                  <div className="flex gap-1.5 pt-0.5">
                    {!q.accepted && !q.completed && (
                      <button
                        type="button"
                        disabled={isTerminalReadOnly || !q.canAccept || !onAcceptC06Quest}
                        onClick={() => onAcceptC06Quest?.(q.questId)}
                        className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#1A2633] text-[#8AC4F2] border-[#8AC4F2]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        接取支线
                      </button>
                    )}
                    {q.accepted && !q.completed && (
                      <button
                        type="button"
                        disabled={isTerminalReadOnly || !q.canComplete || !onCompleteC06Quest}
                        onClick={() => onCompleteC06Quest?.(q.questId)}
                        className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#152822] text-[#67B996] border-[#67B996]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        交付结算
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Puzzles (8 puzzles / 32 stages) */}
      {activeSubTab === 'puzzles' && (
        <div className="space-y-2">
          {overview.puzzles.map((p) => {
            const nextStageIdx = p.progress.solvedStages.length;
            const currentStage = p.stages[nextStageIdx];
            return (
              <div
                key={p.puzzleId}
                className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs text-[11px] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F5EFE3] font-medium">
                    [{p.puzzleId}] {p.name}
                  </span>
                  <span className="text-[10px] text-[#67B996] font-num">
                    进度 {p.progress.solvedStages.length}/{p.stageCount}
                    {p.progress.completed ? ' · 已破解' : ''}
                  </span>
                </div>
                {currentStage && !p.progress.completed && (
                  <div className="space-y-1">
                    <div className="text-[#D6CEBE]">
                      第 {nextStageIdx + 1} 阶段：{currentStage.prompt}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                      {currentStage.options.map((opt, optIdx) => (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isTerminalReadOnly || !onAnswerC06Puzzle}
                          onClick={() => onAnswerC06Puzzle?.(p.puzzleId, nextStageIdx, optIdx)}
                          className="text-left px-2 py-1 text-[10px] rounded-xs border bg-[#171B24] text-[#D6CEBE] border-[#E8E2D5]/15 hover:border-[#C9A96E]/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {optIdx + 1}. {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 4: 5 Materials & Unified Primordial Ledger */}
      {activeSubTab === 'materials' && (
        <div className="space-y-2 text-[11px]">
          <div className="text-xs font-medium text-[#E2C896]">
            C06 终极材料库存（5 种基础注册 · 主链与历史兑换请切换至“万道归源”页签）
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {materials.map((mat) => (
              <div
                key={mat.id}
                className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[#F5EFE3] font-medium">{mat.name}</div>
                  <div className="text-[10px] text-[#8E8677]">{mat.id}</div>
                </div>
                <span className="text-[#67B996] font-num">×{getItemCount(state, mat.id)}</span>
              </div>
            ))}
          </div>
          <div className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs text-[10px] text-[#A8A090]">
            三世证据实证（IMPL-C 已由真实证据链派生）：过去世{' '}
            {refAndPrep.prepSnapshot.proofs.past ? '✓' : '○'} · 现在世{' '}
            {refAndPrep.prepSnapshot.proofs.present ? '✓' : '○'} · 未来世{' '}
            {refAndPrep.prepSnapshot.proofs.future ? '✓' : '○'} · 汇流{' '}
            {refAndPrep.prepSnapshot.proofs.convergence ? '✓' : '○'}（详见“三世调查与准备”页签）
          </div>
        </div>
      )}

      {/* Tab 5: 万道归源 Material Exchange (6 Recipes: 3 Main-Chain + 3 Legacy Optional) */}
      {activeSubTab === 'refinement' && (
        <div data-testid="v12-c06-refinement-tab" className="space-y-2.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-[#E2C896]">
              万道归源·终局材料转换（3 条主链单向合成 + 3 条历史材料可选兑换 · 原子事务）
            </div>
            <div className="text-[10px] text-[#8E8677]">
              已记录事务数：{refAndPrep.recentTxCount}
            </div>
          </div>
          <div className="p-2 bg-[#171A24] border border-[#C9A96E]/25 rounded-xs text-[10px] text-[#B8B0A0]">
            永久保护锁：
            {refAndPrep.protectedItems.map((p) => `${p.name}（当前持有 ×${p.count}）`).join('、')}
            不可被任何转换或兑换配方消耗。
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {refAndPrep.recipes.map((entry) => {
              const r = entry.recipe;
              const canOne = !isTerminalReadOnly && entry.preview1.ok;
              const maxBatch = entry.previewMax.ok ? entry.previewMax.requestedBatches : 0;
              return (
                <div
                  key={r.id}
                  data-testid={`v12-c06-recipe-${r.id}`}
                  className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/12 rounded-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#F5EFE3]">{r.label}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-xs bg-[#1E2330] text-[#C9A96E]">
                      {r.category === 'main_chain' ? '主链升级' : '历史可选'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#A8A090]">
                    消耗：{entry.inputName} ×{r.inputQty}（当前 ×{entry.inputCount}） → 产出：
                    {entry.outputName} ×{r.outputQty}（当前 ×{entry.outputCount}）
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['1', '10', '100', 'max'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        disabled={!canOne || !onExecuteC06Refinement}
                        onClick={() => onExecuteC06Refinement?.(r.id, mode)}
                        className="px-2 py-0.5 text-[10px] rounded-xs border border-[#C9A96E]/40 bg-[#1F1B14] text-[#F0D59B] disabled:opacity-40 cursor-pointer"
                      >
                        {mode === 'max' ? `最大(${maxBatch})` : `×${mode}`}
                      </button>
                    ))}
                  </div>
                  {!entry.preview1.ok && (
                    <div className="text-[10px] text-[#D89A6A]">{entry.preview1.message}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 6: 三世调查与准备 (Three-Era Evidence & Immutable Copper Coffin Prep Snapshot) */}
      {activeSubTab === 'threeEraPrep' && (
        <div data-testid="v12-c06-three-era-prep-tab" className="space-y-2.5 text-[11px]">
          <div className="text-xs font-medium text-[#E2C896]">
            三世溯源调查与铜棺战斗准备快照（IMPL-D 开战时按当前真实存档重算并锁定）
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {(
              [
                {
                  key: 'past',
                  label: '过去世实证',
                  active: refAndPrep.prepSnapshot.proofs.past,
                  effect: '铜棺输出压制 ×0.75',
                },
                {
                  key: 'present',
                  label: '现在世实证',
                  active: refAndPrep.prepSnapshot.proofs.present,
                  effect: '铜棺回复压制 ×0.75',
                },
                {
                  key: 'future',
                  label: '未来世实证',
                  active: refAndPrep.prepSnapshot.proofs.future,
                  effect: '铜棺反制伤害 ×0.80',
                },
                {
                  key: 'convergence',
                  label: '三世汇流实证',
                  active: refAndPrep.prepSnapshot.proofs.convergence,
                  effect: '铜棺护盾与自愈 ×0.85',
                },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className={`p-2 rounded-xs border ${
                  item.active
                    ? 'bg-[#121D1A] border-[#67B996]/45 text-[#E8F5EE]'
                    : 'bg-[#10141C] border-[#E8E2D5]/10 text-[#A8A090]'
                }`}
              >
                <div className="font-medium">
                  {item.label}：{item.active ? '已验证 ✓' : '未完成 ○'}
                </div>
                <div className="text-[10px] opacity-80">{item.effect}</div>
              </div>
            ))}
          </div>
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/12 rounded-xs space-y-1 text-[10px] text-[#C8C0B0]">
            <div>
              准备快照状态：{refAndPrep.prepSnapshot.eligible ? '有效（可交接 IMPL-D）' : '未就绪'} ·
              组合掩码：{refAndPrep.prepSnapshot.combinationMask}/15 · 签名：
              {refAndPrep.prepSnapshot.signature}
            </div>
            <div>
              倍率预览：输出压制 ×{refAndPrep.prepSnapshot.multipliers.outputSuppressMult} · 回复压制 ×
              {refAndPrep.prepSnapshot.multipliers.recoverySuppressMult} · 反制伤害 ×
              {refAndPrep.prepSnapshot.multipliers.counterDamageMult} · 护盾倍率 ×
              {refAndPrep.prepSnapshot.multipliers.shieldMult} · 自愈倍率 ×
              {refAndPrep.prepSnapshot.multipliers.healMult}
            </div>
            <div>
              已生效词条：
              {refAndPrep.prepSnapshot.activeLabels.length > 0
                ? refAndPrep.prepSnapshot.activeLabels.join('、')
                : '无（按未调查 1.00 倍基准进场）'}
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: 三世铜棺四档终极试炼 (IMPL-D WP-D29) */}
      {activeSubTab === 'copperCoffin' && (
        <div data-testid="v12-c06-copper-coffin-tab" className="space-y-3 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-[#E2C896]">
              祭道之上·三世铜棺之主（唯一首领实体 · I~IV 档四重终极试炼 · 仅支持在线挑战）
            </div>
            <div className="flex flex-wrap gap-2 text-[10px] font-num">
              <span className="px-2 py-0.5 rounded-xs bg-[#171B24] border border-[#C9A96E]/35 text-[#F0D59B]">
                最高首通：{copperCoffin.highestClearedTier}/4 档
              </span>
              <span className="px-2 py-0.5 rounded-xs bg-[#152822] border border-[#67B996]/35 text-[#67B996]">
                铜棺印记：×{copperCoffin.marksCount}
              </span>
              <span
                data-testid="v12-c06-copper-coffin-cooldown"
                className={`px-2 py-0.5 rounded-xs border ${
                  copperCoffin.respawnRemainingSec > 0
                    ? 'bg-[#261818] border-[#D58C8C]/40 text-[#E8A0A0]'
                    : 'bg-[#152822] border-[#67B996]/35 text-[#67B996]'
                }`}
              >
                {copperCoffin.respawnRemainingSec > 0
                  ? `共享冷却剩余：${copperCoffin.respawnRemainingSec}s`
                  : '共享冷却：就绪'}
              </span>
            </div>
          </div>

          <div className="p-2 bg-[#171A24] border border-[#C9A96E]/25 rounded-xs text-[10px] text-[#B8B0A0] space-y-0.5">
            <div>
              在线规则：三世铜棺禁止离线挂机与自动结算，离线或读档将安全终止进行中挑战（0 奖励）；全四档共用单一冷却（60/90/120/180 分钟），切换档位不可绕过。
            </div>
            <div>
              准备快照（开战实时重算并锁定）：输出压制 ×{copperCoffin.prepSnapshot.multipliers.outputSuppressMult} · 回复压制 ×
              {copperCoffin.prepSnapshot.multipliers.recoverySuppressMult} · 反制伤害 ×
              {copperCoffin.prepSnapshot.multipliers.counterDamageMult} · 护盾/自愈 ×
              {copperCoffin.prepSnapshot.multipliers.shieldMult}
            </div>
            <div className="text-[#D5A36A]">
              IMPL-E 边界：终极装备（掉落 / 兑换 / 共鸣 / 强化）与超脱丹药上限突破当前保持关闭，胜利后仅发放冻结本源属性点与铜棺印记。
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {copperCoffin.tiers.map((entry) => {
              const disabled =
                isTerminalReadOnly || !entry.access.allowed || !onStartC06CopperCoffin;
              return (
                <div
                  key={entry.tier}
                  data-testid={`v12-c06-copper-coffin-tier-${entry.tier}`}
                  className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/12 rounded-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F5EFE3] font-semibold">
                      第 {entry.stat.code} 档 · {entry.stat.name}（{entry.stat.stageCount} 阶段）
                    </span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] rounded-xs ${
                        entry.firstCleared
                          ? 'bg-[#152822] text-[#67B996]'
                          : entry.access.allowed
                          ? 'bg-[#262015] text-[#F0D59B]'
                          : 'bg-[#231A1A] text-[#A8A090]'
                      }`}
                    >
                      {entry.firstCleared ? '已首通 ✓' : entry.access.allowed ? '可挑战' : '未解锁/冷却中'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#9E9689] font-num">
                    HP {entry.stat.stats.hp.toExponential(2)} · ATK {entry.stat.stats.atk.toExponential(2)} · DEF{' '}
                    {entry.stat.stats.def.toExponential(2)} · 建议 TTK {entry.stat.targetTtkSecRange[0]}~
                    {entry.stat.targetTtkSecRange[1]}s
                  </div>
                  <div className="text-[10px] text-[#B8B0A0]">
                    机制：
                    {[
                      entry.mech.outputSuppress ? entry.mech.outputSuppress.name : null,
                      entry.mech.quakeBurst ? entry.mech.quakeBurst.name : null,
                      entry.mech.recoverySuppress ? entry.mech.recoverySuppress.name : null,
                      entry.mech.counterAttack
                        ? `${entry.mech.counterAttack.name}(上限${entry.mech.counterAttack.maxTriggers}次)`
                        : null,
                      entry.mech.shieldTriggers.length > 0
                        ? `护盾(${entry.mech.shieldTriggers.map((s) => `${s.atHpPct}%`).join('/')})`
                        : null,
                      entry.mech.healTriggers.length > 0
                        ? `一次性自愈(${entry.mech.healTriggers.map((h) => `${h.atHpPct}%`).join('/')})`
                        : null,
                      entry.mech.finalStageAtkBoostPct > 0
                        ? `终段攻强+${Math.round(entry.mech.finalStageAtkBoostPct * 100)}%`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  <div className="text-[10px] text-[#E2C896] font-num">
                    首通 +{entry.reward.firstClearAttrPoints} 点 · 重复 +{entry.reward.repeatAttrPoints} 点 · 印记 ×
                    {entry.reward.copperCoffinMarks} · 冷却 {Math.round(entry.reward.sharedRespawnSec / 60)} 分钟
                  </div>
                  <div className="text-[10px] text-[#8E8677]">状态：{entry.access.reason}</div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button
                      type="button"
                      data-testid={`v12-c06-copper-coffin-start-canonical-${entry.tier}`}
                      disabled={disabled}
                      onClick={() =>
                        onStartC06CopperCoffin?.(copperCoffin.canonicalArenaMapId, entry.tier)
                      }
                      className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#2B1F16] text-[#F0C886] border-[#C9A96E]/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      祭坛入口挑战（第 {entry.stat.code} 档）
                    </button>
                    <button
                      type="button"
                      data-testid={`v12-c06-copper-coffin-start-legacy-${entry.tier}`}
                      disabled={disabled}
                      onClick={() =>
                        onStartC06CopperCoffin?.(copperCoffin.legacyCompatMapId, entry.tier)
                      }
                      className="px-2 py-0.5 text-[10px] rounded-xs border bg-[#1A2633] text-[#8AC4F2] border-[#8AC4F2]/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      旧入口兼容挑战
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
