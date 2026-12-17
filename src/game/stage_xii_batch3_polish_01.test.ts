import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { resolveTitleScreenKeyAction, TitleScreen } from '../components/TitleScreen';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { tickGame } from './systems/engine';
import { addItemToInventory } from './systems/inventorySystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  listSaveSlots,
  SaveSlotInspectionEntry,
  trySaveGameToSlot,
} from './systems/saveSystem';
import {
  attemptV12R29InternalBreakthrough,
  enterVolume12,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import { GameState } from './types';

interface RenderedButtonInfo {
  text: string;
  disabled: boolean;
  className: string;
  onClick?: () => unknown;
}

function extractText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join('');
  }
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
          className: typeof el.props.className === 'string' ? el.props.className : '',
          onClick: typeof el.props.onClick === 'function' ? (el.props.onClick as () => unknown) : undefined,
        });
      }
      if (el.props?.children) {
        visit(el.props.children);
      }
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
    useMemo: (fn: () => unknown) => fn(),
    useCallback: (fn: unknown) => fn,
    useRef: (initial: unknown) => ({ current: initial }),
  };
  try {
    const element = Component(props);
    return collectButtonsFromElementTree(element);
  } finally {
    internals.H = prevH;
  }
}

function findButtonByLabel(buttons: RenderedButtonInfo[], substring: string): RenderedButtonInfo {
  const found = buttons.find((b) => b.text.includes(substring));
  assert.ok(found, `Expected button containing "${substring}" in [${buttons.map((b) => b.text).join(' | ')}]`);
  return found;
}

function installMockStorage(): Map<string, string> {
  const store = new Map<string, string>();
  const mock = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true,
  });
  return store;
}

function createNormalV12State(now = 1_780_000_000_000, withP10 = false): GameState {
  const state = createInitialGameState('UI对齐验证', { now });
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 360;
  state.spiritRoot.awakened = true;
  state.cultivationXp = 1e26;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, now);
  assert.equal(entered.ok, true, `enterVolume12 failed: ${entered.message}`);
  if (withP10) {
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    state.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
    state.unlockedMaps = Array.from(new Set(state.unlockedMaps));
    syncUnlockedMaps(state);
    while (state.volume12!.r29StageId !== 'r29_jidao_deep') {
      const br = attemptV12R29InternalBreakthrough(state, now);
      assert.equal(br.ok, true, br.message);
    }
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
  }
  state.unlockedMaps.push(VOLUME12_ALTAR_FINAL_MAP_ID);
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  return state;
}

function createLockedV12State(now = 1_780_000_000_000, withActiveAltarBattle = false): GameState {
  const state = createNormalV12State(now, withActiveAltarBattle);
  if (withActiveAltarBattle) {
    const trig = triggerAltarFinalBattle(state, 'sages', now);
    assert.equal(trig.ok, true, `triggerAltarFinalBattle failed: ${trig.message}`);
  }
  state.volume12!.v12Corruption = 99.99;
  tickGame(state, 5.0, { now: now + 5000 });
  assert.equal(state.volume12?.endingReached, 'corruption_ending');
  assert.equal(state.volume12?.endingLocked, true);
  if (withActiveAltarBattle) {
    // Domain normalization (ensureV12BadEndingAuthorityNormalized) clears altarFinalBattle.active = false.
    // Pin .active = true in this defensive UI fixture so the active-battle JSX branch renders under writeAccess.allowed === false.
    state.volume12!.altarFinalBattle.nodesRemaining = [true, false, true, true];
    state.volume12!.altarFinalBattle.nodeHp = [100, 0, 100, 100];
    Object.defineProperty(state.volume12!.altarFinalBattle, 'active', {
      configurable: true,
      enumerable: true,
      get: () => true,
      set: () => {},
    });
  }
  return state;
}

