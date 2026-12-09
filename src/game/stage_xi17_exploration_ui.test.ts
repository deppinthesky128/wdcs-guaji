import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationSubTab, ExplorationView } from '../components/ExplorationView';
import { WorldMapView } from '../components/WorldMapView';
import { XI_M17_MAP_ID } from './data/aboveHeavensSystemsData';
import {
  EXPLORATION_PUZZLES,
  getMapExplorationNodes,
  VOLUME1_MAP_CHAIN,
  VOLUME2_MAP_CHAIN,
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_XIANGU_RUINS_CHAIN,
  VOLUME5_BORDERLAND_CHAIN,
  VOLUME6_MAP_CHAIN,
  VOLUME7_MAP_CHAIN,
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME9_MAP_CHAIN,
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME11_ALL_MAP_CHAIN,
  VOLUME11_MAIN_MAP_CHAIN,
} from './data/explorationData';
import { MAPS } from './data/maps';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { GameState } from './types';

function createV11ExplorationTestState(extraFlags: string[] = [], extraMaps: string[] = []): GameState {
  const state = createInitialGameState('上苍探索测试号', { now: Date.now() });
  state.realmIndex = 29;
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });

  for (const flag of ['flag_v11_above_heavens_coords', ...extraFlags]) {
    if (!state.lore.plotFlags.includes(flag)) {
      state.lore.plotFlags.push(flag);
    }
  }
  for (const mapId of [...VOLUME11_MAIN_MAP_CHAIN, ...extraMaps]) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
  }
  return state;
}

function renderExplorationHtml(
  state: GameState,
  opts: { initialMapId?: string; initialSubTab?: ExplorationSubTab } = {}
): string {
  return renderToStaticMarkup(
    React.createElement(ExplorationView, {
      state,
      initialMapId: opts.initialMapId,
      initialSubTab: opts.initialSubTab,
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
      onNavigateToCombat: () => {},
      onNavigateToMap: () => {},
      onNavigateToSkill: () => {},
    })
  );
}

test('V11 Exploration UI: renders exploration-tab-vol11 button after vol10 and switches to 17 main maps excluding XI_M17', () => {
  const state = createV11ExplorationTestState();
  const defaultHtml = renderExplorationHtml(state);

  const vol10Idx = defaultHtml.indexOf('data-testid="exploration-tab-vol10"');
  const vol11Idx = defaultHtml.indexOf('data-testid="exploration-tab-vol11"');
  const tenFiendsIdx = defaultHtml.indexOf('data-testid="exploration-tab-ten-fiends"');

  assert.ok(vol10Idx >= 0, 'Expected exploration-tab-vol10 to be rendered');
  assert.ok(vol11Idx > vol10Idx, 'Expected exploration-tab-vol11 after exploration-tab-vol10');
  assert.ok(tenFiendsIdx > vol11Idx, 'Expected exploration-tab-ten-fiends after exploration-tab-vol11');
  assert.ok(defaultHtml.includes('第十一卷《上苍之上》'), 'Expected vol11 tab label');

  const vol11Html = renderExplorationHtml(state, { initialSubTab: 'vol11' });
  assert.equal(VOLUME11_MAIN_MAP_CHAIN.length, 17);
  assert.ok(VOLUME11_ALL_MAP_CHAIN.includes(XI_M17_MAP_ID));

  assert.ok(vol11Html.includes('古迹探索 · 第十一卷《上苍之上》'));
  assert.ok(
    vol11Html.includes(
      '第十一卷上苍之上 · 余烬之境 / 失落古迹 / 黑暗边缘 / 绝地彼岸 / 终局投影十七处外围探索与公平解谜'
    )
  );
  assert.ok(
    vol11Html.includes(
      '第十一卷《上苍之上》十七处探索路线（白玉锚界台 → 五篇十六域 · 受限参照区不开放常规探索）'
    )
  );

  for (const mapId of VOLUME11_MAIN_MAP_CHAIN) {
    const mapName = MAPS[mapId]?.name;
    assert.ok(mapName, `Expected MAPS entry for ${mapId}`);
    assert.ok(vol11Html.includes(mapName), `Expected vol11 route tree to render ${mapName}`);
  }
  assert.ok(vol11Html.includes('第 17 站'));
  assert.ok(!vol11Html.includes('第 18 站'));

  const restrictedMapName = MAPS[XI_M17_MAP_ID]?.name;
  assert.ok(!vol11Html.includes(XI_M17_MAP_ID), 'Must never expose XI_M17 mapId in ExplorationView');
  if (restrictedMapName) {
    assert.ok(
      !vol11Html.includes(restrictedMapName),
      'Must never expose XI_M17 restricted map name in ExplorationView'
    );
  }
});

