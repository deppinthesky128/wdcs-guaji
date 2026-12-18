import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from '../data/explorationData';
import { ITEMS } from '../data/items';
import { MAPS, MONSTERS, NPCS } from '../data/maps';
import { REALMS } from '../data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from '../data/skills';
import { QUESTS, SECTS } from '../data/techniques';
import { TEN_FIEND_LIST } from '../data/tenFiendsData';
import { VIRTUAL_GOD_SHOP_ITEMS, VIRTUAL_GOD_TRIALS } from '../data/virtualGodRealmData';
import {
  ACADEMY_QUESTS,
  ACADEMY_SHOP_ITEMS,
  GENIUS_COMPETITION_EVENTS,
  UPPER_FACTION_COMMISSIONS,
  UPPER_FACTION_SHOP_ITEMS,
} from '../data/upperRealmSystemsData';
import {
  ANCIENT_FRONTLINE_FORMATIONS,
  BORDERLAND_WAR_CAMPAIGNS,
  IMPERIAL_PASS_SHOP_ITEMS,
} from '../data/nineHeavensSystemsData';
import {
  EXOTIC_DUAL_ROUTE_OPS,
  EXOTIC_EXCHANGE_ITEMS,
  SKY_ABYSS_CROSSING_STEPS,
} from '../data/exoticRealmSystemsData';
import {
  IMMORTAL_KING_WAR_IMPRINT_TRIALS,
  WAR_EXCHANGE_SHOP,
  WAR_FRONT_FORMATIONS,
  WAR_MISSIONS,
} from '../data/warCampaignData';
import {
  BURIAL_IMPRINTS,
  IMMORTAL_ARTIFACTS,
  IMMORTAL_DOMAIN_SHOP,
  IMMORTAL_DOMAIN_TRIALS,
  IMMORTAL_FACTIONS,
  IMMORTAL_LAWS,
  LONGEVITY_ROAD_STAGES,
} from '../data/immortalDomainSystemsData';
import {
  DARK_EROSION_RESEARCH_STAGES,
  GUIDING_PALACES,
  SEA_SHOP_ITEMS,
  SEA_TRIALS,
  SEA_VOYAGE_EVENTS,
} from '../data/seaOfRealmsSystemsData';
import {
  ANCIENT_CORPSE_SITES,
  DARK_LAND_ZONE_RULES,
  DARK_ORIGIN_BRANCHES,
  DEEP_GUIDING_PALACES,
  VOL10_SHOP_ITEMS,
  VOL10_TRIALS,
  YUANSHI_ULTIMATE_STAGES,
} from '../data/ultimateAncientLandSystemsData';
import {
  V11_PURIFY_METHODS,
  V11_REGION_PURIFICATIONS,
  V11_SEAL_STAGES,
  V11_SHOP_ITEMS,
  V11_SOURCE_NODES,
  V11_SOURCE_REFINEMENT_PATHS,
} from '../data/aboveHeavensSystemsData';
import { BOSS_CATEGORY_TO_MARROW_ID } from '../data/ascensionGearChainData';
import { BOAT_UPGRADE_TIERS } from './seaVoyageSystem';
import { DropEntry, GameState, ItemDefinition, MonsterDefinition } from '../types';
import { resolveBossCategory } from './bossCategorySystem';
import { getDisplayItem, getDisplayMap, getDisplayMonster, isModEnabled } from './modSystem';

export function getDropPityKey(monsterId: string, itemId: string): string {
  return `${monsterId}:${itemId}`;
}

/**
 * Deterministic drop pity thresholds (anti-softlock guarantee):
 * - Elite drops: 4 kills guaranteed
 * - Boss / rare drops (chance <= 0.35): 6 kills guaranteed
 * - Standard drops (< 100%): 8 kills guaranteed
 */
export function getDropPityThreshold(monster: MonsterDefinition, drop: DropEntry): number {
  if (drop.chance >= 0.999) return 1;
  if (monster.tier === 'elite') return 4;
  if (monster.tier === 'boss' || drop.chance <= 0.35) return 6;
  return 8;
}

