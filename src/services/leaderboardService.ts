import { signInAnonymously } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  buildLeaderboardSubmission,
  getLeaderboardCooldownRemainingSec,
  LEADERBOARD_CACHE_TTL_MS,
  LEADERBOARD_FETCH_LIMIT,
  LeaderboardMode,
  LeaderboardSortTab,
  parseLeaderboardEntryFromRaw,
  QIANLONG_COLLECTION,
  QianlongLeaderboardEntry,
  sortLeaderboardEntries,
} from '../game/systems/leaderboardSystem';
import { GameState } from '../game/types';
import { getFirebaseServices } from './firebase';

export interface FetchLeaderboardResult {
  ok: boolean;
  entries: QianlongLeaderboardEntry[];
  fromCache: boolean;
  degradedNotice?: string;
  errorMessage?: string;
}

export interface SubmitLeaderboardResult {
  ok: boolean;
  uid?: string;
  submittedAt?: number;
  entry?: QianlongLeaderboardEntry;
  reason?: string;
}

interface CacheBucket {
  fetchedAt: number;
  entries: QianlongLeaderboardEntry[];
  degradedNotice?: string;
}

const leaderboardCache = new Map<string, CacheBucket>();

export function getCachedAnonymousUid(): string | null {
  try {
    const { auth } = getFirebaseServices();
    return auth.currentUser?.uid ?? null;
  } catch {
    return null;
  }
}

export async function ensureAnonymousUid(): Promise<string> {
  const { auth } = getFirebaseServices();
  if (auth.currentUser?.uid) {
    return auth.currentUser.uid;
  }
  const cred = await signInAnonymously(auth);
  if (!cred.user?.uid) {
    throw new Error('匿名身份凭证获取失败');
  }
  return cred.user.uid;
}

export function invalidateLeaderboardCache(mode?: LeaderboardMode): void {
  if (!mode) {
    leaderboardCache.clear();
    return;
  }
  for (const key of leaderboardCache.keys()) {
    if (key.startsWith(`${mode}:`)) {
      leaderboardCache.delete(key);
    }
  }
}

function formatFirestoreError(err: unknown): { code: string; message: string } {
  if (err && typeof err === 'object') {
    const rec = err as { code?: unknown; message?: unknown };
    const code = typeof rec.code === 'string' ? rec.code : '';
    const message = typeof rec.message === 'string' ? rec.message : String(err);
    return { code, message };
  }
  return { code: '', message: String(err) };
}

