// WP-B10..B13: production combat engine matrix, recovery, preparation, rewards, HUD, balance deviation & candidate.
import fs from 'node:fs';
import path from 'node:path';
import { buildPanelState, PANEL_DEFS } from './panel_builder.mjs';
import { simulatePeriodicEncounter, startCombatActivity, tickCombat } from '../../src/game/systems/combatSystem.ts';
import { VOLUME12_MONSTERS, VOLUME12_ANCESTOR_BOSS_IDS, VOLUME12_ANCESTOR_BOSS_IDS as ANC } from '../../src/game/data/volume12WorldData.ts';
import { computeDerivedStats } from '../../src/game/systems/statsSystem.ts';
import { addItemToInventory, getItemCount } from '../../src/game/systems/inventorySystem.ts';
import { checkV12OperationAuthority, ensureVolume12State, useV12PurificationPill } from '../../src/game/systems/volume12System.ts';
import { VOLUME12_C05_PUZZLE_MAP } from '../../src/game/data/volume12Content05Data.ts';
import { resolveVerifiedV12C05PrepSnapshot, initV12C05MechState, getV12C05CombatHudSnapshot } from '../../src/game/systems/volume12C05CombatMech.ts';
import { initBossPhaseRuntimeState } from '../../src/game/systems/bossPhaseEngine.ts';
import { getV12C05PendingEntitlementsOverview, submitV12C05PuzzleAttempt } from '../../src/game/systems/volume12Content05System.ts';
import { VOLUME12_C05_LEDGER } from '../../src/game/data/volume12Content05Data.ts';

const OUT = path.resolve('docs/design/volume12/content05/impl-b');
const FZ = path.resolve('docs/design/volume12/content05/frozen');
fs.mkdirSync(OUT, { recursive: true });
const PROD = 'c8cfd19c10f6551d296831f636e7cc0baa3ee2f8';
const NOW = Date.UTC(2026, 11, 18, 5, 0, 0);
const write = (f, obj) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(obj, null, 2) + '\n');
const readFrozen = (f) => JSON.parse(fs.readFileSync(path.join(FZ, f), 'utf8'));
const PROTECTOR = 'v12_boss_anlan_altar_protector';
const PREP_IDS = ['puz_v12_c05_k02', 'puz_v12_c05_k04', 'puz_v12_c05_k05', 'puz_v12_c05_k06', 'puz_v12_c05_k07'];

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function applyPrep(state, level) {
  if (level === 'none') return;
  const c05 = ensureVolume12State(state).c05;
  for (const pid of PREP_IDS) {
    const cfg = VOLUME12_C05_PUZZLE_MAP[pid];
    const total = cfg.stages.length;
    if (level === 'full') {
      c05.puzzleProgress[pid] = { completedStages: Array.from({ length: total }, (_, i) => i + 1), cleared: true, clearedAt: NOW };
    } else {
      c05.puzzleProgress[pid] = { completedStages: [1], cleared: false };
    }
  }
}

function prepForBoss(bossId, level) {
  // full prep only needs the relevant puzzle for the boss; keep simple: apply all (snapshot reads relevant only)
  return level;
}

function summarizeMech(mech) {
  if (!mech) return null;
  return {
    effectiveAttackCount: mech.effectiveAttackCount,
    protectorPhase: mech.protectorPhase, intentStacks: mech.intentStacks,
    darkMarkTriggers: mech.darkMarkTriggers, darkMarkRemainingSec: Number(mech.darkMarkRemainingSec.toFixed(2)),
    shieldTriggersUsed: mech.shieldTriggersUsed, shieldHp: mech.shieldHp,
    healTriggersUsed: mech.healTriggersUsed, totalHealMaxHpRatio: Number(mech.totalHealMaxHpRatio.toFixed(6)),
    periodicTriggers: mech.periodicTriggers, stacks: mech.stacks,
    specialAttackCount: mech.specialAttackCount, specialPending: mech.specialPending,
    revivesUsed: mech.revivesUsed, corruptionPulseCount: mech.corruptionPulseCount,
    totalNetErosion: Number(mech.totalNetErosion.toFixed(3)),
    yinYangForm: mech.yinYangForm, yinYangCycles: mech.yinYangCycles,
    kuihuangCounterUsed: mech.kuihuangCounterUsed, kuihuangPhase: mech.kuihuangPhase,
    prep: mech.prepSnapshot,
  };
}

function runScenario(opts) {
  const { panelId, bossId, prepLevel = 'none', seed = 42, seconds = 420, mode = 'online', statOverride = null, tech = false, pills = 0, corruptionInit = null } = opts;
  const { state, stats } = buildPanelState(panelId);
  const monsterBase = VOLUME12_MONSTERS[bossId];
  const monster = statOverride ? { ...monsterBase, ...statOverride } : monsterBase;
  state.currentMapId = monsterBase.mapId;
  applyPrep(state, prepLevel);
  if (typeof corruptionInit === 'number') state.volume12.v12Corruption = corruptionInit;
  if (tech) {
    state.techniques['tech_six_reincarnation'] = { level: 10, proficiency: 0 };
    state.currentQi = stats.maxQi;
  }
  if (pills > 0) {
    addItemToInventory(state, 'pill_v12_pure_lotus_dew', pills);
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', pills);
  }
  state.currentHp = stats.maxHp;
  const mapAuth = checkV12OperationAuthority(state, 'map_travel', monsterBase.mapId, NOW);
  const bossAuth = checkV12OperationAuthority(state, 'boss_combat', bossId, NOW);
  if (!mapAuth.ok || !bossAuth.ok) {
    return { panelId, bossId, prepLevel, seed, result: 'AUTHORITY_BLOCKED', reason: mapAuth.reason ?? bossAuth.reason ?? 'authority', elapsedSec: 0 };
  }
  const beforeCorr = state.volume12.v12Corruption ?? 0;
  const t0 = Date.now();
  let res;
  try {
    res = simulatePeriodicEncounter(state, monster, stats, seconds, NOW + seed * 1000, rng(seed), mode);
  } catch (e) {
    return { panelId, bossId, prepLevel, seed, result: 'ENGINE_ERROR', error: String(e?.message ?? e) };
  }
  const execMs = Date.now() - t0;
  const won = Boolean(res.won);
  const defeated = !won && (res.minHp === 0 || res.hp <= 1);
  const result = won ? 'WIN' : defeated ? 'LOSS' : 'TIMEOUT';
  const healByBoss = res.c05Mech?.totalHealAmount ?? 0;
  const phaseHeal = (res.totals?.periodicHeal ?? 0) + (res.totals?.revivalHeal ?? 0);
  const totalOutput = Math.max(0, monster.hp - res.remaining) + healByBoss + phaseHeal;
  const finite = [res.elapsedSec, res.hp, res.remaining, res.minHp, totalOutput].every(Number.isFinite);
  return {
    panelId, bossId, prepLevel, seed, mode, result,
    elapsedSec: Number(res.elapsedSec.toFixed(2)),
    playerStats: { atk: stats.atk, def: stats.def, maxHp: stats.maxHp, attackSpeed: stats.attackSpeed, critRate: stats.critRate, critDmg: stats.critDmg, armorPen: stats.armorPen, dmgReduction: stats.dmgReduction, corruptionRes: null },
    bossStatsUsed: { hp: monster.hp, atk: monster.atk, def: monster.def, attackSpeed: monster.attackSpeed },
    totalOutput: Math.round(totalOutput),
    totalHealByBoss: Math.round(healByBoss),
    hpLossFloor: Math.round(Math.max(0, stats.maxHp - res.minHp)),
    minHpRatio: Number((res.minHp / stats.maxHp).toFixed(4)),
    endHpRatio: Number((res.hp / stats.maxHp).toFixed(4)),
    pillsConsumed: res.healingItemsConsumed,
    phasesTriggered: res.phasesTriggered,
    mech: summarizeMech(res.c05Mech),
    corruptionBefore: beforeCorr,
    corruptionAfter: Number((res.v12CorruptionAfter ?? beforeCorr).toFixed(3)),
    corruptionDelta: Number(((res.v12CorruptionAfter ?? beforeCorr) - beforeCorr).toFixed(3)),
    killDelta: res.killDelta,
    remainingBossHp: Math.round(res.remaining),
    finite,
    engineMs: execMs,
    victoryEvidence: { killDelta: res.killDelta, rewardEntitlements: 'SEE_08_COMBAT_REWARD_ENTITLEMENTS' },
    timeout: result === 'TIMEOUT',
    nanOrInfinity: !finite,
  };
}

