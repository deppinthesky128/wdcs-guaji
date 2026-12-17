// Build the 15 machine-readable audit assets for Stage XII-CONTENT-05-AUDIT-01
// from raw extraction + runtime outputs. Read-only w.r.t. production assets.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RAW = path.join(ROOT, 'docs/design/volume12/content05/baseline/_raw');
const OUT = path.join(ROOT, 'docs/design/volume12/content05/baseline');
const SHA = '8c6f3dbfb2fce7630e9c4d106bd7858893512bbb';
const TREE = '51745dab7679e53eb378de5859c368b8aab82d5d';
const NOW = '2026-12-17T19:40:00+08:00';

const rd = (n) => JSON.parse(fs.readFileSync(path.join(RAW, n), 'utf8'));
const mapsRaw = rd('maps.json');
const monRaw = rd('monsters_altar_full.json');
const daoRaw = rd('dao_trace_sources.json');
const researchRaw = rd('research.json');
const achTitles = rd('achievements_titles.json');
const panelsRaw = rd('player_growth_panels_raw.json');
const combatRaw = rd('combat_baseline_raw.json');

const S = (file, symbols, lines, note) => ({ file: `src/game/${file}`, symbols, lines: lines ?? null, note: note ?? null });
const env = (sources, verificationMethod, records, limitations) => ({
  schemaVersion: '1.0',
  stage: 'Stage XII-CONTENT-05-AUDIT-01',
  productionCommit: SHA,
  productionTree: TREE,
  generatedAt: NOW,
  sources,
  verificationMethod,
  records,
  limitations: limitations ?? [],
});
const write = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1) + '\n');

const ALTAR_IDS = ['xii_m22_myriad_ancestor_altar_periphery', 'xii_m23_ten_ancestor_oblivion_hall', 'xii_m24_primordial_ultimate_altar'];
const ANCESTOR_IDS = Object.keys(monRaw.monsters).filter((k) => k.startsWith('v12_boss_ancestor_') && !k.includes('remnant'));

// ---------------------------------------------------------------- 01 map inventory
const mapRatings = {
  xii_m22_myriad_ancestor_altar_periphery: { rating: 'C', rationale: '基础玩法存在：1 个调查节点 + 1 名主线 Boss（护法安澜，无独立阶段配置）+ 1 种普通怪。无支线、无机关、无隐藏事件、无重复采集节点。' },
  xii_m23_ten_ancestor_oblivion_hall: { rating: 'C', rationale: '基础玩法存在：10 位始祖本体（均带通用三阶段 phases/skills）轮战 + 1 个调查节点；但无独立始祖机制代码、无支线/机关/隐藏/重复内容，内容密度严重不足。' },
  xii_m24_primordial_ultimate_altar: { rating: 'B', rationale: '完整可玩但内容深度不足：真实存在终局独立战斗态、破源窗口、4 枚本源节点、高原意识本体（4 阶段）、双结局与铜棺前置闭环；但探索面仅 1 个节点，无支线/机关/隐藏/重复内容。' },
};
const mapRecords = ALTAR_IDS.map((mid) => {
  const row = mapsRaw[mid];
  const m = row.map;
  const mapDao = daoRaw.altarSources.filter((s) => s.mapId === mid);
  return {
    mapId: mid,
    name: m.name,
    mapCode: m.v12MapCode,
    description: m.description,
    flavorText: m.flavorText,
    type: m.type,
    zoneType: m.zoneType,
    stage: m.stage,
    dangerLevel: m.dangerLevel,
    recommendedRealmIndex: m.recommendedRealmIndex,
    recommendedPower: m.recommendedPower,
    regionGroup: m.regionGroup,
    regionOrder: m.regionOrder,
    v12MapRole: m.v12MapRole,
    v12AllowFreeReturn: m.v12AllowFreeReturn,
    enterCondition: { prereqMapIds: m.prereqMapIds, unlockCondition: m.unlockCondition, minAuthority: mid.includes('m22') ? 'P7' : mid.includes('m23') ? 'P8' : 'P9' },
    returnCondition: 'v12AllowFreeReturn=true（XII-22 可自由进出；XII-24 独立终局战斗态需通过 retreatAltarFinalBattle 撤回 XII-22）。',
    corruptionRatePerMin: m.v12CorruptionRatePerMin,
    environmentalEffects: { v12CorruptionRatePerMin: m.v12CorruptionRatePerMin, v12CorruptionEnvMult: m.v12CorruptionEnvMult, specialRuleSummary: m.specialRuleSummary, specialResources: m.specialResources },
    nodes: row.nodes,
    monsters: row.monsters,
    quests: row.quests,
    puzzles: row.puzzles,
    gathering: row.gather,
    daoTraceSources: mapDao.map((s) => ({ id: s.id, amount: s.amount, triggerType: s.triggerType, triggerTargetId: s.triggerTargetId, label: s.label })),
    daoTracePointsTotal: mapDao.reduce((a, s) => a + s.amount, 0),
    uiEntry: { component: 'src/components/Volume12View.tsx', note: 'Volume12View 通过 getV12EndgameOverview(state) 渲染十祖状态格、终局触发资格、破源窗口、节点血条与双结局按钮；App.tsx 接线 onTriggerAltarBattle / onAttackAltarNode / onReopenAltarWindow / onRetreatAltarBattle / onResolveEnding。' },
    runtimeState: {
      registered: true,
      wiredToRuntime: true,
      activatedInBuild: true,
      playable: true,
      configPresentButNotReadByRuntime: ['specialResources(纯展示)', 'flavorText/regionTheme(纯展示)'],
    },
    contentDensityRating: mapRatings[mid].rating,
    ratingRationale: mapRatings[mid].rationale,
  };
});

write('01-map-production-inventory.json', env(
  [
    S('data/volume12WorldData.ts', ['VOLUME12_MAPS', 'VOLUME12_NODES', 'VOLUME12_QUESTS', 'VOLUME12_MONSTERS', 'VOLUME12_DARK_ALTAR_MAP_IDS', 'VOLUME12_MAP_MIN_AUTHORITY'], 'maps 1526-1620; nodes 4936-4963; quests 5474-5539; mapMinAuthority 6305-6333'),
    S('systems/volume12System.ts', ['checkV12OperationAuthority', 'getV12EndgameOverview'], '5852; 11751'),
    S('components/Volume12View.tsx', ['getV12EndgameOverview usage'], '166-167; 2694-2985'),
    S('App.tsx', ['onTriggerAltarBattle','onAttackAltarNode','onReopenAltarWindow','onRetreatAltarBattle','onResolveEnding'], '4534-4567; 4627-4650; 5083-5090'),
  ],
  'CONFIG_VERIFIED + RUNTIME_VERIFIED(入口函数实际调用)',
  {
    summary: {
      mapCount: 3,
      totalNodes: 3,
      totalQuests: 3,
      totalBossMonsters: 12,
      totalNormalMonsters: 1,
      totalPuzzles: 0,
      totalGathering: 0,
      totalDaoTracePoints: 34,
      ratings: { A: 0, B: 1, C: 2, D: 0 },
    },
    maps: mapRecords,
  },
  [
    'XII-22/23/24 的探索节点各仅 1 个；无支线、无机关、无隐藏事件、无重复节点（CONTENT-05 计划内待建）。',
    '主线任务 q_v12_ch7_01/02/03 已在 VOLUME12_QUESTS 注册，但未纳入 CONTENT-03/04 的章节式显性目标追踪快照，仅走通用 questSystem 进度。',
  ],
));

// ---------------------------------------------------------------- 02 ancestor inventory
const ancestorRecords = ANCESTOR_IDS.map((id) => {
  const m = monRaw.monsters[id];
  return {
    productionId: id,
    name: m.name,
    title: m.title,
    level: m.level,
    hp: m.hp,
    atk: m.atk,
    def: m.def,
    attackSpeed: m.attackSpeed,
    hitRate: m.hitRate,
    dodgeRate: m.dodgeRate,
    ignoreDefRate: m.ignoreDefRate,
    ignoreDodgeRate: m.ignoreDodgeRate,
    critDmgReduction: m.critDmgReduction,
    otherCombatStats: { element: m.element, v11HardMaxHitPct: m.v11HardMaxHitPct ?? null, excludeFromBossCategory: m.excludeFromBossCategory, v12BossCategory: m.v12BossCategory, bossRealmLabel: m.bossRealmLabel },
    xpReward: m.xpReward,
    cultivationReward: m.cultivationReward,
    copperRewardRange: m.copperReward,
    drops: m.drops,
    baseRespawnSec: m.respawnSec,
    effectiveRespawnSec: 5400,
    monsterTier: m.tier,
    mapId: m.mapId,
    legalChallengeCondition: { minAuthorityBoss: 'P8', minAuthorityMap: 'P8', mapEntry: 'XII-23 解锁需完成 q_v12_ch7_01 且 P8', additional: '无 def prerequisite / requiredPlotFlags；不校验 ancestorsTracker 是否已击败。' },
    phasesConfig: m.phases,
    v12MechanismTag: m.v12MechanismTag,
    mechanismReadAtRuntime: {
      phases: 'src/game/systems/bossPhaseEngine.ts (isMultiPhaseMonster L44; applyDamageWithPhaseLocks L218-260; skills L304-320) — 通用阶段锁血/护盾/无敌/回血/技能读取。',
      v12MechanismTag: '仅作为展示/描述文本；无任何系统按祖先 ID 读取该字段驱动独立机制（combatSystem/volume12System 无 ancestors 分支）。',
      hardHitCap: m.v11HardMaxHitPct ? 'v11CombatBalance.applyV11HardMaxHitCap 读取 v11HardMaxHitPct（仅 kuihuang 配置 0.04）。' : null,
      independentMechanismBranch: false,
    },
    revivalRule: '击杀后按通用 Boss 刷新：getEffectiveRespawnSec(3600) = 5400s；ancestorsTracker.revivalObservedCount 在每次经 recordV12CombatVictory 认证击杀后 +1（上限 suppressedCount）。无独立「高原复生」状态机/复生计时/复生产生机制。',
    permanentKillRule: '仅当 isV12TrueAncestorTerminationEvidenceValid(state) 为真（需 flag_v12_altar_origin_shattered + altarFinalBattle.ancestorsTerminated + 10 祖/高原意识全部 defeated + 4 节点全毁 + 研究布尔）；该布尔在 resolveVolume12Ending(shatter_origin) 时统一置 true。',
    targetOrder: 10,
    questLinks: id === 'v12_boss_ancestor_01_gaoyang' || id === 'v12_boss_ancestor_10_kuihuang' ? ['q_v12_ch7_02_ten_ancestors'] : [],
    daoReward: { sourceId: 'dao_boss_anc_' + id.slice(-2), amount: 1, type: '首压（一次性）' },
    authorityLinks: ['VOLUME12_BOSS_MIN_AUTHORITY = P8', 'VOLUME12_MAP_MIN_AUTHORITY[XII-23] = P8', 'C11 / readyForAltarTrigger 要求 verifiedSuppressedAncestors >= 10'],
    ledgerLinks: ['v12.ancestorsTracker[id] = {suppressedCount, revivalObservedCount, permanentlyTerminated}', 'state.v12AncestorVictoryEvents[] (eventId/ancestorId/source/timestamp)'],
    hudDisplay: 'Volume12View.tsx 2694-2724 十祖状态格：显示「待迎战 / 已压制 N 次 / 已压制 N 次 · 复生 M 次 / 已彻底寂灭」。',
    onlineOffline: '在线/离线击杀均可经 combatFrame → recordV12CombatVictory 记录（无 online-only 限制）；复生计数来自 codexKills 与事件数量。',
    judgment: {
      onlyBaseStats: false,
      hasIndependentCombatMechanism: false,
      hasSharedPhaseMechanism: true,
      hasConfigNotReadByRuntime: ['v12MechanismTag（文本）', 'drops 为空（掉落缺失为内容缺口）'],
      hasLegacyMechanismResidue: false,
      note: '10/10 位均带专属命名三阶段 phases（锁血/护盾/技能），由通用 bossPhaseEngine 读取生效；但无任何按祖先 ID 的独立机制分支（区别于 CONTENT-04 十殿机制）。v12MechanismTag 所描述的机制（如幽影替命/厄茧破茧/万寂领域等）当前未实现。',
    },
  };
});
write('02-ancestor-production-inventory.json', env(
  [
    S('data/volume12WorldData.ts', ['VOLUME12_MONSTERS.v12_boss_ancestor_01..10', 'VOLUME12_ANCESTOR_BOSS_IDS', 'VOLUME12_BOSS_MIN_AUTHORITY'], '3556-4385（10 祖）；822-833；6562-6597'),
    S('systems/bossPhaseEngine.ts', ['isMultiPhaseMonster', 'applyDamageWithPhaseLocks', 'skills loop'], '44-49; 218-260; 304-320'),
    S('systems/volume12System.ts', ['recordV12CombatVictory', 'isV12TrueAncestorTerminationEvidenceValid', 'evaluateV12AncestorCounterAttenuation', 'evaluateV12CombatMechFactor'], '7312-7405; 7287-7305; 10419-10439; 10445-10601'),
    S('systems/combatSystem.ts', ['getEffectiveRespawnSec'], '122-145'),
    S('data/volume12WorldData.ts', ['VOLUME12_DAO_TRACE_REWARD_SOURCES'], '5750-5838'),
  ],
  'CONFIG_VERIFIED(全字段直读) + SOURCE_VERIFIED(运行时读取点) + RUNTIME_VERIFIED(72 场景基准见 09)',
  { count: 10, targetOrder: 10, ancestors: ancestorRecords },
  ['「独立机制」判定基于当前生产源码中不存在按祖先 ID 的机制分支；若后续 CONTENT-05 实施将改变该结论。', 'drops 仅 kuihuang 有 1 项（eq_v12_t3_ancestor_crown_armor 35%），其余 9 位 drops 为空数组。'],
));

