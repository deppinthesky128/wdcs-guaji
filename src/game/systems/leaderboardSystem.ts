import {
  EXPLORATION_NODES,
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME11_ALL_MAP_CHAIN,
  VOLUME1_MAP_CHAIN,
  VOLUME2_MAP_CHAIN,
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME6_MAP_CHAIN,
  VOLUME7_MAP_CHAIN,
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME9_MAP_CHAIN,
} from '../data/explorationData';
import { MAP_LIST, MAPS } from '../data/maps';
import { getRealmByIndex } from '../data/realms';
import { GameState } from '../types';
import { getDisplayMap, isModEnabled } from './modSystem';
import { computeDerivedStats } from './statsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export type LeaderboardMode = 'vanilla' | 'perfect_zhetian';
export type LeaderboardSortTab = 'power' | 'realm' | 'exploration';

export const QIANLONG_COLLECTION = 'qianlong_leaderboard';
export const LEADERBOARD_UPLOAD_COOLDOWN_SEC = 60;
export const LEADERBOARD_CACHE_TTL_MS = 30_000;
export const LEADERBOARD_FETCH_LIMIT = 100;

export interface QianlongExplorationSnapshot {
  done: number;
  total: number;
  pct: number;
  highestTitle: string;
}

export interface QianlongLeaderboardSubmission {
  mode: LeaderboardMode;
  playerName: string;
  peakCombatPowerStr: string;
  peakPowerLog10: number;
  realmIndex: number;
  realmName: string;
  explorationDone: number;
  explorationTotal: number;
  explorationPct: number;
  highestExplorationTitle: string;
}

export interface QianlongLeaderboardEntry extends QianlongLeaderboardSubmission {
  uid: string;
  peakCombatPower: number;
  updatedAtMs: number;
}

const NON_REPEATABLE_EXPLORATION_NODE_IDS: ReadonlySet<string> = new Set(
  EXPLORATION_NODES.filter((n) => n.category !== 'repeatable').map((n) => n.id)
);

const VANILLA_MAPS = MAP_LIST.filter((m) => !m.modId);

const VOLUME_EXPLORATION_TITLES: ReadonlyArray<{
  label: string;
  mapIds: readonly string[];
}> = [
  { label: '第十一卷·上苍之上', mapIds: VOLUME11_ALL_MAP_CHAIN },
  { label: '第十卷·终极古地', mapIds: VOLUME10_ALL_MAP_CHAIN },
  { label: '第九卷·界海沉浮', mapIds: VOLUME9_MAP_CHAIN },
  { label: '第八卷·仙域葬土', mapIds: VOLUME8_ALL_MAP_CHAIN },
  { label: '第七卷·边荒战局', mapIds: VOLUME7_MAP_CHAIN },
  { label: '第六卷·异域王族', mapIds: VOLUME6_MAP_CHAIN },
  { label: '第五卷·九天帝关', mapIds: VOLUME5_ALL_MAP_CHAIN },
  { label: '第四卷·三千道州', mapIds: VOLUME4_ALL_MAP_CHAIN },
  { label: '第三卷·下界八域', mapIds: VOLUME3_EIGHT_REGIONS_CHAIN },
  { label: '第二卷·虚神百断', mapIds: VOLUME2_MAP_CHAIN },
  { label: '第一卷·石村大荒', mapIds: VOLUME1_MAP_CHAIN },
];

export function getLeaderboardMode(state: GameState): LeaderboardMode {
  return isModEnabled(state, 'perfect_zhetian') ? 'perfect_zhetian' : 'vanilla';
}

export function getLeaderboardModeLabel(mode: LeaderboardMode): string {
  return mode === 'perfect_zhetian' ? '完美遮天榜' : '原版潜龙榜';
}

export function getRealmDisplayNameForLeaderboard(realmIndex: number): string {
  const realm = getRealmByIndex(realmIndex);
  return realm.fullName;
}

/**
 * Synchronizes local historical peak combat power (strictly non-decreasing).
 */
