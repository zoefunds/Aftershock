"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function StudioControls({
  id,
  digest,
}: {
  id?: string;
  digest?: string;
}) {
  const router = useRouter(),
    [working, setWorking] = useState(false),
    [message, setMessage] = useState(""),
    [reviewed, setReviewed] = useState(false),
    [kind, setKind] = useState("resilience");
  return (
    <form
      className="filters"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setWorking(true);
        setMessage("");
        try {
          const response = await fetch(
            "/api/v1/admin/market-studies" + (id ? "/" + id + "/publish" : ""),
            {
              method: "POST",
              headers: {
                "content-type": "application/json",
                "x-aftershock-action": "operator",
              },
              body: JSON.stringify(
                id
                  ? { digest, reviewed }
                  : {
                      kind: form.get("kind"),
                      ...(kind === "lifecycle"
                        ? { mint: String(form.get("mint") || "").trim() }
                        : {}),
                    },
              ),
            },
          );
          const body = await response.json();
          if (!response.ok)
            throw new Error(
              body.error?.message ||
                "Unable to complete the research operation.",
            );
          router.push(
            id ? "/reports/market/" + id : "/studio?preview=" + body.data.id,
          );
          router.refresh();
        } catch (err) {
          setMessage(err instanceof Error ? err.message : "Request failed");
        } finally {
          setWorking(false);
        }
      }}
    >
      {id ? (
        <label>
          <input
            type="checkbox"
            checked={reviewed}
            onChange={(e) => setReviewed(e.target.checked)}
          />{" "}
          I reviewed the sample, calculations and limitations.
        </label>
      ) : (
        <>
          <label>
            Research question
            <select
              name="kind"
              value={kind}
              onChange={(event) => setKind(event.target.value)}
            >
              <option value="resilience">
                How did markets respond in the 30 minutes after withdrawals?
              </option>
              <option value="activity">
                How does trading volume compare with reserve distribution?
              </option>
              <option value="fragmentation">
                How fragmented are the observed pools for each base mint?
              </option>
              <option value="brief">
                How sensitive is the long-tail market picture to its largest
                pool?
              </option>
              <option value="lifecycle">
                How has one mint appeared across observed Solana markets?
              </option>
            </select>
          </label>
          {kind === "lifecycle" && (
            <label>
              Canonical token mint
              <input
                name="mint"
                required
                minLength={32}
                maxLength={44}
                placeholder="Solana mint address"
                autoComplete="off"
              />
            </label>
          )}
        </>
      )}
      <button className="primary" disabled={working || (!!id && !reviewed)}>
        {working
          ? "Processing…"
          : id
            ? "Publish reviewed edition"
            : "Freeze a research draft"}
      </button>
      <span role="status">{message}</span>
    </form>
  );
}
