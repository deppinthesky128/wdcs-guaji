import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from '../data/explorationData';
import { MAPS, MONSTERS } from '../data/maps';
import { getRealmByIndex } from '../data/realms';
import { SKILLS } from '../data/skills';
import { TALENT_LIST, TALENT_TIER_META, TALENTS } from '../data/talentsData';
import { QUESTS } from '../data/techniques';
import { HISTORICAL_CLUE_MAP } from '../data/worldLore';
import { formatCompactCn } from '../format';
import type {
  BossCategory,
  GameState,
  SkillId,
  TalentBonuses,
  TalentDefinition,
  TalentProgress,
  TalentsState,
  TalentTier,
} from '../types';
import { BOSS_CATEGORY_LABELS } from './bossCategorySystem';
import { getDisplayMap, getDisplayMonster, isModEnabled } from './modSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export interface TalentRequirementCheckItem {
  label: string;
  met: boolean;
  detail: string;
}

const NODE_BY_ID = new Map(EXPLORATION_NODES.map((n) => [n.id, n]));
const PUZZLE_BY_ID = new Map(Object.values(EXPLORATION_PUZZLES).map((p) => [p.id, p]));
const QUEST_BY_ID = new Map(QUESTS.map((q) => [q.id, q]));

export function createInitialTalentsState(): TalentsState {
  return { entries: {} };
}

export function cloneTalentsState(talents: TalentsState): TalentsState {
  const entries: Record<string, TalentProgress> = {};
  for (const [id, entry] of Object.entries(talents?.entries ?? {})) {
    entries[id] = { ...entry };
  }
  return { entries };
}

export function ensureTalentsState(state: GameState): void {
  if (!state.talents || !state.talents.entries) {
    state.talents = createInitialTalentsState();
  }
}

export function isTalentVisible(state: GameState, talent: TalentDefinition): boolean {
  if (!talent.modId) return true;
  return isModEnabled(state, talent.modId);
}

export function getVisibleTalents(state: GameState): TalentDefinition[] {
  return TALENT_LIST.filter((t) => isTalentVisible(state, t));
}

export function isTalentOwned(state: GameState, talentId: string): boolean {
  ensureTalentsState(state);
  return Boolean(state.talents.entries[talentId]?.unlocked);
}

export function getTalentProgress(state: GameState, talentId: string): TalentProgress | null {
  ensureTalentsState(state);
  return state.talents.entries[talentId] ?? null;
}

/**
 * Checks whether ALL non-repeatable exploration nodes (main + side + hidden)
 * on a given map have been completed.
 */
export function isMapAllExplorationComplete(
  state: GameState,
  mapId: string
): { done: number; total: number; complete: boolean } {
  const nodes = EXPLORATION_NODES.filter(
    (n) =>
      n.mapId === mapId &&
      n.category !== 'repeatable' &&
      (!n.modId || isModEnabled(state, n.modId))
  );
  const completed = state.exploration?.completedNodes ?? [];
  const done = nodes.filter((n) => completed.includes(n.id)).length;
  const total = nodes.length;
  return { done, total, complete: total > 0 && done >= total };
}

