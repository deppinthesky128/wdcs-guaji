/**
 * 仙途道树 (Dao Tree) 系统逻辑
 *
 * - 点数：境界 r (0..29) 应得总点数 = (r+1)(r+2)/2 → R00=1 … R29=465。
 *   第 k 次突破 (进入 realmIndex k) 额外获得 k+1 点。旧存档在加载/迁移时自动补齐。
 * - 节点：等级上限 1；cost === tier；需满足 minPrereqCount（Lv2+ 严格 2 合 1）。
 * - 退点：单点退还不得使任一已点亮子节点失去前置约束；一键洗树保留道根并全额返还。
 * - 原版与 Mod 通用（不做 modId 门控）。
 */
import type {
  DaoCombatRuntime,
  DaoKeystoneFlag,
  DaoTreeBonuses,
  DaoTreeEvaluatedBonuses,
  DaoTreeState,
  GameState,
} from '../types';
import { DAO_ROOT_ID, DAO_TREE_CHILDREN, DAO_TREE_NODE_MAP } from '../data/daoTreeData';

export const DAO_MAX_REALM_INDEX = 29;

/** 境界 realmIndex 对应的累计应得总点数 */
export function getDaoTreePointsForRealm(realmIndex: number): number {
  const r = Math.max(0, Math.min(DAO_MAX_REALM_INDEX, Math.floor(Number(realmIndex) || 0)));
  return ((r + 1) * (r + 2)) / 2;
}

export function createInitialDaoTreeState(realmIndex = 0): DaoTreeState {
  return {
    unlockedNodeIds: [DAO_ROOT_ID],
    totalPoints: getDaoTreePointsForRealm(realmIndex),
    spentPoints: 0,
  };
}

/**
 * 规范化道树状态：补齐缺失字段、剔除非法/重复节点、确保道根常亮、
 * 移除前置约束已失效的节点，并按节点表重算已花费点数。
 */
export function normalizeDaoTreeState(raw: unknown, realmIndex: number): DaoTreeState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<DaoTreeState>;
  const listed = Array.isArray(src.unlockedNodeIds) ? src.unlockedNodeIds : [];
  const valid = new Set<string>([DAO_ROOT_ID]);
  for (const id of listed) {
    if (typeof id === 'string' && DAO_TREE_NODE_MAP[id]) valid.add(id);
  }
  // 迭代剔除不满足前置的节点，直到稳定
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of [...valid]) {
      if (id === DAO_ROOT_ID) continue;
      const node = DAO_TREE_NODE_MAP[id];
      const have = node.prereqNodeIds.filter((p) => valid.has(p)).length;
      if (have < node.minPrereqCount) {
        valid.delete(id);
        changed = true;
      }
    }
  }
  const totalPoints = getDaoTreePointsForRealm(realmIndex);
  let ordered = [DAO_ROOT_ID, ...listed.filter((id) => id !== DAO_ROOT_ID && valid.has(id))];
  ordered = [...new Set(ordered)];
  let spent = ordered.reduce((s, id) => s + (DAO_TREE_NODE_MAP[id]?.cost ?? 0), 0);
  // 若花费超过应得（如境界被回退），按点亮逆序回收，保持依赖安全
  if (spent > totalPoints) {
    const kept = new Set(ordered);
    for (let i = ordered.length - 1; i > 0 && spent > totalPoints; i -= 1) {
      const id = ordered[i];
      const children = DAO_TREE_CHILDREN[id] ?? [];
      const safe = children.every((c) => {
        if (!kept.has(c)) return true;
        const cn = DAO_TREE_NODE_MAP[c];
        const have = cn.prereqNodeIds.filter((p) => p !== id && kept.has(p)).length;
        return have >= cn.minPrereqCount;
      });
      if (!safe) continue;
      kept.delete(id);
      spent -= DAO_TREE_NODE_MAP[id].cost;
    }
    if (spent > totalPoints) {
      return createInitialDaoTreeState(realmIndex);
    }
    ordered = ordered.filter((id) => kept.has(id));
  }
  return { unlockedNodeIds: ordered, totalPoints, spentPoints: spent };
}

/** 确保 state.daoTree 存在且合法，返回该引用 */
export function ensureDaoTreeState(state: GameState): DaoTreeState {
  state.daoTree = normalizeDaoTreeState(state.daoTree, state.realmIndex);
  return state.daoTree;
}

/** 按当前境界同步应得总点数（突破、加载、迁移时调用） */
export function syncDaoTreePointsForRealm(state: GameState): DaoTreeState {
  return ensureDaoTreeState(state);
}