export async function fetchLeaderboardEntries(
  mode: LeaderboardMode,
  sortBy: LeaderboardSortTab,
  forceRefresh = false
): Promise<FetchLeaderboardResult> {
  const cacheKey = `${mode}:${sortBy}`;
  const now = Date.now();
  const cached = leaderboardCache.get(cacheKey);
  if (!forceRefresh && cached && now - cached.fetchedAt < LEADERBOARD_CACHE_TTL_MS) {
    return {
      ok: true,
      entries: cached.entries,
      fromCache: true,
      degradedNotice: cached.degradedNotice,
    };
  }

  try {
    const { db } = getFirebaseServices();
    const colRef = collection(db, QIANLONG_COLLECTION);
    const orderConstraints =
      sortBy === 'power'
        ? [orderBy('peakPowerLog10', 'desc')]
        : sortBy === 'realm'
          ? [orderBy('realmIndex', 'desc'), orderBy('peakPowerLog10', 'desc')]
          : [orderBy('explorationPct', 'desc'), orderBy('realmIndex', 'desc')];

    let entries: QianlongLeaderboardEntry[] = [];
    let degradedNotice: string | undefined;

    try {
      const q = query(
        colRef,
        where('mode', '==', mode),
        ...orderConstraints,
        limit(LEADERBOARD_FETCH_LIMIT)
      );
      const snap = await getDocs(q);
      entries = snap.docs
        .map((d) => parseLeaderboardEntryFromRaw(d.id, d.data() as Record<string, unknown>))
        .filter((e): e is QianlongLeaderboardEntry => e !== null);
    } catch (queryErr) {
      const { code, message } = formatFirestoreError(queryErr);
      // Graceful fallback when Firestore composite index is still building or missing
      if (
        code === 'failed-precondition' ||
        code === 'firestore/failed-precondition' ||
        message.toLowerCase().includes('index')
      ) {
        const fallbackQuery = query(
          colRef,
          where('mode', '==', mode),
          limit(LEADERBOARD_FETCH_LIMIT)
        );
        const snap = await getDocs(fallbackQuery);
        const rawEntries = snap.docs
          .map((d) => parseLeaderboardEntryFromRaw(d.id, d.data() as Record<string, unknown>))
          .filter((e): e is QianlongLeaderboardEntry => e !== null);
        entries = sortLeaderboardEntries(rawEntries, sortBy);
        degradedNotice = '云端排序索引尚在构建或未就绪，当前已自动降级为单域拉取并在本地排序展示。';
      } else {
        throw queryErr;
      }
    }

    // Re-apply deterministic tie-break sort to keep UI consistent
    const normalizedEntries = sortLeaderboardEntries(entries, sortBy);
    leaderboardCache.set(cacheKey, {
      fetchedAt: now,
      entries: normalizedEntries,
      degradedNotice,
    });
    return {
      ok: true,
      entries: normalizedEntries,
      fromCache: false,
      degradedNotice,
    };
  } catch (err) {
    const { code, message } = formatFirestoreError(err);
    let friendly = '潜龙榜云端服务暂不可用，请检查网络连接或稍后重试（不影响本地游玩与存档）。';
    if (code === 'permission-denied' || code === 'firestore/permission-denied') {
      friendly = '潜龙榜读取权限受限，请检查 Firestore 安全规则配置。';
    } else if (code === 'unavailable' || code === 'firestore/unavailable') {
      friendly = '当前处于离线或网络波动状态，暂无法连接潜龙榜云端。';
    } else if (message) {
      friendly = `潜龙榜拉取失败：${message}`;
    }
    return {
      ok: false,
      entries: cached?.entries ?? [],
      fromCache: Boolean(cached),
      errorMessage: friendly,
    };
  }
}

export async function submitToLeaderboard(
  state: GameState,
  customDisplayName?: string
): Promise<SubmitLeaderboardResult> {
  const now = Date.now();
  const cooldownLeft = getLeaderboardCooldownRemainingSec(state, now);
  if (cooldownLeft > 0) {
    return {
      ok: false,
      reason: `上传冷却中，请在 ${cooldownLeft} 秒后再更新榜位。`,
    };
  }

  const built = buildLeaderboardSubmission(state, customDisplayName);
  if (!built.ok) {
    return { ok: false, reason: built.reason };
  }

  try {
    const uid = await ensureAnonymousUid();
    const { db } = getFirebaseServices();
    const docId = `${built.submission.mode}_${uid}`;
    const docRef = doc(db, QIANLONG_COLLECTION, docId);

    await setDoc(docRef, {
      ...built.submission,
      uid,
      updatedAt: serverTimestamp(),
    });

    invalidateLeaderboardCache(built.submission.mode);

    const parsedPower = Number(built.submission.peakCombatPowerStr);
    const entry: QianlongLeaderboardEntry = {
      ...built.submission,
      uid,
      peakCombatPower: Number.isFinite(parsedPower) ? parsedPower : 0,
      updatedAtMs: now,
    };

    return {
      ok: true,
      uid,
      submittedAt: now,
      entry,
    };
  } catch (err) {
    const { code, message } = formatFirestoreError(err);
    if (code === 'permission-denied' || code === 'firestore/permission-denied') {
      return {
        ok: false,
        reason: '上传被云端安全规则拒绝，请确认数值正常且匿名登录已启用。',
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        ok: false,
        reason: 'Firebase 匿名登录尚未开启，暂无法签发上榜凭证。',
      };
    }
    return {
      ok: false,
      reason: `登榜上传失败：${message || '网络异常，请稍后重试。'}`,
    };
  }
}