// ---------------------------------------------------------------- 03 altar boss inventory
const anlan = monRaw.monsters.v12_boss_anlan_altar_protector;
const plateau = monRaw.monsters.v12_boss_plateau_consciousness;
write('03-altar-boss-production-inventory.json', env(
  [
    S('data/volume12WorldData.ts', ['VOLUME12_MONSTERS.v12_boss_anlan_altar_protector', 'VOLUME12_MONSTERS.v12_boss_plateau_consciousness', 'VOLUME12_ONLINE_ONLY_ENDGAME_BOSS_IDS'], '3439-3555; 4387-4495; 127-131'),
    S('systems/combatSystem.ts', ['startCombatActivity', 'checkBossAvailability', 'combatFrame 高原意识 checks', 'simulatePeriodicEncounter'], '190-215; 807-830; 1224-1232; 1895-1906; 1796'),
    S('systems/volume12System.ts', ['evaluateV12ShatterOriginReadiness', 'advanceAltarBreakWindow', 'resolveVolume12Ending', 'recordV12CombatVictory'], '7507-7553; 7959-8007; 8333-8452; 7407-7418'),
  ],
  'CONFIG_VERIFIED + SOURCE_VERIFIED',
  {
    altarProtector: {
      productionId: anlan.id, name: anlan.name, mapId: anlan.mapId, level: anlan.level, hp: anlan.hp, atk: anlan.atk, def: anlan.def,
      attackSpeed: anlan.attackSpeed, hitRate: anlan.hitRate, dodgeRate: anlan.dodgeRate, ignoreDefRate: anlan.ignoreDefRate, ignoreDodgeRate: anlan.ignoreDodgeRate, critDmgReduction: anlan.critDmgReduction,
      xpReward: anlan.xpReward, cultivationReward: anlan.cultivationReward, copperRewardRange: anlan.copperReward, drops: anlan.drops,
      baseRespawnSec: anlan.respawnSec, effectiveRespawnSec: 3600, phases: anlan.phases ?? [], v12MechanismTag: anlan.v12MechanismTag,
      distinctionFromOuterAnlan: {
        outerIds: ['v12_boss_anlan_xiandi', 'v12_boss_anlan_jidao'],
        sameId: false,
        inheritsOuterMechanism: false,
        evidence: '三者为独立 MonsterDefinition；C03 安澜机制配置仅覆盖 V12_C03_ANLAN_IDS（xiandi/jidao），护法不在其中；无 phases；C03/C04 机制初始化函数对其返回空。',
      },
      independentAltarMechanism: false,
      affectsAltarSourceNodes: false,
      requiredForAuthorityOrEnding: { P8: '需 altarProtectorCleared 且已击败', C09: '需 anlan.altarProtectorCleared', 'P7_checkpoint': 'q_v12_ch7_01 目标之一' },
      runtimeWiring: ['recordV12CombatVictory 7361 之前 7356-7359：击败后写 anlanState.altarProtectorCleared=true 与 flag_v12_altar_anlan_cleared', 'evaluateV12CombatMechFactor：targetOrder=8（isCoreOrAltarBoss）'],
    },
    plateauConsciousness: {
      productionId: plateau.id, name: plateau.name, mapId: plateau.mapId, level: plateau.level, hp: plateau.hp, atk: plateau.atk, def: plateau.def,
      attackSpeed: plateau.attackSpeed, hitRate: plateau.hitRate, dodgeRate: plateau.dodgeRate, ignoreDefRate: plateau.ignoreDefRate, ignoreDodgeRate: plateau.ignoreDodgeRate, critDmgReduction: plateau.critDmgReduction,
      xpReward: plateau.xpReward, cultivationReward: plateau.cultivationReward, copperRewardRange: plateau.copperReward, drops: plateau.drops,
      baseRespawnSec: plateau.respawnSec, effectiveRespawnSec: 5400, bossCategory: plateau.bossCategory, bossRealmLabel: plateau.bossRealmLabel, v12MechanismTag: plateau.v12MechanismTag,
      isRealCombatTarget: true, hasIndependentHp: true, hpNote: 'HP 3.6e29（注释标注为 4 枚本源节点 9.0e28×4 之和，但节点 HP 与本体 HP 在运行时为两套独立数值）。',
      phases: plateau.phases, environmentBossStatus: '真实可战斗 Boss，但仅允许在 XII-24 独立终局战斗态、P10、C01–C10 满足且 4 节点全毁（readyForFinalBoss）后挑战（combatSystem 190-215 / 807-830 / 1895-1906 强制校验）。',
      participatesInAncestorRevival: false, activelyRepairsAltar: true, participatesInBreakWindow: true,
      breakWindowIntervention: ['窗口闭合瞬间：未毁节点 +10% 最大HP 修复（advanceAltarBreakWindow 7964-7972）', '窗口闭合瞬间：若正在与高原意识交战，补 15% 护盾（上限 35%HP）（7975-7986）', '窗口闭合瞬间：interferenceBlocked=false 且施加 8% MaxHP 震荡反击（刹那锚源印→6%）（7988-8000）', '窗口闭合瞬间：本源防护回到 99.9% 减伤（attackAltarSourceNode 8293-8295）'],
      independentStages: true, phaseCount: 4,
      immunitiesAndShields: { nonWindowDamageMultiplier: 0.001, shieldFromPhases: plateau.phases.map((p) => ({ phaseIndex: p.phaseIndex, shieldHpRatio: p.shieldHpRatio ?? 0, invulnerableSec: p.invulnerableSec ?? 0, onEnterHealRatio: p.onEnterHealRatio ?? 0 })), windowCloseShieldPct: 0.15 },
      defeatByNormalCombat: '仅终局态合法战斗中可击败；普通地图/普通入口被 startCombatActivity 拒绝；离线战斗不允许（online-only）。',
      requiresEndgamePermanentSuppression: true,
      isolationFromXII21Projection: { projectionId: 'v12_boss_core_consciousness_echo', sameEntity: false, evidence: 'XII-21 深渊意识投影为 C04 独立 Boss（v12_boss_core_consciousness_echo，C04 三相波谱机制），与 plateau_consciousness 无共享状态字段；终局 P10 仅要求 m21 节点完成，不读取投影击败状态。' },
      runtimeWiring: ['recordV12CombatVictory 7407-7418：满足 battle.active + 当前图 XII-24 + readyForFinalBoss 时置 tenAncestorsDefeatedInFinal/playerDeliveredFinalShatter = true'],
    },
  },
  ['护法安澜无 phases 配置，其战斗仅通用单阶段。', '高原意识本体无 C03/C04 机制配置，仅通用 4 阶段 + 终局窗口 0.1% 减伤与窗口闭合反制。'],
));

// ---------------------------------------------------------------- 04 ancestor revival SM
write('04-ancestor-revival-state-machine.json', env(
  [
    S('systems/volume12System.ts', ['recordV12CombatVictory', 'isV12TrueAncestorTerminationEvidenceValid', 'resolveVerifiedV12AncestorVictoryEvents', 'sanitizeV12AltarAndAncestors', 'resolveVolume12Ending', 'getV12EndgameOverview'], '7312-7405; 7287-7305; 1988-2013; 2014-2247; 8413-8425; 11751-11800'),
    S('systems/combatSystem.ts', ['handleMonsterDefeated respawn', 'getEffectiveRespawnSec'], '1930-1935; 122-145'),
    S('data/volume12WorldData.ts', ['Volume12AncestorRecord(default)', 'VOLUME12_TEN_FIEND_IDS isolation'], '270-300'),
  ],
  'SOURCE_VERIFIED(源码逐行) + RUNTIME_VERIFIED(战斗基准/面板重跑路径)',
  {
    realStateFields: {
      notDefeated: 'ancestorsTracker 无记录 或 suppressedCount === 0 且 permanentlyTerminated === false',
      suppressed: 'ancestorsTracker[id].suppressedCount >= 1 且 permanentlyTerminated === false（并且 verifiedVictoryRecorded 由 v12AncestorVictoryEvents + defeatedBosses + codexKills 交叉验证）',
      revived: 'ancestorsTracker[id].revivalObservedCount >= 1（每次认证击杀在非终止态下 +1，上限 suppressedCount）；实际重生通过通用 Boss 刷新 bossRespawns[id] = now + 5400*1000 实现',
      permanentlyTerminated: 'ancestorsTracker[id].permanentlyTerminated === true（仅在 isV12TrueAncestorTerminationEvidenceValid 为真时由 recordV12CombatVictory 或 resolveVolume12Ending(shatter_origin) 写入）',
      enumerationNote: '生产系统不存在四个独立枚举值；四态由 ancestorsTracker 的数值/布尔组合映射（如任务书所要求映射至真实字段）。',
    },
    firstDefeatRecord: ['state.defeatedBosses.push(id)（combatSystem handleMonsterDefeated）', 'state.codex.monsters[id] += 1', 'state.v12AncestorVictoryEvents.push({eventId, ancestorId, source, timestamp})', 'v12.ancestorsTracker[id].suppressedCount + 1'],
    normalDefeatedBossesRecord: 'state.defeatedBosses（全局首杀集合，与永久击杀独立）。',
    dedicatedLedger: 'v12.ancestorsTracker[id] = {suppressedCount, revivalObservedCount, permanentlyTerminated} + state.v12AncestorVictoryEvents（事件溯源，sanitizeV12AncestorVictoryEvents 校验 ancestorId 必须属于 10 祖）。',
    reviveTiming: '无独立复生计时字段；使用通用 Boss 刷新 bossRespawns[id]（effectiveRespawnSec = 3600 * 1.5 = 5400s）。',
    reviveTrigger: '到达 bossRespawns 冷却后 Boss 重新可挑战；再次击杀若未满足终止证据，revivalObservedCount +1。',
    permanentKillPrerequisite: ['revivalMechanismCracked', 'plateauConsciousnessStudied', 'flag_v12_altar_origin_shattered', 'altarFinalBattle.ancestorsTerminated', 'altarFinalBattle.tenAncestorsDefeatedInFinal', 'altarFinalBattle.playerDeliveredFinalShatter', '4 节点 nodesRemaining 全 false', 'defeatedBosses 含 plateau_consciousness', 'defeatedBosses 含全部 10 祖'],
    permanentKillWriteSites: ['recordV12CombatVictory 7395-7400（击杀时若证据成立则置 true，否则保持 false 且 revivalObservedCount+1）', 'resolveVolume12Ending(shatter_origin) 8414-8422（统一为 10 祖置 permanentlyTerminated = true）', 'resolveVolume12Ending 8413：altarFinalBattle.ancestorsTerminated = true'],
    repeatKillRewards: '每次击杀均可获得铜钱区间/经验/修为（combatSystem handleMonsterDefeated）；一次性道痕 dao_boss_anc_XX 仅首压结算一次（VOLUME12_DAO_TRACE_REWARD_SOURCES oneTime:true）。drops：9 位为空、夔荒 35% 掉 eq_v12_t3_ancestor_crown_armor。',
    challengePermissionDuringRevival: '无限制：launch check 仅校验 P8/地图 P8 与未在冷却（checkBossAvailability respawnAt）；不检查 suppressedCount/permanentlyTerminated。',
    crossMapBehavior: '祖先仅位于 XII-23；XII-24 仅有高原意识与 4 本源节点，不读取祖先状态。祖先状态进入 C11/readyForAltarTrigger（suppressedCount >= 10）。',
    onlineOfflineBehavior: 'recordV12CombatVictory 支持 victorySource online/offline；祖先不属于 online-only；离线结算可写 suppressedCount。',
    retreatBehavior: 'retreatAltarFinalBattle 仅影响 XII-24 独立终局战斗态（active=false），不修改 ancestorsTracker/defeatedBosses。',
    badEndingBehavior: 'corruption_ending 只读锁定：checkGlobalSaveWriteAccess 阻断后续写入，ancestorsTracker 保持既有值。',
    saveNormalization: 'sanitizeV12AltarAndAncestors 2014-2247：Fail-Closed 无证据不保留未证实击杀（无 defeatedBosses/codex 证据时清零）；permanentlyTerminated 需全部证据一致。',
    modImportExport: '随 Volume12State 序列化/反序列化（WDCS1 加密封装）；schema 9 六槽位存档保存全部字段。',
    transitions: [
      { from: 'notDefeated', event: '首次合法击杀（online/offline）', precondition: 'P8 + XII-23 解锁 + 无刷新冷却', to: 'suppressed', sideEffects: ['defeatedBosses+id', 'codexKills+1', 'v12AncestorVictoryEvents+event', 'suppressedCount+1', '若终止证据不成立则 revivalObservedCount+1', '首压道痕+1（一次性）', '铜钱/经验/修为结算'], authority: 'recordV12CombatVictory / handleMonsterDefeated' },
      { from: 'suppressed', event: '冷却 5400s 到期或在线再次击杀', precondition: 'Boss 刷新完成', to: 'revived', sideEffects: ['bossRespawns 到期', '再次击杀：suppressedCount = min(codexKills, suppressedCount+1)', 'revivalObservedCount+1'], authority: 'combatSystem.handleMonsterDefeated + recordV12CombatVictory' },
      { from: 'revived', event: '继续击杀（未完成永久破源）', precondition: '同上', to: 'revived', sideEffects: ['计数累加（不超过 codexKills）', 'permanentlyTerminated 强制 false（7401-7403）'], authority: 'recordV12CombatVictory' },
      { from: 'revived/suppressed', event: 'resolveVolume12Ending(shatter_origin) 成功', precondition: '11 项条件全满足(C01–C11)', to: 'permanentlyTerminated', sideEffects: ['10 祖 permanentlyTerminated=true', 'altarFinalBattle.ancestorsTerminated=true', 'endingReached=shatter_origin', 'endingLocked=true', 'flag_v12_ending_shatter_origin', 'copperCoffinLordPrereqUnlocked=true'], authority: 'resolveVolume12Ending' },
      { from: 'notDefeated', event: '错误来源写入（残力道影/十殿亲随/普通击败未实证）', precondition: '—', to: 'notDefeated（写入被拒）', sideEffects: ['resolveVerifiedV12AncestorVictoryEvents 仅接受 VOLUME12_ANCESTOR_BOSS_IDS', 'sanitizeV12AncestorVictoryEvents 拒绝非 10 祖 ancestorId', 'isV12TrueAncestorTerminationEvidenceValid 不读取非 10 祖 defeatedBosses'], authority: 'sanitizeV12AncestorVictoryEvents / resolveVerifiedV12AncestorVictoryEvents' },
    ],
    isolationChecks: {
      normalDefeatVsPermanentKillIndependent: true,
      ancestorRemnantShadowExcluded: true,
      ancestorRemnantEvidence: 'v12_boss_ancestor_remnant_shadow 不在 VOLUME12_ANCESTOR_BOSS_IDS，sanitize 拒绝其 ancestorId；recordV12CombatVictory 不写 ancestorsTracker。',
      tenPalaceAttendantsExcluded: true,
      c03c04FiniteRevivalDistinctFromPlateauRevival: true,
      c03c04Evidence: 'C03/C04 复生使用 state.combat.c03Revival / c04Mech（战斗内状态），不触碰 ancestorsTracker；十祖复生由 Boss 刷新与 ancestorsTracker 计数表示。',
    },
  },
  ['生产系统没有「复生触发」独立机制/计时/事件，仅有通用刷新与计数；因此「暂时击败 → 复生」的状态机在生产中仅有弱表达（无复生瞬间、无复生压制玩法）。'],
));

