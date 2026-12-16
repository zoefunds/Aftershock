"use client";

import Link from "next/link";
import { useState } from "react";
import { short } from "@/domain/display";

export type TokenDirectoryItem = {
  mint: string;
  symbol: string | null;
  pools: number;
  venues: number;
};

export function TokenDirectoryResults({
  items,
}: {
  items: TokenDirectoryItem[];
}) {
  const [limit, setLimit] = useState(20);
  const visible = items.slice(0, limit);
  return (
    <>
      <p className="market-result-count" role="status">
        Showing {visible.length} of {items.length} mints on this server page
      </p>
      <div className="table-scroll token-directory-table" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th>Token</th>
              <th>Mint</th>
              <th>Discovered pools</th>
              <th>DEXes</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((token) => (
              <tr key={token.mint}>
                <td>
                  <Link href={"/tokens/" + token.mint}>
                    {token.symbol || short(token.mint)}
                  </Link>
                </td>
                <td>{short(token.mint)}</td>
                <td>{token.pools}</td>
                <td>{token.venues}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div
        className="token-directory-cards"
        role="list"
        aria-label="Tracked mints"
      >
        {visible.map((token) => (
          <article
            className="token-directory-card"
            role="listitem"
            key={token.mint}
          >
            <Link
              href={"/tokens/" + token.mint}
              aria-label={(token.symbol || "Token") + " · " + token.mint}
            >
              {token.symbol || short(token.mint)}
            </Link>
            <span>
              {token.pools} {token.pools === 1 ? "pool" : "pools"} ·{" "}
              {token.venues} {token.venues === 1 ? "DEX" : "DEXes"}
            </span>
            <span className="token-directory-mint" title={token.mint}>
              Mint {short(token.mint)}
            </span>
          </article>
        ))}
      </div>
      {visible.length < items.length && (
        <div className="market-result-more">
          <button type="button" onClick={() => setLimit((value) => value + 20)}>
            Show {Math.min(20, items.length - visible.length)} more mints
          </button>
        </div>
      )}
    </>
  );
}
