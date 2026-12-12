CREATE TABLE market_studies(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL CHECK(kind IN ('activity','fragmentation')),
 cohort uuid NOT NULL REFERENCES monitor_cohorts, as_of timestamptz NOT NULL, input_digest text UNIQUE NOT NULL,
 inputs jsonb NOT NULL, result jsonb NOT NULL, result_digest text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE market_publications(study uuid PRIMARY KEY REFERENCES market_studies,published_at timestamptz NOT NULL DEFAULT now());
CREATE TRIGGER immutable_market_study BEFORE UPDATE OR DELETE ON market_studies FOR EACH ROW EXECUTE FUNCTION frozen();
CREATE TRIGGER immutable_market_publication BEFORE UPDATE OR DELETE ON market_publications FOR EACH ROW EXECUTE FUNCTION frozen();
ALTER TABLE market_studies ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_publications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON market_studies, market_publications FROM PUBLIC;