// ---------------------------------------------------------------- 06 source node inventory
const nodeRecords = [0, 1, 2, 3].map((i) => ({
  nodeIndex: i,
  productionId: null,
  idNote: '生产系统未为 4 枚本源节点分配独立 ID/名称；仅在 Volume12AltarFinalBattleState.nodesRemaining[i] 与 nodeHp[i] 以索引 0..3 表示。UI 中显示为「第 N 枚本源节点」(Volume12View 2804-2820)。',
  displayName: `第 ${i + 1} 枚本源节点`,
  stateFields: { nodesRemaining: `v12.altarFinalBattle.nodesRemaining[${i}] (boolean, true=尚存)`, nodeHp: `v12.altarFinalBattle.nodeHp[${i}]`, maxHp: 9.0e28, nodeWindowExtended: `v12.altarFinalBattle.nodeWindowExtended[${i}]` },
  unlockCondition: '须在 XII-24 触发终局决战（triggerAltarFinalBattle 成功，需 P10 + C01–C10 + 10 祖压制），且破源窗口开启（sourceBreakWindowSec > 0 且 interferenceBlocked 且相关 flags）。',
  operationEntry: 'App.tsx 4543-4549 → attackAltarSourceNode(state, nodeIndex, computeDerivedStats(state).atk)；Volume12View 2804-2830 节点卡按钮。',
  destroyCondition: 'nodeHp[i] 减至 0。有效伤害：窗口开 → rawDamage×1.18（刹那锚源印）或 ×1；窗口关 → ×0.001（99.9% 减伤，仍可偷血）。',
  destroyOrder: '无顺序限制，任意顺序；每摧毁一枚若窗口开启且该节点未扩展过，则窗口 +6s（上限 55s）。',
  repeatable: false,
  destroyReward: '无独立奖励（无铜钱/道具）；全部 4 枚摧毁时 grantPlotFlag(flag_v12_altar_origin_shattered)。',
  repairable: '仅未毁节点可被高原意识修复：窗口闭合时未毁且 0<hp<maxHp 的节点 +10% 最大HP（+9e27）；已毁节点绝不复活（advanceAltarBreakWindow 7964-7972）。',
  plateauIntervention: '窗口闭合：未毁节点 +10%HP、高原意识 +15%护盾（<=35%）、interferenceBlocked=false、8%/6% 震荡反击、本源防护回 99.9%。',
  failureHandling: '窗口归零未击碎全部节点 → 进入冷却（≥5s 地板），可用先贤共鸣重开（最多 2 次，每次 18s 窗口，冷却 12s）。',
  persistence: '存于 v12.altarFinalBattle（随 Volume12State 持久化）；所有写入受 checkGlobalSaveWriteAccess 与不可逆结局锁定约束。',
}));

write('06-primordial-source-node-inventory.json', env(
  [
    S('systems/volume12System.ts', ['V12_ALTAR_NODE_MAX_HP', 'attackAltarSourceNode', 'advanceAltarBreakWindow', 'createDefaultAltarFinalBattleState'], '192; 8187-8331; 7875-8017; 270-295'),
    S('components/Volume12View.tsx', ['node cards'], '2804-2830'),
    S('App.tsx', ['onAttackAltarNode'], '4543-4549'),
  ],
  'SOURCE_VERIFIED + RUNTIME_VERIFIED(本审计将 4 节点全部击碎并进入高原意识合法战斗，G6 场景)',
  {
    nodeCount: 4,
    sharedConstants: { V12_ALTAR_NODE_MAX_HP: 9.0e28, V12_ALTAR_FORCE_WINDOW_SEC: 20, V12_ALTAR_SAGES_WINDOW_SEC: 35, V12_ALTAR_NODE_EXTEND_SEC: 6, V12_ALTAR_WINDOW_MAX_SEC: 55, V12_ALTAR_SAGE_REOPEN_WINDOW_SEC: 18, V12_ALTAR_SAGE_REOPEN_MAX_USES: 2, V12_ALTAR_SAGE_REOPEN_COOLDOWN_SEC: 12, V12_ALTAR_CLOSE_COOLDOWN_FLOOR_SEC: 5 },
    totalNodeHp: 3.6e29,
    nodes: nodeRecords,
    allDestroyedEffect: { flag: 'flag_v12_altar_origin_shattered', formula: 'allNodesDestroyed = (4/4 destroyed) && flag present' },
  },
  ['节点无独立名称/ID 与差异化机制（4 枚完全相同）；「破坏顺序/节点个体内容」属 CONTENT-05 待建。'],
));

