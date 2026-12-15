// Stage XII-CONTENT-03-AUDIT-01 — read-only audit generator (production registry extraction).
// No business source is modified; this script only reads data modules and produces machine-readable evidence.
import fs from 'node:fs';
import path from 'node:path';
const V = await import('../src/game/data/volume12WorldData.ts');
const CS = await import('../src/game/systems/combatSystem.ts');
const OUT = 'docs/reports/Stage-XII-CONTENT-03-AUDIT-01-data';

const MAP_IDS = [
  'xii_m10_grey_fog_border','xii_m11_eternal_sacrifice_war_plain','xii_m12_era_samsara_sea',
  'xii_m13_huang_solitary_battle_ruins','xii_m14_ominous_infection_plain',
  'xii_m15_ten_fiends_corruption_domain','xii_m16_jidao_severed_mountain',
];
const ALL_PERIPHERY = [...MAP_IDS, 'xii_m17_ancestor_slumber_gate'];
const MONSTERS = V.VOLUME12_MONSTERS;
const MON_LIST = Object.values(MONSTERS);
const NODES = V.VOLUME12_NODES;
const QUESTS = V.VOLUME12_QUESTS;
const MAPS = V.VOLUME12_MAPS;
const NPC = V.VOLUME12_NPCS;
const PUZZLES = V.VOLUME12_PUZZLES;
const GATHER = V.VOLUME12_GATHERING_ACTIONS;
const RECIPES = V.VOLUME12_RECIPES;
const TEN_IDS = [...V.VOLUME12_TEN_FIEND_IDS];

const writeJson = (name, obj) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 2) + '\n');
const mapRef = (id) => `src/game/data/volume12WorldData.ts VOLUME12_MAPS.${id}`;

function normReward(r) {
  if (!r) return {};
  const out = { copper: r.copper ?? 0 };
  if (r.items?.length) out.items = r.items.map(i => ({ itemId: i.itemId, count: i.count ?? null, chance: i.chance ?? null }));
  if (r.plotFlags?.length) out.plotFlags = [...r.plotFlags];
  if (r.techniqueId) out.techniqueId = r.techniqueId;
  if (r.randomStatBonusPct) out.randomStatBonusPct = r.randomStatBonusPct;
  if (r.cultivationXp !== undefined) out.cultivationXp = r.cultivationXp;
  return out;
}

// ---------- 1) map content inventory ----------
const mapInventory = { generatedFrom: 'production registry (volume12WorldData.ts)', maps: [] };
for (const id of ALL_PERIPHERY) {
  const m = MAPS[id];
  const nodes = NODES.filter(n => n.mapId === id);
  const quests = QUESTS.filter(q => q.requiredMapId === id);
  const monsters = MON_LIST.filter(x => x.mapId === id);
  const puzzles = Object.values(PUZZLES).filter(p => p.mapId === id);
  const gatherDeclared = (m.gatheringIds ?? []).map(gid => {
    const act = GATHER.find(g => g.id === gid);
    return { id: gid, declaredOnMap: true, actionReqMapId: act?.reqMapId ?? null, actuallyAvailableHere: act?.reqMapId === id, output: act?.outputItemId ?? null, reqLevel: act?.reqLevel ?? null };
  });
  const gatherActual = GATHER.filter(g => g.reqMapId === id).map(g => ({ id: g.id, skillId: g.skillId, reqLevel: g.reqLevel, durationSec: g.durationSec, outputItemId: g.outputItemId, outputQty: g.outputQty, rareDrop: g.rareDrop ?? null }));
  const npcs = Object.values(NPC).filter(n => n.mapId === id).map(n => ({ id: n.id, name: n.name, role: n.role, services: n.services, shopItems: n.shopItems ?? [] }));
  const dao = V.VOLUME12_DAO_TRACE_REWARD_SOURCES.filter(s => s.mapId === id).map(s => ({ id: s.id, amount: s.amount, category: s.category, triggerType: s.triggerType, triggerTargetId: s.triggerTargetId, label: s.label }));
  const research = V.VOLUME12_RESEARCH_NATURAL_SOURCES.filter(s => {
    const node = NODES.find(n => n.id === s.triggerTargetId);
    const q = QUESTS.find(x => x.id === s.triggerTargetId);
    const b = MONSTERS[s.triggerTargetId];
    return (node && node.mapId === id) || (q && q.requiredMapId === id) || (b && b.mapId === id);
  }).map(s => ({ id: s.id, track: s.track, pctGain: s.pctGain, triggerType: s.triggerType, triggerTargetId: s.triggerTargetId, label: s.label }));
  const recipesUsingMapMaterials = RECIPES.filter(r => r.ingredients?.some(ing => (gatherActual.some(g => g.outputItemId === ing.itemId) || gatherDeclared.some(g => g.output === ing.itemId)))).map(r => r.id);

  const inventory = {
    id, code: m.v12MapCode, name: m.name, regionGroup: m.regionGroup, regionOrder: m.regionOrder, v12MapRole: m.v12MapRole,
    zoneType: m.zoneType, dangerLevel: m.dangerLevel, recommendedRealmIndex: m.recommendedRealmIndex, recommendedPower: m.recommendedPower,
    sourceLocation: mapRef(id),
    description: m.description, flavorText: m.flavorText ?? null, regionTheme: m.regionTheme, worldHierarchyPath: m.worldHierarchyPath,
    specialRuleSummary: m.specialRuleSummary, specialResources: m.specialResources ?? [],
    v12CorruptionRatePerMin: m.v12CorruptionRatePerMin, v12CorruptionEnvMult: m.v12CorruptionEnvMult,
    minAuthority: V.VOLUME12_MAP_MIN_AUTHORITY[id] ?? null,
    prereqMapIds: m.prereqMapIds ?? [], unlockCondition: m.unlockCondition ?? null,
    gatheringIdsDeclared: m.gatheringIds ?? [],
    gatheringDeclaredAudit: gatherDeclared,
    gatheringActionsActuallyOnMap: gatherActual,
    npcs,
    nodes: nodes.map(n => ({
      id: n.id, title: n.title, category: n.category ?? 'main', actionType: n.actionType ?? 'investigate',
      observationDurationSec: n.observationDurationSec ?? null, mapId: n.mapId,
      requiredFlags: n.requiredFlags ?? [], requiredNodes: n.requiredNodes ?? null, requiredQuestStarted: n.requiredQuestStarted ?? null,
      requiredDefeatedBossId: n.requiredDefeatedBossId ?? null, puzzleId: n.puzzleId ?? null,
      summary: n.summary ?? null, narrative: n.narrative ?? null, rewards: normReward(n.rewards),
      repeatable: Boolean(n.repeatable), cooldownSec: n.cooldownSec ?? null, repeatRewards: n.repeatRewards ?? null,
      status: 'registered',
    })),
    quests: quests.map(q => ({ id: q.id, type: q.type, title: q.title, requiredMapId: q.requiredMapId, objectives: q.objectives, rewards: normReward(q.rewards), prereqQuestId: q.prereqQuestId ?? null, description: q.description ?? null })),
    puzzles,
    monsters: monsters.map(x => ({ id: x.id, name: x.name, tier: x.tier, level: x.level, hp: x.hp, atk: x.atk, def: x.def, attackSpeed: x.attackSpeed, respawnSec: x.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(x), isTenFiend: TEN_IDS.includes(x.id), phasesCount: (x.phases ?? []).length, mechanismTag: x.v12MechanismTag ?? null })),
    monsterCounts: {
      normal: monsters.filter(x => x.tier === 'normal').length,
      elite: monsters.filter(x => x.tier === 'elite').length,
      boss: monsters.filter(x => x.tier === 'boss').length,
      tenFiends: monsters.filter(x => TEN_IDS.includes(x.id)).length,
    },
    daoTraceSources: dao, daoSubtotal: dao.reduce((a, d) => a + d.amount, 0),
    researchNaturalSources: research,
    recipesUsingMapGatherMaterials: recipesUsingMapMaterials,
    contentCapabilities: {
      mainlineQuests: quests.filter(q => q.type === 'main').length,
      sideQuests: quests.filter(q => q.type === 'side').length,
      hiddenEvents: nodes.filter(n => (n.category ?? 'main') === 'hidden').length,
      repeatableNodes: nodes.filter(n => n.repeatable).length,
      puzzles: puzzles.length,
    },
    statusFlags: {
      registered: true,
      reachableInProductionRegistry: true,
      executableMainline: quests.length > 0 && nodes.length > 0,
      hasDedicatedUniqueMechanic: monsters.some(x => (x.phases ?? []).length > 0) || nodes.some(n => n.repeatable),
    },
  };
  mapInventory.maps.push(inventory);
}
writeJson('map-content-inventory.json', mapInventory);

