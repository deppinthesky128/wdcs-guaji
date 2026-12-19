import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { REALMS } from './data/realms';
import {
  VOLUME12_MONSTERS,
  VOLUME12_ANCESTOR_BOSS_IDS,
} from './data/volume12WorldData';
import { V12_C05_BOSS_MECH_IDS, isV12C05CombatMechMonster } from './systems/volume12C05CombatMech';
import { applyV11HardMaxHitCap } from './systems/v11CombatBalance';
import { auditCombatPowerCurve } from './systems/pityAndSupplySystem';
import { createInitialGameState } from './systems/saveSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { SAVE_SLOT_IDS } from './systems/saveSystem';
import { V12_STRENGTHENING_REGISTRY } from './data/volume12StrengtheningData';
import { VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES } from './systems/volume12Content05State';
import { VOLUME12_C05_LEDGER } from './data/volume12Content05Data';
import { isV12C05StageActivatedInBuild } from './systems/volume12Content05System';

const R1_DIR = path.resolve('docs/design/volume12/content05/balance-r1');
const IMPB_DIR = path.resolve('docs/design/volume12/content05/impl-b');
const FROZEN_DIR = path.resolve('docs/design/volume12/content05/frozen');
const readJson = (dir: string, file: string) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
const PROTECTOR = 'v12_boss_anlan_altar_protector';
const ALL11 = [PROTECTOR, ...VOLUME12_ANCESTOR_BOSS_IDS];

