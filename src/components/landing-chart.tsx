import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { money, stamp } from "@/domain/display";
import type { Publication } from "./publication";
import type { bars } from "@/server/read";

type Candles = Awaited<ReturnType<typeof bars>>;
export function LandingChart({
  example,
  candles,
}: {
  example: Publication["example"];
  candles: Candles;
}) {
  const event = Date.parse(example.t0) / 1000;
  const points = candles.filter(
    (c) =>
      Number(c.volume) > 0 &&
      Number(c.low) > 0 &&
      Number(c.high) >= Number(c.low),
  );
  const low = Math.min(...points.map((c) => Number(c.low)));
  const high = Math.max(...points.map((c) => Number(c.high)));
  const y = (value: string) =>
    high === low ? 68 : 118 - (96 * (Number(value) - low)) / (high - low);
  const x = (time: number) => 12 + ((time - event + 3600) / 5400) * 396;
  return (
    <figure className="lp-case">
      <div className="lp-case-head">
        <div>
          <p className="lp-caption">From the investigation archive</p>
          <h2>{example.name}</h2>
        </div>
        <Link
          className="lp-case-jump"
          href={"/investigations/" + example.id}
          aria-label={"Replay " + example.name}
        >
          <ArrowUpRight />
        </Link>
      </div>
      <p className="lp-case-amount">{money(example.usd)}</p>
      <p className="lp-case-description">Recorded liquidity withdrawal</p>
      {points.length ? (
        <div className="lp-plot">
          <div className="lp-chart-label">
            <span>Pool price · USD</span>
            <span>5 min candles</span>
          </div>
          <svg
            viewBox="0 0 420 140"
            role="img"
            aria-label={
              points.length +
              " five-minute candles. Price range " +
              money(low) +
              " to " +
              money(high) +
              ". Vertical line marks the withdrawal."
            }
          >
            {[22, 54, 86, 118].map((at) => (
              <line
                key={at}
                x1="0"
                x2="420"
                y1={at}
                y2={at}
                stroke="#345149"
                strokeDasharray="2 5"
              />
            ))}
            <line
              x1={x(event)}
              x2={x(event)}
              y1="3"
              y2="136"
              stroke="#f4c477"
              strokeDasharray="4 3"
            />
            {points.map((c) => {
              const open = y(c.open),
                close = y(c.close);
              const color =
                Number(c.close) >= Number(c.open) ? "#79eac4" : "#fcaaa4";
              const cx = x(c.time + 150);
              return (
                <g key={c.time} fill={color} stroke={color}>
                  <title>
                    {stamp(new Date(c.time * 1000).toISOString()) +
                      " · USD close " +
                      money(c.close)}
                  </title>
                  <line
                    x1={cx}
                    x2={cx}
                    y1={y(c.high)}
                    y2={y(c.low)}
                    strokeWidth="1.65"
                  />
                  <rect
                    x={cx - 5}
                    width="10"
                    y={Math.min(open, close)}
                    height={Math.max(1, Math.abs(open - close))}
                  />
                </g>
              );
            })}
          </svg>
          <div className="lp-chart-times">
            <span>−60 min</span>
            <span>Withdrawal</span>
            <span>+30 min</span>
          </div>
          <p className="lp-chart-note">
            {points.length} closed candles with recorded trading · {money(low)}–
            {money(high)}
          </p>
        </div>
      ) : (
        <p className="lp-chart-gap">
          The archived source identifies this withdrawal. Stored price candles
          are unavailable for this window.
        </p>
      )}
      <figcaption>
        <time dateTime={example.t0}>{stamp(example.t0)}</time>
        <a href="https://www.coingecko.com/en/api">CoinGecko API ↗</a>
      </figcaption>
    </figure>
  );
}
