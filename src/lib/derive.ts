// Shared derived values. Anything shown on more than one view is computed
// here so the dashboard and the tabs can never drift apart.

import { frameByKey, type PortfolioHistory } from "./hl";
import type { TaggedAssetPosition } from "./aggregate";
import { parseEndDate, type PolymarketPosition } from "./polymarket";

export const LIQ_WARN_PCT = 15;
export const RESOLVE_SOON_MS = 48 * 60 * 60 * 1000;

// Distance from mark to liquidation as a percent of mark. Null when the
// position has no liquidation price (or no mark yet).
export function liqDistancePct(
  mark: number | null,
  liq: number | null,
): number | null {
  if (mark == null || liq == null || !Number.isFinite(mark) || mark <= 0) {
    return null;
  }
  return (Math.abs(mark - liq) / mark) * 100;
}

export function totalUnrealizedPnl(positions: TaggedAssetPosition[]): number {
  return positions.reduce(
    (acc, p) => acc + parseFloat(p.position.unrealizedPnl || "0"),
    0,
  );
}

// Day PnL from the Hyperliquid portfolio endpoint: last point of the "day"
// frame. Covers the Hyperliquid account only.
export function hlDayPnl(portfolio: PortfolioHistory): number | null {
  const frame = frameByKey(portfolio, "day");
  const last = frame?.pnlHistory[frame.pnlHistory.length - 1];
  if (!last) return null;
  const n = parseFloat(last[1]);
  return Number.isFinite(n) ? n : null;
}

export function redeemablePositions(
  positions: PolymarketPosition[],
): PolymarketPosition[] {
  return positions.filter((p) => p.redeemable);
}

export function redeemableValue(positions: PolymarketPosition[]): number {
  return redeemablePositions(positions).reduce(
    (acc, p) => acc + p.currentValue,
    0,
  );
}

// Earliest future resolution timestamp across open positions, or null.
export function nextResolutionTs(
  positions: PolymarketPosition[],
  now = Date.now(),
): number | null {
  let next: number | null = null;
  for (const p of positions) {
    if (p.redeemable) continue;
    const ts = parseEndDate(p.endDate);
    if (ts == null || ts <= now) continue;
    if (next == null || ts < next) next = ts;
  }
  return next;
}

// Open positions whose market resolves within the given window.
export function resolvingSoon(
  positions: PolymarketPosition[],
  windowMs = RESOLVE_SOON_MS,
  now = Date.now(),
): PolymarketPosition[] {
  return positions.filter((p) => {
    if (p.redeemable) return false;
    const ts = parseEndDate(p.endDate);
    return ts != null && ts > now && ts - now <= windowMs;
  });
}

// Perp positions within the warning distance of their liquidation price.
export function nearLiquidation(
  positions: TaggedAssetPosition[],
  mids: Record<string, string>,
  warnPct = LIQ_WARN_PCT,
): { coin: string; distPct: number }[] {
  const out: { coin: string; distPct: number }[] = [];
  for (const ap of positions) {
    const p = ap.position;
    const mark = mids[p.coin] ? parseFloat(mids[p.coin]) : null;
    const liq = p.liquidationPx ? parseFloat(p.liquidationPx) : null;
    const dist = liqDistancePct(mark, liq);
    if (dist != null && dist <= warnPct) {
      out.push({ coin: p.coin, distPct: dist });
    }
  }
  return out.sort((a, b) => a.distPct - b.distPct);
}
