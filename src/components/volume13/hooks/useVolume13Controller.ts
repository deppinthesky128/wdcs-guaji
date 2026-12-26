import { useMemo, useState, useCallback } from 'react';
import type { GameState } from '../../../game/types';
import {
  Volume13State,
  createDefaultVolume13State,
  buildV13UiViewModel,
  dispatchV13HostIntent,
  V13HostIntent,
  V13OfficialPageId,
  V13UserFeedback,
  buildV13CombatHudSnapshot,
  buildV13Fb01ModalSnapshot,
  executeHostFormalVolume13Entry,
  dispatchV13HostDomainAction,
  type V13HostDomainAction,
  type V13StorageBackend,
  type V13AutomationConfig,
} from '../../../game/volume13';

function createBrowserStorageBackend(): V13StorageBackend {
  const mem = new Map<string, string>();
  const hasLs = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  return {
    getItem(key: string): string | null {
      if (hasLs) {
        try {
          return window.localStorage.getItem(key);
        } catch {
          return mem.get(key) ?? null;
        }
      }
      return mem.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      if (hasLs) {
        try {
          window.localStorage.setItem(key, value);
          return;
        } catch {
          // fall through to memory fallback
        }
      }
      mem.set(key, value);
    },
  };
}

export interface UseVolume13ControllerProps {
  readonly hostState?: GameState;
  readonly slotId?: string | null;
  readonly v13State: Volume13State | undefined;
  readonly v12Completed?: boolean;
  readonly quarantineReadOnly?: boolean;
  readonly onCommitV13State: (nextState: Volume13State, feedback: V13UserFeedback) => void;
  readonly onCommitHostState?: (nextHost: GameState, feedback: V13UserFeedback) => void;
}

export function useVolume13Controller({
  hostState,
  slotId,
  v13State,
  v12Completed,
  quarantineReadOnly = false,
  onCommitV13State,
  onCommitHostState,
}: UseVolume13ControllerProps) {
  const safeState = useMemo(() => v13State ?? hostState?.volume13 ?? createDefaultVolume13State(), [v13State, hostState]);
  const [activePage, setActivePage] = useState<V13OfficialPageId>('overview');
  const [lastFeedback, setLastFeedback] = useState<V13UserFeedback | null>(null);
  const [showFb01Modal, setShowFb01Modal] = useState(false);
  const [automationConfig, setAutomationConfig] = useState<V13AutomationConfig>({
    enabled: false,
    exploreStrategy: 'SAFE_LOW_RISK',
    authorityStrategy: 'MANUAL_ONLY',
    targetMapId: 'XIII-01',
  });

  const effectiveHostState = useMemo<GameState>(() => {
    if (hostState) {
      return hostState.volume13 === safeState ? hostState : { ...hostState, volume13: safeState };
    }
    return { volume13: safeState } as GameState;
  }, [hostState, safeState]);

  const viewModel = useMemo(
    () =>
      buildV13UiViewModel(safeState, {
        hostGameState: hostState,
        v12Completed,
        quarantineReadOnly,
      }),
    [safeState, hostState, v12Completed, quarantineReadOnly]
  );

  const combatHud = useMemo(() => buildV13CombatHudSnapshot(safeState), [safeState]);
  const fb01Modal = useMemo(() => buildV13Fb01ModalSnapshot(safeState, null), [safeState]);

  const executeFormalEntry = useCallback(
    (playerConfirmedEntry: boolean) => {
      const storage = createBrowserStorageBackend();
      const res = executeHostFormalVolume13Entry(effectiveHostState, {
        slotId: slotId || 'slot_1',
        storage,
        txId: `tx_v13_entry_${Date.now()}`,
        timestamp: Date.now(),
        playerConfirmedEntry,
      });
      setLastFeedback(res.feedback);
      if (res.ok) {
        if (onCommitHostState) {
          onCommitHostState(res.hostState, res.feedback);
        } else {
          onCommitV13State(res.state, res.feedback);
        }
      }
      return res;
    },
    [effectiveHostState, slotId, onCommitHostState, onCommitV13State]
  );

  const dispatchDomainAction = useCallback(
    (action: V13HostDomainAction) => {
      const res = dispatchV13HostDomainAction(effectiveHostState, action, {
        quarantineReadOnly,
        trustedSaveSlotId: slotId || 'slot_1',
        trustedNowMs: Date.now(),
        runtimeMode: 'ONLINE_REAL',
      });
      setLastFeedback(res.feedback);
      if (res.ok) {
        if (onCommitHostState) {
          onCommitHostState(res.hostState, res.feedback);
        } else {
          onCommitV13State(res.state, res.feedback);
        }
      }
      return res;
    },
    [effectiveHostState, slotId, quarantineReadOnly, onCommitHostState, onCommitV13State]
  );

  const dispatchIntent = useCallback(
    (intent: V13HostIntent) => {
      const res = dispatchV13HostIntent(safeState, intent, { quarantineReadOnly });
      setLastFeedback(res.feedback);
      if (res.ok) {
        onCommitV13State(res.state, res.feedback);
      }
      return res;
    },
    [safeState, quarantineReadOnly, onCommitV13State]
  );

  const resolveCommitUnknown = useCallback(
    (resolution: 'CONFIRMED_ON_STORAGE' | 'CONFIRMED_ROLLED_BACK') => {
      return dispatchDomainAction({ type: 'RECONCILE_SAVE_RECOVERY', resolution });
    },
    [dispatchDomainAction]
  );

  const toggleAutomation = useCallback(
    (patch: Partial<V13AutomationConfig>) => {
      const nextCfg: V13AutomationConfig = { ...automationConfig, ...patch };
      setAutomationConfig(nextCfg);
      return dispatchDomainAction({
        type: 'TOGGLE_OR_TICK_AUTOMATION',
        config: nextCfg,
        ctx: {
          nowMs: Date.now(),
          isOnline: true,
          playerHpPct: 100,
          authorityEnergyPct: 100,
          bossCounterWindowActive: false,
          domainActive: Boolean(safeState.domainsState.activeDomainId),
        },
      });
    },
    [automationConfig, safeState.worldExploration.currentMapId, dispatchDomainAction]
  );

  return {
    state: safeState,
    viewModel,
    combatHud,
    fb01Modal,
    activePage,
    setActivePage,
    lastFeedback,
    showFb01Modal,
    setShowFb01Modal,
    automationConfig,
    toggleAutomation,
    executeFormalEntry,
    dispatchDomainAction,
    dispatchIntent,
    resolveCommitUnknown,
  };
}