// ---------------------------------------------------------------- 05 altar terminal state machine
write('05-altar-terminal-state-machine.json', env(
  [
    S('systems/volume12System.ts', ['triggerAltarFinalBattle','retreatAltarFinalBattle','advanceAltarBreakWindow','reopenAltarBreakWindowWithSageResonance','attackAltarSourceNode','resolveVolume12Ending','evaluateV12ShatterOriginReadiness','checkV12CopperCoffinLordUnlock','recordV12CombatVictory'], '7723-7823; 7825-7857; 7875-8017; 8019-8185; 8187-8331; 8333-8453; 7484-7671; 7687-7721; 7407-7418'),
    S('systems/combatSystem.ts', ['startCombatActivity 高原意识 gate', 'combatFrame 高原意识 window gate'], '190-215; 807-830; 1224-1232; 1895-1906'),
    S('components/Volume12View.tsx', ['终局控制面板', '11 项条件列表'], '2660-2990'),
  ],
  'SOURCE_VERIFIED + RUNTIME_VERIFIED(trigger/attack 全链路在本审计 G6 场景实跑成功；seal_darkness 直触路径在 G1 场景实跑成功)',
  {
    entryChain: [
      { step: '进入 XII-24 地图', function: 'canTravelVolume12Map / checkV12OperationAuthority(map_travel, M24)', requirement: 'P9 地图权能 + 已解锁(unlockCondition: realmIndex 29 + requireImmortal + completeQuestId q_v12_ch7_02)', note: 'P10 才能触发终局战' },
      { step: '探索研究（探查节点）', function: 'VOLUME12_NODES node_v12_m24_coffin_ash_probe', requirement: 'node 完成 → flag_v12_consciousness_interference_blocked；P10 检查亦要求该 node 完成', note: '仅 1 个节点' },
      { step: '进入独立终局战斗态', function: 'triggerAltarFinalBattle(state, route)', requirement: 'P10(altar_final) + readiness.readyForAltarTrigger(C01–C10 + 10 祖 suppressedCount>=10) + 已解锁/当前在 XII-24 + 非不可逆结局；路线 sages 需 6 先贤印记', effects: ['active=true', 'route', 'sourceBreakWindowSec = studiedOk&&crackedOk ? (sages?35:20) : 0', 'interferenceBlocked', 'previousSafeReturnMapId=M22', 'triggeredAt', 'windowLastTickAt'], authority: 'triggerAltarFinalBattle' },
      { step: '破源窗口推进', function: 'advanceAltarBreakWindow(state, dt, {isOffline, source})', requirement: 'mod/cells entered/battle.active/currentMap M24/非不可逆/写权限', behavior: '递减 sourceBreakWindowSec；归零时闭合：未毁节点 +10%HP、高原意识 +15% 盾、interferenceBlocked=false、8%（或刹那锚源印 6%）最大HP 反击、冷却≥5s', windowSources: '强攻 20s / 先贤 35s / 节点击碎 +6s（每节点一次，≤55s）/ 先贤共鸣重开 18s×2（冷却12s）' },
      { step: '攻击祭坛节点', function: 'attackAltarSourceNode(state, idx, rawDamage)', requirement: 'battle.active + current in M24 + P10 + readyForAltarTrigger + 窗口开(或 ×0.001)', behavior: '扣 nodeHp；摧毁 → nodesRemaining=false + 窗口+6s；4/4 → flag_v12_altar_origin_shattered' },
      { step: '先贤共鸣重开窗口', function: 'reopenAltarBreakWindowWithSageResonance', requirement: 'battle.active + M24 + P10 + readyForAltarTrigger + 6 印 + 三研究 flags + 窗口=0 + 冷却=0 + 已用<2', effects: ['sourceBreakWindowSec=18', 'windowReopenCooldownSec=12', 'interferenceBlocked=true', 'sageReopenUsedCount+1'] },
      { step: '暂时击败始祖', function: 'recordV12CombatVictory(ancestorId)', requirement: 'defeatedBosses/codex 实证', effects: ['suppressedCount+1', '首压道痕+1', 'revivalObservedCount+1（非终止态）'] },
      { step: '永久击杀始祖', function: 'isV12TrueAncestorTerminationEvidenceValid + resolveVolume12Ending(shatter_origin)', requirement: 'C01–C10 + 4 节点全毁 + 在线击败高原意识 + 本次终局战 tenAncestorsDefeatedInFinal && playerDeliveredFinalShatter', effects: ['10 祖 permanentlyTerminated=true', 'altarFinalBattle.ancestorsTerminated=true'] },
      { step: '击败高原意识', function: 'checkBossAvailability(plateau) + startCombatActivity(M24, plateau) + combatFrame', requirement: 'P10 + battle.active + readyForFinalBoss(= readyForAltarTrigger && allNodesDestroyed) + 当前图 M24 + 非离线；战斗中非窗口伤害 ×0.001', effects: ['defeatedBosses+plateau', 'battle.tenAncestorsDefeatedInFinal=true', 'battle.playerDeliveredFinalShatter=true（recordV12CombatVictory 7410-7417）'] },
      { step: '暂封黑暗', function: 'resolveVolume12Ending(state, "seal_darkness")', requirement: '仅 mod+entered、非 corruption_ending/shatter_origin、非只读隔离；无 C01–C11 前置要求', effects: ['endingReached=seal_darkness', 'endingHistory=[seal_darkness]', 'endingLocked=false', 'battle.active=false', 'flag_v12_ending_seal_darkness', 'copperCoffinLordPrereqUnlocked=false'], rewards: '无（无铜钱/无成就/无称号）' },
      { step: '重创本源（真结局）', function: 'resolveVolume12Ending(state, "shatter_origin")', requirement: 'readiness.ready (C01–C11 全部) + 可升级状态', effects: ['endingReached=shatter_origin', 'endingLocked=true', '10 祖 permanentlyTerminated=true', 'copperCoffinLordPrereqUnlocked=true', 'flag_v12_ending_shatter_origin', 'flag_v12_copper_coffin_lord_prereq', 'checkAndGrantAchievements()', 'syncVolume12Progress()（写 ach_v12_true_ending_shatter_origin 记录）'] },
      { step: '三世铜棺之主挑战前置', function: 'checkV12CopperCoffinLordUnlock / startCombatActivity(copper_coffin_lord)', requirement: 'OR：全部 BEYOND_JIDAO_TIER 首领击败 或 shatter_origin+flag+readiness.ready', effects: ['unlockedViaV12TrueEnding / unlockedViaBeyondJidao', '铜棺之主需在 endgame_beyond_jidao_domain 挑战'] },
    ],
    breakWindow: {
      forceWindowSec: 20, sagesWindowSec: 35, nodeExtendSec: 6, maxWindowSec: 55, sageReopenWindowSec: 18, sageReopenMaxUses: 2, sageReopenCooldownSec: 12, closeCooldownFloorSec: 5,
      openCondition: 'triggerAltarFinalBattle 成功：studiedOk(plateauConsciousnessStudied && flag_v12_plateau_consciousness_studied) && crackedOk(revivalMechanismCracked && (flag_v12_revival_mechanism_cracked||flag_v12_revival_research_done))；否则 20s/35s 路线窗口为 0（不阻断触发，但窗口为 0，攻击为 0.1% 减伤）。',
      closeCondition: 'advanceAltarBreakWindow 递减至 <=0（在线/离线统一）。',
      timingBasis: 'sourceBreakWindowSec 减去 dt（safeDt clamp 86400）；windowLastTickAt 记录。',
      onlineOfflineBoundary: '终局战斗态在线与离线计时统一规则（advanceAltarBreakWindow 支持 isOffline）；但高原意识本体为 online-only（不允许离线战斗）。',
      shieldMechanic: '窗口关闭时：高原意识 +15%HP 护盾（cap 35%）；节点伤害/意识本体伤害 ×0.001（99.9% 减伤）。',
      counterMechanic: '窗口闭合瞬间：对玩家造成 8% MaxHP（或刹那锚源印 6%）震荡反击，保留 ≥1 HP。',
      combatRestart: 'retreatAltarFinalBattle：active=false、retreatCount+1、回到 M22（或 M18/M01），保留研究/战备/节点进度/已用共鸣次数；可再次 trigger（若条件仍满足）。',
      resonanceLinks: { insc_cmb_window_anchor: '窗口内节点伤害 +18%（ashDamageMult 1.18）且窗口闭合反击 8%→6%', insc_cmb_ancestor_counter: '十祖阶段减伤/回血 ×0.85（evaluateV12AncestorCounterAttenuation）' },
      permanentShatterConditions: [
        { id: 'C01_V12_AND_R29', requirement: 'mod perfect_zhetian + realmIndex 29 + volume12.enteredAt' },
        { id: 'C02_R29_JIDAO_DEEP', requirement: 'getCanonicalV12R29StageInfo(state).id === "r29_jidao_deep"（祭道深耕，order 12）' },
        { id: 'C03_AUTHORITY_P10', requirement: 'checkV12AltarAuthority(state).ok（实证 P10）' },
        { id: 'C04_DAO_TRACE_150', requirement: 'verifiedDaoTraceInsight >= 150' },
        { id: 'C05_RESEARCH_CONSCIOUSNESS_100', requirement: 'consciousnessPct>=100 && plateauConsciousnessStudied && consciousnessInterferenceBlocked && flags(flag_v12_plateau_consciousness_studied, flag_v12_consciousness_interference_blocked)' },
        { id: 'C06_RESEARCH_PRIMORDIAL_100', requirement: 'primordialPct >= 100' },
        { id: 'C07_RESEARCH_REVIVAL_100', requirement: 'revivalPct>=100 && revivalMechanismCracked && (flag_v12_revival_mechanism_cracked || flag_v12_revival_research_done)' },
        { id: 'C08_TEN_FIENDS_10', requirement: 'verifiedTenFiends.length >= 10' },
        { id: 'C09_ANLAN_ALL_CLEARED', requirement: 'verified anlan: xiandiDefeated && jidaoDefeated && darkMarkObtained && altarProtectorCleared' },
        { id: 'C10_SAGE_MARKS_AND_ROUTE', requirement: 'verifiedSageMarks.length >= 6' },
        { id: 'C11_ALTAR_NODES_AND_FINAL_BOSS', requirement: 'verifiedSuppressedAncestors.length>=10 && allNodesDestroyed(4/4 + flag_v12_altar_origin_shattered) && defeatedBosses 含 plateau_consciousness && battle.tenAncestorsDefeatedInFinal && battle.playerDeliveredFinalShatter' },
      ],
      conditionCount: 11,
      conditionExpressionNote: 'C01–C11 逐条存在于 evaluateV12ShatterOriginReadiness；C11 为复合条件（含 4 节点 flag 与在线击败高原意识）；与历史报告「11 项」一致，无强行凑数。',
      historicalIssueSealDarknessDirectPath: 'OPEN：resolveVolume12Ending(seal_darkness) 无 C01–C11 前置，且 Volume12View 2880/2945 按钮仅 disabled=isTerminalReadOnly；G1 低成长实跑直接成功 → P0 级直接触发路径仍存在（属 CONTENT-06 边界，但阻塞 CONTENT-05 合法终局流程设计）。',
    },
  },
  ['终局战斗态的在线逐帧推演（tickCombat）本轮以 simulatePeriodicEncounter 生产引擎代表在线模式，未启动浏览器实机逐帧验证。'],
));

// ---------------------------------------------------------------- 07 research & authority matrix
const natural = researchRaw.naturalSources || [];
const actions = researchRaw.materialActions || [];
const sumNatural = natural.reduce((a, s) => { a[s.track] = (a[s.track] || 0) + (s.pctGain || 0); return a; }, {});
const sumActions = actions.reduce((a, s) => { a[s.track] = (a[s.track] || 0) + (s.pctGainPerRun || 0) * (s.maxRuns || 0); return a; }, {});
write('07-research-authority-matrix.json', env(
  [
    S('systems/volume12System.ts', ['evaluateV12AuthorityTierEvidence', 'getRequiredV12AuthorityForOperation', 'checkV12OperationAuthority', 'advanceV12ResearchTrack', 'getV12ResearchActionStatus', 'syncV12ResearchDualSource'], '1642-1928; 5754-5850; 5852-5946; 9248-9544; 9119-9230; 9552-9570'),
    S('data/volume12WorldData.ts', ['VOLUME12_RESEARCH_NATURAL_SOURCES', 'VOLUME12_RESEARCH_MATERIAL_ACTIONS', 'VOLUME12_MAP_MIN_AUTHORITY', 'VOLUME12_BOSS_MIN_AUTHORITY'], '5876-6015; 6305-6600'),
    S('systems/combatSystem.ts', ['startCombatActivity 鉴权'], '362-430'),
  ],
  'CONFIG_VERIFIED + SOURCE_VERIFIED + RUNTIME_VERIFIED(G1..G6 权限判定实跑：P7/P8/P9/P10 门槛实际拦截)',
  {
    authorityLevels: ['P0','P1','P2','P3','P4','P5','P6','P7','P8','P9','P10'],
    p7: { label: 'P7 核心断脉与祭坛外围权能', conditions: ['XII-20 复活回路节点 + XII-21 意识频谱节点 + flag_v12_ch6_core_complete + flag_v12_revival_research_done', 'L1 四节点 + m20 + m21 + node_v12_m21_deep_vein_cross_verify', '三研究 ≥ 75% / 20% / 60%', '道痕 ≥ 103'], unlockEffect: '可进入 XII-22（map P7）与挑战护法安澜（boss P7）' },
    p8: { label: 'P8 十祖殿堂权能', conditions: ['node_v12_m22_sage_assembly_altar', 'anlan.altarProtectorCleared', '6 枚先贤印记', '道痕 ≥ 120'], unlockEffect: '可进入 XII-23 与挑战十祖（P8）' },
    p9: { label: 'P9 权能', conditions: ['至少 1 尊始祖实证压制', '三研究均 ≥ 75%', '道痕 ≥ 130'], unlockEffect: '可进入 XII-24 地图（map P9）；仍不足以触发终局战（P10）' },
    p10: { label: 'P10 终极祭坛与破源统御权能', conditions: ['10 祖全部实证压制', 'node_v12_m23_revival_trace_verify 与 node_v12_m24_coffin_ash_probe', '三研究均 ≥ 90%', '道痕 ≥ 150'], unlockEffect: '解锁 altar_final 域：triggerAltarFinalBattle / attackAltarSourceNode / reopenAltarBreakWindowWithSageResonance / 高原意识 boss_combat' },
    endingRequirementsBeyondP10: ['C02 祭道深耕（order 12）', 'C04 道痕 150', 'C05/C06/C07 三研究均 100% + 对应布尔/flag', 'C08 十凶 10/10', 'C09 安澜四态', 'C10 六印记', 'C11 十祖压制 10/10 + 4 节点 + 在线击败高原意识'],
    researchTracks: {
      consciousnessPct: { label: '高原意识研究', naturalSourcesSum: sumNatural.consciousness || 0, activeActionsSum: sumActions.consciousness || 0, max: 100 },
      primordialPct: { label: '原初本质研究', naturalSourcesSum: sumNatural.primordial || 0, activeActionsSum: sumActions.primordial || 0, max: 100 },
      revivalPct: { label: '复活机制研究', naturalSourcesSum: sumNatural.revival || 0, activeActionsSum: sumActions.revival || 0, max: 100 },
    },
    naturalSources: natural.map((s) => ({ id: s.id, track: s.track, pctGain: s.pctGain, triggerType: s.triggerType, triggerTargetId: s.triggerTargetId, mapId: s.mapId ?? null, label: s.label })),
    activeActions: actions.map((a) => ({ id: a.id, track: a.track, pctGainPerRun: a.pctGainPerRun, maxRuns: a.maxRuns, costItems: a.costItems ?? [], requiredAuthority: a.requiredAuthority ?? null, label: a.label })),
    terminalPreservedIncrement: '终局区（XII-22..24）无新增研究动作/材料研究动作；终局保留研究增量来自 C03/C04 已冻结来源，XII-24 探查节点 res_con_m24_coffin_probe（consciousness +10，一次性）为终局唯一自然研究来源。',
    maxLegalAtEndOfC04: 'C04 结束时合法最大：consciousness = 自然+C04 动作（≤100），primordial ≤100，revival ≤100；终局 C05–C07 要求全 100%。',
    entryXII22: 'P7 + 解锁（minRealmIndex 29 + requireImmortal + q_v12_ch6_04_consciousness_abyss）',
    entryXII23: 'P8 + 解锁（q_v12_ch7_01_altar_periphery）',
    entryXII24: 'P9 + 解锁（q_v12_ch7_02_ten_ancestors）；触发终局战需 P10 + C01–C10 + 10 祖',
  },
  ['naturalSources/actions 的字段名以生产数据为准；若字段缺省为 null 表示源数据未设置。', 'P9 升级条件的「1 尊始祖压制」与十祖 P8 门槛在逻辑上可达成（P8 进 XII-23 即可压制 1 尊）。'],
));

