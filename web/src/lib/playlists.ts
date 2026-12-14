import type { Playlist } from "@/types/content";
import { playlists as raw } from "@/data/playlists";

// Newest show first.
export const playlists: Playlist[] = [...raw].sort((a, b) =>
  a.id < b.id ? 1 : -1,
);
