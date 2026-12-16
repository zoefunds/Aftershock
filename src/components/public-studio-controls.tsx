"use client";

import { useState } from "react";

export type PublicQuestion =
  "activity" | "fragmentation" | "brief" | "resilience" | "lifecycle";

export function PublicStudioControls({
  question,
  mint,
}: {
  question: PublicQuestion | null;
  mint: string;
}) {
  const [kind, setKind] = useState<PublicQuestion>(question ?? "activity");
  return (
    <form className="filters studio-public-form" action="/studio">
      <label>
        Research question
        <select
          name="question"
          value={kind}
          onChange={(event) => setKind(event.target.value as PublicQuestion)}
        >
          <option value="activity">DEX reserve and volume</option>
          <option value="fragmentation">Token pool fragmentation</option>
          <option value="brief">Largest-pool sensitivity</option>
          <option value="resilience">Post-withdrawal resilience</option>
          <option value="lifecycle">Token market lifecycle</option>
        </select>
      </label>
      {kind === "lifecycle" && (
        <label>
          Canonical Solana mint
          <input
            name="mint"
            defaultValue={mint}
            required
            minLength={32}
            maxLength={44}
            pattern="[1-9A-HJ-NP-Za-km-z]{32,44}"
            placeholder="Mint address"
            autoComplete="off"
          />
        </label>
      )}
      <button className="primary">Analyze stored evidence</button>
    </form>
  );
}