export function syncLeaderboardPeakCombatPower(
  state: GameState,
  derivedCombatPower?: number,
  _now?: number
): number {
  const existingPeak =
    typeof state.leaderboard?.peakCombatPower === 'number' &&
    Number.isFinite(state.leaderboard.peakCombatPower) &&
    state.leaderboard.peakCombatPower > 0
      ? state.leaderboard.peakCombatPower
      : 0;
  if (!checkGlobalStateMutationAllowed(state, '同步战力峰值').allowed) {
    return existingPeak;
  }
  const currentPower =
    typeof derivedCombatPower === 'number'
      ? derivedCombatPower
      : computeDerivedStats(state).combatPower;
  const validCurrent =
    Number.isFinite(currentPower) && currentPower > 0 ? Math.round(currentPower) : 0;
  const nextPeak = Math.max(existingPeak, validCurrent);
  if (!state.leaderboard) {
    state.leaderboard = { peakCombatPower: nextPeak };
  } else {
    state.leaderboard.peakCombatPower = nextPeak;
  }
  return nextPeak;
}

export function getDefaultLeaderboardDisplayName(state: GameState): string {
  const saved = state.leaderboard?.displayName?.trim();
  if (saved) return saved;
  const pName = state.playerName?.trim();
  if (pName) return pName;
  return '无名散修';
}

