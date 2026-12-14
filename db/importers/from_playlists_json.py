"""Import show data from web/src/data/playlists.json (the site's source of truth)."""
import json
import sqlite3
from typing import Any
from importers.artist_parser import REVIEW_BELOW, parse_artists


def _upsert_track(conn: sqlite3.Connection, title: str, raw_artist: str, album: str | None) -> int:
    """Upsert a track and return its id."""
    conn.execute(
        """INSERT INTO tracks (title, raw_artist, album)
           VALUES (?, ?, ?)
           ON CONFLICT(raw_artist, title, album) DO NOTHING""",
        (title, raw_artist, album),
    )
    row = conn.execute(
        "SELECT id FROM tracks WHERE raw_artist=? AND title=? AND album IS ?",
        (raw_artist, title, album),
    ).fetchone()
    return row[0]


def _upsert_artists(
    conn: sqlite3.Connection, track_id: int, raw_artist: str, aliases: dict[str, str]
) -> None:
    # Relink from scratch so a changed split doesn't leave stale links behind
    conn.execute("DELETE FROM track_artists WHERE track_id=?", (track_id,))
    for name in parse_artists(raw_artist, conn, aliases):
        conn.execute(
            "INSERT INTO artists (name) VALUES (?) ON CONFLICT DO NOTHING", (name,)
        )
        artist_row = conn.execute(
            "SELECT id FROM artists WHERE name=?", (name,)
        ).fetchone()
        conn.execute(
            "INSERT INTO track_artists (track_id, artist_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
            (track_id, artist_row[0]),
        )


def import_playlists(playlists: list[dict[str, Any]], conn: sqlite3.Connection) -> dict[str, Any]:
    """Import playlists into the DB. Returns counts and low-confidence splits."""
    shows_inserted = tracks_inserted = 0
    # The import never writes aliases, so load them once rather than per track.
    aliases = dict(conn.execute("SELECT alias, canonical FROM artist_aliases").fetchall())

    for playlist in playlists:
        conn.execute(
            """INSERT INTO shows (id, aired_at, archive_url)
               VALUES (?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET archive_url=excluded.archive_url""",
            (playlist["id"], playlist["id"], playlist.get("archiveUrl")),
        )
        shows_inserted += 1

        # Replace this show's tracklist wholesale — without this, a show whose
        # tracklist changed between two import runs keeps stale rows around,
        # since ON CONFLICT(show_id, track_id, position) only catches exact repeats.
        conn.execute("DELETE FROM show_tracks WHERE show_id=?", (playlist["id"],))

        for pos, track in enumerate(playlist["tracks"], start=1):
            track_id = _upsert_track(conn, track["title"], track["artist"], track.get("album"))
            tracks_inserted += 1
            conn.execute(
                """INSERT INTO show_tracks (show_id, track_id, position)
                   VALUES (?, ?, ?)
                   ON CONFLICT(show_id, track_id, position) DO NOTHING""",
                (playlist["id"], track_id, pos),
            )
            _upsert_artists(conn, track_id, track["artist"], aliases)

    # playlists.json is the only source: drop tracks no show plays, then artists no track credits
    conn.execute("DELETE FROM tracks WHERE id NOT IN (SELECT track_id FROM show_tracks)")
    conn.execute("DELETE FROM artists WHERE id NOT IN (SELECT artist_id FROM track_artists)")
    conn.commit()
    review = conn.execute(
        "SELECT credit, acts, confidence FROM artist_splits WHERE confidence < ? ORDER BY credit",
        (REVIEW_BELOW,),
    ).fetchall()
    return {"shows": shows_inserted, "tracks": tracks_inserted, "review": [tuple(r) for r in review]}


def load_playlists(path: str) -> list[dict[str, Any]]:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def import_from_file(path: str, conn: sqlite3.Connection) -> dict[str, Any]:
    return import_playlists(load_playlists(path), conn)