test('V11 Exploration UI: initialMapId routes xi_m01 and xi_m10 directly to vol11 with nodes & puzzle entry', () => {
  const m01State = createV11ExplorationTestState();
  const m01Html = renderExplorationHtml(m01State, { initialMapId: 'xi_m01_ember_wasteland' });

  assert.ok(m01Html.includes('古迹探索 · 第十一卷《上苍之上》'));
  assert.ok(m01Html.includes(MAPS.xi_m01_ember_wasteland.name));
  const m01Nodes = getMapExplorationNodes('xi_m01_ember_wasteland');
  assert.ok(m01Nodes.length > 0);
  assert.ok(m01Html.includes('exploration-node-node_v11_outer_mist_patrol'));
  assert.ok(m01Html.includes('灰雾界廊·初探清剿'));
  assert.ok(!m01Html.includes(XI_M17_MAP_ID));

  const m10State = createV11ExplorationTestState(['flag_v11_purified_mirror_rift']);
  const m10Html = renderExplorationHtml(m10State, {
    initialMapId: 'xi_m10_broken_heaven_battlefield',
  });
  assert.ok(m10Html.includes('古迹探索 · 第十一卷《上苍之上》'));
  assert.ok(m10Html.includes(MAPS.xi_m10_broken_heaven_battlefield.name));
  assert.ok(EXPLORATION_PUZZLES.puz_v11_seal_array_calibrate);
  assert.ok(m10Html.includes('exploration-node-node_v11_eerie_stele_puzzle'));
  assert.ok(m10Html.includes('厄碑残殿·封源阵序推演'));
  assert.ok(m10Html.includes('展开古迹解谜'));
  assert.ok(!m10Html.includes(XI_M17_MAP_ID));

  // Verify WorldMapView exposes 前往古迹探索 for formal V11 maps and blocks XI_M17
  m01State.currentMapId = 'xi_m01_ember_wasteland';
  const wmM01Html = renderToStaticMarkup(
    React.createElement(WorldMapView, {
      state: m01State,
      stats: computeDerivedStats(m01State),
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
      onOpenExploration: () => {},
    })
  );
  assert.ok(wmM01Html.includes('第十一卷上苍之上探索'));
  assert.ok(wmM01Html.includes('前往古迹探索'));
});

test('V11 Exploration UI: XI_M17 initialMapId falls back safely to VOLUME11_MAIN_MAP_CHAIN[0] without exposing restricted nodes', () => {
  const state = createV11ExplorationTestState([], [XI_M17_MAP_ID]);
  const fallbackHtml = renderExplorationHtml(state, { initialMapId: XI_M17_MAP_ID });

  assert.ok(fallbackHtml.includes('古迹探索 · 第十一卷《上苍之上》'));
  const hubMapName = MAPS[VOLUME11_MAIN_MAP_CHAIN[0]].name;
  assert.ok(fallbackHtml.includes(hubMapName));
  assert.ok(fallbackHtml.includes('exploration-node-node_v11_hub_briefing'));
  assert.ok(fallbackHtml.includes('白玉锚界台·守灯问询'));

  assert.ok(!fallbackHtml.includes(XI_M17_MAP_ID));
  const restrictedName = MAPS[XI_M17_MAP_ID]?.name;
  if (restrictedName) {
    assert.ok(!fallbackHtml.includes(restrictedName));
  }
  for (const node of getMapExplorationNodes(XI_M17_MAP_ID)) {
    assert.ok(!fallbackHtml.includes(`exploration-node-${node.id}`));
  }

  state.currentMapId = XI_M17_MAP_ID;
  const wmRestrictedHtml = renderToStaticMarkup(
    React.createElement(WorldMapView, {
      state,
      stats: computeDerivedStats(state),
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
      onOpenExploration: () => {},
    })
  );
  assert.ok(!wmRestrictedHtml.includes('前往古迹探索'));
});

