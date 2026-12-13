-- The token-pools endpoint reports token-relative marks for its requested mint.
-- Preserve the provider snapshot. Expose a base-token mark only when the source scope agrees.
CREATE VIEW base_market_snapshots AS
SELECT s.pool,s.bucket,s.captured_at,s.reserve,s.price,s.volume,
       CASE WHEN scope.base_fields THEN s.transactions END AS transactions,s.source_id,
       (CASE WHEN scope.base_fields THEN s.market_cap END)::usd_amount AS market_cap,
       (CASE WHEN scope.base_fields THEN s.fdv END)::usd_amount AS fdv,
       CASE WHEN scope.base_fields THEN s.change_h24 END AS change_h24,
       scope.base_fields AS base_fields_applicable
FROM pool_snapshots s JOIN pools p ON p.address=s.pool JOIN source_records r ON r.id=s.source_id
CROSS JOIN LATERAL (SELECT r.endpoint <> '/onchain/networks/solana/tokens/{mint}/pools'
  OR COALESCE(r.params->>'resource'='/onchain/networks/solana/tokens/' || p.mint || '/pools',false) AS base_fields) scope;

CREATE OR REPLACE VIEW market_latest AS
SELECT p.*,s.captured_at,s.reserve,s.price,s.volume,s.transactions,s.market_cap,s.fdv,s.change_h24,
       s.source_id AS snapshot_source,s.base_fields_applicable
FROM pools p LEFT JOIN LATERAL (SELECT * FROM base_market_snapshots WHERE pool=p.address
  ORDER BY captured_at DESC LIMIT 1) s ON true;
REVOKE ALL ON base_market_snapshots,market_latest FROM PUBLIC;
