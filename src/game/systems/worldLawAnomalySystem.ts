import { ITEMS } from '../data/items';
import { REALMS } from '../data/realms';
import { WORLD_FRAGMENT_ANOMALIES } from '../data/seaOfRealmsSystemsData';
import {
  CombatStyleId,
  GameState,
  SeaFragmentId,
  SeaRouteLayer,
} from '../types';
import { appendSeaVoyageLog, applyDarkErosion, ensureSeaOfRealmsState } from './darkErosionSystem';
import { addItemToInventory, getItemCount } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { appendLog, syncQuestProgress } from './questSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

// =========================================================================
// 1. Principle 1: Realm Breakthroughs Unlock Real Mechanical Capabilities
//    (Extends existing REALMS 0..29 — NEVER duplicates realm tiers!)
// =========================================================================

export interface RealmSeaCapabilityProfile {
  realmIndex: number;
  realmName: string;
  maxVoyageLayer: SeaRouteLayer;
  maxLayerIndex: number; // 1=prep, 2=shallow, 3=mid, 4=deep, 5=dam_frontier
  timeAnomalyToleration: number; // 0..1
  spaceStormAdapt: number; // 0..1
  darkResistBasePct: number; // 0..0.25
  stabilityDiscountPct: number; // 0..0.30
  canEnterSeaOfRealms: boolean;
  canSurveyDamFrontier: boolean;
  capabilitySummary: string;
}

export function getRealmSeaCapabilities(realmIndex: number): RealmSeaCapabilityProfile {
  const clamped = Math.max(0, Math.min(REALMS.length - 1, realmIndex));
  const realmName = REALMS[clamped]?.fullName ?? `境界 #${clamped}`;

  if (clamped >= 27) {
    return {
      realmIndex: clamped,
      realmName,
      maxVoyageLayer: 'dam_frontier',
      maxLayerIndex: 5,
      timeAnomalyToleration: 0.96,
      spaceStormAdapt: 0.96,
      darkResistBasePct: 0.25,
      stabilityDiscountPct: 0.3,
      canEnterSeaOfRealms: true,
      canSurveyDamFrontier: true,
      capabilitySummary: '仙王级跨海承载力：可抵达堤坝前沿远眺域，承受禁忌风暴外围观测（严禁越过堤坝）。',
    };
  }
  if (clamped === 26) {
    return {
      realmIndex: clamped,
      realmName,
      maxVoyageLayer: 'deep',
      maxLayerIndex: 4,
      timeAnomalyToleration: 0.85,
      spaceStormAdapt: 0.85,
      darkResistBasePct: 0.2,
      stabilityDiscountPct: 0.24,
      canEnterSeaOfRealms: true,
      canSurveyDamFrontier: false,
      capabilitySummary: '仙尊级界海承载力：可深入黑暗潮汐海域与深层古殿，大幅削减暗潮侵蚀与航渡损耗。',
    };
  }
  if (clamped === 25) {
    return {
      realmIndex: clamped,
      realmName,
      maxVoyageLayer: 'deep',
      maxLayerIndex: 4,
      timeAnomalyToleration: 0.72,
      spaceStormAdapt: 0.72,
      darkResistBasePct: 0.16,
      stabilityDiscountPct: 0.18,
      canEnterSeaOfRealms: true,
      canSurveyDamFrontier: false,
      capabilitySummary: '大罗金仙跨海承载力：可进入寂灭战场与接引古殿群，主导修复跨海古阵网络。',
    };
  }
  if (clamped === 24) {
    return {
      realmIndex: clamped,
      realmName,
      maxVoyageLayer: 'mid',
      maxLayerIndex: 3,
      timeAnomalyToleration: 0.55,
      spaceStormAdapt: 0.55,
      darkResistBasePct: 0.12,
      stabilityDiscountPct: 0.12,
      canEnterSeaOfRealms: true,
      canSurveyDamFrontier: false,
      capabilitySummary: '太乙金仙跨海承载力：可深入枯法废界、万灵遗园与镜海遗墟三方中层破碎世界。',
    };
  }
  if (clamped === 23) {
    return {
      realmIndex: clamped,
      realmName,
      maxVoyageLayer: 'shallow',
      maxLayerIndex: 2,
      timeAnomalyToleration: 0.35,
      spaceStormAdapt: 0.35,
      darkResistBasePct: 0.08,
      stabilityDiscountPct: 0.06,
      canEnterSeaOfRealms: true,
      canSurveyDamFrontier: false,
      capabilitySummary: '金仙初渡权限：可开启筹备港、穿越初始航道并探索岁月回环与浮陆浅层残界。',
    };
  }
  return {
    realmIndex: clamped,
    realmName,
    maxVoyageLayer: 'prep',
    maxLayerIndex: 1,
    timeAnomalyToleration: 0.15,
    spaceStormAdapt: 0.15,
    darkResistBasePct: 0.04,
    stabilityDiscountPct: 0,
    canEnterSeaOfRealms: false,
    canSurveyDamFrontier: false,
    capabilitySummary: '需先突破至【金仙】并完成第八卷长生古路前段获取界海初标，方可正式启航。',
  };
}

