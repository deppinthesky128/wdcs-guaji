import {
  COMBAT_STYLES,
  createDefaultAutoCombatStrategy,
  createDefaultCombatPresets,
} from '../data/combatStylesData';
import { ITEMS } from '../data/items';
import { TECHNIQUES } from '../data/techniques';
import {
  AutoCombatStrategy,
  CombatBuildPreset,
  CombatBuildState,
  CombatStyleId,
  DerivedStats,
  GameState,
  MonsterDefinition,
  SkillRuleEntry,
} from '../types';
import { countItemInInventory, removeItemFromInventory } from './inventorySystem';
import { isModEnabled, isTechniqueActive } from './modSystem';
import { getUnlockedTechniqueSlots } from './statsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export function createInitialCombatBuildState(): CombatBuildState {
  return {
    activeStyleId: 'sword',
    strategy: createDefaultAutoCombatStrategy(),
    presets: createDefaultCombatPresets(),
    activePresetId: null,
    activeBuffs: [],
    unlockedTitles: [],
    activeTitle: null,
  };
}

export function ensureCombatBuildState(state: GameState): CombatBuildState {
  if (!state.combatBuild) {
    state.combatBuild = createInitialCombatBuildState();
  }
  const cb = state.combatBuild;
  if (!COMBAT_STYLES[cb.activeStyleId]) {
    cb.activeStyleId = 'sword';
  }
  if (!cb.strategy) {
    cb.strategy = createDefaultAutoCombatStrategy();
  } else {
    const def = createDefaultAutoCombatStrategy();
    cb.strategy = {
      ...def,
      ...cb.strategy,
      skillOrder: Array.isArray(cb.strategy.skillOrder) ? cb.strategy.skillOrder : [],
    };
  }
  if (!Array.isArray(cb.presets) || cb.presets.length === 0) {
    cb.presets = createDefaultCombatPresets();
  }
  if (!Array.isArray(cb.activeBuffs)) cb.activeBuffs = [];
  if (!Array.isArray(cb.unlockedTitles)) cb.unlockedTitles = [];
  return cb;
}

export function getActiveSkillsForStrategy(state: GameState): SkillRuleEntry[] {
  const cb = ensureCombatBuildState(state);
  const modOn = isModEnabled(state, 'perfect_zhetian');
  const equippedActiveIds = Object.values(state.techniques)
    .filter((tp) => {
      if (!tp.equipped) return false;
      const def = TECHNIQUES[tp.id];
      if (!def || !def.activeSkill) return false;
      if (def.modId && !modOn) return false;
      return true;
    })
    .map((tp) => tp.id);

  const existing = cb.strategy.skillOrder.filter((r) => equippedActiveIds.includes(r.techniqueId));
  const existingSet = new Set(existing.map((r) => r.techniqueId));

  for (const techId of equippedActiveIds) {
    if (!existingSet.has(techId)) {
      existing.push({
        techniqueId: techId,
        enabled: true,
        condition: 'always',
      });
    }
  }
  return existing;
}

export function setActiveCombatStyle(
  state: GameState,
  styleId: CombatStyleId,
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '切换战斗流派');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const def = COMBAT_STYLES[styleId];
  if (!def) return { ok: false, message: '未知的战斗流派' };
  const cb = ensureCombatBuildState(state);
  cb.activeStyleId = styleId;
  cb.activePresetId = null;
  return { ok: true, message: `已切换至【${def.name}】（${def.subtitle}）` };
}

export function updateAutoCombatStrategy(
  state: GameState,
  patch: Partial<AutoCombatStrategy>,
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '修改自动战斗策略');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const cb = ensureCombatBuildState(state);
  const next: AutoCombatStrategy = {
    ...cb.strategy,
    ...patch,
  };
  next.healThreshold = Math.max(0.2, Math.min(0.85, Number(next.healThreshold) || 0.5));
  next.stopSkillBelowQiPct = Math.max(0, Math.min(0.6, Number(next.stopSkillBelowQiPct) || 0));
  cb.strategy = next;
  // Sync legacy autoEatThreshold so offline/combat stay coherent
  state.settings.autoEatThreshold = next.healThreshold;
  return { ok: true, message: '已更新自动战斗策略' };
}

