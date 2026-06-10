import type { AggregateState } from "../hooks/useAggregateSnapshot";
import type { PolymarketState } from "../hooks/usePolymarket";
import {
  hlDayPnl,
  nearLiquidation,
  nextResolutionTs,
  redeemablePositions,
  redeemableValue,
  resolvingSoon,
  totalUnrealizedPnl,
} from "../lib/derive";
import {
  fmtResolvesIn,
  fmtShortDate,
  fmtSignedUsd,
  fmtUsd,
} from "../lib/format";
import type { Profile } from "../lib/profiles";

type Props = {
  profile: Profile;
  hl: AggregateState;
  pm: PolymarketState;
};

const LOADING = "...";

function pnlClass(n: number): string {
  return n > 0 ? "pos" : n < 0 ? "neg" : "";
}

export function Dashboard({ profile, hl, pm }: Props) {
  const hlConfigured = !!profile.hlAddress;
  const pmConfigured = !!profile.polymarketAddress;

  const perpsValue = hl.data
    ? parseFloat(hl.data.state.marginSummary.accountValue)
    : null;
  const spotValue = hl.data ? hl.data.spotValue : null;
  const pmValue = pm.data ? pm.data.value : null;

  const hlSettled = !hlConfigured || hl.data != null || hl.error != null;
  const pmSettled = !pmConfigured || pm.data != null || pm.error != null;
  const settled = hlSettled && pmSettled;

  const netWorth =
    (perpsValue ?? 0) + (spotValue ?? 0) + (pmValue ?? 0);
  const dayPnl = hl.data ? hlDayPnl(hl.data.portfolio) : null;

  const positions = hl.data?.state.assetPositions ?? [];
  const upnl = totalUnrealizedPnl(positions);

  const pmPositions = pm.data?.positions ?? [];
  const redeemable = redeemablePositions(pmPositions);
  const redeemTotal = redeemableValue(pmPositions);
  const nextTs = nextResolutionTs(pmPositions);
  const soon = resolvingSoon(pmPositions);
  const atRisk = hl.data ? nearLiquidation(positions, hl.data.mids) : [];

  const attention: string[] = [];
  if (redeemable.length > 0) {
    attention.push(
      redeemable.length === 1
        ? `You have a winning position ready to redeem on Polymarket, worth ${fmtUsd(redeemTotal)}.`
        : `You have ${redeemable.length} winning positions ready to redeem on Polymarket, worth ${fmtUsd(redeemTotal)} together.`,
    );
  }
  for (const r of atRisk) {
    attention.push(
      `${r.coin} is within ${r.distPct.toFixed(1)}% of its liquidation price.`,
    );
  }
  if (soon.length === 1) {
    attention.push(`"${soon[0].title}" resolves ${fmtResolvesIn(Date.parse(soon[0].endDate))}.`);
  } else if (soon.length > 1) {
    attention.push(`${soon.length} of your markets resolve within the next 48 hours.`);
  }

  return (
    <div className="dashboard">
      <section className="networth panel">
        <div className="networth-label">Net worth</div>
        <div className="networth-value num">
          {settled ? fmtUsd(netWorth) : LOADING}
        </div>
        <div className="networth-split">
          <span>
            Perps{" "}
            <span className="num">
              {hlConfigured ? (perpsValue != null ? fmtUsd(perpsValue) : LOADING) : fmtUsd(0)}
            </span>
          </span>
          <span className="split-dot">·</span>
          <span>
            Spot{" "}
            <span className="num">
              {hlConfigured ? (spotValue != null ? fmtUsd(spotValue) : LOADING) : fmtUsd(0)}
            </span>
          </span>
          <span className="split-dot">·</span>
          <span>
            Predictions{" "}
            <span className="num">
              {pmConfigured ? (pmValue != null ? fmtUsd(pmValue) : LOADING) : fmtUsd(0)}
            </span>
          </span>
          {dayPnl != null && (
            <>
              <span className="split-dot">·</span>
              <span>
                Hyperliquid today{" "}
                <span className={`num ${pnlClass(dayPnl)}`}>
                  {fmtSignedUsd(dayPnl)}
                </span>
              </span>
            </>
          )}
        </div>
        {(hl.error || pm.error) && (
          <div className="networth-error">
            {hl.error && <span>Hyperliquid is not answering right now.</span>}{" "}
            {pm.error && <span>Polymarket is not answering right now.</span>}{" "}
            Dugout keeps retrying on its own.
          </div>
        )}
      </section>

      {attention.length > 0 && (
        <section className="attention">
          <div className="attention-title">Needs attention</div>
          {attention.map((line) => (
            <div className="attention-line" key={line}>
              {line}
            </div>
          ))}
        </section>
      )}

      <section className="venue-grid">
        <div className="venue-card">
          <div className="venue-name">Perps</div>
          {!hlConfigured ? (
            <div className="venue-empty">
              No Hyperliquid address on this profile. Add one under Profiles to
              see perps here.
            </div>
          ) : (
            <>
              <div className="venue-value num">
                {perpsValue != null ? fmtUsd(perpsValue) : LOADING}
              </div>
              <div className="venue-sub">
                {hl.data
                  ? `${positions.length} open position${positions.length === 1 ? "" : "s"}`
                  : "loading positions"}
              </div>
              <div className="venue-stat">
                <span className="venue-stat-key">Unrealized PnL</span>
                <span className={`num ${pnlClass(upnl)}`}>
                  {hl.data ? fmtSignedUsd(upnl) : LOADING}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="venue-card">
          <div className="venue-name">Spot</div>
          {!hlConfigured ? (
            <div className="venue-empty">
              No Hyperliquid address on this profile. Spot balances live on the
              same address as perps.
            </div>
          ) : (
            <>
              <div className="venue-value num">
                {spotValue != null ? fmtUsd(spotValue) : LOADING}
              </div>
              <div className="venue-sub">
                {hl.data
                  ? `${hl.data.spotHoldings.length} token${hl.data.spotHoldings.length === 1 ? "" : "s"} held`
                  : "loading balances"}
              </div>
              <div className="venue-stat">
                <span className="venue-stat-key">Largest holding</span>
                <span className="num">
                  {hl.data && hl.data.spotHoldings.length > 0
                    ? `${hl.data.spotHoldings[0].coin} ${
                        hl.data.spotHoldings[0].usdValue != null
                          ? fmtUsd(hl.data.spotHoldings[0].usdValue)
                          : ""
                      }`.trim()
                    : "none"}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="venue-card">
          <div className="venue-name">Predictions</div>
          {!pmConfigured ? (
            <div className="venue-empty">
              No Polymarket address on this profile. Add the address from your
              Polymarket profile URL under Profiles.
            </div>
          ) : (
            <>
              <div className="venue-value num">
                {pmValue != null ? fmtUsd(pmValue) : LOADING}
              </div>
              <div className="venue-sub">
                {pm.data
                  ? `${pmPositions.length} position${pmPositions.length === 1 ? "" : "s"}`
                  : "loading positions"}
              </div>
              <div className="venue-stat">
                <span className="venue-stat-key">Next resolution</span>
                <span className="num">
                  {pm.data
                    ? nextTs != null
                      ? `${fmtShortDate(nextTs)} (${fmtResolvesIn(nextTs)})`
                      : "none scheduled"
                    : LOADING}
                </span>
              </div>
              {redeemable.length > 0 && (
                <div className="venue-stat">
                  <span className="venue-stat-key">Ready to redeem</span>
                  <span className="num pos">
                    {redeemable.length} ({fmtUsd(redeemTotal)})
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
