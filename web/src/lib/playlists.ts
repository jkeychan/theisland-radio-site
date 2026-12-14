import type { Playlist } from "@/types/content";
import raw from "@/data/playlists.json";

// Newest show first.
export const playlists: Playlist[] = [...(raw as Playlist[])].sort((a, b) =>
  a.id < b.id ? 1 : -1,
);
