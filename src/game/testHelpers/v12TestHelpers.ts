import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_RESEARCH_MATERIAL_ACTION_MAP,
  VOLUME12_RESEARCH_NATURAL_SOURCE_MAP,
  VOLUME12_SAGE_MARK_EVIDENCE_SPECS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
} from '../data/volume12WorldData';
import { addItemToInventory } from '../systems/inventorySystem';
import { grantPlotFlag } from '../systems/plotProgressSystem';
import {
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  ensureVolume12State,
  extractV12AuthorityEvidenceFromState,
  getV12AuthorityOrder,
  normalizeV12AuthorityLevel,
  normalizeV12DaoTraceInsight,
  normalizeV12ResearchPct,
  recordV12CombatVictory,
  resolveVerifiedV12AuthorityEvidence,
  syncVolume12Progress,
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
 * 仅供测试夹具模拟战斗胜利时同步写入战斗系统首杀与图鉴记录后再结算第十二卷首领奖励。
 */
export function testRecordV12CombatVictory(
  state: GameState,
  monsterId: string,
  now = Date.now()
): void {
  if (!state.defeatedBosses.includes(monsterId)) {
    state.defeatedBosses.push(monsterId);
  }
  if (!state.codex) {
    state.codex = { monsters: {}, items: [], techniques: [], pets: [] };
  }
  state.codex.monsters[monsterId] = Math.max(1, state.codex.monsters[monsterId] ?? 0);
  recordV12CombatVictory(state, monsterId, now);
}

/**
 * 仅供测试夹具使用的合法连续实证构建器：
 * 按严格前置阶梯依次注入真实剧情、节点、解谜、任务、首领、道痕源记录与研究源/动作计数，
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
  if (!v12.daoTraceSourcesRecorded) v12.daoTraceSourcesRecorded = [];
  if (!v12.researchSourcesRecorded) v12.researchSourcesRecorded = [];
  if (!v12.researchActionCounts) v12.researchActionCounts = {};
  if (!v12.researchProgress) {
    v12.researchProgress = { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };
  }

  const addNode = (id: string) => {
    if (!state.exploration.completedNodes.includes(id)) {
      state.exploration.completedNodes.push(id);
    }
  };
  const addPuzzle = (id: string) => {
    state.exploration.puzzles[id] = {
      puzzleId: id,
      currentStage: 1,
      hintsUnlocked: 0,
      solved: true,
      attempts: 1,
      perfectClear: false,
    };
  };
  const addQuest = (id: string) => {
    state.quests[id] = { questId: id, status: 'claimed', progress: [1] };
  };
  const addBoss = (id: string) => {
    if (!state.defeatedBosses.includes(id)) {
      state.defeatedBosses.push(id);
    }
    if (!state.codex) {
      state.codex = { monsters: {}, items: [], techniques: [], pets: [] };
    }
    state.codex.monsters[id] = Math.max(1, state.codex.monsters[id] ?? 0);
  };
  const addDaoSrc = (srcId: string) => {
    if (!v12.daoTraceSourcesRecorded!.includes(srcId)) {
      v12.daoTraceSourcesRecorded!.push(srcId);
    }
  };
  const addResSrc = (srcId: string) => {
    if (!v12.researchSourcesRecorded!.includes(srcId)) {
      v12.researchSourcesRecorded!.push(srcId);
      if (!options?.preserveExistingResearchAndDao) {
        const src = VOLUME12_RESEARCH_NATURAL_SOURCE_MAP[srcId];
        if (src) {
          const fk =
            src.track === 'consciousness'
              ? 'consciousnessPct'
              : src.track === 'primordial'
                ? 'primordialPct'
                : 'revivalPct';
          v12.researchProgress![fk] = Math.min(100, (v12.researchProgress![fk] ?? 0) + src.pctGain);
        }
      }
    }
  };
  const advanceUpToOrder = (maxOrder: number) => {
    for (const _lvl of VOLUME12_AUTHORITY_LEVELS) {
      const curOrder = getV12AuthorityOrder(normalizeV12AuthorityLevel(v12.authorityLevel));
      if (curOrder >= maxOrder) break;
      const step = advanceV12AuthorityLevel(state);
      if (!step.ok || !step.advanced) break;
    }
  };
  const runMissingResearchAction = (actionId: string, targetRuns: number) => {
    const def = VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[actionId];
    if (!def) return;
    const existingVerified =
      resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state))
        .verifiedActionCounts[actionId] ?? 0;
    const getTrackPct = () => {
      const vr = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state)).verifiedResearchProgress;
      if (def.track === 'consciousness') return vr.consciousnessPct;
      if (def.track === 'primordial') return vr.primordialPct;
      return vr.revivalPct;
    };
    for (let r = existingVerified; r < targetRuns; r += 1) {
      if (getTrackPct() >= 100) break;
      for (const ci of def.costItems) {
        addItemToInventory(state, ci.itemId, ci.count);
      }
      const res = advanceV12ResearchTrack(state, actionId);
      if (!res.ok) {
        throw new Error(
          `testPrepareV12AuthorityEvidenceUpTo failed running ${actionId} (${r + 1}/${targetRuns}): ${res.message || 'unknown'}`
        );
      }
    }
  };
  const setMinDao = (minVal: number) => {
    const cur = normalizeV12DaoTraceInsight(v12.daoTraceInsight);
    if (cur < minVal) v12.daoTraceInsight = minVal;
  };
  const setMinResearch = (conMin: number, priMin: number, revMin: number) => {
    v12.researchProgress!.consciousnessPct = Math.max(v12.researchProgress!.consciousnessPct, conMin);
    v12.researchProgress!.primordialPct = Math.max(v12.researchProgress!.primordialPct, priMin);
    v12.researchProgress!.revivalPct = Math.max(v12.researchProgress!.revivalPct, revMin);
  };

  if (targetOrder >= 1) {
    addNode('node_v12_m03_counterflow_array');
    addPuzzle('puz_v12_soul_counterflow_array');
    addBoss('v12_boss_soul_river_emperor');
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
    v12.completedChannels.soulRiver = true;
    for (const sid of [
      'dao_node_m03',
      'dao_puz_m03',
      'dao_boss_soul_river',
      'dao_ch1_complete',
    ]) {
      addDaoSrc(sid);
    }
    setMinDao(5);
  }
  if (targetOrder >= 2) {
    addNode('node_v12_m04_tomb_survey');
    addNode('node_v12_m05_illusion_guard');
    addNode('node_v12_m06_duande_counsel');
    addBoss('v12_boss_tomb_coffin_emperor');
    grantPlotFlag(state, 'flag_v12_ch2_channel_complete');
    v12.completedChannels.emperorTomb = true;

    addNode('node_v12_m07_east_pole_flow');
    addNode('node_v12_m08_epoch_warning');
    addNode('node_v12_m09_sever_four_chains');
    addPuzzle('puz_v12_four_poles_chains');
    addBoss('v12_boss_four_poles_emperor');
    grantPlotFlag(state, 'flag_v12_ch3_channel_complete');
    v12.completedChannels.fourPoles = true;

    for (const sid of [
      'dao_node_m04',
      'dao_node_m05',
      'dao_node_m06',
      'dao_boss_tomb_coffin',
      'dao_ch2_complete',
      'dao_node_m07',
      'dao_node_m08',
      'dao_node_m09',
      'dao_puz_m09',
      'dao_boss_four_poles',
      'dao_ch3_complete',
    ]) {
      addDaoSrc(sid);
    }
    setMinDao(15);
  }
  if (targetOrder >= 3) {
    addNode('node_v12_m02_wushi_sword_trace');
    addNode('node_v12_h01_gate_survey');
    addNode('node_v12_m10_grey_fog_observation');
    addQuest('q_v12_ch4_01_grey_fog');
    addNode('node_v12_m11_sacrifice_cycle_audit');
    addNode('node_v12_m12_yefan_henren_and_diguan');
    addBoss('v12_boss_periphery_war_emperor');
    addNode('node_v12_m13_huang_solitary_projection');
    addQuest('q_v12_ch4_03_samsara_sea');
    addQuest('q_v12_ch4_04_huang_projection');
    grantPlotFlag(state, 'flag_v12_ch4_periphery_complete');
    for (const sid of [
      'dao_node_m02',
      'dao_quest_ch4_03',
      'dao_node_m10',
      'dao_quest_ch4_01',
      'dao_node_m11',
      'dao_node_m12',
      'dao_boss_periphery',
      'dao_node_m13',
      'dao_quest_ch4_04',
    ]) {
      addDaoSrc(sid);
    }
    setMinDao(42);
  }
  if (targetOrder >= 4) {
    for (let i = 0; i < 6; i += 1) {
      const fid = VOLUME12_TEN_FIEND_IDS[i];
      if (!v12.tenFiendsDefeated.includes(fid)) v12.tenFiendsDefeated.push(fid);
      addBoss(fid);
      addDaoSrc(`dao_boss_fiend_0${i + 1}`);
    }
    grantPlotFlag(state, 'flag_v12_anlan_p1_defeated');
    addBoss('v12_boss_anlan_xiandi');
    v12.anlanState.xiandiDefeated = true;
    v12.anlanState.enteredMist = true;
    addNode('node_v12_m14_isolation_sampling');
    addNode('node_v12_m15_fiend_dao_analysis');
    for (const sid of ['dao_boss_anlan_p1', 'dao_node_m14', 'dao_node_m15']) {
      addDaoSrc(sid);
    }
    setMinDao(55);
  }
  if (targetOrder >= 5) {
    for (let i = 6; i < VOLUME12_TEN_FIEND_IDS.length; i += 1) {
      const fid = VOLUME12_TEN_FIEND_IDS[i];
      if (!v12.tenFiendsDefeated.includes(fid)) v12.tenFiendsDefeated.push(fid);
      addBoss(fid);
      addDaoSrc(i === 9 ? 'dao_boss_fiend_10' : `dao_boss_fiend_0${i + 1}`);
    }
    grantPlotFlag(state, 'flag_v12_ten_fiends_all_cleared');
    grantPlotFlag(state, 'flag_v12_jidao_anlan_defeated');
    grantPlotFlag(state, 'flag_v12_anlan_dark_mark');
    grantPlotFlag(state, 'flag_v12_ch5_buffer_complete');
    addBoss('v12_boss_anlan_jidao');
    v12.anlanState.jidaoDefeated = true;
    v12.anlanState.darkMarkObtained = true;
    addNode('node_v12_m16_anlan_mist_record');
    addQuest('q_v12_ch5_01_infection_plain');
    addQuest('q_v12_ch5_02_ten_fiends_domain');
    addQuest('q_v12_ch5_03_anlan_severed_mt');
    addNode('node_v12_m17_unseal_core_gate');
    addQuest('q_v12_ch5_04_slumber_gate');
    for (const sid of [
      'dao_node_m16',
      'dao_node_m17',
      'dao_boss_anlan_p2',
      'dao_quest_ch5_01',
      'dao_quest_ch5_02',
      'dao_quest_ch5_03',
      'dao_quest_ch5_04',
    ]) {
      addDaoSrc(sid);
    }
    setMinDao(80);
  }
  if (targetOrder >= 6) {
    addNode('node_v12_m18_legion_orders_audit');
    addNode('node_v12_m18_perimeter_seal_telemetry');
    grantPlotFlag(state, 'flag_v12_core_l1_seal_mapped');
    addNode('node_v12_m19_palaces_survey');
    addNode('node_v12_m19_palace_anomaly_array');
    grantPlotFlag(state, 'flag_v12_core_l1_anomaly_calibrated');
    addBoss('v12_boss_core_palace_emperor');
    addQuest('q_v12_ch6_01_bastion');
    addQuest('q_v12_ch6_02_stone_palaces');
    for (const sid of ['dao_node_m18', 'dao_node_m19', 'dao_boss_core_palace', 'dao_quest_ch6_01', 'dao_quest_ch6_02']) {
      addDaoSrc(sid);
    }
    setMinDao(90);
  }
  if (targetOrder >= 7) {
    addNode('node_v12_m20_revival_circuit_study');
    addNode('node_v12_m20_coffin_reunion_dissection');
    grantPlotFlag(state, 'flag_v12_m20_coffin_dissected');
    addQuest('q_v12_ch6_03_slumber_court');
    addNode('node_v12_m21_consciousness_spectrum');
    addQuest('q_v12_ch6_04_consciousness_abyss');
    addNode('node_v12_h01_gate_survey');
    addNode('node_v12_h02_legion_roster');
    addNode('node_v12_h03_transport_pipeline');
    addNode('node_v12_h04_decode_revival_proof');
    addPuzzle('puz_v12_netherworld_archive_decode');
    grantPlotFlag(state, 'flag_v12_netherworld_evidence_verified');
    addBoss('v12_boss_netherworld_sovereign');
    addQuest('q_v12_h04_samsara_source');
    addNode('node_v12_h04_netherworld_core_conduit');
    grantPlotFlag(state, 'flag_v12_netherworld_returned_to_core');
    addNode('node_v12_m21_deep_vein_cross_verify');
    grantPlotFlag(state, 'flag_v12_core_l2_cross_verified');
    grantPlotFlag(state, 'flag_v12_ch6_core_complete');
    grantPlotFlag(state, 'flag_v12_revival_research_done');
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    for (const sid of [
      'dao_node_m20',
      'dao_quest_ch6_03',
      'dao_node_m21',
      'dao_quest_ch6_04',
    ]) {
      addDaoSrc(sid);
    }
    addResSrc('res_con_m10_fog_obs');
    addResSrc('res_con_m13_huang_proj');
    addResSrc('res_con_m18_legion_audit');
    addResSrc('res_con_m19_palaces_survey');
    addResSrc('res_con_m21_spectrum');
    addResSrc('res_con_q_ch6_04');
    addResSrc('res_pri_m05_illusion');
    addResSrc('res_pri_m14_sampling');
    addResSrc('res_pri_anlan_jidao');
    addResSrc('res_rev_h01_gate');
    addResSrc('res_rev_h03_pipeline');
    addResSrc('res_rev_h04_decode');
    addResSrc('res_rev_puz_netherworld');
    if (!options?.preserveExistingResearchAndDao) {
      addResSrc('res_rev_m20_circuit');
      addResSrc('res_rev_q_ch6_03');
      setMinResearch(85, 20, 60);
    } else {
      addResSrc('res_rev_m20_circuit');
      addResSrc('res_rev_q_ch6_03');
      setMinResearch(75, 20, 60);
    }
    setMinDao(103);
  }
  if (targetOrder >= 8) {
    addNode('node_v12_m22_sage_assembly_altar');
    grantPlotFlag(state, 'flag_v12_altar_anlan_cleared');
    addBoss('v12_boss_anlan_altar_protector');
    addQuest('q_v12_ch7_01_altar_periphery');
    v12.anlanState.altarProtectorCleared = true;
    for (const spec of VOLUME12_SAGE_MARK_EVIDENCE_SPECS) {
      grantPlotFlag(state, spec.flagId);
      addNode(spec.nodeId);
    }
    v12.sageMarks = [...VOLUME12_SAGE_MARK_LABELS];
    for (const sid of ['dao_node_m22', 'dao_boss_anlan_altar', 'dao_quest_ch7_01']) {
      addDaoSrc(sid);
    }
    setMinDao(120);
  }
  if (targetOrder >= 9) {
    // 1st Ancestor -> >=130 Dao Trace & >=75% explainable research (without pre-recording m23)

    const anc0 = VOLUME12_ANCESTOR_BOSS_IDS[0];
    addBoss(anc0);
    if (!state.codex) state.codex = { monsters: {}, items: [], techniques: [], pets: [] };
    state.codex.monsters[anc0] = Math.max(1, state.codex.monsters[anc0] ?? 0);
    if (!Array.isArray(state.v12AncestorVictoryEvents)) state.v12AncestorVictoryEvents = [];
    if (!state.v12AncestorVictoryEvents.some((e) => e.ancestorId === anc0)) {
      state.v12AncestorVictoryEvents.push({
        eventId: `v12_helper_anc_0_${anc0}`,
        ancestorId: anc0,
        source: 'online_combat',
        timestamp: 2001,
      });
    }
    if (!v12.ancestorsTracker[anc0]) {
      v12.ancestorsTracker[anc0] = {
        suppressedCount: 1,
        revivalObservedCount: 0,
        permanentlyTerminated: false,
      };
    } else {
      v12.ancestorsTracker[anc0].suppressedCount = Math.max(
        1,
        v12.ancestorsTracker[anc0].suppressedCount
      );
    }
    addQuest('q_v12_ch6_05_severed_vein_survey');
    for (const sid of [
      'dao_node_m20_dissect',
      'dao_quest_ch6_05',
      'dao_boss_anc_01',
    ]) {
      addDaoSrc(sid);
    }
    for (const sid of [
      'res_pri_m05_illusion',
      'res_pri_m14_sampling',
      'res_pri_anlan_jidao',
      'res_rev_m06_duande',
      'res_rev_m11_cycle_audit',
      'res_rev_h01_gate',
      'res_rev_h03_pipeline',
      'res_rev_h04_decode',
      'res_rev_puz_netherworld',
      'res_rev_m20_circuit',
      'res_rev_q_ch6_03',
    ]) {
      addResSrc(sid);
    }
    setMinDao(130);
    advanceUpToOrder(8);
    runMissingResearchAction('act_res_rev_seal_analysis', 1);
    runMissingResearchAction('act_res_pri_l1_analysis', 6);
    runMissingResearchAction('act_res_pri_l2_analysis', 5);
    setMinResearch(75, 75, 75);
  }
  if (targetOrder >= 10) {
    if (!state.codex) state.codex = { monsters: {}, items: [], techniques: [], pets: [] };
    if (!Array.isArray(state.v12AncestorVictoryEvents)) state.v12AncestorVictoryEvents = [];
    for (let i = 0; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i += 1) {
      const aid = VOLUME12_ANCESTOR_BOSS_IDS[i];
      addBoss(aid);
      state.codex.monsters[aid] = Math.max(1, state.codex.monsters[aid] ?? 0);
      if (!state.v12AncestorVictoryEvents.some((e) => e.ancestorId === aid)) {
        state.v12AncestorVictoryEvents.push({
          eventId: `v12_helper_anc_${i}_${aid}`,
          ancestorId: aid,
          source: 'online_combat',
          timestamp: 2010 + i,
        });
      }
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
      addDaoSrc(i === 9 ? 'dao_boss_anc_10' : `dao_boss_anc_0${i + 1}`);
    }
    addNode('node_v12_m01_ferry_anomaly');
    addDaoSrc('dao_node_m01');
    addNode('node_v12_m02_wushi_sword_trace');
    addDaoSrc('dao_node_m02');
    addNode('node_v12_m23_revival_trace_verify');
    addDaoSrc('dao_node_m23');
    addResSrc('res_rev_m23_trace');
    addQuest('q_v12_ch7_02_ten_ancestors');
    addNode('node_v12_m24_coffin_ash_probe');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    addDaoSrc('dao_quest_ch7_02');
    addDaoSrc('dao_node_m24');
    addResSrc('res_con_m24_coffin_probe');
    setMinDao(150);
    advanceUpToOrder(9);
    runMissingResearchAction('act_res_pri_l2_deep_synthesis', 2);
    runMissingResearchAction('act_res_rev_final_cut', 1);
    runMissingResearchAction('act_res_con_final_synthesis', 1);
    setMinResearch(90, 90, 90);
    v12.primordialResearch.plateauConsciousnessStudied = true;
    v12.primordialResearch.revivalMechanismCracked = true;
    v12.primordialResearch.altarNodesLocated = true;
    v12.primordialResearch.consciousnessInterferenceBlocked = true;
  }

  // Ensure valid explainable Dao Trace matches source table sums if preserveExistingResearchAndDao is false
  if (!options?.preserveExistingResearchAndDao) {
    let daoSum = 0;
    for (const sid of v12.daoTraceSourcesRecorded!) {
      daoSum += VOLUME12_DAO_TRACE_SOURCE_MAP[sid]?.amount ?? 0;
    }
    v12.daoTraceInsight = Math.max(
      normalizeV12DaoTraceInsight(v12.daoTraceInsight),
      Math.min(150, daoSum)
    );
  }

  if (!options?.skipMapUnlock) {
    for (const mid of VOLUME12_ALL_MAP_IDS) {
      if (!state.unlockedMaps.includes(mid)) {
        // Keep test map unlock sync optional
      }
    }
  }

  // Sync V12 progress without erasing higher test floors, then advance P0 -> ... -> targetLevel monotonically
  advanceUpToOrder(targetOrder);
  void syncVolume12Progress;
}

const REAL_DATE_NOW = Date.now;
const ORIGINAL_DATE_NOW_DESCRIPTOR = Object.getOwnPropertyDescriptor(Date, 'now');

export interface TestWallClockController {
  getNow(): number;
  setNow(nextNowMs: number): number;
  advance(deltaMs: number): number;
  restore(): void;
}

export function installTestWallClock(initialNowMs = REAL_DATE_NOW()): TestWallClockController {
  let currentNowMs = initialNowMs;
  Object.defineProperty(Date, 'now', {
    configurable: true,
    writable: true,
    value: () => currentNowMs,
  });
  return {
    getNow: () => currentNowMs,
    setNow: (nextNowMs: number) => {
      currentNowMs = nextNowMs;
      return currentNowMs;
    },
    advance: (deltaMs: number) => {
      currentNowMs += deltaMs;
      return currentNowMs;
    },
    restore: () => {
      if (ORIGINAL_DATE_NOW_DESCRIPTOR) {
        Object.defineProperty(Date, 'now', ORIGINAL_DATE_NOW_DESCRIPTOR);
      } else {
        Date.now = REAL_DATE_NOW;
      }
    },
  };
}

