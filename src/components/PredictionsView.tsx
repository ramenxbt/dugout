import { useCallback } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import type { PolymarketState } from "../hooks/usePolymarket";
import { useSort } from "../hooks/useSort";
import { redeemablePositions, redeemableValue } from "../lib/derive";
import {
  fmtCents,
  fmtResolvesIn,
  fmtSignedPct,
  fmtSignedUsd,
  fmtSize,
  fmtUsd,
} from "../lib/format";
import {
  eventUrl,
  parseEndDate,
  type PolymarketPosition,
} from "../lib/polymarket";
import type { Profile } from "../lib/profiles";
import { SortableHeader } from "./SortableHeader";

type Props = {
  profile: Profile;
  pm: PolymarketState;
};

function openEvent(p: PolymarketPosition) {
  const url = eventUrl(p);
  openUrl(url).catch(() => {
    // dev fallback when running in a plain browser
    window.open(url, "_blank", "noopener");
  });
}

export function PredictionsView({ profile, pm }: Props) {
  if (!profile.polymarketAddress) {
    return (
      <div className="empty">
        <div>No Polymarket address on this profile.</div>
        <div className="hint">
          Add the address from your Polymarket profile URL under Profiles and
          your predictions will show up here.
        </div>
      </div>
    );
  }

  if (pm.error && !pm.data) {
    return (
      <div className="empty">
        <div>Could not reach Polymarket.</div>
        <div className="hint mono">{pm.error}</div>
      </div>
    );
  }

  if (!pm.data) {
    return (
      <div className="empty">
        <div>Loading predictions…</div>
      </div>
    );
  }

  const positions = pm.data.positions;
  if (!positions.length) {
    return (
      <div className="empty">
        <div>No prediction positions.</div>
        <div className="hint">
          When this account holds Polymarket positions, they show up here.
        </div>
      </div>
    );
  }

  const redeemable = redeemablePositions(positions);
  const open = positions.filter((p) => !p.redeemable);

  return (
    <div className="predictions-view">
      {redeemable.length > 0 && (
        <section className="redeem-group">
          <div className="section-head">
            <h2 className="section-title">Ready to redeem</h2>
            <span className="redeem-total num pos">
              {fmtUsd(redeemableValue(positions))}
            </span>
          </div>
          <PredictionsTable rows={redeemable} now={pm.data.fetchedAt} redeemGroup />
        </section>
      )}
      <section>
        {redeemable.length > 0 && (
          <div className="section-head">
            <h2 className="section-title">Open positions</h2>
          </div>
        )}
        <PredictionsTable rows={open} now={pm.data.fetchedAt} />
      </section>
    </div>
  );
}

type SortKey =
  | "market"
  | "shares"
  | "avg"
  | "price"
  | "value"
  | "pnl"
  | "pnlPct"
  | "ends";

function PredictionsTable({
  rows,
  now,
  redeemGroup,
}: {
  rows: PolymarketPosition[];
  now: number; // snapshot fetch time, keeps render pure
  redeemGroup?: boolean;
}) {
  const getValue = useCallback(
    (p: PolymarketPosition, key: SortKey): number | string | null => {
      switch (key) {
        case "market":
          return p.title;
        case "shares":
          return p.size;
        case "avg":
          return p.avgPrice;
        case "price":
          return p.curPrice;
        case "value":
          return p.currentValue;
        case "pnl":
          return p.cashPnl;
        case "pnlPct":
          return p.percentPnl;
        case "ends":
          return parseEndDate(p.endDate);
      }
    },
    [],
  );

  const { sorted, sort, onClick } = useSort<PolymarketPosition, SortKey>({
    rows,
    defaultKey: redeemGroup ? "value" : "ends",
    defaultDir: redeemGroup ? "desc" : "asc",
    getValue,
  });

  if (!rows.length) {
    return (
      <div className="empty">
        <div>Nothing here right now.</div>
      </div>
    );
  }

  return (
    <table className="table table-click">
      <thead>
        <tr>
          <SortableHeader<SortKey> label="Market" sortKey="market" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Shares" sortKey="shares" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Avg" sortKey="avg" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Price" sortKey="price" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Value" sortKey="value" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="PnL" sortKey="pnl" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="PnL %" sortKey="pnlPct" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Resolves" sortKey="ends" state={sort} onSort={onClick} />
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map((p) => {
          const endTs = parseEndDate(p.endDate);
          const pnlClass = p.cashPnl > 0 ? "pos" : p.cashPnl < 0 ? "neg" : "";
          const status = p.redeemable
            ? "Redeemable"
            : endTs != null && endTs <= now
              ? "Ended"
              : "Live";
          return (
            <tr
              key={p.asset}
              onClick={() => openEvent(p)}
              title="Open this market on polymarket.com"
            >
              <td className="market-cell">
                <span className="market-cell-inner">
                  <span className="market-title">{p.title}</span>
                  <span className={`tag ${p.outcome === "Yes" ? "tag-long" : "tag-outcome"}`}>
                    {p.outcome}
                  </span>
                </span>
              </td>
              <td className="num">{fmtSize(p.size)}</td>
              <td className="num muted">{fmtCents(p.avgPrice)}</td>
              <td className="num">{fmtCents(p.curPrice)}</td>
              <td className="num">{fmtUsd(p.currentValue)}</td>
              <td className={`num ${pnlClass}`}>{fmtSignedUsd(p.cashPnl)}</td>
              <td className={`num ${pnlClass}`}>
                {fmtSignedPct(p.percentPnl / 100)}
              </td>
              <td className="num muted">
                {endTs != null ? fmtResolvesIn(endTs, now) : "-"}
              </td>
              <td className="muted">{status}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
