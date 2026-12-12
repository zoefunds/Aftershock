CREATE TABLE pool_history_checks(
 pool text PRIMARY KEY REFERENCES pools,
 checked_at timestamptz NOT NULL DEFAULT now(),
 state text NOT NULL DEFAULT 'collecting',
 next_attempt timestamptz NOT NULL,
 source uuid REFERENCES source_records,
 reason text
);
ALTER TABLE pool_history_checks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON pool_history_checks FROM PUBLIC;
