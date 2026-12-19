import { MAPS, MONSTERS } from '../data/maps';
import type { BossCategory, GameState, MapDefinition, MonsterDefinition } from '../types';
import { getDisplayMap, getDisplayMonster, isModEnabled } from './modSystem';
import { checkV12CopperCoffinLordUnlock } from './volume12System';
import { resolveV12C06CopperCoffinChallengeAccess } from './volume12Content06State';

export const ALL_BOSS_CATEGORIES: readonly BossCategory[] = [
  'zhenxian',
  'jinxian',
  'taiyi',
  'daluo',
  'xianzun',
  'xianwang',
  'quasidi',
  'xiandi',
  'jidao',
  'beyond_jidao',
] as const;

const BOSS_CATEGORY_SET: ReadonlySet<string> = new Set(ALL_BOSS_CATEGORIES);

export const BOSS_CATEGORY_LABELS: Record<BossCategory, string> = {
  zhenxian: '真仙级首领',
  jinxian: '金仙级首领',
  taiyi: '太乙金仙级首领',
  daluo: '大罗金仙级首领',
  xianzun: '仙尊级首领',
  xianwang: '仙王级首领',
  quasidi: '准仙帝级首领',
  xiandi: '仙帝级首领',
  jidao: '祭道级首领',
  beyond_jidao: '祭道之上级首领',
};

/**
 * 第三优先级：原版高阶首领投影/残影兜底映射（严禁囊括 challengeable: false 的原著保护真身）。
 */
export const VANILLA_BOSS_CATEGORY_FALLBACK: Readonly<Record<string, BossCategory>> = {
  exotic_supreme_projection: 'zhenxian',
  anlan_projection: 'zhenxian',
  forbidden_zone_shadow: 'jinxian',
  sea_king_remnant: 'taiyi',
  dark_quasi_emperor_echo: 'daluo',
};

/**
 * 第四优先级：未显式标注分类的 Mod 新增 Boss，按所在地图 recommendedRealmIndex 自动映射。
 */
export const MOD_REALM_BOSS_CATEGORY_MAP: Readonly<Record<number, BossCategory>> = {
  22: 'zhenxian',
  23: 'jinxian',
  24: 'taiyi',
  25: 'daluo',
  26: 'xianzun',
  27: 'xianwang',
  28: 'quasidi',
  29: 'xiandi',
};

export function isBossCategory(value: unknown): value is BossCategory {
  return typeof value === 'string' && BOSS_CATEGORY_SET.has(value);
}

export function sanitizeBossKillCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.floor(value);
}

export function createInitialBossCategoryKills(): Record<BossCategory, number> {
  return {
    zhenxian: 0,
    jinxian: 0,
    taiyi: 0,
    daluo: 0,
    xianzun: 0,
    xianwang: 0,
    quasidi: 0,
    xiandi: 0,
    jidao: 0,
    beyond_jidao: 0,
  };
}

export function sanitizeBossCategoryKills(
  raw: Partial<Record<BossCategory, unknown>> | null | undefined
): Record<BossCategory, number> {
  const result = createInitialBossCategoryKills();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  for (const cat of ALL_BOSS_CATEGORIES) {
    result[cat] = sanitizeBossKillCount((raw as Record<string, unknown>)[cat]);
  }
  return result;
}

export function ensureBossCategoryKills(state: GameState): Record<BossCategory, number> {
  const sanitized = sanitizeBossCategoryKills(
    state.bossCategoryKills as Partial<Record<BossCategory, unknown>> | undefined
  );
  state.bossCategoryKills = sanitized;
  return sanitized;
}

/**
 * 统一首领分类解析函数（在线战斗、离线结算与老存档回填共用唯一真源）：
 * 1. 非 Boss（monster.tier !== 'boss'）返回 undefined；
 * 2. 若 monster.bossCategory 存在合法分类，优先返回；
 * 3. 原版高阶首领投影/残影兜底映射；
 * 4. 确认为 Mod 新增 Boss（monster.modId 存在且有效）时，按所在地图 recommendedRealmIndex（22–29）映射；
 * 5. 其余情况（含未分类原版 Boss、未知地图、非法境界索引）返回 undefined。
 */
export function resolveBossCategory(
  monster: MonsterDefinition | null | undefined,
  mapsRegistry: Record<string, MapDefinition> = MAPS
): BossCategory | undefined {
  if (!monster || monster.tier !== 'boss' || monster.excludeFromBossCategory) {
    return undefined;
  }

  if (isBossCategory(monster.bossCategory)) {
    return monster.bossCategory;
  }

  const vanillaFallback = VANILLA_BOSS_CATEGORY_FALLBACK[monster.id];
  if (vanillaFallback) {
    return vanillaFallback;
  }

  if (!monster.modId) {
    return undefined;
  }

  const map = mapsRegistry[monster.mapId];
  if (!map) {
    return undefined;
  }

  const rec = map.recommendedRealmIndex;
  if (typeof rec !== 'number' || !Number.isInteger(rec)) {
    return undefined;
  }

  return MOD_REALM_BOSS_CATEGORY_MAP[rec];
}

