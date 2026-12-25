-- Timed lyrics, kept for a day so LRCLIB is not asked twice.
CREATE TABLE lyrics (
  track_id   TEXT PRIMARY KEY,
  body       TEXT,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;

-- How a song should look. An empty direction means it is being worked out, or did not work out.
CREATE TABLE directions (
  track_id   TEXT PRIMARY KEY,
  direction  TEXT,
  started_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
