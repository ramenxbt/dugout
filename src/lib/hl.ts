// Hyperliquid public info API client. Every Hyperliquid request the app
// makes goes through this file. Read-only: only the /info endpoint is used.

const HL_INFO_URL = "https://api.hyperliquid.xyz/info";

export type Leverage = {
  type: "cross" | "isolated";
  value: number;
  rawUsd?: string;
};

export type AssetPosition = {
  type: "oneWay";
  position: {
    coin: string;
    szi: string;
    entryPx: string | null;
    leverage: Leverage;
    liquidationPx: string | null;
    marginUsed: string;
    maxLeverage: number;
    positionValue: string;
    returnOnEquity: string;
    unrealizedPnl: string;
    cumFunding?: { allTime: string; sinceOpen: string; sinceChange: string };
  };
};

export type MarginSummary = {
  accountValue: string;
  totalNtlPos: string;
  totalRawUsd: string;
  totalMarginUsed: string;
};

export type ClearinghouseState = {
  marginSummary: MarginSummary;
  crossMarginSummary: MarginSummary;
  crossMaintenanceMarginUsed: string;
  withdrawable: string;
  assetPositions: AssetPosition[];
  time: number;
};

export type AllMids = Record<string, string>;

export type PortfolioFrameKey =
  | "day"
  | "week"
  | "month"
  | "allTime"
  | "perpDay"
  | "perpWeek"
  | "perpMonth"
  | "perpAllTime";

export type PortfolioFrame = {
  accountValueHistory: [number, string][];
  pnlHistory: [number, string][];
  vlm: string;
};

export type PortfolioHistory = [PortfolioFrameKey, PortfolioFrame][];

async function post<T>(body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(HL_INFO_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`HL info ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

export const fetchClearinghouseState = (user: string, signal?: AbortSignal) =>
  post<ClearinghouseState>({ type: "clearinghouseState", user }, signal);

export const fetchAllMids = (signal?: AbortSignal) =>
  post<AllMids>({ type: "allMids" }, signal);

export const fetchPortfolio = (user: string, signal?: AbortSignal) =>
  post<PortfolioHistory>({ type: "portfolio", user }, signal);

export type SpotBalance = {
  coin: string;
  token: number;
  hold: string;
  total: string;
  entryNtl?: string;
};

export type SpotState = {
  balances: SpotBalance[];
};

export const fetchSpotState = (user: string, signal?: AbortSignal) =>
  post<SpotState>({ type: "spotClearinghouseState", user }, signal);

export type SpotTokenMeta = {
  name: string;
  szDecimals: number;
  weiDecimals: number;
  index: number;
  tokenId: string;
  isCanonical: boolean;
};

export type SpotPairMeta = {
  name: string;
  tokens: [number, number]; // [base token index, quote token index]
  index: number;
  isCanonical: boolean;
};

export type SpotAssetCtx = {
  coin: string;
  markPx: string;
  midPx?: string;
  prevDayPx: string;
  dayNtlVlm: string;
  circulatingSupply: string;
};

export type SpotMetaAndAssetCtxs = [
  { tokens: SpotTokenMeta[]; universe: SpotPairMeta[] },
  SpotAssetCtx[],
];

export const fetchSpotMetaAndAssetCtxs = (signal?: AbortSignal) =>
  post<SpotMetaAndAssetCtxs>({ type: "spotMetaAndAssetCtxs" }, signal);

export function frameByKey(
  history: PortfolioHistory | undefined,
  key: PortfolioFrameKey,
): PortfolioFrame | undefined {
  return history?.find(([k]) => k === key)?.[1];
}

export type SpotHolding = {
  coin: string;
  token: number;
  total: number;
  usdValue: number | null;
};

// Values spot balances in USD by pricing each token against its USDC pair.
// USDC itself counts at 1.0. Tokens with no USDC pair get usdValue null.
export function computeSpotHoldings(
  spot: SpotState,
  spotCtxs: SpotMetaAndAssetCtxs,
): SpotHolding[] {
  const [meta, ctxs] = spotCtxs;
  const priceByToken = new Map<number, number>();
  meta.universe.forEach((pair, i) => {
    if (pair.tokens[1] !== 0) return; // only TOKEN/USDC pairs
    const ctx = ctxs[i];
    if (!ctx) return;
    const px = parseFloat(ctx.midPx ?? ctx.markPx);
    if (Number.isFinite(px)) priceByToken.set(pair.tokens[0], px);
  });

  const holdings: SpotHolding[] = [];
  for (const b of spot.balances) {
    const total = parseFloat(b.total);
    if (!Number.isFinite(total) || total === 0) continue;
    let usdValue: number | null = null;
    if (b.coin === "USDC") {
      usdValue = total;
    } else {
      const px = priceByToken.get(b.token);
      if (px != null) usdValue = total * px;
    }
    holdings.push({ coin: b.coin, token: b.token, total, usdValue });
  }
  return holdings.sort((a, b) => (b.usdValue ?? 0) - (a.usdValue ?? 0));
}

export type Snapshot = {
  state: ClearinghouseState;
  mids: AllMids;
  portfolio: PortfolioHistory;
  spot: SpotState;
  spotCtxs: SpotMetaAndAssetCtxs;
  fetchedAt: number;
};

export async function fetchSnapshot(
  user: string,
  signal?: AbortSignal,
): Promise<Snapshot> {
  const [state, mids, portfolio, spot, spotCtxs] = await Promise.all([
    fetchClearinghouseState(user, signal),
    fetchAllMids(signal),
    fetchPortfolio(user, signal),
    fetchSpotState(user, signal),
    fetchSpotMetaAndAssetCtxs(signal),
  ]);
  return { state, mids, portfolio, spot, spotCtxs, fetchedAt: Date.now() };
}

export function isValidAddress(addr: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(addr.trim());
}
