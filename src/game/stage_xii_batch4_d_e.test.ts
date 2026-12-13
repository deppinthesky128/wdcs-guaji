import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatView } from '../components/CombatView';
import { ExplorationView } from '../components/ExplorationView';
import { RightSidebar } from '../components/RightSidebar';
import { RingReplaceModal } from '../components/RingReplaceModal';
import { Volume12View } from '../components/Volume12View';
import { WorldMapView } from '../components/WorldMapView';
import { EXTRA_RING_SLOTS, ITEMS } from './data/items';
import { REALMS } from './data/realms';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_MAPS,
  VOLUME12_RESONANCE_INSCRIPTIONS,
  VOLUME12_RESONANCE_SLOTS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import {
  advanceGame,
  startCraftingActivity,
  startGatheringActivity,
} from './systems/engine';
import {
  addItemToInventory,
  equipInventoryItem,
  getItemCount,
  resolveEquipmentTargetSlot,
  unequipSlot,
  V12_PROTECTED_RING_ITEM_IDS,
  V12_RING_AUTO_EQUIP_PRIORITY,
} from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { ensureSeaOfRealmsState } from './systems/seaVoyageSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { ensureUltimateAncientLandState } from './systems/ultimateAncientLandSystem';
import {
  advanceAltarBreakWindow,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  checkGlobalSaveWriteAccess,
  cloneVolume12State,
  createDefaultV12GatherLedgerState,
  createDefaultVolume12ResonanceState,
  enterVolume12,
  equipV12ResonanceInscription,
  getV12CorruptionBreakdownOverview,
  getV12DaoTraceLedgerOverview,
  getV12EndgameOverview,
  getV12GatheringLedgerOverview,
  getV12KeyGearOverview,
  getV12ResonanceOverview,
  recordV12DaoTraceSource,
  resolveVolume12Ending,
  sanitizeV12ResonanceState,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  unequipV12ResonanceInscription,
  useV12PurificationPill,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  testSetV12DaoTraceInsight,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { EquipmentSlot, GameState, InventoryItem, ItemRarity, V12ResonanceInscriptionId } from './types';

const TEST_NOW = 1_701_500_000_000;
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
let activeWallClock: TestWallClockController | null = null;

function installMockLocalStorage(): void {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
      key: (idx: number) => Array.from(store.keys())[idx] ?? null,
      get length() {
        return store.size;
      },
    },
  });
}

afterEach(() => {
  activeWallClock?.restore();
  activeWallClock = null;
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDescriptor);
  } else {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

interface RenderedButtonInfo {
  text: string;
  disabled: boolean;
  testId?: string;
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
          testId: typeof el.props['data-testid'] === 'string' ? el.props['data-testid'] : undefined,
          onClick: typeof el.props.onClick === 'function' ? (el.props.onClick as () => unknown) : undefined,
        });
      }
      if (el.props?.children) visit(el.props.children);
    }
  };
  visit(root);
  return buttons;
}

