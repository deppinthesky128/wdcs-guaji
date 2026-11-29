import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from '../data/skills';
import { TALENTS } from '../data/talentsData';
import { GameState, OfflineReport, SkillId } from '../types';
import { recordCharacterSideQuestKill, syncAllWorldLore } from './characterAppearanceSystem';
import { checkBossAvailability } from './combatSystem';
import { tickExplorationTimers } from './explorationSystem';
import { addItemToInventory, getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import {
  getDropPityKey,
  getDropPityThreshold,
  getEffectiveDropChance,
} from './pityAndSupplySystem';
import {
  appendLog,
  autoOfferMainQuests,
  checkAndGrantAchievements,
  checkAndGrantPets,
  grantPlayerXp,
  notifyQuestEvent,
  syncQuestProgress,
  syncUnlockedMaps,
} from './questSystem';
import {
  addMasteryXp,
  addSkillXp,
  getGatheringSkillBonuses,
  getImmortalBranchXpPerSec,
  getMasteryBonuses,
  getWeaponSkillId,
} from './skillSystem';
import { computeDerivedStats } from './statsSystem';
import { advanceTalentsComprehensionOnKill, grantTalentFromDrop } from './talentsSystem';
import { syncTenFiendsProgress } from './tenFiendsSystem';
import { refreshVirtualGodFatigue } from './virtualGodRealmSystem';

export const MAX_OFFLINE_SECONDS = 24 * 60 * 60; // 24 hours cap

/**
 * Statistical offline progress simulation (fast O(1) math, never runs 50k frame ticks).
 * Prevents infinite death loops by calculating survival time and retreating safely if needed.
 */
export function calculateAndApplyOfflineProgress(
  state: GameState,
  elapsedSecondsRaw: number,
  rng: () => number = Math.random
): OfflineReport | null {
  if (elapsedSecondsRaw < 10) return null; // Ignore trivial <10s reloads

  const cappedAt24h = elapsedSecondsRaw > MAX_OFFLINE_SECONDS;
  const durationSec = Math.min(MAX_OFFLINE_SECONDS, Math.floor(elapsedSecondsRaw));
  const stats = computeDerivedStats(state);

  const skillBefore: Record<string, number> = {};
  (Object.keys(state.skills) as SkillId[]).forEach((k) => {
    skillBefore[k] = state.skills[k].level;
  });

  const itemTotals: Record<string, number> = {};
  const recordItem = (itemId: string, qty: number) => {
    itemTotals[itemId] = (itemTotals[itemId] ?? 0) + qty;
  };

  let kills = 0;
  let xpGained = 0;
  let cultivationGained = 0;
  let copperGained = 0;
  let spiritStonesGained = 0;
  let retreatedSafely = false;
  let activitySummary = '静坐吐纳';

  if (state.activity.type === 'cultivating' || state.activity.type === 'idle') {
    if (
      state.activity.type === 'cultivating' &&
      (state.activity.mode === 'qiBreathingTrain' || state.activity.mode === 'fiveElementsTrain')
    ) {
      const targetSkill =
        state.activity.mode === 'qiBreathingTrain' ? 'qiBreathing' : 'fiveElements';
      activitySummary = `仙道专修：${SKILLS[targetSkill].name}（240h精通）`;
      cultivationGained = Math.floor(stats.cultivationRate * 0.65 * durationSec);
      state.cultivationXp += cultivationGained;
      state.skills[targetSkill] = addSkillXp(
        state.skills[targetSkill],
        getImmortalBranchXpPerSec() * durationSec,
        targetSkill
      ).next;
    } else {
      const modeMult = state.activity.type === 'cultivating' ? 1.35 : 0.45;
      activitySummary =
        state.activity.type === 'cultivating' ? '闭关打坐修炼' : '闲暇调息（基础修为增长）';
      cultivationGained = Math.floor(stats.cultivationRate * modeMult * durationSec);
      state.cultivationXp += cultivationGained;

      const iqXp = Math.floor(durationSec * 0.4 * stats.skillXpMult);
      state.skills.internalQi = addSkillXp(state.skills.internalQi, iqXp, 'internalQi').next;
      if (state.stage === 'immortal') {
        state.skills.qiBreathing = addSkillXp(state.skills.qiBreathing, iqXp, 'qiBreathing').next;
      }
    }
    state.currentHp = stats.maxHp;
    state.currentQi = stats.maxQi;
  } else if (state.activity.type === 'gathering') {
    const currentActionId = state.activity.actionId;
    const action = GATHERING_ACTIONS.find((a) => a.id === currentActionId);
    if (action && (!action.modId || isModEnabled(state, action.modId))) {
      activitySummary = `${SKILLS[action.skillId].name}：${action.name}`;
      const masteryLvl = state.mastery[action.id]?.level ?? 1;
      const mBonus = getMasteryBonuses(masteryLvl);
      const gBonus = getGatheringSkillBonuses(state.skills[action.skillId]?.level ?? 1);
      const effectiveDur = Math.max(
        0.6,
        action.durationSec / (mBonus.speedMult * (1 + gBonus.speedBonusPct))
      );
      const completions = Math.floor(durationSec / effectiveDur);

      if (completions > 0) {
        const avgQty = (action.outputQty[0] + action.outputQty[1]) / 2;
        const totalOut = Math.max(
          1,
          Math.round(
            completions * avgQty * (1 + gBonus.yieldBonusPct) * (1 + mBonus.doubleYieldChance)
          )
        );
        addItemToInventory(state, action.outputItemId, totalOut);
        recordItem(action.outputItemId, totalOut);
        notifyQuestEvent(state, { type: 'gather', itemId: action.outputItemId, count: totalOut });

        if (action.rareDrop) {
          const rareCount = Math.floor(
            completions * (action.rareDrop.chance + mBonus.rareDropBonus + gBonus.rareDropBonusPct)
          );
          if (rareCount > 0) {
            addItemToInventory(state, action.rareDrop.itemId, rareCount);
            recordItem(action.rareDrop.itemId, rareCount);
            notifyQuestEvent(state, {
              type: 'gather',
              itemId: action.rareDrop.itemId,
              count: rareCount,
            });
          }
        }

        const totalSkillXp = Math.floor(completions * action.xpGain * stats.skillXpMult);
        state.skills[action.skillId] = addSkillXp(
          state.skills[action.skillId],
          totalSkillXp,
          action.skillId
        ).next;
        state.mastery[action.id] = addMasteryXp(
          state.mastery[action.id],
          completions * action.masteryXpGain
        ).next;
        state.statsTracker.totalGathered += completions;
      }
    }
  } else if (state.activity.type === 'crafting') {
    const currentRecipeId = state.activity.recipeId;
    const recipe = CRAFTING_RECIPES.find((r) => r.id === currentRecipeId);
    if (recipe && (!recipe.modId || isModEnabled(state, recipe.modId))) {
      activitySummary = `${SKILLS[recipe.skillId].name}：制作${recipe.name}`;
      const masteryLvl = state.mastery[recipe.id]?.level ?? 1;
      const mBonus = getMasteryBonuses(masteryLvl);
      const effectiveDur = Math.max(0.8, recipe.durationSec / mBonus.speedMult);
      const maxByTime = Math.floor(durationSec / effectiveDur);

      // Compute max craftable from ingredients (factoring material preservation)
      const effectivePreserve = 1 - mBonus.preserveResourceChance;
      let maxByMat = maxByTime;
      for (const ing of recipe.ingredients) {
        const owned = getItemCount(state, ing.itemId);
        const perCraft = Math.max(0.5, ing.count * effectivePreserve);
        maxByMat = Math.min(maxByMat, Math.floor(owned / perCraft));
      }
      const crafts = Math.max(0, Math.min(maxByTime, maxByMat));

      if (crafts > 0) {
        for (const ing of recipe.ingredients) {
          const toConsume = Math.min(
            getItemCount(state, ing.itemId),
            Math.max(1, Math.round(crafts * ing.count * effectivePreserve))
          );
          removeItemFromInventory(state, ing.itemId, toConsume);
        }
        const totalOut = crafts * recipe.outputQty;
        const outDef = ITEMS[recipe.outputItemId];
        if (outDef?.stackable) {
          addItemToInventory(state, recipe.outputItemId, totalOut);
        } else {
          // Cap non-stackable equipment batch generation to 12 pieces to avoid flooding bag; auto-sell excess
          const keepCount = Math.min(12, totalOut);
          addItemToInventory(state, recipe.outputItemId, keepCount, {
            upgradeChance: mBonus.rarityUpgradeChance,
            rng,
          });
          if (totalOut > keepCount && outDef) {
            const extraCopper = (totalOut - keepCount) * outDef.sellPrice;
            state.copper += extraCopper;
            copperGained += extraCopper;
          }
        }
        recordItem(recipe.outputItemId, totalOut);
        notifyQuestEvent(state, {
          type: 'craft',
          skillId: recipe.skillId,
          itemId: recipe.outputItemId,
          count: crafts,
        });

        const totalSkillXp = Math.floor(crafts * recipe.xpGain * stats.skillXpMult);
        state.skills[recipe.skillId] = addSkillXp(
          state.skills[recipe.skillId],
          totalSkillXp,
          recipe.skillId
        ).next;
        state.mastery[recipe.id] = addMasteryXp(
          state.mastery[recipe.id],
          crafts * recipe.masteryXpGain
        ).next;
        state.statsTracker.totalCrafted += crafts;
      }
    }
  } else if (state.activity.type === 'combat') {
    const combatActivity = state.activity;
    const monster = MONSTERS[combatActivity.monsterId];
    const mapDef = MAPS[combatActivity.mapId];
    const mapUnlocked = Boolean(mapDef && state.unlockedMaps.includes(combatActivity.mapId));
    const bossCheck = monster ? checkBossAvailability(state, monster) : { available: false };

    if (
      monster &&
      mapUnlocked &&
      (!monster.modId || isModEnabled(state, monster.modId)) &&
      (!mapDef?.modId || isModEnabled(state, mapDef.modId)) &&
      bossCheck.available
    ) {
      activitySummary = `自动挂机讨伐：${monster.name}`;
      const effectiveMonsterDef = Math.max(0, monster.def * (1 - stats.armorPen));
      const critReduction = Math.max(0, Math.min(0.95, monster.critDmgReduction ?? 0));
      const effectiveCritBonus = Math.max(0, stats.critDmg - 1) * (1 - critReduction);
      const styleOffenseMult =
        (1 + stats.comboRate * 0.55) *
        (1 + stats.executeDmg * 0.3) *
        (1 + stats.waterAdaptBonus);
      const playerDps =
        (Math.max(1, stats.atk - effectiveMonsterDef * 0.65) + stats.swordQiDmg * 0.4) *
        stats.attackSpeed *
        (1 + stats.critRate * effectiveCritBonus) *
        Math.max(0.6, stats.hitRate - monster.dodgeRate * 0.5) *
        styleOffenseMult;
      const effPlayerDef = Math.max(
        0,
        stats.def * (1 - Math.max(0, Math.min(0.95, monster.ignoreDefRate ?? 0)))
      );
      const effPlayerDodge = Math.max(
        0,
        stats.dodgeRate * (1 - Math.max(0, Math.min(0.95, monster.ignoreDodgeRate ?? 0)))
      );
      const monsterDps =
        Math.max(1, monster.atk - effPlayerDef * 0.72) *
        (1 - stats.dmgReduction) *
        monster.attackSpeed *
        Math.max(0.25, 1 - effPlayerDodge);

      const effectivePlayerDps = playerDps + stats.counterDmg * monster.attackSpeed * 0.35;
      const respawnGap = monster.respawnSec ? Math.max(0.8, monster.respawnSec) : 0.8;
      const fightDuration = monster.hp / Math.max(1, effectivePlayerDps);
      const timeToKill = fightDuration + respawnGap;
      const dmgPerKill = monsterDps * fightDuration;

      // Estimate available healing pool from consumables
      const healItems = state.inventory
        .filter((i) => (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0)
        .map((i) => ({ itemId: i.itemId, qty: i.quantity, heal: ITEMS[i.itemId].consumeEffect!.healHp! }));
      const totalPotionHeal = healItems.reduce((s, h) => s + h.qty * h.heal, 0);

      // Passive HP regen between fights + current HP
      const passiveRegenPerKill = stats.maxHp * 0.04;
      const netDmgPerKill = Math.max(0, dmgPerKill - passiveRegenPerKill);

      const isSingleClearTarget =
        combatActivity.autoContinue === false ||
        Boolean(monster.respawnSec && monster.respawnSec >= 60);
      const maxKillsByTime = isSingleClearTarget
        ? durationSec >= fightDuration
          ? 1
          : 0
        : Math.floor(durationSec / timeToKill);
      let maxKillsBySurvival = maxKillsByTime;
      const survPool = state.currentHp + totalPotionHeal;

      if (netDmgPerKill > 0) {
        maxKillsBySurvival = Math.floor(survPool / netDmgPerKill);
        const dmgInElapsed = monsterDps * Math.min(durationSec, isSingleClearTarget ? fightDuration : timeToKill);
        if (maxKillsBySurvival < maxKillsByTime || (maxKillsByTime === 0 && dmgInElapsed >= survPool)) {
          retreatedSafely = true;
        }
      }

      kills = Math.max(0, Math.min(maxKillsByTime, maxKillsBySurvival));

      // Consume proportional healing items used
      let healNeeded = Math.max(0, kills * netDmgPerKill - Math.max(0, state.currentHp - stats.maxHp * 0.3));
      for (const h of healItems) {
        if (healNeeded <= 0) break;
        const used = Math.min(h.qty, Math.ceil(healNeeded / h.heal));
        removeItemFromInventory(state, h.itemId, used);
        healNeeded -= used * h.heal;
      }

      if (kills > 0) {
        const avgCopper = (monster.copperReward[0] + monster.copperReward[1]) / 2;
        copperGained = Math.round(kills * avgCopper);
        xpGained = kills * monster.xpReward;
        cultivationGained = kills * monster.cultivationReward;

        state.copper += copperGained;
        state.cultivationXp += cultivationGained;
        grantPlayerXp(state, xpGained);
        state.statsTracker.totalKills += kills;
        state.codex.monsters[monster.id] = (state.codex.monsters[monster.id] ?? 0) + kills;

        if (monster.tier === 'boss' && !state.defeatedBosses.includes(monster.id)) {
          state.defeatedBosses.push(monster.id);
          appendLog(state, 'realm', `离线首胜首领【${monster.name}】！破境试炼记录已铭刻。`, 'gold');
        }

        if (monster.respawnSec && monster.respawnSec > 0) {
          if (!state.bossRespawns) state.bossRespawns = {};
          state.bossRespawns[monster.id] = Date.now() + monster.respawnSec * 1000;
        }

        if (monster.bossCategory) {
          if (!state.bossCategoryKills) {
            state.bossCategoryKills = {
              xianzun: 0,
              xianwang: 0,
              quasidi: 0,
              xiandi: 0,
              jidao: 0,
              beyond_jidao: 0,
            };
          }
          state.bossCategoryKills[monster.bossCategory] =
            (state.bossCategoryKills[monster.bossCategory] ?? 0) + kills;
        }

        if (monster.spiritStoneChance) {
          spiritStonesGained = Math.floor(kills * monster.spiritStoneChance);
          state.spiritRoot.spiritStones += spiritStonesGained;
        }

        // Statistical drops with Stage 7 drop rate scaling + persistent pity guarantee (unless noPity)
        if (!state.pityCounters) state.pityCounters = {};
        for (const d of monster.drops) {
          const def = ITEMS[d.itemId];
          if (!def) continue;
          const effChance = getEffectiveDropChance(d, def);
          const expectedProcs = Math.floor(kills * effChance);
          const fractional = kills * effChance - expectedProcs;
          const statProcs = expectedProcs + (rng() < fractional ? 1 : 0);

          let totalProcs = statProcs;
          if (!d.noPity) {
            const pityKey = getDropPityKey(monster.id, d.itemId);
            const threshold = getDropPityThreshold(monster, d);
            const priorFails = state.pityCounters[pityKey] ?? 0;
            const pityProcs = Math.floor((priorFails + kills) / threshold);
            totalProcs = Math.max(statProcs, pityProcs);
            if (totalProcs > 0) {
              state.pityCounters[pityKey] =
                statProcs > pityProcs ? 0 : (priorFails + kills) % threshold;
            } else {
              state.pityCounters[pityKey] = priorFails + kills;
            }
          }

          if (totalProcs <= 0) continue;

          const avgQty = (d.minQty + d.maxQty) / 2;
          const totalQty = Math.max(1, Math.round(totalProcs * avgQty));

          if (def.stackable) {
            addItemToInventory(state, d.itemId, totalQty);
            recordItem(d.itemId, totalQty);
          } else {
            const keep = Math.min(6, totalQty);
            addItemToInventory(state, d.itemId, keep, { rng });
            recordItem(d.itemId, keep);
            if (totalQty > keep) {
              const autoSold = (totalQty - keep) * def.sellPrice;
              state.copper += autoSold;
              copperGained += autoSold;
            }
          }
        }

        // Offline rare boss talent drops (parity with online 50x rarity scaling)
        if (monster.talentDrops && monster.talentDrops.length > 0) {
          for (const td of monster.talentDrops) {
            const tDef = TALENTS[td.talentId];
            if (!tDef) continue;
            if (tDef.modId && !isModEnabled(state, tDef.modId)) continue;
            const perKillChance = Math.min(1, td.chance / 50);
            const aggregateChance = 1 - Math.pow(1 - perKillChance, kills);
            if (rng() < aggregateChance) {
              const granted = grantTalentFromDrop(state, td.talentId);
              if (granted.granted) {
                appendLog(
                  state,
                  'realm',
                  `离线机缘！击败【${monster.name}】领悟绝世神通：${granted.message ?? td.talentId}`,
                  'rare'
                );
              }
            }
          }
        }

        // Offline passive talent comprehension advancement
        const talentUps = advanceTalentsComprehensionOnKill(
          state,
          monster.tier === 'boss' || monster.tier === 'elite',
          kills
        );
        for (const msg of talentUps) {
          appendLog(state, 'realm', msg, 'rare');
        }

        // Combat skill XP
        const weaponDef = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
        const wpnSkill = getWeaponSkillId(weaponDef?.weaponType);
        const swings = Math.max(kills, Math.round(kills * fightDuration * stats.attackSpeed));
        const combatSkillXp = Math.floor(swings * (3 + monster.level * 0.6) * stats.skillXpMult);
        state.skills[wpnSkill] = addSkillXp(state.skills[wpnSkill], combatSkillXp).next;
        state.skills.defense = addSkillXp(state.skills.defense, Math.floor(combatSkillXp * 0.45)).next;
        state.skills.internalQi = addSkillXp(state.skills.internalQi, Math.floor(combatSkillXp * 0.3)).next;

        recordCharacterSideQuestKill(state, monster.id, monster.mapId, kills);
        notifyQuestEvent(state, {
          type: 'kill',
          monsterId: monster.id,
          mapId: monster.mapId,
          count: kills,
        });
      }

      if (retreatedSafely) {
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.currentMapId = 'novice_village';
        state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.4));
      } else {
        state.currentHp = stats.maxHp;
        if (kills > 0 && isSingleClearTarget) {
          state.activity = { type: 'idle' };
          state.combat.activeMonsterId = null;
        }
      }
    } else {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      activitySummary = monster
        ? `目标【${monster.name}】处于锁定或冷却状态，已自动转为静坐调息`
        : '原战斗目标已失效，已自动转为静坐调息';
    }
  }

  state.statsTracker.totalPlaySeconds += durationSec;
  tickExplorationTimers(state, durationSec);
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  autoOfferMainQuests(state);
  if (isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
    syncTenFiendsProgress(state);
    refreshVirtualGodFatigue(state);
  }
  checkAndGrantPets(state);
  checkAndGrantAchievements(state);

  const skillChanges: OfflineReport['skillChanges'] = [];
  (Object.keys(state.skills) as SkillId[]).forEach((k) => {
    if (state.skills[k].level > (skillBefore[k] ?? 1)) {
      skillChanges.push({
        skillId: k,
        fromLevel: skillBefore[k] ?? 1,
        toLevel: state.skills[k].level,
      });
    }
  });

  const itemsGained = Object.entries(itemTotals).map(([itemId, count]) => ({ itemId, count }));
  state.offlineMeta = {
    lastSettledAt: Date.now(),
    lastDurationSec: durationSec,
    lastActivitySummary: activitySummary,
  };
  appendLog(
    state,
    'system',
    `离线历练结算完成（${formatDuration(durationSec)}）：${activitySummary}。`,
    'gold'
  );

  return {
    durationSec,
    cappedAt24h,
    activitySummary,
    kills,
    xpGained,
    cultivationGained,
    copperGained,
    spiritStonesGained,
    itemsGained,
    skillChanges,
    retreatedSafely,
    offlineBoundaryNote:
      '离线仅结算已解锁区域的战斗、采集、制作、打坐与技能经验；新地图探索、核心谜题、古迹调查、NPC剧情对话与传承试炼均完整保留供在线亲历。',
  };
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}小时${m}分`;
  if (m > 0) return `${m}分${sec}秒`;
  return `${sec}秒`;
}
