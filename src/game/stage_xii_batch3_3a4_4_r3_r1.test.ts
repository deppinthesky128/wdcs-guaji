import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DAO_ROOT_ID, DAO_TREE_CHILDREN } from './data/daoTreeData';
import { VOLUME12_ALL_MAP_IDS } from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  canRefundDaoNode,
  canUnlockDaoNode,
  createReadOnlyDaoTreeView,
  ensureDaoTreePresets,
  ensureDaoTreeState,
  evaluateDaoTreeBonuses,
  exportDaoTreePresetCode,
  getDaoAvailablePoints,
  getDaoTreePointsForRealm,
  refundDaoNode,
  syncDaoTreePointsForRealm,
  unlockDaoNode,
} from './systems/daoTreeSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { decryptSavePayload, encryptSavePayload } from './systems/saveCrypto';
import {
  createInitialGameState,
  exportEncryptedSave,
  getSlotStorageKeys,
  importEncryptedSaveIntoSlot,
  inspectRawSavePayload,
  loadSaveSlot,
  parseSaveJson,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
import {
  checkGlobalSaveWriteAccess,
  enterVolume12,
  settleV12CorruptionExposure,
} from './systems/volume12System';
import type { GameState } from './types';

const BASE_NOW = 1_760_000_000_000;

function installMockStorage(): Map<string, string> {
  const store = new Map<string, string>();
  const mockStorage = {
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
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

/**
 * 严格遵循真实生产链路构造 R29 TERMINAL_LOCKED_WITH_STATE 存档（完整终局权威证据与 terminalLock），
 * 然后仅在持久化 JSON 中将 daoTree 替换为指定的历史兼容形态，并重新按 WDCS1 加密写入 slot_1。
 */
function buildLockedSlotWithDaoTreeShape(
  mutateDaoTree: (rawObj: Record<string, unknown>) => void,
  now = BASE_NOW
): {
  store: Map<string, string>;
  expectedHasDaoTree: boolean;
  expectedDaoTree: unknown;
  rawToken: string;
} {
  const store = installMockStorage();
  const s = createInitialGameState('R3R1验证道友', { now: now - 300_000 });
  s.createdAt = now - 300_000;
  s.lastSavedAt = now - 60_000;
  toggleModPack(s, 'perfect_zhetian', true, { now: now - 200_000 });
  s.stage = 'immortal';
  s.realmIndex = 29;
  s.level = 120;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  for (const mId of ['stone_village', 'v11_above_sanctuary_anchor', VOLUME12_ALL_MAP_IDS[0]]) {
    if (!s.unlockedMaps.includes(mId)) s.unlockedMaps.push(mId);
  }
  s.currentMapId = VOLUME12_ALL_MAP_IDS[0];
  const enterRes = enterVolume12(s, now - 30_000);
  assert.equal(enterRes.ok, true, enterRes.message);

  setActiveSlotSession({ slotId: 'slot_1', expectedSaveId: s.saveId, sessionEpoch: 1 });
  const initSave = trySaveGameToSlot('slot_1', s, { now: now - 10_000 });
  assert.equal(initSave.ok, true, initSave.ok ? '' : initSave.reason);

  // Genuine online corruption 100 transition through production settlement chain
  s.volume12!.v12Corruption = 95;
  const settleRes = settleV12CorruptionExposure(s, 3600, VOLUME12_ALL_MAP_IDS[0], {
    now,
    isOffline: false,
  });
  assert.equal(settleRes.terminalTriggered, true, 'must trigger real corruption_ending');
  assert.equal(settleRes.terminalTransitioned, true);
  assert.equal(s.volume12?.endingReached, 'corruption_ending');
  assert.equal(s.volume12?.endingLocked, true);
  assert.equal(s.volume12?.badEndingEvidence?.kind, 'online_corruption_100');
  assert.equal(checkGlobalSaveWriteAccess(s, now, 'R3R1构造检查').status, 'TERMINAL_LOCKED');

  const lockSave = trySaveGameToSlot('slot_1', s, { now: now + 1_000 });
  assert.equal(lockSave.ok, true, lockSave.ok ? '' : lockSave.reason);

  const keys = getSlotStorageKeys('slot_1');
  const primaryToken = store.get(keys.primary);
  assert.ok(primaryToken, 'slot_1 primary must exist');
  assert.ok(store.get(keys.terminalLock), 'slot_1 terminalLock must exist');

  const dec = decryptSavePayload(primaryToken);
  if (!dec.ok) throw new Error(dec.reason);

  const rawObj = JSON.parse(dec.plainJson) as Record<string, unknown>;
  mutateDaoTree(rawObj);

  const expectedHasDaoTree = Object.prototype.hasOwnProperty.call(rawObj, 'daoTree');
  const expectedDaoTree = expectedHasDaoTree
    ? JSON.parse(JSON.stringify(rawObj.daoTree))
    : undefined;

  const reEncrypted = encryptSavePayload(JSON.stringify(rawObj));
  store.set(keys.primary, reEncrypted);
  store.set(keys.backup, reEncrypted);

  return {
    store,
    expectedHasDaoTree,
    expectedDaoTree,
    rawToken: reEncrypted,
  };
}

function assertDaoTreeExactPreservation(
  label: string,
  actualState: GameState,
  expectedHasDaoTree: boolean,
  expectedDaoTree: unknown
): void {
  const actualHas = Object.prototype.hasOwnProperty.call(actualState, 'daoTree');
  if (!expectedHasDaoTree) {
    assert.equal(
      actualState.daoTree,
      undefined,
      `[${label}] missing daoTree must remain undefined (got ${JSON.stringify(actualState.daoTree)})`
    );
    assert.equal(actualHas, false, `[${label}] missing daoTree property must not be injected`);
    return;
  }
  assert.deepEqual(
    actualState.daoTree,
    expectedDaoTree,
    `[${label}] persisted daoTree must remain byte-for-byte structurally identical`
  );
}

function runFullLockedDaoTreeLifecycleAudit(
  shapeName: string,
  mutateDaoTree: (rawObj: Record<string, unknown>) => void,
  expectedViewTotalPoints: number
): void {
  const now = BASE_NOW + 10_000_000;
  const { expectedHasDaoTree, expectedDaoTree, rawToken } = buildLockedSlotWithDaoTreeShape(
    mutateDaoTree,
    now
  );

  // 1) Formal load via loadSaveSlot('slot_1')
  const loaded = loadSaveSlot('slot_1', now + 5_000);
  assert.equal(loaded.ok, true, `[${shapeName}] loadSaveSlot must succeed`);
  if (!loaded.ok) return;
  assert.equal(loaded.kind, 'TERMINAL_LOCKED_WITH_STATE');
  assert.equal(
    checkGlobalSaveWriteAccess(loaded.state, now + 5_000, 'R3R1读档检查').status,
    'TERMINAL_LOCKED',
    `[${shapeName}] loaded state must remain TERMINAL_LOCKED_WITH_STATE`
  );
  assertDaoTreeExactPreservation(
    `${shapeName}:loadSaveSlot`,
    loaded.state,
    expectedHasDaoTree,
    expectedDaoTree
  );

  // Also verify inspectRawSavePayload & parseSaveJson directly
  const inspected = inspectRawSavePayload(rawToken, now + 5_500);
  assert.equal(inspected.ok, true, `[${shapeName}] inspectRawSavePayload must succeed`);
  if (inspected.ok) {
    assertDaoTreeExactPreservation(
      `${shapeName}:inspectRawSavePayload`,
      inspected.state,
      expectedHasDaoTree,
      expectedDaoTree
    );
  }
  const parsed = parseSaveJson(rawToken, now + 5_600);
  assert.ok(parsed, `[${shapeName}] parseSaveJson must succeed`);
  assertDaoTreeExactPreservation(
    `${shapeName}:parseSaveJson`,
    parsed,
    expectedHasDaoTree,
    expectedDaoTree
  );

  // 2) Public read / query helpers must NOT mutate state.daoTree or inject realm points (465)
  const viewFromEnsure = ensureDaoTreeState(loaded.state);
  const viewFromPresets = ensureDaoTreePresets(loaded.state);
  const viewFromSync = syncDaoTreePointsForRealm(loaded.state);
  const viewDirect = createReadOnlyDaoTreeView(loaded.state.daoTree);
  const unlockCheck = canUnlockDaoNode(loaded.state, 'dao_blade_base_t1_0');
  const refundCheck = canRefundDaoNode(loaded.state, 'dao_blade_base_t1_0');
  const exportCode = exportDaoTreePresetCode(loaded.state);
  const bonuses = evaluateDaoTreeBonuses(loaded.state);

  assert.equal(
    unlockCheck.ok,
    false,
    `[${shapeName}] canUnlockDaoNode must return ok=false on locked save`
  );
  assert.equal(
    refundCheck.ok,
    false,
    `[${shapeName}] canRefundDaoNode must return ok=false on locked save`
  );
  assert.ok(
    exportCode.startsWith('WDCS_DAO1:'),
    `[${shapeName}] exportDaoTreePresetCode must remain readable`
  );
  assert.ok(bonuses && bonuses.bonuses, `[${shapeName}] evaluateDaoTreeBonuses must remain readable`);

  for (const [tag, view] of [
    ['ensureDaoTreeState', viewFromEnsure],
    ['ensureDaoTreePresets', viewFromPresets],
    ['syncDaoTreePointsForRealm', viewFromSync],
    ['createReadOnlyDaoTreeView', viewDirect],
  ] as const) {
    assert.equal(
      view.totalPoints,
      expectedViewTotalPoints,
      `[${shapeName}:${tag}] view totalPoints must be ${expectedViewTotalPoints}, never realm-injected 465`
    );
    assert.ok(
      Number.isFinite(getDaoAvailablePoints(view)),
      `[${shapeName}:${tag}] available points must be finite`
    );
  }

  // Confirm zero mutation after all read/query calls
  assertDaoTreeExactPreservation(
    `${shapeName}:afterReadQueries`,
    loaded.state,
    expectedHasDaoTree,
    expectedDaoTree
  );

  // 3) Export encrypted save -> decrypt -> verify daoTree identical to original persisted form
  const exportedToken = exportEncryptedSave(loaded.state, now + 10_000);
  const decExport = decryptSavePayload(exportedToken);
  assert.equal(decExport.ok, true, `[${shapeName}] exported token must decrypt`);
  if (!decExport.ok) return;
  const exportedObj = JSON.parse(decExport.plainJson) as Record<string, unknown>;
  assertDaoTreeExactPreservation(
    `${shapeName}:exportedPayload`,
    exportedObj as unknown as GameState,
    expectedHasDaoTree,
    expectedDaoTree
  );

  // 4) Cross-slot import into slot_2 & reload from slot_2 -> verify daoTree identical
  const impRes = importEncryptedSaveIntoSlot('slot_2', exportedToken, { now: now + 15_000 });
  assert.equal(impRes.ok, true, `[${shapeName}] cross-slot import must succeed`);
  const reloadedSlot2 = loadSaveSlot('slot_2', now + 20_000);
  assert.equal(reloadedSlot2.ok, true, `[${shapeName}] reload from slot_2 must succeed`);
  if (!reloadedSlot2.ok) return;
  assert.equal(reloadedSlot2.kind, 'TERMINAL_LOCKED_WITH_STATE');
  assert.equal(
    checkGlobalSaveWriteAccess(reloadedSlot2.state, now + 20_000, 'R3R1跨槽重读检查').status,
    'TERMINAL_LOCKED',
    `[${shapeName}] reloaded slot_2 must remain TERMINAL_LOCKED_WITH_STATE`
  );
  assertDaoTreeExactPreservation(
    `${shapeName}:reloadedSlot2`,
    reloadedSlot2.state,
    expectedHasDaoTree,
    expectedDaoTree
  );
}

describe('Stage XII-BATCH3-3A4-4-R3-R1: 锁定档道树归一化副作用定向修复', () => {
  it('S01: 历史锁定档缺少 daoTree 字段——读档/查询/导出/跨槽导入/重读全链路保持缺失，不注入465点', () => {
    runFullLockedDaoTreeLifecycleAudit(
      'S01_MISSING_DAO_TREE',
      (rawObj) => {
        delete rawObj.daoTree;
      },
      0
    );
  });

  it('S02: 历史锁定档存在 daoTree 但缺少 totalPoints——不按R29境界补发465点，不重建presets', () => {
    runFullLockedDaoTreeLifecycleAudit(
      'S02_MISSING_TOTAL_POINTS',
      (rawObj) => {
        rawObj.daoTree = {
          unlockedNodeIds: [DAO_ROOT_ID, 'dao_blade_base_t1_0'],
          spentPoints: 1,
        };
      },
      0
    );
  });

  it('S03: 历史锁定档 daoTree.totalPoints 为非法值（负数/字符串/null）——原样保留且绝不重算465点', () => {
    runFullLockedDaoTreeLifecycleAudit(
      'S03a_NEGATIVE_TOTAL_POINTS',
      (rawObj) => {
        rawObj.daoTree = {
          unlockedNodeIds: [DAO_ROOT_ID],
          totalPoints: -99,
          spentPoints: 0,
        };
      },
      0
    );

    runFullLockedDaoTreeLifecycleAudit(
      'S03b_STRING_TOTAL_POINTS',
      (rawObj) => {
        rawObj.daoTree = {
          unlockedNodeIds: [DAO_ROOT_ID],
          totalPoints: 'invalid_pts',
          spentPoints: 0,
        };
      },
      0
    );

    runFullLockedDaoTreeLifecycleAudit(
      'S03c_NULL_TOTAL_POINTS',
      (rawObj) => {
        rawObj.daoTree = {
          unlockedNodeIds: [DAO_ROOT_ID],
          totalPoints: null,
          spentPoints: 0,
        };
      },
      0
    );
  });

  it('S04: 历史锁定档 spentPoints 与节点集合不一致且含超额/断链/历史未知节点——不清理节点、不重算spentPoints、不回收点数', () => {
    runFullLockedDaoTreeLifecycleAudit(
      'S04_MISMATCHED_SPENT_AND_NODES',
      (rawObj) => {
        rawObj.daoTree = {
          unlockedNodeIds: [
            DAO_ROOT_ID,
            'dao_blade_base_t1_0',
            'dao_sword_core_t2_0',
            'legacy_unknown_dao_node_v1',
          ],
          totalPoints: 2,
          spentPoints: 123,
        };
      },
      2
    );
  });

  it('S05: 历史锁定档 presets 缺失/不完整且 activePresetIndex/名称未规范化——不重建预设槽位、不截断名称、不改写字段', () => {
    runFullLockedDaoTreeLifecycleAudit(
      'S05_PARTIAL_PRESETS',
      (rawObj) => {
        rawObj.daoTree = {
          unlockedNodeIds: [DAO_ROOT_ID, 'dao_blade_base_t1_0'],
          totalPoints: 50,
          spentPoints: 10,
          activePresetIndex: 2,
          presets: [
            {
              name: '  老版本超长方案名称超过七字  ',
              unlockedNodeIds: ['dao_blade_base_t1_0'],
            },
          ],
        };
      },
      50
    );
  });

  it('S06: 内存直调只读接口（含 NaN totalPoints）——不修改锁定档 state.daoTree 且返回值不注入境界点数', () => {
    const now = BASE_NOW + 20_000_000;
    const { store } = buildLockedSlotWithDaoTreeShape((rawObj) => {
      delete rawObj.daoTree;
    }, now);
    assert.ok(store.size > 0);
    const loaded = loadSaveSlot('slot_1', now + 5_000);
    assert.equal(loaded.ok, true);
    if (!loaded.ok) return;

    // In-memory NaN totalPoints test
    loaded.state.daoTree = {
      unlockedNodeIds: [DAO_ROOT_ID],
      totalPoints: Number.NaN,
      spentPoints: Number.NaN,
    };
    const view = ensureDaoTreeState(loaded.state);
    assert.equal(view.totalPoints, 0);
    assert.equal(view.spentPoints, 0);
    assert.equal(
      Number.isNaN(loaded.state.daoTree.totalPoints),
      true,
      'NaN totalPoints must not be overwritten'
    );
    assert.equal(
      Number.isNaN(loaded.state.daoTree.spentPoints),
      true,
      'NaN spentPoints must not be overwritten'
    );
    assert.equal(canUnlockDaoNode(loaded.state, 'dao_blade_base_t1_0').ok, false);
    assert.equal(canRefundDaoNode(loaded.state, DAO_ROOT_ID).ok, false);
  });

  it('S07: 普通未锁定存档回归——缺少 daoTree / 缺少 totalPoints / 缺失 presets 仍正常补发点数、规范化节点与预设，且可正常点亮/退还', () => {
    const now = BASE_NOW + 30_000_000;
    installMockStorage();
    const normal = createInitialGameState('普通道友', { now });
    normal.realmIndex = 29;
    delete normal.daoTree;

    const token = exportEncryptedSave(normal, now);
    const parsed = parseSaveJson(token, now + 1_000);
    assert.ok(parsed, 'normal save without daoTree must parse');
    assert.ok(parsed.daoTree, 'normal save must initialize daoTree');
    assert.equal(
      parsed.daoTree.totalPoints,
      getDaoTreePointsForRealm(29),
      'normal R29 save must receive 465 dao points'
    );
    assert.equal(parsed.daoTree.totalPoints, 465);
    assert.deepEqual(parsed.daoTree.unlockedNodeIds, [DAO_ROOT_ID]);
    assert.equal(parsed.daoTree.spentPoints, 0);
    assert.equal(parsed.daoTree.activePresetIndex, 0);
    assert.equal(parsed.daoTree.presets?.length, 3);

    // Normal read/write operations still work
    const firstNodeId = DAO_TREE_CHILDREN[DAO_ROOT_ID][0];
    assert.ok(firstNodeId, 'root must have at least one direct child');
    assert.equal(canUnlockDaoNode(parsed, firstNodeId).ok, true);
    const uRes = unlockDaoNode(parsed, firstNodeId);
    assert.equal(uRes.ok, true);
    assert.equal(parsed.daoTree.spentPoints, 1);
    assert.equal(canRefundDaoNode(parsed, firstNodeId).ok, true);
    const rRes = refundDaoNode(parsed, firstNodeId);
    assert.equal(rRes.ok, true);
    assert.equal(parsed.daoTree.spentPoints, 0);

    // Normal save with invalid totalPoints & inconsistent spentPoints normalizes properly
    const normal2 = createInitialGameState('普通道友2', { now });
    normal2.realmIndex = 12;
    (normal2 as unknown as Record<string, unknown>).daoTree = {
      unlockedNodeIds: [DAO_ROOT_ID, firstNodeId, 'legacy_unknown_node'],
      totalPoints: -10,
      spentPoints: 999,
    };
    const parsed2 = parseSaveJson(exportEncryptedSave(normal2, now), now + 2_000);
    assert.ok(parsed2 && parsed2.daoTree);
    assert.equal(parsed2.daoTree.totalPoints, getDaoTreePointsForRealm(12));
    assert.deepEqual(parsed2.daoTree.unlockedNodeIds, [DAO_ROOT_ID, firstNodeId]);
    assert.equal(parsed2.daoTree.spentPoints, 1);
    assert.equal(parsed2.daoTree.presets?.length, 3);
  });
});