const ULTRA_RARE_RARITIES = new Set(['legendary', 'artifact', 'immortal', 'primordial']);

/**
 * Stage 7 drop rate scaling:
 * - Standard drops: reduced 20×
 * - Rarest drops (chance <= 0.12 or legendary/artifact/immortal/primordial rarity): reduced 50×
 */
export function getEffectiveDropChance(drop: DropEntry, itemDef?: ItemDefinition): number {
  const isRarest =
    drop.chance <= 0.12 || Boolean(itemDef && ULTRA_RARE_RARITIES.has(itemDef.rarity));
  const divisor = isRarest ? 50 : 20;
  return drop.chance / divisor;
}

/**
 * Rolls a monster drop with Stage 7 20x/50x drop scaling and persistent pity counter protection.
 * Drops marked `noPity: true` (such as ultra-rare special boss artifacts) bypass pity guarantees.
 */
export function rollDropWithPity(
  state: GameState,
  monster: MonsterDefinition,
  drop: DropEntry,
  dropRateBonus: number,
  rng: () => number
): { dropped: boolean; pityTriggered: boolean; currentFailCount: number; threshold: number } {
  if (!state.pityCounters) {
    state.pityCounters = {};
  }
  const key = getDropPityKey(monster.id, drop.itemId);
  const threshold = getDropPityThreshold(monster, drop);
  const priorFails = state.pityCounters[key] ?? 0;
  const effectiveChance = getEffectiveDropChance(drop, ITEMS[drop.itemId]) * dropRateBonus;

  if (rng() <= effectiveChance) {
    state.pityCounters[key] = 0;
    return { dropped: true, pityTriggered: false, currentFailCount: 0, threshold };
  }

  if (drop.noPity) {
    return { dropped: false, pityTriggered: false, currentFailCount: priorFails, threshold };
  }

  const nextFails = priorFails + 1;
  if (nextFails >= threshold) {
    state.pityCounters[key] = 0;
    return { dropped: true, pityTriggered: true, currentFailCount: 0, threshold };
  }

  state.pityCounters[key] = nextFails;
  return { dropped: false, pityTriggered: false, currentFailCount: nextFails, threshold };
}

/**
 * Estimates combat power score for a monster using the same scale as player combatPower.
 */
export function estimateMonsterPower(monster: MonsterDefinition): number {
  return Math.round(
    monster.atk * 4.2 +
      monster.def * 3.1 +
      monster.hp * 0.16 +
      monster.attackSpeed * 120
  );
}

export interface PowerAuditEntry {
  mapId: string;
  mapName: string;
  recommendedPower: number;
  monsterId: string;
  monsterName: string;
  tier: MonsterDefinition['tier'];
  estimatedPower: number;
  ratioToMapBaseline: number;
  status: 'ok' | 'warning' | 'cliff';
  note: string;
}

