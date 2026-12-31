CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY,
  saved_at TEXT NOT NULL,
  data TEXT NOT NULL,    -- the tester's form; {} after the clinician has deleted it (saved_at is then the time of deletion)
  notes TEXT,    -- the clinician's own entries, kept apart from the tester's form
  notes_at TEXT
);
CREATE INDEX IF NOT EXISTS records_saved_at ON records (saved_at);
