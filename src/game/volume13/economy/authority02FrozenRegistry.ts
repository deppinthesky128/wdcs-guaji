/* eslint-disable */
/**
 * AUTO-GENERATED PRODUCTION ECONOMIC AUTHORITY REGISTRY (WP-01 / D184)
 * Authority Version: XIII-ECONOMY-AUTHORITY-02
 * Source: docs/design/volume13/economy-authority-02-frozen/ (compiled at build time; ZERO runtime docs/ imports)
 * Generator: scripts/build_v13_economy_authority_02_prod.ts
 * Fingerprint SHA-256: e9bea4061a2fdb66c697222046e8f04744d0b8f247c719d9b0ae070a33cf3c76
 */

import type { V13Currencies } from '../types';

export const V13_FORMAL_ECONOMIC_AUTHORITY_VERSION = 'XIII-ECONOMY-AUTHORITY-02' as const;

export const V13_ALL9_RESOURCE_ORDER = Object.freeze([
  'dao_origin',
  'primal_source',
  'time_crystal',
  'karma_shard',
  'void_essence',
  'true_self_mark',
  'world_heart',
  'transcend_mark',
  'copper',
] as const);

export type V13All9ResourceKey = (typeof V13_ALL9_RESOURCE_ORDER)[number];
export type V13All9Cost = Readonly<Record<V13All9ResourceKey, number>>;

export type V13MainResonanceSlotId =
  | 'RES_SLOT_1'
  | 'RES_SLOT_2'
  | 'RES_SLOT_3'
  | 'RES_SLOT_4'
  | 'RES_SLOT_5';

export const V13_MAIN_RESONANCE_SLOT_IDS: readonly V13MainResonanceSlotId[] = Object.freeze([
  'RES_SLOT_1',
  'RES_SLOT_2',
  'RES_SLOT_3',
  'RES_SLOT_4',
  'RES_SLOT_5',
]);

export const V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS: readonly string[] = Object.freeze([
  'TECH-04',
  'TECH-08',
  'TECH-12',
  'TECH-16',
  'TECH-20',
  'TECH-24',
]);

export const V13_AUTHORITY_02_PROVENANCE = Object.freeze({
  authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
  frozenStage: "XIII-ECONOMY-AUTHORITY-02-FROZEN",
  frozenParentCommit: "9166df3195aca31d3bd58661df7054f79f834658",
  registryFingerprintSha256: "e9bea4061a2fdb66c697222046e8f04744d0b8f247c719d9b0ae070a33cf3c76",
  sourceHashes: Object.freeze({
  "03-techniques-real-5level-costs.csv": "20eff6091aa47fa33c3122072de91d006adeb6a6eac55f93636d1c0595ed4f22",
  "04-skills-real-10level-costs.csv": "68f80732702ec396812cfd2b49214bf79d31c490a47556db095b0ba4f3668d65",
  "05-unified-formal-9resource-cost-registry.json": "d68e1caee5cbf5307e00c13a37e632b1b2b7d3a7257f10143f2104a6a622835b",
  "08-legacy-resonance-slot-and-migration-contract.json": "58cc68b7915339bb7fc9f3b918fb083f85cab67db4c729288c3f5d4a6ba40bf9",
  "15-artifact-manifest.json": "e246fe9618aeedcce6bdebf7b420e0c0f41d32f8aa42c762781f2bf524cee130"
}),
});

export const V13_A02_ZERO_COST: V13All9Cost = Object.freeze({
  dao_origin: 0,
  primal_source: 0,
  time_crystal: 0,
  karma_shard: 0,
  void_essence: 0,
  true_self_mark: 0,
  world_heart: 0,
  transcend_mark: 0,
  copper: 0,
});

export const V13_A02_REALM_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze({
  "T01": {
    "dao_origin": 120,
    "primal_source": 12,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 3000
  },
  "T02": {
    "dao_origin": 180,
    "primal_source": 16,
    "time_crystal": 30,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 4000
  },
  "T03": {
    "dao_origin": 240,
    "primal_source": 20,
    "time_crystal": 0,
    "karma_shard": 40,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 5000
  },
  "T04": {
    "dao_origin": 300,
    "primal_source": 24,
    "time_crystal": 60,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 5000
  },
  "T05": {
    "dao_origin": 400,
    "primal_source": 30,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 50,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 6000
  },
  "T06": {
    "dao_origin": 500,
    "primal_source": 36,
    "time_crystal": 0,
    "karma_shard": 80,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 6000
  },
  "T07": {
    "dao_origin": 600,
    "primal_source": 42,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 80,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 6000
  },
  "T08": {
    "dao_origin": 750,
    "primal_source": 50,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 12,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 6000
  },
  "T09": {
    "dao_origin": 900,
    "primal_source": 60,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 120,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 6000
  },
  "T10": {
    "dao_origin": 1100,
    "primal_source": 72,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 20,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 6000
  },
  "T11": {
    "dao_origin": 1400,
    "primal_source": 90,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 3,
    "transcend_mark": 8,
    "copper": 6000
  },
  "T12": {
    "dao_origin": 2000,
    "primal_source": 120,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 5,
    "transcend_mark": 12,
    "copper": 6000
  }
});