// ---------- 2) quest & story inventory ----------
const questInv = { generatedFrom: 'production registry', timeline: [], quests: [], nodesNarrative: [], npcs: [], chronicle: [] };
for (const q of QUESTS.filter(x => x.id.startsWith('q_v12_ch4') || x.id.startsWith('q_v12_ch5') || x.id === 'q_v12_ch7_01_altar_periphery')) {
  questInv.quests.push({
    id: q.id, type: q.type, chapter: q.chapter ?? null, title: q.title, giverNpcId: q.giverNpcId ?? null,
    prereqQuestId: q.prereqQuestId ?? null, requiredMapId: q.requiredMapId, description: q.description ?? null,
    objectives: q.objectives, rewards: normReward(q.rewards), sourceLocation: 'src/game/data/volume12WorldData.ts VOLUME12_QUESTS.' + q.id,
  });
}
for (const id of Object.keys(MAPS).filter(k => /^xii_m(1[0-9]|2[0-4])_/.test(k))) {
  const m = MAPS[id];
  questInv.chronicle.push({ mapId: id, code: m.v12MapCode, name: m.name, regionTheme: m.regionTheme, description: m.description, flavorText: m.flavorText ?? null, specialRuleSummary: m.specialRuleSummary });
}
for (const n of NODES.filter(n => /^xii_m1[0-7]_/.test(n.mapId))) {
  questInv.nodesNarrative.push({ id: n.id, mapId: n.mapId, title: n.title, category: n.category ?? 'main', actionType: n.actionType ?? 'investigate', observationDurationSec: n.observationDurationSec ?? null, summary: n.summary ?? null, narrative: n.narrative ?? null, rewards: normReward(n.rewards) });
}
for (const n of Object.values(NPC)) questInv.npcs.push({ id: n.id, name: n.name, role: n.role, mapId: n.mapId, greeting: n.greeting ?? null, services: n.services ?? [], shopItems: n.shopItems ?? [] });
questInv.storyFlags = {
  mapUnlockChain: ALL_PERIPHERY.map(id => ({ map: id, unlock: MAPS[id].unlockCondition })),
  keyFlagsFromQuests: questInv.quests.filter(q => q.rewards.plotFlags?.length).map(q => ({ quest: q.id, flags: q.rewards.plotFlags })),
};
writeJson('quest-and-story-inventory.json', questInv);

// ---------- 3) monster mechanism inventory ----------
const monsterInv = { generatedFrom: 'production registry + combatSystem/bossPhaseEngine static scan', monsters: [] };
for (const x of MON_LIST.filter(m => /^xii_m(1[0-7]|2[0-4])_/.test(m.mapId) || m.id === 'v12_boss_anlan_altar_protector' || m.id === 'v12_boss_plateau_consciousness')) {
  const phases = (x.phases ?? []).map(p => ({
    phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct,
    lockHpAtThreshold: p.lockHpAtThreshold ?? null, atkMult: p.atkMult ?? null, defMult: p.defMult ?? null,
    attackSpeedMult: p.attackSpeedMult ?? null, dmgReductionBonus: p.dmgReductionBonus ?? null,
    shieldHpRatio: p.shieldHpRatio ?? null, invulnerableSec: p.invulnerableSec ?? null,
    onEnterHealRatio: p.onEnterHealRatio ?? null, onEnterCorruptionGain: p.onEnterCorruptionGain ?? null,
    onEnterNarrative: p.onEnterNarrative ?? null, playerOutputDebuff: p.playerOutputDebuff ?? null, periodicHeal: p.periodicHeal ?? null,
    skills: p.skills ?? [],
  }));
  monsterInv.monsters.push({
    id: x.id, name: x.name, title: x.title ?? null, tier: x.tier, mapId: x.mapId, level: x.level,
    hp: x.hp, atk: x.atk, def: x.def, attackSpeed: x.attackSpeed, hitRate: x.hitRate ?? null, dodgeRate: x.dodgeRate ?? null,
    ignoreDefRate: x.ignoreDefRate ?? null, ignoreDodgeRate: x.ignoreDodgeRate ?? null, critDmgReduction: x.critDmgReduction ?? null,
    respawnSec: x.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(x),
    bossCategory: x.bossCategory ?? null, bossRealmLabel: x.bossRealmLabel ?? null, isV12PlateauEntity: Boolean(x.isV12PlateauEntity),
    isTenFiend: TEN_IDS.includes(x.id), tenFiendOrdinal: TEN_IDS.includes(x.id) ? TEN_IDS.indexOf(x.id) + 1 : null,
    v12MechanismTag: x.v12MechanismTag ?? null,
    mechanismExecutedByEngine: phases.length > 0,
    mechanismExecutionLevel: phases.length > 0 ? 'generic-phase-engine (isMultiPhaseMonster → initBossPhaseRuntimeState/applyDamageWithPhaseLocks/advanceBossMechanics)' : 'descriptive-tag-only (no phases; v12MechanismTag not read by any production system)',
    phases, prereqBossId: x.prereqBossId ?? null, requiredPlotFlags: x.requiredPlotFlags ?? [], requiredPlotFlagLabels: x.requiredPlotFlagLabels ?? {},
    onDefeatPlotFlags: x.onDefeatPlotFlags ?? [],
    drops: x.drops ?? [], talentDrops: x.talentDrops ?? [],
    minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[x.id] ?? V.VOLUME12_MAP_MIN_AUTHORITY[x.mapId] ?? null,
    xpReward: x.xpReward ?? null, copperReward: x.copperReward ?? null, description: x.description ?? null,
    skills: x.skills ?? [],
  });
}
writeJson('monster-mechanism-inventory.json', monsterInv);

// ---------- 4) ten fiends & anlan ----------
const tenAudit = { tenFiendIdsRegistered: TEN_IDS, tenFiendSetSize: TEN_IDS.length, tenFiends: [], anlan: {}, altarRelation: {}, completionFlags: {} };
for (const [i, fid] of TEN_IDS.entries()) {
  const m = MONSTERS[fid];
  tenAudit.tenFiends.push({
    ordinal: i + 1, id: fid, name: m.name, title: m.title ?? null, mapId: m.mapId, level: m.level, hp: m.hp, atk: m.atk, def: m.def,
    attackSpeed: m.attackSpeed, ignoreDefRate: m.ignoreDefRate ?? null, ignoreDodgeRate: m.ignoreDodgeRate ?? null, critDmgReduction: m.critDmgReduction ?? null,
    respawnSec: m.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(m),
    mechanismTag: m.v12MechanismTag ?? null, phases: m.phases ?? [], mechanismExecuted: (m.phases ?? []).length > 0,
    minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[fid] ?? null,
    prereqBossId: m.prereqBossId ?? null, requiredPlotFlags: m.requiredPlotFlags ?? [], onDefeatPlotFlags: m.onDefeatPlotFlags ?? [],
    drops: m.drops ?? [], questRefs: QUESTS.filter(q => q.objectives.some(o => o.targetId === fid)).map(q => q.id),
    daoSource: V.VOLUME12_DAO_TRACE_REWARD_SOURCES.find(s => s.triggerTargetId === fid)?.id ?? null,
    isV12TenFiendFlagDefinedOnMonster: m.isV12TenFiend ?? null,
  });
}
for (const id of ['v12_boss_anlan_xiandi','v12_boss_anlan_jidao','v12_boss_anlan_altar_protector']) {
  const m = MONSTERS[id];
  tenAudit.anlan[id] = {
    name: m.name, title: m.title ?? null, mapId: m.mapId, level: m.level, hp: m.hp, atk: m.atk, def: m.def, attackSpeed: m.attackSpeed,
    respawnSec: m.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(m),
    bossCategory: m.bossCategory ?? null, bossRealmLabel: m.bossRealmLabel ?? null,
    mechanismTag: m.v12MechanismTag ?? null, phases: m.phases ?? [], mechanismExecuted: (m.phases ?? []).length > 0,
    prereqBossId: m.prereqBossId ?? null, requiredPlotFlags: m.requiredPlotFlags ?? [], requiredPlotFlagLabels: m.requiredPlotFlagLabels ?? {},
    onDefeatPlotFlags: m.onDefeatPlotFlags ?? [], drops: m.drops ?? [],
    minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[id] ?? null, description: m.description ?? null,
    daoSource: V.VOLUME12_DAO_TRACE_REWARD_SOURCES.find(s => s.triggerTargetId === id)?.id ?? null,
    researchSource: V.VOLUME12_RESEARCH_NATURAL_SOURCES.find(s => s.triggerTargetId === id)?.id ?? null,
    questRefs: QUESTS.filter(q => q.objectives.some(o => o.targetId === id)).map(q => q.id),
  };
}
tenAudit.altarRelation = {
  m22MapId: 'xii_m22_myriad_ancestor_altar_periphery', m22MinAuthority: V.VOLUME12_MAP_MIN_AUTHORITY['xii_m22_myriad_ancestor_altar_periphery'],
  altarProtectorId: 'v12_boss_anlan_altar_protector', altarProtectorRespawnSec: MONSTERS.v12_boss_anlan_altar_protector.respawnSec,
  altarProtectorMechanismTag: MONSTERS.v12_boss_anlan_altar_protector.v12MechanismTag, altarProtectorPhases: MONSTERS.v12_boss_anlan_altar_protector.phases ?? [],
  altarProtectorNoPhaseDefined: (MONSTERS.v12_boss_anlan_altar_protector.phases ?? []).length === 0,
  relatedFlags: { xiandi: MONSTERS.v12_boss_anlan_xiandi.onDefeatPlotFlags, jidao: MONSTERS.v12_boss_anlan_jidao.onDefeatPlotFlags, altar: MONSTERS.v12_boss_anlan_altar_protector.onDefeatPlotFlags ?? [] },
  verifiedAnlanStateFn: 'resolveVerifiedV12AnlanState (volume12WorldData.ts:770) requires flags or defeatedBosses evidence for P1/P2/altar',
  note: 'XII-22 altar protector is a separate boss entry (v12_boss_anlan_altar_protector) reusing the 安澜 motif; there is no runtime link from m16 anlan_jidao to the m22 protector beyond narrative/flags.',
};
tenAudit.completionFlags = {
  tenFiendsAllCleared: { flag: 'flag_v12_ten_fiends_all_cleared', grantSite: 'volume12System.recordV12CombatVictory (all 10 in tenFiendsDefeated)', alsoQuestReward: 'q_v12_ch5_03_anlan_severed_mt rewards.plotFlags' },
  jidaoAnlanDefeated: { flag: 'flag_v12_jidao_anlan_defeated', grantSite: 'v12_boss_anlan_jidao.onDefeatPlotFlags + recordV12CombatVictory branch' },
  ch5BufferComplete: { flag: 'flag_v12_ch5_buffer_complete', grantSite: 'q_v12_ch5_04_slumber_gate rewards.plotFlags (map xii_m17)' },
  achievement: 'ach_v12_ten_fiends_and_anlan (VOLUME12_ACHIEVEMENTS)',
};
writeJson('ten-fiends-and-anlan-audit.json', tenAudit);

