export {
  countValidEquipmentAffixes,
  evaluateV12GearMultiplier,
  evaluateV12PanelMultipliers,
  evaluateV12RealmMultiplier,
  evaluateV12SysMultiplier,
  getEffectiveRealmDisplay,
  isV12GearSlotCompatible,
  resolveItemV12GearTier,
  resolveV12CanonicalStageDef,
  VALID_EQUIPMENT_AFFIX_STAT_SET,
} from './v12ScalingMath';
export type {
  EffectiveRealmDisplayInfo,
  V12CombatMechFactorResult,
  V12GearMultiplierResult,
  V12PanelMultiplierEvaluation,
  V12SysMultiplierResult,
} from './v12ScalingMath';
export { evaluateV12CombatMechFactor } from './volume12System';