export function canUnlockTalent(
  state: GameState,
  talentId: string
): { canUnlock: boolean; reasons: string[]; checks: TalentRequirementCheckItem[] } {
  ensureTalentsState(state);
  const def = TALENTS[talentId];
  if (!def) return { canUnlock: false, reasons: ['未找到该天赋神通'], checks: [] };
  if (!isTalentVisible(state, def)) {
    return { canUnlock: false, reasons: ['所属扩展 Mod 未启用'], checks: [] };
  }
  if (state.talents.entries[talentId]?.unlocked) {
    return { canUnlock: false, reasons: ['已觉醒此神通（不可重复获取）'], checks: [] };
  }
  if (def.obtainMode === 'boss_drop') {
    const bossName = def.dropBossId
      ? (getDisplayMonster(state, def.dropBossId)?.name ?? MONSTERS[def.dropBossId]?.name ?? def.dropBossId)
      : def.unlockSource;
    return {
      canUnlock: false,
      reasons: [`仅限击败特定强敌掉落：${def.unlockSource}`],
      checks: [
        {
          label: `首领专属掉落`,
          met: false,
          detail: `击败【${bossName}】概率领悟`,
        },
      ],
    };
  }

  const reasons: string[] = [];
  const checks: TalentRequirementCheckItem[] = [];

  if (def.minRealmIndex !== undefined) {
    const reqRealm = getRealmByIndex(def.minRealmIndex).fullName;
    const met = state.realmIndex >= def.minRealmIndex;
    checks.push({
      label: `境界要求`,
      met,
      detail: met ? `已达【${reqRealm}】` : `需达【${reqRealm}】`,
    });
    if (!met) reasons.push(`需达到【${reqRealm}】`);
  }

  if (def.prereqTalentId) {
    const preDef = TALENTS[def.prereqTalentId];
    const preName = preDef?.name ?? def.prereqTalentId;
    const preProg = state.talents.entries[def.prereqTalentId];
    const reqComp = def.prereqComprehension ?? 100;
    const curComp = preProg?.unlocked ? Math.floor(preProg.comprehension) : 0;
    const met = Boolean(preProg?.unlocked && preProg.comprehension >= reqComp);
    checks.push({
      label: `前置神通【${preName}】`,
      met,
      detail: preProg?.unlocked ? `感悟 ${curComp}% / ${reqComp}%` : `尚未觉醒（需感悟≥${reqComp}%）`,
    });
    if (!preProg?.unlocked) {
      reasons.push(`需先觉醒前置神通【${preName}】`);
    } else if (preProg.comprehension < reqComp) {
      reasons.push(`需【${preName}】感悟度达 ${reqComp}%（当前 ${curComp}%）`);
    }
  }

  const gate = def.unlockGate;
  if (gate) {
    for (const mapId of gate.requiredMapAllExploration ?? []) {
      const mapName = getDisplayMap(state, mapId)?.name ?? MAPS[mapId]?.name ?? mapId;
      const prog = isMapAllExplorationComplete(state, mapId);
      checks.push({
        label: `【${mapName}】全探索与隐藏机缘`,
        met: prog.complete,
        detail: `${prog.done}/${prog.total}`,
      });
      if (!prog.complete) {
        reasons.push(`需完成【${mapName}】全部探索与隐藏机缘（${prog.done}/${prog.total}）`);
      }
    }

    for (const nodeId of gate.requiredExplorationNodes ?? []) {
      const node = NODE_BY_ID.get(nodeId);
      const label = node ? `完成探索【${node.title}】` : `完成探索节点 ${nodeId}`;
      const met = Boolean(state.exploration?.completedNodes?.includes(nodeId));
      checks.push({ label, met, detail: met ? '已完成' : '未完成' });
      if (!met) reasons.push(`需${label}`);
    }

    for (const puzId of gate.requiredPuzzles ?? []) {
      const puz = PUZZLE_BY_ID.get(puzId);
      const label = puz ? `解谜【${puz.title}】` : `古迹解谜 ${puzId}`;
      const met = Boolean(state.exploration?.puzzles?.[puzId]?.solved);
      checks.push({ label, met, detail: met ? '已破解' : '未破解' });
      if (!met) reasons.push(`需完成${label}`);
    }

    for (const clueId of gate.requiredClues ?? []) {
      const clue = HISTORICAL_CLUE_MAP[clueId];
      const label = clue ? `古史勘察【${clue.title}】` : `古史线索 ${clueId}`;
      const met = Boolean(state.lore?.discoveredClues?.includes(clueId));
      checks.push({ label, met, detail: met ? '已勘破' : '未勘破' });
      if (!met) reasons.push(`需完成${label}`);
    }

    for (const flag of gate.requiredPlotFlags ?? []) {
      const met = Boolean(state.lore?.plotFlags?.includes(flag));
      checks.push({ label: `剧情里程碑`, met, detail: met ? '已达成' : '未达成' });
      if (!met) reasons.push('需完成对应剧情节点推进');
    }

    for (const bossId of gate.requiredDefeatedBosses ?? []) {
      const bossName =
        getDisplayMonster(state, bossId)?.name ?? MONSTERS[bossId]?.name ?? bossId;
      const met = state.defeatedBosses.includes(bossId);
      checks.push({
        label: `击败强敌【${bossName}】`,
        met,
        detail: met ? '已击败' : '未击败',
      });
      if (!met) reasons.push(`需击败【${bossName}】`);
    }

    for (const req of gate.requiredMonsterKills ?? []) {
      const { monsterId: mobId, count: reqCount } = req;
      if (!reqCount) continue;
      const mobName =
        getDisplayMonster(state, mobId)?.name ?? MONSTERS[mobId]?.name ?? mobId;
      const cur = state.codex?.monsters?.[mobId] ?? 0;
      const met = cur >= reqCount;
      checks.push({
        label: `斩灭【${mobName}】`,
        met,
        detail: `${formatCompactCn(cur)} / ${formatCompactCn(reqCount)}`,
      });
      if (!met) reasons.push(`需累计击败【${mobName}】×${reqCount}（当前 ${cur}）`);
    }

    for (const [cat, reqCount] of Object.entries(gate.requiredBossCategoryKills ?? {})) {
      if (!reqCount) continue;
      const bCat = cat as BossCategory;
      const cur = state.bossCategoryKills?.[bCat] ?? 0;
      const met = cur >= reqCount;
      const catLabel = BOSS_CATEGORY_LABELS[bCat] ?? bCat;
      checks.push({
        label: `斩灭${catLabel}`,
        met,
        detail: `${formatCompactCn(cur)} / ${formatCompactCn(reqCount)}`,
      });
      if (!met) reasons.push(`需累计斩灭${catLabel}×${reqCount}（当前 ${cur}）`);
    }

    for (const [skKey, reqLv] of Object.entries(gate.requiredSkills ?? {})) {
      if (!reqLv) continue;
      const skId = skKey as SkillId;
      const skDef = SKILLS[skId];
      const curLv = state.skills?.[skId]?.level ?? 0;
      const met = curLv >= reqLv;
      const skName = skDef?.name ?? skId;
      checks.push({
        label: `技能【${skName}】`,
        met,
        detail: `Lv.${curLv} / Lv.${reqLv}`,
      });
      if (!met) reasons.push(`需【${skName}】达 Lv.${reqLv}（当前 Lv.${curLv}）`);
    }

    for (const questId of gate.requiredQuests ?? []) {
      const q = QUEST_BY_ID.get(questId);
      const qProg = state.quests?.[questId];
      const met = Boolean(qProg && (qProg.status === 'completed' || qProg.status === 'claimed'));
      const label = q ? `完成任务【${q.title}】` : `完成任务 ${questId}`;
      checks.push({ label, met, detail: met ? '已完成' : '未完成' });
      if (!met) reasons.push(`需${label}`);
    }

    if (gate.requiredKunpengStage !== undefined) {
      const curStage = state.tenFiends?.entries?.kunpeng?.stage ?? 0;
      const met = curStage >= gate.requiredKunpengStage;
      checks.push({
        label: `十凶鲲鹏传承阶段`,
        met,
        detail: `${curStage} 阶 / ${gate.requiredKunpengStage} 阶`,
      });
      if (!met) reasons.push(`需十凶鲲鹏传承达 ${gate.requiredKunpengStage} 阶（当前 ${curStage} 阶）`);
    }

    for (const mapId of gate.requiredUnlockedMaps ?? []) {
      const mapName = getDisplayMap(state, mapId)?.name ?? MAPS[mapId]?.name ?? mapId;
      const met = state.unlockedMaps.includes(mapId);
      checks.push({
        label: `踏足区域【${mapName}】`,
        met,
        detail: met ? '已解锁' : '未解锁',
      });
      if (!met) reasons.push(`需解锁地图【${mapName}】`);
    }

    if (gate.requiredTechniqueLevel) {
      const minLevel = gate.requiredTechniqueLevel.minLevel;
      const count = gate.requiredTechniqueLevel.count ?? 1;
      const metCount = Object.values(state.techniques).filter((tp) => tp.level >= minLevel).length;
      const met = metCount >= count;
      checks.push({
        label: `${count} 门功法达 ${minLevel} 重`,
        met,
        detail: `${metCount} / ${count} 门`,
      });
      if (!met) reasons.push(`需至少 ${count} 门功法修至 ${minLevel} 重（当前 ${metCount} 门）`);
    }
  }

  return { canUnlock: reasons.length === 0, reasons, checks };
}