test('V11 Exploration UI: zero regression across vol1-vol10, ten_fiends, and journal tabs', () => {
  const state = createV11ExplorationTestState();

  const cases: {
    label: string;
    opts: { initialMapId?: string; initialSubTab?: ExplorationSubTab };
    expectedTitle: string;
  }[] = [
    {
      label: 'vol1',
      opts: { initialMapId: VOLUME1_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第一卷《石村与大荒》',
    },
    {
      label: 'vol2',
      opts: { initialMapId: VOLUME2_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第二卷《北海鲲鹏巢》',
    },
    {
      label: 'vol3',
      opts: { initialMapId: VOLUME3_EIGHT_REGIONS_CHAIN[0] },
      expectedTitle: '古迹探索 · 第三卷《下界八域》',
    },
    {
      label: 'vol4',
      opts: { initialMapId: VOLUME4_PROVINCE_CHAIN[0] },
      expectedTitle: '古迹探索 · 第四卷《三千道州》',
    },
    {
      label: 'xiangu',
      opts: { initialMapId: VOLUME4_XIANGU_RUINS_CHAIN[0] },
      expectedTitle: '古迹探索 · 仙古遗地（四层）',
    },
    {
      label: 'vol5',
      opts: { initialMapId: VOLUME5_BORDERLAND_CHAIN[0] },
      expectedTitle: '古迹探索 · 第五卷《九天帝关》',
    },
    {
      label: 'vol6',
      opts: { initialMapId: VOLUME6_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第六卷《异域王族》',
    },
    {
      label: 'vol7',
      opts: { initialMapId: VOLUME7_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第七卷《边荒烽火》',
    },
    {
      label: 'vol8_immortal',
      opts: { initialMapId: VOLUME8_IMMORTAL_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第八卷《仙域与长生古路》',
    },
    {
      label: 'vol8_burial',
      opts: { initialMapId: VOLUME8_BURIAL_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第八卷《葬土世界》',
    },
    {
      label: 'vol9',
      opts: { initialMapId: VOLUME9_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第九卷《界海·万界沉浮》',
    },
    {
      label: 'vol10',
      opts: { initialMapId: VOLUME10_ALL_MAP_CHAIN[0] },
      expectedTitle: '古迹探索 · 第十卷《堤坝彼岸·终极古地》',
    },
    {
      label: 'ten_fiends',
      opts: { initialSubTab: 'ten_fiends' },
      expectedTitle: '太古十凶传承殿',
    },
    {
      label: 'journal',
      opts: { initialSubTab: 'journal' },
      expectedTitle: '古迹探索 · 第一卷《石村与大荒》',
    },
  ];

  for (const c of cases) {
    const html = renderExplorationHtml(state, c.opts);
    assert.ok(html.includes(c.expectedTitle), `Expected ${c.label} title: ${c.expectedTitle}`);
    assert.ok(
      html.includes('data-testid="exploration-tab-vol11"'),
      `Expected vol11 tab button present while viewing ${c.label}`
    );
    if (c.label === 'journal') {
      assert.ok(html.includes('探索日志'), 'Expected journal tab content rendered');
    }
  }
});
