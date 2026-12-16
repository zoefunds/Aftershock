"use client";

import Link from "next/link";
import { useState } from "react";
import { marketFlags, mintIdentity } from "@/domain/identity";
import { money, short, signed, stamp } from "@/domain/display";

export type MarketResult = {
  address: string;
  name: string;
  mint: string;
  quote: string;
  implementation: string;
  active: boolean;
  reserve: string | null;
  volume: string | null;
  change_h24: string | null;
  market_cap: string | null;
  fdv: string | null;
  base_fields_applicable: boolean | null;
  captured_at: string | null;
};

export function MarketResults({ items }: { items: MarketResult[] }) {
  const [limit, setLimit] = useState(20);
  const visible = items.slice(0, limit);
  return (
    <>
      <p className="market-result-count" role="status">
        Showing {visible.length} of {items.length} pools on this server page
      </p>
      <div className="table-scroll market-result-table" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {[
                "Pool / base mint",
                "Protocol",
                "Reserve USD",
                "Volume · 24h",
                "Price · 24h",
                "Market cap / FDV",
                "Captured",
              ].map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((pool) => (
              <tr key={pool.address}>
                <td>
                  <Link href={"/pools/" + pool.address}>{pool.name}</Link>
                  <small className="subline">
                    <Link href={"/tokens/" + pool.mint}>
                      {short(pool.mint)}
                    </Link>
                    {" · "}
                    {pool.active ? "Monitoring" : "Discovered"}
                  </small>
                  <small className="subline">
                    {mintIdentity(pool.mint, pool.name.split(" / ")[0])
                      .reference?.name || "Issuer unverified"}
                    {" · quote "}
                    <Link href={"/tokens/" + pool.quote}>
                      {short(pool.quote)}
                    </Link>
                  </small>
                </td>
                <td>{pool.implementation}</td>
                <td>
                  {money(pool.reserve, true)}
                  {marketFlags(pool).map((flag) => (
                    <small className="subline" key={flag}>
                      {flag} · unverified
                    </small>
                  ))}
                </td>
                <td>{money(pool.volume, true)}</td>
                <td>{signed(pool.change_h24)}</td>
                <td>
                  {money(pool.market_cap, true)} / {money(pool.fdv, true)}
                  {pool.base_fields_applicable === false && (
                    <small className="subline">
                      Source requested a different or unspecified mint.
                      Base-token marks are unavailable.
                    </small>
                  )}
                </td>
                <td>{stamp(pool.captured_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div
        className="market-result-cards"
        role="list"
        aria-label="Pool markets"
      >
        {visible.map((pool) => (
          <article
            className="market-result-card"
            role="listitem"
            key={pool.address}
          >
            <div className="market-result-head">
              <Link href={"/pools/" + pool.address}>{pool.name}</Link>
              <span>{pool.active ? "Monitoring" : "Discovered"}</span>
            </div>
            <p>
              {pool.implementation} · base{" "}
              <Link href={"/tokens/" + pool.mint}>{short(pool.mint)}</Link> ·
              quote{" "}
              <Link href={"/tokens/" + pool.quote}>{short(pool.quote)}</Link>
            </p>
            <dl className="market-result-metrics">
              <div>
                <dt>Reserve USD</dt>
                <dd>{money(pool.reserve, true)}</dd>
              </div>
              <div>
                <dt>24h volume</dt>
                <dd>{money(pool.volume, true)}</dd>
              </div>
              <div>
                <dt>24h price</dt>
                <dd>{signed(pool.change_h24)}</dd>
              </div>
              <div>
                <dt>Market cap / FDV</dt>
                <dd>
                  {money(pool.market_cap, true)} / {money(pool.fdv, true)}
                </dd>
              </div>
            </dl>
            {marketFlags(pool).map((flag) => (
              <small className="market-result-flag" key={flag}>
                {flag} · unverified
              </small>
            ))}
            {pool.base_fields_applicable === false && (
              <small className="market-result-flag">
                Base-token marks unavailable · source subject differs
              </small>
            )}
            <small className="market-result-capture">
              Captured {stamp(pool.captured_at)} · issuer{" "}
              {mintIdentity(pool.mint, pool.name.split(" / ")[0]).reference
                ?.name || "unverified"}
            </small>
          </article>
        ))}
      </div>
      {visible.length < items.length && (
        <div className="market-result-more">
          <button type="button" onClick={() => setLimit((value) => value + 20)}>
            Show {Math.min(20, items.length - visible.length)} more pools
          </button>
        </div>
      )}
    </>
  );
}