export function unlockTalent(
  state: GameState,
  talentId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '觉醒神通');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const check = canUnlockTalent(state, talentId);
  if (!check.canUnlock) {
    return { ok: false, message: check.reasons[0] ?? '尚未满足觉醒条件' };
  }
  const def = TALENTS[talentId];
  state.talents.entries[talentId] = {
    id: talentId,
    unlocked: true,
    active: true,
    comprehension: def.tier === 'UEX' ? 100 : 10,
    unlockedAt: Date.now(),
  };
  return {
    ok: true,
    message: `觉醒【${def.tier} · ${def.name}】！${def.effectSummary}`,
  };
}

/**
 * Grant a talent directly from a Boss drop (respects unique/no-duplicate semantics).
 */
export function grantTalentFromDrop(
  state: GameState,
  talentId: string
): { granted: boolean; message?: string } {
  if (!checkGlobalStateMutationAllowed(state, '领悟掉落神通').allowed) {
    return { granted: false };
  }
  ensureTalentsState(state);
  const def = TALENTS[talentId];
  if (!def || !isTalentVisible(state, def)) return { granted: false };
  if (state.talents.entries[talentId]?.unlocked) {
    // Already owned — unique talents cannot be duplicated; boost comprehension slightly if < 100
    if (state.talents.entries[talentId].comprehension < 100) {
      state.talents.entries[talentId].comprehension = Math.min(
        100,
        state.talents.entries[talentId].comprehension + 25
      );
    }
    return { granted: false };
  }
  state.talents.entries[talentId] = {
    id: talentId,
    unlocked: true,
    active: true,
    comprehension: def.tier === 'UEX' ? 100 : 25,
    unlockedAt: Date.now(),
  };
  return {
    granted: true,
    message: `逆天机缘！领悟掉落神通【${def.tier} · ${def.name}】！`,
  };
}

