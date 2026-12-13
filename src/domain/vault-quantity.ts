import Decimal from "decimal.js";

export type VaultChange = {
  vault: string;
  mint: string | null;
  delta: string | null;
  decimals: number | null;
};

// Each SPL token account stores a u64. Keep its signed net change exact.
export function vaultUnits(raw: string | null, decimals: number | null) {
  if (
    raw === null ||
    decimals === null ||
    !/^-?\d{1,20}$/.test(raw) ||
    !Number.isInteger(decimals) ||
    decimals < 0 ||
    decimals > 255
  )
    return null;
  const n = BigInt(raw);
  const abs = n < 0n ? -n : n;
  if (abs > 18446744073709551615n) return null;
  const digits = abs.toString().padStart(decimals + 1, "0");
  const split = digits.length - decimals;
  return (
    (n < 0n ? "-" : "") +
    digits.slice(0, split) +
    (decimals ? "." + digits.slice(split) : "")
  );
}

export function compareVault(
  v: VaultChange,
  event: {
    base_mint: string | null;
    quote_mint: string | null;
    base_amount: string | null;
    quote_amount: string | null;
    kind: string;
  },
) {
  const units = vaultUnits(v.delta, v.decimals);
  const reported =
    v.mint && event.base_mint !== event.quote_mint
      ? v.mint === event.base_mint
        ? event.base_amount
        : v.mint === event.quote_mint
          ? event.quote_amount
          : null
      : null;
  const signed =
    reported == null
      ? null
      : event.kind === "remove"
        ? new Decimal(reported).negated()
        : new Decimal(reported);
  return {
    units,
    reported,
    matches: units === null || signed === null ? null : signed.eq(units),
  };
}
