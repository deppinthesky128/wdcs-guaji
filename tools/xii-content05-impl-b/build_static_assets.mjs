import fs from 'node:fs';
import path from 'node:path';
import { PANEL_DEFS, buildPanelState } from './panel_builder.mjs';
import { VOLUME12_MONSTERS, VOLUME12_MAP_MIN_AUTHORITY, VOLUME12_BOSS_MIN_AUTHORITY, VOLUME12_ANCESTOR_BOSS_IDS } from '../../src/game/data/volume12WorldData.ts';
import { V12_C05_MECH_PARAMS, V12_C05_BOSS_MECH_IDS } from '../../src/game/systems/volume12C05CombatMech.ts';

const OUT = path.resolve('docs/design/volume12/content05/impl-b');
fs.mkdirSync(OUT, { recursive: true });
const PROD = 'c8cfd19c10f6551d296831f636e7cc0baa3ee2f8';
const FZ = path.resolve('docs/design/volume12/content05/frozen');
const rd = (f) => JSON.parse(fs.readFileSync(path.join(FZ, f), 'utf8'));
const write = (f, obj) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(obj, null, 2) + '\n');

const monsterCfg = rd('monster-config.json').records.bosses;
const BOSS_IDS = ['v12_boss_anlan_altar_protector', ...VOLUME12_ANCESTOR_BOSS_IDS];

// 01 production-boss-reconciliation
const rows = BOSS_IDS.map((id) => {
  const prod = VOLUME12_MONSTERS[id];
  const fz = monsterCfg.find((b) => b.productionId === id);
  return {
    productionId: id, name: prod.name, mapId: prod.mapId, requiredAuthority: VOLUME12_BOSS_MIN_AUTHORITY[id] ?? null,
    respawnSec: prod.respawnSec, effectiveRespawnSec: fz.effectiveRespawnSec,
    oldStats: fz.preFreezeStats, frozenStats: fz.frozenStats, appliedStats: {
      hp: prod.hp, atk: prod.atk, def: prod.def, attackSpeed: prod.attackSpeed, hitRate: prod.hitRate, dodgeRate: prod.dodgeRate,
      critDmgReduction: prod.critDmgReduction, ignoreDefRate: prod.ignoreDefRate, ignoreDodgeRate: prod.ignoreDodgeRate,
    },
    statsMatchFrozen: prod.hp === fz.frozenStats.hp && prod.atk === fz.frozenStats.atk && prod.def === fz.frozenStats.def,
    copperReplacedByAttr: fz.copperReplacedByAttr, copperRewardAfter: prod.copperReward,
    legacyCopperRange: fz.legacyCopperRange, dropsKept: fz.dropsKept, prodDrops: prod.drops,
    targetOrder: fz.targetOrder ?? null, mechanicsRef: fz.mechanicsRef,
    phaseThresholdsFrozen: fz.phaseThresholds, prodPhases: (prod.phases ?? []).map((p) => ({ phaseIndex: p.phaseIndex, name: p.name, hpThresholdPct: p.hpThresholdPct, atkMult: p.atkMult, shieldHpRatio: p.shieldHpRatio ?? null })),
    firstAttrPoints: fz.c05FirstAttrPoints, repeatAttrPoints: fz.c05RepeatAttrPoints,
    kuihuangHardMaxHitPct: id === 'v12_boss_ancestor_10_kuihuang' ? prod.v11HardMaxHitPct ?? null : null,
  };
});
const zealot = VOLUME12_MONSTERS['v12_mob_altar_zealot_emperor'];
write('01-production-boss-reconciliation.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/frozen/monster-config.json', 'src/game/data/volume12WorldData.ts'],
  verificationMethod: 'SOURCE_VERIFIED：逐项读取冻结配置与生产怪物定义比对；生产已接入 11 位 Boss 冻结三围与阶段阈值。',
  records: {
    bosses: rows,
    count: rows.length,
    allMatchFrozen: rows.every((r) => r.statsMatchFrozen),
    zealotCopperReplaced: { productionId: 'v12_mob_altar_zealot_emperor', copperRewardAfter: zealot.copperReward, ledgerSource: 'c05_ledger_zealot_emperor_repeat', attrUnitsPerKill: 6 },
    untouched: ['v12_boss_plateau_consciousness（高原意识本体不在本阶段修改）', '四源祭柱/破源窗口常量', '前十一卷及 C01~C04 铜钱与掉落', '护法 L2 3~5 掉率与夔荒冠甲 35% 掉落'],
    maps: { protector: VOLUME12_MAP_MIN_AUTHORITY[VOLUME12_MONSTERS[BOSS_IDS[0]].mapId], ancestors: VOLUME12_MAP_MIN_AUTHORITY[VOLUME12_MONSTERS[BOSS_IDS[1]].mapId] },
  },
  limitations: ['冻结三围直接接入；若生产战斗引擎实测存在平衡偏差，见 09-combat-balance-deviation-report.json 与候选重校准（不自动接入）。'],
});