export function toggleTalentActive(
  state: GameState,
  talentId: string
): { ok: boolean; active: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '切换神通运转');
  if (!writeGate.allowed) {
    return { ok: false, active: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  ensureTalentsState(state);
  const entry = state.talents.entries[talentId];
  const def = TALENTS[talentId];
  if (!entry?.unlocked || !def) {
    return { ok: false, active: false, message: '尚未觉醒该神通' };
  }
  entry.active = !entry.active;
  return {
    ok: true,
    active: entry.active,
    message: `${entry.active ? '已催动' : '已收敛'}神通【${def.name}】`,
  };
}

/**
 * Spend cultivation XP to comprehend/deepen an owned talent (0..100%).
 * Required to climb the 13-step 他化自在 chain cleanly.
 */
function hasActiveVisibleTalent(state: GameState, talentId: string): boolean {
  const entry = state.talents?.entries?.[talentId];
  if (!entry?.unlocked || !entry.active) return false;
  const def = TALENTS[talentId];
  return Boolean(def && isTalentVisible(state, def));
}

export function comprehendTalent(
  state: GameState,
  talentId: string,
  amountPct = 20
): { ok: boolean; message: string; comprehension?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '参悟神通');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  ensureTalentsState(state);
  const entry = state.talents.entries[talentId];
  const def = TALENTS[talentId];
  if (!entry?.unlocked || !def) {
    return { ok: false, message: '尚未觉醒该神通' };
  }
  if (entry.comprehension >= 100) {
    return { ok: false, message: `【${def.name}】感悟已臻圆满（100%）` };
  }
  const tierIdx = Object.keys(TALENT_TIER_META).indexOf(def.tier);
  const xpCost = Math.max(500, Math.floor(800 * Math.pow(3.2, Math.max(0, tierIdx))));
  if (state.cultivationXp < xpCost) {
    return { ok: false, message: `参悟需要修为 ${xpCost.toLocaleString()}，当前不足` };
  }
  const doubleGain = hasActiveVisibleTalent(state, 'tal_ys_11_wandao_tonggui') ? 2 : 1;
  state.cultivationXp -= xpCost;
  entry.comprehension = Math.min(
    100,
    Math.round((entry.comprehension + amountPct * doubleGain) * 10) / 10
  );
  return {
    ok: true,
    comprehension: entry.comprehension,
    message: `参悟【${def.name}】感悟度提升至 ${Math.floor(entry.comprehension)}%${doubleGain > 1 ? '（真解无界·感悟翻倍）' : ''}`,
  };
}

/**
 * Passive comprehension trickle from combat kills for all currently active visible talents.
 */
