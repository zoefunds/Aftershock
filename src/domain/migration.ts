import Decimal from "decimal.js";
export type MigrationInput = {
  sameMint: boolean;
  seconds: number;
  outAmount: string | null;
  inAmount: string | null;
  sameAuthority: boolean;
  withdrawalReceipt: boolean;
  depositReceipt: boolean;
};
/** Two provider event legs form a candidate. A verified transfer path requires separate semantic evidence. */
export function classifyMigration(v: MigrationInput) {
  if (
    !v.sameMint ||
    !Number.isFinite(v.seconds) ||
    v.seconds < 0 ||
    v.seconds > 1800 ||
    !v.outAmount ||
    !v.inAmount
  )
    return "Insufficient evidence";
  if (
    ![v.outAmount, v.inAmount].every(
      (s) => s.length <= 120 && /^\d+(?:\.\d+)?(?:e[+-]?\d{1,3})?$/i.test(s),
    )
  )
    return "Insufficient evidence";
  const outgoing = new Decimal(v.outAmount),
    incoming = new Decimal(v.inAmount);
  if (outgoing.lte(0) || incoming.lte(0)) return "Insufficient evidence";
  const ratio = Decimal.min(outgoing, incoming).div(
    Decimal.max(outgoing, incoming),
  );
  if (
    v.withdrawalReceipt &&
    v.depositReceipt &&
    v.sameAuthority &&
    v.seconds <= 600 &&
    ratio.gte("0.95")
  )
    return "Strong migration candidate";
  return ratio.gte("0.8") ? "Possible migration" : "Insufficient evidence";
}