// ---------- 5) reusable engine capabilities ----------
const reuse = {
  generatedFrom: 'static source audit of production systems (read-only)',
  capabilities: [
    { id: 'generic-multiphase-boss', name: '通用多阶段Boss引擎', files: ['src/game/systems/bossPhaseEngine.ts','src/game/systems/combatSystem.ts'], entryPoints: ['isMultiPhaseMonster','initBossPhaseRuntimeState','applyDamageWithPhaseLocks','advanceBossMechanics','tickBossPhaseTimers','simulateOfflineMultiPhaseBossEncounter'], features: ['hpThresholdPct 阶段阈值','lockHpAtThreshold 锁血','shieldHpRatio 护盾','invulnerableSec 无敌窗','dmgReductionBonus 阶段减伤','atkMult/defMult/attackSpeedMult','onEnterHealRatio 阶段回血(=复苏类机制)','onEnterNarrative','playerOutputDebuff 周期输出压制(含 activeWhileShieldOnly/startImmediately)','periodicHeal 周期回血','skills 阶段技能'], limits: ['此引擎仅对 xii_m10~m16 中定义了 phases 的 3 个 Boss（天凤、安澜仙帝、祭道安澜）生效','其余7位十凶仅有 v12MechanismTag 描述文本，无任何生产代码读取该字段','通道专属削弱 evaluateV12ChannelBossAttenuation 仅覆盖前三篇3位守关仙帝'], reuseConditions: 'CONTENT-03 新增 Boss 只需在生产注册的 MonsterDefinition.phases 填写冻结阶段定义即可自动在线/离线生效；若要标签化机制（十凶风格）必须新增阶段或专用钩子，不能只写 v12MechanismTag' },
    { id: 'periodic-heal', name: '周期回血机制', files: ['src/game/systems/bossPhaseEngine.ts'], entryPoints: ['advanceBossMechanics'], features: ['periodicHeal.cycleSec / hpRatio','上限 monster.hp 截断','通道衰减 periodicHealMult（仅通道Boss）'], limits: ['非通道Boss无削弱乘区'], reuseConditions: '可直接为 CONTENT-03 Boss 配 periodicHeal；如需削弱需扩展 attenuations（当前只覆盖3个通道Boss id）' },
    { id: 'revival-by-phase-lock', name: '锁血+阶段回血式“复苏”', files: ['src/game/systems/bossPhaseEngine.ts'], entryPoints: ['applyDamageWithPhaseLocks'], features: ['phase.hpThresholdPct<1 + lockHpAtThreshold=true → 强制锁血到阈值','同阶段 onEnterHealRatio ≤0.35 → 立即回复','channelTotals.revivals 计数（仅当 runtime.channelTotals 初始化）'], limits: ['仅支持锁血后即时回血，不支持“死亡后强制复活到百分比并继续战斗”的独立语义（需 phases 阈值>0 且目标血量必须仍≥1）','无独立 revivalCount 上限字段；单次性依赖仅有一个回血阶段','channelTotals 仅在存在 periodicHeal 或 playerOutputDebuff 的阶段时初始化（bossPhaseEngine.ts:63）'], reuseConditions: '十凶/复制类外围复生可复用“1% 锁血+onEnterHealRatio”实现一次性重生；若要求“击杀后原地复活并保留阶段”，需新增少量引擎字段（GPT 设计决策）' },
    { id: 'repeatable-node-cooldown', name: '可重复探索节点与独立冷却', files: ['src/game/systems/explorationSystem.ts','src/game/data/soulRiverData.ts','src/game/data/tombCryptData.ts','src/game/data/fourPolesData.ts'], features: ['node.repeatable + cooldownSec + repeatRewards','repeatableCooldowns 每节点独立','startTimedExploration + 离线结算上一次已启动探索'], limits: ['xii_m10~m16 无任何 repeatable 节点（全部仅1个主线 timed_observation）'], reuseConditions: '可直接复用；数据驱动，不需改引擎' },
    { id: 'multistage-puzzle-engine', name: '多阶段机关/谜题引擎', files: ['src/game/systems/explorationSystem.ts','src/game/data/fourPolesData.ts','src/game/data/soulRiverData.ts','src/game/data/tombCryptData.ts'], features: ['stages[] 顺序推进、错答反馈、重试','跨图拒绝、WDCS1 进度保存','唯一完成奖励，stage false 检查'], limits: ['xii_m10~m16 无任何 puzzle；已有 6 个 puzzle 仅覆盖前三篇/古地府'], reuseConditions: '数据驱动；CONTENT-03 若设机关可直接注册' },
    { id: 'hidden-event-dialogue', name: '隐藏事件/NPC 对话节点', files: ['src/game/systems/explorationSystem.ts','src/game/data/soulRiverData.ts','src/game/data/tombCryptData.ts','src/game/data/fourPolesData.ts'], features: ['category hidden + npc_dialogue + encounterReplies + requiredFlags','节点一次性 plotFlags'], limits: ['xii_m10~m16 无 hidden 节点'], reuseConditions: '可直接复用' },
    { id: 'quest-recognition', name: '先探后接/任务追认', files: ['src/game/systems/questSystem.ts'], features: ['syncQuestProgress 对已完成节点/击杀追认','acceptQuest 前置检测'], limits: ['老节点无节点级任务门（历史兼容）'], reuseConditions: '可直接复用；建议新内容显式填前置' },
    { id: 'unique-relic-and-collection', name: '唯一遗物与收藏成就', files: ['src/game/systems/volume12System.ts','src/game/data/*Data.ts'], features: ['xiiRelics 唯一账本、channelCollections、syncV12CollectionAchievements、零属性称号 syncV12CollectionTitle'], limits: ['仅覆盖9件三通道遗物；外围无遗物/收藏定义'], reuseConditions: '可扩展 channelCollections 或新增独立收藏分组（GPT 设计决策）' },
    { id: 'corruption-and-purification', name: '侵蚀/净蚀系统', files: ['src/game/systems/volume12System.ts','src/components/Volume12View.tsx','src/App.tsx'], features: ['settleV12CorruptionExposure（在线 0-100、离线封顶60）','getV12CorruptionResistance（被动+功法+印记+研究，封顶0.85）','evaluateV12CorruptionEnvMultiplier（L1封网/铭文/腰带/戒指乘区，封底0.55）','useV12PurificationPill（消耗品，40/65点，在线专属）','purifyV12CorruptionSafely（免费-40，无冷却无消耗）'], limits: ['purifyV12CorruptionSafely 无冷却/消耗/权限限制 → 免费无限净蚀'], reuseConditions: '各图只需配置 v12CorruptionRatePerMin/v12CorruptionEnvMult 即生效；免费净蚀缺口需 GPT 决定是否收紧' },
    { id: 'offline-settlement', name: '离线结算', files: ['src/game/systems/offlineSystem.ts'], features: ['calculateAndApplyOfflineProgress、simulateOfflineMultiPhaseBossEncounter、isV12OnlineOnlyEndgameTarget(仅 v12_boss_plateau_consciousness)','离线侵蚀封顶60','离线不自动消耗净蚀丹药'], limits: ['前置 Boss/安澜二阶段等允许离线？需权限层 checkV12OperationAuthority 与 onlineOnly 名单判定'], reuseConditions: '新 Boss 若不进 ONLINE_ONLY 名单即可离线结算（沿用本卷规则）' },
    { id: 'growth-authority-dao-research', name: 'R29成长/道痕/研究权威账本', files: ['src/game/data/volume12WorldData.ts','src/game/systems/volume12System.ts'], features: ['VOLUME12_R29_STAGE_BREAKTHROUGH_REQS、VOLUME12_DAO_TRACE_REWARD_SOURCES(150)、VOLUME12_RESEARCH_NATURAL_SOURCES、VOLUME12_RESEARCH_MATERIAL_ACTIONS、resolveVerifiedV12AuthorityEvidence 防伪造'], limits: ['道痕总和已封顶150；新增内容不得再发道痕/研究百分比否则破坏权威账本'], reuseConditions: 'CONTENT-03 不得新增权威道痕或研究百分比来源' },
  ],
};
writeJson('reusable-engine-capabilities.json', reuse);

