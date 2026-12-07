import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
} from '../data/volume12WorldData';
import { grantPlotFlag } from '../systems/plotProgressSystem';
import {
  advanceV12AuthorityLevel,
  ensureVolume12State,
  getV12AuthorityOrder,
  normalizeV12AuthorityLevel,
  normalizeV12DaoTraceInsight,
  normalizeV12ResearchPct,
  validateV12AuthorityLevel,
  validateV12DaoTraceInsight,
  validateV12ResearchPct,
} from '../systems/volume12System';
import { GameState, Volume12AuthorityLevel, Volume12ResearchTrackKey } from '../types';

/**
 * 独立测试辅助模块（仅供单元测试用于构造前置边界状态，严禁任何生产代码导入）。
 * 生产环境中的 setV12DaoTraceInsight / setV12ResearchTrackProgress / setV12AuthorityLevel 已完全封闭。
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

export function testSetV12AuthorityLevel(
  state: GameState,
  value: unknown
): { ok: boolean; level: Volume12AuthorityLevel; reason?: string } {
  const v12 = ensureVolume12State(state);
  const check = validateV12AuthorityLevel(value);
  if (!check.ok || !check.level) {
    return {
      ok: false,
      level: normalizeV12AuthorityLevel(v12.authorityLevel),
      reason: check.reason,
    };
  }
  v12.authorityLevel = check.level;
  return { ok: true, level: check.level };
}

/**
 * 仅供测试夹具使用的合法连续实证构建器：
 * 按严格前置阶梯依次注入真实剧情、节点、首领、道痕与研究前置（可选保留既有更高的研究/道痕），
 * 并逐级调用受控状态机 advanceV12AuthorityLevel(state) 推进至目标权能等级。
 */
