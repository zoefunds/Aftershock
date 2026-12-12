-- API clients read through the application. The migration owner is the database service principal.
DO $$
DECLARE relation_name text; role_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY['tokens','source_records','pools','pool_snapshots','liquidity_events','trades','candles','benchmark_points','coverage_windows','monitor_cohorts','cohort_members','investigations','rpc_transactions','investigation_evidence','investigation_metrics','study_runs','study_observations','reports','report_versions','jobs','job_runs','provider_health','rate_limits','admin_sessions','audit_log','scheduler_runs','schema_migrations']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',relation_name);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC',relation_name);
    FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','anonymous','authenticated')
    LOOP
      EXECUTE format('REVOKE ALL ON TABLE %I FROM %I',relation_name,role_name);
    END LOOP;
  END LOOP;
END $$;