export function reorderSkillRule(
  state: GameState,
  techniqueId: string,
  direction: 'up' | 'down',
): boolean {
  if (!checkGlobalStateMutationAllowed(state, '调整技能顺序').allowed) {
    return false;
  }
  const cb = ensureCombatBuildState(state);
  const list = getActiveSkillsForStrategy(state);
  const idx = list.findIndex((r) => r.techniqueId === techniqueId);
  if (idx < 0) return false;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= list.length) return false;
  const copy = [...list];
  const temp = copy[idx];
  copy[idx] = copy[swapIdx];
  copy[swapIdx] = temp;
  cb.strategy.skillOrder = copy;
  return true;
}

export function updateSkillRule(
  state: GameState,
  techniqueId: string,
  patch: Partial<Pick<SkillRuleEntry, 'enabled' | 'condition'>>,
): boolean {
  if (!checkGlobalStateMutationAllowed(state, '修改技能策略').allowed) {
    return false;
  }
  const cb = ensureCombatBuildState(state);
  const list = getActiveSkillsForStrategy(state);
  const next = list.map((r) =>
    r.techniqueId === techniqueId ? { ...r, ...patch } : r,
  );
  cb.strategy.skillOrder = next;
  return true;
}

export function saveCombatPreset(
  state: GameState,
  name: string,
  overwriteId?: string,
): { ok: boolean; preset?: CombatBuildPreset; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '保存战斗方案');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const cb = ensureCombatBuildState(state);
  const cleanName = name.trim() || `${COMBAT_STYLES[cb.activeStyleId].name}方案`;
  const equippedTechs = Object.values(state.techniques)
    .filter((t) => t.equipped && isTechniqueActive(state, t.id))
    .map((t) => t.id);

  const preset: CombatBuildPreset = {
    id: overwriteId || `preset_custom_${Date.now().toString(36)}`,
    name: cleanName.slice(0, 18),
    styleId: cb.activeStyleId,
    weaponItemId: state.equipment.weapon?.itemId,
    equippedTechniqueIds: equippedTechs,
    strategy: {
      ...cb.strategy,
      skillOrder: getActiveSkillsForStrategy(state).map((r) => ({ ...r })),
    },
  };

  const existingIdx = cb.presets.findIndex((p) => p.id === preset.id);
  if (existingIdx >= 0) {
    cb.presets[existingIdx] = preset;
  } else {
    if (cb.presets.length >= 12) {
      return { ok: false, message: '最多保存 12 套战斗方案，请先删除旧方案' };
    }
    cb.presets.push(preset);
  }
  cb.activePresetId = preset.id;
  return { ok: true, preset, message: `已保存战斗流派方案【${preset.name}】` };
}