// ---------------------------------------------------------------- 08 growth panels
write('08-player-growth-panel-baseline.json', env(
  [
    S('systems/statsSystem.ts', ['computeDerivedStats'], null),
    S('systems/v12ScalingMath.ts', ['evaluateV12PanelMultipliers'], '338'),
    S('systems/volume12System.ts', ['evaluateV12CombatMechFactor', 'evaluateV12AncestorCounterAttenuation'], '10445-10601; 10419-10439'),
    S('data/volume12WorldData.ts', ['VOLUME12_R29_CANONICAL_STAGES', 'ITEMS(equipment)'], '303-320'),
    S('testHelpers/v12TestHelpers.ts', ['testPrepareV12AuthorityEvidenceUpTo'], '125+'),
  ],
  'RUNTIME_VERIFIED（node --import tsx tools/audit-xii-content05/runtime.mjs，使用真实 computeDerivedStats + evaluateV12PanelMultipliers + evaluateV12CombatMechFactor）',
  {
    methodNote: '六档均为「生产函数计算面板」：真实 computeDerivedStats(state)，输入为合法配置构造的 state（R29 阶段通过 r29StageId/r29InternalTier 设定，装备为 production 装备 ID + 4 词缀 + 强化等级，权限证据由 testPrepareV12AuthorityEvidenceUpTo 注入）。非真实玩家完整重放路线，不宣称其为「真实成长路线获得面板」。',
    panelRows: panelsRaw.tiers.map((t) => ({
      tierId: t.tierId, label: t.label, stageId: t.stageId, stageLabel: t.stageLabel, stageOrder: t.stageOrder,
      realmMultiplier: t.realmMultiplier, passiveCorruptionResist: t.passiveCorruptionResist,
      authorityLevel: t.authorityLevel, daoTracedInsight: t.daoTracedInsight, research: t.research, enhanceLevel: t.enhanceLevel,
      gear: t.gear, statsSummary: t.statsSummary,
      panelMultipliers: t.panelMultipliers,
      mechFactorAncestor: t.mechFactorAncestor, mechFactorPlateau: t.mechFactorPlateau, ancestorCounterAttenuation: t.ancestorCounterAttenuation,
      authorityOverview: t.authorityOverview,
    })),
    comparisonWithC04FixedPanel: {
      c04ImplBFixedBaseAtk: { low: 393120000001714, normal: 402105600001976, high: 409968000002244 },
      c04FinalRealPanel: { low: { hp: 1.195e29, atk: 3.495e27, def: 1.184e28, aspd: 3.04 }, normal: { hp: 1.433e30, atk: 4.19e28, def: 1.419e29, aspd: 3.2 }, high: { hp: 2.174e30, atk: 6.356e28, def: 2.153e29, aspd: 3.2 } },
      thisAuditG1: {
        note: '与 C04 Low 面板接近（同阶段半步祭道五重、同装备 +12）；差异来自 G1 道痕 103（合法 P7 门槛）使 M_sys 略高，实测 atk=3.531e27 / def=1.196e28 / hp=1.208e29。',
        atk: panelsRaw.tiers[0].statsSummary.atk, def: panelsRaw.tiers[0].statsSummary.def, hp: panelsRaw.tiers[0].statsSummary.maxHp,
      },
      differenceExplanation: 'C04 IMPL-B 固定面板使用 r29Atk≈3.93e14 基数注入（脱离 computeDerivedStats，用于隔离高数值溢出）；C04 FINAL 真实面板以 9 件 T2/T3 装备+强化+词缀+道痕经 computeDerivedStats 得到 1e27–1e29 量级。本次六档真实面板处于 3.5e27–8.66e28 攻击量级，与 C04 FINAL 一致但与 IMPL-B 固定面板相差 13–15 个数量级。',
    },
    unverifiedElements: ['未从零重放核心五图→祭道境完整成长路线（仅以生产函数 + 合法配置构造输入）。', '强化资源成本未在本轮逐级核算（装备 ID/词缀合法，强化等级按生产公式设定；完整成本链属经济核查延伸）。'],
    limitationsHint: '「合法配置构造测试面板」而非「真实完整成长路线」；G2–G6 的道痕/研究/权限证据由测试夹具注入，未逐项重跑 C03/C04 全部探索结算。',
  },
  ['强化等级与词缀按 CONTENT-04 FINAL 同构模板设定（+12/+14/+15/+16/+20/+20，四条词缀 af_atk/af_hp/af_def/af_cd）；实际强化资源成本未在面板中计算（见未验证事项）。'],
));

// ---------------------------------------------------------------- 09 combat baseline
const rows = combatRaw.rows.map((r) => ({
  tierId: r.tierId, bossId: r.bossId, bossName: r.bossName, kind: r.kind, mapId: r.mapId,
  requiredAuthority: { map: r.requiredAuthorityMap, boss: r.requiredAuthorityBoss, effectiveRespawnSec: r.effectiveRespawnSec },
  initialStats: r.initialStats,
  authorityChecks: r.authorityChecks,
  finalBattleSetup: r.finalBattleSetup ?? null,
  status: r.kind === 'plateau_consciousness' && r.tierId === 'G5' ? 'BLOCKED_BY_TERMINAL_STATE' : r.status,
  rawBlocker: r.blocker ?? null,
  run: r.run,
}));
const count = {};
for (const r of rows) count[r.status] = (count[r.status] || 0) + 1;
write('09-combat-engine-baseline.json', env(
  [
    S('systems/combatSystem.ts', ['startCombatActivity','checkBossAvailability','simulatePeriodicEncounter'], '362-430; 147-246; 1796-1866'),
    S('systems/bossPhaseEngine.ts', ['isMultiPhaseMonster','applyDamageWithPhaseLocks'], '44-49; 120-260'),
    S('systems/volume12System.ts', ['triggerAltarFinalBattle','attackAltarSourceNode','evaluateV12ShatterOriginReadiness'], '7723; 8187; 7484'),
  ],
  'RUNTIME_VERIFIED（生产引擎 simulatePeriodicEncounter，online 模式，固定种子 20261217，300s 上限；每个场景先经 checkV12OperationAuthority(map_travel/boss_combat) 与 startCombatActivity 合法入口校验）',
  {
    matrix: '6 档成长(G1–G6) × 12 位 Boss = 72 场景',
    statusCounts: count,
    legalScenarios: rows.filter((r) => r.status === 'LEGAL_RUNTIME_TESTED').length,
    blockedScenarios: rows.filter((r) => r.status !== 'LEGAL_RUNTIME_TESTED').length,
    timeoutScenarios: rows.filter((r) => r.run && r.run.elapsedSec >= 299.9 && !r.run.won).length,
    nanOrInfinityObserved: rows.some((r) => r.run && r.run.nanDetected),
    regressNote: 'simulatePeriodicEncounter 不单独返回玩家造成的总伤害/承伤总数值；run 记录返回的 elapsedSec/phasesTriggered/playerHpMin/playerHpAfter/bossHpRemaining/hpRemainingRatio/killDelta/corruptionAfter/finiteCheck。',
    rows,
  },
  [
    'simulatePeriodicEncounter 属生产在线战斗引擎（combatFrame 逐 0.1s tick），非离线系统；离线边界未逐一复跑。',
    'G1/G2 的护法安澜战斗在 0.4s 内结束（护法 HP 2.1e27 << G1 atk 3.53e27），提示终局外围守门 Boss 战力与真实面板严重不匹配（归入内容缺口/经济提示）。',
    'G5 对高原意识被 C02「祭道深耕」要求阻断（OTHER_VERIFIED_BLOCKER → 本资产归入 BLOCKED_BY_TERMINAL_STATE）；仅 G6 合法进入高原意识战。',
  ],
));

// ---------------------------------------------------------------- 10 resource economy
const ancestorCopper = ancestorRecords.reduce((a, x) => a + (x.copperRewardRange[0] + x.copperRewardRange[1]) / 2, 0);
const ancestorXp = ancestorRecords.reduce((a, x) => a + x.xpReward, 0);
const ancestorCult = ancestorRecords.reduce((a, x) => a + x.cultivationReward, 0);
write('10-resource-economy-baseline.json', env(
  [
    S('data/volume12WorldData.ts', ['VOLUME12_MONSTERS(22-24)','VOLUME12_QUESTS(ch7)','VOLUME12_DAO_TRACE_REWARD_SOURCES','VOLUME12_ACHIEVEMENTS','VOLUME12_RESEARCH_MATERIAL_ACTIONS','VOLUME12_R29_STAGE_BREAKTHROUGH_REQS'], '3439-4500; 5474-5539; 5750-5838; 5677-5725'),
    S('data/volume12Content03Data.ts', ['VOLUME12_C03_L2_RESOURCE_CONFIG'], '10123-10180'),
    S('data/volume12Content04Data.ts', ['VOLUME12_C04_FROZEN_BUDGET'], '7-30'),
    S('systems/combatSystem.ts', ['getEffectiveRespawnSec'], '122-145'),
    S('systems/volume12System.ts', ['checkAndGrantAchievements usage','grantV12Ach'], '8602-8622'),
  ],
  'CONFIG_VERIFIED + RUNTIME_VERIFIED(掉落/刷新经数据直读，成就奖励差量经 ending_probe 验证)',
  {
    daoTrace: { total: 150, terminalMapsAllocation: 34, breakdown: daoRaw.altarSources.map((s) => ({ id: s.id, amount: s.amount, mapId: s.mapId, triggerType: s.triggerType, target: s.triggerTargetId, oneTime: true })), c04NewDaoTrace: 0, c03Note: 'CONTENT-03 既有道痕 116 点（150-34）' },
    l2: {
      totalDemand: 199,
      breakdownDemand: { breakthrough177: 177, research22: 22 },
      oneTimeSupply: { c03: 16, c04: 12, total: 28 },
      persistentStations: 3,
      staticGapBeforeTerminal: 171,
      terminalRegionSources: [
        { monsterId: 'v12_mob_altar_zealot_emperor', mapId: 'xii_m22_myriad_ancestor_altar_periphery', drop: { itemId: 'mat_v12_primordial_l2_sample', chance: 0.4, minQty: 1, maxQty: 1 }, respawnSec: 0, type: '可重复（普通怪）' },
        { monsterId: 'v12_boss_anlan_altar_protector', mapId: 'xii_m22_myriad_ancestor_altar_periphery', drop: { itemId: 'mat_v12_primordial_l2_sample', chance: 1.0, minQty: 3, maxQty: 5 }, respawnSec: 3600, type: '持续（Boss 刷新，P7 起可战）' },
        { monsterId: 'v12_boss_plateau_consciousness', mapId: 'xii_m24_primordial_ultimate_altar', drop: { itemId: 'mat_v12_primordial_l2_sample', chance: 1.0, minQty: 5, maxQty: 8 }, respawnSec: 5400, type: '受限持续（online-only，仅终局独立战斗态、需 P10+C01–C10+4 节点；且 shatter 结局后不可逆锁定，无法重复刷取）' },
      ],
      finding: '终局存在合法 L2 持续来源（护法安澜 3–5/次·3600s；狂信诡帝期望 0.4/击杀；高原意识 5–8/次但受终局锁定）。此前 171 缺口未计入终局来源；是否调整 199 守恒/供给模型委托 GPT 裁决。',
      l2ContinuousNodes: ['node_v12_m14_isolation_sampling_station', 'node_v12_m15_fiend_dao_analysis', 'node_v12_m16_severing_crystal? (see C03 config)'],
      note: '持续三站点 ID 以 VOLUME12_C03_L2_CONTINUOUS_NODE_IDS 为准（XII-14/15/16）。',
    },
    oneTimeEndgameRewards: {
      mainQuestCopper: { q_v12_ch7_01: 120000000, q_v12_ch7_02: 200000000, q_v12_ch7_03: 500000000, total: 820000000 },
      mainQuestItems: ['pill_v12_pure_lotus_dew x2 (ch7_01)', 'eq_v12_t3_ancestor_crown_armor x1 (ch7_02)'],
      daoTrace: 34,
      achievementCopperPendingGrant: 200000000,
      achievementAttrPointsPendingGrant: 300,
      endingRewards: { seal_darkness: '无', shatter_origin: '仅成就（铜钱/属性点未发放，OPEN）' },
    },
    bossesPerKill: [
      { kind: '护法安澜', copperRange: anlan.copperReward, xp: anlan.xpReward, cultivation: anlan.cultivationReward, drops: anlan.drops, respawnSec: 3600, note: '含 L2 3–5 与支线材料；首压道痕 6 点（一次性）' },
      { kind: '十祖(10 位)', copperMidSum: ancestorCopper, xpSum: ancestorXp, cultivationSum: ancestorCult, drops: { kuihuang_only: { itemId: 'eq_v12_t3_ancestor_crown_armor', chance: 0.35 } }, respawnSecEach: 5400, note: '单次击杀收益区间 5.0e8–1.0e9 铜钱；理论周期受 5400s 刷新约束' },
      { kind: '高原意识', copperRange: plateau.copperReward, xp: plateau.xpReward, cultivation: plateau.cultivationReward, drops: plateau.drops, respawnSec: 5400, note: '受终局锁定，非可循环挂机收益' },
    ],
    comparisonWithC04TenPalaceHourly: {
      c04TheoreticalSingleSlotHour: { copper: 1039000000, xp: 6.42e22, cultivation: 1.286e24 },
      terminalSinglePassTenAncestors: { copperMidSum: ancestorCopper, xpSum: ancestorXp, cultivationSum: ancestorCult },
      methodology: 'C04 参考为 10 殿单槽 1 小时理论轮转（含 2s 切殿）；终局十祖理论单轮为 10 位各 1 次，受各自 5400s 刷新约束，不能直接等价为挂机时薪。',
      derivedEstimate: '十祖理论单轮铜钱中值合计 ≈ 6.91e9、经验合计 1.03e23、修为合计 2.03e24（代数求和，DERIVED_ESTIMATE，非实测挂机时薪）。',
    },
    timeAndRespawn: { ancestorEffectiveSec: 5400, protectorEffectiveSec: 3600, plateauEffectiveSec: 5400, source: 'getEffectiveRespawnSec: boss base 3600 → ×1.5=5400；base 2400 → ×1.5=3600' },
    temporaryVsPermanentRewards: { temporaryKill: '铜钱/经验/修为每次结算 + 首次首压道痕 1 点 + 掉落（夔荒 35% 装备）', permanentKill: '不额外发铜钱/道具；仅在结局结算时统一置 permanentlyTerminated 并授予成就记录（奖励见 OPEN）' },
  },
  ['「单槽轮刷可行时薪」需实机挂机验证，本资产只给代数理论值，不宣称时薪。', '高原意识每次击杀是否可重复（终局结局不可逆后不可再触发）→ 计入受限来源。'],
));

