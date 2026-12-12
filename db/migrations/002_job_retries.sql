ALTER TABLE jobs ADD COLUMN retry_base integer NOT NULL DEFAULT 0;
CREATE TABLE scheduler_runs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),started_at timestamptz NOT NULL DEFAULT now(),finished_at timestamptz,processed int NOT NULL DEFAULT 0,status text NOT NULL DEFAULT 'running');
CREATE INDEX scheduler_runs_recent ON scheduler_runs(started_at DESC);
