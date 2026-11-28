import { ITEMS, RARITY_META } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { ELEMENT_LABELS } from '../data/realms';
import { PETS, TECHNIQUES } from '../data/techniques';
import { formatCompactCn } from '../format';
import { GameState, MonsterDefinition, MonsterTier } from '../types';
import { syncAllWorldLore } from './characterAppearanceSystem';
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
import {
  appendLog,
  checkAndGrantAchievements,
  checkAndGrantPets,
  grantPlayerXp,
  notifyQuestEvent,
  syncUnlockedMaps,
} from './questSystem';
import { addSkillXp, getWeaponSkillId } from './skillSystem';
import { computeDerivedStats } from './statsSystem';
import { getKunpengActiveBonuses, syncTenFiendsProgress } from './tenFiendsSystem';

export function startCombatActivity(
  state: GameState,
  mapId: string,
  monsterId: string,
  autoContinue = true
): { ok: boolean; reason?: string } {
  const map = MAPS[mapId];
  const monster = MONSTERS[monsterId];
  if (!map || !monster) return { ok: false, reason: '目标区域或怪物不存在。' };
  if ((map.modId && !isModEnabled(state, map.modId)) || (monster.modId && !isModEnabled(state, monster.modId))) {
    return { ok: false, reason: '该区域或敌人属于未启用的 Mod 扩展包。' };
  }
  if (!state.unlockedMaps.includes(mapId)) {
    return { ok: false, reason: '尚未解锁该冒险地图。' };
  }

  state.currentMapId = mapId;
  state.activity = {
    type: 'combat',
    mapId,
    monsterId,
    targetTier: monster.tier,
    autoContinue,
  };
  state.combat.activeMonsterId = monster.id;
  state.combat.monsterHp = monster.hp;
  state.combat.monsterMaxHp = monster.hp;
  state.combat.playerAttackTimer = 0;
  state.combat.monsterAttackTimer = 0;
  state.combat.respawnTimer = 0;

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

function tryAutoHeal(state: GameState, maxHp: number, maxQi: number): boolean {
  const threshold = state.combatBuild?.strategy?.healThreshold ?? state.settings.autoEatThreshold;
  if (state.currentHp / maxHp > threshold) return false;

  const preferred = state.settings.autoPotionItemId;
  let candidate =
    preferred && preferred !== 'auto'
      ? state.inventory.find((i) => i.itemId === preferred && i.quantity > 0)
      : undefined;

  if (!candidate) {
    // Pick best healing food/potion available
    const healables = state.inventory
      .filter((i) => (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0 && i.quantity > 0)
      .sort(
        (a, b) =>
          (ITEMS[b.itemId]?.consumeEffect?.healHp ?? 0) -
          (ITEMS[a.itemId]?.consumeEffect?.healHp ?? 0)
      );
    candidate = healables[0];
  }

  if (!candidate) return false;
  const def = ITEMS[candidate.itemId];
  const eff = def?.consumeEffect;
  if (!def || !eff) return false;

  removeItemFromInventory(state, def.id, 1);
  if (eff.healHp) state.currentHp = Math.min(maxHp, state.currentHp + eff.healHp);
  if (eff.healQi) state.currentQi = Math.min(maxQi, state.currentQi + eff.healQi);
  appendLog(state, 'combat', `自动服用【${def.name}】，气血恢复 +${eff.healHp ?? 0}。`, 'jade');
  return true;
}

function pickNextMonsterInMap(
  state: GameState,
  mapId: string,
  baseMonsterId: string,
  tier: MonsterTier,
  rng: () => number
): MonsterDefinition {
  const cb = ensureCombatBuildState(state);
  if (cb.strategy.targetPriority !== 'normal_first' || cb.strategy.autoChallengeBoss) {
    const visible = getVisibleMonsters(state, mapId);
    const picked = pickStrategyTargetMonster(state, visible, rng);
    if (picked) return picked;
  }
  // Chance to encounter treasure monster while auto-grinding normal mobs
  if (tier === 'normal' && rng() < 0.05) {
    const treasure = Object.values(MONSTERS).find(
      (m) => m.mapId === mapId && m.tier === 'treasure' && (!m.modId || isModEnabled(state, m.modId))
    );
    if (treasure) return treasure;
  }
  return MONSTERS[baseMonsterId] ?? Object.values(MONSTERS)[0];
}

export function tickCombat(
  state: GameState,
  dt: number,
  rng: () => number = Math.random
): { playerHit: boolean; monsterHit: boolean; killed: boolean } {
  const result = { playerHit: false, monsterHit: false, killed: false };
  if (state.activity.type !== 'combat') return result;

  tickCombatBuffs(state, dt);
  const stats = computeDerivedStats(state);

  // Tick skill cooldowns
  for (const key of Object.keys(state.combat.skillCooldowns)) {
    state.combat.skillCooldowns[key] = Math.max(0, state.combat.skillCooldowns[key] - dt);
  }

  // Passive Qi regen in battle (includes Five Elements & gear qiRegen)
  state.currentQi = Math.min(stats.maxQi, state.currentQi + stats.qiRegen * dt);

  // Waiting for respawn
  if (state.combat.respawnTimer > 0) {
    state.combat.respawnTimer -= dt;
    if (state.combat.respawnTimer <= 0) {
      const nextMob = pickNextMonsterInMap(
        state,
        state.activity.mapId,
        state.activity.monsterId,
        state.activity.targetTier,
        rng
      );
      state.combat.activeMonsterId = nextMob.id;
      state.combat.monsterHp = nextMob.hp;
      state.combat.monsterMaxHp = nextMob.hp;
      state.combat.playerAttackTimer = 0;
      state.combat.monsterAttackTimer = 0;
      state.combat.lastDamageText = '';
      if (nextMob.tier === 'treasure') {
        appendLog(state, 'combat', `奇遇！遭遇珍宝怪物【${nextMob.name}】！`, 'rare');
      }
    }
    return result;
  }

  const monster = state.combat.activeMonsterId
    ? getDisplayMonster(state, state.combat.activeMonsterId)
    : undefined;
  if (!monster) {
    state.combat.respawnTimer = 0.5;
    return result;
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
    state.combat.lastPlayerHitAt = Date.now();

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
      const effectiveDefFactor = Math.max(0.15, 1 - stats.armorPen);
      const elementPenFactor = styleId === 'five_elements' ? Math.max(0.1, 1 - stats.elementPen) : 1;

      const physicalPart = Math.max(1, stats.atk * (skillUsed?.dmgMult ?? 1.0) - monster.def * 0.65 * effectiveDefFactor);
      const elementalPart = Math.max(
        0,
        elementFlat * (styleId === 'five_elements' ? 1.15 : 0.65) * (skillUsed?.dmgMult ?? 1.0) -
          monster.def * 0.15 * elementPenFactor
      );
      let baseMitigated = physicalPart + elementalPart;

      // Sword style: swordQiDmg bonus
      if (stats.swordQiDmg > 0 && (styleId === 'sword' || weaponDef?.weaponType === 'sword')) {
        baseMitigated += stats.swordQiDmg * (skillUsed ? 1.45 : 1.0);
      }

      // Blade style: execute bonus when enemy HP <= 35%
      const enemyHpRatio =
        state.combat.monsterMaxHp > 0 ? state.combat.monsterHp / state.combat.monsterMaxHp : 1;
      let executeTriggered = false;
      if (stats.executeDmg > 0 && enemyHpRatio <= 0.35) {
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

      const variance = 0.92 + rng() * 0.16;
      const effectiveCritRate =
        skillUsed?.isSpell || styleId === 'five_elements'
          ? Math.min(0.9, stats.critRate + stats.spellCrit * 0.6)
          : stats.critRate;
      const isCrit = rng() < effectiveCritRate;
      let finalDmg = Math.max(
        1,
        Math.round(baseMitigated * variance * elCalc.multiplier * (isCrit ? stats.critDmg : 1))
      );

      // Combo follow-up strike (Sword / Agility / Kunpeng)
      let comboTriggered = false;
      if (stats.comboRate > 0 && rng() < stats.comboRate) {
        comboTriggered = true;
        const comboBonus = Math.max(
          1,
          Math.round(finalDmg * (styleId === 'sword' || stats.kunpengStage >= 4 ? 0.48 : 0.35))
        );
        finalDmg += comboBonus;
      }

      state.combat.monsterHp = Math.max(0, state.combat.monsterHp - finalDmg);
      const tags: string[] = [];
      if (isCrit) tags.push('暴击');
      if (comboTriggered) tags.push('连击');
      if (executeTriggered) tags.push('斩杀');
      state.combat.lastDamageText =
        tags.length > 0
          ? `${tags.join('·')} -${formatCompactCn(finalDmg)}`
          : `-${formatCompactCn(finalDmg)}`;

      if (skillUsed?.healRatio) {
        const healAmt = Math.round(stats.maxHp * skillUsed.healRatio);
        state.currentHp = Math.min(stats.maxHp, state.currentHp + healAmt);
      }

      const elTag =
        elCalc.relation === 'overcome' && attackElement
          ? `（${ELEMENT_LABELS[attackElement].name}克制${resonanceTag}）`
          : '';
      const moveLabel = skillUsed ? `施展【${skillUsed.name}】` : '挥招攻击';
      appendLog(
        state,
        'combat',
        `你${moveLabel}命中 ${monster.name}${elTag}，造成 ${formatCompactCn(finalDmg)} 点${tags.length > 0 ? tags.join('/') : ''}伤害。`,
        isCrit || executeTriggered ? 'cinnabar' : comboTriggered ? 'gold' : undefined
      );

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
      handleMonsterDefeated(state, monster, rng);
      return result;
    }
  }

  // Monster Attack Tick
  state.combat.monsterAttackTimer += dt;
  const monsterInterval = Math.max(0.5, 1 / Math.max(0.3, monster.attackSpeed));
  if (state.combat.monsterAttackTimer >= monsterInterval) {
    state.combat.monsterAttackTimer -= monsterInterval;
    result.monsterHit = true;
    state.combat.lastMonsterHitAt = Date.now();

    const dodgeChance = Math.max(0.03, Math.min(0.75, stats.dodgeRate - (monster.hitRate - 0.85) * 0.5));
    if (rng() < dodgeChance) {
      const { next: nextFoot } = addSkillXp(state.skills.footwork, Math.round(6 * stats.skillXpMult));
      state.skills.footwork = nextFoot;
      // Agility style & Kunpeng Stage >= 2 dodge counter-strike
      const kpBonus = getKunpengActiveBonuses(state);
      if (kpBonus.hasDodgeCounter || stats.activeStyleId === 'agility') {
        const counterMult = kpBonus.hasDodgeCounter ? 0.85 : 0.45;
        const counterHit = Math.max(1, Math.round(Math.max(1, stats.atk - monster.def * 0.45) * counterMult));
        state.combat.monsterHp = Math.max(0, state.combat.monsterHp - counterHit);
        const label = kpBonus.hasDodgeCounter ? '鲲鹏极速反掠' : '身法掠影反击';
        appendLog(
          state,
          'combat',
          `你灵巧闪避 ${monster.name} 攻击并触发【${label}】，反击造成 ${formatCompactCn(counterHit)} 伤害！`,
          'jade'
        );
        if (state.combat.monsterHp <= 0) {
          result.killed = true;
          handleMonsterDefeated(state, monster, rng);
          return result;
        }
      } else {
        appendLog(state, 'combat', `你身形微晃，灵巧闪避了 ${monster.name} 的反击！`);
      }
    } else {
      const resRatio = monster.element ? Math.min(0.45, stats.elementRes[monster.element] ?? 0) : 0;
      const rawMonsterDmg = Math.max(1, monster.atk - stats.def * 0.72);
      const totalMitigation = Math.min(
        0.78,
        resRatio + stats.dmgReduction + stats.waterAdaptBonus * 0.4
      );
      const dmg = Math.max(1, Math.round(rawMonsterDmg * (1 - totalMitigation) * (0.9 + rng() * 0.2)));
      state.currentHp = Math.max(0, state.currentHp - dmg);

      const { next: nextDef } = addSkillXp(
        state.skills.defense,
        Math.max(2, Math.round((3 + monster.level * 0.5) * stats.skillXpMult))
      );
      state.skills.defense = nextDef;

      appendLog(state, 'combat', `${monster.name} 反击命中，你受到 ${dmg} 点伤害。`);

      // Body style & counterDmg retaliation on taking hit
      if (state.currentHp > 0 && stats.counterDmg > 0) {
        const retal = Math.max(
          1,
          Math.round((stats.def * 0.9 + stats.atk * 0.35) * stats.counterDmg)
        );
        state.combat.monsterHp = Math.max(0, state.combat.monsterHp - retal);
        appendLog(
          state,
          'combat',
          `触发【金刚反震】，震伤 ${monster.name} ${formatCompactCn(retal)} 点气血！`,
          'gold'
        );
        if (state.combat.monsterHp <= 0) {
          result.killed = true;
          handleMonsterDefeated(state, monster, rng);
          return result;
        }
      }

      // Try Auto-Heal
      tryAutoHeal(state, stats.maxHp, stats.maxQi);

      // Defeat -> Safe Retreat to Novice Village (no infinite death loop)
      if (state.currentHp <= 0) {
        state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.35));
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.currentMapId = 'novice_village';
        appendLog(
          state,
          'combat',
          `你不敌 ${monster.name} 重伤败退，已自动撤回【青溪新手村】休整！请强化装备或补充回血丹药后再战。`,
          'cinnabar'
        );
      }
    }
  }

  return result;
}