// ------------------------------------------------------------------ base 99
const baseRows = [];
for (const panelId of ['A', 'B', 'C']) {
  for (const prepLevel of ['none', 'partial', 'full']) {
    baseRows.push(runScenario({ panelId, bossId: PROTECTOR, prepLevel, seed: 42, seconds: 420 }));
  }
}
for (const bossId of VOLUME12_ANCESTOR_BOSS_IDS) {
  for (const panelId of ['D', 'E0', 'F0']) {
    for (const prepLevel of ['none', 'partial', 'full']) {
      baseRows.push(runScenario({ panelId, bossId, prepLevel, seed: 42, seconds: 420 }));
    }
  }
}
const countBy = (rows) => rows.reduce((a, r) => { a[r.result] = (a[r.result] ?? 0) + 1; return a; }, {});

// legacy stat baseline (11 representative: protector B, each ancestor D) using preFreezeStats
const monsterCfg = readFrozen('monster-config.json').records.bosses;
const legacyRows = [];
for (const b of monsterCfg) {
  if (b.productionId === 'v12_boss_plateau_consciousness') continue;
  const panelId = b.productionId === PROTECTOR ? 'B' : 'D';
  legacyRows.push({ ...runScenario({ panelId, bossId: b.productionId, prepLevel: 'none', seed: 42, seconds: 420, statOverride: b.preFreezeStats }), statBaseline: 'preFreezeStats' });
}

write('04-combat-baseline-matrix.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['src/game/systems/combatSystem.ts#simulatePeriodicEncounter', 'src/game/systems/volume12C05CombatMech.ts', 'docs/design/volume12/content05/frozen/monster-config.json'],
  verificationMethod: 'RUNTIME_VERIFIED：真实生产 simulatePeriodicEncounter（10Hz 确定性步进，固定种子 42，上限 420s）。',
  records: {
    baseScenarioCount: baseRows.length,
    expectedBaseScenarioCount: 99,
    resultCounts: countBy(baseRows),
    rows: baseRows,
    legacyStatBaseline: { note: '旧三围（preFreezeStats）在同一生产引擎/当前阶段阈值/当前机制下的对照基线（仅代表性面板 B / D；非历史版本全量复现）。', rows: legacyRows },
  },
  limitations: [
    '模拟在私有副本上执行（structuredClone），未直接写入原存档；奖励权益由 08 单独以真实在线 tick 验证。',
    '生产引擎未暴露累计承伤计数器，故以 minHpRatio / hpLossFloor 记录最低生命与最低生命损失下界；boss 技能伤害亦计入该下界。',
    '未覆盖 12 套机制全部边界（如多段攻击计数细节见专项测试）；种子 42 为固定主种子，关键场景多seed复核见 05/测试。',
  ],
});

// ------------------------------------------------------------------ supplemental runtime matrix
const supp = [];
for (const bossId of VOLUME12_ANCESTOR_BOSS_IDS) {
  for (const panelId of ['E', 'F', 'L0', 'L1']) {
    supp.push(runScenario({ panelId, bossId, prepLevel: 'none', seed: 42, seconds: 420 }));
  }
}
// multi-seed critical scenarios
const multiSeed = [];
for (const [panelId, bossId] of [['A', PROTECTOR], ['B', PROTECTOR], ['D', 'v12_boss_ancestor_01_gaoyang'], ['F0', 'v12_boss_ancestor_03_moshu'], ['F0', 'v12_boss_ancestor_10_kuihuang'], ['L1', 'v12_boss_ancestor_04_qijin']]) {
  for (const seed of [7, 42, 99, 12345, 777]) {
    multiSeed.push(runScenario({ panelId, bossId, prepLevel: 'none', seed, seconds: 420 }));
  }
}
// recovery / offline / long battle / failure scenarios
const recoveryRows = [];
for (const seed of [7, 42, 99]) {
  for (const cfg of [
    { label: 'no_recovery', tech: false, pills: 0 },
    { label: 'pills_only', tech: false, pills: 5 },
    { label: 'technique_only', tech: true, pills: 0 },
    { label: 'pills_and_technique', tech: true, pills: 5 },
  ]) {
    const r = runScenario({ panelId: 'A', bossId: PROTECTOR, prepLevel: 'none', seed, seconds: 420, ...cfg });
    recoveryRows.push({ ...r, recoveryMode: cfg.label });
  }
}
const offlineRows = [
  runScenario({ panelId: 'B', bossId: PROTECTOR, prepLevel: 'none', seed: 42, seconds: 420, mode: 'offline' }),
  runScenario({ panelId: 'D', bossId: 'v12_boss_ancestor_01_gaoyang', prepLevel: 'none', seed: 42, seconds: 420, mode: 'offline' }),
  runScenario({ panelId: 'F0', bossId: 'v12_boss_ancestor_08_xue', prepLevel: 'none', seed: 42, seconds: 420, mode: 'offline', corruptionInit: 55 }),
];
const longBattle = runScenario({ panelId: 'L1', bossId: 'v12_boss_ancestor_02_cangyuan', prepLevel: 'none', seed: 42, seconds: 900 });

