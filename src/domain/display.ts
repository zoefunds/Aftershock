export const money = (
  value: string | number | null | undefined,
  compact = false,
) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        notation: compact ? "compact" : "standard",
        maximumFractionDigits: compact ? 2 : Number(value) > 1 ? 2 : 8,
      }).format(Number(value));
export const fmt = (v: string | number | null | undefined, precision = 2) =>
  v == null
    ? "—"
    : Number(v).toLocaleString("en-US", { maximumFractionDigits: precision });
export const signed = (v: string | number | null | undefined, unit = "%") =>
  v == null ? "—" : (Number(v) > 0 ? "+" : "") + fmt(v) + unit;
export const stamp = (s: string | null | undefined) =>
  s
    ? new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
        hourCycle: "h23",
      }).format(new Date(s)) + " UTC"
    : "Awaiting collection";
export const clock = (s: string) => s.slice(11, 16);
export const short = (s: string) => s.slice(0, 5) + "…" + s.slice(-5);
export const horizonLabel = (h: number) =>
  h < 3600 ? h / 60 + "m" : h / 3600 + "h";
