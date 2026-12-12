CREATE TABLE study_evidence_windows (
 study uuid NOT NULL REFERENCES study_runs,
 investigation uuid NOT NULL REFERENCES investigations,
 digest text NOT NULL,
 compressed_inputs bytea NOT NULL,
 PRIMARY KEY(study,investigation)
);
CREATE TRIGGER immutable_evidence_window BEFORE UPDATE OR DELETE ON study_evidence_windows FOR EACH ROW EXECUTE FUNCTION frozen();
ALTER TABLE study_evidence_windows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON study_evidence_windows FROM PUBLIC;
