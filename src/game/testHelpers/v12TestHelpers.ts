import { ensureVolume12State, normalizeV12DaoTraceInsight, normalizeV12ResearchPct, validateV12DaoTraceInsight, validateV12ResearchPct } from '../systems/volume12System';
import { GameState, Volume12ResearchTrackKey } from '../types';

/**
 * 独立测试辅助模块（仅供单元测试用于构造前置边界状态，严禁任何生产代码导入）。
 * 生产环境中的 setV12DaoTraceInsight / setV12ResearchTrackProgress 已完全封闭。
 */
export function testSetV12DaoTraceInsight(
  state: GameState,
  value: unknown
): { ok: boolean; value: number; reason?: string } {
  const v12 = ensureVolume12State(state);
  const check = validateV12DaoTraceInsight(value);
  if (!check.ok || check.value === undefined) {
    return {
      ok: false,
      value: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
      reason: check.reason,
    };
  }
  v12.daoTraceInsight = check.value;
  return { ok: true, value: check.value };
}

export function testSetV12ResearchTrackProgress(
  state: GameState,
  track: Volume12ResearchTrackKey,
  value: unknown
): { ok: boolean; value: number; reason?: string } {
  const v12 = ensureVolume12State(state);
  const progress = v12.researchProgress ?? {
    consciousnessPct: 0,
    primordialPct: 0,
    revivalPct: 0,
  };
  v12.researchProgress = progress;

  const key =
    track === 'consciousness'
      ? 'consciousnessPct'
      : track === 'primordial'
        ? 'primordialPct'
        : 'revivalPct';

  const check = validateV12ResearchPct(value);
  if (!check.ok || check.value === undefined) {
    return {
      ok: false,
      value: progress[key],
      reason: check.reason,
    };
  }
  progress[key] = check.value;
  return { ok: true, value: check.value };
}
