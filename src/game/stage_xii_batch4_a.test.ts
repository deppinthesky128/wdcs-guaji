import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { SkillsCraftingView } from '../components/SkillsCraftingView';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from './data/skills';
import { TECHNIQUES } from './data/techniques';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_QUESTS,
  VOLUME12_RECIPES,
  VOLUME12_TECHNIQUES,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  advanceGame,
  startCraftingActivity,
  startGatheringActivity,
  tickGame,
} from './systems/engine';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { acceptQuest, claimQuestReward } from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';
import { MAX_SKILL_LEVEL } from './systems/skillSystem';
import {
  checkV12GatheringAccess,
  checkV12RecipeAuthority,
  enterVolume12,
  getV12ActiveCorruptionResistance,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { GameState, Volume12AuthorityLevel } from './types';

let activeTestWallClock: TestWallClockController | null = null;
afterEach(() => {
  activeTestWallClock?.restore();
  activeTestWallClock = null;
});

interface RenderedButtonInfo {
  text: string;
  disabled: boolean;
  onClick?: () => unknown;
}

function extractText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return extractText((node as { props?: { children?: unknown } }).props?.children);
  }
  return '';
}

function collectButtonsFromElementTree(root: unknown): RenderedButtonInfo[] {
  const buttons: RenderedButtonInfo[] = [];
  const visit = (node: unknown): void => {
    if (!node) return;
    if (Array.isArray(node)) {
      for (const child of node) visit(child);
      return;
    }
    if (typeof node === 'object' && 'type' in node && 'props' in node) {
      const el = node as { type: unknown; props: Record<string, unknown> };
      if (el.type === 'button') {
        buttons.push({
          text: extractText(el.props.children).trim(),
          disabled: Boolean(el.props.disabled),
          onClick: typeof el.props.onClick === 'function' ? (el.props.onClick as () => unknown) : undefined,
        });
      }
      if (el.props?.children) visit(el.props.children);
    }
  };
  visit(root);
  return buttons;
}

function inspectRenderedButtons<P extends object>(
  Component: React.FC<P>,
  props: P
): RenderedButtonInfo[] {
  const internals = (
    React as unknown as {
      __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE?: { H: unknown };
    }
  ).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  assert.ok(internals, 'React internals dispatcher must exist');
  const prevH = internals.H;
  const noopSetter = () => {};
  internals.H = {
    useState: (initial: unknown) => [
      typeof initial === 'function' ? (initial as () => unknown)() : initial,
      noopSetter,
    ],
    useEffect: () => {},
    useMemo: (factory: () => unknown) => factory(),
    useCallback: (cb: unknown) => cb,
    useRef: (initial: unknown) => ({ current: initial }),
  };
  try {
    const tree = Component(props);
    return collectButtonsFromElementTree(tree);
  } finally {
    internals.H = prevH;
  }
}

