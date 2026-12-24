-- Session ids and state values are only stored as SHA-256 hashes.
-- Everything in a *_enc column is AES-GCM ciphertext.
CREATE TABLE sessions (
  id_hash         TEXT PRIMARY KEY,
  tokens_enc      TEXT NOT NULL,
  now_enc         TEXT,
  created_at      INTEGER NOT NULL,
  expires_at      INTEGER NOT NULL,
  idle_expires_at INTEGER NOT NULL,
  next_poll_at    INTEGER NOT NULL DEFAULT 0,
  lock_id         TEXT,
  lock_until      INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

CREATE TABLE oauth_states (
  state_hash   TEXT PRIMARY KEY,
  browser_hash TEXT NOT NULL,
  verifier_enc TEXT NOT NULL,
  expires_at   INTEGER NOT NULL
) WITHOUT ROWID;

-- Facts about songs, never about listeners.
CREATE TABLE track_vibes (
  track_id   TEXT PRIMARY KEY,
  facts      TEXT NOT NULL,
  complete   INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX track_vibes_expires ON track_vibes (expires_at);

-- App-wide timestamps: Spotify back-off, next free MusicBrainz slot.
CREATE TABLE app_state (
  key   TEXT PRIMARY KEY,
  value INTEGER NOT NULL
) WITHOUT ROWID;