export function auditCombatPowerCurve(state: GameState): PowerAuditEntry[] {
  const entries: PowerAuditEntry[] = [];
  const modActive = isModEnabled(state, 'perfect_zhetian');

  for (const map of Object.values(MAPS)) {
    if (map.modId && !modActive) continue;
    if (map.type === 'safe') continue;
    const mobs = Object.values(MONSTERS).filter(
      (m) => m.mapId === map.id && (!m.modId || modActive)
    );
    if (mobs.length === 0) continue;

    // Compare monsters against the map's normal/median baseline
    const normalMobs = mobs.filter((m) => m.tier === 'normal');
    const baseline =
      normalMobs.length > 0
        ? normalMobs.reduce((s, m) => s + estimateMonsterPower(m), 0) / normalMobs.length
        : Math.max(1, estimateMonsterPower(mobs[0]));

    const dMap = getDisplayMap(state, map.id);
    for (const m of mobs) {
      const dm = getDisplayMonster(state, m.id) ?? m;
      const pwr = estimateMonsterPower(m);
      const ratio = Number((pwr / Math.max(1, baseline)).toFixed(2));

      let status: PowerAuditEntry['status'] = 'ok';
      let note = '曲线平稳';
      if (map.isEndgameBossMap) {
        note = '终极纯首领禁域（按序解锁 · 60分钟刷新）';
      } else if (map.regionGroup === 'above_heavens') {
        note = m.v11PowerAnchor?.hiddenChallenge
          ? '第十一卷独立隐藏极限挑战（5000T · 不卡主线）'
          : m.tier === 'boss'
            ? '第十一卷多阶段局部封印首领（独立锚定曲线）'
            : '第十一卷上苍独立锚定曲线（5T–280T）';
      } else if (
        // CONTENT-05-IMPL-B-R1: 豁免仅限 R1 十一位 Boss 所在的 XII-22 / XII-23（护法与十祖）；
        // 不再扩大到整个 v12_dark_altar / XII-24 高原意识或其它地图，避免屏蔽真实数值异常。
        map.id === 'xii_m22_myriad_ancestor_altar_periphery' ||
        map.id === 'xii_m23_ten_ancestor_oblivion_hall'
      ) {
        // 第十二卷终局祭坛（XII-22 护法安澜 / XII-23 十祖）接入 R1 三围与专属机制，
        // 属独立常量锚定曲线（按权威/战前准备/强化面板评测），不计入前卷普通怪基准跨度审计。
        note = '第十二卷终局祭坛首领（R1 正式三围与专属机制锚定，按权威与战前准备评测）';
      } else if (m.tier === 'normal' && (ratio < 0.45 || ratio > 1.85)) {
        status = 'warning';
        note = '普通怪偏离同图基准区间';
      } else if (m.tier === 'elite' && ratio > 6.5) {
        status = 'warning';
        note = '精英怪高于同图基准较多';
      } else if (m.tier === 'boss' && ratio > 22 && map.id !== 'sea_of_realms' && map.id !== 'imperial_pass') {
        status = 'cliff';
        note = '区域首领跨度偏大（需确保可先刷普通/精英养成）';
      } else if (m.tier === 'boss' && (map.id === 'sea_of_realms' || map.id === 'imperial_pass')) {
        note = '高阶多境界终极试炼图（真仙→仙帝阶梯首领）';
      }

      entries.push({
        mapId: map.id,
        mapName: dMap.name,
        recommendedPower: map.recommendedPower,
        monsterId: m.id,
        monsterName: dm.name,
        tier: m.tier,
        estimatedPower: pwr,
        ratioToMapBaseline: ratio,
        status,
        note,
      });
    }
  }

  return entries;
}

export interface MaterialSupplyAuditEntry {
  itemId: string;
  itemName: string;
  usedBy: string[];
  sources: string[];
  hasAlternativeChannel: boolean;
  status: 'ok' | 'single_source' | 'unreachable_error';
}

/**
 * Verifies every item required by realms, crafting recipes, or quests has >=1 real source.
 * Unreachable materials are flagged as 'unreachable_error' (red alert in diagnostics).
 */