export function getDaoAvailablePoints(tree: DaoTreeState): number {
  return Math.max(0, tree.totalPoints - tree.spentPoints);
}

export function countUnlockedPrereqs(tree: DaoTreeState, nodeId: string): number {
  const node = DAO_TREE_NODE_MAP[nodeId];
  if (!node) return 0;
  const set = new Set(tree.unlockedNodeIds);
  return node.prereqNodeIds.filter((p) => set.has(p)).length;
}

export function canUnlockDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; reason?: string } {
  const tree = ensureDaoTreeState(state);
  const node = DAO_TREE_NODE_MAP[nodeId];
  if (!node) return { ok: false, reason: '未知的道树节点。' };
  if (tree.unlockedNodeIds.includes(nodeId)) return { ok: false, reason: '该节点已点亮。' };
  const have = countUnlockedPrereqs(tree, nodeId);
  if (have < node.minPrereqCount) {
    return {
      ok: false,
      reason: `前置节点不足（${have}/${node.minPrereqCount}）。`,
    };
  }
  if (getDaoAvailablePoints(tree) < node.cost) {
    return {
      ok: false,
      reason: `道点不足：需要 ${node.cost} 点，剩余 ${getDaoAvailablePoints(tree)} 点。`,
    };
  }
  return { ok: true };
}

export function unlockDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; message: string } {
  const check = canUnlockDaoNode(state, nodeId);
  if (!check.ok) return { ok: false, message: check.reason ?? '无法点亮。' };
  const tree = state.daoTree!;
  const node = DAO_TREE_NODE_MAP[nodeId];
  tree.unlockedNodeIds.push(nodeId);
  tree.spentPoints += node.cost;
  return { ok: true, message: `道树点亮【${node.name}】（-${node.cost} 道点）。` };
}

export function canRefundDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; reason?: string } {
  const tree = ensureDaoTreeState(state);
  if (nodeId === DAO_ROOT_ID) return { ok: false, reason: '道根不可退还。' };
  const node = DAO_TREE_NODE_MAP[nodeId];
  if (!node) return { ok: false, reason: '未知的道树节点。' };
  const set = new Set(tree.unlockedNodeIds);
  if (!set.has(nodeId)) return { ok: false, reason: '该节点尚未点亮。' };
  set.delete(nodeId);
  for (const childId of DAO_TREE_CHILDREN[nodeId] ?? []) {
    if (!set.has(childId)) continue;
    const child = DAO_TREE_NODE_MAP[childId];
    const have = child.prereqNodeIds.filter((p) => set.has(p)).length;
    if (have < child.minPrereqCount) {
      return { ok: false, reason: `退还将导致【${child.name}】前置不足，请先退还该节点。` };
    }
  }
  return { ok: true };
}

export function refundDaoNode(
  state: GameState,
  nodeId: string
): { ok: boolean; message: string } {
  const check = canRefundDaoNode(state, nodeId);
  if (!check.ok) return { ok: false, message: check.reason ?? '无法退还。' };
  const tree = state.daoTree!;
  const node = DAO_TREE_NODE_MAP[nodeId];
  tree.unlockedNodeIds = tree.unlockedNodeIds.filter((id) => id !== nodeId);
  tree.spentPoints = Math.max(0, tree.spentPoints - node.cost);
  return { ok: true, message: `已退还【${node.name}】（+${node.cost} 道点）。` };
}

export function resetDaoTree(state: GameState): { ok: boolean; message: string; refunded: number } {
  const tree = ensureDaoTreeState(state);
  const refunded = tree.spentPoints;
  state.daoTree = createInitialDaoTreeState(state.realmIndex);
  return {
    ok: true,
    refunded,
    message: refunded > 0 ? `道树已重置，返还 ${refunded} 道点。` : '道树尚未点亮任何节点。',
  };
}

const ZERO_BONUSES: Required<DaoTreeBonuses> = {
  atkPct: 0,
  defPct: 0,
  maxHpPct: 0,
  maxQiPct: 0,
  critRateFlat: 0,
  critDmgPct: 0,
  hitRatePct: 0,
  dodgeRateFlat: 0,
  attackSpeedFlat: 0,
  attackSpeedPct: 0,
  armorPenFlat: 0,
  ignoreDefFlat: 0,
  ignoreCritRedFlat: 0,
  executeThresholdFlat: 0,
  executeDmgFlat: 0,
  dmgReductionFlat: 0,
  comboRateFlat: 0,
  counterDmgFlat: 0,
  swordQiPct: 0,
  ignoreEnemyPenFlat: 0,
  ignoreEnemyTrueHitFlat: 0,
  hpRegenPctPerSec: 0,
  cultivationRatePct: 0,
  maxDodgeCap: 0,
  maxDmgReductionCap: 0,
  maxAttackSpeedCap: 0,
  maxArmorPenCap: 0,
  strength: 0,
  constitution: 0,
  agility: 0,
  boneRoot: 0,
  comprehension: 0,
  moveSpeed: 0,
};

