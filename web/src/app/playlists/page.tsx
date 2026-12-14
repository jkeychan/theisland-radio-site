import { PlaylistCard } from "@/components/PlaylistCard";
import { PageHeader } from "@/components/PageHeader";
import { playlists } from "@/lib/playlists";

export const metadata = {
  title: "Playlists & Recordings • The Island",
  description:
    "Browse every episode of The Island — track-by-track playlists and archive.org recordings of each broadcast.",
};

export default function PlaylistsPage() {
  return (
    <div>
      <PageHeader title="Playlists" />

      {/* Page body */}
      <div style={{ background: 'var(--gold)', padding: 44 }}>
        {playlists.map((p) => (
          <PlaylistCard key={p.id} playlist={p} />
        ))}
      </div>
    </div>
  );
}