// ---------- 6) static L2 data for CSV/report ----------
const l2Item = V.VOLUME12_ITEMS['mat_v12_primordial_l2_sample'];
const reqs = V.VOLUME12_R29_STAGE_BREAKTHROUGH_REQS;
const stageKeys = ['r29_half_jidao_4','r29_half_jidao_5','r29_half_jidao_6','r29_half_jidao_7','r29_half_jidao_8','r29_half_jidao_9','r29_jidao_initial','r29_jidao_steady','r29_jidao_deep'];
const breakthroughL2 = stageKeys.map(k => ({ key: k, label: reqs[k].targetLabel, l2: (reqs[k].requiredItems ?? []).find(i => i.itemId === 'mat_v12_primordial_l2_sample')?.count ?? 0, minAuthority: V.VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY[k], conditions: reqs[k] }));
const researchL2 = V.VOLUME12_RESEARCH_MATERIAL_ACTIONS.filter(a => a.costItems.some(c => c.itemId === 'mat_v12_primordial_l2_sample')).map(a => ({ id: a.id, track: a.track, label: a.label, perRun: a.costItems.find(c => c.itemId === 'mat_v12_primordial_l2_sample').count, maxRuns: a.maxRuns, total: a.costItems.find(c => c.itemId === 'mat_v12_primordial_l2_sample').count * a.maxRuns, minPct: a.minTrackPct ?? null, minAuthority: V.VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY[a.id] }));
const l2Supply = [];
// node
const m14node = NODES.find(n => n.id === 'node_v12_m14_isolation_sampling');
l2Supply.push({ id: m14node.id, kind: 'one_time_node', mapId: m14node.mapId, minAuthority: V.VOLUME12_MAP_MIN_AUTHORITY[m14node.mapId], qty: (m14node.rewards.items ?? []).find(i => i.itemId === 'mat_v12_primordial_l2_sample')?.count ?? 0, respawnSec: null });
for (const x of MON_LIST) {
  const d = (x.drops ?? []).find(dr => dr.itemId === 'mat_v12_primordial_l2_sample');
  if (!d) continue;
  l2Supply.push({ id: x.id, kind: x.tier === 'boss' ? 'boss_kill_drop' : 'elite_kill_drop', name: x.name, mapId: x.mapId, minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[x.id] ?? V.VOLUME12_MAP_MIN_AUTHORITY[x.mapId], chance: d.chance, minQty: d.minQty, maxQty: d.maxQty, respawnSec: x.respawnSec ?? null, effectiveRespawnSec: CS.getEffectiveRespawnSec(x) });
}
const l2Data = {
  item: { id: l2Item.id, name: l2Item.name, description: l2Item.description, sourceHint: l2Item.sourceHint },
  breakthroughDemandTotal: breakthroughL2.reduce((a, b) => a + b.l2, 0),
  breakthrough: breakthroughL2,
  researchDemandTotal: researchL2.reduce((a, b) => a + b.total, 0),
  research: researchL2,
  totalDemand: breakthroughL2.reduce((a, b) => a + b.l2, 0) + researchL2.reduce((a, b) => a + b.total, 0),
  supply: l2Supply,
  totalOneTimeSupply: l2Supply.filter(s => s.kind === 'one_time_node').reduce((a, b) => a + b.qty, 0),
};
writeJson('l2-resource-analysis-raw.json', l2Data);

// CSV
const csvEscape = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s; };
const csvLines = [];
csvLines.push(['section','id_or_checkpoint','label','authority','required_or_produced_L2','qty_or_range','condition_or_respawn','notes'].join(','));
for (const b of breakthroughL2) csvLines.push(['demand_breakthrough', b.key, b.label, b.minAuthority, b.l2, 'permanent', JSON.stringify({ minDaoTraceInsight: b.conditions.minDaoTraceInsight, minTenFiendsDefeated: b.conditions.minTenFiendsDefeated ?? null, requireAnlanXiandiDefeated: b.conditions.requireAnlanXiandiDefeated ?? null, requireAnlanJidaoDefeated: b.conditions.requireAnlanJidaoDefeated ?? null, requiredUnlockedMapId: b.conditions.requiredUnlockedMapId ?? null, requireAltarProtectorCleared: b.conditions.requireAltarProtectorCleared ?? null, minSageMarks: b.conditions.minSageMarks ?? null, minAllResearchPct: b.conditions.minAllResearchPct ?? null, minSuppressedAncestors: b.conditions.minSuppressedAncestors ?? null }), 'R29内部进阶消耗'].map(csvEscape).join(','));
for (const r of researchL2) csvLines.push(['demand_research', r.id, r.label, r.minAuthority, r.total, `${r.perRun} x ${r.maxRuns}`, `minTrackPct=${r.minPct}`, `track=${r.track}`].map(csvEscape).join(','));
csvLines.push(['demand_total','TOTAL_L2_DEMAND','R29进阶177 + 研究动作22', '', l2Data.totalDemand, '永久累计', '', '仅统计当前生产配置的全部L2消耗;无其它L2配方或装备消耗'].map(csvEscape).join(','));
for (const s of l2Supply) csvLines.push(['supply', s.id, s.name ?? 'XII-14 隔离采样节点', s.minAuthority, s.kind === 'one_time_node' ? s.qty : `${s.minQty}-${s.maxQty} x ${s.chance}`, s.qty ?? `${s.minQty}-${s.maxQty}`, s.kind === 'one_time_node' ? '一次性节点' : `每次击杀掉落; 有效重生 ${s.effectiveRespawnSec}s (raw ${s.respawnSec})`, s.kind === 'one_time_node' ? 'mapId=' + s.mapId : 'mapId=' + s.mapId].map(csvEscape).join(','));
const checkpoints = [
  ['P2 进入 XII-10', 'P2', 0, '三条主通道完成+dao>=15', '进入外围无需L2'],
  ['P3 进入 XII-14 (首次)', 'P3', 0, '第四篇外围主线+dao>=40', '半祭二/三重只用L1;P3无L2硬需求'],
  ['首次挑战十凶', 'P3', 0, '十凶boss minAuthority=P3', '无L2门槛'],
  ['首次挑战仙帝安澜', 'P3', 0, 'v12_boss_anlan_xiandi minAuthority=P3', '首杀掉落1-2 L2(P3即可反复击杀,有效重生3600s)'],
  ['P4 (十凶试锋)', 'P4', 0, '6十凶+安澜仙帝+采样/解析节点+dao>=55', 'P4本身不消耗L2;此后可开half_jidao_4(2 L2)与祭道安澜(2-4 L2/杀)'],
  ['首次挑战祭道安澜', 'P4', 2, 'half_jidao_4需2 L2且需先败安澜仙帝', 'XII-14节点一次性+2刚好满足half_jidao_4'],
  ['P5 (轮回调查)', 'P5', 0, '10十凶+祭道安澜+XII-17启封+dao>=80', '无额外L2'],
  ['P6 (复活机制解析)', 'P6', 0, 'XII-18/19全节点+core boss+dao>=90', '无L2'],
  ['P7 (核心断脉/祭坛外围)', 'P7', 0, '研究 意识75/原初20/复活60 + 双极互证 + dao>=103', '原初20 = m05 5 + m14 10 + 祭道安澜 5 (无需L2);或 L1解析30'],
  ['P8 (六印会盟)', 'P8', 0, 'XII-22节点+护法安澜+6印+dao>=120', '护法安澜(P7, 3-5 L2/杀, 重生3600s) + 狂信诡帝(0.4x1)'],
  ['P9 (祭道初阶准入)', 'P9', 8, '三研究>=75 + 镇压>=1始祖(P8 Boss) + dao>=130', '原初75: 20自然+L1 30=50, 需L2解析4次=8 L2 → 82%'],
  ['R29 祭道初成突破 (P9)', 'P9', 30, 'r29_jidao_initial', '需30 L2; P9时仅能靠安澜/护法反复击杀(每轮~60分钟)'],
  ['P10 (终极祭坛准入)', 'P10', 10, '三研究>=90 + 十祖10/10 + dao150 + XII-23/24节点', '原初90需L2解析5次=10 L2(50+40); 深处合成可再+10需额外8 L2'],
  ['R29 祭道稳固/深耕', 'P9/P10', 90, 'r29_jidao_steady 40 + r29_jidao_deep 50', '全部靠安澜/护法/高原意识反复击杀(高原意识 P10 5-8/杀, 重生5400s)'],
];
for (const c of checkpoints) csvLines.push(['checkpoint', c[0], c[3], c[1], c[2], '', c[4], ''].map(csvEscape).join(','));
fs.writeFileSync(path.join(OUT, 'l2-resource-supply-demand.csv'), csvLines.join('\n') + '\n');

