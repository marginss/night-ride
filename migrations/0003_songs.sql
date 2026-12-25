-- Which song a YouTube video is, so its page is asked once. Never who played it.
-- The key is "youtube:" and the id of the video. An empty song means there is no such video.
CREATE TABLE songs (
  source     TEXT PRIMARY KEY,
  song       TEXT,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