export function auditMaterialSupplyChain(state: GameState): MaterialSupplyAuditEntry[] {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const usages = new Map<string, Set<string>>();

  const recordUsage = (itemId: string, label: string) => {
    if (!usages.has(itemId)) usages.set(itemId, new Set());
    usages.get(itemId)!.add(label);
  };

  for (const r of REALMS) {
    for (const reqItem of r.breakthroughReq.requiredItems ?? []) {
      recordUsage(reqItem.itemId, `境界突破:${r.fullName}`);
    }
  }
  for (const rec of CRAFTING_RECIPES) {
    if (rec.modId && !modActive) continue;
    for (const ing of rec.ingredients) {
      recordUsage(ing.itemId, `工坊配方:${rec.name}`);
    }
  }
  for (const q of QUESTS) {
    if (q.modId && !modActive) continue;
    for (const obj of q.objectives) {
      if (obj.type === 'gather') {
        recordUsage(obj.targetId, `任务需求:${q.title}`);
      }
    }
  }
  if (modActive) {
    for (const node of EXPLORATION_NODES) {
      for (const reqItem of node.requiredItems ?? []) {
        recordUsage(reqItem.itemId, `古迹探索:${node.title}`);
      }
    }
    for (const fiend of TEN_FIEND_LIST) {
      for (const st of fiend.stages) {
        if (st.futureLocked) continue;
        for (const reqItem of st.requiredItems ?? []) {
          recordUsage(reqItem.itemId, `十凶传承:${fiend.name}·${st.name}`);
        }
      }
    }
    for (const form of ANCIENT_FRONTLINE_FORMATIONS) {
      for (const reqItem of form.requiredItems) {
        recordUsage(reqItem.itemId, `古代阵线修复:${form.name}`);
      }
    }
    for (const step of SKY_ABYSS_CROSSING_STEPS) {
      for (const reqItem of step.requiredItems ?? []) {
        recordUsage(reqItem.itemId, `跨越天渊:${step.title}`);
      }
    }
    for (const wf of WAR_FRONT_FORMATIONS) {
      for (const reqItem of wf.requiredItems) {
        recordUsage(reqItem.itemId, `边荒防御大阵:${wf.name}`);
      }
    }
    for (const law of IMMORTAL_LAWS) {
      recordUsage(law.costItemId, `仙道法则参悟:${law.name}`);
    }
    for (const imp of BURIAL_IMPRINTS) {
      recordUsage(imp.requiredItemId, `葬土生死印记:${imp.name}`);
    }
    for (const art of IMMORTAL_ARTIFACTS) {
      for (const st of art.stages) {
        for (const reqItem of st.requiredItems) {
          recordUsage(reqItem.itemId, `仙器阶段(${st.stageLabel}):${art.name}`);
        }
      }
    }
    for (const st of LONGEVITY_ROAD_STAGES) {
      for (const reqItem of st.requiredItems) {
        recordUsage(reqItem.itemId, `长生古路前段:${st.title}`);
      }
    }
    for (const tier of BOAT_UPGRADE_TIERS) {
      for (const reqItem of tier.requiredItems) {
        recordUsage(reqItem.itemId, `界海渡舟升级:${tier.title}`);
      }
    }
    for (const pal of GUIDING_PALACES) {
      for (const reqItem of pal.requiredItems) {
        recordUsage(reqItem.itemId, `接引古殿修复:${pal.name}`);
      }
    }
    for (const res of DARK_EROSION_RESEARCH_STAGES) {
      for (const reqItem of res.requiredItems) {
        recordUsage(reqItem.itemId, `黑暗侵蚀防护研究:${res.title}`);
      }
    }
    for (const dpal of DEEP_GUIDING_PALACES) {
      for (const reqItem of dpal.requiredItems) {
        recordUsage(reqItem.itemId, `深层接引古殿修复:${dpal.name}`);
      }
    }
    for (const ys of YUANSHI_ULTIMATE_STAGES) {
      for (const reqItem of ys.requiredItems) {
        recordUsage(reqItem.itemId, `原始真解终极篇参悟:${ys.title}`);
      }
    }
    for (const dob of DARK_ORIGIN_BRANCHES) {
      recordUsage(dob.requiredItemId, `黑暗本源研究:${dob.name}`);
    }
    for (const rp of V11_REGION_PURIFICATIONS) {
      recordUsage(rp.costItemId, `第十一卷区域净化:${rp.regionName}`);
    }
    for (const sr of V11_SOURCE_REFINEMENT_PATHS) {
      recordUsage(sr.costItemId, `第十一卷源质淬炼:${sr.name}`);
    }
    for (const st of V11_SEAL_STAGES) {
      for (const reqItem of st.costItems) {
        recordUsage(reqItem.itemId, `第十一卷局部封印:${st.title}`);
      }
    }
    for (const pm of V11_PURIFY_METHODS) {
      for (const reqItem of pm.costItems) {
        recordUsage(reqItem.itemId, `第十一卷侵蚀净化:${pm.name}`);
      }
    }
  }

  // Build real source index
  const sourceIndex = new Map<string, Set<string>>();
  const addSource = (itemId: string, src: string) => {
    if (!sourceIndex.has(itemId)) sourceIndex.set(itemId, new Set());
    sourceIndex.get(itemId)!.add(src);
  };

  for (const act of GATHERING_ACTIONS) {
    if (act.modId && !modActive) continue;
    addSource(act.outputItemId, `采集:${act.name}`);
    if (act.rareDrop) addSource(act.rareDrop.itemId, `采集稀有:${act.name}`);
  }
  for (const rec of CRAFTING_RECIPES) {
    if (rec.modId && !modActive) continue;
    addSource(rec.outputItemId, `制作合成:${rec.name}`);
  }
  for (const m of Object.values(MONSTERS)) {
    if (m.modId && !modActive) continue;
    const dm = getDisplayMonster(state, m.id) ?? m;
    for (const d of m.drops) {
      addSource(d.itemId, `怪物掉落(含保底):${dm.name}`);
    }
    if (
      modActive &&
      (m as MonsterDefinition & { challengeable?: boolean }).challengeable !== false
    ) {
      const cat = resolveBossCategory(m);
      const marrowId = cat ? BOSS_CATEGORY_TO_MARROW_ID[cat] : undefined;
      if (marrowId) {
        addSource(marrowId, `首领必掉(道髓):${dm.name}`);
      }
    }
  }
  for (const npc of Object.values(NPCS)) {
    if (npc.modId && !modActive) continue;
    for (const sh of npc.shopItems ?? []) {
      addSource(sh.itemId, `NPC商店/兑换:${npc.name}`);
    }
  }
  for (const sect of Object.values(SECTS)) {
    for (const sh of sect.shopItems) {
      addSource(sh.itemId, `宗门兑换:${sect.name}`);
    }
  }
  if (modActive) {
    for (const puz of Object.values(EXPLORATION_PUZZLES)) {
      for (const it of puz.rewards.items ?? []) {
        addSource(it.itemId, `解谜奖励:${puz.title}`);
      }
    }
    for (const node of EXPLORATION_NODES) {
      for (const it of node.rewards.items ?? []) {
        addSource(it.itemId, `探索事件:${node.title}`);
      }
      if (node.npcDialogue?.grantItemBeforeComplete) {
        addSource(
          node.npcDialogue.grantItemBeforeComplete.itemId,
          `NPC剧情对话:${node.title}`
        );
      }
    }
    for (const tr of VIRTUAL_GOD_TRIALS) {
      for (const it of tr.rewards.items ?? []) {
        addSource(it.itemId, `虚神界试炼:${tr.name}`);
      }
    }
    for (const sh of VIRTUAL_GOD_SHOP_ITEMS) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `虚神界兑换殿:${sh.name}`);
      }
    }
    for (const sh of ACADEMY_SHOP_ITEMS) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `天神书院藏经阁:${sh.name}`);
      }
    }
    for (const aq of ACADEMY_QUESTS) {
      for (const it of aq.rewardItems ?? []) {
        addSource(it.itemId, `天神书院任务:${aq.title}`);
      }
    }
    for (const sh of UPPER_FACTION_SHOP_ITEMS) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `三千道州势力兑换:${sh.name}`);
      }
    }
    for (const comm of UPPER_FACTION_COMMISSIONS) {
      for (const it of comm.rewardItems ?? []) {
        addSource(it.itemId, `道统势力委托:${comm.title}`);
      }
    }
    for (const ev of GENIUS_COMPETITION_EVENTS) {
      for (const it of ev.rewards.items ?? []) {
        addSource(it.itemId, `三千州天才竞争:${ev.name}`);
      }
    }
    for (const sh of IMPERIAL_PASS_SHOP_ITEMS) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `帝关贡献兑换:${sh.name}`);
      }
    }
    for (const camp of BORDERLAND_WAR_CAMPAIGNS) {
      for (const it of camp.rewards.items) {
        addSource(it.itemId, `边荒防御战役:${camp.name}`);
      }
    }
    for (const sh of EXOTIC_EXCHANGE_ITEMS) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `黑砂集异域印记兑换:${sh.name}`);
      }
    }
    for (const op of EXOTIC_DUAL_ROUTE_OPS) {
      for (const it of op.rewards.items) {
        addSource(it.itemId, `异域双路线行动:${op.name}`);
      }
    }
    for (const sh of WAR_EXCHANGE_SHOP) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `前线大营战功兑换:${sh.name}`);
      }
    }
    for (const wm of WAR_MISSIONS) {
      for (const it of wm.rewards.items) {
        addSource(it.itemId, `边荒战争任务:${wm.name}`);
      }
    }
    for (const tr of Object.values(IMMORTAL_KING_WAR_IMPRINT_TRIALS)) {
      for (const it of tr.rewards.items) {
        addSource(it.itemId, `历史投影试炼:${tr.name}`);
      }
    }
    for (const sh of IMMORTAL_DOMAIN_SHOP) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `仙域葬土令牌兑换:${sh.name}`);
      }
    }
    for (const fac of IMMORTAL_FACTIONS) {
      addSource(fac.commissionRewardItemId, `仙域葬土势力委托:${fac.name}`);
    }
    for (const tr of IMMORTAL_DOMAIN_TRIALS) {
      for (const it of tr.rewards.items) {
        addSource(it.itemId, `第八卷试炼:${tr.name}`);
      }
    }
    for (const sh of SEA_SHOP_ITEMS) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `界海远航印记兑换:${sh.name}`);
      }
    }
    for (const tr of SEA_TRIALS) {
      for (const it of tr.rewards.items) {
        addSource(it.itemId, `第九卷界海试炼:${tr.name}`);
      }
    }
    for (const ev of SEA_VOYAGE_EVENTS) {
      addSource(ev.rewardItemId, `界海航渡事件:${ev.title}`);
    }
    for (const sh of VOL10_SHOP_ITEMS) {
      if (sh.rewardItemId) {
        addSource(sh.rewardItemId, `彼岸印记兑换:${sh.name}`);
      }
    }
    for (const tr of VOL10_TRIALS) {
      for (const it of tr.rewards.items) {
        addSource(it.itemId, `第十卷彼岸试炼:${tr.name}`);
      }
    }
    for (const cs of ANCIENT_CORPSE_SITES) {
      addSource(cs.rewardItemId, `古代尸骸带调查:${cs.name}`);
    }
    for (const dz of DARK_LAND_ZONE_RULES) {
      addSource(dz.rewardItemId, `黑暗之地勘测:${dz.name}`);
    }
    for (const sh of V11_SHOP_ITEMS) {
      addSource(sh.rewardItemId, `第十一卷上苍源质兑换:${sh.name}`);
    }
    for (const sn of V11_SOURCE_NODES) {
      addSource(sn.rewardItemId, `第十一卷源质节点:${sn.title}`);
    }
  }

  const results: MaterialSupplyAuditEntry[] = [];
  for (const [itemId, usedSet] of usages.entries()) {
    const def = getDisplayItem(state, itemId) ?? ITEMS[itemId];
    if (!def) continue;
    if (def.modId && !modActive) continue;
    const sources = Array.from(sourceIndex.get(itemId) ?? []);
    const status: MaterialSupplyAuditEntry['status'] =
      sources.length === 0
        ? 'unreachable_error'
        : sources.length === 1
          ? 'single_source'
          : 'ok';
    results.push({
      itemId,
      itemName: def.name,
      usedBy: Array.from(usedSet),
      sources,
      hasAlternativeChannel: sources.length >= 2,
      status,
    });
  }

  return results.sort((a, b) => {
    const order = { unreachable_error: 0, single_source: 1, ok: 2 };
    return order[a.status] - order[b.status];
  });
}