// ---------------------------------------------------------------- 11 progression dependency graph
const depNodes = [
  { id: 'CORE5_MAPS', type: 'HISTORICAL_COMPLETION', note: '核心五图(CONTENT-04)' },
  { id: 'P7', type: 'AUTHORITY', note: 'P7 权能' },
  { id: 'XII22', type: 'MAP' },
  { id: 'PROTECTOR', type: 'BOSS' },
  { id: 'SAGE6', type: 'EVIDENCE' },
  { id: 'P8', type: 'AUTHORITY' },
  { id: 'XII23', type: 'MAP' },
  { id: 'ANC10_SUPPRESS', type: 'BOSS' },
  { id: 'P9', type: 'AUTHORITY' },
  { id: 'XII24', type: 'MAP' },
  { id: 'P10', type: 'AUTHORITY' },
  { id: 'RESEARCH_90', type: 'RESOURCE_REQUIREMENT' },
  { id: 'DAO150', type: 'RESOURCE_REQUIREMENT' },
  { id: 'TRIGGER_FINAL', type: 'TERMINAL_STATE' },
  { id: 'NODES4', type: 'TERMINAL_STATE' },
  { id: 'PLATEAU_BOSS', type: 'BOSS' },
  { id: 'SHATTER', type: 'ENDING' },
  { id: 'COPPER_COFFIN', type: 'ENDGAME_UNLOCK' },
  { id: 'SEAL_DARKNESS', type: 'ENDING' },
  { id: 'NETHERWORLD_H01_H04', type: 'OPTIONAL_PREPARATION', note: '古地府独立副线（不阻塞主线）' },
];
const depEdges = [
  { from: 'CORE5_MAPS', to: 'P7', type: 'HARD_REQUIREMENT' },
  { from: 'P7', to: 'XII22', type: 'HARD_REQUIREMENT' },
  { from: 'XII22', to: 'PROTECTOR', type: 'HARD_REQUIREMENT' },
  { from: 'PROTECTOR', to: 'P8', type: 'HARD_REQUIREMENT' },
  { from: 'SAGE6', to: 'P8', type: 'HARD_REQUIREMENT' },
  { from: 'P8', to: 'XII23', type: 'HARD_REQUIREMENT' },
  { from: 'XII23', to: 'ANC10_SUPPRESS', type: 'HARD_REQUIREMENT' },
  { from: 'ANC10_SUPPRESS', to: 'P9', type: 'HARD_REQUIREMENT' },
  { from: 'P9', to: 'P10', type: 'HARD_REQUIREMENT' },
  { from: 'P9', to: 'XII24', type: 'HARD_REQUIREMENT' },
  { from: 'ANC10_SUPPRESS', to: 'P10', type: 'HARD_REQUIREMENT' },
  { from: 'RESEARCH_90', to: 'P10', type: 'HARD_REQUIREMENT' },
  { from: 'DAO150', to: 'P10', type: 'HARD_REQUIREMENT' },
  { from: 'P10', to: 'TRIGGER_FINAL', type: 'HARD_REQUIREMENT' },
  { from: 'XII24', to: 'TRIGGER_FINAL', type: 'HARD_REQUIREMENT' },
  { from: 'TRIGGER_FINAL', to: 'NODES4', type: 'HARD_REQUIREMENT' },
  { from: 'NODES4', to: 'PLATEAU_BOSS', type: 'HARD_REQUIREMENT' },
  { from: 'PLATEAU_BOSS', to: 'SHATTER', type: 'HARD_REQUIREMENT' },
  { from: 'SHATTER', to: 'COPPER_COFFIN', type: 'REWARD_SETTLEMENT' },
  { from: 'P7', to: 'SEAL_DARKNESS', type: 'HARD_REQUIREMENT', note: '仅 mod+entered；实际 resolveVolume12Ending(seal_darkness) 无前置（OPEN P0）' },
  { from: 'NETHERWORLD_H01_H04', to: 'XII22', type: 'OPTIONAL_PREPARATION' },
];
function hasCycle(nodes, edges) {
  const indeg = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  const adj = Object.fromEntries(nodes.map((n) => [n.id, []]));
  for (const e of edges) { if (!adj[e.from] || adj[e.to] === undefined) continue; adj[e.from].push(e.to); indeg[e.to] += 1; }
  const q = Object.keys(indeg).filter((k) => indeg[k] === 0); let seen = 0;
  while (q.length) { const u = q.shift(); seen += 1; for (const v of adj[u]) { indeg[v] -= 1; if (indeg[v] === 0) q.push(v); } }
  return { acyclic: seen === nodes.length, visited: seen, total: nodes.length };
}
const hardEdges = depEdges.filter((e) => e.type === 'HARD_REQUIREMENT' || e.type === 'REWARD_SETTLEMENT');
const cyc = hasCycle(depNodes, hardEdges);
write('11-progression-dependency-graph.json', env(
  [
    S('systems/volume12System.ts', ['evaluateV12ShatterOriginReadiness','evaluateV12AuthorityTierEvidence','checkV12OperationAuthority','resolveVolume12Ending'], '7484-7671; 1642-1928; 5852-5946; 8333-8453'),
    S('data/volume12WorldData.ts', ['VOLUME12_MAPS unlockCondition','VOLUME12_ANCESTOR_BOSS_IDS','VOLUME12_DAO_TRACE_REWARD_SOURCES'], '1526-1620; 822; 5750'),
  ],
  'SOURCE_VERIFIED + 本脚本 Kahn 拓扑环检测（硬依赖子图）',
  {
    dependencyTypes: ['HARD_REQUIREMENT','OPTIONAL_PREPARATION','HISTORICAL_COMPLETION','RESOURCE_REQUIREMENT','EVIDENCE_REQUIREMENT','REWARD_SETTLEMENT'],
    nodes: depNodes,
    edges: depEdges,
    hardSubgraphCycleCheck: cyc,
    netherworldIndependence: { independent: true, evidence: '古地府 H01–H04 不在 VOLUME12_MAINLINE_MAP_IDS，XII-22..24 unlockCondition 均不引用古地府节点/首领；evaluateV12AuthorityTierEvidence 的 P0–P10 条件不含任何 H 系列节点；checkV12ShatterOriginReadiness 的 11 项不含古地府。' },
    c03c04CollectionNotHardRequired: { verified: true, evidence: 'C01–C11 仅要求 C08 十凶 10/10、C09 安澜四态、C10 六先贤印记（均为主线相关）；不要求 C03/C04 遗物、成就、称号、章节挑战。' },
    noteOnSealDarknessEdge: '依赖图中 P7→SEAL_DARKNESS 为「生产实际最小可达条件」，非设计意图；设计意图应为终局战/节点破坏后选择；该边标注为 OPEN P0。',
  },
  ['依赖图未展开 CONTENT-03/04 的全部 86 节点与子依赖（仅终局相关主干）。'],
));

// ---------------------------------------------------------------- 12 runtime reuse matrix
write('12-runtime-reuse-matrix.json', env(
  [
    S('systems/volume12C03CombatMech.ts', ['V12_C03_TEN_FIEND_IDS','V12_C03_ANLAN_IDS','init/tickC03','HUD'], '15-37; 51-158; 163-360; 764+'),
    S('systems/volume12C04CombatMech.ts', ['V12_C04_TEN_PALACE_IDS','V12_C04_BOSS_MECH_IDS','init/tickC04','HUD'], '11-35; 132-226; 252-495; 782+'),
    S('systems/volume12Content03System.ts', ['getV12C03RevivalConfig','executeV12CalmBreath','VOLUME12_C03_L2_CONTINUOUS_NODE_IDS','claimPendingV12C03Rewards'], '644-680; 1656-1711; 111; 1466-1655'),
    S('systems/volume12Content04System.ts', ['getV12C04BossMechanismConfig','getV12C04PrepStatusForBoss','VOLUME12_C04_CHAPTER_CHALLENGES','collection'], '1470-1566; 503-525; 526-582; 1405-1465'),
    S('data/volume12Content03Data.ts', ['VOLUME12_C03_* frozen configs'], 'multi'),
    S('data/volume12Content04Data.ts', ['VOLUME12_C04_* frozen configs'], 'multi'),
  ],
  'SOURCE_VERIFIED + CONFIG_VERIFIED',
  {
    c03: {
      tenFiends: { interface: 'volume12C03CombatMech.initV12C03MechState / tickV12C03CombatMechanics / getV12C03BossRuntimeModifiers', scope: '10 凶专属机制（含 revival/phoenix 等）', reuse: '可复用其 init/tick 机制容器作为「可选战前优势」参考；但被终局祖先 ID 集合排除（V12_C03_TEN_FIEND_IDS 不含祖先）', isolation: 'state.combat.c03Mech 仅对 V12_C03_TEN_FIEND_IDS/V12_C03_ANLAN_IDS 初始化', limits: '不可直接应用到 10 祖（硬编码 ID 集合）' },
      anlanTwoPhase: { interface: 'getV12C03AnlanConfig / evaluateV12C03AnlanEffectiveParams', scope: 'xiandi/jidao 二阶段', reuse: '护法安澜不在 V12_C03_ANLAN_IDS → 不复用', isolation: 'reason: V12_C03_ANLAN_IDS = {xiandi, jidao}' },
      finiteRevival: { interface: 'initV12C03RevivalState / tick / getV12C03RevivalConfig', scope: '5 类外围有限复生 (1/2/2/1/1 次, R0–R4)', reuse: '作为「有限复生」玩法可移植模板；但明确禁止用于十祖/终局（任务书与数据）', isolation: 'vol12System 十祖使用 ancestorsTracker，不读 c03Revival' },
      prepCombat: { interface: 'VOLUME12_C03_* prep config + resolveVerifiedV12C04PrepSnapshot', note: 'C03 战前准备与 C04 prep 独立' },
      calmBreath: { interface: 'executeV12CalmBreath', scope: '-15 侵蚀 / 600s 冷却，写 state.volume12.calmBreathReadyAtMs；屏蔽离线/战斗/坏结局/XII-24 终局独立战', reuse: '可直接作为终局战外准备；终局战中不可用（被屏蔽）' },
      continuousL2: { interface: 'VOLUME12_C03_L2_CONTINUOUS_NODE_IDS', scope: 'XII-14/15/16 三处持续采样', reuse: '终局循环供给参照；不得改' },
      rewardLedger: { interface: 'tryTriggerV12C03RewardSettlement / claimPendingV12C03Rewards', reuse: '合法账本/补领模式可直接参照' },
    },
    c04: {
      tenPalaces: { interface: 'initV12C04MechState / tickV12C04CombatMechanics / getV12C04BossMechanismConfig', scope: '10 殿亲随机制（V12_C04_TEN_PALACE_IDS）', reuse: '可作为十祖独立机制的「架构模板」（C03 机制 + 准备削减）；但不得直接套用其准备/证据到终局硬依赖', isolation: '仅 V12_C04_* ID 初始化' },
      wanDiWarden: { interface: 'VOLUME12_C04_CORE_BOSS_MECHANICS v12_boss_core_city_warden', scope: '万帝镇守使' },
      palaceEmperor: { interface: 'v12_boss_core_palace_emperor (C04)', scope: '镇殿仙帝三档增幅' },
      abyssProjection: { interface: 'v12_boss_core_consciousness_echo (三相波谱)', scope: 'XII-21 投影，与高原意识本体隔离' },
      puzzles: { interface: 'K03/K05/K06/K09/K10（VOLUME12_C04_PUZZLES）', scope: '独立削弱机关', note: '不越权授予终局准备（K04 零授予）；终局尚无类似机关' },
      evidence: ['古棺研究证据（XII-20）', '意识波谱证据（XII-21）'],
      chapterChallenges: { interface: 'VOLUME12_C04_CHAPTER_CHALLENGES / getV12C04ChapterChallengeStatus', scope: '可选成就式挑战，不阻塞主线' },
      collection: { interface: 'VOLUME12_C04_RELICS/ACHIEVEMENTS/TITLES + syncV12C04CollectionTitles', scope: '12 遗物/3 成就/2 称号，零属性' },
      hud: { interface: 'getV12C04CombatHudSnapshot / combat-v12-c04-hud', reuse: '终局可参照但当前无十祖专属 HUD 机制徽标（见 13）' },
    },
    designImplications: {
      reusableAsOptionalPrep: ['C03 战前准备与静心调息（场外）', 'C04 十殿准备 K03/K05/K06/K09/K10（作为可选削弱参考，不得成为十祖硬锁）'],
      terminalHardLocksToAvoid: ['不得把遗物/称号/章节挑战/隐藏事件转为终局必要项（当前 C01–C11 未包含）'],
      cannotDirectlyReuse: ['C03 复生不得写入十祖账本', 'C04 十殿机制不得直接套用于高原意识本体'],
    },
  },
  ['以上为复用事实与技术边界；未设计新始祖机制（按任务书仅给事实）。'],
));