// ---------- 7) progression dependency graph ----------
const pg = { generatedFrom: 'production registry (authority specs, R29 breakthrough reqs, quest/map unlock, bosses, research)', nodes: [], edges: [], findings: [] };
const addNode = (id, type, label, extra = {}) => pg.nodes.push({ id, type, label, ...extra });
const addEdge = (from, to, label) => pg.edges.push({ from, to, label });
for (const lvl of V.VOLUME12_AUTHORITY_LEVELS) { addNode(lvl, 'authority', lvl); }
for (const id of ALL_PERIPHERY) addNode(id, 'map', MAPS[id].name, { minAuthority: V.VOLUME12_MAP_MIN_AUTHORITY[id] });
for (const q of QUESTS.filter(x => x.id.startsWith('q_v12_ch4') || x.id.startsWith('q_v12_ch5'))) addNode(q.id, 'quest', q.title, { requiredMapId: q.requiredMapId, prereqQuestId: q.prereqQuestId ?? null });
for (const [k, v] of Object.entries(V.VOLUME12_RESEARCH_MATERIAL_ACTION_MAP)) addNode(k, 'research_action', v.label, { minAuthority: V.VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY[k] });
for (const k of stageKeys) addNode(k, 'r29_stage', reqs[k].targetLabel, { minAuthority: V.VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY[k] });
for (const f of TEN_IDS) addNode(f, 'boss', MONSTERS[f].name, { minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[f] });
for (const b of ['v12_boss_anlan_xiandi','v12_boss_anlan_jidao','v12_boss_periphery_war_emperor','v12_boss_anlan_altar_protector']) addNode(b, 'boss', MONSTERS[b].name, { minAuthority: V.VOLUME12_BOSS_MIN_AUTHORITY[b], prereqBossId: MONSTERS[b].prereqBossId ?? null });
// map unlocks
for (const id of ALL_PERIPHERY) {
  const m = MAPS[id];
  for (const p of m.prereqMapIds ?? []) addEdge(p, id, 'prereqMap');
  if (m.unlockCondition?.completeQuestId) addEdge(m.unlockCondition.completeQuestId, id, 'completeQuest');
  if (m.unlockCondition?.requiredPlotFlags) for (const f of m.unlockCondition.requiredPlotFlags) addEdge(f, id, 'requiredPlotFlag');
  addEdge(V.VOLUME12_MAP_MIN_AUTHORITY[id], id, 'minAuthority');
}
// quest chain
for (const q of QUESTS.filter(x => x.id.startsWith('q_v12_ch4') || x.id.startsWith('q_v12_ch5'))) {
  if (q.prereqQuestId) addEdge(q.prereqQuestId, q.id, 'prereqQuest');
  addEdge(q.requiredMapId, q.id, 'requiredMap');
  for (const o of q.objectives) addEdge(o.targetId, q.id, 'objective:' + o.type);
  for (const f of (q.rewards?.plotFlags ?? [])) addEdge(q.id, f, 'grantsFlag');
}
// bosses & gates
for (const b of ['v12_boss_anlan_xiandi','v12_boss_anlan_jidao','v12_boss_periphery_war_emperor','v12_boss_anlan_altar_protector']) {
  const m = MONSTERS[b];
  if (m.prereqBossId) addEdge(m.prereqBossId, b, 'prereqBoss');
  if (m.requiredPlotFlags) for (const f of m.requiredPlotFlags) addEdge(f, b, 'requiredPlotFlag');
  if (m.mapId) addEdge(m.mapId, b, 'locatedInMap');
}
for (const f of TEN_IDS) {
  const m = MONSTERS[f];
  if (m.mapId) addEdge(m.mapId, f, 'locatedInMap');
  addEdge(V.VOLUME12_BOSS_MIN_AUTHORITY[f], f, 'minAuthority');
}
// authority evidence gating (from evaluateV12AuthorityTierEvidence)
const authReq = {
  P1: ['任一主通道完整贯通','dao>=5'],
  P2: ['三主通道完整贯通','dao>=15'],
  P3: ['flag_v12_ch4_periphery_complete','node_v12_m13_huang_solitary_projection','v12_boss_periphery_war_emperor','dao>=40'],
  P4: ['>=6 ten fiends','v12_boss_anlan_xiandi','node_v12_m14_isolation_sampling','node_v12_m15_fiend_dao_analysis','dao>=55'],
  P5: ['10 ten fiends','v12_boss_anlan_jidao','flag_v12_ch5_buffer_complete','node_v12_m17_unseal_core_gate','dao>=80'],
  P6: ['XII-18/19 全4节点','v12_boss_core_palace_emperor','dao>=90'],
  P7: ['node_v12_m20_revival_circuit_study','node_v12_m21_consciousness_spectrum','flag_v12_ch6_core_complete','flag_v12_revival_research_done','node_v12_m21_deep_vein_cross_verify','consciousness>=75','primordial>=20','revival>=60','dao>=103'],
  P8: ['node_v12_m22_sage_assembly_altar','v12_boss_anlan_altar_protector','6 sage marks','dao>=120'],
  P9: ['>=1 suppressed ancestor (v12_boss_ancestor_*)','min research >=75','dao>=130'],
  P10: ['10 ancestors suppressed','node_v12_m23_revival_trace_verify','node_v12_m24_coffin_ash_probe','min research >=90','dao>=150'],
};
for (const [lvl, list] of Object.entries(authReq)) for (const item of list) addEdge(item, lvl, 'evidenceForAuthority');
// R29 stage gates
for (const k of stageKeys) {
  const r = reqs[k];
  addEdge(V.VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY[k], k, 'minAuthority');
  if (r.requiredUnlockedMapId) addEdge(r.requiredUnlockedMapId, k, 'requiredUnlockedMap');
  if (r.requireAnlanXiandiDefeated) addEdge('v12_boss_anlan_xiandi', k, 'requireBoss');
  if (r.requireAnlanJidaoDefeated) addEdge('v12_boss_anlan_jidao', k, 'requireBoss');
  if (r.requireAltarProtectorCleared) addEdge('v12_boss_anlan_altar_protector', k, 'requireBoss');
  addEdge('mat_v12_primordial_l2_sample', k, `cost:${r.requiredItems?.[0]?.count ?? 0}`);
  addEdge('mat_v12_primordial_l1_fragment', k, `costL1:${r.requiredItems?.[0]?.count ?? 0}`);
}
for (const r of researchL2) {
  addEdge(r.minAuthority, r.id, 'minAuthority');
  addEdge('mat_v12_primordial_l2_sample', r.id, `cost:${r.perRun}x${r.maxRuns}`);
}
for (const k of Object.keys(V.VOLUME12_RESEARCH_MATERIAL_ACTION_MAP)) {
  const a = V.VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[k];
  for (const c of a.costItems) addEdge(c.itemId, k, `cost:${c.count}`);
  if (a.requiredCompletedNodeId) addEdge(a.requiredCompletedNodeId, k, 'requiredCompletedNode');
}
pg.findings = [
  { id: 'DEP-01', severity: 'info', text: 'P3~P8 的权威证据链均可由前置地图/任务/Boss 满足，无强制 L2/研究硬门槛（P7 原初20可由 m05 5 + m14 10 + 祭道安澜 5 达成）。' },
  { id: 'DEP-02', severity: 'P1', text: 'P9(祭道初阶) 前置要求三研究≥75%，其中原初75必需 L2 解析(L2解析4次=8 L2, 单次2 L2)；P9 之时 L2 仅来自可重复击杀安澜/护法(有效重生 3600s) 与一次性节点2，存在明显时间门槛（需至少 4 轮 60 分钟重生或 2 轮多 Boss）。' },
  { id: 'DEP-03', severity: 'P1', text: 'R29 半祭四重→祭道深耕累计消耗 L2 177(突破)+22(研究)=199；一次性产出仅2，其余全部依赖 Boss 反复击杀(击杀掉落不设一次性标记)，属重度重复刷取而非硬锁死。' },
  { id: 'DEP-04', severity: 'info', text: '古地府独立于 P1-P8：P7 复活研究60可由主线 m06/m11/core_palace/m20/q_ch6_03/m20_dissect 自然满65达成；但 VOLUME12_RESEARCH_NATURAL_SOURCES 中仍含4条 H 地图来源(共30% 复活研究)，古地府档案与轮回破妄印只做加速、非强制。' },
  { id: 'DEP-05', severity: 'P1', text: '十凶中仅 诡异·天凤（v12_boss_fiend_heavenly_phoenix）定义了 phases（2阶段：不祥涅槃/黑炎重生, 35%阈值锁血+20%护盾+攻速/攻击×1.2），其余 9 位十凶仅 v12MechanismTag 文本、无 phases；安澜仙帝/祭道安澜也各定义了 2 个 phases（护盾/减伤与50%锁血/55%锁血）。v12MechanismTag 在全仓生产代码中无任何读取点（仅类型定义与数据）。' },
  { id: 'DEP-06', severity: 'P2', text: 'XII-14 地图 unlockCondition 同时要求 completeQuestId=q_v12_ch4_04_huang_projection 与其自身奖励的 flag_v12_ch4_periphery_complete，属冗余一致、不冲突；XII-17 unlock 要求 q_v12_ch5_03 完成且该任务已要求 10 凶 + 安澜二阶段。' },
  { id: 'DEP-07', severity: 'P2', text: 'XII-15 地图声明 gatheringIds=[gather_v12_demon_core_hunt]，但该采集动作 reqMapId=xii_m14；XII-11 声明 gather_v12_grey_fog_wood 而动作 reqMapId=xii_m10；XII-14 声明 gather_v12_spirit_herb( reqMapId=xii_m12)。声明与真实可执行地图不一致。' },
  { id: 'DEP-08', severity: 'P2', text: 'VOLUME12_DAO_TRACE_REWARD_SOURCES 中章节注释小计（第四篇22/第五篇40/累计82等）与逐条实际金额（第四篇23/第五篇42/合计150）不一致，仅注释陈旧，运行时按 amount 逐条累加未受影响。' },
];
writeJson('progression-dependency-graph.json', pg);

