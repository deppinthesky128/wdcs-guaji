import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChronicleView } from '../components/ChronicleView';
import { ExplorationView } from '../components/ExplorationView';
import {
  XI_ALL_CLUE_COMPARES,
  XI_M17_MAP_ID,
} from './data/aboveHeavensSystemsData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES, VOLUME11_MAIN_MAP_CHAIN } from './data/explorationData';
import { MAPS } from './data/maps';
import { HISTORICAL_CLUE_MAP } from './data/worldLore';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  describePlotFlagRequirement,
  isNodePrereqMet,
  resolveNodeFirstPrereqDestination,
  submitPuzzleAttempt,
} from './systems/explorationSystem';
import {
  resolveQuestDestination,
  resolveQuestNavigation,
} from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';
import { GameState } from './types';

function createV11TestState(extraFlags: string[] = [], extraMaps: string[] = []): GameState {
  const state = createInitialGameState('前置引导测试号', { now: Date.now() });
  state.realmIndex = 29;
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  for (const flag of ['flag_v11_above_heavens_coords', 'flag_v11_entered_above_heavens', ...extraFlags]) {
    if (!state.lore.plotFlags.includes(flag)) {
      state.lore.plotFlags.push(flag);
    }
  }
  for (const mapId of [...VOLUME11_MAIN_MAP_CHAIN, ...extraMaps]) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
  }
  if (state.aboveHeavens) {
    state.aboveHeavens.enteredAt = 1_780_000_000_000;
  }
  return state;
}

interface MockElementNode {
  type?: unknown;
  props?: Record<string, unknown>;
}

function renderWithMockHooks<P>(Component: React.FC<P>, props: P): {
  tree: unknown;
  stateValues: unknown[];
} {
  const internals = (
    React as unknown as {
      __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: { H: unknown };
    }
  ).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const prevDispatcher = internals.H;
  const stateValues: unknown[] = [];
  const setters: ((val: unknown) => void)[] = [];
  let hookIdx = 0;

  internals.H = {
    useState: (init: unknown) => {
      const idx = hookIdx++;
      const initial = typeof init === 'function' ? (init as () => unknown)() : init;
      stateValues[idx] = initial;
      if (!setters[idx]) {
        setters[idx] = (next: unknown) => {
          stateValues[idx] =
            typeof next === 'function'
              ? (next as (prev: unknown) => unknown)(stateValues[idx])
              : next;
        };
      }
      return [stateValues[idx], setters[idx]];
    },
    useEffect: (fn: () => void) => {
      fn();
    },
    useMemo: (fn: () => unknown) => fn(),
    useCallback: (fn: unknown) => fn,
    useRef: (init: unknown) => ({ current: init }),
  };

  try {
    const tree = Component(props);
    return { tree, stateValues };
  } finally {
    internals.H = prevDispatcher;
  }
}

function findElementByTestId(node: unknown, testId: string): MockElementNode | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElementByTestId(child, testId);
      if (found) return found;
    }
    return null;
  }
  const el = node as MockElementNode;
  if (el.props?.['data-testid'] === testId) {
    return el;
  }
  if (el.props?.children !== undefined) {
    return findElementByTestId(el.props.children, testId);
  }
  return null;
}

test('V11 Prereq Guidance: isNodePrereqMet & submitPuzzleAttempt format flag_xi_ch1_beneath_embers_synthesis in readable Chinese', () => {
  const state = createV11TestState();
  const s05Node = EXPLORATION_NODE_MAP.node_xi_s05_ember_relay_cache;
  assert.ok(s05Node, 'Expected node_xi_s05_ember_relay_cache to exist');

  const prereq = isNodePrereqMet(state, s05Node, {
    ignoreItemsAndKills: true,
    ignoreOnMap: true,
  });
  assert.equal(prereq.ok, false);
  assert.ok(
    prereq.missingReasons.some((r) => r.includes('上苍史录') && r.includes('余烬之下')),
    `Expected missingReasons to mention 上苍史录 & 余烬之下, got: ${prereq.missingReasons.join(' | ')}`
  );
  for (const r of prereq.missingReasons) {
    assert.ok(
      !r.includes('flag_xi_ch1_beneath_embers_synthesis'),
      `Must NOT expose raw flag_xi_ch1_beneath_embers_synthesis, got: ${r}`
    );
    assert.ok(!r.includes('q_v11_ch1_05_beneath_embers'), `Must NOT expose raw quest id, got: ${r}`);
  }

  const desc = describePlotFlagRequirement('flag_xi_ch1_beneath_embers_synthesis');
  assert.ok(desc.includes('上苍史录') && desc.includes('余烬之下'));
  assert.ok(!desc.includes('flag_xi_'));

  // Sweep all exploration nodes with clean initial flags: zero raw flag_xi_ / flag_v11_ leakage
  const bareState = createInitialGameState('裸标记检查', { now: Date.now() });
  bareState.realmIndex = 29;
  for (const node of EXPLORATION_NODES) {
    const res = isNodePrereqMet(bareState, node, { ignoreItemsAndKills: true, ignoreOnMap: true });
    for (const r of res.missingReasons) {
      assert.ok(!r.includes('flag_xi_'), `Raw flag_xi_ leaked in ${node.id}: ${r}`);
      assert.ok(!r.includes('flag_v11_'), `Raw flag_v11_ leaked in ${node.id}: ${r}`);
    }
  }

  // Puzzle prereq message must also be readable Chinese (e.g. puz_v11_seal_array_calibrate missing flag_v11_purified_mirror_rift)
  const puzRes = submitPuzzleAttempt(state, 'puz_v11_seal_array_calibrate', [
    'step_purify',
    'step_break_shield',
    'step_local_seal',
  ]);
  assert.equal(puzRes.ok, false);
  assert.ok(!puzRes.message.includes('flag_v11_purified_mirror_rift'), `Raw flag in puzzle msg: ${puzRes.message}`);
  assert.ok(puzRes.message.includes('净化') || puzRes.message.includes('上苍之上'));
});

