/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CombatView } from './components/CombatView';
import { CultivationView } from './components/CultivationView';
import { EquipmentInventoryView } from './components/EquipmentInventoryView';
import { BreakthroughModal, OfflineReportModal, PauseModal } from './components/Modals';
import { OverviewCharacterView } from './components/OverviewCharacterView';
import { ProgressionViews } from './components/ProgressionViews';
import { RightSidebar } from './components/RightSidebar';
import { SkillsCraftingView } from './components/SkillsCraftingView';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapView } from './components/WorldMapView';
import { getRealmByIndex } from './game/data/realms';
import { soundEngine } from './game/sound';
import { startCombatActivity } from './game/systems/combatSystem';
import {
  startCraftingActivity,
  startCultivatingActivity,
  startGatheringActivity,
  stopActivity,
  tickGame,
} from './game/systems/engine';
import {
  batchSellUnlockedCommonEquipment,
  equipInventoryItem,
  sellInventoryItem,
  unequipSlot,
} from './game/systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './game/systems/offlineSystem';
import {
  acceptQuest,
  appendLog,
  buyFromNpcShop,
  buyFromSectShop,
  claimQuestReward,
  doSectContributionTask,
  joinSect,
  notifyQuestEvent,
  restAtSafeZone,
} from './game/systems/questSystem';
import {
  allocateAttributePoint,
  attemptRealmBreakthrough,
  refineSpiritRoot,
  toggleTechniqueEquip,
  upgradeTechniqueLevel,
  useConsumableItem,
} from './game/systems/realmSystem';
import {
  clearSavedGame,
  createInitialGameState,
  hasSavedGame,
  loadGameFromStorage,
  parseSaveJson,
  saveGameToStorage,
} from './game/systems/saveSystem';
import { computeDerivedStats } from './game/systems/statsSystem';
import {
  AutoSettings,
  BaseAttributes,
  ElementType,
  EquipmentSlot,
  GameState,
  OfflineReport,
} from './game/types';

type NavTab =
  | 'home'
  | 'map'
  | 'combat'
  | 'cultivation'
  | 'skills'
  | 'crafting'
  | 'equipment'
  | 'inventory'
  | 'techniques'
  | 'quests'
  | 'sect'
  | 'codex'
  | 'settings';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string }[] = [
  { id: 'home', label: '角色总览', shortLabel: '角色' },
  { id: 'map', label: '世界地图', shortLabel: '地图' },
  { id: 'combat', label: '挂机战斗', shortLabel: '战斗' },
  { id: 'cultivation', label: '境界修炼', shortLabel: '修炼' },
  { id: 'skills', label: '生活采集', shortLabel: '采集' },
  { id: 'crafting', label: '工坊制作', shortLabel: '制作' },
  { id: 'equipment', label: '角色装备', shortLabel: '装备' },
  { id: 'inventory', label: '行囊仓库', shortLabel: '仓库' },
  { id: 'techniques', label: '武学功法', shortLabel: '功法' },
  { id: 'quests', label: '江湖任务', shortLabel: '任务' },
  { id: 'sect', label: '宗门势力', shortLabel: '宗门' },
  { id: 'codex', label: '灵兽图鉴', shortLabel: '图鉴' },
  { id: 'settings', label: '系统存档', shortLabel: '设置' },
];