// ---------- 8) corrosion audit ----------
const corr = {
  generatedFrom: 'production config + static source scan',
  constants: { V12_CORRUPTION_OFFLINE_CAP: 60, V12_CORRUPTION_BAD_ENDING_THRESHOLD: 100, V12_CORRUPTION_RESIST_CAP: 0.85, envMultFloor: 0.55 },
  formula: 'rawDelta = (elapsedSec/60) * map.v12CorruptionRatePerMin * (1 - resist) * envMult; online clamp [0,100], offline clamp to <=60 (never crosses 100)',
  maps: ALL_PERIPHERY.map(id => ({ id, code: MAPS[id].v12MapCode, name: MAPS[id].name, ratePerMin: MAPS[id].v12CorruptionRatePerMin, envMult: MAPS[id].v12CorruptionEnvMult, minAuthority: V.VOLUME12_MAP_MIN_AUTHORITY[id] })),
  resistance: { passive: 'R29 canonical stage passiveCorruptionResist (volume12System.getV12PassiveRealmResistance)', active: ['tech_immortal_sutra/tech_v10_origin_stele_sutra +0.25','tech_eternal_immortality 或 flag_v12_sage_diguan_shihao_mark +0.25','tech_tahua_free_method 或 flag_v12_sage_huang_mark +0.20','primordialResearch.plateauConsciousnessStudied +0.05'], cap: 0.85 },
  envMultFactors: ['L1封网 verified (m18/m19 4 nodes) x0.75','铭文 insc_cor_amber_seal on core/altar/h04 maps x0.82','腰带 eq_v12_t2_samsara_purify_belt x0.90','戒指 eq_v12_t2_nether_account_ring on netherworld/m20/m21 x0.92','floor 0.55'],
  purification: {
    pills: ['pill_v12_clear_origin_elixir (-40, recipe P0: herb x2 + soul_sand x2; shop 5,000,000 copper)','pill_v12_pure_lotus_dew (-65, recipe P2: herb x3 + L1 x2; shop 800 spirit stones)','useV12PurificationPill: online only, refuses during offline settlement, writeGate respected'],
    freePurify: {
      function: 'purifyV12CorruptionSafely(state, amount=40, now?) @ src/game/systems/volume12System.ts:6485',
      caller: 'src/App.tsx:4484 onPurifyCorruption → purifyV12CorruptionSafely(d, 40)',
      uiButton: 'src/components/Volume12View.tsx:933 "免费静心净蚀 (-40)" (enabled whenever not terminal read-only)',
      gateAudit: { requiresMod: true, requiresWriteAccess: true, consumesItem: false, cooldown: false, authority: false, mapRestriction: false, dailyCap: false },
      verdict: 'STILL_EXISTS — unlimited free -40 corruption reduction with no cost/cooldown/authority limit',
      repro: 'In Volume12View (not terminal read-only), click 免费静心净蚀 repeatedly: each click calls purifyV12CorruptionSafely(state,40) → v12Corruption = max(0, cur-40), no inventory deduction, no cooldown.',
    },
  },
  offline: 'offline settlement uses settleV12CorruptionExposure with isOffline=true → capped at 60, cannot trigger bad ending; offline never auto-uses purification pills',
  badEndingProtection: 'settleV12CorruptionExposure online when nextVal>=100 & no shatter_origin → commitV12OnlineCorruption100Lock; terminal read-only enforced via checkGlobalSaveWriteAccess; synthesize T? (bad-ending write protection verified in CONTENT-02 FINAL)',
};
writeJson('corrosion-and-purification-audit.json', corr);

