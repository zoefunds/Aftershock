-- Exact per-account changes from successful finalized getTransaction responses.
-- A balance change is evidence of account activity, not a decoded transfer path.
CREATE TABLE rpc_token_deltas(
 signature text NOT NULL REFERENCES rpc_transactions(signature),
 account text NOT NULL,
 mint text NOT NULL,
 owner text NOT NULL,
 token_program text,
 raw_before numeric(20,0) NOT NULL,
 raw_after numeric(20,0) NOT NULL,
 delta_raw numeric(21,0) NOT NULL,
 decimals int NOT NULL CHECK(decimals BETWEEN 0 AND 255),
 decoder_version text NOT NULL,
 checked_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(signature,account,mint)
);
CREATE INDEX rpc_token_deltas_actor_mint ON rpc_token_deltas(owner,mint,checked_at DESC);
ALTER TABLE rpc_token_deltas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON rpc_token_deltas FROM PUBLIC;

ALTER TABLE rpc_transactions
 ADD COLUMN token_balances_checked_at timestamptz,
 ADD COLUMN token_balance_count int CHECK(token_balance_count >= 0);