export function applyCombatPreset(
  state: GameState,
  presetId: string,
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '应用战斗方案');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const cb = ensureCombatBuildState(state);
  const preset = cb.presets.find((p) => p.id === presetId);
  if (!preset) return { ok: false, message: '未找到指定战斗方案' };

  cb.activeStyleId = preset.styleId;
  cb.activePresetId = preset.id;
  cb.strategy = {
    ...createDefaultAutoCombatStrategy(),
    ...preset.strategy,
    skillOrder: (preset.strategy.skillOrder ?? []).map((r) => ({ ...r })),
  };
  state.settings.autoEatThreshold = cb.strategy.healThreshold;

  // Equip preset weapon if present in inventory, allowed by realm/mod, and not already equipped
  if (preset.weaponItemId && state.equipment.weapon?.itemId !== preset.weaponItemId) {
    const weaponDef = ITEMS[preset.weaponItemId];
    const weaponAllowed =
      weaponDef &&
      weaponDef.slot === 'weapon' &&
      (!weaponDef.modId || isModEnabled(state, weaponDef.modId)) &&
      (weaponDef.reqRealmIndex ?? 0) <= state.realmIndex;
    if (weaponAllowed) {
      const idx = state.inventory.findIndex((it) => it.itemId === preset.weaponItemId);
      if (idx >= 0) {
        const nextWeapon = state.inventory.splice(idx, 1)[0];
        if (state.equipment.weapon) {
          state.inventory.push(state.equipment.weapon);
        }
        state.equipment.weapon = nextWeapon;
      }
    }
  }

  // Equip unlocked & active preset techniques (respecting realm-unlocked slot count)
  const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
  const unlockedTarget = preset.equippedTechniqueIds.filter(
    (id) => !!state.techniques[id] && isTechniqueActive(state, id)
  );
  if (unlockedTarget.length > 0) {
    for (const tp of Object.values(state.techniques)) {
      if (isTechniqueActive(state, tp.id)) {
        tp.equipped = false;
      }
    }
    for (const id of unlockedTarget.slice(0, maxSlots)) {
      if (state.techniques[id]) {
        state.techniques[id].equipped = true;
      }
    }
  }

  return {
    ok: true,
    message: `已切换至战斗方案【${preset.name}】（${COMBAT_STYLES[preset.styleId].name}）`,
  };
}

export function deleteCombatPreset(
  state: GameState,
  presetId: string,
): { ok: boolean; message: string } {
  const cb = ensureCombatBuildState(state);
  const idx = cb.presets.findIndex((p) => p.id === presetId);
  if (idx < 0) return { ok: false, message: '未找到要删除的方案' };
  const removed = cb.presets.splice(idx, 1)[0];
  if (cb.activePresetId === presetId) cb.activePresetId = null;
  return { ok: true, message: `已删除方案【${removed.name}】` };
}

export function tickCombatBuffs(state: GameState, dt: number): void {
  const cb = ensureCombatBuildState(state);
  if (cb.activeBuffs.length === 0) return;
  cb.activeBuffs = cb.activeBuffs
    .map((b) => ({ ...b, remainingSec: b.remainingSec - dt }))
    .filter((b) => b.remainingSec > 0);
}

/**
 * Automatically consumes a combat buff pill (e.g. 北海增攻灵丹 / 沧溟护体丹 / 鲲鹏疾风散)
 * when strategy.autoUseBuffPills is enabled and no matching buff is currently active.
 */
export function tryAutoConsumeBuffPill(
  state: GameState,
  targetTier: MonsterDefinition['tier'],
): string | null {
  const cb = ensureCombatBuildState(state);
  if (!cb.strategy.autoUseBuffPills) return null;
  // Save pills for elite/boss or when none active
  const preferredOrder =
    cb.activeStyleId === 'agility'
      ? ['pill_kunpeng_gale', 'pill_sword_focus', 'pill_iron_skin']
      : cb.activeStyleId === 'body'
        ? ['pill_iron_skin', 'pill_sword_focus', 'pill_kunpeng_gale']
        : ['pill_sword_focus', 'pill_kunpeng_gale', 'pill_iron_skin'];

  // On normal mobs only pop buff if player already has plenty (>= 3)
  const minKeep = targetTier === 'boss' || targetTier === 'elite' ? 1 : 3;

  for (const itemId of preferredOrder) {
    const def = ITEMS[itemId];
    const buffSpec = def?.consumeEffect?.combatBuff;
    if (!buffSpec) continue;
    if (cb.activeBuffs.some((b) => b.id === buffSpec.id)) continue;
    if (countItemInInventory(state, itemId) >= minKeep) {
      removeItemFromInventory(state, itemId, 1);
      cb.activeBuffs.push({
        id: buffSpec.id,
        name: buffSpec.name,
        remainingSec: buffSpec.durationSec,
        atkPct: buffSpec.atkPct,
        defPct: buffSpec.defPct,
        critRate: buffSpec.critRate,
        dodgeRate: buffSpec.dodgeRate,
        elementDmgPct: buffSpec.elementDmgPct,
      });
      return `自动服下【${def.name}】，触发 ${buffSpec.name}（${buffSpec.durationSec}秒）！`;
    }
  }
  return null;
}