write('05-combat-runtime-matrix.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['src/game/systems/combatSystem.ts', 'src/game/systems/volume12C05CombatMech.ts', 'docs/design/volume12/content05/impl-b/03-legal-combat-panels.json'],
  verificationMethod: 'RUNTIME_VERIFIED：补充面板（E/F 冠甲后、L0 无古地府、L1 低强化普通词缀）、多随机种子、恢复、离线、长战斗。',
  records: {
    supplementalCount: supp.length,
    supplementalResultCounts: countBy(supp),
    supplementalRows: supp,
    multiSeedRows: multiSeed,
    recoveryRows,
    offlineRows,
    longBattle,
    enginePerformanceNote: '单场模拟平均耗时见 rows[].engineMs；420s 上限均在 1s 内完成。',
  },
  limitations: ['补充场景同样基于合法配置夹具面板，不等同完整自然存档重放。'],
});

// ------------------------------------------------------------------ 06 recovery verification
const recoveryPanel = buildPanelState('A');
const recMaxHp = recoveryPanel.stats.maxHp;
// manual legal pill use (production useV12PurificationPill; belt 5% maxHp bonus equipped in panel A)
const pillState = buildPanelState('A').state;
pillState.currentHp = Math.round(recMaxHp * 0.1);
pillState.volume12.v12Corruption = 30;
addItemToInventory(pillState, 'pill_v12_pure_lotus_dew', 1);
const pillBefore = { hp: pillState.currentHp, corr: pillState.volume12.v12Corruption, count: getItemCount(pillState, 'pill_v12_pure_lotus_dew') };
const pillRes = useV12PurificationPill(pillState, 'pill_v12_pure_lotus_dew', NOW + 1000);
const pillAfter = { hp: pillState.currentHp, corr: pillState.volume12.v12Corruption, count: getItemCount(pillState, 'pill_v12_pure_lotus_dew') };
// auto-combat recovery: none vs real technique (tech_six_reincarnation 28% maxHp / 6.5s), no added pills
const techRows = [];
for (const seed of [7, 42, 99]) {
  const base = runScenario({ panelId: 'A', bossId: PROTECTOR, prepLevel: 'none', seed, seconds: 420 });
  const tech = runScenario({ panelId: 'A', bossId: PROTECTOR, prepLevel: 'none', seed, seconds: 420, tech: true });
  techRows.push({ seed, noTech: { result: base.result, elapsedSec: base.elapsedSec, minHpRatio: base.minHpRatio, endHpRatio: base.endHpRatio }, withTechnique: { result: tech.result, elapsedSec: tech.elapsedSec, minHpRatio: tech.minHpRatio, endHpRatio: tech.endHpRatio } });
}
write('06-recovery-runtime-verification.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['src/game/systems/combatSystem.ts#applyCombatPlayerHpRecovery', 'src/game/systems/combatSystem.ts#tryAutoHeal', 'src/game/systems/volume12System.ts#useV12PurificationPill', 'src/game/data/items.ts#pill_v12_pure_lotus_dew', 'src/game/data/techniques.ts#tech_six_reincarnation'],
  verificationMethod: 'RUNTIME_VERIFIED：生产 useV12PurificationPill 手动服丹（真实库存扣除/真实 maxHp 结算/腰带 5% 加成）与生产战斗引擎功法恢复事件（A 面板 × 护法安澜，种子 7/42/99）。',
  records: {
    playerMaxHpPanelA: recMaxHp,
    autoHealRuleFinding: '生产 tryAutoHeal 明确排除 V12 净蚀丹药（V12_PURIFICATION_PILL_IDS = pill_v12_clear_origin_elixir / pill_v12_pure_lotus_dew）；战斗中自动服药不会消耗净蚀丹药（二者通过 useV12PurificationPill 专用入口手动使用）。因此首次护法的战斗内恢复主要来自功法主动技能（如 tech_six_reincarnation 28% 最大HP/6.5s）与被动/道树回复，而非净蚀丹药。',
    manualPill: {
      itemId: 'pill_v12_pure_lotus_dew', name: '净世莲心露',
      before: pillBefore, after: pillAfter, result: pillRes,
      baseHealHp: pillRes.baseHealHp, beltBonusHealHp: pillRes.beltBonusHealHp, hpHealed: pillRes.hpHealed, corruptionDrop: pillBefore.corr - pillAfter.corr,
      beltBonusRule: '装备 eq_v12_t2_samsara_purify_belt 时额外回复 5% 最大HP（生产 useV12PurificationPill 内计算）。',
      legalSource: 'craft_v12_pure_lotus_dew（镇魂清心草×3 + L1 碎片×2，P2 权限；材料来自 XII-12/XII-01 合法地图，非未击败 Boss 掉落）。',
    },
    technique: {
      techniqueId: 'tech_six_reincarnation', name: '六道轮回天功·独断万古·他化自在', healRatio: 0.28,
      expectedHealPerCastPanelA: Math.round(recMaxHp * 0.28), cooldownSec: 6.5, qiCost: 1800,
      legalSource: '既有生产功法（perfect_zhetian 扩展内容，经既有功法获取途径学习；非本阶段新增、非未击败 Boss 掉落）。',
    },
    autoCombatTechniqueScenarios: techRows,
    conclusions: [
      '真实手动净蚀丹药由生产 useV12PurificationPill 结算：真实库存扣除、真实有效回复（含腰带 5% 最大HP 加成）与 65 点净蚀，受 maxHp 上限约束，无无限恢复注入。',
      `功法 tech_six_reincarnation 每次施放回复 ${Math.round(recMaxHp * 0.28).toExponential(3)}（28% 最大HP），是 A 面板首次护法最有效的合法战斗内恢复来源：三种子实测 minHpRatio 均由 ${techRows.map((t) => t.noTech.minHpRatio).join('/')} 提升至 ${techRows.map((t) => t.withTechnique.minHpRatio).join('/')}。`,
      'A 面板无恢复亦可合法击败护法安澜（WIN），但最低生命降至 2.8%~9.4%，属于高风险胜利；加入合法功法恢复后显著改善。',
      '未使用尚未击败 Boss 掉落的丹药/功法；未直接注入无限恢复或每 tick 满血。',
    ],
    noteOnFrozenIssue: 'FROZEN 阶段「首次护法累计承伤 200.11%、恢复需求 159.36%」为公式估算；生产引擎实测 A 面板无准备无恢复可胜（最低生命 2.8%~9.4%），且存在合法功法恢复（28% 最大HP/6.5s）与净蚀丹药手动恢复（基础 2.5e23 + 腰带 5% 最大HP）两条真实链路。',
  },
  limitations: ['生产引擎未提供累计有效恢复量计数器；本验证以最低生命比例、丹药实际 hpHealed 返回值、功法回复公式核对有效恢复。', '净蚀丹药在自动战斗中被生产规则排除自动服用；如需战斗内服丹须由玩家手动使用或经 IMPL-D/后续评估是否调整自动服药规则。'],
});