// ---------------------------------------------------------------- 13 terminal UI
write('13-terminal-ui-inventory.json', env(
  [
    S('components/Volume12View.tsx', ['十祖状态格','终局触发资格','破源窗口 HUD','节点卡','双结局按钮','11 项条件列表'], '2694-2760; 2761-2860; 2795-2830; 2870-2975; 2977-3020'),
    S('App.tsx', ['onTriggerAltarBattle','onAttackAltarNode','onReopenAltarWindow','onRetreatAltarBattle','onResolveEnding','shatter confirm modal'], '4534-4567; 4627-4650; 5070-5095'),
  ],
  'SOURCE_VERIFIED（组件源码直读）；未执行浏览器渲染（本轮未启动浏览器环境）',
  {
    components: ['Volume12View.tsx', 'App.tsx（接线）', 'CombatView.tsx（无终局专属 HUD，见 GAP）', 'ExplorationView.tsx'],
    panels: [
      { name: '终局状态面板', present: true, where: 'Volume12View 2660-2760（总览卡）', fields: ['最终战触发资格', '当前结局', '终局只读', '缺失项', '11 项条件计数'] },
      { name: '十祖状态展示', present: true, where: 'Volume12View 2694-2724', content: '每祖名称 + 待迎战/已压制 N 次/已压制 N 次·复生 M 次/已彻底寂灭' },
      { name: '本源节点展示', present: true, where: 'Volume12View 2804-2830', content: '4 个节点卡：剩余/已摧毁 + nodeHp[i]/9e28 血条 + 攻击按钮' },
      { name: '破源窗口 HUD', present: true, where: 'Volume12View 2775-2800', content: 'sourceBreakWindowSec.toFixed(1) + 真实伤害/99.9%减伤状态', historicalGapStatus: 'RESOLVED（已存在窗口秒数与状态显示；缺独立「窗口闭合次数/高原修复中」指示 → 见 GAP-UI-02）' },
      { name: '高原意识修复状态', present: 'partial', where: '仅在窗口闭合时通过 lastPhaseBanner 日志提示；UI 无独立修复/窗口关闭计数展示（windowCloseCounterCount 未被 UI 读取）', gap: 'GAP-UI-02' },
      { name: '研究进度', present: true, where: 'Volume12View 研究轨道区块（既有）' },
      { name: 'P8/P9/P10', present: true, where: 'Volume12View 权限总览（既有）+ 终局触发资格' },
      { name: '永久击杀状态', present: true, where: '十祖状态格「已彻底寂灭」' },
      { name: '终局战斗重开', present: true, where: 'retreat+tigger 按钮；已撤回后可再次触发' },
      { name: '暂封黑暗 / 重创本源 / 坏结局只读', present: true, where: '2876-2905 / 2940-2970；只读禁用 isTerminalReadOnly' },
    ],
    buttons: [
      { label: 'XII-24 主动触发最终战（路线A·强攻破源）', callback: 'onTriggerAltarBattle("force") → triggerAltarFinalBattle', disabledRule: 'isTerminalReadOnly', requiresFrontendGate: false, backendGate: 'P10 + readyForAltarTrigger + M24 + unlocked' },
      { label: 'XII-24 主动触发最终战（路线B·借先贤之力）', callback: 'onTriggerAltarBattle("sages")', backendGate: '同上 + 6 先贤印记' },
      { label: '攻击本源节点（×4）', callback: 'onAttackAltarNode(i) → attackAltarSourceNode(d, i, derived.atk)', disabledRule: '节点已毁/只读（源码 2804-2830）' },
      { label: '先贤共鸣重开破源窗口', callback: 'onReopenAltarWindow → reopenAltarBreakWindowWithSageResonance', disabledRule: '仅 isTerminalReadOnly；后端校验窗口/冷却/次数' },
      { label: '安全撤回祭坛外围', callback: 'onRetreatAltarBattle → retreatAltarFinalBattle' },
      { label: '结算结局①·暂封黑暗', callback: 'onResolveEnding("seal_darkness") → resolveVolume12Ending（无确认弹窗、无前置禁用）', status: 'P0 直接触发路径（OPEN）' },
      { label: '结算真结局②·永久破源', callback: 'onResolveEnding("shatter_origin") → 若 ready 则弹确认框（v12-ending-confirm-submit）再 resolve', status: '有确认弹窗 + 后端 Fail-Closed' },
    ],
    missingFeedback: ['高原意识 4 阶段机制徽标 / 十祖机制文本在战斗 HUD 中无专属展示（CombatView 无 v12-c05 HUD；v12MechanismTag 未在 CombatView 渲染）', '节点攻击无冷却/窗口剩余时间的即时提示（需手动刷新）', '无窗口闭合次数与修复累计展示'],
    misleadingCopy: ['map.specialResources 中「十大始祖独立机制战」为文案承诺，但当前 10 祖无独立机制（SOURCE_VERIFIED）。', 'XII-23 description「普通击杀会触发始祖重聚复活」——实际仅为 5400s 通用 Boss 刷新（无独立复生过程）。'],
    browserSmoke: { executed: false, reason: '本轮以源码核验 + 既有组件 SSR 测试为基础，未启动浏览器（未执行 Chromium 实机冒烟）' },
  },
  ['UI 文本是否被真实渲染由源码与既有 SSR 测试推知，未在本轮额外渲染截图验证。'],
));

// ---------------------------------------------------------------- 14 ending boundary
write('14-ending-boundary-inventory.json', env(
  [
    S('systems/volume12System.ts', ['resolveVolume12Ending','checkV12CopperCoffinLordUnlock','syncVolume12Progress','grantV12Ach'], '8333-8453; 7687-7721; 8455-8630; 8602-8622'),
    S('systems/questSystem.ts', ['checkAndGrantAchievements'], '431-458'),
    S('components/Volume12View.tsx', ['ending buttons'], '2876-2975'),
    S('App.tsx', ['onResolveEnding'], '4627-4650; 5070-5095'),
    S('data/volume12WorldData.ts', ['VOLUME12_ENDING_RULES','VOLUME12_ACHIEVEMENTS'], '635-655; 5677-5725'),
    S('data/endgameBossData.ts', ['special_boss_copper_coffin_lord'], '1177-1210'),
    S('tools/audit-xii-content05/ending_probe.mjs', ['runtime probe'], null),
  ],
  'SOURCE_VERIFIED + RUNTIME_VERIFIED（ending_probe：低成长 G1/P7 直接 seal_darkness 成功；sync 探针验证成就/奖励差量）',
  {
    endings: [
      { id: 'seal_darkness', label: '暂封黑暗', irreversible: false, triggerCondition: 'resolveVolume12Ending(state,"seal_darkness") 仅要求 mod+entered 且非不可逆/未只读、未处于 corruption/shatter；无 C01–C11 前置', stateField: 'volume12.endingReached / endingHistory / endingLocked(false)', flags: ['flag_v12_ending_seal_darkness'], rewards: '无铜钱/无属性/无成就/无称号', achievements: [], titles: [], saveBehavior: 'endingReached=seal_darkness（可再单向升级 shatter_origin），altarFinalBattle.active=false', unlockNext: '不授予铜棺前置（copperCoffinLordPrereqUnlocked=false）', issues: ['P0 直接触发路径（OPEN）', '无结局奖励（OPEN）'] },
      { id: 'shatter_origin', label: '重创本源（真结局）', irreversible: true, triggerCondition: 'evaluateV12ShatterOriginReadiness(state).ready（C01–C11 全部）且当前结局可升级；UI 有确认弹窗', stateField: 'endingReached=shatter_origin, endingLocked=true, endingHistory 含 shatter_origin', flags: ['flag_v12_ending_shatter_origin','flag_v12_copper_coffin_lord_prereq'], rewards: '成就 ach_v12_true_ending_shatter_origin 记录被授予（grantV12Ach）；但该成就的 rewardCopper 200,000,000 与 rewardAttrPoints 300 未发放（仅 checkAndGrantAchievements 发放的 6 个老成就走铜钱/属性点；grantV12Ach 只 push 数组）', achievements: ['ach_v12_true_ending_shatter_origin（仅记录，奖励漏发）'], titles: [], saveBehavior: '全局只读终局态（checkGlobalSaveWriteAccess 阻断后续写入）', unlockNext: 'copperCoffinLordPrereqUnlocked=true 且 checkV12CopperCoffinLordUnlock.unlockedViaV12TrueEnding=true（要求 shatter_origin+flag+readiness.ready）' },
      { id: 'corruption_ending', label: '侵蚀堕化', irreversible: true, note: '在线侵蚀≥100 由 settleV12CorruptionExposure 触发并由 ensureV12BadEndingAuthorityNormalized 归一化；只读锁定。' },
    ],
    historicalIssues: [
      { id: 'HIST-SEAL-01', issue: '暂封黑暗是否仍存在 P0 直接触发路径', status: 'OPEN', evidence: 'resolveVolume12Ending(seal_darkness) 无前置（8343-8452）；Volume12View 2880/2945 按钮仅按 isTerminalReadOnly 禁用；ending_probe caseA：P7 低成长未达成任何 C01–C11 的 state 调用成功（ok:true, endingHistory=[seal_darkness]）。' },
      { id: 'HIST-ACH-01', issue: '结局成就奖励是否仍存在漏发', status: 'PARTIALLY_RESOLVED', evidence: '成就会被记录（syncVolume12Progress 8621 grantV12Ach）；但 grantV12Ach 仅 push 数组不发铜钱/属性点（8602-8607），而 checkAndGrantAchievements 只处理 6 个旧成就（questSystem 452-457）→ ach_v12_true_ending_shatter_origin 的 200M/300 点奖励未发放。ending_probe caseB: copperDelta=0（另：手动改 ending 后 sync 被归一化回滚，故 achievementsHas=false，进一步确认不能旁路）。' },
      { id: 'HIST-COFFIN-01', issue: '铜棺之主战力及掉落鸿沟', status: 'OPEN', evidence: 'special_boss_copper_coffin_lord HP 3.14e39 / ATK 8.57e36 / DEF 3.95e36（endgameBossData 1177+; globalBalanceData 98 目标值）；G6 真实面板 atk 8.66e28 → 单击差 ~3.6e10 倍；G6 无法在常规时间击杀（非本阶段修复项，CONTENT-06 边界 → CONTENT-05 前置约束）。' },
    ],
    content06Boundary: { belongsTo: ['seal_darkness 前置条件（是否要求完成终局战/节点破坏）', '结局奖励/成就补发', '铜棺之主战力/掉落平衡', '终局后内容'], blocksContent05LegalPath: true, note: 'P0 seal_darkness 直接路径影响 CONTENT-05 终局流程设计（需先冻结结局前置），标记为 CONTENT-05 前置约束。' },
  },
  ['ending_probe caseB 未能通过手动设置 ending 触发 syncVolume12Progress 的成就记录（归一化回滚），奖励漏发结论主要依据源码（grantV12Ach 无发钱分支）与成就定义字段。'],
));

