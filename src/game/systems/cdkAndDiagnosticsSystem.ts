import { MAPS } from '../data/maps';
import { LEGEND_CHARACTERS } from '../data/worldLore';
import { GameState } from '../types';
import { addItemToInventory } from './inventorySystem';
import { isModEnabled, MOD_PACKS } from './modSystem';
import { appendLog } from './questSystem';
import { parseSaveJson, serializeGameStateToJson } from './saveSystem';

export interface CdkDefinition {
  code: string;
  title: string;
  description: string;
  copper?: number;
  spiritStones?: number;
  cultivationXp?: number;
  items?: { itemId: string; count: number }[];
  requiresMod?: boolean;
}

export const CDK_DEFINITIONS: Record<string, CdkDefinition> = {
  WUDAO2026: {
    code: 'WUDAO2026',
    title: '武道启程礼',
    description: '铜钱 +1,500、烤肉 ×10、聚气散 ×3',
    copper: 1500,
    items: [
      { itemId: 'food_roast_meat', count: 10 },
      { itemId: 'pill_qi_gather', count: 3 },
    ],
  },
  CHANGSHENG: {
    code: 'CHANGSHENG',
    title: '长生问道补给',
    description: '铜钱 +3,000、灵石 +15、修为 +5,000、九花玉露丸 ×5',
    copper: 3000,
    spiritStones: 15,
    cultivationXp: 5000,
    items: [{ itemId: 'potion_major_heal', count: 5 }],
  },
  JIANXIA888: {
    code: 'JIANXIA888',
    title: '剑侠江湖补给',
    description: '铜钱 +2,200、青铜矿石 ×10、止血草 ×10、淬体灵液 ×2',
    copper: 2200,
    items: [
      { itemId: 'ore_copper', count: 10 },
      { itemId: 'herb_blood_grass', count: 10 },
      { itemId: 'pill_body_temper', count: 2 },
    ],
  },
  SHICUN666: {
    code: 'SHICUN666',
    title: '石村大荒行囊礼',
    description: '需开启 Mod：太古凶兽骨 ×4、赤血宝药 ×3、荒血锻体丹 ×2',
    copper: 8000,
    requiresMod: true,
    items: [
      { itemId: 'mat_wilderness_bone', count: 4 },
      { itemId: 'herb_baiduan_elixir', count: 3 },
      { itemId: 'pill_wilderness_blood', count: 2 },
    ],
  },
};

export const DEV_CDK_CODE = 'eccoo';
export const DEV_BACKUP_STORAGE_KEY = 'wudao_changshenglu_dev_sandbox_backup_v1';

export function redeemCdkCode(
  state: GameState,
  rawCode: string
): { ok: boolean; unlockedDevMode?: boolean; message: string } {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return { ok: false, message: '请输入有效的兑换码。' };
  }

  // Hidden developer diagnostics unlock code (exact match case-insensitive 'eccoo')
  if (trimmed.toLowerCase() === DEV_CDK_CODE) {
    state.devModeUnlocked = true;
    const msg = '已解锁隐藏【开发诊断】模式！左侧导航已新增「开发诊断」入口（沙盒操作与正式存档严格隔离）。';
    appendLog(state, 'system', msg, 'rare');
    return { ok: true, unlockedDevMode: true, message: msg };
  }

  const normalized = trimmed.toUpperCase();
  const def = CDK_DEFINITIONS[normalized];
  if (!def) {
    return { ok: false, message: '兑换码无效或已过期，请核对后重试。' };
  }

  if (!state.redeemedCdks) state.redeemedCdks = [];
  if (state.redeemedCdks.includes(normalized)) {
    return { ok: false, message: `兑换码【${normalized}】已领取过，不可重复兑换。` };
  }

  if (def.requiresMod && !isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      message: `兑换码【${normalized}】包含扩展包物资，请先在上方启用《完美世界 × 遮天》Mod 后再兑换。`,
    };
  }

  state.redeemedCdks.push(normalized);
  if (def.copper) state.copper += def.copper;
  if (def.spiritStones) state.spiritRoot.spiritStones += def.spiritStones;
  if (def.cultivationXp) state.cultivationXp += def.cultivationXp;
  for (const it of def.items ?? []) {
    addItemToInventory(state, it.itemId, it.count);
  }

  const msg = `兑换成功【${def.title}】：${def.description}！`;
  appendLog(state, 'loot', msg, 'gold');
  return { ok: true, message: msg };
}

