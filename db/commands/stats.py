"""Stats command group."""
import click
from commands import output_options
from database import get_connection
from output import print_output


@click.group()
def stats():
    """Insight queries across all show data."""


@stats.command("summary")
@output_options
def stats_summary(fmt):
    """Overall DB stats: shows, tracks, plays, artists."""
    conn = get_connection()
    row = conn.execute("""
        SELECT
            (SELECT COUNT(*) FROM shows)       AS total_shows,
            (SELECT COUNT(*) FROM tracks)      AS total_tracks,
            (SELECT COUNT(*) FROM show_tracks) AS total_plays,
            (SELECT COUNT(*) FROM artists)     AS total_artists
    """).fetchone()
    conn.close()
    data = [dict(row)]
    print_output(data, list(data[0].keys()), fmt=fmt, title="Summary")


@stats.command("archive-downloads")
@output_options
def stats_archive_downloads(fmt):
    """Archive.org download counts per show, ranked."""
    conn = get_connection()
    rows = conn.execute("""
        SELECT id AS show_id, aired_at, archive_downloads
        FROM shows
        WHERE archive_downloads IS NOT NULL
        ORDER BY archive_downloads DESC
    """).fetchall()
    conn.close()
    print_output([dict(r) for r in rows],
                 ["show_id", "aired_at", "archive_downloads"],
                 fmt=fmt, title="Archive Downloads")
