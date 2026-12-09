import { ITEMS } from '../data/items';
import { TEN_FIEND_LIST, TEN_FIENDS, TenFiendStageSpec } from '../data/tenFiendsData';
import {
  GameState,
  TenFiendId,
  TenFiendProgressEntry,
  TenFiendsState,
  TenFiendStage,
} from '../types';
import { countItemInInventory, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { unlockTechnique } from './realmSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export const KUNPENG_INHERITOR_TITLE = '北海踏浪·鲲鹏传人';

export function createInitialTenFiendsState(): TenFiendsState {
  const entries = {} as Record<TenFiendId, TenFiendProgressEntry>;
  for (const def of TEN_FIEND_LIST) {
    entries[def.id] = {
      id: def.id,
      stage: 0,
      rumorDiscovered: false,
      discoveredClues: [],
      masteryTrialCleared: false,
    };
  }
  return {
    qualified: false,
    entries,
  };
}

export function ensureTenFiendsState(state: GameState): TenFiendsState {
  if (!state.tenFiends || !state.tenFiends.entries) {
    state.tenFiends = createInitialTenFiendsState();
  }
  for (const def of TEN_FIEND_LIST) {
    if (!state.tenFiends.entries[def.id]) {
      state.tenFiends.entries[def.id] = {
        id: def.id,
        stage: 0,
        rumorDiscovered: false,
        discoveredClues: [],
        masteryTrialCleared: false,
      };
    }
  }
  return state.tenFiends;
}

export function cloneTenFiendsState(tf?: TenFiendsState): TenFiendsState {
  const base = createInitialTenFiendsState();
  if (!tf) return base;
  const entries = {} as Record<TenFiendId, TenFiendProgressEntry>;
  for (const def of TEN_FIEND_LIST) {
    const src = tf.entries?.[def.id];
    entries[def.id] = src
      ? {
          id: def.id,
          stage: src.stage ?? 0,
          rumorDiscovered: !!src.rumorDiscovered,
          discoveredClues: [...(src.discoveredClues ?? [])],
          masteryTrialCleared: !!src.masteryTrialCleared,
        }
      : base.entries[def.id];
  }
  return {
    qualified: !!tf.qualified,
    entries,
  };
}

/**
 * Synchronizes Ten Fiends codex rumors, qualification, and Kunpeng Stage 1/2 automatic milestones
 * from plotFlags, items, and boss kills.
 * Never grants Stage 5 or unlocks the other 9 fiends prematurely.
 */
export function syncTenFiendsProgress(state: GameState): string[] {
  const events: string[] = [];
  if (!isModEnabled(state, 'perfect_zhetian')) return events;

  const tf = ensureTenFiendsState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);

  // Qualification gate: Volume 2 Trial or Core Ten Fiends stele trace
  if (
    !tf.qualified &&
    (flags.has('flag_v2_ten_fiends_qualified') ||
      flags.has('flag_v2_kunpeng_trial_cleared') ||
      flags.has('flag_v2_core_qualified'))
  ) {
    tf.qualified = true;
    events.push('已获得「太古十凶传承」正式探索资格！可在古迹探索中查览十凶传承殿。');
  }

  // Kunpeng auto milestones (Stage 1 初识 & Stage 2 入门)
  const kp = tf.entries.kunpeng;
  if (
    flags.has('flag_v1_kunpeng_qualified') ||
    flags.has('flag_v2_bh_entered') ||
    flags.has('flag_v2_beihai_outer_cleared')
  ) {
    kp.rumorDiscovered = true;
    if (!kp.discoveredClues.includes('clue_kp_northsea_origin')) {
      kp.discoveredClues.push('clue_kp_northsea_origin');
    }
    if (kp.stage < 1) {
      kp.stage = 1;
      events.push('十凶传承【太古鲲鹏】达到第一阶「初识」！');
    }
  }

  if (
    flags.has('flag_v2_kunpeng_trial_cleared') &&
    countItemInInventory(state, 'item_kunpeng_inheritance_mark') >= 1
  ) {
    kp.rumorDiscovered = true;
    if (!kp.discoveredClues.includes('clue_kp_trial_mark')) {
      kp.discoveredClues.push('clue_kp_trial_mark');
    }
    if (kp.stage < 2) {
      kp.stage = 2;
      events.push('十凶传承【太古鲲鹏】晋升第二阶「入门」，领悟闪避反掠！');
    }
    // Grant exclusive title
    if (state.combatBuild && !state.combatBuild.unlockedTitles.includes(KUNPENG_INHERITOR_TITLE)) {
      state.combatBuild.unlockedTitles.push(KUNPENG_INHERITOR_TITLE);
      if (!state.combatBuild.activeTitle) {
        state.combatBuild.activeTitle = KUNPENG_INHERITOR_TITLE;
      }
      events.push(`获得专属称号【${KUNPENG_INHERITOR_TITLE}】！`);
    }
  }

  // Mastery trial check for Stage 4: defeated kpc_kunpeng_echo
  if (
    (state.codex.monsters['kpc_kunpeng_echo'] ?? 0) >= 1 ||
    state.defeatedBosses.includes('kpc_kunpeng_echo')
  ) {
    kp.masteryTrialCleared = true;
  }

  // Other 9 fiends: strictly rumor/stele traces ONLY (stage stays 0 forever in Volume 2)
  const rumorFlagBindings: {
    flag: string;
    fiendId: TenFiendId;
    clueId: string;
    label: string;
  }[] = [
    {
      flag: 'flag_ten_fiend_rumor_true_dragon',
      fiendId: 'true_dragon',
      clueId: 'trace_bh_true_dragon_stele',
      label: '北海沉渊残碑提及「太古真龙」散手传闻',
    },
    {
      flag: 'flag_ten_fiend_rumor_phoenix',
      fiendId: 'immortal_phoenix',
      clueId: 'trace_kpc_phoenix_feather',
      label: '鲲鹏巢核心古壁发现「不死真凰」涅槃火羽痕迹',
    },
    {
      flag: 'flag_ten_fiend_rumor_sword_grass',
      fiendId: 'nine_leaf_sword_grass',
      clueId: 'trace_kpo_sword_grass_mark',
      label: '外围暗格秘匣中感应到一缕疑似「九叶剑草」斩星剑意',
    },
    {
      flag: 'flag_v2_outer_hall_cleared',
      fiendId: 'celestial_mantis',
      clueId: 'trace_kph_space_ripple',
      label: '外殿空间阵纹中残留「蛄族古祖」虚空波动记录',
    },
    {
      flag: 'flag_v2_trial2_strength_cleared',
      fiendId: 'sky_horn_ant',
      clueId: 'trace_kpt_strength_ant',
      label: '力量试炼古碑尾注提及「天角蚁」力之极尽传说',
    },
    {
      flag: 'flag_hidden_chain_2_tablet',
      fiendId: 'immortal_phoenix',
      clueId: 'trace_gw_phoenix_tablet',
      label: '大荒隐秘断碑铭文载有南荒真凰传闻',
    },
  ];

  for (const b of rumorFlagBindings) {
    if (flags.has(b.flag)) {
      const entry = tf.entries[b.fiendId];
      if (!entry.rumorDiscovered) {
        entry.rumorDiscovered = true;
        events.push(`十凶图谱收录传闻：${b.label}`);
      }
      if (!entry.discoveredClues.includes(b.clueId)) {
        entry.discoveredClues.push(b.clueId);
      }
      // Guarantee non-Kunpeng fiends stay veiled (stage 0) in Volume 2
      if (!TEN_FIENDS[b.fiendId].openInCurrentVolume && entry.stage > 0) {
        entry.stage = 0;
      }
    }
  }

  return events;
}

