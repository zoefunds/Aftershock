"use client";
import { useState } from "react";
import Link from "next/link";
import { money } from "@/domain/display";

type ProtocolFlow = {
  dex: string;
  name: string;
  adds: number;
  removes: number;
  added_usd: string | null;
  removed_usd: string | null;
  flagged: number;
  unpriced: number;
};

export function ProtocolFlows({
  rows,
  period,
  kind,
}: {
  rows: ProtocolFlow[];
  period: "24h" | "7d";
  kind: "" | "add" | "remove";
}) {
  const [metric, setMetric] = useState<"count" | "usd">("count");
  const directions = [
    { key: "add", label: "Deposits", color: "var(--accent)" },
    { key: "remove", label: "Withdrawals", color: "var(--negative)" },
  ].filter((direction) => !kind || direction.key === kind);
  const value = (row: ProtocolFlow, direction: string) => {
    if (metric === "count") return direction === "add" ? row.adds : row.removes;
    const amount = Number(
      direction === "add" ? row.added_usd : row.removed_usd,
    );
    return Number.isFinite(amount) && amount >= 0 ? amount : 0;
  };
  const max = Math.max(
    1,
    ...rows.flatMap((row) =>
      directions.map((direction) => value(row, direction.key)),
    ),
  );
  return (
    <div className="content">
      <div className="protocol-flow-controls">
        <p className="muted">
          Gross direct events on verified CoinGecko endpoint integrations.
        </p>
        <label>
          Compare by{" "}
          <select
            aria-label="Protocol flow comparison metric"
            value={metric}
            onChange={(event) =>
              setMetric(event.target.value === "usd" ? "usd" : "count")
            }
          >
            <option value="count">Event count</option>
            <option value="usd">Screened reported USD</option>
          </select>
        </label>
      </div>
      <div className="protocol-flow-list">
        {rows.map((row) => (
          <section className="protocol-flow-row" key={row.dex}>
            <div className="protocol-flow-heading">
              <strong>{row.name}</strong>
              <Link
                href={
                  "/integrity?" +
                  new URLSearchParams({ dex: row.dex, period, kind })
                }
              >
                Inspect events ↗
              </Link>
            </div>
            {directions.map((direction) => {
              const amount = value(row, direction.key);
              const valid = Number.isFinite(amount) && amount > 0;
              const display =
                metric === "count"
                  ? String(amount)
                  : direction.key === "add"
                    ? money(row.added_usd)
                    : money(row.removed_usd);
              return (
                <div className="protocol-flow-line" key={direction.key}>
                  <span>{direction.label}</span>
                  <span className="protocol-flow-track" aria-hidden="true">
                    {valid && (
                      <span
                        style={{
                          width: `${Math.max(0.5, (amount / max) * 100)}%`,
                          background: direction.color,
                        }}
                      />
                    )}
                  </span>
                  <strong>{display}</strong>
                </div>
              );
            })}
            {(row.flagged > 0 || row.unpriced > 0) && (
              <p className="sub">
                {row.flagged} flagged value{row.flagged === 1 ? "" : "s"}{" "}
                excluded from USD bars · {row.unpriced} event
                {row.unpriced === 1 ? "" : "s"} without USD
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
