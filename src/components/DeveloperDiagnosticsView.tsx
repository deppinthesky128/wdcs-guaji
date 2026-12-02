import React, { useMemo, useState } from 'react';
import {
  EXPLORATION_NODES,
  EXPLORATION_PUZZLES,
  VOLUME1_MAP_CHAIN,
  VOLUME2_MAP_CHAIN,
  VOLUME3_EIGHT_REGIONS_CHAIN,
} from '../game/data/explorationData';
import { MAP_LIST, MAPS } from '../game/data/maps';
import { getRealmByIndex } from '../game/data/realms';
import { QUESTS } from '../game/data/techniques';
import { LEGEND_CHARACTERS, WORLD_ERAS } from '../game/data/worldLore';
import { formatCompactCn } from '../game/format';
import { runSaveIntegrityAudit } from '../game/systems/cdkAndDiagnosticsSystem';
import {
  getMapExplorationStatus,
  isNodePrereqMet,
} from '../game/systems/explorationSystem';
import {
  IDLE_DURATION_PRESETS,
  IdleSimDurationPreset,
  IdleSimulationReport,
  PLAYER_ARCHETYPES,
  PlayerArchetypeId,
  runAllArchetypeSimulations,
  runLongTermIdleSimulation,
} from '../game/systems/idleSimulatorSystem';
import { getDisplayMap, isModEnabled, MOD_PACKS } from '../game/systems/modSystem';
import {
  auditCombatPowerCurve,
  auditExplorationGraph,
  auditMaterialSupplyChain,
} from '../game/systems/pityAndSupplySystem';
import { auditTalentsIntegrity } from '../game/systems/talentsSystem';
import { runVolume7WarDiagnostics } from '../game/systems/borderWarSystem';
import { runVolume8Diagnostics } from '../game/systems/immortalDomainSystem';
import { runVolume9Diagnostics } from '../game/systems/seaVoyageSystem';
import { runVolume10Diagnostics } from '../game/systems/ultimateAncientLandSystem';
import { runVolume11Diagnostics } from '../game/systems/aboveHeavensSystem';
import { getSaveSlotIndex, isValidSaveSlotId, SaveSlotId } from '../game/systems/saveSystem';
import { GameState } from '../game/types';

export type SandboxActionType =
  | 'jump_immortal_prologue'
  | 'simulate_volume1_clear'
  | 'simulate_volume2_ready'
  | 'simulate_volume3_ready'
  | 'simulate_volume4_ready'
  | 'simulate_volume5_ready'
  | 'simulate_volume6_ready'
  | 'simulate_volume7_ready'
  | 'simulate_volume8_ready'
  | 'simulate_volume9_ready'
  | 'simulate_volume10_ready'
  | 'simulate_volume11_ready'
  | 'grant_test_resources'
  | 'sync_all';

interface DeveloperDiagnosticsViewProps {
  state: GameState;
  activeSlotId?: SaveSlotId | null;
  isSandboxMode: boolean;
  onEnterSandbox: () => void;
  onExitSandbox: () => void;
  onSandboxAction: (action: SandboxActionType) => void;
}

type DiagTab = 'overview' | 'power' | 'supply' | 'graph' | 'idle_sim' | 'inspector' | 'sandbox';

