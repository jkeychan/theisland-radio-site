-- The Island Radio Show Database
-- SQLite schema.
-- Initialise with: python db/cli.py db init

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS shows (
    id                TEXT     PRIMARY KEY,  -- ISO date "2026-03-13" (one show per date by design)
    aired_at          DATE     NOT NULL,
    archive_url       TEXT,
    description       TEXT,
    duration_seconds  INTEGER,
    archive_downloads INTEGER
);

CREATE TABLE IF NOT EXISTS tracks (
    id              INTEGER PRIMARY KEY,
    title           TEXT    NOT NULL,
    album           TEXT,
    raw_artist      TEXT    NOT NULL,
    UNIQUE(raw_artist, title, album)
);

CREATE TABLE IF NOT EXISTS artists (
    id   INTEGER PRIMARY KEY,
    name TEXT    NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS track_artists (
    track_id  INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    artist_id INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
    PRIMARY KEY (track_id, artist_id)
);

CREATE TABLE IF NOT EXISTS show_tracks (
    id       INTEGER PRIMARY KEY,
    show_id  TEXT    NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    UNIQUE(show_id, track_id, position)  -- enables idempotent re-import via ON CONFLICT DO NOTHING
);

-- The composite keys above only index these columns second; joins and cascade deletes need them first.
CREATE INDEX IF NOT EXISTS idx_show_tracks_track ON show_tracks(track_id);
CREATE INDEX IF NOT EXISTS idx_track_artists_artist ON track_artists(artist_id);

-- Cached artist-credit splits decided by TypeSafe Jev (see importers/artist_parser.py).
-- acts is a JSON array of names. confidence 1.0 means set by hand via `island db split`.
CREATE TABLE IF NOT EXISTS artist_splits (
    credit     TEXT PRIMARY KEY,
    acts       TEXT NOT NULL,
    confidence REAL NOT NULL
);

-- Alternate spellings of an artist name, mapped to the one name we store.
-- Filled by `island db find-aliases --apply` (TypeSafe Jev) or `island db alias`.
CREATE TABLE IF NOT EXISTS artist_aliases (
    alias     TEXT PRIMARY KEY,
    canonical TEXT NOT NULL
);
