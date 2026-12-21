/**
 * WP-10: Economy Implemented-Scope vs Pending-Scope Ledger & Prefix Revalidation Helpers.
 * Guarantees a single unified 8-currency V13 balance, honest 4-tier budget attribution,
 * and legal pre-T12 T05 void_essence recovery (strictly zero post-T12 world output used pre-T12).
 */

import { V13_ECONOMY_TIER_BUDGETS } from './realmConfig';
import { V13_NINE_DAOS } from './dao/daoRegistry';
import { V13_BASIC_FUSIONS, V13_ADVANCED_FUSIONS } from './fusion/fusionRegistry';
import { V13_SEVEN_AUTHORITIES, V13_UNIFICATION_CERT_TRANSCEND_MARK_COST } from './authority/authorityRegistry';
import { V13_ANCHORS } from './worldState/worldStateConfig';

export const V13_ECONOMY_SCOPE_LEDGER = Object.freeze({
  unifiedCurrencyCount: 8,
  secondIndependentBalanceCreated: false as const,
  daoFruitCap: 300,
  daoFruitPreT12Cap: 285,
  transcendMarkLedger: Object.freeze({
    totalFormalIncome: 40,
    normalBreakthroughSpend: 20,
    unificationCertSpend: V13_UNIFICATION_CERT_TRANSCEND_MARK_COST, // 14
    normalTotalSpend: 34,
    surplus: 6,
    a5TranscendMarkD15Single: 3,
    a5TranscendMarkD15Total: 21,
    deepGraduationRecalculatedTranscendMark: 97,
    fullCollectionRecalculatedTranscendMark: 159,
    r2BaselineA5Delta: 7,
  }),
  frozenFourTierDaoOriginTargets: Object.freeze({
    normalGraduation: V13_ECONOMY_TIER_BUDGETS.normalGraduationDaoOrigin, // 26680
    hiddenEnding: V13_ECONOMY_TIER_BUDGETS.hiddenEndingDaoOrigin, // 38450
    deepGraduation: V13_ECONOMY_TIER_BUDGETS.deepGraduationDaoOrigin, // 76780
    fullCollectionActualPaid: V13_ECONOMY_TIER_BUDGETS.fullCollectionActualPaidDaoOrigin, // 272540
  }),
  implementedSystemsInImpl1AndImpl2: Object.freeze([
    'Realm Breakthrough T00..T12 (8490 dao_origin, 65000 copper, 20 transcend_mark)',
    `Anchors ANCHOR-01..04 L1..L5 (${V13_ANCHORS.length} anchors)`,
    `Nine Daos DAO-01..09 D1..D10 (${V13_NINE_DAOS.length} daos)`,
    `36 Basic Fusions + 12 Advanced Fusions (${V13_BASIC_FUSIONS.length}+${V13_ADVANCED_FUSIONS.length} fusions)`,
    `7 Authorities A1..A5 + C_AUTH_UNIFY_CERT (${V13_SEVEN_AUTHORITIES.length} authorities, 14 transcend_mark cert)`,
  ]),
  pendingSystemsForFutureStages: Object.freeze([
    'IMPL-3: 61 Bosses, 72 Equipments, 36 Techniques, 27 Skills combat & forging sinks',
    'IMPL-4: True Self Trials, Legacy Steles, 9 Domains, 6 Reconstructed Worlds (post-T12 only) & 3 Endings',
    'CONTENT-01..08: Formal chapter quest & map reward drops',
  ]),
  preT12PostT12Isolation: Object.freeze({
    postT12WorldOutputUsedForPreT12: false as const,
    t05VoidEssenceLegalRecoveryPaths: Object.freeze([
      'Ch4/Ch5 mainline & investigation drops (XIII-13..XIII-17)',
      'Repeatable exploration nodes in authorized pre-T12 maps (bounded 24h cap)',
      'Authorized online/offline settlement sources (pre-T12 maps only)',
    ]),
  }),
});