type ShellScreen = 'title' | 'playing' | 'paused';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const initialLoaded = useMemo(() => loadGameFromStorage(), []);

  const [shellState, setShellState] = useState<ShellScreen>(autostart ? 'playing' : 'title');
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileLogOpen, setMobileLogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [breakthroughInfo, setBreakthroughInfo] = useState<{
    realmName: string;
    awakenedImmortal: boolean;
  } | null>(null);

  const [gameState, setGameState] = useState<GameState>(() => {
    if (initialLoaded) {
      const cloned = structuredClone(initialLoaded.state);
      return cloned;
    }
    return createInitialGameState('无名少侠');
  });

  const pendingOfflineSecRef = useRef<number>(initialLoaded?.elapsedSec ?? 0);
  const saveExists = hasSavedGame() || Boolean(initialLoaded);

  // Sync body dataset state for accessibility & verification
  useEffect(() => {
    document.body.dataset.state = shellState;
  }, [shellState]);

  // Sync sound engine setting
  useEffect(() => {
    soundEngine.setEnabled(gameState.settings.soundEnabled);
  }, [gameState.settings.soundEnabled]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Helper to apply mutation cleanly to GameState
  const mutateGame = useCallback((fn: (draft: GameState) => void) => {
    setGameState((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  // Process pending offline progress upon entering 'playing'
  useEffect(() => {
    if (shellState === 'playing' && pendingOfflineSecRef.current >= 10) {
      const elapsed = pendingOfflineSecRef.current;
      pendingOfflineSecRef.current = 0;
      setGameState((prev) => {
        const next = structuredClone(prev);
        const report = calculateAndApplyOfflineProgress(next, elapsed);
        if (report) {
          setOfflineReport(report);
        }
        saveGameToStorage(next);
        return next;
      });
    }
  }, [shellState]);

  // Main simulation tick (10Hz = 100ms clamped step)
  useEffect(() => {
    if (shellState !== 'playing') return;

    let lastTime = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.5);
      lastTime = now;

      setGameState((prev) => {
        const next = structuredClone(prev);
        const ev = tickGame(next, dt);
        if (ev.killed) soundEngine.playKill();
        else if (ev.playerHit) soundEngine.playHit();
        else if (ev.crafted) soundEngine.playCraft();
        else if (ev.gathered) soundEngine.playGather();
        return next;
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [shellState]);

  // Auto-save every 10 seconds & on page hide
  const latestStateRef = useRef(gameState);
  latestStateRef.current = gameState;

  useEffect(() => {
    if (shellState !== 'playing') return;
    const saveInterval = window.setInterval(() => {
      saveGameToStorage(latestStateRef.current);
    }, 10000);

    const onBeforeUnload = () => {
      saveGameToStorage(latestStateRef.current);
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.clearInterval(saveInterval);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [shellState]);

  // Keyboard shortcuts: Esc Pause/Resume, M Mute toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (isInput) return;

      if (e.key === 'Escape' && shellState !== 'title') {
        e.preventDefault();
        setShellState((s) => (s === 'playing' ? 'paused' : 'playing'));
      } else if ((e.key === 'm' || e.key === 'M') && shellState === 'playing') {
        e.preventDefault();
        mutateGame((d) => {
          d.settings.soundEnabled = !d.settings.soundEnabled;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shellState, mutateGame]);

  const stats = useMemo(() => computeDerivedStats(gameState), [gameState]);
  const currentRealm = getRealmByIndex(gameState.realmIndex);

  // Title Screen handlers
  const handleStartNew = (name: string) => {
    const fresh = createInitialGameState(name);
    saveGameToStorage(fresh);
    pendingOfflineSecRef.current = 0;
    setGameState(fresh);
    setShellState('playing');
    soundEngine.playClick();
  };

  const handleContinue = () => {
    setShellState('playing');
    soundEngine.playClick();
  };

  const handleResetAndStart = (name: string) => {
    clearSavedGame();
    handleStartNew(name);
  };

  if (shellState === 'title') {
    return (
      <TitleScreen
        hasSave={saveExists}
        savedPlayerName={gameState.playerName}
        savedRealmName={currentRealm.fullName}
        onStartNew={handleStartNew}
        onContinue={handleContinue}
        onResetAndStart={handleResetAndStart}
      />
    );
  }

  // Gameplay action callbacks
  const handleAllocateAttr = (attr: keyof BaseAttributes, amount: number) => {
    mutateGame((d) => {
      allocateAttributePoint(d, attr, amount);
    });
    soundEngine.playClick();
  };

  const handleTravelMap = (mapId: string) => {
    mutateGame((d) => {
      if (d.unlockedMaps.includes(mapId)) {
        d.currentMapId = mapId;
      }
    });
    soundEngine.playClick();
  };

  const handleStartCombat = (mapId: string, monsterId: string, autoContinue: boolean) => {
    mutateGame((d) => {
      const res = startCombatActivity(d, mapId, monsterId, autoContinue);
      if (!res.ok && res.reason) showToast(res.reason);
    });
    setActiveTab('combat');
    soundEngine.playClick();
  };

  const handleStartGather = (actionId: string) => {
    mutateGame((d) => {
      const res = startGatheringActivity(d, actionId);
      if (!res.ok && res.reason) showToast(res.reason);
    });
    soundEngine.playClick();
  };

  const handleStartCraft = (recipeId: string) => {
    mutateGame((d) => {
      const res = startCraftingActivity(d, recipeId);
      if (!res.ok && res.reason) showToast(res.reason);
    });
    soundEngine.playClick();
  };

  const handleStartCultivate = () => {
    mutateGame((d) => {
      startCultivatingActivity(d);
    });
    soundEngine.playClick();
  };

  const handleStopActivity = () => {
    mutateGame((d) => stopActivity(d));
    soundEngine.playClick();
  };

  const handleBreakthrough = () => {
    setGameState((prev) => {
      const next = structuredClone(prev);
      const res = attemptRealmBreakthrough(next);
      if (!res.ok) {
        showToast(res.reason ?? '尚未满足突破条件');
        return prev;
      }
      soundEngine.playBreakthrough();
      setBreakthroughInfo({
        realmName: res.newRealmName ?? getRealmByIndex(next.realmIndex).fullName,
        awakenedImmortal: res.awakenedImmortal,
      });
      saveGameToStorage(next);
      return next;
    });
  };

  const handleEquip = (uid: string) => {
    mutateGame((d) => {
      const res = equipInventoryItem(d, uid);
      if (!res.ok) {
        showToast(res.reason ?? '无法穿戴');
      } else {
        if (res.slot) notifyQuestEvent(d, { type: 'equip', slot: res.slot });
        appendLog(d, 'system', '装备已穿戴，角色战力已更新。');
      }
    });
    soundEngine.playClick();
  };

  const handleUnequip = (slot: EquipmentSlot) => {
    mutateGame((d) => {
      unequipSlot(d, slot);
    });
    soundEngine.playClick();
  };

  const handleUseItem = (uid: string) => {
    mutateGame((d) => {
      const res = useConsumableItem(d, uid);
      showToast(res.message);
    });
    soundEngine.playClick();
  };

  const handleSellItem = (uid: string, qty: number) => {
    mutateGame((d) => {
      const res = sellInventoryItem(d, uid, qty);
      if (!res.ok) showToast(res.reason ?? '无法出售');
      else showToast(`出售成功，获得 ${res.copperGained} 铜钱`);
    });
    soundEngine.playClick();
  };

  const handleToggleLock = (uid: string) => {
    mutateGame((d) => {
      const item = d.inventory.find((i) => i.uid === uid);
      if (item) item.locked = !item.locked;
    });
  };

  const handleBatchSellCommon = () => {
    mutateGame((d) => {
      const res = batchSellUnlockedCommonEquipment(d);
      if (res.soldCount === 0) showToast('没有可批量出售的未锁定普通装备');
      else showToast(`批量出售 ${res.soldCount} 件普通装备，获得 ${res.copperGained} 铜钱`);
    });
  };

  const handleBuyShopItem = (npcId: string, itemId: string, qty: number) => {
    mutateGame((d) => {
      const res = buyFromNpcShop(d, npcId, itemId, qty);
      if (!res.ok) showToast(res.reason ?? '购买失败');
      else showToast('购买成功！');
    });
    soundEngine.playClick();
  };

  const handleAcceptQuest = (questId: string) => {
    mutateGame((d) => {
      acceptQuest(d, questId);
    });
    soundEngine.playClick();
  };

  const handleClaimQuest = (questId: string) => {
    mutateGame((d) => {
      const res = claimQuestReward(d, questId);
      if (res.ok) showToast('任务奖励已收入囊中！');
    });
    soundEngine.playBreakthrough();
  };

  const handleUpdateSettings = (patch: Partial<AutoSettings>) => {
    mutateGame((d) => {
      d.settings = { ...d.settings, ...patch };
    });
  };

  const handleImportJson = (raw: string): { ok: boolean; message: string } => {
    const parsed = parseSaveJson(raw);
    if (!parsed) {
      return { ok: false, message: '存档 JSON 格式无效，请检查内容是否完整。' };
    }
    saveGameToStorage(parsed);
    setGameState(parsed);
    return { ok: true, message: `成功导入存档：【${parsed.playerName}】！` };
  };

  const handleSimulateOfflineDemo = (seconds: number) => {
    setGameState((prev) => {
      const next = structuredClone(prev);
      const report = calculateAndApplyOfflineProgress(next, seconds);
      if (report) setOfflineReport(report);
      saveGameToStorage(next);
      return next;
    });
  };

  const completedQuestCount = Object.values(gameState.quests).filter(
    (q) => q.status === 'completed'
  ).length;

  return (
    <div className="min-h-screen lg:h-screen w-full bg-[#0C0E12] text-[#ECE6D9] ink-grain flex flex-col lg:grid lg:grid-cols-[216px_1fr_312px] lg:overflow-hidden">
      {/* Mobile Top Compact Status Bar (<= 56px, well within 15% mobile cap) */}
      <div className="lg:hidden sticky top-0 z-30 h-13 px-3 bg-[#11141A] border-b border-[#C9A96E]/20 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-serif-title text-sm font-bold text-[#E2C896] truncate">
            {gameState.playerName} · {currentRealm.majorName}
          </div>
          <div className="font-num text-[11px] text-[#A8A090]">
            HP {Math.round(gameState.currentHp)}/{stats.maxHp} · 铜 {gameState.copper}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileLogOpen((v) => !v)}
            className="px-2.5 py-1.5 text-xs border border-[#E8E2D5]/15 text-[#D6CEBE] rounded-xs"
          >
            战报
          </button>
          <button
            type="button"
            onClick={() => setShellState('paused')}
            aria-label="暂停菜单"
            className="px-2.5 py-1.5 text-xs border border-[#C9A96E]/35 text-[#E2C896] rounded-xs"
          >
            暂停
          </button>
        </div>
      </div>

      {/* Left Navigation Rail (Desktop) */}
      <nav
        aria-label="主功能导航"
        className="hidden lg:flex flex-col h-full bg-[#11141A] border-r border-[#C9A96E]/15 overflow-y-auto"
      >
        <div className="px-4 py-4 border-b border-[#E8E2D5]/8">
          <div className="font-serif-title text-lg font-bold tracking-wider text-[#E2C896]">
            武道长生录
          </div>
          <div className="text-[11px] text-[#8E8677] mt-0.5">
            {gameState.stage === 'immortal' ? '五行修仙界' : '凡人武侠界'} ·{' '}
            <span className="font-num">战力 {stats.combatPower}</span>
          </div>
        </div>

        <div className="flex-1 py-2 px-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const badgeText =
              item.id === 'quests' && completedQuestCount > 0
                ? `${completedQuestCount}`
                : item.id === 'home' && gameState.unspentAttrPoints > 0
                  ? `+${gameState.unspentAttrPoints}`
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  soundEngine.playClick();
                }}
                className={`w-full px-3 py-2 text-left text-sm rounded-xs flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1D222C] text-[#E2C896] font-semibold'
                    : 'text-[#BDB5A5] hover:bg-[#171B23] hover:text-[#F5EFE3]'
                }`}
              >
                <span>{item.label}</span>
                {badgeText && (
                  <span className="font-num text-[11px] text-[#67B996] font-semibold">
                    {badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Quiet Utility Footer inside Nav Rail */}
        <div className="p-3 border-t border-[#E8E2D5]/8 flex items-center justify-between text-xs text-[#8E8677]">
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({ soundEnabled: !gameState.settings.soundEnabled })
            }
            className="hover:text-[#E2C896] cursor-pointer"
          >
            音效：{gameState.settings.soundEnabled ? '开' : '关'}
          </button>
          <button
            type="button"
            onClick={() => setShellState('paused')}
            className="hover:text-[#E2C896] cursor-pointer"
          >
            暂停 (Esc)
          </button>
        </div>
      </nav>

      {/* Center Primary Workspace */}
      <main className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 pb-20 lg:pb-8">
        {toast && (
          <div
            role="status"
            className="mb-4 px-4 py-2.5 bg-[#1B2320] border border-[#4C9A7A]/50 text-xs text-[#7EC8A7] rounded-xs"
          >
            {toast}
          </div>
        )}

        {activeTab === 'home' && (
          <OverviewCharacterView
            state={gameState}
            stats={stats}
            onAllocateAttr={handleAllocateAttr}
            onNavigate={(t) => setActiveTab(t as NavTab)}
            onStartCultivate={handleStartCultivate}
            onClaimQuest={handleClaimQuest}
          />
        )}

        {activeTab === 'map' && (
          <WorldMapView
            state={gameState}
            stats={stats}
            onTravelMap={handleTravelMap}
            onStartCombat={handleStartCombat}
            onBuyShopItem={handleBuyShopItem}
            onRestSafeZone={() => {
              mutateGame((d) => restAtSafeZone(d));
              showToast('调息完成，气血与内力已恢复至满值。');
            }}
            onAcceptQuest={handleAcceptQuest}
            onClaimQuest={handleClaimQuest}
            onStartGather={handleStartGather}
          />
        )}

        {activeTab === 'combat' && (
          <CombatView
            state={gameState}
            stats={stats}
            onStartCombat={handleStartCombat}
            onStopCombat={handleStopActivity}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'cultivation' && (
          <CultivationView
            state={gameState}
            stats={stats}
            onStartCultivate={handleStartCultivate}
            onStopCultivate={handleStopActivity}
            onAttemptBreakthrough={handleBreakthrough}
            onRefineRoot={(el: ElementType) => {
              mutateGame((d) => {
                const res = refineSpiritRoot(d, el);
                if (!res.ok) showToast(res.reason ?? '无法温养');
                else showToast('灵根温养提纯成功！');
              });
            }}
          />
        )}

        {(activeTab === 'skills' || activeTab === 'crafting') && (
          <SkillsCraftingView
            mode={activeTab}
            state={gameState}
            onStartGather={handleStartGather}
            onStartCraft={handleStartCraft}
            onStopActivity={handleStopActivity}
          />
        )}

        {(activeTab === 'equipment' || activeTab === 'inventory') && (
          <EquipmentInventoryView
            mode={activeTab}
            state={gameState}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
            onUseItem={handleUseItem}
            onSellItem={handleSellItem}
            onToggleLock={handleToggleLock}
            onBatchSellCommon={handleBatchSellCommon}
          />
        )}

        {(activeTab === 'techniques' ||
          activeTab === 'quests' ||
          activeTab === 'sect' ||
          activeTab === 'codex' ||
          activeTab === 'settings') && (
          <ProgressionViews
            tab={activeTab}
            state={gameState}
            onToggleTechnique={(id) => {
              mutateGame((d) => {
                const res = toggleTechniqueEquip(d, id);
                if (!res.ok && res.reason) showToast(res.reason);
              });
            }}
            onUpgradeTechnique={(id) => {
              mutateGame((d) => {
                const res = upgradeTechniqueLevel(d, id);
                if (!res.ok && res.reason) showToast(res.reason);
              });
            }}
            onAcceptQuest={handleAcceptQuest}
            onClaimQuest={handleClaimQuest}
            onJoinSect={(sectId) => {
              mutateGame((d) => {
                const res = joinSect(d, sectId);
                if (!res.ok && res.reason) showToast(res.reason);
                else showToast('已正式拜入宗门！');
              });
            }}
            onDoSectTask={() => {
              mutateGame((d) => {
                const res = doSectContributionTask(d);
                if (!res.ok && res.reason) showToast(res.reason);
                else showToast('完成宗门差事，贡献度提升！');
              });
            }}
            onBuySectItem={(itemId) => {
              mutateGame((d) => {
                const res = buyFromSectShop(d, itemId);
                if (!res.ok && res.reason) showToast(res.reason);
                else showToast('兑换成功！');
              });
            }}
            onSelectPet={(petId) => {
              mutateGame((d) => {
                d.pets.activePetId = petId;
              });
            }}
            onUpdateSettings={handleUpdateSettings}
            onManualSave={() => saveGameToStorage(gameState)}
            onImportJson={handleImportJson}
            onSimulateOfflineDemo={handleSimulateOfflineDemo}
            onResetSave={() => {
              clearSavedGame();
              const fresh = createInitialGameState('无名少侠');
              setGameState(fresh);
              saveGameToStorage(fresh);
              setShellState('title');
            }}
          />
        )}
      </main>

      {/* Desktop Right Live Status & Combat Log Sidebar */}
      <div className="hidden lg:block h-full overflow-hidden">
        <RightSidebar
          state={gameState}
          stats={stats}
          onStopActivity={handleStopActivity}
          onQuickRest={() => {
            mutateGame((d) => restAtSafeZone(d));
            showToast('气血与内力已回复满值。');
          }}
          onNavigate={(t) => setActiveTab(t as NavTab)}
        />
      </div>

      {/* Mobile Log Drawer */}
      {mobileLogOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/70 flex justify-end">
          <div className="w-80 max-w-full h-full bg-[#11141A] flex flex-col">
            <div className="px-4 py-3 border-b border-[#E8E2D5]/10 flex justify-between items-center">
              <span className="text-sm font-bold text-[#E2C896]">状态与战报</span>
              <button
                type="button"
                onClick={() => setMobileLogOpen(false)}
                className="text-xs text-[#A8A090] px-2 py-1"
              >
                关闭
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <RightSidebar
                state={gameState}
                stats={stats}
                onStopActivity={handleStopActivity}
                onQuickRest={() => mutateGame((d) => restAtSafeZone(d))}
                onNavigate={(t) => {
                  setActiveTab(t as NavTab);
                  setMobileLogOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Mobile More Modules Sheet */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/75 flex items-end">
          <div className="w-full bg-[#14171D] border-t border-[#C9A96E]/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-serif-title text-sm font-bold text-[#E2C896]">全部江湖系统</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs text-[#A8A090] px-2 py-1"
              >
                关闭
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`py-2.5 text-xs rounded-xs border ${
                    activeTab === item.id
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : 'bg-[#1A1F29] text-[#D6CEBE] border-[#E8E2D5]/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (height 56px, touch targets >= 44px) */}
      <nav
        aria-label="移动端快捷导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#11141A] border-t border-[#C9A96E]/20 grid grid-cols-5"
      >
        {(
          [
            { id: 'home', label: '角色' },
            { id: 'map', label: '地图' },
            { id: 'combat', label: '战斗' },
            { id: 'cultivation', label: '修炼' },
          ] as { id: NavTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveTab(item.id);
              setMobileMenuOpen(false);
            }}
            className={`flex items-center justify-center text-xs font-medium ${
              activeTab === item.id ? 'text-[#E2C896] bg-[#1B202A]' : 'text-[#A8A090]'
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`flex items-center justify-center text-xs font-medium ${
            mobileMenuOpen ? 'text-[#E2C896] bg-[#1B202A]' : 'text-[#A8A090]'
          }`}
        >
          更多
        </button>
      </nav>

      {/* Modals */}
      {offlineReport && (
        <OfflineReportModal report={offlineReport} onClose={() => setOfflineReport(null)} />
      )}

      {breakthroughInfo && (
        <BreakthroughModal
          realmName={breakthroughInfo.realmName}
          awakenedImmortal={breakthroughInfo.awakenedImmortal}
          roots={gameState.spiritRoot.roots}
          onClose={() => setBreakthroughInfo(null)}
        />
      )}

      {shellState === 'paused' && (
        <PauseModal
          combatPower={stats.combatPower}
          realmName={currentRealm.fullName}
          totalKills={gameState.statsTracker.totalKills}
          onResume={() => setShellState('playing')}
          onReturnTitle={() => {
            saveGameToStorage(gameState);
            setShellState('title');
          }}
        />
      )}
    </div>
  );
}
