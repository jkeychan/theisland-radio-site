from importers.from_playlists_json import import_playlists, load_playlists


FIXTURE = [
    {
        "id": "2026-01-10",
        "title": "January 10, 2026",
        "archiveUrl": "https://archive.org/details/the-island-jan-10",
        "tracks": [
            {"artist": "King Tubby", "title": "Bag a Wire Dub", "album": "Test Album"},
            {"artist": "Dylan Judah, Scientist", "title": "Loving Dub", "album": "Loving Dub"},
        ],
    },
    {
        "id": "2025-12-05",
        "title": "December 5, 2025",
        "tracks": [
            {"artist": "The Upsetters", "title": "Underground", "album": "Super Ape"},
        ],
    },
]


def test_import_stores_archive_url(tmp_db):
    import_playlists(FIXTURE, tmp_db)
    urls = dict(tmp_db.execute("SELECT id, archive_url FROM shows").fetchall())
    assert urls == {
        "2026-01-10": "https://archive.org/details/the-island-jan-10",
        "2025-12-05": None,
    }


def test_committed_playlists_file_has_importable_shape():
    """The real data file has the fields the importer reads, on every show and track."""
    from commands.shows import DEFAULT_PLAYLISTS
    playlists = load_playlists(str(DEFAULT_PLAYLISTS))
    assert playlists
    for show in playlists:
        assert isinstance(show["id"], str) and show["tracks"]
        for track in show["tracks"]:
            assert isinstance(track["artist"], str) and isinstance(track["title"], str)


def test_import_playlists_inserts_shows(tmp_db):
    import_playlists(FIXTURE, tmp_db)
    shows = tmp_db.execute("SELECT * FROM shows").fetchall()
    assert len(shows) == 2


def test_import_playlists_inserts_tracks(tmp_db):
    import_playlists(FIXTURE, tmp_db)
    tracks = tmp_db.execute("SELECT * FROM tracks").fetchall()
    assert len(tracks) == 3  # 2 in first show + 1 in second


def test_import_playlists_inserts_show_tracks(tmp_db):
    import_playlists(FIXTURE, tmp_db)
    st = tmp_db.execute("SELECT * FROM show_tracks").fetchall()
    assert len(st) == 3


def test_import_playlists_parses_artists(tmp_db):
    import_playlists(FIXTURE, tmp_db)
    artists = {row["name"] for row in tmp_db.execute("SELECT name FROM artists").fetchall()}
    assert "King Tubby" in artists
    assert "Dylan Judah" in artists
    assert "Scientist" in artists


def test_import_playlists_idempotent(tmp_db):
    """Running import twice produces no duplicate rows."""
    import_playlists(FIXTURE, tmp_db)
    import_playlists(FIXTURE, tmp_db)
    shows = tmp_db.execute("SELECT * FROM shows").fetchall()
    assert len(shows) == 2
    show_tracks = tmp_db.execute("SELECT * FROM show_tracks").fetchall()
    assert len(show_tracks) == 3


def test_import_drops_tracks_and_artists_not_on_a_show(tmp_db):
    tmp_db.execute("INSERT INTO tracks (title, raw_artist) VALUES ('Orphan', 'Nobody')")
    tmp_db.execute("INSERT INTO artists (name) VALUES ('Nobody')")
    import_playlists(FIXTURE, tmp_db)
    assert tmp_db.execute("SELECT count(*) FROM tracks WHERE title='Orphan'").fetchone()[0] == 0
    assert tmp_db.execute("SELECT count(*) FROM artists WHERE name='Nobody'").fetchone()[0] == 0


def test_import_maps_aliases_to_canonical_name(tmp_db):
    tmp_db.execute("INSERT INTO artist_aliases (alias, canonical) VALUES ('The Upsetters', 'Upsetters')")
    import_playlists(FIXTURE, tmp_db)
    names = {r[0] for r in tmp_db.execute("SELECT name FROM artists")}
    assert "Upsetters" in names and "The Upsetters" not in names