export interface SaveIntegrityCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function runSaveIntegrityAudit(state: GameState): SaveIntegrityCheckItem[] {
  const checks: SaveIntegrityCheckItem[] = [];

  checks.push({
    id: 'save_id',
    label: '存档标识与版本号',
    status: state.saveId && state.version >= 1 ? 'pass' : 'fail',
    detail: `saveId=${state.saveId || '缺失'} · version=v${state.version}`,
  });

  const modEnabled = isModEnabled(state, 'perfect_zhetian');
  const modMeta = state.modConfig?.installedMods?.perfect_zhetian;
  checks.push({
    id: 'mod_isolation',
    label: 'Mod 扩展包与基础存档隔离',
    status: state.modConfig && state.modSaves ? 'pass' : 'warn',
    detail: `状态=${modEnabled ? '已启用' : '已停用'} · Mod版本=${modMeta?.version ?? MOD_PACKS.perfect_zhetian.version} · 分桶备份=${state.modSaves?.perfect_zhetian ? '已建立' : '待首次切换/同步'}`,
  });

  const hasValidNumbers =
    Number.isFinite(state.copper) &&
    Number.isFinite(state.cultivationXp) &&
    Number.isFinite(state.currentHp) &&
    Number.isFinite(state.currentQi);
  checks.push({
    id: 'numeric_health',
    label: '核心数值合法性（无 NaN/Infinity）',
    status: hasValidNumbers ? 'pass' : 'fail',
    detail: hasValidNumbers ? '气血、真气、修为与铜钱全部正常' : '检测到异常数值，请修复存档',
  });

  const allCharsRegistered = LEGEND_CHARACTERS.every(
    (c) => typeof (state.lore?.characterStages?.[c.id] ?? 0) === 'number'
  );
  checks.push({
    id: 'character_stages',
    label: '18 位古史人物揭示阶段完整性',
    status: allCharsRegistered ? 'pass' : 'warn',
    detail: `已登记 ${LEGEND_CHARACTERS.length} 位人物，揭示≥1阶共 ${LEGEND_CHARACTERS.filter((c) => (state.lore?.characterStages?.[c.id] ?? 0) >= 1).length} 位`,
  });

  const activeMapSafe = modEnabled || !MAPS[state.currentMapId]?.modId;
  checks.push({
    id: 'map_safety',
    label: '当前地图与活动安全性',
    status: activeMapSafe ? 'pass' : 'fail',
    detail: `currentMap=${state.currentMapId} · activity=${state.activity.type}`,
  });

  const pityCount = Object.keys(state.pityCounters ?? {}).length;
  checks.push({
    id: 'pity_persistence',
    label: '掉落保底计数器持久化',
    status: state.pityCounters ? 'pass' : 'warn',
    detail: `当前已追踪 ${pityCount} 条保底记录`,
  });

  const kpStage = state.tenFiends?.entries?.kunpeng?.stage ?? 0;
  checks.push({
    id: 'stage6_systems',
    label: '第二卷十凶传承与战斗流派完整性',
    status: state.tenFiends && state.combatBuild ? 'pass' : 'warn',
    detail: `当前流派=${state.combatBuild?.activeStyleId ?? '未初始化'} · 方案数=${state.combatBuild?.presets?.length ?? 0} · 鲲鹏阶位=${kpStage}/5`,
  });

  checks.push({
    id: 'offline_autosave',
    label: '离线结算与自动存档防重',
    status: state.offlineMeta && state.autoSaveMeta ? 'pass' : 'warn',
    detail: `自动存档次数=${state.autoSaveMeta?.saveCount ?? 0} · 最近离线结算=${state.offlineMeta?.lastDurationSec ?? 0}秒`,
  });

  return checks;
}

export function cloneStateForSandbox(state: GameState): GameState {
  return structuredClone(state);
}

export function saveSandboxBackup(state: GameState): void {
  try {
    if (!localStorage.getItem(DEV_BACKUP_STORAGE_KEY)) {
      localStorage.setItem(DEV_BACKUP_STORAGE_KEY, serializeGameStateToJson(state));
    }
  } catch {
    // ignore storage errors in non-browser tests
  }
}

export function restoreSandboxBackup(): GameState | null {
  try {
    const raw = localStorage.getItem(DEV_BACKUP_STORAGE_KEY);
    if (!raw) return null;
    localStorage.removeItem(DEV_BACKUP_STORAGE_KEY);
    return parseSaveJson(raw) ?? (JSON.parse(raw) as GameState);
  } catch {
    return null;
  }
}