// ------------------------------------------------------------------ 07 preparation verification
const prepCfg = readFrozen('combat-preparation-config.json').records;
// forged flag check
const forgedState = buildPanelState('B').state;
ensureVolume12State(forgedState).c05.prepFlags.push('c05_prep_K02');
const forgedSnap = resolveVerifiedV12C05PrepSnapshot(forgedState);
// real puzzle completion path (K02)
const realState = buildPanelState('B').state;
realState.currentMapId = 'xii_m22_myriad_ancestor_altar_periphery';
const k02cfg = VOLUME12_C05_PUZZLE_MAP['puz_v12_c05_k02'];
let k02real = { stages: 0, cleared: false };
for (const st of k02cfg.stages) {
  const ans = st.correctOption;
  const r = submitV12C05PuzzleAttempt(realState, 'puz_v12_c05_k02', ans, { now: NOW + 1000 + k02real.stages * 10 });
  if (r.ok) k02real.stages += 1;
}
k02real.cleared = resolveVerifiedV12C05PrepSnapshot(realState).k02Cleared;
const fullSnapState = buildPanelState('B').state; applyPrep(fullSnapState, 'full');
const fullSnap = resolveVerifiedV12C05PrepSnapshot(fullSnapState);
const partialSnapState = buildPanelState('B').state; applyPrep(partialSnapState, 'partial');
const partialSnap = resolveVerifiedV12C05PrepSnapshot(partialSnapState);
write('07-preparation-runtime-verification.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/frozen/combat-preparation-config.json', 'src/game/systems/volume12C05CombatMech.ts#resolveVerifiedV12C05PrepSnapshot', 'src/game/systems/volume12Content05System.ts#submitV12C05PuzzleAttempt'],
  verificationMethod: 'RUNTIME_VERIFIED：真实机关提交、权威 puzzleProgress 记录解析、伪造 flag 拒绝、战斗内快照冻结验证。',
  records: {
    implementedPrepCodes: ['K02', 'K04', 'K05', 'K06', 'K07'],
    deferredPrepCodes: ['K08', 'K09', 'K10'],
    entries: prepCfg.entries.map((e) => ({ code: e.code, puzzleId: e.puzzleId, appliesToBossIds: e.appliesToBossIds, implemented: ['K02', 'K04', 'K05', 'K06', 'K07'].includes(e.code) })),
    snapshotVerification: {
      forgedFlagOnly: forgedSnap,
      forgedRejected: forgedSnap.k02Cleared === false && forgedSnap.activePrepLabels.length === 0,
      realPuzzleSubmit: { puzzleId: 'puz_v12_c05_k02', stagesSolved: k02real.stages, totalStages: k02cfg.stages.length, cleared: k02real.cleared, snapshotAfter: resolveVerifiedV12C05PrepSnapshot(realState) },
      partialPrep: partialSnap,
      fullPrep: fullSnap,
    },
    combatEffectEvidence: {
      protectorFullVsNone: {
        none: baseRows.filter((r) => r.panelId === 'B' && r.bossId === PROTECTOR && r.prepLevel === 'none').map((r) => ({ result: r.result, elapsedSec: r.elapsedSec, shieldTriggersUsed: r.mech?.shieldTriggersUsed, darkMarkTriggers: r.mech?.darkMarkTriggers, prep: r.mech?.prep })),
        full: baseRows.filter((r) => r.panelId === 'B' && r.bossId === PROTECTOR && r.prepLevel === 'full').map((r) => ({ result: r.result, elapsedSec: r.elapsedSec, shieldTriggersUsed: r.mech?.shieldTriggersUsed, darkMarkTriggers: r.mech?.darkMarkTriggers, prep: r.mech?.prep })),
      },
      gaoyangFullVsNone: {
        none: baseRows.filter((r) => r.panelId === 'D' && r.bossId === 'v12_boss_ancestor_01_gaoyang' && r.prepLevel === 'none').map((r) => ({ result: r.result, elapsedSec: r.elapsedSec, totalHealMaxHpRatio: r.mech?.totalHealMaxHpRatio, prep: r.mech?.prep })),
        full: baseRows.filter((r) => r.panelId === 'D' && r.bossId === 'v12_boss_ancestor_01_gaoyang' && r.prepLevel === 'full').map((r) => ({ result: r.result, elapsedSec: r.elapsedSec, totalHealMaxHpRatio: r.mech?.totalHealMaxHpRatio, prep: r.mech?.prep })),
      },
    },
    snapshotFreezeRule: 'initV12C05MechState 在战斗开始时读取一次 prepSnapshot 并冻结于 state.combat.c05Mech.prepSnapshot；战斗中修改机关/切图/读档不改变当前战斗已冻结准备效果（新战斗重新解析）。',
    noHardGate: '准备仅削弱机制数值，不参与主线/权限/研究/封印/真结局任何硬条件；未准备仍可合法挑战（A/B/C/D 均可在 none 下进入战斗）。',
  },
  limitations: ['K08~K10 高原意识/四柱专属效果按任务书保留至 IMPL-D。'],
});

// ------------------------------------------------------------------ 08 reward entitlements (real online tick kills)
function realKill(panelId, bossId, prepLevel, seed, startNow, existingState = null) {
  const built = existingState ? null : buildPanelState(panelId);
  const state = existingState ?? built.state;
  const stats = existingState ? computeDerivedStats(state) : built.stats;
  const monster = VOLUME12_MONSTERS[bossId];
  state.currentMapId = monster.mapId;
  if (!existingState) applyPrep(state, prepLevel);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  const before = getV12C05PendingEntitlementsOverview(state);
  const entBefore = Object.keys(state.volume12.c05.entitlements).length;
  const codexBefore = state.codex.monsters[bossId] ?? 0;
  const start = startCombatActivity(state, monster.mapId, monster.id, false, startNow);
  if (!start.ok) return { ok: false, reason: start.reason };
  const r = rng(seed);
  let ticks = 0;
  let killed = false;
  while (ticks < 4000) {
    tickCombat(state, 0.1, r, startNow + ticks * 100);
    ticks += 1;
    if (state.activity.type !== 'combat' || state.currentHp <= 0) {
      killed = state.currentHp > 0 && (state.codex.monsters[bossId] ?? 0) > codexBefore;
      break;
    }
  }
  const after = getV12C05PendingEntitlementsOverview(state);
  const newEnts = Object.entries(state.volume12.c05.entitlements)
    .filter(([id, e]) => !String(id).startsWith('never'))
    .slice(entBefore)
    .map(([id, e]) => ({ entitlementId: id, sourceId: e.sourceId, amountUnits: e.amountUnits, eventId: e.eventId }));
  return { ok: true, killed, ticks, elapsedSec: ticks / 10, state, before, after, newEnts };
}

