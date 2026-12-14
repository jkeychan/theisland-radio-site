"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export const STREAM_URL = "https://station.voscast.com/5530050e0a38b/";

const navItems = [
  { href: "/playlists/", label: "Playlists / Recordings" },
  { href: "/subscribe/", label: "Subscribe" },
  { href: "/contact/", label: "Contact" },
];

export function Header() {
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    // Close if the viewport grows past the mobile breakpoint while open.
    const desktop = window.matchMedia("(min-width: 640px)");
    const onResize = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);
    };
  }, [menuOpen]);

  return (
    <header
      style={{
        background: "var(--gold-dark)",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}
    >
      {/* Main nav row */}
      <div className="header-inner">
        {/* LEFT: logo + text */}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <Link href="/" aria-label="The Island home" style={{ flexShrink: 0 }}>
            <img
              src="/images/dub-tractor-theisland-logo.png"
              alt="The Island logo"
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "2px solid var(--gold-deep)",
                display: "block",
              }}
            />
          </Link>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span
              className="header-title"
              style={{
                fontSize: 16,
                fontWeight: 400,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "var(--gold)",
                whiteSpace: "nowrap",
              }}
            >
              The Island
            </span>
            <a
              href="https://wartfm.org"
              target="_blank"
              rel="noreferrer noopener"
              className="header-station-link"
              style={{
                fontSize: 12,
                letterSpacing: "0.08em",
                color: "var(--gold-soft)",
                textDecoration: "none",
              }}
            >
              WART 95.5 FM
            </a>
          </div>
        </div>

        {/* CENTER/RIGHT: nav links */}
        <nav aria-label="Primary navigation" className="header-nav">
          <div className="header-nav-links">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  style={{
                    fontSize: 14,
                    fontWeight: 400,
                    letterSpacing: "0.06em",
                    color: isActive ? "var(--gold)" : "var(--gold-soft)",
                    borderBottom: isActive ? "2px solid var(--gold)" : "2px solid transparent",
                    paddingBottom: 2,
                    textDecoration: "none",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* FAR RIGHT: Listen Live */}
          <a
            href={STREAM_URL}
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Listen to The Island live"
            className="listen-live-btn"
            style={{
              marginLeft: 16,
              background: "var(--red)",
              color: "var(--gold-cream)",
              fontSize: 12,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              padding: "8px 16px",
              display: "flex",
              alignItems: "center",
              gap: 7,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            <span className="live-dot" />
            Listen Live
          </a>

          {/* Mobile menu toggle (shown below 640px only) */}
          <button
            type="button"
            className="mobile-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              {menuOpen ? (
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>

          {menuOpen && (
            <div id="mobile-menu" className="mobile-menu">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className="mobile-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <a
                href="https://wartfm.org"
                target="_blank"
                rel="noreferrer noopener"
                className="mobile-menu-link mobile-menu-station"
              >
                WART 95.5 FM
              </a>
            </div>
          )}
        </nav>
      </div>

      {/* Bottom three-stripe accent */}
      <div
        aria-hidden
        style={{
          height: 7,
          background:
            "linear-gradient(90deg, var(--red) 0% 33.33%, var(--gold-deep) 33.33% 66.66%, var(--green) 66.66% 100%)",
        }}
      />
    </header>
  );
}