// ---------------------------------------------------------------- 15 content gap matrix
const gaps = [
  { issueId: 'GAP-P0-01', mapId: 'xii_m24_primordial_ultimate_altar', system: 'ending', description: '暂封黑暗可在未进行终局战/无任何 C01–C11 前置时由 UI 直接结算（低成长 P7 可触发），构成严重终局流程绕过', evidence: 'volume12System 8333-8452；Volume12View 2880/2945；ending_probe caseA ok=true', impact: '终局内容可被跳过，CONTENT-05 合法流程被旁路', severity: 'P0', plannedGap: false, blocksContent05: true, suggestedStage: 'CONTENT-06（但需在 CONTENT-05 DESIGN 前冻结前置）' },
  { issueId: 'GAP-P1-01', mapId: 'xii_m23_ten_ancestor_oblivion_hall', system: 'ancestor_revival', description: '十大始祖无独立战斗机制：10/10 仅有共享 phases 配置 + v12MechanismTag 文本；系统无按祖先 ID 的机制分支', evidence: '02 资产 mechanismReadAtRuntime；combatSystem/volume12System 无 ancestors 机制分支；v12MechanismTag 仅 C03/C04 formalMechanismTag 使用', impact: '始祖差异化缺失，CONTENT-05 核心内容空白', severity: 'P2', plannedGap: true, blocksContent05: false, suggestedStage: 'CONTENT-05' },
  { issueId: 'GAP-P1-02', mapId: 'xii_m23_ten_ancestor_oblivion_hall', system: 'ancestor_revival', description: '十祖「高原复生」仅有通用 Boss 5400s 刷新 + revivalObservedCount 计数，无独立复生流程/复生时点/复生提示；permanentlyTerminated 仅在破源结局后置位', evidence: 'volume12System 7361-7405；combatSystem getEffectiveRespawnSec；无独立 revive 计时字段', impact: '「暂时击败→复生→永久击杀」状态机在体验上不可感知，难以支撑 CONTENT-05', severity: 'P1', plannedGap: false, blocksContent05: true, suggestedStage: 'CONTENT-05' },
  { issueId: 'GAP-P1-03', mapId: 'xii_m24_primordial_ultimate_altar', system: 'ending', description: '真结局成就 ach_v12_true_ending_shatter_origin（200M 铜钱/300 属性点）奖励未发放，仅记录成就 ID', evidence: 'volume12System 8602-8621；questSystem 431-458；ending_probe', impact: '终局奖励结算缺失；玩家预期落差', severity: 'P1', plannedGap: false, blocksContent05: false, suggestedStage: 'CONTENT-06' },
  { issueId: 'GAP-P2-01', mapId: 'all(22/23/24)', system: 'exploration', description: '终局三图各仅 1 个调查节点、0 支线、0 机关、0 隐藏事件、0 重复节点；XII-22 仅 1 Boss + 1 普通怪', evidence: '01 资产；VOLUME12_NODES 4936-4963', impact: '内容密度 C/B，玩家可探索内容几乎为零', severity: 'P2', plannedGap: true, blocksContent05: false, suggestedStage: 'CONTENT-05' },
  { issueId: 'GAP-P2-02', mapId: 'xii_m22/xii_m23/xii_m24', system: 'economy', description: '终局 Boss 位阶与真实成长面板严重失配：G3（半步祭道九重）atk 3.04e28 → 护法 0.4s、十祖 2.1–4.9s（夔荒 23.1s）；G6 高原意识 3.9s；十祖 9/10 无掉落、仅铜钱/经验/修为', evidence: '09 资产 combat rows', impact: '终局战斗缺乏挑战性，经济产能过剩', severity: 'P2', plannedGap: false, blocksContent05: false, suggestedStage: 'BALANCE（CONTENT-05 数值冻结）' },
  { issueId: 'GAP-P2-03', mapId: 'xii_m24_primordial_ultimate_altar', system: 'ui', description: '破源窗口 HUD 已显示秒数与双状态与节点血条；缺「窗口闭合次数/高原修复累计/干扰阻断状态」独立指示；CombatView 无终局专属 HUD（十祖机制/高原 4 阶段徽标）', evidence: 'Volume12View 2775-2830；windowCloseCounterCount 未被 UI 引用；CombatView 无 v12-c05 HUD', impact: '反馈不足，机制透明度低', severity: 'P2', plannedGap: false, blocksContent05: false, suggestedStage: 'CONTENT-05' },
  { issueId: 'GAP-P2-04', mapId: 'xii_m22/xii_m23', system: 'content_copy', description: '文案误导：XII-23 specialResources 宣称「十大始祖独立机制战」、description 宣称「普通击杀会触发始祖重聚复活」，实际无独立机制、仅通用刷新', evidence: 'volume12WorldData 1581-1590', impact: '玩家与策划预期错位', severity: 'P2', plannedGap: false, blocksContent05: false, suggestedStage: 'CONTENT-05' },
  { issueId: 'GAP-P2-05', mapId: 'xii_m24_primordial_ultimate_altar', system: 'terminal_gate', description: '高原意识合法挑战的 C02 要求「祭道深耕（order 12）」，而 P10 只要求道痕 150/三研究 90；G5（祭道稳固/P10）可满足 P10 并触发终局战却被 C02 阻断，终局触发与高原意识门槛不一致', evidence: 'evaluateV12ShatterOriginReadiness 7512-7513 & combatSystem 190-215；09 资产 G5 行', impact: '玩家达 P10 仍无法挑战最终 Boss（须额外突破），需 DESIGN 明确是否预期', severity: 'P2', plannedGap: false, blocksContent05: false, suggestedStage: 'CONTENT-05 DESIGN' },
  { issueId: 'GAP-P3-01', mapId: 'n/a', system: 'historical', description: '历史遗留：27 项默认 npm test 失败基线、B33/B34 性能波动、Windows CSV 换行导致 B35 偶发、浏览器验收 BLOCKED_BY_BROWSER_ENVIRONMENT（继承基线，未在本次重跑）', evidence: '前序阶段交接记录（历史报告）', impact: '测试基线噪声；不影响本次只读审计结论', severity: 'P3', plannedGap: false, blocksContent05: false, suggestedStage: '维护' },
  { issueId: 'GAP-P3-02', mapId: 'xii_m22..24', system: 'docs', description: '终局三图 specialResources 与实际实现不一致（文本 vs 配置）需随 CONTENT-05 同步文档', evidence: '01 资产', impact: '文档维护', severity: 'P3', plannedGap: false, blocksContent05: false, suggestedStage: 'CONTENT-05' },
];
write('15-content-gap-matrix.json', env(
  [
    S('docs/reports/Stage-XII-CONTENT-04-FINAL.md', ['inherited baseline'], null),
    S('docs/design/volume12/content05/baseline/*.json', ['01..14 assets'], null),
  ],
  '汇总本阶段 01–14 资产 + 源码/运行时证据',
  {
    summary: { total: gaps.length, P0: gaps.filter((g) => g.severity === 'P0').length, P1: gaps.filter((g) => g.severity === 'P1').length, P2: gaps.filter((g) => g.severity === 'P2').length, P3: gaps.filter((g) => g.severity === 'P3').length, planned: gaps.filter((g) => g.plannedGap).length, blockingContent05Design: gaps.filter((g) => g.blocksContent05).length },
    gaps,
    plannedContent05Scope: ['十大始祖独立机制（当前仅共享三阶段）', '十祖高原复生玩法（当前仅通用刷新）', '终局三图探索/支线/机关/隐藏内容（当前各 1 节点）', '4 枚本源节点个体差异/顺序（当前索引 0..3 无 ID/名）', '破源窗口 HUD/终局战斗 HUD 深化'],
  },
  [],
));

// ---------------------------------------------------------------- audit-progress
write('audit-progress.json', {
  schemaVersion: '1.0',
  stage: 'Stage XII-CONTENT-05-AUDIT-01',
  productionCommit: SHA,
  productionTree: TREE,
  parentBranch: 'audit/xii-content-04-final',
  auditBranch: 'audit/xii-content-05-baseline-01',
  currentWorkPackage: 'WP-06 综合报告、验证与Git交付（进行中）',
  completedWorkPackages: ['WP-01', 'WP-02', 'WP-03', 'WP-04', 'WP-05'],
  generatedAssets: ['01-map-production-inventory.json','02-ancestor-production-inventory.json','03-altar-boss-production-inventory.json','04-ancestor-revival-state-machine.json','05-altar-terminal-state-machine.json','06-primordial-source-node-inventory.json','07-research-authority-matrix.json','08-player-growth-panel-baseline.json','09-combat-engine-baseline.json','10-resource-economy-baseline.json','11-progression-dependency-graph.json','12-runtime-reuse-matrix.json','13-terminal-ui-inventory.json','14-ending-boundary-inventory.json','15-content-gap-matrix.json'],
  sourcesRead: ['src/game/systems/volume12System.ts','src/game/systems/combatSystem.ts','src/game/systems/bossPhaseEngine.ts','src/game/systems/questSystem.ts','src/game/systems/statsSystem.ts','src/game/systems/v12ScalingMath.ts','src/game/systems/volume12Content03System.ts','src/game/systems/volume12Content04System.ts','src/game/systems/volume12C03CombatMech.ts','src/game/systems/volume12C04CombatMech.ts','src/game/data/volume12WorldData.ts','src/game/data/volume12Content03Data.ts','src/game/data/volume12Content04Data.ts','src/game/data/titlesData.ts','src/game/data/endgameBossData.ts','src/game/data/globalBalanceData.ts','src/components/Volume12View.tsx','src/App.tsx','src/game/stage_xii_content_04_final.test.ts','src/game/stage_xii_content_04_impl_b.test.ts','src/game/testHelpers/v12TestHelpers.ts','docs/reports/Stage-XII-CONTENT-04-FINAL.md'],
  testsExecuted: [
    { name: 'extract.mjs（终局三图/怪物/道痕/研究/成就/称号原始提取）', command: 'node --import tsx tools/audit-xii-content05/extract.mjs', status: '完成' },
    { name: 'runtime.mjs（六档真实面板 + 72 场景战斗基准）', command: 'node --import tsx tools/audit-xii-content05/runtime.mjs', status: '完成：47 LEGAL_RUNTIME_TESTED / 24 BLOCKED_BY_AUTHORITY / 1 BLOCKED_BY_TERMINAL_STATE；无 NaN/Infinity；无 TIMEOUT' },
    { name: 'ending_probe.mjs（结局直触与奖励探测）', command: 'node --import tsx tools/audit-xii-content05/ending_probe.mjs', status: '完成：caseA ok=true（P0 直接路径）；caseB 奖励/成就核查' },
  ],
  unverifiedItems: ['未执行浏览器实机冒烟（无浏览器环境）', '未执行完整 470 项第十二卷测试 / npm test（零源码改动，按任务书不强制）', '未逐项重放玩家从核心五图到祭道境的完整成长路线', '离线战斗结算边界未逐场景复跑（仅在线引擎 + 源码核验）', '强化资源成本未逐级核算'],
  currentBlockers: ['无（本地可完成全部只读审计与提交；远端推送权限待最终核验）'],
  nextStep: '撰写 docs/reports/Stage-XII-CONTENT-05-AUDIT-01.md，执行 JSON 解析校验、git diff --check、零源码修改核验、提交并推送 origin/audit/xii-content-05-baseline-01',
});
console.log('assets written');