// ---------- 9) maturity matrix CSV ----------
const maturity = [
  ['xii_m10_grey_fog_border','XII-10 灰雾边境','C','1 main node,1 quest(ch4_01),1 normal mob,1 NPC(shop),gather wood; no side/hidden/repeat/puzzle; boss none','进入外围首图：地图/任务/商店/采集/侵蚀可用；但无独特玩法、无Boss','外围起点，可复用公共系统加节点/机关'],
  ['xii_m11_eternal_sacrifice_war_plain','XII-11 万古祭战原','D','1 main node,1 quest(ch4_02),1 elite(复生诡异仙王); no gathering action actually available (declared gather req m10)','仅过渡/解锁 m12','无采集可用、无Boss；需补内容'],
  ['xii_m12_era_samsara_sea','XII-12 纪元轮回海','C','1 main node,1 quest(ch4_03 → tech_eternal_immortality),1 boss(万古祭战诡异仙帝,无phases),gather herb; no side/hidden/repeat/puzzle','具备地图/任务/Boss/探索/采集基础配置，但Boss无阶段无机制、无独特玩法','补Boss机制与支线/隐藏'],
  ['xii_m13_huang_solitary_battle_ruins','XII-13 荒帝独战遗址','D','1 main node,1 quest(ch4_04),0 monsters','仅剧情与解锁缓冲入口；无战斗/采集','需补战斗/探索内容'],
  ['xii_m14_ominous_infection_plain','XII-14 不祥侵染原','B','1 main node(给L2x2),1 quest(ch5_01),1 normal mob,2 boss(九幽獓/打神石,纯tag),gather demon_core_hunt + herb; no side/hidden/repeat/puzzle','有首批十凶与L2采样但无机制','十凶机制化(GPT设计)'],
  ['xii_m15_ten_fiends_corruption_domain','XII-15 十凶堕化域','B','1 main node,1 quest(ch5_02),4 bosses(天角蚁/鲲鹏/真龙/天凤;仅天凤有2阶段),declared gather points to m14','4凶仅天凤有阶段,其余tag-only','补十凶机制与玩法纵深'],
  ['xii_m16_jidao_severed_mountain','XII-16 祭道断界山','B','1 main node,1 quest(ch5_03),4 bosses(麒麟/雷帝/蛄/九叶剑草 tag-only)+安澜仙帝(2phases)+祭道安澜(2phases)','安澜两阶段可执行；四凶tag-only','补四凶机制、L2产出与再战关系'],
];
const header = 'mapId,name,grade,existingContent,evidenceNote,recommendation';
const csv = [header, ...maturity.map(r => r.map(csvEscape).join(','))].join('\n') + '\n';
fs.writeFileSync(path.join(OUT, 'content-maturity-matrix.csv'), csv);

// ---------- 10) revival mechanism audit ----------
const tombPhases = (await import('../src/game/data/tombCryptData.ts')).tombCryptPhases;
const soulPhases = (await import('../src/game/data/soulRiverData.ts')).soulRiverPhases;
const fourPhases = (await import('../src/game/data/fourPolesData.ts')).fourPolesPhases;
const revivalAudit = {
  generatedFrom: 'production registry + static source scan (bossPhaseEngine.ts, combatSystem.ts, offlineSystem.ts)',
  question: '外围/缓冲地带是否存在实际可复生的普通/精英/十凶/Boss？现有引擎支持什么？',
  presentState: {
    normalMonsterRevivalMechanism: '不存在“击杀后原地复生”机制。普通怪仅有常规重生计时（combatSystem respawnTimer 0.5–0.8s 循环）。',
    eliteRevivalMechanism: '不存在。elite（v12_elite_reviving_xianwang）名称含“复生/Reviving”但定义无 phases、无任何复生字段；仅按 getEffectiveRespawnSec 常规重生 300s。',
    bossRevivalMechanism: '除 3 个带 phases 的外围 Boss（天凤 2 阶段，35% 二次形态含 20% 护盾，属形态切换非死亡复生；安澜仙帝/祭道安澜各 2 阶段）外，其余 10 个外围/缓冲 Boss 无阶段、无复生。',
    tombBossRevivalReference: { id: 'v12_boss_tomb_coffin_emperor', implementation: 'phase2 hpThresholdPct=0.01 + lockHpAtThreshold + onEnterHealRatio=0.35 → “锁1%后加算回血至36%”，由 applyDamageWithPhaseLocks 通用实现；revival 计数存于 channelTotals.revivals（仅当通道统计初始化）。', phases: tombPhases },
    spiritBossRange: { soulPhasesCount: soulPhases.length, fourPhasesCount: fourPhases.length },
  },
  engineCapabilities: {
    reusableFields: ['phases[].hpThresholdPct + lockHpAtThreshold（锁血）','phases[].onEnterHealRatio（≤0.35 阶段回复，可充当一次性“复苏”回血）','phases[].shieldHpRatio（护盾）','phases[].atkMult/defMult/attackSpeedMult/dmgReductionBonus','periodicHeal（周期回血）','playerOutputDebuff（周期输出压制）','skills（阶段技能）','onEnterNarrative'],
    revivalCountSemantics: 'runtime.channelTotals 仅在存在 periodicHeal 或 playerOutputDebuff 的阶段时初始化（bossPhaseEngine.ts:63-66），故无这些字段的纯复生 Boss 不会得到 channelTotals.revivals 计数。',
    whatIsMissingForTrueRevival: ['“伤害致死瞬间强制改为回生并清空/重置阶段”的独立 revive 语义（当前只能靠 hpThresholdPct=0.01 锁血+onEnterHealRatio 模拟，语义上敌人从未真正死亡）','独立的 reviveCount/maxRevive 字段与“复生耗尽才结算掉落”的掉落门控','复生状态持久化（bossPhaseState 每次开战由 init 重建，不能跨战斗持久化多段复生次数；单场内计数可运行）'],
    timing: 'phases 仅在场内 runtime，重开战斗自动重置；离线由 simulateOfflineMultiPhaseBossEncounter 走同一引擎。',
    dropRewardRelation: 'combatSystem 仅在 monsterHp<=0 时执行击杀结算（掉落/记录/任务）；阶段锁血不触发结算，因此复用锁血+回血不会提前发奖。',
    tenAncestorsIsolation: '十祖复生账本为 v12.ancestorsTracker / v12AncestorVictoryEvents / revivalObservedCount（volume12System.recordV12CombatVictory），与外围普通怪/Boss阶段运行时完全分离；外围不含 VOLUME12_ANCESTOR_BOSS_IDS。',
  },
  classification: {
    directlyReusable: ['阶段阈值的锁血/护盾/减伤/技能/周期回血/周期输出压制','以 onEnterHealRatio 实现的“单次回血式复苏”'],
    needsNewCapability: ['独立死亡触发复生（保留击杀判定但阻止结算）与次数上限、复生后阶段重置、跨场持久计数（若设计需要）'],
  },
  conclusion: '外围三图当前无任何实际生效的“击杀-复生”玩法；仅有“非活动配置文本”。若要实现世界观中的“诡异生灵倒下后借灰雾重组复生”，需 GPT 设计并在公共阶段引擎新增最小独立字段，或按通道 Boss 先例用阶段锁血+阶段回血实现（一次性）。不得直接复用/污染十祖终局复生账本。',
};
writeJson('revival-mechanism-audit.json', revivalAudit);