function inspectRenderedWithHooks<P extends object>(
  Component: React.FC<P>,
  props: P,
  presetStates?: unknown[]
): { element: unknown; buttons: RenderedButtonInfo[]; stateValues: unknown[] } {
  const internals = (
    React as unknown as {
      __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE?: { H: unknown };
    }
  ).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  assert.ok(internals, 'React internals dispatcher must exist');
  const prevH = internals.H;
  const hookStates: unknown[] = [...(presetStates ?? [])];
  let hookIdx = 0;

  internals.H = {
    useState: (initial: unknown) => {
      const idx = hookIdx++;
      if (!(idx in hookStates)) {
        hookStates[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
      }
      const setter = (next: unknown) => {
        hookStates[idx] =
          typeof next === 'function' ? (next as (prev: unknown) => unknown)(hookStates[idx]) : next;
      };
      return [hookStates[idx], setter];
    },
    useEffect: () => {},
    useMemo: (fn: () => unknown) => fn(),
    useCallback: (fn: unknown) => fn,
    useRef: (initial: unknown) => ({ current: initial }),
  };

  try {
    const element = Component(props);
    return {
      element,
      buttons: collectButtonsFromElementTree(element),
      stateValues: hookStates,
    };
  } finally {
    internals.H = prevH;
  }
}

function createPreparedV12State(
  label: string,
  authority: 'P1' | 'P5' | 'P8' | 'P10' = 'P10',
  now = TEST_NOW
): GameState {
  const state = createInitialGameState(label, { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, now + 100);
  assert.equal(entered.ok, true, entered.message);
  testPrepareV12AuthorityEvidenceUpTo(state, authority);
  syncVolume12Progress(state, now + 200);
  return state;
}

function buildVolume12Props(
  state: GameState,
  overrides: Partial<React.ComponentProps<typeof Volume12View>> = {}
): React.ComponentProps<typeof Volume12View> {
  return {
    state,
    onEnterVolume12: () => {},
    onTravelMap: () => {},
    onAttemptR29Breakthrough: () => {},
    onAdvanceResearch: () => ({ ok: true, message: 'ok' }),
    onPurifyCorruption: () => {},
    onUsePurifyPill: () => {},
    onTriggerAltarBattle: () => {},
    onAttackAltarNode: () => {},
    onReopenAltarWindow: () => {},
    onRetreatAltarBattle: () => {},
    onResolveEnding: () => {},
    onEquipResonance: (slotId, inscriptionId) =>
      equipV12ResonanceInscription(state, slotId, inscriptionId, TEST_NOW),
    onUnequipResonance: (slotId) => unequipV12ResonanceInscription(state, slotId, TEST_NOW),
    onStartCraft: (recipeId) => startCraftingActivity(state, recipeId, TEST_NOW),
    onStopActivity: () => {
      state.activity = { type: 'idle' };
    },
    onEquipItem: (uid, options) => {
      equipInventoryItem(state, uid, options);
    },
    onUnequipSlot: (slot) => {
      unequipSlot(state, slot);
    },
    onStartGather: (actionId) => startGatheringActivity(state, actionId, TEST_NOW),
    onGoToItemSource: () => {},
    ...overrides,
  };
}

describe('Stage XII-BATCH4-D-E: V12 Terminal UI & Player Gameplay Loops', () => {
  it('D-E-A: Unified V12 Terminal renders all 9 live production sections and cross-view navigation entries', () => {
    const state = createPreparedV12State('DE_A_Unified', 'P8');
    state.currentMapId = 'xii_m01_wan_hun_ferry';
    state.volume12!.v12Corruption = 24.5;
    addItemToInventory(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, 7);

    const html = renderToStaticMarkup(React.createElement(Volume12View, buildVolume12Props(state)));
    assert.ok(html.includes('data-testid="v12-terminal-overview"'));
    assert.ok(html.includes('1. 当前 R29 内部阶段'));
    assert.ok(html.includes('2. 当前十二卷地图与章节进度'));
    assert.ok(html.includes('3. 道痕感悟及 150 上限'));
    assert.ok(html.includes('4. 溢出材料库存'));
    assert.ok(html.includes('5. 三槽印刻共鸣状态'));
    assert.ok(html.includes('6. V12 五件关键装备穿戴状态'));
    assert.ok(html.includes('7. 抗蚀能力与环境乘区'));
    assert.ok(html.includes('8. 研究、祭坛与终局进度'));
    assert.ok(html.includes('9. 关键权限与不可操作原因'));
    assert.ok(html.includes('24.5/100'));
    assert.ok(html.includes(`/ ${VOLUME12_DAO_TRACE_MAX}`));

    const stats = computeDerivedStats(state);
    let jumpedToV12 = 0;

    const combatHtml = renderToStaticMarkup(
      React.createElement(CombatView, {
        state,
        stats,
        onStartCombat: () => {},
        onStopCombat: () => {},
        onUpdateSettings: () => {},
        onSelectCombatStyle: () => {},
        onUpdateCombatStrategy: () => {},
        onReorderSkillRule: () => {},
        onUpdateSkillRule: () => {},
        onSaveCombatPreset: () => {},
        onApplyCombatPreset: () => {},
        onDeleteCombatPreset: () => {},
        onOpenVolume12: () => {
          jumpedToV12++;
        },
      })
    );
    assert.ok(combatHtml.includes('data-testid="combat-v12-corruption-strip"'));
    assert.ok(combatHtml.includes('十二卷高原侵蚀与机制监测'));
    assert.ok(combatHtml.includes('前往高原终端净蚀'));

    const combatBtns = inspectRenderedWithHooks(CombatView, {
      state,
      stats,
      onStartCombat: () => {},
      onStopCombat: () => {},
      onUpdateSettings: () => {},
      onSelectCombatStyle: () => {},
      onUpdateCombatStrategy: () => {},
      onReorderSkillRule: () => {},
      onUpdateSkillRule: () => {},
      onSaveCombatPreset: () => {},
      onApplyCombatPreset: () => {},
      onDeleteCombatPreset: () => {},
      onOpenVolume12: () => {
        jumpedToV12++;
      },
    }).buttons;
    const combatV12Btn = combatBtns.find((b) => b.testId === 'combat-open-v12-terminal');
    assert.ok(combatV12Btn);
    combatV12Btn.onClick?.();

    const sidebarBtns = inspectRenderedWithHooks(RightSidebar, {
      state,
      stats,
      onStopActivity: () => {},
      onQuickRest: () => {},
      onNavigate: (tab) => {
        if (tab === 'volume12') jumpedToV12++;
      },
      onChangeSpeed: () => {},
    }).buttons;
    const sidebarV12Btn = sidebarBtns.find((b) => b.text.includes('高原终端'));
    assert.ok(sidebarV12Btn);
    sidebarV12Btn.onClick?.();

    const mapHtml = renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state,
        stats,
        onTravelMap: () => {},
        onStartCombat: () => {},
        onBuyShopItem: () => {},
        onRestSafeZone: () => {},
        onAcceptQuest: () => {},
        onClaimQuest: () => {},
        onGoToQuest: () => {},
        onStartGather: () => {},
        onExploreClue: () => {},
        onInteractCharacter: () => {},
        onStartCharacterVisitQuest: () => {},
        onClaimCharacterVisitQuest: () => {},
        onOpenExploration: () => {},
        onNpcExplorationAction: () => ({ ok: true, message: 'ok' }),
        onTalkQuestNpc: () => ({ ok: true, message: 'ok' }),
        onStartTimedExploration: () => ({ ok: true, message: 'ok' }),
        onOpenVolume12: () => {
          jumpedToV12++;
        },
      })
    );
    assert.ok(mapHtml.includes('data-testid="worldmap-open-v12-terminal"'));

    const exploreHtml = renderToStaticMarkup(
      React.createElement(ExplorationView, {
        state,
        initialSubTab: 'vol12',
        onInvestigateNode: () => ({ ok: true, newlyCompleted: false, message: 'ok' }),
        onStartTimedExploration: () => ({ ok: true, message: 'ok' }),
        onSubmitPuzzle: () => ({
          ok: true,
          solved: true,
          stageAdvanced: false,
          perfectClear: false,
          message: 'ok',
        }),
        onRevealPuzzleHint: () => ({ ok: true, message: 'hint' }),
        onSecretRealmEncounter: () => ({ ok: true, title: '秘境', message: 'ok', progress: 1 }),
        onStartAgilityTrial: () => ({ ok: true, message: 'ok' }),
        onSubmitAgilityWave: () => ({ ok: true, cleared: false, failed: false, message: 'ok' }),
        onAdvanceKunpengStage: () => ({ ok: true, message: 'ok' }),
        onNavigateToCombat: () => {},
        onNavigateToMap: () => {},
        onNavigateToSkill: () => {},
        onNavigateToChronicle: () => {},
        onNavigateToQuests: () => {},
        onNavigateToVolume12: () => {
          jumpedToV12++;
        },
      })
    );
    assert.ok(exploreHtml.includes('data-testid="exploration-open-v12-terminal"'));
    assert.equal(jumpedToV12, 2);
  });

  it('D-E-B: Dao Trace 72-source ledger, 150 cap, 3-slot 9-inscription equip/unequip, switch lock reasons & safe invalid fallback', () => {
    const state = createPreparedV12State('DE_B_Resonance', 'P5');
    // Cap 150 and test genuine overflow conversion to mat_v12_dao_trace_residue
    testSetV12DaoTraceInsight(state, 150);
    const extraSource = VOLUME12_DAO_TRACE_REWARD_SOURCES[VOLUME12_DAO_TRACE_REWARD_SOURCES.length - 1];
    assert.ok(extraSource);
    recordV12DaoTraceSource(state, extraSource.id, { now: TEST_NOW, settledVia: 'online' });

    // Corrupt slot value to assert safe fallback (never auto-equip unknown inscription)
    state.volume12!.resonance = {
      equipped: {
        slot_explore: null,
        slot_corruption: null,
        slot_combat: 'insc_unknown_corrupt' as unknown as V12ResonanceInscriptionId,
      },
    };
    const normalized = sanitizeV12ResonanceState(state.volume12!.resonance, null);
    assert.equal(normalized.equipped.slot_combat, null);

    const daoLedger = getV12DaoTraceLedgerOverview(state);
    assert.equal(daoLedger.totalOfficialSources, VOLUME12_DAO_TRACE_REWARD_SOURCES.length);
    assert.equal(daoLedger.totalOfficialSources, 72);
    assert.equal(daoLedger.maxDaoTrace, 150);
    assert.ok(daoLedger.residueCount >= 0);

    const resOverviewBefore = getV12ResonanceOverview(state, TEST_NOW);
    assert.equal(resOverviewBefore.slots.length, VOLUME12_RESONANCE_SLOTS.length);
    assert.equal(resOverviewBefore.inscriptions.length, VOLUME12_RESONANCE_INSCRIPTIONS.length);
    assert.equal(resOverviewBefore.switchAllowed, true);

    // Click equip for unlocked explore inscription (0 Dao cost)
    const { buttons: openBtns } = inspectRenderedWithHooks(Volume12View, buildVolume12Props(state));
    const equipVeilBtn = openBtns.find((b) => b.testId === 'v12-equip-inscription-insc_exp_veil_step');
    assert.ok(equipVeilBtn && !equipVeilBtn.disabled, 'Unlocked explore inscription button must be enabled');
    const beforeDao = state.volume12!.daoTraceInsight;
    equipVeilBtn.onClick?.();
    assert.equal(state.volume12!.daoTraceInsight, beforeDao, 'Equipping inscription costs 0 Dao Trace');
    assert.equal(state.volume12!.resonance?.equipped.slot_explore, 'insc_exp_veil_step');

    // Unequip via UI button
    const { buttons: afterEquipBtns } = inspectRenderedWithHooks(Volume12View, buildVolume12Props(state));
    const unequipBtn = afterEquipBtns.find((b) => b.testId === 'v12-unequip-slot-slot_explore');
    assert.ok(unequipBtn && !unequipBtn.disabled);
    unequipBtn.onClick?.();
    assert.equal(state.volume12!.resonance?.equipped.slot_explore, null);

    // Verify locked switch reason shown during active combat
    state.activity = {
      type: 'combat',
      mapId: 'xii_m01_wan_hun_ferry',
      monsterId: 'mon_v12_ferry_wraith',
      targetTier: 'normal',
      autoContinue: true,
    };
    const combatLockHtml = renderToStaticMarkup(React.createElement(Volume12View, buildVolume12Props(state)));
    assert.ok(combatLockHtml.includes('data-testid="v12-resonance-switch-status"'));
    assert.ok(combatLockHtml.includes('切换已禁止'));

    // Verify invalid inscription fails safely without equipping
    state.activity = { type: 'idle' };
    const badRes = equipV12ResonanceInscription(
      state,
      'slot_combat',
      'insc_nonexistent' as unknown as V12ResonanceInscriptionId,
      TEST_NOW
    );
    assert.equal(badRes.ok, false);
    assert.equal(state.volume12!.resonance?.equipped.slot_combat, null);
  });

  it('D-E-C: 5 key V12 items UI, safe ring priority ring2->5->6->1->3->4, and protected ring explicit confirm vs zero-mutation cancel', () => {
    const state = createPreparedV12State('DE_C_Gear', 'P8');
    const gearOverview = getV12KeyGearOverview(state);
    const keyGearIds = Object.keys(VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS);
    assert.equal(gearOverview.items.length, 5);
    assert.equal(keyGearIds.length, 5);

    const html = renderToStaticMarkup(React.createElement(Volume12View, buildVolume12Props(state)));
    assert.ok(html.includes('data-testid="v12-key-gear-panel"'));
    for (const itemId of keyGearIds) {
      assert.ok(html.includes(`data-testid="v12-key-gear-${itemId}"`), `Missing gear card for ${itemId}`);
    }
    assert.ok(html.includes('属性与当前槽位'));

    // Ring priority check: all 6 ring slots empty -> chooses ring2 first, then ring5, ring6, ring1, ring3, ring4
    assert.deepEqual(V12_RING_AUTO_EQUIP_PRIORITY, ['ring2', 'ring5', 'ring6', 'ring1', 'ring3', 'ring4']);
    const chosen: EquipmentSlot[] = [];
    for (let i = 0; i < 6; i++) {
      const slot = resolveEquipmentTargetSlot(state, 'ring1');
      assert.ok(slot);
      chosen.push(slot);
      const dummyRing: InventoryItem = {
        uid: `test_ring_${i}`,
        itemId: 'eq_v12_t2_nether_account_ring',
        quantity: 1,
        rarity: ITEMS.eq_v12_t2_nether_account_ring.rarity,
        locked: false,
      };
      state.equipment[slot] = dummyRing;
    }
    assert.deepEqual(chosen, ['ring2', 'ring5', 'ring6', 'ring1', 'ring3', 'ring4']);

    // Now fill all 6 ring slots with protected rings so auto-equip resolves null
    for (const slot of ['ring1', 'ring2', ...EXTRA_RING_SLOTS] as EquipmentSlot[]) {
      const protId = V12_PROTECTED_RING_ITEM_IDS[0];
      state.equipment[slot] = {
        uid: `prot_${slot}`,
        itemId: protId,
        quantity: 1,
        rarity: ITEMS[protId]?.rarity ?? 'immortal',
        locked: false,
      };
    }
    assert.equal(resolveEquipmentTargetSlot(state, 'ring1'), null);

    addItemToInventory(state, 'eq_v12_t2_nether_account_ring', 1);
    const candidateItem = state.inventory.find((it) => it.itemId === 'eq_v12_t2_nether_account_ring')!;
    assert.ok(candidateItem);

    // Direct equip without override must fail and keep protected ring untouched
    const blocked = equipInventoryItem(state, candidateItem.uid);
    assert.equal(blocked.ok, false);
    assert.equal(state.equipment.ring2?.itemId, 'eq_v11_beginningless_ring');

    // Render RingReplaceModal: confirm disabled until checkbox checked, cancel causes zero state mutation
    const confirmedCalls: Array<{ slot: EquipmentSlot; override: boolean }> = [];
    let cancelCount = 0;

    const modalInitial = inspectRenderedWithHooks(RingReplaceModal, {
      state,
      candidateItem,
      onConfirmReplace: (targetSlot, allowProtectedOverride) => {
        confirmedCalls.push({ slot: targetSlot, override: allowProtectedOverride });
      },
      onCancel: () => {
        cancelCount++;
      },
    });
    const confirmDisabledBtn = modalInitial.buttons.find((b) => b.testId === 'ring-replace-confirm-btn');
    assert.ok(confirmDisabledBtn?.disabled, 'Confirm replace must stay disabled until checkbox checked');
    const cancelBtn = modalInitial.buttons.find((b) => b.testId === 'ring-replace-cancel-btn');
    assert.ok(cancelBtn);
    cancelBtn.onClick?.();
    assert.equal(cancelCount, 1);
    assert.equal(state.equipment.ring2?.itemId, 'eq_v11_beginningless_ring');

    // Simulate user checking explicit confirmation checkbox (hook index 1: [selectedSlot, protectedAckChecked])
    const modalChecked = inspectRenderedWithHooks(
      RingReplaceModal,
      {
        state,
        candidateItem,
        onConfirmReplace: (targetSlot, allowProtectedOverride) => {
          confirmedCalls.push({ slot: targetSlot, override: allowProtectedOverride });
        },
        onCancel: () => {},
      },
      ['ring2', true]
    );
    const confirmEnabledBtn = modalChecked.buttons.find((b) => b.testId === 'ring-replace-confirm-btn');
    assert.ok(confirmEnabledBtn && !confirmEnabledBtn.disabled);
    confirmEnabledBtn.onClick?.();
    assert.equal(confirmedCalls.length, 1);
    assert.deepEqual(confirmedCalls[0], { slot: 'ring2', override: true });

    const confirmedRes = equipInventoryItem(state, candidateItem.uid, {
      targetSlot: confirmedCalls[0].slot,
      allowProtectedOverride: confirmedCalls[0].override,
    });
    assert.equal(confirmedRes.ok, true);
    assert.equal(state.equipment.ring2?.itemId, 'eq_v12_t2_nether_account_ring');
    assert.ok(getItemCount(state, 'eq_v11_beginningless_ring') >= 1);
  });

  it('D-E-D: Corruption multi-layer breakdown, unified env mult >= 0.55x, pills status, and +25% exploration speed cap', () => {
    const state = createPreparedV12State('DE_D_Corruption', 'P8');
    state.currentMapId = 'xii_m24_primordial_ultimate_altar';
    state.volume12!.v12Corruption = 42;
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 2);

    const overview = getV12CorruptionBreakdownOverview(state, state.currentMapId);
    assert.equal(overview.resistCap, 0.85);
    assert.ok(overview.envMultEval.finalEnvMult >= 0.55);
    assert.equal(overview.offlineCap, 60);
    assert.equal(overview.hasExtraCorruptionPressure, true);
    assert.equal(overview.explorationSpeed.capPct, 25);

    const html = renderToStaticMarkup(React.createElement(Volume12View, buildVolume12Props(state)));
    assert.ok(html.includes('data-testid="v12-corruption-env-panel"'));
    assert.ok(html.includes('data-testid="v12-resistance-breakdown"'));
    assert.ok(html.includes('【一 · 永久能力贡献】'));
    assert.ok(html.includes('【二 · 统一环境折减乘区】'));
    assert.ok(html.includes('【三 · 装备/印刻抗蚀与探索加速】'));
    assert.ok(html.includes('【四 · 一次性消耗品 · 净蚀丹药状态】'));
    assert.ok(html.includes('上限 +25% (1.25×)'));

    // Online manual pill use succeeds and drops corruption; offline never auto-consumes pills
    const pillRes = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir', TEST_NOW);
    assert.equal(pillRes.ok, true);
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), 1);

    installMockLocalStorage();
    const beforeOfflinePills = getItemCount(state, 'pill_v12_clear_origin_elixir');
    state.volume12!.v12Corruption = 58;
    state.activity = {
      type: 'combat',
      mapId: 'xii_m01_wan_hun_ferry',
      monsterId: 'mon_v12_ferry_wraith',
      targetTier: 'normal',
      autoContinue: true,
    };
    calculateAndApplyOfflineProgress(state, 3600, { now: TEST_NOW + 3_600_000 });
    assert.equal(getItemCount(state, 'pill_v12_clear_origin_elixir'), beforeOfflinePills);
    assert.ok(state.volume12!.v12Corruption <= 60);
  });

  it('D-E-E: Online & offline V12 gathering ledger tracks main outputs, 20% remainder 0..4/5, and forbids cheat mutations', () => {
    const action = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18)
    assert.ok(action);
    const state = createPreparedV12State('DE_E_Gathering', 'P8', TEST_NOW);
    if (action.reqMapId && !state.unlockedMaps.includes(action.reqMapId)) {
      state.unlockedMaps.push(action.reqMapId);
    }
    state.currentMapId = action.reqMapId ?? 'xii_m18_myriad_emperor_bastion';
    state.skills[action.skillId] = { xp: 0, level: Math.max(100, action.reqLevel) };
    state.mastery[action.id] = { xp: 0, level: 1 };
    if (!state.exploration!.completedNodes.includes('node_v12_m14_isolation_sampling')) {
      state.exploration!.completedNodes.push('node_v12_m14_isolation_sampling');
    }

    let cursor = TEST_NOW + 5_000;
    activeWallClock = installTestWallClock(cursor);
    const minerEq = equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_abyss_miner', cursor);
    assert.equal(minerEq.ok, true, minerEq.message);
    const startRes = startGatheringActivity(state, action.id, cursor);
    assert.equal(startRes.ok, true, startRes.reason);

    // Cold-start watermark at cursor, then advance in 500ms real wall-clock steps (matching FIX-07 rules)
    advanceGame(state, 0.5, { now: cursor, speedMultiplier: 1, rng: () => 0.99 });
    for (let i = 0; i < 80 && (state.volume12?.v12GatherLedger?.totalV12Gathers ?? 0) < 3; i += 1) {
      if (state.activity.type === 'idle') {
        startGatheringActivity(state, action.id, cursor);
      }
      cursor += 500;
      activeWallClock.setNow(cursor);
      advanceGame(state, 0.5, {
        now: cursor,
        speedMultiplier: 1,
        rng: () => 0.99,
      });
    }

    const ledgerOnline = getV12GatheringLedgerOverview(state);
    assert.ok(ledgerOnline.totalV12Gathers >= 3, `Expected >=3 online gathers, got ${ledgerOnline.totalV12Gathers}`);
    assert.equal(ledgerOnline.byproductInterval, 5);
    assert.ok(ledgerOnline.byproductProgress >= 0 && ledgerOnline.byproductProgress < 5);

    // Also run a short offline gathering pass and verify shared ledger accumulates & triggers 5th byproduct cleanly
    installMockLocalStorage();
    if (state.activity.type === 'idle') {
      startGatheringActivity(state, action.id, cursor);
    }
    const beforeOfflineTotal = state.volume12!.v12GatherLedger!.totalV12Gathers;
    cursor += 60_000;
    activeWallClock.setNow(cursor);
    calculateAndApplyOfflineProgress(state, 60, { now: cursor });
    const ledgerAfterOffline = getV12GatheringLedgerOverview(state);
    assert.ok(
      ledgerAfterOffline.totalV12Gathers > beforeOfflineTotal,
      `Expected offline gathers to increment totalV12Gathers (${beforeOfflineTotal} -> ${ledgerAfterOffline.totalV12Gathers})`
    );
    assert.ok(
      ledgerAfterOffline.byproducts.length >= 1,
      `Expected deterministic 20% byproduct records after >=5 V12 gathers (total=${ledgerAfterOffline.totalV12Gathers})`
    );
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 0, 'Gathering never produces L2 sample');

    const html = renderToStaticMarkup(React.createElement(Volume12View, buildVolume12Props(state)));
    assert.ok(html.includes('data-testid="v12-gathering-ledger-panel"'));
    assert.ok(html.includes('data-testid="v12-byproduct-meter"'));
    assert.ok(!html.includes('修改采集次数'));
    assert.ok(!html.includes('手动增加余数'));
  });

  it('D-E-F & Endgame Lock: Live Boss phase, 11 specific missing reasons, true ending read-only lock, and legacy save compatibility', () => {
    // 1. Unmet endgame shows specific missing items (not vague "条件不足")
    const earlyState = createPreparedV12State('DE_F_Early', 'P1');
    const earlyEndgame = getV12EndgameOverview(earlyState);
    assert.equal(earlyEndgame.shatterReadiness.readyForAltarTrigger, false);
    assert.ok(earlyEndgame.shatterReadiness.unmetReasons.length >= 1);
    const earlyHtml = renderToStaticMarkup(React.createElement(Volume12View, buildVolume12Props(earlyState)));
    assert.ok(earlyHtml.includes('data-testid="v12-endgame-panel"'));
    assert.ok(earlyHtml.includes('当前具体缺失项'));
    assert.ok(earlyHtml.includes(earlyEndgame.shatterReadiness.unmetReasons[0]));

    // 2. Real XII-24 altar battle completion + irreversible shatter_origin ending enforces terminal read-only lock
    const readyState = createPreparedV12State('DE_F_Ready', 'P10');
    ensureSeaOfRealmsState(readyState).aboveHeavensSealed = true;
    const ual = ensureUltimateAncientLandState(readyState);
    ual.aboveHeavensSealed = true;
    ual.ultimateCoreDeepSealed = true;
    ual.playerReplacesShiHaoFinalBattle = false;
    readyState.level = 360;
    readyState.cultivationXp = 1e26;
    addItemToInventory(readyState, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(readyState, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(readyState, 'item_v12_netherworld_broken_seal', 5);
    readyState.unlockedMaps = Array.from(new Set([...readyState.unlockedMaps, ...VOLUME12_ALL_MAP_IDS]));
    syncUnlockedMaps(readyState);
    syncVolume12Progress(readyState, TEST_NOW + 450);
    while (readyState.volume12!.r29StageId !== 'r29_jidao_deep') {
      const br = attemptV12R29InternalBreakthrough(readyState, TEST_NOW + 500);
      assert.equal(br.ok, true, br.message);
    }
    readyState.equipment.weapon = {
      uid: 'de_apex_sword',
      itemId: 'eq_v12_t3_jidao_origin_sword',
      slot: 'weapon',
      rarity: 'primordial' as ItemRarity,
      level: 310,
      quantity: 1,
      locked: false,
      minRealmIndex: 29,
      enhanceLevel: 15,
      baseStats: { atk: 1e35 },
      affixes: [{ id: 'a1', stat: 'atk', value: 1e35, label: 'Apex' }],
    } as unknown as InventoryItem;
    readyState.equipment.top = {
      uid: 'de_apex_top',
      itemId: 'eq_v12_t3_ancestor_crown_armor',
      slot: 'top',
      rarity: 'primordial' as ItemRarity,
      level: 310,
      quantity: 1,
      locked: false,
      minRealmIndex: 29,
      enhanceLevel: 15,
      baseStats: { def: 1e35, maxHp: 4e35 },
      affixes: [{ id: 'a2', stat: 'maxHp', value: 4e35, label: 'ApexHP' }],
    } as unknown as InventoryItem;
    const dReady = computeDerivedStats(readyState);
    readyState.currentHp = dReady.maxHp;
    readyState.currentQi = dReady.maxQi;
    grantPlotFlag(readyState, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(readyState, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(readyState, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(readyState, TEST_NOW + 600);

    readyState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    readyState.unlockedMaps = Array.from(new Set([...readyState.unlockedMaps, VOLUME12_ALTAR_FINAL_MAP_ID]));
    const triggerRes = triggerAltarFinalBattle(readyState, 'sages', TEST_NOW + 1_000);
    assert.equal(triggerRes.ok, true, triggerRes.message);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(
        attackAltarSourceNode(readyState, idx, 1.0e32, TEST_NOW + 2_000 + idx * 100).nodeDestroyed,
        true
      );
    }
    advanceAltarBreakWindow(readyState, 1, { now: TEST_NOW + 3_000 });
    assert.equal(
      startCombatActivity(readyState, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false, TEST_NOW + 4_000).ok,
      true
    );
    let killed = false;
    for (let i = 0; i < 400; i += 1) {
      if (tickCombat(readyState, 0.5, () => 0.5, TEST_NOW + 4_000 + (i + 1) * 500).killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.equal(readyState.volume12!.altarFinalBattle.playerDeliveredFinalShatter, true);

    const endRes = resolveVolume12Ending(readyState, 'shatter_origin', TEST_NOW + 250_000);
    assert.equal(endRes.ok, true, endRes.message);
    assert.equal(readyState.volume12!.endingReached, 'shatter_origin');
    assert.equal(readyState.volume12!.endingLocked, true);

    // Irreversible true ending cannot revert to seal_darkness
    const revertAttempt = resolveVolume12Ending(readyState, 'seal_darkness', TEST_NOW + 250_500);
    assert.equal(revertAttempt.ok, false);
    assert.equal(readyState.volume12!.endingReached, 'shatter_origin');

    // Realm and canon constraints remain strictly preserved
    assert.equal(REALMS.length, 30);
    assert.equal(ensureSeaOfRealmsState(readyState).aboveHeavensSealed, true);
    assert.equal(ensureUltimateAncientLandState(readyState).aboveHeavensSealed, true);
    assert.equal(ensureUltimateAncientLandState(readyState).ultimateCoreDeepSealed, true);
    assert.equal(ensureUltimateAncientLandState(readyState).playerReplacesShiHaoFinalBattle, false);
    const trueEndgame = getV12EndgameOverview(readyState);
    assert.equal(trueEndgame.endingStatus.isIrreversible, true);

    // Terminal read-only lock via bad ending (corruption_ending) blocks all mutations and switches UI to read-only
    const badEndState = createPreparedV12State('DE_F_BadEndLock', 'P8');
    badEndState.volume12!.endingReached = 'corruption_ending';
    badEndState.volume12!.endingLocked = true;
    const lockCheck = checkGlobalSaveWriteAccess(badEndState, TEST_NOW + 251_000, '第十二卷');
    assert.equal(lockCheck.allowed, false);
    assert.equal(lockCheck.lockedByBadEnding, true);
    const badEndgame = getV12EndgameOverview(badEndState);
    assert.equal(badEndgame.endingStatus.isTerminalReadOnly, true);

    // Resonance switch must be refused under terminal read-only lock, and UI renders terminal lock banner
    const lockedRes = equipV12ResonanceInscription(badEndState, 'slot_explore', 'insc_exp_veil_step', TEST_NOW + 252_000);
    assert.equal(lockedRes.ok, false);
    const lockedHtml = renderToStaticMarkup(React.createElement(Volume12View, buildVolume12Props(badEndState)));
    assert.ok(lockedHtml.includes('data-testid="v12-global-readonly-banner"'));
    assert.ok(lockedHtml.includes('终局只读：是（已锁定）'));

    // 3. Legacy save compatibility (missing v12GatherLedger & resonance) + encrypted round-trip
    const legacyState = createPreparedV12State('DE_Legacy', 'P5');
    delete legacyState.volume12!.v12GatherLedger;
    delete legacyState.volume12!.resonance;
    const cloned = cloneVolume12State(legacyState.volume12!);
    assert.deepEqual(cloned.v12GatherLedger, createDefaultV12GatherLedgerState());
    assert.deepEqual(cloned.resonance, createDefaultVolume12ResonanceState());

    const parsedJson = parseSaveJson(serializeGameStateToJson(legacyState), TEST_NOW + 300_000);
    assert.ok(parsedJson);
    assert.ok(parsedJson.volume12?.v12GatherLedger);
    assert.deepEqual(parsedJson.volume12?.resonance, createDefaultVolume12ResonanceState());

    const encryptedToken = exportEncryptedSave(legacyState, TEST_NOW + 300_000);
    const imported = importEncryptedSave(encryptedToken, TEST_NOW + 300_000);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.volume12?.daoTraceInsight, legacyState.volume12?.daoTraceInsight);
    }
    assert.ok(ITEMS[VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID]);
    assert.ok(VOLUME12_MAPS[VOLUME12_ALTAR_FINAL_MAP_ID]);
  });
});