export function sanitizeLeaderboardPlayerName(
  raw: string | undefined,
  fallbackName = ''
): { ok: boolean; name: string; reason?: string } {
  const candidate = (raw ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  const base = candidate || fallbackName.trim();
  const charCount = Array.from(base).length;
  if (charCount < 2 || charCount > 12) {
    return {
      ok: false,
      name: base,
      reason: '上榜道号长度需为 2–12 个字符。',
    };
  }
  // Reject pure symbols / punctuation / whitespace
  if (!/[\p{L}\p{N}]/u.test(base)) {
    return {
      ok: false,
      name: base,
      reason: '上榜道号不可为纯符号或空白，请至少包含文字或数字。',
    };
  }
  return { ok: true, name: base };
}

export function computeExplorationProgressSnapshot(
  state: GameState
): QianlongExplorationSnapshot {
  const mode = getLeaderboardMode(state);
  const unlockedSet = new Set(state.unlockedMaps ?? []);

  if (mode === 'vanilla') {
    const total = Math.max(1, VANILLA_MAPS.length);
    const unlockedVanilla = VANILLA_MAPS.filter((m) => unlockedSet.has(m.id));
    const done = unlockedVanilla.length;
    const pct = Math.min(100, Math.max(0, Number(((done / total) * 100).toFixed(1))));
    const highestMap =
      unlockedVanilla
        .slice()
        .sort(
          (a, b) =>
            (b.recommendedRealmIndex ?? 0) - (a.recommendedRealmIndex ?? 0) ||
            (b.dangerLevel ?? 0) - (a.dangerLevel ?? 0)
        )[0] ??
      MAPS[state.currentMapId] ??
      VANILLA_MAPS[0];
    return {
      done,
      total,
      pct,
      highestTitle: highestMap ? getDisplayMap(state, highestMap.id).name : '青溪新手村',
    };
  }

  // Mod mode: combine all Mod exploration nodes + unlocked maps across all 123 regions
  const completedSet = new Set(
    (state.exploration?.completedNodes ?? []).filter((id) =>
      NON_REPEATABLE_EXPLORATION_NODE_IDS.has(id)
    )
  );
  const discoveredOrUnlockedSet = new Set<string>([
    ...(state.unlockedMaps ?? []),
    ...(state.exploration?.discoveredMaps ?? []),
  ]);
  const doneMaps = MAP_LIST.filter((m) => unlockedSet.has(m.id)).length;
  const total = Math.max(1, NON_REPEATABLE_EXPLORATION_NODE_IDS.size + MAP_LIST.length);
  const done = Math.min(total, completedSet.size + doneMaps);
  const pct = Math.min(100, Math.max(0, Number(((done / total) * 100).toFixed(1))));

  const unlockedMapsSorted = MAP_LIST.filter((m) => unlockedSet.has(m.id)).sort(
    (a, b) =>
      (b.recommendedRealmIndex ?? 0) - (a.recommendedRealmIndex ?? 0) ||
      (b.dangerLevel ?? 0) - (a.dangerLevel ?? 0)
  );
  const highestMap = unlockedMapsSorted[0] ?? MAPS[state.currentMapId] ?? MAP_LIST[0];
  const highestMapName = highestMap ? getDisplayMap(state, highestMap.id).name : '青溪新手村';

  let highestVolLabel: string | null = null;
  for (const vol of VOLUME_EXPLORATION_TITLES) {
    if (vol.mapIds.some((id) => discoveredOrUnlockedSet.has(id))) {
      highestVolLabel = vol.label;
      break;
    }
  }

  const highestTitle = highestVolLabel
    ? `${highestVolLabel} · ${highestMapName}`
    : highestMapName;

  return {
    done,
    total,
    pct,
    highestTitle,
  };
}

export function getMaxAllowedPowerLog10(realmIndex: number): number {
  if (realmIndex <= 21) return 18;
  if (realmIndex <= 26) return 26;
  return 38;
}

export function validateLeaderboardSubmission(
  sub: QianlongLeaderboardSubmission
): { ok: true } | { ok: false; reason: string } {
  const nameRes = sanitizeLeaderboardPlayerName(sub.playerName, '');
  if (!nameRes.ok) {
    return { ok: false, reason: nameRes.reason ?? '上榜道号不合法。' };
  }
  if (!Number.isInteger(sub.realmIndex) || sub.realmIndex < 0 || sub.realmIndex > 30) {
    return { ok: false, reason: '检测到异常存档数值，暂无法登临正榜。' };
  }
  if (
    typeof sub.explorationPct !== 'number' ||
    !Number.isFinite(sub.explorationPct) ||
    sub.explorationPct < 0 ||
    sub.explorationPct > 100
  ) {
    return { ok: false, reason: '检测到异常存档数值，暂无法登临正榜。' };
  }
  const parsedPower = Number(sub.peakCombatPowerStr);
  if (
    !Number.isFinite(parsedPower) ||
    Number.isNaN(parsedPower) ||
    parsedPower < 0 ||
    !Number.isFinite(sub.peakPowerLog10) ||
    Number.isNaN(sub.peakPowerLog10) ||
    sub.peakPowerLog10 < 0
  ) {
    return { ok: false, reason: '检测到异常存档数值，暂无法登临正榜。' };
  }
  const maxAllowedLog10 = getMaxAllowedPowerLog10(sub.realmIndex);
  if (sub.peakPowerLog10 > maxAllowedLog10) {
    return { ok: false, reason: '检测到异常存档数值，暂无法登临正榜。' };
  }
  return { ok: true };
}

export function buildLeaderboardSubmission(
  state: GameState,
  customDisplayName?: string
): { ok: true; submission: QianlongLeaderboardSubmission } | { ok: false; reason: string } {
  const mode = getLeaderboardMode(state);
  const rawName =
    customDisplayName !== undefined
      ? customDisplayName
      : getDefaultLeaderboardDisplayName(state);
  const nameCheck = sanitizeLeaderboardPlayerName(rawName, getDefaultLeaderboardDisplayName(state));
  if (!nameCheck.ok) {
    return { ok: false, reason: nameCheck.reason ?? '上榜道号不合法。' };
  }

  const peakCombatPower = syncLeaderboardPeakCombatPower(state);
  const peakCombatPowerStr = Number.isFinite(peakCombatPower)
    ? String(Math.max(0, Math.round(peakCombatPower)))
    : String(peakCombatPower);
  const peakPowerLog10 = Number.isFinite(peakCombatPower)
    ? Math.log10(Math.max(1, peakCombatPower))
    : Number.NaN;
  const realmIndex = state.realmIndex;
  const realmName = getRealmDisplayNameForLeaderboard(realmIndex);
  const exp = computeExplorationProgressSnapshot(state);

  const submission: QianlongLeaderboardSubmission = {
    mode,
    playerName: nameCheck.name,
    peakCombatPowerStr,
    peakPowerLog10,
    realmIndex,
    realmName,
    explorationDone: exp.done,
    explorationTotal: exp.total,
    explorationPct: exp.pct,
    highestExplorationTitle: exp.highestTitle,
  };

  const valid = validateLeaderboardSubmission(submission);
  if (!valid.ok) {
    return valid;
  }
  return { ok: true, submission };
}

export function getLeaderboardCooldownRemainingSec(
  state: GameState,
  now: number
): number {
  if (typeof now !== 'number' || !Number.isFinite(now) || now <= 0) {
    return 0;
  }
  const lastAt = state.leaderboard?.lastSubmittedAt;
  if (typeof lastAt !== 'number' || !Number.isFinite(lastAt) || lastAt <= 0) {
    return 0;
  }
  const remainMs = lastAt + LEADERBOARD_UPLOAD_COOLDOWN_SEC * 1000 - now;
  return remainMs > 0 ? Math.ceil(remainMs / 1000) : 0;
}

export function sortLeaderboardEntries(
  entries: readonly QianlongLeaderboardEntry[],
  sortBy: LeaderboardSortTab
): QianlongLeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (sortBy === 'power') {
      if (b.peakPowerLog10 !== a.peakPowerLog10) return b.peakPowerLog10 - a.peakPowerLog10;
      if (b.realmIndex !== a.realmIndex) return b.realmIndex - a.realmIndex;
      if (b.explorationPct !== a.explorationPct) return b.explorationPct - a.explorationPct;
      return a.updatedAtMs - b.updatedAtMs;
    }
    if (sortBy === 'realm') {
      if (b.realmIndex !== a.realmIndex) return b.realmIndex - a.realmIndex;
      if (b.peakPowerLog10 !== a.peakPowerLog10) return b.peakPowerLog10 - a.peakPowerLog10;
      if (b.explorationPct !== a.explorationPct) return b.explorationPct - a.explorationPct;
      return a.updatedAtMs - b.updatedAtMs;
    }
    // 'exploration'
    if (b.explorationPct !== a.explorationPct) return b.explorationPct - a.explorationPct;
    if (b.realmIndex !== a.realmIndex) return b.realmIndex - a.realmIndex;
    if (b.peakPowerLog10 !== a.peakPowerLog10) return b.peakPowerLog10 - a.peakPowerLog10;
    return a.updatedAtMs - b.updatedAtMs;
  });
}