// ---------- 11) issue register ----------
const issues = [
  { id: 'C3-AUDIT-P1-01', severity: 'P1', area: 'AUDIT-C 外围复生机制', title: '世界观宣称的“诡异生灵倒下后借灰雾重组复生”在 m10~m16 无任何实际执行实现；仅名称/描述文本', evidence: 'map description m10 (volume12WorldData.ts:1142) & node m10 narrative; v12_elite_reviving_xianwang no phases (monster-mechanism-inventory.json); grep v12MechanismTag only in data/types/test fixture; revival-mechanism-audit.json', impact: '复生/重生玩法为设计缺口；不影响现有主线可完成性', repro: '查看 v12_elite_reviving_xianwang 定义：无 phases/v12MechanismTag；击败后仅常规 respawn 300s', suggestion: 'GPT 设计后，在公共阶段引擎增加死亡触发复生或使用 lock+onEnterHealRatio，并给出冻结参数；不得改动十祖账本', blocking: false },
  { id: 'C3-AUDIT-P1-02', severity: 'P1', area: 'AUDIT-D 十凶机制', title: '10 位十凶仅 1 位（天凤）有可执行 phases；其余 9 位只有描述文本 v12MechanismTag 未被任何生产代码读取', evidence: 'monster-mechanism-inventory.json / ten-fiends-and-anlan-audit.json；bossPhaseEngine only consumes phases; grep v12MechanismTag 仅命中类型/数据/测试夹具', impact: '十凶试炼的“各自独立机制”尚未实现；十凶目前为纯数值 Boss + 1 个二段形态', repro: 'MONSTERS.v12_boss_fiend_nine_nether.phases === undefined', suggestion: 'CONTENT-03 设计并逐一定义 phases（或引擎扩展）；保持既有基础属性与身份设定', blocking: false },
  { id: 'C3-AUDIT-P1-03', severity: 'P1', area: 'AUDIT-G 净蚀漏洞', title: '“免费静心净蚀 (-40)”仍存在：无消耗、无冷却、无权限/地图限制，可无限点击将侵蚀清零', evidence: 'volume12System.ts:6485-6514 purifyV12CorruptionSafely; App.tsx:4482-4489; Volume12View.tsx:925-934; runtime probe: 85→45→5→0 inventoryUnchanged=true, no cooldown', impact: '在线侵蚀压力被完全消除（可无限点击），削弱净蚀丹药/抗蚀成长价值；非存档/权限类安全缺陷', repro: '进入第十二卷视图，点击“免费静心净蚀 (-40)”三次：侵蚀 85→45→5→0，背包与冷却均无变化', suggestion: 'GPT 决定是否加冷却/次数/消耗或移除按钮；本阶段未修复', blocking: false },
  { id: 'C3-AUDIT-P1-04', severity: 'P1', area: 'AUDIT-E L2资源', title: 'L2 原初样本累计需求199（突破177+研究22），一次性供给仅2（XII-14节点）；其余均依赖 Boss 反复击杀（有效重生 60/90 分钟）', evidence: 'l2-resource-supply-demand.csv; l2-resource-analysis-raw.json; getEffectiveRespawnSec: boss raw2400→3600s, raw3600→5400s', impact: '并非循环锁死（P3 安澜仙帝、P4 祭道安澜等可反复击杀），但 P9 祭道初成 30 L2 与 R29 后期 120 L2 形成显著时间门槛/重度刷取', repro: '合计 VOLUME12_R29_STAGE_BREAKTHROUGH_REQS 中 L2 需求=177，研究动作=22，供给中仅 m14 节点一次性 2', suggestion: 'GPT 在 CONTENT-03 设计阶段评估是否给外围/缓冲新增一次性或稳定 L2 来源、或调整刷新时间（本阶段不改数值）', blocking: false },
  { id: 'C3-AUDIT-P2-01', severity: 'P2', area: 'AUDIT-A 采集声明不一致', title: '三张地图 gatheringIds 声明的采集动作 reqMapId 指向别图，当前地图不可执行', evidence: 'm11 declares gather_v12_grey_fog_wood(req xii_m10); m15 declares gather_v12_demon_core_hunt(req xii_m14); m14 declares gather_v12_spirit_herb(req xii_m12)', impact: '仅数据/提示不一致，非阻断', repro: 'map.gatheringIds vs VOLUME12_GATHERING_ACTIONS[].reqMapId', suggestion: '设计阶段统一', blocking: false },
  { id: 'C3-AUDIT-P2-02', severity: 'P2', area: 'AUDIT-A 内容密度', title: 'XII-13 荒帝独战遗址完全无怪物；XII-10~16 每图仅 1 个主线观测节点；无支线/隐藏/机关/重复节点', evidence: 'map-content-inventory.json counts; content-maturity-matrix.csv (0 A / 3 B / 2 C / 2 D)', impact: '成熟度不足，属 CONTENT-03 设计任务', repro: 'VOLUME12_NODES filter mapId=xii_m13 → 1 node; MONSTERS filter mapId=xii_m13 → 0', suggestion: '按 GPT 设计补充', blocking: false },
  { id: 'C3-AUDIT-P2-03', severity: 'P2', area: 'AUDIT-A 采集点缺失', title: 'm13/m16 无采集点，m17 亦无 gathering；m11/m15 声明的采集不可用', evidence: 'map-content-inventory.json gatheringActionsActuallyOnMap=[] for m13/m16', impact: '缓冲后段无常规素材/圣药补给（但商店/旧地图可补）', repro: '同上', suggestion: '设计阶段确认', blocking: false },
  { id: 'C3-AUDIT-P2-04', severity: 'P2', area: 'AUDIT-A 剧情文本/任务文案', title: '任务对话为空（giverNpc npc_v12_plateau_envoy 无 dialogue 字段，任务无完成对话），主线文本为单句 description；主线故事与历史关系需 CONTENT-03 扩写', evidence: 'quest-and-story-inventory.json (quests description only; NPC greeting one line)', impact: '叙事深度不足', repro: '查看 q_v12_ch4_01_grey_fog keys 无 dialogue', suggestion: '由 GPT 制定 CONTENT-03 剧情大纲', blocking: false },
  { id: 'C3-AUDIT-P2-05', severity: 'P2', area: 'AUDIT-B/成就', title: 'VDaoTrace 注释小计与逐条合计不一致（第四篇22 vs 23、第五篇40 vs 42等），实际合计仍为150', evidence: 'volume12WorldData.ts comments lines 5681/5691 vs amounts; computed 20+23+42+31+34=150', impact: '仅注释陈旧，运行时正确', repro: '按 amount 求和=150', suggestion: '后续批次修正注释', blocking: false },
  { id: 'C3-AUDIT-P2-06', severity: 'P2', area: 'AUDIT-D 安澜机制边界', title: '祭道·安澜仅有 2 个阶段（15%护盾/55%锁血+攻速)，v12MechanismTag 描述“不朽盾再生+裂界矛印记+不灭遗痕”未实现；“转作祭坛护法”仅以独立的 m22 Boss v12_boss_anlan_altar_protector 存在（该 Boss 亦无 phases）', evidence: 'ten-fiends-and-anlan-audit.json anlan 与 altarRelation', impact: '安澜二阶段与后续再战的关系目前只是独立 Boss 与剧情旗标，无运行时联动', repro: '查看 v12_boss_anlan_jidao.phases(2) 与 v12_boss_anlan_altar_protector.phases(undefined)', suggestion: 'GPT 设计统一“再战/护法”机制', blocking: false },
  { id: 'C3-AUDIT-P2-07', severity: 'P2', area: 'AUDIT-D 机制验证缺口', title: '安澜二阶段/天凤二阶段虽具备 phases，但 CONTENT-02 专项未覆盖其战斗行为（仅覆盖三守关仙帝、四极相位等）', evidence: 'search stage_xii_*.test.ts for v12_boss_fiend_heavenly_phoenix / v12_boss_anlan → only data existence/reward assertions in IMPL-C data tests', impact: '外围 Boss 阶段运行未经独立验收', repro: 'grep tests', suggestion: 'CONTENT-03 实施时纳入专项测试', blocking: false },
  { id: 'C3-AUDIT-P2-08', severity: 'P2', area: 'AUDIT-A 说明性资源名称', title: '地图 specialResources 中多数名称（灰雾凝晶、万古战骨金、大祭纪年残碑、涅槃清灰露、异域帝道残片、原初转化样本、断界寂雷晶、安澜黑暗印记等）未在 ITEMS 注册，仅为说明性文本', evidence: 'volume12WorldData.ts VOLUME12_MAPS.specialResources vs Object.keys(VOLUME12_ITEMS) (19 items)', impact: '玩家不能获得这些名称对应的物品；仅影响文本/掉落预期', repro: '对比 VOLUME12_ITEMS 与地图 specialResources', suggestion: 'GPT 决定是否物化或修订文本', blocking: false },
  { id: 'C3-AUDIT-INFO-01', severity: 'INFO', area: 'AUDIT-A 主线深化', title: 'XII-10~16 无既有独立支线/机关/隐藏/重复；主线只有 7 条 ch4/ch5 主任务与 1 个观测节点/图；XII-17 有 q_v12_ch5_04 与节点 node_v12_m17_unseal_core_gate', evidence: 'map-content-inventory.json', impact: '设计空白（非缺陷）', repro: '-', suggestion: '由 GPT 制定', blocking: false },
  { id: 'C3-AUDIT-INFO-02', severity: 'INFO', area: 'AUDIT-D 安澜与十凶身份', title: '十凶名单完整（10/10）：九幽獓、打神石、天角蚁、鲲鹏、真龙、天凤、麒麟、雷帝、蛄、九叶剑草；序号 #01..#10 与 data 标题一致；未发现缺位或自造替代', evidence: 'ten-fiends-and-anlan-audit.json tenFiends', impact: '无', repro: '-', suggestion: '保持', blocking: false },
];
const issueRegister = {
  generatedAt: '2026-12-15', scope: 'Stage XII-CONTENT-03-AUDIT-01 read-only audit of XII-10~XII-16 (periphery/buffer) + XII-17 gate',
  summary: { P0: 0, P1: issues.filter(i => i.severity === 'P1').length, P2: issues.filter(i => i.severity === 'P2').length, INFO: issues.filter(i => i.severity === 'INFO').length },
  p0Statement: 'No P0 (no permission bypass, no reward duplication, no save corruption, no bad-ending read-only failure, no mainline blocking).',
  issues,
};
writeJson('issue-register.json', issueRegister);

console.log('AUDIT-RAW-DONE', JSON.stringify({ maps: mapInventory.maps.length, monsters: monsterInv.monsters.length, tenFiends: tenAudit.tenFiends.length, l2Demand: l2Data.totalDemand, l2Supply: l2Supply.length, issues: { P0: 0, P1: issueRegister.summary.P1, P2: issueRegister.summary.P2 } }));