/**
 * 在线战斗与离线挂机共用的首领分类击杀计数入口。
 * 只有可解析出合法 BossCategory 的真 Boss 击杀才会递增对应分类计数；不影响其他分类。
 */
export function recordBossCategoryKill(
  state: GameState,
  monster: MonsterDefinition | null | undefined,
  count = 1
): BossCategory | undefined {
  const killsToAdd = sanitizeBossKillCount(count);
  if (killsToAdd <= 0) {
    return undefined;
  }

  const category = resolveBossCategory(monster);
  if (!category) {
    return undefined;
  }

  const killsMap = ensureBossCategoryKills(state);
  killsMap[category] = (killsMap[category] ?? 0) + killsToAdd;
  return category;
}

/**
 * 老存档兼容迁移：补全 10 分类默认值并从 state.codex.monsters 历史 Boss 击杀中幂等回填（取 Math.max 防止重复相加）。
 */
export function migrateBossCategoryKillsFromCodex(
  rawKills: Partial<Record<BossCategory, unknown>> | null | undefined,
  codexMonsters: Record<string, unknown> | null | undefined,
  monstersRegistry: Record<string, MonsterDefinition> = MONSTERS,
  mapsRegistry: Record<string, MapDefinition> = MAPS
): Record<BossCategory, number> {
  const baseKills = sanitizeBossCategoryKills(rawKills);
  const codexTotals = createInitialBossCategoryKills();

  if (codexMonsters && typeof codexMonsters === 'object' && !Array.isArray(codexMonsters)) {
    for (const [monsterId, rawCount] of Object.entries(codexMonsters)) {
      const safeCount = sanitizeBossKillCount(rawCount);
      if (safeCount <= 0) continue;
      const monster = monstersRegistry[monsterId];
      const cat = resolveBossCategory(monster, mapsRegistry);
      if (!cat) continue;
      codexTotals[cat] += safeCount;
    }
  }

  const migrated = createInitialBossCategoryKills();
  for (const cat of ALL_BOSS_CATEGORIES) {
    migrated[cat] = Math.max(baseKills[cat], codexTotals[cat]);
  }
  return migrated;
}

export interface BreakthroughBossSourceInfo {
  bossId: string;
  bossName: string;
  mapId: string;
  mapName: string;
  mapUnlocked: boolean;
  recommendedRealmIndex: number;
  minRealmIndex: number;
}

/**
 * 为突破界面的「诛灭某类首领」条目筛选当前模式下合法、可挑战且不依赖未到高境界的获取来源。
 * 优先排序已解锁地图；绝不推荐需要更高境界的未来地图或 challengeable === false 对象。
 */
export function getBreakthroughBossSourcesForCategory(
  state: GameState,
  category: BossCategory
): BreakthroughBossSourceInfo[] {
  const sources: BreakthroughBossSourceInfo[] = [];

  for (const monster of Object.values(MONSTERS)) {
    if (
      monster.tier !== 'boss' ||
      (monster as MonsterDefinition & { challengeable?: boolean }).challengeable === false
    ) {
      continue;
    }
    if (monster.modId && !isModEnabled(state, monster.modId)) continue;
    if (resolveBossCategory(monster) !== category) continue;

    const map = MAPS[monster.mapId];
    if (!map) continue;
    if (map.modId && !isModEnabled(state, map.modId)) continue;

    if (monster.prereqBossId && !state.defeatedBosses.includes(monster.prereqBossId)) continue;
    if (monster.id === 'special_boss_copper_coffin_lord') {
      if (!resolveV12C06CopperCoffinChallengeAccess(state).allowed) continue;
      if (!checkV12CopperCoffinLordUnlock(state).unlocked) continue;
    } else if (
      monster.prereqBossIds &&
      monster.prereqBossIds.length > 0 &&
      monster.prereqBossIds.some((id) => !state.defeatedBosses.includes(id))
    ) {
      continue;
    }

    const minRealmIndex = map.unlockCondition?.minRealmIndex ?? 0;
    if (minRealmIndex > state.realmIndex) continue;

    const mapUnlocked = state.unlockedMaps.includes(map.id);
    sources.push({
      bossId: monster.id,
      bossName: getDisplayMonster(state, monster.id)?.name ?? monster.name,
      mapId: map.id,
      mapName: getDisplayMap(state, map.id).name,
      mapUnlocked,
      recommendedRealmIndex: map.recommendedRealmIndex ?? 0,
      minRealmIndex,
    });
  }

  sources.sort((a, b) => {
    if (a.mapUnlocked !== b.mapUnlocked) return a.mapUnlocked ? -1 : 1;
    if (a.minRealmIndex !== b.minRealmIndex) return a.minRealmIndex - b.minRealmIndex;
    return a.recommendedRealmIndex - b.recommendedRealmIndex;
  });

  return sources;
}
