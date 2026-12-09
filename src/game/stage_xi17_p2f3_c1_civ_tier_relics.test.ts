import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProgressionViews } from '../components/ProgressionViews';
import { XI_ERA_RELICS_META } from './data/aboveHeavensSystemsData';
import {
  VOLUME11_ITEMS,
  VOLUME11_NODES,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import { VOLUME12_NODES, VOLUME12_QUESTS } from './data/volume12WorldData';
import { EXPLORATION_NODES } from './data/explorationData';
import { MAPS } from './data/maps';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import {
  countXiCivilizationsAtLeastTier,
  enterAboveHeavens,
  resolveXiCivilizationTier,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  formatXiCivTierRequirementHint,
  getQuestAcceptLockHint,
  isValidXiCivTierRequirement,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { GameState, QuestDefinition, XiCivilizationKey } from './types';

function createMockLocalStorage(): Storage {
  const store = new Map<string, string>();
  return {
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
}

function installMockStorage(): void {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMockLocalStorage(),
    configurable: true,
    writable: true,
  });
}

function createV11TestState(name = 'C1测试行者'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 28;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_above_heavens_coords');
  enterAboveHeavens(state, 10_000);
  for (const mapId of Object.keys(MAPS)) {
    if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
  }
  return state;
}

function setCivProgress(
  state: GameState,
  config: Partial<Record<XiCivilizationKey, { indexUnlocked: boolean; researchPoints: number }>>
): void {
  const keys: XiCivilizationKey[] = ['forging', 'formation', 'cultivation', 'life', 'observation'];
  for (const k of keys) {
    const c = config[k];
    state.aboveHeavens!.xiCivilizationProgress![k] = {
      indexUnlocked: c?.indexUnlocked ?? false,
      researchPoints: c?.researchPoints ?? 0,
      discoveredNodeIds: [],
    };
  }
}

function makeSyntheticQuest(
  id: string,
  requiredCivTierCount: unknown,
  overrides: Partial<QuestDefinition> = {}
): QuestDefinition {
  return {
    id,
    title: `测试文明门槛任务-${id}`,
    type: 'side',
    giverNpcId: 'npc_v11_shen_yan',
    description: '测试多规格文明阶数门槛与 UI 一致性。',
    modId: 'perfect_zhetian',
    objectives: [
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚核验', required: 1 },
    ],
    rewards: { copper: 0 },
    ...(requiredCivTierCount !== undefined ? { requiredCivTierCount: requiredCivTierCount as QuestDefinition['requiredCivTierCount'] } : {}),
    ...overrides,
  };
}

function withTemporaryQuest<T>(quest: QuestDefinition, fn: () => T): T {
  QUESTS.push(quest);
  try {
    return fn();
  } finally {
    const idx = QUESTS.indexOf(quest);
    if (idx !== -1) QUESTS.splice(idx, 1);
  }
}

function renderQuestsMarkup(state: GameState): string {
  return renderToStaticMarkup(
    React.createElement(ProgressionViews, {
      tab: 'quests',
      state,
      onToggleTechnique: () => {},
      onUpgradeTechnique: () => {},
      onAcceptQuest: () => {},
      onClaimQuest: () => {},
      onGoToQuest: () => {},
      onJoinSect: () => {},
      onDoSectTask: () => {},
      onBuySectItem: () => {},
      onSelectPet: () => {},
      onUpdateSettings: () => {},
      onToggleModPack: () => {},
      onRedeemCdk: () => ({ ok: true, message: 'ok' }),
      onManualSave: () => ({ ok: true }),
      onImportJson: () => ({ ok: true, message: 'ok' }),
      onSimulateOfflineDemo: () => {},
      onResetSave: () => {},
    })
  );
}

function extractQuestCardHtml(fullHtml: string, questTitle: string): string {
  const marker = `<h2 class="font-serif-title text-base font-bold text-[#F5EFE3]">${questTitle}</h2>`;
  const titleIdx = fullHtml.indexOf(marker);
  assert.notEqual(titleIdx, -1, `Quest card "${questTitle}" not found in ProgressionViews markup`);
  const cardStart = fullHtml.lastIndexOf('<div class="p-4 bg-[#151921]', titleIdx);
  const nextCard = fullHtml.indexOf('<div class="p-4 bg-[#151921]', titleIdx);
  return nextCard === -1 ? fullHtml.slice(cardStart) : fullHtml.slice(cardStart, nextCard);
}

describe('Stage XI-17-P2-F3-C1: Civilization Tier Gate, Safe Plain-Object Guards & DV25-30 Batch Calibration', () => {
  afterEach(() => {
    setActiveSlotSession(null);
  });

  it('7.1 & 7.2: resolveXiCivilizationTier enforces exact 60-point tier-2 boundary, safe plain-object guard, non-mutation & abnormal inputs', () => {
    // Valid tier boundaries
    assert.equal(resolveXiCivilizationTier({ indexUnlocked: true, researchPoints: 0, discoveredNodeIds: [] }), 1);
    assert.equal(resolveXiCivilizationTier({ indexUnlocked: true, researchPoints: 59, discoveredNodeIds: [] }), 1);
    assert.equal(resolveXiCivilizationTier({ indexUnlocked: true, researchPoints: 59.9, discoveredNodeIds: [] }), 1);
    assert.equal(resolveXiCivilizationTier({ indexUnlocked: true, researchPoints: 60, discoveredNodeIds: [] }), 2);
    assert.equal(resolveXiCivilizationTier({ indexUnlocked: true, researchPoints: 85, discoveredNodeIds: [] }), 2);

    // Locked index even with ample points -> 0
    assert.equal(resolveXiCivilizationTier({ indexUnlocked: false, researchPoints: 60, discoveredNodeIds: [] }), 0);
    assert.equal(resolveXiCivilizationTier({ indexUnlocked: false, researchPoints: 120, discoveredNodeIds: [] }), 0);

    // Null prototype (Object.create(null)) and extra unknown fields tolerated cleanly
    const nullProtoEntry = Object.assign(Object.create(null), {
      indexUnlocked: true,
      researchPoints: 60,
      extraUnknownField: 'keep_me',
      tierReached: 3,
    });
    assert.equal(resolveXiCivilizationTier(nullProtoEntry), 2);

    const extraFieldEntry = Object.freeze({
      indexUnlocked: true,
      researchPoints: 45,
      discoveredNodeIds: Object.freeze(['n1']),
      extraNested: { nested: 123 },
    });
    assert.equal(resolveXiCivilizationTier(extraFieldEntry), 1);

    // Invalid inputs & non-plain objects -> 0
    class CustomCiv {
      indexUnlocked = true;
      researchPoints = 99;
    }
    const invalidInputs: unknown[] = [
      null,
      undefined,
      [],
      ['forging'],
      0,
      60,
      '60',
      true,
      false,
      Symbol('entry'),
      new Date(),
      new Map<string, unknown>([['indexUnlocked', true], ['researchPoints', 60]]),
      new Set([60]),
      new CustomCiv(),
      { indexUnlocked: 1, researchPoints: 60 },
      { indexUnlocked: 'true', researchPoints: 60 },
      { indexUnlocked: true, researchPoints: NaN },
      { indexUnlocked: true, researchPoints: Infinity },
      { indexUnlocked: true, researchPoints: -Infinity },
      { indexUnlocked: true, researchPoints: -0.001 },
      { indexUnlocked: true, researchPoints: -10 },
      { indexUnlocked: true, researchPoints: '60' },
      { indexUnlocked: true, tierReached: 3, stage: 2 },
    ];
    for (const bad of invalidInputs) {
      assert.equal(resolveXiCivilizationTier(bad), 0);
    }

    // Throwing getters & throwing Proxy traps -> 0 without crash
    const throwingGetterEntry = {};
    Object.defineProperty(throwingGetterEntry, 'indexUnlocked', {
      enumerable: true,
      get() {
        throw new Error('getter_boom');
      },
    });
    assert.equal(resolveXiCivilizationTier(throwingGetterEntry), 0);

    const throwingResearchEntry = { indexUnlocked: true };
    Object.defineProperty(throwingResearchEntry, 'researchPoints', {
      enumerable: true,
      get() {
        throw new Error('rp_boom');
      },
    });
    assert.equal(resolveXiCivilizationTier(throwingResearchEntry), 0);

    const throwingProtoProxy = new Proxy(
      { indexUnlocked: true, researchPoints: 80 },
      {
        getPrototypeOf() {
          throw new Error('proto_trap');
        },
      }
    );
    assert.equal(resolveXiCivilizationTier(throwingProtoProxy), 0);

    // Input non-mutation check
    const rawSnapshot = { indexUnlocked: true, researchPoints: 59, discoveredNodeIds: ['a'] };
    const before = JSON.stringify(rawSnapshot);
    assert.equal(resolveXiCivilizationTier(rawSnapshot), 1);
    assert.equal(JSON.stringify(rawSnapshot), before);
  });

  it('7.3: countXiCivilizationsAtLeastTier checks Mod state, container safety, 5-key exclusivity & single-entry fault isolation', () => {
    const state = createV11TestState();
    setCivProgress(state, {
      forging: { indexUnlocked: true, researchPoints: 60 },
      formation: { indexUnlocked: true, researchPoints: 75 },
      cultivation: { indexUnlocked: true, researchPoints: 85 },
      life: { indexUnlocked: true, researchPoints: 60 },
      observation: { indexUnlocked: true, researchPoints: 100 },
    });
    assert.equal(countXiCivilizationsAtLeastTier(state, 2), 5);
    assert.equal(countXiCivilizationsAtLeastTier(state, 1), 5);

    // Mod OFF returns 0 even if memory has tier-2 records
    const modOffState = createV11TestState('ModOff');
    setCivProgress(modOffState, {
      forging: { indexUnlocked: true, researchPoints: 90 },
      formation: { indexUnlocked: true, researchPoints: 90 },
      cultivation: { indexUnlocked: true, researchPoints: 90 },
      life: { indexUnlocked: true, researchPoints: 90 },
      observation: { indexUnlocked: true, researchPoints: 90 },
    });
    toggleModPack(modOffState, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(countXiCivilizationsAtLeastTier(modOffState, 1), 0);
    assert.equal(countXiCivilizationsAtLeastTier(modOffState, 2), 0);

    // Re-enable Mod ON, verify 0..4 progression counts
    const progState = createV11TestState('Gradual');
    // Unrelated anomaly/facility fields must NEVER spoof civilization count
    (progState.aboveHeavens!.xiAnomalyRecords ??= {}).anom_xi_m05_stagnant_forge = {
      anomalyId: 'anom_xi_m05_stagnant_forge',
      anomalyType: 'sealing',
      mapId: 'xi_m05_lost_sky_city',
      tierReached: 3,
      updatedAt: 1000,
    };
    (progState.aboveHeavens!.xiFacilityRestorations ??= {}).xi_fac_m05_artisan_hearth = {
      facilityId: 'xi_fac_m05_artisan_hearth',
      mapId: 'xi_m05_lost_sky_city',
      stage: 1,
      maxStage: 1,
      restoredAt: 1000,
    };
    setCivProgress(progState, {});
    assert.equal(countXiCivilizationsAtLeastTier(progState, 2), 0);
    setCivProgress(progState, { forging: { indexUnlocked: true, researchPoints: 60 } });
    assert.equal(countXiCivilizationsAtLeastTier(progState, 2), 1);
    setCivProgress(progState, {
      forging: { indexUnlocked: true, researchPoints: 60 },
      formation: { indexUnlocked: true, researchPoints: 60 },
    });
    assert.equal(countXiCivilizationsAtLeastTier(progState, 2), 2);
    setCivProgress(progState, {
      forging: { indexUnlocked: true, researchPoints: 60 },
      formation: { indexUnlocked: true, researchPoints: 60 },
      observation: { indexUnlocked: true, researchPoints: 60 },
    });
    assert.equal(countXiCivilizationsAtLeastTier(progState, 2), 3);
    setCivProgress(progState, {
      forging: { indexUnlocked: true, researchPoints: 60 },
      formation: { indexUnlocked: true, researchPoints: 60 },
      cultivation: { indexUnlocked: true, researchPoints: 60 },
      observation: { indexUnlocked: true, researchPoints: 60 },
    });
    assert.equal(countXiCivilizationsAtLeastTier(progState, 2), 4);

    // Unknown extra civilization keys are NOT counted
    (progState.aboveHeavens!.xiCivilizationProgress as Record<string, unknown>).extra_fake_civ = {
      indexUnlocked: true,
      researchPoints: 999,
      discoveredNodeIds: [],
    };
    assert.equal(countXiCivilizationsAtLeastTier(progState, 2), 4);

    // Single invalid civ entry degrades to 0 without disrupting remaining valid entries
    const mixedState = createV11TestState('Mixed');
    setCivProgress(mixedState, {
      forging: { indexUnlocked: true, researchPoints: 60 },
      formation: { indexUnlocked: true, researchPoints: 70 },
      cultivation: { indexUnlocked: true, researchPoints: 80 },
      life: { indexUnlocked: true, researchPoints: 20 },
      observation: { indexUnlocked: true, researchPoints: 10 },
    });
    const mixedProgress = mixedState.aboveHeavens!.xiCivilizationProgress!;
    (mixedProgress as Record<string, unknown>).life = ['bad'];
    Object.defineProperty(mixedProgress, 'observation', {
      enumerable: true,
      configurable: true,
      get() {
        throw new Error('obs_boom');
      },
    });
    assert.equal(countXiCivilizationsAtLeastTier(mixedState, 2), 3);
    assert.equal(countXiCivilizationsAtLeastTier(mixedState, 1), 3);

    // Invalid minTier -> 0
    for (const badMinTier of [0, 3, -1, 1.5, NaN, Infinity]) {
      assert.equal(countXiCivilizationsAtLeastTier(state, badMinTier), 0);
    }

    // Missing / corrupt container -> 0 without creating or repairing fields
    const corruptState = createV11TestState('Corrupt');
    delete (corruptState.aboveHeavens as { xiCivilizationProgress?: unknown }).xiCivilizationProgress;
    assert.equal(countXiCivilizationsAtLeastTier(corruptState, 1), 0);
    assert.equal(corruptState.aboveHeavens?.xiCivilizationProgress, undefined);

    corruptState.aboveHeavens!.xiCivilizationProgress = [] as never;
    assert.equal(countXiCivilizationsAtLeastTier(corruptState, 1), 0);

    corruptState.aboveHeavens!.xiCivilizationProgress = new Proxy(
      {},
      {
        getPrototypeOf() {
          throw new Error('container_trap');
        },
      }
    ) as never;
    assert.equal(countXiCivilizationsAtLeastTier(corruptState, 2), 0);

    corruptState.aboveHeavens = undefined;
    assert.equal(countXiCivilizationsAtLeastTier(corruptState, 1), 0);
    assert.equal(corruptState.aboveHeavens, undefined);
  });

  it('7.4: isValidXiCivTierRequirement enforces strict whitelist & fail-closed on every illegal config/Proxy/getter', () => {
    // Valid configs including Object.create(null)
    for (const minCivs of [1, 2, 3, 4, 5]) {
      for (const minTier of [1, 2]) {
        assert.equal(isValidXiCivTierRequirement({ minCivs, minTier }), true);
        assert.equal(
          isValidXiCivTierRequirement(Object.assign(Object.create(null), { minCivs, minTier })),
          true
        );
      }
    }

    // Illegal configs
    class CustomReq {
      minCivs = 3;
      minTier = 2;
    }
    const illegalConfigs: unknown[] = [
      {},
      null,
      undefined,
      [],
      'invalid',
      123,
      true,
      { minCivs: 3 },
      { minTier: 2 },
      { minCivs: 0, minTier: 2 },
      { minCivs: -1, minTier: 2 },
      { minCivs: 6, minTier: 2 },
      { minCivs: 2.5, minTier: 2 },
      { minCivs: 3, minTier: 1.5 },
      { minCivs: 3, minTier: 3 },
      { minCivs: 3, minTier: 0 },
      { minCivs: NaN, minTier: 2 },
      { minCivs: Infinity, minTier: 2 },
      { minCivs: -Infinity, minTier: 2 },
      { minCivs: 3, minTier: NaN },
      { minCivs: '3', minTier: 2 },
      { minCivs: 3, minTier: '2' },
      { minCivs: true, minTier: 2 },
      { minCivs: 3, minTier: false },
      { minCivs: 3, minTier: 2, extra: 1 },
      { minCiv: 3, minTier: 2 },
      { minCivs: 3, minTier: 2, [Symbol('extra')]: true },
      new Date(),
      new Map([['minCivs', 3], ['minTier', 2]]),
      new Set([3, 2]),
      new CustomReq(),
    ];

    const nonEnumReq = { minCivs: 3, minTier: 2 };
    Object.defineProperty(nonEnumReq, 'hiddenExtra', { value: 1, enumerable: false });
    illegalConfigs.push(nonEnumReq);

    const throwingReq = { minTier: 2 };
    Object.defineProperty(throwingReq, 'minCivs', {
      enumerable: true,
      get() {
        throw new Error('req_getter_boom');
      },
    });
    illegalConfigs.push(throwingReq);

    const proxyOwnKeysThrow = new Proxy(
      { minCivs: 3, minTier: 2 },
      {
        ownKeys() {
          throw new Error('ownKeys_trap');
        },
      }
    );
    illegalConfigs.push(proxyOwnKeysThrow);

    const proxyProtoThrow = new Proxy(
      { minCivs: 3, minTier: 2 },
      {
        getPrototypeOf() {
          throw new Error('proto_trap');
        },
      }
    );
    illegalConfigs.push(proxyProtoThrow);

    // Every single illegal config must fail-closed in validator, canAcceptQuest & acceptQuest
    const state = createV11TestState('IllegalGateChecker');
    setCivProgress(state, {
      forging: { indexUnlocked: true, researchPoints: 100 },
      formation: { indexUnlocked: true, researchPoints: 100 },
      cultivation: { indexUnlocked: true, researchPoints: 100 },
      life: { indexUnlocked: true, researchPoints: 100 },
      observation: { indexUnlocked: true, researchPoints: 100 },
    });

    for (let i = 0; i < illegalConfigs.length; i++) {
      const cfg = illegalConfigs[i];
      if (cfg === undefined) continue;
      assert.equal(isValidXiCivTierRequirement(cfg), false, `Illegal config #${i} unexpectedly passed`);
      const q = makeSyntheticQuest(`q_test_illegal_civ_${i}`, cfg);
      withTemporaryQuest(q, () => {
        assert.equal(canAcceptQuest(state, q.id), false, `canAcceptQuest must reject illegal config #${i}`);
        assert.equal(acceptQuest(state, q.id), false, `acceptQuest must reject illegal config #${i}`);
        assert.equal(getQuestAcceptLockHint(state, q), '文明门槛配置异常，暂不可接取');
      });
    }
  });

  it('7.5: ProgressionViews.tsx dynamic UI lock hints & real rendered output match canAcceptQuest across 1/1, 2/1, 3/2, 5/2, Mod OFF & invalid configs', () => {
    const scenarios: Array<{ minCivs: number; minTier: 1 | 2; expectedText: string }> = [
      { minCivs: 1, minTier: 1, expectedText: '至少1个文明达到一阶（已解锁且研究点≥0）' },
      { minCivs: 2, minTier: 1, expectedText: '至少2个文明达到一阶（已解锁且研究点≥0）' },
      { minCivs: 3, minTier: 2, expectedText: '至少3个文明达到二阶（已解锁且研究点≥60）' },
      { minCivs: 5, minTier: 2, expectedText: '至少5个文明达到二阶（已解锁且研究点≥60）' },
    ];

    for (const sc of scenarios) {
      assert.equal(formatXiCivTierRequirementHint(sc.minCivs, sc.minTier), sc.expectedText);
      const q = makeSyntheticQuest(`q_test_ui_civ_${sc.minCivs}_${sc.minTier}`, {
        minCivs: sc.minCivs,
        minTier: sc.minTier,
      });

      withTemporaryQuest(q, () => {
        // 1) Insufficient civ count (with 59.9 boundary for tier 2 or unlocked=false for tier 1)
        const lowState = createV11TestState('LowUI');
        if (sc.minTier === 1) {
          setCivProgress(lowState, {
            forging: { indexUnlocked: false, researchPoints: 99 },
            ...(sc.minCivs > 1 ? { formation: { indexUnlocked: true, researchPoints: 10 } } : {}),
          });
        } else {
          setCivProgress(lowState, {
            forging: { indexUnlocked: true, researchPoints: 59.9 },
            formation: { indexUnlocked: true, researchPoints: 60 },
            cultivation: { indexUnlocked: true, researchPoints: 60 },
            life: { indexUnlocked: true, researchPoints: sc.minCivs === 5 ? 60 : 59 },
            observation: { indexUnlocked: true, researchPoints: 59.9 },
          });
        }
        assert.equal(canAcceptQuest(lowState, q.id), false);
        assert.equal(getQuestAcceptLockHint(lowState, q), sc.expectedText);
        const lowCard = extractQuestCardHtml(renderQuestsMarkup(lowState), q.title);
        assert.equal(lowCard.includes(sc.expectedText), true, `Expected dynamic hint "${sc.expectedText}" in card`);
        assert.equal(lowCard.includes('接取任务'), false);

        // 2) Exact threshold met -> canAccept true, lock hint cleared, button rendered
        const okState = createV11TestState('PassUI');
        const keys: XiCivilizationKey[] = ['forging', 'formation', 'cultivation', 'life', 'observation'];
        const granted: Partial<Record<XiCivilizationKey, { indexUnlocked: boolean; researchPoints: number }>> = {};
        for (let i = 0; i < sc.minCivs; i++) {
          granted[keys[i]] = {
            indexUnlocked: true,
            researchPoints: sc.minTier === 2 ? 60 : 0,
          };
        }
        setCivProgress(okState, granted);
        assert.equal(canAcceptQuest(okState, q.id), true);
        assert.equal(getQuestAcceptLockHint(okState, q), '');
        const okCard = extractQuestCardHtml(renderQuestsMarkup(okState), q.title);
        assert.equal(okCard.includes(sc.expectedText), false);
        assert.equal(okCard.includes('接取任务'), true);

        // 3) Mod OFF -> cannot accept
        const offState = createV11TestState('OffUI');
        setCivProgress(offState, granted);
        assert.equal(toggleModPack(offState, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
        assert.equal(canAcceptQuest(offState, q.id), false);
        assert.equal(acceptQuest(offState, q.id), false);
        const noModQ = makeSyntheticQuest(`q_test_nomod_civ_${sc.minCivs}_${sc.minTier}`, {
          minCivs: sc.minCivs,
          minTier: sc.minTier,
        }, { modId: undefined });
        withTemporaryQuest(noModQ, () => {
          assert.equal(canAcceptQuest(offState, noModQ.id), false);
          assert.equal(getQuestAcceptLockHint(offState, noModQ), sc.expectedText);
          const offCard = extractQuestCardHtml(renderQuestsMarkup(offState), noModQ.title);
          assert.equal(offCard.includes(sc.expectedText), true);
          assert.equal(offCard.includes('接取任务'), false);
        });
      });
    }

    // Invalid config renders explicit anomaly hint instead of disguised shortage message
    const badQ = makeSyntheticQuest('q_test_bad_ui', { minCivs: 3, minTier: 2, extra: 1 });
    withTemporaryQuest(badQ, () => {
      const fullState = createV11TestState('FullUI');
      setCivProgress(fullState, {
        forging: { indexUnlocked: true, researchPoints: 100 },
        formation: { indexUnlocked: true, researchPoints: 100 },
        cultivation: { indexUnlocked: true, researchPoints: 100 },
        life: { indexUnlocked: true, researchPoints: 100 },
        observation: { indexUnlocked: true, researchPoints: 100 },
      });
      assert.equal(canAcceptQuest(fullState, badQ.id), false);
      assert.equal(getQuestAcceptLockHint(fullState, badQ), '文明门槛配置异常，暂不可接取');
      const badCard = extractQuestCardHtml(renderQuestsMarkup(fullState), badQ.title);
      assert.equal(badCard.includes('文明门槛配置异常，暂不可接取'), true);
      assert.equal(badCard.includes('至少3个文明达到二阶'), false);
      assert.equal(badCard.includes('接取任务'), false);
    });

    // Gate stays at acceptQuest and is never deferred to claimQuestReward
    const deferCheckQ = makeSyntheticQuest('q_test_accept_vs_claim', { minCivs: 3, minTier: 2 });
    withTemporaryQuest(deferCheckQ, () => {
      const claimState = createV11TestState('ClaimTest');
      setCivProgress(claimState, {});
      assert.equal(acceptQuest(claimState, deferCheckQ.id), false);
      // If quest had already been legally accepted earlier and completed, claimQuestReward does not re-fail on civ count
      claimState.quests[deferCheckQ.id] = {
        questId: deferCheckQ.id,
        status: 'completed',
        progress: [1],
      };
      assert.equal(claimQuestReward(claimState, deferCheckQ.id).ok, true);
    });
  });

  it('7.6: DV25-DV30 batch calibration, F1/F2 isolation, Schema 9, 6-slot/WDCS1 & Mod OFF/ON roundtrip stay intact', () => {
    installMockStorage();
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(REALMS.length, 30);

    // Final integrated F3 content totals coexist cleanly with C1 civ tier gate
    assert.equal(VOLUME11_QUESTS.length, 67);
    assert.equal(QUESTS.filter((q) => !q.id.startsWith('q_v12_')).length, 128);
    assert.equal(QUESTS.length, 128 + VOLUME12_QUESTS.length);
    assert.equal(VOLUME11_NODES.length, 250);
    assert.equal(EXPLORATION_NODES.filter((n) => !n.id.startsWith('node_v12_')).length, 607);
    assert.equal(EXPLORATION_NODES.length, 607 + VOLUME12_NODES.length);
    assert.equal(VOLUME11_QUESTS.filter((q) => q.type === 'side').length, 32);

    // DV25..DV30 calibrated to P2-F3, single registration, sellPrice === 0, exact 1:1 C2 hidden node drops
    const dv25To30Bindings: Record<string, string> = {
      'XI-DV25': 'node_xi_h01_diluo_footprint',
      'XI-DV26': 'node_xi_h05_skull_zone_remnant',
      'XI-DV27': 'node_xi_h06_hunyuan_sea_log',
      'XI-DV28': 'node_xi_h07_kunpengzi_old_nest',
      'XI-DV29': 'node_xi_h08_bird_elder_memory',
      'XI-DV30': 'node_xi_h09_immortal_gold_origin',
    };
    assert.equal(XI_ERA_RELICS_META.length, 54);
    for (const [code, expectedNodeId] of Object.entries(dv25To30Bindings)) {
      const matches = XI_ERA_RELICS_META.filter((r) => r.code === code);
      assert.equal(matches.length, 1, `Relic ${code} must have exactly 1 meta entry`);
      const meta = matches[0];
      assert.equal(meta.activeInBatch, 'P2-F3', `Relic ${code} activeInBatch must be P2-F3`);
      assert.equal(meta.category, 'divine');
      const item = VOLUME11_ITEMS[meta.itemId];
      assert.ok(item, `Missing VOLUME11_ITEMS entry for ${meta.itemId}`);
      assert.equal(item.sellPrice, 0);
      assert.equal(item.modId, 'perfect_zhetian');
      const dropNodes = VOLUME11_NODES.filter((node) =>
        (node.rewards.items ?? []).some((it) => it.itemId === meta.itemId)
      );
      assert.equal(dropNodes.length, 1, `Relic ${code} must drop from exactly 1 hidden node`);
      assert.equal(dropNodes[0].id, expectedNodeId);
    }
    // DV31..34 remain untouched in P2-F2
    for (const code of ['XI-DV31', 'XI-DV32', 'XI-DV33', 'XI-DV34'] as const) {
      const meta = XI_ERA_RELICS_META.find((r) => r.code === code)!;
      assert.equal(meta.activeInBatch, 'P2-F2');
    }

    // 6-slot, Mod OFF/ON & WDCS1 roundtrip preserve civ progress cleanly
    const slot1State = createV11TestState('槽位1行者');
    setCivProgress(slot1State, {
      forging: { indexUnlocked: true, researchPoints: 75 },
      formation: { indexUnlocked: true, researchPoints: 60 },
      cultivation: { indexUnlocked: true, researchPoints: 59 },
      life: { indexUnlocked: false, researchPoints: 0 },
      observation: { indexUnlocked: true, researchPoints: 85 },
    });
    assert.equal(countXiCivilizationsAtLeastTier(slot1State, 2), 3);

    assert.equal(trySaveGameToSlot('slot_1', slot1State, { now: 50_000 }).ok, true);
    const slot2Clean = createInitialGameState('槽位2普通', { now: Date.now() });
    assert.equal(trySaveGameToSlot('slot_2', slot2Clean, { now: 50_000 }).ok, true);

    // Mod OFF strips aboveHeavens safely & Mod ON restores without data loss
    assert.equal(toggleModPack(slot1State, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(slot1State.aboveHeavens, undefined);
    assert.equal(countXiCivilizationsAtLeastTier(slot1State, 2), 0);
    assert.equal(toggleModPack(slot1State, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(countXiCivilizationsAtLeastTier(slot1State, 2), 3);

    const token = exportEncryptedSave(slot1State, Date.now());
    const imp = importEncryptedSave(token, Date.now());
    assert.equal(imp.ok, true);
    if (imp.ok) {
      assert.equal(countXiCivilizationsAtLeastTier(imp.state, 2), 3);
      assert.equal(countXiCivilizationsAtLeastTier(imp.state, 1), 4);
    }

    const loaded2 = loadSaveSlot('slot_2', Date.now());
    assert.equal(loaded2.ok, true);
    if (loaded2.ok) {
      assert.equal(loaded2.state.aboveHeavens, undefined);
      assert.equal(countXiCivilizationsAtLeastTier(loaded2.state, 1), 0);
    }
  });
});
