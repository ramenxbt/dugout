// Polymarket public data API client. Every Polymarket request the app
// makes goes through this file. Read-only: positions and value lookups only.
// The "user" parameter is the proxy wallet address, the one visible in a
// polymarket.com/profile/<address> URL.

const PM_DATA_URL = "https://data-api.polymarket.com";

const PAGE_SIZE = 100;
const MAX_POSITIONS = 500;

export type PolymarketPosition = {
  proxyWallet: string;
  asset: string;
  conditionId: string;
  size: number;
  avgPrice: number;
  initialValue: number;
  currentValue: number;
  cashPnl: number;
  percentPnl: number;
  totalBought: number;
  realizedPnl: number;
  percentRealizedPnl?: number;
  curPrice: number;
  redeemable: boolean;
  mergeable: boolean;
  title: string;
  slug: string;
  icon: string;
  eventId: string;
  eventSlug: string;
  outcome: string;
  outcomeIndex: number;
  oppositeOutcome: string;
  oppositeAsset?: string;
  endDate: string; // "2026-06-13"
  negativeRisk: boolean;
};

export type PolymarketValueEntry = {
  user: string;
  value: number;
};

async function get<T>(
  path: string,
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<T> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${PM_DATA_URL}${path}?${qs}`, { signal });
  if (!res.ok) {
    throw new Error(`Polymarket ${path} ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as T;
}

export async function fetchPolymarketPositions(
  user: string,
  signal?: AbortSignal,
): Promise<PolymarketPosition[]> {
  const all: PolymarketPosition[] = [];
  let offset = 0;
  while (all.length < MAX_POSITIONS) {
    const page = await get<PolymarketPosition[]>(
      "/positions",
      { user, limit: String(PAGE_SIZE), offset: String(offset) },
      signal,
    );
    all.push(...page);
    if (page.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }
  return all.slice(0, MAX_POSITIONS);
}

// Total current position value in USD for the account.
export async function fetchPolymarketValue(
  user: string,
  signal?: AbortSignal,
): Promise<number> {
  const entries = await get<PolymarketValueEntry[]>("/value", { user }, signal);
  const value = entries[0]?.value;
  return Number.isFinite(value) ? value : 0;
}

export type PolymarketSnapshot = {
  positions: PolymarketPosition[];
  value: number;
  fetchedAt: number;
};

export async function fetchPolymarketSnapshot(
  user: string,
  signal?: AbortSignal,
): Promise<PolymarketSnapshot> {
  const [positions, value] = await Promise.all([
    fetchPolymarketPositions(user, signal),
    fetchPolymarketValue(user, signal),
  ]);
  return { positions, value, fetchedAt: Date.now() };
}

// endDate is usually a plain calendar date ("2026-06-13"). Date.parse reads
// that as UTC midnight, which renders as the previous day in western
// timezones and contradicts the date in the market title. Parse date-only
// strings as local midnight instead; full ISO datetimes parse as-is.
export function parseEndDate(endDate: string): number | null {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endDate);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    return new Date(Number(y), Number(m) - 1, Number(d)).getTime();
  }
  const ts = Date.parse(endDate);
  return Number.isFinite(ts) ? ts : null;
}

export function eventUrl(p: PolymarketPosition): string {
  return `https://polymarket.com/event/${p.eventSlug}`;
}