describe('Stage XII-CONTENT-05-IMPL-B-R1 十祖战力重构与正式冻结', () => {
  it('01: R1 正式数值一致性（FROZEN_RUNTIME_VERIFIED_R1 与生产逐位一致）', () => {
    const cfg = readJson(R1_DIR, '05-final-boss-balance-config.json');
    assert.equal(cfg.status, 'FROZEN_RUNTIME_VERIFIED_R1');
    assert.equal(cfg.bosses.length, 11);
    const frozen = readJson(IMPB_DIR, '01-production-boss-reconciliation.json').records.bosses;
    let changed = 0;
    for (const id of ALL11) {
      const prod = VOLUME12_MONSTERS[id];
      const r1 = cfg.bosses.find((b: any) => b.bossId === id);
      const fz = frozen.find((b: any) => b.productionId === id);
      assert.ok(r1 && fz, `${id} config/frozen present`);
      assert.equal(prod.hp, r1.r1.hp, `${id} hp`);
      assert.equal(prod.atk, r1.r1.atk, `${id} atk`);
      assert.equal(prod.def, r1.r1.def, `${id} def`);
      // 非三围字段继续等于原冻结配置
      assert.equal(prod.attackSpeed, fz.frozenStats.attackSpeed, `${id} as unchanged`);
      assert.equal(prod.dodgeRate, fz.frozenStats.dodgeRate, `${id} dodge unchanged`);
      assert.equal(prod.ignoreDefRate, fz.frozenStats.ignoreDefRate, `${id} ignoreDef unchanged`);
      assert.deepEqual(prod.copperReward, [0, 0], `${id} copper replaced`);
      if (prod.hp !== fz.frozenStats.hp || prod.atk !== fz.frozenStats.atk || prod.def !== fz.frozenStats.def) changed += 1;
    }
    assert.ok(changed >= 10, `R1 changed stats for most bosses: ${changed}`);
    // R1 11 人未改动；高原意识为 IMPL-D 独立终局冻结（5.2e30），不在 C05 11 人机制集合内
    assert.equal(VOLUME12_MONSTERS['v12_boss_plateau_consciousness'].hp, 5.2e30);
    assert.equal(V12_C05_BOSS_MECH_IDS.has('v12_boss_plateau_consciousness'), false);
    // 原始候选资产保持 CANDIDATE_NOT_FROZEN 且未接入
    const cand = readJson(IMPB_DIR, 'boss-balance-recalibration-candidate.json');
    assert.equal(cand.status, 'CANDIDATE_NOT_FROZEN');
    assert.equal(cand.appliedToProduction, false);
    assert.equal(cand.records.appliedToProduction, undefined);
    // 09 对账全量一致
    const recon = readJson(R1_DIR, '09-production-config-reconciliation.json').records;
    assert.equal(recon.allMatch, true);
    assert.equal(recon.count, 11);
  });

  it('02: 合法面板来源与证据等级（SOURCE_ACCOUNTED_PANEL / 非自然回放已声明）', () => {
    const rec = readJson(R1_DIR, '02-legal-panel-provenance.json').records;
    const ids = rec.panels.map((p: any) => p.panelId);
    for (const need of ['A1', 'B1', 'C1', 'D1', 'E1', 'F1', 'L2', 'L3']) assert.ok(ids.includes(need), `panel ${need}`);
    for (const p of rec.panels) {
      assert.equal(p.evidenceClass, 'SOURCE_ACCOUNTED_PANEL');
      assert.equal(p.pendingEntitlementsIncluded, false);
      assert.equal(p.v12ExploreStatBonuses, null);
      assert.equal(p.xiExploreStatBonuses, null);
      assert.equal(p.daoTracedInsight, p.daoSourceSum, `${p.panelId} dao from verified sources`);
      assert.ok(p.affixMode.includes('generateEquipmentAffixes'));
      assert.equal(p.naturalProgressionReplayVerified, false);
      assert.equal(p.useCrownArmor, p.panelId === 'E1C' || p.panelId === 'F1C');
    }
    for (const pid of ['E1', 'F1', 'D1']) {
      const p = rec.panels.find((x: any) => x.panelId === pid);
      assert.equal(p.useCrownArmor, false, `${pid} no crown`);
    }
    for (const pid of ['A1', 'B1', 'C1']) {
      const p = rec.panels.find((x: any) => x.panelId === pid);
      assert.equal(p.usePendant, false, `${pid} no P8 necklace`);
    }
    for (const pid of ['L2', 'L3']) {
      const p = rec.panels.find((x: any) => x.panelId === pid);
      assert.equal(p.useNetherRing, false, `${pid} no nether ring`);
      assert.equal(p.usesNetherworldFlag, false, `${pid} nether flag stripped`);
      assert.equal(p.equipmentDependsOnNetherworldFlag, false);
    }
    // 没有伪称完成自然成长回放
    assert.equal(rec.audit.naturalProgressionReplay.executed, false);
  });

  it('03: 护法生存压力与首次合法胜路（5 种子）', () => {
    const j = readJson(R1_DIR, '06-final-combat-runtime-matrix.json');
    const rows = j.rows;
    const get = (track: string, panel: string) => rows.filter((r: any) => r.track === track && r.bossId === PROTECTOR && r.panelId === panel);
    for (const panel of ['A1', 'B1', 'C1']) {
      const rs = get('protectorFullPrep_5seed', panel);
      assert.equal(rs.length, 5, `${panel} 5 seeds`);
      assert.equal(rs.every((r: any) => r.result === 'WIN'), true, `${panel} full prep 5/5 win`);
      const minHp = Math.min(...rs.map((r: any) => r.minHpRatio));
      const maxT = Math.max(...rs.map((r: any) => r.elapsedSec));
      const minT = Math.min(...rs.map((r: any) => r.elapsedSec));
      if (panel === 'A1') { assert.ok(minT >= 60 && maxT <= 110, `A1 ttk ${minT}-${maxT} in 60-110`); assert.ok(minHp >= 0.2, `A1 minHp ${minHp}`); }
      if (panel === 'B1') { assert.ok(minT >= 23 && maxT <= 60, `B1 ttk ${minT}-${maxT}`); assert.ok(minHp < 1 && minHp > 0.9, `B1 takes non-zero damage minHp ${minHp}`); }
      if (panel === 'C1') { assert.ok(minT >= 10 && maxT <= 30, `C1 ttk ${minT}-${maxT}`); assert.ok(minHp >= 0.95, `C1 high-config low/zero damage accepted: ${minHp}`); }
    }
    const noPrep = rows.filter((r: any) => r.track === 'protectorNoPrep_5seed' && r.panelId === 'A1');
    assert.equal(noPrep.length, 5);
    assert.equal(noPrep.every((r: any) => r.result === 'WIN'), true, 'A1 no-prep 5/5 win (first challenge legal path)');
    const partial = rows.filter((r: any) => r.track === 'protectorPartialPrep');
    assert.equal(partial.length, 5);
    assert.equal(partial.every((r: any) => r.result === 'WIN'), true, 'A1 partial prep 5/5 win');
    const tech = rows.filter((r: any) => r.track === 'protectorRecoveryTech');
    assert.equal(tech.length, 5);
    assert.equal(tech.every((r: any) => r.result === 'WIN'), true, 'A1 full prep + technique 5/5 win');
  });

  it('04: 推荐/高配/无古地府十祖多随机种子稳定胜利（硬性条件）', () => {
    const j = readJson(R1_DIR, '06-final-combat-runtime-matrix.json');
    const rows = j.rows;
    const seeds = ['7', '42', '99', '12345', '777'];
    for (const panel of ['E1', 'F1', 'L2']) {
      const rs = rows.filter((r: any) => r.track === 'recommendedNoCrown_5seed' && r.panelId === panel && r.prepLevel === 'full');
      assert.equal(rs.length, 50, `${panel} 10 bosses x 5 seeds`);
      assert.equal(rs.every((r: any) => r.result === 'WIN'), true, `${panel} 50/50 WIN`);
      for (const bid of VOLUME12_ANCESTOR_BOSS_IDS) {
        const br = rs.filter((r: any) => r.bossId === bid);
        assert.equal(br.length, 5, `${bid}/${panel} 5 seeds`);
        assert.deepEqual([...new Set(br.map((r: any) => String(r.seed)))].sort(), [...seeds].sort());
      }
    }
    // E1 推荐 TTK 落入目标区间（软目标核验）
    const e1 = rows.filter((r: any) => r.track === 'recommendedNoCrown_5seed' && r.panelId === 'E1');
    for (const bid of VOLUME12_ANCESTOR_BOSS_IDS) {
      const ttks = e1.filter((r: any) => r.bossId === bid).map((r: any) => r.elapsedSec);
      assert.ok(Math.min(...ttks) >= 40 && Math.max(...ttks) <= 160, `${bid} E1 TTK in 40-160: ${Math.min(...ttks)}-${Math.max(...ttks)}`);
    }
    // F1 高配 / L2 无古地府 5 种子全胜（含冠甲成长面板）
    const crown = rows.filter((r: any) => r.track === 'crownGrowth_5seed');
    assert.equal(crown.length, 100);
    assert.equal(crown.every((r: any) => r.result === 'WIN'), true, 'crown growth panels 100/100 win');
  });

  it('05: 无冠甲首次压制闭环与无古地府主线闭环', () => {
    const prov = readJson(R1_DIR, '02-legal-panel-provenance.json').records.panels;
    const reg = V12_STRENGTHENING_REGISTRY as Record<string, any>;
    for (const pid of ['E1', 'F1', 'L2']) {
      const p = prov.find((x: any) => x.panelId === pid);
      assert.equal(p.useCrownArmor, false);
      for (const g of p.gear) {
        if (g.itemId === 'eq_v12_t3_ancestor_crown_armor') assert.fail(`${pid} uses crown armor`);
        const avail = reg[g.itemId]?.availability;
        if (avail) assert.equal(avail.beforeFirstAncestorP8, true, `${pid} ${g.itemId} available before first ancestor`);
      }
    }
    const j = readJson(R1_DIR, '06-final-combat-runtime-matrix.json');
    const d1 = j.rows.filter((r: any) => r.track === 'firstChallengeD1_5seed');
    assert.equal(d1.length, 50);
    const d1Wins = d1.filter((r: any) => r.result === 'WIN');
    assert.ok(d1Wins.length >= 10, `D1 first challenge partial wins (${d1Wins.length}/50)`);
    // 无冠甲 E1/F1 10/10 稳定 = 不需要冠甲即可首次压制，不依赖击败对应 Boss 取装备
    const e1 = j.rows.filter((r: any) => r.track === 'recommendedNoCrown_5seed' && r.panelId === 'E1');
    const f1 = j.rows.filter((r: any) => r.track === 'recommendedNoCrown_5seed' && r.panelId === 'F1');
    assert.equal(e1.every((r: any) => r.result === 'WIN'), true);
    assert.equal(f1.every((r: any) => r.result === 'WIN'), true);
    // 无古地府 L2 10/10 稳定
    const l2 = j.rows.filter((r: any) => r.track === 'recommendedNoCrown_5seed' && r.panelId === 'L2');
    assert.equal(l2.every((r: any) => r.result === 'WIN'), true);
    const l2meta = prov.find((x: any) => x.panelId === 'L2');
    assert.equal(l2meta.usesNetherworldFlag, false);
    assert.equal(l2meta.equipmentDependsOnNetherworldFlag, false);
  });

  it('06: 十一套机制保留与夔荒 4% 单击上限', () => {
    const j = readJson(R1_DIR, '06-final-combat-runtime-matrix.json');
    const rows = j.rows;
    const e1row = (boss: string) => rows.find((r: any) => r.bossId === boss && r.panelId === 'E1' && r.seed === 42 && r.prepLevel === 'full' && r.track === 'recommendedNoCrown_5seed');
    const p = rows.find((r: any) => r.bossId === PROTECTOR && r.panelId === 'B1' && r.seed === 42 && r.prepLevel === 'full');
    assert.ok(p.mech.intentStacks > 0 || p.mech.darkMarkTriggers > 0, 'protector mechanics triggered');
    const checks: Array<[string, (m: any) => boolean]> = [
      ['v12_boss_ancestor_01_gaoyang', (m) => m.healTriggersUsed > 0],
      ['v12_boss_ancestor_02_cangyuan', (m) => m.periodicTriggers > 0],
      ['v12_boss_ancestor_03_moshu', (m) => m.periodicTriggers > 0 && m.stacks >= 0],
      ['v12_boss_ancestor_04_qijin', (m) => m.specialAttackCount > 0],
      ['v12_boss_ancestor_05_huanyou', (m) => m.periodicTriggers > 0],
      ['v12_boss_ancestor_06_loushang', (m) => m.specialAttackCount > 0],
      ['v12_boss_ancestor_07_mingyan', (m) => m.revivesUsed === 2],
      ['v12_boss_ancestor_08_xue', (m) => m.corruptionPulseCount > 0],
      ['v12_boss_ancestor_09_chaoji', (m) => m.yinYangCycles > 0],
      ['v12_boss_ancestor_10_kuihuang', (m) => m.kuihuangCounterUsed > 0 && m.kuihuangPhase >= 1],
    ];
    for (const [bid, fn] of checks) {
      const r = e1row(bid);
      assert.ok(r && r.result === 'WIN', `${bid} E1 win`);
      assert.equal(fn(r.mech), true, `${bid} mechanism triggered: ${JSON.stringify(r.mech)}`);
    }
    // 夔荒 4% 单击上限保留
    const kuihuang = VOLUME12_MONSTERS['v12_boss_ancestor_10_kuihuang'] as any;
    assert.equal(kuihuang.v11HardMaxHitPct, 0.04);
    const capped = applyV11HardMaxHitCap(1e45, kuihuang);
    assert.ok(capped <= kuihuang.hp * 0.04 + 1, 'hard cap output bounded by 4% max hp');
    // 11 套机制 ID 集合保持 11 且不含高原意识
    assert.equal(V12_C05_BOSS_MECH_IDS.size, 11);
    for (const id of ALL11) assert.equal(isV12C05CombatMechMonster(id), true);
    assert.equal(isV12C05CombatMechMonster('v12_boss_plateau_consciousness'), false);
  });

  it('07: 准备快照、权益守恒、重复奖励幂等与铜钱替换', () => {
    const j = readJson(R1_DIR, '06-final-combat-runtime-matrix.json');
    const rows = j.rows;
    // 准备非硬门槛：无准备 30/30 可胜；部分准备 10/10 可胜；全准备 E1/F1/L2 5 种子全胜
    const noPrep = rows.filter((r: any) => r.track === 'ancestorNoPrep');
    assert.equal(noPrep.length, 30);
    assert.equal(noPrep.every((r: any) => r.result === 'WIN'), true, 'no prep not hard gate');
    const partial = rows.filter((r: any) => r.track === 'ancestorPartialPrep');
    assert.equal(partial.length, 10);
    assert.equal(partial.every((r: any) => r.result === 'WIN'), true);
    // 铜钱替换
    for (const id of ALL11) assert.deepEqual(VOLUME12_MONSTERS[id].copperReward, [0, 0], `${id} copper 0`);
    assert.deepEqual(VOLUME12_MONSTERS['v12_mob_altar_zealot_emperor'].copperReward, [0, 0]);
    // 账本总预算与激活边界不变（冻结账本资产）
    const ledger = readJson(FROZEN_DIR, 'attribute-reward-ledger.json').records.ledger as any[];
    assert.equal(ledger.length, 157);
    const onceRows = ledger.filter((r) => r.frequency === 'once');
    assert.equal(onceRows.length, 137);
    assert.equal(onceRows.reduce((a, r) => a + r.attrPoints, 0), 34730);
    assert.equal(onceRows.reduce((a, r) => a + r.attrUnits, 0), 347300);
    const activeOnce = onceRows.filter((r) => VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category));
    // IMPL-D: all once categories activated (34,730 points), no inactive once rows remain
    assert.equal(activeOnce.reduce((a, r) => a + r.attrPoints, 0), 34730);
    assert.equal(onceRows.filter((r) => !VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has(r.category)).reduce((a, r) => a + r.attrPoints, 0), 0);
    // 奖励金额不变
    const byId = Object.fromEntries(ledger.map((r) => [r.sourceId, r]));
    assert.equal(byId['c05_ledger_altar_protector_first'].attrPoints, 150);
    assert.equal(byId['c05_ledger_altar_protector_repeat'].attrPoints, 18);
    const ancFirst = VOLUME12_ANCESTOR_BOSS_IDS.map((id) => byId[`c05_ledger_${id}_first`].attrPoints);
    assert.deepEqual(ancFirst, Array(10).fill(700));
    const ancRepeat = VOLUME12_ANCESTOR_BOSS_IDS.map((id) => byId[`c05_ledger_${id}_repeat`].attrPoints);
    assert.deepEqual(ancRepeat, [28, 29, 30, 32, 33, 34, 36, 38, 40, 45]);
    assert.equal(ancRepeat.reduce((a, b) => a + b, 0), 345);
    assert.equal(byId['c05_ledger_zealot_emperor_repeat'].attrPoints, 0.6);
    assert.equal(byId['c05_ledger_zealot_emperor_repeat'].attrUnits, 6);
    // 真实击杀结算（11/11 killed，首次权益金额正确）
    const rk = j.sections.realKillRewardEvents;
    assert.equal(rk.count, 11);
    assert.equal(rk.killedCount, 11);
    for (const r of rk.rows) {
      assert.equal(r.killed, true, `${r.bossId} real kill`);
      assert.equal(r.defeatedBoss, true);
      assert.equal(r.newEntitlements.length, 1);
      assert.equal(r.newEntitlements[0].amountUnits, r.bossId === PROTECTOR ? 1500 : 7000);
      assert.equal(r.newEntitlements[0].settlementStatus, 'pending_impl_e');
    }
    // L3 低配失败场景保留
    const l3 = rows.filter((r: any) => r.track === 'lowConfigL3_5seed');
    assert.equal(l3.length, 50);
    assert.ok(l3.some((r: any) => r.result === 'LOSS') && l3.some((r: any) => r.result === 'WIN'), 'L3 mixed outcomes (lower growth)');
  });

  it('08: 曲线审计豁免范围核验与原冻结资产保护', () => {
    const s = createInitialGameState('r1-audit', { now: 1_700_800_000_000 });
    toggleModPack(s, 'perfect_zhetian', true);
    const entries = auditCombatPowerCurve(s);
    const cliffs = entries.filter((e) => e.status === 'cliff');
    assert.equal(cliffs.length, 0, `no cliffs: ${cliffs.map((c) => c.mapId).join(',')}`);
    const v12Entries = entries.filter((e) => e.mapId.startsWith('xii_') && e.mapId !== 'xii_m24_primordial_ultimate_altar');
    const darkAltar = entries.filter((e) => ['xii_m22_myriad_ancestor_altar_periphery', 'xii_m23_ten_ancestor_oblivion_hall'].includes(e.mapId));
    assert.ok(darkAltar.length > 0);
    for (const e of darkAltar) assert.ok(e.note.includes('第十二卷终局祭坛首领'), `${e.monsterId} note exempt`);
    // 仅 XII-22 / XII-23 使用该豁免说明；其他地图（含 XII-24 高原意识）不享受此豁免
    for (const e of entries) {
      if (e.note.includes('第十二卷终局祭坛首领')) {
        assert.ok(['xii_m22_myriad_ancestor_altar_periphery', 'xii_m23_ten_ancestor_oblivion_hall'].includes(e.mapId), `exemption scope limited: ${e.mapId}`);
      }
    }
    // 其它地图仍按既有规则：存在正常条目
    assert.ok(entries.length > 100);
    // 原 frozen 资产 29 份仍存在且计数不变；原始候选资产仍为 CANDIDATE_NOT_FROZEN
    const frozenFiles = fs.readdirSync(FROZEN_DIR).filter((f) => f.endsWith('.json'));
    assert.equal(frozenFiles.length, 29);
    const cand = readJson(IMPB_DIR, 'boss-balance-recalibration-candidate.json');
    assert.equal(cand.status, 'CANDIDATE_NOT_FROZEN');
  });

  it('09: 前序/强化/封印/真结局零回归与未越界范围', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(SAVE_SLOT_IDS.length, 6);
    // 阶段激活范围未扩张
    assert.equal(isV12C05StageActivatedInBuild('IMPL-A'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-B'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-C'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-D'), true);
    assert.equal(isV12C05StageActivatedInBuild('IMPL-E'), false);
    // IMPL-D: terminal categories activated with real evidence-backed settlement
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('terminal_true_ending_tx'), true);
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('altar_node_first'), true);
    assert.equal(VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES.has('boss_terminal_once'), true);
    // 高原意识已由 IMPL-D 实施；C05 11 人机制集合仍不含高原意识
    assert.equal(VOLUME12_MONSTERS['v12_boss_plateau_consciousness'].hp, 5.2e30);
    assert.equal(isV12C05CombatMechMonster('v12_boss_plateau_consciousness'), false);
    // 强化系统隔离：R1 仅调整 11 Boss 三围与面板夹具，不改强化上限/成本
    const reg = V12_STRENGTHENING_REGISTRY as Record<string, any>;
    assert.equal(reg['eq_v12_t3_ancestor_crown_armor'].availability.crownArmorExcludedFromFirstChallenge, true);
    assert.equal(reg['eq_v12_t3_jidao_origin_sword'].availability.beforeFirstProtectorP7, true);
    // 离线路径保持可用（11/11）
    const j = readJson(R1_DIR, '06-final-combat-runtime-matrix.json');
    const off = j.sections.offline;
    assert.equal(off.count, 11);
    assert.equal(off.results.WIN, 11);
  });

  it('10: 平衡迭代记录与失败归因资产完整性', () => {
    const hist = readJson(R1_DIR, '04-balance-iteration-history.json').records;
    assert.equal(hist.rounds.length, 4);
    assert.deepEqual(hist.rounds.map((r: any) => r.round), [1, 2, 3, 4]);
    const fail = readJson(R1_DIR, '03-boss-failure-analysis.json').records;
    assert.equal(fail.bosses.length, 11);
    assert.equal(fail.uniformAttributionRejected, true);
    for (const b of fail.bosses) {
      assert.ok(Array.isArray(b.attribution.primary) && b.attribution.primary.length > 0, `${b.bossId} attribution`);
    }
    const eco = readJson(R1_DIR, '08-balance-economy-impact.json').records;
    assert.equal(eco.budgetsUnchanged.oncePointsTotal, 34730);
    assert.equal(eco.budgetsUnchanged.activeOncePointsAfterImplB, 8830);
    assert.equal(eco.rewardsUnchanged.ancestorsFullRotationPoints, 345);
    const recov = readJson(R1_DIR, '07-recovery-and-survivability.json').records;
    assert.equal(recov.manualPillRealUse.result.ok, true);
    assert.ok(recov.manualPillRealUse.result.hpHealed > 0);
    assert.equal(recov.manualPillRealUse.after.count, 0);
  });
});