function setupR29V12State(now = 1_700_000_000_000): GameState {
  const state = createInitialGameState('Batch4A验证', { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.lastSavedAt = now;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  state.unlockedMaps.push('ancient_huang_domain', 'xii_m01_wan_hun_ferry');
  const enterRes = enterVolume12(state, now);
  assert.equal(enterRes.ok, true, `enterVolume12 failed: ${enterRes.message}`);
  for (const sk of [
    'mining',
    'woodcutting',
    'herbalism',
    'hunting',
    'fishing',
    'pillRefining',
    'artifactForging',
  ] as const) {
    state.skills[sk] = {
      level: sk === 'pillRefining' || sk === 'artifactForging' ? MAX_SKILL_LEVEL : 130,
      xp: 0,
    };
  }
  return state;
}

function grantAuthority(state: GameState, target: Volume12AuthorityLevel, now: number): void {
  testPrepareV12AuthorityEvidenceUpTo(state, target, {
    preserveExistingResearchAndDao: false,
    skipMapUnlock: false,
  });
  syncVolume12Progress(state, now);
}

describe('Stage XII-BATCH4-A｜V12 配方解锁、采集权能对称与抗蚀功法落地', () => {
  it('D-B4-01：MAX_SKILL_LEVEL=99 保持冻结且所有 6 条 VOLUME12_RECIPES 均可达，受权能门禁保护', () => {
    assert.equal(MAX_SKILL_LEVEL, 99);
    assert.equal(VOLUME12_RECIPES.length, 6);

    for (const rec of VOLUME12_RECIPES) {
      assert.ok(
        rec.reqLevel <= MAX_SKILL_LEVEL,
        `配方 ${rec.id} 的 reqLevel=${rec.reqLevel} 不得超过 MAX_SKILL_LEVEL(${MAX_SKILL_LEVEL})`
      );
      assert.ok(rec.requiredV12Authority, `配方 ${rec.id} 必须配置 requiredV12Authority`);
    }

    const expectedGates: Record<string, Volume12AuthorityLevel> = {
      craft_v12_clear_origin_elixir: 'P0',
      craft_v12_pure_lotus_dew: 'P2',
      craft_v12_t1_soul_river_blade: 'P1',
      craft_v12_t2_ten_fiends_halberd: 'P3',
      craft_v12_t3_jidao_origin_sword: 'P5',
      craft_v12_t3_void_step_greaves: 'P5',
    };

    const W0 = 1_700_000_000_000;
    const state = setupR29V12State(W0);
    // 准备全部材料
    for (const rec of VOLUME12_RECIPES) {
      for (const ing of rec.ingredients) {
        addItemToInventory(state, ing.itemId, 50);
      }
    }

    // 处于 P0 时，只有 P0 配方可开始，其余高阶配方无论在线或离线均被拒绝
    assert.equal(startCraftingActivity(state, 'craft_v12_clear_origin_elixir', W0).ok, true);
    const blockedIds = [
      'craft_v12_t1_soul_river_blade',
      'craft_v12_pure_lotus_dew',
      'craft_v12_t2_ten_fiends_halberd',
      'craft_v12_t3_jidao_origin_sword',
      'craft_v12_t3_void_step_greaves',
    ];
    let tCursor = W0 + 30_000;
    for (const blockedId of blockedIds) {
      assert.equal(startCraftingActivity(state, blockedId, W0).ok, false);
      state.activity = {
        type: 'crafting',
        recipeId: blockedId,
        skillId: CRAFTING_RECIPES.find((r) => r.id === blockedId)!.skillId,
        progressSec: 0,
      };
      const tickEv = advanceGame(state, 20, { now: tCursor, rng: () => 0.5 });
      assert.equal(tickEv.crafted, false, `未授权配方 ${blockedId} 不得通过 tick 完成`);
      assert.equal(state.activity.type, 'idle');

      state.activity = {
        type: 'crafting',
        recipeId: blockedId,
        skillId: CRAFTING_RECIPES.find((r) => r.id === blockedId)!.skillId,
        progressSec: 0,
      };
      const offRep = calculateAndApplyOfflineProgress(state, 120, {
        windowStartAt: tCursor + 10_000,
        now: tCursor + 130_000,
        rng: () => 0.5,
      });
      tCursor += 140_000;
      assert.ok(offRep);
      const outId = CRAFTING_RECIPES.find((r) => r.id === blockedId)!.outputItemId;
      assert.equal(
        state.inventory.filter((i) => i.itemId === outId).length,
        0,
        `离线炼制 ${blockedId} 在未达权能时不得产出`
      );
      state.activity = { type: 'idle' };
    }

    // 伪造内存 authorityLevel 到 P5 但缺少真实世界证据：fail-closed 仍拒绝
    state.volume12!.authorityLevel = 'P5';
    assert.equal(startCraftingActivity(state, 'craft_v12_t3_jidao_origin_sword', tCursor + 10_000).ok, false);

    // 合法推进到 P5 后，全部 6 条 V12 配方在线可开始、可完成
    grantAuthority(state, 'P5', tCursor + 20_000);
    assert.equal(state.volume12?.authorityLevel, 'P5');
    for (const [id, gate] of Object.entries(expectedGates)) {
      const rec = VOLUME12_RECIPES.find((r) => r.id === id)!;
      assert.equal(rec.requiredV12Authority, gate);
      assert.equal(checkV12RecipeAuthority(state, rec).ok, true);
      tCursor += 40_000;
      const started = startCraftingActivity(state, id, tCursor);
      assert.equal(started.ok, true, `P5 合法状态应可炼制 ${id}: ${started.reason}`);
      let crafted = false;
      for (let step = 1; step <= 30 && !crafted; step++) {
        const ev = advanceGame(state, 1, { now: tCursor + step * 1000, rng: () => 0.5 });
        if (ev.crafted) crafted = true;
      }
      assert.equal(crafted, true, `P5 合法状态应可完成炼制 ${id}`);
    }
  });

  it('R-B4-02：V12 采集在线与离线权能及地图解锁门禁完全一致', () => {
    const W0 = 1_700_000_000_000;
    const state = setupR29V12State(W0);

    // P0 状态：三条入口通道（如 xii_m01 / xii_m04）可采；xii_m10(P2)/xii_m12(P2)/xii_m14(P3)/xii_m18(P5) 均被拒绝
    assert.equal(startGatheringActivity(state, 'gather_v12_soul_sand', W0).ok, true);
    assert.equal(startGatheringActivity(state, 'gather_v12_burial_iron', W0).ok, true);
    for (const actId of [
      'gather_v12_grey_fog_wood',
      'gather_v12_spirit_herb',
      'gather_v12_demon_core_hunt',
      'gather_v12_core_black_gold',
    ]) {
      const res = startGatheringActivity(state, actId, W0);
      assert.equal(res.ok, false, `P0 下不得开始高阶采集 ${actId}`);
    }

    // 若权威够 P6 但目标地图尚未加入 unlockedMaps，checkV12GatheringAccess 仍拦截
    grantAuthority(state, 'P6', W0 + 10_000);
    state.unlockedMaps = state.unlockedMaps.filter((id) => id !== 'xii_m18_myriad_emperor_bastion');
    const blackGoldAct = VOLUME12_GATHERING_ACTIONS.find((a) => a.id === 'gather_v12_core_black_gold')!;
    assert.equal(checkV12GatheringAccess(state, blackGoldAct).ok, false);
    assert.equal(startGatheringActivity(state, 'gather_v12_core_black_gold', W0 + 20_000).ok, false);

    // 即使强行写入 state.activity 并跑离线，离线也与在线一致跳过未解锁采集
    state.activity = {
      type: 'gathering',
      actionId: 'gather_v12_core_black_gold',
      skillId: 'mining',
      progressSec: 0,
    };
    const beforeGold = state.inventory.find((i) => i.itemId === 'mat_v12_core_black_gold')?.quantity ?? 0;
    calculateAndApplyOfflineProgress(state, 300, {
      windowStartAt: W0 + 30_000,
      now: W0 + 330_000,
      rng: () => 0.5,
    });
    const afterGold = state.inventory.find((i) => i.itemId === 'mat_v12_core_black_gold')?.quantity ?? 0;
    assert.equal(afterGold, beforeGold, '未解锁地图的离线采集不得产生收益');

    // 解锁 xii_m18 后，在线与离线均可合法采集
    state.unlockedMaps.push('xii_m18_myriad_emperor_bastion');
    assert.equal(startGatheringActivity(state, 'gather_v12_core_black_gold', W0 + 340_000).ok, true);
    let gathered = false;
    activeTestWallClock = installTestWallClock(W0 + 340_000);
    for (let step = 1; step <= 20 && !gathered; step++) {
      const stepNow = W0 + 340_000 + step * 1000;
      activeTestWallClock.setNow(stepNow);
      const ev = advanceGame(state, 1, { now: stepNow, rng: () => 0.5 });
      if (ev.gathered) gathered = true;
    }
    assert.equal(gathered, true);
  });

  it('D-B4-02 / R-B4-03：三部 V12 抗蚀功法正式入库并可通过主线任务解锁，生效于主动抗蚀', () => {
    const v12TechIds = [
      'tech_immortal_sutra',
      'tech_eternal_immortality',
      'tech_tahua_free_method',
    ] as const;

    for (const id of v12TechIds) {
      const fromV12 = VOLUME12_TECHNIQUES[id];
      const fromGlobal = TECHNIQUES[id];
      assert.ok(fromV12, `VOLUME12_TECHNIQUES 应包含 ${id}`);
      assert.ok(fromGlobal, `全局 TECHNIQUES 应包含 ${id}`);
      assert.equal(fromGlobal.maxLevel, 100);
      assert.equal(fromGlobal.modId, 'perfect_zhetian');
      assert.equal(fromGlobal.stage, 'immortal');
    }

    const W0 = 1_700_000_000_000;
    const state = setupR29V12State(W0);
    grantAuthority(state, 'P2', W0 + 5_000);
    assert.equal(getV12ActiveCorruptionResistance(state), 0);

    const claimBySim = (questId: string) => {
      const def = VOLUME12_QUESTS.find((q) => q.id === questId)!;
      if (def.prereqQuestId && state.quests[def.prereqQuestId]?.status !== 'claimed') {
        state.quests[def.prereqQuestId] = {
          id: def.prereqQuestId,
          status: 'claimed',
          objectives: {},
        } as unknown as GameState['quests'][string];
      }
      if (def.requiredMapId && !state.unlockedMaps.includes(def.requiredMapId)) {
        state.unlockedMaps.push(def.requiredMapId);
      }
      const acc = acceptQuest(state, def.id, { bypassPrereqs: true });
      assert.equal(acc, true, `acceptQuest(${def.id}) failed`);
      state.quests[def.id]!.status = 'completed';
      const cl = claimQuestReward(state, def.id);
      assert.equal(cl.ok, true, `claimQuestReward(${def.id}) failed: ${cl.reason}`);
    };

    // Ch1 终局任务授予 tech_immortal_sutra (+0.25)
    const q1 = VOLUME12_QUESTS.find((q) => q.id === 'q_v12_ch1_03_counterflow_abyss')!;
    assert.equal(q1.rewards.techniqueId, 'tech_immortal_sutra');
    claimBySim(q1.id);
    assert.ok(state.techniques.tech_immortal_sutra, '领取 Ch1 任务奖励后应获得天帝经');
    assert.equal(getV12ActiveCorruptionResistance(state), 0.25);

    // Ch4 任务授予 tech_eternal_immortality (+0.25) 与 tech_tahua_free_method (+0.20)
    const q4a = VOLUME12_QUESTS.find((q) => q.id === 'q_v12_ch4_03_samsara_sea')!;
    const q4b = VOLUME12_QUESTS.find((q) => q.id === 'q_v12_ch4_04_huang_projection')!;
    assert.equal(q4a.rewards.techniqueId, 'tech_eternal_immortality');
    assert.equal(q4b.rewards.techniqueId, 'tech_tahua_free_method');

    claimBySim(q4a.id);
    assert.equal(getV12ActiveCorruptionResistance(state), 0.5);

    claimBySim(q4b.id);
    assert.equal(getV12ActiveCorruptionResistance(state), 0.7);
  });

  it('SkillsCraftingView UI 对齐与 R16 终局锁定档全禁', () => {
    const W0 = 1_700_000_000_000;
    const state = setupR29V12State(W0);
    for (const rec of VOLUME12_RECIPES) {
      for (const ing of rec.ingredients) addItemToInventory(state, ing.itemId, 50);
    }

    // 1. P0 时，artifactForging 卡片中 V12-T1/T2/T3 均显示为权能禁用
    const craftBtnsP0 = inspectRenderedButtons(SkillsCraftingView, {
      mode: 'crafting',
      state,
      preferredSkillId: 'artifactForging',
      onStartGather: () => {},
      onStartCraft: () => {},
      onStopActivity: () => {},
    });
    assert.ok(craftBtnsP0.some((b) => b.disabled && b.text.includes('需第十二卷权能 P1')));
    assert.ok(craftBtnsP0.some((b) => b.disabled && b.text.includes('需第十二卷权能 P5')));

    // 2. mining 采集在 P0 时，XII-18 万帝黑金按钮需权能 P5 禁用，XII-01 沉魂砂可用
    const gatherBtnsP0 = inspectRenderedButtons(SkillsCraftingView, {
      mode: 'skills',
      state,
      preferredSkillId: 'mining',
      onStartGather: () => {},
      onStartCraft: () => {},
      onStopActivity: () => {},
    });
    assert.ok(gatherBtnsP0.some((b) => !b.disabled && b.text === '开始挂机采集'));
    assert.ok(gatherBtnsP0.some((b) => b.disabled && b.text.includes('需第十二卷权能 P5 及区域解锁')));

    // 3. 合法提升到 P5 后，V12-T3 可炼制，P6 的 XII-18 黑金仍禁用
    grantAuthority(state, 'P5', W0 + 10_000);
    state.unlockedMaps = [...VOLUME12_ALL_MAP_IDS];
    const craftBtnsP5 = inspectRenderedButtons(SkillsCraftingView, {
      mode: 'crafting',
      state,
      preferredSkillId: 'artifactForging',
      onStartGather: () => {},
      onStartCraft: () => {},
      onStopActivity: () => {},
    });
    assert.ok(
      craftBtnsP5.some((b) => !b.disabled && b.text === '开始连续制作'),
      'P5 合法状态下应解锁 V12 锻造按钮'
    );

    // 4. R16 坏结局终局只读锁定时，所有采集与炼制按钮均禁用为终局只读已锁定
    state.currentMapId = 'xii_m14_ominous_infection_plain';
    state.volume12!.v12Corruption = 99.99;
    state.volume12!.v12CorruptionLastSettledAt = W0 + 15_000;
    tickGame(state, 5.0, { now: W0 + 20_000 });
    assert.equal(state.volume12?.endingReached, 'corruption_ending');
    assert.equal(state.volume12?.endingLocked, true);
    assert.equal(startGatheringActivity(state, 'gather_v12_soul_sand', W0 + 21_000).ok, false);
    assert.equal(startCraftingActivity(state, 'craft_v12_clear_origin_elixir', W0 + 21_000).ok, false);

    const lockedBtns = inspectRenderedButtons(SkillsCraftingView, {
      mode: 'crafting',
      state,
      preferredSkillId: 'artifactForging',
      onStartGather: () => {},
      onStartCraft: () => {},
      onStopActivity: () => {},
    });
    assert.ok(
      lockedBtns
        .filter((b) => b.text.includes('终局只读已锁定'))
        .every((b) => b.disabled),
      'R16 终局锁定态下所有炼制操作按钮必须为 disabled'
    );
    assert.equal(
      GATHERING_ACTIONS.filter((a) => a.modId === 'perfect_zhetian' && a.id.startsWith('gather_v12_')).length,
      VOLUME12_GATHERING_ACTIONS.length
    );
  });
});
