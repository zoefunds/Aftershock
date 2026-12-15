import Link from "next/link";
import { ArrowDownRight, ChevronRight } from "lucide-react";
import type { FeedItem } from "@/server/read";
import { clock, money, signed } from "@/domain/display";
import { Badge, Empty } from "./ui";
export function Feed({ items }: { items: FeedItem[] }) {
  if (!items.length)
    return (
      <Empty title="No matching investigations">
        Try a different period or filter. Coverage depends on the monitored
        sample.
      </Empty>
    );
  return (
    <div className="table-scroll" tabIndex={0}>
      <table className="feed">
        <thead>
          <tr>
            <th>Pool / event</th>
            <th>Observed UTC</th>
            <th>Withdrawal</th>
            <th>30m return</th>
            <th>Transaction</th>
            <th>
              <span className="sr">Open event</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((e) => (
            <tr key={e.id}>
              <td>
                <Link className="instrument" href={"/investigations/" + e.id}>
                  <span className="token-icon">{e.name.slice(0, 1)}</span>
                  <span>
                    <b>{e.name}</b>
                    <small>
                      <ArrowDownRight size={12} />
                      Liquidity removal
                    </small>
                  </span>
                </Link>
              </td>
              <td className="mono">
                {e.t0.slice(5, 10)} <span className="muted">{clock(e.t0)}</span>
              </td>
              <td className="mono">
                {e.valuation_status === "Flagged"
                  ? "Flagged USD"
                  : money(e.usd, true)}
              </td>
              <td
                className={
                  "mono " +
                  (Number(e.response) < 0
                    ? "negative"
                    : Number(e.response) > 0
                      ? "positive"
                      : "")
                }
              >
                {signed(e.response)}
              </td>
              <td>
                <Badge
                  tone={e.rpc_status === "found_success" ? "green" : "neutral"}
                >
                  {e.rpc_status === "found_success"
                    ? "Found onchain"
                    : e.rpc_status.replaceAll("_", " ")}
                </Badge>
              </td>
              <td>
                <Link
                  className="icon-button"
                  aria-label={"Investigate " + e.name + " at " + e.t0}
                  href={"/investigations/" + e.id}
                >
                  <ChevronRight size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