export function parseLeaderboardEntryFromRaw(
  docId: string,
  data: Record<string, unknown>
): QianlongLeaderboardEntry | null {
  const mode: LeaderboardMode = data.mode === 'perfect_zhetian' ? 'perfect_zhetian' : 'vanilla';
  const uid =
    typeof data.uid === 'string' && data.uid.trim()
      ? data.uid.trim()
      : docId.replace(/^(vanilla|perfect_zhetian)_/, '');
  const playerName =
    typeof data.playerName === 'string' && data.playerName.trim()
      ? data.playerName.trim()
      : '无名散修';
  const peakPowerLog10 =
    typeof data.peakPowerLog10 === 'number' && Number.isFinite(data.peakPowerLog10)
      ? data.peakPowerLog10
      : 0;
  const peakCombatPowerStr =
    typeof data.peakCombatPowerStr === 'string' && data.peakCombatPowerStr.trim()
      ? data.peakCombatPowerStr.trim()
      : String(Math.round(Math.pow(10, peakPowerLog10)));
  const parsedFromStr = Number(peakCombatPowerStr);
  const peakCombatPower =
    Number.isFinite(parsedFromStr) && parsedFromStr >= 0
      ? parsedFromStr
      : Math.pow(10, Math.max(0, peakPowerLog10));
  const realmIndex =
    typeof data.realmIndex === 'number' && Number.isFinite(data.realmIndex)
      ? Math.max(0, Math.min(30, Math.floor(data.realmIndex)))
      : 0;
  const realmName =
    typeof data.realmName === 'string' && data.realmName.trim()
      ? data.realmName.trim()
      : getRealmDisplayNameForLeaderboard(realmIndex);
  const explorationDone =
    typeof data.explorationDone === 'number' && Number.isFinite(data.explorationDone)
      ? Math.max(0, Math.floor(data.explorationDone))
      : 0;
  const explorationTotal =
    typeof data.explorationTotal === 'number' && Number.isFinite(data.explorationTotal)
      ? Math.max(1, Math.floor(data.explorationTotal))
      : 1;
  const explorationPct =
    typeof data.explorationPct === 'number' && Number.isFinite(data.explorationPct)
      ? Math.min(100, Math.max(0, Number(data.explorationPct.toFixed(1))))
      : 0;
  const highestExplorationTitle =
    typeof data.highestExplorationTitle === 'string' && data.highestExplorationTitle.trim()
      ? data.highestExplorationTitle.trim()
      : '青溪新手村';

  let updatedAtMs = 0;
  const rawTs = data.updatedAt as
    | { toMillis?: () => number; seconds?: number }
    | number
    | undefined
    | null;
  if (typeof rawTs === 'number' && Number.isFinite(rawTs)) {
    updatedAtMs = rawTs;
  } else if (rawTs && typeof rawTs === 'object') {
    if (typeof rawTs.toMillis === 'function') {
      updatedAtMs = rawTs.toMillis();
    } else if (typeof rawTs.seconds === 'number' && Number.isFinite(rawTs.seconds)) {
      updatedAtMs = rawTs.seconds * 1000;
    }
  }

  return {
    uid,
    mode,
    playerName,
    peakCombatPower,
    peakCombatPowerStr,
    peakPowerLog10,
    realmIndex,
    realmName,
    explorationDone,
    explorationTotal,
    explorationPct,
    highestExplorationTitle,
    updatedAtMs,
  };
}
