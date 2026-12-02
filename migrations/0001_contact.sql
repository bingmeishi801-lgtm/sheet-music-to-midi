CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  closed_at TEXT
);
CREATE INDEX IF NOT EXISTS contact_inbox_created ON shipsite_contact_messages(created_at);
CREATE INDEX IF NOT EXISTS contact_inbox_closed ON shipsite_contact_messages(closed_at) WHERE closed_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS contact_submissions (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS contact_source_time ON contact_submissions(source, created_at);
CREATE INDEX IF NOT EXISTS contact_rate_expiry ON contact_submissions(created_at);
