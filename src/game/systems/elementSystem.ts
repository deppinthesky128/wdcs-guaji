import {
  ELEMENT_GENERATES,
  ELEMENT_OVERCOMES,
  ELEMENTS,
  ROOT_COUNT_META,
  ROOT_QUALITY_META,
} from '../data/realms';
import { ElementType, RootQuality, SpiritRootEntry, SpiritRootState } from '../types';

/**
 * Five-element combat multiplier:
 * - Overcoming (相克): +22% damage advantage (strong advantage without making countered matchups impossible)
 * - Being overcome: -12% damage penalty
 * - Generating (相生): +8% harmonic resonance if attacker's element generates defender's or vice versa?
 *   Here generating applies to player's own spirit roots & technique synergy!
 */
export function getElementCombatMultiplier(
  attackElement: ElementType | undefined,
  defenderElement: ElementType | undefined
): { multiplier: number; relation: 'overcome' | 'countered' | 'neutral' } {
  if (!attackElement || !defenderElement) {
    return { multiplier: 1.0, relation: 'neutral' };
  }
  if (ELEMENT_OVERCOMES[attackElement] === defenderElement) {
    return { multiplier: 1.22, relation: 'overcome' };
  }
  if (ELEMENT_OVERCOMES[defenderElement] === attackElement) {
    return { multiplier: 0.88, relation: 'countered' };
  }
  return { multiplier: 1.0, relation: 'neutral' };
}

/**
 * Computes cultivation speed bonus from spirit roots & five-element generating synergy (相生).
 */
export function getSpiritRootCultivationBonus(spiritRoot: SpiritRootState): number {
  if (!spiritRoot.awakened || spiritRoot.roots.length === 0) return 1.0;

  const countMeta = ROOT_COUNT_META[spiritRoot.roots.length] ?? ROOT_COUNT_META[3];
  const avgQualityMult =
    spiritRoot.roots.reduce((acc, r) => acc + ROOT_QUALITY_META[r.quality].absorbMult, 0) /
    spiritRoot.roots.length;

  // Check generating cycle pairs among player's roots (木生火、火生土、土生金、金生水、水生木)
  const owned = new Set(spiritRoot.roots.map((r) => r.element));
  let synergyPairs = 0;
  for (const r of spiritRoot.roots) {
    if (owned.has(ELEMENT_GENERATES[r.element])) {
      synergyPairs += 1;
    }
  }
  const synergyMult = 1 + synergyPairs * 0.08;

  return Number((countMeta.speedMult * avgQualityMult * synergyMult).toFixed(3));
}

/**
 * Computes spell/element damage bonus from spirit roots for a given element.
 */
export function getSpiritRootElementBonus(
  spiritRoot: SpiritRootState,
  element: ElementType
): number {
  if (!spiritRoot.awakened) return 1.0;
  const direct = spiritRoot.roots.find((r) => r.element === element);
  if (direct) {
    return ROOT_QUALITY_META[direct.quality].spellMult * (1 + direct.purity * 0.002);
  }
  // If player owns the generating parent element (e.g., Wood generates Fire), grant +10%
  const parent = ELEMENTS.find((el) => ELEMENT_GENERATES[el] === element);
  if (parent && spiritRoot.roots.some((r) => r.element === parent)) {
    return 1.1;
  }
  return 1.0;
}

const QUALITY_ORDER: RootQuality[] = ['mortal', 'low', 'mid', 'high', 'supreme', 'heavenly'];

export function upgradeSpiritRootQuality(
  root: SpiritRootEntry
): { upgraded: SpiritRootEntry; didUpgrade: boolean } {
  const idx = QUALITY_ORDER.indexOf(root.quality);
  if (idx < 0 || idx >= QUALITY_ORDER.length - 1) {
    return {
      upgraded: { ...root, purity: Math.min(100, root.purity + 5) },
      didUpgrade: root.purity < 100,
    };
  }
  return {
    upgraded: {
      ...root,
      quality: QUALITY_ORDER[idx + 1],
      purity: Math.min(100, root.purity + 12),
    },
    didUpgrade: true,
  };
}

/**
 * Generates an initial Five Elements spirit root roll upon Mortal -> Immortal ascension.
 * Deterministic if rng is supplied.
 */
export function rollSpiritRoots(rng: () => number = Math.random): SpiritRootEntry[] {
  const countRoll = rng();
  let count = 3;
  if (countRoll < 0.14) count = 1;
  else if (countRoll < 0.44) count = 2;
  else if (countRoll < 0.78) count = 3;
  else if (countRoll < 0.92) count = 4;
  else count = 5;

  const pool = [...ELEMENTS];
  const chosen: ElementType[] = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(rng() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }

  return chosen.map((element) => {
    const qRoll = rng();
    let quality: RootQuality = 'low';
    if (qRoll < 0.25) quality = 'low';
    else if (qRoll < 0.65) quality = 'mid';
    else if (qRoll < 0.9) quality = 'high';
    else quality = 'supreme';
    return {
      element,
      quality,
      purity: Math.floor(35 + rng() * 40),
    };
  });
}
