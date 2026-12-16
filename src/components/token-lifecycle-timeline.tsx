"use client";

import Link from "next/link";
import { useState } from "react";
import { stamp } from "@/domain/display";

export type TokenMilestone = {
  t: string;
  label: string;
  name: string;
  href: string;
  dex: string;
  evidence?: string;
};

const STEP = 20;
export function TokenLifecycleTimeline({ rows }: { rows: TokenMilestone[] }) {
  const [recentCount, setRecentCount] = useState(STEP);
  const firstRecent = Math.max(1, rows.length - recentCount);
  const hidden = Math.max(0, firstRecent - 1);
  const shown = rows.length - hidden;
  const renderRow = (row: TokenMilestone, index: number) => (
    <div className="lifecycle-row" key={`${row.t}-${row.href}-${index}`}>
      <time>{stamp(row.t)}</time>
      <span>
        {row.label} · {row.dex}
        {row.evidence && <small className="subline">{row.evidence}</small>}
      </span>
      <Link href={row.href}>{row.name} ↗</Link>
    </div>
  );
  return (
    <>
      <p className="sub" role="status" aria-live="polite">
        Showing {shown} of {rows.length} source-dated milestones:{" "}
        {hidden > 0
          ? "the earliest observed and the latest records"
          : "the complete stored sequence"}
        .
      </p>
      {rows[0] && renderRow(rows[0], 0)}
      {hidden > 0 && (
        <p className="sub">
          {hidden} intermediate milestones are available below.
        </p>
      )}
      {rows
        .slice(firstRecent)
        .map((row, index) => renderRow(row, firstRecent + index))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() =>
            setRecentCount((count) => Math.min(rows.length, count + STEP))
          }
        >
          Show {Math.min(STEP, hidden)} earlier milestones
        </button>
      )}
    </>
  );
}
