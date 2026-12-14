import { ARCHIVE_LIST_URL, STATION_URL } from "@/lib/site";

export function Footer() {
  return (
    <footer
      style={{
        background: "var(--gold-dark)",
        position: "relative",
        padding: "22px 44px",
      }}
    >
      {/* Top three-stripe bar */}
      <div
        aria-hidden
        className="stripe-bar"
        style={{ position: "absolute", top: 0, left: 0, right: 0 }}
      />

      {/* Content row */}
      <div className="footer-row">
        {/* LEFT: copyright */}
        <p
          style={{
            fontSize: 13,
            letterSpacing: "0.06em",
            color: "var(--gold-soft)",
            margin: 0,
          }}
        >
          © 2026 The Island with DJ Dub Tractor on{" "}
          <a
            href={STATION_URL}
            target="_blank"
            rel="noreferrer noopener"
            style={{ color: "var(--gold)" }}
          >
            WART 95.5 FM, Madison County, NC
          </a>
        </p>

        {/* RIGHT: links */}
        <div className="footer-links">
          <a
            href={STATION_URL}
            target="_blank"
            rel="noreferrer noopener"
            style={{ color: "var(--gold-soft)", textDecoration: "none" }}
          >
            wartfm.org
          </a>
          <a
            href={ARCHIVE_LIST_URL}
            target="_blank"
            rel="noreferrer noopener"
            style={{ color: "var(--gold-soft)", textDecoration: "none" }}
          >
            archive.org
          </a>
          <a
            href="/subscribe/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              color: "var(--gold)",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="4.5" cy="15.5" r="2" fill="currentColor" />
              <path d="M3 8.5C8.799 8.5 13.5 13.2 13.5 19" stroke="currentColor" strokeWidth="2.2" fill="none" />
              <path d="M3 2.5C12.1127 2.5 19.5 9.887 19.5 19" stroke="currentColor" strokeWidth="2.2" fill="none" />
            </svg>
            subscribe
          </a>
          <a
            href="/contact/"
            style={{ color: "var(--gold-soft)", textDecoration: "none" }}
          >
            contact
          </a>
        </div>
      </div>
    </footer>
  );
}