// =========================================================================
// 2. Principle 5: Old-System Revitalization Evaluator
//    (Lv.999 Gathering, Fishing/Hunting/Cooking, Forging/ArtifactForging,
//     Alchemy/PillRefining, Old Equipment Affixes, 458 Talents & Techniques!)
// =========================================================================

export interface OldSystemSynergyDetail {
  id:
    | 'gathering_999'
    | 'fishing_hunting_cooking'
    | 'forging_artifact'
    | 'alchemy_pills'
    | 'old_equipment_affixes'
    | 'talents_and_techniques';
  label: string;
  active: boolean;
  metricText: string;
  bonusText: string;
}

export interface OldSystemRevitalizationReport {
  activeCount: number;
  totalCategories: number;
  voyageStabilityBonus: number;
  erosionResistBonusPct: number;
  anomalyPowerBonusPct: number;
  details: OldSystemSynergyDetail[];
}

export function evaluateOldSystemRevitalization(state: GameState): OldSystemRevitalizationReport {
  const skills = state.skills;
  const gatherLevels = [
    skills?.mining?.level ?? 1,
    skills?.woodcutting?.level ?? 1,
    skills?.herbalism?.level ?? 1,
    skills?.hunting?.level ?? 1,
    skills?.fishing?.level ?? 1,
  ];
  const avgGatherLv = Math.round(gatherLevels.reduce((a, b) => a + b, 0) / gatherLevels.length);
  const maxGatherLv = Math.max(...gatherLevels);
  const gatherActive = maxGatherLv >= 30;

  const fishLv = skills?.fishing?.level ?? 1;
  const huntLv = skills?.hunting?.level ?? 1;
  const cookLv = skills?.cooking?.level ?? 1;
  const rationStock = getItemCount(state, 'food_v9_voyage_ration') + getItemCount(state, 'food_v9_law_adapt_feast');
  const cookingActive = cookLv >= 25 || rationStock > 0;

  const forgeLv = skills?.forging?.level ?? 1;
  const artForgeLv = skills?.artifactForging?.level ?? 1;
  const forgeActive = Math.max(forgeLv, artForgeLv) >= 25;

  const alchemyLv = skills?.alchemy?.level ?? 1;
  const pillLv = skills?.pillRefining?.level ?? 1;
  const alchemyActive = Math.max(alchemyLv, pillLv) >= 25;

  // Evaluate old equipment affixes (moveSpeed, dodgeRate, dmgReduction, armorPen, qiRegen, swordQiDmg, counterDmg)
  let affixScore = 0;
  const eqEntries = Object.values(state.equipment ?? {});
  const usefulAffixKeys = new Set([
    'moveSpeed',
    'dodgeRate',
    'dmgReduction',
    'armorPen',
    'qiRegen',
    'swordQiDmg',
    'counterDmg',
  ]);
  for (const eq of eqEntries) {
    if (!eq) continue;
    const baseStats = ITEMS[eq.itemId]?.baseStats ?? {};
    if ((baseStats.moveSpeed ?? 0) > 0) affixScore += 1;
    if ((baseStats.dodgeRate ?? 0) > 0) affixScore += 1;
    if ((baseStats.dmgReduction ?? 0) > 0) affixScore += 1;
    if ((baseStats.armorPen ?? 0) > 0) affixScore += 1;
    if ((baseStats.qiRegen ?? 0) > 0) affixScore += 1;
    if ((baseStats.swordQiDmg ?? 0) > 0) affixScore += 1;
    if ((baseStats.counterDmg ?? 0) > 0) affixScore += 1;
    for (const aff of eq.affixes ?? []) {
      if (usefulAffixKeys.has(aff.stat) && aff.value > 0) {
        affixScore += 1;
      }
    }
  }
  const oldGearActive = affixScore >= 2;

  const unlockedTalents = Object.values(state.talents?.entries ?? {}).filter((t) => Boolean(t?.unlocked)).length;
  const learnedTechs = Object.keys(state.techniques ?? {}).length;
  const talentsTechActive = unlockedTalents >= 1 || learnedTechs >= 3;

  const details: OldSystemSynergyDetail[] = [
    {
      id: 'gathering_999',
      label: '999级生活采集（采矿/伐木/采药/狩猎/钓鱼）',
      active: gatherActive,
      metricText: `均级 Lv.${avgGatherLv}（最高 Lv.${maxGatherLv}/999）`,
      bonusText: gatherActive ? `渡舟基础稳度 +${Math.min(18, Math.floor(avgGatherLv / 10) + 4)}` : '任意采集达 Lv.30 激活',
    },
    {
      id: 'fishing_hunting_cooking',
      label: '钓鱼 + 狩猎 + 烹饪（远航定心灵膳）',
      active: cookingActive,
      metricText: `钓${fishLv}/猎${huntLv}/烹${cookLv} · 灵膳库存 ${rationStock}`,
      bonusText: cookingActive ? '航渡稳度损耗减免 12%，万灵遗园额外产出灵鱼药引' : '烹饪 Lv.25 或备齐灵膳激活',
    },
    {
      id: 'forging_artifact',
      label: '锻造 + 法宝炼器（玄铁/铁木/仙金修舟修殿）',
      active: forgeActive,
      metricText: `锻造 Lv.${forgeLv} · 炼器 Lv.${artForgeLv}`,
      bonusText: forgeActive ? '渡舟修补效率提升，满足四大接引古殿修复前置' : '锻造或炼器达 Lv.25 激活',
    },
    {
      id: 'alchemy_pills',
      label: '炼药 + 仙丹炼制（清明祛暗与岁月定神）',
      active: alchemyActive,
      metricText: `炼药 Lv.${alchemyLv} · 仙丹 Lv.${pillLv}`,
      bonusText: alchemyActive ? '黑暗侵蚀抗性 +5%，解锁净心丹与岁月定神丹配方' : '炼药或仙丹达 Lv.25 激活',
    },
    {
      id: 'old_equipment_affixes',
      label: '旧装备实用词条反哺（移速/闪避/减伤/破甲/回气/剑气/反伤）',
      active: oldGearActive,
      metricText: `已命中实用词条 ${affixScore} 项`,
      bonusText: oldGearActive
        ? `枯法废界与浮陆残界法则适配力 +${Math.min(14, affixScore * 2)}%`
        : '穿戴含 2 项实用词条装备即可在异常法则世界生效',
    },
    {
      id: 'talents_and_techniques',
      label: '491门永久被动神通 + 功法心法体系',
      active: talentsTechActive,
      metricText: `已悟被动神通 ${unlockedTalents} 门 · 功法 ${learnedTechs} 门`,
      bonusText: talentsTechActive ? '全界海法则异常抗压 +6%（神通严格维持永久纯被动）' : '领悟神通或功法自动生效',
    },
  ];

  const activeCount = details.filter((d) => d.active).length;
  const voyageStabilityBonus =
    (gatherActive ? Math.min(18, Math.floor(avgGatherLv / 10) + 4) : 0) +
    (cookingActive ? 6 : 0) +
    (forgeActive ? 6 : 0);
  const erosionResistBonusPct = (alchemyActive ? 0.05 : 0) + (cookingActive ? 0.02 : 0);
  const anomalyPowerBonusPct =
    (oldGearActive ? Math.min(0.14, affixScore * 0.02) : 0) + (talentsTechActive ? 0.06 : 0);

  return {
    activeCount,
    totalCategories: details.length,
    voyageStabilityBonus,
    erosionResistBonusPct,
    anomalyPowerBonusPct,
    details,
  };
}

