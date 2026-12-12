CREATE TABLE protocols (
 id text PRIMARY KEY, name text NOT NULL, directory_source uuid NOT NULL REFERENCES source_records,
 seen_at timestamptz NOT NULL, discovery_state text NOT NULL DEFAULT 'Awaiting ingestion', last_checked timestamptz, last_error text,
 direct_events boolean NOT NULL DEFAULT false, event_source uuid REFERENCES source_records
);
ALTER TABLE pool_snapshots ADD COLUMN market_cap usd_amount, ADD COLUMN fdv usd_amount, ADD COLUMN change_h24 numeric;
CREATE INDEX pools_quote ON pools(quote);
CREATE INDEX pools_dex_active ON pools(dex,active);
CREATE INDEX snapshots_latest ON pool_snapshots(pool,captured_at DESC);
CREATE TABLE market_response_archive (
 source uuid PRIMARY KEY REFERENCES source_records, compressed bytea NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours'
);
CREATE INDEX market_response_expiry ON market_response_archive(expires_at);
CREATE TABLE pool_programs(pool text PRIMARY KEY REFERENCES pools, program text NOT NULL, slot bigint NOT NULL, checked_at timestamptz NOT NULL DEFAULT now(), decoder_version text NOT NULL);
CREATE TABLE holder_observations(mint text REFERENCES tokens, observed_at timestamptz NOT NULL, holders bigint CHECK(holders>=0),source uuid NOT NULL REFERENCES source_records,PRIMARY KEY(mint,observed_at));
ALTER TABLE protocols ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_response_archive ENABLE ROW LEVEL SECURITY;
ALTER TABLE pool_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE holder_observations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON protocols,market_response_archive,pool_programs,holder_observations FROM PUBLIC;
CREATE VIEW market_latest AS
SELECT p.*,s.captured_at,s.reserve,s.price,s.volume,s.transactions,s.market_cap,s.fdv,s.change_h24,s.source_id AS snapshot_source
FROM pools p LEFT JOIN LATERAL (SELECT * FROM pool_snapshots WHERE pool=p.address ORDER BY captured_at DESC LIMIT 1) s ON true;