describe('Stage XII-BATCH3-POLISH-01: 终局只读状态 UI 视觉对齐', () => {
  it('Volume12View 普通存档：净蚀、祭坛攻击（含碎裂节点保持禁用）、撤回、触发最终战及结局按钮保持原有可用条件', () => {
    const now = 1_780_000_000_000;
    const inactiveState = createNormalV12State(now, true);
    inactiveState.volume12!.v12Corruption = 25;
    const counts = {
      purify: 0,
      pill: [] as string[],
      attackNode: [] as number[],
      retreat: 0,
      triggerBattle: [] as string[],
      resolveEnding: [] as string[],
    };

    const inactiveProps: React.ComponentProps<typeof Volume12View> = {
      state: inactiveState,
      onEnterVolume12: () => {},
      onTravelMap: () => {},
      onPurifyCorruption: () => {
        counts.purify += 1;
      },
      onUsePurifyPill: (pillId) => {
        counts.pill.push(pillId);
      },
      onTriggerAltarBattle: (route) => {
        counts.triggerBattle.push(route);
      },
      onAttackAltarNode: (nodeIdx) => {
        counts.attackNode.push(nodeIdx);
      },
      onRetreatAltarBattle: () => {
        counts.retreat += 1;
      },
      onResolveEnding: (ending) => {
        counts.resolveEnding.push(ending);
      },
    };

    const inactiveHtml = renderToStaticMarkup(React.createElement(Volume12View, inactiveProps));
    assert.equal(inactiveHtml.includes('v12-global-readonly-banner'), false);

    const inactiveButtons = inspectRenderedButtons(Volume12View, inactiveProps);
    const purifyBtn = findButtonByLabel(inactiveButtons, '静心调息');
    const pill1Btn = findButtonByLabel(inactiveButtons, '清源稳神丹');
    const pill2Btn = findButtonByLabel(inactiveButtons, '净世莲心露');
    const forceBtn = findButtonByLabel(inactiveButtons, '路线A·强攻破源');
    const sagesBtn = findButtonByLabel(inactiveButtons, '路线B·借先贤之力');
    // CONTENT-05 P0 fix: seal_darkness now requires the legal 六先贤·诸世镇封 operation,
    // so the seal button stays natively disabled until SEAL_R1–R5 evidence is complete.
    const sealBtn = findButtonByLabel(inactiveButtons, '六先贤·诸世镇封（暂封黑暗）');
    const shatterBtn = findButtonByLabel(inactiveButtons, '结算真结局②·永久破源');

    for (const btn of [purifyBtn, pill1Btn, pill2Btn, forceBtn, sagesBtn, shatterBtn]) {
      assert.equal(btn.disabled, false, `Unlocked button "${btn.text}" must remain enabled`);
      assert.equal(btn.className.includes('cursor-not-allowed'), false);
      btn.onClick?.();
    }
    // Seal button now only invokes onExecuteWorldSeal (never the legacy direct onResolveEnding('seal_darkness')).
    sealBtn.onClick?.();
    assert.equal(counts.purify, 1);
    assert.deepEqual(counts.pill, ['pill_v12_clear_origin_elixir', 'pill_v12_pure_lotus_dew']);
    assert.deepEqual(counts.triggerBattle, ['force', 'sages']);
    assert.deepEqual(counts.resolveEnding, ['shatter_origin']);

    // Active battle branch: intact nodes enabled, shattered node (index 1) stays disabled
    const activeState = createNormalV12State(now, true);
    assert.equal(triggerAltarFinalBattle(activeState, 'force', now).ok, true);
    activeState.volume12!.altarFinalBattle.nodesRemaining[1] = false;
    activeState.volume12!.altarFinalBattle.nodeHp[1] = 0;

    const activeProps = { ...inactiveProps, state: activeState };
    const activeHtml = renderToStaticMarkup(React.createElement(Volume12View, activeProps));
    assert.ok(activeHtml.includes('攻击第 1 枚节点'));
    assert.ok(activeHtml.includes('节点已碎裂'));

    const activeButtons = inspectRenderedButtons(Volume12View, activeProps);
    const node1Btn = findButtonByLabel(activeButtons, '攻击第 1 枚节点');
    const shatteredNodeBtn = findButtonByLabel(activeButtons, '节点已碎裂');
    const retreatBtn = findButtonByLabel(activeButtons, '安全撤回祭坛外围');
    const activeSealBtn = findButtonByLabel(activeButtons, '六先贤·诸世镇封（暂封黑暗）');
    const activeShatterBtn = findButtonByLabel(activeButtons, '结算真结局②·永久破源');

    assert.equal(node1Btn.disabled, false);
    assert.equal(shatteredNodeBtn.disabled, true, 'Shattered node must stay disabled on normal save');
    assert.equal(retreatBtn.disabled, false);
    assert.equal(activeShatterBtn.disabled, false);

    node1Btn.onClick?.();
    shatteredNodeBtn.onClick?.();
    retreatBtn.onClick?.();
    activeSealBtn.onClick?.();
    activeShatterBtn.onClick?.();

    assert.deepEqual(counts.attackNode, [0]);
    assert.equal(counts.retreat, 1);
    assert.deepEqual(counts.resolveEnding, ['shatter_origin', 'shatter_origin']);
  });

  it('Volume12View 终局锁定存档：全部 8 类写操作按钮均为原生 disabled、含视觉禁用样式且点击不触发回调', () => {
    const now = 1_780_000_000_000;
    const lockedInactive = createLockedV12State(now, false);
    const lockedActive = createLockedV12State(now, true);

    let totalCallbacks = 0;
    const bump = () => {
      totalCallbacks += 1;
    };

    const baseCallbacks = {
      onEnterVolume12: bump,
      onTravelMap: bump,
      onPurifyCorruption: bump,
      onUsePurifyPill: bump,
      onTriggerAltarBattle: bump,
      onAttackAltarNode: bump,
      onRetreatAltarBattle: bump,
      onResolveEnding: bump,
    };

    // 1) Inactive battle branch on locked save
    const inactiveProps = { state: lockedInactive, ...baseCallbacks };
    const inactiveHtml = renderToStaticMarkup(React.createElement(Volume12View, inactiveProps));
    assert.ok(inactiveHtml.includes('v12-global-readonly-banner'));
    const inactiveDisabledMatches = inactiveHtml.match(/<button[^>]*disabled=""/g) ?? [];
    assert.ok(inactiveDisabledMatches.length >= 7, 'Expected native disabled="" attributes in locked HTML');

    const inactiveButtons = inspectRenderedButtons(Volume12View, inactiveProps);
    const expectedInactiveLockedLabels = [
      '静心调息',
      '清源稳神丹',
      '净世莲心露',
      '路线A·强攻破源',
      '路线B·借先贤之力',
      '六先贤·诸世镇封（暂封黑暗）',
      '结算真结局②·永久破源',
    ];
    for (const label of expectedInactiveLockedLabels) {
      const btn = findButtonByLabel(inactiveButtons, label);
      assert.equal(btn.disabled, true, `Locked inactive button "${label}" must be natively disabled`);
      assert.ok(btn.className.includes('cursor-not-allowed'), `"${label}" must have cursor-not-allowed`);
      assert.ok(btn.className.includes('opacity-50'), `"${label}" must have reduced contrast opacity-50`);
      assert.equal(btn.className.includes('hover:'), false, `"${label}" must remove hover effects when disabled`);
      btn.onClick?.();
    }

    // 2) Active battle branch on locked save (including intact nodes and shattered node)
    const activeProps = { state: lockedActive, ...baseCallbacks };
    const activeHtml = renderToStaticMarkup(React.createElement(Volume12View, activeProps));
    const activeDisabledMatches = activeHtml.match(/<button[^>]*disabled=""/g) ?? [];
    assert.ok(activeDisabledMatches.length >= 10, 'Expected native disabled="" on all locked active battle buttons');

    const activeButtons = inspectRenderedButtons(Volume12View, activeProps);
    const expectedActiveLockedLabels = [
      '静心调息',
      '清源稳神丹',
      '净世莲心露',
      '攻击第 1 枚节点',
      '节点已碎裂',
      '攻击第 3 枚节点',
      '攻击第 4 枚节点',
      '安全撤回祭坛外围',
      '六先贤·诸世镇封（暂封黑暗）',
      '结算真结局②·永久破源',
    ];
    for (const label of expectedActiveLockedLabels) {
      const btn = findButtonByLabel(activeButtons, label);
      assert.equal(btn.disabled, true, `Locked active button "${label}" must be natively disabled`);
      assert.ok(btn.className.includes('cursor-not-allowed'), `"${label}" must have cursor-not-allowed`);
      assert.ok(btn.className.includes('opacity-50'), `"${label}" must have opacity-50`);
      assert.equal(btn.className.includes('hover:'), false, `"${label}" must remove hover effects when disabled`);
      btn.onClick?.();
    }

    assert.equal(totalCallbacks, 0, 'Clicking disabled buttons on terminal locked save must trigger 0 callbacks');
  });

  it('TitleScreen 旧版单槽兼容分支：普通存档显示「继续修行」与「重开江湖」，终局锁定存档保留「继续修行」并隐藏「重开江湖」', () => {
    let continueCalls = 0;
    let resetCalls = 0;
    let startNewCalls = 0;

    // 1) Normal unlocked single-slot save
    const normalProps: React.ComponentProps<typeof TitleScreen> = {
      hasSave: true,
      savedPlayerName: '清风道友',
      savedRealmName: '真仙境',
      saveLoadStatus: 'VALID',
      onContinue: () => {
        continueCalls += 1;
      },
      onResetAndStart: () => {
        resetCalls += 1;
      },
      onStartNew: () => {
        startNewCalls += 1;
      },
    };
    const normalHtml = renderToStaticMarkup(React.createElement(TitleScreen, normalProps));
    assert.ok(normalHtml.includes('继续修行'));
    assert.ok(normalHtml.includes('重开江湖'));
    assert.equal(normalHtml.includes('legacy-terminal-readonly-banner'), false);

    // 2) Terminal locked single-slot save (TERMINAL_LOCKED_WITH_STATE)
    const lockedProps: React.ComponentProps<typeof TitleScreen> = {
      hasSave: true,
      savedPlayerName: '终局道友',
      savedRealmName: '祭道初成',
      saveLoadStatus: 'TERMINAL_LOCKED_WITH_STATE',
      onContinue: () => {
        continueCalls += 1;
      },
      onResetAndStart: () => {
        resetCalls += 1;
      },
      onStartNew: () => {
        startNewCalls += 1;
      },
    };
    const lockedHtml = renderToStaticMarkup(React.createElement(TitleScreen, lockedProps));
    assert.ok(lockedHtml.includes('继续修行'), 'Locked single-slot save must keep 继续修行 entry');
    assert.equal(lockedHtml.includes('重开江湖'), false, 'Locked single-slot save must hide 重开江湖');
    assert.equal(lockedHtml.includes('覆盖存档并开启'), false);
    assert.ok(lockedHtml.includes('legacy-terminal-readonly-banner'));

    const lockedButtons = inspectRenderedButtons(TitleScreen, lockedProps);
    assert.equal(lockedButtons.some((b) => b.text.includes('重开江湖')), false);
    const continueBtn = findButtonByLabel(lockedButtons, '继续修行');
    assert.equal(continueBtn.disabled, false);
    continueBtn.onClick?.();
    assert.equal(continueCalls, 1);
    assert.equal(resetCalls, 0);
    assert.equal(startNewCalls, 0);

    // 3) Abnormal terminal lock statuses in legacy single-slot mode also cannot abandon/reset
    for (const status of ['TERMINAL_LOCKED_NO_RECOVERABLE_STATE', 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'] as const) {
      const abnormalHtml = renderToStaticMarkup(
        React.createElement(TitleScreen, {
          hasSave: false,
          saveLoadStatus: status,
          saveErrorReason: '终局封存测试',
          onResetAndStart: () => {
            resetCalls += 1;
          },
          onOverwriteCorruptedWithNew: () => {
            resetCalls += 1;
          },
        })
      );
      assert.equal(abnormalHtml.includes('重开江湖'), false);
      assert.equal(abnormalHtml.includes('放弃异常存档并重开'), false);
    }

    // 4) Keyboard resolver contract matches TitleScreen guard (confirmNew suppressed for TERMINAL_LOCKED_WITH_STATE)
    assert.deepEqual(
      resolveTitleScreenKeyAction({
        key: 'Enter',
        isInput: false,
        isAbnormalSave: false,
        confirmNew: false,
        confirmCorruptedReset: false,
        hasSave: true,
        nameInput: '终局道友',
      }),
      { type: 'continue' }
    );
    assert.equal(resetCalls, 0);
    assert.equal(startNewCalls, 0);
  });

  it('TitleScreen 六槽位模式：普通槽与终局锁定槽既有行为保持不变，且锁定槽不能通过 UI 重开覆盖', () => {
    installMockStorage();
    const now = 1_780_000_000_000;
    const normalState = createNormalV12State(now);
    const lockedState = createLockedV12State(now, false);

    assert.equal(trySaveGameToSlot('slot_1', normalState, { now }).ok, true);
    assert.equal(trySaveGameToSlot('slot_2', lockedState, { now }).ok, true);

    const slots: SaveSlotInspectionEntry[] = listSaveSlots(now);
    let resetSlotCalls = 0;

    // 1) Normal slot_1 selected: shows 继续修行 and 重置此槽位
    const htmlSlot1 = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        slots,
        selectedSlotId: 'slot_1',
        onResetSlot: () => {
          resetSlotCalls += 1;
          return { ok: true, message: 'ok' };
        },
      })
    );
    assert.ok(htmlSlot1.includes('继续修行'));
    assert.ok(htmlSlot1.includes('重置此槽位'));

    // 2) Locked slot_2 selected: shows 只读查看存档（终局锁定） and hides 重置此槽位
    let continueSlotCalls = 0;
    const slot2Props: React.ComponentProps<typeof TitleScreen> = {
      slots,
      selectedSlotId: 'slot_2',
      onContinueSlot: () => {
        continueSlotCalls += 1;
        return { ok: true, message: 'ok' };
      },
      onResetSlot: () => {
        resetSlotCalls += 1;
        return { ok: false, message: 'blocked' };
      },
    };
    const htmlSlot2 = renderToStaticMarkup(React.createElement(TitleScreen, slot2Props));
    assert.ok(htmlSlot2.includes('只读查看存档（终局锁定）'));
    assert.equal(htmlSlot2.includes('重置此槽位'), false);

    const slot2Buttons = inspectRenderedButtons(TitleScreen, slot2Props);
    assert.equal(slot2Buttons.some((b) => b.text.includes('重置此槽位')), false);
    assert.equal(slot2Buttons.some((b) => b.text.includes('重开江湖')), false);
    const readOnlyContinueBtn = findButtonByLabel(slot2Buttons, '只读查看存档（终局锁定）');
    assert.equal(readOnlyContinueBtn.disabled, false);
    readOnlyContinueBtn.onClick?.();
    assert.equal(continueSlotCalls, 1);

    // 3) Empty slot_3 still allows creating an independent new save
    const htmlSlot3 = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        slots,
        selectedSlotId: 'slot_3',
      })
    );
    assert.ok(htmlSlot3.includes('在存档 3 新建存档'));
    assert.equal(resetSlotCalls, 0);
  });
});
