import { playlists } from "@/lib/playlists";
import { PlaylistCard } from "@/components/PlaylistCard";
import { ExpandableTrackList } from "@/components/ExpandableTrackList";

const headingStyle = {
  fontWeight: 900,
  fontSize: 'clamp(36px, 5vw, 60px)',
  lineHeight: 1,
  color: 'var(--gold-dark)',
  letterSpacing: '-0.02em',
  margin: 0,
};

const subheadStyle = {
  fontSize: 16,
  color: 'var(--gold-dark)',
  margin: '6px 0 26px',
};

export const TracksThisWeek = () => {
  const currentPlaylist = playlists[0];
  const pastPlaylists = playlists.slice(1, 9);
  const tracks = currentPlaylist?.tracks ?? [];

  return (
    <section aria-labelledby="tracks-title" className="tracks-grid">
      {/* LEFT COLUMN — This Week */}
      <div className="tracks-col">
        <h2 id="tracks-title" style={headingStyle}>This Week</h2>
        <p style={subheadStyle}>{currentPlaylist?.title ?? ""}</p>

        {currentPlaylist?.archiveUrl && (
          <a
            href={currentPlaylist.archiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
            style={{ marginBottom: 16 }}
          >
            Listen to the recording
          </a>
        )}

        {tracks.length === 0 ? (
          <div style={{ textAlign: 'center', fontSize: 15, color: 'var(--gold-dark)' }}>
            No tracks yet — check back Friday
          </div>
        ) : (
          <ExpandableTrackList tracks={tracks} />
        )}
      </div>

      {/* RIGHT COLUMN — Past Shows */}
      <div className="tracks-col">
        <h2 style={{ ...headingStyle, marginBottom: 26 }}>Past Shows</h2>

        {pastPlaylists.length === 0 ? (
          <p style={{ fontSize: 15, color: 'var(--gold-dark)' }}>
            No past shows yet.
          </p>
        ) : (
          <>
            {pastPlaylists.map((p) => (
              <PlaylistCard key={p.id} playlist={p} />
            ))}
            <a href="/playlists/" className="text-link" style={{ marginTop: 8 }}>
              View full archive
            </a>
          </>
        )}
      </div>
    </section>
  );
};