export interface KunpengAdvanceCheck {
  canAdvance: boolean;
  nextStageSpec?: TenFiendStageSpec;
  reason?: string;
}

export function checkKunpengNextStage(state: GameState): KunpengAdvanceCheck {
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { canAdvance: false, reason: '需启用《完美世界 × 遮天》扩展 Mod' };
  }
  const tf = ensureTenFiendsState(state);
  const kp = tf.entries.kunpeng;
  const def = TEN_FIENDS.kunpeng;
  const nextStageNum = (kp.stage + 1) as Exclude<TenFiendStage, 0>;
  const spec = def.stages.find((s) => s.stage === nextStageNum);

  if (!spec) {
    return { canAdvance: false, reason: '已达当前纪元最高阶段' };
  }
  if (spec.futureLocked) {
    return {
      canAdvance: false,
      nextStageSpec: spec,
      reason: '第五阶「完整传承」将在后续上界仙域篇章开放（需仙王境以上）',
    };
  }
  if (state.realmIndex < spec.minRealmIndex) {
    return {
      canAdvance: false,
      nextStageSpec: spec,
      reason: `境界未达要求（需达到第 ${spec.minRealmIndex + 1} 阶境界）`,
    };
  }
  const flags = new Set(state.lore?.plotFlags ?? []);
  if (spec.requiredFlags?.length) {
    for (const f of spec.requiredFlags) {
      if (!flags.has(f)) {
        return {
          canAdvance: false,
          nextStageSpec: spec,
          reason: `尚未完成前置剧情/试炼条件`,
        };
      }
    }
  }
  if (spec.minFootworkLevel && (state.skills.footwork?.level ?? 1) < spec.minFootworkLevel) {
    return {
      canAdvance: false,
      nextStageSpec: spec,
      reason: `轻功身法技能需达到 Lv.${spec.minFootworkLevel}（当前 Lv.${state.skills.footwork?.level ?? 1}）`,
    };
  }
  if (spec.requiresMasteryTrial && !kp.masteryTrialCleared) {
    return {
      canAdvance: false,
      nextStageSpec: spec,
      reason: '需先在【鲲鹏巢核心区域】击败「太古鲲鹏战意残响」完成精通印证',
    };
  }
  if (spec.requiredItems?.length) {
    for (const req of spec.requiredItems) {
      const owned = countItemInInventory(state, req.itemId);
      if (owned < req.count) {
        const name = ITEMS[req.itemId]?.name ?? req.itemId;
        return {
          canAdvance: false,
          nextStageSpec: spec,
          reason: `缺少 ${name}（${owned}/${req.count}）`,
        };
      }
    }
  }

  return { canAdvance: true, nextStageSpec: spec };
}

