"use client";

import Link from "next/link";
import { useState } from "react";
import { money, stamp } from "@/domain/display";

export type FlowRow = {
  dex: string;
  name: string;
  pool: string;
  provider_id: string;
  t: string;
  kind: string;
  usd: string | null;
  signature: string;
  status: string | null;
  valuation_status: string;
};

function receipt(status: string | null) {
  return status === "found_success"
    ? "Finalized transaction"
    : status === "found_failed"
      ? "Failed transaction"
      : status === "mismatch"
        ? "Signature mismatch"
        : status === "unavailable"
          ? "Receipt unavailable"
          : "RPC not checked";
}

function usd(row: FlowRow) {
  return row.valuation_status === "Flagged"
    ? "Flagged USD · inspect valuation"
    : money(row.usd);
}

export function FlowLedger({ rows }: { rows: FlowRow[] }) {
  const [shown, setShown] = useState(12);
  const visible = rows.slice(0, shown);
  return (
    <>
      <p className="content muted" role="status" aria-live="polite">
        Showing {visible.length} of {rows.length} recent direct events. Flagged
        USD values are labeled; open Data Integrity to inspect the provider
        value and screening reasons.
      </p>
      <div className="table-scroll flow-ledger-table" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {[
                "UTC",
                "Pool",
                "Protocol",
                "Event",
                "Provider-reported USD",
                "Evidence",
              ].map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.pool + row.provider_id}>
                <td>{stamp(row.t)}</td>
                <td>
                  <Link href={"/pools/" + row.pool}>{row.name}</Link>
                </td>
                <td>{row.dex}</td>
                <td>{row.kind === "add" ? "Deposit" : "Withdrawal"}</td>
                <td>{usd(row)}</td>
                <td>
                  <a
                    href={"https://explorer.solana.com/tx/" + row.signature}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Transaction ↗
                  </a>
                  <small className="subline">{receipt(row.status)}</small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flow-ledger-cards content">
        {visible.map((row) => (
          <article className="evidence-row" key={row.pool + row.provider_id}>
            <div className="flow-card-top">
              <strong>{row.kind === "add" ? "Deposit" : "Withdrawal"}</strong>
              <span className="muted">{stamp(row.t)}</span>
            </div>
            <Link className="text-action" href={"/pools/" + row.pool}>
              {row.name} · {row.dex} →
            </Link>
            <p>{usd(row)}</p>
            <p className="muted">{receipt(row.status)}</p>
            <a
              className="text-action"
              href={"https://explorer.solana.com/tx/" + row.signature}
              target="_blank"
              rel="noreferrer"
            >
              Inspect transaction ↗
            </a>
          </article>
        ))}
      </div>
      {shown < rows.length && (
        <div className="content flow-ledger-more">
          <button
            onClick={() =>
              setShown((count) => Math.min(rows.length, count + 12))
            }
          >
            Show 12 more events
          </button>
        </div>
      )}
    </>
  );
}
