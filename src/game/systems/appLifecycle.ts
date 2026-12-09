export interface LifecycleSaveDecision {
  shouldPersist: boolean;
  persistNow: number | null;
  reason:
    | 'visible_autosave'
    | 'hidden_autosave_skipped'
    | 'visible_unload_save'
    | 'hidden_entry_flush'
    | 'hidden_unload_preserved_existing'
    | 'hidden_unload_flush_at_anchor';
}

export function isPageHiddenState(
  documentHidden: boolean | undefined,
  hiddenAt: number | null
): boolean {
  return Boolean(documentHidden) || hiddenAt !== null;
}

export function resolveMinMonotonicSavedAt(
  stateLastSavedAt: number | null | undefined,
  confirmedLastSavedAt: number | null | undefined
): number {
  const s =
    typeof stateLastSavedAt === 'number' &&
    Number.isFinite(stateLastSavedAt) &&
    stateLastSavedAt > 0
      ? stateLastSavedAt
      : 0;
  const c =
    typeof confirmedLastSavedAt === 'number' &&
    Number.isFinite(confirmedLastSavedAt) &&
    confirmedLastSavedAt > 0
      ? confirmedLastSavedAt
      : 0;
  return Math.max(s, c);
}

export function resolveHiddenAnchorTimestamp(params: {
  hiddenAt: number | null;
  stateLastSavedAt: number | null | undefined;
  confirmedLastSavedAt: number | null | undefined;
  fallbackNow: number;
}): number {
  const minSavedAt = resolveMinMonotonicSavedAt(
    params.stateLastSavedAt,
    params.confirmedLastSavedAt
  );
  if (
    typeof params.hiddenAt === 'number' &&
    Number.isFinite(params.hiddenAt) &&
    params.hiddenAt > 0
  ) {
    return Math.max(params.hiddenAt, minSavedAt);
  }
  return minSavedAt > 0 ? minSavedAt : params.fallbackNow;
}

export function decideAutoSaveLifecycle(params: {
  documentHidden: boolean | undefined;
  hiddenAt: number | null;
  now: number;
}): LifecycleSaveDecision {
  if (isPageHiddenState(params.documentHidden, params.hiddenAt)) {
    return {
      shouldPersist: false,
      persistNow: null,
      reason: 'hidden_autosave_skipped',
    };
  }
  return {
    shouldPersist: true,
    persistNow: params.now,
    reason: 'visible_autosave',
  };
}

export function decideVisibilityHiddenEntry(params: {
  existingHiddenAt: number | null;
  visNow: number;
  stateLastSavedAt: number | null | undefined;
  confirmedLastSavedAt: number | null | undefined;
}): {
  nextHiddenAt: number;
  persistDecision: LifecycleSaveDecision;
} {
  const rawHiddenAt =
    typeof params.existingHiddenAt === 'number' &&
    Number.isFinite(params.existingHiddenAt) &&
    params.existingHiddenAt > 0
      ? params.existingHiddenAt
      : params.visNow;
  const anchor = resolveHiddenAnchorTimestamp({
    hiddenAt: rawHiddenAt,
    stateLastSavedAt: params.stateLastSavedAt,
    confirmedLastSavedAt: params.confirmedLastSavedAt,
    fallbackNow: params.visNow,
  });
  return {
    nextHiddenAt: anchor,
    persistDecision: {
      shouldPersist: true,
      persistNow: anchor,
      reason: 'hidden_entry_flush',
    },
  };
}

export function decideUnloadLifecycleSave(params: {
  documentHidden: boolean | undefined;
  hiddenAt: number | null;
  unloadNow: number;
  stateLastSavedAt: number | null | undefined;
  confirmedLastSavedAt: number | null | undefined;
}): LifecycleSaveDecision {
  if (!isPageHiddenState(params.documentHidden, params.hiddenAt)) {
    return {
      shouldPersist: true,
      persistNow: params.unloadNow,
      reason: 'visible_unload_save',
    };
  }
  const anchor = resolveHiddenAnchorTimestamp({
    hiddenAt: params.hiddenAt,
    stateLastSavedAt: params.stateLastSavedAt,
    confirmedLastSavedAt: params.confirmedLastSavedAt,
    fallbackNow: params.unloadNow,
  });
  const confirmed =
    typeof params.confirmedLastSavedAt === 'number' &&
    Number.isFinite(params.confirmedLastSavedAt) &&
    params.confirmedLastSavedAt > 0
      ? params.confirmedLastSavedAt
      : 0;
  // Already flushed at or past hidden anchor -> preserve exact hidden-entry save on disk without advancing lastSavedAt to unload time
  if (confirmed >= anchor) {
    return {
      shouldPersist: false,
      persistNow: null,
      reason: 'hidden_unload_preserved_existing',
    };
  }
  // Pending flush (e.g. hide-entry save failed or race before hide flush): flush once anchored at hiddenAt (never unloadNow!)
  return {
    shouldPersist: true,
    persistNow: anchor,
    reason: 'hidden_unload_flush_at_anchor',
  };
}