/**
 * 汇总已点亮节点的加成与 Keystone 标记。不修改 state（纯函数，可在属性计算中频繁调用）。
 * 无 daoTree 字段的旧存档返回全零加成。
 */
export function evaluateDaoTreeBonuses(state: Pick<GameState, 'daoTree'>): DaoTreeEvaluatedBonuses {
  const bonuses: Required<DaoTreeBonuses> = { ...ZERO_BONUSES };
  const keystones: DaoKeystoneFlag[] = [];
  const ids = state.daoTree?.unlockedNodeIds;
  if (!Array.isArray(ids) || ids.length <= 1) return { bonuses, keystones };
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const node = DAO_TREE_NODE_MAP[id];
    if (!node) continue;
    for (const [k, v] of Object.entries(node.bonuses) as [keyof DaoTreeBonuses, number][]) {
      if (typeof v === 'number' && Number.isFinite(v)) bonuses[k] += v;
    }
    if (node.keystoneFlags) {
      for (const f of node.keystoneFlags) if (!keystones.includes(f)) keystones.push(f);
    }
  }
  return { bonuses, keystones };
}

// ----------------------------------------------------------------------------
// 战斗 Keystone 辅助 (在线 tickCombat 与离线期望结算共用常量/公式)
// ----------------------------------------------------------------------------

export const DAO_KS = {
  bloodLeechRatio: 0.08,
  bloodLeechCapPctMaxHp: 0.15,
  executeLostHpRatio: 0.15,
  executeLostHpAtkCap: 3,
  swordQiMinAtkRatio: 0.25,
  absoluteArmorPenMult: 3,
  absoluteArmorPenSpeed: 1.0,
  chargeMult: 8,
  chargeSpeed: 0.5,
  hybridBladeSwordSpeed: 2.5,
  thirdHitMult: 4.5,
  overflowPenToAtk: 2.5,
  bodyReflectPctMaxHp: 0.2,
  bodyReflectAtkCap: 4,
  bodyDefStrikeDefRatio: 1.0,
  bodyDefStrikeHpRatio: 0.02,
  bodyRegenPct: 0.15,
  bodyRegenIntervalSec: 5,
  maxHitCapPct: 0.1,
  hpTrueStrikePct: 0.1,
  hpTrueStrikeAtkCap: 2.5,
  hpTrueStrikeMinHpRatio: 0.2,
  dodgeStrikeEvery: 3,
  dodgeStrikeMult: 2.4,
  dodgeComboWindowSec: 2,
  shadowHitRatio: 0.6,
  dodgeStackMax: 10,
  dodgeStackDmgPct: 0.06,
  dodgeStackDodgePct: 0.02,
  dodgeStackDurationSec: 8,
  bladeAgilityEmpowerPct: 1.5,
  bodyAgilityDodgeHealPct: 0.03,
  bodyAgilityNegateChance: 0.15,
  swordBodyCritHealPct: 0.02,
} as const;

export function hasDaoKeystone(
  stats: { daoKeystones?: DaoKeystoneFlag[] },
  flag: DaoKeystoneFlag
): boolean {
  return Array.isArray(stats.daoKeystones) && stats.daoKeystones.includes(flag);
}

export function createDaoCombatRuntime(): DaoCombatRuntime {
  return {
    hitCounter: 0,
    dodgeCounter: 0,
    dodgeStacks: 0,
    comboWindowSec: 0,
    dodgeStackSec: 0,
    regenTimerSec: 0,
    empoweredHits: 0,
  };
}

export function getDaoCombatRuntime(state: GameState): DaoCombatRuntime {
  const rt = state.combat.daoRuntime;
  if (!rt || typeof rt !== 'object') {
    state.combat.daoRuntime = createDaoCombatRuntime();
    return state.combat.daoRuntime;
  }
  const fresh = createDaoCombatRuntime();
  for (const k of Object.keys(fresh) as (keyof DaoCombatRuntime)[]) {
    if (typeof rt[k] !== 'number' || !Number.isFinite(rt[k])) rt[k] = fresh[k];
  }
  return rt;
}

