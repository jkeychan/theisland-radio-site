"""Shows command group."""
import json
import sys
from datetime import datetime
from pathlib import Path
import urllib.request
import click
from commands import output_options
from database import get_connection, update_row
from output import print_output

DEFAULT_PLAYLISTS = Path(__file__).parent.parent.parent / "web" / "src" / "data" / "playlists.json"


def _archive_identifier(archive_url: str) -> str:
    return archive_url.rstrip("/").split("/")[-1]


def _archive_meta(identifier: str) -> dict:
    with urllib.request.urlopen(f"https://archive.org/metadata/{identifier}", timeout=10) as resp:
        return json.load(resp)


def _month_number(name: str) -> str | None:
    try:
        return f"{datetime.strptime(name, '%B').month:02d}"
    except ValueError:
        return None


@click.group()
def shows():
    """Commands for managing shows."""


@shows.command("list")
@output_options
def shows_list(fmt):
    """List all shows, newest first."""
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, aired_at, archive_url, duration_seconds, archive_downloads "
        "FROM shows ORDER BY aired_at DESC"
    ).fetchall()
    conn.close()
    print_output([dict(r) for r in rows],
                 ["id", "aired_at", "archive_url", "duration_seconds", "archive_downloads"],
                 fmt=fmt, plain_key="id", title="Shows")


@shows.command("search")
@click.argument("query")
@output_options
def shows_search(query, fmt):
    """Search shows by date prefix (2026-03) or month name (march)."""
    conn = get_connection()
    q = query.strip().lower()
    month = _month_number(q.capitalize())
    if month:
        rows = conn.execute(
            "SELECT id, aired_at, archive_url FROM shows "
            "WHERE strftime('%m', aired_at)=? ORDER BY aired_at DESC",
            (month,)
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT id, aired_at, archive_url FROM shows "
            "WHERE id LIKE ? ORDER BY aired_at DESC",
            (f"{query}%",)
        ).fetchall()
    conn.close()
    print_output([dict(r) for r in rows], ["id", "aired_at", "archive_url"],
                 fmt=fmt, plain_key="id")


@shows.command("import")
@click.option("--file", "file_path", default=str(DEFAULT_PLAYLISTS),
              type=click.Path(exists=True), help="playlists.json to import from.")
def shows_import(file_path):
    """Import shows and tracks from playlists.json."""
    from importers.from_playlists_json import import_from_file
    conn = get_connection()
    result = import_from_file(file_path, conn)
    click.echo(f"Imported {result['shows']} shows, {result['tracks']} tracks.")
    if result["review"]:
        click.echo("\nLow-confidence artist splits (fix with: island db split CREDIT ACT...):")
        for credit, acts, confidence in result["review"]:
            click.echo(f"  {confidence:.2f}  {credit}  ->  {' | '.join(json.loads(acts))}")
    conn.close()


@shows.command("fetch-meta")
@click.argument("show_id")
def shows_fetch_meta(show_id):
    """Pull runtime, downloads, description from archive.org. Exits 0 on success."""
    conn = get_connection()
    row = conn.execute("SELECT archive_url FROM shows WHERE id=?", (show_id,)).fetchone()
    if not row or not row["archive_url"]:
        click.echo(f"No archive_url for show {show_id}", err=True)
        conn.close()
        sys.exit(1)

    identifier = _archive_identifier(row["archive_url"])

    try:
        meta = _archive_meta(identifier)
    except Exception as e:
        click.echo(f"Failed to fetch metadata: {e}", err=True)
        conn.close()
        sys.exit(1)

    server_meta = meta.get("metadata", {})
    duration_seconds = None
    runtime = server_meta.get("runtime")
    if runtime:
        try:
            parts = str(runtime).split(":")
            if len(parts) == 3:
                duration_seconds = int(parts[0]) * 3600 + int(parts[1]) * 60 + int(float(parts[2]))
            elif len(parts) == 2:
                duration_seconds = int(parts[0]) * 60 + int(float(parts[1]))
        except (ValueError, IndexError):
            pass

    downloads = None
    try:
        downloads = int(meta.get("item", {}).get("downloads", 0))
    except (ValueError, TypeError):
        pass

    description = server_meta.get("description")

    conn.execute(
        """UPDATE shows SET
               duration_seconds=COALESCE(?, duration_seconds),
               archive_downloads=?,
               description=COALESCE(?, description)
           WHERE id=?""",
        (duration_seconds, downloads, description, show_id),
    )
    conn.commit()
    updated = {"show_id": show_id, "duration_seconds": duration_seconds,
               "archive_downloads": downloads, "description": description}
    click.echo(json.dumps(updated, indent=2))
    conn.close()


@shows.command("update")
@click.argument("show_id")
@click.option("--archive-url", default=None)
@click.option("--description", default=None)
@click.option("--duration-seconds", type=int, default=None)
def shows_update(show_id, archive_url, description, duration_seconds):
    """Update fields on a show."""
    conn = get_connection()
    updated = update_row(conn, "shows", show_id, {
        "archive_url": archive_url, "description": description,
        "duration_seconds": duration_seconds,
    })
    if not updated:
        click.echo("No fields to update.", err=True)
        sys.exit(1)
    click.echo(f"Updated show {show_id}.")


@shows.command("verify")
@click.option("--playlists-file", default=None, type=click.Path(exists=True),
              help="Path to playlists.json (defaults to web/src/data/playlists.json in this repo).")
@click.option("--check-archive/--no-check-archive", default=True,
              help="Also confirm each show's archive_url resolves on archive.org.")
def shows_verify(playlists_file, check_archive):
    """Cross-check radio.db against playlists.json and archive.org.

    playlists.json is the source of truth for what's on the live site (Next.js
    imports it at build time), so any show whose track count disagrees with
    radio.db, or whose archive_url 404s, points at a real import or data-entry
    bug rather than a site problem.
    """
    from importers.from_playlists_json import load_playlists

    playlists = load_playlists(playlists_file or str(DEFAULT_PLAYLISTS))
    conn = get_connection()
    db_urls = dict(conn.execute("SELECT id, archive_url FROM shows").fetchall())
    db_counts = dict(conn.execute(
        "SELECT show_id, COUNT(*) FROM show_tracks GROUP BY show_id"
    ).fetchall())
    conn.close()

    problems = []
    for s in playlists:
        expected, actual = len(s["tracks"]), db_counts.get(s["id"], 0)
        if actual != expected:
            problems.append(f"{s['id']}: playlists.json has {expected} tracks, db has {actual}")

    for show_id in sorted(db_urls.keys() - {s["id"] for s in playlists}):
        problems.append(f"{show_id}: in db but not in playlists.json")

    if check_archive:
        for show_id, url in sorted(db_urls.items()):
            if not url:
                continue  # not archived yet — not a sync problem
            identifier = _archive_identifier(url)
            try:
                if not _archive_meta(identifier):
                    problems.append(f"{show_id}: archive.org item '{identifier}' not found")
            except OSError as e:
                problems.append(f"{show_id}: archive.org check failed ({e})")

    if problems:
        for p in problems:
            click.echo(f"✗ {p}", err=True)
        click.echo(f"\n{len(problems)} problem(s) found.", err=True)
        sys.exit(1)

    click.echo(f"In sync — {len(db_urls)} shows match across db, playlists.json, and archive.org.")