/**
 * Advances Kunpeng inheritance to the next growth stage (1 -> 2 -> 3 -> 4).
 * Stage 3 unlocks exclusive techniques tech_kunpeng_swift_step & tech_kunpeng_yinyang_wing.
 * Stage 5 is strictly locked for future high-realm upper-world chapters.
 */
export function advanceKunpengStage(
  state: GameState,
): { ok: boolean; message: string; newStage?: TenFiendStage } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进十凶鲲鹏传承');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  syncTenFiendsProgress(state);
  const check = checkKunpengNextStage(state);
  if (!check.canAdvance || !check.nextStageSpec) {
    return { ok: false, message: check.reason ?? '暂未满足进阶条件' };
  }

  const spec = check.nextStageSpec;
  if (spec.requiredItems?.length) {
    for (const req of spec.requiredItems) {
      if (req.consume) {
        removeItemFromInventory(state, req.itemId, req.count);
      }
    }
  }

  const tf = ensureTenFiendsState(state);
  tf.entries.kunpeng.stage = spec.stage;
  tf.entries.kunpeng.rumorDiscovered = true;

  const unlockedMsgs: string[] = [];
  if (spec.stage >= 3) {
    if (unlockTechnique(state, 'tech_kunpeng_swift_step')) {
      unlockedMsgs.push('【鲲鹏扶摇步】');
    }
    if (unlockTechnique(state, 'tech_kunpeng_yinyang_wing')) {
      unlockedMsgs.push('【太阴太阳化翼诀】');
    }
  }

  const extra = unlockedMsgs.length > 0 ? `，领悟专属功法 ${unlockedMsgs.join('、')}！` : '！';
  return {
    ok: true,
    newStage: spec.stage,
    message: `太古鲲鹏传承晋升至第 ${spec.stage} 阶「${spec.name}」${extra}`,
  };
}

export interface KunpengActiveBonuses {
  stage: TenFiendStage;
  dodgeRate: number;
  attackSpeed: number;
  moveSpeed: number;
  comboRate: number;
  waterAdaptBonus: number;
  agilityToAtkRatio: number;
  kunpengSkillMult: number;
  hasDodgeCounter: boolean;
}

export function getKunpengActiveBonuses(state: GameState): KunpengActiveBonuses {
  const zero: KunpengActiveBonuses = {
    stage: 0,
    dodgeRate: 0,
    attackSpeed: 0,
    moveSpeed: 0,
    comboRate: 0,
    waterAdaptBonus: 0,
    agilityToAtkRatio: 0,
    kunpengSkillMult: 0,
    hasDodgeCounter: false,
  };
  if (!isModEnabled(state, 'perfect_zhetian')) return zero;
  const stage = state.tenFiends?.entries?.kunpeng?.stage ?? 0;
  if (stage <= 0) return zero;

  const spec = TEN_FIENDS.kunpeng.stages.find((s) => s.stage === stage);
  if (!spec) return zero;
  return {
    stage,
    dodgeRate: spec.bonuses.dodgeRate ?? 0,
    attackSpeed: spec.bonuses.attackSpeed ?? 0,
    moveSpeed: spec.bonuses.moveSpeed ?? 0,
    comboRate: spec.bonuses.comboRate ?? 0,
    waterAdaptBonus: spec.bonuses.waterAdaptBonus ?? 0,
    agilityToAtkRatio: spec.bonuses.agilityToAtkRatio ?? 0,
    kunpengSkillMult: spec.bonuses.kunpengSkillMult ?? 0,
    hasDodgeCounter: stage >= 2,
  };
}

export function isBeihaiWaterMap(mapId: string): boolean {
  return (
    mapId === 'kunpeng_nest' ||
    mapId === 'beihai_outer' ||
    mapId === 'kunpeng_outer_nest' ||
    mapId === 'kunpeng_outer_hall' ||
    mapId === 'kunpeng_core_zone' ||
    mapId === 'kunpeng_trial_sanctum' ||
    mapId === 'region_cang'
  );
}