export interface ExplorationGraphAuditResult {
  hasCycles: boolean;
  cyclePaths: string[];
  recipeCycles?: string[];
  unreachableMainNodes: string[];
  missingPuzzleRefs: string[];
  totalNodes: number;
  totalPuzzles: number;
}

/**
 * Checks exploration node prerequisites and map prereqMapIds for circular dependencies
 * or broken references.
 */
export function auditExplorationGraph(state: GameState): ExplorationGraphAuditResult {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const nodes = EXPLORATION_NODES.filter((n) => !n.modId || modActive);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cyclePaths: string[] = [];

  const dfsNode = (id: string, stack: string[]) => {
    if (visiting.has(id)) {
      cyclePaths.push([...stack, id].join(' -> '));
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const node = nodeMap.get(id);
    for (const dep of node?.requiredNodes ?? []) {
      if (nodeMap.has(dep)) dfsNode(dep, [...stack, id]);
    }
    visiting.delete(id);
    visited.add(id);
  };

  for (const n of nodes) dfsNode(n.id, []);

  // Also check map prereqMapIds for cycles
  const mapVisiting = new Set<string>();
  const mapVisited = new Set<string>();
  const dfsMap = (mapId: string, stack: string[]) => {
    if (mapVisiting.has(mapId)) {
      cyclePaths.push(`MAP:${[...stack, mapId].join(' -> ')}`);
      return;
    }
    if (mapVisited.has(mapId)) return;
    mapVisiting.add(mapId);
    for (const dep of MAPS[mapId]?.prereqMapIds ?? []) {
      if (MAPS[dep]) dfsMap(dep, [...stack, mapId]);
    }
    mapVisiting.delete(mapId);
    mapVisited.add(mapId);
  };
  for (const m of Object.values(MAPS)) dfsMap(m.id, []);

  const unreachableMainNodes: string[] = [];
  const missingPuzzleRefs: string[] = [];

  for (const n of nodes) {
    if (n.puzzleId && !EXPLORATION_PUZZLES[n.puzzleId]) {
      missingPuzzleRefs.push(`${n.id}:${n.puzzleId}`);
    }
    if (n.category === 'main') {
      for (const dep of n.requiredNodes ?? []) {
        const depNode = nodeMap.get(dep);
        if (!depNode || depNode.category !== 'main') {
          unreachableMainNodes.push(`${n.id} 依赖非主线或缺失节点 ${dep}`);
        }
      }
    }
  }

  // Check crafting recipe item graph for circular dependencies (A needs B, B needs A)
  const recipeEdges = new Map<string, string[]>();
  for (const rec of CRAFTING_RECIPES) {
    if (rec.modId && !modActive) continue;
    const list = recipeEdges.get(rec.outputItemId) ?? [];
    for (const ing of rec.ingredients) {
      if (!list.includes(ing.itemId)) list.push(ing.itemId);
    }
    recipeEdges.set(rec.outputItemId, list);
  }
  const recVisiting = new Set<string>();
  const recVisited = new Set<string>();
  const recipeCycles: string[] = [];
  const dfsRecipe = (itemId: string, stack: string[]) => {
    if (recVisiting.has(itemId)) {
      const cyc = `RECIPE:${[...stack, itemId].join(' -> ')}`;
      recipeCycles.push(cyc);
      cyclePaths.push(cyc);
      return;
    }
    if (recVisited.has(itemId)) return;
    recVisiting.add(itemId);
    for (const dep of recipeEdges.get(itemId) ?? []) {
      if (recipeEdges.has(dep)) dfsRecipe(dep, [...stack, itemId]);
    }
    recVisiting.delete(itemId);
    recVisited.add(itemId);
  };
  for (const outId of recipeEdges.keys()) dfsRecipe(outId, []);

  return {
    hasCycles: cyclePaths.length > 0,
    cyclePaths,
    recipeCycles,
    unreachableMainNodes,
    missingPuzzleRefs,
    totalNodes: nodes.length,
    totalPuzzles: Object.values(EXPLORATION_PUZZLES).filter((p) => !p.modId || modActive).length,
  };
}
