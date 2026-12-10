import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DAO_HYBRIDS,
  DAO_MAIN_TRUNKS,
  DAO_ROOT_ID,
  DAO_TIER_RADIUS,
  DAO_TREE_CHILDREN,
  DAO_TREE_EDGES,
  DAO_TREE_META,
  DAO_TREE_NODE_MAP,
  DAO_TREE_NODES,
  DAO_TRUNK_LABELS,
  describeDaoBonuses,
} from '../game/data/daoTreeData';
import { getRealmByIndex } from '../game/data/realms';
import {
  canRefundDaoNode,
  canUnlockDaoNode,
  computeDaoNodeListCost,
  countUnlockedPrereqs,
  createReadOnlyDaoTreeView,
  DAO_PRESET_MAX_NAME_LENGTH,
  evaluateDaoTreeBonuses,
  exportDaoTreePresetCode,
  getDaoAvailablePoints,
  normalizeDaoTreeState,
  parseDaoTreePresetCode,
} from '../game/systems/daoTreeSystem';
import { checkGlobalStateMutationAllowed } from '../game/systems/volume12System';
import type {
  DaoNodeKind,
  DaoTreeNode,
  DaoTreePresetIndex,
  DaoTrunkId,
  GameState,
} from '../game/types';

interface DaoTreeViewProps {
  state: GameState;
  onUnlockNode: (nodeId: string) => void;
  onRefundNode: (nodeId: string) => void;
  onResetTree: () => void;
  onSwitchPreset: (index: DaoTreePresetIndex) => void;
  onRenamePreset: (index: DaoTreePresetIndex, name: string) => void;
  onImportPreset: (code: string) => { ok: boolean; message: string };
  onToast?: (message: string) => void;
}

const TRUNK_COLORS: Record<DaoTrunkId, { main: string; glow: string; soft: string }> = {
  root: { main: '#E2C896', glow: '#F5DFAA', soft: 'rgba(201,169,110,0.22)' },
  sword: { main: '#14B8A6', glow: '#5EEAD4', soft: 'rgba(20,184,166,0.20)' },
  blade: { main: '#F59E0B', glow: '#FCD34D', soft: 'rgba(245,158,11,0.20)' },
  body: { main: '#3B82F6', glow: '#93C5FD', soft: 'rgba(59,130,246,0.20)' },
  agility: { main: '#A855F7', glow: '#D8B4FE', soft: 'rgba(168,85,247,0.20)' },
  hybrid_blade_sword: { main: '#EAB308', glow: '#FEF08A', soft: 'rgba(234,179,8,0.22)' },
  hybrid_blade_agility: { main: '#EAB308', glow: '#FEF08A', soft: 'rgba(234,179,8,0.22)' },
  hybrid_body_agility: { main: '#EAB308', glow: '#FEF08A', soft: 'rgba(234,179,8,0.22)' },
  hybrid_sword_body: { main: '#EAB308', glow: '#FEF08A', soft: 'rgba(234,179,8,0.22)' },
};

const KIND_LABELS: Record<DaoNodeKind, string> = {
  root: '大道本源',
  minor: '常规道脉',
  base_attr: '基础属性',
  notable: '核心大点',
  keystone: '黄金基石',
};

const SUBGROUP_LABELS: Record<DaoTreeNode['subGroup'], string> = {
  root: '中心',
  core: '主干核心',
  base_attr: '属性支脉',
  spec_left: '左翼专精',
  spec_right: '右翼专精',
  hybrid: '合流秘境',
};

function nodeRadius(kind: DaoNodeKind): number {
  switch (kind) {
    case 'root':
      return 34; // 68px 太极道盘
    case 'keystone':
      return 30;
    case 'notable':
      return 22;
    case 'base_attr':
      return 9;
    default:
      return 11;
  }
}

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2.2;