export const V13_A02_DAO_LEVEL_COSTS: Readonly<Record<number, V13All9Cost>> = Object.freeze({
  "1": {
    "dao_origin": 40,
    "primal_source": 0,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 300
  },
  "2": {
    "dao_origin": 60,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 500
  },
  "3": {
    "dao_origin": 90,
    "primal_source": 1,
    "time_crystal": 1,
    "karma_shard": 1,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 700
  },
  "4": {
    "dao_origin": 130,
    "primal_source": 2,
    "time_crystal": 1,
    "karma_shard": 1,
    "void_essence": 2,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "5": {
    "dao_origin": 180,
    "primal_source": 2,
    "time_crystal": 2,
    "karma_shard": 2,
    "void_essence": 3,
    "true_self_mark": 1,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1500
  },
  "6": {
    "dao_origin": 250,
    "primal_source": 4,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 4,
    "true_self_mark": 1,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "7": {
    "dao_origin": 350,
    "primal_source": 4,
    "time_crystal": 2,
    "karma_shard": 2,
    "void_essence": 4,
    "true_self_mark": 1,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "8": {
    "dao_origin": 500,
    "primal_source": 4,
    "time_crystal": 2,
    "karma_shard": 2,
    "void_essence": 4,
    "true_self_mark": 1,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "9": {
    "dao_origin": 750,
    "primal_source": 6,
    "time_crystal": 6,
    "karma_shard": 6,
    "void_essence": 6,
    "true_self_mark": 2,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 5000
  },
  "10": {
    "dao_origin": 1200,
    "primal_source": 16,
    "time_crystal": 2,
    "karma_shard": 2,
    "void_essence": 6,
    "true_self_mark": 4,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 5000
  }
});

export const V13_A02_BASIC_FUSION_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze({
  "FUS-B01": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B02": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B03": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B04": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B05": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B06": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B07": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B08": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B09": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B10": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B11": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B12": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B13": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B14": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B15": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B16": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B17": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B18": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B19": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B20": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B21": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B22": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B23": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B24": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B25": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B26": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B27": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B28": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B29": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B30": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 3,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    }
  },
  "FUS-B31": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B32": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B33": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B34": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B35": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  },
  "FUS-B36": {
    "1": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "2": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    }
  }
});

export const V13_A02_ADVANCED_FUSION_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze({
  "FUS-A01": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 2,
    "world_heart": 0,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A02": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 2,
    "world_heart": 0,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A03": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 3,
    "world_heart": 1,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A04": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 3,
    "world_heart": 1,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A05": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 3,
    "world_heart": 1,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A06": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 3,
    "world_heart": 1,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A07": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 3,
    "world_heart": 1,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A08": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 3,
    "world_heart": 1,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A09": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 2,
    "world_heart": 0,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A10": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 2,
    "world_heart": 0,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A11": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 2,
    "world_heart": 0,
    "transcend_mark": 1,
    "copper": 5500
  },
  "FUS-A12": {
    "dao_origin": 500,
    "primal_source": 9,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 9,
    "true_self_mark": 2,
    "world_heart": 0,
    "transcend_mark": 1,
    "copper": 5500
  }
});

