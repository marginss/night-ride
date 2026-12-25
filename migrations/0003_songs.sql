-- Which song a YouTube video or a Spotify track is, so its page is asked once. Never who played it.
-- The key is the player and its id, like "youtube:gGdGFtwCNBE". An empty song means there is no such video.
CREATE TABLE songs (
  source     TEXT PRIMARY KEY,
  song       TEXT,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
