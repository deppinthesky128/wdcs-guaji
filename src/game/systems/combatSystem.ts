import { V11_SAFE_HUB_MAP_ID, XI_PROJECTION_BOSS_ID } from '../data/aboveHeavensSystemsData';
import { BOSS_CATEGORY_TO_MARROW_ID } from '../data/ascensionGearChainData';
import { ITEMS, RARITY_META } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { ELEMENT_LABELS } from '../data/realms';
import { PETS, TECHNIQUES } from '../data/techniques';
import { TALENTS } from '../data/talentsData';
import { formatCompactCn } from '../format';
import {
  DerivedStats,
  GameState,
  MapDefinition,
  MonsterDefinition,
  MonsterTier,
  Volume12C06CopperCoffinTier,
} from '../types';
import { recordBossCategoryKill, resolveBossCategory } from './bossCategorySystem';
import { recordCharacterSideQuestKill, syncAllWorldLore } from './characterAppearanceSystem';
import {
  abortCopperCoffinInFlightSession,
  isCopperCoffinBossTarget,
  isLegacyCopperCoffinTarget,
  resolveV12C06CopperCoffinChallengeAccess,
  sanitizeLegacyCopperCoffinActivity,
} from './volume12Content06State';
import {
  applyCombatPreset,
  ensureCombatBuildState,
  pickStrategyTargetMonster,
  selectAutoCombatSkill,
  tickCombatBuffs,
  tryAutoConsumeBuffPill,
} from './combatBuildSystem';
import { getElementCombatMultiplier } from './elementSystem';
import { addItemToInventory, removeItemFromInventory } from './inventorySystem';
import {
  getDisplayItem,
  getDisplayMap,
  getDisplayMonster,
  getVisibleMonsters,
  isModEnabled,
} from './modSystem';
import { rollDropWithPity } from './pityAndSupplySystem';
import { DAO_KS, getDaoCombatRuntime, hasDaoKeystone } from './daoTreeSystem';
import {
  appendLog,
  checkAndGrantAchievements,
  checkAndGrantPets,
  grantActivePetXpFromKill,
  grantPlayerXp,
  notifyQuestEvent,
  syncUnlockedMaps,
} from './questSystem';
import { addSkillXp, getWeaponSkillId } from './skillSystem';
import { computeDerivedStats } from './statsSystem';
import { advanceTalentsComprehensionOnKill, grantTalentFromDrop } from './talentsSystem';
import { getKunpengActiveBonuses, syncTenFiendsProgress } from './tenFiendsSystem';
import { canChallengeXiNamelessProjection, recordV11CombatVictory } from './aboveHeavensSystem';
import {
  isV12OnlineOnlyEndgameTarget,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_ID_SET,
} from '../data/volume12WorldData';
import {
  getV12AncestorChallengeEligibility,
  reconcileV12AncestorRevival,
} from './volume12AncestorLifecycleSystem';
import {
  advanceAltarBreakWindow,
  applyV12Corruption,
  checkGlobalSaveWriteAccess,
  checkV12AltarAuthority,
  checkV12CopperCoffinLordUnlock,
  checkV12OperationAuthority,
  evaluateV12AncestorCounterAttenuation,
  evaluateV12CombatMechFactor,
  evaluateV12ShatterOriginReadiness,
  isV12Map,
  isValidNowTimestamp,
  recordV12CombatVictory,
  retreatAltarFinalBattle,
} from './volume12System';

function resolveCombatNow(state: GameState, explicitNow?: number): number | null {
  if (explicitNow !== undefined) {
    return isValidNowTimestamp(explicitNow) ? explicitNow : null;
  }
  const savedNow = state.lastSavedAt;
  return isValidNowTimestamp(savedNow) && savedNow > 0 ? savedNow : 1_700_000_000_000;
}
import {
  applyV11HardMaxHitCap,
  applyV11PhaseDamageCompression,
  clampMonsterCritDmgReduction,
  computeV11WeirdDamageMultiplier,
  getV11CorruptionDamageTakenMult,
} from './v11CombatBalance';
import {
  advanceBossMechanics,
  applyDamageWithPhaseLocks,
  getEffectiveBossStats,
  initBossPhaseRuntimeState,
  isMultiPhaseMonster,
  tickBossPhaseTimers,
} from './bossPhaseEngine';
import {
  applyV12C03NonPhaseDamage,
  clearV12C03CombatRuntime,
  consumeV12C03SpecialAttackOnSwing,
  getV12C03BossRuntimeModifiers,
  initV12C03MechState,
  initV12C03RevivalState,
  recordV12C03EffectiveBossAttack,
  tickV12C03CombatMechanics,
} from './volume12C03CombatMech';
import { isV12C03StageActivatedInBuild } from './volume12Content03System';
import {
  applyV12C04BossDamage,
  clearV12C04CombatRuntime,
  consumeV12C04SpecialAttackOnSwing,
  getV12C04BossRuntimeModifiers,
  initV12C04MechState,
  isV12C04CombatMechMonster,
  recordV12C04EffectiveBossAttack,
  tickV12C04CombatMechanics,
} from './volume12C04CombatMech';
import {
  applyV12C05BossDamage,
  clearV12C05CombatRuntime,
  consumeV12C05SpecialAttackOnSwing,
  getV12C05BossRuntimeModifiers,
  initV12C05MechState,
  isV12C05CombatMechMonster,
  recordV12C05EffectiveBossAttack,
  tickV12C05CombatMechanics,
} from './volume12C05CombatMech';
import { settleV12C05CombatVictoryRewards } from './volume12Content05System';
import {
  applyV12C06BossDamage,
  applyV12C06CopperCoffinDamage,
  clearV12C06CombatRuntime,
  getV12C06BossRuntimeModifiers,
  getV12C06CopperCoffinRuntimeModifiers,
  initV12C06BossMechState,
  initV12C06CopperCoffinState,
  tickV12C06BossMechanics,
  tickV12C06CopperCoffinMechanics,
} from './volume12C06CombatMech';
import {
  buildV12C06CopperCoffinRuntimeMonster,
  isV12C06CopperCoffinBossId,
  isV12C06CopperCoffinEntryMapId,
  isV12C06EntityId,
} from '../data/volume12Content06FrozenData';
import {
  buildV12C06CopperCoffinPrepSnapshot,
  checkV12C06CombatAccess,
  evaluateV12C06CopperCoffinTierAccess,
  settleV12C06CombatVictory,
  settleV12C06CopperCoffinVictory,
  stopV12C06PurificationIdle,
} from './volume12Content06System';
import {
  V12_C05_PLATEAU_ID,
  V12_C05_PLATEAU_MECH,
  initV12C05TerminalMechState,
  tickV12C05TerminalMechanics,
} from './volume12Content05TerminalSystem';
import {
  isV12C04StageActivatedInBuild,
  syncV12C04CollectionTitles,
  VOLUME12_C04_NEW_BOSS_ID_SET,
} from './volume12Content04System';
import { grantPlotFlag } from './plotProgressSystem';
import { applyV11CorruptionBurst } from './v11CorruptionSystem';