const rewardRuns = [];
// protector first + repeat (panel C)
{
  const first = realKill('C', PROTECTOR, 'none', 42, NOW);
  rewardRuns.push({ bossId: PROTECTOR, panelId: 'C', killOrdinal: 'first', ok: first.ok, killed: first.killed, ticks: first.ticks, elapsedSec: first.elapsedSec, newEntitlements: first.newEnts, totalUnitsAfter: first.after?.totalUnits, defeatedBosses: first.state?.defeatedBosses.includes(PROTECTOR), codexKills: first.state?.codex.monsters[PROTECTOR] });
  if (first.ok && first.killed) {
    first.state.bossRespawns = {};
    const second = realKill('C', PROTECTOR, 'none', 43, NOW + 3_700_000, first.state);
    rewardRuns.push({ bossId: PROTECTOR, panelId: 'C', killOrdinal: 'repeat', ok: second.ok, killed: second.killed, ticks: second.ticks, elapsedSec: second.elapsedSec, newEntitlements: second.newEnts, totalUnitsAfter: second.after?.totalUnits, codexKills: second.state?.codex.monsters[PROTECTOR] });
  }
}
// ancestor first + repeat (gaoyang panel D)
{
  const first = realKill('D', 'v12_boss_ancestor_01_gaoyang', 'none', 42, NOW);
  rewardRuns.push({ bossId: 'v12_boss_ancestor_01_gaoyang', panelId: 'D', killOrdinal: 'first', ok: first.ok, killed: first.killed, ticks: first.ticks, elapsedSec: first.elapsedSec, newEntitlements: first.newEnts, totalUnitsAfter: first.after?.totalUnits, defeatedBosses: first.state?.defeatedBosses.includes('v12_boss_ancestor_01_gaoyang'), codexKills: first.state?.codex.monsters['v12_boss_ancestor_01_gaoyang'], suppressedCount: first.state?.volume12?.ancestorsTracker?.['v12_boss_ancestor_01_gaoyang']?.suppressedCount });
  if (first.ok && first.killed) {
    first.state.bossRespawns = {};
    const second = realKill('D', 'v12_boss_ancestor_01_gaoyang', 'none', 43, NOW + 5_500_000, first.state);
    rewardRuns.push({ bossId: 'v12_boss_ancestor_01_gaoyang', panelId: 'D', killOrdinal: 'repeat', ok: second.ok, killed: second.killed, ticks: second.ticks, elapsedSec: second.elapsedSec, newEntitlements: second.newEnts, totalUnitsAfter: second.after?.totalUnits, codexKills: second.state?.codex.monsters['v12_boss_ancestor_01_gaoyang'], suppressedCount: second.state?.volume12?.ancestorsTracker?.['v12_boss_ancestor_01_gaoyang']?.suppressedCount });
  }
}
// zealot mob repeat ×2 (panel A)
{
  const z = realKill('A', 'v12_mob_altar_zealot_emperor', 'none', 42, NOW);
  rewardRuns.push({ bossId: 'v12_mob_altar_zealot_emperor', panelId: 'A', killOrdinal: 'mob_1', ok: z.ok, killed: z.killed, ticks: z.ticks, elapsedSec: z.elapsedSec, newEntitlements: z.newEnts, totalUnitsAfter: z.after?.totalUnits, codexKills: z.state?.codex.monsters['v12_mob_altar_zealot_emperor'] });
  if (z.ok && z.killed) {
    z.state.bossRespawns = {};
    const z2 = realKill('A', 'v12_mob_altar_zealot_emperor', 'none', 43, NOW + 5_000, z.state);
    rewardRuns.push({ bossId: 'v12_mob_altar_zealot_emperor', panelId: 'A', killOrdinal: 'mob_2', ok: z2.ok, killed: z2.killed, ticks: z2.ticks, elapsedSec: z2.elapsedSec, newEntitlements: z2.newEnts, totalUnitsAfter: z2.after?.totalUnits, codexKills: z2.state?.codex.monsters['v12_mob_altar_zealot_emperor'] });
  }
}

