import { ITEMS, RARITY_META } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { ELEMENT_LABELS } from '../data/realms';
import { PETS, TECHNIQUES } from '../data/techniques';
import { GameState, MonsterDefinition, MonsterTier } from '../types';
import { getElementCombatMultiplier } from './elementSystem';
import { addItemToInventory, removeItemFromInventory } from './inventorySystem';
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

export function startCombatActivity(
  state: GameState,
  mapId: string,
  monsterId: string,
  autoContinue = true
): { ok: boolean; reason?: string } {
  const map = MAPS[mapId];
  const monster = MONSTERS[monsterId];
  if (!map || !monster) return { ok: false, reason: '目标区域或怪物不存在。' };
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

  appendLog(
    state,
    'combat',
    `进入【${map.name}】，迎战 ${monster.name}（Lv.${monster.level}）！`
  );
  return { ok: true };
}

function tryAutoHeal(state: GameState, maxHp: number, maxQi: number): boolean {
  if (state.currentHp / maxHp > state.settings.autoEatThreshold) return false;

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
  mapId: string,
  baseMonsterId: string,
  tier: MonsterTier,
  rng: () => number
): MonsterDefinition {
  // Chance to encounter treasure monster while auto-grinding normal mobs
  if (tier === 'normal' && rng() < 0.05) {
    const treasure = Object.values(MONSTERS).find(
      (m) => m.mapId === mapId && m.tier === 'treasure'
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

  const stats = computeDerivedStats(state);

  // Tick skill cooldowns
  for (const key of Object.keys(state.combat.skillCooldowns)) {
    state.combat.skillCooldowns[key] = Math.max(0, state.combat.skillCooldowns[key] - dt);
  }

  // Passive Qi regen in battle
  state.currentQi = Math.min(stats.maxQi, state.currentQi + (2.5 + stats.attributes.boneRoot * 0.12) * dt);

  // Waiting for respawn
  if (state.combat.respawnTimer > 0) {
    state.combat.respawnTimer -= dt;
    if (state.combat.respawnTimer <= 0) {
      const nextMob = pickNextMonsterInMap(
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

  const monster = state.combat.activeMonsterId ? MONSTERS[state.combat.activeMonsterId] : undefined;
  if (!monster) {
    state.combat.respawnTimer = 0.5;
    return result;
  }

  // Player Attack Tick
  state.combat.playerAttackTimer += dt;
  const playerInterval = Math.max(0.35, 1 / Math.max(0.3, stats.attackSpeed));
  if (state.combat.playerAttackTimer >= playerInterval) {
    state.combat.playerAttackTimer -= playerInterval;
    result.playerHit = true;
    state.combat.lastPlayerHitAt = Date.now();

    // Check active technique cast
    let skillUsed: {
      name: string;
      dmgMult: number;
      element?: MonsterDefinition['element'];
      healRatio?: number;
    } | null = null;

    if (state.settings.autoCastSkills) {
      for (const tp of Object.values(state.techniques)) {
        if (!tp.equipped) continue;
        const tDef = TECHNIQUES[tp.id];
        if (!tDef?.activeSkill) continue;
        const cd = state.combat.skillCooldowns[tp.id] ?? 0;
        if (cd <= 0 && state.currentQi >= tDef.activeSkill.qiCost) {
          state.currentQi -= tDef.activeSkill.qiCost;
          state.combat.skillCooldowns[tp.id] = tDef.activeSkill.cooldownSec;
          tp.proficiency += 4;
          skillUsed = {
            name: tDef.activeSkill.name,
            dmgMult: tDef.activeSkill.dmgMultiplier * (1 + (tp.level - 1) * 0.04),
            element: tDef.activeSkill.element,
            healRatio: tDef.activeSkill.healRatio,
          };
          break;
        }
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

      const rawAtk = (stats.atk + elementFlat * 0.65) * (skillUsed?.dmgMult ?? 1.0);
      const mitigation = Math.max(1, rawAtk - monster.def * 0.65);
      const variance = 0.92 + rng() * 0.16;
      const isCrit = rng() < stats.critRate;
      const finalDmg = Math.max(
        1,
        Math.round(mitigation * variance * elCalc.multiplier * (isCrit ? stats.critDmg : 1))
      );

      state.combat.monsterHp = Math.max(0, state.combat.monsterHp - finalDmg);
      state.combat.lastDamageText = isCrit ? `暴击 -${finalDmg}` : `-${finalDmg}`;

      if (skillUsed?.healRatio) {
        const healAmt = Math.round(stats.maxHp * skillUsed.healRatio);
        state.currentHp = Math.min(stats.maxHp, state.currentHp + healAmt);
      }

      const elTag =
        elCalc.relation === 'overcome' && attackElement
          ? `（${ELEMENT_LABELS[attackElement].name}克制）`
          : '';
      const moveLabel = skillUsed ? `施展【${skillUsed.name}】` : '挥招攻击';
      appendLog(
        state,
        'combat',
        `你${moveLabel}命中 ${monster.name}${elTag}，造成 ${finalDmg} 点${isCrit ? '暴击' : ''}伤害。`,
        isCrit ? 'cinnabar' : undefined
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

    const dodgeChance = Math.max(0.03, Math.min(0.65, stats.dodgeRate - (monster.hitRate - 0.85) * 0.5));
    if (rng() < dodgeChance) {
      const { next: nextFoot } = addSkillXp(state.skills.footwork, Math.round(6 * stats.skillXpMult));
      state.skills.footwork = nextFoot;
      appendLog(state, 'combat', `你身形微晃，灵巧闪避了 ${monster.name} 的反击！`);
    } else {
      const resRatio = monster.element ? Math.min(0.45, stats.elementRes[monster.element] ?? 0) : 0;
      const rawMonsterDmg = Math.max(1, monster.atk - stats.def * 0.72);
      const dmg = Math.max(1, Math.round(rawMonsterDmg * (1 - resRatio) * (0.9 + rng() * 0.2)));
      state.currentHp = Math.max(0, state.currentHp - dmg);

      const { next: nextDef } = addSkillXp(
        state.skills.defense,
        Math.max(2, Math.round((3 + monster.level * 0.5) * stats.skillXpMult))
      );
      state.skills.defense = nextDef;

      appendLog(state, 'combat', `${monster.name} 反击命中，你受到 ${dmg} 点伤害。`);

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
    if (rng() <= d.chance * dropRateBonus) {
      const qty = Math.floor(d.minQty + rng() * (d.maxQty - d.minQty + 1));
      const itemDef = ITEMS[d.itemId];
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
      droppedLabels.push(`${rName}${itemDef.name}×${qty}`);
      if (
        state.settings.rareDropAlert &&
        added &&
        ['rare', 'epic', 'legendary', 'artifact', 'immortal', 'primordial'].includes(added.rarity)
      ) {
        appendLog(state, 'loot', `稀有掉落！获得 ${rName}${itemDef.name}！`, 'rare');
      }
    }
  }

  grantPlayerXp(state, monster.xpReward);

  const lootSummary = droppedLabels.length > 0 ? `，掉落：${droppedLabels.join('、')}` : '';
  const stoneStr = spiritStoneDrop > 0 ? `、灵石 +${spiritStoneDrop}` : '';
  appendLog(
    state,
    'loot',
    `击败 ${monster.name}！经验 +${monster.xpReward}、修为 +${monster.cultivationReward}、铜钱 +${copper}${stoneStr}${lootSummary}`,
    monster.tier === 'boss' || monster.tier === 'treasure' ? 'gold' : undefined
  );

  notifyQuestEvent(state, { type: 'kill', monsterId: monster.id, mapId: monster.mapId });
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
