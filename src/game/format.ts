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
  return `${sign}${(abs / 1e16).toFixed(abs < 1e18 ? 2 : 1)}京`;
}