export function testPrepareV12AuthorityEvidenceUpTo(
  state: GameState,
  targetLevel: Volume12AuthorityLevel,
  options?: { preserveExistingResearchAndDao?: boolean; skipMapUnlock?: boolean }
): void {
  const v12 = ensureVolume12State(state);
  if (!v12.enteredAt) v12.enteredAt = 1000;
  const targetOrder = getV12AuthorityOrder(targetLevel);
  if (!state.exploration) {
    state.exploration = {
      discoveredMaps: [],
      completedNodes: [],
      puzzles: {},
      collectedClueNotes: [],
      secretRealmProgress: {},
      secretRealmEncounters: {},
      activeTimers: {},
      activeRepeatableRuns: {},
      repeatableCooldowns: {},
      npcDialogueTokens: [],
    };
  }
  const addNode = (id: string) => {
    if (!state.exploration.completedNodes.includes(id)) {
      state.exploration.completedNodes.push(id);
    }
  };
  const addBoss = (id: string) => {
    if (!state.defeatedBosses.includes(id)) {
      state.defeatedBosses.push(id);
    }
  };
  const setMinDao = (minVal: number) => {
    const cur = normalizeV12DaoTraceInsight(v12.daoTraceInsight);
    if (cur < minVal) v12.daoTraceInsight = minVal;
  };
  const setMinResearch = (conMin: number, priMin: number, revMin: number) => {
    if (!v12.researchProgress) {
      v12.researchProgress = { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };
    }
    if (options?.preserveExistingResearchAndDao) {
      v12.researchProgress.consciousnessPct = Math.max(v12.researchProgress.consciousnessPct, conMin);
      v12.researchProgress.primordialPct = Math.max(v12.researchProgress.primordialPct, priMin);
      v12.researchProgress.revivalPct = Math.max(v12.researchProgress.revivalPct, revMin);
    } else {
      v12.researchProgress.consciousnessPct = Math.max(v12.researchProgress.consciousnessPct, conMin);
      v12.researchProgress.primordialPct = Math.max(v12.researchProgress.primordialPct, priMin);
      v12.researchProgress.revivalPct = Math.max(v12.researchProgress.revivalPct, revMin);
    }
  };

  if (targetOrder >= 1) {
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
    addNode('node_v12_m03_counterflow_array');
    addBoss('v12_boss_soul_river_emperor');
    v12.completedChannels.soulRiver = true;
    if (options?.preserveExistingResearchAndDao) {
      if (!v12.daoTraceSourcesRecorded) v12.daoTraceSourcesRecorded = [];
      if (!v12.daoTraceSourcesRecorded.includes('dao_ch1_complete')) {
        v12.daoTraceSourcesRecorded.push('dao_ch1_complete');
      }
    }
    setMinDao(5);
  }
  if (targetOrder >= 2) {
    grantPlotFlag(state, 'flag_v12_ch2_channel_complete');
    grantPlotFlag(state, 'flag_v12_ch3_channel_complete');
    addNode('node_v12_m06_duande_counsel');
    addNode('node_v12_m09_sever_four_chains');
    addBoss('v12_boss_tomb_coffin_emperor');
    addBoss('v12_boss_four_poles_emperor');
    v12.completedChannels.emperorTomb = true;
    v12.completedChannels.fourPoles = true;
    if (options?.preserveExistingResearchAndDao) {
      if (!v12.daoTraceSourcesRecorded) v12.daoTraceSourcesRecorded = [];
      for (const sid of ['dao_ch2_complete', 'dao_ch3_complete']) {
        if (!v12.daoTraceSourcesRecorded.includes(sid)) v12.daoTraceSourcesRecorded.push(sid);
      }
    }
    setMinDao(15);
  }
  if (targetOrder >= 3) {
    grantPlotFlag(state, 'flag_v12_ch4_periphery_complete');
    addNode('node_v12_m13_huang_solitary_projection');
    addBoss('v12_boss_periphery_war_emperor');
    setMinDao(40);
  }
  if (targetOrder >= 4) {
    for (let i = 0; i < 6; i += 1) {
      const fid = VOLUME12_TEN_FIEND_IDS[i];
      if (!v12.tenFiendsDefeated.includes(fid)) v12.tenFiendsDefeated.push(fid);
    }
    grantPlotFlag(state, 'flag_v12_anlan_p1_defeated');
    addBoss('v12_boss_anlan_xiandi');
    v12.anlanState.xiandiDefeated = true;
    v12.anlanState.enteredMist = true;
    addNode('node_v12_m14_isolation_sampling');
    addNode('node_v12_m15_fiend_dao_analysis');
    setMinDao(55);
  }
  if (targetOrder >= 5) {
    for (const fid of VOLUME12_TEN_FIEND_IDS) {
      if (!v12.tenFiendsDefeated.includes(fid)) v12.tenFiendsDefeated.push(fid);
    }
    grantPlotFlag(state, 'flag_v12_ten_fiends_all_cleared');
    grantPlotFlag(state, 'flag_v12_jidao_anlan_defeated');
    grantPlotFlag(state, 'flag_v12_ch5_buffer_complete');
    addBoss('v12_boss_anlan_jidao');
    v12.anlanState.jidaoDefeated = true;
    v12.anlanState.darkMarkObtained = true;
    addNode('node_v12_m17_unseal_core_gate');
    setMinDao(80);
  }
  if (targetOrder >= 6) {
    addNode('node_v12_m18_legion_orders_audit');
    addNode('node_v12_m19_palaces_survey');
    addBoss('v12_boss_core_palace_emperor');
    setMinDao(90);
  }
  if (targetOrder >= 7) {
    addNode('node_v12_m20_revival_circuit_study');
    addNode('node_v12_m21_consciousness_spectrum');
    grantPlotFlag(state, 'flag_v12_ch6_core_complete');
    grantPlotFlag(state, 'flag_v12_revival_research_done');
    setMinResearch(75, 0, 0);
    setMinDao(103);
  }
  if (targetOrder >= 8) {
    addNode('node_v12_m22_sage_assembly_altar');
    grantPlotFlag(state, 'flag_v12_altar_anlan_cleared');
    addBoss('v12_boss_anlan_altar_protector');
    v12.anlanState.altarProtectorCleared = true;
    v12.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    setMinDao(120);
  }
  if (targetOrder >= 9) {
    if (!v12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]]) {
      v12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]] = {
        suppressedCount: 1,
        revivalObservedCount: 0,
        permanentlyTerminated: false,
      };
    } else {
      v12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].suppressedCount = Math.max(
        1,
        v12.ancestorsTracker[VOLUME12_ANCESTOR_BOSS_IDS[0]].suppressedCount
      );
    }
    setMinResearch(75, 75, 75);
    setMinDao(130);
  }
  if (targetOrder >= 10) {
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      if (!v12.ancestorsTracker[aid]) {
        v12.ancestorsTracker[aid] = {
          suppressedCount: 1,
          revivalObservedCount: 0,
          permanentlyTerminated: false,
        };
      } else {
        v12.ancestorsTracker[aid].suppressedCount = Math.max(
          1,
          v12.ancestorsTracker[aid].suppressedCount
        );
      }
    }
    addNode('node_v12_m23_revival_trace_verify');
    addNode('node_v12_m24_coffin_ash_probe');
    setMinResearch(90, 90, 90);
    setMinDao(150);
  }

  if (!options?.skipMapUnlock) {
    for (const mid of VOLUME12_ALL_MAP_IDS) {
      if (!state.unlockedMaps.includes(mid)) {
        // Keep test map unlock sync optional
      }
    }
  }

  // Strictly step P0 -> ... -> targetLevel using the real monotonic state machine
  for (const _lvl of VOLUME12_AUTHORITY_LEVELS) {
    const curOrder = getV12AuthorityOrder(normalizeV12AuthorityLevel(v12.authorityLevel));
    if (curOrder >= targetOrder) break;
    const step = advanceV12AuthorityLevel(state);
    if (!step.ok || !step.advanced) break;
  }
}