export function advanceTalentsComprehensionOnKill(
  state: GameState,
  isBossOrElite: boolean,
  kills = 1
): string[] {
  ensureTalentsState(state);
  const killCount = Math.max(1, Math.floor(kills));
  const messages: string[] = [];
  const doubleGain = hasActiveVisibleTalent(state, 'tal_ys_11_wandao_tonggui') ? 2 : 1;
  const mult = (isBossOrElite ? 2.0 : 1.0) * doubleGain * killCount;
  for (const [id, entry] of Object.entries(state.talents.entries)) {
    if (!entry.unlocked || !entry.active || entry.comprehension >= 100) continue;
    const def = TALENTS[id];
    if (!def || !isTalentVisible(state, def)) continue;
    const gain = (TALENT_TIER_META[def.tier]?.compreGainPerKill ?? 2) * mult;
    entry.comprehension = Math.min(100, Math.round((entry.comprehension + gain) * 10) / 10);
    if (entry.comprehension >= 100) {
      messages.push(`神通【${def.tier} · ${def.name}】感悟度已臻圆满（100%），可演化更高阶神通！`);
    }
  }
  return messages;
}

/**
 * Aggregate multiplicative/percentage bonuses from all active visible talents.
 * Note: UEX talents grant full listed bonuses immediately (100% power);
 * lower tiers scale from 60% (at 0% comprehension) to 100% (at 100% comprehension).
 * When 原始真解・终极篇 is active, all other active talents receive a passive +12% amplification layer.
 */
export function getTalentStatBonuses(state: GameState): Required<TalentBonuses> {
  ensureTalentsState(state);
  const total: Required<TalentBonuses> = {
    atkPct: 0,
    maxHpPct: 0,
    hitRatePct: 0,
    skillXpMultPct: 0,
    defPct: 0,
    maxQiPct: 0,
    critDmgPct: 0,
    cultivationRatePct: 0,
    spiritSensePct: 0,
    dodgeRatePct: 0,
    critRateFlat: 0,
  };

  const hasYuanshiUltimate = hasActiveVisibleTalent(state, 'tal_ys_10_zhongjipian');

  for (const [id, entry] of Object.entries(state.talents.entries)) {
    if (!entry.unlocked || !entry.active) continue;
    const def = TALENTS[id];
    if (!def || !isTalentVisible(state, def)) continue;
    const baseScale =
      def.tier === 'UEX' ? 1 : 0.6 + 0.4 * Math.min(1, Math.max(0, entry.comprehension / 100));
    const ampMult = hasYuanshiUltimate && id !== 'tal_ys_10_zhongjipian' ? 1.12 : 1;
    const scale = baseScale * ampMult;
    const b = def.bonuses;
    total.atkPct += (b.atkPct ?? 0) * scale;
    total.maxHpPct += (b.maxHpPct ?? 0) * scale;
    total.hitRatePct += (b.hitRatePct ?? 0) * scale;
    total.skillXpMultPct += (b.skillXpMultPct ?? 0) * scale;
    total.defPct += (b.defPct ?? 0) * scale;
    total.maxQiPct += (b.maxQiPct ?? 0) * scale;
    total.critDmgPct += (b.critDmgPct ?? 0) * scale;
    total.cultivationRatePct += (b.cultivationRatePct ?? 0) * scale;
    total.spiritSensePct += (b.spiritSensePct ?? 0) * scale;
    total.dodgeRatePct += (b.dodgeRatePct ?? 0) * scale;
    total.critRateFlat += (b.critRateFlat ?? 0) * scale;
  }
  return total;
}

export function countOwnedTalentsByTier(state: GameState, tier: TalentTier): number {
  ensureTalentsState(state);
  let count = 0;
  for (const [id, entry] of Object.entries(state.talents.entries)) {
    if (!entry.unlocked) continue;
    const def = TALENTS[id];
    if (!def || !isTalentVisible(state, def)) continue;
    if (def.tier === tier) count += 1;
  }
  return count;
}

export interface TalentsIntegrityAuditResult {
  totalTalents: number;
  circularPrereqPaths: string[];
  brokenRefs: string[];
  aboveSrRealmOnlyCount: number;
  bonusDimensionCounts: {
    offense: number;
    defense: number;
    agility: number;
    cultivation: number;
  };
  ok: boolean;
}

/**
 * Audits all 414 talents for circular dependencies, broken node/puzzle/boss/prereq references,
 * non-realm-only gating above SR, and balanced stat/style coverage.
 */
