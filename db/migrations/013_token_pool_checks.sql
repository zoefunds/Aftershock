CREATE TABLE token_pool_checks (
  mint text PRIMARY KEY REFERENCES tokens,
  source_id uuid NOT NULL REFERENCES source_records,
  checked_at timestamptz NOT NULL
);
ALTER TABLE token_pool_checks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON token_pool_checks FROM PUBLIC;

-- A stored pool snapshot proves that this particular directory response was ingested.
INSERT INTO token_pool_checks(mint,source_id,checked_at)
SELECT DISTINCT ON (t.mint) t.mint,s.id,s.fetched_at
FROM source_records s JOIN tokens t
  ON s.params->>'resource'='/onchain/networks/solana/tokens/'||t.mint||'/pools'
WHERE s.endpoint='/onchain/networks/solana/tokens/{mint}/pools'
AND s.fetched_at>=now()-interval '24 hours'
AND EXISTS (SELECT 1 FROM pool_snapshots p WHERE p.source_id=s.id)
ORDER BY t.mint,s.fetched_at DESC,s.id;
