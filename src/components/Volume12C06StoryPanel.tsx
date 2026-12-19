import React, { useState } from 'react';
import { GameState, Volume12C06PurificationZoneId } from '../game/types';
import {
  V12_C06_MAP_DESCRIPTOR_MAP,
  VOLUME12_C06_MATERIALS,
} from '../game/data/volume12Content06FrozenData';
import { getItemCount } from '../game/systems/inventorySystem';
import {
  getV12C06PurificationOverview,
  getV12C06StoryOverview,
} from '../game/systems/volume12Content06System';

export interface Volume12C06StoryPanelProps {
  state: GameState;
  isTerminalReadOnly: boolean;
  initialSubTab?: 'maps' | 'purification' | 'quests' | 'puzzles' | 'materials';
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
}) => {
  const overview = getV12C06StoryOverview(state);
  const purification = getV12C06PurificationOverview(state);
  const [selectedMapId, setSelectedMapId] = useState<string>(
    overview.maps[0]?.mapId ?? 'map_v12_c06_ex01_ember_plains'
  );
  const [activeSubTab, setActiveSubTab] = useState<
    'maps' | 'purification' | 'quests' | 'puzzles' | 'materials'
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
            第十二卷·终极篇【诸世长生】（CONTENT-06 IMPL-B · 地图剧情 / 净世挂机 / 净世征战 / 四大区域首领）
          </h3>
          <p className="text-[11px] text-[#9E9689]">
            真结局【永久破源 (shatter_origin)】后长期成长篇 · 已开放 9 图剧情探索、4 档净世挂机（60s 整数余数守恒）、16 种残余敌人与 4 尊区域首领；材料兑换 / 铜棺四档挑战将于后续阶段开放。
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
        <div className="text-[#C9A96E] font-medium">后续阶段开放模块（当前仍保持关闭与只读提示）：</div>
        <div>
          • 材料兑换 / 万道长生丹药 / 终极装备合成：IMPL-C 开放（当前仅展示基础材料产出与库存）
        </div>
        <div>
          • 三世铜棺四档终极挑战战斗 / 三世战斗减压实证：IMPL-D 开放（暂不结算 24,000 点铜棺首通权益）
        </div>
        <div>
          • 历史成就追溯补发 / 完整终局终端 UI：IMPL-E 开放（暂不结算 10,000 点成就权益）
        </div>
      </div>

      {/* Live Purification Idle & Region Boss Mechanism HUD */}
      {(state.activity.type === 'c06_purification_idle' || purification.activeBossMech) && (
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
            C06 终极材料库存（5 种基础注册 · 兑换与丹药将于 IMPL-C 开放）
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
            三世剧情探索线索（非战斗减压实证）：过去世 {overview.threeEraStoryEvidence.past ? '✓' : '○'} · 现在世{' '}
            {overview.threeEraStoryEvidence.present ? '✓' : '○'} · 未来世{' '}
            {overview.threeEraStoryEvidence.future ? '✓' : '○'} · 汇流{' '}
            {overview.threeEraStoryEvidence.convergence ? '✓' : '○'}（铜棺战斗减压实证 threeEraProofs 仅于 IMPL-D 开放）
          </div>
        </div>
      )}
    </section>
  );
};
