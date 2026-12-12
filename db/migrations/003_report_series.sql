ALTER TABLE reports ADD COLUMN number bigint GENERATED ALWAYS AS IDENTITY UNIQUE;
CREATE INDEX trades_retention ON trades(t);
CREATE INDEX source_fetch_time ON source_records(fetched_at);
CREATE INDEX events_pool_time ON investigations(pool,t0 DESC);