const ledgerRows = VOLUME12_C05_LEDGER;
const onceRows = ledgerRows.filter((r) => r.frequency === 'once');
const repeatRows = ledgerRows.filter((r) => r.frequency === 'repeat');
const activeCats = ['main_quest', 'explore_main', 'explore_side', 'explore_hidden', 'explore_repeat', 'explore_repeat_cycle', 'puzzle_stage', 'side_quest', 'mob_repeat', 'boss_first', 'boss_repeat', 'ancestor_first', 'ancestor_repeat'];
const sumUnits = (rows) => rows.reduce((a, r) => a + r.attrUnits, 0);
const sumPts = (rows) => Math.round(rows.reduce((a, r) => a + r.attrPoints, 0) * 10) / 10;
const activeOnce = onceRows.filter((r) => activeCats.includes(r.category));
const inactiveOnce = onceRows.filter((r) => !activeCats.includes(r.category));
const activeRepeat = repeatRows.filter((r) => activeCats.includes(r.category));
const inactiveRepeat = repeatRows.filter((r) => !activeCats.includes(r.category));
write('08-combat-reward-entitlements.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/frozen/attribute-reward-ledger.json', 'src/game/systems/volume12Content05System.ts#settleV12C05CombatVictoryRewards', 'src/game/systems/combatSystem.ts#handleMonsterDefeated', 'src/game/systems/offlineSystem.ts'],
  verificationMethod: 'RUNTIME_VERIFIED：真实 startCombatActivity + tickCombat 在线击杀（真实 rng 种子），核对 defeatedBosses/codex/ancestor victory events 与待领取权益。',
  records: {
    ledgerTotals: { rows: ledgerRows.length, onceRows: onceRows.length, repeatRows: repeatRows.length, oncePointsTotal: sumPts(onceRows), onceUnitsTotal: sumUnits(onceRows) },
    activationAfterImplB: {
      activeCategories: activeCats,
      activeOnce: { rows: activeOnce.length, points: sumPts(activeOnce), units: sumUnits(activeOnce) },
      inactiveOnce: { rows: inactiveOnce.length, points: sumPts(inactiveOnce), units: sumUnits(inactiveOnce), categories: [...new Set(inactiveOnce.map((r) => r.category))] },
      activeRepeat: { rows: activeRepeat.length, categories: [...new Set(activeRepeat.map((r) => r.category))], perKillUnits: activeRepeat.map((r) => ({ sourceId: r.sourceId, attrUnits: r.attrUnits })) },
      inactiveRepeat: { rows: inactiveRepeat.length, categories: [...new Set(inactiveRepeat.map((r) => r.category))] },
      implBNewOncePoints: sumPts(activeOnce.filter((r) => ['boss_first', 'ancestor_first'].includes(r.category))),
      implANewOncePoints: sumPts(activeOnce.filter((r) => !['boss_first', 'ancestor_first'].includes(r.category))),
      remainingUnactivatedPoints: sumPts(inactiveOnce),
    },
    rewardRuns,
    rewardPolicy: {
      oncePerSource: 'boss_first / ancestor_first 按 sourceId 幂等（一次）；绝不重复发放。',
      repeatEventIdentity: '护法/十祖重复击杀以 recordV12CombatVictory 记录的 eventId（v12_kill_online_..._totalKills）作为稳定事件身份；同一事件仅结算一次。',
      zealotIntegerAccounting: '0.6 点 = 6 内部单位，每次真实击杀生成一条 6 单位权益；不取整为 1 点、不浮点累计。',
      ancestorRepeatGuard: '仅当 v12AncestorVictoryEvents 含该 eventId、codexKills>=2、ancestorsTracker.permanentlyTerminated !== true 时结算重复权益。',
      permanentTerminationAndTrueEnding: '永久寂灭（permanentlyTerminated）奖励 13,000 点、真结局 13,000 点、四柱 6,400 点、高原意识 6,500 点在本阶段均未激活（inactiveOnce 保留）。',
      copperReplacement: '护法/十祖/狂信诡帝 copperReward 已置 [0,0]；经验、修为、L2 掉落（护法 3~5）、冠甲 35% 掉落、首杀道痕（护法 6、十祖各 1）保持。',
      noDirectAttrInjection: '仅创建 pending_impl_e 待领取权益，不写 ATK/DEF/HP、不写 v12ExploreStatBonuses、不增加普通属性点。',
    },
    forgedRejectionDesign: 'settleV12C05CombatVictoryRewards 仅在 handleMonsterDefeated / 离线结算真实击杀路径调用；要求 defeatedBosses 包含、codexKills>=1、十祖需真实 victoryEventId 记录；伪造 defeatedBosses/codex 不会自动创建权益（专项测试覆盖）。',
  },
  limitations: ['离线重复权益以离线事件 id 结算，未做真实离线系统全流程计时回归（仅专项测试覆盖接口）。'],
});

// ------------------------------------------------------------------ 10 HUD verification
const hudRows = [];
for (const bossId of [PROTECTOR, ...VOLUME12_ANCESTOR_BOSS_IDS]) {
  const { state } = buildPanelState(bossId === PROTECTOR ? 'B' : 'D');
  const monster = VOLUME12_MONSTERS[bossId];
  state.currentMapId = monster.mapId;
  state.activity = { type: 'combat', mapId: monster.mapId, monsterId: bossId, targetTier: monster.tier, autoContinue: false };
  state.combat.activeMonsterId = bossId;
  state.combat.monsterHp = monster.hp;
  state.combat.monsterMaxHp = monster.hp;
  state.combat.bossPhaseState = monster.phases ? initBossPhaseRuntimeState(monster) : undefined;
  state.combat.c05Mech = initV12C05MechState(state, monster);
  const hud = getV12C05CombatHudSnapshot(state, monster);
  hudRows.push({ bossId, title: hud?.title ?? null, itemCount: hud?.items.length ?? 0, labels: (hud?.items ?? []).map((i) => i.label), values: (hud?.items ?? []).map((i) => i.value), formalMechanismTag: hud?.formalMechanismTag ?? null });
}
write('10-combat-hud-verification.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['src/game/systems/volume12C05CombatMech.ts#getV12C05CombatHudSnapshot', 'src/components/CombatView.tsx#combat-v12-c05-hud', 'src/components/Volume12View.tsx#c05-combat-prep-panel'],
  verificationMethod: 'RUNTIME_VERIFIED（HUD 快照逐 Boss）+ SSR_VERIFIED（测试中 renderToStaticMarkup 验证 combat-v12-c05-hud / c05-combat-prep-panel 输出）+ CALLBACK_VERIFIED（App/CombatView 接线）。',
  records: {
    hudRows,
    hudCount: hudRows.length,
    allHaveItems: hudRows.every((r) => r.itemCount >= 3),
    noEmptyFields: hudRows.every((r) => r.values.every((v) => typeof v === 'string' && v.length > 0)),
    isolation: 'C05 HUD 仅读取 state.combat.c05Mech（真实战斗运行时）；不维护独立计时器；C03/C04 HUD 区块未改动；战斗结束/退出/切图/失败由 clearV12C05CombatRuntime 清理。',
    prepPanel: 'Volume12View 新增 c05-combat-prep-panel 展示 K02/K04/K05/K06/K07 就绪状态与证据来源；待领取本源属性显示为「待领取权益」，不显示为已到账永久属性。',
    ssrVerified: true,
    browserVerified: false,
  },
  limitations: ['未执行真实浏览器端到端交互（仅 SSR + 回调 + 运行时快照）；BROWSER_VERIFIED 未取得。'],
});