export const DeveloperDiagnosticsView: React.FC<DeveloperDiagnosticsViewProps> = ({
  state,
  activeSlotId = null,
  isSandboxMode,
  onEnterSandbox,
  onExitSandbox,
  onSandboxAction,
}) => {
  const [tab, setTab] = useState<DiagTab>('overview');
  const [inspectTargetType, setInspectTargetType] = useState<'map' | 'node' | 'quest' | 'char'>('map');
  const [inspectTargetId, setInspectTargetId] = useState<string>('stone_village');
  const [simDuration, setSimDuration] = useState<IdleSimDurationPreset>('8h_offline');
  const [simReports, setSimReports] = useState<IdleSimulationReport[]>([]);

  const modEnabled = isModEnabled(state, 'perfect_zhetian');
  const integrityChecks = useMemo(
    () => runSaveIntegrityAudit(state, activeSlotId),
    [state, activeSlotId]
  );
  const powerAudit = useMemo(() => auditCombatPowerCurve(state), [state]);
  const supplyAudit = useMemo(() => auditMaterialSupplyChain(state), [state]);
  const graphAudit = useMemo(() => auditExplorationGraph(state), [state]);
  const v1Statuses = useMemo(
    () => VOLUME1_MAP_CHAIN.map((id) => getMapExplorationStatus(state, id)),
    [state]
  );
  const v2Statuses = useMemo(
    () => VOLUME2_MAP_CHAIN.map((id) => getMapExplorationStatus(state, id)),
    [state]
  );
  const v3Statuses = useMemo(
    () => VOLUME3_EIGHT_REGIONS_CHAIN.map((id) => getMapExplorationStatus(state, id)),
    [state]
  );
  const talentAudit = useMemo(() => auditTalentsIntegrity(), []);
  const warDiagnostics = useMemo(() => runVolume7WarDiagnostics(state), [state]);
  const v8Diagnostics = useMemo(() => runVolume8Diagnostics(state), [state]);
  const v9Diagnostics = useMemo(() => runVolume9Diagnostics(state), [state]);
  const v10Diagnostics = useMemo(() => runVolume10Diagnostics(state), [state]);
  const v11Diagnostics = useMemo(() => runVolume11Diagnostics(state), [state]);

  const unreachableMaterials = supplyAudit.filter((s) => s.status === 'unreachable_error');
  const integrityFails = integrityChecks.filter((c) => c.status === 'fail');

  const inspectResult = useMemo(() => {
    if (inspectTargetType === 'map') {
      const m = MAPS[inspectTargetId];
      if (!m) return ['未找到该地图'];
      const minRealm = m.unlockCondition.minRealmIndex ?? 0;
      const lines = [
        `地图ID：${m.id} · 显示名：${getDisplayMap(state, m.id).name}`,
        `区域类型：${m.zoneType ?? m.type} · Mod专属：${m.modId ? m.modId : '否（基础游戏）'}`,
        `境界门槛：${getRealmByIndex(minRealm).fullName}（当前 ${getRealmByIndex(state.realmIndex).fullName} → ${state.realmIndex >= minRealm ? '已满足' : '未满足'}）`,
        `解锁状态：${state.unlockedMaps.includes(m.id) ? '已解锁' : '未解锁'}`,
      ];
      if (m.unlockCondition.requiredExplorationMapId) {
        const prevSum = getMapExplorationStatus(state, m.unlockCondition.requiredExplorationMapId);
        lines.push(
          `前置主线探索：${prevSum.mapName}（${prevSum.mainDone}/${prevSum.mainTotal}）`
        );
      }
      if (m.unlockCondition.requiredPlotFlags && m.unlockCondition.requiredPlotFlags.length > 0) {
        lines.push(
          `前置剧情标记：${m.unlockCondition.requiredPlotFlags
            .map((f: string) => `${f}[${state.lore.plotFlags.includes(f) ? '✓' : '✗'}]`)
            .join('、')}`
        );
      }
      return lines;
    }

    if (inspectTargetType === 'node') {
      const n = EXPLORATION_NODES.find((x) => x.id === inspectTargetId);
      if (!n) return ['未找到该探索节点'];
      const pre = isNodePrereqMet(state, n);
      const done = state.exploration?.completedNodes.includes(n.id);
      return [
        `节点ID：${n.id} · 标题：${n.title} · 分类：${n.category}`,
        `所属地图：${n.mapId} · 已完成：${done ? '是' : '否'}`,
        `前置校验：${pre.ok ? '全部满足' : pre.missingReasons.join('；')}`,
        `关联谜题：${n.puzzleId ? `${n.puzzleId}（已解=${Boolean(state.exploration?.puzzles[n.puzzleId]?.solved)}）` : '无'}`,
      ];
    }

    if (inspectTargetType === 'quest') {
      const q = QUESTS.find((x) => x.id === inspectTargetId);
      if (!q) return ['未找到该任务'];
      const st = state.quests[q.id];
      return [
        `任务ID：${q.id} · 标题：${q.title} · Mod专属：${q.modId ?? '否'}`,
        `当前状态：${st?.status ?? '未触发'}`,
        `前置任务：${q.prereqQuestId ?? '无'}`,
        `进度：${st ? st.progress.join('/') : 'N/A'}`,
      ];
    }

    const ch = LEGEND_CHARACTERS.find((x) => x.id === inspectTargetId);
    if (!ch) return ['未找到该人物'];
    const stage = state.lore.characterStages[ch.id] ?? 0;
    const reqClues = ch.stages.flatMap((s) => s.unlockGate.requiredClues ?? []);
    const uniqueClues = Array.from(new Set(reqClues));
    return [
      `人物ID：${ch.id} · 层级：Tier ${ch.powerTier} · 所属纪元：${ch.eraId}`,
      `当前揭示阶段：Stage ${stage} / 5`,
      `已领传承：${state.lore.claimedInheritances.includes(ch.id) ? '是' : '否'} · 已破投影：${state.lore.completedProjections.includes(ch.id) ? '是' : '否'}`,
      `关联古史线索：${uniqueClues.map((c: string) => `${c}[${state.lore.discoveredClues.includes(c) ? '✓' : '✗'}]`).join('、') || '无'}`,
    ];
  }, [inspectTargetId, inspectTargetType, state]);

  const inspectorOptions = useMemo(() => {
    if (inspectTargetType === 'map') {
      return MAP_LIST.map((m) => ({ id: m.id, label: `${m.id} (${getDisplayMap(state, m.id).name})` }));
    }
    if (inspectTargetType === 'node') {
      return EXPLORATION_NODES.map((n) => ({ id: n.id, label: `${n.id} (${n.title})` }));
    }
    if (inspectTargetType === 'quest') {
      return QUESTS.map((q) => ({ id: q.id, label: `${q.id} (${q.title})` }));
    }
    return LEGEND_CHARACTERS.map((c) => ({ id: c.id, label: `${c.id} (Tier ${c.powerTier})` }));
  }, [inspectTargetType, state]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] text-[#E07A68] tracking-[0.2em] uppercase">
            DEVELOPER DIAGNOSTICS · 仅开发调试可见
          </div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-1">
            开发诊断与架构自检中心
          </h1>
          <p className="text-xs text-[#A8A090] mt-1">
            实时巡检存档完整性、Mod 分桶隔离、战力曲线、材料防卡关链、探索依赖图与隔离沙盒。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSandboxMode ? (
            <button
              type="button"
              onClick={onExitSandbox}
              className="px-3.5 py-2 text-xs font-semibold bg-[#B84A39] hover:bg-[#CA5947] text-[#F5EFE3] rounded-xs cursor-pointer"
            >
              退出沙盒并恢复正式存档
            </button>
          ) : (
            <button
              type="button"
              onClick={onEnterSandbox}
              className="px-3.5 py-2 text-xs font-semibold border border-[#C9A96E]/50 bg-[#C9A96E]/12 text-[#E2C896] hover:bg-[#C9A96E]/22 rounded-xs cursor-pointer"
            >
              进入隔离调试沙盒
            </button>
          )}
        </div>
      </div>

      {/* Top Health Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
          <div className="text-[11px] text-[#8E8677]">存档完整性</div>
          <div
            className={`text-lg font-bold font-num mt-1 ${
              integrityFails.length === 0 ? 'text-[#7EC8A7]' : 'text-[#E07A68]'
            }`}
          >
            {integrityFails.length === 0 ? 'PASS' : `${integrityFails.length} 项失败`}
          </div>
          <div className="text-[11px] text-[#787266] font-num">
            {activeSlotId && isValidSaveSlotId(activeSlotId)
              ? `存档${getSaveSlotIndex(activeSlotId)} · `
              : ''}
            Save v{state.version} · {state.saveId?.slice(0, 14)}
          </div>
        </div>

        <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
          <div className="text-[11px] text-[#8E8677]">Mod 隔离状态</div>
          <div className="text-lg font-bold mt-1 text-[#E2C896]">
            {modEnabled ? '已启用' : '纯净原版'}
          </div>
          <div className="text-[11px] text-[#787266] font-num">
            {MOD_PACKS.perfect_zhetian.version} · 分桶：{state.modSaves?.perfect_zhetian ? '已备份' : '就绪'}
          </div>
        </div>

        <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
          <div className="text-[11px] text-[#8E8677]">材料防卡关审计</div>
          <div
            className={`text-lg font-bold font-num mt-1 ${
              unreachableMaterials.length === 0 ? 'text-[#7EC8A7]' : 'text-[#E07A68]'
            }`}
          >
            {unreachableMaterials.length === 0
              ? '0 缺口'
              : `${unreachableMaterials.length} 项红警`}
          </div>
          <div className="text-[11px] text-[#787266] font-num">
            已审计 {supplyAudit.length} 种关键材料
          </div>
        </div>

        <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
          <div className="text-[11px] text-[#8E8677]">探索图依赖审计</div>
          <div
            className={`text-lg font-bold font-num mt-1 ${
              !graphAudit.hasCycles && graphAudit.unreachableMainNodes.length === 0
                ? 'text-[#7EC8A7]'
                : 'text-[#E07A68]'
            }`}
          >
            {graphAudit.hasCycles ? '检测到死循环' : '无循环依赖'}
          </div>
          <div className="text-[11px] text-[#787266] font-num">
            {graphAudit.totalNodes} 节点 · {graphAudit.totalPuzzles} 谜题
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E8E2D5]/10 pb-3">
        {(
          [
            { id: 'overview', label: '总览与存档校验' },
            { id: 'power', label: '战力跨度诊断' },
            { id: 'supply', label: `材料防卡关（${unreachableMaterials.length}红警）` },
            { id: 'graph', label: '探索与配方依赖' },
            { id: 'idle_sim', label: '长期挂机模拟' },
            { id: 'inspector', label: '条件查阅器' },
            { id: 'sandbox', label: '隔离沙盒调试' },
          ] as { id: DiagTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs rounded-xs cursor-pointer transition-colors ${
              tab === t.id
                ? 'bg-[#C9A96E] text-[#111317] font-semibold'
                : 'bg-[#151921] text-[#A8A090] hover:text-[#F5EFE3]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Overview & Save Integrity */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
              存档完整性巡检（{integrityChecks.length} 项）
            </h2>
            <div className="space-y-2">
              {integrityChecks.map((chk) => (
                <div
                  key={chk.id}
                  className="p-3 bg-[#1A1F29] rounded-xs border border-[#E8E2D5]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#F5EFE3]">{chk.label}</div>
                    <div className="text-[11px] text-[#9A9386] font-num mt-0.5">{chk.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-xs uppercase shrink-0 ${
                      chk.status === 'pass'
                        ? 'bg-[#4C9A7A]/18 text-[#7EC8A7]'
                        : chk.status === 'warn'
                          ? 'bg-[#C9A96E]/18 text-[#E2C896]'
                          : 'bg-[#B84A39]/25 text-[#E88A7C]'
                    }`}
                  >
                    {chk.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            data-testid="vol7-war-diagnostics"
            className="p-5 bg-[#191417] border border-red-500/30 rounded-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-red-200">
                第七卷《边荒烽火与不朽王影》战争专项诊断（7.1–7.10 · 共 {warDiagnostics.length} 项）
              </h2>
              <span className="text-xs font-num text-emerald-300">
                通过 {warDiagnostics.filter((w) => w.status === 'pass').length} / {warDiagnostics.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {warDiagnostics.map((chk) => (
                <div
                  key={chk.code}
                  data-testid={`war-diag-${chk.code}`}
                  className="p-3 bg-[#1E171A] rounded-xs border border-red-500/20 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#F5EFE3]">
                      [{chk.code}] {chk.label}
                    </div>
                    <div className="text-[11px] text-[#A8A090] font-num mt-0.5">{chk.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-xs uppercase shrink-0 ${
                      chk.status === 'pass'
                        ? 'bg-[#4C9A7A]/18 text-[#7EC8A7]'
                        : chk.status === 'warn'
                          ? 'bg-[#C9A96E]/18 text-[#E2C896]'
                          : 'bg-[#B84A39]/25 text-[#E88A7C]'
                    }`}
                  >
                    {chk.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            data-testid="vol8-diagnostics"
            className="p-5 bg-[#101821] border border-cyan-400/35 rounded-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-cyan-200">
                第八卷《仙域·葬土与长生古路》专项诊断（8.1–8.10 · 共 {v8Diagnostics.length} 项）
              </h2>
              <span className="text-xs font-num text-emerald-300">
                通过 {v8Diagnostics.filter((w) => w.status === 'pass').length} / {v8Diagnostics.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {v8Diagnostics.map((chk) => (
                <div
                  key={chk.code}
                  data-testid={`v8-diag-${chk.code}`}
                  className="p-3 bg-[#14202B] rounded-xs border border-cyan-400/20 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#F5EFE3]">
                      [{chk.code}] {chk.label}
                    </div>
                    <div className="text-[11px] text-[#A8A090] font-num mt-0.5">{chk.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-xs uppercase shrink-0 ${
                      chk.status === 'pass'
                        ? 'bg-[#4C9A7A]/18 text-[#7EC8A7]'
                        : chk.status === 'warn'
                          ? 'bg-[#C9A96E]/18 text-[#E2C896]'
                          : 'bg-[#B84A39]/25 text-[#E88A7C]'
                    }`}
                  >
                    {chk.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            data-testid="vol9-diagnostics"
            className="p-5 bg-[#0C1722] border border-cyan-500/45 rounded-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-cyan-100">
                第九卷《界海·万界沉浮》专项诊断（9.1–9.12 · 共 {v9Diagnostics.length} 项）
              </h2>
              <span className="text-xs font-num text-emerald-300">
                通过 {v9Diagnostics.filter((w) => w.status === 'pass').length} / {v9Diagnostics.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {v9Diagnostics.map((chk) => (
                <div
                  key={chk.code}
                  data-testid={`v9-diag-${chk.code}`}
                  className="p-3 bg-[#102030] rounded-xs border border-cyan-500/25 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#F5EFE3]">
                      [{chk.code}] {chk.label}
                    </div>
                    <div className="text-[11px] text-[#A8A090] font-num mt-0.5">{chk.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-xs uppercase shrink-0 ${
                      chk.status === 'pass'
                        ? 'bg-[#4C9A7A]/18 text-[#7EC8A7]'
                        : chk.status === 'warn'
                          ? 'bg-[#C9A96E]/18 text-[#E2C896]'
                          : 'bg-[#B84A39]/25 text-[#E88A7C]'
                    }`}
                  >
                    {chk.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            data-testid="vol10-diagnostics"
            className="p-5 bg-[#121110] border border-stone-600/60 rounded-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-stone-100">
                第十卷《堤坝彼岸·终极古地》专项诊断（10.1–10.15 · 共 {v10Diagnostics.length} 项）
              </h2>
              <span className="text-xs font-num text-emerald-300">
                通过 {v10Diagnostics.filter((w) => w.status === 'pass').length} / {v10Diagnostics.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {v10Diagnostics.map((chk) => (
                <div
                  key={chk.code}
                  data-testid={`v10-diag-${chk.code}`}
                  className="p-3 bg-[#1A1816] rounded-xs border border-stone-700/60 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#F5EFE3]">
                      [{chk.code}] {chk.label}
                    </div>
                    <div className="text-[11px] text-[#A8A090] font-num mt-0.5">{chk.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-xs uppercase shrink-0 ${
                      chk.status === 'pass'
                        ? 'bg-[#4C9A7A]/18 text-[#7EC8A7]'
                        : chk.status === 'warn'
                          ? 'bg-[#C9A96E]/18 text-[#E2C896]'
                          : 'bg-[#B84A39]/25 text-[#E88A7C]'
                    }`}
                  >
                    {chk.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            data-testid="vol11-diagnostics"
            className="p-5 bg-[#151921] border border-[#C9A96E]/45 rounded-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                第十一卷《上苍之上·诡异源头》专项诊断（共 {v11Diagnostics.length} 项）
              </h2>
              <span className="text-xs font-num text-[#67B996]">
                通过 {v11Diagnostics.filter((w) => w.passed).length} / {v11Diagnostics.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {v11Diagnostics.map((chk) => (
                <div
                  key={chk.id}
                  data-testid={`v11-diag-${chk.id}`}
                  className="p-3 bg-[#191E28] rounded-xs border border-[#E8E2D5]/10 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#F5EFE3]">{chk.label}</div>
                    <div className="text-[11px] text-[#A8A090] font-num mt-0.5">{chk.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-xs uppercase shrink-0 ${
                      chk.passed
                        ? 'bg-[#4C9A7A]/18 text-[#7EC8A7]'
                        : 'bg-[#B84A39]/25 text-[#E88A7C]'
                    }`}
                  >
                    {chk.passed ? 'pass' : 'fail'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-2 text-xs font-num">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3] mb-2">
                核心运行态快照
              </h2>
              <div>当前境界：{getRealmByIndex(state.realmIndex).fullName} (idx={state.realmIndex})</div>
              <div>当前地图：{state.currentMapId} · 活动：{state.activity.type}</div>
              <div>铜钱：{formatCompactCn(state.copper)} · 灵石：{formatCompactCn(state.spiritRoot.spiritStones)}</div>
              <div>已解锁地图：{state.unlockedMaps.length} 个（{state.unlockedMaps.join(', ')}）</div>
              <div>已解锁纪元：{state.lore.unlockedEras.join(', ')} / 共 {WORLD_ERAS.length} 纪元</div>
              <div>已完成/领奖任务：{Object.values(state.quests).filter((q) => q.status === 'claimed' || q.status === 'completed').length} 项</div>
              <div>已兑换 CDK：{state.redeemedCdks?.join(', ') || '无'}</div>
              <div>自动存档次数：{state.autoSaveMeta?.saveCount ?? 0} · 上次离线：{state.offlineMeta?.lastDurationSec ?? 0}s</div>
              <div>
                天赋神通自检：{talentAudit.totalTalents} 门 · 异常 {talentAudit.brokenRefs.length + talentAudit.circularPrereqPaths.length + talentAudit.aboveSrRealmOnlyCount} 项（{talentAudit.ok ? 'PASS' : 'WARN'}）
              </div>
              <div>
                虚神界：积分 {state.virtualGodRealm?.points ?? 0} · 已通试炼 {state.virtualGodRealm?.clearedTrials.length ?? 0} 场 · 已破碑 {state.virtualGodRealm?.brokenRecordIds.length ?? 0}/6
              </div>
            </section>

            <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-2">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                18 位古史人物揭示阶段矩阵
              </h2>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-num">
                {LEGEND_CHARACTERS.map((ch) => {
                  const stg = state.lore.characterStages[ch.id] ?? 0;
                  return (
                    <div
                      key={ch.id}
                      className="px-2.5 py-1.5 bg-[#1A1F29] rounded-xs flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-[#D6CEBE]">{ch.id}</span>
                      <span className={stg > 0 ? 'text-[#E2C896]' : 'text-[#6E685D]'}>
                        S{stg}/5
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Combat Power Curve */}
      {tab === 'power' && (
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
          <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
            各区域怪物战力跨度诊断（共 {powerAudit.length} 个战斗目标）
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E8E2D5]/12 text-[#8E8677]">
                  <th className="py-2 pr-3">地图</th>
                  <th className="py-2 pr-3">怪物</th>
                  <th className="py-2 pr-3">层级</th>
                  <th className="py-2 pr-3">估算战力</th>
                  <th className="py-2 pr-3">同图倍率</th>
                  <th className="py-2">评估</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D5]/6 font-num">
                {powerAudit.map((row) => (
                  <tr key={`${row.mapId}-${row.monsterId}`}>
                    <td className="py-2 pr-3 text-[#D6CEBE]">{row.mapName}</td>
                    <td className="py-2 pr-3 text-[#F5EFE3]">{row.monsterName}</td>
                    <td className="py-2 pr-3 text-[#A8A090]">{row.tier}</td>
                    <td className="py-2 pr-3 text-[#E2C896]">{formatCompactCn(row.estimatedPower)}</td>
                    <td className="py-2 pr-3">{row.ratioToMapBaseline}x</td>
                    <td
                      className={`py-2 ${
                        row.status === 'ok'
                          ? 'text-[#7EC8A7]'
                          : row.status === 'warning'
                            ? 'text-[#E2C896]'
                            : 'text-[#E07A68]'
                      }`}
                    >
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Material Supply-Chain Anti-Softlock */}
      {tab === 'supply' && (
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
              关键材料产出链巡检（0 产出自动标红报错）
            </h2>
            <span className="text-xs font-num text-[#7EC8A7]">
              多渠道替代占比：{supplyAudit.filter((s) => s.hasAlternativeChannel).length}/{supplyAudit.length}
            </span>
          </div>
          <div className="space-y-2">
            {supplyAudit.map((row) => (
              <div
                key={row.itemId}
                className={`p-3 rounded-xs border text-xs space-y-1 ${
                  row.status === 'unreachable_error'
                    ? 'bg-[#B84A39]/20 border-[#E07A68] text-[#FFD3CC]'
                    : row.status === 'single_source'
                      ? 'bg-[#1A1F29] border-[#C9A96E]/25'
                      : 'bg-[#1A1F29] border-[#E8E2D5]/8'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#F5EFE3]">
                    {row.itemName} <span className="font-num text-[#8E8677]">({row.itemId})</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[11px] rounded-xs font-semibold ${
                      row.status === 'unreachable_error'
                        ? 'bg-[#B84A39] text-white'
                        : row.status === 'single_source'
                          ? 'bg-[#C9A96E]/20 text-[#E2C896]'
                          : 'bg-[#4C9A7A]/20 text-[#7EC8A7]'
                    }`}
                  >
                    {row.status === 'unreachable_error'
                      ? '红警：无真实产出途径'
                      : row.status === 'single_source'
                        ? '单途径可达'
                        : '多渠道防卡关'}
                  </span>
                </div>
                <div className="text-[11px] text-[#9A9386]">
                  用途：{row.usedBy.slice(0, 4).join('、')}
                </div>
                <div className="text-[11px] text-[#7EC8A7]">
                  实测来源：{row.sources.length > 0 ? row.sources.join(' | ') : '无！'}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: Exploration Dependency Graph */}
      {tab === 'graph' && (
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-4">
          <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
            探索前置依赖图与第一卷状态诊断
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-num">
            <div className="p-3 bg-[#1A1F29] rounded-xs">
              循环依赖：{graphAudit.hasCycles ? graphAudit.cyclePaths.join('; ') : '无（通过）'}
            </div>
            <div className="p-3 bg-[#1A1F29] rounded-xs">
              主线依赖异常：{graphAudit.unreachableMainNodes.length === 0 ? '无（通过）' : graphAudit.unreachableMainNodes.join('; ')}
            </div>
            <div className="p-3 bg-[#1A1F29] rounded-xs">
              悬空谜题引用：{graphAudit.missingPuzzleRefs.length === 0 ? '无（通过）' : graphAudit.missingPuzzleRefs.join('; ')}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[#E2C896]">第一卷《石村与大荒》</div>
            {v1Statuses.map((s) => (
              <div
                key={s.mapId}
                className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs flex flex-wrap items-center justify-between gap-2 text-xs font-num"
              >
                <div>
                  <span className="font-bold text-[#F5EFE3]">{s.mapName}</span>
                  <span className="text-[#8E8677] ml-2">({s.mapId})</span>
                </div>
                <div className="flex flex-wrap gap-3 text-[11px]">
                  <span className="text-[#E2C896]">状态：{s.statusLabel}</span>
                  <span>A主线 {s.mainDone}/{s.mainTotal}</span>
                  <span>B支线 {s.sideDone}/{s.sideTotal}</span>
                  <span>C隐藏 {s.hiddenDone}/{s.hiddenTotal}</span>
                  <span>谜题 {s.puzzlesSolved}/{s.puzzlesTotal}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E8E2D5]/8">
            <div className="text-xs font-bold text-[#7EC8A7]">第二卷《北海鲲鹏巢》五层秘境</div>
            {v2Statuses.map((s) => (
              <div
                key={s.mapId}
                className="p-3 bg-[#1A1F29] border border-[#4C9A7A]/20 rounded-xs flex flex-wrap items-center justify-between gap-2 text-xs font-num"
              >
                <div>
                  <span className="font-bold text-[#F5EFE3]">{s.mapName}</span>
                  <span className="text-[#8E8677] ml-2">({s.mapId})</span>
                </div>
                <div className="flex flex-wrap gap-3 text-[11px]">
                  <span className="text-[#7EC8A7]">状态：{s.statusLabel}</span>
                  <span>A主线 {s.mainDone}/{s.mainTotal}</span>
                  <span>B支线 {s.sideDone}/{s.sideTotal}</span>
                  <span>C隐藏 {s.hiddenDone}/{s.hiddenTotal}</span>
                  <span>谜题 {s.puzzlesSolved}/{s.puzzlesTotal}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E8E2D5]/8">
            <div className="text-xs font-bold text-[#8AB8F5]">第三卷《下界八域》八大古域</div>
            {v3Statuses.map((s) => (
              <div
                key={s.mapId}
                className="p-3 bg-[#1A1F29] border border-[#5B8FD6]/20 rounded-xs flex flex-wrap items-center justify-between gap-2 text-xs font-num"
              >
                <div>
                  <span className="font-bold text-[#F5EFE3]">{s.mapName}</span>
                  <span className="text-[#8E8677] ml-2">({s.mapId})</span>
                </div>
                <div className="flex flex-wrap gap-3 text-[11px]">
                  <span className="text-[#8AB8F5]">状态：{s.statusLabel}</span>
                  <span>A主线 {s.mainDone}/{s.mainTotal}</span>
                  <span>B支线 {s.sideDone}/{s.sideTotal}</span>
                  <span>C隐藏 {s.hiddenDone}/{s.hiddenTotal}</span>
                  <span>谜题 {s.puzzlesSolved}/{s.puzzlesTotal}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4.5: Long-Term Online/Offline Idle Simulator */}
      {tab === 'idle_sim' && (
        <section
          data-testid="idle-simulator-panel"
          className="p-5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4"
        >
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              长期挂机与跨周期平衡模拟器（纯克隆运行 · 绝不改动存档）
            </h2>
            <p className="text-xs text-[#A8A090] mt-1">
              覆盖 1h/4h 在线、8h/24h 离线与 72h 多日跨周期，按五类玩家行为模型检验修为、铜钱膨胀、背包压力、数值健康与离线不跳探索边界。
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {IDLE_DURATION_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSimDuration(p.id)}
                className={`px-3 py-1.5 text-xs rounded-xs border cursor-pointer ${
                  simDuration === p.id
                    ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                    : 'bg-[#1A1F29] text-[#BDB5A5] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {(['A', 'B', 'C', 'D', 'E'] as PlayerArchetypeId[]).map((arch) => (
              <button
                key={arch}
                type="button"
                onClick={() => setSimReports([runLongTermIdleSimulation(state, simDuration, arch)])}
                className="px-3 py-1.5 text-xs bg-[#1A1F29] hover:bg-[#232A38] border border-[#E8E2D5]/15 text-[#F5EFE3] rounded-xs cursor-pointer"
              >
                模拟 {PLAYER_ARCHETYPES[arch].name}
              </button>
            ))}
            <button
              type="button"
              data-testid="run-all-archetypes-sim-btn"
              onClick={() => setSimReports(runAllArchetypeSimulations(state, simDuration))}
              className="px-4 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] rounded-xs cursor-pointer"
            >
              全 5 模型批量对比模拟
            </button>
          </div>

          {simReports.length > 0 && (
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E2D5]/12 text-[#8E8677]">
                    <th className="py-2 pr-3">玩家模型</th>
                    <th className="py-2 pr-3">击杀</th>
                    <th className="py-2 pr-3">修为增长</th>
                    <th className="py-2 pr-3">铜钱增长 / 倍率</th>
                    <th className="py-2 pr-3">技能升级</th>
                    <th className="py-2 pr-3">行囊格数</th>
                    <th className="py-2 pr-3">离线探索边界</th>
                    <th className="py-2">健康结论</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E2D5]/8 font-num">
                  {simReports.map((rep) => (
                    <tr key={`${rep.durationPreset}-${rep.archetype}`}>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-[#F5EFE3]">
                        {rep.archetypeName}
                      </td>
                      <td className="py-2.5 pr-3 text-[#D6CEBE]">{formatCompactCn(rep.killsGained)}</td>
                      <td className="py-2.5 pr-3 text-[#7EC8A7]">
                        +{formatCompactCn(rep.cultivationGained)}
                      </td>
                      <td className="py-2.5 pr-3 text-[#E2C896]">
                        +{formatCompactCn(rep.copperGained)} ({rep.copperInflationRatio}x)
                      </td>
                      <td className="py-2.5 pr-3 text-[#D6CEBE]">+{rep.skillLevelsGained}</td>
                      <td className="py-2.5 pr-3 text-[#A8A090]">
                        {rep.bagSlotsStart} → {rep.bagSlotsEnd}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={
                            rep.offlineSkippedExploration ? 'text-[#E07A68]' : 'text-[#7EC8A7]'
                          }
                        >
                          {rep.offlineSkippedExploration ? '异常跳过' : '完整保留'}
                        </span>
                      </td>
                      <td className="py-2.5 font-sans">
                        <span
                          className={
                            rep.canAdvanceMainline && rep.warnings.length === 0
                              ? 'text-[#7EC8A7]'
                              : rep.canAdvanceMainline
                                ? 'text-[#E2C896]'
                                : 'text-[#E07A68]'
                          }
                        >
                          {rep.warnings.length === 0 ? '健康通过' : rep.warnings[0]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 5: Condition Inspector */}
      {tab === 'inspector' && (
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-4">
          <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
            实时条件查阅器
          </h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'map', label: '地图解锁条件' },
                { id: 'node', label: '探索节点前置' },
                { id: 'quest', label: '任务状态' },
                { id: 'char', label: '古史人物阶段' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setInspectTargetType(t.id);
                  if (t.id === 'map') setInspectTargetId('stone_village');
                  if (t.id === 'node') setInspectTargetId(EXPLORATION_NODES[0]?.id ?? '');
                  if (t.id === 'quest') setInspectTargetId(QUESTS[0]?.id ?? '');
                  if (t.id === 'char') setInspectTargetId(LEGEND_CHARACTERS[0]?.id ?? '');
                }}
                className={`px-3 py-1.5 text-xs rounded-xs cursor-pointer ${
                  inspectTargetType === t.id
                    ? 'bg-[#C9A96E] text-[#111317] font-semibold'
                    : 'bg-[#1A1F29] text-[#A8A090]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={inspectTargetId}
            onChange={(e) => setInspectTargetId(e.target.value)}
            aria-label="选择诊断目标"
            className="w-full px-3 py-2 bg-[#101319] border border-[#E8E2D5]/15 text-xs text-[#F5EFE3] rounded-xs"
          >
            {inspectorOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="p-4 bg-[#1A1F29] border border-[#C9A96E]/25 rounded-xs space-y-1.5 text-xs font-num text-[#D6CEBE]">
            {inspectResult.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 6: Isolated Sandbox Simulator */}
      {tab === 'sandbox' && (
        <section className="p-5 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-4">
          <div className="space-y-1">
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              隔离沙盒模拟调试（绝不污染正式存档）
            </h2>
            <p className="text-xs text-[#BDB5A5] leading-relaxed">
              进入沙盒时会自动备份当前正式存档并冻结正式 localStorage 写入；沙盒内所有跳转境界、通关剧情与补给操作仅在内存生效，点击「退出沙盒并恢复正式存档」即刻无损还原。
            </p>
          </div>

          {!isSandboxMode ? (
            <button
              type="button"
              onClick={onEnterSandbox}
              className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] rounded-xs cursor-pointer"
            >
              立即开启隔离调试沙盒
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onSandboxAction('jump_immortal_prologue')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#C9A96E]/30 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#E2C896]">1. 跳转炼气期并开启第一卷序章</div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  自动开启 Mod、设置境界至炼气期、解锁赤焰山与石村测试条件
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSandboxAction('simulate_volume1_clear')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#4C9A7A]/35 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#7EC8A7]">2. 模拟贯通第一卷（石村→鲲鹏巢）</div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  完成全部 {Object.keys(EXPLORATION_PUZZLES).length} 处解谜与主线节点并授予鲲鹏巢初步资格
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol2-ready-btn"
                onClick={() => onSandboxAction('simulate_volume2_ready')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#9E7AC4]/45 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#C8A6F0]">
                  3. 模拟第二卷《北海鲲鹏巢》与传承试炼就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  贯通第一卷、提升至合体期、解锁北海五层地图、发放流派特化装备与增益丹以直测身法试炼与十凶殿
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol3-ready-btn"
                onClick={() => onSandboxAction('simulate_volume3_ready')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#5B8FD6]/45 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#8AB8F5]">
                  3B. 模拟第三卷《虚神界与下界八域》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  完成鲲鹏传承试炼、开启虚神界准入与下界八域荒域起点、穿齐六部位标准装备并付与鲲鹏三阶
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol4-ready-btn"
                onClick={() => onSandboxAction('simulate_volume4_ready')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#C9A96E]/55 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#F2D59B]">
                  3C. 模拟第四卷《三千道州·上界风云》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  打通下界八域与虚神界前置、升至大乘期、进入三千道州并开放火州/罪州/书院外山/仙古第一层与书院入院直测
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol5-ready-btn"
                onClick={() => onSandboxAction('simulate_volume5_ready')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#B84A39]/55 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#F0A496]">
                  3D. 模拟第五卷《九天十地·边荒帝关前奏》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  打通第四卷仙古核心前置、开启第五卷九天星图、发放边荒阵线材料与渡劫战力配置，支持直测遗民/帝关/战役/原始帝城六阶段
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol6-ready-btn"
                onClick={() => onSandboxAction('simulate_volume6_ready')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-purple-500/55 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-purple-300">
                  3E. 模拟第六卷《异域·不朽王族》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  打通第五卷帝关与原始帝城前置、开启天渊跨界与异域边境物资（稳固盘/敛息符/界壁残晶），支持直测七步天渊/黑砂集/双路线/安澜与俞陀观史
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol7-ready-btn"
                onClick={() => onSandboxAction('simulate_volume7_ready')}
                className="p-3 text-left bg-[#1E1618] hover:bg-[#2A1D20] border border-red-500/60 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-red-300">
                  3F. 模拟第七卷《异域·边荒烽火与不朽王影》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  打通第六卷天渊跨界与七阶段起源线索、开启第七卷边荒战局（前线大营/八大战区/战争补给与修阵印/战力达标），支持直测六章战役/罪州火灵儿/安澜与俞陀本尊威压及独立投影试炼
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol8-ready-btn"
                onClick={() => onSandboxAction('simulate_volume8_ready')}
                className="p-3 text-left bg-[#101C26] hover:bg-[#172836] border border-cyan-400/60 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-cyan-200">
                  3G. 模拟第八卷《仙域·葬土与长生古路》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  打通第七卷前置、开启第八卷仙域（8图）与葬土物资（万物土等7奇材/法则结晶/仙令葬令），支持直测九大页签/六大法则/四大正负印记/三大五阶仙器/长生古路前段与仙王葬王远观威压
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol9-ready-btn"
                onClick={() => onSandboxAction('simulate_volume9_ready')}
                className="p-3 text-left bg-[#0A1824] hover:bg-[#112638] border border-cyan-300/70 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-cyan-100">
                  3H. 模拟第九卷《界海·万界沉浮》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  突破仙王境（开启全界海层级权限）、完成第八卷长生古路取得界海初标、发放八大界海核心材料/渡舟修补套件/古殿稳固印/灵鱼羹/净心丹与旧采集工坊技能，直测九大界海页签/六大世界碎片/四大接引古殿/七渠道净暗与堤坝前沿封印
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol10-ready-btn"
                onClick={() => onSandboxAction('simulate_volume10_ready')}
                className="p-3 text-left bg-[#161513] hover:bg-[#211E1B] border border-stone-500/70 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-stone-100">
                  3J. 模拟第十卷《堤坝彼岸·终极古地》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  补齐第九卷前置（仙王境/渡舟 Lv.3/4 古殿/暗研 3 阶/望坝观测）、发放第十卷八大核心材料/阵盘/解析仪/镇魂丹膳与生活技能 Lv.80，直测九大终极古地页签/七步跨坝/尸骸带/黑暗之地/四重深层古殿/原始真解/尸骸仙帝六阶揭秘与上苍远眺封印
                </div>
              </button>

              <button
                type="button"
                data-testid="sandbox-vol11-ready-btn"
                onClick={() => onSandboxAction('simulate_volume11_ready')}
                className="p-3 text-left bg-[#151921] hover:bg-[#1E2430] border border-[#C9A96E]/65 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#E2C896]">
                  3K. 模拟第十一卷《上苍之上·诡异源头》就绪
                </div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  启用 Mod、置仙王境并授予 V10 坐标标记、开启白玉锚界台、按样本 A 锚点配置测试战力并发放全部 V11 材料/清源净心露/破诡装备，直测侵蚀机制、九域净化、源质淬炼、隐藏无始无终之隙与四阶段首领战
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSandboxAction('grant_test_resources')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#E8E2D5]/15 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#F5EFE3]">4. 发放沙盒调试物资</div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  铜钱 +50万、灵石 +500、修为 +100万及第一、二卷测试材料
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSandboxAction('sync_all')}
                className="p-3 text-left bg-[#1A1F29] hover:bg-[#222836] border border-[#E8E2D5]/15 rounded-xs cursor-pointer"
              >
                <div className="text-xs font-bold text-[#F5EFE3]">5. 强制刷新地图与古史同步</div>
                <div className="text-[11px] text-[#9A9386] mt-1">
                  重新执行 syncAllWorldLore、syncTenFiendsProgress 与 syncUnlockedMaps
                </div>
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
