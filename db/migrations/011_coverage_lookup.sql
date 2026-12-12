CREATE INDEX jobs_pool_capabilities ON jobs ((payload->>'pool'),kind,created_at DESC) WHERE payload ? 'pool';
CREATE INDEX jobs_token_capabilities ON jobs ((payload->>'mint'),created_at DESC) WHERE kind='token_context';
CREATE INDEX liquidity_event_pair_amount ON liquidity_events(base_mint,kind,t) WHERE base_amount>0;