/**
 * Selects the highest-priority active skill eligible to cast based on:
 * - autoCastSkills setting
 * - stopSkillBelowQiPct floor
 * - custom skillOrder & enabled flag
 * - per-skill cast condition (always / boss_or_elite / enemy_low_hp / player_low_hp / qi_above_50)
 * - cooldown & Qi cost
 */
export function selectAutoCombatSkill(
  state: GameState,
  stats: DerivedStats,
  monster: MonsterDefinition,
): string | null {
  if (!state.settings.autoCastSkills) return null;
  const cb = ensureCombatBuildState(state);
  const qiRatio = stats.maxQi > 0 ? state.currentQi / stats.maxQi : 0;
  if (qiRatio < cb.strategy.stopSkillBelowQiPct) return null;

  const hpRatio = stats.maxHp > 0 ? state.currentHp / stats.maxHp : 1;
  const enemyHpRatio =
    state.combat.monsterMaxHp > 0
      ? state.combat.monsterHp / state.combat.monsterMaxHp
      : 1;

  const rules = getActiveSkillsForStrategy(state);
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const def = TECHNIQUES[rule.techniqueId];
    if (!def || !def.activeSkill) continue;
    const cd = state.combat.skillCooldowns[rule.techniqueId] ?? 0;
    if (cd > 0) continue;
    if (state.currentQi < def.activeSkill.qiCost) continue;

    // Evaluate condition
    let ok = true;
    switch (rule.condition) {
      case 'always':
        ok = true;
        break;
      case 'boss_or_elite':
        ok = monster.tier === 'boss' || monster.tier === 'elite';
        break;
      case 'enemy_low_hp':
        ok = enemyHpRatio <= 0.35;
        break;
      case 'player_low_hp':
        ok = hpRatio <= 0.6;
        break;
      case 'qi_above_50':
        ok = qiRatio >= 0.5;
        break;
    }
    if (ok) return rule.techniqueId;
  }

  return null;
}

/**
 * Picks a target monster from a map list honoring targetPriority & autoChallengeBoss.
 */
export function pickStrategyTargetMonster(
  state: GameState,
  mapMonsters: MonsterDefinition[],
  rng: () => number = Math.random,
): MonsterDefinition | null {
  if (mapMonsters.length === 0) return null;
  const cb = ensureCombatBuildState(state);
  const bosses = mapMonsters.filter((m) => m.tier === 'boss');
  const elites = mapMonsters.filter((m) => m.tier === 'elite');
  const normals = mapMonsters.filter((m) => m.tier === 'normal');
  const treasures = mapMonsters.filter((m) => m.tier === 'treasure');

  if (treasures.length > 0 && rng() < 0.06) {
    return treasures[Math.floor(rng() * treasures.length)];
  }

  const priority = cb.strategy.targetPriority;
  if ((priority === 'boss_first' || cb.strategy.autoChallengeBoss) && bosses.length > 0) {
    if (priority === 'boss_first' || rng() < 0.35) {
      return bosses[Math.floor(rng() * bosses.length)];
    }
  }
  if (priority === 'elite_first' && elites.length > 0) {
    return elites[Math.floor(rng() * elites.length)];
  }
  if (normals.length > 0) {
    if (elites.length > 0 && rng() < 0.22) {
      return elites[Math.floor(rng() * elites.length)];
    }
    return normals[Math.floor(rng() * normals.length)];
  }
  if (elites.length > 0) return elites[Math.floor(rng() * elites.length)];
  return mapMonsters[Math.floor(rng() * mapMonsters.length)];
}
