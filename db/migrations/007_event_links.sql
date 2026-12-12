CREATE INDEX liquidity_migration_lookup ON liquidity_events(base_mint,t,pool) WHERE kind='add';
CREATE INDEX liquidity_removal_time ON liquidity_events(t DESC) WHERE kind='remove';
