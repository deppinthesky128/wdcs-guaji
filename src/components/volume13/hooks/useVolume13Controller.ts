import { useMemo, useState, useCallback } from 'react';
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
  reconcileV13PendingCommitGuard,
} from '../../../game/volume13';

export interface UseVolume13ControllerProps {
  readonly v13State: Volume13State | undefined;
  readonly v12Completed: boolean;
  readonly quarantineReadOnly?: boolean;
  readonly onCommitV13State: (nextState: Volume13State, feedback: V13UserFeedback) => void;
}

export function useVolume13Controller({
  v13State,
  v12Completed,
  quarantineReadOnly = false,
  onCommitV13State,
}: UseVolume13ControllerProps) {
  const safeState = useMemo(() => v13State ?? createDefaultVolume13State(), [v13State]);
  const [activePage, setActivePage] = useState<V13OfficialPageId>('overview');
  const [lastFeedback, setLastFeedback] = useState<V13UserFeedback | null>(null);
  const [showFb01Modal, setShowFb01Modal] = useState(false);

  const viewModel = useMemo(
    () => buildV13UiViewModel(safeState, { v12Completed, quarantineReadOnly }),
    [safeState, v12Completed, quarantineReadOnly]
  );

  const combatHud = useMemo(() => buildV13CombatHudSnapshot(safeState), [safeState]);
  const fb01Modal = useMemo(() => buildV13Fb01ModalSnapshot(safeState, null), [safeState]);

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
      const res = reconcileV13PendingCommitGuard(safeState, resolution);
      setLastFeedback(res.feedback);
      if (res.ok) {
        onCommitV13State(res.state, res.feedback);
      }
    },
    [safeState, onCommitV13State]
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
    dispatchIntent,
    resolveCommitUnknown,
  };
}