function handleMonsterDefeated(
  state: GameState,
  monster: MonsterDefinition,
  rng: () => number
): void {
  const copper = Math.floor(
    monster.copperReward[0] + rng() * (monster.copperReward[1] - monster.copperReward[0] + 1)
  );
  state.copper += copper;
  state.cultivationXp += monster.cultivationReward;
  state.statsTracker.totalKills += 1;
  state.combat.sessionKills += 1;
  state.combat.sessionXp += monster.xpReward;
  state.combat.sessionCopper += copper;
  state.codex.monsters[monster.id] = (state.codex.monsters[monster.id] ?? 0) + 1;

  if (monster.tier === 'boss' && !state.defeatedBosses.includes(monster.id)) {
    state.defeatedBosses.push(monster.id);
    appendLog(state, 'realm', `首胜首领【${monster.name}】！破境试炼记录已铭刻。`, 'gold');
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

  grantPlayerXp(state, monster.xpReward);

  const lootSummary = droppedLabels.length > 0 ? `，掉落：${droppedLabels.join('、')}` : '';
  const stoneStr = spiritStoneDrop > 0 ? `、灵石 +${spiritStoneDrop}` : '';
  appendLog(
    state,
    'loot',
    `击败 ${monster.name}！经验 +${formatCompactCn(monster.xpReward)}、修为 +${formatCompactCn(monster.cultivationReward)}、铜钱 +${formatCompactCn(copper)}${stoneStr}${lootSummary}`,
    monster.tier === 'boss' || monster.tier === 'treasure' ? 'gold' : undefined
  );

  notifyQuestEvent(state, { type: 'kill', monsterId: monster.id, mapId: monster.mapId });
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
    state.combat.respawnTimer = 0.8;
  } else {
    state.activity = { type: 'idle' };
    state.combat.activeMonsterId = null;
  }
}