// =========================================================================
// 3. Principle 2: Six Broken World Fragments Independent Localized Rules
//    (STRICTLY LOCAL: NEVER alters real save time, offline timers, or other maps!
//     ZERO infinite-farm exploits; Myriad Garden NEVER requires hours of waiting!)
// =========================================================================

export interface FragmentInteractionResult {
  ok: boolean;
  fragmentId: SeaFragmentId;
  completedNow: boolean;
  alreadyCompleted: boolean;
  rewardGranted: boolean;
  message: string;
}

const STYLE_LABELS: Record<CombatStyleId, string> = {
  sword: '剑修流',
  blade: '刀修流',
  body: '体修流',
  agility: '身法流',
  five_elements: '五行法修流',
};

export function interactFragmentAnomaly(
  state: GameState,
  fragmentId: SeaFragmentId,
  action: string,
  now = Date.now()
): FragmentInteractionResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '残界法则异象交互', now);
  if (!writeGate.allowed) {
    return {
      ok: false,
      fragmentId,
      completedNow: false,
      alreadyCompleted: false,
      rewardGranted: false,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      fragmentId,
      completedNow: false,
      alreadyCompleted: false,
      rewardGranted: false,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return {
      ok: false,
      fragmentId,
      completedNow: false,
      alreadyCompleted: false,
      rewardGranted: false,
      message: '请先开启第九卷界海远航。',
    };
  }

  const def = WORLD_FRAGMENT_ANOMALIES.find((f) => f.id === fragmentId);
  if (!def) {
    return {
      ok: false,
      fragmentId,
      completedNow: false,
      alreadyCompleted: false,
      rewardGranted: false,
      message: '未知的破碎世界碎片。',
    };
  }

  const fs = sea.fragmentState;
  const wasCompleted = fs.completedFragments.includes(fragmentId);
  const oldSynergy = evaluateOldSystemRevitalization(state);

  // --- Fragment 1: Time Loop (岁月回环残界) ---
  if (fragmentId === 'frag_time_loop') {
    const eraOrder: ('ancient' | 'fracture' | 'ruin')[] = ['ancient', 'fracture', 'ruin'];
    const eraLabels = { ancient: '古昔全盛态', fracture: '崩裂瞬间态', ruin: '残墟现世态' } as const;
    let targetEra: 'ancient' | 'fracture' | 'ruin' = fs.timeLoopEra;
    if (action === 'era_ancient') targetEra = 'ancient';
    else if (action === 'era_fracture') targetEra = 'fracture';
    else if (action === 'era_ruin') targetEra = 'ruin';
    else {
      const idx = eraOrder.indexOf(fs.timeLoopEra);
      targetEra = eraOrder[(idx + 1) % eraOrder.length];
    }

    fs.timeLoopEra = targetEra;
    const isNewEra = !fs.timeLoopVisitedEras.includes(targetEra);
    let rewardGranted = false;
    let completedNow = false;

    if (isNewEra) {
      fs.timeLoopVisitedEras.push(targetEra);
      addItemToInventory(state, 'mat_v9_time_shard', 1);
      sea.voyageMarks += 30;
      rewardGranted = true;
    }

    if (fs.timeLoopVisitedEras.length >= 3 && !wasCompleted) {
      fs.completedFragments.push('frag_time_loop');
      addItemToInventory(state, 'mat_v9_ancient_law_crystal', 2);
      grantPlotFlag(state, def.grantsPlotFlag);
      completedNow = true;
    }

    const msg = isNewEra
      ? `【岁月回环 · 切换至「${eraLabels[targetEra]}」】首次读取该局部历史映象，获岁月碎晶 ×1、远航印记 +30（已勘 ${fs.timeLoopVisitedEras.length}/3；绝不改写现实时间）。${completedNow ? '三段岁月映象全部勘明！' : ''}`
      : `【岁月回环 · 切换至「${eraLabels[targetEra]}」】该历史映象已勘察过（局部视角切换，防无限刷取不重复发放奖励）。`;

    sea.lastActionNote = msg;
    appendSeaVoyageLog(sea, 'fragment', msg, now);
    if (completedNow) appendLog(state, 'realm', msg, 'rare');
    if (rewardGranted || completedNow) syncQuestProgress(state);
    return {
      ok: true,
      fragmentId,
      completedNow,
      alreadyCompleted: wasCompleted,
      rewardGranted,
      message: msg,
    };
  }

  // --- Fragment 2: Floating Isles (浮陆残界) ---
  if (fragmentId === 'frag_floating_isles') {
    if (fs.floatingAnchorsCalibrated >= 3) {
      return {
        ok: true,
        fragmentId,
        completedNow: false,
        alreadyCompleted: true,
        rewardGranted: false,
        message: '【浮陆残界】三座空间锚点已全部校准稳固，浮陆航道畅通无阻。',
      };
    }

    const spaceLawLv = state.immortalDomain?.lawLevels?.space ?? 0;
    const isAgilityStyle = state.combatBuild?.activeStyleId === 'agility';
    const stabilityWear = Math.max(1, 4 - (isAgilityStyle ? 1 : 0) - (spaceLawLv >= 2 ? 1 : 0) - (oldSynergy.anomalyPowerBonusPct >= 0.08 ? 1 : 0));
    if (sea.boat.crafted) {
      sea.boat.stability = Math.min(sea.boat.maxStability, Math.max(0, sea.boat.stability - stabilityWear));
    }
    fs.floatingAnchorsCalibrated += 1;
    addItemToInventory(state, 'mat_v9_space_shard', 1);
    sea.voyageMarks += 35;

    let completedNow = false;
    if (fs.floatingAnchorsCalibrated >= 3 && !wasCompleted) {
      fs.completedFragments.push('frag_floating_isles');
      addItemToInventory(state, 'mat_v9_sunken_gold', 2);
      grantPlotFlag(state, def.grantsPlotFlag);
      completedNow = true;
    }

    const msg =
      `【浮陆残界 · 校准空间锚点 ${fs.floatingAnchorsCalibrated}/3】借助身法/空间法则与旧装备移速词条稳住岛礁（舟稳消耗仅 ${stabilityWear}），获空间残晶 ×1、印记 +35。` +
      (completedNow ? ' 浮陆通道全部稳固！' : '');
    sea.lastActionNote = msg;
    appendSeaVoyageLog(sea, 'fragment', msg, now);
    if (completedNow) appendLog(state, 'realm', msg, 'rare');
    syncQuestProgress(state);
    return {
      ok: true,
      fragmentId,
      completedNow,
      alreadyCompleted: wasCompleted,
      rewardGranted: true,
      message: msg,
    };
  }

  // --- Fragment 3: Withered Law (枯法废界) ---
  if (fragmentId === 'frag_withered_law') {
    const activeStyle: CombatStyleId = state.combatBuild?.activeStyleId ?? 'sword';
    const styleNote = def.styleAdaptationNotes[activeStyle];
    fs.witheredLawStyleAdapted = activeStyle;

    let rewardGranted = false;
    let completedNow = false;
    if (!wasCompleted) {
      fs.completedFragments.push('frag_withered_law');
      addItemToInventory(state, 'mat_v9_world_origin_shard', 2);
      addItemToInventory(state, 'mat_v9_ancient_law_crystal', 1);
      sea.voyageMarks += 80;
      grantPlotFlag(state, def.grantsPlotFlag);
      rewardGranted = true;
      completedNow = true;
    }

    const msg =
      `【枯法废界 · ${STYLE_LABELS[activeStyle]}自洽适配】${styleNote}（旧系统与旧装备词条增幅 +${Math.round(oldSynergy.anomalyPowerBonusPct * 100)}%）。` +
      (completedNow ? ' 首次完成枯法法则适配，获世界本源碎片 ×2、古老法则结晶 ×1、印记 +80！' : ' 已切换本域流派适配方案。');
    sea.lastActionNote = msg;
    appendSeaVoyageLog(sea, 'fragment', msg, now);
    if (completedNow) appendLog(state, 'realm', msg, 'rare');
    if (rewardGranted || completedNow) syncQuestProgress(state);
    return {
      ok: true,
      fragmentId,
      completedNow,
      alreadyCompleted: wasCompleted,
      rewardGranted,
      message: msg,
    };
  }

  // --- Fragment 4: Myriad Garden (万灵遗园) — Instant Cycle, NEVER Hours of Real Waiting! ---
  if (fragmentId === 'frag_myriad_garden') {
    const phaseOrder: ('sprout' | 'bloom' | 'wither')[] = ['sprout', 'bloom', 'wither'];
    const phaseLabels = { sprout: '嫩芽初生期', bloom: '盛放吐露期', wither: '归寂结籽期' } as const;
    const currentPhase = fs.myriadGardenPhase;
    const isNewPhase = !fs.myriadGardenHarvestedPhases.includes(currentPhase);

    let rewardGranted = false;
    let completedNow = false;
    if (isNewPhase) {
      fs.myriadGardenHarvestedPhases.push(currentPhase);
      addItemToInventory(state, 'mat_v9_world_origin_shard', 1);
      addItemToInventory(state, 'herb_ginseng', 2);
      const lifeBonus =
        Math.max(
          state.skills?.herbalism?.level ?? 1,
          state.skills?.fishing?.level ?? 1,
          state.skills?.cooking?.level ?? 1
        ) >= 40;
      if (lifeBonus) {
        addItemToInventory(state, 'mat_spirit_carp', 1);
      }
      sea.voyageMarks += 35;
      rewardGranted = true;
    }

    // Advance immediately to next phase (zero real-time multi-hour wait!)
    const nextIdx = (phaseOrder.indexOf(currentPhase) + 1) % phaseOrder.length;
    fs.myriadGardenPhase = phaseOrder[nextIdx];

    if (fs.myriadGardenHarvestedPhases.length >= 3 && !wasCompleted) {
      fs.completedFragments.push('frag_myriad_garden');
      addItemToInventory(state, 'mat_v9_time_shard', 2);
      grantPlotFlag(state, def.grantsPlotFlag);
      completedNow = true;
    }

    const msg = isNewPhase
      ? `【万灵遗园 · 即时采收「${phaseLabels[currentPhase]}」】灵植枯荣轮转至「${phaseLabels[fs.myriadGardenPhase]}」（无需现实等待！已收 ${fs.myriadGardenHarvestedPhases.length}/3），获世界本源碎片 ×1、人参 ×2、印记 +35。${completedNow ? '三态灵植全部圆满采收！' : ''}`
      : `【万灵遗园 · 轮转至「${phaseLabels[fs.myriadGardenPhase]}」】三态初采奖励已获取，可持续通过正常采集技能采摘万灵药草与星鲤。`;
    sea.lastActionNote = msg;
    appendSeaVoyageLog(sea, 'fragment', msg, now);
    if (completedNow) appendLog(state, 'realm', msg, 'rare');
    if (rewardGranted || completedNow) syncQuestProgress(state);
    return {
      ok: true,
      fragmentId,
      completedNow,
      alreadyCompleted: wasCompleted,
      rewardGranted,
      message: msg,
    };
  }

  // --- Fragment 5: Mirror Ruins (镜海遗墟) ---
  if (fragmentId === 'frag_mirror_ruins') {
    if (action === 'flip_mirror') {
      fs.mirrorRealmFlipped = !fs.mirrorRealmFlipped;
      const sideLabel = fs.mirrorRealmFlipped ? '镜面界（倒文表里反转）' : '实界（正序石锁）';
      const msg = `【镜海遗墟 · 表里翻转】当前已切换至「${sideLabel}」。`;
      sea.lastActionNote = msg;
      appendSeaVoyageLog(sea, 'fragment', msg, now);
      return {
        ok: true,
        fragmentId,
        completedNow: false,
        alreadyCompleted: wasCompleted,
        rewardGranted: false,
        message: msg,
      };
    }

    if (action === 'inspect_mirror_clue') {
      if (!fs.mirrorRealmFlipped) {
        return {
          ok: false,
          fragmentId,
          completedNow: false,
          alreadyCompleted: wasCompleted,
          rewardGranted: false,
          message: '提示：请先点击【翻转表里视角】进入「镜面界」，再解读倒写铭文线索！',
        };
      }
      const isNewClue = !fs.mirrorClueFound;
      fs.mirrorClueFound = true;
      if (isNewClue) {
        addItemToInventory(state, 'mat_v9_space_shard', 1);
        sea.voyageMarks += 30;
      }
      const msg = isNewClue
        ? '【镜海遗墟 · 倒文破译】已在镜面界读出古代远航者双标铭文（获空间残晶 ×1、印记 +30），请翻转回「实界」开启古禁石锁！'
        : '【镜海遗墟】镜面倒文线索已记录，请切回「实界」开启古禁。';
      sea.lastActionNote = msg;
      appendSeaVoyageLog(sea, 'fragment', msg, now);
      return {
        ok: true,
        fragmentId,
        completedNow: false,
        alreadyCompleted: wasCompleted,
        rewardGranted: isNewClue,
        message: msg,
      };
    }

    // Default / open_real_seal
    if (fs.mirrorSealOpened) {
      return {
        ok: true,
        fragmentId,
        completedNow: false,
        alreadyCompleted: true,
        rewardGranted: false,
        message: '【镜海遗墟】双标藏史密匣早已开启。',
      };
    }
    if (!fs.mirrorClueFound) {
      return {
        ok: false,
        fragmentId,
        completedNow: false,
        alreadyCompleted: wasCompleted,
        rewardGranted: false,
        message: '提示：尚未获取镜面倒文线索！请先翻转至镜面界读取倒文，再返回实界启锁。',
      };
    }
    if (fs.mirrorRealmFlipped) {
      return {
        ok: false,
        fragmentId,
        completedNow: false,
        alreadyCompleted: wasCompleted,
        rewardGranted: false,
        message: '提示：古禁石锁位于「实界」，请先翻转回实界再执行启锁！',
      };
    }

    fs.mirrorSealOpened = true;
    let completedNow = false;
    if (!wasCompleted) {
      fs.completedFragments.push('frag_mirror_ruins');
      addItemToInventory(state, 'mat_v9_voyager_relic', 2);
      sea.voyageMarks += 90;
      grantPlotFlag(state, def.grantsPlotFlag);
      completedNow = true;
    }
    const msg = '【镜海遗墟 · 实界启锁成功】表里双界坐标合榫！获远航者遗物 ×2、远航印记 +90，镜海遗墟勘测完成！';
    sea.lastActionNote = msg;
    appendSeaVoyageLog(sea, 'fragment', msg, now);
    appendLog(state, 'realm', msg, 'rare');
    syncQuestProgress(state);
    return {
      ok: true,
      fragmentId,
      completedNow,
      alreadyCompleted: wasCompleted,
      rewardGranted: completedNow,
      message: msg,
    };
  }

  // --- Fragment 6: Oblivion Battlefield (寂灭战场) ---
  if (fs.oblivionEchoesSurveyed >= 3) {
    return {
      ok: true,
      fragmentId,
      completedNow: false,
      alreadyCompleted: true,
      rewardGranted: false,
      message: '【寂灭战场】三处古战历史影像已全部归档（绝不复活或替代已陨落的原著强者）。',
    };
  }

  fs.oblivionEchoesSurveyed += 1;
  addItemToInventory(state, 'mat_v9_voyager_relic', 1);
  addItemToInventory(state, 'mat_v9_dark_crystal', 1);
  sea.voyageMarks += 40;
  const erosionRes = applyDarkErosion(state, 5, '寂灭战场历史战影调查', now);

  let completedNow = false;
  if (fs.oblivionEchoesSurveyed >= 3 && !wasCompleted) {
    fs.completedFragments.push('frag_oblivion_battlefield');
    grantPlotFlag(state, def.grantsPlotFlag);
    completedNow = true;
  }

  const msg =
    `【寂灭战场 · 历史战影调查 ${fs.oblivionEchoesSurveyed}/3】回收远航者遗物 ×1、封存黑暗结晶 ×1、印记 +40（黑暗侵蚀 +${erosionRes.appliedGain}；仅限历史影像，绝不复活原著强者）。` +
    (completedNow ? ' 寂灭战场三处战影全部查勘完毕！' : '');
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'fragment', msg, now);
  if (completedNow) appendLog(state, 'realm', msg, 'rare');
  syncQuestProgress(state);
  return {
    ok: true,
    fragmentId,
    completedNow,
    alreadyCompleted: wasCompleted,
    rewardGranted: true,
    message: msg,
  };
}