export function auditTalentsIntegrity(): TalentsIntegrityAuditResult {
  const circularPrereqPaths: string[] = [];
  const brokenRefs: string[] = [];
  let aboveSrRealmOnlyCount = 0;
  const bonusDimensionCounts = { offense: 0, defense: 0, agility: 0, cultivation: 0 };

  const visiting = new Set<string>();
  const visited = new Set<string>();

  const dfs = (id: string, stack: string[]) => {
    if (visiting.has(id)) {
      circularPrereqPaths.push([...stack, id].join(' -> '));
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const def = TALENTS[id];
    if (def?.prereqTalentId) {
      if (!TALENTS[def.prereqTalentId]) {
        brokenRefs.push(`${id}:missing_prereq:${def.prereqTalentId}`);
      } else {
        dfs(def.prereqTalentId, [...stack, id]);
      }
    }
    visiting.delete(id);
    visited.add(id);
  };

  const aboveSrTiers = new Set<TalentTier>(['SSR', 'UR', 'EX', 'EX+', 'EX++', 'EX+++', 'UEX']);

  for (const t of TALENT_LIST) {
    dfs(t.id, []);

    if (t.dropBossId && !MONSTERS[t.dropBossId]) {
      brokenRefs.push(`${t.id}:missing_dropBoss:${t.dropBossId}`);
    }
    const g = t.unlockGate;
    if (g) {
      for (const nId of g.requiredExplorationNodes ?? []) {
        if (!NODE_BY_ID.has(nId)) brokenRefs.push(`${t.id}:missing_node:${nId}`);
      }
      for (const pId of g.requiredPuzzles ?? []) {
        if (!PUZZLE_BY_ID.has(pId)) brokenRefs.push(`${t.id}:missing_puzzle:${pId}`);
      }
      for (const bId of g.requiredDefeatedBosses ?? []) {
        if (!MONSTERS[bId]) brokenRefs.push(`${t.id}:missing_boss:${bId}`);
      }
      for (const mId of g.requiredMapAllExploration ?? []) {
        if (!MAPS[mId]) brokenRefs.push(`${t.id}:missing_map:${mId}`);
      }
    }

    if (aboveSrTiers.has(t.tier) && t.obtainMode !== 'boss_drop') {
      const hasNonRealmGate = Boolean(
        t.prereqTalentId ||
          (g &&
            ((g.requiredMapAllExploration?.length ?? 0) > 0 ||
              (g.requiredExplorationNodes?.length ?? 0) > 0 ||
              (g.requiredPuzzles?.length ?? 0) > 0 ||
              (g.requiredClues?.length ?? 0) > 0 ||
              (g.requiredPlotFlags?.length ?? 0) > 0 ||
              (g.requiredDefeatedBosses?.length ?? 0) > 0 ||
              (g.requiredMonsterKills?.length ?? 0) > 0 ||
              Object.keys(g.requiredBossCategoryKills ?? {}).length > 0 ||
              Object.keys(g.requiredSkills ?? {}).length > 0 ||
              (g.requiredQuests?.length ?? 0) > 0 ||
              g.requiredKunpengStage !== undefined ||
              (g.requiredUnlockedMaps?.length ?? 0) > 0 ||
              Boolean(g.requiredTechniqueLevel)))
      );
      if (!hasNonRealmGate) {
        aboveSrRealmOnlyCount += 1;
      }
    }

    const b = t.bonuses;
    if ((b.atkPct ?? 0) > 0 || (b.critDmgPct ?? 0) > 0 || (b.critRateFlat ?? 0) > 0) {
      bonusDimensionCounts.offense += 1;
    }
    if ((b.defPct ?? 0) > 0 || (b.maxHpPct ?? 0) > 0) {
      bonusDimensionCounts.defense += 1;
    }
    if ((b.dodgeRatePct ?? 0) > 0 || (b.hitRatePct ?? 0) > 0) {
      bonusDimensionCounts.agility += 1;
    }
    if ((b.cultivationRatePct ?? 0) > 0 || (b.skillXpMultPct ?? 0) > 0 || (b.spiritSensePct ?? 0) > 0) {
      bonusDimensionCounts.cultivation += 1;
    }
  }

  return {
    totalTalents: TALENT_LIST.length,
    circularPrereqPaths,
    brokenRefs,
    aboveSrRealmOnlyCount,
    bonusDimensionCounts,
    ok:
      circularPrereqPaths.length === 0 &&
      brokenRefs.length === 0 &&
      aboveSrRealmOnlyCount === 0,
  };
}

