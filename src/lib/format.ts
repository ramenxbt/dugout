const NONE = "-";

const usd0 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const usd2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const pct2 = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function fmtUsd(value: string | number, decimals: 0 | 2 = 2): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(n)) return NONE;
  return decimals === 0 ? usd0.format(n) : usd2.format(n);
}

export function fmtSignedUsd(value: string | number): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(n)) return NONE;
  const sign = n > 0 ? "+" : "";
  return `${sign}${usd2.format(n)}`;
}

export function fmtNum(value: string | number, maxFrac = 4): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(n)) return NONE;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFrac,
  }).format(n);
}

export function fmtPct(value: string | number): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(n)) return NONE;
  return pct2.format(n);
}

export function fmtSignedPct(value: string | number): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(n)) return NONE;
  const sign = n > 0 ? "+" : "";
  return `${sign}${pct2.format(n)}`;
}

export function fmtSize(value: string | number): string {
  return fmtNum(value, 6);
}

export function fmtPrice(value: string | number): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(n)) return NONE;
  if (n >= 1000) return fmtNum(n, 2);
  if (n >= 1) return fmtNum(n, 4);
  return fmtNum(n, 6);
}

// Polymarket prices are probabilities in [0, 1]; show cents.
export function fmtCents(value: number): string {
  if (!Number.isFinite(value)) return NONE;
  return `${(value * 100).toFixed(1)}c`;
}

export function shortAddress(addr: string): string {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function timeAgo(ts: number): string {
  const d = Math.max(0, Date.now() - ts);
  if (d < 1000) return "just now";
  if (d < 60_000) return `${Math.floor(d / 1000)}s ago`;
  if (d < 3_600_000) return `${Math.floor(d / 60_000)}m ago`;
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)}h ago`;
  return `${Math.floor(d / 86_400_000)}d ago`;
}

// Humanized countdown to a market resolution: "2d 4h", "6h", "today", "ended".
export function fmtResolvesIn(endTs: number, now = Date.now()): string {
  const diff = endTs - now;
  if (diff <= 0) return "ended";
  const end = new Date(endTs);
  const today = new Date(now);
  if (end.toDateString() === today.toDateString()) return "today";
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  if (days === 0) return hours > 0 ? `${hours}h` : "today";
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}

export function fmtShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