/**
 * 离线期望结算用的 Keystone 修正（与在线公式同源的期望值近似）。
 * 无道树加成时所有修正均为恒等值 (×1 / +0 / Infinity 上限)。
 */
export interface DaoOfflineModifiers {
  defFactorMult: number;
  swingMult: number;
  /** 替代 (1 + critRate × critBonus) 的暴击期望；null 表示沿用原公式 */
  critExpectOverride: ((normalCritExpect: number) => number) | null;
  extraFlatPerHit: (monsterMaxHp: number) => number;
  monsterHitCap: number;
  hpRegenPerSec: number;
  extraPerMonsterSwing: (dodgeChance: number) => number;
  monsterHitTakenMult: number;
}

export function computeDaoOfflineModifiers(stats: {
  atk: number;
  def: number;
  maxHp: number;
  critRate: number;
  critDmg: number;
  daoKeystones?: DaoKeystoneFlag[];
  daoIgnoreDef?: number;
  daoHpRegenPctPerSec?: number;
}): DaoOfflineModifiers {
  const ks = new Set(stats.daoKeystones ?? []);
  const has = (f: DaoKeystoneFlag) => ks.has(f);
  const ignoreDef = Math.max(0, Math.min(0.8, stats.daoIgnoreDef ?? 0));
  let swingMult = 1;
  if (has('blade_absolute_armor_pen')) swingMult *= DAO_KS.absoluteArmorPenMult;
  if (has('agility_shadow_double_hit')) swingMult *= 1 + DAO_KS.shadowHitRatio;
  if (has('agility_stack_dodge_buff')) swingMult *= 1 + DAO_KS.dodgeStackDmgPct * 3;
  let critExpectOverride: DaoOfflineModifiers['critExpectOverride'] = null;
  if (has('blade_charge_8x_crit')) {
    critExpectOverride = () => DAO_KS.chargeMult;
  } else if (has('blade_3rd_hit_450_crit')) {
    critExpectOverride = (normal) => (normal * 2 + DAO_KS.thirdHitMult) / 3;
  }
  const atk = Math.max(0, stats.atk);
  const maxHp = Math.max(1, stats.maxHp);
  const flatParts: ((monsterMaxHp: number) => number)[] = [];
  if (has('body_def_hp_strike')) {
    flatParts.push(
      () => stats.def * DAO_KS.bodyDefStrikeDefRatio + maxHp * DAO_KS.bodyDefStrikeHpRatio
    );
  }
  if (has('body_hp_20pct_true_strike')) {
    flatParts.push(() => Math.min(maxHp * DAO_KS.hpTrueStrikePct, atk * DAO_KS.hpTrueStrikeAtkCap));
  }
  if (has('sword_execute_lost_hp_15')) {
    // 平均已损失 50% 气血的期望
    flatParts.push((mhp) =>
      Math.min(mhp * 0.5 * DAO_KS.executeLostHpRatio, atk * DAO_KS.executeLostHpAtkCap)
    );
  }
  const extraFlatPerHit = (monsterMaxHp: number) =>
    flatParts.reduce((s, f) => s + Math.max(0, f(Math.max(0, monsterMaxHp))), 0);
  let hpRegenPerSec = maxHp * Math.max(0, stats.daoHpRegenPctPerSec ?? 0);
  if (has('body_def_hp_strike')) {
    hpRegenPerSec += (maxHp * DAO_KS.bodyRegenPct) / DAO_KS.bodyRegenIntervalSec;
  }
  const swingExtras: ((dodgeChance: number) => number)[] = [];
  if (has('body_no_crit_30hp_reflect')) {
    swingExtras.push(
      (dc) => Math.min(maxHp * DAO_KS.bodyReflectPctMaxHp, atk * DAO_KS.bodyReflectAtkCap) * (1 - dc)
    );
  }
  if (has('agility_dodge_3x240_strike')) {
    swingExtras.push((dc) => (dc / DAO_KS.dodgeStrikeEvery) * atk * DAO_KS.dodgeStrikeMult);
  }
  return {
    defFactorMult: has('blade_absolute_armor_pen') ? 0 : 1 - ignoreDef,
    swingMult,
    critExpectOverride,
    extraFlatPerHit,
    monsterHitCap: has('body_max_hit_cap_10pct') ? Math.max(1, maxHp * DAO_KS.maxHitCapPct) : Infinity,
    hpRegenPerSec,
    extraPerMonsterSwing: (dc) => swingExtras.reduce((s, f) => s + Math.max(0, f(dc)), 0),
    monsterHitTakenMult: has('hybrid_body_agility_apex') ? 1 - DAO_KS.bodyAgilityNegateChance : 1,
  };
}
