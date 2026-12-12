CREATE TABLE decoded_liquidity(
 signature text NOT NULL REFERENCES rpc_transactions, pool text NOT NULL REFERENCES pools, ordinal int NOT NULL,
 program text NOT NULL, instruction text NOT NULL, kind text NOT NULL CHECK(kind IN ('add','remove')),
 version text NOT NULL, vaults jsonb NOT NULL, direction_matched boolean NOT NULL, checked_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(signature,pool,ordinal,version)
);
CREATE INDEX decoded_liquidity_pool ON decoded_liquidity(pool,checked_at);
ALTER TABLE decoded_liquidity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON decoded_liquidity FROM PUBLIC;