function formatRespawnShort(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}小时${m}分`;
  if (m > 0) return `${m}分${rem}秒`;
  return `${rem}秒`;
}

/**
 * Effective idle combat respawn cooldown (in game-seconds, accelerated by gameSpeed).
 * Keeps raw MONSTERS[id].respawnSec intact for legacy save/test compatibility while
 * extending elite & boss respawn timers in active gameplay.
 */
export function getEffectiveRespawnSec(monster: MonsterDefinition): number {
  if (monster.isProjectionOnly) return 0;
  const raw = monster.respawnSec ?? 0;
  if (monster.tier === 'elite') {
    const base = raw > 0 ? raw : 60;
    return Math.max(300, Math.round(base * 3));
  }
  if (monster.tier === 'boss') {
    const base = raw > 0 ? raw : 600;
    if (base <= 600) {
      return Math.max(1200, Math.round(base * 2));
    }
    return Math.round(base * 1.5);
  }
  return raw;
}

export function checkBossAvailability(
  state: GameState,
  monster: MonsterDefinition,
  now?: number
): { available: boolean; reason?: string; respawnRemainingSec?: number } {
  const resolvedNow = resolveCombatNow(state, now);
  if (resolvedNow === null) {
    return { available: false, reason: '非法时间参数，无法验证首领挑战状态。' };
  }
  const writeGate = checkGlobalSaveWriteAccess(state, resolvedNow, '检查首领挑战');
  if (!writeGate.allowed) {
    return { available: false, reason: writeGate.reason };
  }
  if (monster.modId && !isModEnabled(state, monster.modId)) {
    return { available: false, reason: '该敌人属于未启用的 Mod 扩展包。' };
  }
  if (monster.pendingMechanicStage) {
    const stageActive = VOLUME12_C04_NEW_BOSS_ID_SET.has(monster.id)
      ? isV12C04StageActivatedInBuild(monster.pendingMechanicStage)
      : isV12C03StageActivatedInBuild(monster.pendingMechanicStage);
    if (!stageActive) {
      return {
        available: false,
        reason: `【${monster.name}】战斗机制将在 ${monster.pendingMechanicStage} 阶段启用，当前版本暂未开放挑战。`,
      };
    }
  }
  if (VOLUME12_ANCESTOR_BOSS_ID_SET.has(monster.id)) {
    // IMPL-C: 十祖世界生命周期门槛（永久寂灭/5400s 复生冷却/待登记压制/战斗中）+ 到期复生协调（幂等）
    reconcileV12AncestorRevival(state, resolvedNow);
    const lifecycle = getV12AncestorChallengeEligibility(state, monster.id, resolvedNow);
    if (lifecycle.state === 'PERMANENTLY_TERMINATED') {
      return { available: false, reason: lifecycle.reason ?? '该始祖已永久寂灭，无法再次挑战。' };
    }
    if (lifecycle.state === 'REVIVAL_COUNTDOWN') {
      return {
        available: false,
        respawnRemainingSec: lifecycle.remainingSec,
        reason: lifecycle.reason ?? '该始祖正在复生冷却中。',
      };
    }
    if (lifecycle.state === 'SUPPRESSED') {
      return { available: false, reason: lifecycle.reason ?? '该始祖已被压制，等待合法复生登记。' };
    }
  }
  if (monster.id === XI_PROJECTION_BOSS_ID || monster.isProjectionOnly) {
    const auth = canChallengeXiNamelessProjection(state);
    if (!auth.ok) {
      return { available: false, reason: auth.reason };
    }
  }
  if (monster.id === 'special_boss_copper_coffin_lord') {
    const c06Gate = resolveV12C06CopperCoffinChallengeAccess(state);
    if (!c06Gate.allowed) {
      return {
        available: false,
        reason: c06Gate.reason,
      };
    }
  }
  if (monster.prereqBossId && !state.defeatedBosses.includes(monster.prereqBossId)) {
    const prevName =
      getDisplayMonster(state, monster.prereqBossId)?.name ??
      MONSTERS[monster.prereqBossId]?.name ??
      monster.prereqBossId;
    return {
      available: false,
      reason: `需先击败前置守关首领【${prevName}】方可挑战此尊强敌！`,
    };
  }
  if (monster.id === 'v12_boss_plateau_consciousness') {
    const altarAuth = checkV12AltarAuthority(state, resolvedNow);
    if (!altarAuth.ok) {
      return {
        available: false,
        reason: altarAuth.reason ?? '须具备实证 P10 权能方可迎战【高原意识】！',
      };
    }
    const readiness = evaluateV12ShatterOriginReadiness(state);
    const battle = state.volume12?.altarFinalBattle;
    if (!battle?.active || !readiness.readyForFinalBoss) {
      return {
        available: false,
        reason:
          readiness.conditions.find((c) => !c.met && c.id !== 'C11_ALTAR_NODES_AND_FINAL_BOSS' && c.reason)?.reason ??
          (readiness.readyForAltarTrigger
            ? '需在【XII-24 原初终极祭坛】主动开启最终决战并击碎全部 4 枚本源节点，方能直面【高原意识】！'
            : readiness.unmetReasons[0]) ??
          '需在【XII-24 原初终极祭坛】完成 C01–C10 全部前置条件、主动开启最终决战并击碎全部 4 枚本源节点，方能直面【高原意识】！',
      };
    }
  }
  if (monster.id === 'special_boss_copper_coffin_lord') {
    const ccUnlock = checkV12CopperCoffinLordUnlock(state);
    if (!ccUnlock.unlocked) {
      return {
        available: false,
        reason: `挑战【三世铜棺之主】须满足以下任一条件：① 击败全部 ${ccUnlock.beyondJidaoMissing.length} 尊祭道之上源主；或 ② 完成第十二卷真结局【永久破源（shatter_origin）】！`,
      };
    }
  } else if (monster.prereqBossIds && monster.prereqBossIds.length > 0) {
    const missing = monster.prereqBossIds.filter((id) => !state.defeatedBosses.includes(id));
    if (missing.length > 0) {
      const nextName =
        getDisplayMonster(state, missing[0])?.name ?? MONSTERS[missing[0]]?.name ?? missing[0];
      return {
        available: false,
        reason: `尚有 ${missing.length} 尊前置守关首领未伏诛（下一尊：【${nextName}】）！`,
      };
    }
  }
  if (monster.requiredPlotFlags && monster.requiredPlotFlags.length > 0) {
    const plotFlags = state.lore?.plotFlags ?? [];
    const missingFlags = monster.requiredPlotFlags.filter((f) => !plotFlags.includes(f));
    if (missingFlags.length > 0) {
      const targetName = getDisplayMonster(state, monster.id)?.name ?? monster.name;
      const missingLabel = monster.requiredPlotFlagLabels?.[missingFlags[0]] ?? missingFlags[0];
      return {
        available: false,
        reason: `尚有 ${missingFlags.length} 项前置调查条件未达成（缺失：【${missingLabel}】），暂无法挑战【${targetName}】！`,
      };
    }
  }
  const respawnAt = state.bossRespawns?.[monster.id] ?? 0;
  if (respawnAt > resolvedNow) {
    const remSec = Math.ceil((respawnAt - resolvedNow) / 1000);
    return {
      available: false,
      respawnRemainingSec: remSec,
      reason: `【${getDisplayMonster(state, monster.id)?.name ?? monster.name}】正在重生冷却中，剩余 ${formatRespawnShort(remSec)}。`,
    };
  }
  return { available: true };
}

export interface CombatDefeatRetreatTarget {
  mapId: string;
  mapName: string;
  isV11SafeHub: boolean;
}

/**
 * Unified safe retreat destination on HP-exhaustion combat defeat (shared by online & offline).
 * - V11 maps (Mod enabled & registered V11 safe hub): returns `v11_above_sanctuary_anchor`.
 * - V1-V10 & vanilla maps: strictly preserves legacy retreat destination (`novice_village`).
 * - Fallback guard: never returns an unregistered mapId if the V11 hub is unavailable.
 */
export function resolveCombatDefeatRetreatTarget(
  state: GameState,
  sourceMapId?: string,
  mapRegistry: Record<string, MapDefinition> = MAPS
): CombatDefeatRetreatTarget {
  const effectiveMapId =
    sourceMapId ??
    (state.activity.type === 'combat' ? state.activity.mapId : state.currentMapId);
  const sourceMap = effectiveMapId ? mapRegistry[effectiveMapId] : undefined;
  const isSourceV11 = sourceMap?.regionGroup === 'above_heavens';
  const v11Hub = mapRegistry[V11_SAFE_HUB_MAP_ID];

  if (
    isModEnabled(state, 'perfect_zhetian') &&
    effectiveMapId === VOLUME12_ALTAR_FINAL_MAP_ID
  ) {
    const safeV12 =
      (state.unlockedMaps.includes('xii_m22_myriad_ancestor_altar_periphery') &&
        mapRegistry.xii_m22_myriad_ancestor_altar_periphery) ||
      (state.unlockedMaps.includes('xii_m18_myriad_emperor_bastion') &&
        mapRegistry.xii_m18_myriad_emperor_bastion) ||
      mapRegistry.xii_m01_wan_hun_ferry;
    if (safeV12) {
      return {
        mapId: safeV12.id,
        mapName: safeV12.name,
        isV11SafeHub: false,
      };
    }
  }

  if (
    isModEnabled(state, 'perfect_zhetian') &&
    isSourceV11 &&
    v11Hub &&
    v11Hub.v11SafeHub &&
    v11Hub.regionGroup === 'above_heavens'
  ) {
    return {
      mapId: v11Hub.id,
      mapName: v11Hub.name,
      isV11SafeHub: true,
    };
  }

  const fallbackMap = mapRegistry.novice_village;
  if (fallbackMap) {
    return {
      mapId: fallbackMap.id,
      mapName: fallbackMap.name,
      isV11SafeHub: false,
    };
  }

  const firstSafe =
    Object.values(mapRegistry).find(
      (m) => m.type === 'safe' && !m.restrictedReference && m.zoneType !== 'restricted_reference'
    ) ?? Object.values(mapRegistry)[0];
  return {
    mapId: firstSafe ? firstSafe.id : 'novice_village',
    mapName: firstSafe ? firstSafe.name : '青溪新手村',
    isV11SafeHub: false,
  };
}

export function stopActivityIfLeavingCombatMap(state: GameState, nextMapId: string): boolean {
  if (state.activity.type === 'exploration' && state.activity.mapId !== nextMapId) {
    delete state.exploration?.activeTimers?.[state.activity.nodeId];
    state.activity = { type: 'idle' };
    return true;
  }
  if (state.activity.type === 'combat' && state.activity.mapId !== nextMapId) {
    state.activity = { type: 'idle' };
    state.combat.activeMonsterId = null;
    state.combat.respawnTimer = 0;
    state.combat.bossPhaseState = undefined;
    clearV12C03CombatRuntime(state);
    clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
    clearV12C06CombatRuntime(state);
    state.combat.daoRuntime = undefined;
    return true;
  }
  return false;
}

/**
 * Map id that the [挂机战斗] map tabs should follow: the active combat map while
 * fighting, otherwise the current map. Returned as a primitive string so UI
 * effects can depend on it without re-firing on every game tick (the loop
 * structuredClones the whole state every 100ms, giving `state.activity` a new
 * object identity each tick even when nothing changed).
 */
export function getCombatViewFollowMapId(state: GameState): string {
  return state.activity.type === 'combat' ? state.activity.mapId : state.currentMapId;
}

export function startCombatActivity(
  state: GameState,
  mapId: string,
  monsterId: string,
  autoContinue = true,
  now?: number,
  options?: { copperCoffinTier?: Volume12C06CopperCoffinTier }
): { ok: boolean; reason?: string } {
  const resolvedNow = resolveCombatNow(state, now);
  if (resolvedNow === null) {
    return { ok: false, reason: '非法时间参数，无法发起战斗。' };
  }
  const writeGate = checkGlobalSaveWriteAccess(state, resolvedNow, '开始战斗');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const map = MAPS[mapId];
  const rawMonster = MONSTERS[monsterId];
  const monster = getDisplayMonster(state, monsterId) ?? rawMonster;
  if (!map || !monster) return { ok: false, reason: '目标区域或怪物不存在。' };
  if ((map.modId && !isModEnabled(state, map.modId)) || (monster.modId && !isModEnabled(state, monster.modId))) {
    return { ok: false, reason: '该区域或敌人属于未启用的 Mod 扩展包。' };
  }
  const isCopperCoffinEncounter = isV12C06CopperCoffinBossId(monsterId);
  if (isCopperCoffinEncounter) {
    if (!isV12C06CopperCoffinEntryMapId(mapId)) {
      return {
        ok: false,
        reason:
          '【三世铜棺之主】仅可从【祭道之上·源海极境】或【EX-B01 三世铜棺试炼场】进入，禁止在其他地图跨图锁定！',
      };
    }
    const c06Gate = resolveV12C06CopperCoffinChallengeAccess(state);
    if (!c06Gate.allowed) {
      return { ok: false, reason: c06Gate.reason };
    }
    const requestedTier: Volume12C06CopperCoffinTier = options?.copperCoffinTier ?? 1;
    const tierAccess = evaluateV12C06CopperCoffinTierAccess(state, requestedTier, resolvedNow);
    if (!tierAccess.allowed) {
      return { ok: false, reason: tierAccess.reason };
    }
  } else if (isLegacyCopperCoffinTarget(mapId, monsterId, monster.mapId)) {
    const c06Gate = resolveV12C06CopperCoffinChallengeAccess(state);
    if (!c06Gate.allowed) {
      return { ok: false, reason: c06Gate.reason };
    }
  }
  const copperLordV12Access =
    isCopperCoffinEncounter && checkV12CopperCoffinLordUnlock(state).unlockedViaV12TrueEnding;
  if (!state.unlockedMaps.includes(mapId) && !copperLordV12Access) {
    return { ok: false, reason: '尚未解锁该冒险地图。' };
  }
  if (map.restrictedReference || map.zoneType === 'restricted_reference') {
    return {
      ok: false,
      reason: `【${map.name}】为受限参照区域，仅支持外围只读观测，严禁战斗或挂机刷怪！`,
    };
  }
  if (isModEnabled(state, 'perfect_zhetian') && (isV12Map(mapId) || monster.isV12PlateauEntity)) {
    if (
      isV12OnlineOnlyEndgameTarget(mapId, monsterId, monster.mapId) &&
      mapId !== monster.mapId
    ) {
      return {
        ok: false,
        reason: '【高原意识】属于【XII-24 原初终极祭坛】终局决战目标，严禁在其他区域跨图锁定。',
      };
    }
    if ((isV12C04CombatMechMonster(monster.id) || isV12C05CombatMechMonster(monster.id)) && monster.mapId && mapId !== monster.mapId) {
      return {
        ok: false,
        reason: `【${monster.name}】归属于【${MAPS[monster.mapId]?.name ?? monster.mapId}】，禁止跨图挑战。`,
      };
    }
    const mapAuth = checkV12OperationAuthority(state, 'map_travel', mapId, resolvedNow);
    if (!mapAuth.ok) {
      return { ok: false, reason: mapAuth.reason ?? '高原权能不足，无法前往该战区。' };
    }
    const bossAuth = checkV12OperationAuthority(state, 'boss_combat', monster.id, resolvedNow);
    if (!bossAuth.ok) {
      return { ok: false, reason: bossAuth.reason ?? '高原权能不足，无法迎战该目标。' };
    }
  }
  if (!isCopperCoffinEncounter && (monster.isV12C06Entity || isV12C06EntityId(monster.id))) {
    if (monster.mapId && mapId !== monster.mapId) {
      return {
        ok: false,
        reason: `【${monster.name}】归属于【${MAPS[monster.mapId]?.name ?? monster.mapId}】，禁止跨图锁定。`,
      };
    }
    const c06CombatAuth = checkV12C06CombatAccess(state, monster.id, resolvedNow);
    if (!c06CombatAuth.allowed) {
      return { ok: false, reason: c06CombatAuth.reason };
    }
  }
  const avail = checkBossAvailability(state, monster, resolvedNow);
  if (!avail.available) {
    return { ok: false, reason: avail.reason ?? '当前无法挑战该目标。' };
  }

  if (state.activity.type === 'exploration') delete state.exploration?.activeTimers?.[state.activity.nodeId];
  if (state.activity.type === 'c06_purification_idle') {
    stopV12C06PurificationIdle(state, resolvedNow);
  }
  const coffinTier: Volume12C06CopperCoffinTier | undefined = isCopperCoffinEncounter
    ? (options?.copperCoffinTier ?? 1)
    : undefined;
  const effectiveMonster =
    isCopperCoffinEncounter && coffinTier
      ? buildV12C06CopperCoffinRuntimeMonster(monster, coffinTier, mapId)
      : monster;
  // WP-D07 (C06-IC-A02): Always re-derive immutable prep snapshot directly from live GameState
  // BEFORE setting state.activity to combat (so normalization inside snapshot builder never aborts the new encounter).
  const coffinPrepSnapshot =
    isCopperCoffinEncounter && coffinTier
      ? buildV12C06CopperCoffinPrepSnapshot(state, resolvedNow)
      : undefined;
  state.currentMapId = mapId;
  state.activity = {
    type: 'combat',
    mapId,
    monsterId,
    targetTier: effectiveMonster.tier,
    autoContinue: isCopperCoffinEncounter ? false : autoContinue,
    ...(coffinTier ? { copperCoffinTier: coffinTier } : {}),
  };
  state.combat.activeMonsterId = effectiveMonster.id;
  state.combat.monsterHp = effectiveMonster.hp;
  state.combat.monsterMaxHp = effectiveMonster.hp;
  state.combat.playerAttackTimer = 0;
  state.combat.monsterAttackTimer = 0;
  state.combat.respawnTimer = 0;
  state.combat.bossPhaseState = isMultiPhaseMonster(effectiveMonster)
    ? initBossPhaseRuntimeState(effectiveMonster, {
        v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, effectiveMonster),
      })
    : undefined;
  state.combat.c03Revival = initV12C03RevivalState(state, effectiveMonster);
  state.combat.c03Mech = initV12C03MechState(state, effectiveMonster);
  state.combat.c04Mech = initV12C04MechState(state, effectiveMonster);
  state.combat.c05Mech = initV12C05MechState(state, effectiveMonster);
  state.combat.c05TerminalMech = initV12C05TerminalMechState(state, effectiveMonster);
  state.combat.c06Mech = initV12C06BossMechState(state, effectiveMonster);
  state.combat.c06CopperCoffin =
    isCopperCoffinEncounter && coffinTier && coffinPrepSnapshot
      ? initV12C06CopperCoffinState(
          coffinTier,
          mapId,
          coffinPrepSnapshot,
          resolvedNow
        )
      : undefined;
  state.combat.daoRuntime = undefined;

  // Auto-switch preset on boss if configured
  const cb = ensureCombatBuildState(state);
  if (monster.tier === 'boss' && cb.strategy.autoSwitchPresetOnBoss && cb.strategy.bossPresetId) {
    if (cb.activePresetId !== cb.strategy.bossPresetId) {
      const sw = applyCombatPreset(state, cb.strategy.bossPresetId);
      if (sw.ok) {
        appendLog(state, 'combat', `遭遇首领，自动切换预设：${sw.message}`, 'gold');
      }
    }
  }

  const displayMap = getDisplayMap(state, mapId);
  const displayMonster = getDisplayMonster(state, monsterId) ?? monster;
  appendLog(
    state,
    'combat',
    `进入【${displayMap.name}】，迎战 ${displayMonster.name}（Lv.${monster.level}）！`
  );
  return { ok: true };
}

const V12_PURIFICATION_PILL_IDS = new Set([
  'pill_v12_clear_origin_elixir',
  'pill_v12_pure_lotus_dew',
]);

export function applyCombatPlayerHpRecovery(
  state: GameState,
  maxHp: number,
  rawHealAmount: number
): number {
  if (!Number.isFinite(rawHealAmount) || rawHealAmount <= 0 || state.currentHp <= 0) {
    return 0;
  }
  const c04Mech = state.combat.c04Mech;
  const activeMonId = state.combat.activeMonsterId;
  const activeMon =
    activeMonId && c04Mech && c04Mech.monsterId === activeMonId
      ? getDisplayMonster(state, activeMonId) ?? MONSTERS[activeMonId]
      : undefined;
  const c04Mods =
    activeMon && c04Mech ? getV12C04BossRuntimeModifiers(activeMon, c04Mech) : null;
  const c05Mech = state.combat.c05Mech;
  const c05ActiveMon =
    activeMonId && c05Mech && c05Mech.monsterId === activeMonId
      ? getDisplayMonster(state, activeMonId) ?? MONSTERS[activeMonId]
      : undefined;
  const c05Mods =
    c05ActiveMon && c05Mech ? getV12C05BossRuntimeModifiers(c05ActiveMon, c05Mech) : null;
  const c06Coffin = state.combat.c06CopperCoffin;
  const c06CoffinMods =
    activeMonId && c06Coffin && isV12C06CopperCoffinBossId(activeMonId)
      ? getV12C06CopperCoffinRuntimeModifiers(MONSTERS[activeMonId], c06Coffin)
      : null;
  const suppressRatio = Math.max(
    c04Mods?.playerHealSuppressRatio ?? 0,
    c05Mods?.playerHealSuppressRatio ?? 0,
    c06CoffinMods?.playerHealSuppressRatio ?? 0
  );
  const effectiveHeal =
    suppressRatio > 0
      ? Number.isInteger(rawHealAmount) && rawHealAmount >= 10
        ? Math.max(0, Math.round(rawHealAmount * (1 - suppressRatio)))
        : Math.max(0, rawHealAmount * (1 - suppressRatio))
      : rawHealAmount;
  if (effectiveHeal <= 0) return 0;
  const before = state.currentHp;
  state.currentHp = Math.min(maxHp, before + effectiveHeal);
  return Math.max(0, state.currentHp - before);
}

function tryAutoHeal(state: GameState, maxHp: number, maxQi: number): boolean {
  const threshold = state.combatBuild?.strategy?.healThreshold ?? state.settings.autoEatThreshold;
  if (state.currentHp / maxHp > threshold) return false;

  const preferred = state.settings.autoPotionItemId;
  if (preferred && preferred !== 'auto' && V12_PURIFICATION_PILL_IDS.has(preferred)) {
    return false;
  }

  let candidate =
    preferred && preferred !== 'auto'
      ? state.inventory.find((i) => i.itemId === preferred && i.quantity > 0)
      : undefined;

  if (!candidate) {
    // Pick best healing food/potion available
    const healables = state.inventory
      .filter(
        (i) =>
          !V12_PURIFICATION_PILL_IDS.has(i.itemId) &&
          (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0 &&
          i.quantity > 0
      )
      .sort(
        (a, b) =>
          (ITEMS[b.itemId]?.consumeEffect?.healHp ?? 0) -
          (ITEMS[a.itemId]?.consumeEffect?.healHp ?? 0)
      );
    candidate = healables[0];
  }

  if (!candidate || V12_PURIFICATION_PILL_IDS.has(candidate.itemId)) return false;
  const def = ITEMS[candidate.itemId];
  const eff = def?.consumeEffect;
  if (!def || !eff) return false;

  removeItemFromInventory(state, def.id, 1);
  let healedActual = eff.healHp ?? 0;
  if (eff.healHp) {
    healedActual = applyCombatPlayerHpRecovery(state, maxHp, eff.healHp);
  }
  if (eff.healQi) state.currentQi = Math.min(maxQi, state.currentQi + eff.healQi);
  appendLog(state, 'combat', `自动服用【${def.name}】，气血恢复 +${formatCompactCn(healedActual)}。`, 'jade');
  return true;
}

function pickNextMonsterInMap(
  state: GameState,
  mapId: string,
  baseMonsterId: string,
  tier: MonsterTier,
  rng: () => number,
  now?: number
): MonsterDefinition | null {
  const cb = ensureCombatBuildState(state);
  const visible = getVisibleMonsters(state, mapId).filter(
    (m) =>
      !m.excludeFromRandomMapPool &&
      !isV12OnlineOnlyEndgameTarget(m.mapId, m.id, m.mapId) &&
      checkBossAvailability(state, m, now).available
  );
  if (cb.strategy.targetPriority !== 'normal_first' || cb.strategy.autoChallengeBoss) {
    const picked = pickStrategyTargetMonster(state, visible, rng);
    if (picked) return picked;
  }
  // Chance to encounter treasure monster while auto-grinding normal mobs
  if (tier === 'normal' && rng() < 0.05) {
    const treasure = visible.find((m) => m.tier === 'treasure');
    if (treasure) return treasure;
  }
  const baseMob = getDisplayMonster(state, baseMonsterId) ?? MONSTERS[baseMonsterId];
  if (
    baseMob &&
    !isV12OnlineOnlyEndgameTarget(baseMob.mapId, baseMob.id, baseMob.mapId) &&
    checkBossAvailability(state, baseMob, now).available
  ) {
    return baseMob;
  }
  return visible.find((m) => m.tier === 'normal') ?? visible[0] ?? null;
}

export function tickCombat(
  state: GameState,
  dt: number,
  rng: () => number = Math.random,
  now?: number
): { playerHit: boolean; monsterHit: boolean; killed: boolean } {
  return combatFrame(state, dt, rng, now);
}

function scalePlayerDamageToTerminalBoss(
  state: GameState,
  monster: MonsterDefinition,
  rawDamage: number
): number {
  if (monster.id !== V12_C05_PLATEAU_ID) return rawDamage;
  const battle = state.volume12?.altarFinalBattle;
  const windowOpen =
    (battle?.sourceBreakWindowSec ?? 0) > 0 && Boolean(battle?.interferenceBlocked);
  if (windowOpen) return Math.max(1, Math.round(rawDamage));
  return Math.max(1, Math.round(rawDamage * 0.001));
}

function applyNonPhasePlayerDamageWithC03(
  state: GameState,
  monster: MonsterDefinition,
  rawDmg: number,
  logFn: typeof appendLog
): { hpDamageDealt: number; shieldDamageDealt: number } {
  if (state.combat.c05Mech && state.combat.c05Mech.monsterId === monster.id) {
    const res = applyV12C05BossDamage(
      monster,
      state.combat.monsterHp,
      rawDmg,
      state.combat.c05Mech,
      {
        state,
        now:
          state.combat.lastPlayerHitAt ||
          state.combat.lastMonsterHitAt ||
          state.lastSavedAt ||
          Date.now(),
      }
    );
    state.combat.monsterHp = res.nextMonsterHp;
    for (const l of res.logs) {
      logFn(state, 'combat', l.message, l.highlight);
    }
    return {
      hpDamageDealt: res.hpDamageDealt,
      shieldDamageDealt: res.shieldDamageDealt,
    };
  }
  if (state.combat.c04Mech && state.combat.c04Mech.monsterId === monster.id) {
    const res = applyV12C04BossDamage(
      monster,
      state.combat.monsterHp,
      rawDmg,
      state.combat.c04Mech
    );
    state.combat.monsterHp = res.nextMonsterHp;
    for (const l of res.logs) {
      logFn(state, 'combat', l.message, l.highlight);
    }
    return {
      hpDamageDealt: res.hpDamageDealt,
      shieldDamageDealt: res.shieldDamageDealt,
    };
  }
  if (!state.combat.c03Mech && !state.combat.c03Revival) {
    const prevHp = state.combat.monsterHp;
    const nextHp = Math.max(0, prevHp - rawDmg);
    state.combat.monsterHp = nextHp;
    return { hpDamageDealt: Math.max(0, prevHp - nextHp), shieldDamageDealt: 0 };
  }
  const prevHp = state.combat.monsterHp;
  const res = applyV12C03NonPhaseDamage(
    monster,
    prevHp,
    rawDmg,
    state.combat.c03Mech,
    state.combat.c03Revival
  );
  state.combat.monsterHp = res.nextMonsterHp;
  for (const l of res.logs) {
    logFn(state, 'combat', l.message, l.highlight);
  }
  return {
    hpDamageDealt: res.hpDamageDealt,
    shieldDamageDealt: res.shieldDamageDealt,
  };
}

// A snapshot is only accepted inside an isolated encounter. The caller owns offline loot.
function combatFrame(state: GameState, dt: number, rng: () => number, now?: number,
  snapshot?: { monster: MonsterDefinition; stats: DerivedStats; deferLoot: boolean; isOfflineCombat?: boolean }) {
  const result = { playerHit: false, monsterHit: false, killed: false };
  const resolvedNow = resolveCombatNow(state, now);
  if (resolvedNow === null) {
    return result;
  }
  const writeGate = checkGlobalSaveWriteAccess(state, resolvedNow, '在线战斗推进');
  if (!writeGate.allowed) {
    if (state.activity.type === 'combat') {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      state.combat.monsterHp = 0;
      state.combat.monsterMaxHp = 0;
      state.combat.respawnTimer = 0;
      state.combat.bossPhaseState = undefined;
      clearV12C03CombatRuntime(state);
      clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
      state.combat.daoRuntime = undefined;
    }
    return result;
  }
  if (state.activity.type !== 'combat') return result;
  if (
    snapshot?.isOfflineCombat &&
    (isCopperCoffinBossTarget(state.activity.mapId, state.activity.monsterId) ||
      isCopperCoffinBossTarget(undefined, state.combat.activeMonsterId))
  ) {
    abortCopperCoffinInFlightSession(state);
    return result;
  }
  if (
    isLegacyCopperCoffinTarget(state.activity.mapId, state.activity.monsterId, undefined) ||
    isLegacyCopperCoffinTarget(undefined, state.combat.activeMonsterId, undefined)
  ) {
    const stopRes = sanitizeLegacyCopperCoffinActivity(state);
    if (stopRes.stopped) {
      return result;
    }
  }
  {
    // IMPL-C: 永久寂灭始祖禁止任何继续战斗/刷新（含读档/导入恢复的异常活动）
    const activeId = state.combat.activeMonsterId ?? state.activity.monsterId ?? null;
    if (
      activeId &&
      VOLUME12_ANCESTOR_BOSS_ID_SET.has(activeId) &&
      state.volume12?.ancestorsTracker?.[activeId]?.permanentlyTerminated
    ) {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      state.combat.monsterHp = 0;
      state.combat.monsterMaxHp = 0;
      state.combat.respawnTimer = 0;
      state.combat.bossPhaseState = undefined;
      clearV12C03CombatRuntime(state);
      clearV12C04CombatRuntime(state);
      clearV12C05CombatRuntime(state);
      state.combat.daoRuntime = undefined;
      return result;
    }
  }
  const activeCombatMap = MAPS[state.activity.mapId];
  if (activeCombatMap?.restrictedReference || activeCombatMap?.zoneType === 'restricted_reference') {
    state.activity = { type: 'idle' };
    state.combat.activeMonsterId = null;
    state.combat.bossPhaseState = undefined;
    clearV12C03CombatRuntime(state);
    clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
    state.combat.daoRuntime = undefined;
    return result;
  }
  if (
    isV12OnlineOnlyEndgameTarget(
      state.activity.mapId,
      state.activity.monsterId,
      undefined
    ) ||
    isV12OnlineOnlyEndgameTarget(undefined, state.combat.activeMonsterId, undefined)
  ) {
    const activeMonId = state.combat.activeMonsterId ?? state.activity.monsterId;
    const endMon = getDisplayMonster(state, activeMonId) ?? MONSTERS[activeMonId];
    const validMapMatch =
      Boolean(endMon) &&
      state.activity.mapId === endMon.mapId &&
      state.currentMapId === state.activity.mapId;
    const validAuth =
      checkV12OperationAuthority(state, 'map_travel', state.activity.mapId, resolvedNow).ok &&
      checkV12OperationAuthority(state, 'boss_combat', activeMonId, resolvedNow).ok;
    if (!validMapMatch || !validAuth) {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      state.combat.monsterHp = 0;
      state.combat.monsterMaxHp = 0;
      state.combat.respawnTimer = 0;
      state.combat.bossPhaseState = undefined;
      clearV12C03CombatRuntime(state);
      clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
      state.combat.daoRuntime = undefined;
      return result;
    }
  }

  tickCombatBuffs(state, dt);
  if (
    state.currentMapId === VOLUME12_ALTAR_FINAL_MAP_ID &&
    state.volume12?.altarFinalBattle?.active
  ) {
    advanceAltarBreakWindow(state, dt, {
      now: resolvedNow ?? undefined,
      source: 'combat_tick',
    });
  }
  const stats = snapshot?.stats ?? computeDerivedStats(state);

  // Tick skill cooldowns
  for (const key of Object.keys(state.combat.skillCooldowns)) {
    state.combat.skillCooldowns[key] = Math.max(0, state.combat.skillCooldowns[key] - dt);
  }

  // Passive Qi regen in battle (includes Five Elements & gear qiRegen)
  state.currentQi = Math.min(stats.maxQi, state.currentQi + stats.qiRegen * dt);

  // 仙途道树：被动生命回复与 Keystone 计时器（仅在启用道树节点时运行）
  const hasDao = stats.daoKeystones !== undefined;
  const daoRt = hasDao ? getDaoCombatRuntime(state) : null;
  if (hasDao && daoRt) {
    if (daoRt.comboWindowSec > 0) daoRt.comboWindowSec = Math.max(0, daoRt.comboWindowSec - dt);
    if (daoRt.dodgeStackSec > 0) {
      daoRt.dodgeStackSec = Math.max(0, daoRt.dodgeStackSec - dt);
      if (daoRt.dodgeStackSec <= 0) daoRt.dodgeStacks = 0;
    }
    if (state.currentHp > 0 && (stats.daoHpRegenPctPerSec ?? 0) > 0) {
      applyCombatPlayerHpRecovery(
        state,
        stats.maxHp,
        stats.maxHp * (stats.daoHpRegenPctPerSec ?? 0) * dt
      );
    }
    if (state.currentHp > 0 && hasDaoKeystone(stats, 'body_def_hp_strike')) {
      daoRt.regenTimerSec += dt;
      while (daoRt.regenTimerSec >= DAO_KS.bodyRegenIntervalSec) {
        daoRt.regenTimerSec -= DAO_KS.bodyRegenIntervalSec;
        applyCombatPlayerHpRecovery(
          state,
          stats.maxHp,
          Math.round(stats.maxHp * DAO_KS.bodyRegenPct)
        );
      }
    }
  }

  // Waiting for respawn
  if (state.combat.respawnTimer > 0) {
    state.combat.respawnTimer -= dt;
    if (state.combat.respawnTimer <= 0) {
      const nextMob = pickNextMonsterInMap(
        state,
        state.activity.mapId,
        state.activity.monsterId,
        state.activity.targetTier,
        rng,
        resolvedNow
      );
      if (!nextMob) {
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.combat.bossPhaseState = undefined;
        clearV12C03CombatRuntime(state);
        clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
        state.combat.daoRuntime = undefined;
        appendLog(state, 'combat', '当前区域目标已进入重生冷却，已自动暂停挂机。', 'gold');
        return result;
      }
      state.combat.activeMonsterId = nextMob.id;
      state.combat.monsterHp = nextMob.hp;
      state.combat.monsterMaxHp = nextMob.hp;
      state.combat.playerAttackTimer = 0;
      state.combat.monsterAttackTimer = 0;
      state.combat.lastDamageText = '';
      state.combat.bossPhaseState = isMultiPhaseMonster(nextMob)
        ? initBossPhaseRuntimeState(nextMob, {
            v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, nextMob),
          })
        : undefined;
      state.combat.c03Revival = initV12C03RevivalState(state, nextMob);
      state.combat.c03Mech = initV12C03MechState(state, nextMob);
      state.combat.c04Mech = initV12C04MechState(state, nextMob);
      state.combat.c05Mech = initV12C05MechState(state, nextMob);
      if (nextMob.tier === 'treasure') {
        appendLog(state, 'combat', `奇遇！遭遇珍宝怪物【${nextMob.name}】！`, 'rare');
      }
    }
    return result;
  }

  const baseMonster = state.combat.activeMonsterId
    ? snapshot?.monster ?? getDisplayMonster(state, state.combat.activeMonsterId)
    : undefined;
  const monster =
    baseMonster && isV12C06CopperCoffinBossId(baseMonster.id) && state.combat.c06CopperCoffin
      ? buildV12C06CopperCoffinRuntimeMonster(
          baseMonster,
          state.combat.c06CopperCoffin.tier,
          state.combat.c06CopperCoffin.entryMapId
        )
      : baseMonster;
  if (!monster) {
    state.combat.respawnTimer = 0.5;
    return result;
  }
  if (
    monster.id === 'v12_boss_plateau_consciousness' &&
    (!isModEnabled(state, 'perfect_zhetian') ||
      state.activity.mapId !== VOLUME12_ALTAR_FINAL_MAP_ID ||
      state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID ||
      !state.volume12?.altarFinalBattle?.active ||
      !evaluateV12ShatterOriginReadiness(state).readyForFinalBoss)
  ) {
    state.activity = { type: 'idle' };
    state.combat.activeMonsterId = null;
    state.combat.bossPhaseState = undefined;
    clearV12C03CombatRuntime(state);
    clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
    state.combat.daoRuntime = undefined;
    return result;
  }
  if (state.combat.monsterHp <= 0) {
    state.combat.respawnTimer = 0.5;
    return result;
  }

  // Ensure multi-phase Boss & C03/C04 mechanism/revival runtime state
  const isMultiPhase = isMultiPhaseMonster(monster);
  if (isMultiPhase) {
    if (!state.combat.bossPhaseState || state.combat.bossPhaseState.monsterId !== monster.id) {
      state.combat.bossPhaseState = initBossPhaseRuntimeState(monster, {
        v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, monster),
      });
    }
  } else if (state.combat.bossPhaseState) {
    state.combat.bossPhaseState = undefined;
  }

  if (!state.combat.c03Revival) {
    const revInit = initV12C03RevivalState(state, monster);
    if (revInit) state.combat.c03Revival = revInit;
  }
  if (!state.combat.c03Mech || state.combat.c03Mech.monsterId !== monster.id) {
    state.combat.c03Mech = initV12C03MechState(state, monster);
  }
  if (!state.combat.c04Mech || state.combat.c04Mech.monsterId !== monster.id) {
    state.combat.c04Mech = initV12C04MechState(state, monster);
  }
  if (!state.combat.c05Mech || state.combat.c05Mech.monsterId !== monster.id) {
    state.combat.c05Mech = initV12C05MechState(state, monster);
  }
  if (
    monster.id === V12_C05_PLATEAU_ID &&
    (!state.combat.c05TerminalMech || state.combat.c05TerminalMech.monsterId !== monster.id)
  ) {
    state.combat.c05TerminalMech = initV12C05TerminalMechState(state, monster);
  }

  // Finite revival recondense pause: both sides pause attacks while ambient corruption continues
  if (state.combat.c03Revival && state.combat.c03Revival.recondensingRemainingSec > 0) {
    const prevRec = state.combat.c03Revival.recondensingRemainingSec;
    const nextRec = Math.max(0, Math.round((prevRec - dt) * 1e9) / 1e9);
    state.combat.c03Revival.recondensingRemainingSec = nextRec;
    if (nextRec <= 0) {
      appendLog(state, 'combat', `【重凝完毕】${monster.name} 灰雾重组完成，战斗继续！`, 'gold');
    }
    return result;
  }
  if (state.combat.c04Mech && state.combat.c04Mech.recondensingRemainingSec > 0) {
    const prevRec = state.combat.c04Mech.recondensingRemainingSec;
    const nextRec = Math.max(0, Math.round((prevRec - dt) * 1e9) / 1e9);
    state.combat.c04Mech.recondensingRemainingSec = nextRec;
    if (nextRec <= 0) {
      appendLog(state, 'combat', `【轮灭重凝完毕】${monster.name} 灰雾重组完成，战斗继续！`, 'gold');
    }
    return result;
  }

  if (state.combat.c03Mech) {
    const mechTick = tickV12C03CombatMechanics(state, monster, dt);
    for (const l of mechTick.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }
  }
  if (state.combat.c04Mech) {
    const c04Tick = tickV12C04CombatMechanics(state, monster, dt, {
      now: resolvedNow,
      isOffline: snapshot?.isOfflineCombat,
    });
    for (const l of c04Tick.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }
    if (c04Tick.terminalTransitioned) {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      state.combat.bossPhaseState = undefined;
      clearV12C03CombatRuntime(state);
      clearV12C04CombatRuntime(state);
      clearV12C05CombatRuntime(state);
      state.combat.daoRuntime = undefined;
      return result;
    }
  }
  if (state.combat.c05Mech) {
    const c05Tick = tickV12C05CombatMechanics(state, monster, dt, {
      now: resolvedNow,
      isOffline: snapshot?.isOfflineCombat,
    });
    for (const l of c05Tick.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }
  }
  if (state.combat.c06CopperCoffin && isV12C06CopperCoffinBossId(monster.id)) {
    const coffinTick = tickV12C06CopperCoffinMechanics(state, monster, dt, stats);
    for (const l of coffinTick.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }
    if (coffinTick.directPlayerDamage > 0 && state.currentHp > 0) {
      const applied = Math.min(state.currentHp, coffinTick.directPlayerDamage);
      state.currentHp = Math.max(0, state.currentHp - applied);
      if (state.currentHp > 0) {
        tryAutoHeal(state, stats.maxHp, stats.maxQi);
      }
      if (state.currentHp <= 0) {
        const retreatTarget = resolveCombatDefeatRetreatTarget(state, state.activity.mapId);
        state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.35));
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.combat.bossPhaseState = undefined;
        clearV12C03CombatRuntime(state);
        clearV12C04CombatRuntime(state);
        clearV12C05CombatRuntime(state);
        clearV12C06CombatRuntime(state);
        state.combat.daoRuntime = undefined;
        state.currentMapId = retreatTarget.mapId;
        appendLog(
          state,
          'combat',
          `你不敌 ${monster.name} 机制冲击重伤败退，已自动撤回【${retreatTarget.mapName}】休整！`,
          'cinnabar'
        );
        return result;
      }
    }
  }
  if (state.combat.c06Mech) {
    const c06Tick = tickV12C06BossMechanics(state, monster, dt, stats.maxHp);
    for (const l of c06Tick.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }
    if (c06Tick.directPlayerDamage > 0 && state.currentHp > 0) {
      const applied = Math.min(state.currentHp, c06Tick.directPlayerDamage);
      state.currentHp = Math.max(0, state.currentHp - applied);
      if (state.currentHp > 0) {
        tryAutoHeal(state, stats.maxHp, stats.maxQi);
      }
      if (state.currentHp <= 0) {
        const retreatTarget = resolveCombatDefeatRetreatTarget(state, state.activity.mapId);
        state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.35));
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.combat.bossPhaseState = undefined;
        clearV12C03CombatRuntime(state);
        clearV12C04CombatRuntime(state);
        clearV12C05CombatRuntime(state);
        clearV12C06CombatRuntime(state);
        state.combat.daoRuntime = undefined;
        state.currentMapId = retreatTarget.mapId;
        appendLog(
          state,
          'combat',
          `你不敌 ${monster.name} 机制冲击重伤败退，已自动撤回【${retreatTarget.mapName}】休整！`,
          'cinnabar'
        );
        return result;
      }
    }
  }
  if (monster.id === V12_C05_PLATEAU_ID && state.combat.c05TerminalMech) {
    const tTick = tickV12C05TerminalMechanics(state, monster, dt);
    for (const l of tTick.logs) appendLog(state, 'combat', l.message, l.highlight);
    const tm = state.combat.c05TerminalMech;
    for (const pulse of tTick.erosionPulses) {
      const eroRes = applyV12Corruption(state, pulse.baseAmount, monster.mapId, {
        isOffline: false,
        now: resolvedNow,
        sourceLabel: pulse.label,
      });
      tm.totalNetErosion += eroRes.netDelta;
    }
    if (tTick.finalCounterTriggered && state.currentHp > 0) {
      const derivedNow = computeDerivedStats(state);
      const rawCounter = Math.max(
        1,
        Math.round(derivedNow.maxHp * V12_C05_PLATEAU_MECH.finalCounterPlayerMaxHpRatio)
      );
      const applied = Math.min(state.currentHp, rawCounter);
      state.currentHp = Math.max(0, state.currentHp - applied);
      tm.totalFinalCounterDamage += applied;
      if (state.currentHp <= 0) {
        if (state.activity.mapId === VOLUME12_ALTAR_FINAL_MAP_ID && state.volume12?.altarFinalBattle?.active) {
          retreatAltarFinalBattle(state, resolvedNow);
          state.currentHp = Math.max(1, Math.round(derivedNow.maxHp * 0.35));
          return result;
        }
      }
    }
  }

  const effBossStats = isMultiPhase
    ? getEffectiveBossStats(monster, state.combat.bossPhaseState)
    : {
        atk: monster.atk,
        def: monster.def,
        attackSpeed: monster.attackSpeed,
        dmgReductionBonus: 0,
        ignoreDefRate: monster.ignoreDefRate ?? 0,
      };
  if (monster.id === V12_C05_PLATEAU_ID) {
    // 原初物质祭柱：高原意识 DEF -15%（同时作用于技能与普攻计算）
    const nodes = state.volume12?.altarFinalBattle?.nodesRemaining;
    if (Array.isArray(nodes) && nodes[1] === false) effBossStats.def *= 0.85;
  }
  const v12C03Mods = getV12C03BossRuntimeModifiers(
    monster,
    state.combat.bossPhaseState,
    state.combat.c03Mech
  );

  if (isMultiPhase && state.combat.bossPhaseState) {
    state.combat.monsterHp = advanceBossMechanics(state, monster, state.combat.bossPhaseState, state.combat.monsterHp, dt);
    const skillTick = tickBossPhaseTimers(monster, state.combat.bossPhaseState, dt);
    if (skillTick.triggeredSkill) {
      const sk = skillTick.triggeredSkill;
      result.monsterHit = true;
      state.combat.lastMonsterHitAt = resolvedNow;
      const rawIgnoreDef = Math.max(0, Math.min(0.95, effBossStats.ignoreDefRate + (sk.ignoreDefBonus ?? 0)));
      const ignoreDef = rawIgnoreDef * (1 - (stats.daoIgnoreEnemyPen ?? 0));
      const effectivePlayerDef = Math.max(
        0,
        stats.def * (1 - ignoreDef) * (1 - v12C03Mods.playerDefSuppressRatio)
      );
      let effectiveSkBossAtk =
        v12C03Mods.xiandiAtkOverride ?? effBossStats.atk * v12C03Mods.atkMult;
      if (monster.id === V12_C05_PLATEAU_ID && state.combat.bossPhaseState?.currentPhaseIndex === 2) {
        const nodes = state.volume12?.altarFinalBattle?.nodesRemaining;
        if (Array.isArray(nodes) && nodes[1] === false) effectiveSkBossAtk *= 0.85;
      }
      const rawSkDmg = Math.max(1, effectiveSkBossAtk * sk.dmgMultiplier - effectivePlayerDef * 0.65);
      const v11DmgTakenMult = getV11CorruptionDamageTakenMult(state, monster, state.activity.mapId);
      const v12MechSk = evaluateV12CombatMechFactor(state, monster);
      let skDmg = Math.max(
        1,
        Math.round(rawSkDmg * (1 - stats.dmgReduction) * v11DmgTakenMult * v12MechSk.defenseTakenMult)
      );
      if (hasDao && hasDaoKeystone(stats, 'hybrid_body_agility_apex') && rng() < DAO_KS.bodyAgilityNegateChance) {
        skDmg = 0;
        appendLog(state, 'combat', `【灵体不灭】完全化解了 ${monster.name} 的【${sk.name}】！`, 'jade');
      } else {
        if (hasDao && hasDaoKeystone(stats, 'body_max_hit_cap_10pct')) {
          skDmg = Math.min(skDmg, Math.max(1, Math.round(stats.maxHp * DAO_KS.maxHitCapPct)));
        }
        const preSkHp = state.currentHp;
        state.currentHp = Math.max(0, state.currentHp - skDmg);
        const actualSkDealt = preSkHp - state.currentHp;
        if (actualSkDealt > 0 && state.combat.c03Mech) {
          const effAtkRes = recordV12C03EffectiveBossAttack(
            monster,
            state.combat.monsterHp,
            state.combat.c03Mech,
            { actualPlayerHpDamage: actualSkDealt, wasSpecialAttack: false }
          );
          for (const l of effAtkRes.logs) appendLog(state, 'combat', l.message, l.highlight);
        }
        appendLog(
          state,
          'combat',
          `【首领绝学·${sk.name}】${sk.narrative} 你承受 ${formatCompactCn(skDmg)} 点伤害！`,
          'cinnabar'
        );
      }
      if (sk.corruptionGain && sk.corruptionGain > 0) {
        const burst = applyV11CorruptionBurst(state, sk.corruptionGain, `${monster.name}·${sk.name}`);
        if (burst.triggeredCriticalRetreat) {
          return result;
        }
      }
      if (state.currentHp > 0) {
        tryAutoHeal(state, stats.maxHp, stats.maxQi);
      }
      if (state.currentHp <= 0) {
        if (state.activity.mapId === VOLUME12_ALTAR_FINAL_MAP_ID && state.volume12?.altarFinalBattle?.active) {
          retreatAltarFinalBattle(state);
          state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.35));
          return result;
        }
        const retreatTarget = resolveCombatDefeatRetreatTarget(state, state.activity.mapId);
        state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.35));
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.combat.bossPhaseState = undefined;
        clearV12C03CombatRuntime(state);
        clearV12C04CombatRuntime(state);
        clearV12C05CombatRuntime(state);
        clearV12C06CombatRuntime(state);
        state.combat.daoRuntime = undefined;
        if (retreatTarget.isV11SafeHub && !state.unlockedMaps.includes(retreatTarget.mapId)) {
          state.unlockedMaps.push(retreatTarget.mapId);
        }
        state.currentMapId = retreatTarget.mapId;
        appendLog(
          state,
          'combat',
          `你不敌 ${monster.name}【${sk.name}】重伤败退，已安全撤回【${retreatTarget.mapName}】休整！`,
          'cinnabar'
        );
        return result;
      }
    }
  }

  // Auto-consume buff pills if configured
  const buffMsg = tryAutoConsumeBuffPill(state, monster.tier);
  if (buffMsg) {
    appendLog(state, 'combat', buffMsg, 'gold');
  }

  // Player Attack Tick
  state.combat.playerAttackTimer += dt;
  const playerInterval = Math.max(0.35, 1 / Math.max(0.3, stats.attackSpeed));
  if (state.combat.playerAttackTimer >= playerInterval) {
    state.combat.playerAttackTimer -= playerInterval;
    result.playerHit = true;
    state.combat.lastPlayerHitAt = resolvedNow;

    // Check active technique cast via Stage 6 strategy priority & conditions
    let skillUsed: {
      id: string;
      name: string;
      dmgMult: number;
      element?: MonsterDefinition['element'];
      healRatio?: number;
      isSpell?: boolean;
    } | null = null;

    const chosenSkillId = selectAutoCombatSkill(state, stats, monster);
    if (chosenSkillId) {
      const tp = state.techniques[chosenSkillId];
      const tDef = TECHNIQUES[chosenSkillId];
      if (tp && tDef?.activeSkill) {
        state.currentQi -= tDef.activeSkill.qiCost;
        state.combat.skillCooldowns[tp.id] = tDef.activeSkill.cooldownSec;
        tp.proficiency += 4;
        const kpBonus = getKunpengActiveBonuses(state);
        const isKunpengSkill =
          tp.id === 'tech_kunpeng_swift_step' ||
          tp.id === 'tech_kunpeng_yinyang_wing' ||
          tp.id === 'tech_kunpeng_art';
        const kpMult = isKunpengSkill ? 1 + kpBonus.kunpengSkillMult : 1;
        skillUsed = {
          id: tp.id,
          name: tDef.activeSkill.name,
          dmgMult: tDef.activeSkill.dmgMultiplier * (1 + (tp.level - 1) * 0.04) * kpMult,
          element: tDef.activeSkill.element,
          healRatio: tDef.activeSkill.healRatio,
          isSpell: tDef.category === 'spell' || tDef.category === 'fiveElement',
        };
      }
    }

    // Hit / Dodge check
    const effectiveHit = Math.max(0.55, Math.min(0.98, stats.hitRate - monster.dodgeRate * 0.6));
    if (rng() > effectiveHit) {
      state.combat.lastDamageText = '未命中';
      appendLog(state, 'combat', `你向 ${monster.name} 发起攻击，但被对方灵巧闪开。`);
    } else {
      const weaponDef = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
      const attackElement = skillUsed?.element ?? weaponDef?.baseStats?.element;
      const elCalc = getElementCombatMultiplier(attackElement, monster.element);
      const elementFlat = attackElement ? stats.elementDmg[attackElement] ?? 0 : 0;

      // Style-specific offensive calculations
      const styleId = stats.activeStyleId;
      const hasAbsArmorPen = hasDao && hasDaoKeystone(stats, 'blade_absolute_armor_pen');
      const daoIgnoreDef = hasDao ? Math.max(0, Math.min(0.8, stats.daoIgnoreDef ?? 0)) : 0;
      const effectiveDefFactor = hasAbsArmorPen
        ? 0
        : Math.max(0.15, 1 - stats.armorPen) * (1 - daoIgnoreDef);
      const elementPenFactor = styleId === 'five_elements' ? Math.max(0.1, 1 - stats.elementPen) : 1;

      const v11WeirdMult = computeV11WeirdDamageMultiplier(stats.v11WeirdDmgBonus ?? 0, monster);
      const v11CorruptMult = monster.isV11WeirdEntity ? (stats.v11CorruptionPenaltyMult ?? 1) : 1;
      const physicalPart = Math.max(
        1,
        stats.atk * v11CorruptMult * (skillUsed?.dmgMult ?? 1.0) - effBossStats.def * 0.65 * effectiveDefFactor
      );
      const elementalPart = Math.max(
        0,
        elementFlat * (styleId === 'five_elements' ? 1.15 : 0.65) * (skillUsed?.dmgMult ?? 1.0) -
          effBossStats.def * 0.15 * elementPenFactor
      );
      let baseMitigated = (physicalPart + elementalPart) * v11WeirdMult;

      // Sword style: swordQiDmg bonus (剑气化神 allows swordQi across weapons & doubles on crit)
      const hasSwordQiDouble = hasDao && hasDaoKeystone(stats, 'sword_qi_can_crit_double');
      let swordQiPart = 0;
      if (
        stats.swordQiDmg > 0 &&
        (styleId === 'sword' || weaponDef?.weaponType === 'sword' || hasSwordQiDouble)
      ) {
        swordQiPart = stats.swordQiDmg * (skillUsed ? 1.45 : 1.0) * v11WeirdMult;
        baseMitigated += swordQiPart;
      }

      const v12Mech = evaluateV12CombatMechFactor(state, monster);
      if (v12Mech.active) {
        baseMitigated *= v12Mech.offenseMult;
      }

      // Blade style: execute bonus when enemy HP <= 35% (+ daoExecuteThreshold)
      const enemyHpRatio =
        state.combat.monsterMaxHp > 0 ? state.combat.monsterHp / state.combat.monsterMaxHp : 1;
      const executeThreshold = 0.35 + (hasDao ? stats.daoExecuteThreshold ?? 0 : 0);
      let executeTriggered = false;
      if (stats.executeDmg > 0 && enemyHpRatio <= executeThreshold) {
        baseMitigated *= 1 + stats.executeDmg;
        executeTriggered = true;
      }

      // Body style: low-HP tenacity burst
      if (styleId === 'body' && stats.maxHp > 0 && state.currentHp / stats.maxHp <= 0.5) {
        baseMitigated *= 1.18;
      }

      // Kunpeng / Beihai water adaptation bonus
      if (stats.waterAdaptBonus > 0) {
        baseMitigated *= 1 + stats.waterAdaptBonus;
      }

      // Five elements chain resonance on element overcome
      let resonanceTag = '';
      if (styleId === 'five_elements' && elCalc.relation === 'overcome') {
        baseMitigated *= 1.18;
        resonanceTag = '·五行连携';
      }

      // 仙途道树：开天 ×3 / 千幻身叠层增伤
      if (hasAbsArmorPen) {
        baseMitigated *= DAO_KS.absoluteArmorPenMult;
      }
      if (hasDao && daoRt && hasDaoKeystone(stats, 'agility_stack_dodge_buff') && daoRt.dodgeStacks > 0) {
        baseMitigated *= 1 + daoRt.dodgeStacks * DAO_KS.dodgeStackDmgPct;
      }

      const variance = 0.92 + rng() * 0.16;
      const hasNoCrit = hasDao && hasDaoKeystone(stats, 'body_no_crit_30hp_reflect');
      const effectiveCritRate = hasNoCrit
        ? 0
        : skillUsed?.isSpell || styleId === 'five_elements'
          ? Math.min(0.9, stats.critRate + stats.spellCrit * 0.6)
          : stats.critRate;
      let isCrit = !hasNoCrit && rng() < effectiveCritRate;
      const rawCritRed = clampMonsterCritDmgReduction(monster);
      const critReduction = hasDao ? rawCritRed * (1 - (stats.daoIgnoreCritRed ?? 0)) : rawCritRed;
      let effectiveCritMult = 1 + Math.max(0, stats.critDmg - 1) * (1 - critReduction);

      // 仙途道树：蓄力一刀 / 三叠浪 / 疾影无间
      let daoEmpowerMult = 1;
      if (hasDao && daoRt) {
        daoRt.hitCounter += 1;
        if (hasDaoKeystone(stats, 'hybrid_blade_agility_apex') && daoRt.empoweredHits > 0) {
          daoRt.empoweredHits = Math.max(0, daoRt.empoweredHits - 1);
          if (!hasNoCrit) isCrit = true;
          daoEmpowerMult *= 1 + DAO_KS.bladeAgilityEmpowerPct;
        }
        if (hasDaoKeystone(stats, 'blade_charge_8x_crit')) {
          if (!hasNoCrit) isCrit = true;
          effectiveCritMult = Math.max(effectiveCritMult, DAO_KS.chargeMult);
        }
        if (hasDaoKeystone(stats, 'blade_3rd_hit_450_crit') && daoRt.hitCounter % 3 === 0) {
          if (!hasNoCrit) isCrit = true;
          effectiveCritMult = Math.max(effectiveCritMult, DAO_KS.thirdHitMult);
        }
      }

      let finalDmg = Math.max(
        1,
        Math.round(
          baseMitigated * variance * elCalc.multiplier * (isCrit ? effectiveCritMult : 1) * daoEmpowerMult
        )
      );

      // 剑气化神：暴击时剑气部分再翻倍
      if (hasSwordQiDouble && isCrit && swordQiPart > 0) {
        finalDmg += Math.max(
          1,
          Math.round(swordQiPart * variance * elCalc.multiplier * effectiveCritMult * daoEmpowerMult)
        );
      }

      // Combo follow-up strike (Sword / Agility / Kunpeng / 回风流雪)
      let comboTriggered = false;
      const forceCombo =
        hasDao && daoRt && hasDaoKeystone(stats, 'agility_dodge_full_combo') && daoRt.comboWindowSec > 0;
      if (forceCombo || (stats.comboRate > 0 && rng() < stats.comboRate)) {
        comboTriggered = true;
        const comboBonus = Math.max(
          1,
          Math.round(finalDmg * (styleId === 'sword' || stats.kunpengStage >= 4 ? 0.48 : 0.35))
        );
        finalDmg += comboBonus;
      }

      // 仙途道树：命中附加伤害（分光化影 / 斩念剑 / 不动明王 / 血神真罡）
      if (hasDao) {
        if (hasDaoKeystone(stats, 'agility_shadow_double_hit')) {
          finalDmg += Math.max(1, Math.round(finalDmg * DAO_KS.shadowHitRatio));
        }
        if (hasDaoKeystone(stats, 'sword_execute_lost_hp_15')) {
          const lostHp = Math.max(0, state.combat.monsterMaxHp - state.combat.monsterHp);
          const extra = Math.min(
            lostHp * DAO_KS.executeLostHpRatio,
            stats.atk * DAO_KS.executeLostHpAtkCap
          );
          if (extra > 0) finalDmg += Math.round(extra);
        }
        if (hasDaoKeystone(stats, 'body_def_hp_strike')) {
          finalDmg += Math.round(
            stats.def * DAO_KS.bodyDefStrikeDefRatio + stats.maxHp * DAO_KS.bodyDefStrikeHpRatio
          );
        }
        if (
          hasDaoKeystone(stats, 'body_hp_20pct_true_strike') &&
          stats.maxHp > 0 &&
          state.currentHp / stats.maxHp > DAO_KS.hpTrueStrikeMinHpRatio
        ) {
          const extra = Math.min(
            stats.maxHp * DAO_KS.hpTrueStrikePct,
            stats.atk * DAO_KS.hpTrueStrikeAtkCap
          );
          if (extra > 0) finalDmg += Math.round(extra);
        }
      }

      const tags: string[] = [];
      if (isCrit) tags.push('暴击');
      if (comboTriggered) tags.push('连击');
      if (executeTriggered) tags.push('斩杀');

      const isPlateauBoss = monster.id === 'v12_boss_plateau_consciousness';
      const plateauWindowOpen =
        !isPlateauBoss ||
        ((state.volume12?.altarFinalBattle?.sourceBreakWindowSec ?? 0) > 0 &&
          Boolean(state.volume12?.altarFinalBattle?.interferenceBlocked));
      const effectiveAttackDmg = scalePlayerDamageToTerminalBoss(state, monster, finalDmg);

      let dealtForLeech = effectiveAttackDmg;
      if (isMultiPhase && state.combat.bossPhaseState) {
        const preNirvana = Boolean(state.combat.c03Mech?.phoenixNirvanaUsed);
        const compressed = applyV11PhaseDamageCompression(effectiveAttackDmg, monster);
        const c05PlayerMods = getV12C05BossRuntimeModifiers(monster, state.combat.c05Mech);
        const c05Adjusted = compressed * (1 - c05PlayerMods.playerOutputSuppressRatio) * c05PlayerMods.bossDmgTakenMult;
        const compressedDmg = Math.max(
          1,
          Math.round(applyV11HardMaxHitCap(c05Adjusted, monster))
        );
        const pRes = applyDamageWithPhaseLocks(
          monster,
          state.combat.bossPhaseState,
          state.combat.monsterHp,
          compressedDmg,
          { state, v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, monster) }
        );
        if (!preNirvana && state.combat.c03Mech?.phoenixNirvanaUsed) {
          const nRatio = state.combat.c03Mech.prepSnapshot.individualPrepActive ? '15%' : '20%';
          appendLog(
            state,
            'combat',
            `【不祥涅槃】${monster.name} 护盾耗尽瞬间触发涅槃恢复（单次恢复 ${nRatio} 最大HP）！`,
            'cinnabar'
          );
        }
        if (pRes.c05Logs && pRes.c05Logs.length > 0) {
          for (const l of pRes.c05Logs) appendLog(state, 'combat', l.message, l.highlight);
        }
        state.combat.monsterHp = !plateauWindowOpen
          ? Math.max(1, pRes.nextMonsterHp)
          : pRes.nextMonsterHp;
        if (pRes.blockedByInvulnerable) {
          dealtForLeech = 0;
          state.combat.lastDamageText = '法则无敌';
          appendLog(
            state,
            'combat',
            `${monster.name} 处于阶段法则无敌状态，本次攻击未能穿透！`,
            'gold'
          );
        } else {
          const totalDealt = pRes.hpDamageDealt + pRes.shieldDamageDealt;
          dealtForLeech = totalDealt;
          const shieldTag = pRes.shieldDamageDealt > 0 ? `（破盾 ${formatCompactCn(pRes.shieldDamageDealt)}）` : '';
          state.combat.lastDamageText = !plateauWindowOpen
            ? `本源99.9%减伤 -${formatCompactCn(totalDealt)}`
            : tags.length > 0
              ? `${tags.join('·')} -${formatCompactCn(totalDealt)}`
              : `-${formatCompactCn(totalDealt)}`;
          const elTag =
            elCalc.relation === 'overcome' && attackElement
              ? `（${ELEMENT_LABELS[attackElement].name}克制${resonanceTag}）`
              : '';
          const moveLabel = skillUsed ? `施展【${skillUsed.name}】` : '挥招攻击';
          appendLog(
            state,
            'combat',
            !plateauWindowOpen
              ? `【本源护盾（99.9%减伤）】破源窗口已闭，${moveLabel}仅对 ${monster.name} 造成 ${formatCompactCn(totalDealt)} 点伤害（须重开破源窗口方能完成终结一击）${shieldTag}。`
              : `你${moveLabel}命中 ${monster.name}${elTag}，造成 ${formatCompactCn(totalDealt)} 点${tags.length > 0 ? tags.join('/') : ''}伤害${shieldTag}。`,
            !plateauWindowOpen
              ? 'gold'
              : isCrit || executeTriggered
                ? 'cinnabar'
                : comboTriggered
                  ? 'gold'
                  : undefined
          );
          if (pRes.enteredPhase) {
            appendLog(
              state,
              'combat',
              pRes.phaseNarrative ?? `【首领换阶】${monster.name} 进入 ${pRes.enteredPhase.name}！`,
              'cinnabar'
            );
            if (pRes.phaseCorruptionBurst > 0) {
              const burst = applyV11CorruptionBurst(
                state,
                pRes.phaseCorruptionBurst,
                `${monster.name}·${pRes.enteredPhase.name}`
              );
              if (burst.triggeredCriticalRetreat) {
                return result;
              }
            }
          }
        }
      } else if (state.combat.c06CopperCoffin && isV12C06CopperCoffinBossId(monster.id)) {
        const coffinMods = getV12C06CopperCoffinRuntimeModifiers(
          monster,
          state.combat.c06CopperCoffin
        );
        const coffinAdjusted = Math.max(
          1,
          Math.round(effectiveAttackDmg * (1 - coffinMods.playerOutputSuppressRatio))
        );
        const coffinDmgRes = applyV12C06CopperCoffinDamage(
          monster,
          state.combat.monsterHp,
          coffinAdjusted,
          state.combat.c06CopperCoffin
        );
        state.combat.monsterHp = coffinDmgRes.nextMonsterHp;
        for (const l of coffinDmgRes.logs) {
          appendLog(state, 'combat', l.message, l.highlight);
        }
        const totalDealt = coffinDmgRes.hpDamageDealt + coffinDmgRes.shieldDamageDealt;
        dealtForLeech = totalDealt > 0 ? totalDealt : coffinAdjusted;
        const shieldTag =
          coffinDmgRes.shieldDamageDealt > 0
            ? `（破盾 ${formatCompactCn(coffinDmgRes.shieldDamageDealt)}）`
            : '';
        state.combat.lastDamageText =
          tags.length > 0
            ? `${tags.join('·')} -${formatCompactCn(dealtForLeech)}`
            : `-${formatCompactCn(dealtForLeech)}`;
        const elTag =
          elCalc.relation === 'overcome' && attackElement
            ? `（${ELEMENT_LABELS[attackElement].name}克制${resonanceTag}）`
            : '';
        const moveLabel = skillUsed ? `施展【${skillUsed.name}】` : '挥招攻击';
        appendLog(
          state,
          'combat',
          `你${moveLabel}命中 ${monster.name}${elTag}，造成 ${formatCompactCn(dealtForLeech)} 点${tags.length > 0 ? tags.join('/') : ''}伤害${shieldTag}。`,
          isCrit || executeTriggered ? 'cinnabar' : comboTriggered ? 'gold' : undefined
        );
      } else if (state.combat.c06Mech) {
        const c06Mods = getV12C06BossRuntimeModifiers(monster, state.combat.c06Mech);
        const c06Adjusted = Math.max(
          1,
          Math.round(effectiveAttackDmg * (1 - c06Mods.playerOutputSuppressRatio))
        );
        const c06DmgRes = applyV12C06BossDamage(
          monster,
          state.combat.monsterHp,
          c06Adjusted,
          state.combat.c06Mech
        );
        state.combat.monsterHp = c06DmgRes.nextMonsterHp;
        for (const l of c06DmgRes.logs) {
          appendLog(state, 'combat', l.message, l.highlight);
        }
        const totalDealt = c06DmgRes.hpDamageDealt + c06DmgRes.shieldDamageDealt;
        dealtForLeech = totalDealt > 0 ? totalDealt : c06Adjusted;
        const shieldTag =
          c06DmgRes.shieldDamageDealt > 0 ? `（破盾 ${formatCompactCn(c06DmgRes.shieldDamageDealt)}）` : '';
        state.combat.lastDamageText =
          tags.length > 0
            ? `${tags.join('·')} -${formatCompactCn(dealtForLeech)}`
            : `-${formatCompactCn(dealtForLeech)}`;
        const elTag =
          elCalc.relation === 'overcome' && attackElement
            ? `（${ELEMENT_LABELS[attackElement].name}克制${resonanceTag}）`
            : '';
        const moveLabel = skillUsed ? `施展【${skillUsed.name}】` : '挥招攻击';
        appendLog(
          state,
          'combat',
          `你${moveLabel}命中 ${monster.name}${elTag}，造成 ${formatCompactCn(dealtForLeech)} 点${tags.length > 0 ? tags.join('/') : ''}伤害${shieldTag}。`,
          isCrit || executeTriggered ? 'cinnabar' : comboTriggered ? 'gold' : undefined
        );
      } else {
        const cappedFinalDmg = Math.max(
          1,
          Math.round(applyV11HardMaxHitCap(effectiveAttackDmg, monster))
        );
        const c03DmgRes = applyNonPhasePlayerDamageWithC03(state, monster, cappedFinalDmg, appendLog);
        if (!plateauWindowOpen && state.combat.monsterHp < 1) {
          state.combat.monsterHp = 1;
        }
        const totalDealt = c03DmgRes.hpDamageDealt + c03DmgRes.shieldDamageDealt;
        dealtForLeech = totalDealt > 0 ? totalDealt : cappedFinalDmg;
        const shieldTag = c03DmgRes.shieldDamageDealt > 0 ? `（破盾 ${formatCompactCn(c03DmgRes.shieldDamageDealt)}）` : '';
        state.combat.lastDamageText =
          tags.length > 0
            ? `${tags.join('·')} -${formatCompactCn(dealtForLeech)}`
            : `-${formatCompactCn(dealtForLeech)}`;
        const elTag =
          elCalc.relation === 'overcome' && attackElement
            ? `（${ELEMENT_LABELS[attackElement].name}克制${resonanceTag}）`
            : '';
        const moveLabel = skillUsed ? `施展【${skillUsed.name}】` : '挥招攻击';
        appendLog(
          state,
          'combat',
          `你${moveLabel}命中 ${monster.name}${elTag}，造成 ${formatCompactCn(dealtForLeech)} 点${tags.length > 0 ? tags.join('/') : ''}伤害${shieldTag}。`,
          isCrit || executeTriggered ? 'cinnabar' : comboTriggered ? 'gold' : undefined
        );
      }

      // 仙途道树：暴击吸血（血魔剑心 / 剑骨通神）
      if (hasDao && isCrit && dealtForLeech > 0 && state.currentHp > 0) {
        if (hasDaoKeystone(stats, 'sword_blood_crit_leech')) {
          const leech = Math.min(
            Math.round(dealtForLeech * DAO_KS.bloodLeechRatio),
            Math.max(1, Math.round(stats.maxHp * DAO_KS.bloodLeechCapPctMaxHp))
          );
          if (leech > 0) applyCombatPlayerHpRecovery(state, stats.maxHp, leech);
        }
        if (hasDaoKeystone(stats, 'hybrid_sword_body_apex')) {
          const heal = Math.max(1, Math.round(stats.maxHp * DAO_KS.swordBodyCritHealPct));
          applyCombatPlayerHpRecovery(state, stats.maxHp, heal);
        }
      }

      if (skillUsed?.healRatio) {
        const healAmt = Math.round(stats.maxHp * skillUsed.healRatio);
        applyCombatPlayerHpRecovery(state, stats.maxHp, healAmt);
      }

      // Combat weapon & footwork skill XP
      const weaponSkill = getWeaponSkillId(weaponDef?.weaponType);
      const xpGain = Math.max(2, Math.round((4 + monster.level * 0.9) * stats.skillXpMult));
      const { next: nextWpn, levelsGained: wpnUp } = addSkillXp(state.skills[weaponSkill], xpGain);
      state.skills[weaponSkill] = nextWpn;
      if (wpnUp > 0) {
        appendLog(state, 'skill', `武学精进！战斗技能提升至 Lv.${nextWpn.level}！`, 'jade');
      }
      const { next: nextIq } = addSkillXp(
        state.skills.internalQi,
        Math.max(1, Math.round(xpGain * 0.35))
      );
      state.skills.internalQi = nextIq;
    }

    // Check Monster Death
    if (state.combat.monsterHp <= 0) {
      result.killed = true;
      if (!snapshot?.deferLoot) handleMonsterDefeated(state, monster, rng, resolvedNow);
      return result;
    }
    if (
      (state.combat.c03Revival && state.combat.c03Revival.recondensingRemainingSec > 0) ||
      (state.combat.c04Mech && state.combat.c04Mech.recondensingRemainingSec > 0)
    ) {
      return result;
    }
  }

  // Monster Attack Tick
  const postHitMods = getV12C03BossRuntimeModifiers(
    monster,
    state.combat.bossPhaseState,
    state.combat.c03Mech
  );
  const c04Mods = getV12C04BossRuntimeModifiers(monster, state.combat.c04Mech);
  const c05Mods = getV12C05BossRuntimeModifiers(monster, state.combat.c05Mech);
  state.combat.monsterAttackTimer += dt;
  const monsterInterval = Math.max(
    0.5,
    1 / Math.max(0.3, effBossStats.attackSpeed * postHitMods.speedMult)
  );
  if (state.combat.monsterAttackTimer >= monsterInterval) {
    state.combat.monsterAttackTimer -= monsterInterval;
    result.monsterHit = true;
    state.combat.lastMonsterHitAt = resolvedNow;
    const specialSwing = consumeV12C03SpecialAttackOnSwing(monster, state.combat.c03Mech);
    for (const l of specialSwing.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }
    const c04SpecialSwing = consumeV12C04SpecialAttackOnSwing(monster, state.combat.c04Mech);
    for (const l of c04SpecialSwing.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }
    const c05SpecialSwing = consumeV12C05SpecialAttackOnSwing(monster, state.combat.c05Mech);
    for (const l of c05SpecialSwing.logs) {
      appendLog(state, 'combat', l.message, l.highlight);
    }

    const rawIgnoreDodge = Math.max(0, Math.min(0.95, monster.ignoreDodgeRate ?? 0));
    const ignoreDodge = hasDao
      ? rawIgnoreDodge * (1 - (stats.daoIgnoreEnemyTrueHit ?? 0))
      : rawIgnoreDodge;
    const stackDodgeBonus =
      hasDao && daoRt && hasDaoKeystone(stats, 'agility_stack_dodge_buff')
        ? daoRt.dodgeStacks * DAO_KS.dodgeStackDodgePct
        : 0;
    const dodgeCap = hasDao ? Math.min(0.92, Math.max(0.75, stats.dodgeRate + stackDodgeBonus)) : 0.75;
    const effectivePlayerDodge = Math.max(0, (stats.dodgeRate + stackDodgeBonus) * (1 - ignoreDodge));
    const dodgeChance = Math.max(
      0.03,
      Math.min(dodgeCap, effectivePlayerDodge - (monster.hitRate - 0.85) * 0.5)
    );
    if (rng() < dodgeChance) {
      const { next: nextFoot } = addSkillXp(state.skills.footwork, Math.round(6 * stats.skillXpMult));
      state.skills.footwork = nextFoot;

      // 仙途道树：闪避触发 Keystone（千幻身 / 回风流雪 / 疾影无间 / 灵体不灭 / 三影反杀）
      if (hasDao && daoRt) {
        if (hasDaoKeystone(stats, 'agility_stack_dodge_buff')) {
          daoRt.dodgeStacks = Math.min(DAO_KS.dodgeStackMax, daoRt.dodgeStacks + 1);
          daoRt.dodgeStackSec = DAO_KS.dodgeStackDurationSec;
        }
        if (hasDaoKeystone(stats, 'agility_dodge_full_combo')) {
          daoRt.comboWindowSec = DAO_KS.dodgeComboWindowSec;
        }
        if (hasDaoKeystone(stats, 'hybrid_blade_agility_apex')) {
          daoRt.empoweredHits = 1;
        }
        if (hasDaoKeystone(stats, 'hybrid_body_agility_apex') && state.currentHp > 0) {
          applyCombatPlayerHpRecovery(
            state,
            stats.maxHp,
            Math.max(1, Math.round(stats.maxHp * DAO_KS.bodyAgilityDodgeHealPct))
          );
        }
        if (hasDaoKeystone(stats, 'agility_dodge_3x240_strike')) {
          daoRt.dodgeCounter += 1;
          if (daoRt.dodgeCounter % DAO_KS.dodgeStrikeEvery === 0) {
            const strikeDmg = Math.max(
              1,
              Math.round(applyV11HardMaxHitCap(Math.round(stats.atk * DAO_KS.dodgeStrikeMult), monster))
            );
            if (isMultiPhase && state.combat.bossPhaseState) {
              const preNirvana = Boolean(state.combat.c03Mech?.phoenixNirvanaUsed);
              const plateauStrikeDmg = scalePlayerDamageToTerminalBoss(state, monster, strikeDmg);
              const compressed = Math.max(
                1,
                Math.round(applyV11HardMaxHitCap(applyV11PhaseDamageCompression(plateauStrikeDmg, monster), monster))
              );
              const sRes = applyDamageWithPhaseLocks(
                monster,
                state.combat.bossPhaseState,
                state.combat.monsterHp,
                compressed,
                { state, v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, monster) }
              );
              if (!preNirvana && state.combat.c03Mech?.phoenixNirvanaUsed) {
                appendLog(state, 'combat', `【不祥涅槃】${monster.name} 护盾耗尽瞬间触发涅槃恢复！`, 'cinnabar');
              }
              state.combat.monsterHp = sRes.nextMonsterHp;
              if (sRes.phaseCorruptionBurst > 0) {
                const burst = applyV11CorruptionBurst(state, sRes.phaseCorruptionBurst, `${monster.name}·换阶`);
                if (burst.triggeredCriticalRetreat) return result;
              }
            } else {
              applyNonPhasePlayerDamageWithC03(state, monster, strikeDmg, appendLog);
            }
            appendLog(
              state,
              'combat',
              `触发【三影反杀】，疾掠反击 ${monster.name} 造成 ${formatCompactCn(strikeDmg)} 伤害！`,
              'jade'
            );
            if (state.combat.monsterHp <= 0) {
              result.killed = true;
              if (!snapshot?.deferLoot) handleMonsterDefeated(state, monster, rng, resolvedNow);
              return result;
            }
            if (
              (state.combat.c03Revival && state.combat.c03Revival.recondensingRemainingSec > 0) ||
              (state.combat.c04Mech && state.combat.c04Mech.recondensingRemainingSec > 0)
            ) {
              return result;
            }
          }
        }
      }

      // Agility style & Kunpeng Stage >= 2 dodge counter-strike
      const kpBonus = getKunpengActiveBonuses(state);
      if (kpBonus.hasDodgeCounter || stats.activeStyleId === 'agility') {
        const counterMult = kpBonus.hasDodgeCounter ? 0.85 : 0.45;
        const counterHit = Math.max(
          1,
          Math.round(
            applyV11HardMaxHitCap(
              Math.max(1, Math.round(Math.max(1, stats.atk - effBossStats.def * 0.45) * counterMult)),
              monster
            )
          )
        );
        if (isMultiPhase && state.combat.bossPhaseState) {
          const preNirvana = Boolean(state.combat.c03Mech?.phoenixNirvanaUsed);
          const plateauCounterHit = scalePlayerDamageToTerminalBoss(state, monster, counterHit);
          const compressedCounter = Math.max(
            1,
            Math.round(applyV11HardMaxHitCap(applyV11PhaseDamageCompression(plateauCounterHit, monster), monster))
          );
          const cRes = applyDamageWithPhaseLocks(
            monster,
            state.combat.bossPhaseState,
            state.combat.monsterHp,
            compressedCounter,
            { state, v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, monster) }
          );
          if (!preNirvana && state.combat.c03Mech?.phoenixNirvanaUsed) {
            appendLog(state, 'combat', `【不祥涅槃】${monster.name} 护盾耗尽瞬间触发涅槃恢复！`, 'cinnabar');
          }
          state.combat.monsterHp = cRes.nextMonsterHp;
          if (cRes.phaseCorruptionBurst > 0) {
            const burst = applyV11CorruptionBurst(state, cRes.phaseCorruptionBurst, `${monster.name}·换阶`);
            if (burst.triggeredCriticalRetreat) return result;
          }
        } else if (state.combat.c06CopperCoffin && isV12C06CopperCoffinBossId(monster.id)) {
          const coffinMods = getV12C06CopperCoffinRuntimeModifiers(
            monster,
            state.combat.c06CopperCoffin
          );
          const coffinCounter = Math.max(
            1,
            Math.round(counterHit * (1 - coffinMods.playerOutputSuppressRatio))
          );
          const coffinRes = applyV12C06CopperCoffinDamage(
            monster,
            state.combat.monsterHp,
            coffinCounter,
            state.combat.c06CopperCoffin
          );
          state.combat.monsterHp = coffinRes.nextMonsterHp;
          for (const l of coffinRes.logs) appendLog(state, 'combat', l.message, l.highlight);
        } else if (state.combat.c06Mech) {
          const c06Mods = getV12C06BossRuntimeModifiers(monster, state.combat.c06Mech);
          const c06Counter = Math.max(
            1,
            Math.round(counterHit * (1 - c06Mods.playerOutputSuppressRatio))
          );
          const c06Res = applyV12C06BossDamage(
            monster,
            state.combat.monsterHp,
            c06Counter,
            state.combat.c06Mech
          );
          state.combat.monsterHp = c06Res.nextMonsterHp;
          for (const l of c06Res.logs) appendLog(state, 'combat', l.message, l.highlight);
        } else {
          applyNonPhasePlayerDamageWithC03(state, monster, counterHit, appendLog);
        }
        const label = kpBonus.hasDodgeCounter ? '鲲鹏极速反掠' : '身法掠影反击';
        appendLog(
          state,
          'combat',
          `你灵巧闪避 ${monster.name} 攻击并触发【${label}】，反击造成 ${formatCompactCn(counterHit)} 伤害！`,
          'jade'
        );
        if (state.combat.monsterHp <= 0) {
          result.killed = true;
          if (!snapshot?.deferLoot) handleMonsterDefeated(state, monster, rng, resolvedNow);
          return result;
        }
        if (
          (state.combat.c03Revival && state.combat.c03Revival.recondensingRemainingSec > 0) ||
          (state.combat.c04Mech && state.combat.c04Mech.recondensingRemainingSec > 0)
        ) {
          return result;
        }
      } else {
        appendLog(state, 'combat', `你身形微晃，灵巧闪避了 ${monster.name} 的反击！`);
      }
    } else if (
      hasDao &&
      hasDaoKeystone(stats, 'hybrid_body_agility_apex') &&
      rng() < DAO_KS.bodyAgilityNegateChance
    ) {
      appendLog(state, 'combat', `触发【灵体不灭】，完全化解了 ${monster.name} 的攻击！`, 'jade');
    } else {
      const resRatio = monster.element ? Math.min(0.45, stats.elementRes[monster.element] ?? 0) : 0;
      const rawIgnoreDef = Math.max(0, Math.min(0.95, effBossStats.ignoreDefRate));
      const ignoreDef = hasDao ? rawIgnoreDef * (1 - (stats.daoIgnoreEnemyPen ?? 0)) : rawIgnoreDef;
      const effectivePlayerDef = Math.max(
        0,
        stats.def * (1 - ignoreDef) * (1 - postHitMods.playerDefSuppressRatio)
      );
      const coffinAtkMods =
        state.combat.c06CopperCoffin && isV12C06CopperCoffinBossId(monster.id)
          ? getV12C06CopperCoffinRuntimeModifiers(monster, state.combat.c06CopperCoffin)
          : null;
      let effectiveMonsterAtk =
        postHitMods.xiandiAtkOverride ??
        effBossStats.atk *
          postHitMods.atkMult *
          c04Mods.atkMult *
          c05Mods.atkMult *
          (coffinAtkMods?.bossAtkMult ?? 1);
      if (monster.id === V12_C05_PLATEAU_ID && state.combat.bossPhaseState?.currentPhaseIndex === 2) {
        const nodes = state.volume12?.altarFinalBattle?.nodesRemaining;
        if (Array.isArray(nodes) && nodes[1] === false) effectiveMonsterAtk *= 0.85;
      }
      const defCoeff = monster.isV11WeirdEntity ? 0.72 : 0.65;
      const rawMonsterDmg = Math.max(1, effectiveMonsterAtk - effectivePlayerDef * defCoeff);
      const mitCap = hasDao && stats.dmgReduction > 0.55 ? Math.min(0.85, stats.dmgReduction + 0.23) : 0.78;
      const totalMitigation = Math.min(
        mitCap,
        resRatio + stats.dmgReduction + stats.waterAdaptBonus * 0.4
      );
      const v11DmgTakenMult = getV11CorruptionDamageTakenMult(state, monster, state.activity.mapId);
      const v12MechDef = evaluateV12CombatMechFactor(state, monster);
      let dmg = Math.max(
        1,
        Math.round(
          rawMonsterDmg *
            (1 - totalMitigation) *
            v11DmgTakenMult *
            v12MechDef.defenseTakenMult *
            (0.9 + rng() * 0.2)
        )
      );
      if (hasDao && hasDaoKeystone(stats, 'body_max_hit_cap_10pct')) {
        dmg = Math.min(dmg, Math.max(1, Math.round(stats.maxHp * DAO_KS.maxHitCapPct)));
      }
      const preHitPlayerHp = state.currentHp;
      state.currentHp = Math.max(0, state.currentHp - dmg);
      const actualHitPlayerDealt = preHitPlayerHp - state.currentHp;
      if (actualHitPlayerDealt > 0 && state.combat.c03Mech) {
        const effAtkRes = recordV12C03EffectiveBossAttack(
          monster,
          state.combat.monsterHp,
          state.combat.c03Mech,
          {
            actualPlayerHpDamage: actualHitPlayerDealt,
            wasSpecialAttack: specialSwing.wasSpecialAttack,
          }
        );
        for (const l of effAtkRes.logs) {
          appendLog(state, 'combat', l.message, l.highlight);
        }
      }
      if (actualHitPlayerDealt > 0 && state.combat.c04Mech) {
        const c04AtkRes = recordV12C04EffectiveBossAttack(
          state,
          monster,
          state.combat.monsterHp,
          state.combat.c04Mech,
          {
            actualPlayerHpDamage: actualHitPlayerDealt,
            wasSpecialAttack: c04SpecialSwing.wasSpecialAttack,
          }
        );
        for (const l of c04AtkRes.logs) {
          appendLog(state, 'combat', l.message, l.highlight);
        }
      }
      if (actualHitPlayerDealt > 0 && state.combat.c05Mech) {
        const c05AtkRes = recordV12C05EffectiveBossAttack(
          state,
          monster,
          state.combat.monsterHp,
          state.combat.c05Mech,
          {
            actualPlayerHpDamage: actualHitPlayerDealt,
            wasSpecialAttack: c05SpecialSwing.wasSpecialAttack,
          }
        );
        for (const l of c05AtkRes.logs) {
          appendLog(state, 'combat', l.message, l.highlight);
        }
      }

      const { next: nextDef } = addSkillXp(
        state.skills.defense,
        Math.max(2, Math.round((3 + monster.level * 0.5) * stats.skillXpMult))
      );
      state.skills.defense = nextDef;

      appendLog(state, 'combat', `${monster.name} 反击命中，你受到 ${formatCompactCn(dmg)} 点伤害。`);

      // 仙途道树：不灭金身受击反震 20% 最大气血（至多 4 倍攻击）
      if (hasDao && state.currentHp > 0 && hasDaoKeystone(stats, 'body_no_crit_30hp_reflect')) {
        const reflectDmg = Math.max(
          1,
          Math.round(
            applyV11HardMaxHitCap(
              Math.max(
                1,
                Math.round(Math.min(stats.maxHp * DAO_KS.bodyReflectPctMaxHp, stats.atk * DAO_KS.bodyReflectAtkCap))
              ),
              monster
            )
          )
        );
        if (isMultiPhase && state.combat.bossPhaseState) {
          const preNirvana = Boolean(state.combat.c03Mech?.phoenixNirvanaUsed);
          const plateauReflectDmg = scalePlayerDamageToTerminalBoss(state, monster, reflectDmg);
          const compressed = Math.max(
            1,
            Math.round(applyV11HardMaxHitCap(applyV11PhaseDamageCompression(plateauReflectDmg, monster), monster))
          );
          const rRes = applyDamageWithPhaseLocks(
            monster,
            state.combat.bossPhaseState,
            state.combat.monsterHp,
            compressed,
            { state, v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, monster) }
          );
          if (!preNirvana && state.combat.c03Mech?.phoenixNirvanaUsed) {
            appendLog(state, 'combat', `【不祥涅槃】${monster.name} 护盾耗尽瞬间触发涅槃恢复！`, 'cinnabar');
          }
          state.combat.monsterHp = rRes.nextMonsterHp;
          if (rRes.phaseCorruptionBurst > 0) {
            const burst = applyV11CorruptionBurst(state, rRes.phaseCorruptionBurst, `${monster.name}·换阶`);
            if (burst.triggeredCriticalRetreat) return result;
          }
        } else {
          applyNonPhasePlayerDamageWithC03(state, monster, reflectDmg, appendLog);
        }
        appendLog(
          state,
          'combat',
          `触发【不灭金身】，反震 ${monster.name} ${formatCompactCn(reflectDmg)} 点气血！`,
          'gold'
        );
        if (state.combat.monsterHp <= 0) {
          result.killed = true;
          if (!snapshot?.deferLoot) handleMonsterDefeated(state, monster, rng, resolvedNow);
          return result;
        }
        if (
          (state.combat.c03Revival && state.combat.c03Revival.recondensingRemainingSec > 0) ||
          (state.combat.c04Mech && state.combat.c04Mech.recondensingRemainingSec > 0)
        ) {
          return result;
        }
      }

      // Body style & counterDmg retaliation on taking hit
      if (state.currentHp > 0 && stats.counterDmg > 0) {
        const retal = Math.max(
          1,
          Math.round(
            applyV11HardMaxHitCap(
              Math.max(1, Math.round((stats.def * 0.9 + stats.atk * 0.35) * stats.counterDmg)),
              monster
            )
          )
        );
        if (isMultiPhase && state.combat.bossPhaseState) {
          const preNirvana = Boolean(state.combat.c03Mech?.phoenixNirvanaUsed);
          const plateauRetal = scalePlayerDamageToTerminalBoss(state, monster, retal);
          const compressedRetal = Math.max(
            1,
            Math.round(applyV11HardMaxHitCap(applyV11PhaseDamageCompression(plateauRetal, monster), monster))
          );
          const rRes = applyDamageWithPhaseLocks(
            monster,
            state.combat.bossPhaseState,
            state.combat.monsterHp,
            compressedRetal,
            { state, v12AncestorAttenuation: evaluateV12AncestorCounterAttenuation(state, monster) }
          );
          if (!preNirvana && state.combat.c03Mech?.phoenixNirvanaUsed) {
            appendLog(state, 'combat', `【不祥涅槃】${monster.name} 护盾耗尽瞬间触发涅槃恢复！`, 'cinnabar');
          }
          state.combat.monsterHp = rRes.nextMonsterHp;
          if (rRes.phaseCorruptionBurst > 0) {
            const burst = applyV11CorruptionBurst(state, rRes.phaseCorruptionBurst, `${monster.name}·换阶`);
            if (burst.triggeredCriticalRetreat) return result;
          }
        } else {
          applyNonPhasePlayerDamageWithC03(state, monster, retal, appendLog);
        }
        appendLog(
          state,
          'combat',
          `触发【金刚反震】，震伤 ${monster.name} ${formatCompactCn(retal)} 点气血！`,
          'gold'
        );
        if (state.combat.monsterHp <= 0) {
          result.killed = true;
          if (!snapshot?.deferLoot) handleMonsterDefeated(state, monster, rng, resolvedNow);
          return result;
        }
        if (
          (state.combat.c03Revival && state.combat.c03Revival.recondensingRemainingSec > 0) ||
          (state.combat.c04Mech && state.combat.c04Mech.recondensingRemainingSec > 0)
        ) {
          return result;
        }
      }

      // Try Auto-Heal (only while player is still alive; lethal 0 HP cannot resurrect)
      if (state.currentHp > 0) {
        tryAutoHeal(state, stats.maxHp, stats.maxQi);
      }

      // Defeat -> Safe Retreat (V12 Altar -> Pre-Battle Safe Return, V11 -> White-Jade Safe Hub, V1-V10 -> Novice Village)
      if (state.currentHp <= 0) {
        if (state.activity.mapId === VOLUME12_ALTAR_FINAL_MAP_ID && state.volume12?.altarFinalBattle?.active) {
          retreatAltarFinalBattle(state);
          state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.35));
          return result;
        }
        const retreatTarget = resolveCombatDefeatRetreatTarget(state, state.activity.mapId);
        state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.35));
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.combat.bossPhaseState = undefined;
        clearV12C03CombatRuntime(state);
        clearV12C04CombatRuntime(state);
        clearV12C05CombatRuntime(state);
        clearV12C06CombatRuntime(state);
        state.combat.daoRuntime = undefined;
        if (retreatTarget.isV11SafeHub && !state.unlockedMaps.includes(retreatTarget.mapId)) {
          state.unlockedMaps.push(retreatTarget.mapId);
        }
        state.currentMapId = retreatTarget.mapId;
        appendLog(
          state,
          'combat',
          `你不敌 ${monster.name} 重伤败退，已自动撤回【${retreatTarget.mapName}】休整！请强化装备或补充回血丹药后再战。`,
          'cinnabar'
        );
      }
    }
  }

  return result;
}

/** Replay only on a private draft. Offline batches use the same 100 ms event order
 * as the live tick, including skill costs, counters, phase locks and potion checks. */
export function simulatePeriodicEncounter(state: GameState, monster: MonsterDefinition,
  stats: DerivedStats, seconds: number, now: number, rng: () => number, mode: 'online' | 'offline') {
  const s = structuredClone(state);
  const needsPhase = isMultiPhaseMonster(monster);
  const live = s.activity.type === 'combat' && s.combat.activeMonsterId === monster.id &&
    (!needsPhase || s.combat.bossPhaseState?.monsterId === monster.id) && s.combat.monsterHp > 0;
  if (!live) {
    s.activity = { type: 'combat', mapId: monster.mapId, monsterId: monster.id, targetTier: monster.tier, autoContinue: false };
    Object.assign(s.combat, {
      activeMonsterId: monster.id,
      monsterHp: monster.hp,
      monsterMaxHp: monster.hp,
      respawnTimer: 0,
      playerAttackTimer: 0,
      monsterAttackTimer: 0,
      bossPhaseState: needsPhase ? initBossPhaseRuntimeState(monster) : undefined,
      c03Revival: initV12C03RevivalState(s, monster),
      c03Mech: initV12C03MechState(s, monster),
      c04Mech: initV12C04MechState(s, monster),
      c05Mech: initV12C05MechState(s, monster),
    });
  }
  const deferLoot = mode === 'offline';
  const snapshot = { monster, stats, deferLoot, isOfflineCombat: deferLoot };
  const count = () => s.inventory.reduce((n, item) => n + item.quantity, 0);
  const before = count();
  let minHp = s.currentHp, elapsedSec = 0, won = false, defeated = false;
  const c03MechRef = s.combat.c03Mech;
  const c03RevivalRef = s.combat.c03Revival;
  const c04MechRef = s.combat.c04Mech;
  const c05MechRef = s.combat.c05Mech;
  const runtime = s.combat.bossPhaseState;
  const limit = Number.isFinite(seconds) ? Math.min(seconds, 1800) : 0;
  const batch = deferLoot ? 5 : 1;
  for (let i = 0; i < Math.ceil(limit * 10); i += batch) {
    for (let j = i; j < Math.min(i + batch, Math.ceil(limit * 10)); j++) {
      const dt = Math.min(0.1, limit - j / 10);
      elapsedSec = Math.min(limit, (j + 1) / 10);
      const tickRes = combatFrame(s, dt, rng, now, snapshot);
      won = tickRes.killed;
      defeated = !won && (s.activity.type !== 'combat' || s.currentHp <= 0);
      // Kill settlement recalculates the persistent panel. Sample combat HP before that clamp.
      if (!won) minHp = Math.min(minHp, defeated ? 0 : s.currentHp);
      if (won || defeated) break;
    }
    if (won || defeated) break;
  }
  const healingItemsConsumed = deferLoot ? before - count() : state.inventory.reduce((n, item) =>
    n + Math.max(0, item.quantity - (s.inventory.find(x => x.uid === item.uid)?.quantity ?? 0)), 0);
  const mech = s.combat.c03Mech ?? c03MechRef;
  const finalRevival = s.combat.c03Revival ?? c03RevivalRef;
  const c04Mech = s.combat.c04Mech ?? c04MechRef;
  const c05Mech = s.combat.c05Mech ?? c05MechRef;
  const finalRuntime = s.combat.bossPhaseState ?? runtime;
  const c03PhasesTriggered = mech
    ? mech.trueDragonBerserkTriggered
      ? 3
      : mech.trueDragonShieldTriggered ||
          mech.godStoneShieldTriggered ||
          mech.qilinPhase2Entered ||
          mech.thunderPhase2Entered ||
          mech.nineLeafPhase2Entered
        ? 2
        : 1
    : c04Mech
      ? c04Mech.revivesUsed > 0 || c04Mech.reversalTriggered
        ? 2
        : 1
      : 1;
  return { hp: Math.max(1, s.currentHp), qi: s.currentQi, inventory: s.inventory, won, retreatedByHp: !won, retreatedByCorruption: false, elapsedSec, healingItemsConsumed,
    phasesTriggered: finalRuntime ? finalRuntime.triggeredPhaseIndices.length : c03PhasesTriggered,
    totals: finalRuntime?.channelTotals,
    c03Mech: mech,
    c03Revival: finalRevival,
    c04Mech,
    c05Mech,
    v12CorruptionAfter: s.volume12?.v12Corruption,
    minHp, remaining: s.combat.monsterHp, killDelta: (s.codex.monsters[monster.id] ?? 0)
      - (state.codex.monsters[monster.id] ?? 0) };
}

function handleMonsterDefeated(
  state: GameState,
  monster: MonsterDefinition,
  rng: () => number,
  now?: number
): void {
  const resolvedNow = resolveCombatNow(state, now);
  if (resolvedNow === null) {
    return;
  }
  const writeGate = checkGlobalSaveWriteAccess(state, resolvedNow, '结算击杀收益');
  if (!writeGate.allowed) {
    return;
  }
  if (
    state.activity.type !== 'combat' ||
    state.combat.respawnTimer > 0 ||
    state.combat.activeMonsterId !== monster.id
  ) {
    return;
  }
  if (
    monster.id === 'v12_boss_plateau_consciousness' &&
    (!isModEnabled(state, 'perfect_zhetian') ||
      state.activity.mapId !== VOLUME12_ALTAR_FINAL_MAP_ID ||
      state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID ||
      !state.volume12?.altarFinalBattle?.active ||
      !evaluateV12ShatterOriginReadiness(state).readyForFinalBoss)
  ) {
    state.activity = { type: 'idle' };
    state.combat.activeMonsterId = null;
    state.combat.bossPhaseState = undefined;
    clearV12C03CombatRuntime(state);
    clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
    state.combat.daoRuntime = undefined;
    return;
  }
  const copper = Math.floor(
    monster.copperReward[0] + rng() * (monster.copperReward[1] - monster.copperReward[0] + 1)
  );
  state.copper += copper;
  state.cultivationXp += monster.cultivationReward;
  state.statsTracker.totalKills += 1;
  state.combat.sessionKills += 1;
  state.combat.sessionXp += monster.xpReward;
  state.combat.sessionCopper += copper;
  if (!monster.excludeFromTrueBodyCodex) {
    state.codex.monsters[monster.id] = (state.codex.monsters[monster.id] ?? 0) + 1;
  }

  const wasFirstBossDefeat = monster.tier === 'boss' && !state.defeatedBosses.includes(monster.id);
  if (wasFirstBossDefeat) {
    state.defeatedBosses.push(monster.id);
    appendLog(state, 'realm', `首胜首领【${monster.name}】！破境试炼记录已铭刻。`, 'gold');
  }

  recordBossCategoryKill(state, monster, 1);

  const isCopperCoffinKill = isV12C06CopperCoffinBossId(monster.id);
  const copperCoffinTierForVictory: Volume12C06CopperCoffinTier =
    state.combat.c06CopperCoffin?.tier ??
    (state.activity.type === 'combat' ? state.activity.copperCoffinTier : undefined) ??
    1;

  const effRespawnSec = getEffectiveRespawnSec(monster);
  if (effRespawnSec > 0 && !isCopperCoffinKill) {
    if (!state.bossRespawns) state.bossRespawns = {};
    state.bossRespawns[monster.id] = resolvedNow + effRespawnSec * 1000;
  }

  let spiritStoneDrop = 0;
  if (monster.spiritStoneChance && rng() < monster.spiritStoneChance) {
    spiritStoneDrop = monster.tier === 'boss' ? 3 : 1;
    state.spiritRoot.spiritStones += spiritStoneDrop;
  }

  // Pet drop bonus
  let dropRateBonus = 1.0;
  if (state.pets.activePetId && state.pets.owned[state.pets.activePetId]) {
    const petDef = PETS[state.pets.activePetId];
    if (petDef) dropRateBonus += petDef.baseBonuses.dropRatePct;
  }

  const droppedLabels: string[] = [];
  for (const d of monster.drops) {
    const rollRes = rollDropWithPity(state, monster, d, dropRateBonus, rng);
    if (rollRes.dropped) {
      const qty = Math.floor(d.minQty + rng() * (d.maxQty - d.minQty + 1));
      const itemDef = getDisplayItem(state, d.itemId);
      if (!itemDef) continue;

      if (
        state.settings.autoSellCommon &&
        itemDef.category === 'equipment' &&
        itemDef.rarity === 'common'
      ) {
        state.copper += itemDef.sellPrice * qty;
        droppedLabels.push(`${itemDef.name}(自动售出+${itemDef.sellPrice}铜)`);
        continue;
      }

      const added = addItemToInventory(state, d.itemId, qty, {
        upgradeChance: monster.tier === 'boss' ? 0.35 : monster.tier === 'elite' ? 0.2 : 0.08,
        rng,
      });
      const rName = added && itemDef.category === 'equipment' ? `[${RARITY_META[added.rarity].name}]` : '';
      const pityTag = rollRes.pityTriggered ? '(保底)' : '';
      droppedLabels.push(`${rName}${itemDef.name}×${qty}${pityTag}`);
      if (
        state.settings.rareDropAlert &&
        added &&
        ['rare', 'epic', 'legendary', 'artifact', 'immortal', 'primordial'].includes(added.rarity)
      ) {
        appendLog(state, 'loot', `稀有掉落！获得 ${rName}${itemDef.name}${pityTag}！`, 'rare');
      }
    }
  }

  if (isModEnabled(state, 'perfect_zhetian') && !isCopperCoffinKill) {
    const bossCategory = resolveBossCategory(monster);
    const marrowId = bossCategory ? BOSS_CATEGORY_TO_MARROW_ID[bossCategory] : undefined;
    if (marrowId && ITEMS[marrowId]) {
      addItemToInventory(state, marrowId, 1);
      const marrowDef = getDisplayItem(state, marrowId) ?? ITEMS[marrowId];
      droppedLabels.push(`${marrowDef.name}×1(必掉)`);
    }
  }

  // Special Boss rare talent drops (reduced 50x per Stage 7 rarity discipline)
  if (monster.talentDrops && monster.talentDrops.length > 0) {
    for (const td of monster.talentDrops) {
      const tDef = TALENTS[td.talentId];
      if (!tDef) continue;
      if (tDef.modId && !isModEnabled(state, tDef.modId)) continue;
      const effChance = Math.min(1, (td.chance / 50) * dropRateBonus);
      if (rng() < effChance) {
        const granted = grantTalentFromDrop(state, td.talentId);
        if (granted.granted) {
          appendLog(state, 'realm', `逆天机缘！击败【${monster.name}】领悟绝世神通：${granted.message ?? td.talentId}`, 'rare');
        }
      }
    }
  }

  // Advance passive talent comprehension from combat kills
  const talentUps = advanceTalentsComprehensionOnKill(
    state,
    monster.tier === 'boss' || monster.tier === 'elite'
  );
  for (const msg of talentUps) {
    appendLog(state, 'realm', msg, 'rare');
  }

  grantPlayerXp(state, monster.xpReward);
  grantActivePetXpFromKill(state, monster, monster.xpReward, 1);

  const lootSummary = droppedLabels.length > 0 ? `，掉落：${droppedLabels.join('、')}` : '';
  const stoneStr = spiritStoneDrop > 0 ? `、灵石 +${spiritStoneDrop}` : '';
  appendLog(
    state,
    'loot',
    `击败 ${monster.name}！经验 +${formatCompactCn(monster.xpReward)}、修为 +${formatCompactCn(monster.cultivationReward)}、铜钱 +${formatCompactCn(copper)}${stoneStr}${lootSummary}`,
    monster.tier === 'boss' || monster.tier === 'treasure' ? 'gold' : undefined
  );

  state.combat.bossPhaseState = undefined;
  clearV12C03CombatRuntime(state);
  clearV12C04CombatRuntime(state);
    clearV12C05CombatRuntime(state);
  clearV12C06CombatRuntime(state);
  if (isCopperCoffinKill) {
    const coffinVictory = settleV12C06CopperCoffinVictory(state, {
      tier: copperCoffinTierForVictory,
      now: resolvedNow,
    });
    if (coffinVictory.message) {
      appendLog(
        state,
        'realm',
        coffinVictory.message,
        coffinVictory.ok ? (coffinVictory.isFirstClear ? 'gold' : 'jade') : 'cinnabar'
      );
    }
  } else if (monster.isV12C06Entity || isV12C06EntityId(monster.id)) {
    const c06Victory = settleV12C06CombatVictory(state, {
      monsterId: monster.id,
      now: resolvedNow,
      rng,
    });
    if (c06Victory.message) {
      appendLog(
        state,
        'realm',
        c06Victory.message,
        c06Victory.isFirstBossClear ? 'gold' : 'jade'
      );
    }
  }
  if (monster.onDefeatPlotFlags && monster.onDefeatPlotFlags.length > 0) {
    for (const fl of monster.onDefeatPlotFlags) {
      grantPlotFlag(state, fl);
    }
  }
  if (monster.isV11WeirdEntity) {
    recordV11CombatVictory(state, monster.id, 1);
  }
  if (monster.isV12PlateauEntity) {
    const defeatNow = resolvedNow;
    const c05VictoryEventId = `v12_kill_online_${monster.id}_${defeatNow}_${state.statsTracker.totalKills}`;
    recordV12CombatVictory(state, monster.id, defeatNow, {
      victoryEventId: c05VictoryEventId,
      victorySource: 'online_combat',
    });
    if (
      isV12C05CombatMechMonster(monster.id) ||
      monster.id === 'v12_mob_altar_zealot_emperor' ||
      monster.id === V12_C05_PLATEAU_ID
    ) {
      const c05Rewards = settleV12C05CombatVictoryRewards(state, monster, {
        now: defeatNow,
        wasFirstDefeat: wasFirstBossDefeat,
        eventId: c05VictoryEventId,
        source: 'online_combat',
      });
      for (const l of c05Rewards.logs) appendLog(state, 'realm', l, 'gold');
    }
    syncV12C04CollectionTitles(state, defeatNow);
  }
  notifyQuestEvent(state, { type: 'kill', monsterId: monster.id, mapId: monster.mapId });
  recordCharacterSideQuestKill(state, monster.id, monster.mapId);
  if (isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
    const tfEvents = syncTenFiendsProgress(state);
    for (const ev of tfEvents) appendLog(state, 'realm', ev, 'rare');
  }
  syncUnlockedMaps(state);
  checkAndGrantPets(state);
  checkAndGrantAchievements(state);

  // Decide whether to continue grinding
  if (state.activity.type === 'combat' && state.activity.autoContinue) {
    const isSelectedTimedTarget =
      monster.respawnSec &&
      monster.respawnSec >= 60 &&
      (state.activity.monsterId === monster.id || MAPS[monster.mapId]?.isEndgameBossMap);
    if (isSelectedTimedTarget) {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      appendLog(
        state,
        'combat',
        `【${monster.name}】已伏诛，进入重生冷却（${formatRespawnShort(monster.respawnSec!)}），已自动结束本轮讨伐。`,
        'gold'
      );
    } else {
      state.combat.respawnTimer = 0.8;
    }
  } else {
    state.activity = { type: 'idle' };
    state.combat.activeMonsterId = null;
  }
}