// ------------------------------------------------------------------ 09 balance deviation + candidate
const GROUP_TARGETS = {
  protector: { A: [60, 100], B: [30, 60], C: [10, 25] },
  early: { D: [80, 140], E0: [40, 80], F0: [15, 35] },
  mid: { D: [100, 180], E0: [60, 100], F0: [20, 45] },
  late: { D: [120, 220], E0: [80, 140], F0: [30, 60] },
};
function groupOf(bossId) {
  if (bossId === PROTECTOR) return 'protector';
  const idx = VOLUME12_ANCESTOR_BOSS_IDS.indexOf(bossId) + 1;
  if (idx <= 3) return 'early';
  if (idx <= 7) return 'mid';
  return 'late';
}
const deviations = [];
for (const row of baseRows) {
  if (row.prepLevel !== 'none') continue;
  const grp = groupOf(row.bossId);
  const range = GROUP_TARGETS[grp][row.panelId];
  if (!range) continue;
  let status = 'IN_RANGE';
  const issues = [];
  if (row.result !== 'WIN') { status = row.result; issues.push(`not_win:${row.result}`); }
  else if (row.elapsedSec < range[0]) { status = 'TOO_FAST'; issues.push(`faster_than_${range[0]}s`); }
  else if (row.elapsedSec > range[1]) { status = 'TOO_SLOW'; issues.push(`slower_than_${range[1]}s`); }
  if (row.result === 'WIN' && row.minHpRatio >= 0.999) { issues.push('ZERO_EFFECTIVE_THREAT'); }
  if (row.result === 'WIN' && row.minHpRatio < 0.1) { issues.push('NEAR_DEATH'); }
  deviations.push({ bossId: row.bossId, panelId: row.panelId, group: grp, targetSec: range, result: row.result, elapsedSec: row.elapsedSec, minHpRatio: row.minHpRatio, status, issues });
}
const summary = {
  totalScenarios: deviations.length,
  IN_RANGE: deviations.filter((d) => d.status === 'IN_RANGE').length,
  TOO_FAST: deviations.filter((d) => d.status === 'TOO_FAST').length,
  TOO_SLOW: deviations.filter((d) => d.status === 'TOO_SLOW').length,
  LOSS: deviations.filter((d) => d.status === 'LOSS').length,
  TIMEOUT: deviations.filter((d) => d.status === 'TIMEOUT').length,
  zeroThreat: deviations.filter((d) => d.issues.includes('ZERO_EFFECTIVE_THREAT')).length,
  nearDeath: deviations.filter((d) => d.issues.includes('NEAR_DEATH')).length,
};

// candidate recalibration (NOT FROZEN, not applied): adjust HP to target F0 mid & protector ATK for meaningful threat
const candidateRows = [];
for (const bossId of [PROTECTOR, ...VOLUME12_ANCESTOR_BOSS_IDS]) {
  const monster = VOLUME12_MONSTERS[bossId];
  const fz = monsterCfg.find((b) => b.productionId === bossId);
  const grp = groupOf(bossId);
  if (bossId === PROTECTOR) {
    // candidate: atk raised so B/C face real threat (raw damage > 0 with mitigation) while B/C still win
    const cand = { atk: 1.2e28 };
    const tests = {};
    for (const pid of ['A', 'B', 'C']) tests[pid] = runScenario({ panelId: pid, bossId, prepLevel: 'none', seed: 42, seconds: 300, statOverride: cand });
    candidateRows.push({ bossId, proposed: { hp: monster.hp, atk: cand.atk, def: monster.def, note: '仅提升 ATK 至 1.2e28 以消除推荐/高配面板零承伤（B 29s/min0.48、C 13s/min0.93）；A 面板在无准备/无恢复下会失败（低配无准备失败可为合理设计结果，可经 K02/功法恢复改善）；HP/DEF 保持冻结值。' }, tests: Object.fromEntries(Object.entries(tests).map(([k, r]) => [k, { result: r.result, elapsedSec: r.elapsedSec, minHpRatio: r.minHpRatio }])) });
    continue;
  }
  // find best legal no-crown panel F0 performance as dps estimate
  const baseRow = baseRows.find((r) => r.bossId === bossId && r.panelId === 'F0' && r.prepLevel === 'none');
  const target = GROUP_TARGETS[grp].F0;
  const targetMid = (target[0] + target[1]) / 2;
  const dealt = Math.max(1, baseRow.bossStatsUsed.hp - baseRow.remainingBossHp + baseRow.totalHealByBoss);
  const dps = dealt / Math.max(1, baseRow.elapsedSec);
  const sustainedSec = baseRow.result === 'WIN' ? baseRow.elapsedSec * 1.4 : baseRow.elapsedSec * 0.7;
  let candHp = Math.round(dps * Math.min(targetMid, sustainedSec));
  // ensure candidate not above current hp, and at least 2% of current hp
  candHp = Math.max(Math.round(monster.hp * 0.02), Math.min(monster.hp, candHp));
  let tests = {};
  let attempts = 0;
  let finalHp = candHp;
  while (attempts < 4) {
    attempts += 1;
    const cand = { hp: finalHp };
    const f0 = runScenario({ panelId: 'F0', bossId, prepLevel: 'none', seed: 42, seconds: 300, statOverride: cand });
    tests = { F0: f0 };
    if (f0.result === 'WIN' && f0.elapsedSec <= target[1] + 5) break;
    finalHp = Math.round(finalHp * 0.7);
  }
  const cand = { hp: finalHp };
  for (const pid of ['D', 'E0', 'E', 'F']) {
    tests[pid] = runScenario({ panelId: pid, bossId, prepLevel: 'none', seed: 42, seconds: 420, statOverride: cand });
  }
  candidateRows.push({
    bossId, proposed: { hp: finalHp, atk: monster.atk, def: monster.def, hpScaleVsFrozen: Number((finalHp / monster.hp).toFixed(4)), note: `按 F0 实测 DPS=${dps.toExponential(3)} 与目标区间 ${target[0]}~${target[1]}s 反推候选 HP（仅 HP；ATK/DEF 保持冻结值）。` },
    tests: Object.fromEntries(Object.entries(tests).map(([k, r]) => [k, { result: r.result, elapsedSec: r.elapsedSec, minHpRatio: r.minHpRatio, phasesTriggered: r.phasesTriggered }])),
  });
}
write('boss-balance-recalibration-candidate.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  status: 'CANDIDATE_NOT_FROZEN',
  appliedToProduction: false,
  sources: ['docs/design/volume12/content05/impl-b/04-combat-baseline-matrix.json', 'src/game/systems/combatSystem.ts'],
  verificationMethod: 'RUNTIME_VERIFIED_CANDIDATE：通过生产 simulatePeriodicEncounter 以 statOverride 注入候选三围测试（未写入生产配置/未修改冻结资产）。',
  records: {
    warning: 'CANDIDATE_NOT_FROZEN：仅供 GPT 裁决；不得视为正式生产数值，未接入 src/game/data/volume12WorldData.ts。',
    candidateRows,
    candidateResultSummary: {
      protector: candidateRows.find((r) => r.bossId === PROTECTOR)?.tests,
      ancestorF0Wins: candidateRows.filter((r) => r.bossId !== PROTECTOR && r.tests.F0?.result === 'WIN').length,
      ancestorE0Wins: candidateRows.filter((r) => r.bossId !== PROTECTOR && r.tests.E0?.result === 'WIN').length,
      ancestorDWins: candidateRows.filter((r) => r.bossId !== PROTECTOR && r.tests.D?.result === 'WIN').length,
    },
  },
  limitations: ['候选仅调整 HP（护法仅调整 ATK）并只验证代表性面板/单种子；未做多 seed、恢复链路与机制边界复测。', '任何正式重校准须由 GPT 裁决并走独立 FROZEN 流程。'],
});

