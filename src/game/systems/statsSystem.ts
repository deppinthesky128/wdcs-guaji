import { ITEMS, RARITY_META } from '../data/items';
import { ELEMENTS, getRealmByIndex } from '../data/realms';
import { PETS, SECTS, TECHNIQUES } from '../data/techniques';
import { BaseAttributes, DerivedStats, ElementType, GameState } from '../types';
import { getSpiritRootCultivationBonus, getSpiritRootElementBonus } from './elementSystem';

export function computeDerivedStats(state: GameState): DerivedStats {
  const realm = getRealmByIndex(state.realmIndex);

  const attrs: BaseAttributes = {
    strength: state.baseAttributes.strength,
    constitution: state.baseAttributes.constitution,
    agility: state.baseAttributes.agility,
    boneRoot: state.baseAttributes.boneRoot,
    comprehension: state.baseAttributes.comprehension,
  };

  let bonusHp = realm.bonuses.hp;
  let bonusQi = realm.bonuses.qi;
  let bonusAtk = realm.bonuses.atk;
  let bonusDef = realm.bonuses.def;
  let bonusCritRate = 0.05;
  let bonusCritDmg = 1.5;
  let bonusHitRate = 0.9;
  let bonusDodgeRate = 0.04;
  let bonusAttackSpeed = 0.85;
  let cultivationMult = realm.bonuses.cultivationMult;

  const elementDmg: Record<ElementType, number> = {
    metal: 0,
    wood: 0,
    water: 0,
    fire: 0,
    earth: 0,
  };
  const elementRes: Record<ElementType, number> = {
    metal: 0,
    wood: 0,
    water: 0,
    fire: 0,
    earth: 0,
  };

  // 1. Equipment base stats (scaled by rarity + enhance) & random affixes
  for (const eq of Object.values(state.equipment)) {
    if (!eq) continue;
    const def = ITEMS[eq.itemId];
    if (!def?.baseStats) continue;

    const rarityMult = RARITY_META[eq.rarity]?.statMult ?? 1;
    const enhMult = 1 + (eq.enhanceLevel ?? 0) * 0.1;
    const mult = rarityMult * enhMult;
    const bs = def.baseStats;

    if (bs.atk) bonusAtk += Math.round(bs.atk * mult);
    if (bs.def) bonusDef += Math.round(bs.def * mult);
    if (bs.maxHp) bonusHp += Math.round(bs.maxHp * mult);
    if (bs.maxQi) bonusQi += Math.round(bs.maxQi * mult);
    if (bs.critRate) bonusCritRate += bs.critRate;
    if (bs.attackSpeed) bonusAttackSpeed += bs.attackSpeed;
    if (bs.dodgeRate) bonusDodgeRate += bs.dodgeRate;
    if (bs.strength) attrs.strength += Math.round(bs.strength * mult);
    if (bs.constitution) attrs.constitution += Math.round(bs.constitution * mult);
    if (bs.agility) attrs.agility += Math.round(bs.agility * mult);
    if (bs.boneRoot) attrs.boneRoot += Math.round(bs.boneRoot * mult);
    if (bs.comprehension) attrs.comprehension += Math.round(bs.comprehension * mult);
    if (bs.element && bs.elementDmg) {
      elementDmg[bs.element] += Math.round(bs.elementDmg * mult);
    }

    if (eq.affixes) {
      for (const af of eq.affixes) {
        switch (af.stat) {
          case 'atk': bonusAtk += af.value; break;
          case 'def': bonusDef += af.value; break;
          case 'maxHp': bonusHp += af.value; break;
          case 'critRate': bonusCritRate += af.value; break;
          case 'critDmg': bonusCritDmg += af.value; break;
          case 'dodgeRate': bonusDodgeRate += af.value; break;
          case 'attackSpeed': bonusAttackSpeed += af.value; break;
          case 'strength': attrs.strength += af.value; break;
          case 'constitution': attrs.constitution += af.value; break;
          case 'agility': attrs.agility += af.value; break;
          case 'boneRoot': attrs.boneRoot += af.value; break;
          case 'comprehension': attrs.comprehension += af.value; break;
          case 'metalDmg': elementDmg.metal += af.value; break;
          case 'woodDmg': elementDmg.wood += af.value; break;
          case 'waterDmg': elementDmg.water += af.value; break;
          case 'fireDmg': elementDmg.fire += af.value; break;
          case 'earthDmg': elementDmg.earth += af.value; break;
          case 'metalRes': elementRes.metal += af.value; break;
          case 'woodRes': elementRes.wood += af.value; break;
          case 'waterRes': elementRes.water += af.value; break;
          case 'fireRes': elementRes.fire += af.value; break;
          case 'earthRes': elementRes.earth += af.value; break;
        }
      }
    }
  }

  // 2. Combat & Immortal Skills
  const weapon = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
  const weaponType = weapon?.weaponType ?? 'fist';
  const swordLvl = state.skills.swordsmanship?.level ?? 1;
  const bladeLvl = state.skills.bladecraft?.level ?? 1;
  const fistLvl = state.skills.fistcraft?.level ?? 1;
  const footLvl = state.skills.footwork?.level ?? 1;
  const internalLvl = state.skills.internalQi?.level ?? 1;
  const defLvl = state.skills.defense?.level ?? 1;

  if (weaponType === 'sword') {
    bonusAtk += Math.round(swordLvl * 1.8);
    bonusCritRate += swordLvl * 0.002;
  } else if (weaponType === 'blade') {
    bonusAtk += Math.round(bladeLvl * 2.1);
    bonusCritDmg += bladeLvl * 0.006;
  } else {
    bonusAtk += Math.round(fistLvl * 1.5);
    bonusHp += fistLvl * 6;
  }

  bonusDodgeRate += footLvl * 0.0025;
  bonusAttackSpeed += footLvl * 0.008;
  bonusQi += internalLvl * 8;
  cultivationMult *= 1 + internalLvl * 0.02;
  bonusDef += Math.round(defLvl * 1.4);
  bonusHp += defLvl * 10;

  if (state.stage === 'immortal') {
    const qiBreathLvl = state.skills.qiBreathing?.level ?? 1;
    const fiveElLvl = state.skills.fiveElements?.level ?? 1;
    cultivationMult *= 1 + qiBreathLvl * 0.04;
    for (const el of ELEMENTS) {
      elementDmg[el] += Math.round(fiveElLvl * 4);
      elementRes[el] += Math.min(0.45, fiveElLvl * 0.006);
    }
  }

  // 3. Equipped Martial Arts & Techniques
  for (const tp of Object.values(state.techniques)) {
    if (!tp.equipped) continue;
    const def = TECHNIQUES[tp.id];
    if (!def) continue;
    const p = def.passivePerLevel;
    if (p.atk) bonusAtk += Math.round(p.atk * tp.level);
    if (p.def) bonusDef += Math.round(p.def * tp.level);
    if (p.maxHp) bonusHp += Math.round(p.maxHp * tp.level);
    if (p.maxQi) bonusQi += Math.round(p.maxQi * tp.level);
    if (p.critRate) bonusCritRate += p.critRate * tp.level;
    if (p.dodgeRate) bonusDodgeRate += p.dodgeRate * tp.level;
    if (p.cultivationMult) cultivationMult *= 1 + p.cultivationMult * tp.level;
    if (p.elementDmg && def.element) {
      elementDmg[def.element] += Math.round(p.elementDmg * tp.level);
    }
  }

  // 4. Active Pet / Spirit Beast
  if (state.pets.activePetId && state.pets.owned[state.pets.activePetId]) {
    const petInst = state.pets.owned[state.pets.activePetId];
    const petDef = PETS[petInst.id];
    if (petDef) {
      const petScale = 1 + (petInst.level - 1) * 0.15 + (petInst.stageTier - 1) * 0.4;
      bonusAtk += Math.round(petDef.baseBonuses.atk * petScale);
      bonusDef += Math.round(petDef.baseBonuses.def * petScale);
      bonusHp += Math.round(petDef.baseBonuses.maxHp * petScale);
      cultivationMult *= 1 + petDef.baseBonuses.cultivationPct * petScale;
    }
  }

  // 5. Base Attributes -> Mortal & Immortal Dual Value Conversion
  // Strength -> ATK, Constitution -> HP & DEF, Agility -> Dodge & Speed, BoneRoot -> Cultivation & Spirit Absorption, Comprehension -> Skill XP & Crit
  let atk = Math.round(10 + state.level * 2.5 + attrs.strength * 2.4 + bonusAtk);
  let def = Math.round(3 + state.level * 1.2 + attrs.constitution * 1.45 + bonusDef);
  let maxHp = Math.round(90 + state.level * 14 + attrs.constitution * 14 + bonusHp);
  const maxQi = Math.round(40 + state.level * 5 + attrs.boneRoot * 5 + bonusQi);

  // 6. Sect Passives
  if (state.sect.sectId && SECTS[state.sect.sectId]) {
    const sectDef = SECTS[state.sect.sectId];
    let rankMult = 1.0;
    for (const r of sectDef.ranks) {
      if (state.sect.contribution >= r.minContribution) {
        rankMult = r.bonusMult;
      }
    }
    if (sectDef.passiveBonus.atkPct) atk = Math.round(atk * (1 + sectDef.passiveBonus.atkPct * rankMult));
    if (sectDef.passiveBonus.defPct) def = Math.round(def * (1 + sectDef.passiveBonus.defPct * rankMult));
    if (sectDef.passiveBonus.cultivationPct) {
      cultivationMult *= 1 + sectDef.passiveBonus.cultivationPct * rankMult;
    }
  }

  // 7. Spirit Root multipliers (Immortal phase seamlessly amplifies mortal base attributes)
  const rootCultBonus = getSpiritRootCultivationBonus(state.spiritRoot);
  if (state.spiritRoot.awakened) {
    for (const el of ELEMENTS) {
      elementDmg[el] = Math.round(
        (elementDmg[el] + attrs.boneRoot * 0.8) * getSpiritRootElementBonus(state.spiritRoot, el)
      );
    }
  }

  const critRate = Math.min(0.75, bonusCritRate + attrs.comprehension * 0.002 + attrs.agility * 0.0015);
  const dodgeRate = Math.min(0.6, bonusDodgeRate + attrs.agility * 0.003);
  const hitRate = Math.min(0.99, bonusHitRate + attrs.agility * 0.0015);
  const attackSpeed = Math.min(2.6, Number((bonusAttackSpeed + attrs.agility * 0.006).toFixed(2)));

  const cultivationRate = Number(
    ((3.5 + attrs.boneRoot * 0.45 + attrs.comprehension * 0.25) * cultivationMult * rootCultBonus).toFixed(2)
  );
  const skillXpMult = Number((1 + attrs.comprehension * 0.025).toFixed(3));
  const spiritSense =
    state.stage === 'immortal'
      ? Math.round(attrs.comprehension * 4 + attrs.boneRoot * 3 + (state.realmIndex - 12) * 120)
      : 0;

  const totalElDmg = ELEMENTS.reduce((sum, el) => sum + elementDmg[el], 0);
  const combatPower = Math.round(
    atk * 3.2 +
      def * 2.4 +
      maxHp * 0.22 +
      maxQi * 0.3 +
      totalElDmg * 1.8 +
      critRate * 250 +
      dodgeRate * 200 +
      attackSpeed * 60 +
      spiritSense * 1.5
  );

  return {
    maxHp,
    maxQi,
    atk,
    def,
    critRate,
    critDmg: Number(bonusCritDmg.toFixed(2)),
    hitRate,
    dodgeRate,
    attackSpeed,
    cultivationRate,
    skillXpMult,
    elementDmg,
    elementRes,
    combatPower,
    spiritSense,
    attributes: attrs,
  };
}

export function getUnlockedRingCount(realmIndex: number): number {
  const realm = getRealmByIndex(realmIndex);
  return realm.bonuses.extraRingSlots ?? 2;
}

export function getUnlockedTechniqueSlots(realmIndex: number): number {
  const realm = getRealmByIndex(realmIndex);
  return realm.bonuses.techniqueSlots ?? 2;
}
