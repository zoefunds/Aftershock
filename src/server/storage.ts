import { first, rows } from "./db";

export const STORAGE_SOFT_LIMIT = 650_000_000;
export const STORAGE_HARD_LIMIT = 800_000_000;

export async function ensureStorageHeadroom(softLimit = STORAGE_SOFT_LIMIT) {
  const initial = Number(
    (await first("select pg_database_size(current_database()) bytes")).bytes,
  );
  if (initial <= softLimit) return { bytes: initial, expired: 0 };

  // Archived provider responses are intentionally time-limited. Reclaim their
  // expired rows before deciding whether to stop ingestion for storage.
  const deleted = await first(
    `with expired as (
      delete from market_response_archive where expires_at<now() returning source
    ) select count(*)::int expired from expired`,
  );
  const expired = Number(deleted.expired);
  if (expired) {
    // VACUUM is outside a transaction and can return reusable TOAST space.
    // It also truncates empty tail pages when PostgreSQL can do so safely.
    await rows("vacuum (analyze) market_response_archive");
  }
  const current = await first(
    "select pg_database_size(current_database()) bytes",
  );
  return { bytes: Number(current.bytes), expired };
}