export const V13_A02_AUTHORITY_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze({
  "AUTH-01": {
    "1": {
      "dao_origin": 0,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 0
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "4": {
      "dao_origin": 400,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "5": {
      "dao_origin": 800,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 10,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 3,
      "copper": 8000
    }
  },
  "AUTH-02": {
    "1": {
      "dao_origin": 0,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 0
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "4": {
      "dao_origin": 400,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "5": {
      "dao_origin": 800,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 15,
      "void_essence": 0,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 3,
      "copper": 8000
    }
  },
  "AUTH-03": {
    "1": {
      "dao_origin": 0,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 0
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "4": {
      "dao_origin": 400,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "5": {
      "dao_origin": 850,
      "primal_source": 10,
      "time_crystal": 20,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 3,
      "copper": 8500
    }
  },
  "AUTH-04": {
    "1": {
      "dao_origin": 0,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 0
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "4": {
      "dao_origin": 400,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "5": {
      "dao_origin": 850,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 15,
      "void_essence": 5,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 3,
      "copper": 8500
    }
  },
  "AUTH-05": {
    "1": {
      "dao_origin": 0,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 0
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "4": {
      "dao_origin": 400,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "5": {
      "dao_origin": 850,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 15,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 3,
      "copper": 8500
    }
  },
  "AUTH-06": {
    "1": {
      "dao_origin": 0,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 0
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "4": {
      "dao_origin": 400,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "5": {
      "dao_origin": 950,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 20,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 3,
      "copper": 9500
    }
  },
  "AUTH-07": {
    "1": {
      "dao_origin": 0,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 0
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "4": {
      "dao_origin": 400,
      "primal_source": 3,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "5": {
      "dao_origin": 900,
      "primal_source": 10,
      "time_crystal": 10,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 3,
      "copper": 9000
    }
  }
});

export const V13_A02_AUTH_UNIFY_CERT_COST: V13All9Cost = Object.freeze({
  "dao_origin": 0,
  "primal_source": 0,
  "time_crystal": 0,
  "karma_shard": 0,
  "void_essence": 0,
  "true_self_mark": 0,
  "world_heart": 0,
  "transcend_mark": 14,
  "copper": 0
});

export const V13_A02_DOMAIN_LEVEL_COSTS: Readonly<Record<number, V13All9Cost>> = Object.freeze({
  "1": {
    "dao_origin": 200,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 2,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "2": {
    "dao_origin": 400,
    "primal_source": 4,
    "time_crystal": 2,
    "karma_shard": 2,
    "void_essence": 4,
    "true_self_mark": 1,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 3000
  },
  "3": {
    "dao_origin": 600,
    "primal_source": 6,
    "time_crystal": 4,
    "karma_shard": 4,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 0,
    "transcend_mark": 1,
    "copper": 5000
  },
  "4": {
    "dao_origin": 800,
    "primal_source": 8,
    "time_crystal": 6,
    "karma_shard": 6,
    "void_essence": 8,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 1,
    "copper": 7000
  },
  "5": {
    "dao_origin": 1000,
    "primal_source": 10,
    "time_crystal": 8,
    "karma_shard": 8,
    "void_essence": 10,
    "true_self_mark": 4,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 9000
  }
});

export const V13_A02_EQUIPMENT_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze({
  "E001": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E002": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E003": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E004": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E005": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E006": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E007": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E008": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E009": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E010": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E011": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E012": {
    "dao_origin": 150,
    "primal_source": 1,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "E013": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E014": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E015": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E016": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E017": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E018": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E019": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E020": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E021": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E022": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E023": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E024": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E025": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E026": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E027": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E028": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E029": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E030": {
    "dao_origin": 250,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 1,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "E031": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E032": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E033": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E034": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E035": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E036": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E037": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E038": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E039": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E040": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E041": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E042": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E043": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E044": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E045": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E046": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E047": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E048": {
    "dao_origin": 350,
    "primal_source": 3,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 4,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2500
  },
  "E049": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E050": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E051": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E052": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E053": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E054": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E055": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E056": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E057": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E058": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E059": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E060": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E061": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E062": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E063": {
    "dao_origin": 700,
    "primal_source": 6,
    "time_crystal": 3,
    "karma_shard": 3,
    "void_essence": 6,
    "true_self_mark": 1,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 4000
  },
  "E064": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 10500
  },
  "E065": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 10500
  },
  "E066": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 11000
  },
  "E067": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 11000
  },
  "E068": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 11000
  },
  "E069": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 11000
  },
  "E070": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 10500
  },
  "E071": {
    "dao_origin": 1180,
    "primal_source": 15,
    "time_crystal": 5,
    "karma_shard": 5,
    "void_essence": 10,
    "true_self_mark": 2,
    "world_heart": 1,
    "transcend_mark": 2,
    "copper": 10500
  },
  "E072": {
    "dao_origin": 0,
    "primal_source": 0,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 0
  }
});

export const V13_A02_TECHNIQUE_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze({
  "TECH-01": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 450
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 750
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    }
  },
  "TECH-02": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-03": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1350
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2250
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2700
    }
  },
  "TECH-04": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 4200
    }
  },
  "TECH-05": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-06": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-07": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-08": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 4200
    }
  },
  "TECH-09": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-10": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-11": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-12": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 4200
    }
  },
  "TECH-13": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-14": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-15": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-16": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 4200
    }
  },
  "TECH-17": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-18": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-19": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-20": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 4200
    }
  },
  "TECH-21": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-22": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-23": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-24": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 4200
    }
  },
  "TECH-25": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-26": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-27": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-28": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4200
    }
  },
  "TECH-29": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-30": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-31": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-32": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4200
    }
  },
  "TECH-33": {
    "1": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "2": {
      "dao_origin": 45,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 300
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "4": {
      "dao_origin": 75,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 500
    },
    "5": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    }
  },
  "TECH-34": {
    "1": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 90,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    },
    "4": {
      "dao_origin": 150,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "5": {
      "dao_origin": 180,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "TECH-35": {
    "1": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "2": {
      "dao_origin": 180,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 900
    },
    "3": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    },
    "4": {
      "dao_origin": 300,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "5": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1800
    }
  },
  "TECH-36": {
    "1": {
      "dao_origin": 240,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    },
    "2": {
      "dao_origin": 360,
      "primal_source": 3,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2100
    },
    "3": {
      "dao_origin": 480,
      "primal_source": 5,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 3,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2800
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "5": {
      "dao_origin": 720,
      "primal_source": 6,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4200
    }
  }
});

