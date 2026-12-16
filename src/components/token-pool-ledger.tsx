"use client";

import Link from "next/link";
import { useState } from "react";
import { fmt, money, stamp } from "@/domain/display";

export type TokenPoolRow = {
  address: string;
  name: string;
  dex: string;
  role: "Base" | "Quote";
  reserve: string | null;
  share: string | null;
  capturedAt: string | null;
  coverage: string;
};

const PAGE_SIZE = 25;
export function TokenPoolLedger({ rows }: { rows: TokenPoolRow[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const visible = rows.slice(0, shown);
  return (
    <>
      <p className="content muted" role="status" aria-live="polite">
        Showing {visible.length} of {rows.length} listed pools. Summary metrics
        above use the full eligible sample.
      </p>
      <div className="table-scroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th>Pool</th>
              <th>Protocol</th>
              <th>Mint role</th>
              <th>Pool reserve</th>
              <th>Share</th>
              <th>Observation</th>
              <th>Coverage</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((pool) => (
              <tr key={pool.address}>
                <td>
                  <Link href={"/pools/" + pool.address}>{pool.name}</Link>
                </td>
                <td>{pool.dex}</td>
                <td>{pool.role}</td>
                <td>{money(pool.reserve, true)}</td>
                <td>
                  {pool.share == null
                    ? "—"
                    : Number(pool.share) > 0 && Number(pool.share) < 0.01
                      ? "<0.01%"
                      : fmt(pool.share) + "%"}
                </td>
                <td>{stamp(pool.capturedAt)}</td>
                <td>{pool.coverage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown < rows.length && (
        <div className="content">
          <button
            type="button"
            onClick={() =>
              setShown((count) => Math.min(rows.length, count + PAGE_SIZE))
            }
          >
            Show {Math.min(PAGE_SIZE, rows.length - shown)} more pools
          </button>
        </div>
      )}
    </>
  );
}
