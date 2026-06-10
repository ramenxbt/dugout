import { useCallback } from "react";
import type { AggregateState } from "../hooks/useAggregateSnapshot";
import { useSort } from "../hooks/useSort";
import type { TaggedAssetPosition } from "../lib/aggregate";
import { LIQ_WARN_PCT, liqDistancePct, totalUnrealizedPnl } from "../lib/derive";
import type { AllMids } from "../lib/hl";
import {
  fmtPrice,
  fmtSignedUsd,
  fmtSize,
  fmtUsd,
} from "../lib/format";
import type { Profile } from "../lib/profiles";
import { SortableHeader } from "./SortableHeader";

type Props = {
  profile: Profile;
  hl: AggregateState;
};

export function PerpsView({ profile, hl }: Props) {
  if (!profile.hlAddress) {
    return (
      <div className="empty">
        <div>No Hyperliquid address on this profile.</div>
        <div className="hint">
          Add one under Profiles and your perp positions will show up here.
        </div>
      </div>
    );
  }

  if (hl.error && !hl.data) {
    return (
      <div className="empty">
        <div>Could not reach Hyperliquid.</div>
        <div className="hint mono">{hl.error}</div>
      </div>
    );
  }

  if (!hl.data) {
    return (
      <div className="empty">
        <div>Loading positions…</div>
      </div>
    );
  }

  const state = hl.data.state;
  const upnl = totalUnrealizedPnl(state.assetPositions);
  const upnlClass = upnl > 0 ? "pos" : upnl < 0 ? "neg" : "";

  return (
    <div className="perps-view">
      <div className="summary">
        <SummaryCell k="Account value" v={fmtUsd(state.marginSummary.accountValue)} strong />
        <SummaryCell k="Unrealized PnL" v={fmtSignedUsd(upnl)} valueClass={upnlClass} />
        <SummaryCell k="Notional" v={fmtUsd(state.marginSummary.totalNtlPos)} />
        <SummaryCell k="Margin used" v={fmtUsd(state.marginSummary.totalMarginUsed)} />
        <SummaryCell k="Withdrawable" v={fmtUsd(state.withdrawable)} />
        <SummaryCell k="Open positions" v={String(state.assetPositions.length)} />
      </div>
      <PerpsTable positions={state.assetPositions} mids={hl.data.mids} />
    </div>
  );
}

function SummaryCell({
  k,
  v,
  strong,
  valueClass,
}: {
  k: string;
  v: string;
  strong?: boolean;
  valueClass?: string;
}) {
  return (
    <div className="summary-cell">
      <div className="summary-key">{k}</div>
      <div className={`summary-value num ${strong ? "strong" : ""} ${valueClass ?? ""}`}>
        {v}
      </div>
    </div>
  );
}

type SortKey =
  | "coin"
  | "side"
  | "size"
  | "value"
  | "entry"
  | "mark"
  | "liq"
  | "liqDist"
  | "lev"
  | "upnl";

function PerpsTable({
  positions,
  mids,
}: {
  positions: TaggedAssetPosition[];
  mids: AllMids;
}) {
  const getValue = useCallback(
    (ap: TaggedAssetPosition, key: SortKey): number | string | null => {
      const p = ap.position;
      const mark = mids[p.coin] ? parseFloat(mids[p.coin]) : null;
      switch (key) {
        case "coin":
          return p.coin;
        case "side":
          return parseFloat(p.szi) > 0 ? "long" : "short";
        case "size":
          return Math.abs(parseFloat(p.szi));
        case "value":
          return parseFloat(p.positionValue);
        case "entry":
          return p.entryPx ? parseFloat(p.entryPx) : null;
        case "mark":
          return mark;
        case "liq":
          return p.liquidationPx ? parseFloat(p.liquidationPx) : null;
        case "liqDist":
          return liqDistancePct(
            mark,
            p.liquidationPx ? parseFloat(p.liquidationPx) : null,
          );
        case "lev":
          return p.leverage.value;
        case "upnl":
          return parseFloat(p.unrealizedPnl);
      }
    },
    [mids],
  );

  const { sorted, sort, onClick } = useSort<TaggedAssetPosition, SortKey>({
    rows: positions,
    defaultKey: "value",
    defaultDir: "desc",
    getValue,
  });

  if (!positions.length) {
    return (
      <div className="empty">
        <div>No open positions.</div>
        <div className="hint">
          When this wallet opens a perp position, it shows up here within a few
          seconds.
        </div>
      </div>
    );
  }

  return (
    <table className="table">
      <thead>
        <tr>
          <SortableHeader<SortKey> label="Coin" sortKey="coin" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Side" sortKey="side" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Size" sortKey="size" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Notional" sortKey="value" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Entry" sortKey="entry" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Mark" sortKey="mark" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Liq price" sortKey="liq" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="To liq" sortKey="liqDist" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Lev" sortKey="lev" state={sort} onSort={onClick} />
          <SortableHeader<SortKey> label="Unrealized PnL" sortKey="upnl" state={sort} onSort={onClick} />
        </tr>
      </thead>
      <tbody>
        {sorted.map((ap) => {
          const p = ap.position;
          const sz = parseFloat(p.szi);
          const isLong = sz > 0;
          const upnl = parseFloat(p.unrealizedPnl);
          const mark = mids[p.coin] ? parseFloat(mids[p.coin]) : null;
          const liq = p.liquidationPx ? parseFloat(p.liquidationPx) : null;
          const dist = liqDistancePct(mark, liq);
          const upnlClass = upnl > 0 ? "pos" : upnl < 0 ? "neg" : "";
          return (
            <tr key={`${ap.wallet?.address ?? "self"}:${p.coin}`}>
              <td>
                <span className="coin">{p.coin}</span>
              </td>
              <td>
                <span className={isLong ? "tag tag-long" : "tag tag-short"}>
                  {isLong ? "Long" : "Short"}
                </span>
              </td>
              <td className="num">{fmtSize(Math.abs(sz))}</td>
              <td className="num">{fmtUsd(p.positionValue)}</td>
              <td className="num">{p.entryPx ? fmtPrice(p.entryPx) : "-"}</td>
              <td className="num">{mark != null ? fmtPrice(mark) : "-"}</td>
              <td className="num muted">{liq != null ? fmtPrice(liq) : "-"}</td>
              <td
                className={`num ${dist != null && dist <= LIQ_WARN_PCT ? "warn" : "muted"}`}
              >
                {dist != null ? (dist > 999 ? "999%+" : `${dist.toFixed(1)}%`) : "-"}
              </td>
              <td className="num muted">
                {p.leverage.value}x {p.leverage.type === "isolated" ? "iso" : ""}
              </td>
              <td className={`num ${upnlClass}`}>{fmtSignedUsd(upnl)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