export const V13_A02_SKILL_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze({
  "SK-01": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-02": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-03": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 720
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 960
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "SK-04": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-05": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-06": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 720
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 960
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "SK-07": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-08": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-09": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 720
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 960
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "SK-10": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-11": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-12": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 720
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 960
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "SK-13": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-14": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-15": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 720
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 960
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "SK-16": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-17": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-18": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 720
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 960
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "SK-19": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-20": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-21": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 360
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 720
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 960
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1200
    }
  },
  "SK-22": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-23": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-24": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 420
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 420
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 700
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 980
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1120
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    }
  },
  "SK-25": {
    "1": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "2": {
      "dao_origin": 10,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 80
    },
    "3": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "4": {
      "dao_origin": 15,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 120
    },
    "5": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "6": {
      "dao_origin": 25,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 200
    },
    "7": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "8": {
      "dao_origin": 35,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "9": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "10": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    }
  },
  "SK-26": {
    "1": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "2": {
      "dao_origin": 20,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 160
    },
    "3": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "4": {
      "dao_origin": 30,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 240
    },
    "5": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 320
    },
    "6": {
      "dao_origin": 50,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "7": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 480
    },
    "8": {
      "dao_origin": 70,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "9": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 640
    },
    "10": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 800
    }
  },
  "SK-27": {
    "1": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "2": {
      "dao_origin": 40,
      "primal_source": 0,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 280
    },
    "3": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 420
    },
    "4": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 420
    },
    "5": {
      "dao_origin": 80,
      "primal_source": 1,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 560
    },
    "6": {
      "dao_origin": 100,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 700
    },
    "7": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 840
    },
    "8": {
      "dao_origin": 140,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 980
    },
    "9": {
      "dao_origin": 160,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1120
    },
    "10": {
      "dao_origin": 200,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1400
    }
  }
});

export const V13_A02_STELE_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze({
  "ST-01": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-02": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-03": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-04": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-05": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-06": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-07": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-08": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-09": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-10": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-11": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-12": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  },
  "ST-13": {
    "1": {
      "dao_origin": 40,
      "primal_source": 1,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 1,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 400
    },
    "2": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 600
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 4,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "4": {
      "dao_origin": 320,
      "primal_source": 8,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    }
  }
});