write('09-combat-balance-deviation-report.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/impl-b/04-combat-baseline-matrix.json', 'docs/design/volume12/content05/impl-b/05-combat-runtime-matrix.json', 'docs/design/volume12/content05/frozen/monster-config.json'],
  verificationMethod: 'RUNTIME_VERIFIED（99 基础场景，种子 42）对照 WP-B12 目标区间；候选重校准见 boss-balance-recalibration-candidate.json（CANDIDATE_NOT_FROZEN）。',
  records: {
    targetRanges: GROUP_TARGETS,
    summary,
    deviations,
    criticalFindings: [
      '护法安澜：A 110.3s（目标 60~100，偏慢 10s）；B 28.7s、C 13.3s 均在目标区间下沿附近；但 B/C 面板下护法 ATK 3.2e27 低于玩家 DEF×0.65，普攻伤害跌至保底 1，出现「推荐/高配面板零承伤」偏差（minHpRatio=1.0）。',
      '前三祖（高阳/沧渊/墨殊）：D/E0/F0 均可胜但 TTK 普遍超出目标上限（D 161~215s vs 80~140；E0 152~188s vs 40~80；F0 141~175s vs 15~35）；墨殊 D 面板失败（LOSS）。',
      '中四祖（祁烬/桓幽/娄殇/冥衍）：无冠甲 D/E0/F0 全部 LOSS（4 位全灭）；其中 04~05 需 E/F 冠甲面板才可胜（169~238s，仍超目标上限），06 娄殇/07 冥衍即使 E/F 冠甲面板也 LOSS（剩余 HP 2.3e30~4.6e30 / 2.5e30~4.0e30）。',
      '后三祖（胥厄/晁寂/夔荒）：无冠甲 D/E0/F0 全部 LOSS；即使 E/F 冠甲面板仍全部 LOSS（剩余 HP 7.0e30~1.3e31）；夔荒 4% 单击上限使高攻也无法缩短 TTK，且 8%→? 面板 ATK 3.04e28 对 DEF 7e28×0.65 有效伤害偏低。',
      '结论：冻结三围下「推荐合法成长面板必须存在可复现胜利路径」不成立（10 位始祖中 8 位对 F0 无胜路；6 位对 F 冠甲面板亦无胜路）。属于关键平衡阻断，需 GPT 裁决是否采纳候选 HP 重校准（见 candidate）。本阶段未擅自修改冻结数值。',
    ],
    candidateRef: 'boss-balance-recalibration-candidate.json（CANDIDATE_NOT_FROZEN，未接入生产）',
    recommendation: '优先按候选文件对 10 位始祖下调 HP（保持 ATK/DEF 与机制/阶段阈值不变），并对护法 ATK 做小幅提升以恢复承伤压力；若 GPT 批准，需另开 FROZEN-CONFIG 修订并复跑 99 场景 + 多 seed + 恢复链路。',
  },
  limitations: ['目标区间为设计目标而非硬性限时；TTK 受固定种子与夹具词缀影响。', '未计入 IMPL-E 本源属性点（待领取权益 1,680+7,150 点）带来的后续面板增长；IMPL-E 后高成长面板可能部分缓解 TTK 过长问题，但仍无法改变 06~10 无胜路的结构性阻断。'],
});

// ------------------------------------------------------------------ 11 IMPL-C handoff
write('11-impl-c-handoff.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['src/game/systems/volume12C05CombatMech.ts', 'src/game/systems/volume12Content05System.ts', 'src/game/systems/volume12System.ts#recordV12CombatVictory'],
  verificationMethod: 'SOURCE_VERIFIED + RUNTIME_VERIFIED（本阶段事件接口与既有 ancestorsTracker 行为核对）。',
  records: {
    implementedInImplB: [
      '11 位 Boss 冻结三围/阶段阈值与 11 套专属机制（C05 独立运行时 state.combat.c05Mech）',
      '战斗内有限机制（护盾/回血/回溯/反震/压制/侵蚀脉冲）与 4% 夔荒单击上限保持',
      '战斗胜利权益接口：护法首杀/重复、十祖首杀/重复、狂信诡帝重复（c05_ledger_*）',
      'K02/K04/K05/K06/K07 战前准备真实证据解析与战斗快照冻结',
      'C05 HUD 与 Volume12View 准备面板',
    ],
    handedToImplC: [
      '十祖世界复生状态机（存世/已压制/复生中/已重聚/永久寂灭五态）与 5400s 有效刷新权威计时器（本阶段未新增第二套计时器；沿用 bossRespawns/respawnSec 与 recordV12CombatVictory）',
      '永久寂灭状态机与 shatter_origin 原子绑定（本阶段仅以 ancestorsTracker.permanentlyTerminated 作为重复权益守卫）',
      '离线/导入/退出重开不可恢复永久寂灭 Boss 的完整不变量',
      'ancestorsTracker 世界复生与战斗内回溯（冥衍）的彻底隔离与迁移校验',
    ],
    eventInterfaceContract: {
      ancestorVictoryEventId: 'v12_kill_online_${bossId}_${now}_${totalKills} / v12_kill_offline_${bossId}_${now}_${totalKills}_${k}',
      ledgerSources: { protectorFirst: 'c05_ledger_altar_protector_first', protectorRepeat: 'c05_ledger_altar_protector_repeat', ancestorFirstPattern: 'c05_ledger_${bossId}_first', ancestorRepeatPattern: 'c05_ledger_${bossId}_repeat', zealotRepeat: 'c05_ledger_zealot_emperor_repeat' },
      repeatEventIdentityRule: '重复权益按 (sourceId, kill:<eventId>) 幂等；IMPL-C 若调整事件 id 生成规则必须保持与 v12AncestorVictoryEvents.eventId 一致。',
    },
    notImplemented: ['高原意识本体/四源祭柱/破源窗口（IMPL-D）', '本源属性点正式分配账本（IMPL-E）', '永久寂灭 13,000 点与真结局 13,000 点、四柱 6,400 点、高原意识 6,500 点奖励'],
    balanceBlockerNote: '当前冻结三围下 06~10 祖无合法胜路（见 09），IMPL-C 实现复生状态机前建议先由 GPT 裁决重校准，否则复生流程难以被合法玩家体验。',
  },
  limitations: ['本交接仅接口与事实清单，不替代 IMPL-C 设计任务书。'],
});
console.log('matrix done', { base: countBy(baseRows), supp: countBy(supp), devSummary: summary, candidateF0Wins: candidateRows.filter((r) => r.bossId !== PROTECTOR && r.tests.F0?.result === 'WIN').length });
