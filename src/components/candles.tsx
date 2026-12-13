"use client";
import { useEffect, useRef } from "react";
import {
  createChart,
  ColorType,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  createSeriesMarkers,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import type { replay } from "@/server/read";
type Replay = NonNullable<Awaited<ReturnType<typeof replay>>>;
const timestamp = (v: number) => Math.floor(v) as UTCTimestamp;
export default function CandleChart({
  data,
  cursor,
  benchmark,
  onSelect,
  onRange,
}: {
  data: Replay;
  cursor: number;
  benchmark: boolean;
  onRange: (range: [number, number]) => void;
  onSelect?: (t: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    cursorRef = useRef(cursor),
    callback = useRef(onSelect);
  const refresh = useRef<((t: number) => void) | null>(null);
  useEffect(() => {
    callback.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    cursorRef.current = cursor;
    refresh.current?.(cursor);
  }, [cursor]);
  useEffect(() => {
    if (!host.current || !data.candles.length) return;
    const chart = createChart(host.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "#121c2a" },
        textColor: "#b8c6d5",
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: "#1d2a3a" },
        horzLines: { color: "#233142" },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: "#344354",
      },
      rightPriceScale: {
        borderColor: "#344354",
        scaleMargins: { top: 0.1, bottom: 0.26 },
      },
      localization: {
        locale: "en-GB",
        timeFormatter: (t: Time) =>
          new Date(Number(t) * 1000)
            .toISOString()
            .slice(5, 16)
            .replace("T", " ") + " UTC",
      },
    });
    const bars = data.candles,
      low = Math.min(...bars.map((b) => Number(b.low)));
    const price = chart.addSeries(CandlestickSeries, {
      upColor: "#44e6ba",
      downColor: "#ff8985",
      wickUpColor: "#44e6ba",
      wickDownColor: "#ff8985",
      borderVisible: false,
      priceFormat: {
        type: "price",
        precision: Math.min(12, Math.max(2, 2 - Math.floor(Math.log10(low)))),
        minMove:
          10 ** -Math.min(12, Math.max(2, 2 - Math.floor(Math.log10(low)))),
      },
    });
    const volume = chart.addSeries(HistogramSeries, {
      priceScaleId: "volume",
      priceFormat: { type: "volume" },
      priceLineVisible: false,
      lastValueVisible: false,
    });
    volume
      .priceScale()
      .applyOptions({ scaleMargins: { top: 0.83, bottom: 0 } });
    const sol = chart.addSeries(LineSeries, {
      priceScaleId: "left",
      color: "#8daaf2",
      lineWidth: 1,
      visible: benchmark,
      title: "SOL (base 100)",
      lastValueVisible: false,
      priceLineVisible: false,
    });
    chart.priceScale("left").applyOptions({ visible: benchmark });
    const times = bars.map((b) => b.time + 300);
    const lo = Date.parse(data.lo) / 1000,
      hi = Date.parse(data.hi) / 1000,
      t0 = Date.parse(data.t0) / 1000;
    const axis = chart.addSeries(LineSeries, {
      priceLineVisible: false,
      lastValueVisible: false,
      lineVisible: false,
    });
    axis.setData(
      [
        ...new Set([
          lo,
          t0,
          hi,
          ...times,
          ...Array.from(
            { length: Math.floor((hi - lo) / 300) + 1 },
            (_, i) => Math.floor(lo / 300) * 300 + i * 300,
          ),
        ]),
      ]
        .sort((a, b) => a - b)
        .map((t) => ({ time: timestamp(t) })),
    );
    const markers = createSeriesMarkers(price, []);
    const draw = (t: number) => {
      price.setData(
        bars
          .filter((b) => b.time + 300 <= t)
          .map((b) => ({
            time: timestamp(b.time + 300),
            open: +b.open,
            high: +b.high,
            low: +b.low,
            close: +b.close,
          })),
      );
      volume.setData(
        bars
          .filter((b) => b.time + 300 <= t)
          .map((b) => ({
            time: timestamp(b.time + 300),
            value: +b.volume,
            color: +b.close >= +b.open ? "#276658" : "#774948",
          })),
      );
      const unique = new Map(
        data.benchmark
          .filter((p) => Date.parse(p.t) / 1000 <= t)
          .map((p) => [Math.floor(Date.parse(p.t) / 1000), p]),
      );
      sol.setData(
        [...unique].map(([time, p]) => ({
          time: timestamp(time),
          value: (100 * Number(p.price)) / Number(data.benchmark[0].price),
        })),
      );
      markers.setMarkers(
        data.markers
          .filter((m) => m.kind !== "trade" && Date.parse(m.time) / 1000 <= t)
          .map((m) => ({
            time: timestamp(Date.parse(m.time) / 1000),
            position: m.kind === "remove" ? "aboveBar" : "belowBar",
            shape: m.kind === "remove" ? "arrowDown" : "arrowUp",
            color: m.kind === "remove" ? "#ff8985" : "#44e6ba",
            text: m.id === data.trigger ? "Trigger" : "",
          })),
      );
    };
    refresh.current = draw;
    draw(cursorRef.current);
    chart
      .timeScale()
      .setVisibleRange({ from: timestamp(lo), to: timestamp(hi) });
    chart.subscribeClick((p) => {
      if (typeof p.time === "number") callback.current?.(p.time);
    });
    const line = document.createElement("div");
    line.className = "event-line";
    line.setAttribute("aria-hidden", "true");
    line.textContent = "t₀";
    host.current.appendChild(line);
    const align = () => {
      const bounds = chart.timeScale().getVisibleRange();
      if (bounds && Number(bounds.to) > Number(bounds.from))
        onRange([Number(bounds.from), Number(bounds.to)]);
      const x = chart.timeScale().timeToCoordinate(timestamp(t0));
      line.style.left = x === null ? "-100px" : x + "px";
    };
    align();
    chart.timeScale().subscribeVisibleLogicalRangeChange(align);
    const reset = () =>
      chart
        .timeScale()
        .setVisibleRange({ from: timestamp(lo), to: timestamp(hi) });
    const node = host.current;
    node.addEventListener("chart-reset", reset);
    return () => {
      refresh.current = null;
      node.removeEventListener("chart-reset", reset);
      line.remove();
      markers.detach();
      chart.remove();
    };
  }, [data, benchmark, onRange]);
  return (
    <div
      className="chart-host"
      ref={host}
      role="img"
      aria-label="Historical USD candlesticks, closed five-minute volume and trigger time. Use replay controls or the price observations table for exact values."
    />
  );
}
