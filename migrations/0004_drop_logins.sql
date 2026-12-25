-- Nobody logs in any more. The browser plays the music, and nothing about listeners is stored.
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS oauth_states;
DELETE FROM app_state WHERE key IN ('spotify_backoff', 'listenbrainz_next', 'lastfm_next', 'lastfm_month');
