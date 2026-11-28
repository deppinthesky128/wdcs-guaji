/**
 * Compact Chinese number formatting for high-tier Xianxia & Immortal Emperor scales
 * (supports up to 1e20+ without overflowing compact HUD slots).
 */
export function formatCompactCn(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (!Number.isFinite(value)) return '无量';
  if (abs < 10_000) return `${sign}${Math.floor(abs).toLocaleString()}`;
  if (abs < 1e8) return `${sign}${(abs / 1e4).toFixed(abs < 1e6 ? 2 : 1)}万`;
  if (abs < 1e12) return `${sign}${(abs / 1e8).toFixed(abs < 1e10 ? 2 : 1)}亿`;
  if (abs < 1e16) return `${sign}${(abs / 1e12).toFixed(abs < 1e14 ? 2 : 1)}兆`;
  if (abs < 1e20) return `${sign}${(abs / 1e16).toFixed(abs < 1e18 ? 2 : 1)}京`;
  if (abs < 1e24) return `${sign}${(abs / 1e20).toFixed(abs < 1e22 ? 2 : 1)}垓`;
  if (abs < 1e28) return `${sign}${(abs / 1e24).toFixed(abs < 1e26 ? 2 : 1)}秭`;
  if (abs < 1e32) return `${sign}${(abs / 1e28).toFixed(abs < 1e30 ? 2 : 1)}穰`;
  if (abs < 1e36) return `${sign}${(abs / 1e32).toFixed(abs < 1e34 ? 2 : 1)}沟`;
  if (abs < 1e40) return `${sign}${(abs / 1e36).toFixed(abs < 1e38 ? 2 : 1)}涧`;
  if (abs < 1e44) return `${sign}${(abs / 1e40).toFixed(abs < 1e42 ? 2 : 1)}正`;
  if (abs < 1e48) return `${sign}${(abs / 1e44).toFixed(abs < 1e46 ? 2 : 1)}载`;
  return `${sign}${abs.toExponential(2)}`;
}