export const DaoTreeView: React.FC<DaoTreeViewProps> = ({
  state,
  onUnlockNode,
  onRefundNode,
  onResetTree,
  onSwitchPreset,
  onRenamePreset,
  onImportPreset,
  onToast,
}) => {
  const tree = useMemo(
    () =>
      checkGlobalStateMutationAllowed(state, '查看道树').allowed
        ? normalizeDaoTreeState(state.daoTree, state.realmIndex)
        : createReadOnlyDaoTreeView(state.daoTree),
    [state]
  );
  const unlockedSet = useMemo(() => new Set(tree.unlockedNodeIds), [tree.unlockedNodeIds]);
  const availablePoints = getDaoAvailablePoints(tree);
  const realm = getRealmByIndex(state.realmIndex);
  const activePresetIndex: DaoTreePresetIndex = tree.activePresetIndex ?? 0;
  const presets = tree.presets!;
  const activePreset = presets[activePresetIndex];

  const [zoom, setZoom] = useState(0.56);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedId, setSelectedId] = useState<string>(DAO_ROOT_ID);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [panelTab, setPanelTab] = useState<'inspect' | 'summary'>('inspect');
  const [confirmReset, setConfirmReset] = useState(false);

  // Preset rename / export / import UI states
  const [editingPreset, setEditingPreset] = useState(false);
  const [draftPresetName, setDraftPresetName] = useState('');
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const renameComposingRef = useRef(false);
  const renameCancelledRef = useRef(false);

  const [exportModalCode, setExportModalCode] = useState<string | null>(null);
  const [exportCopyNotice, setExportCopyNotice] = useState<string | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCodeText, setImportCodeText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    panX: number;
    panY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, panX: 0, panY: 0 });

  // Reset confirmation timeout if user leaves it idle
  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  useEffect(() => {
    if (editingPreset) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [editingPreset]);

  const presetSummaries = useMemo(
    () =>
      presets.map((p, idx) => ({
        index: idx as DaoTreePresetIndex,
        name: p.name,
        spent: computeDaoNodeListCost(p.unlockedNodeIds),
        nodeCount: p.unlockedNodeIds.length,
      })),
    [presets]
  );

  const importPreview = useMemo(() => {
    if (!importCodeText.trim()) return null;
    return parseDaoTreePresetCode(importCodeText);
  }, [importCodeText]);

  const startEditingPresetName = useCallback(() => {
    renameCancelledRef.current = false;
    setDraftPresetName(activePreset.name);
    setEditingPreset(true);
  }, [activePreset.name]);

  const commitPresetName = useCallback(() => {
    if (renameCancelledRef.current) {
      renameCancelledRef.current = false;
      setEditingPreset(false);
      return;
    }
    setEditingPreset(false);
    onRenamePreset(activePresetIndex, draftPresetName);
  }, [activePresetIndex, draftPresetName, onRenamePreset]);

  const handleOpenExportModal = useCallback(() => {
    const code = exportDaoTreePresetCode(state, activePresetIndex);
    setExportModalCode(code);
    setExportCopyNotice(null);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(() => {
          setExportCopyNotice('已自动写入剪贴板，可直接粘贴分享给道友。');
          onToast?.(`已复制【${activePreset.name}】分享码到剪贴板。`);
        })
        .catch(() => {
          setExportCopyNotice('浏览器未授予剪贴板权限，请手动全选复制下方分享码。');
        });
    } else {
      setExportCopyNotice('当前环境不支持自动复制，请手动全选复制下方分享码。');
    }
  }, [state, activePresetIndex, activePreset.name, onToast]);

  const handleCopyExportCode = useCallback(() => {
    if (!exportModalCode) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(exportModalCode)
        .then(() => {
          setExportCopyNotice('已复制到剪贴板！');
          onToast?.(`已复制【${activePreset.name}】分享码到剪贴板。`);
        })
        .catch(() => {
          setExportCopyNotice('自动复制失败，请手动选中文本框按 Ctrl+C 复制。');
        });
    } else {
      setExportCopyNotice('请手动选中文本框按 Ctrl+C 复制。');
    }
  }, [exportModalCode, activePreset.name, onToast]);

  const handleOpenImportModal = useCallback(() => {
    setImportCodeText('');
    setImportFeedback(null);
    setImportModalOpen(true);
  }, []);

  const handleConfirmImport = useCallback(() => {
    const res = onImportPreset(importCodeText);
    if (res.ok) {
      setConfirmReset(false);
      setImportModalOpen(false);
      setImportCodeText('');
      setImportFeedback(null);
    } else {
      setImportFeedback(res);
    }
  }, [importCodeText, onImportPreset]);

  const availableSet = useMemo(() => {
    const s = new Set<string>();
    for (const n of DAO_TREE_NODES) {
      if (unlockedSet.has(n.id)) continue;
      if (availablePoints < n.cost) continue;
      const have = n.prereqNodeIds.filter((p) => unlockedSet.has(p)).length;
      if (have >= n.minPrereqCount) s.add(n.id);
    }
    return s;
  }, [unlockedSet, availablePoints]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matched = new Set<string>();
    for (const n of DAO_TREE_NODES) {
      const hay = `${n.name} ${DAO_TRUNK_LABELS[n.trunk]} ${n.description} lv${n.tier}`.toLowerCase();
      if (hay.includes(q)) matched.add(n.id);
    }
    return matched;
  }, [searchQuery]);

  const activeId = hoveredId ?? selectedId;
  const activeNode = DAO_TREE_NODE_MAP[activeId] ?? DAO_TREE_NODE_MAP[DAO_ROOT_ID];

  // Highlight incoming prereq edges and outgoing child edges for active node
  const highlightedEdgeIds = useMemo(() => {
    const s = new Set<string>();
    if (!activeNode) return s;
    for (const p of activeNode.prereqNodeIds) s.add(`${p}->${activeNode.id}`);
    for (const c of DAO_TREE_CHILDREN[activeNode.id] ?? []) s.add(`${activeNode.id}->${c}`);
    return s;
  }, [activeNode]);

  const evaluated = useMemo(() => evaluateDaoTreeBonuses({ daoTree: tree }), [tree]);
  const summaryLines = useMemo(() => describeDaoBonuses(evaluated.bonuses), [evaluated.bonuses]);
  const activeKeystoneNodes = useMemo(
    () =>
      tree.unlockedNodeIds
        .map((id) => DAO_TREE_NODE_MAP[id])
        .filter((n): n is DaoTreeNode => Boolean(n && n.keystoneFlags && n.keystoneFlags.length > 0)),
    [tree.unlockedNodeIds]
  );

  // Center canvas or jump to a logical coordinate
  const focusPoint = useCallback((lx: number, ly: number, targetZoom?: number) => {
    setZoom((prevZ) => {
      const z = targetZoom ?? prevZ;
      setPan({ x: -lx * z, y: -ly * z });
      return z;
    });
  }, []);

  const handleResetView = useCallback(() => {
    setZoom(0.56);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setZoom((prevZoom) => {
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prevZoom * factor).toFixed(3))));
      const ratio = nextZoom / prevZoom;
      setPan((prevPan) => ({
        x: cx - (cx - prevPan.x) * ratio,
        y: cy - (cy - prevPan.y) * ratio,
      }));
      return nextZoom;
    });
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    },
    [pan]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 4) d.moved = true;
    if (d.moved) {
      setPan({ x: d.panX + dx, y: d.panY + dy });
    }
  }, []);

  const handlePointerUp = useCallback(() => {
    dragRef.current.active = false;
  }, []);

  const handleNodeClick = useCallback(
    (e: React.MouseEvent, node: DaoTreeNode) => {
      e.stopPropagation();
      if (dragRef.current.moved) return;
      setSelectedId(node.id);
      setPanelTab('inspect');
      if (availableSet.has(node.id)) {
        onUnlockNode(node.id);
      }
    },
    [availableSet, onUnlockNode]
  );

  const handleNodeContextMenu = useCallback(
    (e: React.MouseEvent, node: DaoTreeNode) => {
      e.preventDefault();
      e.stopPropagation();
      setSelectedId(node.id);
      if (node.id !== DAO_ROOT_ID && unlockedSet.has(node.id)) {
        onRefundNode(node.id);
      }
    },
    [unlockedSet, onRefundNode]
  );

  const unlockCheck = useMemo(() => canUnlockDaoNode(state, activeNode.id), [state, activeNode.id]);
  const refundCheck = useMemo(() => canRefundDaoNode(state, activeNode.id), [state, activeNode.id]);
  const activeBonusLines = useMemo(() => describeDaoBonuses(activeNode.bonuses), [activeNode]);
  const activePrereqHave = countUnlockedPrereqs(tree, activeNode.id);

  // Extract narrative keystone text (part after bonus summary if any)
  const keystoneText = useMemo(() => {
    if (!activeNode.keystoneFlags || activeNode.keystoneFlags.length === 0) return null;
    return activeNode.description;
  }, [activeNode]);

  return (
    <div className="space-y-3">
      {/* Inline SVG animation styles for available node breathing outline */}
      <style>{`
        @keyframes daoNodePulse {
          0%, 100% { stroke-opacity: 0.45; transform: scale(1); }
          50% { stroke-opacity: 1; transform: scale(1.12); }
        }
        .dao-pulse-ring {
          transform-box: fill-box;
          transform-origin: center;
          animation: daoNodePulse 2.2s ease-in-out infinite;
        }
      `}</style>

      {/* Top Bar */}
      <div className="bg-[#14171D] border border-[#C9A96E]/25 rounded-sm p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="font-serif-title text-lg font-bold text-[#E2C896] leading-tight">
              仙途道树 · 万道星盘
            </h2>
            <p className="text-[11px] text-[#A8A090]">
              当前境界【{realm.fullName}】· 左键点亮 / 右键退点 · 滚轮缩放 / 拖拽漫游
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#0C0E12] border border-[#C9A96E]/20 px-3 py-1.5 rounded-xs text-xs">
            <span className="text-[#A8A090]">可用道点</span>
            <span className="font-num text-base font-bold text-[#E2C896]">{availablePoints}</span>
            <span className="text-[#706A5F]">|</span>
            <span className="text-[#A8A090]">已耗</span>
            <span className="font-num text-[#ECE6D9]">
              {tree.spentPoints} / {tree.totalPoints}
            </span>
            <span className="text-[#706A5F]">|</span>
            <span className="text-[#A8A090]">节点</span>
            <span className="font-num text-[#67B996]">
              {tree.unlockedNodeIds.length} / {DAO_TREE_META.nodeCount}
            </span>
          </div>

          {/* BD Preset Controls: 3 Slots + Rename + Export / Import */}
          <div className="flex flex-wrap items-center gap-1 bg-[#0C0E12] border border-[#C9A96E]/25 px-2 py-1 rounded-xs text-xs">
            {presetSummaries.map((p) => {
              const isActive = p.index === activePresetIndex;
              const tooltip = `方案 ${p.index + 1}：${p.name}（已耗 ${p.spent} 点 / ${p.nodeCount} 节点）`;
              if (isActive && editingPreset) {
                const charCount = Array.from(draftPresetName).length;
                return (
                  <div
                    key={p.index}
                    className="flex items-center gap-1 bg-[#14171D] border border-[#E2C896]/70 rounded-xs px-1.5 py-0.5"
                  >
                    <span className="font-num text-[11px] font-bold text-[#E2C896]">
                      {p.index + 1}·
                    </span>
                    <input
                      ref={renameInputRef}
                      type="text"
                      value={draftPresetName}
                      maxLength={DAO_PRESET_MAX_NAME_LENGTH}
                      onCompositionStart={() => {
                        renameComposingRef.current = true;
                      }}
                      onCompositionEnd={(e) => {
                        renameComposingRef.current = false;
                        const clipped = Array.from(e.currentTarget.value)
                          .slice(0, DAO_PRESET_MAX_NAME_LENGTH)
                          .join('');
                        setDraftPresetName(clipped);
                      }}
                      onChange={(e) => {
                        if (renameComposingRef.current) {
                          setDraftPresetName(e.target.value);
                        } else {
                          const clipped = Array.from(e.target.value)
                            .slice(0, DAO_PRESET_MAX_NAME_LENGTH)
                            .join('');
                          setDraftPresetName(clipped);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitPresetName();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          renameCancelledRef.current = true;
                          setEditingPreset(false);
                        }
                      }}
                      onBlur={commitPresetName}
                      placeholder={p.name}
                      className="w-24 bg-transparent text-xs text-[#F5DFAA] placeholder-[#706A5F] focus:outline-none"
                    />
                    <span className="font-num text-[10px] text-[#A8A090]">
                      {charCount}/{DAO_PRESET_MAX_NAME_LENGTH}
                    </span>
                  </div>
                );
              }
              if (isActive) {
                return (
                  <div key={p.index} className="flex items-center">
                    <button
                      type="button"
                      title={tooltip}
                      onClick={() => onSwitchPreset(p.index)}
                      className="px-2 py-0.5 rounded-l-xs bg-[#C9A96E]/20 border border-[#E2C896]/70 text-[#F5DFAA] font-semibold text-xs leading-tight"
                    >
                      <span className="font-num">{p.index + 1}</span>·{p.name}
                    </button>
                    <button
                      type="button"
                      onClick={startEditingPresetName}
                      title="重命名当前方案（最多 7 字）"
                      aria-label="重命名当前方案"
                      className="px-1.5 py-0.5 rounded-r-xs bg-[#1C2028] hover:bg-[#2A241A] border border-l-0 border-[#E2C896]/50 text-[#C9A96E] hover:text-[#F5DFAA] text-[11px] leading-tight"
                    >
                      ✎
                    </button>
                  </div>
                );
              }
              return (
                <button
                  key={p.index}
                  type="button"
                  title={tooltip}
                  onClick={() => {
                    setConfirmReset(false);
                    setEditingPreset(false);
                    onSwitchPreset(p.index);
                  }}
                  className="min-w-[24px] px-1.5 py-0.5 rounded-xs bg-[#14171D] hover:bg-[#1C2028] border border-[#E8E2D5]/15 hover:border-[#C9A96E]/45 text-[#A8A090] hover:text-[#ECE6D9] font-num text-xs leading-tight transition-colors"
                >
                  {p.index + 1}
                </button>
              );
            })}
            <span className="text-[#706A5F]/60 px-0.5">|</span>
            <button
              type="button"
              onClick={handleOpenExportModal}
              title="导出当前方案分享码"
              className="px-2 py-0.5 rounded-xs bg-[#1C2028] hover:bg-[#262B36] border border-[#C9A96E]/35 text-[#E2C896] text-[11px] leading-tight transition-colors"
            >
              导出
            </button>
            <button
              type="button"
              onClick={handleOpenImportModal}
              title="粘贴分享码导入覆盖当前方案"
              className="px-2 py-0.5 rounded-xs bg-[#1C2028] hover:bg-[#262B36] border border-[#C9A96E]/35 text-[#E2C896] text-[11px] leading-tight transition-colors"
            >
              导入
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索节点 / 词条 / 基石…"
              className="w-48 bg-[#0C0E12] border border-[#C9A96E]/25 rounded-xs px-2.5 py-1.5 text-xs text-[#ECE6D9] placeholder-[#706A5F] focus:outline-none focus:border-[#E2C896]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-[#A8A090] hover:text-[#ECE6D9] px-1"
              >
                ✕
              </button>
            )}
          </div>
          {searchMatches && (
            <span className="text-[11px] font-num text-[#E2C896]">命中 {searchMatches.size}</span>
          )}
          <div className="flex items-center border border-[#C9A96E]/25 rounded-xs overflow-hidden bg-[#0C0E12]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z / 1.2).toFixed(3))))}
              className="px-2 py-1 text-xs text-[#D6CEBE] hover:bg-[#1C2028]"
              title="缩小"
            >
              −
            </button>
            <span className="px-2 text-[11px] font-num text-[#A8A090]">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z * 1.2).toFixed(3))))}
              className="px-2 py-1 text-xs text-[#D6CEBE] hover:bg-[#1C2028]"
              title="放大"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={handleResetView}
            className="px-2.5 py-1.5 text-xs bg-[#1C2028] hover:bg-[#242934] border border-[#C9A96E]/25 text-[#ECE6D9] rounded-xs"
          >
            居中重置
          </button>
          {!confirmReset ? (
            <button
              type="button"
              disabled={tree.spentPoints <= 0}
              onClick={() => setConfirmReset(true)}
              className="px-2.5 py-1.5 text-xs bg-[#3A1E1B] hover:bg-[#4D2520] disabled:opacity-40 disabled:cursor-not-allowed border border-[#B84A39]/50 text-[#F4B4A8] rounded-xs"
            >
              一键洗树
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetTree();
              }}
              className="px-2.5 py-1.5 text-xs bg-[#B84A39] hover:bg-[#D45E4B] text-white font-semibold rounded-xs"
            >
              确认返还 {tree.spentPoints} 点
            </button>
          )}
        </div>
      </div>

      {/* Quick Direction Jump Pills */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-[#706A5F] mr-1">快捷定位：</span>
        <button
          type="button"
          onClick={() => focusPoint(0, 0, 0.7)}
          className="px-2 py-0.5 rounded-xs bg-[#14171D] hover:bg-[#1C2028] border border-[#C9A96E]/30 text-[#E2C896]"
        >
          中心道根
        </button>
        {DAO_MAIN_TRUNKS.map((t) => {
          const rad = (t.baseDeg * Math.PI) / 180;
          const color = TRUNK_COLORS[t.id].main;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => focusPoint(Math.cos(rad) * 720, Math.sin(rad) * 720, 0.72)}
              className="px-2 py-0.5 rounded-xs bg-[#14171D] hover:bg-[#1C2028] border border-[#E8E2D5]/12 text-[#ECE6D9] flex items-center gap-1"
            >
              <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              {t.name}
            </button>
          );
        })}
        {DAO_HYBRIDS.map((h) => {
          const rad = (h.baseDeg * Math.PI) / 180;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => focusPoint(Math.cos(rad) * 860, Math.sin(rad) * 860, 0.72)}
              className="px-2 py-0.5 rounded-xs bg-[#14171D] hover:bg-[#1C2028] border border-[#EAB308]/30 text-[#FDE047]"
            >
              {h.name}合流
            </button>
          );
        })}
      </div>

      {/* Main Split: Interactive SVG Astrolabe + Side Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-3">
        {/* SVG Astrolabe Canvas */}
        <div
          ref={containerRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onContextMenu={(e) => e.preventDefault()}
          className="relative h-[620px] xl:h-[700px] bg-[#0C0E12] border border-[#C9A96E]/25 rounded-sm overflow-hidden select-none cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 50%, rgba(201,169,110,0.08) 0%, rgba(12,14,18,0.96) 65%)',
          }}
        >
          <svg
            width="100%"
            height="100%"
            viewBox="-900 -900 1800 1800"
            preserveAspectRatio="xMidYMid meet"
            className="block w-full h-full"
          >
            <defs>
              <radialGradient id="dao-root-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF4D1" />
                <stop offset="55%" stopColor="#C9A96E" />
                <stop offset="100%" stopColor="#6D5429" />
              </radialGradient>
              <filter id="dao-glow-soft" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Concentric Tier Guide Rings */}
              {[1, 2, 3, 4, 5, 6, 7].map((tier) => (
                <circle
                  key={tier}
                  cx={0}
                  cy={0}
                  r={DAO_TIER_RADIUS[tier]}
                  fill="none"
                  stroke={tier >= 5 ? 'rgba(201,169,110,0.13)' : 'rgba(236,230,217,0.05)'}
                  strokeWidth={tier === 7 ? 1.5 : 1}
                  strokeDasharray={tier >= 5 ? '6 10' : undefined}
                />
              ))}

              {/* Subtle Compass Direction Labels */}
              {DAO_MAIN_TRUNKS.map((t) => {
                const rad = (t.baseDeg * Math.PI) / 180;
                const x = Math.cos(rad) * 1465;
                const y = Math.sin(rad) * 1465;
                return (
                  <text
                    key={`lbl-${t.id}`}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={TRUNK_COLORS[t.id].main}
                    fillOpacity={0.75}
                    fontSize={42}
                    fontWeight={700}
                    style={{ fontFamily: "'Noto Serif SC', Georgia, serif", pointerEvents: 'none' }}
                  >
                    {t.name}
                  </text>
                );
              })}
              {DAO_HYBRIDS.map((h) => {
                const rad = (h.baseDeg * Math.PI) / 180;
                const x = Math.cos(rad) * 1475;
                const y = Math.sin(rad) * 1475;
                return (
                  <text
                    key={`lbl-${h.id}`}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#EAB308"
                    fillOpacity={0.7}
                    fontSize={30}
                    fontWeight={600}
                    style={{ fontFamily: "'Noto Serif SC', Georgia, serif", pointerEvents: 'none' }}
                  >
                    {h.name}
                  </text>
                );
              })}

              {/* Edges */}
              <g>
                {DAO_TREE_EDGES.map((edge) => {
                  const fromNode = DAO_TREE_NODE_MAP[edge.from];
                  const toNode = DAO_TREE_NODE_MAP[edge.to];
                  if (!fromNode || !toNode) return null;
                  const fromLit = unlockedSet.has(edge.from);
                  const toLit = unlockedSet.has(edge.to);
                  const isHighlighted = highlightedEdgeIds.has(edge.id);

                  let stroke = '#2A303C';
                  let strokeWidth = 1;
                  let dash: string | undefined;
                  let opacity = 0.8;

                  if (fromLit && toLit) {
                    stroke = TRUNK_COLORS[toNode.trunk].main;
                    strokeWidth = 2.2;
                    opacity = 0.95;
                  } else if (fromLit) {
                    stroke = '#C9A96E';
                    strokeWidth = 1.5;
                    dash = '6 4';
                    opacity = 0.85;
                  }

                  if (isHighlighted) {
                    stroke = fromLit && toLit ? TRUNK_COLORS[toNode.trunk].glow : '#F5DFAA';
                    strokeWidth = Math.max(strokeWidth + 1.4, 3);
                    opacity = 1;
                  } else if (searchMatches && !searchMatches.has(edge.to) && !searchMatches.has(edge.from)) {
                    opacity *= 0.25;
                  }

                  return (
                    <line
                      key={edge.id}
                      x1={fromNode.x}
                      y1={fromNode.y}
                      x2={toNode.x}
                      y2={toNode.y}
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeDasharray={dash}
                      strokeOpacity={opacity}
                      strokeLinecap="round"
                    />
                  );
                })}
              </g>

              {/* Nodes */}
              <g>
                {DAO_TREE_NODES.map((node) => {
                  const r = nodeRadius(node.kind);
                  const isUnlocked = unlockedSet.has(node.id);
                  const isAvailable = availableSet.has(node.id);
                  const isSelected = selectedId === node.id;
                  const isHovered = hoveredId === node.id;
                  const isMatched = searchMatches ? searchMatches.has(node.id) : false;
                  const isDimmed = Boolean(searchMatches && !isMatched);
                  const palette = TRUNK_COLORS[node.trunk];
                  const isGoldenTier = node.tier >= 5;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={(e) => handleNodeClick(e, node)}
                      onContextMenu={(e) => handleNodeContextMenu(e, node)}
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                      style={{ cursor: 'pointer', opacity: isDimmed ? 0.22 : 1 }}
                    >
                      {/* Search beacon ring */}
                      {isMatched && (
                        <circle
                          r={r + 12}
                          fill="none"
                          stroke="#FDE047"
                          strokeWidth={2.5}
                          strokeDasharray="5 3"
                        />
                      )}

                      {/* Available breathing pulse ring */}
                      {isAvailable && (
                        <circle
                          className="dao-pulse-ring"
                          r={r + 5}
                          fill="none"
                          stroke={palette.glow}
                          strokeWidth={2}
                        />
                      )}

                      {/* Selected / Hovered halo */}
                      {(isSelected || isHovered) && (
                        <circle
                          r={r + 7}
                          fill="none"
                          stroke="#E2C896"
                          strokeWidth={isSelected ? 2.4 : 1.5}
                          strokeOpacity={0.95}
                        />
                      )}

                      {/* Root Taiji Disk (68px) */}
                      {node.kind === 'root' ? (
                        <g filter="url(#dao-glow-soft)">
                          <circle r={r} fill="url(#dao-root-grad)" stroke="#FFF4D1" strokeWidth={3} />
                          <circle r={r - 7} fill="none" stroke="#1A150C" strokeWidth={1.2} strokeOpacity={0.5} />
                          {/* Stylized Yin-Yang S-curve */}
                          <path
                            d={`M 0 ${-r + 9} A ${r - 9} ${r - 9} 0 0 1 0 ${r - 9} A ${(r - 9) / 2} ${(r - 9) / 2} 0 0 1 0 0 A ${(r - 9) / 2} ${(r - 9) / 2} 0 0 0 0 ${-r + 9} Z`}
                            fill="#14171D"
                            fillOpacity={0.82}
                          />
                          <circle cx={0} cy={-(r - 9) / 2} r={3.2} fill="#14171D" />
                          <circle cx={0} cy={(r - 9) / 2} r={3.2} fill="#FFF4D1" />
                          <text
                            y={r + 20}
                            textAnchor="middle"
                            fill="#E2C896"
                            fontSize={16}
                            fontWeight={700}
                            style={{ fontFamily: "'Noto Serif SC', Georgia, serif", pointerEvents: 'none' }}
                          >
                            道根
                          </text>
                        </g>
                      ) : node.kind === 'base_attr' ? (
                        /* Diamond shape for base attribute branches */
                        <polygon
                          points={`0,${-r} ${r},0 0,${r} ${-r},0`}
                          fill={isUnlocked ? palette.main : isAvailable ? '#1D2430' : '#141820'}
                          stroke={isUnlocked ? palette.glow : isAvailable ? '#C9A96E' : '#3A4252'}
                          strokeWidth={isUnlocked ? 2 : 1.3}
                          filter={isUnlocked ? 'url(#dao-glow-soft)' : undefined}
                        />
                      ) : (
                        /* Minor / Notable / Keystone circular medallion */
                        <g>
                          {isGoldenTier && (
                            <circle
                              r={r + 3.5}
                              fill="none"
                              stroke={isUnlocked ? '#FACC15' : '#C9A96E'}
                              strokeWidth={node.kind === 'keystone' ? 2.4 : 1.6}
                              strokeOpacity={isUnlocked ? 0.95 : 0.45}
                            />
                          )}
                          <circle
                            r={r}
                            fill={
                              isUnlocked
                                ? palette.main
                                : isAvailable
                                  ? '#1A202B'
                                  : '#13171F'
                            }
                            stroke={
                              isUnlocked
                                ? palette.glow
                                : isAvailable
                                  ? palette.main
                                  : isGoldenTier
                                    ? '#786647'
                                    : '#394150'
                            }
                            strokeWidth={node.kind === 'keystone' ? 2.6 : node.kind === 'notable' ? 2 : 1.4}
                            filter={isUnlocked ? 'url(#dao-glow-soft)' : undefined}
                          />
                          {/* Inner decorative ring for Keystone & Notable */}
                          {(node.kind === 'keystone' || node.kind === 'notable') && (
                            <circle
                              r={r - 5}
                              fill="none"
                              stroke={isUnlocked ? '#FFF8DC' : '#C9A96E'}
                              strokeWidth={1}
                              strokeOpacity={isUnlocked ? 0.7 : 0.35}
                              strokeDasharray={node.kind === 'keystone' ? '3 3' : undefined}
                            />
                          )}
                          {/* Short label inside Keystone / Notable */}
                          {(node.kind === 'keystone' || node.kind === 'notable') && (
                            <text
                              y={1}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill={isUnlocked ? '#0C0E12' : '#E2C896'}
                              fontSize={node.kind === 'keystone' ? 12 : 9.5}
                              fontWeight={700}
                              style={{ pointerEvents: 'none' }}
                            >
                              {node.name.length > 4 ? node.name.slice(0, 4) : node.name}
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>

          {/* Bottom-left Legend Overlay */}
          <div className="absolute bottom-2.5 left-2.5 bg-[#14171D]/90 border border-[#C9A96E]/20 rounded-xs px-2.5 py-1.5 text-[10px] text-[#A8A090] flex flex-wrap items-center gap-3 pointer-events-none">
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#13171F] border border-[#394150]" />
              未解锁
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#1A202B] border border-[#C9A96E]" />
              可点亮
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#14B8A6] border border-[#5EEAD4]" />
              已点亮
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rotate-45 bg-[#1D2430] border border-[#C9A96E]" />
              基础属性
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-3 rounded-full border-2 border-[#FACC15]" />
              Lv5–7 黄金大点
            </span>
          </div>
        </div>

        {/* Right Side Inspector & Build Summary Panel */}
        <div className="bg-[#14171D] border border-[#C9A96E]/25 rounded-sm flex flex-col max-h-[700px]">
          <div className="grid grid-cols-2 border-b border-[#C9A96E]/20 text-xs">
            <button
              type="button"
              onClick={() => setPanelTab('inspect')}
              className={`py-2.5 font-medium ${
                panelTab === 'inspect'
                  ? 'bg-[#1C2028] text-[#E2C896] border-b-2 border-[#E2C896]'
                  : 'text-[#A8A090] hover:text-[#ECE6D9]'
              }`}
            >
              节点详情
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('summary')}
              className={`py-2.5 font-medium ${
                panelTab === 'summary'
                  ? 'bg-[#1C2028] text-[#E2C896] border-b-2 border-[#E2C896]'
                  : 'text-[#A8A090] hover:text-[#ECE6D9]'
              }`}
            >
              构筑汇总 ({activeKeystoneNodes.length} 基石)
            </button>
          </div>

          {panelTab === 'inspect' ? (
            <div className="p-4 flex-1 overflow-y-auto space-y-4">
              {/* Header */}
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif-title text-lg font-bold text-[#ECE6D9]">
                      {activeNode.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                      <span
                        className="px-1.5 py-0.5 rounded-xs font-medium"
                        style={{
                          backgroundColor: TRUNK_COLORS[activeNode.trunk].soft,
                          color: TRUNK_COLORS[activeNode.trunk].glow,
                        }}
                      >
                        {DAO_TRUNK_LABELS[activeNode.trunk]}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-xs bg-[#1C2028] text-[#D6CEBE]">
                        {KIND_LABELS[activeNode.kind]}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-xs bg-[#0C0E12] text-[#A8A090]">
                        {SUBGROUP_LABELS[activeNode.subGroup]}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-num text-xs text-[#E2C896]">Lv.{activeNode.tier}</div>
                    <div className="font-num text-[11px] text-[#A8A090]">
                      {activeNode.cost === 0 ? '免费' : `消耗 ${activeNode.cost} 点`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status & Prereq Progress */}
              <div className="bg-[#0C0E12] border border-[#E8E2D5]/10 rounded-xs p-2.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#A8A090]">当前状态</span>
                  {unlockedSet.has(activeNode.id) ? (
                    <span className="text-[#67B996] font-semibold">已点亮</span>
                  ) : availableSet.has(activeNode.id) ? (
                    <span className="text-[#E2C896] font-semibold">可点亮</span>
                  ) : (
                    <span className="text-[#706A5F]">未解锁</span>
                  )}
                </div>

                {activeNode.minPrereqCount > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[#A8A090]">前置节点进度</span>
                      <span
                        className={`font-num font-semibold ${
                          activePrereqHave >= activeNode.minPrereqCount
                            ? 'text-[#67B996]'
                            : 'text-[#D45E4B]'
                        }`}
                      >
                        {activePrereqHave} / {activeNode.minPrereqCount}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeNode.prereqNodeIds.map((pid) => {
                        const pn = DAO_TREE_NODE_MAP[pid];
                        if (!pn) return null;
                        const lit = unlockedSet.has(pid);
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => {
                              setSelectedId(pid);
                              focusPoint(pn.x, pn.y);
                            }}
                            className={`px-2 py-0.5 text-[11px] rounded-xs border transition-colors ${
                              lit
                                ? 'bg-[#162922] border-[#4C9A7A]/60 text-[#67B996]'
                                : 'bg-[#1A1F29] border-[#E8E2D5]/15 text-[#A8A090] hover:border-[#C9A96E]/50'
                            }`}
                          >
                            {lit ? '✓ ' : '○ '}
                            {pn.name} (Lv.{pn.tier})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Stat Bonuses (green positives / red costs) */}
              {activeBonusLines.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#A8A090] uppercase tracking-wider">
                    属性词条
                  </div>
                  <div className="bg-[#0C0E12] border border-[#E8E2D5]/10 rounded-xs p-2.5 space-y-1">
                    {activeBonusLines.map((line) => (
                      <div
                        key={line.key}
                        className={`text-xs font-medium flex items-center gap-1.5 ${
                          line.positive ? 'text-[#67B996]' : 'text-[#E07A68]'
                        }`}
                      >
                        <span>{line.positive ? '▲' : '▼'}</span>
                        <span>{line.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Keystone Special Mechanism */}
              {keystoneText ? (
                <div className="bg-[#1E1910] border border-[#EAB308]/45 rounded-xs p-3 space-y-1">
                  <div className="text-[11px] font-bold text-[#FACC15]">✦ 基石机制</div>
                  <p className="text-xs text-[#F5E6C4] leading-relaxed">{keystoneText}</p>
                </div>
              ) : (
                <p className="text-xs text-[#A8A090] leading-relaxed">{activeNode.description}</p>
              )}

              {/* Action Buttons */}
              <div className="pt-1 space-y-2">
                {activeNode.id === DAO_ROOT_ID ? (
                  <div className="text-center text-xs text-[#A8A090] py-2 bg-[#0C0E12] rounded-xs border border-[#C9A96E]/20">
                    中心道根常驻点亮
                  </div>
                ) : !unlockedSet.has(activeNode.id) ? (
                  <button
                    type="button"
                    disabled={!unlockCheck.ok}
                    onClick={() => onUnlockNode(activeNode.id)}
                    className="w-full py-2 text-xs font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#E2C896] text-[#111317] disabled:bg-[#242934] disabled:text-[#706A5F] disabled:cursor-not-allowed transition-colors"
                  >
                    {unlockCheck.ok
                      ? `点亮【${activeNode.name}】(-${activeNode.cost} 道点)`
                      : unlockCheck.reason}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!refundCheck.ok}
                    onClick={() => onRefundNode(activeNode.id)}
                    className="w-full py-2 text-xs font-semibold rounded-xs bg-[#3A1E1B] hover:bg-[#522722] border border-[#B84A39]/60 text-[#F4B4A8] disabled:bg-[#1C2028] disabled:border-[#E8E2D5]/10 disabled:text-[#706A5F] disabled:cursor-not-allowed transition-colors"
                  >
                    {refundCheck.ok
                      ? `退还【${activeNode.name}】(+${activeNode.cost} 道点)`
                      : refundCheck.reason}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => focusPoint(activeNode.x, activeNode.y, Math.max(zoom, 0.95))}
                  className="w-full py-1.5 text-[11px] rounded-xs bg-[#1C2028] hover:bg-[#242934] border border-[#E8E2D5]/12 text-[#D6CEBE]"
                >
                  画布聚焦到此节点
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 flex-1 overflow-y-auto space-y-4">
              {/* Active Keystones */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#E2C896]">
                  已激活基石 ({activeKeystoneNodes.length})
                </div>
                {activeKeystoneNodes.length === 0 ? (
                  <div className="text-xs text-[#706A5F] bg-[#0C0E12] p-3 rounded-xs border border-[#E8E2D5]/10">
                    尚未点亮任何 Lv6 / Lv7 基石大点。沿着四方主干或合流路径向外探索即可解锁改变玩法的核心基石。
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeKeystoneNodes.map((kn) => (
                      <button
                        key={kn.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(kn.id);
                          setPanelTab('inspect');
                          focusPoint(kn.x, kn.y, 0.95);
                        }}
                        className="w-full text-left bg-[#1E1910] hover:bg-[#282115] border border-[#EAB308]/35 rounded-xs p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#FACC15]">✦ {kn.name}</span>
                          <span className="text-[10px] text-[#A8A090]">
                            {DAO_TRUNK_LABELS[kn.trunk]} · Lv.{kn.tier}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#E6DAC0] leading-relaxed">{kn.description}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Aggregated Stat Bonuses */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#E2C896]">当前道树总属性加成</div>
                {summaryLines.length === 0 ? (
                  <div className="text-xs text-[#706A5F] bg-[#0C0E12] p-3 rounded-xs border border-[#E8E2D5]/10">
                    尚未分配任何道点。
                  </div>
                ) : (
                  <div className="bg-[#0C0E12] border border-[#E8E2D5]/10 rounded-xs p-2.5 grid grid-cols-1 gap-1">
                    {summaryLines.map((line) => (
                      <div
                        key={line.key}
                        className={`text-xs flex items-center justify-between ${
                          line.positive ? 'text-[#67B996]' : 'text-[#E07A68]'
                        }`}
                      >
                        <span>{line.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Export Share Code Modal */}
      {exportModalCode !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setExportModalCode(null)}
        >
          <div
            className="w-full max-w-lg bg-[#14171D] border border-[#C9A96E]/45 rounded-sm shadow-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#C9A96E]/20 pb-2.5">
              <div>
                <h3 className="font-serif-title text-base font-bold text-[#E2C896]">
                  导出道树方案 · 方案 {activePresetIndex + 1}【{activePreset.name}】
                </h3>
                <p className="text-[11px] text-[#A8A090]">
                  节点 {tree.unlockedNodeIds.length} / {DAO_TREE_META.nodeCount} · 已耗{' '}
                  {tree.spentPoints} 点（分享码以 WDCS_DAO1: 开头）
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportModalCode(null)}
                className="text-xs text-[#A8A090] hover:text-[#ECE6D9] px-2 py-1"
              >
                ✕
              </button>
            </div>

            <textarea
              readOnly
              value={exportModalCode}
              onFocus={(e) => e.currentTarget.select()}
              rows={4}
              className="w-full bg-[#0C0E12] border border-[#C9A96E]/30 rounded-xs p-2.5 text-xs font-mono text-[#F5DFAA] break-all focus:outline-none focus:border-[#E2C896]"
            />

            {exportCopyNotice && (
              <div className="text-[11px] text-[#67B996] bg-[#13221C] border border-[#4C9A7A]/40 rounded-xs px-2.5 py-1.5">
                {exportCopyNotice}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyExportCode}
                className="px-3 py-1.5 text-xs font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#E2C896] text-[#111317] transition-colors"
              >
                复制分享码
              </button>
              <button
                type="button"
                onClick={() => setExportModalCode(null)}
                className="px-3 py-1.5 text-xs rounded-xs bg-[#1C2028] hover:bg-[#242934] border border-[#E8E2D5]/15 text-[#D6CEBE]"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Share Code Modal */}
      {importModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#14171D] border border-[#C9A96E]/45 rounded-sm shadow-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#C9A96E]/20 pb-2.5">
              <div>
                <h3 className="font-serif-title text-base font-bold text-[#E2C896]">
                  导入道树方案
                </h3>
                <p className="text-[11px] text-[#A8A090]">
                  确认后将覆盖当前激活的方案 {activePresetIndex + 1}【{activePreset.name}】
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="text-xs text-[#A8A090] hover:text-[#ECE6D9] px-2 py-1"
              >
                ✕
              </button>
            </div>

            <textarea
              value={importCodeText}
              onChange={(e) => {
                setImportCodeText(e.target.value);
                if (importFeedback) setImportFeedback(null);
              }}
              placeholder="在此粘贴 WDCS_DAO1:... 分享码"
              rows={4}
              className="w-full bg-[#0C0E12] border border-[#C9A96E]/30 rounded-xs p-2.5 text-xs font-mono text-[#ECE6D9] placeholder-[#706A5F] break-all focus:outline-none focus:border-[#E2C896]"
            />

            {/* Real-time Parsed Preview */}
            <div className="bg-[#0C0E12] border border-[#E8E2D5]/12 rounded-xs p-2.5 text-xs space-y-1.5">
              {!importPreview ? (
                <p className="text-[#706A5F]">
                  粘贴分享码后将自动校验 2 合 1 前置拓扑结构，并实时预览方案名称、节点数与所需道点。
                </p>
              ) : !importPreview.ok ? (
                <p className="text-[#E07A68]">{importPreview.reason}</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#A8A090]">
                      方案名称：
                      <span className="text-[#F5DFAA] font-semibold">
                        {importPreview.name ?? activePreset.name}
                      </span>
                    </span>
                    <span className="text-[#A8A090]">
                      节点数：
                      <span className="font-num text-[#67B996] font-semibold">
                        {importPreview.nodeCount} / {DAO_TREE_META.nodeCount}
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#A8A090]">
                      所需道点：
                      <span
                        className={`font-num font-semibold ${
                          importPreview.needPoints <= tree.totalPoints
                            ? 'text-[#67B996]'
                            : 'text-[#E07A68]'
                        }`}
                      >
                        {importPreview.needPoints} / {tree.totalPoints}
                      </span>
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        importPreview.needPoints <= tree.totalPoints
                          ? 'text-[#67B996]'
                          : 'text-[#E07A68]'
                      }`}
                    >
                      {importPreview.needPoints <= tree.totalPoints
                        ? '✓ 校验通过，可覆盖导入'
                        : `✗ 尚差 ${importPreview.needPoints - tree.totalPoints} 点`}
                    </span>
                  </div>
                  {importPreview.needPoints > tree.totalPoints && (
                    <p className="text-[11px] text-[#E07A68] pt-0.5">
                      该方案需要 {importPreview.needPoints} 点，当前境界总点数为 {tree.totalPoints}{' '}
                      点（尚差 {importPreview.needPoints - tree.totalPoints} 点）
                    </p>
                  )}
                  {importPreview.ignoredCount > 0 && (
                    <p className="text-[11px] text-[#C9A96E]">
                      提示：已自动忽略 {importPreview.ignoredCount} 个无效节点 ID。
                    </p>
                  )}
                </>
              )}
            </div>

            {importFeedback && (
              <div
                className={`text-[11px] rounded-xs px-2.5 py-1.5 border ${
                  importFeedback.ok
                    ? 'text-[#67B996] bg-[#13221C] border-[#4C9A7A]/40'
                    : 'text-[#F4B4A8] bg-[#3A1E1B]/70 border-[#B84A39]/50'
                }`}
              >
                {importFeedback.message}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-xs bg-[#1C2028] hover:bg-[#242934] border border-[#E8E2D5]/15 text-[#D6CEBE]"
              >
                取消
              </button>
              <button
                type="button"
                disabled={!importCodeText.trim()}
                onClick={handleConfirmImport}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  importPreview && importPreview.ok && importPreview.needPoints <= tree.totalPoints
                    ? 'bg-[#C9A96E] hover:bg-[#E2C896] text-[#111317]'
                    : 'bg-[#2A201E] hover:bg-[#3A2724] border border-[#B84A39]/50 text-[#F4B4A8]'
                }`}
              >
                确认覆盖方案 {activePresetIndex + 1}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