// 02 mechanism runtime mapping
const prot = rd('altar-protector-mechanics-config.json').records.mechanics;
const anc = rd('ancestor-mechanics-config.json').records.mechanics;
const prepCfg = rd('combat-preparation-config.json').records;
const mechRows = [
  {
    bossId: 'v12_boss_anlan_altar_protector', mechName: prot.name, frozenRef: 'altar-protector-mechanics-config.json', runtimeModule: 'src/game/systems/volume12C05CombatMech.ts',
    runtimeStatus: 'RUNTIME_IMPLEMENTED', isolatedFromC03C04: true, phases: prot.phases, params: V12_C05_MECH_PARAMS.protector,
    eventOrder: 'tick -> bossPhaseTimers/advanceBossMechanics -> c05 tick -> player attack -> phase locks/c05 damage -> monster attack -> effective attack record',
    hudFields: prot.hudFields,
  },
  ...anc.map((m) => ({
    bossId: m.bossId, mechName: m.name, frozenRef: 'ancestor-mechanics-config.json', runtimeModule: 'src/game/systems/volume12C05CombatMech.ts',
    runtimeStatus: 'RUNTIME_IMPLEMENTED', isolatedFromC03C04: true, frozenParams: {
      cycleSec: m.cycleSec, durationSec: m.durationSec, maxStacks: m.maxStacks, maxTriggers: m.maxTriggers,
      multiplier: m.multiplier, clearCondition: m.clearCondition, prepEffect: m.prepEffect, phaseScope: m.phaseScope,
    },
    hudFields: m.hudFields,
  })),
];
write('02-c05-mechanism-runtime-mapping.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/frozen/altar-protector-mechanics-config.json', 'docs/design/volume12/content05/frozen/ancestor-mechanics-config.json', 'src/game/systems/volume12C05CombatMech.ts', 'src/game/systems/combatSystem.ts'],
  verificationMethod: 'SOURCE_VERIFIED + RUNTIME_VERIFIED（生产战斗引擎实跑与专项测试）。',
  records: {
    mechanics: mechRows,
    count: mechRows.length,
    effectiveAttackDefinition: 'Boss 主动攻击事件造成正数玩家生命伤害；多段攻击按一次主动事件；闪避/零伤害/反伤/环境伤害/玩家主动攻击不计入；特殊强化攻击替代普通攻击不额外生成攻击或叠层。',
    preparationMapping: prepCfg.entries.map((e) => ({ code: e.code, puzzleId: e.puzzleId, appliesToBossIds: e.appliesToBossIds, implementedInImplB: ['K02', 'K04', 'K05', 'K06', 'K07'].includes(e.code), deferredToImplD: ['K08', 'K09', 'K10'].includes(e.code), effect: e.prepEffect })),
    runtimeIsolation: {
      stateContainer: 'state.combat.c05Mech (CombatC05MechState)',
      notReusing: ['state.combat.c03Mech', 'state.combat.c04Mech', 'state.combat.c03Revival'],
      globalFormulaChanges: 'NONE（未修改全局伤害/减伤/攻击公式；未新增全局限伤；夔荒 4% 单击上限沿用生产 v11HardMaxHitPct=0.04）',
      specialAttackRule: '祁烬/娄殇强化攻击通过 consumeV12C05SpecialAttackOnSwing 替代本次普攻，不额外产生攻击事件。',
      eventOrderNote: '同一 tick：buff/skill CD -> C03/C04 tick -> C05 tick -> Boss 周期回血/阶段计时 -> 玩家攻击（阶段锁/伤害/护盾）-> 首领攻击（特殊替代/减伤/有效攻击记录）-> 玩家恢复与死亡判定。',
    },
    deferred: ['K08/K09/K10（高原意识/四柱）保留至 IMPL-D', '十祖世界复生状态机与永久寂灭由 IMPL-C 实现（本阶段仅消费既有 recordV12CombatVictory 事件）'],
  },
  limitations: ['机制参数以冻结配置文字解析并固化为常量；常量一致性由 12-validation 报告与专项测试校验。'],
});

// 03 legal combat panels (all 13)
const panels = PANEL_DEFS.map((d) => buildPanelState(d.id).record);
write('03-legal-combat-panels.json', {
  schemaVersion: 1, stage: 'Stage-XII-CONTENT-05-IMPL-B', productionCommit: PROD,
  sources: ['docs/design/volume12/content05/strengthening/legal-player-growth-panels.json', 'src/game/systems/volume12EquipmentStrengtheningSystem.ts', 'src/game/systems/statsSystem.ts'],
  verificationMethod: 'RUNTIME_VERIFIED：真实装备实例 + 真实强化操作（executeV12EquipmentStrengthening）+ computeDerivedStats / evaluateV12PanelMultipliers。',
  records: {
    panels,
    panelCount: panels.length,
    groups: { protector: ['A', 'B', 'C'], ancestor: ['D', 'E0', 'F0', 'E', 'F', 'L0', 'L1'], plateauHandoff: ['G', 'H', 'I'] },
    crownArmorPolicy: { firstAncestorPanels: ['D', 'E0', 'F0', 'L0', 'L1'], crownArmorUsed: ['E', 'F', 'G', 'H', 'I'], note: 'E/F 仅用于合法取得冠甲后；E0/F0 用于全部十祖首次挑战验证。' },
    netherworldPolicy: { L0: '不依赖古地府归流 flag/幽冥归流戒（以未注册 eq_asc_t8_ring1 顶位，+0 不可强化）', L1: '同 L0，且全注册装备仅 +6、词缀为生产生成器固定种子普通合法词缀' },
    pendingEntitlementsNote: 'IMPL-A/IMPL-B 待领取本源属性权益均未计入战斗面板；IMPL-E 分配上线前不进入实际属性。',
    recoveryAndConsumables: '面板不含临时丹药/战斗内恢复；恢复链路见 06-recovery-runtime-verification.json。',
    caveat: '合法配置夹具面板（词缀固定或生产生成器固定种子），不等同于完整自然游玩存档重放；权限证据由生产 testPrepare 辅助构造，不称为完整自然成长回放。',
  },
  limitations: ['A~I 与 IMPL-A2 面板数值一致（同装备/强化/夹具）；E0/F0/L0/L1 为本阶段新增合法组合。'],
});
console.log('static assets written; panels', panels.map((p) => `${p.panelId}:${p.stats.atk.toExponential(2)}/${p.stats.def.toExponential(2)}/${p.stats.maxHp.toExponential(2)}`).join(' '));
