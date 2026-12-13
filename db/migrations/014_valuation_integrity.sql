-- Additive read models preserve the original observations and all frozen editions.
CREATE TABLE valuation_reviews (
  pool text NOT NULL, provider_id text NOT NULL, reviewed_at timestamptz NOT NULL DEFAULT now(),
  reconciled_usd usd_amount NOT NULL, evidence jsonb NOT NULL CHECK (jsonb_typeof(evidence)='object'
    AND evidence ?& ARRAY['quantity_source','base_usd_source','quote_usd_source','method']),
  PRIMARY KEY (pool,provider_id), FOREIGN KEY(pool,provider_id) REFERENCES liquidity_events
);
CREATE TABLE pool_identity_conflicts (
  pool text NOT NULL REFERENCES pools, source uuid NOT NULL REFERENCES source_records,
  registered jsonb NOT NULL, incoming jsonb NOT NULL, observed_at timestamptz NOT NULL,
  PRIMARY KEY(pool,source)
);
ALTER TABLE valuation_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE pool_identity_conflicts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON valuation_reviews,pool_identity_conflicts FROM PUBLIC;
CREATE TRIGGER immutable_valuation_review BEFORE UPDATE OR DELETE ON valuation_reviews FOR EACH ROW EXECUTE FUNCTION frozen();

CREATE VIEW event_valuations AS
SELECT f.*, CASE WHEN cardinality(flags)>0 THEN 'Flagged'
  WHEN reconciled_usd IS NOT NULL THEN 'Validated'
  WHEN usd IS NULL THEN 'Missing' ELSE 'Provider-reported' END AS valuation_status
FROM (
  SELECT l.*,p.dex,p.name,p.mint,p.quote,ref.c AS reference_price,ref.start_at+interval '5 minutes' AS reference_close,
    ref.source_id AS reference_source,s.reserve AS earlier_reserve,s.captured_at AS reserve_at,
    s.source_id AS reserve_source,v.reconciled_usd,v.evidence,v.reviewed_at,
    array_remove(ARRAY[
      CASE WHEN l.base_mint IS DISTINCT FROM p.mint OR l.quote_mint IS DISTINCT FROM p.quote THEN 'MINT_IDENTITY' END,
      CASE WHEN ref.c>0 AND l.base_price>0 AND greatest(l.base_price/ref.c,ref.c/l.base_price)>10 THEN 'BASE_PRICE_DIVERGENCE' END,
      CASE WHEN s.reserve>0 AND l.usd>s.reserve*10 THEN 'RESERVE_CONTEXT' END,
      CASE WHEN l.usd IS NOT NULL AND l.base_amount*l.base_price+l.quote_amount*l.quote_price IS NOT NULL AND
        abs(l.usd-(l.base_amount*l.base_price+l.quote_amount*l.quote_price))>greatest(0.01,l.usd*0.01) THEN 'LEG_TOTAL' END
    ],NULL) AS flags
  FROM liquidity_events l JOIN pools p ON p.address=l.pool
  LEFT JOIN LATERAL (SELECT c,start_at,source_id FROM candles WHERE pool=l.pool AND mint=l.base_mint
      AND seconds=300 AND v>0 AND start_at<=l.t-interval '5 minutes' AND start_at>=l.t-interval '15 minutes'
      ORDER BY start_at DESC LIMIT 1) ref ON true
  LEFT JOIN LATERAL (SELECT reserve,captured_at,source_id FROM pool_snapshots WHERE pool=l.pool AND reserve>0
      AND captured_at<l.t AND captured_at>=l.t-interval '60 minutes' ORDER BY captured_at DESC LIMIT 1) s ON true
  LEFT JOIN valuation_reviews v USING(pool,provider_id)
) f;
REVOKE ALL ON event_valuations FROM PUBLIC;