export const V13_A02_ANCHOR_LEVEL_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze({
  "ANCHOR-01": {
    "1": {
      "dao_origin": 60,
      "primal_source": 1,
      "time_crystal": 2,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 100,
      "primal_source": 2,
      "time_crystal": 4,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 160,
      "primal_source": 3,
      "time_crystal": 6,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    },
    "4": {
      "dao_origin": 240,
      "primal_source": 5,
      "time_crystal": 8,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "5": {
      "dao_origin": 340,
      "primal_source": 7,
      "time_crystal": 12,
      "karma_shard": 0,
      "void_essence": 0,
      "true_self_mark": 3,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 4500
    }
  },
  "ANCHOR-02": {
    "1": {
      "dao_origin": 80,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 3,
      "void_essence": 0,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1000
    },
    "2": {
      "dao_origin": 140,
      "primal_source": 3,
      "time_crystal": 0,
      "karma_shard": 5,
      "void_essence": 0,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "3": {
      "dao_origin": 200,
      "primal_source": 4,
      "time_crystal": 0,
      "karma_shard": 8,
      "void_essence": 0,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2500
    },
    "4": {
      "dao_origin": 280,
      "primal_source": 6,
      "time_crystal": 0,
      "karma_shard": 12,
      "void_essence": 0,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "5": {
      "dao_origin": 400,
      "primal_source": 8,
      "time_crystal": 0,
      "karma_shard": 16,
      "void_essence": 0,
      "true_self_mark": 3,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 5000
    }
  },
  "ANCHOR-03": {
    "1": {
      "dao_origin": 120,
      "primal_source": 2,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 5,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "2": {
      "dao_origin": 200,
      "primal_source": 3,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 8,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    },
    "3": {
      "dao_origin": 300,
      "primal_source": 5,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 12,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "4": {
      "dao_origin": 420,
      "primal_source": 7,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 18,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4000
    },
    "5": {
      "dao_origin": 560,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 24,
      "true_self_mark": 3,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 6000
    }
  },
  "ANCHOR-04": {
    "1": {
      "dao_origin": 200,
      "primal_source": 3,
      "time_crystal": 4,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 1500
    },
    "2": {
      "dao_origin": 320,
      "primal_source": 5,
      "time_crystal": 4,
      "karma_shard": 3,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 2000
    },
    "3": {
      "dao_origin": 460,
      "primal_source": 8,
      "time_crystal": 4,
      "karma_shard": 4,
      "void_essence": 6,
      "true_self_mark": 2,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "4": {
      "dao_origin": 620,
      "primal_source": 12,
      "time_crystal": 6,
      "karma_shard": 6,
      "void_essence": 8,
      "true_self_mark": 3,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 5000
    },
    "5": {
      "dao_origin": 800,
      "primal_source": 16,
      "time_crystal": 8,
      "karma_shard": 8,
      "void_essence": 12,
      "true_self_mark": 4,
      "world_heart": 1,
      "transcend_mark": 2,
      "copper": 7000
    }
  }
});

export const V13_A02_LEGACY_WHITELIST_10_IDS: readonly string[] = Object.freeze([
  "eq_v12_t2_samsara_purify_belt",
  "eq_v12_t2_nether_account_ring",
  "eq_v12_t3_primal_shatter_gauntlets",
  "eq_v12_t3_celestial_origin_pendant",
  "eq_v12_t3_void_step_greaves",
  "eq_v12_c06_past_dao_crown",
  "eq_v12_c06_present_dao_robe",
  "eq_v12_c06_future_dao_boots",
  "eq_v12_c06_wan_dao_origin_ring",
  "eq_v12_c06_three_era_origin_pendant"
]);

export const V13_A02_LEGACY_ITEM_TIER_COSTS: Readonly<Record<'H1' | 'H2' | 'H3' | 'H4', V13All9Cost>> = Object.freeze({
  "H1": {
    "dao_origin": 100,
    "primal_source": 2,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 1000
  },
  "H2": {
    "dao_origin": 300,
    "primal_source": 3,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 2000
  },
  "H3": {
    "dao_origin": 600,
    "primal_source": 4,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 4000
  },
  "H4": {
    "dao_origin": 1200,
    "primal_source": 6,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 10000
  }
});

export const V13_A02_MAIN_RESONANCE_SLOT_COSTS: Readonly<Record<V13MainResonanceSlotId, V13All9Cost>> = Object.freeze({
  "RES_SLOT_1": {
    "dao_origin": 0,
    "primal_source": 3,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 1000
  },
  "RES_SLOT_2": {
    "dao_origin": 0,
    "primal_source": 3,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 1000
  },
  "RES_SLOT_3": {
    "dao_origin": 0,
    "primal_source": 3,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 1000
  },
  "RES_SLOT_4": {
    "dao_origin": 0,
    "primal_source": 3,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 1000
  },
  "RES_SLOT_5": {
    "dao_origin": 0,
    "primal_source": 3,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 1000
  }
});

export const V13_A02_WORLD_STARTUP_COSTS: Readonly<Record<string, V13All9Cost>> = Object.freeze({
  "RW01": {
    "dao_origin": 600,
    "primal_source": 20,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 15000
  },
  "RW02": {
    "dao_origin": 800,
    "primal_source": 30,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 100,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 10000
  },
  "RW03": {
    "dao_origin": 1000,
    "primal_source": 40,
    "time_crystal": 80,
    "karma_shard": 120,
    "void_essence": 0,
    "true_self_mark": 0,
    "world_heart": 0,
    "transcend_mark": 0,
    "copper": 12000
  },
  "RW04": {
    "dao_origin": 1200,
    "primal_source": 50,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 15,
    "world_heart": 1,
    "transcend_mark": 0,
    "copper": 13000
  },
  "RW05": {
    "dao_origin": 1500,
    "primal_source": 60,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 150,
    "true_self_mark": 0,
    "world_heart": 2,
    "transcend_mark": 0,
    "copper": 18000
  },
  "RW06": {
    "dao_origin": 2500,
    "primal_source": 100,
    "time_crystal": 0,
    "karma_shard": 0,
    "void_essence": 0,
    "true_self_mark": 25,
    "world_heart": 4,
    "transcend_mark": 8,
    "copper": 27000
  }
});

export const V13_A02_WORLD_EVOLUTION_COSTS: Readonly<Record<string, Readonly<Record<number, V13All9Cost>>>> = Object.freeze({
  "RW01": {
    "2": {
      "dao_origin": 350,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "3": {
      "dao_origin": 450,
      "primal_source": 12,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4000
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 16,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 6000
    },
    "5": {
      "dao_origin": 750,
      "primal_source": 18,
      "time_crystal": 5,
      "karma_shard": 5,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 7000
    },
    "6": {
      "dao_origin": 950,
      "primal_source": 26,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 4,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "7": {
      "dao_origin": 1250,
      "primal_source": 34,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 5,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "8": {
      "dao_origin": 1600,
      "primal_source": 42,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 4000
    },
    "9": {
      "dao_origin": 2000,
      "primal_source": 50,
      "time_crystal": 1,
      "karma_shard": 3,
      "void_essence": 7,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4500
    },
    "10": {
      "dao_origin": 2450,
      "primal_source": 62,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 8,
      "true_self_mark": 1,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 5000
    }
  },
  "RW02": {
    "2": {
      "dao_origin": 350,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "3": {
      "dao_origin": 450,
      "primal_source": 12,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4000
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 16,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 6000
    },
    "5": {
      "dao_origin": 750,
      "primal_source": 18,
      "time_crystal": 2,
      "karma_shard": 5,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 7000
    },
    "6": {
      "dao_origin": 950,
      "primal_source": 26,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 4,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "7": {
      "dao_origin": 1250,
      "primal_source": 34,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 5,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "8": {
      "dao_origin": 1600,
      "primal_source": 42,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 4000
    },
    "9": {
      "dao_origin": 2000,
      "primal_source": 50,
      "time_crystal": 1,
      "karma_shard": 3,
      "void_essence": 7,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4500
    },
    "10": {
      "dao_origin": 2450,
      "primal_source": 62,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 8,
      "true_self_mark": 1,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 5000
    }
  },
  "RW03": {
    "2": {
      "dao_origin": 350,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "3": {
      "dao_origin": 450,
      "primal_source": 12,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4000
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 16,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 6000
    },
    "5": {
      "dao_origin": 750,
      "primal_source": 18,
      "time_crystal": 2,
      "karma_shard": 5,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 7000
    },
    "6": {
      "dao_origin": 950,
      "primal_source": 26,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 4,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "7": {
      "dao_origin": 1250,
      "primal_source": 34,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 5,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "8": {
      "dao_origin": 1600,
      "primal_source": 42,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 4000
    },
    "9": {
      "dao_origin": 2000,
      "primal_source": 50,
      "time_crystal": 1,
      "karma_shard": 3,
      "void_essence": 7,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4500
    },
    "10": {
      "dao_origin": 2450,
      "primal_source": 62,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 8,
      "true_self_mark": 1,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 5000
    }
  },
  "RW04": {
    "2": {
      "dao_origin": 350,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "3": {
      "dao_origin": 450,
      "primal_source": 12,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4000
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 16,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 6000
    },
    "5": {
      "dao_origin": 750,
      "primal_source": 18,
      "time_crystal": 2,
      "karma_shard": 5,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 7000
    },
    "6": {
      "dao_origin": 950,
      "primal_source": 26,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 4,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "7": {
      "dao_origin": 1250,
      "primal_source": 34,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 5,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "8": {
      "dao_origin": 1600,
      "primal_source": 42,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 4000
    },
    "9": {
      "dao_origin": 2000,
      "primal_source": 50,
      "time_crystal": 1,
      "karma_shard": 3,
      "void_essence": 7,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4500
    },
    "10": {
      "dao_origin": 2450,
      "primal_source": 62,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 8,
      "true_self_mark": 1,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 5000
    }
  },
  "RW05": {
    "2": {
      "dao_origin": 350,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "3": {
      "dao_origin": 450,
      "primal_source": 12,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4000
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 16,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 6000
    },
    "5": {
      "dao_origin": 750,
      "primal_source": 18,
      "time_crystal": 5,
      "karma_shard": 5,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 7000
    },
    "6": {
      "dao_origin": 950,
      "primal_source": 26,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "7": {
      "dao_origin": 1250,
      "primal_source": 34,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 5,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "8": {
      "dao_origin": 1600,
      "primal_source": 42,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 4000
    },
    "9": {
      "dao_origin": 2000,
      "primal_source": 50,
      "time_crystal": 1,
      "karma_shard": 3,
      "void_essence": 7,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4500
    },
    "10": {
      "dao_origin": 2450,
      "primal_source": 62,
      "time_crystal": 2,
      "karma_shard": 3,
      "void_essence": 8,
      "true_self_mark": 1,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 5000
    }
  },
  "RW06": {
    "2": {
      "dao_origin": 350,
      "primal_source": 10,
      "time_crystal": 0,
      "karma_shard": 0,
      "void_essence": 2,
      "true_self_mark": 0,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "3": {
      "dao_origin": 450,
      "primal_source": 12,
      "time_crystal": 2,
      "karma_shard": 2,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4000
    },
    "4": {
      "dao_origin": 600,
      "primal_source": 16,
      "time_crystal": 3,
      "karma_shard": 3,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 6000
    },
    "5": {
      "dao_origin": 750,
      "primal_source": 18,
      "time_crystal": 5,
      "karma_shard": 5,
      "void_essence": 8,
      "true_self_mark": 2,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 7000
    },
    "6": {
      "dao_origin": 950,
      "primal_source": 26,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 4,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3000
    },
    "7": {
      "dao_origin": 1250,
      "primal_source": 34,
      "time_crystal": 1,
      "karma_shard": 1,
      "void_essence": 5,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 3500
    },
    "8": {
      "dao_origin": 1600,
      "primal_source": 42,
      "time_crystal": 1,
      "karma_shard": 2,
      "void_essence": 6,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 1,
      "copper": 4000
    },
    "9": {
      "dao_origin": 2000,
      "primal_source": 50,
      "time_crystal": 1,
      "karma_shard": 3,
      "void_essence": 7,
      "true_self_mark": 1,
      "world_heart": 0,
      "transcend_mark": 0,
      "copper": 4500
    },
    "10": {
      "dao_origin": 2450,
      "primal_source": 62,
      "time_crystal": 1,
      "karma_shard": 3,
      "void_essence": 8,
      "true_self_mark": 1,
      "world_heart": 1,
      "transcend_mark": 1,
      "copper": 5000
    }
  }
});

export const V13_A02_FORMAL_FREE_ACTION_IDS: readonly string[] = Object.freeze([
  "FREE_TECH_6_WORLD_EXCLUSIVE_UNLOCK_EQUIP",
  "FREE_EQUIP_E072_FB01_FIRST_CLEAR",
  "FREE_AUTH_A1_UNLOCK",
  "FREE_WORLD_DEV_25_STEPS_D122",
  "FREE_HIDDEN_MAPS_TRIALS_RESEARCH"
]);

export function isValidV13All9Cost(cost: unknown): cost is V13All9Cost {
  if (!cost || typeof cost !== 'object') return false;
  const obj = cost as Record<string, unknown>;
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    const v = obj[k];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) return false;
  }
  return true;
}

export function toV13CurrencyBagFromAll9(cost: V13All9Cost): Partial<V13Currencies> {
  const out: Partial<V13Currencies> = {};
  if (cost.dao_origin > 0) out.dao_origin = cost.dao_origin;
  if (cost.primal_source > 0) out.primal_source = cost.primal_source;
  if (cost.time_crystal > 0) out.time_crystal = cost.time_crystal;
  if (cost.karma_shard > 0) out.karma_shard = cost.karma_shard;
  if (cost.void_essence > 0) out.void_essence = cost.void_essence;
  if (cost.true_self_mark > 0) out.true_self_mark = cost.true_self_mark;
  if (cost.world_heart > 0) out.world_heart = cost.world_heart;
  if (cost.transcend_mark > 0) out.transcend_mark = cost.transcend_mark;
  return out;
}

export function sumV13All9Costs(costs: readonly V13All9Cost[]): V13All9Cost {
  const acc: Record<V13All9ResourceKey, number> = {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
    copper: 0,
  };
  for (const c of costs) {
    for (const k of V13_ALL9_RESOURCE_ORDER) {
      acc[k] += c[k];
    }
  }
  return Object.freeze(acc);
}

const V13_VALID_DAO_IDS = new Set(['DAO-01','DAO-02','DAO-03','DAO-04','DAO-05','DAO-06','DAO-07','DAO-08','DAO-09']);
const V13_VALID_DOMAIN_IDS = new Set(['DOM-01','DOM-02','DOM-03']);

/**
 * Resolves a canonical productionConfigId to its exact frozen 9-resource cost.
 * Strictly fails closed (returns null) when missing — NEVER defaults to free and NEVER falls back to legacy costs.
 */
export function resolveV13FormalCostByConfigId(productionConfigId: string): V13All9Cost | null {
  if (productionConfigId.startsWith('REALM:')) {
    return V13_A02_REALM_COSTS[productionConfigId.slice(6)] ?? null;
  }
  if (productionConfigId.startsWith('DAO:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3 || !V13_VALID_DAO_IDS.has(parts[1])) return null;
    if (!/^D\d+$/.test(parts[2])) return null;
    const lv = Number(parts[2].slice(1));
    return V13_A02_DAO_LEVEL_COSTS[lv] ?? null;
  }
  if (productionConfigId.startsWith('BASIC_FUSION:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    if (!/^T[123]$/.test(parts[2])) return null;
    const tier = Number(parts[2].slice(1));
    return V13_A02_BASIC_FUSION_COSTS[parts[1]]?.[tier] ?? null;
  }
  if (productionConfigId.startsWith('ADV_FUSION:')) {
    return V13_A02_ADVANCED_FUSION_COSTS[productionConfigId.slice(11)] ?? null;
  }
  if (productionConfigId.startsWith('AUTHORITY:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    if (!/^A[1-5]$/.test(parts[2])) return null;
    const lv = Number(parts[2].slice(1));
    return V13_A02_AUTHORITY_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId === 'C_AUTH_UNIFY_CERT') {
    return V13_A02_AUTH_UNIFY_CERT_COST;
  }
  if (productionConfigId.startsWith('DOMAIN:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3 || !V13_VALID_DOMAIN_IDS.has(parts[1])) return null;
    if (!/^L[1-5]$/.test(parts[2])) return null;
    const lv = Number(parts[2].slice(1));
    return V13_A02_DOMAIN_LEVEL_COSTS[lv] ?? null;
  }
  if (productionConfigId.startsWith('EQUIPMENT:')) {
    return V13_A02_EQUIPMENT_COSTS[productionConfigId.slice(10)] ?? null;
  }
  if (productionConfigId.startsWith('TECHNIQUE:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_TECHNIQUE_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('SKILL:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_SKILL_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('STELE:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_STELE_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('ANCHOR:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const lv = Number(parts[2].replace(/^L/, ''));
    return V13_A02_ANCHOR_LEVEL_COSTS[parts[1]]?.[lv] ?? null;
  }
  if (productionConfigId.startsWith('LEGACY_ITEM:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    if (!V13_A02_LEGACY_WHITELIST_10_IDS.includes(parts[1])) return null;
    return V13_A02_LEGACY_ITEM_TIER_COSTS[parts[2] as 'H1' | 'H2' | 'H3' | 'H4'] ?? null;
  }
  if (productionConfigId.startsWith('RES_SLOT:')) {
    return V13_A02_MAIN_RESONANCE_SLOT_COSTS[productionConfigId.slice(9) as V13MainResonanceSlotId] ?? null;
  }
  if (productionConfigId.startsWith('WORLD_STARTUP:')) {
    return V13_A02_WORLD_STARTUP_COSTS[productionConfigId.slice(14)] ?? null;
  }
  if (productionConfigId.startsWith('WORLD_EVO:')) {
    const parts = productionConfigId.split(':');
    if (parts.length !== 3) return null;
    const wl = Number(parts[2].replace(/^WL/, ''));
    return V13_A02_WORLD_EVOLUTION_COSTS[parts[1]]?.[wl] ?? null;
  }
  if (V13_A02_FORMAL_FREE_ACTION_IDS.includes(productionConfigId)) {
    return V13_A02_ZERO_COST;
  }
  return null;
}

/**
 * D202: Exact equality check across all 9 formal resources.
 */
export function areV13All9CostsEqual(a: V13All9Cost, b: V13All9Cost): boolean {
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    if (a[k] !== b[k]) return false;
  }
  return true;
}

/**
 * D201: Returns true ONLY for canonical finite paid growth productionConfigIds
 * registered in AUTHORITY-02 (excludes free actions and unknown/arbitrary keys).
 */
export function isCanonicalV13FiniteConfigId(productionConfigId: string): boolean {
  if (!productionConfigId || V13_A02_FORMAL_FREE_ACTION_IDS.includes(productionConfigId)) {
    return false;
  }
  return resolveV13FormalCostByConfigId(productionConfigId) !== null;
}

/**
 * D202: Independently resolves and sums a consecutive ascending batch of canonical
 * productionConfigIds strictly from AUTHORITY-02 frozen registry (no caller cost override).
 */
export function resolveV13FormalBatchCost(
  batchConfigIds: readonly string[]
):
  | { readonly ok: true; readonly totalCost: V13All9Cost; readonly perStepCosts: readonly V13All9Cost[] }
  | { readonly ok: false; readonly errorCode: string; readonly errorDetail: string } {
  if (!Array.isArray(batchConfigIds) || batchConfigIds.length === 0) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_BATCH_CONFIG',
      errorDetail: 'batchConfigIds must be a non-empty array',
    };
  }
  const seen = new Set<string>();
  const perStepCosts: V13All9Cost[] = [];
  let expectedPrefix: string | null = null;
  let prevLevel: number | null = null;

  for (const cid of batchConfigIds) {
    if (typeof cid !== 'string' || !cid) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INVALID_BATCH_CONFIG',
        errorDetail: 'batchConfigIds contains empty or non-string entry',
      };
    }
    if (seen.has(cid)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_DUPLICATE_BATCH_CONFIG_ID',
        errorDetail: `Duplicate configId in batch: ${cid}`,
      };
    }
    seen.add(cid);

    const parts = cid.split(':');
    if (parts.length !== 3) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INVALID_BATCH_CONFIG',
        errorDetail: `Batch configId must be 3-part leveled ID: ${cid}`,
      };
    }
    const prefix = `${parts[0]}:${parts[1]}`;
    const levelMatch = /^(?:L|D|T|A|WL)(\d+)$/.exec(parts[2]);
    if (!levelMatch) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INVALID_BATCH_CONFIG',
        errorDetail: `Batch configId level token invalid: ${cid}`,
      };
    }
    const lv = Number(levelMatch[1]);
    if (expectedPrefix === null) {
      expectedPrefix = prefix;
    } else if (prefix !== expectedPrefix) {
      return {
        ok: false,
        errorCode: 'ERR_V13_BATCH_ENTITY_MISMATCH',
        errorDetail: `Batch mixes entities: ${expectedPrefix} vs ${prefix}`,
      };
    }
    if (prevLevel !== null && lv !== prevLevel + 1) {
      return {
        ok: false,
        errorCode: 'ERR_V13_BATCH_NON_CONSECUTIVE_LEVEL',
        errorDetail: `Batch levels must be strictly consecutive: ${prevLevel} -> ${lv}`,
      };
    }
    prevLevel = lv;

    const stepCost = resolveV13FormalCostByConfigId(cid);
    if (!stepCost || !isValidV13All9Cost(stepCost)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_MISSING_FORMAL_COST_CONFIG',
        errorDetail: `Formal cost missing or invalid for batch step: ${cid}`,
      };
    }
    perStepCosts.push(stepCost);
  }

  return {
    ok: true,
    totalCost: sumV13All9Costs(perStepCosts),
    perStepCosts,
  };
}
