/**
 * WP-05: Six Official Dao Build Presets (GPT Stage XIII-IMPL-2 Priority-1 Authority).
 * Applying a preset NEVER auto-unlocks Daos or bypasses realm/permission/research gates.
 */

export interface V13OfficialBuildPreset {
  readonly presetId: string;
  readonly name: string;
  readonly primaryDaoId: string;
  readonly secondaryDaoIds: readonly [string, string];
  readonly recommendedFusionId: string;
}

export const V13_OFFICIAL_BUILD_PRESETS: readonly V13OfficialBuildPreset[] = Object.freeze([
  { presetId: 'BP-01', name: '独断万古', primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-03', 'DAO-05'], recommendedFusionId: 'FUS-B02' },
  { presetId: 'BP-02', name: '万古长生', primaryDaoId: 'DAO-02', secondaryDaoIds: ['DAO-07', 'DAO-04'], recommendedFusionId: 'FUS-B13' },
  { presetId: 'BP-03', name: '诸世归墟', primaryDaoId: 'DAO-08', secondaryDaoIds: ['DAO-03', 'DAO-06'], recommendedFusionId: 'FUS-B20' },
  { presetId: 'BP-04', name: '古今无界', primaryDaoId: 'DAO-04', secondaryDaoIds: ['DAO-05', 'DAO-06'], recommendedFusionId: 'FUS-B22' },
  { presetId: 'BP-05', name: '真我永恒', primaryDaoId: 'DAO-06', secondaryDaoIds: ['DAO-02', 'DAO-07'], recommendedFusionId: 'FUS-B12' },
  { presetId: 'BP-06', name: '万道归一', primaryDaoId: 'DAO-09', secondaryDaoIds: ['DAO-08', 'DAO-07'], recommendedFusionId: 'FUS-B36' },
]);

export const V13_OFFICIAL_BUILD_PRESET_MAP: Readonly<Record<string, V13OfficialBuildPreset>> = Object.freeze(
  Object.fromEntries(V13_OFFICIAL_BUILD_PRESETS.map((p) => [p.presetId, p]))
);