test('V11 Quest Navigation: resolveQuestNavigation routes XI_ALL_CLUE_COMPARES plot_flag quests to chronicle/clues', () => {
  const state = createV11TestState();

  const ch105Nav = resolveQuestNavigation(state, 'q_v11_ch1_05_beneath_embers');
  assert.deepEqual(ch105Nav, {
    tab: 'chronicle',
    chronicleSubTab: 'clues',
    label: '上苍史录',
  });
  assert.deepEqual(resolveQuestDestination(state, 'q_v11_ch1_05_beneath_embers'), ch105Nav);

  // Also verify Ch5 compare quest (objective[1] is plot_flag compare target)
  state.quests.q_v11_ch5_02_gather_history = {
    questId: 'q_v11_ch5_02_gather_history',
    status: 'active',
    progress: [1, 0, 0],
  };
  const ch502Nav = resolveQuestNavigation(state, 'q_v11_ch5_02_gather_history');
  assert.equal(ch502Nav?.tab, 'chronicle');
  assert.equal(ch502Nav?.chronicleSubTab, 'clues');

  // Verify exploration-node plot_flag on V11 quest routes to exploration + mapId (non-XI_M17)
  state.quests.q_v11_ch1_03_two_anomalies = {
    questId: 'q_v11_ch1_03_two_anomalies',
    status: 'active',
    progress: [1, 1, 0, 0, 0, 0],
  };
  const ch103Nav = resolveQuestNavigation(state, 'q_v11_ch1_03_two_anomalies');
  assert.equal(ch103Nav?.tab, 'exploration');
  assert.equal(ch103Nav?.mapId, 'xi_m02_crimson_coast');

  // Verify anomaly-handling plot_flag on q_v11_ch1_03_two_anomalies still routes to aboveHeavens
  state.quests.q_v11_ch1_03_two_anomalies.progress = [1, 1, 1, 0, 0, 0];
  assert.equal(resolveQuestNavigation(state, 'q_v11_ch1_03_two_anomalies')?.tab, 'aboveHeavens');

  // Regression preservation for Ch5-08 & Ch4-07
  assert.equal(resolveQuestNavigation(state, 'q_v11_ch5_08_source_coordinates')?.tab, 'aboveHeavens');
  assert.equal(resolveQuestNavigation(state, 'q_v11_ch4_07_source_echo')?.tab, 'exploration');
});

