import sqlite3
from pathlib import Path
from config import get_db_path


def get_connection(db_path: str | None = None) -> sqlite3.Connection:
    path = db_path or get_db_path()
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def load_query(name: str) -> str:
    return (Path(__file__).parent / "queries" / f"{name}.sql").read_text()


def update_row(conn: sqlite3.Connection, table: str, row_id, updates: dict) -> bool:
    """Set the non-None fields in updates on one row. Returns False if there was nothing to set."""
    updates = {k: v for k, v in updates.items() if v is not None}
    if not updates:
        return False
    set_clause = ", ".join(f"{k}=?" for k in updates)
    conn.execute(f"UPDATE {table} SET {set_clause} WHERE id=?", (*updates.values(), row_id))
    conn.commit()
    return True


def init_db(db_path: str | None = None) -> None:
    schema = (Path(__file__).parent / "schema.sql").read_text()
    conn = get_connection(db_path)
    conn.executescript(schema)
    conn.commit()
    conn.close()