test('ExplorationView: node_xi_s05_ember_relay_cache renders Chinese prereq + one-click goto buttons (Chronicle & Combat)', () => {
  // 1) Unmet prerequisite: missing flag_xi_ch1_beneath_embers_synthesis
  const unmetState = createV11TestState();
  let chronicleNavCalled: string | undefined;
  let combatNavCalled: { mapId: string; monsterId?: string } | null = null;

  const mkProps = (
    state: GameState,
    overrides: Partial<React.ComponentProps<typeof ExplorationView>> = {}
  ): React.ComponentProps<typeof ExplorationView> => ({
    state,
    initialMapId: 'xi_m01_ember_wasteland',
    onInvestigateNode: () => ({ ok: true, message: 'ok' }),
    onStartTimedExploration: () => ({ ok: true, message: 'ok' }),
    onSubmitPuzzle: () => ({
      ok: true,
      solved: false,
      stageAdvanced: false,
      perfectClear: false,
      message: 'ok',
    }),
    onRevealPuzzleHint: () => ({ ok: true, message: 'ok' }),
    onSecretRealmEncounter: () => ({ ok: true, title: 'ok', message: 'ok', progress: 0 }),
    onStartAgilityTrial: () => ({ ok: true, message: 'ok' }),
    onSubmitAgilityWave: () => ({ ok: true, cleared: false, failed: false, message: 'ok' }),
    onAdvanceKunpengStage: () => ({ ok: true, message: 'ok' }),
    onNavigateToCombat: (mapId, monsterId) => {
      combatNavCalled = { mapId, monsterId };
    },
    onNavigateToMap: () => {},
    onNavigateToSkill: () => {},
    onNavigateToChronicle: (subTab) => {
      chronicleNavCalled = subTab;
    },
    onNavigateToQuests: () => {},
    onNavigateToAboveHeavens: () => {},
    ...overrides,
  });

  const unmetProps = mkProps(unmetState);
  const unmetHtml = renderToStaticMarkup(React.createElement(ExplorationView, unmetProps));
  assert.ok(unmetHtml.includes('上苍史录') && unmetHtml.includes('余烬之下'));
  assert.ok(!unmetHtml.includes('flag_xi_ch1_beneath_embers_synthesis'));
  assert.ok(unmetHtml.includes('data-testid="exploration-node-goto-node_xi_s05_ember_relay_cache"'));
  assert.ok(unmetHtml.includes('前往 · 上苍史录'));

  const { tree: unmetTree } = renderWithMockHooks(ExplorationView, unmetProps);
  const prereqBtn = findElementByTestId(
    unmetTree,
    'exploration-node-goto-node_xi_s05_ember_relay_cache'
  );
  assert.ok(prereqBtn && typeof prereqBtn.props?.onClick === 'function');
  (prereqBtn.props.onClick as () => void)();
  assert.equal(chronicleNavCalled, 'clues');

  // 2) Prerequisite met: flag_xi_ch1_beneath_embers_synthesis + q_v11_ch1_05_beneath_embers claimed
  const readyState = createV11TestState(['flag_xi_ch1_beneath_embers_synthesis']);
  readyState.quests.q_v11_ch1_05_beneath_embers = {
    questId: 'q_v11_ch1_05_beneath_embers',
    status: 'claimed',
    progress: [1],
  };

  const readyProps = mkProps(readyState);
  const readyHtml = renderToStaticMarkup(React.createElement(ExplorationView, readyProps));
  assert.ok(readyHtml.includes('data-testid="exploration-node-goto-node_xi_s05_ember_relay_cache"'));
  assert.ok(readyHtml.includes('前往战斗'));

  const { tree: readyTree } = renderWithMockHooks(ExplorationView, readyProps);
  const combatBtn = findElementByTestId(
    readyTree,
    'exploration-node-goto-node_xi_s05_ember_relay_cache'
  );
  assert.ok(combatBtn && typeof combatBtn.props?.onClick === 'function');
  (combatBtn.props.onClick as () => void)();
  assert.deepEqual(combatNavCalled, { mapId: 'xi_m01_ember_wasteland', monsterId: undefined });

  // 3) Quest-only unmet resolves to quests
  const questOnlyMissingState = createV11TestState(['flag_xi_ch1_beneath_embers_synthesis']);
  const questDest = resolveNodeFirstPrereqDestination(
    questOnlyMissingState,
    EXPLORATION_NODE_MAP.node_xi_s05_ember_relay_cache
  );
  assert.equal(questDest?.type, 'quests');

  // 4) XI_M17 restriction guard
  assert.equal(XI_ALL_CLUE_COMPARES.length > 0, true);
  assert.ok(!readyHtml.includes(XI_M17_MAP_ID));
});

test('ChronicleView: initialSubTab="clues" renders 上苍史录 missing clue titles, map names, and quick map navigation buttons', () => {
  const state = createV11TestState();
  // Partial clues: discover only clue_xi_m01_ember_cataclysm so m02/m04/m03 remain missing for compare_xi_ch1_beneath_embers
  state.lore.discoveredClues = ['clue_xi_m01_ember_cataclysm'];

  let navigatedMapId: string | null = null;
  const props: React.ComponentProps<typeof ChronicleView> = {
    state,
    initialSubTab: 'clues',
    onAcceptClue: () => {},
    onExploreClue: () => {},
    onNavigateToMap: (mapId) => {
      navigatedMapId = mapId;
    },
    onInteractCharacter: () => {},
    onCompleteProjection: () => {},
    onClaimInheritance: () => {},
    onCompareCh1Clues: () => {},
  };

  const html = renderToStaticMarkup(React.createElement(ChronicleView, props));
  assert.ok(html.includes('上苍史录 · 跨区域考证拼合'));
  assert.ok(html.includes('缺少记录：'));

  const m02Clue = HISTORICAL_CLUE_MAP.clue_xi_m02_crimson_env;
  assert.ok(m02Clue);
  const m02MapName = MAPS[m02Clue.mapId].name;
  assert.ok(html.includes(`${m02Clue.title}（${m02MapName}）`));
  assert.ok(html.includes('data-testid="chronicle-clue-goto-clue_xi_m02_crimson_env"'));

  const { tree, stateValues } = renderWithMockHooks(ChronicleView, props);
  assert.equal(stateValues[0], 'clues');
  const gotoBtn = findElementByTestId(tree, 'chronicle-clue-goto-clue_xi_m02_crimson_env');
  assert.ok(gotoBtn && typeof gotoBtn.props?.onClick === 'function');
  (gotoBtn.props.onClick as () => void)();
  assert.equal(navigatedMapId, m02Clue.mapId);
});
